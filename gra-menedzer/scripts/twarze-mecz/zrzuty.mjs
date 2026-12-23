#!/usr/bin/env node
// Twarze w meczu — zrzuty zbliżeń TV z każdą emocją (iPhone 390×844, DPR 2), przed/po, portrety, plan ogólny (LOD) i koszt.
//   node scripts/twarze-mecz/zrzuty.mjs [--warianty przed,po] [--przed-src katalog] [--tylko emocje|osoby|lod]
// „przed”: ten sam podgląd zbudowany z kopii plików sprzed zmian (twarzModelu.ts, zawodnik3d.ts) — katalog --przed-src
// (domyślnie <scratch>/twarze_mecz/przed_src); „po”: bieżący kod. Wynik: <scratch>/twarze_mecz/<wariant>/*.png + wyniki.json.
// Arkusz porównawczy: python3 scripts/twarze-mecz/arkusz.py
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const TU = path.dirname(fileURLToPath(import.meta.url)), GRA = path.resolve(TU, "../..");
// katalog roboczy: TWARZE_MECZ_TMP albo ZRZUTY_DIR/twarze_mecz, domyślnie scripts/regresja/robocze (poza repo — .gitignore)
const TMP = process.env.TWARZE_MECZ_TMP || path.join(process.env.ZRZUTY_DIR || path.join(GRA, "scripts/regresja/robocze"), "twarze_mecz"); void os;
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WARIANTY = arg("--warianty", "przed,po").split(",");
const PRZED_SRC = path.resolve(arg("--przed-src", path.join(TMP, "przed_src")));
const TYLKO = arg("--tylko", "emocje,osoby,lod").split(",");
const SCENY = arg("--sceny", ""); // np. 04_gol,13_bramkarz — tylko te zbliżenia
fs.mkdirSync(TMP, { recursive: true });

/** Scenariusze zbliżeń: [plik, osoba, emocja po, emocja przed (jak ustawiał ją Mecz3D przed zmianą), opcje, opis]. */
export const EMOCJE = [
  ["01_spokoj", 0, "neutralna", "neutralna", { pilka: "dol" }, "spokój — wzrok na piłce"],
  ["02_wzrok_lewo", 0, "neutralna", "neutralna", { pilka: "lewo" }, "wzrok za piłką (w lewo)"],
  ["03_mrugniecie", 0, "neutralna", "neutralna", { mrug: true }, "mrugnięcie"],
  ["04_gol", 0, "gol", "gol", {}, "gol — strzelec"],
  ["05_cieszynka", 0, "krzyk", "krzyk", {}, "cieszynka — krzyk do trybun"],
  ["06_radosc", 1, "radosc", "radosc", {}, "radość kolegi"],
  ["07_kartka", 1, "kartka", "kartka", {}, "kartka — złość, protest"],
  ["08_frustracja", 0, "frustracja", "porazka", {}, "zmarnowana okazja — frustracja"],
  ["09_rozpacz", 2, "rozpacz", "porazka", {}, "stracony gol — rozpacz"],
  ["10_zmeczenie", 1, "zmeczenie", "zmeczenie", { zmeczenie: 0.9, wysilek: 0.85 }, "90. minuta — zmęczenie, zadyszka, pot"],
  ["11_bol", 2, "bol", "bol", {}, "kontuzja — ból"],
  ["12_skupienie", 0, "skupienie", "skupienie", { pilka: "dol" }, "przed karnym — skupienie"],
  ["13_bramkarz", 3, "skupienie", "skupienie", { pilka: "prawo" }, "bramkarz — śledzi piłkę"],
  ["14_sedzia", 4, "zlosc", "kartka", { pilka: "lewo" }, "sędzia — stanowczość przy kartce"],
  ["15_trener", 5, "krzyk", "krzyk", { pilka: "lewo", bok: 0.5 }, "trener przy linii — krzyk"],
  ["16_trener_frustracja", 5, "frustracja", "porazka", {}, "trener — pudło swojego zawodnika"],
];

const OUT = (w) => { const d = path.join(TMP, w); fs.mkdirSync(d, { recursive: true }); return d; };
async function zbuduj(wariant) {
  const js = path.join(TMP, `twarze_${wariant}.js`);
  const plugins = [{ name: "zaslepka-wizerunku", setup(b) { b.onResolve({ filter: /wizerunek\/wizerunek3d$/ }, () => ({ path: "wizerunek3d", namespace: "zaslepka" })); b.onLoad({ filter: /.*/, namespace: "zaslepka" }, () => ({ contents: "export function nalozWizerunekNaModel() { return false; }", loader: "js" })); } }];
  if (wariant === "przed") plugins.push({ name: "przed", setup(b) {
    // pliki sprzed zmian twarzy (kopie w PRZED_SRC): twarz, postać, kołnierz koszulki (pilkarzModel), karty włosów
    for (const rel of ["twarzModelu.ts", "zawodnik3d.ts", "pilkarzModel.ts", "wlosy/wlosyModelu.ts"]) {
      const n = path.basename(rel), cel = path.join(GRA, "src/ui/three", rel), kopia = path.join(PRZED_SRC, n);
      if (!fs.existsSync(kopia)) { if (n === "twarzModelu.ts" || n === "zawodnik3d.ts") throw new Error("brak kopii " + kopia); continue; }
      b.onLoad({ filter: new RegExp(n.replace(".", "\\.") + "$") }, (a) => a.path === cel ? { contents: fs.readFileSync(kopia, "utf8"), loader: "ts", resolveDir: path.dirname(cel) } : undefined);
    }
  } });
  await require(path.join(GRA, "node_modules/esbuild")).build({ entryPoints: [path.join(TU, "podglad/twarze.ts")], bundle: true, format: "iife", outfile: js, absWorkingDir: GRA, logLevel: "error",
    loader: { ".png": "dataurl", ".jpg": "dataurl", ".webp": "dataurl", ".json": "json" }, plugins });
  const html = path.join(TMP, `twarze_${wariant}.html`);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body><script src="twarze_${wariant}.js"></script>`);
  return html;
}

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
const wyniki = {};
try {
  for (const w of WARIANTY) {
    const html = await zbuduj(w), out = OUT(w);
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
    const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message)); p.on("console", (m) => m.type() === "error" && bledy.push(m.text()));
    await p.goto("file://" + html); await p.waitForFunction(() => window.gotowe === true, null, { timeout: 300000 });
    const wy = (wyniki[w] = { bledy, zrzuty: [] });
    if (TYLKO.includes("emocje")) for (const [plik, os, emPo, emPrzed, op, opis] of EMOCJE.filter((e) => !SCENY || SCENY.split(",").includes(e[0]))) {
      const glowa = await p.evaluate(([i, e, o]) => window.scena(i, e, o), [os, w === "przed" ? emPrzed : emPo, op]);
      const f = path.join(out, plik + ".png"); await p.screenshot({ path: f }); wy.zrzuty.push({ plik: f, opis, emocja: w === "przed" ? emPrzed : emPo, osoba: os, glowa });
      console.log(w, plik);
    }
    if (TYLKO.includes("osoby")) { // każda osoba w ujęciu neutralnym (przed i po) — do arkusza z portretem
      const n = await p.evaluate(() => window.osoby.length);
      wy.neutralne = [];
      for (let i = 0; i < n; i++) {
        const glowa = await p.evaluate((k) => window.scena(k, "neutralna", { pilka: "dol" }), i);
        const f = path.join(out, `osoba_${i}.png`); await p.screenshot({ path: f }); wy.neutralne.push({ plik: f, osoba: i, glowa });
      }
    }
    if (TYLKO.includes("osoby") && w === "po") { // portret z gry obok modelu meczowego (spójność DNA, karnacji, zarostu, fryzury, wieku)
      const n = await p.evaluate(() => window.osoby.length);
      for (let i = 0; i < n; i++) {
        const url = await p.evaluate((k) => window.portret(k), i);
        if (url) fs.writeFileSync(path.join(out, `portret_${i}.jpg`), Buffer.from(url.split(",")[1], "base64"));
      }
      wy.osoby = await p.evaluate(() => window.osoby);
    }
    if (TYLKO.includes("lod")) {
      await p.evaluate(() => window.ogolna(4)); // rozgrzewka (kompilacja shaderów)
      const pom = []; for (let k = 0; k < 3; k++) pom.push(await p.evaluate(() => window.ogolna(40)));
      wy.ogolna = { ...pom[2], p50: Math.min(...pom.map((x) => x.p50)), sr: Math.min(...pom.map((x) => x.sr)), proby: pom.map((x) => +x.sr.toFixed(2)) };
      await p.screenshot({ path: path.join(out, "lod_plan_ogolny.png") });
      const pomS = []; for (let k = 0; k < 3; k++) pomS.push(await p.evaluate(() => window.ogolna(40, true)));
      wy.srednia = { ...pomS[2], p50: Math.min(...pomS.map((x) => x.p50)), sr: Math.min(...pomS.map((x) => x.sr)), proby: pomS.map((x) => +x.sr.toFixed(2)) };
      await p.screenshot({ path: path.join(out, "lod_plan_sredni.png") });
      wy.atrybuty = await p.evaluate(() => window.atrybuty());
      console.log(w, "ogólny", JSON.stringify(wy.ogolna), "średni", JSON.stringify(wy.srednia), "atrybuty", JSON.stringify(wy.atrybuty));
    }
    if (bledy.length) console.log(w, "BŁĘDY:", bledy.slice(0, 5).join(" | "));
    await ctx.close();
  }
} finally { await b.close(); }
fs.writeFileSync(path.join(TMP, "wyniki.json"), JSON.stringify({ data: new Date().toISOString(), wyniki, emocje: EMOCJE.map((e) => ({ plik: e[0], opis: e[5], po: e[2], przed: e[3] })) }, null, 1));
console.log(path.join(TMP, "wyniki.json"));
