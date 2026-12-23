// 2.1.21 (sesja 2, #87): przegląd klubów założonych w grze (generatorNowychKlubow — zgłoszenia do najniższej klasy ZPN
// w 16 województwach, co sezon). Tylko odczyt świata — ten sam widok w karierze menedżera i zawodnika.
import type { Klub, StanGry } from "./types";
import { wojKlubu } from "./regiony";

export interface NowyKlubWidok { id: string; nazwa: string; miasto: string; woj: string; liga: string; zalozony: number; status: "gra" | "wycofany" }
/** Kluby fikcyjne założone w trakcie gry (od najnowszych). `sezon` — tylko założone na ten sezon (zalozony = sezon + 1 przy zgłoszeniu). */
export function noweKlubySwiata(s: StanGry, o: { tylkoOstatnie?: boolean } = {}): NowyKlubWidok[] {
  const out: NowyKlubWidok[] = [];
  const ostatni = Math.max(0, ...Object.values(s.kluby).filter(jestNowy).map((k) => k.zalozony ?? 0));
  for (const k of Object.values(s.kluby)) {
    if (!jestNowy(k) || k.rozwiazany) continue;
    if (o.tylkoOstatnie && k.zalozony !== ostatni) continue;
    const liga = s.ligi.find((l) => l.kluby.includes(k.id))?.nazwa ?? "";
    out.push({ id: k.id, nazwa: k.nazwa, miasto: k.miasto, woj: k.woj ?? wojKlubu(k) ?? "", liga, zalozony: k.zalozony!, status: k.wycofany && k.pozaPiramida ? "wycofany" : "gra" });
  }
  return out.sort((a, b) => b.zalozony - a.zalozony || a.woj.localeCompare(b.woj) || a.nazwa.localeCompare(b.nazwa));
}
/** Pierwszy sezon gry: 2026/27 — kluby zgłoszone w grze mają rok założenia ≥ 2027 (zgłoszenie na sezon + 1). */
export const PIERWSZY_ROK_NOWYCH = 2027;
const jestNowy = (k: Klub) => k.prawdziwy === false && !k.wlasny && (k.zalozony ?? 0) >= PIERWSZY_ROK_NOWYCH && !k.pozaLiga && !(k.pozaPiramida && !k.wycofany);
