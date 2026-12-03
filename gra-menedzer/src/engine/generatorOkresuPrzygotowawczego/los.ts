// Deterministyczna losowość generatora okresu przygotowawczego (ziarno kariery + kontekst) — bez Math.random.
import type { StanGry } from "../types";
export function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export type Rng = () => number;
export function rng(...cz: (string | number)[]): Rng {
  let a = hasz(cz.join("|"));
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const wez = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length) % Math.max(1, a.length)];
export const calk = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
export function tasuj<T>(a: readonly T[], r: Rng): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export function poisson(l: number, r: Rng): number { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 20); return k - 1; }
/** Ziarno kariery (stałe dla zapisu). */
export const ziarnoKariery = (s: StanGry) => s.trenerSeed ?? s.slotId ?? s.trener ?? "dziewiatka";
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const zIso = (t: string) => { const [a, b, c] = t.slice(0, 10).split("-").map(Number); return new Date(a, b - 1, c); };
export const plusDni = (d: Date, n: number) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
export const nrDnia = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const dataSlownie = (d: Date) => `${d.getDate()} ${MIES[d.getMonth()]}`;
export const dataKrotko = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
