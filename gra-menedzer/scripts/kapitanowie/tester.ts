// Tester kapitanów (engine/kapitanowie): npx tsx scripts/kapitanowie/tester.ts [--ziarno Z] [--mecze N] [--pokaz]
// Sprawdza: dopasowanie prawdziwych kapitanów (Ekstraklasa, 1. i 2. Liga) do kadr gry, hierarchie AI wszystkich klubów
// (3 różne osoby z kadry, determinizm), wybór gracza, losowanie stron (Przepis 8.1: 2. połowę rozpoczyna druga drużyna),
// opaska zawsze na boisku po zmianach/czerwonych kartkach, brak źródeł w tekstach.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dograjDoKonca, krokMinuty, rozpocznijMeczNaZywo, zmianaGracza } from "../../src/engine/meczNaZywo";
import { hierarchiaKapitanow, ocenaKapitanska, realniKapitanowie, ustawKapitana, NAZWA_ROLI } from "../../src/engine/kapitanowie";
import { KAPITANOWIE_REALNI } from "../../src/data/kapitanowieRealni";

const argv = process.argv.slice(2); const opt = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const ZIARNO = Number(opt("ziarno", "1")); const MECZE = Number(opt("mecze", "40")); const POKAZ = argv.includes("--pokaz");
{ let a = ZIARNO >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
console.warn = () => {};
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); };
const s = nowaGra("Tester");
const nz = (id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? `${z.imie} ${z.nazwisko} (${z.wiek}, ${z.poz})` : "—"; };

// 1) prawdziwi kapitanowie
let dop = 0, brak = 0; const niedop: string[] = [];
for (const l of s.ligi.filter((l) => l.poziom <= 3)) {
  if (POKAZ) console.log(`\n## ${l.nazwa}`);
  for (const kid of l.kluby) {
    const k = s.kluby[kid]; const dane = KAPITANOWIE_REALNI[k.nazwa] ?? []; const r = realniKapitanowie(s, kid);
    dane.forEach((n, i) => { if (!n) return; if (r[i]) dop++; else { brak++; niedop.push(`${k.nazwa}: ${n}`); } });
    const h = hierarchiaKapitanow(s, kid);
    if (dane[0] && r[0]) ok(h[0] === r[0], `${k.nazwa}: prawdziwy kapitan nie jest pierwszy`);
    if (POKAZ) console.log(`${k.nazwa.padEnd(30)} ${h.map((id, i) => `${NAZWA_ROLI[i]}: ${nz(id)}${r[i] === id ? " ★" : ""}`).join(" | ")}`);
  }
}
console.log(`prawdziwi kapitanowie: ${dop} dopasowanych, ${brak} spoza kadry gry${niedop.length ? ` (${niedop.slice(0, 8).join("; ")})` : ""}`);
ok(dop >= 40, `za mało dopasowanych prawdziwych kapitanów: ${dop}`);

// 2) hierarchie AI wszystkich klubów
let kluby = 0; const t0 = performance.now(); const wiek: number[] = []; let mlodzi = 0;
for (const k of Object.values(s.kluby)) {
  if (!k.zawodnicy.length) continue; kluby++;
  const h = hierarchiaKapitanow(s, k.id);
  ok(new Set(h).size === h.length && h.every((id) => k.zawodnicy.includes(id)), `${k.nazwa}: hierarchia spoza kadry / duplikaty`);
  ok(h.length === Math.min(3, k.zawodnicy.length), `${k.nazwa}: ${h.length} kapitanów`);
  ok(JSON.stringify(h) === JSON.stringify(hierarchiaKapitanow(s, k.id)), `${k.nazwa}: brak determinizmu`);
  if (h[0]) { wiek.push(s.zawodnicy[h[0]].wiek); if (s.zawodnicy[h[0]].wiek < 21) mlodzi++; }
}
wiek.sort((a, b) => a - b);
console.log(`hierarchie: ${kluby} klubów w ${(performance.now() - t0).toFixed(0)} ms; wiek kapitana: mediana ${wiek[wiek.length >> 1]}, min ${wiek[0]}, max ${wiek[wiek.length - 1]}; kapitanów < 21 lat: ${mlodzi}`);
ok(mlodzi / Math.max(1, kluby) < 0.03, `za dużo nastoletnich kapitanów: ${mlodzi}`);
{ const niz = Object.values(s.kluby).filter((k) => k.poziom >= 5 && k.zawodnicy.length).slice(0, 4);
  for (const k of niz) { const h = hierarchiaKapitanow(s, k.id); console.log(`  ${k.nazwa} (poziom ${k.poziom}): ${h.map((id, i) => `${NAZWA_ROLI[i]} ${nz(id)} [${ocenaKapitanska(s, s.zawodnicy[id], k.id).powody.join(", ")}]`).join(" | ")}`); } }

// 3) klub gracza: wybór ról
const liga1 = s.ligi.find((l) => l.poziom === 1)!; rozpocznijKariere(s, liga1.kluby[0]);
{ const h0 = hierarchiaKapitanow(s, s.mojKlub); ok(s.kapitan === h0[0], "s.kapitan ≠ kapitan hierarchii po starcie kariery");
  const inny = s.kluby[s.mojKlub].zawodnicy.find((id) => !h0.includes(id))!;
  ustawKapitana(s, s.mojKlub, 1, inny); const h1 = hierarchiaKapitanow(s, s.mojKlub);
  ok(h1[1] === inny && h1[0] === h0[0], "wybór wicekapitana nie zadziałał");
  ustawKapitana(s, s.mojKlub, 0, inny); const h2 = hierarchiaKapitanow(s, s.mojKlub);
  ok(h2[0] === inny && s.kapitan === inny && h2[1] === h0[0], `awans wicekapitana na kapitana: ${h2.map(nz)}`);
  ustawKapitana(s, s.mojKlub, 0, null); ok(s.kapitan === hierarchiaKapitanow(s, s.mojKlub)[0], "auto kapitan");
  console.log(`klub gracza ${s.kluby[s.mojKlub].nazwa}: ${hierarchiaKapitanow(s, s.mojKlub).map(nz).join(" / ")}`); }

// 4) mecze na żywo: losowanie, opaska, przekazania
let przek = 0, los = 0, rozp: Record<string, number> = { dom: 0, gosc: 0 }; const przyklady: string[] = [];
const ZRODLA = /wikipedia|https?:|źródło|transfermarkt|90minut|infobox/i;
for (let i = 0; i < MECZE; i++) {
  const l = s.ligi[i % 6]; const [a, b] = [l.kluby[(i * 3) % l.kluby.length], l.kluby[(i * 3 + 1) % l.kluby.length]];
  s.kolejka = i % 30;
  const m = rozpocznijMeczNaZywo(s, a, b);
  ok(!!m.losowanie, "brak losowania"); if (m.losowanie) { los++; rozp[m.losowanie.rozpoczyna]++; ok(m.pilka.strona === m.losowanie.rozpoczyna, "1. połowę rozpoczyna nie ta drużyna"); }
  for (const z of [m.dom, m.gosc]) ok(!!z.opaska && z.naBoisku.includes(z.opaska), "opaska poza boiskiem na starcie");
  // wymuszona zmiana kapitana gracza (jeśli gra w meczu)
  let polowa2 = false;
  while (!m.koniec) {
    krokMinuty(s, m);
    if (m.polowa === 2 && !polowa2) { polowa2 = true; ok(!m.losowanie || m.pilka.strona !== m.losowanie.rozpoczyna, "2. połowę rozpoczyna ta sama drużyna"); }
    for (const z of [m.dom, m.gosc]) if (z.naBoisku.length && z.opaska) ok(z.naBoisku.includes(z.opaska), `opaska u zawodnika poza boiskiem (${m.min}')`);
    if (m.min > 600) break;
  }
  const txt = m.komentarz.map((k) => k.tekst);
  for (const t of txt) { ok(!ZRODLA.test(t), `źródło w tekście: ${t}`); if (t.startsWith("©️")) { przek++; if (przyklady.length < 6) przyklady.push(t); } }
  if (i < 3) for (const t of txt.filter((t) => t.startsWith("🪙") || /monetę|proporczyk/.test(t)).reverse()) console.log("  ·", t);
}
// kapitan gracza schodzi
{ const ml = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!; const rywal = ml.kluby.find((x) => x !== s.mojKlub)!;
  const m = rozpocznijMeczNaZywo(s, s.mojKlub, rywal); const z = m.dom; const kap = z.opaska!; const wch = z.lawka.find((id) => s.zawodnicy[id]?.poz === s.zawodnicy[kap]?.poz) ?? z.lawka[1];
  for (let i = 0; i < 30; i++) krokMinuty(s, m);
  const blad = zmianaGracza(s, m, kap, wch);
  if (!blad) { ok(z.opaska !== kap && !!z.opaska && z.naBoisku.includes(z.opaska), "opaska nie przeszła po zmianie kapitana"); console.log(`  zmiana kapitana: ${m.komentarz.slice(0, 2).map((k) => k.tekst).join(" / ")}`); }
  else console.log("  (zmiana kapitana niemożliwa:", blad, ")"); dograjDoKonca(s, m); }
console.log(`mecze: ${MECZE}, losowań ${los} (1. połowę rozpoczynają gospodarze ${rozp.dom}, goście ${rozp.gosc}), przekazań/notek opaski: ${przek}`);
for (const p of przyklady) console.log("  ·", p);
console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n - ${[...new Set(bledy)].slice(0, 15).join("\n - ")}` : "\nOK — brak błędów");
process.exitCode = bledy.length ? 1 : 0;
