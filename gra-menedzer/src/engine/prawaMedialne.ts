// P84 (2.1.22, sesja 2): prawa medialne — podział puli świadczeń ligowych Ekstraklasy SA i stawki niższych lig.
// KROK 0 — źródło (organ: Ekstraklasa SA): komunikat „Ekstraklasa z budżetem ponad 367 mln zł na sezon 2026/2027”
// (ekstraklasa.org, 17.07.2026): pula dla klubów 290 mln zł; „połowa pieniędzy w ramach świadczeń ligowych jest wypłacana
// klubom po równo”; „na podstawie wyników bieżącego sezonu jest dzielone 33,5% puli, a 14% według wyników historycznych”;
// „na finansowanie programu Młodzieżowiec 2.0 jest przeznaczone 2,5% środków” (wypłaca engine/mlodziezowiec20 wg uchwały
// PZPN — tu bez podwójnego liczenia); dodatkowo 4,1 mln zł premii dla piątego klubu w europejskich pucharach.
// MODEL (komunikat nie podaje wzoru — oznaczone w UI): część za wynik sportowy liniowo wg miejsca (18. = 1 udział,
// 1. = 18 udziałów); ranking historyczny — miejsca z 5 ostatnich sezonów Ekstraklasy w grze z wagami 5–4–3–2–1 (starsze
// mniej), dopóki archiwum nie ma 5 sezonów — uzupełnienie renomą klubu. 1. Liga i niżej: stawki generatorFinansow (MODEL).
import type { StanGry } from "./types";
import { tabelaLigi } from "./swiat";

export const PULA_ESA = 290_000_000;
export const UDZIALY_ESA = { rowna: 0.5, wyniki: 0.335, historia: 0.14, mlodziezowiec: 0.025 } as const;
export const PREMIA_PIATEGO_W_PUCHARACH = 4_100_000;
export const WAGI_HISTORII = [5, 4, 3, 2, 1];
export const ZRODLO_ESA = "Ekstraklasa SA, budżet sezonu 2026/27 (komunikat z 17.07.2026)";

export interface CzescPraw { rowna: number; wyniki: number; historia: number; razem: number; miejsce: number; zArchiwum: number }
type ZRanking = StanGry & { rankingEsa?: { sezon: number; kolejnosc: string[] }[] };

/** Koniec sezonu (przed awansami i spadkami): zapis kolejności końcowej Ekstraklasy — do rankingu historycznego (5 sezonów). */
export function zapiszRankingEsa(s: StanGry) {
  const liga = s.ligi[0]; if (!liga?.kluby.length) return;
  const x = s as ZRanking; const t = tabelaLigi(s, liga).map((w) => w.klubId);
  x.rankingEsa = [{ sezon: s.sezon, kolejnosc: t }, ...(x.rankingEsa ?? []).filter((r) => r.sezon !== s.sezon)].slice(0, WAGI_HISTORII.length);
}

/** Podział świadczeń ligowych Ekstraklasy na sezon (wg bieżącej tabeli — w trakcie sezonu to prognoza). */
export function podzialEsa(s: StanGry): Map<string, CzescPraw> {
  const liga = s.ligi[0]; const out = new Map<string, CzescPraw>(); if (!liga) return out;
  const n = liga.kluby.length || 18; const tab = tabelaLigi(s, liga); const sumM = (n * (n + 1)) / 2;
  const arch = (s as ZRanking).rankingEsa ?? [];
  // ranking historyczny: punkty (n + 1 − miejsce) × waga sezonu; brakujące sezony — renoma (MODEL)
  const pkt = new Map<string, number>();
  for (const id of liga.kluby) {
    let p = 0;
    WAGI_HISTORII.forEach((w, i) => { const r = arch[i]; const m = r ? r.kolejnosc.indexOf(id) : -1; p += w * (r ? (m >= 0 ? Math.max(0, n + 1 - (m + 1)) : 0) : (s.kluby[id]?.renoma ?? 0.5) * n * 0.6); });
    pkt.set(id, Math.max(0.01, p));
  }
  const sumH = [...pkt.values()].reduce((a, b) => a + b, 0) || 1;
  for (const id of liga.kluby) {
    const msc = Math.max(1, tab.findIndex((w) => w.klubId === id) + 1 || n);
    const rowna = PULA_ESA * UDZIALY_ESA.rowna / n, wyniki = PULA_ESA * UDZIALY_ESA.wyniki * (n + 1 - msc) / sumM, historia = PULA_ESA * UDZIALY_ESA.historia * pkt.get(id)! / sumH;
    out.set(id, { rowna: Math.round(rowna), wyniki: Math.round(wyniki), historia: Math.round(historia), razem: Math.round(rowna + wyniki + historia), miejsce: msc, zArchiwum: Math.min(arch.length, WAGI_HISTORII.length) });
  }
  return out;
}
