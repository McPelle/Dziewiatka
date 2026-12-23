// P87 — godzina meczu ustalana przez nadawcę w ligach centralnych (Ekstraklasa, 1. Liga, 2. Liga): terminarz ze slotami
// transmisyjnymi (generatorZywegoSwiata/godziny.ts). Wpływ na frekwencję — model gry (brak źródła liczbowego): wieczór
// w weekend ściąga więcej widzów, wczesne południe mniej, a zimowy wieczór chłodzi trybuny. Mnożniki znormalizowane do
// średniej 1 na slotach danej ligi, więc pora przesuwa widzów między meczami, nie pompuje ekonomii. Przychód z bramki
// liczy się z tej frekwencji (bilety.ts), więc pora zmienia i wpływy.
import { SLOTY } from "../generatorZywegoSwiata/godziny";

export const LIGI_CENTRALNE = [1, 2, 3];
const SUROWY = (h: number, zima: boolean) => (h < 13 ? 0.9 : h < 16 ? 1.0 : h < 19 ? 1.04 : zima ? 0.96 : 1.06);
/** Sloty nadawcy wg szczebla — te same, z których terminarz losuje godzinę (generatorZywegoSwiata/godziny.ts). */
const KLUCZ: Record<number, "E" | "1L" | "2L"> = { 1: "E", 2: "1L", 3: "2L" };
export const slotyTV = (poziom: number): string[] => { const x = SLOTY[KLUCZ[poziom]]; return x ? [...x.sob, ...x.nd] : []; };
/** Mnożnik frekwencji za porę meczu ustaloną przez nadawcę; poza ligami centralnymi 1. */
export function mnoznikGodzinyTV(poziom: number, godz: string, miesiac: number): number {
  if (!LIGI_CENTRALNE.includes(poziom) || !/^\d\d:\d\d$/.test(godz)) return 1;
  const zima = miesiac >= 11 || miesiac <= 2;
  const sl = slotyTV(poziom);
  const sr = sl.reduce((a, g) => a + SUROWY(Number(g.slice(0, 2)), zima), 0) / sl.length;
  return Math.round((SUROWY(Number(godz.slice(0, 2)), zima) / sr) * 1000) / 1000;
}
export function opisGodzinyTV(poziom: number, godz: string, miesiac: number): string {
  const m = mnoznikGodzinyTV(poziom, godz, miesiac);
  if (m === 1 && !LIGI_CENTRALNE.includes(poziom)) return "";
  return `Godzina ${godz} ustalona pod transmisję — frekwencja ${m >= 1 ? "+" : "−"}${Math.abs(Math.round((m - 1) * 100))}% względem średniej pory.`;
}
