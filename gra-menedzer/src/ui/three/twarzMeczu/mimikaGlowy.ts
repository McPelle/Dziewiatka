// Głowa planu bliskiego w nowym meczu bez tekstury wszystkich kształtów. 2.3.0: tylko „Średni” (lodKsztalt.lekkaGlowa); pozostałe profile mają po staremu. Dotąd karta trzymała 101 kształtów × 18 851 punktów (19 MB), a każdy punkt głowy sumował w każdej klatce ok. 60 z nich,
// choć prawie wszystkie są stałe: to budowa twarzy i ciała tej osoby. Teraz kształt osoby jest policzony raz i leży przy jej siatce (`aKsz`: przesunięcie punktu względem wspólnej głowy, 0,15 MB na osobę widzianą z bliska),
// a na karcie zostaje wspólna dla wszystkich tablica samej mimiki (miny, mowa, mruganie, domknięcie warg) — i tylko dla punktów, które nią ruszają. `position` zostaje wspólne i spoczynkowe, bo shader skóry liczy z niego
// strefy twarzy, brwi i zarost. Wagi czyta się z tej samej listy morphTargetInfluences co dotąd, więc reszta gry (twarzZywa, twarzModelu) nic o tym nie wie. Siatka z kształtami zostaje w `userData.geoBaza` dla liczących na procesorze.
import * as THREE from "three";
import { zabierzTablice } from "../../mecz2/silnik/obraz/leniwaTablica"; import { atrybutNaKarcie } from "../../mecz2/silnik/obraz/naKarcie";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** kształty, które ruszają się w trakcie meczu; każdy inny, gdyby się jednak zmienił, przelicza `aKsz` od nowa */
const RUCHOME = /^(e_|domk_)|^powieki4k$/;
/** ile kształtów mimiki naraz (spokojna twarz ma 10–15, krzyk ok. 18), szerokość tablicy na karcie */ const MAKS = 24, SZER = 256;

export const GLSL_MIMIKA_DEKL = /* glsl */ `#ifdef MIMIKA_GLOWY
attribute vec4 aKsz; attribute float aMim; uniform highp sampler2DArray uMimT; uniform vec2 uMimW[${MAKS}]; uniform float uMimN; uniform float uKszS;
#endif
`;
/** po `#include <begin_vertex>`; siatka bez tych atrybutów (uda i ręce z tym samym materiałem, wypiek mapy twarzy) czyta zera i zostaje, jaka była */
export const GLSL_MIMIKA = /* glsl */ `#ifdef MIMIKA_GLOWY
  transformed += aKsz.xyz * uKszS;
  if (aMim > 0.5) { int nM = int(aMim + 0.5) - 1; ivec2 pM = ivec2(nM % ${SZER}, nM / ${SZER}); for (int i = 0; i < ${MAKS}; i++) { if (float(i) > uMimN - 0.5) break; transformed += texelFetch(uMimT, ivec3(pM, int(uMimW[i].x + 0.5)), 0).xyz * uMimW[i].y; } }
#endif
`;

const ZRODLA = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Siatka z kształtami, z której powstała lekka głowa (wspólna dla wszystkich osób); każda inna — bez zmian. */
export const zrodloGlowy = (g: THREE.BufferGeometry): THREE.BufferGeometry => ZRODLA.get(g) ?? g;
interface Wspolne { t: THREE.DataArrayTexture; /** numer punktu w tablicy + 1; 0 — mimika go nie rusza */ nr: THREE.BufferAttribute; /** kształt → warstwa, −1: kształt osoby */ warstwa: Int16Array; /** największe przesunięcie w warstwie [m] */ sila: Float32Array }
const WSPOLNE = new WeakMap<object, Wspolne>();
const tablica = (a: Atr): { D: ArrayLike<number>; s: number; o: number; dz: number } => { const z = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null, D = (z ? z.data.array : (a as THREE.BufferAttribute).array) as ArrayLike<number> & { BYTES_PER_ELEMENT: number }; return { D, s: z ? z.data.stride : a.itemSize, o: z?.offset ?? 0, dz: a.normalized ? 2 ** (D.BYTES_PER_ELEMENT * 8 - 1) - 1 : 1 }; };
/** Wspólna tablica mimiki modelu: liczona raz na komplet kształtów. */
function wspolne(M: readonly Atr[], d: Record<string, number>, n: number): Wspolne | null {
  const L = Object.entries(d).filter(([k, j]) => RUCHOME.test(k) && M[j]).map(([, j]) => j).sort((a, b) => a - b); if (!L.length) return null; const kl = M[L[0]] as object, z = WSPOLNE.get(kl); if (z) return z;
  const warstwa = new Int16Array(M.length).fill(-1), rusza = new Uint8Array(n), pelne: number[] = [], sila: number[] = [];
  for (const j of L) { const { D, s, o, dz } = tablica(M[j]); let maks = 0; for (let i = 0, k = o; i < n; i++, k += s) { const q = Math.max(Math.abs(D[k]), Math.abs(D[k + 1]), Math.abs(D[k + 2])) / dz; if (q > 1e-5) { rusza[i] = 1; if (q > maks) maks = q; } } if (maks > 0) { warstwa[j] = pelne.length; pelne.push(j); sila.push(maks); } else warstwa[j] = -2; /* kształt bez ruchu w tej siatce */ }
  const nr = new Uint16Array(n); let ile = 0; for (let i = 0; i < n; i++) if (rusza[i]) nr[i] = ++ile; if (!ile || ile > 65000) return null; const wys = Math.ceil(ile / SZER), H = THREE.DataUtils.toHalfFloat;
  const licz = (): Uint16Array => { const T = new Uint16Array(SZER * wys * 4 * pelne.length); pelne.forEach((j, q) => { const { D, s, o, dz } = tablica(M[j]); for (let i = 0, k = o; i < n; i++, k += s) { if (!nr[i]) continue; const c = (q * SZER * wys + nr[i] - 1) * 4; for (let e = 0; e < 3; e++) { const x = D[k + e]; if (x) T[c + e] = H(x / dz); } } }); return T; };
  const t = new THREE.DataArrayTexture(null, SZER, wys, pelne.length); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.name = "mimikaGlow"; t.userData.wspolna = true;
  const im = t.image as unknown as { data: Uint16Array | null }, odloz = (): void => { Object.defineProperty(im, "data", { configurable: true, enumerable: true, get: () => { const T = licz(); Object.defineProperty(im, "data", { configurable: true, enumerable: true, writable: true, value: T }); return T; } }); }; odloz(); t.onUpdate = odloz as unknown as THREE.DataArrayTexture["onUpdate"]; /* 1,5 MB liczone na czas wysyłania na kartę (każdy mecz ma nową), potem znika ze strony */ t.needsUpdate = true;
  const w = { t, nr: new THREE.BufferAttribute(nr, 1), warstwa, sila: Float32Array.from(sila) }; WSPOLNE.set(kl, w); return w;
}

/** Tablica atrybutu liczona dopiero, gdy karta pierwszy raz jej potrzebuje; po wysłaniu zostaje tylko na karcie. */
function naZadanie(a: THREE.BufferAttribute, licz: () => Int16Array): void { zabierzTablice(a as never, () => { const T = licz(); (a as { array: unknown }).array = T; return T as never; }); atrybutNaKarcie(a as never); }

/** Zamienia siatkę głowy na lekką. `wypal` — siatka z wpisanym kształtem (lodKsztalt.wypalona). Zwraca, czy się udało (inaczej zostaje tekstura kształtów). Wołać po złożeniu postaci, przed pierwszym rysowaniem. */
export function mimikaNaKarcie(m: THREE.SkinnedMesh, wypal: (g: THREE.BufferGeometry, M: Atr[], wagi: readonly number[]) => THREE.BufferGeometry): boolean {
  const g = m.geometry, M = g.morphAttributes.position as Atr[] | undefined, d = m.morphTargetDictionary, mat = m.material as THREE.Material, U = mat.userData?.twarz as Record<string, THREE.IUniform> | undefined, P = g.getAttribute("position") as Atr, n = P?.count ?? 0;
  if (!M || M.length < 40 || !d || !m.morphTargetInfluences || !U || Array.isArray(m.material) || !g.morphTargetsRelative || g.morphAttributes.normal || !g.userData.postac4k || n > 65535) return false; const q = wspolne(M, d, n); if (!q) return false;
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]); h.setAttribute("aMim", q.nr); h.setIndex(g.getIndex()); for (const r of g.groups) h.addGroup(r.start, r.count, r.materialIndex); h.setDrawRange(g.drawRange.start, g.drawRange.count); h.userData = g.userData; h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.name = g.name;
  const stale: number[] = []; for (let j = 0; j < M.length; j++) if (q.warstwa[j] === -1) stale.push(j); const wpisane = new Float32Array(stale.length), B = new Float32Array(MAKS * 2); let skala = 1, gotowe = false, ile = 0;
  const wagi = (): number[] => m.morphTargetInfluences as number[];
  const ksztalt = (): Int16Array => { // kształt osoby: suma stałych kształtów z jej wagami
    const W = wagi(), w0 = W.map((x, j) => (q.warstwa[j] === -1 ? x : 0)); stale.forEach((j, i) => { wpisane[i] = W[j] ?? 0; }); const A = tablica(wypal(g, M, w0).getAttribute("position") as Atr), Z = tablica(P), R = new Float32Array(n * 3); let maks = 1e-6;
    for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { const x = A.D[A.o + i * A.s + e] / A.dz - Z.D[Z.o + i * Z.s + e] / Z.dz; R[i * 3 + e] = x; const b = Math.abs(x); if (b > maks) maks = b; }
    skala = maks; const T = new Int16Array(n * 4), k = 32767 / maks; for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) T[i * 4 + e] = Math.round(R[i * 3 + e] * k); gotowe = true; return T; };
  const a = new THREE.BufferAttribute(new Int16Array(0), 4, true); (a as { count: number }).count = n; a.name = "aKsz"; naZadanie(a, ksztalt); h.setAttribute("aKsz", a);
  const mimika = (): void => { // wagi tej klatki; gdy jest ich za dużo, odpadają najsłabsze
    const W = wagi(); ile = 0; for (let j = 0; j < q.warstwa.length; j++) { const l = q.warstwa[j], x = W[j]; if (l < 0 || !(Math.abs(x) > 1e-4)) continue; if (ile < MAKS) { B[ile * 2] = l; B[ile * 2 + 1] = x; ile++; continue; } let s = 0, naj = 1e9; for (let i = 0; i < MAKS; i++) { const f = Math.abs(B[i * 2 + 1]) * q.sila[B[i * 2]]; if (f < naj) { naj = f; s = i; } } if (Math.abs(x) * q.sila[l] > naj) { B[s * 2] = l; B[s * 2 + 1] = x; } } };
  const sprawdz = (): number => { if (gotowe) { const W = wagi(); for (let i = 0; i < stale.length; i++) if (Math.abs((W[stale[i]] ?? 0) - wpisane[i]) > 1e-3) { a.array = ksztalt(); a.needsUpdate = true; break; } } return skala; };
  const K: Record<string, THREE.IUniform> = { uMimT: { value: q.t }, uMimW: { get value() { mimika(); return B; } } as THREE.IUniform, uMimN: { get value() { mimika(); return ile; } } as THREE.IUniform, uKszS: { get value() { return sprawdz(); } } as THREE.IUniform };
  Object.assign(U, K); mat.defines = { ...(mat.defines ?? {}), MIMIKA_GLOWY: "" }; mat.needsUpdate = true;
  // mapa cienia z bliska musi mieć tę samą twarz: cień z głowy wspólnej kładłby się łatami na policzkach osoby szczuplejszej
  const md = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); md.defines = { MIMIKA_GLOWY: "" }; md.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, K); sh.vertexShader = GLSL_MIMIKA_DEKL + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + GLSL_MIMIKA); }; md.customProgramCacheKey = () => "cienGlowy"; m.customDepthMaterial = md;
  m.userData.geoBaza = g; ZRODLA.set(h, g); m.geometry = h; return true;
}
