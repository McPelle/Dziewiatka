// Żywa nawierzchnia — wspólne uniformy i odczyt mapy śladów w shaderach (murawa4k, zdzbla4k, piasek, parkiet). Bez żywej nawierzchni
// (menu, podglądy, pusta scena) uNacP.z = 0 i wszystkie wzory dają zero.
import * as THREE from "three";

const pusta = new THREE.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1); pusta.needsUpdate = true;
export const PUSTA_MAPA_NACISKU = pusta;
export const uZywa = {
  /** mapa śladów (mapaSladow.ts) */ uNac: { value: pusta as THREE.Texture },
  /** x: zegar mapy [s], y: 1/τ powrotu trawy, z: 1 — włączona, w: jednostka czasu w kanale A [s] */ uNacP: { value: new THREE.Vector4(0, 0.4, 0, 0.15) },
  /** półzasięg mapy [m] */ uNacZ: { value: new THREE.Vector2(56.5, 37) },
  /** piłka przy murawie: x, spód (wysokość), z, promień w obrazie */ uPilkaN: { value: new THREE.Vector4(0, 50, 0, 0.11) },
  /** wiatr przy murawie (kierunek × siła 0–1) */ uWiatrN: { value: new THREE.Vector2(0.35, 0.2) },
};
/** nacisk(p) — p: świat (x, z). xy: ugięcie (kierunek × siła teraz), z: ślad trwały 0–1, w: siła ugięcia 0–1. */
export const GLSL_NACISK = /* glsl */ `
uniform sampler2D uNac; uniform vec4 uNacP; uniform vec2 uNacZ;
vec4 naciskMapa(vec2 p) { return texture2D(uNac, p / uNacZ * 0.5 + 0.5); }
float naciskWiek(float a) { float ob = 256.0 * uNacP.w; return mod(uNacP.x - a * 255.0 * uNacP.w + ob, ob); }
vec4 nacisk(vec2 p) { if (uNacP.z < 0.5) return vec4(0.0); vec4 q = naciskMapa(p); float w = naciskWiek(q.a); vec2 k = (q.rg * 255.0 - 128.0) / 127.0; k *= (0.5 * exp(-w / 0.45) + 0.5 * exp(-w * uNacP.y)) * clamp((16.0 - w) * 0.2, 0.0, 1.0); return vec4(k, q.b, min(1.0, length(k))); }
`;
