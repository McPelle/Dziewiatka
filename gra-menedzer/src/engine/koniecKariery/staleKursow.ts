// Stałe kursów trenerskich PZPN (uchwała V/75 — źródła w README koniecKariery). Osobny moduł bez importów: używają go
// koniecKariery/zasady.ts i licencje.ts (kariera menedżera) — bez cyklu importów.
/** Wymagany odstęp (sezony) między dyplomem a kolejnym kursem: „co najmniej rok przed rozpoczęciem”. */
export const ODSTEP_KURSOW = 1;
/** Staż zawodniczy uprawniający do skrótów: 5 lat na III lidze lub wyżej (poziom ≤ 4) → od razu UEFA B; 7 lat
 *  Ekstraklasa/I liga (poziom ≤ 2) → kurs B+A. */
export const STAZ_B = { lat: 5, poziomMaks: 4 }, STAZ_BA = { lat: 7, poziomMaks: 2 };
