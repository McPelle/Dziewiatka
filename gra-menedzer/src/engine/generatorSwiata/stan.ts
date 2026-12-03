// Stan generatora świata w zapisie gry (s.kronikaSwiata): ziarno świata, zwięzłe wpisy kroniki (tekst odtwarzany
// deterministycznie z ziarna i danych wpisu — zapis nie puchnie od gotowych artykułów) i pamięć detektorów zdarzeń.
import type { StanGry } from "../types";

export type TypWpisu =
  | "wynik" | "pogrom" | "derby" | "seria" | "seriaP" | "lider" | "rocznica" | "jubileuszM" | "jubileuszG" | "jubileuszK"
  | "powrot" | "transfer" | "odejscie" | "rekordM" | "rekordG" | "rekordW" | "debiut" | "trener" | "awans" | "spadek" | "mistrz"
  | "tradycja" | "epoka"; // „epoka” — zdarzenia historii alternatywnej świata (engine/generatorEpoki/teksty.ts)

/** Zwięzły wpis kroniki: tekst (nagłówek, lead, medium) powstaje z (ziarno, wpis) — zawsze ten sam. */
export interface WpisKroniki {
  k: string;               // id klubu
  s: number;               // sezon
  kol: number;             // kolejka (0 = przed sezonem / przerwa)
  t: TypWpisu;
  d: Record<string, string | number>; // dane zdarzenia (nazwy zapisane — zawodnik może już nie istnieć)
  n: number;               // „licznik unikalności” — wybrany przy tworzeniu tak, by nagłówek się nie powtórzył
  w: 1 | 2 | 3;            // waga (3 = kamień milowy)
}

export interface MetaKroniki {
  ost?: string;                          // „sezon|kolejka” ostatnio przetworzonego stanu
  trIdx?: number;                        // ile wpisów rejestru transferów już przetworzono
  jub: Record<string, number[]>;         // id zawodnika → [ostatni próg meczów w klubie, goli w klubie, meczów w karierze]
  rek: Record<string, number[]>;         // id klubu → [rekord występów pobity?, rekord goli pobity?, największa wygrana (różnica)]
  ser: Record<string, number>;           // id klubu → ostatnio odnotowana seria
  lid: Record<string, string>;           // nazwa ligi → id lidera (po ostatnim przetworzeniu)
  poz: Record<string, number>;           // id klubu → poziom w poprzednim sezonie (awanse/spadki)
  tre: Record<string, string>;           // id klubu → trener (zmiany szkoleniowców)
  roc: Record<string, number>;           // id klubu → rok ostatnio odnotowanej rocznicy
  centralne: Record<string, 0 | 1>;      // id klubu → czy szczebel centralny (ustalone przy pierwszym zobaczeniu)
  ps: Record<string, number>;            // id klubu → poziom na starcie gry (symulacja wsteczna)
  uzyte: number[];                       // hasze użytych nagłówków (unikalność)
  sez: Record<string, number[][]>;       // id klubu → zakończone sezony w grze: [sezon, poziom, miejsce, drużyn, wynik 0=utrz. 1=awans 2=spadek 3=mistrz]
  rekW: Record<string, string>;          // id klubu → „a:b|opis” najwyższej wygranej w grze
  wyn: Record<string, number>;           // nazwa ligi → ile kolejek wyników przetworzono
  wynSez?: number;                       // sezon, którego dotyczy `wyn`
  zam?: number;                          // ostatni sezon, którego tabelę końcową zapisano
  sezOst?: number;                       // ostatni sezon, dla którego wygenerowano wpisy „na start sezonu”
}

export interface StanKronikiSwiata { wersja: 1; ziarno: number; startSezon: number; wpisy: WpisKroniki[]; meta: MetaKroniki }

type ZKronika = StanGry & { kronikaSwiata?: StanKronikiSwiata };

/** Stan generatora (tworzony przy pierwszym użyciu — stare zapisy dostają go automatycznie). */
export function stanSwiata(s: StanGry): StanKronikiSwiata {
  const x = s as ZKronika;
  if (!x.kronikaSwiata) {
    const start = Math.min(s.sezon, ...(s.historia ?? []).map((h) => h.sezon), ...(s.trenerKariera ?? []).map((t) => t.od ?? s.sezon));
    // ziarno: z niezmiennych cech kariery (stare zapisy dostają zawsze to samo), potem zapisane na stałe
    let h = 2166136261;
    for (const c of `${s.sciezka}|${start}|${s.mojKlub}|${s.trenerSeed ?? s.trener}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    x.kronikaSwiata = { wersja: 1, ziarno: h, startSezon: start, wpisy: [], meta: { jub: {}, rek: {}, ser: {}, lid: {}, poz: {}, tre: {}, roc: {}, centralne: {}, ps: {}, uzyte: [], sez: {}, rekW: {}, wyn: {} } };
    for (const k of Object.values(s.kluby)) x.kronikaSwiata.meta.ps[k.id] = k.poziom;
  }
  const m = x.kronikaSwiata.meta;
  m.jub ??= {}; m.rek ??= {}; m.ser ??= {}; m.lid ??= {}; m.poz ??= {}; m.tre ??= {}; m.roc ??= {}; m.centralne ??= {}; m.ps ??= {}; m.uzyte ??= []; m.sez ??= {}; m.rekW ??= {}; m.wyn ??= {};
  return x.kronikaSwiata;
}

/** Poziom klubu na starcie gry (klub dodany później — od pierwszego zobaczenia). */
export function poziomStartowy(s: StanGry, klubId: string): number {
  const st = stanSwiata(s);
  if (st.meta.ps[klubId] == null) st.meta.ps[klubId] = s.kluby[klubId]?.poziom ?? 9;
  return st.meta.ps[klubId];
}

/** Migracja / wczytanie zapisu: zapewnia stan generatora świata. */
export function zapewnijKronikeSwiata(s: StanGry): void { stanSwiata(s); }
