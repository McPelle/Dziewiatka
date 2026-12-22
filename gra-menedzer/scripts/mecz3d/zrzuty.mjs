#!/usr/bin/env node
// Zrzuty etapów nowego meczu 3D (sesja 4): harness.tsx (esbuild) + Chromium (Playwright, SwiftShader).
//   node scripts/mecz3d/zrzuty.mjs [--etap B] [--wyj scripts/regresja/zrzuty_sesja4]
// Każdy zrzut: 1600×1600 JPG (okno 800×800 przy DPR 2), plus sekwencja klatek jako jeden arkusz JPG (< 1 MB).
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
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
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: true, jsx: "automatic", charset: "utf8", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0;background:#0b1622;overflow:hidden"><div id="root" style="position:absolute;inset:0"></div><script src="harness.js"></script></body></html>');
if (fs.existsSync(GRA + "/public3d")) fs.cpSync(GRA + "/public3d", H + "/3d", { recursive: true });
const typy = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, r) => { const p = path.join(H, decodeURIComponent(q.url.split("?")[0].split("#")[0])); const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(H, "index.html"); r.writeHead(200, { "content-type": typy[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const URL0 = `http://127.0.0.1:${srv.address().port}/index.html`;
const pw = playwright();
const b = await pw.chromium.launch({ headless: true, args: ARGUMENTY_GL });
const bledy = [];
async function strona(hash, ua) {
  const c = await b.newContext({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 2, userAgent: ua, hasTouch: true });
  const p = await c.newPage(); p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200))); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text().slice(0, 200)); });
  await p.addInitScript((fps) => { localStorage.setItem("dz_fps", fps ? "1" : "0"); localStorage.setItem("dz_renderer", "webgl"); }, hash.includes("fps=1"));
  p.on("console", (m) => { if (process.env.GLOSNO) console.log("  [konsola]", m.type(), m.text().slice(0, 300)); });
  await p.goto(URL0 + "#" + hash);
  try { await p.waitForFunction(() => !!window.__rdzen, null, { timeout: 150000 }); }
  catch (e) { await p.screenshot({ path: path.join(H, "blad.png") }); console.log("BŁĘDY:", bledy); throw e; }
  return { p, c };
}
const zapisz = async (p, nazwa) => { const f = path.join(WYJ, `${ETAP}_${nazwa}.jpg`); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); console.log("zrzut", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB"); };
/** czeka aż warunek na rdzeniu (string JS z `r` = __rdzen) będzie prawdziwy */
const czekaj = (p, war, ms = 240000) => p.waitForFunction(new Function("return (function(r){ return " + war + "; })(window.__rdzen)"), null, { timeout: ms, polling: 100 }).catch(() => console.log("  (nie doczekano:", war, ")"));
const ua17 = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
// 1) kamera TV w grze + HUD (dzień)
{ const { p, c } = await strona("tempo=1&klatka=0.05&profil=iphone17promax", ua17); await p.waitForTimeout(8000); await zapisz(p, "01_kamera_tv_hud");
  await p.evaluate(() => { window.__klatka = 0.3; });
  await czekaj(p, "r.rezyser.teraz.rodzaj === 'bramka'"); await p.evaluate(() => { window.__klatka = 0.05; }); await p.waitForTimeout(2500); await zapisz(p, "02_ujecie_zza_bramki");
  await p.evaluate(() => { window.__klatka = 0.3; });
  await czekaj(p, "!!document.querySelector('[data-testid=napis-meczu]')"); await p.evaluate(() => { window.__klatka = 0.02; }); await zapisz(p, "03_napis_pod_tabelka");
  await p.evaluate(() => { window.__klatka = 0.05; });
  // sekwencja klatek (arkusz 4×2) — płynność kamery TV
  const kl = []; await p.evaluate(() => { window.__rdzen.o; }); for (let i = 0; i < 8; i++) { kl.push([(await p.screenshot({ type: "jpeg", quality: 55, clip: { x: 0, y: 150, width: 800, height: 450 } })).toString("base64"), await p.evaluate(() => window.__rdzen.o.t)]); await p.waitForTimeout(1500); }
  const ark = await c.newPage(); await ark.setViewportSize({ width: 800, height: 900 });
  await ark.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:1fr 1fr;gap:2px">${kl.map(([k, tg]) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${k}"><span style="position:absolute;left:4px;top:2px;color:#fff;font:12px sans-serif;background:#0008;padding:1px 4px">czas gry ${tg.toFixed(2)} s</span></div>`).join("")}</body>`);
  const f = path.join(WYJ, `${ETAP}_04_sekwencja_klatek.jpg`); await ark.screenshot({ path: f, type: "jpeg", quality: 60, fullPage: true }); console.log("arkusz", path.relative(GRA, f), (fs.statSync(f).size / 1024).toFixed(0) + " kB");
  // gałka w strefie sprintu (wychylenie > 85%) + przytrzymany główny przycisk (pierścień siły)
  await p.evaluate(() => { window.__klatka = 0.02; });
  await p.mouse.move(150, 640); await p.mouse.down(); await p.mouse.move(185, 625, { steps: 3 }); await p.mouse.move(214, 612, { steps: 3 });
  await p.waitForTimeout(1500); await zapisz(p, "06_galka_sprint"); await p.mouse.up();
  await p.mouse.move(730, 720); await p.mouse.down(); await p.waitForTimeout(2500); await zapisz(p, "07_przycisk_sila"); await p.mouse.up();
  const fps = await p.evaluate(() => document.querySelector("[data-dz-fps]")?.textContent ?? ""); console.log("licznik:", fps);
  await c.close(); }
// 2) noc, słaby telefon (regulator jakości)
{ const { p, c } = await strona("tempo=1&klatka=0.05&fps=1&profil=slaby&noc=1&minuta=30", "Mozilla/5.0 (Linux; Android 11; SM-A105F) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"); await p.waitForTimeout(9000); await zapisz(p, "05_noc_slaby_telefon");
  console.log("licznik:", await p.evaluate(() => document.querySelector("[data-dz-fps]")?.textContent ?? "")); await c.close(); }
await b.close(); srv.close();
if (bledy.length) { console.log("BŁĘDY strony:", [...new Set(bledy)].slice(0, 10)); }
