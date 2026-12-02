// Materiały generatora otoczenia: elewacje rysowane PROCEDURALNIE w shaderze (bez tekstur — okna, firanki, ramy, cokoły,
// cegła, deski, blacha falista, bramy garaży i remiz, witryny sklepów), śnieg na powierzchniach zwróconych do góry,
// mokre (ciemniejsze) nawierzchnie po deszczu, świecące wieczorem/nocą okna, witryny i oprawy latarni.
// Jeden program cieniowania dla wszystkich brył (budynki, płoty, latarnie, słupy, auta) → mało przełączeń stanu na telefonie.
import * as THREE from "three";

export interface UniformyOtoczenia { uOkna: { value: number }; uSnieg: { value: number }; uMokro: { value: number }; uCiemno: { value: number } }
export const noweUniformy = (): UniformyOtoczenia => ({ uOkna: { value: 0 }, uSnieg: { value: 0 }, uMokro: { value: 0 }, uCiemno: { value: 0 } });

/** Rodzaje wzorów (aF.x = rodzaj + ziarno/1000·0,99): 1–19 elewacje, 20–25 płoty, 30/32 oprawy (sód/LED), 31 karoseria (kolor instancji). */
export const RZ = { latarniaSod: 30, karoseria: 31, latarniaLed: 32, sztachety: 20, siatka: 21, przesla: 22, panel: 23, deski: 24, poziome: 25 } as const;

const GLSL_WSPOLNE = /* glsl */ `
uniform float uOkna; uniform float uSnieg; uniform float uMokro; uniform float uCiemno;
flat varying vec4 vF; varying vec2 vU; varying vec3 vNw;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

function elewacja(): string {
  return /* glsl */ `
vec3 emis = vec3(0.0);
int rz = int(floor(vF.x + 0.001)); float zr = floor(fract(vF.x) * 997.0 + 0.5) / 997.0;
#ifdef PLOT
{
  float uc = vU.x, v = vU.y, top = vF.z;
  if (rz == 20) { float f = fract(uc / 0.13); bool rygiel = abs(v - 0.25) < 0.045 || abs(v - (top - 0.3)) < 0.045; float szpic = (top - v) / 0.09; if (!rygiel && f > 0.62) discard; if (!rygiel && v > top - 0.09 && abs(f / 0.62 * 2.0 - 1.0) > szpic) discard; diffuseColor.rgb *= 0.9 + 0.12 * h21(vec2(floor(uc / 0.13), zr)); }
  else if (rz == 21) { float a = fract((uc + v) / 0.07), b = fract((uc - v) / 0.07); if (a > 0.16 && b > 0.16 && v < top - 0.04) discard; }
  else if (rz == 22) { float f = fract(uc / 0.12); bool r = abs(v - 0.12) < 0.03 || abs(v - (top - 0.12)) < 0.03 || v > top - 0.03; if (!r && f > 0.18) discard; }
  else if (rz == 23) { float f = fract(uc / 0.2), g = fract(v / 0.2); bool fald = abs(v - top * 0.35) < 0.07; if (f > 0.05 && g > 0.06 && !fald) discard; }
  else if (rz == 24) { if (fract(v / 0.19) > 0.74) discard; diffuseColor.rgb *= 0.88 + 0.14 * h21(vec2(floor(v / 0.19), floor(uc / 3.0) + zr)); }
  else if (rz == 25) { if (fract(v / 0.12) > 0.78) discard; }
}
#else
if (rz >= 1 && rz <= 19) {
  float mw = vF.y, pi = vF.z, nn = vF.w, uc = vU.x, v = vU.y;
  float u2 = uc + (mod(nn, 2.0) > 0.5 ? 0.5 * mw : 0.0);
  float cx = floor(u2 / mw), lx = fract(u2 / mw), fl = floor(v / pi), ly = fract(v / pi);
  float wn = step(abs(uc), nn * mw * 0.5 + 0.01) * step(0.5, nn);
  float ww = 0.42, y0 = 0.32, y1 = 0.76, rama = 0.07; vec3 kRama = zr < 0.6 ? vec3(0.95) : zr < 0.85 ? vec3(0.32, 0.22, 0.15) : vec3(0.22, 0.23, 0.24);
  bool firanki = true, okno = true; float kWzor = 1.0;
  // faktura ściany
  if (rz == 10 || rz == 15) { float row = floor(v / 0.075), off = mod(row, 2.0) * 0.125, br = fract((uc + off) / 0.25);
    bool spoina = fract(v / 0.075) < 0.14 || br < 0.05; diffuseColor.rgb *= spoina ? 1.35 : 0.9 + 0.18 * h21(vec2(floor((uc + off) / 0.25), row)); }
  if (rz == 9) { kWzor = 0.88 + 0.1 * step(0.12, fract(v / 0.17)); }
  else if (rz == 12) { float d = floor(uc / 0.26); kWzor = (0.84 + 0.16 * h21(vec2(d, zr))) * (fract(uc / 0.26) < 0.07 ? 0.6 : 1.0); okno = false;
    if (abs(uc) < 1.9 && v < 3.4) kWzor *= abs(uc) > 1.75 || v > 3.25 ? 0.55 : 0.8; }
  else if (rz == 10) { ww = 0.36; y0 = 0.25; y1 = 0.78; }
  else if (rz == 5) { kWzor = 0.93 + 0.07 * sin(uc * 20.94); okno = false;
    if (v > 3.0 && v < 3.9) { diffuseColor.rgb = mix(vec3(0.2, 0.26, 0.32), vec3(0.5, 0.6, 0.68), fract(v)); if (fract(uc / 1.25) < 0.05) diffuseColor.rgb = vec3(0.7); kWzor = 1.0; }
    if (abs(uc) < 2.4 && v < 4.2) { kWzor = 0.75 + 0.05 * step(0.5, fract(v / 0.3)); } }
  else if (rz == 7) { okno = false; if (abs(lx - 0.5) < 0.42 && v < 2.1) { vec3 kd[5] = vec3[5](vec3(0.42, 0.3, 0.2), vec3(0.3, 0.42, 0.3), vec3(0.3, 0.36, 0.48), vec3(0.55, 0.55, 0.52), vec3(0.75, 0.74, 0.7));
      diffuseColor.rgb = kd[int(h21(vec2(cx, zr)) * 4.99)] * (0.9 + 0.1 * step(0.5, fract(v / 0.16))); } }
  else if (rz == 8) { if (v < 3.7) { okno = false; if (abs(lx - 0.5) < 0.37 && wn > 0.5) diffuseColor.rgb = (zr < 0.78 ? vec3(0.66, 0.16, 0.13) : vec3(0.36, 0.26, 0.2)) * (0.9 + 0.1 * step(0.5, fract(v / 0.35))) * (abs(lx - 0.5) > 0.35 ? 0.6 : 1.0); }
    else { ww = 0.3; y0 = 0.25; y1 = 0.75; } }
  else if (rz == 2) { ww = 0.5; y0 = 0.3; y1 = 0.79; if (fract(u2 / mw) < 0.012 || ly < 0.018) kWzor = 0.82; }
  else if (rz == 3) { ww = 0.36; y0 = 0.22; y1 = 0.82; if (ly < 0.05 && fl > 0.5) kWzor = 1.12; if (ly > y1 && ly < y1 + 0.05 && abs(lx - 0.5) < ww * 0.6) kWzor = 1.15; }
  else if (rz == 14) { okno = false; float lv = h21(floor(vec2(uc * 5.0, v * 5.0))), lv2 = h21(floor(vec2(uc * 13.0, v * 13.0) + 7.0)); kWzor = 0.7 + 0.28 * lv + 0.22 * lv2; }
  else if (rz == 11) { ww = 0.68; y0 = 0.28; y1 = 0.8; firanki = false; }
  else if (rz == 13) { ww = 0.46; y0 = 0.3; y1 = 0.77; kWzor = 0.94 + 0.08 * h21(floor(vec2(uc, v) * 9.0)); }
  else if (rz == 4) { if (fl < 0.5) { ww = 0.8; y0 = abs(uc) < mw * 0.5 && mod(nn, 2.0) > 0.5 ? 0.0 : 0.1; y1 = 0.8; rama = 0.03; kRama = vec3(0.55, 0.57, 0.6); firanki = false; } }
  else if (rz == 6 || rz == 15) { ww = 0.26; okno = false;
    float top = pi - 1.6, dol = 2.4, hx = (lx - 0.5) * mw, r = ww * mw * 0.5;
    bool wOknie = abs(hx) < r && v > dol && (v < top - r || length(vec2(hx, v - (top - r))) < r);
    if (wOknie && wn > 0.5) { diffuseColor.rgb = mix(vec3(0.15, 0.17, 0.25), vec3(0.42, 0.36, 0.5), h21(floor(vec2(hx * 4.0, v * 3.0)))); emis += uCiemno * 0.35 * vec3(1.0, 0.75, 0.45) * step(0.5, h21(vec2(cx, zr))); }
    else if (abs(hx) < r + 0.12 && v > dol - 0.12 && v < top + 0.12 && wn > 0.5) diffuseColor.rgb *= 0.85; }
  // cokół
  if (rz == 1 || rz == 13 || rz == 3 || rz == 9 || rz == 11 || rz == 2) if (v < 0.45) kWzor *= 0.68;
  diffuseColor.rgb *= kWzor;
  // okno
  if (okno && wn > 0.5) {
    float ax = abs(lx - 0.5) * 2.0;
    if (ax < ww && ly > y0 && ly < y1) {
      float wx = ax / ww, wy = (ly - y0) / (y1 - y0), rx = rama / ww * 1.0;
      bool r = wx > 1.0 - rx * 0.9 || wy < rama * 1.6 || wy > 1.0 - rama * 1.6 || (rz != 4 && rz != 11 && abs(lx - 0.5) < 0.012 && wy < 0.98) || (rz == 4 && abs(wy - 0.5) < 0.0);
      float los = h21(vec2(cx, fl) + zr * 97.0), los2 = h21(vec2(fl, cx) + zr * 31.0);
      if (r) diffuseColor.rgb = kRama;
      else {
        vec3 szk = mix(vec3(0.13, 0.17, 0.22), vec3(0.42, 0.5, 0.6), wy * 0.8 + 0.1 * los2);
        bool fir = firanki && los2 < 0.7 && wy > 0.35;
        if (fir) szk = mix(szk, vec3(0.8, 0.8, 0.78), 0.5);
        diffuseColor.rgb = szk;
        float pal = rz == 4 && fl < 0.5 ? 1.0 : step(los, uOkna * (rz == 5 ? 0.3 : rz == 11 ? 0.45 : 1.0));
        vec3 kSw = los > 0.9 * uOkna && los2 < 0.25 ? vec3(0.55, 0.7, 1.0) : mix(vec3(1.0, 0.72, 0.38), vec3(1.0, 0.86, 0.6), los2);
        emis += pal * uCiemno * kSw * (fir ? 1.0 : 0.75) * (rz == 4 ? 1.2 : 0.95);
      }
    } else if (ax < ww + 0.08 && ly > y0 - 0.035 && ly < y0 && rz != 4) diffuseColor.rgb = vec3(0.82);
  }
}
#endif
if (rz == 30 || rz == 32) { diffuseColor.rgb = mix(vec3(0.55), vec3(1.0), uCiemno); emis += uCiemno * (rz == 30 ? vec3(1.0, 0.62, 0.28) : vec3(0.92, 0.95, 1.0)) * 1.6; }
// śnieg na powierzchniach poziomych, mokre ściany i dachy
if (rz != 30 && rz != 32) {
  float sn = uSnieg * smoothstep(0.42, 0.75, vNw.y) * (0.82 + 0.18 * h21(floor(vU * 3.0)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), sn);
  diffuseColor.rgb *= 1.0 - uMokro * (0.1 + 0.16 * step(0.4, vNw.y)) * (1.0 - sn);
}
`;
}

/** Materiał brył (budynki, detale, latarnie, słupy, auta); `plot` — płoty z wycięciami (discard, dwustronne). */
export function materialBryl(u: UniformyOtoczenia, plot = false): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: plot ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aF; attribute vec2 aU; flat varying vec4 vF; varying vec2 vU; varying vec3 vNw;")
      .replace("#include <color_vertex>", `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
vColor.xyz = color.xyz * ((aF.x > 30.5 && aF.x < 31.5) ? instanceColor.xyz : vec3(1.0));
#endif`)
      .replace("#include <defaultnormal_vertex>", `#include <defaultnormal_vertex>
vec3 nI = objectNormal;
#ifdef USE_INSTANCING
nI = mat3(instanceMatrix) * nI;
#endif
vNw = normalize(mat3(modelMatrix) * nI); vF = aF; vU = aU;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL_WSPOLNE)
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + elewacja())
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += emis;");
    if (plot) sh.fragmentShader = "#define PLOT\n" + sh.fragmentShader;
  };
  m.customProgramCacheKey = () => (plot ? "otoczenie-plot" : "otoczenie-bryly");
  return m;
}

let _szum: THREE.CanvasTexture | null = null;
/** Faktura gruntu (szum, kępy, ślady) — kolor daje wierzchołek; powtarzana co kilka metrów. */
export function teksturaGruntu(): THREE.CanvasTexture {
  if (_szum) return _szum;
  const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!; const img = g.createImageData(N, N);
  let s = 1234567; const r = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  const gr = new Float32Array(N * N); for (let i = 0; i < N * N; i++) gr[i] = r();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0; for (const [sx, w] of [[1, 0.35], [4, 0.35], [16, 0.3]] as [number, number][]) { const xx = Math.floor(x / sx) * sx, yy = Math.floor(y / sx) * sx; v += gr[(yy % N) * N + (xx % N)] * w; }
    const k = 196 + Math.floor(v * 58); const i = (y * N + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = k; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _szum = t; return t;
}
