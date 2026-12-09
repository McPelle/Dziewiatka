// Stan „uczciwości rozgrywek” w zapisie (lekki): rejestr zgłoszeń/spraw klubu gracza (raport integralności) i znaczniki sezonu.
import type { StanGry } from "../types";

export type StatusSprawy = "zgloszona" | "w toku" | "zamknieta" | "ukarana" | "przemilczana";
export interface WpisIntegralnosci { sezon: number; data: string; tytul: string; status: StatusSprawy; opis: string; id: string }
export interface StanUczciwosci { wpisy: WpisIntegralnosci[]; szkolenie?: number; zgloszenia?: number; przemilczenia?: number }

export function stanUczciwosci(s: StanGry): StanUczciwosci {
  const x = (s.uczciwosc ??= { wpisy: [] });
  x.wpisy ??= [];
  return x;
}
const fmt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
/** Dopisz albo zaktualizuj sprawę w raporcie (po id łańcucha). */
export function wpisz(s: StanGry, data: Date, id: string, tytul: string, status: StatusSprawy, opis: string): void {
  const st = stanUczciwosci(s);
  const i = st.wpisy.findIndex((w) => w.id === id);
  const w: WpisIntegralnosci = { id, sezon: s.sezon, data: fmt(data), tytul, status, opis };
  if (i >= 0) st.wpisy[i] = { ...st.wpisy[i], status, opis, data: w.data }; else st.wpisy.unshift(w);
  st.wpisy = st.wpisy.slice(0, 16);
}
