// Prawdziwe reprezentacje rywali Polski (55 federacji UEFA + uczestnicy MŚ 2026) — typy danych. Pliki z danymi (kraje.ts, kadry.ts,
// flagi.ts, otoczenie.ts) GENERUJE scripts/reprezentacje-zagraniczne/buduj.py i są ładowane LENIWIE przez
// src/engine/reprezentacjeZagraniczne. Klucz = nazwa kraju w grze (jak engine/generatorReprezentacji/kraje.ts: „Szwecja”).
// Zasada: nic wymyślonego — brak danych w źródłach = pole puste (undefined).
import type { KompletEuro } from "../kluby-europejskie/typy";

export type KatZ = "A" | "U21" | "U20" | "U19" | "U18" | "U17" | "U16" | "U15";
export type Konfederacja = "UEFA" | "CONMEBOL" | "CAF" | "AFC" | "CONCACAF" | "OFC";

/** Osoba sztabu / trener: imię i nazwisko jak w źródle, rola po polsku, kraj (PL), data ur. (Wikidane). */
export interface OsobaZ { rola: string; imie: string; nazwisko: string; kraj?: string; dataUr?: string }

/** Stadion domowy kadry (Wikidane P115 / infoboks en.wikipedii): nazwa, miasto, pojemność, położenie. `id` — klucz otoczenia OSM. */
export interface StadionZ { id?: string; nazwa: string; miasto?: string; pojemnosc?: number; lat?: number; lon?: number; zrodlo: string }

/** Zwięzły wiersz zawodnika (kadry.ts): [nr, poz, imię, nazwisko, data ur. RRRR-MM-DD, klub, kraj klubu (kod), wzrost, waga, mecze, gole, kapitan(1/0)].
 *  Puste = "" / 0 / -1 (mecze i gole: -1 = brak w źródle). */
export type WierszZ = [number, "BR" | "OBR" | "POM" | "NAP" | "", string, string, string, string, string, number, number, number, number, number];

export interface TurniejZ { nazwa: string; udzialy?: string; pierwszy?: string; najlepszy?: string }

export interface KadraZ {
  trener?: OsobaZ;
  kapitan?: string;
  sztab: OsobaZ[];
  stadiony: StadionZ[];
  /** komplety z pola (domowy, wyjazdowy, trzeci) — kolory/wzór/kołnierz z infoboksu en.wikipedii i grafik Commons (bez logo) */
  /** zBarwNarodowych: kraj bez żadnego stroju w źródłach — komplet domowy w barwach flagi (oznaczony). */
  pole: (KompletEuro & { rodzaj: "domowy" | "wyjazdowy" | "trzeci"; sezon?: string; zBarwNarodowych?: boolean; /** kolor rękawów (inny niż koszulki) */ rekawy?: string;
    /** komplet REZERWOWY gry (brak w źródłach — barwy flagi, kontrast z pozostałymi; buduj.py: trzeci_generowany) */ generowany?: boolean })[];
  /** ostatnie powołanie (dla jakich meczów) i data stanu kadry */
  powolanie?: string; stan?: string;
  najwiecejMeczow?: { nazwa: string; liczba?: number }; krolStrzelcow?: { nazwa: string; liczba?: number };
  turnieje: TurniejZ[];
  pierwszyMecz?: string; najwyzszeZwyciestwo?: string; najwyzszaPorazka?: string;
  zawodnikow: number;
  zrodla: string[];
}

/** Bilans meczów z Polską z perspektywy RYWALA (z = zwycięstwa rywala). `lacznieZ` — wliczone dawne reprezentacje (FRG, TCH, URS, YUG). */
export interface BilansZ { mecze: number; z: number; r: number; p: number; bz: number; bs: number; lacznieZ?: string[]; stan: string; zrodlo: string; uwaga?: string }

/** Emblemat federacji — WŁASNY rysunek gry (wektor) wg opisu oryginału; nie kopia pliku logo. Rysuje src/ui/reprezentacje/EmblematFederacji.tsx. */
export interface EmblematZ {
  ksztalt: "tarcza" | "tarczaOstra" | "tarczaHiszp" | "kolo" | "owal" | "kwadrat" | "romb" | "szesciokat" | "bez";
  tlo: string[];                 // 1 kolor = jednolite; 2–3 = podział
  podzial?: "pionowy" | "poziomy" | "pasyPion" | "pasyPoz" | "trzyPion" | "trzyPoz" | "krzyz" | "krzyzSkand" | "szachownica" | "skos" | "gora" | "szewron" | "dol";
  /** pas u góry tarczy (np. ze skrótem federacji) */ pasGorny?: string;
  /** korona nad tarczą (kolor) */ korona?: string;
  obwodka: string; obwodka2?: string;
  motyw?: { typ: MotywEmblematu; kolor: string; kolor2?: string };
  tekst?: { t: string; kolor: string; miejsce: "gora" | "dol" | "srodek" | "pasDol"; tlo?: string };
  /** drugi napis (np. rok założenia) */ rok?: { t: string; kolor: string };
  gwiazdy?: { n: number; kolor: string };
  opis: string;                  // opis oryginału (to, co rysunek oddaje)
}
export type MotywEmblematu = "orzel" | "orzelDwuglowy" | "lew" | "lwy3" | "kogut" | "krzyz" | "krzyzMaltanski" | "gwiazda" | "pilka" | "smok" | "korona"
  | "lilia" | "sokol" | "kwiat" | "lisc" | "slonce" | "polksiezyc" | "wilk" | "orzelGlowa" | "trojnog" | "kozica" | "wieza" | "harfa" | "oset" | "byk" | "kangur"
  | "jaguar" | "lewWstajacy" | "rak" | "czapla" | "slon" | "kon" | "gryf" | "krzyzPodwojny" | "trojzab" | "krzyzCeltycki" | "ocila" | "barwy" | "monogram";

export interface ReprezentacjaZ {
  kraj: string; en: string; kod: string; konf: Konfederacja; ms2026: boolean;
  federacja: { nazwa: string; nazwaPl?: string; skrot?: string; zalozona?: string; siedziba?: string; prezes?: string; www?: string; zrodlo: string };
  przydomek?: string;
  ranking?: { miejsce: number; pkt: number; zmiana: number; data: string; max?: string; maxData?: string; min?: string; minData?: string; zrodlo: string };
  bilansZPolska?: BilansZ;
  emblemat?: EmblematZ;
  flaga?: { plik: string; zrodlo: string };
  kategorie: Partial<Record<KatZ, KadraZ>>;
}
