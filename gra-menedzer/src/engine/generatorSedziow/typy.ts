// Generator sędziów — typy wspólne.
import type { KodZpn } from "../zpn";

/** Klasa (uprawnienia) sędziego kolegium wojewódzkiego ZPN. „3liga” = sędzia III ligi (lista KS PZPN, kandydat szczebla centralnego). */
export type KlasaSedziego = "3liga" | "4liga" | "okregowa" | "A" | "B";
export const KLASY: KlasaSedziego[] = ["3liga", "4liga", "okregowa", "A", "B"]; // od najwyższej
export const NAZWA_KLASY: Record<KlasaSedziego, string> = { "3liga": "III liga", "4liga": "IV liga", okregowa: "klasa okręgowa", A: "klasa A", B: "klasa B" };
export const DOP_KLASY: Record<KlasaSedziego, string> = { "3liga": "III ligi", "4liga": "IV ligi", okregowa: "klasy okręgowej", A: "klasy A", B: "klasy B" };

/** Styl prowadzenia zawodów (0..1) — z DNA osoby; stały, z wolno zmieniającą się formą. */
export interface StylSedziego {
  surowosc: number;      // skłonność do kartek (0 = „pozwala grać”, 1 = „kartkowy”)
  konsekwencja: number;  // powtarzalność decyzji (mecz do meczu i w meczu)
  przepuszczanie: number;// korzyść i gra kontaktowa (1 = puszcza grę, mało gwizdków)
  odpornosc: number;     // odporność na presję trybun / ławek / stawki
  pozycja: number;       // ustawianie się (blisko akcji vs z dystansu)
  komunikacja: number;   // rozmowa z zawodnikami (1 = tłumaczy, uspokaja; 0 = gwizdek i gest)
  kondycja: number;      // przygotowanie fizyczne (testy kondycyjne, końcówki meczów)
}

/** Sędzia generowany (kolegium ZPN). Pola imie/nazwisko/dna — wymagane przez zapewnijDna (unikalne DNA osoby). */
export interface SedziaGen {
  id: string;
  imie: string; nazwisko: string; dna: number; plec: "M" | "K";
  rokUr: number;
  okreg: string;            // kolegium (podokręg) — siedziba
  klasa: KlasaSedziego;
  rola: "glowny" | "asystent";
  odSezonu: number;         // pierwszy sezon w klasie
  debiut: number;           // rok ukończenia kursu sędziowskiego
  /** bieżący sezon: [suma ocen, liczba ocen] z meczów obserwowanych (Twoje mecze — realnie; reszta liczona przy rozliczeniu) */
  oc?: [number, number];
  /** historia: sezon, klasa, średnia ocen, mecze, decyzja kolegium */
  hist?: { s: number; k: KlasaSedziego; sr: number; m: number; d: "awans" | "spadek" | "utrzymanie" | "centralny" | "koniec" }[];
  koniec?: number;          // sezon zakończenia kariery (emerytura / awans do grupy centralnej)
  obserwator?: boolean;     // po karierze — obserwator kolegium
  lam?: number;             // sezon, w którym wykorzystano ocenę „łamaną” (8,2 zamiast 7,9 — raz w sezonie)
  wzrost?: number; waga?: number; // budowa ciała (engine/budowaGra.ts; sędziowie wysportowani — testy kondycyjne)
  /** PRAWDZIWY sędzia z publicznej listy kolegium ZPN 2026/27 (indeks źródła w data/sedziowieZpnRealni.ts ZRODLA_ZPN).
   *  Klasa wg listy — gra nie przypisuje mu błędów ani spadków (jak realnym z list KS PZPN); rok urodzenia — modelowy (DNA). */
  real?: number;
  /** Szczebel z listy kolegium (np. „V liga”, „kadet 2026”) — do wizytówki. */
  szczebel?: string;
  /** Zawieszenie / odsunięcie od obsad decyzją kolegium (kary.ts) — do kolejki k sezonu s (wyłącznie sędziowie generowani). */
  zawieszonyDo?: { s: number; k: number; powod: string };
}

export interface MeczSedziego {
  sezon: number; kolejka: number; glowny: string; rywal: string; ocena?: number; wynik: "W" | "R" | "P"; zolte: number; czerwone: number; karne: number;
  /** klucz meczu `${dom}-${gosc}` (widok meczu) i karta obserwatora (historia; do skrzynki trafia tylko ocena skrajna / kontrowersja) */
  mecz?: string; etykieta?: string; uwagi?: string[]; obserwator?: string; var?: number;
  /** mecz bez obserwatora kolegium (obserwacje.ts) */
  bezObs?: boolean;
}

export interface KadraSedziow {
  wersja: 1;
  zpn: KodZpn;
  ziarno: number;
  licznik: number;
  osoby: Record<string, SedziaGen>;
  /** Mecze Twojej drużyny z obsadą (rotacja + bilans z sędzią). */
  moje: MeczSedziego[];
  /** Ostatnie rozliczenie sezonu (komunikat kolegium). */
  rozliczono?: number;
  /** Sezon, w którym ogłoszono klasyfikację po rundzie i nabór na kurs (smaczki.ts). */
  runda?: number;
  komunikat?: { sezon: number; awanse: string[]; spadki: string[]; koniec: string[]; nowi: number };
  /** Wersja wstrzykniętych prawdziwych list kolegium ZPN (realniZpn.ts) — brak = jeszcze nie wstrzyknięto (stare zapisy). */
  realni?: string;
  /** Znacznik czasu ostatnio ogłoszonych delegacji polskich sędziów UEFA (uefa.ts). */
  uefaDo?: number;
  /** Kary dyscyplinarne za krytykę sędziów (kary.ts). */
  kary?: { sezon: number; kolejka: number; kto: string; kara: string; kwota?: number; podstawa: string }[];
}

/** Profil sędziego na konkretny mecz — mnożniki silnika (średnio ≈ 1, więc kalibracja ligowa się nie rozjeżdża). */
export interface ProfilMeczowy {
  kartki: number;      // mnożnik szansy kartki (obie drużyny)
  dom: number; gosc: number; // presja: gospodarze/goście (średnia = 1)
  karne: number;       // mnożnik szansy rzutu karnego
  faule: number;       // mnożnik odgwizdanych fauli (przepuszczanie gry)
  korzysc: number;     // szansa (0..1), że przy faulu sędzia stosuje korzyść — do relacji
  forma: number;       // −1..1 (dyspozycja dnia)
  styl: "łagodny" | "normalny" | "surowy";
}

/** Osoba w obsadzie (realna albo generowana) z DNA i stylem. */
export interface OsobaObsady { klucz: string; imie: string; nazwisko: string; dna: number; plec: "M" | "K"; real: boolean; styl: StylSedziego; gen?: SedziaGen;
  /** pkt 42 (P5/P8): id twarzy z wzoru (parametry ze skanera zdjęcia na wolnej licencji — samego zdjęcia w grze nie ma; data/twarzeRealne); brak / null — twarz generowana z `dna` */ twarzZdjecieId?: string | null }
