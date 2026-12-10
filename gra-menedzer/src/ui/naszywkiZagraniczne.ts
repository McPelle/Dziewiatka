// Obrazy naszywek LIG ZAGRANICZNYCH klubów UEFA (#84, łatka 1.7): prawdziwe znaki z oficjalnych stron lig (assets/naszywki/liga_*.png;
// przygotowanie: scripts/naszywki/zagraniczne_przygotuj.py; źródła: scripts/naszywki/ZRODLA_ZAGRANICZNE.md — NIE w UI).
// Silnik: engine/generatorNaszywek/zagraniczne.ts (emblemat { typ: "odznaka", wzor: "ligaZagraniczna", podpis: kod federacji }).
// Brak pliku → null; silnik i tak nie wystawia naszywki lig bez oryginału (nigdy zastępcza odznaka udająca oryginał).
// PUNKT PODPIĘCIA: src/ui/naszywkiObraz.ts → obrazEmblematu() (na początku).
import type { Emblemat } from "../engine/generatorNaszywek";
import { uriZasobu } from "./uriZasobu";

/** plik, proporcja szer./wys., własne pole znaku (Bundesliga: czerwony prostokąt) */
const PLIKI: Record<string, [number, number, boolean]> = {
  ENG: [require("../../assets/naszywki/liga_eng.png"), 415 / 512, false],
  GER: [require("../../assets/naszywki/liga_ger.png"), 512 / 410, true],
  NED: [require("../../assets/naszywki/liga_ned.png"), 512 / 508, false],
};

/** Kody federacji z prawdziwym znakiem ligi w zasobach (tester: zgodność z katalogiem silnika). */
export const LIGI_Z_PLIKIEM = Object.keys(PLIKI);

export function obrazNaszywkiZagranicznej(e: Emblemat): { uri: string; prop: number; pole?: boolean } | null {
  if (e.typ !== "odznaka" || e.wzor !== "ligaZagraniczna" || !e.podpis) return null;
  const p = PLIKI[e.podpis]; if (!p) return null;
  const uri = uriZasobu(p[0]); return uri ? { uri, prop: p[1], ...(p[2] ? { pole: true } : {}) } : null;
}
