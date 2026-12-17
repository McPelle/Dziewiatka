// Limit zawodników spoza UE/EOG — egzekwowanie wg szczebla (#21 audytu propozycji 9.12).
//
// Liczby limitów: engine/mecz.ts limitSpozaUE + engine/zpn.ts (spozaUE). Tu — JAK przepis działa w praktyce:
// • szczebel centralny (1.–3. Liga): zgłoszenia i protokoły w Extranecie, weryfikacja DRK PZPN po każdej kolejce —
//   przekroczenie wychodzi zawsze, walkower 0:3 (Regulamin 1., 2. i 3. Ligi, uchwała VI/78 — limit 2 na boisku);
// • IV liga i okręgówka: Wydział Gier ZPN weryfikuje protokoły (elektroniczne protokoły w Extranecie) — przekroczenie
//   wychodzi zwykle, ale nie zawsze w tej samej kolejce (MODEL: 70%), walkower + kara za grę nieuprawnionego zawodnika;
// • klasy A, B, C: w wielu ZPN limitu brak (MZPN: dowolna liczba w klasach A i B), a tam, gdzie jest — w praktyce nikt
//   nie liczy obywatelstw w protokole; sprawa wychodzi tylko na PROTEST rywala (MODEL: 20%), wtedy walkower;
// • obywatele Ukrainy nie są liczeni do limitu na szczeblu regionalnym (regulaminy ZPN; mecz.ileSpozaUE).
// Kara finansowa za nieuprawnionego zawodnika (taryfikator Śląskiego ZPN: 100–1000 zł; inne ZPN — wariant ostrożny
// 200–600 zł) — MODEL w granicach taryfikatora.
import type { StanGry } from "../types";
import { h01, stanPK } from "./stan";
import { szczebelRegionalny, zpnSciezki } from "../zpn";
import { ileSpozaUE, limitSpozaUE } from "../mecz";

export type TrybUE = "brak" | "automat" | "weryfikacja" | "protest";
export function trybEgzekwowaniaUE(s: StanGry, poziom: number): TrybUE {
  const limit = limitSpozaUE(poziom, s.sciezka, s.ligi[poziom - 1]?.nazwa);
  if (limit >= 99) return "brak";
  if (poziom <= 4) return "automat";
  const sz = szczebelRegionalny(s.ligi[poziom - 1]?.nazwa ?? "", poziom);
  return sz === "IV" || sz === "OKR" ? "weryfikacja" : "protest";
}
export const OPIS_TRYBU: Record<TrybUE, string> = {
  brak: "W tej klasie nie ma limitu zawodników spoza UE.",
  automat: "Protokoły sprawdza związek po każdej kolejce — przekroczenie limitu to zawsze walkower 0:3.",
  weryfikacja: "Wydział Gier weryfikuje protokoły — przekroczenie zwykle wychodzi: walkower i kara.",
  protest: "W tej klasie nikt nie liczy obywatelstw w protokole — sprawa wychodzi tylko po proteście rywala (wtedy walkower).",
};

/** Hak w sezon.ts (mecz gracza, skład wychodzący na boisko): czy przekroczenie limitu kończy się walkowerem.
 *  Zapisuje też komunikat i (bez walkowera) ślad ryzyka. */
export function egzekwujLimitUE(s: StanGry, poziom: number, sklad: string[], rywalId: string, dom: boolean): { walkower: boolean; tekst: string } {
  const limit = limitSpozaUE(poziom, s.sciezka, s.ligi[poziom - 1]?.nazwa);
  const ile = ileSpozaUE(s, sklad, poziom);
  const tryb = trybEgzekwowaniaUE(s, poziom);
  const los = h01(`ue|${s.sezon}|${s.kolejka}|${rywalId}`);
  const zpn = zpnSciezki(s.sciezka);
  const kara = Math.round(((zpn.kod === "SLA" ? 100 + los * 900 : 200 + los * 400)) / 50) * 50;
  if (tryb === "automat") return { walkower: true, tekst: `Walkower 0:3 — za dużo zawodników spoza UE w składzie (${ile} przy limicie ${limit}). Weryfikacja protokołu przez związek.` };
  const st = stanPK(s);
  const wykryte = tryb === "weryfikacja" ? los < 0.7 : los < 0.2;
  if (wykryte) {
    const k = s.kluby[s.mojKlub]; if (k) k.kasa -= kara;
    return { walkower: true, tekst: tryb === "weryfikacja"
      ? `Walkower 0:3 — Wydział Gier ${zpn.dop} przy weryfikacji protokołu doliczył się ${ile} zawodników spoza UE (limit ${limit}). Do tego kara ${kara} zł za grę nieuprawnionych zawodników.`
      : `Walkower 0:3 — rywal złożył protest: ${ile} zawodników spoza UE na boisku przy limicie ${limit}. Wydział Gier ${zpn.dop} protest uwzględnił, kara ${kara} zł.` };
  }
  (st.ryzykoUE ??= []).push({ kolejka: s.kolejka, sezon: s.sezon, ile, limit, rywal: rywalId, dom });
  st.ryzykoUE = st.ryzykoUE.slice(-10);
  return { walkower: false, tekst: tryb === "weryfikacja"
    ? `⚠ Na boisku było ${ile} zawodników spoza UE przy limicie ${limit} — tym razem przy weryfikacji protokołu nikt tego nie wychwycił. Następnym razem może się nie udać.`
    : `⚠ Na boisku było ${ile} zawodników spoza UE przy limicie ${limit}. W tej klasie nikt tego nie sprawdza z urzędu — rywal nie złożył protestu.` };
}

/** Czy rywal w ogóle może przekroczyć limit (do realistycznych protestów w wydzialGier). */
export function rywalMozePrzekroczycUE(s: StanGry, rywalId: string, poziom: number): boolean {
  const limit = limitSpozaUE(poziom, s.sciezka, s.ligi[poziom - 1]?.nazwa);
  if (limit >= 99) return false;
  const k = s.kluby[rywalId]; if (!k) return false;
  return ileSpozaUE(s, k.zawodnicy, poziom) > limit;
}
