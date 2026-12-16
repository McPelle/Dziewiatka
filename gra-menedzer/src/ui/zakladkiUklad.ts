// Układ paska zakładek (poprawka po przeglądzie zrzutów): gdy pełne nazwy zakładek nie mieszczą się w szerokości ekranu
// (np. 11 zakładek kariery zawodnika na telefonie: „P… Sz… Ko…”), pasek przewija się poziomo i pokazuje PEŁNE nazwy (z ikoną),
// a aktywna zakładka przewija się na środek widoku. Jeden komponent dla wszystkich ekranów (komponenty.tsx → Zakladki).
// Czysta logika (bez react-native) — testy: scripts/poprawki-zrzutow/tester.ts.

/** Średnia szerokość znaku etykiety (px) dla czcionki 13,5 px w wadze 900 — zapas na wielkie litery i polskie znaki. */
export const SZER_ZNAKU = 8.6;
export const PAD_ZAKLADKI = 28; // paddingHorizontal 14 × 2
export const SZER_IKONY = 22;
export const MIN_ZAKLADKA = 64;

/** Szerokość zakładki z PEŁNĄ nazwą (px). */
export const szerokoscZakladki = (et: string, ikona = false) => Math.max(MIN_ZAKLADKA, Math.ceil([...et].length * SZER_ZNAKU + PAD_ZAKLADKI + (ikona ? SZER_IKONY : 0)));

/**
 * Tryb paska: „rowne” — zakładki dzielą szerokość (mieszczą się pełne nazwy), „przewijane” — pasek przewijany poziomo,
 * każda zakładka szeroka na pełną nazwę (z ikoną, jeśli ekran ją podał). `dostepna`: szerokość wnętrza paska (px).
 */
export function trybZakladek(etykiety: string[], dostepna: number): "rowne" | "przewijane" {
  const rowna = dostepna / Math.max(1, etykiety.length);
  // równy podział: etykieta 14 px + padding 4 × 2 (+ zapas) musi zmieścić się w równej części paska
  return etykiety.every((e) => [...e].length * SZER_ZNAKU + 10 <= rowna) ? "rowne" : "przewijane";
}

/** Przesunięcie paska (px), które stawia aktywną zakładkę (x, w) na środku widoku, w granicach treści. */
export function przewiniecieDoAktywnej(x: number, w: number, widok: number, calosc: number): number {
  return Math.max(0, Math.min(Math.max(0, calosc - widok), Math.round(x + w / 2 - widok / 2)));
}
