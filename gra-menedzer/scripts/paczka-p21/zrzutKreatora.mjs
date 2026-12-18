#!/usr/bin/env node
// P21 — zrzut zakładki „Sprzęt” kreatora zawodnika (harness z łatki 1.12, lekko: esbuild + react-native-web).
//   node scripts/paczka-p21/zrzutKreatora.mjs <swiat.json> <png>
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const [SWIAT, PNG] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(path.dirname(PNG), "_p21_build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(GRA, "scripts/latka112/harnessKreatory.tsx")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx", ".mp3": "empty", ".wav": "empty", ".ogg": "empty" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.copyFileSync(SWIAT, path.join(BUD, "swiat.json"));
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#05080d}#root{display:flex}</style></head><body><div id="root"></div><script type="module" src="harnessKreatory.js"></script></body></html>`);
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const bledy = [];
try {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 2200 }, deviceScaleFactor: 1 })).newPage();
  p.on("pageerror", (e) => bledy.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html?ekran=zawodnik&zak=sprzet`);
  await p.waitForFunction(() => window.__stroj360?.staty?.gotowy === true, null, { timeout: 240000 }).catch(() => bledy.push("brak 3D"));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: PNG, fullPage: true });
  const tekst = await p.evaluate(() => document.body.innerText);
  for (const t of ["Podtrzymanie ochraniaczy", "nad kolano (aż pod spodenki)", "Losuj sprzęt", "Opaska na nadgarstek", "Kolorystyka korków", "Opaska na ramię", "Zapisz jako szablon"]) if (!tekst.includes(t)) bledy.push("brak tekstu: " + t);
} finally { await b.close(); srv.kill(); }
console.log(JSON.stringify({ bledy }));
