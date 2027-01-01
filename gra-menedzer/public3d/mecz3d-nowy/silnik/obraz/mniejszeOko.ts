// Obraz oka w modelu ma 2048 × 2048 px (21 MB karty), a w największym zbliżeniu oko zajmuje na ekranie ok. 60 px. Kanał A to maska tęczówki i pod A = 0 leży kolor białka, dlatego na płótnie 2D zmniejszać
// nie wolno (płótno kasuje kolor pod przezroczystością: czarne białka). Robi to karta: każdy kanał osobno, z poziomu zmniejszenia, który sama policzyła; na karcie zostaje 512 × 512 (1,3 MB).
import * as THREE from "three";
import { urzadzenieMobilne } from "../../../../src/ui/three/wzorStroju";

const BOK = 512, CZEKA_MS = 4000;
const WIERZ = `in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POZIOM = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tZr; uniform int uPoziom; uniform bool uSRGB; layout(location = 0) out vec4 wy;
void main() { vec4 c = texelFetch(tZr, ivec2(gl_FragCoord.xy), uPoziom); if (uSRGB) c.rgb = mix(1.055 * pow(max(c.rgb, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, c.rgb * 12.92, vec3(lessThanEqual(c.rgb, vec3(0.0031308)))); wy = c; }`;
async function zmniejsz(r: THREE.WebGLRenderer, t: THREE.Texture): Promise<void> {
  const im = t.image as CanvasImageSource & { width: number; height: number }, poziom = Math.round(Math.log2(im.width / BOK)), w = im.width >> poziom, h = im.height >> poziom, srgb = t.colorSpace === THREE.SRGBColorSpace;
  const zr = new THREE.Texture(im as HTMLImageElement); zr.colorSpace = t.colorSpace; zr.flipY = t.flipY; zr.premultiplyAlpha = false; zr.generateMipmaps = true; zr.minFilter = THREE.LinearMipmapLinearFilter; zr.needsUpdate = true;
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WIERZ, fragmentShader: POZIOM, depthTest: false, depthWrite: false, uniforms: { tZr: { value: zr }, uPoziom: { value: poziom }, uSRGB: { value: srgb } } }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.Mesh(g, mat), sc = new THREE.Scene(), cel = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }), d = new Uint8Array(w * h * 4); m.frustumCulled = false; sc.add(m);
  try {
    const pop = r.getRenderTarget(), cien = r.shadowMap.autoUpdate; let odczyt: Promise<unknown>; try { r.shadowMap.autoUpdate = false; r.setRenderTarget(cel); r.render(sc, new THREE.Camera()); odczyt = r.readRenderTargetPixelsAsync(cel, 0, 0, w, h, d); } finally { r.setRenderTarget(pop); r.shadowMap.autoUpdate = cien; }
    await Promise.race([odczyt, new Promise((_, zle) => setTimeout(() => zle(new Error("karta nie odpowiada")), CZEKA_MS))]); let suma = 0; for (let i = 0; i < d.length; i += 97) suma += d[i]; if (!suma || r.getContext().isContextLost() || t.image !== im) return; // pusty odczyt: zostaje oryginał
    if (t.version > 0) t.dispose(); const D = t as unknown as THREE.DataTexture & { isDataTexture: boolean }; D.isDataTexture = true; (D as { image: unknown }).image = { data: d, width: w, height: h }; D.flipY = false; D.premultiplyAlpha = false; D.generateMipmaps = true; D.minFilter = THREE.LinearMipmapLinearFilter; D.needsUpdate = true;
  } finally { zr.dispose(); cel.dispose(); mat.dispose(); g.dispose(); }
}
/** Raz na mecz, na telefonie, gdy ludzie już stoją, a przed pierwszą klatką. */
export async function mniejszeOko(r: THREE.WebGLRenderer, scena: THREE.Object3D): Promise<void> {
  if (!urzadzenieMobilne() || !(r as { isWebGLRenderer?: boolean }).isWebGLRenderer) return; const L = new Set<THREE.Texture>(); scena.traverse((o) => { const m = (o as THREE.Mesh).material; for (const x of !m ? [] : Array.isArray(m) ? m : [m]) { const t = (x as THREE.MeshStandardMaterial).map, im = t?.image as { width?: number } | undefined; if (t?.name === "oko" && (im?.width ?? 0) > BOK && !(t as { isDataTexture?: boolean }).isDataTexture) L.add(t); } });
  for (const t of L) try { await zmniejsz(r, t); } catch { /* zostaje pełny obraz */ }
}
