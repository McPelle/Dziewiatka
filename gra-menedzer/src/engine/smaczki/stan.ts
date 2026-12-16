// Smaczki (2.0.6) — stan, osoby śledzone w trybie, los z ziarna świata, dziennik osoby. Bez zależności od karieraZawodnika/
// (moduł wspólny). Lista osób i „kto decyduje” — te same funkcje co rozgłos 2.0.4 (rozglos/stan.ts), nie kopie.
import type { StanGry, Zawodnik } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import { stanSwiata } from "../generatorSwiata/stan";
import { dataGry } from "../extranet";
import { osobyRozglosu, decydujeGracz as decydujeGraczR } from "../rozglos/stan";
import type { KlubS, OsobaS, StanSmaczkow, WpisLogS, KodSmaczku } from "./typy";

type ZSmaczkami = StanGry & { smaczki?: StanSmaczkow };
export function stanSmaczkow(s: StanGry): StanSmaczkow {
  const x = s as ZSmaczkami;
  return (x.smaczki ??= { v: 1, osoby: {}, kluby: {}, plebiscyty: [], n: 0 });
}
export const odczytSmaczkow = (s: StanGry): StanSmaczkow | undefined => (s as ZSmaczkami).smaczki;

/** Osoby, które liczy ten tryb: kariera zawodnika — postać gracza; kariera menedżera — kadra i akademia klubu gracza. */
export const osobySmaczkow = (s: StanGry): string[] => osobyRozglosu(s);
/** Kto decyduje o sprawach osobistych: kariera zawodnika — gracz (swoja postać); menedżer — AI zawodnika. */
export const decydujeGracz = (s: StanGry, zid: string): boolean => decydujeGraczR(s, zid);
/** Sprawy klubowe osoby (program rehabilitacji, plan diety): menedżer decyduje za swoich zawodników, w karierze zawodnika — gracz za siebie. */
export const decydujeGraczKlub = (s: StanGry, zid: string): boolean => decydujeGracz(s, zid) || (!czyKZ(s) && s.zawodnicy[zid]?.klubId === s.mojKlub);
export const czyKZ = (s: StanGry): boolean => !!(s as StanGry & { karieraZawodnika?: unknown }).karieraZawodnika;

// Dzień smaczków = dzień kalendarza gry (nie licznik kroków): kalendarz gry potrafi przeskoczyć niedzielę albo kilka dni
// przerwy — hak dnia (dzien.ts) nadrabia wtedy pominięte daty jedna po drugiej, ustawiając `nadpiszDzienS`.
let nadpis: Date | null = null;
/** Tylko dla haka dnia (nadrabianie pominiętych dat kalendarza). */
export function nadpiszDzienS(d: Date | null) { nadpis = d; }
export const dzisData = (s: StanGry): Date => (nadpis ? new Date(nadpis.getTime()) : dataGry(s));
/** Numer dnia (dni od 1970-01-01 wg daty gry) — terminy decyzji, „niedawno”, wpisy dziennika. */
export const dzienS = (s: StanGry): number => { const d = dzisData(s); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
const pad = (n: number) => String(n).padStart(2, "0");
export const isoS = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dzisIsoS = (s: StanGry) => isoS(dzisData(s));
export const dataTxtS = (s: StanGry) => { const d = dzisData(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
/** „MM-DD” dzisiaj. */
export const mmdd = (s: StanGry) => dzisIsoS(s).slice(5);
export const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Ziarno świata (stałe dla zapisu) — ten sam zapis daje te same smaczki w każdym trybie. */
export function ziarnoS(s: StanGry): number { try { return stanSwiata(s).ziarno; } catch { return 0; } }
/** Los stały dla (ziarno świata, kontekst). Klucz zawiera osobę i dzień — wynik nie zależy od tego, ile innych osób liczy tryb. */
export const losS = (s: StanGry, ...cz: (string | number)[]): Rng => rng(`smaczki|${ziarnoS(s)}|${cz.join("|")}`);
/** Liczba 0..1 stała dla (osoba, cecha) — „charakter” osoby w smaczkach (z DNA i id). */
export const cechaOsoby = (z: Zawodnik, cecha: string): number => rng(`smaczki-osoba|${z.dna ?? 0}|${z.id}|${cecha}`).f();

export function nowyIdS(s: StanGry, pref: string, zid: string): string { return `${pref}${zid.slice(-4)}${dzienS(s).toString(36)}${Math.floor(losS(s, "id", zid, pref).f() * 1e6).toString(36)}`; }

/** Wpis do dziennika osoby. */
export function logS(s: StanGry, o: OsobaS, kod: KodSmaczku, ikona: string, tekst: string, waga: 1 | 2 | 3 = 1) {
  const w: WpisLogS = { d: dzienS(s), data: dataTxtS(s), ikona, tekst, waga, kod };
  o.log.unshift(w); if (o.log.length > 60) o.log.length = 60;
  o.nowe = Math.min(60, o.nowe + 1);
}
/** Kariera zawodnika: nowe wpisy do raportu dnia (najstarszy pierwszy). */
export function odbierzNoweSmaczkow(s: StanGry, zid: string): WpisLogS[] {
  const o = odczytSmaczkow(s)?.osoby[zid]; if (!o?.nowe) return [];
  const l = o.log.slice(0, o.nowe).reverse(); o.nowe = 0; return l;
}

export function klubS(s: StanGry, klubId: string): KlubS {
  const st = stanSmaczkow(s);
  return (st.kluby[klubId] ??= { galeria: [], rekordy: [], pilkarzMiesiaca: [] });
}

/** Czy zdarzenie tego rodzaju było u osoby w ostatnich `dni` dniach (bez powtórek). Zapisuje dzień, gdy `zapisz`. */
export function niedawno(s: StanGry, o: OsobaS, rodzaj: string, dni: number, zapisz = true): boolean {
  const d = dzienS(s); const ost = o.ost[rodzaj];
  if (ost != null && d - ost < dni) return true;
  if (zapisz) o.ost[rodzaj] = d;
  return false;
}
/** Poziom klubu osoby (seniorzy) albo o dwa niżej dla akademii (jak w rozgłosie). */
export function poziomOsoby(s: StanGry, z: Zawodnik): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return 9;
  return k.zawodnicy.includes(z.id) ? k.poziom : Math.min(9, k.poziom + 2);
}
/** Amator łączący piłkę z pracą/nauką (IV liga i niżej oraz umowy amatorskie wyżej). */
export const amatorOsoby = (s: StanGry, z: Zawodnik): boolean => z.kontraktTyp !== "zawodowy" && (poziomOsoby(s, z) >= 5 || z.kontraktTyp === "amator");
