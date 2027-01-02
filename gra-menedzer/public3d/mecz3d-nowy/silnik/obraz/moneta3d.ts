// MONETA SĘDZIEGO: leży na dłoni, kręci się w locie i ląduje na grzbiecie drugiej dłoni. Jedna mała siatka, tylko na czas losowania; bez napisów i godeł. Średnica 27 mm (MODEL).
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

export interface Moneta { /** w locie: miejsce w układzie obrazu; brak — leży na dłoni */ p?: [number, number, number]; /** obrót w locie [rad] */ obr: number; reka: "l" | "r" }
const sceny = new WeakMap<THREE.Object3D, THREE.Mesh>(), A = new THREE.Vector3(), B = new THREE.Vector3();
/** Co klatkę po ułożeniu ciał. `m` — null, gdy nikt nie losuje. */
export function monetaSedziego(scena: THREE.Object3D, m: Moneta | null, S: Postac | undefined): void {
  let q = sceny.get(scena); const r = S?.rig; if (!m || !r) { if (q) q.visible = false; return; }
  if (!q) { q = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.0022, 28), new THREE.MeshStandardMaterial({ color: "#c9b27a", roughness: 0.34, metalness: 0.85 })); q.name = "moneta"; q.castShadow = true; scena.add(q); sceny.set(scena, q); }
  q.visible = true; if (m.p) { q.position.set(...m.p); q.rotation.set(m.obr, 0.5, 0.2); return; }
  const h = r.kosci[`hand_${m.reka}` as "hand_r"], s = r.korzen.getObjectByName(`middle_01_${m.reka}`); if (!h || !s) { q.visible = false; return; } h.getWorldPosition(A); s.getWorldPosition(B); q.position.copy(A).lerp(B, 0.75); q.position.y += 0.022; q.rotation.set(0, 0.5, 0);
}
