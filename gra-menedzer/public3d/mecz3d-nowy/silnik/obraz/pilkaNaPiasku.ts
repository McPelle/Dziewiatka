// PIŁKA NA PIASKU: fizyka liczy płaskie podłoże, a narysowany piasek ma dołki po stopach i kopczyki (±kilka cm), więc piłka raz wisiała, raz grzęzła, a jej
// cień styku ginął pod piaskiem. Tu obraz kładzie kulę na wierzchu nierówności (najwyższy punkt styku pod nią) i unosi cień razem z nią. Wynik gry bez zmian.
import * as THREE from "three";

type Teren = (x: number, z: number) => number;
/** punkty pod piłką (w promieniach): środek i dwa pierścienie */
const PROBKI: [number, number, number][] = [[0, 0, 0], ...[0.45, 0.8].flatMap((r) => Array.from({ length: 6 }, (_, i): [number, number, number] => [Math.cos(i * 1.0472 + r) * r, Math.sin(i * 1.0472 + r) * r, r]))];
/** MODEL: jak głęboko piłka siada w luźnym piasku [m] i czas wygładzania na nierównościach [s] */
const SIADA = 0.007, TAU = 0.035;

export class PilkaNaPiasku {
  private h = 0; private x = 1e9; private z = 1e9;
  constructor(private teren: Teren | undefined) {}
  /** `p` — środek piłki nad płaskim podłożem, `R` — promień narysowany; przesuwa piłkę i jej cień. */
  krok(p: THREE.Vector3, R: number, cien: THREE.Mesh, dt: number): void {
    const T = this.teren; if (!T) return; let m = -1, w = -1; for (const [a, b, r] of PROBKI) { const h = T(p.x + a * R, p.z + b * R); m = Math.max(m, h - R * (1 - Math.sqrt(1 - r * r))); w = Math.max(w, h); }
    const skok = Math.hypot(p.x - this.x, p.z - this.z) > 1.5; this.x = p.x; this.z = p.z; this.h = skok ? m - SIADA : this.h + (m - SIADA - this.h) * (1 - Math.exp(-Math.max(0, dt) / TAU));
    const nad = Math.max(0, p.y - R), blisko = 1 - Math.min(1, Math.max(0, (nad - 0.03) / 0.4)); p.y += this.h * blisko;
    cien.position.y = w + 0.012; cien.scale.multiplyScalar(0.66); const M = cien.material as THREE.MeshBasicMaterial; M.opacity = Math.min(0.85, M.opacity * 1.2);
  }
}
