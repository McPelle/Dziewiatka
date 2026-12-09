// Typy generatora świata reprezentacji. Stan w `s.swiatReprezentacji` (leniwie, kompaktowo — stare zapisy dostają go przy
// pierwszym dniu gry). Wszystko deterministyczne z ziarna kariery + id rozgrywek/meczu.

/** Kategorie: A (seniorzy), U23 (turniej olimpijski), U21, U20, U19, U17, K (kobiety, reprezentacje A). */
export type KatS = "A" | "U23" | "U21" | "U20" | "U19" | "U17" | "K";

/** Mecz świata (kody FIFA). `ga/gb` po 90/120 min; `k` — karne; `pl` — wynik z generatora reprezentacji Polski (lustro). */
export interface MeczS {
  d: string; a: string; b: string; f: string; // data, gospodarz, gość, faza („Grupa C — 2. kolejka”, „1/8 finału”)
  ga?: number; gb?: number; k?: [number, number]; dg?: 1; n?: 1; ko?: 1; // dogrywka, teren neutralny, faza pucharowa (bez remisu)
  dw?: string; // dwumecz: klucz pary (rewanż rozstrzyga)
  pl?: string; // id meczu w generatorReprezentacji (Polska)
  real?: 1; // wynik rzeczywisty
  bezR?: 1; // poza rankingiem (np. mecz Polski symulowany tylko w świecie — prawdziwy wynik Polski liczy generator PZPN)
  st?: string; w?: number; // stadion, widzów (rzeczywiste)
  g?: string[]; // strzelcy (zawodnicy gry powołani przez federacje / Polacy z generatora PZPN)
}
/** `f` — prefiks fazy meczów liczonych do tabeli (np. faza finałowa Sudamericano: punkty z grup nie przechodzą). */
/** `k: "b"` — kryteria „bilans przed meczami bezpośrednimi” (eliminacje MŚ wg regulaminu FIFA, CONMEBOL, CONCACAF); brak — UEFA/CAF/AFC/FIFA (mecze bezpośrednie). */
export interface GrupaS { n: string; d: string[]; f?: string; k?: "b" }

export interface Edycja {
  id: string; def: string; nazwa: string; skrot: string; kat: KatS; konf: string; rok: number;
  /** waga FIFA: [faza grupowa / liga, faza pucharowa] — zgodnie z formułą SUM */
  I: [number, number];
  stan: "plan" | "trwa" | "koniec";
  etap: string; // bieżący etap (klucz logiki definicji)
  grupy: GrupaS[];
  mecze: MeczS[];
  gosp?: string[];
  /** stadiony turnieju [nazwa, miasto, pojemność, kraj] (engine/gospodarzeTurniejow) i drużyny z meczem otwarcia u siebie (MŚ 2030) */
  stadiony?: [string, string, number, string?][]; otw?: string[];
  /** wynik: mistrz, finalista, 3., awansujący do turnieju / kolejnego etapu, spadki/awanse lig */
  mistrz?: string; finalista?: string; trzeci?: string; awans?: string[]; inne?: Record<string, string[]>;
  zasady: string[]; zrodla: string[]; orient?: boolean;
  losowanie?: { data: string; miejsce?: string; koszyki?: string[][] };
  krol?: [string, number]; // król strzelców (nazwisko, gole) — gdy znany
  /** parametry formatu (turnieje: grupy, awans, daty fazy pucharowej) */
  par?: { grup?: number; wych?: number; trzecie?: number; start?: string; ko?: [string, string][]; mecz3?: boolean; lustro?: string; neutral?: boolean; miejsce?: string; dw?: boolean; zwol?: "brak" | "krajowi";
    /** remis w meczu pucharowym: „wszystkie” — od razu karne (ME U-17, MŚ U-17, Finalissima); „pozaFinalem” — karne bez dogrywki poza finałem (Copa América) */
    bezDg?: "wszystkie" | "pozaFinalem";
    /** dwumecz: przy remisie w sumie decydują gole na wyjeździe, dopiero potem dogrywka (CONCACAF: el. Złotego Pucharu, Play-in LN) */
    wyjazdowe?: boolean };
}

export interface Publikacja { data: string; top: string[]; pl: [number, number] }

export interface StanSwiata {
  wersja: 1;
  dzien: number; // ostatnio przetworzony dzień (nr dnia od 1970)
  pkt: Record<string, number>; // ranking FIFA mężczyzn (bieżący, SUM)
  pktK: Record<string, number>; // ranking kobiet (Elo FIFA — w grze ta sama formuła SUM)
  poprz: Record<string, number>; // miejsca z ostatniej publikacji (strzałki ↑↓)
  publikacje: Publikacja[];
  edycje: Record<string, Edycja>;
  plMecze: Record<string, 1>; // mecze Polski (generator PZPN) już policzone do rankingu
  archiwum: { rok: number; nazwa: string; mistrz: string; finalista?: string; wynik?: string }[];
  powolania: { id: string; kraj: string; kat: string; od: string; do: string; ob: 1 | 0; dni?: number; mecze?: string[] }[]; // zawodnicy gry (nie-Polacy) na zgrupowaniach
  bilans: Record<string, number[]>; // para „AAA|BBB” (alfabetycznie): [mecze, wygrane A, remisy, wygrane B, gole A, gole B]
  rekordy?: { frekwencja?: [number, string]; najwyzej?: [string, string] };
  tydz?: { t: number; ile: number }; // limit wiadomości tygodniowo
  utw: Record<string, 1>; // utworzone wpisy katalogu (także te, które nie powstały — np. Finalissima bez mistrzów)
  wnioski?: { data: string; mecz: string; ile: number; zgoda: boolean }[]; // wnioski o przełożenie (art. 18 regulaminu 1./2./3. ligi)
  n: number;
}
