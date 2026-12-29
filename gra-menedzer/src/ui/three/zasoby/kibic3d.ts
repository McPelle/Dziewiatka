// Kibic 3D (bliski poziom szczegółu tłumu): prosta bryła z ok. 200 trójkątów — buty, łydki, uda, biodra, tułów (kurtka/koszulka),
// ramiona, przedramiona, dłonie, szyja, głowa. Trzy pozy w jednej siatce (atrybuty): siedzi / stoi / ręce w górze — mieszane
// w shaderze tymi samymi sygnałami co sylwetki z atlasu (emocje, doping w takt, młyn, fala, latarki, sektor gości).
// Wygląd z DNA miejsca (hasz pozycji): karnacja, włosy (łysi, siwi…), czapka, spodnie, buty; góra = kolor instancji (barwy klubu,
// kurtki). Oświetlenie Lamberta z normalnymi bryły — koniec „kartonowych” sylwetek z bliska. Dalej od kamery: atlas (impostor).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLSL_STARZENIE_KIBICA } from "../../../engine/generatorStarzenia/tlo"; // generator starzenia: tłum — siwizna i łysina z wieku z DNA
import { GLSL_UBIOR, GLSL_UBIOR_DEKL, U_UBIOR, uniformyBarw } from "./ubiorKibicow";
import { KIBIC4K_DANE, KIBIC4K_N, KIBIC4K_T } from "./kibic4kDane"; // 2.1.20 (sesja 5): kibic z modelu postaci 4K // koszulka/kurtka/szalik/czapka — jak sylwetki z atlasu

type V3 = [number, number, number];
interface Czesc { cz: number; geo: () => THREE.BufferGeometry; pozy: [V3, V3, V3]; obr?: [V3, V3, V3] }
const SK = 0.84, PODLOGA = -0.56; // skala do wysokości ~1,5 m (zgodnie z sylwetkami atlasu) i poziom stóp względem punktu miejsca
/** Poziom stóp bryły względem punktu instancji (m) — sceny stawiające kibica na ziemi (menu) podnoszą instancję o −PODLOGA_KIBICA. */
export const PODLOGA_KIBICA = PODLOGA;

const box = (w: number, h: number, d: number) => () => new THREE.BoxGeometry(w, h, d);
const L = (x: number, s: number): number => x * s;
/** części (współrzędne w metrach „prawdziwego” człowieka 1,8 m, podłoga = 0, +Z = przodem do boiska) */
function czesci(): Czesc[] {
  const c: Czesc[] = [];
  for (const s of [-1, 1]) {
    c.push({ cz: 3, geo: box(0.1, 0.08, 0.26), pozy: [[L(0.1, s), 0.04, 0.45], [L(0.1, s), 0.04, 0.05], [L(0.1, s), 0.04, 0.05]] }); // but
    c.push({ cz: 2, geo: box(0.11, 0.44, 0.12), pozy: [[L(0.1, s), 0.27, 0.38], [L(0.1, s), 0.3, 0], [L(0.1, s), 0.3, 0]] }); // łydka
    c.push({ cz: 2, geo: box(0.14, 0.42, 0.15), pozy: [[L(0.1, s), 0.5, 0.17], [L(0.1, s), 0.73, 0], [L(0.1, s), 0.73, 0]], obr: [[-Math.PI / 2, 0, 0], [0, 0, 0], [0, 0, 0]] }); // udo
    c.push({ cz: 1, geo: box(0.1, 0.3, 0.11), pozy: [[L(0.26, s), 0.93, -0.06], [L(0.27, s), 1.4, 0], [L(0.36, s), 1.72, 0]], obr: [[0.15, 0, 0], [0, 0, 0], [0, 0, L(-0.35, s) * -1]] }); // ramię
    c.push({ cz: 1.1, geo: box(0.09, 0.28, 0.1), pozy: [[L(0.25, s), 0.74, 0.1], [L(0.27, s), 1.12, 0.02], [L(0.44, s), 1.98, 0.02]], obr: [[-1.35, 0, 0], [0, 0, 0], [0, 0, L(-0.3, s) * -1]] }); // przedramię
    c.push({ cz: 5, geo: box(0.08, 0.1, 0.06), pozy: [[L(0.24, s), 0.71, 0.28], [L(0.27, s), 0.93, 0.03], [L(0.49, s), 2.17, 0.02]] }); // dłoń
  }
  c.push({ cz: 2, geo: box(0.34, 0.16, 0.22), pozy: [[0, 0.5, -0.04], [0, 0.98, 0], [0, 0.98, 0]] }); // biodra
  c.push({ cz: 1.25, geo: box(0.42, 0.52, 0.25), pozy: [[0, 0.83, -0.08], [0, 1.31, 0], [0, 1.31, 0]], obr: [[-0.1, 0, 0], [0, 0, 0], [0, 0, 0]] }); // tułów
  c.push({ cz: 0, geo: box(0.1, 0.07, 0.1), pozy: [[0, 1.11, -0.11], [0, 1.6, 0], [0, 1.6, 0]] }); // szyja
  c.push({ cz: 4, geo: () => new THREE.SphereGeometry(0.115, 8, 6).scale(0.95, 1.12, 1.05), pozy: [[0, 1.24, -0.11], [0, 1.73, 0], [0, 1.73, 0.01]] }); // głowa
  return c;
}

let _geo: THREE.BufferGeometry | null = null;
/** Wspólna geometria kibica (pozy w atrybutach: position = siedzi, aP1/aN1 = stoi, aP2/aN2 = ręce w górze, aCz = część —
 *  spakowane z aLok w jeden atrybut aCzL (x = część, yz = aLok; limit 16 atrybutów wierzchołka na iOS/Androidzie/SwiftShaderze):
 *  0 szyja, 1 ramię, 1.1 przedramię, 1.25 tułów, 2 nogi i biodra, 3 buty, 4 głowa, 5 dłonie; aLok = położenie w części −0,5..0,5 — szalik, pasy). */
export function geometriaKibica3D(): THREE.BufferGeometry {
  if (_geo) return _geo;
  _geo = geometriaKibica4K() ?? geometriaKibicaBryly(); // 2.1.20 (sesja 5): kibic z modelu postaci 4K; bryły — awaryjnie
  return _geo;
}

/** Dawna bryła kibica (~200 trójkątów z pudełek) — awaryjna, gdy dane 4K się nie wczytają; też do porównań przed/po. */
export function geometriaKibicaBryly(): THREE.BufferGeometry {
  const czesciGeo: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), skala = new THREE.Vector3(SK, SK, SK);
  for (const c of czesci()) {
    const pozy = [0, 1, 2].map((k) => {
      const g = c.geo(); if (k === 0) { g.computeBoundingBox(); const bb = g.boundingBox!, ps = g.getAttribute("position"), lok = new Float32Array(ps.count * 2);
        for (let i = 0; i < ps.count; i++) { lok[i * 2] = (ps.getX(i) - bb.min.x) / Math.max(1e-6, bb.max.x - bb.min.x) - 0.5; lok[i * 2 + 1] = (ps.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y) - 0.5; }
        const czl = new Float32Array(ps.count * 3); for (let i = 0; i < ps.count; i++) { czl[i * 3] = c.cz; czl[i * 3 + 1] = lok[i * 2]; czl[i * 3 + 2] = lok[i * 2 + 1]; }
        g.setAttribute("aCzL", new THREE.BufferAttribute(czl, 3)); }
      const [x, y, z] = c.pozy[k]; const o = c.obr?.[k] ?? [0, 0, 0]; // indeksowane (pudełka: 24 wierzchołki, głowa: sfera)
      q.setFromEuler(e.set(o[0], o[1], o[2])); m.compose(new THREE.Vector3(x * SK, y * SK + PODLOGA, z * SK), q, skala); g.applyMatrix4(m); return g;
    });
    const g = pozy[0]; const n = g.getAttribute("position").count;
    g.setAttribute("aP1", pozy[1].getAttribute("position").clone()); g.setAttribute("aN1", pozy[1].getAttribute("normal").clone());
    g.setAttribute("aP2", pozy[2].getAttribute("position").clone()); g.setAttribute("aN2", pozy[2].getAttribute("normal").clone());
    void n;
    g.deleteAttribute("uv");
    czesciGeo.push(g);
  }
  const g = mergeGeometries(czesciGeo)!;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return g;
}

/** 2.1.20 (sesja 5, G5.18): kibic z bliska z modelu postaci 4K (scripts/postac4k/kibic4k.mts — ta sama anatomia co zawodnik,
 *  ~900 trójkątów, pozy z klipów gry: siedzi / stoi / ręce z szalikiem w górze). Te same atrybuty i ten sam shader co bryły. */
function geometriaKibica4K(): THREE.BufferGeometry | null {
  try {
    const bin = typeof atob === "function" ? Uint8Array.from(atob(KIBIC4K_DANE), (c) => c.charCodeAt(0)) : new Uint8Array((globalThis as unknown as { Buffer: { from(s: string, e: string): Uint8Array } }).Buffer.from(KIBIC4K_DANE, "base64"));
    const n = KIBIC4K_N, t = KIBIC4K_T, I16 = new Int16Array(bin.buffer, bin.byteOffset, n * 3 * 7), IX = new Uint16Array(bin.buffer, bin.byteOffset + n * 3 * 7 * 2, t * 3);
    const blok = (k: number, s: number) => { const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = (I16[k * n * 3 + i] / 32767) * s; return a; };
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(blok(0, 2.5), 3)); g.setAttribute("normal", new THREE.BufferAttribute(blok(1, 1), 3));
    g.setAttribute("aP1", new THREE.BufferAttribute(blok(2, 2.5), 3)); g.setAttribute("aN1", new THREE.BufferAttribute(blok(3, 1), 3));
    g.setAttribute("aP2", new THREE.BufferAttribute(blok(4, 2.5), 3)); g.setAttribute("aN2", new THREE.BufferAttribute(blok(5, 1), 3));
    g.setAttribute("aCzL", new THREE.BufferAttribute(blok(6, 6), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(IX), 1));
    try { noweDlonie(g); } catch { /* dłonie z siatki */ }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); g.userData.kibic4k = true;
    return g;
  } catch { return null; }
}

/** 2.2.0: dłonie kibica — siatka 4K po uproszczeniu miała z dłoni bryłę bez palców („szpony”). W jej miejsce dłoń z czterema palcami
 *  i kciukiem (46 trójkątów, dotąd ok. 50), ułożona w każdej pozie tak jak dawna: nadgarstek, kierunek i strona wnętrza
 *  z tych samych wierzchołków. Palce lekko zgięte do wnętrza — dłoń leży na udzie, wisi luźno albo jest uniesiona. */
function noweDlonie(g: THREE.BufferGeometry): void {
  const A = g.getAttribute("aCzL"), I = g.getIndex()!, PN = [["position", "normal"], ["aP1", "aN1"], ["aP2", "aN2"]] as const, P = PN.map(([p]) => g.getAttribute(p)), n0 = A.count;
  const zostaje: number[] = []; const dlon = (i: number) => Math.abs(A.getX(i) - 5) < 0.05;
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!v.every(dlon)) zostaje.push(...v); }
  const mapa = new Map<number, number>(), stare: number[] = []; for (const i of zostaje) if (!mapa.has(i)) { mapa.set(i, stare.length); stare.push(i); }
  const idx = zostaje.map((i) => mapa.get(i)!); const poz: number[][] = [[], [], []], nor: number[][] = [[], [], []], lok: number[] = [];
  for (const i of stare) { PN.forEach(([p, m], k) => { const a = g.getAttribute(p), b = g.getAttribute(m); poz[k].push(a.getX(i), a.getY(i), a.getZ(i)); nor[k].push(b.getX(i), b.getY(i), b.getZ(i)); }); lok.push(A.getX(i), A.getY(i), A.getZ(i)); }
  // bryły dłoni w układzie (t — ku palcom, f — ku kciukowi, w — ku wnętrzu), w długościach dłoni; [środek i pół-wymiary] na początku i końcu
  type Klin = { a: [number, number, number, number, number]; b: [number, number, number, number, number]; czolo: boolean; bez?: number[] }; // t, f, w, pół-f, pół-w; bez — ścianki niewidoczne (między palcami)
  const KL: Klin[] = [{ a: [-0.12, 0, 0, 0.15, 0.11], b: [0.55, 0, 0.01, 0.235, 0.075], czolo: false }, { a: [0.12, 0.16, 0.02, 0.09, 0.075], b: [0.56, 0.36, 0.13, 0.05, 0.05], czolo: true }];
  [0.92, 1, 0.96, 0.82].forEach((dl, k) => KL.push({ a: [0.5, 0.178 - k * 0.119, 0.01, 0.054, 0.062], b: [dl, 0.172 - k * 0.11, 0.15, 0.036, 0.042], czolo: true, bez: [...(k < 3 ? [1] : []), ...(k > 0 ? [3] : [])] }));
  for (const zn of [1, -1]) {
    const vs: number[] = []; for (let i = 0; i < n0; i++) if (dlon(i) && P[1].getX(i) * zn > 0) vs.push(i); if (vs.length < 8) throw new Error("dłoń");
    const wgY = [...vs].sort((a, b) => P[1].getY(b) - P[1].getY(a)), c4 = Math.ceil(vs.length / 5), gora = wgY.slice(0, c4), dol = wgY.slice(-c4), wgZ = [...wgY.slice(c4)].sort((a, b) => P[1].getZ(b) - P[1].getZ(a)), przod = wgZ.slice(0, c4), tyl = wgZ.slice(-c4);
    const sr = (k: number, l: number[]) => { const s = new THREE.Vector3(); for (const i of l) s.add(new THREE.Vector3(P[k].getX(i), P[k].getY(i), P[k].getZ(i))); return s.divideScalar(l.length); };
    const pierwszy = lok.length / 3;
    for (let k = 0; k < 3; k++) { const W = sr(k, gora), d = sr(k, dol).sub(W), L = 0.155, f = sr(k, przod).sub(sr(k, tyl)); d.normalize(); f.addScaledVector(d, -f.dot(d)).normalize();
      const w = new THREE.Vector3().crossVectors(d, f).multiplyScalar(zn); // wnętrze: przy opuszczonej ręce ku udu (−x dla lewej strony obrazu)
      for (const q of KL) for (const [s, kon] of [[q.a, 0], [q.b, 1]] as const) for (const [sf, sw] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const p = W.clone().addScaledVector(d, s[0] * L).addScaledVector(f, (s[1] + sf * s[3]) * L).addScaledVector(w, (s[2] + sw * s[4]) * L); poz[k].push(p.x, p.y, p.z);
        const m = f.clone().multiplyScalar(sf).addScaledVector(w, sw).addScaledVector(d, kon ? 0.5 : 0).normalize(); nor[k].push(m.x, m.y, m.z); if (k === 0) lok.push(5, 0, 0); } }
    // nawinięcie trójkątów ze znaku objętości (lewa i prawa dłoń są lustrzane)
    KL.forEach((q, j) => { const o = pierwszy + j * 8; const sciany = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].filter((_, i) => !q.bez?.includes(i)).concat((q.czolo ? [[4, 5, 6, 7]] : []));
      for (const [a, b, c, e] of sciany) for (const [x, y, z] of [[a, b, c], [a, c, e]]) { const pt = (i: number) => new THREE.Vector3().fromArray(poz[1], (o + i) * 3), A0 = pt(x), nn = pt(y).sub(A0).cross(pt(z).sub(A0)); const sm = new THREE.Vector3(); for (let i = 0; i < 8; i++) sm.add(pt(i)); sm.divideScalar(8);
        if (nn.dot(A0.clone().sub(sm)) >= 0) idx.push(o + x, o + y, o + z); else idx.push(o + x, o + z, o + y); } });
  }
  PN.forEach(([p, m], k) => { g.setAttribute(p, new THREE.BufferAttribute(new Float32Array(poz[k]), 3)); g.setAttribute(m, new THREE.BufferAttribute(new Float32Array(nor[k]), 3)); });
  g.setAttribute("aCzL", new THREE.BufferAttribute(new Float32Array(lok), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(idx), 1));
}

/** Wspólny ruch kibica (siedzi/wstaje, skoki, kołysanie, doping, fala) — ten sam co sylwetek z atlasu. Wejście: aProg (próg wstawania, < 0 = młyn), aGosc, aDna, uniformy U_KIB. */
export const GLSL_RUCH = /* glsl */ `
float mlyn = aProg < 0.0 ? 1.0 : 0.0; vGosc = aGosc;
float em = mix(uEmocje, uEmocjeG, aGosc);
float dop = mix(uDoping, uDopingG, aGosc);
float wstal = max(max(mlyn, aGosc * step(0.15, dop)), step(abs(aProg), min(1.0, em * 1.7 + uOch * 0.9) - 0.0001));
// aDna (z profilWygladu kibica): x = wygląd/odcień, y = tempo ruchu, z = nerwowość (amplituda, mikroruchy), w = styl reakcji
float ind = aDna.x; vInd = ind;
float fz = aDna.x * 37.0 + aDna.w * 11.0;
float amp = 0.45 + aDna.z * 1.0, tem = aDna.y;
float rytm = max(0.0, sin(6.28318 * uTakt * uCzas + aGosc * 1.3 + aDna.w * 0.5 - 0.25)); // każdy trochę inaczej trafia w takt
float skok = mlyn * max(0.0, sin(uCzas * 6.5 * tem + fz)) * 0.28 * amp * (1.0 - dop * 0.7) + (mlyn + wstal * 0.5) * dop * rytm * 0.26 * amp
  + wstal * step(0.6, em) * max(0.0, sin(uCzas * 9.0 * tem + fz * 1.7)) * 0.45 * em * amp;
float kol = sin(uCzas * (0.7 + ind) + fz) * (0.02 + 0.05 * wstal * em + 0.04 * mlyn) * (0.5 + ind) + dop * 0.05 * sin(3.14159 * uTakt * uCzas + aGosc) * (mlyn + wstal)
  + uGwizdy * 0.02 * sin(uCzas * 17.0 + fz) + aDna.z * 0.012 * sin(uCzas * (2.0 + aDna.y * 3.0) + fz); // nerwowi się wiercą
vLat = uLatarki * step(fract(ind * 5.3), 0.33);
`;

const U_LOD = { value: 0 };
/**
 * Materiał kibica 3D. `U` = wspólne uniformy ruchu tłumu (U_KIB ze stadionu). Instancje dalej niż `uLod` m od kamery są
 * zwijane (rysuje je impostor z atlasu). Uniform `lod` ustawiać w onBeforeRender siatki.
 */
/** `noc` (stadion, sesja 7): nocne rozproszone światło jupiterów na trybunie — te same uniformy co sylwetki z atlasu (stadion3d:
 *  U_NOC_WYS, U_ROZBLASK), żeby bliski kibic 3D i daleka sylwetka tej samej osoby miały nocą tę samą jasność. */
export function materialKibica3D(U: Record<string, { value: number }>, barwy: Record<string, THREE.IUniform> = uniformyBarw("#c8102e", "#ffffff"), noc?: { uNocWys: { value: number }; uRozbl: { value: number }; realny?: boolean }): { mat: THREE.MeshLambertMaterial; lod: { value: number } } {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    for (const k of Object.keys(U)) sh.uniforms[k] = U[k];
    sh.uniforms.uNocWys3 = noc?.uNocWys ?? { value: 0 }; sh.uniforms.uRozbl3 = noc?.uRozbl ?? { value: 0 };
    sh.uniforms.uLod = U_LOD; sh.uniforms.uZima = U_UBIOR.uZima; sh.uniforms.uCzapki = U_UBIOR.uCzapki; sh.uniforms.uLato = U_UBIOR.uLato; Object.assign(sh.uniforms, barwy);
    const un = Object.keys(U).map((k) => `uniform float ${k};`).join(" ");
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
// limit 16 atrybutów wierzchołka (iPhone, część Androidów, SwiftShader): position, normal, instanceMatrix ×4, instanceColor,
// aPG (próg + sektor gości), aDna, aP1, aN1, aP2, aN2, aCzL (część + położenie w części), aKurtka = 15
attribute vec2 aPG; attribute vec4 aDna; attribute vec3 aP1; attribute vec3 aN1; attribute vec3 aP2; attribute vec3 aN2; attribute vec3 aCzL; attribute vec3 aKurtka;
#define aProg aPG.x
#define aGosc aPG.y
${un} uniform float uLod; uniform float uZima; uniform float uCzapki; uniform float uLato; varying float vBok; varying float vYw3; varying float vInd; varying float vLat; varying float vGosc; flat varying float vCz; varying vec3 vNl; varying float vDna; varying float vYl; varying float vMlyn; varying vec3 vKurtka; varying vec2 vLok; // vCz bez przejść (flat): na styku szyi z głową przejście 0 → 4 malowało trójkąty kolorem spodni i butów`)
      .replace("#include <beginnormal_vertex>", `${GLSL_RUCH}
// ręce w górze: przy wielkich emocjach (gol), w młynie w takt dopingu, przy latarkach telefonów (nie wszyscy)
float rece = clamp(wstal * smoothstep(0.55, 0.85, em) * step(0.3, aDna.w) + (mlyn + wstal * 0.4) * dop * rytm * step(0.45, fract(ind * 3.7)) + vLat, 0.0, 1.0);
vec3 objectNormal = normalize(mix(mix(normal, aN1, wstal), aN2, rece * wstal));
// szyja i spód żuchwy (siatka 4K): normalne w dół / w głąb — tylko światło otoczenia (sine) dawało poszarpaną ciemną plamę pod
// brodą; normalna odchylona ku górze i do przodu — szyja oświetlona jak twarz
if (aCzL.x < 0.5 || (aCzL.x > 3.5 && aCzL.x < 4.5 && aCzL.z < -0.15)) objectNormal = normalize(objectNormal + vec3(0.0, 0.9, 0.6));
vCz = aCzL.x; vNl = objectNormal; vMlyn = mlyn; vKurtka = aKurtka; vLok = aCzL.yz;`)
      .replace("#include <begin_vertex>", `vec3 transformed = mix(mix(position, aP1, wstal), aP2, rece * wstal);
// zimą ręka w rękawie kurtki: siatka 4K ma cienką rękę spod bufki krótkiego rękawa — w kurtce (ten sam próg co kurtkaKibica
// w ubiorKibicow) ręka grubsza o warstwę ocieplenia, równo od barku do nadgarstka
if (aCzL.x > 1.05 && aCzL.x < 1.2) { float kurtV = step(fract(ind * 11.17 + 0.37), min(1.0, uZima * 1.06) - 0.12 * mlyn * (1.0 - uZima)); transformed += objectNormal * 0.014 * kurtV; }
vYl = transformed.y; vBok = position.x + 0.0125; // bok głowy (oczy, usta)
// 2.2.0: czapka ma grubość materiału — wierzchołki głowy w strefie czapki odsunięte (włosy są pod nią, niżej tylko z boków i z tyłu);
// szalik — zwój na szyi i karku. Te same progi z DNA co kolory we fragmencie
#ifdef USE_INSTANCING
{ vec4 wpD = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vDna = fract(sin(dot(floor(wpD.xz * 2.0), vec2(12.9898, 78.233)) + ind * 78.1 + aDna.w * 37.7) * 43758.5453); // 2.2.0: też z DNA osoby — sąsiedzi z jednej kratki 0,5 m mieli te same włosy, karnację i spodnie
  float zimV = step(fract(ind * 7.31 + 0.13), uCzapki), daszV = (1.0 - zimV) * step(fract(vDna * 13.7 + 0.31), uLato > 0.5 ? 0.32 : 0.1);
  if (aCzL.x > 3.5 && aCzL.x < 4.5) { float strefa = max(step(0.16, aCzL.z), step(aCzL.y, -0.1) * step(-0.02, aCzL.z));
    transformed += objectNormal * strefa * (0.013 * zimV + 0.007 * daszV) + vec3(0.0, 0.012, 0.0) * zimV * step(0.38, aCzL.z); }
  float szalV = step(fract(ind * 5.71 + 0.11), mix(0.07, 0.36, uZima) + mlyn * 0.3);
  if (aCzL.x < 0.5) transformed += objectNormal * 0.024 * szalV; else if (aCzL.x > 1.2 && aCzL.x < 1.5) transformed += objectNormal * 0.014 * szalV * step(0.38, aCzL.z) * step(abs(aCzL.y), 0.22); }
#endif
${noc?.realny ? `// pokrycie trybun (sesja 7): model kibica ma 1,5 m (skala atlasu sprzed poprawki) — na krzesełku czubek głowy 0,57 m nad siedziskiem,
// barki poniżej oparcia (0,85 m); dorosły 1,79 m: siedzący ~0,75–0,9 m od siedziska do czubka głowy, barki ~0,5 m. Skala od siedziska
// (siedzi) / od stóp (stoi), żeby nie zapadał się w krzesełko ani stopień.
{ float pv = mix(-0.02, -0.56, wstal); vec3 skR = mix(vec3(1.08, 1.28, 1.08), vec3(1.06, 1.19, 1.06), wstal);
  transformed = vec3(transformed.x * skR.x, (transformed.y - pv) * skR.y + pv, transformed.z * skR.z); }` : ""}
transformed.x += kol * (transformed.y + 0.5);
transformed.y += skok;
#ifdef USE_INSTANCING
vec4 wpK = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vYw3 = wpK.y;
float dK = abs(mod(atan(wpK.x, wpK.z) - uCzas * 1.1 + 3.14159, 6.28318) - 3.14159);
float fala = uFala * smoothstep(0.5, 0.0, dK); transformed.y += fala * (0.45 + 0.4 * (1.0 - wstal));
if (uLod > 0.0 && distance(wpK.xyz, cameraPosition) > uLod * (0.8 + 0.4 * aDna.x)) transformed = vec3(0.0); // dalej: impostor z atlasu (granica rozmyta per kibic — bez widocznego szwu)
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uNocWys3; uniform float uRozbl3; uniform float uLato; varying float vYw3; varying float vBok;\nvarying float vInd; varying float vLat; varying float vGosc; flat varying float vCz; varying vec3 vNl; varying float vDna; varying float vYl; varying float vMlyn; varying vec3 vKurtka; varying vec2 vLok;\nvec3 lin(vec3 c) { return pow(c, vec3(2.2)); }\n" + GLSL_STARZENIE_KIBICA + GLSL_UBIOR_DEKL + GLSL_UBIOR)
      .replace("#include <color_fragment>", `#include <color_fragment>
// wygląd z DNA miejsca
float d1 = vDna, d2 = fract(vDna * 7.13 + vInd), d3 = fract(vDna * 13.7 + 0.31), d4 = fract(vInd * 5.9 + vDna * 3.1);
vec3 skora = lin(d1 < 0.36 ? vec3(0.96, 0.8, 0.69) : d1 < 0.74 ? vec3(0.9, 0.72, 0.58) : d1 < 0.97 ? vec3(0.8, 0.6, 0.46) : d1 < 0.99 ? vec3(0.62, 0.44, 0.32) : vec3(0.42, 0.29, 0.21)); // karnacja polskich trybun (engine/karnacja.ts): jasne, rzadko śniadsze, pojedynczo ciemne
vec3 wlosy = lin(d2 < 0.28 ? vec3(0.08, 0.07, 0.06) : d2 < 0.55 ? vec3(0.22, 0.15, 0.1) : d2 < 0.7 ? vec3(0.42, 0.3, 0.18) : d2 < 0.8 ? vec3(0.75, 0.62, 0.4) : d2 < 0.9 ? vec3(0.62, 0.62, 0.6) : skora * 1.0);
// generator starzenia (engine/generatorStarzenia/tlo.ts): wiek z DNA kibica (vInd = ułamek DNA, ten sam co budowaGra.osobaTla) —
// siwienie i łysina rosną z wiekiem; dzieci i młodzież bez zmian
float wkK = wiekKibica(vInd); vec2 stK = starzenieKibica(wkK, d2);
if (d2 >= 0.8 && wkK < 40.0) wlosy = lin(d2 < 0.9 ? vec3(0.3, 0.2, 0.12) : vec3(0.14, 0.1, 0.07)); // siwe i łyse warianty palety tylko u starszych
wlosy = mix(wlosy, lin(vec3(0.66, 0.65, 0.63)), stK.x * 0.9);
if (stK.y > 0.5) wlosy = skora * 0.97;
// czapki: zimowe z mechanizmu pogody (U_UBIOR.uCzapki — ten sam próg z DNA co w atlasie) + przez cały rok czapki z daszkiem
bool zimowa = czapkaKibica(vInd) > 0.5;
bool czapka = zimowa || d3 < (uLato > 0.5 ? 0.32 : 0.1); // 2.1.27 (G58): latem na plaży czapki z daszkiem u ok. 1/3 (MODEL)
vec3 kolCzapki = zimowa ? kolorCzapki(vInd, vGosc) : d3 < 0.05 ? barwa1(vGosc) : lin(vec3(0.12, 0.13, 0.15));
float kurtka = kurtkaKibica(vInd, vMlyn), szal = szalikKibica(vInd, vMlyn);
vec3 tulow = mix(vColor, vKurtka, kurtka) * (0.9 + 0.2 * d4);
vec3 spodnie = lin(d4 < 0.45 ? vec3(0.2, 0.27, 0.42) : d4 < 0.75 ? vec3(0.09, 0.09, 0.1) : d4 < 0.9 ? vec3(0.32, 0.33, 0.35) : vec3(0.55, 0.48, 0.36));
vec3 buty = (uLato > 0.5 && d3 > 0.55) ? skora * 0.95 : d2 > 0.6 ? lin(vec3(0.85)) : lin(vec3(0.08)); // 2.1.27 (G58): latem część w klapkach / boso (MODEL)
vec3 c = vColor; // góra: koszulka/kurtka (barwy klubu, sektor gości)
if (vCz < 0.5) c = szal > 0.5 ? kolorSzalika(0.75, vGosc) * 0.92 : skora; // szyja owinięta szalikiem — jednolity zwój (prążki na kilku trójkątach szyi dawały poszarpane ciemne plamy pod brodą)
else if (vCz < 1.05) c = tulow; // ramię (rękaw)
else if (vCz < 1.2) c = kurtka > 0.5 ? tulow : skora; // przedramię: rękaw kurtki albo goła ręka w koszulce
else if (vCz < 1.5) { c = tulow; // tułów: koszulka/kurtka; szalik na szyi — pas u góry i u części zwisające końce
  float pas = step(0.4, vLok.y) * step(abs(vLok.x), 0.2), konce = step(0.5, fract(vInd * 2.31)) * step(abs(vLok.x - 0.12), 0.055) * step(-0.12, vLok.y) * step(0.3, vNl.z); // końce tylko z przodu
  if (szal > 0.5 && max(pas, konce) > 0.5) c = kolorSzalika(pas > 0.5 ? vLok.x * 5.0 : vLok.y * 6.0, vGosc); }
else if (vCz < 2.5) c = (uLato > 0.5 && d4 < 0.7 && vLok.y < 0.02) ? skora : spodnie; // 2.1.27 (G58): latem szorty — goła łydka poniżej kolana u ok. 70% (MODEL)
else if (vCz < 3.5) c = buty;
else if (vCz < 4.5) { // głowa: włosy z tyłu i na czubku (albo czapka), twarz z przodu
  // 2.1.20: głowa z modelu 4K — włosy z położenia w spoczynku (vLok: x = przód/tył, y = wysokość w głowie): czubek i tył od
  // linii uszu; dawna reguła z normalnej (kula) malowała łaty na twarzy przy odchylonej głowie
  float wl = step(0.18, vLok.y) + step(vLok.x, -0.12) * step(-0.18, vLok.y) + step(vLok.x, 0.03) * step(0.02, vLok.y); // 2.2.0: też nad uchem (bok głowy), nie tylko czubek i potylica
  c = mix(skora, wlosy, clamp(wl, 0.0, 1.0));
  // twarz: oczy, brwi i usta z położenia w głowie (przód) — z bliska twarz nie jest gładką bryłą
  if (vLok.x > 0.12 && wl < 0.5) { float bx = abs(vBok), ey = vLok.y; vec2 o1 = vec2((bx - 0.026) / 0.0125, (ey - 0.05) / 0.03);
    if (dot(o1, o1) < 1.0) c = length(vec2(o1.x * 1.9, o1.y)) < 0.85 ? lin(vec3(0.13, 0.1, 0.08)) : lin(vec3(0.74, 0.72, 0.69));
    else if (abs(bx - 0.027) < 0.017 && abs(ey - 0.125) < 0.013) c = mix(wlosy, skora, 0.25);
    else if (bx < 0.021 && abs(ey + 0.24) < 0.014) c = skora * vec3(0.66, 0.5, 0.48); }
  // 2.2.0: czapka zachodzi na czoło i potylicę; pod nią włosy widać tylko z boków i z tyłu (nigdy przez materiał)
  if (czapka && max(step(0.16, vLok.y), step(vLok.x, -0.1) * step(-0.02, vLok.y)) > 0.5) c = kolCzapki * (zimowa && vLok.y < 0.24 && vLok.x > -0.1 ? 0.82 : 1.0); // wywinięty brzeg
  // czapka = ta sama strefa co włosy (z położenia w spoczynku: nad brwiami, z tyłu od linii uszu). Dawna reguła z normalnej
  // (vNl.y > −0,1 — półkula kuli z brył 2.1.8) na głowie 4K (G5.18) malowała w kolorze czapki trójkąty oczodołów, nosa i brody
  if (zimowa && vNl.y > 0.85 && step(0.4, fract(vInd * 9.3)) > 0.5) c = barwa2(vGosc) * 0.5 + 0.45; // pompon
} else c = skora; // dłonie
c *= (0.72 + 0.28 * clamp((vYl + 0.56) / 1.3, 0.0, 1.0)) * 1.12; // okluzja: nogi i dół sylwetki w cieniu rzędu przed nimi
diffuseColor.rgb = c;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * vLat * step(4.5, vCz) * 3.0; // latarka telefonu w uniesionej dłoni\n" +
        // sesja 7: nocne światło trybuny jak u sylwetek z atlasu (stadion3d: dolne rzędy jaśniej, górny poziom ok. 0,45)
        "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.96, 0.9) * uRozbl3 * uNocWys3 * mix(0.45, 1.0, 1.0 - smoothstep(3.0, 24.0, vYw3));");
  };
  m.customProgramCacheKey = () => "kibic3d" + (noc?.realny ? "R" : "");
  return { mat: m, lod: U_LOD };
}
