// Generator finansów klubów — publiczne API (szczegóły: README.md w tym katalogu).
export * from "./stawki";
export * from "./typy";
export { gminaKlubu, samorzadNazwa } from "./gminy";
export { firmaDuza, firmaLokalna, firmaRoli } from "./firmy";
export { budzetKlubu, odswiezBudzety, osobaWlasciciela, placeKlubu, placeTypowe, prawaTV, wlascicielKlubu, zaokrPlan } from "./budzet";
export { karaZaDlug, planGracza, przelomSezonuFinanse, rozliczKolejkeAI, stanEkonomii, wplywyKolejkiGracza, wplywyStaleGracza } from "./rozliczenie";
export { migrujEkonomie, starePensje } from "./migracja";
export { charakterystykaFinansow, opisBudzetu } from "./opis";
