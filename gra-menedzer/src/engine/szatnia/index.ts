// Szatnia i trener (łatka 2.0.1) — wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Opis: README.md w tym katalogu.
export type * from "./typy";
export { stanSzatni, dzienGry, kluczPary } from "./stan";
export { decyzjaSkladu, minutyZawodnika, meczeDruzyny, hierarchiaPozycji, GRUPA_POZ } from "./decyzja";
export { nastrojZawodnika, dodajImpuls, poziomMorale, dryfMorale, dryfKlubu } from "./nastroj";
export { relacja, relacjaBazowa, relacjeZawodnika, zmienRelacje, nazwaRelacji, gestWobecKolegi, GESTY, type RodzajGestu, type RelacjeZawodnika } from "./relacje";
export { wyboryKapitana, kapitanNaSezon, statusKapitanski, oznaczRecznyWyborKapitana, type StatusKapitanski } from "./kapitan";
export { rolaSfgZawodnika, rankingSfg, NAZWA_SFG, type RolaSfg } from "./sfg";
export { kartkiZawodnika, pauzaZaNapomnienie, type KartkiZawodnika } from "./kartki";
export { cieszynkiZawodnika, wybierzCieszynke, firmowaCieszynka, cieszynkaMeczu, NAZWA_CIESZYNKI, type Cieszynka } from "./cieszynki";
export { daneGps, wpisGpsDnia, KAMIZELKA_GPS, type DaneGps } from "./gps";
export { ocenProsbe, zastosujDecyzjeProsby, rozpatrzProsbe, prosbaZawodnika, dniDoRozmowy, osobowoscTrenera, faktyProsby, slowaProsby, type OsobowoscTrenera, propozycjePozycji, nazwaProsby, NAZWA_TONU, NAZWA_ROLI_PROSBY } from "./prosby";
export { przedKolejkaSzatni, poKolejceSzatni, nowySezonSzatni } from "./ustalenia";
export { pozycjeZawodnika, tempoNauki } from "../trening";
export { widokSzatni, type WidokSzatni } from "./widok";
