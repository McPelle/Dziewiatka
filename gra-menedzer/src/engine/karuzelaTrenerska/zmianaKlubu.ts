// Zmiana klubu przez gracza (hak: sezon.ts → przejmijKlub): stary klub dostaje trenera (tymczasowego albo następcę),
// trener AI nowego klubu odchodzi na rynek wolnych trenerów, kończy się okres „bez pracy” (wpis w historii przerwy,
// jednorazowy efekt świeżości: wypoczęty trener z nowymi pomysłami — morale szatni, cierpliwość zarządu).
import { uwolnijTrenera } from "../../data/trenerzy";
import type { StanGry } from "../types";
import { stanKaruzeli, wiad } from "./stan";
import { wakatPoGraczu } from "./tymczasowi";
import { odm } from "../losuj";

export function poZmianieKlubuGracza(s: StanGry, staryId: string | undefined, nowyId: string) {
  if (!staryId || staryId === nowyId) return;
  const K = stanKaruzeli(s);
  const bp = K.bezPracy;
  // stary klub: wakat — chyba że obsadzono go już przy rozstaniu/zwolnieniu (okres bez pracy)
  if (s.kluby[staryId] && !(bp && bp.klub === s.kluby[staryId].nazwa) && !K.tymczasowi[staryId]) {
    const t = wakatPoGraczu(s, staryId, s.trener);
    if (t) wiad(s, `🪑 ${t}`);
  }
  const nowy = s.kluby[nowyId];
  if (nowy) {
    delete K.tymczasowi[nowyId];
    if (nowy.trenerNazwisko) { uwolnijTrenera(s, nowy); delete nowy.trenerImie; delete nowy.trenerNazwisko; delete nowy.trenerId; delete nowy.trenerDna; }
    K.zmiany.push({ klubId: nowyId, sezon: s.sezon, kolejka: s.kolejka, kto: s.trener, powod: "gracz" });
  }
  K.zapowiedz = undefined;
  if (bp) {
    const sw = bp.swiezosc;
    const bonus = sw >= 70 ? 3 : sw >= 45 ? 1 : sw < 25 ? -2 : 0;
    if (nowy && bonus) for (const id of nowy.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, Math.min(100, z.morale + bonus)); }
    if (bonus > 0) s.zarzad = Math.min(100, s.zarzad + bonus);
    K.rozstania.push({ sezon: s.sezon, kolejka: s.kolejka, klub: nowy?.nazwa ?? "", typ: "wygasniecie", kwota: 0, opis: `Koniec przerwy po ${bp.tygodnie} ${bp.tygodnie === 1 ? "tygodniu" : "tygodniach"} bez pracy (${odm(bp.staze, "staż", "staże", "staży")}, ${odm(bp.wystepyTV, "występ", "występy", "występów")} w TV).` });
    wiad(s, bonus > 0 ? `🔋 Wypoczęty po przerwie (${bp.tygodnie} tyg.) — wchodzisz do szatni z nową energią i pomysłami ze staży. Zawodnicy to czują.`
      : bonus < 0 ? `🪫 Przerwa była zbyt krótka, żeby odpocząć — zaczynasz nową pracę zmęczony.` : `📂 Po ${bp.tygodnie} ${bp.tygodnie === 1 ? "tygodniu" : "tygodniach"} przerwy wracasz na ławkę.`);
    K.bezPracy = undefined;
  }
}
