// Ranking FIFA mężczyzn — formuła „SUM” (FIFA, „Revision of the FIFA / Coca-Cola World Ranking”, 2018):
//   P = Pprzed + I · (W − We),   We = 1 / (10^(−dr/600) + 1),   dr = Pprzed(A) − Pprzed(B)
// I: 5 — towarzyski poza oknem, 10 — towarzyski w oknie, 15 — Liga Narodów (faza grupowa), 25 — LN (baraże/finały) i eliminacje
// (turniejów konfederacji i MŚ), 35 — turniej konfederacji do ćwierćfinału, 40 — turniej konfederacji od ćwierćfinału,
// 50 — MŚ do ćwierćfinału, 60 — MŚ od ćwierćfinału. W: 1 wygrana, 0,5 remis, 0 porażka; karne: zwycięzca 0,75, przegrany 0,5
// (dwumecz rozstrzygnięty w karnych po zwycięstwie w meczu — zwykła wygrana/porażka). Faza pucharowa turnieju finałowego:
// ujemny wynik (W − We < 0) nie odbiera punktów. Punkty zaokrąglane do 0,01 (od kwietnia 2021).
import { zrodlo } from "./zrodla";

export const WAGI = { towPoza: 5, towOkno: 10, lnGrupa: 15, lnKo: 25, eliminacje: 25, konfDoCwierc: 35, konfOdCwierc: 40, msDoCwierc: 50, msOdCwierc: 60 } as const;
export const ZRODLO_FORMULY = zrodlo("rankingFormula");

export const oczekiwany = (pA: number, pB: number) => 1 / (10 ** (-(pA - pB) / 600) + 1);

/** Zmiana punktów obu drużyn po meczu. `karneA` — zwycięzca karnych (gdy mecz zakończony remisem i rozstrzygnięty karnymi).
 *  `koFinalow` — faza pucharowa turnieju finałowego (bez strat). Zwraca nowe punkty [A, B]. */
export function poMeczu(pA: number, pB: number, gA: number, gB: number, I: number, o: { karneWygralA?: boolean; koFinalow?: boolean } = {}): [number, number] {
  let wA = gA > gB ? 1 : gA < gB ? 0 : 0.5, wB = 1 - wA;
  if (gA === gB && o.karneWygralA !== undefined) { wA = o.karneWygralA ? 0.75 : 0.5; wB = o.karneWygralA ? 0.5 : 0.75; }
  const eA = oczekiwany(pA, pB), eB = 1 - eA;
  let dA = I * (wA - eA), dB = I * (wB - eB);
  if (o.koFinalow) { dA = Math.max(0, dA); dB = Math.max(0, dB); }
  return [Math.round((pA + dA) * 100) / 100, Math.round((pB + dB) * 100) / 100];
}

/** Przykład z dokumentu FIFA: A (1300) wygrywa eliminacje (I = 25) z B (1500) → A ≈ 1317, B ≈ 1483 (tester). */
export const PRZYKLAD_FIFA = { pA: 1300, pB: 1500, I: 25, oczekA: 1317, oczekB: 1483 };

/** Ranking (posortowany) z mapy punktów. */
export function tabelaRankingu(pkt: Record<string, number>): [string, number][] {
  return Object.entries(pkt).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export function miejsca(pkt: Record<string, number>): Record<string, number> {
  const t = tabelaRankingu(pkt); const out: Record<string, number> = {};
  t.forEach(([k, p], i) => { out[k] = i > 0 && p === t[i - 1][1] ? out[t[i - 1][0]] : i + 1; });
  return out;
}
