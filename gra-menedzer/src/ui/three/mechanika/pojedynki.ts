// Zderzenia i walka o piłkę w meczu 3D (łatka 1.11.1): rodzaj pojedynku przy odbiorze piłki (przechwyt podania, przepychanie
// barkiem, czysty wślizg, doskok), pojedynek w powietrzu przy główce (obrońca skacze razem z atakującym), faul (wślizg od tyłu,
// podcięcie, popchnięcie, trzymanie) z upadkiem faulowanego. ZASADA: faul i upadek tylko tam, gdzie symulacja ma faul
// (PunktAkcji „faul” / „wolny” / „karny” albo faul z licznika silnika w tej minucie) — czysty odbiór nigdy nie kończy się
// gwizdkiem; kto wygrywa pojedynek, rozstrzyga silnik (nośnik piłki w następnym punkcie). Moduł czysty — tester w Node.
import { los01 } from "./los";

export type RodzajPojedynku = "przechwyt" | "bark" | "wslizg" | "doskok" | "powietrze";
export type RodzajFaulu = "wslizgFaul" | "podciecie" | "popchniecie" | "trzymanie";

export interface Pojedynek { rodzaj: RodzajPojedynku; /** wygrywający (nośnik z silnika) */ wygrywa: string; /** przegrywający (poprzedni nośnik / atakujący w powietrzu) */ przegrywa?: string; upadek: boolean }

/**
 * Odbiór piłki w punkcie `b` (nośnik zmienia drużynę). `dl` — długość zagrania do tego punktu (m), `h` — wysokość łuku,
 * `prowadzenie` — rywal prowadził piłkę (krótki odcinek), `obronaWlasnaPolowa` — odbiór na własnej połowie odbierającego,
 * `odbior`/`agr` — atrybuty odbierającego (0–100).
 */
export function pojedynekOdbioru(o: { wygrywa: string; przegrywa?: string; dl: number; h: number; hk: number; prowadzenie: boolean; wlasnaPolowa: boolean; odbior?: number; agr?: number; sila?: number }, klucz: string): Pojedynek {
  const r = los01(klucz, "poj");
  if (o.h >= 2.2 || o.hk >= 1.6) return { rodzaj: "powietrze", wygrywa: o.wygrywa, przegrywa: o.przegrywa, upadek: false };
  if (!o.prowadzenie && o.dl > 9) return { rodzaj: r < 0.8 ? "przechwyt" : "doskok", wygrywa: o.wygrywa, przegrywa: o.przegrywa, upadek: false }; // podanie przecięte
  // walka z prowadzącym: wślizg częściej na własnej połowie i u dobrych odbierających, bark u silnych
  const pW = 0.18 + ((o.odbior ?? 50) - 50) / 250 + (o.wlasnaPolowa ? 0.1 : -0.05) + ((o.agr ?? 50) - 50) / 400;
  const pB = 0.35 + ((o.sila ?? 50) - 50) / 200;
  if (r < pW) return { rodzaj: "wslizg", wygrywa: o.wygrywa, przegrywa: o.przegrywa, upadek: false }; // czysty wślizg: piłka pierwsza, rywal przeskakuje
  if (r < pW + pB) return { rodzaj: "bark", wygrywa: o.wygrywa, przegrywa: o.przegrywa, upadek: false }; // bark w bark (dozwolony): przegrany traci równowagę, nie pada
  return { rodzaj: "doskok", wygrywa: o.wygrywa, przegrywa: o.przegrywa, upadek: false };
}

/** Rodzaj faulu (tylko faul z symulacji). `zTylu` — faulujący goni rywala, `pole` — w polu karnym. */
export function rodzajFaulu(o: { zTylu: boolean; agr?: number; pole?: boolean }, klucz: string): RodzajFaulu {
  const r = los01(klucz, "faul"), a = (o.agr ?? 50) / 100;
  if (o.pole) return r < 0.5 ? "podciecie" : r < 0.8 ? "popchniecie" : "trzymanie";
  if (o.zTylu) return r < 0.35 + a * 0.2 ? "wslizgFaul" : r < 0.75 ? "podciecie" : "trzymanie";
  return r < 0.25 + a * 0.25 ? "wslizgFaul" : r < 0.55 ? "podciecie" : r < 0.8 ? "popchniecie" : "trzymanie";
}
/** Upadek faulowanego (trzymanie — zwykle bez upadku). Czas leżenia (s) — dłużej po wślizgu i przy kartce. */
export const upadekPoFaulu = (f: RodzajFaulu, kartka?: "zolta" | "czerwona") => (f === "trzymanie" ? (kartka ? 0.9 : 0) : f === "wslizgFaul" ? (kartka === "czerwona" ? 3 : 1.8) : 1.2);

/** Pojedynek w powietrzu (główka): wyskok obu — wygrywa ten z silnika; przegrany ląduje później (spóźniony wyskok). */
export function pojedynekPowietrzny(o: { atak: string; obronca?: string; wygrywaAtak: boolean; wzrostA?: number; wzrostO?: number }, klucz: string) {
  const r = los01(klucz, "pow");
  const opoznienie = 0.06 + r * 0.12; // przegrany wyskakuje 0,06–0,18 s później
  return { wyskokA: o.wygrywaAtak ? 0 : opoznienie, wyskokO: o.wygrywaAtak ? opoznienie : 0, kontakt: r < 0.3 }; // kontakt barków w locie (bez faulu)
}
