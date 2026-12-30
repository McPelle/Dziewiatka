// 2.2.0 UBIÓR: ręce na biodrach — nadgarstek przy boku koszulki TEJ osoby (szerokość z siatki i budowy), dłoń płasko na biodrze, palce do przodu.
// Dotąd kierunki ramion były stałe i przy szerszym tułowiu cała dłoń znikała w brzuchu. Kąty: MODEL (dłoń na grzebieniu biodrowym, łokieć w bok i lekko w tył).
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
export interface CelBioder { ramie: THREE.Vector3; przed: THREE.Vector3; dlon: THREE.Vector3 }
const _i = new THREE.Matrix4(), _w = new THREE.Vector3();
/** Pół szerokości koszulki i spodenek na wysokości biodra (m, spoczynek) razem z budową osoby (morfy). */
function polBioder(r: Rig): number {
  const ud = r.korzen.userData as { polBioder?: number }; if (ud.polBioder) return ud.polBioder; let x = 0;
  r.korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.lod || !["Koszulka", "Spodenki"].includes(m.userData.czesc)) return; const g = (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? m.geometry, P = g.getAttribute("position"), M = g.morphAttributes.position, W = m.morphTargetInfluences;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0.93 || y > 1.09 || Math.abs(P.getX(i)) > 0.32) continue; let v = P.getX(i); if (M && W) for (let k = 0; k < M.length; k++) if (W[k]) v += M[k].getX(i) * W[k]; x = Math.max(x, Math.abs(v)); } });
  return (ud.polBioder = x || 0.19);
}
/** Kierunki kości (układ postaci) dla strony st; null — brak kości. */
export function celBioder(r: Rig, st: "l" | "r"): CelBioder | null {
  const k = r.kosci, A = k["upperarm_" + st], B = k["lowerarm_" + st], C = k["hand_" + st], M = k.pelvis; if (!A || !B || !C || !M || !r.g) return null;
  _i.copy(r.g.matrixWorld).invert(); const p = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_i), a = p(A), b = p(B), c = p(C), m = p(M), zn = st === "l" ? 1 : -1;
  const sk = _w.setFromMatrixScale(r.korzen.matrixWorld).x / Math.max(1e-6, new THREE.Vector3().setFromMatrixScale(r.g.matrixWorld).x);
  const cel = new THREE.Vector3(m.x + zn * (polBioder(r) + 0.045) * sk, m.y + 0.075 * sk, m.z - 0.06 * sk), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = cel.sub(a), dl = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
  const cos = Math.min(1, Math.max(-1, (l1 * l1 + dl * dl - l2 * l2) / (2 * l1 * dl))), bok = new THREE.Vector3(zn, 0, -0.35); bok.addScaledVector(d, -bok.dot(d)).normalize();
  const ramie = d.clone().multiplyScalar(cos).addScaledVector(bok, Math.sqrt(1 - cos * cos)), przed = d.multiplyScalar(dl).addScaledVector(ramie, -l1).normalize();
  return { ramie, przed, // szerszy pas — palce mniej do środka
    dlon: new THREE.Vector3(zn * (0.06 + Math.min(0.14, Math.max(0, polBioder(r) - 0.205) * 5)), -0.42, 0.9).normalize() };
}
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _u = new THREE.Vector3(), _v = new THREE.Vector3();
export const obrocSwiat = (b: THREE.Object3D, os: THREE.Vector3, kat: number) => { if (!b.parent) return; b.parent.getWorldQuaternion(_q1); b.getWorldQuaternion(_q2); b.quaternion.copy(_q1.invert().multiply(_q3.setFromAxisAngle(os, kat)).multiply(_q2)); b.updateMatrixWorld(true); };
/** Obrót dłoni wokół osi palców: palec wskazujący u góry, wnętrze do biodra. Połowę skrętu bierze przedramię (jak w ręce), żeby nadgarstek się nie skręcał. */
export function plaskoNaBiodrze(przed: THREE.Object3D | undefined, dl: THREE.Object3D | undefined, dlon: THREE.Vector3, celuj: () => void, gora?: THREE.Vector3): void {
  if (!przed || !dl) return; const pal = (n: string) => dl.children.find((x) => x.name.includes(n + "_01")), w = pal("index"), m = pal("pinky"); if (!w || !m) return;
  const kat = () => { _u.setFromMatrixPosition(w.matrixWorld).sub(_v.setFromMatrixPosition(m.matrixWorld)); _u.addScaledVector(dlon, -_u.dot(dlon)).normalize(); if (gora) _v.copy(gora); else _v.set(0, 1, 0); _v.addScaledVector(dlon, -dlon.dot(_v)).normalize(); return Math.atan2(new THREE.Vector3().crossVectors(_u, _v).dot(dlon), _u.dot(_v)); };
  const os = new THREE.Vector3().setFromMatrixPosition(dl.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(przed.matrixWorld)).normalize();
  obrocSwiat(przed, os, kat() * 0.5 * Math.sign(os.dot(dlon) || 1)); celuj(); obrocSwiat(dl, dlon, kat());
}
