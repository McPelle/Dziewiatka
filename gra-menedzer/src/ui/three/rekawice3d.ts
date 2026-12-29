// 2.2.0 UBIÓR (uwaga gracza 29.12: „rękawice nie przylegają”): rękawica jako bryła na dłoni, nie kolor na skórze.
//  • wspolrzedneDloni — atrybuty siatki „Dlonie”: współrzędne w METRACH prowadzone po śródręczu i osi KAŻDEGO palca (wzór, szwy i znak bez smug),
//    wysokość nad szwem bocznym (wierzch / wnętrze), odległość od czubka i grubość pianki;
//  • dodajMankiet — obręcz z siatki przedramienia i dłoni TEJ osoby (promień z powierzchni pod spodem, wagi kości najbliższej skóry): zachodzi 3 cm na
//    rękaw / termo / skórę, więc w żadnej pozie nie ma tam prześwitu; na niej osobny pasek rzepu z zakładką i napisem;
//  • rękaw koszulki pod mankietem jest dociśnięty do ręki (dotąd stał 12 mm od skóry). Test: scripts/ubior/tester.ts rekawice.
// MODEL: grubości (pianka 5 mm, lateks 4 mm, mankiet 3 mm, pasek 2,4 mm) — typowe wartości rękawic meczowych, nie wymóg przepisów.
import * as THREE from "three";
import type { DetaleRekawic } from "../../engine/generatorKorkow/akcesoria";
import { teksturaLogo } from "./teksturaLogo";

type V3 = THREE.Vector3;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Układ przedramienia w pozie spoczynkowej (ten sam co GLSL_RAMIE): O początek, T ku palcom, N wierzch dłoni, L w bok. Druga ręka: lustro x. */
const O = v3(0.417, 1.278, 0.088), T = v3(0.587, -0.567, 0.578).normalize(), N = v3(0.81, 0.41, -0.42).addScaledVector(T, -v3(0.81, 0.41, -0.42).dot(T)).normalize(), L = T.clone().cross(N);
export const UKLAD_DLONI = { O, T, N, L };
/** Początek mankietu na przedramieniu (m od łokcia modelu) — siatka rękawa kończy się na 0,193, czyli zawsze głęboko pod mankietem. */
export const POCZATEK_MANKIETU = { bramkarskie: 0.163, zimowe: 0.172 } as const;
/** Koniec mankietu na dłoni: długość i kształt brzegu (0 prosty, 1 w szpic, 2 skośny, 3 zaokrąglony) — bok w metrach od środka grzbietu. */
export const koniecMankietu = (d: Pick<DetaleRekawic, "dlMankietu" | "ksztalt"> | undefined, bok: number) => { const b = Math.min(0.045, Math.abs(bok)), k = d?.ksztalt ?? 0; return [0.236, 0.241, 0.246][d?.dlMankietu ?? 0] + (k === 1 ? Math.max(-0.006, 0.011 - 0.5 * b) : k === 2 ? 0.007 * Math.sin(Math.max(-1, Math.min(1, bok / 0.032)) * 1.57) : k === 3 ? Math.max(-0.006, 0.009 - 11 * b * b) : 0); };

const gotowe = new WeakMap<THREE.BufferAttribute, [THREE.BufferAttribute, THREE.BufferAttribute]>();
const lustro = (p: V3, s: number) => { p.x *= s; return p; };
/** Dopisuje do siatki „Dlonie” atrybuty aRek (bok, wzdłuż, palec 0–1, grubość) i aRek2 (staw, bok palca, do czubka, wysokość nad szwem). */
export function wspolrzedneDloni(m: THREE.SkinnedMesh, wzor = m): void { // wzor: dłoń, z której pochodzą osie i środki (kawałek nadgarstka liczy się tak samo)
  const g = m.geometry, P = ((g.userData?.zrodloP21 as THREE.BufferGeometry | undefined) ?? g).getAttribute("position") as THREE.BufferAttribute, byl = gotowe.get(P); if (byl) { g.setAttribute("aRek", byl[0]); g.setAttribute("aRek2", byl[1]); return; }
  const No = g.getAttribute("normal"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), B = m.skeleton.bones, odwr = m.bindMatrix.clone().invert(), n = P.count, A = new Float32Array(n * 4), D2 = new Float32Array(n * 4);
  type Seg = { f: number; j: number; J: V3; d: V3; D: V3; S: V3; v0: number; uc: number };
  const seg = new Map<number, Seg>(), PAL = ["thumb", "index", "middle", "ring", "pinky"], luk: [number, number][][] = [[], []], stawy: number[][] = [], srodek = v3();
  for (const [si, st] of (["l", "r"] as const).entries()) { const J = PAL.map((f) => [1, 2, 3].map((j) => { const i = B.findIndex((b) => b.name === `${f}_0${j}_${st}`); return i < 0 ? null : v3().setFromMatrixPosition(m.skeleton.boneInverses[i].clone().invert()).applyMatrix4(odwr); }));
    if (J.some((q) => q.some((x) => !x))) continue; const s = J[0][0]!.x > 0 ? 1 : -1; J.forEach((q) => q.forEach((x) => lustro(x!, s)));
    const Q = J as V3[][]; srodek.set(0, 0, 0); for (let f = 1; f < 5; f++) srodek.addScaledVector(Q[f][0], 0.25);
    for (let f = 1; f < 5; f++) luk[s > 0 ? 0 : 1].push([Q[f][0].clone().sub(O).dot(L), Q[f][0].clone().sub(srodek).dot(N)]);
    Q.forEach((q, f) => { const a = q[1].clone().sub(q[0]), b = q[2].clone().sub(q[1]), os = a.clone().cross(b); let v = q[0].clone().sub(O).dot(T); const uc = q[0].clone().sub(O).dot(L), z = f === 0 && os.length() > 0.12 * a.length() * b.length() ? os.normalize() : null;
      [a, b, b].forEach((w, j) => { const d = w.clone().normalize(); let D = z ? z.clone().cross(d) : N.clone().addScaledVector(d, -N.dot(d)); D.normalize(); if (D.dot(N) < 0) D = D.negate(); let S = d.clone().cross(D); if (S.dot(L) < 0) S = S.negate();
        seg.set(B.findIndex((x) => x.name === `${PAL[f]}_0${j + 1}_${st}`), { f: f + (s > 0 ? 0 : 5), j, J: q[j], d, D, S, v0: v, uc }); (stawy[f + (s > 0 ? 0 : 5)] ??= [])[j] = v; v += w.length(); }); }); }
  for (const l of luk) l.sort((a, b) => a[0] - b[0]);
  const wys = (l: [number, number][], u: number) => { if (!l.length) return 0; if (u <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (u <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (u - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l[l.length - 1][1]; };
  // oś kości leży bliżej wierzchu palca niż środek jego grubości — środek (góra–dół i w bok) z samej siatki
  { const zak = new Map<Seg, number[]>(), pp = v3(), g = wzor.geometry, P = ((g.userData?.zrodloP21 as THREE.BufferGeometry | undefined) ?? g).getAttribute("position"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"); for (let i = 0; i < P.count; i++) { const s = P.getX(i) > 0 ? 1 : -1; for (let x = 0; x < 4; x++) { if (SW.getComponent(i, x) < 0.7) continue; const e = seg.get(SI.getComponent(i, x)); if (!e) continue; lustro(pp.fromBufferAttribute(P, i), s).sub(e.J); if (e.j === 0 && pp.dot(e.d) < 0.016) continue; const h = pp.dot(e.D), b = pp.dot(e.S), z = zak.get(e) ?? [9, -9, 9, -9]; zak.set(e, [Math.min(z[0], h), Math.max(z[1], h), Math.min(z[2], b), Math.max(z[3], b)]); } }
    for (const [e, z] of zak) { const db = (z[2] + z[3]) / 2; e.J = e.J.clone().addScaledVector(e.D, (z[0] + z[1]) / 2).addScaledVector(e.S, db); e.uc += db; } }
  const sr = luk.map((l) => l.reduce((a, b) => a + b[0], 0) / (l.length || 1));
  const nr = new Int8Array(n), czub = new Float32Array(10), nad = v3().copy(O).addScaledVector(T, 0.235), p = v3(), q = v3(), no = v3();
  // środek grubości nadgarstka (płaszczyzna szwu bocznego zaczyna się w środku ręki)
  { const P = wzor.geometry.getAttribute("position"); let a = 9, b = -9; for (let i = 0; i < P.count; i++) { if (P.getX(i) < 0) continue; p.fromBufferAttribute(P, i).sub(O); if (Math.abs(p.dot(T) - 0.252) > 0.01) continue; a = Math.min(a, p.dot(N)); b = Math.max(b, p.dot(N)); } if (b > a) nad.addScaledVector(N, (a + b) / 2); }
  const t1 = srodek.clone().sub(O).dot(T) || 0.31, nw = nad.clone().sub(O).dot(N), ns = srodek.clone().sub(O).dot(N);
  for (let i = 0; i < n; i++) { const s = P.getX(i) > 0 ? 1 : -1; lustro(p.fromBufferAttribute(P, i), s); q.copy(p).sub(O); const uP = q.dot(L), vP = q.dot(T), k = ss(0.235, t1, vP), hP = q.dot(N) - (nw + (ns - nw) * Math.min(1, Math.max(0, (vP - 0.235) / (t1 - 0.235)))) - k * wys(luk[s > 0 ? 0 : 1], uP);
    let u = 0, v = 0, h = 0, w0 = 0, fw = 0, ur = 0, naj = 0; nr[i] = -1;
    for (let x = 0; x < 4; x++) { const w = SW.getComponent(i, x); if (!w) continue; w0 += w; const e = seg.get(SI.getComponent(i, x)); if (!e) { u += w * uP; v += w * vP; h += w * hP; continue; } q.copy(p).sub(e.J); const b = q.dot(e.S); u += w * (e.uc + b); v += w * (e.v0 + q.dot(e.d)); h += w * q.dot(e.D); ur += w * b; fw += w; if (w > naj) { naj = w; nr[i] = e.f; } }
    w0 ||= 1; if (fw < 0.5) nr[i] = nr[i] >= 0 && fw > 0.3 ? nr[i] : -1; A.set([u / w0 - sr[s > 0 ? 0 : 1], v / w0, fw / w0, 0], i * 4); D2.set([0, ur / w0, 0.2, h / w0], i * 4); if (nr[i] >= 0) czub[nr[i]] = Math.max(czub[nr[i]], v / w0); }
  for (let i = 0; i < n; i++) { const v = A[i * 4 + 1], f = nr[i], fw = A[i * 4 + 2], s = P.getX(i) > 0 ? 1 : -1; lustro(no.fromBufferAttribute(No, i), s); let h = D2[i * 4 + 3];
    if (f >= 0) { D2[i * 4 + 2] = 0.2 + (czub[f] - v - 0.2) * ss(0.3, 0.6, fw); for (const j of [1, 2]) D2[i * 4] = Math.max(D2[i * 4], Math.exp(-(((v - stawy[f][j]) / 0.004) ** 2))); }
    if ((f === 0 || f === 5) && fw < 0.97 && no.dot(N) < 0.1) h = D2[i * 4 + 3] = Math.min(h, -0.006 * ss(0.1, -0.15, no.dot(N))); // nasada kciuka od strony dłoni to wnętrze rękawicy
    const krocze = fw > 0.12 && fw < 0.9 && Math.abs(no.dot(L)) > 0.55 ? 0.45 : 1, wierzch = h > 0 ? 0.0052 - 0.001 * fw : 0.0042, bok = 0.62 + 0.38 * ss(0.001, 0.006, Math.abs(h));
    A[i * 4 + 3] = wierzch * bok * krocze * (h > 0 ? 1 - 0.4 * D2[i * 4] : 1 - 0.18 * D2[i * 4]); }
  const a = new THREE.BufferAttribute(A, 4), b = new THREE.BufferAttribute(D2, 4); gotowe.set(P, [a, b]); g.setAttribute("aRek", a); g.setAttribute("aRek2", b);
}

/** Trójkąty ręki (jedna strona, układ lustrzany: wzdłuż, bok, wierzch) z kształtem osoby — dokładnie to, co widać pod mankietem. */
interface TrojkatReki { m: THREE.SkinnedMesh; i: [number, number, number]; p: [number, number, number][] }
function trojkatyReki(M: THREE.SkinnedMesh[], s: number, t0: number, t1: number, grub: number): TrojkatReki[] {
  const o: TrojkatReki[] = [], p = v3(), no = v3();
  for (const m of M) { const g = m.geometry, P = g.getAttribute("position"), No = g.getAttribute("normal"), A = g.getAttribute("aRek"), mp = g.morphAttributes.position ?? [], w = (m.morphTargetInfluences ?? []).map((x, j) => [j, x] as const).filter(([j, x]) => Math.abs(x) > 1e-3 && mp[j]), rel = g.morphTargetsRelative, moje = new Map<number, [number, number, number]>(), I = g.index!;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x * s < 0.3) continue; p.set(x, y, z); for (const [j, f] of w) { const a = mp[j]; p.x += f * (a.getX(i) - (rel ? 0 : x)); p.y += f * (a.getY(i) - (rel ? 0 : y)); p.z += f * (a.getZ(i) - (rel ? 0 : z)); }
      lustro(p, s).sub(O); const t = p.dot(T); if (t < t0 - 0.03 || t > t1 + 0.04) continue;
      if (A && grub) { lustro(no.fromBufferAttribute(No, i), s); p.addScaledVector(no, A.getW(i) * ss(0.236, 0.272, A.getY(i)) * grub); } moje.set(i, [p.dot(T), p.dot(L), p.dot(N)]); }
    for (let e = 0; e + 2 < I.count; e += 3) { const i: [number, number, number] = [I.getX(e), I.getX(e + 1), I.getX(e + 2)], q = i.map((x) => moje.get(x)); if (q[0] && q[1] && q[2]) o.push({ m, i, p: q as [number, number, number][] }); } }
  return o;
}
const KATY = 48, rekawy = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Rękaw wsunięty pod mankiet: przy nadgarstku dociśnięty do ręki (siatka długiego rękawa stoi 12 mm od skóry). */
function dociskRekawa(pr: THREE.SkinnedMesh, t0: number): void {
  const g = pr.geometry; if (!g.userData?.wspolny || g.userData.docisk) return; let w = rekawy.get(g);
  if (!w) { w = kopia(g); const P = (g.getAttribute("position") as THREE.BufferAttribute).clone(), No = g.getAttribute("normal"), p = v3();
    for (let i = 0; i < P.count; i++) { lustro(p.fromBufferAttribute(P, i), Math.sign(P.getX(i))).sub(O); const k = 0.0112 * ss(t0 - 0.03, t0 + 0.004, p.dot(T)); if (k) P.setXYZ(i, P.getX(i) - No.getX(i) * k, P.getY(i) - No.getY(i) * k, P.getZ(i) - No.getZ(i) * k); }
    w.setAttribute("position", P); w.userData = { ...g.userData, docisk: true }; rekawy.set(g, w); }
  pr.geometry = w;
}
const kopia = (g: THREE.BufferGeometry) => { const w = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) w.setAttribute(k, g.attributes[k]); w.morphAttributes = g.morphAttributes; w.morphTargetsRelative = g.morphTargetsRelative; w.setIndex(g.index); for (const x of g.groups) w.addGroup(x.start, x.count, x.materialIndex); w.boundingSphere = g.boundingSphere; w.boundingBox = g.boundingBox; w.name = g.name; w.userData = { ...g.userData }; return w; };
const nadgarstki = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Kawałek nadgarstka w materiale rękawicy: siatki dłoni i przedramienia stykają się zębami (0,193–0,249), więc brakujące trójkąty bierzemy z przedramienia. */
function nadgarstek(pr: THREE.SkinnedMesh, dl: THREE.SkinnedMesh): THREE.SkinnedMesh {
  const g = pr.geometry; let w = nadgarstki.get(g); if (!w) { w = kopia(g); const I = g.index!, P = g.getAttribute("position"), No = g.getAttribute("normal"), p = v3(), k: number[] = [], za = (i: number) => { lustro(p.fromBufferAttribute(P, i), Math.sign(P.getX(i))).sub(O); return p.dot(T) > 0.2; };
    for (let e = 0; e + 2 < I.count; e += 3) if (za(I.getX(e)) || za(I.getX(e + 1)) || za(I.getX(e + 2))) k.push(I.getX(e), I.getX(e + 1), I.getX(e + 2)); w.clearGroups(); w.setIndex(k);
    if (g.userData?.wspolny) { const Q = (P as THREE.BufferAttribute).clone(); for (let i = 0; i < Q.count; i++) Q.setXYZ(i, P.getX(i) - No.getX(i) * 0.012, P.getY(i) - No.getY(i) * 0.012, P.getZ(i) - No.getZ(i) * 0.012); w.setAttribute("position", Q); delete w.userData.zrodloP21; } nadgarstki.set(g, w); }
  const m = new THREE.SkinnedMesh(w, dl.material); m.name = "nadgarstekRekawic"; m.userData.czesc = "NadgarstekRekawic"; m.bind(pr.skeleton, pr.bindMatrix); m.bindMode = pr.bindMode; m.position.copy(pr.position); m.quaternion.copy(pr.quaternion); m.scale.copy(pr.scale); m.frustumCulled = false; m.castShadow = dl.castShadow; m.receiveShadow = dl.receiveShadow;
  if (pr.morphTargetInfluences) { m.morphTargetInfluences = pr.morphTargetInfluences.slice(); m.morphTargetDictionary = pr.morphTargetDictionary; } wspolrzedneDloni(m, dl); dl.parent!.add(m); return m;
}
const przyciete = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Koniec rękawa / skóry głęboko pod mankietem nie jest rysowany — postrzępiony brzeg siatki nie ma jak przebić. */
function przytnijPodMankietem(pr: THREE.SkinnedMesh, t0: number): void {
  const g = pr.geometry; if (g.userData?.podMankietem || !g.index) return; let w = przyciete.get(g);
  if (!w) { w = kopia(g); const P = g.getAttribute("position"), I = g.index, p = v3(), k: number[] = [], pod = (i: number) => { lustro(p.fromBufferAttribute(P, i), Math.sign(P.getX(i))).sub(O); return p.dot(T) > t0 + 0.017; }; for (let e = 0; e + 2 < I.count; e += 3) if (!(pod(I.getX(e)) && pod(I.getX(e + 1)) && pod(I.getX(e + 2)))) k.push(I.getX(e), I.getX(e + 1), I.getX(e + 2)); w.clearGroups(); w.setIndex(k); w.userData.podMankietem = true; przyciete.set(g, w); }
  pr.geometry = w;
}
export interface MankietDane { bramkarskie: boolean; detale?: DetaleRekawic; kolor: string; akcent: string; napis?: string; marka?: string }
/** Obręcz mankietu (i pasek rzepu) na obu rękach — jedna siatka, jedna tekstura. null: model bez przedramion 4K. */
export function dodajMankiet(korzen: THREE.Object3D, o: MankietDane, lekka: boolean): THREE.SkinnedMesh | null {
  let dl: THREE.SkinnedMesh | undefined, pr: THREE.SkinnedMesh | undefined; const stare: THREE.Mesh[] = []; korzen.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.lod) return; if (m.userData.czesc === "Dlonie") dl ??= m; else if (m.userData.czesc === "Przedramie") pr ??= m; if (m.userData.czesc === "MankietRekawic" || m.userData.czesc === "NadgarstekRekawic") stare.push(m); }); for (const m of stare) m.removeFromParent();
  if (!dl || !pr || !dl.parent) return null; const t0 = POCZATEK_MANKIETU[o.bramkarskie ? "bramkarskie" : "zimowe"]; const dd = nadgarstek(pr, dl); dociskRekawa(pr, t0);
  const pos: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], p = v3();
  for (const s of [1, -1]) {
    // siatka promieni: przekroje co 5 mm × 48 kątów — najdalszy trójkąt pod mankietem i wagi kości dokładnie z tego miejsca (w ruchu odstęp się nie zmienia)
    const PR = 22, dt = 0.005, tp0 = t0 - 0.004, Q = trojkatyReki([pr, dl, dd], s, tp0, tp0 + PR * dt, o.bramkarskie ? 1 : 0); if (Q.length < 80) return null;
    const osie: [number, number][] = [], R: number[][] = [], Wg: Map<number, number>[][] = [];
    for (let r = 0; r < PR; r++) { const t = tp0 + r * dt + 1e-5, od: { a: number[]; b: number[]; q: TrojkatReki; w: [number[], number[]] }[] = []; let l0 = 9, l1 = -9, n0 = 9, n1 = -9;
      for (const q of Q) { if ((q.m !== pr) !== (t > 0.2)) continue; /* niżej rękaw / skóra, wyżej dłoń z nadgarstkiem — dokładnie to, co jest pod mankietem */ const c: number[][] = [], w: number[][] = []; for (let e = 0; e < 3; e++) { const A = q.p[e], B = q.p[(e + 1) % 3]; if (A[0] < t === B[0] < t) continue; const f = (t - A[0]) / (B[0] - A[0]), W = [0, 0, 0]; W[e] = 1 - f; W[(e + 1) % 3] = f; c.push([A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]); w.push(W); } if (c.length < 2) continue; od.push({ a: c[0], b: c[1], q, w: [w[0], w[1]] }); for (const [l, n] of c) { l0 = Math.min(l0, l); l1 = Math.max(l1, l); n0 = Math.min(n0, n); n1 = Math.max(n1, n); } }
      const sr: [number, number] = od.length > 8 ? [(l0 + l1) / 2, (n0 + n1) / 2] : osie[r - 1] ?? [0, 0]; if (r) { sr[0] = osie[r - 1][0] * 0.5 + sr[0] * 0.5; sr[1] = osie[r - 1][1] * 0.5 + sr[1] * 0.5; } osie.push(sr); const rr: number[] = [], ww: Map<number, number>[] = [];
      for (let j = 0; j < KATY; j++) { const k = j / KATY * 2 * Math.PI, dl2 = Math.sin(k), dn = Math.cos(k); let naj = 0, z: Map<number, number> | null = null; for (const { a, b, q, w } of od) { const ax = a[0] - sr[0], ay = a[1] - sr[1], bx = b[0] - sr[0], by = b[1] - sr[1], ca = ax * dn - ay * dl2, cb = bx * dn - by * dl2; if (ca * cb > 0 || ca === cb) continue; const f = ca / (ca - cb), d = (ax + (bx - ax) * f) * dl2 + (ay + (by - ay) * f) * dn; if (d <= naj || d > 0.075) continue; naj = d; z = new Map(); const SI = q.m.geometry.getAttribute("skinIndex"), SW = q.m.geometry.getAttribute("skinWeight"); for (let e = 0; e < 3; e++) { const c = w[0][e] * (1 - f) + w[1][e] * f; if (c) for (let x = 0; x < 4; x++) { const y = SW.getComponent(q.i[e], x) * c; if (y) z.set(SI.getComponent(q.i[e], x), (z.get(SI.getComponent(q.i[e], x)) ?? 0) + y); } } }
        rr.push(naj); ww.push(z ?? new Map()); }
      for (let j = 0; j < KATY; j++) if (!rr[j]) for (let e = 1; e < KATY; e++) { const x = [(j + e) % KATY, (j + KATY - e) % KATY].find((y) => rr[y] > 0 && ww[y].size); if (x !== undefined) { rr[j] = rr[x]; ww[j] = ww[x]; break; } }
      if (!rr.some(Boolean)) { if (!r) return null; rr.splice(0, KATY, ...R[r - 1]); ww.splice(0, KATY, ...Wg[r - 1]); }
      let z = rr; for (let e = 0; e < 3; e++) z = z.map((x, j) => Math.max(x, Math.min(rr[j] + 0.001, (z[(j + KATY - 1) % KATY] + 2 * x + z[(j + 1) % KATY]) / 4))); R.push(z); Wg.push(ww); } // dzianina napina się nad drobnymi wklęsłościami (do 1 mm)
    for (let r = PR - 2; r >= 0; r--) if (tp0 + r * dt > 0.196) for (let j = 0; j < KATY; j++) R[r][j] = Math.max(R[r][j], R[r + 1][j] - (tp0 + r * dt > 0.222 ? 0.0065 : 0.0036)); // łagodne przejście nadgarstka w nasadę kciuka
    const punkt = (t: number, kat: number, luz: number, u: number, v: number) => { const r = Math.min(PR - 1.001, Math.max(0, (t - tp0) / dt)), a = Math.floor(r), f = r - a, k = ((kat / (2 * Math.PI) * KATY) % KATY + KATY) % KATY, b = Math.floor(k) % KATY, h = k - Math.floor(k), b1 = (b + 1) % KATY, C: [number, number, number][] = [[a, b, (1 - f) * (1 - h)], [a, b1, (1 - f) * h], [a + 1, b, f * (1 - h)], [a + 1, b1, f * h]];
      let pr2 = 0; const m = new Map<number, number>(); for (const [x, y, c] of C) { pr2 += R[x][y] * c; for (const [i, w] of Wg[x][y]) m.set(i, (m.get(i) ?? 0) + w * c); } const l = osie[a][0] * (1 - f) + osie[a + 1][0] * f + Math.sin(kat) * (pr2 + luz), n = osie[a][1] * (1 - f) + osie[a + 1][1] * f + Math.cos(kat) * (pr2 + luz);
      p.copy(O).addScaledVector(T, t).addScaledVector(L, l).addScaledVector(N, n); pos.push(p.x * s, p.y, p.z); uv.push(u, v); const Z = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), sm = Z.reduce((x, y) => x + y[1], 0) || 1; while (Z.length < 4) Z.push([0, 0]); si.push(...Z.map((x) => x[0])); sw.push(...Z.map((x) => x[1] / sm)); return pos.length / 3 - 1; };
    const siatka = (w: number[][]) => { for (let a = 0; a + 1 < w.length; a++) for (let b = 0; b + 1 < w[a].length; b++) { const A = w[a][b], B = w[a][b + 1], C = w[a + 1][b], D = w[a + 1][b + 1]; if (s > 0) idx.push(A, B, C, B, D, C); else idx.push(A, C, B, B, C, D); } };
    const gr = o.bramkarskie ? 0.0032 : 0.0018, U = (k: number) => 0.5 + s * k / 9;
    // mankiet: podwinięcie od spodu → brzeg → wierzch → brzeg przy dłoni → podwinięcie
    const kol = Array.from({ length: KATY + 1 }, (_, j) => (j / KATY - 0.5) * 2 * Math.PI), kon = (k: number) => o.bramkarskie ? koniecMankietu(o.detale, s * Math.sin(k) * 0.034) : 0.234;
    const PF: [number, number, number][] = [[0, 0.013, 0.12], [0, 0.0012, 0.2], [0, 0, 0.6], [0, 0.0012, 0.95], ...[0.08, 0.22, 0.38, 0.54, 0.7, 0.86].map((x) => [x, 0, 1] as [number, number, number]), [1, -0.0012, 0.95], [1, 0, 0.55], [1, -0.002, 0.02]];
    siatka(PF.map(([x, dtt, luz], w) => kol.map((k) => punkt(t0 + (kon(k) - t0) * x + dtt, k, gr * luz + 0.0004, U(k), 0.5 + 0.4 * (w === 1 ? 0.005 : w < 3 ? 0.01 : w === PF.length - 1 ? 0.995 : w > PF.length - 3 ? 0.99 : Math.min(0.985, Math.max(0.015, x)))))));
    if (!o.bramkarskie) continue;
    // pasek rzepu: obiega nadgarstek i zachodzi na siebie; koniec (języczek) widać z boku
    const a0 = -4.15, a1 = 2.5, ile = 64, tp = 0.1945, ts = 0.023, KP = Array.from({ length: ile + 1 }, (_, j) => a0 + (a1 - a0) * j / ile), jez = a1 - 0.4, luzP = (k: number) => gr + 0.0002 + 0.0024 * ss(a0 + 2 * Math.PI - 0.12, a0 + 2 * Math.PI + 0.02, k);
    const PP: [number, number, number][] = [[0, 0, 0], [0, 0.0018, 0.02], [0.06, 0.0024, 0.06], [0.5, 0.0024, 0.5], [0.94, 0.0024, 0.94], [1, 0.0018, 0.98], [1, 0, 1]];
    const czesc = (K: number[], jezyk: boolean) => { const w = PP.map(([x, g, v]) => K.map((k) => punkt(tp + ts * x, k, luzP(k) + g, U(k), jezyk ? 0.95 : 0.5 * v))); siatka(w); return w; };
    czesc([...KP.filter((k) => k < jez), jez], false); const j = czesc([jez, ...KP.filter((k) => k > jez)], true), K = j.map((r) => r[r.length - 1]); for (let e = 1; e + 1 < K.length; e++) if (s > 0) idx.push(K[0], K[e], K[e + 1]); else idx.push(K[0], K[e + 1], K[e]);
  }
  przytnijPodMankietem(pr, t0);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  { const Nn = g.getAttribute("normal"), wg = new Map<string, number[]>(); for (let i = 0; i < pos.length / 3; i++) { const k = `${Math.round(pos[i * 3] * 2e4)}|${Math.round(pos[i * 3 + 1] * 2e4)}|${Math.round(pos[i * 3 + 2] * 2e4)}`; const l = wg.get(k); if (l) l.push(i); else wg.set(k, [i]); } for (const l of wg.values()) if (l.length > 1) { p.set(0, 0, 0); for (const i of l) p.add(v3().fromBufferAttribute(Nn, i)); p.normalize(); for (const i of l) Nn.setXYZ(i, p.x, p.y, p.z); } }
  g.boundingSphere = new THREE.Sphere(v3(0, 0.9, 0), 2.2);
  const m = new THREE.SkinnedMesh(g, materialMankietu(o, lekka)); m.name = "mankietRekawic"; m.userData.czesc = "MankietRekawic"; m.bind(dl.skeleton, dl.bindMatrix); m.bindMode = dl.bindMode; m.position.copy(dl.position); m.quaternion.copy(dl.quaternion); m.scale.copy(dl.scale); m.frustumCulled = false; m.castShadow = dl.castShadow; m.receiveShadow = dl.receiveShadow; dl.parent.add(m); return m;
}
const jasnosc = (h: string) => { const c = new THREE.Color(h); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11; };
/** Rysunek mankietu i paska: 9 rad obwodu w szerokości; 0–0,5 pasek (napis), 0,5–0,9 mankiet, 0,95 języczek. */
function materialMankietu(o: MankietDane, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, m = new M({ color: "#ffffff", side: THREE.DoubleSide }) as THREE.MeshStandardMaterial; if ("roughness" in m) { m.roughness = 0.78; m.metalness = 0; } m.userData.rekawice = true;
  const mk = o.detale?.mankiet ?? (o.bramkarskie ? o.kolor : o.akcent), ps = o.akcent, sz = o.detale?.szew ?? o.akcent; if (typeof document === "undefined") { m.color.set(mk); return m; }
  const W = o.bramkarskie ? 2048 : 1024, H = o.bramkarskie ? 512 : 256, c = document.createElement("canvas"), b = document.createElement("canvas"); c.width = b.width = W; c.height = b.height = H; const x = c.getContext("2d"), y = b.getContext("2d"); if (!x || !y) { m.color.set(mk); return m; }
  const Y = (v: number) => (1 - v) * H, ciemny = (k: string, f: number) => `#${new THREE.Color(k).multiplyScalar(f).getHexString()}`, kontr = (k: string) => jasnosc(k) > 0.42 ? "#141414" : "#f4f4f4";
  x.fillStyle = mk; x.fillRect(0, 0, W, H); y.fillStyle = "#808080"; y.fillRect(0, 0, W, H);
  // ściągacz: prążki wzdłuż ręki
  for (let i = 0; i < W; i += W / 256) { x.fillStyle = `rgba(0,0,0,${o.bramkarskie ? 0.1 : 0.16})`; x.fillRect(i, Y(0.9), W / 640, H * 0.4); y.fillStyle = "#4a4a4a"; y.fillRect(i, Y(0.9), W / 600, H * 0.4); }
  if (o.bramkarskie) { x.fillStyle = sz === mk ? kontr(mk) : sz; for (const v of [0.9, 0.513]) x.fillRect(0, Y(v), W, H * 0.013); x.fillStyle = "rgba(0,0,0,.3)"; x.fillRect(0, Y(0.886), W, 2); x.fillRect(0, Y(0.517), W, 2);
    x.fillStyle = ps; x.fillRect(0, Y(0.5), W, H * 0.5); x.fillStyle = "rgba(0,0,0,.22)"; x.fillRect(0, Y(0.5), W, H * 0.018); x.fillRect(0, Y(0.018), W, H * 0.018);
    x.strokeStyle = kontr(ps); x.globalAlpha = 0.55; x.lineWidth = 3; x.setLineDash([12, 8]); for (const v of [0.45, 0.05]) { x.beginPath(); x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); x.stroke(); } x.setLineDash([]); x.globalAlpha = 1;
    x.fillStyle = sz; x.fillRect(0, Y(1), W, H * 0.098);
    if (o.napis) { x.save(); x.fillStyle = kontr(ps); x.textAlign = "center"; x.textBaseline = "middle"; x.font = 'italic 900 150px "Arial Black", Impact, "Helvetica Neue", sans-serif'; const k = Math.min(0.62, 400 / x.measureText(o.napis).width); x.translate(W / 2, Y(0.245)); x.scale(k, Math.max(0.72, Math.min(1, k * 1.7))); x.fillText(o.napis, 0, 0); x.restore(); } }
  else { x.fillStyle = ciemny(mk, 0.6); x.fillRect(0, Y(0.51), W, H * 0.012); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; if (!lekka) { const f = new THREE.CanvasTexture(b); f.anisotropy = 4; m.bumpMap = f; m.bumpScale = 0.6; }
  if (o.bramkarskie && !o.napis && o.marka) { const lg = teksturaLogo(o.marka), rys = () => { const im = lg.image as CanvasImageSource | undefined; if (!im || !(im as HTMLCanvasElement).width || (im as HTMLCanvasElement).width < 8) return; const q = document.createElement("canvas"); q.width = q.height = 128; const z = q.getContext("2d")!; z.drawImage(im, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = kontr(ps); z.fillRect(0, 0, 128, 128); x.drawImage(q, W / 2 - 62, Y(0.43), 124, 190); t.needsUpdate = true; }; rys(); setTimeout(rys, 600); }
  return m;
}
