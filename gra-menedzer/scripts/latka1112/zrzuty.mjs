#!/usr/bin/env node
// Zrzuty łatki 1.11.2 (lekki podgląd, bez sceny meczu): oprawy stadionu rozgrywek (dwa ujęcia) i piłki meczowe z bliska.
//   node scripts/latka1112/zrzuty.mjs <wyjście> [--gra=<katalog gra-menedzer>] [--tylko=ekstraklasa,LM] [--bez-pilek]
// --gra: inne drzewo gry (np. stan przed łatką — brakujące moduły 1.11.2 zastępowane pustymi).
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname);
const GRA = path.resolve(process.argv.find((a) => a.startsWith("--gra="))?.slice(6) ?? path.resolve(TU, "../.."));
const WY = path.resolve(process.argv[2] ?? "zrzuty_1112"); fs.mkdirSync(WY, { recursive: true });
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const BRAK = { "ui/logoOprawy": "export const uriLogoOprawy = undefined;", "engine/pilkaRozgrywek": "export const pilkaRozgrywek = undefined;", "ui/three/pilkaTekstura": "export const podgladPilki = undefined;" };
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /^\.\.\/\.\.\/src\// }, (a) => { // importy harnessu → drzewo gry z --gra (brakujące moduły 1.11.2 → puste)
    const rel = a.path.replace(/^\.\.\/\.\.\/src\//, ""), baza = path.join(GRA, "src", rel);
    for (const e of [".ts", ".tsx", "/index.ts"]) if (fs.existsSync(baza + e)) return { path: baza + e };
    if (BRAK[rel] !== undefined) return { path: rel, namespace: "brak" };
    return undefined;
  });
  b.onLoad({ filter: /.*/, namespace: "brak" }, (a) => ({ contents: BRAK[a.path], loader: "js" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const OPRAWY = ["ekstraklasa", "1liga", "3liga", "4liga_sla", "4liga_maz", "klasaB", "puchar_zpn", "pp_final", "superpuchar", "LM", "LE", "LK", "el_ms", "euro"];
const wyb = process.argv.find((a) => a.startsWith("--tylko="))?.slice(8).split(",");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const zadania = OPRAWY.filter((id) => !wyb || wyb.includes(id)).map((id) => ["oprawa", id]);
if (!process.argv.includes("--bez-pilek") && (!wyb || wyb.includes("pilki"))) for (const k of (process.argv.find((a) => a.startsWith("--pilki="))?.slice(8) ?? "1").split(",")) zadania.push(["pilki", k]); // 1 — przegląd, liga | puchar | centralne — arkusze 2.2.0 (logo marki i znak rozgrywek)
let bledyStr = 0;
for (const [k, v] of zadania) {
  const ctx = await b.newContext({ viewport: k === "pilki" ? { width: v === "1" ? 1264 : 1712, height: 1100 } : { width: 1280, height: 852 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 300)));
  await p.goto("file://" + H + "/index.html#" + k + "=" + encodeURIComponent(v));
  try { await p.waitForFunction(() => window.__gotowe, null, { timeout: 120000 }); } catch { bledy.push("timeout"); }
  await p.waitForTimeout(300);
  const plik = path.join(WY, `${k === "pilki" ? (v === "1" ? "pilki" : `pilki_${v}`) : v}.png`);
  await p.screenshot({ path: plik, fullPage: k === "pilki" });
  console.log(`${plik}${bledy.length ? `  BŁĘDY: ${bledy.join(" | ")}` : ""}`); if (bledy.length) bledyStr++;
  await ctx.close();
}
await b.close();
fs.rmSync(H, { recursive: true, force: true });
process.exit(bledyStr ? 1 : 0);
