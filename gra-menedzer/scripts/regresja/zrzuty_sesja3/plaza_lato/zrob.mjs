#!/usr/bin/env node
// 2.1.27 (sesja 3, zgłoszenia gracza G56 i G58): kadry plaży „lato” — sędziowie boso (szpaler, wyjście, kamera TV, z bliska) i ubiór
// osób na arenie z temperatury terminu plaży (trybuna z bliska). Prawdziwa arena: harness sesji 3 scripts/futsalPlaza3d/harnessHali.tsx
// (#hala=plaza) + Chromium (Playwright, SwiftShader); przedmecz — localStorage dz_przedmecz=1 i stop-klatka window.__przedmecz.stop
// (wzór: ../plaza_tunel/zrob.mjs). JPG 1280 × 590, jakość 70 (≤ 300 KB).
//   node scripts/regresja/zrzuty_sesja3/plaza_lato/zrob.mjs [--gra <katalog gra-menedzer>] [--przyrostek przed|po] [--tylko szpaler,tv,...]
// --gra: inne drzewo gry (np. wersja sprzed poprawki w osobnym drzewie roboczym) — zrzuty i tak trafiają do tego katalogu.
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import * as esbuild from "esbuild";
const TU = path.dirname(new URL(import.meta.url).pathname);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const GRA = path.resolve(arg("--gra", path.resolve(TU, "../../../.."))), PRZ = arg("--przyrostek", "po"), TYLKO = arg("--tylko", "");
const { playwright, ARGUMENTY_GL } = await import(path.join(GRA, "scripts/studio-meczu/urzadzenia.mjs"));
const H = path.join(process.env.TMPDIR || os.tmpdir(), `plaza-lato-harness-${PRZ}`); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(GRA, "scripts/futsalPlaza3d/harnessHali.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: true, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d") && !fs.existsSync(H + "/3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const b = await playwright().chromium.launch({ headless: true, args: ARGUMENTY_GL });
const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const chce = (n) => !TYLKO || TYLKO.split(",").includes(n);
const zapisz = async (p, nazwa) => { const plik = path.join(TU, `${nazwa}_${PRZ}.jpg`); await p.screenshot({ path: plik, type: "jpeg", quality: 70, timeout: 240000 }); console.log(`  ${path.basename(plik)} — ${(fs.statSync(plik).size / 1024).toFixed(0)} KB`); };
async function strona(hash, przedmecz) {
  const c = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1.34, userAgent: ua, hasTouch: true }); const p = await c.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 300)); });
  await p.addInitScript((pm) => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_przedmecz", pm ? "1" : "0"); }, przedmecz);
  await p.goto(URL0 + "#hala=plaza&profil=iphone17promax&liga=pEkstra&" + hash);
  await p.waitForFunction((pm) => pm ? !!window.__przedmecz : !!window.__rdzen, przedmecz, { timeout: 300000 });
  return { p, c, bledy };
}
// (1) przedmecz: szpaler i wyjście — dzień 15:00 i wieczór 20:30
for (const [pora, hp] of [["dzien", "godz=15:00"], ["wieczor", "noc=1&godz=20:30"]]) {
  if (!chce(`szpaler_${pora}`)) continue;
  const { p, c, bledy } = await strona(hp, true);
  const uj = await p.evaluate(() => window.__przedmecz.ujecia);
  for (const [rodz, f, n] of [["wyjscie", 0.6], ["szpaler", 0.45], ["sklad", 0.05, "sklad_poczatek"], ["sklad", 0.95, "sklad_koniec"]]) { const u = uj.find((x) => x.rodzaj === rodz); if (!u) continue;
    await p.evaluate((t) => { window.__przedmecz.stop = t; }, u.od + (u.do - u.od) * f); await p.waitForTimeout(3000); await zapisz(p, `${n ?? rodz}_${pora}`); } // 2.1.27: ujęcie składów (kamera przed trybuną)
  if (bledy.length) console.log("  BŁĘDY:", bledy.slice(0, 5)); await c.close();
}
// (2) mecz: kamera TV, sędzia z bliska (nogi), trybuna z bliska (kibice) — dzień 15:00
if (chce("mecz")) {
  const { p, c, bledy } = await strona("godz=15:00&tempo=1", false);
  await p.evaluate(() => { window.__klatka = 0.25; }); await p.waitForTimeout(8000); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(800);
  await zapisz(p, "tv");
  const ust = async (k) => { await p.evaluate((k) => { window.__rdzen.narz.kamera = k; window.__klatka = 1 / 240; }, k); await p.waitForTimeout(1200); await p.evaluate(() => { window.__klatka = 0; }); await p.waitForTimeout(600); };
  const sd = await p.evaluate(() => { const r = window.__rdzen; const f = r.o.__f ?? 1; return [...r.o.sedziowie.values()].map((x) => ({ id: x.id, x: x.p[0] * f, z: x.p[1] * f, h: x.h ?? [1, 0] })); });
  for (const [i, q] of sd.slice(0, 2).entries()) { await ust({ poz: [q.x + q.h[0] * 2.6, 0.9, q.z + q.h[1] * 2.6], cel: [q.x, 0.6, q.z], fov: 50 }); await zapisz(p, `sedzia${i + 1}_blisko`); }
  const S = await p.evaluate(() => window.__mecz.ob.szer ?? 27);
  await ust({ poz: [-4, 1.7, -S / 2 + 1], cel: [-6, 3.2, -S / 2 - 8], fov: 55 }); await zapisz(p, "trybuna_blisko");
  await ust({ poz: [8, 1.7, -S / 2 + 1], cel: [12, 3.6, -S / 2 - 8], fov: 55 }); await zapisz(p, "trybuna_blisko2");
  if (bledy.length) console.log("  BŁĘDY:", bledy.slice(0, 5)); await c.close();
}
await b.close(); srv.close();
