#!/usr/bin/env node
// Zrzuty „Banery TV” z kamery TV (DPR 1): bandy/LED, banery na barierce, tablica wyników wg szczebla, czysty stadion UEFA/kadry.
// Liczy też wywołania rysowania i trójkąty (renderer.info) oraz wywołania samych band (siatka „bandy”).
//   node scripts/banery-tv/zrzuty.mjs <wyjście> [--lekka]   (przez kolejkę: bash $S/bin/kolejka.sh ciezka '…')
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const WY = path.resolve(process.argv[2] ?? "zrzuty_banery"); fs.mkdirSync(WY, { recursive: true });
const LEKKA = process.argv.includes("--lekka");
const OPRAWA = process.argv.includes("--oprawa"); // łatka 1.11: oprawa stadionu + ujęcia środka i tunelu (chwila wyjścia drużyn)
const UJECIA = process.argv.find((a) => a.startsWith("--ujecia="))?.slice(9).split(",") ?? ["tv", "zblizenie"];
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
const SCEN = [
  ["ekstraklasa", { sz: "ekstraklasa" }], ["ekstraklasa_gracz", { sz: "ekstraklasa", sponsorzy: 1, nr: 3 }], ["2liga", { sz: "2liga" }],
  ["3liga", { sz: "3liga" }], ["1liga", { sz: "1liga" }], ["4liga", { sz: "4liga" }], ["okregowa", { sz: "okregowa" }], ["klasaA", { sz: "A" }], ["klasaB", { sz: "B" }], ["klasaC", { sz: "C" }],
  ["LM", { sz: "ekstraklasa", mecz: "lm" }], ["LM_playoff", { sz: "ekstraklasa", mecz: "lmpo" }], ["PP_1_4", { sz: "1liga", mecz: "pp" }], ["kadra", { sz: "ekstraklasa", mecz: "kadra" }],
];
const wyb = process.argv.find((a) => a.startsWith("--tylko="))?.slice(8).split(",");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = [];
for (const [id, par] of SCEN.filter(([id]) => !wyb || wyb.includes(id))) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(String(e).slice(0, 200)));
  await p.goto("file://" + H + "/index.html#" + new URLSearchParams({ ...par, ...(LEKKA ? { lekka: 1 } : {}), ...(OPRAWA ? { oprawa: 1, wyj: 9.5 } : {}) }).toString());
  try { await p.waitForFunction(() => window.__dzScena3D || window.__dzAwaria3D, null, { timeout: 120000 }); } catch { console.log("brak sceny", id, bledy.join(" | ")); await ctx.close(); continue; }
  await p.waitForTimeout(5000);
  const w = { id, ...(await p.evaluate(() => window.__dzBandy)), bledy };
  for (const u of UJECIA) {
    await p.evaluate((u) => window.__dzKameraMeczu(u), u); await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(WY, `${id}__${u}.png`) });
  }
  await p.evaluate(() => window.__dzKameraMeczu("tv"));
  w.render = await p.evaluate(() => { const { scena, cam, renderer } = window.__dzScena3D; const inf = renderer.info; inf.autoReset = false; inf.reset(); renderer.render(scena, cam); const r = { wywolania: inf.render.calls, trojkaty: inf.render.triangles }; inf.autoReset = true;
    let bandy = 0; scena.traverse((o) => { if (o.isMesh && (o.name === "bandy" || o.name === "reklamyAtlas")) bandy++; }); return { ...r, siatkiReklam: bandy }; });
  wyniki.push(w);
  console.log(`${id.padEnd(18)} ${String(w.klub).padEnd(28)} ${String(w.rodzaj).padEnd(10)} LED ${w.led ? "tak" : "nie"} | tablica ${w.tablica} | wyw. ${w.render.wywolania}, trójk. ${w.render.trojkaty}, siatki reklam ${w.render.siatkiReklam} | ${w.lista.slice(0, 6).join(" · ")}${bledy.length ? " | BŁĘDY: " + bledy.join(" | ") : ""}`);
  await ctx.close();
}
await b.close();
fs.writeFileSync(path.join(WY, "wyniki.json"), JSON.stringify(wyniki, null, 1));
const zle = wyniki.filter((w) => w.bledy.length);
if (zle.length) { console.log(`BŁĘDY STRONY: ${zle.length} scen`); process.exit(1); }
