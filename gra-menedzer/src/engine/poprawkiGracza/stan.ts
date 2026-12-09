// Stan poprawek gracza + deterministyczne losowanie z ziarna (DNA kariery, data, kontekst, licznik).
import { haszDna, losDna } from "../dna";
import type { StanGry } from "../types";
import type { StanPoprawek } from "./typy";
import { przytnijSkrzynke } from "../skrzynka";

export const WERSJA_POPRAWEK = 1;

/** Stan poprawek (tworzony przy pierwszym użyciu — stare zapisy działają bez migracji). */
export function stanPoprawek(s: StanGry): StanPoprawek {
  const st = (s.poprawki ??= { wersja: WERSJA_POPRAWEK, siecSkautow: [], zaproszenia: [], ksiegaSponsorow: [], prosbyTesty: [], odmowyPrzedluzen: {}, numeryDokupione: {}, testyPrzedluzone: [], licznik: 0 });
  st.siecSkautow ??= []; st.zaproszenia ??= []; st.ksiegaSponsorow ??= []; st.prosbyTesty ??= [];
  st.odmowyPrzedluzen ??= {}; st.numeryDokupione ??= {}; st.testyPrzedluzone ??= []; st.licznik ??= 0;
  return st;
}

/** Migracja zapisu (ui/zapis.ts): pusty stan, sprzątanie odwołań do nieistniejących zawodników/klubów. */
export function migrujPoprawki(s: StanGry): void {
  const st = stanPoprawek(s);
  st.wersja = WERSJA_POPRAWEK;
  st.prosbyTesty = st.prosbyTesty.filter((p) => s.zawodnicy?.[p.zId] && s.kluby?.[p.klubId]);
  st.zaproszenia = st.zaproszenia.filter((z) => Array.isArray(z.odpowiedzi)).slice(-6);
  st.ksiegaSponsorow = st.ksiegaSponsorow.slice(0, 120);
  for (const k of Object.keys(st.odmowyPrzedluzen)) if (!s.zawodnicy?.[k]) delete st.odmowyPrzedluzen[k];
}

/** Ziarno kariery (stałe dla zapisu): trener + klub startowy. */
export function ziarnoKariery(s: StanGry): string { return `${s.trenerDna ?? 0}|${s.mojKlub}`; }

/** Deterministyczny generator liczb [0,1) z kontekstu (ziarno kariery + klucze). */
export function rngP(s: StanGry, ...klucze: (string | number | undefined)[]): () => number {
  return losDna(haszDna([ziarnoKariery(s), ...klucze.map((k) => String(k ?? ""))].join("|")));
}
export const wybierzR = <T>(r: () => number, t: readonly T[]): T => t[Math.floor(r() * t.length) % t.length];
export const intR = (r: () => number, a: number, b: number) => a + Math.floor(r() * (b - a + 1));

export function wiadomoscP(s: StanGry, tekst: string): void {
  if (!Array.isArray(s.wiadomosci)) return;
  if (s.wiadomosci.slice(0, 8).some((w) => w.tekst === tekst)) return;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
}
export const dzienGryP = (s: StanGry) => s.licznikDni ?? 0;
export const kolejekLigi = (s: StanGry) => Math.max(1, s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.terminarz.length ?? 30);
