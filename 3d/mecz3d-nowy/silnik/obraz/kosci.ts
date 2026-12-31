// Obracanie kości w układzie sceny: celowanie kością w kierunek, obrót o zadaną zmianę, staw dwóch kości (biodro–kolano–kostka, bark–łokieć–nadgarstek).
// Nie zakłada osi kości w modelu — liczy z położeń stawów, więc działa na każdym rigu gry.
import * as THREE from "three";

const u = new THREE.Vector3(), w = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
/** Obraca kość tak, żeby jej dziecko leżało w kierunku `kier` (świat). */
export function celuj(k: THREE.Object3D, dz: THREE.Object3D, kier: THREE.Vector3) { k.getWorldPosition(u); dz.getWorldPosition(w); w.sub(u); if (w.lengthSq() < 1e-8 || !k.parent) return; w.normalize(); qa.setFromUnitVectors(w, kier); k.parent.getWorldQuaternion(qb); k.getWorldQuaternion(qc); k.quaternion.copy(qb.invert().multiply(qa).multiply(qc)); k.updateMatrixWorld(true); }
/** Dokłada kości obrót `d` podany w układzie świata. */
export function obroc(k: THREE.Object3D | undefined, d: THREE.Quaternion) { if (!k?.parent) return; k.parent.getWorldQuaternion(qb); k.getWorldQuaternion(qc); k.quaternion.copy(qb.invert().multiply(d).multiply(qc)); k.updateMatrixWorld(true); }

const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
/** Baza ciała (lewo, góra, przód) z kierunku góry i przybliżonego lewa. */
const baza = (M: THREE.Matrix4, lewo: THREE.Vector3, gora: THREE.Vector3) => { y.copy(gora).normalize(); x.copy(lewo).addScaledVector(y, -lewo.dot(y)).normalize(); z.crossVectors(x, y); return M.makeBasis(x, y, z); };
/** Obrót (świat), który przenosi ciało o osiach (lewo, góra) na osie (lewo2, góra2). */
export function obrotCiala(out: THREE.Quaternion, lewo: THREE.Vector3, gora: THREE.Vector3, lewo2: THREE.Vector3, gora2: THREE.Vector3) { baza(M1, lewo, gora); baza(M2, lewo2, gora2); return out.setFromRotationMatrix(M2.multiply(M1.transpose())); }

const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), N = new THREE.Vector3();
/** Staw dwóch kości: koniec w punkcie `cel` (z wagą `waga` od położenia `skad`, domyślnie obecnego), zgięcie w stronę `biegun`. */
export function dwieKosci(k1: THREE.Object3D | undefined, k2: THREE.Object3D | undefined, k3: THREE.Object3D | undefined, cel: THREE.Vector3, biegun: THREE.Vector3, waga: number, skad?: THREE.Vector3) {
  if (!k1 || !k2 || !k3 || waga < 0.01) return; k1.getWorldPosition(H); k2.getWorldPosition(K); k3.getWorldPosition(A); const a = K.distanceTo(H), b = A.distanceTo(K); T.copy(skad ?? A).lerp(cel, waga);
  P.subVectors(K, H); D.subVectors(T, H); const dl = Math.min((a + b) * 0.995, Math.max(Math.abs(a - b) + 1e-3, D.length())); D.normalize(); P.normalize().lerp(N.copy(biegun).normalize(), waga); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 1e-6) return; P.normalize();
  const c = (a * a + dl * dl - b * b) / (2 * a * dl), si = Math.sqrt(Math.max(0, 1 - c * c)); N.copy(D).multiplyScalar(c).addScaledVector(P, si).normalize(); T.copy(H).addScaledVector(D, dl); const cx = T.x, cy = T.y, cz = T.z; celuj(k1, k2, N); k2.getWorldPosition(K); N.set(cx, cy, cz).sub(K).normalize(); celuj(k2, k3, N);
}
