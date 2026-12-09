// Rejestracja fikcyjnego nowego klubu w słownikach gry (po założeniu i po wczytaniu zapisu): współrzędne prawdziwej
// miejscowości (odległości, derby, pogoda, przynależność), układ boiska z OSM (2D/3D: KSZTALTY_OSM, OBIEKTY_OSM,
// otoczenie 3D). Bez zależności od generatorEpoki — woła ją rejestrujKlub (tozsamosc.ts).
import { MIASTA } from "../../data/miasta";
import { MIASTA_WOJ } from "../../data/miastaWoj";
import { OSM_BOISK_NOWYCH, OTOCZENIE_NOWYCH } from "../../data/noweKluby";
import { KSZTALTY_OSM, OBIEKTY_OSM } from "../../data/stadionyOsm";
import type { Klub } from "../types";

export function rejestrujNowyKlub(k: Pick<Klub, "nazwa" | "adresUrzedowy">): void {
  const a = k.adresUrzedowy; if (!a) return;
  MIASTA_WOJ[`${a.woj}|${a.miejscowosc}`] ??= [a.lat, a.lon];
  if (!MIASTA[a.miejscowosc]) MIASTA[a.miejscowosc] = [a.lat, a.lon];
  const o = a.osmBoisko ? OSM_BOISK_NOWYCH[a.osmBoisko] : undefined;
  if (!o) return;
  if (o.otoczenie) OTOCZENIE_NOWYCH[k.nazwa] = o.otoczenie;
  if (o.ksztalt) KSZTALTY_OSM[k.nazwa] ??= o.ksztalt;
  if (o.obiekt) OBIEKTY_OSM[k.nazwa] ??= o.obiekt;
}
