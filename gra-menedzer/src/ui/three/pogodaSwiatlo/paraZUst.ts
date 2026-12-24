// Para z ust przy chłodzie (pkt 17, sesja 7): obłoczki oddechu zawodników i sędziów. Widoczne przy temperaturze ≤ ~7 °C
// (para wodna z wydechu skrapla się w zimnym powietrzu — im zimniej i wilgotniej, tym gęściej). Jeden obiekt Points
// na całą scenę (1 wywołanie rysowania), pula obłoczków, bez Math.random (faza oddechu z numeru postaci → powtórka identyczna).
// Scena podaje co klatkę głowy postaci: położenie ust w świecie, kierunek patrzenia, wysiłek 0..1 (bieg — częstszy, mocniejszy oddech).
import * as THREE from "three";

export interface GlowaOddechu { p: THREE.Vector3; kier: THREE.Vector3; /** 0 — stoi, 1 — sprint */ wysilek: number }
export interface ParaZUst { obiekt: THREE.Points; klatka: (czas: number, glowy: GlowaOddechu[]) => void; ustawGestosc: (x: number) => void }

const NA_GLOWE = 2, MAKS_GLOW = 30, ZYCIE = 1.0; // 2.1.24 (koordynator, scena 26.12): obłoczek zanika w ~1 s

/** Siła widoczności pary 0..1 z temperatury [°C] i wilgotności 0..1 (0 — para niewidoczna). */
export function silaPary(temp: number, wilg = 0.75): number {
  const t = Math.max(0, Math.min(1, (7 - temp) / 12)); // 7 °C → 0, −5 °C → 1
  return t * (0.6 + 0.4 * Math.max(0, Math.min(1, wilg)));
}

export function zbudujPareZUst(scena: THREE.Scene, o: { temp: number; wilg?: number; wiatr?: [number, number]; lekka?: boolean }): ParaZUst | null {
  const sila = silaPary(o.temp, o.wilg);
  if (sila <= 0.02) return null;
  const n = MAKS_GLOW * NA_GLOWE;
  const poz = new Float32Array(n * 3), wiek = new Float32Array(n).fill(9), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(poz, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("aWiek", new THREE.BufferAttribute(wiek, 1).setUsage(THREE.DynamicDrawUsage));
  const U = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSila: { value: sila }, uZycie: { value: ZYCIE }, uSkala: { value: 600 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, fog: true,
    vertexShader: /* glsl */ `attribute float aWiek; uniform float uZycie, uSkala; varying float vA;
#include <fog_pars_vertex>
void main() { float t = clamp(aWiek / uZycie, 0.0, 1.0); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  // obłoczek rośnie (0,04 → 0,2 m — ok. 1/3 dawnego, uwaga koordynatora 26.12) i blednie; na początku gęsty
  float r = mix(0.04, 0.2, sqrt(t)); vA = aWiek < uZycie ? (1.0 - t) * smoothstep(0.0, 0.08, t) : 0.0;
  gl_PointSize = r * uSkala / max(0.5, -mvPosition.z); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: /* glsl */ `uniform float uSila; varying float vA;
#include <fog_pars_fragment>
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.2, 1.0, d)) * vA * 0.42 * uSila; if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(0.9, 0.93, 0.97), a);
#include <fog_fragment>
}`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 6; pts.name = "paraZUstStudia";
  pts.onBeforeRender = (r, _s, cam) => { const c = cam as THREE.PerspectiveCamera; if (!c.isPerspectiveCamera) return; const v = new THREE.Vector2(); r.getDrawingBufferSize(v); U.uSkala.value = v.y / (2 * Math.tan((c.fov * Math.PI) / 360)); };
  scena.add(pts);
  const pred = new Float32Array(n * 3), wiatr = o.wiatr ?? [0.4, 0.1];
  let ostatni = -1, gest = 1; const faza = (i: number) => ((i * 0.6180339887) % 1);
  const okresy = new Float32Array(MAKS_GLOW).fill(-1);
  return {
    obiekt: pts,
    ustawGestosc: (x) => { gest = x; },
    klatka: (czas, glowy) => {
      const dt = ostatni < 0 ? 0 : Math.min(0.1, Math.max(0, czas - ostatni)); ostatni = czas;
      for (let k = 0; k < n; k++) if (wiek[k] < 9) { wiek[k] += dt; poz[k * 3] += (pred[k * 3] + wiatr[0]) * dt; poz[k * 3 + 1] += (pred[k * 3 + 1] + 0.12) * dt; poz[k * 3 + 2] += (pred[k * 3 + 2] + wiatr[1]) * dt;
        pred[k * 3] *= 1 - dt * 2.2; pred[k * 3 + 1] *= 1 - dt * 2.2; pred[k * 3 + 2] *= 1 - dt * 2.2; }
      const m = Math.min(MAKS_GLOW, Math.round(glowy.length * gest));
      for (let i = 0; i < m; i++) {
        const gl = glowy[i], okres = 2.6 - 1.2 * Math.max(0, Math.min(1, gl.wysilek)); // oddech: stoi ~2,6 s, sprint ~1,4 s
        const cykl = Math.floor(czas / okres + faza(i));
        if (cykl === okresy[i]) continue; okresy[i] = cykl;
        if ((cykl + i) % 2) continue; // rzadziej: widoczny co drugi wydech (2.1.24, koordynator — para była za gęsta)
        const k = i * NA_GLOWE + (cykl & 1); // dwa obłoczki na głowę na zmianę
        wiek[k] = 0; poz.set([gl.p.x, gl.p.y, gl.p.z], k * 3);
        const s = 0.55 + 0.5 * gl.wysilek; pred.set([gl.kier.x * s, gl.kier.y * s - 0.05, gl.kier.z * s], k * 3);
      }
      (g.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (g.getAttribute("aWiek") as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}
