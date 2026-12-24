// Kariera zawodnika (łatka 2.0.0) — publiczne API modułu. Opis: README.md w tym katalogu.
export type * from "./typy";
export { czyKarieraZawodnika, mojZawodnik, kzStan } from "./wspolne";
export { sciezkiStartowe, swiatDlaKreatora, swiatDlaKreatoraEtapami, stworzKariereZawodnikaEtapami, klubyStartowe, propozycjeTwarzy, walidujKreator, stworzKariereZawodnika, wiekZDaty, PULA_CECH, ZAKRES_CECHY, WZROST_MIN, WZROST_MAX, type KlubStartowy, type SciezkaStartowa } from "./kreator";
export { dalejDzienZawodnika, doNastepnegoMeczu, zapiszMeczNaZywoZawodnika, statusTekst } from "./dzien";
export { decyzjaTrenera, powolanieZAkademii } from "./trener";
export { INTENSYWNOSC, GRUPY_TRENINGU, nazwaFokusu } from "./trening";
export { opisNoty } from "./statystyki";
export { PRZEPISY, WIEK_STARTU, OPIS_STARTU, WIEK_SENIORA } from "./przepisy";
export { przeniesDoKlubu, przejdzDoKlubu, synchronizujUmowe } from "./straznik";
export { zakonczKariereZawodnika, czyKoniecKariery, weteranPoSezonie, ocenaKoncaZawodnika, dalejDzienPoKarierze } from "./koniec";
export * from "./selektory";
export { migrujKarieraZawodnika } from "./migracja";
export { rynekPoDniu, legalnaZmiana } from "./rynek";
export { meczNaZywoDnia, przygotujMeczZawodnika, anulujMeczZawodnika, startMeczuZawodnika, oczyZawodnika, zakonczMeczZawodnika, poMeczuNaZywoZawodnika, zapiszMeczJunNaZywo, dzienMeczuZawodnika, doMeczuZawodnika, type MeczDniaZawodnika } from "./mecz"; // 2.0.3: mecz z oczu zawodnika
export { raportyTygodnia, linijkaTygodnia, kluczTygodnia, type RaportTygodniaZawodnika } from "./tydzien"; // P113: „Mój tydzień”
