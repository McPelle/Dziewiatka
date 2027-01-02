// MATERIAŁ W DŁONI: narzutka, którą zmiennik oddaje schodzącemu (Przepisy Gry w Futsal, art. 3), i ręcznik bramkarza w deszczu. Kawałek tkaniny 8 × 10 punktów liczony na żywo (Verlet: ciężar, rozpęd dłoni, naciąg nitek), więc kołysze się w biegu i opada
// po zatrzymaniu, za każdym razem inaczej. Nie wchodzi w nogi (walec wokół ciała). Koszt: kilkadziesiąt punktów na sztukę, bez obrazów. Wymiary: MODEL (narzutka 46 × 60 cm, ręcznik 40 × 55 cm).
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

const W = 8, H = 10, N = W * H, V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
class Szmatka {
  readonly m: THREE.Mesh; private p = new Float32Array(N * 3); private q = new Float32Array(N * 3); private nowa = true; private dx: number; private dy: number; id = "";
  constructor(scena: THREE.Object3D, readonly szer = 0.46, readonly wys = 0.6) {
    const g = new THREE.PlaneGeometry(szer, wys, W - 1, H - 1); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#f4e51c", roughness: 0.92, side: THREE.DoubleSide })); this.m.name = "szmatka"; this.m.frustumCulled = false; this.m.castShadow = true; this.m.visible = false; scena.add(this.m); this.dx = szer / (W - 1); this.dy = wys / (H - 1);
  }
  ukryj(): void { this.m.visible = false; this.nowa = true; this.id = ""; }
  /** `a`, `b` — końce zaciśniętej dłoni; `os` — ciało (x, z) i promień, w które materiał nie wchodzi; `y0` — podłoże */
  krok(a: THREE.Vector3, b: THREE.Vector3, os: readonly [number, number, number], dt: number): void {
    const p = this.p, q = this.q; if (this.nowa) { /* zwisa prosto, u góry zebrany w garść */ for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 3, u = i / (W - 1), s = 0.14 + 0.5 * Math.min(1, j / 4), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, r = (u - 0.5) * this.szer * s; p[k] = j ? mx + ux * r + 0.012 * Math.sin(i * 2.4) * uz : x; p[k + 1] = (a.y + b.y) / 2 - j * this.dy; p[k + 2] = j ? mz + uz * r - 0.012 * Math.sin(i * 2.4) * ux : z; } q.set(p); this.nowa = false; }
    const ile = Math.max(1, Math.min(4, Math.round(dt / 0.0125))), h = Math.min(0.0125, dt / ile); for (let n = 0; n < ile; n++) {
      for (let k = W * 3; k < N * 3; k += 3) { const vx = (p[k] - q[k]) * 0.982, vy = (p[k + 1] - q[k + 1]) * 0.982, vz = (p[k + 2] - q[k + 2]) * 0.982; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; p[k] += vx; p[k + 1] += vy - 9.81 * h * h; p[k + 2] += vz; }
      for (let i = 0; i < W; i++) { const u = (i / (W - 1)) * 0.86 + 0.07, k = i * 3, f = 0.01 * Math.sin(i * 2.9); p[k] = a.x + (b.x - a.x) * u + f; p[k + 1] = a.y + (b.y - a.y) * u; p[k + 2] = a.z + (b.z - a.z) * u - f; q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; }
      for (let s = 0; s < 4; s++) { const nit = (x: number, y: number, L: number, sz: number): void => { const X = x * 3, Y = y * 3, ex = p[Y] - p[X], ey = p[Y + 1] - p[X + 1], ez = p[Y + 2] - p[X + 2], l = Math.hypot(ex, ey, ez) || 1e-5, r = ((l - L) / l) * sz, wx = x < W ? 0 : y < W ? 1 : 0.5, wy = y < W ? 0 : x < W ? 1 : 0.5; p[X] += ex * r * wx; p[X + 1] += ey * r * wx; p[X + 2] += ez * r * wx; p[Y] -= ex * r * wy; p[Y + 1] -= ey * r * wy; p[Y + 2] -= ez * r * wy; };
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (j + 1 < H) nit(k, k + W, this.dy, 1); if (i + 1 < W && j) nit(k, k + 1, this.dx * Math.min(1, 0.3 + j * 0.14), 0.45); } }
      for (let k = W * 3; k < N * 3; k += 3) { const x = p[k] - os[0], z = p[k + 2] - os[1], r = Math.hypot(x, z); if (r < os[2] && r > 1e-4) { p[k] = os[0] + (x / r) * os[2]; p[k + 2] = os[1] + (z / r) * os[2]; } if (p[k + 1] < 0.012) p[k + 1] = 0.012; } }
    const P = this.m.geometry.attributes.position as THREE.BufferAttribute; (P.array as Float32Array).set(p); P.needsUpdate = true; this.m.geometry.computeVertexNormals(); this.m.visible = true;
  }
}
export interface WDloni { id: string; kolor: string; reka: "l" | "r" }
export class Szmatki {
  private L: Szmatka[] = []; constructor(private readonly scena: THREE.Object3D) {}
  /** Co klatkę po ułożeniu ciał. */
  klatka(kto: readonly WDloni[], postac: (id: string) => Postac | undefined, dt: number): void {
    if (!kto.length && !this.L.length) return; for (const s of this.L) if (s.id && !kto.some((q) => q.id === s.id)) s.ukryj();
    for (const q of kto.slice(0, 6)) { const p = postac(q.id), r = p?.rig, n = q.reka === "l" ? "_l" : "_r"; let s = this.L.find((x) => x.id === q.id); const wsk = r?.korzen.getObjectByName("index_01" + n), maly = r?.korzen.getObjectByName("pinky_01" + n), sr = r?.korzen.getObjectByName("middle_03" + n), sr1 = r?.korzen.getObjectByName("middle_01" + n); if (!p || !p.g.visible || !wsk || !maly || !sr || !sr1) { s?.ukryj(); continue; } if (!s) { s = this.L.find((x) => !x.id); if (!s) this.L.push((s = new Szmatka(this.scena))); s.id = q.id; (s.m.material as THREE.MeshStandardMaterial).color.set(q.kolor); }
      wsk.getWorldPosition(A); maly.getWorldPosition(B); sr.getWorldPosition(D); sr1.getWorldPosition(V); D.sub(V).multiplyScalar(0.55); A.add(D); B.add(D); s.krok(A, B, [p.g.position.x, p.g.position.z, 0.15 * (p.g.scale.x || 1)], Math.min(0.05, Math.max(0.001, dt))); }
  }
}
