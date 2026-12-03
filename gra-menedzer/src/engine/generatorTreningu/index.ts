// Generator treningów „Dziewiątki” — codzienne zajęcia Twojej drużyny: rytm tygodnia wg szczebla, mikrocykl, pogoda
// i stan boiska, sztab, frekwencja, ćwiczenia z nazwami i celami, rozwój umiejętności, urazy, konflikty i wyróżnienia.
// Deterministyczny z ziarna (klub × data). Opis: scripts/trening/README.md.
export * from "./typy";
export { RODZINY, RODZINA, zbudujBlok, type Rodzina, type KtxCw } from "./cwiczenia";
export { pogodaDnia, stanBoiska, miejsca, ciemnoO } from "./pogodaDnia";
export { obecnosc, profilPoza } from "./frekwencja";
export { generujDzien, rytmTygodnia, opisDniaBezTreningu, szczebelPoziomu, type SlotTyg } from "./plan";
export { dzienTreningowy, ustawGeneratorTreningu, generatorTreninguAktywny, UDZIAL_CWICZEN } from "./rozliczenie";
export { sesjaNaZywo } from "./naZywo";
