// Statystyki ligowe (runda 9, punkty 34, 35, 39, 42, 43, 44, 45 z audytu propozycji 9.12.2026).
// Zapis LEKKI: zamiast pełnych logów meczów trzymamy AGREGATY (liczniki w tablicach liczb), tylko dla zawodników ligi
// gracza i klubu gracza (z rezerwami). Kluby innych lig nie dostają nic — ich zestawienia liczy się z wyników.
//
// Model jak w serwisach ligowych (90minut, Ekstraklasa.org, Transfermarkt, FlashScore):
//  • minuty: zmiana w przerwie = 45 + 45, wejście w 90. minucie = 1 minuta, mecz z dogrywką = 120 minut;
//  • rozgrywki osobno: liga, Puchar Polski (szczebel centralny), puchar wojewódzki/okręgowy (etap ZPN), puchary UEFA,
//    gra w innym zespole klubu (rezerwy, powołanie I↔II — uchwała PZPN IX/140);
//  • kartki: żółte, czerwone bezpośrednie i żółto-czerwone osobno (po czerwonej za dwie żółte obie wliczają się do sumy napomnień —
//    Regulamin Dyscyplinarny PZPN) — tak samo jak w ewidencji silnika (engine/mecz.ts);
//  • ocena meczu 1–10 (silnik), średnia sezonu, forma = 5 ostatnich ocen (sparkline).
import type { Zdarzenie } from "../types";

/** Rozgrywki w agregatach zawodnika. */
export type KodRozgrywek = "L" | "PP" | "PW" | "UE" | "REZ";
export const KODY_ROZGRYWEK: KodRozgrywek[] = ["L", "PP", "PW", "UE", "REZ"];
export const NAZWA_ROZGRYWEK: Record<KodRozgrywek, string> = {
  L: "Liga", PP: "Puchar Polski", PW: "Puchar ZPN", UE: "Puchary UEFA", REZ: "Inny zespół klubu",
};

/** Indeksy licznika zawodnika (tablica liczb — tanio w JSON zapisu). */
export const LZ = {
  min: 0, mecze: 1, wyj: 2, gole: 3, asysty: 4, zolte: 5, czerwone: 6, zoltoCzerwone: 7, sumaOcen: 8, ileOcen: 9,
  czysteKonta: 10, wszedl: 11, zszedl: 12, pelne: 13, karne: 14, wygrane: 15, remisy: 16, porazki: 17,
  // 2.1.19 (wzorzec agent-herby-2117, P49): z modelu meczu na żywo (engine/statystykiMeczu) — minP = minuty w meczach tego modelu
  strzaly: 18, xg100: 19, kluczowe: 20, minP: 21, podania: 22, podCelne: 23, przechwyty: 24, celne: 25, pojedynkiW: 26,
} as const;
export const DL_LZ = 27;
export type Licznik = number[];

/** Agregat sezonu zawodnika (jeden segment = jeden klub w sezonie; transfer otwiera nowy segment). */
export interface StatySezonuZaw {
  s: number;                                   // sezon
  k: string;                                   // klub (z.klubId) w tym segmencie
  r: Partial<Record<KodRozgrywek, Licznik>>;   // liczniki wg rozgrywek
  f?: number[];                                // forma: ostatnie 5 ocen ×10 (najnowsza na końcu) — przechodzi przez sezony
  bd?: number;                                 // mecze sprzed aktualizacji (stary zapis) — bez minut i ocen
}
/** Wiersz historii kariery (zamknięty segment). */
export interface WierszStatHist { s: number; k: string; r: Partial<Record<KodRozgrywek, Licznik>>; bd?: number }

/** Indeksy licznika klubu (liga gracza, tylko mecze ligowe). */
export const LK = {
  mecze: 0, mDom: 1, widzSuma: 2, widzMax: 3, xgZa: 4, xgPrz: 5, zolte: 6, czerwone: 7, zoltoCzerwone: 8, fairPlay: 9,
  goleI: 10, goleII: 11, golePozno: 12, goleDoliczony: 13, karne: 14, samobojeRywala: 15, zmiany: 16,
  minMlodziezowcow: 17, minObcokrajowcow: 18, wiekXI: 19, ileXI: 20, wychowankowieMin: 21,
} as const;
export const DL_LK = 22;

export interface PlanRozwoju {
  zid: string;
  sezon: number;
  cele: CelPlanu[];
  start: { ovr: number; noga?: string; pozycje: number; waga?: number; morale: number };
  ustalony: string;          // data „DD.MM.RRRR”
  rozmowa?: "zgoda" | "ambicja" | "niechetnie";
}
export type RodzajCelu = "ovr" | "minuty" | "mecze" | "gole" | "asysty" | "czysteKonta" | "ocena" | "pozycja" | "slabszaNoga" | "waga" | "bezKartek";
export interface CelPlanu { r: RodzajCelu; cel: number; tekst: string; poz?: string }
export interface RozliczeniePlanu {
  zid: string; nazwisko: string; sezon: number; wynik: number /* 0–1 */; cele: { tekst: string; ok: boolean; stan: string }[]; werdykt: string;
}

export interface StanStatystykLigowych {
  v: 1;
  sezon: number;
  poziom: number;                               // szczebel śledzonej ligi (liga gracza w chwili rejestracji)
  kluby: Record<string, number[]>;              // agregaty klubów ligi (LK)
  hat: [string, string, number, number, string][]; // hat-tricki: [zid, klubId, kolejka, gole, rywalId] (maks. 40)
  szybki?: [number, string, string, number];    // najszybszy gol: [minuta, zid, klubId, kolejka]
  widzRekord?: [number, string, string, number]; // rekord frekwencji: [widzowie, gospodarz, gość, kolejka]
  poprz?: { sezon: number; poziom: number; kluby: Record<string, number[]> };
  plany?: Record<string, PlanRozwoju>;
  rozliczenia?: RozliczeniePlanu[];             // ostatnie rozliczenia planów (maks. 30)
  raportDS?: string;                            // klucz ostatniego raportu dyrektora sportowego „sezon:runda”
  przypomnieniePlanu?: number;                  // sezon, w którym przypomniano o planach rozwoju
  migr?: number;                                // wersja migracji starego zapisu
}

/** Wejście rejestracji meczu — jedno dla symulacji szybkiej (zagrajMecz) i meczu na żywo / tła (meczZeScenariusza). */
export interface DruzynaMeczu { klubId: string; start: string[]; koniec: string[] | null; zagrali: string[] }
export interface MeczDoStatystyk {
  dom: string; gosc: string; gd: number; gg: number;
  zdarzenia: Zdarzenie[];
  druzyny: [DruzynaMeczu, DruzynaMeczu];
  /** zmiany z minutą (wchodzi/schodzi); brak = odczyt ze zdarzeń „zmiana” (pole `za`) */
  zmiany?: { min: number; klubId: string; wchodzi: string; schodzi: string }[];
  asysty: Map<string, number> | Record<string, number>;
  dlugosc: number;            // 90 albo 120 (dogrywka)
  puchar?: "woj" | "polski";
  xg?: [number, number];
  /** 2.1.19: liczniki zawodników z modelu na żywo (engine/statystykiMeczu, indeksy PZ); brak = model szybki */
  pelne?: Record<string, number[]>;
}
