// Twarz na dalszych planach (ławka, boisko z kamery TV, sędzia w tle) taka sama jak z bliska: barwa skóry, brwi, oczu, warg, zarostu i linii włosów
// zdjęta RAZ z twarzy z bliska do małej mapy tej osoby. Dotąd dalszy plan malował rysy kolorami rzadkich wierzchołków: poszarpana linia włosów, plamy
// zamiast oczu, wszyscy z tą samą miną. Mapa jest rozwinięciem walcowym głowy w położeniu spoczynkowym siatki, z przodem dwa razy gęstszym niż tył.
// Koszt: jedno małe rysowanie na osobę (raz, po kolei — najwyżej jedna osoba na klatkę), potem jeden odczyt tekstury zamiast całej farby twarzy.
import * as THREE from "three";
import { zrodloGlowy } from "./mimikaGlowy";

/** Zakres mapy w położeniu spoczynkowym siatki [m]: od nasady szyi po czubek; oś walca przechodzi przez środek czaszki. */
const Y0 = 1.555, Y1 = 1.9, Z0 = 0.058;
const f = (x: number) => x.toFixed(5);
/** Położenie spoczynkowe głowy → współrzędna mapy; wspólne dla wypieku i odczytu. */
export const GLSL_TWARZ_LOD = /* glsl */ `
float twLodU(float a) { return sign(a) * abs(a) * (1.75 - 0.75 * abs(a)); }
vec2 twLod(vec3 p) { return vec2(0.5 + 0.5 * twLodU(atan(p.x, p.z - ${f(Z0)}) * 0.31830989), (p.y - ${f(Y0)}) * ${f(1 / (Y1 - Y0))}); }
`;
export interface MapaTwarzyLod { uTwarzL: { value: THREE.Texture | null }; uTwarzJ: { value: number } }
export const mapaTwarzyLod = (): MapaTwarzyLod => ({ uTwarzL: { value: null }, uTwarzJ: { value: 0 } });

const GEO = new WeakMap<THREE.BufferGeometry, { glowna: THREE.BufferGeometry; szew: THREE.BufferGeometry | null }>();
/** Głowa z siatki z bliska (te same bufory, własny indeks): trójkąty przez tył głowy osobno — rozwinięcie rysuje je przy obu brzegach mapy. */
function glowa(g0: THREE.BufferGeometry): { glowna: THREE.BufferGeometry; szew: THREE.BufferGeometry | null } {
  const g = zrodloGlowy(g0) /* „Średni”: wspólna dla wszystkich osób */, z = GEO.get(g); if (z) return z; const P = g.getAttribute("position"), ix = g.getIndex(), A: number[] = [], B: number[] = [], n = ix ? ix.count : P.count, v = (i: number) => (ix ? ix.getX(i) : i);
  for (let i = 0; i + 2 < n; i += 3) { const t = [v(i), v(i + 1), v(i + 2)]; if (!t.every((q) => P.getY(q) > Y0 - 0.03)) continue; const tyl = t.every((q) => P.getZ(q) < Z0) && t.some((q) => P.getX(q) >= 0) && t.some((q) => P.getX(q) < 0); (tyl ? B : A).push(...t); }
  const nowa = (L: number[]) => { const w = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) w.setAttribute(k, a); w.setIndex(L); w.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e3); return w; };
  const w = { glowna: nowa(A), szew: B.length ? nowa(B) : null }; GEO.set(g, w); return w;
}
/** Materiał z bliska w wersji „sama barwa”: wierzchołki na mapę, światło pominięte. Uniformy wspólne z materiałem osoby. */
function materialWypieku(m: THREE.Material, oczy: boolean, szew: number, kacik: number): THREE.Material {
  const zr = m as THREE.MeshStandardMaterial, ud = zr.userData; zr.userData = {}; let w: THREE.MeshStandardMaterial; try { w = zr.clone(); } finally { zr.userData = ud; }
  w.defines = { ...zr.defines }; w.side = THREE.DoubleSide; w.transparent = false; w.blending = THREE.NoBlending; w.envMap = null; w.toneMapped = false; w.name = "wypiekTwarzy"; const uS = { value: szew }, uK = { value: kacik };
  w.onBeforeCompile = (sh, r) => {
    zr.onBeforeCompile.call(zr, sh, r); sh.uniforms.uSzewW = uS; sh.uniforms.uKacW = uK;
    // kąciki ust: uniesienie z morfów i spokojnej miny leży między rzadkimi wierzchołkami dalszych planów, a w położeniu spoczynkowym kąciki są 2 mm niżej — z daleka wszyscy mieli smutną minę
    sh.vertexShader = "uniform float uSzewW; uniform float uKacW;\n" + GLSL_TWARZ_LOD + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
{ float aW = atan(position.x, position.z - ${f(Z0)}) * 0.31830989; if (uSzewW > 0.5 && aW < 0.0) aW += 2.0; if (uSzewW < -0.5 && aW > 0.0) aW -= 2.0;
  float kacW = uKacW * smoothstep(0.007, 0.025, abs(position.x)) * exp(-pow((position.y - 1.6922) / 0.0095, 2.0)) * smoothstep(0.12, 0.14, position.z);
  gl_Position = vec4(twLodU(aW), (position.y + kacW - ${f(Y0)}) * ${f(2 / (Y1 - Y0))} - 1.0, clamp(0.95 - 8.0 * length(vec2(position.x, position.z - ${f(Z0)})), -0.99, 0.99), 1.0); }`);
    sh.vertexShader = "varying vec3 vPozW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPozW = position;");
    // linia ust: w położeniu spoczynkowym siatki wargi stykają się bez szpary, a cień między nimi z daleka to cienka, ciemna kreska; oko: cień powieki i rzęs (na dalszym planie łata oka leży równo z powiekami)
    sh.fragmentShader = "varying vec3 vPozW;\n" + sh.fragmentShader.replace("#include <lights_physical_fragment>", oczy ? `gl_FragColor = vec4(sqrt(max(diffuseColor.rgb * mix(0.85, 0.5, smoothstep(1.7675, 1.7735, vPozW.y)), vec3(0.0))), 1.0); return;\n#include <lights_physical_fragment>`
      : `{ float tU = abs(vPozW.x) / 0.025, yU = 1.6926 + (4.9 * tU - 5.9 * tU * tU) * 0.001, wU = exp(-pow((vPozW.y - yU) / 0.0011, 2.0)) * smoothstep(1.1, 0.9, tU) * step(0.11, vPozW.z); gl_FragColor = vec4(sqrt(max(diffuseColor.rgb * mix(1.0, gTwAO, 0.4) * mix(vec3(1.0), vec3(0.34, 0.24, 0.24), wU), vec3(0.0))), 1.0); return; }\n#include <lights_physical_fragment>`);
  };
  w.customProgramCacheKey = () => zr.customProgramCacheKey() + (oczy ? "|wypiekO3" : "|wypiek3"); return w;
}

interface Zadanie { kacik: number; skora: THREE.Mesh; oczy: THREE.Mesh | null; U: MapaTwarzyLod[]; W: number; H: number; po?: () => void; koniec: boolean; gotowe: boolean; cel: THREE.WebGLRenderTarget | null }
let zajete = false;
/** Zdjęcie gotowe: zostaje sama tekstura. Cel rysowania (ramka, próbki, głębia) nie jest już potrzebny; gdyby ktoś rysował do niego znowu, three.js założy go od nowa. */
function oddajProbki(r: THREE.WebGLRenderer, cel: THREE.WebGLRenderTarget): void {
  cel.texture.addEventListener("dispose", () => cel.dispose()); /* kto zszedł z boiska, oddaje też swoją mapę: samo texture.dispose() nie rusza celu */
  try { const gl = r.getContext() as WebGL2RenderingContext, q = (r as unknown as { properties: { get: (o: object) => Record<string, unknown> } }).properties.get(cel);
    for (const n of ["__webglFramebuffer", "__webglMultisampledFramebuffer"]) { if (q[n]) gl.deleteFramebuffer(q[n] as WebGLFramebuffer); q[n] = undefined; }
    for (const n of ["__webglColorRenderbuffer", "__webglDepthRenderbuffer", "__webglDepthbuffer"]) { for (const b of ([] as unknown[]).concat(q[n] ?? [])) if (b) gl.deleteRenderbuffer(b as WebGLRenderbuffer); q[n] = undefined; }
  } catch { /* zostaje jak było */ }
}
async function wypiecz(r: THREE.WebGLRenderer, z: Zadanie): Promise<void> {
  const sc = new THREE.Scene(), kam = new THREE.Camera(), mat: THREE.Material[] = []; sc.matrixWorldAutoUpdate = false;
  const dodaj = (g: THREE.BufferGeometry, m: THREE.Mesh, oczy: boolean, szew: number) => { const w = materialWypieku(m.material as THREE.Material, oczy, szew, oczy ? 0 : z.kacik), s = new THREE.Mesh(g, w); s.frustumCulled = false; mat.push(w); sc.add(s); };
  const oddaj = await (globalThis as { __zKarty?: (o: THREE.Object3D[], co?: RegExp) => Promise<() => void> }).__zKarty?.(z.oczy ? [z.skora, z.oczy] : [z.skora], /^(position|index)$/);
  const g = glowa(z.skora.geometry); dodaj(g.glowna, z.skora, false, 0); if (g.szew) { dodaj(g.szew, z.skora, false, 1); dodaj(g.szew, z.skora, false, -1); }
  if (z.oczy) dodaj(glowa(z.oczy.geometry).glowna, z.oczy, true, 0);
  oddaj?.();
  const cel = (z.cel = new THREE.WebGLRenderTarget(z.W, z.H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false, samples: z.W > 200 ? 4 : 0 }));
  cel.texture.colorSpace = THREE.NoColorSpace; cel.texture.wrapS = THREE.RepeatWrapping; cel.texture.anisotropy = 2; cel.texture.name = "twarzLod";
  const naCel = <T>(f2: () => T): T => { const s = { rt: r.getRenderTarget(), st: r.getActiveCubeFace(), mi: r.getActiveMipmapLevel(), ac: r.autoClear, k: r.getClearColor(new THREE.Color()), a: r.getClearAlpha(), cie: r.shadowMap.autoUpdate }; r.setRenderTarget(cel); r.autoClear = true; r.setClearColor(0x000000, 0); r.shadowMap.autoUpdate = false; try { return f2(); } finally { r.setRenderTarget(s.rt, s.st, s.mi); r.autoClear = s.ac; r.setClearColor(s.k, s.a); r.shadowMap.autoUpdate = s.cie; } };
  try {
    if (typeof r.compileAsync === "function") await naCel(() => r.compileAsync(sc, kam)); // pierwszy raz: kompilacja w tle, bez przycięcia obrazu
    if (z.koniec) { cel.dispose(); return; }
    naCel(() => r.render(sc, kam)); for (const u of z.U) { u.uTwarzL.value = cel.texture; u.uTwarzJ.value = 1; } oddajProbki(r, cel); z.gotowe = true; z.po?.();
  } finally { for (const m of mat) m.dispose(); }
}
/** Zlecenie mapy jednej osoby: `krok` woła rysowanie postaci (dowolny plan), dopóki mapa nie powstanie. `gotowa` — wczytały się mapy skóry i linii włosów (inaczej zdjęcie byłoby z twarzy zapasowej). */
export function mapaTwarzyOsoby(o: { skora: THREE.Mesh; oczy: THREE.Mesh | null; gotowa: () => boolean; U: MapaTwarzyLod[]; lekka: boolean; /** o ile wyżej kąciki ust [m] */ kacik?: number; po?: () => void }): { krok(r: THREE.WebGLRenderer): boolean; zwolnij(): void } {
  const z: Zadanie = { kacik: o.kacik ?? 0.002, skora: o.skora, oczy: o.oczy, U: o.U, W: o.lekka ? 160 : 256, H: o.lekka ? 120 : 192, po: o.po, koniec: false, gotowe: false, cel: null }; let zlecone = false;
  return {
    krok(r) { if (z.koniec || z.gotowe) return true; if (zlecone || zajete || !o.gotowa() || !(r as { isWebGLRenderer?: boolean }).isWebGLRenderer) return false;
      zlecone = zajete = true; void Promise.resolve().then(() => wypiecz(r, z)).catch((e) => console.warn("[twarz] mapa dalszych planów nie powstała — zostają kolory wierzchołków", e)).finally(() => { zajete = false; }); return false; },
    zwolnij() { z.koniec = true; for (const u of o.U) { u.uTwarzJ.value = 0; u.uTwarzL.value = null; } z.cel?.dispose(); z.cel = null; },
  };
}
