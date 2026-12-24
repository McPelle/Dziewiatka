// P48 (2.1.22, sesja 2): analiza na przerwie meczu na żywo — dane wyłącznie z silnika (statystyki 1. połowy:
// engine/statystykiMeczu, noty: MeczLive.oceny, ryzyka i wskazówki: meczNaZywo.podpowiedzi — uraz, kondycja, kartka,
// posiadanie, liczba zmian) + zalecenie mowy w szatni, jakie wybrałby trener AI w tej sytuacji (meczNaZywo.mowaTreneraAI:
// wynik i charakter trenera). Bez nowych reguł: asystent podaje to, co silnik już liczy dla trenera AI.
import type { StanGry } from "./types";
import { mowaTreneraAI, podpowiedzi, type MeczLive, type Mowa } from "./meczNaZywo";
import { statystykiNaZywo, type StatyMeczu } from "./statystykiMeczu";

export const NAZWA_MOWY: Record<Mowa, string> = { pochwala: "👏 Pochwała", spokoj: "🧘 Spokojne wskazówki", wiara: "💪 „Wierzę w was!”", ochrzan: "😡 Ostra reprymenda" };

export interface AnalizaPrzerwy {
  staty: StatyMeczu;
  /** moi zawodnicy na boisku: najlepsza i najsłabsza nota 1. połowy */ najlepsi: { id: string; nota: number }[]; najslabsi: { id: string; nota: number }[];
  zalecenia: string[]; mowa: Mowa;
}

export function analizaPrzerwy(s: StanGry, m: MeczLive): AnalizaPrzerwy {
  const z = m.moja === "gosc" ? m.gosc : m.dom;
  const noty = z.naBoisku.filter((id) => m.oceny[id] != null).map((id) => ({ id, nota: Math.round(m.oceny[id] * 10) / 10 })).sort((a, b) => b.nota - a.nota);
  return { staty: statystykiNaZywo(m), najlepsi: noty.slice(0, 2), najslabsi: noty.length > 2 ? noty.slice(-2).reverse() : [], zalecenia: podpowiedzi(s, m), mowa: mowaTreneraAI(s, m) };
}
