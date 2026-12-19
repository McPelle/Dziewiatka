// Karty włosów na modelach postaci w scenach 3D (mecz, szatnia, konferencja, rozmowa…) — ta sama fryzura co na portrecie
// (wlosy/karty.ts, styl z twarzParametry), w niższym poziomie szczegółu (LOD 0,35: ok. 1/3 kart, szersze), z alfą testowaną
// (bez sortowania przezroczystości — tanio na iPhonie). Krótkie fryzury zostają malowane na „czapce” modelu.
// Siatka w układzie głowy portretowej, przyczepiona do kości głowy (jak okulary w twarzModelu.ts).
import * as THREE from "three";
import { kartyOsoby, kluczKart, teksturaWlosow } from "../twarz3d";
import { stylObjetosciowy } from "./karty";
import type { ParametryTwarzy } from "../twarzParametry";

export const LOD_SCENY = 0.35;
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
  const mat = new THREE.MeshStandardMaterial({ color: kolor, map: tex, alphaTest: 0.3, alphaToCoverage: true /* MSAA: miękkie końcówki zamiast zębów */, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 });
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
    geo.setIndex(new THREE.BufferAttribute(w.idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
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
