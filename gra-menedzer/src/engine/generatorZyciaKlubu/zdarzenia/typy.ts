// Zdarzenia klubowe — typy katalogu. Jedno zdarzenie = jedna sytuacja z życia klubu (zebranie, sesja rady, ślub zawodnika,
// mural, zbiórka na stroje, wigilia…), z filtrami szczebla i ustroju, oknem w kalendarzu, cooldownem, opcjonalną decyzją
// gracza i kolejnym krokiem łańcucha. Teksty składane z kontekstu (ludzie z DNA, kadra, gmina, firmy i media generowane).
import type { Los } from "../../generatorSwiata/los";
import type { Zawodnik } from "../../types";
import type { Efekty, X } from "../decyzje";
import type { FormaKlubu, Ustroj } from "../ustroj";
import type { SzczebelZycia } from "../typy";

export type KatZd =
  | "wladze" | "urzedy" | "gmina" | "kibice" | "stadion" | "spolecznosc" | "swieta" | "sponsorzy" | "media"
  | "szatnia" | "rodzina" | "nizsze" | "oboz" | "historia";

export const NAZWA_KAT: Record<KatZd, string> = {
  wladze: "władze klubu", urzedy: "urzędy i formalności", gmina: "samorząd", kibice: "kibice", stadion: "stadion i bezpieczeństwo",
  spolecznosc: "społeczność", swieta: "święta i zwyczaje", sponsorzy: "sponsorzy", media: "media", szatnia: "szatnia",
  rodzina: "życie prywatne", nizsze: "codzienność amatorów", oboz: "obozy i przerwy", historia: "historia klubu",
};

export type Dane = Record<string, string | number>;

/** Kontekst zdarzenia: stan studia + ustrój klubu + kadra + dane łańcucha. */
export interface XZ extends X {
  u: Ustroj;
  kadra: Zawodnik[];
  dzien: number;              // licznikDni
  dane: Dane;                 // dane niesione przez łańcuch (np. id zawodnika, nazwisko legendy)
  kod?: string;               // kod odpalanego zdarzenia (pamięć: ten sam zawodnik nie dostaje tej samej sprawy przez rok)
}

export interface Wynik { t: string; dane?: Dane; osoby?: string[] }
export type Tekst = (x: XZ, los: Los) => string | Wynik | null;

export interface OpcjaZd {
  id: string; et: string; opis?: string;
  /** skutki (wariant domyślny: tylko wewnętrzne — relacje, sympatia, atmosfera, mierniki) */
  ef?: Efekty | ((x: XZ, los: Los) => Efekty);
  wynik: string | ((x: XZ, los: Los) => string);
  /** kolejny krok łańcucha po tej odpowiedzi */
  dalej?: Dalej;
}
export interface DecZd { tytul: string; opcje: OpcjaZd[]; dom: string; termin?: number }
export interface Dalej { kod: string; za: [number, number]; szansa?: number }

export interface DefZd {
  kod: string;
  /** krótka nazwa do kalendarza (zdarzenia ze stałą datą) */
  nazwa?: string;
  kat: KatZd;
  ikona: string;               // ikona Studia graficznego (ui/Ikona.tsx)
  /** szczeble, na których zdarzenie ma sens (brak = wszystkie) */
  sz?: SzczebelZycia[];
  /** formy prawne klubu (brak = wszystkie) */
  forma?: FormaKlubu[];
  /** miesiące 1–12, w których może wystąpić */
  mies?: number[];
  /** stałe daty w roku (święta, terminy ustawowe) — zdarzenie odpala się w tym dniu (z oknem 3 dni przy przewijaniu) */
  daty?: (rok: number) => Date[];
  kiedy?: (x: XZ) => boolean;
  waga?: number | ((x: XZ) => number);
  /** odstęp w dniach przed ponownym wystąpieniem (domyślnie 150) */
  cd?: number;
  /** krok łańcucha — nie losowany samodzielnie */
  krok?: boolean;
  /** waga w kronice / skrzynce: 3 = trafia do wiadomości (w limicie tygodniowym) */
  wazne?: 1 | 2 | 3;
  tekst: Tekst;
  /** skutki bez decyzji — tylko wewnętrzne mierniki studia (brak dryfu symulacji) */
  ef?: Efekty;
  dec?: (x: XZ, d: Dane) => DecZd | null;
  dalej?: Dalej | ((x: XZ, los: Los, d: Dane) => Dalej | null);
}
