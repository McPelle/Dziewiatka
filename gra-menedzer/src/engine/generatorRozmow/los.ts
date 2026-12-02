// Losowość generatora rozmów: deterministyczna z ziarna (testy, próbki) albo zwykła (gra).
import { haszDna, losDna } from "../dna";

export type Los = () => number;

/** Generator z ziarna (string/liczba) — ta sama wartość = ta sama sekwencja. */
export function losZ(ziarno: string | number): Los {
  return losDna(typeof ziarno === "number" ? ziarno >>> 0 : haszDna(ziarno));
}
/** Zwykła losowość (gra). */
export const losGry: Los = () => Math.random();

export const wez = <T>(r: Los, t: readonly T[]): T => t[Math.floor(r() * t.length) % Math.max(1, t.length)];
export const czy = (r: Los, p: number) => r() < p;
export const zakres = (r: Los, a: number, b: number) => a + (b - a) * r();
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
/** Krótki hasz tekstu (do „kształtów” rozmów i pamięci fraz). */
export const hasz = (t: string) => haszDna(t).toString(36);
