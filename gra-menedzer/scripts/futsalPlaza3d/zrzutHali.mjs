#!/usr/bin/env node
// Zrzuty meczu hali i plaży w nowej scenie 3D (sesja 3, na wzór scripts/mecz3d/zrzuty.mjs sesji 4): harnessHali.tsx + Chromium.
//   node scripts/futsalPlaza3d/zrzutHali.mjs [--wyj scripts/regresja/zrzuty_sesja3/mecz3d]
// Każdy zrzut: 1600×1600 JPG (okno 800×800 przy DPR 2), plus sekwencja klatek jako jeden arkusz JPG (< 1 MB).
import { pomiarTelefonu, spisRysowania } from "../mecz3d/spisRysowania.mjs"; import fs from "node:fs"; import path from "node:path"; import http from "node:http";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WYJ = path.resolve(GRA, arg("--wyj", "scripts/regresja/zrzuty_sesja3/mecz3d"));
fs.mkdirSync(WYJ, { recursive: true });
const H = path.join(process.env.TMPDIR || "/tmp", "hala3d-harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harnessHali.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: !process.env.PROFIL, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
{ const B = GRA + "/node_modules/three/examples/jsm/libs/basis"; if (fs.existsSync(B)) { fs.mkdirSync(H + "/3d/basis", { recursive: true }); for (const f of ["basis_transcoder.js", "basis_transcoder.wasm"]) fs.cpSync(path.join(B, f), path.join(H, "3d/basis", f)); } } // jak build-strona.mjs: bez transkodera tekstury szły nieskompresowane i pomiar nie odpowiadał grze
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf", ".wasm": "application/wasm" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); if (f !== p && p !== H + "/" && process.env.PAM_4K) console.log("  brak pliku:", p.slice(H.length)); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright();
const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const bledy = [];
async function strona(hash, ua, vp = { width: 956, height: 440 }) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, userAgent: ua, hasTouch: true });
  const p = await c.newPage(); p.on("pageerror", (e) => { bledy.push(String(e).slice(0, 200)); if (process.env.GLOSNO) console.log("  [stos]", (e.stack ?? "").slice(0, 900)); }); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
  await p.addInitScript((fps) => { window.__kontrolaSkory = true; localStorage.setItem("dz_fps", fps ? "1" : "0"); localStorage.setItem("dz_renderer", "webgl"); }, hash.includes("fps=1"));
  p.on("console", (m) => { if (process.env.GLOSNO) console.log("  [konsola]", m.type(), m.text().slice(0, 300)); });
  await p.goto(URL0 + "#" + hash);
  try { await p.waitForFunction(() => !!window.__rdzen, null, { timeout: Number(process.env.START_MS || 150000) }); }
  catch (e) { await p.screenshot({ path: path.join(H, "blad.png") }); console.log("BŁĘDY:", bledy); throw e; }
  return { p, c };
}
const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
// --obsluga [--tylko futsal|plaza]: stewardzi, fotoreporterzy i operator przy boisku — każdy z bliska i widok z góry
if (process.argv.includes("--obsluga")) { const d = arg("--tylko", "futsal"); const { p } = await strona(`hala=${d}&tempo=1&zapelnienie=90&profil=iphone17promax`, ua, { width: 640, height: 400 }); await p.waitForTimeout(9000);
  const l = await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const o = s.getObjectByName("obsługaHali"); return o ? o.children.filter((c) => c.userData.obsluga).map((c) => [c.userData.obsluga, +c.position.x.toFixed(1), +c.position.z.toFixed(1), c.rotation.y]) : []; }); console.log("obsługa:", JSON.stringify(l.map((x) => x.slice(0, 3))));
  const kadr = async (n, poz, cel, fov) => { await p.evaluate((k) => { window.__rdzen.narz.kamera = k; }, { poz, cel, fov }); await p.waitForTimeout(1800); await p.screenshot({ path: path.join(WYJ, `obsluga_${d}_${n}.jpg`), type: "jpeg", quality: 86 }); };
  for (const [i, q] of l.entries()) await kadr(`${i}_${q[0]}`, [q[1] - Math.sign(q[1]) * 3.4, 1.8, q[2] - Math.sign(q[2]) * 1.6], [q[1], 0.95, q[2]], 40); await kadr("gora", [0, 9, -13], [14, 0, 3], 60); console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 4)) : "bez błędów"); await b.close(); srv.close(); process.exit(0); }
// --pamiec [--tylko futsal|plaza] (KS5): sterta JS i grafika MB — przed meczem, na starcie, w połowie, po wyjściu (po gc) i drugi mecz z rzędu. PAM_S = sekundy meczu (domyślnie 60), PAM_PROFIL
if (process.argv.includes("--pamiec")) { const d = arg("--tylko", "futsal"), S = Number(process.env.PAM_S ?? 60); const { pamiecGrafiki } = await import("../mecz3d/pamiecGrafiki.mjs");
  const c = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 3 /* iPhone Pro Max gracza */, userAgent: ua, hasTouch: true }), p = await c.newPage(); p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200))); await p.addInitScript(pamiecGrafiki); await p.addInitScript((ult) => { localStorage.setItem("dz_renderer", "webgl"); if (ult) { localStorage.setItem("dz_profil", "ultra"); localStorage.setItem("dz_lekka", "0"); } }, (process.env.PAM_4K ?? (process.env.PAM_PROFIL ? "0" : "1")) === "1"); // domyślnie ustawienie gracza „4K”; PAM_SZCZEBEL: stała jakość (wolny komputer inaczej sam obniża rozdzielczość i zaniża pomiar)
  await p.goto(URL0 + `#hala=${d}&pamiec=1${process.env.POKAZ === "1" ? "&przed=1" : ""}&szczebel=${process.env.PAM_SZCZEBEL ?? (process.env.PAM_PROFIL === "slaby" ? 1 : 4)}&tempo=1&zapelnienie=0.9&profil=${process.env.PAM_PROFIL ?? "iphone17promax"}`); await p.waitForFunction(() => !!window.__mecz3d, null, { timeout: 150000 }); const cdp = await c.newCDPSession(p); await cdp.send("HeapProfiler.enable"); const wyn = [];
  const mierz = async (n) => { for (let i = 0; i < 3; i++) { await cdp.send("HeapProfiler.collectGarbage"); await p.waitForTimeout(400); } const h = await cdp.send("Runtime.getHeapUsage"), g = await p.evaluate(() => { const q = window.__pamGpu(); return { tekstury: q.tekstury, bufory: q.bufory, obraz: q.obraz, razem: q.razem, plotno: q.plotno, najwieksze: q.najwieksze }; }), naj = g.najwieksze, r = { n, js: +(h.usedSize / 1048576).toFixed(0), poza: +((h.backingStorageSize ?? 0) / 1048576).toFixed(0), ...g, najwieksze: undefined }; wyn.push(r); console.log(JSON.stringify(r)); if (/w trakcie/.test(n)) console.log("  największe:", (naj ?? []).join(" | ")); };
  await p.waitForTimeout(3000); await mierz("przed meczem");
  if (process.env.POKAZ === "1") { // SW5: pokaz spadochroniarza w przedmeczu plaży (w hali nic się nie pojawia): POKAZ=1 … --pamiec --tylko plaza
    await p.evaluate(() => { localStorage.setItem("dz_przedmecz", "1"); window.__przedmecz = undefined; window.__klatka = 1 / 15; window.__pokazPlazy = { poz: [6, 2.2, -1], cel: [0, 7, 12] }; window.__mecz3d(true); }); await p.waitForFunction(() => !!window.__przedmecz, null, { timeout: 240000 });
    for (const [i, [pr, poz, cel]] of [[17, [8, 2, 4], [0, 9, -12]], [6.6, [6, 2, -2], [0, 2.4, -10.5]], [5, [6, 2, -2], [0, 1, -10.5]], [9, [6, 2, -2], [0, 1, -10.5]]].entries()) { await p.evaluate((q) => { window.__pokazPlazy = q; }, { przewin: pr, poz, cel }); await p.waitForTimeout(6000); const f = path.join(WYJ, `pokaz_${d}_${i}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 88 }); console.log("zrzut", f, JSON.stringify(await p.evaluate(() => window.__pokazPlazy.stan))); } await c.close(); process.exit(0); }
  const PRZED = process.env.PAM_PRZEDMECZ === "1"; if (PRZED) await p.evaluate(() => localStorage.setItem("dz_przedmecz", "1")); // PAM_PRZEDMECZ=1: wyjście w czasie wyprowadzenia drużyn, zanim ruszy mecz
  for (let k = 1; PRZED && k <= Number(process.env.PAM_MECZE ?? 2); k++) { await p.evaluate(() => { window.__przedmecz = undefined; window.__klatka = 1 / 30; window.__mecz3d(true); }); await p.waitForFunction(() => !!window.__przedmecz, null, { timeout: 240000 }); await p.waitForTimeout(4000); await mierz(`przedmecz ${k}: w trakcie`); await p.evaluate(() => window.__mecz3d(false)); await p.waitForTimeout(6000); await p.evaluate(() => { window.__przedmecz = undefined; }); await mierz(`przedmecz ${k}: po wyjściu`); }
  for (let k = 1; !PRZED && k <= Number(process.env.PAM_MECZE ?? 2); k++) { await p.evaluate(() => { window.__klatka = 0.2; window.__mecz3d(true); }); await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 240000 }); await p.waitForTimeout(8000); await mierz(`mecz ${k}: start`); await p.waitForTimeout(S * 1000); await mierz(`mecz ${k}: w trakcie`); if (process.env.PAM_KADR) for (const [i, [poz, cel, fov]] of JSON.parse(process.env.PAM_KADR).entries()) { await p.evaluate((q) => { window.__rdzen.narz.kamera = q; }, { poz, cel, fov }); await p.waitForTimeout(4000); await p.screenshot({ path: `${process.env.PAM_KADR_DO}_${d}_${i}.jpg`, type: "jpeg", quality: 88, timeout: 120000 }); } /* zbliżenia w 4K: PAM_KADR=[[poz,cel,fov],…], PAM_KADR_DO=przedrostek pliku */ if (process.env.PAM_KTO) console.log("płótna:", JSON.stringify(await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const m = new Map(); s.traverse((o) => { for (const t of [].concat(o.material ?? [])) for (const [k, v] of [...Object.entries(t), ...Object.entries(t.uniforms ?? {}).map(([a, b]) => [a, b?.value]), ...Object.values(t.userData ?? {}).flatMap((q) => (q && typeof q === "object" ? Object.entries(q).map(([a, b]) => [a, b?.value ?? b]) : []))]) if (v?.isTexture && (v.image?.width ?? 0) * (v.image?.height ?? 0) > 3e6) m.set(v.uuid, [v.image.width, v.image.height, v.image.constructor?.name, v.isCompressedTexture ? "skompr." : "pełna", k, o.name, o.parent?.name, t.name]); }); return [...m.values()]; }))); /* PAM_KTO=1: czyje są największe obrazy */ await p.evaluate(() => window.__mecz3d(false)); await p.waitForTimeout(6000); await mierz(`mecz ${k}: po wyjściu`); }
  const po = wyn.filter((w) => /wyjściu/.test(w.n)); for (const w of po) console.log(`${w.n}: JS ${w.js - wyn[0].js >= 0 ? "+" : ""}${w.js - wyn[0].js} MB, dane poza stertą ${w.poza - wyn[0].poza} MB, grafika ${w.razem - wyn[0].razem} MB ponad stan sprzed meczu`);
  if (process.env.PAM_ZRZUT) { const f = fs.createWriteStream(process.env.PAM_ZRZUT); cdp.on("HeapProfiler.addHeapSnapshotChunk", (q) => f.write(q.chunk)); await cdp.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false }); await new Promise((ok) => f.end(ok)); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0); }
// --frekwencja [--tylko futsal|plaza] (2.2.0): kamera TV przy komplecie, połowie i 5% (FR_PROC, FR_PROFILE)
if (process.argv.includes("--frekwencja")) { const d = arg("--tylko", "futsal");
  for (const prof of (process.env.FR_PROFILE ?? "slaby,iphone17promax").split(",")) for (const pr of (process.env.FR_PROC ?? "100,50,5").split(",").map(Number)) { const { p, c } = await strona(`hala=${d}&tempo=1&profil=${prof}&zapelnienie=${pr / 100}${process.env.NAZWY ? "&nazwy=" + encodeURIComponent(process.env.NAZWY) + "&mecz=" + (process.env.MECZ ?? 1) : ""}`, ua, { width: 960, height: 540 }); await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" });
    if (process.env.FR_STR) await p.evaluate((q) => { window.__FRSTR = q; }, +process.env.FR_STR); /* −1: trybuna po drugiej stronie */
    await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let zs = 0; s.traverse((o) => { if (o.isInstancedMesh && o.name === "kibiceFP") { const e = o.matrixWorld.elements, c = o.boundingSphere.center; zs += (e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]) * o.count; } }); const k = (Math.sign(zs) || 1) * (window.__FRSTR ?? 1); window.__rdzen.narz.kamera = { poz: [0, 6, -k * 9], cel: [-k * 6, -1.5, k * 12], fov: 66 }; window.__klatka = 1 / 120; }); /* znad parkietu na główną trybunę */ await p.waitForTimeout(2500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300); const f = path.join(WYJ, `frekwencja_${d}_${prof}_${pr}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 86 });
    console.log("zrzut", path.basename(f), JSON.stringify(await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let n = 0; s.traverse((o) => { if (o.isInstancedMesh && o.name === "kibiceFP") n += o.count; }); return { narysowani: n, pojemnosc: window.__mecz.ob.pojemnosc, trojkaty: window.__rdzen.narz.pomiar?.trojkaty }; }))); await c.close(); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)).slice(0, 800) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0); }
/** EM1: dopuszczalna liczba punktów skóry ponad 4 mm nad szortami i kurtką w jednej pozie */ const SKORA_PROG = 0;
// --kibice [--tylko futsal|plaza] (2.2.0): trybuna z bliska i sektor z daleka; liczby rysowania sceny
if (process.argv.includes("--kibice")) {
  const d = arg("--tylko", "futsal"); const { p, c } = await strona(`hala=${d}&tempo=1&profil=iphone17promax${process.env.SZCZ ? "&szczebel=" + process.env.SZCZ : ""}`, ua, { width: 640, height: 400 }); await p.evaluate(() => { window.__klatka = 0; });
  await p.addStyleTag({ content: "body *{visibility:hidden!important} canvas{visibility:visible!important}" }); // bez przycisków
  const m = await p.evaluate(() => { const r = window.__rdzen; let s = [...r.narz.postacie.values()][0].g; while (s.parent) s = s.parent; let im; s.traverse((o) => { if (o.name === "kibiceFP" && o.isInstancedMesh && (!im || o.count > im.count)) im = o; }); if (!im) return null; im.updateWorldMatrix(true, false); const e = im.matrixWorld.elements, w = [], a = im.instanceMatrix.array;
    for (let i = 0; i < im.count; i++) { const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14]; w.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]); }
    w.sort((x, y) => (Math.abs(x[0]) * 0.3 + x[1] * 2 + Math.abs(x[2])) - (Math.abs(y[0]) * 0.3 + y[1] * 2 + Math.abs(y[2]))); return { p: w[0], n: im.count, trojkaty: im.count * im.geometry.index.count / 3 }; });
  // zawodnik na tle trybuny (zgłoszenie: czarny kadr) — po 0,3 s, 1,5 s i 4 s od ustawienia kamery oraz plan TV
  if (process.argv.includes("--tlo")) { const con = []; p.on("console", (x) => con.push(x.text().slice(0, 300)));
    const z = await p.evaluate((q) => { const l = [...window.__rdzen.narz.postacie.values()].map((x) => x.g.position); l.sort((a, b) => Math.hypot(a.x - q[0], a.z - q[2]) - Math.hypot(b.x - q[0], b.z - q[2])); return [l[0].x, l[0].y, l[0].z]; }, m.p); const dx = m.p[0] - z[0], dz = m.p[2] - z[2], L = Math.hypot(dx, dz);
    for (const [n, k] of [["blisko", { poz: [z[0] - (dx / L) * 2.6, 1.5, z[2] - (dz / L) * 2.6], cel: [z[0], 1.1, z[2]], fov: 40 }], ["tv", { poz: [z[0] - (dx / L) * 16, 7, z[2] - (dz / L) * 16], cel: [z[0], 1, z[2]], fov: 34 }]]) { await p.evaluate((q) => { window.__rdzen.narz.kamera = q; window.__klatka = 1 / 240; window.__t0 = performance.now(); }, k);
      for (const t of n === "blisko" ? [300, 1500, 4000] : [3000]) { while (await p.evaluate((q) => performance.now() - window.__t0 < q, t)) await p.waitForTimeout(100); const f = path.join(WYJ, `kibice_${d}_tlo_${n}_${t}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 85 }); console.log(n, t, await p.evaluate(() => { const q = window.__rdzen.narz.pomiar ?? {}, g = window.__rdzen.narz.gl ?? document.querySelector("canvas").getContext("webgl2"); return JSON.stringify({ minelo: Math.round(performance.now() - window.__t0), troj: q.trojkaty, wyw: q.wywolania, ms: Math.round(q.msRysowania ?? 0), szcz: q.szczebel, zgubiony: g?.isContextLost?.(), blad: g?.getError?.() }); })); } }
    console.log("konsola:", con.slice(-6).join("\n")); }
  console.log(d, "kibice:", JSON.stringify(m)); if (process.env.KB_REAK) await p.evaluate((z) => { setInterval(() => window.__reakcjaHali?.(z, false, 1, 60, 1.8), 5); }, process.env.KB_REAK); if (m) for (const [n, odl, wys, fov] of [["blisko", 3, 1.1, 40], ["sektor", 14, 4, 34]]) { const [x, y, z] = m.p, l = Math.hypot(x, z) || 1, kx = Math.abs(z) > Math.abs(x) * 0.6 ? 0 : -x / l, kz = kx ? 0 : -Math.sign(z);
    await p.evaluate((k) => { window.__rdzen.narz.kamera = k; window.__klatka = 1 / 240; }, { poz: [x + kx * odl, y + wys, z + kz * odl], cel: [x, y + (odl > 5 ? 1.5 : 0.5), z], fov }); await p.waitForTimeout(1200); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300);
    if (process.env.OP_POMIAR) console.log("POMIAR", n, JSON.stringify(await p.evaluate(pomiarTelefonu))); if (process.argv.includes("--spis")) { const q = await p.evaluate(spisRysowania, 4000); console.log("SPIS", n, JSON.stringify(q.suma) + "\n  " + q.l.join("\n  ")); }
    console.log("na co idą trójkąty:", await p.evaluate(() => { let s = [...window.__rdzen.narz.postacie.values()][0].g; while (s.parent) s = s.parent; const w = {}; const wejdz = (o, nad) => { if (!o.visible) return; const nz = nad || (o.name && o !== s ? o.name.replace(/[\d:].*$/, "") : ""); if (o.isMesh) { const g = o.geometry, il = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1), k = nz || o.userData.czesc || o.material?.name || "?"; w[k] = (w[k] ?? 0) + il * (o.castShadow ? 2 : 1); } for (const c of o.children) wejdz(c, nz); }; wejdz(s, ""); return Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v / 1000)}k`).join(", "); }));
    const f = path.join(WYJ, `kibice_${d}_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 85 }); console.log("zrzut", f, JSON.stringify(await p.evaluate(() => window.__rdzen.narz.pomiar ?? null)).slice(0, 200)); } { const kz = await p.evaluate(() => { const q = window.__kibiceZBliska?.(); return q ? { wariantow: q.wariantow, zepsute: q.zepsute, tr: q.trojkaty?.slice(0, 2), skora: q.skoraNaWierzchu, blad: q.blad ?? (q.bezListy?.length ? "brak list trójkątów: " + q.bezListy.join(", ") : null) } : null; }); console.log("kibice z bliska:", JSON.stringify(kz)); if (!kz?.wariantow || kz.blad) bledy.push("kibice z bliska: " + JSON.stringify(kz)); { const zl = (kz?.skora ?? []).filter((x) => x.slice(1).some((q) => q > SKORA_PROG)); console.log("skóra przez ubranie (osoba: siedzi/stoi/śpiewa/ręce w górze/klaszcze/zawód):", (kz?.skora ?? []).map((x) => x[0] + ":" + x.slice(1).join("/")).join(" ")); if (!kz?.skora?.length || zl.length) bledy.push(`skóra przebija ubranie u ${zl.length} osób: ${JSON.stringify(zl).slice(0, 160)}`); } }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 5)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --opaski [--tylko futsal|plaza] (2.2.0): kapitanowie obu drużyn — lewe ramię (opaska), prawy rękaw (znak ligi), plecy i widok z kamery TV
if (process.argv.includes("--opaski")) {
  for (const d of ["futsal", "plaza"].filter((x) => arg("--tylko", x) === x)) {
    const { p, c } = await strona(`hala=${d}&tempo=1&profil=iphone17promax`, ua, { width: 640, height: 480 });
    await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(6000); await p.evaluate(() => { window.__klatka = 0; });
    const kap = await p.evaluate(() => { const out = []; for (const [id, x] of window.__rdzen.narz.postacie) { let jest = false; x.g.traverse((o) => { if (o.name === "opaskaKapitana2115") jest = true; }); if (jest) out.push(id); } return out; });
    console.log(d, "kapitanowie z opaską:", kap.length);
    for (const [i, id] of kap.entries()) for (const [n, bok, odl, fov] of [["lewe", 1, 1.5, 34], ["prawy", -1, 1.5, 34], ["tyl", 0, 2, 46], ["tv", 1, 9, 24]]) {
      await p.evaluate(({ id, bok, odl, fov }) => { const r = window.__rdzen, x = r.o.ciala.get(id), h = x.h ?? [1, 0]; const g = r.narz.postacie.get(id).g; g.updateMatrixWorld(true); const w = g.position; const l = Math.hypot(h[0], h[1]) || 1, a = [h[0] / l, h[1] / l]; // lewa strona = obrót kierunku o 90°
        const k = bok ? [a[1] * bok, -a[0] * bok] : [-a[0], -a[1]]; const s = Math.sign(g.scale.x) || 1; void s;
        r.narz.kamera = { poz: [w.x + k[0] * odl, odl > 5 ? 3.2 : 1.45, w.z + k[1] * odl], cel: [w.x, odl > 5 ? 0.95 : 1.28, w.z], fov }; }, { id, bok, odl, fov });
      await p.evaluate(() => { window.__klatka = 1 / 240; }); await p.waitForTimeout(700); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(300);
      const f = path.join(WYJ, `opaska_${d}_${i}_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 85 }); console.log("zrzut", f);
    }
    await c.close();
  }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --zblizenia: strój z bliska (Przepis 4) — 2 zawodników z każdej drużyny, bramkarz, sędzia; przód i plecy (numer), stopy w kadrze
if (process.argv.includes("--zblizenia")) {
  for (const d of ["futsal", "plaza"].filter((x) => arg("--tylko", x) === x)) {
    const { p, c } = await strona(`hala=${d}&tempo=1&profil=iphone17promax`, ua, { width: 640, height: 640 });
    await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(9000); await p.evaluate(() => { window.__klatka = 0; const c = [...document.querySelectorAll("canvas")].sort((x, y) => y.width * y.height - x.width * x.height)[0]; document.head.insertAdjacentHTML("beforeend", "<style>body *{visibility:hidden!important} .kadr3d{visibility:visible!important}</style>"); c.classList.add("kadr3d"); }); // sam obraz 3D, bez przycisków
    const cele = await p.evaluate(() => { const r = window.__rdzen, out = []; const pole = [0, 1].map((sd) => [...r.o.ciala.values()].filter((x) => x.sd === sd && !x.bramkarz).slice(0, 2).map((x) => x.id));
      out.push(...pole[0].map((id) => ["zaw", id]), ...pole[1].map((id) => ["zaw", id])); const br = [...r.o.ciala.values()].find((x) => x.bramkarz); if (br) out.push(["br", br.id]);
      const sd = r.o.sedziowie ? [...r.o.sedziowie.keys()][0] : undefined; if (sd) out.push(["sedzia", sd]); return out; });
    let n = 0;
    for (const [typ, id] of cele) for (const strona_ of ["przod", "tyl", "stopy"]) {
      const ok = await p.evaluate(({ typ, id, strona_ }) => { const r = window.__rdzen; const ci = typ === "sedzia" ? r.o.sedziowie.get(id) : r.o.ciala.get(id); if (!ci) return false; const f = r.o.__f ?? 1;
        const h = ci.h ?? [1, 0], k = strona_ === "tyl" ? -1 : 1, x = ci.p[0] * f, z = ci.p[1] * f;
        r.narz.kamera = { poz: [x + h[0] * 2.4 * k, 1.05, z + h[1] * 2.4 * k], cel: [x, 0.85, z], fov: 46 }; if (strona_ === "stopy") r.narz.kamera = { poz: [x + h[0] * 0.9 - h[1] * 0.5, 0.42, z + h[1] * 0.9 + h[0] * 0.5], cel: [x, 0.16, z], fov: 42 }; /* G54: stopy z bliska */ return true; }, { typ, id, strona_ });
      if (!ok) continue;
      await p.evaluate(() => { window.__klatka = 1 / 240; }); await p.waitForTimeout(900); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500);
      const f = path.join(WYJ, `zbl_${d}_${String(n++).padStart(2, "0")}_${typ}_${strona_}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 80 }); console.log("zrzut", path.relative(GRA, f));
    }
    await c.close();
  }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --plansze (2.1.27): plansza składów z portretami przed meczem i statystyki po meczu (futsal) + kadry (herb w kole, trybuny)
if (process.argv.includes("--plansze")) {
  const dop = process.env.HASH_DOP ?? "";
  for (const [pl, czek] of [["sklady", 6000], ["koniec", 9000]]) {
    const { p, c } = await strona(`hala=futsal&tempo=1&plansze=${pl}${dop}`, ua);
    await p.evaluate(() => { window.__klatka = 0.02; }); await p.waitForTimeout(czek);
    const f = path.join(WYJ, `plansza_${pl}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 78 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
    await c.close();
  }
  { const { p, c } = await strona(`hala=futsal&tempo=1${dop}`, ua); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(1500);
    for (const [n, poz, cel, fov] of [["kolo", [0, 9, 13], [0, 0, 0], 40], ["tv", [0, 7, 16.5], [0, 0, 0], 30], ["trybuna", [0, 9, -24], [0, 0, 4], 58]]) {
      await p.evaluate(({ poz, cel, fov }) => { window.__rdzen.narz.kamera = { poz, cel, fov }; }, { poz, cel, fov });
      await p.evaluate(() => { window.__klatka = 1 / 240; }); await p.waitForTimeout(1500); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(500);
      const f = path.join(WYJ, `kadr_${n}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 78 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); }
    await c.close(); }
  console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --przewrotka (2.1.27): kamera z boku podąża za strzelcem pierwszego gola z przewrotki (mecz --para, domyślnie 2. para 1. kolejki plaży:
// gol z przewrotki w 1. minucie) — klatki od zamachu przez lądowanie na plecach do wstawania, z rozpryskiem piasku spod stopy
if (process.argv.includes("--przewrotka")) {
  const pref = arg("--prefiks", "po"), para = arg("--para", "2");
  const { p, c } = await strona(`hala=plaza&tempo=1&profil=iphone17promax&nagrania=1&para=${para}`, ua);
  const tech = process.env.TECH ? JSON.parse(process.env.TECH) : await p.evaluate(() => window.__tech); console.log("techniki goli:", JSON.stringify(tech));
  const [min0, r0] = Object.entries(tech).find(([, r]) => Object.values(r).includes("przewrotka")); const kto = Object.keys(r0).find((k) => r0[k] === "przewrotka"); console.log("strzelec", kto, "minuta", min0);
  { await p.evaluate(() => { window.__klatka = 1 / 60; }); await p.waitForTimeout(6000); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(600);
    const f = path.join(WYJ, `${pref}_cienie_tv.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f)); } // szeroki kadr TV: cienie słońca
  const klatki = []; let tS = -1, ix = await p.evaluate(() => window.__zd.length); await p.evaluate(() => { window.__klatka = 1 / 60; });
  for (let n = 0; n < 2400; n++) {
    const st = await p.evaluate((id) => { const r = window.__rdzen, ci = r.o.ciala.get(id); if (!ci) return null; const f = r.o.__f ?? 1, x = ci.p[0] * f, z = ci.p[1] * f;
      r.narz.kamera = { poz: [x + 2.2, 1.25, z + 4.6], cel: [x, 0.85, z], fov: 52 }; return { t: r.o.t, x, z }; }, kto);
    const nowe = await p.evaluate((i) => window.__zd.slice(i), ix); ix += nowe.length;
    for (const z of nowe) if (z.typ === "kopniecie" && z.rodzaj === "strzal" && z.kto === kto && tS < 0) { tS = st?.t ?? 0; console.log("strzał przewrotką t =", tS.toFixed(2), "piłka", z.x.toFixed(1), z.z.toFixed(1), "strzelec", st?.x.toFixed(1), st?.z.toFixed(1)); }
    if (tS < 0 && n % 4) continue; // przed strzałem rzadko (czekanie), od strzału każda klatka
    if (!st) continue;
    if (tS >= 0 || st.t > 0) klatki.push({ t: st.t, b: await p.screenshot({ type: "jpeg", quality: 70 }) }); if (klatki.length > 12 && tS < 0) klatki.shift();
    if (tS >= 0 && (st.t > tS + 2.6 || klatki.filter((k) => k.t >= tS).length > 45)) break; // po golu czas rdzenia stoi (powtórka)
  }
  const wyb = tS < 0 ? klatki.slice(-6) : [...new Set([-0.4, -0.2, 0, 0.2, 0.4, 0.7, 1.0, 1.4, 1.8, 2.2, 2.6].map((d) => klatki.reduce((a, k) => (Math.abs(k.t - tS - d) < Math.abs(a.t - tS - d) ? k : a))))];
  let nr = 0; for (const k of wyb) { const f = path.join(WYJ, `${pref}_przewrotka_${String(nr++).padStart(2, "0")}_t${tS >= 0 ? (k.t - tS).toFixed(2) : k.t.toFixed(1)}.jpg`); fs.writeFileSync(f, k.b); }
  console.log("klatek", nr, tS < 0 ? "(strzału nie było)" : "");
  await c.close(); console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --parada (2.1.27): kamera podąża za bramkarzem przy pierwszej obronie meczu (z minut silnika) — parada i leżenie na piasku
if (process.argv.includes("--parada")) {
  const pref = arg("--prefiks", "po"), para = arg("--para", "2");
  const { p, c } = await strona(`hala=plaza&tempo=1&profil=iphone17promax&nagrania=1&para=${para}`, ua);
  const ob = await p.evaluate(() => window.__obrona); console.log("obrona:", JSON.stringify(ob)); const kto = ob.kto;
  const klatki = []; let tS = -1, ix = await p.evaluate(() => window.__zd.length), minA = 0;
  await p.evaluate(() => { window.__klatka = 0.25; });
  for (let n = 0; n < 4000; n++) {
    const nowe = await p.evaluate((i) => window.__zd.slice(i), ix); ix += nowe.length;
    for (const z of nowe) { if (z.typ === "minuta") minA = z.min; if (z.typ === "odcinek" && z.zd === "obrona" && tS < 0 && z.kto === kto) tS = await p.evaluate(() => window.__rdzen.o.t); }
    if (minA < ob.min) { await p.waitForTimeout(200); continue; }
    const st = await p.evaluate((id) => { const r = window.__rdzen, ci = r.o.ciala.get(id); window.__klatka = 1 / 60; if (!ci) return null; const f = r.o.__f ?? 1, x = ci.p[0] * f, z = ci.p[1] * f;
      r.narz.kamera = { poz: [x - Math.sign(x) * 3.5, 1.4, z + 4.5], cel: [x, 0.6, z], fov: 52 }; return { t: r.o.t }; }, kto);
    if (!st) continue; if (tS < 0 && n % 3) continue;
    klatki.push({ t: st.t, b: await p.screenshot({ type: "jpeg", quality: 70 }) }); if (klatki.length > 8 && tS < 0) klatki.shift();
    if (tS >= 0 && (st.t > tS + 2.6 || klatki.filter((k) => k.t >= tS).length > 40)) break;
  }
  const wyb = tS < 0 ? klatki.slice(-4) : [...new Set([-0.3, 0, 0.3, 0.6, 1.0, 1.4, 1.8, 2.2, 2.6].map((d) => klatki.reduce((a, k) => (Math.abs(k.t - tS - d) < Math.abs(a.t - tS - d) ? k : a))))];
  let nr = 0; for (const k of wyb) fs.writeFileSync(path.join(WYJ, `${pref}_parada_${String(nr++).padStart(2, "0")}_t${tS >= 0 ? (k.t - tS).toFixed(2) : k.t.toFixed(1)}.jpg`), k.b);
  console.log("klatek", nr, tS < 0 ? "(obrony nie było)" : "");
  await c.close(); console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
// --nagrania (2.1.27, porównanie z nagraniami transmisji MŚ w piłce plażowej): plaża na profilu iPhone 17 Pro Max, kadry po zdarzeniach
// szyny 3D — gol z przewrotki (klatki od kontaktu do lądowania na plecach), strzał (rozprysk piasku), parada (bramkarz na piasku),
// gol (powtórka, trybuny), szeroki kadr TV (cienie słońca). --prefiks przed|po, STARE=1 — pora dnia jak przed podłączeniem terminu.
if (process.argv.includes("--nagrania")) {
  const pref = arg("--prefiks", "po"); const kadr = (n) => path.join(WYJ, `${pref}_${n}.jpg`);
  const { p, c } = await strona(`hala=plaza&tempo=1&profil=iphone17promax&nagrania=1${process.env.STARE ? "&stare=1" : ""}`, ua);
  const zrzut = async (n) => { await p.waitForTimeout(500); const f = kadr(n); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); };
  const doCzasu = async (dt) => { const t0 = await p.evaluate(() => window.__rdzen.o.t); await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 60; });
    await p.waitForFunction((t) => window.__rdzen.o.t >= t, t0 + dt, { timeout: 60000 }).catch(() => console.log("  (czas sceny stoi — powtórka?)")); await p.evaluate(() => { window.__klatka = 0; }); };
  const kamera = (x, z, o = {}) => p.evaluate(({ x, z, o }) => { window.__rdzen.narz.kamera = o.tv ? null : { poz: [x + (o.dx ?? 0), o.h ?? 1.3, z + (o.dz ?? 5.5)], cel: [x, o.hc ?? 0.7, z], fov: o.fov ?? 50 }; }, { x, z, o });
  const tech = process.env.TECH ? JSON.parse(process.env.TECH) : await p.evaluate(() => window.__tech); console.log("techniki goli:", JSON.stringify(tech));
  console.log("pora:", await p.evaluate(() => window.__rdzen.narz.pora));
  console.log("cienie:", JSON.stringify(await p.evaluate(() => { const r = window.__rdzen; let k = r.siatki?.[0]?.mesh; while (k?.parent) k = k.parent; if (!k) return null;
    const o = { slonca: [], piasek: [], rzucaPostaci: 0, siatekPostaci: 0, cien: r.narz.pomiar?.szczebel };
    k.traverse((x) => { if (x.isDirectionalLight) o.slonca.push({ cien: x.castShadow, i: +x.intensity.toFixed(2), poz: x.position.toArray().map((v) => Math.round(v)), si: x.shadow?.intensity, mapa: x.shadow?.mapSize?.x });
      if (x.isMesh && /piasek/i.test(x.name)) o.piasek.push(x.name + ":" + x.receiveShadow); if (x.isSkinnedMesh) { o.siatekPostaci++; if (x.castShadow) o.rzucaPostaci++; } }); return o; })));
  await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 60; }); await p.waitForTimeout(7000); await p.evaluate(() => { window.__klatka = 0; }); await zrzut("cienie_tv");
  const zrob = { przewrotka: true, strzal: true, obrona: true, gol: true }; let ix = 0, minA = 0; const t0w = Date.now();
  const minPrz = Math.min(...Object.entries(tech ?? {}).filter(([, r]) => Object.values(r).includes("przewrotka")).map(([k]) => +k), 99);
  const tempo = () => (zrob.przewrotka && minA < minPrz - 1 ? 0.25 : 0.05); // do minuty gola z przewrotki szybko, potem wolniej (zdarzenia w kadrze)
  await p.evaluate((k) => { window.__klatka = k; window.__pauza = (z) => (z.typ === "kopniecie" && z.rodzaj === "strzal") || (z.typ === "odcinek" && z.zd === "obrona") || z.typ === "gol"; }, tempo());
  ix = await p.evaluate(() => window.__zd.length); minA = (await p.evaluate(() => window.__zd.filter((z) => z.typ === "minuta").pop()?.min)) ?? 0; // tylko zdarzenia od teraz
  while (Object.values(zrob).some(Boolean) && Date.now() - t0w < 600000) {
    await p.waitForTimeout(120);
    const nowe = await p.evaluate((i) => window.__zd.slice(i), ix); const baza = ix; ix += nowe.length;
    for (const [iz, z] of nowe.entries()) { const dalej = () => { ix = baza + iz + 1; };
      if (z.typ === "minuta") minA = z.min;
      if (process.env.GLOSNO_ZD && (z.typ === "kopniecie" && z.rodzaj === "strzal" || z.typ === "odcinek" || z.typ === "gol" || z.typ === "minuta")) console.log("  zd", minA, z.typ, z.rodzaj ?? z.zd ?? "", z.kto ?? "");
      if (z.typ === "kopniecie" && z.rodzaj === "strzal") {
        const przew = zrob.przewrotka && [minA - 1, minA].some((mm) => tech?.[mm]?.[z.kto] === "przewrotka");
        if (!przew && !zrob.strzal) continue;
        const ci = await p.evaluate((id) => { const r = window.__rdzen, c = r.o.ciala.get(id); return { c: c ? [c.p[0], c.p[1]] : null, b: [...r.o.pilka.p], kam: r.kamera.position.toArray() }; }, z.kto);
        console.log("strzał:", z.kto, z.x?.toFixed?.(1), z.z?.toFixed?.(1), JSON.stringify(ci));
        await p.evaluate(() => { window.__klatka = 0; }); await kamera(z.x, z.z, { dz: 5, dx: 1.5 });
        if (przew) { zrob.przewrotka = false; await zrzut("przewrotka_0_kontakt"); await doCzasu(0.5); await zrzut("przewrotka_1"); await doCzasu(0.6); await zrzut("przewrotka_2_plecy"); await doCzasu(0.9); await zrzut("przewrotka_3_wstaje"); }
        else { zrob.strzal = false; await doCzasu(0.12); await zrzut("strzal_rozprysk_0"); console.log("rozprysk:", JSON.stringify(await p.evaluate(() => { const r = window.__rdzen; let k = r.siatki?.[0]?.mesh; while (k?.parent) k = k.parent; let o = null;
          k?.traverse((x) => { if (x.name === "rozpryskPiasku") { const a = x.geometry.attributes.position.array; let n = 0; for (let i = 1; i < a.length; i += 3) if (a[i] > -500) n++; o = { wid: x.visible, ziaren: n, ost: Math.round(performance.now() - (x.userData.ostRender ?? 0)) }; } }); return o; }))); await doCzasu(0.25); await zrzut("strzal_rozprysk_1"); }
        await kamera(0, 0, { tv: true }); await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
      if (z.typ === "odcinek" && z.zd === "obrona" && zrob.obrona) {
        zrob.obrona = false; await p.evaluate(() => { window.__klatka = 0; });
        await kamera(z.x, z.z, { dz: 6, dx: -Math.sign(z.x || 1) * 3, h: 1.6 });
        await doCzasu(0.35); await zrzut("parada_0"); await doCzasu(0.9); await zrzut("parada_1_na_piasku"); await doCzasu(0.9); await zrzut("parada_2");
        await kamera(0, 0, { tv: true }); await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
      if (z.typ === "gol" && zrob.gol && !zrob.strzal) {
        zrob.gol = false; await p.evaluate(() => { window.__klatka = 0; }); const graj = async (ms) => { await p.evaluate(() => { if (window.__pauza) { window.__pauzaZ = window.__pauza; window.__pauza = null; } window.__klatka = 1 / 30; }); await p.waitForTimeout(ms); await p.evaluate(() => { window.__klatka = 0; }); };
        for (let n = 0; n < 40 && !(await p.evaluate(() => window.__rdzen.narz.powtorka ?? false)); n++) await graj(400);
        await graj(1500); await zrzut("gol_powtorka_0"); await graj(3000); await zrzut("gol_powtorka_1"); await graj(9000); await zrzut("gol_po_powtorce");
        await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); dalej(); break;
      }
    }
    await p.evaluate((k) => { window.__pauza = window.__pauzaZ ?? window.__pauza; window.__klatka = k; }, tempo()); // wznowienie po pauzie w klatce zdarzenia
  }
  console.log("niezrobione:", Object.entries(zrob).filter(([, v]) => v).map(([k]) => k).join(", ") || "—");
  await c.close(); console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony"); await b.close(); srv.close(); process.exit(0);
}
for (const d of ["futsal", "plaza"]) {
  const { p, c } = await strona(`hala=${d}&tempo=1`, ua);
  await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(Number(process.env.CZEKAJ_MS || 20000));
  const f = path.join(WYJ, `mecz3d_${d}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 78 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
  await c.close();
}
console.log(bledy.length ? "BŁĘDY: " + JSON.stringify(bledy.slice(0, 8)) : "bez błędów strony");
await b.close(); srv.close();
