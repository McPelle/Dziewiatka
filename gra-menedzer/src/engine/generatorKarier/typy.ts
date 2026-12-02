// Typy generatora biografii i karier zawodników.
// Zapis jest celowo MAŁY (kotwica + wydarzenia) — cała treść biografii powstaje deterministycznie
// z ziarna, kotwicy i żywego stanu gry przy każdym wyświetleniu.

/** Wydarzenie z życia zawodnika w trakcie gry: [data „rrrr-mm-dd”, kod, argument (np. imię dziecka, kraj)]. */
export type WpisZycia = [string, string, string?];

/** Kotwica biografii — stan zawodnika w chwili, gdy „poznaliśmy” jego przeszłość (migracja lub narodziny w świecie gry). */
export interface KotwicaBio {
  x: number;     // ziarno (z DNA osoby)
  r: number;     // sezon zakotwiczenia
  w: number;     // wiek w chwili zakotwiczenia
  p: number;     // szczebel rozgrywek (1 = Ekstraklasa … 9 = klasa B/C) w chwili zakotwiczenia
  m?: string;    // miejscowość rodzinna (Polacy; realna miejscowość z regionu klubu)
  wj?: string;   // województwo miejscowości rodzinnej (gdy znane)
  j?: string;    // pierwszy klub juniorski (prawdziwy klub z danych gry, gdy jest w miejscowości/okolicy)
  a?: string;    // akademia większego klubu, przez którą przeszedł (nazwa klubu z danych gry)
  z?: WpisZycia[]; // wydarzenia z życia w trakcie gry (najnowsze na końcu, max ~12)
}

export interface SekcjaBio {
  klucz: string;
  ikona: string;
  tytul: string;
  tekst: string[];
}

export interface Biografia {
  realny: boolean;   // prawdziwy zawodnik → tylko neutralne elementy
  sekcje: SekcjaBio[];
  /** Jedno zdanie na start (do zwiniętego widoku). */
  zajawka: string;
}
