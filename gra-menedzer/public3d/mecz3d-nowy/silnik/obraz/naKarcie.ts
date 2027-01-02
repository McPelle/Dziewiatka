// Dane, które po wysłaniu na kartę leżały drugi raz w pamięci strony: siatki trybun i upieczonych osób, gotowe tekstury strojów i twarzy tego meczu. Telefon zamyka kartę przeglądarki za sumę
// (strona + grafika), więc kopia znika zaraz po wysłaniu. Gdyby ktoś ją jednak czytał w trakcie meczu (promień, pomiar), wraca z karty. Tylko dla rzeczy, które nie przeżywają meczu: scena
// po stracie karty i tak powstaje od nowa. Co zostaje na następny mecz (piłka, czapki, rzeczy przy ławce), ma tablice cały czas.
import * as THREE from "three";
import { poOstatniejScenie } from "./koniecSceny";
import { wPamieci, zabierzTablice, type Leniwy } from "./leniwaTablica";
import { oddechKroku, poCzekaniu } from "./szybkieWczytanie";

type Tab = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
type Zrodlo = (THREE.BufferAttribute | THREE.InterleavedBuffer) & { onUpload(f: () => void): unknown };
/** Która tablica leży w którym buforze karty meczu: zapisuje się przy wysłaniu, więc siatka narysowana gdzie indziej (portret w menu) nie pomyli się z meczem. */
interface NaKarcie { gl: WebGL2RenderingContext; b: WebGLBuffer; /** lista trójkątów: karta kopiuje ją tylko do bufora tego samego rodzaju */ lista: boolean }
let bufory = new WeakMap<object, NaKarcie>(); /** bufory już usunięte: pytanie karty (`isBuffer`) czekałoby, aż skończy rysować */ const usuniete = new WeakSet<WebGLBuffer>(), zyje = (z: NaKarcie): boolean => !usuniete.has(z.b) && !z.gl.isContextLost();
/** czyja tablica leży w tym buforze; dwa atrybuty mogą mieć tę samą tablicę (każdy ma wtedy swój bufor, ale oddane czytają z jednego), więc ratuje się ją wszystkim */ const wlasciciel = new WeakMap<WebGLBuffer, Zrodlo | Set<Zrodlo>>();
/** karta bieżącej sceny (woła oszczednosc.bezPytanDoKarty) */
export function kartaSceny(gl0: unknown): void {
  const gl = gl0 as (WebGL2RenderingContext & { __bufory?: boolean }) | null; if (!gl || gl.__bufory || typeof gl.getBufferSubData !== "function" || typeof gl.bufferData !== "function") return; gl.__bufory = true; const s = gl.bufferData.bind(gl) as (...a: unknown[]) => void;
  (gl as unknown as { bufferData: (...a: unknown[]) => void }).bufferData = (...a) => { s(...a); const D = a[1]; if (!ArrayBuffer.isView(D)) return; const z = bufory.get(D); if (z && z.gl !== gl && zyje(z)) return; const b = gl.getParameter(a[0] === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null; if (b) bufory.set(D, { gl, b, lista: a[0] === gl.ELEMENT_ARRAY_BUFFER }); };
  /* Bufor znika z karty w trakcie meczu (gęste włosy, gdy kamera odjedzie; zmieniona koszulka; osoba, która zeszła): dane wracają, zanim zniknie, bo ten sam atrybut mają czasem siatki innych osób i kopie stroju
     (koszulka rywala po wymianie robiła się czarna). Przy zamykaniu ostatniej sceny już nie. */
  const usun = gl.deleteBuffer.bind(gl); (gl as unknown as { deleteBuffer: (b: WebGLBuffer | null) => void }).deleteBuffer = (b) => { if (b && !zamykanie.trwa) { const a = wlasciciel.get(b); if (a instanceof Set) for (const q of a) naBok(q, b); else if (a) naBok(a, b); } if (b) usuniete.add(b); usun(b); };
}
/** pomiar: ile tablic i MB oddano, ile wróciło z karty, ile razy zabrakło danych */ export const stanKarty: { oddane: number; mb: number; wrocilo: number; wrociloMb: number; brak: number; tekstury: number; teksturyMb: number; /** próba: kto czyta oddane tablice */ kto?: Record<string, number>; /** kto chciał tablicy, której już nie ma */ gdzie?: string[] } = { oddane: 0, mb: 0, wrocilo: 0, wrociloMb: 0, brak: 0, tekstury: 0, teksturyMb: 0 };
if (typeof window !== "undefined") (window as unknown as { __naKarcie?: unknown }).__naKarcie = stanKarty; /* próba: bajty tablicy leżącej tylko na karcie i czy to lista trójkątów */ if (typeof window !== "undefined") (window as unknown as { __tylkoKarta?: unknown }).__tylkoKarta = (a: object): [number, boolean] | null => (wPamieci(a) ? null : [dlugosc.get(a) ?? 0, oddane.get(a)?.lista ?? false]);
/* próba: bufor karty, w którym leży ten atrybut (czyje są bufory na karcie) */ if (typeof window !== "undefined") (window as unknown as { __buforAtrybutu?: unknown }).__buforAtrybutu = (a: { _t?: object | null }): WebGLBuffer | null => (oddane.get(a) ?? (a._t ? bufory.get(a._t) : undefined))?.b ?? null;
const zapisane = new WeakSet<object>(), siatki = new WeakSet<object>();
/** Siatka dostała lżejsze atrybuty (atrybuty.lzejszaGeometria): nowe też zostają tylko na karcie. */ export const odNowaNaKarcie = (g: THREE.BufferGeometry): void => { if (siatki.has(g)) tylkoNaKarcie(g); };
/** ustawia sprzatanie.ts na czas zamykania ostatniej sceny */ export const zamykanie = { trwa: false, /** zanim bufory meczu znikną: dane w drodze z karty należą do siatek, których użyje też następny mecz */ zacznij(): void { for (const q of [...wDrodze]) odbierzJedna(q); for (const a of wracaja) wroc(a); wracaja.clear(); }, /** karty meczu już nie ma: tablice wspólnych modeli nie trzymają jej dalej */ koniec(): void { this.trwa = false; bufory = new WeakMap(); oddane = new WeakMap(); } };
const atrybuty = (g: THREE.BufferGeometry, co?: RegExp): Zrodlo[] => [...Object.entries(g.attributes).filter(([n]) => !co || co.test(n)).map(([, a]) => a), ...(g.index && (!co || co.test("index")) ? [g.index] : [])].map((a0) => ((a0 as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a0 as unknown as THREE.InterleavedBufferAttribute).data : a0) as Zrodlo);

/** Tablica atrybutu znika, jeśli leży już na karcie meczu; pierwszy odczyt sprowadza ją z powrotem. */
let oddane = new WeakMap<object, NaKarcie>(), zwrot = false; /** długość w bajtach i rodzaj oddanej tablicy */ const dlugosc = new WeakMap<object, number>(), rodzaj = new WeakMap<object, new (b: ArrayBuffer) => Tab>(); const czytane = new WeakSet<object>(), wroc = (a: Zrodlo): void => { const z = oddane.get(a); if (z && !wPamieci(a) && zyje(z)) { zwrot = true; try { void a.array; } finally { zwrot = false; } } };
/** ile bajtów ma tablica leżąca tylko na karcie (bez sprowadzania jej z powrotem) */ export const bajtyNaKarcie = (a: object): number => dlugosc.get(a) ?? 0;
/** Bufor na przepisanie danych z innego. WebGL nie miesza list trójkątów z resztą danych: kopia listy do zwykłego bufora zostawała samymi zerami. Lista dostaje więc bufor zaczęty jako lista (przy odpiętym zestawie buforów, żeby nie ruszyć cudzego). */
function zapasowy(g: WebGL2RenderingContext, n: number, lista: boolean): WebGLBuffer | null {
  const b = g.createBuffer(); if (!b) return null; if (lista) { const v = g.getParameter(g.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null; g.bindVertexArray(null); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, b); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, null); g.bindVertexArray(v); }
  g.bindBuffer(g.COPY_WRITE_BUFFER, b); g.bufferData(g.COPY_WRITE_BUFFER, n, lista ? g.STREAM_COPY : g.STREAM_READ); /* Chrome: bufor „do odczytu” dostaje kopię w pamięci wspólnej, a przy liście trójkątów gubi przy tym całą kartę */ return b;
}
/** Bufor z jedyną kopią danych zaraz zniknie: karta przepisuje go do zapasowego, a strona odbiera tablicę w tle (odczyt od razu zatrzymywał obraz, aż karta skończy rysować). Kto sięgnie po nią wcześniej, dostanie ją z zapasowego. */
interface NaBoku { a: Zrodlo; z: NaKarcie } const naBoku: NaBoku[] = [], /** jeszcze nieodebrane */ wDrodze = new Set<NaBoku>(); let odbior = false; /** wszystko, co karta przepisała na bok, jest już w pamięci strony */ export const daneWrocily = async (): Promise<void> => { for (let i = 0; i < 500 && odbior; i++) await new Promise((r) => setTimeout(r, 8)); };
function naBok(a: Zrodlo, b: WebGLBuffer): void {
  const z = oddane.get(a), n = dlugosc.get(a) ?? 0; if (!z || z.b !== b || wPamieci(a) || !zyje(z) || !n) return; const g = z.gl, b2 = zapasowy(g, n, z.lista); if (!b2) { wroc(a); return; }
  g.bindBuffer(g.COPY_READ_BUFFER, b); g.copyBufferSubData(g.COPY_READ_BUFFER, g.COPY_WRITE_BUFFER, 0, 0, n); g.bindBuffer(g.COPY_READ_BUFFER, null); g.bindBuffer(g.COPY_WRITE_BUFFER, null);
  const z2 = { gl: g, b: b2, lista: z.lista }; oddane.set(a, z2); const q = { a, z: z2 }; naBoku.push(q); wDrodze.add(q); if (!odbior) { odbior = true; setTimeout(() => void odbierz(), 0); }
}
function odbierzJedna(q: NaBoku): void { wDrodze.delete(q); const { a, z } = q; if (oddane.get(a) === z && !wPamieci(a) && zyje(z)) { zwrot = true; try { void a.array; } finally { zwrot = false; } } }
async function odbierz(): Promise<void> {
  while (naBoku.length) { const L = naBoku.splice(0), g = L[0].z.gl, f = g.isContextLost() ? null : g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush();
    if (f) { for (let i = 0; i < 400 && !g.isContextLost(); i++) { await new Promise((r) => setTimeout(r, 8)); const s = g.clientWaitSync(f, 0, 0); if (s === g.ALREADY_SIGNALED || s === g.CONDITION_SATISFIED) break; } g.deleteSync(f); }
    for (const q of L) { const { a, z } = q; odbierzJedna(q); if (z.gl === g || !z.gl.isContextLost()) { usuniete.add(z.b); z.gl.deleteBuffer(z.b); } } }
  odbior = false;
}
function oddaj(a: Zrodlo): void {
  if (czytane.has(a) /* ktoś na niej liczy: zostaje, żeby nie wracała z karty co klatkę */ || ZOSTAJE.has(a) || !wPamieci(a)) return; const D = a.array as unknown as Tab, z = D?.byteLength ? bufory.get(D) : undefined; if (!z || !zyje(z)) return;
  stanKarty.oddane++; stanKarty.mb += D.byteLength / 1048576; oddane.set(a, z); { const w = wlasciciel.get(z.b); if (!w) wlasciciel.set(z.b, a); else if (w instanceof Set) w.add(a); else if (w !== a) wlasciciel.set(z.b, new Set([w, a])); } dlugosc.set(a, D.byteLength); rodzaj.set(a, D.constructor as new (b: ArrayBuffer) => Tab);
  zabierzTablice(a as unknown as Leniwy, zKartyTeraz); /* próba: co z oddanych przeżyje mecz */ (globalThis as { __kartaSpis?: Set<WeakRef<object>> }).__kartaSpis?.add(new WeakRef(a));
}
/** Przepis na oddaną tablicę (leniwaTablica.ts): odczyt od razu, więc strona czeka na kartę; kto wie wcześniej, że będzie czytał, bierze je przez `zKarty`. */
function zKartyTeraz(a: Leniwy): Tab {
  const z = oddane.get(a), T = rodzaj.get(a), w = T ? new T(new ArrayBuffer(dlugosc.get(a) ?? 0)) : new Float32Array(0); if (!zwrot) czytane.add(a);
  if (z && zyje(z)) { const g = z.gl, byl = g.getParameter(g.COPY_READ_BUFFER_BINDING) as WebGLBuffer | null; g.bindBuffer(g.COPY_READ_BUFFER, z.b); g.getBufferSubData(g.COPY_READ_BUFFER, 0, w); g.bindBuffer(g.COPY_READ_BUFFER, byl); bufory.set(w, z); stanKarty.wrocilo++; stanKarty.wrociloMb += w.byteLength / 1048576; if (stanKarty.kto ??= (globalThis as { __kartaKto?: boolean }).__kartaKto ? {} : undefined) { const k = String(new Error().stack).split("\n").slice(2, 6).join(" < "); stanKarty.kto[k] = (stanKarty.kto[k] ?? 0) + w.byteLength / 1048576; } }
  else if (stanKarty.brak++ < 5) { (stanKarty.gdzie ??= []).push(`${w.constructor.name} ${w.length} ${String(new Error().stack).split("\n").slice(2, 7).join(" < ")}`); console.warn("[mecz3d] tablica oddana na kartę, a karty już nie ma"); } a._t = w; return w;
}
/** Siatki jednej części stroju albo ciała: rysowana, gęsta i rzadka oraz te, z których powstały (krój przed wpuszczeniem w spodenki) — z nich liczy się odzież. */
function siatkiCzesci(m: THREE.Mesh): THREE.BufferGeometry[] { const u = m.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }, l: THREE.BufferGeometry[] = []; for (const g of [m.geometry, u.geoHD, u.geoBaza]) if (g) { l.push(g); const z = g.userData.zrodloP21 as THREE.BufferGeometry | undefined; if (z?.isBufferGeometry) l.push(z); } return l; }
/** Ktoś zaraz będzie czytał siatki tych osób (przebranie po meczu): tablice przychodzą z karty w tle. Karta przepisuje je na bok, a strona odbiera gotowe, więc obraz nie staje. Wynik: funkcja, która oddaje je z powrotem. */
export async function zKarty(osoby: readonly THREE.Object3D[], /** tylko te atrybuty (nazwa; `index` — lista trójkątów) */ co?: RegExp): Promise<() => void> {
  const L = new Set<Zrodlo>(), dodaj = (a: Zrodlo): void => { const q = oddane.get(a); if (q && !wPamieci(a) && zyje(q)) L.add(a); }; for (const o of osoby) o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) for (const g of siatkiCzesci(m)) { for (const a of atrybuty(g, co)) dodaj(a); const lz = g.userData.przedLuzem as Zrodlo | undefined; if (lz && !co) dodaj(lz); } });
  const byly = await pobierz(L); return () => { for (const a of byly) oddaj(a); };
}
/** Te tablice z karty, w tle; wynik: które przyszły. */
async function pobierz(L: Iterable<Zrodlo>): Promise<Zrodlo[]> {
  const byly: Zrodlo[] = []; const lista = [...L].sort((a, b) => Number(oddane.get(a)?.lista ?? false) - Number(oddane.get(b)?.lista ?? false)); while (lista.length) { /* po ok. 1 MB naraz, listy trójkątów osobno */
    const z0 = oddane.get(lista[0]), gl = z0?.gl; if (!z0 || !gl) { lista.shift(); continue; } const porcja: { a: Zrodlo; z: NaKarcie; od: number; n: number }[] = []; let n = 0; while (lista.length && n < 1048576) { const z = oddane.get(lista[0]); if (z && z.gl === gl && z.lista !== z0.lista) break; const a = lista.shift()!; if (!z || z.gl !== gl || !zyje(z) || wPamieci(a)) continue; const b = (dlugosc.get(a) ?? 0); if (!b) continue; porcja.push({ a, z, od: n, n: b }); n += (b + 15) & ~15; } if (!porcja.length) continue;
    const bok = zapasowy(gl, n, z0.lista), cel = gl.COPY_WRITE_BUFFER, zr = gl.COPY_READ_BUFFER; if (!bok) break; for (const q of porcja) { gl.bindBuffer(zr, q.z.b); gl.copyBufferSubData(zr, cel, 0, q.od, q.n); } gl.bindBuffer(zr, null); gl.bindBuffer(cel, null); const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    if (f) { for (let i = 0; i < 400; i++) { await new Promise((r) => setTimeout(r, 8)); if (gl.isContextLost()) return []; const s = gl.clientWaitSync(f, 0, 0); if (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED) break; } gl.deleteSync(f); }
    const B = new Uint8Array(n); gl.bindBuffer(zr, bok); gl.getBufferSubData(zr, 0, B); gl.bindBuffer(zr, null); gl.deleteBuffer(bok);
    for (const q of porcja) { const k = rodzaj.get(q.a); if (!k || wPamieci(q.a)) continue; const w = new k(B.buffer.slice(q.od, q.od + q.n) as ArrayBuffer); bufory.set(w, q.z); stanKarty.wrocilo++; stanKarty.wrociloMb += w.byteLength / 1048576; (q.a as unknown as Leniwy)._t = w; byly.push(q.a); } }
  return byly;
}
/** Praca na siatkach osoby w trakcie gry (lżejsze listy lekarza, który pierwszy raz wszedł w kadr): od razu, gdy dane są w pamięci, a gdy leżą tylko na karcie — jak przyjdą w tle. Zwraca, czy już zrobiona. */
export function gdySaDane(o: THREE.Object3D, f: () => void): boolean {
  const komplet = (): boolean => { let jest = true; o.traverse((x) => { const m = x as THREE.Mesh; if (jest && m.isMesh) for (const g of siatkiCzesci(m)) for (const a of atrybuty(g)) if (!wPamieci(a)) { jest = false; return; } }); return jest; }; if (komplet()) { f(); return true; }
  void zKarty([o]).then((oddaj) => { if (o.parent && komplet() /* mecz zamknięty w trakcie czekania: danych już nie ma i nikt ich nie potrzebuje */) f(); oddaj(); }, () => undefined); return false;
}
/** Ktoś powstaje w trakcie meczu (zmiennik): siatki modelu, z których się go składa, leżą tylko na karcie. Przychodzą zawczasu, w tle, a po zbudowaniu osoby wracają na kartę. */
export async function zSiatkamiModelu<T>(f: () => Promise<T> | T, /** jeszcze zanim dane wrócą na kartę (lżejsze listy i atrybuty gotowej osoby) */ po?: (w: T) => void): Promise<T> {
  const oddaj = await zKarty((globalThis as { __wzorzec?: () => THREE.Object3D[] }).__wzorzec?.() ?? []); poCzekaniu(); try { const w = await f(); if (po) { await oddechKroku("gotowa osoba"); po(w); } return w; } finally { oddaj(); }
}
/** Z czego powstaje osoba budowana w trakcie meczu: wzorcowy model, siatki wspólne dla kilku osób i wszystkie listy trójkątów ludzi. Razem 9 MB (4K, 11 na 11), a bez nich zmiennik i przebieranie po meczu czekały na kartę
 *  po kilkadziesiąt razy; lista trójkątów nie da się nawet odebrać w tle. */
const ZOSTAJE = new WeakSet<object>(), /** numer osoby, nie ona sama: atrybut przeżywa czasem mecz i trzymałby całą zamkniętą scenę */ czyja = new WeakMap<object, number>();
/** Zostaje w pamięci. Jeśli zdążyła już trafić tylko na kartę (narysowała się wcześniej z kimś innym), wraca w tle, a przy zamykaniu meczu od razu: siatka wzorca służy też następnemu meczowi (na plaży znikały w nim bose stopy). */
const wracaja = new Set<Zrodlo>(), zostaje = (a: Zrodlo): void => { if (ZOSTAJE.has(a)) return; ZOSTAJE.add(a); if (!wPamieci(a)) wracaja.add(a); };
const wracajcie = (): void => { if (wracaja.size) void pobierz([...wracaja]).then(() => { for (const a of [...wracaja]) if (wPamieci(a)) wracaja.delete(a); }, () => undefined); };
export const atrybutNaKarcie = (a: Zrodlo): void => { if (zapisane.has(a) || ZOSTAJE.has(a) || a.usage !== THREE.StaticDrawUsage) return; zapisane.add(a); a.onUpload(() => oddaj(a)); oddaj(a); /* już wysłana: od razu */ };
/** Krój odzieży przeżywa mecz razem z modelem, a różnicę kształtu liczy od ciała osoby, na której powstał. Te tablice zostają w pamięci: w następnym meczu ich karty już nie ma i warstwa pod koszulką
 *  powstawała z samych zer, czyli dwa razy za duża. */
export const zostawTablice = (L: readonly (THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined)[] | undefined): void => { for (const a of L ?? []) if (a) zostaje(((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a) as unknown as Zrodlo); wracajcie(); };
/** Siatka zbudowana dla tego meczu: jej stałe atrybuty zostają tylko na karcie. Wołać przed pierwszym rysowaniem. */
export function tylkoNaKarcie(g: THREE.BufferGeometry | null | undefined): void {
  if (!g || g.userData.wspolna || !g.attributes.position) return; if (!g.boundingSphere) g.computeBoundingSphere();
  siatki.add(g); const lista = g.attributes.skinIndex ? g.index : null; /* listy trójkątów ludzi zostają w pamięci, niezależnie od tego, kto pierwszy się narysował: siatki wzorca przeżywają mecz, a skrócona lista powstaje już w trakcie gry */
  for (const a of atrybuty(g)) if (a !== (lista as unknown as Zrodlo)) atrybutNaKarcie(a);
}
/** Drobne rzeczy (butelki, piłki zapasowe, torby) mają siatki wspólne dla wszystkich meczów, a razem ważą tyle co nic: zostają w całości. */ const MALE = 16384;
/** Wszystko, co stoi w gałęzi sceny zbudowanej dla tego meczu (trybuny, bandy, dach): siatki bez szkieletu i kształtów. Ludzie w hali i na plaży siedzą w tej samej gałęzi, a ich drobiazgi (piłka przy
 *  nodze, okulary, rzeczy z ławki) i bryła widza z tłumu są wspólne dla wszystkich meczów, więc zostają w całości: z tłumu oddaje się tylko rozstawienie i cechy miejsc. */
export const galazNaKarcie = (o: THREE.Object3D): void => {
  const idz = (x: THREE.Object3D): void => { if (x.userData.rig || x.userData.boso !== undefined || /^(Human|zawodnik|lawkaFP|sztab)/i.test(x.name)) return; const m = x as THREE.Mesh, im = x as THREE.InstancedMesh, tlum = /^kibic/i.test(x.name) || !!(m.material as THREE.Material | undefined)?.userData?.kibic3d;
    if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.wspolna && !Object.keys(m.geometry?.morphAttributes ?? {}).length) { if (!tlum) { if (Math.max(...atrybuty(m.geometry).map((q) => (q.array as unknown as Tab).byteLength)) >= MALE) tylkoNaKarcie(m.geometry); } else for (const a of Object.values(m.geometry.attributes)) if ((a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) atrybutNaKarcie(a as unknown as Zrodlo);
      if (im.isInstancedMesh && im.count > 30) { if (!im.boundingSphere) im.computeBoundingSphere(); for (const a of [im.instanceMatrix, im.instanceColor]) if (a) atrybutNaKarcie(a as unknown as Zrodlo); } /* rozstawienie krzesełek i widzów */ }
    for (const c of x.children) idz(c); }; idz(o); };
/** Siatki osób (ciało, strój, buty, wszystkie plany) po wczytaniu: razem ok. 70 MB kopii na słabszym telefonie. Na karcie zostaje to, co ma tylko jedna osoba. */
export const osobyNaKarcie = (o: THREE.Object3D): void => {
  const ludzkie = (f: (m: THREE.SkinnedMesh, g: THREE.BufferGeometry) => void, zrodla = false) => o.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const u = m.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }; for (const g of zrodla ? siatkiCzesci(m) : [m.geometry, u.geoHD, u.geoBaza]) if (g?.attributes.skinIndex) f(m, g); });
  for (const w of (globalThis as { __wzorzec?: () => THREE.Object3D[] }).__wzorzec?.() ?? []) w.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) for (const g of siatkiCzesci(m)) for (const a of atrybuty(g)) zostaje(a); });
  ludzkie((m, g) => { if (g.index) zostaje(g.index as unknown as Zrodlo); let k: THREE.Object3D = m; while (k.parent && !k.userData.podOsoba && !k.userData.rig) k = k.parent; for (const a of atrybuty(g)) { const c = czyja.get(a); if (c === undefined) czyja.set(a, k.id); else if (c !== k.id) zostaje(a); } }, true); /* siatka źródłowa jednej osoby (krój przed wpuszczeniem w spodenki) bywa rysowana przez drugą: też jest wspólna. Na plaży spodenki obsługi zostawały przez to tylko na karcie */
  ludzkie((_, g) => tylkoNaKarcie(g)); wracajcie(); };
/** Próba „za wcześnie” (narzedzia/test-tablic.mjs): najgorszy przypadek — wszystkie narysowane tablice ludzi trafiają na kartę, zanim wiadomo, które są wspólne; potem zwykły przydział. Zwraca, ile oddano. */
(globalThis as { __zaWczesnie?: (o: THREE.Object3D) => number }).__zaWczesnie = (o) => { const L = new Set<Zrodlo>(); o.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh) for (const g of siatkiCzesci(m)) if (!g.userData.wspolna) for (const a of atrybuty(g)) if (a.usage === THREE.StaticDrawUsage) L.add(a); });
  let n = 0; for (const a of L) { ZOSTAJE.delete(a); zapisane.delete(a); czytane.delete(a); oddaj(a); if (!wPamieci(a)) n++; } osobyNaKarcie(o); return n; };
/** Tekstura tego meczu, której nikt już nie przemaluje: po wysłaniu znikają bajty wszystkich poziomów. */
export function teksturaNaKarcie(t: THREE.Texture | null | undefined): void {
  if (!t || t.userData.wspolna || zapisane.has(t)) return; zapisane.add(t); const byl = t.onUpdate as ((t: THREE.Texture) => void) | null;
  t.onUpdate = (() => { byl?.(t); const m = t.mipmaps as unknown as { data?: ArrayBufferView | null }[] | undefined, im = t.image as { data?: ArrayBufferView | null } | null; let b = 0; for (const q of m ?? []) if (q?.data) { b += q.data.byteLength; q.data = null; } if (im && ArrayBuffer.isView(im.data)) { b += im.data.byteLength; im.data = null; } if (b) { stanKarty.tekstury++; stanKarty.teksturyMb += b / 1048576; } }) as unknown as THREE.Texture["onUpdate"];
}
// ——— gęste włosy ———
/** Na karcie są gęste włosy najwyżej kilku ostatnich osób ze zbliżeń (2–3 MB na osobę), a kilka sekund po scenie nie ma ich wcale; przy następnym zbliżeniu liczą się od nowa w krokach. */
const GESTE = 4, PO_SCENIE = 8000, geste: { g: THREE.BufferGeometry; zapomnij: () => void; od: number }[] = []; let uzycia = new WeakMap<object, number>(), zegarGestych = 0; poOstatniejScenie(() => { geste.length = 0; uzycia = new WeakMap(); });
export function wezGeste(g: THREE.BufferGeometry): void { const i = geste.findIndex((x) => x.g === g); if (i >= 0) geste.splice(i, 1); uzycia.set(g, (uzycia.get(g) ?? 0) + 1); }
export function odlozGeste(g: THREE.BufferGeometry, zapomnij: () => void): void {
  uzycia.set(g, Math.max(0, (uzycia.get(g) ?? 0) - 1)); const i = geste.findIndex((x) => x.g === g); if (i >= 0) geste.splice(i, 1); geste.push({ g, zapomnij, od: performance.now() });
  while (geste.length > GESTE) oddajGeste(geste.shift()!); pilnujGestych();
}
function oddajGeste(s: (typeof geste)[number]): void { if (uzycia.get(s.g)) return; s.zapomnij(); (s.g.userData as { zapomnij?: () => void }).zapomnij?.(); s.g.userData.oddana = true; /* kto ma ją jeszcze w spisie, liczy nową */ const byl = zamykanie.trwa; zamykanie.trwa = true; try { s.g.dispose(); (s.g.userData as { podG?: THREE.BufferGeometry }).podG?.dispose(); /* kopia pod czapką: większość tablic ma wspólną z fryzurą */ } finally { zamykanie.trwa = byl; } }
function pilnujGestych(): void { if (zegarGestych) return; zegarGestych = window.setTimeout(() => { zegarGestych = 0; const t = performance.now(); while (geste.length && t - geste[0].od > PO_SCENIE) oddajGeste(geste.shift()!); if (geste.length) pilnujGestych(); }, 2000); }
/* wspólne moduły gry (włosy) nie znają silnika meczu: siatka policzona w trakcie meczu zgłasza się tędy */ (globalThis as { __naKarte?: (g: THREE.BufferGeometry) => void }).__naKarte = tylkoNaKarcie; (globalThis as { __teksturaNaKarte?: (t: THREE.Texture) => void }).__teksturaNaKarte = teksturaNaKarcie; (globalThis as { __zKarty?: typeof zKarty }).__zKarty = zKarty;
