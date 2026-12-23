// Antydoping — WSPÓLNY moduł zasad dla piłki 11-osobowej, futsalu i piłki plażowej (sesja 3, 2.1.19 — P147). Czyste funkcje, bez losu i bez haków
// w silniku meczu 11-osobowego (do importu przez inne działy — jedno źródło zasad).
// Źródła: ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie (Dz.U. 2017 poz. 1051; t.j. Dz.U. 2022 poz. 1258) — Polska Agencja Antydopingowa
// (POLADA); przepisy obowiązują polskie związki sportowe i ich zawodników — bez odrębnych zasad dla futsalu i piłki plażowej (wszystkie
// dyscypliny PZPN). Przepisy Antydopingowe POLADA 2021 (wersja 1.3, na podstawie Światowego Kodeksu Antydopingowego WADA 2021), art. 10.2.1 —
// 4 lata dyskwalifikacji (substancja niespecyficzna, chyba że zawodnik wykaże brak umyślności; substancja specyficzna — gdy POLADA wykaże
// umyślność), art. 10.2.2 — w pozostałych przypadkach 2 lata; obniżenia — art. 10.5–10.7.
export type Substancja = "niespecyficzna" | "specyficzna";
export const ANTYDOPING = { organ: "Polska Agencja Antydopingowa (POLADA)", kara: { umyslnie: 4, pozostale: 2 }, dyscypliny: ["piłka nożna", "futsal", "piłka nożna plażowa"] };
/** Okres dyskwalifikacji (lata) wg art. 10.2 Przepisów Antydopingowych POLADA 2021 (bez obniżeń z art. 10.5–10.7). */
export function okresDyskwalifikacji(substancja: Substancja, o: { zawodnikWykazalBrakUmyslnosci?: boolean; agencjaWykazalaUmyslnosc?: boolean }): number {
  if (substancja === "niespecyficzna") return o.zawodnikWykazalBrakUmyslnosci ? ANTYDOPING.kara.pozostale : ANTYDOPING.kara.umyslnie;
  return o.agencjaWykazalaUmyslnosc ? ANTYDOPING.kara.umyslnie : ANTYDOPING.kara.pozostale;
}
/** Dyskwalifikacja obejmuje wszystkie dyscypliny związku (piłka, futsal, plaża) — jeden zawodnik, jedna kara. */
export const dyskwalifikacjaObejmuje = () => ANTYDOPING.dyscypliny;
