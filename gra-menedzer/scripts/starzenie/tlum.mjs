#!/usr/bin/env node
// Generator starzenia — tłum na trybunie (shader kibic3d) wg wieku z DNA → scratchpad/starzenie/tlum.png
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STARZENIE_TMP || (fs.existsSync(SCR) ? path.join(SCR, "starzenie") : path.join(os.tmpdir(), "starzenie"));
fs.mkdirSync(TMP, { recursive: true });
const js = path.join(TMP, "tlum.js");
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/tlum.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error" });
const html = path.join(TMP, "tlum.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="tlum.js"></script>`);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1200, height: 560 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => (m.type() === "error" || /THREE\.WebGLProgram/.test(m.text())) && bledy.push(m.text().slice(0, 400)));
await p.goto("file://" + html);
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 120000 });
const out = path.join(TMP, "tlum.png");
await p.screenshot({ path: out });
await b.close();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 3).join(" | ") : ""));
