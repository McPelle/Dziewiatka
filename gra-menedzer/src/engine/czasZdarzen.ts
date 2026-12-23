// Czas zdarzenia meczu (2.1.19, zgłoszenie sesji 2): połowa i minuta doliczona zapisane przy zdarzeniu — „45+1” to I połowa,
// a „46” to II połowa (wcześniej oba jako min. 45/46 bez połowy; wynik do przerwy liczony z minut mógł się mylić).
// Pola opcjonalne (stare zapisy: połowa z minuty — do 45 I połowa, dalej II; dogrywka 91–105 / 106–120).
import type { Zdarzenie } from "./types";

export type Polowa = 1 | 2 | 3 | 4;
export interface CzasZdarzenia { pol?: Polowa; dol?: number }
const KONIEC: Record<Polowa, number> = { 1: 45, 2: 90, 3: 105, 4: 120 };

/** Czas bieżącej minuty meczu na żywo: połowa i ile minut doliczonego czasu (0 — w czasie regulaminowym). */
export function czasMinuty(polowa: number, min: number): CzasZdarzenia {
  const pol = (Math.min(4, Math.max(1, polowa)) as Polowa); const d = min - KONIEC[pol];
  return d > 0 ? { pol, dol: d } : { pol };
}
/** Połowa zdarzenia (z pola albo — stary zapis — z minuty). */
export const polowaZdarzenia = (z: Pick<Zdarzenie, "min"> & CzasZdarzenia): Polowa => z.pol ?? (z.min <= 45 ? 1 : z.min <= 90 ? 2 : z.min <= 105 ? 3 : 4);
/** Minuta do wyświetlenia: „45+2'”, „90+4'”, „67'”. */
export function tekstMinutyZdarzenia(z: Pick<Zdarzenie, "min"> & CzasZdarzenia): string {
  const p = polowaZdarzenia(z);
  if (z.dol) return `${KONIEC[p]}+${z.dol}'`;
  if (p === 2 && z.min > 90) return `90+${z.min - 90}'`; // mecz symulowany: późne gole zapisane jako 90+N
  return `${z.min}'`;
}
/** Wynik do przerwy z protokołu meczu (gole i samobóje w I połowie, z doliczonym czasem; klubId = drużyna z golem). */
export function wynikDoPrzerwy(zd: readonly Zdarzenie[], domId: string): [number, number] {
  let d = 0, g = 0;
  for (const e of zd) if ((e.typ === "gol" || e.typ === "samoboj") && polowaZdarzenia(e) === 1) {
    if (e.klubId === domId) d++; else g++; // samobój zapisany na klub, który zyskał gola (oba silniki)
  }
  return [d, g];
}
