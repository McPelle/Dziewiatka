// Migracja zapisu kariery zawodnika (wołana przy wczytaniu w ui/zapis.ts). Kariera menedżera (brak pola) — bez zmian.
import type { StanGry } from "../types";
import { domyslnaAktywnosc, migrujDziennikZawodnika } from "./wspolne";
import { pilnujZawodnika, zapamietajZawodnika } from "./straznik";
import { podsumowanieKariery } from "../koniecKariery/podsumowanie";

export function migrujKarieraZawodnika(s: StanGry): void {
  const kz = s.karieraZawodnika; if (!kz) return;
  kz.biezace ??= []; kz.historia ??= []; kz.mecze ??= [];
  migrujDziennikZawodnika(s);
  const z = s.zawodnicy[kz.zawodnikId] ?? kz.kopia;
  if (!kz.aktywnosc && z) kz.aktywnosc = domyslnaAktywnosc(z);
  pilnujZawodnika(s);
  if (s.zawodnicy[kz.zawodnikId]) zapamietajZawodnika(s);
  // 2.0.5: stary zapis zakończonej kariery (2.0.0 — sam opis) dostaje podsumowanie i życie po karierze
  if (kz.koniec && !s.poKarierze && (s.zawodnicy[kz.zawodnikId] ?? kz.kopia)) {
    const z = s.zawodnicy[kz.zawodnikId] ?? kz.kopia!;
    s.poKarierze = { wersja: 1, zawodnik: JSON.parse(JSON.stringify(z)), podsumowanie: podsumowanieKariery(s, z, { powod: kz.koniec.powod, startSezon: kz.start.sezon, poziomy: kz.poziomy }), koniecSezon: kz.koniec.sezon, koniecDzien: s.licznikDni ?? 0, historiaSciezek: [], uprawnienia: [], os: [], ...(kz.poziomy ? { poziomy: kz.poziomy } : {}) };
  }
  s.taktyka.auto = true;
}
