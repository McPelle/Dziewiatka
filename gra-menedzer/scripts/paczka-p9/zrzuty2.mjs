#!/usr/bin/env node
// Paczka P9 (runda 2) — zrzuty kontrolne pozostałych scen na fabryce (iPhone / Android) na lekkim podglądzie (esbuild, bez expo export):
// scena na żywo (tryb renderera z window.__dzRenderer), ponowne wejście (prerender — kadr w ramce), urządzenie bez WebGL (statyczny kadr).
// Szatnia: trener i zawodnik mówią przez prawdziwy mow() — zrzut w trakcie wypowiedzi (usta w rytm sylab).
//   node scripts/paczka-p9/zrzuty2.mjs [--profile iphone,android] [--sceny szatnia,przerwa,…] [--bez-budowy]
// Wynik: <scratchpad>/p9_zrzuty2/<profil>_<scena>_{zywa,mowa,prerender,bez_webgl}.png + wynik.json
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BUD = katalogRoboczy("p9r2/bud"), WY = katalogRoboczy("p9_zrzuty2");
if (!process.argv.includes("--bez-budowy") || !fs.existsSync(path.join(BUD, "podglad.js"))) {
  const P = "scripts/studio-grafiki/podglad";
  execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), ["scripts/paczka-p9/podglad.tsx", "--bundle", "--format=iife", `--outdir=${BUD}`, "--asset-names=a/[name]-[hash]",
    `--alias:react-native=./${P}/react-native.ts`, `--alias:expo-status-bar=./${P}/expo-status-bar.tsx`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
    "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.mp3=file", "--loader:.ogg=file", "--loader:.glb=file", "--loader:.ttf=file",
    "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
    "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error", "--minify"], { cwd: GRA, stdio: "inherit" });
  fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="podglad.js"></script></body></html>`);
}
if (!fs.existsSync(path.join(BUD, "stan.json"))) throw new Error("brak stan.json (stan gry z silnika) w " + BUD);
const { chromium } = playwright();
const srv = await serwer(BUD);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wynik = {};
const BEZ_WEBGL = () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl|webgpu/i.test(String(t)) ? null : o.call(this, t, ...r); }; try { Object.defineProperty(navigator, "gpu", { value: undefined }); } catch { /* */ } };
const SCENY = arg("--sceny", "szatnia,przerwa,mistrz,puchar,feta,gablota,losowanie,osrodek,baza,cwiczenia,biuro,menu,murawa").split(",");
for (const pr of arg("--profile", "iphone,android").split(",")) {
  for (const sc of SCENY) {
    const ctx = await b.newContext({ ...PROFILE[pr].kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 160)));
    await p.goto(`${srv.url}?scena=${sc}${sc === "przerwa" ? "&mowa=ochrzan" : ""}`, { timeout: 120000 }); await p.waitForTimeout(sc === "menu" || sc === "biuro" ? 9000 : 12000);
    const r = {};
    r.zywa = path.join(WY, `${pr}_${sc}_zywa.png`); await p.screenshot({ path: r.zywa });
    if (sc === "szatnia") { // mowa zawodnika (po id), potem trenera — zrzut w trakcie
      await p.evaluate(() => { const id = window.__p9z[3]; window.__p9.mow("Trenerze, jesteśmy gotowi. Dziś pokażemy, na co nas stać, od pierwszej minuty!", "zawodnik", id); });
      await p.waitForTimeout(2200); r.mowa = path.join(WY, `${pr}_${sc}_mowa.png`); await p.screenshot({ path: r.mowa });
    }
    r.diag = await p.evaluate(() => (window.__dzRenderer?.wpisy ?? []).map((w) => ({ nazwa: w.nazwa, tryb: w.tryb, klatki: w.klatki })));
    await p.reload(); await p.waitForTimeout(900);
    r.prerenderWRamce = await p.evaluate(() => [...document.querySelectorAll("div")].some((d) => (d.style.backgroundImage || "").startsWith("url(\"data:image/jpeg")));
    r.prerender = path.join(WY, `${pr}_${sc}_prerender.png`); await p.screenshot({ path: r.prerender });
    if (pr === "iphone") {
      await p.addInitScript(BEZ_WEBGL); await p.reload(); await p.waitForTimeout(4000);
      r.statycznyBezWebGL = await p.evaluate(() => [...document.querySelectorAll("img")].some((i) => (i.src || "").startsWith("data:image/jpeg")) || [...document.querySelectorAll("div")].some((d) => /data:image\/jpeg/.test(d.style.backgroundImage || "")));
      r.bez_webgl = path.join(WY, `${pr}_${sc}_bez_webgl.png`); await p.screenshot({ path: r.bez_webgl });
    }
    r.bledy = bledy; wynik[`${pr}/${sc}`] = r;
    console.log(pr, sc, JSON.stringify({ diag: r.diag, pre: r.prerenderWRamce, stat: r.statycznyBezWebGL, bledy }).slice(0, 300));
    await ctx.close();
  }
}
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
console.log("gotowe:", WY);
