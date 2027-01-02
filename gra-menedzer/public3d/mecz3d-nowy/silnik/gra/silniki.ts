// Trzy osobne silniki meczu: 11 × 11, hala, plaża. Scena, sterowanie i liga widzą je przez wspólny stan (stan.ts).
import { Gra, type OpcjeGry2 } from "./gra";
import { GraHali } from "./futsal/gra";
import { GraPlazy } from "./plaza/gra";
import type { MalaGra, StanMeczu } from "./stan";

export type Dyscyplina = "11" | MalaGra;
export const nowySilnik = (o: OpcjeGry2 & { mala?: MalaGra; /** hala: minut w połowie (młodzież gra krócej) */ okres?: number }): StanMeczu => o.mala === "futsal" ? new GraHali({ ziarno: o.ziarno, minuty: o.minuty, poziom: o.poziom, okres: o.okres }) : o.mala === "plaza" ? new GraPlazy({ ziarno: o.ziarno, minuty: o.minuty, poziom: o.poziom }) : new Gra(o);
