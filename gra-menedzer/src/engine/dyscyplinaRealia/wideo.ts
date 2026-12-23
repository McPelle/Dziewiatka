// P28 — weryfikacja po meczu na podstawie zapisu wideo (RD PZPN, tekst z uchwałą VII/84):
//  • art. 48 § 1–2: pomyłka co do osoby — organ odstępuje od kary z automatu, gdy dowody jednoznacznie wskazują rażące
//    naruszenie Przepisów Gry („w szczególności … kartka niewłaściwemu zawodnikowi”), i wymierza karę sprawcy;
//  • art. 49 § 1–2: czyn szczególnie ciężki, podlegający wykluczeniu, niedostrzeżony przez sędziego — kara na podstawie
//    zapisu wideo, sprawozdania obserwatora lub delegata.
// MODEL GRY (pewne: false): częstość spraw — 3% wykluczeń (pomyłka) i 1% meczów klubu (czyn niedostrzeżony); wymiar
// za czyn niedostrzeżony — 2 mecze (jak poważny faul). Kara za symulację dowiedzioną po meczu — BRAK w grze: symulacja to
// przewinienie na napomnienie, a art. 49 obejmuje tylko czyny na czerwoną kartkę; przepisu nie znaleziono (README).
import type { StanGry, Zawodnik } from "../types";
import { Los } from "../generatorSwiata/los";

export const CZESTOSC_POMYLKI = 0.03;
export const CZESTOSC_NIEDOSTRZEZONEGO = 0.01;
export const WYMIAR_NIEDOSTRZEZONEGO = 2;

/** Kolega z drużyny, któremu właściwie należała się kartka (gracz z boiska w tej kolejce, bez pauzy). */
function sprawca(s: StanGry, klubId: string, bez: string, los: Los, sklad?: readonly string[]): Zawodnik | undefined {
  const k = s.kluby[klubId]; if (!k) return undefined;
  const pula = (sklad?.length ? sklad : k.zawodnicy).filter((id) => id !== bez && s.zawodnicy[id] && (s.zawodnicy[id].zawieszenie ?? 0) === 0 && s.zawodnicy[id].poz !== "BR");
  return pula.length ? s.zawodnicy[los.z(pula)] : undefined;
}

/** Art. 48: czy w sprawie tego wykluczenia doszło do pomyłki co do osoby — zwraca sprawcę. */
export function pomylkaCoDoOsoby(s: StanGry, klubId: string, z: Zawodnik, r: number, sklad?: readonly string[]): Zawodnik | undefined {
  const los = new Los("dyscyplina-pomylka", s.sezon, r, klubId, z.id);
  if (!los.szansa(CZESTOSC_POMYLKI)) return undefined;
  return sprawca(s, klubId, z.id, los, sklad);
}

/** Art. 49: czyn niedostrzeżony przez sędziego, ujawniony na nagraniu — zwraca ukaranego. */
export function czynNiedostrzezony(s: StanGry, klubId: string, r: number, sklad?: readonly string[]): Zawodnik | undefined {
  const los = new Los("dyscyplina-wideo", s.sezon, r, klubId);
  if (!los.szansa(CZESTOSC_NIEDOSTRZEZONEGO)) return undefined;
  return sprawca(s, klubId, "", los, sklad);
}
