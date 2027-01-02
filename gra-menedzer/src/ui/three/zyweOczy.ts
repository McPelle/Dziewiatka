// JL1 (jeden poziom ludzi): żywe oczy widza z bliska — ten sam mechanizm co u zawodnika (twarzMeczu/emocjeMeczu: krokMrugania, krokWzroku; twarzMeczu/galkiOczne: obrót gałek w shaderze).
// Widz nie ma szkieletu: pozy są zapisane w morfach, więc ruch oka liczony jest w układzie jego głowy w bieżącej pozie. Pozycja w pozie = v + D(v); obrót gałki B w spoczynku daje
// B' = I + A·(B − I), gdzie A — przekształcenie głowy tej pozy (z części „Oczy”, sztywnej z głową). Powieka i rzęsy: przesunięcie mrugnięcia z morfów modelu w atrybucie aMrug (4 bajty na punkt).
import * as THREE from "three";
import { POWIEKI } from "./twarzMeczu/ksztaltTwarzy4k";
import { krokMrugania, krokWzroku, nowyMruganie, nowyWzrok, ZAKRES_OKA, type Mruganie, type Wzrok } from "./twarzMeczu/emocjeMeczu";

/** największe przesunięcie powieki zapisane w aMrug [m] */ const MRUG_M = 0.014;
/** pełne domknięcie powieki modelu 4K (twarzZywa: zamknięcie × 0,55 morfa e_mrug) */ const DOMKNIETE = 0.55;
type Czesc = { m: THREE.Mesh; uz: Int32Array; geo: THREE.BufferGeometry };
export interface Oczy { /** obrót lewej i prawej gałki (uGalkaBL, uGalkaBP) */ L: { value: THREE.Matrix4 }; P: { value: THREE.Matrix4 }; mrug: { value: number }; glowa: { value: THREE.Matrix3 };
  /** środki gałek w spoczynku */ c: [THREE.Vector3, THREE.Vector3]; /** przekształcenia głowy kolejnych póz (różnice względem spoczynku) */ pozy: THREE.Matrix4[]; m: Mruganie; w: Wzrok; /** mrugnięcia na minutę tej osoby */ tempo: number; kto: number; /** dodatkowy skręt głowy za wzrokiem [rad] */ bok: number; ziarno: number; czas: number }

/** Przesunięcie powiek i rzęs przy zamkniętym oku → atrybut aMrug. false — część bez powiek. */
export function wpiszPowieki(z: Czesc): boolean {
  const d = z.m.morphTargetDictionary, M = z.m.geometry.morphAttributes.position as THREE.BufferAttribute[] | undefined, wg = z.m.morphTargetInfluences; if (!d || !M || !wg) return false;
  const o = new Int8Array(z.uz.length * 4); let jest = false, mx = 0;
  for (const n of ["e_mrugL", "e_mrugP", POWIEKI]) { const a = M[d[n]], w = n === POWIEKI ? -(wg[d[n]] ?? 0) /* szerzej otwarte powieki domykają się do końca */ : Math.max(0, DOMKNIETE - (wg[d[n]] ?? 0)); if (!a || !w) continue; for (let i = 0; i < z.uz.length; i++) for (let c = 0; c < 3; c++) { const v = a.getComponent(z.uz[i], c) * w; if (Math.abs(v) < 5e-5) continue; mx = Math.max(mx, Math.abs(v)); o[i * 4 + c] = Math.max(-127, Math.min(127, o[i * 4 + c] + Math.round((v / MRUG_M) * 127))); jest = true; } }
  if (jest) z.geo.setAttribute("aMrug", new THREE.BufferAttribute(o, 4, true)); return jest;
}
/** Oczy osoby z jej części „Oczy”; `pozy` — przekształcenia głowy (Zapis.sztywno). */
export function oczyOsoby(z: Czesc, pozy: THREE.Matrix4[], ziarno: number, tempo: number): Oczy {
  const P = z.geo.getAttribute("position"), b = [new THREE.Box3(), new THREE.Box3()], v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); b[v.x > 0 ? 0 : 1].expandByPoint(v); }
  const c = b.map((q) => { const s = q.getCenter(new THREE.Vector3()); s.z = q.max.z - (q.max.x - q.min.x) / 2; return s; }) as [THREE.Vector3, THREE.Vector3]; // siatka to przednia część kuli: środek z promienia, jak w galkiOczne
  return { L: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, mrug: { value: 0 }, glowa: { value: new THREE.Matrix3() }, c, pozy, m: nowyMruganie(ziarno), w: nowyWzrok(ziarno), tempo, kto: -1, bok: 0, ziarno, czas: 0 };
}
export const GLSL_MRUG_DEKL = "attribute vec4 aMrug; uniform float uMrugB; uniform mat3 uGlowaB;";
export const GLSL_MRUG = `transformed += uGlowaB * aMrug.xyz * (uMrugB * ${MRUG_M.toFixed(4)});`;

const _A = new THREE.Matrix4(), _L = new THREE.Matrix3(), _Li = new THREE.Matrix3(), _R = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _s = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _Mi = new THREE.Matrix4(), _q = new THREE.Quaternion(), _j = new THREE.Matrix4();
export interface ZadanieOczu { kto: number; /** wagi póz */ T: ArrayLike<number>; od: number; /** macierz osoby w świecie */ M: THREE.Matrix4; /** obrót głowy tej klatki: oś szyi i kwaternion (uRam 22, 23) */ szyja: THREE.Vector4; obrot: THREE.Vector4; /** piłka; null — patrzy przed siebie */ cel: THREE.Vector3 | null; /** zawód: wzrok w dół */ dol: number; /** krzyk, zmęczenie, złość 0…1 */ pobudzenie: number; dt: number }
/** Liczy obrót gałek i powieki osoby na tę klatkę; `o.bok` — o ile głowa ma jeszcze dogonić wzrok (ten sam próg co u zawodnika). */
export function ruchOczu(o: Oczy, z: ZadanieOczu): void {
  if (o.kto !== z.kto) { o.kto = z.kto; o.bok = 0; o.w.yaw = o.w.pitch = 0; } o.czas += z.dt;
  _A.identity(); const a = _A.elements; for (let i = 0; i < o.pozy.length; i++) { const w = z.T[z.od + i]; if (!w) continue; const e = o.pozy[i].elements; for (let k = 0; k < 16; k++) a[k] += w * e[k]; } a[3] = a[7] = a[11] = 0; a[15] = 1; _L.setFromMatrix4(_A); o.glowa.value.copy(_L);
  let cel: { yaw: number; pitch: number } | null = null, odl = 3;
  if (z.cel) { // kierunek do piłki w układzie głowy: świat → osoba → obrót głowy → poza
    _s.copy(o.c[0]).add(o.c[1]).multiplyScalar(0.5).applyMatrix4(_A); _q.set(z.obrot.x, z.obrot.y, z.obrot.z, z.obrot.w); _p.set(z.szyja.x, z.szyja.y, z.szyja.z); _s.sub(_p).applyQuaternion(_q).add(_p);
    _t.copy(z.cel).applyMatrix4(_Mi.copy(z.M).invert()).sub(_s); odl = _t.length(); _t.applyQuaternion(_q.invert()).applyMatrix3(_Li.copy(_L).invert()); const yaw = Math.atan2(_t.x, _t.z); if (Math.abs(yaw) < 1.6) cel = { yaw, pitch: Math.atan2(_t.y, Math.hypot(_t.x, _t.z)) };
    /* co kilkanaście sekund zerka obok (sąsiad, tablica), każdy w innej chwili */ const f = (o.czas + o.ziarno * 17.3) / (9 + 7 * ((o.ziarno * 5.7) % 1)), u = f - Math.floor(f); if (cel && u < 0.07) cel = { yaw: cel.yaw + (((Math.floor(f) * 0.618 + o.ziarno) % 1) < 0.5 ? -0.35 : 0.35), pitch: cel.pitch + 0.04 }; }
  const skok = krokWzroku(o.w, z.dt, cel, { wzrokDol: z.dol }), yG = cel && Math.abs(cel.yaw) > ZAKRES_OKA.yaw * 0.45 ? Math.max(-0.5, Math.min(0.5, (cel.yaw - Math.sign(cel.yaw) * ZAKRES_OKA.yaw * 0.45) * 0.7)) : 0; o.bok += (yG - o.bok * 0.3) * (1 - Math.exp(-z.dt * 3)); o.bok = Math.max(-0.6, Math.min(0.6, o.bok));
  const zamk = krokMrugania(o.m, z.dt, o.tempo, { zlosc: z.pobudzenie }, skok), dolPow = Math.min(0.46, Math.max(0, -o.w.pitch) * 0.9) / DOMKNIETE; o.mrug.value = Math.min(1, zamk + dolPow * (1 - zamk)); // powieka górna idzie za okiem patrzącym w dół
  const zb = Math.atan(0.0316 / Math.max(0.35, odl)) + 0.007; for (const s of [0, 1] as const) { const c = o.c[s], B = (s ? o.P : o.L).value; _R.makeRotationFromEuler(_e.set(-o.w.pitch, o.w.yaw + (s ? zb : -zb), 0));
    /* B − I wokół środka gałki, przekształcone głową pozy */ const r = _R.elements; _j.makeTranslation(c.x, c.y, c.z).multiply(_R).multiply(_Mi.makeTranslation(-c.x, -c.y, -c.z)); for (let k = 0; k < 12; k++) r[k] = _j.elements[k]; for (let k = 12; k < 15; k++) r[k] = _j.elements[k]; r[0] -= 1; r[5] -= 1; r[10] -= 1;
    const g = _L.elements, b = B.elements; for (let k = 0; k < 4; k++) { const x = r[k * 4], y = r[k * 4 + 1], q = r[k * 4 + 2]; b[k * 4] = g[0] * x + g[3] * y + g[6] * q; b[k * 4 + 1] = g[1] * x + g[4] * y + g[7] * q; b[k * 4 + 2] = g[2] * x + g[5] * y + g[8] * q; b[k * 4 + 3] = k === 3 ? 1 : 0; } b[0] += 1; b[5] += 1; b[10] += 1; }
}
/** Obserwuje trybunę: oczy przeskakują co 1,7–3,6 s, każdy w swoim rytmie (steward, ochrona, policja) */
export function obserwuje(p: { twarzM?: { zywa?: { wymusWzrok: (k: { yaw: number; pitch: number } | null) => void } } | null }, i: number, t = performance.now() / 1000): void { const ts = t / (1.7 + ((i * 0.618) % 1) * 1.9) + i * 0.37, kr = Math.floor(ts), f = (x: number) => x - Math.floor(x); p.twarzM?.zywa?.wymusWzrok({ yaw: (f(kr * 0.618 + i * 0.37) - 0.5) * 0.95, pitch: (f(kr * 0.377 + i * 0.71) - 0.25) * 0.34 }); }
/** Wzrok pełnej postaci spoza boiska (gość honorowy, steward): kierunek do celu w układzie jej głowy; resztę — skoki oka, mruganie, powieki — robi twarzZywa. `null` — patrzy przed siebie. */
export function wzrokPostaci(p: { twarzM?: { zywa?: { wymusWzrok: (k: { yaw: number; pitch: number } | null) => void } } | null; g: THREE.Object3D }, cel: THREE.Vector3 | null): void {
  const z = p.twarzM?.zywa; if (!z) return; if (!cel) { z.wymusWzrok(null); return; } let s = p.g.userData.skoraWzroku as THREE.SkinnedMesh | null | undefined; if (s === undefined) { s = null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!s && m.isSkinnedMesh && m.userData.czesc === "Skora" && !m.userData.lod) s = m; }); p.g.userData.skoraWzroku = s; } if (!s) return;
  const i = s.skeleton.bones.findIndex((b) => b.name === "head"); if (i < 0) return; _A.multiplyMatrices(s.skeleton.bones[i].matrixWorld, s.skeleton.boneInverses[i]).multiply(s.bindMatrix); _t.copy(cel).applyMatrix4(_Mi.copy(_A).invert()).sub(_s.set(0, 1.769, 0.09)); const yaw = Math.atan2(_t.x, _t.z); z.wymusWzrok(Math.abs(yaw) < 1.6 ? { yaw, pitch: Math.atan2(_t.y, Math.hypot(_t.x, _t.z)) } : null);
}
