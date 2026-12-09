// Zlecenia skautingowe (#1157 B, #1158): typy wspólne. Stan zleceń obserwacji: s.personel.obserwacje (generatorSztabu);
// dodatek do raportu: RaportSkauta.zl (engine/types.ts) — stare raporty bez dodatku dalej działają (gwiazdki liczone z przedziałów).

/** Rekomendacja skauta — pięć szczebli, zawsze względem NASZEJ kadry i ligi. */
export type Rekomendacja = "wyraźne wzmocnienie" | "wzmocnienie" | "poziom składu" | "rezerwa" | "nie dla nas";
export const REKOMENDACJE: Rekomendacja[] = ["wyraźne wzmocnienie", "wzmocnienie", "poziom składu", "rezerwa", "nie dla nas"];

/** Ocena gwiazdkowa (co pół gwiazdki, 0,5–5): środek oraz widełki wynikające z niepewności raportu. */
export interface OcenaGwiazdek {
  teraz: number; terazMin: number; terazMax: number;
  potencjal: number; potMin: number; potMax: number;
  rekomendacja: Rekomendacja;
  /** pewność raportu 0–100 (szerokość przedziałów, liczba obejrzanych meczów, jakość skauta) */
  pewnosc: number;
  /** z kim porównano: „podstawowy obrońca”, „rezerwowy” itd. */ odniesienie: string;
}

/** Zlecenie obserwacji konkretnego zawodnika (#1158). */
export interface ZlecenieObserwacji {
  id: string; zId: string;
  /** kto obserwuje: id osoby z personelu, id skauta sieci albo „sztab” (etat Klub.sztab.skaut) */
  skautId: string; skaut: string; lvl: number;
  od: number; dzienDo: number; mecze: number; koszt: number;
  zasieg: "region" | "polska" | "zagranica";
  priorytet: "zwykly" | "pilny";
}

/** Dopasowanie taktyczne do NASZEJ formacji (generatorTaktyki: role AUTO asystenta). */
export interface DopasowanieTaktyczne { slot: string; rola: string; proc: number; vsObecny?: string }

/** Część raportu dopisywana przez zlecenia (obserwacja indywidualna i wyszukiwanie). */
export interface DodatekRaportu {
  skaut?: string; mecze: number; dni?: number;
  dopasowanie?: DopasowanieTaktyczne;
  charakter: string[];
  koszty: { kwota: number; pensja: number; agent: number; klauzula?: number; wypozyczenie?: number; ekwiwalent?: number };
  ryzyka: string[];
  smaczki: string[];
  /** źródło: własny skaut, wyszukiwanie, agent (podejrzanie entuzjastyczny raport), cynk */
  zrodlo: "obserwacja" | "wyszukiwanie" | "agent" | "cynk";
  /** fałszywy trop — wiemy o tym dopiero po kolejnej obserwacji */ zawyzony?: boolean;
}

/** Status prawno-rynkowy w zleceniu wyszukiwania. */
export type StatusWyszukiwania = "dowolny" | "wolny" | "wypozyczenie" | "doKwoty" | "klauzula";
