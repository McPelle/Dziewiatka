// JEDYNY wybór herbu federacji (reprezentacji): prawdziwy herb z data/reprezentacje-zagraniczne/herby.ts (ładowany leniwie),
// a gdy pliku brak — rysunek gry (emblematSvg.ts) wg opisu oryginału albo tarcza w barwach z kodem.
// Używa: EmblematFederacji.tsx (UI 2D) i three/herb3dObraz.ts (herb 3D) — ta sama decyzja w UI i w 3D. Bez react-native.
import type { ImageSourcePropType } from "react-native";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { emblematSvg } from "./emblematSvg";

let herby: Record<string, ImageSourcePropType> | null = null;
let wczyt: Promise<void> | null = null;
/** Leniwe wczytanie mapy prawdziwych herbów federacji (kod FIFA → plik). */
export const wczytajHerbyFederacji = (): Promise<void> => (wczyt ??= import("../../data/reprezentacje-zagraniczne/herby").then((m) => { herby = m.HERBY_Z; }).catch(() => { wczyt = null; }));
/** Prawdziwy herb federacji (gdy mapa już wczytana) — undefined: brak pliku albo mapa jeszcze nie wczytana. */
export const herbFederacji = (kod: string): ImageSourcePropType | undefined => herby?.[kod];
export const herbyFederacjiWczytane = (): boolean => herby !== null;
/** Rysunek gry dla federacji bez pliku (SVG): opis oryginału albo tarcza w barwach z kodem. */
export function svgFederacji(kod: string, emblemat?: EmblematZ, barwy?: [string, string]): string {
  return emblematSvg(emblemat ?? { ksztalt: "tarcza", tlo: [barwy?.[0] ?? "#2b3140"], obwodka: barwy?.[1] ?? "#d7dbe2", tekst: { t: kod, kolor: barwy?.[1] ?? "#ffffff", miejsce: "srodek" }, opis: "" }, `em${kod}`);
}
