// Typy generatora treningów.
import type { Cwiczenie } from "../treningLive";
import type { KluczUm } from "../umiejetnosci";
import type { Intensywnosc, Trening } from "../types";

/** Charakter klubu: zawodowy (Ekstraklasa–II liga), półzawodowy (III–IV liga), amatorski (okręgówka i niżej). */
export type Szczebel = "pro" | "polpro" | "amator";

export type KodPogody = "slonce" | "pochmurno" | "wiatr" | "deszcz" | "ulewa" | "snieg" | "mroz" | "mgla" | "upal";
export interface PogodaDnia { kod: KodPogody; nazwa: string; ikona: string; temp: number; opad: number; wiatr: number }

export type KodBoiska = "dobry" | "twardy" | "grzaski" | "zalany" | "zasniezony" | "zmrozony";
export interface StanBoiska { kod: KodBoiska; opis: string }

export type KodMiejsca = "baza" | "stadion" | "boczne" | "sztuczne" | "hala" | "orlik" | "sala" | "silownia" | "wideo" | "odnowa";
export interface Miejsce { kod: KodMiejsca; nazwa: string; nawierzchnia: "naturalna" | "sztuczna" | "podgrzewana" | "parkiet" | "brak"; maly?: boolean }

export type Kategoria = "rozgrzewka" | "technika" | "posiadanie" | "male_gry" | "duze_gry" | "taktyka" | "finalizacja" | "sfg" | "motoryka"
  | "silownia" | "bramkarze" | "wyciszenie" | "wideo" | "odnowa" | "prewencja";

/** Jeden blok zajęć (ćwiczenie z parametrami). */
export interface Blok {
  rodzina: string;          // id rodziny ćwiczeń (katalog)
  kat: Kategoria;
  nazwa: string;            // pełna nazwa z parametrami („Gra 5 na 5 + 2 jokerów na polu 35×28 m, max 2 kontakty”)
  cel: string;              // cel szkoleniowy
  min: number;              // czas trwania
  rpe: number;              // intensywność 1–10 (skala Borga)
  anim: Cwiczenie | null;   // animacja w treningu na żywo (3D)
  um: Partial<Record<KluczUm, number>>; // umiejętności rozwijane mocniej (wagi)
  grupa?: "wszyscy" | "bramkarze" | "grajacy" | "rezerwowi";
}

export type TypSesji = "boisko" | "silownia" | "wideo" | "odnowa" | "sala";
export interface Sesja {
  pora: "rano" | "poludnie" | "popoludnie" | "wieczor";
  godz: string;
  typ: TypSesji;
  miejsce: Miejsce;
  bloki: Blok[];
  min: number;
  /** obciążenie sesji (sRPE/100: minuty × RPE) */
  obc: number;
  /** udział sesji w tygodniowym rozwoju (0–1) */
  udzial: number;
  /** względna waga ryzyka urazu (boisko ≈ 1, siłownia ≈ 0,35, wideo 0) */
  ryzyko: number;
}

export interface Nieobecnosc { id: string; powod: string }
export interface Spoznienie { id: string; powod: string; min: number }

/** Plan jednego dnia treningowego (deterministyczny z ziarna i stanu gry). */
export interface DzienTreningu {
  klucz: string;            // rrrr-mm-dd
  szczebel: Szczebel;
  md: number | null;        // dni do najbliższego meczu (MD-x)
  mdPo: number | null;      // dni od ostatniego meczu (MD+x)
  jednostka?: import("./stan").KodJednostki; // jednostka z planu tygodnia trenera (brak = mikrocykl sztabu)
  faza: string;             // opis dnia mikrocyklu
  pogoda: PogodaDnia;
  boisko: StanBoiska;
  ciemno: boolean;
  przeniesienie?: string;   // dlaczego zajęcia odbyły się gdzie indziej
  fokus: Trening;
  intens: Intensywnosc;
  sesje: Sesja[];
  obecni: string[];
  nieobecni: Nieobecnosc[];
  spoznieni: Spoznienie[];
  rehabilitacja: string[];  // zawodnicy po urazie: etap powrotu
  sredniaObecnosc: number;  // oczekiwana frekwencja zdrowych (normalizacja rozwoju)
  /** udział całego dnia w tygodniowym treningu (0–1) */
  udzial: number;
  brakZajec?: string;       // np. „zawodnicy w pracy — trening w czwartek o 19:00”
  uwagi: string[];
}

/** Mała pamięć treningów w zapisie gry (konflikty — ciągłość „znów się starli”, licznik wyróżnień). */
export interface PamiecTreningu {
  v: 1;
  konf: { a: string; b: string; d: string; st: number }[];
  wyr: Record<string, number>;
}
