#!/usr/bin/env node
// 1.6.4: zrzuty oznaczeń odzieży — sędziowie (znak partnera technicznego PZPN / ZPN / UEFA), sztab z ławki (te same wywołania co
// Mecz3D: ubiorSztabuKlubu → opcjePostaciSztabu z marką producenta, herbem i nazwą), Szatnia3D i Konferencja3D (prawdziwe sceny).
// Harness: harnessSztab.tsx.   node scripts/stroje3d/sztab3d.mjs <nazwa> [--tylko id,id]   → <scratch>/stroje3d/<nazwa>/<id>.png
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? SCR : os.tmpdir());
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const ZR = path.resolve(arg("--zrodla", GRA));
const OUT = path.join(TMP, "stroje3d", nazwa); fs.mkdirSync(OUT, { recursive: true });
const URZ = { w: +arg("--szer", "390"), h: +arg("--wys", "844") };
const SCEN = [
  { id: "sedzia_pzpn", q: "scena=sedzia&kontekst=ekstra" }, { id: "sedzia_zpn", q: "scena=sedzia&kontekst=zpn" }, { id: "sedzia_uefa", q: "scena=sedzia&kontekst=uefa" },
  { id: "sztab_trener", q: "scena=sztab&poziom=3&osoba=trener" }, { id: "sztab_trener_tyl", q: "scena=sztab&poziom=3&osoba=trener&tyl=1" },
  { id: "sztab_kierownik", q: "scena=sztab&poziom=3&osoba=kierownik" }, { id: "sztab_kierownik_tyl", q: "scena=sztab&poziom=3&osoba=kierownik&tyl=1" },
  { id: "ceremonia", q: "scena=ceremonia&poziom=3&czekaj=120000&przewin=46" }, { id: "medale", q: "scena=ceremonia&poziom=3&czekaj=100000&przewin=36" }, { id: "mistrz", q: "scena=mistrz&poziom=3&czekaj=90000&przewin=14.6" }, { id: "feta", q: "scena=feta&poziom=3&czekaj=150000" }, { id: "szatnia", q: "scena=szatnia&poziom=3&czekaj=60000" }, { id: "konferencja", q: "scena=konferencja&poziom=3" }, { id: "konferencja_ekstra", q: "scena=konferencja" },
].filter((s) => !arg("--tylko") || arg("--tylko").split(",").includes(s.id));
// ——— build ———
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const H = path.join(ZR, "scripts/stroje3d");
if (ZR !== GRA) { fs.mkdirSync(H, { recursive: true }); fs.copyFileSync(path.join(TU, "harnessSztab.tsx"), path.join(H, "harnessSztab.tsx")); fs.mkdirSync(path.join(ZR, "scripts/zdjecie-druzyny/podglad"), { recursive: true }); fs.copyFileSync(path.join(GRA, "scripts/zdjecie-druzyny/podglad/stan.json"), path.join(ZR, "scripts/zdjecie-druzyny/podglad/stan.json")); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(H, "harnessSztab.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "dataurl", ".jpg": "file", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}canvas{display:block}</style></head><body><div id="root"></div><script type="module" src="harnessSztab.js"></script></body></html>`);

// ——— serwer + przeglądarka (jedna naraz) ———
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await b.newContext({ viewport: { width: URZ.w, height: URZ.h }, deviceScaleFactor: +arg("--dpr", 2) });
const opis = {}; const bledy = [];
try {
  for (const sc of SCEN) {
    const p = await ctx.newPage(); p.on("pageerror", (e) => bledy.push(`${sc.id}: ${e.message}`)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") bledy.push(m.text().slice(0, 160)); });
    await p.goto(`http://127.0.0.1:${port}/index.html?${sc.q}`);
    if (process.env.PULS) { const t0 = Date.now(), pl = setInterval(() => { p.evaluate(() => [document.querySelectorAll('canvas').length, document.body.innerText.slice(0, 60)]).then((x) => console.log(((Date.now() - t0) / 1000).toFixed(0), x.join(' ')), () => clearInterval(pl)); }, 15000); } // PULS=1: postęp budowy sceny co 15 s
    await p.waitForFunction(() => window.__harness?.gotowe === true, null, { timeout: 900000 }).catch((e) => bledy.push(`${sc.id}: ${e.message.split("\n")[0]}`));
    await p.waitForTimeout(1500); await p.screenshot({ path: path.join(OUT, `${sc.id}.png`), timeout: 200000 });
    opis[sc.id] = await p.evaluate(() => window.__harness?.opis); console.log(sc.id, opis[sc.id]); await p.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
fs.writeFileSync(path.join(OUT, "opis.json"), JSON.stringify({ opis, bledy }, null, 1)); console.log(JSON.stringify({ OUT, bledy }));
