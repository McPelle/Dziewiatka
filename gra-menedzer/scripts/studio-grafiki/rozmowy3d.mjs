#!/usr/bin/env node
// STUDIO ROZMÓW 3D — macierz zrzutów konferencji prasowej i rozmowy z zawodnikiem BEZ kariery (kilka sekund kompilacji):
// szczeble (Ekstraklasa … klasa C) × chwile (plan ogólny, pytanie — usta pytającego i kontakt wzrokowy trenera, odpowiedź —
// zbliżenie trenera z ustami w rytm sylab, reakcja sali po odpowiedzi kontrowersyjnej / przychylnej, unik).
//   node scripts/studio-grafiki/rozmowy3d.mjs [nazwa] [--profil iphone] [--poziomy 1,3,5,7,9] [--rozmowa 1,8] [--bez-budowy --bud katalog]
//   (--bud: gotowy podgląd, np. zbudowany ze starej wersji źródeł — zrzuty „przed”)
// Wynik: <studio_grafiki>/<nazwa>/<profil>/*.png, arkusz.png (miniatury z podpisami), rozmowy3d.json (wywołania/trójkąty
// na klatkę z licznika WebGL i błędy strony).
import { execFileSync } from "node:child_process";
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, odczytRysowania, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "rozmowy3d";
const PR = arg("--profil", "iphone"), pr = PROFILE[PR];
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BUD = path.resolve(arg("--bud", katalogRoboczy("studio_grafiki/rozmowy3d_bud"))), WY = path.join(katalogRoboczy("studio_grafiki"), nazwa, PR);
fs.rmSync(WY, { recursive: true, force: true }); fs.mkdirSync(WY, { recursive: true }); fs.mkdirSync(BUD, { recursive: true });
const POZ = arg("--poziomy", "1,3,5,7,9").split(",").map(Number), ROZ = arg("--rozmowa", "1,8").split(",").filter(Boolean).map(Number);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

if (!process.argv.includes("--bez-budowy")) {
  const P = "scripts/studio-grafiki/podglad";
  execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [`${P}/rozmowy3d.tsx`, "--bundle", "--format=iife", `--outdir=${BUD}`, "--asset-names=a/[name]-[hash]",
    `--alias:react-native=./${P}/react-native.ts`, `--alias:expo-status-bar=./${P}/expo-status-bar.tsx`, `--alias:@react-native/assets-registry/registry=./${P}/assets-registry.ts`,
    "--loader:.png=file", "--loader:.jpg=file", "--loader:.webp=file", "--loader:.mp3=file", "--loader:.ogg=file", "--loader:.glb=file", "--loader:.ttf=file",
    "--loader:.js=jsx", "--jsx=automatic", "--define:__DEV__=false", '--define:process.env.NODE_ENV="production"', "--define:global=window",
    "--resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js,.jsx,.json", "--log-level=error", "--minify"], { cwd: GRA, stdio: "inherit" });
  fs.writeFileSync(path.join(BUD, "index.html"), `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,#root{height:100%;margin:0;background:#070c14}#root{display:flex}</style></head><body><div id="root"></div><script src="rozmowy3d.js"></script></body></html>`);
  log("zbudowano podgląd", BUD);
}
const { chromium } = playwright();
const srv = await serwer(BUD);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wynik = { profil: PR, sceny: {} }, pliki = [];
const PYT = "Trenerze, czy po dzisiejszej porażce posada nie jest zagrożona? Kibice na trybunach nie zostawili na drużynie suchej nitki.";
const ODP = "Rozumiem emocje kibiców. Pracujemy codziennie, w sobotę pokażemy charakter. O posadę się nie boję.";
const scena = async (url, nazwaSc, kroki) => {
  const ctx = await b.newContext({ ...pr.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
  await p.addInitScript(licznikRysowania);
  await p.goto(srv.url + url, { timeout: 120000 });
  await p.waitForFunction(() => !!window.__rozm && document.querySelector("canvas"), null, { timeout: 60000 }).catch(() => bledy.push("brak sceny"));
  await p.waitForTimeout(9000); // modele z Blendera + twarze
  const zrzut = async (n) => { const f = path.join(WY, `${nazwaSc}_${n}.png`); const c = await p.$("canvas"); if (c) { await c.screenshot({ path: f }); pliki.push([f, `${nazwaSc} · ${n}`]); log("📸", nazwaSc, n); } };
  await kroki(p, zrzut);
  wynik.sceny[nazwaSc] = { rysowanie: await odczytRysowania(p, 3000), bledy };
  await ctx.close();
};
for (const poz of POZ) await scena(`?scena=konferencja&poziom=${poz}`, `konf_p${poz}`, async (p, zrzut) => {
  await zrzut("ogolny");
  await p.evaluate((t) => window.__rozm.pytanie(t, "dz:1"), PYT); await p.waitForTimeout(1600); await zrzut("pytanie");
  await p.waitForTimeout(6500);
  await p.evaluate((t) => window.__rozm.odpowiedz(t, -3, false), ODP); await p.waitForTimeout(1400); await zrzut("odpowiedz");
  await p.waitForTimeout(7000); await zrzut("reakcja_szmer");
  if (poz === POZ[0]) { await p.evaluate(() => window.__rozm.odpowiedz("Nie komentuję plotek.", 0, true)); await p.waitForTimeout(2500); await zrzut("unik"); }
});
for (const poz of ROZ) await scena(`?scena=rozmowa&poziom=${poz}`, `rozm_p${poz}`, async (p, zrzut) => {
  await zrzut("slucha");
  await p.evaluate(() => window.__rozm.zawodnik("Trenerze, chciałbym grać więcej. Trenuję na sto procent i czuję, że zasłużyłem na szansę.", -0.1)); await p.waitForTimeout(1500); await zrzut("mowi");
  await p.evaluate(() => window.__rozm.zawodnik("Nie zgadzam się z tym.", -0.7)); await p.waitForTimeout(2500); await zrzut("zly_unik");
});
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "rozmowy3d.json"), JSON.stringify(wynik, null, 1));
if (pliki.length) {
  const kol = 3, sz = 380;
  fs.writeFileSync(path.join(WY, "arkusz.html"), `<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;width:${kol * sz}px">${pliki.map(([f, n]) => `<div style="width:${sz}px;font:12px sans-serif;color:#ccc"><img src="file://${f}" style="width:${sz}px">${n}</div>`).join("")}</body>`);
  const b2 = await chromium.launch(); const a = await b2.newPage({ viewport: { width: kol * sz, height: 400 } });
  await a.goto("file://" + path.join(WY, "arkusz.html")); await a.waitForTimeout(800); await a.screenshot({ path: path.join(WY, "arkusz.png"), fullPage: true }); await b2.close();
}
log(`gotowe: ${WY} (zrzutów ${pliki.length})`, JSON.stringify(Object.fromEntries(Object.entries(wynik.sceny).map(([k, v]) => [k, { ...v.rysowanie, bledy: v.bledy.length }]))));
