// Typy generatora sztabu i personelu klubu (src/engine/generatorSztabu). Liść — importuje tylko typy.
import type { RolaSztabu } from "../types";

/** Każda funkcja w sztabie i personelu klubu. Pierwsze sześć odpowiada etatom `Klub.sztab` (RolaSztabu) — reszta to
 *  rozszerzenie: drugi asystent, sztab medyczny, organizacja drużyny, skauting, dział sportowy, obiekt i bezpieczeństwo. */
export type RolaPersonelu =
  // trenerzy
  | "asystent" | "asystent2" | "bramkarzy" | "kondycja" | "analityk" | "psycholog"
  // medyczni i odnowa
  | "lekarz" | "fizjo" | "fizjo2" | "masazysta" | "dietetyk"
  // organizacja drużyny
  | "kierownik" | "kitman"
  // skauting
  | "szefSkautingu" | "skaut"
  // klub i obiekt
  | "dyrektorSportowy" | "koordynatorAkademii" | "greenkeeper" | "slo" | "bezpieczenstwo" | "rzecznik" | "dao";

export type GrupaPersonelu = "trenerzy" | "medyczni" | "organizacja" | "skauting" | "klub";

/** Forma zatrudnienia — realia polskiej piłki: od etatu w Ekstraklasie po „społecznie” w klasie B. */
export type FormaUmowy = "etat" | "kontrakt" | "b2b" | "zlecenie" | "zaMecz" | "spolecznie" | "dyzur";

/** Licencje i kwalifikacje (drabina per rola — `kw` to szczebel 0..n). */
export interface Kwalifikacja { kw: number; nazwa: string }

export interface KursPersonelu {
  cel: number;          // docelowy szczebel kwalifikacji (kw)
  nazwa: string;        // „Kurs UEFA A”
  dniZostalo: number;   // dni do egzaminu
  koszt: number;
  zjazdyDni: number;    // co ile dni zjazd (nieobecność w klubie)
  zaplacono: boolean;
}

/** Smaczek osoby — kod (do logiki) + opis (do karty). */
export interface Smaczek { kod: string; opis: string }

export interface ByliZawodnik { klub: string; pozycja: "BR" | "OBR" | "POM" | "NAP"; od: number; do: number; mecze: number; legenda?: boolean }

/** Członek sztabu / personelu klubu gracza (stan zapisany w `s.personel.osoby`). Każdy ma DNA, osobowość i atrybuty. */
export interface CzlonekSztabu {
  id: string;
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  wiek: number;
  dna: number;
  kraj?: string;
  polski?: number;
  rola: RolaPersonelu;
  /** dodatkowe funkcje pełnione przez tę samą osobę (niższe ligi: trener-kierownik, kierownik-kitman, fizjo-masażysta) */
  funkcje?: RolaPersonelu[];
  /** etat w `Klub.sztab` (lustro), jeśli osoba zajmuje jedną z sześciu głównych ról */
  rdzen?: RolaSztabu;
  /** atrybuty 1–20 (klucze z katalogu roli) */
  atr: Record<string, number>;
  kw: number;                // szczebel kwalifikacji/licencji w drabinie roli
  licencjaOd?: number;       // sezon wydania/przedłużenia licencji (trenerzy — ważna 3 lata)
  doszkalanie?: number;      // godziny doszkalania w bieżącym cyklu licencji
  kurs?: KursPersonelu;
  pensja: number;            // zł / kolejkę (tydzień)
  forma: FormaUmowy;
  umowaDo?: number;          // ostatni sezon umowy (brak = bezterminowa / społecznie / zlecenie)
  odprawaMies?: number;      // odprawa w miesięcznych pensjach przy zwolnieniu (z negocjacji)
  zadowolenie: number;       // 0–100
  relacjaTrener: number;     // 0–100 (zaufanie trenera gracza)
  od: number;                // sezon przyjścia do klubu
  urodziny: string;          // „DD.MM”
  zadanie?: string;          // kod przydzielonego zadania (katalog roli)
  smaczki: Smaczek[];
  byly?: ByliZawodnik;       // były zawodnik (trener bramkarzy — były bramkarz klubu)
  zTrenerem?: boolean;       // „przyszedł z trenerem” (zaufany człowiek)
  kuszony?: { klub: string; liga: string; pensja: number; do: number }; // oferta z innego klubu (do = licznik dni)
  zrodlo: "sztab" | "zycie" | "rozmowy" | "rynek" | "trener" | "akademia" | "murawa";
  /** w niższych ligach: dostępny tylko na mecze / dyżur */
  tylkoMecze?: boolean;
}

/** Kandydat z rynku (wolny). Oczekiwania płacowe i minimalna długość umowy z osobowości. */
export interface KandydatSztabu extends CzlonekSztabu {
  oczekiwania: number;       // zł / kolejkę
  minLata: number;
  skad: string;              // „ostatnio: asystent w …”, „bez pracy od …”
}

export interface DecyzjaSztabu {
  id: string;
  kod: "sporPowrot" | "kuszenie" | "konflikt" | "zTrenerem" | "figurant" | "podwyzka";
  tytul: string;
  tekst: string;
  opcje: { kod: string; tekst: string; skutek: string }[];
  domyslna: string;
  doDnia: number;            // licznik dni — po nim decyzja domyślna
  dane: Record<string, string | number>;
}

export interface TypZakladu { osobaId: string; dom: number; wyjazd: number; trafien: number }

export interface StanPersonelu {
  v: 1;
  klubId: string;
  osoby: CzlonekSztabu[];
  rynek?: { klucz: string; lista: KandydatSztabu[] };
  decyzje: DecyzjaSztabu[];
  dziennik: { dzien: number; tekst: string }[];
  /** typowanie wyników w sztabie (zakłady wewnętrzne „o pączki”) */
  typer: Record<string, { pkt: number; trafione: number }>;
  typyKolejki?: { kolejka: number; sezon: number; typy: TypZakladu[] };
  /** pamięć zdarzeń (żeby smaczki nie powtarzały się co tydzień) */
  pamiec: Record<string, number>;
  /** cache dla innych modułów (czytane bez importu): premie do poziomu głównych ról, koszt, braki licencyjne */
  bonus: Partial<Record<RolaSztabu, number>>;
  kosztKolejki: number;
  brakiLicencji: string[];
  /** asystent zgłoszony jako trener w protokole, gdy trener gracza nie ma wymaganej licencji */
  figurant?: string;
  kontrolaSezon?: number;
  odprawaOstatnia?: { sezon: number; kolejka: number; tekst: string[] };
}
