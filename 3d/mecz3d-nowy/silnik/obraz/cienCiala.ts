// Cień styku z podłożem: plamy pod stopami i pod każdą częścią ciała leżącego (tułów, uda, łydki, ramiona, głowa) — trawa, parkiet, piasek.
// Dotąd leżący miał jedną okrągłą plamę liczoną w trakcie rysowania, więc do karty trafiała dopiero w następnej klatce: przy ruchu zostawała z tyłu
// i zawodnik wyglądał, jakby unosił się nad podłogą. Teraz liczone przed rysowaniem i w kształcie ciała.
import * as THREE from "three";

/** Odcinki ciała: od kości do kości, szerokość śladu [m] i grubość (oś kości → skóra) [m]. */
const ODCINKI: readonly [string, string, number, number][] = [["pelvis", "spine_03", 0.4, 0.11], ["spine_03", "neck_01", 0.42, 0.11], ["neck_01", "head", 0.24, 0.09], ["thigh_l", "calf_l", 0.2, 0.08], ["thigh_r", "calf_r", 0.2, 0.08], ["calf_l", "foot_l", 0.15, 0.055], ["calf_r", "foot_r", 0.15, 0.055], ["upperarm_l", "lowerarm_l", 0.14, 0.05], ["upperarm_r", "lowerarm_r", 0.14, 0.05], ["lowerarm_l", "hand_l", 0.12, 0.035], ["lowerarm_r", "hand_r", 0.12, 0.035]];
const kosci = new WeakMap<THREE.Skeleton, Record<string, THREE.Object3D>>(), A = new THREE.Vector3(), B = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), OSY = new THREE.Vector3(0, 1, 0);
const mapa = (s: THREE.Skeleton) => { let k = kosci.get(s); if (!k) { k = {}; for (const b of s.bones) k[b.name] = b; kosci.set(s, k); } return k; };
const elipsa = (im: THREE.InstancedMesh, n: number, a: THREE.Vector3, b: THREE.Vector3, szer: number, zapas: number) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); Q.setFromAxisAngle(OSY, Math.atan2(dx, dz)); S.set(szer, 1, d + zapas); M.compose(A.set((a.x + b.x) / 2, 0.012, (a.z + b.z) / 2), Q, S); im.setMatrixAt(n, M); };

/** Plamy osoby, której miednica jest nisko (leży, klęczy, siedzi, ślizga się). Zwraca nową liczbę plam; `stopy` — odcinki dla shadera trawy. */
export function plamyLezacego(im: THREE.InstancedMesh, n: number, szk: THREE.Skeleton, sk: number, maks: number, stopy?: { ax: number; az: number; bx: number; bz: number; h: number; d: number }[], kamera?: THREE.Vector3): number {
  const k = mapa(szk); for (const [od, doK, szer, gr] of ODCINKI) {
    const a = k[od], b = k[doK]; if (!a || !b || n >= maks) continue; a.getWorldPosition(A); b.getWorldPosition(B); const h = Math.max(0, Math.min(A.y, B.y) - gr * sk), kr = Math.max(0, 1 - h * 3.4); if (kr < 0.08) continue; const ax = A.x, az = A.z, bx = B.x, bz = B.z;
    const c = A.y - B.y; if (Math.abs(c) > 0.12) { /* odcinek pochyły: cień tylko pod niższym końcem */ const t = Math.min(1, 0.22 / Math.abs(c)); if (c > 0) A.lerpVectors(B, A.clone(), t); else B.lerpVectors(A, B.clone(), t); }
    if (stopy && kamera && szer > 0.13) stopy.push({ ax, az, bx, bz, h: Math.max(szer > 0.3 ? 0.09 : 0.03, h), d: Math.hypot(ax - kamera.x, az - kamera.z) });
    const P = A.clone(), K = B.clone(); elipsa(im, n++, P, K, szer * 2.3 * sk * (0.5 + 0.5 * kr), (szer * 1.4 + 0.1) * sk * kr); // szeroka, miękka
    if (kr > 0.55 && n < maks) elipsa(im, n++, P, K, szer * 1.5 * sk * kr, (szer * 0.7 + 0.06) * sk * kr); // ciemniejszy środek tam, gdzie ciało dotyka podłoża
  } return n;
}
const haki = new WeakMap<THREE.Scene, (r: THREE.WebGLRenderer) => void>();
/** Plamy liczone przed rysowaniem sceny (macierze kości są już policzone, a bufor trafia do karty w tej samej klatce). */
export function przedScena(sc: THREE.Scene, f: (r: THREE.WebGLRenderer) => void) { const byl = haki.has(sc); haki.set(sc, f); if (byl) return; const prev = sc.onBeforeRender; sc.onBeforeRender = function (this: THREE.Scene, ...a: Parameters<typeof prev>) { prev.apply(this, a); haki.get(sc)?.(a[0]); }; }
