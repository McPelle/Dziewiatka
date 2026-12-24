// Scalanie statycznych siatek poddrzewa w jedną siatkę na materiał (słaby szczebel: mniej wywołań rysowania przy tym samym
// wyglądzie). Tylko zwykłe Mesh (bez szkieletu, instancji, morfów), z jednym materiałem i tym samym zestawem atrybutów.
// Geometrie przeliczone do układu korzenia poddrzewa (korzeń zamrożony — macierze raz). Wynik: liczba siatek przed → po.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function scalStatyczne(korzen: THREE.Object3D): [number, number] {
  korzen.updateMatrixWorld(true);
  const odwr = new THREE.Matrix4().copy(korzen.matrixWorld).invert();
  const grupy = new Map<string, { mat: THREE.Material; siatki: THREE.Mesh[] }>();
  korzen.traverse((x) => {
    const m = x as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || !m.visible) return;
    if (m.morphTargetInfluences?.length || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender || m.userData.niescalaj) return;
    const g = m.geometry; if (g.groups.length > 1) return;
    const klucz = `${m.material.uuid}|${Object.keys(g.attributes).sort().join(",")}|${g.index ? 1 : 0}|${m.castShadow ? 1 : 0}${m.receiveShadow ? 1 : 0}|${m.renderOrder}`;
    let gr = grupy.get(klucz); if (!gr) grupy.set(klucz, (gr = { mat: m.material, siatki: [] })); gr.siatki.push(m);
  });
  let przed = 0, po = 0;
  for (const { mat, siatki } of grupy.values()) {
    przed += siatki.length; if (siatki.length < 2) { po += siatki.length; continue; }
    const geos = siatki.map((m) => { m.updateWorldMatrix(true, false); return m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(odwr, m.matrixWorld)); });
    const scal = mergeGeometries(geos, false); geos.forEach((g) => g.dispose());
    if (!scal) { po += siatki.length; continue; }
    const nowa = new THREE.Mesh(scal, mat); nowa.name = "scalone"; nowa.castShadow = siatki[0].castShadow; nowa.receiveShadow = siatki[0].receiveShadow; nowa.renderOrder = siatki[0].renderOrder;
    nowa.matrixAutoUpdate = false; korzen.add(nowa); nowa.updateMatrix(); nowa.updateMatrixWorld(true);
    for (const m of siatki) m.removeFromParent(); // geometrie bez dispose — mogą być współdzielone z innymi siatkami
    po += 1;
  }
  return [przed, po];
}
