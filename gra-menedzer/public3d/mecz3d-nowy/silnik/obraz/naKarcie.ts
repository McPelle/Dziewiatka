// Dane, które po wysłaniu na kartę leżały drugi raz w pamięci strony: siatki trybun i upieczonych osób, gotowe tekstury strojów i twarzy tego meczu. Telefon zamyka kartę przeglądarki za sumę
// (strona + grafika), więc kopia znika zaraz po wysłaniu. Gdyby ktoś ją jednak czytał w trakcie meczu (promień, pomiar), wraca z karty. Tylko dla rzeczy zbudowanych dla jednego meczu: scena
// po stracie karty i tak powstaje od nowa, a wspólne modele (następny mecz wysyła je drugi raz) zostają w całości.
import * as THREE from "three";

type Tab = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
type Zrodlo = (THREE.BufferAttribute | THREE.InterleavedBuffer) & { onUpload(f: () => void): unknown };
let karta: WeakRef<WebGL2RenderingContext> | null = null;
/** karta bieżącej sceny (woła oszczednosc.bezPytanDoKarty) */ export const kartaSceny = (gl: unknown): void => { karta = gl && typeof (gl as WebGL2RenderingContext).getBufferSubData === "function" ? new WeakRef(gl as WebGL2RenderingContext) : null; };
/** pomiar: ile tablic i MB oddano, ile wróciło z karty, ile razy zabrakło danych */ export const stanKarty = { oddane: 0, mb: 0, wrocilo: 0, brak: 0, tekstury: 0, teksturyMb: 0 };
if (typeof window !== "undefined") (window as unknown as { __naKarcie?: unknown }).__naKarcie = stanKarty;
const zapisane = new WeakSet<object>();

function oddaj(a: Zrodlo, indeks: boolean): void {
  const gl = karta?.deref(), D = a.array as unknown as Tab; if (!gl || gl.isContextLost() || !D?.byteLength || Object.getOwnPropertyDescriptor(a, "array")?.get) return;
  const b = gl.getParameter(indeks ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null; if (!b) return; const T = D.constructor as new (n: number) => Tab, n = D.length;
  const zwykla = (w: Tab) => Object.defineProperty(a, "array", { configurable: true, enumerable: true, writable: true, value: w });
  stanKarty.oddane++; stanKarty.mb += D.byteLength / 1048576;
  Object.defineProperty(a, "array", { configurable: true, enumerable: true, set: zwykla, get: () => {
    const w = new T(n), g = gl; if (!g.isContextLost() && g.isBuffer(b)) { const byl = g.getParameter(g.COPY_READ_BUFFER_BINDING) as WebGLBuffer | null; g.bindBuffer(g.COPY_READ_BUFFER, b); g.getBufferSubData(g.COPY_READ_BUFFER, 0, w); g.bindBuffer(g.COPY_READ_BUFFER, byl); stanKarty.wrocilo++; }
    else if (stanKarty.brak++ < 3) console.warn("[mecz3d] tablica oddana na kartę, a karty już nie ma"); zwykla(w); return w; } });
}
/** Siatka zbudowana dla tego meczu: jej stałe atrybuty zostają tylko na karcie. Wołać przed pierwszym rysowaniem. */
export function tylkoNaKarcie(g: THREE.BufferGeometry | null | undefined): void {
  if (!g || g.userData.wspolna || !g.attributes.position) return; if (!g.boundingSphere) g.computeBoundingSphere();
  const zapisz = (a0: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, indeks: boolean) => { const a = ((a0 as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a0 as THREE.InterleavedBufferAttribute).data : a0) as Zrodlo; if (zapisane.has(a) || a.usage !== THREE.StaticDrawUsage) return; zapisane.add(a); a.onUpload(() => oddaj(a, indeks)); };
  for (const a of Object.values(g.attributes)) zapisz(a as THREE.BufferAttribute, false); if (g.index) zapisz(g.index, true);
}
/** Wszystko, co stoi w gałęzi sceny zbudowanej dla tego meczu (trybuny, bandy, dach): siatki bez szkieletu i kształtów. */
export const galazNaKarcie = (o: THREE.Object3D): void => o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.wspolna && !Object.keys(m.geometry?.morphAttributes ?? {}).length) tylkoNaKarcie(m.geometry); });
/** Tekstura tego meczu, której nikt już nie przemaluje: po wysłaniu znikają bajty wszystkich poziomów. */
export function teksturaNaKarcie(t: THREE.Texture | null | undefined): void {
  if (!t || t.userData.wspolna || zapisane.has(t)) return; zapisane.add(t); const byl = t.onUpdate as ((t: THREE.Texture) => void) | null;
  t.onUpdate = (() => { byl?.(t); const m = t.mipmaps as unknown as { data?: ArrayBufferView | null }[] | undefined, im = t.image as { data?: ArrayBufferView | null } | null; let b = 0; for (const q of m ?? []) if (q?.data) { b += q.data.byteLength; q.data = null; } if (im && ArrayBuffer.isView(im.data)) { b += im.data.byteLength; im.data = null; } if (b) { stanKarty.tekstury++; stanKarty.teksturyMb += b / 1048576; } }) as unknown as THREE.Texture["onUpdate"];
}
