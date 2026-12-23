// Statystyki zawodników w meczu (2.1.19, zgłoszenie sesji 2; wzorzec liczników: gałąź agent-herby-2117 cf8cf29f6, P44).
// Liczby pochodzą wyłącznie z przebiegu silnika meczu na żywo (tor piłki m.sekwencja, m.staty) — nic nie jest dopisywane ani skalowane.

/** Indeksy licznika zawodnika w meczu (tablica liczb — tanio w JSON zapisu). */
export const PZ = { pod: 0, podC: 1, kluczowe: 2, strzaly: 3, xg100: 4, prz: 5, pojW: 6, wyb: 7, celne: 8 } as const;
export const DL_PZ = 9;

/** Stan zbierania w meczu (pole `stP` meczu na żywo, opcjonalne w zapisie). */
export interface StanStatyZawodnikow {
  v: 1;
  /** liczniki zawodników (indeksy PZ) */
  zaw: Record<string, number[]>;
  /** ile strzałów z m.staty.strzaly już przypisano */
  nStrz: number;
  /** rozegranie (2.1.19, MODEL): stan posiadania przy ostatnim liczeniu i ułamki podań drużyn */
  pos0?: [number, number]; acc?: [number, number];
}

/** Statystyki zawodnika w jednym meczu — czytelna postać (MeczZawodnika.staty, raporty). */
export interface StatyZawodnikaMeczu {
  strzaly: number; celne: number; xg: number;
  podania: number; podaniaCelne: number; kluczowe: number;
  /** przechwyty i odbiory (podanie rywala po ziemi zatrzymane) */ przechwyty: number;
  /** pojedynki wygrane (na ziemi i w powietrzu, faul na zawodniku) */ pojedynkiW: number;
  wybicia: number;
}
