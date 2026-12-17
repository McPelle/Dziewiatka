// Punkt 35 — pomiar zimnego startu zbudowanej strony jak na iPhonie (390×844, UA iOS, CPU 4× wolniej, sieć 4G albo bez dławienia):
//   • menu_s       — „Nowa kariera” widoczne (tekst w DOM),
//   • interakt_s   — pierwsze INTERAKTYWNE menu: menu widoczne i wątek główny wolny (brak długich zadań > 50 ms przez 1 s, jak TTI),
//   • klik_s       — reakcja na „Nowa kariera” (dotyk → ekran wyboru ligi),
//   • wybor_s      — „niecierpliwy gracz”: osobny zimny start, dotyk „Nowa kariera”, gdy tylko się pojawi → ekran wyboru ligi (od nawigacji),
//   • profil CPU do chwili interaktywności: największe koszty wg plików i funkcji (--profil).
// Użycie:  node scripts/paczka-p7/start.cjs <katalog_strony> [--siec 4g|3g|brak] [--cpu 4] [--powtorki 3] [--profil] [--bez3d] [--cieply] [--json plik]
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const KAT = path.resolve(args[0] || "../strona");
const SIEC = opt("--siec", "4g"), CPU = Number(opt("--cpu", 4)), POWT = Number(opt("--powtorki", 3)), PROFIL = args.includes("--profil"), BEZ3D = args.includes("--bez3d"), CIEPLY = args.includes("--cieply"), JSON_OUT = opt("--json", null);
const PROFILE = { "3g": { latency: 562.5, downloadThroughput: (1.6 * 1e6) / 8, uploadThroughput: (0.75 * 1e6) / 8 }, "4g": { latency: 70, downloadThroughput: (12 * 1e6) / 8, uploadThroughput: (4 * 1e6) / 8 }, brak: null };
const TYPY = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".bin": "application/octet-stream" };
const gz = new Map();
const serwer = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split("?")[0]); const p = path.join(KAT, u.endsWith("/") ? u + "index.html" : u);
  if (!p.startsWith(KAT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  const typ = TYPY[path.extname(p)] || "application/octet-stream"; const h = { "Content-Type": typ, "Cache-Control": "max-age=600" };
  if (/text|javascript|json|manifest/.test(typ) && /gzip/.test(req.headers["accept-encoding"] || "")) {
    if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 6 }));
    res.writeHead(200, { ...h, "Content-Encoding": "gzip", "Content-Length": gz.get(p).length }); return res.end(gz.get(p));
  }
  const b = fs.readFileSync(p); res.writeHead(200, { ...h, "Content-Length": b.length }); res.end(b);
});
const sr = (a) => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null;
const med = (a) => { const b = [...a].filter((x) => x != null).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
(async () => {
  await new Promise((ok) => serwer.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${serwer.address().port}/`;
  const wyniki = []; let profilSuma = null;
  for (let r = 0; r < POWT; r++) {
    const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
    const nowyKontekst = async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: CIEPLY ? "allow" : "block", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" });
      if (BEZ3D) await c.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch {} });
      await c.addInitScript(() => { window.__dlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dlugie.push([e.startTime, e.duration]); }).observe({ type: "longtask", buffered: true }); } catch {} });
      if (CIEPLY) { // ciepły start: pierwsza wizyta instaluje service workera (rdzeń + części JS w pamięci), mierzymy NASTĘPNE uruchomienie
        const p0 = await c.newPage(); await p0.goto(url); await p0.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 600000 }).catch(() => {});
        await p0.waitForTimeout(5000); await p0.close();
      }
      return c;
    };
    const ctx = await nowyKontekst();
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    await cdp.send("Network.enable");
    if (PROFILE[SIEC]) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...PROFILE[SIEC] });
    if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
    let bajty = 0; cdp.on("Network.loadingFinished", (e) => { bajty += e.encodedDataLength; });
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
    if (PROFIL && r === 0) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); await cdp.send("Profiler.start"); }
    await p.goto(url, { waitUntil: "commit", timeout: 600000 });
    const t0 = await p.evaluate(() => performance.timeOrigin);
    let menu = null;
    try { await p.waitForFunction(() => { const e = [...document.querySelectorAll("div,span")].find((x) => x.childElementCount === 0 && x.textContent === "Nowa kariera"); return !!e && e.getBoundingClientRect().height > 0; }, null, { timeout: 600000, polling: 50 }); menu = await p.evaluate(() => performance.now() / 1000); } catch {}
    const doMenuMB = +(bajty / 1048576).toFixed(2);
    // interaktywność: cisza bez długich zadań przez 1 s po menu (z dławieniem CPU)
    let interakt = null;
    for (const tw = Date.now(); Date.now() - tw < 120000;) {
      const s = await p.evaluate(() => { const teraz = performance.now(); const d = window.__dlugie; const ost = d.length ? d[d.length - 1] : null; return { teraz, kon: ost ? ost[0] + ost[1] : 0 }; });
      const od = Math.max(s.kon, menu * 1000);
      if (s.teraz - od >= 1000) { interakt = od / 1000; break; }
      await p.waitForTimeout(200);
    }
    let profil = null;
    if (PROFIL && r === 0) { profil = (await cdp.send("Profiler.stop")).profile; await cdp.send("Profiler.disable"); }
    const dlugie = await p.evaluate(() => window.__dlugie.filter((x) => x[0] < 60000).map((x) => [Math.round(x[0]), Math.round(x[1])]));
    let klik = null;
    try { const t1 = Date.now(); await p.getByText("Nowa kariera").first().click({ timeout: 60000 }); await p.waitForFunction(() => /PKO BP Ekstraklasa|Województwo|województw/.test(document.body.innerText), null, { timeout: 120000, polling: 50 }); klik = (Date.now() - t1) / 1000; } catch {}
    // „niecierpliwy gracz”: nowa karta (zimny start), dotyk „Nowa kariera”, gdy tylko się pojawi → czas do ekranu wyboru ligi
    let wybor = null; const wyborSlady = [];
    {
      const ctx2 = await nowyKontekst(); const p2 = await ctx2.newPage(); const c2 = await ctx2.newCDPSession(p2);
      if (PROFILE[SIEC]) { await c2.send("Network.enable"); await c2.send("Network.emulateNetworkConditions", { offline: false, ...PROFILE[SIEC] }); }
      if (CPU > 1) await c2.send("Emulation.setCPUThrottlingRate", { rate: CPU });
      await p2.goto(url, { waitUntil: "commit", timeout: 600000 });
      try {
        // jak palec: dotyk w środek przycisku od razu po pojawieniu się menu (bez czekania Playwrighta na „stabilność”); gdy ekran
        // nie zareagował (zasłonięty albo zajęty wątek) — kolejny dotyk co 700 ms, jak niecierpliwy gracz
        await p2.getByText("Nowa kariera").first().waitFor({ timeout: 600000 }); wyborSlady.push(["menu", await p2.evaluate(() => +(performance.now() / 1000).toFixed(2))]);
        let dotykow = 0;
        for (const tw = Date.now(); Date.now() - tw < 120000;) {
          if (await p2.evaluate(() => /PKO BP Ekstraklasa/.test(document.body.innerText))) break;
          const bb = await p2.getByText("Nowa kariera").first().boundingBox().catch(() => null);
          if (bb) { dotykow++; await p2.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2).catch(() => {}); if (dotykow === 1) wyborSlady.push(["dotyk", await p2.evaluate(() => +(performance.now() / 1000).toFixed(2))]); }
          await p2.waitForTimeout(700);
        }
        wyborSlady.push(["dotyków", dotykow]);
        await p2.waitForFunction(() => /PKO BP Ekstraklasa/.test(document.body.innerText), null, { timeout: 300000, polling: 50 });
        wybor = await p2.evaluate(() => +(performance.now() / 1000).toFixed(2));
      } catch {}
      await c2.detach().catch(() => {}); await ctx2.close();
    }
    const w = { menu_s: menu && +menu.toFixed(2), interakt_s: interakt && +interakt.toFixed(2), klik_s: klik, wybor_s: wybor, wybor_slady: wyborSlady, pobrane_do_menu_MB: doMenuMB, dlugie_zadania: dlugie.length, najdluzsze_ms: dlugie.map((x) => x[1]).sort((a, b) => b - a).slice(0, 5), dlugie: dlugie.filter((x) => x[1] > 100), bledy: bledy.slice(0, 3) };
    wyniki.push(w); console.error(`  próba ${r + 1}: menu ${w.menu_s} s, interaktywne ${w.interakt_s} s, klik ${w.klik_s} s, wybór ligi od zera ${w.wybor_s} s (${w.wybor_slady.map((x) => x.join(" ")).join(", ")}), ${doMenuMB} MB, długie zadania ${dlugie.length} (max ${w.najdluzsze_ms.join("/")} ms)`);
    if (profil) profilSuma = profil;
    await b.close();
  }
  const podsum = { katalog: KAT, siec: SIEC, cpu: CPU, powtorki: POWT, mediana: { menu_s: med(wyniki.map((x) => x.menu_s)), interakt_s: med(wyniki.map((x) => x.interakt_s)), klik_s: med(wyniki.map((x) => x.klik_s)), wybor_s: med(wyniki.map((x) => x.wybor_s)) }, srednia: { menu_s: sr(wyniki.map((x) => x.menu_s).filter((x) => x != null)), interakt_s: sr(wyniki.map((x) => x.interakt_s).filter((x) => x != null)) }, wyniki };
  if (profilSuma) {
    const { nodes, samples, timeDeltas } = profilSuma; const id2 = new Map(nodes.map((n) => [n.id, n])); const self = new Map();
    for (let i = 0; i < samples.length; i++) self.set(samples[i], (self.get(samples[i]) || 0) + (timeDeltas[i] || 0));
    const wgPliku = new Map(), wgFunkcji = new Map();
    for (const [id, us] of self) { const n = id2.get(id); const cf = n.callFrame; const plik = (cf.url || `(${cf.functionName || "program"})`).replace(/^.*\/(_expo|assets)\//, "$1/").replace(/^http:\/\/127[^/]+\//, ""); wgPliku.set(plik, (wgPliku.get(plik) || 0) + us); const k = `${cf.functionName || "(anonim)"} @ ${plik}:${cf.lineNumber}:${cf.columnNumber}`; wgFunkcji.set(k, (wgFunkcji.get(k) || 0) + us); }
    const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k.slice(0, 160), Math.round(v / 1000)]);
    podsum.profil = { wgPliku_ms: top(wgPliku, 12), wgFunkcji_ms: top(wgFunkcji, 30) };
  }
  console.log(JSON.stringify(podsum, null, 1));
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(podsum, null, 1));
  serwer.close(); process.exit(0);
})();
