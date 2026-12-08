export const los = (a: number, b: number) => a + Math.random() * (b - a);
export const losInt = (a: number, b: number) => Math.floor(los(a, b + 1));
export const wybierz = <T>(t: readonly T[]): T => t[Math.floor(Math.random() * t.length)];
export const szansa = (p: number) => Math.random() < p;

export function wybierzWazone<T>(t: T[], waga: (x: T) => number): T {
  const suma = t.reduce((s, x) => s + waga(x), 0);
  let r = Math.random() * suma;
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
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

export function tasuj<T>(t: T[]): T[] {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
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
