// 2.4.0: SPRZĘT W DŁONIACH. Dotąd przedmiot wisiał na kości nadgarstka, a palce go nie obejmowały: drzewce chorągiewki przebijało dłoń, kartka leciała obok nadgarstka, notatnik tkwił w przedramieniu.
// Teraz z kości palców TEJ osoby liczymy, gdzie w zamkniętej dłoni leży oś kija, uchwyt torby, krawędź notatnika albo brzeg kartki, przedmiot trafia dokładnie tam, a palce zaciskają się na nim
// (dlonie.ulozDlonie), dopóki jest widoczny. MODEL: kąty chwytów; grubość palca w miejscu styku ok. 0,85 cm.
import * as THREE from "three";
import { uklad, type DlonieRig, type Uklad } from "./dlonie";
import type { Rig } from "./pilkarzModel";

/** Ułożenia palców: kij (chorągiewka, pałka, mikrofon), ucho torby, kartka (jak klucz: opuszka kciuka na boku wskazującego — tak pokazują ją sędziowie, przodem do zawodnika), gwizdek na palcu przy ustach, płytka niesiona przy udzie (notatnik, tablet), telefon, piłka, dłoń pod obiektywem. */
export const CHWYTY = {
  kij: uklad([[2, 60, 74, 38], [0, 69, 76, 42], [0, 76, 78, 45], [0, 82, 78, 48]], [0.35, 0.60, 0.72, 30, 25]),
  ucho: uklad([[0, 24, 86, 42], [0, 26, 88, 44], [0, 28, 88, 45], [0, 30, 84, 45]], [0.42, 0.66, 0.62, 26, 22]),
  karta: uklad([[-2, 53, 66, 28], [0, 60, 70, 32], [1, 66, 74, 36], [2, 71, 76, 38]], [0.25, 0.80, 0.55, 13, 9]),
  plytka: uklad([[-1, 10, 70, 24], [0, 11, 72, 26], [0, 12, 72, 28], [-1, 14, 68, 28]], [0.50, 0.80, 0.34, 10, 8]),
  telefon: uklad([[-2, 24, 40, 22], [0, 30, 44, 24], [1, 34, 46, 26], [2, 36, 46, 28]], [0.52, 0.72, 0.46, 18, 14]),
  gwizdek: uklad([[0, 22, 30, 14], [0, 28, 36, 18], [1, 40, 50, 26], [2, 48, 56, 30]], [0.50, 0.72, 0.48, 16, 12]),
  pilka: uklad([[6, 14, 24, 14], [-3, 14, 24, 14], [-10, 15, 25, 14], [-17, 16, 26, 14]], [0.80, 0.46, 0.38, 12, 14]),
  obiektyw: uklad([[3, 22, 30, 16], [0, 24, 32, 16], [-3, 26, 32, 16], [-7, 28, 32, 16]], [0.80, 0.46, 0.38, 12, 16]),
} satisfies Record<string, Uklad>;
export type RodzajChwytu = keyof typeof CHWYTY;

const PALEC = 0.0085, _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
interface Stawy { /** nasada, środkowy, końcowy, czubek */ p: THREE.Vector3[]; /** kierunki ku wnętrzu dłoni i wzdłuż członu dla trzech członów */ n: THREE.Vector3[]; d: THREE.Vector3[] }
/** Stawy palca (0 kciuk, 1–4 od wskazującego) w układzie dłoni, gdy palce mają ułożenie `u` (te same wzory co dlonie.ulozDlonie). */
export function stawyPalca(d: DlonieRig, s: number, f: number, u: Uklad): Stawy {
  const b0 = s * 15, R = d.r[s], i = b0 + f * 3, q = new THREE.Quaternion(), kat = [0, 0, 0];
  if (f) { const o = (f - 1) * 4; q.setFromAxisAngle(R.osR, u[o] - R.b[o]).multiply(d.bind[i]); for (let j = 0; j < 3; j++) kat[j] = u[o + 1 + j] - R.b[o + 1 + j]; }
  else { const c = new THREE.Vector3().addScaledVector(R.kc, u[16]).addScaledVector(R.dl, u[17]).addScaledVector(R.wn, u[18]).normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0).applyQuaternion(d.bind[i]), c).multiply(d.bind[i]).multiply(_q2.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s ? u[21] : -u[21])); kat[1] = u[19] - R.b[19]; kat[2] = u[20] - R.b[20]; }
  const w: Stawy = { p: [d.k[i].position.clone()], n: [], d: [] };
  for (let j = 0; j < 3; j++) { if (j) q.multiply(d.bind[i + j]); q.multiply(_q.setFromAxisAngle(X, kat[j])); w.n.push(new THREE.Vector3(0, 0, 1).applyQuaternion(q)); w.d.push(new THREE.Vector3(0, 1, 0).applyQuaternion(q)); w.p.push((j < 2 ? d.k[i + j + 1].position.clone().applyQuaternion(q) : w.d[2].clone().multiplyScalar(d.k[i + 2].position.length() * 0.82)).add(w.p[j])); }
  return w;
}
/** Punkt jednakowo odległy od pierwszego i drugiego członu palca — oś kija trzymanego w pięści. */
function osKija(x: Stawy): THREE.Vector3 {
  const a = x.p[0].clone().lerp(x.p[1], 0.58), b = x.p[1].clone().lerp(x.p[2], 0.5), r = b.clone().sub(a), k = x.n[0].dot(x.n[1]), m = 1 - k * k; if (m < 1e-4) return a.addScaledVector(x.n[0], 0.02);
  const s = (r.dot(x.n[0]) - k * r.dot(x.n[1])) / m, t = (k * r.dot(x.n[0]) - r.dot(x.n[1])) / m; return a.addScaledVector(x.n[0], s).add(b.addScaledVector(x.n[1], t)).multiplyScalar(0.5);
}
export interface UstawChwytu { /** miejsce na przedmiocie, które leży w dłoni (jego układ, m) */ punkt?: THREE.Vector3; /** kij: kierunek od dłoni ku kciukowi; płytka: nic — grubość wzdłuż `grubosc` */ os?: THREE.Vector3; /** płytka i kartka: kierunek grubości i kierunek „w górę” przedmiotu */ grubosc?: THREE.Vector3; gora?: THREE.Vector3; /** płytka: wysokość od palców do nadgarstka i grubość [m] */ wys?: number; gr?: number; /** kij: o ile bardziej wzdłuż dłoni; płytka: o ile górny brzeg dalej od przedramienia [rad] */ skos?: number }
/** Wkłada przedmiot w dłoń (0 — prawa, 1 — lewa) i zaciska na nim palce. Przedmiot zachowuje prawdziwy rozmiar. false — postać bez szkieletu dłoni. */
export function wezDoReki(p: { g: THREE.Object3D; rig?: Rig }, reka: 0 | 1, ob: THREE.Object3D, rodzaj: RodzajChwytu, o: UstawChwytu = {}): boolean {
  const d = p.rig?.dlonie, s = reka ? 0 : 1, h = d?.reka[s]; if (!d || !h) return false; const R = d.r[s], u = CHWYTY[rodzaj], st = [1, 2, 3, 4].map((f) => stawyPalca(d, s, f, u));
  p.g.updateMatrixWorld(true); const sk = (p.g.getWorldScale(new THREE.Vector3()).x || 1) / Math.max(1e-5, h.getWorldScale(new THREE.Vector3()).x), A = new THREE.Vector3(), B = new THREE.Vector3(), cel = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
  const baza = (m: THREE.Matrix4, a: THREE.Vector3, b: THREE.Vector3) => { const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(); return m.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)); };
  if (rodzaj === "kij" || rodzaj === "ucho") { const c = st.map(osKija); A.copy(c[0]).add(c[1]).sub(c[2]).sub(c[3]).normalize(); if (o.skos) A.applyAxisAngle(R.osR, -o.skos); cel.copy(c[0]).add(c[1]).add(c[2]).add(c[3]).multiplyScalar(0.25); baza(M1, A, R.wn); baza(M2, o.os ?? new THREE.Vector3(0, 1, 0), o.grubosc ?? new THREE.Vector3(0, 0, 1)); }
  else if (rodzaj === "karta") { const w = st[0], k = stawyPalca(d, s, 0, u); A.crossVectors(w.d[1], w.n[1]).normalize(); if (A.dot(R.kc) < 0) A.negate(); cel.copy(w.p[1]).lerp(w.p[2], 0.62).addScaledVector(A, PALEC).add(k.p[2].clone().lerp(k.p[3], 0.5).addScaledVector(k.n[2], PALEC * 0.8)).multiplyScalar(0.5); baza(M1, A, B.copy(R.dl).multiplyScalar(0.95).addScaledVector(R.wn, 0.31)); baza(M2, o.grubosc ?? new THREE.Vector3(0, 0, 1), o.gora ?? new THREE.Vector3(0, 1, 0)); }
  else if (rodzaj === "telefon") { for (const x of st.slice(0, 3)) cel.add(x.p[0]).add(x.p[1]); cel.multiplyScalar(1 / 6).addScaledVector(R.wn, (PALEC + (o.gr ?? 0.01) / 2) / sk + 0.012); baza(M1, R.wn, R.dl); baza(M2, o.grubosc ?? new THREE.Vector3(0, 0, 1), o.gora ?? new THREE.Vector3(0, 1, 0)); }
  else { for (const x of st) { cel.add(x.p[1]); A.add(x.n[0]); B.add(x.d[0]); } cel.multiplyScalar(0.25); A.normalize(); B.normalize(); const h2 = (o.wys ?? 0.16) * 0.5 * sk; cel.addScaledVector(A, (PALEC + (o.gr ?? 0.013) / 2) * sk).addScaledVector(B, PALEC * 1.1 * sk); const t = o.skos ?? 0, B2 = B.clone().multiplyScalar(Math.cos(t)).addScaledVector(A, -Math.sin(t)); cel.addScaledVector(B2, -h2); A.multiplyScalar(Math.cos(t)).addScaledVector(B, Math.sin(t)); B.copy(B2); baza(M1, A, B); baza(M2, o.grubosc ?? new THREE.Vector3(0, 1, 0), o.gora ?? new THREE.Vector3(0, 0, -1)); } // krawędź notatnika leży na środkowych członach, grzbiet przy dłoni
  ob.quaternion.setFromRotationMatrix(M1.multiply(M2.transpose())); ob.scale.setScalar(sk); ob.position.copy(cel).sub((o.punkt ?? new THREE.Vector3()).clone().multiplyScalar(sk).applyQuaternion(ob.quaternion)); h.add(ob); d.chwyt[s] = { u, ob }; return true;
}
/** Sam chwyt palców, bez przekładania przedmiotu (tarcza, aparat na szyi). */
export function zacisnijNa(r: Rig | undefined, reka: 0 | 1, rodzaj: RodzajChwytu | null, ob?: THREE.Object3D): void { const d = r?.dlonie; if (d) d.chwyt[reka ? 0 : 1] = rodzaj ? { u: CHWYTY[rodzaj], ob } : undefined; }

const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _W = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3(), _sk = new THREE.Vector3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _p = new THREE.Quaternion(), _w = new THREE.Quaternion(), _r = new THREE.Quaternion(), _hq = new THREE.Quaternion();
const obrot = (k: THREE.Object3D, od: THREE.Vector3, na: THREE.Vector3, w: number) => { _r.setFromUnitVectors(od.normalize(), na.normalize()); if (w < 1) _r.slerp(_p.identity(), 1 - w); k.parent!.getWorldQuaternion(_p); k.getWorldQuaternion(_w); k.quaternion.copy(_p.invert().multiply(_r).multiply(_w)); k.updateMatrixWorld(true); };
const osie = (m: THREE.Matrix4, a: THREE.Vector3, b: THREE.Vector3) => { _a.copy(a).normalize(); _b.copy(b).addScaledVector(_a, -b.dot(_a)).normalize(); return m.makeBasis(_a, _b, _c.crossVectors(_a, _b)); };
/** Odchylenie dłoni ku małemu palcowi [rad] (kij idzie wtedy prawie wzdłuż ręki — tak trzyma się chorągiewkę). Po mikserze. */
export function odchylDlon(r: Rig, reka: 0 | 1, kat: number): void { const d = r.dlonie, s = reka ? 0 : 1, h = d?.reka[s]; if (!d || !h) return; h.quaternion.multiply(_r.setFromAxisAngle(d.r[s].osR, -kat)); h.updateMatrixWorld(true); }
/** Ręka sięga tak, żeby punkt dłoni `pkt` (układ dłoni) trafił w `cel` (świat), a kierunki `a`, `b` dłoni pokryły się z `aW`, `bW` (świat); łokieć w stronę `lok`. Skręt dzielą przedramię i nadgarstek. Po mikserze. */
export function siegnij(r: Rig, reka: 0 | 1, cel: THREE.Vector3, pkt: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, aW: THREE.Vector3, bW: THREE.Vector3, lok: THREE.Vector3, w = 1): void {
  const st = reka ? "l" : "r", U = r.kosci["upperarm_" + st], P = r.kosci["lowerarm_" + st], H = r.kosci["hand_" + st]; if (!U?.parent || !P || !H || w <= 0.001) return;
  osie(_m, aW, bW).multiply(osie(_m2, a, b).transpose()); const Q = _hq.setFromRotationMatrix(_m).clone(); U.updateWorldMatrix(true, true);
  _S.setFromMatrixPosition(U.matrixWorld); _E.setFromMatrixPosition(P.matrixWorld); _W.setFromMatrixPosition(H.matrixWorld); const l1 = _S.distanceTo(_E), l2 = _E.distanceTo(_W); H.getWorldScale(_sk);
  const W = cel.clone().sub(_v.copy(pkt).multiply(_sk).applyQuaternion(Q)), D = W.clone().sub(_S), L = Math.min((l1 + l2) * 0.997, Math.max(Math.abs(l1 - l2) * 1.05, D.length())); D.normalize(); const c = Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))), n = lok.clone().addScaledVector(D, -lok.dot(D)).normalize();
  const E = _S.clone().addScaledVector(D, l1 * c).addScaledVector(n, l1 * Math.sqrt(1 - c * c)), W2 = _S.clone().addScaledVector(D, L); obrot(U, _E.sub(_S), E.clone().sub(_S), w); _E.setFromMatrixPosition(P.matrixWorld); _W.setFromMatrixPosition(H.matrixWorld); obrot(P, _W.sub(_E), W2.sub(E), w);
  // skręt: połowę bierze przedramię — sam nadgarstek wyglądał jak wykręcony
  const bq = r.bind?.get(H); P.getWorldQuaternion(_p); if (bq) { const q = _p.clone().invert().multiply(Q).multiply(bq.clone().invert()), os = H.position.clone().normalize(), t = 2 * Math.atan2(q.x * os.x + q.y * os.y + q.z * os.z, q.w), k = Math.atan2(Math.sin(t), Math.cos(t)) * 0.55 * w; P.quaternion.multiply(_r.setFromAxisAngle(os, k)); P.updateMatrixWorld(true); P.getWorldQuaternion(_p); }
  H.quaternion.slerp(_p.invert().multiply(Q), w); H.updateMatrixWorld(true);
}
/** Torba i koszyk wiszą pionowo na palcach niezależnie od skrętu dłoni, a ręka jest odrobinę odsunięta od uda (`odsun` [rad]); `punkt` — miejsce uchwytu na przedmiocie. Po mikserze. */
export function niechZwisa(p: { g: THREE.Object3D; rig?: Rig }, reka: 0 | 1, ob: THREE.Object3D, punkt = new THREE.Vector3(), odsun = 0.15): void {
  const r = p.rig, d = r?.dlonie, s = reka ? 0 : 1, h = d?.reka[s]; if (!r || !d || !h) return; const pk = punkt.clone().multiply(ob.scale), cel = pk.clone().applyQuaternion(ob.quaternion).add(ob.position), up = new THREE.Vector3(0, 1, 0), prev = r.poMikserze, kc = new THREE.Vector3(), z = new THREE.Vector3(), M = new THREE.Matrix4(), q = new THREE.Quaternion();
  r.poMikserze = (x) => { prev?.(x); if (!ob.visible) return; const U = r.kosci["upperarm_" + (reka ? "l" : "r")]; if (U?.parent && odsun && !d.na) { p.g.getWorldQuaternion(q); kc.set(0, 0, 1).applyQuaternion(q); U.parent.getWorldQuaternion(_p); U.getWorldQuaternion(_w); U.quaternion.copy(_p.invert().multiply(_r.setFromAxisAngle(kc, reka ? odsun : -odsun)).multiply(_w)); U.updateMatrixWorld(true); }
    h.getWorldQuaternion(q); kc.copy(d.r[s].kc).applyQuaternion(q); kc.y = 0; if (kc.lengthSq() < 1e-4) return; kc.normalize(); M.makeBasis(kc, up, z.crossVectors(kc, up)); ob.quaternion.setFromRotationMatrix(M).premultiply(q.invert()); ob.position.copy(cel).sub(kc.copy(pk).applyQuaternion(ob.quaternion)); ob.updateMatrixWorld(true); };
}
/** Notatnik albo tablet na udach siedzącego: leży wzdłuż ud, idzie za nogami. Po mikserze. */
export function naKolanach(p: { g: THREE.Object3D; rig?: Rig }, ob: THREE.Object3D): void {
  const r = p.rig, k = r?.kosci; if (!r || !k?.thigh_l || !k.thigh_r || !k.calf_l || !k.calf_r) return; p.g.add(ob); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4(), prev = r.poMikserze, sr = (o: THREE.Vector3, x: THREE.Object3D, y: THREE.Object3D) => p.g.worldToLocal(o.setFromMatrixPosition(x.matrixWorld)).add(p.g.worldToLocal(c.setFromMatrixPosition(y.matrixWorld))).multiplyScalar(0.5);
  r.poMikserze = (x) => { prev?.(x); sr(a, k.thigh_l!, k.thigh_r!); sr(b, k.calf_l!, k.calf_r!); const os = b.clone().sub(a).normalize(); ob.visible = os.z > 0.6; if (!ob.visible) return; const bok = new THREE.Vector3(1, 0, 0), n = new THREE.Vector3().crossVectors(os, bok).normalize(); M.makeBasis(bok, n, os); ob.quaternion.setFromRotationMatrix(M); ob.position.copy(a).lerp(b, 0.6).addScaledVector(n, 0.092 + (r.receLawkiWyzej ?? 0)); ob.updateMatrixWorld(true); };
}
/** Piłka trzymana oburącz przed brzuchem (podający piłki): jedzie z tułowiem, dłonie leżą na jej bokach. Dotąd środek piłki leżał w dłoni. */
export function pilkaWRekach(p: { g: THREE.Object3D; rig?: Rig }, ob: THREE.Object3D, R = 0.11): boolean {
  const r = p.rig, t = r?.korzen.getObjectByName("spine_02"); if (!r?.dlonie || !t) return false; const sk = p.g.scale.x || 1; ob.position.set(0, 1.02, 0.145 + R / sk); ob.scale.setScalar(1 / sk); p.g.add(ob); p.g.updateMatrixWorld(true); t.attach(ob); // piłka ma prawdziwy rozmiar także u dziecka
  r.trzyma = { ob, r: new THREE.Vector3(-R - 0.004, -0.02, -0.005), l: new THREE.Vector3(R + 0.004, -0.02, -0.005), lokR: new THREE.Vector3(-1, -0.7, -0.45), lokL: new THREE.Vector3(1, -0.7, -0.45) }; zacisnijNa(r, 0, "pilka", ob); zacisnijNa(r, 1, "pilka", ob); return true;
}
/** Przedmiot wkładany w dłoń dawnym sposobem (zawodnik3d.wDloni): telefon i płaskie rzeczy dostają właściwe miejsce, piłka obie ręce, a na reszcie palce się po prostu zaciskają. true — przedmiot już wisi gdzie trzeba. */
export function samChwyt(p: { g: THREE.Object3D; rig?: Rig }, reka: 0 | 1, ob: THREE.Object3D): boolean {
  const g = (ob as THREE.Mesh).geometry as (THREE.BufferGeometry & { parameters?: { width?: number; height?: number; depth?: number; radius?: number } }) | undefined, q = g?.parameters, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  if (g?.type === "SphereGeometry" && (q?.radius ?? 0) > 0.08) return pilkaWRekach(p, ob, q!.radius);
  if (g?.type === "BoxGeometry" && q?.width && q.height && q.depth && q.depth < 0.02) return q.height < 0.2 ? wezDoReki(p, reka, ob, "telefon", { gr: q.depth, gora: V(0, 1, 0), grubosc: V(0, 0, 1) }) : wezDoReki(p, reka, ob, "plytka", { wys: q.width, gr: q.depth, gora: V(1, 0, 0), grubosc: V(0, 0, 1), skos: 0.08 });
  if (!(g?.type === "PlaneGeometry")) zacisnijNa(p.rig, reka, "kij", ob); return false;
}
