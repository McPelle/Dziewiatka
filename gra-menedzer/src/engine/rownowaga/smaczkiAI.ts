// Łatka 1.19 (pkt 18, łowca N33): smaczki codzienności (2.0.6) a kluby AI. Smaczki (szkoła, dieta, bliscy, praca, rekordy,
// decyzje domyślne…) działają na kadrę klubu gracza — w obu trybach — i średnio podnoszą morale i formę (pomiar
// scripts/asystent-auto/zrodlaMorale.ts, Górnik, ziarno 2026: +51 morale i +1,6 formy na zawodnika w sezonie, kluby AI 0).
// Bot bez ręcznej taktyki miał przez to ~2% efektywnej siły ponad kadrę i za często zdobywał mistrzostwo.
// Kluby AI przeżywają „to samo życie” w uproszczeniu: co tydzień (rownowaga/morale.ts: tydzienKlubuAI) każdy zawodnik
// klubu AI dostaje różnicę między średnim skutkiem smaczków na zawodnika kadry gracza w tym sezonie a tym, co klub AI
// już dostał. Bez losowania i bez wiadomości; sezon liczony osobno (bez zmian w przełomie sezonu).
import type { Klub, StanGry, Zawodnik } from "../types";

interface BilansSmaczkow { sezon: number; morale: number; forma: number }
type ZBilansem = StanGry & { smaczki?: { rown?: BilansSmaczkow } };

/** Smaczek zmienił morale/formę zawodnika (smaczki/wplyw.ts: zastosujSkutki). Liczy się tylko kadra klubu gracza. */
export function notujSmaczekKadry(s: StanGry, z: Pick<Zawodnik, "klubId">, morale: number, forma: number): void {
  if (!morale && !forma) return;
  const k = s.kluby[s.mojKlub]; if (!k || z.klubId !== s.mojKlub) return;
  const sm = (s as ZBilansem).smaczki; if (!sm) return;
  const n = Math.max(11, k.zawodnicy.length);
  let b = sm.rown; if (!b || b.sezon !== s.sezon) b = sm.rown = { sezon: s.sezon, morale: 0, forma: 0 };
  b.morale += morale / n; b.forma += forma / n;
}

/** Średni skutek smaczków na zawodnika kadry gracza w bieżącym sezonie (do testerów). */
export function bilansSmaczkowKadry(s: StanGry): { morale: number; forma: number } {
  const b = (s as ZBilansem).smaczki?.rown;
  return b && b.sezon === s.sezon ? { morale: b.morale, forma: b.forma } : { morale: 0, forma: 0 };
}

/** Tydzień klubu AI: wyrównanie do średniego skutku smaczków kadry gracza (różnica od ostatniego razu). */
export function smaczkiTygodniaAI(s: StanGry, k: Klub): void {
  if (k.id === s.mojKlub) return;
  const cel = bilansSmaczkowKadry(s);
  let o = k.rownSmaczkiAI; if (!o || o[0] !== s.sezon) o = [s.sezon, 0, 0];
  const dm = cel.morale - o[1], df = cel.forma - o[2];
  if (Math.abs(dm) < 0.05 && Math.abs(df) < 0.005) { k.rownSmaczkiAI = o; return; }
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (dm) z.morale = Math.max(0, Math.min(100, Math.round(((z.morale ?? 68) + dm) * 10) / 10));
    if (df) z.forma = Math.max(-5, Math.min(5, Math.round((z.forma + df) * 100) / 100));
  }
  k.rownSmaczkiAI = [s.sezon, cel.morale, cel.forma];
}
