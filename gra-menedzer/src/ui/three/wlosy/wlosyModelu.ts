// Karty włosów na modelach postaci w scenach 3D (mecz, szatnia, konferencja, rozmowa…) — ta sama fryzura co na portrecie
// (wlosy/karty.ts, styl z twarzParametry), w niższym poziomie szczegółu (LOD 0,35: ok. 1/3 kart, szersze), z alfą testowaną
// (bez sortowania przezroczystości — tanio na iPhonie). Krótkie fryzury zostają malowane na „czapce” modelu.
// Siatka w układzie głowy portretowej, przyczepiona do kości głowy (jak okulary w twarzModelu.ts).
import * as THREE from "three";
import { daneGlowy, kartyOsoby, kluczKart, materialOpaskiGlowy, teksturaWlosow, ustawLogoOpaskiGlowy } from "../twarz3d";
import { siatkaOpaskiGlowy, stylObjetosciowy } from "./karty";
import type { ParametryTwarzy } from "../twarzParametry";

export const LOD_SCENY = 0.35;
/** Dopasowanie układu głowy portretowej do kości głowy modelu: x_model = x_portret / S + T (twarzModelu, karty włosów, opaska). */
export const DOPAS_S = 0.9, DOPAS_T = new THREE.Vector3(0, 1.7736, 0.1379); // 2.1.20: głowa postaci 4K (oczy, nasada nosa); dawniej 0,8568 / (0,0005; 1,7764; 0,1336)
const geoOpaski = new Map<string, THREE.BufferGeometry>();
/** 2.1.13: opaska na włosy modelu — TA SAMA siatka co na portrecie (wlosy/karty.siatkaOpaskiGlowy, ten sam pas co docisk kart włosów),
 *  ten sam materiał (faktura frotte), przyczepiana do kości głowy przez przyczepDoGlowy. */
export function siatkaOpaskiModelu(rodzaj: "frotka" | "opaska", kolor: string, lekka = false, marka: string | null = null): THREE.Mesh {
  let geo = geoOpaski.get(rodzaj);
  if (!geo) {
    const d = daneGlowy(), so = siatkaOpaskiGlowy({ base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] }, rodzaj, 1);
    geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(so.base, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(so.uv, 2));
    geo.setIndex(new THREE.BufferAttribute(so.idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.userData.wspolna = true; geoOpaski.set(rodzaj, geo);
  }
  const m = new THREE.Mesh(geo, materialOpaskiGlowy(rodzaj, lekka)); (m.material as THREE.MeshStandardMaterial).color.set(kolor);
  ustawLogoOpaskiGlowy(m.material as THREE.Material, marka); // 2.1.14: logo marki butów (umowa osobista) — jak na portrecie
  m.name = "opaskaGlowy"; m.userData.czesc = "OpaskaGlowy"; m.renderOrder = 2; m.castShadow = false; return m;
}
const geometrie = new Map<string, THREE.BufferGeometry>();

/** Czy model dostanie karty włosów (wtedy „czapka” modelu ma zostać przy czaszce). */
export function maKartyWScenie(p: ParametryTwarzy): boolean { return stylObjetosciowy(p.fryzura3d); }

let texModelu: THREE.Texture | null = null;
/** 2.11.1: atlas pasm dla MeshStandardMaterial modeli w scenach — w przestrzeni sRGB (płótno jest sRGB). Wspólny atlas portretu
 *  (twarz3d.teksturaWlosow, NoColorSpace — dane dla własnego shadera portretu) dawał w scenach wyblakły, rozjaśniony kolor włosów. */
export function teksturaWlosowModelu(): THREE.Texture | null {
  if (texModelu) return texModelu;
  const z = teksturaWlosow(); if (!z) return null;
  const t = new THREE.CanvasTexture(z.image as HTMLCanvasElement); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texModelu = t; return t;
}
/** Siatka kart włosów dla modelu (null — fryzura malowana). Geometria współdzielona (pamięć), materiał własny — do zwolnienia. */
export function siatkaWlosowModelu(p: ParametryTwarzy, kolor: THREE.Color): THREE.Mesh | null {
  if (!maKartyWScenie(p)) return null;
  const tex = teksturaWlosowModelu(); if (!tex) return null;
  const geo = geometriaWlosow(p, LOD_SCENY); if (!geo) return null;
  // 2.1.20 (E2): połysk włosa — sheen (miękki pas światła na zgięciach pasm w kolorze włosa), mniej odbić otoczenia
  // (czarne włosy nie świecą szarym „lakierem”), nasady/końce z koloru wierzchołków; MeshPhysical — zgodne z WebGPU bez portu
  const mat = new THREE.MeshPhysicalMaterial({ color: kolor, map: tex, alphaTest: 0.3, alphaToCoverage: true /* MSAA: miękkie końcówki zamiast zębów */, side: THREE.DoubleSide, roughness: 0.55, metalness: 0,
    vertexColors: !!geo.getAttribute("color"), envMapIntensity: 0.25, sheen: 0.35, sheenRoughness: 0.5, sheenColor: kolor.clone().multiplyScalar(1.8) });
  mat.name = "WlosyKarty";
  const m = new THREE.Mesh(geo, mat); m.name = "wlosyKarty"; m.castShadow = false; m.receiveShadow = false; m.userData.czesc = "WlosyKarty";
  return m;
}

/** Geometria kart włosów osoby w danym poziomie szczegółu (wspólna, w pamięci podręcznej). Zbliżenie twarzy (twarzMeczu) bierze
 *  gęstość portretu (lod 1) — rzadkie, szerokie karty planu sceny z bliska wyglądają jak kolce. */
export function geometriaWlosow(p: ParametryTwarzy, lod: number): THREE.BufferGeometry | null {
  const k = kluczKart(p, lod);
  let geo = geometrie.get(k);
  if (!geo) {
    const w = kartyOsoby(p, lod); if (!w || !w.nV) return null;
    geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(w.base, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(w.uv, 2));
    // 2.1.20 (E2): głowa postaci 4K — ucho wyżej i większe niż na głowie portretu: karty z korzeniem przy uchu wisiały w powietrzu
    // obok małżowiny; trójkąty kart w strefie ucha 4K (układ portretu: środek ±0,077 / −0,011 / −0,080) odrzucone
    const ix = Array.from(w.idx), B = w.base, wUchu = (i: number) => Math.hypot((Math.abs(B[i * 3]) - 0.077) / 0.026, (B[i * 3 + 1] + 0.011) / 0.05, (B[i * 3 + 2] + 0.08) / 0.036) < 1;
    const zost: number[] = []; for (let t = 0; t < ix.length; t += 3) if (!wUchu(ix[t]) && !wUchu(ix[t + 1]) && !wUchu(ix[t + 2])) zost.push(ix[t], ix[t + 1], ix[t + 2]);
    geo.setIndex(new THREE.BufferAttribute(w.nV > 65535 ? Uint32Array.from(zost) : Uint16Array.from(zost), 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    if (w.t) { // 2.1.20 (E2): nasady ciemniejsze (cień w gęstwinie), końcówki jaśniejsze (słońce, rozjaśnienie) — kolor wierzchołków (WebGL i WebGPU)
      const c = new Float32Array(w.nV * 3);
      for (let i = 0; i < w.nV; i++) { const t = w.t[i], f = 0.5 + 0.5 * Math.min(1, t / 0.4) + 0.12 * Math.max(0, t - 0.6); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = f; }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    }
    geometrie.set(k, geo);
    if (geometrie.size > 80) { const [k0, g0] = geometrie.entries().next().value as [string, THREE.BufferGeometry]; geometrie.delete(k0); g0.dispose(); }
  }
  return geo;
}

/** Przyczepia siatkę (w układzie głowy portretowej) do kości głowy modelu: x_model = x_portret / S + T (dopasowanie z twarzModelu). */
export function przyczepDoGlowy(root: THREE.Object3D, skora: THREE.Mesh | undefined, obj: THREE.Object3D, S: number, T: THREE.Vector3): boolean {
  const glowa = root.getObjectByName("head"); if (!glowa) return false;
  obj.scale.setScalar(1 / S); obj.position.copy(T); obj.quaternion.identity();
  const sm = skora as THREE.SkinnedMesh | undefined, ik = sm?.isSkinnedMesh ? sm.skeleton.bones.indexOf(glowa as THREE.Bone) : -1;
  if (sm && ik >= 0) { obj.updateMatrix(); glowa.add(obj); sm.skeleton.boneInverses[ik].clone().multiply(sm.bindMatrix).multiply(obj.matrix).decompose(obj.position, obj.quaternion, obj.scale); }
  else { root.add(obj); root.updateMatrixWorld(true); glowa.attach(obj); }
  return true;
}
