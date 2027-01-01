// Korki 3D — prawdziwe buty piłkarskie na modelu piłkarza (pilkarzModel: mecz, podgląd stroju 360°, zdjęcie drużyny, obraz postaci).
// Siatka „Buty” z modelu bazowego była stopą z palcami (bose stopy w kolorze buta). Tu, RAZ na wczytany model (geometria wspólna
// dla wszystkich klonów postaci):
//  1. cholewka: palce zalane obwiednią (wypukła „kopyta” noska buta w stożku z punktu w śródstopiu) + wygładzenie Taubina —
//     gładki nosek, bez palców; wagi skóry i morfy zostają (but zgina się na kości ball_*);
//  2. atrybut aBut (t — od pięty do noska, h — wysokość od podeszwy do kołnierza, lat — bok zewnętrzny +/wewnętrzny −) do
//     rysunku cholewki w shaderze: rant podeszwy, zapiętek, znak wymyślonej marki (SDF) i wzór cholewki z generatorKorkow (WzorButa3d), kołnierz z dzianiny;
//  3. podeszwa z kołkami jako osobna siatka skórowana na foot_*/ball_*: warianty FG (lane), SG (wkręty, metal), AG (krótkie,
//     gęste — sztuczna trawa), TF (turfy — drobne ząbki); scena zostawia jeden wariant (kompletMeczowy: nogi.buty.korki);
//  4. getry nachodzą na but: dolna krawędź siatki „Skarpety” (getr/skarpeta nad butem) zjeżdża ~1,3 cm na kołnierz buta.
// Układ modelu: Y w górę, palce w +Z, stopa lewa x > 0 (kości foot_l, ball_l). Kolory: kompletMeczowy (kolekcje bez marek).
import { pora, oddechKroku, petlaPo, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce();
import * as THREE from "three";
import { teksturaLogo } from "./teksturaLogo";
import { oznaczTSL } from "./renderer/zgodnosc"; // P16
import { modelPodeszwy, koloryPodeszwy, type KoloryPodeszwy, type ModelPodeszwy } from "../../engine/generatorKorkow/podeszwaModelu";
import { materialySpodu } from "./podeszwy4k";
import { materialButa4k, podmienButy, podmienButyKroki, spodButa4k } from "./korki4k"; // grafika 4K: nowe kopyto, sznurówki, podeszwy i mapy cholewek

/** IC (2.1.20, futsal — Przepisy Futsalu FIFA, Przepis 4): płaska podeszwa halowa bez kołków (guma niebrudząca), sięga podłoża */
export type RodzajKorkow = "FG" | "SG" | "AG" | "MG" | "TF" | "IC";
export const RODZAJE_KORKOW: RodzajKorkow[] = ["FG", "SG", "AG", "MG", "TF", "IC"];

const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface ProfilStopy { s: 1 | -1; zMin: number; zMax: number; yMin: number; yMax: number; cx: (z: number) => number; pol: (z: number) => number }

/** Profil stopy (bok s): zasięg wzdłuż, środek i połowa szerokości w funkcji z (z wierzchołków przy podeszwie). */
function profil(P: Float32Array, idx: number[], s: 1 | -1, N = 24, polMin = 0.012): ProfilStopy {
  let zMin = 9, zMax = -9, yMin = 9, yMax = -9;
  for (const i of idx) { const y = P[i * 3 + 1], z = P[i * 3 + 2]; zMin = Math.min(zMin, z); zMax = Math.max(zMax, z); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
  const lo = new Array(N).fill(9), hi = new Array(N).fill(-9);
  const kos = (z: number) => Math.max(0, Math.min(N - 1, Math.floor(((z - zMin) / (zMax - zMin)) * N)));
  for (const i of idx) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y > yMin + 0.035) continue; const k = kos(z); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }
  // puste koszyki (końce) — z sąsiadów
  for (let k = 0; k < N; k++) if (lo[k] > 8) { let j = 1; while (j < N && lo[Math.max(0, k - j)] > 8 && lo[Math.min(N - 1, k + j)] > 8) j++; const a = lo[Math.max(0, k - j)] < 8 ? Math.max(0, k - j) : Math.min(N - 1, k + j); lo[k] = lo[a]; hi[k] = hi[a]; }
  const odcz = (tab: (k: number) => number) => (z: number) => { const f = ((z - zMin) / (zMax - zMin)) * N - 0.5, k = Math.max(0, Math.min(N - 2, Math.floor(f))), u = Math.max(0, Math.min(1, f - k)); return tab(k) * (1 - u) + tab(k + 1) * u; };
  return { s, zMin, zMax, yMin, yMax, cx: odcz((k) => (lo[k] + hi[k]) / 2), pol: odcz((k) => Math.max(polMin, (hi[k] - lo[k]) / 2)) };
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
  const p4k = !!g.userData.postac4k; // postać 4K: gęsty obrys (gładka płyta podeszwy, bez kantów)
  const prof = { [1]: profil(U, strony[1], 1, p4k ? 64 : 24, p4k ? 0.003 : 0.012), [-1]: profil(U, strony[-1], -1, p4k ? 64 : 24, p4k ? 0.003 : 0.012) } as Record<1 | -1, ProfilStopy>;
  // sąsiedztwo (spawane)
  const sas: Set<number>[] = Array.from({ length: nU }, () => new Set<number>());
  const ind = g.index ? (g.index.array as ArrayLike<number>) : null, nt = ind ? ind.length / 3 : n / 3;
  for (let t = 0; t < nt; t++) { const v = [0, 1, 2].map((k) => u[ind ? ind[t * 3 + k] : t * 3 + k]); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) sas[v[a]].add(v[b]); }
  const kopyto4k = !!g.userData.postac4k; // 2.1.20: postać 4K — kopyto korka gotowe z generatora (płaskie, niskie); bez przebudowy noska
  if (!kopyto4k) for (const s of [1, -1] as const) {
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
  if (!kopyto4k) for (const s of [1, -1] as const) { const pr = prof[s], L = pr.zMax - pr.zMin;
    for (const j of strony[s]) { const z = U[j * 3 + 2], f = sst(pr.zMin + L * 0.66, pr.zMax, z); if (f <= 0) continue; const y = U[j * 3 + 1];
      U[j * 3 + 1] = pr.yMin + (y - pr.yMin) * (1 - 0.24 * f) + 0.004 * f * f; } }
  // kołnierz buta pod getrem: górne ~1,5 cm cholewki lekko zwężone i obniżone (krawędź getra leży na bucie, bez przebić)
  // (postać 4K: kołnierz już obejmuje skarpetę z zewnątrz — skarpeta wchodzi do buta; bez zwężania)
  if (!kopyto4k) for (const s of [1, -1] as const) { const pr = prof[s]; let cx = 0, cz = 0, m = 0;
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
  if (rodzaj === "IC") return { kolki: [], r1: 0, r2: 0, h: 0, seg: 4 }; // hala: bez kołków
  if (rodzaj === "SG") return { kolki: [[0.6, -0.6], [0.6, 0.6], [0.82, -0.5], [0.82, 0.5], [0.12, -0.5], [0.12, 0.5]], r1: 0.0068, r2: 0.0056, h: 0.012, seg: 10 };
  if (rodzaj === "AG") { const k: Kolek[] = []; for (const t of [0.56, 0.66, 0.76, 0.86]) for (const l of [-0.62, 0, 0.62]) k.push([t, l * (t > 0.8 ? 0.8 : 1)]); k.push([0.1, -0.5], [0.1, 0.5], [0.2, -0.55], [0.2, 0.55], [0.15, 0]); return { kolki: k, r1: 0.0045, r2: 0.0036, h: 0.0075, seg: 8 }; }
  if (rodzaj === "TF") { const k: Kolek[] = []; for (let t = 0.05; t < 0.96; t += 0.068) { if (t > 0.3 && t < 0.46) continue; const sz = t > 0.86 ? 0.45 : 0.72; for (let l = -sz; l <= sz + 1e-6; l += 0.24) k.push([t, l]); } return { kolki: k, r1: 0.0028, r2: 0.0022, h: 0.0035, seg: 4 }; }
  return { kolki: [[0.58, -0.64], [0.58, 0.64], [0.73, -0.66], [0.73, 0.66], [0.87, -0.42], [0.87, 0.42], [0.66, 0], [0.08, -0.5], [0.08, 0.5], [0.22, -0.56], [0.22, 0.56]], r1: 0.0056, r2: 0.0042, h: 0.0105, seg: 8 };
}

/** Podeszwa z kołkami (oba buty) — geometria skórowana na foot_* / ball_*; grupy: 0 podeszwa, 1 kołki. */
function podeszwa(prof: Record<1 | -1, ProfilStopy>, kosci: Record<string, number>, zBall: Record<1 | -1, number>, rodzaj: RodzajKorkow, cienka = false): THREE.BufferGeometry {
  const pos: number[] = [], si: number[] = [], sw: number[] = [], ind: number[] = [], indK: number[] = [];
  const v = (x: number, y: number, z: number, s: 1 | -1) => {
    const w = sst(zBall[s] - 0.035, zBall[s] + 0.01, z), st = s > 0 ? "l" : "r";
    pos.push(x, y, z); si.push(kosci["foot_" + st] ?? 0, kosci["ball_" + st] ?? 0, 0, 0); sw.push(1 - w, w, 0, 0); return pos.length / 3 - 1;
  };
  const N = cienka ? 72 : 18;
  for (const s of [1, -1] as const) {
    const pr = prof[s], L = pr.zMax - pr.zMin, yG = pr.yMin + (cienka ? 0.003 : 0.012), yD = pr.yMin - (rodzaj === "IC" ? 0.0158 : cienka ? 0.0035 : 0.0055); // postać 4K: cienka płyta jak w korkach FG (~1 cm z rantem)
    // obrys: N przekrojów (zaokrąglone końce), krawędź górna 1,5 mm, dolna 2,5 mm poza cholewką (widoczny rant)
    const obrys = (wyp: number) => { const lewa: [number, number][] = [], prawa: [number, number][] = [];
      for (let k = 0; k <= N; k++) { const t = k / N, z = pr.zMin + 0.004 + t * (L - 0.008), kon = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t - 0.5) * 2, 6))), pw = cienka ? pr.pol(z) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t - 0.5) * 2, 8)), 0.25) + wyp : pr.pol(z) * (0.25 + 0.75 * kon) + wyp; // 4K: obrys z kopyta, końce zaokrąglone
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
    const u00 = uklad(rodzaj), u0 = cienka ? { ...u00, h: u00.h * 1.18, r1: u00.r1 * 1.08, r2: u00.r2 * 0.8, seg: Math.max(u00.seg, 12) } : u00; // 4K: kołki 12–14 mm, stożkowe (FG/SG)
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
  scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; const nz = (m.material as THREE.Material).name; if ((m.geometry.userData.lod ?? 0) !== 0) return; /* 2.1.20: poziomy LOD bez własnej podeszwy */ if (nz === "Buty") buty = m; else if (nz === "Skarpety") skarpety = m; });
  if (!buty || buty.geometry.userData.korki3d) return false;
  const g = buty.geometry; g.userData.korki3d = true;
  const prof = cholewka(g);
  if (skarpety && !skarpety.geometry.userData.korki3d) { skarpety.geometry.userData.korki3d = true; if (!g.userData.postac4k) nakladkaGetra(skarpety.geometry); } // postać 4K: skarpeta wchodzi DO buta (bez nakładki na kołnierz)
  const sk = buty.skeleton, kosci: Record<string, number> = {}; sk.bones.forEach((b, i) => { kosci[b.name] = i; });
  // kość ball_* w pozycji spoczynkowej (przestrzeń siatki): odwrotność boneInverses × bindMatrixInverse
  const zBall = { [1]: prof[1].zMin + (prof[1].zMax - prof[1].zMin) * 0.7, [-1]: prof[-1].zMin + (prof[-1].zMax - prof[-1].zMin) * 0.7 } as Record<1 | -1, number>;
  for (const [s, st] of [[1, "l"], [-1, "r"]] as const) { const i = kosci["ball_" + st]; if (i == null) continue; const m = new THREE.Matrix4().copy(sk.boneInverses[i]).invert().premultiply(buty.bindMatrixInverse); zBall[s] = new THREE.Vector3().setFromMatrixPosition(m).z; }
  if (g.userData.postac4k) { try { if (podmienButy(scena, buty, kosci, zBall[1], RODZAJE_KORKOW)) return true; } catch (e) { console.warn("[korki4k] nowe buty nie weszły — zostają dawne", e); } }
  for (const rodzaj of RODZAJE_KORKOW) {
    const pm = new THREE.MeshStandardMaterial({ name: "Podeszwa" }), km = new THREE.MeshStandardMaterial({ name: "Kolki" });
    const m = new THREE.SkinnedMesh(podeszwa(prof, kosci, zBall, rodzaj, !!g.userData.postac4k), [pm, km]);
    m.name = "Korki" + rodzaj; m.userData.rodzajKorkow = rodzaj; m.castShadow = false;
    buty.parent!.add(m); m.bind(sk, buty.bindMatrix);
  }
  return true;
}
/** przebudujButy w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function przebudujButyKroki(scena: THREE.Object3D): Promise<boolean> {
  let buty: THREE.SkinnedMesh | undefined, skarpety: THREE.SkinnedMesh | undefined;
  if (pora()) await oddechKroku(); scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; const nz = (m.material as THREE.Material).name; if ((m.geometry.userData.lod ?? 0) !== 0) return; /* 2.1.20: poziomy LOD bez własnej podeszwy */ if (nz === "Buty") buty = m; else if (nz === "Skarpety") skarpety = m; });
  if (pora()) await oddechKroku(); if (!buty || buty.geometry.userData.korki3d) return false;
  if (pora()) await oddechKroku(); const g = buty.geometry; if (pora()) await oddechKroku(); g.userData.korki3d = true;
  if (pora()) await oddechKroku(); const prof = cholewka(g);
  if (pora()) await oddechKroku(); if (skarpety && !skarpety.geometry.userData.korki3d) { if (pora()) await oddechKroku(); skarpety.geometry.userData.korki3d = true; if (pora()) await oddechKroku(); if (!g.userData.postac4k) nakladkaGetra(skarpety.geometry); } // postać 4K: skarpeta wchodzi DO buta (bez nakładki na kołnierz)
  if (pora()) await oddechKroku(); const sk = buty.skeleton, kosci: Record<string, number> = {}; if (pora()) await oddechKroku(); (await petlaPo(sk.bones, (b, i) => { kosci[b.name] = i; }, kL0_));
  // kość ball_* w pozycji spoczynkowej (przestrzeń siatki): odwrotność boneInverses × bindMatrixInverse
  if (pora()) await oddechKroku(); const zBall = { [1]: prof[1].zMin + (prof[1].zMax - prof[1].zMin) * 0.7, [-1]: prof[-1].zMin + (prof[-1].zMax - prof[-1].zMin) * 0.7 } as Record<1 | -1, number>;
  if (pora()) await oddechKroku(); for (const [s, st] of [[1, "l"], [-1, "r"]] as const) { if (poraP(kL3_)) await oddechKroku();  const i = kosci["ball_" + st]; if (i == null) continue; if (poraP(kL1_)) await oddechKroku(); const m = new THREE.Matrix4().copy(sk.boneInverses[i]).invert().premultiply(buty.bindMatrixInverse); if (poraP(kL2_)) await oddechKroku(); zBall[s] = new THREE.Vector3().setFromMatrixPosition(m).z; }
  if (pora()) await oddechKroku(); if (g.userData.postac4k) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); if ((await podmienButyKroki(scena, buty, kosci, zBall[1], RODZAJE_KORKOW))) return true; } catch (e) { if (pora()) await oddechKroku(); console.warn("[korki4k] nowe buty nie weszły — zostają dawne", e); } }
  if (pora()) await oddechKroku(); for (const rodzaj of RODZAJE_KORKOW) { if (poraP(kL7_)) await oddechKroku(); 
    const pm = new THREE.MeshStandardMaterial({ name: "Podeszwa" }), km = new THREE.MeshStandardMaterial({ name: "Kolki" });
    if (poraP(kL4_)) await oddechKroku(); const m = new THREE.SkinnedMesh(podeszwa(prof, kosci, zBall, rodzaj, !!g.userData.postac4k), [pm, km]);
    m.name = "Korki" + rodzaj; m.userData.rodzajKorkow = rodzaj; m.castShadow = false;
    if (poraP(kL5_)) await oddechKroku(); buty.parent!.add(m); if (poraP(kL6_)) await oddechKroku(); m.bind(sk, buty.bindMatrix);
  }
  if (pora()) await oddechKroku(); return true;
}

// ——— materiały ———
/** Wygląd butów z generatora korków (engine/generatorKorkow: wzorButa3d) — znak marki, wzór cholewki, krój, zużycie. */
export interface WzorButa3d { /** właściciel pary: hala bierze jego halówki (generatorKorkow.halowkiOsoby) */ id?: string; /** podeszwa: ziarno modelu (układ kołków, bieżnik), ziarno pary i spód z generatora (kolory), para stonowana */ spod?: { model: string; para: string; podeszwa: string; stonowana: boolean }; /** but ze skarpetą (też bez sznurówek) */ skarpeta?: boolean; znak: number; pelny: boolean; wzor: number; sila: number; kroj: number; kolnierz: string; znakKolor: string; drugi: string; zuzycie: number; sygnowana: boolean; /** 1.6.3 */ logo?: string; sznurowki?: string; wykonczenie?: number; /** grafika 4K: materiał cholewki z danych pary — 0 syntetyk, 1 dzianina, 2 skóra, 3 skóra „kangurza” */ material?: number; /** kategoria linii (KATEGORIE_LINII) — bryła buta 3D */ linia?: number }
export interface KolorButow { gorna: string; akcent: string; podeszwa: string; kolki: string; wzor?: WzorButa3d; /** podeszwa pary — halówka (IC) ma zamszowy nosek i gumowy spód */ rodzaj?: RodzajKorkow | null; /** podeszwa modelu i jej kolory (podeszwy4k) */ spod?: { model: ModelPodeszwy; kolory: KoloryPodeszwy }; /** but cywilny albo służbowy: jednobarwny, bez kontrastowych nakładek */ cywil?: boolean }
const KONTRA = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#151515" : "#f2f2f2"; };
/** Kolory butów: cholewka (kompletMeczowy), akcent (smuga, zapiętek), podeszwa i kołki — z DNA, jeśli brak; `wzor` — generator korków. */
export function koloryButow(gorna: string, akcent: string | undefined, rodzaj: RodzajKorkow | null, h: number, wzor?: WzorButa3d): KolorButow {
  const ak = akcent ?? KONTRA(gorna);
  // płyta zawsze odcina się od cholewki; hala — guma karmelowa, biała albo „lodowa” wg kategorii linii (bez czarnej, brudzącej parkiet)
  const jas = (c: string) => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.59 + q.b * 0.11; }, los = [ak, "#f0f0f0", "#161616", ak][(h >>> 5) % 4], pod = rodzaj === "IC" ? (["#dfe7e8", "#f1eee6", "#b37a45", "#c08d58", "#a9713f", "#c79a63", "#f1eee6"][wzor?.linia ?? h % 5] ?? "#c08d58") : Math.abs(jas(los) - jas(gorna)) < 0.1 ? (jas(gorna) > 0.3 ? "#17181b" : "#eceef0") : los;
  const kol = rodzaj === "SG" ? "#c9cdd3" : rodzaj === "TF" ? new THREE.Color(ak).multiplyScalar(0.8).getStyle() : rodzaj === "AG" || rodzaj === "MG" ? (jas(ak) > 0.02 && ak !== pod ? ak : pod) : pod;
  if (wzor?.spod && rodzaj) { const kolory = koloryPodeszwy({ ziarno: wzor.spod.para, baza: gorna, akcent: ak, podeszwa: wzor.spod.podeszwa, rodzaj, stonowana: wzor.spod.stonowana }); return { gorna, akcent: ak, podeszwa: kolory.plyta, kolki: kolory.kolki, wzor, rodzaj, spod: { model: modelPodeszwy(wzor.spod.model, rodzaj), kolory } }; }
  return { gorna, akcent: ak, podeszwa: rodzaj === "TF" ? (jas(gorna) > 0.75 ? "#d9dce0" : "#f0f0ee") : pod, kolki: kol, wzor, rodzaj };
}

/** Kształty znaków marek (SDF, p w [-1,1]) — kolejność jak ZNAKI w generatorKorkow/marki.ts; wyłącznie proste figury. */
const GLSL_ZNAK = `
float k3Box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float k3Seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float k3Hex(vec2 p, float r) { const vec3 k = vec3(-0.866025404, 0.5, 0.577350269); p = abs(p); p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy; p -= vec2(clamp(p.x, -k.z * r, k.z * r), r); return length(p) * sign(p.y); }
float k3Star(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994, -0.587785252); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
float k3Tri(vec2 p, float r) { const float k = 1.732050808; p.x = abs(p.x) - r; p.y = p.y + r / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
float k3Znak(vec2 p, float z, float pelny) {
  float d = 1.0;
  if (z < 0.5) d = pelny > 0.5 ? length(p) - 0.78 : abs(length(p) - 0.6) - 0.17;
  else if (z < 1.5) d = k3Hex(p, 0.72);
  else if (z < 2.5) d = k3Star(p, 0.92, 0.45);
  else if (z < 3.5) d = min(min(k3Seg(p, vec2(-0.35, 0.85), vec2(0.15, 0.05)), k3Seg(p, vec2(0.15, 0.05), vec2(-0.15, -0.05))), k3Seg(p, vec2(-0.15, -0.05), vec2(0.35, -0.85))) - 0.16;
  else if (z < 4.5) d = max(length(p) - 0.82, -(length(p - vec2(0.36, 0.18)) - 0.66));
  else if (z < 5.5) d = min(k3Box(p, vec2(0.78, 0.22)), k3Box(p, vec2(0.22, 0.78)));
  else if (z < 6.5) d = min(min(length(p - vec2(0.0, 0.5)) - 0.27, length(p - vec2(-0.48, -0.32)) - 0.27), length(p - vec2(0.48, -0.32)) - 0.27);
  else if (z < 7.5) d = min(k3Box(p - vec2(-0.2, 0.2), vec2(0.42)), k3Box(p - vec2(0.24, -0.24), vec2(0.42)));
  else d = k3Tri(p, 0.8);
  if (pelny < 0.5 && z > 0.5) d = abs(d) - 0.1; // znak konturowy
  return d;
}
float k3Szum(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5453), c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5453), e = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5453); return mix(mix(a, b, f.x), mix(c, e, f.x), f.y); }
`;

const matCache = new Map<string, THREE.Material>();
/** Materiał cholewki — jeden program shadera dla wszystkich postaci (customProgramCacheKey), różnice w uniformach:
 *  znak marki (SDF na obu bokach i mały na pięcie), wzór cholewki, krój (kołnierz-skarpeta, bez sznurówek, boczne sznurowanie),
 *  zużycie (przetarcia noska, srebrna taśma przy „sklejonych”). Materiał wspólny dla identycznych butów (cache po kluczu). */
export function materialButa(k: KolorButow, lekka: boolean, k4 = false, but4k = false): THREE.Material {
  if (but4k) return materialButa4k(k, GLSL_ZNAK, lekka);
  const w = k.wzor;
  const klucz = `but${k4 ? "4k" : ""}|${k.gorna}|${k.akcent}|${k.podeszwa}|${lekka ? 1 : 0}|${w ? `${w.znak}${w.pelny ? 1 : 0}|${w.wzor}|${w.sila.toFixed(2)}|${w.kroj}|${w.kolnierz}|${w.znakKolor}|${w.drugi}|${w.zuzycie.toFixed(1)}|${w.logo ?? ""}|${w.sznurowki ?? ""}|${w.wykonczenie ?? 0}` : "-"}`; let m = matCache.get(klucz);
  if (m) return m;
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const mat = new M({ color: k.gorna }) as THREE.MeshStandardMaterial; if ("roughness" in mat) { const wk = w?.wykonczenie ?? 0; mat.roughness = [0.5, 0.26, 0.3, 0.32][wk] ?? 0.38; mat.metalness = wk === 2 ? 0.35 : 0; }
  const U = {
    uAkcent: { value: new THREE.Color(k.akcent) }, uPodeszwa: { value: new THREE.Color(k.podeszwa) },
    uDrugi: { value: new THREE.Color(w?.drugi ?? k.akcent) }, uZnakK: { value: new THREE.Color(w?.znakKolor ?? k.akcent) }, uKolnierz: { value: new THREE.Color(w?.kolnierz ?? k.gorna) },
    uP: { value: new THREE.Vector4(w ? w.znak : -1, w?.pelny ? 1 : 0, w ? w.wzor : 0, w ? w.kroj : 0) }, uP2: { value: new THREE.Vector4(w?.sila ?? 0, w?.zuzycie ?? 0, w ? 1 : 0, w?.logo ? 1 : 0) },
    uLogo: { value: teksturaLogo(w?.logo) }, uSzn: { value: new THREE.Color(w?.sznurowki ?? k.gorna) }, uSznJ: { value: w?.sznurowki ? 1 : 0 },
    uK4: { value: k4 ? 1 : 0 }, // 2.1.20 (sesja 5): postać 4K — bez okrągłej plakietki marki; marka jako smuga na boku (jak w prawdziwych korkach)
  };
  oznaczTSL(mat, "buty", U); // P16: port WebGPU (cholewka, pięta, podeszwa)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aBut; varying vec3 vBut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBut = aBut;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBut; uniform vec3 uAkcent; uniform vec3 uPodeszwa; uniform vec3 uDrugi; uniform vec3 uZnakK; uniform vec3 uKolnierz; uniform vec4 uP; uniform vec4 uP2; uniform sampler2D uLogo; uniform vec3 uSzn; uniform float uSznJ; uniform float uK4;" + GLSL_ZNAK).replace("#include <map_fragment>", `#include <map_fragment>
{ float t = vBut.x, h = vBut.y, la = abs(vBut.z); vec3 c = diffuseColor.rgb; float wz = uP.z, kr = uP.w, sila = uP2.x, zu = uP2.y, gen = uP2.z;
  // wzór cholewki (gradient, kropki, plaster, poziomice, marmur, prążki dzianiny, szachownica)
  float wm = 0.0;
  if (wz > 0.5 && wz < 1.5) wm = smoothstep(0.25, 0.95, t);
  else if (wz < 2.5 && wz > 1.5) { vec2 q = vec2(t * 46.0, h * 15.0); vec2 f = fract(q) - 0.5; wm = 1.0 - smoothstep(0.18 + 0.22 * t, 0.24 + 0.22 * t, length(f)); }
  else if (wz < 3.5 && wz > 2.5) { vec2 q = vec2(t * 30.0, h * 11.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = abs(fract(q) - 0.5); wm = smoothstep(0.38, 0.46, max(f.x * 1.15, f.y)); }
  else if (wz < 4.5 && wz > 3.5) { float n = k3Szum(vec2(t * 7.0, h * 4.0 + la * 2.0)) * 6.0; wm = 1.0 - smoothstep(0.06, 0.14, abs(fract(n) - 0.5)); }
  else if (wz < 5.5 && wz > 4.5) { float n = k3Szum(vec2(t * 5.0 + k3Szum(vec2(h * 6.0, t * 3.0)) * 2.0, h * 3.0)); wm = smoothstep(0.55, 0.7, n) * (1.0 - smoothstep(0.7, 0.85, n)) * 2.0; }
  else if (wz < 6.5 && wz > 5.5) wm = 0.22 * step(0.5, fract(h * 48.0)); // prążki dzianiny — delikatne (nie pasy)
  else if (wz > 6.5) wm = step(0.5, fract(t * 34.0)) == step(0.5, fract(h * 12.0)) ? 1.0 : 0.0;
  c = mix(c, uDrugi, clamp(wm, 0.0, 1.0) * sila * step(0.1, h));
  float smuga = (1.0 - smoothstep(0.045, 0.07, abs(h - (0.6 - 0.62 * (t - 0.3))))) * smoothstep(0.26, 0.32, t) * (1.0 - smoothstep(0.66, 0.72, t)) * smoothstep(0.3, 0.55, la) * max(1.0 - gen, uK4);
  float pieta = (1.0 - smoothstep(0.12, 0.17, t)) * (1.0 - smoothstep(0.5, 0.56, h)) * step(0.02, h);
  float bezSz = step(1.5, kr) * (1.0 - step(2.5, kr)), bok = step(2.5, kr);
  float laS = abs(vBut.z - bok * 0.38);
  float sznur = (1.0 - bezSz) * (1.0 - smoothstep(0.18, 0.26, laS)) * smoothstep(0.42, 0.46, t) * (1.0 - smoothstep(0.76, 0.8, t)) * smoothstep(0.58, 0.64, h);
  float kol = kr > 0.5 && kr < 1.5 ? smoothstep(0.7, 0.75, h) : smoothstep(0.84, 0.9, h);
  float rant = 1.0 - smoothstep(0.075, 0.1, h);
  c = mix(c, uAkcent, max(smuga, pieta * 0.9));
  c = mix(c, mix(c * 0.62, uSzn * 0.92, uSznJ), sznur * (0.45 + 0.55 * step(0.5, fract(t * 26.0)))); // sznurówki w kolorze pary (1.6.3)
  c = mix(c, gen > 0.5 ? uKolnierz * 0.85 : c * 0.5 + vec3(0.02), kol);
  // znak marki: na obu bokach (zewnętrzny większy) i mały na pięcie
  if (uP.x > -0.5 && uK4 < 0.5) {
    float zew = step(0.0, vBut.z);
    vec2 p = vec2((t - (zew > 0.5 ? 0.5 : 0.48)) / (zew > 0.5 ? 0.075 : 0.06), (h - 0.4) / (zew > 0.5 ? 0.15 : 0.12));
    vec2 pp = vec2(vBut.z / 0.32, (h - 0.62) / 0.11);
    float znak, zp;
    if (uP2.w > 0.5) { // logo marki (tekstura alfa): duże na boku, małe na pięcie; strona wewnętrzna — lustro, by znak nie był odwrócony
      vec2 q = vec2((t - 0.47) / 0.12, (h - 0.42) / 0.25); vec2 uv = vec2(zew > 0.5 ? q.x : -q.x, q.y) * 0.5 + 0.5;
      float wn = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
      znak = texture2D(uLogo, uv).a * wn * smoothstep(0.42, 0.62, la);
      vec2 uvp = vec2(pp.x * 0.62, (h - 0.6) / 0.24) * 0.5 + 0.5;
      zp = texture2D(uLogo, uvp).a * step(0.0, uvp.y) * step(uvp.y, 1.0) * step(abs(pp.x), 0.8) * (1.0 - smoothstep(0.035, 0.06, t));
    } else {
      float d = k3Znak(p, uP.x, uP.y); znak = (1.0 - smoothstep(0.0, 0.09, d)) * smoothstep(0.42, 0.62, la);
      zp = (1.0 - smoothstep(0.0, 0.12, k3Znak(pp, uP.x, uP.y))) * (1.0 - smoothstep(0.035, 0.06, t));
    }
    c = mix(c, uZnakK, max(znak, zp));
  }
  c = mix(c, uPodeszwa, rant);
  // zużycie: przetarcia noska i boków, „sklejone” — srebrna taśma przy nosku
  float brud = zu * smoothstep(0.78, 0.98, t) * (0.4 + 0.6 * k3Szum(vec2(t * 40.0, h * 20.0 + la * 9.0))) * (1.0 - smoothstep(0.35, 0.6, h));
  c = mix(c, c * 0.55 + vec3(0.08, 0.07, 0.05), brud * 0.8);
  float tasma = step(0.85, zu) * (1.0 - smoothstep(0.012, 0.02, abs(t - 0.9))) * (1.0 - smoothstep(0.3, 0.36, h));
  c = mix(c, vec3(0.72, 0.73, 0.75), tasma);
  diffuseColor.rgb = c; }`);
  };
  mat.customProgramCacheKey = () => "korki3d-cholewka-4";
  mat.name = "Buty"; mat.userData.wspolny = true; matCache.set(klucz, mat); return mat;
}
/** Materiały podeszwy i kołków (SG — metal). */
export function materialyPodeszwy(k: KolorButow, rodzaj: RodzajKorkow, lekka: boolean): [THREE.Material, THREE.Material] {
  if (k.spod) return materialySpodu(k.spod.model, k.spod.kolory, k.gorna, lekka);
  const klucz = `pod|${k.podeszwa}|${k.kolki}|${rodzaj}|${lekka ? 1 : 0}`; const m = matCache.get(klucz) as unknown as [THREE.Material, THREE.Material] | undefined;
  if (m) return m;
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const p = new M({ color: k.podeszwa }) as THREE.MeshStandardMaterial, kk = new M({ color: k.kolki }) as THREE.MeshStandardMaterial;
  p.side = THREE.DoubleSide; kk.side = THREE.DoubleSide; // spód widoczny z obu stron (kolejność wierzchołków po lustrze)
  if ("roughness" in p) { p.roughness = 0.55; p.metalness = 0; kk.roughness = rodzaj === "SG" ? 0.3 : 0.6; if (rodzaj === "IC") p.roughness = 0.85; /* guma halowa — matowa */ kk.metalness = rodzaj === "SG" ? 0.85 : 0; }
  if (!lekka) spodButa4k(p, rodzaj, k.kolki); if ("roughness" in p && rodzaj !== "IC" && rodzaj !== "TF") p.roughness = 0.34; // płyta z twardego tworzywa — lekki połysk
  p.name = "Podeszwa"; kk.name = "Kolki"; p.userData.wspolny = kk.userData.wspolny = true;
  const para: [THREE.Material, THREE.Material] = [p, kk]; matCache.set(klucz, para as unknown as THREE.Material); return para;
}

/** Rodzaj korków dla roli (null — buty bez kołków: sztab, trener, prezes, kibic…; sędziowie i zawodnicy w korkach). */
export function korkiDlaRoli(rola: string | undefined, cywil?: boolean): RodzajKorkow | null {
  if (cywil) return null;
  return !rola || rola === "zawodnik" || rola === "bramkarz" || rola === "junior" || rola === "sedzia" ? "FG" : null;
}
