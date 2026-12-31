// 2.2.0: skóra planu średniego i dalekiego bez smug („czerwona kreska” na przedramieniu od strony łokcia, brązowe paski przy nadgarstku, na karku i pod brodą).
// PRZYCZYNA (zmierzone): przy upraszczaniu siatki punkty z dwóch stron szwu mapy zlały się w jeden, więc 425 z 2296 trójkątów planu średniego i 241 z 1039 dalekiego rozciągało kawałek tekstury od jednej wyspy mapy do drugiej,
// przez tło, paznokcie i wargi. Tu taki trójkąt dostaje własne punkty z mapą po jednej stronie szwu: krawędź leżąca na jednej wyspie zostaje, trzeci punkt jest odbity do środka tej wyspy (skóra po obu stronach szwu jest taka sama).
// Raz po wczytaniu modelu; położenia, wagi kości i morfy nowych punktów są kopią starych — kształt i ruch bez zmian.
import * as THREE from "three";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Ile razy trójkąt może być rozciągnięty na mapie bardziej niż przeciętny. */
const PROG = 3.5;

/** Naprawia mapę UV siatki po uproszczeniu; zwraca liczbę poprawionych trójkątów. */
export function naprawUvPoUproszczeniu(g: THREE.BufferGeometry): number {
  const P = g.getAttribute("position") as Atr, U = g.getAttribute("uv") as Atr | undefined, I = g.getIndex(); if (!U || !I || g.userData.uvBezSmug) return 0; g.userData.uvBezSmug = true;
  const n = I.count / 3, ix = Array.from(I.array), d3 = (a: number, b: number) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), d2 = (a: number, b: number) => Math.hypot(U.getX(a) - U.getX(b), U.getY(a) - U.getY(b)), roz = (a: number, b: number) => d2(a, b) / Math.max(1e-5, d3(a, b));
  const naj = new Float32Array(n); for (let t = 0; t < n; t++) { const [a, b, c] = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]]; naj[t] = Math.max(roz(a, b), roz(b, c), roz(c, a)); }
  const med = [...naj].sort((a, b) => a - b)[n >> 1], prog = med * PROG, zly = (t: number) => naj[t] > prog;
  // dobre trójkąty przy krawędzi i przy punkcie: po której stronie krawędzi leży wyspa i jaki punkt jest na niej pewny
  const kraw = new Map<string, number>(), dobre = new Map<number, number>(), kl = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (let t = 0; t < n; t++) if (!zly(t)) for (let k = 0; k < 3; k++) { const a = ix[t * 3 + k], b = ix[t * 3 + ((k + 1) % 3)], c = ix[t * 3 + ((k + 2) % 3)]; kraw.set(kl(a, b), c); dobre.set(a, (dobre.get(a) ?? 0) + 1); }
  const zrodlo: number[] = [], nowe: number[] = [], dodaj = (i: number, u: number, v: number) => { zrodlo.push(i); nowe.push(u, v); return P.count + zrodlo.length - 1; }; let ile = 0;
  for (let t = 0; t < n; t++) { if (!zly(t)) continue; ile++; const v = [ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]]; let k0 = -1, r0 = 1e9;
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], r = roz(a, b) - (kraw.has(kl(a, b)) ? med : 0); if (roz(a, b) < prog && r < r0) { r0 = r; k0 = k; } }
    if (k0 < 0) { const s = [0, 1, 2].sort((a, b) => (dobre.get(v[b]) ?? 0) - (dobre.get(v[a]) ?? 0))[0]; for (let k = 0; k < 3; k++) if (k !== s) ix[t * 3 + k] = dodaj(v[k], U.getX(v[s]), U.getY(v[s])); continue; } // trzy różne wyspy: jeden kolor z najpewniejszego punktu
    const a = v[k0], b = v[(k0 + 1) % 3], c = v[(k0 + 2) % 3], e = [P.getX(b) - P.getX(a), P.getY(b) - P.getY(a), P.getZ(b) - P.getZ(a)], w = [P.getX(c) - P.getX(a), P.getY(c) - P.getY(a), P.getZ(c) - P.getZ(a)], l2 = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1e-10, s = (w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) / l2, h = Math.hypot(w[0] - s * e[0], w[1] - s * e[1], w[2] - s * e[2]);
    const ux = U.getX(b) - U.getX(a), uy = U.getY(b) - U.getY(a), lu = Math.hypot(ux, uy) || 1e-6, d = kraw.get(kl(a, b)), nx = -uy / lu, ny = ux / lu, bok = d == null ? 0 : (U.getX(d) - U.getX(a)) * nx + (U.getY(d) - U.getY(a)) * ny, hu = Math.sign(bok) * Math.min((h * lu) / Math.sqrt(l2), Math.abs(bok) * 0.85), sc = Math.max(0, Math.min(1, s)); // odbicie w stronę wyspy, nie dalej niż sąsiad
    ix[t * 3 + ((k0 + 2) % 3)] = dodaj(c, U.getX(a) + ux * sc + nx * hu, U.getY(a) + uy * sc + ny * hu); }
  if (!ile) return 0; const N = P.count + zrodlo.length;
  const kopia = (A: Atr): THREE.BufferAttribute => { const r = A.itemSize, Z = A instanceof THREE.BufferAttribute ? A.array : A.data.array, T = new (Z.constructor as Float32ArrayConstructor)(N * r), B = new THREE.BufferAttribute(T, r, A.normalized); for (let i = 0; i < N; i++) { const q = i < P.count ? i : zrodlo[i - P.count]; for (let k = 0; k < r; k++) B.setComponent(i, k, A.getComponent(q, k)); } B.name = A.name; return B; };
  const uv = new Float32Array(N * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i); } uv.set(nowe, P.count * 2);
  for (const k of Object.keys(g.attributes)) if (k !== "uv") g.setAttribute(k, kopia(g.getAttribute(k) as Atr)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  for (const k of Object.keys(g.morphAttributes) as (keyof typeof g.morphAttributes)[]) g.morphAttributes[k] = (g.morphAttributes[k] as Atr[]).map(kopia) as never;
  g.setIndex(new THREE.BufferAttribute(N > 65535 ? Uint32Array.from(ix) : Uint16Array.from(ix), 1)); return ile;
}
