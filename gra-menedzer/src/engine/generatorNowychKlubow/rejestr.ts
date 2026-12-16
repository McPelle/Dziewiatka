// Rejestracja fikcyjnego nowego klubu w słownikach gry (po założeniu i po wczytaniu zapisu): współrzędne prawdziwej
// miejscowości (odległości, derby, pogoda, przynależność), układ boiska z OSM (2D/3D: KSZTALTY_OSM, OBIEKTY_OSM,
// otoczenie 3D). Bez zależności od generatorEpoki — woła ją rejestrujKlub (tozsamosc.ts).
import { MIASTA } from "../../data/miasta";
import { MIASTA_WOJ } from "../../data/miastaWoj";
import { OSM_BOISK_NOWYCH, OTOCZENIE_NOWYCH } from "../../data/noweKluby";
import { KSZTALTY_OSM, OBIEKTY_OSM } from "../../data/stadionyOsm";
import type { Klub } from "../types";

/** Miejscowości dopisane do słowników przez nowe kluby bieżącej gry (do wyczyszczenia przy nowym świecie). */
const dopisane = { miasta: new Set<string>(), woj: new Set<string>() };
/** Nowy świat (nowaGra): słowniki miejscowości bez wpisów nowych klubów z gry rozegranej wcześniej w tym samym procesie
 *  (inaczej biografie i odległości nowej gry zależałyby od poprzedniej). Wczytanie zapisu rejestruje kluby ponownie. */
export function wyczyscNoweKlubySesji(): void {
  for (const m of dopisane.miasta) delete MIASTA[m];
  for (const w of dopisane.woj) delete MIASTA_WOJ[w];
  dopisane.miasta.clear(); dopisane.woj.clear();
}

export function rejestrujNowyKlub(k: Pick<Klub, "nazwa" | "adresUrzedowy">): void {
  const a = k.adresUrzedowy; if (!a) return;
  const kw = `${a.woj}|${a.miejscowosc}`;
  if (!MIASTA_WOJ[kw]) { MIASTA_WOJ[kw] = [a.lat, a.lon]; dopisane.woj.add(kw); }
  if (!MIASTA[a.miejscowosc]) { MIASTA[a.miejscowosc] = [a.lat, a.lon]; dopisane.miasta.add(a.miejscowosc); }
  const o = a.osmBoisko ? OSM_BOISK_NOWYCH[a.osmBoisko] : undefined;
  if (!o) return;
  if (o.otoczenie) OTOCZENIE_NOWYCH[k.nazwa] = o.otoczenie;
  if (o.ksztalt) KSZTALTY_OSM[k.nazwa] ??= o.ksztalt;
  if (o.obiekt) OBIEKTY_OSM[k.nazwa] ??= o.obiekt;
}
