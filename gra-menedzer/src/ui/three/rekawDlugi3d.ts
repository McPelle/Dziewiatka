// 2.2.0 UBIÓR: długi rękaw koszulki jednym kawałkiem i z mankietem. Siatka rękawa składa się z krótkiego rękawa koszulki i przedramienia: na styku nad łokciem było
// widać poszarpany szew (wyglądało jak krótki rękaw na termo), a koniec przy dłoni był w ząbki. Mankiet — ta sama obręcz co w rękawicach zimowych (rekawice3d).
import * as THREE from "three";
import { dodajMankiet } from "./rekawice3d";
import { uklad } from "./tuleja3d";

/** Ramię: staw barkowy modelu, wzdłuż do łokcia, przód = +z (te same stałe co wsunięcie rękawa w pilkarzModel: uDlugiR). */
export const UKLAD_RAMIENIA = uklad(new THREE.Vector3(0.236, 1.511, 0.024), new THREE.Vector3(0.653, -0.757, -0.011), new THREE.Vector3(0, 0, 1));
/** Pas szwu [od, do] (m od barku): trójkąty koszulki poniżej i przedramienia powyżej wycięte, brzegi zszyte mostkiem. */
export const LACZNIK = { od: 0.094, do: 0.15 };
const _n = new THREE.Vector3();
/** Punkt rękawa (blisko osi ramienia), nie boku tułowia pod pachą. */
const naRece = (p: THREE.Vector3): boolean => { if (p.x < 0.2) return false; _n.copy(p).sub(UKLAD_RAMIENIA.O); const t = _n.dot(UKLAD_RAMIENIA.T); return _n.lengthSq() - t * t < 0.1 ** 2; };
/** Wycięcie trójkątów szwu (kopia indeksu na siatkę, wspólna dla osób). */
const bezSzwu = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function ukryjSzew(m: THREE.SkinnedMesh, pod: (t: number) => boolean): void {
  const u = m.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }; m.geometry = wytnij(m.geometry, pod); if (u.geoHD) u.geoHD = wytnij(u.geoHD, pod); if (u.geoBaza) u.geoBaza = wytnij(u.geoBaza, pod); // siatka gęsta (blisko) i zwykła
}
function wytnij(g: THREE.BufferGeometry, pod: (t: number) => boolean): THREE.BufferGeometry {
  if (!g.index || g.userData.bezSzwu) return g; let w = bezSzwu.get(g);
  if (!w) { w = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) w.setAttribute(k, g.attributes[k]); for (const k of Object.keys(g.morphAttributes)) w.morphAttributes[k] = g.morphAttributes[k]; w.morphTargetsRelative = g.morphTargetsRelative; w.boundingSphere = g.boundingSphere; w.boundingBox = g.boundingBox; w.name = g.name; w.userData = { ...g.userData, bezSzwu: true };
    const P = g.getAttribute("position"), I = g.index, k: number[] = [], p = new THREE.Vector3(), u = UKLAD_RAMIENIA, jest = (i: number) => { p.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)); return naRece(p) && pod(p.sub(u.O).dot(u.T)); };
    for (let e = 0; e + 2 < I.count; e += 3) { const a = I.getX(e), b = I.getX(e + 1), c = I.getX(e + 2); if (!(jest(a) && jest(b) && jest(c))) k.push(a, b, c); } w.setIndex(k); bezSzwu.set(g, w); const zr = g.userData.zrodloP21 as THREE.BufferGeometry | undefined; if (zr && zr !== g) w.userData.zrodloP21 = wytnij(zr, pod); /* koszulka wpuszczona / na wierzchu (sprzet3d) liczona ze źródła */ }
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
  const dodaj = (m: THREE.SkinnedMesh, b: Brzeg, kat: number) => { const g = m.geometry, N = g.getAttribute("normal"), A = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); pos.push(b.p.x, b.p.y, b.p.z); no.push(N.getX(b.i), N.getY(b.i), N.getZ(b.i)); _n.copy(b.p); _n.x = Math.abs(_n.x); uv.push(kat * 0.035, _n.sub(UKLAD_RAMIENIA.O).dot(UKLAD_RAMIENIA.T) * 0.5); /* własne, ciągłe współrzędne tkaniny (0,5 UV na metr jak w koszulce) — z dwóch siatek wychodziły ciemne kreski */ for (let k = 0; k < 4; k++) { si.push(A.getComponent(b.i, k)); sw.push(W.getComponent(b.i, k)); } return pos.length / 3 - 1; };
  for (const s of [1, -1]) { const uloz = (B: Brzeg[]) => { let z = 0; for (let i = 0; i < B.length; i++) { const d = B[(i + 1) % B.length].kat - B[i].kat; z += Math.atan2(Math.sin(d), Math.cos(d)); } if (z < 0) B.reverse(); let k = 0; B.forEach((b, i) => { if (Math.abs(b.kat) < Math.abs(B[k].kat)) k = i; }); return [...B.slice(k), ...B.slice(0, k)]; };
    const A = uloz(brzeg(ko, s, 0.05, 0.135)), B = uloz(brzeg(pr, s, 0.13, 0.2)); if (A.length < 12 || B.length < 12) return null;
    const dl = (L: Brzeg[]) => { const o = [L[0].kat]; for (let i = 1; i <= L.length; i++) { const d = L[i % L.length].kat - L[i - 1].kat; o.push(o[i - 1] + Math.atan2(Math.sin(d), Math.cos(d))); } return o; }, ka = dl(A), kb = dl(B);
    const a = [...A, A[0]].map((x, k) => dodaj(ko, x, ka[k])), b = [...B, B[0]].map((x, k) => dodaj(pr, x, kb[k])); let i = 0, j = 0; // pierwszy wierzchołek powtórzony na końcu (szew rysunku)
    const troj = (x: number, y: number, z: number) => { if (s > 0) idx.push(x, z, y); else idx.push(x, y, z); };
    while (i < A.length || j < B.length) if (i < A.length && (j >= B.length || ka[i + 1] <= kb[j + 1])) { troj(a[i], b[j], a[i + 1]); i++; } else { troj(a[i], b[j], b[j + 1]); j++; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return g;
}
export function dlugiRekaw3d(korzen: THREE.Object3D, mankiet: string, zRekawica: boolean, lekka: boolean): boolean {
  let ko: THREE.SkinnedMesh | undefined, pr: THREE.SkinnedMesh | undefined; korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod) return; if (m.userData.czesc === "Koszulka") ko ??= m; else if (m.userData.czesc === "Przedramie") pr ??= m; }); if (!ko || !pr || !pr.parent) return false;
  const g0 = ko.geometry, g1 = pr.geometry; ukryjSzew(ko, (t) => t > LACZNIK.od); ukryjSzew(pr, (t) => t < LACZNIK.do); const g = mostek(ko, pr);
  if (g) { const m = new THREE.SkinnedMesh(g, pr.material); m.name = "lacznikRekawa"; m.userData.czesc = "LacznikRekawa"; m.bind(pr.skeleton, pr.bindMatrix); m.bindMode = pr.bindMode; m.position.copy(pr.position); m.quaternion.copy(pr.quaternion); m.scale.copy(pr.scale); m.frustumCulled = false; m.castShadow = pr.castShadow; m.receiveShadow = pr.receiveShadow; pr.parent.add(m); } else { ko.geometry = g0; pr.geometry = g1; }
  if (!zRekawica) dodajMankiet(korzen, { bramkarskie: false, kolor: mankiet, akcent: mankiet }, lekka);
  return !!g;
}
