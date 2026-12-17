// Prawdziwe kariery (src/data/karieryRealne.ts → scripts/kariery/pobieranie/buduj.py) → etapy kariery gry (WpisKariery)
// i kariera reprezentacyjna (z.kadry). Każda kariera przechodzi przez naprawKariere (reguły spójności — sciezka.ts).
// Bez importu swiat.ts (swiat importuje ten moduł).
import { KARIERY_REALNE_DANE } from "../daneLeniwe"; // punkt 35: dane poza paczką startową (wczytajDaneGry)
import type { EtapRealny, KadraRealna, KarieraRealna } from "../../data/karieryRealneTypy";
import type { WpisKariery, Zawodnik } from "../types";
import { naprawKariere } from "./sciezka";

export const kluczRealny = (imie: string, nazwisko: string, dataUr?: string) => `${imie} ${nazwisko}|${dataUr ?? ""}`;
// Audyt 2026: nazwiska w kadrach odzyskały polskie znaki („Hladun” → „Hładun”), a baza karier bywa zapisana bez ogonków —
// zapasowe dopasowanie po kluczu bez znaków diakrytycznych (ta sama data urodzenia).
const bezZnakow = (t: string) => t.replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let _poFold: Map<string, KarieraRealna> | null = null;
export function karieraRealnaDane(imie: string, nazwisko: string, dataUr?: string): KarieraRealna | undefined {
  if (!dataUr) return undefined;
  const k = kluczRealny(imie, nazwisko, dataUr);
  const KARIERY_REALNE = KARIERY_REALNE_DANE.dane().KARIERY_REALNE;
  const d = KARIERY_REALNE[k]; if (d) return d;
  if (!_poFold) { _poFold = new Map(); for (const [kl, v] of Object.entries(KARIERY_REALNE)) { const f = bezZnakow(kl); if (!_poFold.has(f)) _poFold.set(f, v); } }
  return _poFold.get(bezZnakow(k));
}
/** Wersja bazy — zmiana danych wymusza odświeżenie historii w starych zapisach (swiat.ts → odswiezKarieryRealne). */
let _wersja = 0;
export const wersjaKarierRealnych = (): number => (_wersja ||= 3_000_000 + Object.keys(KARIERY_REALNE_DANE.dane().KARIERY_REALNE).length);

const rokUrodzenia = (dataUr?: string) => (dataUr && /\d{4}$/.test(dataUr) ? Number(dataUr.slice(-4)) : undefined);

export function etapDoWpisu(e: EtapRealny): WpisKariery {
  const w: WpisKariery = { klub: e.k, od: e.od, do: e.do, mecze: e.m ?? 0, gole: e.g ?? 0 };
  if (e.w) { w.wypozyczenie = true; if (e.z) w.z = e.z; }
  if (e.r) w.rez = { mecze: e.r[0], gole: e.r[1] };
  if (e.ck !== undefined) w.ck = e.ck;
  if (e.bez) w.bezStat = true;
  if (e.cz) w.czesciowe = true;
  return w;
}

/** Prawdziwa kariera seniorska do startu gry (sezon `sezon`) zakończona otwartym etapem w `aktualnyKlub`
 *  ("" = bez dopisywania obecnego klubu). Brak danych → undefined. */
export function karieraZDanych(sezon: number, imie: string, nazwisko: string, dataUr: string | undefined, aktualnyKlub: string): WpisKariery[] | undefined {
  const d = karieraRealnaDane(imie, nazwisko, dataUr);
  if (!d?.e.length) return undefined;
  const k = d.e.filter((e) => e.od <= sezon).map(etapDoWpisu);
  if (!k.length) return undefined;
  return naprawKariere(k, { sezon, rokUr: rokUrodzenia(dataUr), ...(aktualnyKlub ? { obecnyKlub: aktualnyKlub } : {}) });
}

/** Sezony etapu z prawdziwych danych (do rozwinięcia w profilu): dopasowanie po klubie i roku startu etapu. */
export function sezonyEtapu(z: Pick<Zawodnik, "imie" | "nazwisko" | "dataUr">, w: WpisKariery): EtapRealny["s"] {
  const d = karieraRealnaDane(z.imie, z.nazwisko, z.dataUr);
  return d?.e.find((e) => e.k === w.klub && e.od === w.od && !!e.w === !!w.wypozyczenie)?.s;
}
/** Kluby juniorskie (prawdziwe) — do „Ścieżki klubowej”. */
export function klubyJuniorskie(z: Pick<Zawodnik, "imie" | "nazwisko" | "dataUr">) {
  return karieraRealnaDane(z.imie, z.nazwisko, z.dataUr)?.j ?? [];
}

export function kadraDoWpisu(k: KadraRealna): NonNullable<Zawodnik["kadry"]>[number] {
  return { druzyna: k.d, od: k.od ?? undefined, do: k.do ?? null, mecze: k.m, gole: k.g, ...(k.deb ? { debiut: k.deb } : {}), ...(k.t?.length ? { turnieje: [...k.t] } : {}) };
}
const seniorska = (d: string) => !/U-?\d|olimp|\bB$/i.test(d);

/** Prawdziwa kariera reprezentacyjna → z.kadry i z.kadraStat (seniorska). `wGrze` — dorobek dopisany już w grze
 *  (stare zapisy): dodawany do prawdziwego bez podwójnego liczenia. */
export function kadryZDanych(z: Zawodnik, wGrze?: Map<string, { mecze: number; gole: number; od?: number }>): boolean {
  const d = karieraRealnaDane(z.imie, z.nazwisko, z.dataUr);
  const kd = d?.n ?? [];
  if (!kd.length && !wGrze?.size) return false;
  const lista = kd.map(kadraDoWpisu);
  for (const [druzyna, x] of wGrze ?? []) {
    if (x.mecze <= 0) continue;
    const w = lista.find((y) => y.druzyna === druzyna);
    if (w) { w.mecze += x.mecze; w.gole += x.gole; w.do = null; }
    else lista.push({ druzyna, od: x.od, do: null, mecze: x.mecze, gole: x.gole });
  }
  z.kadry = lista;
  const sen = lista.filter((x) => seniorska(x.druzyna));
  if (sen.length) {
    const g = sen.reduce((a, b) => (b.mecze > a.mecze ? b : a));
    z.kadraStat = { kraj: g.druzyna, mecze: g.mecze, gole: g.gole, ...(g.debiut ? { debiut: g.debiut } : g.od ? { debiut: String(g.od) } : {}) };
  }
  return true;
}
