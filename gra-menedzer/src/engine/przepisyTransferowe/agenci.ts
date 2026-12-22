// P71 — agenci (FIFA Football Agent Regulations, FFAR; regulamin agentów piłkarskich PZPN zgodny z FFAR).
// Limity wynagrodzenia (5% / 3% od nadwyżki ponad próg 200 000 USD rocznie, podwójna reprezentacja 10% / 6%, klub zwalniający
// do 10% kwoty transferu) są już w jednym miejscu: generatorRynku/agenciFifa.ts (rozliczenieAgenta, prowizjaZwalniajacego) i
// liczą je wszystkie ścieżki (menedżer: transfery.ts / sezon.ts, zawodnik: kontrakty/oferty.ts, AI: generatorRynku/umowy.ts).
// Tu: zakaz reprezentacji wielostronnej — agent nie może w tej samej transakcji działać dla klubu zwalniającego i dla
// zawodnika albo klubu pozyskującego; dozwolona jest tylko podwójna reprezentacja zawodnik + klub pozyskujący (za pisemną zgodą).
import type { StanGry } from "../types";
import { stanPT } from "./typy";

export type StronaAgenta = "zawodnik" | "pozyskujacy" | "zwalniajacy";

/** Czy agent `agent` może w tej transakcji działać dla strony `strona`, skoro zawodnika reprezentuje `agentZawodnika`. */
export function konfliktReprezentacji(agent: string | undefined, strona: StronaAgenta, agentZawodnika: string | undefined): boolean {
  if (!agent || !agentZawodnika || agent !== agentZawodnika) return false;
  return strona === "zwalniajacy"; // zawodnik + klub zwalniający — zawsze zakazane; zawodnik + pozyskujący — podwójna reprezentacja (limity 10% / 6%)
}

/** FFAR: każde wynagrodzenie agenta przechodzi przez platformę FIFA (wpis: agent, zawodnik, kwota, strona). Wszystkie ścieżki. */
export function wpisPlatformy(s: StanGry, agent: string | undefined, zid: string, kwota: number, strona: StronaAgenta): void {
  if (!agent || !(kwota > 0)) return;
  const p = stanPT(s).plat; p.push({ a: agent, z: zid, kw: Math.round(kwota), st: strona, s: s.sezon });
  if (p.length > 200) p.splice(0, p.length - 200);
}
