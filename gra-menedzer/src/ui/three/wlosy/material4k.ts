// Materiał włosów postaci 4K (grafika 4K, etap 4): karty z atlasem pojedynczych pasm (scripts/postac4k/wlosy_atlas.py) i światłem na włóknie —
// dwa połyski wzdłuż pasma (biały z powierzchni włosa i szerszy w jego barwie, przesunięte wzdłuż włosa, każdy włos trochę inaczej — model
// Kajiyi i Kaya), światło przechodzące przez włosy pod słońce, ciemne nasady i głąb fryzury, siwizna włos po włosie. Brzegi: MSAA z pokryciem z alfy.
// Do wczytania atlasu: dotychczasowy atlas z płótna (tekstura.ts) z tym samym układem kolumn.
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture } from "../../jakosc4k/tekstury3d";
import { ladujTeksture } from "../../jakosc4k/ktx2";
import { profilAktywny } from "../../jakosc4k/profil";
import { LOKI_MASY, teksturaLokow, type LokiMasy } from "./lokiMasa";
import { naTelefonie } from "../../jakosc4k/pamiecKarty";

const uAtlas = { value: null as THREE.Texture | null }, uGotowy = { value: 0 }; let start = false, ulepszony = false;
function wczytaj(zapas: THREE.Texture | null): void {
  uAtlas.value ??= zapas; if (start) return; start = true;
  void import("../zasoby/wlosyAtlasDane").then(async (m) => { const t = await new THREE.TextureLoader().loadAsync(m.WLOSY_ATLAS); ustaw(t); uGotowy.value = 1; }).catch((e) => { console.warn("[wlosy4k] atlas pasm nie wczytał się — dotychczasowy", e); start = false; });
}
function ustaw(t: THREE.Texture): void { t.colorSpace = THREE.NoColorSpace; t.anisotropy = Math.max(4, anizotropia4k()); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.userData.wspolna = true; t.needsUpdate = true; zarejestrujTeksture(t, { nazwa: "wlosy-atlas", scena: "wspolne" }); const s = uAtlas.value; uAtlas.value = t; if (s?.userData.wspolna) s.dispose(); }
function ulepsz(r: THREE.WebGLRenderer): void {
  const p = profilAktywny().profil; if (ulepszony || naTelefonie(false, true) || !uGotowy.value || (p !== "wysoki" && p !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return; ulepszony = true;
  void ladujTeksture({ zapas: "3d/tekstury/twarz/wlosy-atlas-2048.webp" }, r, { srgb: false, scena: "wspolne", nazwa: "wlosy-atlas-2k" }).then(ustaw).catch(() => { /* zostaje 1024 px */ });
}

export const GLSL_WLOS = /* glsl */ `
varying vec3 vStycz; uniform vec3 uSiwy; uniform float uSiwizna, uAtlasNowy; vec4 gWl = vec4(0.6, 1.0, 0.5, 1.0); vec3 gKolW = vec3(0.1), gStLok = vec3(0.0); float gBryla = 0.0, gDred = 0.0 /* dredy: zbite, matowe włosy */;
float wlPolysk(vec3 T, vec3 V, vec3 L, float wyk) { vec3 H = normalize(L + V); float th = dot(T, H), sn = sqrt(max(0.0, 1.0 - th * th)); return smoothstep(-1.0, 0.0, th) * pow(sn, wyk); }
void RE_Direct_Wlos(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  vec3 L = directLight.direction, V = geometryViewDir, N = geometryNormal, T = dot(gStLok, gStLok) > 0.1 ? normalize(gStLok) : normalize(vStycz); float nl = dot(N, L), roz = clamp((nl + 0.45) / 1.45, 0.0, 1.0), los = gWl.z - 0.5;
  vec3 T1 = normalize(T + N * (0.06 + los * 0.22)), T2 = normalize(T - N * (0.1 - los * 0.22)); float osl = mix(0.25, 1.0, gWl.y) * clamp(nl * 1.6 + 0.45, 0.0, 1.0);
  float s1 = wlPolysk(T1, V, L, 120.0), s2 = wlPolysk(T2, V, L, 26.0); vec3 E = directLight.color;
  reflectedLight.directDiffuse += E * roz * mix(0.62, 1.0, gWl.y) * BRDF_Lambert(gKolW);
  reflectedLight.directSpecular += E * osl * (vec3(s1) * 0.018 + sqrt(gKolW) * s2 * 0.06) * mix(1.9, 1.0, smoothstep(0.01, 0.06, dot(gKolW, vec3(0.3, 0.55, 0.15)))) /* czarne włosy: połysk widać na nich najmocniej */ * (1.0 + 0.8 * gBryla) * (1.0 - 0.75 * gDred); if (gBryla > 0.5) { float nh = max(0.0, dot(N, normalize(L + V))); reflectedLight.directSpecular += E * max(0.0, nl) * (0.030 * pow(nh, 10.0) + 0.035 * pow(nh, 46.0)) * (1.0 - 0.9 * gDred); } // połysk na wypukłości splotu
  float pr = pow(clamp(dot(-V, L), 0.0, 1.0), 5.0); reflectedLight.directDiffuse += E * pr * sqrt(gKolW) * gKolW * 1.4 * mix(1.0, 0.4, gWl.y); } // pod światło: brzeg fryzury świeci
#undef RE_Direct
#define RE_Direct RE_Direct_Wlos
`;

/** Masa loków (lokiMasa.ts): próbka tekstury wysokości w rzucie na dominującą płaszczyznę (granica rzutów poszarpana wzorem — bez szwu), krycie powłoki na wysokości s, kierunek i jasność włosa. */
const GLSL_MASA = /* glsl */ `
varying vec3 vPozL; varying mat3 vOsL; uniform sampler2D uLoki; uniform float uLokiSk;
float masaLokow(float s, float gr) {
  vec3 q = vPozL * uLokiSk, ng = cross(dFdx(vPozL), dFdy(vPozL)), n = abs(normalize(vPozL - vec3(0.0, 0.012, -0.072))) * 0.35 + abs(ng / max(1e-12, length(ng))) * 0.65; float lod = log2(max(1.0, max(length(dFdx(q)), length(dFdy(q))) * 512.0));
  n += (textureLod(uLoki, q.xy * 0.37 + q.z * 0.31, 2.0).r - 0.5) * vec3(0.30, -0.22, 0.26); int o = n.y > n.x && n.y > n.z ? 1 : n.x > n.z ? 0 : 2;
  vec2 u = o == 1 ? q.xz : o == 0 ? q.zy : q.xy; vec4 t = textureLod(uLoki, u + vec2(0.13, 0.41) * float(o), lod); float k = t.b * 3.14159; vec2 d = vec2(cos(k), sin(k)); vec3 st = o == 1 ? vec3(d.x, 0.0, d.y) : o == 0 ? vec3(0.0, d.y, d.x) : vec3(d, 0.0);
  gStLok = normalize(vOsL * st); float glebia = clamp(1.0 - (t.r - s) * 1.1, 0.0, 1.0); gWl = vec4(0.30 + 0.62 * t.g, mix(0.35, 1.0, s) * mix(1.0, 0.72, glebia * (1.0 - s)), 0.2 + 0.6 * t.g, 1.0);
  float prog = max(s, 1.05 * (1.0 - gr)); return prog < 0.02 ? 1.0 : clamp((t.r - prog) / max(0.05, fwidth(t.r)) + 0.5, 0.0, 1.0); }
`;

/** Materiał kart (jeden na osobę — do zwolnienia razem z twarzą). `kolor` — naturalna barwa (bez siwizny), `siwizna` 0..1, `gestaAlfa` — próg alfy. */
export function materialWlosow4k(kolor: THREE.Color, siwizna: number, zapas: THREE.Texture | null, kolorWierzch: boolean, loki: LokiMasy | null = null): THREE.MeshStandardMaterial {
  wczytaj(zapas); const m = new THREE.MeshStandardMaterial({ color: kolor, map: zapas ?? undefined, alphaTest: 0.18, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0, vertexColors: kolorWierzch, envMapIntensity: 0.5 }); m.name = "WlosyKarty";
  const U = { uSiwy: { value: new THREE.Color(0.42, 0.41, 0.4) }, uSiwizna: { value: Math.min(1, Math.max(0, siwizna)) }, uAtlasNowy: uGotowy, uAtlasW: uAtlas, uRuchW: { value: new THREE.Vector3() }, ...(loki ? { uLoki: { value: teksturaLokow(loki) }, uLokiSk: { value: 1 / LOKI_MASY[loki].bok } } : {}) }; m.userData.uRuch = U.uRuchW;
  m.onBeforeCompile = (sh, r) => {
    Object.assign(sh.uniforms, U); ulepsz(r);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tangent; varying vec3 vStycz; varying float vNas; uniform vec3 uRuchW;" + (loki ? "\nvarying vec3 vPozL; varying mat3 vOsL;" : "")).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (loki ? "vPozL = position; vOsL = mat3(modelViewMatrix);\n" : "") + "#ifdef USE_COLOR\n{ float gi = color.b > 3.5 ? 0.0 : color.b > 1.5 ? color.b - 2.0 : color.b; transformed += uRuchW * gi; transformed.y += dot(uRuchW, uRuchW) * gi * 3.0; }\n#endif\nvStycz = normalize((modelViewMatrix * vec4(tangent.xyz, 0.0)).xyz); vNas = tangent.w - 1.0;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + GLSL_WLOS + (loki ? GLSL_MASA : "")).replace("#include <map_pars_fragment>", "#include <map_pars_fragment>\nuniform sampler2D uAtlasW; varying float vNas;")
      .replace("#include <map_fragment>", /* glsl */ `
vec4 wT = texture2D(uAtlasW, vMapUv); if (uAtlasNowy < 0.5) wT = vec4(wT.r, 0.7, wT.r, wT.a); gWl = wT;
{ vec2 pxW = fwidth(vMapUv) * vec2(textureSize(uAtlasW, 0)); float mip = max(0.0, log2(max(pxW.x, pxW.y))); diffuseColor.a = clamp(wT.a * (1.0 + mip * 0.32), 0.0, 1.0) * smoothstep(wT.b - 0.22, wT.b + 0.10, vNas); /* każdy włos wyrasta w innym miejscu (wlosyModelu.odNasady) */ } // dalej od kamery mipmapy przerzedzają pasma — pokrycie bez zmian` + (loki ? "\n#ifdef USE_COLOR\nif (vColor.b > 3.5) diffuseColor.a = masaLokow(vColor.b - 4.0, vColor.g);\n#endif" : ""))
      .replace("#include <color_fragment>", /* glsl */ `
#ifdef USE_COLOR
float nasada = vColor.r, jasB = vColor.b, jasK = jasB > 3.5 ? 0.4 : vColor.g; if (jasB > 1.5 && jasB < 3.5) diffuseColor.a = 1.0; gBryla = step(1.5, jasB) * (1.0 - step(2.95, jasB)); gDred = gBryla * step(5.0, vMapUv.x * 6.0);
#else
float nasada = 1.0, jasK = 0.5, jasB = 1.0;
#endif
nasada = mix(nasada, max(nasada, 0.92), clamp(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)) * 2.6, 0.0, 0.65)); // jasne włosy rozpraszają światło w głąb — bez czarnych dziur między kosmykami
{ vec3 k = diffuseColor.rgb * mix(vec3(0.8, 0.86, 1.0), vec3(1.2, 1.1, 0.95), gWl.z) * mix(0.82, 1.20, jasK); k = mix(k, uSiwy * (0.8 + 0.4 * gWl.r), smoothstep(-0.30, 0.30, uSiwizna - gWl.z * 0.94 - 0.03)); // siwieje włos po włosie
  k = mix(k, vec3(dot(k, vec3(0.3, 0.55, 0.15))), 0.16); // brąz włosów mniej pomarańczowy (jak farba na skórze)
  gKolW = k * mix(1.75, 1.0, smoothstep(0.03, 0.30, dot(k, vec3(0.3, 0.55, 0.15)))) * min(nasada, 1.15) * (0.55 + 0.85 * gWl.r) * mix(0.62, 1.08, gWl.y) * (jasB > 3.5 ? 1.2 : jasB > 1.5 ? 1.5 : 1.0); if (jasB > 1.5 && jasB < 3.5) gKolW = max(gKolW, vec3(0.030, 0.025, 0.022)); if (jasB < 1.5) gKolW = max(gKolW, vec3(0.024, 0.0205, 0.0185) * (0.45 + 0.85 * gWl.r) * mix(0.6, 1.0, gWl.y)); /* czarne włosy: L* ok. 17, z rysunkiem pasm — nie czarna plama */ gKolW *= mix(1.0, 0.35 + 0.95 * gWl.r * gWl.y, gDred); /* dredy: rowki i zbite włókna, bez gładkiej rurki */ diffuseColor.rgb = gKolW; } // zbite, ciemne sploty nie są czarną plamą`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection; nonPerturbedNormal = normal;\n#endif // normalna pasma jest promieniowa (jedna bryła fryzury) — odwrócona na spodniej stronie karty dawała czarne łaty w jasnych włosach")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n{ float jasW = smoothstep(0.035, 0.16, dot(diffuse, vec3(0.3, 0.55, 0.15))); /* jasne włosy w cieniu: światło błądzi między włosami i wychodzi ciepłe — bez tego boki blond fryzury były szarą łatą */ { vec3 aH = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)); float iH = dot(aH, vec3(0.3, 0.6, 0.1)); reflectedLight.indirectDiffuse = diffuseColor.rgb * mix(aH, iH * vec3(1.04, 1.0, 0.94), 0.8); } /* odbicie trawy i nieba: jasne włosy w cieniu robiły się zielonkawe, brązowe niebieskawe (inne niż malowane boki obok) */ reflectedLight.indirectDiffuse *= 1.25 * mix(mix(0.7, 1.0, gWl.y) * min(1.0, 0.45 + 0.55 * nasada), 1.0, 0.7 * jasW) * mix(vec3(1.0), vec3(2.1, 1.75, 1.35), jasW); } reflectedLight.indirectSpecular *= 0.12 * gWl.y;");
  };
  m.customProgramCacheKey = () => "wlosy4k-18" + (kolorWierzch ? "c" : "") + (loki ? "l" : ""); return m;
}
