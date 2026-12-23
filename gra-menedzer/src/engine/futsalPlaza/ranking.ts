// H24 (sesja 3) — ranking reprezentacji (futsal, piłka plażowa) i rozstawienia w losowaniach.
// Źródła: FIFA Futsal World Ranking (od 2024, mężczyźni i kobiety, metoda Elo; podstawa rozstawień MŚ — inside.fifa.com „FIFA launches FIFA
// Futsal World Ranking”); UEFA rozstawia losowania eliminacji futsalu wg współczynnika reprezentacji (uefa.com, artykuły o formatach EURO
// i MŚ); BSWW publikuje ranking reprezentacji w piłce plażowej (beachsoccer.com/rankings).
// MODEL GRY (README): punkty startowe z kolejności federacji (lista modelowa), zmiana Elo po każdym meczu reprezentacji w grze:
// P = P0 + I·(W − We), We = 1 / (10^(−dr/600) + 1) (wzór rankingu FIFA), W: wygrana 1, remis 0,5, przegrana 0, wygrana po karnych 0,75,
// porażka po karnych 0,5 (zasada rankingu FIFA); I — waga: towarzyski 10, eliminacje 25, turniej finałowy 50 (model). Siła reprezentacji
// w nowych losowaniach = funkcja punktów (rozstawienie do koszyków wg rankingu). Tylko seniorskie reprezentacje mężczyzn.
import type { StanGry } from "../types";
import { stanFP } from "./stan";
import { wygranyT, type EdycjaT, type EtapT } from "./turniej";
import type { Dyscyplina } from "./typy";

export interface RankingFP { futsal: Record<string, number>; plaza: Record<string, number>; przetworzone: string[] }
export const WAGI_RANKINGU = { towarzyski: 10, eliminacje: 25, finaly: 50 };
const ETAPY_FINALOW = new Set(["g", "r16", "cf", "pf", "f", "f4", "sfg", "o3"]);
let START: Record<Dyscyplina, Record<string, number>> | null = null;
/** Punkty startowe (model): listy federacji w kolejności siły. */
export function ustawStartRankingu(futsal: { uefa: string[]; inne: string[] }, plaza: { europa: string[]; inne: string[] }) {
  const f: Record<string, number> = {}, p: Record<string, number> = {};
  futsal.uefa.forEach((k, i) => (f[k] = 1560 - i * 10)); futsal.inne.forEach((k, i) => (f[k] = Math.max(f[k] ?? 0, 1600 - i * 16)));
  plaza.europa.forEach((k, i) => (p[k] = 1560 - i * 13)); plaza.inne.forEach((k, i) => (p[k] = Math.max(p[k] ?? 0, 1600 - i * 20)));
  START = { futsal: f, plaza: p };
}
export const rankingStan = (s: StanGry): RankingFP => ((stanFP(s) as { ranking?: RankingFP }).ranking ??= { futsal: {}, plaza: {}, przetworzone: [] });
export function punkty(s: StanGry, d: Dyscyplina, kraj: string): number { const R = (stanFP(s) as { ranking?: RankingFP }).ranking; return R?.[d][kraj] ?? START?.[d][kraj] ?? 1150; }
/** Siła reprezentacji w meczach gry z punktów rankingu (rozstawienie do koszyków). */
export const silaRank = (s: StanGry, d: Dyscyplina, kraj: string, f: number) => Math.round(Math.max(20, Math.min(95, 30 + (punkty(s, d, kraj) - 1000) / 10 + (f - 0.5) * 6)));

/** Aktualizacja po etapach rozgrywki reprezentacji (każdy etap raz). */
export function aktualizujRanking(s: StanGry, E: EdycjaT, nowe: EtapT[], towarzyski = false): void {
  const R = rankingStan(s);
  for (const et of nowe) {
    const k = `${E.key}|${et.kod}`; if (R.przetworzone.includes(k)) continue; R.przetworzone.push(k); if (R.przetworzone.length > 400) R.przetworzone.splice(0, R.przetworzone.length - 400);
    const I = towarzyski ? WAGI_RANKINGU.towarzyski : ETAPY_FINALOW.has(et.kod) ? WAGI_RANKINGU.finaly : WAGI_RANKINGU.eliminacje;
    for (const m of et.mecze) {
      const A = E.druzyny[m.a].kraj, B = E.druzyny[m.b].kraj; const pa = punkty(s, E.dysc, A), pb = punkty(s, E.dysc, B);
      const we = 1 / (10 ** (-(pa - pb) / 600) + 1); const w = wygranyT(m);
      const wa = m.karne ? (w === m.a ? 0.75 : 0.5) : w < 0 ? 0.5 : w === m.a ? 1 : 0; const wb = m.karne ? (w === m.b ? 0.75 : 0.5) : w < 0 ? 0.5 : w === m.b ? 1 : 0;
      R[E.dysc][A] = Math.round((pa + I * (wa - we)) * 10) / 10; R[E.dysc][B] = Math.round((pb + I * (wb - (1 - we))) * 10) / 10;
    }
  }
}
/** Tabela rankingu (widok). */
export function tabelaRankingu(s: StanGry, d: Dyscyplina) {
  const all = { ...(START?.[d] ?? {}), ...((stanFP(s) as { ranking?: RankingFP }).ranking?.[d] ?? {}) };
  return Object.entries(all).sort((a, b) => b[1] - a[1]).map(([kraj, pkt], i) => ({ poz: i + 1, kraj, pkt: Math.round(pkt) }));
}
