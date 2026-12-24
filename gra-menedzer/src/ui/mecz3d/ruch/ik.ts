// IK stóp (czysty TS): analityczne IK dwóch kości (udo–łydka, prawo cosinusów) i blokada stopy w fazie podparcia —
// stopa, która stoi na murawie, nie ślizga się, choć ciało (z rdzenia fizyki) jedzie dalej; puszczana przy oderwaniu.
// Używane przez scenę (kości rigu) i laboratorium (miara poślizgu stóp w cm na krok).
import type { W3 } from "./bvh";

const sub = (a: W3, b: W3): W3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: W3, b: W3): W3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: W3, s: number): W3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: W3, b: W3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: W3) => Math.sqrt(dot(a, a));
const norm = (a: W3): W3 => { const l = len(a) || 1; return mul(a, 1 / l); };
const cross = (a: W3, b: W3): W3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** IK dwóch kości: biodro (stałe), długości uda i łydki, cel kostki, wskazówka kolana (kierunek do przodu).
 *  Zwraca położenie kolana i kostki (kostka = cel, gdy osiągalny; inaczej najbliższy punkt na wyprostowanej nodze). */
export function ikDwochKosci(biodro: W3, lUda: number, lLydki: number, cel: W3, kolanoWsk: W3): { kolano: W3; kostka: W3 } {
  const d = sub(cel, biodro), dl = Math.min(len(d), (lUda + lLydki) * 0.9999), kier = norm(d);
  const kostka = add(biodro, mul(kier, dl));
  // kąt w biodrze z prawa cosinusów
  const cosA = Math.max(-1, Math.min(1, (lUda * lUda + dl * dl - lLydki * lLydki) / (2 * lUda * dl)));
  const sinA = Math.sqrt(1 - cosA * cosA);
  // płaszczyzna zgięcia: wskazówka kolana rzutowana prostopadle do kierunku nogi
  let bok = sub(kolanoWsk, mul(kier, dot(kolanoWsk, kier)));
  if (len(bok) < 1e-6) bok = norm(cross(kier, [1, 0, 0]));
  bok = norm(bok);
  const kolano = add(biodro, add(mul(kier, lUda * cosA), mul(bok, lUda * sinA)));
  return { kolano, kostka };
}

export interface StanStopy { zablokowana: boolean; punkt: W3; /** poślizg w fazie podparcia [m] (laboratorium) */ poslizg: number; kroki: number }
export const nowaStopa = (): StanStopy => ({ zablokowana: false, punkt: [0, 0, 0], poslizg: 0, kroki: 0 });

/** Progi kontaktu stopy (MODEL): wysokość kostki nad murawą i prędkość stopy w klipie. */
export const KONTAKT = { wys: 0.13, v: 0.55, puszczenie: 0.2 } as const;

/** Krok blokady stopy: wejście — pozycja stopy z animacji (po przesunięciu ciała) i jej prędkość w klipie.
 *  Zwraca cel kostki dla IK (zablokowany punkt albo pozycja z animacji); liczy poślizg, gdyby blokady nie było. */
export function krokStopy(s: StanStopy, stopaAnim: W3, vAnim: number): W3 {
  const naZiemi = stopaAnim[1] < KONTAKT.wys && vAnim < KONTAKT.v;
  if (!s.zablokowana && naZiemi) { s.zablokowana = true; s.punkt = [stopaAnim[0], 0.08, stopaAnim[2]]; s.kroki++; return s.punkt; }
  if (s.zablokowana) {
    const odj = Math.hypot(stopaAnim[0] - s.punkt[0], stopaAnim[2] - s.punkt[2]);
    if (!naZiemi || odj > KONTAKT.puszczenie) { s.zablokowana = false; return stopaAnim; } // oderwanie / za daleko — puszczamy (IK nie przeciąga nogi)
    s.poslizg = Math.max(s.poslizg, 0); return s.punkt;
  }
  return stopaAnim;
}
