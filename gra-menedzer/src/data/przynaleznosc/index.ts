// WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — rejestr danych przynależności terytorialnej klubów (16 ZPN).
// Dane każdego województwa to napis JSON parsowany dopiero przy pierwszym użyciu (leniwie).
import { DANE as D0 } from "./dolnoslaskie";
import { DANE as D1 } from "./kujawsko_pomorskie";
import { DANE as D2 } from "./lubelskie";
import { DANE as D3 } from "./lubuskie";
import { DANE as D4 } from "./lodzkie";
import { DANE as D5 } from "./malopolskie";
import { DANE as D6 } from "./mazowieckie";
import { DANE as D7 } from "./opolskie";
import { DANE as D8 } from "./podkarpackie";
import { DANE as D9 } from "./podlaskie";
import { DANE as D10 } from "./pomorskie";
import { DANE as D11 } from "./slaskie";
import { DANE as D12 } from "./swietokrzyskie";
import { DANE as D13 } from "./warminsko_mazurskie";
import { DANE as D14 } from "./wielkopolskie";
import { DANE as D15 } from "./zachodniopomorskie";
export { PODZIAL_ZPN, podzialWoj, jednostkaZpn, jednostkiZNazwy, rodzajLigi } from "./podzial";
export type { PodzialZpn, JednostkaZpn, RegulaNazwy, RodzajLigi, TypJednostki } from "./podzial";
export interface DanePrzynaleznosciWoj { j: string[]; g: Record<string, string>; p: Record<string, string>; t: Record<string, string[]>; w: Record<string, string>; k: Record<string, [string, number, string, string?]> }
const SUROWE: Record<string, string> = { "dolnośląskie": D0, "kujawsko-pomorskie": D1, "lubelskie": D2, "lubuskie": D3, "łódzkie": D4, "małopolskie": D5, "mazowieckie": D6, "opolskie": D7, "podkarpackie": D8, "podlaskie": D9, "pomorskie": D10, "śląskie": D11, "świętokrzyskie": D12, "warmińsko-mazurskie": D13, "wielkopolskie": D14, "zachodniopomorskie": D15 };
const cache = new Map<string, DanePrzynaleznosciWoj>();
/** Dane przynależności klubów województwa (leniwie). */
export function danePrzynaleznosci(woj: string): DanePrzynaleznosciWoj | undefined {
  let d = cache.get(woj); if (d) return d;
  const s = SUROWE[woj]; if (!s) return undefined;
  d = JSON.parse(s) as DanePrzynaleznosciWoj; cache.set(woj, d); return d;
}
export const WOJ_PRZYNALEZNOSCI = Object.keys(SUROWE);
export const WOJ_Z_TERC: Record<string, string> = {"10":"łódzkie","12":"małopolskie","14":"mazowieckie","16":"opolskie","18":"podkarpackie","20":"podlaskie","22":"pomorskie","24":"śląskie","26":"świętokrzyskie","28":"warmińsko-mazurskie","30":"wielkopolskie","32":"zachodniopomorskie","02":"dolnośląskie","04":"kujawsko-pomorskie","06":"lubelskie","08":"lubuskie"};
