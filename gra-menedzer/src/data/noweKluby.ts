// Dane generatora nowych klubów (#1160): pula PRAWDZIWYCH miejscowości bez klubu w grze (OSM/PRNG/TERYT — boisko, ulice,
// obiekty niemieszkalne z numerem, kod, gmina, powiat), układ boisk z OpenStreetMap (otoczenie 3D, wymiary, trybuny)
// i częstość zgłoszeń/wycofań na najniższym szczeblu (z porównania list ZPN sezon do sezonu).
// WYPEŁNIA: npx tsx scripts/nowy-sezon/index.ts nowe-kluby pula|czestosc … --zastosuj (z kopią i cofaniem).
// Na drzewie głównym pula jest pusta — wtedy silnik zakłada nowe kluby po staremu (sezon.ts, zalozNowyKlub).
import type { KsztaltStadionu } from "./ksztaltyStadionow";

/** Obiekt niemieszkalny z numerem porządkowym (boisko, szkoła, świetlica, remiza, sklep, kościół…) — tylko z niego numer adresu. */
export interface ObiektAdresowy { ulica?: string | null; miejsce?: string | null; nr: string; kod?: string | null; miasto?: string | null; rodzaj?: string | null; nazwa?: string | null }

export interface MiejscowoscPuli {
  m: string;                       // nazwa urzędowa (PRNG/TERYT; OSM place=village|town)
  woj: string;
  typ: "village" | "town";
  lat: number; lon: number;
  osmMiejsce: string;              // node/… (OSM)
  teryt?: string | null;           // SIMC, gdy oznaczony w OSM
  boisko: { lat: number; lon: number; osm: string; nawierzchnia?: string | null; mini: boolean; nr?: string | null };
  ulicaPrzyBoisku?: string | null; // najbliższa nazwana ulica (≤ 350 m) albo addr:street boiska
  sasiad?: string | null;          // najbliższa miejscowość z klubem w grze (grupa / podokręg)
  kmSasiad?: number | null;
  gmina: string; powiat: string; kod: string;
  ulice: string[];                 // wszystkie nazwane ulice miejscowości (OSM highway+name; zgodne z TERYT ULIC)
  obiekty: ObiektAdresowy[];       // obiekty niemieszkalne z numerem (bez domów jednorodzinnych)
}

/** Obiekt boiska z OSM (jak dla klubów z danych: scripts/stadiony) — klucz: id boiska OSM („way/123”). */
export interface ObiektOsmNowego {
  otoczenie?: string;              // otoczenie 3D (base64, format src/data/otoczenieOsm.ts)
  ksztalt?: KsztaltStadionu;       // trybuny / bieżnia (format KSZTALTY_OSM)
  obiekt?: { murawa?: "naturalna" | "sztuczna"; oswietlenie?: boolean; boisko?: [number, number]; bieznia?: boolean };
}

/** Częstość na JEDNĄ grupę najniższej klasy na sezon (średnia z porównania list ZPN). */
export interface CzestoscNowych { nowe: number; wycofane: number; sezony: string[]; zrodlo: string }

export const PULA_MIEJSCOWOSCI: Record<string, MiejscowoscPuli[]> = {
};

export const OSM_BOISK_NOWYCH: Record<string, ObiektOsmNowego> = {
};

export const CZESTOSC_NOWYCH: Record<string, CzestoscNowych> = {
};

/** Rejestr otoczenia 3D po NAZWIE klubu (nazwa powstaje w grze) — wypełnia generatorNowychKlubow przy założeniu/wczytaniu. */
export const OTOCZENIE_NOWYCH: Record<string, string> = {};
