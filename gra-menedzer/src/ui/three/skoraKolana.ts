// 2.1.27 [postac] (G135 cz. 4, „jeden zawodnik do końca”): zagęszczenie skóry kolana postaci 4K.
// Skóra modelu pod dawnym getrem (0,45–0,53 m) miała kilkanaście wierzchołków na pas — była zawsze zakryta. Żeby brzeg getra
// „do kolana” mógł zejść pod rzepkę (odsłonięta skóra nad nim), w pasie KOLANO_OD–KOLANO_DO dzielimy krawędzie dłuższe niż
// MAX_KRAWEDZ (do 3 przebiegów). Decyzja o podziale zapada dla KRAWĘDZI (oba końce w pasie, długość), więc trójkąty po obu
// stronach — także przez szwy UV (te same położenia, inne indeksy) — dzielą ją tak samo: bez szczelin i T-złączy.
// Nowy wierzchołek: środek krzywej PN (normalne zespawane po położeniu) — skóra się wygładza, a nie tylko gęstnieje; UV,
// wagi kości (4 największe) i wszystkie delty morfów (budowa z DNA) interpolowane. Stare wierzchołki i ich kolejność bez zmian
// (indeksy używane gdzie indziej zostają ważne). Tylko siatka LOD 0 („Skora” bez atrybutu _czesc) — dalekie LOD-y bez zmian.
import { pora, oddechKroku, poraP, miejsce, petlaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce();
import * as THREE from "three";

export const KOLANO_OD = 0.42, KOLANO_DO = 0.56;
const GLOWA_KRAWEDZ = 0.0085, MAX_KRAWEDZ = 0.012, PRZEBIEGI = 3, X_NOGI = 0.3;
const GOTOWE = new WeakSet<THREE.BufferGeometry>();

/** Grafika 4K (E6): palce dłoni — krawędzie do 11 mm między pierścieniami dawały w zgięciu kanciasty obrys; jeden podział po krzywej PN tam, gdzie prowadzą kości palców (2 dłonie: 3647 → ok. 6400 punktów, raz na wspólną geometrię). */
function zageszczPalce(korzen: THREE.Object3D): void {
  korzen.traverse((o) => { const m = o as THREE.SkinnedMesh, g = m.geometry; if (!m.isSkinnedMesh || (m.material as THREE.Material | undefined)?.name !== "Dlonie" || GOTOWE.has(g) || !g.getIndex()) return; GOTOWE.add(g);
    const P = g.getAttribute("position"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), palec = m.skeleton.bones.map((b) => /^(thumb|index|middle|ring|pinky)_0[123]_/.test(b.name)), kl = (x: number, y: number, z: number) => `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`, S = new Set<string>();
    for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (palec[SI.getComponent(i, k)]) w += SW.getComponent(i, k); if (w > 0.3) S.add(kl(P.getX(i), P.getY(i), P.getZ(i))); }
    zageszczObszar(g, (x, y, z) => S.has(kl(x, y, z)), 0.006, 1); zageszczObszar(g, przyNadgarstku, 0.0075, 2); g.computeBoundingBox(); g.computeBoundingSphere(); });
  // nadgarstek: przedramię i dłoń stykają się krawędziami, więc obie części dzielą je tak samo (bez szczeliny); kanciasty zarys i ostra fałda w zgięciu znikają
  korzen.traverse((o) => { const m = o as THREE.SkinnedMesh, g = m.geometry; if (!m.isSkinnedMesh || (m.material as THREE.Material | undefined)?.name !== "Przedramie" || GOTOWE.has(g) || !g.getIndex()) return; GOTOWE.add(g); zageszczObszar(g, przyNadgarstku, 0.0075, 2); g.computeBoundingBox(); g.computeBoundingSphere(); });
}
/** Od 5 cm nad nadgarstkiem do nasady palców (położenie spoczynkowe; oś ręki od łokcia do nadgarstka). */
const przyNadgarstku = (x: number, y: number, z: number): boolean => { const s = (Math.abs(x) - 0.556) * 0.5064 - (y - 1.17) * 0.4816 + (z - 0.223) * 0.7153; return Math.abs(x) > 0.45 && s > -0.05 && s < 0.075; };
/** Zagęszcza skórę kolana we wspólnej geometrii modelu (raz). Zwraca liczbę dodanych wierzchołków. */
export function zageszczSkoreKolana(korzen: THREE.Object3D): number {
  zageszczPalce(korzen); let sk: THREE.Mesh | undefined;
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!sk && m.isMesh && (m as THREE.SkinnedMesh).isSkinnedMesh && (m.material as THREE.Material | undefined)?.name === "Skora" && !m.geometry.getAttribute("_czesc")) sk = m; });
  const g = sk?.geometry; if (!g || GOTOWE.has(g) || !g.getIndex()) return 0;
  GOTOWE.add(g);
  const start = g.getAttribute("position").count;
  zageszczObszar(g, (x, y) => y >= KOLANO_OD && y <= KOLANO_DO && Math.abs(x) < X_NOGI, MAX_KRAWEDZ, PRZEBIEGI);
  // grafika 4K: szyja i czaszka — krawędzie 15–36 mm dawały kanciasty obrys głowy (łysi, krótkie włosy) w zbliżeniu; twarz jest już gęsta
  zageszczObszar(g, (x, y, z) => y > 1.555 && Math.abs(x) < 0.15 && !(z > 0.115 && y < 1.80), GLOWA_KRAWEDZ, PRZEBIEGI);
  { const st = (p: number, k: number, v: number) => { const u = Math.max(0, Math.min(1, (v - p) / (k - p))); return u * u * (3 - 2 * u); };
    wygladzNormalne(g, (x, y, z) => st(1.575, 1.61, y) * st(1.81, 1.755, y) * st(0.05, 0.02, z) * st(0.086, 0.07, Math.abs(x)), 10); } // kark i potylica: światło z rzadkiej siatki rysowało pod linią włosów kanciastą literę V
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g.getAttribute("position").count - start;
}
/** zageszczSkoreKolana w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zageszczSkoreKolanaKroki(korzen: THREE.Object3D): Promise<number> {
  zageszczPalce(korzen); if (pora()) await oddechKroku(); let sk: THREE.Mesh | undefined;
  if (pora()) await oddechKroku(); korzen.traverse((o) => { const m = o as THREE.Mesh; if (!sk && m.isMesh && (m as THREE.SkinnedMesh).isSkinnedMesh && (m.material as THREE.Material | undefined)?.name === "Skora" && !m.geometry.getAttribute("_czesc")) sk = m; });
  if (pora()) await oddechKroku(); const g = sk?.geometry; if (pora()) await oddechKroku(); if (!g || GOTOWE.has(g) || !g.getIndex()) return 0;
  if (pora()) await oddechKroku(); GOTOWE.add(g);
  if (pora()) await oddechKroku(); const start = g.getAttribute("position").count;
  if (pora()) await oddechKroku(); (await zageszczObszarKroki(g, (x, y) => y >= KOLANO_OD && y <= KOLANO_DO && Math.abs(x) < X_NOGI, MAX_KRAWEDZ, PRZEBIEGI));
  // grafika 4K: szyja i czaszka — krawędzie 15–36 mm dawały kanciasty obrys głowy (łysi, krótkie włosy) w zbliżeniu; twarz jest już gęsta
  if (pora()) await oddechKroku(); (await zageszczObszarKroki(g, (x, y, z) => y > 1.555 && Math.abs(x) < 0.15 && !(z > 0.115 && y < 1.80), GLOWA_KRAWEDZ, PRZEBIEGI));
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const st = (p: number, k: number, v: number) => { const u = Math.max(0, Math.min(1, (v - p) / (k - p))); return u * u * (3 - 2 * u); };
    if (pora()) await oddechKroku(); wygladzNormalne(g, (x, y, z) => st(1.575, 1.61, y) * st(1.81, 1.755, y) * st(0.05, 0.02, z) * st(0.086, 0.07, Math.abs(x)), 10); } // kark i potylica: światło z rzadkiej siatki rysowało pod linią włosów kanciastą literę V
  if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere();
  if (pora()) await oddechKroku(); return g.getAttribute("position").count - start;
}

/** Wygładza wektory światła (normalne) w obszarze o wadze `waga` 0..1: średnia z sąsiadów po krawędziach, punkty o tym samym położeniu (szwy UV) razem. Kształtu nie rusza. */
function wygladzNormalne(g: THREE.BufferGeometry, waga: (x: number, y: number, z: number) => number, przebiegi: number): void {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), I = g.getIndex()!, id = new Map<string, number>(), nr = new Int32Array(P.count).fill(-1), W: number[] = [], S: number[] = [];
  for (let i = 0; i < P.count; i++) { const w = waga(P.getX(i), P.getY(i), P.getZ(i)); if (w <= 0) continue; const k = `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`; let j = id.get(k); if (j === undefined) { j = W.length; id.set(k, j); W.push(w); S.push(0, 0, 0); } nr[i] = j; S[j * 3] += N.getX(i); S[j * 3 + 1] += N.getY(i); S[j * 3 + 2] += N.getZ(i); }
  const norm = (A: number[]) => { for (let j = 0; j < W.length; j++) { const l = Math.hypot(A[j * 3], A[j * 3 + 1], A[j * 3 + 2]) || 1; A[j * 3] /= l; A[j * 3 + 1] /= l; A[j * 3 + 2] /= l; } }; norm(S);
  const sas = W.map(() => new Set<number>()); for (let t = 0; t < I.count; t += 3) for (let k = 0; k < 3; k++) { const a = nr[I.getX(t + k)], b = nr[I.getX(t + ((k + 1) % 3))]; if (a >= 0 && b >= 0 && a !== b) { sas[a].add(b); sas[b].add(a); } }
  let A = S; for (let p = 0; p < przebiegi; p++) { const B = A.slice(); for (let j = 0; j < W.length; j++) { if (!sas[j].size) continue; let x = 0, y = 0, z = 0; for (const s of sas[j]) { x += A[s * 3]; y += A[s * 3 + 1]; z += A[s * 3 + 2]; } const l = Math.hypot(x, y, z) || 1, w = 0.6 * W[j]; B[j * 3] = A[j * 3] * (1 - w) + (x / l) * w; B[j * 3 + 1] = A[j * 3 + 1] * (1 - w) + (y / l) * w; B[j * 3 + 2] = A[j * 3 + 2] * (1 - w) + (z / l) * w; } norm(B); A = B; }
  for (let i = 0; i < P.count; i++) if (nr[i] >= 0) N.setXYZ(i, A[nr[i] * 3], A[nr[i] * 3 + 1], A[nr[i] * 3 + 2]); N.needsUpdate = true;
}
/** Dzieli krawędzie dłuższe niż `maks`, gdy oba końce leżą w obszarze (położenie spoczynkowe) — po krzywej PN, bez szczelin. Używa jej też twarz (usta i małżowiny: ksztaltTwarzy4k). */
export function zageszczObszar(g: THREE.BufferGeometry, wObszarze: (x: number, y: number, z: number) => boolean, maks: number, przebiegi: number): void {
  for (let p = 0; p < przebiegi; p++) if (!przebieg(g, wObszarze, maks)) break;
}
/** zageszczObszar w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zageszczObszarKroki(g: THREE.BufferGeometry, wObszarze: (x: number, y: number, z: number) => boolean, maks: number, przebiegi: number): Promise<void> {
  for (let p = 0; p < przebiegi; p++) { if (poraP(kL0_)) await oddechKroku(); if (!(await przebiegKroki(g, wObszarze, maks))) break; }
}

function przebieg(g: THREE.BufferGeometry, wObszarze: (x: number, y: number, z: number) => boolean, maks: number): boolean {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), UV = g.getAttribute("uv"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight");
  const morfy = (g.morphAttributes.position ?? []) as (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[];
  const mN = (g.morphAttributes.normal ?? []) as (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[];
  const I = g.getIndex()!, n0 = P.count;
  const wPasie = (i: number) => wObszarze(P.getX(i), P.getY(i), P.getZ(i));
  // normalne zespawane po położeniu (szwy UV)
  const klucz = (i: number) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`;
  const sumN = new Map<string, THREE.Vector3>();
  for (let i = 0; i < n0; i++) { if (!wPasie(i)) continue; const k = klucz(i); (sumN.get(k) ?? sumN.set(k, new THREE.Vector3()).get(k)!).add(new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i))); }
  const nor = (i: number) => (sumN.get(klucz(i)) ?? new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i))).clone().normalize();
  const pos = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i));
  // krawędzie do podziału → indeks nowego wierzchołka
  const ek = (a: number, b: number) => (a < b ? a * 1e6 + b : b * 1e6 + a), srodki = new Map<number, number>(), nowe: [number, number][] = [];
  const tri = I.count / 3;
  for (let t = 0; t < tri; t++) for (let k = 0; k < 3; k++) {
    const a = I.getX(t * 3 + k), b = I.getX(t * 3 + ((k + 1) % 3)), q = ek(a, b);
    if (srodki.has(q) || !wPasie(a) || !wPasie(b) || pos(a).distanceTo(pos(b)) <= maks) continue;
    srodki.set(q, n0 + nowe.length); nowe.push([a, b]);
  }
  if (!nowe.length) return false;
  const n1 = n0 + nowe.length;
  const kop = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, c: number, Typ: { new (n: number): ArrayLike<number> & { [i: number]: number } } = Float32Array as never) => {
    const o = new Typ(n1 * c); for (let i = 0; i < n0; i++) for (let j = 0; j < c; j++) o[i * c + j] = a.getComponent(i, j); return o; };
  const oP = kop(P, 3) as Float32Array, oN = kop(N, 3) as Float32Array, oUV = UV ? (kop(UV, 2) as Float32Array) : null;
  const oSI = kop(SI, 4, (SI.array.constructor as never) ?? Uint16Array), oSW = kop(SW, 4) as Float32Array;
  const oM = morfy.map((m) => kop(m, 3) as Float32Array), oMN = mN.map((m) => kop(m, 3) as Float32Array);
  nowe.forEach(([a, b], k) => {
    const i = n0 + k, A = pos(a), B = pos(b), Na = nor(a), Nb = nor(b);
    // środek krzywej PN: (A + B)/2 − (wAB·Na + wBA·Nb)/8, w = (drugi − pierwszy)·N
    const wab = B.clone().sub(A).dot(Na), wba = A.clone().sub(B).dot(Nb);
    const M = A.clone().add(B).multiplyScalar(0.5).sub(Na.clone().multiplyScalar(wab / 8)).sub(Nb.clone().multiplyScalar(wba / 8));
    oP.set([M.x, M.y, M.z], i * 3);
    const nn = new THREE.Vector3(oN[a * 3] + oN[b * 3], oN[a * 3 + 1] + oN[b * 3 + 1], oN[a * 3 + 2] + oN[b * 3 + 2]).normalize(); oN.set([nn.x, nn.y, nn.z], i * 3);
    if (oUV) { oUV[i * 2] = (oUV[a * 2] + oUV[b * 2]) / 2; oUV[i * 2 + 1] = (oUV[a * 2 + 1] + oUV[b * 2 + 1]) / 2; }
    const w = new Map<number, number>(); for (const v of [a, b]) for (let j = 0; j < 4; j++) { const x = oSW[v * 4 + j] * 0.5; if (x > 0) w.set(oSI[v * 4 + j], (w.get(oSI[v * 4 + j]) ?? 0) + x); }
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = top.reduce((x, y) => x + y[1], 0) || 1;
    for (let j = 0; j < 4; j++) { oSI[i * 4 + j] = top[j]?.[0] ?? 0; oSW[i * 4 + j] = top[j] ? top[j][1] / s : 0; }
    for (const arr of [...oM, ...oMN]) for (let j = 0; j < 3; j++) arr[i * 3 + j] = (arr[a * 3 + j] + arr[b * 3 + j]) / 2;
  });
  // nowe trójkąty w kolejności starych (grupy materiałów zachowane)
  const oI: number[] = [], ile = new Int32Array(tri);
  for (let t = 0; t < tri; t++) {
    const v = [I.getX(t * 3), I.getX(t * 3 + 1), I.getX(t * 3 + 2)], m = [0, 1, 2].map((k) => srodki.get(ek(v[k], v[(k + 1) % 3])) ?? -1), d = m.filter((x) => x >= 0).length, przed = oI.length;
    if (d === 0) oI.push(v[0], v[1], v[2]);
    else if (d === 3) oI.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
    else if (d === 1) { const k = m.findIndex((x) => x >= 0); const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3]; oI.push(a, m[k], c, m[k], b, c); }
    else { const k = m.findIndex((x) => x < 0); // krawędź k (v[k]→v[k+1]) bez podziału
      const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], mbc = m[(k + 1) % 3], mca = m[(k + 2) % 3];
      oI.push(mca, mbc, c, a, b, mbc, a, mbc, mca); }
    ile[t] = (oI.length - przed) / 3;
  }
  const wezAttr = (src: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, arr: ArrayLike<number>, c: number) => new THREE.BufferAttribute(arr as never, c, src.normalized);
  g.setAttribute("position", wezAttr(P, oP, 3)); g.setAttribute("normal", wezAttr(N, oN, 3)); if (UV && oUV) g.setAttribute("uv", wezAttr(UV, oUV, 2));
  g.setAttribute("skinIndex", wezAttr(SI, oSI, 4)); g.setAttribute("skinWeight", wezAttr(SW, oSW, 4));
  if (morfy.length) g.morphAttributes.position = oM.map((a, k) => { const b = new THREE.BufferAttribute(a, 3); b.name = morfy[k].name; return b; });
  if (mN.length) g.morphAttributes.normal = oMN.map((a, k) => { const b = new THREE.BufferAttribute(a, 3); b.name = mN[k].name; return b; });
  g.setIndex(n1 > 65535 ? new THREE.Uint32BufferAttribute(oI, 1) : new THREE.Uint16BufferAttribute(oI, 1));
  if (g.groups.length) { const pref = new Int32Array(tri + 1); for (let t = 0; t < tri; t++) pref[t + 1] = pref[t] + ile[t];
    for (const gr of g.groups) { const t0 = gr.start / 3, t1 = Math.min(tri, (gr.start + gr.count) / 3); gr.start = pref[t0] * 3; gr.count = (pref[t1] - pref[t0]) * 3; } }
  return true;
}
/** przebieg w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function przebiegKroki(g: THREE.BufferGeometry, wObszarze: (x: number, y: number, z: number) => boolean, maks: number): Promise<boolean> {
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), UV = g.getAttribute("uv"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); const morfy = (g.morphAttributes.position ?? []) as (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[];
  if (pora()) await oddechKroku(); const mN = (g.morphAttributes.normal ?? []) as (THREE.BufferAttribute | THREE.InterleavedBufferAttribute)[];
  if (pora()) await oddechKroku(); const I = g.getIndex()!, n0 = P.count;
  if (pora()) await oddechKroku(); const wPasie = (i: number) => wObszarze(P.getX(i), P.getY(i), P.getZ(i));
  // normalne zespawane po położeniu (szwy UV)
  if (pora()) await oddechKroku(); const klucz = (i: number) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`;
  if (pora()) await oddechKroku(); const sumN = new Map<string, THREE.Vector3>();
  if (pora()) await oddechKroku(); for (let i = 0; i < n0; i++) { if (poraP(kL3_)) await oddechKroku();  if (!wPasie(i)) continue; if (poraP(kL1_)) await oddechKroku(); const k = klucz(i); if (poraP(kL2_)) await oddechKroku(); (sumN.get(k) ?? sumN.set(k, new THREE.Vector3()).get(k)!).add(new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i))); }
  if (pora()) await oddechKroku(); const nor = (i: number) => (sumN.get(klucz(i)) ?? new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i))).clone().normalize();
  if (pora()) await oddechKroku(); const pos = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i));
  // krawędzie do podziału → indeks nowego wierzchołka
  if (pora()) await oddechKroku(); const ek = (a: number, b: number) => (a < b ? a * 1e6 + b : b * 1e6 + a), srodki = new Map<number, number>(), nowe: [number, number][] = [];
  if (pora()) await oddechKroku(); const tri = I.count / 3;
  if (pora()) await oddechKroku(); for (let t = 0; t < tri; t++) { if (poraP(kL7_)) await oddechKroku(); for (let k = 0; k < 3; k++) {
    const a = I.getX(t * 3 + k), b = I.getX(t * 3 + ((k + 1) % 3)), q = ek(a, b);
    if (poraP(kL4_)) await oddechKroku(); if (srodki.has(q) || !wPasie(a) || !wPasie(b) || pos(a).distanceTo(pos(b)) <= maks) continue;
    if (poraP(kL5_)) await oddechKroku(); srodki.set(q, n0 + nowe.length); if (poraP(kL6_)) await oddechKroku(); nowe.push([a, b]);
  } }
  if (pora()) await oddechKroku(); if (!nowe.length) return false;
  if (pora()) await oddechKroku(); const n1 = n0 + nowe.length;
  if (pora()) await oddechKroku(); const kop = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, c: number, Typ: { new (n: number): ArrayLike<number> & { [i: number]: number } } = Float32Array as never) => {
    const o = new Typ(n1 * c); for (let i = 0; i < n0; i++) for (let j = 0; j < c; j++) o[i * c + j] = a.getComponent(i, j); return o; };
  if (pora()) await oddechKroku(); const oP = kop(P, 3) as Float32Array, oN = kop(N, 3) as Float32Array, oUV = UV ? (kop(UV, 2) as Float32Array) : null;
  if (pora()) await oddechKroku(); const oSI = kop(SI, 4, (SI.array.constructor as never) ?? Uint16Array), oSW = kop(SW, 4) as Float32Array;
  if (pora()) await oddechKroku(); const oM = morfy.map((m) => kop(m, 3) as Float32Array), oMN = mN.map((m) => kop(m, 3) as Float32Array);
  if (pora()) await oddechKroku(); (await petlaPo(nowe, ([a, b], k) => {
    const i = n0 + k, A = pos(a), B = pos(b), Na = nor(a), Nb = nor(b);
    // środek krzywej PN: (A + B)/2 − (wAB·Na + wBA·Nb)/8, w = (drugi − pierwszy)·N
    const wab = B.clone().sub(A).dot(Na), wba = A.clone().sub(B).dot(Nb);
    const M = A.clone().add(B).multiplyScalar(0.5).sub(Na.clone().multiplyScalar(wab / 8)).sub(Nb.clone().multiplyScalar(wba / 8));
    oP.set([M.x, M.y, M.z], i * 3);
    const nn = new THREE.Vector3(oN[a * 3] + oN[b * 3], oN[a * 3 + 1] + oN[b * 3 + 1], oN[a * 3 + 2] + oN[b * 3 + 2]).normalize(); oN.set([nn.x, nn.y, nn.z], i * 3);
    if (oUV) { oUV[i * 2] = (oUV[a * 2] + oUV[b * 2]) / 2; oUV[i * 2 + 1] = (oUV[a * 2 + 1] + oUV[b * 2 + 1]) / 2; }
    const w = new Map<number, number>(); for (const v of [a, b]) for (let j = 0; j < 4; j++) { const x = oSW[v * 4 + j] * 0.5; if (x > 0) w.set(oSI[v * 4 + j], (w.get(oSI[v * 4 + j]) ?? 0) + x); }
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s = top.reduce((x, y) => x + y[1], 0) || 1;
    for (let j = 0; j < 4; j++) { oSI[i * 4 + j] = top[j]?.[0] ?? 0; oSW[i * 4 + j] = top[j] ? top[j][1] / s : 0; }
    for (const arr of [...oM, ...oMN]) for (let j = 0; j < 3; j++) arr[i * 3 + j] = (arr[a * 3 + j] + arr[b * 3 + j]) / 2;
  }, kL8_));
  // nowe trójkąty w kolejności starych (grupy materiałów zachowane)
  if (pora()) await oddechKroku(); const oI: number[] = [], ile = new Int32Array(tri);
  if (pora()) await oddechKroku(); for (let t = 0; t < tri; t++) { if (poraP(kL12_)) await oddechKroku(); 
    const v = [I.getX(t * 3), I.getX(t * 3 + 1), I.getX(t * 3 + 2)], m = [0, 1, 2].map((k) => srodki.get(ek(v[k], v[(k + 1) % 3])) ?? -1), d = m.filter((x) => x >= 0).length, przed = oI.length;
    if (poraP(kL11_)) await oddechKroku(); if (d === 0) oI.push(v[0], v[1], v[2]);
    else if (d === 3) oI.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]);
    else if (d === 1) { const k = m.findIndex((x) => x >= 0); const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3]; if (poraP(kL9_)) await oddechKroku(); oI.push(a, m[k], c, m[k], b, c); }
    else { const k = m.findIndex((x) => x < 0); // krawędź k (v[k]→v[k+1]) bez podziału
      const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], mbc = m[(k + 1) % 3], mca = m[(k + 2) % 3];
      if (poraP(kL10_)) await oddechKroku(); oI.push(mca, mbc, c, a, b, mbc, a, mbc, mca); }
    ile[t] = (oI.length - przed) / 3;
  }
  if (pora()) await oddechKroku(); const wezAttr = (src: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, arr: ArrayLike<number>, c: number) => new THREE.BufferAttribute(arr as never, c, src.normalized);
  if (pora()) await oddechKroku(); g.setAttribute("position", wezAttr(P, oP, 3)); if (pora()) await oddechKroku(); g.setAttribute("normal", wezAttr(N, oN, 3)); if (pora()) await oddechKroku(); if (UV && oUV) g.setAttribute("uv", wezAttr(UV, oUV, 2));
  if (pora()) await oddechKroku(); g.setAttribute("skinIndex", wezAttr(SI, oSI, 4)); if (pora()) await oddechKroku(); g.setAttribute("skinWeight", wezAttr(SW, oSW, 4));
  if (pora()) await oddechKroku(); if (morfy.length) g.morphAttributes.position = oM.map((a, k) => { const b = new THREE.BufferAttribute(a, 3); b.name = morfy[k].name; return b; });
  if (pora()) await oddechKroku(); if (mN.length) g.morphAttributes.normal = oMN.map((a, k) => { const b = new THREE.BufferAttribute(a, 3); b.name = mN[k].name; return b; });
  if (pora()) await oddechKroku(); g.setIndex(n1 > 65535 ? new THREE.Uint32BufferAttribute(oI, 1) : new THREE.Uint16BufferAttribute(oI, 1));
  if (pora()) await oddechKroku(); if (g.groups.length) { if (pora()) await oddechKroku(); const pref = new Int32Array(tri + 1); if (pora()) await oddechKroku(); for (let t = 0; t < tri; t++) { if (poraP(kL13_)) await oddechKroku(); pref[t + 1] = pref[t] + ile[t]; }
    if (pora()) await oddechKroku(); for (const gr of g.groups) { if (poraP(kL14_)) await oddechKroku();  const t0 = gr.start / 3, t1 = Math.min(tri, (gr.start + gr.count) / 3); gr.start = pref[t0] * 3; gr.count = (pref[t1] - pref[t0]) * 3; } }
  if (pora()) await oddechKroku(); return true;
}
