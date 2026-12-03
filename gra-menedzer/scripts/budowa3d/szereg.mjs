#!/usr/bin/env node
// Budowa 3D — sylwetki obok siebie (160/80, 165/58, 180/75, 193/72, 195/95, bramkarz 198, sędzia, kibic, ochrona):
// esbuild (bez expo export) → strona → Playwright (WebGL SwiftShader, deviceScaleFactor 1) → PNG.
//   node scripts/budowa3d/szereg.mjs [przod|bok|tyl|bieg|glowka]
// Wynik: scratchpad/budowa3d/szereg_<widok>.png (albo $BUDOWA3D_TMP)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad";
const TMP = process.env.BUDOWA3D_TMP || (fs.existsSync(SCR) ? path.join(SCR, "budowa3d") : path.join(os.tmpdir(), "budowa3d"));
fs.mkdirSync(TMP, { recursive: true });
const widoki = process.argv.slice(2).length ? process.argv.slice(2) : ["przod"];
const js = path.join(TMP, "szereg.js");
// esbuild (API): wizerunek gracza (src/ui/wizerunek — react-native, AsyncStorage) zastąpiony zaślepką — w gołej stronie testowej
// inicjalizacja react-native-web wywraca kartę Chromium (Target crashed); sylwetki i twarze modelu go nie potrzebują
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/szereg.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" },
  plugins: [{ name: "zaslepka-wizerunku", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
const html = path.join(TMP, "szereg.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="szereg.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
for (const w of widoki) {
  const p = await b.newPage({ viewport: { width: 1600, height: 860 }, deviceScaleFactor: 1 });
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
  const [w0, i0] = w.split(":"); await p.goto("file://" + html + "?widok=" + w0 + (i0 != null ? "&i=" + i0 : "") + (process.env.CYWILE ? "&cywile=1" : "") + (process.env.BEZMORF ? "&bezMorf=1" : ""));
  await p.waitForFunction(() => window.gotowe === true, null, { timeout: 240000 });
  const out = path.join(TMP, `szereg_${w.replace(":", "_")}.png`);
  await p.screenshot({ path: out, fullPage: true });
  console.log(out, JSON.stringify(await p.evaluate(() => window.wynik)), bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : "");
  await p.close();
}
await b.close();
