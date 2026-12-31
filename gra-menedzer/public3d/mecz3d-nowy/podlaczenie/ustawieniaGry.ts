// Ustawienia meczu granego palcem. Osobny mały plik (bez silnika i bez three.js): czyta go ekran ustawień gry i silnik.
export interface UstawieniaGry { /** prawdziwe minuty na połowę */ minuty: number; /** rywal: 0 łatwy … 3 mistrz */ poziom: number; /** pomoc przy podaniach: 0 pełna, 1 częściowa, 2 ręczna */ pomoc: 0 | 1 | 2; /** napisy pod przyciskami na boisku */ napisy: boolean; nowySilnik: boolean; /** zamiast meczu trening rzutów wolnych, rożnych albo karnych */ trening?: "wolny" | "rozny" | "karny" | "przedluzony" | null }
const KLUCZ = "dziewiatka:nowyMecz3D:gra", w = (x: unknown, a: number, b: number, z: number) => (typeof x === "number" && x >= a && x <= b ? x : z);
const zapisane = (): Partial<UstawieniaGry> => { try { return JSON.parse(window.localStorage.getItem(KLUCZ) ?? "{}") as Partial<UstawieniaGry>; } catch { return {}; } };
const z = zapisane();
export const ustawieniaGry: UstawieniaGry = { minuty: w(z.minuty, 1, 20, 3), poziom: Math.round(w(z.poziom, 0, 3, 1)), pomoc: Math.round(w(z.pomoc, 0, 2, 0)) as 0 | 1 | 2, napisy: z.napisy !== false, nowySilnik: true };
/** Wybór gracza z ekranu ustawień: działa od następnego meczu i zostaje na tym urządzeniu. */
export function ustawGre(q: Partial<Pick<UstawieniaGry, "minuty" | "poziom" | "pomoc" | "napisy">>): void { Object.assign(ustawieniaGry, q); try { window.localStorage.setItem(KLUCZ, JSON.stringify({ minuty: ustawieniaGry.minuty, poziom: ustawieniaGry.poziom, pomoc: ustawieniaGry.pomoc, napisy: ustawieniaGry.napisy })); } catch { /* prywatna karta: działa do zamknięcia gry */ } }
