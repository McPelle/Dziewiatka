// P87 (2.1.22, sesja 2): termin meczu wyznaczany w uzgodnieniu z nadawcą TV w ligach centralnych.
// KROK 0 — źródła (organ i dokument):
//  • PZPN, Regulamin rozgrywek 1. Ligi, 2. Ligi i 3. Ligi 2025/26: art. 15 ust. 2 (gospodarz wskazuje w Extranecie datę
//    i godzinę meczu kolejki), art. 15 ust. 6 (mecze nie wcześniej niż o 12:00), art. 16 ust. 2 (mecze sobota/niedziela
//    także w poprzedzający piątek), art. 16 ust. 3 (DRK PZPN w uzgodnieniu z nadawcą posiadającym prawa telewizyjne może
//    wyznaczyć obligatoryjny termin; dopuszczalne m.in. czwartek i piątek przed terminem „sobota/niedziela”).
//  • Ekstraklasa SA, Regulamin Ekstraklasy 2020/21: terminy rozgrywek ustala Departament Logistyki Rozgrywek Ekstraklasy SA.
// MODEL (bez przepisu, oznaczone w UI): ile meczów kolejki wybiera nadawca (Ekstraklasa — wszystkie, 1. Liga — 4, 2. Liga — 2,
// 3. Liga — 1), sloty godzinowe nadawcy oraz wpływ terminu na frekwencję (piątek wieczorem, późny mecz zimą).
// Poniedziałkowe terminy (art. 16 ust. 3 b) gra pomija — tydzień kolejki w kalendarzu kończy się w niedzielę.
// Deterministyczne (hasz klubu, sezonu i kolejki) — bez Math.random, ten sam stan → ten sam termin.
import type { StanGry } from "./types";
import { hasz, losZ } from "./generatorZywegoSwiata/los";

/** MODEL: liczba meczów kolejki z terminem nadawcy wg szczebla (1 = Ekstraklasa). */
export const MECZE_NADAWCY: Record<number, number> = { 1: 99, 2: 4, 3: 2, 4: 1 };
/** MODEL: sloty nadawcy — dzień tygodnia w kalendarzu gry (4 = piątek, 5 = sobota, 6 = niedziela) i godzina. */
export const SLOTY_NADAWCY: Record<number, { dzien: 4 | 5 | 6; godz: string }[]> = {
  1: [{ dzien: 4, godz: "18:00" }, { dzien: 4, godz: "20:30" }, { dzien: 5, godz: "14:45" }, { dzien: 5, godz: "17:30" }, { dzien: 5, godz: "20:15" }, { dzien: 6, godz: "12:15" }, { dzien: 6, godz: "14:45" }, { dzien: 6, godz: "17:30" }],
  2: [{ dzien: 4, godz: "18:00" }, { dzien: 4, godz: "20:30" }, { dzien: 5, godz: "12:40" }, { dzien: 5, godz: "17:30" }, { dzien: 6, godz: "12:40" }, { dzien: 6, godz: "15:00" }],
  3: [{ dzien: 4, godz: "18:00" }, { dzien: 5, godz: "12:00" }, { dzien: 5, godz: "15:00" }, { dzien: 6, godz: "12:00" }],
  4: [{ dzien: 5, godz: "12:00" }, { dzien: 6, godz: "12:00" }],
};
export const ORGAN_TERMINU: Record<number, string> = { 1: "Ekstraklasa SA (Departament Logistyki Rozgrywek)", 2: "DRK PZPN w uzgodnieniu z nadawcą", 3: "DRK PZPN w uzgodnieniu z nadawcą", 4: "DRK PZPN w uzgodnieniu z nadawcą" };

export interface TerminNadawcy { dzien: 4 | 5 | 6; godz: string; organ: string }

/** Termin meczu wyznaczony przez organizatora z nadawcą albo null (gospodarz ustala sam — art. 15 ust. 2). */
export function terminNadawcy(s: StanGry, domId: string, kolejka: number = s.kolejka): TerminNadawcy | null {
  const k = s.kluby[domId]; const p = k?.poziom ?? 9; const ile = MECZE_NADAWCY[p]; if (!ile) return null;
  const liga = s.ligi[p - 1]; const pary = liga?.terminarz[kolejka]; if (!pary?.length) return null;
  // nadawca wybiera mecze kolejki: kolejność z ziarna kolejki (ta sama dla wszystkich klubów ligi)
  const r = losZ(hasz(`tv:${s.sezon}:${p}:${kolejka}`));
  const kolejnosc = pary.map((x, i) => ({ dom: x[0], k: r() + i * 1e-9 })).sort((a, b) => a.k - b.k).map((x) => x.dom);
  const ix = kolejnosc.indexOf(domId); if (ix < 0 || ix >= ile) return null;
  const sloty = SLOTY_NADAWCY[p]; const slot = sloty[(hasz(`tvslot:${s.sezon}:${kolejka}:${domId}`) + ix) % sloty.length];
  return { ...slot, organ: ORGAN_TERMINU[p] };
}

/** MODEL: wpływ terminu na frekwencję — piątek wieczorem (praca, dojazdy) ×0,92; mecz od 20:00 w listopadzie–marcu ×0,93. */
export function mnoznikTerminuNaFrekwencje(t: { dzien: number; godz: string } | null, miesiac: number): number {
  if (!t) return 1;
  const h = Number(t.godz.slice(0, 2)); let m = 1;
  if (t.dzien === 4 && h >= 18) m *= 0.92;
  if (h >= 20 && (miesiac >= 11 || miesiac <= 3)) m *= 0.93;
  return m;
}
export const NAZWA_DNIA: Record<number, string> = { 4: "piątek", 5: "sobota", 6: "niedziela" };
