#!/usr/bin/env node
// Zrzuty sesji 7 (plansze transmisji każdych rozgrywek): esbuild arkusza podglad7.tsx (bez builda gry) → Playwright 800×800 DPR 2
// → JPG 1600×1600 (< 1 MB) w scripts/regresja/zrzuty_sesja7/plansze_<id>.jpg.
//   node scripts/oprawa-tv/zrzuty7.mjs [--tylko=ekstraklasa,klasaB]
import { build } from "esbuild";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url);
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const WY = path.join(GRA, "scripts/regresja/zrzuty_sesja7"); fs.mkdirSync(WY, { recursive: true });
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "podglad7-"));
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await build({
  entryPoints: [path.join(GRA, "scripts/oprawa-tv/podglad7.tsx")], bundle: true, plugins: [stub], outfile: path.join(TMP, "podglad7.js"), format: "iife", platform: "browser",
  jsx: "automatic", alias: { "react-native": path.join(GRA, "scripts/studio-grafiki/podglad/react-native.ts") }, resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".jsx", ".json"],
  loader: { ".png": "file", ".jpg": "file", ".jpeg": "file", ".webp": "file", ".glb": "file", ".ttf": "file", ".mp3": "file", ".wav": "file", ".ogg": "file" },
  assetNames: "a/[name]-[hash]", define: { __DEV__: "false", "process.env.NODE_ENV": '"production"', "process.env.EXPO_OS": '"web"', global: "window" },
  minify: true, logLevel: "warning", mainFields: ["browser", "module", "main"], absWorkingDir: GRA,
});
fs.writeFileSync(path.join(TMP, "podglad7.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>html,body,#root{margin:0;background:#0b1420}</style></head><body><div id="root"></div><script src="podglad7.js"></script></body></html>`);
const { chromium } = require("playwright");
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 2 });
const p0 = await ctx.newPage(); await p0.goto(`file://${TMP}/podglad7.html#ekstraklasa`); await p0.waitForFunction(() => window.__SCEN, null, { timeout: 120000 });
const wszystkie = await p0.evaluate(() => window.__SCEN); await p0.close();
const wyb = process.argv.find((a) => a.startsWith("--tylko="))?.slice(8).split(",");
// --poziom=id:plansza,id:plansza — kadry meczu w poziomie 1600×734 (§7 WSPOLNE_ZASADY)
const poziom = process.argv.find((a) => a.startsWith("--poziom="))?.slice(9).split(",");
if (poziom) {
  const c2 = await b.newContext({ viewport: { width: 800, height: 367 }, deviceScaleFactor: 2 });
  for (const x of poziom) { const [id, pl, kl, rz] = x.split(":"); const [VW, VH] = rz ? rz.split("x").map(Number) : [800, 367]; const p = await c2.newPage(); await p.setViewportSize({ width: VW, height: VH }); const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
    await p.goto(`file://${TMP}/podglad7.html#${id}:poziom:${pl}:${kl ?? ""}${rz ? `:${rz}` : ""}`); try { await p.waitForFunction(() => window.__GOTOWE, null, { timeout: 180000 }); } catch { bledy.push("timeout"); }
    await p.waitForTimeout(pl === "gol" ? 12000 : 700); /* gol: portret 3D z kreatora renderuje się asynchronicznie */ const png = path.join(TMP, `${id}_${pl}${kl ? "_" + kl : ""}${rz ? "_" + rz : ""}.png`), jpg = path.join(WY, kl ? `klatki/poziom_${pl}_${id}_t${kl}${rz ? "_" + rz : ""}.jpg` : `poziom_${pl}_${id}${rz ? "_" + rz : ""}.jpg`); fs.mkdirSync(path.dirname(jpg), { recursive: true });
    await p.screenshot({ path: png, clip: { x: 0, y: 0, width: VW, height: VH } });
    execFileSync("python3", ["-I", "-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=88, optimize=True)", png, jpg]);
    console.log(`${jpg} ${Math.round(fs.statSync(jpg).size / 1024)} KB${bledy.length ? ` BŁĘDY: ${bledy.join(" | ")}` : ""}`); await p.close(); }
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(0);
}
let zle = 0;
for (const id of wszystkie.filter((x) => !wyb || wyb.includes(x))) {
  const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
  await p.goto(`file://${TMP}/podglad7.html#${id}`);
  try { await p.waitForFunction(() => window.__GOTOWE, null, { timeout: 180000 }); } catch { bledy.push("timeout"); }
  await p.waitForTimeout(700);
  const png = path.join(TMP, `${id}.png`), jpg = path.join(WY, `plansze_${id}.jpg`);
  await p.screenshot({ path: png, clip: { x: 0, y: 0, width: 800, height: 800 } });
  execFileSync("python3", ["-I", "-c", "import sys; from PIL import Image; im=Image.open(sys.argv[1]).convert('RGB'); im.save(sys.argv[2], quality=86, optimize=True)", png, jpg]);
  const kb = Math.round(fs.statSync(jpg).size / 1024);
  console.log(`${jpg} ${kb} KB${bledy.length ? `  BŁĘDY: ${bledy.join(" | ")}` : ""}`); if (bledy.length || kb >= 1024) zle++;
  await p.close();
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
process.exit(zle ? 1 : 0);
