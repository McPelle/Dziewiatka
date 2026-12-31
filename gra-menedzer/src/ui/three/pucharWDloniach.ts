// 2.2.0 (LZ9): puchar w dłoniach kapitana na fecie i ceremonii pucharu — jak na ceremonii mistrzostwa (CeremoniaMistrzostwa3D): ręce uniesione (poza „trzymaSzal”), puchar między
// dłońmi modelu. Dotąd obie sceny wieszały go na tułowiu kukiełki zapasowej, więc przy prawdziwym modelu wisiał nad głową w powietrzu.
import * as THREE from "three";
import { koscRig } from "./pilkarzModel";
import { grajPoze, type Postac } from "./zawodnik3d";

const vL = new THREE.Vector3(), vP = new THREE.Vector3();
/** Metal trofeum bez mapy otoczenia sceny odbija czerń — mniej metalu, więcej własnej barwy (kopie materiałów, plik trofeum wspólny). */
export function jasnyMetal(cup: THREE.Object3D): void {
  cup.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && m.metalness > 0.5) { const k = m.clone(); k.metalness = 0.45; k.roughness = Math.max(k.roughness, 0.3); (o as THREE.Mesh).material = k; } });
}
/** Jedna klatka: poza i puchar między dłońmi (puchar musi leżeć w `scena`). false — postać zapasowa bez szkieletu (woła dawne ramiona). */
export function trzymajPuchar(p: Postac, cup: THREE.Object3D, scena: THREE.Object3D, dt: number): boolean {
  const l = koscRig(p.rig, "hand_l"), r = koscRig(p.rig, "hand_r"); if (!p.rig || !l || !r) return false;
  grajPoze(p, "trzymaSzal", dt); p.g.updateMatrixWorld(true); l.getWorldPosition(vL); r.getWorldPosition(vP);
  if (cup.parent !== scena) { scena.add(cup); // pierwszy raz w dłoniach: wysokość ~65 cm (MODEL — na stole i nad kukiełką trofeum było powiększone)
    const h = new THREE.Box3().setFromObject(cup).getSize(new THREE.Vector3()).y; if (h > 0.65) cup.scale.multiplyScalar(0.65 / h);
    jasnyMetal(cup); }
  cup.position.copy(vL).add(vP).multiplyScalar(0.5); cup.position.y += 0.03; cup.rotation.y = p.g.rotation.y; return true;
}
