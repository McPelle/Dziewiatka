// Typy modelu zaufania kibiców (engine/zaufanieKibicow). Stan jest opcjonalny w zapisie (s.kibiceZaufanie) i tworzony leniwie,
// więc stare zapisy działają bez migracji danych — wystarczy pole w StanGry.

/** Kategorie zmian (do wyjaśnień dla gracza i do sum sezonu). */
export type KatZmiany =
  | "wynik" | "derby" | "forma" | "tabela" | "rownowaga" | "ceny" | "karnety" | "transfer" | "wychowankowie"
  | "zarzad" | "sondaz" | "sezon" | "klub" | "inne";

export interface WpisZaufania {
  dz: number;      // licznikDni
  se: number;      // sezon
  ko: number;      // kolejka (indeks najbliższej w chwili zmiany)
  d: number;       // zmiana (po zaokrągleniu do 0,1)
  kat: KatZmiany;
  t: string;       // opis po polsku (krótki)
}

/** Składnik punktu równowagi — „dlaczego kibice ciążą ku X”. */
export interface Skladnik { kat: KatZmiany; t: string; v: number }

/** Pamięć zdarzeń, które przesuwają punkt równowagi i z czasem wygasają (wartości w punktach). */
export interface PamiecZaufania {
  derby: number;      // wygrane / przegrane derby (pamięta się długo)
  transfery: number;  // nadzieja po wzmocnieniach / żal po sprzedaży liderów
  sezon: number;      // rozliczenie poprzedniego sezonu względem celu (zostaje z kibicami na jesień)
  sondaze: number;    // czy klub słucha trybun (decyzje zgodne / wbrew sondażom)
  zarzad: number;     // gesty i wpadki zarządu (komunikacja, oprawa, dotacje, naming)
  miotla: number;     // „nowa miotła” — kredyt zaufania dla nowego trenera
}

export interface SezonZaufania {
  sezon: number; liga: string; start: number; koniec: number; min: number; max: number;
  cel: string; stan?: "przekroczony" | "spelniony" | "niespelniony"; miejsce?: number;
  suma: Partial<Record<KatZmiany, number>>;
}

// ——— Sondaże ———
export type TematSondazu = "bilety" | "karnety" | "naming" | "herb" | "barwy" | "stadion" | "transfer";

export interface OpcjaSondazu { id: string; t: string; opis?: string }

/** Wynik grupy kibiców (segmentu) w sondażu. */
export interface WynikGrupy { g: string; udzial: number; glosy: number; pref: Record<string, number> }

export interface Sondaz {
  id: string;
  temat: TematSondazu;
  pytanie: string;
  opcje: OpcjaSondazu[];
  kanal: string;           // gdzie głosowano (aplikacja, zebranie, urna w klubowym barze…)
  start: number;           // licznikDni
  koniec: number;          // licznikDni ogłoszenia wyników
  sezon: number;
  dane?: Record<string, string | number>; // np. zawodnik transferu, kwota naming
  glosy?: number;          // łącznie (po ogłoszeniu)
  frekw?: number;          // frekwencja (0–1) względem bazy kibiców
  wynik?: Record<string, number>;   // opcja → odsetek 0–1
  grupy?: WynikGrupy[];
  zwyciezca?: string;
  przewaga?: number;       // różnica między 1. a 2. opcją (0–1)
  decyzja?: string;        // wybrana przez klub opcja
  zgodna?: boolean;        // decyzja zgodna z wynikiem
  wazneDo?: number;        // sezon, do którego wynik „obowiązuje” (np. naming, herb)
}

export interface StanZaufania {
  v: 1;
  klubId: string;
  ostatnia: number;            // wartość po ostatnim przeliczeniu (różnica = zmiany z innych modułów)
  rownowaga: number;           // punkt równowagi (cache z ostatniego przeliczenia)
  skladniki: Skladnik[];       // składniki punktu równowagi
  oczekiwane: number;          // oczekiwane miejsce w tabeli (cache)
  pamiec: PamiecZaufania;
  cena: number;                // ostatnio widziana cena biletu (mnożnik) — wykrywanie zmian
  karnety: number;             // ostatnio widziany udział karnetów
  kadra: string[];             // kadra przy ostatnim przeliczeniu (wykrywanie transferów)
  obceTydz: number;            // suma dodatnich zmian z innych modułów w bieżącym tygodniu (limit nasycenia)
  tydz: number;                // numer tygodnia (licznikDni / 7) dla obceTydz
  dziennik: WpisZaufania[];    // ostatnie zmiany (najnowsze pierwsze)
  sez: SezonZaufania;          // bieżący sezon
  historia: SezonZaufania[];   // poprzednie sezony (do 12)
  sondaze: Sondaz[];           // sondaże (najnowsze pierwsze, do 16)
  licznik: number;             // licznik sondaży (id, ziarno)
  ostatniDzien?: number;       // idempotencja dnia
  ostatniaKolejka?: string;    // idempotencja kolejki "sezon|kolejka"
}
