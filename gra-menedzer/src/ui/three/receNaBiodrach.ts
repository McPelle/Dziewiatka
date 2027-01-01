// 2.2.0 UBIÓR: ręce na biodrach — nadgarstek przy boku koszulki TEJ osoby (szerokość z siatki i budowy), dłoń płasko na biodrze, palce do przodu.
// Dotąd kierunki ramion były stałe i przy szerszym tułowiu cała dłoń znikała w brzuchu. Kąty: MODEL (dłoń na grzebieniu biodrowym, łokieć w bok i lekko w tył).
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
export interface CelBioder { ramie: THREE.Vector3; przed: THREE.Vector3; dlon: THREE.Vector3 }
const _i = new THREE.Matrix4(), _w = new THREE.Vector3();
const UBRANIE = new Set(["Koszulka", "Spodenki", "Spodnie", "Odziez"]);
type Szer = [number, number, number, number];
interface Biodra { m: THREE.SkinnedMesh[]; g: THREE.BufferGeometry[]; w: boolean[]; /** przy nadgarstku, przy kostkach palców, przy kciuku lewym i prawym */ x: Szer }
/** Pół szerokości ubrania tam, gdzie leży dłoń (m, układ postaci): przy nadgarstku, przy palcach i przy kciuku (osobno z każdej strony — w kontrapoście tułów nie stoi nad środkiem miednicy). Zmierzone raz na siatce w staniu — z budową osoby, skalą kości i kurtką, jeśli ją ma. Dotąd liczone z siatki bez skali kości: dłoń wisiała 3–6 cm od biodra. */
function polBioder(r: Rig, m: THREE.Vector3, sk: number): Szer {
  const ud = r.korzen.userData as { biodra?: Biodra }; let b = ud.biodra;
  if (!b) { const l: THREE.SkinnedMesh[] = []; r.korzen.traverse((o) => { const q = o as THREE.SkinnedMesh; if (q.isSkinnedMesh && !q.userData.lod && (UBRANIE.has(q.userData.czesc) || q.name === "odziez-garnitur")) l.push(q); /* 2.4.0: poły marynarki i płaszcza */ }); b = ud.biodra = { m: l, g: [], w: [], x: [0, 0, 0, 0] }; }
  if (b.x[0] && b.m.every((q, i) => q.geometry === b!.g[i] && q.visible === b!.w[i])) return b.x; const x: Szer = [0, 0, 0, 0], v = new THREE.Vector3(), calosc = b.m.some((q) => q.visible);
  for (const q of b.m) { if (calosc && !q.visible) continue; const P = q.geometry.getAttribute("position"); for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0.88 || y > 1.24 || Math.abs(P.getX(i)) > 0.27) continue; q.getVertexPosition(i, v); v.applyMatrix4(q.matrixWorld).applyMatrix4(_i); const dy = (v.y - m.y) / sk, dz = (v.z - m.z) / sk, a = Math.abs(v.x - m.x); if (dy > 0.03 && dy < 0.11 && dz > -0.095 && dz < -0.02) x[0] = Math.max(x[0], a); if (dy > -0.02 && dy < 0.075 && dz > -0.02 && dz < 0.075) x[1] = Math.max(x[1], a); if (dy > 0.09 && dy < 0.2 && dz > 0.03 && dz < 0.11) { const k = v.x > m.x ? 2 : 3; x[k] = Math.max(x[k], a); } } }
  b.g = b.m.map((q) => q.geometry); b.w = b.m.map((q) => q.visible); return (b.x = [x[0] || 0.18 * sk, x[1] || x[0] || 0.18 * sk, x[2], x[3]]);
}
/** Kierunki kości (układ postaci) dla strony st; null — brak kości. */
export function celBioder(r: Rig, st: "l" | "r"): CelBioder | null {
  const k = r.kosci, A = k["upperarm_" + st], B = k["lowerarm_" + st], C = k["hand_" + st], M = k.pelvis; if (!A || !B || !C || !M || !r.g) return null;
  _i.copy(r.g.matrixWorld).invert(); const p = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_i), a = p(A), b = p(B), c = p(C), m = p(M), zn = st === "l" ? 1 : -1;
  const sk = _w.setFromMatrixScale(r.korzen.matrixWorld).x / Math.max(1e-6, new THREE.Vector3().setFromMatrixScale(r.g.matrixWorld).x);
  const [xn, xp] = polBioder(r, m, sk), wn = Math.max(xn, xp - 0.03 * sk) + 0.050 * sk, cel = new THREE.Vector3(m.x + zn * wn, m.y + 0.075 * sk, m.z - 0.06 * sk), l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = cel.sub(a), dl = Math.min(d.length(), (l1 + l2) * 0.995); d.normalize();
  const cos = Math.min(1, Math.max(-1, (l1 * l1 + dl * dl - l2 * l2) / (2 * l1 * dl))), bok = new THREE.Vector3(zn, 0, -0.35); bok.addScaledVector(d, -bok.dot(d)).normalize();
  const ramie = d.clone().multiplyScalar(cos).addScaledVector(bok, Math.sqrt(1 - cos * cos)), przed = d.multiplyScalar(dl).addScaledVector(ramie, -l1).normalize();
  return { ramie, przed, dlon: new THREE.Vector3(zn * Math.max(-0.35, Math.min(0.3, (xp + 0.048 * sk - wn) / (0.1 * sk))), -0.42, 0.9).normalize() }; // palce wzdłuż boku tej osoby
}
/** Kciuk leży na boku koszulki, nie w brzuchu: przy szerszym tułowiu jego czubek wchodził w materiał na 2–4,5 cm. Obrót w nasadzie kciuka na zewnątrz o tyle, ile trzeba tej osobie. */
export function kciukNaBoku(r: Rig, st: "l" | "r"): void {
  const M = r.kosci.pelvis, nast = (b: THREE.Object3D | undefined, n: string) => b?.children.find((x) => x.name.includes(n)), k1 = nast(r.kosci["hand_" + st], "thumb_01"), k2 = nast(k1, "thumb_02"), k3 = nast(k2, "thumb_03"); if (!M || !k1 || !k2 || !k3 || !r.g) return;
  k1.updateWorldMatrix(true, true); _i.copy(r.g.matrixWorld).invert(); const p = (b: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(_i), m = p(M), a = p(k1), c = p(k3), zn = st === "l" ? 1 : -1;
  const sk = _w.setFromMatrixScale(r.korzen.matrixWorld).x / Math.max(1e-6, new THREE.Vector3().setFromMatrixScale(r.g.matrixWorld).x), pol = polBioder(r, m, sk)[st === "l" ? 2 : 3]; if (!pol) return;
  const t = c.clone().addScaledVector(c.clone().sub(p(k2)), 0.85).sub(a), L = t.length(); t.normalize(); const s = Math.min(0.85, (pol + 0.009 * sk - (a.x - m.x) * zn) / L); if (!(s > t.x * zn)) return;
  const n = t.clone(); n.x = 0; n.normalize().multiplyScalar(Math.sqrt(1 - s * s)); n.x = zn * s; const os = t.clone().cross(n), kat = Math.atan2(os.length(), t.dot(n)); if (kat < 1e-3) return; obrocSwiat(k1, os.normalize().transformDirection(r.g.matrixWorld), kat);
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
