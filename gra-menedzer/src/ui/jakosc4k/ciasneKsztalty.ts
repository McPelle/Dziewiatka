// 2.3.0 (pamięć telefonu): kształty osób (budowa, twarz, mimika) karta ma w swojej teksturze, a w pamięci strony leżały drugi raz: ok. 100 MB w meczu. Karta nie odda ich co do bitu (ma je w połówkach),
// więc zostają po stronie strony, ale ciasno: większość wierzchołków danego kształtu się nie rusza, wystarczy spis ruszonych i ich liczby — rozpakowanie daje te same bity. Kształty gęste (strój jednej
// osoby rusza się cały) zostają w połówkach, czyli z dokładnością, z jaką i tak rysuje je karta (setne części milimetra).
// Kto zajrzy do kształtu (twarz kolejnej osoby, zbliżenie, następny mecz), dostaje z powrotem zwykłą tablicę. Po chwili spokoju wraca ona do ciasnej postaci — z tym, co ktoś w niej zmienił.
import * as THREE from "three"; import { pustyMorf } from "./morfyBezBuforow";

type Tab = Float32Array | Int16Array | Int8Array | Uint8Array | Uint16Array; type Klasa = { new (n: number): Tab; new (b: ArrayBufferLike, od: number, n: number): Tab; BYTES_PER_ELEMENT: number };
interface Paczka { T: Klasa; n: number; krok: number; maska: Uint8Array; dane: Tab; /** liczby w połówkach */ pol?: true; rozpakowana?: WeakRef<Tab> }
export const stanCiasnych = { sciagniete: 0, mbPrzed: 0, mbPo: 0, rozpakowane: 0, mbRozpakowane: 0, geste: 0, rozne: 0 };
/** Mniejsze tablice nie są warte pracy. */ export const NAJMNIEJ_KSZTALT = 8192; /** Zysk mniejszy niż 30% — zostaje zwykła; powyżej tej części rozmiaru liczby idą w połówki. */ const OPLACA = 0.7, DOKLADNIE = 0.35;
/** Najbliższa połówka (tablice three.js ucinają w dół). */ const polowka = (v: number): number => { const h = THREE.DataUtils.toHalfFloat(v), a = THREE.DataUtils.fromHalfFloat(h); if (a === v || (h & 0x7fff) >= 0x7bff) return h; return Math.abs(THREE.DataUtils.fromHalfFloat(h + 1) - v) < Math.abs(a - v) ? h + 1 : h; };
const bity = (T: Tab): Uint8Array => new Uint8Array(T.buffer, T.byteOffset, T.byteLength);

/** Ciasny zapis tablicy; null, gdy się nie opłaca. Porównanie po bitach (−0 też zostaje −0). `tylkoDokladnie` — bez połówek. */
export function scisnij(D: Tab, krok: number, tylkoDokladnie = false): Paczka | null {
  const T = D.constructor as unknown as Klasa, B = T.BYTES_PER_ELEMENT, n = D.length; if (!krok || n % krok || D.byteOffset % B) return null;
  const L = (B === 4 ? new Int32Array(D.buffer, D.byteOffset, n) : B === 2 ? new Int16Array(D.buffer, D.byteOffset, n) : new Int8Array(D.buffer, D.byteOffset, n)), w = n / krok, maska = new Uint8Array((w + 7) >> 3); let ile = 0;
  for (let i = 0, q = 0; i < w; i++, q += krok) for (let k = 0; k < krok; k++) if (L[q + k] !== 0) { maska[i >> 3] |= 1 << (i & 7); ile++; break; }
  const pelne = maska.byteLength + ile * krok * B, pol = !tylkoDokladnie && D instanceof Float32Array && pelne > D.byteLength * DOKLADNIE && D.every((v) => v > -60000 && v < 60000); // NaN i liczby spoza połówek: tylko dokładnie
  if (!pol && pelne > D.byteLength * OPLACA) return null;
  if (pol) { const dane = new Uint16Array(ile * krok); for (let i = 0, z = 0; i < w; i++) if (maska[i >> 3] & (1 << (i & 7))) { for (let k = 0; k < krok; k++) dane[z++] = polowka(D[i * krok + k]); } return { T, n, krok, maska, dane, pol: true }; }
  const dane = new T(ile * krok); for (let i = 0, z = 0; i < w; i++) if (maska[i >> 3] & (1 << (i & 7))) { for (let k = 0; k < krok; k++) dane[z++] = D[i * krok + k]; }
  return { T, n, krok, maska, dane };
}
export function rozpakuj(p: Paczka): Tab {
  const f = THREE.DataUtils.fromHalfFloat, D = new p.T(p.n), w = p.n / p.krok; for (let i = 0, z = 0; i < w; i++) { if (!p.maska[i >> 3]) { i |= 7; continue; } if (p.maska[i >> 3] & (1 << (i & 7))) for (let k = 0; k < p.krok; k++) D[i * p.krok + k] = p.pol ? f(p.dane[z++]) : p.dane[z++]; } return D;
}
const paczki = new WeakMap<Tab, Paczka | 0>(); // jedna tablica w dwóch atrybutach = jedna paczka
const okno = (): { __naKarcieSuma?: boolean; __ciasne?: unknown } => (typeof window !== "undefined" ? window : globalThis) as never;
const zwykla = (a: THREE.BufferAttribute, w: Tab) => Object.defineProperty(a, "array", { configurable: true, enumerable: true, writable: true, value: w });
const ciasny = (a: THREE.BufferAttribute): boolean => !!Object.getOwnPropertyDescriptor(a, "array")?.get;

/** Osobno, żeby domknięcia trzymały paczkę, a nie zwykłą tablicę. */
function podmien(a: THREE.BufferAttribute, p: Paczka, ruszony: (a: object) => void): void {
  Object.defineProperty(a, "array", { configurable: true, enumerable: true, get: () => { ruszony(a); let D = p.rozpakowana?.deref(); if (!D) { D = rozpakuj(p); p.rozpakowana = new WeakRef(D); stanCiasnych.rozpakowane++; stanCiasnych.mbRozpakowane += D.byteLength / 1048576; } zwykla(a, D); return D; }, set: (w: Tab) => { ruszony(a); zwykla(a, w); } });
}

export class CiasneKsztalty {
  /** Kształty, do których ktoś zajrzał: kiedy i który raz. Wracają do ciasnej postaci po 20 s, potem po 40, 80… */ private ruszone = new WeakMap<object, { t: number; ile: number }>(); private widziane = new WeakMap<THREE.BufferAttribute, number>(); private gotowe = new WeakSet<THREE.BufferAttribute>();
  constructor(private czekaj = 4000, private teraz: () => number = () => performance.now()) { okno().__ciasne = stanCiasnych; }
  private ruszony = (a: object): void => { this.ruszone.set(a, { t: this.teraz(), ile: (this.ruszone.get(a)?.ile ?? 0) + 1 }); this.gotowe.delete(a as THREE.BufferAttribute); };
  private swiezy(a: object): boolean { const q = this.ruszone.get(a); return !!q && this.teraz() - q.t < this.czekaj * 5 * 2 ** Math.min(6, q.ile - 1); }
  /** Jeden kształt; ściska dopiero przy drugim spotkaniu (po `czekaj` ms), gdy postać jest już złożona i narysowana. */
  jeden(a: THREE.BufferAttribute): boolean {
    if (this.gotowe.has(a) || this.swiezy(a) || (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || a.usage !== THREE.StaticDrawUsage || ciasny(a)) return false;
    const t = this.widziane.get(a); if (t === undefined) { this.widziane.set(a, this.teraz()); return false; } if (this.teraz() - t < this.czekaj) return false; this.gotowe.add(a);
    const D = a.array as Tab; if (!ArrayBuffer.isView(D) || D.byteLength < NAJMNIEJ_KSZTALT || D.buffer.byteLength > D.byteLength * 1.5 /* widok wspólnej pamięci: nic by się nie zwolniło */ || pustyMorf(a)) return false;
    let p = paczki.get(D); if (p === undefined) { p = scisnij(D, a.itemSize) ?? 0; paczki.set(D, p); if (p) { stanCiasnych.sciagniete++; stanCiasnych.mbPrzed += D.byteLength / 1048576; stanCiasnych.mbPo += (p.dane.byteLength + p.maska.byteLength) / 1048576; if (okno().__naKarcieSuma) { const R = rozpakuj(p), x = bity(D), y = bity(R); if (p.pol ? !D.every((v, i) => Math.abs(v - R[i]) <= Math.abs(v) * 5e-4 + 1e-7) : !x.every((v, i) => v === y[i])) { stanCiasnych.rozne++; p = 0; paczki.set(D, 0); } } } else stanCiasnych.geste++; }
    if (!p) return false; podmien(a, p, this.ruszony); return true;
  }
  /** Wszystkie kształty sceny, także odmiany siatek czekające w userData. Kończy po `ms` milisekundach i zwraca false, gdy coś zostało. */
  scena(s: THREE.Object3D, ms = Infinity): boolean {
    const byly = new Set<THREE.BufferGeometry>(), L: THREE.BufferAttribute[] = [];
    const w = (x: unknown) => { const g = x as THREE.BufferGeometry | undefined; if (!g?.isBufferGeometry || byly.has(g)) return; byly.add(g); for (const l of Object.values(g.morphAttributes)) for (const a of (l ?? []) as THREE.BufferAttribute[]) if (a && !this.gotowe.has(a) && !this.swiezy(a)) L.push(a); for (const y of Object.values(g.userData)) w(y); };
    s.traverse((o) => { w((o as THREE.Mesh).geometry); for (const x of Object.values(o.userData)) w(x); });
    const t0 = this.teraz(); let n = 0; for (const a of L) { if (n && this.teraz() - t0 > ms) return false; if (this.jeden(a)) n++; } return true;
  }
}
