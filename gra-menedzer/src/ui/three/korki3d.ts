// Korki 3D — prawdziwe buty piłkarskie na modelu piłkarza (pilkarzModel: mecz, podgląd stroju 360°, zdjęcie drużyny, obraz postaci).
// Siatka „Buty” z modelu bazowego była stopą z palcami (bose stopy w kolorze buta). Tu, RAZ na wczytany model (geometria wspólna
// dla wszystkich klonów postaci):
//  1. cholewka: palce zalane obwiednią (wypukła „kopyta” noska buta w stożku z punktu w śródstopiu) + wygładzenie Taubina —
//     gładki nosek, bez palców; wagi skóry i morfy zostają (but zgina się na kości ball_*);
//  2. atrybut aBut (t — od pięty do noska, h — wysokość od podeszwy do kołnierza, lat — bok zewnętrzny +/wewnętrzny −) do
//     rysunku cholewki w shaderze: rant podeszwy, zapiętek, ukośna smuga „producenta” (bez marek), kołnierz z dzianiny;
//  3. podeszwa z kołkami jako osobna siatka skórowana na foot_*/ball_*: warianty FG (lane), SG (wkręty, metal), AG (krótkie,
//     gęste — sztuczna trawa), TF (turfy — drobne ząbki); scena zostawia jeden wariant (kompletMeczowy: nogi.buty.korki);
//  4. getry nachodzą na but: dolna krawędź siatki „Skarpety” (getr/skarpeta nad butem) zjeżdża ~1,3 cm na kołnierz buta.
// Układ modelu: Y w górę, palce w +Z, stopa lewa x > 0 (kości foot_l, ball_l). Kolory: kompletMeczowy (kolekcje bez marek).
import * as THREE from "three";

export type RodzajKorkow = "FG" | "SG" | "AG" | "TF";
export const RODZAJE_KORKOW: RodzajKorkow[] = ["FG", "SG", "AG", "TF"];

const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface ProfilStopy { s: 1 | -1; zMin: number; zMax: number; yMin: number; yMax: number; cx: (z: number) => number; pol: (z: number) => number }

/** Profil stopy (bok s): zasięg wzdłuż, środek i połowa szerokości w funkcji z (z wierzchołków przy podeszwie). */
function profil(P: Float32Array, idx: number[], s: 1 | -1): ProfilStopy {
  let zMin = 9, zMax = -9, yMin = 9, yMax = -9;
  for (const i of idx) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; zMin = Math.min(zMin, z); zMax = Math.max(zMax, z); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
  const N = 24, lo = new Array(N).fill(9), hi = new Array(N).fill(-9);
  const kos = (z: number) => Math.max(0, Math.min(N - 1, Math.floor(((z - zMin) / (zMax - zMin)) * N)));
  for (const i of idx) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y > yMin + 0.035) continue; const k = kos(z); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
  // puste koszyki (końce) — z sąsiadów
  for (let k = 0; k < N; k++) if (lo[k] > 8) { let j = 1; while (j < N && lo[Math.max(0, k - j)] > 8 && lo[Math.min(N - 1, k + j)] > 8) j++; const a = lo[Math.max(0, k - j)] < 8 ? Math.max(0, k - j) : Math.min(N - 1, k + j); lo[k] = lo[a]; hi[k] = hi[a]; }
  const odcz = (tab: (k: number) => number) => (z: number) => { const f = ((z - zMin) / (zMax - zMin)) * N - 0.5, k = Math.max(0, Math.min(N - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - k)); return tab(k) * (1 - u) + tab(k + 1) * u; };
  return { s, zMin, zMax, yMin, yMax, cx: odcz((k) => (lo[k] + hi[k]) / 2), pol: odcz((k) => Math.max(0.012, (hi[k] - lo[k]) / 2)) };
}

/** Spawanie wierzchołków (szwy UV): indeks unikalnej pozycji dla każdego wierzchołka. */
function spawaj(P: Float32Array, n: number): { u: Int32Array; nU: number } {
  const u = new Int32Array(n), mapa = new Map<string, number>(); let nU = 0;
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; let j = mapa.get(k); if (j === undefined) { j = nU++; mapa.set(k, j); } u[i] = j; }
  return { u, nU };
}

/** Normalne wygładzone po spawanych pozycjach (bez twardych krawędzi na szwach UV). */
function normalneGladkie(g: THREE.BufferGeometry, u: Int32Array, nU: number) {
  const P = g.attributes.position.array as Float32Array, ind = g.index ? (g.index.array as ArrayLike<number>) : null, n = g.attributes.position.count;
  const acc = new Float32Array(nU * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const nt = ind ? ind.length / 3 : n / 3;
  for (let t = 0; t < nt; t++) {
    const i0 = ind ? ind[t * 3] : t * 3, i1 = ind ? ind[t * 3 + 1] : t * 3 + 1, i2 = ind ? ind[t * 3 + 2] : t * 3 + 2;
    a.fromArray(P, i0 * 3); b.fromArray(P, i1 * 3); c.fromArray(P, i2 * 3); b.sub(a); c.sub(a); b.cross(c); // pole × normalna
    for (const i of [i0, i1, i2]) { const k = u[i] * 3; acc[k] += b.x; acc[k + 1] += b.y; acc[k + 2] += b.z; }
  }
  const N = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromArray(acc, u[i] * 3).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  N.needsUpdate = true;
}

/** Cholewka bez palców: obwiednia noska + wygładzenie; atrybut aBut. Zwraca profile stóp (do podeszwy). */
function cholewka(g: THREE.BufferGeometry): Record<1 | -1, ProfilStopy> {
  const Pa = g.attributes.position as THREE.BufferAttribute, P = Pa.array as Float32Array, n = Pa.count;
  const { u, nU } = spawaj(P, n);
  const U = new Float32Array(nU * 3), rep = new Int32Array(nU).fill(-1);
  for (let i = 0; i < n; i++) if (rep[u[i]] < 0) { rep[u[i]] = i; U.set(P.subarray(i * 3, i * 3 + 3), u[i] * 3); }
  const strony: Record<1 | -1, number[]> = { [1]: [], [-1]: [] } as Record<1 | -1, number[]>;
  for (let j = 0; j < nU; j++) strony[U[j * 3] >= 0 ? 1 : -1].push(j);
  const prof = { [1]: profil(U, strony[1], 1), [-1]: profil(U, strony[-1], -1) } as Record<1 | -1, ProfilStopy>;
  // sąsiedztwo (spawane)
  const sas: Set<number>[] = Array.from({ length: nU }, () => new Set<number>());
  const ind = g.index ? (g.index.array as ArrayLike<number>) : null, nt = ind ? ind.length / 3 : n / 3;
  for (let t = 0; t < nt; t++) { const v = [0, 1, 2].map((k) => u[ind ? ind[t * 3 + k] : t * 3 + k]); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) sas[v[a]].add(v[b]); }
  for (const s of [1, -1] as const) {
    const pr = prof[s], L = pr.zMax - pr.zMin, zN = pr.zMin + L * 0.56; // nosek: od ~56% długości (palce zaczynają się ~65%)
    const C = new THREE.Vector3(pr.cx(pr.zMin + L * 0.62), pr.yMin + 0.042, pr.zMin + L * 0.5);
    const R = strony[s].filter((j) => U[j * 3 + 2] > zN);
    const d = R.map((j) => new THREE.Vector3(U[j * 3] - C.x, U[j * 3 + 1] - C.y, U[j * 3 + 2] - C.z)), r = d.map((v) => v.length()); d.forEach((v) => v.normalize());
    const cosS = Math.cos(0.36), nowe = new Float32Array(R.length);
    for (let a = 0; a < R.length; a++) { let m = r[a]; for (let b = 0; b < R.length; b++) { const c = d[a].dot(d[b]); if (c > cosS) m = Math.max(m, r[b] * c); } nowe[a] = m; }
    for (let a = 0; a < R.length; a++) {
      const j = R[a], w = sst(zN, zN + L * 0.1, U[j * 3 + 2]); const rr = r[a] + (nowe[a] - r[a]) * w;
      const y = Math.max(pr.yMin, C.y + d[a].y * rr);
      U[j * 3] = C.x + d[a].x * rr; U[j * 3 + 1] = y; U[j * 3 + 2] = C.z + d[a].z * rr;
    }
    // wygładzenie Taubina (λ/μ — bez kurczenia) w nosku; spód trzyma wysokość (płaska podeszwa)
    const wsp = (j: number) => sst(zN - L * 0.04, zN + L * 0.12, U[j * 3 + 2]);
    for (let it = 0; it < 8; it++) for (const lam of [0.5, -0.53]) {
      const nU2 = new Float32Array(R.length * 3);
      R.forEach((j, a) => { const ss = sas[j]; let x = 0, y = 0, z = 0; for (const k of ss) { x += U[k * 3]; y += U[k * 3 + 1]; z += U[k * 3 + 2]; } const m = ss.size || 1, w = wsp(j) * lam;
        nU2[a * 3] = U[j * 3] + (x / m - U[j * 3]) * w; nU2[a * 3 + 1] = U[j * 3 + 1] + (y / m - U[j * 3 + 1]) * w * (U[j * 3 + 1] < pr.yMin + 0.006 ? 0 : 1); nU2[a * 3 + 2] = U[j * 3 + 2] + (z / m - U[j * 3 + 2]) * w; });
      R.forEach((j, a) => U.set(nU2.subarray(a * 3, a * 3 + 3), j * 3));
    }
  }
  // nosek smuklejszy: wysokość cholewki maleje ku czubkowi (kopyto buta, nie stopa), lekki „toe spring” spodu
  for (const s of [1, -1] as const) { const pr = prof[s], L = pr.zMax - pr.zMin;
    for (const j of strony[s]) { const z = U[j * 3 + 2], f = sst(pr.zMin + L * 0.66, pr.zMax, z); if (f <= 0) continue; const y = U[j * 3 + 1];
      U[j * 3 + 1] = pr.yMin + (y - pr.yMin) * (1 - 0.24 * f) + 0.004 * f * f; } }
  // kołnierz buta pod getrem: górne ~1,5 cm cholewki lekko zwężone i obniżone (krawędź getra leży na bucie, bez przebić)
  for (const s of [1, -1] as const) { const pr = prof[s]; let cx = 0, cz = 0, m = 0;
    for (const j of strony[s]) if (U[j * 3 + 1] > pr.yMax - 0.006) { cx += U[j * 3]; cz += U[j * 3 + 2]; m++; }
    cx /= Math.max(1, m); cz /= Math.max(1, m);
    for (const j of strony[s]) { const f = sst(pr.yMax - 0.016, pr.yMax, U[j * 3 + 1]); if (f <= 0) continue; const k = 1 - 0.07 * f;
      U[j * 3] = cx + (U[j * 3] - cx) * k; U[j * 3 + 2] = cz + (U[j * 3 + 2] - cz) * k; U[j * 3 + 1] -= 0.004 * f; } }
  const aBut = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = u[i]; P.set(U.subarray(j * 3, j * 3 + 3), i * 3);
    const x = U[j * 3], y = U[j * 3 + 1], z = U[j * 3 + 2], pr = prof[x >= 0 ? 1 : -1];
    aBut[i * 3] = (z - pr.zMin) / (pr.zMax - pr.zMin); aBut[i * 3 + 1] = (y - pr.yMin) / (pr.yMax - pr.yMin);
    aBut[i * 3 + 2] = Math.max(-1.2, Math.min(1.2, ((x - pr.cx(z)) * pr.s) / pr.pol(z)));
  }
  Pa.needsUpdate = true; normalneGladkie(g, u, nU); g.setAttribute("aBut", new THREE.BufferAttribute(aBut, 3));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return prof;
}

/** Kołki w (t, lat) — t od pięty do noska, lat −1…1 (od boku do boku), r1/r2 promień u nasady/na końcu, h wysokość, seg ścianki. */
type Kolek = [number, number]; interface Uklad { kolki: Kolek[]; r1: number; r2: number; h: number; seg: number }
function uklad(rodzaj: RodzajKorkow): Uklad {
  if (rodzaj === "SG") return { kolki: [[0.6, -0.6], [0.6, 0.6], [0.82, -0.5], [0.82, 0.5], [0.12, -0.5], [0.12, 0.5]], r1: 0.0068, r2: 0.0056, h: 0.012, seg: 10 };
  if (rodzaj === "AG") { const k: Kolek[] = []; for (const t of [0.56, 0.66, 0.76, 0.86]) for (const l of [-0.62, 0, 0.62]) k.push([t, l * (t > 0.8 ? 0.8 : 1)]); k.push([0.1, -0.5], [0.1, 0.5], [0.2, -0.55], [0.2, 0.55], [0.15, 0]); return { kolki: k, r1: 0.0045, r2: 0.0036, h: 0.0075, seg: 8 }; }
  if (rodzaj === "TF") { const k: Kolek[] = []; for (let t = 0.05; t < 0.96; t += 0.068) { if (t > 0.3 && t < 0.46) continue; const sz = t > 0.86 ? 0.45 : 0.72; for (let l = -sz; l <= sz + 1e-6; l += 0.24) k.push([t, l]); } return { kolki: k, r1: 0.0028, r2: 0.0022, h: 0.0035, seg: 4 }; }
  return { kolki: [[0.58, -0.64], [0.58, 0.64], [0.73, -0.66], [0.73, 0.66], [0.87, -0.42], [0.87, 0.42], [0.66, 0], [0.08, -0.5], [0.08, 0.5], [0.22, -0.56], [0.22, 0.56]], r1: 0.0056, r2: 0.0042, h: 0.0105, seg: 8 };
}

/** Podeszwa z kołkami (oba buty) — geometria skórowana na foot_* / ball_*; grupy: 0 podeszwa, 1 kołki. */
function podeszwa(prof: Record<1 | -1, ProfilStopy>, kosci: Record<string, number>, zBall: Record<1 | -1, number>, rodzaj: RodzajKorkow): THREE.BufferGeometry {
  const pos: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [], indK: number[] = [];
  const v = (x: number, y: number, z: number, s: 1 | -1) => {
    const w = sst(zBall[s] - 0.035, zBall[s] + 0.01, z), st = s > 0 ? "l" : "r";
    pos.push(x, y, z); si.push(kosci["foot_" + st] ?? 0, kosci["ball_" + st] ?? 0, 0, 0); sw.push(1 - w, w, 0, 0); return pos.length / 3 - 1;
  };
  const N = 18;
  for (const s of [1, -1] as const) {
    const pr = prof[s], L = pr.zMax - pr.zMin, yG = pr.yMin + 0.012, yD = pr.yMin - 0.0055;
    // obrys: N przekrojów (zaokrąglone końce), krawędź górna 1,5 mm, dolna 2,5 mm poza cholewką (widoczny rant)
    const obrys = (wyp: number) => { const lewa: [number, number][] = [], prawa: [number, number][] = [];
      for (let k = 0; k <= N; k++) { const t = k / N, z = pr.zMin + 0.004 + t * (L - 0.008), kon = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t - 0.5) * 2, 6))), pw = pr.pol(z) * (0.25 + 0.75 * kon) + wyp;
        lewa.push([pr.cx(z) - pw, z]); prawa.push([pr.cx(z) + pw, z]); }
      return { lewa, prawa }; };
    const og = obrys(0.0015), od = obrys(0.0025);
    const gL = og.lewa.map(([x, z]) => v(x, yG, z, s)), gP = og.prawa.map(([x, z]) => v(x, yG, z, s));
    const dL = od.lewa.map(([x, z]) => v(x, yD, z, s)), dP = od.prawa.map(([x, z]) => v(x, yD, z, s));
    const quad = (a: number, b: number, c: number, d: number, odw: boolean) => { if (odw) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d); };
    const odw = s < 0; // lustro: kolejność wierzchołków (ścianki na zewnątrz)
    for (let k = 0; k < N; k++) {
      quad(gL[k], gL[k + 1], dL[k + 1], dL[k], !odw); quad(gP[k], dP[k], dP[k + 1], gP[k + 1], !odw); // boki
      quad(dL[k], dL[k + 1], dP[k + 1], dP[k], !odw); // spód
    }
    quad(gL[0], dL[0], dP[0], gP[0], !odw); quad(gL[N], gP[N], dP[N], dL[N], !odw); // pięta, nosek
    // kołki: ścięte stożki od spodu podeszwy w dół
    const u0 = uklad(rodzaj);
    for (const [t, l] of u0.kolki) {
      const z = pr.zMin + 0.006 + t * (L - 0.012), x = pr.cx(z) + l * pr.pol(z) * 0.9 * s; const g0: number[] = [], d0: number[] = [];
      for (let k = 0; k < u0.seg; k++) { const a = (k / u0.seg) * Math.PI * 2 + (u0.seg === 4 ? Math.PI / 4 : 0), ca = Math.cos(a), sa = Math.sin(a);
        g0.push(v(x + ca * u0.r1, yD + 0.0005, z + sa * u0.r1, s)); d0.push(v(x + ca * u0.r2, yD - u0.h, z + sa * u0.r2, s)); }
      const c = v(x, yD - u0.h, z, s);
      for (let k = 0; k < u0.seg; k++) { const k2 = (k + 1) % u0.seg; indK.push(g0[k], d0[k], d0[k2], g0[k], d0[k2], g0[k2], d0[k], c, d0[k2]); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex([...ind, ...indK]); g.addGroup(0, ind.length, 0); g.addGroup(ind.length, indK.length, 1);
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

/** Getry/skarpety nachodzą na but: dolna krawędź siatki „Skarpety” zjeżdża na kołnierz buta i lekko się rozszerza. */
function nakladkaGetra(g: THREE.BufferGeometry) {
  const P = g.attributes.position as THREE.BufferAttribute, A = P.array as Float32Array, n = P.count;
  let yMin = 9; for (let i = 0; i < n; i++) yMin = Math.min(yMin, A[i * 3 + 1]);
  const sr: Record<1 | -1, [number, number, number]> = { [1]: [0, 0, 0], [-1]: [0, 0, 0] } as Record<1 | -1, [number, number, number]>;
  for (let i = 0; i < n; i++) if (A[i * 3 + 1] < yMin + 0.01) { const s = A[i * 3] >= 0 ? 1 : -1; sr[s][0] += A[i * 3]; sr[s][1] += A[i * 3 + 2]; sr[s][2]++; }
  for (let i = 0; i < n; i++) {
    const y = A[i * 3 + 1], f = 1 - sst(yMin, yMin + 0.022, y); if (f <= 0) continue;
    const s = A[i * 3] >= 0 ? 1 : -1, cx = sr[s][0] / Math.max(1, sr[s][2]), cz = sr[s][1] / Math.max(1, sr[s][2]), k = 1 + 0.13 * f;
    A[i * 3] = cx + (A[i * 3] - cx) * k; A[i * 3 + 2] = cz + (A[i * 3 + 2] - cz) * k; A[i * 3 + 1] = y < yMin + 0.002 ? yMin - 0.012 : y - 0.012 * f; // ~1,2 cm na kołnierzu buta, dolna krawędź równo
  }
  P.needsUpdate = true; g.computeBoundingSphere(); // normalne zostają (przesunięcie o ~1 cm; przeliczenie pokazałoby szew UV)
}

/** Przebudowa butów w świeżo wczytanym modelu (raz; geometria wspólna dla klonów). Dodaje siatki „Korki<rodzaj>”. */
export function przebudujButy(scena: THREE.Object3D): boolean {
  let buty: THREE.SkinnedMesh | undefined, skarpety: THREE.SkinnedMesh | undefined;
  scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; const nz = (m.material as THREE.Material).name; if (nz === "Buty") buty = m; else if (nz === "Skarpety") skarpety = m; });
  if (!buty || buty.geometry.userData.korki3d) return false;
  const g = buty.geometry; g.userData.korki3d = true;
  const prof = cholewka(g);
  if (skarpety && !skarpety.geometry.userData.korki3d) { skarpety.geometry.userData.korki3d = true; nakladkaGetra(skarpety.geometry); }
  const sk = buty.skeleton, kosci: Record<string, number> = {}; sk.bones.forEach((b, i) => { kosci[b.name] = i; });
  // kość ball_* w pozycji spoczynkowej (przestrzeń siatki): odwrotność boneInverses × bindMatrixInverse
  const zBall = { [1]: prof[1].zMin + (prof[1].zMax - prof[1].zMin) * 0.7, [-1]: prof[-1].zMin + (prof[-1].zMax - prof[-1].zMin) * 0.7 } as Record<1 | -1, number>;
  for (const [s, st] of [[1, "l"], [-1, "r"]] as const) { const i = kosci["ball_" + st]; if (i == null) continue; const m = new THREE.Matrix4().copy(sk.boneInverses[i]).invert().premultiply(buty.bindMatrixInverse); zBall[s] = new THREE.Vector3().setFromMatrixPosition(m).z; }
  for (const rodzaj of RODZAJE_KORKOW) {
    const pm = new THREE.MeshStandardMaterial({ name: "Podeszwa" }), km = new THREE.MeshStandardMaterial({ name: "Kolki" });
    const m = new THREE.SkinnedMesh(podeszwa(prof, kosci, zBall, rodzaj), [pm, km]);
    m.name = "Korki" + rodzaj; m.userData.rodzajKorkow = rodzaj; m.castShadow = false;
    buty.parent!.add(m); m.bind(sk, buty.bindMatrix);
  }
  return true;
}

// ——— materiały ———
export interface KolorButow { gorna: string; akcent: string; podeszwa: string; kolki: string }
const KONTRA = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#151515" : "#f2f2f2"; };
/** Kolory butów: cholewka (kompletMeczowy), akcent (smuga, zapiętek), podeszwa i kołki — z DNA, jeśli brak. */
export function koloryButow(gorna: string, akcent: string | undefined, rodzaj: RodzajKorkow | null, h: number): KolorButow {
  const ak = akcent ?? KONTRA(gorna);
  const pod = [ak, "#f0f0f0", "#161616", gorna][(h >>> 5) % 4];
  const kol = rodzaj === "SG" ? "#c9cdd3" : rodzaj === "TF" ? new THREE.Color(pod).multiplyScalar(0.8).getStyle() : pod;
  return { gorna, akcent: ak, podeszwa: pod, kolki: kol };
}

const matCache = new Map<string, THREE.Material>();
/** Materiał cholewki (wspólny dla postaci o tych samych kolorach — jeden program shadera). */
export function materialButa(k: KolorButow, lekka: boolean): THREE.Material {
  const klucz = `but|${k.gorna}|${k.akcent}|${k.podeszwa}|${lekka ? 1 : 0}`; let m = matCache.get(klucz);
  if (m) return m;
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const mat = new M({ color: k.gorna }) as THREE.MeshStandardMaterial; if ("roughness" in mat) { mat.roughness = 0.38; mat.metalness = 0; }
  const U = { uAkcent: { value: new THREE.Color(k.akcent) }, uPodeszwa: { value: new THREE.Color(k.podeszwa) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aBut; varying vec3 vBut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBut = aBut;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBut; uniform vec3 uAkcent; uniform vec3 uPodeszwa;").replace("#include <map_fragment>", `#include <map_fragment>
{ float t = vBut.x, h = vBut.y, la = abs(vBut.z); vec3 c = diffuseColor.rgb;
  float smuga = (1.0 - smoothstep(0.045, 0.07, abs(h - (0.6 - 0.62 * (t - 0.3))))) * smoothstep(0.26, 0.32, t) * (1.0 - smoothstep(0.66, 0.72, t)) * smoothstep(0.3, 0.55, la);
  float pieta = (1.0 - smoothstep(0.12, 0.17, t)) * (1.0 - smoothstep(0.5, 0.56, h)) * step(0.02, h);
  float sznur = (1.0 - smoothstep(0.18, 0.26, la)) * smoothstep(0.42, 0.46, t) * (1.0 - smoothstep(0.76, 0.8, t)) * smoothstep(0.58, 0.64, h);
  float kol = smoothstep(0.84, 0.9, h);
  float rant = 1.0 - smoothstep(0.075, 0.1, h);
  c = mix(c, uAkcent, max(smuga, pieta * 0.9));
  c = mix(c, c * 0.62, sznur * (0.45 + 0.55 * step(0.5, fract(t * 26.0))));
  c = mix(c, c * 0.5 + vec3(0.02), kol);
  c = mix(c, uPodeszwa, rant);
  diffuseColor.rgb = c; }`);
  };
  mat.customProgramCacheKey = () => "korki3d-cholewka";
  mat.name = "Buty"; mat.userData.wspolny = true; matCache.set(klucz, mat); return mat;
}
/** Materiały podeszwy i kołków (SG — metal). */
export function materialyPodeszwy(k: KolorButow, rodzaj: RodzajKorkow, lekka: boolean): [THREE.Material, THREE.Material] {
  const klucz = `pod|${k.podeszwa}|${k.kolki}|${rodzaj}|${lekka ? 1 : 0}`; const m = matCache.get(klucz) as unknown as [THREE.Material, THREE.Material] | undefined;
  if (m) return m;
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const p = new M({ color: k.podeszwa }) as THREE.MeshStandardMaterial, kk = new M({ color: k.kolki }) as THREE.MeshStandardMaterial;
  p.side = THREE.DoubleSide; kk.side = THREE.DoubleSide; // spód widoczny z obu stron (kolejność wierzchołków po lustrze)
  if ("roughness" in p) { p.roughness = 0.55; p.metalness = 0; kk.roughness = rodzaj === "SG" ? 0.3 : 0.6; kk.metalness = rodzaj === "SG" ? 0.85 : 0; }
  p.name = "Podeszwa"; kk.name = "Kolki"; p.userData.wspolny = kk.userData.wspolny = true;
  const para: [THREE.Material, THREE.Material] = [p, kk]; matCache.set(klucz, para as unknown as THREE.Material); return para;
}

/** Rodzaj korków dla roli (null — buty bez kołków: sztab, trener, prezes, kibic…; sędziowie i zawodnicy w korkach). */
export function korkiDlaRoli(rola: string | undefined, cywil?: boolean): RodzajKorkow | null {
  if (cywil) return null;
  return !rola || rola === "zawodnik" || rola === "bramkarz" || rola === "junior" || rola === "sedzia" ? "FG" : null;
}
