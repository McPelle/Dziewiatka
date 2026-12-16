// Ocena szansy decyzji „z oczu zawodnika” (2.0.3, poprawka po przeglądzie zrzutów) — kolor szansy w panelu decyzji zależy od
// wartości, a nie od klubu: dobra (zielony), średnia (złoty), słaba (czerwony). Wcześniej środkowy kolor brał akcent motywu
// klubu (u klubów czerwonych/bordowych — czerwień), więc 37–38% wyglądało jak 2%.
//  • podanie, drybling, dośrodkowanie, odbiór, pressing: ≥ 60% dobra, 35–59% średnia, < 35% słaba,
//  • strzał: próg względny do typowej skuteczności strzału (≈ 11% strzałów kończy się golem): ≥ 2× typowej dobra,
//    ≥ 0,7× typowej średnia, niżej słaba,
//  • rzut karny: względem typowej skuteczności karnych (≈ 76%).
import type { Decyzja, MomentDecyzji } from "./decyzje";

export type OcenaSzansy = "dobra" | "srednia" | "slaba";
/** Typowa skuteczność strzału (gol / strzał) i rzutu karnego w lidze. */
export const TYPOWA_SKUTECZNOSC = { strzal: 0.11, karny: 0.76 } as const;
export const PROGI_ZWYKLE = { dobra: 0.6, srednia: 0.35 } as const;

export function ocenaSzansy(p: number, rodzaj: Decyzja, typ: MomentDecyzji["typ"]): OcenaSzansy {
  if (typ === "karny") { const r = p / TYPOWA_SKUTECZNOSC.karny; return r >= 1.03 ? "dobra" : r >= 0.88 ? "srednia" : "slaba"; }
  if (rodzaj === "strzal") { const r = p / TYPOWA_SKUTECZNOSC.strzal; return r >= 2 ? "dobra" : r >= 0.7 ? "srednia" : "slaba"; }
  return p >= PROGI_ZWYKLE.dobra ? "dobra" : p >= PROGI_ZWYKLE.srednia ? "srednia" : "slaba";
}
