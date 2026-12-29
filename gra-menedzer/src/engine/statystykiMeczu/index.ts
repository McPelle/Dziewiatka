// Statystyki zawodników w meczu — jeden punkt odczytu (engine/statystykiMeczu). Opis definicji: zbieranie.ts.
export { PZ, DL_PZ, type StanStatyZawodnikow, type StatyZawodnikaMeczu, type StrataMeczu, type XgMeczu } from "./typy";
export { zbierzMinute, stanStatyZawodnikow, statyZLicznika, statyZawodnikaWMeczu, OKRESY_MECZU, okresMeczu, STREFY_STRZALU, strefaStrzalu } from "./zbieranie";
// P44 (2.1.18): statystyki drużyn meczu [gospodarz, gość] — przy łączeniu 2.1.19 przeniesione z engine/statystykiMeczu.ts
export * from "./druzyny";
export * from "./strefy"; // P48
