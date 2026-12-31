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
  wieczor: [[0.05, 0x7a7a9c], [0.16, 0x646c9c], [0.45, 0x3c5290], [1, 0x1d3064]],
  noc: [[0.08, 0x152443], [0.35, 0x0a1530], [1, 0x01030a]],
};

/** Zmierzch: ciepły pas nieba tylko od strony słońca, reszta chłodna (układ barw ze zdjęć stadionu we Wrocławiu o zachodzie; wartości MODEL). */
const NIEBO_OD_SLONCA: [number, number][] = [[0.015, 0xffb45a], [0.07, 0xf58a4c], [0.17, 0xc0788a], [0.42, 0x5a62a0], [1, 0x1d3064]];
const MGLA_ZMIERZCHU = { od: 0xb07f78, reszta: 0x747ca2 };

export function powietrzePodgladu(scena: THREE.Scene, sw: SwiatlaSceny, pora: PoraPodgladu): void {
  const stara = scena.getObjectByName("niebo-podgladu") as THREE.Mesh | undefined;
  if (stara) { stara.removeFromParent(); stara.geometry.dispose(); (stara.material as THREE.Material).dispose(); }
  const mgla = scena.fog instanceof THREE.Fog ? scena.fog : null; if (!mgla) return;
  if (scena.background instanceof THREE.Texture) scena.background.dispose(); scena.background = null; // kopuła zakrywa całe tło — bez drugiego pełnoekranowego rysowania
  const bl0 = mgla.near, dal0 = mgla.far, st: [number, THREE.Color][] = [[0, mgla.color.clone()], ...NIEBO[pora].map(([h, k]) => [h, new THREE.Color(k)] as [number, THREE.Color])];
  const wiecz = pora === "wieczor", SL = new THREE.Vector2(112, -88).normalize(); // azymut słońca
  if (wiecz) { mgla.color.set(MGLA_ZMIERZCHU.reszta); st[0][1].copy(mgla.color); }
  const barwa = (s: [number, THREE.Color][], h: number, w: THREE.Color) => { let k = 0; while (k < s.length - 2 && h > s[k + 1][0]) k++; return w.copy(s[k][1]).lerp(s[k + 1][1], Math.min(1, Math.max(0, (h - s[k][0]) / (s[k + 1][0] - s[k][0])))); };
  const stS: [number, THREE.Color][] = [[0, new THREE.Color(MGLA_ZMIERZCHU.od)], ...NIEBO_OD_SLONCA.map(([h, k]) => [h, new THREE.Color(k)] as [number, THREE.Color])], c2 = new THREE.Color();
  const g = new THREE.SphereGeometry(100, wiecz ? 48 : 24, wiecz ? 96 : 48), p = g.attributes.position, kol = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) / 100; barwa(st, h, c);
    if (wiecz) { const X = p.getX(i), Z = p.getZ(i), d = Math.max(0, (X * SL.x + Z * SL.y) / Math.max(1e-3, Math.hypot(X, Z))); c.lerp(barwa(stS, h, c2), Math.pow(d, 2.2)); }
    c.toArray(kol, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(kol, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthTest: false, depthWrite: false, name: "nieboPodgladu" }));
  m.name = "niebo-podgladu"; m.renderOrder = -100; m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.onBeforeRender = (_r, _s, kam) => { // kopuła idzie z kamerą; im wyżej kamera, tym dalej zaczyna się mgła
    const v = kam.matrixWorld.elements; m.matrixWorld.makeTranslation(v[12], v[13], v[14]);
    const y = Math.max(0, v[13] - 8); mgla.near = bl0 + y * 2.6; mgla.far = dal0 + y * 3.2;
    if (wiecz) { const X = -v[8], Z = -v[10]; mgla.color.set(MGLA_ZMIERZCHU.reszta).lerp(c2.set(MGLA_ZMIERZCHU.od), Math.pow(Math.max(0, (X * SL.x + Z * SL.y) / Math.max(1e-3, Math.hypot(X, Z))), 2.2)); } // mgła w barwie horyzontu, na który patrzy kamera
  };
  scena.add(m);
  if (pora === "dzien") { sw.slonce.position.set(92, 95, 93); sw.slonce.intensity *= 3.7 / 2.4; sw.slonce.shadow.intensity = 0.85; sw.hemi.intensity *= 1.25 / 0.9; sw.hemi.color.set(0xd3e2f7); sw.hemi.groundColor.set(0x6d7a50); }
  else {
    if (wiecz) { // słońce tuż nad horyzontem: słabe, ciepłe, tylko z jednej strony; resztę oświetla chłodne niebo
      sw.slonce.position.set(112, 24, -88); sw.slonce.color.set(0xff9a58); sw.slonce.intensity = 1.7; sw.slonce.shadow.intensity = 0.9;
      sw.hemi.color.set(0x8296cc); sw.hemi.groundColor.set(0x57545a); sw.hemi.intensity = 2.5; if (sw.kontra) sw.kontra.intensity = 0.25;
    }
    else { sw.slonce.intensity = 0.75; for (const s of sw.spoty) s.intensity *= 1.5; } // noc: jasne boisko pod lampami, ciemne okolice
    const f = 1 / EKSPOZYCJA_PODGLADU; sw.slonce.intensity *= f; sw.hemi.intensity *= f; if (sw.kontra) sw.kontra.intensity *= f; for (const s of sw.spoty) s.intensity *= f; }
}
