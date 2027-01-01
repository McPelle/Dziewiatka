// 2.2.0 UBIÓR (zasada gracza 29.12: „każdy element przylega do ciała tak jak w rzeczywistości”): wspólne narzędzie ciasnych elementów stroju na kończynie
// (mankiet i rzep rękawicy, ochraniacz kolana). Promień to dokładny przekrój tego, co jest pod spodem — skóra, termo, rękaw albo getr TEJ osoby — a wagi
// kości pochodzą z trafionego trójkąta, więc odstęp nie zmienia się w ruchu. Test: scripts/ubior/tester.ts przyleganie.
import { poraP, oddechKroku, miejsce, pora } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce();
import * as THREE from "three";
import { dodajMorf } from "../mecz2/silnik/obraz/szybkieWczytanie";

const v3 = () => new THREE.Vector3();
/** Układ kończyny w pozie spoczynkowej: O początek, T wzdłuż, N „przód”, L w bok. Strona −1 to lustro x. */
export interface UkladKonczyny { O: THREE.Vector3; T: THREE.Vector3; N: THREE.Vector3; L: THREE.Vector3 }
export function uklad(O: THREE.Vector3, T: THREE.Vector3, N: THREE.Vector3): UkladKonczyny { const t = T.clone().normalize(), n = N.clone().addScaledVector(t, -N.dot(t)).normalize(); return { O, T: t, N: n, L: t.clone().cross(n) }; }
/** Liczba kątów przekroju. */
export const KATY = 48;
/** Trójkąt pod elementem: siatka, wierzchołki i położenie (wzdłuż, bok, przód) z kształtem osoby. */
export interface TrojkatKonczyny { m: THREE.SkinnedMesh; i: [number, number, number]; p: [number, number, number][] }
export function trojkatyKonczyny(M: THREE.SkinnedMesh[], u: UkladKonczyny, s: number, t0: number, t1: number, minX: number, grubosc?: (m: THREE.SkinnedMesh, i: number) => number): TrojkatKonczyny[] {
  const o: TrojkatKonczyny[] = [], p = v3(), no = v3();
  for (const m of M) { const g = m.geometry, P = g.getAttribute("position"), No = g.getAttribute("normal"), mp = g.morphAttributes.position ?? [], w = (m.morphTargetInfluences ?? []).map((x, j) => [j, x] as const).filter(([j, x]) => Math.abs(x) > 1e-3 && mp[j]), rel = g.morphTargetsRelative, moje = new Map<number, [number, number, number]>(), I = g.index ?? { count: P.count, getX: (i: number) => i };
    const D = rel && w.length ? new Float64Array(P.count * 3) : null; if (D) { for (let i = 0; i < P.count; i++) { D[i * 3] = P.getX(i); D[i * 3 + 1] = P.getY(i); D[i * 3 + 2] = P.getZ(i); } for (const [j, f] of w) dodajMorf(D, mp[j], f); }
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x * s < minX) continue; p.set(x, y, z); if (D) p.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]); else for (const [j, f] of w) { const a = mp[j]; p.x += f * (a.getX(i) - (rel ? 0 : x)); p.y += f * (a.getY(i) - (rel ? 0 : y)); p.z += f * (a.getZ(i) - (rel ? 0 : z)); }
      p.x *= s; p.sub(u.O); const t = p.dot(u.T); if (t < t0 || t > t1) continue; const gr = grubosc?.(m, i); if (gr) { no.fromBufferAttribute(No, i); no.x *= s; p.addScaledVector(no, gr); } moje.set(i, [p.dot(u.T), p.dot(u.L), p.dot(u.N)]); }
    for (let e = 0; e + 2 < I.count; e += 3) { const i: [number, number, number] = [I.getX(e), I.getX(e + 1), I.getX(e + 2)], q = i.map((x) => moje.get(x)); if (q[0] && q[1] && q[2]) o.push({ m, i, p: q as [number, number, number][] }); } }
  return o;
}
/** trojkatyKonczyny w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function trojkatyKonczynyKroki(M: THREE.SkinnedMesh[], u: UkladKonczyny, s: number, t0: number, t1: number, minX: number, grubosc?: (m: THREE.SkinnedMesh, i: number) => number): Promise<TrojkatKonczyny[]> {
  const o: TrojkatKonczyny[] = [], p = v3(), no = v3();
  if (pora()) await oddechKroku(); for (const m of M) { if (poraP(kL16_)) await oddechKroku();  const g = m.geometry, P = g.getAttribute("position"), No = g.getAttribute("normal"), mp = g.morphAttributes.position ?? [], w = (m.morphTargetInfluences ?? []).map((x, j) => [j, x] as const).filter(([j, x]) => Math.abs(x) > 1e-3 && mp[j]), rel = g.morphTargetsRelative, moje = new Map<number, [number, number, number]>(), I = g.index ?? { count: P.count, getX: (i: number) => i };
    const D = rel && w.length ? new Float64Array(P.count * 3) : null; if (poraP(kL3_)) await oddechKroku(); if (D) { for (let i = 0; i < P.count; i++) { D[i * 3] = P.getX(i); if (poraP(kL0_)) await oddechKroku(); D[i * 3 + 1] = P.getY(i); if (poraP(kL1_)) await oddechKroku(); D[i * 3 + 2] = P.getZ(i); } if (poraP(kL2_)) await oddechKroku(); for (const [j, f] of w) dodajMorf(D, mp[j], f); }
    if (poraP(kL13_)) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL12_)) await oddechKroku();  const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x * s < minX) continue; if (poraP(kL4_)) await oddechKroku(); p.set(x, y, z); if (poraP(kL5_)) await oddechKroku(); if (D) p.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]); else for (const [j, f] of w) { const a = mp[j]; p.x += f * (a.getX(i) - (rel ? 0 : x)); p.y += f * (a.getY(i) - (rel ? 0 : y)); p.z += f * (a.getZ(i) - (rel ? 0 : z)); }
      p.x *= s; if (poraP(kL6_)) await oddechKroku(); p.sub(u.O); if (poraP(kL7_)) await oddechKroku(); const t = p.dot(u.T); if (t < t0 || t > t1) continue; if (poraP(kL8_)) await oddechKroku(); const gr = grubosc?.(m, i); if (poraP(kL10_)) await oddechKroku(); if (gr) { no.fromBufferAttribute(No, i); no.x *= s; if (poraP(kL9_)) await oddechKroku(); p.addScaledVector(no, gr); } if (poraP(kL11_)) await oddechKroku(); moje.set(i, [p.dot(u.T), p.dot(u.L), p.dot(u.N)]); }
    if (poraP(kL15_)) await oddechKroku(); for (let e = 0; e + 2 < I.count; e += 3) { const i: [number, number, number] = [I.getX(e), I.getX(e + 1), I.getX(e + 2)], q = i.map((x) => moje.get(x)); if (poraP(kL14_)) await oddechKroku(); if (q[0] && q[1] && q[2]) o.push({ m, i, p: q as [number, number, number][] }); } }
  if (pora()) await oddechKroku(); return o;
}
export interface KsztaltTulei { tp0: number; dt: number; PR: number; osie: [number, number][]; R: number[][]; Wg: Map<number, number>[][] }
/** Przekroje co `dt` × KATY kątów: najdalszy trójkąt i wagi kości z tego miejsca. napiecie — o ile dzianina napina się nad wklęsłością (m), spadek — największa różnica promienia między przekrojami. */
export function ksztaltTulei(Q: TrojkatKonczyny[], o: { tp0: number; PR: number; dt: number; maxR: number; napiecie: number; bierz?: (q: TrojkatKonczyny, t: number) => boolean; spadek?: (t: number) => number | null }): KsztaltTulei | null {
  const { tp0, PR, dt } = o, osie: [number, number][] = [], R: number[][] = [], Wg: Map<number, number>[][] = []; if (Q.length < 60) return null;
  for (let r = 0; r < PR; r++) { const t = tp0 + r * dt + 1e-5, od: { a: number[]; b: number[]; q: TrojkatKonczyny; w: [number[], number[]] }[] = []; let l0 = 9, l1 = -9, n0 = 9, n1 = -9;
    for (const q of Q) { if (o.bierz && !o.bierz(q, t)) continue; const c: number[][] = [], w: number[][] = [];
      for (let e = 0; e < 3; e++) { const A = q.p[e], B = q.p[(e + 1) % 3]; if (A[0] < t === B[0] < t) continue; const f = (t - A[0]) / (B[0] - A[0]), W = [0, 0, 0]; W[e] = 1 - f; W[(e + 1) % 3] = f; c.push([A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]); w.push(W); }
      if (c.length < 2) continue; od.push({ a: c[0], b: c[1], q, w: [w[0], w[1]] }); for (const [l, n] of c) { l0 = Math.min(l0, l); l1 = Math.max(l1, l); n0 = Math.min(n0, n); n1 = Math.max(n1, n); } }
    const sr: [number, number] = od.length > 8 ? [(l0 + l1) / 2, (n0 + n1) / 2] : osie[r - 1] ?? [0, 0]; if (r) { sr[0] = osie[r - 1][0] * 0.5 + sr[0] * 0.5; sr[1] = osie[r - 1][1] * 0.5 + sr[1] * 0.5; } osie.push(sr);
    const rr: number[] = [], ww: Map<number, number>[] = [];
    for (let j = 0; j < KATY; j++) { const k = j / KATY * 2 * Math.PI, dl = Math.sin(k), dn = Math.cos(k); let naj = 0, z: Map<number, number> | null = null;
      for (const { a, b, q, w } of od) { const ax = a[0] - sr[0], ay = a[1] - sr[1], bx = b[0] - sr[0], by = b[1] - sr[1], ca = ax * dn - ay * dl, cb = bx * dn - by * dl; if (ca * cb > 0 || ca === cb) continue; const f = ca / (ca - cb), d = (ax + (bx - ax) * f) * dl + (ay + (by - ay) * f) * dn; if (d <= naj || d > o.maxR) continue; naj = d; z = new Map();
        const SI = q.m.geometry.getAttribute("skinIndex"), SW = q.m.geometry.getAttribute("skinWeight"); for (let e = 0; e < 3; e++) { const c = w[0][e] * (1 - f) + w[1][e] * f; if (c) for (let x = 0; x < 4; x++) { const y = SW.getComponent(q.i[e], x) * c; if (y) z.set(SI.getComponent(q.i[e], x), (z.get(SI.getComponent(q.i[e], x)) ?? 0) + y); } } }
      rr.push(naj); ww.push(z ?? new Map()); }
    for (let j = 0; j < KATY; j++) if (!rr[j]) for (let e = 1; e < KATY; e++) { const x = [(j + e) % KATY, (j + KATY - e) % KATY].find((y) => rr[y] > 0 && ww[y].size); if (x !== undefined) { rr[j] = rr[x]; ww[j] = ww[x]; break; } }
    if (!rr.some(Boolean)) { if (!r) return null; rr.splice(0, KATY, ...R[r - 1]); ww.splice(0, KATY, ...Wg[r - 1]); }
    let z = rr; for (let e = 0; e < 3; e++) z = z.map((x, j) => Math.max(x, Math.min(rr[j] + o.napiecie, (z[(j + KATY - 1) % KATY] + 2 * x + z[(j + 1) % KATY]) / 4))); R.push(z); Wg.push(ww); }
  if (o.spadek) for (let r = PR - 2; r >= 0; r--) { const d = o.spadek(tp0 + r * dt); if (d !== null) for (let j = 0; j < KATY; j++) R[r][j] = Math.max(R[r][j], R[r + 1][j] - d); }
  return { tp0, dt, PR, osie, R, Wg };
}
/** ksztaltTulei w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function ksztaltTuleiKroki(Q: TrojkatKonczyny[], o: { tp0: number; PR: number; dt: number; maxR: number; napiecie: number; bierz?: (q: TrojkatKonczyny, t: number) => boolean; spadek?: (t: number) => number | null }): Promise<KsztaltTulei | null> {
  const { tp0, PR, dt } = o, osie: [number, number][] = [], R: number[][] = [], Wg: Map<number, number>[][] = []; if (pora()) await oddechKroku(); if (Q.length < 60) return null;
  if (pora()) await oddechKroku(); for (let r = 0; r < PR; r++) { if (poraP(kL37_)) await oddechKroku();  const t = tp0 + r * dt + 1e-5, od: { a: number[]; b: number[]; q: TrojkatKonczyny; w: [number[], number[]] }[] = []; let l0 = 9, l1 = -9, n0 = 9, n1 = -9;
    if (poraP(kL21_)) await oddechKroku(); for (const q of Q) { if (poraP(kL20_)) await oddechKroku();  if (o.bierz && !o.bierz(q, t)) continue; const c: number[][] = [], w: number[][] = [];
      if (poraP(kL17_)) await oddechKroku(); for (let e = 0; e < 3; e++) { const A = q.p[e], B = q.p[(e + 1) % 3]; if (A[0] < t === B[0] < t) continue; const f = (t - A[0]) / (B[0] - A[0]), W = [0, 0, 0]; W[e] = 1 - f; W[(e + 1) % 3] = f; c.push([A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]); w.push(W); }
      if (c.length < 2) continue; if (poraP(kL18_)) await oddechKroku(); od.push({ a: c[0], b: c[1], q, w: [w[0], w[1]] }); if (poraP(kL19_)) await oddechKroku(); for (const [l, n] of c) { l0 = Math.min(l0, l); l1 = Math.max(l1, l); n0 = Math.min(n0, n); n1 = Math.max(n1, n); } }
    const sr: [number, number] = od.length > 8 ? [(l0 + l1) / 2, (n0 + n1) / 2] : osie[r - 1] ?? [0, 0]; if (r) { sr[0] = osie[r - 1][0] * 0.5 + sr[0] * 0.5; sr[1] = osie[r - 1][1] * 0.5 + sr[1] * 0.5; } if (poraP(kL22_)) await oddechKroku(); osie.push(sr);
    const rr: number[] = [], ww: Map<number, number>[] = [];
    if (poraP(kL28_)) await oddechKroku(); for (let j = 0; j < KATY; j++) { if (poraP(kL27_)) await oddechKroku();  const k = j / KATY * 2 * Math.PI, dl = Math.sin(k), dn = Math.cos(k); let naj = 0, z: Map<number, number> | null = null;
      if (poraP(kL24_)) await oddechKroku(); for (const { a, b, q, w } of od) { if (poraP(kL23_)) await oddechKroku();  const ax = a[0] - sr[0], ay = a[1] - sr[1], bx = b[0] - sr[0], by = b[1] - sr[1], ca = ax * dn - ay * dl, cb = bx * dn - by * dl; if (ca * cb > 0 || ca === cb) continue; const f = ca / (ca - cb), d = (ax + (bx - ax) * f) * dl + (ay + (by - ay) * f) * dn; if (d <= naj || d > o.maxR) continue; naj = d; z = new Map();
        const SI = q.m.geometry.getAttribute("skinIndex"), SW = q.m.geometry.getAttribute("skinWeight"); for (let e = 0; e < 3; e++) { const c = w[0][e] * (1 - f) + w[1][e] * f; if (c) for (let x = 0; x < 4; x++) { const y = SW.getComponent(q.i[e], x) * c; if (y) z.set(SI.getComponent(q.i[e], x), (z.get(SI.getComponent(q.i[e], x)) ?? 0) + y); } } }
      if (poraP(kL25_)) await oddechKroku(); rr.push(naj); if (poraP(kL26_)) await oddechKroku(); ww.push(z ?? new Map()); }
    if (poraP(kL30_)) await oddechKroku(); for (let j = 0; j < KATY; j++) { if (poraP(kL29_)) await oddechKroku(); if (!rr[j]) for (let e = 1; e < KATY; e++) { const x = [(j + e) % KATY, (j + KATY - e) % KATY].find((y) => rr[y] > 0 && ww[y].size); if (x !== undefined) { rr[j] = rr[x]; ww[j] = ww[x]; break; } } }
    if (poraP(kL33_)) await oddechKroku(); if (!rr.some(Boolean)) { if (!r) return null; if (poraP(kL31_)) await oddechKroku(); rr.splice(0, KATY, ...R[r - 1]); if (poraP(kL32_)) await oddechKroku(); ww.splice(0, KATY, ...Wg[r - 1]); }
    let z = rr; if (poraP(kL34_)) await oddechKroku(); for (let e = 0; e < 3; e++) z = z.map((x, j) => Math.max(x, Math.min(rr[j] + o.napiecie, (z[(j + KATY - 1) % KATY] + 2 * x + z[(j + 1) % KATY]) / 4))); if (poraP(kL35_)) await oddechKroku(); R.push(z); if (poraP(kL36_)) await oddechKroku(); Wg.push(ww); }
  if (pora()) await oddechKroku(); if (o.spadek) for (let r = PR - 2; r >= 0; r--) { const d = o.spadek(tp0 + r * dt); if (poraP(kL38_)) await oddechKroku(); if (d !== null) for (let j = 0; j < KATY; j++) R[r][j] = Math.max(R[r][j], R[r + 1][j] - d); }
  if (pora()) await oddechKroku(); return { tp0, dt, PR, osie, R, Wg };
}
/** Budowa tulei na obu kończynach w jednej siatce. */
export class Tuleja {
  pos: number[] = []; uv: number[] = []; si: number[] = []; sw: number[] = []; idx: number[] = []; private p = v3();
  constructor(private u: UkladKonczyny) {}
  /** Punkt nad powierzchnią pod elementem: t wzdłuż, kąt od przodu, luz (m), współrzędne rysunku. Zwraca numer wierzchołka. */
  punkt(K: KsztaltTulei, s: number, t: number, kat: number, luz: number, u: number, v: number): number {
    const r = Math.min(K.PR - 1.001, Math.max(0, (t - K.tp0) / K.dt)), a = Math.floor(r), f = r - a, k = ((kat / (2 * Math.PI) * KATY) % KATY + KATY) % KATY, b = Math.floor(k) % KATY, h = k - Math.floor(k), b1 = (b + 1) % KATY, C: [number, number, number][] = [[a, b, (1 - f) * (1 - h)], [a, b1, (1 - f) * h], [a + 1, b, f * (1 - h)], [a + 1, b1, f * h]];
    let pr = 0; const m = new Map<number, number>(); for (const [x, y, c] of C) { pr += K.R[x][y] * c; for (const [i, w] of K.Wg[x][y]) m.set(i, (m.get(i) ?? 0) + w * c); }
    const l = K.osie[a][0] * (1 - f) + K.osie[a + 1][0] * f + Math.sin(kat) * (pr + luz), n = K.osie[a][1] * (1 - f) + K.osie[a + 1][1] * f + Math.cos(kat) * (pr + luz), { p } = this;
    p.copy(this.u.O).addScaledVector(this.u.T, t).addScaledVector(this.u.L, l).addScaledVector(this.u.N, n); this.pos.push(p.x * s, p.y, p.z); this.uv.push(u, v);
    const Z = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), sm = Z.reduce((x, y) => x + y[1], 0) || 1; while (Z.length < 4) Z.push([0, 0]); this.si.push(...Z.map((x) => x[0])); this.sw.push(...Z.map((x) => x[1] / sm)); return this.pos.length / 3 - 1;
  }
  siatka(w: number[][], s: number): void { for (let a = 0; a + 1 < w.length; a++) for (let b = 0; b + 1 < w[a].length; b++) { const A = w[a][b], B = w[a][b + 1], C = w[a + 1][b], D = w[a + 1][b + 1]; if (s > 0) this.idx.push(A, B, C, B, D, C); else this.idx.push(A, C, B, B, C, D); } }
  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), { pos, p } = this; g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.idx); g.computeVertexNormals();
    const N = g.getAttribute("normal"), wg = new Map<string, number[]>(), q = v3(); for (let i = 0; i < pos.length / 3; i++) { const k = `${Math.round(pos[i * 3] * 2e4)}|${Math.round(pos[i * 3 + 1] * 2e4)}|${Math.round(pos[i * 3 + 2] * 2e4)}`, l = wg.get(k); if (l) l.push(i); else wg.set(k, [i]); }
    for (const l of wg.values()) if (l.length > 1) { p.set(0, 0, 0); for (const i of l) p.add(q.fromBufferAttribute(N, i)); p.normalize(); for (const i of l) N.setXYZ(i, p.x, p.y, p.z); } // szew rysunku bez załamania światła
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return g;
  }
  /** Siatka na szkielecie części `wz`, obok niej w drzewie postaci. */
  naloz(wz: THREE.SkinnedMesh, mat: THREE.Material, nazwa: string, czesc: string): THREE.SkinnedMesh {
    const m = new THREE.SkinnedMesh(this.geometria(), mat); m.name = nazwa; m.userData.czesc = czesc; m.bind(wz.skeleton, wz.bindMatrix); m.bindMode = wz.bindMode; m.position.copy(wz.position); m.quaternion.copy(wz.quaternion); m.scale.copy(wz.scale); m.frustumCulled = false; m.castShadow = wz.castShadow; m.receiveShadow = wz.receiveShadow; wz.parent!.add(m); return m;
  }
}

/** Noga: staw kolanowy modelu, wzdłuż w dół do kostki, przód = +z. */
export const UKLAD_NOGI = uklad(new THREE.Vector3(0.158, 0.558, 0.033), new THREE.Vector3(0.094, -0.945, 0.024), new THREE.Vector3(0, 0, 1));
/** Zasięg ochraniacza kolana wzdłuż nogi (m od stawu; ujemne — udo). */
export const KOLANO = { od: -0.052, do: 0.082 };
const matKolan = new Map<string, THREE.Material>(); let texKolan: [THREE.Texture, THREE.Texture] | null = null;
function materialKolana(kolor: string, lekka: boolean): THREE.Material {
  const k = `${kolor}|${lekka}`; let m = matKolan.get(k) as THREE.MeshStandardMaterial | undefined; if (m) return m;
  m = new (lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ color: kolor, side: THREE.DoubleSide }) as THREE.MeshStandardMaterial; if ("roughness" in m) { m.roughness = 0.86; m.metalness = 0; }
  if (!texKolan && typeof document !== "undefined") { const W = 1024, H = 256, c = document.createElement("canvas"), b = document.createElement("canvas"); c.width = b.width = W; c.height = b.height = H; const x = c.getContext("2d"), y = b.getContext("2d");
    if (x && y) { x.fillStyle = "#e9e9e9"; x.fillRect(0, 0, W, H); y.fillStyle = "#909090"; y.fillRect(0, 0, W, H); for (let i = 0; i < W; i += 8) { x.fillStyle = "rgba(0,0,0,.1)"; x.fillRect(i, 0, 3, H); y.fillStyle = "#6a6a6a"; y.fillRect(i, 0, 3, H); }
      for (const v of [0, H - 26]) { x.fillStyle = "#ffffff"; x.fillRect(0, v, W, 26); x.fillStyle = "rgba(0,0,0,.4)"; x.fillRect(0, v ? v - 3 : 26, W, 3); } // ściągacze na brzegach
      const px = W / 2 - 150, pw = 300; x.fillStyle = "#dcdcdc"; y.fillStyle = "#a8a8a8"; for (const q of [x, y]) { q.beginPath(); q.roundRect?.(px, 44, pw, H - 88, 40); q.fill(); } x.strokeStyle = "rgba(0,0,0,.5)"; x.lineWidth = 4; x.stroke(); y.strokeStyle = "#303030"; y.lineWidth = 7; y.stroke(); // panel pianki z przodu
      for (const v of [98, 150]) { x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(px + 14, v, pw - 28, 4); y.fillStyle = "#303030"; y.fillRect(px + 14, v - 2, pw - 28, 8); }
      const t = new THREE.CanvasTexture(c), u = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = u.anisotropy = 8; for (const q of [t, u]) q.userData = { wspolny: true }; texKolan = [t, u]; } }
  if (texKolan) { m.map = texKolan[0]; if (!lekka) { m.bumpMap = texKolan[1]; m.bumpScale = 1.4; } }
  m.userData.wspolny = true; matKolan.set(k, m); return m;
}
/** Miękki ochraniacz kolana: ciasny rękaw ze ściągaczami i poduszką z przodu, na skórze albo na górze getra. false — model bez części 4K. */
export function ochraniaczKolana3d(czesci: { skora: THREE.SkinnedMesh; udo?: THREE.SkinnedMesh; getry?: THREE.SkinnedMesh }, kolor: string, lekka: boolean): THREE.SkinnedMesh | null {
  return ochraniacz3d(UKLAD_NOGI, [czesci.skora, czesci.udo, czesci.getry].filter((m): m is THREE.SkinnedMesh => !!m?.isSkinnedMesh), KOLANO, { minX: 0.03, maxR: 0.12, pad: 0.0095, luz: 0 }, kolor, lekka, "ochraniaczKolana220");
}
/** Ręka w łokciu: oś w połowie zgięcia modelu (dwusieczna ramienia i przedramienia), „przód” = czubek łokcia. */
export const UKLAD_LOKCIA = uklad(new THREE.Vector3(0.413, 1.306, 0.021), new THREE.Vector3(1.159, -1.238, 0.704), new THREE.Vector3(0.147, -0.276, -0.726));
export const LOKIEC = { od: -0.058, do: 0.06 };
/** Miękki ochraniacz łokcia: ten sam rękaw, mniejsza poduszka na czubku łokcia; na skórze albo na termo. */
export function ochraniaczLokcia3d(M: THREE.SkinnedMesh[], kolor: string, lekka: boolean, luz: number): THREE.SkinnedMesh | null { return ochraniacz3d(UKLAD_LOKCIA, M, LOKIEC, { minX: 0.25, maxR: 0.085, pad: 0.007, luz }, kolor, lekka, "ochraniaczLokcia220"); }

function ochraniacz3d(u: UkladKonczyny, M: THREE.SkinnedMesh[], z: { od: number; do: number }, o: { minX: number; maxR: number; pad: number; luz: number }, kolor: string, lekka: boolean, nazwa: string): THREE.SkinnedMesh | null {
  const tl = new Tuleja(u), { od, do: dd } = z, ile = dd - od; if (!M[0]?.parent) return null;
  for (const s of [1, -1]) { const dt = 0.006, tp0 = od - 0.012, PR = Math.ceil((ile + 0.03) / dt), K = ksztaltTulei(trojkatyKonczyny(M, u, s, tp0 - 0.05, tp0 + PR * dt + 0.05, o.minX), { tp0, PR, dt, maxR: o.maxR, napiecie: 0.0014 }); if (!K) return null;
    const kol = Array.from({ length: KATY + 1 }, (_, j) => (j / KATY - 0.5) * 2 * Math.PI), okno = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const PF: [number, number, number][] = [[0, 0.01, 0.05], [0, 0.001, 0.1], [0, 0, 0.55], [0, 0.0012, 0.95], ...Array.from({ length: 13 }, (_, i) => [0.05 + 0.9 * i / 12, 0, 1] as [number, number, number]), [1, -0.0012, 0.95], [1, 0, 0.55], [1, -0.001, 0.1], [1, -0.01, 0.05]];
    tl.siatka(PF.map(([x, d, luz], w) => kol.map((k) => { const pad = o.pad * okno(Math.cos(k), 0.25, 0.75) * okno(x, 0.12, 0.26) * okno(x, 0.9, 0.76); return tl.punkt(K, s, od + ile * x + d, k, 0.0028 * luz + 0.0004 + o.luz + pad, 0.5 + k / (2 * Math.PI), w < 3 ? 0.002 * w : w > PF.length - 4 ? 1 - 0.002 * (PF.length - 1 - w) : x); })), s); }
  return tl.naloz(M[0], materialKolana(kolor, lekka), nazwa, "Dodatek2110");
}
