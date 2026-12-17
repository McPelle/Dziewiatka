// P10: długie nazwy bez ucinania (iPhone 390 px / Android 412 px) — „44 Apostolos Konstantopoulos”, „Wieczysta Kraków II”…
// Czyste funkcje (bez react-native — scripts/paczka-p10/tester.ts). Zasada: zamiast „…” najpierw mniejsza czcionka (do `min`),
// a gdy i to nie wystarcza — druga linia (wiersze list mają numberOfLines={2}).

/** Przybliżona szerokość tekstu w em (pogrubiony krój interfejsu): wąskie znaki 0,3, wersaliki/cyfry 0,66, m/w 0,86, reszta 0,56. */
export function szerokoscEm(t: string): number {
  let w = 0;
  for (const ch of t) {
    if (/[ilI.,:;'"!|()\[\]\s]/.test(ch)) w += 0.3;
    else if (/[mwMW@]/.test(ch)) w += 0.86;
    else if (/[A-ZĄĆĘŁŃÓŚŹŻ0-9]/.test(ch)) w += 0.66;
    else w += 0.56;
  }
  return w;
}

/** Rozmiar czcionki nazwy w wierszu listy o szerokości `szer` px: `baza`, a jeśli się nie mieści — mniej, ale nie poniżej `min`
 *  (dalej zawija się do 2. linii). Zwraca też lineHeight (stała wysokość wiersza — brak skoków układu). */
export function rozmiarNazwy(t: string, szer: number, baza = 15, min = 13): { fontSize: number; lineHeight: number } {
  const potrzeba = szerokoscEm(t) * 1.04; // zapas na kerning i polskie znaki
  const fs = szer > 0 ? Math.max(min, Math.min(baza, Math.floor((szer / Math.max(1, potrzeba)) * 2) / 2)) : baza;
  return { fontSize: fs, lineHeight: Math.round(fs * 1.28) };
}

/** Czy nazwa przy danym rozmiarze mieści się w jednej linii szerokości `szer`. */
export const miesciSie = (t: string, szer: number, fs: number): boolean => szerokoscEm(t) * 1.04 * fs <= szer;

/** Szerokość kolumny nazwy w wierszu kadry na telefonie: ekran − marginesy karty (2×12) − padding sekcji (2×14) − kółko (40) − twarz (50) − OVR (48). */
export const szerNazwyKadry = (szerEkranu: number): number => szerEkranu - 24 - 28 - 40 - 50 - 48;

/** Tytuł belki ekranu: do 20 znaków TYP.h2 w jednej linii; dłuższy — 17 px i do 2 linii (bez „…” na iPhonie 390 px). */
export const stylTytuluBelki = (t: string): { linie: number; styl: { fontSize: number; lineHeight: number } | null } =>
  (t.length <= 20 ? { linie: 1, styl: null } : { linie: 2, styl: { fontSize: 17, lineHeight: 21 } });
