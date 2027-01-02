// Strój bez odbicia ciała pod spodem, równe podwinięcie i długość spodenek (grafika 4K, etap 5).
// Siatka stroju z modelu brała od ciała wszystko: pępek, mięśnie brzucha, sutki i mostek (morfy budowy 1:1 na tkaninie). Tkanina meczowa rozpina się między
// wypukłościami — zostaje objętość osoby, znika rzeźba. Tu: morfy koszulki i spodenek (także na dalszych planach) przechodzą przez filtr dolnoprzepustowy (gładka waga w promieniu kilku
// centymetrów, tylko sąsiedzi po tej samej stronie materiału), pierś koszulki bazowej jest gładka, a dolny brzeg prosty. Ciało bez stroju zostaje bez zmian.
// Podpięcie: pilkarzModel (gladkiStroj — po luznyStroj, przed gęstą siatką koszulki; nogawkaOsoby — na klonie osoby), zasoby/tkaniny (GLSL_BRZEG_4K), bielizna3d (uBzNog).
import { pora, oddechKroku, poraP, miejsce, mapaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce();
import * as THREE from "three";
import { krokSpodenek } from "./krokSpodenek4k";
import { bezLuzu, luzneSpodenki, przodUd } from "./luznySpodenki";
import { RABEK_KOSZULKI } from "./rabekKoszulki";
import { BIODRO, DLUGOSC_UDA, KOLANO, KROJ_SPODENEK, wydluzNogawki } from "./krojStroju";
import { koszulkaHD, koszulkaHDKroki } from "./koszulkaHD";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PI2 = Math.PI * 2, nazwaCzesci = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material[0] : m.material)?.name;

interface Siec { /** wierzchołek siatki → punkt spawany (−1: poza częścią) */ id: Int32Array; n: number; P: Float32Array; N: Float32Array; brzeg: Uint8Array; pocz: Int32Array; sas: Int32Array; waga: Float32Array }
/** Punkty stroju spawane po położeniu i wagi gładzenia: jądro 4. rzędu (2 − r²/2σ²)·exp(−r²/2σ²) — kształt o fali > 4σ zostaje, drobniejszy znika. */
function siec(g: THREE.BufferGeometry, czesc: (i: number) => boolean, sigma: (x: number, y: number, z: number) => number): Siec | null {
  const A = g.getAttribute("position") as Atr, ix = g.getIndex(); if (!A || !ix) return null; const id = new Int32Array(A.count).fill(-1), mp = new Map<string, number>(), p: number[] = [];
  for (let i = 0; i < A.count; i++) { if (!czesc(i)) continue; const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`; let v = mp.get(k); if (v === undefined) { v = p.length / 3; mp.set(k, v); p.push(x, y, z); } id[i] = v; }
  const n = p.length / 3, P = Float32Array.from(p), N = new Float32Array(n * 3), pole = new Float32Array(n), kr = new Map<number, number>(); if (n < 12) return null;
  for (let t = 0; t < ix.count; t += 3) { const a = id[ix.getX(t)], b = id[ix.getX(t + 1)], c = id[ix.getX(t + 2)]; if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) / 6; for (const v of [a, b, c]) { N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; pole[v] += l; }
    for (const [q, w] of [[a, b], [b, c], [c, a]]) { const k = q < w ? q * 65536 + w : w * 65536 + q; kr.set(k, (kr.get(k) ?? 0) + 1); } }
  const brzeg = new Uint8Array(n); for (const [k, c] of kr) if (c === 1) brzeg[Math.floor(k / 65536)] = brzeg[k % 65536] = 1;
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
  const S = new Float32Array(n); let sMax = 0; for (let i = 0; i < n; i++) { S[i] = sigma(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); sMax = Math.max(sMax, S[i]); } const kom = Math.max(0.02, sMax * 1.35), GX = 64, GY = 64, GZ = 32, glowa = new Int32Array(GX * GY * GZ).fill(-1), nast = new Int32Array(n);
  const kx = (x: number) => Math.max(0, Math.min(GX - 1, Math.floor(x / kom) + 32)), ky = (y: number) => Math.max(0, Math.min(GY - 1, Math.floor(y / kom))), kz = (z: number) => Math.max(0, Math.min(GZ - 1, Math.floor(z / kom) + 16));
  for (let i = 0; i < n; i++) { const k = (kx(P[i * 3]) * GY + ky(P[i * 3 + 1])) * GZ + kz(P[i * 3 + 2]); nast[i] = glowa[k]; glowa[k] = i; }
  const pocz = new Int32Array(n + 1); let sas = new Int32Array(n * 64), waga = new Float32Array(n * 64), m = 0;
  for (let i = 0; i < n; i++) { const s = S[i], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], NX = N[i * 3], NY = N[i * 3 + 1], NZ = N[i * 3 + 2]; pocz[i] = m; if (m + n > sas.length) { const q = new Int32Array(sas.length * 2 + n), w = new Float32Array(q.length); q.set(sas); w.set(waga); sas = q; waga = w; } if (s < 0.004) { sas[m] = i; waga[m++] = 1; continue; }
    const s2 = 2 * s * s, zas = 2.7 * s, z2 = zas * zas, x0 = kx(x - zas), x1 = kx(x + zas), y0 = ky(y - zas), y1 = ky(y + zas), z0 = kz(z - zas), z1 = kz(z + zas), od = m; let suma = 0;
    for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) for (let j = glowa[(a * GY + b) * GZ + c]; j >= 0; j = nast[j]) { const dx = P[j * 3] - x, dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z, r = dx * dx + dy * dy + dz * dz; if (r > z2) continue;
      const zg = NX * N[j * 3] + NY * N[j * 3 + 1] + NZ * N[j * 3 + 2]; if (zg < 0.15) continue; const w = (2 - r / s2) * Math.exp(-r / s2) * pole[j] * Math.min(1, zg * 1.6); sas[m] = j; waga[m++] = w; suma += w; }
    if (suma < 1e-9) { m = od; sas[m] = i; waga[m++] = 1; } else for (let k = od; k < m; k++) waga[k] /= suma; }
  pocz[n] = m; return { id, n, P, N, brzeg, pocz, sas, waga };
}
/** Pole wektorowe na punktach (3 na punkt) po gładzeniu. */
function gladz(s: Siec, d: Float32Array): Float32Array {
  const o = new Float32Array(s.n * 3); for (let i = 0; i < s.n; i++) { let x = 0, y = 0, z = 0; for (let k = s.pocz[i]; k < s.pocz[i + 1]; k++) { const j = s.sas[k] * 3, w = s.waga[k]; x += d[j] * w; y += d[j + 1] * w; z += d[j + 2] * w; } o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; } return o;
}
/** Morfy budowy na tkaninie: przemieszczenia po gładzeniu; `ile` — udział (0 przy dekolcie: kołnierz trzyma się szyi). */
function gladkieMorfy(g: THREE.BufferGeometry, s: Siec, ile: (x: number, y: number, z: number) => number, ktore?: Set<number>): number {
  let zm = 0; const u = Float32Array.from({ length: s.n }, (_, i) => ile(s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]));
  for (const [nr, a] of ((g.morphAttributes.position ?? []) as Atr[]).entries()) { if (ktore && !ktore.has(nr)) continue; const d = new Float32Array(s.n * 3); let mx = 0; for (let i = 0; i < s.id.length; i++) { const v = s.id[i]; if (v < 0) continue; d[v * 3] = a.getX(i); d[v * 3 + 1] = a.getY(i); d[v * 3 + 2] = a.getZ(i); mx = Math.max(mx, Math.abs(d[v * 3]), Math.abs(d[v * 3 + 1]), Math.abs(d[v * 3 + 2])); } if (mx < 4e-4) continue;
    const o = gladz(s, d); for (let i = 0; i < s.id.length; i++) { const v = s.id[i]; if (v < 0) continue; const w = u[v], q = v * 3; a.setXYZ(i, d[q] + (o[q] - d[q]) * w, d[q + 1] + (o[q + 1] - d[q + 1]) * w, d[q + 2] + (o[q + 2] - d[q + 2]) * w); } a.needsUpdate = true; zm++; }
  return zm;
}

/** Wysokość dolnego brzegu koszulki w spoczynku (m). */
export const BRZEG_KOSZULKI = RABEK_KOSZULKI;
/** Wysokość dolnego pierścienia w siatce z modelu — po niej rozpoznaje się brzeg, zanim zostanie wyrównany. */
const BRZEG_SIATKI = 0.9755;
/** Odległość od brzegu wzdłuż tkaniny (m) + 1 w atrybucie `aBrzeg` — tę samą wartość mają wszystkie budowy ciała i długości nogawki (szwy trzymają się brzegu). */
function atrybutBrzegu(g: THREE.BufferGeometry, d: (i: number, y: number, x: number) => number): void { const P = g.getAttribute("position") as Atr, A = new Float32Array(P.count); for (let i = 0; i < P.count; i++) A[i] = 1 + d(i, P.getY(i), P.getX(i)); g.setAttribute("aBrzeg", new THREE.BufferAttribute(A, 1)); }

/** Raz na model: gładkie morfy stroju, gładka pierś i prosty brzeg koszulki, atrybut brzegu, udo pod nogawką, przesunięcia nogawki. */
export function gladkiStroj(scena: THREE.Object3D): void {
  wydluzNogawki(scena); // 2.3.0
  const cz: Record<string, THREE.SkinnedMesh[]> = {}; scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const n = nazwaCzesci(m); if (n) (cz[n] ??= []).push(m); });
  const bud = (m: THREE.Mesh) => new Set(Object.entries(m.morphTargetDictionary ?? {}).filter(([k]) => /^(c_|afryka|azja|stary|kobieta|tusza)/.test(k)).map(([, i]) => i)); // morfy budowy ciała (twarz i szyja stroju nie ruszają)
  const tors = (x: number, y: number) => ss(0.225, 0.185, Math.abs(x)) * ss(1.53, 1.45, y), dekolt = (x: number, y: number, z: number) => ss(0.095, 0.15, Math.hypot(x, (z - 0.03) * 1.1, Math.max(0, 1.585 - y) * 1.2)), sKosz = (x: number, y: number) => 0.019 + 0.027 * tors(x, y), sNog = () => 0.034;
  const mK = cz.Koszulka?.[0], ko = mK?.geometry; if (ko && !ko.userData.gladka4k) { ko.userData.gladka4k = true; const s = siec(ko, () => true, sKosz); if (s) wspolneWagi(ko, s);
    if (s) { gladkieMorfy(ko, s, dekolt, bud(mK)); // pierś i brzuch siatki bazowej: tylko wzdłuż normalnej, bez rękawów i dekoltu
      const b = siec(ko, () => true, (x, y) => 0.027 * tors(x, y)), P = (ko.getAttribute("position") as THREE.BufferAttribute).clone();
      if (b) { const o = gladz(b, b.P), sr = new Map<number, [number, number, number, number]>(), ix = ko.getIndex()!; // kolec pod brzegiem (tył, środek): punkt wewnętrzny poniżej brzegu → średnia sąsiadów
        for (let t = 0; t < ix.count; t += 3) { const v = [b.id[ix.getX(t)], b.id[ix.getX(t + 1)], b.id[ix.getX(t + 2)]]; for (const q of v) if (!b.brzeg[q] && b.P[q * 3 + 1] < BRZEG_SIATKI - 0.002) for (const w of v) if (w !== q) { const r = sr.get(q) ?? sr.set(q, [0, 0, 0, 0]).get(q)!; r[0] += b.P[w * 3]; r[1] += Math.max(BRZEG_KOSZULKI + 0.001, b.P[w * 3 + 1]); r[2] += b.P[w * 3 + 2]; r[3]++; } }
        for (let i = 0; i < P.count; i++) { const v = b.id[i], q = v * 3, r = sr.get(v); if (r) { P.setXYZ(i, r[0] / r[3], r[1] / r[3], r[2] / r[3]); continue; } const x = b.P[q], y = b.P[q + 1], z = b.P[q + 2], nx = b.N[q], ny = b.N[q + 1], nz = b.N[q + 2], w = (o[q] - x) * nx + (o[q + 1] - y) * ny + (o[q + 2] - z) * nz; let Y = y + ny * w; if (b.brzeg[v] && y < 1.05) Y = BRZEG_KOSZULKI; P.setXYZ(i, x + nx * w, Y, z + nz * w); } }
      ko.setAttribute("position", P); }
    atrybutBrzegu(ko, (_, y, x) => (y < 1.3 && Math.abs(x) < 0.26 ? Math.max(0, y - BRZEG_KOSZULKI) : 1)); if (s) { rantKoszulki(ko, s); rantRekawow(ko, s); } }
  const mS = cz.Spodenki?.[0], sp = mS?.geometry; if (sp && !sp.userData.gladka4k) { sp.userData.gladka4k = true; krokSpodenek(sp, mS!.skeleton, () => true); const s = siec(sp, () => true, sNog); if (s) gladkieMorfy(sp, s, () => 1, bud(mS)); rownyBrzegNogawki(sp, -1); plaskiTyl(sp); plaskiPrzod(sp); szewTylu(sp); wagiSzwu(mS!); klinKroku(sp); zszyjSrodek(sp); atrybutBrzegu(sp, (_, y) => Math.max(0, y - KROJ_SPODENEK.brzeg)); }
  for (const m of cz.StrojLod ?? []) { const g = m.geometry, C = g.getAttribute("_czesc") as Atr | undefined; if (!C || g.userData.gladka4k) continue; g.userData.gladka4k = true; const P = g.getAttribute("position") as Atr;
    krokSpodenek(g, m.skeleton, (i) => Math.round(C.getX(i)) === 5); for (const [nr, sg] of [[4, sKosz], [5, sNog]] as const) { const s = siec(g, (i) => Math.round(C.getX(i)) === nr, sg); if (s) gladkieMorfy(g, s, nr === 4 ? dekolt : () => 1, bud(m)); }
    for (let i = 0; i < P.count; i++) if (Math.round(C.getX(i)) === 4 && P.getY(i) < BRZEG_KOSZULKI) P.setY(i, BRZEG_KOSZULKI); P.needsUpdate = true; } // ząbki uproszczonej siatki poniżej brzegu
  if (sp) { const przodU = przodUd(sp); luzneSpodenki(sp, -1, przodU); for (const m of cz.StrojLod ?? []) luzneSpodenki(m.geometry, 5, przodU); } // luźny krój: niższy krok, gładki przód
  const spodnie = cz.Spodnie?.[0], skora = cz.Skora?.[0]; if (!spodnie || !skora || !sp) return; const R = promien(spodnie.geometry, () => true), Rs = promien(sp, (i, q) => { const n = sp.getAttribute("normal"); return n.getX(i) * q[0] + n.getZ(i) * q[1] > 0; });
  for (const m of cz.Lajkry ?? []) udoPodNogawka(m, skora, spodnie, R, [0.62, 0.637, 0.657, 0.68, 0.705, 0.73, 0.757, 0.785, 0.82, 0.855], -1);
  for (const m of cz.SkoraLod ?? []) udoPodNogawka(m, m, spodnie, R, m.geometry.userData.lod === 2 ? [0.62, 0.72, 0.84] : [0.62, 0.68, 0.74, 0.8, 0.85], 3);
  for (const m of cz.StrojLod ?? []) getrZaLydka(m, true); for (const m of cz.SkoraLod ?? []) getrZaLydka(m, false);
  rantNogawki(sp); nogawka(sp, -1, R, Rs); gesteSpodenki(sp); for (const m of cz.StrojLod ?? []) { rownyBrzegNogawki(m.geometry, 5); nogawka(m.geometry, 5, R, Rs); }
  if (mK) dolNaUdzie(mK, -1, Rs); for (const m of cz.StrojLod ?? []) dolNaUdzie(m, 4, Rs);
}
/** gladkiStroj w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function gladkiStrojKroki(scena: THREE.Object3D): Promise<void> {
  wydluzNogawki(scena); // 2.3.0
  if (pora()) await oddechKroku(); const cz: Record<string, THREE.SkinnedMesh[]> = {}; if (pora()) await oddechKroku(); scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const n = nazwaCzesci(m); if (n) (cz[n] ??= []).push(m); });
  if (pora()) await oddechKroku(); const bud = (m: THREE.Mesh) => new Set(Object.entries(m.morphTargetDictionary ?? {}).filter(([k]) => /^(c_|afryka|azja|stary|kobieta|tusza)/.test(k)).map(([, i]) => i)); // morfy budowy ciała (twarz i szyja stroju nie ruszają)
  if (pora()) await oddechKroku(); const tors = (x: number, y: number) => ss(0.225, 0.185, Math.abs(x)) * ss(1.53, 1.45, y), dekolt = (x: number, y: number, z: number) => ss(0.095, 0.15, Math.hypot(x, (z - 0.03) * 1.1, Math.max(0, 1.585 - y) * 1.2)), sKosz = (x: number, y: number) => 0.019 + 0.027 * tors(x, y), sNog = () => 0.034;
  if (pora()) await oddechKroku(); const mK = cz.Koszulka?.[0], ko = mK?.geometry; if (pora()) await oddechKroku(); if (ko && !ko.userData.gladka4k) { if (pora()) await oddechKroku(); ko.userData.gladka4k = true; if (pora()) await oddechKroku(); const s = siec(ko, () => true, sKosz); if (pora()) await oddechKroku(); if (s) wspolneWagi(ko, s);
    if (pora()) await oddechKroku(); if (s) { if (pora()) await oddechKroku(); gladkieMorfy(ko, s, dekolt, bud(mK)); // pierś i brzuch siatki bazowej: tylko wzdłuż normalnej, bez rękawów i dekoltu
      if (pora()) await oddechKroku(); const b = siec(ko, () => true, (x, y) => 0.027 * tors(x, y)), P = (ko.getAttribute("position") as THREE.BufferAttribute).clone();
      if (pora()) await oddechKroku(); if (b) { if (pora()) await oddechKroku(); const o = gladz(b, b.P), sr = new Map<number, [number, number, number, number]>(), ix = ko.getIndex()!; // kolec pod brzegiem (tył, środek): punkt wewnętrzny poniżej brzegu → średnia sąsiadów
        if (pora()) await oddechKroku(); for (let t = 0; t < ix.count; t += 3) { if (poraP(kL2_)) await oddechKroku();  const v = [b.id[ix.getX(t)], b.id[ix.getX(t + 1)], b.id[ix.getX(t + 2)]]; if (poraP(kL1_)) await oddechKroku(); for (const q of v) { if (poraP(kL0_)) await oddechKroku(); if (!b.brzeg[q] && b.P[q * 3 + 1] < BRZEG_SIATKI - 0.002) for (const w of v) if (w !== q) { const r = sr.get(q) ?? sr.set(q, [0, 0, 0, 0]).get(q)!; r[0] += b.P[w * 3]; r[1] += Math.max(BRZEG_KOSZULKI + 0.001, b.P[w * 3 + 1]); r[2] += b.P[w * 3 + 2]; r[3]++; } } }
        if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL5_)) await oddechKroku();  const v = b.id[i], q = v * 3, r = sr.get(v); if (poraP(kL3_)) await oddechKroku(); if (r) { P.setXYZ(i, r[0] / r[3], r[1] / r[3], r[2] / r[3]); continue; } const x = b.P[q], y = b.P[q + 1], z = b.P[q + 2], nx = b.N[q], ny = b.N[q + 1], nz = b.N[q + 2], w = (o[q] - x) * nx + (o[q + 1] - y) * ny + (o[q + 2] - z) * nz; let Y = y + ny * w; if (b.brzeg[v] && y < 1.05) Y = BRZEG_KOSZULKI; if (poraP(kL4_)) await oddechKroku(); P.setXYZ(i, x + nx * w, Y, z + nz * w); } }
      if (pora()) await oddechKroku(); ko.setAttribute("position", P); }
    if (pora()) await oddechKroku(); atrybutBrzegu(ko, (_, y, x) => (y < 1.3 && Math.abs(x) < 0.26 ? Math.max(0, y - BRZEG_KOSZULKI) : 1)); if (pora()) await oddechKroku(); if (s) { if (pora()) await oddechKroku(); rantKoszulki(ko, s); if (pora()) await oddechKroku(); rantRekawow(ko, s); } }
  if (pora()) await oddechKroku(); const mS = cz.Spodenki?.[0], sp = mS?.geometry; if (pora()) await oddechKroku(); if (sp && !sp.userData.gladka4k) { if (pora()) await oddechKroku(); sp.userData.gladka4k = true; if (pora()) await oddechKroku(); krokSpodenek(sp, mS!.skeleton, () => true); if (pora()) await oddechKroku(); const s = siec(sp, () => true, sNog); if (pora()) await oddechKroku(); if (s) gladkieMorfy(sp, s, () => 1, bud(mS)); if (pora()) await oddechKroku(); rownyBrzegNogawki(sp, -1); if (pora()) await oddechKroku(); plaskiTyl(sp); if (pora()) await oddechKroku(); plaskiPrzod(sp); if (pora()) await oddechKroku(); szewTylu(sp); if (pora()) await oddechKroku(); wagiSzwu(mS!); if (pora()) await oddechKroku(); klinKroku(sp); if (pora()) await oddechKroku(); zszyjSrodek(sp); if (pora()) await oddechKroku(); atrybutBrzegu(sp, (_, y) => Math.max(0, y - KROJ_SPODENEK.brzeg)); }
  if (pora()) await oddechKroku(); for (const m of cz.StrojLod ?? []) { if (poraP(kL11_)) await oddechKroku();  const g = m.geometry, C = g.getAttribute("_czesc") as Atr | undefined; if (!C || g.userData.gladka4k) continue; g.userData.gladka4k = true; if (poraP(kL6_)) await oddechKroku(); const P = g.getAttribute("position") as Atr;
    if (poraP(kL7_)) await oddechKroku(); krokSpodenek(g, m.skeleton, (i) => Math.round(C.getX(i)) === 5); if (poraP(kL9_)) await oddechKroku(); for (const [nr, sg] of [[4, sKosz], [5, sNog]] as const) { const s = siec(g, (i) => Math.round(C.getX(i)) === nr, sg); if (poraP(kL8_)) await oddechKroku(); if (s) gladkieMorfy(g, s, nr === 4 ? dekolt : () => 1, bud(m)); }
    if (poraP(kL10_)) await oddechKroku(); for (let i = 0; i < P.count; i++) if (Math.round(C.getX(i)) === 4 && P.getY(i) < BRZEG_KOSZULKI) P.setY(i, BRZEG_KOSZULKI); P.needsUpdate = true; } // ząbki uproszczonej siatki poniżej brzegu
  if (pora()) await oddechKroku(); if (sp) { const przodU = przodUd(sp); if (pora()) await oddechKroku(); luzneSpodenki(sp, -1, przodU); for (const m of cz.StrojLod ?? []) { if (pora()) await oddechKroku(); luzneSpodenki(m.geometry, 5, przodU); } } // luźny krój: niższy krok, gładki przód
  if (pora()) await oddechKroku(); const spodnie = cz.Spodnie?.[0], skora = cz.Skora?.[0]; if (pora()) await oddechKroku(); if (!spodnie || !skora || !sp) return; if (pora()) await oddechKroku(); const R = promien(spodnie.geometry, () => true), Rs = promien(sp, (i, q) => { const n = sp.getAttribute("normal"); return n.getX(i) * q[0] + n.getZ(i) * q[1] > 0; });
  if (pora()) await oddechKroku(); for (const m of cz.Lajkry ?? []) { if (poraP(kL12_)) await oddechKroku(); udoPodNogawka(m, skora, spodnie, R, [0.62, 0.637, 0.657, 0.68, 0.705, 0.73, 0.757, 0.785, 0.82, 0.855], -1); }
  if (pora()) await oddechKroku(); for (const m of cz.SkoraLod ?? []) { if (poraP(kL13_)) await oddechKroku(); udoPodNogawka(m, m, spodnie, R, m.geometry.userData.lod === 2 ? [0.62, 0.72, 0.84] : [0.62, 0.68, 0.74, 0.8, 0.85], 3); }
  if (pora()) await oddechKroku(); for (const m of cz.StrojLod ?? []) getrZaLydka(m, true); for (const m of cz.SkoraLod ?? []) getrZaLydka(m, false);
  if (pora()) await oddechKroku(); (await rantNogawkiKroki(sp)); if (pora()) await oddechKroku(); (await nogawkaKroki(sp, -1, R, Rs)); if (pora()) await oddechKroku(); (await gesteSpodenkiKroki(sp)); if (pora()) await oddechKroku(); for (const m of cz.StrojLod ?? []) { if (poraP(kL15_)) await oddechKroku();  rownyBrzegNogawki(m.geometry, 5); if (poraP(kL14_)) await oddechKroku(); (await nogawkaKroki(m.geometry, 5, R, Rs)); }
  if (pora()) await oddechKroku(); if (mK) dolNaUdzie(mK, -1, Rs); if (pora()) await oddechKroku(); for (const m of cz.StrojLod ?? []) { if (poraP(kL16_)) await oddechKroku(); dolNaUdzie(m, 4, Rs); }
}

/** Punkty na szwach UV mają w modelu minimalnie różne wagi kości — w ruchu szew rozchylał się w cienką kreskę, przez którą widać było spodenki. */
function wspolneWagi(g: THREE.BufferGeometry, s: Siec): void {
  const J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined; if (!J || !W) return; const p = new Int32Array(s.n).fill(-1);
  for (let i = 0; i < s.id.length; i++) { const v = s.id[i]; if (v < 0) continue; if (p[v] < 0) { p[v] = i; continue; } for (let c = 0; c < 4; c++) { J.setComponent(i, c, J.getComponent(p[v], c)); W.setComponent(i, c, W.getComponent(p[v], c)); } } J.needsUpdate = W.needsUpdate = true;
}
// ————————————————————————————— rant dolnego brzegu i rękawów koszulki —————————————————————————————
/** Grubość podwinięcia (m): brzeg ma zewnętrzną krawędź i wargę do środka — nie wygląda jak wycięty z papieru. */
const RANT = 0.0022, KR = 120, SRZ = 0.022;
interface Dol { /** promień zewnętrznej krawędzi wokół osi ciała (KR kątów) */ r: Float32Array; /** przesunięcia morfów budowy na krawędzi: numer morfu → KR × 3 */ m: Map<number, Float32Array> }
const kat = (x: number, z: number) => Math.atan2(x, z - SRZ), zKola = (T: Float32Array, k: number, c: number, a: number) => { const f = ((a / PI2) * KR + KR) % KR, i = Math.floor(f), u = f - i; return T[(i % KR) * k + c] * (1 - u) + T[((i + 1) % KR) * k + c] * u; };
/** Siatka z modelu miała przy brzegu dwa pierścienie (zewnętrzny i wewnętrzny) w nierównym odstępie 0–2,5 mm — brzeg wyglądał jak poszarpany. Zewnętrzny leży teraz na gładkiej krzywej,
 *  wewnętrzny idzie za nim o stałą grubość; wagi i morfy wewnętrznego jak zewnętrznego (warga nie rozchyla się w ruchu). */
function rantKoszulki(g: THREE.BufferGeometry, s: Siec): void {
  const P = g.getAttribute("position") as Atr, B = g.getAttribute("aBrzeg") as THREE.BufferAttribute, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, zew: { a: number; r: number; i: number }[] = [], wew: number[] = [], widz = new Set<number>(), przyW = new Set<number>(), ix = g.getIndex()!; // sąsiad wargi leży na brzegu zawsze (cztery takie punkty model miał 4 mm nad brzegiem — ząbki z tyłu)
  for (let t = 0; t < ix.count; t += 3) { const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], w = v.filter((i) => s.brzeg[s.id[i]] && P.getY(i) < 1 && Math.abs(P.getX(i)) < 0.26); if (w.length) for (const i of v) if (!s.brzeg[s.id[i]]) przyW.add(s.id[i]); }
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i), v = s.id[i]; if (y > 1 || Math.abs(x) > 0.26) continue; if (s.brzeg[v]) { wew.push(i); continue; } const na = y < BRZEG_SIATKI + 0.0006; if (na || przyW.has(v)) { B.setX(i, 1); if (na && !widz.has(v)) { widz.add(v); zew.push({ a: kat(x, P.getZ(i)), r: Math.hypot(x, P.getZ(i) - SRZ), i }); } } } if (zew.length < 24) return;
  const krz = (k: number, d: (i: number, r: number) => number[]) => { const T = new Float32Array(KR * k), D = zew.map((q) => d(q.i, q.r)); for (let b = 0; b < KR; b++) { let w = 0; const o = new Array<number>(k).fill(0); zew.forEach((q, j) => { const u = Math.atan2(Math.sin(q.a - (b / KR) * PI2), Math.cos(q.a - (b / KR) * PI2)) / 0.085; if (u * u > 14) return; const h = Math.exp(-u * u); w += h; for (let c = 0; c < k; c++) o[c] += D[j][c] * h; }); for (let c = 0; c < k; c++) T[b * k + c] = w > 0 ? o[c] / w : 0; } return T; };
  const m = new Map<number, Float32Array>(); ((g.morphAttributes.position ?? []) as Atr[]).forEach((a, nr) => { let mx = 0; for (const q of zew) mx = Math.max(mx, Math.abs(a.getX(q.i)), Math.abs(a.getY(q.i)), Math.abs(a.getZ(q.i))); if (mx > 4e-4) m.set(nr, krz(3, (i) => [a.getX(i), a.getY(i), a.getZ(i)])); });
  for (const i of wew) { const x = P.getX(i), z = P.getZ(i), a = kat(x, z); let b = 9, k = 0; for (const q of zew) { const d = Math.abs(Math.atan2(Math.sin(q.a - a), Math.cos(q.a - a))); if (d < b) { b = d; k = q.i; } } B.setX(i, 1 - RANT); if (J && W) for (let c = 0; c < 4; c++) { J.setComponent(i, c, J.getComponent(k, c)); W.setComponent(i, c, W.getComponent(k, c)); } }
  B.needsUpdate = true; if (J && W) J.needsUpdate = W.needsUpdate = true; g.userData.dol4k = { r: krz(1, (_i, r) => [r]), m } satisfies Dol; rownyDol(g);
}
/** Krawędź dołu na gładkiej krzywej (siatka bazowa i gęsta — podział wypychał środki boków, więc brzeg był w ząbki). */
function rownyDol(g: THREE.BufferGeometry): void {
  const D = g.userData.dol4k as Dol | undefined, B = g.getAttribute("aBrzeg") as THREE.BufferAttribute | undefined; if (!D || !B) return; const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, M = (g.morphAttributes.position ?? []) as Atr[];
  for (let i = 0; i < P.count; i++) { const d = B.getX(i) - 1; if (d > 1.2e-4 || Math.abs(P.getX(i)) > 0.27) continue; const a = kat(P.getX(i), P.getZ(i)), w = Math.min(0, d), r = zKola(D.r, 1, 0, a) + w, e = Math.min(1, -w / RANT), sx = Math.sin(a), sz = Math.cos(a);
    P.setXYZ(i, sx * r, BRZEG_KOSZULKI - w * 0.45, SRZ + sz * r); const ny = -0.12 - 0.85 * e, nr = 1 - 0.7 * e, l = Math.hypot(ny, nr); N.setXYZ(i, (sx * nr) / l, ny / l, (sz * nr) / l); for (const [nr2, T] of D.m) M[nr2]?.setXYZ(i, zKola(T, 3, 0, a), zKola(T, 3, 1, a), zKola(T, 3, 2, a)); }
  P.needsUpdate = N.needsUpdate = true; for (const nr of D.m.keys()) if (M[nr]) M[nr].needsUpdate = true;
}
// brzeg rękawa: oś ramienia (staw barkowy → łokieć) jak w strojFaldy4k; znacznik w `aBrzeg` = 3 (punkty pętli; po podziale także środki jej boków)
const BARK = new THREE.Vector3(0.236, 1.511, 0.024), OS_R = new THREE.Vector3(0.653, -0.757, -0.011).normalize(), E1 = new THREE.Vector3(0, 0, 1).addScaledVector(OS_R, -OS_R.z).normalize(), E2 = new THREE.Vector3().crossVectors(OS_R, E1), KW = 72;
interface Rek { /** odległość brzegu od barku i promień (KW kątów × 2) — ta sama krzywa na obu rękawach */ k: Float32Array }
const wRek = (x: number, y: number, z: number) => { const q = new THREE.Vector3(Math.abs(x), y, z).sub(BARK), s = q.dot(OS_R); q.addScaledVector(OS_R, -s); return { s, r: q.length(), a: Math.atan2(q.dot(E2), q.dot(E1)) }; };
function rantRekawow(g: THREE.BufferGeometry, s: Siec): void {
  const P = g.getAttribute("position") as Atr, B = g.getAttribute("aBrzeg") as THREE.BufferAttribute, pk: { s: number; r: number; a: number }[] = [];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (Math.abs(x) < 0.26 || y < 1.2 || !s.brzeg[s.id[i]]) continue; B.setX(i, 3); pk.push(wRek(x, y, P.getZ(i))); } if (pk.length < 32) return; B.needsUpdate = true;
  const k = new Float32Array(KW * 2); for (let b = 0; b < KW; b++) { let ws = 0, wr = 0, S = 0, R = 0; for (const q of pk) { const d = Math.atan2(Math.sin(q.a - (b / KW) * PI2), Math.cos(q.a - (b / KW) * PI2)), u = Math.exp(-((d / 0.42) ** 2)), v = Math.exp(-((d / 0.2) ** 2)); ws += u; S += q.s * u; wr += v; R += q.r * v; } k[b * 2] = S / (ws || 1); k[b * 2 + 1] = R / (wr || 1); }
  g.userData.rekawy4k = { k } satisfies Rek; rowneRekawy(g);
}
/** 2.2.0: przy brzegu normalne z modelu celowały w różne strony (warga podwinięcia do środka i w dół), a shader odsuwa rękaw od ręki właśnie wzdłuż nich — warga wchodziła w skórę i spod mankietu
 *  wystawał postrzępiony pas. Ostatnie 5 mm: krawędź na wspólnej krzywej (warga 1,8 mm do środka), normalne promieniście na zewnątrz, na wardze pochylone w stronę dłoni. */
function rowneRekawy(g: THREE.BufferGeometry): void {
  const D = g.userData.rekawy4k as Rek | undefined, B = g.getAttribute("aBrzeg") as THREE.BufferAttribute | undefined; if (!D || !B) return; const P = g.getAttribute("position") as Atr, v = new THREE.Vector3(), R = new Float32Array(P.count).fill(1.3), T = D.k, N = g.getAttribute("normal") as Atr | undefined;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (Math.abs(x) < 0.2) continue; const q = wRek(x, P.getY(i), P.getZ(i)); if (q.r > 0.115 || q.s < -0.06) continue; const f = ((q.a / PI2) * KW + KW) % KW, j = Math.floor(f), u = f - j, w = (c: number) => T[(j % KW) * 2 + c] * (1 - u) + T[((j + 1) % KW) * 2 + c] * u; R[i] = 1 + Math.max(0, w(0) - q.s);
    if (B.getX(i) > 2.999) { R[i] = 1; v.copy(BARK).addScaledVector(OS_R, w(0)).addScaledVector(E1, Math.cos(q.a) * w(1)).addScaledVector(E2, Math.sin(q.a) * w(1)); P.setXYZ(i, x < 0 ? -v.x : v.x, v.y, v.z); }
    const warga = B.getX(i) > 2.999, bl = warga ? 1 : ss(0.012, 0.003, w(0) - q.s); if (bl <= 0 || Math.abs(x) < 0.26) continue;
    if (!warga && w(0) - q.s < 0.004) { v.copy(BARK).addScaledVector(OS_R, w(0)).addScaledVector(E1, Math.cos(q.a) * (w(1) + 0.0018)).addScaledVector(E2, Math.sin(q.a) * (w(1) + 0.0018)); P.setXYZ(i, x < 0 ? -v.x : v.x, v.y, v.z); R[i] = 1; }
    if (N) { v.copy(E1).multiplyScalar(Math.cos(q.a)).addScaledVector(E2, Math.sin(q.a)).addScaledVector(OS_R, warga ? 0.5 : 0.05).normalize(); if (x < 0) v.x = -v.x; const nx = N.getX(i) * (1 - bl) + v.x * bl, ny = N.getY(i) * (1 - bl) + v.y * bl, nz = N.getZ(i) * (1 - bl) + v.z * bl, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); } } P.needsUpdate = true; if (N) N.needsUpdate = true;
  g.setAttribute("aBrzR", new THREE.BufferAttribute(R, 1)); // 1 + odległość od brzegu rękawa (m): lamówka tej samej szerokości przy każdej budowie ramienia
}
/** Po przygotowaniu koszulki (koszulkaHD liczy normalne od nowa i buduje gęstą siatkę): równy dół na obu siatkach. */
export function rownyDolKoszulki(scena: THREE.Object3D): void { scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || nazwaCzesci(m) !== "Koszulka") return; rownyDol(m.geometry); rowneRekawy(m.geometry); const h = m.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (h) { rownyDol(h); rowneRekawy(h); } }); }

// ————————————————————————————— udo i długość nogawki —————————————————————————————
/** Skrócenie, dla którego liczone są przesunięcia (m); osoba dostaje ich część (nogawkaOsoby). */
const SKROT = 0.12, OX = (KOLANO.x - BIODRO.x) / DLUGOSC_UDA, OZ = (KOLANO.z - BIODRO.z) / DLUGOSC_UDA, KATY = 24, WYS = 28, Y0 = 0.6, DY = 0.012;
/** Skóra uda jest o tyle bliżej osi niż spodnie modelu (generator: 12 mm od skóry). */
const POD_SPODNIAMI = 0.0125;
type Promien = (a: number, y: number) => number;
/** Promień części wokół osi biodro → kolano (kąt × wysokość), wygładzony. */
function promien(g: THREE.BufferGeometry, czesc: (i: number, kier: [number, number]) => boolean): Promien {
  const S = new Float64Array(KATY * WYS), W = new Float64Array(KATY * WYS), P = g.getAttribute("position") as Atr;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = Math.abs(P.getX(i)); if (y < Y0 - 0.03 || y > Y0 + WYS * DY + 0.03) continue; const t = BIODRO.y - y, q = x - BIODRO.x - OX * t, z = P.getZ(i) - BIODRO.z - OZ * t, r = Math.hypot(q, z), a = Math.atan2(z, q); if (!czesc(i, [P.getX(i) < 0 ? -q : q, z])) continue;
    const kS = Math.round((a / PI2) * KATY), hS = Math.round((y - Y0) / DY); for (let kk = kS - 3; kk <= kS + 3; kk++) for (let h = Math.max(0, hS - 4); h <= Math.min(WYS - 1, hS + 4); h++) { const k = ((kk % KATY) + KATY) % KATY, da = (a - (kk / KATY) * PI2) / 0.2, dy = (y - Y0 - h * DY) / 0.016, w = Math.exp(-da * da - dy * dy); S[k * WYS + h] += r * w; W[k * WYS + h] += w; } }
  const T = Float64Array.from(S, (v, i) => (W[i] > 1e-3 ? v / W[i] : NaN)); for (let k = 0; k < KATY; k++) for (let h = 0; h < WYS; h++) if (Number.isNaN(T[k * WYS + h])) for (let j = 1; j < WYS; j++) { const q = h - j >= 0 ? T[k * WYS + h - j] : NaN, w = h + j < WYS ? T[k * WYS + h + j] : NaN; if (!Number.isNaN(q) || !Number.isNaN(w)) { T[k * WYS + h] = Number.isNaN(q) ? w : q; break; } }
  const GK = 96, F = new Float64Array(GK * WYS).fill(0.1); // 5 harmonicznych po kącie — bez załamań między węzłami
  for (let h = 0; h < WYS; h++) { if (Number.isNaN(T[h])) continue; for (let n = 0; n <= 5; n++) { let c = 0, d = 0; for (let k = 0; k < KATY; k++) { const v = T[k * WYS + h]; c += v * Math.cos((n * k * PI2) / KATY); d += v * Math.sin((n * k * PI2) / KATY); } c *= (n ? 2 : 1) / KATY; d *= 2 / KATY; for (let k = 0; k < GK; k++) F[k * WYS + h] = (n ? F[k * WYS + h] : 0) + c * Math.cos((n * k * PI2) / GK) + d * Math.sin((n * k * PI2) / GK); } }
  const V = (k: number, h: number) => F[(((k % GK) + GK) % GK) * WYS + h];
  return (a, y) => { const f = (a / PI2) * GK, e = Math.max(0, Math.min(WYS - 1.001, (y - Y0) / DY)), k = Math.floor(f), h = Math.floor(e), u = f - k, v = e - h; return (V(k, h) * (1 - v) + V(k, h + 1) * v) * (1 - u) + (V(k + 1, h) * (1 - v) + V(k + 1, h + 1) * v) * u; };
}
/** Skóra uda pod nogawką: równy pas od górnego brzegu skóry nogi (0,62 m) po krok, w tych samych kolumnach, UV, wagach i morfach co skóra pod nim — bez szwu i bez dziur, gdy spodenki
 *  są krótsze (dawny pas z modelu kończył się poszarpany na 0,68–0,71 m i miał inne UV). `czesc` ≥ 0 — scalona siatka planu dalszego: stary pas wypada z indeksu, nowy na końcu. */
function udoPodNogawka(m: THREE.SkinnedMesh, zrodlo: THREE.SkinnedMesh, spodnie: THREE.SkinnedMesh, R: Promien, poziomy: number[], czesc: number): void {
  const g = m.geometry, gz = zrodlo.geometry, gs = spodnie.geometry, ix = g.getIndex(); if (g.userData.udo4k || !ix) return; const at = (q: THREE.BufferGeometry, n: string) => q.getAttribute(n) as Atr, P = at(gz, "position"), N = at(gz, "normal"), U = at(gz, "uv"), J = at(gz, "skinIndex"), W = at(gz, "skinWeight"), C = czesc >= 0 ? at(gz, "_czesc") : undefined, SP = at(gs, "position"), SJ = at(gs, "skinIndex"), SW = at(gs, "skinWeight");
  if (!P || !N || !U || !J || !W || !SP) return; const y0 = poziomy[0], mapa = (z: THREE.SkinnedMesh) => z.skeleton.bones.map((b) => Math.max(0, m.skeleton.bones.indexOf(b))), mz = mapa(zrodlo), ms = mapa(spodnie), nowe: { zr: number; p: number[]; n: number[]; uv: number[]; j: number[]; w: number[]; v: number; v0: number; u: number }[] = [], tr: number[] = [], pietra: number[][] = Array.from({ length: 40 }, () => []);
  for (let i = 0; i < SP.count; i++) { const h = Math.floor((SP.getY(i) - 0.56) / 0.01); if (h >= 0 && h < 40) pietra[h].push(i); } const naj = (x: number, y: number, z: number) => { let b = 9, v = 0; const h = Math.floor((y - 0.56) / 0.01); for (let q = Math.max(0, h - 2); q <= Math.min(39, h + 2); q++) for (const i of pietra[q]) { const dx = SP.getX(i) - x, dy = SP.getY(i) - y, dz = SP.getZ(i) - z, r = dx * dx + dy * dy + dz * dz; if (r < b) { b = r; v = i; } } return v; };
  const normalna = (zn: number, a: number, y: number): number[] => { const e = 0.03, r = R(a, y), ra = (R(a + e, y) - R(a - e, y)) / (2 * e), ry = (R(a, y + 0.012) - R(a, y - 0.012)) / 0.024, c = Math.cos(a), d = Math.sin(a), ta = [ra * c - r * d, 0, ra * d + r * c], ty = [-OX + ry * c, 1, -OZ + ry * d], q = [ta[1] * ty[2] - ta[2] * ty[1], ta[2] * ty[0] - ta[0] * ty[2], ta[0] * ty[1] - ta[1] * ty[0]], l = (q[0] * c + q[2] * d < 0 ? -1 : 1) * Math.hypot(q[0], q[1], q[2]) || 1, v = [zn * (q[0] / l), q[1] / l, q[2] / l]; return v; }; // z funkcji promienia: kolumny są nierówne, średnia ze ścian dawała pionowe krawędzie
  const dZ = zrodlo.morphTargetDictionary ?? {}, dS = spodnie.morphTargetDictionary ?? {}, nazwy = Object.keys(m.morphTargetDictionary ?? {}), MZ = (gz.morphAttributes.position ?? []) as Atr[], MS = (gs.morphAttributes.position ?? []) as Atr[], ile0 = czesc >= 0 ? P.count : 0;
  for (const zn of [1, -1]) { const kand: { a: number; i: number }[] = [], L: { a: number; v: number[] }[] = [], cx = BIODRO.x + OX * (BIODRO.y - y0), cz = BIODRO.z + OZ * (BIODRO.y - y0);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); if (Math.abs(y - y0) > 6e-4 || x * zn <= 0 || Math.abs(x) > 0.3 || (C && Math.round(C.getX(i)) !== 0)) continue; kand.push({ a: Math.atan2(P.getZ(i) - cz, Math.abs(x) - cx), i }); }
    const blisko = (p: number, q: number) => Math.hypot(P.getX(p) - P.getX(q), P.getZ(p) - P.getZ(q)) < 6e-4, dodaj = (e: { v: number[] }, i: number) => { if (!e.v.some((q) => Math.abs(U.getX(q) - U.getX(i)) + Math.abs(U.getY(q) - U.getY(i)) < 8e-4)) e.v.push(i); }; // punkty szwu UV razem (kwantyzacja siatki rozsuwa je o ułamek milimetra)
    for (const { a, i } of kand) { const v = normalna(zn, a, y0); N.setXYZ(i, v[0], v[1], v[2]); } N.needsUpdate = true; // brzeg skóry nogi: ta sama normalna co pas nad nim (na cięciu siatki były poszarpane)
    for (const { a, i } of kand.sort((p, q) => p.a - q.a)) { const e = L[L.length - 1]; if (e && blisko(e.v[0], i)) dodaj(e, i); else L.push({ a, v: [i] }); } if (L.length > 8 && blisko(L[0].v[0], L[L.length - 1].v[0])) for (const i of L.pop()!.v) dodaj(L[0], i);
    if (L.length < 8) return; const kol = new Map<number, number>();
    for (const e of L) for (const i of e.v) { kol.set(i, ile0 + nowe.length); const g0 = e.v[0], r0 = Math.hypot(Math.abs(P.getX(g0)) - cx, P.getZ(g0) - cz), od0 = R(e.a, y0) - r0, v0 = naj(P.getX(g0), y0, P.getZ(g0)); /* wspólne położenie na szwie UV */
      for (const [h, y] of poziomy.entries()) { const t = BIODRO.y - y, k = ss(y0, 0.7, y), r = h ? R(e.a, y) - (od0 + (POD_SPODNIAMI - od0) * k) - (0.012 * ss(0.75, 0.85, y) + 0.006 * ss(0.69, 0.75, y) * Math.max(0, -Math.cos(e.a))) : r0, /* w głębi nogawki skóra dalej od materiału — nie przebija w biegu */ x = zn * (BIODRO.x + OX * t + Math.cos(e.a) * r), z = BIODRO.z + OZ * t + Math.sin(e.a) * r, v = h ? naj(x + zn * Math.cos(e.a) * POD_SPODNIAMI, y, z + Math.sin(e.a) * POD_SPODNIAMI) : -1;
        nowe.push({ zr: i, p: h ? [x, y, z] : [P.getX(i), P.getY(i), P.getZ(i)], n: normalna(zn, e.a, y), uv: [U.getX(i), U.getY(i) - 0.29 * (y - y0)], j: [0, 1, 2, 3].map((c) => (h ? ms[SJ.getComponent(v, c)] : mz[J.getComponent(i, c)]) ?? 0), w: [0, 1, 2, 3].map((c) => (h ? SW.getComponent(v, c) : W.getComponent(i, c))), v, v0, u: 1 - k }); } }
    for (let e = 0; e < L.length; e++) { const A = L[e].v, B = L[(e + 1) % L.length].v; let naU = 9, a = A[0], b = B[0]; for (const p of A) for (const q of B) { const u = Math.hypot(U.getX(p) - U.getX(q), U.getY(p) - U.getY(q)); if (u < naU) { naU = u; a = p; b = q; } }
      for (let h = 0; h < poziomy.length - 1; h++) { const p = kol.get(a)! + h, q = kol.get(b)! + h; if (zn > 0) tr.push(p, p + 1, q, q, p + 1, q + 1); else tr.push(p, q, p + 1, q, q + 1, p + 1); } } }
  const n = ile0 + nowe.length, zloz = (a: Atr | undefined, k: number, f: (v: (typeof nowe)[0], i: number) => ArrayLike<number>, Typ: new (l: number) => Float32Array | Uint16Array = Float32Array) => { const d = new Typ(n * k); if (a && ile0) for (let i = 0; i < ile0; i++) for (let c = 0; c < k; c++) d[i * k + c] = a.getComponent(i, c); nowe.forEach((v, i) => { const q = f(v, i); for (let c = 0; c < k; c++) d[(ile0 + i) * k + c] = q[c]; }); return new THREE.BufferAttribute(d, k); };
  const M = (g.morphAttributes.position ?? []) as Atr[], stare = ile0 ? g.attributes : {}, zero = new THREE.BufferAttribute(new Float32Array(n * 3), 3), mor = nazwy.map((nz, nr) => { const st = ile0 ? M[nr] : undefined, a = MZ[dZ[nz]], b = MS[dS[nz]], d = new Float32Array(n * 3); let mx = 0;
    nowe.forEach((q, i) => { const k = (ile0 + i) * 3, x = a?.getX(q.zr) ?? 0, y = a?.getY(q.zr) ?? 0, z = a?.getZ(q.zr) ?? 0; if (q.v < 0 || !b) { d[k] = x; d[k + 1] = y; d[k + 2] = z; } else { d[k] = b.getX(q.v) + (x - b.getX(q.v0)) * q.u; d[k + 1] = b.getY(q.v) + (y - b.getY(q.v0)) * q.u; d[k + 2] = b.getZ(q.v) + (z - b.getZ(q.v0)) * q.u; } mx = Math.max(mx, Math.abs(d[k]), Math.abs(d[k + 1]), Math.abs(d[k + 2])); });
    if (st) for (let i = 0; i < ile0; i++) { const x = st.getX(i), y = st.getY(i), z = st.getZ(i); d[i * 3] = x; d[i * 3 + 1] = y; d[i * 3 + 2] = z; if (x || y || z) mx = 1; } return mx < 2e-4 ? zero : new THREE.BufferAttribute(d, 3); });
  const wyn: Record<string, THREE.BufferAttribute> = { position: zloz(stare.position as Atr, 3, (v) => v.p), normal: zloz(stare.normal as Atr, 3, (v) => v.n), uv: zloz(stare.uv as Atr, 2, (v) => v.uv), skinIndex: zloz(stare.skinIndex as Atr, 4, (v) => v.j, Uint16Array), skinWeight: zloz(stare.skinWeight as Atr, 4, (v) => v.w) }; for (const k of Object.keys(stare)) if (!wyn[k]) { const a = stare[k] as Atr; wyn[k] = zloz(a, a.itemSize, (v) => (k === "_czesc" ? [czesc] : Array.from({ length: a.itemSize }, (_, c) => a.getComponent(v.zr, c)))); }
  const ind: number[] = []; if (ile0) for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (![a, b, c].every((v) => Math.round(C!.getX(v)) === czesc)) ind.push(a, b, c); } ind.push(...tr);
  for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); for (const k of Object.keys(wyn)) g.setAttribute(k, wyn[k]); g.morphAttributes.position = mor; g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(ind) : Uint16Array.from(ind), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.udo4k = true; g.userData.wierzModelu = ile0;
}
/** 2.2.0: na szwie z tyłu model ma wąskie zakładki i odwrócony pasek ścian między nimi. Zakładki są wykładane na płasko (na wysokość wierzchu tkaniny obok), a ściany, które nie patrzą do tyłu,
 *  dostają drugą stronę — tkanina jest zamknięta także w ruchu. MODEL: pas 3,2 cm, od 0,95 m w górę. */
function szewTylu(g: THREE.BufferGeometry): void {
  const ix = g.getIndex(); if (!ix || g.userData.szewTylu) return; g.userData.szewTylu = true; const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, tr = Array.from(ix.array), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), L: number[] = [], pas = (i: number) => Math.abs(P.getX(i)) < 0.016 && P.getZ(i) < -0.05 && P.getY(i) > 0.95;
  for (let i = 0; i < P.count; i++) if (pas(i)) L.push(i); const W = new Set(L), wierzch = L.map((i) => { let z = 0; for (const o of L) if (Math.abs(P.getY(o) - P.getY(i)) < 0.006) z = Math.min(z, P.getZ(o)); return z; }), ile = (i: number) => ss(0.95, 0.985, P.getY(i)) * (1 - ss(0.006, 0.016, Math.abs(P.getX(i)))); L.forEach((i, k) => P.setZ(i, P.getZ(i) + (wierzch[k] - P.getZ(i)) * ile(i))); P.needsUpdate = true;
  for (let t = 0; t < ix.count; t += 3) { const q = [tr[t], tr[t + 1], tr[t + 2]]; if (!q.every((i) => W.has(i))) continue; a.fromBufferAttribute(P, q[0]); b.fromBufferAttribute(P, q[1]).sub(a); c.fromBufferAttribute(P, q[2]).sub(a); b.cross(c); if (b.z > -0.3 * b.length()) tr.push(q[0], q[2], q[1]); }
  for (const i of L) { const t = ile(i); a.set(N.getX(i) * (1 - 0.8 * t), N.getY(i) * (1 - 0.8 * t), N.getZ(i) * (1 - t) - t).normalize(); N.setXYZ(i, a.x, a.y, a.z); } N.needsUpdate = true; g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(tr) : Uint16Array.from(tr), 1));
}
/** 2.2.0: środkowy szew spodenek (przód i tył, od kroku do pasa): sąsiednie punkty szły za lewym albo prawym udem, więc wąski pasek ścian na szwie rozchylał się i odwracał lewą stroną — ciemna
 *  „dziurka” pod gumką. Udział obu ud przechodzi teraz płynnie w poprzek szwu, a nad krokiem tkanina przy szwie trzyma się miednicy (jak wszyty klin), suma wag bez zmian. */
function wagiSzwu(m: THREE.SkinnedMesh): void {
  const g = m.geometry, P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, ix = (n: string) => m.skeleton.bones.findIndex((b) => b.name === n), l = ix("thigh_l"), r = ix("thigh_r"), md = ix("pelvis"); if (!J || !W || l < 0 || r < 0 || md < 0 || g.userData.wagiSzwu) return; g.userData.wagiSzwu = true;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i); if (Math.abs(x) > 0.13 || P.getY(i) < 0.84) continue; const M = new Map<number, number>(); for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (w > 0) M.set(J.getComponent(i, c), (M.get(J.getComponent(i, c)) ?? 0) + w); } const T = (M.get(l) ?? 0) + (M.get(r) ?? 0); if (T <= 0) continue; const w0 = [M.get(l) ?? 0, M.get(r) ?? 0], k = (1 - Math.abs(x) / 0.13) * ss(0.84, 0.92, P.getY(i)), s = ss(-0.13, 0.13, x), ud = 1 - 0.85 * ss(0.84, 0.94, P.getY(i)); M.set(l, w0[0] + (T * s * ud - w0[0]) * k); M.set(r, w0[1] + (T * (1 - s) * ud - w0[1]) * k); M.set(md, (M.get(md) ?? 0) + T * (1 - ud) * k);
    const L = [...M].sort((a, b) => b[1] - a[1]).slice(0, 4), S = L.reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { J.setComponent(i, c, L[c]?.[0] ?? 0); W.setComponent(i, c, (L[c]?.[1] ?? 0) / S); } } J.needsUpdate = W.needsUpdate = true;
}
/** 2.2.0: z tyłu pod paskiem tkanina modelu wchodziła 2 cm między pośladki i pod koszulką widać było ciemną zakładkę (jak dziurkę w szwie). Prawdziwe spodenki rozpinają się tam płasko:
 *  środek tyłu idzie po linii łączącej oba boki zakładki, łagodnie do zera nad krokiem. MODEL: szerokość 6 cm, wysokości. */
function plaskiTyl(g: THREE.BufferGeometry): void { if (g.userData.plaskiTyl) return; g.userData.plaskiTyl = true; plaskiSrodek(g, -1, 0.87, 0.94); }
/** 2.2.0: to samo z przodu — nad krokiem tkanina zapadała się w dołek, na białych spodenkach wyglądał jak dziurka. */
function plaskiPrzod(g: THREE.BufferGeometry): void { if (g.userData.plaskiPrzod) return; g.userData.plaskiPrzod = true; plaskiSrodek(g, 1, 0.855, 0.88); }
/** `st` — strona: -1 tył, 1 przód; `y0`–`y1` — od jakiej wysokości wygładzenie narasta do pełnego. */
function plaskiSrodek(g: THREE.BufferGeometry, st: 1 | -1, y0: number, y1: number): void {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, X = 0.06, L: number[] = []; for (let i = 0; i < P.count; i++) if (P.getZ(i) * st > -0.02 && P.getY(i) > 0.84 && N.getZ(i) * st > (st > 0 ? (P.getY(i) > 0.92 ? 0.15 : 0.33) : -0.4) && Math.abs(P.getX(i)) < 0.12) L.push(i);
  const bok = (zn: number, y: number): number => { let s = 0, w = 0; for (const i of L) { const dx = (P.getX(i) - zn * X) / 0.014, dy = (P.getY(i) - y) / 0.02, q = Math.exp(-dx * dx - dy * dy); s += q * P.getZ(i) * st; w += q; } return w > 1e-4 ? s / w : -9; }, nowe: [number, number, number][] = [];
  for (const i of L) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i) * st; if (Math.abs(x) > X) continue; const a = bok(-1, y), b = bok(1, y); if (a < -1 || b < -1) continue; const t = (x + X) / (2 * X), cel = a * (1 - t) + b * t + 0.003 * (1 - (x / X) ** 2), ile = ss(y0, y1, y); if (cel > z) nowe.push([i, (z + (cel - z) * ile) * st, ile]); }
  for (const [i, z, t] of nowe) { P.setZ(i, z); const nx = N.getX(i) * (1 - 0.8 * t), ny = N.getY(i) * (1 - 0.6 * t), nz = N.getZ(i) * (1 - t) + st * t, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); } P.needsUpdate = N.needsUpdate = true;
}
/** 2.2.0: w modelu nogawki rozchodzą się już na 0,93 m i pod gumką zostawała szpara ze ścianami — z przodu ciemna „dziurka”. Prawdziwe spodenki mają krok niżej: klin z istniejących
 *  punktów obu brzegów (te same wagi, morfy i UV, bez nowych wierzchołków) zszywa nogawki do KROK_SPODENEK, a w biegu napina się między udami. MODEL: wysokość kroku. */
const KROK_SPODENEK = 0.875;
export function klinKroku(g: THREE.BufferGeometry): number {
  const ix = g.getIndex(); if (!ix || g.userData.klinKroku) return 0; g.userData.klinKroku = true; const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, tr = Array.from(ix.array), n0 = tr.length, kopie: { i: number; dz: number }[] = [];
  for (const st of [1, -1]) { const A: [number, number][] = [], L: number[] = []; let gora = -1;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i), nz = N.getZ(i) * st, x = Math.abs(P.getX(i)); if (P.getZ(i) * st > 0.03 && y > KROK_SPODENEK && y < 0.94 && x < 0.045 && nz > 0.3) L.push(i); } L.sort((p, q) => Math.abs(P.getX(p)) - Math.abs(P.getX(q))); // w każdym rzędzie punkt najbliżej środka = brzeg szpary
    for (const i of L) if (Math.abs(P.getX(i)) < 0.0015 && (gora < 0 || P.getY(i) < P.getY(gora))) gora = i; if (gora < 0) continue;
    for (const i of L) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x < 0.004 || y >= P.getY(gora)) continue; let b = -1, bd = 0.006; for (const j of L) { const d = Math.hypot(P.getX(j) + x, P.getY(j) - y, P.getZ(j) - z); if (P.getX(j) < 0 && d < bd) { bd = d; b = j; } } if (b >= 0 && !A.some(([q]) => Math.abs(P.getY(q) - y) < 0.0025)) A.push([i, b]); }
    A.sort((p, q) => P.getY(q[0]) - P.getY(p[0])); if (!A.length) continue;

    { const bl = (i: number, j: number) => Math.abs(P.getX(i) - P.getX(j)) + Math.abs(P.getY(i) - P.getY(j)) + Math.abs(P.getZ(i) - P.getZ(j)) < 1e-4, brzeg = A.slice(1).flat() /* 2.3.0: szczyt klina bez kopii — przesunięty zostawiał nad klinem szparę */, M = new Map<number, number>(); for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.05 && brzeg.some((q) => bl(i, q))) M.set(i, -1);
      // ściany szpary dostają własne punkty 1,5 mm za klinem — wspólne normalne ściągały światło w dół i na szwie zostawała ciemna kreska
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let t = 0; t < n0; t += 3) { const q = [tr[t], tr[t + 1], tr[t + 2]]; if (!q.some((i) => M.has(i)) || q.some((i) => i >= P.count)) continue; a.fromBufferAttribute(P, q[0]); b.fromBufferAttribute(P, q[1]).sub(a); c.fromBufferAttribute(P, q[2]).sub(a); b.cross(c).normalize(); if (b.z * st >= 0.3) continue;
        for (let e = 0; e < 3; e++) { const v = M.get(q[e]); if (v == null) continue; let n = v; if (n < 0) { n = P.count + kopie.length; kopie.push({ i: q[e], dz: -0.0015 * st }); M.set(q[e], n); } tr[t + e] = n; } } }
    const dodaj = (a: number, b: number, c: number) => (st > 0 ? tr.push(a, b, c) : tr.push(a, c, b));
    dodaj(gora, A[0][1], A[0][0]); for (let k = 0; k + 1 < A.length; k++) { const [r, l] = A[k], [r2, l2] = A[k + 1]; dodaj(l, l2, r); dodaj(r, l2, r2); }
    for (let i = 0; i < P.count; i++) { const ax = Math.abs(P.getX(i)), y = P.getY(i), nz = N.getZ(i) * st; if (P.getZ(i) * st < 0.09 - (st < 0 ? 0.06 : 0) || nz < 0.25) continue; const t = 0.92 * ss(0.075, 0.03, ax) * ss(0.85, 0.875, y) * ss(0.99, 0.95, y); if (t <= 0) continue; // światło równe na całym klinie i nad nim
      const x = N.getX(i) * (1 - t), v = N.getY(i) * (1 - t), z = N.getZ(i) * (1 - t) + st * t, l = Math.hypot(x, v, z) || 1; N.setXYZ(i, x / l, v / l, z / l); } }
  const nV = P.count + kopie.length, dluzszy = (a: Atr, przesun: boolean): Atr => { const k = a.itemSize, d = new (a.array.constructor as new (n: number) => Float32Array)(nV * k), w = new THREE.BufferAttribute(d, k, a.normalized); for (let i = 0; i < nV; i++) { const q = i < P.count ? null : kopie[i - P.count], z = q ? q.i : i; for (let c = 0; c < k; c++) w.setComponent(i, c, a.getComponent(z, c)); if (q && przesun) w.setZ(i, a.getZ(z) + q.dz); } return w as Atr; };
  if (kopie.length) { const m = g.morphAttributes; for (const n of Object.keys(m) as (keyof typeof m)[]) m[n] = (m[n] as Atr[]).map((a) => dluzszy(a, false)) as never; for (const n of Object.keys(g.attributes)) g.setAttribute(n, dluzszy(g.getAttribute(n) as Atr, n === "position")); }
  g.setIndex(new THREE.BufferAttribute(nV > 65535 ? Uint32Array.from(tr) : Uint16Array.from(tr), 1)); return (tr.length - n0) / 3;
}
/** 2.3.0: szew z przodu na środku spodenek. Punkty obu połówek leżą w jednym miejscu, ale miały różne wagi kości i morfy — w pozie i u innej budowy szew się rozchodził i zostawała czarna kreska.
 *  Punkty z tego samego miejsca dostają wspólne wagi i morfy. Zwraca liczbę zszytych miejsc. */
export function zszyjSrodek(g: THREE.BufferGeometry): number {
  if (g.userData.zszytySrodek) return 0; g.userData.zszytySrodek = true; const P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, M = (g.morphAttributes.position ?? []) as Atr[], G: number[][] = []; if (!J || !W) return 0;
  for (let i = 0; i < P.count; i++) { if (Math.abs(P.getX(i)) > 0.05 || P.getY(i) < 0.84 || P.getZ(i) < 0.03) continue; /* tył ma wagi z wagiSzwu */ const q = G.find(([j]) => Math.abs(P.getX(i) - P.getX(j)) < 0.0005 && Math.abs(P.getY(i) - P.getY(j)) < 0.0014 && Math.abs(P.getZ(i) - P.getZ(j)) < 0.0009); /* w pionie szerzej: rzędy zachodziły na siebie o 1 mm i odwrócony skrawek był czarny */ if (q) q.push(i); else G.push([i]); }
  { const sam0 = G.filter((q) => Math.abs(P.getX(q[0])) < 0.0025 && P.getZ(q[0]) > 0.05).sort((a, b) => Math.sign(P.getZ(a[0])) - Math.sign(P.getZ(b[0])) || P.getY(a[0]) - P.getY(b[0])), ix = g.getIndex()!, kr = new Map<string, [number, number, number]>(), gr = new Map<number, number[]>(); for (const q of G) for (const i of q) gr.set(i, q);
    for (let t = 0; t < ix.count; t += 3) for (let e = 0; e < 3; e++) { const a = gr.get(ix.getX(t + e)), b = gr.get(ix.getX(t + ((e + 1) % 3))); if (!a || !b || a === b) continue; const k = a[0] < b[0] ? `${a[0]},${b[0]}` : `${b[0]},${a[0]}`, w = kr.get(k); if (w) w[2]++; else kr.set(k, [a[0], b[0], 1]); }
    const otw = new Set<number>(); for (const [a, b, n] of kr.values()) if (n === 1) { otw.add(a); otw.add(b); } // na szwie połówki mają punkty na różnych wysokościach — łączą się po dwa w połowie drogi
    const sam = sam0.filter((q) => otw.has(q[0])); for (let i = 0; i + 1 < sam.length; i++) { const a = sam[i], b = sam[i + 1]; if (kr.has(a[0] < b[0] ? `${a[0]},${b[0]}` : `${b[0]},${a[0]}`) || Math.hypot(P.getY(a[0]) - P.getY(b[0]), P.getZ(a[0]) - P.getZ(b[0])) > 0.012) continue; a.push(...b.splice(0)); i++; } }
  const N = g.getAttribute("normal") as Atr; for (const q of G) for (const st of [1, -1]) { const l = q.filter((i) => N.getZ(i) * st > 0.15); if (l.length < 2) continue; let x = 0, y = 0, z = 0; for (const i of l) { x += N.getX(i); y += N.getY(i); z += N.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of l) N.setXYZ(i, x / d, y / d, z / d); } N.needsUpdate = true; // jedno światło na szwie — gęsta siatka odsuwa środki boków wzdłuż normalnych i różne normalne rozrywały szew
  let ile = 0; const bajty = !(W.array instanceof Float32Array); for (const q of G) { if (q.length < 2) continue; ile++; for (const A of [P, ...M]) for (let c = 0; c < 3; c++) { let v = 0; for (const i of q) v += A.getComponent(i, c); for (const i of q) A.setComponent(i, c, v / q.length); }
    const m = new Map<number, number>(); for (const i of q) for (let c = 0; c < 4; c++) m.set(J.getComponent(i, c), (m.get(J.getComponent(i, c)) ?? 0) + W.getComponent(i, c)); const Z = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), r = Z.reduce((a, b) => a + b[1], 0) || 1, w = [0, 1, 2, 3].map((c) => (Z[c]?.[1] ?? 0) / r); if (bajty) { for (let c = 0; c < 4; c++) w[c] = Math.round(w[c] * 255) / 255; w[0] += 1 - w[0] - w[1] - w[2] - w[3]; } /* bajty razem 255 — inaczej punkt ucieka o milimetry */ for (const i of q) for (let c = 0; c < 4; c++) { J.setComponent(i, c, Z[c]?.[0] ?? 0); W.setComponent(i, c, w[c]); } }
  P.needsUpdate = J.needsUpdate = W.needsUpdate = true; for (const m of M) m.needsUpdate = true; return ile;
}
/** LJ1: dół nogawki w modelu falował o 3–8 mm (najniżej od środka uda, najwyżej z boku), a lajkry kończą się na stałej wysokości — miejscami wychodziły spod brzegu. Cały rząd brzegu
 *  schodzi na KROJ_SPODENEK.brzeg; następny rząd siatki jest dopiero 14 mm wyżej. `czesc` ≥ 0 — scalona siatka planu dalszego. */
function rownyBrzegNogawki(g: THREE.BufferGeometry, czesc: number): void {
  if (g.userData.rownyNog4k) return; g.userData.rownyNog4k = true; const P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined; if (czesc >= 0 && !C) return;
  for (let i = 0; i < P.count; i++) if ((czesc < 0 || Math.round(C!.getX(i)) === czesc) && P.getY(i) < KROJ_SPODENEK.brzeg + 0.0095) P.setY(i, KROJ_SPODENEK.brzeg);
  // getr uproszczonej postaci: górny brzeg falował o 2 cm (ząbki nad łydką rezerwowych), teraz na jednej wysokości
  if (czesc === 5) for (let i = 0; i < P.count; i++) if (Math.round(C!.getX(i)) === 6 && P.getY(i) > GETR_LOD - 0.01) P.setY(i, GETR_LOD); P.needsUpdate = true;
}
/** Getr uproszczonej postaci (i skóra tuż nad jego brzegiem) idzie za łydką, nie za udem: pod kolanem rzadkie punkty dzieliły się między oba, więc w siadzie prosty brzeg getra łamał się w ząbki. */
function getrZaLydka(m: THREE.SkinnedMesh, strojLod: boolean): void {
  const g = m.geometry, P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined; if (!C || !J || !W || g.userData.getrZaLydka) return; g.userData.getrZaLydka = true;
  const nr = (n: string) => m.skeleton.bones.findIndex((b) => b.name === n), L = [nr("calf_l"), nr("calf_r")], uda = new Set(m.skeleton.bones.map((b, i) => (/^thigh/.test(b.name) ? i : -1)).filter((i) => i >= 0)); if (L.some((i) => i < 0)) return;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), ile = strojLod ? (Math.round(C.getX(i)) === 6 ? 1 : 0) : Math.abs(P.getX(i)) < 0.36 ? 1 - ss(0.495, 0.545, y) : 0; if (ile <= 0 || y > 0.56) continue; const w = new Map<number, number>(); let oddane = 0; for (let c = 0; c < 4; c++) { const j = J.getComponent(i, c), v = W.getComponent(i, c); if (v <= 0) continue; const d = uda.has(j) ? v * ile : 0; oddane += d; w.set(j, (w.get(j) ?? 0) + v - d); } if (!oddane) continue;
    const l = L[P.getX(i) >= 0 ? 0 : 1]; w.set(l, (w.get(l) ?? 0) + oddane); const q = [...w].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), s = q.reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { J.setComponent(i, c, q[c]?.[0] ?? 0); W.setComponent(i, c, (q[c]?.[1] ?? 0) / s); } } J.needsUpdate = W.needsUpdate = true;
}
/** Górny brzeg getra na uproszczonych siatkach (m); niższe getry przycina shader (ubior3d.goraGetraLod). */
export const GETR_LOD = 0.525;
/** Podwinięcie nogawki: w modelu oba rzędy brzegu leżą w jednym miejscu, a połowa ścianek między nimi zniknęła — od spodu, przy zgiętej nodze i we wślizgu wychodziły zęby. Dolny rząd idzie
 *  2,4 mm do środka i 1,5 mm w górę (grubość podwiniętej tkaniny), z pełnym pierścieniem ścianek; wagi i morfy bierze z punktu nad sobą, więc podwinięcie nie rozchodzi się w ruchu. */
function rantNogawki(g: THREE.BufferGeometry): void {
  const ix = g.getIndex(); if (!ix || g.userData.rantNog4k) return; g.userData.rantNog4k = true; const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, M = (g.morphAttributes.position ?? []) as Atr[], G = KROJ_SPODENEK.brzeg + 0.0066, tr: number[] = [];
  const strefa = (i: number) => P.getY(i) < G, pary: number[] = [], gora: Set<number>[] = [new Set(), new Set()], dol: Set<number>[] = [new Set(), new Set()], str = (i: number) => (P.getX(i) < 0 ? 1 : 0);
  for (let t = 0; t < ix.count; t += 3) { const q = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], ile = q.filter(strefa).length; if (ile === 3) continue; tr.push(...q); if (ile) for (const i of q) if (strefa(i)) gora[str(i)].add(i); }
  for (let i = 0; i < P.count; i++) if (strefa(i) && !gora[str(i)].has(i)) dol[str(i)].add(i);
  const os = (i: number) => { const t = BIODRO.y - P.getY(i), x = Math.abs(P.getX(i)) - BIODRO.x - OX * t, z = P.getZ(i) - BIODRO.z - OZ * t; return { i, a: Math.atan2(z, x), r: Math.hypot(x, z) }; };
  for (const s2 of [0, 1]) { const zn = s2 ? -1 : 1, U: { i: number; a: number; r: number }[] = []; for (const q of [...gora[s2]].map(os).sort((p, q) => p.a - q.a)) { const o = U[U.length - 1]; if (!o || q.a - o.a > 0.004) U.push(q); } const wol = [...dol[s2]]; if (U.length < 12 || wol.length < U.length) return; // inny model — zostaje jak był
    const nizej = U.map((u) => { const i = wol.pop()!, y = P.getY(u.i) + 0.0015, t = BIODRO.y - y, r = u.r - 0.0024, c = Math.cos(u.a), d = Math.sin(u.a); P.setXYZ(i, zn * (BIODRO.x + OX * t + c * r), y, BIODRO.z + OZ * t + d * r); N.setXYZ(i, -zn * c * 0.75, -0.66, -d * 0.75);
      if (J && W) for (let k = 0; k < 4; k++) { J.setComponent(i, k, J.getComponent(u.i, k)); W.setComponent(i, k, W.getComponent(u.i, k)); } for (const m of M) m.setXYZ(i, m.getX(u.i), m.getY(u.i), m.getZ(u.i)); pary.push(i, u.i); return i; });
    for (let k = 0; k < U.length; k++) { const n = (k + 1) % U.length, a = U[k].i, b = U[n].i, c = nizej[k], d = nizej[n]; if (zn > 0) tr.push(a, b, c, c, b, d); else tr.push(a, c, b, c, d, b); } }
  g.userData.podwiniecie = pary; // [punkt podwinięcia, punkt brzegu nad nim, …]
  g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(tr) : Uint16Array.from(tr), 1)); P.needsUpdate = N.needsUpdate = true; if (J && W) J.needsUpdate = W.needsUpdate = true; for (const m of M) m.needsUpdate = true;
}
/** rantNogawki w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function rantNogawkiKroki(g: THREE.BufferGeometry): Promise<void> {
  const ix = g.getIndex(); if (pora()) await oddechKroku(); if (!ix || g.userData.rantNog4k) return; if (pora()) await oddechKroku(); g.userData.rantNog4k = true; if (pora()) await oddechKroku(); const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, M = (g.morphAttributes.position ?? []) as Atr[], G = KROJ_SPODENEK.brzeg + 0.0066, tr: number[] = [];
  if (pora()) await oddechKroku(); const strefa = (i: number) => P.getY(i) < G, pary: number[] = [], gora: Set<number>[] = [new Set(), new Set()], dol: Set<number>[] = [new Set(), new Set()], str = (i: number) => (P.getX(i) < 0 ? 1 : 0);
  if (pora()) await oddechKroku(); for (let t = 0; t < ix.count; t += 3) { if (poraP(kL25_)) await oddechKroku();  const q = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], ile = q.filter(strefa).length; if (ile === 3) continue; if (poraP(kL23_)) await oddechKroku(); tr.push(...q); if (poraP(kL24_)) await oddechKroku(); if (ile) for (const i of q) if (strefa(i)) gora[str(i)].add(i); }
  if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL26_)) await oddechKroku(); if (strefa(i) && !gora[str(i)].has(i)) dol[str(i)].add(i); }
  if (pora()) await oddechKroku(); const os = (i: number) => { const t = BIODRO.y - P.getY(i), x = Math.abs(P.getX(i)) - BIODRO.x - OX * t, z = P.getZ(i) - BIODRO.z - OZ * t; return { i, a: Math.atan2(z, x), r: Math.hypot(x, z) }; };
  if (pora()) await oddechKroku(); for (const s2 of [0, 1]) { if (poraP(kL32_)) await oddechKroku();  const zn = s2 ? -1 : 1, U: { i: number; a: number; r: number }[] = []; if (poraP(kL28_)) await oddechKroku(); for (const q of [...gora[s2]].map(os).sort((p, q) => p.a - q.a)) { const o = U[U.length - 1]; if (poraP(kL27_)) await oddechKroku(); if (!o || q.a - o.a > 0.004) U.push(q); } const wol = [...dol[s2]]; if (U.length < 12 || wol.length < U.length) return; // inny model — zostaje jak był
    if (poraP(kL29_)) await oddechKroku(); const nizej = (await mapaPo(U, (u) => { const i = wol.pop()!, y = P.getY(u.i) + 0.0015, t = BIODRO.y - y, r = u.r - 0.0024, c = Math.cos(u.a), d = Math.sin(u.a); P.setXYZ(i, zn * (BIODRO.x + OX * t + c * r), y, BIODRO.z + OZ * t + d * r); N.setXYZ(i, -zn * c * 0.75, -0.66, -d * 0.75);
      if (J && W) for (let k = 0; k < 4; k++) { J.setComponent(i, k, J.getComponent(u.i, k)); W.setComponent(i, k, W.getComponent(u.i, k)); } for (const m of M) m.setXYZ(i, m.getX(u.i), m.getY(u.i), m.getZ(u.i)); pary.push(i, u.i); return i; }));
    if (poraP(kL31_)) await oddechKroku(); for (let k = 0; k < U.length; k++) { const n = (k + 1) % U.length, a = U[k].i, b = U[n].i, c = nizej[k], d = nizej[n]; if (poraP(kL30_)) await oddechKroku(); if (zn > 0) tr.push(a, b, c, c, b, d); else tr.push(a, c, b, c, d, b); } }
  if (pora()) await oddechKroku(); g.userData.podwiniecie = pary; // [punkt podwinięcia, punkt brzegu nad nim, …]
  if (pora()) await oddechKroku(); g.setIndex(new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(tr) : Uint16Array.from(tr), 1)); if (pora()) await oddechKroku(); P.needsUpdate = N.needsUpdate = true; if (pora()) await oddechKroku(); if (J && W) J.needsUpdate = W.needsUpdate = true; if (pora()) await oddechKroku(); for (const m of M) { if (poraP(kL33_)) await oddechKroku(); m.needsUpdate = true; }
}
/** Przesunięcia wierzchołków spodenek (na SKROT) w `userData.nogawka4k`: brzeg idzie w górę po powierzchni bazowych spodenek (ta sama sylwetka, krótsza nogawka), przy brzegu
 *  najmniej 15 mm od uda — wyżej udo jest grubsze. */
function nogawka(g: THREE.BufferGeometry, czesc: number, R: Promien, Rs: Promien): void {
  if (g.userData.nogawka4k) return; const P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined, D = new Float32Array(P.count * 3); if (czesc >= 0 && !C) return;
  for (let i = 0; i < P.count; i++) { if (czesc >= 0 && Math.round(C!.getX(i)) !== czesc) continue; const x0 = P.getX(i), y = P.getY(i), zn = x0 < 0 ? -1 : 1, x = Math.abs(x0), z = P.getZ(i); if (y > KROJ_SPODENEK.pas) continue;
    const dy = SKROT * (1 - ss(KROJ_SPODENEK.brzeg + 0.015, KROJ_SPODENEK.pas, y)), t = BIODRO.y - y, qx = x - BIODRO.x - OX * t, qz = z - BIODRO.z - OZ * t, r = Math.hypot(qx, qz) || 1, a = Math.atan2(qz, qx);
    const r2 = Math.max(r + Rs(a, y + dy) - Rs(a, y), R(a, y + dy) - POD_SPODNIAMI + 0.015 * (1 - ss(0.69, 0.8, y))), k = r2 / r, sr = ss(0, 0.03, x); D[i * 3] = zn * (-OX * dy + qx * (k - 1)) * sr; D[i * 3 + 1] = dy; D[i * 3 + 2] = -OZ * dy + qz * (k - 1); }
  // podwinięcie jedzie razem z brzegiem: liczone z własnego położenia schodziło miejscami niżej niż brzeg i spod nogawki wystawały szare „ząbki”
  const pary = (czesc < 0 ? g.userData.podwiniecie : undefined) as number[] | undefined; if (pary) for (let k = 0; k < pary.length; k += 2) for (let c = 0; c < 3; c++) D[pary[k] * 3 + c] = D[pary[k + 1] * 3 + c];
  g.userData.nogawka4k = D; g.userData.promUda = { R, Rs, czesc };
}
/** nogawka w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function nogawkaKroki(g: THREE.BufferGeometry, czesc: number, R: Promien, Rs: Promien): Promise<void> {
  if (g.userData.nogawka4k) return; if (pora()) await oddechKroku(); const P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined, D = new Float32Array(P.count * 3); if (pora()) await oddechKroku(); if (czesc >= 0 && !C) return;
  if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL21_)) await oddechKroku();  if (czesc >= 0 && Math.round(C!.getX(i)) !== czesc) continue; if (poraP(kL18_)) await oddechKroku(); const x0 = P.getX(i), y = P.getY(i), zn = x0 < 0 ? -1 : 1, x = Math.abs(x0), z = P.getZ(i); if (y > KROJ_SPODENEK.pas) continue;
    if (poraP(kL19_)) await oddechKroku(); const dy = SKROT * (1 - ss(KROJ_SPODENEK.brzeg + 0.015, KROJ_SPODENEK.pas, y)), t = BIODRO.y - y, qx = x - BIODRO.x - OX * t, qz = z - BIODRO.z - OZ * t, r = Math.hypot(qx, qz) || 1, a = Math.atan2(qz, qx);
    if (poraP(kL20_)) await oddechKroku(); const r2 = Math.max(r + Rs(a, y + dy) - Rs(a, y), R(a, y + dy) - POD_SPODNIAMI + 0.015 * (1 - ss(0.69, 0.8, y))), k = r2 / r, sr = ss(0, 0.03, x); D[i * 3] = zn * (-OX * dy + qx * (k - 1)) * sr; D[i * 3 + 1] = dy; D[i * 3 + 2] = -OZ * dy + qz * (k - 1); }
  // podwinięcie jedzie razem z brzegiem: liczone z własnego położenia schodziło miejscami niżej niż brzeg i spod nogawki wystawały szare „ząbki”
  if (pora()) await oddechKroku(); const pary = (czesc < 0 ? g.userData.podwiniecie : undefined) as number[] | undefined; if (pora()) await oddechKroku(); if (pary) for (let k = 0; k < pary.length; k += 2) { if (poraP(kL22_)) await oddechKroku(); for (let c = 0; c < 3; c++) D[pary[k] * 3 + c] = D[pary[k + 1] * 3 + c]; }
  if (pora()) await oddechKroku(); g.userData.nogawka4k = D; if (pora()) await oddechKroku(); g.userData.promUda = { R, Rs, czesc };
}
// ————————————————————————————— dół koszulki na podniesionym udzie —————————————————————————————
/** Dół koszulki był przypięty do uda jak spodenki (waga do 0,8), więc przy podniesionej nodze zwijał się pod nogawkę i spodenki wychodziły przez materiał. Tkanina wisi teraz głównie na
 *  miednicy, a shader (GLSL_UDO_4K) kładzie ją na udzie. Atrybut `aUdo` = 1 + odstęp koszulki od spodenek w spoczynku (m); 0 — wierzchołek bez korekty. */
/** Część wagi ud, którą dół koszulki oddaje miednicy (kurtki i marynarki biorą ją z powrotem: odziez4k.wagiUd). */
const ODDANE = 0.6;
function dolNaUdzie(m: THREE.SkinnedMesh, czesc: number, Rs: Promien): void {
  const g = m.geometry, P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, A = new Float32Array(P.count); if (g.getAttribute("aUdo") || !J || !W || (czesc >= 0 && !C)) return;
  const ix = (n: string) => m.skeleton.bones.findIndex((b) => b.name === n), mi = ix("pelvis"), ud = [ix("thigh_l"), ix("thigh_r")], j = [0, 0, 0, 0], w = [0, 0, 0, 0];
  for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i), z = P.getZ(i); if (y > 1.32 || x > 0.27 || (czesc >= 0 && Math.round(C!.getX(i)) !== czesc)) continue; const t = BIODRO.y - y, qx = x - BIODRO.x - OX * t, qz = z - BIODRO.z - OZ * t; A[i] = 1 + Math.max(0.004, Math.hypot(qx, qz) - Rs(Math.atan2(qz, qx), Math.min(0.92, Math.max(0.8, y))));
    if (mi < 0) continue; let oddane = 0, slot = -1, wolny = -1; for (let c = 0; c < 4; c++) { j[c] = J.getComponent(i, c); w[c] = W.getComponent(i, c); if (ud.includes(j[c])) { const d = w[c] * ODDANE; w[c] -= d; oddane += d; } if (j[c] === mi && w[c] > 0) slot = c; else if (w[c] <= 0) wolny = c; } if (!oddane) continue; if (slot < 0 && wolny < 0) continue; if (slot < 0) { slot = wolny; j[slot] = mi; w[slot] = 0; } w[slot] += oddane; for (let c = 0; c < 4; c++) { J.setComponent(i, c, j[c]); W.setComponent(i, c, w[c]); } }
  J.needsUpdate = W.needsUpdate = true; if (mi >= 0) g.userData.udaOddane = { mi, ud, ile: ODDANE }; g.setAttribute("aUdo", new THREE.BufferAttribute(A, 1));
}
const v3 = (x: number, y: number, z: number) => `vec3(${x.toFixed(5)}, ${y.toFixed(5)}, ${z.toFixed(5)})`;
/** Po kościach: wierzchołek koszulki nie bliżej osi uda (biodro → kolano, z macierzy kości) niż spodenki pod nim — pchany wzdłuż przodu uda (tył: do tyłu), miękko; normalna pochyla się z nim. */
const GLSL_UDO_4K = /* glsl */ `
#ifdef USE_SKINNING
if (aUdo > 0.5) { float gU = aUdo - 1.0, zU = position.x < 0.0 ? -1.0 : 1.0; vec3 przP = normalize(mat3(bindMatrixInverse) * mat3(getBoneMatrix(uUdoK.z)) * mat3(bindMatrix) * vec3(0.0, 0.0, 1.0));
  for (int s = 0; s < 2; s++) { float zn = s == 0 ? 1.0 : -1.0; vec3 m3 = vec3(zn, 1.0, 1.0), H0 = ${v3(BIODRO.x, BIODRO.y, BIODRO.z)} * m3, A0 = normalize(${v3(KOLANO.x, KOLANO.y, KOLANO.z)} * m3 - H0), F0 = normalize(vec3(0.0, 0.0, 1.0) - A0 * A0.z), S0 = cross(A0, F0), p0 = position - H0;
    mat4 M = bindMatrixInverse * getBoneMatrix(s == 0 ? uUdoK.x : uUdoK.y) * bindMatrix; vec3 F = mat3(M) * F0; float sk = length(F); F /= sk; vec3 A = normalize(mat3(M) * A0), S = cross(A, F), p = transformed - (M * vec4(H0, 1.0)).xyz;
    float a0 = dot(p0, F0), wl = zU * zn > 0.0 ? smoothstep(0.0, 0.05, abs(position.x)) : 0.0, r = mix(0.122, length(vec2(a0, dot(p0, S0))) - gU + 0.007, wl) * sk, t = dot(p, A), b = dot(p, S), q = r * r - b * b - (t < 0.0 ? t * t : 0.0); if (q <= 0.0) continue; float zg = dot(A, przP) - A0.z; /* zgięcie uda względem miednicy: przód koszulki reaguje na nogę w górze, tył na nogę z tyłu */
    float zf = a0 < 0.0 ? -1.0 : 1.0, d = sqrt(q) - dot(p, F) * zf, k = 0.014, ile = d > k ? d : d > -k ? (d + k) * (d + k) / (4.0 * k) : 0.0; ile = min(ile, 0.17) * smoothstep(1.24, 1.12, position.y) * smoothstep(0.0, 0.3, q / (r * r)) * smoothstep(0.03, 0.22, zg * zf); transformed += F * zf * ile;
    #if !defined(FLAT_SHADED) && defined(USE_UDO_N)
    vNormal = normalize(mix(vNormal, normalize(normalMatrix * F) * zf, min(0.75, ile * 16.0)));
    #endif
  } }
#endif`;
/** Hak na materiale koszulki (plan bliski i dalszy): układanie dołu na udzie. `kosci` — numery kości ud i miednicy w szkielecie siatki. */
export function koszulkaNaUdzie(m: THREE.Material, kosci: [number, number, number]): void {
  if (m.userData.naUdzie4k || kosci.some((k) => k < 0)) return; m.userData.naUdzie4k = true; const pop = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m), u = { value: new THREE.Vector3(...kosci) };
  m.onBeforeCompile = (sh, r) => { pop(sh, r); sh.uniforms.uUdoK = u; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#define USE_UDO_N\n#include <common>\nattribute float aUdo; uniform vec3 uUdoK;").replace("#include <skinning_vertex>", `#include <skinning_vertex>${GLSL_UDO_4K}`); };
  m.customProgramCacheKey = () => klucz() + "|udo2";
}
/** Gęsta siatka spodenek z bliska (podział jak koszulka HD): gładki obrys nogawki i miejsce na fałdy; przesunięcia nogawki przechodzą na nią jako atrybut. */
function gesteSpodenki(g: THREE.BufferGeometry): void {
  const D = g.userData.nogawka4k as Float32Array | undefined; if (!D || g.userData.hdGeo) return; g.setAttribute("aNog", new THREE.BufferAttribute(D, 3)); const h = koszulkaHD(g); g.deleteAttribute("aNog");
  h.userData.nogawka4k = (h.getAttribute("aNog") as THREE.BufferAttribute).array; h.deleteAttribute("aNog"); { const P = h.getAttribute("position") as Atr, N = h.getAttribute("normal") as Atr; for (let i = 0; i < N.count; i++) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < 0.5) N.setXYZ(i, 0, 0, P.getZ(i) < 0 ? -1 : 1); } /* w kroku obie nogawki stykają się ścianami i normalne się znosiły: zerowy wektor dawał czarny punkt */ h.name = "Spodenki_HD"; h.userData.promUda = g.userData.promUda; rownaNogawka(g, h); g.userData.hdGeo = h;
}
/** gesteSpodenki w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function gesteSpodenkiKroki(g: THREE.BufferGeometry): Promise<void> {
  const D = g.userData.nogawka4k as Float32Array | undefined; if (pora()) await oddechKroku(); if (!D || g.userData.hdGeo) return; if (pora()) await oddechKroku(); g.setAttribute("aNog", new THREE.BufferAttribute(D, 3)); if (pora()) await oddechKroku(); const h = (await koszulkaHDKroki(g)); if (pora()) await oddechKroku(); g.deleteAttribute("aNog");
  if (pora()) await oddechKroku(); h.userData.nogawka4k = (h.getAttribute("aNog") as THREE.BufferAttribute).array; if (pora()) await oddechKroku(); h.deleteAttribute("aNog"); if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const P = h.getAttribute("position") as Atr, N = h.getAttribute("normal") as Atr; if (pora()) await oddechKroku(); for (let i = 0; i < N.count; i++) { if (poraP(kL17_)) await oddechKroku(); if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < 0.5) N.setXYZ(i, 0, 0, P.getZ(i) < 0 ? -1 : 1); } } /* w kroku obie nogawki stykają się ścianami i normalne się znosiły: zerowy wektor dawał czarny punkt */ if (pora()) await oddechKroku(); h.name = "Spodenki_HD"; if (pora()) await oddechKroku(); h.userData.promUda = g.userData.promUda; if (pora()) await oddechKroku(); rownaNogawka(g, h); if (pora()) await oddechKroku(); g.userData.hdGeo = h;
}
/** Podział wypycha środki boków wzdłuż normalnej, a na podwinięciu (dwie warstwy co 2 mm) robił z tego ząbki — widać je od spodu, przy zgiętej nodze i we wślizgu. Punkty podwinięcia
 *  leżą więc na łuku wokół uda dokładnie między sąsiadami: ta sama wysokość, promień i przesunięcia morfów co średnia z końców boku. */
function rownaNogawka(g: THREE.BufferGeometry, h: THREE.BufferGeometry): void {
  const P0 = g.getAttribute("position") as Atr, N0 = g.getAttribute("normal") as Atr, P = h.getAttribute("position") as Atr, N = h.getAttribute("normal") as Atr, I = h.getIndex()!.array, n0 = P0.count, rod = new Int32Array((P.count - n0) * 2).fill(-1), M = (h.morphAttributes.position ?? []) as Atr[], G = KROJ_SPODENEK.brzeg + 0.0058;
  for (let t = 0; t + 11 < I.length; t += 12) { const a = I[t], ab = I[t + 1], ca = I[t + 2], b = I[t + 4], bc = I[t + 5], c = I[t + 8]; for (const [v, p, q] of [[ab, a, b], [bc, b, c], [ca, c, a]]) if (v >= n0) { rod[(v - n0) * 2] = p; rod[(v - n0) * 2 + 1] = q; } }
  for (let v = n0; v < P.count; v++) { const a = rod[(v - n0) * 2], b = rod[(v - n0) * 2 + 1]; if (a < 0 || a >= n0 || b >= n0 || P0.getY(a) > G || P0.getY(b) > G) continue; const y = (P0.getY(a) + P0.getY(b)) / 2, zn = P0.getX(a) < 0 ? -1 : 1, os = (i: number) => { const t = BIODRO.y - P0.getY(i), x = P0.getX(i) * zn - BIODRO.x - OX * t, z = P0.getZ(i) - BIODRO.z - OZ * t; return [Math.atan2(z, x), Math.hypot(x, z)]; }, [ka, ra] = os(a), [kb, rb] = os(b), k = ka + Math.atan2(Math.sin(kb - ka), Math.cos(kb - ka)) / 2, r = (ra + rb) / 2, t = BIODRO.y - y;
    P.setXYZ(v, zn * (BIODRO.x + OX * t + Math.cos(k) * r), y, BIODRO.z + OZ * t + Math.sin(k) * r); const nx = N0.getX(a) + N0.getX(b), ny = N0.getY(a) + N0.getY(b), nz = N0.getZ(a) + N0.getZ(b), l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(v, nx / l, ny / l, nz / l);
    for (const m of M) m.setXYZ(v, (m.getX(a) + m.getX(b)) / 2, (m.getY(a) + m.getY(b)) / 2, (m.getZ(a) + m.getZ(b)) / 2); }
}
const wersje = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
/** Nogawka osoby: brzeg o `dy` metrów wyżej niż w kroju bazowym (0 — bez zmian) na siatkach bliskich i dalszych. Kształt wpisany w położenia, więc numer i herb na spodenkach
 *  (rzut w układzie modelu) zostają tej samej wielkości i na tej samej wysokości. Osoby o tej samej długości dzielą siatkę. */
export function nogawkaOsoby(korzen: THREE.Object3D, dy: number): void {
  const k = Math.max(0, Math.min(40, Math.round((dy / SKROT) * 40))); if (!k) return;
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.userData.nogawka4k) m.geometry = wersjaNogawki(m.geometry, k); });
}
function wersjaNogawki(g: THREE.BufferGeometry, k: number): THREE.BufferGeometry {
  let w = wersje.get(g); if (!w) wersje.set(g, (w = new Map())); let h = w.get(k); if (h) return h; const D = g.userData.nogawka4k as Float32Array, P = g.getAttribute("position") as Atr, d = new Float32Array(P.count * 3), f = k / 40, hd = g.userData.hdGeo as THREE.BufferGeometry | undefined;
  for (let i = 0; i < P.count; i++) { d[i * 3] = P.getX(i) + D[i * 3] * f; d[i * 3 + 1] = P.getY(i) + D[i * 3 + 1] * f; d[i * 3 + 2] = P.getZ(i) + D[i * 3 + 2] * f; }
  h = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) h.setAttribute(n, g.attributes[n]); for (const n of Object.keys(g.morphAttributes)) h.morphAttributes[n] = g.morphAttributes[n]; h.morphTargetsRelative = g.morphTargetsRelative; h.setAttribute("position", new THREE.BufferAttribute(d, 3)); h.setIndex(g.getIndex()); for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex);
  h.name = g.name; h.userData = { ...g.userData, nogawka4k: undefined, ...(hd ? { hdGeo: wersjaNogawki(hd, k) } : {}) }; h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; w.set(k, h); return h;
}
const naSiedzaco = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Spodenki siedzącego: nogawka stała jak sztywna rura i z przodu było widać jej wnętrze. Tkanina leży teraz na wierzchu uda (w spoczynku to jego przód) i jest pod nim ściśnięta siedziskiem, luz
 *  zostaje po bokach, z dwiema miękkimi fałdami. Przesunięcie względem obwodu kroju, więc działa przy każdej budowie i długości. WZÓR: oficjalna galeria klubu (lechpoznan.pl, XII 2026, siedzący
 *  w strojach). MODEL: luzy. */
function spodenkiNaUdzie(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const q = g.userData.promUda as { R: Promien; Rs: Promien; czesc: number } | undefined; if (!q || g.userData.siedzace) return g; let h = naSiedzaco.get(g); if (h) return h; const P = g.getAttribute("position") as Atr, C = g.getAttribute("_czesc") as Atr | undefined, d = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const sp = q.czesc < 0 || (!!C && Math.round(C.getX(i)) === q.czesc), b = { x: P.getX(i), y: P.getY(i), z: P.getZ(i) }; if (sp) bezLuzu(b); const x0 = b.x, y = b.y, z = b.z, zn = x0 < 0 ? -1 : 1; d[i * 3] = x0; d[i * 3 + 1] = y; d[i * 3 + 2] = z; if (y > 0.96 || (q.czesc >= 0 && (!C || Math.round(C.getX(i)) !== q.czesc))) continue; const t = BIODRO.y - y, qx = x0 * zn - BIODRO.x - OX * t, qz = z - BIODRO.z - OZ * t, r = Math.hypot(qx, qz) || 1, a = Math.atan2(qz, qx), w = ss(0.96, 0.84, y) * Math.max(ss(0, 0.02, x0 * zn), ss(0.92, 0.89, y)); // poniżej kroku nogawki są osobne: także ich wewnętrzna strona przylega do uda, więc na złączonych udach brzegi nie krzyżują się w trójkąty
    const gora = Math.max(0, qz / r), dol = Math.max(0, -qz / r), luz = 0.006 + (qx > 0 ? 0.011 : 0.001) * (1 - gora ** 0.7) * (1 - dol ** 1.5) + 0.0022 * Math.sin(a * 5 + zn + y * 40) * (1 - gora), k = Math.max(Math.min(1, (q.R(a, y) - POD_SPODNIAMI + 0.001) / r) /* nigdy pod skórą uda (przy kroku krój jest już spłaszczony) */, 1 - (w * Math.max(0, q.Rs(a, y) - (q.R(a, y) - POD_SPODNIAMI + luz))) / r); d[i * 3] = zn * (BIODRO.x + OX * t + qx * k); d[i * 3 + 2] = BIODRO.z + OZ * t + qz * k; }
  h = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) h.setAttribute(n, g.attributes[n]); for (const n of Object.keys(g.morphAttributes)) h.morphAttributes[n] = g.morphAttributes[n]; h.morphTargetsRelative = g.morphTargetsRelative; h.setAttribute("position", new THREE.BufferAttribute(d, 3)); h.setIndex(g.getIndex()); for (const x of g.groups) h.addGroup(x.start, x.count, x.materialIndex);
  h.name = g.name; h.userData = { ...g.userData, siedzace: true, stojace: g }; h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; naSiedzaco.set(g, h); return h;
}
export function spodenkiSiedzacego(korzen: THREE.Object3D | undefined): void {
  korzen?.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry?.userData.promUda) return; for (const k of ["geoBaza", "geoHD"]) { const g = m.userData[k] as THREE.BufferGeometry | undefined; if (g) m.userData[k] = spodenkiNaUdzie(g); } m.geometry = spodenkiNaUdzie(m.geometry); });
}
/** Spodenki w siadzie i z powrotem po wstaniu (ten sam rezerwowy siedzi, a potem idzie na rozgrzewkę). */
export function spodenkiWPozie(korzen: THREE.Object3D, siedzi: boolean): void {
  if (siedzi) return spodenkiSiedzacego(korzen); const wstan = (g: THREE.BufferGeometry) => { const s = g.userData.stojace as THREE.BufferGeometry | undefined; return s && !s.morphAttributes.position?.length === !g.morphAttributes.position?.length ? s : g; }; /* budowa osoby wpisana w siatkę już w siadzie (lodKsztalt.wypalona): zostaje ta z budową */
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry?.userData.siedzace) return; for (const k of ["geoBaza", "geoHD"]) { const g = m.userData[k] as THREE.BufferGeometry | undefined; if (g) m.userData[k] = wstan(g); } m.geometry = wstan(m.geometry); });
}
/** PK127: pomiar na zdjęciach (finał LM 2020, Bayern — Thiago, Alaba, Coutinho; nbcsports.com): dół spodenek na 0,63–0,67 m przy wzroście 1,80 m; 2.3.0: siatka jest dłuższa, więc boisko schodzi do średnio 0,65 m (ok. 7 cm nad środkiem rzepki).
 *  Hala: jak boisko — Futsal EURO 2026, Włochy–Węgry (uefa.com): nogawka tuż nad kolanem u obu drużyn i bramkarza. Plaża: MŚ 2025, Senegal po ćwierćfinale (inside.fifa.com), trzech
 *  stojących: odstęp nogawka–rzepka do odległości rzepka–kostka 0,12 / 0,29 / 0,30, czyli 0,635 / 0,718 / 0,72 m modelu, średnio 0,69 (zdjęcie z góry: ± 2 cm). Długości nie reguluje żaden przepis.
 *  Wysokość brzegu nogawki osoby (m) różni się krojem kompletu i osobą (podwinięty pas, wzrost, przyzwyczajenie).
 *  X86: futsal i plaża mają ten sam krój koszulki co 11 — Beach Soccer Laws of the Game 2024/25, Przepis 4: „a shirt with sleeves”, spodenki „may not be rolled up”, obuwie zakazane; zdjęcia: UEFA U19 Futsal EURO 2025
 *  (Słowenia–Hiszpania, uefa.com) i mecz o 3. miejsce MŚ plażowych 2025 (Senegal–Portugalia, inside.fifa.com): luźna koszulka z krótkim rękawem, spodenki nad kolano. Plażę różni tylko trochę krótsza nogawka. */
export function brzegNogawkiOsoby(h: number, dyscyplina: "boisko" | "hala" | "plaza", kroj = 0): number {
  const u = (((h ^ (h >>> 13)) * 2654435761) >>> 0) / 4294967296, v = (((kroj ^ (kroj >>> 11)) * 2246822519) >>> 0) / 4294967296, o = (u + (((h >>> 7) * 40503) % 1000) / 1000) / 2, B = dyscyplina === "plaza" ? { s: 0.69, o: 0.024, k: 0.012, a: 0.652, b: 0.722 } : { s: 0.65, o: 0.014, k: 0.006, a: 0.638, b: 0.67 };
  return Math.min(B.b, Math.max(B.a, B.s + (o - 0.5) * 2 * B.o + (v - 0.5) * 2 * B.k));
}

// ————————————————————————————— splot i podwinięcie w shaderze —————————————————————————————
/** Splot w układzie modelu: przód i tył z rzutu (x, y), boki z (z, y). Przód koszulki i spodenek nie ma w modelu rozwinięcia UV (pole trójkątów = 0), więc splot z UV dawał tam przypadkowe
 *  rysy i smugi połysku. Kafel 3,3 cm, znika, gdy oczko dzianiny schodzi poniżej ~3 pikseli. */
export const GLSL_SPLOT_4K = /* glsl */ `vec3 tkP = vTkPoz * 30.0, tkDx = dFdx(tkP), tkDy = dFdy(tkP); float tkBok = smoothstep(0.58, 0.8, abs(normalize(vTkNrm).x)); vec4 tkOrm = vec4(1.0, 0.8, 0.5, 1.0);
{ vec2 a = max(abs(tkDx.xy), abs(tkDy.xy)), b = max(abs(tkDx.zy), abs(tkDy.zy)); tkBlisko = 1.0 - smoothstep(2.0, 4.5, mix(max(a.x, a.y), max(b.x, b.y), tkBok) * 256.0); }
#ifdef USE_ROUGHNESSMAP
if (tkBlisko > 0.001) tkOrm = mix(textureGrad(roughnessMap, tkP.xy, tkDx.xy, tkDy.xy), textureGrad(roughnessMap, tkP.zy, tkDx.zy, tkDy.zy), tkBok);
#endif`;
/** Normalna splotu i podwinięcia (po fałdach): nachylenia wzdłuż osi x, y, z modelu. */
export const GLSL_SPLOT_NORMALNA_4K = /* glsl */ `
{ vec3 sl = vec3(0.0, tkBrzS, 0.0);
#ifdef USE_NORMALMAP
  if (tkBlisko > 0.001) { vec2 a = (textureGrad(normalMap, tkP.xy, tkDx.xy, tkDy.xy).xy * 2.0 - 1.0) * (1.0 - tkBok), b = (textureGrad(normalMap, tkP.zy, tkDx.zy, tkDy.zy).xy * 2.0 - 1.0) * tkBok; sl += vec3(a.x, a.y + b.y, b.x) * normalScale.x * tkBlisko * (1.0 - max(tkNadr * 0.85, tkBl * 0.7)); }
#endif
  vec3 gS = vTkOx * sl.x + vTkOy * sl.y + cross(vTkOx, vTkOy) * sl.z; normal = normalize(normal + gS - normal * dot(normal, gS)); }`; // osie modelu z wierzchołków (strojFaldy4k.OSIE_TKANINY_VERT) — bez skoków między trójkątami
/** Podwinięty brzeg koszulki i nogawki: pas grubszy o drugą warstwę, szew podwójną igłą (koszulka: 17 i 23 mm od brzegu, nogawka: 23 mm — niżej ma lamówkę z bielizna3d), brzeg zawinięty
 *  do środka, drobne ściągnięcia przy nitce. Odległość od brzegu z atrybutu `aBrzeg`; wynik: `tkBrzS` (nachylenie w górę), `tkBrzC` (przyciemnienie). */
export const GLSL_BRZEG_4K = (koszulka: boolean) => /* glsl */ `float tkBrzS = 0.0; { float od = vTkBrz > 0.5 ? max(vTkBrz - 1.0, 0.0) : 9.0, wz = ${koszulka ? "atan(vTkPoz.x, vTkPoz.z - 0.022) * 0.19" : "atan(vTkPoz.z - 0.024, abs(vTkPoz.x) - 0.146) * 0.105"}, e = max(fwidth(od), 1e-5); if (od < 0.034 + e && e < 0.02) {
  float ost = 1.0 - smoothstep(0.0014, 0.0045, e), n1 = ${koszulka ? "(1.0 - smoothstep(0.0007, 0.0007 + e, abs(od - 0.0170))) * min(1.0, 0.0014 / e)" : "0.0"}, n2 = (1.0 - smoothstep(0.0007, 0.0007 + e, abs(od - 0.0232))) * min(1.0, 0.0014 / e);
  float scieg = mix(0.8, smoothstep(0.1, 0.32, abs(fract(wz / 0.0031) - 0.5) * 2.0), 1.0 - smoothstep(0.0006, 0.0016, e)), b1 = (od - 0.0170) / 0.0016, b2 = (od - 0.0232) / 0.0016, b3 = (od - 0.0258) / 0.0022;
  tkBrzS = (0.34 * (${koszulka ? "b1 * exp(-b1 * b1) + " : ""}b2 * exp(-b2 * b2)) + 0.22 * exp(-b3 * b3) - 0.75 * (1.0 - smoothstep(0.0, 0.0034, od))) * ost;
  tkBrzS += (0.05 * sin(wz * 560.0 + 2.0 * sin(wz * 71.0)) + 0.04 * sin(wz * 233.0)) * smoothstep(0.034, 0.019, od) * ost;
  diffuseColor.rgb *= gl_FrontFacing ? (1.0 - 0.3 * scieg * max(n1, n2)) * mix(0.72, 1.0, smoothstep(0.0, 0.0018 + e, od)) : (od < 0.0235 ? 0.86 : 1.0); } }`;
