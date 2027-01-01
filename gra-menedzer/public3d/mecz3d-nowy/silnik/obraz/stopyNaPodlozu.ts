// STOPY NA PODŁOŻU: w każdej animacji, w każdej kamerze i na każdym planie podeszwa stoi na parkiecie, murawie i piasku, a nie w nich.
// Klip ruchu ma stopy we właściwych miejscach, ale po nim ciało dostaje długość kroku i sylwetkę osoby, pochylenie w biegu i mieszanie klipów: noga robiła się o kilka–kilkanaście centymetrów za długa
// i but znikał w podłodze. Tu wysokość i pochylenie każdej stopy wracają do tych z klipu (pięta, przetoczenie, wybicie z palców), a różnicę bierze kolano. Miejsce stopy w poziomie się nie zmienia.
// Najniższy punkt buta liczy się z prawdziwej siatki tej osoby (podeszwa z kołkami, bosa stopa, plan średni i daleki), więc zgadza się dla każdego rozmiaru i rodzaju. Pomiar: narzedzia/test-stop.mjs.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { kontakty } from "./kontaktyPodloza";
import { gdySaDane } from "./naKarcie";

const NOGI = ["l", "r"] as const;
/** O ile najniższy punkt buta ma być pod powierzchnią [m]: kołki w murawie (do 1,3 cm), bosa stopa w piasku; na parkiecie i sztucznej murawie nic. */
const W_PODLOZU: Record<string, number> = { parkiet: 0, sztuczna: 0, trawa: 0.01, trawaMokra: 0.012, bloto: 0.013, snieg: 0.013, piasek: 0.02 };
/** wysokość podłoża pod punktem (relief piasku); bez niej płaskie zero */
let teren: ((x: number, z: number) => number) | null = null, sztuczna = false;
/** wysokość podłoża pod punktem [m]: kopczyki piasku, poza plażą 0 */ export const poziomPodloza = (x: number, z: number): number => (teren ? teren(x, z) : 0);
export const ustawPodlozeStop = (o: { teren?: ((x: number, z: number) => number) | null; sztuczna?: boolean }) => { teren = o.teren ?? null; sztuczna = !!o.sztuczna; };
/** Wysokość piasku dokładnie taka jak na ekranie: z siatki boiska (punkty co 15 cm), nie ze wzoru nierówności. */
export function terenZSiatki(m: THREE.Mesh): ((x: number, z: number) => number) | null {
  const q = (m.geometry as THREE.PlaneGeometry).parameters, P = m.geometry.attributes.position; if (!q?.widthSegments || P.count !== (q.widthSegments + 1) * (q.heightSegments + 1)) return null; const nx = q.widthSegments, nz = q.heightSegments, ax = nx / q.width, az = nz / q.height;
  return (x, z) => { const u = (x - m.position.x + q.width / 2) * ax, v = (z - m.position.z + q.height / 2) * az; if (!(u >= 0 && v >= 0 && u < nx && v < nz)) return 0; const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * (nx + 1) + i, b = P.getZ(k + nx + 1), d = P.getZ(k + 1); return m.position.y + (fu + fv <= 1 ? P.getZ(k) * (1 - fu - fv) + d * fu + b * fv : P.getZ(k + nx + 2) * (fu + fv - 1) + b * (1 - fu) + d * (1 - fv)); };
}
export const poziomPodlozaStop = () => -(W_PODLOZU[sztuczna && kontakty.nawierzchnia !== "piasek" && kontakty.nawierzchnia !== "parkiet" ? "sztuczna" : kontakty.nawierzchnia] ?? 0);

// ——— punkty podeszwy ———
/** Punkty, na których but może się oprzeć: ruszane samą kością stopy, samą kością palców (x, y, z) i te na zgięciu między nimi (oba układy kości i udział stopy). */
interface Podeszwa { stopa: Float32Array; palce: Float32Array; zgiecie: Float32Array }
const podeszwy = new WeakMap<Rig, Podeszwa[] | null>(), dodatkowe = new WeakMap<Rig, Record<string, THREE.Object3D | undefined>>();
const kosc = (r: Rig, n: string): THREE.Object3D | undefined => { const k = r.kosci[n]; if (k) return k; let d = dodatkowe.get(r); if (!d) dodatkowe.set(r, (d = {})); if (!(n in d)) d[n] = r.korzen.getObjectByName(n); return d[n]; };
/** oś „podeszwa w górę” w układzie kości stopy */ const normalne = new WeakMap<Rig, [THREE.Vector3, THREE.Vector3]>(), GORA = new THREE.Vector3(0, 1, 0);
const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
/** Kierunki „w dół” względem buta: but pochylony do 80° w przód i w tył i do 40° na boki. */
const DOL = (() => { const l: THREE.Vector3[] = []; for (let a = -80; a <= 80; a += 10) for (let b = -40; b <= 40; b += 20) { const x = (a * Math.PI) / 180, z = (b * Math.PI) / 180; l.push(new THREE.Vector3(Math.sin(z) * Math.cos(x), -Math.cos(z) * Math.cos(x), Math.sin(x))); } return l; })();
/** na dane z karty */ const czeka = new WeakSet<Rig>();
/** Liczy punkty podparcia osoby (raz, ok. 1 ms). */
export function przygotujStopy(p: Postac): void {
  const r = p.rig; if (!r || podeszwy.has(r)) return; podeszwy.set(r, null); const fl = kosc(r, "foot_l"), fr = kosc(r, "foot_r"), bl = kosc(r, "ball_l"), br = kosc(r, "ball_r"); if (!fl || !fr || !bl || !br) return;
  const K = [fl, bl, fr, br], pkt: number[][] = [[], [], [], [], [], []], os: (THREE.Matrix4 | null)[] = [null, null, null, null], boso = !r.but, w4 = [0, 0, 0, 0], baza = THREE.Mesh.prototype.getVertexPosition;
  p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.geometry?.attributes.skinIndex) return; const cz = String(m.userData.czesc ?? ""); if (!(boso ? /^(Stopy|SkoraLod|StrojLod)$/ : /^(Korki|Buty|StrojLod)$/).test(cz)) return;
    const g = m.geometry, P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = K.map((k) => m.skeleton.bones.indexOf(k as THREE.Bone)); if (B.some((b) => b < 0)) return; const inw = B.map((b) => new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[b], m.bindMatrix)); for (let i = 0; i < 4; i++) os[i] ??= m.skeleton.boneInverses[B[i]];
    for (let i = 0; i < P.count; i++) { if (P.getY(i) > 0.05) continue; w4.fill(0); for (let j = 0; j < 4; j++) { const n = B.indexOf(si.getComponent(i, j)); if (n >= 0) w4[n] += sw.getComponent(i, j); } const s = w4[0] + w4[1] > w4[2] + w4[3] ? 0 : 2, suma = w4[s] + w4[s + 1]; if (suma < 0.5) continue; const u = w4[s] / suma;
      baza.call(m, i, V); if (u > 0.97 || u < 0.03) { const n = u > 0.5 ? s : s + 1; W.copy(V).applyMatrix4(inw[n]); pkt[n].push(W.x, W.y, W.z); } else { W.copy(V).applyMatrix4(inw[s]); const L = pkt[4 + s / 2]; L.push(W.x, W.y, W.z); W.copy(V).applyMatrix4(inw[s + 1]); L.push(W.x, W.y, W.z, u); } } });
  /* z tysięcy wierzchołków zostają te, które w którymś ustawieniu buta są najniżej (kilkanaście na kość) */
  const wybor = (L: number[], n: number, kr: number) => { const ile = L.length / kr, w = new Set<number>(); if (!ile || !os[n]) return new Float32Array(0); for (const d of DOL) { W.copy(d).transformDirection(os[n]!); let naj = -1e9, ktory = 0; for (let i = 0; i < ile; i++) { const s = L[i * kr] * W.x + L[i * kr + 1] * W.y + L[i * kr + 2] * W.z; if (s > naj) { naj = s; ktory = i; } } w.add(ktory); } const o = new Float32Array(w.size * kr); let k = 0; for (const i of w) for (let c = 0; c < kr; c++) o[k++] = L[i * kr + c]; return o; };
  const w = [0, 1, 2, 3].map((n) => wybor(pkt[n], n, 3)); if (w.some((x) => !x.length)) return; normalne.set(r, [GORA.clone().transformDirection(os[0]!), GORA.clone().transformDirection(os[2]!)]);
  podeszwy.set(r, [{ stopa: w[0], palce: w[1], zgiecie: wybor(pkt[4], 0, 7) }, { stopa: w[2], palce: w[3], zgiecie: wybor(pkt[5], 2, 7) }]);
}
/** najniższy z punktów po obrocie i przesunięciu macierzą (tylko wysokość) */
const najnizszyBut = (e: ArrayLike<number>, f: ArrayLike<number>, B: Podeszwa) => { let m = najnizszy(f, B.palce, najnizszy(e, B.stopa, 9)); const L = B.zgiecie; for (let i = 0; i < L.length; i += 7) { const u = L[i + 6], y = u * (e[1] * L[i] + e[5] * L[i + 1] + e[9] * L[i + 2] + e[13]) + (1 - u) * (f[1] * L[i + 3] + f[5] * L[i + 4] + f[9] * L[i + 5] + f[13]); if (y < m) m = y; } return m; };
const najnizszy = (e: ArrayLike<number>, L: Float32Array, m: number) => { for (let i = 0; i < L.length; i += 3) { const y = e[1] * L[i] + e[5] * L[i + 1] + e[9] * L[i + 2] + e[13]; if (y < m) m = y; } return m; };

// ——— wysokość i pochylenie stóp w klipie ———
/** Na próbkę i nogę: wysokość najniższego punktu buta nad podłożem oraz normalna podeszwy (układ postaci). */
interface Tabela { n: number; dl: number; h: Float32Array; N: Float32Array }
const tabele = new WeakMap<THREE.AnimationClip, Tabela | null>();
function tabelaKlipu(r: Rig, clip: THREE.AnimationClip): Tabela | null {
  const byla = tabele.get(clip); if (byla !== undefined) return byla; const pod = podeszwy.get(r); if (!pod || !r.g) return null; tabele.set(clip, null);
  const tory = new Map<string, THREE.KeyframeTrack>(); for (const t of clip.tracks) tory.set(t.name, t); if (!tory.has("thigh_l.quaternion") || !tory.has("foot_l.quaternion")) return null;
  // kopia samego łańcucha biodro–palce, żeby policzyć klip bez ruszania postaci
  const kopie = new Map<THREE.Object3D, THREE.Object3D>(), kopia = (k: THREE.Object3D): THREE.Object3D => { let c = kopie.get(k); if (c) return c; c = new THREE.Object3D(); c.position.copy(k.position); c.quaternion.copy(r.bind?.get(k) ?? k.quaternion); c.scale.copy(k.scale); kopie.set(k, c); if (k.parent && k.parent !== r.g && k !== r.g) kopia(k.parent).add(c); return c; };
  r.korzen.position.y = 0; const konce = NOGI.map((s) => [kopia(kosc(r, "foot_" + s)!), kopia(kosc(r, "ball_" + s)!)]); let gora = konce[0][0]; while (gora.parent) gora = gora.parent;
  const ruch: { o: THREE.Object3D; q: boolean; it: { evaluate(t: number): ArrayLike<number> } }[] = []; for (const [k, c] of kopie) for (const co of ["quaternion", "position"] as const) { const t = tory.get(`${k.name}.${co}`) as (THREE.KeyframeTrack & { createInterpolant?: () => { evaluate(t: number): ArrayLike<number> } }) | undefined; if (t?.createInterpolant) ruch.push({ o: c, q: co === "quaternion", it: t.createInterpolant() }); }
  const osN = normalne.get(r)!;
  const n = Math.max(8, Math.min(90, Math.ceil(clip.duration * 40))) + 1, h = new Float32Array(n * 2), N = new Float32Array(n * 6); let min = 9;
  for (let i = 0; i < n; i++) { const t = (clip.duration * i) / (n - 1); for (const x of ruch) { const v = x.it.evaluate(t); if (x.q) x.o.quaternion.set(v[0], v[1], v[2], v[3]).normalize(); else x.o.position.set(v[0], v[1], v[2]); } gora.updateMatrixWorld(true);
    for (let s = 0; s < 2; s++) { const y = najnizszyBut(konce[s][0].matrixWorld.elements, konce[s][1].matrixWorld.elements, pod[s]); h[i * 2 + s] = y; if (y < min) min = y; V.copy(osN[s]).transformDirection(konce[s][0].matrixWorld); N.set([V.x, V.y, V.z], i * 6 + s * 3); } }
  // podparcie w klipie faluje o ok. 1 cm: do 1,2 cm nad najniższym punktem stopa stoi, wyżej płynnie odrywa się od podłoża
  for (let i = 0; i < n * 2; i++) { const x = h[i] - min, m = 0.012; h[i] = x < m ? 0 : x < 3 * m ? ((x - m) * (x - m)) / (4 * m) : x - 2 * m + m; if (x >= 3 * m) h[i] = x - m; }
  const T = { n, dl: clip.duration, h, N }; tabele.set(clip, T); return T;
}
// ——— co klatkę ———
interface Stan { y: number; t: number } const stany = new WeakMap<Rig, Stan>();
/** pomiar */ export const statStop = { n: 0, ms: 0, najIK: 0 };
const cel = { h: [0, 0], N: [new THREE.Vector3(), new THREE.Vector3()] };
/** Z klipów, które teraz grają: jak wysoko i jak pochylona powinna być każda stopa. */
function zKlipow(r: Rig): boolean {
  const mx = r.mixer as THREE.AnimationMixer & { _isActiveAction(a: THREE.AnimationAction): boolean }; let sw = 0; cel.h[0] = cel.h[1] = 0; cel.N[0].set(0, 0, 0); cel.N[1].set(0, 0, 0);
  for (const n in r.akcje) { const a = r.akcje[n]; if (!mx._isActiveAction(a) || !a.enabled) continue; const w = a.getEffectiveWeight(); if (w < 0.004) continue; const T = tabelaKlipu(r, a.getClip()); if (!T) continue;
    const u = (Math.max(0, Math.min(a.time, T.dl)) / T.dl) * (T.n - 1), i = Math.min(T.n - 2, Math.floor(u)), k = u - i; sw += w; for (let s = 0; s < 2; s++) { cel.h[s] += w * (T.h[i * 2 + s] * (1 - k) + T.h[i * 2 + 2 + s] * k); const o = i * 6 + s * 3; cel.N[s].x += w * (T.N[o] * (1 - k) + T.N[o + 6] * k); cel.N[s].y += w * (T.N[o + 1] * (1 - k) + T.N[o + 7] * k); cel.N[s].z += w * (T.N[o + 2] * (1 - k) + T.N[o + 8] * k); } }
  if (sw < 0.2) return false; for (let s = 0; s < 2; s++) { cel.h[s] /= sw; if (cel.N[s].lengthSq() < 1e-6) return false; cel.N[s].normalize(); } return true;
}
/** Piasek jest nierówny co kilkanaście centymetrów: liczy się najwyższe miejsce pod całą stopą (pięta, śródstopie, palce), inaczej grzbiet zakrywał but. `b` — od kostki do nasady palców. */
const podStopa = (a: THREE.Vector3, b: THREE.Vector3) => Math.max(teren!(a.x - b.x * 0.4, a.z - b.z * 0.4), teren!(a.x + b.x * 0.3, a.z + b.z * 0.3), teren!(a.x + b.x * 0.9, a.z + b.z * 0.9), teren!(a.x + b.x * 1.5, a.z + b.z * 1.5));
const gladko = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const qG = new THREE.Quaternion(), qM = new THREE.Quaternion(), qU = new THREE.Quaternion(), qL = new THREE.Quaternion(), qS = [new THREE.Quaternion(), new THREE.Quaternion()], dQ = new THREE.Quaternion(), qT = new THREE.Quaternion(), qI = new THREE.Quaternion(), H = [new THREE.Vector3(), new THREE.Vector3()], K = [new THREE.Vector3(), new THREE.Vector3()], A = [new THREE.Vector3(), new THREE.Vector3()], C = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), K2 = new THREE.Vector3(), S1 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
/** Ruch składany na żywo (warstwaPoz) sam wie, jak wysoko jest każda stopa: wysokość najniższego punktu buta [m modelu] albo null, gdy noga jest w powietrzu i liczy się tylko to, żeby nie weszła pod podłoże. */ export type RigZPoz = Rig & { stopyZPoz?: [number | null, number | null] };
/** Po policzeniu pozy. `przyPilce` — jak mocno stopa jest teraz prowadzona do piłki (0..1), `ziemia` — ciało w akcji przy ziemi albo w locie (o wysokości decyduje kontaktCiala): wtedy tylko „nic pod podłożem”. */
export function stopyNaPodlozu(p: Postac, przyPilce: readonly [number, number], ziemia: boolean): void {
  const r = p.rig; if (!r?.g || kontakty.wylaczone) return; const pod = podeszwy.get(r); if (!pod) { if (pod === undefined && !czeka.has(r)) { czeka.add(r); gdySaDane(p.g, () => przygotujStopy(p)); /* ktoś wszedł w kadr pierwszy raz po gwizdku: jego siatka leży tylko na karcie i przychodzi w tle, zamiast zatrzymać klatkę */ } return; } const t0 = performance.now(), m = r.kosci.pelvis; if (!m) return;
  let s = stany.get(r); if (!s) stany.set(r, (s = { y: 0, t: t0 / 1000 })); const dt = Math.min(0.1, Math.max(0, t0 / 1000 - s.t)); s.t = t0 / 1000; const zPoz = (r as RigZPoz).stopyZPoz, zeKlipu = !ziemia && !zPoz && zKlipow(r), sk = r.g.scale.y || 1, wys = poziomPodlozaStop(), baza = r.g.position.y, osN = normalne.get(r)!;
  m.updateWorldMatrix(true, false); m.matrixWorld.decompose(V, qM, W); r.g.rotation.order === "YXZ" ? qG.setFromAxisAngle(Y, r.g.rotation.y) : qG.copy(r.g.quaternion);
  const d = [0, 0], waga = [0, 0];
  for (let n = 0; n < 2; n++) { const st = NOGI[n], th = r.kosci["thigh_" + st], ca = r.kosci["calf_" + st], fo = r.kosci["foot_" + st], ba = kosc(r, "ball_" + st); if (!th || !ca || !fo || !ba) return;
    th.updateMatrix(); ca.updateMatrix(); fo.updateMatrix(); th.matrixWorld.multiplyMatrices(m.matrixWorld, th.matrix); ca.matrixWorld.multiplyMatrices(th.matrixWorld, ca.matrix); fo.matrixWorld.multiplyMatrices(ca.matrixWorld, fo.matrix); H[n].setFromMatrixPosition(th.matrixWorld); K[n].setFromMatrixPosition(ca.matrixWorld); A[n].setFromMatrixPosition(fo.matrixWorld);
    const q = qS[n].copy(qM).multiply(th.quaternion).multiply(ca.quaternion).multiply(fo.quaternion), wolna = 1 - przyPilce[n];
    // pochylenie podeszwy z klipu (obrót najkrótszą drogą, więc skręt stopy na boki zostaje)
    if (zeKlipu && wolna > 0.02) { V.copy(osN[n]).applyQuaternion(q); W.copy(cel.N[n]).applyQuaternion(qG); dQ.setFromUnitVectors(V, W); if (wolna < 1) dQ.slerp(qI, 1 - wolna); q.premultiply(dQ); }
    // najniższy punkt buta względem kostki przy tym pochyleniu
    M.compose(P.set(0, 0, 0), q, D.setScalar(sk)); ba.updateMatrix(); const dol = najnizszyBut(M.elements, M2.multiplyMatrices(M, ba.matrix).elements, pod[n]);
    const g = (teren ? podStopa(A[n], V.copy(ba.position).applyQuaternion(q).multiplyScalar(sk)) : 0) + wys, jest = A[n].y + dol - g; let chce: number;
    if (zeKlipu) { const hk = cel.h[n] * sk + Math.max(0, baza); /* w wyskoku o tyle wyżej, ile silnik podniósł ciało */ chce = Math.max(0, hk) - jest; if (wolna < 1) chce = Math.max(chce * wolna, -jest); waga[n] = wolna * (1 - gladko(cel.h[n] / 0.05)); } else { const h = zPoz?.[n]; chce = h === null || h === undefined ? Math.max(0, -jest) : Math.max(0, h * sk) - jest; if (h !== null && h !== undefined) chce = Math.max(-0.06, Math.min(0.1, chce)); }
    d[n] = chce; }
  // całe ciało idzie powoli za nogą podporową, resztę bierze kolano; noga wyprostowana do końca — biodra niżej
  if (zeKlipu) { const w = waga[0] + waga[1], cy = w > 0.05 ? (d[0] * waga[0] + d[1] * waga[1]) / w : s.y; s.y += (Math.max(-0.12, Math.min(0.16, cy)) - s.y) * (1 - Math.exp(-dt * 9)); } else s.y *= Math.exp(-dt * 10);
  for (let n = 0; n < 2 && zeKlipu; n++) { if (waga[n] < 0.5) continue; const L = (H[n].distanceTo(K[n]) + K[n].distanceTo(A[n])) * 0.998, x = A[n].x - H[n].x, z = A[n].z - H[n].z, po = Math.sqrt(Math.max(0.01, L * L - x * x - z * z)), brak = H[n].y + s.y - (A[n].y + d[n]) - po; if (brak > 0) s.y -= brak * gladko((waga[n] - 0.5) * 2); }
  if (Math.abs(s.y) > 1e-5) { r.korzen.position.y += s.y / sk; for (let n = 0; n < 2; n++) { H[n].y += s.y; K[n].y += s.y; A[n].y += s.y; d[n] -= s.y; } if (!zeKlipu && !zPoz) { d[0] = Math.max(0, d[0]); d[1] = Math.max(0, d[1]); } }
  for (let n = 0; n < 2; n++) { const st = NOGI[n], th = r.kosci["thigh_" + st]!, ca = r.kosci["calf_" + st]!, fo = r.kosci["foot_" + st]!, a = H[n].distanceTo(K[n]), b = K[n].distanceTo(A[n]);
    // staw dwóch kości: kostka na nową wysokość, kolano zgina się tam, gdzie w klipie
    C.copy(A[n]); C.y += d[n]; D.subVectors(C, H[n]); const dl = Math.min((a + b) * 0.998, Math.max(Math.abs(a - b) + 1e-3, D.length())); D.normalize(); P.subVectors(K[n], H[n]); P.addScaledVector(D, -P.dot(D)); if (P.lengthSq() < 4e-4) { P.set(0, 0, 0.02).applyQuaternion(qG).add(S1.subVectors(K[n], H[n]).addScaledVector(D, -S1.dot(D))); P.addScaledVector(D, -P.dot(D)); } P.normalize();
    const co = (a * a + dl * dl - b * b) / (2 * a * dl), si = Math.sqrt(Math.max(0, 1 - co * co)); K2.copy(H[n]).addScaledVector(D, a * co).addScaledVector(P, a * si); C.copy(H[n]).addScaledVector(D, dl);
    qU.copy(qM).multiply(th.quaternion); dQ.setFromUnitVectors(V.subVectors(K[n], H[n]).normalize(), W.subVectors(K2, H[n]).normalize()); qU.premultiply(dQ); // udo
    qL.copy(qU).multiply(ca.quaternion); V.copy(ca.position).set(0, 0, 0); S1.copy(fo.position).applyQuaternion(qL).normalize(); dQ.setFromUnitVectors(S1, W.subVectors(C, K2).normalize()); qL.premultiply(dQ); // łydka
    th.quaternion.copy(qT.copy(qM).invert().multiply(qU)); ca.quaternion.copy(qT.copy(qU).invert().multiply(qL)); fo.quaternion.copy(qT.copy(qL).invert().multiply(qS[n])); if (Math.abs(d[n]) > statStop.najIK) statStop.najIK = Math.abs(d[n]); }
  m.updateWorldMatrix(true, true); if (r.g.userData.mierzStopy) r.g.userData.mierzStopy = [zeKlipu ? 1 : 0, ziemia ? 1 : 0, d[0], d[1], s.y, cel.h[0], cel.h[1], przyPilce[0], przyPilce[1], t0]; /* pomiar: narzedzia/test-stop.mjs */ statStop.n++; statStop.ms += performance.now() - t0;
}
