// BIDONY I RĘCZNIKI: stoją za bramkami i są w dłoniach pijących (przerwa na picie, minuta dla drużyny, bramkarz, piasek w oczach na plaży). Bidon leży w zamkniętej dłoni, a przy piciu celuje szyjką w usta albo w oczy.
// Jedna siatka na wszystkie bidony i jedna na ręczniki, bez obrazów i bez żadnych znaków. Wymiary: MODEL (bidon sportowy 0,75 l: 7,3 × 24 cm).
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import { Los } from "../ruch/skladacz";
import { BZ, HX } from "../gra/model";

const ILE = 32, V = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), G = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), J = new THREE.Vector3(1, 1, 1), POD = new THREE.Vector3(0, -50, 0), P = new THREE.Vector3(), D = new THREE.Vector3();
/** korpus z przewężeniem na palce, ramię, szyjka i zatyczka; środek chwytu w (0, 0, 0) */
function bidon(): THREE.BufferGeometry {
  const k: [number, number][] = [[0, -0.11], [0.033, -0.11], [0.0365, -0.105], [0.0365, -0.045], [0.033, -0.03], [0.0325, 0.01], [0.0355, 0.03], [0.0365, 0.05], [0.034, 0.068], [0.023, 0.08], [0.0225, 0.09], [0.0165, 0.094], [0.011, 0.1], [0.0095, 0.118], [0.0065, 0.126], [0, 0.127]], g = new THREE.LatheGeometry(k.map(([x, y]) => new THREE.Vector2(x, y)), 20), n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i), z = y > 0.079 ? [0.12, 0.14, 0.17] : [0.86, 0.9, 0.94]; c.set(z, i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g;
}
/** złożony ręcznik rzucony na trawę: nierówny prostokąt z fałdami */
function recznik(los: Los): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(0.52, 0.3, 18, 11).rotateX(-Math.PI / 2), p = g.attributes.position, a = los.od(0, 6), b = los.od(0, 6); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x + 0.02 * Math.sin(z * 17 + a), 0.014 + 0.02 * Math.max(0, Math.sin(x * 15 + a)) + 0.014 * Math.max(0, Math.sin(z * 23 + x * 6 + b)), z + 0.016 * Math.sin(x * 13 + b)); } g.computeVertexNormals(); return g; }

export type Trzyma = "trzyma" | "pije" | "oczy" | "glowa";
export class Bidony3d {
  private b: THREE.InstancedMesh; private r: THREE.Mesh[] = []; private woda: THREE.Mesh; private stojace: [number, number, number, 0 | 1][] = [];
  constructor(private readonly scena: THREE.Object3D, bezRecznikow = false) {
    this.b = new THREE.InstancedMesh(bidon(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, clearcoat: 0.25 }), ILE); this.b.name = "bidony"; this.b.frustumCulled = false; this.b.castShadow = true; scena.add(this.b); const los = new Los("bidony"), mr = new THREE.MeshStandardMaterial({ color: "#eef1f3", roughness: 1, side: THREE.DoubleSide });
    for (const k of [1, -1] as const) { const x = k * (HX + 0.55), z = k * (BZ + 0.55), n = 2 + Math.floor(los.n() * 2); for (let i = 0; i < n; i++) this.stojace.push([x + los.kolo(0, 0.07) + i * 0.09 * (los.szansa(0.5) ? 1 : -1), z + k * i * 0.1, los.szansa(0.22) && i ? 1 : 0, k > 0 ? 0 : 1]); if (!bezRecznikow) { const m = new THREE.Mesh(recznik(los), mr); m.name = "recznik"; m.position.set(x + k * 0.08, 0.002, z + k * 0.5); m.rotation.y = los.od(0, 6.28); m.receiveShadow = true; scena.add(m); this.r.push(m); } }
    this.woda = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.006, 1, 7, 1, true).translate(0, -0.5, 0), new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })); this.woda.name = "woda"; this.woda.visible = false; scena.add(this.woda);
  }
  /** Co klatkę po ułożeniu ciał. `kto` — osoby z bidonem i co z nim robią; `zabrany` — pierwszy bidon spod tej bramki jest w czyjejś dłoni. */
  klatka(kto: Iterable<[string, Trzyma]>, postac: (id: string) => Postac | undefined, zabrany: readonly [boolean, boolean]): void {
    let i = 0; const byl = [false, false]; for (const [x, z, lezy, k] of this.stojace) { if (zabrany[k] && !byl[k]) { byl[k] = true; continue; } if (lezy) Q.setFromAxisAngle(V.set(1, 0, 0.3).normalize(), Math.PI / 2); else Q.identity(); this.b.setMatrixAt(i++, M.compose(V.set(x, lezy ? 0.037 : 0.11, z), Q, J)); } this.woda.visible = false;
    for (const [id, co] of kto) { const p = postac(id), r = p?.rig; if (!p || !r || i >= ILE) continue; const h = r.kosci.hand_r, o = (n: string): THREE.Object3D | undefined => r.korzen.getObjectByName(n), sr = o("middle_01_r"), sr3 = o("middle_03_r"), wsk = o("index_01_r"), maly = o("pinky_01_r"), gl = r.kosci.head; if (!h || !sr || !sr3 || !wsk || !maly) continue;
      sr.getWorldPosition(V); h.getWorldPosition(W); D.subVectors(V, W).normalize(); sr3.getWorldPosition(P).sub(V); P.addScaledVector(D, -P.dot(D)).normalize(); wsk.getWorldPosition(O); maly.getWorldPosition(W); O.sub(W).normalize(); V.addScaledVector(P, 0.036).addScaledVector(D, 0.008);
      if (co !== "trzyma" && gl) { /* szyjka do ust albo nad oczy */ gl.getWorldPosition(W); const sk = p.g.scale.y || 1; P.set(Math.sin(p.g.rotation.y), 0, Math.cos(p.g.rotation.y)); W.addScaledVector(P, (co === "glowa" ? 0.02 : 0.115) * sk); W.y += (co === "pije" ? 0.035 : co === "glowa" ? 0.17 : 0.13) * sk; W.sub(V); const d = W.length(); if (d < (co === "glowa" ? 0.46 : 0.34)) { O.lerp(W.normalize(), 0.86).normalize(); if (co !== "pije") { const w = this.woda; w.visible = true; w.position.copy(V).addScaledVector(O, 0.125); w.scale.set(1, Math.max(0.03, d - 0.13), 1); w.quaternion.setFromUnitVectors(G, P.copy(O).negate()); } } }
      this.b.setMatrixAt(i++, M.compose(V, Q.setFromUnitVectors(G, O), J)); }
    while (i < ILE) this.b.setMatrixAt(i++, M.compose(POD, Q.identity(), J)); this.b.instanceMatrix.needsUpdate = true;
  }
}
