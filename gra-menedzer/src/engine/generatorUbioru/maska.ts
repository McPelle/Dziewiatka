// 2.2.0 UBIÓR: maska ochronna na twarz po urazie. Przepisy: IFAB Laws of the Game 2026/27, Law 4 pkt 4 („non-dangerous protective
// equipment, for example headgear, facemasks… made of soft, lightweight padded material is permitted”), FIFA Futsal Laws 2025-26 i Beach
// Soccer Laws 2024/25 Law 4 — dozwolona, bez wymogu koloru (zasada koloru dotyczy nakryć głowy, nie masek).
// Kto: zawodnik po złamaniu nosa (Zawodnik.slady.nos — engine/generatorStarzenia/historia.sladPoUrazie). Jak długo: 42 dni od urazu
// (MODEL — typowe 6 tygodni gojenia kości; przepis nie podaje czasu). Kolor z DNA: czarna (karbon) albo przezroczysta (MODEL).
import { h32 } from "./wspolne";

export interface MaskaOchronna { rodzaj: "czarna" | "przezroczysta" }
/** Dni gry w masce od dnia urazu. */
export const DNI_W_MASCE = 42;
/** Dzień (kalendarz gry), do którego zawodnik po tym urazie gra w masce. */
export const maskaPoUrazie = (dzienUrazu: number): number => dzienUrazu + DNI_W_MASCE;
/** Maska zawodnika w dniu meczu; null — bez maski (stare zapisy: brak pola). */
export function maskaZawodnika(z: { id: string; dna?: number; maskaDo?: number } | undefined, dzien: number): MaskaOchronna | null {
  if (!z || z.maskaDo == null || dzien > z.maskaDo) return null;
  return { rodzaj: h32(`${z.dna ?? ""}:${z.id}:maska`) % 100 < 65 ? "czarna" : "przezroczysta" };
}
