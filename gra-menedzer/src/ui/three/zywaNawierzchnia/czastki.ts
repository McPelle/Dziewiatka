// Żywa nawierzchnia — cząstki: źdźbła i grudki spod korków, krople z mokrej trawy, czarny granulat sztucznej murawy, piasek i pył, śnieg.
// Tor cząstki to wzór z czasu meczu (start, prędkość, opór powietrza, lądowanie) liczony w shaderze: procesor pracuje tylko przy wyrzucie,
// pauza i zwolnienie działają same, a powtórka pokazuje te same cząstki, bo cofa się tylko czas. Rozrzut z hasza miejsca i numeru — bez losowania.
// Jedno wywołanie rysowania; światło i cień trybuny jak na murawie (MeshLambertMaterial).
import * as THREE from "three";

/** 0 źdźbło, 1 grudka ziemi, 2 kropla, 3 granulat, 4 piasek, 5 pył albo mgiełka, 6 śnieg */
export type RodzajCzastki = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const hs = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** opór powietrza [1/s], życie [s], rozmiar [m] (środek przedziału), rozrzut rozmiaru */
const CECHY: [number, number, number, number][] = [[3.4, 3.6, 0.017, 0.7], [0.7, 4.5, 0.0085, 1.0], [0.8, 0.9, 0.0055, 0.7], [1.0, 2.6, 0.0042, 0.5], [1.3, 1.5, 0.015, 1.0], [2.6, 1.5, 0.13, 0.6], [2.2, 1.8, 0.011, 0.7]];

export interface Wyrzut {
  rodzaj: RodzajCzastki; ile: number; /** miejsce [m] i rozrzut miejsca */ x: number; y: number; z: number; rozrzut: number;
  /** kierunek poziomy i prędkości [m/s] */ kx: number; kz: number; v: number; vGora: number; /** szerokość wachlarza 0 — wiązka, 1 — dookoła */ wachlarz: number; skala?: number;
}
export interface Czastki { obiekt: THREE.Mesh; wyrzut: (w: Wyrzut, t: number) => void; czas: (t: number, kam: THREE.Camera, wysPx: number) => void; ustawKolory: (k: { trawa?: THREE.Color; ziemia?: THREE.Color; piasek?: THREE.Color }) => void; aktywne: (t: number) => number; zwolnij: () => void }

export function zbudujCzastki(pojemnosc: number): Czastki {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(4).fill([0, 1, 0]).flat(), 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const A = ["aCzP", "aCzV", "aCzC"].map((n, i) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(pojemnosc * 4), 4); b.setUsage(THREE.DynamicDrawUsage); if (i === 0) for (let k = 0; k < pojemnosc; k++) b.array[k * 4 + 3] = -1e6; g.setAttribute(n, b); return b; });
  g.instanceCount = pojemnosc; let nast = 0, nr = 0;
  const U = { uCzT: { value: 0 }, uCzPx: { value: 600 }, uKolT: { value: new THREE.Color(0.07, 0.16, 0.03) }, uKolZ: { value: new THREE.Color(0.12, 0.084, 0.052) }, uKolP: { value: new THREE.Color(0.55, 0.43, 0.28) } };
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }); m.name = "czastkiNawierzchni";
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 aCzP, aCzV, aCzC; uniform float uCzT, uCzPx; varying vec2 vCzU; varying vec4 vCzI;`).replace("#include <begin_vertex>", /* glsl */ `
vec3 transformed; { float w = uCzT - aCzP.w, typ = aCzC.y, k = aCzV.w, zyc = aCzC.w; vCzU = position.xy; vCzI = vec4(typ, 0.0, aCzC.z, 0.0);
  if (w < 0.0 || w > zyc) transformed = vec3(0.0, -50.0, 0.0);
  else { float pyl = step(4.5, typ) * step(typ, 5.5), gk = mix(9.81, -0.12, pyl), tl = pyl > 0.5 ? 99.0 : (aCzV.y + sqrt(max(0.0, aCzV.y * aCzV.y + 19.62 * max(0.0, aCzP.y)))) / 9.81, ww = min(w, tl), e = (1.0 - exp(-k * ww)) / k;
    vec3 p = vec3(aCzP.x + aCzV.x * e, aCzP.y + (aCzV.y + gk / k) * e - gk * ww / k, aCzP.z + aCzV.z * e); p.y = max(p.y, 0.004 + pyl * aCzC.x * (0.35 + 1.1 * sqrt(w / zyc)));
    float wys = 1.0, r = aCzC.x, gas = 1.0 - smoothstep(0.7, 1.0, w / zyc); if (pyl > 0.5) { r *= 0.5 + 1.5 * sqrt(w / zyc); gas = (1.0 - w / zyc) * smoothstep(0.0, 0.08, w); } else if (typ > 1.5 && typ < 2.5) gas *= 1.0 - smoothstep(0.0, 0.06, w - tl);
    vec3 pr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), gr = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float d = max(0.2, -(viewMatrix * vec4(p, 1.0)).z), px = r * uCzPx / d; // promień w pikselach
    float rr = r * max(1.0, 0.7 / px); vCzI.y = gas * min(1.0, px / 0.7); vCzI.w = ww;
    float a = aCzC.z * 6.2832 + (ww * (4.0 + 9.0 * aCzC.z)) * (1.0 - pyl) * step(typ, 1.5); vec2 q = position.xy; if (typ > 1.5 && typ < 2.5) { vec2 vp = vec2(dot(aCzV.xyz, pr), dot(aCzV.xyz, gr) - 9.81 * ww); float l = length(vp); a = atan(vp.x, vp.y); q.y *= 1.0 + min(2.5, l * 0.35); a = -a; }
    vec2 o = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) * rr; transformed = p + pr * o.x + gr * o.y; } }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform vec3 uKolT, uKolZ, uKolP; varying vec2 vCzU; varying vec4 vCzI;`).replace("#include <map_fragment>", /* glsl */ `
{ float typ = vCzI.x, l = length(vCzU), al; vec3 k; float rn = vCzI.z;
  if (typ < 0.5) { float s = abs(vCzU.x) * 5.5 + vCzU.y * vCzU.y * 0.9; al = 1.0 - smoothstep(0.75, 1.0, s); k = mix(uKolT * (1.5 + 1.5 * rn), vec3(0.34, 0.33, 0.12), step(0.8, rn) * 0.6) * (0.8 + 0.4 * vCzU.y); }
  else if (typ < 1.5) { float a = atan(vCzU.y, vCzU.x), rz = 0.74 + 0.09 * sin(a * 2.0 + rn * 40.0) + 0.07 * sin(a * 5.0 + rn * 17.0) + 0.05 * sin(a * 9.0 + rn * 71.0); al = 1.0 - smoothstep(rz - 0.2, rz, l * (1.0 + 0.35 * abs(vCzU.x) * rn)); k = uKolZ * (0.8 + 0.9 * rn) * (1.05 + 0.55 * vCzU.y) * (0.85 + 0.3 * sin(vCzU.x * 9.0 + rn * 50.0) * sin(vCzU.y * 11.0 + rn * 20.0)); }
  else if (typ < 2.5) { al = (1.0 - smoothstep(0.35, 1.0, l)) * 0.55; k = vec3(0.75, 0.82, 0.88) * (0.8 + 0.9 * smoothstep(0.45, 0.0, length(vCzU - vec2(-0.2, 0.3)))); }
  else if (typ < 3.5) { al = 1.0 - smoothstep(0.55, 0.85, l * (1.0 + 0.25 * sin(atan(vCzU.y, vCzU.x) * 4.0 + rn * 30.0))); k = vec3(0.016, 0.015, 0.014) * (1.0 + 1.2 * rn); }
  else if (typ < 4.5) { vec2 g2 = vCzU * 4.2 + rn * 13.0, c = floor(g2), f = fract(g2) - 0.5; float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); al = max((1.0 - smoothstep(0.24, 0.46, length(f + (h - 0.5) * 0.3))) * step(0.3 + 0.5 * l, h), 0.28 * (1.0 - l)) * (1.0 - smoothstep(0.7, 1.0, l)); k = uKolP * (0.82 + 0.36 * h); } // grudka z wielu ziaren i odrobiny pyłu
  else if (typ < 5.5) { float s = 0.5 + 0.5 * sin(vCzU.x * 3.1 + rn * 20.0) * sin(vCzU.y * 2.7 + rn * 31.0); al = pow(max(0.0, 1.0 - l), 1.6) * (0.55 + 0.45 * s) * 0.22; k = uKolP * 1.06; }
  else { al = (1.0 - smoothstep(0.3, 1.0, l)) * 0.85; k = vec3(0.86, 0.89, 0.93); }
  al *= vCzI.y; if (al < 0.01) discard; diffuseColor = vec4(k, al); }`);
  };
  m.customProgramCacheKey = () => "czastkiNawierzchni-3";
  const s = new THREE.Mesh(g, m); s.name = "czastkiNawierzchni"; s.frustumCulled = false; s.receiveShadow = true; s.castShadow = false; s.renderOrder = 3; s.visible = false; s.userData.niescalaj = true;
  let ostT = -1e9;
  return {
    obiekt: s,
    wyrzut: (w, t) => { const [op, zyc, roz, rr] = CECHY[w.rodzaj], ile = Math.min(pojemnosc, Math.round(w.ile)); if (ile <= 0) return; const k0 = Math.round(w.x * 13.7 + w.z * 7.3) + (nr++ % 997) * 17, [P, V, C] = A.map((b) => b.array as Float32Array), od = nast;
      for (let n = 0; n < ile; n++) { const j = nast * 4; nast = (nast + 1) % pojemnosc; const a = (hs(n, k0) - 0.5) * 2 * Math.PI * w.wachlarz, ca = Math.cos(a), sa = Math.sin(a), kx = w.kx * ca - w.kz * sa, kz = w.kx * sa + w.kz * ca, v = w.v * (0.35 + 0.95 * hs(n, k0 + 1)), b = hs(n, k0 + 5) * 6.283, q = w.rozrzut * Math.sqrt(hs(n, k0 + 6));
        P[j] = w.x + Math.cos(b) * q; P[j + 1] = Math.max(0.004, w.y + 0.02 * hs(n, k0 + 7)); P[j + 2] = w.z + Math.sin(b) * q; P[j + 3] = t; V[j] = kx * v; V[j + 1] = w.vGora * (0.3 + 1.0 * hs(n, k0 + 2)); V[j + 2] = kz * v; V[j + 3] = op;
        C[j] = roz * (w.skala ?? 1) * (1 - rr / 2 + rr * hs(n, k0 + 3)); C[j + 1] = w.rodzaj; C[j + 2] = hs(n, k0 + 4); C[j + 3] = zyc * (0.75 + 0.5 * hs(n, k0 + 8)); }
      for (const b of A) { if (od + ile <= pojemnosc) b.addUpdateRange(od * 4, ile * 4); else { b.addUpdateRange(od * 4, (pojemnosc - od) * 4); b.addUpdateRange(0, (od + ile - pojemnosc) * 4); } b.needsUpdate = true; }
      ostT = Math.max(ostT, t); },
    czas: (t, kam, wysPx) => { U.uCzT.value = t; const p = kam as THREE.PerspectiveCamera; U.uCzPx.value = wysPx / (2 * Math.tan((p.fov * Math.PI) / 360)); s.visible = t - ostT < 6 && ostT > -1e8; for (const b of A) if (b.updateRanges.length > 64) b.clearUpdateRanges(); },
    ustawKolory: (k) => { if (k.trawa) U.uKolT.value.copy(k.trawa); if (k.ziemia) U.uKolZ.value.copy(k.ziemia); if (k.piasek) U.uKolP.value.copy(k.piasek); },
    aktywne: (t) => { let n = 0; const P = A[0].array, C = A[2].array; for (let i = 0; i < pojemnosc; i++) { const w = t - P[i * 4 + 3]; if (w >= 0 && w < C[i * 4 + 3]) n++; } return n; },
    zwolnij: () => { g.dispose(); m.dispose(); },
  };
}
