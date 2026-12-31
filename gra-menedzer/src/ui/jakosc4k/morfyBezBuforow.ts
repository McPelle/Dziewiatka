// Kształty osób (morfy) trafiały na kartę dwa razy. WebGL2 rysuje je z tekstury (WebGLMorphtargets), a three.js r170 wysyła je dodatkowo jako zwykłe bufory wierzchołków (WebGLGeometries.update,
// pętla „morph targets” — pozostałość po WebGL1), z których nikt nie czyta: 34 MB na starcie meczu 11 na 11 i ponad 80 MB po pierwszych zbliżeniach. Tu karta dostaje w ich miejsce puste bufory po 4 bajty.
import * as THREE from "three";

const morfy = new WeakSet<object>(); let nasluch = false;
type Atr = { array?: object; data?: { array: object } }; const tablica = (a: unknown): object | undefined => (a as Atr | undefined)?.data?.array ?? (a as Atr | undefined)?.array;
/** Większość kształtów (kości policzkowe, nos, wiek…) nie rusza koszulki, dłoni ani butów: 40% tablic to same zera, osobne w każdej siatce. Dostają jedną wspólną tablicę zer tej samej długości. */
const zera = new Map<string, Float32Array | Int16Array>();
export function wspolneZero<A>(a: A): A {
  const b = a as { isBufferAttribute?: boolean; array?: Float32Array | Int16Array }, t = b.array; if (!b.isBufferAttribute || !(t instanceof Float32Array || t instanceof Int16Array) || t.length < 64) return a;
  const k = (t instanceof Float32Array ? "f" : "i") + t.length, z = zera.get(k); if (z === t) return a; for (let i = 0; i < t.length; i++) if (t[i] !== 0) return a; if (z) b.array = z; else zera.set(k, t); return a;
}
/** Kontrola: nikt nie wpisał liczby do wspólnych zer (zmieniłby kształt wszystkim naraz). */
export const zeraCzyste = (): boolean => [...zera.values()].every((t) => !(t as Float32Array).some((v) => v !== 0));
if (typeof window !== "undefined") (window as unknown as { __zeraCzyste?: () => boolean }).__zeraCzyste = zeraCzyste;
const przejrzane = new WeakSet<THREE.BufferGeometry>();
/** To samo dla odmian siatek, które czekają na zbliżenie albo inną pozę (userData siatki i geometrii) i nie są jeszcze na karcie: w meczu 11 na 11 kolejne 90 MB zer. Kończy po `ms` milisekundach
 *  i zwraca false, gdy coś zostało — następne wywołanie rusza dalej. */
export function wspolneKsztalty(korzen: THREE.Object3D, ms = Infinity): boolean {
  const t0 = performance.now(), L: THREE.BufferGeometry[] = [], w = (x: unknown) => { const g = x as THREE.BufferGeometry | undefined; if (g?.isBufferGeometry && !przejrzane.has(g)) { przejrzane.add(g); L.push(g); for (const y of Object.values(g.userData)) w(y); } };
  let caly = true; korzen.traverse((o) => { if (!caly) return; w((o as THREE.Mesh).geometry); for (const x of Object.values(o.userData)) w(x); while (L.length) for (const l of Object.values(L.pop()!.morphAttributes)) for (const a of l ?? []) wspolneZero(a); if (performance.now() - t0 > ms) caly = false; }); return caly;
}
/** Geometria zgłasza się w three.js (nasłuch „dispose”) tuż przed pierwszym wysłaniem — wtedy znane są jej morfy. Tablica używana też jako zwykły atrybut tej geometrii zostaje. */
function sluchaj(): void {
  if (nasluch) return; nasluch = true; const P = THREE.BufferGeometry.prototype as unknown as { addEventListener: (this: THREE.BufferGeometry, t: string, f: unknown) => void }, stare = P.addEventListener;
  P.addEventListener = function (t, f) { if (t === "dispose") { let zwykle: Set<object | undefined> | null = null; for (const l of Object.values(this.morphAttributes)) for (const a of l ?? []) { wspolneZero(a); const T = tablica(a); if (!T || morfy.has(T)) continue; zwykle ??= new Set(Object.values(this.attributes).map(tablica)); if (!zwykle.has(T)) morfy.add(T); } } return stare.call(this, t, f); };
}
/** Tekstura kształtów powstaje w three.js z tablicy liczb czterokrotnie szerszej niż trzeba i po wysłaniu na kartę dalej ją trzyma: 170 MB zwykłej pamięci w meczu 11 na 11. Nikt jej już nie czyta
 *  (po utracie karty three.js buduje teksturę od nowa z geometrii), więc po wysłaniu znika. Poznajemy ją po tym, że nadano jej dane zmiennoprzecinkowe w warstwach i nie ma nazwy — gra sama takich nie tworzy. */
let zwalnia = false; export const zwolnioneKopie = { ile: 0, mb: 0 };
function zwalniajPoWyslaniu(): void {
  if (zwalnia) return; zwalnia = true; type T = Omit<THREE.DataArrayTexture, "onUpdate"> & { onUpdate: null | (() => void) }; const P = THREE.DataArrayTexture.prototype as unknown as { addEventListener: (this: T, t: string, f: unknown) => void }, stare = P.addEventListener;
  P.addEventListener = function (t, f) { if (t === "dispose" && this.isDataArrayTexture && this.type === THREE.FloatType && !this.name && !this.onUpdate) this.onUpdate = () => { const o = this.image as unknown as { data: Float32Array | null }; if (!o?.data) return; zwolnioneKopie.ile++; zwolnioneKopie.mb += o.data.byteLength / 1048576; o.data = null; this.onUpdate = null; }; return stare.call(this, t, f); };
}
/** Wołać raz na renderer, przed pierwszym rysowaniem (obok morfyPolowki). */
export function morfyBezBuforow(r: THREE.WebGLRenderer): void {
  const gl = r.getContext?.() as (WebGL2RenderingContext & { __bezMorfow?: true }) | undefined; if (!gl || gl.__bezMorfow || typeof gl.texStorage3D !== "function") return; gl.__bezMorfow = true; sluchaj(); zwalniajPoWyslaniu();
  const dane = gl.bufferData.bind(gl) as (...a: unknown[]) => void, czesc = gl.bufferSubData.bind(gl) as (...a: unknown[]) => void, o = gl as unknown as { bufferData: (...a: unknown[]) => void; bufferSubData: (...a: unknown[]) => void };
  o.bufferData = (...a) => (a[1] && typeof a[1] === "object" && morfy.has(a[1]) ? dane(a[0], 4, a[2]) : dane(...a)); o.bufferSubData = (...a) => { if (!(a[2] && typeof a[2] === "object" && morfy.has(a[2]))) czesc(...a); };
}
