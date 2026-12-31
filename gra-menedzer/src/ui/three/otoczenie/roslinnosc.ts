// Drzewa: impostory z atlasu Blendera (brzoza, klon, wierzba, sosna, świerk) jako JEDNA siatka instancji dla wszystkich
// gatunków; gatunki pochodne przez skalę i proporcje (lipa, dąb, topola włoska, wierzba głowiasta, drzewa owocowe).
// Pora roku liczona w shaderze per instancja: przebarwienie jesienne (kolor liści zależny od gatunku), opadanie liści
// (piksele liści odrzucane — zostają pień i gałęzie), kwitnące sady w maju, śnieg na iglakach. Tuje — własna bryła.
import * as THREE from "three";
import { DRZEWA_ATLAS, DRZEWA_GATUNKI } from "../zasoby/otoczenie";
import type { Drzewo, Gatunek } from "./plan";
import type { Warunki } from "./pora";
import { hp, wybierz } from "./los";
import { Bryly, K } from "./bryly";
import { materialBryl, type UniformyOtoczenia } from "./materialy";

const NK = DRZEWA_GATUNKI.length;
const KAF = (g: string) => DRZEWA_GATUNKI.map((n, i) => (n.startsWith(g) ? i : -1)).filter((i) => i >= 0);
interface Gat { kafle: number[]; wys: number; sx: number; iglaste: boolean; jesien: string[] }
const GAT: Record<Exclude<Gatunek, "tuja">, Gat> = {
  brzoza: { kafle: KAF("brzoza"), wys: 15, sx: 1, iglaste: false, jesien: ["#c8a83a", "#bc9c36", "#8a9a40"] },
  klon: { kafle: KAF("klon"), wys: 12, sx: 1, iglaste: false, jesien: ["#c8702c", "#b04a2a", "#c89038", "#8a8a3a"] },
  lipa: { kafle: KAF("klon"), wys: 15, sx: 1.08, iglaste: false, jesien: ["#b89a38", "#a8903a", "#8a8a3c"] },
  dab: { kafle: KAF("klon"), wys: 16, sx: 1.2, iglaste: false, jesien: ["#9a6a2a", "#a87a34", "#8a5a28"] },
  topola: { kafle: KAF("klon"), wys: 22, sx: 0.42, iglaste: false, jesien: ["#bca83a", "#a89a3c"] },
  wierzba: { kafle: KAF("wierzba"), wys: 11, sx: 1.05, iglaste: false, jesien: ["#a8a848", "#9a9a44"] },
  glowiasta: { kafle: KAF("wierzba"), wys: 6.5, sx: 1.15, iglaste: false, jesien: ["#a8a448"] },
  sosna: { kafle: KAF("sosna"), wys: 17, sx: 1, iglaste: true, jesien: [] },
  swierk: { kafle: KAF("swierk"), wys: 18, sx: 1, iglaste: true, jesien: [] },
  owocowe: { kafle: KAF("klon"), wys: 5.2, sx: 1.2, iglaste: false, jesien: ["#d0a040", "#c87a30", "#b8a040"] },
};

let _tex: THREE.Texture | null = null;
/** przyciemnienie i nasycenie koron w świetle dnia (atlas jest jasny; wzór: zdjęcia stadionów z lotu ptaka — ŁKS, Nowy Sącz, Zielona Góra; wartości MODEL) */
export const BARWA_DRZEW: [number, number, number] = [0.42, 0.5, 0.3];
function materialDrzew(w: Warunki, u: UniformyOtoczenia): THREE.MeshBasicMaterial {
  if (!_tex) { _tex = new THREE.TextureLoader().load(DRZEWA_ATLAS); _tex.colorSpace = THREE.SRGBColorSpace; }
  const jas = 1 - w.ciemno * 0.72;
  const m = new THREE.MeshBasicMaterial({ map: _tex, alphaTest: 0.42, side: THREE.DoubleSide, color: new THREE.Color(...BARWA_DRZEW).multiplyScalar(jas) });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSnieg = u.uSnieg;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aKafel; attribute vec3 aTint; attribute vec2 aSez; attribute float aKorona; varying vec3 vTint; varying vec2 vSez; varying float vKorona; varying vec2 vUvK;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + aKafel) / ${NK}.0; vTint = aTint; vSez = aSez; vKorona = aKorona; vUvK = uv;`)
      // widok z góry (kamera wysoko nad drzewem): zwarta pozioma korona zamiast gwiazdy z dwóch płaszczyzn; z boku korona ma rozmiar 0
      .replace("#include <begin_vertex>", `#include <begin_vertex>
{ vec3 nD = (modelMatrix * instanceMatrix * vec4(0.0, 0.7, 0.0, 1.0)).xyz; float zG = smoothstep(0.55, 0.8, normalize(cameraPosition - nD).y);
  if (aKorona > 0.5) transformed.xz *= step(0.02, zG) * (0.5 + 0.5 * zG); else transformed.y *= 1.0 - 0.34 * zG; }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uSnieg; varying vec3 vTint; varying vec2 vSez; varying float vKorona; varying vec2 vUvK;\nfloat h21d(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }")
      .replace("#include <map_fragment>", `vec4 tx = texture2D(map, vMapUv);
if (vKorona > 0.5) { // korona z góry: nierówny brzeg, kępy liści z tego samego atlasu, jaśniejsza od słońca
  vec2 kp = vUvK * 2.0 - 1.0; float kt = atan(kp.y, kp.x), kr = length(kp), kb = 0.8 + 0.09 * sin(kt * 5.0 + vTint.r * 40.0) + 0.06 * sin(kt * 11.0 + vMapUv.x * 90.0); if (kr > kb) discard;
  float kn = h21d(floor(vUvK * 9.0) + floor(vMapUv.x * 5.0)); vec4 tk = texture2D(map, vec2((floor(vMapUv.x * ${NK}.0) + 0.36 + 0.28 * fract(vUvK.x * 2.0 + kn)) / ${NK}.0, 0.5 + 0.22 * fract(vUvK.y * 2.0 + kn)));
  vec3 kl = tk.a > 0.5 ? tk.rgb : vec3(0.1, 0.17, 0.05); tx = vec4(kl * (0.8 + 0.3 * kn) * (1.12 - 0.45 * kr * kr) * (1.0 + 0.22 * (kp.x - kp.y) * 0.7), 1.0);
}
float lisc = smoothstep(0.012, 0.05, tx.g - max(tx.r, tx.b * 0.97));
float hh = h21d(floor(vMapUv * vec2(${NK * 256}.0, 256.0) / 3.0));
if (lisc > 0.4 && hh < vSez.x) discard;
float lum = dot(tx.rgb, vec3(0.3, 0.59, 0.11));
tx.rgb = mix(tx.rgb, vTint * (0.45 + lum * 1.3), lisc * vSez.y);
tx.rgb = mix(tx.rgb, vec3(0.92, 0.94, 0.97), uSnieg * lisc * step(0.5, h21d(floor(vMapUv * vec2(${NK * 256}.0, 256.0) / 5.0) + 3.1)) * 0.85);
diffuseColor *= tx;`);
  };
  m.customProgramCacheKey = () => "otoczenie-drzewa-korona";
  return m;
}

/** Dwie skrzyżowane płaszczyzny 1×1 (podstawa w 0) i pozioma korona na 0,62 wysokości (aKorona = 1, widoczna tylko z góry). */
function geoImpostora(): THREE.BufferGeometry {
  const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2), c = new THREE.PlaneGeometry(0.92, 0.92).rotateX(-Math.PI / 2).translate(0, 0.62, 0);
  const g = new THREE.BufferGeometry(), cz = [a, b, c], el = (n: string) => cz.flatMap((x) => [...(x.getAttribute(n).array as Float32Array)]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(el("position"), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(el("uv"), 2));
  g.setAttribute("aKorona", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], 1)); g.setIndex(cz.flatMap((x, k) => Array.from(x.getIndex()!.array as Uint16Array, (i) => i + 4 * k)));
  for (const x of cz) x.dispose(); return g;
}

/** Wszystkie drzewa planu: siatka instancji impostorów + bryły tui. */
export function zbudujDrzewa(drzewa: Drzewo[], w: Warunki, u: UniformyOtoczenia): THREE.Object3D[] {
  const wyn: THREE.Object3D[] = [];
  const zwykle = drzewa.filter((d) => d.g !== "tuja"), tuje = drzewa.filter((d) => d.g === "tuja");
  if (zwykle.length) {
    const n = zwykle.length, geo = geoImpostora();
    const kafel = new Float32Array(n), tint = new Float32Array(n * 3), sez = new Float32Array(n * 2);
    const im = new THREE.InstancedMesh(geo, materialDrzew(w, u), n);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), osY = new THREE.Vector3(0, 1, 0);
    zwykle.forEach((t, i) => {
      const g = GAT[t.g as Exclude<Gatunek, "tuja">] ?? GAT.klon, h1 = hp(t.x, t.z, 11), h2 = hp(t.z, t.x, 12), h3 = hp(t.x + 1, t.z, 13);
      kafel[i] = g.kafle[Math.floor(h2 * g.kafle.length)] ?? 0;
      const H = g.wys * t.s; q.setFromAxisAngle(osY, h1 * 6.283); mtx.compose(v.set(t.x, 0, t.z), q, sc.set(H * g.sx, H, H * g.sx)); im.setMatrixAt(i, mtx);
      let tk = K("#ffffff"), sila = 0, goly = 0;
      if (!g.iglaste) {
        const opoz = (h3 - 0.5) * 0.35; // drzewa przebarwiają się i gubią liście w różnym tempie
        goly = Math.max(0, Math.min(0.72, 1 - w.liscie + opoz * (w.liscie < 1 ? 1 : 0)));
        if (t.g === "dab" && w.liscie < 0.3) goly = Math.min(goly, 0.55); // dęby długo trzymają suche liście
        const js = Math.max(0, Math.min(1, w.jesien + opoz));
        if (js > 0) { tk = K(wybierz(g.jesien, h1)); sila = 0.12 + js * 0.6; }
        else if ((t.g === "wierzba" || t.g === "glowiasta") && w.liscie > 0.5) { tk = K("#5a7a38"); sila = 0.35; }
        if (w.liscie < 0.35) { tk = K(t.g === "dab" ? "#7a6040" : t.g === "brzoza" ? "#8a7a6a" : "#5e5248"); sila = 0.92; }
        if (t.g === "owocowe" && w.kwiaty > 0) { tk = K(h1 < 0.7 ? "#f4f0ee" : "#f4c8d8"); sila = w.kwiaty * 0.85; }
        else if (w.miesiac === 4 && sila === 0) { tk = K("#a8d060"); sila = 0.35; }
      } else if (w.pora === "zima") { tk = K("#2f4a30"); sila = 0.25; }
      tint[i * 3] = tk.r; tint[i * 3 + 1] = tk.g; tint[i * 3 + 2] = tk.b; sez[i * 2] = goly; sez[i * 2 + 1] = sila;
    });
    geo.setAttribute("aKafel", new THREE.InstancedBufferAttribute(kafel, 1)); geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3)); geo.setAttribute("aSez", new THREE.InstancedBufferAttribute(sez, 2));
    im.computeBoundingSphere(); im.name = "drzewa"; wyn.push(im);
  }
  if (tuje.length) {
    const B = new Bryly(), k1 = K("#2c4f2c"), k2 = K("#365e33");
    B.walec(0, 0, 0, 0.12, 0.12, 0.4, 5, K("#5a4030")); B.walec(0, 0.3, 0, 0.55, 0.42, 1.4, 7, k1, false); B.walec(0, 1.7, 0, 0.42, 0.0, 1.5, 7, k2, false);
    const im = new THREE.InstancedMesh(B.geometria(), materialBryl(u), tuje.length), m = new THREE.Matrix4();
    tuje.forEach((t, i) => { const s = t.s; im.setMatrixAt(i, m.makeScale(s, s * (0.9 + hp(t.x, t.z, 3) * 0.5), s).setPosition(t.x, 0, t.z)); });
    im.computeBoundingSphere(); im.name = "tuje"; wyn.push(im);
  }
  return wyn;
}
