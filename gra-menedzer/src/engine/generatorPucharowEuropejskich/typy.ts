// Typy generatora pucharów europejskich (LM / LE / LK). Stan sezonu jest w zapisie gry (s.uefa) — klucze krótkie.

export type Rozg = "LM" | "LE" | "LK";
/** Etap rozgrywek: eliminacje Q1–Q3 i play-off (z podziałem na ścieżki M — mistrzów, L — ligową/główną), faza ligowa, puchar. */
export type Etap = "Q1" | "Q2M" | "Q2L" | "Q3M" | "Q3L" | "POM" | "POL" | "LP" | "KPO" | "R16" | "QF" | "SF" | "F";
export const ETAPY_ELIM: Etap[] = ["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL"];
export const ETAPY_KO: Etap[] = ["KPO", "R16", "QF", "SF", "F"];

/** Pozycja kwalifikacyjna w federacji (miejsce w lidze albo zdobywca pucharu krajowego). */
export type Pozycja = 1 | 2 | 3 | 4 | 5 | 6 | 7 | "P";

export interface Uczestnik {
  k: string;            // klucz: id klubu zagranicznego (data/kluby-europejskie) albo „pl:<nazwa>” (klub polski ze świata gry)
  nazwa: string;
  kraj: string;         // kod UEFA federacji
  sila: number;         // siła w sezonie (skala gry)
  wsp: number;          // współczynnik klubowy (5 sezonów / 20% federacji) — rozstawienia
  tb?: number[];        // Annex D.8 — kryteria przy równym współczynniku (sezony od najnowszego, współczynnik federacji)
  idGry?: string;       // id w s.kluby (polskie kluby i goście przy meczach gracza)
  opis: string;         // „mistrz kraju”, „3. miejsce”, „zdobywca pucharu”, „obrońca tytułu”…
  mistrz?: boolean;
  start?: { r: Rozg; e: Etap }; // gdzie wszedł do rozgrywek
}

export interface MeczU {
  id: string; r: Rozg; e: Etap;
  n: 0 | 1 | 2;         // 0 — mecz jednorazowy (faza ligowa / finał), 1/2 — noga dwumeczu
  md?: number;          // kolejka fazy ligowej
  data: string;         // RRRR-MM-DD
  godz: string;         // „21:00” (CET = czas polski)
  d: string; g: string; // klucze gospodarza i gościa
  gd?: number; gg?: number; // po 90 min (lub po dogrywce, gdy dg)
  dg?: boolean;         // była dogrywka (gole dogrywki wliczone do gd/gg)
  k?: [number, number]; // rzuty karne (gospodarz, gość)
  para?: string;        // id pary (dwumecz)
  neutr?: boolean;      // finał — neutralny stadion
  pdr?: 1;              // P63: podróż drużyn przyjezdnych rozliczona (generatorPucharowEuropejskich/podroze)
  obiekt?: string;      // stadion meczu (np. zastępczy, finał)
  gracz?: boolean;      // mecz klubu gracza
  sedzia?: string;      // obsada (mecze gracza i polskich klubów)
  widzowie?: number;
  zolte?: [number, number]; czerwone?: [number, number];
  strz?: [number, 0 | 1, string][]; // strzelcy: [minuta, 0 gospodarz / 1 gość, nazwisko] (mecze polskich klubów zostają w zapisie)
  pirotechnika?: number; // kara UEFA (€) dla gospodarza/gościa — tylko mecze polskich klubów
  zt?: string;          // mecz klubu gracza: krótki przebieg (engine/zdarzeniaKompakt — strzelcy, kartki, urazy z id zawodników gry)
  ids?: [string, string]; // mecz klubu gracza: id gospodarza i gościa w s.kluby (do relacji w karcie meczu)
}

export interface ParaU { id: string; r: Rozg; e: Etap; a: string; b: string; mecze: string[]; zw?: string; pr?: string; rozst?: string; w?: string } // w — wynik dwumeczu (gdy mecze usunięte z zapisu)

export interface WierszLP { k: string; m: number; z: number; r: number; p: number; bz: number; bs: number; bw: number; zw: number; pkt: number; /** punkty dyscyplinarne (P94) */ dys?: number }

export interface StanRozg {
  r: Rozg;
  wejscia: Partial<Record<Etap, string[]>>;   // drużyny w etapie (bezpośrednie + przechodzące) — po losowaniu kompletne
  pary: Partial<Record<Etap, ParaU[]>>;
  losowano: Partial<Record<Etap, string>>;   // data losowania w grze (gdy znani wszyscy uczestnicy etapu)
  liczby: Partial<Record<Etap, number>>;      // planowana liczba drużyn w etapie (po przesunięciach listy dostępu)
  koszyki?: string[][];                      // faza ligowa
  lpMecze?: string[];
  tabela?: WierszLP[];
  ranking?: string[];                        // końcowa kolejność fazy ligowej 1–36
  mistrz?: string; finalista?: string;
}

export interface PremiaU { za: string; eur: number; data: string }
export interface Wpis { data: string; tekst: string; r?: Rozg; pl?: boolean }

/** Wynik przydziału miejsc dla federacji (lista dostępu po przesunięciach). */
export interface Przydzial { k: string; nazwa: string; poz: Pozycja; r: Rozg; e: Etap; opis: string }

export interface SezonUefa {
  wersja: 1;
  rok: number;                         // rok jesieni sezonu (2026 = 2026/27)
  ziarno: number;
  ranking: string[];                   // kolejność federacji z listy dostępu tego sezonu
  rankingZrodlo: string;               // „ranking 2025 (UEFA)” / „ranking 2026 (gra)”
  obroncy: { LM?: string; LE?: string; LK?: string };
  uczestnicy: Record<string, Uczestnik>;
  mecze: Record<string, MeczU>;
  rozg: Record<Rozg, StanRozg>;
  przydzialPL: Przydzial[];            // polskie drużyny (lista dostępu dla miejsca Polski)
  pktKlub: Record<string, number>;     // punkty współczynnika klubowego w sezonie
  pktKraj: Record<string, number>;     // punkty federacji (suma), dzielone przez liczbę klubów
  klubyKraju: Record<string, number>;  // liczba klubów federacji w sezonie
  odpadl: Record<string, { r: Rozg; e: Etap }>; // gdzie klub zakończył rozgrywki (eliminacje — zawsze w LK)
  premie: Record<string, PremiaU[]>;   // premie UEFA (€) — kluby polskie i klub gracza
  dziennik: Wpis[];
  przetworzono?: string;               // ostatni przetworzony dzień
  gotowy?: boolean;                    // sezon zakończony (finały rozegrane)
  mojKlub?: string;                    // klucz klubu gracza w tym sezonie (jeśli gra)
  finaly?: Partial<Record<Rozg, { miasto: string; kraj: string; stadion: string; pojemnosc: number }>>; // gospodarze finałów po 2029 (engine/gospodarzeTurniejow)
  przesuniecia: string[];              // przesunięcia listy dostępu (obrońcy tytułów, nieparzyste liczby drużyn) — do UI/testów
  wyplacono?: Record<string, number>;  // ile premii (indeks w premie[k]) zaksięgowano już w kasie klubu gracza
  wyslano?: number;                    // ile wpisów dziennika przekazano do wiadomości gry
  pozno?: boolean;                     // sezon utworzony po starcie eliminacji (stary zapis) — klub gracza grany przez model, bez premii
  kadraGracza?: import("./kadra").KadraUefa; // zgłoszenie UEFA (lista A/B) klubu gracza
  kadryPL?: Record<string, import("./kadra").KadraUefa>; // 2.1.20 P105: zgłoszenia polskich klubów AI (id klubu → listy A/B)
  kartki?: { zolte: Record<string, number>; pauza: Record<string, number>; z?: string[] }; // osobna ewidencja kartek UEFA (zawodnicy gracza); z — wykonane zerowania
  goscie?: Record<string, string>;     // klucz klubu zagranicznego → id klubu-gościa w s.kluby (rywale klubu gracza)
  przelozeniaOgl?: string[];           // przełożenia ogłoszone w wiadomościach
  strzelcy?: Partial<Record<Rozg, Record<string, number>>>; // „klucz klubu|zawodnik” → gole od fazy ligowej (klasyfikacja strzelców UEFA)
  zapowiedzi?: string[];               // wysłane komunikaty przedmeczowe klubu gracza („id meczu:b” bilety D-10, „:md1” przyjazd/trening/konferencja)
  kalibracjaPL?: number;               // (MODEL, gra.kalibracjaPL): przesunięcie siły polskich klubów do skali UEFA; brak — sezon sprzed kalibracji
  przelozenia?: Record<string, number>; // „sezon:kolejka” → dzień meczu ligowego gracza (5 sobota, 6 niedziela) po przełożeniu z powodu pucharów
}

/** Historia między sezonami (s.uefaHist): współczynniki sezonowe federacji i punkty klubów, zwycięzcy, Polska. */
export interface HistoriaUefa {
  kraje: Record<string, Record<number, number>>;   // kod → rok → współczynnik sezonowy
  kluby: Record<string, Record<number, number>>;   // klucz klubu → rok → punkty
  zwyciezcy: Record<number, { LM?: string; LE?: string; LK?: string }>;
  nazwy?: Record<string, string>;                  // 2.1.20: klucz klubu → nazwa (ranking KMŚ)
  polska: Record<number, { miejsce: number; wsp: number; druzyny: { nazwa: string; r: Rozg; e: Etap; doszedl: string }[] }>;
  finaly?: Record<number, Partial<Record<Rozg, { zw: string; fin: string; wynik: string; miejsce: string }>>>; // finały (nazwy) — archiwum
}
