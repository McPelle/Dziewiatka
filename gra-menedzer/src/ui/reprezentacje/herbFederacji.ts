// JEDYNY wybór herbu federacji (reprezentacji): prawdziwy herb z data/reprezentacje-zagraniczne/herby.ts (ładowany leniwie),
// a gdy pliku brak — neutralne pole tarczy (2D) / brak herbu (3D); od 2.1.25 bez rysunku gry udającego herb.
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
/** 2.1.25: federacja bez oryginalnego herbu — neutralne pole tarczy (bez barw, kodu i rysunku): prawdziwej federacji nie
 *  przypisujemy wymyślonego emblematu (ta sama zasada co dla klubów — data/herbyBrakOryginalu.ts). */
export const SVG_BRAK_HERBU = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><path d="M8 6h84v52c0 30-20 48-42 58C28 106 8 88 8 58z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" stroke-width="3"/></svg>`;
/** Rysunek gry z opisu (SVG) — NIE dla prawdziwych federacji bez oryginału (patrz SVG_BRAK_HERBU); zostaje dla podglądów i testów. */
export function svgFederacji(kod: string, emblemat?: EmblematZ, barwy?: [string, string]): string {
  return emblematSvg(emblemat ?? { ksztalt: "tarcza", tlo: [barwy?.[0] ?? "#2b3140"], obwodka: barwy?.[1] ?? "#d7dbe2", tekst: { t: kod, kolor: barwy?.[1] ?? "#ffffff", miejsce: "srodek" }, opis: "" }, `em${kod}`);
}
