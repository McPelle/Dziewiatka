// Łatka 1.6.7 — ludzie świata: typy stanu (StanGry.ludzieSwiata). Bez importów silnika (czytają je rozmowy i życie klubu).
export type FunkcjaSwiata =
  | "prezes" | "dzialacz" | "spiker" | "kierownikOchrony" | "steward" | "gniazdowy" | "ultras" | "kibic" | "dziennikarz"
  | "rzecznikPolicji" | "policjant" | "fotoreporter";

/** Osoba świata (zapis: s.ludzieSwiata.osoby[id]). */
export interface OsobaSwiata {
  id: string;
  /** Klucz tożsamości (imię, nazwisko i płeć z generatora osób — osobaZKlucza). Prezes pokolenia 0: „prezes:<klubId>” jak w rozmowach. */
  klucz: string;
  funkcja: FunkcjaSwiata;
  /** Sesja 7 (2.1.22): prawdziwa osoba (prezes z data/prezesiKlubow, tylko nowe gry) — bariera unikalności jej nie przemianowuje. */
  realny?: true;
  /** Zakres: „k:<klubId>” (osoby klubu) albo „m:<miasto>” (policja, fotoreporter). */
  zakres: string;
  nr: number;
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  /** Wiek w bieżącym sezonie (+1 co sezon). */
  wiek: number;
  dna: number;
  /** Sezon, od którego pełni funkcję w tym zakresie. */
  od: number;
  /** Sezon pierwszego pojawienia się w świecie (stały). */
  zSezonu: number;
}
export interface OdejscieSwiata { id: string; imie: string; nazwisko: string; funkcja: FunkcjaSwiata; zakres: string; wiek: number; sezon: number; powod: string }
export interface StanLudziSwiata {
  wersja: 1;
  /** Sezon ostatniego starzenia (ochrona przed podwójnym +1). */
  sezon: number;
  osoby: Record<string, OsobaSwiata>;
  /** slot „zakres|funkcja|nr” → id osoby */
  sloty: Record<string, string>;
  /** pokolenie slotu (kolejni następcy) */
  pok: Record<string, number>;
  odeszli: OdejscieSwiata[];
  /** zakresy już obsadzone (kluby i miasta) */
  zakresy: Record<string, number>;
}

