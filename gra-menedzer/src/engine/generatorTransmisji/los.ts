// Losowanie z pamięcią fraz: deterministyczne (ziarno + licznik), bez powtórek w meczu i — o ile się da — między meczami.
import { haszDna, losDna } from "../dna";
import type { PamiecTransmisji, StanTransmisji } from "./typy";

export const LIMIT_PAMIECI = 1500;

export class Losownik {
  private r: () => number;
  private uzyteMecz: Set<string>;
  private ostatnie: Map<string, number>; // klucz → pozycja ostatniego użycia (im mniejsza, tym dawniej)
  constructor(private t: StanTransmisji, private pamiec: PamiecTransmisji | undefined) {
    this.r = losDna(haszDna(`${t.ziarno}:${t.licznik++}`));
    this.uzyteMecz = new Set(t.uzyte);
    this.ostatnie = new Map((pamiec?.ostatnie ?? []).map((k, i) => [k, i] as [string, number]));
  }
  /** Filtr wariantów (np. odrzuca szablony z dopełniaczem nazwiska, którego nie umiemy odmienić). */
  filtr?: (wariant: string) => boolean;
  los(): number { return this.r(); }
  szansa(p: number): boolean { return this.r() < p; }
  int(a: number, b: number): number { return a + Math.floor(this.r() * (b - a + 1)); }
  jeden<T>(t: readonly T[]): T { return t[Math.floor(this.r() * t.length)]; }
  /**
   * Wybiera wariant z puli, unikając fragmentów użytych w tym meczu i w ostatnich meczach.
   * `klucz` identyfikuje pulę (np. „gol.okrzyk”). Zwraca tekst wariantu i zapamiętuje użycie.
   */
  wez(klucz: string, pula: readonly string[]): string {
    if (!pula.length) return "";
    const idx = pula.map((_, i) => i);
    const k = (i: number) => `${klucz}#${haszDna(pula[i]) % 100000}`;
    const f = this.filtr;
    const dobre = f ? idx.filter((i) => f(pula[i])) : idx;
    const baza = dobre.length ? dobre : idx;
    let kand = baza.filter((i) => !this.uzyteMecz.has(k(i)) && !this.ostatnie.has(k(i)));
    if (!kand.length) { // wszystko było niedawno — bierzemy najdawniej użyte (z odrobiną losowości)
      const wolne = baza.filter((i) => !this.uzyteMecz.has(k(i))).sort((a, b) => (this.ostatnie.get(k(a)) ?? -1) - (this.ostatnie.get(k(b)) ?? -1));
      kand = wolne.slice(0, Math.max(1, Math.ceil(wolne.length / 4)));
    }
    if (!kand.length) kand = baza;
    const i = kand[Math.floor(this.r() * kand.length)];
    this.zapamietaj(k(i));
    return pula[i];
  }
  /** Czy pula ma jeszcze świeży (nieużyty w meczu) wariant. */
  swieze(klucz: string, pula: readonly string[]): boolean {
    return pula.some((p) => !this.uzyteMecz.has(`${klucz}#${haszDna(p) % 100000}`));
  }
  zapamietaj(k: string) {
    if (this.uzyteMecz.has(k)) return;
    this.uzyteMecz.add(k); this.t.uzyte.push(k);
    if (this.pamiec) { this.pamiec.ostatnie.push(k); if (this.pamiec.ostatnie.length > LIMIT_PAMIECI) this.pamiec.ostatnie.splice(0, this.pamiec.ostatnie.length - LIMIT_PAMIECI); }
  }
  uzyty(k: string) { return this.uzyteMecz.has(k); }
}

/** Polska odmiana rzeczownika po liczebniku: 1 gol, 2 gole, 5 goli, 22 gole. */
export function lp(n: number, f1: string, f2: string, f5: string): string {
  const a = Math.abs(n);
  if (a === 1) return f1;
  const j = a % 10, d = a % 100;
  return j >= 2 && j <= 4 && (d < 12 || d > 14) ? f2 : f5;
}
export const ileGoli = (n: number) => `${n} ${lp(n, "gol", "gole", "goli")}`;
export const ileMeczow = (n: number) => `${n} ${lp(n, "mecz", "mecze", "meczów")}`;
