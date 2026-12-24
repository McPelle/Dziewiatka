// AI zespołu sędziowskiego w meczu 3D (sesja 6, obszar D) — typy wejścia i wyjścia.
// Układ współrzędnych = układ rdzenia sesji 4 (src/ui/mecz3d/rdzen): metry, środek boiska (0,0), x wzdłuż boiska, z w poprzek;
// gospodarze (sd 0, kier +1) atakują ku +x w obu połowach, goście (sd 1, kier −1) ku −x.
// Jeden organizm: DECYZJE (faul, kartka, spalony, gol, VAR) przychodzą z szybkiego silnika przez zdarzenia odgrywacza —
// ten moduł dobiera tylko SPOSÓB: ustawienie, bieg, gest, chorągiewkę, gwizdek, przebieg VAR.
export type V2 = [number, number];
export type Strona = 0 | 1;

/** Role w zespole sędziowskim. A1 — asystent przy linii z = +sz/2 (prawa połowa, x > 0), A2 — przy linii z = −sz/2 (x < 0)
 *  — układ „lewej przekątnej” z grafiki IFAB (Wskazówki praktyczne, „Positioning, movement and teamwork”). T — sędzia techniczny
 *  (czwarty sędzia). VAR i AVAR nie stoją na boisku — ich praca to `StanVar`. */
export type RolaSedziego = "S" | "A1" | "A2" | "T" | /** futsal i plaża: drugi sędzia, trzeci sędzia, mierzący czas */ "S2" | "T3" | "CZ";

export interface ZespolSedziow3D {
  /** asystenci związkowi (pełne uprawnienia: spalony, faule) albo klubowi (Postanowienia PZPN art. 6 pkt 10: tylko wyjście piłki) */
  asystenci: "zwiazkowi" | "klubowi";
  techniczny: boolean;
  /** VAR wg silnika (MeczLive.var) — jeden organizm z szybkim silnikiem */
  var: boolean;
  avar: boolean;
  /** technologia goal-line (GLT). Świat gry nie ma danych o GLT na polskich stadionach (luka w README) → false.
   *  IFAB: przy VAR lub GLT asystent przy karnym stoi na linii bocznej na wysokości punktu karnego */
  glt: boolean;
  /** strona ławek (z) — sędzia techniczny w strefie między ławkami */
  stronaLawek: 1 | -1;
  /** nazwiska do opisu (z obsady generatora sędziów) */
  osoby: Partial<Record<RolaSedziego | "VAR" | "AVAR", string>>;
  /** źródło składu (Konwencja Sędziowska PZPN / komunikat obsady) */
  zrodlo: string;
}

/** Zdarzenie odgrywacza sesji 4 (rdzen/odgrywacz.ts → Zdarzenie3D) — strukturalnie, bez importu z warstwy UI. */
export interface ZdarzenieMeczu {
  t: number;
  typ: "wslizg" | "zwod" | "podanie" | "przyjecie" | "strzal" | "gol" | "obrona" | "slupek" | "obok" | "mur" | "aut" | "rozny" | "wolny" | "karny" | "faul" | "spalony" | "odbior" | "wznowienie" | "gwizdek" | "starcie" | "rzutOdBramki" | "koniecPolowy";
  kto?: string; sd?: Strona; x: number; z: number; ofiara?: string; kartka?: "zolta" | "czerwona";
  spal?: { linia: number; nap: number; cm: number };
}

/** Zdarzenie VAR z silnika (komentarz „var” bieżącej minuty → `varZMeczu`). */
export interface ZdarzenieVar {
  t: number;
  /** co sprawdzano (kategorie IFAB VAR protocol: gol/brak gola, karny, bezpośrednia czerwona, pomyłka co do osoby; od 2026/27 także
   *  druga żółta, jeśli wyraźnie błędna) */
  rodzaj: "gol" | "spalonyGol" | "karny" | "czerwona" | "drugaZolta" | "tozsamosc";
  /** brak — cicha weryfikacja (check), var — przegląd tylko przez VAR (decyzje faktyczne), ofr — przegląd na monitorze przy boisku */
  przeglad: "brak" | "var" | "ofr";
  /** decyzja końcowa zmienia pierwotną */
  zmiana: boolean;
}

export interface SedziaMigawki { id: RolaSedziego; p: V2; v?: V2; /** 0–1 */ kondycja?: number }

/** Migawka dla AI sędziów: to samo, co rdzeń daje AI zawodników (hakAI.MigawkaSwiata), plus sędziowie i ostatnie zdarzenia. */
export interface MigawkaSedziow {
  t: number; ziarno: string;
  boisko?: { dl: number; sz: number };
  pilka: { p: [number, number, number]; v?: [number, number, number]; wlasciciel?: string };
  posiada: Strona | null;
  druzyny: [DruzynaS, DruzynaS];
  przepis?: { rodzaj: string; sd?: Strona; miejsce: V2 };
  /** zdarzenia odgrywacza z ostatnich sekund (rosnąco po t) */
  zdarzenia: ZdarzenieMeczu[];
  /** VAR z silnika w tej minucie */
  var?: ZdarzenieVar[];
  /** korzyść z silnika (sedziaNaZywo.korzysc → komentarz „👐”): drużyna faulowana i chwila */
  korzysc?: { t: number; sd: Strona };
  /** zmiany w tej minucie (sędzia techniczny / asystent) */
  zmiany?: { t: number; sd: Strona; wchodzi: number; schodzi: number }[];
  /** doliczony czas do pokazania (sędzia techniczny, Przepis 6.2) — gdy kończy się podstawowy czas połowy */
  doliczony?: { t: number; min: number };
  sedziowie: SedziaMigawki[];
  /** futsal i plaża: chwila, od której drużyna jest gotowa do wznowienia (start odliczania 4 s); bramkarz z piłką na własnej połowie;
   *  drużyna grająca z lotnym bramkarzem; faule akumulowane po bieżącym faulu (z silnika) */
  gotowyOd?: number; bramkarzZPilka?: { od: number; sd: Strona };
  /** 11-os.: celowe opóźnianie wznowienia (silnik: odliczanie5s, Przepis 15.2 / 16.2) — od kiedy sędzia odlicza 5 s */
  opoznienie?: { od: number; rodzaj: "wrzut" | "odBramki" };
  lotnyBramkarz?: Strona; faulAkumulowany?: { t: number; sd: Strona; ile: number };
  czasDlaDruzyny?: { t: number; sd: Strona };
  /** „pelny” — czas rzeczywisty; „skrot” — skrócone przerwy (rdzeń sesji 4, TrybCzasu) */
  tryb?: "pelny" | "skrot";
}
interface DruzynaS { sd: Strona; kier: 1 | -1; zawodnicy: { id: string; p: V2; bramkarz: boolean }[] }

export type Chod = "stoi" | "marsz" | "trucht" | "bieg" | "sprint" | "bokiem" | "tylem";

/** Klipy studia ruchu (scripts/studio-ruchu/ruch/pozy_sedzia.py) + brakujące sygnały IFAB (luki dla sesji 4, README). */
export type KlipSedziego =
  | "sedziaWskazanie" | "sedziaKarny" | "sedziaKartka" | "sedziaGwizdek" | "sedziaKorzysc" | "sedziaPosredni" | "sedziaRozny"
  | "sedziaOdBramki" | "sedziaVarSluchawka" | "sedziaVarEkran" | "sedziaAut"
  | "asystentChoragiewka" | "asystentSpalony" | "asystentWrzut" | "asystentRozny" | "asystentOdBramki" | "asystentZmiana"
  | "asystentKarny" | "asystentFaul"
  | "technicznyTablica"
  /** IFAB Przepis 12.3 (bramkarz z piłką w rękach: ostatnie 5 z 8 s) i 15.2 / 16.2 (celowe opóźnianie wrzutu i rzutu od bramki):
   *  „visually count down … with a raised hand” — uniesiona ręka, palce 5 → 1 (`licznik`) */
  | "sedziaOdliczanie"
  /** futsal i plaża (Przepisy Gry w Futsal FIFA 2025/26 i w Piłkę Plażową 2024/25 — sygnały): odliczanie 4 s, piąty faul
   *  akumulowany, czas (time-out), faul akumulowany po korzyści, sygnał dźwiękowy mierzącego czas */
  | "futsalOdliczanie" | "sedziaPiatyFaul" | "futsalCzas" | "sedziaFaulAkumulowany" | "czasowySygnal";

export interface Gest {
  klip: KlipSedziego;
  /** zastępczy klip, jeśli studio nie ma `klip` (np. sedziaAut → sedziaWskazanie) */
  zastepczy?: KlipSedziego;
  od: number; do: number;
  /** punkt na boisku, w który wskazuje ręka/chorągiewka */
  kierunek?: V2;
  /** chorągiewka przy spalonym: bliższa / środek / dalsza część boiska (grafika IFAB, Przepis 6 — sygnały asystenta) */
  spalony?: "blizsza" | "srodek" | "dalsza";
  /** kolor kartki */
  kartka?: "zolta" | "czerwona";
  /** sędzia techniczny: tekst tablicy (numery zmiany / doliczony czas) */
  tablica?: string;
  /** ręka trzymająca chorągiewkę (IFAB: spalony — prawa; inne — ręka, którą wykona się dalszą część sygnału) */
  reka?: "prawa" | "lewa";
  /** odliczanie 4 s (futsal, plaża): ile palców (1–4) */
  licznik?: number;
}

export interface IntencjaSedziego {
  id: RolaSedziego;
  ruch: { cel: V2; v: number; patrz: V2; chod: Chod };
  gest?: Gest;
  gwizdek?: { t: number; rodzaj: "krotki" | "mocny" | "dlugi" | "podwojny" | "potrojny" };
  /** krótki opis „co robi” (debug, komentarz) */
  zadanie: string;
}

export interface StanVar {
  faza: "sprawdzenie" | "wstrzymanie" | "przeglad" | "ofr" | "decyzja";
  od: number; do: number;
  rodzaj: ZdarzenieVar["rodzaj"];
  przeglad: ZdarzenieVar["przeglad"];
}

export interface DecyzjeSedziow { intencje: IntencjaSedziego[]; var?: StanVar }
