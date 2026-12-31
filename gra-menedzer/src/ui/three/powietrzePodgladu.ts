// Niebo, mgła i światło podglądu stadionu (Stadion3DWidok): kopuła, której horyzont ma barwę mgły (bez pasa odciętego pod niebem),
// mgła słabnąca z wysokością kamery (z góry stadion bez zamglenia) i dzienne światło jak w meczu (mecz3d/swiatloMeczu: słońce, ekspozycja).
import * as THREE from "three";
import type { SwiatlaSceny } from "./stadion3d";

export type PoraPodgladu = "dzien" | "wieczor" | "noc";
/** ekspozycja jak w meczu w dzień (OBRAZ.dzien); wieczór i noc mają światła przeliczone, żeby zostały bez zmian */
export const EKSPOZYCJA_PODGLADU = 1.37;
/** barwy od horyzontu do zenitu: [sinus wysokości nad horyzontem, barwa]; horyzont — barwa mgły */
const NIEBO: Record<PoraPodgladu, [number, number][]> = {
  dzien: [[0.06, 0xb5d6f1], [0.25, 0x7fb4ea], [0.6, 0x4f93dd], [1, 0x3f86d6]],
  wieczor: [[0.05, 0xf08a5a], [0.2, 0xb0708a], [0.5, 0x5a4d95], [1, 0x22346e]],
  noc: [[0.08, 0x152443], [0.35, 0x0a1530], [1, 0x01030a]],
};

export function powietrzePodgladu(scena: THREE.Scene, sw: SwiatlaSceny, pora: PoraPodgladu): void {
  const stara = scena.getObjectByName("niebo-podgladu") as THREE.Mesh | undefined;
  if (stara) { stara.removeFromParent(); stara.geometry.dispose(); (stara.material as THREE.Material).dispose(); }
  const mgla = scena.fog instanceof THREE.Fog ? scena.fog : null; if (!mgla) return;
  if (scena.background instanceof THREE.Texture) scena.background.dispose(); scena.background = null; // kopuła zakrywa całe tło — bez drugiego pełnoekranowego rysowania
  const bl0 = mgla.near, dal0 = mgla.far, st: [number, THREE.Color][] = [[0, mgla.color.clone()], ...NIEBO[pora].map(([h, k]) => [h, new THREE.Color(k)] as [number, THREE.Color])];
  const g = new THREE.SphereGeometry(100, 24, 48), p = g.attributes.position, kol = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 100; let k = 0; while (k < st.length - 2 && h > st[k + 1][0]) k++;
    c.copy(st[k][1]).lerp(st[k + 1][1], Math.min(1, Math.max(0, (h - st[k][0]) / (st[k + 1][0] - st[k][0])))).toArray(kol, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false, name: "nieboPodgladu" }));
  m.name = "niebo-podgladu"; m.renderOrder = -100; m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.onBeforeRender = (_r, _s, kam) => { // kopuła idzie z kamerą; im wyżej kamera, tym dalej zaczyna się mgła
    const v = kam.matrixWorld.elements; m.matrixWorld.makeTranslation(v[12], v[13], v[14]);
    const y = Math.max(0, v[13] - 8); mgla.near = bl0 + y * 2.6; mgla.far = dal0 + y * 3.2;
  };
  scena.add(m);
  if (pora === "dzien") { sw.slonce.position.set(92, 95, 93); sw.slonce.intensity *= 3.7 / 2.4; sw.slonce.shadow.intensity = 0.85; sw.hemi.intensity *= 1.25 / 0.9; sw.hemi.color.set(0xd3e2f7); sw.hemi.groundColor.set(0x6d7a50); }
  else { const f = 1 / EKSPOZYCJA_PODGLADU; sw.slonce.intensity *= f; sw.hemi.intensity *= f; if (sw.kontra) sw.kontra.intensity *= f; for (const s of sw.spoty) s.intensity *= f; }
}
