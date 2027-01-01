// Tablica atrybutu, której może chwilowo nie być w pamięci strony: kształt osoby zapisany w skrócie (szybkieWczytanie.ts) albo dane leżące tylko na karcie (naKarcie.ts). `array` czyta się jak
// zawsze; gdy tablicy nie ma, dostarcza ją zapisany przepis. Dostęp jest jeden, wspólny, na prototypie.
// Przy okazji: każdy atrybut ma te same pola. Silnik przeglądarki przyspiesza getX() tylko dla czterech odmian obiektu; osobne metody i pola dokładane pojedynczym atrybutom robiły z nich dziesiątki
// odmian, a każda liczba odczytana w całej grze kosztowała cztery razy więcej (17 zamiast 4 ns; punkty ciała przy wczytywaniu meczu: 7 s).
import * as THREE from "three";

export type Tab = { readonly length: number; [i: number]: number };
export type Leniwy = (THREE.BufferAttribute | THREE.InterleavedBuffer) & { /** tablica, gdy jest w pamięci; null — dostarczy ją przepis */ _t?: Tab | null; /** wspólne zera: kto chce pisać, dostaje najpierw własną tablicę */ _z?: boolean };
const PRZEPISY = new WeakMap<object, (a: Leniwy) => Tab>(), wlasna = Object.prototype.hasOwnProperty, NIC = (): void => undefined;
const brak = (a: Leniwy): Tab | null | undefined => { const p = PRZEPISY.get(a); return p ? p(a) : a._t; };
for (const P of [THREE.BufferAttribute.prototype, THREE.InterleavedBuffer.prototype] as object[]) if (!wlasna.call(P, "array")) Object.defineProperty(P, "array", { configurable: true, get(this: Leniwy) { const t = this._t; return t === null ? brak(this) : t; },
  set(this: Leniwy & { onUploadCallback: () => void }, v: Tab) { if (this._z === undefined) { this._z = false; this.onUploadCallback = NIC; } this._t = v; } });
/** Czy tablica leży teraz w pamięci strony (odczyt `array` nic nie kosztuje). */
export const wPamieci = (a: object): boolean => (a as Leniwy)._t !== null;
/** Od teraz tablicę podaje `przepis` (przy każdym odczycie, dopóki nie wpisze jej do `_t` albo `array`). */
export function zabierzTablice(a: Leniwy, przepis: (a: Leniwy) => Tab): void { if (wlasna.call(a, "array")) delete (a as { array?: unknown }).array; /* atrybut starszy niż ten moduł */ PRZEPISY.set(a, przepis); a._t = null; }

{ const P = THREE.BufferAttribute.prototype as unknown as Record<string, unknown> & { __leniwa?: boolean }, zn = THREE.MathUtils.denormalize as (x: number, a: unknown) => number; type A = Leniwy & { itemSize: number; normalized: boolean; array: unknown };
  if (!P.__leniwa) { P.__leniwa = true;
    // odczyt: tablica brana raz, nie dwa razy na każdą liczbę (osobne funkcje, nie jeden przepis: przeglądarka przyspiesza każdą według tego, co sama widziała)
    P.getX = function getX(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize]; return this.normalized ? zn(x, D) : x; };
    P.getY = function getY(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + 1]; return this.normalized ? zn(x, D) : x; };
    P.getZ = function getZ(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + 2]; return this.normalized ? zn(x, D) : x; };
    P.getW = function getW(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + 3]; return this.normalized ? zn(x, D) : x; };
    P.getComponent = function getComponent(this: A, i: number, c: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + c]; return this.normalized ? zn(x, D) : x; };
    // to samo dla atrybutów pomocniczych klas three.js, żeby zwykłe getX() widziało najwyżej cztery odmiany
    const F = THREE.Float32BufferAttribute.prototype as unknown as Record<string, unknown>, I = THREE.Uint16BufferAttribute.prototype as unknown as Record<string, unknown>, J = THREE.Uint32BufferAttribute.prototype as unknown as Record<string, unknown>;
    F.getX = function getX(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize]; return this.normalized ? zn(x, D) : x; };
    F.getY = function getY(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + 1]; return this.normalized ? zn(x, D) : x; };
    F.getZ = function getZ(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + 2]; return this.normalized ? zn(x, D) : x; };
    F.getComponent = function getComponent(this: A, i: number, c: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize + c]; return this.normalized ? zn(x, D) : x; };
    I.getX = function getX(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize]; return this.normalized ? zn(x, D) : x; }; J.getX = function getX(this: A, i: number): number { const D = (this._t ?? this.array) as Tab, x = D[i * this.itemSize]; return this.normalized ? zn(x, D) : x; };
    // cały punkt naraz
    const V = THREE.Vector3.prototype as unknown as { fromBufferAttribute: (this: THREE.Vector3, a: unknown, i: number) => THREE.Vector3 }, stary = V.fromBufferAttribute;
    V.fromBufferAttribute = function fromBufferAttribute(this: THREE.Vector3, a0: unknown, i: number): THREE.Vector3 { const a = a0 as A, D = a._t as Tab | null | undefined; if (!D || a.normalized) return stary.call(this, a0, i); const k = i * a.itemSize; this.x = D[k]; this.y = D[k + 1]; this.z = D[k + 2]; return this; };
    // zapis do wspólnych zer: atrybut dostaje najpierw własną tablicę (przepis daje morfyBezBuforow.ts)
    for (const n of ["set", "copyAt", "copyArray", "applyMatrix3", "applyMatrix4", "applyNormalMatrix", "transformDirection"]) { const s = P[n] as ((...x: unknown[]) => unknown) | undefined; if (s) P[n] = function (this: A, ...x: unknown[]) { if (this._z) naWlasna(this); return s.apply(this, x); }; }
    const sX = P.setX as (i: number, x: number) => unknown, sY = P.setY as typeof sX, sZ = P.setZ as typeof sX, sW = P.setW as typeof sX, sC = P.setComponent as (i: number, c: number, x: number) => unknown, s2 = P.setXY as typeof sC, s3 = P.setXYZ as (i: number, x: number, y: number, z: number) => unknown, s4 = P.setXYZW as (i: number, x: number, y: number, z: number, w: number) => unknown;
    P.setX = function setX(this: A, i: number, x: number) { if (this._z) naWlasna(this); return sX.call(this, i, x); }; P.setY = function setY(this: A, i: number, x: number) { if (this._z) naWlasna(this); return sY.call(this, i, x); };
    P.setZ = function setZ(this: A, i: number, x: number) { if (this._z) naWlasna(this); return sZ.call(this, i, x); }; P.setW = function setW(this: A, i: number, x: number) { if (this._z) naWlasna(this); return sW.call(this, i, x); };
    P.setComponent = function setComponent(this: A, i: number, c: number, x: number) { if (this._z) naWlasna(this); return sC.call(this, i, c, x); }; P.setXY = function setXY(this: A, i: number, x: number, y: number) { if (this._z) naWlasna(this); return s2.call(this, i, x, y); };
    P.setXYZ = function setXYZ(this: A, i: number, x: number, y: number, z: number) { if (this._z) naWlasna(this); return s3.call(this, i, x, y, z); }; P.setXYZW = function setXYZW(this: A, i: number, x: number, y: number, z: number, w: number) { if (this._z) naWlasna(this); return s4.call(this, i, x, y, z, w); }; } }
/** Kto robi z wspólnych zer własną tablicę (wpisuje się morfyBezBuforow.ts przy pierwszych zerach). */
let wlasnaTablica: ((a: THREE.BufferAttribute) => void) | null = null;
function naWlasna(a: Leniwy): void { a._z = false; wlasnaTablica?.(a as THREE.BufferAttribute); }
/** Atrybut trzyma od teraz wspólne zera: pierwszy zapis przez set…() zrobi mu własną tablicę. */
export function wspolneZera(a: THREE.BufferAttribute, wlasna: (a: THREE.BufferAttribute) => void): void { wlasnaTablica = wlasna; (a as Leniwy)._z = true; }
