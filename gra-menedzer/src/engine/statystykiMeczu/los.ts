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

let AKTYWNY = false;
/** Wykonuje f z Math.random podmienionym na generator ze stanu `st` (stan przesuwa się). Zagnieżdżenie — bez podmiany. */
export function zLosem<T>(st: { v: number }, f: () => T): T {
  if (AKTYWNY) return f();
  const stary = Math.random;
  let a = st.v >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  AKTYWNY = true;
  try { return f(); } finally { AKTYWNY = false; Math.random = stary; st.v = a; }
}

/** Minuta / krok meczu z jego własnym losowaniem (stary zapis bez m.losM — dotychczasowe Math.random). */
export function zLosemMeczu<T>(m: MeczLive, f: () => T): T {
  if (typeof m.losM !== "number") return f();
  const st = { v: m.losM };
  try { return zLosem(st, f); } finally { m.losM = st.v; }
}
