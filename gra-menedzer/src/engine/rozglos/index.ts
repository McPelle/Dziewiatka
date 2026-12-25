// Rozgłos (2.0.4) — kadra, media, kibice i sponsor zawodnika: jeden moduł dla kariery menedżera i kariery zawodnika.
export * from "./typy";
export { stanRozglosu, osobyRozglosu, decydujeGracz, odbierzNoweRozglosu, osobaR, popBazowa, isoNaTxt, krotko } from "./stan";
export * from "./kadra";
export { SERWIS, SERWIS_WYCEN, faktyOsoby, skutekTonu, tonAI, odpowiedzNaWywiad, opublikujWpis, rynkoskop, widokMediow, opisPopularnosci, ustawAutoMedia, type Rynkoskop, type WidokMediow, type MeczDlaMediow } from "./media";
export { PROG_FANKLUBU, zalozFanklub } from "./kibice";
export { ocenaOferty, przyjmijOferteSponsora, odrzucOferteSponsora, zerwijUmoweSponsora, widokSponsora, type WidokSponsora } from "./sponsor";
export { rozglosDnia } from "./dzien";
export { TONY_WYWIADU, NAZWA_TONU_WYWIADU, NAZWA_TONU_WPISU, type TonWywiadu, type TonWpisu } from "../generatorRozmow/rozglos";
export { analizaSelekcjonera, rozmowaZSelekcjonerem, rozmowaSelekcjoneraZKlubem, zasadyZwolnienia, kwalifikacjaDoKadry, brakiKadrowe, type AnalizaSelekcjonera, type BrakKadrowy, type TematSelekcjonera } from "./selekcjoner"; // P106
