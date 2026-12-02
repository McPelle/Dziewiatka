// Cechy wyglądu realnych osób (Ekstraklasa – 2. Liga, sędziowie) do generowanych twarzy 3D — NIE zdjęcia.
// Klucz: znormalizowane imię+nazwisko (małe litery, bez polskich znaków i odstępów; jak normNazwy w ui/three/twarzParametry.ts),
// np. "janKowalski" → "jankowalski". Wszystkie pola opcjonalne; brak pola = wartość z hasza nazwiska.
export interface CechyRealne {
  skora?: number; // 0 (bardzo jasna) … 7 (bardzo ciemna), może być ułamkowa
  wlosy?: string; // kolor włosów "#rrggbb"
  dlugosc?: number; // długość włosów 0 (ogolone) … 3 (długie)
  lysy?: number; // 0 pełne owłosienie … 1 łysy
  zarost?: number; // 0 gładko, 1 kilkudniowy, 2 krótka broda, 3 pełna broda
}

export const CECHY_REALNYCH: Record<string, CechyRealne> = {};
