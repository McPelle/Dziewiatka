// Generator taktyki — typy wspólne (liść: bez importów silnika poza typami).
import type { Nastawienie, PozycjaSzczegolowa } from "../types";

/** Zadanie zawodnika w roli (jak w FM): obrona / wsparcie / atak. */
export type Zadanie = "obrona" | "wsparcie" | "atak";
/** Zakres decyzji asystenta: tylko jedenastka (dawne „Auto skład”) albo wszystko (formacja, role, instrukcje, SFG, ławka). */
export type ZakresAuto = "sklad" | "wszystko";

/** Obsada jednego miejsca w jedenastce. */
export interface MiejsceXI {
  slot: PozycjaSzczegolowa;   // pozycja szczegółowa slotu formacji
  slotId: string;             // id slotu siatki (BR, DL, S1…)
  id: string;                 // zawodnik
  rola: string;               // kod roli (data/role.ts)
  zadanie: Zadanie;
  dopas: number;              // dopasowanie do slotu 0–1
  ocena: number;              // ocena tygodnia (forma, kondycja, morale, trening)
}

/** Ustawienia przy rzutach rożnych i wolnych (obrona i atak). */
export interface ObsadaSfg {
  karne: string[];               // kolejność wykonawców karnych (1., 2., 3.)
  wolneStrzal?: string;          // bezpośrednie rzuty wolne
  wolneDosr?: string;            // wolne z boku (dośrodkowanie)
  rozneLewa?: string;            // rożne z lewej strony
  rozneP?: string;               // rożne z prawej strony
  rozneStyl: "dokrecane" | "wykrecane" | "mieszane"; // dośrodkowania do bramki / od bramki
  obronaRoznych: "strefowe" | "indywidualne" | "mieszane";
  slupekBliski?: string;          // zawodnik przy bliższym słupku (brak = nikt)
  slupekDaleki?: string;          // przy dalszym słupku
  strefa: string[];              // strefa 6 m (najlepsi w powietrzu)
  naKontre?: string;             // kto zostaje na połowie rywala przy rożnych rywala
  doPolaKarnego: string[];       // w ataku: idą na główki
  asekuracja: string[];          // w ataku: zostają za piłką (kontra rywala)
  mur: "maly" | "normalny" | "duzy";
  wrzutAutu?: string;            // długi wyrzut z autu (siła)
}

/** Analiza najbliższego rywala. */
export interface AnalizaRywala {
  klubId: string;
  nazwa: string;
  formacja: string;
  uSiebie: boolean;
  derby: string | null;
  puchar: boolean;
  silaWzgl: number;                      // (nasza siła − jego) w pkt OVR; 0, gdy bezKadry
  bezKadry?: boolean;                    // jedna ze stron bez kadry w świecie gry — porównania sił i powietrza nie ma z czego liczyć
  gwiazda?: string;                      // najgroźniejszy zawodnik
  slabaStrona?: "lewa" | "prawa";        // JEGO słabsza flanka (my atakujemy tą stroną — po naszej prawej, gdy jego lewa)
  slabyWPowietrzu: boolean;
  wolniObroncy: boolean;
  slabyBramkarz: boolean;
  wysokiPressing: boolean;               // rywal gra wysoko (np. 3 napastników)
  styl: string;                          // opis stylu po polsku
}

export interface InstrukcjaRywal { kod: string; tekst: string }

/** Plan asystenta (wynik generatora) — czysty opis; zastosowanie: `zastosujPlan`. */
export interface PlanAsystenta {
  formacja: string;
  rankingFormacji: { nazwa: string; wynik: number; zgranie: number; powod: string }[];
  xi: MiejsceXI[];
  lawka: string[];
  nastawienie: Nastawienie;
  instrukcje: {
    pressing: "niski" | "sredni" | "wysoki"; liniaPressingu: "niska" | "srednia" | "wysoka";
    liniaObrony: "niska" | "normalna" | "wysoka"; pulapka: boolean; szerokosc: "waska" | "normalna" | "szeroka";
    tempo: "wolne" | "normalne" | "szybkie"; rozegranie: "krotkie" | "mieszane" | "dlugie" | "bezposrednie";
    kanal: "skrzydla" | "mieszany" | "srodek"; kontry: boolean; przejscie: "kontra" | "mieszane" | "utrzymanie";
    wznowienie: "krotko" | "mieszane" | "dlugo" | "szybko"; krycie: "strefowe" | "za_czlowiekiem";
  };
  instrukcjeZaw: Record<string, string[]>;
  kryjNaj?: { cel: string; kryjacy: string };
  sfg: ObsadaSfg;
  kapitanowie: string[];                 // hierarchia (kapitan, wice, 3.)
  opaska: string | null;                 // kto wyprowadzi drużynę z opaską (najwyższy w hierarchii w XI)
  rywal?: AnalizaRywala;
  instrukcjeRywal: InstrukcjaRywal[];
  planZmian: { minuta: number; schodzi: string; wchodzi: string; powod: string }[];
  plany: { prowadzimy?: { nastawienie: Nastawienie; odMinuty: number; graNaCzas?: boolean }; przegrywamy?: { nastawienie: Nastawienie; odMinuty: number; tempo?: "szybkie" } };
  przepisy: string[];                    // przepisy meczu (młodzieżowiec, zmiany, ławka, limit spoza UE)
  raport: string[];                      // uzasadnienie po polsku (zdania)
  uwagi: string[];                       // ostrzeżenia (kartki, przeciążenia, braki)
  poprawny: boolean;
  bledy: string[];
  /** tryb asystenta, który ułożył plan (auto, najmocniejszy, rotacja…) */ tryb?: import("./tryby").TrybAsystenta;
  /** rodzaj meczu: liga, puchar, UEFA, reprezentacja */ rodzaj?: import("./kontekst").RodzajMeczu;
  /** kontekst meczu: waga, następny mecz, pogoda, boisko, raport skauta */ kontekst?: import("./kontekst").KontekstMeczu;
  /** odprawa przedmeczowa (z listą zmian względem poprzedniego ustawienia) */ odprawa?: import("./odprawa").Odprawa;
}

/** Stan generatora w zapisie (s.taktyka.asystent — opcjonalne, stare zapisy bez migracji). */
export interface StanAsystenta {
  zakres?: ZakresAuto;
  zadania?: Record<string, Zadanie>;
  sfg?: ObsadaSfg;
  rywal?: AnalizaRywala;
  instrukcjeRywal?: InstrukcjaRywal[];
  raport?: string[];
  uwagi?: string[];
  przepisy?: string[];
  planZmian?: PlanAsystenta["planZmian"];
  ranking?: PlanAsystenta["rankingFormacji"];
  klucz?: string;                        // sezon-kolejka ostatniego planu
  tygodnieWFormacji?: number;            // ile kolejek z rzędu ta sama formacja (stabilność)
  tryb?: import("./tryby").TrybAsystenta; // wybrany tryb AUTO (brak = „auto”)
  odprawa?: import("./odprawa").Odprawa;  // ostatnia odprawa przedmeczowa
  rodzaj?: import("./kontekst").RodzajMeczu;
}

/** Opis formacji w katalogu generatora. */
export interface OpisFormacji {
  nazwa: string;
  rodzina: string;          // np. „czwórka z tyłu”
  opis: string;             // jedno zdanie po polsku
  styl: ("posiadanie" | "kontra" | "pressing" | "skrzydla" | "srodek" | "obrona" | "dlugie")[];
  wariant?: boolean;        // wariant generatora (rejestrowany niewyliczalnie — AI go nie losuje)
}
