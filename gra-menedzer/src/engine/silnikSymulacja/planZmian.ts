// Plan zmian trenera AI — ile zmian wykorzysta w meczu (centralne ligi ~3–5, niższe częściej komplet, zmiany powrotne — rotacja).
// JEDNA reguła dla meczu symulowanego (engine/mecz.ts: przygotuj) i meczu na żywo / tła (meczNaZywo: trener AI) — P114 / P52:
// ta sama liczba zmian, więc te same świeże nogi i ten sam doliczony czas (Przepis 7.3) w obu silnikach. MODEL GRY.
import { losInt } from "../losuj";

export function planZmian(limit: number, powrotne: boolean): number {
  return powrotne ? losInt(5, 9) : limit >= 7 ? losInt(3, limit) : losInt(Math.max(2, limit - 2), limit);
}
/** Ile zmian zrobić w bieżącym oknie trenera AI (okno i z liczby okien), by zrealizować plan; null — czekaj na kolejne okno. */
export function zmianyWOknie(o: { plan: number; zrobione: number; okno: number; okien: number; wolnychPrzerw: number | null; r: number }): number {
  const brak = o.plan - o.zrobione; if (brak <= 0) return 0;
  const zostalo = o.okien - o.okno; // łącznie z bieżącym
  const przerw = o.wolnychPrzerw == null ? zostalo : Math.min(zostalo, o.wolnychPrzerw);
  if (przerw <= 0) return 0;
  if (przerw < zostalo && o.r >= przerw / zostalo && o.okno < o.okien - 1) return 0; // mniej przerw niż okien — część okien pomija
  return Math.ceil(brak / przerw);
}
