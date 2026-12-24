// B5 (łowca, ziarno 2120): kluby AI bez bramkarza (Widzew, Sandecja, GLKS Głusk, Dąbrowiak). Porządki kadr (kadryLimity/ai)
// chroniły drugiego bramkarza, ale inne drogi odejścia — rynek AI (kupno i wypożyczenie), wypożyczenia młodzieżowców,
// powroty weteranów do klubu-wychowawcy, wyjazdy za granicę i do pracy, odejścia zawodowców po spadku — brały bramkarza
// bez względu na to, ilu klub ich ma. Tygodniowa kontrola kadry (aktualizacjaSwiata → kadraTygodniaAI) łata braki tylko
// w tygodniu kolejki ligi gracza, więc klub mógł wyjść na mecz w tle bez bramkarza. Moduł bez zależności (tylko typy) —
// importują go sezon.ts, generatorRynku i rynekRealia bez cykli.
import type { Klub, StanGry, Zawodnik } from "../types";

/** Ilu bramkarzy klub AI zawsze zostawia sobie w kadrze (MODEL: dwóch — podstawowy i zmiennik do protokołu). */
export const MIN_BRAMKARZY_AI = 2;

/** Liczba bramkarzy w kadrze klubu. */
export const bramkarzeKlubu = (s: StanGry, k: Klub): number => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length;

/** Czy klub prowadzi AI (w karierze zawodnika także klub postaci — decyduje trener AI; jak kadraTygodniaAI). */
const klubAI = (s: StanGry, k: Klub): boolean => k.id !== s.mojKlub || !!s.karieraZawodnika;

/** B5: czy odejście `z` z klubu AI `k` zostawiłoby go z mniej niż MIN_BRAMKARZY_AI bramkarzami — wtedy klub go nie oddaje
 *  (nie sprzedaje, nie wypożycza, nie rozwiązuje umowy). Klub gracza w karierze menedżera decyduje sam. */
export function chronionyBramkarzAI(s: StanGry, k: Klub | undefined, z: Zawodnik): boolean {
  return !!k && z.poz === "BR" && klubAI(s, k) && bramkarzeKlubu(s, k) <= MIN_BRAMKARZY_AI;
}

/** B5: siatka bezpieczeństwa przed meczami — klub AI bez żadnego bramkarza dobiera go od razu (bez czekania na tydzień
 *  ligi gracza). `uzupelnij` to dobór kadry AI z sezon.ts (wolny bramkarz albo nabór rekrutAI). Zwraca, czy dobierał. */
export function bramkarzAwaryjnyAI(s: StanGry, k: Klub | undefined, uzupelnij: (s: StanGry, k: Klub) => void): boolean {
  if (!k || !klubAI(s, k) || k.pozaLiga || k.pozaPiramida || k.wycofany || bramkarzeKlubu(s, k) > 0) return false;
  for (let i = 0; i < 3 && bramkarzeKlubu(s, k) < MIN_BRAMKARZY_AI; i++) uzupelnij(s, k);
  return true;
}
