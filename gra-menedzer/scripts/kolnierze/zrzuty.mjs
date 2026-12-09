#!/usr/bin/env node
// Arkusz zrzutów kołnierzy: buduje scripts/kolnierze/arkusz.ts (esbuild, jak scripts/stroje3d/zrzuty360.mjs), otwiera Chromium
// (SwiftShader, DPR 2), renderuje listę (lista.json z scripts/kolnierze/lista.ts) i zapisuje arkusze PNG + błędy shaderów z konsoli.
//   node scripts/kolnierze/zrzuty.mjs <lista.json> <katalog wyjścia>   (przez kolejkę: kolejka.sh ciezka '…')
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const LISTA = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); } export const tloNaszywki = () => null;" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
const BUD = path.join(OUT, "build"); fs.mkdirSync(BUD, { recursive: true });
await esbuild.build({ entryPoints: [path.join(GRA, "scripts/kolnierze/arkusz.ts")], bundle: true, outdir: BUD, format: "esm", splitting: true, plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.copyFileSync(LISTA, path.join(BUD, "lista.json"));
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"></head><body style="background:#05080d"><script type="module" src="./arkusz.js"></script></body></html>`);
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: BUD, stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const konsola = [];
try {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") konsola.push(m.text().slice(0, 600)); });
  p.on("pageerror", (e) => konsola.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html?lista=lista.json`);
  await p.waitForFunction(() => window.__arkusz?.gotowe === true, null, { timeout: 900000 });
  const w = await p.evaluate(() => window.__arkusz);
  w.arkusze.forEach((u, i) => fs.writeFileSync(path.join(OUT, `arkusz_${i + 1}.png`), Buffer.from(u.split(",")[1], "base64")));
  const shader = konsola.filter((t) => /shader|glsl|WebGLProgram|ERROR:/i.test(t));
  fs.writeFileSync(path.join(OUT, "wynik.json"), JSON.stringify({ n: w.n, arkusze: w.arkusze.length, bledy: w.bledy, shader, konsola: konsola.slice(0, 40) }, null, 1));
  console.log(JSON.stringify({ OUT, n: w.n, arkusze: w.arkusze.length, bledy: w.bledy.slice(0, 10), shader: shader.slice(0, 5) }, null, 1));
} finally { await b.close(); srv.kill(); fs.rmSync(BUD, { recursive: true, force: true }); }
