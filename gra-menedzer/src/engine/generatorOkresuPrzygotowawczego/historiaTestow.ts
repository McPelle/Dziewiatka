// P65 (2.1.20): historia testów okresu przygotowawczego i porównanie z poprzednim — ten sam zapis dla każdego zawodnika
// (kariera menedżera i zawodnika: testy liczy gra.ts: testyStartowe; tu tylko archiwum i odczyt). Wyniki — z istniejącego
// modelu testów (Yo-Yo IR1 / beep test, sprint 30 m, skok CMJ, tkanka tłuszczowa — źródła w README okresu).
import type { Zawodnik } from "../types";
import type { WynikTestow } from "./typy";

export const MAKS_TESTOW = 8;
export function zapiszTestyZawodnika(z: Zawodnik, sezon: number, rodzaj: string, w: WynikTestow) {
  const h = (z.testyHist ??= []).filter((x) => !(x.s === sezon && x.r === rodzaj));
  h.push({ s: sezon, r: rodzaj, yoyo: w.yoyo, sprint30: w.sprint30, cmj: w.cmj, tluszcz: w.tluszcz, beep: w.beep });
  z.testyHist = h.slice(-MAKS_TESTOW);
}

export interface PorownanieTestu { klucz: "yoyo" | "sprint30" | "cmj" | "tluszcz"; nazwa: string; jedn: string; teraz: number; wczesniej: number | null; zmiana: number | null; lepiej: boolean | null }
const DEF: { klucz: PorownanieTestu["klucz"]; nazwa: string; jedn: string; mniejLepiej: boolean }[] = [
  { klucz: "yoyo", nazwa: "Yo-Yo IR1 (wytrzymałość)", jedn: "m", mniejLepiej: false },
  { klucz: "sprint30", nazwa: "Sprint 30 m", jedn: "s", mniejLepiej: true },
  { klucz: "cmj", nazwa: "Skok z zamachem (CMJ)", jedn: "cm", mniejLepiej: false },
  { klucz: "tluszcz", nazwa: "Tkanka tłuszczowa", jedn: "%", mniejLepiej: true },
];
/** Ostatnie testy vs poprzednie (inny okres przygotowawczy). */
export function porownanieTestow(z: Zawodnik): { ostatni: { s: number; r: string; beep: string } | null; wiersze: PorownanieTestu[] } {
  const h = z.testyHist ?? []; const a = h[h.length - 1], b = h[h.length - 2];
  if (!a) return { ostatni: null, wiersze: [] };
  return { ostatni: { s: a.s, r: a.r, beep: a.beep }, wiersze: DEF.map((d) => {
    const wcz = b ? b[d.klucz] : null; const zm = wcz == null ? null : Math.round((a[d.klucz] - wcz) * 100) / 100;
    return { klucz: d.klucz, nazwa: d.nazwa, jedn: d.jedn, teraz: a[d.klucz], wczesniej: wcz, zmiana: zm, lepiej: zm == null || zm === 0 ? null : d.mniejLepiej ? zm < 0 : zm > 0 };
  }) };
}
