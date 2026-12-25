// JEDYNY wybór herbu federacji (reprezentacji): prawdziwy herb z data/reprezentacje-zagraniczne/herby.ts (ładowany leniwie),
// a gdy pliku brak — NEUTRALNE pole (skrót kraju w barwach, poleNeutralne), bez rysunku udającego herb (G60, sesja 7).
// Używa: EmblematFederacji.tsx (UI 2D) i three/herb3dObraz.ts (herb 3D) — ta sama decyzja w UI i w 3D. Bez react-native.
import type { ImageSourcePropType } from "react-native";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { KOD_KRAJU } from "../../data/reprezentacje-zagraniczne/kodyKrajow";

let herby: Record<string, ImageSourcePropType> | null = null;
let wczyt: Promise<void> | null = null;
/** Leniwe wczytanie mapy prawdziwych herbów federacji (kod FIFA → plik). */
export const wczytajHerbyFederacji = (): Promise<void> => (wczyt ??= import("../../data/reprezentacje-zagraniczne/herby").then((m) => { herby = m.HERBY_Z; }).catch(() => { wczyt = null; }));
/** Prawdziwy herb federacji (gdy mapa już wczytana) — undefined: brak pliku albo mapa jeszcze nie wczytana. */
export const herbFederacji = (kod: string): ImageSourcePropType | undefined => herby?.[kod];
/** Nazwa drużyny reprezentacji („Polska”, „Hiszpania U-19”, „Portugalia (kobiety)”) → kod FIFA; undefined — to nie kadra.
 *  Jedno źródło nazwa→kod dla wszystkich karier i ekranów (G60, sesja 7). */
export function kodKadry(nazwa: string): string | undefined {
  const n = nazwa.trim().replace(/\s*\((kobiety|K)\)$/i, "").replace(/\s+U-?\d{2}$/i, "").trim();
  return KOD_KRAJU[n];
}
export const herbyFederacjiWczytane = (): boolean => herby !== null;
/** NEUTRALNE pole dla federacji bez pliku oryginału (G60, sesja 7 — nic nie zmyślamy): skrót kraju (kod FIFA) na tle w barwach
 *  z danych (barwy kraju; zapas — barwy z opisu oryginału), bez rysunku udającego herb. Kraj trafia na listę luk
 *  (docs/LUKI_HERBY_KADR.md, liczy scripts/herby-kadr/tester.ts). */
export function poleNeutralne(kod: string, barwy?: [string, string]): string {
  const t = barwy?.[0] ?? "#2b3140", a = barwy?.[1] ?? "#d7dbe2";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><rect x="6" y="16" width="88" height="88" rx="14" fill="${t}" stroke="${a}" stroke-width="5"/>`
    + `<text x="50" y="69" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="30" text-anchor="middle" fill="${a}">${kod.replace(/[^A-Z0-9]/gi, "").slice(0, 4)}</text></svg>`;
}
/** Obraz SVG dla federacji bez pliku: zawsze neutralne pole (emblemat z opisu NIE jest rysowany — był rysunkiem wymyślonym). */
export function svgFederacji(kod: string, emblemat?: EmblematZ, barwy?: [string, string]): string {
  return poleNeutralne(kod, barwy ?? (emblemat ? [emblemat.tlo[0], emblemat.obwodka] : undefined));
}
