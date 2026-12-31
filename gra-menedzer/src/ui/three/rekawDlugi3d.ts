// 2.2.0 UBIÓR: długi rękaw koszulki jednym kawałkiem i z mankietem. Siatka rękawa składa się z krótkiego rękawa koszulki i przedramienia: na styku nad łokciem było
// widać poszarpany szew (wyglądało jak krótki rękaw na termo), a koniec przy dłoni był w ząbki. Mankiet — ta sama obręcz co w rękawicach zimowych (rekawice3d).
import * as THREE from "three";
import { dodajMankiet } from "./rekawice3d";
import { uklad } from "./tuleja3d";

/** Ramię: staw barkowy modelu, wzdłuż do łokcia, przód = +z (te same stałe co wsunięcie rękawa w pilkarzModel: uDlugiR). */
export const UKLAD_RAMIENIA = uklad(new THREE.Vector3(0.236, 1.511, 0.024), new THREE.Vector3(0.653, -0.757, -0.011), new THREE.Vector3(0, 0, 1));
/** Pas szwu [od, do] (m od barku): trójkąty koszulki poniżej i przedramienia powyżej wycięte, brzegi zszyte mostkiem. */
export const LACZNIK = { od: 0.098, do: 0.146 };
const _n = new THREE.Vector3();
/** Punkt rękawa (blisko osi ramienia), nie boku tułowia pod pachą. */
const naRece = (p: THREE.Vector3): boolean => { if (p.x < 0.2) return false; _n.copy(p).sub(UKLAD_RAMIENIA.O); const t = _n.dot(UKLAD_RAMIENIA.T); return _n.lengthSq() - t * t < 0.1 ** 2; };
/** Cięcie siatki rękawa DOKŁADNIE po płaszczyźnie t = gdzie (kopia na siatkę, wspólna dla osób): trójkąty na granicy dzielone, więc brzeg jest równym pierścieniem.
 *  `ponizej` — zostaje część bliżej barku (koszulka) albo dalej (przedramię). Nowe punkty: położenie, normalna, UV, wagi i morfy z obu końców krawędzi. */
const bezSzwu = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function ukryjSzew(m: THREE.SkinnedMesh, gdzie: number, ponizej: boolean): void {
  const u = m.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }; m.geometry = wytnij(m.geometry, gdzie, ponizej); if (u.geoHD) u.geoHD = wytnij(u.geoHD, gdzie, ponizej); if (u.geoBaza) u.geoBaza = wytnij(u.geoBaza, gdzie, ponizej); // siatka gęsta (blisko) i zwykła
}
function wytnij(g: THREE.BufferGeometry, gdzie: number, ponizej: boolean): THREE.BufferGeometry {
  if (!g.index || g.userData.bezSzwu) return g; const byl = bezSzwu.get(g); if (byl) return byl;
  const P = g.getAttribute("position"), I = g.index, n0 = P.count, p = new THREE.Vector3(), T = new Float32Array(n0), reka = new Uint8Array(n0);
  for (let i = 0; i < n0; i++) { p.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)); reka[i] = naRece(p) ? 1 : 0; T[i] = (p.sub(UKLAD_RAMIENIA.O).dot(UKLAD_RAMIENIA.T) - gdzie) * (ponizej ? 1 : -1); if (Math.abs(T[i]) < 1.2e-4) T[i] = 0; /* punkt przy samej płaszczyźnie leży na niej — inaczej nowy punkt cięcia zlewał się z nim i pierścień brzegu się urywał */ } // > 0 — do wycięcia
  const nowe: [number, number, number][] = [], kl = new Map<string, number>(), k: number[] = [];
  const ciecie = (a: number, b: number) => { if (a > b) [a, b] = [b, a]; const n = `${a},${b}`; let i = kl.get(n); if (i === undefined) { i = n0 + nowe.length; nowe.push([a, b, T[a] / (T[a] - T[b])]); kl.set(n, i); } return i; };
  for (let e = 0; e + 2 < I.count; e += 3) { const v = [I.getX(e), I.getX(e + 1), I.getX(e + 2)]; if (!(reka[v[0]] && reka[v[1]] && reka[v[2]])) { k.push(...v); continue; } if (v.every((i) => T[i] >= 0) && v.some((i) => T[i] > 0)) continue; /* cały po wyciętej stronie, tylko dotyka płaszczyzny */ const w: number[] = [];
    for (let c = 0; c < 3; c++) { const a = v[c], b = v[(c + 1) % 3]; if (T[a] <= 0) w.push(a); if (T[a] * T[b] < 0) w.push(ciecie(a, b)); } for (let c = 1; c + 1 < w.length; c++) k.push(w[0], w[c], w[c + 1]); }
  const w = new THREE.BufferGeometry(); w.morphTargetsRelative = g.morphTargetsRelative; w.boundingSphere = g.boundingSphere; w.boundingBox = g.boundingBox; w.name = g.name; w.userData = { ...g.userData, bezSzwu: true };
  const dluzszy = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute => { const z = A.itemSize, o = new Float32Array((n0 + nowe.length) * z); for (let i = 0; i < n0; i++) for (let c = 0; c < z; c++) o[i * z + c] = A.getComponent(i, c); nowe.forEach(([a, b, f], q) => { for (let c = 0; c < z; c++) o[(n0 + q) * z + c] = A.getComponent(a, c) * (1 - f) + A.getComponent(b, c) * f; }); return new THREE.BufferAttribute(o, z); };
  for (const n of Object.keys(g.attributes)) if (n !== "skinIndex" && n !== "skinWeight") w.setAttribute(n, dluzszy(g.attributes[n])); for (const n of Object.keys(g.morphAttributes)) w.morphAttributes[n] = g.morphAttributes[n].map(dluzszy);
  const A = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), si = new Uint16Array((n0 + nowe.length) * 4), sw = new Float32Array((n0 + nowe.length) * 4); for (let i = 0; i < n0; i++) for (let c = 0; c < 4; c++) { si[i * 4 + c] = A.getComponent(i, c); sw[i * 4 + c] = W.getComponent(i, c); }
  nowe.forEach(([a, b, f], q) => { const m = new Map<number, number>(); for (const [i, r] of [[a, 1 - f], [b, f]]) for (let c = 0; c < 4; c++) { const x = W.getComponent(i, c) * r; if (x) m.set(A.getComponent(i, c), (m.get(A.getComponent(i, c)) ?? 0) + x); } const Z = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = Z.reduce((x, y) => x + y[1], 0) || 1; Z.forEach(([x, y], c) => { si[(n0 + q) * 4 + c] = x; sw[(n0 + q) * 4 + c] = y / s; }); });
  w.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); w.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); w.setIndex(k); bezSzwu.set(g, w);
  for (const n of ["zrodloP21", "przedLuzem", "skoraPodRekawem"]) { const z = g.userData[n]; if (z instanceof THREE.BufferGeometry) w.userData[n] = z === g ? w : wytnij(z, gdzie, ponizej); else if (z?.isBufferAttribute || z?.isInterleavedBufferAttribute) w.userData[n] = dluzszy(z); } // źródła i siatki pomocnicze liczone wierzchołek w wierzchołek
  return w;
}
interface Brzeg { i: number; p: THREE.Vector3; kat: number }
/** Zewnętrzny brzeg siatki na ramieniu (pętla o największym promieniu) po kolei wokół ręki, z kształtem osoby (morfy). */
function brzeg(m: THREE.SkinnedMesh, s: number, t0: number, t1: number): Brzeg[] {
  const g = m.geometry, P = g.getAttribute("position"), I = g.index!, u = UKLAD_RAMIENIA, kl = (i: number) => `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`, id = new Map<string, number>(), kr = new Map<string, [number, number, number]>(), q = new THREE.Vector3();
  const w = (i: number) => { q.set(P.getX(i) * s, P.getY(i), P.getZ(i)); if (!naRece(q)) return -1; q.sub(u.O); const t = q.dot(u.T); if (t < t0 || t > t1) return -1; const k = kl(i), j = id.get(k); if (j === undefined) { id.set(k, i); return i; } return j; };
  for (let e = 0; e + 2 < I.count; e += 3) { const v = [w(I.getX(e)), w(I.getX(e + 1)), w(I.getX(e + 2))]; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a < 0 || b < 0 || a === b) continue; const n = a < b ? `${a},${b}` : `${b},${a}`, z = kr.get(n); if (z) z[2]++; else kr.set(n, [a, b, 1]); } }
  const sas = new Map<number, number[]>(); for (const [a, b, n] of kr.values()) if (n === 1) { (sas.get(a) ?? sas.set(a, []).get(a)!).push(b); (sas.get(b) ?? sas.set(b, []).get(b)!).push(a); }
  const mp = g.morphAttributes.position ?? [], inf = m.morphTargetInfluences ?? [], byl = new Set<number>(); let naj: Brzeg[] = [], nr = 0;
  for (const st of sas.keys()) { if (byl.has(st)) continue; const L: number[] = []; let c: number | undefined = st; while (c !== undefined && !byl.has(c)) { byl.add(c); L.push(c); c = sas.get(c)!.find((x) => !byl.has(x)); } if (L.length < 12) continue;
    let r = 0; const B = L.map((i) => { const p = new THREE.Vector3().fromBufferAttribute(P, i); mp.forEach((a, j) => { if (inf[j]) p.addScaledVector(q.fromBufferAttribute(a, i), inf[j]); }); const o = p.clone(); o.x *= s; o.sub(u.O); const l = o.dot(u.L), n = o.dot(u.N); r += Math.hypot(l, n) / L.length; return { i, p, kat: Math.atan2(l, n) }; });
    if (r > nr) { nr = r; naj = B; } }
  return naj;
}
/** Mostek między brzegami: wierzchołki, normalne i wagi kości skopiowane z obu siatek, więc styk jest szczelny w każdej pozie i bez załamania światła. */
function mostek(ko: THREE.SkinnedMesh, pr: THREE.SkinnedMesh): THREE.BufferGeometry | null {
  const pos: number[] = [], no: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const dodaj = (m: THREE.SkinnedMesh, b: Brzeg, kat: number, dT = 0) => { const g = m.geometry, N = g.getAttribute("normal"), A = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); const zn = Math.sign(b.p.x), T = UKLAD_RAMIENIA.T, w = dT ? -0.0003 : 0; pos.push(b.p.x + T.x * zn * dT + N.getX(b.i) * w, b.p.y + T.y * dT + N.getY(b.i) * w, b.p.z + T.z * dT + N.getZ(b.i) * w); no.push(N.getX(b.i), N.getY(b.i), N.getZ(b.i)); _n.copy(b.p); _n.x = Math.abs(_n.x); uv.push(kat * 0.035, _n.sub(UKLAD_RAMIENIA.O).dot(UKLAD_RAMIENIA.T) * 0.5); /* własne, ciągłe współrzędne tkaniny (0,5 UV na metr jak w koszulce) — z dwóch siatek wychodziły ciemne kreski */ for (let k = 0; k < 4; k++) { si.push(A.getComponent(b.i, k)); sw.push(W.getComponent(b.i, k)); } return pos.length / 3 - 1; };
  for (const s of [1, -1]) { const uloz = (B: Brzeg[]) => { let z = 0; for (let i = 0; i < B.length; i++) { const d = B[(i + 1) % B.length].kat - B[i].kat; z += Math.atan2(Math.sin(d), Math.cos(d)); } if (z < 0) B.reverse(); let k = 0; B.forEach((b, i) => { if (Math.abs(b.kat) < Math.abs(B[k].kat)) k = i; }); return [...B.slice(k), ...B.slice(0, k)]; };
    const A = uloz(brzeg(ko, s, 0.05, 0.135)), B = uloz(brzeg(pr, s, 0.13, 0.2)); if (A.length < 12 || B.length < 12) return null;
    const dl = (L: Brzeg[]) => { const o = [L[0].kat]; for (let i = 1; i <= L.length; i++) { const d = L[i % L.length].kat - L[i - 1].kat; o.push(o[i - 1] + Math.atan2(Math.sin(d), Math.cos(d))); } return o; }, ka = dl(A), kb = dl(B);
    const a = [...A, A[0]].map((x, k) => dodaj(ko, x, ka[k])), b = [...B, B[0]].map((x, k) => dodaj(pr, x, kb[k])); let i = 0, j = 0; // pierwszy wierzchołek powtórzony na końcu (szew rysunku)
    const troj = (x: number, y: number, z: number) => { if (s > 0) idx.push(x, z, y); else idx.push(x, y, z); };
    // zakładka 2 mm pod koszulką i pod przedramieniem — na styku nie ma jak prześwitywać
    const a0 = [...A, A[0]].map((x, k) => dodaj(ko, x, ka[k], -0.002)), b0 = [...B, B[0]].map((x, k) => dodaj(pr, x, kb[k], 0.002)); for (let k = 0; k < A.length; k++) { troj(a0[k], a[k], a0[k + 1]); troj(a0[k + 1], a[k], a[k + 1]); } for (let k = 0; k < B.length; k++) { troj(b[k], b0[k], b[k + 1]); troj(b[k + 1], b0[k], b0[k + 1]); }
    while (i < A.length || j < B.length) if (i < A.length && (j >= B.length || ka[i + 1] <= kb[j + 1])) { troj(a[i], b[j], a[i + 1]); i++; } else { troj(a[i], b[j], b[j + 1]); j++; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return g;
}
export function dlugiRekaw3d(korzen: THREE.Object3D, mankiet: string, zRekawica: boolean, lekka: boolean): boolean {
  let ko: THREE.SkinnedMesh | undefined, pr: THREE.SkinnedMesh | undefined; korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod) return; if (m.userData.czesc === "Koszulka") ko ??= m; else if (m.userData.czesc === "Przedramie") pr ??= m; }); if (!ko || !pr || !pr.parent) return false;
  const g0 = ko.geometry, g1 = pr.geometry; const g2 = [ko.userData.geoHD, ko.userData.geoBaza]; ukryjSzew(ko, LACZNIK.od, true); ukryjSzew(pr, LACZNIK.do, false); const g = mostek(ko, pr);
  if (g) { const m = new THREE.SkinnedMesh(g, pr.material); m.name = "lacznikRekawa"; m.userData.czesc = "LacznikRekawa"; m.bind(pr.skeleton, pr.bindMatrix); m.bindMode = pr.bindMode; m.position.copy(pr.position); m.quaternion.copy(pr.quaternion); m.scale.copy(pr.scale); m.frustumCulled = false; m.castShadow = pr.castShadow; m.receiveShadow = pr.receiveShadow; pr.parent.add(m); } else { ko.geometry = g0; pr.geometry = g1; if (g2[0]) ko.userData.geoHD = g2[0]; if (g2[1]) ko.userData.geoBaza = g2[1]; }
  if (!zRekawica) dodajMankiet(korzen, { bramkarskie: false, kolor: mankiet, akcent: mankiet }, lekka);
  return !!g;
}
