#!/usr/bin/env node
// Zrzut łatki 1.11.3 (lekki harness, bez Mecz3D): mecz 3D w śniegu z piłką zimową (decyzja sędziego — pilkaRozgrywek/zima).
//   node scripts/latka1113/zrzut.mjs <wyjście> [--tylko=ekstraklasa,LM,LK,LE]
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname);
const GRA = path.resolve(TU, "../..");
const WY = path.resolve(process.argv[2] ?? "zrzuty_1113"); fs.mkdirSync(WY, { recursive: true });
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const wyb = process.argv.find((a) => a.startsWith("--tylko="))?.slice(8).split(",");
const ZAD = [["ekstraklasa", "tv", "1"], ["ekstraklasa", "blisko", "1"], ["LM", "blisko", "1"], ["LK", "blisko", "1"], ["LE", "blisko", "1"], ["LM", "blisko", "0"]].filter(([r]) => !wyb || wyb.includes(r));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let zle = 0;
for (const [r, u, zima] of ZAD) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300)));
  await p.goto(`file://${H}/index.html#r=${r}&u=${u}&zima=${zima}`);
  try { await p.waitForFunction(() => window.__gotowe, null, { timeout: 180000 }); } catch { bledy.push("timeout"); }
  await p.waitForTimeout(500);
  const info = await p.evaluate(() => window.__info).catch(() => null);
  const plik = path.join(WY, `${r}_${u}${zima === "0" ? "_zielona_plyta" : "_snieg"}.png`);
  await p.screenshot({ path: plik });
  console.log(`${plik}  ${JSON.stringify(info)}${bledy.length ? `  BŁĘDY: ${bledy.join(" | ")}` : ""}`); if (bledy.length) zle++;
  await ctx.close();
}
await b.close();
fs.rmSync(H, { recursive: true, force: true });
process.exit(zle ? 1 : 0);
