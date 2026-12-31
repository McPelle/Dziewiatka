// Kształty osób (morfy) trafiały na kartę dwa razy. WebGL2 rysuje je z tekstury (WebGLMorphtargets), a three.js r170 wysyła je dodatkowo jako zwykłe bufory wierzchołków (WebGLGeometries.update,
// pętla „morph targets” — pozostałość po WebGL1), z których nikt nie czyta: 34 MB na starcie meczu 11 na 11 i ponad 80 MB po pierwszych zbliżeniach. Tu karta dostaje w ich miejsce puste bufory po 4 bajty.
import * as THREE from "three";

const morfy = new WeakSet<object>(); let nasluch = false;
type Atr = { array?: object; data?: { array: object } }; const tablica = (a: unknown): object | undefined => (a as Atr | undefined)?.data?.array ?? (a as Atr | undefined)?.array;
/** Geometria zgłasza się w three.js (nasłuch „dispose”) tuż przed pierwszym wysłaniem — wtedy znane są jej morfy. Tablica używana też jako zwykły atrybut tej geometrii zostaje. */
function sluchaj(): void {
  if (nasluch) return; nasluch = true; const P = THREE.BufferGeometry.prototype as unknown as { addEventListener: (this: THREE.BufferGeometry, t: string, f: unknown) => void }, stare = P.addEventListener;
  P.addEventListener = function (t, f) { if (t === "dispose") { let zwykle: Set<object | undefined> | null = null; for (const l of Object.values(this.morphAttributes)) for (const a of l ?? []) { const T = tablica(a); if (!T || morfy.has(T)) continue; zwykle ??= new Set(Object.values(this.attributes).map(tablica)); if (!zwykle.has(T)) morfy.add(T); } } return stare.call(this, t, f); };
}
/** Wołać raz na renderer, przed pierwszym rysowaniem (obok morfyPolowki). */
export function morfyBezBuforow(r: THREE.WebGLRenderer): void {
  const gl = r.getContext?.() as (WebGL2RenderingContext & { __bezMorfow?: true }) | undefined; if (!gl || gl.__bezMorfow || typeof gl.texStorage3D !== "function") return; gl.__bezMorfow = true; sluchaj();
  const dane = gl.bufferData.bind(gl) as (...a: unknown[]) => void, czesc = gl.bufferSubData.bind(gl) as (...a: unknown[]) => void, o = gl as unknown as { bufferData: (...a: unknown[]) => void; bufferSubData: (...a: unknown[]) => void };
  o.bufferData = (...a) => (a[1] && typeof a[1] === "object" && morfy.has(a[1]) ? dane(a[0], 4, a[2]) : dane(...a)); o.bufferSubData = (...a) => { if (!(a[2] && typeof a[2] === "object" && morfy.has(a[2]))) czesc(...a); };
}
