// Skaner twarzy — model punktów naszej głowy 3D: dla każdego punktu gęstej siatki twarzy (układ MediaPipe) jego położenie
// na NASZEJ siatce głowy (ui/three/zasoby/glowa3d — ta sama głowa co na portretach i w meczu) i przesunięcie od każdego morfu.
// Dane: danePunktow.ts (generowane: scripts/latka1171/kalibracja.mjs → generuj-dane.ts — korespondencja wyznaczona detektorem
// na renderach naszej głowy, więc „punkt 1 na zdjęciu” = ten sam punkt na naszej siatce). Czysty TS (bez DOM, bez atob).
import { DANE_PUNKTOW } from "./danePunktow";

export interface DanePunktowSurowe {
  wersja: number;
  /** numery punktów (0..477) w kolejności wierszy */ punkty: number[];
  /** nazwy morfów (kolumny przesunięć) */ morfy: string[];
  /** skala pozycji bazowych (int16 → metry) */ R: number;
  /** pozycje bazowe int16 (n×3), base64 */ baza: string;
  /** skala przesunięć dla każdego morfu (int16 → metry) */ skale: number[];
  /** przesunięcia int16 (morf × n × 3), base64 */ delty: string;
  /** wiarygodność punktów (1 = przeciętna; z rozrzutu detektora na renderach o znanych parametrach) — opcjonalna */ wagi?: number[];
}

export interface ModelPunktow {
  n: number; ids: number[]; wiersz: Int16Array; // wiersz[id] = numer wiersza albo −1
  baza: Float64Array; morfy: string[]; indeks: Map<string, number>;
  /** przesunięcia: morf k → D[k*n*3 + i*3 + j] (metry) */ D: Float64Array;
  /** wiarygodność punktów (mnożnik wagi w dopasowaniu) */ wagi: Float64Array;
}

const ALF = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
/** Dekodowanie base64 bez atob (React Native, Node, przeglądarka — to samo). */
export function zBase64(s: string): Uint8Array {
  const t = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) t[ALF.charCodeAt(i)] = i;
  const czyste = s.replace(/[^A-Za-z0-9+/]/g, ""); const n = Math.floor((czyste.length * 3) / 4);
  const o = new Uint8Array(n); let b = 0, bity = 0, j = 0;
  for (let i = 0; i < czyste.length && j < n; i++) { b = (b << 6) | t[czyste.charCodeAt(i)]; bity += 6; if (bity >= 8) { bity -= 8; o[j++] = (b >> bity) & 255; } }
  return o;
}
export function doBase64(u: Uint8Array): string {
  let s = ""; let i = 0;
  for (; i + 2 < u.length; i += 3) { const v = (u[i] << 16) | (u[i + 1] << 8) | u[i + 2]; s += ALF[v >> 18] + ALF[(v >> 12) & 63] + ALF[(v >> 6) & 63] + ALF[v & 63]; }
  if (i < u.length) { const v = (u[i] << 16) | ((u[i + 1] ?? 0) << 8); s += ALF[v >> 18] + ALF[(v >> 12) & 63] + (i + 1 < u.length ? ALF[(v >> 6) & 63] : "=") + "="; }
  return s;
}
const int16 = (u: Uint8Array) => { const o = new Int16Array(u.length >> 1); for (let i = 0; i < o.length; i++) { const v = u[i * 2] | (u[i * 2 + 1] << 8); o[i] = v >= 32768 ? v - 65536 : v; } return o; };

let model: ModelPunktow | null = null;
/** Model punktów (dekodowany raz). `dane` — własne dane (testy, przyszła baza osób z inną siatką). */
export function modelPunktow(dane?: DanePunktowSurowe): ModelPunktow {
  if (model && !dane) return model;
  const d = dane ?? (DANE_PUNKTOW as DanePunktowSurowe);
  const n = d.punkty.length, K = d.morfy.length;
  const b = int16(zBase64(d.baza)), dl = int16(zBase64(d.delty));
  const baza = new Float64Array(n * 3); for (let i = 0; i < n * 3; i++) baza[i] = (b[i] / 32767) * d.R;
  const D = new Float64Array(K * n * 3); for (let k = 0; k < K; k++) for (let i = 0; i < n * 3; i++) D[k * n * 3 + i] = (dl[k * n * 3 + i] / 32767) * d.skale[k];
  const wiersz = new Int16Array(478).fill(-1); d.punkty.forEach((id, i) => { wiersz[id] = i; });
  const m: ModelPunktow = { n, ids: d.punkty.slice(), wiersz, baza, morfy: d.morfy.slice(), indeks: new Map(d.morfy.map((x, i) => [x, i])), D, wagi: Float64Array.from(d.wagi ?? new Array(n).fill(1)) };
  if (!dane) model = m;
  return m;
}

/** Położenia punktów modelu dla podanych wag morfów (metry, układ głowy: x w lewo osoby, y w górę, z do przodu). */
export function punktyModelu(m: ModelPunktow, wagi: Record<string, number>): Float64Array {
  const X = new Float64Array(m.baza); const N = m.n * 3;
  for (const [k, w] of Object.entries(wagi)) { const j = m.indeks.get(k); if (j == null || !w) continue; const o = j * N; for (let i = 0; i < N; i++) X[i] += m.D[o + i] * w; }
  return X;
}
