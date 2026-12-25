import type { StanGry } from "../engine/types";
/** Wiek osoby (sztab, trener) w bieżącym sezonie — z daty urodzenia „DD.MM.RRRR”, pola wiek albo undefined. */
export function wiekOsoby(s: StanGry, o: { dataUr?: string; urodzony?: string; wiek?: number } | undefined): number | undefined {
  if (!o) return undefined;
  const d = o.dataUr ?? o.urodzony;
  const m = d?.match(/(\d{4})\s*$/);
  if (m) return s.sezon - Number(m[1]);
  return o.wiek;
}

/** Łatka 1.6.6: wiek trenera gracza do portretu (wcześniej portret dostawał wiek domyślny z DNA — trener nie starzał się przez
 *  całą karierę). Z daty urodzenia (Profil trenera), a bez niej: wiek domyślny z DNA w sezonie startu gry (2026/27) + sezony kariery. */
export function wiekTreneraGracza(s: Pick<StanGry, "sezon" | "trenerDataUr" | "trenerDna"> & Partial<Pick<StanGry, "trener" | "trenerSeed">>): number | undefined {
  const z = s as Partial<StanGry>; const kz = z.karieraZawodnika && z.mojKlub ? z.kluby?.[z.mojKlub] : undefined;
  if (kz) return kz.trenerWiek; // Z7: kariera zawodnika — wiek trenera AI klubu (jak na stronie klubu)
  const m = s.trenerDataUr?.match(/(\d{4})\s*$/);
  if (m) return s.sezon - Number(m[1]);
  return wiekDomyslny(dnaTreneraGracza(s), "trener") + Math.max(0, s.sezon - SEZON_STARTU_GRY);
}

/** P6: JEDNO DNA wyglądu trenera gracza dla portretu, profilu, konferencji, rozmów i scen 3D. Kariery bez kreatora menedżera nie
 *  mają s.trenerDna — wcześniej pulpit liczył twarz z napisu imienia, widok klubu z klucza „trener”, a sceny 3D z DNA domyślnego,
 *  więc ten sam trener bywał raz łysy, raz z brodą. Teraz wszędzie: zapisane DNA albo trwały klucz z imienia (dnaOsoby). */
export function dnaTreneraGracza(s: Partial<Pick<StanGry, "trenerDna" | "trener" | "trenerSeed">>): number {
  // Z7 (2.1.26): kariera zawodnika — „trener” to trener AI klubu zawodnika: DNA osoby z danych klubu (jak na stronie każdego klubu)
  const z = s as Partial<StanGry>; if (z.karieraZawodnika && z.kluby && z.mojKlub && z.kluby[z.mojKlub]) return dnaTreneraOsoby(z as StanGry, z.mojKlub);
  return dnaOsoby("trener", s.trenerSeed ?? s.trener ?? "Trener", s.trenerDna);
}
const SEZON_STARTU_GRY = 2026; // engine/swiat.nowaGra: sezon 2026/27

import { wiekDomyslny } from "../engine/generatorStarzenia";
import { dnaOsoby } from "../engine/dna";
import { dnaTreneraOsoby } from "../engine/generatorAkcji/trenerAI"; // Z7
import { WIEK_MLODZIEZOWCA } from "../engine/swiat";
/** Najstarszy rocznik młodzieżowca w danym sezonie (sezon − WIEK_MLODZIEZOWCA, np. 2026/27 → 2006) — do tekstów UI. */
export const rocznikMlodziezowca = (sezon: number) => sezon - WIEK_MLODZIEZOWCA;
/** Tekst „rocznik 2006 i młodsi” liczony z sezonu. */
export const tekstRocznika = (sezon: number) => `rocznik ${rocznikMlodziezowca(sezon)} i młodsi`;
