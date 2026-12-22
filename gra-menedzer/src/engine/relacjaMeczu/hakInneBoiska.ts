// Hak P51 („wyniki z innych boisk”) — moduł BEZ importów silnika: sezon.ts woła go bez cyklu importów, implementację
// rejestruje relacjaMeczu/inneBoiska.ts (ładowany przez statystykiMeczu/zapis.ts).
import type { Nastawienie, StanGry, Wynik } from "../types";

export type DruzynaKolejki = (s: StanGry, id: string, rywal: string) => { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie };
interface Impl { przygotuj: (s: StanGry, druz: DruzynaKolejki) => void; wynik: (s: StanGry, dom: string, gosc: string) => Wynik | null }
let IMPL: Impl | null = null;
export function ustawHakInnychBoisk(i: Impl) { IMPL = i; }
/** Przed kolejką (oba tory: mecz oglądany i symulowany): mecze innych boisk tej kolejki liczone raz, deterministycznie. */
export function przygotujInneBoiska(s: StanGry, druz: DruzynaKolejki) { IMPL?.przygotuj(s, druz); }
/** Wynik meczu innego boiska policzonego przed kolejką (null — mecz liczony zwykłym trybem kolejki). */
export function wynikInnegoBoiska(s: StanGry, dom: string, gosc: string): Wynik | null { return IMPL ? IMPL.wynik(s, dom, gosc) : null; }
