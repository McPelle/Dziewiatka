// Paczka P2 (punkt 46) — GLOBALNY rejestr sprzętu osobistego: korki zawodników, rękawice bramkarzy i buty sędziów są
// niepowtarzalne w CAŁEJ grze (jak twarze — engine/dna.ts), a nie tylko w obrębie drużyny. Każda osoba (id) zajmuje jedną
// sygnaturę pary (pełny opis: model, krój, kolory, wzór, detal — SprzetButow.sygnatura; rękawice — Rekawice.odcisk); gdy
// sygnatura jest zajęta przez kogoś innego, generator podbija `wariant` (inna kolorystyka/wzór/detal) aż do wolnej.
// Zmiana pary (nowy sezon, pakiet, transfer) zwalnia starą sygnaturę osoby. Deterministycznie: ta sama kolejność rejestracji
// → ten sam przydział (rejestr klubów wg id, świat — rejestrujSwiatSprzetu). Pamięć modułu czyszczona przy nowej grze
// i wczytaniu (przyNowejGrze). Czysty TS — wspólny dla kariery menedżera, kariery zawodnika i meczów kadr.
import { przyNowejGrze } from "../resetModulow";

export type RodzajSprzetu = "buty" | "rekawice" | "sedzia" | /** wygląd pary: znak, kolory, wzór */ "wyglad" | /** pary halowe */ "hala" | "wygladHala";
const ZAJETE: Record<RodzajSprzetu, Map<string, string>> = { buty: new Map(), rekawice: new Map(), sedzia: new Map(), wyglad: new Map(), hala: new Map(), wygladHala: new Map() }; // sygnatura → id
const OSOBY: Record<RodzajSprzetu, Map<string, string>> = { buty: new Map(), rekawice: new Map(), sedzia: new Map(), wyglad: new Map(), hala: new Map(), wygladHala: new Map() }; // id → sygnatura
/** Czyści cały rejestr (nowa gra / wczytanie — przez przyNowejGrze; tester parytetu — ten sam start w obu trybach). */
export function wyczyscRejestrGlobalny(): void { for (const r of Object.keys(ZAJETE) as RodzajSprzetu[]) { ZAJETE[r].clear(); OSOBY[r].clear(); } }
przyNowejGrze(wyczyscRejestrGlobalny);
/** Czyści wybrane działy (zmiana pakietu lub sezonu: nowy przydział par). */
export function wyczyscDzialy(...r: RodzajSprzetu[]): void { for (const x of r) { ZAJETE[x].clear(); OSOBY[x].clear(); } }

/** Czy sygnatura jest wolna dla osoby (nikt jej nie ma albo ma ją ta sama osoba). */
export function wolnaSygnatura(r: RodzajSprzetu, id: string, syg: string): boolean { const k = ZAJETE[r].get(syg); return !k || k === id; }
/** Zajmuje sygnaturę dla osoby (zwalnia jej poprzednią). Zwraca false, gdy zajęta przez kogoś innego (nic nie zmienia). */
export function zajmijSygnature(r: RodzajSprzetu, id: string, syg: string): boolean {
  if (!wolnaSygnatura(r, id, syg)) return false;
  const st = OSOBY[r].get(id); if (st && st !== syg && ZAJETE[r].get(st) === id) ZAJETE[r].delete(st);
  ZAJETE[r].set(syg, id); OSOBY[r].set(id, syg); return true;
}
/** Zwalnia sygnaturę osoby (np. koniec kariery). */
export function zwolnijOsobe(r: RodzajSprzetu, id: string): void { const st = OSOBY[r].get(id); if (st && ZAJETE[r].get(st) === id) ZAJETE[r].delete(st); OSOBY[r].delete(id); }

/** Pierwszy wariant (0, 1, 2…) dający sygnaturę wolną w całej grze i spełniającą `dodatkowo` (np. unikalność wizualna w drużynie). */
export function wolnyWariant<T>(r: RodzajSprzetu, id: string, start: number, gen: (w: number) => T, syg: (x: T) => string, dodatkowo: (x: T) => boolean = () => true, limit = 80): { w: number; x: T } {
  let w = start, x = gen(w), zapas: { w: number; x: T } | null = null;
  for (; w < start + limit; x = gen(++w)) {
    if (!wolnaSygnatura(r, id, syg(x))) continue;
    if (dodatkowo(x)) return { w, x };
    zapas ??= { w, x }; // globalnie wolna, ale wizualnie jak kolega z drużyny — tylko gdy nic lepszego
  }
  return zapas ?? { w: start, x: gen(start) };
}

/** Statystyka rejestru (tester): ile sygnatur zajętych i czy któraś osoba ma dwie (spójność map). */
export function statystykaRejestru(r: RodzajSprzetu): { osob: number; sygnatur: number; spojny: boolean } {
  let spojny = true; for (const [id, syg] of OSOBY[r]) if (ZAJETE[r].get(syg) !== id) spojny = false;
  return { osob: OSOBY[r].size, sygnatur: ZAJETE[r].size, spojny };
}
/** Kopia przydziału (tester): id → sygnatura. */
export const przydzial = (r: RodzajSprzetu): Map<string, string> => new Map(OSOBY[r]);
