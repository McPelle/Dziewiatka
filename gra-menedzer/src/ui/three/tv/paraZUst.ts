// Para z ust w chłodzie (temperatura z daty gry i godziny meczu — slonce.ts → temperaturaMeczu, nie z zegara telefonu):
// obłoczki wydychane w rytmie oddechu postaci (szybszym po sprincie), unoszą się, rozszerzają i znikają. Jedna chmura punktów
// z własnym shaderem (1 wywołanie rysowania); CPU zapisuje tylko nowo wydychane obłoczki (pierścień), ruch liczy GPU.
import * as THREE from "three";
import { teksturaKrazka } from "./oswietlenieTV";

export interface ParaZUst {
  punkty: THREE.Points;
  /** wydech postaci: położenie ust, kierunek patrzenia (rad), siła 0–1 (zmęczenie) */
  wydech: (x: number, y: number, z: number, ry: number, sila: number, czas: number) => void;
  /** skala: wysokość bufora rysowania [px] / (2·tg(fov/2)) — rozmiar obłoczka w pikselach */
  klatka: (czas: number, skala: number) => void;
}

/** Widoczność pary wg temperatury: od ~7 °C ledwo, przy mrozie wyraźnie (wilgoć: deszcz/mgła wzmacnia). */
export const gestoscPary = (temp: number, wilgoc: number) => Math.max(0, Math.min(1, (7 - temp) / 9)) * (0.75 + wilgoc * 0.35);

export function paraZUst(gestosc: number, maks = 160): ParaZUst {
  const start = new Float32Array(maks * 3), kier = new Float32Array(maks * 3), dane = new Float32Array(maks * 2);
  for (let i = 0; i < maks; i++) { start[i * 3 + 1] = -50; dane[i * 2] = -100; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(start, 3)); geo.setAttribute("aKier", new THREE.BufferAttribute(kier, 3)); geo.setAttribute("aDane", new THREE.BufferAttribute(dane, 2));
  const u = { uCzas: { value: 0 }, uMapa: { value: teksturaKrazka(0.05) }, uGest: { value: gestosc }, uSkala: { value: 600 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...u }, transparent: true, depthWrite: false, fog: true,
    vertexShader: `uniform float uCzas; uniform float uSkala; attribute vec3 aKier; attribute vec2 aDane; varying float vA;
      #include <fog_pars_vertex>
      void main(){ float t = uCzas - aDane.x; float zyje = step(0.0, t) * step(t, 1.6);
        vec3 p = position + aKier * (1.0 - exp(-t * 2.2)) * 0.55 + vec3(0.0, t * 0.12, 0.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        float r = (0.07 + t * 0.32) * (0.7 + aDane.y * 0.5);
        gl_PointSize = zyje * r * uSkala / max(0.1, -mvPosition.z);
        vA = zyje * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.35, 1.6, t)) * (0.35 + aDane.y * 0.4);
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D uMapa; uniform float uGest; varying float vA;
      #include <fog_pars_fragment>
      void main(){ float a = texture2D(uMapa, gl_PointCoord).a * vA * uGest; if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.93, 0.95, 0.97), a);
        #include <fog_fragment>
      }`,
  });
  const punkty = new THREE.Points(geo, mat); punkty.frustumCulled = false; punkty.name = "paraZUst"; punkty.renderOrder = 5;
  let nast = 0, zmiana = false;
  const aP = geo.getAttribute("position") as THREE.BufferAttribute, aK = geo.getAttribute("aKier") as THREE.BufferAttribute, aD = geo.getAttribute("aDane") as THREE.BufferAttribute;
  return {
    punkty,
    wydech: (x, y, z, ry, sila, czas) => {
      const i = nast; nast = (nast + 1) % maks; zmiana = true;
      aP.setXYZ(i, x + Math.sin(ry) * 0.12, y, z + Math.cos(ry) * 0.12);
      aK.setXYZ(i, Math.sin(ry) * (0.6 + sila * 0.5), -0.05, Math.cos(ry) * (0.6 + sila * 0.5));
      aD.setXY(i, czas, Math.min(1, sila));
    },
    klatka: (czas, skala) => {
      u.uCzas.value = czas; u.uSkala.value = skala;
      if (zmiana) { aP.needsUpdate = aK.needsUpdate = aD.needsUpdate = true; zmiana = false; }
    },
  };
}
