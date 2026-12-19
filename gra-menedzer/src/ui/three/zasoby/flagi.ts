// Rekwizyty kibiców w barwach klubu: flagi na drzewcach (łopoczące — 4 klatki z atlasu, każda z inną fazą i tempem)
// i flagi wywieszone na płocie przed pierwszym rzędem. Jeden atlas masek (scripts/generatory/flagi.py) barwiony w shaderze:
// R = cień tkaniny, G/B = udział barwy 1/2. Jedna siatka instancji na rodzaj = 1 wywołanie rysowania.
import * as THREE from "three";
import { FLAGI_ATLAS } from "./flagiDane";

let _tex: THREE.Texture | null = null;
const atlas = () => {
  if (!_tex) { _tex = new THREE.TextureLoader().load(FLAGI_ATLAS); _tex.colorSpace = THREE.NoColorSpace; _tex.userData.maska = true; /* atlas masek (cień, fałdy) barwiony w shaderze — dane */ _tex.anisotropy = 4; }
  return _tex;
};
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

export interface Rekwizyty { obiekt: THREE.InstancedMesh; /** wołać co klatkę (dt w s); `doping` 0..1 przyspiesza machanie */ aktualizuj: (dt: number, doping?: number) => void; dispose: () => void }

/**
 * Tworzy rekwizyty.
 * @param pozycje trójki x,y,z (dla flag: miejsce kibica — drzewce stoi przy nim; dla płotu: środek dolnej krawędzi flagi)
 * @param obroty kąt Y (rad) każdej instancji; brak = przodem do środka boiska
 * @param rodzaj "drzewce" (1,6 × 1,6 m sprite, łopocze) albo "plot" (3 × 1,5 m, nieruchoma, lekko się kołysze)
 */
export function rekwizytyKibicow(o: { pozycje: ArrayLike<number>; obroty?: ArrayLike<number>; kolory: [string, string]; rodzaj: "drzewce" | "plot"; ziarno?: number; skala?: number;
  /** P6: prawdziwa flaga państwa (flagaKraju3d) — kolor z flagi, cień i fałdy z atlasu masek; brak — dwie barwy `kolory` */ flaga?: THREE.Texture | null }): Rekwizyty {
  const n = Math.floor(o.pozycje.length / 3), r = los(o.ziarno ?? 1), plot = o.rodzaj === "plot";
  const s = o.skala ?? 1, sx = (plot ? 3 : 1.6) * s, sy = (plot ? 1.5 : 1.6) * s;
  const geo = new THREE.PlaneGeometry(sx, sy); geo.translate(plot ? 0 : sx * 0.38, sy / 2 - (plot ? 0.25 : 0), 0);
  const war = new Float32Array(n), faza = new Float32Array(n), tempo = new Float32Array(n);
  for (let i = 0; i < n; i++) { war[i] = Math.floor(r() * (plot ? 8 : 4)); faza[i] = r() * 4; tempo[i] = 0.8 + r() * 0.5; }
  geo.setAttribute("aWar", new THREE.InstancedBufferAttribute(war, 1));
  geo.setAttribute("aFaza", new THREE.InstancedBufferAttribute(faza, 1));
  geo.setAttribute("aTempo", new THREE.InstancedBufferAttribute(tempo, 1));
  const uCzas = { value: 0 }, uK1 = { value: new THREE.Color(o.kolory[0]) }, uK2 = { value: new THREE.Color(o.kolory[1]) }, flaga = o.flaga ?? null, uFlaga = { value: flaga };
  // Lambert: tani (telefony) i nie podlega uproscMaterialy (tryb lekki zamienia tylko MeshStandardMaterial)
  const m = new THREE.MeshLambertMaterial({ map: atlas(), side: THREE.DoubleSide, alphaTest: 0.45 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCzas = uCzas; sh.uniforms.uK1 = uK1; sh.uniforms.uK2 = uK2; if (flaga) sh.uniforms.uFlaga = uFlaga;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aWar; attribute float aFaza; attribute float aTempo; uniform float uCzas;" + (flaga ? " varying vec2 vFlUv;" : ""))
      .replace("#include <uv_vertex>", flaga ? "#include <uv_vertex>\nvFlUv = uv;" : "#include <uv_vertex>")
      .replace("#include <uv_vertex>", plot
        // płot: 4 kolumny × 2 wiersze po 256×128 w dolnej połowie atlasu
        ? `#include <uv_vertex>\nvMapUv = vec2((vMapUv.x + mod(aWar, 4.0)) / 4.0, (vMapUv.y + 1.0 - floor(aWar / 4.0)) / 4.0);`
        // drzewce: wzór aWar, klatka z czasu; 8 kolumn × 2 wiersze po 128 px w górnej połowie
        : `#include <uv_vertex>\nfloat kl = mod(floor(uCzas * 7.0 * aTempo + aFaza), 4.0); float idx = aWar * 4.0 + kl;\nvMapUv = vec2((vMapUv.x + mod(idx, 8.0)) / 8.0, (vMapUv.y + 3.0 - floor(idx / 8.0)) / 4.0);`)
      .replace("#include <begin_vertex>", plot
        ? "#include <begin_vertex>\ntransformed.z += sin(uCzas * 1.3 * aTempo + aFaza * 2.0 + position.x * 1.7) * 0.04 * (1.0 - uv.y);"
        : "#include <begin_vertex>\ntransformed.x += sin(uCzas * 2.1 * aTempo + aFaza) * 0.12 * uv.y; transformed.z += cos(uCzas * 1.7 * aTempo + aFaza) * 0.06 * uv.y; // kibic macha drzewcem");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uK1; uniform vec3 uK2;" + (flaga ? " uniform sampler2D uFlaga; varying vec2 vFlUv;" : ""))
      .replace("#include <map_fragment>", `vec4 fm = texture2D(map, vMapUv);
float neutral = clamp(1.0 - fm.g - fm.b, 0.0, 1.0);
${flaga
    // flaga państwa: płat w klatce atlasu: u 0,13–0,79, v 0,375–0,92; kolor z tekstury flagi (sRGB → liniowo), cień tkaniny z atlasu
    ? "vec3 fk = texture2D(uFlaga, vec2(clamp((vFlUv.x - 0.13) / 0.66, 0.0, 1.0), clamp((vFlUv.y - 0.375) / 0.545, 0.0, 1.0))).rgb; fk = pow(fk, vec3(2.2));\ndiffuseColor.rgb = (fk * (fm.g + fm.b) + vec3(0.45) * neutral) * fm.r * 1.25;"
    : "diffuseColor.rgb = (uK1 * fm.g + uK2 * fm.b + vec3(0.45) * neutral) * fm.r * 1.25;"}
diffuseColor.a *= fm.a;`);
  };
  m.customProgramCacheKey = () => "flagi-" + o.rodzaj + (flaga ? "-kraj" : "");
  const im = new THREE.InstancedMesh(geo, m, n);
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), jed = new THREE.Vector3(1, 1, 1), osY = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    v.set(o.pozycje[i * 3], o.pozycje[i * 3 + 1], o.pozycje[i * 3 + 2]);
    const yaw = o.obroty ? o.obroty[i] : Math.atan2(-v.x, -v.z) + (plot ? 0 : (r() - 0.5) * 0.8);
    q.setFromAxisAngle(osY, yaw); mt.compose(v, q, jed); im.setMatrixAt(i, mt);
  }
  im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.frustumCulled = false;
  return {
    obiekt: im,
    aktualizuj: (dt, doping = 0.5) => { uCzas.value += dt * (0.7 + doping * 0.8); },
    dispose: () => { geo.dispose(); m.dispose(); },
  };
}
