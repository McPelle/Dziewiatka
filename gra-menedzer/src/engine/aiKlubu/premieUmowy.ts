// 2.1.25 — premie za gole i występy w umowach: jedna reguła dla umów gracza i klubów AI.
// Umowy podpisywane przez menedżera mają premie z oczekiwań zawodnika (transfery.zadaniaKontraktowe). Umowy klubów AI
// (transfery i wolni z rynku AI, wykupy, powroty wychowanków, przedłużenia) nie miały ich wcale, a wypłata
// (sezon.rozliczPremieKontraktowe) obejmuje każdy klub. W Ekstraklasie gracz płacił przez to 1,45 mln zł premii
// na sezon, a porównywalny klub AI 35 tys. (tester ekonomii, 2.1.24).
// Reguła z oczekiwań zawodnika, bez źródła na stawki: premia za gola 40% miesięcznej pensji dla pomocnika i napastnika
// (szczeble 1–4), premia za mecz 15% pensji (szczeble 1–6). Umowa amatorska (klasa okręgowa i niżej) jest bez premii,
// tak jak w kontrakty/oferty.
import type { Klub, StanGry, Zawodnik } from "../types";
import { kontraktTyp } from "../swiat";

/** Premie umowy z oczekiwań zawodnika (zł): za gola i za rozegrany mecz. */
export function premieUmowy(poziom: number, poz: Zawodnik["poz"], pensja: number): { gol: number; mecz: number } {
  return {
    gol: poziom <= 4 && (poz === "NAP" || poz === "POM") ? Math.round(pensja * 0.4 / 50) * 50 : 0,
    mecz: poziom <= 6 ? Math.round(pensja * 0.15 / 10) * 10 : 0,
  };
}

/** Nowa umowa w klubie, którym nie kieruje gracz: premie wg tej samej reguły (klub AI przyjmuje oczekiwania zawodnika).
 *  Wołane po ustaleniu pensji. Klubu gracza w karierze menedżera nie dotyczy (tam premie negocjuje gracz). */
export function premieUmowyAI(s: StanGry, z: Zawodnik, k: Klub): void {
  if (k.id === s.mojKlub && !s.karieraZawodnika) return;
  if (kontraktTyp(k.poziom) === "amator") { z.bonusy = undefined; return; }
  const p = premieUmowy(k.poziom, z.poz, z.pensja ?? 0);
  z.bonusy = p.gol || p.mecz ? p : undefined;
}
