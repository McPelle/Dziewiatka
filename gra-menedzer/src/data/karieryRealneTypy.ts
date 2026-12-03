// Typy danych prawdziwych karier (src/data/karieryRealne.ts — generuje scripts/kariery/pobieranie/buduj.py).

/** Etap kariery klubowej. Lata kalendarzowe („2022” — półrocze/rok; do: null — obecny klub). Brak m/g = liczby nieznane. */
export interface EtapRealny {
  k: string; od: number; do: number | null;
  m?: number; g?: number; ck?: number;
  bez?: 1;            // statystyki nieznane
  cz?: 1;             // statystyki niepełne (brak części sezonów)
  w?: 1; z?: string;  // wypożyczenie z klubu z
  r?: [number, number];  // mecze i gole w rezerwach tego samego klubu w tym okresie
  /** sezony: [sezon (rok startu), liga („E”, „1L”, „2L”, „3L”, kraj), mecze, gole, czyste konta (-1 = nie bramkarz), rez. mecze, rez. gole] */
  s?: [number, string, number, number, number | null, number, number][];
}
/** Kariera reprezentacyjna: drużyna („Polska”, „Polska U-21”, „Ukraina U-19”), lata, mecze, gole, debiut, turnieje. */
export interface KadraRealna { d: string; od?: number | null; do?: number | null; m: number; g: number; deb?: string; t?: string[] }
export interface KarieraRealna { e: EtapRealny[]; j?: [string, number | null, number | null][]; n?: KadraRealna[] }
