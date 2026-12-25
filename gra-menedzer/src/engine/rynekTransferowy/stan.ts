// Stan modułu w zapisie gry (s.rynekTr) + deterministyczny los (ten sam generator co reżyser wydarzeń i rynek).
import { rng, type Rng } from "../generatorWydarzen/los";
import type { StanGry } from "../types";
import type { StanRynkuTr, WplywZPrawa } from "./typy";

export const WERSJA_RYNKU_TR = 1;

export function stanRynkuTr(s: StanGry): StanRynkuTr {
  let st = s.rynekTr;
  if (!st) st = s.rynekTr = { w: WERSJA_RYNKU_TR, n: 0, prop: [], prawa: [], gra: [], nal: [], kron: [] };
  st.prop ??= []; st.prawa ??= []; st.gra ??= []; st.nal ??= []; st.kron ??= [];
  return st;
}
/** P68: zapis wpływu klubu gracza z praw do sprzedanych zawodników (woła kod wypłaty po zaksięgowaniu kwoty). */
export function zapiszWplywZPrawa(s: StanGry, w: Omit<WplywZPrawa, "s">): void {
  if (w.kw <= 0) return;
  const st = stanRynkuTr(s); const l = (st.wpl ??= []);
  l.push({ s: s.sezon, ...w });
  if (l.length > 60) st.wpl = l.slice(-60);
}
/** Los zdarzenia (każde wywołanie zwiększa licznik). */
export function losTr(s: StanGry, kontekst: string): Rng {
  const st = stanRynkuTr(s); st.n = (st.n + 1) >>> 0;
  return rng(`rynekTr|${s.sezon}|${s.licznikDni ?? 0}|${kontekst}|${st.n}`);
}
/** Los stały dla danej rzeczy (np. gotowość klubu do wypożyczenia konkretnego zawodnika w danym tygodniu). */
export const losStalyTr = (klucz: string): Rng => rng(`rynekTr-staly|${klucz}`);
export const dzisTr = (s: StanGry) => s.licznikDni ?? 0;
/** Migracja zapisu: stare zapisy nie mają s.rynekTr — tworzony pusty, pola uzupełniane. */
export function migrujRynekTr(s: StanGry): void { stanRynkuTr(s); }
export type { Rng };
