#!/usr/bin/env node
// Twarze na podobieństwo — zrzuty „przed/po” portretów 3D kadr drużyn (esbuild + Playwright, WebGL SwiftShader). Bez buildu gry.
//   node scripts/twarze-podobienstwo/zrzuty.mjs [--kluby "Legia Warszawa,Lech Poznań"] [--sz 96] [--zdanymi] [--wyjscie katalog]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SCR = "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad";
const OUT = arg("--wyjscie", fs.existsSync(SCR) ? path.join(SCR, "twarze_podobienstwo") : path.join(os.tmpdir(), "twarze_podobienstwo"));
fs.mkdirSync(OUT, { recursive: true });
const js = path.join(OUT, "druzyny.js");
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "podglad/druzyny.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(OUT, "druzyny.html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body><script src="druzyny.js"></script>`);
const kluby = arg("--kluby", "Legia Warszawa,Lech Poznań,Jagiellonia Białystok,Raków Częstochowa");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
for (const klub of kluby.split(",")) {
  for (const przed of ["1", "0"]) {
    const p = await b.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1 });
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
    const q = new URLSearchParams({ przed, kluby: klub, sz: arg("--sz", "96"), zdanymi: process.argv.includes("--zdanymi") ? "1" : "0" });
    await p.goto("file://" + html + "?" + q.toString());
    await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
    await p.waitForTimeout(300);
    const plik = path.join(OUT, `${klub.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "_")}_${przed === "1" ? "przed" : "po"}.png`);
    await p.screenshot({ path: plik, fullPage: true });
    console.log(plik + (bledy.length ? "  BŁĘDY: " + bledy.slice(0, 3).join(" | ") : ""));
    await p.close();
  }
}
await b.close();
