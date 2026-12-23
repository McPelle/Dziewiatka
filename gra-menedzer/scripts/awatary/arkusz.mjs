#!/usr/bin/env node
// Awatary — arkusze podglądu (esbuild + Playwright, WebGL SwiftShader, deviceScaleFactor 2) → PNG + czasy renderu portretu.
//   node scripts/awatary/arkusz.mjs 30   [--sz 128]                 # 30 różnych osób (wiek, płeć, pochodzenie, role)
//   node scripts/awatary/arkusz.mjs wiek [--osoby 1,4,12,13]        # te same osoby w wieku 18/25/32/40/55/70
// Wynik: scratchpad/awatary/ (albo $AWATARY_TMP)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.AWATARY_TMP || (fs.existsSync(SCR) ? path.join(SCR, "awatary") : path.join(os.tmpdir(), "awatary"));
fs.mkdirSync(TMP, { recursive: true });
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const tryb = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "30";
const nazwa = arg("--nazwa", tryb === "30" ? "osoby30" : "wiek");
const js = path.join(TMP, "arkusz.js");
if (!process.argv.includes("--bez-budowy")) execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "podglad/arkusz.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(TMP, "arkusz.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="arkusz.js"></script>`);
const q = new URLSearchParams({ tryb, sz: arg("--sz", "128") }); if (arg("--osoby")) q.set("osoby", arg("--osoby"));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: tryb === "30" ? 880 : 960, height: 900 }, deviceScaleFactor: 2 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html + "?" + q.toString());
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
await p.waitForTimeout(300);
const out = path.join(TMP, `${nazwa}.png`);
await p.screenshot({ path: out, fullPage: true });
const czasy = await p.evaluate(() => window.czasy);
await b.close();
console.log(out, "czas renderu portretu (ms, SwiftShader/CPU):", JSON.stringify(czasy) + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : ""));
