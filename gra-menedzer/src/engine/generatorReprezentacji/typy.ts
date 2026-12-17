// Typy generatora reprezentacji (src/engine/generatorReprezentacji/). Stan w `s.reprezentacjePZPN` (opcjonalny — stare zapisy
// dostają go przy pierwszym dniu gry / migracji). Wszystko deterministyczne z ziarna kariery + daty + licznika.

/** Kategorie kadr narodowych PZPN (mężczyźni) — od pierwszej reprezentacji do U-15. */
export type Kat = "A" | "U21" | "U20" | "U19" | "U18" | "U17" | "U16" | "U15";
export const KATEGORIE: Kat[] = ["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"];

export type TypRozgrywek = "liga-narodow" | "eliminacje" | "baraze" | "turniej" | "towarzyskie" | "elite-league" | "turniej-towarzyski";

/** Mecz reprezentacji (Polska albo mecz innych drużyn w grupie Polski — do tabel). Daty w formacie RRRR-MM-DD. */
export interface MeczR {
  id: string;
  kat: Kat;
  roz: string; // id rozgrywek
  faza: string; // „Dywizja B, grupa 4 — 1. kolejka”, „ćwierćfinał”, „towarzyski”
  data: string;
  dom: string; // nazwa kraju („Polska”, „Szwecja”)
  gosc: string;
  miejsce?: string; // stadion, miasto
  neutralny?: boolean;
  orient?: boolean; // termin orientacyjny (typowy termin UEFA/FIFA — oficjalny jeszcze nieogłoszony)
  gd?: number; gg?: number; // wynik po 90/120 min
  karne?: [number, number];
  pucharowy?: boolean; // nie może być remisu (dogrywka/karne)
  rewanzZa?: string; // id pierwszego meczu dwumeczu
  sd?: string[]; sg?: string[]; // strzelcy (nazwiska) gospodarzy / gości
  realny?: boolean; // wynik prawdziwy (rozegrany w rzeczywistości — źródło w zrodla.md)
  widzowie?: number;
  /** komplety meczu (stroje.ts: kompletNaMecz — kontrast z rywalem): id kompletu Polski z pola i bramkarza, komplet rywala */ stroje?: { pl: string; gk: string; rywal: "domowy" | "wyjazdowy" | "trzeci" };
  sklad?: string[]; // id polskich zawodników, którzy zagrali (osoby gry albo kadrowicze spoza ligi)
  kartki?: { id: string; k: "Z" | "C" }[];
  sedzia?: string; // sędzia główny „Imię Nazwisko (Kraj)” (P5/pkt 57: generatorSedziow/reprezentacje.ts)
  /** P5/pkt 57: cały zespół sędziowski (główny, asystenci, 4. sędzia, VAR/AVAR), kategoria/lista i czy VAR */
  sedziowie?: string; sedziaKlasa?: string; sedziaVar?: boolean;
  mvp?: string;
  /** odprawa asystenta AUTO (gracz-selekcjoner): ustawienie, ławka i zmiany wg przepisów meczu */
  odprawa?: string[];
  /** łatka 1.13: mecz rozegrany na żywo z kalendarza zawodnika (naZywo.ts) — kto zagrał w Polsce, strzelcy (id; „sam.” — samobój rywala), kartki */
  naZywo?: { xi: string[]; zagrali: string[]; strzelcy: string[]; kartki: { id: string; k: "Z" | "C" }[]; oceny?: Record<string, number>; minuty?: Record<string, number>; /** rozliczony w kalendarzu kadr (występy, tabela) */ rozliczony?: boolean };
}

export interface GrupaR { nazwa: string; druzyny: string[] }

export interface RozgrywkiR {
  id: string;
  kat: Kat;
  typ: TypRozgrywek;
  nazwa: string; // „Liga Narodów UEFA 2026/27 — Dywizja B”
  skrot: string; // „Liga Narodów”
  sezon: number; // rok jesieni sezonu PZPN, w którym rozgrywki się toczą (start)
  grupy: GrupaR[];
  mecze: string[]; // id meczów
  zasady: string[]; // format, awanse, kartki, kadry
  polskaGrupa?: string; // nazwa grupy z Polską
  stan: "plan" | "trwa" | "koniec";
  wynik?: string; // podsumowanie po zakończeniu („3. miejsce w grupie — utrzymanie w Dywizji B”)
  awans?: string; // id rozgrywek, do których Polska awansowała / kolejny etap
  losowanie?: { data: string; miejsce?: string; wykonane: boolean; koszyki?: string[][] };
  etap?: string; // bieżący etap (np. „runda 3”)
  realne?: boolean; // terminarz / rywale z prawdziwego losowania
  rodzaj: RodzajR; // logika przejścia do kolejnego etapu (etapy.ts)
  rok: number; // rok docelowy (EURO 2028 → 2028, ME U-21 2027 → 2027)
  dywizja?: string; // Liga Narodów: „A”/„B”/„C”
  /** rozstawione wyniki pozostałych grup (bez zapisywania wszystkich meczów): grupa → kolejność */
  inneGrupy?: Record<string, string[]>;
  start?: [string, number, number, number, number, number, number][]; // tabela startowa (mecze rozegrane przed startem gry)
}

export type RodzajR = "LN" | "LN_BARAZ" | "LN_KO" | "EL_EURO" | "EL_MS" | "BARAZ" | "EURO" | "MS" | "EL_U21" | "BARAZ_U21" | "ME_U21" | "EL_U20" | "MS_U20"
  | "U19_R2" | "U19_R3" | "ME_U19" | "U17_R1" | "U17_R2" | "ME_U17" | "MS_U17" | "SYRENKA" | "TOW";

/** Kadrowicz spoza ligowego świata gry: Polak w klubie zagranicznym (prawdziwy kadrowicz) albo junior z akademii (wirtualny). */
export interface KadrowiczPoza {
  id: string; // "rz:<slug>" (zagraniczny, prawdziwy) / "rw:<kat>:<rocznik>:<n>" (wirtualny junior)
  dna: number; // DNA wyglądu z trwałego id (dnaOsoby)
  imie: string;
  nazwisko: string;
  dataUr: string; // DD.MM.RRRR
  poz: "BR" | "OBR" | "POM" | "NAP";
  klub: string; // klub (zagraniczny / akademia)
  kraj?: string; // kraj klubu
  umiej: number; // OVR w skali gry
  realny: boolean;
  /** dorobek w kadrach: kategoria → [mecze, gole] (prawdziwy dorobek startowy + mecze w grze) */
  czapki: Partial<Record<Kat, [number, number]>>;
  debiut?: string;
  uraz?: string; // data RRRR-MM-DD do której pauzuje (urazy na kadrze)
  zrodlo?: string;
}

export interface PowolanyR { id: string; poz: "BR" | "OBR" | "POM" | "NAP"; klub: string; rez?: boolean; powod?: string }

/** Zgrupowanie (okno reprezentacyjne) jednej kadry. */
export interface ZgrupowanieR {
  id: string;
  kat: Kat;
  od: string; do: string; // RRRR-MM-DD
  ogloszenie: string; // data ogłoszenia powołań
  mecze: string[];
  miejsce?: string;
  obowiazkowe: boolean; // okno FIFA/turniej (art. 1 zał. 1 RSTP FIFA) — klub musi zwolnić zawodnika
  powolani?: PowolanyR[];
  /** szeroka kadra (lista wstępna) — tylko przed turniejami finałowymi; `powolani` to kadra wąska (ostateczna) + lista rezerwowa */ szeroka?: string[];
  zwolnieni?: { id: string; powod: string }[]; // odesłani do klubów (uraz, prośba klubu, zwolnienie z obowiązku)
  zakonczone?: boolean;
  kapitan?: string;
}

export interface OfertaPZPN { kat: Kat; data: string; wazna: string; pensja: number; cele: string[]; powod: string }
export interface SelekcjonerGracz { kat: Kat; od: string; cele: string[]; mecze: number; w: number; r: number; p: number; ocena: number; reczne?: Record<string, string[]> /* zgrupowanie → wybrani */ }

export interface ArchiwumR { sezon: number; kat: Kat; tekst: string }

export interface StanReprezentacji {
  wersja: 1;
  sezon: number; // rok jesieni bieżącego kalendarza
  dzien: number; // nrDnia ostatnio przetworzonego dnia
  rozgrywki: Record<string, RozgrywkiR>;
  mecze: Record<string, MeczR>;
  zgrupowania: ZgrupowanieR[];
  poza: Record<string, KadrowiczPoza>; // kadrowicze spoza ligi
  wyjechali?: Record<string, { imie: string; nazwisko: string; dataUr?: string; poz: KadrowiczPoza["poz"]; umiej: number; czapki: KadrowiczPoza["czapki"] }>; // obserwowani Polacy z ligi (gdy wyjadą za granicę — stają się kadrowiczami „poza”)
  ranking: { pkt: number; miejsce: number; data: string; hist: { data: string; pkt: number; miejsce: number }[] };
  kapitan?: string;
  archiwum: ArchiwumR[];
  gracz?: SelekcjonerGracz;
  oferta?: OfertaPZPN;
  selekcjonerzy?: Partial<Record<Kat, string>>; // zmiany selekcjonerów w trakcie gry (domyślnie — prawdziwi z danych)
  n: number; // licznik losowań
  zadania: { data: string; typ: string; rok: number; arg?: string }[]; // losowania / utworzenie rozgrywek w danym dniu
  ln?: { dywizja: string }; // dywizja Polski w Lidze Narodów (B po edycji 2026/27)
  tydzMsg?: { tydz: number; ile: number };
  /** łatka 1.13: dzień gry ostatniego dnia kalendarza (kariera zawodnika) — mecz kadry z powołanym zawodnikiem czeka na ten dzień */ dzisGry?: number;
}
