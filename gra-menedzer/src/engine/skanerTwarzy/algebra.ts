// Skaner twarzy — mała algebra liniowa (czysty TS, bez DOM, bez zależności): obroty, układy równań, rozkład własny 4×4.
// Wspólna dla silnika dopasowania (dopasowanie.ts) — działa tak samo w przeglądarce, w Node (testery) i w aplikacji natywnej.

export type Mac3 = [number, number, number, number, number, number, number, number, number]; // wierszami

export const JEDN3: Mac3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export function mnoz3(a: Mac3, b: Mac3): Mac3 {
  const o = new Array(9).fill(0) as Mac3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
}
export function transp3(a: Mac3): Mac3 { return [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]; }

/** Obrót z wektora osi-kąta (Rodrigues). */
export function obrotZWektora(wx: number, wy: number, wz: number): Mac3 {
  const t = Math.hypot(wx, wy, wz);
  if (t < 1e-12) return [1, -wz, wy, wz, 1, -wx, -wy, wx, 1];
  const x = wx / t, y = wy / t, z = wz / t, c = Math.cos(t), s = Math.sin(t), C = 1 - c;
  return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C];
}

/** Kąty (rad) z macierzy obrotu: odchylenie (yaw, wokół Y), pochylenie (pitch, wokół X), przechylenie (roll, wokół Z). R = Ry·Rx·Rz. */
export function katyZObrotu(R: Mac3): { yaw: number; pitch: number; roll: number } {
  const pitch = Math.asin(Math.max(-1, Math.min(1, -R[5])));
  return { yaw: Math.atan2(R[2], R[8]), pitch, roll: Math.atan2(R[3], R[4]) };
}

/** Rozwiązuje A x = b dla symetrycznej dodatnio określonej A (n×n, wierszami) — Cholesky. null, gdy macierz nie jest SPD. */
export function rozwiazSPD(A: Float64Array, b: Float64Array, n: number): Float64Array | null {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) { if (s <= 1e-300) return null; L[i * n + i] = Math.sqrt(s); } else L[i * n + j] = s / L[j * n + j];
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; }
  return x;
}

/** Odwrotność macierzy SPD (diagonala — wariancje a posteriori do oceny pewności parametrów). */
export function przekatnaOdwrotnosci(A: Float64Array, n: number): Float64Array {
  const d = new Float64Array(n); const e = new Float64Array(n);
  for (let i = 0; i < n; i++) { e.fill(0); e[i] = 1; const x = rozwiazSPD(A, e, n); d[i] = x ? x[i] : Infinity; }
  return d;
}

/** Wartości i wektory własne macierzy symetrycznej 4×4 (Jacobi). Wektory w kolumnach V. */
function jacobi4(M: number[]): { w: number[]; V: number[] } {
  const a = M.slice(); const V = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let it = 0; it < 60; it++) {
    let p = 0, q = 1, mx = 0;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (Math.abs(a[i * 4 + j]) > mx) { mx = Math.abs(a[i * 4 + j]); p = i; q = j; }
    if (mx < 1e-15) break;
    const th = (a[q * 4 + q] - a[p * 4 + p]) / (2 * a[p * 4 + q]);
    const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
    for (let k = 0; k < 4; k++) { const akp = a[k * 4 + p], akq = a[k * 4 + q]; a[k * 4 + p] = c * akp - s * akq; a[k * 4 + q] = s * akp + c * akq; }
    for (let k = 0; k < 4; k++) { const apk = a[p * 4 + k], aqk = a[q * 4 + k]; a[p * 4 + k] = c * apk - s * aqk; a[q * 4 + k] = s * apk + c * aqk; }
    for (let k = 0; k < 4; k++) { const vkp = V[k * 4 + p], vkq = V[k * 4 + q]; V[k * 4 + p] = c * vkp - s * vkq; V[k * 4 + q] = s * vkp + c * vkq; }
  }
  return { w: [a[0], a[5], a[10], a[15]], V };
}

/** Podobieństwo 3D (Horn, kwaterniony) z wagami: dst ≈ s·R·src + t. Punkty jako płaskie tablice xyz. */
export function podobienstwo(src: ArrayLike<number>, dst: ArrayLike<number>, wagi: ArrayLike<number>, n: number): { s: number; R: Mac3; t: [number, number, number] } {
  let W = 0; const cs = [0, 0, 0], cd = [0, 0, 0];
  for (let i = 0; i < n; i++) { const w = wagi[i]; W += w; for (let j = 0; j < 3; j++) { cs[j] += w * src[i * 3 + j]; cd[j] += w * dst[i * 3 + j]; } }
  for (let j = 0; j < 3; j++) { cs[j] /= W; cd[j] /= W; }
  const S = new Array(9).fill(0); let vs = 0;
  for (let i = 0; i < n; i++) {
    const w = wagi[i]; const a = [src[i * 3] - cs[0], src[i * 3 + 1] - cs[1], src[i * 3 + 2] - cs[2]], b = [dst[i * 3] - cd[0], dst[i * 3 + 1] - cd[1], dst[i * 3 + 2] - cd[2]];
    vs += w * (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) S[r * 3 + c] += w * a[r] * b[c];
  }
  const [Sxx, Sxy, Sxz, Syx, Syy, Syz, Szx, Szy, Szz] = S;
  const N = [
    Sxx + Syy + Szz, Syz - Szy, Szx - Sxz, Sxy - Syx,
    Syz - Szy, Sxx - Syy - Szz, Sxy + Syx, Szx + Sxz,
    Szx - Sxz, Sxy + Syx, -Sxx + Syy - Szz, Syz + Szy,
    Sxy - Syx, Szx + Sxz, Syz + Szy, -Sxx - Syy + Szz,
  ];
  const { w, V } = jacobi4(N);
  let k = 0; for (let i = 1; i < 4; i++) if (w[i] > w[k]) k = i;
  const q0 = V[k], qx = V[4 + k], qy = V[8 + k], qz = V[12 + k];
  const R: Mac3 = [
    q0 * q0 + qx * qx - qy * qy - qz * qz, 2 * (qx * qy - q0 * qz), 2 * (qx * qz + q0 * qy),
    2 * (qy * qx + q0 * qz), q0 * q0 - qx * qx + qy * qy - qz * qz, 2 * (qy * qz - q0 * qx),
    2 * (qz * qx - q0 * qy), 2 * (qz * qy + q0 * qx), q0 * q0 - qx * qx - qy * qy + qz * qz,
  ];
  let num = 0;
  for (let i = 0; i < n; i++) {
    const wi = wagi[i]; const a = [src[i * 3] - cs[0], src[i * 3 + 1] - cs[1], src[i * 3 + 2] - cs[2]], b = [dst[i * 3] - cd[0], dst[i * 3 + 1] - cd[1], dst[i * 3 + 2] - cd[2]];
    for (let r = 0; r < 3; r++) num += wi * b[r] * (R[r * 3] * a[0] + R[r * 3 + 1] * a[1] + R[r * 3 + 2] * a[2]);
  }
  const s = vs > 0 ? num / vs : 1;
  const t: [number, number, number] = [0, 1, 2].map((r) => cd[r] - s * (R[r * 3] * cs[0] + R[r * 3 + 1] * cs[1] + R[r * 3 + 2] * cs[2])) as [number, number, number];
  return { s, R, t };
}
