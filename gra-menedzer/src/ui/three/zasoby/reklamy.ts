// Bandy reklamowe z atlasu wygenerowanego skryptem scripts/generatory/reklamy.py: każda fikcyjna marka (SPONSORZY_NAZWY)
// ma własny projekt — paletę, znak graficzny branży, krój i układ. Dla nazw spoza atlasu funkcje zwracają null/false
// (wtedy zostaje dotychczasowy napis rysowany w canvasie).
import * as THREE from "three";
import { REKLAMY_ATLAS, REKLAMY_H, REKLAMY_INDEKS, REKLAMY_KOL, REKLAMY_W, REKLAMY_WIER } from "./reklamyDane";

let _atlas: THREE.Texture | null = null;
function atlas(): THREE.Texture {
  if (!_atlas) { _atlas = new THREE.TextureLoader().load(REKLAMY_ATLAS); _atlas.colorSpace = THREE.SRGBColorSpace; _atlas.anisotropy = 8; _atlas.generateMipmaps = true; }
  return _atlas;
}
const slot = (nazwa: string): number | undefined => REKLAMY_INDEKS[nazwa] ?? REKLAMY_INDEKS[Object.keys(REKLAMY_INDEKS).find((k) => k.toLowerCase() === nazwa.toLowerCase()) ?? ""];

/** Czy marka ma zaprojektowaną tablicę. */
export const maReklame = (nazwa: string) => slot(nazwa) != null;

/** Tekstura jednej tablicy (wycinek atlasu — wspólny obraz w pamięci GPU, osobne przesunięcie UV). null = brak w atlasie. */
export function teksturaReklamy(nazwa: string): THREE.Texture | null {
  const i = slot(nazwa); if (i == null) return null;
  const t = atlas().clone(); // clone dzieli źródło obrazu (jedno wysłanie do GPU)
  t.repeat.set(1 / REKLAMY_KOL, 1 / REKLAMY_WIER);
  t.offset.set((i % REKLAMY_KOL) / REKLAMY_KOL, 1 - (Math.floor(i / REKLAMY_KOL) + 1) / REKLAMY_WIER);
  // margines pół teksela przeciw przeciekaniu sąsiednich tablic przy mipmapach
  t.offset.x += 0.5 / (REKLAMY_W * REKLAMY_KOL); t.repeat.x -= 1 / (REKLAMY_W * REKLAMY_KOL);
  t.offset.y += 0.5 / (REKLAMY_H * REKLAMY_WIER); t.repeat.y -= 1 / (REKLAMY_H * REKLAMY_WIER);
  t.needsUpdate = true;
  return t;
}

/** Materiał bandy: drukowany baner (lekko satynowy) albo ekran LED (świeci, siatka diod liczona w shaderze). */
export function materialBandy(nazwa: string, led = false): THREE.MeshStandardMaterial | null {
  const t = teksturaReklamy(nazwa); if (!t) return null;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: led ? 0.35 : 0.55, metalness: 0 });
  if (led) {
    m.emissive.set(0xffffff); m.emissiveMap = t; m.emissiveIntensity = 0.6;
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
#ifdef USE_EMISSIVEMAP
{ vec2 px = fract(vEmissiveMapUv * vec2(${REKLAMY_W * REKLAMY_KOL}.0, ${REKLAMY_H * REKLAMY_WIER}.0) * 0.5);
  float dioda = smoothstep(0.5, 0.3, length(px - 0.5)); totalEmissiveRadiance *= 0.45 + 0.75 * dioda; diffuseColor.rgb *= 0.6 + 0.4 * dioda; }
#endif`);
    };
    m.customProgramCacheKey = () => "banda-led";
  }
  return m;
}

let _obraz: HTMLImageElement | null = null; let _gotowy = false;
/** Wczytuje atlas jako obraz (do rysowania w canvasie, np. przewijany pas LED). Wołać wcześnie, np. przy wejściu na mecz. */
export function zaladujReklamy(): Promise<void> {
  if (typeof Image === "undefined") return Promise.resolve();
  if (!_obraz) { _obraz = new Image(); _obraz.src = REKLAMY_ATLAS; }
  return _gotowy ? Promise.resolve() : new Promise((ok) => { _obraz!.onload = () => { _gotowy = true; ok(); }; _obraz!.onerror = () => ok(); if (_obraz!.complete && _obraz!.naturalWidth) { _gotowy = true; ok(); } });
}
/** Rysuje tablicę w canvasie (prostokąt x,y,w,h). false = brak w atlasie albo atlas jeszcze się nie wczytał (wtedy rysuj napis). */
export function rysujReklame(g: CanvasRenderingContext2D, nazwa: string, x: number, y: number, w: number, h: number): boolean {
  const i = slot(nazwa); if (i == null) return false;
  if (!_gotowy) { void zaladujReklamy(); return false; }
  g.drawImage(_obraz!, (i % REKLAMY_KOL) * REKLAMY_W, Math.floor(i / REKLAMY_KOL) * REKLAMY_H, REKLAMY_W, REKLAMY_H, x, y, w, h);
  return true;
}
