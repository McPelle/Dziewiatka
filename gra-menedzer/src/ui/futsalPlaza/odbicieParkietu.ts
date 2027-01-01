// 2.1.19 (sesja 3) — połysk lakieru parkietu: odbicie płaskie (Reflector, three/examples) z lekkim rozmyciem i współczynnikiem Fresnela.
// Lakier PU parkietu sportowego odbija światła i trybuny (patrz README — parkiet). Siła odbicia rośnie przy kątach ślizgowych (Fresnel,
// F0 = 0,04 dla lakieru — wartość typowa dla dielektryków), rozmycie — mikronierówności lakieru (MODEL). Tylko WebGL (scena hali: tylkoWebGL);
// lekka grafika — bez odbicia (sam materiał z połyskiem).
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const SHADER = {
  name: "OdbicieParkietu",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, sila: { value: 0.5 }, rozmycie: { value: 0.004 }, tZuzycie: { value: null }, maZuzycie: { value: 0 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vSwiat; varying vec2 vPl;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() { vPl = uv; vUv = textureMatrix * vec4(position, 1.0); vSwiat = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform sampler2D tZuzycie; uniform float maZuzycie; uniform float sila; uniform float rozmycie; varying vec4 vUv; varying vec3 vSwiat; varying vec2 vPl;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.0); float w = 0.0;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1.0 / (1.0 + float(i * i + j * j)); vec3 pr = texture2D(tDiffuse, uv + vec2(float(i), float(j)) * rozmycie).rgb; if (any(isnan(pr)) || any(isinf(pr))) continue; c += clamp(pr, vec3(0.0), vec3(24.0)) * k; w += k; }
      c /= max(w, 0.001);
      vec3 V = normalize(cameraPosition - vSwiat); float f = 0.04 + 0.96 * pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0);
      float zu = maZuzycie > 0.5 ? texture2D(tZuzycie, vPl).r : 0.0; // starty lakier — matowo, słabsze odbicie
      gl_FragColor = vec4(c * color, clamp(sila * (0.25 + f * 0.4) * (1.0 - 0.8 * zu), 0.0, 0.3)); // lakier: odbicie wyraźne, ale drewno zawsze widoczne
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/** Płaszczyzna odbicia nad parkietem (y = 0,002 m, pod liniami). `rozdz` — bok tekstury odbicia (px). */
/** Mapa zużycia lakieru w skali płaszczyzny (dl × sz): plamy przy bramkach i w środku boiska L × S (cx, cz — środek boiska w płaszczyźnie). MODEL. */
import { naTelefonie } from "../jakosc4k/pamiecKarty";
export function mapaZuzycia(dl: number, sz: number, L: number, S: number, cx: number, cz: number, zuzycie: number, ziarno: number): THREE.Texture | null {
  if (typeof document === "undefined" || zuzycie <= 0) return null; const c = document.createElement("canvas"); c.width = 512; c.height = Math.max(64, Math.round(512 * sz / dl)); const x = c.getContext("2d")!;
  let z = ziarno | 1; const r = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
  const px = c.width / dl; const X = (v: number) => (dl / 2 + cx + v) * px, Z = (v: number) => (sz / 2 + cz + v) * px; x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
  const plama = (wx: number, wz: number, rr: number, a: number) => { const g = x.createRadialGradient(X(wx), Z(wz), 0, X(wx), Z(wz), rr * px); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(X(wx) - rr * px, Z(wz) - rr * px, 2 * rr * px, 2 * rr * px); };
  for (const k of [-1, 1]) for (let i = 0; i < 14; i++) plama(k * (L / 2 - 1 - r() * 6), (r() - 0.5) * 7, 1 + r() * 2.5, 0.25 * zuzycie);
  for (let i = 0; i < 10; i++) plama((r() - 0.5) * 8, (r() - 0.5) * 8, 1 + r() * 2.5, 0.18 * zuzycie);
  for (let i = 0; i < 8; i++) plama((r() - 0.5) * 12, S / 2 + 0.5, 0.8 + r() * 1.5, 0.2 * zuzycie); // przy strefie zmian
  const t = new THREE.CanvasTexture(c); return t;
}
import { oszczedneOdbicie } from "../mecz2/silnik/obraz/oszczednosc";
export function odbicieParkietu(dl: number, sz: number, rozdz = 1024, sila = 0.5, zuzycie: THREE.Texture | null = null): THREE.Mesh {
  const r = new Reflector(new THREE.PlaneGeometry(dl, sz, 24, 24), { // gęsta siatka — poprawna interpolacja rzutu przy kamerze nad płaszczyzną
    textureWidth: rozdz, textureHeight: Math.round(rozdz * sz / dl), clipBias: 0.003, multisample: naTelefonie(4, 0), color: 0xd8c8b0, shader: SHADER });
  const m = r.material as THREE.ShaderMaterial; m.transparent = true; m.depthWrite = false; m.uniforms.sila.value = sila; if (zuzycie) { m.uniforms.tZuzycie.value = zuzycie; m.uniforms.maZuzycie.value = 1; }
  r.rotation.x = -Math.PI / 2; r.position.y = 0.002; r.renderOrder = 1; r.name = "odbicieParkietu"; oszczedneOdbicie(r); return r;
}
