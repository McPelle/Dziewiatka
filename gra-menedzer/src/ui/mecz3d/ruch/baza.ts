// Wczytanie bazy ruchu (public3d/ruch/baza-cmu.json — wynik scripts/mecz3d/ruch/importuj.ts) i zapytanie z ciała rdzenia.
import type { Cialo } from "../rdzen/ciala";
import { N_CECH, type BazaRuchu } from "./dopasowanie";

export interface BazaPliku { n: number; klipy: BazaRuchu["klipy"]; cechy: string; srednia: number[]; odch: number[]; klip: string; klatka: string; koniec: string; korzen: string; stopy: string }
const z64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); // atob: przeglądarka i Node ≥ 16
const F32 = (s: string) => { const b = z64(s); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
const U16 = (s: string) => { const b = z64(s); return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

export function bazaZPliku(j: BazaPliku): BazaRuchu & { korzen: Float32Array; stopy: Float32Array } {
  return { n: j.n, cechy: F32(j.cechy), srednia: new Float32Array(j.srednia), odch: new Float32Array(j.odch), klip: U16(j.klip), klatka: U16(j.klatka), koniec: z64(j.koniec), klipy: j.klipy, korzen: F32(j.korzen), stopy: F32(j.stopy) };
}

/** Zapytanie motion matchingu z ciała: prędkość w układzie ciała i przewidywana trajektoria (sprężyna prędkości do celu
 *  sterowania ciała — ten sam cel, za którym idzie fizyka), stopy z bieżącej pozy (zgodność kontynuacji). */
export function zapytanieZCiala(c: Cialo, stopy: number[] | null): number[] {
  const fz = c.h, prawo = [fz[1], -fz[0]];
  const lok = (x: number, z: number) => [x * prawo[0] + z * prawo[1], x * fz[0] + z * fz[1]];
  const q = new Array(N_CECH).fill(0);
  if (stopy) for (let k = 0; k < 12; k++) q[k] = stopy[k];
  const [vx, vz] = lok(c.v[0], c.v[1]); q[12] = vx; q[13] = vz;
  // przewidywanie: prędkość dąży do docelowej (kierunek do celu × celV) ze stałą ~0,35 s (MODEL zgodny z przysp. ciała)
  const dx = c.cel[0] - c.p[0], dz = c.cel[1] - c.p[1], d = Math.hypot(dx, dz) || 1;
  const tv = [(dx / d) * Math.min(c.celV, c.vMax), (dz / d) * Math.min(c.celV, c.vMax)];
  let px = 0, pz = 0, v = [c.v[0], c.v[1]]; const kier: number[][] = [];
  for (let s = 1; s <= 30; s++) {
    const a = Math.min(1, (1 / 30) / 0.35); v = [v[0] + (tv[0] - v[0]) * a, v[1] + (tv[1] - v[1]) * a]; px += v[0] / 30; pz += v[1] / 30;
    if (s % 10 === 0) { const l = lok(px, pz); q[12 + (s / 10) * 2] = l[0]; q[13 + (s / 10) * 2] = l[1]; const sp = Math.hypot(v[0], v[1]); kier.push(sp > 0.3 ? lok(v[0] / sp, v[1] / sp) : [0, 1]); }
  }
  kier.forEach((k, i) => { q[20 + i * 2] = k[0]; q[21 + i * 2] = k[1]; });
  return q;
}
