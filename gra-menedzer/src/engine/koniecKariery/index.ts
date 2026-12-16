// Koniec kariery (łatka 2.0.5) — publiczne API. JEDEN moduł dla obu trybów: emerytury świata i kadry menedżera
// (sezon.ts: nowySezon) oraz koniec kariery postaci gracza (karieraZawodnika/koniec.ts). Opis: README.md.
export type * from "./typy";
export { ocenaKonca, czynnikiKonca, progKonca, maksKonca, sklonnoscRodzinna, rzut, OPIS_CZYNNIKA, type OpcjeOceny } from "./decyzja";
export { rynekKonca } from "./rynek";
export { ceremoniaPozegnania, statusZasluzonego, dorobekWKlubie, dorobekKariery } from "./ceremonia";
export { podsumowanieKariery, type WierszPodsumowania } from "./podsumowanie";
export { SCIEZKI, KOLEJNOSC_SCIEZEK, stazZawodniczy, licencjaTrenera, nastepnyKurs, wagiSciezek, sciezkaAI, rolaWSztabie, wejdzDoSztabu } from "./sciezki";
export { rozpocznijPoKarierze, stanPoKarierze, sciezkiDostepne, wybierzSciezke, zapiszNaKurs, postepDniaPoKarierze, postepSezonuPoKarierze, licencjaPoKarierze, ofertyTrenera, opisKursu } from "./poKarierze";
export { mozeObjac, przejdzDoKarieryMenedzera } from "./przejscie";
export { rozmowaZarzadu, pozegnanieKibicow, opisCeremonii, tekstSciezki } from "./rozmowy";
export { emeryturaSwiata, migrujKoniecKariery } from "./swiat";
export { ZASADY, KURSY_TRENERA, NAZWA_LIC, RANGA_LIC, STAZ_B, STAZ_BA, EGZAMIN_AGENTA, WAZNOSC_LICENCJI, type Zasada, type KodLicencji } from "./zasady";
