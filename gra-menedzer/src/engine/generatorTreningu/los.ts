// Deterministyczna losowość generatora treningów: ziarno = klub × data × cel (× zawodnik × licznik).
// Ten sam stan gry i ten sam dzień dają zawsze ten sam plan zajęć, tę samą frekwencję i te same zdarzenia.
import { haszDna, losDna } from "../dna";

export type Los = () => number;

export const losZ = (...cz: (string | number | undefined | null)[]): Los => losDna(haszDna(cz.map((x) => x ?? "").join("|")));
export const wez = <T>(r: Los, t: readonly T[]): T => t[Math.floor(r() * t.length) % Math.max(1, t.length)];
export const czy = (r: Los, p: number) => r() < p;
export const zakres = (r: Los, a: number, b: number) => a + (b - a) * r();
export const calk = (r: Los, a: number, b: number) => Math.floor(zakres(r, a, b + 1 - 1e-9));
export function wazone<T>(r: Los, t: readonly T[], waga: (x: T) => number): T {
  const w = t.map((x) => Math.max(0, waga(x)));
  const suma = w.reduce((a, b) => a + b, 0);
  if (suma <= 0) return wez(r, t);
  let x = r() * suma;
  for (let i = 0; i < t.length; i++) { x -= w[i]; if (x <= 0) return t[i]; }
  return t[t.length - 1];
}
export function tasujL<T>(r: Los, t: readonly T[]): T[] {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Wykonuje `f` z Math.random podmienionym na deterministyczny strumień `r` (silnik losuje przez Math.random —
 *  tak rozwój, typ urazu i zaokrąglenia umiejętności też wynikają z ziarna dnia). */
export function zLosem<T>(r: Los, f: () => T): T {
  const stary = Math.random;
  Math.random = r;
  try { return f(); } finally { Math.random = stary; }
}
/** Liczba po polsku z przecinkiem. */
export const pl = (x: number, d = 1) => x.toFixed(d).replace(".", ",");
