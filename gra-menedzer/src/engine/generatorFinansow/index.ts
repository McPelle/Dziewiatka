// Generator finansów klubów — publiczne API (szczegóły: README.md w tym katalogu).
export * from "./stawki";
export * from "./typy";
export { gminaKlubu, samorzadNazwa } from "./gminy";
export { firmaDuza, firmaLokalna, firmaRoli } from "./firmy";
export { budzetKlubu, odswiezBudzety, osobaWlasciciela, placeKlubu, placeTypowe, placeWyplacane, prawaTV, wlascicielKlubu, zaokrPlan } from "./budzet";
export { debetSekcjiNaMatke, hamulecNadwyzki, karaZaDlug, ratunekKlubu, planGracza, przelomSezonuFinanse, rozliczKolejkeAI, stanEkonomii, wplywyKolejkiGracza, wplywyKolejkiGraczaKsiega, wplywyStaleGracza, narzutSezonuGracza, premieZwyciestwAmatorow } from "./rozliczenie";
export { narzutGracza, nagrodyKoncaSezonuAI, ochronaAI, premiaSamorzaduZaAwans, sponsorzyRynkowi, SPONSOR_MIN } from "./rownowaga";
export { migrujEkonomie, migrujSkaleGT, starePensje } from "./migracja";
export { charakterystykaFinansow, opisBudzetu } from "./opis";
