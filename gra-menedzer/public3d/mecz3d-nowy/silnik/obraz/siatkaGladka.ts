// SIATKA BRAMKI BEZ ZĄBKÓW: ruch siatki liczy gra (ui/three/siatkaTkanina — węzły i linki), ale rysowała ją płaskimi kawałkami między rzadkimi węzłami (na telefonie co 30–42 cm),
// więc po strzale linki łamały się w zygzak. Tu między węzły wchodzi gładka krzywa (Catmull–Rom), a linki układają się w łuk jak na prawdziwej, napiętej siatce. Fizyka i wynik bez zmian.
import * as THREE from "three";
import type { Tkanina } from "../../../../src/ui/three/siatkaTkanina";

export interface GladkaSiatka { geo: THREE.BufferGeometry; w: Uint32Array; k: Float32Array; n: number }
const CR = (f: number): [number, number, number, number] => [((-f + 2) * f - 1) * f * 0.5, ((3 * f - 5) * f * f + 2) * 0.5, ((-3 * f + 4) * f + 1) * f * 0.5, (f - 1) * f * f * 0.5];
/** Numery węzłów i wagi wzdłuż jednej osi; poza brzegiem krzywa biegnie prosto. */
function os(x: number, N: number): [number[], number[]] {
  const i = Math.min(N - 1, Math.floor(x)), w = CR(x - i), nr = [i - 1, i, i + 1, i + 2]; if (nr[0] < 0) { w[1] += 2 * w[0]; w[2] -= w[0]; w[0] = 0; nr[0] = 0; } if (nr[3] > N) { w[2] += 2 * w[3]; w[1] -= w[3]; w[3] = 0; nr[3] = N; } return [nr, w];
}
/** Gęstsza siatka rysowania: oczko ok. `co` metra. */
export function gladkaSiatka(t: Tkanina, kafel: number, co = 0.1): GladkaSiatka {
  const { W, H, Dg, Dd } = t.ksztalt, o = t.odstep, nu = Math.max(4, Math.round(W / o)), nv = Math.max(3, Math.round(H / o)), ns = Math.max(2, Math.round(Math.max(Dg, Dd, 0.3) / o)), R = Math.max(2, Math.min(4, Math.round(o / co))), panele: [number, number][] = [[nu, nv], [ns, nv], [ns, nv], ...(Dg > 0.05 ? [[nu, ns] as [number, number]] : [])];
  if (panele.reduce((s, [A, B]) => s + (A + 1) * (B + 1), 0) !== t.mapa.length) throw new Error("siatka: inny układ paneli niż w grze"); const wz: number[] = [], wa: number[] = [], uv: number[] = [], ix: number[] = []; let r0 = 0;
  for (const [A, B] of panele) { const baza = uv.length / 2, a1 = A * R, b1 = B * R;
    for (let b = 0; b <= b1; b++) { const [jb, vb] = os(b / R, B); for (let a = 0; a <= a1; a++) { const [ja, va] = os(a / R, A); let u = 0, v = 0; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const s = r0 + jb[q] * (A + 1) + ja[p], c = vb[q] * va[p]; wz.push(t.mapa[s]); wa.push(c); u += t.uv[2 * s] * c; v += t.uv[2 * s + 1] * c; } uv.push(u / kafel, v / kafel); if (a < a1 && b < b1) { const q = baza + b * (a1 + 1) + a; ix.push(q, q + 1, q + a1 + 1, q + 1, q + a1 + 2, q + a1 + 1); } } } r0 += (A + 1) * (B + 1); }
  const n = uv.length / 2, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); return { geo, w: new Uint32Array(wz), k: new Float32Array(wa), n };
}
/** Położenia rysowania z węzłów; siatka leży na ziemi, nie pod nią. */
export function przepiszGladka(g: GladkaSiatka, p: Float32Array, strona: number): void {
  const A = g.geo.getAttribute("position") as THREE.BufferAttribute, a = A.array as Float32Array, { w, k } = g;
  for (let i = 0, e = 0; i < g.n; i++) { let x = 0, y = 0, z = 0; for (let q = 0; q < 16; q++, e++) { const c = k[e]; if (c === 0) continue; const j = 3 * w[e]; x += p[j] * c; y += p[j + 1] * c; z += p[j + 2] * c; } a[3 * i] = x * strona; a[3 * i + 1] = y > 0.004 ? y : 0.004; a[3 * i + 2] = z; }
  A.needsUpdate = true; g.geo.computeVertexNormals();
}
