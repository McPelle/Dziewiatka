// Rejestracja fikcyjnego nowego klubu w słownikach gry (po założeniu i po wczytaniu zapisu): współrzędne prawdziwej
// miejscowości (odległości, derby, pogoda, przynależność), układ boiska z OSM (2D/3D: KSZTALTY_OSM, OBIEKTY_OSM,
// otoczenie 3D). Bez zależności od generatorEpoki — woła ją rejestrujKlub (tozsamosc.ts).
import { MIASTA } from "../../data/miasta";
import { MIASTA_WOJ } from "../../data/miastaWoj";
import { NOWE_KLUBY } from "../daneLeniwe"; // punkt 35: dane poza paczką startową (wczytajDaneGry)
import { KSZTALTY_OSM, OBIEKTY_OSM } from "../../data/stadionyOsm";
import type { Klub } from "../types";
import { dopiszNaGre } from "../resetModulow";

export function rejestrujNowyKlub(k: Pick<Klub, "nazwa" | "adresUrzedowy">): void {
  const a = k.adresUrzedowy; if (!a) return;
  // łatka 1.14: wpisy tylko na czas tej gry — nowa gra nie dziedziczy miejscowości klubów założonych w poprzedniej (dryf świata)
  dopiszNaGre(MIASTA_WOJ, `${a.woj}|${a.miejscowosc}`, [a.lat, a.lon] as [number, number]);
  dopiszNaGre(MIASTA, a.miejscowosc, [a.lat, a.lon] as [number, number]);
  const { OSM_BOISK_NOWYCH, OTOCZENIE_NOWYCH } = NOWE_KLUBY.dane();
  const o = a.osmBoisko ? OSM_BOISK_NOWYCH[a.osmBoisko] : undefined;
  if (!o) return;
  if (o.otoczenie) dopiszNaGre(OTOCZENIE_NOWYCH, k.nazwa, o.otoczenie);
  if (o.ksztalt) dopiszNaGre(KSZTALTY_OSM, k.nazwa, o.ksztalt);
  if (o.obiekt) dopiszNaGre(OBIEKTY_OSM, k.nazwa, o.obiekt);
}
