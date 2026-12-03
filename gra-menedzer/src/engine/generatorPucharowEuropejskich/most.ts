// Most do generatora pucharów europejskich — JEDYNY moduł importowany statycznie (dzien.ts, UI). Silnik (gra.ts, symulacja,
// dane 420 klubów) ładuje się przez import() przy pierwszym dniu gry; do tego czasu dni są nadrabiane później (przetwarzanie
// po datach jest idempotentne). Odczyty stanu (mecz dnia, kontekst meczu) działają bez ładowania — czytają s.uefa z zapisu.
import type { StanGry } from "../types";
import type { MeczU, Rozg } from "./typy";

type Modul = typeof import("./gra");
let mod: Modul | null = null;
let obietnica: Promise<Modul> | null = null;
/** Ładuje silnik (idempotentne). */
export function zaladujUefa(): Promise<Modul> { return (obietnica ??= import("./gra").then((m) => (mod = m), (e) => { obietnica = null; throw e; })); }
export const uefaZaladowany = () => mod !== null;

const NAZWA: Record<Rozg, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };
const ETAP: Record<string, string> = { Q1: "I runda eliminacji", Q2M: "II runda eliminacji", Q2L: "II runda eliminacji", Q3M: "III runda eliminacji", Q3L: "III runda eliminacji", POM: "runda play-off eliminacji", POL: "runda play-off eliminacji", LP: "faza ligowa", KPO: "play-off fazy pucharowej", R16: "1/8 finału", QF: "ćwierćfinał", SF: "półfinał", F: "finał" };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Krok dnia (dzien.ts → dalejDzien). Gdy silnik jeszcze się ładuje — nic (dzień zostanie nadrobiony). */
export function uefaDzien(s: StanGry, data: Date): void {
  if (!mod) { zaladujUefa().catch(() => {}); return; }
  mod.dzienUefa(s, data);
}

export interface MeczUefaGracza { m: MeczU; nazwa: string; etap: string; rywal: string; uSiebie: boolean; para: [string, string] | null; puchar: { nazwa: string; dogrywka: boolean; neutralny: boolean; remis?: boolean; bilans?: { d: number; g: number } } }
/** Mecz UEFA klubu gracza w danym dniu (jeszcze nierozegrany) — do planu tygodnia i przycisku „na żywo”. */
export function meczUefaDnia(s: StanGry, data: Date): MeczUefaGracza | null {
  const sz = s.uefa; if (!sz?.mojKlub || sz.pozno) return null;
  const d = iso(data); const k = sz.mojKlub;
  const m = Object.values(sz.mecze).find((x) => x.data === d && x.gd == null && (x.d === k || x.g === k)); if (!m) return null;
  const uSiebie = m.d === k; const rk = uSiebie ? m.g : m.d;
  const rywId = rk.startsWith("pl:") ? rk.slice(3) : sz.goscie?.[rk];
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
  return (s as { _uefaNaZywo?: boolean })._uefaNaZywo ? { limit: 5, okna: 3, powrotne: false, lawka: 12, opis: "UEFA: 5 zmian w maks. 3 przerwach (+1 w dogrywce), 23 zawodników w protokole — Regulamin LM art. 55–56" } : null;
}
export function ustawMeczUefaNaZywo(s: StanGry, tak: boolean) { const x = s as { _uefaNaZywo?: boolean }; if (tak) x._uefaNaZywo = true; else delete x._uefaNaZywo; }
