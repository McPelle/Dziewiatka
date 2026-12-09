// Stan modułu „Przepisy PZPN” w zapisie gry (StanGry.przepisyPzpn — pole leniwe, tworzone przy pierwszym użyciu;
// migracja w ui/zapis.ts tylko porządkuje kształt).
import type { StanGry } from "../types";
import type { StanReformyPkr } from "./reformaPkr";

/** Etap procedury licencyjnej klubu (szczebel centralny: Ekstraklasa, 1., 2. i 3. Liga). */
export type EtapLicencji = "brak" | "wniosek" | "zlozony" | "decyzja" | "odwolanie" | "ostateczna";
export type WynikLicencji = "bez_nadzoru" | "nadzor_infra" | "nadzor_fin" | "nadzor_oba" | "odmowa";
export interface LicencjaSezonu {
  sezon: number;              // sezon, w którym toczy się procedura (licencja na sezon+1)
  etap: EtapLicencji;
  szczebel: number;           // poziom, na który klub się ubiega (obecny)
  wynik?: WynikLicencji;
  braki: string[];            // niespełnione kryteria (tekst do UI)
  odwolanie?: "uwzglednione" | "oddalone";
}
/** Mecz przerwany przez sędziego i dokończony w innym terminie. */
export interface MeczPrzerwany { sezon: number; kolejka: number; rywal: string; dom: boolean; minuta: number; powod: string; wynikPrzerwania: string; wynikKoncowy: string; dokonczenie: string; koszt: number; organ: string }
export interface Cennik { ulgowe: boolean; rodzinne: boolean; piwo: boolean }

export interface StanPrzepisowPzpn {
  reformaPkr?: StanReformyPkr;
  licencja?: LicencjaSezonu;
  licencjeHist?: { sezon: number; wynik: WynikLicencji }[];
  przerwane?: MeczPrzerwany[];
  ostrzezenia?: Record<string, number>;   // id zawodnika → liczba kartek, przy której już ostrzeżono
  cennik?: Cennik;
  cennikBilans?: { sezon: number; ulgi: number; piwo: number; kibice: number };
  ostatniaKolejka?: number;               // sezon*100+kolejka — ochrona przed podwójnym wywołaniem
  delegaci?: import("./delegat").WpisDelegata[]; // raporty delegatów z ostatnich meczów (UI)
  maloletni?: { rodzice?: number; strefa?: number }; // sezony ostatnich zdarzeń art. 19 (maloletniZdarzenia.ts)
  m20?: import("../mlodziezowiec20/zasady").StanM20; // punkty Młodzieżowca 2.0 bieżącego sezonu (engine/mlodziezowiec20)
}
type SP = StanGry & { przepisyPzpn?: StanPrzepisowPzpn };
export const przepisyStan = (s: StanGry): StanPrzepisowPzpn => ((s as SP).przepisyPzpn ??= {});
export const przepisyStanBez = (s: StanGry): StanPrzepisowPzpn | undefined => (s as SP).przepisyPzpn;

/** Deterministyczny hasz (FNV-1a) — losowanie zdarzeń z ziarna: sezon, kolejka, klub. */
export function hasz(...cz: (string | number)[]): number {
  let h = 2166136261;
  for (const c of cz.join("|")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Migracja zapisu: porządkuje kształt stanu (stare zapisy go nie mają — zostaje pusty, tworzony leniwie). */
export function migrujPrzepisyPzpn(s: StanGry): void {
  const sp = s as SP;
  if (sp.przepisyPzpn == null) return;
  if (typeof sp.przepisyPzpn !== "object" || Array.isArray(sp.przepisyPzpn)) { delete sp.przepisyPzpn; return; }
  const p = sp.przepisyPzpn;
  if (p.przerwane && !Array.isArray(p.przerwane)) delete p.przerwane;
  if (p.licencjeHist && !Array.isArray(p.licencjeHist)) delete p.licencjeHist;
  if (p.ostrzezenia && typeof p.ostrzezenia !== "object") delete p.ostrzezenia;
  if (p.cennik) p.cennik = { ulgowe: !!p.cennik.ulgowe, rodzinne: !!p.cennik.rodzinne, piwo: !!p.cennik.piwo };
  if (p.licencja && (typeof p.licencja.sezon !== "number" || !Array.isArray(p.licencja.braki))) delete p.licencja;
  if (p.delegaci && !Array.isArray(p.delegaci)) delete p.delegaci;
  if (p.m20 && (typeof p.m20.sezon !== "number" || typeof p.m20.k !== "object" || !p.m20.k)) delete p.m20;
}
