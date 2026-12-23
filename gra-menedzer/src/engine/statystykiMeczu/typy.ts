// Pełne statystyki meczu (łatka 2.1.20, punkty P43, P44, P45, P49, P52 z przeglądu 150).
// Wszystkie liczby pochodzą z przebiegu silnika (tor piłki m.sekwencja, m.staty) — nic nie jest dopisywane ani skalowane.

/** Statystyki drużyny w meczu — każda para to [gospodarz, gość]. */
export interface StatyDruzynMeczu {
  /** podania zagrane i celne (odcinek toru od zawodnika do zawodnika) */
  pod: [number, number]; podC: [number, number];
  /** akcje z piłką w polu karnym rywala (raz na akcję) */
  pk: [number, number];
  /** pojedynki w powietrzu wygrane (piłka górą przejęta przez zawodnika tej drużyny) */
  pow: [number, number];
  /** pojedynki na ziemi wygrane (przechwyt piłki po ziemi + faul na zawodniku tej drużyny) */
  ziem: [number, number];
  /** przechwyty (podanie rywala po ziemi zatrzymane przez zawodnika tej drużyny) */
  prz: [number, number];
  /** wybicia z własnego pola karnego (piłka nie trafia do partnera) */
  wyb: [number, number];
}

/** Indeksy licznika zawodnika w meczu (tablica liczb — tanio w JSON). */
export const PZ = { pod: 0, podC: 1, kluczowe: 2, strzaly: 3, xg100: 4, prz: 5, pojW: 6, wyb: 7 } as const;
export const DL_PZ = 8;

/** Stan zbierania w meczu (pole `stP` meczu na żywo). */
export interface StanStatyPelne {
  v: 1;
  d: StatyDruzynMeczu;
  /** liczniki zawodników (PZ) */
  zaw: Record<string, number[]>;
  /** ile strzałów z m.staty.strzaly już przypisano */
  nStrz: number;
  /** 2.1.21: strzały bieżącej minuty zapisane u źródła: [strona 0/1, wykonawca, xG×100] */
  buf?: [number, string, number][];
  /** 2.1.23: ostatni nośnik piłki poprzedniej minuty (podanie przechwycone na granicy minut) — [id, x, y, połowa, kod zdarzenia] */
  ost?: [string, number, number, number, string];
}

/** Zapisany mecz (lista s.statyMeczow — mecze śledzonych klubów, najnowsze pierwsze). */
export interface ZapisStatMeczu {
  sezon: number; kolejka: number; dom: string; gosc: string; gd: number; gg: number;
  /** model silnika, który policzył mecz */
  model: "naZywo" | "szybki";
  /** posiadanie gospodarza (%), strzały, celne, xG, faule, spalone, rożne, interwencje bramkarza — [gosp., gość] */
  pos?: number; strz?: [number, number]; celne?: [number, number]; xg?: [number, number]; faule?: [number, number];
  spalone?: [number, number]; rozne?: [number, number]; obrony?: [number, number];
  /** pełne statystyki — tylko model na żywo (model szybki ich nie liczy) */
  d?: StatyDruzynMeczu;
}
