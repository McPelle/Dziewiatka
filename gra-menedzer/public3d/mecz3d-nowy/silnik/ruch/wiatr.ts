// WIATR NA SCENIE: jeden dla wszystkich ubrań, chorągiewek i siatek [m/s, układ obrazu]. Plaża bierze go z fizyki piłki (gra/plaza), trawa z pogody i ziarna meczu, hala ma zero. Podmuchy liczy się z czasu, więc obraz i powtórka widzą to samo.
export const WIATR = { x: 0, z: 0 };
export function ustawWiatr(x: number, z: number): void { WIATR.x = x; WIATR.z = z; }
/** Siła podmuchu w tej chwili (średnio 1): wolna fala i szybsze szarpnięcia. `faza` rozsuwa ludzi, żeby nie falowali równo. */
export const podmuch = (t: number, faza = 0): number => 1 + 0.38 * Math.sin(t * 0.9 + faza) + 0.22 * Math.sin(t * 2.7 + faza * 1.7) + 0.12 * Math.sin(t * 6.1 + faza * 2.3);
/** Wiatr na stadionie z opisu pogody: zwykle lekka bryza, przy śniegu i deszczu mocniej, przy wietrznej pogodzie 6–9 m/s. MODEL. */
export function wiatrPogody(pogoda: string | undefined, los: () => number): [number, number] { const p = pogoda ?? "", v = /wiatr|wichur/i.test(p) ? 6 + 3 * los() : /snieg|śnieg|deszcz|ulew/i.test(p) ? 2 + 3 * los() : 0.4 + 2.2 * los() * los(), k = los() * 6.283; return [Math.cos(k) * v, Math.sin(k) * v]; }
