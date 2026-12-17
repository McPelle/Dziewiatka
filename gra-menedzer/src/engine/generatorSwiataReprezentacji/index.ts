// Generator świata reprezentacji — publiczne API (silnik, UI, tester).
// Świat: wszystkie federacje FIFA, rozgrywki konfederacji i FIFA 2026–2030 (+ cykl 2031+), ranking FIFA (SUM), powołania zawodników
// gry przez inne federacje (rejestrujPowolania → generatorReprezentacji/powolaniaApi), smaczki (hymny, rekordy, frekwencja…).
import "./powolania"; // rejestracja źródła powołań „swiat” (efekt uboczny importu)
import "../gospodarzeTurniejow/hak"; // ogłoszenia wyborów gospodarzy turniejów (hak dnia)
import "./u15"; // P5 (punkt 55): kadry U-15 całego świata (hak dnia)
import { tabela, type Wiersz } from "./silnik";
import { miejsca, tabelaRankingu } from "./ranking";
import { stanSwiata } from "./stan";
import type { StanGry } from "../types";
import type { Edycja, MeczS } from "./typy";

export { stanSwiata, swiatDo, swiatReprezentacjiDnia, ustawSwiat, sluchaczeSwiata, wagaMeczu, wpisy, LIMIT_TYG_S } from "./stan";
export { poMeczu, PRZYKLAD_FIFA, WAGI, oczekiwany, tabelaRankingu, miejsca } from "./ranking";
export { PO_KODZIE, KRAJE_SWIATA, KONFEDERACJE, NAZWA_KONF, nazwaKraju, nazwaRz, dopKraju, kodKraju, silaZPunktow, RANKING_DATA, type Konf, type KrajSwiat } from "./kraje";
export { oknoDnia, okna, isoZNr, zIso, plus, dataSlownie, dataKr, OKNA_REALNE, type OknoFifa } from "./kalendarz";
export { ZRODLA_SWIATA, zrodlo } from "./zrodla";
export { powolaniaSwiata, progPowolania, podrozKadry, SWIADCZENIA, wniosekOPrzelozenie, powolaniWInnychKlubach } from "./powolania";
export * from "./smaczki";
export { OKNA_U15, KADRA_U15, ZMIANY_U15, oknoU15, oknaSezonuU15, turniejeU15, sedziaU15, meczeU15Kraju, skladU15, strzelcyU15, statystykiU15, stanU15, silaU15, type MeczU15, type TurniejU15, type StatU15, type MiejsceU15, type PozU15 } from "./u15";
export type { Edycja, MeczS, GrupaS, StanSwiata, KatS, Publikacja } from "./typy";
export type { Wiersz };

/** Tabela grupy edycji (kryteria UEFA: punkty, mecze bezpośrednie, bilans, gole…). */
export function tabelaGrupyS(e: Edycja, grupa: string): Wiersz[] { const g = e.grupy.find((x) => x.n === grupa); return g ? tabela(g, e.mecze) : []; }
/** Miejsce w rankingu FIFA (świat gry) — dla generatora PZPN i UI. */
export function miejsceWRankingu(s: StanGry, kod = "POL"): { miejsce: number; pkt: number } {
  const sw = stanSwiata(s); return { miejsce: miejsca(sw.pkt)[kod] ?? 0, pkt: sw.pkt[kod] ?? 0 };
}
/** Pełny ranking [kod, pkt, miejsce, zmiana względem ostatniej publikacji]. */
export function rankingSwiata(s: StanGry, kobiet = false): [string, number, number, number][] {
  const sw = stanSwiata(s); const P = kobiet ? sw.pktK : sw.pkt; const m = miejsca(P);
  return tabelaRankingu(P).map(([k, p]) => [k, p, m[k], kobiet ? 0 : (sw.poprz[k] ?? m[k]) - m[k]]);
}
/** Edycje (aktywne i zakończone) posortowane: trwające najpierw, potem wg roku. */
export function edycjeSwiata(s: StanGry): Edycja[] {
  return Object.values(stanSwiata(s).edycje).filter((e) => e.def !== "tow").sort((a, b) => (a.stan === "koniec" ? 1 : 0) - (b.stan === "koniec" ? 1 : 0) || a.rok - b.rok || a.nazwa.localeCompare(b.nazwa));
}
/** Terminarz: najbliższe mecze świata od daty (bez wyników z przyszłości — mecze rzeczywiste po dacie gry też ukryte). */
export function terminarzSwiata(s: StanGry, od: string, dni = 14, tylkoA = true): { e: Edycja; m: MeczS }[] {
  const out: { e: Edycja; m: MeczS }[] = []; const doD = new Date(Date.parse(od) + dni * 864e5).toISOString().slice(0, 10);
  for (const e of Object.values(stanSwiata(s).edycje)) { if (tylkoA && e.kat !== "A") continue; for (const m of e.mecze) if (m.d >= od && m.d <= doD) out.push({ e, m }); }
  return out.sort((a, b) => a.m.d.localeCompare(b.m.d));
}
/** Czy wynik meczu może być pokazany w dniu gry `dzis` (rzeczywiste wyniki z przyszłości — ukryte). */
export const wynikZnany = (m: MeczS, dzis: string) => m.ga != null && m.d <= dzis;
