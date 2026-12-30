// PARKIET I PIASEK Z BLISKA I Z KAMERY TV (hala i plaża). Układ klepek, tekstury i teren liczy gra (ui/futsalPlaza/nawierzchnia3d, terenPiasku); tu dochodzi to, czego brakowało:
// parkiet — malowane wybiegi i pola pod koszami (część hal, stałe dla drużyny), ostre z każdej odległości, bo liczone w metrach boiska, nie z tekstury;
// piasek — zryta powierzchnia: odciski bosych stóp, dołki z wałem, grudki i smugi po poślizgu. Dotąd z kamery TV piasek wyglądał jak gładki, żółtawy dywan.
import * as THREE from "three";

export interface Malowanie { /** barwa wybiegu za liniami boiska */ wybieg: number | null; /** szerokość pasa [m]; 0 — do ścian */ pas: number; /** pola pod koszami i koło środkowe koszykówki */ trumna: number | null }
type Los = { f: () => number; wybierz: <T>(t: readonly T[]) => T; zakres: (a: number, b: number) => number };
/** Bejce parkietów sportowych (niebieska, zielona, bordowa, grafitowa, ceglasta, morska, piaskowa) — dobór i odcień MODEL; kolor linii futsalu (biały) zawsze się odcina. */
const BEJCE = [0x1f4e79, 0x2f6b4d, 0x7a2432, 0x3d434a, 0xa24a26, 0x176673, 0x8a5a2b, 0x23395d] as const;
export function malowanieHali(r: Los, drewno: boolean, inneLinie: boolean): Malowanie | undefined {
  if (!drewno) return undefined; const x = r.f(), k = r.wybierz(BEJCE), t = r.f(); if (x < 0.42) return undefined; // samo drewno
  return { wybieg: x < 0.86 ? k : null, pas: r.f() < 0.55 ? 0 : Math.round(r.zakres(1, 2.4) * 10) / 10, trumna: inneLinie && (x >= 0.86 || t < 0.45) ? k : null };
}
const hak = (m: THREE.Material, nazwa: string, f: (sh: THREE.WebGLProgramParametersWithUniforms) => void) => { const b = m.onBeforeCompile, k = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { b.call(m, sh, r); f(sh); }; m.customProgramCacheKey = () => { const t = m.onBeforeCompile; m.onBeforeCompile = b; const q = k.call(m); m.onBeforeCompile = t; return `${q}|${nazwa}`; }; m.needsUpdate = true; };
const METRY = "varying vec2 vMetry;\n", WM = (dl: number, sz: number, cx: number, cz: number) => `\n  vMetry = vec2((uv.x - 0.5) * ${dl.toFixed(3)} - ${cx.toFixed(3)}, (0.5 - uv.y) * ${sz.toFixed(3)} - ${cz.toFixed(3)});`;
/** Barwa drewna: gotowy parkiet w hali jest średnio jasny i ciepły; dotąd na obrazie wychodził prawie biało-różowy (za jasny jak na odbicie lakierowanego buku ok. 35–40%, klonu ok. 45%). */
export const JASNOSC_DREWNA = [0.8, 0.735, 0.645] as const;
export function parkietHali(m: THREE.MeshStandardMaterial, dl: number, sz: number, b: { L: number; S: number; cx: number; cz: number } | undefined, ml: Malowanie | undefined): void {
  m.color.setRGB(...JASNOSC_DREWNA); if (!ml || !b) return; const c = (h: number | null) => new THREE.Color(h ?? 0), U = { uMal: { value: c(ml.wybieg) }, uMalT: { value: c(ml.trumna) } };
  hak(m, `malowanie${ml.wybieg === null ? 0 : 1}${ml.trumna === null ? 0 : 1}|${b.L}|${b.S}|${ml.pas}|${dl}|${sz}|${b.cx}|${b.cz}`, (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = METRY + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>${WM(dl, sz, b.cx, b.cz)}`);
    sh.fragmentShader = `${METRY}uniform vec3 uMal; uniform vec3 uMalT;\n${sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  { vec2 q = abs(vMetry), e = fwidth(vMetry) + 1e-4; float ob = 0.0; // bejca wsiąka w drewno: słoje i spoiny zostają widoczne
    ${ml.wybieg === null ? "" : `ob = max(smoothstep(-e.x, e.x, q.x - ${(b.L / 2).toFixed(3)}), smoothstep(-e.y, e.y, q.y - ${(b.S / 2).toFixed(3)}));${ml.pas ? ` ob *= (1.0 - smoothstep(-e.x, e.x, q.x - ${(b.L / 2 + ml.pas).toFixed(3)})) * (1.0 - smoothstep(-e.y, e.y, q.y - ${(b.S / 2 + ml.pas).toFixed(3)}));` : ""}`}
    float lu = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) / 0.36; diffuseColor.rgb = mix(diffuseColor.rgb, uMal * (0.25 + 0.95 * lu), ob * 0.93);
    ${ml.trumna === null ? "" : "float tr = (1.0 - smoothstep(-e.y, e.y, q.y - 2.45)) * smoothstep(-e.x, e.x, q.x - 8.2) * (1.0 - smoothstep(-e.x, e.x, q.x - 14.0)); float ko = length(vMetry), eo = fwidth(ko); tr = max(tr, 1.0 - smoothstep(1.8 - eo, 1.8 + eo, ko)); diffuseColor.rgb = mix(diffuseColor.rgb, uMalT * (0.25 + 0.95 * lu), tr * 0.93);"} }`)}`; });
}

/** Kafel zrytego piasku 3,2 × 3,2 m (powtarzalny): R, G — nachylenie, B — wysokość. Odciski bosych stóp 25–29 cm z palcami i wałem, dołki po piętach, grudki, smugi. MODEL (kształty z anatomii stopy, liczba na oko z transmisji). */
let kafel: THREE.CanvasTexture | null = null; const KAFEL_M = 3.2;
export function kafelZrytego(N = 1024): THREE.CanvasTexture {
  if (kafel) return kafel; let a = 90210; const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, H = new Float32Array(N * N), px = N / KAFEL_M, z = (i: number) => ((i % N) + N) % N;
  /** elipsa: dół (h < 0) z wałem na brzegu albo górka */ const el = (x: number, y: number, dx: number, dy: number, kat: number, h: number, wal: number) => { const zas = wal ? 1.7 : 1, R = Math.max(dx, dy) * zas, M = zas * zas, c = Math.cos(kat), s = Math.sin(kat), i0 = Math.floor((x - R) * px), i1 = Math.ceil((x + R) * px), j0 = Math.floor((y - R) * px), j1 = Math.ceil((y + R) * px), W = N - 1; // N — potęga dwójki
    for (let j = j0; j <= j1; j++) { const v = j / px - y, vs = v * s, vc = v * c, w = (j & W) * N; for (let i = i0; i <= i1; i++) { const u = i / px - x, p = (u * c + vs) / dx, q = (vc - u * s) / dy, d2 = p * p + q * q; if (d2 > M) continue; H[w + (i & W)] += d2 < 1 ? h * (1 - d2) * (1 - d2) : wal * Math.sin(((Math.sqrt(d2) - 1) / 0.7) * Math.PI); } } };
  for (let i = 0; i < 260; i++) el(r() * KAFEL_M, r() * KAFEL_M, 0.1 + r() * 0.22, 0.08 + r() * 0.16, r() * 3.14, (r() - 0.5) * 0.035, 0); // fale i miękkie nierówności
  for (let n = 0; n < 46; n++) { const x = r() * KAFEL_M, y = r() * KAFEL_M, k = r() * 6.283, c = Math.cos(k), s = Math.sin(k), dl = 0.25 + r() * 0.04, g = 0.02 + r() * 0.03, st = r() < 0.5 ? 1 : -1, w = g * (0.3 + r() * 0.3), P = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c];
    el(...P(-dl * 0.3, 0), dl * 0.22, 0.036, k, -g, w); el(...P(-dl * 0.02, 0.012 * st), dl * 0.24, 0.028, k, -g * 0.6, w * 0.5); el(...P(dl * 0.24, 0), dl * 0.2, 0.05, k, -g * 1.15, w); for (let t = 0; t < 5; t++) el(...P(dl * (0.47 - t * 0.022 - (t === 0 ? -0.01 : 0)), st * (0.036 - t * 0.018)), 0.013 - t * 0.0012, 0.011, k, -g * 0.7, 0); } // pięta, śródstopie, przodostopie, palce
  for (let n = 0; n < 120; n++) el(r() * KAFEL_M, r() * KAFEL_M, 0.035 + r() * 0.05, 0.03 + r() * 0.04, r() * 3.14, -(0.012 + r() * 0.03), 0.006 + r() * 0.01); // pięty, piłka, kolana
  for (let n = 0; n < 900; n++) { const q = 0.006 + r() * 0.02; el(r() * KAFEL_M, r() * KAFEL_M, q, q * (0.6 + r() * 0.4), r() * 3.14, 0.004 + q * 0.45, 0); } // grudki
  for (let n = 0; n < 7; n++) { const k = r() * 6.283, x = r() * KAFEL_M, y = r() * KAFEL_M, dl = 0.35 + r() * 0.6; el(x, y, dl, 0.07 + r() * 0.05, k, -0.03, 0.016); } // smugi po poślizgu
  let mi = 1e9, ma = -1e9; for (const h of H) { if (h < mi) mi = h; if (h > ma) ma = h; } const cv = document.createElement("canvas"); cv.width = cv.height = N; const x2 = cv.getContext("2d")!, im = x2.createImageData(N, N), D = im.data; const sr = 0.5 * (mi + ma), zak = Math.max(0.05, (ma - mi) * 0.5);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, gx = ((H[j * N + z(i + 1)] - H[j * N + z(i - 1)]) * px) / 2, gy = ((H[z(j + 1) * N + i] - H[z(j - 1) * N + i]) * px) / 2; D[4 * k] = 127.5 + 127.5 * Math.max(-1, Math.min(1, gx / 1.4)); D[4 * k + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, gy / 1.4)); D[4 * k + 2] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (H[k] - sr) / zak)); D[4 * k + 3] = 255; }
  x2.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.name = "piasek-zryty"; return (kafel = t);
}
/** Zryty piasek na materiale boiska i pasa wokół: dwa obrócone próbkowania kafla, żeby nie było widać powtórzeń; dołki ciemniejsze, grzbiety jaśniejsze. */
export function piasekZryty(m: THREE.MeshStandardMaterial, dl: number, sz: number, mokry: boolean): void {
  if (typeof document === "undefined" || dl > 90) return; const U = { uZryty: { value: kafelZrytego() } };
  hak(m, `zryty${dl}|${sz}|${mokry}`, (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = METRY + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>${WM(dl, sz, 0, 0)}`);
    sh.fragmentShader = `${METRY}uniform sampler2D uZryty; vec3 gZr;\n${sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
  { vec2 a = vMetry / ${KAFEL_M.toFixed(1)}, b = mat2(0.788, 0.616, -0.616, 0.788) * vMetry / ${(KAFEL_M * 1.37).toFixed(3)} + 0.37; vec3 p = texture2D(uZryty, a).xyz * 2.0 - 1.0, q = texture2D(uZryty, b).xyz * 2.0 - 1.0; q.xy = mat2(0.788, -0.616, 0.616, 0.788) * q.xy;
    float ks = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(vMetry.x * 0.71 + sin(vMetry.y * 0.53) * 1.7)); gZr = mix(p, q, ks); gZr.xy += 0.45 * mix(q.xy, p.xy, ks); float h = gZr.z; diffuseColor.rgb *= clamp(1.0 + 0.62 * h - 0.05, ${mokry ? "0.6" : "0.56"}, 1.14) * mix(vec3(0.97, 0.94, 0.88), vec3(1.0), smoothstep(-0.35, 0.15, h)); }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  { vec3 nx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), nz = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); normal = normalize(normal - (nx * gZr.x + nz * gZr.y) * ${mokry ? "0.95" : "1.15"}); }`)}`; });
}
