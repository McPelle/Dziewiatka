// 2.2.0: LUŹNE UBRANIE osób spoza boiska — spodnie, bluza i peleryna odsunięte od ciała modelu zawodnika (te same wierzchołki, wagi kości i morfy, inne tylko
// położenie w spoczynku) z fałdami. Dotąd wszyscy cywile mieli spodnie obcisłe jak legginsy. Kształt wspólny dla wszystkich osób — liczony raz.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";

type Rodzaj = "spodnie" | "bluza" | "peleryna";
const pamiec = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
const g01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** odsunięcie w metrach w punkcie spoczynku (stopy y = 0, bark ok. 1,5) */
function luz(r: Rodzaj, cz: string, x: number, y: number, z: number): number {
  const f = Math.sin(y * 58 + x * 21 + z * 13) * Math.sin(y * 23 - z * 31 + x * 9);
  if (r === "spodnie") { const doDolu = 1 - g01(0.1, 0.5, y); const pas = 1 - g01(0.86, 0.97, y); return pas * (0.006 + 0.008 * g01(0.95, 0.75, y) + 0.014 * doDolu + (0.0035 + 0.005 * doDolu + 0.004 * Math.exp(-(((y - 0.5) / 0.06) ** 2))) * f); } // przy pasie bez zmian (pod koszulką); nogawka prosta: niżej luźniejsza, fałdy przy kolanie i nad butem
  const p = r === "peleryna" ? 1 : 0; if (cz === "Przedramie") return 0.012 + 0.012 * p + (0.004 + 0.004 * p) * f;
  const rek = g01(0.17, 0.22, Math.abs(x)), szyja = g01(1.6, 1.5, y); return (0.009 + 0.013 * p + (0.007 + 0.016 * p) * g01(1.35, 1.02, y) * (1 - rek) + (0.026 + 0.03 * p) * Math.exp(-(((y - 1.18) / 0.12) ** 2)) * (1 - rek)) * szyja + (0.0035 + 0.005 * p) * f * szyja;
}
function poszerz(g: THREE.BufferGeometry, r: Rodzaj, cz: string): THREE.BufferGeometry {
  let m = pamiec.get(g); if (!m) pamiec.set(g, (m = new Map())); const k = `${r}|${cz}`; let w = m.get(k); if (w) return w;
  w = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) w.setAttribute(n, a); w.setIndex(g.index); w.morphAttributes = { ...g.morphAttributes }; w.morphTargetsRelative = g.morphTargetsRelative; w.userData = { ...g.userData }; w.boundingSphere = g.boundingSphere; w.boundingBox = g.boundingBox;
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), q = new Float32Array(P.count * 3), wsp = new Map<string, number[]>(), kl = (i: number) => `${Math.round(P.getX(i) * 4000)},${Math.round(P.getY(i) * 4000)},${Math.round(P.getZ(i) * 4000)}`;
  for (let i = 0; i < P.count; i++) { const c = kl(i), n = wsp.get(c); if (n) { n[0] += N.getX(i); n[1] += N.getY(i); n[2] += N.getZ(i); } else wsp.set(c, [N.getX(i), N.getY(i), N.getZ(i)]); } // szew: te same punkty, różne normalne — wspólny kierunek, bez szpar
  for (let i = 0; i < P.count; i++) { const n = wsp.get(kl(i))!, l = Math.hypot(n[0], n[1], n[2]) || 1, x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = luz(r, cz, x, y, z); q[i * 3] = x + (n[0] / l) * d; q[i * 3 + 1] = y + (n[1] / l) * d * 0.3; q[i * 3 + 2] = z + (n[2] / l) * d; }
  w.setAttribute("position", new THREE.BufferAttribute(q, 3)); m.set(k, w); return w;
}
/** Zakłada luźny krój na część postaci (plan bliski; plany 1–2 mają własną scaloną siatkę). */
export function luzneCzesci(p: Postac, r: Rodzaj): void {
  p.rig?.korzen.traverse((o) => { const m = o as THREE.Mesh, c = m.userData.czesc as string | undefined; if (!m.isMesh || !c || m.userData.lod) return;
    if (r === "spodnie" ? c === "Spodnie" : c === "Koszulka" || c === "Przedramie") m.geometry = poszerz(m.geometry, r, c); });
}
