#!/usr/bin/env node
// Generator starzenia — ciało i chód tej samej osoby w wieku 14…85 + pomiar czasu klatki (Playwright, SwiftShader).
//   node scripts/starzenie/sylwetki.mjs [bok|przod|chod]   → scratchpad/starzenie/sylwetki_<widok>.png
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STARZENIE_TMP || (fs.existsSync(SCR) ? path.join(SCR, "starzenie") : path.join(os.tmpdir(), "starzenie"));
fs.mkdirSync(TMP, { recursive: true });
const widok = process.argv[2] ?? "bok";
const js = path.join(TMP, "sylwetki.js");
// jak scripts/budowa3d/szereg.mjs: wizerunek gracza (react-native) zastąpiony zaślepką
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/sylwetki.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" },
  plugins: [{ name: "zaslepka-wizerunku", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
const html = path.join(TMP, "sylwetki.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="sylwetki.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1400, height: 820 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html + "?widok=" + widok);
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
const out = path.join(TMP, `sylwetki_${widok}.png`);
console.log(JSON.stringify(await p.evaluate(() => window.wynik)));
await p.screenshot({ path: out, fullPage: false });
await b.close();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : ""));
