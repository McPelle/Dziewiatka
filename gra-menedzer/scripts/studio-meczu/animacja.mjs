#!/usr/bin/env node
// TESTER ANIMACJI (łatka 1.7) — liczby zamiast wrażenia „kartoniady”. Mecz w czasie wirtualnym (stały krok sceny, render każdej
// klatki), próbka __studio.animacja(): pozycja i kąt ciała każdego zawodnika oraz położenie stóp w świecie. Liczy:
//   • poślizg stóp: średnia prędkość pozioma stopy w podporze (stopa nisko i bez ruchu w pionie) [m/s] i % podpór z poślizgiem > 0,6 m/s,
//   • pełzanie: % klatek, w których ciało przesuwa się 0,08–0,7 m/s (drobne „dojeżdżanie” do celu zamiast kroku albo stania),
//   • „karton”: % klatek obrotu ciała > 1,5 rad/s przy prędkości < 0,5 m/s, w których żadna stopa się nie przestawia,
//   • szarpnięcia obrotu: przyspieszenie kątowe ciała > 60 rad/s², migotanie kierunku (zmiana znaku ω przy |ω| > 1 w < 0,25 s).
// Postacie bliżej niż --blisko m od kamery (szkielet liczony co klatkę). Wynik: <wyjście>/animacja.json + historia.
//   node scripts/studio-meczu/animacja.mjs --strona <build> [--klatek 300] [--dt 0.0333] [--profil desktop] [--etykieta przed]
import fs from "node:fs";
import path from "node:path";
import { ARGUMENTY_GL, PROFILE, katalogRoboczy, playwright, serwer, szybkiMecz } from "./urzadzenia.mjs";

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const WY = path.resolve(arg("--wyjscie", katalogRoboczy("studio_meczu/animacja"))); fs.mkdirSync(WY, { recursive: true });
const STRONA = path.resolve(arg("--strona", katalogRoboczy("studio_grafiki/szybki")));
const N = +arg("--klatek", 300), DT = +arg("--dt", 1 / 30), PR = arg("--profil", "desktop"), BLISKO = +arg("--blisko", 40), ETY = arg("--etykieta", "");
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const { chromium } = playwright();
const srv = await serwer(STRONA);
const b = await chromium.launch({ args: ARGUMENTY_GL });
const ctx = await b.newContext({ ...PROFILE[PR].kontekst, viewport: { width: 960, height: 540 }, locale: "pl-PL" }); const p = await ctx.newPage();
const bledy = []; p.on("pageerror", (e) => bledy.push(e.message.slice(0, 200)));
await p.addInitScript(() => { // czas wirtualny (jak klatki.mjs)
  const oR = window.requestAnimationFrame.bind(window), oNow = performance.now.bind(performance), q = []; let t = null;
  performance.now = () => (t == null ? oNow() : t);
  window.requestAnimationFrame = (cb) => (window.__wirtualny ? (q.push(cb), q.length) : oR(cb));
  window.__krok = (ms) => { t = (t ?? oNow()) + ms; for (const cb of q.splice(0)) { try { cb(t); } catch (e) { console.error(e); } } };
});
await p.goto(srv.url, { timeout: 180000 });
await p.evaluate((dt) => { localStorage.clear(); localStorage.setItem("muzyka", "0"); localStorage.setItem("dz_lekka", "0"); localStorage.setItem("dz_studio", JSON.stringify({ tv: true, bezWyjscia: true, dtMaks: dt, jakosc: 3 })); }, DT);
await p.reload({ timeout: 180000 });
if (!(await szybkiMecz(p, { log }))) { log("brak sceny"); process.exit(2); }
await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); await p.waitForTimeout(800);
for (let i = 0; i < 4; i++) { // obciążona maszyna: przycisk tempa bywa gotowy później
  if (await p.getByText("1×").first().click({ timeout: 15000 }).then(() => true).catch(() => false)) break;
  log("  ⚠ brak 1× — ponawiam"); await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" })); await p.waitForTimeout(3000); }
await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
await p.waitForTimeout(6000);
// kamera „Zbliżenie” (~25 m od akcji): szkielety w zasięgu pełnej animacji (IK stóp, głowa), jak w zbliżeniach realizacji
if (!(await p.getByText(arg("--kamera", "Zbliżenie")).first().click({ timeout: 15000 }).then(() => true).catch(() => false))) log("  ⚠ brak przycisku kamery");
await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
await p.waitForTimeout(3000);
await p.evaluate(() => { window.__wirtualny = true; }); await p.waitForTimeout(300);
const probki = [];
for (let i = 0; i < N; i++) {
  const x = await p.evaluate(async (ms) => { let w = null; window.__studio.zrzut().then(() => { w = 1; }); // krok aż do renderu (szkielety liczą się przy rysowaniu)
    for (let j = 0; j < 6 && w === null; j++) { window.__krok(ms); await new Promise((r) => setTimeout(r, 0)); } return window.__studio.animacja?.() ?? null; }, DT * 1000);
  if (!x) { log("brak __studio.animacja — stary build?"); break; }
  probki.push(x);
}
await b.close(); srv.zamknij();
if (process.argv.includes("--debug")) console.log(JSON.stringify(probki.slice(0, 2)).slice(0, 1500));

// analiza
const zaw = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let podpory = 0, poslizgSuma = 0, poslizgDuzy = 0, klatki = 0, pelz = 0, obrotKl = 0, karton = 0, szarp = 0, migot = 0, ruchome = 0;
const omOst = new Map();
for (let i = 2; i < probki.length; i++) {
  const A = probki[i - 2], B = probki[i - 1], C = probki[i], dt1 = B.t - A.t, dt2 = C.t - B.t;
  if (dt1 <= 1e-4 || dt2 <= 1e-4 || dt2 > 0.06 || A.p.length !== C.p.length) continue;
  for (let j = 0; j < C.p.length; j++) {
    const a = A.p[j], bb = B.p[j], c = C.p[j]; if (!a || !bb || c[9] > BLISKO) continue;
    if (Math.hypot(c[0] - bb[0], c[1] - bb[1]) > 1.2) continue; // przestawienie sceny (rozstawienie, powtórka)
    klatki++;
    const v = Math.hypot(c[0] - bb[0], c[1] - bb[1]) / dt2;
    if (v > 0.08 && v < 0.7) pelz++;
    if (v > 0.08) ruchome++;
    const om1 = zaw(bb[2] - a[2]) / dt1, om2 = zaw(c[2] - bb[2]) / dt2;
    if (Math.abs(om2 - om1) / dt2 > 60) szarp++;
    const ost = omOst.get(j); if (Math.abs(om2) > 1) { if (ost && Math.sign(ost.om) !== Math.sign(om2) && C.t - ost.t < 0.25) migot++; omOst.set(j, { om: om2, t: C.t }); }
    let stopyStoja = 0, podporaKl = 0;
    for (const o of [3, 6]) {
      const naZiemi = c[o + 1] < 0.1 && bb[o + 1] < 0.1 && Math.abs(c[o + 1] - bb[o + 1]) / dt2 < 0.2; // kostka nisko i bez ruchu w pionie = podpora
      if (!naZiemi) continue;
      const vs = Math.hypot(c[o] - bb[o], c[o + 2] - bb[o + 2]) / dt2;
      podpory++; podporaKl++; poslizgSuma += vs; if (vs > 0.6) poslizgDuzy++; if (vs < 0.1) stopyStoja++;
    }
    if (Math.abs(om2) > 1.5 && v < 0.5) { obrotKl++; if (podporaKl === 2 && stopyStoja === 2) karton++; }
  }
}
const pr = (x, n) => +((x * 100) / Math.max(1, n)).toFixed(2);
const w = { data: new Date().toISOString(), etykieta: ETY, strona: STRONA, probek: probki.length, klatkiPostaci: klatki, bledy,
  poslizgStopy_ms: +(poslizgSuma / Math.max(1, podpory)).toFixed(3), poslizgDuzy_proc: pr(poslizgDuzy, podpory), pelzanie_proc: pr(pelz, klatki), ruch_proc: pr(ruchome, klatki),
  obrotWMiejscu_kl: obrotKl, karton_proc_obrotow: pr(karton, obrotKl), szarpniecia_obrotu_proc: pr(szarp, klatki), migotanie_kierunku: migot };
fs.writeFileSync(path.join(WY, "animacja.json"), JSON.stringify(w, null, 1)); fs.appendFileSync(path.join(WY, "animacja_historia.jsonl"), JSON.stringify(w) + "\n");
log(JSON.stringify(w));
