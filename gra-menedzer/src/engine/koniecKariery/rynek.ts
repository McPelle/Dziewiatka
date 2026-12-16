// Koniec kariery (2.0.5) — „brak ofert” z prawdziwego rynku kontraktów (engine/kontrakty, łatka 2.0.2). Jedno wejście dla obu
// trybów: sezon.ts (zawodnicy świata i kadra menedżera) i karieraZawodnika (postać gracza) wołają tę samą funkcję.
import type { StanGry, Zawodnik } from "../types";
import { brakOfert } from "../kontrakty/oferty";

/** 0..1 — czy rynek jeszcze chce zawodnika (oferty, licytacje, miejsce w kadrze, kluby dla wolnego). Przed 30. rokiem życia
 *  ocena końca kariery nie bierze rynku pod uwagę (zwraca 0 bez liczenia). */
export function rynekKonca(s: StanGry, z: Zawodnik): number {
  return z.wiek >= 30 ? brakOfert(s, z) : 0;
}
