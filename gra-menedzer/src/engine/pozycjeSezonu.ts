// Punkt 194 (lista 2): przebieg sezonu klubu gracza — miejsce w tabeli po każdej rozegranej kolejce ligowej. Zapisywane we
// wspólnej kolejce silnika (sezon.ts zagrajKolejke, po s.kolejka++), więc tak samo w symulacji i na żywo, w karierze
// menedżera i zawodnika (s.mojKlub to klub trenera albo klub zawodnika). Przy końcu sezonu przebieg trafia do wpisu historii
// (Historia.pozycje) — ekran kariery trenera i kariery zawodnika rysuje z niego wykres. Tabela: swiat.tabelaLigi (kryteria
// regulaminu rozgrywek, jak w ekranie tabeli). Bez losowania.
import { tabelaLigi } from "./swiat";
import type { StanGry } from "./types";

export interface PozycjeSezonu { sezon: number; klubId: string; liga: string; druzyn: number; miejsca: number[] }

/** Po rozegranej kolejce: miejsce klubu gracza w jego lidze (nowy sezon, inny klub albo inna liga — przebieg od nowa). */
export function zapiszPozycjeKolejki(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; const liga = k ? s.ligi[k.poziom - 1] : undefined;
  if (!k || !liga?.kluby.includes(k.id)) return;
  let tab; try { tab = tabelaLigi(s, liga); } catch { return; }
  const m = tab.findIndex((w) => w.klubId === k.id) + 1; if (m <= 0) return;
  let p = s.pozycjeSezonu;
  if (!p || p.sezon !== s.sezon || p.klubId !== k.id || p.liga !== liga.nazwa) p = s.pozycjeSezonu = { sezon: s.sezon, klubId: k.id, liga: liga.nazwa, druzyn: tab.length, miejsca: [] };
  p.druzyn = tab.length; p.miejsca.push(m);
}

/** Przebieg bieżącego sezonu do wpisu historii (kopia) — tylko gdy dotyczy tego sezonu, klubu i ligi. */
export function przebiegDoHistorii(s: StanGry, liga: string): { pozycje: number[]; druzyn: number } | undefined {
  const p = s.pozycjeSezonu;
  return p && p.sezon === s.sezon && p.klubId === s.mojKlub && p.liga === liga && p.miejsca.length ? { pozycje: [...p.miejsca], druzyn: p.druzyn } : undefined;
}
