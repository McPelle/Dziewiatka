// Ludzie z upieczoną pozą. Prawdziwa postać z generatora gry (ten sam model co zawodnicy: strój, twarz, włosy, dodatki) staje w swojej pozie i raz
// zapisuje się do zwykłej siatki — bez szkieletu, bez liczenia pozy co klatkę, dwa–trzy wywołania rysowania na osobę w kadrze.
// Zastępuje „pionki” z walców (otoczenieMeczu/sylwetkiOsob) u stewardów, policji, ratowników, mediów, na ławkach i u podających piłki.
// Wpięcie: łatki do otoczenieNowejSceny/ludzie.ts w podlaczenie/laty.mjs.
import * as THREE from "three";
import { klatkaRig } from "../../../../src/ui/three/pilkarzModel";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";
import { ustawPozeZdjecia, type Postac, type PozaZdjecia } from "../../../../src/ui/three/zawodnik3d";
import { rekiFotoreportera } from "../../../../src/ui/three/otoczenieMeczu/sceneria3d";
import { postacZUbioru } from "../../../../src/ui/three/osoby3d";
import { ubiorOsoby, type WarunkiOsoby } from "../../../../src/ui/ubiorOsob";
import { dnaTla } from "../../../../src/engine/dna";
import type { SylwetkiOsob, WpisSylwetki } from "../../../../src/ui/three/otoczenieMeczu/sylwetkiOsob";
import { PILKA } from "../../../../src/ui/mecz3d/rdzen/stale";
import { tylkoNaKarcie } from "./naKarcie";
import { oddajWzorzec } from "./oddajWzorzec";
import { barwa8, nor8, uv16, wspolne, wspolnyAtrybut, zakres, type Atrybut } from "./atrybuty";
import { dlonie } from "./cialo3d";
import { postacZUbioruKroki } from "./osobyKroki";
import { oddechKroku, pora, przesuniecieOsoby, widok, wKrokach, zKrokami } from "./szybkieWczytanie";

interface Bryla { geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[] }
/** Gotowa siatka osoby: plan średni i daleki. */
export interface Upieczona { lod: [Bryla[], Bryla[]]; wys: number; /** głowa i tułów tej osoby na żywo (daleki plan) */ zy: Zycie; /** kto ją nosi; druga osoba z tymi samymi siatkami rusza się po swojemu */ wlasc?: object }

const W = new THREE.Matrix4(), S = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3();

// Lżejszy zapis (na karcie leżało 82 MB samych liczb zmiennoprzecinkowych): miejsce w pozie po 2 bajty na oś (zakres ±4 m, dokładność 0,12 mm), normalna i barwa po bajcie, reszta w połówkach.
// Wspólne dla wszystkich osób z tą samą siatką: poza spoczynkowa (shadery liczą z niej tylko strefy: twarz, szyja, pasy), trójkąty, uv i kierunek tkaniny.
const ZASIEG = 4, kl16 = (x: number) => Math.max(-32767, Math.min(32767, Math.round(x)));
const poz16 = (p: Float32Array) => { const n = p.length / 3, q = new Int16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) q[i * 4 + k] = kl16((p[i * 3 + k] / ZASIEG) * 32767); return new THREE.BufferAttribute(q, 4, true); };
const spoczynek = (k: string, a: Atrybut): Atrybut => { let q = wspolne.get(k); if (!q) wspolne.set(k, (q = a.clone() as Atrybut)); return q; };
function lzejszy(k: string, a: THREE.BufferAttribute): Atrybut {
  const T = a.array; if (!(T instanceof Float32Array)) return a; const [mi, ma] = zakres(T); if (!(mi > -1e4 && ma < 1e4)) return a;
  if (k === "color" && a.itemSize === 3 && mi >= 0 && ma <= 1.0001) return barwa8(T); if (/^uv/.test(k) && a.itemSize === 2 && mi >= 0 && ma <= 1) return uv16(T);
  if (a.itemSize % 2) return a; const q = new Uint16Array(T.length); for (let i = 0; i < q.length; i++) q[i] = THREE.DataUtils.toHalfFloat(T[i]); return new THREE.Float16BufferAttribute(q as unknown as number[], a.itemSize); // połówki: 1 mm przy 2 m
}
/** ŻYCIE UPIECZONYCH: kto jest daleko, nie ma szkieletu, ale obraca głowę za piłką, przenosi ciężar i oddycha. Każdy wierzchołek wie, jak mocno idzie za głową i za tułowiem (z wag szkieletu), a obrót robi karta. Dwa bajty na wierzchołek, wspólne dla osób z tą samą siatką. */
const GLOWA = /^(head|neck_0?[2-9])|hair|jaw|eye/i, SZYJA = /^neck_01$/, TULOW: [RegExp, number][] = [[/^spine_01$/, 0.35], [/^spine_02$/, 0.7], [/^(spine_0[3-9]|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head)/, 1]];
const wagiKosci = (n: string): [number, number] => { const tu = TULOW.find(([r]) => r.test(n))?.[1] ?? 0; return [GLOWA.test(n) ? 1 : SZYJA.test(n) ? 0.45 : 0, GLOWA.test(n) ? 1 : tu]; };
function wagiZycia(m: THREE.Mesh, n: number, klucz: string): Atrybut {
  const k = klucz + "|zycie", jest = wspolne.get(k); if (jest && (m as THREE.SkinnedMesh).isSkinnedMesh) return jest; const q = new Uint8Array(n * 4), sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null, a = new THREE.BufferAttribute(q, 4, true);
  if (sk) { const I = widok(sk.geometry.getAttribute("skinIndex")), G = widok(sk.geometry.getAttribute("skinWeight")), K = sk.skeleton.bones.map((b) => wagiKosci(b.name)); for (let i = 0; i < n; i++) { let g = 0, tu = 0; for (let j = 0; j < 4; j++) { const w = G.D[G.o + i * G.s + j] / G.dz, c = K[I.D[I.o + i * I.s + j]]; if (!w || !c) continue; g += w * c[0]; tu += w * c[1]; } q[i * 4] = Math.round(255 * Math.min(1, g)); q[i * 4 + 1] = Math.round(255 * Math.min(1, tu)); } wspolne.set(k, a as unknown as Atrybut); return a as unknown as Atrybut; }
  /* dodatek przypięty do kości (czapka, okulary) idzie z nią; statyw i stołek stoją */ let w: [number, number] = [0, 0]; for (let p: THREE.Object3D | null = m; p; p = p.parent) if ((p as THREE.Bone).isBone) { w = wagiKosci(p.name); break; } for (let i = 0; i < n; i++) { q[i * 4] = Math.round(255 * w[0]); q[i * 4 + 1] = Math.round(255 * w[1]); } return a as unknown as Atrybut;
}
/** Uniformy jednej osoby: gdzie ma szyję i miednicę w swojej pozie oraz obroty na tę klatkę. */
interface Zycie { uSzyja: { value: THREE.Vector3 }; uMied: { value: THREE.Vector3 }; uGl: { value: THREE.Vector3 }; uTu: { value: THREE.Vector3 }; uOd: { value: number } }
const noweZycie = (): Zycie => ({ uSzyja: { value: new THREE.Vector3(0, 1.5, 0) }, uMied: { value: new THREE.Vector3(0, 1, 0) }, uGl: { value: new THREE.Vector3() }, uTu: { value: new THREE.Vector3() }, uOd: { value: 0 } });
const ZYCIE_GLSL = "attribute vec4 aZyje; uniform vec3 uSzyja, uMied, uGl, uTu; uniform float uOd; vec3 obrocOs(vec3 p, vec3 e) { float cy = cos(e.x), sy = sin(e.x), cx = cos(e.y), sx = sin(e.y), cz = cos(e.z), sz = sin(e.z); p = vec3(p.x * cz - p.y * sz, p.x * sz + p.y * cz, p.z); p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy); }\n";
/** poza w `p`, normalna w `n`: najpierw głowa na szyi, potem tułów na miednicy, oddech wzdłuż normalnej klatki */ const ZYCIE_POZA = (p: string, n: string): string => `obrocOs(obrocOs(${p} + ${n} * (uOd * aZyje.y * (1.0 - aZyje.x)) - uSzyja, uGl * aZyje.x) + uSzyja - uMied, uTu * aZyje.y) + uMied`, ZYCIE_NOR = (n: string): string => `obrocOs(obrocOs(${n}, uGl * aZyje.x), uTu * aZyje.y)`;
/** Siatka w chwili pozy: wierzchołki po kształtach i kościach, w układzie postaci (stopy w zerze). `wprost` — poza w `position`; inaczej w `aPoz`/`aNor`,
 *  a `position` zostaje spoczynkowa, bo shadery skóry, włosów i wzoru stroju liczą z niej strefy (twarz, szyja, pasy). */
function zdejmij(m: THREE.Mesh, wprost: boolean, /** środek czaszki: włosy odsuwają się od niej o 5%, bo uproszczona głowa jest kanciasta i by je zasłaniała */ wlosy: THREE.Vector3 | null = null): THREE.BufferGeometry {
  const g = m.geometry, P = g.getAttribute("position"), NR = g.getAttribute("normal"), n = P.count, p = new Float32Array(n * 3), nr = new Float32Array(n * 3), sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null;
  const I = sk && g.getAttribute("skinIndex") ? widok(g.getAttribute("skinIndex")) : null, WG = sk && g.getAttribute("skinWeight") ? widok(g.getAttribute("skinWeight")) : null, wag = m.morphTargetInfluences, wp = widok(P), wn = NR ? widok(NR) : null, prz = wag ? przesuniecieOsoby(g, wag, 1e-4) : null; W.copy(m.matrixWorld); let bm: Float32Array | null = null;
  if (sk) { sk.skeleton.update(); bm = sk.skeleton.boneMatrices as Float32Array; W.multiply(sk.bindMatrixInverse); } const e = S.elements;
  for (let i = 0; i < n; i++) {
    const kp = wp.o + i * wp.s; V.set(wp.D[kp] / wp.dz, wp.D[kp + 1] / wp.dz, wp.D[kp + 2] / wp.dz); if (wn) { const kn = wn.o + i * wn.s; N.set(wn.D[kn] / wn.dz, wn.D[kn + 1] / wn.dz, wn.D[kn + 2] / wn.dz); } else N.set(0, 1, 0);
    if (prz) { V.x += prz[i * 3]; V.y += prz[i * 3 + 1]; V.z += prz[i * 3 + 2]; }
    if (sk && bm && I && WG) { for (let q = 0; q < 16; q++) e[q] = 0; for (let k = 0; k < 4; k++) { const w = WG.D[WG.o + i * WG.s + k] / WG.dz; if (!w) continue; const o = I.D[I.o + i * I.s + k] * 16; for (let q = 0; q < 16; q++) e[q] += w * bm[o + q]; } S.multiply(sk.bindMatrix).premultiply(W); } else S.copy(W);
    V.applyMatrix4(S); N.transformDirection(S); if (wlosy) V.sub(wlosy).multiplyScalar(1.05).add(wlosy); p[i * 3] = V.x; p[i * 3 + 1] = V.y; p[i * 3 + 2] = V.z; nr[i * 3] = N.x; nr[i * 3 + 1] = N.y; nr[i * 3 + 2] = N.z;
  }
  const h = new THREE.BufferGeometry(), kl = `${String(m.userData.czesc ?? m.name)}|${n}|${g.index?.count ?? 0}`; if (wprost) { h.setAttribute("position", new THREE.BufferAttribute(p, 3)); h.setAttribute("normal", nor8(nr)); } else { h.setAttribute("aPoz", poz16(p)); h.setAttribute("aNor", nor8(nr)); h.setAttribute("position", spoczynek(kl + "|p", P)); if (NR) h.setAttribute("normal", spoczynek(kl + "|n", NR)); } h.setAttribute("aZyje", wagiZycia(m, n, kl) as THREE.BufferAttribute);
  { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(p, 3)); q.computeBoundingSphere(); h.boundingSphere = q.boundingSphere; } if (g.index) h.setIndex(wspolnyAtrybut("indeks", g.index.clone()) as THREE.BufferAttribute);
  for (const k of Object.keys(g.attributes)) if (!/^(position|normal|tangent|skinIndex|skinWeight|_czesc)$/.test(k)) h.setAttribute(k, wspolnyAtrybut(k, lzejszy(k, g.getAttribute(k).clone() as THREE.BufferAttribute)) as THREE.BufferAttribute);
  for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex); h.setDrawRange(g.drawRange.start, g.drawRange.count); return h;
}
/** Ten sam materiał (skóra, strój, włosy), a miejsce wierzchołka z upieczonej pozy. */
function material(o: THREE.Material, zy: Zycie): THREE.Material {
  const k = o.clone(), przed = o.onBeforeCompile, klucz = o.customProgramCacheKey; k.userData = o.userData; if (o.defines) k.defines = { ...o.defines }; /* clone() zostawia tylko STANDARD — bez tego skóra 4K się nie kompiluje */ k.onBeforeCompile = (sh, r) => { przed.call(o, sh, r); sh.vertexShader = "attribute vec3 aPoz; attribute vec3 aNor;\n" + ZYCIE_GLSL + sh.vertexShader.replace("#include <begin_vertex>", `vec3 pozaO = aPoz * ${ZASIEG.toFixed(1)}; vec3 transformed = ${ZYCIE_POZA("pozaO", "aNor")};`).replace("#include <beginnormal_vertex>", `vec3 objectNormal = ${ZYCIE_NOR("aNor")};`); Object.assign(sh.uniforms, zy); }; k.customProgramCacheKey = () => klucz.call(o) + "|pieczone2"; return k;
}
/** materiał dodatków tej osoby: kolor w wierzchołkach, czapka obraca się z głową */ function materialDodatkow(zy: Zycie): THREE.MeshStandardMaterial { const k = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); k.onBeforeCompile = (sh) => { sh.vertexShader = ZYCIE_GLSL + sh.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = ${ZYCIE_POZA("position", "normal")};`).replace("#include <beginnormal_vertex>", `vec3 objectNormal = ${ZYCIE_NOR("normal")};`); Object.assign(sh.uniforms, zy); }; k.customProgramCacheKey = () => "dodatki|pieczone2"; return k; }
/** Dodatki bez tekstury (aparat, stołek, czapka) razem w jednej siatce z kolorem w wierzchołkach. */
function zlacz(l: { geo: THREE.BufferGeometry; kol: THREE.Color }[], zy: Zycie): Bryla | null {
  if (!l.length) return null; const p: number[] = [], n: number[] = [], c: number[] = [], ix: number[] = [], zw: number[] = []; let o = 0;
  for (const { geo, kol } of l) { const P = geo.getAttribute("position"), NR = geo.getAttribute("normal"), C = geo.getAttribute("color"), I = geo.index, ZW = geo.getAttribute("aZyje"); for (let i = 0; i < P.count; i++) zw.push(Math.round((ZW?.getX(i) ?? 0) * 255), Math.round((ZW?.getY(i) ?? 0) * 255), 0, 0); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(NR.getX(i), NR.getY(i), NR.getZ(i)); c.push(kol.r * (C ? C.getX(i) : 1), kol.g * (C ? C.getY(i) : 1), kol.b * (C ? C.getZ(i) : 1)); } if (I) for (let i = 0; i < I.count; i++) ix.push(o + I.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(o + i); o += P.count; geo.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", nor8(n)); g.setAttribute("color", barwa8(c) as unknown as THREE.BufferAttribute); g.setAttribute("aZyje", new THREE.BufferAttribute(new Uint8Array(zw), 4, true)); g.setIndex(ix); return { geo: g, mat: materialDodatkow(zy) };
}
/** Zapisuje postać w tej pozie, w której teraz stoi (szkielet już policzony). */
export function upiecz(p: Postac, plany: readonly [0 | 1 | 2, 0 | 1 | 2] = [1, 2]): Upieczona {
  const zy = noweZycie(), g = p.g; g.parent?.remove(g); g.position.x = 0; g.position.z = 0; g.rotation.set(0, 0, 0); g.visible = true;
  const lod = plany.map((n) => {
    ustawLodSceny(g, n); g.updateMatrixWorld(true); const gl = p.rig?.kosci.head; p.rig?.kosci.neck_01?.getWorldPosition(zy.uSzyja.value); p.rig?.kosci.pelvis?.getWorldPosition(zy.uMied.value); const czaszka = gl ? gl.localToWorld(new THREE.Vector3(0, 0, 0)).add(new THREE.Vector3(0, 0.1 * g.scale.y, 0.01)) : null, wy: Bryla[] = [], dod: { geo: THREE.BufferGeometry; kol: THREE.Color }[] = [];
    g.traverseVisible((x) => { const m = x as THREE.Mesh; if (!m.isMesh || !m.geometry?.getAttribute("position")) return; const q = Array.isArray(m.material) ? null : (m.material as THREE.MeshStandardMaterial), lodowa = m.userData.lod !== undefined; if (q && !lodowa && q.transparent && !q.map) return; // cień pod stopami, przyłbica
      const dodatek = !!q && !lodowa && !q.map && !q.alphaMap && !!q.color, geo = zdejmij(m, dodatek, /^Wlosy/.test(String(m.userData.czesc ?? m.name)) || /wlosy/i.test(m.name) ? czaszka : null); if (dodatek) dod.push({ geo, kol: q!.color.clone() }); else wy.push({ geo, mat: Array.isArray(m.material) ? m.material.map((x) => material(x, zy)) : material(m.material, zy) }); });
    const r = zlacz(dod, zy); if (r) { r.geo.computeBoundingSphere(); wy.push(r); } return wy;
  }) as [Bryla[], Bryla[]];
  return { lod, wys: 1.8 * g.scale.y, zy };
}

/** Ta sama upieczona postać w dwóch miejscach (podających jest więcej niż wariantów): siatki i program wspólne, ruch każdego własny. */
function zWlasnymZyciem(u: Upieczona): Upieczona {
  const zy = noweZycie(); zy.uSzyja.value.copy(u.zy.uSzyja.value); zy.uMied.value.copy(u.zy.uMied.value); const k = (m: THREE.Material): THREE.Material => { const q = m.clone(); q.userData = m.userData; if (m.defines) q.defines = { ...m.defines }; q.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); Object.assign(sh.uniforms, zy); }; q.customProgramCacheKey = () => m.customProgramCacheKey(); return q; };
  return { wys: u.wys, zy, lod: u.lod.map((l) => l.map((b) => ({ geo: b.geo, mat: Array.isArray(b.mat) ? b.mat.map(k) : k(b.mat) }))) as [Bryla[], Bryla[]] };
}

const PM = new THREE.Matrix4(), FR = new THREE.Frustum(), KU = new THREE.Sphere(new THREE.Vector3(), 1.4), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), JEDEN = new THREE.Vector3(1, 1, 1);
/** Gdzie jest piłka w tej klatce (układ obrazu): za nią wodzą wzrokiem ludzie dookoła boiska. Ustawia ludzie3d.ts. */ export const wzrokLudzi = { pilka: new THREE.Vector3(), jest: false };
/** Na co patrzy: `pilka` — ogląda mecz; `tlum` — steward, ochrona, policja pilnują trybuny i zerkają na boisko; `praca` — operator, fotoreporter: ręce na sprzęcie, więc rusza się głównie głowa. */ export type JakPatrzy = "pilka" | "tlum" | "praca";
/** Jedna osoba w scenie: dwa plany szczegółu, własny rytm: głowa za piłką, przeniesienie ciężaru, oddech (nikt nie stoi jak posąg). */
export class Figura {
  readonly g = new THREE.Group(); private siatki: THREE.Mesh[][] = [[], []]; private akt = 1; private u: Upieczona | null = null; private wzor: Upieczona | null = null; private klony = new Map<Upieczona, Upieczona>();
  private ziarno = 1; private gy = 0; private gp = 0; private cy = 0; private cp = 0; private nast = 0; private naPilke = true; private ciez = 0; private ciezC = 0; private nastC = 0; private ost = -1; private tempo = 1;
  constructor(u: Upieczona, private faza = 0, private jak: JakPatrzy = "pilka") { this.ziarno = 1 + Math.floor(faza * 7919) % 2147483000; for (let i = 0; i < 4; i++) this.los(); this.tempo = 0.8 + 0.45 * this.los(); this.nast = this.los() * 2; this.nastC = this.los() * 5; this.g.matrixAutoUpdate = false; this.g.visible = false; /* dopóki nie dostanie miejsca (klatka): bez tego gotowi ludzie stali jeden w drugim na środku boiska */ this.ubierz(u); }
  ubierz(wzor: Upieczona) { if (wzor === this.wzor) return; this.wzor = wzor; let u = wzor; if (wzor.wlasc && wzor.wlasc !== this) { u = this.klony.get(wzor) ?? zWlasnymZyciem(wzor); this.klony.set(wzor, u); } else wzor.wlasc = this; this.u = u; this.g.clear(); this.siatki = u.lod.map((l, n) => l.map((b) => { tylkoNaKarcie(b.geo); const m = new THREE.Mesh(b.geo, b.mat); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; m.visible = n === this.akt; this.g.add(m); return m; })); }
  private los(): number { this.ziarno = (this.ziarno * 16807) % 2147483647; return this.ziarno / 2147483647; }
  /** Każdy w swoim rytmie: co chwilę wybiera, na co patrzy, głowa dochodzi łagodnie, tułów idzie trochę za nią, ciężar przechodzi z nogi na nogę, klatka oddycha. */
  private zyj(x: number, y: number, z: number, ry: number, t: number, siedzi: boolean): void {
    const dt = this.ost < 0 ? 0.016 : Math.min(0.12, Math.max(0, t - this.ost)), Z = this.u!.zy, praca = this.jak === "praca", tlum = this.jak === "tlum"; this.ost = t;
    if (t > this.nast) { const r = this.los(); this.nast = t + (0.7 + 3.8 * this.los()) / this.tempo; this.naPilke = r < (tlum ? 0.14 : praca ? 0.8 : 0.74); if (!this.naPilke) { this.cy = (this.los() - 0.5) * (tlum ? 2 : 1.3); this.cp = (this.los() - (tlum ? 0.75 : 0.35)) * 0.34; } }
    let cy = this.cy, cp = this.cp; if (this.naPilke && wzrokLudzi.jest) { const P = wzrokLudzi.pilka, dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); let k = Math.atan2(dx, dz) - ry; k -= 2 * Math.PI * Math.round(k / (2 * Math.PI)); if (Math.abs(k) < 2.2) { cy = Math.max(-1.2, Math.min(1.2, k)); cp = Math.max(-0.45, Math.min(0.6, Math.atan2(y + (siedzi ? 1.15 : 1.58) - P.y, Math.max(0.8, d)))); } }
    const a = 1 - Math.exp((-dt * this.tempo) / 0.15), m = 3.6 * dt; this.gy += Math.max(-m, Math.min(m, (cy - this.gy) * a)); this.gp += Math.max(-m, Math.min(m, (cp - this.gp) * a));
    if (t > this.nastC) { this.nastC = t + (2.5 + 7 * this.los()) / this.tempo; this.ciezC = (this.los() - 0.5) * 2; } this.ciez += (this.ciezC - this.ciez) * (1 - Math.exp(-dt / 0.55)); const A = (praca ? 0.16 : 1) * (siedzi ? 0.5 : 1), f = this.faza;
    Z.uGl.value.set(this.gy * (praca ? 0.75 : 0.84), this.gp, -this.gy * 0.05 + 0.02 * Math.sin(t * 0.37 + f)); Z.uTu.value.set(this.gy * 0.16 * A, (0.012 * Math.sin(t * 0.43 * this.tempo + f) + 0.01 * this.ciez) * A, 0.03 * this.ciez * A); Z.uOd.value = 0.0035 * (1 + Math.sin(t * 1.7 * this.tempo + f));
  }
  /** wysokość na ekranie w ostatniej klatce [px] */ px = 0;
  /** `skala` — ile pikseli ekranu ma osoba 1 m od kamery */
  klatka(x: number, y: number, z: number, ry: number, t: number, kam: THREE.Vector3, skala: number, siedzi = false) {
    const d = Math.max(0.5, Math.hypot(x - kam.x, y + 0.9 - kam.y, z - kam.z)), px = (this.px = skala / d), n = px >= (this.akt === 0 ? 44 : 55) ? 0 : 1; if (n !== this.akt) { this.akt = n; this.siatki.forEach((l, i) => l.forEach((m) => { m.visible = i === n; })); }
    const a = this.faza, k = px > 24 ? (siedzi ? 0.45 : 1) * (this.jak === "praca" ? 0.3 : 1) : 0; if (px > 18) this.zyj(x, y, z, ry, t, siedzi); this.g.matrix.copy(M.compose(P3.set(x, y, z), Q.setFromEuler(E.set(0.007 * k * Math.sin(t * 0.9 + a), ry + 0.018 * k * Math.sin(t * 0.31 + a * 2.1), 0.009 * k * Math.sin(t * 0.57 + a * 1.3), "YXZ")), JEDEN)); this.g.matrixWorldNeedsUpdate = true;
  }
}

/** Co rysuje silnik meczu sam (silnik/obraz/ludzie3d.ts): kto z ławki jest teraz prawdziwą, ruszającą się postacią. */
export const zywi: { rysuje: ((id: string) => boolean) | null; /** scena, której to dotyczy (jedna na raz) */ scena: THREE.Object3D | null } = { rysuje: null, scena: null };
export interface DoPieczenia { i: number; w: WpisSylwetki; p: () => Postac | undefined; /** pełna postać tej samej osoby, gdy kamera podejdzie (podający) */ zywa?: () => Promise<Postac | undefined>; o: { siedzi?: boolean; foto?: boolean; idZaw?: string; sd?: "dom" | "gosc"; /** wysokość stóp: fotoreporter na klęczkach siedzi niżej niż na stołku */ y0?: number } }
type Rodzaj = "lawka" | "grzeje" | "trener" | "podajacy" | "inny";
const rodzajOsoby = (q: DoPieczenia): Rodzaj => (q.o.idZaw ? (q.w.siedzi ? "lawka" : "grzeje") : q.w.skala !== undefined ? "podajacy" : q.o.sd && !q.w.siedzi && Math.abs(q.w.x) === 9 ? "trener" : "inny");
/** Czy osobą zajmuje się silnik meczu — wtedy otoczenie nie buduje jej drugi raz jako postaci ze szkieletem. */
export const osobaSilnika = (o: DoPieczenia["o"], w: WpisSylwetki) => rodzajOsoby({ i: 0, w, o, p: () => undefined }) !== "inny";

const STOI: Record<string, PozaZdjecia[]> = { steward: ["rekeZaPlecami", "stoi", "rekeSkrzyz"], ochrona: ["rekeZaPlecami", "rekeSkrzyz", "stoi"], porzadkowy: ["stoi", "rekeZaPlecami", "rekeNaBiodrach"], policjant: ["rekeZaPlecami", "rekeSkrzyz", "stoi"], ratownik: ["stoi", "rekeNaBiodrach", "rekeZaPlecami"] }, SIEDZI = ["siedzi", "sluchaSiedzi", "siedziRekeSkrzyz"] as unknown as PozaZdjecia[];
const obie = (p: Postac, y: number, z: number, x: number) => { dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, { r: [-x, y, z], l: [x, y, z] }, 1); if (p.rig) klatkaRig(p.rig); };
/** Oburącz przed sobą: dłonie leżą na powierzchni piłki (rozstaw z jej promienia). Zwraca środek piłki [wysokość, wysunięcie]. */
function trzymaj(p: Postac, y: number, z: number): [number, number] {
  let x = PILKA.r + 0.02; const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), srodek = (s: "l" | "r", o: THREE.Vector3) => { const h = p.rig!.kosci["hand_" + s], m = p.rig!.korzen.getObjectByName(`middle_01_${s}`); if (h) h.getWorldPosition(o); if (m) o.lerp(m.getWorldPosition(C), 0.75); };
  for (let i = 0; i < 6; i++) { obie(p, y, z, x); if (!p.rig) return [y, z]; p.g.updateMatrixWorld(true); srodek("l", A); srodek("r", B); x = Math.min(0.3, Math.max(0.04, x + (2 * (PILKA.r + 0.016) - A.distanceTo(B)) / 2)); } // 1,6 cm — grubość dłoni od kości do skóry
  return [(A.y + B.y) / 2, (A.z + B.z) / 2];
}
/** Fotoreporter: prawa dłoń na korpusie aparatu, lewa pod obiektywem (sceneria3d.stanowiskoFotoreportera: aparat 34 cm przed nim, 1,12 m nad stołkiem); odpoczywa — aparat niżej, lewa dłoń na kolanie. */
function fotoreporter(p: Postac) { const odp = p.g.userData.stanowiskoFoto === "odpoczywa", y = odp ? 0.93 : 1.12, cel = { r: [-0.09, y - 0.05, 0.27], l: odp ? [0.16, 0.66, 0.36] : [0.07, y - 0.09, 0.43] } as { l: [number, number, number]; r: [number, number, number] }; dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, cel, 1); if (p.rig) klatkaRig(p.rig); }
/** Operator za kamerą na statywie: nadgarstki tuż za uchwytami drążków (sprzetRealizacji3d: 0,585 m przed nim, 1,26 m nad ziemią, 19 cm od osi); co trzeci ma prawą dłoń przy słuchawkach. */
function operator(p: Postac, nr: number, k: number) { const cel = { l: [0.185, 1.28, 0.5], r: nr % 3 === 2 ? [-0.12 * k, 1.6 * k, 0.1 * k] : [-0.185, 1.28, 0.5] } as { l: [number, number, number]; r: [number, number, number] }; dlonie(p, null, 1); for (let i = 0; i < 3; i++) dlonie(p, cel, 1); if (p.rig) klatkaRig(p.rig); }
function upozuj(p: Postac, q: DoPieczenia, nr: number) {
  const rola = (p.g.userData.ubiorOsoby as { rola?: string } | undefined)?.rola ?? "", f = ((nr * 0.37) % 1) + 0.02, k = p.g.scale.y; p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); if (p.rig) p.rig.maniera = false;
  if (q.o.foto) { ustawPozeZdjecia(p, "siedzi", f); rekiFotoreportera(p); fotoreporter(p); } else if (q.w.siedzi) ustawPozeZdjecia(p, SIEDZI[nr % 3], f); else { const l = STOI[rola]; ustawPozeZdjecia(p, l ? l[nr % l.length] : "stoi", f); if (rola === "operator") operator(p, nr, k); }
  p.g.updateMatrixWorld(true);
}
export interface Podajacy3D { trzyma: Upieczona; rzuca: Upieczona; stoi: Upieczona; /** środek trzymanej piłki: wysokość i wysunięcie przed ciało [m] */ pilka: [number, number]; /** ta sama osoba jako pełna postać (podajacy3d.ts) */ zywa?: () => Promise<Postac | undefined> }
/** Zastępca `sylwetkiOsob` w otoczeniu sceny: to samo API (miejsce, obrót, widoczność), a zamiast pionków — ludzie. */
export class OsobyPieczone implements SylwetkiOsob {
  /** do prób: porównanie planów szczegółu obok siebie */ static readonly narzedzia = { upiecz: (p: Postac, a: 0 | 1 | 2, b: 0 | 1 | 2) => upiecz(p, [a, b]), Figura: (u: Upieczona) => new Figura(u) };
  readonly obiekt = new THREE.Group(); readonly n: number; readonly bledy: string[] = []; /** podający piłki (warianty × pozy) — rysuje ich ludzie3d.ts */ readonly podajacy: Podajacy3D[] = [];
  private st: { x: number; y: number; z: number; ry: number; widoczna: boolean; siedzi: boolean; f: Figura | null; r: Rodzaj; id?: string; /** wysokość na ekranie w tej klatce [px], 0 — poza kadrem */ px?: number; odl?: number }[]; private kolejka: (DoPieczenia & { nr: number })[] = []; private t = 0; private msPieczenia = 0; private msModelu = 0; private sztuk = 0;
  /** ilu podających przewiduje plan stadionu (mała liga: jeden działacz) */ readonly ilePodajacych: number;
  /** Każda osoba jest inna (własne DNA, twarz, budowa, poza) — żadnych powtórzonych wariantów. `dzieci` — podający piłki: skąd ich ubiór. */
  constructor(wpisy: WpisSylwetki[], lista: DoPieczenia[], o: { lekki: boolean; podajacy: number; dzieci?: { kto: string; skala: number; klucz: string; warunki: WarunkiOsoby } }) {
    this.ilePodajacych = o.podajacy; this.n = wpisy.length; this.obiekt.name = "ludzie-upieczeni"; this.st = wpisy.map((w) => ({ x: w.x, y: w.y ?? 0, z: w.z, ry: w.ry, widoczna: true, siedzi: !!w.siedzi, f: null, r: "inny" })); let nr = 0;
    for (const q of lista) { const s = this.st[q.i], r = (s.r = rodzajOsoby(q)); s.id = q.o.idZaw; if (q.o.y0 !== undefined) s.y = q.o.y0; if (r === "trener" || r === "grzeje" || (r === "podajacy" && o.dzieci)) continue; this.kolejka.push({ ...q, nr: nr++ }); }
    if (o.dzieci && o.podajacy) { const D = o.dzieci, dzial = D.kto === "dzialacz", ile = o.podajacy < 4 ? Math.max(2, o.podajacy * 2) : 10, w: WpisSylwetki = { x: 0, z: 0, ry: 0, gora: "", dol: "", nogi: "", skala: D.skala };
      for (let i = ile - 1; i >= 0; i--) { const id = `chlopiec-${D.klucz}-${i}`, dna = dnaTla("inna", D.klucz, 300 + i * 13), opis = (): Parameters<typeof postacZUbioru> => { const u = ubiorOsoby(dzial ? "dzialacz" : "podajacy", id, D.warunki); u.skala = D.skala * (dzial ? 1 : 0.94 + ((dna >>> 5) % 100) / 700); return [u, { dna, osoba: id, seed: 1300 + i, lekka: true, ...(dzial ? {} : { twarzOs: { seed: `podajacy:${id}`, dna, rola: "junior", wiek: 12 + (dna % 4), cechy: { zarost: 0 } } }) } as never, false]; }; this.kolejka.unshift({ i: -1, w, nr: i, o: {}, zywa: async () => { const [u, x, b] = opis(); return postacZUbioruKroki(u, { ...(x as object), lekka: false } as never, b); }, p: zKrokami(() => postacZUbioru(...opis()), async () => postacZUbioruKroki(...opis())) }); } }
    if (typeof window !== "undefined") (window as unknown as { __pieczone?: unknown }).__pieczone = this;
  }
  zostalo() { return this.kolejka.length; }
  /** To samo w krokach z oddechem dla ekranu (start sceny i dobudowa); `false` — nie ma już kogo piec. */
  async pieczWzorceKroki(): Promise<boolean> { const i = this.kolejka.findIndex((q) => !this.wzorce.has(this.rodzajQ(q))); if (i < 0) return false; const [q] = this.kolejka.splice(i, 1); this.wzorce.add(this.rodzajQ(q)); await this.jednaKroki(q); return true; }
  async pieczKroki(): Promise<boolean> { const q = this.kolejka.shift(); if (!q) return false; await this.jednaKroki(q); return true; }
  /** Po jednej osobie z każdego rodzaju (ławka, służby, media, podający): ich materiały kompilują się razem ze sceną, przed pierwszą klatką. */
  pieczWzorce(): boolean { const i = this.kolejka.findIndex((q) => !this.wzorce.has(this.rodzajQ(q))); if (i < 0) return false; const [q] = this.kolejka.splice(i, 1); this.wzorce.add(this.rodzajQ(q)); this.jedna(q); return true; }
  private readonly wzorce = new Set<string>(); private rodzajQ(q: DoPieczenia): string { const s = this.st[q.i]; return !s ? "podajacy" : `${s.r}|${q.o.sd ?? ""}|${q.o.foto ? "foto" : ""}|${q.w.siedzi ? "s" : ""}|${q.w.gora}`; }
  /** Piecze następne osoby, aż minie `ms` (start sceny robi to porcjami, za kurtyną). */
  piecz(ms: number) { const t0 = performance.now(); while (this.kolejka.length && performance.now() - t0 < ms) this.jedna(this.kolejka.shift()!); }
  private jedna(q: DoPieczenia & { nr: number }) {
    const G = globalThis as { __pieczeLekko?: boolean }; try { const t0 = performance.now(); let p: Postac | undefined; G.__pieczeLekko = true; try { p = q.p(); } finally { G.__pieczeLekko = false; } this.msModelu += performance.now() - t0; if (p) { for (const _ of this.etapy(q, p)) void _; oddajWzorzec(p); } this.msPieczenia += performance.now() - t0; } catch (e) { this.blad(q, e); }
  }
  private async jednaKroki(q: DoPieczenia & { nr: number }) {
    const G = globalThis as { __pieczeLekko?: boolean }; try { let p: Postac | undefined; G.__pieczeLekko = true; try { p = await wKrokach(q.p); } finally { G.__pieczeLekko = false; } if (p) { for (const _ of this.etapy(q, p)) { void _; if (pora()) await oddechKroku("pieczenie"); } oddajWzorzec(p); } } catch (e) { this.blad(q, e); }
  }
  private blad(q: DoPieczenia & { nr: number }, e: unknown) { if (this.bledy.length < 8) this.bledy.push(`${this.st[q.i]?.r ?? "podający"} ${q.nr}: ${String((e as Error)?.stack ?? e).slice(0, 220)}`); }
  /** Poza i upieczenie gotowej postaci; po każdym `yield` wolno oddać ekran. */
  private *etapy(q: DoPieczenia & { nr: number }, p: Postac): Generator<void> {
    const s: (typeof this.st)[number] | undefined = this.st[q.i], glowa = () => { if ((q.w.skala ?? 1) < 0.95) p.rig?.kosci.head?.scale.setScalar(1.14); }; /* głowa nastolatka względem ciała */ this.sztuk++; yield;
    if (!s || s.r === "podajacy") { const k = p.g.scale.y; p.g.traverse((x) => { if (x.name === "rekwizyt-pilka") x.visible = false; }); upozuj(p, q, q.nr); glowa(); yield; const stoi = upiecz(p); yield; if (!s) { const pilka = trzymaj(p, 1.06 * k, 0.24 * k); glowa(); yield; const trzyma = upiecz(p); yield; obie(p, 1.5 * k, 0.5 * k, 0.12); glowa(); this.podajacy.push({ stoi, trzyma, rzuca: upiecz(p), pilka, zywa: q.zywa }); } else { s.f = new Figura(stoi, q.nr * 1.7); this.obiekt.add(s.f.g); } }
    else { upozuj(p, q, q.nr); const rola = (p.g.userData.ubiorOsoby as { rola?: string } | undefined)?.rola ?? q.w.gora; yield; s.f = new Figura(upiecz(p), q.nr * 1.7, q.o.foto || /operator|foto/.test(rola) ? "praca" : /steward|ochrona|policj|porzadk|kordon/.test(rola) ? "tlum" : "pilka"); this.obiekt.add(s.f.g); }
  }
  ustaw(i: number, z: Partial<Pick<WpisSylwetki, "x" | "y" | "z" | "ry">> & { widoczna?: boolean }) { const s = this.st[i]; if (!s) return; if (z.x != null) s.x = z.x; if (z.y != null) s.y = z.y; if (z.z != null) s.z = z.z; if (z.ry != null) s.ry = z.ry; if (z.widoczna != null) s.widoczna = z.widoczna; }
  polozenie(i: number) { const { x, y, z, ry, widoczna } = this.st[i]; return { x, y, z, ry, widoczna }; }
  odswiez() { /* miejsce wchodzi w `klatka` */ }
  klatka(dt: number, kam: THREE.Vector3, kamera?: THREE.Camera) {
    this.t += dt; const fov = (kamera as THREE.PerspectiveCamera | undefined)?.fov ?? 31, skala = ((typeof innerHeight === "number" ? innerHeight : 900) * 1.8) / (2 * Math.tan((fov * Math.PI) / 360));
    if (kamera) { PM.multiplyMatrices((kamera as THREE.PerspectiveCamera).projectionMatrix, kamera.matrixWorldInverse); FR.setFromProjectionMatrix(PM); } // osoba poza kadrem: jedno sprawdzenie zamiast czterech siatek (co klatkę ok. 80 osób)
    for (const s of this.st) { if (!s.f) continue; KU.center.set(s.x, s.y + 0.9, s.z); const w = s.widoczna && !(s.r === "lawka" && s.id && zywi.rysuje?.(s.id)) && (!kamera || FR.intersectsSphere(KU)); s.f.g.visible = w; if (w) { s.f.klatka(s.x, s.y, s.z, s.ry, this.t, kam, skala, s.siedzi); s.odl = Math.max(0.5, Math.hypot(s.x - kam.x, s.y + 0.9 - kam.y, s.z - kam.z)); s.px = skala / s.odl; } else s.px = 0; }
  }
  /** Kto z listy zajmuje teraz w kadrze najwięcej miejsca (co najmniej 16% wysokości ekranu, bliżej niż `odl` m) — z bliska należy mu się prawdziwa postać zamiast upieczonej; −1: nikt. */
  najwiekszy(l: readonly number[], odl: number): number { let naj = -1, m = 0.16 * (typeof innerHeight === "number" ? innerHeight : 900); for (const i of l) { const s = this.st[i]; if (s?.px && s.px > m && s.odl! < odl) { m = s.px; naj = i; } } return naj; }
  /** pomiar i próby */ stan() { return { osoby: this.n, figury: this.st.filter((s) => s.f).length, widoczne: this.st.filter((s) => s.f?.g.visible).length, sztuk: this.sztuk, ms: Math.round(this.msPieczenia), msModelu: Math.round(this.msModelu), czeka: this.kolejka.length, podajacy: this.podajacy.length, bledy: this.bledy }; }
  zwolnij() { this.obiekt.removeFromParent(); wspolne.clear(); }
}
/** Otoczenie bieżącego meczu (ludzie3d.ts bierze stąd podających). */
export const otoczenie = (): OsobyPieczone | null => (typeof window !== "undefined" ? ((window as unknown as { __pieczone?: OsobyPieczone }).__pieczone ?? null) : null);
