// P6 (punkty 11 i 12): osobiste akcesoria zawodnika NA MODELU 3D — dotąd widoczne tylko w karcie sprzętu (2D):
//  • OPASKA na nadgarstek (frotka / taśma / silikon) — DWUKOLOROWA: kolor z generatora + kontrastowy pasek środkowy,
//    grubość 3–5 mm (przesunięcie wierzchołków), prążki frotki, połysk silikonu;
//  • TAŚMA KINEZJOLOGICZNA (udo, kolano, bark; łydka — pod getrem, jak w rzeczywistości niewidoczna): paski 5 cm z zaokrąglonymi
//    końcami, faktura bawełny z „falą” kleju, lekki połysk;
//  • GETRY NACIĘTE na łydkach (nawyk: „rozcina getry, żeby nie uciskały”) — dwie pionowe szczeliny z tyłu łydki, w szczelinie
//    skóra, brzeg z ciemną krawędzią.
// Dane: engine/generatorKorkow/akcesoria.ts → akcesoriaZawodnika (z DNA, bez pogody) — to samo źródło co karta sprzętu 2D.
// Rysunek proceduralny w shaderach (zero tekstur i nowych siatek — limit iOS), w pozie spoczynkowej (jak bielizna3d), jeden
// program na rodzaj materiału. KAŻDE wstrzyknięcie GLSL ze strażnikiem: userData (raz na materiał) + #ifndef dla pomocników.
import * as THREE from "three";
import { GLSL_POMOCNIKI_BIELIZNY } from "./bielizna3d";
import { dodatekTSL } from "./renderer/zgodnosc"; // P16
import type { Akcesoria } from "../../engine/generatorKorkow/akcesoria";

/** Akcesoria 3D postaci (podzbiór Akcesoria z generatora) — zapisywane w korzen.userData.akcesoria3d. */
export interface Akcesoria3D { /** 2.1.14: `marka` — marka butów z umowy osobistej (logo na frotce); taśma bez marki */ opaska?: { kolor: string; kolor2: string; reka: "lewa" | "prawa" | "obie"; rodzaj: "frotka" | "tasma" | "silikon"; marka?: string | null } | null; kinezjo?: { miejsce: "lydka" | "udo" | "bark" | "kolano"; kolor: string } | null; getryNaciete?: boolean; /** P21: palce oklejone taśmą (dwa pasy przez paliczki, dłoń bez rękawic) */ palce?: boolean }

/** Kontrastowy drugi kolor opaski (pasek środkowy). */
export function drugiKolorOpaski(kolor: string): string {
  const c = new THREE.Color(kolor), j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return j > 0.55 ? "#1b2a4a" : j < 0.12 ? "#e8e8e8" : "#f4f4f4";
}
/** Z akcesoriów generatora (engine) — wersja do modelu 3D. */
export function akcesoria3D(a: Pick<Akcesoria, "opaskaNadgarstek" | "tasmaKinezjo" | "getryNaciete"> & { tasmaPalce?: boolean } | null | undefined): Akcesoria3D | null {
  if (!a || (!a.opaskaNadgarstek && !a.tasmaKinezjo && !a.getryNaciete && !a.tasmaPalce)) return null;
  return {
    opaska: a.opaskaNadgarstek ? { ...a.opaskaNadgarstek, kolor2: a.opaskaNadgarstek.kolor === KOLOR_TEJPU ? KOLOR_TEJPU : drugiKolorOpaski(a.opaskaNadgarstek.kolor) } : null, // P21: tejp jednolity
    kinezjo: a.tasmaKinezjo ?? null, getryNaciete: !!a.getryNaciete, palce: !!a.tasmaPalce,
  };
}

type U<T> = { value: T };
/** P21: kolor białej taśmy (tejpy na nadgarstkach z kreatora — generatorKorkow/akcesoria) */
const KOLOR_TEJPU = "#f1efe8";
const KOD_MIEJSCA: Record<string, number> = { udo: 1, kolano: 2, bark: 3, lydka: 4 }; // P21: łydka rysowana (tył łydki — widać nad getrem / przy opuszczonym getrze)

/** Łańcuch onBeforeCompile ze strażnikiem: hak tylko raz na materiał (userData[klucz]). */
function hak(m: THREE.Material, klucz: string, f: (sh: THREE.WebGLProgramParametersWithUniforms) => void): boolean {
  if (m.userData[klucz]) return false; m.userData[klucz] = true;
  dodatekTSL(m); // P16: w WebGPU bez akcesoriów na skórze/stroju
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { prev(sh, r); f(sh); };
  m.customProgramCacheKey = () => `${prevKey()}|${klucz}`;
  m.needsUpdate = true; return true;
}
const { GLSL_RAMIE } = GLSL_POMOCNIKI_BIELIZNY;

/** SKÓRA / TERMO (siatki „Skora”, „Przedramie”): opaska na nadgarstku i taśma kinezjologiczna. */
export function akcesoriaNaSkorze(m: THREE.Material, a: Akcesoria3D) {
  type UA = { uOpK: U<THREE.Color>; uOpK2: U<THREE.Color>; uOpR: U<number>; uOpT: U<number>; uKiK: U<THREE.Color>; uKiM: U<number>; uTpP: U<number> };
  let u = m.userData.akcesoriaU as UA | undefined;
  if (!u) {
    u = { uOpK: { value: new THREE.Color() }, uOpK2: { value: new THREE.Color() }, uOpR: { value: 0 }, uOpT: { value: 0 }, uKiK: { value: new THREE.Color() }, uKiM: { value: 0 }, uTpP: { value: 0 } };
    m.userData.akcesoriaU = u; const uu = u;
    hak(m, "akcesoria3d3", (sh) => {
      Object.assign(sh.uniforms, uu);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vAkP; uniform float uOpR; uniform float uOpT;\n${GLSL_RAMIE}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
vAkP = position;
if (uOpR > 0.5 && abs(position.x) > 0.2) { // opaska: 3–5 mm nad skórą/termo (frotka grubsza), tylko na wybranym nadgarstku
  float sOp = position.x > 0.0 ? 1.0 : 2.0; float rr, aa; float tt = bzRamie(position, rr, aa);
  if ((uOpR > 2.5 || abs(uOpR - sOp) < 0.5) && tt > 0.142 && tt < 0.19 && rr < 0.07) transformed += normal * (uOpT > 0.5 ? 0.0022 : 0.0045) * smoothstep(0.142, 0.146, tt) * (1.0 - smoothstep(0.186, 0.19, tt));
}`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAkP; uniform vec3 uOpK; uniform vec3 uOpK2; uniform float uOpR; uniform float uOpT; uniform vec3 uKiK; uniform float uKiM; uniform float uTpP;\n${GLSL_RAMIE}`)
        .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
if (uOpR > 0.5 && abs(vAkP.x) > 0.2) {
  float sOp = vAkP.x > 0.0 ? 1.0 : 2.0; float rr, aa; float tt = bzRamie(vAkP, rr, aa);
  if ((uOpR > 2.5 || abs(uOpR - sOp) < 0.5) && tt > 0.144 && tt < 0.188 && rr < 0.07) {
    float v = (tt - 0.144) / 0.044; // 0..1 wzdłuż opaski
    vec3 c = mix(uOpK, uOpK2, step(0.36, v) * (1.0 - step(0.64, v))); // dwa kolory: pasek środkowy kontrastowy
    if (uOpT < 0.5) c *= 0.9 + 0.1 * (0.5 + 0.5 * sin(aa * rr * 2600.0)); // frotka: prążki
    c *= mix(0.72, 1.0, smoothstep(0.0, 0.08, v) * (1.0 - smoothstep(0.92, 1.0, v))); // zaokrąglone brzegi
    diffuseColor.rgb = c;
  }
}
if (uTpP > 0.5 && abs(vAkP.x) > 0.2) { // P21: tejpy na palcach — dwa białe pasy przez paliczki (siatka „Dlonie”)
  float rr, aa; float tt = bzRamie(vAkP, rr, aa);
  float pp = max(step(0.335, tt) * (1.0 - step(0.352, tt)), step(0.368, tt) * (1.0 - step(0.385, tt)));
  if (pp > 0.0) diffuseColor.rgb = vec3(0.88, 0.87, 0.83) * (0.94 + 0.06 * sin(aa * 40.0));
}
if (uKiM > 0.5) {
  // 2.2.0: oś PRAWDZIWEJ nogi modelu 4K (biodro → kolano → kostka): paski stałej szerokości, liczone w metrach po obwodzie, z zaokrąglonymi końcami
  vec3 p = vAkP; float pas = 0.0, kiB = 1.0;
  if ((uKiM < 2.5 || uKiM > 3.5) && p.y > 0.28 && p.y < 0.8 && abs(p.x) > 0.02 && abs(p.x) < 0.32) {
    float gk = clamp((p.y - 0.558) / 0.465, 0.0, 1.0), dk = clamp((0.558 - p.y) / 0.48, 0.0, 1.0);
    vec2 os = p.y > 0.558 ? mix(vec2(0.158, 0.033), vec2(0.118, -0.004), gk) : mix(vec2(0.158, 0.033), vec2(0.212, 0.020), dk), d = vec2(abs(p.x), p.z) - os;
    float r = length(d), sp = atan(d.x, d.y) * r, st = (3.14159 - abs(atan(d.x, d.y))) * r, od = 1.0; // sp: od przodu, st: od tyłu
    if (uKiM < 2.5) { // udo: „Y” schodzące po obu stronach rzepki; kolano: sam owal z poprzeczką pod rzepką
      float gora = uKiM < 1.5 ? 0.62 : 0.612, t = clamp((gora - p.y) / 0.122, 0.0, 1.0), lz = 0.041 * sqrt(max(0.0, 1.0 - (2.0 * t - 1.0) * (2.0 * t - 1.0)));
      if (p.y < gora && p.y > gora - 0.118) od = abs(abs(sp) - lz) - 0.0095;
      if (uKiM < 1.5) od = min(od, max(abs(sp) - 0.0235, gora - 0.012 - p.y));
      else od = min(od, max(abs(p.y - 0.488) - 0.0105, abs(sp) - 0.052));
    } else od = max(abs(st - 0.024) - 0.012, abs(p.y - 0.45) - 0.15); // łydka: dwa pionowe pasy z tyłu
    float f = fwidth(od) * 0.8 + 1e-5; pas = 1.0 - smoothstep(-f, f, od); kiB = 0.72 + 0.28 * smoothstep(0.0, 0.0016, -od); // cień na brzegu taśmy
  } else if (uKiM > 2.5 && uKiM < 3.5 && abs(p.x) > 0.2) { // bark: pasek na zewnętrznej stronie ramienia pod rękawem
    float rr, aa; float tt = bzRamie(p, rr, aa);
    pas = step(-0.2, tt) * (1.0 - step(-0.1, tt)) * (1.0 - smoothstep(0.55, 0.7, abs(atan(sin(aa - 1.4), cos(aa - 1.4)))));
  }
  if (pas > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, uKiK * kiB * (0.96 + 0.04 * sin(p.y * 1500.0)), pas); // bawełna z falą kleju
}`);
    });
  }
  // 2.1.14: opaskę na nadgarstku rysuje WYŁĄCZNIE pierścień (wyglad3d2110.pierscienNadgarstka — rysunek opasek na ochraniaczach,
  // logo marki butów); farba na skórze wyłączona, żeby pas nie dublował się i nie przebijał przez pierścień
  u.uOpR.value = 0;
  u.uTpP.value = 0; // 2.1.10: tejp palców to geometria (wyglad3d2110.tejpPalcow — dwa palce razem; dawniej dwa pasy przez całą dłoń)
  if (a.kinezjo) { u.uKiK.value.set(a.kinezjo.kolor); u.uKiM.value = KOD_MIEJSCA[a.kinezjo.miejsce] ?? 0; }
}

/** GETRY (siatka „Getry”): otwory wycięte z tyłu na łydce, żeby dzianina nie uciskała (Walker, Saka, Bellingham — goal.com, fourfourtwo.com, soccernews.com: jeden–dwa duże albo kilka
 *  mniejszych; przepisy nie zakazują). Położenie z kierunku powierzchni (0 — środek tyłu łydki), więc zawsze na mięśniu, nie z boku. Układ z ziarna osoby; rozmiary — MODEL. */
export function nacieciaGetrow(m: THREE.Material) {
  hak(m, "getryNaciete2", (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vNgP; varying vec3 vNgN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvNgP = position; vNgN = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vNgP; varying vec3 vNgN;
float otworG(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; float a = atan(q.y, q.x); return (length(q) - 1.0 - 0.05 * sin(a * 3.0 + c.y * 900.0) - 0.012 * sin(a * 11.0 + c.x * 700.0)) * min(r.x, r.y); }`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
if (vNgP.y > 0.27 && vNgP.y < 0.46 && vNgN.z < -0.2) {
  float bk = sign(vNgP.x), z1 = fract(uZiarnoK * 5.13), z2 = fract(uZiarnoK * 9.71 + bk * 0.23); vec2 p = vec2(atan(vNgN.x * bk, -vNgN.z) * 0.052 - 0.006 * (z2 - 0.5), vNgP.y); float d;
  if (z1 < 0.4) d = min(otworG(p, vec2(0.002, 0.392), vec2(0.014, 0.019)), otworG(p, vec2(-0.002, 0.335), vec2(0.013, 0.018)));
  else if (z1 < 0.65) d = otworG(p, vec2(0.0, 0.37), vec2(0.018, 0.029));
  else { d = min(otworG(p, vec2(-0.012, 0.402), vec2(0.0075, 0.009)), otworG(p, vec2(0.012, 0.394), vec2(0.0075, 0.009))); d = min(d, min(otworG(p, vec2(-0.001, 0.37), vec2(0.008, 0.0095)), otworG(p, vec2(-0.014, 0.345), vec2(0.007, 0.0085)))); d = min(d, otworG(p, vec2(0.013, 0.34), vec2(0.007, 0.0085))); }
  float e = max(fwidth(d), 0.0003); diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.0022 + e, d)); /* zawinięty brzeg dzianiny */
  float sk = 1.0 - smoothstep(-e, 0.0, d); diffuseColor.rgb = mix(diffuseColor.rgb, uSk * mix(0.62, 0.97, smoothstep(0.0, 0.004, -d)), sk); /* skóra, przy brzegu w cieniu */
}`);
  });
}

/** Po twarzy i bieliźnie (stworzPostac): opaska i taśma na materiałach skóry („Skora”, „Przedramie” w skórze albo termo). */
export function nalozAkcesoriaPostaci(korzen: THREE.Object3D) {
  const a = korzen.userData.akcesoria3d as Akcesoria3D | undefined; if (!a || (!a.opaska && !a.kinezjo && !a.palce)) return;
  const zrobione = new Set<THREE.Material>();
  korzen.traverse((o) => {
    const sm = o as THREE.Mesh; if (!sm.isMesh) return;
    const cz = sm.userData.czesc, m = sm.material as THREE.Material;
    if (!m || Array.isArray(m) || zrobione.has(m) || m.userData.bzKosz) return; // długi rękaw koszulki — opaska pod rękawem niewidoczna
    if (cz === "Skora" || cz === "Lajkry" || (cz === "Przedramie" && a.opaska) || (cz === "Dlonie" && a.palce && m.userData.skoraPostaci)) { zrobione.add(m); akcesoriaNaSkorze(m, a); }
  });
}
