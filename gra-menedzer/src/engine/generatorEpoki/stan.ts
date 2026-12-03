// Stan generatora epoki w zapisie gry (s.epoka): zwięzłe rejestry „historii alternatywnej” świata — co się zmieniło
// od startu kariery (kluby, nazwy, ligi, stadiony, trenerzy, sędziowie, legendy, rekordy, pokolenia).
// Tekst wiadomości i kroniki powstaje deterministycznie z ziarna świata i danych zdarzenia (zapis nie puchnie).
import type { StanGry } from "../types";
import { stanSwiata } from "../generatorSwiata/stan";

/** Rodzaje zdarzeń epoki (statystyki + kronika). */
export type RodzajZmiany =
  | "nowyKlub" | "dolaczenie" | "upadek" | "reaktywacja" | "fuzja" | "pozaPiramida" | "powrotDoPiramidy"
  | "zmianaNazwy" | "sponsorKlubu" | "koniecSponsoraKlubu" | "sponsorLigi" | "reorganizacja" | "rozmiarGrup"
  | "stadionNowy" | "stadionRozbudowa" | "oswietlenie" | "murawa" | "trenerAwans" | "trenerLicencja" | "trenerEmerytura"
  | "sedziaAwans" | "sedziaKoniec" | "sedziaNowy" | "legenda" | "rekord" | "zlotePokolenie" | "korekta";

/** Zwięzły wpis rejestru epoki. */
export interface ZmianaEpoki { s: number; r: RodzajZmiany; k?: string; t: string }

/** Wiersz kroniki sezonu: liga → mistrz, ostatni, król strzelców. */
export interface SezonEpoki { s: number; l: { n: string; m: string; o: string; ks?: string; g?: number }[] }

/** Statystyki sezonu (stabilność świata + pokolenia). */
export interface StatSezonu {
  s: number; kluby: number; wPiramidzie: number; rozmiary: number[]; zawodnicy: number; sredniWiek: number; u21: number;
  emerytury: number; debiuty: number; wychowankowie: number; zmiany: Partial<Record<RodzajZmiany, number>>;
}

/** Członek Galerii Sław epoki (legendy powstałe W TRAKCIE gry). */
export interface Slawa { s: number; typ: "zawodnik" | "snajper" | "trener" | "sedzia"; kto: string; klub: string; opis: string; mecze?: number; gole?: number }

/** Rekord epoki (pobity w trakcie gry). */
export interface RekordEpoki { klucz: string; etykieta: string; wartosc: number; kto: string; sezon: number }

/** Kariera trenera AI widziana przez epokę. */
export interface KarieraTreneraAI { n: string; kluby: [string, number, number | null, number][]; tytuly: number; awanse: number; spadki: number; naj: number; lic?: string }

export interface SponsorLigi { sponsor: string | null; od: number; do: number }
export interface SponsorKlubu { nazwaBazowa: string; sponsor: string; od: number; do: number }

export interface StanEpoki {
  wersja: 1;
  startSezon: number;
  /** liga (nazwa wewnętrzna) → bieżący sponsor tytularny */
  ligi: Record<string, SponsorLigi>;
  /** id klubu → sponsor tytularny w nazwie */
  sponsorzyKlubow: Record<string, SponsorKlubu>;
  zmiany: ZmianaEpoki[];
  sezony: SezonEpoki[];
  stat: StatSezonu[];
  galeria: Slawa[];
  rekordy: Record<string, RekordEpoki>;
  trenerzy: Record<string, KarieraTreneraAI>;
  /** id klubu → sezon ostatniej wzmianki o „złotym pokoleniu” */
  pokolenia: Record<string, number>;
  /** nazwy klubów znane epoce (do wykrywania nowych / powrotów) */
  znane: Record<string, string>;
  ost?: number; // ostatni przetworzony sezon
}

type ZEpoka = StanGry & { epoka?: StanEpoki };

const LIMIT_ZMIAN = 1500;

export function stanEpoki(s: StanGry): StanEpoki {
  const x = s as ZEpoka;
  if (!x.epoka) {
    x.epoka = { wersja: 1, startSezon: stanSwiata(s).startSezon, ligi: {}, sponsorzyKlubow: {}, zmiany: [], sezony: [], stat: [], galeria: [], rekordy: {}, trenerzy: {}, pokolenia: {}, znane: {} };
    for (const l of s.ligi) for (const id of l.kluby) if (s.kluby[id]) x.epoka.znane[id] = s.kluby[id].nazwa;
  }
  const e = x.epoka;
  e.ligi ??= {}; e.sponsorzyKlubow ??= {}; e.zmiany ??= []; e.sezony ??= []; e.stat ??= []; e.galeria ??= []; e.rekordy ??= {}; e.trenerzy ??= {}; e.pokolenia ??= {}; e.znane ??= {};
  return e;
}

export function zapiszZmiane(e: StanEpoki, z: ZmianaEpoki) {
  e.zmiany.push(z);
  if (e.zmiany.length > LIMIT_ZMIAN) e.zmiany = e.zmiany.slice(-LIMIT_ZMIAN);
}

/** Ziarno świata (wspólne z generatorem świata — ta sama kariera = ta sama historia). */
export const ziarnoEpoki = (s: StanGry) => stanSwiata(s).ziarno;
