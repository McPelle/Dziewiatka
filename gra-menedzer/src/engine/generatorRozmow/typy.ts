// Wspólne typy generatora rozmów.
import type { Pracownik, Zawodnik } from "../types";

export type RolaRozmowcy =
  | "zawodnik" | "asystent" | "bramkarzy" | "fizjo" | "kondycja" | "skaut" | "analityk"
  | "lekarz" | "kierownik" | "prezes" | "agent" | "dziennikarz" | "kibic" | "sedzia" | "rywalTrener";

/** Etykiety emocji (sterują mimiką w 3D i intonacją głosu). */
export type Emocja =
  | "neutralna" | "radosc" | "duma" | "ulga" | "wdziecznosc" | "determinacja" | "rozbawienie"
  | "niepewnosc" | "zaskoczenie" | "zawstydzenie" | "niepokoj" | "smutek" | "rozczarowanie"
  | "frustracja" | "zlosc" | "ironia" | "chlod";

export type Rejestr = "prosty" | "potoczny" | "standard" | "elokwentny";
export type Gwara = "slask" | "malopolska" | "podhale" | "poznan" | "pomorze" | "podlasie" | "warszawa" | null;

export interface Osobowosc {
  temperament: number; // 0 spokój … 1 wybuchowość
  ambicja: number;
  lojalnosc: number;
  ego: number;
  profesjonalizm: number;
  humor: number;
  gadatliwosc: number;
  rejestr: Rejestr;
  gwara: Gwara;
  /** Siła akcentu gwarowego 0..1 (jak często wtrąca regionalizmy). */
  gwaraSila: number;
  /** Polszczyzna: 100 = rodzimy; < 55 łamany; < 25 przez tłumacza. */
  polski: number;
  /** Ulubione wtrącenia (stałe dla osoby — „głos postaci”). */
  wtracenia: string[];
  /** Jak zwraca się do trenera („trenerze”, „szefie”, „trener”…). */
  zwrot: string;
}

export interface Rozmowca {
  klucz: string; // stały klucz osoby (pamięć, DNA)
  rola: RolaRozmowcy;
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  wiek: number;
  kraj?: string;
  dna: number;
  os: Osobowosc;
  z?: Zawodnik;
  p?: Pracownik;
  /** Redakcja (dziennikarz) / klient (agent) / funkcja (prezes). */
  opis?: string;
}

export type KtoMowi = "npc" | "trener" | "inny" | "narrator";
export interface Kwestia {
  kto: KtoMowi;
  /** Imię mówiącego, gdy kto = „inny” (np. asystent wtrącający się do rozmowy). */
  mowca?: string;
  tekst: string;
  emocja: Emocja;
  /** Mowa ciała / didaskalia: „(odwraca wzrok)”. */
  gest?: string;
  /** Pauza przed kwestią (ms) — milczenie, zawahanie. */
  pauza?: number;
  /** Ta kwestia przerywa poprzednią (poprzednia zostaje ucięta „—”). */
  przerywa?: boolean;
  /** Tłumaczenie (cudzoziemiec / tłumacz). */
  tlumaczenie?: string;
  tlumacz?: string;
  /** Język głosu (BCP-47), domyślnie pl-PL. */
  glos?: string;
}

export type TonOdp = "wspierajacy" | "stanowczy" | "zartobliwy" | "obietnica" | "grozba" | "krytyczny" | "neutralny";

export interface Skutki {
  morale?: number;
  relacja?: number;   // zaufanie do trenera (z.relacja)
  sympatia?: number;  // osobisty stosunek (pamięć rozmów)
  szatnia?: number;   // nastrój szatni
  media?: number;     // szansa, że sprawa wycieknie do prasy (0..1), znak = wydźwięk
  zarzad?: number;
  kibice?: number;
  kasa?: number;
  motywacja?: number;
}

export interface OpcjaDialogu {
  id: string;
  ton: TonOdp;
  tekst: string;
  skutki: Skutki;
  /** Akcja specjalna (rozliczana w silniku). */
  akcja?: string;
  /** Krótka podpowiedź o ryzyku/koszcie widoczna przy opcji. */
  uwaga?: string;
}

export interface Wezel { kwestie: Kwestia[]; opcje: OpcjaDialogu[] }

export type Odbior = "przyjal" | "chlodno" | "odrzucil" | "eskalacja";

export interface Scena {
  miejsce: string;    // id miejsca
  opisMiejsca: string; // narracja („Korytarz przy szatni, pachnie maścią rozgrzewającą.”)
  ktoZaczyna: "npc" | "trener";
  powitanie: string;  // typ powitania (do kształtu)
  telefon: boolean;
}

/** Wpis bilansu rozmowy (dla UI). */
export interface Bilans { morale: number; relacja: number; sympatia: number; szatnia: number; zarzad: number; kibice: number; kasa: number; uwagi: string[] }
