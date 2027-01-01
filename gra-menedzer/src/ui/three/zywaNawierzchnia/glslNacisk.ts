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
/** Piasek: pH(p) — wysokość [m] z mapy; pNachylenie(p) — nachylenie z wygładzenia sześciennego (B-sklejka) w 8 odczytach. Zwykły odczyt liniowy załamuje światło na siatce pikseli mapy (2,4–3,2 cm) i ślad wygląda na kwadratowy. */
export const GLSL_PIASEK = (zakres: string) => /* glsl */ `
float pH(vec2 p) { return (naciskMapa(p).r * 255.0 - 128.0) / 127.0 * ${zakres}; }
vec2 pNachylenie(vec2 p) { vec2 R = vec2(textureSize(uNac, 0)), t = (p / uNacZ * 0.5 + 0.5) * R - 0.5, i = floor(t), f = t - i, o = 1.0 - f, f2 = f * f;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f2 * f) / 6.0, g0 = o * o * o / 6.0 + w1, g1 = 1.0 - g0, a = (i - 0.5 + w1 / g0) / R, b = (i + 1.5 + f2 * f / 6.0 / g1) / R; // wartości
  vec2 d1 = 1.5 * f2 - 2.0 * f, e1 = 0.5 * o * o - d1, c = (i - 0.5 - d1 / e1) / R, e = (i + 1.5 + 0.5 * f2 / e1) / R; // pochodne
  #define P_(x, y) texture2D(uNac, vec2(x, y)).r
  vec2 n = e1 * vec2(g0.y * (P_(e.x, a.y) - P_(c.x, a.y)) + g1.y * (P_(e.x, b.y) - P_(c.x, b.y)), g0.x * (P_(a.x, e.y) - P_(a.x, c.y)) + g1.x * (P_(b.x, e.y) - P_(b.x, c.y)));
  return n * (255.0 / 127.0 * ${zakres}) * R / (2.0 * uNacZ); }
// Ślad bosej stopy z położenia w stopie (mapaSladow.STOPA_KOD): odległość od brzegu odcisku [m], ujemna w środku — pięta, zewnętrzny brzeg śródstopia, przodostopie i pięć palców.
float pK(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 e = b - a; float s = clamp(dot(p - a, e) / max(dot(e, e), 1e-6), 0.0, 1.0); return length(p - a - e * s) - mix(r0, r1, s); }
float pMin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
vec2 pStopa(vec2 p) { float d = pMin(pK(p, vec2(0.034, 0.0), vec2(0.048, -0.001), 0.031, 0.031), pK(p, vec2(0.070, -0.013), vec2(0.150, -0.021), 0.020, 0.021), 0.026); d = pMin(d, pK(p, vec2(0.187, 0.022), vec2(0.172, -0.028), 0.029, 0.023), 0.022);
  float t = min(min(pK(p, vec2(0.236, 0.031), vec2(0.248, 0.029), 0.0145, 0.0135), pK(p, vec2(0.236, 0.007), vec2(0.249, 0.007), 0.0095, 0.0098)), min(pK(p, vec2(0.229, -0.009), vec2(0.242, -0.009), 0.0088, 0.0092), min(pK(p, vec2(0.219, -0.023), vec2(0.231, -0.023), 0.0084, 0.0088), pK(p, vec2(0.206, -0.036), vec2(0.217, -0.036), 0.0082, 0.0084)))); return vec2(pMin(d, t, 0.006), smoothstep(0.066, 0.095, p.x) * smoothstep(0.155, 0.130, p.x)); }
// Położenie w stopie z czterech sąsiednich pikseli mapy i jego zmiana na metr boiska (J: wzdłuż i w poprzek stopy po x, po z). false — inny ślad albo granica dwóch śladów.
bool pWStopie(vec2 p, float krok, out vec2 k, out mat2 J) { ivec2 R = textureSize(uNac, 0); vec2 t = (p / uNacZ * 0.5 + 0.5) * vec2(R) - 0.5, f = fract(t), S = vec2(0.42 * 255.0 / 254.0, 0.19 * 255.0 / 253.0); ivec2 i = ivec2(floor(t)); if (any(lessThan(i, ivec2(0))) || any(greaterThan(i, R - 2))) return false;
  vec2 a = texelFetch(uNac, i, 0).gb, b = texelFetch(uNac, i + ivec2(1, 0), 0).gb, c = texelFetch(uNac, i + ivec2(0, 1), 0).gb, d = texelFetch(uNac, i + ivec2(1, 1), 0).gb; if (min(min(a.x, b.x), min(c.x, d.x)) < 0.002) return false;
  vec2 s = max(max(abs(b - a), abs(d - c)), max(abs(c - a), abs(d - b))) * S, q = abs(a + d - b - c); if (max(s.x, s.y) > krok || q.x > 0.014 || q.y > 0.03) return false;
  k = (mix(mix(a, b, f.x), mix(c, d, f.x), f.y) * 255.0 - 1.0) / vec2(254.0, 253.0) * vec2(0.42, 0.19) + vec2(-0.07, -0.095); vec2 m = vec2(R) / (2.0 * uNacZ); J = mat2(mix(b - a, d - c, f.y) * S * m.x, mix(c - a, d - b, f.x) * S * m.y); return true; }
`;
