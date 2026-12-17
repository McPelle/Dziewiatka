// Typy generatora sztabu i personelu klubu (src/engine/generatorSztabu). Liść — importuje tylko typy.
import type { RolaSztabu } from "../types";

/** Każda funkcja w sztabie i personelu klubu. Pierwsze sześć odpowiada etatom `Klub.sztab` (RolaSztabu) — reszta to
 *  rozszerzenie: drugi asystent, sztab medyczny, organizacja drużyny, skauting, dział sportowy, obiekt i bezpieczeństwo. */
export type RolaPersonelu =
  // trenerzy
  | "asystent" | "asystent2" | "bramkarzy" | "kondycja" | "analityk" | "psycholog"
  // trenerzy — rozbudowa #1153 (hierarchia i specjaliści)
  | "asystentBramkarzy" | "kondycja2" | "analitykDanych" | "trenerIndywidualny" | "trenerSfg" | "trenerRozwoju"
  // medyczni i odnowa
  | "lekarz" | "fizjo" | "fizjo2" | "masazysta" | "dietetyk"
  | "ortopeda" | "kucharz"
  // organizacja drużyny
  | "kierownik" | "kitman"
  | "teamManager" | "kierowca"
  // skauting
  | "szefSkautingu" | "skaut"
  | "analitykRynku"
  // klub i obiekt
  | "dyrektorSportowy" | "koordynatorAkademii" | "greenkeeper" | "slo" | "bezpieczenstwo" | "rzecznik" | "dao"
  | "bramkarzyAkademii" | "spiker" | "organizatorMeczu" | "ochronaDzieci";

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
  doszkalanie?: number;      // punkty szkoleń uzupełniających w bieżącym cyklu licencji (15 pkt — Konwencja Trenerska PZPN 2025, art. 42)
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
  /** staż / wyjazd szkoleniowy w toku (rozbudowa #1153) */
  staz?: StazPersonelu;
  /** liczba odbytych staży (karta osoby) */
  staze?: number;
  /** wolontariusz (klasy A–C: pomaga za darmo, bywa nieobecny) */
  wolontariusz?: boolean;
}

/** Kandydat z rynku (wolny). Oczekiwania płacowe i minimalna długość umowy z osobowości. */
export interface KandydatSztabu extends CzlonekSztabu {
  oczekiwania: number;       // zł / kolejkę
  minLata: number;
  skad: string;              // „ostatnio: asystent w …”, „bez pracy od …”
}

/** Staż w klubie zagranicznym / w Szkole Trenerów (rozbudowa #1153): nieobecność, potem premia do atrybutów. */
export interface StazPersonelu { gdzie: string; dniZostalo: number; atr: string; koszt: number }

/** Mierzalny wpływ całego personelu (rozbudowa #1153, wplyw.ts) — cache dla UI i innych modułów (czytane bez importu). */
export interface EfektyPersonelu {
  /** rozwój zawodników z treningu (+ ułamek, np. 0,08 = +8%) */ trening: number;
  /** ryzyko urazów (− ułamek) */ urazy: number;
  /** dodatkowa regeneracja kondycji (pkt / tydzień) */ regeneracja: number;
  /** przygotowanie pod rywala (+ ułamek skuteczności) */ analiza: number;
  /** stałe fragmenty gry (+ ułamek, mnożnik przygotowania SFG) */ sfg: number;
  /** raporty skautów na tydzień i liczba regionów w zasięgu */ raporty: number; regiony: number;
  /** rozwój juniorów akademii (+ ułamek) */ mlodziez: number;
  /** tygodniowa zmiana morale szatni (pkt) */ morale: number;
  /** chemia sztab–trener 0–100 */ chemia: number;
  /** płace personelu (zł/tydz.) i pułap zarządu */ place: number; pulap: number;
  /** osoby w sztabie sportowym (bez klubu i obiektu) i widełki szczebla */ sportowy: number; widelki: [number, number];
}

export interface DecyzjaSztabu {
  id: string;
  kod: "sporPowrot" | "kuszenie" | "konflikt" | "zTrenerem" | "figurant" | "podwyzka" | "staz" | "wnuk" | "awansAkad";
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
  /** wersja obsady (2 = rozbudowa #1153: hierarchia, specjaliści, limity etatów) — migracja starych zapisów */
  wersja?: number;
  /** wakaty funkcji wymaganych licencją: rola → licznik dnia powstania (obowiązek zastępstwa) */
  wakaty?: Record<string, number>;
  /** nadzór licencyjny Komisji (środek kontroli po nieuzupełnionym wakacie kat. A) */
  nadzor?: { od: number; powod: string };
  /** dzień wpisania „trenera w protokole” (na szczeblu centralnym najwyżej 30 dni) */
  figurantOd?: number;
  /** mierzalny wpływ personelu (wplyw.ts) */
  efekty?: EfektyPersonelu;
  /** ostatnia ankieta szatni o sztabie: sezon, tydzień, oceny osób (id → 1–10) */
  ankieta?: { sezon: number; tydzien: number; oceny: Record<string, number>; komentarz: string };
  /** trenerzy grup młodzieżowych (akademiaKadra.ts, #1157) */
  kadraAkademii?: import("./akademiaKadra").TrenerGrupy[];
  /** zlecenia obserwacji konkretnych zawodników (skautingZlecenia/obserwacja.ts, #1158) */
  obserwacje?: import("../skautingZlecenia/typy").ZlecenieObserwacji[];
}
