// 2.1.19 (sesja 3) — wydajność: scalanie statycznej geometrii hali / areny w jedną siatkę na materiał (setki rur, podestów, kratownic,
// opraw → kilkadziesiąt wywołań rysowania; słabe iPhone'y / Androidy). Pomija instancje, siatki z animacją (onBeforeRender), odbicia,
// shadery, przezroczyste i nazwane elementy, które ktoś odczytuje po nazwie.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const podpis = (g: THREE.BufferGeometry) => Object.keys(g.attributes).sort().join(",") + (g.index ? "|i" : "|n");
export function scalStatyczne(korzen: THREE.Object3D): { przed: number; po: number } {
  korzen.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(korzen.matrixWorld).invert();
  const grupy = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; siatki: THREE.Mesh[]; cien: boolean; odb: boolean }>(); let przed = 0;
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.name) return;
    if (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return; const mat = m.material as THREE.Material; if (Array.isArray(mat) || (mat as THREE.ShaderMaterial).isShaderMaterial || (mat.transparent && !(m.position.y < 0.05 && /^(Plane|Ring|Circle)Geometry$/.test(m.geometry.type) && Math.abs(m.rotation.x + Math.PI / 2) < 1e-3))) return;
    przed++; const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); const k = `${mat.uuid}|${podpis(g)}|${m.castShadow}`;
    let e = grupy.get(k); if (!e) grupy.set(k, (e = { mat, geos: [], siatki: [], cien: m.castShadow, odb: m.receiveShadow })); e.geos.push(g); e.siatki.push(m); });
  let po = 0;
  for (const e of grupy.values()) { if (e.siatki.length < 2) { po++; continue; } const sc = mergeGeometries(e.geos, false); if (!sc) { po += e.siatki.length; continue; }
    for (const s of e.siatki) s.parent?.remove(s); const nowa = new THREE.Mesh(sc, e.mat); nowa.castShadow = e.cien; nowa.receiveShadow = e.odb; korzen.add(nowa); po++; }
  return { przed, po };
}
