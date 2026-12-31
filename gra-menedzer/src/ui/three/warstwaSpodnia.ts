// 2.3.0 UBIÓR (G123): tkanina warstwy pod zdjętą koszulką — matowa, drobno prążkowana dzianina z płaskimi szwami, małym znakiem producenta na lewej piersi i lekkim potem na mostku i między łopatkami.
// WZÓR: opisy koszulek kompresyjnych producentów (płaskie szwy „flatlock”, znak na lewej piersi — dickssportinggoods.com). MODEL: prążek 3 mm, przebieg szwów, zasięg potu.
import * as THREE from "three";
import { teksturaLogo } from "./teksturaLogo";
const zapas = new Map<string, THREE.Material>();
/** Materiał warstwy spodniej (wspólny dla marki, barwa z wierzchołków). */
export function materialWarstwySpodniej(marka: string | undefined, kolor: string, lekka = false): THREE.Material {
  const h = new THREE.Color(kolor), jasna = h.r * 0.3 + h.g * 0.59 + h.b * 0.11 > 0.4, k = `${marka ?? ""}|${jasna}|${lekka}`, z = zapas.get(k); if (z) return z;
  const m = lekka ? new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.45 });
  m.name = "warstwaSpodnia"; m.userData.wspolny = true; const U = { uWsL: { value: teksturaLogo(marka) }, uWsN: { value: marka ? 1 : 0 }, uWsK: { value: new THREE.Color(jasna ? "#23262b" : "#d9dce0") } };
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWs;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWs = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vWs; uniform sampler2D uWsL; uniform float uWsN; uniform vec3 uWsK; float wsH = 0.0;
float wsLinia(float d, float w) { float f = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + f, abs(d)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ float ax = abs(vWs.x), re = smoothstep(0.2, 0.235, ax), a = mix(atan(vWs.x, vWs.z - 0.02) * 0.15, vWs.z, re), pr = a / 0.0032, fw = fwidth(pr), wid = 1.0 - smoothstep(0.12, 0.34, fw); /* prążek znika, zanim zacznie migotać */
  wsH = cos(pr * 6.2832) * 0.00022 * wid; diffuseColor.rgb *= 1.0 + 0.10 * cos(pr * 6.2832) * wid;
  float pacha = ax - 0.188 + 0.055 * smoothstep(1.32, 1.52, vWs.y), bok = vWs.z - 0.02, s = 0.0; /* wszycie rękawa i szew boczny: płaski podwójny ścieg */
  if (vWs.y > 1.28) s = max(wsLinia(abs(pacha) - 0.0028, 0.0007), 0.55 * wsLinia(pacha, 0.0026)); else if (ax > 0.09) s = max(wsLinia(abs(bok) - 0.0028, 0.0007), 0.55 * wsLinia(bok, 0.0026));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62 + 0.035, s * 0.75); wsH += s * 0.0004;
  float n = sin(vWs.x * 61.0 + vWs.y * 37.0) * sin(vWs.y * 53.0 - vWs.x * 23.0), pot = vWs.z > 0.03 ? smoothstep(1.0, 0.35, length(vec2(vWs.x / 0.075, (vWs.y - 1.36) / 0.14)) + 0.16 * n) : smoothstep(1.0, 0.3, length(vec2(vWs.x / 0.085, (vWs.y - 1.33) / 0.2)) + 0.18 * n);
  diffuseColor.rgb *= 1.0 - 0.30 * pot;
  if (uWsN > 0.5 && vWs.z > 0.0) { vec2 q = vec2((vWs.x - 0.0795) / 0.034 + 0.5, (vWs.y - 1.40) / 0.034 + 0.5); if (all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) diffuseColor.rgb = mix(diffuseColor.rgb, uWsK, texture2D(uWsL, q).a * 0.92); } }`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 wx = dFdx(-vViewPosition), wy = dFdy(-vViewPosition), r1 = cross(wy, normal), r2 = cross(normal, wx); float wd = dot(wx, r1) * faceDirection; vec3 gd = sign(wd) * (dFdx(wsH) * r1 + dFdy(wsH) * r2); normal = normalize(abs(wd) * normal - gd); }`)
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor *= 0.35; /* dzianina: prawie bez połysku */"); };
  m.customProgramCacheKey = () => `warstwaSpodnia1${lekka ? "L" : ""}`; zapas.set(k, m); return m;
}
