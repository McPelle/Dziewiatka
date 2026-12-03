// Deterministyczne losowanie generatora kibiców: ziarno z kontekstu (sezon, kolejka, kluby, licznik opraw) — ten sam
// stan gry daje te same oprawy i te same wpisy, a każdy kolejny mecz (inny licznik) daje coś nowego.
import { haszDna, losDna } from "../dna";

export class Los {
  private r: () => number;
  constructor(public ziarno: string | number) { this.r = losDna(typeof ziarno === "number" ? ziarno : haszDna(ziarno)); }
  /** Nowy, niezależny strumień (np. dla innego sektora) — wynik nie zależy od tego, ile losowań zrobiono wcześniej. */
  pod(klucz: string): Los { return new Los(`${this.ziarno}/${klucz}`); }
  los(): number { return this.r(); }
  szansa(p: number): boolean { return this.r() < p; }
  int(a: number, b: number): number { return a + Math.floor(this.r() * (b - a + 1)); }
  zakres(a: number, b: number): number { return a + this.r() * (b - a); }
  jeden<T>(t: readonly T[]): T { return t[Math.floor(this.r() * t.length)]; }
  /** Wybór ważony: [wartość, waga][]. */
  wazony<T>(t: readonly (readonly [T, number])[]): T {
    const suma = t.reduce((a, [, w]) => a + Math.max(0, w), 0);
    let x = this.r() * suma;
    for (const [v, w] of t) { x -= Math.max(0, w); if (x < 0) return v; }
    return t[t.length - 1][0];
  }
  /** Tasowanie (kopia). */
  tasuj<T>(t: readonly T[]): T[] { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** Element puli, którego podpis nie jest na liście użytych (gdy wszystko użyte — dowolny). */
  swiezy<T>(t: readonly T[], uzyte: Set<string>, podpis: (x: T) => string): T {
    const wolne = t.filter((x) => !uzyte.has(podpis(x)));
    return this.jeden(wolne.length ? wolne : t);
  }
}

export const hasz = haszDna;
