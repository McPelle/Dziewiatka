// Deterministyczny los generatora świata: ta sama kariera (ziarno) + ten sam kontekst (klub, sezon, kolejka, typ, licznik)
// = zawsze ten sam tekst i te same osoby. Żadnego Math.random() — historia klubu nie „przeskakuje” po wczytaniu zapisu.
import { haszDna, losDna } from "../dna";

export class Los {
  private r: () => number;
  constructor(...klucz: (string | number | undefined | null)[]) { this.r = losDna(haszDna(klucz.map((x) => x ?? "").join("|"))); }
  /** [0,1) */
  f(): number { return this.r(); }
  /** liczba całkowita z [a, b] */
  int(a: number, b: number): number { return a + Math.floor(this.r() * (b - a + 1)); }
  z<T>(t: readonly T[]): T { return t[Math.floor(this.r() * t.length)]; }
  szansa(p: number): boolean { return this.r() < p; }
  /** n różnych elementów (kolejność losowa) */
  kilka<T>(t: readonly T[], n: number): T[] {
    const k = [...t];
    for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
    return k.slice(0, Math.max(0, n));
  }
  wazone<T>(t: readonly T[], waga: (x: T) => number): T {
    const suma = t.reduce((a, x) => a + Math.max(0, waga(x)), 0);
    let r = this.r() * suma;
    for (const x of t) { r -= Math.max(0, waga(x)); if (r <= 0) return x; }
    return t[t.length - 1];
  }
  /** świeże DNA (32 bity) — dla generowanych osób */
  dna(): number { return (this.r() * 4294967296) >>> 0; }
}

/** Hasz tekstu (do pilnowania unikalności nagłówków). */
export const haszTekstu = (t: string) => haszDna(t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]/g, ""));
