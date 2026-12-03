// Typy generatora mediów społecznościowych (wymyślona platforma „Kibicownik”).
import type { Osobowosc } from "../generatorRozmow/typy";

/** Archetyp autora wpisów — decyduje o tematach, tonie i stylu pisania. */
export type Archetyp =
  | "optymista" | "malkontent" | "statystyk" | "weteran" | "memiarz" | "taktyk" | "lokalny" | "rodzina"
  | "rywal" | "groundhopper" | "bufet" | "mlody" | "insider" | "admin";

/** Ton wypowiedzi (sterowany zdarzeniem, archetypem i temperamentem). */
export type Ton = "zachwyt" | "plus" | "neutralny" | "ironia" | "zawod" | "zlosc" | "humor" | "troska";

export interface StylPisania {
  bezOgonkow: boolean;   // pisze bez polskich znaków (szybko, z telefonu)
  caps: boolean;         // starszy pan WIELKIMI LITERAMI
  emoji: number;         // 0..1 skłonność do emoji
  wykrzykniki: number;   // 0..1 skłonność do „!!!”
  male: boolean;         // pisze małymi literami, bez kropek
}

export interface Autor {
  klucz: string;
  nick: string;          // to, co widać nad wpisem
  podpis: string;        // krótki opis („kibic od 1987, sektor B”)
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  wiek: number;
  dna: number;           // engine/dna.ts — unikalne dla osoby (awatar, twarz)
  archetyp: Archetyp;
  os: Osobowosc;
  styl: StylPisania;
  awatar: string;        // emoji awatara
  oficjalny?: boolean;   // profil klubu / zawodnika
  weryfikowany?: boolean;
  klubId?: string;       // komu kibicuje
}

export interface Komentarz { autor: Autor; tekst: string; polubienia: number; ton: Ton; odpowiedzi?: Komentarz[] }

export interface Mem { scena: string; gora: string; dol: string }
export interface Ankieta { pytanie: string; opcje: { tekst: string; proc: number }[]; glosy: number }
export interface NotaKibicow { id: string; nazwisko: string; nota: number; komentarz: string }

export type TypPostu =
  | "wynik" | "oceny" | "zapowiedz" | "przyjscie" | "odejscie" | "przeciek" | "prasa" | "sklad" | "tabela"
  | "kontuzja" | "kronika" | "mem" | "lokalne" | "rywal" | "zawodnik" | "klub";

export interface Post {
  id: string;
  typ: TypPostu;
  autor: Autor;
  miejsce: string;       // „Kibicownik” albo nazwa lokalnej grupy
  tekst: string;
  mem?: Mem;
  ankieta?: Ankieta;
  noty?: NotaKibicow[];
  udostepniono?: string; // nagłówek udostępnionego artykułu / wpisu kroniki
  hashtagi: string[];
  polubienia: number;
  udostepnienia: number;
  komentarze: Komentarz[];
  sezon: number;
  kolejka: number;
  kiedy: string;         // „sob. 17:52”
  porzadek: number;      // sortowanie (większe = nowsze)
  ton: Ton;
  /** wpływ na nastroje (−1..1) i zawodników, o których mowa (id → ±) */
  wplyw: { nastroj: number; zawodnicy: Record<string, number> };
}

export interface ProfilKlubu { nazwa: string; handle: string; bio: string; obserwujacy: number; nastroj: number; opisNastroju: string; hashtag: string; grupaLokalna?: string }
export interface ProfilZawodnikaSpol { id: string; nazwa: string; handle: string; bio: string; obserwujacy: number; ostatni?: string; weryfikowany: boolean }

/** Stan w zapisie gry (zwięzły — same liczby; teksty powstają deterministycznie z ziarna). */
export interface StanSpolecznosci {
  v: 1;
  /** sezon*100+kolejka ostatnio rozliczonego wpływu */ ost?: number;
  /** nastroje w sieci 0–100 (50 = neutralnie) */ nastroj: number;
  /** historia nastrojów (ostatnie kolejki) */ hist: number[];
}
