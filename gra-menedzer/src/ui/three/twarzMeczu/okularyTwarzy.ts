// Okulary leżą na tej twarzy (JL1): dotąd miały jedno miejsce na każdej głowie, więc u osób z mocnym łukiem brwiowym górna krawędź oprawek znikała w czole, a przy płaskim nosie wisiały w powietrzu.
// Teraz rozstaw szkieł i wysokość biorą się z oczu, a odległość i pochylenie — z powierzchni skóry pod oprawkami i mostkiem (przód pochyla się jak prawdziwe okulary: góra dalej od czoła niż dół od policzków; zauszniki zostają na uszach).
import * as THREE from "three";
type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Skóra wokół oczu i nasady nosa: punkty, ich przesunięcia w kształtach osoby [µm] i trójkąty — zbierane raz na model. */
interface Pole { n: number; baza: Float32Array; morfy: [number, Int16Array][]; troj: number[] }
const POLA = new WeakMap<THREE.BufferGeometry, Pole | null>(), X0 = -0.069, Y0 = 1.736, KR = 0.0015, SZ = 93, WY = 42;
function pole(g: THREE.BufferGeometry): Pole | null {
  const byl = POLA.get(g); if (byl !== undefined) return byl; const P = g.getAttribute("position") as Atr | undefined, M = g.morphAttributes.position as Atr[] | undefined, I = g.getIndex(); if (!P || !I || !M?.length) return null;
  const nr = new Map<number, number>(), L: number[] = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (Math.abs(x) < 0.066 && y > 1.736 && y < 1.797 && P.getZ(i) > 0.095) { nr.set(i, L.length); L.push(i); } }
  const baza = new Float32Array(L.length * 3); L.forEach((i, k) => baza.set([P.getX(i), P.getY(i), P.getZ(i)], k * 3)); const morfy: [number, Int16Array][] = [];
  M.forEach((a, j) => { let sa = 0; const T = new Int16Array(L.length * 3); L.forEach((i, k) => { for (let c = 0; c < 3; c++) { const v = Math.round(a.getComponent(i, c) * 1e6); sa = Math.max(sa, Math.abs(v)); T[k * 3 + c] = Math.max(-32767, Math.min(32767, v)); } }); if (sa > 150) morfy.push([j, T]); }); // kształt, który rusza tu skórę o mniej niż 0,15 mm, okularom nie przeszkadza
  const troj: number[] = []; for (let t = 0; t < I.count; t += 3) { const a = nr.get(I.getX(t)), b = nr.get(I.getX(t + 1)), c = nr.get(I.getX(t + 2)); if (a !== undefined && b !== undefined && c !== undefined) troj.push(a, b, c); }
  const q = { n: L.length, baza, morfy, troj }; POLA.set(g, q); return q;
}
/** Jak daleko do przodu sięga skóra tej osoby w siatce co 1,5 mm (układ modelu, m). `pomin` — numery kształtów mimiki. */
function wysokoscSkory(q: Pole, wagi: readonly number[], pomin: ReadonlySet<number>): Float32Array {
  const X = Float32Array.from(q.baza); for (const [j, T] of q.morfy) { const w = wagi[j] ?? 0; if (Math.abs(w) < 1e-4 || pomin.has(j)) continue; for (let i = 0; i < X.length; i++) X[i] += T[i] * 1e-6 * w; }
  const H = new Float32Array(SZ * WY).fill(-1); for (let t = 0; t < q.troj.length; t += 3) { const a = q.troj[t] * 3, b = q.troj[t + 1] * 3, c = q.troj[t + 2] * 3, ax = (X[a] - X0) / KR, ay = (X[a + 1] - Y0) / KR, bx = (X[b] - X0) / KR, by = (X[b + 1] - Y0) / KR, cx = (X[c] - X0) / KR, cy = (X[c + 1] - Y0) / KR, D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(D) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= Math.min(WY - 1, Math.floor(Math.max(ay, by, cy) + 0.5)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= Math.min(SZ - 1, Math.floor(Math.max(ax, bx, cx) + 0.5)); x++) { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / D, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / D, w = 1 - u - v; if (u < -0.3 || v < -0.3 || w < -0.3) continue; const z = u * X[a + 2] + v * X[b + 2] + w * X[c + 2], k = y * SZ + x; if (z > H[k]) H[k] = z; } }
  return H;
}
const ODSTEP = 0.0011, V = new THREE.Vector3(), M1 = new THREE.Matrix4();
/** Ustawia okulary na twarzy. `ok` — grupa z `zbudujOkulary`, `mat` — jej macierz w układzie modelu, `oko` — środek lewej gałki osoby w układzie modelu, `naKosc` — układ modelu → układ kości głowy. */
export function dopasujOkulary(ok: THREE.Group, mat: THREE.Matrix4, sm: THREE.SkinnedMesh, oko: readonly number[] | null, naKosc: THREE.Matrix4): boolean {
  const q = pole(sm.geometry), wagi = sm.morphTargetInfluences, d = sm.morphTargetDictionary; if (!q || !wagi || !d) return false; const H = wysokoscSkory(q, wagi, new Set(Object.entries(d).filter(([n]) => n.startsWith("e_")).map(([, i]) => i)));
  const K = mat.clone(), e = K.elements; if (oko) { const sx = Math.max(0.94, Math.min(1.08, (Math.abs(oko[0]) * 2 * 0.9) / 0.0586)); e[0] *= sx; e[13] = oko[1] - 0.0022; } // rozstaw szkieł jak na portrecie (0,9 — skala głowy portretu)
  const przod: THREE.Mesh[] = []; for (const o of ok.children) if (o.userData.przod) { o.position.copy((o.userData.miejsce as THREE.Vector3 | undefined) ?? (o.userData.miejsce = o.position.clone())); o.rotation.set(0, 0, 0); przod.push(o as THREE.Mesh); }
  let gora = -9, dol = -9; const os = (ok.userData.zawiasY as number | undefined) ?? 0.01, P: [number, number][] = []; for (const o of przod) { if (o.userData.szklo) continue; const A = o.geometry.getAttribute("position"); o.updateMatrix(); M1.multiplyMatrices(K, o.matrix); for (let i = 0; i < A.count; i += 3) { V.fromBufferAttribute(A, i); const yL = V.y + o.position.y; V.applyMatrix4(M1); const x = Math.round((V.x - X0) / KR), y = Math.round((V.y - Y0) / KR); if (x < 1 || y < 1 || x > SZ - 2 || y > WY - 2) continue; const h = Math.max(H[y * SZ + x], H[y * SZ + x + 1], H[y * SZ + x - 1]); if (h < 0) continue; const br = h + ODSTEP - V.z; P.push([yL, br]); if (yL > os) gora = Math.max(gora, br); else if (yL < -0.004) dol = Math.max(dol, br); } }
  if (gora < -8) return false; if (dol < -8) dol = gora; // ile brakuje (dodatnie) albo ile jest luzu (ujemne) u góry i na dole oprawek
  const kat = Math.max(0.05, Math.min(0.19, 0.05 + (gora - dol) / 0.034)), S = e[10]; let dz = -9; for (const [y, br] of P) dz = Math.max(dz, br - (y - os) * Math.tan(kat) * S); dz = Math.max(-0.0035, Math.min(0.011, dz)); e[14] += dz;
  for (const o of przod) { const p = o.userData.miejsce as THREE.Vector3; o.rotation.x = kat; V.set(0, p.y - os, p.z).applyAxisAngle(new THREE.Vector3(1, 0, 0), kat); o.position.set(p.x, V.y + os, V.z); } // obrót przodu wokół zawiasów
  naKosc.clone().multiply(K).decompose(ok.position, ok.quaternion, ok.scale); ok.userData.dopasowane = { dz, kat }; return true;
}
