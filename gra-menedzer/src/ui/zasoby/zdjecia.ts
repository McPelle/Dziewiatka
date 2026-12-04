// Prawdziwe zdjęcia osób — USUNIĘTE (zasada użytkownika: zero prawdziwych zdjęć w grze). Twarze prawdziwych zawodników
// i trenerów są generowane na podobieństwo z publicznych danych tekstowych (src/data/cechyRealnych.ts,
// scripts/twarze-podobienstwo/). Moduł zostaje pusty, żeby stare odwołania się kompilowały; nie dopisuj tu zdjęć.
export const ZDJECIA: Record<string, string> = {};
export const AUTORZY_ZDJEC: { osoba: string; klub: string; autor: string; licencja: string; zrodlo: string }[] = [];
