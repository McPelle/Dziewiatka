// 2.1.20 (sesja 3, poziom podstawowy) — asystent AUTO meczu hali i plaży: ta sama funkcja dla drużyny gracza i drużyn AI.
// • Skład: bramkarz + czterech najlepszych z pola wg oceny halowej / plażowej (ocenaDyscypliny — ta sama co powołania i akademia).
// • Zmiany hokejowe (lotne, bez limitu — FIFA Futsal Laws 2025/26 i Beach Soccer Laws 2024/25, Przepis 3): czwórki z pola rotują
//   blokami; MODEL: cykl 7 minut — pierwsza czwórka 4 min, druga 3 min (bez drugiej czwórki gra pierwsza, z jednym zmiennikiem rotującym).
// • Lotny bramkarz (futsal, 5 na 4): przy stracie 1–2 goli w ostatnich 5 minutach drugiej połowy (MODEL — praktyka trenerów; skuteczność gry
//   5 na 4: aiZawodnika3d/hala.ts — FIFA TSG 2024, Méndez-Domínguez i in. 2021). Plaża — bez lotnego bramkarza.
// Czyste funkcje, bez losowań i bez zapisu w stanie.
import type { StanGry } from "../types";
import type { Dyscyplina } from "./typy";
import { ocenaDyscypliny } from "./kategorieMMP"; // 2.1.25: wprost z modułu (dzien.ts tylko ją re-eksportuje) — bez cyklu dzien → skladyFP → asystentFP → dzien

export const ROTACJA_FP = { cykl: 7, pierwsza: 4 } as const;
export const LOTNY_FP = { odMinuty: 35, strataMin: 1, strataMax: 2 } as const;

/** Piątka meczowa i ławka z kadry: bramkarz pierwszy, potem najlepsi z pola (ocena dyscypliny); ławka — reszta wg oceny. */
export function piatkaAuto(s: StanGry, kadra: string[], d: Dyscyplina): { piatka: string[]; lawka: string[] } {
  const z = (id: string) => s.zawodnicy[id]; const oc = (id: string) => (z(id) ? ocenaDyscypliny(z(id)!, d) : 0);
  const br = kadra.filter((id) => z(id)?.poz === "BR").sort((a, b) => oc(b) - oc(a)); const pole = kadra.filter((id) => z(id)?.poz !== "BR").sort((a, b) => oc(b) - oc(a));
  const gk = br[0] ?? pole.shift(); const piatka = [gk, ...pole.slice(0, 4)].filter(Boolean) as string[];
  return { piatka, lawka: [...pole.slice(4), ...br.slice(1)] };
}

/** Kto jest na boisku w minucie `min` (zmiany hokejowe): bramkarz + czwórka z pola. `lawka` — kolejność wg oceny (bramkarz rezerwowy pomijany). */
export function naBoiskuAuto(s: StanGry, piatka: string[], lawka: string[], min: number): string[] {
  const [gk, ...b1] = piatka; const b2 = lawka.filter((id) => s.zawodnicy[id]?.poz !== "BR").slice(0, 4);
  const druga = min % ROTACJA_FP.cykl >= ROTACJA_FP.pierwsza;
  if (!druga || !b2.length) return piatka;
  if (b2.length >= 4) return [gk, ...b2];
  return [gk, ...b1.slice(0, 4 - b2.length), ...b2]; // niepełna druga czwórka — rotuje tylu zmienników, ilu jest
}

/** Lotny bramkarz drużyny (futsal): ostatnie 5 minut, strata 1–2 goli. */
export function lotnyAuto(d: Dyscyplina, min: number, nasze: number, ich: number): boolean {
  const strata = ich - nasze; return d === "futsal" && min >= LOTNY_FP.odMinuty && strata >= LOTNY_FP.strataMin && strata <= LOTNY_FP.strataMax;
}
