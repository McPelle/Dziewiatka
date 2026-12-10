// Typy „oprawy TV meczu” — pełny zestaw grafik transmisji KAŻDYCH rozgrywek (plansza składu jak w telewizji: nagłówek w
// barwach klubu, lista nr–imię i nazwisko z (BR)/(K)/(M), boisko z ustawieniem i koszulkami, trener; rezerwowi, sędziowie,
// plansza otwarcia, belka, gol, kartka, zmiana + tablica sędziego technicznego, VAR, doliczony czas, statystyki, przejścia).
// Czysty TypeScript (bez React Native) — dane dla src/ui/realizm/oprawaTV/*. Tożsamość rozgrywek (nazwa, emblemat, paleta,
// realizacja) pochodzi z ../oprawaRozgrywek; tu jest to, CO i JAK pokazuje realizacja danych rozgrywek (profil z badania
// realiów — scratchpad oprawa_tv/spec.md; reguły w profil.ts).

/** Rodzina kroju pisma grafiki (mapowana w UI na stos czcionek systemowych — bez pobierania fontów). */
export type KrojTV = "kondensowany" | "geometryczny" | "systemowy" | "szeryfowy";
/** Format zegara na belce: MM:SS (realizacja TV), minuta z apostrofem (streamy), brak (telefon). */
export type ZegarTV = "mmss" | "minuta" | "brak";
/** Położenie belki wyniku na obrazie. */
export type PozycjaBelki = "lewyGora" | "srodekGora" | "prawyGora";
/** Plansza składu: „pół ekranu” (wzorzec nadawcy publicznego — 1./2. Liga, STS PP, Superpuchar: lista nr–imię i nazwisko z (BR)/(K)/(M)
 *  + boisko z koszulkami), „pełny ekran” (Ekstraklasa, UEFA, kadry: boisko na całą szerokość, nazwiska pod koszulkami, „C” kapitana,
 *  rezerwowi w kolumnie), lista (statyczna plansza streamu: dwie kolumny tekstu), brak. */
export type RodzajPlanszySkladu = "polEkranu" | "pelnyEkran" | "lista" | "brak";
/** Dolna belka zdarzenia: pełna (herb, numer, minuta, dodatki), prosta (jedna linijka), brak. */
export type RodzajDolnejBelki = "pelna" | "prosta" | "brak";
/** Przejście między ujęciami (wejście/wyjście powtórki): pełnoekranowe logo rozgrywek, pas (wipe), cięcie bez grafiki. */
export type PrzejscieTV = "logo" | "wipe" | "ciecie";
/** Oznaczenia na liście składu. */
export interface OznaczeniaTV { br: string; k: string; m: string; /** kapitan w kółku (UEFA/FIFA/Ekstraklasa) zamiast „(K)” */ kolkoKapitana: boolean }

/** Profil oprawy TV danych rozgrywek × realizacji — które grafiki są i w jakim stylu. */
export interface ProfilOprawyTV {
  /** skrót opisu (do testera/arkusza): „pełna TV”, „transmisja”, „stream ZPN”, „stream klubu”, „telefon” */
  opis: string;
  krój: KrojTV;
  zegar: ZegarTV;
  belka: PozycjaBelki;
  /** nadawca publiczny / spółka ligi / organizator / klub — kto robi grafikę (do skórki i znaku w rogu) */
  pakiet: "liga" | "nadawca" | "organizator" | "zwiazek" | "klub" | "brak";
  /** napis „POWTÓRKA” (tylko streamy; w TV stinger bez napisu) */
  napisPowtorki: boolean;
  /** jubileusz na belce, stingerze i planszach (Ekstraklasa 2026/27 — 100. sezon) */
  jubileusz?: string;
  /** sekwencja przed meczem (otwarcie → skład gospodarzy → skład gości → rezerwowi → sędziowie) */
  otwarcie: "pelne" | "proste" | "brak";
  planszaSkladu: RodzajPlanszySkladu;
  /** osobna plansza rezerwowych (gdy false — rezerwowi w stopce planszy składu) */
  planszaRezerwowych: boolean;
  planszaSedziow: boolean;
  /** pole „TRENER” na planszy (albo „SELEKCJONER” w kadrach) */
  trener: "TRENER" | "SELEKCJONER";
  oznaczenia: OznaczeniaTV;
  gol: RodzajDolnejBelki;
  /** liczba goli strzelca w sezonie na belce gola (ligi i puchary centralne) */
  golSezon: boolean;
  kartka: RodzajDolnejBelki;
  zmiana: RodzajDolnejBelki;
  /** tablica sędziego technicznego (elektroniczna — grafika na obrazie; ręczna — tabliczka kierownika w 3D, bez grafiki) */
  tablicaSedziego: "elektroniczna" | "reczna" | "brak";
  var: boolean;
  /** doliczony czas: „+N” przy zegarze od pokazania tablicy (tv) albo tylko komunikat (stream) */
  doliczony: "belka" | "tekst" | "brak";
  statystyki: "pelne" | "podstawowe" | "brak";
  zawodnikMeczu: boolean;
  przejscie: PrzejscieTV;
  /** znaczek realizatora w prawym górnym rogu (wygenerowany nadawca / stream / brak) */
  znakRealizatora: "nadawca" | "stream" | "rec" | "brak";
}

/** Barwy kompletu na koszulce planszy (UI może podmienić na komplet meczowy ze strojeDane). */
export interface KoszulkaTV { baza: string; dodatek: string; wzor: string; wzorSvg?: string }

/** Jeden zawodnik na planszy składu. */
export interface ZawodnikPlanszy {
  id: string; nr: number; imie: string; nazwisko: string;
  /** „Imię Nazwisko” — tak, jak na planszy TV */
  pelne: string;
  /** pozycja (kategoria) i slot w formacji */
  poz: string; slot: string;
  br: boolean; k: boolean; m: boolean;
  /** położenie na boisku planszy: x — od lewej linii bocznej 0–100, y — od własnej bramki 0–100 */
  x: number; y: number;
}

/** Plansza składu jednej drużyny (gospodarze albo goście). */
export interface PlanszaSkladuTV {
  strona: "dom" | "gosc";
  klubId: string;
  /** pełna nazwa klubu (nie skrót) */
  nazwa: string; skrot: string; miasto?: string;
  barwy: [string, string];
  koszulka: KoszulkaTV; koszulkaBr: KoszulkaTV;
  formacja: string; formacjaKrotka: string;
  xi: ZawodnikPlanszy[];
  rezerwowi: ZawodnikPlanszy[];
  trener: string;
  /** stopka (zasady: zmiany, wymóg młodzieżowca) */
  stopka: string;
}

export interface SedziaPlanszy { rola: string; imie: string; nazwisko: string; skad?: string }
export interface PlanszaSedziowTV { naglowek: string; osoby: SedziaPlanszy[]; uwaga?: string }

/** Dolna belka zdarzenia (gol, kartka, zmiana, VAR, doliczony czas). */
export type GrafikaZdarzenia =
  | { typ: "gol"; klucz: string; strona: "dom" | "gosc"; klubId: string; nr?: number; imie: string; nazwisko: string; min: string; rodzaj: "gol" | "karny" | "samoboj"; wMeczu: number; wSezonie?: number; asysta?: string; wynik: [number, number] }
  | { typ: "kartka"; klucz: string; strona: "dom" | "gosc"; klubId: string; nr?: number; imie: string; nazwisko: string; min: string; kolor: "zolta" | "czerwona" | "druga_zolta"; powod?: string }
  | { typ: "zmiana"; klucz: string; strona: "dom" | "gosc"; klubId: string; min: string; wchodzi: { nr?: number; imie: string; nazwisko: string }; schodzi: { nr?: number; imie: string; nazwisko: string }; kontuzja: boolean; ktora: number; limit?: number }
  | { typ: "var"; klucz: string; etap: "sprawdzanie" | "analiza" | "decyzja"; incydent: string; decyzja?: string }
  | { typ: "doliczony"; klucz: string; minuty: number; polowa: number };

export interface WierszStatystykTV { etykieta: string; dom: string; gosc: string; /** udział gospodarzy 0–1 (pasek) */ udzial: number }
export interface StatystykiTV { naglowek: string; wiersze: WierszStatystykTV[]; zawodnikMeczu?: { imie: string; nazwisko: string; klubId: string; ocena: string } }

/** Pełny zestaw grafik meczu (generator arkuszy, tester). */
export interface ZestawGrafikTV {
  profil: ProfilOprawyTV;
  sklady: [PlanszaSkladuTV, PlanszaSkladuTV] | null;
  sedziowie: PlanszaSedziowTV | null;
  statystyki: StatystykiTV | null;
  zdarzenia: GrafikaZdarzenia[];
}
