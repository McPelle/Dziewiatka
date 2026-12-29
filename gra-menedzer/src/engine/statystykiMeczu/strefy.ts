// P48 (audyt listy 150): strefy strat piłki i xG obu drużyn z podziałem na okresy — jeden generator dla przerwy meczu na żywo
// (engine/analizaPrzerwy) i analizy po meczu (realizmMeczu/analiza). Czyste liczenie z liczników meczu (MeczLive.stP).
import type { StanStatyZawodnikow } from "./typy";
import { okresMeczu } from "./zbieranie";

/** Tercje boiska z perspektywy drużyny, która straciła piłkę (kierunek ataku: gospodarze ku x = 100). */
export const TERCJE = ["własna tercja", "środek pola", "tercja ataku"] as const;
export const tercjaStraty = (x: number, sd: 0 | 1): number => { const v = sd === 0 ? x : 100 - x; return v < 100 / 3 ? 0 : v < 200 / 3 ? 1 : 2; };
type Dwie<T> = [T, T];
/** Strefy strat i xG [gospodarz, gość]: straty wg tercji i okresu (OKRESY_MECZU), xG wg strefy strzału (STREFY_STRZALU) i okresu.
 *  Dane wyłącznie z liczników meczu (MeczLive.stP — tor piłki i przyrost m.staty.xg; strzały z mapy m.staty.strzaly). */
export interface AnalizaStref {
  straty: Dwie<number[]>; stratyOkresy: Dwie<number[]>; sumaStrat: Dwie<number>;
  xg: Dwie<number[]>; xgOkresy: Dwie<number[]>; sumaXg: Dwie<number>;
  /** okresy rozegrane do tej chwili (indeksy OKRESY_MECZU; dogrywka — tylko gdy była) */ okresy: number[];
}
/** Strefy strat piłki i xG (ten sam generator: przerwa meczu na żywo i analiza po meczu — realizmMeczu/analiza). */
export function analizaStref(m: { stP?: StanStatyZawodnikow; polowa: number; min: number }): AnalizaStref {
  const z = (n: number) => new Array(n).fill(0) as number[];
  const a: AnalizaStref = { straty: [z(3), z(3)], stratyOkresy: [z(7), z(7)], sumaStrat: [0, 0], xg: [z(4), z(4)], xgOkresy: [z(7), z(7)], sumaXg: [0, 0], okresy: [] };
  const teraz = okresMeczu(m.polowa, m.min); const okr = new Set<number>(Array.from({ length: Math.min(teraz, 5) + 1 }, (_, i) => i));
  for (const s of m.stP?.straty ?? []) { a.straty[s.sd][tercjaStraty(s.x, s.sd)]++; a.stratyOkresy[s.sd][s.o]++; a.sumaStrat[s.sd]++; okr.add(s.o); }
  for (const e of m.stP?.xgLog ?? []) { a.xg[e.sd][e.s] += e.xg; a.xgOkresy[e.sd][e.o] += e.xg; a.sumaXg[e.sd] += e.xg; okr.add(e.o); }
  const r2 = (x: number) => Math.round(x * 100) / 100;
  for (const sd of [0, 1] as const) { a.xg[sd] = a.xg[sd].map(r2); a.xgOkresy[sd] = a.xgOkresy[sd].map(r2); a.sumaXg[sd] = r2(a.sumaXg[sd]); }
  a.okresy = [...okr].sort((x, y) => x - y);
  return a;
}
