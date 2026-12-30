// G50 (sesja 5): RUCH GAŁEK OCZNYCH postaci 4K — wzrok, sakkady i mikrosakkady z twarzZywa (krokWzroku) widoczne na prawdziwych
// gałkach (siatki „Oczy” i „Rogowka”), a nie tylko na malowanym oku dawnego modelu (uZOko.zw). Wcześniej gałki 4K stały
// nieruchomo: twarz patrzyła „w nicość”, mikrosakkady i śledzenie piłki nie istniały z bliska.
//  • Obrót każdej gałki wokół jej środka (środek z siatki w pozycji spoczynkowej + przesunięcie morfów tożsamości: rozstaw,
//    wielkość, głębokość oczu z DNA) — dwie macierze na siatkę, liczone w onBeforeRender tej siatki (kości już po tej klatce).
//  • WebGL: obrót w układzie wiązania (przed morfami i skinningiem), też normalnej (blik rogówki idzie z okiem) i varyingu vPO
//    (cień powieki zostaje przy powiece, nie jeździ z gałką). WebGPU: macierz w układzie siatki po skinningu (positionNode,
//    renderer/portyPostaci.ts: oczy4k, rogowka4k) — normalna bez obrotu (różnica tylko w położeniu bliku, ułamek mm).
// Koszt: bez nowych atrybutów (iOS: limit 16), bez tekstur; CPU ~2 µs na widoczną siatkę oka w klatce (kilka mnożeń macierzy).
import * as THREE from "three";

/** Uniformy obrotu gałek jednej siatki oka (te same obiekty w GLSL i TSL). */
export interface UniformyGalek {
  /** obrót w układzie wiązania (WebGL): lewa (x > 0), prawa (x < 0) */ uGalkaBL: { value: THREE.Matrix4 }; uGalkaBP: { value: THREE.Matrix4 };
  /** obrót w układzie siatki po skinningu (WebGPU, positionNode) */ uGalkaSL: { value: THREE.Matrix4 }; uGalkaSP: { value: THREE.Matrix4 };
}

/** Kąty wzroku osoby [rad] (twarzZywa → uZWzrok.x yaw, .y pitch) — wspólne dla obu siatek oka. */
export type KatyWzroku = { value: THREE.Vector4 };

/** Środek gałki (prostopadłościan otaczający połowę siatki) i średnie przesunięcie każdego morfa dla tej połowy. */
interface DaneGalki { c: [THREE.Vector3, THREE.Vector3]; d: [Float32Array, Float32Array] }
const daneGeometrii = new WeakMap<THREE.BufferGeometry, DaneGalki>();
function daneGalki(geo: THREE.BufferGeometry): DaneGalki {
  const z = daneGeometrii.get(geo); if (z) return z;
  const P = geo.getAttribute("position"), mor = geo.morphAttributes.position ?? [], wzgl = geo.morphTargetsRelative;
  const min = [new THREE.Vector3(9, 9, 9), new THREE.Vector3(9, 9, 9)], max = [new THREE.Vector3(-9, -9, -9), new THREE.Vector3(-9, -9, -9)], n = [0, 0];
  const d: [Float32Array, Float32Array] = [new Float32Array(mor.length * 3), new Float32Array(mor.length * 3)];
  for (let i = 0; i < P.count; i++) {
    const s = P.getX(i) > 0 ? 0 : 1, x = P.getX(i), y = P.getY(i), zz = P.getZ(i); n[s]++;
    min[s].set(Math.min(min[s].x, x), Math.min(min[s].y, y), Math.min(min[s].z, zz)); max[s].set(Math.max(max[s].x, x), Math.max(max[s].y, y), Math.max(max[s].z, zz));
    for (let k = 0; k < mor.length; k++) { const M = mor[k]; d[s][k * 3] += M.getX(i) - (wzgl ? 0 : x); d[s][k * 3 + 1] += M.getY(i) - (wzgl ? 0 : y); d[s][k * 3 + 2] += M.getZ(i) - (wzgl ? 0 : zz); }
  }
  for (const s of [0, 1]) for (let k = 0; k < d[s].length; k++) d[s][k] /= Math.max(1, n[s]);
  const sr = (s: 0 | 1) => { const v = min[s].clone().add(max[s]).multiplyScalar(0.5); v.z = max[s].z - (max[s].x - min[s].x) / 2; return v; }; // siatka to przednia część kuli: środek z promienia (z połowy głębokości wychodził 5 mm za blisko i gałka przy patrzeniu w bok wysuwała się z oczodołu)
  const w: DaneGalki = { c: [sr(0), sr(1)], d };
  daneGeometrii.set(geo, w); return w;
}

const _R = new THREE.Matrix4(), _T = new THREE.Matrix4(), _Ti = new THREE.Matrix4(), _S = new THREE.Matrix4(), _Si = new THREE.Matrix4(), _c = new THREE.Vector3(), _e = new THREE.Euler(0, 0, 0, "YXZ");

/** Połowa rozstawu źrenic [m]. */
const ROZSTAW_OCZU = 0.0316;
/** Podpina obrót gałek pod siatkę oka 4K (SkinnedMesh z kością „head”). Zwraca uniformy do shadera (GLSL i TSL). */
/** `galka` — geometria gałki (siatka „Oczy”): środek obrotu rogówki to środek gałki, nie środek samej czaszy rogówki. */
export function podlaczGalki(m: THREE.Mesh, katy: KatyWzroku, galka?: THREE.BufferGeometry): UniformyGalek {
  const u: UniformyGalek = { uGalkaBL: { value: new THREE.Matrix4() }, uGalkaBP: { value: new THREE.Matrix4() }, uGalkaSL: { value: new THREE.Matrix4() }, uGalkaSP: { value: new THREE.Matrix4() } };
  const sm = m as THREE.SkinnedMesh, dg = daneGalki(galka ?? m.geometry);
  const ik = sm.isSkinnedMesh ? sm.skeleton.bones.findIndex((b) => b.name === "head") : -1;
  const stary = m.onBeforeRender;
  const licz = () => {
    const yaw = katy.value.x, pitch = katy.value.y, zb = Math.atan(ROZSTAW_OCZU / Math.max(0.35, katy.value.z || 3)) + 0.007; // zbieżność: oba oczy patrzą w ten sam punkt (z — odległość do niego [m], 0 — rozmówca 3 m dalej); równoległe patrzyły „w próżnię”
    const wezlowy = ik >= 0; // macierze po skinningu zawsze (port WebGPU może mieć inny obiekt materiału niż ten w siatce)
    // obrót: oś Y (w lewo / w prawo, twarz patrzy w +z), oś X (w górę: pitch > 0 → oś optyczna ku +y)
    const inf = m.morphTargetInfluences;
    if (wezlowy) { // układ siatki po skinningu: S = bindMatrixInverse · (kość · odwrotność kości) · bindMatrix
      _S.multiplyMatrices(sm.bindMatrixInverse, sm.skeleton.bones[ik].matrixWorld).multiply(sm.skeleton.boneInverses[ik]).multiply(sm.bindMatrix); _Si.copy(_S).invert();
    }
    for (const s0 of [0, 1] as const) {
      _R.makeRotationFromEuler(_e.set(-pitch, yaw + (s0 === 0 ? -zb : zb), 0)); _c.copy(dg.c[s0]); const d = dg.d[s0];
      if (inf) for (let k = 0; k < inf.length && k * 3 < d.length; k++) { const w = inf[k]; if (w !== 0) { _c.x += d[k * 3] * w; _c.y += d[k * 3 + 1] * w; _c.z += d[k * 3 + 2] * w; } }
      _T.makeTranslation(_c.x, _c.y, _c.z); _Ti.makeTranslation(-_c.x, -_c.y, -_c.z);
      const B = (s0 === 0 ? u.uGalkaBL : u.uGalkaBP).value; B.multiplyMatrices(_T, _R).multiply(_Ti);
      if (wezlowy) (s0 === 0 ? u.uGalkaSL : u.uGalkaSP).value.multiplyMatrices(_S, B).multiply(_Si);
    }
  };
  m.onBeforeRender = function (r, s, c, g, mt, gr) { stary.call(this, r, s, c, g, mt, gr); licz(); }; m.userData.krokZywy = licz; // krokZywy: woła go też krok twarzy (twarzModelu) — silnik meczu pomija haki siatek ze szkieletem
  return u;
}

/** GLSL: deklaracje (vertex) i obrót pozycji / normalnej w układzie wiązania — przed morfami i skinningiem. */
export const GLSL_GALKI_DEKL = "uniform mat4 uGalkaBL; uniform mat4 uGalkaBP;\nmat4 galkaM() { return position.x > 0.0 ? uGalkaBL : uGalkaBP; }";
export const GLSL_GALKI_POZ = "transformed = (galkaM() * vec4(transformed, 1.0)).xyz;";
export const GLSL_GALKI_NORM = "objectNormal = mat3(galkaM()) * objectNormal;";

/** Doklejka do shadera siatki oka (onBeforeCompile): obrót gałki; `vPO` (gdy jest) liczony z obróconej pozycji. */
export function doklejGalki(sh: { vertexShader: string; uniforms: Record<string, unknown> }, u: UniformyGalek): void {
  sh.uniforms.uGalkaBL = u.uGalkaBL; sh.uniforms.uGalkaBP = u.uGalkaBP;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GLSL_GALKI_DEKL)
    .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + GLSL_GALKI_NORM)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + GLSL_GALKI_POZ);
}
