// Szatnia i trener (łatka 2.0.1) — typy wspólnego modułu. Działa tak samo w karierze menedżera i karierze zawodnika:
// różni się tylko to, KTO podejmuje decyzję (gracz-menedżer albo trener AI klubu), funkcje są te same.
import type { PozycjaSzczegolowa } from "../types";

export type RodzajSfg = "karne" | "wolne" | "rozne";

/** Ustalenie z trenerem, które trener (albo asystent AUTO) realizuje przy ustalaniu składu (`zastosujUstalenia`). */
export interface Ustalenie { typ: "sfg"; rodzaj: RodzajSfg; doDnia: number }

/** Wynik głosowania drużyny na kapitana. */
export interface WyboryKapitana { sezon: number; licznik: number; glosy: { id: string; glosy: number }[]; hierarchia: string[]; ktoZarzadzil: "trener" | "gracz"; /** scenka głosowania (generator rozmów) */ przemowa?: string[] }

/** Stan szatni w StanGry.szatnia (tworzony leniwie). Relacje — tylko PRZESUNIĘCIA względem relacji bazowej (deterministycznej). */
export interface StanSzatni {
  wersja: 1;
  /** przesunięcie relacji pary (klucz „a|b”, a < b), −60…60 */
  relacje: Record<string, number>;
  /** ostatnie wybory kapitana w klubie */
  wybory: Record<string, WyboryKapitana>;
  /** ustalenia zawodników z trenerem (id zawodnika → lista) */
  ustalenia: Record<string, Ustalenie[]>;
  /** gest wobec kolegi (licznik dni ostatniego) — raz w tygodniu */
  gesty: Record<string, number>;
  /** klub, w którym gracz-menedżer sam ustalił kapitanów (sezon) — trener AI/asystent wtedy nie zarządza głosowania */
  kapitanRecznie: Record<string, number>;
  /** historia rozmów z trenerem (id zawodnika → ostatnie wpisy, najnowszy pierwszy, max 8) */
  rozmowy: Record<string, WpisRozmowy[]>;
}

export interface WpisRozmowy { licznik: number; sezon: number; temat: string; decyzja: DecyzjaProsby; tekst: string }

export type StatusSkladu = "XI" | "lawka" | "pozaKadra" | "kontuzja" | "zawieszenie" | "niedostepny";

export interface MinutyZawodnika {
  mecze: number;       // występy w sezonie
  minuty: number;      // minuty w sezonie (wszystkie rozgrywki rejestru statystyk)
  meczeDruzyny: number; // mecze ligowe drużyny w sezonie
  udzial: number;      // % możliwych minut ligowych (0–100)
  rola: string;        // „podstawowy”, „rotacyjny”, „rezerwowy”, „margines kadry”
}

/** Decyzja o składzie dotycząca jednego zawodnika klubu prowadzonego w grze (s.mojKlub) — ten sam tekst w obu trybach. */
export interface DecyzjaSkladu {
  status: StatusSkladu;
  pozycja?: string;
  miejsce: number;            // miejsce w hierarchii grupy pozycji (1 = pierwszy wybór)
  rywali: number;
  powody: string[];
  rotacja: string | null;     // powód rotacji (zmęczenie, seria meczów) albo null
  minuty: MinutyZawodnika;
  obietnica: string | null;   // obietnica minut od trenera (w toku)
}

export interface NastrojZawodnika {
  morale: number;    // 0–100
  pewnosc: number;   // pewność siebie 0–100
  presja: number;    // odczuwana presja 0–100
  opisPewnosci: string;
  opisPresji: string;
  czynnikiPewnosci: string[];
  czynnikiPresji: string[];
}

export type TematProsby = "minuty" | "pozycja" | "rola" | "transfer" | "kontrakt"; // 2.0.2: prośba o transfer i o nowy kontrakt (rozmowa z trenerem i zarządem)
export type RolaProsby = "kapitan" | "karne" | "wolne" | "rozne" | "lider";
export type ProsbaZawodnika = { temat: "minuty" } | { temat: "pozycja"; poz: PozycjaSzczegolowa } | { temat: "rola"; rola: RolaProsby } | { temat: "transfer" } | { temat: "kontrakt" };
export type TonProsby = "spokojnie" | "stanowczo" | "ultimatum";
export type DecyzjaProsby = "zgoda" | "obietnica" | "odmowa";

export interface OcenaProsby {
  szansa: number;            // 0–1: szansa zgody trenera (AI)
  zalecenie: DecyzjaProsby;  // co zrobiłby trener AI / co radzi asystent
  argumenty: string[];       // za i przeciw (do UI obu trybów)
  blokada?: string;          // prośba nie ma sensu albo jest niemożliwa (np. już gra w XI)
}

export interface WynikProsby {
  decyzja: DecyzjaProsby;
  odpowiedz: string;         // słowa trenera
  skutki: string[];
  zmiany: { morale: number; relacja: number; pewnosc: number; presja: number };
  /** cała rozmowa (generatorRozmow/szatnia — unikalna w zapisie gry) */
  rozmowa?: import("../generatorRozmow/szatnia").LiniaRozmowy[];
}
