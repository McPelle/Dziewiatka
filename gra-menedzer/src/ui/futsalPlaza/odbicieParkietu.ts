// 2.1.19 (sesja 3) — połysk lakieru parkietu: odbicie płaskie (Reflector, three/examples) z lekkim rozmyciem i współczynnikiem Fresnela.
// Lakier PU parkietu sportowego odbija światła i trybuny (patrz README — parkiet). Siła odbicia rośnie przy kątach ślizgowych (Fresnel,
// F0 = 0,04 dla lakieru — wartość typowa dla dielektryków), rozmycie — mikronierówności lakieru (MODEL). Tylko WebGL (scena hali: tylkoWebGL);
// lekka grafika — bez odbicia (sam materiał z połyskiem).
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

const SHADER = {
  name: "OdbicieParkietu",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, sila: { value: 0.5 }, rozmycie: { value: 0.004 } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vSwiat;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() { vUv = textureMatrix * vec4(position, 1.0); vSwiat = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color; uniform sampler2D tDiffuse; uniform float sila; uniform float rozmycie; varying vec4 vUv; varying vec3 vSwiat;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 uv = vUv.xy / vUv.w; vec3 c = vec3(0.0); float w = 0.0;
      for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float k = 1.0 / (1.0 + float(i * i + j * j)); c += texture2D(tDiffuse, uv + vec2(float(i), float(j)) * rozmycie).rgb * k; w += k; }
      c /= w;
      vec3 V = normalize(cameraPosition - vSwiat); float f = 0.04 + 0.96 * pow(1.0 - clamp(V.y, 0.0, 1.0), 5.0);
      gl_FragColor = vec4(c * color, clamp(sila * (0.25 + f), 0.0, 0.85));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/** Płaszczyzna odbicia nad parkietem (y = 0,002 m, pod liniami). `rozdz` — bok tekstury odbicia (px). */
export function odbicieParkietu(dl: number, sz: number, rozdz = 1024, sila = 0.5): THREE.Mesh {
  const r = new Reflector(new THREE.PlaneGeometry(dl, sz), { textureWidth: rozdz, textureHeight: Math.round(rozdz * sz / dl), clipBias: 0.003, color: 0xd8c8b0, shader: SHADER });
  const m = r.material as THREE.ShaderMaterial; m.transparent = true; m.depthWrite = false; m.uniforms.sila.value = sila;
  r.rotation.x = -Math.PI / 2; r.position.y = 0.002; r.renderOrder = 1; r.name = "odbicieParkietu"; return r;
}
