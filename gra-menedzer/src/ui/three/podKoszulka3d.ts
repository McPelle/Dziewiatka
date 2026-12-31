// 2.3.0 UBIÓR (G123): goły tors, kamizelka GPS, koszulka bez rękawów i zwykły podkoszulek po zdjęciu koszulki (wybór: engine/generatorUbioru/podKoszulka). Skóra tułowia: modelTorsu (scripts/postac4k/tors.py) —
// ładowana osobno, dopiero przed końcem meczu. Kamizelka i koszulka bez rękawów to ta sama siatka 1,6 mm nad skórą, przycięta w shaderze do kroju. MODEL: linie kroju, rozmiar kieszeni na moduł.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";
import type { PodKoszulka } from "../../engine/generatorUbioru/podKoszulka";
import { zaslonCzesci } from "./odziez3d";
import { ustawLod } from "./pilkarzModel";
import { materialWarstwySpodniej } from "./warstwaSpodnia";

interface Tors { ile: number; kosci: string[]; poz: Int16Array; nor: Int8Array; uv: Uint16Array; j: Uint8Array; w: Uint8Array; idx: Uint16Array; morfy: Record<string, { skala: number; d: Int8Array }> }
let tors: Tors | null = null, prosba: Promise<boolean> | null = null;
/** Wczytuje skórę tułowia (ok. 0,55 MB). Wołać kilka minut przed końcem meczu; bez niej goły tors i kamizelka zamieniają się w koszulkę kompresyjną. */
export function przygotujTors(): Promise<boolean> {
  return (prosba ??= import("./modelTorsu").then(({ TORS_B64, TORS_OPIS: o }) => { const b = atob(TORS_B64), B = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) B[i] = b.charCodeAt(i); const S = o.skl as unknown as Record<string, [number, number]>, w = <T,>(K: new (b: ArrayBuffer, o: number, n: number) => T, n: string): T => new K(B.buffer as ArrayBuffer, S[n][0], S[n][1]);
    tors = { ile: o.ile, kosci: o.kosci, poz: w(Int16Array, "poz"), nor: w(Int8Array, "nor"), uv: w(Uint16Array, "uv"), j: w(Uint8Array, "j"), w: w(Uint8Array, "w"), idx: w(Uint16Array, "idx"), morfy: Object.fromEntries(Object.entries(o.morfy).map(([k, s]) => [k, { skala: s, d: w(Int8Array, `m_${k}`) }])) }; return true; }).catch(() => { prosba = null; return false; }));
}
export const torsGotowy = (): boolean => !!tors;
const siatka = (p: Postac, cz: string): THREE.SkinnedMesh | undefined => { let w: THREE.SkinnedMesh | undefined; p.rig?.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === cz && !m.userData.lod) w ??= m; }); return w; };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Zakładki pod sąsiednią skórą i pod spodenkami głębiej (m): przedramię (cięcie na 52% ramienia), szyja (linia dekoltu modelu), pas. */
function glebiej(x: number, y: number, z: number): number {
  const ax = Math.abs(x), t = ((ax - 0.236) * 0.177 + (y - 1.511) * -0.205) / (0.177 ** 2 + 0.205 ** 2), dek = 1.587 + 0.042 * (1 - Math.cos(Math.atan2(x, z - 0.02))) / 2;
  const nad = 0.0007 * Math.max(ax > 0.22 ? ss(0.47, 0.51, t) : 0, ss(-0.014, -0.002, y - dek)); // brzeg starej siatki (1,5 cm przy cięciu) ma obce UV — dotąd pod rękawem i kołnierzem — więc nowa skóra leży na nim, a zanurza się dalej
  return Math.max(ax > 0.22 ? 0.006 * ss(0.57, 0.615, t) : 0, 0.006 * ss(0.03, 0.045, y - dek), 0.009 * ss(1.045, 1.01, y)) - nad;
}
/** Tułów w budowie tej osoby (te same morfy co jej sylwetka), odsunięty od skóry o `od`; `modul` — kieszeń z nadajnikiem między łopatkami. */
function geometria(wz: THREE.SkinnedMesh, od: number, modul: boolean): THREE.BufferGeometry | null {
  if (!tors) return null; const T = tors, n = T.ile, P = new Float32Array(n * 3), S = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), mapa = T.kosci.map((k) => Math.max(0, wz.skeleton.bones.findIndex((b) => b.name === k)));
  for (let i = 0; i < n * 3; i++) { S[i] = P[i] = T.poz[i] / 1e4; N[i] = T.nor[i] / 127; }
  for (const [k, m] of Object.entries(T.morfy)) { const i = wz.morphTargetDictionary?.[k], w = i === undefined ? 0 : wz.morphTargetInfluences?.[i] ?? 0; if (Math.abs(w) < 1e-3) continue; const f = (w * m.skala) / 127; for (let q = 0; q < n * 3; q++) P[q] += f * m.d[q]; }
  for (let i = 0; i < n; i++) { const a = i * 3, x = S[a], y = S[a + 1]; let o = od - glebiej(x, y, S[a + 2]); if (modul && S[a + 2] < 0) { const d = Math.hypot(x / 0.034, (y - 1.455) / 0.047); o += 0.011 * (1 - ss(0.72, 1.08, d)); } for (let c = 0; c < 3; c++) P[a + c] += N[a + c] * o; U[i * 2] = T.uv[i * 2] / 65535; U[i * 2 + 1] = 1 - T.uv[i * 2 + 1] / 65535; for (let c = 0; c < 4; c++) { J[i * 4 + c] = mapa[T.j[i * 4 + c]]; W[i * 4 + c] = T.w[i * 4 + c] / (T.w[i * 4] + T.w[i * 4 + 1] + T.w[i * 4 + 2] + T.w[i * 4 + 3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aKroj", new THREE.BufferAttribute(S, 3)); g.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(T.idx, 1));
  if (modul) g.computeVertexNormals(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0), 0.8); return g;
}
/** Odległość (m) od linii kroju: > 0 — materiał, < 0 — skóra. Ta sama funkcja w shaderze (GLSL_KROJ) i w teście. */
export function krojPod(rodzaj: "bezRekawow" | "kamizelkaGps", x: number, y: number, z: number): number {
  const ax = Math.abs(x), gps = rodzaj === "kamizelkaGps", przod = ss(-0.02, 0.06, z), rx = gps ? 0.082 : 0.09, ry = (gps ? 0.085 : 0.05) + (gps ? 0.05 : 0.03) * przod, szyja = (Math.hypot(ax / rx, (y - 1.615) / ry) - 1) * Math.min(rx, ry), pacha = (gps ? 0.128 : 0.165) + (gps ? 0.11 : 0.075) * ss(gps ? 1.44 : 1.43, gps ? 1.31 : 1.33, y) - ax;
  return Math.min(szyja, pacha, gps ? y - 1.21 : 1);
}
const GLSL_KROJ = `float krojPod(vec3 p) { float ax = abs(p.x), pr = smoothstep(-0.02, 0.06, p.z);
#ifdef POD_GPS
  float rx = 0.082, ry = 0.085 + 0.05 * pr, pa = 0.128 + 0.11 * (1.0 - smoothstep(1.31, 1.44, p.y)) - ax, dl = p.y - 1.21;
#else
  float rx = 0.09, ry = 0.05 + 0.03 * pr, pa = 0.165 + 0.075 * (1.0 - smoothstep(1.33, 1.43, p.y)) - ax, dl = 1.0;
#endif
  return min(min((length(vec2(ax / rx, (p.y - 1.615) / ry)) - 1.0) * min(rx, ry), pa), dl); }`;
const mat = new Map<string, THREE.Material>();
function materialKroju(rodzaj: "bezRekawow" | "kamizelkaGps", marka: string | undefined, kolor: string, lekka: boolean): THREE.Material {
  const k = `${rodzaj}|${marka ?? ""}|${kolor}|${lekka}`, z = mat.get(k); if (z) return z; const wz = materialWarstwySpodniej(marka, kolor, lekka), m = wz.clone() as THREE.MeshStandardMaterial, pop = wz.onBeforeCompile, gps = rodzaj === "kamizelkaGps"; m.vertexColors = false; m.color.set(kolor); m.name = rodzaj; m.userData = { wspolny: true };
  m.onBeforeCompile = (sh, r) => { pop.call(wz, sh, r); const df = gps ? "#define POD_GPS\n" : ""; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aKroj; varying vec3 vKroj;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKroj = aKroj;").replace("vWs = position;", "vWs = aKroj;");
    sh.fragmentShader = df + sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vKroj;\n${GLSL_KROJ}`).replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat krD = krojPod(vKroj); if (krD < 0.0) discard;")
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
{ float kf = fwidth(krD) + 1e-5; diffuseColor.rgb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.0016 + kf, krD)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.7 + 0.03, 1.0 - smoothstep(0.0005, 0.0005 + kf, abs(krD - 0.0085))); wsH += 0.0006 * smoothstep(0.009, 0.007, krD); /* lamówka z przeszyciem */
${gps ? "  if (vKroj.z < 0.0) { float km = length(vec2(vKroj.x / 0.036, (vKroj.y - 1.455) / 0.05)); diffuseColor.rgb *= 1.0 - 0.4 * (1.0 - smoothstep(0.02, 0.02 + kf * 24.0, abs(km - 1.0))); }" : ""} }`); };
  m.customProgramCacheKey = () => `podKoszulka-${rodzaj}${lekka ? "L" : ""}`; mat.set(k, m); return m;
}
function materialBawelny(kolor: string, lekka: boolean): THREE.Material {
  const k = `baw|${kolor}|${lekka}`, z = mat.get(k); if (z) return z; const m = lekka ? new THREE.MeshLambertMaterial({ color: kolor, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: kolor, roughness: 1, metalness: 0, envMapIntensity: 0.5, side: THREE.DoubleSide }); m.name = "podkoszulek"; m.userData.wspolny = true;
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBw = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBw;").replace("#include <color_fragment>", `#include <color_fragment>
{ float pot = vBw.z > 0.03 ? smoothstep(1.0, 0.3, length(vec2(vBw.x / 0.085, (vBw.y - 1.37) / 0.15)) + 0.15 * sin(vBw.x * 61.0 + vBw.y * 37.0)) : smoothstep(1.0, 0.25, length(vec2(vBw.x / 0.1, (vBw.y - 1.33) / 0.22)) + 0.17 * sin(vBw.y * 47.0 - vBw.x * 29.0)); diffuseColor.rgb *= 1.0 - 0.17 * pot; /* przepocona bawełna: ciemniejsza plama */
  float sz = min(abs(vBw.y - 1.018), abs(vBw.y - 1.024)); diffuseColor.rgb *= 1.0 - 0.18 * (1.0 - smoothstep(0.0004, 0.0004 + fwidth(vBw.y), sz)); if (!gl_FrontFacing) diffuseColor.rgb *= 0.5; }`); }; m.customProgramCacheKey = () => `podkoszulek${lekka ? "L" : ""}`; mat.set(k, m); return m;
}
const KLUCZ = "podKoszulka3d";
/** Ubiera `p` w to, co ma pod koszulką (bez wariantów „termo” i „kompresyjna” — te robi koszulkaWRece). false — brak danych tułowia. */
export function ubierzPodKoszulke(p: Postac, o: PodKoszulka, marka: string | undefined, lekka = false): boolean {
  const ko = siatka(p, "Koszulka"), pr = siatka(p, "Przedramie"); if (!ko?.parent || !p.rig || !pr) return false; const L: THREE.SkinnedMesh[] = [], dodaj = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], wspolna: boolean, wp?: number[]) => { const s = new THREE.SkinnedMesh(g, m as THREE.Material); s.name = `odziez-${KLUCZ}`; s.userData.czesc = "Odziez"; s.userData.wszystkieLod = true; s.userData.wspolnaSiatka = wspolna; s.castShadow = !lekka; s.frustumCulled = false; s.bind(ko.skeleton, ko.bindMatrix); s.bindMode = ko.bindMode; s.position.copy(ko.position); s.quaternion.copy(ko.quaternion); s.scale.copy(ko.scale); if (wp) s.morphTargetInfluences = wp; L.push(s); return s; };
  if (o.rodzaj === "podkoszulek") { const m = materialBawelny(o.kolor, lekka); dodaj(ko.geometry, m, true, ko.morphTargetInfluences); const kl = siatka(p, "KolnierzSzyi"); if (kl) dodaj(kl.geometry, m, true, kl.morphTargetInfluences); }
  else { const sk = geometria(ko, 0, false); if (!sk) return false; const blisko = dodaj(sk, pr.material, false); delete blisko.userData.wszystkieLod; blisko.userData.goraCiala = true;
    p.rig.korzen.traverse((q) => { const z = q as THREE.SkinnedMesh; if (!z.isSkinnedMesh || z.userData.czesc !== "SkoraLod" || !z.userData.lod) return; const n = sk.getAttribute("position").count, g = sk.clone(); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute("aTkan", new THREE.BufferAttribute(new Float32Array(n * 4), 4)); const m = dodaj(g, z.material, false); delete m.userData.wszystkieLod; m.userData.lod = z.userData.lod; }); // plany dalsze: ten sam materiał co uproszczone ręce i szyja — jeden odcień skóry
 if (o.rodzaj === "bezRekawow" || o.rodzaj === "kamizelkaGps") dodaj(geometria(ko, 0.0016, o.rodzaj === "kamizelkaGps")!, materialKroju(o.rodzaj, marka, o.kolor, lekka), false); }
  zaslonCzesci(p.rig, ["Koszulka", "LacznikRekawa", "KolnierzSzyi"], KLUCZ); for (const m of L) ko.parent.add(m); ustawLod(p.g, (p.g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0); return true;
}
export const KLUCZ_POD = KLUCZ;
