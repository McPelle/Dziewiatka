// H42 (sesja 3) — przeniesienie umiejętności z hali i plaży na boisko 11-osobowe (ten sam kod w 4 karierach).
// Hala i plaża zmieniają TE SAME umiejętności zawodnika, z których korzysta mecz 11-osobowy (rozwinUmiejetnosc → detale → OVR pozycji),
// więc przeniesienie jest bezpośrednie. Ten moduł tylko liczy i pokazuje, ile z przyrostu sezonu „pracuje” na pozycji zawodnika: wkład
// cechy = przyrost × waga cechy w OVR jego pozycji szczegółowej (WAGI_POZ silnika). Model wpływu — literatura jak w README 2.0.6
// (Travassos i in. 2018; Lejeune i in. 1998); liczby wyłącznie z silnika.
import type { Zawodnik } from "../types";
import { DEF_UM, IDX, WAGI_POZ, ovrNaPozycjiZ, um, type KluczUm } from "../umiejetnosci";
import type { OsobaFP } from "./typy";
import type { PozycjaSzczegolowa } from "../types";

const POZ_DOMYSLNA: Record<string, PozycjaSzczegolowa> = { BR: "BR", O: "SO", P: "SP", N: "NAP" };
export function przeniesienieNa11(z: Zawodnik, o: OsobaFP | undefined) {
  const poz = (z.pozS ?? POZ_DOMYSLNA[z.poz] ?? "SP") as PozycjaSzczegolowa; const W = WAGI_POZ[poz];
  const cechy = Object.entries(o?.boost ?? {}).map(([k, v]) => { const kl = k as KluczUm; const waga = W ? W[IDX[kl]] : 0;
    return { klucz: kl, nazwa: DEF_UM[kl]?.nazwa ?? k, przyrost: v, wartosc: Math.round(um(z, kl)), waga: Math.round(waga * 1000) / 1000, wklad: Math.round(v * waga * 100) / 100 }; })
    .sort((a, b) => b.wklad - a.wklad);
  return { pozycja: poz, ovr: Math.round(ovrNaPozycjiZ(z, poz)), wkladOVR: Math.round(cechy.reduce((a, c) => a + c.wklad, 0) * 100) / 100, cechy, nawyki: o?.nawyki ?? [] };
}
