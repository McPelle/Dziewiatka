// Lżejszy zapis liczb w siatkach: na karcie leżały same pełne liczby zmiennoprzecinkowe (do 92 bajtów na wierzchołek), choć normalna, barwa, uv i wagi kości mieszczą się w 4–8 bajtach.
// Ta sama treść u wielu osób to jeden bufor. Miejsce wierzchołka zawodnika zostaje w pełnej dokładności, bo czytają je i liczą na nim inne moduły.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { wTleMeczu } from "./dobudowa";
import { poOstatniejScenie } from "./koniecSceny";
import { odNowaNaKarcie, osobyNaKarcie } from "./naKarcie";

export type Atrybut = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ogr = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const nor8 = (p: ArrayLike<number>) => { const n = p.length / 3, q = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = ogr(Math.round(p[i * 3 + k] * 127), -127, 127); return new THREE.BufferAttribute(q, 4, true); };
const nor16 = (p: ArrayLike<number>) => { const n = p.length / 3, q = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = ogr(Math.round(p[i * 3 + k] * 32767), -32767, 32767); return new THREE.BufferAttribute(q, 4, true); };
/** Barwa po bajcie na kanał, krok 4 bajty (trzy składowe: czwarta zmieniłaby shader na wersję z przezroczystością). */
export const barwa8 = (p: ArrayLike<number>): Atrybut => { const n = p.length / 3, q = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) q[i * 4 + k] = ogr(Math.round(p[i * 3 + k] * 255), 0, 255); q[i * 4 + 3] = 255; } return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(q, 4), 3, 0, true); };
export const uv16 = (T: ArrayLike<number>) => { const q = new Uint16Array(T.length); for (let i = 0; i < q.length; i++) q[i] = Math.round(T[i] * 65535); return new THREE.BufferAttribute(q, 2, true); };
export const zakres = (T: ArrayLike<number>): [number, number] => { let mi = Infinity, ma = -Infinity; for (let i = 0; i < T.length; i++) { const x = T[i]; if (x < mi) mi = x; if (x > ma) ma = x; } return [mi, ma]; };
/** Wagi kości: suma każdej czwórki zostaje dokładnie 1 (inaczej ciało by się kurczyło). */
const wagi16 = (T: ArrayLike<number>) => { const q = new Uint16Array(T.length); for (let i = 0; i < T.length; i += 4) { const s = T[i] + T[i + 1] + T[i + 2] + T[i + 3] || 1; let r = 65535, m = i; for (let k = 0; k < 4; k++) { const v = Math.round((T[i + k] / s) * 65535); q[i + k] = v; r -= v; if (T[i + k] > T[m]) m = i + k; } q[m] += r; } return new THREE.BufferAttribute(q, 4, true); };

/** pamięć wspólnych atrybutów (do końca meczu) */ export const wspolne = new Map<string, Atrybut>();
/** Ta sama treść = ten sam bufor na karcie. */
export function wspolnyAtrybut(k: string, a: Atrybut): Atrybut { const T = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data.array : (a as THREE.BufferAttribute).array, L = T.byteLength % 4 === 0 && T.byteOffset % 4 === 0 ? new Uint32Array(T.buffer, T.byteOffset, T.byteLength / 4) : new Uint8Array(T.buffer, T.byteOffset, T.byteLength); let x = 2166136261, y = 5381; for (let i = 0; i < L.length; i++) { x = Math.imul(x ^ L[i], 16777619); y = (Math.imul(y, 33) + L[i]) | 0; } const kl = `${k}|${a.itemSize}|${T.length}|${x}|${y}`, q = wspolne.get(kl); if (q) return q; wspolne.set(kl, a); return a; }

const CZESCI = /^(Skora|Getry|Koszulka|Spodenki|Spodnie|Dlonie|Buty|Stopy|Korki|Sznurowki|Wlosy|WlosyKarty|SkoraLod|StrojLod|Oczy|Zeby|Jezyk|Rzesy|Rogowka)$/, zamienione = new WeakMap<object, Atrybut>();
function lzejszy(n: string, a: THREE.BufferAttribute): Atrybut | null {
  const T = a.array; if (n === "skinIndex") { if (!(T instanceof Uint16Array) || zakres(T)[1] > 255) return null; return new THREE.BufferAttribute(Uint8Array.from(T), 4); } if (!(T instanceof Float32Array)) return null;
  if (n === "skinWeight") return wagi16(T); if (n === "normal" && a.itemSize === 3) return nor16(T); const [mi, ma] = zakres(T); if (n === "tangent" && a.itemSize === 4 && mi >= -1.001 && ma <= 1.001) { const q = new Int8Array(T.length); for (let i = 0; i < q.length; i++) q[i] = ogr(Math.round(T[i] * 127), -127, 127); return new THREE.BufferAttribute(q, 4, true); }
  if (n === "tangent" && a.itemSize === 4 && mi > -60 && ma < 60) { const q = new Uint16Array(T.length); for (let i = 0; i < q.length; i++) q[i] = THREE.DataUtils.toHalfFloat(T[i]); return new THREE.Float16BufferAttribute(q as unknown as number[], 4); } /* włosy: w czwartej liczbie odległość od nasady (1–2) */
  if (n === "color" && a.itemSize === 3 && mi >= 0 && ma <= 1.0001) return barwa8(T); if (/^uv\d?$/.test(n) && a.itemSize === 2 && mi >= 0 && ma <= 1) return uv16(T);
  if (/^a[A-Z]/.test(n) && a.itemSize % 2 === 0 && mi >= -1 && ma <= 1) { const q = new Int16Array(T.length); for (let i = 0; i < q.length; i++) q[i] = Math.round(T[i] * 32767); return new THREE.BufferAttribute(q, a.itemSize, true); } return null;
}
/** Lżejsze atrybuty jednej geometrii. Zmieniane w trakcie gry zostają, jak były. `osobne`: bez wspólnych buforów — dla siatek, które w trakcie meczu znikają z karty w całości (gęste włosy z naKarcie.odlozGeste): wspólny
 *  atrybut zabierały innym, a policzone od nowa włosy dostawały z pamięci ten już zwolniony i robiły się czarne. */
export function lzejszaGeometria<T extends THREE.BufferGeometry | null | undefined>(g: T, osobne = false): T {
  if (g) for (const [n, a0] of Object.entries(g.attributes)) { const a = a0 as THREE.BufferAttribute; if (n === "position" || n === "aKsz" /* kształt osoby: liczony dopiero przy pierwszym zbliżeniu (twarzMeczu/mimikaGlowy) */ || (a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute || a.usage !== THREE.StaticDrawUsage) continue; let q = osobne ? undefined : zamienione.get(a); if (!q) { const w = lzejszy(n, a); if (!w) continue; q = osobne ? w : wspolnyAtrybut(n, w); if (!osobne) zamienione.set(a, q); } g.setAttribute(n, q as THREE.BufferAttribute); } if (g) odNowaNaKarcie(g); return g;
}
/** Zamienia atrybuty siatek postaci (raz, przed pierwszym rysowaniem). */
export function lzejszaPostac(p: Postac): void {
  if (p.g.userData.lzejsza) return; p.g.userData.lzejsza = true; const byly = new Set<THREE.BufferGeometry>();
  p.g.traverse((o) => { const m = o as THREE.Mesh, g = m.geometry; if (!m.isMesh || !g || byly.has(g) || !CZESCI.test(String(m.userData.czesc ?? ""))) return; byly.add(g); lzejszaGeometria(g); });
  if (wTleMeczu()) osobyNaKarcie(p.g); /* zmiennik zbudowany w trakcie gry; reszta — naraz, na końcu wczytywania */
}
poOstatniejScenie(() => wspolne.clear()); // po meczu zostawało w nim 27 MB
