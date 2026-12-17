// Przepisy kadrowe (runda 9b, punkty 15, 19, 21, 22, 24, 25, 29 audytu propozycji 9.12):
//  • mlodzi.ts / zgodySeniorskie.ts — 14/15-latek w seniorach po zgodzie rodziców i opinii lekarza (+ Komisja Techniczna);
//  • pensje.ts — umowy miesięczne (zł/mies.) przy rozliczeniu silnika na kolejkę, migracja tekstów zapisu;
//  • limitSpozaUe.ts — egzekwowanie limitu spoza UE wg szczebla (centralnie automat, w klasach A–C tylko po proteście);
//  • wypozyczenia.ts — limity FIFA z wypożyczeniami z zagranicy, gwarancja minut, odwołanie w oknie, raporty;
//  • przyjeciaAkademii.ts — junior w akademii po zgodzie rodziców i badaniach (czas, koszt, odmowa);
//  • wycofanie.ts — kara i degradacja za wycofanie drużyny wg szczebla i ZPN.
// Hak dzienny: dzien.ts → przepisyKadroweDnia.
import type { StanGry } from "../types";
import { dzienZgod } from "./zgodySeniorskie";
import { dzienPrzyjec } from "./przyjeciaAkademii";
import { wypozyczeniaDnia } from "./wypozyczenia";
import { utrzymajPensjeMiesieczne } from "./pensje";

export function przepisyKadroweDnia(s: StanGry): void {
  const bledy: unknown[] = [];
  for (const f of [dzienZgod, dzienPrzyjec, wypozyczeniaDnia, utrzymajPensjeMiesieczne]) {
    try { f(s); } catch (e) { bledy.push(e); }
  }
  if (bledy.length && typeof console !== "undefined") console.warn("przepisyKadrowe:", bledy[0]);
}

export * from "./stan";
export * from "./mlodzi";
export * from "./zgodySeniorskie";
export * from "./pensje";
export * from "./limitSpozaUe";
export * from "./wypozyczenia";
export * from "./przyjeciaAkademii";
export * from "./wycofanie";
