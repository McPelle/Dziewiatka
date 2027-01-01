// Szybsze budowanie postaci na starcie meczu — te same liczby, mniej liczenia (wygląd bez zmian: narzedzia/zrzut-postaci.mjs --porownaj).
// Pomiar przed (11 × 11, ok. 100 osób): start sceny 172 s na maszynie testowej, z tego ok. 100 s w postaciach — 81 morfów na każdy wierzchołek przez getX(),
// choć niezerowych jest co dziesiąty; mapa czaszki liczona każdemu, a potrzebna tylko włosom spiętym i czapkom; tekstury zapisywane do PNG przy kopii materiału.
// Wpięcie: łatki w podlaczenie/laty.mjs (lodKsztalt, ksztaltTwarzy4k, wlosyModelu, karty, odziez3d, kibiceZBliska).
import * as THREE from "three";
import { zabierzTablice, type Leniwy } from "./leniwaTablica";
import { pustyMorf, wspolneZero } from "../../../../src/ui/jakosc4k/morfyBezBuforow";

type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
type Tab = { readonly length: number; [i: number]: number };
/** Tablica atrybutu bez pośredników: wartość = D[o + i·s + c] / dz (dokładnie to, co getX/getY/getZ). */
interface Widok { D: Tab; s: number; o: number; dz: number; n: number }
const DZIELNIK = (a: Tab): number => (a instanceof Int16Array ? 32767 : a instanceof Uint16Array ? 65535 : a instanceof Int8Array ? 127 : a instanceof Uint8Array ? 255 : a instanceof Int32Array ? 2147483647 : a instanceof Uint32Array ? 4294967295 : 1);
export function widok(a: Atr): Widok {
  const il = a as THREE.InterleavedBufferAttribute; if (il.isInterleavedBufferAttribute) { const D = il.data.array as unknown as Tab; return { D, s: il.data.stride, o: il.offset, dz: il.normalized ? DZIELNIK(D) : 1, n: il.count }; }
  const b = a as THREE.BufferAttribute, D = b.array as unknown as Tab; return { D, s: b.itemSize, o: 0, dz: b.normalized ? DZIELNIK(D) : 1, n: b.count };
}
const wersja = (a: Atr): number => ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data.version : (a as THREE.BufferAttribute).version);

/** Morf zapisany rzadko: numery wierzchołków z przesunięciem i ich surowe wartości (dzielone przez `dz` przy użyciu); `min`/`max` — jak Box3.setFromBufferAttribute. */
export interface Rzadki { w: number; /** tablica, z której powstał; null — pełnej już nie ma */ src: Tab | null; nr: Uint16Array | Uint32Array; d: Int16Array | Int8Array | Float64Array; dz: number; min: THREE.Vector3; max: THREE.Vector3; /** ułamki zapisane w 16 bitach: pełna tablica = d / dz */ ulamki: boolean }
const RZ = new WeakMap<object, Rzadki>();
function policz(v: Widok, w: number): Rzadki {
  const { D, s, o, n } = v; let { dz } = v, ile = 0, mx = 0; const ulamki = D instanceof Float32Array || D instanceof Float64Array;
  for (let i = 0, k = o; i < n; i++, k += s) { const x = D[k], y = D[k + 1], z = D[k + 2]; if (x === 0 && y === 0 && z === 0) continue; ile++; if (ulamki) { const a = Math.max(x < 0 ? -x : x, y < 0 ? -y : y, z < 0 ? -z : z); if (a > mx) mx = a; } }
  const dobre = ulamki && mx > 0 && mx < 1e6, razy = dobre ? 32767 / mx : 1, nr = n > 65535 ? new Uint32Array(ile) : new Uint16Array(ile), d = dobre || D instanceof Int16Array ? new Int16Array(ile * 3) : D instanceof Int8Array ? new Int8Array(ile * 3) : new Float64Array(ile * 3), dol = dz > 1 && !(D instanceof Uint8Array || D instanceof Uint16Array || D instanceof Uint32Array) ? -dz : -Infinity; if (dobre) dz = razy;
  const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity); let q = 0;
  for (let i = 0, k = o; i < n; i++, k += s) { const x = D[k], y = D[k + 1], zz = D[k + 2]; if (x === 0 && y === 0 && zz === 0) continue; nr[q] = i; const a0 = dobre ? Math.round(x * razy) : x < dol ? dol : x, a1 = dobre ? Math.round(y * razy) : y < dol ? dol : y, a2 = dobre ? Math.round(zz * razy) : zz < dol ? dol : zz; d[q * 3] = a0; d[q * 3 + 1] = a1; d[q * 3 + 2] = a2; q++;
    const X = a0 / dz, Y = a1 / dz, Z = a2 / dz; if (X < min.x) min.x = X; if (Y < min.y) min.y = Y; if (Z < min.z) min.z = Z; if (X > max.x) max.x = X; if (Y > max.y) max.y = Y; if (Z > max.z) max.z = Z; }
  if (ile < n) { min.min(ZERO); max.max(ZERO); } return { w, src: D, nr, d, dz, min, max, ulamki: dobre };
}
export function rzadki(a: Atr): Rzadki {
  const w = wersja(a), c = CHUDE.get(a), t = (a as unknown as Leniwy)._t; if (c) { if (!t || t === c.D || t === c.Z) { if (c.r.w === w) return c.r; } else if (!c.D) CHUDE.delete(a); /* ktoś wstawił inną tablicę */ } const v = widok(a), z = RZ.get(a); if (z && z.w === w && z.src === v.D) return z;
  const r = policz(v, w); RZ.set(a, r); doOdchudzenia(a); return r;
}

// ——— kształty osób w pamięci tylko raz ———
// Każda część ciała ma 81–105 kształtów po 12 B na wierzchołek, a przesunięty jest mniej niż co czwarty punkt; obok leżała skrócona kopia do szybkiego liczenia i trzecia, wysłana już na kartę. Pomiar (11 na 11,
// iPhone Pro Max): 325 MB z 846 MB danych meczu. Zostaje sama skrócona: numer punktu i przesunięcie w 16 bitach (10 cm z dokładnością 1,5 µm). Pełna tablica powstaje na chwilę, gdy ktoś jej zażąda (wysłanie
// kształtów na kartę, pętle po getX), i znika po tym zadaniu.
interface Chudy { r: Rzadki; D: Tab | null; T: new (n: number) => Tab; ile: number; /** wspólne zera, gdy kształt niczego nie rusza */ Z?: Tab; /** w którym obiegu ktoś ostatnio czytał */ u: number }
const CHUDE = new WeakMap<object, Chudy>(), KOLEJKA = new Set<THREE.BufferAttribute>(), PELNE = new Set<THREE.BufferAttribute>(); let zegar = false; const len = (a: unknown) => a as Leniwy;
/** Pełna tablica, z której ktoś właśnie korzysta, zostaje jeszcze ok. pół sekundy (budowa osoby w krokach wraca do niej po każdym oddechu; zwijana od razu rozwijała się na nowo setki razy), ale wszystkie razem do 48 MB. */
const TRZYMA = 5, NAJW_PELNYCH = 48e6; let obieg = 0, pelnychB = 0; const bajty = (x: unknown): number => (x as ArrayBufferView).byteLength;
/** po ok. 10 ms pracy naraz, żeby nie zatrzymać obrazu */ const zaplanuj = (pilne = true): void => { if (zegar) return; zegar = true; setTimeout(() => { zegar = false; obieg++; const t0 = performance.now(); for (const a of KOLEJKA) { if (performance.now() - t0 > 10) { zaplanuj(); return; } KOLEJKA.delete(a); odchudz(a); }
  for (const a of PELNE) { const c = CHUDE.get(a); if (c?.D && len(a)._t === c.D) { c.u = obieg; len(a)._t = null; } /* czytana od ostatniego obiegu; następny odczyt zgłosi się znowu w `rozwin` */ if (c && obieg - c.u < TRZYMA && pelnychB < NAJW_PELNYCH) continue; if (performance.now() - t0 > 10) { zaplanuj(); return; } PELNE.delete(a); zwin(a); } if (PELNE.size) zaplanuj(false); }, pilne ? 0 : 100); };
const doOdchudzenia = (a: Atr): void => { if ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || CHUDE.has(a)) return; KOLEJKA.add(a as THREE.BufferAttribute); zaplanuj(); };
/** kształt, który nie rusza tej części: jedna wspólna tablica zer danej długości */ const ZERA = new Map<string, Tab>(), pusta = (T: Chudy["T"], n: number): Tab => { const k = `${T.name}${n}`; let z = ZERA.get(k); if (!z) ZERA.set(k, (z = new T(n))); return z; };
if (typeof window !== "undefined") (window as unknown as { __zeraChudych?: () => boolean }).__zeraChudych = () => [...ZERA.values()].every((t) => !(t as Float32Array).some((v) => v !== 0));
/** Przepis na tablicę (leniwaTablica.ts): pełna z zapisanych przesunięć; do najbliższego obiegu leży wprost w atrybucie. */
const rozwin = (q: Leniwy): Tab => {
  const c = CHUDE.get(q)!; if (c.D) { c.u = obieg; return (q._t = c.D); } const { nr, d, dz, ulamki } = c.r, w = new c.T(c.ile) as Float32Array; for (let q = 0, k = 0; q < nr.length; q++, k += 3) { const i = nr[q] * 3; if (ulamki) { w[i] = d[k] / dz; w[i + 1] = d[k + 1] / dz; w[i + 2] = d[k + 2] / dz; } else { w[i] = d[k]; w[i + 1] = d[k + 1]; w[i + 2] = d[k + 2]; } }
  c.D = w; c.u = obieg; pelnychB += bajty(w); PELNE.add(q as THREE.BufferAttribute); zaplanuj(false); return (q._t = w);
};
/** Pełna tablica znika; zmieniona w międzyczasie zapisuje się od nowa. */
function zwin(a: THREE.BufferAttribute): void {
  const c = CHUDE.get(a), D = c?.D; if (!c || !D) return; pelnychB -= bajty(D); c.D = null; if (len(a)._t && len(a)._t !== D) { CHUDE.delete(a); return; } /* ktoś wstawił inną tablicę: to już zwykły atrybut */
  const { nr, d, dz, ulamki } = c.r, n = c.ile / 3; let q = 0, te = a.version === c.r.w; const T = ulamki ? new (c.T as unknown as Float32ArrayConstructor)(1) : null, w = (x: number) => { if (!T) return x; T[0] = x / dz; return T[0]; };
  for (let i = 0, k = 0; te && i < n; i++, k += 3) if (q < nr.length && nr[q] === i) { const e = q++ * 3; te = D[k] === w(d[e]) && D[k + 1] === w(d[e + 1]) && D[k + 2] === w(d[e + 2]); } else te = D[k] === 0 && D[k + 1] === 0 && D[k + 2] === 0;
  if (!te) { c.r = policz({ D, s: 3, o: 0, dz: a.normalized ? DZIELNIK(D) : 1, n }, a.version); c.r.src = null; } len(a)._t = null;
}
/** Atrybut kształtu bez pełnej tablicy; `array` (i getX, getY, getZ) działa jak dotąd. */
export function odchudz(a: THREE.BufferAttribute): void {
  if (CHUDE.has(a) || (a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute || a.itemSize !== 3) return; const D = a.array as unknown as Tab; if (!(D instanceof Float32Array || D instanceof Int16Array || D instanceof Int8Array)) return; const c: Chudy = { r: policz(widok(a), a.version), D: null, T: D.constructor as Chudy["T"], ile: D.length, u: 0 }; c.r.src = null; RZ.delete(a); CHUDE.set(a, c);
  if (c.r.nr.length) { zabierzTablice(len(a), rozwin); return; } wspolneZero(a); if (!pustyMorf(a)) a.array = pusta(c.T, c.ile) as unknown as THREE.TypedArray; c.Z = a.array as unknown as Tab; // niczego nie rusza: wspólne zera leżą wprost w atrybucie
}
/** Kształty wszystkich części wczytanego modelu (także tych, których teraz nikt nie rysuje: inne wzory butów). */
export const odchudzModel = (o: THREE.Object3D): void => o.traverse((x) => { const g = (x as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g?.morphAttributes) for (const l of Object.values(g.morphAttributes)) for (const a of l ?? []) doOdchudzenia(a as Atr); });
/** Kształty wszystkiego, co stoi w scenie, a jeszcze nie było rysowane (widzowie z bliska za bramką, odzież na zbliżenia): te same skrócone tablice, zanim ktoś podejdzie z kamerą. */
export const odchudzScene = (s: THREE.Object3D): void => s.traverse((x) => { const m = x as THREE.Mesh, u = m.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }; for (const g of [m.geometry, u.geoHD, u.geoBaza]) if (g?.morphAttributes) for (const l of Object.values(g.morphAttributes)) for (const a of l ?? []) doOdchudzenia(a as Atr); });
/** Każda geometria z kształtami, która pierwszy raz idzie na kartę: jej kształty chudną zaraz po tej klatce (three.js zgłasza ją nasłuchem „dispose”). */
{ const P = THREE.BufferGeometry.prototype as unknown as { addEventListener: (this: THREE.BufferGeometry, t: string, f: unknown) => void; __chude?: boolean }, stare = P.addEventListener;
  if (!P.__chude) { P.__chude = true; P.addEventListener = function (t, f) { if (t === "dispose") for (const l of Object.values(this.morphAttributes)) for (const a of l ?? []) doOdchudzenia(a as Atr); return stare.call(this, t, f); }; } }
/** Tekstura kształtów leżała po wysłaniu na kartę drugi raz w pamięci gry (4 ułamki na punkt i kształt: głowa 41 MB). Po stracie karty three.js i tak układa ją od nowa z atrybutów. */
export function ksztaltyBezKopii(r: { getContext?: () => unknown }): void {
  const gl = r.getContext?.() as (WebGL2RenderingContext & { __bezKopii?: boolean }) | undefined; if (!gl || gl.__bezKopii || typeof gl.texSubImage3D !== "function") return; gl.__bezKopii = true; const s = gl.texSubImage3D.bind(gl) as (...a: unknown[]) => void;
  (gl as unknown as { texSubImage3D: (...a: unknown[]) => void }).texSubImage3D = (...a) => { s(...a); const d = a[10]; if (a[0] === 0x8c1a /* TEXTURE_2D_ARRAY */ && a[9] === 0x1406 /* FLOAT */ && d instanceof Float32Array && !d.byteOffset && d.byteLength === d.buffer.byteLength) try { const b = d.buffer as ArrayBuffer & { transfer?: (n?: number) => ArrayBuffer }; if (b.transfer) b.transfer(0); else structuredClone(b, { transfer: [b] }); } catch { /* starsza przeglądarka: zwolni je sama po meczu */ } for (const q of PELNE) { PELNE.delete(q); zwin(q); } /* kształty tej siatki są już na karcie: pełne tablice od razu znikają, nie czekają, aż pójdą wszystkie siatki sceny */ };
}
/** Plik modelu po wczytaniu nie jest już potrzebny (siatki i obrazy mają własne tablice). */
export function oddajPlik(g: { parser?: unknown } | null | undefined): void {
  const p = g?.parser as (Record<string, unknown> & { extensions?: Record<string, { body?: unknown } | undefined>; cache?: { removeAll?: () => void } }) | undefined; if (!g || !p) return; const e = p.extensions?.KHR_binary_glTF; if (e) e.body = null;
  try { p.cache?.removeAll?.(); p.associations = new Map(); for (const k of ["primitiveCache", "nodeCache", "meshCache", "cameraCache", "lightCache", "sourceCache", "textureCache"]) if (p[k]) p[k] = {}; } catch { /* zostaje */ } (g as { parser?: unknown }).parser = undefined;
}
const ZERO = new THREE.Vector3();

/** Oddanie wątku przeglądarce między kawałkami ciężkiej pracy (dotyk, przewijanie, klatka). Zwykłe zadanie w kolejce, nie scheduler.yield(): po nim dalszy ciąg wchodzi przed zegary
 *  i przed odświeżenie ekranu składów, więc pasek postępu stał w miejscu przez całą budowę. */
let kanal: MessageChannel | null = null; const czekaja: (() => void)[] = [];
export const oddech = (): Promise<void> => new Promise((ok) => { if (typeof MessageChannel === "undefined") { setTimeout(ok, 0); return; } if (!kanal) { kanal = new MessageChannel(); kanal.port1.onmessage = () => { czekaja.shift()?.(); }; } czekaja.push(ok); kanal.port2.postMessage(0); });

// ——— budowa postaci w krokach (podlaczenie/kroki.mjs dopisuje do gry wersje „…Kroki”, które między instrukcjami pytają `pora()` i oddają ekran) ———
/** Tempo budowy: `krok` — ile ms pracy naraz, `odstep` — ile razy dłuższa ma być potem przerwa (0: od razu dalej). Za ekranem składów pełne tempo, w trakcie gry spokojne (ustawia dobudowa.ts). */
export const tempo = { krok: 32, odstep: 0 }; const KROK_PILNY = 9; let ostOddech = 0, pilne = 0, ostMiejsce = "";
const budzet = () => (pilne && tempo.odstep ? KROK_PILNY : tempo.krok); export const pora = (): boolean => performance.now() - ostOddech > budzet();
/** Miejsce oddechu w pętli: zegar kosztuje, więc przy krótkich obrotach pyta o czas co 2, 4, … 1024 obroty, a przy długich — co obrót. */
export interface Miejsce { n: number; m: number; t: number } export const miejsce = (): Miejsce => ({ n: 0, m: 1, t: 0 });
export const poraP = (L: Miejsce): boolean => { if (++L.n < L.m) return false; L.n = 0; const t = performance.now(), d = t - L.t; L.t = t; L.m = d < 0.4 ? Math.min(1024, L.m * 2) : d > 2 ? Math.max(1, L.m >> 2) : L.m; return t - ostOddech > budzet(); };
/** `lista.forEach` z oddechem między elementami (mapa i zbiór — zwyczajnie). */
export function petlaPo<T>(l: ArrayLike<T>, f: (a: T, i: number, l: readonly T[]) => void, L: Miejsce): Promise<void>;
export function petlaPo<K, T>(l: ReadonlyMap<K, T>, f: (a: T, i: K, l: ReadonlyMap<K, T>) => void, L: Miejsce): Promise<void>;
export function petlaPo<T>(l: ReadonlySet<T>, f: (a: T, i: T, l: ReadonlySet<T>) => void, L: Miejsce): Promise<void>;
export async function petlaPo(l: unknown, f: (a: never, i: never, l: never) => void, L: Miejsce): Promise<void> { const T = l as ArrayLike<never>; if (!Array.isArray(l) && !ArrayBuffer.isView(l)) { (l as { forEach(f: unknown): void }).forEach(f); return; } for (let i = 0; i < T.length; i++) { if (poraP(L)) await oddechKroku("lista"); f(T[i], i as never, l as never); } }
/** Ustawienia modułów na czas budowy jednej osoby: ktoś inny w przerwie między krokami dostaje swoje, a po niej wracają tamte. */
export const KONTEKSTY: { daj: () => unknown; wez: (w: never) => void }[] = [];
const poKlatce = (): Promise<void> => new Promise((ok) => { let byl = false; const r = () => { if (!byl) { byl = true; ok(); } }; if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); });
/** Po czekaniu na coś obok (program shadera, dane z karty): to nie była praca tego kroku. */ export const poCzekaniu = (): void => { ostOddech = performance.now(); };
export const oddechKroku = async (miejsce?: string): Promise<void> => {
  const G = globalThis as { __krokiBudowy?: (number | [number, string, string])[]; __pieczeLekko?: boolean }, ms = performance.now() - ostOddech; if (G.__krokiBudowy && ostOddech) G.__krokiBudowy.push(miejsce ? [ms, ostMiejsce, miejsce] : ms); if (miejsce) ostMiejsce = miejsce;
  const lekko = G.__pieczeLekko, K = KONTEKSTY.map((k) => k.daj()); G.__pieczeLekko = false;
  if (!tempo.odstep) await oddech(); else if (pilne) await poKlatce(); else await new Promise<void>((ok) => { setTimeout(ok, Math.min(600, ms * tempo.odstep)); });
  G.__pieczeLekko = lekko; KONTEKSTY.forEach((k, i) => k.wez(K[i] as never)); ostOddech = performance.now();
};
/** Budowy w krokach idą jedna po drugiej: dwie naraz mieszałyby wspólne obiekty robocze modułów. `pilnie` — ktoś zaraz wejdzie w kadr (zmiana zawodnika): kolejka przyspiesza. Nie wołać z wnętrza innej budowy. */
let kolejBudowy: Promise<unknown> = Promise.resolve(); export const poKolei = <T,>(f: () => Promise<T> | T, pilnie = false): Promise<T> => { if (pilnie) pilne++; const g = async () => { ostOddech = performance.now(); ostMiejsce = "start"; return f(); }, w = kolejBudowy.then(g, g); kolejBudowy = w.then(() => undefined, () => undefined); /* bez wyniku: ostatnio zbudowana osoba trzymałaby po meczu całą zamkniętą scenę */ return pilnie ? w.finally(() => { pilne--; }) : w; };
/** Wersje „w krokach” funkcji gry dla modułów silnika; bez bliźniaków puste — wtedy budowa idzie zwykłą drogą. */
export const KROKOWE: Partial<Record<"stworzPostac" | "postacZUbioru" | "postacOsoby" | "ubierzSztab" | "geometriaOdziezy" | "ubierzPodKoszulke" | "teksturaOwlosienia", (...a: never[]) => Promise<never>>> = {};
/** Kroje odzieży policzone wcześniej w krokach dla tej osoby: zalozOdziez bierze gotowy zamiast liczyć w jednej klatce. */
const GOTOWE_KROJE = new WeakMap<object, Map<string, THREE.BufferGeometry>>();
export const odlozKroj = (rig: object, kroj: string, g: THREE.BufferGeometry): void => { const m = GOTOWE_KROJE.get(rig); if (m) m.set(kroj, g); else GOTOWE_KROJE.set(rig, new Map([[kroj, g]])); };
export function gotowyKroj(rig: object, kroj: string): THREE.BufferGeometry | undefined { const m = GOTOWE_KROJE.get(rig), g = m?.get(kroj); if (g) m!.delete(kroj); return g; }
/** Ta sama praca w dwóch wersjach: zwykłej i w krokach. */
export type WKrokach<F extends (...a: never[]) => unknown> = F & { kroki: (...a: Parameters<F>) => Promise<Awaited<ReturnType<F>>> };
export const zKrokami = <F extends (...a: never[]) => unknown>(f: F, kroki: (...a: Parameters<F>) => Promise<Awaited<ReturnType<F>>>): WKrokach<F> => Object.assign(f, { kroki });
/** Wykonuje pracę w krokach, jeśli ma taką wersję, a jeśli nie — zwyczajnie. */
export const wKrokach = async <T,>(f: () => T): Promise<Awaited<T>> => { const k = (f as { kroki?: () => Promise<Awaited<T>> }).kroki; return k ? k() : await f(); };
/** Wszystkie węzły drzewa w kolejności `traverse` (pętla z oddechem zamiast wywołania zwrotnego). */
export const drzewo = (o: THREE.Object3D): THREE.Object3D[] => { const l: THREE.Object3D[] = []; o.traverse((x) => { l.push(x); }); return l; };
/** Wywołanie przepisu, który może mieć wersję w krokach (haki ubioru, `poBudowie`). */
export const zawolaj = <A extends unknown[], R>(f: ((...a: A) => R) | undefined | null, ...a: A): R | undefined => f?.(...a);
export const zawolajKroki = async <A extends unknown[], R>(f: ((...a: A) => R) | undefined | null, ...a: A): Promise<Awaited<R> | undefined> => { if (!f) return undefined; const k = (f as unknown as { kroki?: (...a: A) => Promise<Awaited<R>> }).kroki; return k ? k(...a) : await f(...a); };

// ——— 1. kopia materiału (Material.copy) zapisuje userData przez JSON; tekstura w userData zamieniała się przy tym w obraz PNG (ok. 0,1 s na osobę), a z wyniku zostaje sam identyfikator ———
{ const P = THREE.Source.prototype as unknown as { uuid: string; toJSON(meta?: unknown): { uuid: string; url: unknown }; __szybkie?: boolean }, stare = P.toJSON;
  if (!P.__szybkie) { P.__szybkie = true; P.toJSON = function (this: { uuid: string }, meta?: unknown) { return meta === undefined || typeof meta === "string" ? { uuid: this.uuid, url: "" } : stare.call(this, meta); }; } }

// ——— 2. bryły ograniczające: te same wyniki, bez przechodzenia 81 morfów dla każdego wierzchołka (morf zerowy w wierzchołku daje ten sam punkt co siatka) ———
{ const P = THREE.BufferGeometry.prototype as THREE.BufferGeometry & { __szybkie?: boolean }, kula = P.computeBoundingSphere, box = P.computeBoundingBox, B = new THREE.Box3(), Q = new THREE.Vector3();
  const da = (a: unknown): a is Atr => !!a && !(a as { isGLBufferAttribute?: boolean }).isGLBufferAttribute && (a as Atr).itemSize === 3;
  const pudlo = (g: THREE.BufferGeometry, cel: THREE.Box3): boolean => {
    const p = g.attributes.position, M = g.morphAttributes.position; if (!da(p) || (M?.length && (!g.morphTargetsRelative || !M.every(da)))) return false;
    const { D, s, o, dz, n } = widok(p); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0, k = o; i < n; i++, k += s) { const x = D[k] / dz, y = D[k + 1] / dz, z = D[k + 2] / dz; if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; if (x !== x || y !== y || z !== z) return false; }
    cel.min.set(x0, y0, z0); cel.max.set(x1, y1, z1);
    if (M) for (const a of M) { const r = rzadki(a); cel.expandByPoint(Q.addVectors(cel.min, r.min)); cel.expandByPoint(Q.addVectors(cel.max, r.max)); }
    return true;
  };
  if (!P.__szybkie) { P.__szybkie = true;
    P.computeBoundingBox = function (this: THREE.BufferGeometry) { if (!this.attributes.position || !pudlo(this, B)) return box.call(this); (this.boundingBox ??= new THREE.Box3()).copy(B); };
    P.computeBoundingSphere = function (this: THREE.BufferGeometry) {
      if (!this.attributes.position || !pudlo(this, B)) return kula.call(this); const S = (this.boundingSphere ??= new THREE.Sphere()), c = B.getCenter(S.center), cx = c.x, cy = c.y, cz = c.z, { D, s, o, dz, n } = widok(this.attributes.position as Atr); let r2 = 0;
      for (let i = 0, k = o; i < n; i++, k += s) { const x = cx - D[k] / dz, y = cy - D[k + 1] / dz, z = cz - D[k + 2] / dz, d = x * x + y * y + z * z; if (d > r2) r2 = d; }
      for (const a of (this.morphAttributes.position ?? []) as Atr[]) { const { nr, d: R, dz: e } = rzadki(a); for (let q = 0; q < nr.length; q++) { const k = o + nr[q] * s, x = cx - (R[q * 3] / e + D[k] / dz), y = cy - (R[q * 3 + 1] / e + D[k + 1] / dz), z = cz - (R[q * 3 + 2] / e + D[k + 2] / dz), d = x * x + y * y + z * z; if (d > r2) r2 = d; } }
      S.radius = Math.sqrt(r2);
    }; } }

// ——— 2b. światło z trójkątów (computeVertexNormals): te same działania w tej samej kolejności, wprost na tablicach ———
{ const P = THREE.BufferGeometry.prototype as THREE.BufferGeometry & { __szybkieN?: boolean }, stare = P.computeVertexNormals, prosty = (a: unknown): a is THREE.BufferAttribute => { const b = a as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean; isGLBufferAttribute?: boolean }; return !!b && !b.isInterleavedBufferAttribute && !b.isGLBufferAttribute && b.itemSize === 3 && !b.normalized && b.array instanceof Float32Array; };
  if (!P.__szybkieN) { P.__szybkieN = true; P.computeVertexNormals = function (this: THREE.BufferGeometry) {
    const I = this.index?.array, p = this.attributes.position, n0 = this.attributes.normal; if (!I || (this.index as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute || !prosty(p) || (n0 && !prosty(n0))) return stare.call(this);
    let n = n0 as THREE.BufferAttribute | undefined; if (n) (n.array as Float32Array).fill(0, 0, n.count * 3); else this.setAttribute("normal", (n = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3))); const X = p.array as Float32Array, N = n.array as Float32Array;
    for (let t = 0, il = this.index!.count; t < il; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, bx = X[b], by = X[b + 1], bz = X[b + 2], ux = X[c] - bx, uy = X[c + 1] - by, uz = X[c + 2] - bz, vx = X[a] - bx, vy = X[a + 1] - by, vz = X[a + 2] - bz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const ax = N[a] + x, ay = N[a + 1] + y, az = N[a + 2] + z, bX = N[b] + x, bY = N[b + 1] + y, bZ = N[b + 2] + z, cx = N[c] + x, cy = N[c + 1] + y, cz = N[c + 2] + z; N[a] = ax; N[a + 1] = ay; N[a + 2] = az; N[b] = bX; N[b + 1] = bY; N[b + 2] = bZ; N[c] = cx; N[c + 1] = cy; N[c + 2] = cz; }
    for (let k = 0, ile = n.count * 3; k < ile; k += 3) { const x = N[k], y = N[k + 1], z = N[k + 2], s = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[k] = x * s; N[k + 1] = y * s; N[k + 2] = z * s; } n.needsUpdate = true;
  }; } }
/** Najbliższy z wierzchołków `l` (szukanie po kolei, jak w pętli po getX/getY/getZ); współrzędne listy wypisane raz. */
const WSP_LISTY = new WeakMap<readonly number[], Float64Array>();
export function najblizszyZ(P: Atr, l: readonly number[], x: number, y: number, z: number): number { let X = WSP_LISTY.get(l); if (!X || X.length !== l.length * 3) { X = new Float64Array(l.length * 3); for (let k = 0; k < l.length; k++) { X[k * 3] = P.getX(l[k]); X[k * 3 + 1] = P.getY(l[k]); X[k * 3 + 2] = P.getZ(l[k]); } WSP_LISTY.set(l, X); } let b = 9, v = l[0]; for (let k = 0, i = 0; k < l.length; k++, i += 3) { const d = (X[i] - x) ** 2 + (X[i + 1] - y) ** 2 + (X[i + 2] - z) ** 2; if (d < b) { b = d; v = l[k]; } } return v; }

/** Kopia położeń (Float32) z atrybutu dowolnego rodzaju. */
export function kopiaPolozen(a: Atr): Float32Array { const { D, s, o, dz, n } = widok(a); if (D instanceof Float32Array && s === 3 && !o && dz === 1) return D.slice(0, n * 3); const w = new Float32Array(n * 3); for (let i = 0, k = o; i < n; i++, k += s) { w[i * 3] = D[k] / dz; w[i * 3 + 1] = D[k + 1] / dz; w[i * 3 + 2] = D[k + 2] / dz; } return w; }
/** cel += waga · morf (kolejność i zaokrąglenia jak w pętli po wszystkich wierzchołkach). */
export function dodajMorf(cel: Float32Array | Float64Array, a: Atr, w: number): void { const { nr, d, dz } = rzadki(a); for (let q = 0, k = 0; q < nr.length; q++, k += 3) { const i = nr[q] * 3; cel[i] += w * (d[k] / dz); cel[i + 1] += w * (d[k + 1] / dz); cel[i + 2] += w * (d[k + 2] / dz); } }

// ——— 3. kształt osoby wpisany w siatkę (lodKsztalt.wypalona) ———
export function wypalonaSzybko(geo: THREE.BufferGeometry, mp: Atr[], wagi: readonly number[]): THREE.BufferGeometry {
  const P = geo.getAttribute("position") as Atr, d = kopiaPolozen(P), rel = geo.morphTargetsRelative; let suma = 0;
  for (let j = 0; j < mp.length; j++) { const w = wagi[j] ?? 0; if (Math.abs(w) < 1e-5) continue; suma += w; dodajMorf(d, mp[j], w); }
  if (!rel && suma) { const { D, s, o, dz, n } = widok(P); for (let i = 0, k = o; i < n; i++, k += s) { d[i * 3] -= suma * (D[k] / dz); d[i * 3 + 1] -= suma * (D[k + 1] / dz); d[i * 3 + 2] -= suma * (D[k + 2] / dz); } }
  const h = new THREE.BufferGeometry(); for (const k of Object.keys(geo.attributes)) h.setAttribute(k, geo.attributes[k]);
  h.setAttribute("position", new THREE.BufferAttribute(d, 3)); h.setIndex(geo.getIndex()); h.userData = geo.userData; h.boundingSphere = geo.boundingSphere; h.name = geo.name; for (const gr of geo.groups) h.addGroup(gr.start, gr.count, gr.materialIndex);
  return h;
}

// ——— 4. światło z kształtu osoby (ksztaltTwarzy4k.normalneOsoby): tylko trójkąty głowy i szyi, wspólne dane siatki raz na model ———
/** Dane wspólne modelu: z nimi następna osoba nie sięga po tablice siatki, które w meczu leżą już tylko na karcie. */
interface Normalna { /** lista trójkątów, z której powstały */ I0: THREE.BufferAttribute; ile: number; w: number; /** położenia */ X: Float32Array; /** normalne modelu */ N: Float32Array; rep: Int32Array; n0: Float32Array; /** trójkąty głowy i szyi: po trzy numery punktów */ tr: Uint32Array; wg: Float64Array; nr: Uint32Array; nB: Float32Array }
const NORM = new WeakMap<object, Normalna>(), stopien = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function normalneTrojkatow(X: Float32Array, tr: Uint32Array, rep: Int32Array, nr: Uint32Array): Float32Array {
  const N = new Float32Array(X.length); for (let q = 0; q < tr.length; q += 3) { const i = tr[q], j = tr[q + 1], k = tr[q + 2], a = i * 3, b = j * 3, c = k * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let r = rep[i] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; r = rep[j] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; r = rep[k] * 3; N[r] += nx; N[r + 1] += ny; N[r + 2] += nz; }
  for (let q = 0; q < nr.length; q++) { const i = nr[q]; if (rep[i] !== i) continue; const k = i * 3, l = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; } for (let q = 0; q < nr.length; q++) { const i = nr[q]; if (rep[i] === i) continue; const r = rep[i] * 3, k = i * 3; N[k] = N[r]; N[k + 1] = N[r + 1]; N[k + 2] = N[r + 2]; } return N;
}
function daneNormalnych(P: Atr, N: Atr, I0: THREE.BufferAttribute, zespawane: (X: Float32Array) => Int32Array): Normalna {
  const z = NORM.get(P); if (z && z.I0 === I0 && z.ile === P.count && z.w === wersja(P)) return z;
  const ile = P.count, X = kopiaPolozen(P), Nm = kopiaPolozen(N), I = I0.array as unknown as Tab, rep = zespawane(X), wg = new Float64Array(ile), nr: number[] = [], tr: number[] = []; for (let i = 0; i < ile; i++) { wg[i] = stopien(1.5, 1.57, X[i * 3 + 1]); if (wg[i] > 0) nr.push(i); } for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (wg[a] > 0 || wg[b] > 0 || wg[c] > 0 || wg[rep[a]] > 0 || wg[rep[b]] > 0 || wg[rep[c]] > 0) tr.push(a, b, c); }
  /* normalne modelu wspólne dla punktów w tym samym miejscu (szwy map) */ const nB = new Float32Array(ile * 3); for (let i = 0; i < ile; i++) { const r = rep[i] * 3, k = i * 3; nB[r] += Nm[k]; nB[r + 1] += Nm[k + 1]; nB[r + 2] += Nm[k + 2]; } for (let i = 0; i < ile; i++) { const k = i * 3, r = rep[i] * 3; if (r === k) { const l = Math.hypot(nB[k], nB[k + 1], nB[k + 2]) || 1; nB[k] /= l; nB[k + 1] /= l; nB[k + 2] /= l; } else { nB[k] = nB[r]; nB[k + 1] = nB[r + 1]; nB[k + 2] = nB[r + 2]; } }
  const T = Uint32Array.from(tr), Q = Uint32Array.from(nr), b: Normalna = { I0, ile, w: wersja(P), X, N: Nm, rep, tr: T, wg, nr: Q, n0: normalneTrojkatow(X, T, rep, Q), nB }; NORM.set(P, b); return b;
}
/** `zespawane` — punkty, które w świetle są jednym (ksztaltTwarzy4k): liczy je gra, raz na model. */
export function normalneOsobySzybko(g: THREE.BufferGeometry, wagi: readonly number[], pomin: ReadonlySet<number> | undefined, zespawane: (X: Float32Array) => Int32Array): Float32Array | null {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr | undefined, M = g.morphAttributes.position as Atr[] | undefined, I0 = g.getIndex(); if (!N || !M?.length || !I0) return null; const akt: number[] = []; for (let j = 0; j < M.length; j++) if (!(Math.abs(wagi[j] ?? 0) < 1e-4) && !pomin?.has(j)) akt.push(j); if (!akt.length) return null;
  const { ile, X: X0, N: Nm, rep, tr, nr, n0, nB, wg } = daneNormalnych(P, N, I0, zespawane), X = X0.slice(); for (const j of akt) dodajMorf(X, M[j], wagi[j]); const n1 = normalneTrojkatow(X, tr, rep, nr), o = new Float32Array(ile * 3);
  for (let i = 0; i < ile; i++) { const k = i * 3, w = wg[i]; let x: number, y: number, z: number;
    if (w > 0) { // rzeźba modelu (męska krtań i ścięgna) słabnie tam, gdzie kształt osoby mocno od niego odbiega — jak w ksztaltTwarzy4k.normalneOsoby
      const r0 = n0[k], r1 = n0[k + 1], r2 = n0[k + 2], dx = n1[k] - r0, dy = n1[k + 1] - r1, dzz = n1[k + 2] - r2, f = 1 - 0.9 * w * stopien(0.14, 0.5, Math.hypot(dx, dy, dzz)); x = r0 + (nB[k] - r0) * f + dx * w; y = r1 + (nB[k + 1] - r1) * f + dy * w; z = r2 + (nB[k + 2] - r2) * f + dzz * w; }
    else { x = Nm[k]; y = Nm[k + 1]; z = Nm[k + 2]; }
    const l = Math.hypot(x, y, z) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; } return o;
}

// ——— 5. głowa dla kart włosów (wlosyModelu.glowaKart4k): trójkąty głowy i barków wybrane raz na siatkę, osobie zostaje samo przesunięcie morfów ———
export interface GlowaKart { base: Float32Array; nBaza: Float32Array; idx: Uint16Array; nSk: number; /** 1 — punkt małżowiny (z położenia spoczynkowego) */ ucho?: Uint8Array; /** ucho tej osoby: środek y, z i połowa wysokości, głębokości */ obrysUcha?: [number, number, number, number] }
interface CzescGlowy { I: THREE.BufferAttribute; w: number; v: Uint32Array; lok: Int32Array; ind: Uint32Array; nor: Float64Array; baza: Float64Array }
const GLOWA = new WeakMap<object, CzescGlowy>(), RAZEM = new WeakMap<object, WeakMap<object, { nBaza: Float32Array; idx: Uint16Array; ucho: Uint8Array; /** punkty prawego ucha modelu: z nich obrys ucha osoby */ malz: number[] }>>(), BEZ = {};
function czescGlowy(g: THREE.BufferGeometry, T: THREE.Vector3, S: number): CzescGlowy | null {
  const P = g.getAttribute("position") as Atr | undefined, N = g.getAttribute("normal") as Atr | undefined, I0 = g.getIndex(); if (!P || !N || !I0) return null; const z = GLOWA.get(P); if (z && z.I === I0 && z.w === wersja(P)) return z; /* same uchwyty: tablice bywają już tylko na karcie */ const I = I0.array as unknown as Tab;
  const p = widok(P), n = widok(N), X = (v: number, c: number) => p.D[p.o + v * p.s + c] / p.dz, lok = new Int32Array(p.n).fill(-1), v: number[] = [], ind: number[] = []; for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], yc = (X(a, 1) + X(b, 1) + X(c, 1)) / 3; if ((yc - T.y) * S < -0.26) continue; for (const q of [a, b, c]) { if (lok[q] < 0) { lok[q] = v.length; v.push(q); } ind.push(lok[q]); } }
  const nor = new Float64Array(v.length * 3), baza = new Float64Array(v.length * 3); v.forEach((q, i) => { for (let c = 0; c < 3; c++) { nor[i * 3 + c] = n.D[n.o + q * n.s + c] / n.dz; baza[i * 3 + c] = X(q, c); } });
  const w: CzescGlowy = { I: I0, w: wersja(P), v: Uint32Array.from(v), lok, ind: Uint32Array.from(ind), nor, baza }; GLOWA.set(P, w); return w;
}
// Punkty głowy (ok. 210 KB na osobę) są potrzebne tylko przy układaniu włosów: po paru sekundach zostaje słaby uchwyt, a przy następnym układaniu liczą się od nowa (1–2 ms).
interface Baza { mocna: Float32Array | null; slaba: WeakRef<Float32Array> | null; ost: number } const BAZY = new Set<Baza>(); let zegarBaz = false;
const pilnujBaz = (): void => { if (zegarBaz) return; zegarBaz = true; setTimeout(() => { zegarBaz = false; const t = performance.now(); for (const b of BAZY) if (t - b.ost > 2500) { b.mocna = null; BAZY.delete(b); } if (BAZY.size) pilnujBaz(); }, 1500); };
function bazaNaZadanie(policz: () => Float32Array): () => Float32Array {
  const b: Baza = { mocna: null, slaba: null, ost: 0 }; return () => { b.ost = performance.now(); let w = b.mocna ?? b.slaba?.deref(); if (!w) { w = policz(); b.slaba = typeof WeakRef === "undefined" ? null : new WeakRef(w); } if (!b.mocna) { b.mocna = w; if (b.slaba) { BAZY.add(b); pilnujBaz(); } } return w; };
}
export function glowaKartSzybko(skora: THREE.Mesh, kosz: THREE.Mesh | undefined, wagi: readonly number[] | undefined, T: THREE.Vector3, S: number, wUchu: (x: number, y: number, z: number) => boolean): GlowaKart | null {
  const a = czescGlowy(skora.geometry, T, S), b = kosz ? czescGlowy(kosz.geometry, T, S) : null, nA = a ? a.v.length : 0, nB = b ? b.v.length : 0, ile = (a ? a.ind.length : 0) + (b ? b.ind.length : 0); if (!ile || nA + nB > 65535) return null;
  const M = wagi ? (skora.geometry.morphAttributes.position as Atr[] | undefined) : undefined, waga = wagi ? Array.from(wagi) : undefined, [Tx, Ty, Tz] = [T.x, T.y, T.z];
  const baza = bazaNaZadanie(() => { const base = new Float32Array((nA + nB) * 3);
  if (a) { const X = a.baza.slice(), { lok } = a; if (M && waga) for (let j = 0; j < M.length; j++) { const f = waga[j]; if (!f) continue; const { nr, d, dz } = rzadki(M[j]); for (let q = 0; q < nr.length; q++) { const l = lok[nr[q]]; if (l < 0) continue; const k = l * 3; X[k] += (d[q * 3] / dz) * f; X[k + 1] += (d[q * 3 + 1] / dz) * f; X[k + 2] += (d[q * 3 + 2] / dz) * f; } }
    for (let i = 0; i < nA; i++) { base[i * 3] = (X[i * 3] - Tx) * S; base[i * 3 + 1] = (X[i * 3 + 1] - Ty) * S; base[i * 3 + 2] = (X[i * 3 + 2] - Tz) * S; } }
  if (b) for (let i = 0; i < nB; i++) { const k = (nA + i) * 3; base[k] = (b.baza[i * 3] - Tx) * S; base[k + 1] = (b.baza[i * 3 + 1] - Ty) * S; base[k + 2] = (b.baza[i * 3 + 2] - Tz) * S; }
  return base; });
  let m = RAZEM.get(a ?? BEZ); if (!m) RAZEM.set(a ?? BEZ, (m = new WeakMap())); let r = m.get(b ?? BEZ);
  if (!r) { const nBaza = new Float32Array((nA + nB) * 3), idx = new Uint16Array(ile); if (a) { nBaza.set(a.nor, 0); idx.set(a.ind, 0); } if (b) { nBaza.set(b.nor, nA * 3); const o = a ? a.ind.length : 0; for (let i = 0; i < b.ind.length; i++) idx[o + i] = nA + b.ind[i]; }
    const ucho = new Uint8Array(nA + nB), malz: number[] = []; for (let i = 0; i < nA + nB; i++) { const B = i < nA ? a!.baza : b!.baza, k = (i < nA ? i : i - nA) * 3, x = (B[k] - Tx) * S, y = (B[k + 1] - Ty) * S, z = (B[k + 2] - Tz) * S; if (wUchu(x, y, z)) ucho[i] = 1; if (i < nA && x > 0.0745 && Math.hypot((x - 0.077) / 0.021, (y + 0.011) / 0.042, (z + 0.08) / 0.031) < 1.15) malz.push(i); }
    r = { nBaza, idx, ucho, malz }; m.set(b ?? BEZ, r); }
  const { malz } = r; let ob: [number, number, number, number] | null | undefined; const obrys = (): [number, number, number, number] | undefined => { if (ob === undefined) { const B = baza(); let y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (const i of malz) { const y = B[i * 3 + 1], z = B[i * 3 + 2]; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } ob = y1 > y0 ? [(y0 + y1) / 2, (z0 + z1) / 2, (y1 - y0) / 2, (z1 - z0) / 2] : null; } return ob ?? undefined; };
  return { get base() { return baza(); }, nBaza: r.nBaza, idx: r.idx, nSk: ile, ucho: r.ucho, get obrysUcha() { return obrys(); } };
}

// ——— najbliższy punkt głowy dla pasma włosów: z siatki sześcianów, a nie cała głowa po kolei dla każdego włosa (przy równych odległościach — ten sam, pierwszy na liście). Same drobne włosy
// przy linii czoła i karku: 11 tys. pasm × 3 tys. punktów na osobę, ok. 3,5 s całego wczytywania ———
interface SiatkaPunktow { x: number; y: number; z: number; nx: number; ny: number; nz: number; /** początek kostki w `p` */ s: Int32Array; /** miejsca na liście, w kostce rosnąco */ p: Int32Array }
const BOK_S = 0.014, SIATKI_P = new WeakMap<object, SiatkaPunktow>(), LISTY_G = new WeakMap<object, number[]>();
function siatkaPunktow(L: ArrayLike<number>, B: ArrayLike<number>): SiatkaPunktow {
  const n = L.length; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < n; i++) { const k = L[i] * 3, x = B[k], y = B[k + 1], z = B[k + 2]; if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z; }
  const nx = Math.floor((x1 - x0) / BOK_S) + 1, ny = Math.floor((y1 - y0) / BOK_S) + 1, nz = Math.floor((z1 - z0) / BOK_S) + 1, s = new Int32Array(nx * ny * nz + 1), kt = new Int32Array(n), p = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = L[i] * 3; s[(kt[i] = (Math.floor((B[k] - x0) / BOK_S) * ny + Math.floor((B[k + 1] - y0) / BOK_S)) * nz + Math.floor((B[k + 2] - z0) / BOK_S)) + 1]++; } for (let i = 1; i < s.length; i++) s[i] += s[i - 1]; const w = s.slice(); for (let i = 0; i < n; i++) p[w[kt[i]]++] = i;
  return { x: x0, y: y0, z: z0, nx, ny, nz, s, p };
}
/** Numer punktu z listy `L` najbliższego `q`; lista niepusta i niezmieniana. `klucz` — czyje to położenia (ta sama lista bywa wspólna dla wielu osób). */
export function najblizszyZListy(L: readonly number[], B: ArrayLike<number>, q: ArrayLike<number>, klucz: object = L): number {
  let g = SIATKI_P.get(klucz); if (!g) SIATKI_P.set(klucz, (g = siatkaPunktow(L, B))); const { nx, ny, nz, s, p } = g, X = q[0], Y = q[1], Z = q[2], cx = Math.floor((X - g.x) / BOK_S), cy = Math.floor((Y - g.y) / BOK_S), cz = Math.floor((Z - g.z) / BOK_S); let bd = Infinity, bi = 0;
  const kon = Math.max(Math.abs(cx), Math.abs(cx - nx + 1), Math.abs(cy), Math.abs(cy - ny + 1), Math.abs(cz), Math.abs(cz - nz + 1));
  for (let r = Math.max(0, -cx, cx - nx + 1, -cy, cy - ny + 1, -cz, cz - nz + 1); r <= kon; r++) { // kolejne otoczki kostek; w dalszej nie ma punktu bliżej niż (r − 1) boków
    if (r > 1 && bd < ((r - 1) * BOK_S) ** 2) break; const ix1 = Math.min(nx - 1, cx + r), iy1 = Math.min(ny - 1, cy + r), iz1 = Math.min(nz - 1, cz + r);
    for (let ix = Math.max(0, cx - r); ix <= ix1; ix++) for (let iy = Math.max(0, cy - r); iy <= iy1; iy++) { const caly = ix === cx - r || ix === cx + r || iy === cy - r || iy === cy + r, rz = (ix * ny + iy) * nz; // brzeg otoczki: cały słupek, środek: tylko dwa końce
      for (let iz = caly ? Math.max(0, cz - r) : cz - r; iz <= iz1; iz += caly ? 1 : 2 * r) { if (iz < 0) continue; for (let e = s[rz + iz], k1 = s[rz + iz + 1]; e < k1; e++) { const i = p[e], k = L[i] * 3, dx = B[k] - X, dy = B[k + 1] - Y, dz = B[k + 2] - Z, d = dx * dx + dy * dy + dz * dz; if (d < bd || (d === bd && i < bi)) { bd = d; bi = i; } } } }
  }
  return L[bi];
}
/** karty.najblizszy: punkt głowy bez małżowin (lista punktów wspólna dla modelu, położenia osoby). */
export function najblizszyGlowy(g: GlowaKart, q: ArrayLike<number>): number {
  let L = LISTY_G.get(g.idx); const B = g.base; if (!L) { L = []; const byl = new Uint8Array(B.length / 3); for (let t = 0; t < g.nSk; t++) { const v = g.idx[t]; if (byl[v]) continue; byl[v] = 1; if (!g.ucho?.[v]) L.push(v); } LISTY_G.set(g.idx, L); } return L.length ? najblizszyZListy(L, B, q, g) : 0;
}

// ——— 6. bryły odzieży w kształcie osoby (odziez3d.geometriaOdziezy): przesunięcie wierzchołka ciała liczone raz, a nie dla każdego przyszytego punktu osobno ———
/** Suma przesunięć ciała osoby (wagi · morfy) w wierzchołkach siatki; `prog` — najmniejsza waga brana pod uwagę. */
export function przesuniecieOsoby(g: THREE.BufferGeometry, wagi: readonly number[], prog = 1e-3): Float64Array | null {
  const M = g.morphAttributes.position as Atr[] | undefined, P = g.getAttribute("position") as Atr; if (!M?.length) return null; const S = new Float64Array(P.count * 3), v = widok(P);
  for (let j = 0; j < M.length; j++) { const f = wagi[j] ?? 0; if (!(Math.abs(f) > prog)) continue; if (g.morphTargetsRelative) dodajMorf(S, M[j], f); else { const m = widok(M[j]); for (let i = 0; i < Math.min(m.n, v.n); i++) for (let c = 0; c < 3; c++) S[i * 3 + c] += f * (m.D[m.o + i * m.s + c] / m.dz - v.D[v.o + i * v.s + c] / v.dz); } }
  return S;
}

// ——— 7. punkty siatki w pozie (getVertexPosition i applyBoneTransform całej części naraz) — widzowie z bliska i ludzie z upieczoną pozą ———
export class CzytnikPozy {
  private readonly P: Widok; private readonly przes: Float64Array | null; private readonly kosc: (Float64Array | undefined)[] = []; private readonly I: Widok | null; private readonly W: Widok | null; private readonly sk: THREE.SkinnedMesh | null; private readonly V = new THREE.Vector3(); private readonly B = new THREE.Vector3(); private readonly M = new THREE.Matrix4();
  constructor(readonly m: THREE.Mesh) {
    const g = m.geometry, MP = g.morphAttributes.position as Atr[] | undefined, w = m.morphTargetInfluences; this.P = widok(g.getAttribute("position") as Atr); this.sk = (m as THREE.SkinnedMesh).isSkinnedMesh ? (m as THREE.SkinnedMesh) : null; this.I = this.sk ? widok(g.getAttribute("skinIndex") as Atr) : null; this.W = this.sk ? widok(g.getAttribute("skinWeight") as Atr) : null;
    this.przes = MP?.length && w ? przesuniecieOsoby(g, w, 0) : null;
  }
  /** bieżące kości (po ustawieniu pozy); wołać przed odczytem */ poza(): this { this.kosc.length = 0; return this; }
  /** punkt w pozie, w układzie siatki — jak Mesh/SkinnedMesh.getVertexPosition */ pozycja(i: number, cel: THREE.Vector3): THREE.Vector3 { const { P, przes } = this, k = P.o + i * P.s; cel.set(P.D[k] / P.dz, P.D[k + 1] / P.dz, P.D[k + 2] / P.dz); if (przes) { cel.x += przes[i * 3]; cel.y += przes[i * 3 + 1]; cel.z += przes[i * 3 + 2]; } return this.sk ? this.kosci(i, cel) : cel; }
  /** jak SkinnedMesh.applyBoneTransform */ kosci(i: number, v: THREE.Vector3): THREE.Vector3 {
    const { sk, I, W, V, B } = this; if (!sk || !I || !W) return v; B.copy(v).applyMatrix4(sk.bindMatrix); let x = 0, y = 0, z = 0;
    for (let c = 0; c < 4; c++) { const w = W.D[W.o + i * W.s + c] / W.dz; if (w === 0) continue; const b = I.D[I.o + i * I.s + c]; let e = this.kosc[b]; if (!e) e = this.kosc[b] = Float64Array.from(this.M.multiplyMatrices(sk.skeleton.bones[b].matrixWorld, sk.skeleton.boneInverses[b]).elements);
      const q = 1 / (e[3] * B.x + e[7] * B.y + e[11] * B.z + e[15]); x += (e[0] * B.x + e[4] * B.y + e[8] * B.z + e[12]) * q * w; y += (e[1] * B.x + e[5] * B.y + e[9] * B.z + e[13]) * q * w; z += (e[2] * B.x + e[6] * B.y + e[10] * B.z + e[14]) * q * w; }
    return v.copy(V.set(x, y, z)).applyMatrix4(sk.bindMatrixInverse);
  }
}

// ——— 8. punkty w okolicy 3 cm, z siatki sześcianów (kołnierz: sześć najbliższych punktów koszulki) — nie po kolei, więc szukający sam pilnuje kolejności numerów ———
const KOSTKI = new WeakMap<readonly number[], Map<number, number[]>>(), BOK = 0.0301, WSP: number[] = [], nrKostki = (a: number, b: number, c: number) => ((a + 512) * 1024 + b + 512) * 1024 + c + 512;
export function bliskie(L: readonly number[], X: ArrayLike<number>, x: number, y: number, z: number): readonly number[] {
  let M = KOSTKI.get(L); if (!M) { M = new Map(); for (const i of L) { const q = nrKostki(Math.floor(X[i * 3] / BOK), Math.floor(X[i * 3 + 1] / BOK), Math.floor(X[i * 3 + 2] / BOK)), l = M.get(q); if (l) l.push(i); else M.set(q, [i]); } KOSTKI.set(L, M); }
  const a = Math.floor(x / BOK), b = Math.floor(y / BOK), c = Math.floor(z / BOK); WSP.length = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const l = M.get(nrKostki(a + i, b + j, c + k)); if (l) for (const v of l) WSP.push(v); }
  return WSP;
}
/** `lista.forEach` i `obiekt.traverse`, gdy sama treść idzie w krokach. */
export const petlaKroki = async <T,>(l: ArrayLike<T>, f: (a: T, i: number, l: readonly T[]) => Promise<unknown>): Promise<void> => { for (let i = 0; i < l.length; i++) await f(l[i], i, l as readonly T[]); };
export const drzewoKroki = async (o: THREE.Object3D, f: (q: THREE.Object3D) => Promise<unknown>): Promise<void> => { for (const q of drzewo(o)) await f(q); };
/** `lista.map` z oddechem dla ekranu po każdym elemencie. */
/** `lista.map` z oddechem między elementami. */
export const mapaPo = async <A, B>(L: readonly A[], f: (a: A, i: number, l: readonly A[]) => B): Promise<B[]> => { const o: B[] = []; for (let i = 0; i < L.length; i++) { if (pora()) await oddechKroku("lista"); o.push(f(L[i], i, L)); } return o; };
export const mapaPoLubNic = async <A, B>(L: readonly A[] | undefined | null, f: (a: A, i: number, l: readonly A[]) => B): Promise<B[] | undefined> => (L ? mapaPo(L, f) : undefined);
export const mapaKroki = async <A, B>(L: readonly A[], f: (a: A, i: number) => Promise<B>): Promise<B[]> => { const o: B[] = []; for (let i = 0; i < L.length; i++) { if (pora()) await oddechKroku("lista"); o.push(await f(L[i], i)); } return o; };

// ——— 9. przygotowanie shaderów (renderer.compile) po kilkanaście obiektów: te same programy — światła i cel nadal biorą się z całej sceny — z oddechem dla ekranu ———
/** Materiały sceny albo null, gdy w trakcie przerwano. */
export async function kompilujPorcjami(r: THREE.WebGLRenderer, scena: THREE.Object3D, kamera: THREE.Camera, cel: THREE.Scene | null, anul: () => boolean): Promise<Set<THREE.Material> | null> {
  const L: THREE.Object3D[] = [], W = new Set<THREE.Material>(), kompiluj = r.compile as unknown as (s: unknown, c: THREE.Camera, t: unknown) => Set<THREE.Material> | undefined, inny = cel && cel !== scena; let ile = 24;
  scena.traverse((x) => { const o = x as { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean }; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) L.push(x); });
  for (let i = 0; i < L.length;) {
    const t0 = performance.now(), porcja = L.slice(i, i + ile); kompiluj.call(r, { traverse: (f: (o: THREE.Object3D) => void) => porcja.forEach(f), traverseVisible: (f: (o: THREE.Object3D) => void) => { if (inny) scena.traverseVisible(f); } }, kamera, cel ?? scena)?.forEach((m) => W.add(m)); i += porcja.length;
    const ms = performance.now() - t0; ile = ms < 12 ? Math.min(400, ile * 2) : ms > 40 ? Math.max(4, ile >> 1) : ile; if (i < L.length) { await oddech(); if (anul()) return null; }
  }
  return W;
}
