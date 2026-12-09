#!/usr/bin/env node
// Arkusz korków (#1156) — zrzuty: esbuild arkusz.ts → strona → Playwright (WebGL SwiftShader) → PNG.
//   node scripts/korki/arkusz.mjs <plik.png>  → <plik>-pary.png (44 pary) i <plik>-druzyna.png (11 zawodników, iPhone DPR 2, pomiar)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), "korki.png"));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "korki-"));
const js = path.join(TMP, "korki.js");
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "arkusz.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--loader:.ttf=dataurl", "--define:process.env.NODE_ENV=\"production\"", "--define:__DEV__=false", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(TMP, "korki.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="korki.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const bledy = [];
for (const [tryb, vp, dpr, ua] of [["pary", { width: 1200, height: 900 }, 1, undefined], ["druzyna", { width: 390, height: 844 }, 2, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"]]) {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: dpr, ...(ua ? { userAgent: ua, isMobile: true, hasTouch: true } : {}) });
  p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
  await p.goto("file://" + html + "?tryb=" + tryb);
  await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
  await p.waitForTimeout(300);
  const plik = out.replace(/\.png$/, `-${tryb}.png`);
  await p.screenshot({ path: plik, fullPage: true });
  console.log(plik, tryb === "druzyna" ? JSON.stringify(await p.evaluate(() => window.pomiar)) : "");
  await p.close();
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(bledy.length ? "BŁĘDY: " + bledy.slice(0, 6).join(" | ") : "bez błędów konsoli");
