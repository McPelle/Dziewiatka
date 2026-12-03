// Prawdziwe flagi kibiców (src/data/flagiKibicow.ts) — dane ładowane leniwie (import()), żeby nie powiększać paczki startowej.
// Do czasu wczytania kulturaTrybun używa danych z grupyKibicow.ts; wczytanie startuje przy pierwszym imporcie flagi.ts.
// Rezerwy („Wisła Kraków II”, „KS Xyz II/KS”) dziedziczą flagi pierwszej drużyny.
import type { FlagaRealna } from "../data/flagiKibicowTypy";

let DANE: Record<string, FlagaRealna[]> | null = null;
let obietnica: Promise<void> | null = null;

/** Wczytuje dane flag (raz); bezpieczne do wielokrotnego wołania. */
export function wczytajFlagiKibicow(): Promise<void> {
  if (DANE) return Promise.resolve();
  return (obietnica ??= import("../data/flagiKibicow").then((m) => { DANE = m.FLAGI_KIBICOW; }, () => { obietnica = null; }));
}
export const flagiKibicowWczytane = () => DANE !== null;

const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
/** Nazwa pierwszej drużyny dla rezerw (jak scripts/kibice/lista.ts i ui/Herb.tsx), inaczej null. */
export const pierwszaDruzyna = (n: string): string | null => (REZERWA.test(n) ? n.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim() : null);

/** Prawdziwe flagi klubu (z dziedziczeniem rezerw) albo undefined (brak danych lub jeszcze niewczytane). */
export function flagiRealneKlubu(nazwa: string): FlagaRealna[] | undefined {
  if (!DANE) return undefined;
  const w = DANE[nazwa];
  if (w?.length) return w;
  const p = pierwszaDruzyna(nazwa);
  return p ? DANE[p] : undefined;
}
