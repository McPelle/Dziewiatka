// P36 (łatka 2.1.22) — trener AI chroni wynik i gra na czas w granicach przepisów (IFAB, Przepisy Gry 2026/27):
// • Przepis 12.3 — napomnienie za opóźnianie wznowienia gry (gra na czas): drużyna marnująca czas częściej dostaje żółtą;
// • Przepis 7.3 — sędzia dolicza czas stracony m.in. na marnowanie czasu i zmiany (minuty: przepisyIfab/doliczony —
//   moduł agenta ifab; tu nie przepisujemy liczb).
// Ten sam efekt taktyczny co instrukcja gracza „gra na czas” (taktyka.ts efektTaktyki — EFEKT_GRY_NA_CZAS) i ta sama
// skłonność do kartek co okrzyk gracza „Gramy na czas” (meczNaZywo: czasMn). Kto decyduje: menedżer-gracz sam
// (instrukcja / okrzyk); trener AI — wg charakteru (generatorAkcji/trenerAI: obronaOd, temperament, ryzyko). Klub postaci
// w karierze zawodnika prowadzi trener AI, więc gra jak każdy klub AI (4 kariery 1:1).
import type { CharakterTrenera } from "../generatorAkcji/trenerAI";

/** Mnożniki „gry na czas” prowadzącej drużyny w końcówce (model gry; jedna definicja dla gracza i AI). */
export const EFEKT_GRY_NA_CZAS = { tempo: 0.86, kartki: 1.3, atak: 0.9, przeciek: 0.93 } as const;
/** Mnożnik szansy na żółtą (Przepis 12.3) drużyny, która aktywnie gra na czas — jak okrzyk gracza „Gramy na czas”. */
export const KARTKI_GRY_NA_CZAS = 1.4;

/** Czy trener AI w tej minucie każe grać na czas: prowadzenie 1–2 bramkami, od minuty cofania zespołu (nie przed 80.);
 *  hazardzista nie gra na czas, pragmatyk zaczyna 3 minuty wcześniej, asekurant (niskie ryzyko) także przy 3 bramkach. */
export function graNaCzasAI(ch: Pick<CharakterTrenera, "obronaOd" | "temperament" | "ryzyko">, roznica: number, min: number): boolean {
  if (roznica <= 0 || ch.temperament === "hazardzista") return false;
  if (roznica > (ch.ryzyko < 0.3 ? 3 : 2)) return false;
  const od = Math.max(ch.temperament === "pragmatyk" ? 77 : 80, ch.obronaOd);
  return min >= od;
}
