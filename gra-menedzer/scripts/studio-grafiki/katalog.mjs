#!/usr/bin/env node
// Studio graficzne — katalog komponentów (ikony, kafelki, sekcje, puste stany, ekran ładowania, stroje) w kilka sekund.
//   node scripts/studio-grafiki/katalog.mjs [nazwa] [--dpr 2] [--s ladowanie]  → <studio>/katalog_<nazwa>.png
//   --urzadzenie iphone|pixel7 albo --szer 412 --wys 915 (domyślnie 390×844), --czekaj ms (rendery 3D), --zblizenia: każdy element [data-zbl]
//   osobno → <studio>/zblizenia_<nazwa>/<id>.png (np. --s zblizenia; strefy tnie generatory/zblizenia_strojow.py)
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_grafiki") : path.join(os.tmpdir(), "studio_grafiki"));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "teraz";
const KAT = path.join(TMP, "katalog"); fs.mkdirSync(KAT, { recursive: true });
const P = "scripts/studio-grafiki/podglad";
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [`${P}/katalog.tsx`, "--bundle", "--format=iife", `--outdir=${KAT}`, "--asset-names=a/[name]-[hash]",
  `--alias:react-native=./${P}/react-native.ts`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
  "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
  "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error"], { cwd: GRA, stdio: "inherit" });
fs.writeFileSync(path.join(KAT, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="katalog.js"></script></body></html>`);
const port = 8890 + Math.floor(Math.random() * 100); const srv = spawn("python3", ["-m", "http.server", String(port)], { cwd: KAT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1000));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
// --urzadzenie iphone | pixel7: wymiary, UA i dotyk telefonu (gra rozpoznaje iOS/Androida — budżet tekstur, rozdzielczość)
const URZ = { iphone: { w: 390, h: 844, ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
  pixel7: { w: 412, h: 915, ua: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" } }[arg("--urzadzenie", "")];
const VW = +arg("--szer", URZ ? String(URZ.w) : "390"), VH = +arg("--wys", URZ ? String(URZ.h) : "844");
const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +arg("--dpr", "2"), ...(URZ ? { userAgent: URZ.ua, isMobile: true, hasTouch: true } : {}) });
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
await p.goto(`http://localhost:${port}/?s=${arg("--s", "wszystko")}`); await p.waitForTimeout(+arg("--czekaj", "2500"));
if (process.argv.includes("--zblizenia")) {
  const kat = path.join(TMP, `zblizenia_${nazwa}`); fs.mkdirSync(kat, { recursive: true });
  for (const el of await p.$$("[data-zbl]")) { const id = await el.getAttribute("data-zbl"); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(kat, `${id}.png`), timeout: +arg("--timeout", "120000") }); }
  await b.close(); srv.kill(); console.log(kat + (bledy.length ? "\nBŁĘDY: " + bledy.join(" | ") : "")); process.exit(0);
}
const out = path.join(TMP, `katalog_${nazwa}.png`);
// pełna wysokość przewijanego widoku
const h = await p.evaluate(() => Math.max(...[...document.querySelectorAll("div")].map((d) => d.scrollHeight)));
await p.setViewportSize({ width: VW, height: Math.min(6000, Math.max(VH, h)) }); await p.waitForTimeout(800);
await p.screenshot({ path: out, timeout: +arg("--timeout", "120000") });
await b.close(); srv.kill();
console.log(out + (bledy.length ? "\nBŁĘDY: " + bledy.join(" | ") : ""));
