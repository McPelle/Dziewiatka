// Wspólne sprawdzenie stanu gry: kluby III ligi i niżej bez prawdziwych osób (zawodnicy, juniorzy, trener AI, sztab).
import { czyRealnaOsoba, POZIOM_REALNYCH } from "../../src/engine/osobyGenerowane";
import type { StanGry } from "../../src/engine/types";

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

