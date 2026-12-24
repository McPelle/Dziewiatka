// Statystyki zawodników w meczu — jeden punkt odczytu (engine/statystykiMeczu). Opis definicji: zbieranie.ts.
export { PZ, DL_PZ, type StanStatyZawodnikow, type StatyZawodnikaMeczu } from "./typy";
export { zbierzMinute, stanStatyZawodnikow, statyZLicznika, statyZawodnikaWMeczu } from "./zbieranie";
// P44 (2.1.18): statystyki drużyn meczu [gospodarz, gość] — przy łączeniu 2.1.19 przeniesione z engine/statystykiMeczu.ts
export * from "./druzyny";
