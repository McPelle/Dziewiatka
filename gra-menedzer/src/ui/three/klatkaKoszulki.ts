// 2.2.0 UBIÓR: przód koszulki nie oblepia klatki piersiowej. Siatka stroju powstała z ciała, więc pod tkaniną rysowały się osobno oba mięśnie i sutki — u mężczyzny wyglądało to jak biust.
// Tu przód to napięta tkanina: między mięśniami prosto (otoczka wypukła w poziomie), poniżej najwyższego punktu opada swobodnie z niewielkim nachyleniem, całość gładka i nigdzie nie wchodzi
// w ciało (tylko na zewnątrz). WZÓR: luźna koszulka meczowa wisi od klatki. MODEL: nachylenie, szerokość wygładzenia, strefy przejścia.
import * as THREE from "three";
const DX = 0.006, X0 = -0.24, NX = 81, Y0 = 1.0, NY = 98, SPADEK = 0.11;
type Pole = (x: number, y: number) => { z: number; nx: number; ny: number; nz: number };
function rozmyj(F: Float32Array, ile: number): void { const T = new Float32Array(F.length); for (let n = 0; n < ile; n++) { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) T[j * NX + i] = (F[j * NX + Math.max(0, i - 1)] + 2 * F[j * NX + i] + F[j * NX + Math.min(NX - 1, i + 1)]) / 4; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) F[j * NX + i] = (T[Math.max(0, j - 1) * NX + i] + 2 * T[j * NX + i] + T[Math.min(NY - 1, j + 1) * NX + i]) / 4; } }
/** Powierzchnia napiętej tkaniny z przodu, z siatki koszulki (po luzie). */
export function przodKoszulki(g: THREE.BufferGeometry): Pole | null {
  const P = g.getAttribute("position"), I = g.index; if (!I) return null; const Z = new Float32Array(NX * NY).fill(-9), a = [0, 0, 0];
  for (let t = 0; t < I.count; t += 3) { for (let c = 0; c < 3; c++) a[c] = I.getX(t + c); const X = a.map((i) => P.getX(i)), Y = a.map((i) => P.getY(i)), W = a.map((i) => P.getZ(i)); if (Math.max(...Y) < Y0 || Math.min(...X.map(Math.abs)) > 0.24 || Math.max(...W) < 0.02) continue;
    const kr = Math.max(2, Math.min(24, Math.ceil(Math.max(Math.hypot(X[1] - X[0], Y[1] - Y[0]), Math.hypot(X[2] - X[0], Y[2] - Y[0]), Math.hypot(X[2] - X[1], Y[2] - Y[1])) / (DX * 0.6)))); for (let u = 0; u <= kr; u++) for (let v = 0; v <= kr - u; v++) { const b = u / kr, c = v / kr, q = 1 - b - c, i = Math.round((X[0] * q + X[1] * b + X[2] * c - X0) / DX), j = Math.round((Y[0] * q + Y[1] * b + Y[2] * c - Y0) / DX), z = W[0] * q + W[1] * b + W[2] * c; if (i >= 0 && i < NX && j >= 0 && j < NY && z > Z[j * NX + i]) Z[j * NX + i] = z; } }
  for (let j = 0; j < NY; j++) { for (let i = NX >> 1; i < NX; i++) if (Z[j * NX + i] < -1) Z[j * NX + i] = i > NX >> 1 ? Z[j * NX + i - 1] : Z[Math.max(0, j - 1) * NX + i]; for (let i = (NX >> 1) - 1; i >= 0; i--) if (Z[j * NX + i] < -1) Z[j * NX + i] = Z[j * NX + i + 1]; }
  if (Z.some((z) => z < -1)) return null;
  const F = Z.slice(); for (let j = Math.round((1.44 - Y0) / DX); j >= 0; j--) for (let i = 0; i < NX; i++) F[j * NX + i] = Math.max(F[j * NX + i], F[(j + 1) * NX + i] - SPADEK * DX); // zwis od najwyższego punktu
  const m = Math.round(0.165 / DX), sr = NX >> 1; for (let j = 0; j < NY; j++) { const H: number[] = []; for (let i = sr - m; i <= sr + m; i++) { const z = F[j * NX + i]; while (H.length > 1) { const p = H[H.length - 2], q = H[H.length - 1]; if ((F[j * NX + q] - F[j * NX + p]) * (i - p) <= (z - F[j * NX + p]) * (q - p)) H.pop(); else break; } H.push(i); } for (let h = 0; h + 1 < H.length; h++) for (let i = H[h] + 1; i < H[h + 1]; i++) F[j * NX + i] = F[j * NX + H[h]] + ((F[j * NX + H[h + 1]] - F[j * NX + H[h]]) * (i - H[h])) / (H[h + 1] - H[h]); }
  rozmyj(F, 14); for (let n = 0; n < 2; n++) { const D = new Float32Array(NX * NY), E = new Float32Array(NX * NY); for (let k = 0; k < D.length; k++) D[k] = Math.max(0, Z[k] - F[k]); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let x = 0; for (let b = -5; b <= 5; b += 1) for (let c = -5; c <= 5; c += 1) if (b * b + c * c < 27) x = Math.max(x, D[Math.min(NY - 1, Math.max(0, j + b)) * NX + Math.min(NX - 1, Math.max(0, i + c))]); E[j * NX + i] = x; } rozmyj(E, 10); for (let k = 0; k < D.length; k++) F[k] += E[k]; } // gładki zapas zamiast punktowych wypukłości
  const w = (x: number, y: number) => { const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / DX)), v = Math.min(NY - 1.001, Math.max(0, (y - Y0) / DX)), i = Math.floor(u), j = Math.floor(v), a1 = u - i, b1 = v - j; return (F[j * NX + i] * (1 - a1) + F[j * NX + i + 1] * a1) * (1 - b1) + (F[(j + 1) * NX + i] * (1 - a1) + F[(j + 1) * NX + i + 1] * a1) * b1; };
  return (x, y) => { const e = 0.009, dx = (w(x + e, y) - w(x - e, y)) / (2 * e), dy = (w(x, y + e) - w(x, y - e)) / (2 * e), l = Math.hypot(dx, dy, 1); return { z: w(x, y), nx: -dx / l, ny: -dy / l, nz: 1 / l }; };
}
/** Siła zmiany: pełna na klatce i brzuchu, płynnie do zera przy szyi, pachach i nad brzegiem. */
const sila = (x: number, y: number) => { const s = THREE.MathUtils.smoothstep; return (1 - s(Math.abs(x), 0.125, 0.195)) * (1 - s(y, 1.45, 1.53)) * s(y, 1.02, 1.12); };
export function ulozPrzod(g: THREE.BufferGeometry, pole: Pole, czesc: (i: number) => boolean = () => true): void {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"); if (!N) return; const W = new Float32Array(P.count * 3), M = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), zz = z; const s = czesc(i) && nz > 0.05 && z > 0.03 ? sila(x, y) : 0;
    if (s > 0) { const q = pole(x, y), k = s * (1 - THREE.MathUtils.smoothstep(q.z - z, 0.045, 0.07)); if (k > 0 && q.z > z - 0.004) { zz = z + Math.max(0, q.z - z) * k; nx += (q.nx - nx) * k; ny += (q.ny - ny) * k; nz += (q.nz - nz) * k; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; } }
    W[i * 3] = x; W[i * 3 + 1] = y; W[i * 3 + 2] = zz; M[i * 3] = nx; M[i * 3 + 1] = ny; M[i * 3 + 2] = nz; }
  g.setAttribute("position", new THREE.BufferAttribute(W, 3)); g.setAttribute("normal", new THREE.BufferAttribute(M, 3));
}
/** Raz po luzie koszulki (strojFaldy4k.luznyStroj), przed zagęszczeniem siatki. */
export function plaskaKlatka(scena: THREE.Object3D): void {
  let pole: Pole | null = null; const lody: THREE.BufferGeometry[] = [];
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry; if (g.userData.plaskaKlatka) return; if (n === "StrojLod") lody.push(g); else if (n === "Koszulka") { pole = przodKoszulki(g); if (pole) { ulozPrzod(g, pole); g.userData.plaskaKlatka = true; } } });
  if (pole) for (const g of lody) { const c = g.getAttribute("_czesc"); if (c) { ulozPrzod(g, pole, (i) => Math.round(c.getX(i)) === 4); g.userData.plaskaKlatka = true; } }
}
