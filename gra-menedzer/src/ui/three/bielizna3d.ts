// Bielizna termoaktywna i brzegi stroju na modelu piłkarza (łatka 1.6.2, zgłoszenie gracza: „termo i lajkry są niewidoczne”).
//
// Przyczyna: (1) rękaw termo był zwykłym materiałem w kolorze rękawa koszulki, a siatka rękawa kończy się poszarpaną linią
// (zdziesiątkowana siatka) bez brzegu, bez cienia i tą samą fakturą — oba zlewały się w jeden długi rękaw; (2) siatka „Lajkry”
// (0,726–0,795 m) była ZAWSZE w kolorze spodenek, także bez lajkr — wyglądała jak dłuższe spodenki, a prawdziwe lajkry nie
// różniły się niczym (ten sam kolor, ten sam materiał, brak brzegu spodenek).
//
// Co robi moduł — proceduralnie w shaderach (zero tekstur, zero nowych siatek i atrybutów: limit iOS, wersja lekka Lambert):
//  • KOSZULKA: równy brzeg krótkiego rękawa (cięcie po gładkiej krzywej — bez schodków siatki), lamówka/mankiet w kolorze
//    wykończenia, nitka obszycia, zawinięcie (ciemniejszy brzeg = grubość materiału), rękaw lekko odstaje od ramienia (+3,5 mm);
//    w otworze dekoltu (V, polo, stójka) — termo zamiast skóry, gdy zawodnik ma termo;
//  • TERMO (przedramię): matowa, gęsta dzianina (o ton ciemniejsza, bez połysku poliestru), cień kontaktowy pod brzegiem rękawa,
//    płaski szew na spodzie ramienia, prążkowany mankiet przy nadgarstku;
//  • SPODENKI: lamówka na dole nogawki, nitka, zawinięcie i lekkie odstawanie nogawki;
//  • LAJKRY: kolor spodenek (IFAB 4), lekki połysk lycry, cień kontaktowy pod nogawką, elastyczny ściągacz z prążkami na dole;
//    długość z DNA (krótkie: 4–7 cm spod nogawki) albo z generatora ubioru (do połowy uda / nad kolano / do łydki);
//  • SZYJA: termo z okrągłym dekoltem (wystaje kilka mm nad ściągaczem kołnierza, wypełnia wycięcie V) albo z golfem (wysoki
//    kołnierz pod szyją, ~4 cm nad kołnierzem koszulki, lekko odsunięty od skóry, zawinięty brzeg) — w kolorze rękawa termo.
//
// Geometria (model w pozie spoczynkowej, m): oś prawego ramienia z PCA siatki „Przedramie” (lewe — lustro x), brzeg rękawa
// koszulki dopasowany do siatki (t od −0,149 do −0,218 wokół osi) minus 8 mm, szyja: środek z = 0,025, promień ≈ 5,5 cm;
// koszulka przy szyi: przód 1,598, tył 1,629; spodenki od 0,774; skóra uda do ~0,76 (wyżej siatka „Lajkry”).
// Pomiar i test: scripts/stroje3d/termo360.mjs (README), kolory: generatorUbioru.kolorBielizny (Przepis 4 IFAB).
import * as THREE from "three";

/** Dolna krawędź nogawki spodenek (m). */
export const BRZEG_SPODENEK = 0.774;
/** Cięcie lajkr (dolna krawędź, m) wg długości. Krótkie — z DNA (ciecieLajkr). */
export const CIECIE_LAJKR = { udo: 0.655, kolano: 0.5, lydka: 0.3, spodnie: 0.3 } as const;
/** Krótkie lajkry: dolny brzeg 0,705–0,728 m → spod nogawki wystaje 4,6–6,9 cm (różne modele i rozmiary, stałe dla osoby). */
export function ciecieLajkr(dlugosc: "krotkie" | "udo" | "kolano" | "lydka" | "spodnie", h: number): number {
  if (dlugosc !== "krotkie") return CIECIE_LAJKR[dlugosc] - ((h >>> 5) % 7) * 0.003;
  return 0.705 + ((h >>> 11) % 24) * 0.001;
}

/** Wspólny GLSL: współrzędne ramienia (t wzdłuż osi, r od osi, kąt a) i gładki brzeg rękawa. */
const GLSL_RAMIE = /* glsl */ `
float bzRamie(vec3 q, out float r, out float a) {
  vec3 d = vec3(abs(q.x), q.y, q.z) - vec3(0.417, 1.278, 0.088);
  float t = dot(d, vec3(0.587, -0.567, 0.578));
  float x1 = dot(d, vec3(0.404, 0.824, 0.398)), x2 = dot(d, vec3(-0.702, 0.0, 0.713));
  r = length(vec2(x1, x2)); a = atan(x2, x1); return t;
}
float bzBrzeg(float a) { return -0.203 + 0.045 * cos(a - 0.785); }
`;
/** Górna krawędź termo przy szyi: 1 — okrągły dekolt (tuż nad ściągaczem koszulki), 2 — golf. */
const GLSL_SZYJA = /* glsl */ `
float bzGoraTermo(vec3 q, float typ) {
  float tyl = smoothstep(0.075, -0.03, q.z);
  return typ > 1.5 ? mix(1.634, 1.668, tyl) : mix(1.599, 1.634, tyl);
}
float bzRSzyi(vec3 q) { return length(vec2(q.x, q.z - 0.025)); }
`;

type U<T> = { value: T };
const lancuch = (m: THREE.Material, klucz: string, f: (sh: THREE.WebGLProgramParametersWithUniforms) => void) => {
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { prev(sh, r); f(sh); };
  m.customProgramCacheKey = () => `${prevKey()}|${klucz}`;
  m.needsUpdate = true;
};
const vert = (sh: THREE.WebGLProgramParametersWithUniforms, nazwa: string, extra = "") => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 ${nazwa};`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${nazwa} = position;${extra}`);
};

/** Kolor wykończenia (lamówka) części w kolorze `kolor`: drugi kolor kompletu, a gdy zbyt podobny — przyciemniony/rozjaśniony ton
 *  (test: scripts/lowca-bledow/test_lataka162.ts — ≥ 12% dla wszystkich kompletów klubów). */
export function kolorLamowki(kolor: string, ...kandydaci: (string | undefined)[]): THREE.Color {
  const c = new THREE.Color(kolor);
  // drugi kolor kompletu tylko, gdy wyraźnie inny (≥ 15% w którymś kanale) — podobne odcienie (granat/czarny) zlewałyby brzeg
  for (const k of kandydaci) { if (!k) continue; const d = new THREE.Color(k); if (Math.max(Math.abs(d.r - c.r), Math.abs(d.g - c.g), Math.abs(d.b - c.b)) >= 0.15) return d; }
  const j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return j > 0.5 ? c.multiplyScalar(0.72) : c.lerp(new THREE.Color(1, 1, 1), 0.35);
}

/** KOSZULKA: brzeg krótkiego rękawa (cięcie, lamówka, nitka, zawinięcie, odstawanie) i termo w otworze dekoltu. */
export function hakKoszulki(m: THREE.Material, o: { krotki: boolean; lamowka: THREE.Color; termo?: string; termoTyp: number }) {
  if (m.userData.bzKosz) { const u = m.userData.bzKosz as { k: U<number>; l: U<THREE.Color>; t: U<THREE.Color>; tt: U<number> }; u.k.value = o.krotki ? 1 : 0; u.l.value.copy(o.lamowka); if (o.termo) u.t.value.set(o.termo); u.tt.value = o.termo ? o.termoTyp : 0; return; }
  const uK = { value: o.krotki ? 1 : 0 }, uL = { value: o.lamowka.clone() }, uT = { value: new THREE.Color(o.termo ?? "#000000") }, uTT = { value: o.termo ? o.termoTyp : 0 };
  m.userData.bzKosz = { k: uK, l: uL, t: uT, tt: uTT };
  const maKolnierz = !!m.userData.uWzor; // materialStroju (kołnierz kolnierz3d w shaderze)
  lancuch(m, "bzKosz1", (sh) => {
    Object.assign(sh.uniforms, { uBzK: uK, uBzL: uL, uBzT: uT, uBzTT: uTT });
    // rękaw odstaje od ramienia przy brzegu (grubość, luz) — tylko na rękawie, przy krótkim rękawie
    vert(sh, "vBzP", `\nif (uBzK > 0.5 && abs(position.x) > 0.2) { float rr, aa; float tt = bzRamie(position, rr, aa); if (rr < 0.11) transformed += objectNormal * 0.0035 * smoothstep(-0.06, 0.0, tt - bzBrzeg(aa)); }`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uBzK;\n${GLSL_RAMIE}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzP; uniform float uBzK; uniform vec3 uBzL; uniform vec3 uBzT; uniform float uBzTT;\n${GLSL_RAMIE}${GLSL_SZYJA}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
float bzD = 1.0;
if (uBzK > 0.5 && abs(vBzP.x) > 0.2) { float rr, aa; float tt = bzRamie(vBzP, rr, aa); if (rr < 0.11) { bzD = bzBrzeg(aa) - tt; if (bzD < 0.0) discard; } }`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
if (bzD < 0.02 && gl_FrontFacing) {
  // lamówka/mankiet 9 mm, nitka obszycia, zawinięty brzeg (1,8 mm ciemniej — grubość podwójnej warstwy)
  diffuseColor.rgb = mix(diffuseColor.rgb, uBzL, 1.0 - smoothstep(0.0085, 0.0098, bzD));
  diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.0098, 0.0106, bzD) * (1.0 - smoothstep(0.0112, 0.0122, bzD));
  diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.0018, bzD));
}
${maKolnierz ? `if (uBzTT > 0.5 && vBzP.y > 1.47 && abs(vBzP.x) < 0.2) { // termo w otworze dekoltu (V, polo, stójka) zamiast skóry
  vec4 kkB = kolnierz3dP(vBzP, uKol, uKolP); float otB = 1.0 - smoothstep(-0.0008, 0.0008, kkB.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, uBzT * 0.93, otB * (1.0 - step(bzGoraTermo(vBzP, uBzTT), vBzP.y)));
}` : ""}`);
  });
}

/** TERMO na przedramieniu: matowa dzianina, cień pod brzegiem rękawa, szew, prążkowany mankiet. */
export function materialTermo(kolor: string, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: kolor }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = 0.94; m.metalness = 0; }
  m.userData.termo = true;
  m.onBeforeCompile = (sh) => {
    vert(sh, "vBzP");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzP;\n${GLSL_RAMIE}`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{
  float rr, aa; float tt = bzRamie(vBzP, rr, aa); float d = tt - bzBrzeg(aa);
  diffuseColor.rgb *= 0.93; // gęsta, matowa dzianina: o ton ciemniej niż poliester koszulki
  diffuseColor.rgb *= mix(0.38, 1.0, smoothstep(-0.002, 0.03, d)); // cień kontaktowy pod brzegiem rękawa (rękaw odstaje)
  float s = abs(atan(sin(aa - 3.1416), cos(aa - 3.1416))) * rr; // płaski szew (flatlock) na spodzie ramienia
  diffuseColor.rgb *= 1.0 - 0.2 * (1.0 - smoothstep(0.0008, 0.0014, s)) + 0.07 * smoothstep(0.0014, 0.0018, s) * (1.0 - smoothstep(0.0024, 0.0028, s));
  float mk = smoothstep(0.203, 0.206, tt); // mankiet ściągaczowy przy nadgarstku: prążki co 2,5 mm, szew na górze
  diffuseColor.rgb *= 1.0 - mk * (0.05 + 0.07 * (0.5 + 0.5 * sin(aa * rr * 2513.0))) - 0.18 * smoothstep(0.2, 0.203, tt) * (1.0 - mk);
}`);
  };
  m.customProgramCacheKey = () => `termoRamie${lekka ? "L" : ""}`;
  return m;
}

/** SPODENKI: lamówka na dole nogawki, nitka, zawinięcie, lekkie odstawanie nogawki od uda. */
export function hakSpodenek(m: THREE.Material, lamowka: THREE.Color) {
  if (m.userData.bzSpod) { (m.userData.bzSpod as U<THREE.Color>).value.copy(lamowka); return; }
  const uL = { value: lamowka.clone() }; m.userData.bzSpod = uL;
  lancuch(m, "bzSpod1", (sh) => {
    sh.uniforms.uBzLS = uL;
    vert(sh, "vBzS", `\ntransformed += objectNormal * 0.004 * (1.0 - smoothstep(${BRZEG_SPODENEK}, 0.80, position.y));`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBzS; uniform vec3 uBzLS;")
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{ float d = vBzS.y - ${BRZEG_SPODENEK};
  if (d < 0.02 && gl_FrontFacing) {
    diffuseColor.rgb = mix(diffuseColor.rgb, uBzLS, 1.0 - smoothstep(0.0075, 0.0088, d));
    diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.0088, 0.0096, d) * (1.0 - smoothstep(0.0102, 0.0112, d));
    diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.0, 0.0016, d));
  }
  if (!gl_FrontFacing) diffuseColor.rgb *= 0.35; }`);
  });
}

/** Fragment GLSL lajkr (kolor, cień pod nogawką, ściągacz) — wspólny dla siatki „Lajkry” i skóry uda. `y` — wysokość. */
const GLSL_LAJKRY = (y: string, x: string, z: string) => `
  bzR = 0.42; // lycra: gładka, z lekkim połyskiem
  diffuseColor.rgb = uLajk;
  diffuseColor.rgb *= mix(0.5, 1.0, smoothstep(0.0, 0.022, ${BRZEG_SPODENEK} - ${y})); // cień kontaktowy pod nogawką spodenek
  float sci = 1.0 - smoothstep(uCut + 0.014, uCut + 0.016, ${y}); // elastyczny ściągacz 1,5 cm: prążki pionowe, szew u góry
  float kat = atan(${z} - 0.035, abs(${x}) - 0.135);
  diffuseColor.rgb *= 1.0 - sci * (0.06 + 0.06 * (0.5 + 0.5 * sin(kat * 190.0))) - 0.2 * smoothstep(uCut + 0.0145, uCut + 0.016, ${y}) * (1.0 - smoothstep(uCut + 0.0165, uCut + 0.0185, ${y}));
  diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(uCut, uCut + 0.0015, ${y})); // zawinięty dolny brzeg
`;

/** Siatka „Lajkry” (0,726–0,795 m): lajkry (kolor spodenek) albo — bez lajkr — skóra (dawniej zawsze kolor spodenek). */
export function materialLajkr(kolor: string, ciecie: number, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: kolor }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = 0.42; m.metalness = 0; }
  const uLajk = { value: new THREE.Color(kolor) }, uCut = { value: ciecie };
  m.userData.bzLajkry = { uLajk, uCut };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uLajk, uCut }); vert(sh, "vBzL");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBzL; uniform vec3 uLajk; uniform float uCut;")
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>\nfloat bzR = -1.0;\n{${GLSL_LAJKRY("vBzL.y", "vBzL.x", "vBzL.z")}}`);
  };
  m.customProgramCacheKey = () => `lajkryMesh${lekka ? "L" : ""}`;
  return m;
}

/** Uniformy bielizny w materiale skóry (siatka „Skora”: uda, szyja). Te same nazwy co dawne lajkryWSkorze (ubior3d). */
export type UniformyBielizny = { uLajk: U<THREE.Color>; uCut: U<number>; uGetK: U<THREE.Color>; uGetOd: U<number>; uGetDo: U<number>; uTermo: U<THREE.Color>; uTermoTyp: U<number> };
/** Shader bielizny na skórze: lajkry (od nogawki do cięcia), getry nad kolano, termo przy szyi (okrągły dekolt / golf). Łańcuch
 *  onBeforeCompile (skóra jednolita, twarz zostają), jeden program dla wszystkich postaci. */
export function bieliznaWSkorze(mat: THREE.Material): UniformyBielizny {
  const ud = mat.userData as { lajkryU?: UniformyBielizny };
  if (ud.lajkryU) return ud.lajkryU;
  const U: UniformyBielizny = { uLajk: { value: new THREE.Color() }, uCut: { value: -1 }, uGetK: { value: new THREE.Color() }, uGetOd: { value: 9 }, uGetDo: { value: 9 }, uTermo: { value: new THREE.Color() }, uTermoTyp: { value: 0 } };
  lancuch(mat, "bielizna2", (sh) => {
    Object.assign(sh.uniforms, U);
    // golf: kołnierz odsunięty od szyi o 3 mm (grubość dzianiny), przy górnym brzegu wraca do skóry — bez przenikania przez brodę
    vert(sh, "vBzK", `\nif (uTermoTyp > 1.5 && position.y > 1.57 && abs(position.x) < 0.12 && bzRSzyi(position) < 0.075) { float gt = bzGoraTermo(position, uTermoTyp); transformed += objectNormal * 0.003 * smoothstep(1.57, 1.6, position.y) * (1.0 - smoothstep(gt - 0.008, gt, position.y)); }`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uTermoTyp;\n${GLSL_SZYJA}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzK;\nuniform vec3 uLajk; uniform float uCut; uniform vec3 uGetK; uniform float uGetOd; uniform float uGetDo; uniform vec3 uTermo; uniform float uTermoTyp;\n${GLSL_SZYJA}`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
float bzR = -1.0;
if (vBzK.y < 0.8 && vBzK.y > uCut) {${GLSL_LAJKRY("vBzK.y", "vBzK.x", "vBzK.z")}}
if (vBzK.y > uGetOd && vBzK.y < uGetDo) diffuseColor.rgb = uGetK;
if (uTermoTyp > 0.5 && abs(vBzK.x) < 0.2 && vBzK.y > 1.3) {
  float gt = bzGoraTermo(vBzK, uTermoTyp);
  float rs = bzRSzyi(vBzK);
  // termo okrywa cały tułów i barki: skóra widoczna nad koszulką na mięśniu czworobocznym (poza szyją) też jest termo
  if ((vBzK.y < gt && (vBzK.y < 1.6 || rs < 0.075)) || (abs(vBzK.x) > 0.06 && rs > 0.072 && vBzK.y < 1.632)) {
    bzR = 0.94; diffuseColor.rgb = uTermo * 0.93;
    if (uTermoTyp > 1.5) { // golf: pionowy ściągacz, zawinięty górny brzeg 1,2 cm, cień przy kołnierzu koszulki
      float kat = atan(vBzK.x, vBzK.z - 0.025);
      diffuseColor.rgb *= 1.0 - 0.07 * (0.5 + 0.5 * sin(kat * 120.0));
      diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(gt - 0.013, gt - 0.011, vBzK.y) * (1.0 - smoothstep(gt - 0.010, gt - 0.007, vBzK.y));
      diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(gt, gt - 0.0025, vBzK.y));
      diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(1.585, 1.605, vBzK.y + 0.03 * smoothstep(0.07, -0.03, vBzK.z)));
    } else diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(gt - 0.007, gt - 0.005, vBzK.y) * (1.0 - smoothstep(gt - 0.004, gt - 0.002, vBzK.y)); // szew ściągacza dekoltu
  }
}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (bzR >= 0.0) roughnessFactor = bzR;");
  });
  ud.lajkryU = U; return U;
}

/** Ustawienia bielizny postaci zapisane przez stworzModel (g.userData.bielizna) — nakładane na skórę po twarzy (stworzPostac). */
export interface BieliznaPostaci { lajkry?: string; ciecie: number; termo?: string; termoTyp: number }
/** Po nałożeniu twarzy i jednolitej skóry: lajkry (krótkie) i termo przy szyi na materiale siatki „Skora”. */
export function nalozBieliznePostaci(korzen: THREE.Object3D) {
  const b = korzen.userData.bielizna as BieliznaPostaci | undefined; if (!b || (!b.lajkry && !b.termo)) return;
  korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh || sm.userData.czesc !== "Skora") return;
    const U = bieliznaWSkorze(sm.material as THREE.Material);
    if (b.lajkry) { U.uLajk.value.set(b.lajkry); U.uCut.value = b.ciecie; }
    if (b.termo) { U.uTermo.value.set(b.termo); U.uTermoTyp.value = b.termoTyp; }
  });
}
