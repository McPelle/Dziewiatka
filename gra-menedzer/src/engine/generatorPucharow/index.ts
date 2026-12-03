// Generator pucharów — publiczne API (lekkie; archiwum z encyklopedią ładuj leniwie: import("./archiwum")).
// Dla generatora pucharów europejskich: zdobywcaPP(s, sezon) / finalistaPP(s, sezon) — kto ze STS Pucharu Polski idzie do UEFA.
export { zdobywcaPP, finalistaPP, sezonPucharow, zapisKraju, uczestnicyStsPP, type ZapisSezonuPP } from "./kraj";
export { pucharyKrajuDzien } from "./dzien";
export { oknaSts, dataSuperpucharu, finalZpn, datyRundZpn, RUNDY_STS } from "./terminy";
export { wszystkieZrodla } from "./zrodla";
export type { Druzyna, MeczPuch, RundaPuch, Rozgrywki, SezonPucharow, KlasaPuch } from "./typy";
export { kadraDruzyny, strzelcyMeczu, krolowieStrzelcow, type ZawodnikPP, type GolPP } from "./kadry";
export { oprawaMeczuGracza, godzinaPucharu, type OprawaMeczu } from "./oprawa";
export { kopciuszek, pogromcy, premieRund, rekordyFrekwencji, paryLosowania } from "./smaczki";
export { SUPERPUCHARY_SPRAWDZONE } from "./zrodla";
