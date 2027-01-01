// RĘCE NA GŁOWIE (zmarnowana okazja, stracony gol, przegrany mecz). W klipie ze studia jedno przedramię idzie w bok i dłoń zostaje w powietrzu obok głowy: z kamery TV wyglądało to jak przeciąganie się, z bliska źle.
// Klip dalej prowadzi tułów i moment podniesienia rąk, a tutaj, już po ustawieniu głowy, obie dłonie trafiają na czubek głowy tej osoby: nadgarstki nad uszami, palce do środka, łokcie szeroko. Także gdy patrzy w dół.
import * as THREE from "three";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { dwieKosci, obroc } from "./kosci";

const zapisane = new WeakSet<Rig>(), czubki = new WeakMap<Rig, THREE.Vector3>(), palce = new WeakMap<Rig, Record<"l" | "r", [THREE.Object3D, THREE.Object3D, THREE.Object3D] | null>>();
const H = new THREE.Vector3(), G = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3(), A = new THREE.Vector3(), D = new THREE.Vector3(), f0 = new THREE.Vector3(), n0 = new THREE.Vector3(), a0 = new THREE.Vector3(), f1 = new THREE.Vector3(), n1 = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), JED = new THREE.Quaternion(), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4();
/** Kierunek czubka głowy w układzie jej kości (z pozy, w której model był przypięty do szkieletu). */
function doCzubka(r: Rig): THREE.Vector3 {
  let v = czubki.get(r); if (v) return v; v = new THREE.Vector3(0, 1, 0); const h = r.kosci.head; let sk: THREE.Skeleton | null = null; r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!sk && m.isSkinnedMesh && h && m.skeleton.bones.includes(h as THREE.Bone)) sk = m.skeleton; });
  const s = sk as THREE.Skeleton | null; if (s) v.applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(s.boneInverses[s.bones.indexOf(h as THREE.Bone)])))); czubki.set(r, v.normalize()); return v;
}
function koncePalcow(r: Rig) { let p = palce.get(r); if (!p) { const q = (n: "l" | "r") => { const L = ["middle_01_", "index_01_", "pinky_01_"].map((k) => r.korzen.getObjectByName(k + n)); return L.every(Boolean) ? (L as [THREE.Object3D, THREE.Object3D, THREE.Object3D]) : null; }; palce.set(r, (p = { l: q("l"), r: q("r") })); } return p; }
/** Palce i wewnętrzna strona dłoni (świat). */
function dlon(h: THREE.Object3D, P: [THREE.Object3D, THREE.Object3D, THREE.Object3D], b: number): void { h.getWorldPosition(A); P[0].getWorldPosition(x); P[1].getWorldPosition(y); P[2].getWorldPosition(a0); f0.subVectors(x, A).normalize(); a0.subVectors(y, a0); a0.addScaledVector(f0, -a0.dot(f0)).normalize(); n0.crossVectors(f0, a0).multiplyScalar(b); }

function uloz(r: Rig): void {
  const g = /^lawkaZaGlowe/.test(r.gornaKlip ?? "") ? Math.min(1, r.wGora ?? 0) : 0, k = r.kosci, h = k.head; if (g < 0.03 || !r.g || !h) return; const w = g * g * (3 - 2 * g); r.g.updateMatrixWorld(true); const e = r.g.matrixWorld.elements, sk = Math.hypot(e[4], e[5], e[6]) || 1, P = koncePalcow(r);
  h.getWorldPosition(H); G.copy(doCzubka(r)).applyQuaternion(h.getWorldQuaternion(Q)); B.set(e[0], e[1], e[2]).normalize(); B.addScaledVector(G, -B.dot(G)).normalize(); F.crossVectors(B, G); // góra, lewo i przód głowy
  for (const n of ["l", "r"] as const) {
    const b = n === "l" ? 1 : -1, ra = k["upperarm_" + n], pr = k["lowerarm_" + n], dl = k["hand_" + n]; if (!ra || !pr || !dl) continue;
    T.copy(H).addScaledVector(G, 0.165 * sk).addScaledVector(B, 0.122 * b * sk).addScaledVector(F, -0.012 * sk); V.copy(B).multiplyScalar(b).addScaledVector(G, 0.05).addScaledVector(F, 0.3); dwieKosci(ra, pr, dl, T, V, w);
    const p = P[n]; if (!p) continue; dlon(dl, p, b); f1.copy(H).addScaledVector(G, 0.222 * sk).addScaledVector(B, -0.02 * b * sk).sub(A).normalize(); n1.copy(H).addScaledVector(G, 0.1 * sk).sub(V.copy(A).addScaledVector(f1, 0.08 * sk)); n1.addScaledVector(f1, -n1.dot(f1)).normalize();
    /* obrót dłoni dzieli się między przedramię i nadgarstek, żeby skóra się nie skręcała */ pr.getWorldPosition(E); D.subVectors(A, E).normalize(); x.copy(n0).addScaledVector(D, -n0.dot(D)).normalize(); y.copy(n1).addScaledVector(D, -n1.dot(D)).normalize(); const kat = Math.atan2(D.dot(V.crossVectors(x, y)), x.dot(y)); obroc(pr, Q.setFromAxisAngle(D, kat * 0.55 * w));
    dlon(dl, p, b); M0.makeBasis(f0, n0, V.crossVectors(f0, n0)); M1.makeBasis(f1, n1, V.crossVectors(f1, n1)); Q.setFromRotationMatrix(M1).multiply(Q1.setFromRotationMatrix(M0).invert()); obroc(dl, Q1.copy(JED).slerp(Q, w));
  }
}
/** Wołać, gdy zaczyna się gest; sam kończy się razem z nim. */
export function receNaGlowie(r: Rig): void { if (zapisane.has(r)) return; zapisane.add(r); const prev = r.poMikserze; r.poMikserze = (q) => { prev?.(q); uloz(q); }; }
