// Źdźbła trawy 3D w zbliżeniach (pkt 29, sesja 7): przy niskiej, bliskiej kamerze (powtórki, kamera przy linii, zbliżenia
// piłki) na murawie wyrasta prawdziwa trawa — instancje źdźbeł (3 trójkąty: zwężające się ku czubkowi) w kwadracie 10 × 10 m
// wokół punktu, na który patrzy kamera. Siatka przyciągana do kroku (bez „pływania” trawy), położenie i kształt z hasza komórki
// (deterministycznie). Z odległością źdźbła maleją do zera — płynne przejście w teksturę murawy (ten sam kolor i pasy).
// Barwa i wysokość z uniformów murawy (uKol, uWys), pochylenie zgodne z pasem koszenia (pas co 105/uPasy m wzdłuż boiska:
// źdźbła pochylone na przemian) — połysk pasów z bliska bierze się z geometrii, nie tylko z shadera. Wiatr: lekkie kołysanie.
// Wyłączone w trybie lekkim i gdy kamera jest wysoko/daleko (0 wywołań rysowania).
import * as THREE from "three";
import { GLSL_POL_LINII, glslLinii } from "./liniiBoiska";

export interface Zdzbla3D { obiekt: THREE.Mesh; klatka: (czas: number, kam: THREE.Camera, cel: THREE.Vector3) => void }

const BOK = 10, NA_BOK = 220; // 220² ≈ 48 tys. źdźbeł, ~4,5 cm odstępu (z przesunięciem losowym)

export function zbudujZdzbla(murawa: THREE.Material, o: { lekka?: boolean; wymiary?: [number, number] } = {}): Zdzbla3D | null {
  const UM = murawa.userData.murawa as Record<string, THREE.IUniform> | undefined;
  if (o.lekka || !UM) return null;
  if ((UM.uSztuczna?.value ?? 0) > 0.5) return null; // sztuczna: włókna krótkie i równe — tekstura wystarcza
  // źdźbło: 5 wierzchołków (2 u podstawy, 2 w połowie, czubek), y = 0..1 (skalowane wysokością)
  const g = new THREE.InstancedBufferGeometry();
  const P = new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.55, 0, 0.32, 0.55, 0, 0, 1, 0]);
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const n = NA_BOK * NA_BOK, off = new Float32Array(n * 2), los = new Float32Array(n * 2);
  const h = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let j = 0, k = 0; j < NA_BOK; j++) for (let i = 0; i < NA_BOK; i++, k++) {
    off[k * 2] = (i + h(i, j)) / NA_BOK; off[k * 2 + 1] = (j + h(j + 17, i + 3)) / NA_BOK; los[k * 2] = h(i * 3 + 1, j * 7 + 2); los[k * 2 + 1] = h(i + 91, j + 37);
  }
  g.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 2)); g.setAttribute("aLos", new THREE.InstancedBufferAttribute(los, 2));
  g.instanceCount = n;
  const [DLb, SZb] = o.wymiary ?? [105, 68];
  const U = {
    uSrodek: { value: new THREE.Vector2() }, uBok: { value: BOK }, uCzas: { value: 0 }, uKam: { value: new THREE.Vector3() },
    uKol: UM.uKol, uSzron: UM.uSzron ?? { value: 0 }, uSnieg: UM.uSnieg ?? { value: 0 }, uWys: UM.uWys ?? { value: 28 }, uPasy: UM.uPasy, uWzor: UM.uWzor, uZas: { value: new THREE.Vector2(DLb / 2 + 2, SZb / 2 + 2) }, uPol: UM.uPol ?? { value: new THREE.Vector2(DLb / 2, SZb / 2) },
    uSila: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), lights: true, fog: true, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
attribute vec2 aOff; attribute vec2 aLos; uniform vec2 uSrodek; uniform float uBok, uCzas, uWys, uPasy, uWzor, uSila; uniform vec3 uKam; uniform vec2 uZas; uniform vec2 uPol;
varying float vY; varying float vL; varying vec3 vNw; varying float vBiel;
float sdRamka(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
${glslLinii()}
#include <fog_pars_vertex>
void main() {
  vec2 baza = uSrodek + (aOff - 0.5) * uBok;
  float d = distance(vec3(baza.x, 0.0, baza.y), uKam);
  float wid = (1.0 - smoothstep(3.5, 7.0, d)) * uSila * step(abs(baza.x), uZas.x) * step(abs(baza.y), uZas.y);
  float hgt = (0.018 + uWys * 0.0011) * (0.7 + 0.6 * aLos.x) * wid; // 28 mm koszenia → ~4,9 cm źdźbła
  float kat = aLos.y * 6.2832; vec2 kier = vec2(cos(kat), sin(kat));
  // pochylenie wg pasa koszenia (pasy poprzeczne: co 105/uPasy m wzdłuż osi x — źdźbła na przemian w stronę ±x)
  float pas = uWzor > 0.5 && uWzor < 1.5 ? sign(sin(3.14159 * baza.x / (105.0 / max(2.0, uPasy))) + 1e-4) : 0.0;
  vec2 poch = vec2(pas * 0.55, 0.0) + kier * 0.25 + vec2(sin(uCzas * 1.7 + baza.x * 0.6 + baza.y * 0.3), cos(uCzas * 1.3 + baza.y * 0.5)) * 0.08;
  float y = position.y; float sz = 0.006 * (0.8 + 0.4 * aLos.y);
  vec3 p = vec3(baza.x, 0.0, baza.y) + vec3(-kier.y, 0.0, kier.x) * position.x * sz * 2.0;
  p.y += y * hgt; p.xz += poch * hgt * y * y;
  // linie boiska: farba jest na źdźbłach (biała trawa na linii), szerokość linii jak w shaderze murawy
  vBiel = 1.0 - smoothstep(${GLSL_POL_LINII} - 0.01, ${GLSL_POL_LINII} + 0.01, sdLinie(vec2(baza.x, -baza.y)));
  vY = y; vL = aLos.x; vNw = normalize(vec3(poch.x, 1.6, poch.y));
  vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uKol; uniform float uSzron, uSnieg; varying float vY; varying float vL; varying vec3 vNw; varying float vBiel;
#include <common>
#include <fog_pars_fragment>
#include <lights_pars_begin>
void main() {
  // u podstawy ciemniej (cień między źdźbłami), ku czubkowi jaśniej i cieplej; odcień każdego źdźbła trochę inny
  vec3 kol = uKol * (0.78 + 0.5 * vY) * (0.88 + 0.24 * vL) * mix(vec3(1.0), vec3(1.06, 1.02, 0.86), vY * 0.6);
  kol = mix(kol, vec3(0.86, 0.87, 0.85) * (0.75 + 0.25 * vY), vBiel);
  // sesja 7: szron i śnieg na źdźbłach (bez tego z bliska ciemnozielone kropki na białej murawie): szron siwieje ku czubkom,
  // pod pokrywą śniegu — biel (źdźbło wystaje tylko czubkiem)
  kol = mix(kol, vec3(0.62, 0.68, 0.7), clamp(uSzron, 0.0, 1.0) * (0.35 + 0.55 * vY));
  kol = mix(kol, vec3(0.86, 0.88, 0.92), clamp(uSnieg, 0.0, 1.0) * 0.92);
  vec3 swiatlo = ambientLightColor + getAmbientLightIrradiance(ambientLightColor) * 0.0;
  #if NUM_HEMI_LIGHTS > 0
  for (int i = 0; i < NUM_HEMI_LIGHTS; i++) swiatlo += getHemisphereLightIrradiance(hemisphereLights[i], vNw);
  #endif
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) swiatlo += directionalLights[i].color * max(0.25, dot(vNw, directionalLights[i].direction));
  #endif
  gl_FragColor = vec4(kol * swiatlo / 3.14159 * 1.15, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  Object.assign(mat.uniforms, U);
  const m = new THREE.Mesh(g, mat); m.name = "zdzblaStudia"; m.frustumCulled = false; m.renderOrder = 1; m.visible = false;
  const KROK = BOK / NA_BOK;
  return {
    obiekt: m,
    klatka: (czas, kam, cel) => {
      const wys = kam.position.y, d = kam.position.distanceTo(cel);
      const sila = 1 - Math.min(1, Math.max(0, (Math.min(wys / 5, d / 16) - 0.7) / 0.5)); // bliska, niska kamera: 1; od ~6 m wys. / 19 m odl.: 0
      U.uSila.value = sila; m.visible = sila > 0.01; if (!m.visible) return;
      // środek: między kamerą a celem (najbliższe źdźbła przed obiektywem), przyciągnięty do kroku siatki
      const sx = cel.x * 0.6 + kam.position.x * 0.4, sz = cel.z * 0.6 + kam.position.z * 0.4;
      (U.uSrodek.value as THREE.Vector2).set(Math.round(sx / KROK) * KROK, Math.round(sz / KROK) * KROK);
      (U.uKam.value as THREE.Vector3).copy(kam.position); U.uCzas.value = czas;
    },
  };
}
