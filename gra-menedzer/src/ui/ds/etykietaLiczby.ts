// Czysty TS (bez react-native): rozmiar etykiety paska liczb na telefonie — test w scripts/paczka-p7/tester.ts.
/** P7 (punkt 53): etykieta liczby mieści się w kolumnie telefonu (np. „Województwa” przy 4 kolumnach) — dłuższe etykiety
 *  dostają mniejszy rozstaw liter i krój, zamiast ucinać się wielokropkiem. */
export function etykietaLiczby(e: string, duzy: boolean, kolumn: number): { fontSize: number; letterSpacing: number } {
  const miejsce = duzy ? 16 : kolumn >= 4 ? 8 : kolumn === 3 ? 11 : 16; // ile znaków mieści się w pełnym kroju
  const n = e.length;
  if (n <= miejsce) return { fontSize: duzy ? 10.5 : 9.5, letterSpacing: 1 };
  if (n <= miejsce + 3) return { fontSize: duzy ? 10 : 8.5, letterSpacing: 0.3 };
  return { fontSize: duzy ? 9.5 : 8, letterSpacing: 0 };
}
