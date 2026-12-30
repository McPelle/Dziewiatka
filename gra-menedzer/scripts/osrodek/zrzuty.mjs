#!/usr/bin/env node
// Studio grafiki — macierz ujęć ośrodka treningowego, siatek bramkowych i reklam na stadionie (iPhone 390×844, DPR 2):
// esbuild harnessu (prawdziwe komponenty gry) → Playwright po kolei (bez równoległych przeglądarek) → PNG + arkusz.
// Tryb `--przed <katalog_src>`: ten sam zestaw ujęć na starych źródłach (np. `git archive HEAD src`) — tylko sceny dostępne
// w starej wersji (baza → BazaTreningowa3D, stadion); potem porównanie: scripts/studio-grafiki/generatory/porownanie.mjs.
//   node scripts/osrodek/zrzuty.mjs <wyjście> [--tylko osrodek,siatka,stadion] [--przed <src>]
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process";
import * as esbuild from "esbuild";
const require = createRequire(import.meta.url);
const TU = path.dirname(new URL(import.meta.url).pathname), GRA = path.resolve(TU, "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(process.argv[2] ?? "zrzuty_osrodka"); fs.mkdirSync(WY, { recursive: true });
const PRZED = arg("--przed"), TYLKO = arg("--tylko", "osrodek,siatka,stadion").split(",");
const H = path.join(WY, ".harness"); fs.mkdirSync(H, { recursive: true });
let wejscie = path.join(TU, "harness.tsx");
if (PRZED) { // stare źródła: harness „przed” (BazaTreningowa3D zamiast Osrodek3D, bez podglądu siatek i kontekstu pucharu)
  const kat = path.join(PRZED, "scripts/osrodek"); fs.mkdirSync(kat, { recursive: true });
  const src = fs.readFileSync(wejscie, "utf8").replace(/import \{ Osrodek3D \}.*\n/, "").replace(/import \{ PodgladSiatki3D \}.*\n/, "").replace(/import \{ siatkaKlubu \}.*\n/, "").replace(/import \{ ustawMeczReklam \}.*\n/, "const ustawMeczReklam = (_: any) => {};\n")
    .replace('if (tryb === "osrodek") return <Osrodek3D s={s} klub={klub} wysokosc={560} />;', 'if (tryb === "osrodek") return <BazaTreningowa3D s={s} klub={klub} wysokosc={560} />;').replace(/  if \(tryb === "siatka"\).*\n/, "");
  wejscie = path.join(kat, "harness.tsx"); fs.writeFileSync(wejscie, src);
}
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: GRA + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const getAssetByID = () => null;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [wejscie], bundle: true, outfile: H + "/harness.js", format: "iife", plugins: [stub], nodePaths: [GRA + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl", ".mp3": "dataurl", ".ogg": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" },
  jsx: "automatic", charset: "utf8", logLevel: "error", resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
fs.writeFileSync(H + "/index.html", '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#0b1622"><div id="root"></div><script src="harness.js"></script></body></html>');
// macierz: szczebel × rozbudowa × ujęcie
const SCENY = [];
if (TYLKO.includes("osrodek")) for (const [id, h] of [
  ["osr_klasaB_baza0", "tryb=osrodek&poziom=9&baza=0"], ["osr_okregowka_baza1", "tryb=osrodek&poziom=7&baza=1"], ["osr_IIIliga_baza2_budowa", "tryb=osrodek&poziom=4&baza=2&akademia=2&budowa=1"],
  ["osr_Iliga_baza3", "tryb=osrodek&poziom=2&baza=3&akademia=3"], ["osr_ekstraklasa_baza5", "tryb=osrodek&poziom=1&baza=5&akademia=5"], ["osr_ekstraklasa_zima", "tryb=osrodek&poziom=1&baza=5&akademia=5&zima=1"],
]) for (const uj of ["calosc", "boisko", ...(process.argv.includes("--sprzet") ? ["maszynaPilek", "murMechaniczny", "stojakGPS", "tablicaTaktyczna", "sanki", "opona", "malowarka"].map((x) => "sprzet:" + x) : [])]) SCENY.push({ id: `${id}_${uj.replace(":", "_")}`, h: h.replace("tryb=osrodek", PRZED ? "tryb=osrodek" : "tryb=osrodek"), uj, rodz: "osrodek" });
if (TYLKO.includes("siatka") && !PRZED) for (const sp of ["kwadrat,biala,trapez", "heks,barwy,box", "romb,czerwonoBiala,chmurka", "gruba,dwukolorowa,box", "kwadrat,biala,szpilki", "heks,czarna,chmurka"]) SCENY.push({ id: `siatka_${sp.replace(/,/g, "_")}`, h: `tryb=siatka&poziom=1&siatka=${sp}`, rodz: "siatka" });
if (TYLKO.includes("stadion")) for (const [id, h] of [["std_ekstraklasa_sponsorzy", "tryb=stadion&poziom=1&sponsorzy=1"], ["std_IIIliga_sponsorzy", "tryb=stadion&poziom=4&sponsorzy=1"], ["std_klasaA_sponsorzy", "tryb=stadion&poziom=8&sponsorzy=1"], ["std_ekstraklasa_pp_czysty", "tryb=stadion&poziom=1&sponsorzy=1&puchar=pp"]])
  for (const uj of ["glowna", "bramka", "lawka"]) SCENY.push({ id: `${id}_${uj}`, h, uj, rodz: "stadion" });
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(process.env.NODE_PATH || "/opt/node22/lib/node_modules", "playwright"))); }
const { PROFILE } = await import("../studio-meczu/urzadzenia.mjs");
const start = () => chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let b = await start();
const wyn = [];
const WZOR = arg("--sceny"); // część nazwy sceny, np. Iliga — tylko pasujące
for (const sc of SCENY.filter((x) => !WZOR || x.id.includes(WZOR))) {
  if (process.argv.includes("--pomin-istniejace") && fs.existsSync(path.join(WY, sc.id + ".png"))) { wyn.push({ ...sc, plik: path.join(WY, sc.id + ".png") }); continue; }
  let ctx, p; try { if (!b.isConnected()) b = await start(); ctx = await b.newContext({ ...PROFILE.iphone.kontekst, deviceScaleFactor: 2 }); p = await ctx.newPage(); } catch { try { await b.close(); } catch {} b = await start(); ctx = await b.newContext({ ...PROFILE.iphone.kontekst, deviceScaleFactor: 2 }); p = await ctx.newPage(); }
  const err = [];
  p.on("pageerror", (e) => err.push(e.message)); p.on("console", (m) => { if (m.type() === "error") err.push(m.text().slice(0, 160)); });
  await p.addInitScript(() => { localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_test_godz", "13"); });
  try { await p.goto("file://" + H + "/index.html#" + sc.h, { timeout: 180000 }); } catch (e) { err.push("goto: " + e.message.slice(0, 60)); }
  try {
    if (sc.rodz === "osrodek") { await p.waitForFunction(() => window.__dzOsrodek || document.querySelector("canvas"), null, { timeout: 60000 }); await p.waitForTimeout(2500); if (sc.uj !== "calosc") await p.evaluate((u) => { const o = window.__dzOsrodek; if (!u.startsWith("sprzet:")) return o?.ujecie(u); const x = o.plan.sprzet.find((q) => q.rodzaj === u.slice(7)); if (x) o.zbliz(x.x, x.z, 0.02); }, sc.uj); await p.waitForTimeout(3500); }
    else if (sc.rodz === "stadion") { await p.waitForFunction(() => window.__dzZwiedzanie || window.__dzAwaria3D, null, { timeout: 90000 }); await p.waitForTimeout(4000); await p.evaluate((u) => window.__dzZwiedzanie?.przelec(u), sc.uj); await p.waitForTimeout(4000); }
    else { await p.waitForSelector("canvas", { timeout: 60000 }); await p.waitForTimeout(2600); }
  } catch (e) { err.push("czas: " + e.message.slice(0, 80)); }
  const plik = path.join(WY, sc.id + ".png"); const info = await p.evaluate(() => window.__dzOsrodek?.info?.() ?? null).catch(() => null);
  try { const el = await p.$("canvas").catch(() => null); if (el && sc.rodz !== "osrodek") await el.screenshot({ path: plik }); else await p.screenshot({ path: plik, fullPage: sc.rodz === "osrodek" }); } catch (e) { err.push("zrzut: " + e.message.slice(0, 60)); }
  wyn.push({ ...sc, plik, info, bledy: err.slice(0, 4) }); console.log(sc.id, info ? JSON.stringify(info) : "", err.length ? "BŁĘDY: " + err.slice(0, 2).join(" | ") : "ok");
  await ctx.close().catch(() => {});
}
await b.close();
fs.writeFileSync(path.join(WY, "zrzuty.json"), JSON.stringify(wyn, null, 1));
if (spawnSync("montage", ["-version"]).status === 0) spawnSync("montage", [...wyn.map((w) => w.plik), "-tile", "6x", "-geometry", "260x+4+4", "-background", "#0b1622", path.join(WY, "arkusz.jpg")]);
console.log("Wynik:", WY);
