// Paczka P11 (pkt 42c) — runda 5 odczytu twarzy ze zdjęcia: nowe modele (wagi w kalibracja-p11.json, uczone na przeglądzie
// ręcznym — kalibruj.ts) i dopasowany kształt (ksztalt.ts). Wejście: wynik korekty P8 (korekta.ts) + pomiary P11 (cechy.ts).
//   • kolor włosów — regresja na cechach P8 (pas nad czołem skanera) + segmencie włosów P11 (Lab po korekcie światła),
//   • zarost — regresja logistyczna (4 klasy: brak / kilkudniowy / broda / bródka-wąsy) na ciemnieniu i fakturze brody,
//     wargi i żuchwy (P8 + P11),
//   • kształt — morfy dopasowane „analizą przez syntezę” (render naszej głowy ma te same proporcje co zdjęcie).
import type { Surowe } from "../paczka-p8/twarze";
import { cechyKoloruWlosow } from "../paczka-p8/korekta";
import type { CechyP11 } from "./cechy";

export interface KalibracjaP11 {
  wersja: number;
  kolorWlosow: { mu: number[]; sd: number[]; w: number[]; b: number };
  zarost: { mu: number[]; sd: number[]; W: number[][] };
  ocena: Record<string, number>;
}

export const cechyKoloruP11 = (s: Surowe, c: CechyP11, prior: { sr: number; pc: number }): number[] => {
  const w = c.wl, k = c.sk;
  return [...cechyKoloruWlosow(s, prior), w[0], w[1], w[2], w[3], w[4], w[6], w[7], k[0], k[1], k[2], c.bi, (w[0] * w[0]) / 100];
};
export const cechyZarostuP11 = (s: Surowe, c: CechyP11): number[] => [...(s.zar ?? [0, 0, 0, 0]), ...c.za, c.sk[0]];
/** Klasy zarostu modelu → pole edytora (jak P8: ZAROST_KLASY). */
export const ZAROST_P11 = [0, 1, 2, 4] as const;

const liniowo = (x: number[], m: { mu: number[]; sd: number[]; w: number[]; b: number }) => m.b + x.reduce((a, v, i) => a + m.w[i] * ((v - m.mu[i]) / (m.sd[i] || 1)), 0);
export function softmax(x: number[], m: KalibracjaP11["zarost"]): number[] {
  const z = [...x.map((v, i) => (v - m.mu[i]) / (m.sd[i] || 1)), 1];
  const l = m.W[0].map((_, k) => z.reduce((a, v, i) => a + v * m.W[i][k], 0)); const mx = Math.max(...l);
  const e = l.map((q) => Math.exp(q - mx)); const s = e.reduce((a, b) => a + b, 0); return e.map((q) => q / s);
}
/** Ciągła wartość koloru (0 czarne … 3 blond) → indeks palety edytora — te same progi co P8 (korekta.ts). */
export const KOLOR_WLOSOW_EDYTORA = (x: number) => (x < 0.45 ? 0 : x < 0.8 ? 1 : x < 1.15 ? 2 : x < 1.5 ? 3 : x < 1.95 ? 4 : x < 2.5 ? 5 : 6);

/** Poprawki P11 na wyniku P8 (o) — zwraca nowy obiekt. `ksztalt` — morfy z ksztalt.ts (albo brak: zostaje P8). */
export function korektaP11(o: Record<string, number>, s: Surowe, c: CechyP11 | undefined, prior: { sr: number; pc: number }, k: KalibracjaP11, ksztalt?: Record<string, number>): Record<string, number> {
  const w = { ...o };
  // chudość twarzy zostaje neutralna (jak P8: waga/chudy = 0, pełność niesie tusza) — jej wpływ na proporcje en face jest znikomy
  if (ksztalt && !s.tylkoKolory) for (const [m, x] of Object.entries(ksztalt)) if (m !== "m_chudy") w[m] = x;
  if (c) {
    const kolorowe = s.nasycenie >= 0.08 && !!s.skora;
    if (kolorowe && (s.wlosy || s.wlosyPas) && c.wl[0] > 0) w.kolorWlosow = KOLOR_WLOSOW_EDYTORA(liniowo(cechyKoloruP11(s, c, prior), k.kolorWlosow));
    if (s.cZ.length) {
      const p = softmax(cechyZarostuP11(s, c), k.zarost); const z = ZAROST_P11[p.indexOf(Math.max(...p))];
      w.zarost = z; w.zarostGest = z === 0 ? 0 : Math.max(0.45, Math.min(1, o.zarostGest || 0.6));
    }
  }
  return w;
}
