// Deterministyczna losowość generatora (ziarno kariery + kontekst) — niezależna od Math.random (powtarzalność, testy).
export function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export type Rng = () => number;
/** mulberry32 z ziarna tekstowego. */
export function rng(...cz: (string | number)[]): Rng {
  let a = hasz(cz.join("|"));
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function poisson(l: number, r: Rng): number { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 20); return k - 1; }
export function tasuj<T>(a: T[], r: Rng): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export function normalny(r: Rng): number { return Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r()); }
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const zIso = (t: string) => { const [a, b, c] = t.split("-").map(Number); return new Date(a, b - 1, c); };
export const dodajDni = (t: string, n: number) => { const d = zIso(t); d.setDate(d.getDate() + n); return iso(d); };
