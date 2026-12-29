// P48 (2.1.22, sesja 2): analiza na przerwie meczu na żywo — dane wyłącznie z silnika (statystyki 1. połowy:
// engine/statystykiMeczu, noty: MeczLive.oceny, ryzyka i wskazówki: meczNaZywo.podpowiedzi — uraz, kondycja, kartka,
// posiadanie, liczba zmian) + zalecenie mowy w szatni, jakie wybrałby trener AI w tej sytuacji (meczNaZywo.mowaTreneraAI:
// wynik i charakter trenera). Bez nowych reguł: asystent podaje to, co silnik już liczy dla trenera AI.
import type { StanGry } from "./types";
import { mowaTreneraAI, podpowiedzi, type GlosMeczu, type MeczLive, type Mowa } from "./meczNaZywo";
import { statystykiNaZywo, statyZawodnikaWMeczu, OKRESY_MECZU, STREFY_STRZALU, TERCJE, analizaStref, tercjaStraty, type AnalizaStref, type StatyMeczu, type StatyZawodnikaMeczu } from "./statystykiMeczu";

export const NAZWA_MOWY: Record<Mowa, string> = { pochwala: "👏 Pochwała", spokoj: "🧘 Spokojne wskazówki", wiara: "💪 „Wierzę w was!”", ochrzan: "😡 Ostra reprymenda" };

export interface AnalizaPrzerwy {
  staty: StatyMeczu;
  /** moi zawodnicy na boisku: najlepsza i najsłabsza nota 1. połowy */ najlepsi: { id: string; nota: number }[]; najslabsi: { id: string; nota: number }[];
  zalecenia: string[]; mowa: Mowa;
  /** P48: strefy strat piłki i xG obu drużyn, z podziałem na okresy gry */ strefy: AnalizaStref;
  /** P48: osobista analiza śledzonego zawodnika (kariera zawodnika; menedżer — „śledź zawodnika”) */ osobista?: AnalizaOsobista;
}

export interface AnalizaOsobista {
  id: string; staty: StatyZawodnikaMeczu; straty: number; stratyTercje: number[]; nota?: number;
  /** decyzje z oczu zawodnika: udane / wszystkie */ decyzje: [number, number];
  /** uwagi trenera z ławki (generator rozmów: podpowiedzTrenera — zapisane w meczu, m.oczy.glosy) */ uwagi: GlosMeczu[];
}

export { TERCJE, OKRESY_MECZU, STREFY_STRZALU, analizaStref, type AnalizaStref };

/** Osobista analiza zawodnika: jego podania, strzały i xG (statystykiMeczu), straty (tor piłki), nota, decyzje i uwagi trenera. */
export function analizaOsobista(m: MeczLive, id: string): AnalizaOsobista {
  const moje = (m.stP?.straty ?? []).filter((x) => x.kto === id); const tz = [0, 0, 0];
  for (const x of moje) tz[tercjaStraty(x.x, x.sd)]++;
  const o = m.oczy?.id === id ? m.oczy : undefined; const h = o?.historia ?? [];
  return { id, staty: statyZawodnikaWMeczu(m, id), straty: moje.length, stratyTercje: tz, nota: m.oceny[id] != null ? Math.round(m.oceny[id] * 10) / 10 : undefined,
    decyzje: [h.filter((x) => x.sukces).length, h.length], uwagi: (o?.glosy ?? []).filter((g) => g.rodzaj === "lawka") };
}

export function analizaPrzerwy(s: StanGry, m: MeczLive): AnalizaPrzerwy {
  const z = m.moja === "gosc" ? m.gosc : m.dom;
  const noty = z.naBoisku.filter((id) => m.oceny[id] != null).map((id) => ({ id, nota: Math.round(m.oceny[id] * 10) / 10 })).sort((a, b) => b.nota - a.nota);
  return { staty: statystykiNaZywo(m), najlepsi: noty.slice(0, 2), najslabsi: noty.length > 2 ? noty.slice(-2).reverse() : [], zalecenia: podpowiedzi(s, m), mowa: mowaTreneraAI(s, m),
    strefy: analizaStref(m), osobista: m.oczy ? analizaOsobista(m, m.oczy.id) : undefined };
}
/** Nazwa z zadania P48 (audyt listy 150) — ten sam generator. */
export const analizyPrzerwy = analizaPrzerwy;
