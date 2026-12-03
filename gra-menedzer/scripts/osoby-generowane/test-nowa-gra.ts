// Test: w nowej grze 0 osób z klubów III ligi i niżej pochodzi z listy prawdziwych osób (zawodnicy, juniorzy, trenerzy, sztab).
// Uruchom: npx tsx scripts/osoby-generowane/test-nowa-gra.ts [liczba_ścieżek|wszystkie] [ziarno]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { czyRealnaOsoba, POZIOM_REALNYCH, realneOsoby } from "../../src/engine/osobyGenerowane";
import type { StanGry } from "../../src/engine/types";

const arg = process.argv[2] ?? "wszystkie";
const ziarno = Number(process.argv[3] ?? 2026);
const sciezki = arg === "wszystkie" ? SCIEZKI : SCIEZKI.slice(0, Number(arg));
console.log(`Indeks prawdziwych osób z danych gry: ${realneOsoby().size}`);

export function sprawdzStan(s: StanGry, opis: string): string[] {
  const bledy: string[] = [];
  for (const k of Object.values(s.kluby)) {
    if (k.poziom <= POZIOM_REALNYCH) continue;
    for (const id of [...k.zawodnicy, ...(k.juniorzy ?? [])]) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (z.realny || z.dataUr || z.wartoscReal || z.kadry?.length || czyRealnaOsoba(z.imie, z.nazwisko)) bledy.push(`${opis}: zawodnik ${z.imie} ${z.nazwisko} (${k.nazwa}, poziom ${k.poziom})${z.realny ? " [realny]" : ""}`);
    }
    if (k.id !== s.mojKlub && (k.trenerReal || czyRealnaOsoba(k.trenerImie, k.trenerNazwisko))) bledy.push(`${opis}: trener ${k.trenerImie} ${k.trenerNazwisko} (${k.nazwa}, poziom ${k.poziom})`);
    for (const p of Object.values(k.sztab ?? {})) if (p && czyRealnaOsoba(p.imie, p.nazwisko)) bledy.push(`${opis}: sztab ${p.imie} ${p.nazwisko} (${k.nazwa})`);
  }
  return bledy;
}

let bledy: string[] = [], osob = 0, realnychWyzej = 0;
const wiekPoz: Record<number, number[]> = {};
for (const [i, sc] of sciezki.entries()) {
  ustawZiarno(ziarno + i);
  const s = nowaGra("Test", sc);
  const lig = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, lig.kluby[0]);
  bledy = bledy.concat(sprawdzStan(s, sc.id));
  for (const k of Object.values(s.kluby)) {
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (k.poziom > POZIOM_REALNYCH) { osob++; (wiekPoz[k.poziom] ??= []).push(z.wiek); } else if (z.realny) realnychWyzej++;
    }
  }
}
for (const b of bledy.slice(0, 40)) console.log("✗", b);
console.log(`Ścieżki: ${sciezki.length}; zawodników III liga i niżej: ${osob}; prawdziwych w E–2. Lidze: ${realnychWyzej}`);
for (const [p, w] of Object.entries(wiekPoz)) {
  const sr = w.reduce((a, b) => a + b, 0) / w.length; const u21 = w.filter((x) => x <= 21).length / w.length; const s33 = w.filter((x) => x >= 33).length / w.length;
  console.log(`  poziom ${p}: n=${w.length}, średni wiek ${sr.toFixed(1)}, ≤21 l.: ${(u21 * 100).toFixed(0)}%, 33+ l.: ${(s33 * 100).toFixed(0)}%, min ${Math.min(...w)}, max ${Math.max(...w)}`);
}
console.log(bledy.length ? `BŁĄD: ${bledy.length} osób z listy prawdziwych w III lidze i niżej` : "OK: 0 osób z listy prawdziwych w III lidze i niżej");
process.exit(bledy.length ? 1 : 0);
