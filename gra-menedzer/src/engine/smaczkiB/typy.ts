// Smaczki zawodnika, część B (łatka 2.0.6, punkty 16–30) — typy. Liść: importuje tylko typy.
// JEDEN moduł dla obu trybów: kariera menedżera (kadra i akademia klubu gracza) i kariera zawodnika (postać gracza).
// Stan: StanGry.smaczkiB (leniwy). Różni się tylko to, kto decyduje (`decydujeGracz` z engine/rozglos).
import type { Uprawnienie, KursWToku } from "../koniecKariery/typy";

export interface WpisB { d: number; data: string; ikona: string; tekst: string; waga: 1 | 2 | 3; punkt: number }

/** 16 — obóz klubu z perspektywy zawodnika. */
export interface ObozZawodnika { klucz: string; miasto: string; obiekt: string; wspollokator?: string; dzien: number; dni: number; integracja: number; kary: number; wydarzenia: string[] }
export interface ArchiwumObozu { sezon: number; rodzaj: string; miasto: string; wspollokator?: string; integracja: number; kary: number; wydarzenia: string[] }

/** 17 — trener personalny. */
export type SpecTrenera = "motoryka" | "szybkosc" | "technika" | "prewencja" | "bramkarz" | "mentalny";
export interface TrenerPersonalny { imie: string; nazwisko: string; spec: SpecTrenera; jakosc: number; koszt: number; od: number; sesjeTydz: number; sesje: number; zgodaKlubu: boolean; uwagi: number }
export interface OfertaTrenera { imie: string; nazwisko: string; spec: SpecTrenera; jakosc: number; koszt: number; miasto: string }

/** 20 — podatki i składki. */
export type FormaRozliczenia = "brak" | "zlecenie" | "etat" | "dzialalnosc";
export interface RokPodatkowy { rok: number; brutto: number; zus: number; zdrowotna: number; zaliczki: number; pitNalezny: number; netto: number; forma: FormaRozliczenia; rozliczony?: boolean; wynik?: number }
export interface StanPodatkow { forma: FormaRozliczenia; klucz: string; miesiac: string; bruttoMies: number; lata: RokPodatkowy[]; ostatniMiesiac?: { mies: string; brutto: number; zus: number; zdrowotna: number; zaliczka: number; netto: number } }

/** 21 — kadra wojewódzka (reprezentacja ZPN). */
export interface KadraWoj { kat: string; zpn: string; powolania: number; mecze: number; gole: number; turnieje: string[]; ostatnie?: string; obserwacja: number }

/** 22 — sprawy dyscyplinarne zawodnika. */
export interface SprawaDysc { d: number; data: string; rodzaj: "ostrzezenie" | "pauza" | "orzeczenie" | "odwolanie" | "karaWewn" | "wezwanie"; tekst: string; kwota?: number }

/** 23 — testy wydolnościowe (archiwum zawodnika). */
export interface TestB { sezon: number; rodzaj: string; beep: string; poziom: number; mas: number; vo2Leger: number; yoyo: number; vo2: number; sprint30: number; cmj: number; tluszcz: number; ocena: string; norma: string; retest?: { yoyo: number; zmiana: number }; dzien?: number }

/** 24 — wyjazd na mecz. */
export interface WyjazdB { data: string; rywal: string; km: number; godz: number; transport: string; nocleg: boolean; posilek: string; miejsce: string; zmeczenie: number }

/** 27 — lokalny sponsor osobisty (fikcyjne firmy). */
export type BranzaLokalna = "piekarnia" | "warsztat" | "silownia" | "restauracja" | "sklepSportowy" | "fizjoterapia" | "myjnia" | "kwiaciarnia";
export interface UmowaLokalna { id: string; firma: string; branza: BranzaLokalna; wlasciciel: string; miesiecznie: number; barter: string; obowiazek: string; od: number; do: number; wpisy: number; naruszenia: number; zablokowana?: string }

/** 28 — rytuał / przesąd. */
export interface Rytual { id: string; wiara: number; od: number; zlamane: number; wykonane: number }

/** 29 — konflikt w szatni. */
export interface KonfliktB { id: string; d: number; z: string; z2: string; powod: string; status: "otwarty" | "zazegnany" | "kara"; kara?: number }

/** 30 — po 35. */
export type OpcjaPo35 = "oldboje" | "futsal" | "plaza" | "dzieci" | "praca";
export interface Po35 { oferty: OpcjaPo35[]; wybrane: OpcjaPo35[]; grupaDzieci?: { kat: string; dzieci: number; od: number; treningi: number }; oldbojeMecze: number }

export interface OsobaB {
  zid: string;
  log: WpisB[]; nowe: number;
  swieta: string[];                       // 19: obchodzone dni (klucz rok|kod)
  przerwa?: { sezon: number; plan: "rozpiska" | "odpoczynek" | "futsal" | "aktywny"; ustalona: boolean };
  oboz?: ObozZawodnika; obozy: ArchiwumObozu[];
  trener?: TrenerPersonalny; ofertyTrenera: OfertaTrenera[]; historiaTrenerow: { nazwa: string; spec: SpecTrenera; od: number; do: number; sesje: number }[];
  kurs?: KursWToku & { nieob: number; zjazdy: number; ext?: number }; uprawnienia: Uprawnienie[];
  podatki?: StanPodatkow;
  kadraWoj?: KadraWoj;
  dysc: { sprawy: SprawaDysc[]; zolte: number; pauza: number; czerwone: number; orzeczenia: string[] };
  testy: TestB[];
  wyjazdy: WyjazdB[]; miejsceAutokar?: string;
  sponsorzy: UmowaLokalna[]; ofertySponsorow: UmowaLokalna[];
  rytualy: Rytual[];
  konflikty: KonfliktB[];
  po35?: Po35;
  zalegl?: number;                        // 26: migawka zaległych meczów klubu
  mk?: number;
  punkty?: Record<string, number>;        // licznik wpisów per punkt (16–31) — statystyka i testy                            // 28: licznik meczów kariery przy ostatnim rozliczeniu rytuałów
}

export interface StanSmaczkowB { v: 1; ostatniDzien?: string; osoby: Record<string, OsobaB>; n: number; kasaDruzyny: Record<string, { saldo: number; wplywy: { d: number; tekst: string; kwota: number }[] }>; grupy?: { d: number; klubId: string; grupy: { nazwa: string; czlonkowie: string[]; lider?: string }[] } }
