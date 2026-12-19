// OTOCZENIE MECZU 3D — ławka (czysty moduł). Nakłada się na generator ubioru (engine/generatorUbioru.wierzchRezerwowego).
// 2.11.1 (zasada 1:1): na KAŻDYM szczeblu, od Ekstraklasy po klasę C, rezerwowi siedzą w klubowej odzieży z generatora
// (parka/kurtka/bluza/znacznik w barwach klubu, z herbem i w marce aktualnego producenta z umowy). Dawne „własne kurtki”
// rezerwowych A/B/C klasy (losowe ciemne, bez herbu i marki) usunięte — jakość ławki identyczna jak w Ekstraklasie.
import type { Wierzch } from "../../../engine/generatorUbioru";
import type { PlanOtoczenia } from "./plan";

/** Wierzch rezerwowego na ławce. `w` — wynik generatora ubioru (null = sama koszulka). Zawsze odzież klubowa z generatora. */
export function wierzchLawki(w: Wierzch | null, _plan: PlanOtoczenia, _idZawodnika: string, _temp: number, _barwy?: [string, string]): Wierzch | null {
  return w;
}
