// Kompresja obrazów malowanych w trakcie wczytywania (stroje, nadruki, skóra) do ASTC 4×4 — liczy ją sama karta graficzna, raz, zanim obraz pierwszy raz trafi na ekran.
// Komplet 3072 × 3072 px bez kompresji to 48 MB na karcie i 36 MB płótna w pamięci strony, po kompresji 12 MB i zero płótna. ASTC mają wszystkie iPhone'y i nowsze Androidy;
// gdzie go nie ma (komputer), obraz zostaje taki jak był. Układ bloku wg specyfikacji Khronos Data Format, rozdz. „ASTC Compressed Texture Image Formats”:
// siatka wag 4 × 4, jedna partycja; blok nieprzezroczysty — końce RGB po 8 bitów i wagi 3-bitowe (tryb 0x53), z przezroczystością — końce RGBA po 8 bitów i wagi 2-bitowe (0x42).
import * as THREE from "three";
import { urzadzenieMobilne } from "../../../../src/ui/three/wzorStroju";

const WIERZ = `in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const BLOK = `precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tZr; uniform int uPoziom; uniform ivec2 uRozm; uniform bool uSRGB; layout(location = 0) out highp uvec4 wy;
vec3 doSRGB(vec3 c) { c = max(c, vec3(0.0)); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
uvec4 W; void wpisz(uint v, int od, int ile) { int s = od >> 5, r = od & 31; uint m = v << uint(r); if (s == 0) W.x |= m; else if (s == 1) W.y |= m; else if (s == 2) W.z |= m; else W.w |= m; if (r + ile > 32) { uint n = v >> uint(32 - r); if (s == 0) W.y |= n; else if (s == 1) W.z |= n; else if (s == 2) W.w |= n; } }
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 p[16]; vec4 sr = vec4(0.0), mi = vec4(9.0), ma = vec4(-9.0);
  for (int i = 0; i < 16; i++) { vec4 c = texelFetch(tZr, min(b + ivec2(i & 3, i >> 2), uRozm - 1), uPoziom); if (uSRGB) c.rgb = doSRGB(c.rgb); p[i] = c; sr += c; mi = min(mi, c); ma = max(ma, c); }
  sr /= 16.0; bool alfa = mi.a < 0.998; if (!alfa) { sr.a = 1.0; }
  // główna oś barw bloku: macierz kowariancji i kilka kroków potęgowania od przekątnej
  mat4 K = mat4(0.0); for (int i = 0; i < 16; i++) { vec4 d = p[i] - sr; if (!alfa) d.a = 0.0; K += outerProduct(d, d); }
  vec4 os = ma - mi; if (!alfa) os.a = 0.0; for (int i = 0; i < 5; i++) { vec4 n = K * os; float l = dot(n, n); if (l < 1e-14) break; os = n / sqrt(l); } float dl = length(os); os = dl > 1e-6 ? os / dl : vec4(0.0);
  float t0 = 9.0, t1 = -9.0; for (int i = 0; i < 16; i++) { float t = dot(p[i] - sr, os); t0 = min(t0, t); t1 = max(t1, t); }
  vec4 e0 = clamp(sr + os * t0, 0.0, 1.0), e1 = clamp(sr + os * t1, 0.0, 1.0); float N = alfa ? 3.0 : 7.0; float w[16];
  for (int k = 0; k < 2; k++) { // wagi, a po nich końce z najmniejszych kwadratów
    vec4 d = e1 - e0; float dd = dot(d, d); float a = 0.0, bb = 0.0, c = 0.0; vec4 x = vec4(0.0), y = vec4(0.0);
    for (int i = 0; i < 16; i++) { w[i] = dd > 1e-10 ? floor(clamp(dot(p[i] - e0, d) / dd, 0.0, 1.0) * N + 0.5) : 0.0; float u = w[i] / N; a += (1.0 - u) * (1.0 - u); bb += u * (1.0 - u); c += u * u; x += (1.0 - u) * p[i]; y += u * p[i]; }
    float det = a * c - bb * bb; if (det > 1e-4) { e0 = clamp((c * x - bb * y) / det, 0.0, 1.0); e1 = clamp((a * y - bb * x) / det, 0.0, 1.0); } }
  uvec4 q0 = uvec4(e0 * 255.0 + 0.5), q1 = uvec4(e1 * 255.0 + 0.5); if (q1.r + q1.g + q1.b < q0.r + q0.g + q0.b) { uvec4 z = q0; q0 = q1; q1 = z; } // kolejność końców wybiera zapis bez „niebieskiego skrótu”
  { vec4 f0 = vec4(q0) / 255.0, d = vec4(q1) / 255.0 - f0; if (!alfa) d.a = 0.0; float dd = dot(d, d); for (int i = 0; i < 16; i++) w[i] = dd > 1e-10 ? floor(clamp(dot(p[i] - f0, d) / dd, 0.0, 1.0) * N + 0.5) : 0.0; }
  W = uvec4(0u); wpisz(alfa ? 0x42u : 0x53u, 0, 11); wpisz(alfa ? 12u : 8u, 13, 4); int o = 17;
  for (int k = 0; k < (alfa ? 4 : 3); k++) { wpisz(q0[k], o, 8); wpisz(q1[k], o + 8, 8); o += 16; }
  int bw = alfa ? 2 : 3; for (int i = 0; i < 16; i++) { uint v = uint(w[i]); for (int j = 0; j < bw; j++) if (((v >> uint(j)) & 1u) == 1u) wpisz(1u, 127 - (bw * i + j), 1); } // wagi od końca bloku, bity od najmłodszego
  wy = W;
}`;

const karty: WeakRef<THREE.WebGLRenderer>[] = [], odlozone = new Set<THREE.Texture>();
/** Żywy renderer (nad meczem bywa druga scena: powtórka akcji — bierze się ostatnią, która jeszcze działa). */
const zywa = (): THREE.WebGLRenderer | null => { for (let i = karty.length - 1; i >= 0; i--) { const r = karty[i].deref(); if (r && !r.getContext().isContextLost()) return r; karty.splice(i, 1); } return null; };
/** Scena zgłasza swój renderer — od tej chwili można kompresować; obrazy namalowane wcześniej (stroje maluje już ekran przed meczem) idą teraz. */
export function kartaKompresji(r: THREE.WebGLRenderer): void {
  { // przesunięcia kształtów (morfy) three.js trzyma w RGBA32F: ok. 85 MB pod koniec meczu. Połowa precyzji wystarcza (przesunięcie 10 cm z dokładnością 0,05 mm), a dane sterownik zamienia przy wysyłce
    const gl = r.getContext() as WebGL2RenderingContext & { __polowki?: true }; if (!gl.__polowki && typeof gl.texStorage3D === "function") { gl.__polowki = true; const s = gl.texStorage3D.bind(gl); gl.texStorage3D = (c, l, f, w, h, d) => s(c, l, f === gl.RGBA32F ? gl.RGBA16F : f, w, h, d); } }
  if (!karty.some((q) => q.deref() === r)) karty.push(new WeakRef(r)); for (const t of [...odlozone]) { odlozone.delete(t); void skompresuj(t); }
}
const umie = (r: THREE.WebGLRenderer): boolean => !(globalThis as { __bezKompresji?: boolean }).__bezKompresji && urzadzenieMobilne() && !!r.getContext().getExtension("WEBGL_compressed_texture_astc");
export const statKompresji = { obrazy: 0, przed: 0, po: 0, ms: 0, bledy: [] as string[], pominiete: [] as string[] }; if (typeof window !== "undefined") (window as unknown as { __kompresja: unknown }).__kompresja = statKompresji; // podgląd dla narzędzi

let ekran: { sc: THREE.Scene; kam: THREE.Camera; mat: THREE.RawShaderMaterial } | null = null;
const przygotuj = () => { if (ekran) return ekran; const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WIERZ, fragmentShader: BLOK, depthTest: false, depthWrite: false, uniforms: { tZr: { value: null }, uPoziom: { value: 0 }, uRozm: { value: new THREE.Vector2() }, uSRGB: { value: false } } }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; const sc = new THREE.Scene(); sc.add(m); return (ekran = { sc, kam: new THREE.Camera(), mat }); };

/** Bloki ASTC wszystkich poziomów obrazu (od największego). */
async function bloki(r: THREE.WebGLRenderer, zr: THREE.Texture, W: number, H: number, srgb: boolean): Promise<{ data: Uint8Array; width: number; height: number }[]> {
  const { sc, kam, mat } = przygotuj(), bw = Math.ceil(W / 4), bh = Math.ceil(H / 4), cel = new THREE.WebGLRenderTarget(bw, bh, { format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType, internalFormat: "RGBA32UI", minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false }), wy: { data: Uint8Array; width: number; height: number }[] = [];
  try {
    for (let l = 0, w = W, h = H; ; l++, w = Math.max(1, w >> 1), h = Math.max(1, h >> 1)) {
      const x = Math.ceil(w / 4), y = Math.ceil(h / 4), popC = r.getRenderTarget(), auto = r.autoClear, cien = r.shadowMap.autoUpdate; mat.uniforms.tZr.value = zr; mat.uniforms.uPoziom.value = l; (mat.uniforms.uRozm.value as THREE.Vector2).set(w, h); mat.uniforms.uSRGB.value = srgb; cel.viewport.set(0, 0, x, y); cel.scissor.set(0, 0, x, y); cel.scissorTest = true;
      const d = new Uint32Array(x * y * 4); let odczyt: Promise<unknown>; try { r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(cel); r.render(sc, kam); odczyt = r.readRenderTargetPixelsAsync(cel, 0, 0, x, y, d); /* odczyt zamawiany, dopóki cel jest podpięty: karta podaje format odczytu podpiętego celu */ } finally { r.setRenderTarget(popC); r.autoClear = auto; r.shadowMap.autoUpdate = cien; }
      await odczyt; wy.push({ data: new Uint8Array(d.buffer), width: w, height: h }); if (w === 1 && h === 1) break; }
    return wy;
  } finally { cel.dispose(); }
}

let kolejka: Promise<unknown> = Promise.resolve();
/** Zamienia zawartość tekstury na ASTC (ten sam obiekt, więc materiały zostają). `false` — karta tego nie umie albo coś poszło źle: obraz zostaje bez kompresji i trzeba go wysłać zwyczajnie.
 *  Gdy nie ma jeszcze sceny, też `false`, a kompresja ruszy razem z nią. Wołać, gdy obraz już się nie zmieni. Obrazy idą po kolei: na raz na karcie jest najwyżej jeden pełny. */
export function skompresuj(t: THREE.Texture): Promise<boolean> { const k = kolejka.then(() => jeden(t), () => jeden(t)); kolejka = k; return k; }
async function jeden(t: THREE.Texture): Promise<boolean> {
  const r = zywa(), im = t.image as (CanvasImageSource & { width: number; height: number; dataset?: DOMStringMap }) | undefined;
  if (!r && urzadzenieMobilne()) odlozone.add(t); if (!r || !umie(r) || !im || !im.width || !im.height || (t as { isCompressedTexture?: boolean }).isCompressedTexture || (t.format !== THREE.RGBAFormat && t.format !== undefined) || t.type !== THREE.UnsignedByteType) { if (statKompresji.pominiete.length < 12) statKompresji.pominiete.push(`${im?.width ?? 0}×${im?.height ?? 0} karta ${!!r} umie ${!!r && umie(r)} format ${t.format} typ ${t.type}`); return false; } const t0 = performance.now(), W = im.width, H = im.height, srgb = t.colorSpace === THREE.SRGBColorSpace;
  const zr = new THREE.Texture(im as unknown as HTMLCanvasElement); zr.colorSpace = t.colorSpace; zr.flipY = t.flipY; zr.premultiplyAlpha = t.premultiplyAlpha; zr.generateMipmaps = true; zr.minFilter = THREE.LinearMipmapLinearFilter; zr.needsUpdate = true;
  try {
    const mips = await bloki(r, zr, W, H, srgb); zr.dispose(); const C = t as unknown as THREE.CompressedTexture & { isCompressedTexture: boolean }; if (t.version > 0) t.dispose(); // pełny obraz schodzi z karty
    const bylo = im instanceof HTMLCanvasElement ? im : null; C.isCompressedTexture = true; C.mipmaps = mips; C.format = THREE.RGBA_ASTC_4x4_Format; C.flipY = false; C.generateMipmaps = false; (C as { image: unknown }).image = { width: W, height: H, dataset: bylo ? { ...bylo.dataset } : undefined }; C.needsUpdate = true;
    if (bylo) { bylo.width = 1; bylo.height = 1; } statKompresji.obrazy++; statKompresji.przed += (W * H * 4 * 4) / 3 / 1048576; statKompresji.po += mips.reduce((a, q) => a + q.data.byteLength, 0) / 1048576; statKompresji.ms += performance.now() - t0; return true;
  } catch (e) { zr.dispose(); if (statKompresji.bledy.length < 5) statKompresji.bledy.push(String((e as Error)?.stack ?? e).slice(0, 300)); return false; }
}
/** Zdjęcia wbudowane w model (skóra 2048 × 2048: 21 MB) i inne duże obrazy z plików, które leżą na karcie bez kompresji. Bez obrazów z przezroczystością: włosy i siatki potrzebują dokładnych krawędzi. */
export function skompresujZdjecia(scena: THREE.Object3D): void {
  const byly = new Set<THREE.Texture>(); scena.traverse((o) => { const m = (o as THREE.Mesh).material; for (const x of !m ? [] : Array.isArray(m) ? m : [m]) { const t = (x as THREE.MeshStandardMaterial).map, im = t?.image as { width?: number; height?: number } | undefined; if (!t || byly.has(t) || !im || x.transparent || x.alphaTest > 0 || (x as { alphaToCoverage?: boolean }).alphaToCoverage || (im.width ?? 0) * (im.height ?? 0) < 1e6) continue; if (!(typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) && !(im instanceof HTMLImageElement)) continue; byly.add(t); void skompresuj(t); } });
}
