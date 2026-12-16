// KIEDY GRAMY PIŁKĄ ZIMOWĄ (łatka 1.11.3) — JEDNA decyzja dla całej gry: silnik meczu na żywo (realizmMeczu/pogodaLive),
// symulacja kolejki (sezon.ts — komunikat o warunkach), scena 3D (Mecz3D), podgląd piłki (MeczNaZywo) i oba tryby kariery
// (menedżer i zawodnik grają tym samym silnikiem — wejściem są wyłącznie warunki meczu z generatora pogody i boisk).
//
// Zasada (badanie 16.12.2026, opis w scripts/latka1113/README.md):
//  • Przepisy Gry 2026/27, Przepis 2 — piłki nie wolno zmienić bez zgody sędziego, piłki zapasowe są pod jego kontrolą;
//    kolor piłki nie jest w Przepisach określony → o piłce zimowej decyduje SĘDZIA (przy kontroli boiska przed meczem);
//  • PZPN — sędzia ostatecznie ocenia stan nawierzchni (zdatność boiska do gry), to on dopuszcza zaśnieżone boisko;
//  • producenci i praktyka rozgrywek (wersje „Pro Winter” 2026/27): piłka zimowa TYLKO na boisku pokrytym śniegiem —
//    sam padający śnieg przy zielonej (podgrzewanej / odśnieżonej) murawie nie wystarcza, gra się zwykłą piłką
//    (kolorowa piłka zlewałaby się z trawą).
//  • Temperatury jako kryterium nie znaleziono — mróz bez śniegu na płycie nie zmienia piłki.
// Czysty TypeScript, deterministyczny: te same warunki → ta sama decyzja.

/** Warunki meczu potrzebne do decyzji (podzbiór `Pogoda` z generatora pogody i boisk). */
export interface WarunkiPilkiZimowej {
  /** kod pogody (snieg, mroz, deszcz…) */ kod?: string;
  /** kod stanu boiska z generatora (zasniezona, zmrozona, dobra…) — brak: stary zapis / mecz świata bez generatora boisk */ kodBoiska?: string;
  /** false — mecz nie odbył się (decyzja sędziego / organu) */ odbywa?: boolean;
  /** mecz przeniesiony na zastępczą (odśnieżoną) sztuczną nawierzchnię */ naSztucznej?: boolean;
  /** widok sceny 3D (gdy nie ma danych boiska) */ widok3d?: string;
}

export type PowodPilkiZimowej =
  | "boisko-pod-sniegiem"     // płyta pokryta śniegiem → piłka zimowa
  | "sniezy-zielona-murawa"   // pada, ale płyta zielona (podgrzewana / odśnieżona / zastępcza) → zwykła piłka
  | "bez-sniegu"              // brak śniegu na płycie (także mróz) → zwykła piłka
  | "mecz-nie-odbyl-sie"      // mecz odwołany — nie ma o czym decydować
  | "bez-danych-boiska";      // stary zapis / mecz świata: śnieg w scenie traktujemy jak zaśnieżoną płytę

export interface DecyzjaPilkiZimowej {
  zimowa: boolean;
  powod: PowodPilkiZimowej;
  /** zdanie do relacji (bez nazwy piłki — dokleja ją relacja) */ opis: string;
}

const D = (zimowa: boolean, powod: PowodPilkiZimowej, opis: string): DecyzjaPilkiZimowej => ({ zimowa, powod, opis });

/** Decyzja sędziego o piłce zimowej dla warunków meczu (wspólna dla wszystkich trybów i ekranów). */
export function decyzjaPilkiZimowej(w: WarunkiPilkiZimowej): DecyzjaPilkiZimowej {
  if (w.odbywa === false) return D(false, "mecz-nie-odbyl-sie", "mecz nie odbył się w terminie");
  const pada = w.kod === "snieg";
  if (w.kodBoiska != null && w.kodBoiska !== "") {
    if (w.kodBoiska === "zasniezona" && !w.naSztucznej) return D(true, "boisko-pod-sniegiem", "sędzia przy kontroli boiska zarządził grę piłką zimową — płyta pokryta śniegiem");
    if (pada) return D(false, "sniezy-zielona-murawa", "pada śnieg, ale płyta zostaje zielona — sędzia zostawił zwykłą piłkę");
    return D(false, "bez-sniegu", "płyta bez śniegu — zwykła piłka meczowa");
  }
  // bez danych boiska (stary zapis, mecz świata reprezentacji): o bieli płyty świadczy śnieg w pogodzie / scenie
  if (pada || w.widok3d === "snieg") return D(true, "bez-danych-boiska", "śnieg na boisku — sędzia zarządził grę piłką zimową");
  return D(false, "bez-sniegu", "płyta bez śniegu — zwykła piłka meczowa");
}

/** Skrót: czy grać piłką zimową. */
export const czyPilkaZimowa = (w: WarunkiPilkiZimowej): boolean => decyzjaPilkiZimowej(w).zimowa;
