// Łatka 1.10 — Kibice, część 2 (trybuny): oprawy niepowtarzalne w całej grze, wędrująca oprawa „Do boju Polsko” (własny
// projekt), rozróby i kary (rejestr: każda kara wskazuje zdarzenie), służby wg ustawy o bezpieczeństwie imprez masowych
// i policja, mecze zgodowe i z kosą, kary UEFA. Jeden silnik: moduł nie zna trybu gry; wołany ze wspólnych punktów
// (engine/sezon.ts — kolejka i tydzień, engine/bezpieczenstwo.ts — incydenty i kary, engine/oprawy.ts — plan opraw,
// generatorKibicow/oprawa.ts — strażnik unikalności, generatorPucharowEuropejskich/gra.ts i engine/europa.ts — UEFA, ui/zapis.ts).
export * from "./typy";
export { zapewnijTrybuny, zarejestrujZdarzenie, zarejestrujKare, dopiszOprawe, rejestrKlubu } from "./stan";
export { haszProjektu, projektZajety, zarezerwujProjekt, liczbaProjektow, hasz64 } from "./straznik";
export { wedrujacaTydzien, pokazWedrujaca, projektWedrujacej, historiaWedrujacej, HASLO_WEDRUJACEJ } from "./wedrujaca";
export { planSluzb, opisSluzb, minimumUstawowe, UDZIAL_INFORMACYJNEJ, PLUTON } from "./sluzby";
export { meczRelacji, opisMeczuRelacji, type MeczRelacji } from "./zgody";
export { kibiceUefa, rejestrujPirotechnikeUefa, sankcjeUefa, zakazWyjazduUefa, ORGAN_UEFA, KURS_EURO } from "./uefa";
export { ludzieTrybun, imieOsoby, type LudzieTrybun } from "./ludzie";
