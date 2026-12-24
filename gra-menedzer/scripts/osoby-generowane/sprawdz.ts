// Wspólne sprawdzenie stanu gry: kluby III ligi i niżej bez prawdziwych osób (zawodnicy, juniorzy, trener AI, sztab).
import { czyRealnaOsoba, POZIOM_REALNYCH } from "../../src/engine/osobyGenerowane";
import type { Klub, StanGry } from "../../src/engine/types";
import { nrZespolu, zespolyKlubu } from "../../src/engine/rezerwy";

/** Klub macierzysty drużyny rezerw: pierwszy zespół tego samego klubu (rezerwy.zespolyKlubu), o ile gra w ligach
 *  z danych (E–II liga). Prawdziwy zawodnik odsunięty do WŁASNYCH rezerw prawdziwego klubu (Korona II, Cracovia II…)
 *  to realia przepisów PZPN o drużynach rezerw — nie błąd. Kluby generowane / fikcyjne — dalej bez prawdziwych osób. */
export function macierzystyRezerw(s: StanGry, k: Klub): Klub | undefined {
  const nr = nrZespolu(k); if (nr <= 1) return undefined;
  return zespolyKlubu(s, k.id).find((x) => x.id !== k.id && nrZespolu(x) < nr && x.poziom <= POZIOM_REALNYCH);
}

export function sprawdzStan(s: StanGry, opis: string): string[] {
  const bledy: string[] = [];
  for (const k of Object.values(s.kluby)) {
    if (k.poziom <= POZIOM_REALNYCH) continue;
    const macierzysty = macierzystyRezerw(s, k);
    for (const id of [...k.zawodnicy, ...(k.juniorzy ?? [])]) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (macierzysty) continue; // rezerwy prawdziwego klubu z danych: jego zawodnicy (także prawdziwi) mogą tu grać
      if (z.realny || z.dataUr || z.wartoscReal || z.kadry?.length || czyRealnaOsoba(z.imie, z.nazwisko)) bledy.push(`${opis}: zawodnik ${z.imie} ${z.nazwisko} (${k.nazwa}, poziom ${k.poziom})${z.realny ? " [realny]" : ""}`);
    }
    if (k.id !== s.mojKlub && (k.trenerReal || czyRealnaOsoba(k.trenerImie, k.trenerNazwisko))) bledy.push(`${opis}: trener ${k.trenerImie} ${k.trenerNazwisko} (${k.nazwa}, poziom ${k.poziom})`);
    for (const p of Object.values(k.sztab ?? {})) if (p && czyRealnaOsoba(p.imie, p.nazwisko)) bledy.push(`${opis}: sztab ${p.imie} ${p.nazwisko} (${k.nazwa})`);
  }
  return bledy;
}

