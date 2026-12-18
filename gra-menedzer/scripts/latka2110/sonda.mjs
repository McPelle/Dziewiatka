import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const wej = process.argv[2] || "sonda"; const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "l2110-"));
await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, `podglad/${wej}.ts`)], bundle: true, format: "iife", outfile: path.join(TMP, "a.js"), absWorkingDir: GRA, logLevel: "error",
  loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false" },
  plugins: [{ name: "z", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "w", namespace: "z" })); b.onLoad({ filter: /.*/, namespace: "z" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }] });
fs.writeFileSync(path.join(TMP, "a.html"), `<!doctype html><meta charset="utf-8"><body><script src="a.js"></script>`);
const b = await chromium.launch();
try { const p = await b.newPage({ viewport: { width: 1600, height: 1200 } }); const bl = []; p.on("pageerror", (e) => bl.push(e.message)); p.on("console", (m) => m.type() === "error" && bl.push(m.text().slice(0, 500)));
  await p.goto("file://" + path.join(TMP, "a.html") + (process.argv[4] ?? "")); await p.waitForFunction(() => window.gotowe === true, null, { timeout: 600000 });
  if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true });
  console.log(JSON.stringify(await p.evaluate(() => window.wynik)).slice(0, 20000)); if (bl.length) console.log("BŁĘDY:", bl.filter((x) => !/GL Driver/.test(x)).slice(0, 5).join(" | "));
} finally { await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); }
