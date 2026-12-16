// Daty urodzenia zawodników — rdzeń bez importów silnika (bez cykli): dzień i miesiąc z trwałego id (albo z prawdziwej
// daty „DD.MM.RRRR”), rok z wieku. Nic nie trafia do zapisu — data wynika z id i wieku.
//
// Dwa tryby wieku:
//  - „sezonowy” (dawny): `wiek` = wiek w dniu startu sezonu (1 lipca), wszyscy starzeją się na przełomie sezonów;
//  - „wg urodzin” (od audytu r9, pkt 16): `wiek` = wiek w dniu gry, rośnie w dniu urodzin (engine/urodziny/index.ts).
// Zegar (`zegarUrodzin`) mówi, który tryb obowiązuje dla aktywnej gry; ustawia go dzienny hak, wczytanie zapisu i nowa gra.

import { przyNowejGrze } from "../resetModulow";

const DNI_MIES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Dzień i miesiąc urodzin: prawdziwy (dataUr) albo stały z id (ten sam wzór co dawniej w swiat.dataUrodzenia — daty z profilu się nie zmieniają). */
export function dzienUrodzin(z: { id: string; dataUr?: string }): { d: number; m: number } {
  if (z.dataUr) { const x = /^(\d{1,2})\.(\d{1,2})\./.exec(z.dataUr); if (x) return { d: Number(x[1]), m: Number(x[2]) }; }
  let h = 0;
  for (let i = 0; i < z.id.length; i++) h = (h * 31 + z.id.charCodeAt(i)) >>> 0;
  const m = (h % 12) + 1;
  const d = ((h >>> 5) % DNI_MIES[m - 1]) + 1;
  return { d, m };
}

export const przestepny = (r: number) => (r % 4 === 0 && r % 100 !== 0) || r % 400 === 0;

/** Czy w dniu `data` wypadają urodziny (d.m)? 29 lutego w roku nieprzestępnym — 28 lutego (art. 112 KC: termin
 *  oznaczony w latach kończy się z upływem ostatniego dnia miesiąca, gdy takiego dnia brak; wiek — z początkiem tego dnia). */
export function urodzinyWDniu(u: { d: number; m: number }, data: Date): boolean {
  const m = data.getMonth() + 1, d = data.getDate();
  if (u.m === 2 && u.d === 29 && !przestepny(data.getFullYear())) return m === 2 && d === 28;
  return u.m === m && u.d === d;
}

/** Czy urodziny (d.m) w roku kalendarzowym daty już były (włącznie z dniem dzisiejszym)? */
export function poUrodzinach(u: { d: number; m: number }, data: Date): boolean {
  const m = data.getMonth() + 1, d = data.getDate();
  const ud = u.m === 2 && u.d === 29 && !przestepny(data.getFullYear()) ? 28 : u.d;
  return m > u.m || (m === u.m && d >= ud);
}

/** Wiek w dniu `data` osoby urodzonej d.m.rok. */
export function wiekWDniu(u: { d: number; m: number }, rok: number, data: Date): number {
  return data.getFullYear() - rok - (poUrodzinach(u, data) ? 0 : 1);
}

/** Rok urodzenia w trybie sezonowym (wiek liczony na 1 lipca sezonu). */
export function rokSezonowy(u: { d: number; m: number }, wiek: number, sezon: number): number {
  return sezon - wiek - (u.m > 7 || (u.m === 7 && u.d > 1) ? 1 : 0);
}
/** Rok urodzenia w trybie „wg urodzin” (wiek liczony na dzień `data`). */
export function rokWgDaty(u: { d: number; m: number }, wiek: number, data: Date): number {
  return data.getFullYear() - wiek - (poUrodzinach(u, data) ? 0 : 1);
}

// ——— zegar trybu „wg urodzin” dla aktywnej gry ———
let zegar: { data: Date; sezon: number } | null = null;
/** Ustawia (albo zeruje) zegar: data dnia gry i sezon. Null = tryb sezonowy (stara gra przed migracją, nowy świat). */
export function ustawZegarUrodzin(z: { data: Date; sezon: number } | null): void { zegar = z ? { data: new Date(z.data), sezon: z.sezon } : null; }
export const zegarUrodzin = () => zegar;
przyNowejGrze(() => { zegar = null; }); // łatka 1.14: zegar poprzedniej gry nie przechodzi do nowej (wczytanie ustawia go z zapisu)

const dd = (n: number) => String(n).padStart(2, "0");
/** „DD.MM.RRRR” zgodne z wiekiem w aktywnym trybie (prawdziwa data ma pierwszeństwo). */
export function dataUrodzeniaZ(z: { id: string; wiek: number; dataUr?: string }, sezon: number, trybSezonowy = false): string {
  if (z.dataUr) return z.dataUr;
  const u = dzienUrodzin(z);
  const r = !trybSezonowy && zegar ? rokWgDaty(u, z.wiek, zegar.data) : rokSezonowy(u, z.wiek, sezon);
  return `${dd(u.d)}.${dd(u.m)}.${r}`;
}
