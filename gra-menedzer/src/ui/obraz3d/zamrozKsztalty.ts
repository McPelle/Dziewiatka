// Zdjęcie to jedna chwila: osoba ma już swój kształt (budowa, wiek, twarz, mina), więc 81–105 kształtów na każdej siatce nie musi leżeć na karcie osobno. Skóra głowy i ciała 4K miała z nich
// teksturę 39 MB, koszulka 20 MB, a cała postać ok. 110 MB (i drugie tyle w pamięci JS). Tu kształty z bieżącymi wagami składają się na procesorze w jeden na siatkę: ten sam obraz, ok. 1,5 MB,
// i jeden odczyt tekstury na wierzchołek zamiast kilkudziesięciu. Położenie bazowe zostaje osobno — shadery stroju i skóry rysują wzór według niego.
import * as THREE from "three";
import { pustyMorf, zeraWPostaci } from "../jakosc4k/morfyBezBuforow";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Suma kształtów z wagami (przesunięcia n × 3); null — nic się nie rusza. `B` — baza, gdy kształty podane są jako położenia, nie przesunięcia. */
export function sumaKsztaltow(l: readonly Atr[] | undefined, w: readonly number[] | undefined, B: Atr | null): Float32Array | null {
  let o: Float32Array | null = null, sw = 0; if (!l || !w) return null;
  for (let k = 0; k < l.length; k++) { const x = w[k] ?? 0, a = l[k]; if (!x || !a || (pustyMorf(a) && !B)) continue; o ??= new Float32Array(a.count * 3); sw += x; const T = (a as THREE.BufferAttribute).array;
    if (!(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && T instanceof Float32Array && a.itemSize === 3) for (let i = 0; i < o.length; i++) o[i] += T[i] * x;
    else for (let i = 0; i < a.count; i++) { o[i * 3] += a.getX(i) * x; o[i * 3 + 1] += a.getY(i) * x; o[i * 3 + 2] += a.getZ(i) * x; } }
  if (o && B) for (let i = 0; i < B.count; i++) { o[i * 3] -= B.getX(i) * sw; o[i * 3 + 1] -= B.getY(i) * sw; o[i * 3 + 2] -= B.getZ(i) * sw; }
  return o;
}
const bezHaka = () => undefined;
/** Jedna klatka życia postaci bez rysowania: szkielet, mina, oczy, kołnierz i opaska liczą się w hakach siatek (te same i w tej samej kolejności co przy render()). */
export function hakiKlatki(r: THREE.WebGLRenderer, scena: THREE.Scene, kam: THREE.Camera, korzen: THREE.Object3D): void {
  scena.updateMatrixWorld(true); kam.updateMatrixWorld(); if (r.info?.render) r.info.render.frame++; // haki liczą się raz na numer klatki
  const siatki: THREE.Mesh[] = []; korzen.traverseVisible((x) => { if ((x as THREE.Mesh).isMesh) siatki.push(x as THREE.Mesh); }); siatki.sort((a, b) => a.renderOrder - b.renderOrder);
  for (const m of siatki) { try { m.onBeforeRender(r, scena, kam, m.geometry, (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material, null as unknown as THREE.Group); } catch { /* ten hak nic nie zmienia */ } }
}
/** Zamraża wszystko, co widać pod `korzen`: haki klatki (szkielet, mina, oczy, kołnierz, opaska) liczą się raz, teraz; potem każda siatka dostaje lekką geometrię na tych samych danych z jednym złożonym
 *  kształtem, a niewidoczne części (dalsze plany, ciało pod strojem) schodzą ze sceny. Wołać tuż przed rysowaniem; postać po tym nadaje się już tylko do tego jednego obrazu. */
export function zamrozKsztalty(r: THREE.WebGLRenderer, scena: THREE.Scene, kam: THREE.Camera, korzen: THREE.Object3D): { siatki: number; wierzcholki: number } {
  hakiKlatki(r, scena, kam, korzen); zeraWPostaci(korzen); // siatki źródłowe zostają w pamięciach podręcznych modelu, a na kartę już nie trafią
  const ukryte: THREE.Object3D[] = [], stat = { siatki: 0, wierzcholki: 0 }; korzen.traverse((x) => { if (!x.visible) ukryte.push(x); }); for (const x of ukryte) x.removeFromParent();
  korzen.traverse((x) => { const m = x as THREE.Mesh; m.onBeforeRender = bezHaka; m.onBeforeShadow = bezHaka; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return; const g = m.geometry, h = new THREE.BufferGeometry(); h.name = g.name;
    for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex); h.setDrawRange(g.drawRange.start, g.drawRange.count); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; h.userData = g.userData;
    const wzgl = g.morphTargetsRelative, w = m.morphTargetInfluences, P = sumaKsztaltow(g.morphAttributes.position, w, wzgl ? null : (g.getAttribute("position") as Atr)), N = P && sumaKsztaltow(g.morphAttributes.normal, w, wzgl ? null : (g.getAttribute("normal") as Atr));
    if (P) { h.morphAttributes.position = [new THREE.BufferAttribute(P, 3)]; if (N) h.morphAttributes.normal = [new THREE.BufferAttribute(N, 3)]; h.morphTargetsRelative = true; m.morphTargetInfluences = [1]; m.morphTargetDictionary = { osoba: 0 }; } else { m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; }
    m.geometry = h; stat.siatki++; stat.wierzcholki += g.getAttribute("position")?.count ?? 0; });
  return stat;
}
