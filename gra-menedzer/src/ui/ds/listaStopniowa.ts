// P6: wirtualizacja długich list (kadra, sztab, rynek) bez przebudowy ekranów na FlatList w kolumnach układu:
//  • useStopniowo — pierwsze wiersze od razu, reszta partiami w bezczynności przeglądarki (portrety 3D i wiersze nie blokują
//    wejścia na ekran; na natywnych partie co klatkę),
//  • wierszWirtualny — na webie `content-visibility: auto` z przewidywaną wysokością: przeglądarka nie układa i nie rysuje
//    wierszy poza ekranem (jak lista wirtualna), a przewijanie i wyszukiwanie w przeglądarce działają jak dotąd.
import { useEffect, useState } from "react";
import { Platform } from "react-native";

type Bezczynnosc = (cb: () => void, o?: { timeout: number }) => number;
const wBezczynnosci = (cb: () => void): (() => void) => {
  const g = globalThis as unknown as { requestIdleCallback?: Bezczynnosc; cancelIdleCallback?: (n: number) => void };
  if (typeof g.requestIdleCallback === "function") { const n = g.requestIdleCallback(cb, { timeout: 120 }); return () => g.cancelIdleCallback?.(n); }
  const t = setTimeout(cb, 16); return () => clearTimeout(t);
};

/** Ile wierszy listy z `ile` renderować teraz: `start` od razu, potem co `krok` w bezczynności, aż do całości. */
export function useStopniowo(ile: number, start = 14, krok = 16): number {
  const [n, setN] = useState(() => Math.min(ile, start));
  useEffect(() => {
    if (n >= ile) return;
    return wBezczynnosci(() => setN((x) => Math.min(ile, x + krok)));
  }, [n, ile, krok]);
  return Math.min(n, ile) < Math.min(ile, start) ? Math.min(ile, start) : Math.min(n, ile);
}

/** Wiersz listy wirtualnej (web): nie układany i nie rysowany poza ekranem; `wys` — przewidywana wysokość wiersza [px]. */
export const wierszWirtualny = (wys: number): object =>
  Platform.OS === "web" ? ({ contentVisibility: "auto", containIntrinsicSize: `auto ${Math.round(wys)}px` } as object) : {};
