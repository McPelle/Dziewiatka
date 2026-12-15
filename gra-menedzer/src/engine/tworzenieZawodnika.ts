// Tworzenie i edycja wyglądu zawodnika — JEDEN moduł dla kariery menedżera i kariery zawodnika (docs/ZASADA_JEDNEGO_SILNIKA.md).
// Kreator kariery zawodnika (karieraZawodnika/kreator.ts) i kreator/edytor zawodnika menedżera (ui/EdytorZawodnika.tsx)
// wołają te same funkcje: propozycje twarzy (unikalne DNA), walidacja wyglądu, nadanie wyglądu (strażnik unikalności,
// rejestr wyglądu dla rendererów, waga, łagodny wpływ budowy na atrybuty). Ten sam wejściowy zestaw → to samo DNA i wygląd.
import type { StanGry, Zawodnik } from "./types";
import { haszDna, noweDna, zajeteDna } from "./dna";
import { unikalnyWyglad, ustawWygladOsoby, wplywWygladu, type WygladOsoby } from "./wygladOsoby";

export const WAGA_MIN = 45, WAGA_MAX = 120;

/** Propozycje twarzy: unikalne DNA (wolne w całym świecie gry). Deterministyczne dla ziarna (np. imię+nazwisko+data). */
export function propozycjeTwarzy(s: StanGry, ile = 6, ziarno = "twarz"): number[] {
  const zajete = zajeteDna(s); const out: number[] = [];
  for (let i = 0; out.length < ile && i < ile * 20; i++) { const d = haszDna(`kz:${ziarno}:${i}`); if (!zajete.has(d) && !out.includes(d)) out.push(d); }
  return out;
}
/** Wolne DNA (gdy kreator nie wybrał twarzy). */
export function wolneDna(s: StanGry): number { const zaj = zajeteDna(s); let x = noweDna(); while (zaj.has(x)) x = noweDna(); return x; }

/** Walidacja wyglądu z edytora (lista błędów po polsku). `wlasneDna` — DNA edytowanego zawodnika (jego twarz nie jest „zajęta”). */
export function walidujWyglad(s: StanGry, dna: number | undefined, w: WygladOsoby | undefined, wlasneDna?: number): string[] {
  const b: string[] = [];
  if (dna != null && (dna >>> 0) !== (wlasneDna ?? -1) >>> 0 && zajeteDna(s).has(dna >>> 0)) b.push("Ta twarz jest już zajęta — wybierz inną propozycję.");
  if (w) {
    if (typeof w !== "object" || typeof w.v !== "object") b.push("Wygląd: niepoprawne dane edytora.");
    else for (const [k, v] of Object.entries(w.v)) if (!Number.isFinite(v)) b.push(`Wygląd: pole ${k} ma złą wartość.`);
    const kg = w.v?.waga; if (kg != null && !(kg >= WAGA_MIN && kg <= WAGA_MAX)) b.push(`Waga od ${WAGA_MIN} do ${WAGA_MAX} kg.`);
  }
  return b;
}

export interface WejscieWygladu { dna: number; wyglad?: WygladOsoby; noga: Zawodnik["noga"]; bramkarz: boolean }

/** Wygląd po strażniku unikalności (noga zapisana w wyglądzie — cieszynka/ruch). Bez zmian w stanie. */
export function wygladDoNadania(s: StanGry, we: WejscieWygladu, pomin?: string): WygladOsoby | undefined {
  if (!we.wyglad || !Object.keys(we.wyglad.v ?? {}).length) return undefined;
  const inne = Object.values(s.zawodnicy).filter((x) => x.id !== pomin).map((x) => x.wyglad);
  return unikalnyWyglad({ wersja: 1, v: { ...we.wyglad.v, noga: we.noga === "lewa" ? 1 : we.noga === "obie" ? 2 : 0 } }, we.dna >>> 0, inne);
}

/** Nadaje zawodnikowi DNA i wygląd z edytora. Wpływ budowy na atrybuty liczony względem poprzedniego wyglądu
 *  (edycja nie kumuluje premii). `atrybuty` = czy ruszać atrybuty (kreator KZ dolicza wpływ sam, przed OVR). */
export function nadajWyglad(s: StanGry, z: Zawodnik, we: WejscieWygladu, o: { atrybuty?: boolean } = {}): WygladOsoby | undefined {
  const stary = z.wyglad;
  const w = wygladDoNadania(s, we, z.id);
  if (z.dna != null && (z.dna >>> 0) !== (we.dna >>> 0)) ustawWygladOsoby(z.dna, undefined);
  z.dna = we.dna >>> 0;
  delete z.twarz; // twarz z DNA + wygląd (dawne cechy wektorowe kreatora nie przykrywają portretu)
  if (w) z.wyglad = w; else delete z.wyglad;
  ustawWygladOsoby(z.dna, w);
  if (w?.v.waga != null) { z.waga = Math.round(w.v.waga * 10) / 10; z.wagaMeczowa = z.waga; }
  if (o.atrybuty !== false && z.atrybuty) {
    const przed = wplywWygladu(stary, we.bramkarz).atrybuty, po = wplywWygladu(w, we.bramkarz).atrybuty;
    for (const k of new Set([...Object.keys(przed), ...Object.keys(po)]) as Set<keyof typeof po>) {
      const d = (po[k] ?? 0) - (przed[k] ?? 0);
      if (d) z.atrybuty[k] = Math.max(1, Math.min(99, Math.round(z.atrybuty[k] + d)));
    }
  }
  return w;
}
