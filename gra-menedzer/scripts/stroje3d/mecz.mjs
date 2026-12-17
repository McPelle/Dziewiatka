#!/usr/bin/env node
// Studio strojów 3D — zbliżenia stroju W MECZU 3D: barki i kołnierz, getry z nagolennikiem (bramkarze i zawodnik z pola)
// + pomiar rysowania. Szybki build (esbuild, scripts/studio-grafiki/szybki.sh) do własnego katalogu, „Szybki mecz” (studio-meczu).
//   node scripts/stroje3d/mecz.mjs <nazwa> [--profil iphone|android|desktop] [--cpu 6] [--strona <gotowy build>] [--data 2027-01-20 --godz 19:00]
// Wynik: $S/stroje3d/<nazwa>/mecz_{barki,getry}_{br1,br2,pole}.png, mecz_tv.png, mecz.json (klatki/s, wywołania, trójkąty).
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, licznikRysowania, odczytRysowania, playwright, serwer, szybkiMecz, zrzutPlotna } from "../studio-meczu/urzadzenia.mjs";
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const nazwa = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "mecz";
const WY = katalogRoboczy(path.join("stroje3d", nazwa));
const PR = arg("--profil", "iphone"), pr = PROFILE[PR];
let STRONA = arg("--strona");
if (!STRONA) { STRONA = path.join(WY, "strona"); execFileSync("bash", [path.join(GRA, "scripts/studio-grafiki/szybki.sh"), STRONA], { stdio: "inherit" }); }
const srv = await serwer(STRONA);
const { chromium } = playwright();
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...pr.kontekst, deviceScaleFactor: 2 });
const p = await ctx.newPage(); const bledy = []; p.on("pageerror", (e) => bledy.push(e.message));
if (process.argv.includes("--cpu")) { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: +arg("--cpu", pr.cpu) }); }
await p.addInitScript(licznikRysowania);
const dane = { profil: PR, bledy, ujecia: {} };
try {
  await p.goto(srv.url, { timeout: 180000 });
  const studio = { tv: true, bezWyjscia: true, dtMaks: 0.05, ...(arg("--data") ? { data: arg("--data") } : {}), ...(arg("--godz") ? { godz: arg("--godz") } : {}) };
  await p.evaluate((st) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify(st)); }, studio);
  await p.reload({ timeout: 180000 });
  if (!(await szybkiMecz(p))) throw new Error("brak sceny meczu");
  await p.waitForTimeout(15000);
  dane.rysowanie = await odczytRysowania(p, 5000);
  await zrzutPlotna(p, path.join(WY, "mecz_tv.png"));
  // postacie: bramkarze = najdalej od środka wzdłuż osi x; zawodnik z pola = najbliżej środka
  const poz = async () => (await p.evaluate(() => window.__studio.ruch())).p;
  const kadr = async (wybor, tag) => {
    const P = await poz(); if (!P.length) return;
    const [x, z] = wybor(P);
    for (const [cz, cam, cel] of [["barki", [x + 0.25, 1.62, z + 1.05], [x, 1.45, z]], ["getry", [x + 0.55, 0.42, z + 0.75], [x, 0.3, z]]]) {
      await p.evaluate(([a, c]) => window.__studio.ujecie(a, c, 30), [cam, cel]);
      await p.waitForTimeout(250);
      await zrzutPlotna(p, path.join(WY, `mecz_${cz}_${tag}.png`));
    }
    dane.ujecia[tag] = [x, z];
  };
  await kadr((P) => P.reduce((a, q) => (q[0] > a[0] ? q : a)), "br1");
  await kadr((P) => P.reduce((a, q) => (q[0] < a[0] ? q : a)), "br2");
  await kadr((P) => P.reduce((a, q) => (Math.hypot(q[0], q[1]) < Math.hypot(a[0], a[1]) ? q : a)), "pole");
} catch (e) { dane.blad = String(e).split("\n")[0]; }
finally { await b.close(); srv.zamknij(); }
fs.writeFileSync(path.join(WY, "mecz.json"), JSON.stringify(dane, null, 1));
console.log(JSON.stringify(dane, null, 1));
