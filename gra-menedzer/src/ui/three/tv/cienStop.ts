// Cień kontaktowy pod butami i ciałem przy murawie (grafika 4K): okluzja liczona wprost w shaderze murawy i źdźbeł 3D, bo płaskie plamy cienia
// (jakoscObrazu) leżą na gruncie i giną pod trawą — bez tego zawodnik w zbliżeniu „unosi się”. Odcinki pięta–nosek najbliższych stóp, słabną z wysokością.
import * as THREE from "three";

const N = 12;
export const uStopy = { /** odcień trawy w świetle sceny (noc: ciemniejsza, oliwkowa); linie i śnieg bez zmian */ uOdcienMur: { value: new THREE.Color(1, 1, 1) }, uStopyA: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uStopyB: { value: Array.from({ length: N }, () => new THREE.Vector2()) }, uStopyN: { value: 0 } };
/** cienStop(p) — p: położenie na murawie w układzie świata (x, z); 1 — bez cienia */
export const GLSL_CIEN_STOP = /* glsl */ `uniform vec3 uOdcienMur;
uniform vec4 uStopyA[${N}]; uniform vec2 uStopyB[${N}]; uniform int uStopyN;
float cienStop(vec2 p) { float w = 1.0; for (int i = 0; i < ${N}; i++) { if (i >= uStopyN) break; vec4 a = uStopyA[i]; vec2 b = uStopyB[i], pa = p - a.xy, ba = a.zw - a.xy; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0), d = length(pa - ba * t), r = 0.045 + b.x * 0.55; w *= 1.0 - (0.62 * exp(-d * d / (r * r)) + 0.3 * exp(-d * d / (r * r * 9.0))) * b.y; } return w; }`;

/** stopyZdzblo(p) — jedna pętla dla źdźbeł 3D: xy — odgięcie od buta i piłki (kierunek × siła), z — siła, w — cień kontaktowy (jak cienStop). Wymaga uPilkaN (zywaNawierzchnia/glslNacisk). */
export const GLSL_STOPY_ZDZBLO = /* glsl */ `uniform vec4 uPilkaN;
vec4 stopyZdzblo(vec2 p) { vec4 w = vec4(0.0, 0.0, 0.0, 1.0); for (int i = 0; i < ${N}; i++) { if (i >= uStopyN) break; vec4 a = uStopyA[i]; vec2 b = uStopyB[i], pa = p - a.xy, ba = a.zw - a.xy; float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0); vec2 q = pa - ba * t; float d = length(q), r = 0.045 + b.x * 0.55; w.w *= 1.0 - (0.62 * exp(-d * d / (r * r)) + 0.3 * exp(-d * d / (r * r * 9.0))) * b.y;
    float s = (1.0 - smoothstep(0.04, 0.1, d)) * (1.0 - smoothstep(0.006, 0.05, b.x)); w.xyz += vec3(q / max(d, 1e-4) * s, s); }
  vec2 q = p - uPilkaN.xz; float R = uPilkaN.w, d = length(q); if (d < R && uPilkaN.y < 0.05) { float s = 1.0 - smoothstep(0.0, 0.034, uPilkaN.y + R - sqrt(max(0.0, R * R - d * d))); w.xyz += vec3(q / max(d, 1e-4) * s, s); w.w *= 1.0 - 0.45 * s; } return w; }`;

export interface Stopa { ax: number; az: number; bx: number; bz: number; /** wysokość podeszwy nad murawą [m] */ h: number; /** odległość od kamery */ d: number }
/** Najbliższe stopy w tej klatce (pusta lista — plan daleki: zostają plamy instancjonowane). */
export function ustawStopy(s: Stopa[]): void {
  s.sort((a, b) => a.d - b.d); const n = Math.min(N, s.length); uStopy.uStopyN.value = n;
  for (let i = 0; i < n; i++) { const x = s[i]; uStopy.uStopyA.value[i].set(x.ax, x.az, x.bx, x.bz); uStopy.uStopyB.value[i].set(x.h, 1 / (1 + x.h * x.h * 70)); }
}
