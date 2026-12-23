// P43 (sesja 3, 2.1.19): źródło losowości. Poza meczem — Math.random (bez zmian). W `zLosem(stan, fn)` — generator z ziarnem (mulberry32),
// którego stan (jedna liczba) zapisuje się w meczu: ten sam mecz odtwarza się krok po kroku (zapis w trakcie, powtórka, scena 3D).
let zrodlo: (() => number) | null = null;
/** Liczba losowa 0..1 z bieżącego źródła (w meczu — z ziarna meczu; poza meczem — Math.random wołane za każdym razem, więc podmiana w testach działa). */
export const rnd = (): number => (zrodlo ? zrodlo() : Math.random());
/** Uruchom `fn` z losowością z ziarna `stan.ziarno`; po wyjściu zapisuje stan generatora (następny krok kontynuuje sekwencję). */
let aktywny: { ziarno: number } | null = null;
export function zLosem<T>(stan: { ziarno: number }, fn: () => T): T {
  if (aktywny === stan) return fn(); // zagnieżdżone wywołanie tego samego meczu — ten sam strumień (bez powtórzeń liczb)
  const poprzednie = zrodlo, poprzedniStan = aktywny; let a = stan.ziarno >>> 0; aktywny = stan;
  zrodlo = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return fn(); } finally { stan.ziarno = a; zrodlo = poprzednie; aktywny = poprzedniStan; }
}
/** Ziarno z tekstu (FNV-1a). */
export const ziarnoZ = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export const los = (a: number, b: number) => a + rnd() * (b - a);
export const losInt = (a: number, b: number) => Math.floor(los(a, b + 1));
export const wybierz = <T>(t: readonly T[]): T => t[Math.floor(rnd() * t.length)];
export const szansa = (p: number) => rnd() < p;

export function wybierzWazone<T>(t: T[], waga: (x: T) => number): T {
  const suma = t.reduce((s, x) => s + waga(x), 0);
  let r = rnd() * suma;
  for (const x of t) {
    r -= waga(x);
    if (r <= 0) return x;
  }
  return t[t.length - 1];
}

export function poisson(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rnd();
  } while (p > L);
  return k - 1;
}

export function tasuj<T>(t: T[]): T[] {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Audyt 2026: spacje niełamliwe (U+00A0) w kwotach — na wąskim ekranie „130 786 zł” nie łamie się w środku liczby.
export const zl = (n: number) =>
  `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0zł`;

/** Sama forma słowa po liczebniku (bez liczby): odmSlowo(3,"osoba","osoby","osób") → „osoby” — gdy liczbę formatuje ktoś inny (liczba(), toLocaleString). */
export function odmSlowo(n: number, jeden: string, dwa: string, piec: string): string {
  const a = Math.abs(Math.round(n)), d = a % 10, s = a % 100;
  return a === 1 ? jeden : d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? dwa : piec;
}

/** Polska odmiana rzeczownika po liczebniku: odm(1,"gol","gole","goli") → „1 gol", 3 → „3 gole", 5 → „5 goli". */
export function odm(n: number, jeden: string, dwa: string, piec: string): string {
  const a = Math.abs(Math.round(n)), d = a % 10, s = a % 100;
  const w = a === 1 ? jeden : d >= 2 && d <= 4 && !(s >= 12 && s <= 14) ? dwa : piec;
  return `${n.toLocaleString("pl-PL")} ${w}`;
}
