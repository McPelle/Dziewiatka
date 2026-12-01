import type { StanGry } from "../engine/types";
/** Wiek osoby (sztab, trener) w bieżącym sezonie — z daty urodzenia „DD.MM.RRRR”, pola wiek albo undefined. */
export function wiekOsoby(s: StanGry, o: { dataUr?: string; urodzony?: string; wiek?: number } | undefined): number | undefined {
  if (!o) return undefined;
  const d = o.dataUr ?? o.urodzony;
  const m = d?.match(/(\d{4})\s*$/);
  if (m) return s.sezon - Number(m[1]);
  return o.wiek;
}
