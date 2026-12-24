#!/usr/bin/env node
// Twarze na podobieństwo — zrzuty „przed/po” portretów 3D kadr drużyn (esbuild + Playwright, WebGL SwiftShader). Bez buildu gry.
//   node scripts/twarze-podobienstwo/zrzuty.mjs [--kluby "Legia Warszawa,Lech Poznań"] [--sz 96] [--zdanymi] [--wyjscie katalog]
//   node scripts/twarze-podobienstwo/zrzuty.mjs --mecz [--kluby "Cracovia"] [--ile 10]   # modele meczowe 3D (głowy w szeregu)
//   node scripts/twarze-podobienstwo/zrzuty.mjs --tatuaze [--wyjscie katalog]             # tatuaże 3D, profil iPhone (390×844, DPR 2, UA iOS)
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const OUT = arg("--wyjscie", fs.existsSync(SCR) ? path.join(SCR, "twarze_podobienstwo") : path.join(os.tmpdir(), "twarze_podobienstwo"));
fs.mkdirSync(OUT, { recursive: true });
const MECZ = process.argv.includes("--mecz"), TATUAZE = process.argv.includes("--tatuaze");
const wpis = TATUAZE ? "tatuaze" : MECZ ? "mecz" : "druzyny";
const js = path.join(OUT, wpis + ".js");
// esbuild (API): wizerunek gracza (react-native) zastąpiony zaślepką — jak scripts/budowa3d/szereg.mjs
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad", wpis + ".ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" },
  plugins: [{ name: "zaslepka-wizerunku", setup(bb) { bb.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); bb.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
const html = path.join(OUT, wpis + ".html");
fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script src="${wpis}.js"></script>`);
const kluby = arg("--kluby", MECZ ? "Cracovia" : "Legia Warszawa,Lech Poznań,Jagiellonia Białystok,Raków Częstochowa");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
if (TATUAZE) { // jeden zrzut w profilu iPhone (dotyk, UA iOS Safari)
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => { if (m.type() === "error") bledy.push(m.text()); });
  await p.goto("file://" + html);
  await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
  await p.waitForTimeout(300);
  const plik = path.join(OUT, "tatuaze_iphone.png");
  await p.screenshot({ path: plik, fullPage: true });
  console.log(plik + (bledy.length ? "  BŁĘDY: " + bledy.slice(0, 3).join(" | ") : ""));
  await b.close(); process.exit(0);
}
for (const klub of kluby.split(",")) {
  for (const przed of ["1", "0"]) {
    const p = await b.newPage({ viewport: { width: MECZ ? 1500 : 1100, height: MECZ ? 480 : 700 }, deviceScaleFactor: 1 });
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
    const q = new URLSearchParams({ przed, kluby: klub, klub, ile: arg("--ile", "10"), sz: arg("--sz", "96"), zdanymi: process.argv.includes("--zdanymi") ? "1" : "0" });
    await p.goto("file://" + html + "?" + q.toString());
    await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
    await p.waitForTimeout(300);
    const plik = path.join(OUT, `${MECZ ? "mecz_" : ""}${klub.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "_")}_${przed === "1" ? "przed" : "po"}.png`);
    await p.screenshot({ path: plik, fullPage: true });
    console.log(plik + (bledy.length ? "  BŁĘDY: " + bledy.slice(0, 3).join(" | ") : ""));
    await p.close();
  }
}
await b.close();
