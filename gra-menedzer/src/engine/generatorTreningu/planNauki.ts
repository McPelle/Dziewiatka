// P57 (2.1.20): nauka nowej pozycji i słabszej nogi jako plan z postępem tydzień po tygodniu. Bez nowej mechaniki:
// tempo pozycji = trening.ts: tempoNauki (% na tydzień przy pełnej obecności), słabsza noga = umiejętność „slabN” (1–5)
// rozwijana planem indywidualnym (indywidualne.ts) albo treningiem 1:1 w karierze zawodnika. Tu: cotygodniowa historia
// (zapis w migawce tygodnia generatora treningów — klub gracza w obu karierach) i szacunek tygodni do końca.
import type { StanGry, Zawodnik } from "../types";
import { tempoNauki } from "../trening";
import { um } from "../umiejetnosci";
import { stanTreninguOdczyt } from "./stan";
import { ETYKIETA_POZ } from "../../data/pozycje";

export const MAKS_HIST_NAUKI = 12;
/** Wołane raz w tygodniu (tydzien.ts: migawka) dla kadry klubu gracza. */
export function zapiszTydzienNauki(z: Zawodnik, k: string) {
  const plan = !!z.naukaPozycji; const sl = um(z, "slabN");
  if (!plan && !(z.postepNauki?.length)) { if (sl >= 5) return; }
  const h = (z.postepNauki ??= []).filter((x) => x.k !== k);
  h.push({ k, ...(plan ? { poz: Math.round(z.naukaPozycji!.postep * 10) / 10 } : {}), slabN: Math.round(sl * 100) / 100 });
  z.postepNauki = h.slice(-MAKS_HIST_NAUKI);
}

export interface PlanNauki {
  pozycja: { nazwa: string; postep: number; tempo: number; tygodniDoKonca: number; hist: number[] } | null;
  slabaNoga: { poziom: number; doNastepnego: number; wPlanie: boolean; hist: number[] };
}
export function planNauki(s: StanGry, z: Zawodnik): PlanNauki {
  const h = z.postepNauki ?? [];
  const sl = um(z, "slabN");
  const np = z.naukaPozycji;
  const tempo = np ? Math.round(tempoNauki(s, z) * 10) / 10 : 0;
  return {
    pozycja: np ? { nazwa: ETYKIETA_POZ[np.poz] ?? String(np.poz), postep: Math.min(100, Math.round(np.postep)), tempo, tygodniDoKonca: tempo > 0 ? Math.max(0, Math.ceil((100 - np.postep) / tempo)) : 0, hist: h.filter((x) => x.poz != null).map((x) => x.poz!) } : null,
    slabaNoga: { poziom: Math.floor(sl + 1e-9), doNastepnego: sl >= 5 ? 100 : Math.round((sl % 1) * 100), wPlanie: stanTreninguOdczyt(s)?.indyw[z.id]?.um === "slabN" || (s.karieraZawodnika?.zawodnikId === z.id && (s.karieraZawodnika.aktywnosc as { fokus?: { umiej?: string } }).fokus?.umiej === "slabN"), hist: h.map((x) => x.slabN) },
  };
}
