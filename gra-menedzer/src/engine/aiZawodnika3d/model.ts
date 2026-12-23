// AI zawodnika 3D (sesja 6) — model: geometria, xG strzału (zgodny ze średnimi silnika meczu), wartość posiadania w danym miejscu,
// szansa podania (przechwyt na linii podania), szansa dryblingu, parametry trudności. Wszystko deterministyczne.
// Źródła i luki: README modułu („Kalibracja”).
import { PRZEPIS_1 } from "../przepisyIfab/wymiary";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { Zawodnik } from "../types";
import type { V2 } from "./typy";

export const A = (z: Zawodnik | undefined, k: KluczUm) => (z ? detale(z)[IDX[k]] : 40);
export const odl = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const zakres = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const sig = (x: number) => 1 / (1 + Math.exp(-x));
export function h01(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000003) / 1000003; }

// ——— ramka drużyny (jak taktykaZespolu/mecz3d: X od własnej linii bramkowej, Y od lewej linii) ↔ ramka rdzenia 3D ———
// Pełny obrót o 180° dla drużyny z kier = −1 (x i z), żeby lewa strona drużyny była jej lewą stroną patrząc na bramkę rywala.
export const doDruzyny = (p: V2, kier: 1 | -1, dl: number, sz: number): V2 => [kier * p[0] + dl / 2, kier * p[1] + sz / 2];
export const zDruzyny = (p: V2, kier: 1 | -1, dl: number, sz: number): V2 => [kier * (p[0] - dl / 2), kier * (p[1] - sz / 2)];

/** Kąt (rad), pod którym widać światło bramki z punktu (X od własnej bramki — bramka rywala na X = dl). */
/** Geometria bramki i pola karnego dyscypliny (11-os. — Przepis 1 IFAB; futsal i plaża — aiSedziow3d/hala BOISKO_HALI). */
export interface GeoBramki { bramka: number; poleGl: number; poleSz: number; bramkoweGl: number; bramkoweSz: number; spalony: boolean }
export const GEO_11: GeoBramki = { bramka: PRZEPIS_1.bramka.szer, poleGl: PRZEPIS_1.poleKarne.glebokosc, poleSz: PRZEPIS_1.szerPolaKarnego, bramkoweGl: PRZEPIS_1.poleBramkowe.glebokosc, bramkoweSz: PRZEPIS_1.szerPolaBramkowego, spalony: true };
export function katBramki(p: V2, dl: number, sz: number, G: GeoBramki = GEO_11): number {
  const dx = dl - p[0], y = p[1] - sz / 2, pol = G.bramka / 2;
  const a1 = Math.atan2(y - pol, dx), a2 = Math.atan2(y + pol, dx);
  return Math.abs(a2 - a1);
}
/** xG strzału z gry (nogą) z punktu, bez obrońców — MODEL logistyczny kąt + odległość, dobrany tak, by średnio dawał wartości
 *  szybkiego silnika (meczNaZywo SYTUACJE: z pola karnego ~0,11, z dystansu ~0,035) i wskaźniki Premier League 2024/25
 *  (skuteczność z pola karnego 14,7% z karnymi, spoza 4,2%). */
export function xgPunktu(p: V2, dl: number, sz: number, G: GeoBramki = GEO_11): number {
  const d = Math.hypot(dl - p[0], p[1] - sz / 2), th = katBramki(p, dl, sz, G);
  return sig(-1.5 + 1.8 * th - 0.11 * d);
}
/** xG z uwzględnieniem zawodnika (wykończenie, opanowanie), główki i zasłaniających (rywale w stożku do bramki). */
export function xgStrzalu(z: Zawodnik | undefined, p: V2, dl: number, sz: number, rywale: V2[], glowa = false, G: GeoBramki = GEO_11): number {
  let x = xgPunktu(p, dl, sz, G) * (glowa ? 0.6 : 1);
  const um = glowa ? (A(z, "glow") + A(z, "skocz")) / 2 : A(z, "wyk") * 0.7 + A(z, "opan") * 0.3;
  x *= zakres(0.7 + um / 167, 0.75, 1.3); // ±30% wg umiejętności (MODEL)
  const pol = G.bramka / 2;
  let zasl = 0;
  for (const r of rywale) { // w trójkącie piłka–słupki, przed strzelcem
    if (r[0] <= p[0] || r[0] > dl) continue;
    const t = (r[0] - p[0]) / Math.max(0.1, dl - p[0]); const yS = p[1] + (sz / 2 - p[1]) * t, polS = pol * t + 0.4;
    if (Math.abs(r[1] - yS) <= polS) zasl++;
  }
  return zakres(x * Math.max(0.4, 1 - 0.22 * zasl), 0.003, 0.85);
}
/** Wartość posiadania piłki w punkcie (szansa, że akcja skończy się golem) — MODEL o kształcie „expected threat”: rośnie
 *  ku bramce rywala i ku środkowi; w polu karnym ≈ xG strzału z tego miejsca. Luka: brak publicznej siatki xT dla naszych lig. */
export function wartosc(p: V2, dl: number, sz: number, G: GeoBramki = GEO_11): number {
  return Math.max(0.004, 0.8 * xgPunktu(p, dl, sz, G)) + 0.014 * zakres(p[0] / dl, 0, 1) ** 2;
}

/** Prędkość podania po ziemi [m/s] dla długości — MODEL (rdzeń 3D liczy właściwy lot; tu tylko do oceny przechwytu). */
export const vPodania = (d: number) => zakres(9 + 0.35 * d, 9, 24);
/** Szansa podania: technika podającego (krótkie/długie, wizja), nacisk rywala, odległość, przechwyt na linii podania
 *  (rywal zdąży do toru przed piłką) i przyjęcie odbiorcy. Kalibracja: ~80% celnych w Ekstraklasie/Premier League (README). */
export function szansaPodania(pod: Zawodnik | undefined, odb: Zawodnik | undefined, a: V2, b: V2, rywale: V2[], nacisk: number, gora = false): number {
  const d = odl(a, b);
  const um = (d > 25 ? A(pod, "podD") : A(pod, "podK")) * 0.7 + A(pod, "wizja") * 0.15 + A(pod, "tech") * 0.15;
  // długa piłka (> 25 m) traci celność szybciej — realnie długie podania kończą się powodzeniem rzadziej niż krótkie (MODEL)
  let p = zakres(0.995 - d * 0.0045 * (2.2 - 2 * um / 100) - Math.max(0, d - 22) * 0.014 * (1.5 - um / 100) - nacisk * 0.12 * (1.3 - A(pod, "opan") / 100), 0.2, 0.99);
  const v = gora ? vPodania(d) * 0.75 : vPodania(d);
  let maxInt = 0;
  for (const r of rywale) {
    const abx = b[0] - a[0], aby = b[1] - a[1], L2 = abx * abx + aby * aby || 1;
    const t = zakres(((r[0] - a[0]) * abx + (r[1] - a[1]) * aby) / L2, 0, 1);
    const qx = a[0] + abx * t, qy = a[1] + aby * t, h = Math.hypot(r[0] - qx, r[1] - qy);
    if (gora && t < 0.85) continue; // górą — przechwyt tylko przy lądowaniu
    const tPilki = (t * d) / v, tRywala = Math.max(0, h - 1.1) / 6.5 + 0.25; // 6,5 m/s doskok, 0,25 s reakcji — MODEL
    maxInt = Math.max(maxInt, sig((tPilki - tRywala) * 7 - 1)); // przechwyt prawdopodobny, gdy rywal realnie zdąży pierwszy
  }
  const przyj = zakres(0.9 + A(odb, "przyj") / 1000, 0.9, 1);
  return zakres(p * (1 - maxInt) * przyj, 0.02, 0.99);
}
/** Drybling 1 na 1: kalibracja do średniej skuteczności dryblingu ~37% (Premier League 2025/26) przy równych umiejętnościach. */
export function szansaDryblingu(z: Zawodnik | undefined, obronca: Zawodnik | undefined): number {
  const at = A(z, "dryb") * 0.5 + A(z, "przysp") * 0.25 + A(z, "zwin") * 0.25, ob = A(obronca, "odb") * 0.5 + A(obronca, "przew") * 0.25 + A(obronca, "szyb") * 0.25;
  return zakres(0.37 + (at - ob) / 90, 0.08, 0.8);
}
/** Czysty odbiór: odbiór i przewidywanie obrońcy vs drybling i siła przy piłce (MODEL). */
export function szansaOdbioru(obronca: Zawodnik | undefined, z: Zawodnik | undefined): number {
  return zakres(0.5 + (A(obronca, "odb") * 0.6 + A(obronca, "przew") * 0.4 - A(z, "dryb") * 0.6 - A(z, "sila") * 0.4) / 80, 0.12, 0.88);
}
/** Prędkość biegu [m/s] — szybkość zawodnika i kondycja. Sprint 7–9,6 m/s (najszybsi zawodnicy ~35 km/h). MODEL skalowania. */
export const vMax = (z: Zawodnik | undefined, kondycja: number) => (6.9 + A(z, "szyb") * 0.027) * (0.85 + 0.15 * zakres(kondycja / 100, 0, 1));

/** Poziom trudności — TYLKO czas reakcji i szum decyzji (te same reguły dla wszystkich). Luka: wartości to model. */
export const TRUDNOSC_AI: Record<string, { reakcja: number; szum: number }> = {
  latwy: { reakcja: 0.42, szum: 0.012 }, sredni: { reakcja: 0.32, szum: 0.007 }, trudny: { reakcja: 0.26, szum: 0.004 },
  bardzoTrudny: { reakcja: 0.21, szum: 0.0025 }, legendarny: { reakcja: 0.17, szum: 0.0012 },
};
export const parametryTrudnosci = (poziom: string | undefined) => TRUDNOSC_AI[poziom === "normalny" ? "sredni" : poziom ?? "sredni"] ?? TRUDNOSC_AI.sredni;
