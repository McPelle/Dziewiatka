// PRZYCISK ZWÓD bez nowych przycisków: o rodzaju triku decyduje gałka, o trudności — przytrzymanie, a o widowiskowym triku w wybraną stronę — przesunięcie palca po przycisku.
// Gałka w bok: wymija w tę stronę. Do przodu: między nogami, obok rywala, nagłe przyspieszenie. Do tyłu: nawrót. Puszczona: gra w miejscu (podeszwa, fałszywy strzał). Przytrzymana w miejscu, gdy nikt nie naciska: podbicie i żonglerka.
import { znak } from "./model";
import type { Zaw } from "./stan";
import type { Polecenie } from "./wejscie";

export type RodzajZwodu = "bok" | "przod" | "tyl" | "miejsce";
export interface WolaZwodu { /** dokąd chce wyjść: 1 w lewo, −1 w prawo */ strona: 1 | -1; cofa: boolean; trudny: boolean; rodzaj: RodzajZwodu }
/** od jakiej części ładowania przycisku trik jest trudniejszy (ok. 0,32 s) */ export const TRUDNY = 0.36;
export function wolaZwodu(z: Zaw, p: Polecenie, we: { x: number; z: number }, los: () => number): WolaZwodu {
  const w = p.palec ?? we, h = z.c.h, n = Math.hypot(w.x, w.z), bok = w.x * -h[1] + w.z * h[0], przod = w.x * h[0] + w.z * h[1], trudny = !!p.palec || p.sila > TRUDNY;
  const rodzaj: RodzajZwodu = n < 0.25 ? "miejsce" : przod < -0.55 * n ? "tyl" : Math.abs(bok) > 0.45 * n ? "bok" : "przod";
  return { strona: (Math.abs(bok) > 0.2 * Math.max(0.2, n) ? znak(bok) : los() < 0.5 ? -1 : 1) as 1 | -1, cofa: rodzaj === "tyl", trudny, rodzaj };
}
