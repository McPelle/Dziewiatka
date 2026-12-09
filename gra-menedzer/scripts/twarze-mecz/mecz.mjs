#!/usr/bin/env node
// Twarze w meczu — zrzuty z PRAWDZIWEGO meczu (szybki mecz, obraz TV) na iPhonie: przebitki twarzy (__studio.ujecie na głowę
// zawodnika), cieszynka (__studio.cieszynka) i plan ogólny; statystyka LOD twarzy w klatce.
//   bash scripts/studio-grafiki/szybki.sh <katalog> && node scripts/twarze-mecz/mecz.mjs --strona <katalog> --wyjscie <katalog>
import fs from "node:fs"; import path from "node:path";
import { PROFILE, ARGUMENTY_GL, playwright, serwer, szybkiMecz, zrzutPlotna, katalogRoboczy } from "../studio-meczu/urzadzenia.mjs";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("twarze_mecz/mecz"))); fs.mkdirSync(WY, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const { chromium } = playwright(); const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
try {
  const ctx = await b.newContext({ ...PROFILE.iphone.kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
  const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
  await p.goto(srv.url, { timeout: 180000 });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true })); });
  await p.reload({ timeout: 180000 });
  const ok = await szybkiMecz(p, { log });
  await p.screenshot({ path: path.join(WY, "00_ekran.png") });
  if (!ok) { log("brak sceny meczu"); process.exitCode = 2; }
  else {
    await p.waitForTimeout(8000);
    await zrzutPlotna(p, path.join(WY, "01_tv.png"));
    const stat = await p.evaluate(() => window.__twarze ? { lod: window.__twarze.lod, msNaKlatke: window.__twarze.ms / Math.max(1, window.__twarze.klatki) * window.__twarze.lod.reduce((a, b) => a + b, 0) } : null); log("LOD w kadrze TV:", JSON.stringify(stat));
    for (const [n, typ] of [["02_cieszynka", 1], ["03_cieszynka_krzyk", 6]]) {
      await p.evaluate((t) => window.__studio.cieszynka?.(t), typ); await p.waitForTimeout(2600); await zrzutPlotna(p, path.join(WY, n + ".png"));
      log(n, JSON.stringify(await p.evaluate(() => window.__twarze ? { lod: window.__twarze.lod, msNaKlatke: window.__twarze.ms / Math.max(1, window.__twarze.klatki) * window.__twarze.lod.reduce((a, b) => a + b, 0) } : null)));
      await p.waitForTimeout(5000);
    }
  }
  if (bledy.length) log("BŁĘDY:", bledy.join(" | "));
  await ctx.close();
} finally { await b.close(); srv.zamknij(); }
