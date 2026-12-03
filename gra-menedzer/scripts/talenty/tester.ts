// Tester generatora talentów i akademii:
//   npx tsx scripts/talenty/tester.ts                 # wszystkie województwa: przykłady, roczniki, rozkłady, determinizm
//   npx tsx scripts/talenty/tester.ts --woj=pomorskie --ile=4
//   npx tsx scripts/talenty/tester.ts --sezony=2 --woj=małopolskie --poziom=6   # + symulacja sezonów (komunikaty akademii)
//   npx tsx scripts/talenty/tester.ts --rozklad=4000  # liczność próbki do statystyk potencjału (przed/po)
import { nowaGra, nowyZawodnik, KADRA } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { zpnSciezki } from "../../src/engine/zpn";
import { wojKlubu } from "../../src/engine/regiony";
import { zasiejAkademie } from "../../src/engine/juniorzy";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { biografiaZawodnika, zapewnijBiografie } from "../../src/engine/generatorKarier";
import { km, polozenieKlubu } from "../../src/engine/generatorKarier/miejsca";
import {
  kartaTalentu, mnoznikRozwojuTalentu, profilujTalent, rocznikiAkademii, rocznikKlubu, sekcjaTalentu, statusMlodego, zapewnijTalenty,
} from "../../src/engine/generatorTalentow";
import { indeksTalentow } from "../../src/engine/generatorTalentow/pochodzenie";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d?: string) => process.argv.slice(2).find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const ILE = Number(arg("ile", "2"));
const SEZONY = Number(arg("sezony", "0"));
const WOJ = arg("woj");
const POZIOM = Number(arg("poziom", "0"));
const ROZKLAD = Number(arg("rozklad", "3000"));
const ZIARNO = arg("ziarno", "7");
{ let a = [...ZIARNO!].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cl = console.log; console.log = () => {}; console.warn = () => {};
const out = (t = "") => process.stdout.write(t + "\n");

// jedna ścieżka na województwo (wszystkie 16 + nowe — automatycznie z SCIEZKI)
const poWoj = new Map<string, (typeof SCIEZKI)[number]>();
for (const sc of SCIEZKI) { const w = zpnSciezki(sc.nazwa).woj; if (!poWoj.has(w)) poWoj.set(w, sc); }
const lista = [...poWoj.entries()].filter(([w]) => !WOJ || w.startsWith(WOJ));
out(`Województwa w danych: ${poWoj.size} — ${[...poWoj.keys()].join(", ")}`);

const sr = (t: number[]) => t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
const kw = (t: number[], q: number) => { const x = [...t].sort((a, b) => a - b); return x[Math.min(x.length - 1, Math.floor(q * x.length))] ?? NaN; };
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : "—");

let bledy = 0;
const blad = (t: string) => { bledy++; out(`  ❌ ${t}`); };

function klubNaPoziomie(s: StanGry, p: number): Klub {
  const l = s.ligi[Math.min(s.ligi.length, Math.max(1, p)) - 1];
  return s.kluby[l.kluby[Math.floor(l.kluby.length / 2)]];
}

for (const [woj, sc] of lista) {
  const s = nowaGra("Tester", sc);
  const p = POZIOM || Math.min(s.ligi.length, 6);
  const k = klubNaPoziomie(s, p);
  s.mojKlub = k.id;
  k.juniorzy = [];
  zasiejAkademie(s);
  zapewnijBiografie(s);
  const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]);
  out(`\n══ ${woj.toUpperCase()} — ${k.nazwa} (${k.miasto}, poziom ${k.poziom}, akademia ${k.akademia ?? "auto"}) — akademia: ${jun.length} juniorów ══`);
  // spójność regionu: miejscowości z województwa klubu i niedaleko
  const ix = indeksTalentow(s); const pk = polozenieKlubu(ix, k);
  const odl: number[] = []; let obce = 0;
  for (const z of jun) {
    const m = z.tal?.m ? ix.poNazwie.get(z.tal.m) : undefined;
    if (!z.tal) blad(`${z.imie} ${z.nazwisko} bez kotwicy talentu`);
    if (m?.lat && pk) odl.push(km(m, pk));
    if (m?.woj && m.woj !== wojKlubu(k)) { obce++; out(`  (uwaga: ${z.imie} ${z.nazwisko} — ${m.nazwa}, woj. ${m.woj}, ${f1(pk ? km(m, pk) : 0)} km)`); }
  }
  out(`  miejscowości: mediana ${f1(kw(odl, 0.5))} km, maks ${f1(Math.max(0, ...odl))} km; spoza województwa: ${obce}`);
  if (obce > 0) blad(`miejscowości spoza województwa: ${obce}`);
  if (k.poziom >= 5 && Math.max(0, ...odl) > 60) blad(`junior klubu regionalnego z miejscowości oddalonej o ${f1(Math.max(...odl))} km`);
  // przykłady
  for (const z of [...jun].sort((a, b) => b.potencjal - a.potencjal).slice(0, ILE)) {
    const kt = kartaTalentu(s, z)!;
    out(`\n  ▶ ${z.imie} ${z.nazwisko}, ${z.wiek} l., ${z.pozS}, OVR ${Math.floor(z.umiej)} / pot. ${Math.floor(z.potencjal)} — ${kt.naglowek}`);
    for (const l of kt.linie) out(`     · ${l}`);
    const sek = sekcjaTalentu(s, z)!;
    for (const l of sek.tekst) out(`     │ ${l}`);
  }
  // roczniki (wirtualne)
  out("\n  Roczniki akademii:");
  for (const w of rocznikiAkademii(s, k)) {
    if (w.zawodnicy) out(`   ${w.kategoria.kod.padEnd(2)} U-${w.kategoria.u} (r. ${w.rocznik}): ${w.zawodnicy.length} w akademii (z rocznika trenuje ${w.dzieci}), trener ${w.trener}`);
    else out(`   ${w.kategoria.kod.padEnd(2)} U-${w.kategoria.u} (r. ${w.rocznik}): ${w.dzieci} dzieci, trener ${w.trener}; wyróżniają się: ${w.wyroznieni!.map((d) => `${d.imie} ${d.nazwisko} (${d.poz}, ${d.m}; ${d.uwaga})`).join("; ")}`);
  }
  // determinizm rocznika
  const a = JSON.stringify(rocznikKlubu(s, k, s.sezon - 9));
  const s2 = nowaGra("Tester", sc); const k2 = Object.values(s2.kluby).find((x) => x.nazwa === k.nazwa && x.miasto === k.miasto);
  const b = k2 ? JSON.stringify(rocznikKlubu(s2, k2, s2.sezon - 9)) : "";
  if (a !== b) blad("rocznik niedeterministyczny między dwiema grami tego samego regionu"); else out("  ✔ rocznik deterministyczny (dwie gry → ten sam rocznik)");
  // biografia: sekcja „Droga przez akademię” zastępuje ogólną
  const bz = biografiaZawodnika(s, jun[0]);
  if (!bz.sekcje.some((x) => x.tytul === "Droga przez akademię")) blad("biografia bez sekcji talentu");
}

// ——— rozkład potencjału i OVR: przed (stary generator) / po (z profilem talentu) ———
{
  const s = nowaGra("Tester", lista[0]?.[1] ?? SCIEZKI[0]);
  out(`\n══ ROZKŁAD (próbka ${ROZKLAD} naborów na szczebel, akademia wg renomy) ══`);
  out("  szczebel | pot. śr. przed → po | p90 przed → po | p99 przed → po | OVR śr. przed → po | perełki | profile w/n/p");
  for (const p of [1, 3, 5, 7, 9].filter((x) => x <= s.ligi.length)) {
    const k = klubNaPoziomie(s, p);
    s.mojKlub = s.ligi[0].kluby[0] === k.id ? s.ligi[0].kluby[1] : s.ligi[0].kluby[0]; // nabór AI (bez wirtualnego rocznika)
    const aN = (k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1))) / 5;
    const potA: number[] = [], potB: number[] = [], ovA: number[] = [], ovB: number[] = []; let per = 0; const prof = { w: 0, n: 0, p: 0 };
    for (let i = 0; i < ROZKLAD; i++) {
      const z = nowyZawodnik(s, k.poziom, KADRA[i % KADRA.length], { mlody: true });
      const talent = Math.random() < 0.03 + aN * 0.08;
      z.potencjal = Math.min(96, z.potencjal + Math.round(aN * 9) + (talent ? Math.floor(8 + Math.random() * 11) : 0));
      potA.push(z.potencjal); ovA.push(z.umiej);
      profilujTalent(s, z, k, "nabor");
      potB.push(z.potencjal); ovB.push(z.umiej); if (z.tal?.pr) per++; prof[z.tal!.rw]++;
      delete s.zawodnicy[z.id];
    }
    out(`  ${String(p).padStart(8)} | ${f1(sr(potA))} → ${f1(sr(potB))} | ${Math.round(kw(potA, 0.9))} → ${Math.round(kw(potB, 0.9))} | ${Math.round(kw(potA, 0.99))} → ${Math.round(kw(potB, 0.99))} | ${f1(sr(ovA))} → ${f1(sr(ovB))} | ${(100 * per / ROZKLAD).toFixed(1)}% | ${Math.round(100 * prof.w / ROZKLAD)}/${Math.round(100 * prof.n / ROZKLAD)}/${Math.round(100 * prof.p / ROZKLAD)}%`);
    if (Math.abs(sr(potB) - sr(potA)) > 1.2) blad(`dryf potencjału na szczeblu ${p}: ${f1(sr(potB) - sr(potA))}`);
    if (Math.abs(sr(ovB) - sr(ovA)) > 0.8) blad(`dryf OVR na szczeblu ${p}: ${f1(sr(ovB) - sr(ovA))}`);
  }
  // mnożnik rozwoju wg wieku — średnio ≈ 1 (neutralny dla krzywej rozwoju z laboratorium)
  const k = klubNaPoziomie(s, 5);
  const wg: Record<number, number[]> = {};
  for (let i = 0; i < ROZKLAD; i++) {
    const z = nowyZawodnik(s, k.poziom, KADRA[i % KADRA.length], { mlody: true });
    profilujTalent(s, z, k, "nabor");
    for (let w = 14; w <= 25; w++) { z.wiek = w; (wg[w] ??= []).push(mnoznikRozwojuTalentu(z)); }
    delete s.zawodnicy[z.id];
  }
  out(`  mnożnik rozwoju wg wieku (średnio): ${Object.entries(wg).map(([w, t]) => `${w}: ${sr(t).toFixed(3)}`).join(" · ")}`);
  for (const [w, t] of Object.entries(wg)) if (Math.abs(sr(t) - 1) > 0.03) blad(`mnożnik rozwoju w wieku ${w} = ${sr(t).toFixed(3)} (≠ 1)`);
}

// ——— migracja starego zapisu: juniorzy bez kotwicy dostają profil bez zmian statystyk i nazwisk ———
{
  const s = nowaGra("Tester", lista[0]?.[1] ?? SCIEZKI[0]);
  const k = klubNaPoziomie(s, 6); s.mojKlub = k.id; k.juniorzy = []; zasiejAkademie(s);
  const przed = (k.juniorzy ?? []).map((id) => { const z = s.zawodnicy[id]; delete z.tal; return `${z.imie} ${z.nazwisko} ${z.umiej} ${z.potencjal}`; });
  delete s.talenty;
  const n = zapewnijTalenty(s);
  const po = (k.juniorzy ?? []).map((id) => { const z = s.zawodnicy[id]; return `${z.imie} ${z.nazwisko} ${z.umiej} ${z.potencjal}`; });
  out(`\n══ MIGRACJA ══ uzupełniono ${n} juniorów; statystyki i nazwiska bez zmian: ${JSON.stringify(przed) === JSON.stringify(po) ? "TAK" : "NIE"}; ponownie: ${zapewnijTalenty(s)}`);
  if (JSON.stringify(przed) !== JSON.stringify(po)) blad("migracja zmieniła statystyki/nazwiska");
  const rozm = (k.juniorzy ?? []).reduce((a, id) => a + JSON.stringify(s.zawodnicy[id].tal ?? {}).length, 0);
  out(`  rozmiar kotwic: ${rozm} B na ${(k.juniorzy ?? []).length} juniorów (${Math.round(rozm / Math.max(1, (k.juniorzy ?? []).length))} B/os.); s.talenty: ${JSON.stringify(s.talenty ?? {}).length} B`);
}

// ——— symulacja sezonów: komunikaty akademii, kariera od juniora do seniora ———
if (SEZONY > 0) {
  const [woj, sc] = lista[0];
  const s = nowaGra("Tester", sc);
  const k = klubNaPoziomie(s, POZIOM || 5);
  rozpocznijKariere(s, k.id);
  out(`\n══ SYMULACJA ${SEZONY} sez. — ${woj}, ${k.nazwa} (poziom ${k.poziom}) ══`);
  const widziane = new Set<string>();
  const t0 = Date.now();
  const sledzeni = (k.juniorzy ?? []).slice(0, 4);
  for (let sz = 0; sz < SEZONY; sz++) {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 800) { s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; dalejDzien(s); }
    nowySezon(s);
    const nowe = s.wiadomosci.filter((w) => /^(⚽|🏟|💬|🎉 Debiut|🔄|🎽|📏|🧾|😕|🎒|💎|Z akademii)/.test(w.tekst) && !widziane.has(w.tekst));
    for (const w of nowe.reverse()) { widziane.add(w.tekst); out(`  [${w.sezon}/${w.kolejka}] ${w.tekst}`); }
  }
  out(`  (czas: ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const id of sledzeni) {
    const z = s.zawodnicy[id]; if (!z) { out(`  — junior ${id} opuścił świat gry (nie przebił się)`); continue; }
    const st = statusMlodego(s, z);
    out(`\n  ▶ ${z.imie} ${z.nazwisko} (${z.wiek} l., ${z.klubId ? s.kluby[z.klubId]?.nazwa : "bez klubu"}, OVR ${Math.floor(z.umiej)}/${Math.floor(z.potencjal)}) — ${st.kategoria.nazwa}`);
    for (const l of sekcjaTalentu(s, z)?.tekst ?? []) out(`     │ ${l}`);
  }
}

out(`\n${bledy ? `❌ Błędów: ${bledy}` : "✔ Wszystkie sprawdzenia przeszły"}`);
void cl;
process.exit(bledy ? 1 : 0);
