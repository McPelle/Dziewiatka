// Smaczki (2.0.6) — rejestr podmodułów. Każdy punkt łatki to moduł z tym samym kształtem: inicjalizacja osoby, krok dnia
// osoby, krok dnia klubu, przełom sezonu. Hak dnia (dzien.ts) przechodzi po rejestrze — punkty 16–30 (obozy, trener personalny,
// kursy, święta, podatki, kadry ZPN, dyscyplina, testy wydolności, wyjazdy kibiców, transfery, pogoda, sponsorzy osobiści,
// przesądy, szatnia, futsal, plażówka…) dopisują się jednym wywołaniem `zarejestrujSmaczek` bez zmian w reszcie modułu.
import type { StanGry, Zawodnik } from "../types";
import type { MeczS } from "./mecz";
import type { KlubS, KodSmaczku, OsobaS } from "./typy";

/** Kontekst dnia (liczony raz na dzień dla wszystkich osób). */
export interface KontekstDnia {
  d: number; iso: string; mmdd: string; dow: number /* 0 = niedziela */; dzienMies: number; mies: number; rok: number;
  nowyMiesiac: boolean; nowySezon: boolean; nowyRok: boolean; tydzien: boolean /* raz w tygodniu (poniedziałek) */;
  okres: boolean; trening: boolean /* typowy dzień zajęć drużyny */;
}
export interface KontekstOsoby { mecz: MeczS | null; poziom: number; amator: boolean; gracz: boolean }

export interface ModulSmaczku {
  kod: KodSmaczku; nazwa: string; ikona: string; punkt: number;
  /** Inicjalizacja stanu osoby (pierwszy dzień śledzenia) — tylko dane z zawodnika i świata, bez losu „z zegara”. */
  init?: (s: StanGry, z: Zawodnik, o: OsobaS) => void;
  /** Krok dnia osoby (każda śledzona osoba, oba tryby). */
  dzien?: (s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) => void;
  /** Krok dnia klubu gracza (niezależny od trybu: liczy całą kadrę, nie tylko śledzone osoby). */
  klub?: (s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) => void;
}

const MODULY: ModulSmaczku[] = [];
export function zarejestrujSmaczek(m: ModulSmaczku) {
  const i = MODULY.findIndex((x) => x.kod === m.kod);
  if (i >= 0) MODULY[i] = m; else MODULY.push(m);
  MODULY.sort((a, b) => a.punkt - b.punkt);
}
export const modulySmaczkow = (): readonly ModulSmaczku[] => MODULY;
