#!/usr/bin/env node
// 2.1.27 (sesja 3, prośba gracza G44): zrzuty wyjścia z tunelu na PLAŻY wg rangi rozgrywek — prawdziwa arena (harness sesji 3
// scripts/futsalPlaza3d/harnessHali.tsx, #hala=plaza) + Chromium (Playwright, SwiftShader). localStorage dz_przedmecz=1, stop-klatka
// window.__przedmecz.stop = t (wzór: ../zrob.mjs). Rangi: pełny (finał — #faza=final), krótszy (Ekstraklasa — #liga=pEkstra), brama
// (niższy szczebel — #poziom=3); dzień 15:00 i wieczór 20:30. JPG 1280 × 590, jakość 72 (≤ 400 KB).
//   node scripts/regresja/zrzuty_sesja3/plaza_tunel/zrob.mjs [--tylko pelny_dzien,brama_wieczor]
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../../../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const TYLKO = arg("--tylko", "");
const H = path.join(process.env.TMPDIR || os.tmpdir(), "plaza-tunel-harness"); fs.mkdirSync(H, { recursive: true });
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
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const b = await playwright().chromium.launch({ headless: true, args: ARGUMENTY_GL });
const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const RANGI = [["pelny", "faza=final"], ["krotszy", "liga=pEkstra"], ["brama", "poziom=3"]], PORY = [["dzien", "godz=15:00"], ["wieczor", "noc=1&godz=20:30"]];
const CHWILE = { tunel: 0.55, wyjscie: 0.6, szpaler: 0.45 };
for (const [r, hr] of RANGI) for (const [pora, hp] of PORY) {
  const nazwa = `${r}_${pora}`; if (TYLKO && !TYLKO.split(",").includes(nazwa)) continue;
  const c = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1.34, userAgent: ua, hasTouch: true }); const p = await c.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_przedmecz", "1"); });
  await p.goto(URL0 + "#hala=plaza&profil=iphone17promax&" + hr + "&" + hp);
  await p.waitForFunction(() => !!window.__przedmecz, null, { timeout: 300000 });
  const info = await p.evaluate(() => ({ T: window.__przedmecz.T, uj: window.__przedmecz.ujecia, k: window.__przedmecz.kolejnosc }));
  console.log(nazwa, "T =", info.T.toFixed(1), "ujęcia:", info.uj.map((u) => `${u.rodzaj} ${u.od.toFixed(1)}–${u.do.toFixed(1)}`).join(", "), "| kolumna:", info.k.join(" "));
  for (const [rodz, f] of Object.entries(CHWILE)) {
    const u = info.uj.find((x) => x.rodzaj === rodz); if (!u) { console.log(`  ${rodz}: brak ujęcia (brama — bez korytarza)`); continue; }
    const t = u.od + (u.do - u.od) * f;
    await p.evaluate((t) => { window.__przedmecz.stop = t; }, t); await p.waitForTimeout(3000);
    const plik = path.join(TU, `${nazwa}_${rodz}.jpg`); await p.screenshot({ path: plik, type: "jpeg", quality: 72, timeout: 240000 });
    console.log(`  ${rodz} (t = ${t.toFixed(1)} s, ujęcie: ${await p.evaluate(() => window.__przedmecz.uj)}): ${path.relative(GRA, plik)} — ${(fs.statSync(plik).size / 1024).toFixed(0)} KB`);
  }
  if (bledy.length) console.log("  BŁĘDY:", bledy.slice(0, 5));
  await c.close();
}
await b.close(); srv.close();
