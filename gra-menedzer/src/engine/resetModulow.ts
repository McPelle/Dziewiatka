// Łatka 1.14 (dryf świata): pamięć modułów silnika, która żyje dłużej niż jedna gra (pamięci podręczne, rejestry
// „ostatniego stanu”, listy niedawnych tekstów). Nowa gra i wczytanie zapisu czyszczą ją, żeby ten sam start (ziarno,
// ścieżka, klub) dawał zawsze ten sam świat — także po wcześniejszej grze w tym samym uruchomieniu aplikacji
// (np. nowy sezon, potem „Nowa gra”). Moduł bez importów: każdy moduł z taką pamięcią rejestruje tu swoje czyszczenie.
const resety: (() => void)[] = [];
const skad: string[] = [];

/** Zarejestruj czyszczenie pamięci modułu (wołane przy imporcie modułu). */
export function przyNowejGrze(wyczysc: () => void): void {
  resety.push(wyczysc);
  skad.push((new Error().stack ?? "").split("\n")[2]?.trim() ?? "?"); // 2.1.25: który moduł (dla testera determinizmu)
}
/** 2.1.25 (tester): wyczyść tylko moduły o indeksach [od, do) — wyszukiwanie pamięci zależnej od stanu gry. */
export function wyczyscModulyZakres(od: number, d: number): void { for (let i = od; i < Math.min(d, resety.length); i++) { try { resety[i](); } catch { /* */ } } }
/** 2.1.25 (tester): miejsce rejestracji każdego czyszczenia. */
export const skadModuly = (): string[] => [...skad];

/** Wyczyść pamięć wszystkich zarejestrowanych modułów (nowaGra, wczytanie zapisu). */
export function wyczyscPamiecModulow(): void { for (const f of resety) { try { f(); } catch { /* jeden moduł nie blokuje reszty */ } } }

/** Wpis do wspólnego słownika danych (miejscowości, boiska OSM) na czas jednej gry: przy nowej grze / wczytaniu zapisu
 *  wpis znika, a gra, która go potrzebuje, dopisuje go ponownie (rejestracja klubu po wczytaniu). */
const dopisane: [Record<string, unknown>, string][] = [];
export function dopiszNaGre<T>(slownik: Record<string, T>, klucz: string, wartosc: T): void {
  if (klucz in slownik) return;
  slownik[klucz] = wartosc; dopisane.push([slownik as Record<string, unknown>, klucz]);
}
przyNowejGrze(() => { for (const [o, k] of dopisane) delete o[k]; dopisane.length = 0; });

/** Liczba zarejestrowanych modułów (dla testera). */
export function ileModulowZPamiecia(): number { return resety.length; }
