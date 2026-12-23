// Motion matching (czysty TS): baza klatek z cechami ruchu i wyszukiwanie klatki najlepiej pasującej do tego, co robi ciało
// w rdzeniu fizyki (prędkość, przyszła trajektoria, położenie i prędkość stóp). Przejście między klipami — inercyjne
// (inertialization: różnica póz wygasa sprężyną), bez przenikania. Zasada: animacja dopasowuje się do fizyki, nie odwrotnie.
//
// Cechy klatki (układ korzenia: x w prawo, z do przodu; metry, m/s):
//   [0..2] stopa L (x, y, z)   [3..5] stopa P   [6..8] prędkość stopy L   [9..11] prędkość stopy P
//   [12..13] prędkość bioder (x, z)   [14..19] trajektoria za 1/3, 2/3, 1 s (x, z)   [20..25] kierunki w tych chwilach (x, z)
export const N_CECH = 26;
/** Wagi grup cech (MODEL — typowe proporcje z literatury motion matchingu: trajektoria ważniejsza od stóp). */
export const WAGI = [...Array(6).fill(0.75), ...Array(6).fill(0.6), 1.0, 1.0, ...Array(6).fill(1.4), ...Array(6).fill(1.1)];

export interface BazaRuchu {
  /** liczba klatek, cechy (N × N_CECH, już znormalizowane), średnie i odchylenia do normalizacji zapytania */
  n: number; cechy: Float32Array; srednia: Float32Array; odch: Float32Array;
  /** klip i klatka w klipie dla każdego indeksu; klatki, po których nie da się grać dalej (koniec klipu) */
  klip: Uint16Array; klatka: Uint16Array; koniec: Uint8Array;
  klipy: { nazwa: string; zrodlo: string; n: number; dt: number }[];
}

/** Normalizacja cech bazy (średnia 0, odchylenie 1 na cechę) — w miejscu; zwraca średnie i odchylenia. */
export function normalizuj(cechy: Float32Array, n: number): { srednia: Float32Array; odch: Float32Array } {
  const sr = new Float32Array(N_CECH), od = new Float32Array(N_CECH);
  for (let i = 0; i < n; i++) for (let k = 0; k < N_CECH; k++) sr[k] += cechy[i * N_CECH + k] / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < N_CECH; k++) { const d = cechy[i * N_CECH + k] - sr[k]; od[k] += (d * d) / n; }
  for (let k = 0; k < N_CECH; k++) od[k] = Math.sqrt(od[k]) || 1;
  for (let i = 0; i < n; i++) for (let k = 0; k < N_CECH; k++) cechy[i * N_CECH + k] = (cechy[i * N_CECH + k] - sr[k]) / od[k];
  return { srednia: sr, odch: od };
}

/** Najlepsza klatka dla zapytania (cechy surowe — normalizowane tutaj). Przeszukanie pełne z wcześniejszym przerwaniem
 *  (koszt ~N×26 mnożeń — przy kilku tysiącach klatek < 0,1 ms; wołane co 0,1 s na postać). */
export function szukaj(b: BazaRuchu, zapytanie: ArrayLike<number>, pomin = -1): { i: number; koszt: number } {
  const q = new Float32Array(N_CECH);
  for (let k = 0; k < N_CECH; k++) q[k] = ((zapytanie[k] - b.srednia[k]) / b.odch[k]) * Math.sqrt(WAGI[k]);
  let best = -1, bk = Infinity;
  for (let i = 0; i < b.n; i++) {
    if (b.koniec[i] || i === pomin) continue;
    let s = 0; const o = i * N_CECH;
    for (let k = 0; k < N_CECH; k++) { const d = b.cechy[o + k] * Math.sqrt(WAGI[k]) - q[k]; s += d * d; if (s >= bk) break; }
    if (s < bk) { bk = s; best = i; }
  }
  return { i: best, koszt: bk };
}

/** Odtwarzacz motion matchingu dla jednej postaci: gra klatki po kolei, co `okres` szuka lepszej; zmiana tylko,
 *  gdy nowa klatka jest wyraźnie lepsza od kontynuacji (histereza — bez migotania póz). */
export class OdtwarzaczRuchu {
  i = 0; private t = 0; private dtKl: number; zmiany = 0;
  constructor(readonly b: BazaRuchu, readonly okres = 0.1, dtKlatki = 1 / 30) { this.dtKl = dtKlatki; }
  krok(dt: number, zapytanie: () => ArrayLike<number>): number {
    this.t += dt;
    while (this.t >= this.dtKl) { this.t -= this.dtKl; if (!this.b.koniec[this.i + 1] && this.i + 1 < this.b.n && this.b.klip[this.i + 1] === this.b.klip[this.i]) this.i++; else this.szukajTeraz(zapytanie(), true); }
    this.okresT -= dt; if (this.okresT <= 0) { this.okresT = this.okres; this.szukajTeraz(zapytanie(), false); }
    return this.i;
  }
  private okresT = 0;
  private szukajTeraz(q: ArrayLike<number>, wymus: boolean) {
    const r = szukaj(this.b, q, this.i);
    if (r.i < 0) return;
    if (!wymus) { // koszt kontynuacji
      const qn = new Float32Array(N_CECH); for (let k = 0; k < N_CECH; k++) qn[k] = ((q[k] - this.b.srednia[k]) / this.b.odch[k]);
      let s = 0; for (let k = 0; k < N_CECH; k++) { const d = (this.b.cechy[this.i * N_CECH + k] - qn[k]); s += d * d * WAGI[k]; }
      if (r.koszt > s * 0.85) return;
    }
    if (r.i !== this.i) { this.i = r.i; this.zmiany++; }
  }
}

/** Przejście inercyjne jednej wartości (kąt, współrzędna): różnica w chwili zmiany klipu wygasa sprężyną krytyczną. */
export class Inercja {
  private x = 0; private v = 0;
  start(roznica: number, predkoscRoznicy = 0) { this.x = roznica; this.v = predkoscRoznicy; }
  krok(dt: number, polowa = 0.12): number {
    const w = 0.6931 / polowa; // ω z czasu połowicznego wygasania
    const e = 1 / (1 + w * dt + 0.48 * w * w * dt * dt + 0.235 * w * w * w * dt * dt * dt);
    const j = this.v + w * this.x; this.x = (this.x + j * dt) * e; this.v = (this.v - j * w * dt) * e;
    return this.x;
  }
}
