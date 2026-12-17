#!/usr/bin/env node
// Paczka P9 — zrzuty kontrolne „3D wszędzie” i „żywe konferencje i rozmowy” (iPhone 390×844 i Android 412×915) na szybkim
// podglądzie studia rozmów (esbuild, bez expo export):
//   1. scena na żywo (renderer z fabryki — tryb i nazwa sceny z window.__dzRenderer),
//   2. PONOWNE WEJŚCIE: zrzut ~0,3 s po przeładowaniu — w ramce widać prerender (kadr sceny z poprzedniego wejścia),
//   3. URZĄDZENIE BEZ WebGL (getContext → null): statyczny kadr sceny zamiast pustej ramki.
//   node scripts/paczka-p9/zrzuty.mjs [--profile iphone,android] [--bez-budowy]
// Wynik: <scratchpad>/p9_zrzuty/<profil>_<scena>_{zywa,prerender,bez_webgl}.png + wynik.json
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BUD = katalogRoboczy("studio_grafiki/rozmowy3d_bud"), WY = katalogRoboczy("p9_zrzuty");
if (!process.argv.includes("--bez-budowy") || !fs.existsSync(path.join(BUD, "index.html"))) {
  // ten sam podgląd co studio rozmów (scripts/studio-grafiki/rozmowy3d.mjs buduje go do tego katalogu)
  execFileSync("node", [path.join(GRA, "scripts/studio-grafiki/rozmowy3d.mjs"), "p9_bud", "--poziomy", "1", "--rozmowa", ""], { cwd: GRA, stdio: "inherit" });
}
const { chromium } = playwright();
const srv = await serwer(BUD);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wynik = {};
const BEZ_WEBGL = () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl|webgpu/i.test(String(t)) ? null : o.call(this, t, ...r); }; try { Object.defineProperty(navigator, "gpu", { value: undefined }); } catch { /* */ } };
for (const pr of arg("--profile", "iphone,android").split(",")) {
  for (const sc of ["konferencja", "rozmowa"]) {
    const ctx = await b.newContext({ ...PROFILE[pr].kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 160)));
    const url = `${srv.url}?scena=${sc}&poziom=1`;
    await p.goto(url, { timeout: 120000 }); await p.waitForTimeout(11000);
    const f1 = path.join(WY, `${pr}_${sc}_zywa.png`); await p.screenshot({ path: f1 });
    const diag = await p.evaluate(() => (window.__dzRenderer?.wpisy ?? []).map((w) => ({ nazwa: w.nazwa, tryb: w.tryb, klatki: w.klatki, zgodnosc: w.zgodnosc })));
    const kadry = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dz_kadr_")));
    await p.reload(); await p.waitForTimeout(350);
    const tlo = await p.evaluate(() => [...document.querySelectorAll("div")].some((d) => (d.style.backgroundImage || "").startsWith("url(\"data:image/jpeg")));
    const f2 = path.join(WY, `${pr}_${sc}_prerender.png`); await p.screenshot({ path: f2 });
    await p.addInitScript(BEZ_WEBGL); await p.reload(); await p.waitForTimeout(4000);
    const statyczny = await p.evaluate(() => [...document.querySelectorAll("img")].some((i) => (i.src || "").startsWith("data:image/jpeg")) || [...document.querySelectorAll("div")].some((d) => /data:image\/jpeg/.test(d.style.backgroundImage || "")));
    const f3 = path.join(WY, `${pr}_${sc}_bez_webgl.png`); await p.screenshot({ path: f3 });
    wynik[`${pr}/${sc}`] = { diag, kadry, prerenderWRamce: tlo, statycznyBezWebGL: statyczny, bledy };
    console.log(pr, sc, JSON.stringify(wynik[`${pr}/${sc}`]).slice(0, 400));
    await ctx.close();
  }
}
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
console.log("gotowe:", WY);
