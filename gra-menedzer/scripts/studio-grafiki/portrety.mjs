#!/usr/bin/env node
// Studio graficzne — szybka pętla portretów 3D: esbuild (bez expo export, ~2 s) → strona → Playwright (WebGL SwiftShader) → PNG.
//   node scripts/studio-grafiki/portrety.mjs [nazwa] [--duze] [--ile 24] [--kobiety]
//   node scripts/studio-grafiki/portrety.mjs karnacja --osoby plik.json --przedpo   # osoby z pliku (scripts/karnacja/tester.ts --galeria), przed/po
//   node scripts/studio-grafiki/portrety.mjs --realni "Cracovia,Legia Warszawa" [--mecz]   # realne osoby na podobieństwo (przed/po)
// Wynik: <studio>/portrety_<nazwa>.png  (studio = scratchpad/studio_grafiki albo $STUDIO_TMP)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
fs.mkdirSync(TMP, { recursive: true });
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
// --realni "Klub A,Klub B" [--mecz]: twarze PRAWDZIWYCH osób na podobieństwo (bez zdjęć) przed/po — scripts/twarze-podobienstwo/zrzuty.mjs
if (arg("--realni")) {
  execFileSync(process.execPath, [path.join(GRA, "scripts/twarze-podobienstwo/zrzuty.mjs"), "--kluby", arg("--realni"), "--wyjscie", TMP, ...(process.argv.includes("--mecz") ? ["--mecz"] : [])], { cwd: GRA, stdio: "inherit" });
  process.exit(0);
}
const js = path.join(TMP, "portrety.js");
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(TU, "podglad/portrety.ts"), "--bundle", "--format=iife", `--outfile=${js}`, "--loader:.png=dataurl", "--loader:.jpg=dataurl", "--loader:.webp=dataurl", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
const html = path.join(TMP, "portrety.html");
// --osoby <plik.json> [--przedpo]: osoby z pliku (scripts/karnacja/tester.ts --galeria) — przed/po (dawna i obecna karnacja)
const osobyPlik = arg("--osoby");
if (osobyPlik) fs.writeFileSync(path.join(TMP, "portrety_osoby.js"), "window.__osoby = " + fs.readFileSync(osobyPlik, "utf8") + ";");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><body>${osobyPlik ? '<script src="portrety_osoby.js"></script>' : ""}<script src="portrety.js"></script>`);
const q = new URLSearchParams(); q.set("ile", arg("--ile", "24")); if (process.argv.includes("--duze")) q.set("duze", "1"); if (process.argv.includes("--kobiety")) q.set("kobiety", "1"); if (process.argv.includes("--przedpo")) q.set("przedpo", "1");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: process.argv.includes("--duze") ? 1080 : 820, height: 600 }, deviceScaleFactor: 1 });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
await p.goto("file://" + html + "?" + q.toString());
await p.waitForFunction(() => window.gotowe === true, null, { timeout: 240000 });
await p.waitForTimeout(500);
const out = path.join(TMP, `portrety_${nazwa}.png`);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.slice(0, 5).join(" | ") : ""));
