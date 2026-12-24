// Losownik rdzenia meczu 3D — deterministyczny (mulberry32) z ziarna tekstowego (ziarno meczu + połowa + minuta).
// Rdzeń NIGDY nie woła Math.random: ten sam mecz (ziarno P43) daje ten sam obraz, w scenie i w laboratorium.
export function skrot(t: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
export class Los {
  private s: number;
  constructor(ziarno: string | number) { this.s = (typeof ziarno === "number" ? ziarno : skrot(ziarno)) >>> 0 || 1; }
  /** [0,1) */
  n(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  z(a: number, b: number): number { return a + (b - a) * this.n(); }
  /** rozkład ~normalny (suma 3 jednostajnych), średnia 0, odch. ~1 */
  g(): number { return (this.n() + this.n() + this.n() - 1.5) * 2; }
  wybierz<T>(t: readonly T[]): T { return t[Math.floor(this.n() * t.length) % t.length]; }
}
