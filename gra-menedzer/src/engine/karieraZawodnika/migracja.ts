// Migracja zapisu kariery zawodnika (wołana przy wczytaniu w ui/zapis.ts). Kariera menedżera (brak pola) — bez zmian.
import type { StanGry } from "../types";
import { domyslnaAktywnosc, migrujDziennikZawodnika } from "./wspolne";
import { pilnujZawodnika, zapamietajZawodnika } from "./straznik";

export function migrujKarieraZawodnika(s: StanGry): void {
  const kz = s.karieraZawodnika; if (!kz) return;
  kz.biezace ??= []; kz.historia ??= []; kz.mecze ??= [];
  migrujDziennikZawodnika(s);
  const z = s.zawodnicy[kz.zawodnikId] ?? kz.kopia;
  if (!kz.aktywnosc && z) kz.aktywnosc = domyslnaAktywnosc(z);
  pilnujZawodnika(s);
  zapamietajZawodnika(s);
  s.taktyka.auto = true;
}
