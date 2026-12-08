// Audyt 2026 r6 — statystyki zawodnika W BARWACH obecnego klubu (sezon bieżący).
// z.mecze / z.gole / z.asysty / z.czysteKonta to liczniki sezonu zawodnika. Część ścieżek zmiany klubu (wolni zawodnicy,
// skauting, przesunięcia do rezerw, powroty z wypożyczeń) nie przechodzi przez przejscieDoKlubu (które je zeruje), więc
// zawodnik przynosił do nowego klubu gole strzelone gdzie indziej — fuzzer: „gole zawodników > gole drużyny”.
// Rozwiązanie bez migracji: przy pierwszym występie zawodnika w danym klubie (engine/mecz.ts → zaliczWystep) zapamiętujemy
// stan liczników (z.statKlub = baza); statystyki klubowe = liczniki − baza. Stare zapisy (brak bazy) = całe liczniki.
import type { StanGry, Zawodnik } from "./types";

export interface BazaKlubu { k: string; m: number; g: number; a: number; ck: number }
type ZB = Zawodnik & { statKlub?: BazaKlubu };

const wazna = (z: ZB, b: BazaKlubu | undefined): b is BazaKlubu =>
  !!b && b.k === z.klubId && z.mecze >= b.m && z.gole >= b.g && (z.asysty ?? 0) >= b.a && (z.czysteKonta ?? 0) >= b.ck;

/** Wołane przy występie zawodnika w jego własnym zespole (przed doliczeniem meczu). */
export function bazaKlubuPrzyWystepie(z: Zawodnik, klubId: string): void {
  const x = z as ZB, b = x.statKlub;
  if (!b) { x.statKlub = { k: klubId, m: 0, g: 0, a: 0, ck: 0 }; return; } // pierwszy występ po aktualizacji: dorobek sezonu uznajemy za klubowy
  if (b.k !== klubId) { x.statKlub = { k: klubId, m: z.mecze, g: z.gole, a: z.asysty ?? 0, ck: z.czysteKonta ?? 0 }; return; } // pierwszy mecz w nowym klubie
  if (z.mecze < b.m || z.gole < b.g || (z.asysty ?? 0) < b.a || (z.czysteKonta ?? 0) < b.ck) x.statKlub = { k: klubId, m: 0, g: 0, a: 0, ck: 0 }; // liczniki wyzerowane (nowy sezon / przejście)
}

/** Mecze, gole, asysty i czyste konta zawodnika w obecnym klubie w bieżącym sezonie (bez dorobku z poprzednich klubów). */
export function statyKlubowe(_s: StanGry | null, z: Zawodnik): { mecze: number; gole: number; asysty: number; czysteKonta: number } {
  const x = z as ZB, b = x.statKlub;
  const surowe = { mecze: z.mecze ?? 0, gole: z.gole ?? 0, asysty: z.asysty ?? 0, czysteKonta: z.czysteKonta ?? 0 };
  if (!b) return surowe;
  if (b.k !== z.klubId) {
    // jeszcze nie zagrał w nowym klubie: jeśli liczniki wyzerowano przy transferze — zera i tak; jeśli nie — dorobek nie jest klubowy
    return { mecze: 0, gole: 0, asysty: 0, czysteKonta: 0 };
  }
  if (!wazna(x, b)) return surowe; // liczniki wyzerowane od czasu zapisania bazy (nowy sezon) — wszystko jest już klubowe
  return { mecze: surowe.mecze - b.m, gole: surowe.gole - b.g, asysty: surowe.asysty - b.a, czysteKonta: surowe.czysteKonta - b.ck };
}

/** Czy zawodnik ma w tym sezonie dorobek z innego klubu (do dopisku w profilu). */
export function dorobekSpozaKlubu(z: Zawodnik): { mecze: number; gole: number } | null {
  const k = statyKlubowe(null, z);
  const m = (z.mecze ?? 0) - k.mecze, g = (z.gole ?? 0) - k.gole;
  return m > 0 || g > 0 ? { mecze: m, gole: g } : null;
}
