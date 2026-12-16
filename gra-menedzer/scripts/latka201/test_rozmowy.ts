// Tester generatora rozmów szatni (łatka 2.0.1) — unikalność pełnych tekstów:
//  A. ≥ 100 000 rozmów (prośby, gesty, głosowania) w wielu klubach, z wieloma zawodnikami i trenerami, przez 10 sezonów —
//     0 identycznych pełnych tekstów (porównanie całych tekstów, nie haszy);
//  B. jedna para zawodnik–trener przez 10 sezonów: 0 identycznych tekstów i 0 powtórzonych zdań w jednej rozmowie;
//  C. zgodność płci (trenerka / trener) w próbce + korektor językowy (lowca-bledow);
//  D. determinizm: ten sam zapis i ziarno → te same teksty;
//  E. zapis/wczytanie zachowuje strażnika (hasze) i ciąg dalszy jest identyczny.
//   npx tsx scripts/latka201/test_rozmowy.ts [--ile 100000]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { hasze, ileHaszy, haszTekstu, tekstZnany, zapamietajTekst, LIMIT_HASZY, rozmowaOProsbe, scenkaGestu, scenkaWyborow, maPowtorzoneZdanie, type FaktyProsby, type TematRozmowy, type TonRozmowy, type DecyzjaRozmowy } from "../../src/engine/generatorRozmow";
import { faktyProsby } from "../../src/engine/szatnia";
import type { ProsbaZawodnika } from "../../src/engine/szatnia";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const ILE = Number(argv[argv.indexOf("--ile") + 1] || 100000) || 100000;
let bledy = 0;
const wynik = (ok: boolean, opis: string, info: string[] = []) => { console.log(`${ok ? "✓" : "✗"} ${opis}`); for (const i of info) console.log(`   ${i}`); if (!ok) bledy++; };

const TEMATY: TematRozmowy[] = ["minuty", "pozycja", "kapitan", "karne", "wolne", "rozne", "lider"];
const TONY: TonRozmowy[] = ["spokojnie", "stanowczo", "ultimatum"];
const prosbaZ = (t: TematRozmowy, z: { poz: string }): ProsbaZawodnika => t === "minuty" ? { temat: "minuty" } : t === "pozycja" ? { temat: "pozycja", poz: z.poz === "NAP" ? "SO" : "SP" } : { temat: "rola", rola: t };
const IMIONA_TR = ["Jan", "Marek", "Anna", "Piotr", "Katarzyna", "Tomasz", "Magdalena", "Robert", "Ewa", "Kuba"];
const NAZW_TR = ["Nowak", "Wójcik", "Kamińska", "Lis", "Zając", "Pawlak", "Krawczyk", "Sobczak", "Dudek", "Mazur"];

function swiat(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]); s.taktyka.auto = true;
  return s;
}
/** Ustawia „moment” zapisu: klub prowadzony w grze, trener, sezon, kolejka, dzień. */
function moment(s: StanGry, klub: string, trener: string, sezon: number, kolejka: number, dzien: number) {
  s.mojKlub = klub; s.trener = trener; s.sezon = sezon; s.kolejka = kolejka; (s as { licznikDni?: number }).licznikDni = dzien; s.dzien = dzien % 7;
  s.taktyka.sklad = s.kluby[klub].zawodnicy.slice(0, 11);
}

// ——— A. 100 000 rozmów ———
{
  const t0 = performance.now();
  const s = swiat(2026);
  const kluby = s.ligi.flatMap((l) => l.kluby).filter((k) => (s.kluby[k]?.zawodnicy.length ?? 0) >= 14);
  const teksty = new Set<string>(); let n = 0, dupl = 0, prob = 0, zdPowt = 0, nP = 0, nG = 0, nW = 0;
  const przyklady: string[] = [];
  let i = 0;
  outer: for (let runda = 0; ; runda++) {
    const sezon = 2026 + (runda % 10), tydz = Math.floor(runda / 10); // 10 sezonów, w każdym kolejne tygodnie rozmów
    for (const [ki, klub] of kluby.entries()) {
      const tr = `${IMIONA_TR[(ki + sezon) % IMIONA_TR.length]} ${NAZW_TR[(ki * 3 + sezon) % NAZW_TR.length]}`;
      const kadra = s.kluby[klub].zawodnicy;
      for (let j = 0; j < kadra.length; j++) {
        if (n >= ILE) break outer;
        i++;
        moment(s, klub, tr, sezon, tydz % 34, sezon * 400 + tydz * 7 + (j % 7));
        const zid = kadra[j]; const z = s.zawodnicy[zid];
        let tekst: string;
        if (i % 20 === 0) { const w = scenkaWyborow(s, klub, kadra.slice(0, 3).map((id, x) => ({ id, glosy: 9 - x * 3 }))); tekst = w.map((l) => l.tekst).join("\n"); nW++; }
        else if (i % 6 === 0) { tekst = scenkaGestu(s, zid, kadra[(j + 1 + (i % 5)) % kadra.length], (["rozmowa", "trening", "wyjscie"] as const)[i % 3]); nG++; }
        else {
          const t = TEMATY[i % TEMATY.length], ton = TONY[(i >> 2) % 3];
          const f: FaktyProsby = faktyProsby(s, zid, prosbaZ(t, z), ton);
          const d: DecyzjaRozmowy = (i >> 3) % 2 ? "odmowa" : t === "minuty" ? "obietnica" : "zgoda";
          const r = rozmowaOProsbe(s, zid, f, d); tekst = r.tekst; prob += r.proby - 1; nP++;
          if (maPowtorzoneZdanie(r.tekst)) zdPowt++;
          if (przyklady.length < 2 && i % 997 === 1) przyklady.push(r.linie.map((l) => `[${l.kto}] ${l.tekst}`).join("\n      "));
        }
        n++; if (teksty.has(tekst)) dupl++; else teksty.add(tekst);
      }
    }
  }
  wynik(n >= ILE && dupl === 0 && zdPowt === 0, `${n} rozmów w ${kluby.length} klubach przez 10 sezonów — identyczne pełne teksty: ${dupl}`, [
    `prośby ${nP}, gesty ${nG}, głosowania ${nW} · ponowne losowania strażnika: ${prob} · rozmowy z powtórzonym zdaniem: ${zdPowt} · ${((performance.now() - t0) / 1000).toFixed(0)} s`,
    ...przyklady.map((p) => `przykład:\n      ${p}`),
  ]);
}

// ——— B. para zawodnik–trener przez 10 sezonów ———
{
  const s = swiat(11);
  const klub = s.mojKlub; const kadra = s.kluby[klub].zawodnicy; const zid = kadra[5]; const z = s.zawodnicy[zid];
  const teksty = new Set<string>(); let n = 0, dupl = 0, zdPowt = 0;
  for (let sezon = 2026; sezon < 2036; sezon++) for (let tydz = 0; tydz < 44; tydz++) {
    moment(s, klub, "Marek Pawlak", sezon, tydz % 34, sezon * 400 + tydz * 7);
    z.forma = ((tydz * 7 + sezon) % 9) - 4; z.relacja = 30 + ((tydz * 13) % 60);
    const t = TEMATY[(tydz + sezon) % TEMATY.length], ton = TONY[tydz % 3];
    const r = rozmowaOProsbe(s, zid, faktyProsby(s, zid, prosbaZ(t, z), ton), tydz % 3 === 0 ? "odmowa" : t === "minuty" ? "obietnica" : "zgoda");
    n++; if (teksty.has(r.tekst)) dupl++; teksty.add(r.tekst); if (maPowtorzoneZdanie(r.tekst)) zdPowt++;
    if (tydz % 4 === 0) { const g = scenkaGestu(s, zid, kadra[(tydz % 10) + 1], (["rozmowa", "trening", "wyjscie"] as const)[tydz % 3]); n++; if (teksty.has(g)) dupl++; teksty.add(g); }
  }
  wynik(dupl === 0 && zdPowt === 0, `para ${z.imie} ${z.nazwisko} – trener Marek Pawlak, 10 sezonów: ${n} tekstów, identycznych ${dupl}, z powtórzonym zdaniem ${zdPowt}`);
}

// ——— C. płeć i korektor ———
{
  const s = swiat(31);
  const klub = s.mojKlub; const kadra = s.kluby[klub].zawodnicy;
  let zleK = 0, zleM = 0, korekta = 0, n = 0; const uwagi: string[] = [];
  for (const [trener, plec] of [["Anna Kamińska", "K"], ["Piotr Lis", "M"]] as const) for (let i = 0; i < 400; i++) {
    moment(s, klub, trener, 2026 + (i % 5), i % 30, 1000 + i * 3);
    const zid = kadra[i % kadra.length]; const z = s.zawodnicy[zid];
    const t = TEMATY[i % TEMATY.length];
    const r = rozmowaOProsbe(s, zid, faktyProsby(s, zid, prosbaZ(t, z), TONY[i % 3]), i % 2 ? "odmowa" : t === "minuty" ? "obietnica" : "zgoda"); n++;
    const zaw = r.linie.filter((l) => l.kto === "zawodnik").map((l) => l.tekst).join(" "), tr = r.linie.filter((l) => l.kto === "trener").map((l) => l.tekst).join(" ");
    if (plec === "K") { if (/\b(pan|pana|panu|panem|Panie)\b/.test(zaw) || /\b\w+łem\b/.test(tr)) { zleK++; if (uwagi.length < 3) uwagi.push(`trenerka: ${(zaw + " | " + tr).slice(0, 200)}`); } }
    else if (/\b(pani|Pani|[Tt]renerko|[Ss]zefowo)\b/.test(zaw) || /\b\w+łam\b/.test(tr)) { zleM++; if (uwagi.length < 3) uwagi.push(`trener: ${(zaw + " | " + tr).slice(0, 200)}`); }
    for (const l of r.linie) for (const u of sprawdzTekst(l.tekst)) if (u.waga === "blad") { korekta++; if (uwagi.length < 6) uwagi.push(`korektor: ${u.opis} — „${u.fragment}”`); }
  }
  wynik(zleK === 0 && zleM === 0 && korekta === 0, `zgodność płci i korektor: ${n} rozmów (trenerka / trener) — błędy płci ${zleK}/${zleM}, błędy korektora ${korekta}`, uwagi);
}

// ——— D. determinizm i E. zapis/wczytanie ———
{
  const seria = (s: StanGry, od: number, ile: number) => {
    const klub = s.mojKlub; const kadra = s.kluby[klub].zawodnicy; const out: string[] = [];
    for (let i = od; i < od + ile; i++) {
      moment(s, klub, "Ewa Sobczak", 2027, i % 30, 2000 + i);
      const zid = kadra[i % kadra.length]; const z = s.zawodnicy[zid]; const t = TEMATY[i % 7];
      out.push(rozmowaOProsbe(s, zid, faktyProsby(s, zid, prosbaZ(t, z), TONY[i % 3]), i % 2 ? "odmowa" : t === "minuty" ? "obietnica" : "zgoda").tekst);
    }
    return out;
  };
  const a = swiat(77), b = swiat(77);
  const ta = seria(a, 0, 300), tb = seria(b, 0, 300);
  wynik(ta.every((x, i) => x === tb[i]), `determinizm: dwa zapisy z tym samym ziarnem → ${ta.length} identycznych rozmów`);
  // zapis/wczytanie: hasze przeżywają, ciąg dalszy identyczny, powtórka tego samego momentu daje nowy wariant
  const w = przygotujZTekstu(JSON.stringify(a)) as StanGry;
  const ua = hasze(a), uw = hasze(w);
  const dalejA = seria(a, 300, 50), dalejW = seria(w, 300, 50);
  const powtA = seria(a, 0, 20), stare = new Set(ta);
  const ok1 = ua.length === uw.length && ua.length > 0 && ua.every((x, i) => x === uw[i]), ok2 = dalejA.every((x, i) => x === dalejW[i]);
  if (!ok1 || !ok2) { const k = dalejA.findIndex((x, i) => x !== dalejW[i]); console.log(`   hasze ${ok1 ? "ok" : "różne"} (${ua.length}/${uw.length}); pierwsza różnica ${k}:\n   ${dalejA[k]?.slice(0, 300)}\n   ${dalejW[k]?.slice(0, 300)}`); }
  wynik(ua.length === uw.length && ua.length > 0 && ua.every((x, i) => x === uw[i]) && dalejA.every((x, i) => x === dalejW[i]) && powtA.every((x) => !stare.has(x)),
    `zapis/wczytanie: strażnik ${uw.length} haszy zachowany, dalsze 50 rozmów identyczne, powtórzony moment → ${powtA.filter((x) => !stare.has(x)).length}/20 nowych wariantów`);
}

// ——— F. zwarty zapis strażnika: ≥ 100 000 tekstów, rozmiar w zapisie, migracja starego formatu ———
{
  const s = swiat(5);
  for (let i = 0; i < 100000; i++) zapamietajTekst(s, `tekst testowy numer ${i} · ${i * 7919}`);
  const p = (s as unknown as { pamiecRozmow: { uhB?: string; uhR?: number[] } }).pamiecRozmow;
  const kb = Math.round(JSON.stringify({ uhB: p.uhB, uhR: p.uhR }).length / 1024);
  const pamieta = [0, 1, 50000, 99999].every((i) => tekstZnany(s, `tekst testowy numer ${i} · ${i * 7919}`));
  const w = przygotujZTekstu(JSON.stringify(s)) as StanGry;
  const poWczytaniu = [0, 77777, 99999].every((i) => tekstZnany(w, `tekst testowy numer ${i} · ${i * 7919}`));
  // migracja: stary format `uh: number[]` → trójki base64, hasze zachowane
  const m = swiat(6); const n0 = ileHaszy(m); const stare = ["Stary tekst A.", "Stary tekst B.", "Stary tekst C.", "Stary tekst D."];
  (m as unknown as { pamiecRozmow: { uh?: number[] } }).pamiecRozmow.uh = stare.map((x) => haszTekstu(x));
  const zmigrowane = stare.every((x) => tekstZnany(m, x)) && !("uh" in (m as unknown as { pamiecRozmow: object }).pamiecRozmow) && ileHaszy(m) === n0 + 4;
  wynik(ileHaszy(s) >= 100000 && ileHaszy(s) <= LIMIT_HASZY + 3000 && pamieta && poWczytaniu && zmigrowane,
    `zwarty strażnik: ${ileHaszy(s)} haszy (limit ${LIMIT_HASZY}) = ${kb} kB w zapisie · pamięta najstarszy i najnowszy: ${pamieta ? "tak" : "NIE"} · po wczytaniu: ${poWczytaniu ? "tak" : "NIE"} · migracja starego formatu: ${zmigrowane ? "tak" : "NIE"}`);
}

console.log(`\n${bledy ? `✗ błędów: ${bledy}` : "✓ bez błędów"}`);
process.exit(bledy ? 1 : 0);
