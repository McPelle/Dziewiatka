// Jedno miejsce do chowania i oddawania tablicy atrybutu. Nowy mecz 3D (mecz2/silnik/obraz/leniwaTablica.ts) trzyma tablicę każdego atrybutu w polu `_t`, a `array` czyta z prototypu;
// samo podłożenie własnego `array` zostawiałoby starą tablicę w `_t`: pamięć by się nie zwalniała, a odczyt getX() nie widziałby późniejszych zapisów. Działa też bez tamtego pliku.
type A = { _t?: unknown; array?: unknown };
/** Od teraz `array` podaje `get`; dawna tablica nie jest już nigdzie trzymana. */
export function schowajTablice<T>(a: object, get: () => T, set: (w: T) => void): void { Object.defineProperty(a, "array", { configurable: true, enumerable: true, get, set }); if ("_t" in a) (a as A)._t = null; }
/** `array` jest znów zwykłą tablicą. */
export function zwyklaTablica(a: object, w: unknown): void { if ("_t" in a) { delete (a as A).array; (a as A)._t = w; } else Object.defineProperty(a, "array", { configurable: true, enumerable: true, writable: true, value: w }); }
