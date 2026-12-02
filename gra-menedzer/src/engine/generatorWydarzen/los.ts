// Deterministyczny los reżysera: ziarno z (sezon, dzień gry, klub, kontekst, licznik) → mulberry32.
// Ten sam stan gry = te same wydarzenia (powtarzalne testy, brak „losowania od nowa” po wczytaniu).
import { haszDna } from "../dna";

export interface Rng {
  f: () => number;
  int: (a: number, b: number) => number;
  wybierz: <T>(t: readonly T[]) => T;
  szansa: (p: number) => boolean;
  wazone: <T>(t: readonly T[], w: (x: T) => number) => T | undefined;
  tasuj: <T>(t: readonly T[]) => T[];
}

export function rng(klucz: string): Rng {
  let a = haszDna(klucz) >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (x: number, y: number) => x + Math.floor(f() * (y - x + 1));
  const wybierz = <T,>(t: readonly T[]) => t[Math.floor(f() * t.length)];
  const szansa = (p: number) => f() < p;
  const wazone = <T,>(t: readonly T[], w: (x: T) => number) => {
    const wagi = t.map((x) => Math.max(0, w(x))); const suma = wagi.reduce((s, x) => s + x, 0);
    if (suma <= 0) return undefined;
    let r = f() * suma; for (let i = 0; i < t.length; i++) { r -= wagi[i]; if (r <= 0) return t[i]; }
    return t[t.length - 1];
  };
  const tasuj = <T,>(t: readonly T[]) => { const x = [...t]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  return { f, int, wybierz, szansa, wazone, tasuj };
}
