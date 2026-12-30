// Kontrakty i transfery (łatka 2.0.2) — wspólny moduł obu trybów (docs/ZASADA_JEDNEGO_SILNIKA.md). Opis: README.md.
import type { StanGry } from "../types";
import { rozpatrzSpory } from "./spory";
import { wygasanieMandatow } from "./agent";
export type * from "./typy";
export { stanKontraktow, odbierzWiesci, wiescK } from "./stan";
export * from "./przepisy";
export { ocenaWarunkow, ocenaZadanKlubu, warunkiKlubu } from "./warunki";
export { jakoscAgenta, mandatAgenta, kandydaciNaAgenta, podpiszMandat, wypowiedzMandat, wygasanieMandatow, wplywAgenta, blokadaMandatu, type KandydatAgent } from "./agent";
export { brakOfert, podpiszJakoWolny, ofertyZawodnika, przegladRynku, ofertaWlasnegoKlubu, ofertaZRynku, klubyDlaWolnego, negocjujOferte, przyjmijOferte, odrzucOferte, dzienOfert, zastosujKontrakt, zlozOferteZawodnikowi, opisOfertyWarunkow, NAZWA_OFERTY, NAZWA_ETAPU } from "./oferty";
export { portfelZawodnika, rozliczPortfel, klubPlaci, wplywDoPortfela, zamknijSezonPortfela } from "./portfel";
export { mozliweSpory, zlozSpor, rozpatrzSpory, nowePrzegraneKlubu, NAZWA_SPORU, KOLEJEK_DO_ROZWIAZANIA, oplataWniosku } from "./spory";
export { zglosOdszkodowanie, rozliczOdszkodowania, resztaUmowy, kwotaOdszkodowania } from "./odszkodowanie";
import { rozliczOdszkodowania } from "./odszkodowanie";
export { ustawHakZmianyKlubu, poZmianieKlubu } from "./haki";
export { ocenaRozmowyKontraktowej, skutekRozmowyKontraktowej } from "./rozmowy";

/** Codzienny krok modułu w świecie gry (dzien.ts → dalejDzien, oba tryby): decyzje izby w sporach. */
export function dzienKontraktow(s: StanGry): void {
  if (s.kontrakty?.spory.length) rozpatrzSpory(s);
  if (s.kontrakty?.odszk?.length) rozliczOdszkodowania(s); // P73: odszkodowania dla zawodników (RSTP art. 17 ust. 1)
}
/** Po sezonie (sezon.ts → nowySezon, oba tryby): wygasanie umów z agentami. */
export function sezonKontraktow(s: StanGry): void {
  wygasanieMandatow(s, Object.keys(s.zawodnicy).filter((id) => s.zawodnicy[id].mandat), s.sezon + 1); // wołane przed zmianą numeru sezonu
}
