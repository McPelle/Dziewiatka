#!/usr/bin/env node
// Zrzuty telefonu łatki 1.16 (lekki harness, bez expo export): node scripts/latka116/zrzut.mjs <katalog> [prefiks] [sceny,po,przecinku]
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const WY = path.resolve(process.argv[2] ?? "zrzuty_116"), PRE = process.argv[3] ?? "l116_tel_"; fs.mkdirSync(WY, { recursive: true });
const H = fs.mkdtempSync(path.join(WY, ".h116_"));
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.tsx")], bundle: true, outfile: H + "/h.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="h.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const b = await chromium.launch();
const SCENY = [["kz", 390, 844], ["pulpit", 390, 844], ["dzien", 390, 844], ["paski", 360, 300], ["akademia", 390, 844], ["hotseat", 390, 844], ["trening", 390, 844], ["ligi", 390, 844], ["ligaKlub", 390, 844], ["trener", 390, 844]];
const TYLKO = process.argv[4] ? process.argv[4].split(",") : null; // np. akademia,hotseat
for (const [e, w, h] of SCENY.filter(([x]) => !TYLKO || TYLKO.includes(x))) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
  const bl = []; p.on("pageerror", (x) => bl.push(String(x).slice(0, 200)));
  await p.goto(`file://${H}/index.html#e=${e}`, { timeout: 180000 });
  try { await p.waitForFunction(() => window.__gotowe, null, { timeout: 180000 }); } catch { bl.push("timeout"); }
  await p.waitForTimeout(1500);
  if (e === "trener") { await p.getByText(/Konferencja szkoleniowa \(/).first().scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(600); }
  if (e === "ligaKlub") for (const wz of [/^Świętokrzyskie/, /^Klasa B|^Klasa A/, /./, /./]) { // województwo → szczebel → liga → klub (karty wyboru)
    const k = p.locator('[role="button"][aria-label]').filter({ hasText: wz }); const n = await k.count(); if (!n) break; await k.nth(wz.source === "." ? n - 1 : 0).click().catch(() => {}); await p.waitForTimeout(1200); }
  await p.screenshot({ path: path.join(WY, `${PRE}${e}.png`) }); console.log(e, bl.length ? bl.join(" | ") : "ok");
  await ctx.close();
}
await b.close(); fs.rmSync(H, { recursive: true, force: true });
