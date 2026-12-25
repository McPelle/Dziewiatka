#!/usr/bin/env node
// Zrzuty sekwencji przedmeczowej nowej sceny 3D (sesja 3, 2.1.25): tunel, wyjście, szpaler — dzień, noc, hala.
// Harness sesji 4 (scripts/mecz3d/harness.tsx: prawdziwy MeczGrany3D na świecie gry, Lech Poznań u siebie w 1. kolejce Ekstraklasy;
// #hala=futsal — ścieżka hali na obiekcie testowym) + Chromium (Playwright, SwiftShader — scripts/studio-meczu/urzadzenia.mjs).
// localStorage dz_przedmecz=1 włącza przedmecz w narzędziach i uchwyt window.__przedmecz (plan, ujęcia, stop-klatka `stop`).
// Okno iPhone Pro Max poziomo (956 × 440 pt) przy DPR 1,34 → JPG ≈ 1280 × 590, jakość 72 (≤ 400 KB).
//   node scripts/regresja/zrzuty_sesja3/zrob.mjs [--wyj katalog] [--tylko dzien,noc,hala] [--dodatkowe]  (--dodatkowe: też przejście, składy, losowanie)
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import * as esbuild from "esbuild";
import { playwright, ARGUMENTY_GL } from "../../studio-meczu/urzadzenia.mjs";
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WYJ = path.resolve(arg("--wyj", TU)); fs.mkdirSync(WYJ, { recursive: true });
const TYLKO = arg("--tylko", "dzien,noc,hala").split(","), DODATKOWE = process.argv.includes("--dodatkowe");
const H = path.join(process.env.TMPDIR || os.tmpdir(), "przedmecz-harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(GRA, "scripts/mecz3d/harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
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
// warianty: dzień 15:00 w słońcu, noc 20:30 przy reflektorach (mecz wzorcowy sceny), hala futsalu (obiekt testowy harnessu)
const SCENY = [["dzien", "pogoda=slonce&godz=15:00&profil=iphone17promax"], ["noc", "noc=1&godz=20:30&profil=iphone17promax"], ["hala", "hala=futsal&profil=iphone17promax"]].filter(([n]) => TYLKO.includes(n));
// chwila w ujęciu (ułamek jego czasu): tunel — kolumny w korytarzu, wyjście — kapitanowie na płycie, szpaler — w połowie przejazdu
const CHWILE = { tunel: 0.55, wyjscie: 0.6, szpaler: 0.45, ...(DODATKOWE ? { przejscie: 0.7, sklad: 0.5, losowanie: 0.62 } : {}) };
for (const [nazwa, hash] of SCENY) {
  const c = await b.newContext({ viewport: { width: 956, height: 440 }, deviceScaleFactor: 1.34, userAgent: ua, hasTouch: true }); const p = await c.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300))); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem("dz_renderer", "webgl"); localStorage.setItem("dz_przedmecz", "1"); });
  await p.goto(URL0 + "#" + hash);
  await p.waitForFunction(() => !!window.__przedmecz, null, { timeout: 300000 });
  const info = await p.evaluate(() => ({ T: window.__przedmecz.T, uj: window.__przedmecz.ujecia, k: window.__przedmecz.kolejnosc, mecz: window.__mecz?.m ? [window.__mecz.s.kluby[window.__mecz.m.dom.klubId]?.nazwa, window.__mecz.s.kluby[window.__mecz.m.gosc.klubId]?.nazwa] : null }));
  console.log(nazwa, info.mecz?.join(" – ") ?? "hala (obiekt testowy)", "T =", info.T.toFixed(1), "ujęcia:", info.uj.map((u) => `${u.rodzaj} ${u.od.toFixed(1)}–${u.do.toFixed(1)}`).join(", "));
  for (const [rodz, f] of Object.entries(CHWILE)) {
    const u = info.uj.find((x) => x.rodzaj === rodz); if (!u) { console.log(`  ${rodz}: brak ujęcia (plaża bez tunelu / mecz bez losowania)`); continue; }
    const t = u.od + (u.do - u.od) * f;
    await p.evaluate((t) => { window.__przedmecz.stop = t; }, t); await p.waitForTimeout(3000);
    const plik = path.join(WYJ, `${nazwa}_${rodz}.jpg`); await p.screenshot({ path: plik, type: "jpeg", quality: 72, timeout: 240000 });
    console.log(`  ${rodz} (t = ${t.toFixed(1)} s, ujęcie: ${await p.evaluate(() => window.__przedmecz.uj)}): ${plik} — ${(fs.statSync(plik).size / 1024).toFixed(0)} KB`);
  }
  if (bledy.length) console.log("  BŁĘDY:", bledy.slice(0, 5));
  await c.close();
}
await b.close(); srv.close();
