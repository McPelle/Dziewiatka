// Zbieracz geometrii (niezindeksowane trójkąty, płaskie normalne, kolory wierzchołków) z atrybutami wzoru elewacji:
// aU = (u wzdłuż ściany od jej środka [m], v = wysokość od gruntu [m]), aF = (rodzaj+ziarno, moduł okien, kondygnacja, liczba okien).
import * as THREE from "three";
import type { P2 } from "./geom";

export type V3 = [number, number, number];
export type Wzor = [number, number, number, number];
export const BEZ: Wzor = [0, 1, 1, 0];
const _k = new Map<string, THREE.Color>();
export const K = (h: string): THREE.Color => { let c = _k.get(h); if (!c) { c = new THREE.Color(h); _k.set(h, c); } return c; };

export class Bryly {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; f: number[] = [];
  get pusta() { return this.p.length === 0; }
  get trojkaty() { return this.p.length / 9; }
  /** Trójkąt o zadanej normalnej (kolejność wierzchołków dopasowana do normalnej). */
  tri(a: V3, b: V3, d: V3, nrm: V3, k: THREE.Color, f: Wzor = BEZ, ua?: [number, number], ub?: [number, number], ud?: [number, number]) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2];
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    // trójkąt o zerowym polu (zbiegające się wierzchołki dachów, płotów) pomijamy; normalna zawsze jednostkowa (audyt 3D:
    // wywołania z normalną nieznormalizowaną dawały za jasne/za ciemne ściany w oświetleniu)
    const pole2 = cx * cx + cy * cy + cz * cz; if (pole2 < 1e-12) return;
    if (cx * nrm[0] + cy * nrm[1] + cz * nrm[2] < 0) { [b, d] = [d, b]; [ub, ud] = [ud, ub]; }
    const ln = Math.hypot(nrm[0], nrm[1], nrm[2]), nx = ln > 0 ? nrm[0] / ln : cx / Math.sqrt(pole2), ny = ln > 0 ? nrm[1] / ln : cy / Math.sqrt(pole2), nz = ln > 0 ? nrm[2] / ln : cz / Math.sqrt(pole2);
    this.p.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(k.r, k.g, k.b); this.f.push(f[0], f[1], f[2], f[3]); }
    const z: [number, number] = [0, 0]; const A = ua ?? z, B = ub ?? z, D = ud ?? z; this.u.push(A[0], A[1], B[0], B[1], D[0], D[1]);
  }
  quad(a: V3, b: V3, c: V3, d: V3, k: THREE.Color, f: Wzor = BEZ, nrm?: V3, uv?: [number, number][]) {
    if (!nrm) { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; const x = e1[1] * e2[2] - e1[2] * e2[1], y = e1[2] * e2[0] - e1[0] * e2[2], z = e1[0] * e2[1] - e1[1] * e2[0], l = Math.hypot(x, y, z) || 1; nrm = [x / l, y / l, z / l]; }
    this.tri(a, b, c, nrm, k, f, uv?.[0], uv?.[1], uv?.[2]); this.tri(a, c, d, nrm, k, f, uv?.[0], uv?.[2], uv?.[3]);
  }
  /** Pionowa ściana nad odcinkiem a→b (normalna na prawo od kierunku a→b, czyli na zewnątrz wielokąta o dodatnim polu). */
  sciana(a: P2, b: P2, y0: number, y1: number, k: THREE.Color, f: Wzor = BEZ, dwustronna = false) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.01 || y1 - y0 < 0.005) return;
    const nrm: V3 = [dz / l, 0, -dx / l];
    const uvs: [number, number][] = [[-l / 2, y0], [l / 2, y0], [l / 2, y1], [-l / 2, y1]];
    this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], k, f, nrm, uvs);
    if (dwustronna) this.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], k, f, [-nrm[0], 0, -nrm[2]], uvs);
  }
  /** Ściana z oknami: liczba okien wynika z długości i modułu. */
  scianaOkna(a: P2, b: P2, y0: number, y1: number, k: THREE.Color, rodzaj: number, ziarno: number, mod: number, pietro: number) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(0, Math.floor((l - 0.8) / mod));
    this.sciana(a, b, y0, y1, k, [rodzaj + (ziarno % 997) / 1000, mod, pietro, n]);
  }
  /** Poziomy wielokąt (dach płaski, płyta) — normalna w górę albo w dół. */
  plaski(p: P2[], y: number, k: THREE.Color, dol = false) {
    if (p.length < 3) return;
    let tr: number[][]; try { tr = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []); } catch { return; }
    const nrm: V3 = dol ? [0, -1, 0] : [0, 1, 0];
    for (const [i, j, m] of tr) this.tri([p[i][0], y, p[i][1]], [p[j][0], y, p[j][1]], [p[m][0], y, p[m][1]], nrm, k, BEZ, [p[i][0], p[i][1]], [p[j][0], p[j][1]], [p[m][0], p[m][1]]);
  }
  /** Prostopadłościan (środek podstawy x,y0,z; obrót wokół osi Y o kąt `rot` — oś lokalna x = (cos, −sin)). */
  box(x: number, y0: number, z: number, sx: number, sy: number, sz: number, rot: number, k: THREE.Color, f: Wzor = BEZ, bezDna = true) {
    const c = Math.cos(rot), s = Math.sin(rot), hx = sx / 2, hz = sz / 2;
    const P = (dx: number, dz: number): P2 => [x + dx * c + dz * s, z - dx * s + dz * c];
    const r = [P(-hx, -hz), P(hx, -hz), P(hx, hz), P(-hx, hz)];
    // kolejność CCW (pole > 0) → ściany na zewnątrz
    const ar = (r[1][0] - r[0][0]) * (r[2][1] - r[0][1]) - (r[2][0] - r[0][0]) * (r[1][1] - r[0][1]);
    const q = ar > 0 ? r : r.slice().reverse();
    for (let i = 0; i < 4; i++) this.sciana(q[i], q[(i + 1) % 4], y0, y0 + sy, k, f);
    this.plaski(q, y0 + sy, k); if (!bezDna) this.plaski(q, y0, k, true);
  }
  /** Graniastosłup / walec / stożek ścięty (n boków) wzdłuż osi Y. */
  walec(x: number, y0: number, z: number, r0: number, r1: number, h: number, n: number, k: THREE.Color, wierzch = true) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      const sl = (r0 - r1) / h, nl = Math.hypot(1, sl);
      this.quad([x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0], [x + Math.cos(a1) * r1, y0 + h, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y0 + h, z + Math.sin(a0) * r1], k, BEZ, [Math.cos(am) / nl, sl / nl, Math.sin(am) / nl]);
      if (wierzch && r1 > 0.001) this.tri([x, y0 + h, z], [x + Math.cos(a0) * r1, y0 + h, z + Math.sin(a0) * r1], [x + Math.cos(a1) * r1, y0 + h, z + Math.sin(a1) * r1], [0, 1, 0], k);
    }
  }
  /** Prostopadłościan wzdłuż odcinka (murek, krawężnik, szyna, belka). */
  belka(a: P2, b: P2, y0: number, h: number, gr: number, k: THREE.Color, f: Wzor = BEZ) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.01) return;
    this.box((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2, l, h, gr, -Math.atan2(dz, dx), k, f);
  }
  /** Przesunięcie (do lokalnego środka kawałka LOD). */
  geometria(dx = 0, dz = 0): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(this.p); if (dx || dz) for (let i = 0; i < pos.length; i += 3) { pos[i] -= dx; pos[i + 2] -= dz; }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("aU", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("aF", new THREE.Float32BufferAttribute(this.f, 4));
    g.computeBoundingSphere(); return g;
  }
}
