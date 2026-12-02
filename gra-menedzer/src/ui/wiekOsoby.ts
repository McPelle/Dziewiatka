import type { StanGry } from "../engine/types";
/** Wiek osoby (sztab, trener) w bieżącym sezonie — z daty urodzenia „DD.MM.RRRR”, pola wiek albo undefined. */
export function wiekOsoby(s: StanGry, o: { dataUr?: string; urodzony?: string; wiek?: number } | undefined): number | undefined {
  if (!o) return undefined;
  const d = o.dataUr ?? o.urodzony;
  const m = d?.match(/(\d{4})\s*$/);
  if (m) return s.sezon - Number(m[1]);
  return o.wiek;
}

import { WIEK_MLODZIEZOWCA } from "../engine/swiat";
/** Najstarszy rocznik młodzieżowca w danym sezonie (sezon − WIEK_MLODZIEZOWCA, np. 2026/27 → 2006) — do tekstów UI. */
export const rocznikMlodziezowca = (sezon: number) => sezon - WIEK_MLODZIEZOWCA;
/** Tekst „rocznik 2006 i młodsi” liczony z sezonu. */
export const tekstRocznika = (sezon: number) => `rocznik ${rocznikMlodziezowca(sezon)} i młodsi`;
