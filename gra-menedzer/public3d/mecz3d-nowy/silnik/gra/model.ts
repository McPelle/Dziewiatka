// Nowy silnik meczu — liczby i wzory wspólne: umiejętności, czas dobiegu, wartość pozycji, szansa gola, błąd techniczny.
// Układ jak w rdzeniu: x wzdłuż boiska (gospodarze atakują ku +x), z w poprzek (+ = bliżej kamery TV), y w górę [m, s].
// Wzory oznaczone MODEL są parametrami gry; stroi się je testem narzedzia/test-silnika.mjs, nie „na oko”.
import { BOISKO, BRAMKA, LINIE, zmianaBoiska } from "../../../../src/ui/mecz3d/rdzen/stale";
import type { Cialo, Strona } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { RUCH } from "../../../../src/ui/mecz3d/rdzen/stale";

export type { Cialo, Strona };
export type P2 = [number, number];
/** Połowa boiska, połowa bramki, poprzeczka, pole karne, koło, punkt karny. Domyślnie 11 × 11 (IFAB, Przepis 1); hala i plaża — z wymiarów dyscypliny rdzenia (ustawDyscypline). */
export let HX = 52.5, HZ = 34, BZ = 3.66, BY = 2.44, POLE_KARNE = 16.5, POLE_KARNE_Z = 20.16, KOLO = 9.15, KARNY = 11;
/** Hala (Futsal Laws 2025/26: łuki pola karnego 6 m, punkt 6 m, koło 3 m) i plaża (Beach Soccer Laws 2024/25: pole i punkt 9 m, bez koła). Scena podaje samo boisko, bramkę i piłkę — bez tego zostawały linie 11 × 11 i karny z 11 m. */
const LINIE_MALE = { hala: { karne: 6, kolo: 3, punktKarny: 6 }, plaza: { karne: 9, kolo: 0, punktKarny: 9 } } as const;
zmianaBoiska(() => { const L = BOISKO.dl < 60 ? LINIE_MALE[BRAMKA.szer > 4 ? "plaza" : "hala"] : LINIE; HX = BOISKO.dl / 2; HZ = BOISKO.sz / 2; BZ = BRAMKA.szer / 2; BY = BRAMKA.wys; POLE_KARNE = L.karne; POLE_KARNE_Z = BZ + L.karne; KOLO = L.kolo; KARNY = L.punktKarny; });
export const H = Math.hypot;
export const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lin = (a: number, b: number, t: number) => a + (b - a) * t;
export const rampa = (x: number, a: number, b: number) => kl((x - a) / (b - a), 0, 1);
export const znak = (x: number) => (x < 0 ? -1 : 1);
/** gładki próg 0..1 (0,5 w zerze); s — szerokość */
export const sig = (x: number, s: number) => 1 / (1 + Math.exp(-x / s));

/** Umiejętności 1–99 (z engine/umiejetnosci: te same, które widać w profilu zawodnika). */
export interface Umiejetnosci {
  szyb: number; przysp: number; zwin: number; sila: number; rown: number; wytrz: number; skocz: number;
  dryb: number; podK: number; podD: number; przyj: number; dosr: number; wyk: number; dyst: number; glow: number; tech: number; wolne: number; karne: number; rozne: number;
  odb: number; kryc: number; agr: number; przew: number; opan: number; dec: number; wizja: number; ust: number; bezP: number; prac: number;
  ref: number; chwyt: number; jeden: number; kom: number; nogi: number; wybic: number; wyrz: number; piast: number; ekscen: number;
}
/** 0..1 z umiejętności (30 → 0, 95 → 1) — ta sama skala co w rdzeniu ciał. */
export const um = (a: number) => kl((a - 30) / 65, 0, 1.05);

/** Losownik z zapisywalnym stanem (mulberry32) — ten sam mecz i te same ruchy gracza dają ten sam przebieg. */
export class Los {
  constructor(public s: number) {}
  n(): number { this.s = (this.s + 0x6d2b79f5) | 0; let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  /** rozkład normalny (przybliżony), odchylenie 1 */ g(): number { return (this.n() + this.n() + this.n() + this.n() - 2) * 1.732; }
  szansa(p: number) { return this.n() < p; }
  z<T>(l: readonly T[]): T { return l[Math.floor(this.n() * l.length)]; }
}

/** Czas dobiegu do punktu [s]: obecna prędkość, przyspieszenie, skręt i zmęczenie — spójny z rdzen/ciala.krokCiala. */
export function czasDo(c: Cialo, x: number, z: number, reakcja = 0): number {
  const dx = x - c.p[0], dz = z - c.p[1], d = H(dx, dz); if (d < 0.15) return reakcja * 0.5;
  const wzdluz = (c.v[0] * dx + c.v[1] * dz) / d, wPoprzek = Math.abs(c.v[0] * dz - c.v[1] * dx) / d;
  const vm = c.vMax * (1 - 0.25 * c.zmecz) * 0.97, a = Math.max(1.6, c.aMax * (1 - 0.7 * c.zmecz) * 0.72);
  const v0 = kl(wzdluz, 0, vm), wst = wzdluz < 0 ? -wzdluz / (RUCH.hamMax * 0.8) : 0, sa = (vm * vm - v0 * v0) / (2 * a), dd = d + (wzdluz < 0 ? (wzdluz * wzdluz) / (2 * RUCH.hamMax) : 0);
  return reakcja + wst + (wPoprzek / (c.aBok * 1.7)) * 0.55 + Math.max(0, c.blok) + (dd <= sa ? (Math.sqrt(v0 * v0 + 2 * a * dd) - v0) / a : (vm - v0) / a + (dd - sa) / vm);
}

/** Parametry strojenia całej gry (testy podają własne wartości: --stroj=luz:1.2,strzal:1). luz — ile miejsca i czasu zostawia obrona; strzal — skłonność do strzału; skut — skuteczność okazji: mecz trwa 6 minut zamiast 90, więc okazji jest mniej i częściej wpadają (średnia goli jak w lidze), 1 = jak w prawdziwym meczu. */
/** Styl gry drużyny (taktyka gracza albo charakter trenera): −1…1, 0 — zwyczajnie. */
export interface Styl { /** długa piłka (+) albo krótkie rozegranie (−) */ dlugie: number; /** skrzydłami (+) albo środkiem (−) */ skrzydla: number; /** szybko do przodu (+) albo cierpliwie (−) */ tempo: number; /** 0…1: szybki atak zaraz po odbiorze */ kontra: number; /** szeroko (+) albo wąsko (−) */ szerokosc: number }
export const STYL_ZWYKLY: Styl = { dlugie: 0, skrzydla: 0, tempo: 0, kontra: 0, szerokosc: 0 };
export const STROJ = { luz: 2, strzal: 1.3, cena: 0.6, bramka: 120, powrot: 2.5, postep: 1, ostro: 1.2, ryzyko: 0.6, wsparcie: 1, skut: 1.7, dystans: 0.3, dobieg: 0.8, zwody: 2, biegi: 1, skrzydla: 1 };
/** Ile warte jest samo posiadanie piłki [szansa gola]: im więcej, tym SI ostrożniej gra (mniej ryzykownych podań i dryblingów). MODEL. */
export const CENA_PILKI = 0.018;
/** Wartość posiadania piłki w punkcie (układ ataku: bramka rywala w x = +52,5) — szansa gola z tej akcji. MODEL w duchu xT. */
export function wartosc(ax: number, z: number): number {
  const u = kl((ax + HX) / (2 * HX), 0, 1), dx = Math.max(0.5, HX - ax), d = H(dx, z), kat = dx / d; // kat = cosinus odchylenia od osi bramki
  return CENA_PILKI * STROJ.cena * (1 - STROJ.ryzyko * rampa(ax, 4, 30)) + 0.013 * u + 0.036 * u ** 5 + 0.33 * Math.exp(-d / 8.2) * Math.sqrt(Math.max(0.05, kat)) + 0.012 * rampa(ax, 25, 45) * rampa(Math.abs(z), 6, 20);
}

/** Szansa gola ze strzału nogą z punktu (układ ataku), bez obrońców i z bramkarzem ustawionym. MODEL: logistyka odległość + kąt widzenia bramki. */
export function xG(ax: number, z: number, glowa = false): number {
  const dx = Math.max(0.3, HX - ax), kat = Math.atan2(2 * BZ * dx, dx * dx + z * z - BZ * BZ), k = kat < 0 ? kat + Math.PI : kat, d = H(dx, z);
  return 1 / (1 + Math.exp((glowa ? 2.35 : 1.45) + (glowa ? 0.16 : 0.115) * d - 1.65 * k));
}

/** Podanie po ziemi do nogi: prędkość startowa 10–19 m/s (z analizy meczów: 12–18 m/s), piłka zwalnia ~ stałym oporem; czas toczenia. MODEL. */
export function podanieZiemia(d: number, op: number, mocniej = 0): { v: number; T: number } {
  const v = kl(7.9 + d * 0.36 + mocniej, 7, 21), vk = Math.sqrt(Math.max(4, v * v - 2 * op * d)), v1 = vk <= 2.01 ? Math.sqrt(4 + 2 * op * d) : v; return { v: v1, T: d / ((v1 + vk) / 2) };
}
/** Podanie na dobieg: piłka ma być w punkcie po T sekundach (razem z biegnącym). */
export const podanieNaCzas = (d: number, op: number, T: number) => kl(d / T + (op * T) / 2, Math.sqrt(2 * op * d + 6), 20);
/** Czas lotu podania górą na odległość d. */
export const czasGora = (d: number, ostre = false) => Math.max(ostre ? 0.62 : 0.85, Math.sqrt(d) * (ostre ? 0.3 : 0.385));

/** Odchylenie kierunku [rad] i względny błąd siły zagrania: umiejętność, presja, bieg, słabsza noga, pierwsza piłka. MODEL. */
export function bladZagrania(u: number, w: { presja: number; v: number; slabsza: boolean; zPierwszej: boolean; obrot: number }): { kat: number; sila: number } {
  const b = lin(0.062, 0.017, um(u)) * (1 + 0.75 * w.presja + 0.045 * w.v + (w.slabsza ? 0.35 : 0) + (w.zPierwszej ? 0.4 : 0) + 0.5 * w.obrot);
  return { kat: b, sila: b * 1.5 };
}
