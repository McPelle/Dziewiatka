#!/usr/bin/env node
// Łatka 1.15 — pomiar auto-jakości scen rozmów 3D na emulacji telefonów (Playwright + CDP: spowolnienie procesora).
// Profile: komputer (CPU 1×), Android średni (CPU 4×), Android słaby (CPU 6×, jak PROFILE.android) — dla wywiadu 3D
// i rozmowy z trenerem 3D: klatki/s co 5 s i poziom jakości (0 = pełna … 4 = najniższa) z diagnostyki autoJakosc.
// Grafika w przeglądarce testowej jest programowa (SwiftShader), więc liczby są zaniżone względem telefonu z GPU —
// liczy się kierunek: słaby profil ma zejść poziomami i utrzymać płynność, mocny — zostać wysoko.
//   node scripts/latka115/zrzuty.mjs <katalog_budowy> <prefiks> --bez-meczu   (budowa podglądu)
//   node scripts/latka115/pomiarJakosci.mjs <katalog_budowy> [sekundy=30] [raport.json]
import fs from "node:fs"; import path from "node:path";
import { ARGUMENTY_GL, PROFILE, playwright, serwer } from "../studio-meczu/urzadzenia.mjs";
const BUD = path.resolve(process.argv[2]); const SEK = +(process.argv[3] ?? 30); const RAP = process.argv[4];
const { chromium } = playwright();
const srv = await serwer(BUD);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const wyniki = [];
for (const [nazwa, cpu, kontekst] of [["komputer", 1, PROFILE.desktop.kontekst], ["Android średni", 4, PROFILE.android.kontekst], ["Android słaby", 6, PROFILE.android.kontekst]]) {
  for (const sc of ["wywiad", "rozmowa"]) {
    const ctx = await b.newContext({ ...kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
    await p.goto(srv.url + `?scena=${sc}`, { timeout: 180000 });
    await p.waitForFunction(() => globalThis.__dzJakosc?.klatki > 5, null, { timeout: 120000 }).catch(() => {});
    const seria = []; let pop = await p.evaluate(() => ({ ...(globalThis.__dzJakosc ?? { poziom: -1, klatki: 0 }), t: performance.now() }));
    for (let i = 0; i < SEK / 5; i++) {
      await p.waitForTimeout(5000);
      const d = await p.evaluate(() => ({ ...(globalThis.__dzJakosc ?? { poziom: -1, klatki: 0 }), t: performance.now() }));
      seria.push({ fps: +((d.klatki - pop.klatki) / ((d.t - pop.t) / 1000)).toFixed(1), poziom: d.poziom }); pop = d;
    }
    const w = { profil: nazwa, cpu, scena: sc, start: seria[0]?.poziom, koniec: seria.at(-1)?.poziom, fpsKoniec: seria.at(-1)?.fps, seria };
    wyniki.push(w); console.log(`${nazwa.padEnd(15)} ${sc.padEnd(8)} poziom ${w.start} → ${w.koniec}, kl./s: ${seria.map((x) => `${x.fps}@${x.poziom}`).join(" ")}`);
    await ctx.close();
  }
}
await b.close(); srv.zamknij?.();
if (RAP) fs.writeFileSync(RAP, JSON.stringify(wyniki, null, 1));
process.exit(0);
