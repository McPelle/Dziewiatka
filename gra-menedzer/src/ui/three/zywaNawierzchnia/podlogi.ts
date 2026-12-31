// Żywa nawierzchnia — piasek i parkiet: dopisek do istniejących materiałów (nawierzchnia3d.ts), bez nowych siatek i tekstur.
//   piasek:  dołki i wały z mapy śladów w normalnych (z bliska także w siatce), świeże dno wilgotne i ciemniejsze, schnie w ok. minutę
//   parkiet: mokry ślad potu błyszczy (gładki lakier, ostre odbicie lamp), smugi gumy z butów matowe i ciemne
import * as THREE from "three";
import { GLSL_NACISK, uZywa } from "./glslNacisk";
import { PIASEK_ZAKRES } from "./mapaSladow";

type Shader = Parameters<THREE.Material["onBeforeCompile"]>[0];
function dopisz(m: THREE.Material, klucz: string, f: (sh: Shader) => void): void {
  if (m.userData.zywaNaw) return; m.userData.zywaNaw = true; const p = m.onBeforeCompile, k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (sh, r) { p?.call(this, sh, r); Object.assign(sh.uniforms, uZywa); f(sh); }; m.customProgramCacheKey = () => `${k()}|${klucz}`; m.needsUpdate = true;
}
const VERT = "#include <common>\nvarying vec2 vNaw; varying vec3 vNaT; varying vec3 vNaB;", VERT2 = "vNaw = (modelMatrix * vec4(position, 1.0)).xz; vNaT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vNaB = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);";
const WSP = "varying vec2 vNaw; varying vec3 vNaT; varying vec3 vNaB;\nfloat nwH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat nwS(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nwH(i), nwH(i + vec2(1.0, 0.0)), f.x), mix(nwH(i + vec2(0.0, 1.0)), nwH(i + vec2(1.0, 1.0)), f.x), f.y); }";

/** Piasek boiska: `gesta` — siatka na tyle drobna, że dołki przesuwają też wierzchołki. */
export function ozywPiasek(siatka: THREE.Mesh, teksel: number, gesta: boolean): void {
  const m = siatka.material as THREE.MeshPhysicalMaterial, Z = PIASEK_ZAKRES.toFixed(3), tx = teksel.toFixed(5); if (Array.isArray(m) || !m) return;
  dopisz(m, `piasek-zywy-2${gesta ? "g" : ""}`, (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT + "\n" + GLSL_NACISK).replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERT2}\n${gesta ? `if (uNacP.z > 0.5 && all(lessThan(abs(vNaw), uNacZ))) transformed.z += (naciskMapa(vNaw).r * 255.0 - 128.0) / 127.0 * ${Z} * 0.8;` : ""}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + WSP + GLSL_NACISK + `float pH(vec2 p) { return (naciskMapa(p).r * 255.0 - 128.0) / 127.0 * ${Z}; }\nfloat pWil = 0.0; vec2 pGr = vec2(0.0);`)
      .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
if (uNacP.z > 0.5 && all(lessThan(abs(vNaw), uNacZ))) { vec4 q = naciskMapa(vNaw); float w = naciskWiek(q.a), sl = max(length(dFdx(vNaw)), length(dFdy(vNaw))), kr = max(${tx}, sl), h = (q.r * 255.0 - 128.0) / 127.0 * ${Z}; pWil = q.g * exp(-w / 40.0) * (1.0 - smoothstep(60.0, 85.0, w)); pWil = smoothstep(0.12, 0.75, pWil + (nwS(vNaw * 34.0) - 0.5) * 0.4 * pWil);
  pGr = vec2(pH(vNaw + vec2(kr, 0.0)) - pH(vNaw - vec2(kr, 0.0)), pH(vNaw + vec2(0.0, kr)) - pH(vNaw - vec2(0.0, kr))) / (2.0 * kr); pGr += (vec2(nwS(vNaw * 55.0), nwS(vNaw * 55.0 + 31.0)) - 0.5) * 0.5 * smoothstep(0.02, 0.3, q.b) * (1.0 - smoothstep(0.01, 0.05, sl)); // zryty piasek: drobne grudki
  // ziarno piasku: z bliska pojedyncze ziarna (jasne kwarcowe, ciemne), dalej drobne plamki
  float bz = 1.0 - smoothstep(0.0012, 0.005, sl), bs = 1.0 - smoothstep(0.006, 0.03, sl), zi = nwH(floor(vNaw * 620.0)), zg = nwS(vNaw * 190.0); diffuseColor.rgb *= 1.0 + bz * ((zi - 0.5) * 0.5 - 0.3 * step(0.95, zi)) + bs * (zg - 0.5) * 0.26 + (nwS(vNaw * 23.0) - 0.5) * 0.1; pGr += (vec2(nwS(vNaw * 260.0), nwS(vNaw * 260.0 + 17.0)) - 0.5) * 0.9 * bz;
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.6, 0.53), pWil) * clamp(1.0 + h * (h < 0.0 ? 5.5 : 2.5), 0.66, 1.08); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.78, pWil);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal - (vNaT * pGr.x + vNaB * pGr.y) * 1.25);");
  });
}

/** Parkiet i podłoga PU hali. */
export function ozywParkiet(siatka: THREE.Mesh): void {
  const m = siatka.material as THREE.MeshPhysicalMaterial; if (Array.isArray(m) || !m) return;
  dopisz(m, "parkiet-zywy-2", (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", VERT).replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERT2}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + WSP + GLSL_NACISK + "float pMok = 0.0, pGum = 0.0;")
      .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
if (uNacP.z > 0.5 && all(lessThan(abs(vNaw), uNacZ))) { vec4 q = naciskMapa(vNaw); float w = naciskWiek(q.a); pMok = q.r * exp(-w / 28.0) * (1.0 - smoothstep(60.0, 85.0, w)); pMok = smoothstep(0.14, 0.6, pMok + (nwS(vNaw * 17.0) + 0.6 * nwS(vNaw * 58.0) - 0.8) * 0.75 * smoothstep(0.0, 0.12, pMok)); // mokro zbiera się w plamki i smugi
  pGum = q.g * smoothstep(0.25, 0.7, nwS(vNaw * 90.0) * 0.6 + q.g * 0.8); diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, 0.95, pMok), vec3(0.028), pGum * 0.6); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, 0.07, pMok), 0.6, pGum * 0.7);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = mix(material.clearcoat, 1.0, pMok); material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.045, pMok);\n#endif");
  });
}

/** Odbicie w lakierze (odbicieParkietu.ts): w mokrym miejscu ostrzejsze i mocniejsze. */
export function ozywOdbicie(siatka: THREE.Mesh): void {
  const m = siatka.material as THREE.ShaderMaterial; if (!m?.isShaderMaterial || m.userData.zywaNaw) return; m.userData.zywaNaw = true; Object.assign(m.uniforms, uZywa);
  m.fragmentShader = m.fragmentShader.replace("void main() {", GLSL_NACISK + "\nfloat oH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat oS(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oH(i), oH(i + vec2(1.0, 0.0)), f.x), mix(oH(i + vec2(0.0, 1.0)), oH(i + vec2(1.0, 1.0)), f.x), f.y); }\nfloat oMok(vec2 p) { if (uNacP.z < 0.5 || any(greaterThan(abs(p), uNacZ))) return 0.0; vec4 q = naciskMapa(p); float w = naciskWiek(q.a); float m = q.r * exp(-w / 28.0) * (1.0 - smoothstep(60.0, 85.0, w)); return smoothstep(0.14, 0.6, m + (oS(p * 17.0) + 0.6 * oS(p * 58.0) - 0.8) * 0.75 * smoothstep(0.0, 0.12, m)); }\nvoid main() { float mok = oMok(vSwiat.xz);")
    .replace("* rozmycie)", "* rozmycie * (1.0 - 0.75 * mok))").replace("(1.0 - 0.8 * zu), 0.0, 0.3)", "(1.0 - 0.8 * zu * (1.0 - mok)) * (1.0 + 0.22 * mok), 0.0, 0.32)"); m.needsUpdate = true;
}
