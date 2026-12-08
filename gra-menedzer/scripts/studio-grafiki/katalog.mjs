#!/usr/bin/env node
// Studio graficzne — katalog komponentów (ikony, kafelki, sekcje, puste stany, ekran ładowania, stroje) w kilka sekund.
//   node scripts/studio-grafiki/katalog.mjs [nazwa] [--dpr 2] [--s ladowanie]  → <studio>/katalog_<nazwa>.png
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad";
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const KAT = path.join(TMP, "katalog"); fs.mkdirSync(KAT, { recursive: true });
const P = "scripts/studio-grafiki/podglad";
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [`${P}/katalog.tsx`, "--bundle", "--format=iife", `--outdir=${KAT}`, "--asset-names=a/[name]-[hash]",
  `--alias:react-native=./${P}/react-native.ts`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
  "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
  "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
fs.writeFileSync(path.join(KAT, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="katalog.js"></script></body></html>`);
const port = 8890 + Math.floor(Math.random() * 100); const srv = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1000));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +arg("--dpr", "2") });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
await p.goto(`http://localhost:${port}/?s=${arg("--s", "wszystko")}`); await p.waitForTimeout(2500);
const out = path.join(TMP, `katalog_${nazwa}.png`);
// pełna wysokość przewijanego widoku
const h = await p.evaluate(() => Math.max(...[...document.querySelectorAll("div")].map((d) => d.scrollHeight)));
await p.setViewportSize({ width: 390, height: Math.min(6000, Math.max(844, h)) }); await p.waitForTimeout(800);
await p.screenshot({ path: out, timeout: +arg("--timeout", "120000") });
await b.close(); srv.kill();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.join(" | ") : ""));
