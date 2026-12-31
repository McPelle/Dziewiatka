// 2.3.0 UBIÓR: buty na planie średnim i dalekim — podeszwa z grubszą piętą, nosek, język, sznurówki, zapiętek z wyściółką i znak na boku rysowane na piksel. Uproszczona siatka ma tylko gładką
// cholewkę, więc z kamery przy ławce wyglądała jak gumowa skarpeta. Kolory z tej samej pary co z bliska (korki3d.koloryButow). MODEL: linie rysunku — wymiary z siatki modelu (but 0,17–0,27 / 0–0,114 / −0,06–0,26 m).
import * as THREE from "three";
export interface KoloryButaDaleko { gorna: string; akcent: string; podeszwa: string }
const jas = (c: string) => { const q = new THREE.Color(c); return q.r * 0.3 + q.g * 0.59 + q.b * 0.11; };
export function butyDaleko(m: THREE.Material, k: KoloryButaDaleko): void {
  const pop = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey(), U = { uBdG: { value: new THREE.Color(k.gorna) }, uBdA: { value: new THREE.Color(k.akcent) }, uBdP: { value: new THREE.Color(Math.abs(jas(k.podeszwa) - jas(k.gorna)) < 0.04 ? (jas(k.gorna) > 0.25 ? "#24262b" : "#e9ebee") : k.podeszwa) }, uBdS: { value: new THREE.Color(jas(k.gorna) > 0.45 ? (jas(k.akcent) < 0.35 ? k.akcent : "#2b2f36") : "#f1f2f3") } };
  m.onBeforeCompile = (sh, r) => { pop(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${/attribute float _czesc/.test(sh.vertexShader) ? "" : "attribute float _czesc; "}varying vec4 vBd;`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvBd = vec4(abs(position.x) - 0.2165, position.yz, _czesc);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec4 vBd; uniform vec3 uBdG; uniform vec3 uBdA; uniform vec3 uBdP; uniform vec3 uBdS;
float bdK(float d) { float f = fwidth(d) + 1e-5; return smoothstep(-0.5 * f, 0.5 * f, d); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
if (abs(vBd.w - 8.0) < 0.3 || abs(vBd.w - 12.0) < 0.3) { float x = vBd.x, y = vBd.y, z = vBd.z, ax = abs(x);
  vec3 c = uBdG * (0.96 + 0.04 * sin(z * 900.0) * (1.0 - smoothstep(0.2, 0.6, fwidth(z) * 140.0)));
  c = mix(c, uBdG * 0.62 + uBdA * 0.12, bdK(z - 0.188 - 7.0 * x * x)); /* nosek */
  c = mix(c, uBdG * 0.7, bdK(-0.012 - z) * bdK(0.058 - y)); /* usztywniony zapiętek */
  float rab = z < 0.03 ? 0.063 : mix(0.063, 0.098, smoothstep(0.03, 0.07, z)); c = mix(c, uBdA * 0.55 + vec3(0.02), bdK(y - rab) * bdK(0.075 - z)); /* wyściółka i kołnierz */
  float jz = bdK(0.0195 - ax) * bdK(z - 0.064) * bdK(0.146 - z) * bdK(y - 0.043); c = mix(c, uBdG * 0.5, jz); /* język w rozcięciu */
  float sn = abs(fract((z - 0.066) / 0.0148 + ax * 9.0) - 0.5), sf = fwidth(z) / 0.0148; c = mix(c, uBdS, jz * mix(1.0 - smoothstep(0.2, 0.2 + max(sf, 0.02), sn), 0.42, smoothstep(0.4, 0.9, sf))); /* sznurówki */
  vec2 q = vec2((z - 0.072) / 0.021, (y - 0.042) / 0.017); float zn = abs(q.x) + abs(q.y); c = mix(c, uBdA, bdK(ax - 0.022) * bdK(0.12 - abs(zn - 0.8)) * bdK(0.063 - y)); /* znak na boku */
  float pd = 0.023 + 0.012 * smoothstep(0.07, -0.04, z) + 0.006 * smoothstep(0.19, 0.25, z); c = mix(uBdG * 0.4, c, bdK(y - pd - 0.0016)); c = mix(uBdP, c, bdK(y - pd)); c = mix(uBdP * 0.55, c, bdK(y - 0.0065)); /* podeszwa: pianka i guma */
  diffuseColor.rgb = c; }`); };
  m.customProgramCacheKey = () => klucz + "|bd1";
}
