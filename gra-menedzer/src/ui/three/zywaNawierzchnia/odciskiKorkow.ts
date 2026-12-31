// Żywa nawierzchnia — odciski kołków: dołki dokładnie w układzie kołków pary, którą zawodnik ma na nogach (podeszwaModelu.ts: lanki, wkręty,
// krótkie na sztuczną; turfy i halówki dołków nie robią). Ostatnie kilkaset kroków przy akcji, jedno wywołanie rysowania. Rysunek układu
// powstaje raz na model podeszwy (mała kratka 64 × 128 w atlasie). Odcisk przyciemnia podłoże (mnożenie), więc światło i cień zostają z murawy.
import * as THREE from "three";
import type { ModelPodeszwy } from "../../../engine/generatorKorkow/podeszwaModelu";

const KW = 64, KH = 128, NX = 8, NY = 4, SZ = 0.15, DL = 0.32; // kratka obejmuje 15 × 32 cm, pięta na dole
export interface OdciskiKorkow { obiekt: THREE.Mesh; dodaj: (o: { x: number; z: number; /** kierunek stopy (pięta → nosek) */ kx: number; kz: number; lewa: boolean; sila: number; skala: number; model: ModelPodeszwy; /** tylko przód stopy (bieg) */ przod: boolean }, t: number) => void; czas: (t: number, kam: THREE.Camera, wysPx: number) => void; zwolnij: () => void }

/** R: dołek po kołku, G: ziemia wypchnięta na brzeg. */
function rysuj(d: Uint8Array, W: number, x0: number, y0: number, m: ModelPodeszwy): void {
  for (const q of m.kolki) { const cx = (q.x / SZ + 0.5) * KW, cy = ((q.z + 0.01) / DL) * KH, a = (q.obrot * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), rx = Math.max(1.1, ((q.szer / 2) / SZ) * KW * 1.05), ry = Math.max(1.1, ((q.dl / 2) / DL) * KH * 1.05), gl = Math.min(1, q.wys / 0.012), R = Math.ceil(Math.max(rx, ry) * 2);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const px = Math.round(cx) + i, py = Math.round(cy) + j; if (px < 0 || py < 0 || px >= KW || py >= KH) continue; const dx = px + 0.5 - cx, dy = py + 0.5 - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry, l = Math.hypot(u, v), k = ((y0 + py) * W + x0 + px) * 4;
      d[k] = Math.max(d[k], Math.round(255 * gl * Math.max(0, Math.min(1, (1.15 - l) * 2.2)))); d[k + 1] = Math.max(d[k + 1], Math.round(200 * gl * Math.max(0, 1 - Math.abs(l - 1.45) * 2.4))); } }
}

export function zbudujOdciskiKorkow(ile: number): OdciskiKorkow {
  const W = KW * NX, H = KH * NY, dane = new Uint8Array(W * H * 4), tex = new THREE.DataTexture(dane, W, H); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  const kratki = new Map<ModelPodeszwy, number>(); let nastK = 0;
  const kratka = (m: ModelPodeszwy): number => { let k = kratki.get(m); if (k !== undefined) return k; k = nastK; nastK = (nastK + 1) % (NX * NY); for (const [mm, v] of kratki) if (v === k) kratki.delete(mm); const x0 = (k % NX) * KW, y0 = Math.floor(k / NX) * KH; for (let j = 0; j < KH; j++) dane.fill(0, ((y0 + j) * W + x0) * 4, ((y0 + j) * W + x0 + KW) * 4); rysuj(dane, W, x0, y0, m); tex.needsUpdate = true; kratki.set(m, k); return k; };
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(ile * 4).fill(1e9), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(ile * 4), 4); for (const q of [A, B]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aOdA", A); g.setAttribute("aOdB", B); g.instanceCount = 0;
  const U = { uOdT: { value: 0 }, uOdPx: { value: 600 }, uOdTex: { value: tex } }; let nast = 0, uzyte = 0, ostT = -1e9;
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: /* glsl */ `attribute vec4 aOdA, aOdB; uniform float uOdT, uOdPx; varying vec2 vU; varying float vS; varying float vPrz;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { float t0 = aOdB.w, sk = abs(aOdB.z), kom = floor(aOdB.x + 0.5); vec2 k = vec2(cos(aOdA.z), sin(aOdA.z)); vec4 mv = viewMatrix * vec4(aOdA.x, 0.0, aOdA.y, 1.0); float px = 0.012 * uOdPx / max(0.2, -mv.z); // wielkość dołka na ekranie
  vS = aOdB.y * smoothstep(0.7, 1.8, px); vPrz = aOdA.w; if (uOdT < t0 || vS < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float lustro = aOdB.z < 0.0 ? -1.0 : 1.0; vec2 q = vec2(position.x * ${SZ.toFixed(3)} * lustro, position.y * ${DL.toFixed(3)} - 0.01) * sk; vec2 p = aOdA.xy + k * q.y + vec2(-k.y, k.x) * q.x;
  vU = (vec2(mod(kom, ${NX}.0), floor(kom / ${NX}.0)) + vec2(0.5 + position.x * 0.98, 0.01 + position.y * 0.98)) / vec2(${NX}.0, ${NY}.0); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0.011, p.y, 1.0);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */ `uniform sampler2D uOdTex; varying vec2 vU; varying float vS; varying float vPrz;
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  vec4 q = texture2D(uOdTex, vU); float y = fract(vU.y * ${NY}.0), w = vS * mix(1.0, smoothstep(0.36, 0.5, y), vPrz); gl_FragColor = vec4(vec3(1.0 - 0.62 * q.r * w + 0.12 * q.g * w * (1.0 - q.r)), 1.0); }` });
  const s = new THREE.Mesh(g, m); s.name = "odciskiKorkow"; s.frustumCulled = false; s.renderOrder = 1; s.visible = false; s.userData.niescalaj = true;
  return {
    obiekt: s,
    dodaj: (o, t) => { if (!o.model.kolki.length || o.model.rodzaj === "TF" || o.model.rodzaj === "IC" || o.sila < 0.05) return; const j = nast * 4; nast = (nast + 1) % ile; uzyte = Math.min(ile, uzyte + 1); g.instanceCount = uzyte;
      A.array[j] = o.x; A.array[j + 1] = o.z; A.array[j + 2] = Math.atan2(o.kz, o.kx); A.array[j + 3] = o.przod ? 1 : 0; B.array[j] = kratka(o.model); B.array[j + 1] = o.sila; B.array[j + 2] = o.skala * (o.lewa ? -1 : 1); /* x w modelu podeszwy = bok zewnętrzny */ B.array[j + 3] = t; for (const q of [A, B]) { q.addUpdateRange(j, 4); q.needsUpdate = true; } ostT = t; },
    czas: (t, kam, wysPx) => { U.uOdT.value = t; const p = kam as THREE.PerspectiveCamera; U.uOdPx.value = wysPx / (2 * Math.tan((p.fov * Math.PI) / 360)); s.visible = uzyte > 0 && ostT > -1e8 && p.position.y < 14; for (const q of [A, B]) if (q.updateRanges.length > 64) q.clearUpdateRanges(); },
    zwolnij: () => { g.dispose(); m.dispose(); tex.dispose(); },
  };
}
