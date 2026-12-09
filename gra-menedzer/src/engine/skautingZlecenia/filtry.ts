// Zlecenia wyszukiwania (#1157 B): dodatkowe kryteria do istniejącego FiltrSkauta (skauting.ts) — status rynkowy
// (wolny, do wypożyczenia, do kwoty X, z klauzulą odstępnego), konkretny kraj, minimalne dopasowanie do naszej taktyki.
// Moduł bez importu skauting.ts (skauting.ts woła stąd `pasujeZlecenie`), żeby nie było cyklu.
import { wycenaTransferowa } from "../rynekTransferowy/wycena";
import { silaKlubu } from "../swiat";
import type { FiltrSkauta, StanGry, Zawodnik } from "../types";

/** Czy klub-właściciel puściłby zawodnika na wypożyczenie (młody albo poza podstawą, szeroka kadra). */
export function dostepnyNaWypozyczenie(s: StanGry, z: Zawodnik): boolean {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!k || k.id === s.mojKlub || k.zawodnicy.length <= 16 || z.macierzysty) return false;
  return z.wiek <= 23 || z.umiej < silaKlubu(s, k.id) - 3;
}

/** Dopasowanie do taktyki liczone przez rejestrowaną funkcję (skautingZlecenia/obserwacja — role AUTO). */
let _dop: ((s: StanGry, z: Zawodnik) => number) | null = null;
export function zarejestrujDopasowanie(f: (s: StanGry, z: Zawodnik) => number): void { _dop = f; }
export const dopasowanieProc = (s: StanGry, z: Zawodnik): number => (_dop ? _dop(s, z) : 50);

/** Dodatkowe kryteria zlecenia wyszukiwania (true = pasuje). */
export function pasujeZlecenie(s: StanGry, z: Zawodnik, f: FiltrSkauta): boolean {
  if (f.kraj && (z.kraj ?? "Polska") !== f.kraj) return false;
  switch (f.status ?? "dowolny") {
    case "wolny": if (z.klubId) return false; break;
    case "wypozyczenie": if (!dostepnyNaWypozyczenie(s, z)) return false; break;
    case "doKwoty": if (z.klubId && f.maxCena > 0 && wycenaTransferowa(s, z) > f.maxCena) return false; break;
    case "klauzula": if (!z.klauzula || (f.maxCena > 0 && z.klauzula > f.maxCena)) return false; break;
  }
  if ((f.minDopasowanie ?? 0) > 0 && dopasowanieProc(s, z) < f.minDopasowanie!) return false;
  return true;
}

/** Hak dodatku raportu dla misji wyszukiwania (rejestruje skautingZlecenia/obserwacja). */
let _dod: ((s: StanGry, z: Zawodnik, r: import("../types").RaportSkauta, lvl: number, mecze: number) => void) | null = null;
export function zarejestrujDodatekWyszukiwania(f: NonNullable<typeof _dod>): void { _dod = f; }
export function dopiszDodatek(s: StanGry, z: Zawodnik, r: import("../types").RaportSkauta, lvl: number, mecze: number): void { try { _dod?.(s, z, r, lvl, mecze); } catch { /* dodatek opcjonalny */ } }
