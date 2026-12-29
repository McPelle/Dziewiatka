#!/usr/bin/env node
// Arkusz opaski kapitana (G41): buduje arkusz.ts (esbuild), otwiera Chrome bez okna, zapisuje JPEG.
//   node scripts/opaska-kapitana/arkusz.mjs [wyjście.jpg]   (domyślnie scripts/regresja/zrzuty_sesja7/opaska_kapitana_arkusz.jpg)
import { createRequire } from "node:module"; import { spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const OUT = path.resolve(process.argv[2] || path.join(GRA, "scripts/regresja/zrzuty_sesja7/opaska_kapitana_arkusz.jpg"));
const BUD = fs.mkdtempSync(path.join(process.env.STUDIO_TMP || os.tmpdir(), "opaska-"));
await new Promise((ok, zle) => { const c = spawn("npx", ["tsx", path.join(TU, "stanArkusza.ts"), path.join(BUD, "stan.json")], { cwd: GRA, stdio: "inherit" }); c.on("exit", (k) => (k ? zle(new Error(`stanArkusza: ${k}`)) : ok())); });
// sesja 7 (arkusz „naszywka = opaska 1:1”): światy ścieżek z różnych województw — STAN2=<id ścieżki>[,<id ścieżki>] → stan2.json, stan3.json
for (const [i, sc] of (process.env.STAN2 ?? "").split(",").filter(Boolean).entries()) await new Promise((ok, zle) => { const c = spawn("npx", ["tsx", path.join(TU, "stanArkusza.ts"), path.join(BUD, `stan${i + 2}.json`), sc], { cwd: GRA, stdio: "inherit" }); c.on("exit", (k) => (k ? zle(new Error(`stanArkusza ${sc}: ${k}`)) : ok())); });
const esbuild = await import(GRA + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
  // obrazy z repo: adres pliku na serwerze (serwer z katalogu głównego) — bez wkładania 120 MB herbów do paczki
  b.onLoad({ filter: /\.(png|jpe?g|webp)$/ }, (a) => ({ contents: `export default ${JSON.stringify(a.path)};`, loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "arkusz.ts")], bundle: true, outdir: BUD, format: "esm", target: "es2022", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".ttf": "dataurl", ".glb": "dataurl", ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "error",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html><head><meta charset="utf-8"></head><body><script type="module" src="${BUD}/arkusz.js"></script></body></html>`);
const srv = spawn("python3", ["-m", "http.server", "0", "--bind", "127.0.0.1"], { cwd: "/", stdio: ["ignore", "pipe", "pipe"] });
const port = await new Promise((ok) => { const f = (d) => { const m = /port (\d+)/.exec(String(d)); if (m) ok(+m[1]); }; srv.stdout.on("data", f); srv.stderr.on("data", f); });
const b = await chromium.launch({ executablePath: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage(); const bl = []; p.on("pageerror", (e) => { bl.push(e.message); console.log("pageerror:", e.message); }); p.on("console", (m) => { if (m.type() === "error") { bl.push(m.text()); console.log("konsola:", m.text().slice(0, 300)); } });
  if (process.env.INIT) await p.addInitScript((init) => { Object.assign(window, init); }, JSON.parse(process.env.INIT)); // G59: np. {"__wariantOpaski":"B"}
  await p.goto(`http://127.0.0.1:${port}${BUD}/index.html`);
  await p.waitForFunction(() => window.__arkusz || window.__blad, null, { timeout: +(process.env.LIMIT_MS || 300000) });
  const blad = await p.evaluate(() => window.__blad); if (blad) throw new Error(blad);
  const uri = await p.evaluate(() => window.__arkusz);
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, Buffer.from(uri.split(",")[1], "base64"));
  console.log(`arkusz: ${OUT}`); if (bl.length) console.log("błędy strony:", bl.slice(0, 8).join("\n"));
  // G41: kontrole z modułów gry (znak = naszywka rękawu, godło = koszulka, zmierzony kontrast „C”) i opaski do renderu 3D (render3d.mjs)
  const kontrole = await p.evaluate(() => window.__kontrole ?? []); for (const k of kontrole) console.log(" ", k);
  const kap = await p.evaluate(() => window.__kap3d ?? []); const plikKap = process.env.KAP3D || path.join(BUD, "kap3d.json"); fs.writeFileSync(plikKap, JSON.stringify(kap)); console.log(`opaski 3D: ${plikKap} (${kap.length})`);
  process.exitCode = kontrole.some((k) => k.startsWith("BŁĄD")) ? 1 : 0;
} finally { await b.close(); srv.kill(); }
