// Parytet z PRAWDZIWĄ karierą zawodnika (2.0) „krok w krok”: z każdego stanu kariery zawodnika robimy widok menedżera tego samego
// świata (ten sam stan bez s.karieraZawodnika; skład ustala asystent — jak trener AI w karierze zawodnika) i oba tryby robią ten
// sam krok (dzień / przełom sezonu) z tym samym ziarnem. Gra toczy się dalej prawdziwą karierą zawodnika.
// Dlaczego nie dwa osobne przebiegi: drużyna gracza trenuje w obu trybach inaczej (plan menedżera / trener AI + trening 1:1),
// a w nowySezon umowy kolegów zawodnika przedłuża klub jak AI (2.0.0) — losowania świata się rozchodzą, choć każda wspólna
// funkcja (kibice, trybuny, ludzie świata) liczy z tego samego stanu to samo. Krok w krok sprawdza dokładnie to.
// Używają: scripts/parytet-trybow/tester.ts (sekcje 17–19), scripts/latka19/tester.ts, scripts/latka110/tester.ts.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { dalejDzien } from "../../src/engine/dzien";
import { nowySezon } from "../../src/engine/sezon";
import { dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { kopiujPamiecFormacji } from "../../src/engine/rownowaga/formacjaAI";
import type { StanGry } from "../../src/engine/types";

export type Krok = "dzien" | "przelom";
/** Widok menedżera tego samego świata: stan kariery zawodnika bez s.karieraZawodnika; skład ustala asystent (jak trener AI).
 *  Pamięć kolejki formacji AI pod rywala (WeakMap po obiekcie stanu — structuredClone jej nie kopiuje) przechodzi na kopię:
 *  formacja, którą trener rywala wybrał już w tej kolejce, jest częścią stanu świata (bez tego kopia liczyłaby ją od nowa
 *  ze stanu dnia meczu, a oryginał — z dnia pierwszej analizy). */
export function widokMenedzera(s: StanGry): StanGry {
  const m = structuredClone(s) as StanGry; delete m.karieraZawodnika; m.taktyka.auto = true; kopiujPamiecFormacji(s, m); return m;
}
/** Krok kariery zawodnika (prawdziwy: dalejDzienZawodnika → dalejDzien; przełom — przez jej przelomSezonu → nowySezon). */
export function krokZawodnika(s: StanGry, k: Krok) { if (k === "przelom") s.koniecSezonu = true; dalejDzienZawodnika(s); }
/** Ten sam krok w karierze menedżera (dalejDzien / nowySezon — jak interfejs). */
export function krokMenedzera(s: StanGry, k: Krok) { if (k === "przelom") nowySezon(s); else dalejDzien(s); }

export type WynikKrokow = { kroki: number; rozne: number; zmian: number; gdzie: string[]; innyLos: number; zgodneZmiany: number };
export type OpcjeKrokow = {
  /** Różnica stanów jest błędem tylko wtedy, gdy oba tryby zużyły w kroku tyle samo losowań (ten sam strumień Math.random).
   *  Kariera zawodnika ma w silniku swoje gałęzie dla klubu gracza (kadra i rynek jak klub AI, trening 1:1, umowy kolegów
   *  w nowySezon), które w niektóre dni zużywają losowania przed meczami tła — wtedy wyniki meczów świata (a z nimi np. zdarzenia
   *  na trybunach) różnią się losem, nie funkcją. Takie różnice są liczone osobno (`innyLos`); każdy krok jest porównywany. */
  losZgodny?: boolean;
  /** Porównanie stanów (domyślnie identyczność); dostaje też stan sprzed kroku i rodzaj kroku. */
  rowne?: (a: string, b: string, przed: string, k: Krok) => boolean;
  /** Przed krokiem, gdy widok menedżera już powstał (np. rejestrator wpisów skrzynki w obu stanach). */
  przedKrokiem?: (m: StanGry, z: StanGry, i: number) => void;
  /** Po kroku (np. zbieranie wpisów; stan sprzed kroku można zapamiętać w `plan`). */
  poKroku?: (m: StanGry, z: StanGry, i: number) => void;
};
const zLicznikiem = (f: () => void): number => { const r0 = Math.random; let n = 0; Math.random = () => { n++; return r0(); }; try { f(); } finally { Math.random = r0; } return n; };
/**
 * Krok w krok: `plan` — lista kroków albo funkcja (stan zawodnika, nr kroku) → krok | null (koniec). Po każdym kroku porównanie
 * `stan(·)` obu trybów.
 */
export function krokWKrok(z: StanGry, plan: Krok[] | ((z: StanGry, i: number) => Krok | null), ziarno: number, stan: (s: StanGry) => string, o: OpcjeKrokow = {}): WynikKrokow {
  const rowne = o.rowne ?? ((a: string, b: string) => a === b);
  let rozne = 0, zmian = 0, innyLos = 0, zgodneZmiany = 0, i = 0; const gdzie: string[] = [];
  for (;; i++) {
    const k = typeof plan === "function" ? plan(z, i) : plan[i]; if (!k) break;
    const m = widokMenedzera(z); const przed = stan(z);
    o.przedKrokiem?.(m, z, i);
    ustawZiarno(ziarno + i); const nm = zLicznikiem(() => krokMenedzera(m, k));
    ustawZiarno(ziarno + i); const nz = zLicznikiem(() => krokZawodnika(z, k));
    const a = stan(m), b = stan(z);
    const zmiana = b !== przed; if (zmiana) zmian++;
    if (rowne(a, b, przed, k)) { if (zmiana) zgodneZmiany++; }
    else if (o.losZgodny && nm !== nz) innyLos++;
    else { rozne++; if (gdzie.length < 3) gdzie.push(`${k} ${i} (sezon ${z.sezon}, kolejka ${z.kolejka})`); }
    o.poKroku?.(m, z, i);
  }
  return { kroki: i, rozne, zmian, gdzie, innyLos, zgodneZmiany };
}
