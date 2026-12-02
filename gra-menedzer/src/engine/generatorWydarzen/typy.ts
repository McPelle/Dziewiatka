// Typy „reżysera” wydarzeń (storyteller): stan zapisywany w grze, łańcuchy wydarzeń, decyzje gracza, szablony.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Rng } from "./los";

export type Kategoria = "szatnia" | "zarzad" | "finanse" | "sponsor" | "prywatne" | "plotki" | "kibice" | "trening" | "pogoda" | "swiat";
export type Szczebel = "zawodowy" | "polzawodowy" | "amatorski";

export interface OpcjaDecyzji { id: string; etykieta: string; opis?: string }
/** Decyzja czekająca na gracza (karta na pulpicie). Bez odpowiedzi do `termin` (licznik dni) — wybierana jest `domyslna`. */
export interface Decyzja {
  tytul: string; tekst: string; ikona: string;
  opcje: OpcjaDecyzji[]; domyslna: string;
  termin: number; // licznikDni
  etap: string;   // etap łańcucha, który obsłuży odpowiedź
}
/** Jeden łańcuch wydarzeń (afera, kłopoty, plotka…) — serializowalny; zachowanie w szablonie. */
export interface Lancuch {
  id: string; szablon: string; kategoria: Kategoria;
  start: number; sezon: number;
  etap: string;
  dane: Record<string, string | number>;
  decyzja?: Decyzja;
  zaplanowane?: { dzien: number; etap: string };
  koniec?: boolean;
}
export interface WpisHistorii { dzien: number; sezon: number; kolejka: number; szablon: string; kategoria: Kategoria; tytul: string; decyzja?: string }

export interface StanRezysera {
  wersja: 1;
  napiecie: number;            // 0–100: ile dramatu ostatnio (zanika z czasem)
  ostatniDzien: number;        // ostatnio przetworzony licznikDni (idempotencja)
  ostatnieWydarzenie: number;  // licznikDni ostatniego wydarzenia (nuda = dziś − to)
  licznik: number;             // licznik łańcuchów (ziarno, id)
  cooldown: Record<string, number>; // klucz (szablon / kategoria / osoba / klub) → licznikDni końca blokady
  pamiec: Record<string, number>;   // fakty kariery: recydywa, długi, wycofania, obserwacje świata
  aktywne: Lancuch[];
  historia: WpisHistorii[];
  trenerzy?: Record<string, string>; // migawka trenerów klubów mojej ligi (wykrywanie zmian)
  zaleglosc?: number;          // migawka przełożonych meczów (termin zastępczy)
  sezonObs?: number;           // sezon ostatniej obserwacji (wykrycie nowego sezonu)
  karuzela?: string[];         // zmiany trenerów w innych ligach czekające na zbiorczą wiadomość
}

/** Kontekst żywego stanu — liczony raz na dzień. */
export interface Kontekst {
  s: StanGry; k: Klub; poziom: number; szczebel: Szczebel;
  dzien: number; data: Date; miesiac: number; okres: boolean; dzienTyg: number; dniDoMeczu: number | null;
  rywalId: string | null; uSiebie: boolean;
  miejsce: number; druzyn: number; oczekiwane: number; rozczarowanie: number; // + = gorzej niż wg renomy
  forma: string[]; punktyOst5: number; seria: number; frac: number; // frac = postęp sezonu 0..1
  kasa: number; placeTyg: number; zarzad: number; kibice: number; moraleSr: number;
  kadra: Zawodnik[]; liderzy: Zawodnik[];
}

export interface WynikEtapu {
  tekst?: string;                 // wiadomość do skrzynki
  decyzja?: Omit<Decyzja, "termin" | "ikona"> & { terminDni?: number; ikona?: string };
  dalej?: { etap: string; zaDni: number };
  koniec?: boolean;
  moment?: { tytul: string; opis?: string; waga?: 1 | 2 | 3; ikona?: string }; // wpis do dziennika kariery
  cooldown?: Record<string, number>; // dodatkowe blokady (klucz → dni)
  pamiec?: Record<string, number>;
}
export type Etap = (c: Kontekst, l: Lancuch, r: Rng, opcja?: string) => WynikEtapu;

export interface Szablon {
  id: string; kategoria: Kategoria; ikona: string;
  /** Waga w losowaniu wg żywego stanu (0 = warunki niespełnione). */
  waga: (c: Kontekst) => number;
  cooldownDni: number;  // ten sam szablon
  ciezar: number;       // ile napięcia dodaje (1–30)
  /** Wybór bohaterów i danych łańcucha; null = brak sensownej obsady. */
  obsada: (c: Kontekst, r: Rng) => Record<string, string | number> | null;
  etapy: Record<string, Etap> & { start: Etap };
  swiat?: boolean; // wydarzenie świata (osobna, niższa pula; nie blokuje dramatów klubu)
}
