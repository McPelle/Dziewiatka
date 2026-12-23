// P84 — prawa medialne: podział puli między kluby (jedna funkcja dla klubów AI i klubu gracza, wszystkie kariery).
// • Ekstraklasa: Ekstraklasa SA nie publikuje regulaminu podziału; gra stosuje proporcje z ogłoszonego rozliczenia
//   sezonu 2025/26 (pula ok. 301 mln zł: 50% po równo, 33,5% za miejsce w tabeli, 14% ranking historyczny — w grze
//   renoma klubu jako odpowiednik rankingu historycznego). Pozostałe 2,5% (m.in. premie systemowe) — bez podziału w grze.
// • 1. Liga: brak opublikowanych zasad podziału → model neutralny: cała pula po równo (README).
// • 2. i 3. Liga: ryczałt na klub z danych gry (PRAWA_TV); niżej brak praw medialnych.
import type { StanGry } from "../types";
import { tabelaLigi } from "../swiat";
import { PRAWA_TV } from "../generatorFinansow/stawki";
import { podzialEsa } from "../prawaMedialne";

export const PULA_TV_ESA = 301_000_000;
export const PODZIAL_ESA = { rowno: 0.5, miejsce: 0.335, ranking: 0.14 } as const;
export interface UdzialTV { klubId: string; rowno: number; miejsce: number; ranking: number; razem: number; msc: number }

/** Podział puli praw medialnych w lidze szczebla `poziom` (roczne kwoty na klub). */
export function podzialPuliTV(s: StanGry, poziom: number): UdzialTV[] {
  const liga = s.ligi[poziom - 1]; if (!liga) return [];
  const ids = liga.kluby, n = ids.length || 1;
  if (poziom === 1 && n > 0) {
    // 2.1.19: Ekstraklasa — jedno źródło z sesji 2 (engine/prawaMedialne: budżet ESA 2026/27, ranking historyczny z archiwum)
    const esa = podzialEsa(s);
    if (esa.size) return ids.map((id) => { const c = esa.get(id); return c ? { klubId: id, rowno: c.rowna, miejsce: c.wyniki, ranking: c.historia, razem: c.razem, msc: c.miejsce } : { klubId: id, rowno: 0, miejsce: 0, ranking: 0, razem: PRAWA_TV[0] ?? 0, msc: n }; });
  }
  if (poziom === 1) {
    const tab = tabelaLigi(s, liga);
    const sumR = ids.reduce((a, id) => a + Math.max(0.05, s.kluby[id]?.renoma ?? 0.5), 0) || 1;
    const sumM = (n * (n + 1)) / 2;
    return ids.map((id) => {
      const msc = Math.max(1, tab.findIndex((w) => w.klubId === id) + 1 || n);
      const rowno = PULA_TV_ESA * PODZIAL_ESA.rowno / n, miejsce = PULA_TV_ESA * PODZIAL_ESA.miejsce * (n + 1 - msc) / sumM;
      const ranking = PULA_TV_ESA * PODZIAL_ESA.ranking * Math.max(0.05, s.kluby[id]?.renoma ?? 0.5) / sumR;
      return { klubId: id, rowno, miejsce, ranking, razem: rowno + miejsce + ranking, msc };
    });
  }
  const naKlub = PRAWA_TV[poziom - 1] ?? 0;
  return ids.map((id, i) => ({ klubId: id, rowno: naKlub, miejsce: 0, ranking: 0, razem: naKlub, msc: i + 1 }));
}
/** Roczne prawa medialne klubu (z podziału jego ligi). Klub spoza ligi szczebla — ryczałt szczebla. */
export function prawaMedialneKlubu(s: StanGry, klubId: string, cache?: Map<number, UdzialTV[]>): number {
  const k = s.kluby[klubId]; if (!k) return 0;
  const p = k.poziom;
  const pod = cache?.get(p) ?? podzialPuliTV(s, p); cache?.set(p, pod);
  return pod.find((x) => x.klubId === klubId)?.razem ?? (PRAWA_TV[p - 1] ?? 0);
}
