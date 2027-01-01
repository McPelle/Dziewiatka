// SMUGA WZORU PIŁKI (PI1): przy mocnym strzale piłka obraca się w czasie jednej klatki kamery o kilkadziesiąt stopni, więc na prawdziwym obrazie jej wzór jest
// rozmazany w kierunku obrotu, a nie ostry. Tu wzór próbkuje się w kilku położeniach na łuku wokół osi obrotu, a wypukłość szwów łagodnieje. Kąt łuku = prędkość
// kątowa × czas naświetlania; w zwolnionej powtórce naświetlanie jest krótsze w czasie gry, więc piłka jest ostra. Działa na kuli z siatki sceny (mapa równoodległościowa).
import * as THREE from "three";

/** MODEL: czas naświetlania klatki kamery meczowej [s] i największy łuk smugi [rad]. */
export const SMUGA = { naswietlanie: 1 / 250, maks: 1.3, prog: 0.12 };
const Q = new THREE.Quaternion();

export class SmugaPilki {
  private os = { value: new THREE.Vector3(1, 0, 0) }; private kat = { value: 0 }; private mat: THREE.MeshStandardMaterial | null = null; private wyp = 1;
  /** Dokłada smugę do materiału piłki (raz). */
  constructor(m: THREE.Material) {
    const s = m as THREE.MeshStandardMaterial; if (!s.map) return; this.mat = s; this.wyp = s.bumpScale ?? 1;
    const przed = m.onBeforeCompile?.bind(m), klucz = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, r) => {
      przed?.(sh, r); sh.uniforms.uSmO = this.os; sh.uniforms.uSmK = this.kat;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSmP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSmP = position;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSmP; uniform vec3 uSmO; uniform float uSmK;").replace("#include <map_fragment>", `
#ifdef USE_MAP
if (uSmK > ${SMUGA.prog.toFixed(2)}) {
  vec3 n0 = normalize(vSmP), sm = vec3(0.0); vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5);
  for (int i = 0; i < 9; i++) { float a = (float(i) / 8.0 - 0.5) * uSmK, c = cos(a), q = sin(a); vec3 n = n0 * c + cross(uSmO, n0) * q + uSmO * dot(uSmO, n0) * (1.0 - c);
    sm += textureGrad(map, vec2(fract(atan(n.z, -n.x) / 6.2831853), 1.0 - acos(clamp(n.y, -1.0, 1.0)) / 3.14159265), gx, gy).rgb; }
  diffuseColor.rgb *= sm / 9.0;
} else {
#include <map_fragment>
}
#endif`);
    };
    m.customProgramCacheKey = () => `${klucz()}|smugaPilki`; m.needsUpdate = true;
  }
  /** Co klatkę: `w` — prędkość kątowa w układzie sceny [rad/s czasu gry], `tempo` — zwolnienie powtórki. */
  krok(pilka: THREE.Object3D, w: THREE.Vector3, tempo = 1): void {
    if (!this.mat) return; const om = w.length(), k = Math.min(SMUGA.maks, om * SMUGA.naswietlanie * Math.min(1, tempo)); this.kat.value = k;
    if (om > 1e-3) this.os.value.copy(w).divideScalar(om).applyQuaternion(Q.copy(pilka.quaternion).invert());
    if (this.mat.bumpMap) this.mat.bumpScale = this.wyp * (1 - 0.85 * Math.min(1, Math.max(0, (k - SMUGA.prog) / 0.5)));
  }
}
