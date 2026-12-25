// Czysty TS (bez react-native): rozmiar etykiety paska liczb na telefonie — test w scripts/paczka-p7/tester.ts.
/** P7 (punkt 53): etykieta liczby mieści się w kolumnie telefonu (np. „Województwa” przy 4 kolumnach) — dłuższe etykiety
 *  dostają mniejszy rozstaw liter i krój, zamiast ucinać się wielokropkiem. */
/** Z8 (2.1.26): telefon węższy niż 375 px (np. 320 px) — kolumny paska liczb są węższe, więc mieści się proporcjonalnie mniej
 *  znaków (dotąd liczby i etykiety ucinały się wielokropkiem: „2,79 ml…”, „4-3-…”, „ZWYCIĘST…”). 375 px i szerzej — bez zmian. */
export function skalaWaskiegoEkranu(szer?: number): number {
  return szer != null && szer > 0 && szer < 375 ? Math.max(0.6, (szer - 134) / 241) : 1; // 320 px → 0,77 (pomiar: kolumna 64–65 px przy 4 liczbach)
}
export function etykietaLiczby(e: string, duzy: boolean, kolumn: number, szer?: number): { fontSize: number; letterSpacing: number } {
  const miejsce = (duzy ? 16 : kolumn >= 4 ? 8 : kolumn === 3 ? 11 : 16) * (duzy ? 1 : skalaWaskiegoEkranu(szer)); // ile znaków mieści się w pełnym kroju
  const n = e.length;
  if (n <= miejsce) return { fontSize: duzy ? 10.5 : 9.5, letterSpacing: 1 };
  if (n <= miejsce + 3) return { fontSize: duzy ? 10 : 8.5, letterSpacing: 0.3 };
  if (!duzy && skalaWaskiegoEkranu(szer) < 1 && n > miejsce + 4) return { fontSize: 7.5, letterSpacing: -0.2 }; // Z8: 320 px, 4 kolumny — „WOJEWÓDZTWA”
  return { fontSize: duzy ? 9.5 : 8, letterSpacing: 0 };
}
