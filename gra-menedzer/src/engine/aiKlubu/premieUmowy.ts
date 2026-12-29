// 2.1.25 — premie za gole i występy w umowach: jedna reguła dla umów gracza i klubów AI.
// Umowy podpisywane przez menedżera mają premie z oczekiwań zawodnika (transfery.zadaniaKontraktowe). Umowy klubów AI
// (transfery i wolni z rynku AI, wykupy, powroty wychowanków, przedłużenia) nie miały ich wcale, a wypłata
// (sezon.rozliczPremieKontraktowe) obejmuje każdy klub. W Ekstraklasie gracz płacił przez to 1,45 mln zł premii
// na sezon, a porównywalny klub AI 35 tys. (tester ekonomii, 2.1.24).
// Reguła z oczekiwań zawodnika, bez źródła na stawki: premia za gola 40% miesięcznej pensji dla pomocnika i napastnika
// (szczeble 1–4), premia za mecz 15% pensji (szczeble 1–6). Umowa amatorska (klasa okręgowa i niżej) jest bez premii,
// tak jak w kontrakty/oferty.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { WarunkiKontraktu } from "../transfery";
import { kontraktTyp } from "../swiat";
import { ustawZapisy, zapisyOczekiwane } from "../kontrakty/zapisy";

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

/** P67: umowa klubu gracza zawarta bez rozmów o warunkach (kupno od ręki, odstępne, odkup, pierwokup, wykup z wypożyczenia).
 *  Zawodnik podpisuje swoje oczekiwania — te same co w negocjacjach (transfery.zadaniaKontraktowe): premie za gola i za mecz
 *  wg reguły premieUmowy (jak umowy klubów AI), zapisy z kontrakty/zapisy.zapisyOczekiwane. Premie i zapisy umowy z poprzednim
 *  klubem nie wiążą nowego (wcześniej przechodziły na klub gracza). Wypłata — ten sam kod co u AI (sezon.rozliczPremieKontraktowe,
 *  kontrakty/zapisy.rozliczZapisySezonu). Wołane po ustaleniu pensji i z.klubId = klub gracza. */
export function premieUmowyBezNegocjacji(s: StanGry, z: Zawodnik, k: Klub): void {
  const p = premieUmowy(k.poziom, z.poz, z.pensja ?? 0);
  z.bonusy = p.gol || p.mecz ? p : undefined;
  z.bonusLicz = { g: z.gole, m: z.mecze }; // premie liczone od podpisu (gole dla poprzedniego klubu nie obciążają nowego)
  ustawZapisy(s, z, zapisyOczekiwane(s, z, k.id, z.pensja ?? 0) as unknown as WarunkiKontraktu, k.id);
}
