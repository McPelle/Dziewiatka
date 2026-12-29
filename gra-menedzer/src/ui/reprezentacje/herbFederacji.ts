// JEDYNY wybór herbu federacji (reprezentacji): prawdziwy herb z data/reprezentacje-zagraniczne/herby.ts (ładowany leniwie),
// a gdy pliku brak — NEUTRALNE pole (skrót kraju w barwach, poleNeutralne), bez rysunku udającego herb (G60, sesja 7).
// Używa: EmblematFederacji.tsx (UI 2D) i three/herb3dObraz.ts (herb 3D) — ta sama decyzja w UI i w 3D. Bez react-native.
import type { ImageSourcePropType } from "react-native";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { KOD_KRAJU } from "../../data/reprezentacje-zagraniczne/kodyKrajow";
import { strojeRywala } from "../../engine/generatorReprezentacji/stroje";

let herby: Record<string, ImageSourcePropType> | null = null;
let wczyt: Promise<void> | null = null;
/** Leniwe wczytanie mapy prawdziwych herbów federacji (kod FIFA → plik). */
// Razem z mapą herbów wczytujemy spis strojów kadr (engine/reprezentacjeZagraniczne/stroje — leniwie), z którego neutralne pole bierze barwy.
export const wczytajHerbyFederacji = (): Promise<void> => (wczyt ??= Promise.all([
  import("../../data/reprezentacje-zagraniczne/herby"),
  import("../../engine/reprezentacjeZagraniczne/stroje").then((m) => m.wczytajStrojeRywali()).catch(() => undefined),
]).then(([m]) => { herby = m.HERBY_Z; }).catch(() => { wczyt = null; }));
/** Prawdziwy herb federacji (gdy mapa już wczytana) — undefined: brak pliku albo mapa jeszcze nie wczytana. */
export const herbFederacji = (kod: string): ImageSourcePropType | undefined => herby?.[kod];
/** Nazwa drużyny reprezentacji („Polska”, „Hiszpania U-19”, „Portugalia (kobiety)”) → kod FIFA; undefined — to nie kadra.
 *  Jedno źródło nazwa→kod dla wszystkich karier i ekranów (G60, sesja 7). */
export function kodKadry(nazwa: string): string | undefined {
  const n = nazwa.trim().replace(/\s*\((kobiety|K)\)$/i, "").replace(/\s+U-?\d{2}$/i, "").trim();
  return KOD_KRAJU[n];
}
/** Kod FIFA → nazwa kraju w danych (klucz spisu strojów); pierwsza nazwa z KOD_KRAJU. */
let nazwaKodu: Record<string, string> | null = null;
const nazwaKraju = (kod: string): string | undefined => (nazwaKodu ??= Object.entries(KOD_KRAJU).reduce<Record<string, string>>((a, [n, k]) => { a[k] ??= n; return a; }, {}))[kod];
const jasna = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150; };
/** Barwy neutralnego pola z DANYCH STROJÓW kraju (komplet domowy kadry A z data/reprezentacje-zagraniczne/stroje.ts, sesja 7):
 *  tło = koszulka, napis/obwódka = dodatek (albo spodenki, gdy dodatku brak lub zlewa się z koszulką; ostatecznie biel/grafit
 *  dla czytelności). undefined — spis jeszcze niewczytany albo kraju brak w źródle (wtedy zapas jak dotąd: barwy z opisu/szare pole). */
export function barwyKadry(kod: string): [string, string] | undefined {
  const n = nazwaKraju(kod.toUpperCase()); if (!n) return undefined;
  const r = strojeRywala(n, "A"); if (r.zrodlo !== "modul" || !r.dom?.baza) return undefined;
  const t = r.dom.baza, rozne = (c?: string) => !!c && c.toLowerCase() !== t.toLowerCase();
  return [t, rozne(r.dom.dodatek) ? r.dom.dodatek! : rozne(r.dom.spodenki) ? r.dom.spodenki : jasna(t) ? "#1b1f27" : "#ffffff"];
}
/** Barwy drużyny hali/plaży, gdy to kadra (np. belka TV, plansza składu): z danych strojów kraju; undefined — to nie kadra albo brak danych. */
export const barwyKadryPoNazwie = (nazwa: string): [string, string] | undefined => { const k = kodKadry(nazwa); return k ? barwyKadry(k) : undefined; };
export const herbyFederacjiWczytane = (): boolean => herby !== null;
/** NEUTRALNE pole dla federacji bez pliku oryginału (G60, sesja 7 — nic nie zmyślamy): skrót kraju (kod FIFA) na tle w barwach
 *  z danych (barwy kraju; zapas — barwy z opisu oryginału), bez rysunku udającego herb. Kraj trafia na listę luk
 *  (docs/LUKI_HERBY_KADR.md, liczy scripts/herby-kadr/tester.ts). */
export function poleNeutralne(kod: string, barwy?: [string, string]): string {
  const t = barwy?.[0] ?? "#2b3140", a = barwy?.[1] ?? "#d7dbe2";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><rect x="6" y="16" width="88" height="88" rx="14" fill="${t}" stroke="${a}" stroke-width="5"/>`
    + `<text x="50" y="69" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="30" text-anchor="middle" fill="${a}">${kod.replace(/[^A-Z0-9]/gi, "").slice(0, 4)}</text></svg>`;
}
/** Obraz SVG dla federacji bez pliku: zawsze neutralne pole; barwy: podane przez wywołującego → stroje kraju (barwyKadry) → opis oryginału (emblemat z opisu NIE jest rysowany — był rysunkiem wymyślonym). */
export function svgFederacji(kod: string, emblemat?: EmblematZ, barwy?: [string, string]): string {
  return poleNeutralne(kod, barwy ?? barwyKadry(kod) ?? (emblemat ? [emblemat.tlo[0], emblemat.obwodka] : undefined));
}
