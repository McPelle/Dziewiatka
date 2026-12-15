// Szatnia (2.0.1) — stan i pomocnicze: leniwy StanGry.szatnia, deterministyczna losowość z ziarna (bez Math.random),
// licznik dnia i klucz pary zawodników.
import type { StanGry, Zawodnik } from "../types";
import { losZ, type Los } from "../generatorRozmow/los";
import type { StanSzatni } from "./typy";

export function stanSzatni(s: StanGry): StanSzatni {
  const st = (s.szatnia ??= { wersja: 1, relacje: {}, wybory: {}, ustalenia: {}, gesty: {}, kapitanRecznie: {}, rozmowy: {} });
  st.relacje ??= {}; st.wybory ??= {}; st.ustalenia ??= {}; st.gesty ??= {}; st.kapitanRecznie ??= {}; st.rozmowy ??= {};
  return st;
}
/** Odczyt bez tworzenia (selektory w renderze). */
export const szatniaOdczyt = (s: StanGry): StanSzatni | undefined => s.szatnia;

/** Licznik dnia gry (stały w ciągu dnia) — do ważności ustaleń i ziaren losowości. */
export const dzienGry = (s: StanGry): number => s.licznikDni ?? s.sezon * 400 + s.kolejka * 7 + (s.dzien ?? 0);
/** Klucz kolejki — ten sam co w engine/rozmowy.ts (z.ostatniaRozmowa, obietnice). */
export const kolejkaKlucz = (s: StanGry): number => s.sezon * 100 + s.kolejka;

/** Losowość deterministyczna: to samo ziarno (stan gry + temat) = ten sam wynik. */
export const los = (...cz: (string | number)[]): Los => losZ(cz.join(":"));

export const kluczPary = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const ogranicz = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");

/** Kadra klubu (zawodnicy istniejący w świecie). */
export const kadraKlubu = (s: StanGry, klubId: string): Zawodnik[] => (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
export const pelneNazwisko = (z: Zawodnik) => `${z.imie ? `${z.imie} ` : ""}${z.nazwisko}`.trim();
