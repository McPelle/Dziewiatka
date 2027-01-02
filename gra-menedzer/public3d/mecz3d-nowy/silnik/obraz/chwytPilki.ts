// Chwyt piłki oburącz: bramkarz nad głową, na klatce i w locie, piłka trzymana w rękach, wyrzut z autu. Wzorzec (materiały szkoleniowe FA i trenerów
// bramkarzy): od klatki w górę dłonie za piłką w kształcie litery W — palce w górę, kciuki blisko siebie, wewnętrzna strona do piłki; piłka na wysokości
// brzucha i niżej — dłonie pod piłką, małe palce razem, a potem przytulenie do klatki. Klip prowadzi ramiona, tutaj dłonie dostają miejsce na piłce
// i kierunek (w klipie były zwrócone na zewnątrz i trzymały powietrze), a piłka — miejsce między dłońmi.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { dwieKosci, obroc } from "./kosci";

interface Stan { /** piłka leży na tej jednej dłoni */ jedna?: "l" | "r"; dt: number; /** dłonie pod piłką */ kosz: boolean; /** piłka już tylko trzymana (chwyt skończony) */ ma: boolean; q: { l: THREE.Quaternion; r: THREE.Quaternion }; swiezo: boolean; /** 1 — piłka nad głową, 0 — przy klatce */ nad: number; w: number; cel: number; pilka: THREE.Vector3; trzyma: boolean; R: number; srodek: THREE.Vector3; jest: boolean }
const stany = new WeakMap<Rig, Stan>(), gl = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), F = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3(), n0 = new THREE.Vector3(), f0 = new THREE.Vector3(), a0 = new THREE.Vector3(), n1 = new THREE.Vector3(), f1 = new THREE.Vector3(), V = new THREE.Vector3(), T = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), JED = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
const QY = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), d1 = new THREE.Vector3(), OSY = new THREE.Vector3(0, 1, 0);
const RECE_POZY = /^(rzut|parada|chwyt|bramkarzChwyt|bramkarzWyjscie|aut)/;

/** Co klatkę, przed policzeniem pozy. `pilka` — środek piłki w scenie, `trzyma` — piłka jest już w dłoniach (wtedy to dłonie wyznaczają jej miejsce). */
export function chwytPilki(p: Postac, poza: string | undefined, pilka: THREE.Vector3, trzyma: boolean, R: number, dt: number, /** chwyt nad głową: 1 — ręce wyprostowane w górę, potem piłka schodzi do klatki */ nad = 0, /** piłka tylko w tej dłoni (wyrzut bramkarza) */ jedna?: "l" | "r") {
  const r = p.rig; if (!r) return; let s = stany.get(r); const tak = !!poza && RECE_POZY.test(poza) && poza !== "bramkarzChwytNiski"; if (!s) { if (!tak) return; stany.set(r, (s = { dt: 0.016, kosz: false, ma: false, q: { l: new THREE.Quaternion(), r: new THREE.Quaternion() }, swiezo: true, nad: 0, w: 0, cel: 0, pilka: new THREE.Vector3(), trzyma: false, R, srodek: new THREE.Vector3(), jest: false })); const prev = r.poMikserze, st = s; r.poMikserze = (q) => { prev?.(q); uloz(q, st); }; }
  if (tak && !s.cel) { s.swiezo = s.w < 0.1; s.kosz = poza !== "aut" && poza !== "chwyt" && pilka.y - p.g.position.y < 1.15 * (p.g.scale.y || 1) && !nad; } if (nad > 0 || poza === "chwyt") s.kosz = false; s.ma = poza === "chwyt";
  s.cel = tak ? 1 : 0; s.pilka.copy(pilka); s.trzyma = tak && trzyma; s.R = R; s.nad = nad; s.dt = dt; s.jedna = tak ? jedna : undefined; if (!tak) s.jest = false;
}
/** Środek piłki między dłońmi (piłka w rękach) albo null — dłonie jeszcze jej nie mają. */
export function miejscePilki(p: Postac | undefined): THREE.Vector3 | null { const s = p?.rig ? stany.get(p.rig) : undefined; return s?.jest && s.w > 0.2 ? s.srodek : null; }

/** Miejsce piłki, którą ktoś trzyma oburącz (na żywo i w powtórce), albo null. */
export function pilkaWDloniach(postacie: Iterable<Postac>, pilka: THREE.Vector3): THREE.Vector3 | null { for (const p of postacie) { const m = miejscePilki(p); if (m && p.g.visible && m.distanceTo(pilka) < 1.4) return m; } return null; }

/** Środek dłoni od nadgarstka [m]. */ const DLON = 0.085;
const baza = (M: THREE.Matrix4, f: THREE.Vector3, n: THREE.Vector3, V: THREE.Vector3) => M.makeBasis(f, n, V.crossVectors(f, n).normalize());
function uloz(r: Rig, s: Stan) {
  s.w += (s.cel - s.w) * (1 - Math.exp(-s.dt * 16)); if (s.w < 0.02 || !r.g) return; const k = r.kosci as Record<string, THREE.Object3D | undefined>, hl = k.hand_l, hr = k.hand_r, el = k.lowerarm_l, er = k.lowerarm_r; if (!hl || !hr || !el || !er) return; r.g.updateMatrixWorld(true);
  const e = r.g.matrixWorld.elements, sk = Math.hypot(e[4], e[5], e[6]) || 1, kat = r.g.rotation.y, R = s.R + 0.012; if (s.jedna) { /* jedna dłoń: piłka przy jej wnętrzu, ręką prowadzi ruch */ const n = s.jedna, h = n === "l" ? hl : hr, b = n === "l" ? 1 : -1, sr = r.korzen.getObjectByName("middle_01_" + n), wsk = r.korzen.getObjectByName("index_01_" + n), maly = r.korzen.getObjectByName("pinky_01_" + n); if (!sr || !wsk || !maly) return; h.getWorldPosition(p1); f0.subVectors(sr.getWorldPosition(p2), p1).normalize(); a0.subVectors(wsk.getWorldPosition(p3), maly.getWorldPosition(V)); a0.addScaledVector(f0, -a0.dot(f0)).normalize(); n0.crossVectors(f0, a0).multiplyScalar(b); O.copy(p1).addScaledVector(f0, DLON * 1.15 * sk).addScaledVector(n0, R); if (s.jest) s.srodek.lerp(O, 1 - Math.exp(-s.dt * 22)); else s.srodek.copy(O); s.jest = s.trzyma; s.swiezo = false; return; }
  hl.getWorldPosition(A); hr.getWorldPosition(B); C.addVectors(A, B).multiplyScalar(0.5); F.set(Math.sin(kat), 0, Math.cos(kat));
  el.getWorldPosition(p1); er.getWorldPosition(p2); W.subVectors(A, p1).normalize().add(p3.subVectors(B, p2).normalize()); if (W.lengthSq() < 0.05) W.copy(F).setY(0.5); W.normalize(); // średni kierunek przedramion
  const przod = W.dot(F), gora = W.y; // palce: nad głową i w locie w przedłużeniu przedramion; ręce wyciągnięte w przód — nadgarstki odgięte w górę; dłonie pod piłką — w dół i w przód
  if (s.kosz) { const a = Math.min(Math.atan2(gora, przod), -0.2); W.copy(F).multiplyScalar(Math.cos(a)).setY(Math.sin(a)); n1.set(0, 1, 0).addScaledVector(W, -W.y).normalize(); }
  else { if (przod > 0.42) { const a = Math.max(Math.atan2(gora, przod), 1.12); W.copy(F).multiplyScalar(Math.cos(a)).setY(Math.sin(a)); } n1.copy(F).addScaledVector(W, -F.dot(W)); if (n1.lengthSq() < 0.04) n1.set(0, 1, 0).addScaledVector(W, -W.y); n1.normalize(); }
  const fi = s.ma ? 1.15 : s.kosz ? 0.72 : 0.84, cf = Math.cos(fi), sf = Math.sin(fi); if (s.trzyma) O.copy(C).addScaledVector(W, DLON * sk).addScaledVector(n1, R * cf); else O.copy(s.pilka);
  if (s.trzyma && s.nad > 0.01 && k.head) { k.head.getWorldPosition(p1); p1.y += 0.36 * sk; p1.addScaledVector(F, 0.2 * sk); O.lerp(p1, s.nad); k.upperarm_l?.getWorldPosition(p2); k.upperarm_r?.getWorldPosition(p3); p2.add(p3).multiplyScalar(0.5); W.lerp(p3.subVectors(O, p2).normalize(), s.nad).normalize(); n1.copy(F).addScaledVector(W, -F.dot(W)).normalize(); C.copy(O).addScaledVector(W, -DLON * sk).addScaledVector(n1, -R * cf); } // nad głową: piłka trochę przed czołem, ramiona w jej stronę
  const w = s.w * (s.trzyma ? 1 : gl(1.1, 0.4, O.distanceTo(C))); if (w < 0.02) { s.jest = false; return; } const SR = a0.crossVectors(W, n1).normalize().clone(); if (SR.dot(p1.subVectors(A, B)) < 0) SR.negate();
  QY.setFromAxisAngle(OSY, kat); const gladko = s.swiezo ? 1 : 1 - Math.exp(-s.dt * 13);
  for (const n of ["l", "r"] as const) { // nadgarstek: środek dłoni na powierzchni piłki — z tyłu (z dołu) i z boku
    const b = n === "l" ? 1 : -1, h = n === "l" ? hl : hr; d1.copy(n1).multiplyScalar(cf).addScaledVector(SR, -b * sf); T.copy(O).addScaledVector(d1, -R).addScaledVector(W, -DLON * sk); p2.copy(SR).multiplyScalar(b * 0.8).addScaledVector(F, -0.15); p2.y -= 0.7; dwieKosci(k["upperarm_" + n], k["lowerarm_" + n], h, T, p2, w);
    const sr = r.korzen.getObjectByName("middle_01_" + n), wsk = r.korzen.getObjectByName("index_01_" + n), maly = r.korzen.getObjectByName("pinky_01_" + n); if (!sr || !wsk || !maly) continue;
    h.getWorldPosition(p1); sr.getWorldPosition(p2); wsk.getWorldPosition(p3); f0.subVectors(p2, p1).normalize(); maly.getWorldPosition(a0); a0.subVectors(p3, a0); a0.addScaledVector(f0, -a0.dot(f0)).normalize(); n0.crossVectors(f0, a0).multiplyScalar(b); // teraz: palce i wewnętrzna strona dłoni
    Q.setFromRotationMatrix(baza(M1, f0, n0, V)); Q1.setFromRotationMatrix(baza(M2, W, d1, V)).premultiply(Q2.copy(QY).invert()); if (s.swiezo) s.q[n].copy(Q2).multiply(Q); s.q[n].slerp(Q1, gladko); Q1.copy(QY).multiply(s.q[n]).multiply(Q.invert()); obroc(h, Q2.copy(JED).slerp(Q1, w)); // obrót dłoni względem ciała jest wygładzony — bez skoku między chwytem od dołu a trzymaniem
  }
  s.swiezo = false;
  if (s.nad > 0.05) { const lot = gl(0.04, 0.2, r.g.position.y) * s.nad, pe = k.pelvis; if (lot > 0.02 && pe) { pe.getWorldPosition(p1); T.copy(p1).addScaledVector(F, 0.2 * sk).addScaledVector(SR, -0.1 * sk); T.y -= 0.42 * sk; dwieKosci(k.thigh_r, k.calf_r, k.foot_r, T, p2.copy(F), lot); } } // w wyskoku jedno kolano w górę (osłona przed wbiegającym)
  s.srodek.copy(O); s.jest = s.trzyma;
}
