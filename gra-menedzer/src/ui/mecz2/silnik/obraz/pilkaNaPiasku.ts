// PIŁKA NA PIASKU: fizyka liczy płaskie podłoże, a narysowany piasek ma dołki po stopach i kopczyki (±kilka cm), więc piłka raz wisiała, raz grzęzła, a jej
// cień styku ginął pod piaskiem. Tu obraz kładzie kulę na wierzchu nierówności (najwyższy punkt styku pod nią) i unosi cień razem z nią. Wynik gry bez zmian.
import * as THREE from "three";

type Teren = (x: number, z: number) => number;
/** punkty pod piłką (w promieniach): środek i dwa pierścienie */
const PROBKI: [number, number, number][] = [[0, 0, 0], ...[0.45, 0.8].flatMap((r) => Array.from({ length: 6 }, (_, i): [number, number, number] => [Math.cos(i * 1.0472 + r) * r, Math.sin(i * 1.0472 + r) * r, r]))];
/** MODEL: jak głęboko piłka siada w luźnym piasku [m] i czas wygładzania na nierównościach [s] */
const SIADA = 0.007, TAU = 0.035;

/** Wysokość w punkcie z trójkątów płaskiej siatki (PlaneGeometry położona na ziemi); poza siatką — wzór. */
function zSiatki(g: THREE.PlaneGeometry, wzor: Teren): Teren | null {
  const p = g.parameters, a = g.getAttribute("position"); if (!p?.widthSegments || !a) return null; const { width: W, height: H, widthSegments: nx, heightSegments: ny } = p, h = (i: number, j: number) => a.getZ(i + j * (nx + 1));
  return (x, z) => { const u = ((x + W / 2) / W) * nx, v = ((z + H / 2) / H) * ny, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx || j >= ny) return wzor(x, z); const s = u - i, t = v - j, hb = h(i, j + 1), hd = h(i + 1, j);
    if (s + t < 1) { const ha = h(i, j); return ha + s * (hd - ha) + t * (hb - ha); } const hc = h(i + 1, j + 1); return hc + (1 - s) * (hb - hc) + (1 - t) * (hd - hc); };
}

export class PilkaNaPiasku {
  private h = 0; private x = 1e9; private z = 1e9;
  /** `teren` — wzór wysokości piasku areny; gdy jest siatka „piasekBoiska”, liczy się to, co widać (siatka ma oczko 15 cm i wygładza dołki). */
  constructor(private teren: Teren | undefined, obiekt?: THREE.Object3D) { const s = teren && (obiekt?.getObjectByName("piasekBoiska") as THREE.Mesh | undefined); if (s) this.teren = zSiatki(s.geometry as THREE.PlaneGeometry, teren!) ?? teren; }
  /** `p` — środek piłki nad płaskim podłożem, `R` — promień narysowany; przesuwa piłkę i jej cień. */
  krok(p: THREE.Vector3, R: number, cien: THREE.Mesh, dt: number): void {
    const T = this.teren; if (!T) return; let m = -1, w = -1; for (const [a, b, r] of PROBKI) { const h = T(p.x + a * R, p.z + b * R); m = Math.max(m, h - R * (1 - Math.sqrt(1 - r * r))); w = Math.max(w, h); }
    const skok = Math.hypot(p.x - this.x, p.z - this.z) > 1.5; this.x = p.x; this.z = p.z; this.h = skok ? m - SIADA : this.h + (m - SIADA - this.h) * (1 - Math.exp(-Math.max(0, dt) / TAU));
    const nad = Math.max(0, p.y - R), blisko = 1 - Math.min(1, Math.max(0, (nad - 0.03) / 0.4)); p.y += this.h * blisko;
    cien.position.y = w + 0.012; const M = cien.material as THREE.MeshBasicMaterial; M.opacity = Math.min(0.85, M.opacity * 1.2);
  }
}
