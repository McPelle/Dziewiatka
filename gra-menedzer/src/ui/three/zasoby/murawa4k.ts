// Murawa scen meczu (grafika 4K, etap 2): ten sam stan boiska co zasoby/murawa.ts (wspólne uniformy: poziom ligi, wzór i wysokość
// koszenia, zużycie, ślady meczu, pogoda, linie), ale nowy wygląd darni:
//  • mapy z własnych źdźbeł 3D wypalonych z góry (scripts/generatory/murawa_blender.py) — jasność, zeschnięcie, wysokość, normalne, zasłonięcie;
//  • źdźbła leżą w kierunku jazdy kosiarki: kafel obrócony osobno w każdym pasie, więc pasy koszenia wynikają z ułożenia trawy i światła,
//    a połysk zależny od kąta kamery (jak na transmisji) zostaje ze wzoru dotychczasowej murawy;
//  • z kamery TV darń nie jest gładka: drobne smugi wzdłuż jazdy kosiarki, kępki i zakładka pasów;
//  • światło przechodzi przez źdźbła (pod słońce trawa jest jaśniejsza i żółtawa), cień między źdźbłami z mapy zasłonięcia;
//  • farba linii leży na źdźbłach (z bliska poszarpany brzeg i prześwity), gleba ze skanu CC0.
// Podpięcie: murawa4k(material) na materiale z materialMurawy() — scena meczu; menu i podglądy używają dotychczasowej wersji.
// Wariant tani (słabsze telefony): jedna próbka darni bez mapy normalnych.
import { GLSL_CIEN_STOP, uStopy } from "../tv/cienStop";
import { GLSL_NACISK, uZywa } from "../zywaNawierzchnia/glslNacisk"; // ślady butów, piłki i wślizgów (żywa nawierzchnia)
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture } from "../../jakosc4k/tekstury3d";
import { ladujTeksture } from "../../jakosc4k/ktx2";
import { profilAktywny } from "../../jakosc4k/profil";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";
import { naSrednim } from "../sredniPamiec";
import { M4_DARN_A, M4_DARN_N, M4_GLEBA_A, M4_GLEBA_N } from "./murawa4kDane";
import { GLSL_FUNKCJE, KOL_MURAWY_4K } from "./murawa";
import { GLSL_POL_LINII } from "../liniiBoiska";

const tk = { uDarnA: { value: null as THREE.Texture | null }, uDarnN: { value: null as THREE.Texture | null }, uGlebaA: { value: null as THREE.Texture | null }, uGlebaN: { value: null as THREE.Texture | null } };
const PLIKI: [keyof typeof tk, string, string, boolean][] = [["uDarnA", M4_DARN_A, "darn-a-2048", false], ["uDarnN", M4_DARN_N, "darn-n-2048", false], ["uGlebaA", M4_GLEBA_A, "gleba-a-1024", true], ["uGlebaN", M4_GLEBA_N, "gleba-n-1024", false]];
/** Mapy darni: od razu wersja z paczki (1024 / 512 px), na wysokim poziomie zaraz potem 2048 px z pliku (KTX2 — skompresowane w pamięci karty). */
function tekstury(renderer?: THREE.WebGLRenderer): void {
  if (!tk.uDarnA.value) for (const [k, url, nazwa, srgb] of PLIKI) {
    const t = new THREE.TextureLoader().load(url, naSrednim() ? (q) => void skompresuj(q) : undefined); /* „Średni”: darń i gleba skompresowane jak w 4K, tylko z wersji 1024 px — 4 zamiast 16 MB przez cały mecz */ t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.max(8, anizotropia4k()); t.userData.wspolna = true;
    zarejestrujTeksture(t, { nazwa, scena: "wspolne" }); tk[k].value = t; }
  const p = profilAktywny().profil; if (!renderer || ulepszone || (p !== "wysoki" && p !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return;
  ulepszone = true;
  for (const [k, , nazwa, srgb] of PLIKI) void ladujTeksture({ ktx2: `3d/tekstury/murawa/${nazwa}.ktx2`, zapas: `3d/tekstury/murawa/${nazwa}.webp` }, renderer, { srgb, scena: "wspolne", nazwa }).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.max(8, anizotropia4k(renderer)); t.userData.wspolna = true; t.needsUpdate = true; const stara = tk[k].value; tk[k].value = t; stara?.dispose(); }).catch(() => { /* zostaje wersja z paczki */ });
}
let ulepszone = false;
/** Kontekst grafiki zniknął (nowa scena na nowym płótnie): tekstury skompresowane trzeba wczytać od nowa. */
export function odnowMurawe4k(): void { ulepszone = false; for (const k of Object.keys(tk) as (keyof typeof tk)[]) { const t = tk[k].value; if (t && (t as THREE.CompressedTexture).isCompressedTexture) { t.dispose(); tk[k].value = null; } } }

const GLSL_4K = /* glsl */ `
uniform sampler2D uDarnA; uniform sampler2D uDarnN; uniform sampler2D uGlebaA; uniform sampler2D uGlebaN;
const float KAFEL = 1.15;
`;

const FRAG = /* glsl */ `
vec2 pp = vMP, dPx = dFdx(pp), dPy = dFdy(pp);
float slad = max(length(dPx), length(dPy)); // m murawy na piksel
float bl = 1.0 - smoothstep(0.004, 0.03, slad), sr = 1.0 - smoothstep(0.05, 0.22, slad); // blisko: widać źdźbła; średnio: kępki
// —— koszenie: znak pasa i kierunek położenia źdźbeł ——
vec2 d2; float s2; vec4 ko = mKoszenie(pp, d2, s2); bool dwa = (uWzor > 1.5 && uWzor < 2.5) || (uWzor > 5.5 && uWzor < 6.5);
vec2 L = uWzor < 0.5 ? vec2(0.0, 1.0) : ko.yz * (ko.x >= 0.0 ? 1.0 : -1.0);
if (dwa) L = normalize(L + 0.8 * d2 * (s2 >= 0.0 ? 1.0 : -1.0));
if (uWzor > 2.5 && uWzor < 3.5) { float aL = floor(atan(L.y, L.x) / 0.3927 + 0.5) * 0.3927; L = vec2(cos(aL), sin(aL)); } // koła: kierunek skokami, żeby kafel się nie rozciągał
mat2 RL = mat2(L.y, L.x, -L.x, L.y);
vec4 nac = nacisk(vec2(pp.x, -pp.y)); { float nz0 = 1.0 - smoothstep(0.1, 0.42, slad); nac = vec4(nac.x * nz0, -nac.y * nz0, nac.z, nac.w * nz0); } // żywa nawierzchnia: ugięcie (układ płyty) i ślad trwały
vec3 tA; vec2 tNxy = vec2(0.0); float tAO = 0.5;
#ifdef TANIA
{ vec2 u1 = RL * pp / KAFEL; tA = textureGrad(uDarnA, u1, RL * dPx / KAFEL, RL * dPy / KAFEL).rgb; }
#else
if (slad < 0.12) { // dwa niezależne ułożenia kafla mieszane plamami ok. 1 m — bez powtarzalnego wzoru
  mat2 R2 = mat2(0.921, 0.389, -0.389, 0.921) * RL; vec2 u1 = RL * pp / KAFEL, u2 = R2 * pp / (KAFEL * 1.13) + vec2(0.37, 0.61); float mm = smoothstep(0.42, 0.58, mFbm(pp * 0.83 + 3.1));
  vec2 g1x = RL * dPx / KAFEL, g1y = RL * dPy / KAFEL, g2x = R2 * dPx / (KAFEL * 1.13), g2y = R2 * dPy / (KAFEL * 1.13);
  tA = mix(textureGrad(uDarnA, u1, g1x, g1y).rgb, textureGrad(uDarnA, u2, g2x, g2y).rgb, mm);
  vec3 n1 = textureGrad(uDarnN, u1, g1x, g1y).rgb, n2 = textureGrad(uDarnN, u2, g2x, g2y).rgb; tNxy = mix((n1.xy * 2.0 - 1.0) * RL, (n2.xy * 2.0 - 1.0) * R2, mm); tAO = mix(n1.b, n2.b, mm); // v * M = transpose(M) * v — z układu kafla na układ boiska
} else tA = vec3(0.523, 0.169, 0.638);
#endif
float makro = mFbm(pp * 0.09), makro2 = mSzum(pp * 0.023 + 11.0), plamki = mSzum(pp * 0.55 + 2.0);
float jedn = 0.6 + 0.4 * clamp(uPlamy * 2.0 + uSucho * 1.5, 0.0, 1.0);
// smugi po wale i kępki w skali 5–60 cm: ten sam kafel rozciągnięty wzdłuż jazdy — tę fakturę widać z kamery transmisji
vec2 kSm = vec2(1.0 / 7.3, 1.0 / 19.0); vec2 uS = RL * pp * kSm + 0.21; float smugi = textureGrad(uDarnA, uS, RL * dPx * kSm, RL * dPy * kSm).r;
#ifndef TANIA
vec2 kS2 = vec2(1.0 / 3.1, 1.0 / 4.7); smugi = mix(smugi, textureGrad(uDarnA, RL * pp * kS2 + 0.63, RL * dPx * kS2, RL * dPy * kS2).b * 0.82, 0.45);
#endif
vec3 kol = uKol * (1.0 + (tA.r - 0.523) * 1.7) * (1.0 + (smugi - 0.523) * 1.15) * (1.0 + (makro - 0.5) * 0.24 * jedn) * (1.0 + (makro2 - 0.5) * 0.16 * jedn) * (1.0 + (plamki - 0.5) * 0.12 * jedn);
kol *= mix(vec3(1.0), vec3(1.07, 0.985, 0.88), (makro - 0.5) * 1.3 + (tA.b - 0.638) * 0.25); // miejscami cieplejsza, miejscami chłodniejsza; czubki cieplejsze
kol *= 1.0 - 0.055 * (1.0 - abs(ko.x)) * step(0.5, uWzor); // zakładka przejazdów kosiarki
// zeschnięte źdźbła: pojedyncze zawsze, więcej w niższych ligach
float sucho = clamp(smoothstep(0.3, 0.85, tA.g) * (0.34 + uSucho * 1.7) + (makro2 - 0.55) * uSucho * 1.5 + uSucho * 0.16, 0.0, 1.0);
kol = mix(kol, vec3(0.255, 0.2, 0.085) * (0.6 + 0.75 * tA.r), sucho * 0.75);
float chw = uChwasty > 0.0 ? smoothstep(0.62, 0.72, mFbm(pp * 0.7 + 3.0)) * uChwasty : 0.0;
kol = mix(kol, vec3(0.075, 0.165, 0.055) * (0.65 + 0.7 * tA.r), chw * 0.6);
tAO = mix(tAO, 0.6, nac.w * 0.6); kol *= mix(1.0, clamp(0.16 + 1.68 * tAO, 0.0, 1.45), bl); // głąb darni w cieniu (średnia 1 — z daleka jasność bez zmian)
if (uSztuczna > 0.5) { // sztuczna: równy odcień, rolki 4 m z włóknem w przeciwne strony, granulat gumowy między włóknami
  float rolka = step(0.5, fract(pp.x / 8.0)) * 2.0 - 1.0; kol = vec3(0.045, 0.15, 0.05) * (0.75 + 0.5 * tA.r) * (0.93 + 0.14 * makro);
  vec3 kv = normalize(-vViewPosition); vec2 vh0 = vec2(dot(kv, vMT), dot(kv, vMB)); vh0 /= max(1e-4, length(vh0)); kol *= 1.0 + 0.07 * rolka * vh0.y + 0.02 * rolka;
  kol *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.06, abs(fract(pp.x / 4.0 + 0.5) - 0.5) * 4.0)); kol = mix(kol, vec3(0.022, 0.02, 0.018), smoothstep(0.55, 0.25, tA.b) * 0.7 * bl); }
// —— połysk pasów zależny od kierunku patrzenia względem położenia źdźbeł (wzór dotychczasowej murawy) ——
vec3 kierV = normalize(-vViewPosition); vec2 vh = vec2(dot(kierV, vMT), dot(kierV, vMB)); vh /= max(1e-4, length(vh)); float skos = 1.0 - abs(dot(kierV, normalize(cross(vMT, vMB))));
float sheen = ko.x * dot(ko.yz, vh) + 0.35 * ko.x; if (dwa) sheen = 0.62 * sheen + 0.36 * (s2 * dot(d2, vh) + 0.35 * s2); // krata: pasy wzdłuż boiska słabsze od poprzecznych (razem spokojna różnica jasności)
if (uLogo > 0.5) { float rr = length(pp), aa = atan(pp.y, pp.x), ksz = 1.0 - smoothstep(-0.12, 0.12, rr - (3.4 + 1.5 * cos(5.0 * aa))), obr = 1.0 - smoothstep(0.25, 0.4, abs(rr - 6.2)); sheen = mix(sheen, -(dot(vec2(0.0, 1.0), vh) + 0.35) * 1.1, max(ksz, obr) * (1.0 - smoothstep(7.0, 7.2, rr))); }
sheen = 0.46 * sheen * (1.0 - 0.55 * nac.w) + 1.15 * dot(nac.xy, vh); // przygnieciona trawa kładzie się w stronę nacisku: od widza jaśniejsza, do widza ciemniejsza
float wysF = clamp(0.38 + uWys / 45.0, 0.6, 1.6); kol *= 1.0 - clamp((uWys - 28.0) * 0.004, -0.04, 0.12);
float niereg = uKrzywe > 0.0 ? 0.6 + 0.8 * mSzum(pp * 0.15) : 1.0;
kol *= 1.0 + 1.3 * uSheen * wysF * sheen * (0.55 + 0.45 * skos) * niereg * (uSztuczna > 0.5 ? 0.0 : 1.0); if (uSztuczna > 0.5) kol *= 1.0 + 0.1 * dot(nac.xy, vh) - 0.12 * nac.w;
// —— zużycie: mapa boiska, ślady meczu, łysiny z glebą ——
vec2 mu = vec2(pp.x / uZasieg.x, pp.y / uZasieg.y) * 0.5 + 0.5; vec4 zm = texture2D(uMapa, mu); { vec2 poza = smoothstep(0.49, 0.5, abs(mu - 0.5)); zm = mix(zm, vec4(0.0, 0.0, 0.0, 0.5), max(poza.x, poza.y)); }
float zuz = zm.r * uZuz * uLys * 1.25 + zm.g * min(1.0, uZuz * 1.6) * 0.85 + max(0.0, zm.a - 0.5) * 2.0 * uPlamy * (0.5 + uZuz);
zuz += (mFbm(pp * 1.3) - 0.5) * 0.4 + (tA.b - 0.638) * 0.42; zuz += nac.z * 0.95; if (uSztuczna > 0.5) zuz *= 0.25;
float rzadka = smoothstep(0.22, 0.48, zuz), lysa = smoothstep(0.5, 0.64, zuz);
kol = mix(kol, mix(kol, vec3(0.17, 0.14, 0.07), 0.5) * 0.88, rzadka);
kol *= 1.0 - (0.2 + 0.16 * uMokro) * smoothstep(0.0, 0.2, nac.z) * (1.0 - lysa); // odciski butów: darń zbita i ciemniejsza, zostaje do końca meczu
vec3 gl = vec3(0.1, 0.075, 0.05); if (lysa > 0.0) gl = texture2D(uGlebaA, pp / 0.9).rgb * vec3(0.8, 0.86, 0.72); /* brąz bez różu */ gl = mix(gl, gl * vec3(0.42, 0.4, 0.38), uMokro); kol = mix(kol, gl, lysa);
// —— szron, śnieg, przemoczenie, kałuże ——
float szr = uSzron <= 0.0 ? 0.0 : uSzron * (0.55 + 0.3 * smoothstep(0.45, 0.9, tA.b) + 0.3 * (mFbm(pp * 0.25) - 0.5)) * (1.0 - lysa) * (1.0 - 0.6 * zm.r * uZuz) * (1.0 - 0.85 * clamp(nac.z * 3.2 + nac.w * 0.6, 0.0, 1.0)); kol = mix(kol, vec3(0.42, 0.48, 0.48), clamp(szr, 0.0, 1.0) * 0.6);
float snieg = uSnieg <= 0.0 ? 0.0 : uSnieg * clamp(1.0 - smoothstep(0.25, 0.75, zm.r * 1.4 + (mFbm(pp * 0.8) - 0.5) * 0.5 + (tA.b - 0.638) * 0.5 * bl + nac.z * 0.75 + 0.42 * smoothstep(0.05, 0.16, nac.z)), 0.0, 1.0); kol = mix(kol, vec3(0.86, 0.88, 0.92) * (0.93 + 0.07 * mSzum(pp * 6.0)), snieg);
kol *= mix(vec3(1.0), vec3(0.74, 0.8, 0.74), uMokro * (1.0 - lysa) * (1.0 - snieg));
float woda = uKaluze * uMokro <= 0.0 ? 0.0 : uKaluze * uMokro * smoothstep(0.64, 0.69, zm.b + (mFbm(pp * 0.6) - 0.5) * 0.3 - (tA.b - 0.638) * 0.12 * bl); kol = mix(kol, kol * 0.35 + vec3(0.02, 0.025, 0.03), woda);
// —— linie: farba na źdźbłach ——
float farba = 0.0;
if (uLinie > 0.5) {
  vec2 pl = pp + uKrzywe * 0.18 * vec2(mSzum(pp.yx * 0.09) - 0.5, mSzum(pp * 0.09 + 5.0) - 0.5);
  float dL = sdLinie(pl), hw = ${GLSL_POL_LINII} + uKrzywe * 0.03, aa = max(fwidth(dL), 1e-4), aP = 0.5 * length(fwidth(pl)); vec2 lX = dFdx(pl), lY = dFdy(pl);
  if (aP > 0.1 && dL < 3.0 * aP + 0.2) { vec2 nL = vec2(sdLinie(pl + vec2(0.03, 0.0)) - sdLinie(pl - vec2(0.03, 0.0)), sdLinie(pl + vec2(0.0, 0.03)) - sdLinie(pl - vec2(0.0, 0.03))); float nD = length(nL); if (nD > 1e-5) aP = min(aP, 0.7 * (abs(dot(lX, nL)) + abs(dot(lY, nL))) / nD); }
  aa = max(aa, aP); float hwE = max(hw, aa * 0.75), pokr = sqrt(hw / hwE);
  float dF = dL - (tA.b - 0.638) * 0.034 * bl; farba = (1.0 - smoothstep(hwE - aa, hwE + aa, dF)) * pokr; // brzeg po źdźbłach
  if (uFarba > 0.0 && farba > 0.0) farba *= 1.0 - uFarba * smoothstep(0.35, 0.75, mFbm(pp * 2.7) + (0.6 - tA.b) * 0.5);
  farba *= mix(1.0, 0.2 + 0.8 * smoothstep(0.12, 0.5, tA.b), bl); farba *= mix(1.0, 0.75 + 0.25 * tA.b, lysa) * (1.0 - woda * 0.7);
  kol *= mix(uOdcienMur, vec3(1.0), clamp(uSnieg + uSzron, 0.0, 1.0)); vec3 kolL = uSnieg > 0.5 ? vec3(0.9, 0.22, 0.04) : vec3(0.84, 0.85, 0.83) * (0.86 + 0.26 * tA.r) * mix(1.0, clamp(0.4 + 1.2 * tAO, 0.0, 1.1), bl); kol = mix(kol, kolL, farba); }
diffuseColor.rgb = kol * cienStop(vec2(pp.x, -pp.y));
float mLysa = lysa, mWoda = woda, mFarba = farba, mSnieg = snieg, mSzr = szr, mMat = max(max(lysa, woda), max(snieg, farba * 0.7));
`;

const FRAG_NORMALNE = /* glsl */ `
#include <normal_fragment_maps>
#ifndef TANIA
{ vec2 nz = lysaN(pp, mLysa); vec2 nx = mix(tNxy * 0.95 * (1.0 - 0.45 * nac.w) + nac.xy * 0.24, nz, mLysa) * (1.0 - mWoda) * (1.0 - mFarba * 0.35) * (1.0 - mSnieg * 0.7);
  normal = normalize(vMT * nx.x + vMB * nx.y + normal * sqrt(max(0.05, 1.0 - dot(nx, nx)))); }
#endif`;

/** Światło przez źdźbła: pod słońce darń jaśniejsza i żółtawa, ze słońcem za plecami ciemniejsza (tylko oświetlona część — cień zostaje cieniem). */
const FRAG_PRZESWIT = /* glsl */ `
#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float pz = dot(kierV, directionalLights[0].direction); vec3 gora = normalize(cross(vMT, vMB)); float nis = 1.0 - clamp(dot(gora, directionalLights[0].direction), 0.0, 1.0);
  float ps = clamp(0.5 - 0.5 * pz, 0.0, 1.0); reflectedLight.directDiffuse *= mix(vec3(1.0), mix(vec3(0.93, 0.95, 0.99), vec3(1.2, 1.13, 0.86), ps), (1.0 - mMat) * (0.45 + 0.55 * nis)); }
#endif`;

function zbuduj(U: Record<string, THREE.IUniform>, tania: boolean, renderer?: THREE.WebGLRenderer): THREE.MeshStandardMaterial {
  tekstury(renderer);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 }); m.name = "murawa4k"; m.userData.murawa = U; m.userData.murawa4k = true; if (tania) m.userData.murawaTania = true;
  if (tania) m.defines = { ...m.defines, TANIA: 1 };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, tk, uStopy, uZywa);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vMP; varying vec3 vMT; varying vec3 vMB;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMP = position.xy; vMT = normalize((modelViewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vMB = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL_FUNKCJE + GLSL_4K + GLSL_CIEN_STOP + GLSL_NACISK + "\nvec2 lysaN(vec2 p, float l) { return l <= 0.0 ? vec2(0.0) : (texture2D(uGlebaN, p / 0.9).xy * 2.0 - 1.0) * mix(1.0, 0.45, uMokro); }\n")
      .replace("#include <map_fragment>", FRAG)
      .replace("#include <roughnessmap_fragment>", /* glsl */ `#include <roughnessmap_fragment>
roughnessFactor = mix(0.72, 0.96, mLysa); roughnessFactor = mix(roughnessFactor, mix(0.46, 0.42, mLysa) - 0.1 * nac.w, uMokro * (1.0 - mSnieg)); roughnessFactor = mix(roughnessFactor, 0.66, mFarba);
roughnessFactor = mix(roughnessFactor, 0.92, max(mSzr, mSnieg)); if (uSztuczna > 0.5) roughnessFactor = mix(0.6, 0.35, uMokro); roughnessFactor = mix(roughnessFactor, 0.04, mWoda);`)
      // odbicie zwierciadlane darni: źdźbła zasłaniają się nawzajem — słabsze niż gładkiej powierzchni, pełne tylko w kałużach
      .replace("#include <lights_fragment_begin>", "{ float mSpek = mix(mix(0.2 + 0.25 * bl, 0.5, mLysa), 1.0, mWoda) * (1.0 - 0.25 * uMokro * (1.0 - mWoda) * (1.0 - bl)); material.specularColor *= mSpek; material.specularF90 *= mix(mSpek * 0.6, 1.0, mWoda); }\n#include <lights_fragment_begin>")
      .replace("#include <lights_fragment_end>", FRAG_PRZESWIT)
      .replace("#include <normal_fragment_maps>", FRAG_NORMALNE);
  };
  m.customProgramCacheKey = () => (tania ? "murawa4k-tania-3" : "murawa4k-3");
  return m;
}

/** Nowy wygląd murawy na uniformach istniejącego materiału (materialMurawy / tanaMurawa): ustawMurawe() działa dalej na obu. null — to nie murawa PBR. */
export function murawa4k(z: THREE.Material, o: { tania?: boolean; renderer?: THREE.WebGLRenderer } = {}): THREE.MeshStandardMaterial | null {
  const U = z.userData.murawa as Record<string, THREE.IUniform> | undefined; if (!U) return null; if (z.userData.murawa4k && !!z.userData.murawaTania === !!o.tania) return z as THREE.MeshStandardMaterial;
  if (!U.u4k?.value) { U.u4k = { value: 1 }; (U.uKol.value as THREE.Color).set(KOL_MURAWY_4K[(U.uPoziom?.value ?? 1) - 1]); }
  const m = zbuduj(U, !!o.tania, o.renderer), s = z as THREE.MeshStandardMaterial; m.polygonOffset = s.polygonOffset; m.polygonOffsetFactor = s.polygonOffsetFactor; m.polygonOffsetUnits = s.polygonOffsetUnits; m.envMapIntensity = s.envMapIntensity; return m;
}
