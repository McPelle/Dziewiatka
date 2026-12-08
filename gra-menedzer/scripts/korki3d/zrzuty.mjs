#!/usr/bin/env node
// Korki 3D — zrzut podglądu: esbuild podglad.ts → strona → Playwright (WebGL SwiftShader) → PNG.
//   node scripts/korki3d/zrzuty.mjs <plik.png>
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), "korki3d.png"));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "korki3d-"));
const js = path.join(TMP, "korki.js");
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "podglad.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--loader:.ttf=dataurl", "--define:process.env.NODE_ENV=\"production\"", "--define:__DEV__=false", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(TMP, "korki.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="korki.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html);
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
await p.waitForTimeout(300);
await p.screenshot({ path: out, fullPage: true });
await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 6).join(" | ") : ""));
