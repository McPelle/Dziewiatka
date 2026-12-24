#!/usr/bin/env node
// Łatka 1.19 C — zrzuty 3D (esbuild → strona → Playwright, SwiftShader, deviceScaleFactor 2), jak scripts/budowa3d/szereg.mjs.
//   node scripts/latka119c/zrzuty.mjs [przod] [plecy] [detal] [dlonie]
// Wynik: scratchpad/l119c_<widok>.png (albo $L119C_TMP/l119c_<widok>.png); pliki pośrednie w l119c_tmp/ (usuwane na końcu).
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const WY = process.env.L119C_TMP || (fs.existsSync(SCR) ? SCR : os.tmpdir());
const TMP = path.join(WY, "l119c_tmp"); fs.mkdirSync(TMP, { recursive: true });
const widoki = process.argv.slice(2).length ? process.argv.slice(2) : ["przod", "plecy", "detal"];
const js = path.join(TMP, "sceny.js");
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/sceny.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" },
  plugins: [{ name: "zaslepka-wizerunku", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
const html = path.join(TMP, "sceny.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="sceny.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
try {
  for (const w of widoki) {
    const p = await b.newPage({ viewport: { width: 1600, height: w === "dlonie" ? 1500 : 940 }, deviceScaleFactor: 2 });
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
    await p.goto("file://" + html + "?widok=" + w);
    await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
    const out = path.join(WY, `l119c_${w}.png`);
    await p.screenshot({ path: out, fullPage: true });
    console.log(out, JSON.stringify(await p.evaluate(() => window.wynik)).slice(0, 1500), bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : "");
    await p.close();
  }
} finally { await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
