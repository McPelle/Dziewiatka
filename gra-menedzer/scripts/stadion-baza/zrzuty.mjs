#!/usr/bin/env node
// Studio grafiki paczki „Stadion i baza”: macierz ujęć stadionu (mini-miasto, otoczenie niższych lig) i ośrodka treningowego
// (siatki, sprzęt wg szczebla) na prawdziwych komponentach gry + pomiar wydajności na 3 profilach (studio-meczu/urzadzenia.mjs).
//   node scripts/stadion-baza/zrzuty.mjs <wyjście> [--tylko stadion,osrodek] [--pomiar] [--bez-zrzutow] [--profile iphone,android,desktop] [--src <migawka>] [--klub "Legia Warszawa,Lech Poznań"] [--ujecia dachRog,cienRog]
// Esbuild harnessu (bez buildu expo) → Playwright po kolei (jedna przeglądarka naraz) → PNG + arkusz.jpg + pomiar.json.
// Uruchamiaj przez kolejkę ciężkich poleceń: flock $S/ciezkie.lock -c 'node scripts/stadion-baza/zrzuty.mjs …'
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import * as esbuild from "esbuild";
import { PROFILE, ARGUMENTY_GL, licznikRysowania, odczytRysowania, statyKlatek, playwright } from "../studio-meczu/urzadzenia.mjs";
const require = createRequire(import.meta.url); void require;
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "zrzuty_stadion_baza"); fs.mkdirSync(WY, { recursive: true });
const TYLKO = arg("--tylko", "stadion,osrodek").split(","), POMIAR = process.argv.includes("--pomiar"), BEZ = process.argv.includes("--bez-zrzutow");
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
// `--src <katalog z kopią src>`: zrzuty „przed” na migawce źródeł (harness kopiowany obok, importy ../../src trafiają w migawkę)
let WEJ = path.join(TU, "harness.tsx");
const SRC = arg("--src"); if (SRC) { const kat = path.join(SRC, "scripts/stadion-baza"); fs.mkdirSync(kat, { recursive: true }); WEJ = path.join(kat, "harness.tsx"); fs.copyFileSync(path.join(TU, "harness.tsx"), WEJ); }
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [WEJ], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');

// ——— macierz ujęć ———
const STADIONY = [
  ["E_Lech", "tryb=stadion&klub=Lech Poznań"], ["E_Rakow_obiekty", "tryb=stadion&klub=Raków Częstochowa&obiekty=parking:3,sklep:3,gastronomia:4,kasy:3,toalety:3,strefaKibica:2"],
  ["I_Ruch", "tryb=stadion&klub=Ruch Chorzów"], ["III_liga", "tryb=stadion&poziom=4"], ["IV_liga", "tryb=stadion&poziom=5"],
  ["okregowka", "tryb=stadion&poziom=6"], ["klasaA", "tryb=stadion&poziom=7"], ["klasaB", "tryb=stadion&poziom=8"], ["klasaC", "tryb=stadion&poziom=9"],
];
const UJ_STADIONU = arg("--ujecia", "ptak,rog,wejscie,szatnie").split(","); // także: dachRog (róg dachu z murawy), cienRog (cień rogu z góry)
if (arg("--klub")) STADIONY.splice(0, STADIONY.length, ...arg("--klub").split(",").map((k) => [k.replace(/\s+/g, "_"), `tryb=stadion&klub=${k}`]));
const OSRODKI = [["osr_klasaC", "tryb=osrodek&poziom=9&baza=0"], ["osr_klasaA", "tryb=osrodek&poziom=7&baza=1"], ["osr_IVliga", "tryb=osrodek&poziom=5&baza=2"],
  ["osr_IIIliga_siatka", "tryb=osrodek&poziom=4&baza=3&siatka=heks,barwy,box"], ["osr_Ekstraklasa", "tryb=osrodek&poziom=1&baza=5&akademia=5"]];
const SCENY = [];
if (TYLKO.includes("stadion")) for (const [id, h] of STADIONY) for (const uj of UJ_STADIONU) SCENY.push({ id: `${id}_${uj}`, h, uj, rodz: "stadion" });
if (TYLKO.includes("osrodek")) for (const [id, h] of OSRODKI) for (const uj of ["calosc", "boisko"]) SCENY.push({ id: `${id}_${uj}`, h, uj, rodz: "osrodek" });

const { chromium } = playwright();
const start = () => chromium.launch({ args: ARGUMENTY_GL });
/** Własne ujęcie (dopisane do listy zwiedzania): wysoko z narożnika i nisko przy wejściu (mini-miasto). */
async function ujecie(p, uj) {
  await p.evaluate(({ uj, pora }) => {
    const z = window.__dzZwiedzanie; if (!z) return;
    if (pora) z.pora(pora); // --pora wieczor|noc
    if (!z.ujecia.find((u) => u.klucz === uj)) {
      const V = z.ujecia[0].poz.constructor, mm = window.__dzScena3D?.stad?.grupa?.userData?.miniMiasto;
      if (uj === "rog") z.ujecia.push({ klucz: "rog", nazwa: "", opis: "", poz: new V(118, 40, 100), cel: new V(0, 0, 0) });
      // stały zestaw do porównania ze zdjęciem: z góry, z trybuny głównej, z kamery TV, od ulicy przy trybunie głównej i z rogu za trybuną N
      const ZESTAW = { gora: [0, 300, 70, 0, 0, 0], bryla: [185, 85, 175, 0, 5, 0], trybuna: [58, 9, 45, -30, 7, -30], tv: [0, 24, 62, 0, 2, -14], ulica: [35, 9, 135, -10, 9, 40], rogBl: [-20, 14, -12, -57, 5, -42], tyl: [-95, 8, -150, -40, 13, -60], zachod: [-165, 34, 120, 0, 8, 0] };
      if (ZESTAW[uj]) { const q = ZESTAW[uj]; z.ujecia.push({ klucz: uj, nazwa: "", opis: "", poz: new V(q[0], q[1], q[2]), cel: new V(q[3], q[4], q[5]) }); }
      if (uj === "dachRog") z.ujecia.push({ klucz: uj, nazwa: "", opis: "", poz: new V(-5, 6, -5), cel: new V(75, 24, 52) });
      if (uj === "cienRog") z.ujecia.push({ klucz: uj, nazwa: "", opis: "", poz: new V(0, 95, 20), cel: new V(45, 0, 25) });
      if (uj === "wejscie" && !z.ujecia.some((q) => q.klucz === "wejscie")) { const w = mm?.wejscie ?? { x: -40, z: 70, kx: 0, kz: 1 }; z.ujecia.push({ klucz: "wejscie", nazwa: "", opis: "", poz: new V(w.x + w.kx * 34 + 10, 13, w.z + w.kz * 34), cel: new V(w.x, 1, w.z) }); }
    }
    if (uj === "zblizenie") { z.reset(); let n = 0; const t = setInterval(() => { z.przybliz(0.62); if (++n > 7) clearInterval(t); }, 350); return; } // gracz: osiem razy „+” od widoku startowego
    if (uj === "spacer") { z.reset(); z.spacer(true); return; }
    z.przelec(uj);
  }, { uj, pora: arg("--pora", "") });
}
const wyn = [], pomiar = [];
let b = await start();
const nowa = async (prof) => { if (!b.isConnected()) b = await start(); const ctx = await b.newContext({ ...PROFILE[prof].kontekst, ...(prof === "iphone" ? { deviceScaleFactor: 2 } : {}) }); const p = await ctx.newPage(); return { ctx, p }; };
const otworz = async (p, sc, err) => {
  await p.addInitScript(() => { localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_test_godz", "13"); });
  try { await p.goto("file://" + H + "/index.html#" + sc.h, { timeout: 180000 }); } catch (e) { err.push("goto: " + e.message.slice(0, 60)); }
  if (sc.rodz === "osrodek") { await p.waitForFunction(() => window.__dzOsrodek || document.querySelector("canvas"), null, { timeout: 90000 }).catch(() => err.push("czas")); await p.waitForTimeout(3000); }
  else { await p.waitForFunction(() => window.__dzZwiedzanie || window.__dzAwaria3D, null, { timeout: 120000 }).catch(() => err.push("czas")); await p.waitForTimeout(3500); }
};
if (!BEZ) for (const sc of SCENY) {
  const { ctx, p } = await nowa("iphone"); const err = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 160)); });
  await otworz(p, sc, err);
  try {
    if (sc.rodz === "osrodek") { if (sc.uj !== "calosc") await p.evaluate((u) => window.__dzOsrodek?.ujecie(u), sc.uj); await p.waitForTimeout(3500); }
    else { await ujecie(p, sc.uj); await p.waitForTimeout(4500); await p.waitForFunction(() => !window.__dzZwiedzanie?.info?.().przelot, null, { timeout: 60000 }).catch(() => err.push("przelot trwa")); await p.waitForTimeout(700); /* wolny komputer: zdjęcie dopiero po przelocie */ }
  } catch (e) { err.push("ujecie: " + e.message.slice(0, 80)); }
  const plik = path.join(WY, sc.id + ".png");
  const info = await p.evaluate(() => ({ klub: window.__dzKlub, osr: window.__dzOsrodek?.info?.() ?? null, mm: window.__dzScena3D?.stad?.grupa?.userData?.miniMiasto?.stat ?? null })).catch(() => null);
  try { const el = await p.$("canvas"); if (el && sc.rodz !== "osrodek") await el.screenshot({ path: plik }); else await p.screenshot({ path: plik, fullPage: sc.rodz === "osrodek" }); } catch (e) { err.push("zrzut: " + e.message.slice(0, 60)); }
  wyn.push({ ...sc, plik, info, bledy: err.slice(0, 4) }); console.log(sc.id, info ? JSON.stringify(info).slice(0, 220) : "", err.length ? "BŁĘDY: " + err.slice(0, 2).join(" | ") : "ok");
  await ctx.close().catch(() => {});
}
// ——— pomiar wydajności: 3 profile × (stadion Ekstraklasy z mini-miastem, IV liga, klasa B, ośrodek Ekstraklasy) + 3 wejścia/wyjścia ———
if (POMIAR) {
  const PROF = arg("--profile", "desktop,iphone,android").split(",");
  const CELE = arg("--klub") ? STADIONY.map((x) => [x[0], x[1], "stadion"]) : [["E_Rakow_obiekty", STADIONY[1][1], "stadion"], ["IV_liga", STADIONY[4][1], "stadion"], ["klasaB", STADIONY[7][1], "stadion"], ["osr_Ekstraklasa", OSRODKI[4][1], "osrodek"]];
  for (const prof of PROF) for (const [id, h, rodz] of CELE) {
    const { ctx, p } = await nowa(prof); const err = [];
    await p.addInitScript(licznikRysowania);
    const cdp = await ctx.newCDPSession(p); if (PROFILE[prof].cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: PROFILE[prof].cpu });
    const sterta = []; const t0 = Date.now();
    for (let wej = 0; wej < 3; wej++) { // 3 wejścia/wyjścia: przeładowanie sceny (komponent odmontowany → dispose)
      await otworz(p, { h: h + "&wej=" + wej, rodz }, err);
      sterta.push(await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null).catch(() => null));
    }
    const czasy = await p.evaluate(() => new Promise((r) => { const c = []; let o = performance.now(); const f = (t) => { c.push(t - o); o = t; if (c.length < 150) requestAnimationFrame(f); else r(c); }; requestAnimationFrame(f); setTimeout(() => r(c), 25000); })).catch(() => []);
    const rys = await odczytRysowania(p, 3000).catch(() => null);
    const wynik = { profil: prof, scena: id, ...statyKlatek(czasy, PROFILE[prof].budzetMs), ...rys, sterta_MB: sterta, czas_s: Math.round((Date.now() - t0) / 1000), mm: await p.evaluate(() => window.__dzScena3D?.stad?.grupa?.userData?.miniMiasto?.stat ?? null).catch(() => null), bledy: err.slice(0, 3) };
    pomiar.push(wynik); console.log("POMIAR", JSON.stringify(wynik));
    await ctx.close().catch(() => {});
  }
  fs.writeFileSync(path.join(WY, "pomiar.json"), JSON.stringify(pomiar, null, 1));
}
await b.close();
if (!BEZ) {
  fs.writeFileSync(path.join(WY, "zrzuty.json"), JSON.stringify(wyn, null, 1));
  if (spawnSync("montage", ["-version"]).status === 0) spawnSync("montage", [...wyn.map((w) => w.plik).filter((f) => fs.existsSync(f)), "-tile", "4x", "-geometry", "300x+4+4", "-background", "#0b1622", path.join(WY, "arkusz.jpg")]);
}
fs.rmSync(H, { recursive: true, force: true });
console.log("Wynik:", WY);
