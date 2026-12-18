#!/usr/bin/env node
// Paczka P20 — zrzuty nóg zawodnika (opaski na ochraniacze z marką, rzep z tyłu, taśma): esbuild → strona → Playwright.
//   node scripts/paczka-p20/zrzuty.mjs <katalog wyjścia> [webgl] [lekka] [webgpu]
// webgpu: porty TSL przez backend WebGL2 three/webgpu (headless nie odczyta płótna WebGPU) — kadr z toDataURL.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const WY = path.resolve(process.argv[2] || os.tmpdir()); fs.mkdirSync(WY, { recursive: true });
const tryby = process.argv.slice(3).length ? process.argv.slice(3) : ["webgl", "lekka", "webgpu"];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "p20-"));
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/nogi.ts")], bundle: true, format: "iife", outfile: path.join(TMP, "nogi.js"), absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false" },
  plugins: [{ name: "zaslepka-wizerunku", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
const html = path.join(TMP, "nogi.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="nogi.js"></script>`);
const b = await chromium.launch();
try {
  for (const t of tryby) {
    const p = await b.newPage({ viewport: { width: 1200, height: 1040 }, deviceScaleFactor: 1 });
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && bledy.push(m.text().slice(0, 3000)));
    const t0 = Date.now();
    await p.goto("file://" + html + "?tryb=" + t);
    await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
    const out = path.join(WY, `p20_nogi_${t}.png`);
    const url = t === "webgpu" ? await p.evaluate(() => window.kadr?.()) : null;
    if (url) { fs.writeFileSync(path.join(WY, `p20_nogi_${t}_plotno.png`), Buffer.from(url.split(",")[1], "base64")); }
    await p.screenshot({ path: out, fullPage: true });
    // długie zadania (> 1500 ms) w przeglądarce nie są mierzone tu (SwiftShader) — zapis czasu całości dla porządku
    console.log(out, `${Date.now() - t0} ms`, String(JSON.stringify(await p.evaluate(() => window.diag))) + String(JSON.stringify(await p.evaluate(() => window.wynik))).slice(0, 300), bledy.length ? "\nBŁĘDY: " + bledy.filter((x) => !/GL Driver|Fetch API/.test(x)).slice(0, 6).join(" | ") : "");
    await p.close();
  }
} finally { await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
