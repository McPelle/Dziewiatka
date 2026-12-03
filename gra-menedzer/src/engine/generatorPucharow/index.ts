// Generator pucharów — publiczne API (lekkie; archiwum z encyklopedią ładuj leniwie: import("./archiwum")).
// Dla generatora pucharów europejskich: zdobywcaPP(s, sezon) / finalistaPP(s, sezon) — kto ze STS Pucharu Polski idzie do UEFA.
export { zdobywcaPP, finalistaPP, sezonPucharow, zapisKraju, uczestnicyStsPP, type ZapisSezonuPP } from "./kraj";
export { pucharyKrajuDzien } from "./dzien";
export { oknaSts, dataSuperpucharu, finalZpn, datyRundZpn, RUNDY_STS } from "./terminy";
export { wszystkieZrodla } from "./zrodla";
export type { Druzyna, MeczPuch, RundaPuch, Rozgrywki, SezonPucharow, KlasaPuch } from "./typy";
