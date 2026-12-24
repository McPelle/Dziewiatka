// PACZKA TESTOWA rocznej aktualizacji świata (sesja 7, #78) — NIE DO GRY: tylko test e2e i zrzuty przed/po. Zmiany są
// wymyślone na potrzeby testu (źródło „test.invalid”), żeby sprawdzić drogę zmiany do meczu 3D: transfer w trakcie sezonu
// (wchodzi w dniu daty), nazwa klubu i ligi od następnego sezonu (wchodzą na przełomie).
import type { PaczkaSwiata } from "../../src/engine/aktualizacjaSwiata/rocznik/typy";
import type { StanGry } from "../../src/engine/types";

export interface OpisTestu { paczka: PaczkaSwiata; zawodnikId: string; zawodnik: string; z: string; do: string; data: string; nowaLiga: string; nowyKlub: string; staraLiga: string }
/** Paczka nr 900 dla danego świata: zawodnik z pola gościa (nie bramkarz) przechodzi do gospodarza `data`; od `sezonZmian`
 *  nowa nazwa gospodarza i ligi (z zachowaniem słowa „Ekstraklasa”, jak przy zmianie partnera tytularnego). */
export function paczkaTestowa(s: StanGry, dom: string, gosc: string, data: string, sezonZmian: number): OpisTestu {
  const kd = s.kluby[dom], kg = s.kluby[gosc];
  const zid = kg.zawodnicy.find((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR" && s.zawodnicy[id].poz !== "O") ?? kg.zawodnicy[0];
  const p = s.zawodnicy[zid], liga = s.ligi.find((l) => l.kluby.includes(dom))!;
  const nowaLiga = "TEST Ekstraklasa", nowyKlub = `${kd.nazwa} TEST`;
  const zr = "test-e2e";
  return {
    zawodnikId: zid, zawodnik: `${p.imie} ${p.nazwisko}`, z: kg.nazwa, do: kd.nazwa, data, nowaLiga, nowyKlub, staraLiga: liga.nazwa,
    paczka: { numer: 900, dataStanu: data, sezon: s.sezon, opis: "PACZKA TESTOWA — nie do gry (test e2e #78)",
      zrodla: [{ id: zr, organ: "test", tytul: "test e2e", url: "https://test.invalid/e2e", data }],
      zmiany: [
        { typ: "transfer", zrodlo: zr, zawodnik: `${p.imie} ${p.nazwisko}`, z: kg.nazwa, do: kd.nazwa, data },
        { typ: "nazwaKlubu", zrodlo: zr, stara: kd.nazwa, nowa: nowyKlub, odSezonu: sezonZmian },
        { typ: "nazwaLigi", zrodlo: zr, stara: liga.nazwa, nowa: nowaLiga, odSezonu: sezonZmian },
      ], luki: [] },
  };
}
