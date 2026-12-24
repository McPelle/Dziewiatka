// Charakter prezesa (DNA, generatorZyciaKlubu.charakterZycia) w decyzjach zarządu — nadrzędne gracza 23.12: charakter każdej
// osoby wpływa na jej decyzje. Próg zaufania, przy którym zarząd zwalnia trenera, przesuwa się o najwyżej ±4 pkt: prezes
// ugodowy i spokojny czeka dłużej, wybuchowy i ambitny krócej (MODEL — brak danych o wpływie osobowości prezesa na zwolnienia;
// zakres ±4 pkt to ok. połowa odstępu progów sąsiednich poziomów trudności).
import type { StanGry } from "../types";
import { charakterZycia } from "../generatorZyciaKlubu/ludzie";

/** Prezes klubu z ludzi świata (slot „k:<klubId>|prezes|0”); brak — undefined. */
export function prezesKlubu(s: StanGry, klubId: string) {
  const L = s.ludzieSwiata; const id = L?.sloty?.[`k:${klubId}|prezes|0`]; return id ? L!.osoby[id] : undefined;
}
/** Przesunięcie progu zwolnienia [pkt zaufania]: ujemne = cierpliwszy zarząd. */
export function korektaProguZwolnienia(s: StanGry, klubId: string = s.mojKlub): number {
  const p = prezesKlubu(s, klubId); const k = s.kluby[klubId]; if (!p || !k) return 0;
  const c = charakterZycia(s, "prezes", p.dna, p.wiek, k.poziom);
  const niecierpliwosc = (c.temperament + c.ambicja) / 2 - c.ugodowosc; // ok. −1 … 1
  return Math.round(Math.max(-4, Math.min(4, niecierpliwosc * 6)) * 10) / 10;
}
