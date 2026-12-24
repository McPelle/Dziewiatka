#!/usr/bin/env node
// Generator starzenia — arkusz podglądu (siatka: 8 osób × wiek 14…70), esbuild + Playwright (WebGL SwiftShader) → PNG.
//   node scripts/starzenie/arkusz.mjs [nazwa] [--sz 120] [--przes 0] [--osoby 0,3] [--wieki 25,50,70] [--bez-budowy]
// Wynik: scratchpad/starzenie/arkusz_<nazwa>.png (albo $STARZENIE_TMP)
//   --plik zawodnik --dane <json> [--dane2 <json>] — 2.0.0: zawodnik z kreatora po 0/5/10/15/20 sezonach (scripts/kariera-zawodnika/test_starzenie.ts)
//   --plik typy — łatka 1.6.6: ta sama osoba 18/30/45/60/75 lat dla każdego typu postaci (podglad/typy.ts)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STARZENIE_TMP || (fs.existsSync(SCR) ? path.join(SCR, "starzenie") : path.join(os.tmpdir(), "starzenie"));
fs.mkdirSync(TMP, { recursive: true });
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const js = path.join(TMP, "arkusz.js");
if (!process.argv.includes("--bez-budowy")) execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, `podglad/${arg("--plik", "arkusz")}.ts`), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--alias:react-native=react-native-web", "--loader:.js=jsx", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(TMP, "arkusz.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="arkusz.js"></script>`);
const q = new URLSearchParams(); q.set("sz", arg("--sz", "120")); q.set("przes", arg("--przes", "0")); if (arg("--osoby")) q.set("osoby", arg("--osoby")); if (arg("--wieki")) q.set("wieki", arg("--wieki")); for (const d of ["--dane", "--dane2"]) if (arg(d)) q.set(d.slice(2), arg(d)); // 2.0.0: dane z testera (np. starzenie zawodnika z kreatora)
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html + "?" + q.toString());
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
await p.waitForTimeout(400);
const out = path.join(TMP, `arkusz_${nazwa}.png`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : ""));
