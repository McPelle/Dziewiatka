// Prawdziwy uścisk dłoni: rozwidlenie kciuka wchodzi w rozwidlenie kciuka, dłonie leżą wnętrzem do siebie, cztery palce obejmują krawędź dłoni drugiej osoby,
// a kciuk zamyka się na jej grzbiecie. Nie ma tu domysłów w czasie gry: zgięcia palców policzono raz na siatce naszej dłoni (styk z powierzchnią drugiej dłoni,
// wgniecenie skóry do 1,2 mm) i zapisano w usciskDane.ts jako obroty kości — osobno dla gołych dłoni i dla rękawic. Obie osoby dostają ten sam środek i kierunek,
// więc dłonie trafiają w siebie co do milimetra także przy różnym wzroście. Fakty: dłoń pionowo, kciuk do góry, 2–3 krótkie ruchy z łokcia, 2–4 s razem.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import { celuj } from "./kosci";
import { poOstatniejScenie, przyZapomnieniu } from "./koniecSceny";
import { USCISK } from "./usciskDane";

/** Uścisk na tę klatkę, w układzie sceny. Obie osoby mają ten sam `c`; `e` każdej z nich pokazuje drugą. */
export interface DaneUscisku {
  /** punkt, w którym spotykają się rozwidlenia kciuków [m] */ c: readonly [number, number, number];
  /** poziomy kierunek do drugiej osoby (x, z) */ e: readonly [number, number];
  /** ręka: 0 — poza z klipu, 1 — wyciągnięta do uścisku */ u: number;
  /** ostatnie centymetry: 0 — dłoń obok dłoni, 1 — styk */ styk: number;
  /** palce: 0 — otwarta dłoń, 1 — zamknięte na dłoni drugiej osoby */ palce: number;
  /** zwykły albo „na kciuk” (dłonie w górę) */ styl: "zwykly" | "kciuk";
  /** kod pary: z niego wiadomo, czyje rękawice się dodają */ para: string;
  /** ile razy większą dłoń ma druga osoba */ wiel: number;
}

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion(), GORA = new THREE.Vector3(0, 1, 0);
const S = V(), L = V(), A = V(), T = V(), D = V(), W = V(), N = V(), E = V(), P = V(), K = V(), X = V(), sk = V(), q1 = Qn(), q2 = Qn(), q3 = Qn(), qC = Qn(), qR = Qn(), M = new THREE.Matrix4();
const gladko = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** baza dłoni prawej: w stronę kciuka, wzdłuż palców, na zewnątrz wnętrza dłoni */ const DLON = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...USCISK.w), new THREE.Vector3(...USCISK.d), new THREE.Vector3(...USCISK.n))).invert();
const ROZW = new THREE.Vector3(...USCISK.rozwidlenie), OTWARTA = USCISK.otwarta.map((q) => new THREE.Quaternion(...q));
interface Ulozenie { grub: number; s: number; g: number; q: THREE.Quaternion[] }
const STYLE = Object.fromEntries((["zwykly", "kciuk"] as const).map((k) => [k, { tau: USCISK[k].tau, u: USCISK[k].ulozenia.map((x): Ulozenie => ({ grub: x.grub, s: x.s, g: x.g, q: x.q.map((v) => new THREE.Quaternion(...v)) })) }])) as Record<DaneUscisku["styl"], { tau: number; u: Ulozenie[] }>;

/** ręka obraca się w osi ciała: przedramię idzie od barku do środka, więc dłonie leżą ukosem, a nadgarstek zostaje prosty [rad] */ const UKOS = 0.36;
interface Stan { d: DaneUscisku | null; rek: number }
const stany = new WeakMap<Rig, Stan>();
/** Grubość rękawicy na dłoni osoby: bramkarska 4,7 mm, zimowa 1,3 mm (jak w rekawice3d.ts). */
const grub = new WeakMap<Rig, number>(), PARY = new Map<string, Map<Rig, number>>(); /* kto zszedł z boiska albo skończył mecz, nie zostaje tu z całym modelem */ poOstatniejScenie(() => PARY.clear()); przyZapomnieniu((p) => { const r = (p as Postac).rig; if (r) for (const [k, P2] of PARY) if (P2.delete(r) && !P2.size) PARY.delete(k); });
function rekawica(p: Postac, r: Rig): number { let g = grub.get(r); if (g === undefined) { g = 0; p.g.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined, D = m?.userData?.rekawiceDane as { bramkarskie?: boolean } | undefined; if (D) g = Math.max(g!, D.bramkarskie ? 0.0047 : 0.0013); }); grub.set(r, g); } return g; }
/** Co klatkę, przed policzeniem pozy. `null` — ręka należy znowu do klipu. */
export function uscisk(p: Postac, d: DaneUscisku | null | undefined): void {
  const r = p.rig; if (!r) return; let s = stany.get(r); if (!s) { if (!d) return; stany.set(r, (s = { d: null, rek: 0 })); const st = s, prev = r.poMikserze; r.poMikserze = (q) => { prev?.(q); uloz(q, st.d, st.rek); }; }
  s.d = d ?? null; if (!d) return; let P2 = PARY.get(d.para); if (!P2) { if (PARY.size > 60) PARY.clear(); PARY.set(d.para, (P2 = new Map())); } if (!P2.has(r)) { if (P2.size > 1) P2.clear(); P2.set(r, rekawica(p, r)); } s.rek = 0; for (const g of P2.values()) s.rek += g; if (d.u > 0) r.priorytet = true;
}

/** zapas: grubość między policzonymi ułożeniami → waga (do 3 mm poza tabelę: mniejsza dłoń drugiej osoby) */
function miedzy(U: Ulozenie[], g: number): [number, number, number] { let i = 0; while (i < U.length - 2 && g > U[i + 1].grub) i++; const a = U[i], b = U[i + 1]; return [i, i + 1, Math.min(1.15, Math.max(-0.6, (g - a.grub) / (b.grub - a.grub)))]; }

const obrocSwiat = (k: THREE.Object3D | undefined, os: THREE.Vector3, kat: number) => { if (!k?.parent || !kat) return; k.parent.getWorldQuaternion(q1); k.getWorldQuaternion(q2); k.quaternion.copy(q1.invert().multiply(q3.setFromAxisAngle(os, kat)).multiply(q2)); k.updateMatrixWorld(true); };

function uloz(r: Rig, o: DaneUscisku | null, rek: number): void {
  const k = r.kosci, ra = k.upperarm_r, pr = k.lowerarm_r, dl = k.hand_r, pal = r.dlonie; if (!o || o.u <= 0.001 || !r.g || !ra || !pr || !dl?.parent || !pal) return;
  const w = gladko(o.u), u = gladko(o.styk), z = STYLE[o.styl === "kciuk" && rek > 0.0058 ? "zwykly" : o.styl] /* dwie rękawice bramkarskie są za grube na uścisk na kciuk */; r.g.updateMatrixWorld(true);
  // układ uścisku: E — do drugiej osoby (z ukosem), N — wnętrze dłoni (w lewo od siebie), D — wzdłuż palców, W — kciuk
  E.set(o.e[0], 0, o.e[1]).normalize(); L.crossVectors(GORA, E); E.multiplyScalar(Math.cos(UKOS)).addScaledVector(L, Math.sin(UKOS)); N.crossVectors(GORA, E); const c = Math.cos(z.tau), s = Math.sin(z.tau);
  D.copy(E).multiplyScalar(c).addScaledVector(GORA, -s); W.copy(GORA).multiplyScalar(c).addScaledVector(E, s); qC.setFromRotationMatrix(M.makeBasis(W, D, N)).multiply(DLON);
  dl.getWorldScale(sk); const m = (sk.x + sk.y + sk.z) / 3, [i0, i1, wg] = miedzy(z.u, rek + (o.wiel - 1) * 0.03), U0 = z.u[i0], U1 = z.u[i1], mie = (a: number, b: number) => a + (b - a) * wg;
  // nadgarstek: rozwidlenie kciuka w punkcie spotkania; przed stykiem dłoń idzie z tyłu i trochę z boku, żeby palce minęły dłoń drugiej osoby
  T.set(o.c[0], o.c[1], o.c[2]).sub(X.copy(ROZW).multiply(sk).applyQuaternion(qC)).addScaledVector(N, -(mie(U0.s, U1.s) + 0.024 * (1 - u)) * m).addScaledVector(D, mie(U0.g, U1.g) * m).addScaledVector(E, -0.075 * (1 - u));
  // tułów: prawy bark do przodu i lekki skłon; gdy ręka nie sięga — trochę głębszy
  ra.getWorldPosition(S); pr.getWorldPosition(K); dl.getWorldPosition(A); const l1 = K.distanceTo(S), l2 = A.distanceTo(K), brak = Math.max(0, T.distanceTo(S) - (l1 + l2) * 0.955), obr = (0.1 + Math.min(0.16, brak * 1.4)) * w, sklon = (0.085 + Math.min(0.2, brak * 1.5)) * w; X.crossVectors(GORA, E.set(o.e[0], 0, o.e[1]).normalize());
  obrocSwiat(k.spine_01, X, sklon * 0.65); obrocSwiat(k.spine_02, X, sklon * 0.35); /* zgina się w pasie, więc plecy nie są wklęsłe */ obrocSwiat(k.spine_03, GORA, obr); obrocSwiat(k.neck_01, GORA, -obr * 0.9); obrocSwiat(k.neck_01, X, -sklon * 0.8);
  // ramię: bark — łokieć — nadgarstek, łokieć w dół i trochę na zewnątrz
  ra.getWorldPosition(S); dl.getWorldPosition(A); dl.getWorldQuaternion(qR); T.lerpVectors(A, T, w); K.subVectors(T, S); let d = K.length(); if (d < 0.05) return; K.divideScalar(d); d = Math.min(d, (l1 + l2) * 0.997); T.copy(S).addScaledVector(K, d);
  P.set(0, -1, 0).addScaledVector(X, -0.34).addScaledVector(E, -0.18); P.addScaledVector(K, -P.dot(K)).normalize(); const co = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), si = Math.sqrt(1 - co * co);
  const ex = S.x + K.x * co * l1 + P.x * si * l1, ey = S.y + K.y * co * l1 + P.y * si * l1, ez = S.z + K.z * co * l1 + P.z * si * l1, tx = T.x, ty = T.y, tz = T.z; celuj(ra, pr, D.set(ex, ey, ez).sub(S).normalize()); pr.getWorldPosition(K); celuj(pr, dl, D.set(tx, ty, tz).sub(K).normalize());
  // obrót dłoni; ponad połowę skrętu bierze przedramię, inaczej skóra nadgarstka skręca się jak papierek cukierka
  qC.copy(qR.slerp(qC, w)); const bq = r.bind?.get(dl); if (bq) { pr.getWorldQuaternion(q1); q2.copy(q1).invert().multiply(qC).multiply(q3.copy(bq).invert()); X.copy(dl.position).normalize(); let kat = 2 * Math.atan2(q2.x * X.x + q2.y * X.y + q2.z * X.z, q2.w); if (kat > Math.PI) kat -= 2 * Math.PI; else if (kat < -Math.PI) kat += 2 * Math.PI; pr.quaternion.multiply(q3.setFromAxisAngle(X, Math.min(1.5, Math.max(-1.5, kat * 0.6)))); pr.updateMatrixWorld(true); }
  dl.parent.getWorldQuaternion(q1); dl.quaternion.copy(q1.invert().multiply(qC)); dl.updateMatrixWorld(true);
  // palce: z klipu do otwartej dłoni, potem zamknięcie na dłoni drugiej osoby
  const zam = gladko(o.palce); for (let i = 0; i < 15; i++) { const b = pal.k[15 + i]; q1.slerpQuaternions(U0.q[i], U1.q[i], wg); q2.slerpQuaternions(OTWARTA[i], q1, zam); b.quaternion.slerp(q2, w); }
}
