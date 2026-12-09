// Typy generatora gospodarzy turniejów (reprezentacje i finały klubowe, wszystkie konfederacje).
// Stan w `s.gospodarzeTurniejow` (leniwie — stare zapisy dostają go przy pierwszym użyciu).

/** Klucz turnieju (cykl edycji). */
export type KluczT =
  // FIFA / MKOl
  | "ms" | "msu20" | "msu17" | "msk" | "msu20k" | "msu17k" | "kms" | "kmsk" | "io" | "arab"
  // UEFA
  | "euro" | "euk" | "lnf" | "meu21" | "meu19" | "meu17" | "meu19k" | "meu17k" | "spuefa" | "flm" | "fle" | "flk"
  // CONMEBOL
  | "copa" | "sudu20" | "sudu17" | "preo"
  // CAF
  | "pna" | "pnau23" | "pnau20" | "pnau17" | "chan"
  // AFC
  | "pa" | "pau23" | "pau20" | "pau17"
  // CONCACAF
  | "gc" | "concu20" | "concu17"
  // OFC
  | "ofc" | "ofcu19" | "ofcu16";

export type Organizator = "FIFA" | "MKOl" | "UEFA" | "CONMEBOL" | "CAF" | "AFC" | "CONCACAF" | "OFC";
/** Stadion: [nazwa, miasto, pojemność, kod kraju (gdy znany)]. */
export type Stadion = [string, string, number, string?];

/** Zasada awansu gospodarza: wszyscy z urzędu / najwyżej 2 najlepszych w eliminacjach (EURO 2028) / brak gwarancji. */
export type AutoAwans = "wszyscy" | "max2" | "brak";

/** Prawdziwy (ogłoszony) gospodarz edycji — dane ze źródeł (pole `zrodlo`). */
export interface Znany {
  kraje: string[];          // kody FIFA (kolejność: gospodarz główny pierwszy)
  decyzja: string;          // data decyzji (RRRR-MM-DD albo RRRR / RRRR-MM, gdy dzień nieznany)
  miasto?: string;          // finały klubowe / igrzyska: miasto
  stadiony?: Stadion[];     // obiekty turnieju (gdy ogłoszone); inaczej — z danych stadionów kraju
  /** kandydaci (decyzja jeszcze nie zapadła — gra wybiera spośród nich w dniu decyzji) */
  kandydaci?: string[][];
  auto?: AutoAwans;
  /** mecze otwarcia poza krajami głównymi (MŚ 2030 — Urugwaj, Argentyna, Paragwaj) */
  otwarcie?: string[];
  uwaga?: string;           // dla gracza (bez źródeł)
  zrodlo: string;               // źródło (tylko w danych — nigdy w UI)
}

/** Decyzja o gospodarzu (prawdziwa albo wygenerowana) — zapisywana w stanie gry. */
export interface Decyzja {
  k: KluczT; rok: number;
  kraje: string[];
  data: string;             // dzień ogłoszenia (RRRR-MM-DD)
  real: 0 | 1;              // 1 — prawdziwy gospodarz (dane), 0 — wygenerowany przez grę
  miasto?: string;
  st: Stadion[];            // stadiony turnieju (finał — pierwszy)
  auto: AutoAwans;
  otw?: string[];
  kand?: string[];          // pokonani kandydaci (opis decyzji: „wybrany spośród …”)
  uw?: string;
  lag?: number;             // łagodzenie zasad (3 — wyjątek od rotacji, próbowany przed 2 — powrotem niedawnego gospodarza; 4 — wszystkie konfederacje); do testów
}

export interface StanGospodarzy {
  wersja: 1;
  /** `${k}|${rok}` → decyzja (raz ustalona — stała) */
  d: Record<string, Decyzja>;
  /** ogłoszone już graczowi (wiadomość wysłana) */
  ogl: Record<string, 1>;
}
