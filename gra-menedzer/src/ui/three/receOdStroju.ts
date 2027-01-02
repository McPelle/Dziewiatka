// 2.2.0 UBIÓR (KB5): dłonie i przedramiona nie wchodzą w koszulkę ani spodenki w ŻADNEJ pozie (bieg, kroki boczne, skrzyżowane ręce, siedzenie, cieszynki). Klipy ruchu nagrano na innym
// ciele i bez luźnego stroju. Raz na osobę powstaje profil stroju w spoczynku (promień dookoła tułowia i każdego uda, z budową osoby); po animacji punkty przedramienia i dłoni wracają do
// układu kości tułowia albo uda, a gdy leżą pod powierzchnią stroju, nadgarstek i łokieć przesuwają się o brakującą odległość (dwa stawy: bark i łokieć). MODEL: grubość ręki, liczba powtórzeń.
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";

const KATY = 32, Y0 = 0.64, DY = 0.02, WYS = 40, OS_Z = 0.022;
/** Kości tułowia z zakresem wysokości w spoczynku (m), w którym prowadzą tkaninę. */
const TULOW: [string, number, number][] = [["pelvis", 0.8, 1.03], ["spine_01", 1.03, 1.13], ["spine_02", 1.13, 1.25], ["spine_03", 1.25, 1.6]];
interface Bryla { kosci: { k: THREE.Bone; inv: THREE.Matrix4; od: number; do: number }[]; ox: number; oz: number; dx: number; dz: number; y0: number; R: Float32Array; min: number; max: number; /** długość uda w spoczynku */ dl?: number }
interface Profil { bryly: Bryla[]; dl: Record<"l" | "r", THREE.Object3D[]> }
const profile = new WeakMap<Rig, Profil | null>();

/** Promień wokół osi (x = ox + dx·(y0 − y), z tak samo) w kratkach kąt × wysokość; puste kratki z sąsiednich. */
function promienie(P: (i: number, o: THREE.Vector3) => boolean, n: number, b: Pick<Bryla, "ox" | "oz" | "dx" | "dz" | "y0">): { R: Float32Array; min: number; max: number } {
  const R = new Float32Array(KATY * WYS), v = new THREE.Vector3(); let min = WYS, max = -1;
  for (let i = 0; i < n; i++) { if (!P(i, v)) continue; const h = Math.round((v.y - Y0) / DY); if (h < 0 || h >= WYS) continue; const x = v.x - b.ox - b.dx * (b.y0 - v.y), z = v.z - b.oz - b.dz * (b.y0 - v.y), k = Math.round(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * KATY) % KATY, r = Math.hypot(x, z); if (r > R[h * KATY + k]) R[h * KATY + k] = r; min = Math.min(min, h); max = Math.max(max, h); }
  for (let h = min; h <= max; h++) { const w = R.subarray(h * KATY, (h + 1) * KATY), kop = w.slice(); for (let k = 0; k < KATY; k++) if (!kop[k]) for (let d = 1; d < KATY / 2; d++) { const a = kop[(k + d) % KATY], c = kop[(k - d + KATY) % KATY]; if (a || c) { w[k] = a && c ? (a + c) / 2 : a || c; break; } } }
  for (let h = min; h <= max; h++) { const w = R.subarray(h * KATY, (h + 1) * KATY), kop = w.slice(); for (let k = 0; k < KATY; k++) w[k] = Math.max(kop[k], (kop[(k + KATY - 1) % KATY] + kop[k] * 2 + kop[(k + 1) % KATY]) / 4); }
  return { R, min, max };
}
function zbuduj(r: Rig): Profil | null {
  const cz: Record<string, THREE.SkinnedMesh> = {}; r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && ["Koszulka", "Spodenki"].includes(m.userData.czesc as string)) cz[m.userData.czesc as string] ??= m; if (m.isSkinnedMesh && m.userData.czesc === "Spodnie" && ((m.userData.widocznyL0 as boolean | undefined) ?? m.visible)) cz.Spodnie ??= m; if (m.isSkinnedMesh && m.name === "odziez-garnitur" && !m.userData.lod) cz.garnitur ??= m; }); if (cz.Spodnie) cz.Spodenki = cz.Spodnie; /* 2.4.0: sztab i służby mają długie spodnie — dotąd liczyły się schowane pod nimi spodenki */ const ko = cz.Koszulka, sp = cz.Spodenki; if (!ko || !sp) return null;
  const punkt = (m: THREE.SkinnedMesh) => { const g = (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? m.geometry, P = g.getAttribute("position"), M = g.morphAttributes.position, W = m.morphTargetInfluences, wz = g.morphTargetsRelative; return { n: P.count, f: (i: number, o: THREE.Vector3) => { o.fromBufferAttribute(P, i); if (M && W && wz) for (let k = 0; k < M.length; k++) if (W[k]) { o.x += M[k].getX(i) * W[k]; o.y += M[k].getY(i) * W[k]; o.z += M[k].getZ(i) * W[k]; } return o; } }; };
  const K = punkt(ko), S = punkt(sp), G = cz.garnitur ? punkt(cz.garnitur) : undefined, kosc = (m: THREE.SkinnedMesh, n: string, od: number, d: number) => { const i = m.skeleton.bones.findIndex((b) => b.name === n); return i < 0 ? null : { k: m.skeleton.bones[i], inv: m.skeleton.boneInverses[i], od, do: d }; };
  const bryly: Bryla[] = [], tk = TULOW.map(([n, a, b]) => kosc(ko, n, a, b)); if (tk.some((x) => !x)) return null;
  { const os = { ox: 0, oz: OS_Z, dx: 0, dz: 0, y0: 1 }, a = promienie((i, v) => { if (i < K.n) { K.f(i, v); return Math.abs(v.x) < 0.27 && v.y < 1.36; } if (i >= K.n + S.n) { G!.f(i - K.n - S.n, v); return Math.abs(v.x) < 0.3 && v.y > 0.8 && v.y < 1.36; } S.f(i - K.n, v); return Math.abs(v.x) < 0.27 && v.y > 0.93 && v.y < 1.12; /* koszulka wpuszczona: na biodrach wierzchem idzie pas spodenek; marynarka i płaszcz: poły */ }, K.n + S.n + (G?.n ?? 0), os); bryly.push({ ...os, ...a, kosci: tk as Bryla["kosci"] }); }
  for (const [n, zn] of [["thigh_l", 1], ["thigh_r", -1]] as const) { const u = kosc(sp, n, 0, 2), l = kosc(sp, n.replace("thigh", "calf"), 0, 2); if (!u || !l) return null; const A = new THREE.Vector3().setFromMatrixPosition(u.inv.clone().invert()), B = new THREE.Vector3().setFromMatrixPosition(l.inv.clone().invert()), d = A.y - B.y || 0.4;
    const os = { ox: A.x, oz: A.z, dx: (B.x - A.x) / d, dz: (B.z - A.z) / d, y0: A.y }, SI = cz.garnitur?.geometry.getAttribute("aSiad"), a = promienie((i, v) => { if (i < S.n) { S.f(i, v); return v.x * zn > 0.012 && v.y < 0.93; } G!.f(i - S.n, v); v.z += SI!.getX(i - S.n); return v.x * zn > 0.012 && v.y < 0.9 && v.z > os.oz; /* poła leżąca na udzie */ }, S.n + (G && SI ? G.n : 0), os); bryly.push({ ...os, ...a, dl: d, kosci: [u] }); }
  const palce = (st: "l" | "r") => { const d = r.kosci["hand_" + st], w: THREE.Object3D[] = []; d?.traverse((x) => { if (/^(index|middle|ring|pinky)_0[123]_|^thumb_0[123]_/.test(x.name)) w.push(x); }); return w; };
  return { bryly, dl: { l: palce("l"), r: palce("r") } };
}
/** 2.4.0: promień uda od przodu (w siadzie: od góry) w ułamku `f` jego długości, w układzie postaci: z budową osoby, spodniami i połą płaszcza — na tej wysokości leży dłoń siedzącego (receNaLawce). null — postać bez siatek stroju. */
export function gruboscUda(r: Rig, st: "l" | "r", f: number): number | null {
  let pr = profile.get(r); if (pr === undefined) profile.set(r, (pr = zbuduj(r))); const b = pr?.bryly[st === "l" ? 1 : 2]; if (!b?.dl) return null;
  const h = Math.round((b.y0 - f * b.dl - Y0) / DY); if (h < b.min || h > b.max) return null; let n = 0; for (let k = -2; k <= 2; k++) n = Math.max(n, b.R[h * KATY + ((KATY * 3) / 4 + k)]);
  _m[0].multiplyMatrices(b.kosci[0].k.matrixWorld, b.kosci[0].inv); return n * _p.setFromMatrixColumn(_m[0], 2).length() / Math.max(1e-6, _q.setFromMatrixColumn(r.g!.matrixWorld, 2).length()); // grubość nóg tęgiego idzie ze skali kości
}
/** 2.4.0: jak daleko do przodu od osi tułowia sięga ubrana pierś i górna część brzucha (1,14–1,3 m w spoczynku) — czy da się na niej położyć skrzyżowane ręce (pieczone.ts). null — postać bez siatek stroju. */
export function glebokoscPiersi(r: Rig): number | null { let pr = profile.get(r); if (pr === undefined) profile.set(r, (pr = zbuduj(r))); const b = pr?.bryly[0]; if (!b) return null; let n = 0; for (let h = Math.round((1.14 - Y0) / DY); h <= Math.round((1.3 - Y0) / DY); h++) if (h >= b.min && h <= b.max) for (let k = -2; k <= 2; k++) n = Math.max(n, b.R[h * KATY + ((KATY * 3) / 4 + k)]); return n || null; }
const _m: THREE.Matrix4[] = Array.from({ length: 6 }, () => new THREE.Matrix4()), _n: THREE.Matrix4[] = Array.from({ length: 6 }, () => new THREE.Matrix4()), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _s = new THREE.Vector3(), _w = new THREE.Vector3();
/** Brakujące przesunięcie punktu `p` (świat) o promieniu `gr` poza strój; dodaje do `o` największe. Zwraca głębokość (m). */
function wypchnij(pr: Profil, p: THREE.Vector3, gr: number, o: THREE.Vector3): number {
  let naj = 0, nr = 0;
  for (const b of pr.bryly) { let ws = 0, bi = -1, bw = 0; _s.set(0, 0, 0); // układ spoczynku: średnia z kości prowadzących tę wysokość
    for (let i = 0; i < b.kosci.length; i++) { const k = b.kosci[i]; _q.copy(p).applyMatrix4(_n[nr + i]); const w = b.kosci.length === 1 ? 1 : Math.max(0, 1 - Math.max(0, k.od - _q.y, _q.y - k.do) / 0.05); if (w <= 0) continue; ws += w; _s.addScaledVector(_q, w); if (w > bw) { bw = w; bi = i; } }
    if (bi >= 0) { _s.multiplyScalar(1 / ws); const fh = (_s.y - Y0) / DY; if (fh > b.min - 1 && fh < b.max + 1) { const x = _s.x - b.ox - b.dx * (b.y0 - _s.y), z = _s.z - b.oz - b.dz * (b.y0 - _s.y), rr = Math.hypot(x, z), fk = ((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * KATY, k0 = Math.floor(fk), u = fk - k0, h0 = Math.min(b.max, Math.max(b.min, Math.floor(fh))), h1 = Math.min(b.max, h0 + 1), v = Math.min(1, Math.max(0, fh - h0));
      const R = (h: number) => b.R[h * KATY + (k0 % KATY)] * (1 - u) + b.R[h * KATY + ((k0 + 1) % KATY)] * u, brzeg = Math.min(1, fh - b.min + 1, b.max + 1 - fh), g = (R(h0) * (1 - v) + R(h1) * v + gr - rr) * Math.max(0, brzeg);
      if (g > naj) { naj = g; const l = rr || 1, e = _m[nr + bi].elements, nx = (x / l) * g, nz = (z / l) * g; o.set(e[0] * nx + e[8] * nz, e[1] * nx + e[9] * nz, e[2] * nx + e[10] * nz); } } }
    nr += b.kosci.length; }
  return naj;
}
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
function obroc(k: THREE.Object3D, od: THREE.Vector3, na: THREE.Vector3): void { _qa.setFromUnitVectors(od.normalize(), na.normalize()); k.parent!.getWorldQuaternion(_qb); k.getWorldQuaternion(_qc); k.quaternion.copy(_qb.invert().multiply(_qa).multiply(_qc)); k.updateMatrixWorld(true); }
const OSX = new THREE.Vector3(1, 0, 0);
/** 2.4.0: dłonie na biodrach — palce otulają bok, ale opuszki leżą na materiale: każdy palec prostuje się tyle, ile mu brakuje (zgięcie to obrót wokół własnej osi X kości, dlonie.ts). */
function palceNaStroju(pr: Profil): void {
  for (const st of ["l", "r"] as const) for (const f of ["index", "middle", "ring", "pinky"]) { const [a, b, c] = ["01", "02", "03"].map((n) => pr.dl[st].find((x) => x.name.startsWith(`${f}_${n}_`))); if (!a || !b || !c) continue;
    for (let it = 0, suma = 0; it < 6 && suma < 0.8; it++) { _E.setFromMatrixPosition(b.matrixWorld); _H.setFromMatrixPosition(c.matrixWorld); _e.copy(_H).sub(_E).normalize(); _p.copy(_H).addScaledVector(_e, 0.022); const g = Math.max(wypchnij(pr, _p, 0.008, _w), wypchnij(pr, _q.copy(_H), 0.009, _w)); if (g < 0.001) break; _S.setFromMatrixPosition(a.matrixWorld); const k = Math.min(0.3, g / Math.max(0.035, _S.distanceTo(_H) + 0.01)); suma += k; a.quaternion.multiply(_qa.setFromAxisAngle(OSX, -k * 0.55)); b.quaternion.multiply(_qa.setFromAxisAngle(OSX, -k * 0.65)); a.updateMatrixWorld(true); } }
}
/** Po animacji i gestach: wysuwa ręce poza strój. Bliski i średni plan; z daleka (LOD 2) nie widać. false — nic nie robi i nie przelicza macierzy kości. */
export function receOdStroju(r: Rig): boolean {
  const biodra = !!r.naBiodrach && r.dlonie?.na === "biodro"; if (!r.g || (r.g.userData.lodAkt as number | undefined) === 2 || (r.naBiodrach && !biodra)) return false; let pr = profile.get(r); if (pr === undefined) profile.set(r, (pr = zbuduj(r))); if (!pr) return false;
  r.g.updateWorldMatrix(true, false); r.korzen.updateMatrixWorld(true); { let i = 0; for (const b of pr.bryly) for (const k of b.kosci) { _m[i].multiplyMatrices(k.k.matrixWorld, k.inv); _n[i].copy(_m[i]).invert(); i++; } } if (biodra) { palceNaStroju(pr); return true; }
  for (const st of ["l", "r"] as const) { const ra = r.kosci["upperarm_" + st], pd = r.kosci["lowerarm_" + st], dl = r.kosci["hand_" + st]; if (!ra?.parent || !pd?.parent || !dl) continue;
    for (let it = 0; it < 7; it++) { _S.setFromMatrixPosition(ra.matrixWorld); _E.setFromMatrixPosition(pd.matrixWorld); _H.setFromMatrixPosition(dl.matrixWorld); let naj = 0, przy = 0; _d.set(0, 0, 0); // przy: 0 — łokieć, 1 — nadgarstek i dłoń
      for (const [t, gr] of [[0.25, 0.042], [0.5, 0.038], [0.75, 0.033], [1, 0.03]]) { const g = wypchnij(pr, _p.copy(_E).lerp(_H, t), gr, _w); if (g > naj) { naj = g; przy = t; _d.copy(_w); } }
      for (const x of pr.dl[st]) { const g = wypchnij(pr, _p.setFromMatrixPosition(x.matrixWorld), /_01_/.test(x.name) ? 0.02 : 0.016, _w); if (g > naj) { naj = g; przy = 1; _d.copy(_w); } }
      if (naj < 0.0015) break; const l1 = _S.distanceTo(_E), l2 = _E.distanceTo(_H); if (l1 < 1e-3 || l2 < 1e-3) break;
      // nadgarstek w nowe miejsce, łokieć w tę samą stronę co dotąd (tym mocniej przesunięty, im bliżej niego brakuje)
      const cel = _p.copy(_H).add(_d), lok = _q.copy(_E).addScaledVector(_d, 1 - 0.6 * przy); _e.copy(cel).sub(_S); let L = _e.length(); const Lm = Math.min((l1 + l2) * 0.998, Math.max(Math.abs(l1 - l2) * 1.02, L)); _e.multiplyScalar(1 / (L || 1)); L = Lm; cel.copy(_S).addScaledVector(_e, L);
      const c = Math.min(1, Math.max(-1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); _f.copy(lok).sub(_S); _f.addScaledVector(_e, -_f.dot(_e)); if (_f.lengthSq() < 1e-8) break; _f.normalize(); const nowy = _s.copy(_S).addScaledVector(_e, l1 * c).addScaledVector(_f, l1 * Math.sqrt(1 - c * c)).clone(), celK = cel.clone();
      obroc(ra, _E.sub(_S), nowy.clone().sub(_S)); _E.setFromMatrixPosition(pd.matrixWorld); _H.setFromMatrixPosition(dl.matrixWorld); obroc(pd, _H.sub(_E), celK.sub(_E)); } }
  return true;
}
