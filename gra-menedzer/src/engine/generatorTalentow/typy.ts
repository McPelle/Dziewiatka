// Typy generatora talentów i akademii. Zapis celowo MAŁY (kotwica ~60–120 bajtów na juniora): cała historia sprzed gry,
// cechy mentalne i opisy powstają deterministycznie z ziarna (DNA), kotwicy i żywego stanu gry przy wyświetleniu.
import type { PozycjaSzczegolowa } from "../types";

/** Profil rozwoju: w = wczesny (fizycznie wyprzedza rówieśników, potem go doganiają), n = typowy, p = późny („późny rozwój”). */
export type ProfilRozwoju = "w" | "n" | "p";

/** Kanał, którym chłopak trafił do piłki / akademii. */
export type KanalTalentu =
  | "orlik"     // zajęcia i granie na szkolnym/gminnym orliku
  | "uks"       // uczniowski klub sportowy przy szkole
  | "szkola"    // klasa sportowa / polecenie nauczyciela WF
  | "wies"      // wiejski LKS, dowożony przez rodziców
  | "turniej"   // wypatrzony na turnieju (halowym, gminnym, szkolnym)
  | "polecenie" // polecony przez trenera szkolnego / innego klubu
  | "brat"      // przyszedł za starszym bratem / ojcem
  | "nabor"     // dzień otwarty / nabór do akademii
  | "skaut";    // sieć skautów klubu

/** Wydarzenie z kariery juniora w trakcie gry: [sezon, kod, argument]. */
export type WpisTalentu = [number, string, string?];

/** Kotwica talentu zapisywana na zawodniku (`z.tal`). */
export interface KotwicaTalentu {
  x: number;              // ziarno (z DNA osoby albo z wirtualnego rocznika)
  r: number;              // rocznik (rok urodzenia)
  w0: number;             // wiek w chwili wejścia do świata gry
  s0: number;             // sezon wejścia
  rw: ProfilRozwoju;      // profil rozwoju
  k: KanalTalentu;        // kanał
  m?: string;             // miejscowość rodzinna (realna, z regionu klubu)
  sz?: string;            // pierwsza szkoła / UKS / LKS (nazwa)
  kl?: string;            // klub/akademia, do której trafił (nazwa)
  pr?: 1;                 // „perełka” — rzadki, wyjątkowy talent
  zp?: [PozycjaSzczegolowa, number]; // przewidywana zmiana pozycji: [nowa pozycja, wiek]
  e?: WpisTalentu[];      // wydarzenia w trakcie gry (max ~10)
}

/** Stan globalny generatora (w `s.talenty`). Tylko liczniki materializacji wirtualnych roczników klubu gracza. */
export interface StanTalentow {
  /** `${klubId}|${rocznik}` → ilu chłopców z wirtualnego rocznika trafiło już do świata gry. */
  w: Record<string, number>;
  /** Ostatni tydzień (nr dnia/7), w którym generator wysłał komunikat o turnieju/poleceniu — żeby nie spamować. */
  t?: number;
  /** Sezon ostatniej plotki o perełce z regionu. */
  pl?: number;
}

/** Wirtualny chłopiec z rocznika akademii (jeszcze nie istnieje jako Zawodnik). */
export interface DzieckoRocznika {
  i: number;              // indeks w roczniku
  x: number;              // ziarno
  imie: string;
  nazwisko: string;
  poz: import("../types").Pozycja;
  rw: ProfilRozwoju;
  k: KanalTalentu;
  m: string;
  sz: string;
  iskra: number;          // 0..1 — „iskra” talentu (rozkład zbliżony do normalnego)
  pr: boolean;            // perełka
}

/** Kategoria wiekowa PZPN. */
export interface KategoriaWiekowa {
  u: number;              // U-x (wiek osiągany w roku kalendarzowym rundy wiosennej)
  kod: string;            // A1, A2, B1 … G
  nazwa: string;          // „Junior starszy”, „Trampkarz”…
  grupa: string;          // „juniorzy starsi”, „trampkarze”… (liczba mnoga)
  format: string;         // gra 11×11, 9×9…
  czas: string;           // czas gry
}
