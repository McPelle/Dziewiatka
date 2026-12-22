// Reorganizacje lig (#134) — 2.1.22 (P104): wyłączone. Losowe „uchwały ZPN” o zmianie liczby grup i awansów nie miały
// źródła (zasada: nic nie zmyślamy). Liczby awansów i spadków wynikają wyłącznie z regulaminów ZPN 2026/27 (regulyZpn.ts)
// i z wymiany zapisanej w świecie. Funkcje zostają (ten sam interfejs dla sezon.ts); stare zapisy z polem `reorganizacja`
// wczytują się bez zmian, ale ogłoszona wcześniej reorganizacja nie wchodzi w życie.
import type { StanGry } from "./types";

/** W połowie sezonu: brak ogłoszeń (brak źródła — zob. README rozgrywkiKadry, P104). */
export function ogloszenieReorganizacji(_s: StanGry, _r: number, _n: number): string | null {
  return null;
}

/** Na koniec sezonu: nic nie zmienia liczby awansów poza regulaminem; stary wpis z zapisu jest usuwany. */
export function zastosujReorganizacje(s: StanGry): string | null {
  delete (s as unknown as { reorganizacja?: unknown }).reorganizacja;
  return null;
}
