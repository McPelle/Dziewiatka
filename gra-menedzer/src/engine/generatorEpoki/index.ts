// Generator historii alternatywnej świata (epoka) — publiczne API.
//  • migawkaEpoki(s, tabele) / epokaPoSezonie(s, mig) — hooki przejścia sezonu (sezon.ts, nowySezonWlasciwy)
//  • zapewnijEpoke(s)          — migracja / wczytanie zapisu (ui/zapis.ts): stan, nazwy handlowe lig, barwy klubów epoki
//  • nazwaNowegoKlubu / nadajTozsamosc / miejscowosciOkregu — nowe kluby realistyczne dla regionu (sezon.ts: zalozNowyKlub)
//  • raportEpoki(s)            — liczniki zmian, Galeria Sław epoki, rekordy, kronika sezonów, statystyki stabilności
export { epokaPoSezonie, migawkaEpoki, raportEpoki, zapewnijEpoke, type PrzejscieEpoki } from "./epoka";
export { nazwaNowegoKlubu, skrotKlubu, bezSponsora } from "./nazwy";
export { nadajTozsamosc, miejscowosciOkregu, dnaKlubu } from "./tozsamosc";
export { nazwaLigiEpoki } from "./ligi";
export { tekstEpoki } from "./teksty";
export { strazEpoki } from "./straz";
export { stanEpoki, type StanEpoki, type Slawa, type RekordEpoki, type StatSezonu } from "./stan";
