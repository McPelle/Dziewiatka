// AI zawodnika w meczu 3D (sesja 6) — typy interfejsu z rdzeniem meczu 3D (sesja 4: src/ui/mecz3d/rdzen).
// UKŁAD jak w rdzeniu sesji 4: metry, środek boiska (0, 0), x wzdłuż boiska, z w poprzek; drużyna atakuje w stronę kier·x (kier ±1).
import type { Nastawienie } from "../types";

export type V2 = [number, number];
export type V3 = [number, number, number];

export interface ZawodnikMigawki {
  id: string; p: V2; v: V2;
  /** kondycja 0–100 (ten sam stan co silnik meczu) */ kondycja: number;
  /** sterowany przez gracza (gałka) — AI go nie prowadzi */ sterowany?: boolean;
  /** bramkarz — gdy zawodnika nie ma w s.zawodnicy (hala / plaża: zawodnicy z protokołu futsalPlaza); rdzeń: z.c.bramkarz */ bramkarz?: boolean;
  /** 2.2.0: charakter bramkarza — zasięg wyjścia [m] z umiejętności (liniowy 5, zrównoważony 9, wychodzący 14–22); brak = zrównoważony */ wyjscieBr?: number;
  zolta?: boolean;
}
export interface DruzynaMigawki {
  klubId: string; kier: 1 | -1; formacja: string; nastawienie: Nastawienie;
  zawodnicy: ZawodnikMigawki[];
}
/** Zdarzenie, które sekwencja minuty silnika już rozstrzygnęła (jeden organizm) — AI dobiera tylko SPOSÓB wykonania. */
export interface WymogSilnika {
  typ: "strzal" | "gol" | "podanie" | "faul" | "strata" | "przerwa" | "prowadzenie";
  /** cel zagrania z kolejki rdzenia (ramka rdzenia) */ cel?: V2;
  kto?: string; doKogo?: string;
  /** za ile sekund ma nastąpić */ za: number;
}
/** rodzaj „dfksaf” — futsal: rzut wolny od 6. faulu akumulowanego (z punktu 10 m albo z miejsca faulu), bez muru */
export interface PrzepisMigawki { rodzaj: "rozny" | "wolny" | "karny" | "aut" | "rzutOdBramki" | "wznowienie" | "dfksaf"; sd: 0 | 1; miejsce: V2; /** rożny: rozegranie z silnika (taktykaZespolu/sfg → rozegranieRoznego) */ krotko?: boolean }
export interface MigawkaSwiata {
  t: number; min: number; polowa: number;
  /** klucz deterministyczny (np. mecz|połowa|minuta) — szum decyzji z hasza, bez Math.random */ ziarno: string;
  boisko?: { dl: number; sz: number };
  pilka: { p: V3; v: V3; wlasciciel?: string; /** od — kto zagrał (rdzeń: lot.kopnal) — gra „podaj i biegnij” */ wLocie?: { odbiorca?: string; czas?: number; od?: string } };
  posiada: 0 | 1 | null;
  druzyny: [DruzynaMigawki, DruzynaMigawki];
  przepis?: PrzepisMigawki;
  wymog?: WymogSilnika;
  /** strona sterowana przez gracza (mecz grany) — trudność działa na drużynę przeciwną; brak = mecz oglądany/tła (wszyscy „średnio”) */ graczSd?: 0 | 1;
  /** od kiedy obecna strona ma piłkę [s] (przejścia: kontratak / kontrpressing) */ posiadanieOd?: number;
  /** futsal / piłka plażowa (5 na 5, bez spalonego, wymiary i bramka z przepisów FIFA — aiZawodnika3d/hala.ts); brak = 11-osobowa */
  dyscyplina?: "futsal" | "plaza";
  /** drużyna grająca z lotnym bramkarzem (bramkarz w polu jako piąty zawodnik przy posiadaniu) */ lotnyBramkarz?: 0 | 1;
  /** wynik [drużyna 0, drużyna 1] — kontekst decyzji (ryzyko przy wyniku i czasie) */ wynik?: [number, number];
  /** G6-57: bramkarz gracza z piłką — wybrane wznowienie (rdzeń sesji 4 z wejścia gracza): krótko (ręką / po ziemi do stopera) albo
   *  długo (wykop / wyrzut daleko); brak = krótko. Koledzy ustawiają się pod wybrany typ. */ zamiarBramkarza?: "krotko" | "dlugo";
  /** tryb laboratorium bez sekwencji silnika: AI może samo oddać strzał (inaczej strzały, faule i gole tylko z `wymog`) */ swobodnie?: boolean;
}

export type RodzajAkcjiZPilka = "podanie" | "prostopadle" | "dosrodkowanie" | "strzal" | "drybling" | "oslona" | "wybicie" | "prowadzenie";
export type RodzajAkcjiBezPilki = "odbior" | "wslizg" | "blokStrzalu" | "faulTaktyczny" | "wyjscieBramkarza" | "piastkowanie" | "chwyt" | "wybieg"
  /** kolega gracza woła o piłkę (ręka w górę / okrzyk — wykonanie w rdzeniu sesji 4); naKogo = zawodnik gracza z piłką */ | "wolaPilke";
export interface AkcjaZPilka {
  typ: RodzajAkcjiZPilka; cel: V2; doKogo?: string;
  /** 0–1 (siła kopnięcia względem maksimum zawodnika) */ sila: number;
  tor: "ziemia" | "lob" | "gora";
  /** technika (klipy studia sesji 4): strzał — strzalPrzewrotka / strzalWolej; bramkarz z piłką w polu karnym — bramkarzWyrzutDolny
   *  (< 15 m, po ziemi), bramkarzWyrzut (15–30 m), bramkarzWykop (≥ 30 m); brak = zwykłe zagranie */
  technika?: "przewrotka" | "wolej" | "wyrzutDolny" | "wyrzut" | "wykop";
  /** szansa powodzenia (podanie, drybling) albo xG (strzał) wg modelu */ p: number;
  uzytecznosc: number;
}
export interface AkcjaBezPilki { typ: RodzajAkcjiBezPilki; cel?: V2; naKogo?: string; p?: number }
export type ZadanieAI = "pozycja" | "pressing" | "asekuracja" | "kryje" | "wsparcie" | "wybieg" | "naklad" | "szerokosc" | "bramka" | "przyPilce"
  | "odbiorca" | "sfg" | "powrot";
export interface IntencjaZawodnika {
  id: string;
  ruch: { cel: V2; v: number; patrz?: V2 };
  zadanie: ZadanieAI;
  akcja?: AkcjaZPilka | AkcjaBezPilki;
  /** czas reakcji tego zawodnika [s] (poziom trudności) — wykonawca opóźnia zmianę decyzji o tyle */ reakcja: number;
}
