// Wspólne pomocnicze kariery zawodnika (bez zależności od reszty modułu — unika cykli importów).
import type { StanGry, Zawodnik } from "../types";
import { dataGry } from "../extranet";
import { dataOkresu } from "../okres";
import type { AktywnoscDnia, StanKarieryZawodnika } from "./typy";

/** Czy stan to kariera zawodnika. */
export const czyKarieraZawodnika = (s: StanGry | null | undefined): boolean => !!s?.karieraZawodnika;
/** Stan kariery zawodnika (rzuca, gdy to kariera menedżera). */
export function kzStan(s: StanGry): StanKarieryZawodnika {
  if (!s.karieraZawodnika) throw new Error("To nie jest kariera zawodnika.");
  return s.karieraZawodnika;
}
/** „Mój zawodnik” (obiekt w świecie gry). */
export function mojZawodnik(s: StanGry): Zawodnik {
  const kz = kzStan(s); const z = s.zawodnicy[kz.zawodnikId];
  if (!z) throw new Error("Brak zawodnika kariery w świecie gry.");
  return z;
}
/** Dzień gry (okres przygotowawczy albo tydzień kolejki). */
export function dzisData(s: StanGry): Date { return s.okres ? dataOkresu(s) : dataGry(s); }
export const fmtData = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
export const isoData = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function wpisDziennika(s: StanGry, ikona: string, tekst: string, data?: Date) {
  const kz = kzStan(s);
  kz.dziennik.unshift({ data: fmtData(data ?? dzisData(s)), sezon: s.sezon, ikona, tekst });
  if (kz.dziennik.length > 80) kz.dziennik.length = 80;
}

/** Domyślne zajęcia dodatkowe: trening 1:1 najsłabszej z kluczowych grup pozycji, intensywność normalna. */
export function domyslnaAktywnosc(z: Zawodnik): AktywnoscDnia {
  const grupa = z.poz === "BR" ? "br" : z.poz === "OBR" ? "obr" : z.poz === "POM" ? "pod" : "str";
  return { rodzaj: "trening1na1", fokus: { grupa }, intensywnosc: "normalna" };
}
