// Statystyki sędziów z rozegranych meczów (wyniki wszystkich lig w stanie gry). Kartki i karne są znane tylko z meczów, dla których
// silnik zapisał zdarzenia (mecze gracza) — pozostałe liczą się do liczby meczów i bilansu gospodarzy.
import type { StanGry } from "../types";

export interface StatSedziego { glowny: string; mecze: number; meczeZeZdarzeniami: number; zolte: number; czerwone: number; karne: number; wygraneGosp: number; remisy: number; wygraneGosci: number }
export const naMecz = (x: number, n: number) => (n ? Math.round((x / n) * 100) / 100 : 0);

/** Statystyki wszystkich sędziów głównych w bieżącym sezonie (opcjonalnie tylko wybrana liga). */
export function statystykiSedziow(s: StanGry, poziom?: number): StatSedziego[] {
  const m = new Map<string, StatSedziego>();
  for (const l of s.ligi) {
    if (poziom != null && l.poziom !== poziom) continue;
    for (const kol of l.wyniki) for (const w of kol ?? []) {
      if (!w?.sedzia?.glowny || w.anulowany || w.walkower) continue;
      const st = m.get(w.sedzia.glowny) ?? { glowny: w.sedzia.glowny, mecze: 0, meczeZeZdarzeniami: 0, zolte: 0, czerwone: 0, karne: 0, wygraneGosp: 0, remisy: 0, wygraneGosci: 0 };
      st.mecze++;
      if (w.gd > w.gg) st.wygraneGosp++; else if (w.gd === w.gg) st.remisy++; else st.wygraneGosci++;
      if (w.zdarzenia) {
        st.meczeZeZdarzeniami++;
        for (const z of w.zdarzenia) { if (z.typ === "zolta") st.zolte++; else if (z.typ === "czerwona") st.czerwone++; else if (z.typ === "karny") st.karne++; }
      }
      m.set(w.sedzia.glowny, st);
    }
  }
  return [...m.values()].sort((a, b) => b.mecze - a.mecze || a.glowny.localeCompare(b.glowny));
}
/** Jedno zdanie do zapowiedzi/transmisji. */
export function opisStatystyk(st: StatSedziego | undefined): string | undefined {
  if (!st) return undefined;
  const n = st.meczeZeZdarzeniami;
  return `${st.glowny}: ${st.mecze} mecz${st.mecze === 1 ? "" : st.mecze < 5 ? "e" : "ów"} w sezonie` + (n ? `, ${naMecz(st.zolte, n)} żółtej kartki na mecz, ${st.karne} karn${st.karne === 1 ? "y" : "ych"}` : "");
}
