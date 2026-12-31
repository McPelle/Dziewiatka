// Futsal i piłka plażowa — nagrody indywidualne po sezonie (2.1.15, tylko dodatek): król strzelców, najlepszy zawodnik
// rozgrywek, drużyna sezonu, najlepszy zawodnik drużyny. Śledzimy tylko statystyki osób gry — rywale w wyścigu o koronę
// to model (opisany w README): najlepszy strzelec reszty ligi = średnia goli drużyny × udział lidera (35–55%).
import type { StanGry } from "../types";
import { losFP } from "./stan";
import type { Dyscyplina, LigaFP, UdzialFP } from "./typy";

export interface NagrodaFP { d: number; nazwa: string; dysc: Dyscyplina; sezon: string; liga: string; wart?: string }
export const NAGRODY_PROGI = { udzialMeczow: 0.5, mvpLigi: { ocena: 8.0, mvp: 3 }, bramkarz: 7.6, druzynaSezonu: 7.3, najlepszyWDruzynie: 7.0 };

/** Najlepszy strzelec reszty ligi (model): gole ligi / liczba drużyn × udział lidera klasyfikacji. */
export function krolRywaliFP(L: LigaFP, udzialLidera: number): number {
  const gole = L.wyniki.reduce((a, k) => a + (k ?? []).reduce((b, m) => b + m.ga + m.gb, 0), 0);
  return Math.max(1, Math.round(gole / Math.max(1, L.druzyny.length) * udzialLidera));
}
/** Udział lidera klasyfikacji w golach drużyny (MODEL 35–55%) — los „krol” ligi; ta sama wartość dla nagrody i kroniki (2.1.23 c). */
export const udzialLideraFP = (s: StanGry, L: LigaFP): number => 0.35 + losFP(s, "krol", L.key).f() * 0.2;
/** Nagrody osoby po zakończonych rozgrywkach (czysta funkcja — test parytetu). */
export function nagrodySezonuFP(L: LigaFP, u: UdzialFP, d: number, sezon: string, udzialLidera: number, bramkarz = false): NagrodaFP[] {
  const kolejek = L.terminarz.length; if (!kolejek || u.mecze < Math.ceil(kolejek * NAGRODY_PROGI.udzialMeczow)) return [];
  const sr = u.oceny / Math.max(1, u.mecze); const out: NagrodaFP[] = [];
  const n = (nazwa: string, wart?: string) => out.push({ d, nazwa, dysc: L.dysc, sezon, liga: L.nazwa, wart });
  const krol = krolRywaliFP(L, udzialLidera);
  if (u.gole >= krol && u.gole > 0) n("Król strzelców", `${u.gole} goli`);
  if (sr >= NAGRODY_PROGI.mvpLigi.ocena && u.mvp >= NAGRODY_PROGI.mvpLigi.mvp) n("Najlepszy zawodnik rozgrywek", `śr. ocena ${sr.toFixed(2).replace(".", ",")}`);
  // 2.2.0 (H40): plaża — najlepszy bramkarz obok MVP i króla strzelców: te trzy nagrody wręcza się po finale mistrzostw Polski (próg oceny — MODEL)
  if (bramkarz && L.dysc === "plaza" && sr >= NAGRODY_PROGI.bramkarz) n("Najlepszy bramkarz", `śr. ocena ${sr.toFixed(2).replace(".", ",")}`);
  if (sr >= NAGRODY_PROGI.druzynaSezonu) n("Drużyna sezonu", `śr. ocena ${sr.toFixed(2).replace(".", ",")}`);
  else if (sr >= NAGRODY_PROGI.najlepszyWDruzynie) n(`Najlepszy zawodnik drużyny ${u.druzyna}`, `śr. ocena ${sr.toFixed(2).replace(".", ",")}`);
  return out;
}
