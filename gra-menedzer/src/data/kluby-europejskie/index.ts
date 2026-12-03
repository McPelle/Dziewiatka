// Kluby zagraniczne w europejskich pucharach: baza (ranking UEFA 2026) + dane z data/europa-kluby.ts (stadion, barwy, rok
// założenia) + uzupełnienia agenta danych (uzupelnienia.ts). Moduł ładowany LENIWIE razem z generatorem pucharów europejskich.
import { EURO_WSZYSTKIE } from "../europa-kluby";
import { KLUBY_BAZA } from "./baza";
export { PUNKTY_POLSKICH } from "./baza";
import { UZUPELNIENIA } from "./uzupelnienia";
import type { KlubEuropejski } from "./typy";
export type { KlubEuropejski, UzupelnienieKlubu, ZawodnikKlubuEuro, StrojeEuro, KompletEuro, OsobaKlubuEuro } from "./typy";
export { KRAJE_UEFA_DANE, RANKING_2025, PIERWSZY_SEZON_DANYCH, type KrajUefa } from "./kraje";
export { OBSADA_2026, OBROCY_2026, type ObsadaKraju } from "./sezon2026";

/** Id w danych agenta „prawdziwe kluby europejskie” (uzupelnienia/kadry/historia) różne od id z rankingu (baza.ts). */
export const ALIASY_DANYCH: Record<string, string> = { "LVA-rfs-riga": "LVA-rfs", "FRO-hb-torshavn": "FRO-h-boltfelag", "ALB-dinamo-tirana": "ALB-dinamo-city" };
let cache: KlubEuropejski[] | null = null;
/** Wszystkie kluby zagraniczne (bez polskich — te są w świecie gry). */
export function klubyEuropejskie(): KlubEuropejski[] {
  if (cache) return cache;
  const euro = new Map(EURO_WSZYSTKIE.map((k) => [k.nazwa, k]));
  const uz = new Map(UZUPELNIENIA.map((u) => [u.id, u]));
  cache = KLUBY_BAZA.map(([id, nazwa, nazwaUefa, kraj, punkty, sila]) => {
    const e = euro.get(nazwa);
    const k: KlubEuropejski = { id, nazwa, nazwaUefa, kraj, punkty, sila: e?.sila ?? sila };
    if (e) { k.miasto = e.miasto; k.stadion = e.stadion; k.pojemnosc = e.pojemnosc; k.zalozony = e.zalozony; k.barwy = [e.kolor, e.kolor2]; k.zrodla = ["https://www.wikipedia.org (data/europa-kluby.ts)"]; }
    const u = uz.get(id) ?? uz.get(ALIASY_DANYCH[id]);
    if (!u) return k;
    const { nazwa: nU, ...reszta } = u; // w części rekordów „nazwa” to URL artykułu — nazwa zostaje z bazy
    return { ...k, ...reszta, ...(nU && !/^https?:/.test(nU) ? { nazwa: nU } : {}), id, punkty };
  });
  return cache;
}
