#!/usr/bin/env node
// TESTER PŁYNNOŚCI RUCHU — czy zawodnicy i kamera TV poruszają się płynnie (bez teleportów, szarpnięć i „ślizgu”),
// niezależnie od tego, ile klatek na sekundę daje maszyna. Próbkuje __studio.ruch() (pozycje wszystkich postaci i kamery
// w CZASIE SCENY) w każdej klatce, liczy prędkość i przyspieszenie z kolejnych próbek i zlicza:
//   • skoki: przesunięcie > 1,2 m w jednej klatce przy kroku ≤ 0,05 s (teleport, przestawienie bez przejścia),
//   • szarpnięcia: przyspieszenie > 18 m/s² (człowiek: ~6–9 m/s² przy starcie i hamowaniu; poślizg/zwrot do ~12),
//   • prędkości > 10,5 m/s (szybciej niż najszybszy sprinter — źle przeskalowany czas animacji),
//   • kamera: szarpnięcia > 40 m/s² poza cięciami (cięcie = przeskok > 4 m — zamierzone, liczone osobno).
// Wynik: % klatek z problemami na postać (średnio, najgorsza), liczby bezwzględne, ocena; historia ruch_historia.jsonl.
//   node scripts/studio-meczu/ruch.mjs [--strona katalog] [--profil desktop] [--sekundy 20] [--wyjscie katalog] [--dt 0.05]
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer, szybkiMecz } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/ruch"))); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const PR = arg("--profil", "desktop"), SEK = +arg("--sekundy", 20), DT = +arg("--dt", 0.05);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...PROFILE[PR].kontekst, locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
await p.goto(srv.url, { timeout: 180000 });
await p.evaluate((dt) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, dtMaks: dt, jakosc: 0 })); }, DT);
await p.reload({ timeout: 180000 });
const ok = await szybkiMecz(p, { log }).catch(async (e) => { await p.screenshot({ path: path.join(WY, "blad_startu.png") }).catch(() => {}); bledy.push(String(e).slice(0, 200)); return false; });
const w = { data: new Date().toISOString(), profil: PR, dt: DT, bledy };
if (ok) {
  await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); await p.waitForTimeout(800); // płótno w widoku: poza ekranem scena nie rysuje (IntersectionObserver)
    await p.getByText("1×").first().click({ timeout: 15000 }).catch(() => {});
    await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(8000);
  const probki = await p.evaluate((ms) => new Promise((r) => { const out = []; const t0 = performance.now();
    const f = () => { const x = window.__studio.ruch?.(); if (x) out.push(x); if (performance.now() - t0 < ms) requestAnimationFrame(f); else r(out); }; requestAnimationFrame(f); }), SEK * 1000);
  let klatek = 0, skoki = 0, szarp = 0, zaSzybko = 0, ciecia = 0, kamSzarp = 0; const naPostac = new Map();
  for (let i = 2; i < probki.length; i++) {
    const a = probki[i - 2], bb = probki[i - 1], c = probki[i]; const dt1 = bb.t - a.t, dt2 = c.t - bb.t;
    if (dt1 <= 1e-4 || dt2 <= 1e-4 || dt2 > 0.06) continue; // pauza / zatrzymany czas sceny
    klatek++;
    const n = Math.min(a.p.length, bb.p.length, c.p.length);
    for (let j = 0; j < n; j++) {
      const v1 = [(bb.p[j][0] - a.p[j][0]) / dt1, (bb.p[j][1] - a.p[j][1]) / dt1], v2 = [(c.p[j][0] - bb.p[j][0]) / dt2, (c.p[j][1] - bb.p[j][1]) / dt2];
      const d = Math.hypot(c.p[j][0] - bb.p[j][0], c.p[j][1] - bb.p[j][1]), sp = Math.hypot(...v2), acc = Math.hypot(v2[0] - v1[0], v2[1] - v1[1]) / dt2;
      const st = naPostac.get(j) ?? { n: 0, zle: 0 }; st.n++;
      let zle = false;
      if (d > 1.2) { skoki++; zle = true; } else { if (acc > 18) { szarp++; zle = true; } if (sp > 10.5) { zaSzybko++; zle = true; } }
      if (zle) st.zle++; naPostac.set(j, st);
    }
    const k1 = [(bb.k[0] - a.k[0]) / dt1, (bb.k[1] - a.k[1]) / dt1, (bb.k[2] - a.k[2]) / dt1], k2 = [(c.k[0] - bb.k[0]) / dt2, (c.k[1] - bb.k[1]) / dt2, (c.k[2] - bb.k[2]) / dt2];
    if (Math.hypot(c.k[0] - bb.k[0], c.k[1] - bb.k[1], c.k[2] - bb.k[2]) > 4) ciecia++;
    else if (Math.hypot(k2[0] - k1[0], k2[1] - k1[1], k2[2] - k1[2]) / dt2 > 40) kamSzarp++;
  }
  const proc = [...naPostac.values()].map((s) => s.zle / Math.max(1, s.n) * 100);
  Object.assign(w, { probek: probki.length, klatek, postaci: naPostac.size, skoki, szarpniecia: szarp, zaSzybko, kameraCiecia: ciecia, kameraSzarpniecia: kamSzarp,
    procSrednio: +(proc.reduce((x, y) => x + y, 0) / Math.max(1, proc.length)).toFixed(2), procNajgorsza: +Math.max(0, ...proc).toFixed(2) });
  w.ocena = w.procSrednio <= 1 && w.procNajgorsza <= 5 && kamSzarp <= klatek * 0.02 ? "PŁYNNIE" : "SZARPIE";
} else w.ocena = "BRAK SCENY";
await b.close(); srv.zamknij();
fs.writeFileSync(path.join(WY, "ruch.json"), JSON.stringify(w, null, 1)); fs.appendFileSync(path.join(WY, "ruch_historia.jsonl"), JSON.stringify(w) + "\n");
log(JSON.stringify(w));
