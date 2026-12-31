// Koszulka wokół dekoltu bez uskoku (grafika 4K). Gładka pierś i barki spotykały się z pasem przy szyi (obojczyki z modelu, brzeg podciągnięty pod ściągacz) na ostrej krawędzi: rowek 2–3 cm wokół kołnierza,
// a jego strome ścianki dawały na białej koszulce czarne kreski. Do tego dochodził skok przesunięć budowy ciała (najmocniej u kobiet): szyja dostawała pełny kształt, pierś — wygładzony.
// Tu powierzchnia przechodzi od brzegu dekoltu do barków równo: ruch tylko wzdłuż normalnej (nadruk zostaje na miejscu), brzeg dekoltu bez zmian, tkanina zawsze nad skórą. Podpięcie: koszulkaHD.przygotujKoszulke (raz, przed gęstą siatką).
import type * as THREE from "three";

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 — wokół szyi, 0 — od połowy barku i od mostka w dół (położenie spoczynkowe modelu, m). */
const strefa = (x: number, y: number, z: number) => ss(0.22, 0.155, Math.hypot(x, z - 0.03)) * ss(1.44, 1.51, y);
/** Odstęp tkaniny od skóry [m]. */
const NAD_SKORA = 0.003;

/** `P`, `T` — położenia i trójkąty koszulki (zmieniane w miejscu), `skora` — szyja i kark pod nią, `morfy` — przesunięcia budowy ciała (przy szyi szły za skórą, dalej były wygładzone — na styku załamanie). */
export function rownyDekolt(P: Float32Array, T: ArrayLike<number>, skora: { P: Float32Array; N: Float32Array }, morfy: readonly (THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined)[] = []): number {
  const n = P.length / 3, id = new Int32Array(n), mp = new Map<string, number>(); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`, v = mp.get(k); id[i] = v ?? i; if (v === undefined) mp.set(k, i); }
  const kr = new Map<number, number>(), N = new Float32Array(n * 3), z = new Float32Array(n), sas = new Map<number, Set<number>>();
  for (let t = 0; t + 2 < T.length; t += 3) { const a = id[T[t]], b = id[T[t + 1]], c = id[T[t + 2]]; if (a === b || b === c || a === c) continue; for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = Math.min(p, q) * n + Math.max(p, q); kr.set(k, (kr.get(k) ?? 0) + 1); }
    const u = [0, 1, 2].map((q) => P[b * 3 + q] - P[a * 3 + q]), v = [0, 1, 2].map((q) => P[c * 3 + q] - P[a * 3 + q]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const p of [a, b, c]) for (let q = 0; q < 3; q++) N[p * 3 + q] += m[q]; }
  for (let i = 0; i < n; i++) if (id[i] === i) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let q = 0; q < 3; q++) N[i * 3 + q] /= l; z[i] = strefa(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }
  for (const [k, c] of kr) { const a = Math.floor(k / n), b = k % n; if (c === 1) z[a] = z[b] = 0; }
  for (const k of kr.keys()) { const a = Math.floor(k / n), b = k % n; for (const [p, q] of [[a, b], [b, a]]) if (z[p] > 0.01) (sas.get(p) ?? sas.set(p, new Set()).get(p)!).add(q); }
  // skóra szyi i karku w pobliżu: tkanina nie schodzi pod nią
  const sk: number[] = []; for (let i = 0; i < skora.P.length / 3; i++) if (skora.P[i * 3 + 1] > 1.44 && skora.P[i * 3 + 1] < 1.66 && strefa(skora.P[i * 3], 1.5, skora.P[i * 3 + 2]) > 0) sk.push(i);
  const nadSkora = (p: number) => { let bd = 6e-4, bi = -1; for (const s of sk) { const d = (skora.P[s * 3] - P[p * 3]) ** 2 + (skora.P[s * 3 + 1] - P[p * 3 + 1]) ** 2 + (skora.P[s * 3 + 2] - P[p * 3 + 2]) ** 2; if (d < bd) { bd = d; bi = s; } } if (bi < 0) return; let h = 0; for (let q = 0; q < 3; q++) h += (P[p * 3 + q] - skora.P[bi * 3 + q]) * skora.N[bi * 3 + q]; if (h < NAD_SKORA) for (let q = 0; q < 3; q++) P[p * 3 + q] += skora.N[bi * 3 + q] * (NAD_SKORA - h); };
  for (let it = 0; it < 44; it++) { for (const [p, L] of sas) { let d = 0; for (const q of L) for (let c = 0; c < 3; c++) d += (P[q * 3 + c] - P[p * 3 + c]) * N[p * 3 + c]; d *= (0.5 * z[p]) / L.size; for (let c = 0; c < 3; c++) P[p * 3 + c] += N[p * 3 + c] * d; } if (it % 11 === 10) for (const p of sas.keys()) nadSkora(p); }
  for (let i = 0; i < n; i++) if (id[i] !== i) for (let q = 0; q < 3; q++) P[i * 3 + q] = P[id[i] * 3 + q];
  for (const M of morfy) { if (!M) continue; const X = new Float32Array(n * 3); let mx = 0; for (let i = 0; i < n; i++) if (id[i] === i) { X[i * 3] = M.getX(i); X[i * 3 + 1] = M.getY(i); X[i * 3 + 2] = M.getZ(i); if (z[i] > 0) mx = Math.max(mx, Math.abs(X[i * 3]), Math.abs(X[i * 3 + 1]), Math.abs(X[i * 3 + 2])); } if (mx < 5e-4) continue;
    for (let it = 0; it < 60; it++) for (const [p, L] of sas) for (let c = 0; c < 3; c++) { let s = 0; for (const q of L) s += X[q * 3 + c]; X[p * 3 + c] += (s / L.size - X[p * 3 + c]) * 0.6 * z[p]; }
    for (let i = 0; i < n; i++) if (z[id[i]] > 0.01) M.setXYZ(i, X[id[i] * 3], X[id[i] * 3 + 1], X[id[i] * 3 + 2]); M.needsUpdate = true; }
  return sas.size;
}
