// Typy generatora kibiców i opraw.
import type { Oprawa, PokazOprawy, RodzajOprawy, UkladBarw } from "../oprawy";
import type { KsztaltMotywu, Motyw } from "./tozsamosc";
import type { WielkaScena } from "./scena";

export type TypOkazji = "derby" | "jubileusz" | "awans" | "pozegnanie_legendy" | "start_sezonu" | "koniec_sezonu" | "zgoda" | "wielki_mecz" | "puchar" | "pamiec" | "mistrzostwo" | "utrzymanie" | "prezentacja";
export interface Okazja { typ: TypOkazji; opis: string; waga: number; legenda?: { imie: string; nazwisko: string; numer?: number; mecze?: number; sezony?: number; kapitan?: boolean; /** z czego gra liczy wygląd tej osoby */ osoba?: { dna?: number; realna?: boolean; wiek: number; kraj?: string } }; lat?: number; rywal?: string; liga?: string }

/** Relacja kibicowska dwóch klubów na tym meczu. */
export interface RelacjaMeczu { typ: "zgoda" | "uklad" | "kosa" | "derby" | "neutralna"; nazwa?: string; napiecie: number /* 0–1 */; wspolnyDoping: boolean; dynamiczna?: boolean }

// ——— format opraw dla renderera 3D (wersja 1) ———
/** Warstwa płótna (od tła do wierzchu). Współrzędne względne 0–1 (x od lewej, y od góry), rozmiar względem wysokości płótna. */
export type WarstwaOprawy =
  | { typ: "tlo"; uklad: UkladBarw; kolory: string[] }
  | { typ: "motyw"; ksztalt: KsztaltMotywu; emoji: string; opis: string; x: number; y: number; rozmiar: number; kolor: string; obrys?: string }
  | { typ: "herb"; x: number; y: number; rozmiar: number }
  | { typ: "napis"; tekst: string; x: number; y: number; wys: number; kolor: string; tlo?: string; czcionka: "blok" | "gotyk" | "pismo" | "szablon" }
  | { typ: "liczba"; tekst: string; x: number; y: number; wys: number; kolor: string; obrys?: string }
  | { typ: "kartony"; kolumny: number; wiersze: number; wzor: "pasy" | "polowy" | "napis" | "herb" | "szachownica" | "serce" | "liczba"; kolory: string[]; tekst?: string; /** kadra: układ dwóch pól pod napisem (wzoryKadry); litery w odwrotnym kolorze */ pole?: number }
  | { typ: "folie"; kolory: string[]; blysk: number }
  | { typ: "flagi"; ile: number; kolory: string[]; machanie: number }
  | { typ: "szaliki"; kolory: string[]; uklad: "rozpiete" | "kreci" | "w_gorze" };
export interface PirotechnikaOprawy { race: number; stroboskopy: boolean; dym?: string /* kolor świec dymnych */; /** 2.4.0: ile wystrzałów nad trybuną */ fajerwerki?: number; /** co po czym, już po zwinięciu płótna */ kolej?: ("fajerwerki" | "dym" | "race")[]; /** minuty przerwy w grze przez dym */ przerwa?: number; moment: "start" | "koniec" | "w_trakcie"; czas: number /* s */ }
export interface OprawaRender {
  wersja: 1;
  /** Gdzie wisi: młyn gospodarzy (cała szerokość / środek), klatka gości, dwupoziomowa (sektorówka nad, transparent pod). */
  miejsce: "mlyn" | "mlyn_srodek" | "klatka" | "cala_trybuna";
  szer: number; wys: number; // metry (sugestia dla renderera; dopasuj do obrysu trybuny)
  warstwy: WarstwaOprawy[];
  pasDolny?: { tekst: string; kolor: string; tlo: string }; // malowany transparent pod sektorówką / kartoniadą
  /** paczka P2: rząd szalików (barwy klubów) nad pasem dolnym — wędrująca oprawa „Do boju Polsko” */ szalikiPas?: string[];
  pirotechnika?: PirotechnikaOprawy;
  /** Jak oprawa się „dzieje”: rozwinięcie sektorówki od dołu, podniesienie kartonów, falowanie folii. */
  animacja: "rozwin_od_dolu" | "podnies" | "faluj" | "machaj" | "statyczna";
  /** 2.2.0: styl malowania płachty (0–6) i inne znaki klubu w tej samej scenie */ scena?: { styl: number; /** 2.4.0: jeden obraz z wielu postaci */ wielka?: WielkaScena; /** krótka nazwa klubu */ klub?: string; tow: { ksztalt: KsztaltMotywu; opis: string }[]; /** kadra: układ płachty z orłem i jego poza (wzoryKadry) */ uklad?: string; poza?: number; /** kadra: układ bieli i czerwieni oraz pismo */ flaga?: { pole: number; odwrotnie: boolean; pismo: number; obrys: boolean } };
  czas: number; // ile sekund widoczna
  podpis: string; // unikalny podpis (pamięć: każda oprawa inna)
}
/** Oprawa z generatora — zgodna z dotychczasowym typem `Oprawa` (renderer czyta stare pola), plus pełny opis dla 3D. */
export interface OprawaGen extends Oprawa {
  render: OprawaRender;
  okazje: TypOkazji[];
  docinka?: boolean; // hasło sportowej rywalizacji na derbach (od łatki 1.10 tylko neutralne/pozytywne)
  pasDolny?: string;
  motywy: Motyw[];
  /** łatka 1.10: hasz projektu — strażnik unikalności w całej grze (s.trybunyKibicow.hasze) */
  hasz?: string;
  /** łatka 1.10: skala od małej (transparent klasy C) do wielkiej (Ekstraklasa, derby, puchary) */
  skala?: "mała" | "średnia" | "duża" | "wielka";
  /** łatka 1.10: elementy oprawy (sektorówka, kartoniada, transparent, flagi, sztandary, pirotechnika) */
  elementy?: string[];
}
export type PokazOprawyGen = PokazOprawy & { o: OprawaGen };

export interface Atmosfera {
  glosnosc: number; // 0–100
  nastroj: "swieto" | "euforia" | "wsparcie" | "nerwy" | "zniecierpliwienie" | "gwizdy" | "protest" | "cisza" | "piknik" | "przyjazn";
  wypelnienie: number; // 0–1
  napiecie: number; // 0–1 (relacja, derby, stawka)
  atutDopingu: number; // ±0.1 — wpływ trybun na momentum (do ewentualnego użycia przez silnik)
  czynniki: string[];
  opis: string;
}
export interface Wyjazd {
  liczba: number; odleglosc: number; transport: "pieszo" | "auta" | "busy" | "autokary" | "pociag_specjalny" | "pociag_rejsowy";
  eskorta: boolean; zakaz?: string; /** KM1: miejscowości, z których jadą kibice */ skad?: string[]; wsparcieZgody?: string[]; opis: string; czynniki: string[];
}
export interface WpisKibicow { min: number; sektor: "gospodarzy" | "gosci" | "oba"; tekst: string; rodzaj: "oprawa" | "doping" | "przyspiewka" | "atmosfera" | "wyjazd" | "pogoda" | "relacja" | "po_meczu" | "reakcja"; transparent?: string }
