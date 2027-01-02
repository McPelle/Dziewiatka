// Kształty osób (morfy) trafiały na kartę dwa razy. WebGL2 rysuje je z tekstury (WebGLMorphtargets), a three.js r170 wysyła je dodatkowo jako zwykłe bufory wierzchołków (WebGLGeometries.update,
// pętla „morph targets” — pozostałość po WebGL1), z których nikt nie czyta: 34 MB na starcie meczu 11 na 11 i ponad 80 MB po pierwszych zbliżeniach. Tu karta dostaje w ich miejsce puste bufory po 4 bajty.
// 2.3.0 (pamięć telefonu): to samo po stronie JS. (1) Siatka ma 81–105 kształtów, a rusza nią kilka–kilkanaście (but nie ma mimiki) — reszta to tablice samych zer: po jednym zdjęciu stroju 98 z 152 MB.
// Teraz wszystkie zera to widoki jednej wspólnej tablicy. (2) Kopia tekstury kształtów (Float32, do 39 MB na siatkę) zostawała w JS tak długo jak geometria — po wysłaniu na kartę jest oddawana.
// 2.3.0 (3) Na karcie to samo: tekstura miała warstwę na każdy kształt, także pusty (koszulka 81 warstw, 19 używanych — 10 MB zamiast 2,5). Idą tylko warstwy z treścią, a spis „kształt → warstwa”
// leży w nieużywanym kanale A pierwszej warstwy; cieniowanie czyta spis tylko dla kształtów, które w danej chwili coś ruszają. Numery i nazwy kształtów w grze się nie zmieniają.
import { wspolneWartosci } from "./wspolneWartosci";
import * as THREE from "three";

const morfy = new WeakSet<object>(); let nasluch = false;
/** Tablica kształtów: na karcie ma pusty bufor, więc nie da się jej stamtąd odczytać. */ export const jestKsztaltem = (T: object): boolean => morfy.has(T);
type Atr = { array?: object; data?: { array: object } }; const tablica = (a: unknown): object | undefined => (a as Atr | undefined)?.data?.array ?? (a as Atr | undefined)?.array;

// ——— wspólne zera ———
type Liczby = Float32Array | Int16Array | Int8Array | Uint8Array | Uint16Array; type Klasa = { new (n: number): Liczby; new (b: ArrayBufferLike, od: number, n: number): Liczby; name: string };
let ZERA = new ArrayBuffer(0); const widoki = new Map<string, Liczby>(), sprawdzone = new WeakSet<object>(), kl = (T: Liczby) => `${T.constructor.name}|${T.length}`;
/** Tablica samych zer tej samej klasy i długości: widok wspólnej pamięci (nie wolno do niej pisać — zapis przez set… atrybutu robi najpierw własną kopię). */
function zera(T: Liczby): Liczby { const k = kl(T); let w = widoki.get(k); if (!w) { if (ZERA.byteLength < T.byteLength) ZERA = new ArrayBuffer(Math.max(T.byteLength, 262144)); widoki.set(k, (w = new (T.constructor as unknown as Klasa)(ZERA, 0, T.length))); } return w; }
/** Czy kształt nic nie rusza (wspólne zera). */
export const pustyMorf = (a: unknown): boolean => { const T = tablica(a) as Liczby | undefined; return !!T && widoki.get(kl(T)) === T; };
const ZAPIS = ["set", "setX", "setY", "setZ", "setW", "setXY", "setXYZ", "setXYZW", "setComponent", "copyAt", "copyArray", "applyMatrix3", "applyMatrix4", "applyNormalMatrix", "transformDirection"] as const;
/** Jeden kształt: puste → wspólne zera. Zwraca oddane bajty. */
function jedenKsztalt(a: THREE.BufferAttribute | undefined): number {
  if (!a || sprawdzone.has(a) || (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || !ArrayBuffer.isView(a.array)) return 0; sprawdzone.add(a);
  const T = a.array as Liczby, n = T.length; if (pustyMorf(a)) return 0; let i = 0; while (i < n && T[i] === 0) i++; if (i < n) return 0;
  a.array = zera(T); kopiaPrzyZapisie(a); return T.byteLength;
}
/** Świeżo policzony kształt (np. zagęszczona koszulka) — od razu na wspólnych zerach, zanim uzbiera się ich sto. */
export function wspolneZero<A>(a: A): A { jedenKsztalt(a as unknown as THREE.BufferAttribute); return a; }
/** Puste kształty geometrii na wspólnych zerach. Liczby, nazwy i kolejność zostają; kto później wpisze coś do takiego kształtu, dostaje jego własną tablicę. Zwraca oddane bajty. */
export function wspolneZera(g: THREE.BufferGeometry | undefined): number { let b = 0; for (const l of Object.values(g?.morphAttributes ?? {})) for (const a of (l ?? []) as THREE.BufferAttribute[]) b += jedenKsztalt(a); return b; }
/** Kontrola: nikt nie wpisał liczby wprost do wspólnych zer (zmieniłby kształt wszystkim naraz). */
export const zeraCzyste = (): boolean => [...widoki.values()].every((t) => !(t as Float32Array).some((v) => v !== 0));
if (typeof window !== "undefined") (window as unknown as { __zeraCzyste?: () => boolean }).__zeraCzyste = zeraCzyste;
/** Osobno, żeby domknięcia nie trzymały w pamięci oddanej tablicy. */
function kopiaPrzyZapisie(a: THREE.BufferAttribute): void {
  const o = a as unknown as Record<string, unknown>, P = THREE.BufferAttribute.prototype as unknown as Record<string, (...x: unknown[]) => unknown>;
  for (const m of ZAPIS) if (typeof P[m] === "function") o[m] = function (...x: unknown[]) { if (pustyMorf(a)) a.array = new (a.array.constructor as unknown as Klasa)(a.array.length); for (const k of ZAPIS) delete o[k]; sprawdzone.delete(a); return P[m].apply(a, x); };
}
/** To samo dla całej postaci albo modelu: także części schowane i siatki zapasowe (przed zagęszczeniem, wygładzeniem, z krótszą nogawką), które na kartę nie idą. */
export function zeraWPostaci(korzen: THREE.Object3D): void {
  const byly = new Set<unknown>(), idz = (g: unknown) => { const q = g as THREE.BufferGeometry | null; if (!q?.isBufferGeometry || byly.has(q)) return; byly.add(q); wspolneZera(q); for (const v of Object.values(q.userData ?? {})) idz(v); };
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; idz(m.geometry); for (const v of Object.values(m.userData)) idz(v); });
}

const przejrzane = new WeakSet<THREE.BufferGeometry>();
/** Cała scena meczu po kawałku: także odmiany siatek czekające na zbliżenie albo inną pozę (userData siatki i geometrii). Kończy po `ms` milisekundach i zwraca false, gdy coś zostało —
 *  następne wywołanie rusza dalej. */
export function wspolneKsztalty(korzen: THREE.Object3D, ms = Infinity): boolean {
  const t0 = performance.now(), L: THREE.BufferGeometry[] = [], w = (x: unknown) => { const g = x as THREE.BufferGeometry | undefined; if (g?.isBufferGeometry && !przejrzane.has(g)) { przejrzane.add(g); L.push(g); for (const y of Object.values(g.userData)) w(y); } };
  let caly = true; korzen.traverse((o) => { if (!caly) return; w((o as THREE.Mesh).geometry); for (const x of Object.values(o.userData)) w(x); while (L.length) wspolneZera(L.pop()!); if (performance.now() - t0 > ms) caly = false; }); return caly;
}

/** Geometria zgłasza się w three.js (nasłuch „dispose”) tuż przed pierwszym wysłaniem — wtedy znane są jej morfy. Tablica używana też jako zwykły atrybut tej geometrii zostaje. */
function sluchaj(): void {
  if (nasluch) return; nasluch = true; const P = THREE.BufferGeometry.prototype as unknown as { addEventListener: (this: THREE.BufferGeometry, t: string, f: unknown) => void }, stare = P.addEventListener;
  P.addEventListener = function (t, f) { if (t === "dispose") { wspolneZera(this); let zwykle: Set<object | undefined> | null = null; for (const l of Object.values(this.morphAttributes)) for (const a of l ?? []) { const T = tablica(a); if (!T || morfy.has(T)) continue; zwykle ??= new Set(Object.values(this.attributes).map(tablica)); if (!zwykle.has(T)) morfy.add(T); } } return stare.call(this, t, f); };
  // tekstura kształtów powstaje w three.js (jedyna DataArrayTexture z liczbami Float32 w grze) i jest wysyłana raz; po utracie kontekstu buduje się od nowa z geometrii
  const oddaj = (t: THREE.Texture) => { const o = t.image as { data?: unknown } | null; if (o?.data instanceof Float32Array) o.data = null; };
  Object.defineProperty(THREE.DataArrayTexture.prototype, "onUpdate", { configurable: true, get(this: THREE.DataArrayTexture & { _poWyslaniu?: unknown }) { return this._poWyslaniu ?? (this.type === THREE.FloatType ? oddaj : null); }, set(this: { _poWyslaniu?: unknown }, f: unknown) { this._poWyslaniu = f; } });
}
// ——— tylko używane warstwy ———
const SPIS = 1000; // w kanale A: SPIS + numer warstwy, −SPIS = kształt pusty; wszystko pomiędzy (zwykle 0) = tekstura bez spisu, warstwa = numer kształtu
const ODCZYT = "ivec3 morphUV = ivec3( x, y, morphTargetIndex );", CH = THREE.ShaderChunk as unknown as Record<string, string>, UMIE_SPIS = CH.morphtarget_pars_vertex.includes(ODCZYT);
if (UMIE_SPIS) CH.morphtarget_pars_vertex = CH.morphtarget_pars_vertex.replace(ODCZYT, `float spis = texelFetch( morphTargetsTexture, ivec3( morphTargetIndex % morphTargetsTextureSize.x, morphTargetIndex / morphTargetsTextureSize.x, 0 ), 0 ).w;
		if ( spis < -${SPIS - 1}.5 ) return vec4( 0.0 );
		ivec3 morphUV = ivec3( x, y, spis > ${SPIS - 1}.5 ? int( spis - ${SPIS - 1}.5 ) : morphTargetIndex );`);
/** Zsuwa niepuste warstwy na początek tablicy (w miejscu — po wysłaniu i tak jest oddawana) i wpisuje spis. Zwraca liczbę warstw do wysłania; `d` = bez zmian. */
export function zsunWarstwy(T: Float32Array, w: number, h: number, d: number): number {
  const n = w * h * 4; if (!UMIE_SPIS || d < 2 || d >= SPIS || w * h < d || T.length !== n * d) return d;
  for (let i = 0; i < d; i++) if (T[i * 4 + 3] !== 0) return d; // kanał A zajęty (kształty z barwą)
  const spis: number[] = []; let k = 0; for (let i = 0; i < d; i++) { let j = i * n; const kon = j + n; while (j < kon && T[j] === 0) j++; if (j === kon) { spis.push(-SPIS); continue; } if (k !== i) T.copyWithin(k * n, i * n, kon); spis.push(SPIS + k++); }
  if (k === d) return d; if (!k) { T.fill(0, 0, n); k = 1; } spis.forEach((v, i) => { T[i * 4 + 3] = v; }); return k;
}
/** Odcisk treści (dwie niezależne sumy po 32 bity i rozmiar): te same kształty w kopii modelu, np. u dzieci z eskorty (inna głowa, ta sama mimika). */
export function odciskWarstw(T: Float32Array, ile: number, w: number, h: number): string { const U = new Uint32Array(T.buffer, T.byteOffset, ile); let a = 2166136261, b = 5381; for (let i = 0; i < ile; i++) { const v = U[i]; a = Math.imul(a ^ v, 16777619); b = (Math.imul(b, 33) + v) | 0; b ^= b >>> 15; } return `${w}x${h}x${ile}|${a >>> 0}|${b >>> 0}`; }
/** three.js przydziela pamięć tekstury i zaraz potem wysyła dane: przydział czeka na dane, bo dopiero one mówią, ile warstw trzeba. */
function tylkoUzywane(gl: WebGL2RenderingContext): void {
  const g = gl as unknown as { texStorage3D: (...a: unknown[]) => void; texSubImage3D: (...a: unknown[]) => void }, przydziel = g.texStorage3D.bind(gl), wyslij = g.texSubImage3D.bind(gl); let czeka: unknown[] | null = null;
  // ta sama treść drugi raz = ta sama tekstura na karcie: kopia zostaje pusta, a przy podpinaniu idzie oryginał; oryginał znika dopiero z ostatnią kopią
  const q = gl as unknown as { bindTexture: (...a: unknown[]) => void; deleteTexture: (...a: unknown[]) => void }, podepnij = q.bindTexture.bind(gl), usun = q.deleteTexture.bind(gl), wzor = new Map<string, object>(), klucz = new Map<object, string>(), kopie = new Map<object, object>(), ile = new Map<object, number>(), czekaNaKoniec = new Set<object>(); let biezaca: object | null = null;
  const zapomnij = (o: object) => { const k = klucz.get(o); if (k !== undefined) { klucz.delete(o); if (wzor.get(k) === o) wzor.delete(k); } ile.delete(o); czekaNaKoniec.delete(o); };
  (gl.canvas as HTMLCanvasElement | undefined)?.addEventListener?.("webglcontextlost", () => { wzor.clear(); klucz.clear(); kopie.clear(); ile.clear(); czekaNaKoniec.clear(); czeka = biezaca = null; }); // po odzyskaniu karty three.js robi wszystkie tekstury od nowa
  q.bindTexture = (t, o) => { if (t === gl.TEXTURE_2D_ARRAY) { biezaca = o as object | null; podepnij(t, (o && kopie.get(o as object)) ?? o); } else podepnij(t, o); };
  q.deleteTexture = (o) => { const x = o as object | null; if (!x) return; const or = kopie.get(x); if (or) { kopie.delete(x); const n = (ile.get(or) ?? 1) - 1; ile.set(or, n); if (n <= 0 && czekaNaKoniec.has(or)) { zapomnij(or); usun(or); } } else if ((ile.get(x) ?? 0) > 0) { czekaNaKoniec.add(x); return; } else zapomnij(x); usun(x); };
  const teraz = () => { if (czeka) { const c = czeka; czeka = null; przydziel(...c); } };
  g.texStorage3D = (...a) => { teraz(); if (a[0] === gl.TEXTURE_2D_ARRAY && a[1] === 1 && (a[2] === gl.RGBA32F || a[2] === gl.RGBA16F)) czeka = a; else przydziel(...a); };
  g.texSubImage3D = (...a) => { const c = czeka, T = a[10]; if (c && T instanceof Float32Array && a[4] === 0 && a[7] === c[5]) { const k = zsunWarstwy(T, c[3] as number, c[4] as number, c[5] as number); if (k < (c[5] as number)) { c[5] = k; a[7] = k; a[10] = T.subarray(0, (c[3] as number) * (c[4] as number) * 4 * k); } } if (c && T instanceof Float32Array && a[4] === 0 && a[7] === c[5] && biezaca) { const w = c[3] as number, h = c[4] as number, n = w * h * 4 * (c[5] as number), k = odciskWarstw(a[10] as Float32Array, n, w, h), or = wzor.get(k);
      if (or && or !== biezaca) { czeka = null; kopie.set(biezaca, or); ile.set(or, (ile.get(or) ?? 0) + 1); podepnij(a[0], or); return; } wzor.set(k, biezaca); klucz.set(biezaca, k); }
    teraz(); wyslij(...a); };
}
/** Wołać raz na renderer, przed pierwszym rysowaniem (obok morfyPolowki). */
export function morfyBezBuforow(r: THREE.WebGLRenderer): void {
  wspolneWartosci(); const gl = r.getContext?.() as (WebGL2RenderingContext & { __bezMorfow?: true }) | undefined; if (!gl || gl.__bezMorfow || typeof gl.texStorage3D !== "function") return; gl.__bezMorfow = true; sluchaj(); if (UMIE_SPIS && typeof gl.texSubImage3D === "function" && typeof gl.bindTexture === "function") tylkoUzywane(gl);
  const dane = gl.bufferData.bind(gl) as (...a: unknown[]) => void, czesc = gl.bufferSubData.bind(gl) as (...a: unknown[]) => void, o = gl as unknown as { bufferData: (...a: unknown[]) => void; bufferSubData: (...a: unknown[]) => void };
  o.bufferData = (...a) => (a[1] && typeof a[1] === "object" && morfy.has(a[1]) ? dane(a[0], 4, a[2]) : dane(...a)); o.bufferSubData = (...a) => { if (!(a[2] && typeof a[2] === "object" && morfy.has(a[2]))) czesc(...a); };
}
