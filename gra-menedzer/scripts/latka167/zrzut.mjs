#!/usr/bin/env node
// Łatka 1.6.7 — zrzut „przed i po” (ta sama osoba świata w sezonie 1 i 5): esbuild + Playwright (WebGL SwiftShader) → PNG,
// jak scripts/starzenie/arkusz.mjs. Najpierw dane: npx tsx scripts/latka167/tester.ts --zrzut
//   node scripts/latka167/zrzut.mjs [katalog]   (domyślnie scratchpad/zrzuty_167)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const OUT = process.argv[2] || (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/zrzuty_167";
const osoby = JSON.parse(fs.readFileSync(path.join(OUT, "osoby.json"), "utf8"));
const js = path.join(OUT, "podglad.js"), html = path.join(OUT, "podglad.html");
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "podglad.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script>window.OSOBY=${JSON.stringify(osoby)}</script><script src="podglad.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html);
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
await p.waitForTimeout(400);
const out = path.join(OUT, "przed_po_sezon1_sezon5.png");
await p.screenshot({ path: out, fullPage: true });
await b.close();
fs.rmSync(js, { force: true }); fs.rmSync(html, { force: true }); // pliki tymczasowe (dysk)
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : ""));
