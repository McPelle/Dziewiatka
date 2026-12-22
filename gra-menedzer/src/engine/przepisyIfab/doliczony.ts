// Doliczony czas (IFAB, Przepis 7.3: zmiany, ocena i znoszenie kontuzjowanych, marnowanie czasu, kary dyscyplinarne, cieszenie
// się z gola, sprawdzenia i przeglądy VAR, przerwy na schłodzenie, inne opóźnienia). JEDNA tabela dla meczu na żywo
// (meczNaZywo: dolicz) i symulowanego (mecz.ts: z protokołu zdarzeń) — ten sam czas z tych samych zdarzeń.
// Minuty za zdarzenie — MODEL GRY (IFAB nie podaje wartości).
import type { Zdarzenie } from "../types";
import { DOLICZ_GLOWA, minutyChlodzenia } from "./przebieg";

export const DOLICZ = {
  gol: 0.6, zmiana: 0.4, uraz: 1, zolta: 0.15, naCzas: 0.5, czerwona: 0.5, opieka: 0.5, krew: 0.5, powtorkaKarnego: 0.5,
  golNieuznany: 0.4, sporneVar: 1,
} as const;
/** Ogłoszenie sędziego: suma minut połowy + zaokrąglenie (r = losowanie 0,3–1,2 min), 1–10 min (dogrywka 0–4). */
export function ustalDoliczony(suma: number, r: number, dogrywka = false): number {
  return Math.max(dogrywka ? 0 : 1, Math.min(dogrywka ? 4 : 10, Math.round(suma + r)));
}
/** Suma minut doliczonych z protokołu meczu (połowa 1 i 2). Zmiany w przerwie nie zatrzymują gry. VAR — czas z protokołu (P19). */
export function minutyZZdarzen(zd: readonly Zdarzenie[], varCzas: (e: Zdarzenie) => number = () => 0): [number, number] {
  const s: [number, number] = [0, 0];
  for (const e of zd) {
    const j = e.min <= 45 ? 0 : 1; let t = 0;
    if (e.typ === "gol" || e.typ === "samoboj") t = DOLICZ.gol;
    else if (e.typ === "zmiana") t = e.min === 45 || e.min === 46 ? 0 : DOLICZ.zmiana;
    else if (e.typ === "kontuzja") t = /^wstrząśnienie mózgu/.test(e.opis) && zd.some((x) => x.typ === "przepis" && x.zawodnikId === e.zawodnikId && x.min === e.min && /ocena urazu głowy/.test(x.opis)) ? 0 : DOLICZ.uraz; // P15: czas liczy ocena przy linii (2,5 min), jak na żywo
    else if (e.typ === "zolta") t = /gra na czas|opóźnianie/.test(e.opis) ? DOLICZ.naCzas : DOLICZ.zolta;
    else if (e.typ === "czerwona") t = DOLICZ.czerwona;
    else if (e.typ === "przepis") t = /zszedł na minutę/.test(e.opis) ? DOLICZ.opieka : /powtórka/.test(e.opis) ? DOLICZ.powtorkaKarnego : /ocena urazu głowy/.test(e.opis) ? DOLICZ_GLOWA : minutyChlodzenia(e.opis);
    else if (e.typ === "var") t = varCzas(e);
    s[j] += t;
  }
  return s;
}
