// Statystyki ligowe — punkty 34, 35, 39, 42, 43, 44, 45 (audyt propozycji 9.12.2026). Opis: README.md w tym katalogu.
export * from "./typy";
export { zarejestrujMecz, zapiszWidzow, minutyDruzyny, kodMeczu, sledzone, stanStatystyk, stanStatystykOdczyt, sluchaczeStatystyk } from "./rejestr";
export { pustyLicznik, sumuj, segmentySezonu, type StatyZaw, statySezonu, statyKariery, wierszeKariery, sredniaOcen, formaOcen, trendFormy, opisFormy, wskazniki, modelNa90, meczeDruzyny, minutySezonu, nazwaRozgrywek, na90, kartkiRazem, MIN_MINUT_NA_90 } from "./odczyt"; // LZ i KODY_ROZGRYWEK — z ./typy (bez podwójnego eksportu)
export { zestawienieKartek, najblizszeMecze, type WierszKartek, type ZestawienieKartek } from "./kartki";
export { ligaWLiczbach, type LigaWLiczbach, type PozycjaRankingu, type WierszKlubu } from "./ligaWLiczbach";
export { propozycjeCelow, ustalPlan, usunPlan, planZawodnika, postepPlanu, stanCelu, rozliczPlany, ostatnieRozliczenie } from "./plan";
export { terminy, zaIle, type Termin } from "./terminy";
export { raportDyrektora, type RaportDS, type Miara } from "./raportDS";
export { dzienStatystykLigowych, migrujStatystykiLigowe } from "./codzienne";
export { klasyfikacjaStrzelcow, krolStrzelcow, dopiszDoHistorii, type StrzelecKlasyfikacji, type KrolStrzelcow } from "./klasyfikacje";
