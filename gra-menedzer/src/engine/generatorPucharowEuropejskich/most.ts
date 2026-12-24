// Most do generatora pucharów europejskich — JEDYNY moduł importowany statycznie (dzien.ts, UI). Silnik (gra.ts, symulacja,
// dane 420 klubów) ładuje się przez import() przy pierwszym dniu gry; do tego czasu dni są nadrabiane później (przetwarzanie
// po datach jest idempotentne). Odczyty stanu (mecz dnia, kontekst meczu) działają bez ładowania — czytają s.uefa z zapisu.
import type { StanGry } from "../types";
import type { MeczU, Rozg } from "./typy";
import { nalozKalibracjeRywala, zdejmijKalibracjeRywala } from "./kalibracjaGosci";

type Modul = typeof import("./gra");
let mod: Modul | null = null;
let obietnica: Promise<Modul> | null = null;
/** Ładuje silnik (idempotentne). */
export function zaladujUefa(): Promise<Modul> { return (obietnica ??= import("./gra").then((m) => (mod = m), (e) => { obietnica = null; throw e; })); }
export const uefaZaladowany = () => mod !== null;
/** Silnik i prawdziwe kadry klubów europejskich — wszystko, czego dzień gry używa synchronicznie. Gra czeka na to przed nową
 *  grą i wczytaniem zapisu (ui/zapis.ts: wczytajDaneGry). Bez tego pierwsze dni nowej gry zależały od stanu procesu: jeśli
 *  silnik załadowała już poprzednia gra w tej sesji, UEFA grała od pierwszego dnia, a w świeżej sesji dni czekały na import()
 *  (inna kolejność losowań, inny świat przy tym samym ziarnie — scripts/latka113/tester.ts, sekcja E). */
export function przygotujUefa(): Promise<void> { return zaladujUefa().then((m) => m.wczytajKadryEuro()).then(() => undefined); }

const NAZWA: Record<Rozg, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };
const ETAP: Record<string, string> = { Q1: "I runda eliminacji", Q2M: "II runda eliminacji", Q2L: "II runda eliminacji", Q3M: "III runda eliminacji", Q3L: "III runda eliminacji", POM: "runda play-off eliminacji", POL: "runda play-off eliminacji", LP: "faza ligowa", KPO: "play-off fazy pucharowej", R16: "1/8 finału", QF: "ćwierćfinał", SF: "półfinał", F: "finał" };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Krok dnia (dzien.ts → dalejDzien). Gdy silnik jeszcze się ładuje — nic (dzień zostanie nadrobiony). */
export function uefaDzien(s: StanGry, data: Date): void {
  if (!mod) { zaladujUefa().catch(() => {}); return; }
  mod.dzienUefa(s, data);
}

/** Łatka 1.6.5: przy zmianie sezonu (sezon.ts) — od razu sezon UEFA z listą dostępu (polskie drużyny), zanim powstanie drabinka
 *  STS Pucharu Polski (drużyny UEFA wchodzą od 1/16). Bez załadowanego silnika — nic (sezon powstanie pierwszego dnia gry). */
export function zalozSezonUefa(s: StanGry, data: Date): void {
  if (!mod) return;
  try { mod.zalozSezon(s, data, true); } catch (e) { console.warn("UEFA — sezon przy zmianie sezonu", e); }
}

export interface MeczUefaGracza { m: MeczU; nazwa: string; etap: string; rywal: string; uSiebie: boolean; para: [string, string] | null; puchar: { nazwa: string; dogrywka: boolean; neutralny: boolean; remis?: boolean; bilans?: { d: number; g: number } } }
/** Mecz UEFA klubu gracza w danym dniu (jeszcze nierozegrany) — do planu tygodnia i przycisku „na żywo”. */
export function meczUefaDnia(s: StanGry, data: Date): MeczUefaGracza | null {
  const sz = s.uefa; if (!sz?.mojKlub || sz.pozno) return null;
  const d = iso(data); const k = sz.mojKlub;
  const m = Object.values(sz.mecze).find((x) => x.data === d && x.gd == null && (x.d === k || x.g === k)); if (!m) return null;
  const uSiebie = m.d === k; const rk = uSiebie ? m.g : m.d;
  const rywId = rk.startsWith("pl:") ? rk.slice(3) : sz.goscie?.[rk];
  if (mod) mod.zarejestrujStrojeGosci(s); else zaladujUefa().then((m) => m.zarejestrujStrojeGosci(s), () => {}); // prawdziwe stroje rywala po wczytaniu zapisu
  const para: [string, string] | null = rywId && s.kluby[rywId] ? (uSiebie ? [s.mojKlub, rywId] : [rywId, s.mojKlub]) : null;
  let bilans: { d: number; g: number } | undefined;
  if (m.n === 2 && m.para) { const p = sz.rozg[m.r].pary[m.e]?.find((x) => x.id === m.para); const m1 = p ? sz.mecze[p.mecze[0]] : undefined; if (m1?.gd != null) bilans = { d: m1.gg!, g: m1.gd }; }
  const etap = m.e === "LP" ? `faza ligowa, ${m.md}. kolejka` : `${ETAP[m.e]}${m.n === 1 ? ", 1. mecz" : m.n === 2 ? ", rewanż" : ""}`;
  return { m, nazwa: NAZWA[m.r], etap, rywal: sz.uczestnicy[rk]?.nazwa ?? rk, uSiebie, para,
    puchar: { nazwa: `${NAZWA[m.r]} — ${etap}`, dogrywka: m.n === 2 || m.e === "F", neutralny: !!m.neutr, ...(m.n === 1 || m.e === "LP" ? { remis: true } : {}), ...(bilans ? { bilans } : {}) } };
}
/** Kontekst rozgrywek meczu UEFA klubu gracza (dla generatora strojów/herbów, transmisji): rozgrywki, etap, neutralny teren. */
export function kontekstMeczuUefa(s: StanGry, data: Date): { rozgrywki: Rozg; nazwa: string; etap: string; neutralny: boolean; godz: string } | null {
  const x = meczUefaDnia(s, data); return x ? { rozgrywki: x.m.r, nazwa: x.nazwa, etap: x.etap, neutralny: !!x.m.neutr, godz: x.m.godz } : null;
}
/** Zasady zmian w meczu UEFA (meczNaZywo.zasadyZmian): 5 zmian w 3 przerwach, 12 rezerwowych (Regulamin LM art. 55–56). */
export function zasadyZmianUefa(s: StanGry): { limit: number; okna: number; powrotne: boolean; lawka: number; opis: string } | null {
  return (s as { _uefaNaZywo?: boolean })._uefaNaZywo ? { limit: 5, okna: 3, powrotne: false, lawka: 12, opis: "UEFA: 5 zmian w maks. 3 przerwach (+1 w dogrywce), 23 zawodników w protokole" } : null;
}
/** Tryb meczu UEFA na żywo. `para` (MeczUefaGracza.para): zagraniczny rywal dostaje na czas meczu nakładkę kalibracji UEFA (+δ,
 *  kalibracjaGosci.ts — ta sama skala co w symulacji klubów AI); koniec/anulowanie meczu przywraca umiejętności. */
export function ustawMeczUefaNaZywo(s: StanGry, tak: boolean, para?: [string, string] | null) {
  const x = s as { _uefaNaZywo?: boolean };
  if (tak) { x._uefaNaZywo = true; nalozKalibracjeRywala(s, s.uefa, para?.find((id) => id !== s.mojKlub)); }
  else { delete x._uefaNaZywo; zdejmijKalibracjeRywala(s); }
}

/** Mecze UEFA klubu gracza po zakończeniu sezonu ligowego (finały LM/LE/LK, gdy liga już skończona): najbliższy nierozegrany mecz
 *  (z klubem-gościem przygotowanym do meczu na żywo). Pusta lista, gdy silnik niezaładowany albo brak takich meczów. */
export function meczeUefaPoSezonie(s: StanGry): MeczUefaGracza[] {
  const sz = s.uefa; if (!mod || !s.koniecSezonu || !sz?.mojKlub || sz.pozno) return [];
  const k = sz.mojKlub; const od = sz.przetworzono ?? "";
  const lista = Object.values(sz.mecze).filter((m) => m.gd == null && m.data > od && (m.d === k || m.g === k)).sort((a, b) => a.data.localeCompare(b.data));
  const out: MeczUefaGracza[] = [];
  for (const m of lista) {
    const r = m.d === k ? m.g : m.d; if (!r.startsWith("pl:")) mod.klubGoscia(s, sz, r);
    const [y, mm, d] = m.data.split("-").map(Number); const x = meczUefaDnia(s, new Date(y, mm - 1, d)); if (x) out.push(x);
  }
  return out;
}
/** Rozgrywa sezon UEFA do dnia meczu po lidze (mecz gracza: na żywo — gdy ustawiono s.meczLiveUefa — albo silnikiem gry). */
export function rozegrajUefaPoSezonie(s: StanGry, data: string) {
  if (!mod) return; const [y, mm, d] = data.split("-").map(Number); mod.dzienUefa(s, new Date(y, mm - 1, d));
}

/** Paczka P3 — Superpuchar UEFA: klub-gość (prawdziwa kadra, stroje) dla rywala zagranicznego z klucza UEFA. Bez załadowanego
 *  silnika — undefined (przycisk meczu pojawi się po załadowaniu). */
export function goscSuperpucharuUefa(s: StanGry, k: string): string | undefined {
  const sz = s.uefa; if (!sz || !sz.uczestnicy[k]) return undefined;
  if (!mod) { zaladujUefa().catch(() => {}); return undefined; }
  try { const id = mod.klubGoscia(s, sz, k); mod.zarejestrujStrojeGosci(s); return id; } catch { return undefined; }
}
