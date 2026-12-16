// Smaczki B (2.0.6) — stan, osoby śledzone w trybie, los z ziarna, dziennik. Osoby i „kto decyduje” — te same co w module
// rozgłosu 2.0.4 (osobyRozglosu, decydujeGracz): kariera zawodnika = postać gracza, kariera menedżera = kadra i akademia.
import type { StanGry, Zawodnik } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import { stanSwiata } from "../generatorSwiata/stan";
import { dataGry } from "../extranet";
import { osobyRozglosu, decydujeGracz } from "../rozglos/stan";
import type { OsobaB, StanSmaczkowB, WpisB } from "./typy";

export { decydujeGracz };
export function stanB(s: StanGry): StanSmaczkowB {
  const x = s as StanGry & { smaczkiB?: StanSmaczkowB };
  return (x.smaczkiB ??= { v: 1, osoby: {}, n: 0, kasaDruzyny: {} });
}
export const odczytB = (s: StanGry): StanSmaczkowB | undefined => (s as StanGry & { smaczkiB?: StanSmaczkowB }).smaczkiB;
export const dzienB = (s: StanGry) => s.licznikDni ?? 0;
const pad = (n: number) => String(n).padStart(2, "0");
export const isoB = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dataB = (s: StanGry): Date => dataGry(s);
export const txtB = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
export const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Los stały dla (ziarno świata, kontekst) — ten sam zapis daje te same wydarzenia w obu trybach. */
export const losB = (s: StanGry, ...cz: (string | number)[]): Rng => { let z = 0; try { z = stanSwiata(s).ziarno; } catch { /* świat bez kroniki */ } return rng(`smaczkiB|${z}|${cz.join("|")}`); };
export const nowyIdB = (s: StanGry, pref: string) => { const st = stanB(s); st.n = (st.n + 1) >>> 0; return `${pref}${dzienB(s).toString(36)}${st.n.toString(36)}`; };

/** Osoby liczone w tym trybie (wspólne z rozgłosem): postać gracza albo kadra i akademia klubu gracza. */
export const osobyB = (s: StanGry): string[] => osobyRozglosu(s);
export const czyKarieraZawodnika = (s: StanGry) => !!(s as StanGry & { karieraZawodnika?: unknown }).karieraZawodnika;

export function osobaB(s: StanGry, zid: string): OsobaB {
  const st = stanB(s);
  return (st.osoby[zid] ??= { zid, log: [], nowe: 0, swieta: [], obozy: [], ofertyTrenera: [], historiaTrenerow: [], uprawnienia: [], dysc: { sprawy: [], zolte: 0, pauza: 0, czerwone: 0, orzeczenia: [] }, testy: [], wyjazdy: [], sponsorzy: [], ofertySponsorow: [], rytualy: [], konflikty: [] });
}
export const osobaBOdczyt = (s: StanGry, zid: string): OsobaB | undefined => odczytB(s)?.osoby[zid];

/** Wpis do dziennika osoby (UI obu trybów; kariera zawodnika — także raport dnia). `punkt` — numer smaczku (16–30, 31 = hala/plaża). */
export function logB(s: StanGry, o: OsobaB, punkt: number, ikona: string, tekst: string, waga: 1 | 2 | 3 = 1) {
  const w: WpisB = { d: dzienB(s), data: txtB(dataB(s)), ikona, tekst, waga, punkt };
  const max = decydujeGracz(s, o.zid) ? 60 : 12; // zapis gry: kadra menedżera — krótszy dziennik na osobę
  o.log.unshift(w); if (o.log.length > max) o.log.length = max;
  o.nowe = Math.min(max, o.nowe + 1);
  const p = (o.punkty ??= {}); p[punkt] = (p[punkt] ?? 0) + 1;
}
/** Kariera zawodnika: nowe wpisy do raportu dnia (najstarszy pierwszy). */
export function odbierzNoweB(s: StanGry, zid: string): WpisB[] {
  const o = odczytB(s)?.osoby[zid]; if (!o?.nowe) return [];
  const l = o.log.slice(0, o.nowe).reverse(); o.nowe = 0; return l;
}
/** Klub seniorów zawodnika (akademia — klub macierzysty), poziom ligi. */
export function klubZ(s: StanGry, z: Zawodnik) { return z.klubId ? s.kluby[z.klubId] : undefined; }
export const wSeniorach = (s: StanGry, z: Zawodnik) => !!z.klubId && !!s.kluby[z.klubId]?.zawodnicy.includes(z.id);
/** Profesjonalista w rozumieniu przepisów: kontrakt (zawodnik kontraktowy lub zawodowy). */
export const maKontrakt = (z: Zawodnik) => z.kontraktTyp !== "amator";
export const pelne = (z: { imie?: string; nazwisko?: string }) => `${z.imie ?? ""} ${z.nazwisko ?? ""}`.trim();
/** Pensja miesięczna (zł): pensja za kolejkę × ok. 4 kolejki w miesiącu gry (zgodnie z kalendarzem ligi). */
export const pensjaMies = (z: Zawodnik) => Math.round((z.pensja ?? 0) * 4);
