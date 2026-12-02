// Deterministyczne losowanie generatora otoczenia: wszystko wynika z klucza klubu (nazwa) i położenia obiektu,
// więc ten sam klub zawsze wygląda tak samo, a dodanie obiektu w jednym miejscu nie przestawia reszty miasta.
import { haszDna, losDna } from "../../../engine/dna";

/** Hasz punktu (x, z) z dodatkowym ziarnem → [0,1). Niezależny od kolejności budowy. */
export function hp(a: number, b: number, z = 0): number {
  let h = Math.imul(Math.round(a * 7) * 73856093 ^ Math.round(b * 7) * 19349663 ^ Math.imul(z | 0, 83492791), 2654435761);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** Ziarno liczbowe z tekstu (klucz klubu, nazwa obiektu…). */
export const ziarno = (s: string): number => haszDna("otoczenie3d:" + s);
/** Generator [0,1) z tekstu. */
export const los = (s: string): (() => number) => losDna(ziarno(s));
/** Element tablicy wg wartości [0,1). */
export const wybierz = <T,>(a: readonly T[], h: number): T => a[Math.min(a.length - 1, Math.floor(h * a.length))];
/** Wybór ważony: [[wartość, waga], …]. */
export function wazony<T>(a: readonly (readonly [T, number])[], h: number): T {
  let s = 0; for (const [, w] of a) s += w;
  let t = h * s; for (const [v, w] of a) { if (t < w) return v; t -= w; }
  return a[a.length - 1][0];
}
