// System wizualny „Dziewiątka 2027” — wspólne tokeny projektu (kolory semantyczne, typografia, odstępy, promienie, cienie,
// ruch, dostępność). Jedno źródło prawdy dla nowych komponentów (src/ui/ds/komponenty.tsx) i stopniowo dla wszystkich ekranów.
// Kolory bazowe i akcent motywu klubu pochodzą z istniejących modułów (styl.ts → K, motyw.ts → M), żeby stare i nowe ekrany
// wyglądały spójnie i reagowały na barwy klubu tak samo. Plik bez zależności od three.js — mały, w paczce startowej.
import { Platform } from "react-native";
import { CZCIONKA, K } from "../styl";
import { M, akcentA } from "../motyw";

export const WEB = Platform.OS === "web";

/** Skala odstępów (siatka 4 px). */
export const ODST = { xxs: 2, xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
/** Promienie zaokrągleń. */
export const PROM = { xs: 6, s: 8, m: 12, l: 16, xl: 22, pelny: 999 } as const;
/** Minimalny cel dotyku (Apple HIG / WCAG 2.5.5). */
export const DOTYK = 44;

/** Kolory semantyczne. Powierzchnie od najgłębszej (0) do najwyższej (3); tekst w trzech stopniach ważności. */
export const KOL = {
  tlo: K.tlo,
  pow0: "#060b13",
  pow1: "#0e1826",
  pow2: "#142236",
  pow3: "#1c2d45",
  linia: K.linia,
  liniaMocna: K.liniaMocna,
  tekst: K.tekst,
  tekst2: "#c3d1e1",
  tekst3: K.szary,
  akcent: M.akcent,
  akcent2: M.akcent2,
  naAkcencie: M.naAkcencie,
  zloto: K.akcent,
  sukces: "#3fd47f",
  ostrzezenie: "#ffb547",
  blad: "#ff6470",
  info: "#5aa9ff",
  /** murawa (smaczki boiskowe: tablice, linie, kartki) */
  murawa: "#1f7a43",
  kredaLinii: "rgba(255,255,255,0.86)",
  kartkaZolta: "#ffd21f",
  kartkaCzerwona: "#e5303f",
} as const;
export { akcentA };

/** 2.1.22 (sesja 2, przegląd ekranów G2-A): dolny próg rozmiaru tekstu w grze — 10 px. Mniejszy tylko celowo (grafika TV, mapa,
 *  karta kolekcjonerska, edytor boiska) i z komentarzem „ds: drobny druk” w stylu; pilnuje tego test parytetu (sekcja 256). */
export const TEKST_MIN = 10;

/** Typografia: skala modułowa ~1.2; cyfry tabelaryczne ustawione globalnie w styl.ts. */
type Tekst = { fontSize: number; fontWeight: "500" | "600" | "700" | "800" | "900"; letterSpacing?: number; lineHeight?: number; textTransform?: "uppercase"; fontFamily?: string };
const t = (fontSize: number, fontWeight: Tekst["fontWeight"], reszta: Partial<Tekst> = {}): Tekst => ({ fontSize, fontWeight, fontFamily: CZCIONKA, ...reszta });
export const TYP = {
  /** wielkie liczby (wynik, OVR, budżet na kafelku głównym) */
  wyswietlacz: t(34, "900", { letterSpacing: -0.8, lineHeight: 38 }),
  h1: t(24, "900", { letterSpacing: -0.4, lineHeight: 29 }),
  h2: t(19, "800", { letterSpacing: -0.2, lineHeight: 24 }),
  h3: t(16, "800", { lineHeight: 21 }),
  tresc: t(15, "500", { lineHeight: 21 }),
  trescMocna: t(15, "700", { lineHeight: 21 }),
  maly: t(13, "500", { lineHeight: 18 }),
  mikro: t(11, "700", { lineHeight: 14 }),
  /** etykiety sekcji / kafli: wersaliki z rozstrzeleniem jak w grafice TV */
  etykieta: t(11, "900", { letterSpacing: 1.4, textTransform: "uppercase", lineHeight: 14 }),
  liczba: t(15, "900", { letterSpacing: -0.2 }),
} as const;

/** Wyniesienie (cień): 0 — płasko, 1 — karta, 2 — wyróżniona karta / kafel główny, 3 — okno nad treścią. */
export const CIEN = {
  0: {},
  1: WEB ? { boxShadow: "0 1px 0 rgba(255,255,255,0.05) inset, 0 6px 16px rgba(0,0,0,0.34), 0 1px 3px rgba(0,0,0,0.3)" } : { shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  2: WEB ? { boxShadow: "0 1px 0 rgba(255,255,255,0.08) inset, 0 14px 30px rgba(0,0,0,0.45), 0 3px 8px rgba(0,0,0,0.35)" } : { shadowColor: "#000", shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  3: WEB ? { boxShadow: "0 1px 0 rgba(255,255,255,0.1) inset, 0 24px 60px rgba(0,0,0,0.6), 0 6px 16px rgba(0,0,0,0.4)" } : { shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 10 },
} as const;

/** Gradienty powierzchni (web; na natywnych zostaje kolor tła). */
export const GRAD = {
  karta: "linear-gradient(165deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.025) 38%, rgba(0,0,0,0.12) 100%)",
  kartaWyrozniona: `linear-gradient(150deg, ${akcentA(0.16)} 0%, rgba(255,255,255,0.03) 45%, rgba(0,0,0,0.14) 100%)`,
  pasekTV: "linear-gradient(90deg, rgba(4,8,14,0.96) 0%, rgba(14,24,38,0.92) 60%, rgba(14,24,38,0.75) 100%)",
  szklo: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 55%, rgba(0,0,0,0.16) 100%)",
  murawa: "repeating-linear-gradient(90deg, #1d7341 0px, #1d7341 22px, #1a6a3c 22px, #1a6a3c 44px)",
};

/** Czasy i krzywe animacji (ms). Wszystkie animacje interfejsu: tylko opacity/transform (kompozytor GPU). */
export const RUCH = {
  mikro: 120,
  szybki: 180,
  sredni: 260,
  wolny: 420,
  wejscie: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  wyjscie: "cubic-bezier(0.4, 0, 1, 1)",
  sprezyna: "cubic-bezier(0.34, 1.4, 0.64, 1)",
} as const;
