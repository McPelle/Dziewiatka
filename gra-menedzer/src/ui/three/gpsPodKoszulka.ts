// 2.2.0 (G104): moduł GPS pod koszulką jako delikatne wybrzuszenie SAMEJ tkaniny między łopatkami (nie osobna bryła — ta z bliska wyglądała jak guz i zasłaniała nazwisko).
// Wierzchołki pleców odsunięte wzdłuż normalnej, normalna pochylona o gradient tego samego wzgórka, więc światło rysuje miękki kształt, a nadruk i numer leżą na nim bez zmian.
// Wymiary (MODEL): moduł ok. 8 × 4 cm i 1 cm grubości w kieszeni kamizelki na wysokości górnych łopatek; tkanina rozciąga go szerzej i niżej — 14 mm w szczycie (8 mm nie było widać nawet z 1 m).
import * as THREE from "three";
export const GPS_WYBRZUSZENIE = { y: 1.49, wys: 0.014, sx: 0.03, sy: 0.045 } as const;
/** Włącza (albo wyłącza) wybrzuszenie na materiale koszulki TEJ postaci. */
export function gpsPodKoszulka(m: THREE.Material | undefined | null, wlacz: boolean): void {
  if (!m) return; const ud = m.userData as { uGpsB?: { value: number } }; if (ud.uGpsB) { ud.uGpsB.value = wlacz ? 1 : 0; return; } if (!wlacz) return;
  const u = (ud.uGpsB = { value: 1 }), prev = m.onBeforeCompile, klucz = m.customProgramCacheKey, G = GPS_WYBRZUSZENIE, f = (x: number) => x.toFixed(4);
  m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.uGpsB = u;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
uniform float uGpsB; float gpsH(vec3 p, vec3 n) { vec2 q = vec2(p.x / ${f(G.sx)}, (p.y - ${f(G.y)}) / ${f(G.sy)}); return uGpsB * ${f(G.wys)} * exp(-dot(q, q)) * smoothstep(-0.2, -0.6, n.z) * step(p.z, 0.0); }`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
{ float h = gpsH(position, objectNormal); objectNormal = normalize(objectNormal + vec3(2.0 * h * position.x / ${f(G.sx * G.sx)}, 2.0 * h * (position.y - ${f(G.y)}) / ${f(G.sy * G.sy)}, 0.0)); }`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += normal * gpsH(position, normal);"); };
  m.customProgramCacheKey = () => `${klucz.call(m)}|gpsB1`; m.needsUpdate = true;
}
