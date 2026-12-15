#!/usr/bin/env node
// TESTER ANIMACJI (łatka 1.7) — liczby zamiast wrażenia „kartoniady”. Mecz w czasie wirtualnym (stały krok sceny, render każdej
// klatki), próbka __studio.animacja(): pozycja i kąt ciała każdego zawodnika oraz położenie stóp w świecie. Liczy:
//   • poślizg stóp (miara 2, podpora_*): prędkość punktu podparcia stopy w podporze — mediana, 90. centyl, % > 0,5 m/s, osobno w biegu
//     i w staniu; dawna miara (poslizgStopy_ms: kostka < 10 cm) zostaje dla porównania z wcześniejszymi pomiarami,
//   • pełzanie: % klatek, w których ciało przesuwa się 0,08–0,7 m/s (drobne „dojeżdżanie” do celu zamiast kroku albo stania),
//   • „karton”: % klatek obrotu ciała > 1,5 rad/s przy prędkości < 0,5 m/s, w których żadna stopa się nie przestawia,
//   • szarpnięcia obrotu: przyspieszenie kątowe ciała > 60 rad/s², migotanie kierunku (zmiana znaku ω przy |ω| > 1 w < 0,25 s).
// Postacie bliżej niż --blisko m od kamery (szkielet liczony co klatkę). Wynik: <wyjście>/animacja.json + historia.
//   node scripts/studio-meczu/animacja.mjs --strona <build> [--klatek 300] [--dt 0.0333] [--profil desktop] [--etykieta przed] [--pomin 0]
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
// obciążona maszyna: przycisk tempa bywa gotowy później, a pierwszy klik potrafi nie ruszyć meczu — sprawdzamy ruch zawodników
const ruchMeczu = () => p.evaluate(() => window.__studio?.ruch?.()?.p ?? []);
for (let i = 0; i < 6; i++) {
  await p.getByText("1×").first().click({ timeout: 15000 }).catch(() => log("  ⚠ brak 1×"));
  await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
  const a = await ruchMeczu(); await p.waitForTimeout(4000); const b2 = await ruchMeczu();
  const ruch = a.reduce((s, q, j) => { const d = b2[j] ? Math.hypot(q[0] - b2[j][0], q[1] - b2[j][1]) : 0; return s + (d > 0.3 && d < 8 ? d : 0); }, 0);
  if (ruch > 3) { log(`  mecz w toku (ruch zawodników ${ruch.toFixed(1)} m / 4 s)`); break; }
  log("  ⚠ mecz stoi — ponawiam 1×");
}
await p.waitForTimeout(6000);
// kamera „Zbliżenie” (~25 m od akcji): szkielety w zasięgu pełnej animacji (IK stóp, głowa), jak w zbliżeniach realizacji
if (!(await p.getByText(arg("--kamera", "Zbliżenie")).first().click({ timeout: 15000 }).then(() => true).catch(() => false))) log("  ⚠ brak przycisku kamery");
await p.evaluate(() => document.querySelector("canvas")?.scrollIntoView({ block: "start" }));
await p.waitForTimeout(3000);
await p.evaluate(() => { window.__wirtualny = true; }); await p.waitForTimeout(300);
// rozbieg: --pomin s sekund meczu przed pomiarem (wyjście z ustawienia do gry), krok po kroku w czasie wirtualnym
const POMIN = +arg("--pomin", "0"); // uwaga: render programowy ~1 s na klatkę — rozbieg kosztowny
for (let k = 0; k < Math.round(POMIN / DT); k += 10) await p.evaluate(async (ms) => { for (let i = 0; i < 10; i++) { window.__krok(ms); await new Promise((r) => setTimeout(r, 0)); } }, DT * 1000);
const probki = [];
for (let i = 0; i < N; i++) {
  const x = await p.evaluate(async (ms) => { let w = null; window.__studio.zrzut().then(() => { w = 1; }); // krok aż do renderu (szkielety liczą się przy rysowaniu)
    for (let j = 0; j < 6 && w === null; j++) { window.__krok(ms); await new Promise((r) => setTimeout(r, 0)); } return window.__studio.animacja?.() ?? null; }, DT * 1000);
  if (!x) { log("brak __studio.animacja — stary build?"); break; }
  probki.push(x);
}
await b.close(); srv.zamknij();
if (process.argv.includes("--debug")) fs.writeFileSync(path.join(WY, "probki.json"), JSON.stringify(probki));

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
// —— poślizg w podporze (łatka 1.7, miara 2): podpora = najniższy punkt stopy (kostka albo przodostopie) najwyżej 3 cm nad własnym
// minimum z ±0,7 s i bez ruchu w pionie (< 0,5 m/s), tylko klatki, w których szkielet był rysowany (w kadrze); prędkość punktu podparcia = mniejsza z prędkości kostki (lądowanie na pięcie)
// i przodostopia (odbicie z palców) — idealnie 0. Dawna miara (kostka < 10 cm) w biegu prawie nie łapała podpór.
const podporaBieg = [], podporaStoi = [];
{
  const ser = new Map(); // klucz j:stopa → [{t, ky, py, kx, kz, px, pz, v}]
  for (let i = 1; i < probki.length; i++) {
    const B = probki[i - 1], C = probki[i], dt = C.t - B.t; if (dt <= 1e-4 || dt > 0.06 || B.p.length !== C.p.length) { ser.clear(); continue; }
    for (let j = 0; j < C.p.length; j++) {
      const bb = B.p[j], c = C.p[j]; if (!bb || !c || c[9] > 90 || c.length < 17) continue; // każdy rysowany szkielet w kadrze (do 90 m)
      if (!(c[16] > bb[16])) { const k0 = j + ":"; ser.delete(k0 + 0); ser.delete(k0 + 1); continue; } // szkielet nie rysowany w tej klatce (poza kadrem) — przerwa w serii
      const v = Math.hypot(c[0] - bb[0], c[1] - bb[1]) / dt; if (v > 15) continue;
      // szkielet nieprzeliczony w tej klatce (LOD: co 2./3. klatkę) — stopa jedzie z ciałem; to nie podpora, tylko pominięta klatka
      const stary = Math.abs(c[3] - c[0] - (bb[3] - bb[0])) + Math.abs(c[5] - c[1] - (bb[5] - bb[1])) + Math.abs(c[4] - bb[4]) < 2e-4 && Math.abs(c[2] - bb[2]) < 1e-4;
      if (stary) continue;
      for (const [s, ko, po] of [[0, 3, 10], [1, 6, 13]]) { const k = j + ":" + s; if (!ser.has(k)) ser.set(k, []); ser.get(k).push({ t: C.t, ky: c[ko + 1], py: c[po + 1], kx: c[ko], kz: c[ko + 2], px: c[po], pz: c[po + 2], v }); }
    }
  }
  for (const arr of ser.values()) {
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1], b = arr[i], dt = b.t - a.t; if (dt <= 1e-4 || dt > 0.12) continue;
      let mk = Infinity, mp = Infinity; for (let q = Math.max(0, i - 21); q < Math.min(arr.length, i + 22); q++) { mk = Math.min(mk, arr[q].ky); mp = Math.min(mp, arr[q].py); }
      const podK = b.ky < mk + 0.03 && a.ky < mk + 0.03 && Math.abs(b.ky - a.ky) / dt < 0.5, podP = b.py < mp + 0.03 && a.py < mp + 0.03 && Math.abs(b.py - a.py) / dt < 0.5;
      if (!podK && !podP) continue;
      const vk = podK ? Math.hypot(b.kx - a.kx, b.kz - a.kz) / dt : Infinity, vp = podP ? Math.hypot(b.px - a.px, b.pz - a.pz) / dt : Infinity, vs = Math.min(vk, vp);
      if (b.v > 1) podporaBieg.push(vs); else if (b.v < 0.3) podporaStoi.push(vs);
    }
  }
}
const kw = (x, q) => { if (!x.length) return null; const s = [...x].sort((a, b) => a - b); return +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(3); };
const pr = (x, n) => +((x * 100) / Math.max(1, n)).toFixed(2);
const w = { data: new Date().toISOString(), etykieta: ETY, strona: STRONA, probek: probki.length, klatkiPostaci: klatki, bledy,
  poslizgStopy_ms: +(poslizgSuma / Math.max(1, podpory)).toFixed(3), poslizgDuzy_proc: pr(poslizgDuzy, podpory), pelzanie_proc: pr(pelz, klatki), ruch_proc: pr(ruchome, klatki),
  podpora_bieg_n: podporaBieg.length, podpora_bieg_med_ms: kw(podporaBieg, 0.5), podpora_bieg_p90_ms: kw(podporaBieg, 0.9), podpora_bieg_poslizg_proc: pr(podporaBieg.filter((x) => x > 0.5).length, podporaBieg.length),
  podpora_stoi_n: podporaStoi.length, podpora_stoi_med_ms: kw(podporaStoi, 0.5), podpora_stoi_p90_ms: kw(podporaStoi, 0.9),
  obrotWMiejscu_kl: obrotKl, karton_proc_obrotow: pr(karton, obrotKl), szarpniecia_obrotu_proc: pr(szarp, klatki), migotanie_kierunku: migot };
fs.writeFileSync(path.join(WY, "animacja.json"), JSON.stringify(w, null, 1)); fs.appendFileSync(path.join(WY, "animacja_historia.jsonl"), JSON.stringify(w) + "\n");
log(JSON.stringify(w));
