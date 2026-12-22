// P43 — ziarno losowania meczu. Silnik meczu na żywo losuje przez globalne Math.random (engine/losuj.ts). Na czas
// startu meczu i każdej minuty podmieniamy Math.random na generator z ziarna zapisanego w meczu (m.losM), a potem
// przywracamy poprzedni. Skutki:
//  • ten sam stan gry → ten sam mecz (wczytanie zapisu przed meczem nie zmienia wyniku — koniec „przegrywania do skutku”);
//  • przerwany mecz po wczytaniu gra dalej tym samym strumieniem (m.losM jest w zapisie meczu);
//  • globalny strumień losowania gry nie przesuwa się podczas meczu — mecz nie zmienia losów reszty świata;
//  • ziarno to: para klubów, sezon, kolejka, dzień kariery i ziarno kariery (s.ziarnoMeczow, losowane raz) —
//    każda kariera (menedżer, zawodnik, ZG, ZS) liczy mecze tym samym kodem.
// Decyzje gracza zmieniają przebieg (inny ruch = inna gałąź losowania) — tak ma być.
import type { StanGry } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { ziarnoMeczu } from "../generatorAkcji/los";

declare module "../meczNaZywo" {
  interface MeczLive {
    /** P43: stan generatora losowania meczu (mulberry32) — zapisywany razem z meczem */
    losM?: number;
    /** 2.1.21: stan osobnego strumienia losowania tekstów relacji (komentarz nie zużywa losowania gry) */
    losT?: number;
    /** 2.1.22 (P50): ziarno, od którego mecz wystartował (powtórka) */
    losM0?: number;
  }
}

/** FNV-1a 32 bit. */
export function hash32(t: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

type ZZiarnem = StanGry & { ziarnoMeczow?: number };
/** Ziarno kariery dla meczów (losowane raz, potem stałe w zapisie). */
export function ziarnoKarieryMeczow(s: StanGry): number {
  const x = s as ZZiarnem;
  if (typeof x.ziarnoMeczow !== "number") x.ziarnoMeczow = Math.floor(Math.random() * 0x100000000) >>> 0;
  return x.ziarnoMeczow;
}

/** Ziarno konkretnego meczu: para, sezon, kolejka, dzień kariery, puchar, ziarno kariery. */
export function ziarnoLosuMeczu(s: StanGry, domId: string, goscId: string, puchar = false): number {
  const dzien = (s as StanGry & { licznikDni?: number }).licznikDni ?? 0;
  return hash32(`${ziarnoMeczu(s.sezon, s.kolejka, domId, goscId, puchar ? 1 : 0)}|${dzien}|${ziarnoKarieryMeczow(s)}`);
}

/** mulberry32 na stanie `st.v` (stan przesuwa się przy każdym losowaniu). */
function generator(st: { v: number }): () => number {
  return () => {
    st.v = (st.v + 0x6d2b79f5) >>> 0;
    let t = st.v;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let AKTYWNY = false;
let MECZ: MeczLive | null = null;
/** Wykonuje f z Math.random podmienionym na generator ze stanu `st` (stan przesuwa się). Zagnieżdżenie — bez podmiany. */
export function zLosem<T>(st: { v: number }, f: () => T): T {
  if (AKTYWNY) return f();
  const stary = Math.random;
  st.v >>>= 0;
  Math.random = generator(st);
  AKTYWNY = true;
  try { return f(); } finally { AKTYWNY = false; Math.random = stary; }
}

/** Minuta / krok meczu z jego własnym losowaniem (stary zapis bez m.losM — dotychczasowe Math.random). */
export function zLosemMeczu<T>(m: MeczLive, f: () => T): T {
  if (typeof m.losM !== "number") return f();
  const st = { v: m.losM };
  const poprz = MECZ; MECZ = m;
  try { return zLosem(st, f); } finally { m.losM = st.v; MECZ = poprz; }
}

/** Ziarno strumienia tekstów meczu (z ziarna meczu). */
export const ziarnoTekstow = (ziarno: number) => hash32(`teksty|${ziarno >>> 0}`);

/** 2.1.21: losowanie TYLKO dla tekstu relacji (komentarz, opis) — osobny strumień m.losT, więc to, czy i jaki komentarz
 *  powstał (mecz oglądany / tło, długość nazwisk), nie przesuwa losowania gry. Poza meczem z ziarnem — zwykłe Math.random. */
export function zTekstem<T>(f: () => T): T {
  const m = MECZ;
  if (!AKTYWNY || !m || typeof m.losT !== "number") return f();
  const graj = Math.random; const st = { v: m.losT };
  Math.random = generator(st);
  try { return f(); } finally { Math.random = graj; m.losT = st.v; }
}
