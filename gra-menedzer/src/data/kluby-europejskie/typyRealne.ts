// Rozszerzenia wspólnego formatu klubów zagranicznych (typy.ts) — dane agenta „prawdziwe kluby europejskie”
// (scripts/kluby-europejskie/README.md). Pliki z danymi (kadry.ts, historia.ts, szczegoly.ts, otoczenie.ts) są ŁADOWANE LENIWIE
// przez src/engine/klubyEuropejskieRealne (import()). Brak danych w źródłach = pole puste.

/** Zwięzły wiersz kadry (kadry.ts): [imię, nazwisko, data ur. RRRR-MM-DD, kraj (PL), pozycja, poz. szczegółowa, numer, wzrost, waga].
 *  Puste = "" / 0. */
export type WierszKadryEuro = [string, string, string, string, "BR" | "OBR" | "POM" | "NAP", string, number, number, number];

/** Wpis kariery: [klub, od (0 = brak), do (0 = nadal), mecze (-1 = brak), gole (-1 = brak), 1 = wypożyczenie (opcjonalnie)]. */
export type WpisKarieryEuro = [string, number, number, number, number, 1?];
/** Kariera klubowa (h) i reprezentacyjna (r) zawodnika — Wikidane (P54 z kwalifikatorami P580/P582/P1350/P1351). */
export interface HistoriaZawodnikaEuro { h: WpisKarieryEuro[]; r?: WpisKarieryEuro[] }

export interface OsobaSztabuEuro { rola: string; imie: string; nazwisko: string; dataUr?: string; kraj?: string }

/** Parametry kompletu z infoboksu en.wikipedii (kolory części + nazwy nakładek wzoru z Commons). */
export interface KitInfoboksu {
  pattern_la?: string; pattern_b?: string; pattern_ra?: string; pattern_sh?: string; pattern_so?: string;
  leftarm?: string; body?: string; rightarm?: string; shorts?: string; socks?: string;
}

export interface SzczegolyKlubuEuro {
  /** udział w pucharach 2026/27 (LM/LE/LK; „faza ligowa” albo „wejście: <runda>”) — wg en.wikipedia (strony rozgrywek) */
  udzial: { puchar: "LM" | "LE" | "LK"; etap: string }[];
  pelnaNazwa?: string | null;
  /** nazwa oficjalna (Wikidane P1448, w języku kraju), siedziba (P159), adres klubu (P6375), adres stadionu (P6375 + P281 / OSM addr:*) */
  nazwaOficjalna?: string; siedziba?: string; adres?: string; adresStadionu?: string;
  /** dodatkowe źródła (np. sztab z artykułu w innym języku) */
  zrodlaDod?: string[];
  /** współczynnik klubowy UEFA (5 sezonów, stan z comp.uefa.com) i miejsce w rankingu */
  wspUefa?: number; pozUefa?: number;
  /** położenie stadionu (Wikidane P625) */
  lat?: number; lon?: number;
  otwarcie?: number | null;
  przydomki?: string[];
  sztab?: OsobaSztabuEuro[];
  /** „nazwisko|data ur.” → wypożyczenie / kapitan (z listy kadry en.wikipedii) */
  uwagiKadry?: Record<string, { wypozyczonyZ?: string; kapitan?: boolean }>;
  kity?: Record<string, KitInfoboksu>;
  /** układ obiektu z OSM (scripts/stadiony/analiza.py): wymiary boiska, trybuny, bieżnia, maszty */
  uklad?: { boisko?: { dl: number; sz: number; nawierzchnia?: string; kat?: number; osm?: string | number }; trybuny?: { bok: string; d: number; pole: number; dach?: boolean }[]; bieznia?: boolean; maszty?: number };
  zrodla: { dane: string; wikidane: string; stroje: string[] };
  /** smaczki z Wikipedii (pl/en) — każdy zbiór ze źródłem w `smaczki.zrodla` */
  smaczki?: SmaczkiKlubuEuro;
}

/** Dwumecz / mecz z polskim klubem w pucharach (z perspektywy klubu zagranicznego: kolumny wg tabeli źródła, np. dom · wyjazd · dwumecz). */
export interface MeczZPolskaEuro { sezon: string; rozgrywki: string; runda: string; rywal: string; wyniki: string[]; kolumny: string[] }

export interface SmaczkiKlubuEuro {
  meczeZPolska?: MeczZPolskaEuro[];
  /** trofea i finały europejskie/światowe (pl.wikipedia: szablon „Trofea międzynarodowe” / sekcja Sukcesy) */
  sukcesyEuropa?: string[];
  /** znani zawodnicy / legendy (sekcje „Znani piłkarze”, „Notable players”, „Hall of fame”, rekordy) */
  legendy?: string[];
  /** infoboks artykułu stadionu (en.wikipedia) */
  stadion?: { przydomek?: string; rekordFrekwencji?: string; otwarcie?: string; architekt?: string; nawierzchnia?: string; dawneNazwy?: string };
  zrodla: string[];
}
