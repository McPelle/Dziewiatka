// STYL RUCHU Z DNA: każdy biega po swojemu. Gra dobiera już z DNA wariant klipu, długość kroku i postawę; tu dochodzi to, po czym poznaje się biegnącego z daleka:
// zamach i ułożenie rąk, zgięcie łokci, skręt barków, pochylenie tułowia, trzymanie głowy, stopy na zewnątrz albo prosto, różnica między stronami.
// Tylko obraz: silnik o tym nie wie, więc wynik jest bez zmian. Działa po mikserze animacji, przed blokadą stóp i kontaktem z ziemią; w akcjach (strzał, wślizg, parada) wygasa.
// Zakresy kątów to MODEL: badania potwierdzają dużą zmienność między biegaczami i rozpoznawanie ich po samym ruchu, ale gotowych liczb dla tych kątów nie mamy.
import * as THREE from "three";
import type { Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Rig } from "../../../../src/ui/three/pilkarzModel";

export interface StylBiegu { /** zamach rąk × */ rece: number; /** ile mocniej macha prawa */ asym: number; /** łokcie: + bardziej zgięte [rad] */ lokiec: number; /** ramiona od tułowia [rad] */ odstaw: number; /** skręt barków × */ skret: number; /** pochylenie tułowia [rad] */ pochyl: number; glowaZ: number; glowaX: number; /** stopy na zewnątrz [rad] */ stopy: number; /** unoszenie kolan × */ kolana: number; /** częstość kroku × (kto drobi, ma krótszy krok) */ kadencja: number; /** jak bardzo zmęczenie zmienia sylwetkę × */ meczy: number }
/** Styl z ziarna osoby: rozkład trójkątny wokół środka — większość biega podobnie, nieliczni wyraźnie inaczej. */
export function stylBiegu(ziarno: number): StylBiegu {
  let h = (ziarno ^ 0x6d2b79f5) >>> 0; const l = () => { h = (h + 0x9e3779b9) >>> 0; let t = Math.imul(h ^ (h >>> 16), 0x21f0aaad); t = Math.imul(t ^ (t >>> 15), 0x735a2d97); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; }, t = (s: number, r: number) => s + r * (l() + l() - 1);
  return { rece: t(1, 0.45), asym: t(0, 0.18), lokiec: t(0.02, 0.34), odstaw: t(0.02, 0.15), skret: t(1, 0.6), pochyl: t(0, 0.08), glowaZ: t(0, 0.035), glowaX: t(0, 0.085), stopy: t(0.05, 0.15), kolana: t(1, 0.16), kadencja: t(1, 0.07), meczy: t(1, 0.5) };
}
interface Stan { s: StylBiegu; w: number; v: number; dt: number; akcja: boolean; /** średnie ułożenie kości (zamach liczy się od niego) */ sr: Map<THREE.Object3D, THREE.Quaternion>; /** osie ciała w układzie rodzica kości — liczone raz w biegu */ os: Map<string, THREE.Vector3> | null; /** góra głowy w jej układzie (null: nie da się ustalić) i siła pionowania */ gora?: THREE.Vector3 | null; wg?: number; /** zmęczenie 0..1, wygładzone */ z: number; /** boso po piasku */ piasek: boolean; /** mnożnik częstości kroku wpisany w tempo klipów */ kad: number }
const stany = new WeakMap<Rig, Stan>(), E1 = new THREE.Quaternion(), E2 = new THREE.Quaternion(), D3 = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Quaternion(), V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
const kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), gladko = (x: number) => { const t = kl(x, 0, 1); return t * t * (3 - 2 * t); };
const STOPY = ["foot_l", "foot_r"] as const, KOSCI = ["upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "spine_01", "head", "thigh_l", "thigh_r", "calf_l", "calf_r", ...STOPY] as const;
/** wyłącznik do porównań (narzędzia) */ export const stylRuchu = { wlaczony: true }; if (typeof window !== "undefined") (window as unknown as { __stylRuchu?: typeof stylRuchu }).__stylRuchu = stylRuchu;

/** Zamach kości × `k`: odchylenie od średniego ułożenia rośnie albo maleje. */
function zamach(k: THREE.Object3D | undefined, st: Stan, ile: number) {
  if (!k) return; let m = st.sr.get(k); if (!m) { st.sr.set(k, k.quaternion.clone()); return; } m.slerp(k.quaternion, 1 - Math.exp(-st.dt / 0.6)); if (Math.abs(ile - 1) < 0.01) return;
  D.copy(m).invert().multiply(k.quaternion); if (D.w < 0) D.set(-D.x, -D.y, -D.z, -D.w); const a = 2 * Math.acos(Math.min(1, D.w)); if (a < 1e-3 || a > 1.6) return; V.set(D.x, D.y, D.z).normalize(); k.quaternion.copy(m).multiply(Q.setFromAxisAngle(V, a * ile));
}
/** Obrót kości o stały kąt wokół osi podanej w układzie jej rodzica. */
const dodaj = (k: THREE.Object3D | undefined, os: THREE.Vector3 | undefined, kat: number) => { if (k && os && Math.abs(kat) > 1e-4) k.quaternion.premultiply(Q.setFromAxisAngle(os, kat)); };
function osie(r: Rig, g: THREE.Object3D): Map<string, THREE.Vector3> | null {
  const k = r.kosci as Record<string, THREE.Object3D | undefined>, kk = k as Record<string, THREE.Object3D>, m = new Map<string, THREE.Vector3>(), a = g.rotation.y, przod = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), prawo = new THREE.Vector3(-Math.cos(a), 0, Math.sin(a)), gora = new THREE.Vector3(0, 1, 0), lok = (b: THREE.Object3D, v: THREE.Vector3) => { b.parent!.getWorldQuaternion(Q); return v.clone().applyQuaternion(Q.invert()).normalize(); };
  g.updateMatrixWorld(true); for (const n of KOSCI) if (!k[n]?.parent) return null;
  for (const s of ["l", "r"] as const) { kk[`upperarm_${s}`].getWorldPosition(A); kk[`lowerarm_${s}`].getWorldPosition(B); const d = k[`hand_${s}`]; if (!d) return null; d.getWorldPosition(C); const o = B.clone().sub(A).normalize().cross(C.clone().sub(B).normalize()); if (o.length() < 0.35) return null; /* ręka prosta: oś łokcia niepewna, spróbuj za chwilę */ m.set(`lok_${s}`, lok(kk[`lowerarm_${s}`], o)); m.set(`bark_${s}`, lok(kk[`upperarm_${s}`], przod)); m.set(`stopa_${s}`, lok(kk[`foot_${s}`], gora)); }
  for (const b of ["l", "r"] as const) { m.set(`udo_${b}`, lok(kk[`thigh_${b}`], prawo)); m.set(`lydka_${b}`, lok(kk[`calf_${b}`], prawo)); } // zgięcie biodra i kolana wokół osi poprzecznej ciała
  m.set("tulow", lok(kk.spine_01, prawo)); m.set("glowaX", lok(kk.head, prawo)); m.set("glowaZ", lok(kk.head, przod)); return m;
}
/** Co klatkę przed animacją: `v` — prędkość [m/s], `akcja` — trwa zagranie albo scenka. */
export function ustawStyl(p: Postac, v: number, dt: number, akcja: boolean, zmecz = 0): void {
  const r = p.rig; if (!r) return; let st = stany.get(r);
  if (!st) { const z = Math.floor(((r.styl as { faza?: number } | undefined)?.faza ?? Math.random() * 6) * 1e8); st = { s: stylBiegu(z), w: 0, v: 0, dt: 0.016, akcja: false, sr: new Map(), os: null, z: 0, piasek: false, kad: 1 }; stany.set(r, st); const prev = r.poMikserze, s = st; r.poMikserze = (q) => { prev?.(q); nalozStyl(q, p.g, s); }; }
  st.v = v; st.dt = kl(dt, 0.001, 0.1); st.akcja = akcja; st.z += (kl(zmecz, 0, 1) - st.z) * (1 - Math.exp(-st.dt / 2)); st.piasek = r.but === null; // boso — tylko plaża
  const kad = stylRuchu.wlaczony ? st.s.kadencja * (st.piasek ? 1.1 : 1) : 1; if (st.kad !== kad) { r.tempo = (r.tempo / st.kad) * kad; st.kad = kad; }
}
function nalozStyl(r: Rig, g: THREE.Object3D, st: Stan) { ruchStylu(r, g, st); pionGlowy(r, st); }
/** GŁOWA W PIONIE: w biegu i w skręcie tułów się pochyla, a linia oczu zostaje prawie pozioma (stabilizacja głowy). Dotąd głowa kładła się na bok razem z tułowiem, a jeszcze mocniej przy patrzeniu w bok na piłkę.
 *  Obrót tylko wokół kierunku „twarzy”; leżący, wślizg i główkowanie prowadzi klip. */
function pionGlowy(r: Rig, st: Stan) {
  const h = r.kosci.head, sz = r.kosci.neck_01, md = r.kosci.pelvis, tw = r.przodGlowy; if (!h?.parent || !sz || !md || !tw || r.korzen.scale.x < 0) return;
  if (st.gora === undefined) { let o: THREE.Object3D | null = h; Q.identity(); for (; o && o !== r.g; o = o.parent) Q.premultiply((r.bind as Map<THREE.Object3D, THREE.Quaternion> | undefined)?.get(o) ?? o.quaternion); Q.invert(); A.set(0, 0, 1).applyQuaternion(Q); st.gora = o && A.dot(tw) > 0.9 ? new THREE.Vector3(0, 1, 0).applyQuaternion(Q) : null; } if (!st.gora) return;
  h.updateWorldMatrix(true, false); h.getWorldQuaternion(Q); const F = A.copy(tw).applyQuaternion(Q).normalize(), G = B.copy(st.gora).applyQuaternion(Q).normalize(); C.set(0, 1, 0).addScaledVector(F, -F.y); if (C.lengthSq() < 0.12) return; C.normalize(); // patrzy prawie pionowo — pion głowy nieokreślony
  const kat = Math.atan2(V.crossVectors(G, C).dot(F), kl(G.dot(C), -1, 1)); sz.getWorldPosition(V); md.getWorldPosition(D3); const stoi = gladko(((V.y - D3.y) / Math.max(0.01, V.distanceTo(D3)) - 0.6) / 0.25), cel = stoi * (1 - gladko((Math.abs(kat) - 0.7) / 0.4)) * (st.akcja ? 0.35 : 0.85); st.wg = (st.wg ?? cel) + (cel - (st.wg ?? cel)) * (1 - Math.exp(-st.dt / 0.12)); if (st.wg < 0.02) return;
  D.setFromAxisAngle(F, (kat + st.s.glowaZ) * st.wg); h.parent.getWorldQuaternion(E1); h.quaternion.premultiply(E2.copy(E1).invert().multiply(D).multiply(E1));
}
/** TRUCHT, BIEG, SPRINT, ZMĘCZENIE, PIASEK. Zgięcie biodra w wymachu rośnie z prędkością: ok. 40° w truchcie, 60° w biegu, 80° w sprincie (Mann i Hagy 1980) — klipy to mają, więc tu dochodzą różnice między ludźmi:
 *  w truchcie widać nawyki (stopy na boki, luźne ręce), w sprincie technika się wyrównuje, a tułów pochyla. Zmęczony pochyla się, opuszcza głowę i ręce, niżej unosi kolana i skraca krok
 *  (po 90 minutach krótszy krok w sprincie: próba SAFT90; większe pochylenie u słabiej wytrenowanych). Na suchym piasku krok krótszy i częstszy, biodro i kolano mocniej zgięte (Pinnington i in. 2001, 2005). Wielkości kątów: MODEL. */
function ruchStylu(r: Rig, g: THREE.Object3D, st: Stan) {
  const cel = stylRuchu.wlaczony && !st.akcja ? gladko((st.v - 0.6) / 1.8) : 0; st.w += (cel - st.w) * (1 - Math.exp(-st.dt / (cel < st.w ? 0.07 : 0.25))); const w = st.w, s = st.s, k = r.kosci, sp = gladko((st.v - 5.2) / 2.2), n = 1 - 0.4 * sp, z = kl(st.z * s.meczy, 0, 1.2), noga = (s.kolana * (1 + 0.05 * sp) * (1 - 0.13 * z) - 1) * w, krok = 1 / st.kad;
  zamach(k.upperarm_l, st, 1 + (s.rece * (1 - s.asym) * (1 - 0.18 * z) - 1) * w); zamach(k.upperarm_r, st, 1 + (s.rece * (1 + s.asym) * (1 - 0.18 * z) - 1) * w); zamach(k.spine_03, st, 1 + (s.skret - 1) * w); zamach(k.thigh_l, st, 1 + ((1 + noga) * krok - 1) * w); zamach(k.thigh_r, st, 1 + ((1 + noga) * krok - 1) * w); if (w < 0.02) return;
  if (!st.os && !(st.os = osie(r, g))) return; const O = st.os;
  dodaj(k.lowerarm_l, O.get("lok_l"), (s.lokiec * n - 0.16 * z) * w); dodaj(k.lowerarm_r, O.get("lok_r"), (s.lokiec * (1 + s.asym) * n - 0.16 * z) * w); dodaj(k.upperarm_l, O.get("bark_l"), s.odstaw * n * w); dodaj(k.upperarm_r, O.get("bark_r"), -s.odstaw * n * w);
  const po = s.pochyl * n + 0.045 * sp + 0.075 * z; dodaj(k.spine_01, O.get("tulow"), -po * w); dodaj(k.head, O.get("glowaX"), (po * 0.8 - 0.09 * z - s.glowaX * n) * w); dodaj(k.foot_l, O.get("stopa_l"), (s.stopy * n + 0.03 * z) * w); dodaj(k.foot_r, O.get("stopa_r"), -(s.stopy * n + 0.03 * z) * w);
  // kolano wyżej w wymachu: na piasku każdy, poza nim ten, kto tak biega; noga podporowa bez zmian (stopa zostaje na ziemi)
  const wyzej = (st.piasek ? 0.2 : 0) + Math.max(0, s.kolana - 1) * 0.5; if (wyzej > 0.02) for (const b of ["l", "r"] as const) { const st0 = k[`foot_${b}`], dr = k[`foot_${b === "l" ? "r" : "l"}`]; if (!st0 || !dr) continue; const u = gladko(((st0.matrixWorld.elements[13] - dr.matrixWorld.elements[13]) / (g.scale.y || 1) - 0.05) / 0.22) * w * wyzej; if (u > 0.005) { dodaj(k[`thigh_${b}`], O.get(`udo_${b}`), u); dodaj(k[`calf_${b}`], O.get(`lydka_${b}`), -u * 1.35); } }
}

