// WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — rejestr danych przynależności terytorialnej klubów (16 ZPN).
// Dane (wszystkie.ts) są OSOBNĄ częścią paczki ładowaną przez import() — nie ma ich w paczce startowej. Gra czeka na
// wczytajPrzynaleznosc() przed nową grą / wczytaniem zapisu (App.tsx, ui/zapis.ts); w node (narzędzia, testy) dane
// wczytują się synchronicznie przy pierwszym użyciu. Każde województwo to napis JSON parsowany dopiero przy pierwszym użyciu.
export { PODZIAL_ZPN, podzialWoj, jednostkaZpn, jednostkiZNazwy, rodzajLigi } from "./podzial";
export type { PodzialZpn, JednostkaZpn, RegulaNazwy, RodzajLigi, TypJednostki } from "./podzial";
export interface DanePrzynaleznosciWoj { j: string[]; g: Record<string, string>; p: Record<string, string>; t: Record<string, string[]>; w: Record<string, string>; k: Record<string, [string, number, string, string?]> }
declare const module: { require?: (p: string) => { SUROWE: Record<string, string> } } | undefined;
let SUROWE: Record<string, string> | null = null;
let obietnica: Promise<void> | null = null;
/** Wczytuje dane (raz); bezpieczne do wielokrotnego wołania. */
export function wczytajPrzynaleznosc(): Promise<void> {
  if (SUROWE) return Promise.resolve();
  return (obietnica ??= import("./wszystkie").then((m) => { SUROWE ??= m.SUROWE; }, (e) => { obietnica = null; throw e; }));
}
export const przynaleznoscWczytana = () => SUROWE !== null;
function surowe(): Record<string, string> {
  if (SUROWE) return SUROWE;
  // node (tsx: narzędzia, testy-gry, strażnik): wczytanie synchroniczne; module.require nie jest widoczne dla Metro (bez dołączania do paczki startowej)
  const wymagaj = typeof module !== "undefined" ? (module as unknown as { require?: (p: string) => { SUROWE: Record<string, string> } }).require : undefined;
  if (typeof wymagaj === "function") return (SUROWE = wymagaj.call(module, "./wszystkie").SUROWE);
  throw new Error("Dane przynależności nie są jeszcze wczytane (wczytajPrzynaleznosc).");
}
const cache = new Map<string, DanePrzynaleznosciWoj>();
/** Dane przynależności klubów województwa (leniwie). */
export function danePrzynaleznosci(woj: string): DanePrzynaleznosciWoj | undefined {
  let d = cache.get(woj); if (d) return d;
  const s = surowe()[woj]; if (!s) return undefined;
  d = JSON.parse(s) as DanePrzynaleznosciWoj; cache.set(woj, d); return d;
}
export const WOJ_PRZYNALEZNOSCI: string[] = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
export const WOJ_Z_TERC: Record<string, string> = {"10":"łódzkie","12":"małopolskie","14":"mazowieckie","16":"opolskie","18":"podkarpackie","20":"podlaskie","22":"pomorskie","24":"śląskie","26":"świętokrzyskie","28":"warmińsko-mazurskie","30":"wielkopolskie","32":"zachodniopomorskie","02":"dolnośląskie","04":"kujawsko-pomorskie","06":"lubelskie","08":"lubuskie"};
