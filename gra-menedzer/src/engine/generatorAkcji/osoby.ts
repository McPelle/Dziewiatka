// Formy nazwisk zawodników do zdań generatora („J. Nowak”, „J. Nowaka”, „J. Nowakiem”).
// Ten sam skrót „inicjał. nazwisko”, którego używa silnik meczu na żywo — transmisja rozpoznaje po nim zawodnika.
import { dopOsoby, narzOsoby } from "../odmiana";
import type { Zawodnik } from "../types";

export interface Formy { M: string; D: string; N: string; /** biernik, gdy inny niż dopełniacz („obrońcę”); u zawodników = D */ B?: string }
/** Biernik („mija K. Nowaka”, „mija obrońcę rywali”). */
export const bier = (f: Formy) => f.B ?? f.D;
export const NIKT: Formy = { M: "zawodnik", D: "zawodnika", N: "zawodnikiem" };

export function formy(z: Zawodnik | undefined): Formy {
  if (!z) return NIKT;
  const nz = (z.nazwisko || z.imie || "?").trim();
  const ini = z.nazwisko && z.imie ? `${z.imie[0]}. ` : "";
  if (!z.nazwisko) return { M: nz, D: nz, N: nz };
  const o = { imie: "", nazwisko: nz, kraj: z.kraj };
  return { M: ini + nz, D: ini + dopOsoby(o).trim(), N: ini + narzOsoby(o).trim() };
}
/** Formy samego nazwiska (np. trenera): „Nowak / Nowaka / Nowakiem”. */
export function formyNazwiska(nazwisko: string | undefined, kraj?: string): Formy {
  if (!nazwisko) return { M: "trener", D: "trenera", N: "trenerem" };
  const o = { imie: "", nazwisko, kraj };
  return { M: nazwisko, D: dopOsoby(o).trim(), N: narzOsoby(o).trim() };
}
