// Haki księgi finansów wołane z pętli gry (dzien.ts, sezon.ts) — składają rdzeń księgi z monitoringiem UEFA
// bez cyklu importów (ksiega.ts nie zna uefaKosztyKadry.ts).
import type { StanGry } from "../types";
import { probkaKasy, przelomSezonuKsiegi, uzgodnij } from "./ksiega";
import { ostrzezenieWskaznikaKadry, rozliczWskaznikKadry } from "./uefaKosztyKadry";

/** Koniec dnia gry: domknięcie niezaksięgowanych zmian, tygodniowa próbka kasy, ostrzeżenia wskaźnika kosztów kadry UEFA. */
export function koniecDniaKsiegi(s: StanGry, dzien: number): void {
  try { uzgodnij(s, "inne", "koniec-dnia"); probkaKasy(s, dzien); } catch { /* księga nie może zatrzymać dnia */ }
  try { const n = s.ksiega?.kasa.length ?? 0; if (n && s.ksiega!.kasa[n - 1][0] === dzien) ostrzezenieWskaznikaKadry(s); } catch { /* j.w. */ }
}

/** Przełom sezonu (przed `s.sezon++`): rozliczenie wskaźnika kosztów kadry UEFA, potem zamknięcie sezonu w księdze. */
export function przelomSezonuFinansow(s: StanGry): void {
  try { uzgodnij(s, "inne", "przelom"); rozliczWskaznikKadry(s); } catch { /* bez kary */ }
  przelomSezonuKsiegi(s);
}
