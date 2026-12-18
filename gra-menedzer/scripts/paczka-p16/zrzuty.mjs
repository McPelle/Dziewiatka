#!/usr/bin/env node
// Paczka P16 — zrzuty scen rozmów 3D (rozmowa z zawodnikiem, konferencja, szatnia przed meczem) w trybie WebGL albo WebGPU
// (dz_renderer), na lekkim podglądzie (esbuild, bez expo export). Zrzut w trakcie wypowiedzi (usta w rytm głosu) + diagnostyka fabryki
// (tryb faktyczny, przejścia na WebGL, materiały blokujące WebGPU).
//   node scripts/paczka-p16/zrzuty.mjs <wyjście> [--bud katalog] [--bez-budowy] [--tryb webgl|webgpu] [--profile iphone,android] [--sceny rozmowa,konferencja,szatnia] [--lekka] [--wezly-webgl2]
//   --wezly-webgl2: tryb webgpu z backendem WebGL2 three/webgpu (te same porty TSL; headless nie odczyta płótna WebGPU)
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const WY = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : katalogRoboczy("p16_zrzuty"));
const BUD = path.resolve(arg("--bud", katalogRoboczy("p16_bud"))), TRYB = arg("--tryb", "webgl");
fs.mkdirSync(WY, { recursive: true }); fs.mkdirSync(BUD, { recursive: true });
const html = (js) => `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="${js}"></script></body></html>`;
if (!process.argv.includes("--bez-budowy")) {
  const P = "scripts/studio-grafiki/podglad";
  for (const wej of [`${P}/rozmowy3d.tsx`, "scripts/paczka-p9/podglad.tsx"]) {
    execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [wej, "--bundle", "--format=iife", `--outdir=${BUD}`, "--asset-names=a/[name]-[hash]", "--chunk-names=c/[name]-[hash]",
      `--alias:react-native=./${P}/react-native.ts`, `--alias:expo-status-bar=./${P}/expo-status-bar.tsx`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
      "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.mp3=file", "--loader:.ogg=file", "--loader:.glb=file", "--loader:.ttf=file",
      "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
      "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error", "--minify"], { cwd: GRA, stdio: "inherit" });
  }
  fs.writeFileSync(path.join(BUD, "rozmowy.html"), html("rozmowy3d.js")); fs.writeFileSync(path.join(BUD, "szatnia.html"), html("podglad.js"));
  if (!fs.existsSync(path.join(BUD, "stan.json"))) execFileSync("npx", ["tsx", "scripts/paczka-p16/stan.ts", path.join(BUD, "stan.json")], { cwd: GRA, stdio: "inherit" });
  if (fs.existsSync(path.join(GRA, "public3d"))) { fs.rmSync(path.join(BUD, "3d"), { recursive: true, force: true }); fs.cpSync(path.join(GRA, "public3d"), path.join(BUD, "3d"), { recursive: true }); }
}
const pw = playwright();
const ARG_WEBGPU = ["--enable-unsafe-webgpu", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--use-webgpu-adapter=swiftshader", "--disable-vulkan-surface", "--ignore-gpu-blocklist"];
let b = null;
for (const channel of TRYB === "webgpu" ? ["chromium", undefined] : [undefined]) { try { b = await pw.chromium.launch({ headless: true, channel, args: [...ARGUMENTY_GL, ...(TRYB === "webgpu" ? ARG_WEBGPU : [])] }); break; } catch (e) { console.log("launch", channel, String(e).slice(0, 100)); } }
const srv = await serwer(BUD);
const wynik = {};
// kadr płótna z wnętrza klatki (zrzut ekranu headless nie pokazuje płótna WebGPU): rAF zarejestrowany po pętli sceny → toDataURL
const kadrPlotna = async (p, plik) => {
  const url = await p.evaluate(() => window.__dzRenderer?.kadr?.() ?? null) ?? await p.evaluate(() => new Promise((ok) => { let n = 0, k0 = -1; const kl = () => (window.__dzRenderer?.wpisy ?? []).filter((w) => w.zywy).reduce((a, w) => a + w.klatki, 0);
    const f = () => { const k = kl(); if (++n < 240 && (n < 3 || k === k0)) { k0 = k; requestAnimationFrame(f); return; } const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0]; try { ok(c ? c.toDataURL("image/png") : null); } catch { ok(null); } }; requestAnimationFrame(f); setTimeout(() => ok(null), 5000); }));
  if (url) fs.writeFileSync(plik, Buffer.from(url.split(",")[1], "base64")); return !!url;
};
const SCENY = arg("--sceny", "rozmowa,konferencja,szatnia").split(",");
for (const pr of arg("--profile", "iphone,android").split(",")) {
  for (const sc of SCENY) {
    const ctx = await b.newContext({ ...PROFILE[pr].kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
    const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200))); p.on("console", (m) => { if (m.type() === "error" || /webgpu|TSL|NodeMaterial/i.test(m.text())) bledy.push("konsola: " + m.text().slice(0, 200)); });
    await p.addInitScript(([t, l, gl2]) => { try { localStorage.setItem("dz_renderer", t); if (l) localStorage.setItem("dz_lekka", "1"); if (gl2) localStorage.setItem("dz_webgpu_backend", "webgl2"); } catch { /* */ } }, [TRYB, process.argv.includes("--lekka"), process.argv.includes("--wezly-webgl2")]);
    const url = sc === "szatnia" ? `${srv.url}szatnia.html?scena=szatnia` : `${srv.url}rozmowy.html?scena=${sc}&poziom=1`;
    await p.goto(url, { timeout: 120000 }); await p.waitForTimeout(12000);
    const r = { zywa: path.join(WY, `${pr}_${sc}_zywa.png`) }; await p.screenshot({ path: r.zywa });
    await p.evaluate((sc) => {
      const w = window;
      if (sc === "rozmowa") w.__rozm.zawodnik("Trenerze, chcę grać więcej. Pracuję na każdym treningu i czuję, że zasłużyłem na szansę.", -0.2);
      else if (sc === "konferencja") w.__rozm.odpowiedz("Rozumiem emocje kibiców. Pracujemy codziennie, w sobotę pokażemy charakter.", 0, false);
      else w.__p9.mow("Trenerze, jesteśmy gotowi. Dziś pokażemy, na co nas stać, od pierwszej minuty!", "zawodnik", w.__p9z[3]);
    }, sc);
    await p.waitForTimeout(2300); r.mowa = path.join(WY, `${pr}_${sc}_mowa.png`); await p.screenshot({ path: r.mowa });
    r.plotno = path.join(WY, `${pr}_${sc}_plotno.png`); r.plotnoOk = await kadrPlotna(p, r.plotno);
    r.diag = await p.evaluate(() => (window.__dzRenderer?.wpisy ?? []).map((w) => ({ nazwa: w.nazwa, tryb: w.tryb, klatki: w.klatki, zgodnosc: w.zgodnosc, przelaczenia: w.przelaczenia, blokujace: w.blokujace })));
    r.bledy = bledy.slice(0, 12); wynik[`${pr}/${sc}`] = r;
    console.log(pr, sc, JSON.stringify({ diag: r.diag.map((d) => ({ ...d, blokujace: d.blokujace?.length })), bledy: r.bledy.length }).slice(0, 500));
    await ctx.close();
  }
}
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "wynik.json"), JSON.stringify(wynik, null, 1));
console.log("gotowe:", WY);
