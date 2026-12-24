#!/usr/bin/env node
// Zrzuty studia naszywek reprezentacji (iPhone 390×844, DPR 2): esbuild podglądu (jak studio-grafiki/katalog.mjs) → stroje
// reprezentacji w różnych rozgrywkach (miniatury 3D z naszywkami) i arkusz naszywek. Wynik: scratchpad/naszywki-reprezentacji/.
//   node scripts/naszywki-reprezentacji/zrzuty.mjs [--czekaj 20000]
import { createRequire } from "node:module"; import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const OUT = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki-reprezentacji"; const KAT = path.join(OUT, "bud"); fs.mkdirSync(KAT, { recursive: true });
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const P = "scripts/studio-grafiki/podglad";
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), ["scripts/naszywki-reprezentacji/podglad.tsx", "--bundle", "--format=iife", `--outdir=${KAT}`, "--asset-names=a/[name]-[hash]",
  `--alias:react-native=./${P}/react-native.ts`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
  "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
  "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
fs.writeFileSync(path.join(KAT, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
const port = 8790 + Math.floor(Math.random() * 90); const srv = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1000));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
for (const s of ["stroje", "arkusz"]) {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(`http://localhost:${port}/?s=${s}`); await p.waitForTimeout(+arg("--czekaj", s === "stroje" ? "25000" : "2500"));
  const h = await p.evaluate(() => Math.max(...[...document.querySelectorAll("div")].map((d) => d.scrollHeight)));
  await p.setViewportSize({ width: 390, height: Math.min(6000, Math.max(844, h)) }); await p.waitForTimeout(1500);
  const out = path.join(OUT, `studio_${s}.png`); await p.screenshot({ path: out, timeout: 180000 }); console.log(out);
}
await b.close(); srv.kill(); if (bledy.length) console.log("BŁĘDY: " + bledy.join(" | "));
