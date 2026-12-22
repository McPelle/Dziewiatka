// 2.1.19: trener klubu gracza (kariera menedżera) po upadłości likwidacyjnej klubu.
// Kodeks pracy (t.j. Dz.U. 2026 poz. 1245): art. 41[1] § 1 — przy upadłości pracodawcy nie stosuje się ochrony przed
// wypowiedzeniem; art. 36 § 1 — okres wypowiedzenia wg stażu (2 tyg. < 6 mies., 1 mies. ≥ 6 mies., 3 mies. ≥ 3 lata);
// art. 36[1] § 1 — przy upadłości wypowiedzenie 3-miesięczne można skrócić do 1 miesiąca (odszkodowanie za resztę).
// Gra: syndyk wypowiada umowę i zwalnia z obowiązku pracy — trener od razu szuka klubu (ekran „bez klubu”, oferty jak po
// wygaśnięciu kontraktu, bez winy trenera). Wynagrodzenie za okres wypowiedzenia to wierzytelność w upadłości — gra
// niczego nie wypłaca (brak źródła, ile odzyska masa upadłości).
import type { StanGry } from "../types";
/** Hak (rejestruje karuzelaTrenerska/bezPracy przy ładowaniu) — bez importu wprost, żeby nie zamknąć cyklu sezon → nadzór → karuzela → dzien → sezon. */
let hakBezPracy: ((s: StanGry, powod: "wygasl", odprawa: number) => unknown) | undefined;
export function ustawHakBezPracy(f: (s: StanGry, powod: "wygasl", odprawa: number) => unknown) { hakBezPracy = f; }

/** Okres wypowiedzenia (tygodnie) wg stażu w sezonach — art. 36 § 1 KP; przy upadłości 3 mies. skracane do 1 (art. 36[1]). */
export function wypowiedzenieTygodnie(sezonyStazu: number, upadlosc = true): number {
  if (sezonyStazu < 0.5) return 2;
  if (sezonyStazu < 3) return 4;
  return upadlosc ? 4 : 13;
}

/** Zwraca komunikat; ustawia trenera jako wolnego (bez winy — jak wygaśnięcie kontraktu). */
export function koniecPracyTreneraPoUpadlosci(s: StanGry, nazwaKlubu: string): string | null {
  if (s.karieraZawodnika || s.zwolniony) return null;
  const kar = s.trenerKariera ?? []; const ost = kar[kar.length - 1];
  const staz = ost ? Math.max(0, s.sezon - ost.od) + 0.5 : 0.5;
  if (ost && ost.do === null) ost.do = s.sezon;
  const tyg = wypowiedzenieTygodnie(staz);
  s.zwolniony = true; s.powodWolny = "wygasl"; s.propozycjaTrenera = undefined;
  s.ofertyTrenera = (s.ofertyTrenera ?? []).filter((x) => !x.obecny);
  hakBezPracy?.(s, "wygasl", 0);
  return `📄 Syndyk masy upadłości ${nazwaKlubu} wypowiedział Twoją umowę (okres wypowiedzenia ${tyg === 2 ? "2 tygodnie" : "1 miesiąc"}, ze zwolnieniem z obowiązku pracy). Wynagrodzenie za ten okres zgłoszono do masy upadłości. Jesteś wolnym trenerem — możesz przyjmować oferty.`;
}
