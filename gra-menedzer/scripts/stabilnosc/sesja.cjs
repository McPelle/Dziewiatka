// Test stabilności długiej sesji kariery w przeglądarce (Playwright + Chromium, emulacja iPhone'a lub Pixela).
// Szuka przyczyn „wyrzucenia do ekranu ładowania” w trakcie gry: przeładowań strony, awarii karty, niezwolnionych kontekstów WebGL,
// rosnącej pamięci JS/GPU, błędów JS i utraty zapisu. Na koniec wymusza przeładowanie i sprawdza, czy kariera wraca SAMA
// na tę samą zakładkę i z tym samym dniem gry.
//
// Użycie:
//   node scripts/stabilnosc/sesja.cjs <katalog strony (build-strona.mjs)> [--zapis plik.json] [--iteracje 40] [--profil iphone|android]
//        [--sw] [--bez-3d] [--wyjscie katalog] [--zrzuty]
//   --zapis    zapis kariery z silnika (npx tsx scripts/stabilnosc/zapis.ts iii 120 plik.json); bez niego: nowa kariera przez UI
//   --sw       z service workerem (jak PWA z ekranu początkowego); domyślnie zablokowany, żeby pomiar był powtarzalny
// Kod wyjścia: 0 = stabilnie, 1 = wykryto problem (opis w podsumowaniu i w <wyjscie>/raport.json).
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d; };
const flaga = (n) => args.includes(n);
const KAT = path.resolve(args[0] || "");
if (!args[0] || !fs.existsSync(path.join(KAT, "index.html"))) { console.error("Podaj katalog strony z index.html (wynik scripts/build-strona.mjs)."); process.exit(2); }
const ITER = Number(opt("--iteracje", 40));
const PROFIL = opt("--profil", "iphone");
const WYJ = path.resolve(opt("--wyjscie", "/tmp/dziewiatka-stabilnosc"));
const ZAPIS = opt("--zapis", null);
const CO = Number(opt("--pomiar-co", 5)); // pomiar pamięci co N iteracji
fs.mkdirSync(WYJ, { recursive: true });

const TYPY = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".bin": "application/octet-stream", ".mp3": "audio/mpeg", ".onnx": "application/octet-stream", ".wasm": "application/wasm" };
const serwer = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]); const p = path.join(KAT, u.endsWith("/") ? u + "index.html" : u);
  if (!p.startsWith(KAT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPY[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(p).pipe(res);
});

// Monitor wstrzykiwany do strony PRZED kodem gry: konteksty WebGL (żywe/utracone, kto je stworzył), szacunek pamięci GPU
// (tekstury + bufory rysowania), licznik startów strony w tej karcie.
function monitor() {
  if (window.__dzMon) return;
  const mon = (window.__dzMon = { ctx: [], utworzone: 0, utracone: 0 });
  try { const n = Number(sessionStorage.getItem("__dzStarty") || 0) + 1; sessionStorage.setItem("__dzStarty", String(n)); mon.starty = n; } catch (e) { mon.starty = -1; }
  const stan = new WeakMap(); // kontekst → { jednostka, zwiazane, bajty: Map(obiekt → bajty) }
  const st = (g) => { let x = stan.get(g); if (!x) { x = { jedn: 0, zw: new Map(), rb: null, bajty: new Map() }; stan.set(g, x); } return x; };
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (typ, ...r) {
    const g = orig.call(this, typ, ...r);
    if (g && /webgl/.test(String(typ)) && !stan.has(g)) {
      st(g); mon.utworzone++;
      const stos = (new Error().stack || "").split("\n").slice(2, 7).map((l) => l.trim().replace(/^at /, "").replace(/\(?https?:\/\/[^)]*\/([^/:)]+):\d+:\d+\)?/, "$1")).join(" < ");
      mon.ctx.push({ g: new WeakRef(g), c: new WeakRef(this), t: Date.now(), stos });
      this.addEventListener("webglcontextlost", () => { mon.utracone++; });
    }
    return g;
  };
  // płótna 2D (portrety, projekty strojów, herby): suma pikseli żywych <canvas> — iOS ma twardy limit pamięci płócien
  const plotna = []; const ce = Document.prototype.createElement;
  Document.prototype.createElement = function (n, ...r) { const e = ce.call(this, n, ...r); if (String(n).toLowerCase() === "canvas") { plotna.push(new WeakRef(e)); if (plotna.length > 20000) plotna.splice(0, plotna.length - 20000); } return e; };
  mon.plotnaMB = () => { let b = 0, n = 0; for (const w of plotna) { const c = w.deref(); if (c && c.width * c.height > 1) { b += c.width * c.height * 4; n++; } } return { mb: Math.round(b / 1048576), n }; };
  const bpp = 4;
  for (const P of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!P) continue; const pr = P.prototype;
    const ob = (n, f) => { const o = pr[n]; if (typeof o !== "function") return; pr[n] = function (...a) { try { f.call(this, a); } catch (e) { /* pomiar nie może zepsuć gry */ } return o.apply(this, a); }; };
    ob("activeTexture", function (a) { st(this).jedn = a[0]; });
    ob("bindTexture", function (a) { const s = st(this); s.zw.set(s.jedn + ":" + a[0], a[1]); });
    ob("deleteTexture", function (a) { st(this).bajty.delete(a[0]); });
    ob("bindRenderbuffer", function (a) { st(this).rb = a[1]; });
    ob("deleteRenderbuffer", function (a) { st(this).bajty.delete(a[0]); });
    const tex = function (target, w, h, poziom) { if (poziom) return; const s = st(this); const t = s.zw.get(s.jedn + ":" + (target >= 0x8515 && target <= 0x851a ? 0x8513 : target)); if (t) s.bajty.set(t, (s.bajty.get(t) || 0) * (target >= 0x8515 && target <= 0x851a ? 1 : 0) + w * h * bpp); };
    ob("texImage2D", function (a) { if (a.length >= 8) tex.call(this, a[0], a[3], a[4], a[1]); else { const z = a[5]; if (z) tex.call(this, a[0], z.videoWidth || z.naturalWidth || z.width || 0, z.videoHeight || z.naturalHeight || z.height || 0, a[1]); } });
    ob("texStorage2D", function (a) { tex.call(this, a[0], a[3], a[4], 0); });
    ob("renderbufferStorage", function (a) { const s = st(this); if (s.rb) s.bajty.set(s.rb, a[2] * a[3] * bpp); });
    ob("renderbufferStorageMultisample", function (a) { const s = st(this); if (s.rb) s.bajty.set(s.rb, a[3] * a[4] * bpp * Math.max(1, a[1])); });
  }
  mon.migawka = () => {
    let zywe = 0, gpu = 0; const kto = {};
    for (const c of mon.ctx) {
      const g = c.g.deref(); if (!g || g.isContextLost()) continue;
      zywe++; const cv = c.c.deref(); const s = stan.get(g);
      let b = cv ? cv.width * cv.height * 8 : 0; if (s) for (const v of s.bajty.values()) b += v;
      gpu += b; const k = c.stos.split(" < ").slice(0, 2).join(" < "); kto[k] = (kto[k] || 0) + 1;
    }
    const canvasy = document.querySelectorAll("canvas").length;
    const pl = mon.plotnaMB();
    return { zywe, gpuMB: Math.round(gpu / 1048576), utworzone: mon.utworzone, utracone: mon.utracone, canvasy, plotnaMB: pl.mb, plotna: pl.n, starty: mon.starty, kto };
  };
}

(async () => {
  await new Promise((ok) => serwer.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${serwer.address().port}/`;
  // profil w znanym katalogu → procesy tej przeglądarki da się znaleźć i zmierzyć (RSS karty = to, co iOS liczy do limitu)
  const PROFIL_DIR = path.join(WYJ, "profil-" + process.pid); fs.rmSync(PROFIL_DIR, { recursive: true, force: true });
  const ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info", "--js-flags=--expose-gc", "--disable-dev-shm-usage"];
  const iphone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" };
  const pixel = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36" };
  const kontekst = await chromium.launchPersistentContext(PROFIL_DIR, { args: ARGS, ...(PROFIL === "android" ? pixel : iphone), locale: "pl-PL", serviceWorkers: flaga("--sw") ? "allow" : "block" });
  const przegl = { close: () => kontekst.close().finally(() => fs.rmSync(PROFIL_DIR, { recursive: true, force: true })) };
  // RSS procesów karty (renderer) i GPU z /proc (Linux)
  const rssMB = () => {
    const w = { karta: 0, gpu: 0 };
    try {
      const proc = new Map(); // pid → { ppid, cmd }
      for (const pid of fs.readdirSync("/proc")) {
        if (!/^\d+$/.test(pid)) continue;
        try { const st = fs.readFileSync(`/proc/${pid}/stat`, "utf8"); const ppid = Number(st.slice(st.lastIndexOf(")") + 2).split(" ")[1]); proc.set(Number(pid), { ppid, cmd: fs.readFileSync(`/proc/${pid}/cmdline`, "utf8") }); } catch (e) { /* proces zniknął */ }
      }
      const nasze = new Set([...proc].filter(([, v]) => v.cmd.includes(PROFIL_DIR)).map(([k]) => k));
      for (let zm = true; zm;) { zm = false; for (const [k, v] of proc) if (!nasze.has(k) && nasze.has(v.ppid)) { nasze.add(k); zm = true; } }
      for (const pid of nasze) {
        const cmd = proc.get(pid).cmd;
        const typ = /--type=renderer/.test(cmd) && !/--extension-process/.test(cmd) ? "karta" : /--type=gpu-process/.test(cmd) ? "gpu" : null; if (!typ) continue;
        const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, "utf8")); if (m) w[typ] = Math.max(w[typ], Math.round(Number(m[1]) / 1024));
      }
    } catch (e) { /* bez /proc */ }
    return w;
  };
  await kontekst.addInitScript(monitor);
  if (flaga("--bez-3d")) await kontekst.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch (e) { /* */ } });
  await kontekst.addInitScript(() => { try { localStorage.setItem("dz_samouczek", "1"); } catch (e) { /* */ } });
  const strona = await kontekst.newPage(); // nowa karta: skrypty startowe (monitor) działają od pierwszej nawigacji
  for (const p of kontekst.pages()) if (p !== strona) await p.close().catch(() => {});
  const cdp = await kontekst.newCDPSession(strona);
  await cdp.send("Performance.enable");
  const raport = { url, profil: PROFIL, iteracje: ITER, ladowania: 0, awarie: 0, bledy: [], pomiary: [], problemy: [], wznowienie: null };
  let etapW = "start"; const slad = [];
  const ust = { get etap() { return etapW; }, set etap(v) { etapW = v; slad.push(`${new Date().toISOString().slice(11, 19)} ${v}`); if (slad.length > 25) slad.shift(); } };
  strona.on("load", () => { raport.ladowania++; });
  strona.on("crash", () => { raport.awarie++; raport.problemy.push(`awaria karty (Page crashed) na etapie: ${ust.etap}`); raport.sladPrzedAwaria = [...slad]; console.log("  ✗ AWARIA KARTY — ostatnie kroki:\n    " + slad.join("\n    ")); });
  strona.on("pageerror", (e) => { if (raport.bledy.length < 60) raport.bledy.push({ etap: ust.etap, tekst: `${e.message} | ${(e.stack || "").split("\n").slice(1, 4).join(" ").slice(0, 300)}` }); });
  strona.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource|ERR_|net::/i.test(m.text()) && raport.bledy.length < 60) raport.bledy.push({ etap: ust.etap, tekst: "console.error: " + m.text().slice(0, 300) }); });
  strona.on("dialog", (d) => d.accept().catch(() => {}));

  const zrzut = async (n) => { if (flaga("--zrzuty")) await strona.screenshot({ path: path.join(WYJ, `${n}.png`) }).catch(() => {}); };
  const zamknijNakladki = async () => {
    for (let i = 0; i < 5; i++) {
      const konf = strona.getByText(/^Odmów dalszych odpowiedzi/).first();
      if (await konf.isVisible().catch(() => false)) { await konf.click({ timeout: 2000 }).catch(() => {}); await strona.waitForTimeout(300); continue; }
      const n = strona.getByText(/^(Pomiń samouczek|Pomiń|Zamknij|Rozumiem|OK|✕|Dalej ›|Zakończ|Wróć|‹ Wstecz)$/).last();
      if (!(await n.isVisible().catch(() => false))) return;
      await n.click({ timeout: 2000 }).catch(() => {}); await strona.waitForTimeout(250);
    }
  };
  const zakladka = async (z) => {
    await zamknijNakladki();
    const l = strona.getByText(new RegExp(`^${z}$`)).last();
    await l.waitFor({ state: "visible", timeout: 10000 });
    await l.click({ timeout: 6000 }).catch(async () => { await strona.keyboard.press("Escape").catch(() => {}); await zamknijNakladki(); await l.click({ timeout: 6000 }); });
    await strona.waitForTimeout(500);
  };
  // --szczegoly: zrzut alokatorów Chromium (memory-infra) dla karty gry — CO zajmuje RSS (v8, malloc, partition_alloc, canvas, cc, obrazy…)
  const alokatory = async () => {
    const ev = []; const zbieraj = (e) => ev.push(...e.value);
    cdp.on("Tracing.dataCollected", zbieraj);
    try {
      const koniec = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
      await cdp.send("Tracing.start", { traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], memoryDumpConfig: { triggers: [] } }, transferMode: "ReportEvents" });
      await cdp.send("Tracing.requestMemoryDump", { levelOfDetail: "detailed" });
      await cdp.send("Tracing.end"); await koniec;
    } catch (e) { return null; } finally { cdp.off("Tracing.dataCollected", zbieraj); }
    let naj = null;
    for (const e of ev) if (e.ph === "v" && e.args && e.args.dumps && e.args.dumps.allocators) {
      const a = e.args.dumps.allocators; const MB = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? Math.round(parseInt(a[k].attrs.size.value, 16) / 1048576) : 0);
      if (!a.v8) continue;
      const w = {}; for (const k of Object.keys(a)) if (!k.includes("/")) w[k] = MB(k);
      for (const k of ["partition_alloc/partitions/buffer", "partition_alloc/partitions/array_buffer", "partition_alloc/partitions/fast_malloc", "partition_alloc/partitions/layout", "malloc/allocated_objects", "cc/tile_memory", "skia/sk_resource_cache", "web_cache/Image_resources", "gpu/gl"]) if (a[k]) w[k.replace("partition_alloc/partitions/", "pa/")] = MB(k);
      if (!naj || w.v8 > naj.v8) naj = w;
    }
    if (!naj) return null;
    return Object.fromEntries(Object.entries(naj).filter(([, v]) => v >= 2).sort((x, y) => y[1] - x[1]));
  };
  const pomiar = async (opis) => {
    try { await cdp.send("HeapProfiler.collectGarbage"); } catch (e) { /* */ }
    const m = await strona.evaluate(() => { try { return window.__dzMon ? window.__dzMon.migawka() : { blad: "brak monitora" }; } catch (e) { return { blad: String(e && e.stack || e).slice(0, 300) }; } }).catch((e) => ({ blad: String(e.message).slice(0, 200) }));
    if (m && m.blad) console.log("  (monitor: " + m.blad + ")");
    const metr = await cdp.send("Performance.getMetrics").catch(() => ({ metrics: [] }));
    const g = (n) => (metr.metrics.find((x) => x.name === n) || {}).value || 0;
    const r = rssMB();
    const p = { opis, t: Date.now(), heapMB: Math.round(g("JSHeapUsedSize") / 1048576), wezly: g("Nodes"), rssKartyMB: r.karta, rssGpuMB: r.gpu, ...(m || {}) };
    if (flaga("--szczegoly")) { p.alokatory = await alokatory(); if (p.alokatory) console.log("    alokatory karty (MB): " + JSON.stringify(p.alokatory)); }
    raport.pomiary.push(p);
    console.log(`  [${opis}] RSS karty ${p.rssKartyMB} MB, GPU ${p.rssGpuMB} MB · heap ${p.heapMB} MB · DOM ${p.wezly} · WebGL żywe ${p.zywe} (utw. ${p.utworzone}, utr. ${p.utracone}) · GPU≈${p.gpuMB} MB · canvas w DOM ${p.canvasy} · płótna ${p.plotna} (${p.plotnaMB} MB) · starty ${p.starty} · load ${raport.ladowania}`);
    return p;
  };
  const dzienGry = () => strona.evaluate(() => new Promise((ok) => {
    const r = indexedDB.open("dziewiatka", 1);
    r.onerror = () => ok(null);
    r.onsuccess = () => { try { const q = r.result.transaction("kv", "readonly").objectStore("kv").get("menedzer-zapis-1"); q.onsuccess = () => { const v = q.result; /* G2-F: gzip (ui/zapisGzip.ts) */ (v && v.f === "gz1" ? new Response(new Blob([v.b]).stream().pipeThrough(new DecompressionStream("gzip"))).text() : Promise.resolve(v)).then((tx) => { try { const s = JSON.parse(tx); ok({ sezon: s.sezon, kolejka: s.kolejka, dzien: s.dzien ?? 0, licznikDni: s.licznikDni ?? 0 }); } catch (e) { ok(null); } }, () => ok(null)); }; q.onerror = () => ok(null); } catch (e) { ok(null); } };
  })).catch(() => null);

  try {
    ust.etap = "menu";
    await strona.goto(url, { waitUntil: "load", timeout: 180000 });
    await strona.getByText(/Nowa kariera|Kontynuuj/).first().waitFor({ timeout: 120000 });
    if (ZAPIS) {
      ust.etap = "wstrzyknięcie zapisu";
      const tekst = fs.readFileSync(ZAPIS, "utf8");
      await strona.evaluate(async (t) => {
        await new Promise((ok, zle) => { const r = indexedDB.open("dziewiatka", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onerror = () => zle(r.error);
          r.onsuccess = () => { const tx = r.result.transaction("kv", "readwrite"); tx.objectStore("kv").put(t, "menedzer-zapis-1"); tx.oncomplete = () => ok(); tx.onerror = () => zle(tx.error); }; });
        localStorage.removeItem("dz_meta"); localStorage.removeItem("dz_wznow");
      }, tekst);
      await strona.reload({ waitUntil: "load", timeout: 240000 });
      await strona.getByText("Kontynuuj karierę").first().click({ timeout: 120000 });
    } else {
      ust.etap = "nowa kariera";
      await strona.getByText("Nowa kariera").first().click({ timeout: 30000 });
      await strona.getByText(/Ekstraklasa/).first().click({ timeout: 30000 });
      await strona.getByText("Wybierz ›").nth(2).click({ timeout: 60000 });
    }
    await strona.getByText(/^Skład$/).last().waitFor({ timeout: 120000 });
    await strona.waitForTimeout(3000);
    const p0 = await pomiar("start kariery");
    await zrzut("00-start");

    const ZAKL = ["Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub"];
    for (let i = 1; i <= ITER; i++) {
      ust.etap = `iteracja ${i}`;
      for (const z of ZAKL) { ust.etap = `iteracja ${i}: ${z}`; await zakladka(z).catch(() => {}); }
      // Więcej → kilka pozycji (ekrany 3D: stadion, baza, biuro, muzeum…) na zmianę
      ust.etap = `iteracja ${i}: Więcej`;
      await zakladka("Więcej").catch(() => {});
      const pozycje = await strona.locator('div[tabindex="0"]').allInnerTexts().catch(() => []);
      const nazwy = pozycje.map((t) => (t.split("\n").find((x) => x.trim().length > 2) || "").trim()).filter((t) => t && !/^(Klub|Skład|Tabela|Mecze|Transfery|Więcej|Menu|Nowa|‹ Menu)$/.test(t) && !/zapis|nowa kariera|usuń|eksport|import|schowek/i.test(t));
      for (const n of nazwy.slice((i * 3) % Math.max(1, nazwy.length), (i * 3) % Math.max(1, nazwy.length) + 3)) {
        ust.etap = `iteracja ${i}: Więcej › ${n}`;
        await strona.getByText(n, { exact: true }).first().click({ timeout: 3000 }).catch(() => {});
        await strona.waitForTimeout(2500);
        await strona.keyboard.press("Escape").catch(() => {});
        await zamknijNakladki();
        await zakladka("Więcej").catch(() => {});
      }
      // dni gry
      ust.etap = `iteracja ${i}: kalendarz`;
      await zakladka("Klub").catch(() => {});
      for (let d = 0; d < 4; d++) {
        await zamknijNakladki();
        const b = strona.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|🏆 Rozegraj mecz pucharowy ›|⭐ Rozegraj mecz europejski ›)/).first();
        if (!(await b.isVisible().catch(() => false))) { await strona.keyboard.press("Escape").catch(() => {}); await zakladka("Klub").catch(() => {}); continue; }
        await b.click({ timeout: 5000 }).catch(() => {});
        await strona.waitForTimeout(900);
      }
      if (i % CO === 0 || i === ITER) { await pomiar(`po iteracji ${i}`); await zrzut(`it${String(i).padStart(3, "0")}`); }
      if (raport.awarie) break;
    }

    // przeładowanie w trakcie kariery (jak iOS po ubiciu karty w tle albo aktualizacja) → kariera ma wrócić sama
    ust.etap = "wznowienie po przeładowaniu";
    await zakladka("Tabela").catch(() => {});
    await strona.waitForTimeout(2500); // autozapis po 1,5 s spokoju
    const przed = await dzienGry();
    const ladPrzed = raport.ladowania;
    await strona.reload({ waitUntil: "load", timeout: 240000 });
    const t0 = Date.now();
    let wrocilo = false, naZakladce = false;
    try { await strona.getByText(/^Skład$/).last().waitFor({ timeout: 60000 }); wrocilo = true; } catch (e) { /* menu zamiast kariery */ }
    if (wrocilo) naZakladce = await strona.getByText(/^Tabela$/).first().isVisible().catch(() => false) && (await strona.locator("text=/Pozycja|Pkt|pkt/").first().isVisible().catch(() => false));
    const po = await dzienGry();
    raport.wznowienie = { wrocilo, naZakladce, ms: Date.now() - t0, przed, po, ladowania: raport.ladowania - ladPrzed };
    await zrzut("zz-po-przeladowaniu");
    if (!wrocilo) raport.problemy.push("po przeładowaniu gra nie wróciła sama do kariery (menu/ekran startu)");
    if (przed && po && (przed.licznikDni !== po.licznikDni || przed.kolejka !== po.kolejka)) raport.problemy.push(`zapis po przeładowaniu inny niż przed (${JSON.stringify(przed)} → ${JSON.stringify(po)})`);
    if (!przed) raport.problemy.push("brak zapisu kariery w IndexedDB przed przeładowaniem");
    await pomiar("po przeładowaniu");

    // ocena
    const ost = raport.pomiary.filter((p) => p.opis.startsWith("po iteracji"));
    const maxZywe = Math.max(0, ...raport.pomiary.map((p) => p.zywe || 0));
    const maxGpu = Math.max(0, ...raport.pomiary.map((p) => p.gpuMB || 0));
    if (raport.ladowania > 2 + (ZAPIS ? 1 : 0)) raport.problemy.push(`nieoczekiwane przeładowania strony w trakcie gry: ${raport.ladowania - 2 - (ZAPIS ? 1 : 0)}`);
    if (maxZywe > 6) raport.problemy.push(`za dużo jednocześnie żywych kontekstów WebGL: ${maxZywe} (iOS ubija kartę / gubi konteksty)`);
    const maxPl = Math.max(0, ...raport.pomiary.map((p) => p.plotnaMB || 0)); raport.maxPlotnaMB = maxPl;
    if (maxPl > 200) raport.problemy.push(`pamięć płócien 2D ${maxPl} MB (iOS: limit ok. 224–384 MB na wszystkie płótna)`);
    if (maxGpu > 400) raport.problemy.push(`szacowana pamięć GPU ${maxGpu} MB (iPhone: ryzyko ubicia karty)`);
    if (ost.length >= 2) { const wz = ost[ost.length - 1].heapMB - ost[0].heapMB; raport.wzrostHeapMB = wz; if (wz > 150) raport.problemy.push(`pamięć JS rośnie w trakcie sesji: +${wz} MB`); }
    if (raport.bledy.length) raport.problemy.push(`błędy JS: ${raport.bledy.length}`);
    raport.maxRssKartyMB = Math.max(0, ...raport.pomiary.map((p) => p.rssKartyMB || 0));
    if (raport.maxRssKartyMB > 1000) raport.problemy.push(`RSS karty ${raport.maxRssKartyMB} MB (iPhone ubija kartę ok. 1–1,5 GB)`);
    raport.maxZyweWebGL = maxZywe; raport.maxGpuMB = maxGpu; raport.heapStartMB = p0.heapMB;
  } catch (e) {
    raport.problemy.push(`test przerwany na etapie „${ust.etap}”: ${String(e && e.message || e).split("\n")[0]}`);
    await zrzut("zz-blad");
  } finally {
    fs.writeFileSync(path.join(WYJ, "raport.json"), JSON.stringify(raport, null, 2));
    console.log("\n=== Podsumowanie stabilności ===");
    console.log(`profil ${PROFIL}, iteracji ${ITER}, przeładowań strony: ${raport.ladowania}, awarii karty: ${raport.awarie}, błędów JS: ${raport.bledy.length}`);
    console.log(`maks. RSS karty ${raport.maxRssKartyMB} MB; maks. żywych kontekstów WebGL: ${raport.maxZyweWebGL}, maks. GPU≈${raport.maxGpuMB} MB, płótna 2D maks. ${raport.maxPlotnaMB} MB, heap start ${raport.heapStartMB} MB, wzrost ${raport.wzrostHeapMB ?? "?"} MB`);
    if (raport.wznowienie) console.log(`wznowienie po przeładowaniu: ${raport.wznowienie.wrocilo ? "TAK" : "NIE"} (zakładka zachowana: ${raport.wznowienie.naZakladce ? "tak" : "nie"}, ${raport.wznowienie.ms} ms), dzień przed/po: ${JSON.stringify(raport.wznowienie.przed)} / ${JSON.stringify(raport.wznowienie.po)}`);
    for (const b of raport.bledy.slice(0, 8)) console.log(`  błąd [${b.etap}]: ${b.tekst.slice(0, 220)}`);
    const kto = (raport.pomiary[raport.pomiary.length - 2] || {}).kto; if (kto) console.log("  żywe konteksty wg twórcy:", JSON.stringify(kto));
    console.log(raport.problemy.length ? "PROBLEMY:\n - " + raport.problemy.join("\n - ") : "OK — sesja stabilna");
    console.log(`raport: ${path.join(WYJ, "raport.json")}`);
    await przegl.close().catch(() => {}); serwer.close();
    process.exit(raport.problemy.length ? 1 : 0);
  }
})();
