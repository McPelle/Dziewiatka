// Deterministyczny losownik generatora akcji (mulberry32 z ziarna-napisu).
// Generator NIE korzysta z Math.random — dzięki temu nie zmienia strumienia losowania silnika meczu
// (statystyki laboratorium zostają te same), a ten sam kontekst (mecz, minuta, zawodnik) daje zawsze ten sam opis.
import { haszDna } from "../dna";

export class Los {
  private a: number;
  constructor(ziarno: string | number) { this.a = typeof ziarno === "number" ? ziarno >>> 0 : haszDna(ziarno); }
  /** 0..1 */
  los(): number {
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  zakres(a: number, b: number): number { return a + (b - a) * this.los(); }
  int(a: number, b: number): number { return a + Math.floor(this.los() * (b - a + 1)); }
  szansa(p: number): boolean { return this.los() < p; }
  /** 2.1.20: pamięć fraz meczu (komentarz) — wez() pomija warianty-zdania już użyte w tym meczu (jedno losowanie jak dotąd: strumień bez zmian) */
  pamiec?: Set<string>;
  wez<T>(t: readonly T[]): T {
    const i = Math.floor(this.los() * t.length); const P = this.pamiec;
    if (!P || typeof t[i] !== "string" || (t[i] as string).length < 30 || !(t[i] as string).includes(" ")) return t[i];
    const klucz = (x: string) => x.replace(/\d+/g, "#");
    for (let k = 0; k < t.length; k++) { const x = t[(i + k) % t.length] as unknown as string; if (!P.has(klucz(x))) { P.add(klucz(x)); return x as unknown as T; } }
    return t[i];
  }
  wazone<T>(t: readonly T[], waga: (x: T) => number): T {
    const w = t.map((x) => Math.max(0, waga(x)));
    let r = this.los() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < t.length; i++) { r -= w[i]; if (r <= 0) return t[i]; }
    return t[t.length - 1];
  }
  /** Losownik potomny — niezależny strumień dla podzadania (np. tekst vs. tor piłki). */
  pod(klucz: string): Los { return new Los(`${this.a}|${klucz}`); }
}

/** Ziarno meczu: sezon, kolejka, para. Licznik rozróżnia rewanże/puchary w tej samej kolejce. */
export const ziarnoMeczu = (sezon: number, kolejka: number, domId: string, goscId: string, licznik = 0) => `akcje|${sezon}|${kolejka}|${domId}|${goscId}|${licznik}`;
