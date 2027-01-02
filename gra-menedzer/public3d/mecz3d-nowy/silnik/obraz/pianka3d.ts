// PIANA SĘDZIEGO na murawie (silnik/gra/pianka.ts mówi gdzie, ile i kiedy): niski, nierówny wałek piany — łuk przy piłce i kreska muru, która rośnie pod puszką. Potem osiada, robią się w niej dziury i znika.
// Jedna siatka na rzut wolny (ok. 1000 wierzchołków, bez obrazów), puszka w dłoni i struga tylko na czas rysowania. Puszka bez żadnych znaków. Wymiary: MODEL.
import * as THREE from "three";
import { monetaSedziego, type Moneta } from "./moneta3d";
import type { Piana } from "../gra/pianka";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

const H = (i: number): number => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, szum = (x: number, z: number): number => { const i = Math.floor(x), u = x - i, k = u * u * (3 - 2 * u); return H(i + z * 57) * (1 - k) + H(i + 1 + z * 57) * k; };
/** wałek wzdłuż punktów [x, z, s]; s < 0 — narysowane od początku, 0..1 — miejsce na kresce */
function walek(tory: [number, number, number][][], ziarno: number): THREE.BufferGeometry {
  const P: number[] = [], S: number[] = [], I: number[] = [], BOK = 7; let n = 0, dl = 0;
  for (const T of tory) { const p0 = n; T.forEach(([x, z, s], i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d; dl += d / 2; const kon = Math.min(1, Math.min(i, T.length - 1 - i) / 2 + 0.35), w = (0.043 + 0.022 * szum(dl * 9, ziarno)) * kon, h = (0.016 + 0.014 * szum(dl * 14, ziarno + 3)) * kon, m = 0.016 * (szum(dl * 2.3, ziarno + 5) - 0.5);
    for (let j = 0; j < BOK; j++) { const k = j / (BOK - 1) * 2 - 1, r = 0.75 + 0.5 * szum(dl * 31 + j * 9.7, ziarno + 7), o = k * w * (Math.abs(k) > 0.9 ? 1 : r) + m; P.push(x + nx * o, Math.abs(k) > 0.98 ? 0.002 : h * Math.sqrt(1 - k * k) * r + 0.004, z + nz * o); S.push(s, 0.15 + 0.85 * szum(dl * 22 + j * 3.1, ziarno + 11) * (1 - 0.45 * Math.abs(k))); }
    if (i) for (let j = 0; j < BOK - 1; j++) { const q = p0 + (i - 1) * BOK + j, c = q + BOK; I.push(q, c, q + 1, q + 1, c, c + 1); } n += BOK; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aPiana", new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return g;
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), GORA = new THREE.Vector3(0, 1, 0);

export class Pianka3d {
  private m: THREE.Mesh | null = null; private mat: THREE.MeshStandardMaterial | null = null; private puszka: THREE.Group | null = null; private struga: THREE.Mesh | null = null; private nr = -1; private u = { uIle: { value: 0 }, uZanik: { value: 0 } };
  constructor(private readonly scena: THREE.Object3D) {}
  private material(): THREE.MeshStandardMaterial { if (this.mat) return this.mat; const m = (this.mat = new THREE.MeshStandardMaterial({ color: 0xf6f8f8, roughness: 0.95, metalness: 0, side: THREE.DoubleSide })), u = this.u; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aPiana; varying vec2 vPiana; uniform float uZanik;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPiana = aPiana; transformed.y *= 1.0 - 0.72 * uZanik;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPiana; uniform float uIle; uniform float uZanik;").replace("void main() {", "void main() {\n  if (vPiana.x > uIle || vPiana.y < uZanik) discard;"); }; m.customProgramCacheKey = () => "piana-sedziego"; return m; }
  /** Co klatkę, po ułożeniu sędziego. `f` — odbicie układu boiska w obrazie. */
  krok(p: Piana | null, f: number, t: number, S: Postac | undefined): void {
    if (!p) { if (this.m) { this.scena.remove(this.m); this.m.geometry.dispose(); this.m = null; } this.reka(null, 1, undefined); this.nr = -1; return; }
    if (p.nr !== this.nr || !this.m) { this.nr = p.nr; if (this.m) { this.scena.remove(this.m); this.m.geometry.dispose(); } const ka = Math.atan2(p.u[1], p.u[0]), luk: [number, number, number][] = [], kr: [number, number, number][] = [], L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), nk = Math.max(8, Math.round(L / 0.035)), fala = H(p.nr + 3) * 9;
      for (let i = 0; i <= 18; i++) { const a = ka + (i / 18 - 0.5) * 2.5, r = 0.245 + 0.012 * Math.sin(i * 0.7 + fala); luk.push([(p.x + Math.cos(a) * r) * f, (p.z + Math.sin(a) * r) * f, -1]); } for (let i = 0; i <= nk; i++) { const k = i / nk, o = 0.022 * Math.sin(k * L * 2.1 + fala) + 0.009 * Math.sin(k * L * 7.3 + fala * 2); kr.push([(p.a[0] + (p.b[0] - p.a[0]) * k - p.u[0] * o) * f, (p.a[1] + (p.b[1] - p.a[1]) * k - p.u[1] * o) * f, k]); }
      this.m = new THREE.Mesh(walek([luk, kr], p.nr % 50), this.material()); this.m.name = "piana-sedziego"; this.m.receiveShadow = true; this.m.castShadow = false; this.m.frustumCulled = true; this.scena.add(this.m); }
    this.u.uIle.value = p.ile; const k = Math.max(0, Math.min(1, (t - p.od - p.znika[0]) / (p.znika[1] - p.znika[0]))); this.u.uZanik.value = k * k * (3 - 2 * k) * 1.02; this.reka(p.rysuje || t - p.od < 0 ? p : null, f, S);
  }
  /** puszka w dłoni i struga do końca kreski */
  private reka(p: Piana | null, f: number, S: Postac | undefined): void {
    const r = S?.rig; if (!p || !r) { if (this.puszka) this.puszka.visible = false; if (this.struga) this.struga.visible = false; return; }
    if (!this.puszka) { const g = (this.puszka = new THREE.Group()), jasny = new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.38, metalness: 0.35 }), ciemny = new THREE.MeshStandardMaterial({ color: 0x22313a, roughness: 0.5 }), w = new THREE.Mesh(new THREE.CylinderGeometry(0.0215, 0.0215, 0.108, 20), jasny), pas = new THREE.Mesh(new THREE.CylinderGeometry(0.0219, 0.0219, 0.046, 20), ciemny), dysza = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.022, 14), jasny); dysza.position.y = 0.064; g.add(w, pas, dysza); g.name = "puszka-piany"; this.scena.add(g); this.struga = new THREE.Mesh(new THREE.ConeGeometry(0.026, 1, 10, 1, true).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false })); this.struga.name = "struga-piany"; this.scena.add(this.struga); }
    const s = p.lewa ? "_l" : "_r", o = (n: string): THREE.Object3D | undefined => r.korzen.getObjectByName(n + s), sr = o("middle_01"), sr3 = o("middle_03"), wsk = o("index_01"), maly = o("pinky_01"), dl = r.kosci["hand" + s as "hand_r"]; if (!sr || !sr3 || !wsk || !maly || !dl) { this.puszka.visible = this.struga!.visible = false; return; }
    sr.getWorldPosition(A); dl.getWorldPosition(B); D.subVectors(A, B).normalize(); sr3.getWorldPosition(C).sub(A); C.addScaledVector(D, -C.dot(D)).normalize(); /* wnętrze dłoni */ wsk.getWorldPosition(E); maly.getWorldPosition(B); E.sub(B).normalize(); /* od małego palca do wskazującego */ A.addScaledVector(C, 0.03).addScaledVector(D, 0.012);
    B.set((p.a[0] + (p.b[0] - p.a[0]) * p.ile) * f, 0.02, (p.a[1] + (p.b[1] - p.a[1]) * p.ile) * f); C.subVectors(B, A).normalize(); E.lerp(C, 0.5).normalize(); this.puszka.visible = true; this.puszka.position.copy(A); this.puszka.quaternion.setFromUnitVectors(GORA, E); A.addScaledVector(E, 0.076); C.subVectors(B, A); const d = C.length(), st = this.struga!; st.visible = p.rysuje && d < 0.75; if (st.visible) { st.position.copy(A); st.scale.set(1, d, 1); st.quaternion.setFromUnitVectors(GORA, C.normalize().negate()); }
  }
}
const pianki = new WeakMap<THREE.Object3D, Pianka3d>();
/** Wołane przy głównym sędzim: jedna piana na scenę. */
export function pianaSedziego(scena: THREE.Object3D, od: { t: number; przyMurze?: { piana: Piana | null }; przerwy?: { moneta?: Moneta | null } }, S: Postac, f: number): void { monetaSedziego(scena, od.przerwy?.moneta ?? null, S); /* druga rzecz w dłoni sędziego głównego */ const p = od.przyMurze?.piana ?? null; let q = pianki.get(scena); if (!q) { if (!p) return; pianki.set(scena, (q = new Pianka3d(scena))); } q.krok(p, f, od.t, S); }
