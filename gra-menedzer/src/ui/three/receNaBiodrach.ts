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
/** Kieszenie ubrań z szafy (odziez4k: rysowane na mapach, bez własnej siatki) — środek otworu w spoczynku (m): ukośna kieszeń kurtki, bok „kangurka” bluzy; puchówka jak kurtka. */
const KIESZEN_4K: Record<string, [number, number]> = { kurtka: [0.118, 1.045], puchowka: [0.118, 1.05], bluza: [0.108, 1.07] }, punkty4k = new WeakMap<THREE.BufferGeometry, [number, number]>();
function punktyKieszeni(r: Rig): { m: THREE.SkinnedMesh; kz: [number, number] } | null {
  const ud = r.korzen.userData as { kieszenie?: THREE.SkinnedMesh; kieszen4k?: string; koszula4k?: THREE.SkinnedMesh }, b = ud.kieszenie, k0 = b?.geometry.userData.kiesz as [number, number] | undefined; if (b && k0) return { m: b, kz: k0 }; // kurtka ułożona na ławce (odziezSiedzaca) nie ma już punktów kieszeni
  const p0 = ud.kieszen4k ? KIESZEN_4K[ud.kieszen4k] : undefined; if (!p0) return null;
  if (!ud.koszula4k) r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Koszulka" && !m.userData.lod) ud.koszula4k ??= m; }); const m = ud.koszula4k; if (!m) return null;
  let kz = punkty4k.get(m.geometry); if (!kz) { const P = m.geometry.getAttribute("position"), N = m.geometry.getAttribute("normal"), naj = [9, 9]; kz = [0, 0]; for (let i = 0; i < P.count; i++) { if (N.getZ(i) < 0.2) continue; const s = P.getX(i) < 0 ? 0 : 1, d = Math.hypot(Math.abs(P.getX(i)) - p0[0], P.getY(i) - p0[1]); if (d < naj[s]) { naj[s] = d; kz[s] = i; } } punkty4k.set(m.geometry, kz); }
  return { m, kz };
}
/** 2.3.0 (KS3): czy osoba ma na sobie kurtkę albo bluzę z kieszeniami (odziez3d.zapiszKieszenie, szafa odziez4k). */
export const maKieszenie = (r: Rig): boolean => !!punktyKieszeni(r);
const _kP = new THREE.Vector3();
/** Dłoń w ukośnej kieszeni kurtki: nadgarstek z mankietem przy rozcięciu, palce w głąb, w dół i ku środkowi, łokieć w bok i w tył. Punkt kieszeni z tkaniny TEJ osoby w tej klatce.
 *  WZÓR: zdjęcie dłoni w kieszeni bluzy (versus.uk.com, XII 2026) — widać mankiet, dłoń cała schowana. MODEL: odsunięcia i kąty. */
export function celKieszeni(r: Rig, st: "l" | "r"): CelBioder | null {
  const pk = punktyKieszeni(r), k = r.kosci, A = k["upperarm_" + st], B = k["lowerarm_" + st], C = k["hand_" + st]; if (!pk || !A || !B || !C || !r.g) return null;
  _i.copy(r.g.matrixWorld).invert(); const p = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_i), a = p(A), b = p(B), c = p(C), zn = st === "l" ? 1 : -1, sk = _w.setFromMatrixScale(r.korzen.matrixWorld).x / Math.max(1e-6, new THREE.Vector3().setFromMatrixScale(r.g.matrixWorld).x);
  const { m, kz } = pk; m.getVertexPosition(kz[st === "r" ? 0 : 1], _kP).applyMatrix4(m.matrixWorld).applyMatrix4(_i);
  const cel = _kP.clone().add(new THREE.Vector3(zn * 0.013, 0.012, -0.015).multiplyScalar(sk)), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = cel.sub(a), dl = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
  const cos = Math.min(1, Math.max(-1, (l1 * l1 + dl * dl - l2 * l2) / (2 * l1 * dl))), bok = new THREE.Vector3(zn, 0, -0.8); bok.addScaledVector(d, -bok.dot(d)).normalize();
  const ramie = d.clone().multiplyScalar(cos).addScaledVector(bok, Math.sqrt(1 - cos * cos)), przed = d.multiplyScalar(dl).addScaledVector(ramie, -l1).normalize();
  return { ramie, przed, dlon: new THREE.Vector3(-zn * 0.62, -0.45, -0.65).normalize() };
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
