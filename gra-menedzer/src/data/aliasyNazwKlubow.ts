// Aliasy nazw klubów: nazwa WYŚWIETLANA różna od klucza.
// W grze `klub.nazwa` jest jednocześnie kluczem w kilkunastu plikach danych (herbyNazwy, barwy, stadiony, archiwum,
// adresy, przynależność…) i w zapisach gry — dlatego klucz zostaje bez zmian, a tylko ekran (tabela, terminarz,
// karta meczu, widok klubu) pokazuje nazwę z tego słownika. Silnik i zapisy nadal posługują się kluczem.
// Każdy wpis ma źródło pisowni (organ prowadzący rozgrywki). Nie używamy tu NAZWY_KLUBOW_OFICJALNE
// (nazwyKlubowOficjalne.ts) — tamten plik jest generowany skryptem z pl.wikipedia i nie wolno go edytować ręcznie.

export interface ZrodloAliasu { organ: string; opis: string }
export interface AliasNazwyKlubu { wyswietlana: string; zrodlo: ZrodloAliasu }

export const ALIASY_NAZW_KLUBOW: Record<string, AliasNazwyKlubu> = {
  // Klucz w grze „Tłuchovia” (pisownia z tabel regiowyniki/OSM); KPZPN w obsadzie IV ligi pisze „Tłuchowia”.
  "Tłuchovia Tłuchowo": {
    wyswietlana: "Tłuchowia Tłuchowo",
    zrodlo: { organ: "Kujawsko-Pomorski Związek Piłki Nożnej (KPZPN)", opis: "obsady IV ligi 2026/27" },
  },
};

// Dopiski drużyn tego samego klubu (rezerwy, juniorzy) — alias obejmuje też „<klucz> II”, „<klucz> U-19” itd.
const DOPISEK = /^(\s+(?:II|III|U-\d+))+$/;

/** Nazwa klubu do wyświetlenia na ekranie. Klucz bez aliasu (i undefined/null) wraca bez zmian. */
export function nazwaWyswietlana(nazwaKlucz: string): string;
export function nazwaWyswietlana(nazwaKlucz: string | undefined | null): string | undefined;
export function nazwaWyswietlana(nazwaKlucz: string | undefined | null): string | undefined {
  if (nazwaKlucz == null) return undefined;
  const a = ALIASY_NAZW_KLUBOW[nazwaKlucz];
  if (a) return a.wyswietlana;
  for (const klucz in ALIASY_NAZW_KLUBOW) {
    if (nazwaKlucz.startsWith(klucz) && DOPISEK.test(nazwaKlucz.slice(klucz.length))) return ALIASY_NAZW_KLUBOW[klucz].wyswietlana + nazwaKlucz.slice(klucz.length);
  }
  return nazwaKlucz;
}
