// Ustawianie płaskich rekwizytów kibiców (sektorówki, transparenty) NA trybunie — na kibicach, przodem do boiska,
// wzdłuż nachylenia trybuny — oraz materiały z napisem czytelnym z obu stron (tył płótna nie pokazuje lustrzanego odbicia).
import * as THREE from "three";

export interface Obrys { min: THREE.Vector3; max: THREE.Vector3; srX: number; srZ: number }

/**
 * Kładzie płaszczyznę (PlaneGeometry w×h, normalna +Z) na trybunie z obrysu: przodem do boiska, napis czytelny z boiska.
 * @param od ułamek głębokości trybuny, od którego zaczyna się płótno (0 = przednia barierka, 0.15 = nad pierwszymi rzędami)
 * @returns normalna (świat) — do ukrywania, gdy kamera jest za płótnem
 */
export function ulozNaTrybunie(mesh: THREE.Mesh, o: Obrys, w: number, h: number, DL: number, SZ: number, od = 0.15): THREE.Vector3 {
  const osX = Math.abs(o.srX) - DL / 2 > Math.abs(o.srZ) - SZ / 2;
  const doBoiska = osX ? new THREE.Vector3(-Math.sign(o.srX) || 1, 0, 0) : new THREE.Vector3(0, 0, -Math.sign(o.srZ) || 1);
  // przód (najbliżej boiska, najniżej) i tył (najdalej, najwyżej) trybuny
  const przod = new THREE.Vector3(osX ? (o.srX < 0 ? o.max.x : o.min.x) : (o.min.x + o.max.x) / 2, o.min.y, osX ? (o.min.z + o.max.z) / 2 : (o.srZ < 0 ? o.max.z : o.min.z));
  const tyl = new THREE.Vector3(osX ? (o.srX < 0 ? o.min.x : o.max.x) : przod.x, o.max.y, osX ? przod.z : (o.srZ < 0 ? o.min.z : o.max.z));
  const U = tyl.clone().sub(przod); const dlStoku = U.length(); U.normalize();
  const R = doBoiska.clone().negate().cross(new THREE.Vector3(0, 1, 0)).normalize(); // prawa ręka widza patrzącego z boiska
  const N = R.clone().cross(U).normalize();
  const szer = osX ? o.max.z - o.min.z : o.max.x - o.min.x;
  const wF = Math.min(w, szer * 0.92), hF = Math.min(h, dlStoku * (1 - od) * 0.95);
  mesh.scale.set(wF / w, hF / h, 1);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, U, N));
  mesh.position.copy(przod).addScaledVector(U, dlStoku * od + hF / 2).addScaledVector(N, 1.4); // nad głowami kibiców
  return N;
}

/** Tył płótna z teksturą: odwrócone U (napis czytelny z obu stron — jak flaga drukowana dwustronnie). */
/* `atlas`: siatka ma atrybut `aLustro` = suma skrajnych współrzędnych u własnej komórki (u0 + u1); bez niego tył brał lustrzane miejsce całego atlasu, czyli cudzą flagę */
export function czytelnaZObuStron(m: THREE.Material, atlas = false): void {
  if (m.userData.dwustronna) return; m.userData.dwustronna = true; // P6: strażnik podwójnego wstrzyknięcia GLSL w łańcuchu onBeforeCompile
  const poprz = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.side = THREE.DoubleSide; m.forceSinglePass = true; // przezroczysty materiał dwustronny rysuje się w dwóch przejściach i odwraca gl_FrontFacing — napis od tyłu wychodził lustrzany
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r); const S = atlas ? "vLustro" : "1.0"; if (atlas) { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aLustro; varying float vLustro;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvLustro = aLustro;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLustro;"); }
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, gl_FrontFacing ? vMapUv : vec2(${S} - vMapUv.x, vMapUv.y));
  diffuseColor *= sampledDiffuseColor;
#endif`).replace("#include <emissivemap_fragment>", `#ifdef USE_EMISSIVEMAP
  vec4 emissiveColor = texture2D(emissiveMap, gl_FrontFacing ? vEmissiveMapUv : vec2(${S} - vEmissiveMapUv.x, vEmissiveMapUv.y));
  totalEmissiveRadiance *= emissiveColor.rgb;
#endif`);
  };
  m.customProgramCacheKey = () => klucz() + "|dwustronna" + (atlas ? "|atlas" : "");
  m.needsUpdate = true;
}
