// Wartość ekspozycji: miejsce wpływa na wartość umowy. Koszulka (pierś) najdroższa, potem rękaw, plecy, spodenki; stadion
// i program tańsze. Klauzula UEFA: sponsor pleców/spodenek traci koszulkę w meczach europejskich (UEFA art. 26.01, 28) —
// umowy na te miejsca podpisywane przez klub grający w pucharach są tańsze (rabat wliczony w ofertę), a sponsor dostaje
// zastępczo bandy/program. Konflikt branżowy ze sponsorem tytularnym ligi = mniej nośników → niższa oferta.
// Moduł BEZ importu sezon.ts (sezon.ts woła mnoznikOferty w ofertySponsorow).
import type { SponsorTyp, StanGry } from "../types";
import { konfliktySponsorow } from "../generatorBrandinguLig/konflikty";
import { rozgrywkiMeczu } from "../generatorNaszywek/rozgrywki";
import { zasadyReklam, type MiejsceEkspozycji, type MiejsceStroju } from "./zasady";

/** Względna wartość medialna miejsca (pierś = 1). */
export const WAGA_EKSPOZYCJI: Record<MiejsceEkspozycji, number> = {
  piers: 1, rekaw: 0.35, plecyGora: 0.3, plecyDol: 0.3, kark: 0.1, spodenki: 0.2,
  naming: 0.6, trybuna: 0.2, bandyLED: 0.25, banery: 0.1, scianka: 0.2, tablica: 0.15, tunel: 0.08, lawki: 0.06, program: 0.04,
};
export const NAZWA_MIEJSCA: Record<MiejsceEkspozycji, string> = {
  piers: "koszulka — pierś", rekaw: "koszulka — lewy rękaw", plecyGora: "plecy nad nazwiskiem", plecyDol: "plecy pod numerem", kark: "tył karku", spodenki: "spodenki (lewa nogawka)",
  naming: "nazwa stadionu", trybuna: "nazwa trybuny", bandyLED: "bandy LED", banery: "banery na ogrodzeniu", scianka: "ścianka konferencyjna", tablica: "tablica wyników / telebim", tunel: "tunel zawodników", lawki: "tablice przy ławkach", program: "program meczowy",
};

const MIEJSCA_TYPU: Partial<Record<SponsorTyp, MiejsceStroju[]>> = { rekaw: ["rekaw"], plecy: ["plecyGora", "plecyDol"], spodenki: ["spodenki"] };

type S = Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { europa?: StanGry["europa"] };

/** Mnożnik oferty sponsora danego typu dla klubu gracza (1 = bez zmian). Deterministyczny, tylko z reguł rozgrywek. */
export function mnoznikOferty(s: S, typ: SponsorTyp): { mnoznik: number; powody: string[] } {
  const powody: string[] = []; let m = 1;
  const r = rozgrywkiMeczu(s, null, s.mojKlub);
  const z = zasadyReklam(r);
  const miejsca = MIEJSCA_TYPU[typ];
  if (miejsca && !miejsca.some((x) => z.miejsca.includes(x))) { m *= 0.6; powody.push("miejsce niedostępne w regulaminie ligi — tylko stadion"); }
  if (typ === "plecy" && r.poziom === 2) { m *= 0.92; powody.push("1. Liga: pole nad nazwiskiem należy do sponsora rozgrywek — tylko pod numerem"); }
  if (s.europa && s.europa.faza === "w_toku" && (typ === "plecy" || typ === "spodenki")) { m *= 0.9; powody.push("klauzula UEFA: brak ekspozycji na koszulce w meczach europejskich (UEFA art. 26.01/28)"); }
  const konf = konfliktySponsorow(r, [{ nazwa: "", typ }]);
  if (konf.length) { m *= konf[0].mnoznikEkspozycji; powody.push(`konflikt branżowy ze sponsorem rozgrywek (${konf[0].sponsorLigi}) — mniej nośników`); }
  return { mnoznik: Math.round(m * 100) / 100, powody };
}
