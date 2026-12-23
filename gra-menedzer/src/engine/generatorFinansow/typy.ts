// Typy generatora finansów klubów.
import type { WlasnoscKlubu } from "../types";
import type { Gmina } from "./gminy";

export type KodPrzychodu = "dotacja" | "sponsorzy" | "wlasciciel" | "bilety" | "catering" | "sklepik" | "tv" | "inne" | "nagrody" | "transfery";
export type KodKosztu = "pensje" | "sztab" | "obiekt" | "sedziowie" | "wyjazdy" | "licencja" | "mlodziez" | "administracja";

export interface Pozycja<K extends string = string> {
  kod: K;
  nazwa: string;
  /** zł na sezon (plan); 0 = pozycja zależna od wyników/rynku (nagrody, transfery) */
  kwota: number;
  opis?: string;
}

export interface UmowaSponsorska { nazwa: string; branza: string; kwota: number; doSezonu: number; rola: string }

/** Plan finansowy klubu na sezon — deterministyczny z ziarna (klub, sezon) i żywego stanu (szczebel, renoma, kadra, gmina). */
export interface BudzetKlubu {
  klubId: string;
  sezon: number;
  poziom: number;
  gmina: Gmina;
  wlasciciel: WlasnoscKlubu;
  /** kto finansuje klub (opis: właściciel / spółka miejska / stowarzyszenie) */
  opisWlasciciela: string;
  /** 0,6–1,6 — zamożność klubu względem typowego klubu szczebla */
  zamoznosc: number;
  przychody: Pozycja<KodPrzychodu>[];
  koszty: Pozycja<KodKosztu>[];
  sponsorzy: UmowaSponsorska[];
  przychodyRazem: number;
  kosztyRazem: number;
  /** maksymalne dopłaty właściciela/samorządu w sezonie (pokrycie bieżącej luki) */
  limitDoplat: number;
  /** skłonność właściciela do pokrywania strat (0,6–1) */
  gotowosc: number;
  /** stałe wpływy pozameczowe (dotacja + sponsorzy + catering + sklepik + inne), bez TV i dopłat właściciela */
  stale: { dotacja: number; sponsorzy: number; catering: number; sklepik: number; inne: number };
  /** koszty pozapłacowe razem (zł/sezon) */
  kosztyPozaplacowe: number;
  /** szacowane wpływy z biletów (plan) i prawa TV na sezon */
  biletyPlan: number;
  tvPlan: number;
  /** lokalni partnerzy spoza systemu umów sponsorskich gracza (gdy pula planu > skala umów) */
  partnerzyPozaUmowami?: number;
  /** ochrona i służby meczów u siebie zawarte w koszcie „sedziowie” (u gracza liczy je moduł bezpieczeństwa) */
  ochrona?: number;
  /** drobne koszty klubu amatorskiego w „administracja” (u gracza płacą je wydarzenia gry: badania, OC, NNW, sprzęt, opłatek…) */
  drobne?: number;
}

/** Stan ekonomii w zapisie gry (StanGry.ekonomia). */
export interface StanEkonomii {
  /** wersja modelu finansów (1 = generatorFinansow; 2 = skala 1. Ligi z raportu GT, 2.1.26; brak = stary zapis → migracja) */
  wersja: number;
  /** zatwierdzony plan klubu gracza na sezon (dopłata właściciela/samorządu stała w sezonie) */
  gracz?: { sezon: number; klubId: string; doplata: number; dotacja: number; partnerzy: number; ogloszony?: boolean };
  /** 2.1.26: kasa klubów na początku sezonu (pierwsza kolejka) — podstawa straty sezonu do podwyższenia kapitału */
  kasaStartu?: { sezon: number; kasa: Record<string, number> };
  /** 2.1.26: podwyższenia kapitału na przełomie sezonu (wszystkie kluby) — do raportu */
  kapital?: { sezon: number; ile: number; suma: number };
  /** kluby AI ratowane w danym sezonie (oddłużenie) — tylko do raportu */
  ratunki?: { sezon: number; ile: number };
}
