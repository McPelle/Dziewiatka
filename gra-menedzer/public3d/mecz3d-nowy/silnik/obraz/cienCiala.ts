// Cień styku z podłożem: plamy pod stopami i pod każdą częścią ciała leżącego (tułów, uda, łydki, ramiona, głowa) — trawa, parkiet, piasek.
// Dotąd leżący miał jedną okrągłą plamę liczoną w trakcie rysowania, więc do karty trafiała dopiero w następnej klatce: przy ruchu zostawała z tyłu
// i zawodnik wyglądał, jakby unosił się nad podłogą. Teraz liczone przed rysowaniem i w kształcie ciała.
import * as THREE from "three";
import { poziomPodloza } from "./stopyNaPodlozu";

/** Odcinki ciała: od kości do kości, szerokość śladu [m] i grubość (oś kości → skóra) [m]. */
const ODCINKI: readonly [string, string, number, number][] = [["pelvis", "spine_03", 0.4, 0.11], ["spine_03", "neck_01", 0.42, 0.11], ["neck_01", "head", 0.24, 0.09], ["thigh_l", "calf_l", 0.2, 0.08], ["thigh_r", "calf_r", 0.2, 0.08], ["calf_l", "foot_l", 0.15, 0.055], ["calf_r", "foot_r", 0.15, 0.055], ["upperarm_l", "lowerarm_l", 0.14, 0.05], ["upperarm_r", "lowerarm_r", 0.14, 0.05], ["lowerarm_l", "hand_l", 0.12, 0.035], ["lowerarm_r", "hand_r", 0.12, 0.035]];
const kosci = new WeakMap<THREE.Skeleton, Record<string, THREE.Object3D>>(), A = new THREE.Vector3(), B = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), OSY = new THREE.Vector3(0, 1, 0);
const mapa = (s: THREE.Skeleton) => { let k = kosci.get(s); if (!k) { k = {}; for (const b of s.bones) k[b.name] = b; kosci.set(s, k); } return k; };
const elipsa = (im: THREE.InstancedMesh, n: number, a: THREE.Vector3, b: THREE.Vector3, szer: number, zapas: number) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); Q.setFromAxisAngle(OSY, Math.atan2(dx, dz)); S.set(szer, 1, d + zapas); M.compose(A.set((a.x + b.x) / 2, 0.012 + poziomPodloza((a.x + b.x) / 2, (a.z + b.z) / 2), (a.z + b.z) / 2), Q, S); im.setMatrixAt(n, M); };

/** Plamy osoby, której miednica jest nisko (leży, klęczy, siedzi, ślizga się). Zwraca nową liczbę plam; `stopy` — odcinki dla shadera trawy. */
export function plamyLezacego(im: THREE.InstancedMesh, n: number, szk: THREE.Skeleton, sk: number, maks: number, stopy?: { ax: number; az: number; bx: number; bz: number; h: number; d: number }[], kamera?: THREE.Vector3): number {
  const k = mapa(szk); for (const [od, doK, szer, gr] of ODCINKI) {
    const a = k[od], b = k[doK]; if (!a || !b || n >= maks) continue; a.getWorldPosition(A); b.getWorldPosition(B); const h = Math.max(0, Math.min(A.y - poziomPodloza(A.x, A.z), B.y - poziomPodloza(B.x, B.z)) - gr * sk), kr = Math.max(0, 1 - h * 3.4); if (kr < 0.08) continue; const ax = A.x, az = A.z, bx = B.x, bz = B.z;
    const c = A.y - B.y; if (Math.abs(c) > 0.12) { /* odcinek pochyły: cień tylko pod niższym końcem */ const t = Math.min(1, 0.22 / Math.abs(c)); if (c > 0) A.lerpVectors(B, A.clone(), t); else B.lerpVectors(A, B.clone(), t); }
    if (stopy && kamera && szer > 0.13) stopy.push({ ax, az, bx, bz, h: Math.max(szer > 0.3 ? 0.09 : 0.03, h), d: Math.hypot(ax - kamera.x, az - kamera.z) });
    const P = A.clone(), K = B.clone(); elipsa(im, n++, P, K, szer * 2.3 * sk * (0.5 + 0.5 * kr), (szer * 1.4 + 0.1) * sk * kr); // szeroka, miękka
    if (kr > 0.55 && n < maks) elipsa(im, n++, P, K, szer * 1.5 * sk * kr, (szer * 0.7 + 0.06) * sk * kr); // ciemniejszy środek tam, gdzie ciało dotyka podłoża
  } return n;
}
/** Cień styku pod butem: w kształcie podeszwy i w jej kierunku. Dotąd było to koło pod kostką — czubek buta ustawionego bokiem nie miał cienia, za piętą wystawała plama i but wyglądał, jakby wisiał nad parkietem.
 *  Dwie warstwy: miękka pod całą podeszwą i ciemna tylko pod tą częścią, która dotyka podłoża (pięta w górze — sam przód stopy). */
export function plamyStop(im: THREE.InstancedMesh, n: number, stopy: readonly (readonly [THREE.Object3D | undefined, THREE.Object3D | undefined])[], sk: number, maks: number): number {
  for (const [st, pal] of stopy) {
    if (!st || n > maks - 2) continue; st.getWorldPosition(A); if (pal) pal.getWorldPosition(B); else B.copy(A); const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz); if (d < 1e-3) continue; const px = dx / d, pz = dz / d, hP = Math.max(0, A.y - 0.083 * sk - poziomPodloza(A.x, A.z)), hC = Math.max(0, B.y - 0.022 * sk - poziomPodloza(B.x, B.z)), h = Math.min(hP, hC), k = 1 - h * 5; if (k <= 0.05) continue;
    const x0 = A.x - px * 0.05 * sk, z0 = A.z - pz * 0.05 * sk, x1 = B.x + px * 0.085 * sk, z1 = B.z + pz * 0.085 * sk, kat = Math.atan2(dx, dz), dl = Math.hypot(x1 - x0, z1 - z0), wpisz = (t0: number, t1: number, szer: number, zapas: number, ostro = 1) => { Q.setFromAxisAngle(OSY, kat); S.set(szer, ostro, dl * (t1 - t0) + zapas); const t = (t0 + t1) / 2, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; im.setMatrixAt(n++, M.compose(A.set(x, 0.013 + poziomPodloza(x, z), z), Q, S)); };
    wpisz(0, 1, 0.27 * sk * (0.6 + 0.4 * k), 0.15 * sk * k); if (h < 0.035) { const r = hP - hC, t0 = hP < 0.03 ? 0 : Math.min(0.75, (hP - 0.03) / Math.max(1e-3, r)), t1 = hC < 0.03 ? 1 : Math.max(0.25, 1 - (hC - 0.03) / Math.max(1e-3, -r)); wpisz(t0, t1, 0.168 * sk, 0.075 * sk, 2); }
  } return n;
}
/** Ostra krawędź cienia tuż przy podeszwie. Plamy mają wspólną, miękką teksturę, więc przy brzegu buta zostawała z niej jedna trzecia i na jasnym parkiecie but nie „stał”. Warstwa styku (skala Y = 2; plama jest
 *  płaska, więc wysokość niczego nie zmienia) ma pełną czerń pod całą podeszwą i zanika na ostatnich ok. 3 cm. */
export function ostryStyk<M extends THREE.MeshBasicMaterial>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("void main() {", "varying float vStyk;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n vStyk = step( 1.5, length( instanceMatrix[ 1 ].xyz ) );\n#else\n vStyk = 0.0;\n#endif");
    s.fragmentShader = s.fragmentShader.replace("void main() {", "varying float vStyk;\nvoid main() {").replace("#include <map_fragment>", "#include <map_fragment>\n if ( vStyk > 0.5 ) { vec2 q = abs( vMapUv * 2.0 - 1.0 ); diffuseColor.a = opacity * 0.85 * ( 1.0 - smoothstep( 0.56, 1.0, pow( q.x * q.x * q.x + q.y * q.y * q.y, 0.3333 ) ) ); }");
  }; m.customProgramCacheKey = () => "ostry-styk"; return m;
}
const haki = new WeakMap<THREE.Scene, (r: THREE.WebGLRenderer) => void>();
/** Plamy liczone przed rysowaniem sceny (macierze kości są już policzone, a bufor trafia do karty w tej samej klatce). */
export function przedScena(sc: THREE.Scene, f: (r: THREE.WebGLRenderer) => void) { const byl = haki.has(sc); haki.set(sc, f); if (byl) return; const prev = sc.onBeforeRender; sc.onBeforeRender = function (this: THREE.Scene, ...a: Parameters<typeof prev>) { prev.apply(this, a); haki.get(sc)?.(a[0]); }; }
