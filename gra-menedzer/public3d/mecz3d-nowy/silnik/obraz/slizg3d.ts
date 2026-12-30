// WŚLIZG w obrazie: czysty, spóźniony i blok. Klip gry prowadzi zejście do ziemi i wstanie przez kolano; sam ślizg to poza policzona tutaj:
// biodro i udo na podłożu, noga atakująca wyciągnięta do piłki, druga podgięta i leży na boku, tułów odchylony, dłoń podparta za biodrem,
// druga ręka w bok dla równowagi, głowa patrzy na piłkę. Blok: niżej, bardziej na boku, obie nogi w torze piłki (górna uniesiona), wolna ręka za biodrem
// (dalej od piłki — zagranie ręką). Spóźniony: noga wyżej, tułów dalej do tyłu. Wysokość ciała nad podłożem poprawia kontaktCiala.
import * as THREE from "three";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { KLIP_SLIZGU } from "./czasSlizgu";
import { celuj, dwieKosci, obroc, obrotCiala } from "./kosci";

type P3 = readonly [przod: number, bok: number, wys: number];
interface Poza { /** miednica: odchylenie do tyłu i obrót na bok [rad] */ mo: number; mb: number; /** klatka: odchylenie, obrót, pochylenie w stronę podparcia */ ko: number; kb: number; kp: number; /** kostka nogi atakującej, podgiętej [m od miednicy; bok + = strona podparcia; wysokość od podłoża] */ noga: P3; druga: P3; kolano: P3; /** dłoń podparta i wolna */ podpora: P3; lokiec: P3; wolna: P3; stopa: P3 }
const POZY: Record<string, Poza> = {
  slizg: { mo: 1.1, mb: 0.85, ko: 0.74, kb: 0.4, kp: 0.22, noga: [0.84, -0.06, 0.13], druga: [0.26, -0.12, 0.07], kolano: [0.5, 0.86, -0.1], podpora: [-0.34, 0.36, 0.04], lokiec: [-0.8, 0.5, 0.4], wolna: [0.12, -0.5, 0.72], stopa: [0.38, -0.25, 0.86] },
  slizgPozny: { mo: 1.2, mb: 0.6, ko: 0.9, kb: 0.32, kp: 0.2, noga: [0.82, -0.08, 0.25], druga: [0.5, -0.02, 0.08], kolano: [0.4, 0.9, 0], podpora: [-0.4, 0.34, 0.04], lokiec: [-0.8, 0.5, 0.4], wolna: [0.02, -0.52, 0.86], stopa: [0.3, -0.1, 0.94] },
  slizgBlok: { mo: 1.28, mb: 1.12, ko: 1.02, kb: 0.86, kp: 0.26, noga: [0.82, -0.04, 0.36], druga: [0.8, 0.1, 0.07], kolano: [0.3, 1, 0.1], podpora: [-0.5, 0.34, 0.04], lokiec: [-0.4, 0.2, -1], wolna: [-0.22, -0.2, 0.36], stopa: [0.3, -0.5, 0.8] },
};
export const czySlizg = (poza: string) => poza in POZY;
interface Stan { poza: string; byla: string; mix: number; s: 1 | -1; w: number; t: number }
const stany = new WeakMap<Rig, Stan>(), gl = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Co klatkę: jaka poza i która chwila klipu; null — nie ślizga się. `noga` — wyciągnięta do piłki (prawa: ciało na lewym biodrze). */
export function ustawSlizg(r: Rig | null | undefined, poza: string | null, noga?: "l" | "r", tk = 0) {
  if (!r) return; let q = stany.get(r); if (!poza) { if (q) q.w = 0; return; } if (!q) stany.set(r, (q = { poza, byla: poza, mix: 1, s: 1, w: 0, t: 0 }));
  if (q.poza !== poza) { q.byla = q.w > 0.1 ? q.poza : poza; q.poza = poza; q.mix = q.w > 0.1 ? 0 : 1; } q.s = noga === "l" ? -1 : 1; q.w = gl(0.08, KLIP_SLIZGU.lezy, tk) * (1 - gl(KLIP_SLIZGU.wstaje, 0.98, tk));
}
const F = new THREE.Vector3(), L = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), g2 = new THREE.Vector3(), l2 = new THREE.Vector3(), f2 = new THREE.Vector3(), cel = new THREE.Vector3(), bieg = new THREE.Vector3(), mied = new THREE.Vector3(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), JED = new THREE.Quaternion();
const KONCE = ["foot_l", "foot_r", "hand_l", "hand_r"], skad = KONCE.map(() => new THREE.Vector3());
const mies = (x: P3, y: P3, m: number): P3 => [x[0] + (y[0] - x[0]) * m, x[1] + (y[1] - x[1]) * m, x[2] + (y[2] - x[2]) * m];
/** Po mikserze, przed poprawką wysokości: układa ciało w ślizgu. `dol` — wysokość podłoża, `sk` — skala osoby. */
export function pozaSlizgu(r: Rig, dt: number, dol: number, sk: number) {
  const q = stany.get(r); if (!q || q.w < 0.01 || !r.g) return; const k = r.kosci as Record<string, THREE.Object3D>, p = k.pelvis, w = q.w, s = q.s; if (!p || !k.thigh_l || !k.thigh_r || !k.neck_01 || !k.upperarm_l || !k.upperarm_r) return; q.mix = Math.min(1, q.mix + dt * 5);
  const B = POZY[q.byla], C = POZY[q.poza], m = q.mix * q.mix * (3 - 2 * q.mix), n = (x: number, y: number) => x + (y - x) * m, at = s > 0 ? "r" : "l", pd = s > 0 ? "l" : "r";
  const kat = r.g.rotation.y; F.set(Math.sin(kat), 0, Math.cos(kat)); L.set(Math.cos(kat), 0, -Math.sin(kat));
  const wPol = (v: P3, out: THREE.Vector3) => out.copy(mied).addScaledVector(F, v[0] * sk).addScaledVector(L, v[1] * s * sk).setY(dol + v[2] * sk), kier = (v: P3, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(F, v[0]).addScaledVector(L, v[1] * s).addScaledVector(U, v[2]).normalize();
  const osie = (od: number, bok: number, pochyl: number) => { g2.set(0, 0, 0).addScaledVector(U, Math.cos(od)).addScaledVector(F, -Math.sin(od)).addScaledVector(L, s * pochyl).normalize(); f2.crossVectors(L, g2).normalize(); l2.copy(L).multiplyScalar(Math.cos(bok)).addScaledVector(f2, -Math.sin(bok) * s); };
  KONCE.forEach((x, i) => k[x]?.getWorldPosition(skad[i])); // stopy i dłonie z klipu, zanim biodra zejdą w dół — inaczej w połowie kładzenia się nogi wchodziły w murawę
  // miednica na biodrze
  k.thigh_l.getWorldPosition(a); k.thigh_r.getWorldPosition(b); c.subVectors(a, b); d.addVectors(a, b).multiplyScalar(0.5); (k.spine_03 ?? k.neck_01).getWorldPosition(cel); cel.sub(d); osie(n(B.mo, C.mo), n(B.mb, C.mb), 0); obrotCiala(Q, c, cel, l2, g2); obroc(p, Q1.copy(JED).slerp(Q, w));
  // klatka: reszta obrotu rozłożona na trzy kręgi
  const kregi = [k.spine_01, k.spine_02, k.spine_03].filter(Boolean); kregi.forEach((x, i) => { k.upperarm_l.getWorldPosition(a); k.upperarm_r.getWorldPosition(b); c.subVectors(a, b); x.getWorldPosition(d); k.neck_01.getWorldPosition(cel); cel.sub(d); osie(n(B.ko, C.ko), n(B.kb, C.kb), n(B.kp, C.kp)); obrotCiala(Q, c, cel, l2, g2); obroc(x, Q1.copy(JED).slerp(Q, w / (kregi.length - i))); });
  // głowa prosto, wzrok do przodu
  if (k.head) { k.neck_01.getWorldPosition(a); k.head.getWorldPosition(b); b.sub(a).normalize(); c.set(0, 0, 0).addScaledVector(U, 0.95).addScaledVector(F, 0.3); b.lerp(c, w * 0.85).normalize(); celuj(k.neck_01, k.head, b); }
  p.getWorldPosition(mied); { const cy = (dol + 0.165 * sk - mied.y) * w; r.korzen.position.y += cy / sk; r.korzen.updateMatrixWorld(true); p.getWorldPosition(mied); }
  // nogi: atakująca do piłki, druga podgięta na podłożu
  dwieKosci(k["thigh_" + at], k["calf_" + at], k["foot_" + at], wPol(mies(B.noga, C.noga, m), cel), kier([0.25, -0.35, 1], bieg), w, skad[at === "l" ? 0 : 1]); dwieKosci(k["thigh_" + pd], k["calf_" + pd], k["foot_" + pd], wPol(mies(B.druga, C.druga, m), cel), kier(mies(B.kolano, C.kolano, m), bieg), w, skad[pd === "l" ? 0 : 1]);
  const stopa = (kt: string, kr: THREE.Vector3) => { const f = k["foot_" + kt], pl = k["ball_" + kt]; if (!f || !pl) return; f.getWorldPosition(a); pl.getWorldPosition(b); b.sub(a).normalize().lerp(kr, w).normalize(); celuj(f, pl, b); };
  stopa(at, kier(mies(B.stopa, C.stopa, m), c)); { k["calf_" + pd].getWorldPosition(a); k["foot_" + pd].getWorldPosition(b); c.subVectors(b, a).setY((b.y - a.y) * 0.3 - 0.02).normalize(); stopa(pd, c); }
  // ręce: podparcie za biodrem i równowaga
  dwieKosci(k["upperarm_" + pd], k["lowerarm_" + pd], k["hand_" + pd], wPol(mies(B.podpora, C.podpora, m), cel), kier(mies(B.lokiec, C.lokiec, m), bieg), w); dwieKosci(k["upperarm_" + at], k["lowerarm_" + at], k["hand_" + at], wPol(mies(B.wolna, C.wolna, m), cel), kier([-0.5, -0.3, -0.8], bieg), w);
}
