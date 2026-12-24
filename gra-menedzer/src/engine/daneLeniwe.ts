// Punkt 35 (start na iPhonie): duże dane silnika POZA paczką startową. Menu gry ich nie potrzebuje — potrzebuje ich dopiero
// nowa kariera, wczytanie zapisu, szybki mecz albo zmiana sezonu. Każdy zestaw to osobna część paczki (import()), wczytywana
// razem z resztą danych gry w ui/zapis.ts → wczytajDaneGry() (App.tsx czeka na nią przed każdym ekranem poza menu).
// W node (testy, narzędzia, symulacje) dane wczytują się synchronicznie przy pierwszym użyciu przez module.require — Metro
// tego wywołania nie widzi, więc nie dokleja danych z powrotem do paczki startowej (ten sam wzorzec co data/przynaleznosc).
// Czysty TS, bez DOM: na Androidzie/iOS (Metro, Hermes) import() działa tak samo.
//   • noweKluby       — pula prawdziwych miejscowości generatora nowych klubów + boiska OSM (ok. 1,8 MB),
//   • karieryRealne   — prawdziwe kariery zawodników Ekstraklasy, I i II ligi (ok. 1,2 MB),
//   • otoczenieOsm    — prawdziwe otoczenie stadionów z OSM do scen 3D i planu 2D (ok. 12,3 MB — największa część paczki
//                       startowej wg scripts/paczka/rozbicie.mjs; menu go nie używa),
//   • karieryStare    — dawna baza karier (assets/kariery-realne.json, 0,5 MB): migracja starych zapisów i indeks prawdziwych osób.
import type * as NoweKlubyT from "../data/noweKluby";
import type * as KarieryRealneT from "../data/karieryRealne";
import type * as OtoczenieOsmT from "../data/otoczenieOsm";

declare const module: { require?: (p: string) => unknown } | undefined;
/** Synchroniczne wczytanie w node (tsx); w przeglądarce/aplikacji zwraca undefined. */
function wNode<T>(sciezka: string): T | undefined {
  const wymagaj = typeof module !== "undefined" ? (module as unknown as { require?: (p: string) => unknown }).require : undefined;
  return typeof wymagaj === "function" ? (wymagaj.call(module, sciezka) as T) : undefined;
}

export interface DaneLeniwe<T> { readonly nazwa: string; wczytaj(): Promise<void>; wczytane(): boolean; dane(): T }
function daneLeniwe<T>(nazwa: string, importuj: () => Promise<T>, synchronicznie: () => T | undefined): DaneLeniwe<T> {
  let d: T | null = null; let obietnica: Promise<void> | null = null;
  return {
    nazwa,
    wczytaj: () => (d ? Promise.resolve() : (obietnica ??= importuj().then((m) => { d ??= m; }, (e) => { obietnica = null; throw e; }))),
    wczytane: () => d !== null,
    dane: () => {
      if (d) return d;
      const s = synchronicznie(); if (s) return (d = s);
      throw new Error(`Dane „${nazwa}” nie są jeszcze wczytane (ui/zapis.ts → wczytajDaneGry).`);
    },
  };
}
const domyslny = <T,>(m: unknown): T => ((m as { default?: T }).default ?? (m as T));

export const NOWE_KLUBY = daneLeniwe<typeof NoweKlubyT>("noweKluby", () => import("../data/noweKluby"), () => wNode("../data/noweKluby"));
export const KARIERY_REALNE_DANE = daneLeniwe<typeof KarieryRealneT>("karieryRealne", () => import("../data/karieryRealne"), () => wNode("../data/karieryRealne"));
export const KARIERY_STARE_DANE = daneLeniwe<Record<string, unknown>>("karieryStare", () => import("../../assets/kariery-realne.json").then((m) => domyslny<Record<string, unknown>>(m)), () => { const m = wNode<unknown>("../../assets/kariery-realne.json"); return m ? domyslny<Record<string, unknown>>(m) : undefined; });

export const OTOCZENIE_OSM_DANE = daneLeniwe<typeof OtoczenieOsmT>("otoczenieOsm", () => import("../data/otoczenieOsm"), () => wNode("../data/otoczenieOsm"));

export const DANE_LENIWE: DaneLeniwe<unknown>[] = [NOWE_KLUBY, KARIERY_REALNE_DANE, KARIERY_STARE_DANE, OTOCZENIE_OSM_DANE] as DaneLeniwe<unknown>[];
/** Wczytuje wszystkie leniwe dane silnika (raz; bezpieczne do wielokrotnego wołania). */
export const wczytajDaneLeniwe = (): Promise<void> => Promise.all(DANE_LENIWE.map((x) => x.wczytaj())).then(() => undefined);
export const daneLeniweWczytane = (): boolean => DANE_LENIWE.every((x) => x.wczytane());
