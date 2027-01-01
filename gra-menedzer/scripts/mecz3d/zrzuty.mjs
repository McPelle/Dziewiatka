#!/usr/bin/env node
// Zrzuty etapów nowego meczu 3D (sesja 4): harness.tsx (esbuild) + Chromium (Playwright, SwiftShader).
//   node scripts/mecz3d/zrzuty.mjs [--etap B] [--wyj scripts/regresja/zrzuty_sesja4]
//   SEKWENCJA=dosrodkowanie,przerzut STAN=po node scripts/mecz3d/zrzuty.mjs --sekwencja --wyj scripts/regresja/zrzuty_sesja4/kadr_dosr
// Każdy zrzut: 1600×1600 JPG (okno 800×800 przy DPR 2), plus sekwencja klatek jako jeden arkusz JPG (< 1 MB).
import { pomiarTelefonu, spisRysowania } from "./spisRysowania.mjs"; import { pamiecGrafiki, pamiecGrup } from "./pamiecGrafiki.mjs"; import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ETAP = arg("--etap", "B"), WYJ = path.resolve(GRA, arg("--wyj", "scripts/regresja/zrzuty_sesja4"));
fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", "mecz3d-harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: !process.env.PROFIL, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true }); { const B = path.join(GRA, "node_modules/three/examples/jsm/libs/basis"); if (fs.existsSync(B)) fs.cpSync(B, H + "/3d/basis", { recursive: true, dereference: true }); } // transkoder KTX2 jak w wydaniu
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright();
const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const bledy = [];
async function strona(hash, ua, vp = { width: 956, height: 440 }, dpr = 2) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, userAgent: ua, hasTouch: true });
  const p = await c.newPage(); if (process.env.OP_GPU) await p.addInitScript(pamiecGrafiki); p.on("pageerror", (e) => { bledy.push(String(e).slice(0, 200)); if (process.env.GLOSNO) console.log("  [stos]", (e.stack ?? "").slice(0, 900)); }); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
  await p.addInitScript((fps) => { localStorage.setItem("dz_fps", fps ? "1" : "0"); localStorage.setItem("dz_renderer", "webgl"); }, hash.includes("fps=1")); if (process.env.OP_DZ) await p.addInitScript((v) => { localStorage.setItem("dz_profil", v); localStorage.setItem("dz_lekka", v === "slaby" ? "1" : "0"); }, process.env.OP_DZ); // OP_DZ=ultra|slaby: ustawienie grafiki gracza
  p.on("console", (m) => { if (process.env.GLOSNO) console.log("  [konsola]", m.type(), m.text().slice(0, 300)); });
  await p.goto(URL0 + "#" + hash);
  if (process.env.OP_PRZEDMECZ) { // SW5: pokaz pilota w przedmeczu: OP_PRZEDMECZ='[["nazwa",[x,y,z],[cel],sekundy lotu]]'
    await p.evaluate(() => localStorage.setItem("dz_przedmecz", "1")); await p.reload(); await p.waitForFunction(() => !!window.__przedmecz && !!window.__otoczenieNowejSceny, null, { timeout: Number(process.env.START_MS || 600000) });
    for (const [n, poz, cel, sek] of JSON.parse(process.env.OP_PRZEDMECZ)) { await p.evaluate((q) => { window.__kameraPrzed = { poz: q.poz, cel: q.cel }; window.__otoczenieNowejSceny.pilot("pokaz", q.sek); }, { poz, cel, sek }); await p.waitForTimeout(Number(process.env.PRZED_MS ?? 5000)); await p.screenshot({ path: path.join(WYJ, `przedmecz_${n}.jpg`), type: "jpeg", quality: 88, timeout: 600000 }); console.log("zrzut", n, JSON.stringify(await p.evaluate(() => ({ t: window.__przedmecz?.t, pilot: window.__otoczenieNowejSceny.stan().akcje.pilot })))); } process.exit(0); }
  try { await p.waitForFunction(() => !!window.__rdzen, null, { timeout: Number(process.env.START_MS || 150000) }); }
  catch (e) { await p.screenshot({ path: path.join(H, "blad.png") }); console.log("BŁĘDY:", bledy); throw e; }
  return { p, c };
}
/** D10: żaden element HUD poza kadrem (prostokąty testID w oknie przeglądarki). */
async function wKadrze(p, opis) {
  const w = await p.evaluate(() => { const ids = ["tabelka-wyniku", "minimapa", "galka", "przyciski-atak", "przyciski-obrona", "znacznik"]; const out = [];
    for (const id of ids) for (const el of document.querySelectorAll(`[data-testid="${id}"]`)) { const r = el.getBoundingClientRect(); if (!r.width) continue; out.push({ id, ok: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, r: [r.left, r.top, r.right, r.bottom].map(Math.round) }); }
    return out; });
  const zle = w.filter((x) => !x.ok && x.id !== "znacznik");
  console.log(`  kontrola kadru (${opis}): ${zle.length ? "BŁĄD " + JSON.stringify(zle) : "OK — " + w.length + " elementów w kadrze"}`);
  if (zle.length) bledy.push(`element poza kadrem (${opis})`);
}
const zapisz = async (p, nazwa) => { const f = path.join(WYJ, `${ETAP}_${nazwa}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); };
/** czeka aż warunek na rdzeniu (string JS z `r` = __rdzen) będzie prawdziwy */
const czekaj = (p, war, ms = 240000) => p.waitForFunction(new Function("return (function(r){ return " + war + "; })(window.__rdzen)"), null, { timeout: ms, polling: 100 }).catch(() => console.log("  (nie doczekano:", war, ")"));
const ua17 = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const UA17 = ua17;
// --wydajnosc: profile urządzeń (iPhone 17 Pro Max, najsłabszy iPhone SE/XR, najsłabszy Android Mali-G52): szczebel, trójkąty,
// wywołania, pamięć GPU (geometrie/tekstury), sterta JS, czas logiki i wysyłania poleceń na CPU. Czas GPU na SwiftShaderze
// nie odpowiada telefonom — w raporcie tylko CPU i obciążenie sceny; klatki/s mierzy się na urządzeniu (licznik ?fps=1).
if (process.argv.includes("--wydajnosc")) {
  // jak bramka scen (studio-meczu/sceny.mjs): dławienie CPU przez CDP ×4 na słabych profilach (telefon ≈ 4× wolniejszy rdzeń),
  // rozdzielczość i szczebel z profilu urządzenia; czasy klatek rAF (mediana, p95), długie zadania (PerformanceObserver „longtask”),
  // fazy startu sceny (__startSceny: montaż → pierwsza klatka), CPU klatki (logika, wysłanie poleceń, szkielety), wywołania rysowania.
  // Uwaga: GPU to SwiftShader (rasteryzacja na CPU) — rAF jest tu górną granicą kosztu; budżet CPU wątku głównego jest miarodajny.
  const UA_SE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  const UA_AND = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
  const wyniki = [];
  for (const [nazwa, ua, vp, dpr, profil, dl] of [["iPhone 17 Pro Max", UA17, { width: 956, height: 440 }, 3, "iphone17promax", 1], ["iPhone SE 2 (A13, 3 GB)", UA_SE, { width: 667, height: 375 }, 2, "iphoneSlaby", 4], ["iPhone XR (A12, 3 GB)", UA_SE, { width: 896, height: 414 }, 2, "iphoneSlaby", 4], ["Android Mali-G52, 4 GB", UA_AND, { width: 800, height: 360 }, 2, "slaby", 4]].filter(([n]) => !process.env.TYLKO || n.includes(process.env.TYLKO))) {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: dpr, userAgent: ua, hasTouch: true }); const p = await c.newPage();
    await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); window.__dlugie = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__dlugie.push(Math.round(e.duration)); }).observe({ type: "longtask", buffered: true }); } catch { /* */ } });
    const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: dl });
    await p.goto(URL0 + "#tempo=1&staly=1&profil=" + profil + (process.env.HASH ?? "")); await p.waitForFunction(() => !!window.__startSceny?.pierwszaKlatka, null, { timeout: 600000 });
    const start = await p.evaluate(() => ({ ...window.__startSceny })), dlugieStart = await p.evaluate(() => window.__dlugie.splice(0));
    await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(12000);
    if (process.env.PROFIL) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); await p.waitForTimeout(6000); const { profile: pr } = await cdp.send("Profiler.stop");
      const self = new Map(), byId = new Map(pr.nodes.map((n) => [n.id, n])); pr.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`; self.set(k, (self.get(k) || 0) + (pr.timeDeltas[i] || 0) / 1000); });
      console.log(nazwa, "PROFIL 6 s (ms własne):", [...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(" | ")); }
    await p.evaluate((n) => { window.__klatekPomiaru = n; }, Number(process.env.KLATEK || 90)); const kl = await p.evaluate(() => new Promise((ok) => { const t = []; let o = performance.now(); const f = (x) => { t.push(x - o); o = x; if (t.length < (Number(window.__klatekPomiaru) || 90)) requestAnimationFrame(f); else ok(t.slice(5)); }; requestAnimationFrame(f); }));
    kl.sort((a, b) => a - b); const med = kl[kl.length >> 1], p95 = kl[Math.floor(kl.length * 0.95)];
    const w = await p.evaluate(() => ({ ...window.__rdzen.narz.pomiar, bufor: `${window.__rdzen.kamera ? document.querySelector("canvas")?.width + "×" + document.querySelector("canvas")?.height : ""}`, stertaMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }));
    const dlugieGra = await p.evaluate(() => window.__dlugie.splice(0));
    // ROZKLAD=1: koszt CPU klatki wg składników (różnica po wyłączeniu): murawa (i prosta zastępcza), postacie, trybuny z kibicami, cienie
    if (process.env.ROZKLAD) { const miar = async () => { await p.waitForTimeout(9000); return p.evaluate(() => { const m = window.__rdzen.narz.pomiar; return { cpu: +(m.msLogiki + m.msRysowania).toFixed(2), log: +m.msLogiki.toFixed(2), rys: +m.msRysowania.toFixed(2), szk: +m.msSzkieletow.toFixed(2), wyw: m.wywolania, tr: m.trojkaty }; }); };
      const tab = [{ wariant: "całość", ...(await miar()) }];
      for (const [n, wl] of [["murawaProsta", true], ["murawa", false], ["postacie", false], ["trybuny", false], ["cienie", false]]) {
        await p.evaluate(([n2, w2]) => window.__rdzen.narz.skladnik(n2, w2), [n, wl]); tab.push({ wariant: `${n} ${wl ? "wł." : "wył."}`, ...(await miar()) });
        await p.evaluate(([n2, w2]) => window.__rdzen.narz.skladnik(n2, !w2), [n, wl]);
      }
      console.log(nazwa, "ROZKŁAD:"); console.table(tab); }
    if (process.env.ROZBICIE) { const r = await p.evaluate(() => window.__rdzen.narz.rozbicie()); console.log(nazwa); console.table(r.slice(0, 14)); }
    const cpu = w.msLogiki + w.msRysowania;
    wyniki.push({ urzadzenie: nazwa, dlawienie: dl, szczebel: w.szczebel, bufor: w.bufor, wywolania: w.wywolania, trojkaty: w.trojkaty, msCPU: +cpu.toFixed(2), msSzkieletow: +w.msSzkieletow.toFixed(2), klCPU: Math.round(1000 / Math.max(cpu, 1e-3)), rafMed: +med.toFixed(1), rafP95: +p95.toFixed(1),
      startMs: start.pierwszaKlatka, fazy: start, dlugieStartMaks: Math.max(0, ...dlugieStart), dlugieStartN: dlugieStart.length, dlugieGraMaks: Math.max(0, ...dlugieGra), stertaMB: w.stertaMB });
    await c.close();
  }
  console.table(wyniki.map(({ fazy, ...x }) => x)); for (const x of wyniki) console.log(x.urzadzenie, "fazy:", JSON.stringify(x.fazy));
  fs.writeFileSync(path.join(WYJ, `${ETAP}_wydajnosc.json`), JSON.stringify(wyniki, null, 1));
  await b.close(); srv.close(); process.exit(0);
}
// --sektor-gosci: kibice gości w barwach drużyny gości (zbudujStadion goscie: róg trybuny za bramką gości, x > 0, z < 0) —
// SG_PAR="&zgoda=1" | "&wsparcie=1", SG_NOC=0; dzień i noc, ujęcie kamery narzędzi na sektor (szeroko i bliżej) i na młyn; wypisuje narz.goscie (sektory „W/E:ile/n”, m.sektorGosci)
if (process.argv.includes("--sektor-gosci")) {
  const wyj = path.join(WYJ, "sektor_gosci"); fs.mkdirSync(wyj, { recursive: true });
  for (const noc of (process.env.SG_NOC ?? "0,1").split(",")) {
    const { p, c } = await strona(`tempo=1&profil=komputer&noc=${noc}&widzowie=${process.env.WIDZOWIE || "30000"}${process.env.SG_PAR ?? ""}`, UA17, { width: 800, height: 367 }, 1);
    await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(5000);
    console.log(`  noc=${noc}:`, JSON.stringify(await p.evaluate(() => ({ goscie: window.__rdzen.narz.goscie, para: [window.__mecz.s.kluby[window.__mecz.m.dom.klubId]?.nazwa, window.__mecz.s.kluby[window.__mecz.m.gosc.klubId]?.nazwa] }))));
    for (const [n, k] of [["szeroko", { poz: [8, 14, 18], cel: [58, 6, -26], fov: 40 }], ["blisko", { poz: [40, 6, -14], cel: [60, 7, -30], fov: 34 }], ["mlyn", { poz: [-34, 9, 6], cel: [-62, 6, 0], fov: 46 }]]) {
      await p.evaluate((k) => { window.__rdzen.narz.kamera = k; window.__klatka = 0; }, k); await p.waitForTimeout(1800);
      const f = path.join(wyj, `${noc === "1" ? "noc" : "dzien"}_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
    }
    await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --msaa: MSAA celu kompozytora (MeczGrany3D, PROBKI_MSAA przy gęstości < 2,5). Pomiar czasu klatki na profilu „slaby” na
// szczeblu „średnia” (kompozytor; stały regulator i krok, ten sam scenariusz z ziarna 42): mediana i p95 odstępów rAF z MSAA_KLATKI
// (600) klatek dla próbek z MSAA_WARIANTY (domyślnie 0,4), każdy wariant w świeżej stronie. Potem zrzuty konturów przed/po na tej
// samej klatce (czas zatrzymany): DPR 1 (profil komputer) i DPR ~1,7 (iPhone SE/XR na „średniej”: 667×375 × 2 × skala 0,85).
if (process.argv.includes("--msaa")) {
  const UA_AND = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
  const wyj = path.join(WYJ, "msaa"); fs.mkdirSync(wyj, { recursive: true }); const tab = [];
  if (!process.env.TYLKO_ZRZUTY) for (const n of (process.env.MSAA_WARIANTY || "0,4").split(",").map(Number)) {
    const { p, c } = await strona("tempo=1&staly=1&profil=slaby&szczebel=2&widzowie=" + (process.env.WIDZOWIE || "8000"), UA_AND, { width: 800, height: 360 }, 2);
    await p.evaluate((n) => { window.__rdzen.narz.msaa = n; window.__klatka = 1 / 60; }, n); await p.waitForTimeout(8000);
    const kl = await p.evaluate((ile) => new Promise((ok) => { const t = []; let o = performance.now(); const f = (x) => { t.push(x - o); o = x; if (t.length < ile) requestAnimationFrame(f); else ok(t); }; requestAnimationFrame(f); }), +(process.env.MSAA_KLATKI || 600));
    const w = await p.evaluate(() => ({ ...window.__rdzen.narz.pomiar, probki: window.__rdzen.narz.probkiMsaa, ratio: (document.querySelector("canvas")?.width ?? 0) / (document.querySelector("canvas")?.clientWidth || 1) }));
    kl.sort((a, b) => a - b); const med = kl[kl.length >> 1], p95 = kl[Math.floor(kl.length * 0.95)];
    tab.push({ probki: n, faktycznie: w.probki, szczebel: w.szczebel, gestosc: +w.ratio.toFixed(2), klatek: kl.length, medianaMs: +med.toFixed(1), p95Ms: +p95.toFixed(1), msRysowaniaCPU: +w.msRysowania.toFixed(2) });
    console.log("  ", JSON.stringify(tab[tab.length - 1])); await c.close();
  }
  if (tab.length > 1) { const b0 = tab[0]; for (const t of tab.slice(1)) console.log(`  próbki ${t.probki}: mediana ${b0.medianaMs} → ${t.medianaMs} ms (${(100 * (t.medianaMs / b0.medianaMs - 1)).toFixed(1)}%), p95 ${b0.p95Ms} → ${t.p95Ms} ms (${(100 * (t.p95Ms / b0.p95Ms - 1)).toFixed(1)}%)`);
    fs.writeFileSync(path.join(wyj, "pomiar.json"), JSON.stringify(tab, null, 1)); }
  // zrzuty konturów: ta sama klatka bez MSAA (0) i z MSAA (auto), wycinek powiększony ×3 bez wygładzania
  const UA_SE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  for (const [nazwa, hash, ua, vp, dpr] of [["dpr1", "tempo=1&staly=1&profil=komputer&szczebel=2&widzowie=8000", UA17, { width: 800, height: 367 }, 1], ["dpr1_7_iphoneSE", "tempo=1&staly=1&profil=iphoneSlaby&szczebel=2&widzowie=8000", UA_SE, { width: 667, height: 375 }, 2]]) {
    if (process.env.TYLKO_POMIAR) break;
    const { p, c } = await strona(hash, ua, vp, dpr); await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 0; });
    const kadry = [];
    for (const n of [0, undefined]) { await p.evaluate((n) => { window.__rdzen.narz.msaa = n ?? undefined; }, n); await p.waitForTimeout(1500);
      const st = await p.evaluate(() => ({ probki: window.__rdzen.narz.probkiMsaa, ratio: +((document.querySelector("canvas")?.width ?? 0) / (document.querySelector("canvas")?.clientWidth || 1)).toFixed(2) }));
      // wycinek wokół piłki (rzut na ekran z kamery sceny)
      const pk = await p.evaluate(() => { const r = window.__rdzen, b = r.o.pilka.p, fl = (window.__mecz?.m?.polowa ?? 1) % 2 === 0 ? -1 : 1, V = r.kamera.position.constructor;
        const v = new V(b[0] * fl, b[1], b[2] * fl).project(r.kamera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; });
      const cw = Math.round(vp.width * 0.34), ch = Math.round(vp.height * 0.36), x = Math.max(0, Math.min(vp.width - cw, Math.round(pk[0] - cw / 2))), y = Math.max(0, Math.min(vp.height - ch, Math.round(pk[1] - ch / 2)));
      const pelny = (await p.screenshot({ type: "jpeg", quality: 85 })).toString("base64"), wyc = (await p.screenshot({ type: "png", clip: { x, y, width: cw, height: ch } })).toString("base64");
      kadry.push({ n: st.probki, ratio: st.ratio, pelny, wyc }); console.log(`  ${nazwa}: próbki ${st.probki}, gęstość ${st.ratio}`); }
    const ark = await c.newPage(); await ark.setViewportSize({ width: 1400, height: 400 });
    await ark.setContent(`<body style="margin:0;background:#000;color:#fff;font:13px sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:3px">${kadry.map((k) => `<div style="position:relative"><img style="width:100%;display:block;image-rendering:pixelated" src="data:image/png;base64,${k.wyc}"><span style="position:absolute;left:4px;top:3px;background:#000a;padding:1px 5px">${nazwa} · gęstość ${k.ratio} · ${k.n > 0 ? "MSAA " + k.n : k.n === 0 ? "bez MSAA (przed)" : "antialias płótna"} · wycinek ×3</span></div>`).join("")}</body>`);
    const f = path.join(wyj, `kontury_${nazwa}.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 80, fullPage: true }); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
    fs.writeFileSync(path.join(wyj, `kadr_${nazwa}_po.jpg`), Buffer.from(kadry[1].pelny, "base64")); await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --zgodnosc-pilki: naturalna gra (bez wstrzykiwania), piłka w obrazie na żywo vs ta sama klatka z bufora powtórki (narz.obrazBufora —
// ta sama funkcja co odtwarzanie), aż w buforze będzie ≥ 30 klatek z przesunięciem osłony > 2 cm (prowadzenie przy rywalu)
if (process.argv.includes("--zgodnosc-pilki")) {
  const { p, c } = await strona("tempo=1&profil=" + (process.env.PROFIL_URZ || "slaby") + "&widzowie=0", UA17, { width: 640, height: 300 }, 1);
  await p.evaluate(() => { window.__rdzen.narz.diagPilki = []; window.__klatka = 1 / 60; });
  let w = null; const t0 = Date.now();
  while (Date.now() - t0 < Number(process.env.ZG_MS || 600000)) { await p.waitForTimeout(5000);
    w = await p.evaluate(() => { const r = window.__rdzen.narz, d = r.diagPilki, zyw = new Map(); for (const e of d) zyw.set(e[0], e);
      let n = 0, maks = 0, osl = 0, oslMaks = 0; for (const [nr, e] of zyw) { const b = r.obrazBufora(nr); if (!b) continue; n++; maks = Math.max(maks, Math.hypot(b[0] - e[1], b[1] - e[2], b[2] - e[3])); if (e[5] > 0.02) osl++; oslMaks = Math.max(oslMaks, e[5]); }
      if (d.length > 4000) d.splice(0, d.length - 2000); return { porownane: n, maksM: maks, klatekZOslona: osl, oslonaMaksM: +oslMaks.toFixed(3), t: +window.__rdzen.o.t.toFixed(1) }; });
    console.log("  ", JSON.stringify(w)); if (w.klatekZOslona >= 30) break; }
  console.log("  ZGODNOŚĆ PIŁKI (bufor vs na żywo):", JSON.stringify(w));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --powtorka-ujecia: gol wstrzyknięty minutą (rajd + strzał), potem powtórka gola: zrzut każdego ujęcia (DPR 1, małe JPG) i pomiar
// zgodności piłki: obraz piłki w powtórce vs na żywo dla tych samych klatek bufora (narz.diagPilki). POMIN=1 — test pominięcia.
if (process.argv.includes("--powtorka-ujecia")) {
  const { p, c } = await strona("tempo=1&profil=" + (process.env.PROFIL_URZ || "iphone17promax") + "&widzowie=" + (process.env.WIDZOWIE ?? "0"), UA17, { width: 800, height: 367 }, 1);
  await p.waitForTimeout(3000); { const wj = path.join(WYJ, "powtorka_mg3d"); fs.mkdirSync(wj, { recursive: true }); await p.screenshot({ path: path.join(wj, "00_na_zywo.jpg"), type: "jpeg", quality: 70 }); } // minuta wstrzyknięta w trakcie bieżącej (odgrywacz zaczyna ją od razu; tylko test)
  await p.evaluate(() => { const r = window.__rdzen, m = window.__mecz.m, a = m.dom.naBoisku[9], b2 = m.dom.naBoisku[10] ?? a; r.narz.diagPilki = [];
    r.o.minuta({ sek: [{ x: 58, y: 50, nosnik: a }, { x: 72, y: 50, nosnik: a }, { x: 80, y: 49, nosnik: a }, { x: 85, y: 52, nosnik: a }, { x: 100, y: 46, h: 1.4, nosnik: a, zdarzenie: "gol" }], klucz: "zrzut|gol", delta: { strz: [1, 0], faule: [0, 0], gole: [1, 0] }, kartki: [] });
    window.__klatka = 1 / 60; });
  await p.waitForFunction(() => !!window.__rdzen.narz.powtorka, null, { timeout: 1500000, polling: 100 });
  const t0 = Date.now(); await p.evaluate(() => { window.__klatka = 1 / 60;
    // próbnik ekspozycji zbliżeń (2.1.24): ujęcie powtórki i bliskość w każdej klatce rAF — mruganie przy cięciach
    window.__bl = []; const f = () => { const n = window.__rdzen.narz; if (n.powtorka || window.__bl.length < 2) window.__bl.push([n.powtorka ?? "-", +(n.bliskosc ?? -1).toFixed(3)]); if (window.__bl.length < 20000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const wyj = path.join(WYJ, "powtorka_mg3d"); fs.mkdirSync(wyj, { recursive: true });
  const byly = new Set(), kol = [], seria = []; let pominieto = false;
  for (;;) {
    const st = await p.evaluate(() => ({ uj: window.__rdzen.narz.powtorka, u: window.__rdzen.narz.powtorkaU ?? 0.5 }));
    if (!st.uj) break;
    if (process.env.POMIN && !pominieto && byly.size >= 2) { pominieto = true; await p.mouse.click(400, 180); console.log("  pominięcie w ujęciu", st.uj); }
    if (st.uj === "pilkaWSiatce" && !seria.length && !process.env.POMIN) { // seria 4 klatek tej samej akcji (zatrzymanie czasu na klatce)
      for (const [nazwa, war] of [["przed linią", "d >= -1.2"], ["na linii", "d >= -0.05"], ["w siatce", "d >= 0.9"], ["po ugięciu siatki", "pp[4] >= 36"]]) {
        const ok = await p.waitForFunction(new Function(`const n = window.__rdzen.narz, pp = n.powtorkaPilka; if (n.powtorka !== "pilkaWSiatce" || !pp) return n.powtorka !== "pilkaWSiatce" && n.powtorka !== "plansza" ? "koniec" : false; const d = Math.sign(pp[3]) * (pp[0] - pp[3]); if (${war}) { window.__klatka = 0; return true; } return false;`), null, { timeout: 600000, polling: "raf" }).then((h) => h.jsonValue()).catch(() => false);
        if (ok !== true) { console.log("  seria: nie doczekano", nazwa); break; }
        await p.waitForTimeout(400); const pp = await p.evaluate(() => window.__rdzen.narz.powtorkaPilka);
        seria.push([(await p.screenshot({ type: "jpeg", quality: 70 })).toString("base64"), `${nazwa} · x−x<sub>bramki</sub> ${(Math.sign(pp[3]) * (pp[0] - pp[3])).toFixed(2)} m, y ${pp[1].toFixed(2)} m${pp[4] >= 0 ? " · dobieg " + pp[4] : ""}`]);
        console.log("  seria:", nazwa, JSON.stringify(pp.map((v) => +v.toFixed(2)))); await p.evaluate(() => { window.__klatka = 1 / 60; });
      }
      if (seria.length) { const ark = await c.newPage(); await ark.setViewportSize({ width: 1200, height: 560 });
        await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr;gap:2px">${seria.map(([k, o]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;bottom:3px;color:#fff;font:13px sans-serif;background:#000a;padding:1px 5px">${o}</span></div>`).join("")}</body>`);
        const f = path.join(wyj, "06_seria_pilka_w_siatce.jpg"); await ark.screenshot({ path: f, type: "jpeg", quality: 70, fullPage: true }); await ark.close(); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); }
      continue; }
    const klucz = st.uj; if (!byly.has(klucz) && st.u >= (st.uj === "plansza" ? 0.45 : 0.5)) { byly.add(klucz); const f = path.join(wyj, `${String(byly.size).padStart(2, "0")}_${st.uj}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 70 }); kol.push(st.uj); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); }
    await p.waitForTimeout(150);
  }
  console.log("  BLISKOŚĆ w powtórce:", JSON.stringify(await p.evaluate(() => { const b = window.__bl, uj = {}; let zw = 0, skoki = 0, przedB = null, przedU = null;
    for (const [u, v] of b) { const s = (uj[u] ??= { n: 0, min: 9, max: -9 }); s.n++; s.min = Math.min(s.min, v); s.max = Math.max(s.max, v);
      if (przedB !== null) { const dd = v - przedB; if (Math.abs(dd) > 0.4) skoki++; if (przedU === u && dd !== 0 && s.kier && Math.sign(dd) !== s.kier) zw++; if (dd !== 0) s.kier = Math.sign(dd); } przedB = v; przedU = u; }
    for (const s of Object.values(uj)) delete s.kier; return { klatek: b.length, ujecia: uj, skokowPowyzej04: skoki, zawrotowWUjeciu: zw }; })));
  console.log("  powtórka: ujęcia", kol.join(" → "), "· czas ściany", ((Date.now() - t0) / 1000).toFixed(0), "s");
  await p.waitForTimeout(800);
  const w = await p.evaluate(() => { const d = window.__rdzen.narz.diagPilki, zyw = new Map(), odt = []; for (const e of d) { if (e[4] === 1) odt.push(e); else if (!e[4]) zyw.set(e[0], e); } // 2 = dobieg do siatki (celowo poza grą)
    let n = 0, maks = 0, sr = 0, oslMaks = 0, oslN = 0; for (const e of odt) { const z = zyw.get(e[0]); if (!z) continue; const dd = Math.hypot(e[1] - z[1], e[2] - z[2], e[3] - z[3]); n++; sr += dd; maks = Math.max(maks, dd); oslMaks = Math.max(oslMaks, e[5]); if (e[5] > 0.01) oslN++; }
    return { porownane: n, odtworzonych: odt.length, maksM: maks, srM: n ? sr / n : 0, oslonaMaksM: oslMaks, klatekZOslona: oslN, buforKB: Math.round((window.__rdzen.narz.buforPowtorkiB ?? 0) / 1024) }; });
  console.log("  ZGODNOŚĆ PIŁKI powtórka vs na żywo:", JSON.stringify(w));
  console.log("  piłka na żywo (co 10. klatka, ostatnie 3 s przed powtórką):", JSON.stringify(await p.evaluate(() => { const dd = window.__rdzen.narz.diagPilki, mR = Math.max(...dd.filter((e) => e[4] === 1).map((e) => e[0])); const zyw = dd.filter((e) => !e[4] && e[0] <= mR).slice(-260); return zyw.filter((_, i) => i % 10 === 0).map((e) => [e[0], +e[1].toFixed(1), +e[2].toFixed(1), +e[3].toFixed(1), +e[5].toFixed(2)]); })));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --pamiec-postaci (2.1.27, koordynator: GPU szczyt 647 MB — bufory ~100 MB, tekstury morfów 81 MB): spis geometrii sceny —
// unikalne geometrie z morfami (liczba celów, wierzchołki, części, ile siatek je dzieli, czy wagi zmieniają się w czasie),
// bufory (atrybuty) i ich bajty wg rodzaju obiektu (postacie / reszta), tekstury morfów (szac. wierzchołki × wektory × cele × 16 B)
if (process.argv.includes("--pamiec-postaci")) {
  const { p, c } = await strona(`tempo=1&profil=${process.env.SW_PROFIL || "iphone17promax"}`, UA17, { width: 956, height: 440 }, 1);
  await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 1 / 60; });
  const spis = () => p.evaluate(() => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent;
    const post = new Set(); for (const pc of r.narz.postacie.values()) pc.g.traverse((x) => post.add(x));
    const geo = new Map(), attr = new Map(); let bP = 0, bR = 0, nP = 0, nR = 0;
    sc.traverse((x) => { if (!x.isMesh || !x.geometry) return; const g = x.geometry, jestP = post.has(x);
      for (const a of [...Object.values(g.attributes), ...(g.index ? [g.index] : [])]) { const arr = a.array; if (attr.has(arr)) continue; attr.set(arr, 1); if (jestP) { bP += arr.byteLength; nP++; } else { bR += arr.byteLength; nR++; } }
      const ma = g.morphAttributes?.position; if (!ma?.length) return; let e = geo.get(g.uuid);
      if (!e) { const vec = 1 + (g.morphAttributes.normal ? 1 : 0) + (g.morphAttributes.color ? 1 : 0); e = { cz: x.userData?.czesc ?? x.name, cele: ma.length, wierzch: g.attributes.position.count, wektory: vec, siatek: 0, wagi: (x.morphTargetInfluences ?? []).map((v) => +v.toFixed(3)).join(",").slice(0, 60) }; geo.set(g.uuid, e); }
      e.siatek++; e.MBtekstury = +((e.wierzch * e.wektory * e.cele * 16) / 1048576).toFixed(1); });
    return { geometrieZMorfami: [...geo.values()], buforyPostaci: { n: nP, MB: +(bP / 1048576).toFixed(1) }, buforyReszta: { n: nR, MB: +(bR / 1048576).toFixed(1) }, info: r.narz.pomiar ? { geometrie: r.narz.pomiar.geometrie, tekstury: r.narz.pomiar.tekstury } : null }; });
  const A = await spis(); await p.waitForTimeout(6000); const B = await spis();
  const G = A.geometrieZMorfami; console.log("PAMIĘĆ POSTACI:", JSON.stringify({ geometrieZMorfami: G.length, MBteksturMorfow: +G.reduce((x, e) => x + e.MBtekstury, 0).toFixed(1), cele: [...new Set(G.map((e) => e.cele))], buforyPostaci: A.buforyPostaci, buforyReszta: A.buforyReszta, info: A.info }));
  console.log("  morfy:", G.map((e) => `${e.cz}:${e.wierzch}w×${e.cele}=${e.MBtekstury}MB/${e.siatek}`).join(" "));
  console.log("WAGI po 6 s (zmiana = morfy animowane):", JSON.stringify(B.geometrieZMorfami.map((e, i) => [e.cz, e.wagi !== A.geometrieZMorfami[i]?.wagi])));
  await c.close(); await b.close(); srv.close(); process.exit(0);
}
// --wyciek-js (2.1.27, koordynator: JS 670 MB po 229 s → 723 MB po 521 s): sterta JS po wymuszonym GC (CDP) co WJ_CO s przez WJ_S s
// meczu na murawie, liczba obiektów three (geometrie, tekstury, programy) i największe przyrosty konstruktorów (Runtime.queryObjects)
if (process.argv.includes("--wyciek-js")) {
  const { p, c } = await strona(`tempo=1&profil=${process.env.SW_PROFIL || "iphone17promax"}`, UA17, { width: 956, height: 440 }, 1);
  const cdp = await c.newCDPSession(p); await cdp.send("HeapProfiler.enable");
  const CO = +(process.env.WJ_CO || 30), ILE = +(process.env.WJ_S || 360), t0 = Date.now(); await p.waitForTimeout(9000);
  const licz = async () => { const w = {}; for (const k of ["Object", "Array", "Float32Array", "Map", "Set", "Function"]) { try { const { result } = await cdp.send("Runtime.evaluate", { expression: k + ".prototype" });
      const q = await cdp.send("Runtime.queryObjects", { prototypeObjectId: result.objectId }); const n = await cdp.send("Runtime.callFunctionOn", { objectId: q.objects.objectId, functionDeclaration: "function(){return this.length}", returnByValue: true }); w[k] = n.result.value; } catch { w[k] = -1; } } return w; };
  const probka = async () => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const h = await cdp.send("Runtime.getHeapUsage");
    const r = await p.evaluate(() => { const r = window.__rdzen, i = r.narz.pomiar ?? {}; return { t: +(r.od?.t ?? 0).toFixed(0), geo: i.geometrie, tex: i.tekstury, prog: i.programy }; });
    return { s: Math.round((Date.now() - t0) / 1000), MB: +(h.usedSize / 1048576).toFixed(1), ...r, ...(process.env.WJ_OBIEKTY ? { obiekty: await licz() } : {}) }; }; // licz: wyniki queryObjects trzyma CDP — sam zawyża przyrost
  if (process.env.WJ_MIGAWKI) { // dwie migawki sterty co WJ_MIGAWKI s — przyrost wg (typ, nazwa) węzłów
    const migawka = async () => { await cdp.send("HeapProfiler.collectGarbage"); let txt = ""; const f = (e) => { txt += e.chunk; }; cdp.on("HeapProfiler.addHeapSnapshotChunk", f);
      await cdp.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false }); cdp.off("HeapProfiler.addHeapSnapshotChunk", f); const S = JSON.parse(txt); txt = "";
      const m = S.snapshot.meta, NF = m.node_fields.length, iT = m.node_fields.indexOf("type"), iN = m.node_fields.indexOf("name"), iS = m.node_fields.indexOf("self_size"), typy = m.node_types[0];
      const w = new Map(); for (let i = 0; i < S.nodes.length; i += NF) { const t = typy[S.nodes[i + iT]]; let n = S.strings[S.nodes[i + iN]]; if (t === "string" || t === "concatenated string" || t === "sliced string") n = "(str)"; else if (t === "code") n = "(code)"; else n = n.slice(0, 60);
        const k = t + " " + n, e = w.get(k) ?? [0, 0]; e[0]++; e[1] += S.nodes[i + iS]; w.set(k, e); } return w; };
    const A = await migawka(); await p.waitForTimeout(+process.env.WJ_MIGAWKI * 1000); const B = await migawka();
    const d = [...B].map(([k, v]) => { const a = A.get(k) ?? [0, 0]; return [k, v[0] - a[0], v[1] - a[1]]; }).sort((x, y) => y[2] - x[2]);
    console.log("PRZYROST MIGAWEK (węzły, KB):"); for (const [k, n, by] of d.slice(0, 30)) console.log("  ", n, (by / 1024).toFixed(0), k);
    await c.close(); await b.close(); srv.close(); process.exit(0); }
  if (process.env.WJ_PROBKI) { // miejsca alokacji obiektów, które przeżyły GC (próbkowanie sterty) — kto trzyma przyrost
    await probka(); await cdp.send("HeapProfiler.startSampling", { samplingInterval: 4096 }); await p.waitForTimeout(+process.env.WJ_PROBKI * 1000);
    await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const { profile } = await cdp.send("HeapProfiler.getSamplingProfile");
    const naStos = []; const idz = (n, st) => { const f = n.callFrame, s2 = [...st, `${f.functionName || "(anon)"}@${(f.url || "").split("/").pop()}:${f.lineNumber}`]; if (n.selfSize) naStos.push([n.selfSize, s2.slice(-6).join(" < ")]); for (const k of n.children) idz(k, s2); };
    idz(profile.head, []); const sum = new Map(); for (const [b, k] of naStos) sum.set(k, (sum.get(k) ?? 0) + b);
    console.log("ALOKACJE ŻYWE (KB, stos od wywołującego):"); for (const [k, v] of [...sum].sort((x, y) => y[1] - x[1]).slice(0, 25)) console.log("  ", (v / 1024).toFixed(0), k.split(" < ").reverse().join(" < "));
    await c.close(); await b.close(); srv.close(); process.exit(0); }
  const wyn = [await probka()]; console.log("WYCIEK JS", JSON.stringify(wyn[0]));
  while ((Date.now() - t0) / 1000 < ILE) { await p.waitForTimeout(CO * 1000); const x = await probka(); wyn.push(x); console.log("WYCIEK JS", JSON.stringify(x)); }
  const a = wyn[1] ?? wyn[0], z = wyn[wyn.length - 1]; console.log("WYCIEK JS podsumowanie:", JSON.stringify({ MBnaMin: +((z.MB - a.MB) / Math.max(1, (z.s - a.s) / 60)).toFixed(2), od: a.MB, do: z.MB, sek: z.s - a.s }));
  await c.close(); await b.close(); srv.close(); process.exit(0);
}
// --kibice-tv (2.1.27, koordynator: trybuna za bramką pusta w planie TV, pełna w powtórce): kamera TV przy polu karnym, kadr
// zwykły i po wyłączeniu odcinania (frustumCulled) siatek kibiców — różnica = kibice błędnie odcinani poza kadrem
if (process.argv.includes("--kibice-tv")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax" + (process.env.WIDZOWIE ? "&widzowie=" + process.env.WIDZOWIE : ""), UA17, { width: 956, height: 440 }, 1);
  await p.waitForTimeout(9000);
  const ustaw = () => p.evaluate(() => { const r = window.__rdzen; r.narz.kamera = { poz: [22, 30, 95], cel: [44, 0, -6], fov: 24 }; });
  await ustaw(); await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(WYJ, "kibice_tv_A.jpg"), type: "jpeg", quality: 80 });
  const info = await p.evaluate(() => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; const w = []; sc.traverse((x) => { if (x.isMesh && /^kibic/.test(x.name)) { w.push([x.name, x.visible, x.frustumCulled, x.isInstancedMesh ? x.count : 1]); x.frustumCulled = false; } }); return w; });
  await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(800); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(WYJ, "kibice_tv_B.jpg"), type: "jpeg", quality: 80 });
  console.log("KIBICE:", info.length, JSON.stringify(info.slice(0, 40)));
  await c.close(); await b.close(); srv.close(); process.exit(0);
}
// --koszt-kart (2.1.27): koszt kart włosów na LOD 2 (długie fryzury, dalekoTez) — plan TV, profil SW_PROFIL (domyślnie słaby):
// wywołania rysowania i czas rysowania z kartami i bez (te same klatki, przełączane na przemian), średnie z serii.
if (process.argv.includes("--koszt-kart")) {
  const { p, c } = await strona(`tempo=1&profil=${process.env.SW_PROFIL || "slaby"}&noc=${process.env.KK_NOC ? 1 : 0}`, UA17, { width: 956, height: 440 }, 1);
  await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 1 / 60; });
  const ustaw = (z) => p.evaluate((z) => { const r = window.__rdzen; let n = 0; for (const pc of r.narz.postacie.values()) pc.g.traverse((x) => { if (x.userData?.czesc === "WlosyKarty" && x.parent?.userData?.czesc !== "WlosyKarty") { if (x.userData.dalekoTez || x.userData.__bylo) { x.userData.__bylo = true; x.userData.dalekoTez = z; n++; } } });
    for (const pc of r.narz.postacie.values()) { const a = pc.g.userData.lodAkt ?? 0; r.narz.ustawLod(pc.g, a === 2 ? 1 : 0); r.narz.ustawLod(pc.g, a); } return n; }, z);
  const seria = async () => { const w = []; for (let i = 0; i < 40; i++) { await p.waitForTimeout(120); const m = await p.evaluate(() => { const m = window.__rdzen.narz.pomiar; return m ? [m.wywolania, m.msRysowania, m.trojkaty] : null; }); if (m) w.push(m); } const sr = (k) => w.reduce((a, b) => a + b[k], 0) / w.length; return { wywolania: +sr(0).toFixed(1), msRysowania: +sr(1).toFixed(2), trojkaty: Math.round(sr(2)) }; };
  const lody = await p.evaluate(() => { const r = window.__rdzen, l = [0, 0, 0]; for (const pc of r.narz.postacie.values()) l[pc.g.userData.lodAkt ?? 0]++; return l; });
  const wyn = { z: [], bez: [] }; let ile = 0;
  for (let k = 0; k < 3; k++) { ile = await ustaw(true); wyn.z.push(await seria()); await ustaw(false); wyn.bez.push(await seria()); }
  const sr = (a, k) => +(a.reduce((x, y) => x + y[k], 0) / a.length).toFixed(2);
  const Z = { wywolania: sr(wyn.z, "wywolania"), msRysowania: sr(wyn.z, "msRysowania"), trojkaty: sr(wyn.z, "trojkaty") }, B = { wywolania: sr(wyn.bez, "wywolania"), msRysowania: sr(wyn.bez, "msRysowania"), trojkaty: sr(wyn.bez, "trojkaty") };
  console.log("KOSZT KART LOD 2:", JSON.stringify({ profil: process.env.SW_PROFIL || "slaby", lody, kartDalekich: ile, zKartami: Z, bezKart: B, wzrostWywolan: +((Z.wywolania / B.wywolania - 1) * 100).toFixed(1) + "%", wzrostRysowania: +((Z.msRysowania / B.msRysowania - 1) * 100).toFixed(1) + "%" }));
  await c.close(); await b.close(); srv.close(); process.exit(0);
}
// --tozsamosc (2.1.27, koordynator: nr 59 z włosami w dzień, łysy nocą): ten sam zawodnik wygląda tak samo niezależnie od pory dnia
// i LOD — dla dnia (15:00) i nocy (20:30) spis każdej postaci na LOD 0 / 1 / 2 (narz.ustawLod): włosy (siatki kart i widoczność),
// --kibice (2.2.0): trybuna główna 11 × 11 z bliska (kibice 3D) i sektor jak w kamerze TV; liczby rysowania
if (process.argv.includes("--kibice")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax" + (process.env.OP_HASZ ?? ""), UA17, { width: 640, height: 400 }); await p.evaluate(() => { window.__klatka = 0; });
  const m = await p.evaluate(() => { const r = window.__rdzen; let s = [...r.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = []; s.traverse((o) => { if (!o.isInstancedMesh || !/^kibic/.test(o.name)) return; const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) w.push([a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]]); });
    const f = w.filter((q) => q[2] < -30 && Math.abs(q[0]) < 25); f.sort((x, y) => x[1] * 2 - x[2] + Math.abs(x[0]) * 0.2 - (y[1] * 2 - y[2] + Math.abs(y[0]) * 0.2)); return f[0] ? { p: f[0], n: w.length } : null; });
  console.log("kibice:", JSON.stringify(m)); if (m) for (const [n, odl, wys, fov] of [["blisko", 4, 1.3, 36], ["sektor", 26, 5, 30]]) { const [x, y, z] = m.p;
    await p.evaluate((k) => { window.__rdzen.narz.kamera = k; window.__klatka = 1 / 240; }, { poz: [x, y + wys, z + odl], cel: [x, y + (odl > 5 ? 2 : 0.6), z], fov }); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300);
    const f = path.join(WYJ, `kibice_stadion_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 85 }); console.log("zrzut", f, JSON.stringify(await p.evaluate(() => window.__rdzen.narz.pomiar ?? null)).slice(0, 220)); }
  const kz = await p.evaluate(() => { const q = window.__otoczenieNowejSceny?.stan?.().kibiceZBliska; return q ? { wariantow: q.wariantow, wlosy: q.wlosy, blad: q.blad ?? (q.bezListy?.length ? "brak list trójkątów: " + q.bezListy.join(", ") : null) } : null; }); console.log("kibice z bliska:", JSON.stringify(kz)); if (!kz?.wariantow || kz.blad) bledy.push("kibice z bliska: " + JSON.stringify(kz));
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --steward (2.2.0): steward w meczu z bliska — przód, bok, tył (rozmiar kadru 2x; ST_PROFIL)
if (process.argv.includes("--steward")) { const { p } = await strona(`tempo=1&rywal=Warta Poznań&profil=${process.env.ST_PROFIL ?? "iphone17promax"}`, UA17, { width: 760, height: 520 }, 1); await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" }); await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(2500);
  for (const k of [[-54, 2.2, 6, -59, 1, 6], [0, 2.2, 32, 0, 1, 39], [20, 2.2, -32, 20, 1, -39]]) { await p.evaluate((k) => { window.__rdzen.narz.ustawSzczebel?.(3); window.__rdzen.narz.kamera = { poz: k.slice(0, 3), cel: k.slice(3), fov: 70 }; }, k); await p.waitForTimeout(2500); } // osoby powstają, gdy kamera jest blisko
  const l = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = []; s.traverse((o) => { const u = o.userData.ubiorOsoby; if (u) (window.__role ??= {})[u.rola] = (window.__role[u.rola] ?? 0) + 1; if (u && ["steward", "ochrona", "porzadkowy"].includes(u.rola)) { const e = (o.updateWorldMatrix(true, false), o.matrixWorld.elements); w.push([u.rola, e[12], e[13], e[14], Math.atan2(e[8], e[10])]); } }); return w; }); console.log("służby w scenie:", l.length, JSON.stringify(await p.evaluate(() => window.__role ?? null))); const st = l.find((x) => x[0] === "steward") ?? l[0];
  if (st) for (const [n, k] of [["przod", 0], ["bok", Math.PI / 2], ["tyl", Math.PI]]) { const [, x, y, z, a] = st; await p.evaluate((k) => { window.__rdzen.narz.ustawSzczebel?.(3); window.__rdzen.narz.kamera = k; window.__klatka = 1 / 240; }, { poz: [x + Math.sin(a + k) * 1.5, y + 1.15, z + Math.cos(a + k) * 1.5], cel: [x, y + 1.02, z], fov: 48 }); await p.waitForTimeout(1600); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300); const f = path.join(WYJ, `steward_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 90 }); console.log("zrzut", f); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 3)).slice(0, 700) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0); }
// --frekwencja (2.2.0): ta sama kamera TV przy komplecie, połowie i 5% widzów, na profilach z FR_PROFILE (domyślnie słaby telefon i iPhone); liczba narysowanych
// osób = liczba widzów × (miejsca 3D / pojemność). FR_PROC="100,50,5"
if (process.argv.includes("--frekwencja")) {
  for (const prof of (process.env.FR_PROFILE ?? "slaby,iphone17promax").split(",")) for (const pr of (process.env.FR_PROC ?? "100,50,5").split(",").map(Number)) { const poj = +(process.env.FR_POJ ?? 41600), wid = Math.round((poj * pr) / 100);
    const t0 = Date.now(), { p, c } = await strona(`tempo=1&profil=${prof}&widzowie=${wid}`, UA17, { width: 960, height: 540 }, 1); const start = Date.now() - t0; await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" }); await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(2500);
    const q = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let n = 0; const l = []; s.traverse((o) => { if (o.isInstancedMesh && /^kibice:/.test(o.name)) { n += o.instanceMatrix.count; l.push(o.name.slice(7) + "=" + o.instanceMatrix.count); } }); const k = window.__mecz.s.kluby[window.__mecz.m.dom.klubId]; return { n, trybuny: l.join(" "), klub: k?.nazwa, poj: k?.pojemnosc }; });
    for (const [n, k] of [["tv", { poz: [0, 24, 58], cel: [0, 3, -12], fov: 62 }], ["bramka", { poz: [6, 22, 56], cel: [-52, 4, -6], fov: 44 }], ["glowna", { poz: [0, 24, -58], cel: [0, 3, 12], fov: 62 }]]) { await p.evaluate((k) => { window.__rdzen.narz.kamera = k; window.__klatka = 1 / 120; }, k); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300);
      const f = path.join(WYJ, `frekwencja_${prof}_${pr}_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 86 }); console.log("zrzut", path.basename(f), JSON.stringify({ widzowie: wid, narysowani: q.n, ...q, startMs: start, trojkaty: await p.evaluate(() => window.__rdzen.narz.pomiar?.trojkaty) })); } await c.close(); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --akcje [--czesc a|b|c|d|e] (2.2.0): akcje kibiców i służb wymuszone danymi silnika na obiekcie meczu (transparent, race i pirotechnicy, dron, balony,
// kukła, dach, wtargnięcie, zadyma z armatką — derby; ręczna tabliczka — poziom 4; akredytacje — #puchar) + liczby rysowania przed i w trakcie
if (process.argv.includes("--akcje")) {
  const cz = arg("--czesc", "a"), HA = { d: "&poziom=4", e: "&puchar=Liga Europy", f: "", h: "", i: "", s: process.env.OP_NOC ? "&noc=1" : "", u: process.env.OP_NOC ? "&noc=1" : "", t: process.env.OP_NOC ? "&noc=1" : "", m: process.env.OP_NOC ? "&noc=1" : "", n: process.env.OP_NOC ? "&noc=1" : "", r: process.env.OP_NOC ? "&noc=1" : "", g: `&rywal=${process.env.OP_DERBY ?? "Warta Poznań"}` }[cz] ?? `&rywal=${process.env.OP_DERBY ?? "Warta Poznań"}`;
  const { p } = await strona(`tempo=${process.env.OP_TEMPO ?? 1}&profil=${process.env.OP_PROFIL ?? "iphone17promax"}${HA}${process.env.OP_PAR ?? ""}${cz === "i" ? "&kombinezony=1" : ""}${process.env.OP_POZIOM ? "&poziom=" + process.env.OP_POZIOM : ""}`, UA17, process.env.OP_MALE ? { width: 320, height: 150 } : process.env.OP_GPU ? { width: 956, height: 440 } : { width: 640, height: 400 }, process.env.OP_GPU ? 3 : 2); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" }); // same obrazy gry, bez przycisków
  const zegar = async (n, dt = 0.15) => { await p.evaluate((d) => { window.__klatka = d; }, dt); const t0 = await p.evaluate(() => window.__rdzen.narz.pomiar?.klatek ?? 0); void t0; await p.waitForTimeout(n); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(250); };
  const kadr = async (n, poz, cel, fov) => { await p.evaluate((k) => { window.__rdzen.narz.ustawSzczebel?.(k.sz); /* wolny komputer schodził do „minimalna” (bez kart) */ window.__rdzen.narz.kamera = { poz: k.poz, cel: k.cel, fov: k.fov }; }, { poz, cel, fov, sz: Number(process.env.OP_SZCZEBEL ?? 3) }); await zegar(700, 1 / 120); if (cz === "e") { await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; s.traverse((o) => { if (o.name === "akredytacja") o.visible = true; }); /* „minimalna” (wolny komputer) wyłącza karty — do zdjęcia włączone */ window.__klatka = 1e-4; }); await p.waitForTimeout(500); await p.evaluate(() => { window.__klatka = 0; }); } if (process.env.OP_GPU) { console.log("GPU", n, JSON.stringify(await p.evaluate(() => window.__pamGpu()))); if (process.env.OP_GPU === "2") console.log("GRUPY", n, JSON.stringify(await p.evaluate(pamiecGrup))); } if (process.env.OP_POMIAR) console.log("POMIAR", n, JSON.stringify(await p.evaluate(pomiarTelefonu))); if (process.env.OP_SPIS) { const q = await p.evaluate(spisRysowania, 6000); console.log("SPIS", n, JSON.stringify(q.suma) + "\n  " + q.l.join("\n  ")); } const f = path.join(WYJ, `akcje_${n}.jpg`); await p.screenshot({ timeout: 150000, path: f, type: "jpeg", quality: 86 });
    console.log("zrzut", n, JSON.stringify(await p.evaluate(() => { const q = window.__rdzen.narz.pomiar ?? {}; return { min: window.__mecz?.m?.min, trojkaty: q.trojkaty, wywolania: q.wywolania, ms: +(q.msLogiki ?? 0).toFixed(1), ...window.__otoczenieNowejSceny.stan().akcje }; }))); };
  const ust = (f, x) => p.evaluate(({ f, x }) => { const m = window.__mecz.m; if (f === "inc") (m.incydenty ??= []).push(x); else m[f] = x; }, { f, x });
  if (cz === "a") { await kadr("0_przed", [-20, 9, 14], [-60, 5, 0], 40);
    await ust("transparentTeraz", { tekst: "CAŁE MIASTO GRA RAZEM Z WAMI", sektor: "gospodarzy", min: 12 }); await zegar(700); await kadr("1_transparent", [-24, 8, 10], [-62, 5, 0], 40);
    await ust("inc", { typ: "race", min: 13, sektor: "gospodarzy", opis: "", opanowany: true }); await zegar(1500); await kadr("2_race_szeroko", [-24, 8, 10], [-62, 5, 0], 40);
    const w = await p.evaluate(() => { let g; let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const l = []; s.traverse((o) => { if (o.name === "peleryna") { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements; l.push([e[12], e[13], e[14]]); } }); return l; }); console.log("pirotechnicy w scenie:", w.length); const q = w.sort((a, b) => b[0] - a[0])[0]; if (q) await kadr("2_pirotechnik", [q[0] + 4.2, q[1] + 0.7, q[2] + 0.8], [q[0], q[1] - 0.1, q[2]], 34); }
  if (cz === "b") { for (const [t, poz, cel, fov] of [["kukla", [-3, 7.5, 38], [-6, 6.4, 46], 40], ["dron", [6, 3, 22], [4, 8, 4], 40], ["balony", [-6, 5, 22], [-6, 7, 46], 46], ["dach", [-7, 30, 0], [-7, 26, 52], 40]]) { await ust("wizualTeraz", { typ: t, sektor: "gospodarzy", min: 20 }); await zegar(900); await kadr(`3_${t}`, poz, cel, fov); } }
  if (cz === "c") { await ust("inc", { typ: "wtargniecie", min: 30, sektor: "gosci", opis: "", opanowany: false }); await zegar(5000); { const q = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let r = null; s.traverse((o) => { if (o.name === "intruz") r = [o.position.x, o.position.z]; }); return r; }); console.log("intruz:", JSON.stringify(q)); if (q) await kadr("4_wtargniecie", [q[0] - 1, 3.2, q[1] + 11], [q[0], 1, q[1]], 40); } await zegar(14000);
    await ust("zadyma", { faza: "opor", sektor: "gosci", armatka: true, skala: "duza", reakcje: [], min: 40 }); await zegar(2600); await kadr("5_zadyma_kordon", [26, 6, -14], [44, 1.4, -40], 40); await zegar(1200); await kadr("5_armatka", [38, 7, -8], [54, 1.5, -30], 46); }
  // --czesc y: graffiti na ścianie sektora gości (OP_PAR='&graffiti=TU RZĄDZI LECH')
  if (cz === "y") { const w = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("graffitiSektora"); return o ? [o.position.x, o.position.z] : null; }); console.log("graffiti:", JSON.stringify(w)); if (w) { await kadr("18_graffiti", [w[0] - 13, 2.4, w[1] + 4], [w[0], 1.6, w[1]], 40); await kadr("18_graffiti_tv", [14, 14, 30], [w[0], 2, w[1] + 3], 28); } }
  // --czesc z: operatorzy kamer telewizyjnych — z bliska z boku i od tyłu
  if (cz === "z") { await kadr("19_operator_szeroko", [-46, 4, 20], [-55, 1.2, 12], 40); await zegar(2500); const l = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("glowiceKamer"), w = []; if (o) for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array; w.push([a[i * 16 + 12], a[i * 16 + 14], Math.atan2(a[i * 16 + 8], a[i * 16 + 10])]); } return w; }); console.log("kamery:", JSON.stringify(l)); for (const [i, q] of l.entries()) { const b = q[2] + (i % 2 ? 0.9 : 1.5); await kadr(`19_operator${i}`, [q[0] + Math.sin(b) * 3.6, 1.9, q[1] + Math.cos(b) * 3.6], [q[0] + Math.sin(q[2]) * 0.45, 1.1, q[1] + Math.cos(q[2]) * 0.45], 36); } }
  // --czesc q: prowadzący doping na podeście (trzy chwile) i transparent do rywala nad młynem
  if (cz === "sw") console.log("elita:", JSON.stringify(await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = []; s.traverse((o) => { const a = o.isInstancedMesh && o.name.startsWith("kibice:") && o.geometry.getAttribute("aProg"), g = a && o.geometry.getAttribute("aGosc"); if (!g) return; let e = 0, eg = 0, go = 0, z = 0, y = 0; for (let i = 0; i < a.count; i++) { if (g.getX(i)) go++; if (a.getX(i) <= -1) { e++; if (g.getX(i)) { eg++; z += o.instanceMatrix.array[i * 16 + 14]; y += o.instanceMatrix.array[i * 16 + 13]; } } } w.push([o.name, a.count, "elita", e, "goście", go, "elita gości", eg, z / (eg || 1), y / (eg || 1)]); }); return w; })));
  if (cz === "sw") for (const [n, k] of [["z", [[-57.2, 3.4, 5.5], [-61.5, 2.5, 1.5], 38]], ["blisko", [[-55.4, 3.6, 7.5], [-62, 2.2, 0.5], 40]], ["srednio", [[-46, 5, 9], [-63, 3, 0], 40]], ["tv", [[-6, 17, 26], [-62, 4, 0], 30]], ["goscie", [[50, 4, -16], [62, 3, -26], 42]]]) if (!process.env.OP_SW || process.env.OP_SW.split(",").includes(n)) await kadr(`23_${n}`, ...k); // SW1: elita młyna i sektora gości
  if (cz === "qp" && process.env.OP_KADRY) { for (const [n, ...k] of JSON.parse(process.env.OP_KADRY)) { if (k[3] && typeof k[3] === "object") { /* {js, ms}: polecenie w scenie i tyle ms gry przed zdjęciem */ const { js, ms = 0 } = k[3]; k.length = 3; if (js) await p.evaluate(js); for (let q = 0; q < ms; q += 1500) await zegar(1500, Number(process.env.OP_DT ?? 0.05)); } if (typeof k[3] === "number") { await p.evaluate((ms) => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const l = new Set(); s.traverse((o) => { const U = o.material?.userData?.kibic3d?.U; if (U?.uGolD) l.add(U); }); clearInterval(window.__gol); const u = () => { for (const U of l) U.uGolD.value = U.uGolG.value = Math.max(0.01, U.uCzas.value - ms / 1000); }; u(); window.__gol = setInterval(u, 5); }, k[3]); k.length = 3; } /* 4. liczba: chwila po golu (ms), trzymana do zdjęcia */ await kadr(`20_${n}`, ...k); } } /* dowolna lista kadrów */ else if (cz === "qp") await kadr("20_sektor_pomiar", ...(process.env.OP_KAM ? JSON.parse(process.env.OP_KAM) : [[38, 5, -22], [62, 4, -27], 52])); // pomiar: sam sektor gości
  if (cz === "qp" && process.env.OP_JS) console.log("js:", JSON.stringify(await p.evaluate(process.env.OP_JS))); // dowolny odczyt ze sceny
  if (cz === "qg") { await kadr("20_prowadzacy_przod", [-60.2, 2.9, 1.5], [-57.7, 2.15, 0], 42); await ust("prowadzacyGosciTeraz", { tekst: "g", min: 21, chwila: "zaczepka" }); await zegar(1500); await kadr("20_prowadzacy_gosci", [51, 3.6, -14], [59, 2, -24], 40); const g = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let w = null; s.traverse((o) => { if (o.name === "sprzet-megafon" && o.userData.wlasciciel.position.x > 0) w = o.userData.wlasciciel.position.toArray(); }); return w; }); console.log("megafon:", JSON.stringify(g)); if (g) await kadr("20_megafon", [g[0] + 2.4, 2.9, g[2] + 1.5], [g[0], 2.2, g[2]], 42); if (g) await kadr("20_policja", [g[0] + 1.2, 2.6, g[2] + 9.5], [g[0] - 0.3, 1.0, g[2] + 3.4], 46); await kadr("20_beben", [-59.6, 1.9, 4.2], [-57.5, 1.15, 2.1], 40); await kadr("20_sektor_gosci", [20, 14, 6], [62, 5, -18], 48); } // sprzęt prowadzącego i sektor gości
  if (cz === "q") { const K = [[-51.5, 3.2, 3.4], [-57.8, 2.1, 0], 34], KP = [[-60.2, 2.9, 1.5], [-57.7, 2.15, 0], 42]; await kadr("20_prowadzacy_przod", ...KP); await kadr("20_prowadzacy_doping", ...K); for (const [n, ch] of [["gol", "gol"], ["zaczepka", "zaczepka"], ["strata", "stracony"]]) { await ust("prowadzacyTeraz", { tekst: n, min: 20, chwila: ch }); await zegar(1300); await kadr(`20_prowadzacy_${n}`, ...K); await zegar(9000); } await ust("prowadzacyGosciTeraz", { tekst: "g", min: 21, chwila: "gol" }); await zegar(1500); await kadr("20_prowadzacy_gosci", [47, 4.5, -12], [59, 1.8, -25], 44); await kadr("20_sektor_gosci", [20, 14, 6], [62, 5, -18], 48);
    await ust("transparentTeraz", { tekst: "KUPCIE MAPĘ – PIŁKA JEST U NAS", sektor: "gospodarzy", min: 12 }); await zegar(900); await kadr("20_transparent_rozwijanie", [-28, 8, 8], [-62, 5, 0], 40); await zegar(3000); await kadr("20_transparent", [-28, 8, 8], [-62, 5, 0], 40); await ust("transparentTeraz", { tekst: "G***O GRACIE, G***O ŚPIEWACIE", sektor: "gosci", min: 13 }); await zegar(3500); await kadr("20_transparent_gosci_blisko", [47, 3.4, -20], [61, 2.5, -27], 40); await kadr("20_transparent_gosci", [36, 7, -10], [60, 3.5, -26], 40); }
  // --czesc j: zwarta grupa w kombinezonach — przed odpaleniem rac i w pełnym ogniu, bez flag na kijach zasłaniających widok
  if (cz === "j") { await ust("inc", { typ: "race", min: 13, sektor: "gospodarzy", opis: "", opanowany: true }); const gr = () => p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; s.traverse((o) => { if (o.name === "flagiKijeMlyna") o.scale.setScalar(1e-6); }); const l = []; s.traverse((o) => { if (/^srodek:raca$/.test(o.name)) { let g = o; while (g.parent && g.parent.name !== "akcjeKibicow") g = g.parent; if (g.parent) l.push([g.position.x, g.position.y, g.position.z]); } }); return l; }); let q = []; for (let i = 0; i < 30 && q.length < 4; i++) { await zegar(300); q = await gr(); } console.log("grupa:", q.length);
    const c = [0, 1, 2].map((d) => q.reduce((a, x) => a + x[d], 0) / q.length); await kadr("21_grupa_przed", [-50, c[1] + 2, c[2] + 4], [c[0], c[1] + 0.9, c[2]], 17); await zegar(5000); await kadr("21_grupa_race", [-50, c[1] + 2, c[2] + 4], [c[0], c[1] + 0.9, c[2]], 17); await kadr("21_grupa_tv", [-30, 12, c[2] + 14], [c[0], c[1], c[2]], 22); }
  // --czesc w: polewaczka w gotowości (mecz podwyższonego ryzyka, bez zadymy) — z bliska i z kamery TV
  // --czesc o (MAS1): maskotka przy linii — przód, bok, z kamery TV (OP_PAR="&maskotka=Lis")
  if (cz === "o") { const w = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("maskotka"); return o ? [o.position.x, o.position.z] : null; }); console.log("maskotka:", JSON.stringify(w)); if (w) for (const [n, a, f] of [["przod", [0.5, 1.5, 3.1], 46], ["twarz", [0.5, 1.75, 1.9], 34], ["bok", [4.4, 1.7, 0.8], 34], ["tyl", [-1.5, 1.8, -4.8], 34], ["pary", [-9, 2.2, -3.4], 40], ["tv", [30, 12, -34], 22]]) await kadr(`o_${n}`, [w[0] + a[0], a[1], w[1] + a[2]], [w[0], 1.05, w[1]], f); }
  // --czesc v (X59): goście honorowi na trybunie głównej
  if (cz === "v") { const V = () => p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("goscieHonorowi"); return o ? o.children.map((q) => q.position.toArray().map((x) => +x.toFixed(2))) : null; }); let v = await V(); for (let i = 0; i < 8 && (v?.length ?? 0) < 6; i++) { await zegar(1200); v = await V(); } console.log("goście:", JSON.stringify(v)); if (v?.length) { const x = v.reduce((a, q) => a + q[0], 0) / v.length, [, y, z] = v[0], sg = Math.sign(z); for (const [n, a, f] of [["blisko", [0.3, 2.4, 10.5], 17], ["bok", [7, 2.6, 10.5], 15], ["sektor", [2, 3, 17], 30], ["tv", [10, 14, 70], 14]]) await kadr(`v_${n}`, [x + a[0], y + a[1], z - sg * a[2]], [x, y + 0.75, z], f); } }
  // --czesc k (KON1): policja konna na zewnątrz — bok, przód, tył i z daleka (OP_PAR="&rywal=…&polewaczka=1")
  if (cz === "k") { const K = () => p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("policjaKonna"), k = []; o?.traverse((q) => { if (q.name === "kon") k.push(q.visible); }); return o ? { x: o.position.x, z: o.position.z, gotowe: k } : null; });
    let w = await K(); if (w) { await kadr("k0", [w.x - 6, 2.2, w.z + 4], [w.x, 1.4, w.z], 40); for (let i = 0; i < 20 && !(w.gotowe.length && w.gotowe.every(Boolean)); i++) { await zegar(1500); w = await K(); } }
    console.log("konni:", JSON.stringify(w)); if (w) for (const [n, a, b, f] of [["bok", [0.2, 1.7, 7.5], [0.2, 1.35, 1.2], 32], ["przod", [-4.6, 1.9, 2.4], [0, 1.45, 0], 32], ["tyl", [6, 2.4, 4], [0, 1.35, 0], 34], ["jezdziec", [-2.6, 2.6, 3.6], [0.1, 1.9, 1.2], 32], ["daleko", [5, 3.2, 16], [0, 1.4, 0], 30]]) await kadr(`k_${n}`, [w.x + a[0], a[1], w.z + a[2]], [w.x + b[0], b[1], w.z + b[2]], f); }
  if (cz === "w") { const w = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("armatkaWodna"); return o ? [o.position.x, o.position.z, o.visible] : null; }); console.log("polewaczka:", JSON.stringify(w)); if (w) { await kadr("15_polewaczka", [w[0] - 13, 3.4, w[1] + 9], [w[0], 1.5, w[1]], 42); await kadr("15_polewaczka_tv", [12, 15, 34], [w[0] - 4, 1, w[1] + 4], 34); await ust("zadyma", { faza: "opor", sektor: "gosci", armatka: true, skala: "duza", reakcje: [], min: 40 }); await zegar(2600); await kadr("15_polewaczka_plyta", [36, 5, -18], [56, 2, -34], 38); } }
  // --czesc l: stewardzi z tyłu i z boku — dół kamizelki bez przebijających spodni
  if (cz === "l") { await kadr("22_st", [-46, 3, 2], [-60, 1, 0], 40); await zegar(9000); const l = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = []; s.traverse((o) => { if (o.name === "odziez-znacznik") { let g = o; while (g.parent && g.parent.name !== "otoczenie-postacie") g = g.parent; if (g.parent && Math.abs(g.position.x) > 52 && g.position.x < 0 && g.visible) w.push([g.position.x, g.position.z, g.rotation.y]); } }); return w; }); console.log("stewardzi:", l.length); await kadr("22_sredni", [-48, 2.6, 7], [-59, 1.0, 2.6], 26); for (const [n, z, c] of [["a", 4.5, 3], ["b", 1, 2.5], ["c", -8, -9.5], ["d", 20, 19]]) await kadr(`22_mlyn_${n}`, [-54.6, 1.7, z], [-59, 1.0, c], 34); for (const [i, q] of [...l.filter((q) => Math.abs(q[0]) > 56).slice(0, 4), ...l.filter((q) => Math.abs(q[0]) < 56).slice(0, 2)].entries()) for (const [n, k] of [["tyl", Math.PI], ["bok", 1.9]]) await kadr(`22_st${i}_${n}`, [q[0] + Math.sin(q[2] + k) * 2.4, 1.5, q[1] + Math.cos(q[2] + k) * 2.4], [q[0], 1.05, q[1]], 40); }
  // --czesc x: fotoreporterzy za bramką — z bliska, plan średni i kamera TV
  if (cz === "x") { await kadr("17_foto_srednio", [-44, 3, 14], [-55, 0.9, 0], 40); const f = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const l = []; s.traverse((o) => { if (o.name === "stanowiskoFotoreportera") { const q = o.parent; l.push([q.position.x, q.position.z]); } }); return l; }); console.log("fotoreporterzy:", JSON.stringify(f)); const l = f.filter((q) => q[0] < 0).sort((a, b) => a[1] - b[1]); for (const [i, q] of l.entries()) await kadr(`17_foto${i}`, [q[0] + 3.2, 1.7, q[1] + 2.2], [q[0], 0.75, q[1]], 34); await kadr("17_foto_zza", [-60, 3.4, 17], [-54, 0.8, 6], 46); }
  if (cz === "d") { const kier = await p.evaluate(() => { const m = window.__mecz.m; m.zmianyLog.push({ klubId: m.dom.klubId, schodzi: m.dom.naBoisku[8], wchodzi: m.dom.lawka[1], min: 60 }); return 1; }); void kier; await zegar(600); await kadr("6_tabliczka", [-13.6, 1.9, 31.2], [-13.6, 1.5, 36], 40); }
  // --czesc r [&noc=1 w OP_NOC]: świece dymne i stroboskopy w młynie — dłoń, plan średni, kamera TV
  if (cz === "r") { await p.evaluate(() => window.__otoczenieNowejSceny.srodki({ dym: "#1f4fd0", stroboskopy: true })); for (let i = 0; i < 16; i++) { await zegar(500); if (await p.evaluate(() => { const q = window.__otoczenieNowejSceny.stan().akcje; return q.moc > 0.9 && q.raceT < 24; })) break; }
    const c = await p.evaluate(() => window.__otoczenieNowejSceny.stan().akcje.grupa[0]); const N = process.env.OP_NOC ? "_noc" : ""; await p.evaluate((v) => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; s.traverse((o) => { if (o.name === "flagiKijeMlyna") o.scale.setScalar(v ? 1 : 1e-6); }); }, false); /* do zbliżenia dłoni flaga nie zasłania */ await kadr("13_dlon" + N, [c[0] + 5, c[1] + 2.4, c[2] + 1], [c[0], c[1] + 1.7, c[2]], 16); await p.evaluate((v) => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; s.traverse((o) => { if (o.name === "flagiKijeMlyna") o.scale.setScalar(v ? 1 : 1e-6); }); }, true); await kadr("13_srednio" + N, [-52, c[1] + 2.5, c[2] + 5], [c[0], c[1] + 1.8, c[2] + 1], 26); await kadr("13_tv" + N, [-14, 15, 26], [-60, 7, -16], 34); }
  // --czesc t: to samo ujęcie TV bez racy, z jedną, z 20 i całe racowisko + plan średni; --czesc s: sektorówka z generatora — rozwijanie, pokaz, z bliska
  if (cz === "t") { const N = process.env.OP_NOC ? "_noc" : "", TV = [[-14, 15, 26], [-60, 7, -10], 38]; await kadr("16_race0" + N, ...TV); for (const [n, x] of [[1, "1"], [20, "20"], [60, "60"]]) { await p.evaluate((k) => window.__otoczenieNowejSceny.race(k), n); await zegar(2500); await kadr("16_race" + x + N, ...TV); } await kadr("16_srednio" + N, [-46, 6, 4], [-66, 6, -8], 34);
    /* PK40: osoba z racą z tłumu z bliska — kombinezon i kominiarka */ const w = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("tubyRac"), l = []; if (!o) return null; for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array; l.push([a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]]); } l.sort((x, y) => x[1] - y[1]); return l[0] ?? null; }); console.log("raca w tłumie:", JSON.stringify(w)); if (w) { const k = Math.abs(w[0]) > 52 ? [-Math.sign(w[0]), 0] : [0, -Math.sign(w[2])]; await kadr("16_osoba" + N, [w[0] + k[0] * 16, w[1] + 3, w[2] + k[1] * 16 + 2], [w[0], w[1] - 0.4, w[2]], 14); } }
  // --czesc st2: ci sami kibice z bliska (OP_PAR: &sezon=2038 — trybuna po latach)
  if (cz === "st2") { await kadr("20_blisko", [-14, 4.6, -31], [-17, 4.4, -44], 34); await kadr("20_srednio", [-14, 6, -24], [-18, 5.4, -46], 40); }
  // --czesc trybuny: szeroko cała trybuna naprzeciw kamer, młyn z bliska i podesty prowadzących (KZG: &zgoda=1, G46: mało widzów)
  if (cz === "trybuny") { const N = process.env.OP_NOC ? "_noc" : ""; await kadr("19_naprzeciw" + N, [0, 15, 30], [0, 7, -45], 62); if (process.env.OP_SZEROKO) { await b.close(); srv.close(); process.exit(0); } await kadr("19_mlyn" + N, [-26, 9, 14], [-64, 6, 0], 42); await kadr("19_podest" + N, [-44, 3.4, 9], [-60, 2, 1.5], 30); await kadr("19_glowna" + N, [0, 12, -24], [0, 6, 45], 62); }
  // --czesc wg: sektor gości — główna flaga klubu i flagi miejscowości (PK37, PK41); rywal: OP_DERBY=<nazwa>
  if (cz === "wg") { const wsp = await p.evaluate(() => ({ m: window.__mecz.m.wsparcie, t: window.__wsparcie3d })); console.log("wsparcie:", JSON.stringify(wsp)); const g0 = (wsp.t?.gdzie ?? []).find((q) => q[0] < 0); /* OP_EKIPA=nr: ekipa gospodarzy z bliska, z flagą na kiju */ if (process.env.OP_EKIPA) { const e = await p.evaluate((nr) => { let w = null; window.__wsparcie3d?.ekipy?.forEach((x) => { if (!x.gosc && x.nr === nr) w = x; }); return w; }, +process.env.OP_EKIPA); console.log("ekipa:", JSON.stringify(e)); if (e) await kadr(`21_ekipa_${process.env.OP_EKIPA}`, [e.x + 24, e.y + 5, e.z + 4], [e.x, e.y + 1.5, e.z], 40); } if (g0) await kadr("21_ekipa", [g0[0] + 20, g0[1] + 3, g0[2] + 2], g0, 32); await kadr("21_goscie", [38, 5, -22], [62, 4, -27], 52); await kadr("21_goscie_tv", [10, 15, 14], [62, 5, -24], 38); await kadr("21_mlyn", [-26, 8, 12], [-60, 3.5, -2], 46); }
  // --czesc pk: G38, pokaz po płótnie — fajerwerki, dym, race i zasłona dymu; OP_POKAZ = JSON pirotechniki
  if (cz === "pk") { const N = process.env.OP_NOC ? "_noc" : "", TV = [[-6, 17, 26], [-60, 12, -6], 52], piro = JSON.parse(process.env.OP_POKAZ ?? '{"race":70,"stroboskopy":true,"dym":"#1f4fd0","fajerwerki":14,"kolej":["fajerwerki","dym","race"],"przerwa":3,"moment":"koniec","czas":50}'); await p.evaluate((x) => window.__otoczenieNowejSceny.pokaz(x), piro);
    const do_ = async (s) => { for (let i = 0; i < 90; i++) { const q = await p.evaluate(() => window.__otoczenieNowejSceny.stanPokazu()); if (q.t === undefined || q.t >= s) { console.log("pokaz:", JSON.stringify(q)); return; } await zegar(200, 0.1); } };
    for (const s of (process.env.OP_CZASY ?? "3.5,8,18,28").split(",").map(Number)) { await do_(s); await kadr(`18_${s}` + N, ...TV); } await kadr("18_bok" + N, [10, 9, 38], [-52, 8, -4], 50); await kadr("18_dlonie" + N, [-46, 6, 6], [-64, 6, -2], 30); }
  if (cz === "u") { const N = process.env.OP_NOC ? "_noc" : ""; await p.evaluate(() => window.__otoczenieNowejSceny.srodki({ dym: "#1f4fd0", stroboskopy: true })); for (let i = 0; i < 40; i++) { await zegar(500, 0.2); const q = await p.evaluate(() => window.__otoczenieNowejSceny.stan().akcje); if (q.raceT > 0 && q.raceT < 14) { console.log("dym:", JSON.stringify(q.dym)); break; } } await kadr("16_dym" + N, [-40, 9, 14], [-66, 7, -8], 40); if (process.env.OP_DIAG) console.log("DIAG", await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = []; s.traverse((o) => { if (o.name === "blyskiSektora") { const c = []; for (let q = o; q; q = q.parent) c.push(q.name + ":" + q.visible); w.push(o.visible, c.join(">"), Array.from(o.geometry.attributes.position.array.slice(0, 36)).map((x) => +x.toFixed(1)).join(","), JSON.stringify(Object.fromEntries(Object.entries(o.material.uniforms).map(([k, v]) => [k, v.value]))), o.geometry.drawRange.count); } }); return w.join("\n"); })); await kadr("16_dym2" + N, [-46, 6, 4], [-66, 6, -8], 34); }
  if (cz === "s" && process.env.OP_ARKUSZ) { const l = await p.evaluate(() => { const o = window.__oprawy(20, true), s0 = window.__otoczenieNowejSceny; o.forEach((x) => s0.oprawa(x)); return new Promise((d) => setTimeout(() => d({ o: o.map((x) => [x.rodzaj, x.haslo, x.opis]), p: s0.plachty().filter(Boolean).slice(-20).map((c) => c.toDataURL("image/jpeg", 0.8)) }), 9000)); }); l.p.forEach((d, i) => fs.writeFileSync(`${process.env.OP_ARKUSZ}/op${i}.jpg`, Buffer.from(d.split(",")[1], "base64"))); console.log("projekty:", l.p.length, JSON.stringify(l.o)); if (process.env.OP_TYLKO) { await b.close(); srv.close(); process.exit(0); } }
  if (cz === "s") { const N = process.env.OP_NOC ? "_noc" : "", o = await p.evaluate(() => { const l = window.__oprawy(1); if (l[0]) window.__otoczenieNowejSceny.oprawa(l[0]); return l[0] && { haslo: l[0].haslo, motyw: l[0].motyw, szer: l[0].render?.szer, wys: l[0].render?.wys }; }); console.log("oprawa:", JSON.stringify(o));
    const TV = [[-6, 17, 24], [-60, 7, 1], 50], do_ = async (x) => { for (let i = 0; i < 40; i++) { const q = await p.evaluate(() => window.__otoczenieNowejSceny.sekt().filter((y) => y != null).pop()); if (q >= x) return; await zegar(150, 0.2); } }; await do_(0.3); await kadr("17_30" + N, ...TV); await do_(0.65); await kadr("17_65" + N, ...TV); await do_(0.99); await kadr("17_100" + N, ...TV); await kadr("17_blisko" + N, [-48, 6, 14], [-64, 6, 4], 46); await kadr("17_bok" + N, [-56, 5, 36], [-66, 6, 8], 40); }
  // --czesc k: oprawy kadry (każdy rodzaj) i wędrująca rozłożone na trybunie, kamera TV i bliżej
  if (cz === "k") { const l = (await p.evaluate(() => window.__oprawyKadry().map(([k]) => k))).filter((k) => !process.env.OP_K || process.env.OP_K.split(",").includes(k)); for (const k of l) { await p.evaluate(() => window.__otoczenieNowejSceny.schowajOprawy()); for (let i = 0; i < 40; i++) { if (await p.evaluate(() => window.__otoczenieNowejSceny.sekt().every((x) => x == null || x < 0.02))) break; await zegar(200, 0.2); } /* poprzednia zwinięta */ await p.evaluate((n) => { const z = window.__otoczenieNowejSceny; z.schowajOprawy(); z.oprawa(window.__oprawyKadry().find(([q]) => q === n)[1]); }, k); for (let i = 0; i < 30; i++) { const q = await p.evaluate(() => window.__otoczenieNowejSceny.sekt().pop()); await zegar(200, 0.2); if (i > 5 && (q == null || q >= 0.99)) break; } console.log("oprawa", k); await kadr(`18_${k}`, [-10, 13, 18], [-60, 7, 1], 46); if (/kartony|las-flag|szaliki/.test(k)) await kadr(`18_${k}_blisko`, [-40, 6, 8], [-62, 6, 1], 34); } }
  // --czesc v: film młyna 20 s (skakanie, klaskanie, szaliki; bęben i gniazdowy) → OP_FILM=<plik.mp4>, OP_FPS (domyślnie 12), OP_SKROT=<s na ujęcie>
  if (cz === "v") { const FPS = +(process.env.OP_FPS || 12), kat = fs.mkdtempSync(path.join(WYJ, "film-")); let nr = 0; const pl = await p.evaluate(() => window.__otoczenieNowejSceny.stan().plotna), w = pl.sciany[0], Q = (t, wys, y) => (w.osX ? [w.zn * (w.linia - wys), y, t] : [t, y, w.zn * (w.linia - wys)]), sr = (w.od + w.do) / 2, y = w.podloga;
    await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; s.traverse((o) => { const d = o.material?.userData?.kibic3d; if (d) window.__U = d.U; }); window.__kl = 0; const f = () => { window.__kl++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const krok = async (dt, n = 1) => { const k0 = await p.evaluate((d) => { window.__klatka = d; return window.__kl; }, dt); await p.waitForFunction((k) => window.__kl >= k, k0 + n, { timeout: 120000, polling: 10 }); await p.evaluate(() => { window.__klatka = 0; }); }, U = () => p.evaluate(() => ({ u: ((window.__U.uCzas.value * 0.1) / 6.28318) % 1, dop: +window.__U.uDoping.value.toFixed(2), em: +window.__U.uEmocje.value.toFixed(2) }));
    for (let i = 0; i < 60; i++) { if (await p.evaluate(() => { const q = window.__otoczenieNowejSceny.stan(); return !(q.akcje.raceT > 0) && !(q.akcje.raceZa > 0); })) { if (i) await krok(0.5, 24); break; } await krok(0.5, 2); } // race z początku meczu gasną
    for (const [n, od, czas, poz, cel, fov] of [["skacze", 0.2, 7, Q(sr + 5, 6.5, y + 4.6), Q(sr - 1, -5, y + 3.4), 38], ["klaszcze", 0.5, 6, Q(sr + 2.4, 2.4, y + 4.4), Q(sr, -5, y + 3.3), 34], ["szaliki, bęben", 0.935, 7, Q(5.6, 5.6, 1.7), Q(-1.6, 0.6, 2.7), 58]]) {
      await p.evaluate((o) => { const c = window.__U.uCzas; if (window.__cz === undefined) Object.defineProperty(c, "value", { get: () => window.__cz, set: () => {} }); window.__cz = 62.8318 * (10 + o); }, od); /* zegar tłumu idzie z klatkami filmu (zwykle — czas ścienny) */ await p.evaluate((k) => { window.__rdzen.narz.ustawSzczebel?.(3); window.__rdzen.narz.kamera = k; }, { poz, cel, fov }); await krok(1 / 60, 6); console.log("ujęcie", n, JSON.stringify(await U()), nr);
      const ile = Math.round((process.env.OP_SKROT ? +process.env.OP_SKROT : czas) * FPS); for (let i = 0; i < ile; i += 6) { // obraz prosto z płótna, zaraz po narysowaniu klatki (jeden render na klatkę filmu)
        const l = await p.evaluate(([n2, d]) => new Promise((ok) => { const w = [], c = document.querySelector("canvas"); window.__klatka = d; window.__cz += d; const f = () => { w.push(c.toDataURL("image/jpeg", 0.9)); if (w.length < n2) { window.__cz += d; requestAnimationFrame(f); } else { window.__klatka = 0; ok(w); } }; requestAnimationFrame(() => requestAnimationFrame(f)); }), [Math.min(6, ile - i), 1 / FPS]); for (const x of l) fs.writeFileSync(path.join(kat, String(nr++).padStart(4, "0") + ".jpg"), Buffer.from(x.split(",")[1], "base64")); } }
    const { execFileSync } = await import("node:child_process"), wy = process.env.OP_FILM ?? path.join(WYJ, "film_mlyn.mp4"); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(kat, "%04d.jpg"), "-vf", "scale=960:-2", "-c:v", "libx264", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", wy]); fs.rmSync(kat, { recursive: true }); console.log("film", wy, nr, "klatek"); }
  // --czesc m / n: oflagowanie — ściana płócien młyna z kamery TV, z bliska i z boku; klatka gości (OP_NOC=1 — wieczór)
  if (cz === "m" || cz === "n") { const N = (process.env.OP_NOC ? "_noc" : "") + (process.env.OP_POZIOM ? "_p" + process.env.OP_POZIOM : ""), q = await p.evaluate(() => window.__otoczenieNowejSceny.stan().plotna); console.log("płótna:", JSON.stringify(q), await p.evaluate(() => window.__mecz.s.ligi.map((l, i) => i + 1 + ":" + l.nazwa).join(" ")));
    if (process.env.OP_ATLAS) { const d = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let u = ""; s.traverse((o) => { if (o.name === "plotnaMlyna") u = o.material.map.image.toDataURL("image/jpeg", 0.85); }); return u; }); fs.writeFileSync(process.env.OP_ATLAS, Buffer.from(d.split(",")[1] ?? "", "base64")); }
    const w = q?.sciany?.[cz === "m" ? 0 : q.sciany.length - 1], P = (t, wys, y) => (w.osX ? [w.zn * (w.linia - wys), y, t] : [t, y, w.zn * (w.linia - wys)]), n = cz === "m" ? "14_mlyn" : "14_goscie";
    if (w) { const s = (w.od + w.do) / 2, y = w.podloga, L = w.do - w.od; await kadr(n + "_tv" + N, P(s + L * 0.4, 42, y + 13), P(s, 0, y + 2), 38); await kadr(n + "_blisko" + N, P(s + 3, 8.5, y + 2.2), P(s, 0, y + 1.1), 52); await kadr(n + "_twarze" + N, P(s + 2.4, 2.4, y + 4.4), P(s, -5, y + 3.3), 34); await kadr(n + "_bok" + N, P(s + Math.min(L / 2, 14), 3.5, y + 1.6), P(s - 4, 0, y + 1.2), 46); }
    else { await kadr(n + "_tv" + N, [-8, 9, 16], [-52, 1, -6], 46); await kadr(n + "_blisko" + N, [-20, 3, 20], [-20, 1.5, 40], 60); } }
  // --czesc f / g: odbiór rodzajów kibiców — młyn z bliska i z kamery TV, trybuna obok, zamaskowani z racami, klatka gości, zadyma z policją
  if (cz === "f" || cz === "h" || cz === "i") { if (cz === "f") { const w = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let r = null; s.traverse((o) => { const pg = o.geometry?.getAttribute?.("aPG"); if (!pg || !/^kibice3d:W/.test(o.name)) return; const a = o.instanceMatrix.array; for (let i = 0; i < pg.count; i++) { const q = [a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]]; if (pg.getX(i) < 0 && Math.abs(q[2] - 9) < 3 && (!r || q[0] > r[0])) r = q; } }); return r; }); console.log("młyn:", JSON.stringify(w));
    if (w) await kadr("8_mlyn_blisko", [w[0] + 5.2, w[1] + 1.1, w[2] - 1], [w[0] - 1, w[1] + 0.5, w[2]], 42); if (process.env.OP_SPIS) console.log("SPIS", await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = {}; const cz = (o) => { if (!o.visible) return; if (o.isMesh) { const g = o.geometry, t = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1); let gr = o; while (gr.parent && gr.parent !== s) gr = gr.parent; const kl = (gr.name || gr.type) + "/" + (o.isSkinnedMesh ? "postać" : (o.name || o.userData.czesc || o.parent?.name || "").split(":")[0] + (o.name?.startsWith("kibicZ") ? ":" + o.name.split(":")[1] : "")) + (o.castShadow ? "*" : ""); w[kl] = (w[kl] ?? 0) + t; } o.children.forEach(cz); }; cz(s); return Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => k + " " + Math.round(v / 1000) + "k").join(", "); })); await kadr("8_mlyn_tv", [-18, 15, 40], [-56, 4, -2], 30); await kadr("8_obok", [0, 4.5, -30], [2, 4, -46], 40); } else {
    await ust("inc", { typ: "race", min: 13, sektor: "gospodarzy", opis: "", opanowany: true }); for (let i = 0; i < 14 && !(await p.evaluate(() => { const q = window.__otoczenieNowejSceny.stan().akcje; return q.raceT > 0 && q.raceT < 8; })); i++) await zegar(700); const q = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const l = []; s.traverse((o) => { if (/^srodek:raca$/.test(o.name)) { let g = o; while (g.parent && g.parent.name !== "akcjeKibicow") g = g.parent; l.push([g.position.x, g.position.y, g.position.z]); } }); return l; }); console.log("zamaskowani:", q.length, JSON.stringify(q.slice(0, 5).map((x) => x.map((y) => +y.toFixed(1))))); if (q.length > 1) { const c = [0, 1, 2].map((d) => q.slice(0, 4).reduce((a, x) => a + x[d], 0) / Math.min(4, q.length)); await kadr(cz === "i" ? "9_kombinezony" : "9_zamaskowani", [-50, c[1] + 1, c[2] + 3], [c[0], c[1] + 1.4, c[2]], 11.5); } } }
  if (cz === "g") { await kadr("10_goscie", [42, 6, -12], [62, 5, -30], 38); await kadr("11_ten_sam_kadr_bez_zadymy", [37, 3.2, -29], [42.5, 1.2, -39], 42); await ust("zadyma", { faza: "starcie", sektor: "gosci", armatka: false, skala: "duza", reakcje: [], min: 40 }); await zegar(3000); await kadr("11_zadyma", [37, 3.2, -29], [42.5, 1.2, -39], 42); await ust("zadyma", { faza: "opor", sektor: "gosci", armatka: true, skala: "duza", reakcje: [], min: 41 }); await zegar(2600); await kadr("11_armatka", [30, 7, -12], [49, 1.5, -36], 50); }
  if (cz === "e") { await kadr("7_tlo", [44, 6, 24], [54, 1, 10], 50); await zegar(1200); console.log("karty:", JSON.stringify(await p.evaluate(() => window.__otoczenieNowejSceny.stan().karty))); const os = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const l = []; s.traverse((o) => { if (o.name === "akredytacja") { let g = o; while (g.parent && g.parent.name !== "otoczenie-postacie") g = g.parent; l.push([g.position.x, g.position.z, g.rotation.y]); } }); return l; }); console.log("akredytacje:", os.length);
    const st = os.find((q) => Math.abs(q[1]) > 38) ?? os[0], fo = os.find((q) => Math.abs(Math.abs(q[0]) - 54.9) < 0.3 && Math.abs(q[1]) < 20); for (const [n, q] of [["7_akredytacja_steward", st], ["7_akredytacja_foto", fo]]) if (q) await kadr(n, [q[0] + Math.sin(q[2]) * 2.2, 1.6, q[1] + Math.cos(q[2]) * 2.2], [q[0], 1.15, q[1]], 40); console.log("karty:", JSON.stringify(await p.evaluate(() => [window.__otoczenieNowejSceny.stan().karty, window.__rdzen.narz.pomiar?.szczebel]))); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --opaski (2.2.0): kapitan gospodarzy z bliska i z kamery TV (plan szeroki), potem przekazanie opaski (silnik: m.dom.opaska) — kto nosi bryłę
if (process.argv.includes("--opaski")) {
  const { p, c } = await strona(`tempo=1&profil=iphone17promax${process.env.OP_HASZ ?? ""}`, UA17, { width: 640, height: 400 });
  await p.waitForTimeout(4000); await p.evaluate(() => { window.__klatka = 0; });
  const nosi = () => p.evaluate(() => { const out = []; for (const [id, x] of window.__rdzen.narz.postacie) { let j = false; x.g.traverse((o) => { if (o.name === "opaskaKapitana2115") j = true; }); if (j) out.push(id); } return out; });
  const kadr = async (id, n, odl, wys, fov) => { const lod = await p.evaluate(({ id, odl, wys, fov }) => { const r = window.__rdzen, h = r.o.ciala.get(id).h ?? [1, 0], w = r.narz.postacie.get(id).g.position, l = Math.hypot(h[0], h[1]) || 1;
      r.narz.kamera = { poz: [w.x + (h[1] / l) * odl, wys, w.z - (h[0] / l) * odl], cel: [w.x, odl > 5 ? 1 : 1.28, w.z], fov }; window.__klatka = 1 / 240; return 0; }, { id, odl, wys, fov });
    void lod; await p.waitForTimeout(1100); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300); const L = await p.evaluate((id) => window.__rdzen.narz.postacie.get(id).g.userData.lodAkt ?? 0, id);
    const f = path.join(WYJ, `opaska11_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 88 }); console.log("zrzut", f, "LOD", L); };
  const SD = process.env.OP_SD ?? "0"; // OP_SD=1 — goście (np. OP_HASZ="&rywal=Podhale Nowy Targ"): komplet wyjazdowy, cała postać od przodu
  const k1 = await nosi(); console.log("opaski na starcie:", k1.length); const dom = await p.evaluate(({ k, sd }) => k.find((id) => window.__rdzen.o.ciala.get(id)?.sd === sd), { k: k1, sd: +SD });
  if (SD === "1") { await kadr(dom, "goscie_blisko", 1.5, 1.45, 34);
    await p.evaluate((id) => { const r = window.__rdzen, h = r.o.ciala.get(id).h ?? [1, 0], w = r.narz.postacie.get(id).g.position, l = Math.hypot(h[0], h[1]) || 1; r.narz.kamera = { poz: [w.x + (h[0] / l) * 3.4 + (h[1] / l) * 1.2, 1.4, w.z + (h[1] / l) * 3.4 - (h[0] / l) * 1.2], cel: [w.x, 0.95, w.z], fov: 36 }; window.__klatka = 1 / 240; }, await p.evaluate((sd) => [...window.__rdzen.o.ciala.values()].find((x) => x.sd === sd && !x.bramkarz).id, +SD)); // zawodnik z pola
    await p.waitForTimeout(1100); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300); const f = path.join(WYJ, "opaska11_goscie_caly.jpg"); await p.screenshot({ path: f, type: "jpeg", quality: 88 }); console.log("zrzut", f);
    console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0); }
  await kadr(dom, "blisko", 1.5, 1.45, 34); await kadr(dom, "srednio", 14, 3.5, 12); await kadr(dom, "tv", 60, 16, 5);
  const nowy = await p.evaluate((st) => { const m = window.__mecz.m; m.dom.opaska = m.dom.naBoisku.find((x) => x !== st && window.__mecz.s.zawodnicy[x]?.poz !== "BR"); window.__klatka = 1 / 240; return m.dom.opaska; }, dom);
  await p.waitForTimeout(6000); const k2 = await nosi(); console.log(k2.includes(nowy) && !k2.includes(dom) ? "✓ opaska przeszła na nowego kapitana" : `✗ opaska: ${k2.join(",")} (miał: ${nowy})`);
  if (k2.includes(nowy)) await kadr(nowy, "nowy_kapitan", 1.5, 1.45, 34);
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// czapka zimowa, barwa skóry i włosów — porównanie dzień ↔ noc; KOD 1 przy różnicy.
if (process.argv.includes("--tozsamosc")) {
  const spis = async (noc) => { const { p, c } = await strona(`tempo=1&profil=${process.env.TZ_PROFIL || "iphone17promax"}&noc=${noc ? 1 : 0}&godz=${noc ? "20:30" : "15:00"}`, UA17, process.env.TZ_KADR ? { width: 1280, height: 600 } : { width: 640, height: 300 }, 1);
    await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 0; });
    const w = await p.evaluate(() => { const r = window.__rdzen, P = r.narz.postacie, out = {};
      const opis = (g) => { const o = { wlosy: 0, czapka: 0, skora: "", wlos: "", dlugie: 0, malowane: 0 };
        g.traverse((x) => { if (x.userData?.dalekoTez) o.dlugie = 1; });
        const widoczny = (x) => { for (let e = x; e && e !== g.parent; e = e.parent) if (!e.visible) return false; return true; };
        g.traverse((x) => { if (!x.isMesh || !widoczny(x)) return; const cz = x.userData?.czesc, m = Array.isArray(x.material) ? x.material[0] : x.material;
          if (x.name === "wlosyKarty" || cz === "WlosyKarty" || cz === "Wlosy") { o.wlosy = 1; if (m?.color) o.wlos = m.color.getHexString(); }
          if (cz === "CzapkaZimowa") o.czapka = 1; if (cz === "Skora" && !o.skora) o.skora = m?.color?.getHexString?.() ?? ""; if (cz === "StrojLod") o.malowane = 1; });
        // plan średni / ogólny: krótkie fryzury malowane na bryle planu (kolorujLod) — to też włosy; długie i dredy — karty obowiązkowo
        if (!o.wlosy && o.malowane && !o.dlugie) o.wlosy = 1;
        return o; };
      for (const [id, pc] of P) { const akt = pc.g.userData.lodAkt ?? 0, lody = {}; for (const n of [0, 1, 2]) { r.narz.ustawLod(pc.g, n); lody[n] = opis(pc.g); } r.narz.ustawLod(pc.g, akt);
        const z = window.__mecz?.s?.zawodnicy?.[id]; let podCz = 0; pc.g.traverse((x) => { if (x.userData?.geoPrzedCzapka) podCz = 1; });
        lody.kto = z ? `${z.numer ?? "?"} ${z.nazwisko ?? ""}` : id; lody.podCzapka = podCz;
        { r.narz.ustawLod(pc.g, 2); const cz = new Set(); pc.g.traverse((x) => { if (!x.isMesh) return; for (let e = x; e && e !== pc.g.parent; e = e.parent) if (!e.visible) return; cz.add(`${x.userData?.czesc ?? x.name ?? "?"}`); }); lody.czesciL2 = [...cz].join(","); r.narz.ustawLod(pc.g, akt);
          const tw = pc.g.userData?.parametryTwarzy ?? pc.rig?.twarz ?? null; void tw; }
        out[id] = lody; }
      // pamięć: unikalne geometrie kart włosów 22 postaci i ich bajty (współdzielone — liczone raz)
      const geo = new Map(); for (const pc of P.values()) pc.g.traverse((x) => { if (x.isMesh && x.userData?.czesc === "WlosyKarty" && x.geometry) { let b = 0; for (const a of Object.values(x.geometry.attributes)) b += a.array.byteLength; if (x.geometry.index) b += x.geometry.index.array.byteLength; geo.set(x.geometry.uuid, b); } });
      out.__pamiec = { geometrieKart: geo.size, MB: +([...geo.values()].reduce((a, b) => a + b, 0) / 1048576).toFixed(2), gpu: { ...r.narz.pomiar } };
      return out; });
    if (noc && process.env.TZ_KADR) { // kadr z daleka (LOD 2) na zawodnika o nazwisku TZ_KADR — wycinek głowy do porównania
      const xy = await p.evaluate((naz) => { const r = window.__rdzen, f = r.o.__f ?? 1; const id = Object.keys(window.__mecz.s.zawodnicy).find((k) => r.narz.postacie.has(k) && (window.__mecz.s.zawodnicy[k].nazwisko ?? "").includes(naz)); if (!id) return null; const c = r.o.ciala.get(id), x = c.p[0] * f, z = c.p[1] * f;
        r.narz.kamera = { poz: [x + 35, 20, z + 108], cel: [x, 1.2, z], fov: 20 }; return { id, x, z }; }, process.env.TZ_KADR);
      if (xy) { await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(1800); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500);
        const lod = await p.evaluate((id) => window.__rdzen.narz.postacie.get(id)?.g.userData.lodAkt, xy.id); const f = path.join(WYJ, "tozsamosc_daleko_noc.png"); await p.screenshot({ path: f }); console.log("kadr z daleka:", f, "LOD", lod, xy.id); } }
    await c.close(); return w; };
  const D = await spis(false), N = await spis(true); let roznic = 0; const wyp = [];
  console.log("PAMIĘĆ kart włosów (22 postaci):", JSON.stringify(D.__pamiec)); delete D.__pamiec; delete N.__pamiec;
  for (const id of Object.keys(D)) { if (!N[id]) continue;
    for (const n of [0, 1, 2]) { const a = D[id][n], z = N[id][n]; const k = ["wlosy", "skora", "wlos"].filter((x) => a[x] !== z[x]);
      if (k.length) { roznic++; if (wyp.length < 12) wyp.push(`${id} LOD${n}: ${k.map((x) => `${x} ${a[x]}→${z[x]}`).join(", ")}${z.czapka !== a.czapka ? ` (czapka ${a.czapka}→${z.czapka})` : ""}`); } }
    for (const n of [1, 2]) for (const [pora, T] of [["dzień", D], ["noc", N]]) if (T[id][0].wlosy && !T[id][n].wlosy && !T[id][0].czapka) /* utrata włosów z odległością */ { roznic++; if (wyp.length < 12) wyp.push(`${id} ${pora}: włosy LOD0 ${T[id][0].wlosy} ≠ LOD${n} ${T[id][n].wlosy}`); } }
  for (const [pora, T] of [["dzień", D], ["noc", N]]) console.log(`  czapka / włosy pod czapką (${pora}):`, Object.values(T).filter((x) => x[0].czapka || x.podCzapka).map((x) => `${x.kto} czapka ${x[0].czapka} pod ${x.podCzapka}`).join("; ") || "nikt");
  if (process.env.TZ_DEBUG) for (const id of Object.keys(D).slice(0, 22)) console.log("  L2", id, D[id].kto, "włosy", D[id][2].wlosy, "|", D[id].czesciL2);
  console.log(`TOŻSAMOŚĆ dzień ↔ noc, LOD 0/1/2: ${Object.keys(D).length} postaci, różnic ${roznic}`); for (const x of wyp) console.log("  ✗", x);
  await b.close(); srv.close(); process.exit(roznic ? 1 : 0);
}
// --swiatlo [--noc]: strojenie światła sceny 26.12 (decyzja gracza: mocniejszy kierunek słońca / jupiterów, wyraźne cienie, mniej
// równego światła otoczenia, ciemniejsze tło). SW="ekspozycja,słońce,otoczenie,środowisko,jupitery,cień;…" — mnożniki narz.obraz
// (ekspozycja bezwzględnie, „x” = bez zmian). Każde ustawienie: zbliżenie (ciało ~4,5 m), plan średni (~13 m), plan szeroki TV.
if (process.argv.includes("--swiatlo")) {
  const NOC = process.argv.includes("--noc"), prof = process.env.SW_PROFIL || "iphone17promax";
  const { p, c } = await strona(`tempo=1&profil=${prof}&noc=${NOC ? 1 : 0}&godz=${NOC ? "20:30" : "15:00"}`, UA17, { width: 956, height: 440 }, 1);
  await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; });
  const kadry = [];
  const ustaw = (rodzaj) => p.evaluate((rodzaj) => { const r = window.__rdzen, f = r.o.__f ?? 1; const cc = [...r.o.ciala.values()].filter((x) => !x.bramkarz).sort((a, b) => Math.hypot(a.p[0], a.p[1]) - Math.hypot(b.p[0], b.p[1]))[0];
    const x = cc.p[0] * f, z = cc.p[1] * f; r.narz.kamera = rodzaj === "tv" ? null : rodzaj === "blisko" ? { poz: [x + 3.0, 1.6, z + 3.4], cel: [x, 1.15, z], fov: 34 } : { poz: [x + 8.5, 4.2, z + 10], cel: [x, 1.0, z], fov: 34 }; }, rodzaj);
  for (const u of (process.env.SW || "x,1,1,1,1,1").split(";")) {
    const [e, sl, ot, sr, ju, ci] = u.split(",").map(Number); const k = {};
    if (Number.isFinite(e)) k.ekspozycja = e; if (Number.isFinite(sl)) k.slonce = sl; if (Number.isFinite(ot)) k.otoczenie = ot; if (Number.isFinite(sr)) k.srodowisko = sr; if (Number.isFinite(ju)) k.jupitery = ju; if (Number.isFinite(ci)) k.cien = ci;
    const w = await p.evaluate((k) => window.__rdzen.narz.obraz(k), k);
    for (const rodzaj of ["blisko", "sredni", "tv"]) { await ustaw(rodzaj); await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(1600); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500);
      kadry.push([(await p.screenshot({ type: "jpeg", quality: 75 })).toString("base64"), `${u} · ${rodzaj}`]); }
    console.log("SW", u, JSON.stringify(w)); }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 1500, height: 900 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr 1fr;gap:2px">${kadry.map(([kk, o]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${kk}"><span style="position:absolute;left:4px;top:3px;color:#fff;background:#0009;font:13px sans-serif;padding:1px 4px">${o}</span></div>`).join("")}</body>`);
  const f = path.join(WYJ, `swiatlo_${NOC ? "noc" : "dzien"}_${prof}.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 72, fullPage: true }); console.log("arkusz", f);
  for (let i = 0; i < kadry.length; i++) fs.writeFileSync(path.join(WYJ, `sw_${NOC ? "noc" : "dzien"}_${i}.jpg`), Buffer.from(kadry[i][0], "base64"));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --sekwencja-26 (scena 26.12): Lech – Cracovia, kadr co ok. 2 s czasu gry (stały krok 1/60) — szeroki plan TV → akcja bramkowa
// (gol wstrzyknięty minutą, jak --powtorka-ujecia) → zbliżenie / powtórki → wznowienie; arkusz z podpisami ujęć.
// Warunki z env: SEK_PROFIL (iphone17promax | slaby), SEK_NOC=1 (20:30), SEK_W×SEK_H (domyślnie 956×440), WIDZOWIE.
if (process.argv.includes("--sekwencja-26")) {
  const W = +(process.env.SEK_W || 956), Hh = +(process.env.SEK_H || 440), noc = process.env.SEK_NOC === "1", prof = process.env.SEK_PROFIL || "iphone17promax";
  const KROK = 1 / +(process.env.SEK_FPS || 20); // stały krok gry (domyślnie 1/20 s — jak na wolnym telefonie); kadr co 2 s gry
  const { p, c } = await strona(`tempo=1&profil=${prof}&noc=${noc ? 1 : 0}&godz=${noc ? "20:30" : "15:00"}${process.env.WIDZOWIE ? "&widzowie=" + process.env.WIDZOWIE : ""}`, UA17, { width: W, height: Hh }, 1);
  await p.waitForTimeout(8000);
  await p.evaluate((k) => { window.__kl = 0; const f = () => { window.__kl++; requestAnimationFrame(f); }; requestAnimationFrame(f); window.__klatka = k; }, KROK);
  const kadry = []; const opis = () => p.evaluate(() => { const r = window.__rdzen, n = r.narz; const cz = n.cieszynka, cs = r.o.cieszy && r.o.t < r.o.cieszy.do ? ` · cieszynka ${cz ? cz.klip + (cz.gest ? " ✓" : " ✗") : "bieg"}` : ""; return (n.powtorka ? `powtórka: ${n.powtorka}` : `${r.rezyser.teraz.rodzaj}${r.rezyser.wymuszoneTeraz ? " (" + r.rezyser.wymuszoneTeraz + ")" : ""}`) + cs; });
  const kadr = async (t) => { await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(250); kadry.push([(await p.screenshot({ type: "jpeg", quality: 72 })).toString("base64"), `${t.toFixed(1)} s · ${await opis()}`]); await p.evaluate((k) => { window.__klatka = k; }, KROK); };
  const czekajKl = async (n) => { const k0 = await p.evaluate(() => window.__kl); await p.waitForFunction((k) => window.__kl >= k, k0 + n, { timeout: 600000, polling: 50 }); };
  console.log("POMIAR klatki 0:", JSON.stringify(await p.evaluate(() => { const m = window.__rdzen.narz.pomiar; return m ? { wywolania: m.wywolania, trojkaty: m.trojkaty, geometrie: m.geometrie, tekstury: m.tekstury, msRysowania: +m.msRysowania.toFixed(1), szczebel: m.szczebel } : null; })));
  let t = 0; await kadr(t); for (let i = 0; i < 2; i++) { await czekajKl(Math.round(2 / KROK)); t += 2; await kadr(t); } // szeroki plan TV
  await p.evaluate(() => { const r = window.__rdzen, m = window.__mecz.m, a = m.dom.naBoisku[9];
    r.o.minuta({ sek: [{ x: 58, y: 50, nosnik: a }, { x: 72, y: 50, nosnik: a }, { x: 80, y: 49, nosnik: a }, { x: 85, y: 52, nosnik: a }, { x: 100, y: 46, h: 1.4, nosnik: a, zdarzenie: "gol" }], klucz: "sekwencja|gol", delta: { strz: [1, 0], faule: [0, 0], gole: [1, 0] }, kartki: [] }); });
  // do gola co 2 s; od gola co 0,5 s przez 6 s (gol na żywo, cieszynka, zbliżenie), potem co 2 s do ok. 8 s po powtórce
  let poPowt = -1, golK = -1, n = 0; const jestGol = () => p.evaluate(() => window.__rdzen.o.zdarzenia.some((z) => z.typ === "gol"));
  for (let i = 0; i < 60; i++) { const gesto = golK >= 0 && golK < 12, dt = gesto ? 0.5 : 2;
    if (golK < 0) { const k0 = await p.evaluate(() => window.__kl); for (let j = 0; j < 4 && golK < 0; j++) { await czekajKl(Math.round(0.5 / KROK)); if (await jestGol()) golK = 0; } t += (await p.evaluate(() => window.__kl) - k0) * KROK; }
    else { await czekajKl(Math.round(dt / KROK)); t += dt; if (golK >= 0) golK++; }
    await kadr(t); const pw = await p.evaluate(() => !!window.__rdzen.narz.powtorka);
    if (pw) poPowt = 0; else if (poPowt >= 0 && ++poPowt >= 4) break; if (++n > 40) break; }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 1500, height: 900 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:2px">${kadry.map(([k, o]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;top:3px;color:#fff;background:#0009;font:13px sans-serif;padding:1px 4px">${o}</span></div>`).join("")}</body>`);
  const f = path.join(WYJ, `sekwencja26_${noc ? "noc" : "dzien"}_${prof}_${W}x${Hh}.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 70, fullPage: true }); console.log("arkusz", f, kadry.length, "kadrów:", kadry.map((x) => x[1]).join(" | "));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --powtorka: mecz do pierwszego gola (przyspieszony), potem klatki powtórki (zza bramki i z boku) — arkusz
if (process.argv.includes("--powtorka")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax", UA17, { width: 800, height: 367 });
  await p.waitForTimeout(6000); await p.evaluate(() => { window.__klatka = 0.3; });
  // zbliżenie po golu (reżyser: rez.wymus("zblizenie")) — osobny zrzut do porównania z Gra B (zbliżenia N2/N4)
  await p.waitForFunction(() => window.__rdzen.rezyser.teraz?.rodzaj === "zblizenie", null, { timeout: 1500000, polling: 100 });
  await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(1200); await zapisz(p, "zblizenie_po_golu"); console.log("  cieszynka:", JSON.stringify(await p.evaluate(() => window.__rdzen.narz.cieszynka))); await p.evaluate(() => { window.__klatka = 0.3; });
  await p.waitForFunction(() => !!window.__rdzen.narz.powtorka, null, { timeout: 1500000, polling: 200 });
  await p.evaluate(() => { window.__klatka = 1 / 30; });
  const kl = [];
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(i ? 2500 : 300); const uj = await p.evaluate(() => window.__rdzen.narz.powtorka); if (!uj) break; kl.push([(await p.screenshot({ type: "jpeg", quality: 70 })).toString("base64"), `powtórka · ${uj}`]); }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 1600, height: 400 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,1fr);gap:2px">${kl.map(([k, o]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;top:2px;color:#fff;font:13px sans-serif;background:#0009;padding:1px 5px">${o}</span></div>`).join("")}</body>`);
  { const f = path.join(WYJ, `${ETAP}_powtorka_gola.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 72, fullPage: true }); console.log("arkusz", path.relative(GRA, f), kl.length, "klatek"); }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --sedziowie: zbliżenia na sędziego i asystenta (rekwizyty: chorągiewka, kartka, tablica) w prawdziwej scenie
// --skoki: przeskoki wag animacji (debugSilnika: zmiana wagi akcji > 0,35 w jednej klatce) w 60 s gry — miara płynności przejść (G4.25)
if (process.argv.includes("--skoki")) {
  // G4.25: szarpnięcia pozy (kość obraca się > 0,35 rad między aktualizacjami miksera) w 25 s gry — bez i z wygładzaniem inercyjnym
  for (const wyl of [true, false]) {
    const { p, c } = await strona("tempo=1&profil=komputer&staly=1&widzowie=0", UA17, { width: 640, height: 300 });
    await p.evaluate((w) => { const s = window.__rdzen.narz.inercja; s.wylaczona = w; window.__klatka = 1 / 30; }, wyl);
    const t0 = await p.evaluate(() => window.__rdzen.o.t); await p.evaluate(() => { const s = window.__rdzen.narz.inercja; s.skokow = 0; s.skokiWyjscia = 0; s.aktualizacji = 0; });
    await p.waitForFunction((t) => window.__rdzen.o.t > t + 12, t0, { timeout: 1700000, polling: 1000 });
    console.log(wyl ? "BEZ wygładzania:" : "Z wygładzaniem:", JSON.stringify(await p.evaluate(() => ({ ...window.__rdzen.narz.inercja })))); await c.close();
  }
  await b.close(); srv.close(); process.exit(0);
}
// --pogoda: podgląd pogody (słońce / deszcz / śnieg) w kamerze TV, telefon poziomo 667×375 @2, domyślni kibice — pliki do arkusza
if (process.argv.includes("--pogoda")) {
  for (const pg of (process.env.WARIANTY || "slonce,deszcz,snieg").split(",")) { // np. WARIANTY=snieg,snieg@4 (IV liga)
    const [pgN, poz] = pg.split("@");
    const { p, c } = await strona(`tempo=1&profil=android&pogoda=${pgN}${pgN === "snieg" ? "&data=2027-01-16T15:00:00" : ""}${poz ? "&poziom=" + poz : ""}`, UA17, { width: 667, height: 375 });
    await p.waitForTimeout(9000);
    if (process.env.SONDA_PLATKI) console.log(JSON.stringify(await p.evaluate(() => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; const out = [];
      sc.traverse((x) => { if (x.name === "sniegStudia") { const m = x.material; out.push({ typ: m.type, vis: x.visible, kol: m.uniforms?.uKolor?.value, blend: m.blending, sh: (m.fragmentShader || "").slice(0, 80), n: x.geometry.attributes.position.count, ro: x.renderOrder }); } });
      return { out, override: !!sc.overrideMaterial, tone: r.narz?.pora }; })));
    if (process.env.UKRYJ) await p.evaluate((nazwy) => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; const n = nazwy.split(","); sc.traverse((x) => { if (n.includes(x.name)) x.visible = false; }); }, process.env.UKRYJ);
    await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500); await zapisz(p, "pogoda_" + pg.replace("@", "_liga") + (process.env.UKRYJ ? "_bez_" + process.env.UKRYJ.replace(/,/g, "_") : "")); await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --wywolania: widoczne siatki (≈ wywołania rysowania) wg grup sceny na szczeblu słabego telefonu — szukanie przyrostu wywołań
if (process.argv.includes("--wywolania")) {
  const { p, c } = await strona("tempo=1&staly=1&profil=iphoneSlaby", UA17, { width: 667, height: 375 });
  await p.waitForTimeout(6000);
  const w = await p.evaluate(() => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; const licz = {};
    sc.traverseVisible((x) => { if (!(x.isMesh || x.isPoints || x.isLine || x.isSprite)) return; const sciezka = []; let q = x; while (q && q !== sc) { sciezka.unshift(q.name || q.type); q = q.parent; }
      const k = sciezka.slice(0, 2).join("/"); licz[k] = (licz[k] ?? 0) + 1; }); return Object.entries(licz).sort((a, b) => b[1] - a[1]); });
  console.log(JSON.stringify(w)); console.log("scalone (przed → po):", JSON.stringify(await p.evaluate(() => window.__rdzen.narz.scalone))); await zapisz(p, "niska_W1"); await c.close(); await b.close(); srv.close(); process.exit(0);
}
// --s5: kadry arkusza sesji 5 (2.1.24) — 1600×900, DPR 1, studio (dz_studio: data 2026-12-05 15:00, śnieg): blisko0..3 (odl 3,4, wys 1,55,
// cel 1,15, fov 40; kąt 0 / 0,9 / −0,9 / π względem obrotu zawodnika), twarz0/twarzPi (odl 1,9, wys 1,62, cel 1,5, fov 30), kamera TV.
// ZBL_KAL jak w --noc-blisko (przed = "1,0,1"). DIAG=1: obiekty blisko kamery (szukanie czarnego prostokąta). NOC=1 — noc.
if (process.argv.includes("--s5")) {
  const NOC = process.env.NOC === "1", pre = (NOC ? "noc" : "dzien") + "_s5";
  const c = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1, userAgent: UA17 }); const p = await c.newPage();
  p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
  await p.addInitScript((noc) => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, data: noc ? "2026-11-14" : "2026-12-05", godz: noc ? "20:45" : "15:00", jakosc: 3, bezWyjscia: true, dtMaks: 0.25 })); }, NOC);
  await p.goto(URL0 + `#tempo=1&profil=${process.env.PROFIL_URZ ?? "komputer"}&pogoda=${process.env.POGODA ?? "snieg"}${NOC ? "&noc=1" : ""}`);
  await p.waitForFunction(() => !!window.__rdzen && !!window.__studio, null, { timeout: 240000 }); await p.waitForTimeout(8000);
  await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500); await zapisz(p, pre + "_tv");
  const ujecia = [["blisko0", 0, 3.4, 1.55, 1.15, 40], ["blisko1", 0.9, 3.4, 1.55, 1.15, 40], ["blisko2", -0.9, 3.4, 1.55, 1.15, 40], ["blisko3", Math.PI, 3.4, 1.55, 1.15, 40], ["twarz0", 0, 1.9, 1.62, 1.5, 30], ["twarzPi", Math.PI, 1.9, 1.62, 1.5, 30]];
  for (const k of (process.env.ZBL_KAL || "").split(";")) {
    const [e, pr, si] = k.split(",").map(Number);
    if (k) await p.evaluate(([e, pr, si]) => Object.assign(window.__rdzen.narz.zblizenie, { ekspozycja: e, ekspozycjaNoc: e, prog: pr, sila: si }), [e, pr, si]);
    for (const [n, kat, odl, wys, cy, fov] of ujecia) {
      await p.evaluate(([kat, odl, wys, cy, fov]) => { const r = window.__rdzen, f = r.o.__f ?? 1; const g = [...r.o.ciala.values()].find((x) => !x.bramkarz); const gx = g.p[0] * f, gz = g.p[1] * f, gr = Math.atan2(g.h[0] * f, g.h[1] * f);
        window.__studio.ujecie([gx + Math.sin(gr + kat) * odl, wys, gz + Math.cos(gr + kat) * odl], [gx, cy, gz], 30, fov); }, [kat, odl, wys, cy, fov]);
      await p.waitForTimeout(1500); await zapisz(p, `${pre}_${n}_${k.replace(/,/g, "_")}`);
      if (process.env.DIAG && (n === "blisko2" || n === "twarz0")) console.log("  DIAG", n, JSON.stringify(await p.evaluate(() => { const r = window.__rdzen, cam = r.kamera; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent;
        const V = cam.position.constructor, dir = new V(); cam.getWorldDirection(dir); const out = [];
        sc.traverseVisible((x) => { if (!(x.isMesh || x.isPoints || x.isSprite || x.isLine)) return; const g = x.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere; if (!bs) return;
          const c = bs.center.clone().applyMatrix4(x.matrixWorld); const sk = x.matrixWorld.getMaxScaleOnAxis(); const rr = bs.radius * sk; const d = c.clone().sub(cam.position);
          if (d.length() - rr > 2.5 || d.length() > 60 && rr < 30) return; if (d.dot(dir) < -rr) return; const sciezka = []; let q = x; while (q && q !== sc) { sciezka.unshift(q.name || q.type); q = q.parent; }
          const m = Array.isArray(x.material) ? x.material[0] : x.material; out.push({ s: sciezka.slice(-4).join("/"), typ: g.type, d: +d.length().toFixed(2), r: +rr.toFixed(2), mat: m?.type, kol: m?.color?.getHexString?.(), przezr: m?.transparent, ro: x.renderOrder, ud: Object.keys(x.userData ?? {}).join(",") }); });
        return { near: cam.near, poz: cam.position.toArray().map((v) => +v.toFixed(2)), obiekty: out.sort((a, b) => a.d - b.d).slice(0, 25) }; })));
    }
  }
  await p.evaluate(() => { window.__rdzen.narz.kamera = null; }); await p.waitForTimeout(1500); await zapisz(p, pre + "_tv_po_zblizeniach");
  console.log("  pora:", await p.evaluate(() => window.__rdzen.narz.pora), "bliskosc:", await p.evaluate(() => window.__rdzen.narz.bliskosc));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --noc-trybuny (2.1.24, S7): noc — W1 i zbliżenie trybuny (z kibicami i bez — maska kibiców do porównania z krzesłami za nimi)
// dla wariantów TRYB="krzesła,tłum;…" (narz.misa.uJasKrzesel, narz.tlum.uJasTlum); przed = "1,0.25"
if (process.argv.includes("--noc-trybuny")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax&noc=1", UA17, { width: 800, height: 367 });
  await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; });
  console.log("  misa:", JSON.stringify(await p.evaluate(() => { const m = window.__rdzen.narz.misa; return m ? { materialy: m.materialy, krzesla: m.krzesla } : null; })));
  const kibice = (wid) => p.evaluate((wid) => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; let n = 0;
    sc.traverse((x) => { const m = x.material; for (const mm of Array.isArray(m) ? m : m ? [m] : []) if (/^kibic-atlas/.test(mm.customProgramCacheKey?.() ?? "")) { mm.visible = wid; n++; } }); return n; }, wid);
  for (const k of (process.env.TRYB || "1,0.25;0.28,0.25;0.28,0.5;1,0.5").split(";")) {
    const [kr, tl] = k.split(",").map(Number); const suf = k.replace(/,/g, "_");
    await p.evaluate(([kr, tl]) => { const n = window.__rdzen.narz; n.misa.uJasKrzesel.value = kr; n.tlum.uJasTlum.value = tl; n.kamera = null; }, [kr, tl]);
    await p.waitForTimeout(1200); await zapisz(p, `noc_W1_tryb_${suf}`);
    await p.evaluate(() => { window.__rdzen.narz.kamera = { poz: [6, 4, -22], cel: [10, 9, -48], fov: 38 }; }); await p.waitForTimeout(1500); await zapisz(p, `noc_trybuna_${suf}`);
    await kibice(false); await p.waitForTimeout(1200); await zapisz(p, `noc_trybuna_bez_kibicow_${suf}`); await kibice(true);
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --noc-cien (26.12): rozdzielenie — cień stadionu w mapach jupiterów wł./wył. NA TYCH SAMYCH trybunach (tylko pomiar) i mnożniki misy/tłumu
// WAR="cien,misa,krzesla,tlum;…" (cien 1 = trybuny/dach/bandy rzucają cień jak przed cabb7d4af); kadry: W1 (TV) i niski kadr nocny
if (process.argv.includes("--noc-cien")) {
  const { p, c } = await strona(`tempo=1&profil=${process.env.PROFIL_URZ || "iphone17promax"}&noc=1`, UA17, { width: 800, height: 367 });
  await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; Object.assign(window.__rdzen.narz.zblizenie ?? {}, { ekspozycja: 1, ekspozycjaNoc: 1, prog: 0, sila: 1 }); });
  await p.waitForTimeout(Number(process.env.USTAL_MS || 90000)); // uniform „gora” korekty dochodzi do celu ~0,02 na klatkę przy zatrzymanym czasie — bez dryfu między wariantami
  for (const w of (process.env.WAR || "0,0.28,0.28,0.25;1,0.28,0.28,0.25").split(";")) {
    const [cien, mi, kr, tl, ko] = w.split(",").map(Number); const suf = w.replace(/,/g, "_");
    const n = await p.evaluate(([cien, mi, kr, tl, ko]) => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent; let n = 0;
      sc.traverse((x) => { if (x.isMesh && /^(trybun|dach|bandy|tablica|lawk|tunel|reklam)/.test(x.name)) { x.castShadow = !!cien; n++; } });
      if (r.narz.misa) { r.narz.misa.uJasMisy.value = mi; r.narz.misa.uJasKrzesel.value = kr; } r.narz.tlum.uJasTlum.value = tl; if (r.narz.tlum.uKonTlum) r.narz.tlum.uKonTlum.value = Number.isFinite(ko) ? ko : 1; r.narz.kamera = null; return n; }, [cien, mi, kr, tl, ko]);
    await p.waitForTimeout(1500); await zapisz(p, `noccien_W1_${suf}`);
    await p.evaluate(() => { window.__rdzen.narz.kamera = { poz: [22, 3.2, 30], cel: [44, 7, -30], fov: 50 }; }); await p.waitForTimeout(1500); await zapisz(p, `noccien_nisko_${suf}`);
    console.log("  wariant", w, "siatek z cieniem:", n);
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --daleko-trybuny (2.1.25, S7): trybuna naprzeciw z daleka (za kamerą TV) dzień i noc — z kibicami i bez (maska), warianty
// DOM="1;0.25" (narz.tlum.uDomTlum: 1 = ton sektora jak przed 2.1.25, 0,25 = kurtki z domieszką klubu)
if (process.argv.includes("--daleko-trybuny")) {
  for (const noc of [0, 1]) {
    const { p, c } = await strona(`tempo=1&profil=iphone17promax&noc=${noc}`, UA17, { width: 800, height: 367 });
    await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400); const pre = noc ? "noc" : "dzien";
    await p.evaluate(() => Object.assign(window.__rdzen.narz.zblizenie, { ekspozycja: 1, ekspozycjaNoc: 1, prog: 0, sila: 1 })); // kamera narzędzi daleko — ekspozycja szerokiego planu
    const kibice = (wid) => p.evaluate((wid) => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent;
      sc.traverse((x) => { const m = x.material; for (const mm of Array.isArray(m) ? m : m ? [m] : []) if (/^kibic-atlas/.test(mm.customProgramCacheKey?.() ?? "")) mm.visible = wid; }); }, wid);
    for (const d of (process.env.DOM || "1;0.25").split(";")) {
      await p.evaluate((d) => { const n = window.__rdzen.narz; n.tlum.uDomTlum.value = +d; n.kamera = null; }, d);
      await p.waitForTimeout(1200); await zapisz(p, `${pre}_W1_dom${d}`);
      await p.evaluate(() => { window.__rdzen.narz.kamera = { poz: [0, 24, 80], cel: [0, 10, -52], fov: 28 }; }); await p.waitForTimeout(1500); await zapisz(p, `${pre}_daleko_dom${d}`);
      await kibice(false); await p.waitForTimeout(1200); await zapisz(p, `${pre}_daleko_bez_dom${d}`); await kibice(true);
    }
    await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --noc-profile: W1 nocą na profilach urządzeń (PROFILE="iphone17promax,android"), REND=auto|webgl, STUDIO_JAK=N (dz_studio jakosc)
if (process.argv.includes("--noc-profile")) {
  for (const prof of (process.env.PROFILE || "iphone17promax,android").split(",")) {
    const c = await b.newContext({ viewport: { width: 800, height: 367 }, deviceScaleFactor: 2, userAgent: prof.startsWith("iphone") ? UA17 : "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", hasTouch: true });
    const p = await c.newPage(); p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
    await p.addInitScript(([rend, jak]) => { localStorage.setItem("dz_renderer", rend); if (jak) localStorage.setItem("dz_studio", JSON.stringify({ tv: true, jakosc: +jak })); }, [process.env.REND || "webgl", process.env.STUDIO_JAK || ""]);
    await p.goto(URL0 + `#tempo=1&profil=${prof}&noc=${process.env.DZIEN ? 0 : 1}${process.env.HASH ?? ""}`);
    await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 240000 }); await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400);
    await zapisz(p, `${process.env.DZIEN ? "dzien" : "noc"}_W1_${prof}${process.env.REND ? "_" + process.env.REND : ""}`);
    console.log("  ", prof, JSON.stringify(await p.evaluate(() => { const r = window.__rdzen, m = r.narz.pomiar ?? {}; return { szczebel: m.szczebel, tryb: r.narz.tryb, kompozytor: r.narz.kompozytor, bufor: document.querySelector("canvas")?.width + "×" + document.querySelector("canvas")?.height, eksp: r.narz.obraz?.({})?.ekspozycja }; })));
    await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --noc-blisko: noc — W1 i zbliżenie zawodnika (poświata bloomu na strojach i liniach; porównanie przed ↔ po i z N4)
if (process.argv.includes("--noc-blisko")) {
  const DZ = process.env.DZIEN === "1", pre = DZ ? "dzien" : "noc"; // DZIEN=1 — to samo w dzień (kontrola, że zmiana nocy nie rusza dnia)
  const { p, c } = await strona(`tempo=1&profil=iphone17promax&noc=${DZ ? 0 : 1}${process.env.POGODA ? "&pogoda=" + process.env.POGODA : ""}`, UA17, { width: 800, height: 367 });
  await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400); await zapisz(p, pre + "_W1");
  await p.evaluate(() => { const r = window.__rdzen, f = r.o.__f ?? 1; const c = [...r.o.ciala.values()].find((x) => !x.bramkarz);
    r.narz.kamera = { poz: [c.p[0] * f + 3.2, 1.7, c.p[1] * f + 3.2], cel: [c.p[0] * f, 1.1, c.p[1] * f], fov: 34 }; });
  await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400);
  // ZBL_KAL="mnożnik ekspozycji,próg,siła;…" — strojenie ekspozycji zbliżeń (narz.zblizenie); "1,0,1" = jak przed 2.1.24
  const kal = (process.env.ZBL_KAL || "").split(";").filter(Boolean);
  if (!kal.length) await zapisz(p, pre + "_zblizenie");
  const twarz = () => p.evaluate(() => { const r = window.__rdzen, f = r.o.__f ?? 1; const c = [...r.o.ciala.values()].find((x) => !x.bramkarz);
    r.narz.kamera = { poz: [c.p[0] * f + 0.9, 1.75, c.p[1] * f + 1.1], cel: [c.p[0] * f, 1.55, c.p[1] * f], fov: 34 }; });
  const cialo = () => p.evaluate(() => { const r = window.__rdzen, f = r.o.__f ?? 1; const c = [...r.o.ciala.values()].find((x) => !x.bramkarz);
    r.narz.kamera = { poz: [c.p[0] * f + 3.2, 1.7, c.p[1] * f + 3.2], cel: [c.p[0] * f, 1.1, c.p[1] * f], fov: 34 }; });
  for (const k of kal) { const [e, pr, si] = k.split(",").map(Number);
    await p.evaluate(([e, pr, si]) => Object.assign(window.__rdzen.narz.zblizenie, { ekspozycja: e, ekspozycjaNoc: e, prog: pr, sila: si }), [e, pr, si]);
    await cialo(); await p.waitForTimeout(1500); await zapisz(p, `${pre}_zblizenie_${k.replace(/,/g, "_")}`);
    await twarz(); await p.waitForTimeout(1500); await zapisz(p, `${pre}_twarz_${k.replace(/,/g, "_")}`);
    console.log("  bliskosc", await p.evaluate(() => window.__rdzen.narz.bliskosc), "ekspozycja", await p.evaluate(() => window.__rdzen.renderer?.toneMappingExposure ?? null)); }
  if (kal.length) { await p.evaluate(() => { window.__rdzen.narz.kamera = null; }); await p.waitForTimeout(1500); await zapisz(p, pre + "_W1_po_zblizeniu"); }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --sfg: stałe fragmenty (etap C) — po zdarzeniu wolny / rożny / karny zwolnienie czasu i zrzut ujęcia reżysera (kamera, mur, napis)
if (process.argv.includes("--sfg")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17, { width: 800, height: 367 });
  await p.evaluate(() => { window.__klatka = 0.2; });
  for (const typ of (process.env.SFG || "wolny,rozny").split(",")) {
    const n0 = await p.evaluate(() => window.__rdzen.o.zdarzenia.length);
    // karny rzadki (~0,3 / mecz): po skończonej minucie wstrzyknięcie minuty z karnym (faul w polu karnym → 11 m → gol)
    if (typ === "karny") { await czekaj(p, "r.o.gotowa", 120000); await p.evaluate(() => { const r = window.__rdzen, m = window.__mecz.m, a = m.dom.naBoisku[9];
      r.o.minuta({ sek: [{ x: 74, y: 46, nosnik: a }, { x: 88, y: 50, nosnik: a, zdarzenie: "karny" }, { x: 100, y: 47, h: 0.5, nosnik: a, zdarzenie: "gol" }], klucz: "zrzut|karny", delta: { strz: [1, 0], faule: [0, 1], gole: [1, 0] }, kartki: [] }); }); }
    await czekaj(p, `r.o.zdarzenia.slice(${n0}).some((z) => z.typ === "${typ}")`, 600000);
    await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(2500);
    const st = await p.evaluate(() => { const r = window.__rdzen, z = r.o.zdarzenia.filter((e) => e.typ !== "podanie").slice(-3).map((e) => e.typ); return { zd: z, uj: r.rezyser.ost?.rodzaj ?? r.rezyser.rodzaj, przepis: r.o.migawka?.()?.przepis }; });
    console.log("  " + typ + ":", JSON.stringify(st).slice(0, 300)); await zapisz(p, "sfg_" + typ);
    await p.waitForTimeout(2500); await zapisz(p, "sfg_" + typ + "_2"); await p.evaluate(() => { window.__klatka = 0.2; });
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --hala: ścieżka hali / plaży (mostFP: minuty silnika hali) na obiekcie testowym — gra, wynik ze źródła, osłabienie
if (process.argv.includes("--hala")) {
  for (const d of ["futsal", "plaza"]) {
    const { p, c } = await strona(`hala=${d}&tempo=4&profil=komputer`, UA17, { width: 800, height: 367 });
    await czekaj(p, "r.o.ciala.size >= 10 && r.o.zdarzenia.length > 8", 200000); await zapisz(p, "hala_" + d + "_tv");
    await czekaj(p, "r.o.ciala.size >= 10 && r.o.zdarzenia.length > 30", 200000);
    const st = await p.evaluate(() => { const r = window.__rdzen; return { ciala: r.o.ciala.size, zd: r.o.zdarzenia.length, gole: r.o.zdarzenia.filter((z) => z.typ === "gol").length, pilka: r.o.pilka.p.map((v) => +v.toFixed(1)) }; });
    console.log(`  ${d}:`, JSON.stringify(st)); await zapisz(p, "hala_" + d);
    if (process.env.ZBL) { // zbliżenie (ekspozycja zbliżeń 2.1.24): przed = mnożniki 1, po = wartości z kodu; szeroki plan po powrocie
      await p.evaluate(() => { window.__klatka = 0; }); const z0 = await p.evaluate(() => ({ ...window.__rdzen.narz.zblizenie }));
      for (const [suf, zb] of [["przed", { ekspozycja: 1, ekspozycjaNoc: 1, prog: 0, sila: 1 }], ["po", z0]]) {
        await p.evaluate((zb) => { const r = window.__rdzen, f = r.o.__f ?? 1; Object.assign(r.narz.zblizenie, zb); const g = [...r.o.ciala.values()].find((x) => !x.bramkarz);
          r.narz.kamera = { poz: [g.p[0] * f + 2.4, 1.55, g.p[1] * f + 2.4], cel: [g.p[0] * f, 1.15, g.p[1] * f], fov: 40 }; }, zb);
        await p.waitForTimeout(1500); await zapisz(p, `hala_${d}_zblizenie_${suf}`); }
      await p.evaluate(() => { window.__rdzen.narz.kamera = null; }); await p.waitForTimeout(1500); await zapisz(p, `hala_${d}_tv_po_zblizeniu`);
      console.log("  bliskosc po powrocie:", await p.evaluate(() => { const r = window.__rdzen; return [r.narz.bliskosc, r.rezyser.teraz?.rodzaj, r.kamera.position.toArray().map((v) => +v.toFixed(1)), !!r.narz.kamera]; })); }
    await c.close();
  }
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
if (process.argv.includes("--sedziowie")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17, { width: 800, height: 367 });
  await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 0; });
  for (const rola of ["A1", "S"]) {
    const ok = await p.evaluate((rola) => { const r = window.__rdzen, c = r.o.sedziowie.get(rola); if (!c) return false; const f = r.o.__f ?? 1;
      r.narz.kamera = { poz: [c.p[0] * f + 2.6, 1.6, c.p[1] * f + (c.p[1] > 0 ? -2.6 : 2.6)], cel: [c.p[0] * f, 1.1, c.p[1] * f], fov: 38 }; return true; }, rola);
    if (!ok) { console.log("  brak sędziego", rola); continue; }
    await p.evaluate(() => { window.__klatka = 1 / 120; }); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(400);
    await zapisz(p, "sedzia_" + rola);
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --sekwencja: kadr kamery TV w locie piłki (SEKWENCJA=dosrodkowanie,przerzut; STAN=przed|po — sufiks pliku). Mikro-scenariusz bez meczu:
// tryb narz.samaPilka (sama fizyka piłki, AI stoi), teleport piłki i dwóch zawodników, rozgrzewka reżysera 3 s, potem kopnięcie po torze
// z pomiarów faz kadru (dośrodkowanie spod bliższej linii (40, 34) → (47, −4), przerzut (−8, 32) → (14, −30)); prędkości dobrane fizyką
// rdzenia (opór, bez rotacji) tak, by piłka spadła w punkcie celu. Klatki w stałych odstępach od kopnięcia; czerwony okrąg = piłka,
// podpis: t od kopnięcia i położenie piłki w kadrze (0% środek, 100% krawędź).
if (process.argv.includes("--sekwencja")) {
  const STAN = process.env.STAN ?? "po";
  const FAZY = { dosrodkowanie: { z: [40, 33.6], v: [31.2, 7.1], cel: [47, -4], czasy: [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1] },
    przerzut: { z: [-8, 32], v: [44.0, 13.1], cel: [14, -30], czasy: [0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45, 2.8] } };
  const VW = 800, VH = 367;
  const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17, { width: VW, height: VH });
  await p.waitForTimeout(5000);
  for (const faza of (process.env.SEKWENCJA ?? "dosrodkowanie,przerzut").split(",")) { const F = FAZY[faza]; if (!F) { console.log("  nieznana faza", faza); continue; }
    await p.evaluate((F) => { window.__klatka = 0; const r = window.__rdzen, o = r.o; r.narz.samaPilka = true; r.narz.kamera = null; o.ostSd = 0; o.przy = null;
      const dx = F.cel[0] - F.z[0], dz = F.cel[1] - F.z[1], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      const naj = (x, z, bez) => { let b = null, bd = 1e9; for (const ci of o.ciala.values()) if (ci.sd === 0 && !ci.bramkarz && ci !== bez) { const q = Math.hypot(ci.p[0] - x, ci.p[1] - z); if (q < bd) { bd = q; b = ci; } } return b; };
      const k = naj(F.z[0], F.z[1]); k.p = [F.z[0] - ux * 0.7, F.z[1] - uz * 0.7]; k.v = [0, 0]; k.cel = [...k.p]; k.h = [ux, uz];
      const pr = naj(F.cel[0], F.cel[1], k); pr.p = [F.cel[0] + ux * 0.8, F.cel[1] + uz * 0.8]; pr.v = [0, 0]; pr.cel = [...pr.p]; pr.h = [-ux, -uz];
      const b = o.pilka; b.p = [F.z[0], 0.11, F.z[1]]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.ziemia = true; b.wBramce = 0; r.narz.t = 0; window.__F = { ux, uz }; }, F);
    await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForFunction(() => window.__rdzen.narz.t >= 3, null, { timeout: 180000, polling: 100 });
    const t0 = await p.evaluate((F) => { const r = window.__rdzen, b = r.o.pilka, { ux, uz } = window.__F; b.v = [ux * F.v[0], F.v[1], uz * F.v[0]]; b.ziemia = false; return r.narz.t; }, F);
    const kl = [];
    for (const tc of F.czasy) {
      await p.evaluate(() => { window.__klatka = 1 / 60; });
      await p.waitForFunction((tdo) => { if (window.__rdzen.narz.t >= tdo) { window.__klatka = 0; return true; } return false; }, t0 + tc - 1e-6, { timeout: 180000, polling: "raf" });
      await p.waitForTimeout(350);
      const st = await p.evaluate(() => { const r = window.__rdzen, b = r.o.pilka.p, v = r.kamera.position.clone().set(b[0], b[1], b[2]).project(r.kamera);
        return { t: r.narz.t, x: v.x, y: v.y, wys: b[1], uj: r.rezyser.teraz.rodzaj, fov: r.kamera.fov }; });
      const m = Math.max(Math.abs(st.x), Math.abs(st.y));
      console.log(`  ${faza}/${STAN} t=${(st.t - t0).toFixed(2)} piłka NDC (${st.x.toFixed(2)}, ${st.y.toFixed(2)}) ${(100 * m).toFixed(0)}% wys ${st.wys.toFixed(1)} m ujęcie ${st.uj} fov ${st.fov.toFixed(1)}`);
      kl.push({ img: (await p.screenshot({ type: "jpeg", quality: 70 })).toString("base64"), t: st.t - t0, x: st.x, y: st.y, m });
    }
    const SZ = 400, WY = Math.round(SZ * VH / VW), naz = { dosrodkowanie: "dośrodkowanie", przerzut: "przerzut" }[faza];
    const ark = await c.newPage(); await ark.setViewportSize({ width: 4 * SZ + 10, height: 400 });
    await ark.setContent(`<body style="margin:0;background:#111;font:13px sans-serif;color:#fff"><div style="padding:4px 6px;font-size:15px">${naz} — kamera TV „${STAN}” (${STAN === "przed" ? "rezyser.ts sprzed bbc4ef150" : "441bf45e1, dostrojenie"}) · czerwony okrąg = piłka · ramka = obrys kadru</div>
      <div style="display:grid;grid-template-columns:repeat(4,${SZ}px);gap:2px;padding:0 2px 2px">${kl.map((k) => `<div><div style="padding:2px 4px;background:#222">t=${k.t.toFixed(2)} s · piłka ${(100 * k.m).toFixed(0)}% od środka${k.m > 1 ? " — POZA KADREM" : k.m > 0.9 ? " — przy krawędzi" : ""}</div>
        <div style="position:relative;width:${SZ - 4}px;height:${WY - 4}px;border:2px solid #ffd400;overflow:hidden"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k.img}">
        <div style="position:absolute;left:${((k.x + 1) / 2) * (SZ - 4) - 9}px;top:${((1 - k.y) / 2) * (WY - 4) - 9}px;width:14px;height:14px;border:2px solid #ff2a2a;border-radius:50%"></div></div></div>`).join("")}</div></body>`);
    const f = path.join(WYJ, `${faza}_${STAN}.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 74, fullPage: true }); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); await ark.close();
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --cienie: cienie słońca i jupiterów (scena wzorcowa 26.12, Lech – Cracovia). STAN=przed|po — sufiks plików. Ujęcia TV z piłką
// postawioną w trybie narz.samaPilka (noc: przed tunelem; dzień: prawa połowa, przed ławkami) i szeroki plan (narz.kamera) dzień i noc;
// potem czas klatki CPU (narz.pomiar: logika + wysłanie poleceń) i rAF na profilach „slaby” i „iphone17promax”, 12 s przy dt = 1/60.
if (process.argv.includes("--cienie")) {
  const STAN = process.env.STAN ?? "po", D = "&data=2026-12-26&staly=1";
  const SZEROKI = { poz: [0, 44, 104], cel: [0, 0, -6], fov: 46 }, NISKI = { poz: [0, 22, 58], cel: [0, 0, 2], fov: 62 }; // NISKI: jak zrzuty sesji 7 (pas przed trybuną S i tunel w dole kadru)
  const ujecia = { 0: [["dzien_prawa_polowa", [34, 8]], ["dzien_przed_lawkami", [9, 31]], ["dzien_szeroki", [0, 0], SZEROKI], ["dzien_niski_jak_s7", [0, 0], NISKI]], 1: [["noc_przed_tunelem", [0, 31]], ["noc_szeroki", [0, 0], SZEROKI], ["noc_niski_jak_s7", [0, 0], NISKI]] };
  for (const noc of process.env.TYLKO_CZASY ? [] : (process.env.PORY ?? "0,1").split(",").map(Number)) {
    const { p, c } = await strona(`tempo=1&profil=iphone17promax&noc=${noc}${D}`, UA17, noc ? { width: 640, height: 293 } : { width: 960, height: 440 }); // noc: mniejsze okno (SwiftShader + 4 mapy jupiterów)
    await p.waitForTimeout(5000);
    for (const [nazwa, [x, z], kam] of ujecia[noc].filter(([n]) => !process.env.UJECIA || process.env.UJECIA.split(",").includes(n))) {
      await p.evaluate(({ x, z, kam }) => { window.__klatka = 0; const r = window.__rdzen; r.narz.samaPilka = true; r.narz.kamera = kam ?? null; r.o.przy = null;
        const b = r.o.pilka; b.p = [x, 0.11, z]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.ziemia = true; r.narz.t = 0; window.__klatka = 0.5; }, { x, z, kam }); // duży krok: SwiftShader na szczeblu 4K (noc: 4 mapy jupiterów) ≈ 0,2–3 klatki/s
      await p.waitForFunction(() => window.__rdzen.narz.t >= 4, null, { timeout: 900000, polling: 100 }); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(600);
      const f = path.join(WYJ, `cien_${STAN}_${nazwa}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 80, timeout: 600000 }); console.log("zrzut", f, (fs.statSync(f).size / 1024).toFixed(0) + " kB");
    }
    await c.close();
  }
  const UA_AND = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
  const czasy = []; if (process.env.CZASY === "0") { await b.close(); srv.close(); process.exit(0); }
  // CZ="slaby:0,slaby:1,iphone:1" — własna lista przebiegów (profil:noc, powtórzenia dozwolone); domyślnie slaby i 4K, dzień i noc
  const PR = { slaby: [UA_AND, { width: 800, height: 360 }, 4], iphone17promax: [UA17, { width: 956, height: 440 }, 1], iphone: [UA17, { width: 956, height: 440 }, 1] };
  const lista = (process.env.CZ ?? "slaby:0,slaby:1,iphone17promax:0,iphone17promax:1").split(",").map((x) => { const [pr, n] = x.split(":"); return [pr, ...PR[pr], +n]; });
  for (const [profil, ua, vp, dl, noc] of lista) {
    const { p, c } = await strona(`tempo=1&profil=${profil}&noc=${noc}${D}`, ua, vp); const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: dl });
    await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(12000);
    const kl = await p.evaluate(() => new Promise((ok) => { const t = []; let o = performance.now(); const f = (x) => { t.push(x - o); o = x; if (t.length < 70) requestAnimationFrame(f); else ok(t.slice(5)); }; requestAnimationFrame(f); }));
    kl.sort((a, b) => a - b); const w = await p.evaluate(() => ({ ...window.__rdzen.narz.pomiar }));
    czasy.push({ stan: STAN, profil, noc, szczebel: w.szczebel, msCPU: +(w.msLogiki + w.msRysowania).toFixed(2), msRysowania: +w.msRysowania.toFixed(2), wywolania: w.wywolania, trojkaty: w.trojkaty, rafMed: +kl[kl.length >> 1].toFixed(1), rafP95: +kl[Math.floor(kl.length * 0.95)].toFixed(1) });
    await c.close();
  }
  console.table(czasy); fs.writeFileSync(path.join(WYJ, `cien_${STAN}_czasy.json`), JSON.stringify(czasy, null, 1));
  await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --maszty: noc, cienie postaci od jupiterów — ten sam kadr (TV z piłką na środku, niski jak S7) na profilu PROFIL (iphone = „wysoka”,
// iphone17promax = „4K”); WARIANT — sufiks pliku. PRZELACZ=1: na 4K zrzut, zmiana szczebla 4K → wysoka → 4K (narz.ustawSzczebel) i zrzut
// po każdej zmianie — ślady po starych mapach cieni widać jako różnicę między pierwszym a ostatnim zrzutem 4K.
if (process.argv.includes("--maszty")) {
  const PROFIL = process.env.PROFIL ?? "iphone", WAR = process.env.WARIANT ?? PROFIL;
  const NISKI = { poz: [0, 22, 58], cel: [0, 0, 2], fov: 62 };
  const { p, c } = await strona(`tempo=1&profil=${PROFIL}&noc=1&data=2026-12-26&staly=1`, UA17, { width: 640, height: 293 });
  await p.waitForTimeout(5000);
  const ujecie = async (nazwa, kam) => {
    await p.evaluate(({ kam }) => { window.__klatka = 0; const r = window.__rdzen; r.narz.samaPilka = true; r.narz.kamera = kam ?? null; r.o.przy = null;
      const b = r.o.pilka; b.p = [0, 0.11, 0]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.ziemia = true; r.narz.t = 0; window.__klatka = 0.5; }, { kam });
    await p.waitForFunction(() => window.__rdzen.narz.t >= 4, null, { timeout: 900000, polling: 200 }); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(800);
    const f = path.join(WYJ, `maszty_${WAR}_${nazwa}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 82, timeout: 600000 });
    console.log("zrzut", f, JSON.stringify(await p.evaluate(() => ({ szczebel: window.__rdzen.narz.pomiar?.szczebel, maszty: window.__rdzen.narz.masztyCienia })))); };
  if (process.env.PRZELACZ) {
    for (const [i, sz] of [[0, null], [1, 3], [2, 4]]) { if (sz !== null) await p.evaluate((sz) => window.__rdzen.narz.ustawSzczebel(sz), sz); await ujecie(`przelacz${i}_${sz === 3 ? "wysoka" : "4K"}`, NISKI); }
  } else { await ujecie("tv", null); await ujecie("niski", NISKI); }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --siatka: fizyka siatki bramki — klatki mocnego (30 m/s) i lekkiego (9 m/s) strzału z bliska (arkusz obok siebie)
if (process.argv.includes("--siatka")) {
  const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17, { width: 800, height: 367 });
  await p.waitForTimeout(5000);
  console.log("  siatek-tkanin:", await p.evaluate(() => window.__rdzen.narz.siatki));
  const XB = 52.5, czasy = [0.18, 0.3, 0.55, 1.4];
  const rzedy = [];
  for (const [v, nazwa, tv] of [[30, "mocny 30 m/s", false], [9, "lekki 9 m/s", false], [30, "TV: mocny 30 m/s", true], [9, "TV: lekki 9 m/s", true]]) {
    await p.evaluate(({ XB, v, tv }) => { window.__klatka = 0; const r = window.__rdzen; r.narz.samaPilka = true; r.narz.kamera = tv ? null : { poz: [XB + 2.3, 1.7, 7.8], cel: [XB + 2.3, 1.0, 0], fov: 44 };
      for (const ci of r.o.ciala.values()) if (Math.abs(ci.p[0]) > 40) { ci.p[0] = Math.sign(ci.p[0]) * 30; ci.cel = [ci.p[0], ci.p[1]]; } // pusta bramka (tylko ujęcie)
      const b = r.o.pilka; b.p = [XB - 4.5, 1.05, 0.7]; b.v = [v, v > 20 ? 0.9 : 2.2, -0.15]; b.w = [0, 0, 0]; b.ziemia = false; b.wBramce = 0; r.narz.t = 0; }, { XB, v, tv });
    // rozbieg: czas do linii bramkowej, potem klatki w stałych odstępach od wejścia piłki w siatkę
    const kl = [];
    for (const tc of czasy) {
      const tdo = 4.5 / v + tc;
      await p.evaluate(() => { window.__klatka = 1 / 60; });
      await p.waitForFunction((tdo) => window.__rdzen.narz.t >= tdo, tdo, { timeout: 120000, polling: 50 });
      await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300);
      kl.push([(await p.screenshot({ type: "jpeg", quality: 70 })).toString("base64"), `${nazwa} · ${tc.toFixed(2)} s po wejściu`]);
    }
    rzedy.push(kl);
  }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 1600, height: 800 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,1fr);gap:2px">${rzedy.flat().map(([k, o]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;top:2px;color:#fff;font:13px sans-serif;background:#0009;padding:1px 5px">${o}</span></div>`).join("")}</body>`);
  { const f = path.join(WYJ, `${ETAP}_siatka_mocny_i_lekki.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 72, fullPage: true }); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// --w: tylko odpowiedniki ujęć W1/W2 (FILMY_ANALIZA §8) w proporcjach nagrań 2,18:1 (1600×734) — do porównania obok siebie
// --kalibracja [--noc]: pomiar murawy W1 dla listy ustawień obrazu KAL="ekspozycja,nasycenie[,jupitery];…" (narz.obraz) —
// zrzuty do scratchpadu, metryki: python3 -I scripts/mecz3d/kontrast_murawy.py (jasność, nasycenie, pasy)
if (process.argv.includes("--kalibracja")) {
  const NOC = process.argv.includes("--noc"), wyj = process.env.KAL_WYJ || H;
  const { p, c } = await strona("tempo=1&profil=" + (process.env.KAL_PROFIL || "iphone17promax") + (NOC ? "&noc=1" : "") + (process.env.KAL_HASH || ""), UA17, { width: 800, height: 367 });
  await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0.0; });
  for (const u of (process.env.KAL || "1.6,0.85").split(";")) {
    const [e, n, j, wn, tr, tg, tb, bj, ms, ml, ot, mh] = u.split(",").map(Number); // mh — przesunięcie odcienia albeda murawy (stopnie) // ot — mnożnik światła nieba (hemi) // tr,tg,tb — mnożnik barw korekty; bj — barwa jupiterów (0xRRGGBB); ms, ml — nasycenie i jasność albeda murawy (względem pierwotnego)
    if (Number.isFinite(ms)) await p.evaluate(([ms, ml, mh]) => { const r = window.__rdzen; let sc = r.siatki[0]?.mesh; while (sc?.parent) sc = sc.parent;
      sc.traverse((x) => { const U = x.material?.userData?.murawa; if (!U?.uKol) return; const k = U.uKol.value; k.__baza ??= k.clone(); const hsl = {}; k.__baza.getHSL(hsl); k.setHSL((hsl.h + (Number.isFinite(mh) ? mh / 360 : 0) + 1) % 1, Math.min(1, hsl.s * ms), hsl.l * (Number.isFinite(ml) ? ml : 1)); }); }, [ms, ml, mh]);
    const w = await p.evaluate((k) => window.__rdzen.narz.obraz(k), { ekspozycja: e, nasycenie: n, ...(Number.isFinite(j) ? { jupitery: j } : {}), ...(Number.isFinite(wn) ? { winieta: wn } : {}), ...(Number.isFinite(tb) ? { ton: [tr, tg, tb] } : {}), ...(Number.isFinite(bj) ? { barwaJupiterow: bj } : {}), ...(Number.isFinite(ot) ? { otoczenie: ot } : {}) });
    await p.waitForTimeout(1500); const f = path.join(wyj, `kal_${NOC ? "noc" : "dzien"}_${u.replace(/,/g, "_")}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 85 });
    console.log("KAL", u, JSON.stringify(w), f);
  }
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
if (process.argv.includes("--w")) {
  // ujęcia porównawcze bez kibiców (tłum — sesja 5, trybuny — sesja 7; nie pokazujemy tymczasowego tłumu)
  const NOC = process.argv.includes("--noc"), sfx = NOC ? "_noc" : "";
  // noc: z kibicami (misa stadionu nocą — Gra B N4); dzień: bez tłumu (tłum — sesja 5)
  const { p, c } = await strona("tempo=1&profil=iphone17promax" + (NOC ? "&noc=1" : "") + (process.argv.includes("--ai-rdzen") ? "&ai6=0" : ""), UA17, { width: 800, height: 367 });
  await p.waitForTimeout(8000); await zapisz(p, "W1_gra_srodek_boiska" + sfx);
  await p.evaluate(() => { window.__klatka = 0.25; });
  // W2: chwila strzału w prawdziwym ataku, kamera główna
  await czekaj(p, "!!(r.o.lot && r.o.lot.strzal) && Math.abs(r.o.pilka.p[0]) > 34 && r.rezyser.teraz.rodzaj === 'tv'", 600000); await p.evaluate(() => { window.__klatka = 0.0; }); await p.waitForTimeout(1200); await zapisz(p, "W2_akcja_pod_polem_karnym" + sfx);
  console.log("  W2: zawodników w kadrze:", await p.evaluate(() => { const r = window.__rdzen; let n = 0; for (const c of r.o.ciala.values()) { const v = { x: c.p[0], z: c.p[1] }; const cam = r.kamera; const V = new cam.position.constructor(v.x * (r.o.__f ?? 1), 1, v.z); V.project(cam); if (Math.abs(V.x) < 1 && Math.abs(V.y) < 1) n++; } return n; }));
  await c.close(); await b.close(); srv.close(); if (bledy.length) console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); process.exit(0);
}
// 1) iPhone 17 Pro Max POZIOMO (956×440 pt): kamera główna Gry B + HUD, pod polem karnym, napis, sekwencja, gałka, przycisk
{ const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17); await p.waitForTimeout(8000); await zapisz(p, "01_poziomo_kamera_glowna"); await wKadrze(p, "poziomo");
  await p.evaluate(() => { window.__klatka = 0.3; });
  await czekaj(p, "Math.abs(r.o.pilka.p[0]) > 34 && r.rezyser.teraz.rodzaj === 'tv'"); await p.evaluate(() => { window.__klatka = 0.05; }); await p.waitForTimeout(3000); await zapisz(p, "02_poziomo_pod_polem_karnym");
  await p.evaluate(() => { window.__klatka = 0.3; });
  await czekaj(p, "!!document.querySelector('[data-testid=napis-meczu]')"); await p.evaluate(() => { window.__klatka = 0.02; }); await zapisz(p, "03_poziomo_napis");
  await p.evaluate(() => { window.__klatka = 0.05; });
  const kl = []; for (let i = 0; i < 6; i++) { kl.push([(await p.screenshot({ type: "jpeg", quality: 55 })).toString("base64"), await p.evaluate(() => window.__rdzen.o.t)]); await p.waitForTimeout(1500); }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 956, height: 700 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr;gap:2px">${kl.map(([k, tg]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;top:2px;color:#fff;font:11px sans-serif;background:#0008;padding:1px 4px">czas gry ${tg.toFixed(2)} s</span></div>`).join("")}</body>`);
  { const f = path.join(WYJ, `${ETAP}_04_sekwencja_klatek.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 60, fullPage: true }); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); }
  // zestawy przycisków: atak i obrona (poziomo)
  await p.evaluate(() => { window.__klatka = 0.2; });
  await czekaj(p, "!!document.querySelector('[data-testid=przyciski-atak]')"); await p.evaluate(() => { window.__klatka = 0.0; }); await p.waitForTimeout(600); await zapisz(p, "10_poziomo_przyciski_atak");
  await p.evaluate(() => { window.__klatka = 0.2; });
  await czekaj(p, "!!document.querySelector('[data-testid=przyciski-obrona]')"); await p.evaluate(() => { window.__klatka = 0.0; }); await p.waitForTimeout(600); await zapisz(p, "11_poziomo_przyciski_obrona");
  await p.evaluate(() => { window.__klatka = 0.02; });
  await p.mouse.move(150, 330); await p.mouse.down(); await p.mouse.move(185, 315, { steps: 3 }); await p.mouse.move(214, 300, { steps: 3 });
  await p.waitForTimeout(1500); await zapisz(p, "05_poziomo_galka_sprint"); await p.mouse.up();
  await p.mouse.move(956 - 33 - 26 - 45, 440 - 12 - 34 - 45); await p.mouse.down(); await p.waitForTimeout(2500); await zapisz(p, "06_poziomo_przycisk_sila"); await p.mouse.up();
  await c.close(); }
// 2) iPhone 17 Pro Max PIONOWO → układ poziomy obrócony o 90° (podpowiedź „Obróć telefon” przy pierwszym meczu)
{ const { p, c } = await strona("tempo=1&profil=iphone17promax&widzowie=0", UA17, { width: 440, height: 956 }); await p.waitForTimeout(2500); await zapisz(p, "07_pion_obrocony_podpowiedz"); await wKadrze(p, "pion obrócony");
  await p.waitForTimeout(6000);
  // gałka w obróconym układzie: lewy dół układu = lewa-górna część ekranu w pionie → przeciągnięcie w „prawo” układu = w dół ekranu
  await p.evaluate(() => { window.__klatka = 0.2; });
  await czekaj(p, "!!document.querySelector('[data-testid=przyciski-obrona]')"); await p.evaluate(() => { window.__klatka = 0.0; }); await p.waitForTimeout(600); await zapisz(p, "12_pion_obrocony_przyciski_obrona");
  await p.evaluate(() => { window.__klatka = 0.02; });
  await p.mouse.move(440 - 330, 150); await p.mouse.down(); await p.mouse.move(440 - 315, 185, { steps: 3 }); await p.mouse.move(440 - 300, 214, { steps: 3 });
  await p.waitForTimeout(1500); await zapisz(p, "08_pion_obrocony_galka"); await p.mouse.up();
  await c.close(); }
// 3) noc, słaby telefon (regulator jakości, licznik klatek)
{ const { p, c } = await strona("tempo=1&fps=1&profil=slaby&noc=1&minuta=30&widzowie=0", "Mozilla/5.0 (Linux; Android 11; SM-A105F) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36", { width: 800, height: 360 }); await p.waitForTimeout(9000); await zapisz(p, "09_noc_slaby_telefon"); await wKadrze(p, "słaby telefon poziomo");
  console.log("licznik:", await p.evaluate(() => document.querySelector("[data-dz-fps]")?.textContent ?? "")); await c.close(); }
await b.close(); srv.close();
if (bledy.length) { console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); }
