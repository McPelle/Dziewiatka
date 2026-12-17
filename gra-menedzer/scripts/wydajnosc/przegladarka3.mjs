// POMIAR GRY W PRZEGLĄDARCE NA JEDNYM PROFILU URZĄDZENIA (build produkcyjny, folder strony jak na gh-pages).
// Profile ze scripts/studio-meczu/urzadzenia.mjs (iPhone 390×844 dotyk + UA iOS, CPU 4×; Android Pixel 7 412×915, CPU 6×;
// komputer 1366×768 mysz) + „iphone-webkit” (prawdziwy silnik WebKit Playwrighta, gdy zainstalowany — bez CDP: bez
// spowolnienia CPU i sterty, za to z zachowaniem Safari). Wszystko na JEDNEJ przeglądarce naraz (zasada pamięci maszyny).
// Mierzy: start (zimny — sieć „4G” na telefonach — i ciepły z pamięci HTTP), przejścia ekranów (kreator kariery, zakładki),
// FPS / czas klatki / czas wątku JS na klatkę / wywołania rysowania w: menu 3D, stadionie 3D (Klub), konferencji 3D, meczu 3D;
// pamięć: sterta JS (CDP, po GC), szacunek pamięci GPU (bajty tekstur, buforów i renderbufferów z przechwyconych wywołań
// WebGL w żywych kontekstach), RSS procesu GPU i karty (/proc); czas dnia (dalejDzien) przy spowolnionym CPU i rozmiar zapisu.
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, playwright, statyKlatek, szybkiMecz } from "../studio-meczu/urzadzenia.mjs";

export const PROFILE3 = {
  desktop: { ...PROFILE.desktop, silnik: "chromium", siec: null },
  iphone: { ...PROFILE.iphone, silnik: "chromium", siec: { pobieranie: 12e6 / 8, wysylanie: 4e6 / 8, opoznienie: 60 }, atrybuty: 16 },
  android: { ...PROFILE.android, nazwa: "słaby Android (CPU 6×, „4G”)", silnik: "chromium", siec: { pobieranie: 8e6 / 8, wysylanie: 2e6 / 8, opoznienie: 90 } },
  "iphone-webkit": { ...PROFILE.iphone, nazwa: "iPhone (silnik WebKit)", silnik: "webkit", cpu: 1, siec: null, atrybuty: 16 },
};

/** Skrypt startowy strony: hak pomiaru gry, licznik rysowania, szacunek pamięci GPU, rejestrator klatek, długie zadania. */
function INIT(atrybuty) {
  window.__dzPomiar = true; // src/ui/pomiarWydajnosci.ts → window.__dz
  const G = (window.__g = { w: 0, t: 0, kl: 0, ctx: [], klatki: null, dlugie: [], zdarzenia: [], klik: 0, bledyGl: [] });
  const tri = (m, n) => (m === 4 ? n / 3 : m === 5 || m === 6 ? Math.max(0, n - 2) : 0);
  const bpp = (typ, fmt) => (typ === 0x1406 ? 16 : typ === 0x140b || typ === 0x8d61 ? 8 : fmt === 0x1909 || fmt === 0x1903 || fmt === 0x8229 ? 1 : 4);
  const stan = new WeakMap(); // kontekst → { tex: Map(obj→B), buf: Map, rb: Map, wiaz: {} }
  const st = (g) => { let s = stan.get(g); if (!s) { s = { tex: new Map(), buf: new Map(), rb: new Map(), wiaz: {} }; stan.set(g, s); G.ctx.push(new WeakRef(g)); } return s; };
  const CUBE0 = 0x8515;
  const celTex = (t) => (t >= CUBE0 && t < CUBE0 + 6 ? 0x8513 : t);
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const opak = (n, f) => { if (!P[n]) return; const o = P[n]; P[n] = function (...a) { try { f.call(this, a); } catch { /* */ } return o.apply(this, a); }; };
    const de = P.drawElements, da = P.drawArrays;
    P.drawElements = function (m, n, ...r) { G.w++; G.t += tri(m, n); return de.call(this, m, n, ...r); };
    P.drawArrays = function (m, f, n) { G.w++; G.t += tri(m, n); return da.call(this, m, f, n); };
    if (P.drawElementsInstanced) { const di = P.drawElementsInstanced; P.drawElementsInstanced = function (m, n, ty, o, k) { G.w++; G.t += tri(m, n) * k; return di.call(this, m, n, ty, o, k); }; }
    if (P.drawArraysInstanced) { const dai = P.drawArraysInstanced; P.drawArraysInstanced = function (m, f, n, k) { G.w++; G.t += tri(m, n) * k; return dai.call(this, m, f, n, k); }; }
    opak("bindTexture", function ([t, o]) { st(this).wiaz["t" + t] = o; });
    opak("bindBuffer", function ([t, o]) { st(this).wiaz["b" + t] = o; });
    opak("bindRenderbuffer", function ([t, o]) { st(this).wiaz.rb = o; });
    const tex = (g, cel, poz, bajty) => { if (poz !== 0) return; const s = st(g); const o = s.wiaz["t" + celTex(cel)]; if (!o) return; const k = cel >= CUBE0 && cel < CUBE0 + 6 ? cel - CUBE0 : 0; const m = s.tex.get(o) ?? [0, 0, 0, 0, 0, 0]; m[k] = bajty; s.tex.set(o, m); };
    opak("texImage2D", function (a) {
      if (a.length >= 8) tex(this, a[0], a[1], a[3] * a[4] * bpp(a[7], a[6]));
      else { const z = a[5]; const w = z?.videoWidth || z?.naturalWidth || z?.width || 0, h = z?.videoHeight || z?.naturalHeight || z?.height || 0; tex(this, a[0], a[1], w * h * bpp(a[4], a[3])); }
    });
    opak("compressedTexImage2D", function (a) { tex(this, a[0], a[1], a[6]?.byteLength ?? a[3] * a[4]); });
    opak("texStorage2D", function (a) { const s = st(this); const o = s.wiaz["t" + a[0]]; if (o) { const b = a[3] * a[4] * 4 * (a[1] > 1 ? 1.33 : 1); s.tex.set(o, a[0] === 0x8513 ? [b, b, b, b, b, b] : [b, 0, 0, 0, 0, 0]); } });
    opak("texImage3D", function (a) { const s = st(this); const o = s.wiaz["t" + a[0]]; if (o && a[1] === 0) s.tex.set(o, [a[3] * a[4] * a[5] * 4, 0, 0, 0, 0, 0]); });
    opak("texStorage3D", function (a) { const s = st(this); const o = s.wiaz["t" + a[0]]; if (o) s.tex.set(o, [a[3] * a[4] * a[5] * 4, 0, 0, 0, 0, 0]); });
    opak("generateMipmap", function ([t]) { const s = st(this); const o = s.wiaz["t" + t]; const m = o && s.tex.get(o); if (m && !m.mip) { for (let i = 0; i < 6; i++) m[i] *= 1.33; m.mip = 1; } });
    opak("deleteTexture", function ([o]) { if (o) st(this).tex.delete(o); });
    opak("bufferData", function ([t, d]) { const s = st(this); const o = s.wiaz["b" + t]; if (o) s.buf.set(o, typeof d === "number" ? d : d?.byteLength ?? 0); });
    opak("deleteBuffer", function ([o]) { if (o) st(this).buf.delete(o); });
    opak("renderbufferStorage", function (a) { const s = st(this); if (s.wiaz.rb) s.rb.set(s.wiaz.rb, a[2] * a[3] * 4); });
    opak("renderbufferStorageMultisample", function (a) { const s = st(this); if (s.wiaz.rb) s.rb.set(s.wiaz.rb, a[3] * a[4] * 4 * Math.max(1, a[1])); });
    opak("deleteRenderbuffer", function ([o]) { if (o) st(this).rb.delete(o); });
    // iPhone: WebGL na iOS ma 16 atrybutów wierzchołka — shader, który potrzebuje więcej, nie skompiluje się na telefonie
    if (atrybuty) { const gp = P.getParameter; P.getParameter = function (p) { const v = gp.call(this, p); return p === 0x8869 ? Math.min(v, atrybuty) : v; }; }
    opak("linkProgram", function () { /* błąd sprawdzamy po fakcie niżej */ });
    const gpp = P.getProgramParameter; P.getProgramParameter = function (pr, p) { const v = gpp.call(this, pr, p); if (p === 0x8b82 && !v) G.bledyGl.push(String(this.getProgramInfoLog(pr) || "link").slice(0, 160)); return v; };
  }
  window.__gpu = () => {
    const w = { konteksty: 0, utracone: 0, tekstury_mb: 0, bufory_mb: 0, rb_mb: 0, tekstur: 0, plotno_mb: 0 };
    for (const r of G.ctx) { const g = r.deref(); if (!g) continue; if (g.isContextLost()) { w.utracone++; continue; } w.konteksty++; const s = stan.get(g);
      for (const m of s.tex.values()) { w.tekstury_mb += (m[0] + m[1] + m[2] + m[3] + m[4] + m[5]) / 1048576; w.tekstur++; }
      for (const b of s.buf.values()) w.bufory_mb += b / 1048576; for (const b of s.rb.values()) w.rb_mb += b / 1048576;
      w.plotno_mb += (g.drawingBufferWidth * g.drawingBufferHeight * 4 * 3) / 1048576; } // kolor ×2 (podwójne buforowanie) + głębia
    for (const k of Object.keys(w)) w[k] = Math.round(w[k] * 10) / 10;
    w.razem_mb = Math.round((w.tekstury_mb + w.bufory_mb + w.rb_mb + w.plotno_mb) * 10) / 10; return w;
  };
  let ost = 0, ostW = 0;
  const raf = (t) => { if (G.klatki && ost) G.klatki.push(t - ost); if (G.w !== ostW) { G.kl++; ostW = G.w; } ost = t; requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) G.dlugie.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch { /* */ }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) G.zdarzenia.push([e.name, e.startTime, e.duration]); }).observe({ type: "event", durationThreshold: 16, buffered: true }); } catch { /* */ }
  addEventListener("pointerdown", () => { G.klik = performance.now(); }, true);
}

/** RSS (MB) procesów karty i GPU przeglądarki uruchomionej z katalogiem profilu `znacznik` (Linux /proc). */
function rssMB(znacznik) {
  const w = { karta: 0, gpu: 0 };
  try {
    const proc = new Map();
    for (const pid of fs.readdirSync("/proc")) { if (!/^\d+$/.test(pid)) continue; try { const s = fs.readFileSync(`/proc/${pid}/stat`, "utf8"); proc.set(+pid, { ppid: +s.slice(s.lastIndexOf(")") + 2).split(" ")[1], cmd: fs.readFileSync(`/proc/${pid}/cmdline`, "utf8") }); } catch { /* */ } }
    const nasze = new Set([...proc].filter(([, v]) => v.cmd.includes(znacznik)).map(([k]) => k));
    for (let zm = true; zm;) { zm = false; for (const [k, v] of proc) if (!nasze.has(k) && nasze.has(v.ppid)) { nasze.add(k); zm = true; } }
    for (const pid of nasze) { const cmd = proc.get(pid).cmd; const typ = /--type=renderer|WebContent/.test(cmd) ? "karta" : /--type=gpu-process|GPUProcess/.test(cmd) ? "gpu" : null; if (!typ) continue; const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, "utf8")); if (m) w[typ] += Math.round(+m[1] / 1024); }
  } catch { /* */ }
  return w;
}

const r1 = (x) => (x == null || !Number.isFinite(x) ? null : Math.round(x * 10) / 10);

export async function mierzProfil(nazwa, URL, { katalog, dni = 30, sekundy = 8, log = console.log } = {}) {
  const pr = PROFILE3[nazwa]; if (!pr) throw new Error("nieznany profil " + nazwa);
  const typ = playwright()[pr.silnik];
  const chrom = pr.silnik === "chromium";
  const W = { profil: nazwa, nazwa: pr.nazwa, silnik: pr.silnik, cpu: pr.cpu, start: {}, sceny: {}, przejscia: {}, bledy: [] };
  const wynik = {}; // płaskie metryki do bazy
  let ctx, p, cdp, znacznik;

  /** Nowa przeglądarka z czystym profilem (pamięć HTTP, localStorage, IndexedDB) — jak pierwsze uruchomienie gry. */
  const otworz = async (n) => {
    znacznik = path.join(katalog, `.profil-${nazwa}-${n}-${process.pid}`); fs.rmSync(znacznik, { recursive: true, force: true });
    const opcje = { ...pr.kontekst, locale: "pl-PL", serviceWorkers: "block" };
    if (!chrom) delete opcje.isMobile; // WebKit Playwrighta na Linuksie nie emuluje isMobile
    ctx = await typ.launchPersistentContext(znacznik, { headless: true, args: chrom ? [...ARGUMENTY_GL, "--enable-precise-memory-info"] : [], ...opcje });
    p = ctx.pages()[0] ?? (await ctx.newPage());
    p.on("pageerror", (e) => W.bledy.push(e.message.slice(0, 200))); p.on("dialog", (d) => d.dismiss().catch(() => {}));
    await p.addInitScript(INIT, pr.atrybuty ?? 0);
    cdp = chrom ? await ctx.newCDPSession(p) : null;
    if (cdp) { await cdp.send("Performance.enable"); await cdp.send("HeapProfiler.enable"); }
  };
  const zamknij = async () => { await ctx?.close().catch(() => {}); if (znacznik) fs.rmSync(znacznik, { recursive: true, force: true }); ctx = null; };
  const dlawik = async (r) => { if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: r }).catch(() => {}); };
  const sterta = async (gc = true) => {
    if (!cdp) return await p.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 104857.6) / 10 : null)).catch(() => null);
    if (gc) { await cdp.send("HeapProfiler.collectGarbage"); await p.waitForTimeout(300); }
    return r1((await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576);
  };
  const metryki = async () => { if (!cdp) return null; const m = await cdp.send("Performance.getMetrics"); const g = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0; return { task: g("TaskDuration") * 1000, script: g("ScriptDuration") * 1000 }; };
  const czekajTekst = (t, lim = 180000) => p.waitForFunction((t) => ((document.body?.textContent || "").includes(t) ? performance.now() : false), t, { polling: "raf", timeout: lim }).then((h) => h.jsonValue());
  const sekcja = async (opis, f) => { try { await f(); } catch (e) { const m = String(e.message || e).split("\n")[0].slice(0, 240); W.bledy.push(`${opis}: ${m}`); log(`  ✗ ${opis}: ${m}`); await p?.screenshot({ path: path.join(katalog, `${nazwa}_blad_${opis.replace(/\W+/g, "_")}.png`) }).catch(() => {}); await dlawik(1); } };

  /** Pomiar sceny 3D: klatki rAF przez `sek` s przy spowolnionym CPU, czas wątku na klatkę, rysowanie, pamięć. */
  const scena = async (klucz, opis, { sek = sekundy, rozgrzewka = 3000 } = {}) => {
    const ok = await p.waitForFunction(() => [...document.querySelectorAll("canvas")].some((c) => c.width > 50 && c.height > 50), null, { timeout: 90000 }).then(() => true).catch(() => false);
    if (!ok) { W.sceny[klucz] = { opis, blad: "brak płótna WebGL" }; log(`  ${opis}: brak płótna`); return; }
    await dlawik(pr.cpu); await p.waitForTimeout(rozgrzewka);
    const a = await metryki();
    const l0 = await p.evaluate(() => { const G = window.__g; G.klatki = []; return { w: G.w, t: G.t, kl: G.kl, dl: G.dlugie.length }; });
    await p.waitForTimeout(sek * 1000);
    const l1 = await p.evaluate(() => { const G = window.__g; const k = G.klatki; G.klatki = null; const r = performance.getEntriesByType("resource"); return { w: G.w, t: G.t, kl: G.kl, klatki: k, dl: G.dlugie.length, plotna: document.querySelectorAll("canvas").length, studio: window.__studio?.perf?.() ?? null, js_kb: Math.round(r.filter((x) => /\.js(\?|$)/.test(x.name)).reduce((a, x) => a + (x.decodedBodySize || x.encodedBodySize || 0), 0) / 1024) }; });
    const b = await metryki(); await dlawik(1);
    const kl = l1.klatki.length || 1, rys = Math.max(1, l1.kl - l0.kl);
    const s = statyKlatek(l1.klatki, pr.budzetMs) ?? {};
    const watek = a && b ? (b.task - a.task) / kl : null;
    const gpu = await p.evaluate(() => window.__gpu());
    const r = { opis, fps: s.fps ?? null, ms_p50: s.ms_p50, ms_p95: s.ms_p95, fps_1proc_low: s.fps_1proc_low, zaciecia_proc: s.zaciecia_proc, klatki_ponad_100ms: s.klatki_ponad_100ms,
      watek_ms_na_klatke: r1(watek), skrypt_ms_na_klatke: a && b ? r1((b.script - a.script) / kl) : null,
      // szacunek kl./s telefonu, gdy GPU nadąża: ograniczenie przez wątek JS (przy spowolnionym CPU), max 60
      fps_cpu_szac: watek ? r1(Math.min(60, 1000 / Math.max(16.7, watek))) : null,
      wywolania_na_klatke: Math.round((l1.w - l0.w) / rys), trojkaty_na_klatke: Math.round((l1.t - l0.t) / rys), plotna: l1.plotna, js_wczytany_kb: l1.js_kb,
      dlugie_zadania: l1.dl - l0.dl, sterta_mb: await sterta(false), gpu, rss: chrom ? rssMB(znacznik) : null, jakosc: l1.studio?.jakosc ?? null };
    W.sceny[klucz] = r;
    log(`  ${opis}: ${r.fps} kl./s (p95 ${r.ms_p95} ms), wątek ${r.watek_ms_na_klatke} ms/kl. → szac. ${r.fps_cpu_szac} kl./s, ${r.wywolania_na_klatke} wywołań, ${r.trojkaty_na_klatke} trójk., GPU ~${gpu.razem_mb} MB (RSS GPU ${r.rss?.gpu ?? "—"} MB), sterta ${r.sterta_mb} MB`);
    await p.screenshot({ path: path.join(katalog, `${nazwa}_${klucz}.png`) }).catch(() => {});
  };
  const klik = async (t, exact = false, lim = 60000) => { const loc = exact ? p.getByText(t, { exact: true }).last() : p.getByText(t).first(); await loc.waitFor({ state: "visible", timeout: lim }); await loc.click({ timeout: lim }); };
  const krok = async (k, tekst, exact, cel, lim) => {
    await klik(tekst, exact); const tk = await czekajTekst(cel, lim); const t0 = await p.evaluate(() => window.__g.klik);
    W.przejscia[k] = Math.round(tk - t0); log(`  ${k}: ${W.przejscia[k]} ms`); await p.waitForTimeout(400);
  };

  log(`• ${pr.nazwa} (${pr.silnik}, CPU ${pr.cpu}×)`);
  await otworz("gra");
  let kariera = false, hak = false;
  try {
    // ——— 1) start zimny (pusta pamięć, sieć telefonu) i ciepły (pamięć HTTP) ———
    await sekcja("start", async () => {
      if (cdp && pr.siec) { await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: pr.siec.opoznienie, downloadThroughput: pr.siec.pobieranie, uploadThroughput: pr.siec.wysylanie }); }
      await dlawik(pr.cpu);
      await p.goto(URL, { waitUntil: "commit", timeout: 300000 });
      wynik.start_zimny_ms = Math.round(await czekajTekst("Nowa kariera", 300000));
      const z = await p.evaluate(() => { const r = performance.getEntriesByType("resource"); const js = r.filter((x) => /\.js(\?|$)/.test(x.name)); const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime; const nav = performance.getEntriesByType("navigation")[0]; return { js_kb: Math.round(js.reduce((a, x) => a + (x.transferSize || x.encodedBodySize || 0), 0) / 1024), plikow: r.length, wszystko_kb: Math.round((r.reduce((a, x) => a + (x.transferSize || x.encodedBodySize || 0), 0) + (nav?.transferSize || 0)) / 1024), fcp: fcp ? Math.round(fcp) : null, dom_ms: nav ? Math.round(nav.domContentLoadedEventEnd) : null }; });
      Object.assign(W.start, { zimny_ms: wynik.start_zimny_ms, ...z });
      wynik.fcp_ms = z.fcp; wynik.pobrane_do_menu_kb = z.wszystko_kb;
      log(`  start zimny: menu po ${wynik.start_zimny_ms} ms (FCP ${z.fcp}, DOMContentLoaded ${z.dom_ms} ms, pobrano ${z.wszystko_kb} KB, JS ${z.js_kb} KB)`);
      await p.waitForTimeout(2500);
      if (cdp && pr.siec) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await p.reload({ waitUntil: "commit" });
      wynik.start_cieply_ms = Math.round(await czekajTekst("Nowa kariera", 300000));
      W.start.cieply_ms = wynik.start_cieply_ms;
      log(`  start ciepły (pamięć HTTP): menu po ${wynik.start_cieply_ms} ms`);
      await dlawik(1);
      wynik.sterta_menu_mb = await sterta();
    });
    // ——— 2) menu 3D (Stadion3DMenu — tło menu głównego) ———
    await sekcja("menu3d", () => scena("menu3d", "menu 3D (stadion w tle)"));
    // ——— 3) nowa kariera: przejścia ekranów kreatora (CPU spowolnione) ———
    await sekcja("kariera", async () => {
      await dlawik(pr.cpu);
      await krok("menu→kreator", "Nowa kariera", false, "Śląskie");
      await krok("województwo→ligi", "Śląskie", true, "Klasa C");
      await krok("liga→kluby", "Klasa C", true, "Racibórz");
      await krok("klub→karta", "Racibórz", false, "Wybierz ›");
      await krok("wybór→pulpit", "Wybierz ›", false, "Pomiń samouczek", 240000);
      await dlawik(1);
      await p.getByText("Pomiń samouczek").first().click({ timeout: 10000 }).catch(() => {});
      await p.waitForTimeout(1500);
      wynik.nowa_kariera_ms = Object.values(W.przejscia).reduce((a, b) => a + b, 0);
      wynik.sterta_kariera_mb = await sterta();
      kariera = true; hak = await p.evaluate(() => !!window.__dz?.stan());
    });
    // ——— 4) zakładki (Event Timing: dotknięcie → namalowana klatka), przy spowolnionym CPU ———
    if (kariera) await sekcja("zakladki", async () => {
      await dlawik(pr.cpu);
      const zak = {};
      for (const z of ["Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub", "Skład", "Tabela", "Mecze", "Transfery", "Więcej", "Klub"]) {
        const od = await p.evaluate(() => performance.now());
        try { await p.getByText(z, { exact: true }).last().click({ timeout: 30000 }); } catch { continue; }
        await p.waitForTimeout(1500);
        const ms = await p.evaluate((od) => { const e = window.__g.zdarzenia.filter((x) => x[1] >= od && /pointer|click|mouse|touch/.test(x[0])); return e.length ? Math.max(...e.map((x) => x[2])) : 16; }, od);
        (zak[z] ||= []).push(ms);
      }
      await dlawik(1);
      W.zakladki = Object.fromEntries(Object.entries(zak).map(([k, v]) => [k, Math.round(Math.min(...v))])); // najlepsze z 2 przejść (drugie: kawałek już wczytany)
      W.zakladki_pierwsze = Object.fromEntries(Object.entries(zak).map(([k, v]) => [k, Math.round(v[0])]));
      const zw = Object.values(W.zakladki); if (zw.length) { wynik.zakladka_sr_ms = Math.round(zw.reduce((a, b) => a + b, 0) / zw.length); wynik.zakladka_max_ms = Math.max(...zw); }
      log(`  zakładki: ${JSON.stringify(W.zakladki)} (pierwsze wejście: ${JSON.stringify(W.zakladki_pierwsze)})`);
    });
    // ——— 5) stadion 3D: Klub → nagłówek z nazwą klubu → widok klubu → „Stadion z lotu ptaka” ———
    if (hak) await sekcja("stadion3d", async () => {
      const nazwaK = await p.evaluate(() => { const s = window.__dz.stan(); return s.kluby[s.mojKlub].nazwa; });
      await p.getByText("Klub", { exact: true }).last().click({ timeout: 20000 });
      await p.waitForTimeout(1000);
      const t0 = Date.now();
      await p.getByText(nazwaK).first().click({ timeout: 20000 });
      const nag = p.getByText("Stadion z lotu ptaka").first();
      await nag.waitFor({ state: "attached", timeout: 60000 }); W.przejscia["pulpit→widok klubu"] = Date.now() - t0;
      await nag.scrollIntoViewIfNeeded({ timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(1500);
      await scena("stadion3d", "stadion 3D (widok klubu)");
      await p.getByLabel("Zamknij widok klubu").first().click({ timeout: 10000 }).catch(() => p.keyboard.press("Escape"));
      await p.waitForTimeout(1500);
    });
    // ——— 6) dni: okres przygotowawczy + N dni przy spowolnionym CPU, zapis; konferencja 3D, gdy wypadnie ———
    if (hak) await sekcja("dni", async () => {
      await dlawik(pr.cpu);
      const okres = await p.evaluate(() => { const D = window.__dz, s = D.stan(); let n = 0; const t0 = performance.now(); while (s.okres && n < 120) { D.dalejDzien(s); s.konferencja = undefined; n++; } return { n, ms: performance.now() - t0 }; });
      wynik.okres_przygotowawczy_ms = Math.round(okres.ms);
      const t = await p.evaluate((N) => { const D = window.__dz, s = D.stan(); const t = []; for (let i = 0; i < N && !s.koniecSezonu && !s.zwolniony; i++) { const t0 = performance.now(); D.dalejDzien(s); t.push(performance.now() - t0); s.konferencja = undefined; } return t; }, dni);
      wynik.dzien_sr_ms = r1(t.reduce((a, b) => a + b, 0) / Math.max(1, t.length)); wynik.dzien_max_ms = r1(Math.max(...t));
      W.dni = { okres_dni: okres.n, dni: t.length };
      log(`  okres ${okres.n} dni: ${wynik.okres_przygotowawczy_ms} ms; dzień śr. ${wynik.dzien_sr_ms} ms (max ${wynik.dzien_max_ms}) z ${t.length} dni`);
      await dlawik(1);
      const zap = await p.evaluate(async () => { const D = window.__dz, s = D.stan(); const t0 = performance.now(); const kb = JSON.stringify(s).length / 1024; const t1 = performance.now(); await D.zapisz(s); return { kb, json: t1 - t0, calosc: performance.now() - t1 }; });
      wynik.zapis_kb = Math.round(zap.kb); wynik.autozapis_ms = Math.round(zap.calosc); W.dni.json_ms = Math.round(zap.json);
      wynik.sterta_dni_mb = await sterta();
      log(`  zapis ${wynik.zapis_kb} KB, autozapis ${wynik.autozapis_ms} ms, sterta ${wynik.sterta_dni_mb} MB`);
    });
    if (hak) await sekcja("konferencja3d", async () => {
      await p.getByText("Klub", { exact: true }).last().click({ timeout: 20000 }).catch(() => {});
      const konf = await p.evaluate(() => { const D = window.__dz, s = D.stan(); for (let i = 0; i < 60 && !s.koniecSezonu && !s.konferencja; i++) D.dalejDzien(s); D.odswiez(); return !!s.konferencja; });
      if (!konf) { W.sceny.konferencja3d = { opis: "konferencja 3D", blad: "nie wypadła w 60 dniach" }; return; }
      const t0 = Date.now();
      await p.waitForFunction(() => [...document.querySelectorAll("canvas")].some((c) => c.width > 50), null, { timeout: 90000 });
      W.przejscia["konferencja→scena 3D"] = Date.now() - t0;
      await scena("konferencja3d", "konferencja 3D", { rozgrzewka: 6000 });
    });
  } finally { await zamknij(); }

  // ——— 7) mecz 3D (Szybki mecz, obraz TV, auto-jakość jak u gracza) — świeża przeglądarka ———
  await otworz("mecz");
  try {
    await sekcja("mecz3d", async () => {
      await p.goto(URL, { timeout: 300000 });
      await p.evaluate(() => { localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true })); });
      await p.reload({ timeout: 300000 });
      const t0 = Date.now();
      const ok = await szybkiMecz(p, { log: (...a) => log("  ", ...a) });
      W.przejscia["menu→mecz 3D (z przedmeczem)"] = Date.now() - t0;
      if (!ok) { W.sceny.mecz3d = { opis: "mecz 3D", blad: "nie weszło w mecz" }; return; }
      await p.getByText("1×").first().click({ timeout: 5000 }).catch(() => {});
      await scena("mecz3d", "mecz 3D", { sek: Math.max(sekundy, 10), rozgrzewka: 12000 }); // auto-jakość schodzi co 2 s
      wynik.sterta_mecz_mb = await sterta();
      W.bledy_gl = await p.evaluate(() => window.__g.bledyGl.slice(0, 5)).catch(() => []);
    });
  } finally { await zamknij(); }

  for (const [k, s] of Object.entries(W.sceny)) {
    if (s.blad) continue;
    wynik[`${k}_fps`] = s.fps; wynik[`${k}_ms_p95`] = s.ms_p95; wynik[`${k}_watek_ms`] = s.watek_ms_na_klatke; wynik[`${k}_fps_szac`] = s.fps_cpu_szac;
    wynik[`${k}_wywolania`] = s.wywolania_na_klatke; wynik[`${k}_gpu_mb`] = s.gpu?.razem_mb ?? null; wynik[`${k}_rss_gpu_mb`] = s.rss?.gpu || null;
  }
  const pk = Object.entries(W.przejscia).filter(([k]) => !k.startsWith("menu→mecz")).map(([, v]) => v);
  if (pk.length) wynik.przejscie_max_ms = Math.max(...pk);
  W.wyniki = wynik;
  return W;
}
