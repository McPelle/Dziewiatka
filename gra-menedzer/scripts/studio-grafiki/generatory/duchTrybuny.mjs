#!/usr/bin/env node
// Studio grafiki — DUCH NOWEJ TRYBUNY W 3D (prawdziwy Stadion3DWidok z prop `duch`, profil iPhone): dla kilku klubów różnych
// szczebli zrzut ducha (zielony = wolne miejsce), PRAWDZIWE przeciągnięcie palcem w scenie (pointer na bryle → nowe położenie,
// kamera nie może się wtedy obracać), wymuszenie kolizji z boiskiem (czerwony) i zrzut. Kod 1, gdy przeciąganie nie działa,
// duch nie zmienia koloru albo scena nie ruszyła.
//   node scripts/studio-grafiki/generatory/duchTrybuny.mjs <wyjście> [--kluby "Lech Poznań:1:42837,Karkonosze Jelenia Góra:4:1558"]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "duch_trybuny"); fs.mkdirSync(WY, { recursive: true });
const kluby = arg("--kluby", "Lech Poznań:1:42837,Wisła Płock:1:15004,Karkonosze Jelenia Góra:4:1558,Orzeł Wierzbica:8:600").split(",").map((x) => { const [klub, poziom, poj] = x.split(":"); return { klub, poziom: +poziom, poj: +poj, moj: 1, duch: 1, sponsorzy: 1, kolejka: 2 }; });
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
const stub = { name: "stub", setup(b) { b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" })); b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" })); } };
await esbuild.build({ entryPoints: [path.join(TU, "stadiony/harness.tsx")], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PROFILE } = await import("../../studio-meczu/urzadzenia.mjs");
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const wyniki = []; let zle = 0;
for (const k of kluby) {
  const ctx = await b.newContext({ ...PROFILE.iphone.kontekst, deviceScaleFactor: 2 }); const p = await ctx.newPage(); const err = []; p.on("pageerror", (e) => err.push(e.message));
  const nazwa = k.klub.replace(/[^\p{L}\p{N}]+/gu, "_"); const w = { klub: k.klub, bledy: [] };
  try {
    await p.goto("file://" + H + "/index.html#" + new URLSearchParams(Object.entries(k).map(([a, v]) => [a, String(v)])).toString());
    await p.waitForFunction(() => window.__dzZwiedzanie && window.__dzRzut && window.__dzDuch, null, { timeout: 90000 });
    await p.evaluate(() => window.__dzZwiedzanie.przelec("ptak")); await p.waitForTimeout(5000);
    const c = await p.$("canvas"); await c.screenshot({ path: path.join(WY, `${nazwa}_1_duch.png`) });
    const d0 = await p.evaluate(() => ({ ...window.__dzDuch.poz, ok: window.__dzDuch.ok })); w.start = d0;
    // prawdziwe przeciągnięcie palcem (pointer): od środka ducha o ~12 m w bok
    const a = await p.evaluate(({ x, z }) => window.__dzRzut(x, 1, z), d0), b2 = await p.evaluate(({ x, z }) => window.__dzRzut(x + 12, 1, z), d0);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(b2.x, b2.y, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(1500);
    const d1 = await p.evaluate(() => ({ ...window.__dzDuch.poz, ok: window.__dzDuch.ok })); w.poPrzeciagnieciu = d1;
    if (Math.abs(d1.x - d0.x) < 4) w.bledy.push("przeciąganie ducha palcem nie przesuwa bryły");
    await c.screenshot({ path: path.join(WY, `${nazwa}_2_przeciagniety.png`) });
    await p.evaluate(() => window.__dzDuch.ustaw({ x: 0, z: 20, rot: 0 })); await p.waitForTimeout(1500); // na boisko
    const d2 = await p.evaluate(() => ({ ok: window.__dzDuch.ok, bledy: window.__dzDuch.bledy })); w.naBoisku = d2;
    if (d2.ok) w.bledy.push("duch na boisku nie jest oznaczony jako kolizja");
    await c.screenshot({ path: path.join(WY, `${nazwa}_3_kolizja.png`) });
    await p.evaluate(() => window.__dzZwiedzanie.przelec("bramka")); await p.waitForTimeout(4000); await c.screenshot({ path: path.join(WY, `${nazwa}_4_bramka_siatka.png`) });
    await p.evaluate(() => window.__dzZwiedzanie.przelec("glowna")); await p.waitForTimeout(4000); await c.screenshot({ path: path.join(WY, `${nazwa}_5_trybuna_glowna.png`) });
  } catch (e) { w.bledy.push("scena: " + String(e.message ?? e).slice(0, 100)); }
  if (err.length) w.bledy.push("konsola: " + err.slice(0, 2).join(" | "));
  if (w.bledy.length) zle++; wyniki.push(w); console.log(`${w.bledy.length ? "BŁĄD" : "ok  "} ${k.klub}: start ${JSON.stringify(w.start)} → ${JSON.stringify(w.poPrzeciagnieciu)} · boisko: ${w.naBoisku?.bledy?.[0] ?? "?"} ${w.bledy.join("; ")}`);
  await ctx.close();
}
await b.close(); fs.writeFileSync(path.join(WY, "duch.json"), JSON.stringify(wyniki, null, 1));
console.log(`\nDUCH TRYBUNY: ${wyniki.length} klubów, z błędami: ${zle} → ${WY}`); process.exit(zle ? 1 : 0);
