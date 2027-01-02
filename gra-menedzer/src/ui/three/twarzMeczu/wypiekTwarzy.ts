// Twarz na dalszych planach (ławka, boisko z kamery TV, sędzia w tle) taka sama jak z bliska: barwa skóry, brwi, oczu, warg, zarostu i linii włosów
// zdjęta RAZ z twarzy z bliska do małej mapy tej osoby. Dotąd dalszy plan malował rysy kolorami rzadkich wierzchołków: poszarpana linia włosów, plamy
// zamiast oczu, wszyscy z tą samą miną. Mapa jest rozwinięciem walcowym głowy w położeniu spoczynkowym siatki, z przodem dwa razy gęstszym niż tył.
// Koszt: jedno małe rysowanie na osobę (raz, po kolei — najwyżej jedna osoba na klatkę), potem jeden odczyt tekstury zamiast całej farby twarzy.
import * as THREE from "three";
import { wnetrzeUst } from "./usta4k";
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
  const g = zrodloGlowy(g0) /* wspólna dla wszystkich: listy głowy liczą się raz */, z = GEO.get(g); if (z) return z; const P = g.getAttribute("position"), T = g.getAttribute("uv") as THREE.BufferAttribute | undefined, wust = (q: number) => !!T && wnetrzeUst(T.getX(q), T.getY(q)), ix = g.getIndex(), A: number[] = [], B: number[] = [], n = ix ? ix.count : P.count, v = (i: number) => (ix ? ix.getX(i) : i);
  for (let i = 0; i + 2 < n; i += 3) { const t = [v(i), v(i + 1), v(i + 2)]; if (!t.every((q) => P.getY(q) > Y0 - 0.03)) continue; if (t.every(wust)) continue; /* wnętrze policzka przy kąciku wystaje w położeniu spoczynkowym o ułamek milimetra przed skórę: na mapie były z niego dwie ciemne plamy na końcach ust */ const tyl = t.every((q) => P.getZ(q) < Z0) && t.some((q) => P.getX(q) >= 0) && t.some((q) => P.getX(q) < 0); (tyl ? B : A).push(...t); }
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
    // linia ust: w położeniu spoczynkowym siatki wargi stykają się bez szpary, a cień między nimi z daleka to cienka, ciemna kreska, która ku kącikom niknie (równie ciemna aż za kącik robiła każdemu z planu meczu dwie kropki i krzywą minę); oko: cień powieki i rzęs (na dalszym planie łata oka leży równo z powiekami)
    sh.fragmentShader = "#define WYPIEK_TWARZY\nvarying vec3 vPozW;\n" + sh.fragmentShader.replace("#include <lights_physical_fragment>", oczy ? `gl_FragColor = vec4(sqrt(max(diffuseColor.rgb * mix(0.85, 0.5, smoothstep(1.7675, 1.7735, vPozW.y)), vec3(0.0))), 1.0); return;\n#include <lights_physical_fragment>`
      : `{ float tU = abs(vPozW.x) / 0.025, yU = 1.6926 + (4.9 * tU - 5.9 * tU * tU) * 0.001, wU = exp(-pow((vPozW.y - yU) / 0.0011, 2.0)) * mix(0.86, 0.0, smoothstep(0.30, 0.96, tU)) * step(0.11, vPozW.z); float kaW = smoothstep(0.30, 0.88, tU) * smoothstep(1.55, 1.15, tU) * smoothstep(0.0095, 0.0065, abs(vPozW.y - 1.6926)) * step(0.11, vPozW.z); diffuseColor.rgb /= mix(vec3(1.0), vec3(0.50, 0.40, 0.40), gTwSt * 0.9 * kaW); /* cień kącika z bliska (twSkora) ma 2 mm, a na mapie rozlewał się na 5 */ gl_FragColor = vec4(sqrt(max(diffuseColor.rgb * mix(1.0, mix(gTwAO, 1.0, 0.8 * kaW), 0.4) * mix(vec3(1.0), vec3(0.40, 0.29, 0.29), wU), vec3(0.0))), 1.0); return; }\n#include <lights_physical_fragment>`);
  };
  w.customProgramCacheKey = () => zr.customProgramCacheKey() + (oczy ? "|wypiekO3" : "|wypiek5"); return w;
}

interface Zadanie { kacik: number; skora: THREE.Mesh; oczy: THREE.Mesh | null; U: MapaTwarzyLod[]; W: number; H: number; ile: 1 | 2; po?: () => void; koniec: boolean; gotowe: boolean; cel: THREE.WebGLRenderTarget | null }
let zajete = false;
/** Wspólny warsztat: cel z głębią i próbkami wygładzania jest jeden na silnik rysowania, a osoba dostaje z niego sam gotowy obraz. Dotąd każda trzymała po wypieku własne próbki i głębię — w 4K 1,6 MB na osobę obok obrazu 0,26 MB. */
interface Warsztat { cel: THREE.WebGLRenderTarget; sc: THREE.Scene; kam: THREE.Camera; mat: THREE.ShaderMaterial }
const WARSZTATY = new WeakMap<THREE.WebGLRenderer, Warsztat>();
function warsztat(r: THREE.WebGLRenderer, W: number, H: number, ile = 1): Warsztat {
  const z = WARSZTATY.get(r); if (z && z.cel.width === W && z.cel.height === H) return z; z?.cel.dispose(); z?.mat.dispose();
  const cel = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false, samples: W > 200 || ile > 1 ? 4 : 0 }); cel.texture.colorSpace = THREE.NoColorSpace; cel.texture.name = "twarzLodWarsztat";
  const mat = new THREE.ShaderMaterial({ uniforms: { uObraz: { value: cel.texture } }, vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: ile > 1 ? "uniform sampler2D uObraz; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; gl_FragColor = 0.25 * (texelFetch(uObraz, p, 0) + texelFetch(uObraz, p + ivec2(1, 0), 0) + texelFetch(uObraz, p + ivec2(0, 1), 0) + texelFetch(uObraz, p + ivec2(1, 1), 0)); }" : "uniform sampler2D uObraz; void main() { gl_FragColor = texelFetch(uObraz, ivec2(gl_FragCoord.xy), 0); }", depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, mat), sc = new THREE.Scene(); m.frustumCulled = false; sc.matrixWorldAutoUpdate = false; sc.add(m); const w = { cel, sc, kam: new THREE.Camera(), mat }; WARSZTATY.set(r, w); return w;
}
async function wypiecz(r: THREE.WebGLRenderer, z: Zadanie): Promise<void> {
  const sc = new THREE.Scene(), kam = new THREE.Camera(), mat: THREE.Material[] = []; sc.matrixWorldAutoUpdate = false;
  const dodaj = (g: THREE.BufferGeometry, m: THREE.Mesh, oczy: boolean, szew: number) => { const w = materialWypieku(m.material as THREE.Material, oczy, szew, oczy ? 0 : z.kacik), s = new THREE.Mesh(g, w); s.frustumCulled = false; mat.push(w); sc.add(s); };
  const g = glowa(z.skora.geometry); dodaj(g.glowna, z.skora, false, 0); if (g.szew) { dodaj(g.szew, z.skora, false, 1); dodaj(g.szew, z.skora, false, -1); }
  if (z.oczy) dodaj(glowa(z.oczy.geometry).glowna, z.oczy, true, 0);
  const ws = warsztat(r, z.W * z.ile, z.H * z.ile, z.ile), cel = (z.cel = new THREE.WebGLRenderTarget(z.W, z.H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false }));
  cel.texture.colorSpace = THREE.NoColorSpace; cel.texture.wrapS = THREE.RepeatWrapping; cel.texture.anisotropy = 2; cel.texture.name = "twarzLod";
  const naCel = <T>(f2: () => T, na: THREE.WebGLRenderTarget = ws.cel): T => { const s = { rt: r.getRenderTarget(), st: r.getActiveCubeFace(), mi: r.getActiveMipmapLevel(), ac: r.autoClear, k: r.getClearColor(new THREE.Color()), a: r.getClearAlpha(), cie: r.shadowMap.autoUpdate }; r.setRenderTarget(na); r.autoClear = true; r.setClearColor(0x000000, 0); r.shadowMap.autoUpdate = false; try { return f2(); } finally { r.setRenderTarget(s.rt, s.st, s.mi); r.autoClear = s.ac; r.setClearColor(s.k, s.a); r.shadowMap.autoUpdate = s.cie; } };
  try {
    if (typeof r.compileAsync === "function") await naCel(() => r.compileAsync(sc, kam)); // pierwszy raz: kompilacja w tle, bez przycięcia obrazu
    if (z.koniec) { cel.dispose(); return; }
    naCel(() => r.render(sc, kam)); naCel(() => r.render(ws.sc, ws.kam), cel); for (const u of z.U) { u.uTwarzL.value = cel.texture; u.uTwarzJ.value = 1; } z.gotowe = true; z.po?.();
  } finally { for (const m of mat) m.dispose(); }
}
/** Zlecenie mapy jednej osoby: `krok` woła rysowanie postaci (dowolny plan), dopóki mapa nie powstanie. `gotowa` — wczytały się mapy skóry i linii włosów (inaczej zdjęcie byłoby z twarzy zapasowej). */
export function mapaTwarzyOsoby(o: { skora: THREE.Mesh; oczy: THREE.Mesh | null; gotowa: () => boolean; U: MapaTwarzyLod[]; lekka: boolean; /** „Słaby”: osoba z dalszego planu ma najwyżej ok. 54 px głowy, więc wystarcza 96 × 96 (37 KB); rysowana w dwa razy większym warsztacie i uśredniana, bo brew ma tu jeden–dwa piksele */ mala?: boolean; /** o ile wyżej kąciki ust [m] */ kacik?: number; po?: () => void }): { krok(r: THREE.WebGLRenderer): boolean; zwolnij(): void } {
  const z: Zadanie = { kacik: o.kacik ?? 0.002, skora: o.skora, oczy: o.oczy, U: o.U, W: o.mala ? 96 : o.lekka ? 160 : 256, H: o.mala ? 96 : o.lekka ? 120 : 192, ile: o.mala ? 2 : 1, po: o.po, koniec: false, gotowe: false, cel: null }; let zlecone = false;
  return {
    krok(r) { if (z.koniec || z.gotowe) return true; if (zlecone || zajete || !o.gotowa() || !(r as { isWebGLRenderer?: boolean }).isWebGLRenderer) return false;
      zlecone = zajete = true; void Promise.resolve().then(() => wypiecz(r, z)).catch((e) => console.warn("[twarz] mapa dalszych planów nie powstała — zostają kolory wierzchołków", e)).finally(() => { zajete = false; }); return false; },
    zwolnij() { z.koniec = true; for (const u of o.U) { u.uTwarzJ.value = 0; u.uTwarzL.value = null; } z.cel?.dispose(); z.cel = null; },
  };
}
