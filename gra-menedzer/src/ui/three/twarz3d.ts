// Portrety 3D renderowane w przeglądarce: jedna głowa z Blendera (MakeHuman/MPFB, CC0) z ~70 morfami (kształt twarzy,
// wiek, pochodzenie, mimika), skóra barwiona w shaderze (karnacja, rumieniec, zmarszczki, piegi, pieprzyki, blizny),
// włosy/zarost/brwi malowane proceduralnie na podstawie położenia spoczynkowego (fryzury, zakola, łysina, siwienie).
// Jeden współdzielony WebGLRenderer (offscreen, 256 px) tylko na portrety; kolejka renderów (kilka na klatkę),
// pamięć podręczna w RAM + IndexedDB (z limitem). Bez WebGL — portret3d() zwraca null i UI zostaje przy puli portretów.
import { lukLinii, obnizenieLinii } from "./wlosy/liniaKobiet";
import { meczTrzymaKarte, naKoniecMeczu, scenaStartuje } from "../obraz3d/wstrzymanie";
import * as THREE from "three";
import { GLOWA_BIN, GLOWA_META, GLOWA_TEX_A, GLOWA_TEX_B } from "./zasoby/glowa3d";
import { jestStylemKart, kartyWlosow, siatkaOpaskiGlowy, type KartyWlosow } from "./wlosy/karty"; // fryzury: karty włosów generowane na skórze głowy (v14)
import { atlasWlosow } from "./wlosy/tekstura";
import { teksturaNapisuMarki, logaGotowe, PROPORCJA_NAPISU_MARKI } from "./teksturaLogo";
import { oznaczTSL } from "./renderer/zgodnosc"; // 2.1.14: logo marki butów na opasce na włosy
import { barwaWlosow3D, kluczPortretu, parametryTwarzy, twarzZmierzona, wyrazistaTwarz, type OsobaTwarzy, type ParametryTwarzy } from "./twarzParametry";
import { ksztaltPortretu, ZASTAPIONE } from "./twarzMeczu/ksztaltTwarzy4k";
import { profilAktywny } from "../jakosc4k/profil";
import { GLSL_BREW } from "./twarzMeczu/ksztaltBrwi";
import { ODWROCONE_W_PORTRECIE } from "../../data/znakiMorfow";
import { GLSL_SKORA_JEDNOLITA } from "./skoraJednolita";
import { TK_KOSZULKA_N } from "./zasoby/tkaninyDane";
import { KOLNIERZ3D_GLSL, parametryKolnierza3d, UNIFORMY_KOLNIERZA_GLSL } from "./kolnierz3d";
import { kolnierzStroju, malujProjekt, malujRekawy, projektZOpcji, RZUT, wlaczRekawy } from "./wzorStroju";
import { webgl2Dostepny } from "../sondaWebgl";
import { poGpu } from "../obraz3d/gpu";
import { bezczynnosc as chwilaBezczynnosci } from "../obraz3d/kolejka";

export type { OsobaTwarzy } from "./twarzParametry";
export const ROZMIAR_PORTRETU = 256;

// ————————————————————————————— siatka —————————————————————————————
export interface GlowaDane {
  nV: number; base: Float32Array; uv: Float32Array; idx: Uint16Array; grupy: [number, number][];
  morfy: Map<string, { i: Uint16Array; d: Float32Array }>; kanon: Uint32Array; nBaza: Float32Array;
  oczy: [number[], number[]]; plat: [number, number]; // indeksy wierzchołków oczu (L, P), płatki uszu (L, P)
}
let dane: GlowaDane | null = null;

function b64(s: string): Uint8Array { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }

/** Dekoduje binarkę głowy (pozycje int16, UV uint16, indeksy, rzadkie morfy int8). */
export function daneGlowy(): GlowaDane {
  if (dane) return dane;
  const M = GLOWA_META as { nV: number; R: number; nT: number[]; morfy: { n: string; c: number; s: number }[] };
  const u8 = b64(GLOWA_BIN); const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let o = 0; const nV = M.nV;
  const base = new Float32Array(nV * 3); for (let i = 0; i < nV * 3; i++) { base[i] = dv.getInt16(o, true) / 32767 * M.R; o += 2; }
  const uv = new Float32Array(nV * 2); for (let i = 0; i < nV * 2; i++) { uv[i] = dv.getUint16(o, true) / 65535; o += 2; }
  const nI = M.nT.reduce((a, b) => a + b, 0) * 3; const idx = new Uint16Array(nI); for (let i = 0; i < nI; i++) { idx[i] = dv.getUint16(o, true); o += 2; }
  const grupy: [number, number][] = []; let st = 0; for (const t of M.nT) { grupy.push([st, t * 3]); st += t * 3; }
  const ind: Uint16Array[] = []; for (const m of M.morfy) { const a = new Uint16Array(m.c); for (let j = 0; j < m.c; j++) { a[j] = dv.getUint16(o, true); o += 2; } ind.push(a); }
  const morfy = new Map<string, { i: Uint16Array; d: Float32Array }>();
  M.morfy.forEach((m, k) => { const d = new Float32Array(m.c * 3); const zn = ODWROCONE_W_PORTRECIE.has(m.n) ? -1 : 1; for (let j = 0; j < m.c * 3; j++) { d[j] = dv.getInt8(o) * m.s * zn; o += 1; } morfy.set(m.n, { i: ind[k], d }); });
  // spawanie normalnych przez szwy UV (te same pozycje → jedna normalna)
  const kanon = new Uint32Array(nV); const mapa = new Map<string, number>();
  for (let i = 0; i < nV; i++) { const k = `${base[i * 3].toFixed(5)},${base[i * 3 + 1].toFixed(5)},${base[i * 3 + 2].toFixed(5)}`; const j = mapa.get(k); if (j == null) { mapa.set(k, i); kanon[i] = i; } else kanon[i] = j; }
  const oczy: [number[], number[]] = [[], []]; const s1 = new Set<number>();
  for (let t = grupy[1][0]; t < grupy[1][0] + grupy[1][1]; t++) s1.add(idx[t]);
  for (const v of s1) (base[v * 3] > 0 ? oczy[0] : oczy[1]).push(v);
  const najbl = (x: number, y: number, z: number) => { let b = 0, bd = 1e9; for (let t = 0; t < grupy[0][1]; t++) { const v = idx[t]; const d = (base[v * 3] - x) ** 2 + (base[v * 3 + 1] - y) ** 2 + (base[v * 3 + 2] - z) ** 2; if (d < bd) { bd = d; b = v; } } return b; };
  const plat: [number, number] = [najbl(0.079, -0.045, -0.07), najbl(-0.079, -0.045, -0.07)];
  dane = { nV, base, uv, idx, grupy, morfy, kanon, nBaza: new Float32Array(0), oczy, plat };
  dane.nBaza = normalne(base, idx, kanon, new Float32Array(nV * 3), grupy[0][1]);
  return dane;
}

function normalne(p: Float32Array, idx: Uint16Array, kanon: Uint32Array, n: Float32Array, nIdx = idx.length): Float32Array {
  n.fill(0);
  for (let t = 0; t < nIdx; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [idx[t], idx[t + 1], idx[t + 2]]) { const k = kanon[v] * 3; n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
  }
  for (let i = 0; i < kanon.length; i++) {
    const k = kanon[i] * 3; const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    if (k === i * 3) { n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
  }
  for (let i = 0; i < kanon.length; i++) { const k = kanon[i] * 3; if (k !== i * 3) { n[i * 3] = n[k]; n[i * 3 + 1] = n[k + 1]; n[i * 3 + 2] = n[k + 2]; } }
  return n;
}

// ——— pola na skórze głowy (wspólne z shaderem) ———
const C = [0, 0.012, -0.072];
const WEZLY = [[0, 29], [25, 28], [45, 23], [58, 12], [66, -8], [72, -26], [110, -24], [150, -40], [180, -46]];
const st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function liniaWlosow(azDeg: number, p: ParametryTwarzy): number {
  let h = WEZLY[WEZLY.length - 1][1];
  for (let i = 1; i < WEZLY.length; i++) if (azDeg <= WEZLY[i][0]) { const [a0, h0] = WEZLY[i - 1], [a1, h1] = WEZLY[i]; h = h0 + (h1 - h0) * (azDeg - a0) / (a1 - a0); break; }
  const przod = 1 - st(40, 75, azDeg);
  return h * Math.PI / 180 - obnizenieLinii(azDeg, lukLinii(p)) + p.linia * przod + p.zakola * 0.26 * Math.exp(-(((azDeg - 40) / 16) ** 2)) + p.zakola * 0.05 * przod;
}
/** Maska włosów w wierzchołku (bez szumu) — do objętości fryzury. */
/** Ile włosów zostaje w środku łysiny: przy małej czubek jest przerzedzony, nie goły; przy dużej zostaje prawie sama skóra. Ta sama liczba w farbie (twarzModelu). */
export const rzadkieNaCzubku = (lysina: number): number => 0.36 * (1 - st(0.42, 0.75, lysina)) + 0.03;
export function maskaWlosow(x: number, y: number, z: number, p: ParametryTwarzy, bezUcha = false /* strefę ucha liczy wołający z siatki osoby */, linia?: (x: number, y: number, z: number, az: number) => number /* przesunięcie linii czoła osoby [rad] — wtedy włosy gęstnieją od niej na ok. 1 cm, nie na 6 mm */): number {
  const qx = x - C[0], qy = y - C[1], qz = z - C[2]; const r = Math.hypot(qx, qy, qz);
  const el = Math.asin(qy / r), az = Math.abs(Math.atan2(qx, qz)) * 180 / Math.PI;
  const sz = linia ? 0.03 + 0.026 * (1 - st(42, 64, az)) : 0.03; let m = st(-sz, sz, el + (linia && az < 75 ? linia(x, y, z, az) : 0) - liniaWlosow(az, p));
  const ex = (Math.abs(x) - 0.0753) / 0.017, ey = (y + 0.0192) / 0.032, ez = (z + 0.0801) / 0.024; if (!bezUcha) m *= st(1.0, 1.4, Math.hypot(ex, ey, ez));
  if (p.lysina > 0) { const d = Math.acos(Math.max(-1, Math.min(1, (qy * 0.97 - qz * 0.24) / r))); const w = st(p.lysina - (bezUcha ? 0.16 : 0.1), p.lysina + (bezUcha ? 0.4 : 0.08), d), rz = bezUcha ? rzadkieNaCzubku(p.lysina) : 0; m *= rz + (1 - rz) * w; } // postać 4K: łysina przechodzi we włosy stopniowo (twarzModelu)
  return m * st(-0.11, -0.085, y);
}
export function maskaBrody(x: number, y: number, z: number): number {
  const ax = Math.abs(x);
  const gora = -0.058 + 0.038 * st(0.03, 0.068, ax) - y;
  const dol = y + 0.135 + Math.max(0, -0.03 - z) * 0.15;
  const tyl = z + 0.068;
  return st(0, 0.006, Math.min(gora, dol, tyl));
}

// ————————————————————————————— shadery —————————————————————————————
const GLSL_SZUM = /* glsl */ `
float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float szum(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return szum(p) * 0.5 + szum(p * 2.03) * 0.3 + szum(p * 4.1) * 0.2; }
`;
const GLSL_SWIATLO = /* glsl */ `
uniform vec3 uKlucz, uWypel, uKontra, uKontra2;
vec3 swiatloSkory(vec3 n, vec3 v, vec3 alb, float spec, float rough, float ao, float sss){
  vec3 L[4]; L[0] = normalize(uKlucz); L[1] = normalize(uWypel); L[2] = normalize(uKontra); L[3] = normalize(uKontra2);
  vec3 K[4]; K[0] = vec3(1.27, 1.19, 1.10); K[1] = vec3(0.30, 0.31, 0.34); K[2] = vec3(0.8, 0.85, 0.95); K[3] = vec3(0.45, 0.48, 0.55);
  vec3 w = vec3(0.24, 0.12, 0.08) * sss; // rozpraszanie podpowierzchniowe: lekka czerwień w strefie przejścia światło/cień (było 0,4 — cały bok twarzy czerwony)
  vec3 dif = vec3(0.0), sp = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float d = dot(n, L[i]);
    vec3 dd = clamp((vec3(d) + w) / (1.0 + w), 0.0, 1.0);
    dif += dd * K[i] * (i < 2 ? 1.0 : 0.55);
    vec3 hv = normalize(L[i] + v); float nh = max(dot(n, hv), 0.0);
    float e = mix(90.0, 12.0, rough);
    float fr = 0.04 + 0.96 * pow(1.0 - max(dot(v, hv), 0.0), 5.0);
    sp += K[i] * pow(nh, e) * (e + 8.0) / 25.0 * fr * max(d, 0.0) * (i >= 2 ? 1.8 : 1.0);
  }
  vec3 amb = mix(vec3(0.075, 0.064, 0.06), vec3(0.17, 0.19, 0.23), n.y * 0.5 + 0.5) * ao;
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.08;
  return alb * (dif * (0.35 + 0.65 * ao) + amb) + sp * spec + rim * vec3(0.55, 0.62, 0.75) * ao * spec * 2.0;
}
vec3 tonuj(vec3 c){ c *= 0.8; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
`;

const VS = /* glsl */ `
attribute vec3 aRest;
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main(){ vRest = aRest; vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

const FS_SKORA = /* glsl */ `
${GLSL_SKORA_JEDNOLITA}
uniform float uBrwiLos;
uniform sampler2D tA, tB;
uniform vec3 uSkora, uWlosy, uOpaska;
uniform float uWiek, uSiwizna, uRum, uOpal, uPiegi, uPlamy, uZmarszczki, uWory, uZiarno, uCien, uMakijaz, uObciecie;
uniform float uWzSiw; // 2.0.0 generator starzenia: wzór siwienia 0 skronie, 1 pasmo nad czołem, 2 sól i pieprz
uniform vec4 uFr;   // fryzura, dlugosc, gestosc, boki
uniform vec4 uLin;  // linia, zakola, lysina, opaska
uniform vec4 uZar;  // styl zarostu, dlugosc, cien po goleniu, gładko (wybór „Bez zarostu”)
uniform vec4 uBrwi; // grubosc, luk, kat, gestosc
uniform float uBrwiPrz;
uniform vec4 uPiep[6];
uniform vec4 uBlizna;
uniform vec4 uStarz;  // generator starzenia: siwizna zarostu, siwizna brwi, zmarszczki czoła, kurze łapki
uniform vec4 uStarz2; // bruzdy nosowo-wargowe, lwia zmarszczka, zmarszczki wokół ust, szyja
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
${GLSL_SZUM}
${GLSL_BREW}
${GLSL_SWIATLO}
float linia(float az){
  float a = degrees(az); float h;
  if (a < 25.0) h = mix(29.0, 28.0, a / 25.0); else if (a < 45.0) h = mix(28.0, 23.0, (a - 25.0) / 20.0);
  else if (a < 58.0) h = mix(23.0, 12.0, (a - 45.0) / 13.0); else if (a < 66.0) h = mix(12.0, -8.0, (a - 58.0) / 8.0);
  else if (a < 72.0) h = mix(-8.0, -26.0, (a - 66.0) / 6.0); else if (a < 110.0) h = mix(-26.0, -24.0, (a - 72.0) / 38.0);
  else if (a < 150.0) h = mix(-24.0, -40.0, (a - 110.0) / 40.0); else h = mix(-40.0, -46.0, (a - 150.0) / 30.0);
  float przod = 1.0 - smoothstep(40.0, 75.0, a);
  return radians(h) + uLin.x * przod + uLin.y * 0.26 * exp(-pow((a - 40.0) / 16.0, 2.0)) + uLin.y * 0.05 * przod;
}
void main(){
  vec3 p = vRest; float ax = abs(p.x);
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  if (vRest.y < uObciecie) discard; // tryb bez tła: tylko głowa z szyją
  if (!gl_FrontFacing) { gl_FragColor = vec4(tonuj(vec3(0.05, 0.015, 0.012)), 1.0); return; }
  vec4 ta = texture2D(tA, vUv), tb = texture2D(tB, vUv);
  // ——— skóra ———
  vec3 det = pow(ta.rgb * 2.0, vec3(2.2));
  vec3 baza = pow(uSkora, vec3(2.2)) * 0.72;
  float ciem = smoothstep(0.25, 0.06, dot(baza, vec3(0.3, 0.55, 0.15)));
  baza *= mix(vec3(1.0), vec3(0.86, 0.8, 0.72), clamp(uOpal, 0.0, 1.0)) * mix(vec3(1.0), vec3(1.08, 1.1, 1.12), clamp(-uOpal, 0.0, 1.0));
  vec3 alb = baza * mix(det, vec3(dot(det, vec3(0.33))) * vec3(1.02, 0.99, 0.97), ciem * 0.55);
  // żywsza skóra (krew pod naskórkiem): lekko więcej nasycenia w jasnych karnacjach — mniej „woskowej” bieli
  alb = skoraJednolita(alb, dot(baza, vec3(0.3, 0.55, 0.15))); // AW1: ten sam odcień karnacji co na postaci 3D (dotąd portret był żółto-pomarańczowy)
  float wS = smoothstep(26.0, 45.0, uWiek) * (1.0 - smoothstep(50.0, 66.0, uWiek)), wO = smoothstep(45.0, 72.0, uWiek);
  float starzenie = ((tb.r - 0.5) * wS + (tb.g - 0.5) * wO * 1.3) / 1.2 * 2.2 * (0.5 + uZmarszczki * 0.6);
  alb *= exp(starzenie * smoothstep(-0.125, -0.095, p.y));
  float twarz = smoothstep(-0.04, 0.0, p.z);
  // rumieniec policzków, nosa i uszu
  float pol = exp(-pow(length(vec2(ax - 0.04, p.y + 0.03)) / 0.022, 2.0)) * twarz;
  float nos = exp(-pow(length(vec2(ax, p.y + 0.035)) / 0.013, 2.0));
  alb *= mix(vec3(1.0), vec3(1.1, 0.9, 0.88), (pol * uRum + nos * uRum * 0.6) * (1.0 - ciem * 0.7));
  // cienie pod oczami
  float okoX = ax - 0.0293;
  float podOk = exp(-pow(okoX / 0.016, 2.0) - pow((p.y + 0.014) / 0.007, 2.0)) * twarz;
  alb *= mix(vec3(1.0), vec3(0.82, 0.76, 0.8), podOk * uWory * 0.7);
  // linia rzęs / powieki
  float dOk = length(vec2(okoX / 0.0148, (p.y - 0.0008) / 0.0068));
  float rzesy = smoothstep(1.35, 1.02, dOk) * smoothstep(0.75, 0.98, dOk) * twarz;
  float gornaPow = rzesy * smoothstep(-0.002, 0.003, p.y);
  alb *= 1.0 - gornaPow * (0.55 + uMakijaz * 0.3) - rzesy * (0.12 + uMakijaz * 0.3);
  // makijaż (kobiety): usta i delikatny róż
  float ustaM = smoothstep(1.15, 0.85, length(vec2(ax / 0.027, (p.y + 0.071) / 0.0105))) * twarz;
  alb *= mix(vec3(1.0), vec3(1.12, 0.78, 0.8), ustaM * uMakijaz * 0.8);
  alb *= mix(vec3(1.0), vec3(1.06, 0.93, 0.93), pol * uMakijaz * 0.6);
  float ao = (1.0 - smoothstep(1.6, 1.0, dOk) * 0.2 * twarz) * mix(1.0, tb.a, 0.8 * smoothstep(-0.13, -0.1, p.y));
  // zmarszczki proceduralne: czoło, kurze łapki, bruzdy nosowo-wargowe
  float zm = uZmarszczki;
  float czolo = smoothstep(0.03, 0.04, p.y) * smoothstep(0.075, 0.06, p.y) * smoothstep(0.055, 0.03, ax) * twarz;
  float linieCz = pow(abs(sin((p.y + szum(p * 60.0) * 0.004) * 6.2832 / 0.0085)), 6.0);
  float kurze = smoothstep(0.016, 0.0, abs(length(vec2(ax - 0.05, p.y)) - 0.009)) * pow(abs(sin(atan(p.y, ax - 0.05) * 7.0 + szum(p * 200.0))), 4.0) * smoothstep(0.044, 0.05, ax) * twarz;
  vec2 b0 = vec2(0.018, -0.038), b1 = vec2(0.033, -0.078); vec2 pa = vec2(ax, p.y) - b0, ba = b1 - b0; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float bruzda = smoothstep(0.004, 0.0, length(pa - ba * hh)) * twarz;
  // generator starzenia: każdy region osobno (czoło, kurze łapki, bruzdy, lwia zmarszczka, okolice ust, szyja) — przyciemnienie
  // w zagłębieniu + wypukłość (mapa wysokości → zaburzenie normalnej niżej), więc zmarszczki łapią światło jak prawdziwe fałdy
  float lwia = smoothstep(0.0045, 0.0, abs(ax - 0.0045 - 0.0015 * sin(p.y * 300.0))) * smoothstep(0.008, 0.016, p.y) * smoothstep(0.036, 0.024, p.y) * twarz;
  float ustaZm = smoothstep(0.004, 0.0, abs(fract(ax / 0.0042 + szum(p * 150.0) * 0.6) - 0.5) * 0.0042) * smoothstep(0.03, 0.012, ax) * smoothstep(-0.07, -0.062, p.y) * smoothstep(-0.05, -0.058, p.y) * twarz;
  float szyjaZm = pow(abs(sin((p.y + szum(p * 40.0) * 0.006) * 6.2832 / 0.014)), 8.0) * smoothstep(-0.125, -0.145, p.y) * smoothstep(-0.2, -0.16, p.y) * smoothstep(0.05, 0.02, ax);
  float glebZm = czolo * linieCz * uStarz.z + kurze * uStarz.w * 0.9 + bruzda * (0.15 + 0.85 * uStarz2.x) + lwia * uStarz2.y * 0.8 + ustaZm * uStarz2.z * 0.7 + szyjaZm * uStarz2.w * 0.7;
  alb *= 1.0 - (czolo * linieCz * 0.13 * uStarz.z + kurze * 0.24 * uStarz.w + bruzda * (0.06 + 0.24 * uStarz2.x) + lwia * 0.16 * uStarz2.y + ustaZm * 0.12 * uStarz2.z + szyjaZm * 0.12 * uStarz2.w);
  // piegi, przebarwienia, pieprzyki, blizna
  float piegiR = smoothstep(0.0, 0.05, p.z + 0.02) * (exp(-pow(length(vec2(ax - 0.025, p.y + 0.025)) / 0.035, 2.0)) + 0.3);
  float pg = smoothstep(0.55, 0.8, szum(p * 520.0 + uZiarno * 50.0)) * piegiR * uPiegi;
  alb *= mix(vec3(1.0), vec3(0.72, 0.58, 0.46), pg * 0.7);
  float pl = smoothstep(0.55, 0.8, fbm(p * 140.0 + uZiarno * 20.0)) * uPlamy * (smoothstep(0.02, 0.05, p.y) + smoothstep(0.03, 0.06, ax) * 0.5);
  alb *= mix(vec3(1.0), vec3(0.8, 0.68, 0.55), pl * 0.6);
  for (int i = 0; i < 6; i++) { vec4 m = uPiep[i]; if (m.w > 0.0) { float d = length(p - m.xyz); alb *= mix(vec3(1.0), vec3(0.4, 0.28, 0.22), smoothstep(m.w, m.w * 0.4, d) * 0.85); } }
  if (uBlizna.w > 0.0) { vec2 q = vec2(p.x, p.y) - uBlizna.xy; float a = uBlizna.z; vec2 r = vec2(cos(a) * q.x + sin(a) * q.y, -sin(a) * q.x + cos(a) * q.y);
    float bl = smoothstep(0.0011, 0.0003, abs(r.y)) * smoothstep(uBlizna.w, uBlizna.w * 0.7, abs(r.x)) * twarz; alb = mix(alb, alb * vec3(1.25, 1.05, 1.02), bl * 0.8); }
  // mikrocienie: nozdrza, pod nosem, kąciki ust, pod dolną wargą, bruzda skrzydełek nosa
  float mc = exp(-pow(length(vec2(ax - 0.011, p.y + 0.044)) / 0.0045, 2.0)) * 0.35
           + exp(-pow(length(vec2(ax * 0.6, p.y + 0.0505)) / 0.0045, 2.0)) * 0.22
           + exp(-pow(length(vec2(ax - 0.028, p.y + 0.071)) / 0.0035, 2.0)) * 0.12
           + exp(-pow(length(vec2(ax * 0.5, p.y + 0.0845)) / 0.005, 2.0)) * 0.25
           + exp(-pow(length(vec2(ax - 0.017, p.y + 0.036)) / 0.004, 2.0)) * 0.2;
  alb *= 1.0 - mc * twarz;
  // strefy koloru: czoło cieplejsze/żółtsze, policzki i nos czerwieńsze (krążenie), broda i warga górna z szarym cieniem zarostu (mężczyźni)
  alb *= mix(vec3(1.0), vec3(1.03, 1.0, 0.94), smoothstep(0.02, 0.05, p.y) * twarz * 0.6);
  alb *= mix(vec3(1.0), vec3(1.06, 0.95, 0.94), (pol * 0.6 + nos * 0.5) * (1.0 - ciem * 0.6));
  // ——— brwi ———
  // AW1: kształt i miejsce brwi jak na postaci 3D (twarzSkora4k.twBrwi) — wcześniej o 7 mm wyżej i zawsze w wysokim łuku
  float u = (0.102 * atan(ax, p.z + 0.072) - 0.0050 - 0.8 * uBrwiPrz) / (0.0402 + 0.0086 * fract(uBrwiLos * 7.13)); vec2 kB = brewKsztalt(u, uBrwiLos, uBrwi.xyz);
  float yb = kB.x, grub = kB.y * 1.03;
  float br = smoothstep(grub * 1.15, grub * 0.2, abs(p.y - yb)) * smoothstep(-0.08, 0.06, u) * smoothstep(1.12, 0.92, u) * smoothstep(-0.03, -0.005, p.z);
  float wlosBrwi = szum(vec3(p.x * 700.0 - p.y * 300.0 * sign(p.x), p.y * 260.0, p.z * 200.0));
  br *= smoothstep(0.2, 0.6, wlosBrwi + uBrwi.w * 0.45);
  vec3 kWl = pow(uWlosy, vec3(2.2));
  vec3 siwy = vec3(0.55, 0.54, 0.52);
  // brwi zawsze ciemniejsze od skóry (blondyn też ma widoczne brwi), z cieniem pod łukiem brwiowym
  vec3 kBrwi = mix(min(kWl * 0.7, alb * 0.42), siwy * 0.8, uStarz.y * 0.8); // brwi siwieją najpóźniej (generator starzenia)
  float brMiek = smoothstep(grub * 2.4, grub * 0.6, abs(p.y - yb)) * smoothstep(-0.08, 0.06, u) * smoothstep(1.12, 0.92, u) * smoothstep(-0.03, -0.005, p.z);
  alb *= 1.0 - brMiek * 0.12; // delikatny podkład (gęstość brwi bez „naklejki”)
  alb = mix(alb, kBrwi, br * 0.72);
  // ——— zarost ———
  float zs = uZar.x;
  float gora = -0.058 + 0.038 * smoothstep(0.03, 0.068, ax) - p.y;
  float dol = p.y + 0.135 + max(0.0, -0.03 - p.z) * 0.15;
  float tyl = p.z + 0.068;
  float poleB = min(min(gora, dol), tyl);
  float szB = szum(p * 380.0 + uZiarno);
  float region = smoothstep(-0.003, 0.012, poleB + (szB - 0.5) * 0.008) * smoothstep(-0.003, 0.012, gora + 0.006);
  float usta = length(vec2(ax / 0.028, (p.y + 0.071) / (p.y > -0.071 ? 0.0085 : 0.0105)));
  region *= smoothstep(1.0, 1.25, usta);
  float wasy = smoothstep(0.034, 0.022, ax + (szum(p * 300.0) - 0.5) * 0.006) * smoothstep(-0.067, -0.061, p.y) * smoothstep(-0.045, -0.053, p.y) * smoothstep(-0.005, 0.01, p.z);
  float wasyK = smoothstep(0.036, 0.03, ax) * step(-0.095, p.y) * step(p.y, -0.05) * smoothstep(-0.01, 0.01, p.z);
  float brodka = smoothstep(0.031, 0.016, ax + (szum(p * 300.0) - 0.5) * 0.008) * smoothstep(-0.072, -0.085, p.y) * step(-0.14, p.y) * smoothstep(-0.05, -0.03, p.z);
  float z = 0.0, gest = 0.0;
  if (zs < 0.5) { z = 0.0; }
  else if (zs < 1.5) { z = region; gest = 0.68; }
  else if (zs < 2.5) { z = region; gest = 0.7 + 0.2 * uZar.y; }
  else if (zs < 3.5) { z = region; gest = 0.95; }
  else if (zs < 4.5) { z = max(brodka, wasy) * smoothstep(1.0, 1.15, usta); gest = 0.85; }
  else if (zs < 5.5) { float wm = wasy * smoothstep(1.0, 1.1, usta); z = max(region * 0.4, wm); gest = mix(0.5, 0.97, wm); }
  else { z = wasy * smoothstep(1.0, 1.1, usta); gest = 0.85; }
  float kropki = mix(0.55, 1.0, szum(p * 420.0 + 7.0)) * mix(0.7, 1.0, szum(p * 140.0));
  float pokrycieZ = z * mix(kropki * gest, kropki, smoothstep(0.75, 0.95, gest));
  float cienGol = region * (uZar.w > 0.5 ? 0.0 : max(uZar.z, uMakijaz > 0.0 ? 0.0 : 0.3)) * (zs < 0.5 ? 1.0 : 0.4) * (1.0 - ciem);
  alb *= mix(vec3(1.0), vec3(0.88, 0.9, 0.92), cienGol * 0.45);
  vec3 kZar = mix(mix(alb * vec3(0.5, 0.52, 0.56), kWl, smoothstep(0.35, 0.9, gest)) * (0.75 + 0.5 * szB), siwy * (0.9 + 0.2 * szB), 0.0);
  // siwienie zarostu „sól z pieprzem”: pojedyncze włoski siwieją (próg z szumu), krótki zarost miesza się ze skórą — bez białej maski
  // (v13) udział siwych włosków jako średnia + drobna zmienność — na 256 px pojedyncze białe „kropki” dawały efekt łupieżu/szronu,
  // a rozpraszanie podpowierzchniowe barwiło je na różowo; siwy włos jest szaro-perłowy, nie biały
  float nSZ = szum(p * vec3(760.0, 760.0, 300.0) + 5.3);
  float siwZ = clamp(uStarz.x * 0.8 + (smoothstep(1.0 - uStarz.x - 0.25, 1.0 - uStarz.x + 0.25, nSZ) - 0.5) * 0.45 * min(1.0, uStarz.x * 2.0), 0.0, 1.0);
  vec3 siwyZ = mix(vec3(0.36, 0.355, 0.35), vec3(0.6, 0.595, 0.585), szB * 0.6 + nSZ * 0.4);
  kZar = mix(kZar, mix(alb * 0.95, siwyZ, 0.45 + 0.5 * smoothstep(0.72, 0.95, gest)), siwZ); // broda siwieje zwykle wcześniej niż włosy
  alb = mix(alb, kZar, pokrycieZ * mix(0.75, 0.95, smoothstep(0.5, 0.9, gest)));
  // ——— włosy na głowie ———
  vec3 q = p - vec3(0.0, 0.012, -0.072); float r = length(q);
  float el = asin(clamp(q.y / r, -1.0, 1.0)), az = abs(atan(q.x, q.z));
  float fr = uFr.x, dl = uFr.y;
  float nW = szum(p * vec3(420.0, 420.0, 160.0) + uZiarno * 13.0) * 0.7 + szum(p * 120.0) * 0.3;
  float pole = el - linia(az) + (nW - 0.5) * mix(0.05, 0.03, smoothstep(0.5, 2.0, dl));
  float wl = smoothstep(-0.012, 0.012, pole);
  // przejście na linii włosów: rzadkie pojedyncze włoski zamiast twardej krawędzi „kasku”
  float meszek = smoothstep(-0.03, 0.0, pole) * (1.0 - wl) * smoothstep(0.62, 0.8, szum(p * vec3(900.0, 300.0, 900.0) + uZiarno * 3.0));
  wl = max(wl, meszek * 0.75);
  wl *= smoothstep(1.0, 1.35, length(vec3((ax - 0.0753) / 0.017, (p.y + 0.0192) / 0.032, (p.z + 0.0801) / 0.024)));
  if (uLin.z > 0.0) { float d = acos(clamp((q.y * 0.97 - q.z * 0.24) / r, -1.0, 1.0)); wl *= smoothstep(uLin.z - 0.1, uLin.z + 0.08, d + (nW - 0.5) * 0.12); }
  wl *= smoothstep(-0.11, -0.085, p.y);
  float bok = smoothstep(50.0, 75.0, degrees(az)) * (1.0 - smoothstep(0.05, 0.4, el));
  float gestW = mix(uFr.z, uFr.w * mix(0.55, 1.0, smoothstep(-0.45, 0.15, el)), bok);
  if (fr > 2.5 && fr < 3.5) gestW *= 0.28;
  float krotkie = 1.0 - smoothstep(0.3, 1.6, dl);
  float wlKropki = mix(0.6, 1.0, szum(p * 450.0)) * mix(0.75, 1.0, szum(p * 120.0));
  float pokrycie = wl * mix(1.0, wlKropki * (0.55 + 0.4 * gestW), krotkie) * mix(gestW, 1.0, 0.35);
  if (fr < 2.5 || fr > 3.5) pokrycie = pow(pokrycie, 0.55); // AW1: krótkie włosy kryją skórę jak na postaci 3D (dotąd czarne włosy wychodziły jasnobrązowe)
  // siwienie: skronie najpierw, potem całość
  float bokS = uWzSiw < 0.5 ? bok * 0.9 : uWzSiw < 1.5 ? bok * 0.3 : 0.0;
  float pasmoS = uWzSiw > 0.5 && uWzSiw < 1.5 ? (1.0 - smoothstep(10.0, 24.0, abs(degrees(az) - 6.0))) * smoothstep(0.15, 0.55, el) * smoothstep(0.0, 0.12, uSiwizna) * 0.75 : 0.0;
  float siw = clamp(uSiwizna * (1.0 + bokS) + pasmoS - (1.0 - smoothstep(0.0, 0.5, uSiwizna)) * 0.1, 0.0, 1.0);
  float pasma = szum(p * vec3(520.0, 520.0, 140.0) + vec3(az * 4.0)) * 0.7 + szum(p * 90.0) * 0.3;
  if (fr > 3.5 && fr < 4.5) pasma = smoothstep(0.25, 0.75, szum(p * 260.0)) * 0.75 + szum(p * 600.0) * 0.25;
  if (fr > 4.5 && fr < 5.5) pasma = smoothstep(0.2, 0.9, abs(sin(az * 30.0 + szum(p * 90.0) * 3.0))) * 0.75 + szum(p * 500.0) * 0.25;
  float siwPas = smoothstep(1.0 - siw - 0.15, 1.0 - siw + 0.15, szum(p * vec3(500.0, 500.0, 150.0) + 3.1));
  vec3 kW = mix(kWl, siwy * 1.15, mix(siw * 0.8, 1.0, siwPas * siw));
  kW *= mix(1.75, 1.0, smoothstep(0.03, 0.30, dot(kW, vec3(0.3, 0.55, 0.15)))); // ciemne włosy rozjaśnione jak w material4k
  kW *= 0.55 + 0.75 * pasma;
  kW *= mix(0.7, 1.0, smoothstep(0.0, 0.08, pole)); // ciemniejsze nasady przy linii włosów
  // cień rzucany przez włosy na skórę tuż pod linią (kontaktowe AO)
  alb *= 1.0 - (1.0 - pokrycie) * smoothstep(-0.045, 0.0, pole) * step(0.01, uFr.z + uFr.w) * 0.34 * (1.0 - step(2.5, fr) * step(fr, 3.5));
  alb = mix(alb, kW, pokrycie);
  // opaska
  float op = 0.0;
  if (uLin.w > 0.5) { float c0 = mix(0.52, 0.12, smoothstep(0.0, 3.1416, az)); op = smoothstep(0.075, 0.065, abs(el - c0)) * step(-0.5, el); alb = mix(alb, pow(uOpaska, vec3(2.2)) * (0.85 + 0.15 * szum(p * 800.0)), op); }
  // ——— oświetlenie ———
  float tz = smoothstep(0.035, 0.0, ax) * smoothstep(-0.06, 0.06, p.y) * twarz;
  // mikrodetal skóry: drobna nierówność normalnej i połysku (pory, nierówności) — mniej „plastiku”
  float por = szum(p * 520.0 + 11.0) - 0.5, por2 = szum(p * 520.0 + 37.0) - 0.5;
  n = normalize(n + (vec3(por, por2, 0.0) * 0.12 + vec3(szum(p * 160.0) - 0.5, szum(p * 160.0 + 5.0) - 0.5, 0.0) * 0.06) * (1.0 - pokrycie));
  { // zmarszczki jako mapa wysokości (bump z pochodnych ekranowych): fałd po stronie cienia ciemnieje, po stronie światła jaśnieje
    float hZm = -glebZm * (1.0 - pokrycie) * (1.0 - pokrycieZ * 0.8) * 0.00035; // głębokość fałdu ~0,35 mm
    vec3 dpx = dFdx(vW), dpy = dFdy(vW); float dhx = dFdx(hZm), dhy = dFdy(hZm);
    vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1);
    vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
    if (abs(det) > 1e-14) n = normalize(abs(det) * n - grad);
  }
  float spec = mix(0.24 + tz * 0.2, 0.1, max(pokrycie, pokrycieZ * 0.8)) * (1.0 - op * 0.7) * (0.75 + 0.5 * szum(p * 300.0));
  float rough = mix(0.55 - tz * 0.12, 0.85, max(pokrycie, pokrycieZ));
  vec3 kol = swiatloSkory(n, v, alb, spec, rough, ao, (1.0 - max(max(pokrycie, pokrycieZ * 0.85), op) * 0.7) * (1.0 - 0.65 * ciem)); // włosy i broda nie „prześwitują” czerwienią, ciemna skóra mniej
  { vec3 cj = mix(vec3(dot(alb, vec3(0.3, 0.55, 0.15))), alb, 0.55); kol = mix(kol, kol * (cj / max(alb, vec3(1e-4))) * 1.3, ciem * (1.0 - pokrycie)) + cj * vec3(0.55, 0.56, 0.58) * ciem * ao * (1.0 - pokrycie); } // ciemna karnacja: mocniejsze światło otoczenia i mniej czerwieni, jak na postaci 3D
  gl_FragColor = vec4(tonuj(kol), 1.0);
}
`;

const FS_OKO = /* glsl */ `
uniform vec3 uTeczowka; uniform float uZiarno;
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
${GLSL_SZUM}
${GLSL_SWIATLO}
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  vec2 d = (vUv - 0.5) * 0.03; float r = length(d);
  vec3 bial = vec3(0.62, 0.58, 0.55) * (0.92 + 0.08 * szum(vRest * 600.0));
  bial = mix(bial, vec3(0.75, 0.5, 0.45), smoothstep(0.007, 0.012, r) * 0.35);
  vec3 tecz = pow(uTeczowka, vec3(2.2)); tecz = mix(vec3(dot(tecz, vec3(0.33))), tecz, 0.7) * 0.85;
  float wl = szum(vec3(atan(d.y, d.x) * 22.0, r * 900.0, uZiarno * 10.0));
  tecz *= 0.6 + 0.8 * wl; tecz = mix(tecz, tecz * 0.35, smoothstep(0.005, 0.0068, r));
  vec3 c = mix(tecz, bial, smoothstep(0.0068, 0.0075, r));
  c = mix(vec3(0.01), c, smoothstep(0.0021, 0.0027, r));
  float cienPow = smoothstep(-0.007, 0.004, vRest.y);
  c *= 1.0 - cienPow * 0.82;
  vec3 kol = swiatloSkory(n, v, c, 0.55, 0.22, 0.8, 0.0);
  // refleks softboxa (catchlight) w układzie tęczówki: lampa stoi tuż obok obiektywu (z lewej, u góry), więc refleks wypada
  // na skraju źrenicy — wilgotna rogówka daje ostry, jasny punkt i oczy „żyją” (górna część tęczówki jest pod powieką)
  vec2 rc = (d - vec2(-0.0026, -0.0011)) / vec2(0.0013, 0.001);
  float okno = smoothstep(1.0, 0.55, length(rc));
  float rog = smoothstep(0.0075, 0.0068, r);
  kol += vec3(1.5, 1.47, 1.42) * okno * rog;
  vec3 rf = reflect(-v, n);
  kol += vec3(0.5, 0.55, 0.65) * pow(max(dot(rf, normalize(uKontra)), 0.0), 60.0) * smoothstep(0.0095, 0.0075, r) * 0.5;
  gl_FragColor = vec4(tonuj(kol), 1.0);
}
`;

const FS_PROSTY = /* glsl */ `
uniform vec3 uKolor;
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
${GLSL_SWIATLO}
void main(){ vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float gleb = smoothstep(-0.03, 0.02, vRest.z);
  vec3 kol = swiatloSkory(n, v, pow(uKolor, vec3(2.2)) * gleb, 0.4, 0.4, 0.6 * gleb + 0.1, 0.3);
  gl_FragColor = vec4(tonuj(kol), 1.0); }
`;

// ——— koszulka na portrecie: siatka tułowia/ramion z tej samej głowy (wierzchołki poniżej dekoltu, odsunięte po normalnej) —
// szyja wchodzi w kołnierz bez szczeliny; projekt stroju (wzór, herb, sponsor) z wzorStroju.ts rzutowany jak na modelu piłkarza
const KOL_GLSL = /* glsl */ `
float kolnierzY(vec3 p, float typ){
  float kat = atan(p.x, p.z + 0.075);
  float y = -0.168 + 0.03 * (1.0 - cos(kat)) * 0.5 - 0.008 * exp(-kat * kat * 9.0);
  if (typ > 0.5 && typ < 1.5) y -= 0.04 * exp(-kat * kat * 14.0);
  return y;
}`;
const FS_KOSZULKA = /* glsl */ `
#include <common>
uniform sampler2D tWzor, tSplot; uniform float uDY;
${UNIFORMY_KOLNIERZA_GLSL}
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
${GLSL_SZUM}
${GLSL_SWIATLO}
${KOL_GLSL}
${KOLNIERZ3D_GLSL}
void main(){
  vec3 p = vRest;
  // kołnierz z kolnierz3d.ts (ten sam krój co w meczu, #1155): punkt w układzie modelu piłkarza — oś szyi z = −0,075 → 0,02,
  // wysokość tak, by profil dekoltu głowy (kolnierzY) trafił w krawędź otworu modelu; bez elipsy (siatka kończy się na szyi)
  float akK = abs(atan(p.x, p.z + 0.075));
  vec3 pK = vec3(p.x, p.y + 1.586 + 0.036 * smoothstep(0.0, 1.5, akK) - 0.010 * smoothstep(1.8, 3.1, akK) - kolnierzY(p, 0.0), p.z + 0.095);
  vec4 kk = kolnierz3dPE(pK, uKol, uKolP, 0.0);
  if (kk.x < 0.0) discard;
  float d = -kk.x;
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  // rzut projektu: układ modelu piłkarza (metry), dekolt głowy ↔ dekolt koszulki modelu
  vec3 b = vec3(p.x * 1.08, p.y + uDY, p.z);
  float przod = smoothstep(-0.25, 0.25, n.z * 1.3 + (p.z + 0.075) * 4.0);
  vec2 uP = clamp(vec2((b.x - ${RZUT.koszulka.x0.toFixed(3)}) / ${RZUT.koszulka.s.toFixed(3)}, (${RZUT.koszulka.y1.toFixed(3)} - b.y) / ${RZUT.koszulka.s.toFixed(3)}), 0.002, 0.998);
  vec2 uT = clamp(vec2((-b.x - ${RZUT.koszulka.x0.toFixed(3)}) / ${RZUT.koszulka.s.toFixed(3)}, uP.y), 0.002, 0.998);
  vec3 cP = texture2D(tWzor, vec2(uP.x * 0.5, 1.0 - uP.y)).rgb, cT = texture2D(tWzor, vec2(0.5 + uT.x * 0.5, 1.0 - uP.y)).rgb;
  // rękawy jak w meczu (wzorStroju.wlaczRekawy dokleja po tej linii kolor tekstury rękawów): pozycja w układzie modelu piłkarza
  vec3 vPozM = vec3(b.x, b.y, p.z + 0.08); vec4 diffuseColor = vec4(1.0);
  diffuseColor.rgb = mix(cT, cP, przod);
  // ściągacz, pasy, lamówka, listwa, guziki, taśma na karku — jak na modelu piłkarza
  diffuseColor.rgb = kolorKolnierza3dP(diffuseColor.rgb, uKolC, uKolC2, uKolC3, uKolC4, pK, kk, uKol, uKolP, uKolQ);
  vec3 alb = pow(diffuseColor.rgb, vec3(2.2));
  float sc = 1.0 - smoothstep(kk.y - 0.0012, kk.y, kk.x);
  // dzianina: mapa normalnych splotu (kafel) + miękkie fałdy (szum) — nadruk dostaje to samo światło co materiał
  vec3 tn = texture2D(tSplot, vec2(p.x, p.y) * 34.0).xyz * 2.0 - 1.0;
  float f1 = szum(p * vec3(28.0, 16.0, 28.0)) - 0.5, f2 = szum(p * vec3(28.0, 16.0, 28.0) + 9.0) - 0.5;
  n = normalize(n + vec3(tn.xy * 0.22, 0.0) + vec3(f1, f2 * 0.6, 0.0) * 0.35 * (1.0 - sc));
  float ao = mix(0.55, 1.0, smoothstep(-0.03, -0.004, d)) * (gl_FrontFacing ? 1.0 : 0.35) * mix(0.72, 1.0, smoothstep(0.21, 0.1, abs(p.x))); // cień pod kołnierzem, wnętrze, bryła barków
  if (!gl_FrontFacing) n = -n;
  vec3 kol = swiatloSkory(n, v, alb, 0.12, 0.85, ao, 0.0);
  gl_FragColor = vec4(tonuj(kol), 1.0);
}
`;

const VS_WLOSY = /* glsl */ `
attribute vec3 aRest; attribute float aD; attribute vec3 aT;
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vD; varying vec3 vT;
void main(){ vRest = aRest; vUv = uv; vD = aD; vT = normalize(mat3(modelMatrix) * aT + vec3(1e-5)); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const FS_WLOSY = /* glsl */ `
uniform sampler2D tW; uniform vec3 uKol; uniform float uSiw, uZiarno, uObciecie;
varying vec3 vRest; varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying float vD; varying vec3 vT;
${GLSL_SZUM}
${GLSL_SWIATLO}
void main(){
  vec4 t = texture2D(tW, vUv);
  if (t.a < 0.06 || vRest.y < uObciecie) discard;
  // pasma nie zasłaniają oczu: karty z przodu twarzy poniżej linii brwi są przycinane (miękko)
  float przodT = smoothstep(-0.035, -0.005, vRest.z) * smoothstep(0.075, 0.055, abs(vRest.x)) * smoothstep(0.034, 0.02, vRest.y);
  float zanik = 1.0 - smoothstep(0.25, 0.75, przodT + (szum(vec3(vUv * vec2(300.0, 40.0), uZiarno)) - 0.5) * 0.35);
  if (t.a * zanik < 0.06) discard;
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
  float pas = szum(vec3(vUv * vec2(420.0, 60.0), uZiarno * 7.0));
  vec3 k = pow(uKol, vec3(2.2)); k *= mix(1.75, 1.0, smoothstep(0.03, 0.30, dot(k, vec3(0.3, 0.55, 0.15)))) * (0.35 + 1.3 * t.r) * (0.85 + 0.3 * pas); // barwa włosów jak w material4k (postać 3D)
  // siwienie pasm: udział siwizny jako średnia + zmienność pasm (bez białego „szumu” na długich włosach)
  float nSiw = szum(vec3(vUv * vec2(260.0, 40.0), 3.0 + uZiarno));
  float siwe = clamp(uSiw * 0.85 + (smoothstep(1.0 - uSiw - 0.25, 1.0 - uSiw + 0.25, nSiw) - 0.5) * 0.4 * min(1.0, uSiw * 2.0), 0.0, 1.0);
  k = mix(k, vec3(0.44, 0.435, 0.425) * (0.75 + 0.45 * t.r), siwe);
  float ao = mix(0.45, 1.0, smoothstep(0.0, 0.022, vD)) * mix(0.72, 1.0, smoothstep(0.98, 0.7, vUv.y)); // nasady pasm w cieniu
  vec3 kol = swiatloSkory(n, v, k, 0.1, 0.7, ao, 0.0);
  // połysk anizotropowy włosa (Kajiya–Kay): pas światła w poprzek pasm — główny (biały, przesunięty ku nasadzie) i wtórny (w kolorze włosa)
  vec3 T = normalize(vT); vec3 L = normalize(uKlucz); vec3 Hh = normalize(L + v);
  float jitter = (szum(vec3(vUv * vec2(900.0, 30.0), uZiarno)) - 0.5) * 0.25;
  float th1 = dot(normalize(T + n * (0.12 + jitter)), Hh), th2 = dot(normalize(T - n * (0.18 - jitter)), Hh);
  float sw = max(dot(n, L), 0.0) * 0.8 + 0.2;
  kol += (vec3(0.22) * pow(sqrt(max(0.0, 1.0 - th1 * th1)), 90.0) + k * 1.4 * pow(sqrt(max(0.0, 1.0 - th2 * th2)), 24.0)) * sw * ao * (1.0 - siwe * 0.4);
  gl_FragColor = vec4(tonuj(kol), t.a * zanik);
}
`;

export const VS_TLO = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;
// tło studyjne: papier fotograficzny w chłodnym granacie, poświata lampy tła za głową (lekko z boku), winieta w rogach
export const FS_TLO = `varying vec2 vP;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 q = vP * 0.5 + 0.5;
  float d = length((q - vec2(0.42, 0.66)) / vec2(0.62, 0.7));
  vec3 a = vec3(0.262, 0.388, 0.506), b = vec3(0.078, 0.125, 0.18), c = vec3(0.03, 0.05, 0.08);
  vec3 k = mix(a, b, smoothstep(0.0, 1.0, d)); k = mix(k, c, smoothstep(0.9, 1.6, length(vP * vec2(0.9, 1.0))));
  k += (h(q * 512.0) - 0.5) * 0.012; // ziarno: bez pasów gradientu w JPEG
  gl_FragColor = vec4(k, 1.0); }`;

// ————————————————————————————— scena —————————————————————————————
interface Silnik {
  renderer: THREE.WebGLRenderer; scena: THREE.Scene; kamera: THREE.PerspectiveCamera; geo: THREE.BufferGeometry; pos: Float32Array; nor: Float32Array;
  matSkora: THREE.ShaderMaterial; matOko: THREE.ShaderMaterial; okulary: THREE.Group[]; kolczyki: THREE.Mesh[]; kok: THREE.Mesh; glowa: THREE.Mesh; opaski: Map<string, { mesh: THREE.Mesh; pos: Float32Array; base: Float32Array; sk: Uint16Array; nV: number }>; fryzury: Map<string, FryzuraSiatka>; matWlosy: THREE.ShaderMaterial;
  kosz: KoszulkaSiatka;
}
let silnik: Silnik | null = null;
let brakWebGL = false;
let sonda: boolean | null = null; // wynik próby WebGL2 — raz na sesję (każda próba to nowy kontekst; na iOS limit kontekstów jest mały)
// Odporność (iOS Safari/PWA): kontekst portretów bywa odbierany (limit kontekstów, mecz 3D, aplikacja w tle). Nieudana budowa
// renderera nie wyłącza już portretów 3D na całą sesję — ponawiamy z rosnącą przerwą; dopiero seria porażek wyłącza je do restartu.
let bledyBudowy = 0, budowaPo = 0, utraty = 0;
const BLEDY_MAX = 8;
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function webglDostepny(): boolean {
  if (brakWebGL) return false;
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  if (silnik) return true;
  if (sonda != null) return sonda;
  sonda = webgl2Dostepny(); // wspólna próba (sondaWebgl.ts)
  if (!sonda) brakWebGL = true;
  return sonda;
}
/** Stan silnika portretów (diagnostyka/testy): utracone konteksty, nieudane budowy, czy wyłączony. */
export function stanPortretow3d() { return { utraty, bledyBudowy, wylaczone: brakWebGL, silnik: !!silnik, kolejka: kolejka.length }; }

export const SWIATLA = { klucz: new THREE.Vector3(-1.4, 0.9, 0.75), wypel: new THREE.Vector3(1.3, -0.1, 0.9), kontra: new THREE.Vector3(1.0, 0.6, -1.1), kontra2: new THREE.Vector3(-1.1, 0.4, -1.0) };
function uniSwiatla() { return { uKlucz: { value: SWIATLA.klucz }, uWypel: { value: SWIATLA.wypel }, uKontra: { value: SWIATLA.kontra }, uKontra2: { value: SWIATLA.kontra2 } }; }

function tekstura(url: string): THREE.Texture {
  const t = new THREE.Texture(); const im = new Image();
  im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url;
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}
let teksturyGotowe: Promise<void> | null = null;
let texA: THREE.Texture | null = null, texB: THREE.Texture | null = null;
function laduj(): Promise<void> {
  if (teksturyGotowe) return teksturyGotowe;
  teksturyGotowe = Promise.all([GLOWA_TEX_A, GLOWA_TEX_B].map((u) => new Promise<THREE.Texture>((ok, nie) => {
    const t = new THREE.Texture(); const im = new Image();
    im.onload = () => { const gotowe = () => { t.image = im; t.needsUpdate = true; ok(t); }; if (typeof im.decode === "function") im.decode().then(gotowe, gotowe); else gotowe(); };
    im.onerror = () => nie(new Error("tekstura głowy")); im.src = u;
    t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  }))).then(([a, b]) => { texA = a; texB = b; }, (e) => { teksturyGotowe = null; throw e; }); // bez skóry nie renderujemy (pusta głowa)
  return teksturyGotowe;
}
void tekstura;

/** Materiał skóry głowy (do użycia także poza portretem). */
export function materialSkory(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: FS_SKORA, side: THREE.DoubleSide,
    uniforms: {
      tA: { value: texA }, tB: { value: texB }, uSkora: { value: new THREE.Color() }, uWlosy: { value: new THREE.Color() }, uOpaska: { value: new THREE.Color() },
      uWiek: { value: 25 }, uWzSiw: { value: 0 }, uSiwizna: { value: 0 }, uRum: { value: 0.3 }, uOpal: { value: 0 }, uPiegi: { value: 0 }, uPlamy: { value: 0 }, uZmarszczki: { value: 0 },
      uWory: { value: 0 }, uZiarno: { value: 0 }, uCien: { value: 0 }, uMakijaz: { value: 0 }, uObciecie: { value: -1 },
      uFr: { value: new THREE.Vector4() }, uLin: { value: new THREE.Vector4() }, uZar: { value: new THREE.Vector4() }, uBrwi: { value: new THREE.Vector4() }, uBrwiPrz: { value: 0.01 }, uBrwiLos: { value: 0 },
      uPiep: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uBlizna: { value: new THREE.Vector4() },
      uStarz: { value: new THREE.Vector4() }, uStarz2: { value: new THREE.Vector4() },
      ...uniSwiatla(),
    },
  });
}

function zbuduj(): Silnik | null {
  if (silnik) { if (!silnik.renderer.getContext().isContextLost()) return silnik; zwolnijSilnik(); }
  if (!webglDostepny() || !texA?.image || !texB?.image) return null;
  if (teraz() < budowaPo) return null; // po utracie kontekstu / nieudanej budowie — chwila przerwy (nie walczymy z meczem 3D)
  try {
    const d = daneGlowy();
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = ROZMIAR_PORTRETU;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" });
    renderer.setPixelRatio(1); renderer.setSize(ROZMIAR_PORTRETU, ROZMIAR_PORTRETU, false); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    if (renderer.getContext().isContextLost()) throw new Error("kontekst portretów utracony przy starcie");
    // utrata kontekstu (iOS: limit kontekstów, mecz 3D, aplikacja w tle): zwalniamy silnik, następny portret zbuduje nowy po przerwie;
    // portrety w kolejce czekają (render na utraconym kontekście dałby pusty obraz)
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (zwolnioneRecznie.has(renderer)) return; utraty++; budowaPo = teraz() + 1500; if (silnik?.renderer === renderer) zwolnijSilnik(); });
    const scena = new THREE.Scene();
    const tlo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VS_TLO, fragmentShader: FS_TLO, depthWrite: false, depthTest: false }));
    tlo.frustumCulled = false; tlo.renderOrder = -1; tlo.name = "tlo"; scena.add(tlo);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(d.base); const nor = new Float32Array(d.nV * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("uv", new THREE.BufferAttribute(d.uv, 2)); geo.setAttribute("aRest", new THREE.BufferAttribute(d.base, 3));
    geo.setIndex(new THREE.BufferAttribute(d.idx, 1));
    d.grupy.forEach(([s, c], i) => geo.addGroup(s, c, i));
    const matSkora = materialSkory();
    const matOko = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_OKO, uniforms: { uTeczowka: { value: new THREE.Color() }, uZiarno: { value: 0 }, ...uniSwiatla() } });
    const matZeby = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_PROSTY, uniforms: { uKolor: { value: new THREE.Color(0.86, 0.82, 0.74) }, ...uniSwiatla() } });
    const matJezyk = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_PROSTY, uniforms: { uKolor: { value: new THREE.Color(0.62, 0.3, 0.3) }, ...uniSwiatla() } });
    const glowa = new THREE.Mesh(geo, [matSkora, matOko, matZeby, matJezyk]); glowa.frustumCulled = false; scena.add(glowa);
    // kok (fryzura 6) — półkula z tym samym materiałem (pozycja spoczynkowa w strefie włosów)
    const kg = new THREE.SphereGeometry(0.026, 16, 12); kg.translate(0, 0.085, -0.155);
    kg.setAttribute("aRest", (kg.getAttribute("position") as THREE.BufferAttribute).clone());
    const kok = new THREE.Mesh(kg, matSkora); kok.visible = false; scena.add(kok);
    // światła dla zwykłych materiałów (okulary, kolczyki)
    const sw = (k: THREE.Vector3, c: number, i: number) => { const l = new THREE.DirectionalLight(c, i); l.position.copy(k); scena.add(l); };
    sw(SWIATLA.klucz, 0xfff0e0, 2.4); sw(SWIATLA.wypel, 0xcfd8ff, 0.5); sw(SWIATLA.kontra, 0xe0e8ff, 1.2); scena.add(new THREE.HemisphereLight(0x8899aa, 0x332822, 0.6));
    const okulary = [1, 2, 3].map((s) => zbudujOkulary(s));
    for (const o of okulary) { o.visible = false; scena.add(o); }
    const kolczyki = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0019, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8d8e0, metalness: 1, roughness: 0.25 })); m.visible = false; scena.add(m); return m; });
    const kamera = new THREE.PerspectiveCamera(17, 1, 0.1, 5);
    const matWlosy = new THREE.ShaderMaterial({ vertexShader: VS_WLOSY, fragmentShader: FS_WLOSY, side: THREE.DoubleSide, alphaToCoverage: true,
      // kolor zastępowany (pokrycie robi alpha-to-coverage), alfa sumowana: na tle zostaje 1 (JPEG bez ciemnych obwódek), w trybie bez tła = alfa włosów
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { tW: { value: null }, uKol: { value: new THREE.Color() }, uSiw: { value: 0 }, uZiarno: { value: 0 }, uObciecie: { value: -1 }, ...uniSwiatla() } });
    const kosz = zbudujKoszulke(d); scena.add(kosz.mesh);
    silnik = { renderer, scena, kamera, geo, pos, nor, matSkora, matOko, okulary, kolczyki, kok, glowa, opaski: new Map(), fryzury: new Map(), matWlosy, kosz };
    bledyBudowy = 0;
    return silnik;
  } catch {
    bledyBudowy++; budowaPo = teraz() + Math.min(30000, 1000 * 2 ** bledyBudowy);
    if (bledyBudowy >= BLEDY_MAX) brakWebGL = true; // GPU naprawdę niedostępne — zostaje pula portretów
    return null;
  }
}

interface KoszulkaSiatka { mesh: THREE.Mesh; geo: THREE.BufferGeometry; pos: Float32Array; nor: Float32Array; v: Uint32Array; mat: THREE.ShaderMaterial; plotno: HTMLCanvasElement; tex: THREE.CanvasTexture; klucz: string; /** tekstura rękawów (malujRekawy) i jej włącznik */ texR: THREE.CanvasTexture; rekGot: { value: number } }
const kolY = (x: number, y: number, z: number) => { void y; const k = Math.atan2(x, z + 0.075); return -0.168 + 0.03 * (1 - Math.cos(k)) * 0.5 - 0.008 * Math.exp(-k * k * 9); };
/** Koszulka portretu: trójkąty skóry poniżej dekoltu (z zapasem na wycięcie V), własne wierzchołki (odsuwane po normalnej przy każdym renderze). */
function zbudujKoszulke(d: GlowaDane): KoszulkaSiatka {
  const B = d.base, nSk = d.grupy[0][1];
  const mapa = new Map<number, number>(); const vs: number[] = []; const ind: number[] = [];
  for (let t = 0; t < nSk; t += 3) {
    const a = d.idx[t], b = d.idx[t + 1], c = d.idx[t + 2];
    if (![a, b, c].some((v) => B[v * 3 + 1] < kolY(B[v * 3], B[v * 3 + 1], B[v * 3 + 2]) + 0.012)) continue;
    for (const v of [a, b, c]) { let j = mapa.get(v); if (j == null) { j = vs.length; mapa.set(v, j); vs.push(v); } ind.push(j); }
  }
  const v = Uint32Array.from(vs), n = v.length;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), rest = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) rest[i * 3 + k] = B[v[i] * 3 + k];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute("aRest", new THREE.BufferAttribute(rest, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  geo.setIndex(n > 65535 ? new THREE.BufferAttribute(Uint32Array.from(ind), 1) : new THREE.BufferAttribute(Uint16Array.from(ind), 1));
  const plotno = document.createElement("canvas"); plotno.width = plotno.height = 4;
  const tex = new THREE.CanvasTexture(plotno); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  const splot = new THREE.Texture(); splot.wrapS = splot.wrapT = THREE.RepeatWrapping; splot.colorSpace = THREE.NoColorSpace;
  const im = new Image(); im.onload = () => { splot.image = im; splot.needsUpdate = true; }; im.src = TK_KOSZULKA_N;
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS_KOSZULKA, side: THREE.DoubleSide,
    uniforms: { tWzor: { value: tex }, tSplot: { value: splot }, uKol: { value: 0 }, uKolP: { value: new THREE.Vector4() }, uKolQ: { value: new THREE.Vector4() }, uKolC: { value: new THREE.Color() }, uKolC2: { value: new THREE.Color() }, uKolC3: { value: new THREE.Color() }, uKolC4: { value: new THREE.Color() }, uDY: { value: 1.73 }, ...uniSwiatla() } });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false;
  // rękawy jak w meczu: osobna tekstura (naszywka rozgrywek, sponsor rękawa, opaska kapitana) — ten sam GLSL co model piłkarza
  const pR = document.createElement("canvas"); pR.width = pR.height = 4;
  const texR = new THREE.CanvasTexture(pR); texR.colorSpace = THREE.NoColorSpace; texR.anisotropy = 4; const rekGot = { value: 0 };
  wlaczRekawy(mat, texR, rekGot, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
  return { mesh, geo, pos, nor, v, mat, plotno, tex, klucz: "", texR, rekGot };
}
/** Ustawia koszulkę portretu za głową (pozycje po morfach + grubość materiału). */
function ulozKoszulke(k: KoszulkaSiatka, pos: Float32Array, nor: Float32Array) {
  const d = daneGlowy(), B = d.base;
  for (let i = 0; i < k.v.length; i++) {
    const v = k.v[i] * 3; const yk = kolY(B[v], B[v + 1], B[v + 2]); const dy = B[v + 1] - yk;
    // grubość: 4 mm, przy kołnierzu prążek odstaje do 7 mm (szyja „wchodzi” w kołnierz), wyżej nad dekoltem schodzi do skóry
    const off = 0.004 + 0.003 * Math.exp(-(((dy + 0.008) / 0.008) ** 2)) - Math.max(0, dy) * 0.25;
    for (let j = 0; j < 3; j++) { k.pos[i * 3 + j] = pos[v + j] + nor[v + j] * off; k.nor[i * 3 + j] = nor[v + j]; }
  }
  (k.geo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (k.geo.getAttribute("normal") as THREE.BufferAttribute).needsUpdate = true;
}

/** Okulary (oprawki + szkła) w skali głowy portretowej — także dla modeli w scenach 3D (twarzModelu.ts). */
export function zbudujOkulary(styl: number): THREE.Group {
  const g = new THREE.Group();
  // tarcza ok. 50 mm, mostek 18 mm, oprawka 1,2 mm (metal) albo 2,2 mm (tworzywo) — dawniej prostokąt z ramką 3,2 mm wyglądał jak z kreskówki
  const w = styl === 3 ? 0.052 : styl === 2 ? 0.05 : 0.049, h = styl === 3 ? 0.034 : styl === 2 ? 0.04 : 0.039, wyk = styl === 3 ? 3.4 : styl === 2 ? 2.7 : 2.4, gr = styl === 1 ? 0.0012 : 0.0022;
  /** obrys szkła: zaokrąglony trapez węższy u dołu, od strony nosa bardziej ścięty (`sx` — strona) */
  const ksz = (ww: number, hh: number, sx: number, dy = 0) => new THREE.Shape(Array.from({ length: 44 }, (_, q) => { const t = (q / 44) * Math.PI * 2, c = Math.cos(t), u = Math.sin(t), y = Math.sign(u) * Math.pow(Math.abs(u), 2 / wyk) * hh / 2, x = Math.sign(c) * Math.pow(Math.abs(c), 2 / wyk) * ww / 2, k = 0.5 - y / hh; return new THREE.Vector2(x * (1 - (x * sx < 0 ? 0.17 : 0.07) * k), y + dy); }));
  const mat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: styl === 1 ? 0.9 : 0.1, roughness: styl === 1 ? 0.3 : 0.45 });
  const szk = new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 0.05, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, envMapIntensity: 0.35 }); // szkło tylko odbija: biaława szyba w słońcu zakrywała oczy jak mleko (JL1)
  for (const sx of [-1, 1]) {
    const zew = ksz(w + gr * 2, h + gr * 2.3, sx, gr * 0.15); zew.holes.push(ksz(w, h, sx) as unknown as THREE.Path);
    const ram = new THREE.Mesh(new THREE.ExtrudeGeometry(zew, { depth: styl === 1 ? 0.0009 : 0.0024, bevelEnabled: true, bevelThickness: gr * 0.22, bevelSize: gr * 0.2, bevelOffset: -gr * 0.2, bevelSegments: 2, curveSegments: 1 }), mat); ram.position.x = sx * 0.031; ram.userData.przod = true; g.add(ram);
    const sz = new THREE.Mesh(new THREE.ShapeGeometry(ksz(w, h, sx), 1), szk); sz.position.set(sx * 0.031, 0, 0.001); sz.userData.przod = sz.userData.szklo = true; g.add(sz);
    // grafika 4K: zawias poza oprawką i zausznik rozchylony do ucha, z zagięciem za małżowiną (prosty zausznik chował się w skroni)
    const odc = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, gx: number, gy: number) => { const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), b = new THREE.Mesh(new THREE.BoxGeometry(gx, gy, d.length()), mat); b.position.set(sx * (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(sx * d.x, d.y, d.z).normalize()); g.add(b); };
    const xk = 0.031 + w / 2, yk = h * 0.25; odc(xk - gr * 0.2, yk, 0.001, 0.0605, yk, -0.0015, gr * 1.1, gr * 1.6); odc(0.0605, yk, -0.0015, 0.0695, yk - 0.002, -0.094, gr * 0.9, gr * 1.5); odc(0.0695, yk - 0.002, -0.094, 0.069, yk - 0.028, -0.11, gr * 0.9, gr * 1.4);
  }
  const xm = 0.031 - w / 2 + 0.0012, ym = h * 0.2, most = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-xm, ym, 0.001), new THREE.Vector3(0, ym + 0.0055, 0.0035), new THREE.Vector3(xm, ym, 0.001)), 10, gr * 0.62, 7), mat); most.userData.przod = true; g.add(most); // mostek łukiem nad nosem
  g.userData.mat = mat; g.userData.zawiasY = h * 0.25;
  return g;
}

const zwolnioneRecznie = new WeakSet<THREE.WebGLRenderer>(); // własne zwolnienie (bezczynność) to nie utrata kontekstu
export function zwolnijSilnik() {
  if (!silnik) return;
  const s = silnik; silnik = null; zwolnioneRecznie.add(s.renderer);
  try { s.scena.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; if (mm) (Array.isArray(mm) ? mm : [mm]).forEach((x) => x.dispose()); }); } catch { /* nic */ }
  try { s.renderer.dispose(); s.renderer.forceContextLoss(); } catch { /* nic */ }
  // three.js zostawia swój wpis „dispose” na wspólnych teksturach, a wpis trzyma zamknięty silnik: bez wyczyszczenia zostawały z nim sceny i fryzury (ok. 19 MB na mecz)
  s.scena.clear(); s.fryzury.clear(); s.opaski.clear();
}

/** Ustawia geometrię (morfy + objętość włosów/brody) w podanych tablicach. Używane przez portret. */
export function ulozGlowe(p: ParametryTwarzy, pos: Float32Array, nor: Float32Array) {
  const d = daneGlowy(); pos.set(d.base);
  for (const [k, w] of Object.entries(p.morfy)) {
    if (!w || ZASTAPIONE.has(k)) continue; const m = d.morfy.get(k); if (!m) continue;
    const I = m.i, D = m.d;
    for (let j = 0; j < I.length; j++) { const v = I[j] * 3; pos[v] += D[j * 3] * w; pos[v + 1] += D[j * 3 + 1] * w; pos[v + 2] += D[j * 3 + 2] * w; }
  }
  ksztaltPortretu(d.base, p.morfy, pos, d.nBaza); // żuchwa, wargi i nos według miar ludzi, jak na postaci 3D
  // objętość fryzury i brody (wypchnięcie wzdłuż normalnej)
  const grubosc = p.fryzura3d ? 0.0012 : ([0.0035, 0.0012, 0.009, 0, 0.022, 0.02, 0.007, 0.011][p.fryzura] ?? 0.006) * (p.fryzura === 2 || p.fryzura === 7 ? 0.6 + p.dlugosc * 0.25 : 1);
  const broda = p.zarost === 3 ? 0.004 + p.zarostDl * 0.008 : p.zarost === 2 ? 0.0015 + p.zarostDl * 0.002 : 0;
  const nb = d.nBaza, B = d.base, nSk = d.grupy[0][1];
  const ruszone = new Uint8Array(d.nV); for (let t = 0; t < nSk; t++) ruszone[d.idx[t]] = 1;
  for (let i = 0; i < d.nV; i++) {
    if (!ruszone[i]) continue;
    const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
    let off = 0;
    if (grubosc > 0) { const m = maskaWlosow(x, y, z, p); if (m > 0) { const gora = st(-0.3, 0.6, Math.asin((y - C[1]) / Math.hypot(x - C[0], y - C[1], z - C[2]))); off += m * grubosc * (p.fryzura === 2 ? 0.25 + 0.75 * gora * gora : p.fryzura === 0 ? 0.6 + 0.4 * gora : 0.7 + 0.3 * gora) * (p.fryzura === 4 || p.fryzura === 5 ? 0.85 + 0.3 * Math.sin(x * 400) * Math.sin(z * 380 + y * 300) : 1); } }
    if (broda > 0 && z > -0.075) off += maskaBrody(x, y, z) * broda * st(1.0, 1.4, Math.hypot(x / 0.028, (y + 0.071) / 0.011));
    if (off) { pos[i * 3] += nb[i * 3] * off; pos[i * 3 + 1] += nb[i * 3 + 1] * off; pos[i * 3 + 2] += nb[i * 3 + 2] * off; }
  }
  normalne(pos, d.idx, d.kanon, nor, nSk);
  // normalne oczu/zębów osobno (zamknięte bryły)
  const tmp = new Float32Array(nor.length); normalne(pos, d.idx.subarray(nSk), d.kanon, tmp);
  for (let i = 0; i < d.nV; i++) if (!ruszone[i]) { nor[i * 3] = tmp[i * 3]; nor[i * 3 + 1] = tmp[i * 3 + 1]; nor[i * 3 + 2] = tmp[i * 3 + 2]; }
}

/** Ustawia uniformy materiału skóry według parametrów osoby. */
export function ustawMaterialSkory(m: THREE.ShaderMaterial, p: ParametryTwarzy) {
  const u = m.uniforms;
  u.tA.value = texA; u.tB.value = texB;
  (u.uSkora.value as THREE.Color).setRGB(p.skora[0], p.skora[1], p.skora[2]);
  (u.uWlosy.value as THREE.Color).setRGB(...barwaWlosow3D(p.wlosy));
  (u.uOpaska.value as THREE.Color).setRGB(p.kolorOpaski[0], p.kolorOpaski[1], p.kolorOpaski[2]);
  u.uWiek.value = p.wiek; u.uWzSiw.value = p.wzorSiwienia ?? 0; u.uSiwizna.value = p.siwizna; u.uRum.value = p.rumieniec; u.uOpal.value = p.opalenizna; u.uPiegi.value = p.piegi; u.uPlamy.value = p.plamy;
  u.uMakijaz.value = p.plec === "K" && !p.dziecko ? 0.35 + p.ziarno * 0.5 : 0;
  u.uZmarszczki.value = p.zmarszczki; u.uWory.value = p.wory; u.uZiarno.value = p.ziarno;
  { const a = p.starzenie, z = p.zmarszczki; // generator starzenia (starsze parametry bez pola — przybliżenie z dawnych wartości)
    (u.uStarz.value as THREE.Vector4).set(a?.siwZarostu ?? Math.min(1, p.siwizna * 1.25), a?.siwBrwi ?? p.siwizna * 0.55, a?.czolo ?? z * 0.7, a?.kurze ?? z * 0.6);
    (u.uStarz2.value as THREE.Vector4).set(a?.bruzdy ?? z * 0.7, a?.lwia ?? z * 0.4, a?.usta ?? z * 0.2, a?.szyja ?? z * 0.4); }
  (u.uFr.value as THREE.Vector4).set(p.fryzura, p.dlugosc, p.gestosc, p.boki);
  (u.uLin.value as THREE.Vector4).set(p.linia, p.zakola, p.lysina, 0); // 2.1.13: opaska — siatka materiału (siatkaOpaskiGlowy), nie farba na skórze (dawny biały pas przez czoło)
  (u.uZar.value as THREE.Vector4).set(p.zarost, p.zarostDl, p.zarostCien, p.gladko ? 1 : 0);
  (u.uBrwi.value as THREE.Vector4).set(p.brwiGrub, p.brwiLuk, p.brwiKat, p.brwiGest); u.uBrwiPrz.value = p.brwiPrzerwa; u.uBrwiLos.value = Math.abs(Math.sin((p.ziarno + 7 * 0.137) * 12989.8) * 43758.5453) % 1; // ta sama liczba osoby co uTwO.w na postaci 3D
  const R = losowyZ(p.ziarno);
  (u.uPiep.value as THREE.Vector4[]).forEach((v, i) => {
    if (i >= p.pieprzyki) { v.set(0, 0, 0, 0); return; }
    const x = (R() * 2 - 1) * 0.06, y = -0.1 + R() * 0.17, z = 0.035 - Math.abs(x) * 0.9 - Math.max(0, y - 0.03) * 0.2 - Math.max(0, -y - 0.08) * 0.4;
    v.set(x, y, z, 0.0012 + R() * 0.0012);
  });
  const bl = p.blizna;
  (u.uBlizna.value as THREE.Vector4).set(...((bl === 1 ? [0.036, 0.02, 1.2, 0.008] : bl === 2 ? [-0.045, -0.04, 0.5, 0.01] : bl === 4 ? [0.008, -0.11, 0.2, 0.007] : [0, 0, 0, 0]) as [number, number, number, number]));
}
function losowyZ(z: number) { let a = Math.floor(z * 1e6) >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; }

function srodek(pos: Float32Array, ids: number[]): THREE.Vector3 { const v = new THREE.Vector3(); for (const i of ids) v.add(new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])); return v.multiplyScalar(1 / Math.max(1, ids.length)); }

/** Renderuje portret osoby i zwraca dataURL (JPEG). Synchronicznie (render + odczyt w jednym zadaniu) — narzędzia i testy;
 *  kolejka portretów idzie przez renderujBezBlokady (odczyt dopiero, gdy GPU skończy). */
function renderuj(o: OsobaTwarzy, bezStrojuOk = false, widok?: WidokGlowy): string | null {
  const k = kadr(o, bezStrojuOk, widok); return k ? odczyt(k) : null;
}
/** P19: render w jednym zadaniu, odczyt (readPixels + kodowanie) w następnym, po płocie GPU — pierwszy portret na pulpicie nie
 *  zatrzymuje gry na czas rysowania przez GPU (programowy WebGL / słaby telefon: 1–2 s w jednym zadaniu). */
async function renderujBezBlokady(o: OsobaTwarzy, bezStrojuOk: boolean, czas: { ms: number }): Promise<string | null> {
  let t = performance.now();
  const k = kadr(o, bezStrojuOk); czas.ms += performance.now() - t;
  if (!k) return null;
  await poGpu(k.gl);
  t = performance.now();
  try { return silnik === k.s ? odczyt(k) : null; } finally { czas.ms += performance.now() - t; } // silnik zwolniony w międzyczasie — bez obrazu
}
interface Kadr { s: Silnik; gl: WebGLRenderingContext | WebGL2RenderingContext; bez: boolean; rozm: number; png: boolean }
/** Ustawia scenę pod osobę i wysyła render do GPU (bez odczytu). null — silnik/zasoby niegotowe albo render się nie udał. */
function kadr(o: OsobaTwarzy, bezStrojuOk = false, widok?: WidokGlowy): Kadr | null {
  const s = zbuduj(); if (!s) return null;
  const gl = s.renderer.getContext(); if (gl.isContextLost()) return null;
  const p = wyrazistaTwarz(parametryTwarzy(o), twarzZmierzona(o)); // AW1: te same rysy co na postaci 3D
  for (const [n, d] of [["usta_gorna", 0.35], ["usta_dolna", 0.35]] as const) p.morfy[n] = (p.morfy[n] ?? 0) + d; // wargi głowy portretu są z natury węższe i nie mają domknięcia ust postaci 3D
  ulozGlowe(p, s.pos, s.nor);
  (s.geo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (s.geo.getAttribute("normal") as THREE.BufferAttribute).needsUpdate = true;
  ustawMaterialSkory(s.matSkora, p);
  (s.matOko.uniforms.uTeczowka.value as THREE.Color).setRGB(Math.min(1, p.oczy[0] * 1.35), Math.min(1, p.oczy[1] * 1.35), Math.min(1, p.oczy[2] * 1.35)); s.matOko.uniforms.uZiarno.value = p.ziarno;
  const d = daneGlowy();
  const oL = srodek(s.pos, d.oczy[0]), oP = srodek(s.pos, d.oczy[1]);
  s.okulary.forEach((g, i) => {
    g.visible = p.okulary === i + 1; if (!g.visible) return;
    const c = oL.clone().add(oP).multiplyScalar(0.5); g.position.set(c.x, c.y - 0.002, c.z + 0.026);
    const sk = oL.distanceTo(oP) / 0.0586; g.scale.set(sk, 1, 1);
    (g.userData.mat as THREE.MeshStandardMaterial).color.setRGB(p.kolorOkularow[0], p.kolorOkularow[1], p.kolorOkularow[2]);
  });
  s.kolczyki.forEach((k, i) => { k.visible = p.kolczyk > i; if (!k.visible) return; const v = d.plat[i]; k.position.set(s.pos[v * 3] + (i ? -0.002 : 0.002), s.pos[v * 3 + 1] - 0.003, s.pos[v * 3 + 2] + 0.002); });
  s.kok.visible = p.fryzura === 6 && !p.fryzura3d;
  // 2.1.13: opaska na włosy — pas materiału na czaszce (wlosy/karty.siatkaOpaskiGlowy, ta sama siatka co w scenach), podąża za morfami
  for (const o of s.opaski.values()) o.mesh.visible = false;
  if (p.opaska > 0) {
    const ro = p.rodzajOpaski ?? "opaska"; let op = s.opaski.get(ro);
    if (!op) {
      const so = siatkaOpaskiGlowy({ base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] }, ro, 1);
      const geo = new THREE.BufferGeometry(), pos = new Float32Array(so.base);
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.BufferAttribute(so.uv, 2)); geo.setIndex(new THREE.BufferAttribute(so.idx, 1));
      const mesh = new THREE.Mesh(geo, materialOpaskiGlowy(ro)); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.name = "opaskaGlowy"; s.scena.add(mesh);
      op = { mesh, pos, base: so.base, sk: so.sk, nV: so.nV }; s.opaski.set(ro, op);
    }
    const B = d.base, P = s.pos;
    for (let i = 0; i < op.nV; i++) { const k = op.sk[i] * 3; for (let j = 0; j < 3; j++) op.pos[i * 3 + j] = P[k + j] + (op.base[i * 3 + j] - B[k + j]); }
    (op.mesh.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; op.mesh.geometry.computeVertexNormals();
    (op.mesh.material as THREE.MeshStandardMaterial).color.setRGB(p.kolorOpaski[0], p.kolorOpaski[1], p.kolorOpaski[2], THREE.SRGBColorSpace); op.mesh.visible = true;
    ustawLogoOpaskiGlowy(op.mesh.material as THREE.Material, p.markaOpaski); // 2.1.14: logo marki butów z umowy osobistej
  }
  // fryzura 3D (karty włosów z alfą) — podąża za morfami głowy przez najbliższy wierzchołek skóry
  for (const f of s.fryzury.values()) f.mesh.visible = false;
  if (p.fryzura3d) {
    const f = fryzura(s, p);
    if (f && !f.tex.image) return null; // tekstura fryzury jeszcze się dekoduje — bez niej głowa byłaby łysa/z dziurami
    if (f) {
      const B = d.base, P = s.pos, fp = f.pos, vol = 0.94 + p.ziarno * 0.18;
      for (let i = 0; i < f.nV; i++) { const k = f.sk[i] * 3; for (let j = 0; j < 3; j++) fp[i * 3 + j] = P[k + j] + (f.base[i * 3 + j] - B[k + j]) * vol; }
      (f.geo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; f.geo.computeVertexNormals();
      f.mesh.visible = true; s.matWlosy.uniforms.tW.value = f.tex;
      const sw = p.siwizna; (s.matWlosy.uniforms.uKol.value as THREE.Color).setRGB(...barwaWlosow3D(p.wlosy)); s.matWlosy.uniforms.uSiw.value = sw; s.matWlosy.uniforms.uZiarno.value = p.ziarno;
    }
  }
  // koszulka (portret z tłem): projekt stroju przygotowany wcześniej (przygotujStroj — płótno z nadrukami)
  const bezTla = !!o.przezroczyste, popiersie = bezTla && !!o.popiersie; // popiersie: bez tła, ale w koszulce (karta strzelca TV)
  const ks = s.kosz; ks.mesh.visible = false;
  if (!bezTla || popiersie) {
    const pr = projekty.get(kluczStrojuPortretu(o));
    if (!pr && !bezStrojuOk) return null; // projekt koszulki niegotowy — ponowienie (przygotujStroj) zamiast gołych ramion
    if (pr) {
      ulozKoszulke(ks, s.pos, s.nor);
      if (ks.klucz !== pr.klucz) { ks.tex.image = pr.plotno; ks.tex.needsUpdate = true; if (pr.rekawy) { ks.texR.image = pr.rekawy; ks.texR.needsUpdate = true; } ks.klucz = pr.klucz; }
      ks.rekGot.value = pr.rekawy ? 1 : 0;
      const kp = parametryKolnierza3d(pr.kolnierzKod, pr.kolnierz, pr.kolorKolnierza), u = ks.mat.uniforms; // kołnierz (#1155)
      u.uKol.value = kp.typ; (u.uKolP.value as THREE.Vector4).fromArray(kp.P); (u.uKolQ.value as THREE.Vector4).fromArray(kp.Q);
      (u.uKolC.value as THREE.Color).set(kp.c1); (u.uKolC2.value as THREE.Color).set(kp.c2); (u.uKolC3.value as THREE.Color).set(kp.c3); (u.uKolC4.value as THREE.Color).set(kp.c4);
      ks.mesh.visible = true;
    }
  }
  // kamera: lekko z boku, w górze kadru czubek głowy, na dole ramiona w koszulce z kołnierzem
  ustawKamerePortretu(s.kamera, widok?.obrot ?? p.odchylenie, bezTla && !popiersie, widok?.pochylenie ?? 0);
  // tryb bez tła (zdjęcie drużyny): przezroczyste tło, obcięta szyja (bez gołych ramion), PNG/WebP z alfą
  const bez = bezTla;
  const tlo = s.scena.getObjectByName("tlo"); if (tlo) tlo.visible = !bez;
  const ob = bez && !popiersie ? -0.142 : -1; s.matSkora.uniforms.uObciecie.value = ob; s.matWlosy.uniforms.uObciecie.value = bez && !popiersie ? -0.16 : -1;
  s.renderer.setClearColor(0x000000, 0);
  const rozm = widok?.rozmiar ?? ROZMIAR_PORTRETU;
  if (rozm !== ROZMIAR_PORTRETU) s.renderer.setSize(rozm, rozm, false);
  try { s.renderer.render(s.scena, s.kamera); } catch { if (rozm !== ROZMIAR_PORTRETU) s.renderer.setSize(ROZMIAR_PORTRETU, ROZMIAR_PORTRETU, false); return null; }
  return { s, gl, bez, rozm, png: !!widok?.png };
}
/** Odczyt wyrenderowanej klatki (bufor zachowany: preserveDrawingBuffer) — kontrola głowy i kodowanie do dataURL. */
function odczyt({ s, gl, bez, rozm, png }: Kadr): string | null {
  try {
    // kontrola: kontekst nie zginął w trakcie, a w obszarze głowy jest głowa (nie samo tło / czerń / przezroczystość)
    if (gl.isContextLost() || (rozm === ROZMIAR_PORTRETU && !renderZGlowa(gl, bez))) return null;
    const c = s.renderer.domElement;
    const u = png ? c.toDataURL("image/png") : !bez ? c.toDataURL("image/jpeg", 0.86) : (() => { const w = c.toDataURL("image/webp", 0.86); return w.startsWith("data:image/webp") ? w : c.toDataURL("image/png"); })();
    return /^data:image\/(jpeg|webp|png);base64,/.test(u) && u.length > 2000 ? u : null;
  } catch { return null; } finally { if (rozm !== ROZMIAR_PORTRETU) s.renderer.setSize(ROZMIAR_PORTRETU, ROZMIAR_PORTRETU, false); }
}

/** Łatka 1.17.1 (skaner twarzy): widok głowy — kąt obrotu (rad, + = w prawo kadru), pochylenie kamery (rad), rozmiar w px. */
export interface WidokGlowy { obrot?: number; pochylenie?: number; rozmiar?: number; /** PNG bez strat (tester dopasowania) */ png?: boolean }
/** Kamera portretu (ta sama dla portretów, podglądu obrotowego skanera i testera dopasowania — tester liczy z niej promienie). */
export function ustawKamerePortretu(k: THREE.PerspectiveCamera, obrot: number, bezTla: boolean, pochylenie = 0) {
  const cel = new THREE.Vector3(0, bezTla ? -0.036 : -0.062, -0.04), odl = bezTla ? 1.04 : 1.2;
  const r = Math.cos(pochylenie) * odl;
  k.position.set(cel.x + Math.sin(obrot) * r, cel.y + 0.035 + Math.sin(pochylenie) * odl, cel.z + Math.cos(obrot) * r); k.lookAt(cel); k.updateMatrixWorld();
}
/** Łatka 1.17.1: render głowy pod zadanym kątem (podgląd obrotowy skanera twarzy, tester dopasowania). Bez kolejki i pamięci. */
export async function glowa3dWidok(o: OsobaTwarzy, widok: WidokGlowy): Promise<string | null> {
  await laduj(); await ladujFryzury(); await przygotujStroj(o); await przygotujLogoOpaski(o); await poKolejce();
  return renderuj(norm(o), true, widok);
}

/** Czy w obszarze głowy (środek kadru) wyrenderowała się głowa: utracony kontekst daje zera, brak siatki/tekstur — samo
 *  granatowe tło (portret) albo przezroczystość (tryb bez tła). Takiego obrazu nie zapisujemy (pamięć, IndexedDB). */
const bufPikseli = new Uint8Array(ROZMIAR_PORTRETU * ROZMIAR_PORTRETU * 4);
export function ocenaGlowy(px: Uint8Array, W: number, H: number, bezTla: boolean): number {
  // obszar głowy w kadrze (y od góry): x 34–66 %, y 20–56 % — czoło, oczy, nos, policzki (także przy odchyleniu głowy)
  const x0 = Math.round(W * 0.34), x1 = Math.round(W * 0.66), y0 = Math.round(H * 0.2), y1 = Math.round(H * 0.56);
  let glowa = 0, n = 0;
  for (let y = y0; y < y1; y += 2) {
    const r0 = (H - 1 - y) * W; // readPixels: wiersze od dołu
    for (let x = x0; x < x1; x += 2) {
      const i = (r0 + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3]; n++;
      if (bezTla) { if (a > 128) glowa++; continue; }
      // tło portretu: granat (b wyraźnie > r); skóra i włosy: r ≥ b lub szarości; czerń (pusty bufor) to nie głowa
      if (b <= r + 14 && r + g + b > 36) glowa++;
    }
  }
  return n ? glowa / n : 0;
}
function renderZGlowa(gl: WebGLRenderingContext | WebGL2RenderingContext, bezTla: boolean): boolean {
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  if (!W || !H || W * H * 4 > bufPikseli.length) return false;
  try { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bufPikseli); } catch { return false; }
  if (gl.getError() === gl.CONTEXT_LOST_WEBGL || gl.isContextLost()) return false;
  return ocenaGlowy(bufPikseli, W, H, bezTla) >= 0.55;
}

// ————————————————————————————— fryzury 3D —————————————————————————————
// (v14) karty włosów generowane proceduralnie na skórze głowy (wlosy/karty.ts) z atlasem pasm rysowanym na płótnie (wlosy/tekstura.ts)
// zamiast gotowych proxy MakeHuman (wlosy3d.ts, ~0,5 MB): miękka linia włosów bez „czepka”, więcej fryzur, 0 bajtów w paczce.
interface FryzuraSiatka { nV: number; base: Float32Array; pos: Float32Array; sk: Uint16Array; geo: THREE.BufferGeometry; mesh: THREE.Mesh; tex: THREE.Texture }
const pamiecKart = new Map<string, KartyWlosow>(); /** po meczu: karty włosów kilkudziesięciu osób nie czekają w pamięci */ export const zapomnijKarty = (): void => pamiecKart.clear();
/** Klucz siatki kart: styl + to, co zmienia korzenie (linia włosów, zakola, łysina, gęstość, długość) + ziarno osoby. */
export function kluczKart(p: ParametryTwarzy, lod = 1): string {
  return `${p.fryzura3d}|${p.linia.toFixed(3)}|${p.zakola.toFixed(2)}|${p.lysina.toFixed(2)}|${p.gestosc.toFixed(2)}|${p.dlugosc.toFixed(2)}|${p.ziarno.toFixed(4)}|${lod}|${p.opaska > 0 ? "op" : ""}${p.szalik ? "sz" : ""}${p.kibic ? "k" : ""}`;
}
/** Karty fryzury osoby (pamięć podręczna) — portret i modele w scenach 3D (wlosyModelu.ts). null — fryzura malowana. */
export function kartyOsoby(p: ParametryTwarzy, lod = 1): KartyWlosow | null {
  if (!jestStylemKart(p.fryzura3d)) return null;
  const k = kluczKart(p, lod); const z = pamiecKart.get(k); if (z) return z;
  const d = daneGlowy();
  const dlug = p.fryzura >= 10 ? 1 : p.fryzura === 7 || p.fryzura === 2 ? 0.75 + p.dlugosc * 0.15 : 1;
  const w = kartyWlosow({ base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] }, p.fryzura3d,
    { maska: (x, y, z) => maskaWlosow(x, y, z, p), ziarno: p.ziarno, gestosc: p.gestosc, dlugosc: dlug, lod, opaska: p.opaska > 0 });
  pamiecKart.set(k, w); if (pamiecKart.size > 48) pamiecKart.delete(pamiecKart.keys().next().value as string);
  return w;
}
let texFrotki: THREE.CanvasTexture | null | undefined;
/** 2.1.13: faktura frotki/opaski na włosy (prążki materiału + drobne pętelki) — wspólna dla portretu i modeli w scenach. */
export function teksturaOpaskiGlowy(): THREE.CanvasTexture | null {
  if (texFrotki !== undefined) return texFrotki;
  if (typeof document === "undefined") return (texFrotki = null);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 64; const x = cv.getContext("2d"); if (!x) return (texFrotki = null);
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 512; i += 4) { x.fillStyle = `rgba(0,0,0,${i % 8 ? 0.1 : 0.2})`; x.fillRect(i, 0, 2, 64); } // prążki wzdłuż obwodu
  let z = 2113; const r = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.25)"; x.beginPath(); x.arc(r() * 512, r() * 64, 0.6 + r() * 0.9, 0, 6.283); x.fill(); } // pętelki frotte
  x.fillStyle = "rgba(0,0,0,0.18)"; x.fillRect(0, 0, 512, 3); x.fillRect(0, 61, 512, 3); // obszyte brzegi
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (texFrotki = t);
}
/** Materiał opaski na włosy (kolor ustawiany na osobę). 2.1.14: logo marki butów z osobistej umowy na środku czoła (UV siatki
 *  wlosy/karty.siatkaOpaskiGlowy: u = 0,5 — przód, v — w poprzek pasa) — ta sama tekstura napisu marki co na opaskach ochraniaczy
 *  i frotkach (teksturaNapisuMarki), nadruk biały na ciemnej opasce, grafitowy na jasnej, ostre krawędzie (próg alfy + fwidth). */
export function materialOpaskiGlowy(rodzaj: "frotka" | "opaska", lekka = false): THREE.MeshStandardMaterial | THREE.MeshLambertMaterial {
  const map = teksturaOpaskiGlowy() ?? undefined;
  const m = lekka ? new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map, roughness: rodzaj === "frotka" ? 0.95 : 0.6, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  // szerokość logo w u: wysokość nadruku 62% pasa (frotka 2·0,07 rad, opaska 70% tego) × proporcja napisu / obwód (na wys. opaski)
  const U = { uLogoG: { value: teksturaNapisuMarki(null) }, uLogoGOn: { value: 0 }, uLogoGW: { value: (0.62 * 0.14 * (rodzaj === "frotka" ? 1 : 0.7) * PROPORCJA_NAPISU_MARKI) / (2 * Math.PI * 0.93) } };
  m.userData.logoOpaski = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vUvOpG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvUvOpG = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vUvOpG; uniform sampler2D uLogoG; uniform float uLogoGOn; uniform float uLogoGW;")
      .replace("#include <map_fragment>", `#include <map_fragment>
if (uLogoGOn > 0.5) {
  vec2 lu = vec2((vUvOpG.x - 0.5) / uLogoGW + 0.5, (vUvOpG.y - 0.5) / 0.62 + 0.5);
  if (lu.x > 0.0 && lu.x < 1.0 && lu.y > 0.0 && lu.y < 1.0) {
    float al = texture2D(uLogoG, lu).a, e = max(fwidth(al), 0.02);
    float jas = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    diffuseColor.rgb = mix(diffuseColor.rgb, jas > 0.45 ? vec3(0.07) : vec3(0.96), smoothstep(0.5 - e, 0.5 + e, al));
  }
}`);
  };
  m.customProgramCacheKey = () => `opaskaGlowy2114${lekka ? "L" : ""}`;
  oznaczTSL(m, "opaskaGlowy", U); // port WebGPU: portyPostaci.opaskaGlowy (te same uniformy)
  m.name = "OpaskaGlowy"; return m;
}
/** 2.1.14: logo marki butów (umowa osobista) na opasce na włosy — null: bez nadruku. */
export function ustawLogoOpaskiGlowy(m: THREE.Material, marka: string | null): void {
  const U = m.userData.logoOpaski as { uLogoG: { value: THREE.Texture }; uLogoGOn: { value: number } } | undefined; if (!U) return;
  U.uLogoG.value = teksturaNapisuMarki(marka); U.uLogoGOn.value = marka ? 1 : 0;
}
/** 2.1.14: przed renderem portretu — tekstura logo marki opaski wczytana (portret zapisuje się raz, z logo). */
async function przygotujLogoOpaski(o: OsobaTwarzy): Promise<void> {
  try { const p = parametryTwarzy(o); if (p.opaska > 0 && p.markaOpaski) { teksturaNapisuMarki(p.markaOpaski); await logaGotowe(); } } catch { /* bez logo */ }
}
let texAtlasu: THREE.Texture | null = null;
/** Tekstura atlasu pasm (wspólna dla portretów). */
export function teksturaWlosow(): THREE.Texture | null {
  if (texAtlasu) return texAtlasu;
  const c = atlasWlosow(); if (!c) return null;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  texAtlasu = t; return t;
}
function fryzura(s: Silnik, p: ParametryTwarzy): FryzuraSiatka | null {
  const k = kluczKart(p); const f0 = s.fryzury.get(k); if (f0) return f0;
  const w = kartyOsoby(p); const tex = teksturaWlosow(); if (!w || !tex || !w.nV) return null;
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(w.base);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute("uv", new THREE.BufferAttribute(w.uv, 2));
  geo.setAttribute("aRest", new THREE.BufferAttribute(w.base, 3)); geo.setAttribute("aD", new THREE.BufferAttribute(w.dist, 1)); geo.setAttribute("aT", new THREE.BufferAttribute(w.tan, 3));
  geo.setIndex(new THREE.BufferAttribute(w.idx, 1));
  const mesh = new THREE.Mesh(geo, s.matWlosy); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; s.scena.add(mesh);
  const f: FryzuraSiatka = { nV: w.nV, base: w.base, pos, sk: w.sk, geo, mesh, tex };
  s.fryzury.set(k, f);
  if (s.fryzury.size > 12) { const [k0, f1] = s.fryzury.entries().next().value as [string, FryzuraSiatka]; s.fryzury.delete(k0); s.scena.remove(f1.mesh); f1.geo.dispose(); }
  return f;
}
/** Atlas pasm przed renderem (płótno rysowane synchronicznie — bez pobierania). */
function ladujFryzury(): Promise<void> { teksturaWlosow(); return Promise.resolve(); }

// ————————————————————————————— strój na portrecie —————————————————————————————
const projekty = new Map<string, { klucz: string; plotno: HTMLCanvasElement; rekawy: HTMLCanvasElement | null; dodatek: string; kolnierz: string; kolnierzKod?: string; kolorKolnierza: string }>();
export function kluczStrojuPortretu(o: OsobaTwarzy): string { const k = o.stroj; return k ? `${k.baza}|${k.dodatek}|${k.wzor ?? ""}|${k.sponsor ?? ""}|${k.herb ? k.herb.length + k.herb.slice(-24) : ""}|${(k.naszywki?.prawy ?? []).map((n) => n.uri.length + n.uri.slice(-16)).join(",")}|${k.opaska ? k.opaska.kolor + k.opaska.napis : ""}|${k.wyglad ? JSON.stringify(k.wyglad.rekawy ?? {}) : ""}|${k.kolnierz ?? ""}|${k.wyglad?.kolorKolnierza ?? ""}` : "brak"; }
/** Komplet osoby na portrecie (barwy, wzór, herb, sponsor, kołnierz, naszywki) jako projekt stroju; bez danych — zielona treningowa. */
export function projektStrojuPortretu(o: OsobaTwarzy) {
  const st = o.stroj ?? { baza: "#1f7a43", dodatek: "#ffffff", wzor: "jednolity" };
  return projektZOpcji({ baza: st.baza, dodatek: st.dodatek, wzor: st.wzor ?? "jednolity", herb: st.herb ?? null, sponsorzy: st.sponsor ? { piers: st.sponsor } : undefined, kolnierz: "kolnierz" in st ? st.kolnierz : undefined,
    naszywki: "naszywki" in st ? st.naszywki : undefined, opaski: "opaska" in st && st.opaska ? { kapitan: st.opaska } : undefined, wyglad: "wyglad" in st ? st.wyglad : undefined });
}
/** Płótno projektu koszulki dla portretu (asynchronicznie: obrazy herbu i logo sponsora). Domyślnie — zielona treningowa. */
async function przygotujStroj(o: OsobaTwarzy): Promise<void> {
  if (o.przezroczyste && !o.popiersie) return;
  const k = kluczStrojuPortretu(o); if (projekty.has(k)) return;
  const p = projektStrojuPortretu(o);
  const plotno = document.createElement("canvas");
  // rękawy jak w meczu: projekt bez rzutu rękawów + osobna tekstura rękawów (malujRekawy → wlaczRekawy w shaderze koszulki)
  let rekawy: HTMLCanvasElement | null = document.createElement("canvas");
  try { await Promise.all([malujProjekt(p, 512, plotno, { rekawy: "osobno" }), malujRekawy(p, 256, rekawy, { staly: true })]); } // pamięć: do 64 portretów
  catch { rekawy = null; await malujProjekt(p, 512, plotno); } // zapas: rękawy w rzucie projektu
  // tylko górny wiersz (koszulka) — portret nie pokazuje spodenek
  const c2 = document.createElement("canvas"); c2.width = plotno.width; c2.height = plotno.height / 2; c2.getContext("2d")!.drawImage(plotno, 0, 0);
  projekty.set(k, { klucz: k, plotno: c2, rekawy, dodatek: p.dodatek,
    kolnierz: p.kolnierzKod || ("kolnierz" in st && st.kolnierz) ? p.kolnierz : kolnierzStroju(p.baza, p.dodatek, false), kolnierzKod: p.kolnierzKod, kolorKolnierza: p.wyglad?.kolorKolnierza ?? p.dodatek });
  // pamięć: każdy projekt to ~1 MB płócien — na iOS (limit pamięci karty PWA) trzymamy mniej i od razu zwalniamy bufory
  while (projekty.size > LIMIT_PROJEKTOW) {
    const stary = projekty.keys().next().value as string;
    const pr = projekty.get(stary); projekty.delete(stary);
    if (pr) { pr.plotno.width = pr.plotno.height = 0; if (pr.rekawy) pr.rekawy.width = pr.rekawy.height = 0; }
  }
  plotno.width = plotno.height = 0; // pełny projekt już skopiowany do c2
}
// iOS/iPadOS (iPadOS 13+ przedstawia się jako „Macintosh” z ekranem dotykowym) — limit pamięci karty Safari/PWA
const IOS_PORTRETY = typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent ?? "") || (/Macintosh/.test(navigator.userAgent ?? "") && (navigator.maxTouchPoints ?? 0) > 1));
const LIMIT_PROJEKTOW = IOS_PORTRETY ? 16 : 64;

// ————————————————————————————— kolejka i pamięć —————————————————————————————
const PAMIEC_MAX = IOS_PORTRETY ? 200 : 500, IDB_MAX = 4000; // RAM: dataURL JPEG 256² ≈ 20–30 KB (×2 w UTF-16) — na iOS ok. 10 MB zamiast 25 MB
const pamiec = new Map<string, string>();
const oczekujace = new Map<string, Promise<string | null>>();
const kolejka: { k: string; o: OsobaTwarzy; ok: (s: string | null) => void; proby?: number; /** awatar chwilowo się nie udał — dawny portret bez zapisu na dysk */ zapas?: boolean; bezAwatara?: boolean; /** lekki portret na czas czekania już próbowany */ szybki?: boolean }[] = [];
// 2.3.0 (BL3): awatar z postaci 3D liczy się ok. sekundy, a lista ma ich kilkanaście. Obrazek na ekranie dostaje od razu lekki portret tej samej osoby (dawny silnik, kilka ms; bez zapisu), potem awatar.
// Kolejność: to, co widać (trener pierwszy), dalej od najbliższych ekranu.
export interface CzekaNaPortret { /** lekki portret tej samej osoby, zanim zrobi się awatar */ szybki?: (u: string) => void; /** ile px obrazek ma do ekranu: 0 — widać go teraz, null — nie wiadomo */ odEkranu?: () => number | null; /** czy ekran jeszcze jest otwarty — zamknięty nie rusza pracy z kolejki */ potrzebny?: () => boolean }
const czekajacy = new Map<string, Set<CzekaNaPortret>>();
const odEkranu = (k: string): number => { let d = Infinity; for (const c of czekajacy.get(k) ?? []) { const v = c.odEkranu?.(); if (v != null) d = Math.min(d, v); } return d === Infinity ? 1 /* bez miejsca na ekranie: zaraz po widocznych */ : d; };
const NA_ZAPAS: CzekaNaPortret = {}; // zlecenie bez ekranu: zawsze potrzebne
/** Portrety ekranu, który gracz zamknął, schodzą z kolejki: skład liczył się dalej i trzymał kartę graficzną, gdy na ekranie była już tabela. Przy powrocie zlecą się od nowa (gotowe są w pamięci). */
function wyrzucNiepotrzebne(): void { for (let i = kolejka.length - 1; i >= 0; i--) { const z = kolejka[i], s = czekajacy.get(z.k); if (!s || [...s].some((c) => c.potrzebny?.() ?? true)) continue; kolejka.splice(i, 1); z.ok(null); } }
/** Następne zlecenie na początek kolejki. */
function ustawKolejnosc(): void { if (kolejka.length < 2) return; let naj = 0, b = Infinity; kolejka.forEach((z, i) => { const w = Math.min(1e6, odEkranu(z.k)) - (z.o.rola === "trener" ? 0.5 : 0) + i * 1e-4; if (w < b) { b = w; naj = i; } }); if (naj) kolejka.unshift(kolejka.splice(naj, 1)[0]); }
/** Najlżejsze telefony mają na stałe dawny portret — zapisany osobno, żeby po zmianie jakości grafiki nie udawał awatara. */
const kluczZapisu = (o: OsobaTwarzy): string => kluczPortretu(o) + (profilAktywny().profil === "slaby" ? "|lekki" : "");
// AW1: awatar = postać z boiska. Trzy porażki z rzędu (brak modelu, pamięci GPU) — do końca sesji dawny portret; najsłabsze telefony zawsze dawny.
let bledyAwatara = 0;
// 2.3.0: także iPhone/iPad (w 2.2.1 wyłączone — po każdym awatarze zostawało na karcie ok. 10 MB i telefon zamykał grę; teraz 100 awatarów zajmuje tyle co 5: obraz3d/portret.posprzataj)
const awatarMozliwy = (o: OsobaTwarzy) => bledyAwatara < 3 && profilAktywny().profil !== "slaby" && !(o.popiersie && wstrzymane()) /* karta strzelca w trakcie meczu: drugi kontekst z pełną postacią zaciąłby grę */;
async function awatar(o: OsobaTwarzy): Promise<string | null> { try { const u = await Promise.race([(await import("../obraz3d/portret")).awatarZPostaci(norm(o)), new Promise<null>((ok) => setTimeout(() => ok(null), 45000))]) /* zawieszona praca nie zatrzymuje kolejki */; bledyAwatara = u ? 0 : bledyAwatara + 1; return u; } catch (e) { console.warn("[awatar] z postaci się nie udał — dawny portret", e); bledyAwatara++; return null; } }
/** Tekstury, fryzura i strój dawnego portretu (zapas) — wczytywane dopiero, gdy są potrzebne. */
const dawnyGotowy = (o: OsobaTwarzy): Promise<unknown> => laduj().then(ladujFryzury).then(() => przygotujStroj(o).catch(() => undefined)).then(() => przygotujLogoOpaski(o)).catch(() => undefined);
const PRZERWY_PONOWIEN = [700, 2000, 5000, 12000, 25000]; // ms — potem portret z puli (Twarz.tsx ponowi jeszcze później)
/** Portrety zrobione w trakcie meczu na iPhonie są lekkie: po meczu schodzą z pamięci i przy następnym pokazaniu osoba dostaje awatar. */
const lekkieWMeczu = new Set<string>(); naKoniecMeczu(() => { for (const k of lekkieWMeczu) pamiec.delete(k); lekkieWMeczu.clear(); });
let bezczynnosc: ReturnType<typeof setTimeout> | null = null;
/** Bez portretów do zrobienia przez 20 s — oddajemy kontekst WebGL (na iOS miejsce dla meczu 3D i innych scen). 2.3.0: gdy lekki portret tylko poprzedza awatara — po 4 s. */
function planujZwolnienie() {
  if (bezczynnosc) clearTimeout(bezczynnosc);
  bezczynnosc = setTimeout(() => { bezczynnosc = null; if (!kolejka.length) zwolnijSilnik(); }, meczTrzymaKarte() ? 400 : profilAktywny().profil === "slaby" ? 20000 : 4000);
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && !kolejka.length) zwolnijSilnik(); });
let zaplanowane = false, wstrzymanoRecznie = false, sprawdzonoScene = 0, scenaOtwarta = false;

/** Wstrzymanie renderów portretów (np. na czas meczu 3D). Kolejka czeka, aż zostanie wznowiona. */
export function wstrzymajPortrety3d(tak: boolean) { wstrzymanoRecznie = tak; if (!tak) planuj(); }
function wstrzymane(): boolean {
  if (wstrzymanoRecznie) return true;
  const t = Date.now();
  if (t - sprawdzonoScene > 700) { // inna duża scena WebGL na ekranie (mecz 3D, stadion) → nie konkurujemy o GPU
    sprawdzonoScene = t; scenaOtwarta = false;
    try { document.querySelectorAll("canvas").forEach((c) => { const r = c.getBoundingClientRect(); if (r.width * r.height > 300 * 250 && r.bottom > 0 && r.top < window.innerHeight) scenaOtwarta = true; }); } catch { /* nic */ }
  }
  return scenaOtwarta;
}
function planuj() { if (zaplanowane || pracuje || !kolejka.length) return; zaplanowane = true; (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : (f: () => void) => setTimeout(f, 16))(() => { void petla(); }); }
// P19: obieg kolejki jest asynchroniczny — render jednego portretu, oddanie wątku do czasu, aż GPU skończy (płot), dopiero odczyt.
// W czasie odczytu nikt inny nie rysuje na silniku (pracuje / zajety): narzędzia (glowa3dWidok, portret3dTeraz) czekają.
let pracuje = false, zajety: Promise<void> | null = null;
/** Ile portretów czeka na odczyt z pamięci telefonu; czy właśnie pokazano zapisane z poprzedniej wersji. Liczenie nowych rusza, gdy wszystkie zapisane są już na ekranie: pierwszy awatar zajmował wątek i cały skład pojawiał się dopiero po kilku sekundach. */
let wCzytaniu = 0, swiezeStare = false; const poNamalowaniu = (): Promise<void> => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
async function petla() {
  zaplanowane = false;
  if (wstrzymanoRecznie) { setTimeout(planuj, 800); return; }
  if (wCzytaniu > 0) { setTimeout(planuj, 25); return; }
  if (swiezeStare) { swiezeStare = false; if (typeof requestAnimationFrame !== "undefined") { zaplanowane = true; await poNamalowaniu(); zaplanowane = false; } }
  if (scenaStartuje()) { setTimeout(planuj, 250); return; } // 2.1.23: scena 3D na ekranie dopiero startuje — portrety po jej pierwszych klatkach
  // obok sceny 3D (rozmowa, konferencja, szatnia) portrety renderują się powoli, po jednym — zamiast czekać do zamknięcia sceny
  // (wcześniej przy rozmowie zostawał portret zastępczy z puli, niepodobny do postaci 3D)
  const wolno = wstrzymane();
  pracuje = true; let zwolnij = () => {}; zajety = new Promise<void>((ok) => { zwolnij = ok; });
  try {
    const czas = { ms: 0 }; // tylko praca w wątku (render + odczyt), bez czekania na GPU
    while (kolejka.length && czas.ms < (wolno ? 1 : 12)) {
      wyrzucNiepotrzebne(); if (!kolejka.length) break; ustawKolejnosc(); const pusty = wolno ? undefined : kolejka.find((z) => !z.szybki && !z.bezAwatara && awatarMozliwy(z.o) && odEkranu(z.k) === 0);
      if (pusty) { pusty.szybki = true; await dawnyGotowy(pusty.o); if (!silnik) { await chwilaBezczynnosci(300); zbuduj(); } let u: string | null = null; try { u = silnik ? await renderujBezBlokady(pusty.o, true, czas) : null; } catch { /* zostaje sylwetka */ } if (u) for (const c of czekajacy.get(pusty.k) ?? []) c.szybki?.(u); continue; }
      // AW1: najpierw awatar z tej samej postaci 3D co na boisku (obraz3d/portret.ts); dawny portret z własną głową — tylko zapas
      if (!kolejka[0].bezAwatara && meczTrzymaKarte() && awatarMozliwy(kolejka[0].o)) { const z = kolejka[0]; z.zapas = z.bezAwatara = true; lekkieWMeczu.add(z.k); }
      if (!kolejka[0].bezAwatara && awatarMozliwy(kolejka[0].o)) {
        const z = kolejka.shift()!, t0 = teraz(); await chwilaBezczynnosci(600); const w = await awatar(z.o); czas.ms += Math.max(4, (teraz() - t0) * 0.05);
        if (w) { zapamietaj(z.k, w); void idbZapisz(z.k, w); z.ok(w); continue; }
        z.zapas = z.bezAwatara = true; await dawnyGotowy(z.o); kolejka.unshift(z);
      }
      if (!texA?.image || !texB?.image) await dawnyGotowy(kolejka[0].o);
      if (!silnik && texA?.image && texB?.image) { await chwilaBezczynnosci(1500); const s0 = silnik ?? zbuduj(); if (!s0) break; continue; } // 2.1.8: bez rozgrzej() — kompilacja całej sceny w tle (sekundy GPU) trafiała na wejście w Skład/Klub; shadery kompilują się przy pierwszym portrecie, tylko potrzebne (jak 2.1.7)
      const z = kolejka.shift()!;
      let wynik: string | null = null; try { wynik = await renderujBezBlokady(z.o, (z.proby ?? 0) >= 2, czas); } catch { wynik = null; }
      if (wynik) { zapamietaj(z.k, wynik); if (!z.zapas) void idbZapisz(z.k, wynik); /* chwilowy zapas nie zostaje na stałe — po ponownym uruchomieniu osoba dostanie awatar z postaci */ z.ok(wynik); continue; }
      // pusty/niepełny render (utracony kontekst, niegotowe zasoby, brak kontekstu) — NIE zapisujemy; ponowienie po przerwie
      const proba = z.proby ?? 0;
      if (brakWebGL || proba >= PRZERWY_PONOWIEN.length) { z.ok(null); continue; }
      setTimeout(() => {
        Promise.all([laduj(), ladujFryzury(), przygotujStroj(z.o)]).catch(() => undefined)
          .then(() => { kolejka.push({ ...z, proby: proba + 1 }); planuj(); });
      }, Math.max(PRZERWY_PONOWIEN[proba], budowaPo - teraz()));
      if (!silnik) break; // bez kontekstu reszta kolejki i tak by się nie udała — czeka na następny obieg
    }
  } finally { pracuje = false; zajety = null; zwolnij(); }
  if (!kolejka.length) planujZwolnienie();
  if (!silnik && kolejka.length && (kolejka[0].bezAwatara || !awatarMozliwy(kolejka[0].o))) { setTimeout(planuj, Math.max(400, budowaPo - teraz())); return; }
  if (wolno) { if (kolejka.length) setTimeout(planuj, 350); return; }
  planuj();
}
/** Narzędzia rysujące poza kolejką czekają, aż kolejka odczyta swój portret (wspólny bufor klatki). */
async function poKolejce(): Promise<void> { while (zajety) await zajety; }
function zapamietaj(k: string, v: string) { if (pamiec.has(k)) pamiec.delete(k); pamiec.set(k, v); if (pamiec.size > PAMIEC_MAX) pamiec.delete(pamiec.keys().next().value as string); }

let baza: Promise<IDBDatabase | null> | null = null;
export const BAZA_PORTRETOW = "dziewiatka-portrety3d-v4"; // v4: fryzury z kart włosów (WERSJA 14); v3: // v3: wygląd v13 (styl w czasie, tusza, siwa broda) — stare portrety do przerysowania
function idb(): Promise<IDBDatabase | null> {
  if (baza) return baza;
  baza = new Promise((ok) => {
    try {
      if (typeof indexedDB === "undefined") return ok(null);
      // v2: portrety zapisane przed kontrolą pikseli bywały puste (utracony kontekst WebGL) — stara baza jest usuwana, a portrety
      // renderują się od nowa (po aktualizacji gracz od razu widzi poprawne twarze, bez czyszczenia danych)
      // v3: zmiana wyglądu (twarzParametry WERSJA 13) — poprzednia baza usuwana w całości (zamiast tysięcy martwych wpisów z kluczem v12)
      for (const stara of ["dziewiatka-portrety3d", "dziewiatka-portrety3d-v2", "dziewiatka-portrety3d-v3"]) { try { indexedDB.deleteDatabase(stara); } catch { /* nic */ } }
      const r = indexedDB.open(BAZA_PORTRETOW, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore("p"); s.createIndex("t", "t"); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return baza;
}
function idbCzytaj(k: string): Promise<string | null> {
  return idb().then((db) => new Promise((ok) => {
    if (!db) return ok(null);
    try { const r = db.transaction("p", "readonly").objectStore("p").get(k); r.onsuccess = () => ok((r.result as { d?: string } | undefined)?.d ?? null); r.onerror = () => ok(null); } catch { ok(null); }
  }));
}
let zapisy = 0;
function idbZapisz(k: string, d: string): Promise<void> {
  return idb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction("p", "readwrite"); const s = tx.objectStore("p"); s.put({ d, t: Date.now() }, k);
      if (++zapisy % 100 === 0) { // przycinanie: najstarsze wpisy ponad limit
        const c = s.count(); c.onsuccess = () => { let nadmiar = c.result - IDB_MAX; if (nadmiar <= 0) return; nadmiar += 400;
          const kur = s.index("t").openCursor(); kur.onsuccess = () => { const cur = kur.result; if (!cur || nadmiar-- <= 0) return; cur.delete(); cur.continue(); }; };
      }
    } catch { /* pełna pamięć — trudno */ }
  });
}

/** Portret z pamięci RAM (synchronicznie) — bez migania przy ponownym wyświetleniu. */
export function portret3dZPamieci(o: OsobaTwarzy): string | null { return pamiec.get(kluczZapisu(norm(o))) ?? null; }
function norm(o: OsobaTwarzy): OsobaTwarzy { const n = o.nastroj ?? 0; return { ...o, wiek: o.wiek != null ? Math.round(o.wiek) : undefined, nastroj: n > 0.35 ? 0.6 : n < -0.35 ? -0.6 : 0 }; }

/** Klucz tej samej osoby w poprzedniej wersji wyglądu (twarzParametry.WERSJA). */
export const kluczPoprzedni = (k: string): string => k.replace(/^v(\d+)/, (_x, n: string) => `v${+n - 1}`);
/** Portret 3D osoby (dataURL JPEG 256×256 z tłem). null, gdy brak WebGL lub render się nie powiódł. */
export function portret3d(osoba: OsobaTwarzy, czeka?: CzekaNaPortret): Promise<string | null> {
  const o = norm(osoba); const k = kluczZapisu(o);
  const m = pamiec.get(k); if (m) return Promise.resolve(m);
  { let s = czekajacy.get(k); if (!s) czekajacy.set(k, (s = new Set())); s.add(czeka ?? NA_ZAPAS); }
  const w = oczekujace.get(k); if (w) return w;
  if (!webglDostepny()) { czekajacy.delete(k); return Promise.resolve(null); }
  wCzytaniu++; const pr = idbCzytaj(k).then(async (z) => {
    // 2.4.0: po zmianie wersji wyglądu awatar zapisany przez poprzednią wersję gry widać od razu, zanim zrobi się nowy — lista nie czeka na lekki portret ani na sylwetki
    let stary: string | null = null; try { stary = z ? null : await idbCzytaj(kluczPoprzedni(k)); } finally { wCzytaniu--; }
    if (z) { zapamietaj(k, z); return z; }
    if (stary) { swiezeStare = true; for (const c of czekajacy.get(k) ?? []) c.szybki?.(stary); }
    if (!awatarMozliwy(o)) await dawnyGotowy(o);
    return new Promise<string | null>((ok) => { kolejka.push({ k, o, ok, ...(stary ? { szybki: true } : {}) }); planuj(); });
  }).catch(() => null).finally(() => { oczekujace.delete(k); czekajacy.delete(k); });
  oczekujace.set(k, pr);
  return pr;
}

/** Do testów/arkuszy: render bez kolejki i pamięci. */
export async function portret3dTeraz(o: OsobaTwarzy, dawny = false): Promise<string | null> { if (!dawny && awatarMozliwy({ ...o, popiersie: false })) { const u = await awatar(o); if (u) return u; } await laduj(); await ladujFryzury(); await przygotujStroj(o); await przygotujLogoOpaski(o); await poKolejce(); return renderuj(norm(o)); }
