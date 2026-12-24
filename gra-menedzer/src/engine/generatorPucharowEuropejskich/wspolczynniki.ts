// Współczynniki UEFA (Regulamin LM 2026/27, Annex D — zrodla ANNEX_D): krajowe i klubowe, liczone z wyników GRY od 2026/27.
// • Kraj: eliminacje — zwycięstwo 1 pkt, remis 0,5; faza ligowa, play-off fazy pucharowej i dalej — 2 / 1; plus bonusy
//   (faza ligowa, kolejne rundy). Suma punktów klubów federacji dzielona przez liczbę jej klubów w sezonie; ranking = suma 5 sezonów.
// • Klub: faza ligowa i faza pucharowa (bez play-off fazy pucharowej) — 2 / 1; bonusy jak wyżej; odpadnięcie w eliminacjach LK:
//   I runda 1, II 1,5, III 2, play-off 2,5 pkt; minimum dla uczestnika fazy ligowej LE 3, LK 2,5 (nie wlicza się do kraju).
//   Współczynnik 5-letni = max(suma 5 sezonów, 20% współczynnika federacji).
// • Okres odniesienia: lista dostępu sezonu N — ranking z końca sezonu N-2 (Annex D.2); rozstawienia sezonu N — ranking klubowy po N-1.
import { KRAJE_UEFA_DANE, PIERWSZY_SEZON_DANYCH, RANKING_2025, PUNKTY_POLSKICH, type KrajUefa } from "../../data/kluby-europejskie";
import type { Etap, HistoriaUefa, Rozg } from "./typy";

/** Annex D.7: współczynniki liczone do tysięcznych części, bez zaokrąglania w górę (obcięcie). */
export const doTysiecznych = (x: number): number => Math.floor(x * 1000 + 1e-6) / 1000;
/** Annex D.8 — równe współczynniki klubów: współczynnik z najnowszego sezonu okresu, potem z kolejnych (do pierwszej różnicy),
 *  potem współczynnik federacji. (Ostatnie kryterium — miejsce w lidze krajowej w ostatnim sezonie — gra pomija: niezależna
 *  historia lig zagranicznych; przy pełnej równości dalej decyduje klucz klubu.) */
export function kryteriaRownegoWsp(h: HistoriaUefa | undefined, klucz: string, kraj: string, rok: number, punktyDanych?: number[]): number[] {
  const out: number[] = []; for (let r = rok - 1; r >= rok - 5; r--) out.push(punktyKlubu(h, klucz, r, punktyDanych));
  out.push(wspKraju5(h, kraj, rok - 1)); return out;
}
/** Porządek rozstawień (malejąco): współczynnik 5-letni, przy równości kryteria Annex D.8 (`tb`). */
export function porownajWsp(a: { wsp: number; tb?: number[] } | undefined, b: { wsp: number; tb?: number[] } | undefined): number {
  const d = (b?.wsp ?? 0) - (a?.wsp ?? 0); if (d) return d;
  const ta = a?.tb ?? [], tb = b?.tb ?? [];
  for (let i = 0; i < Math.max(ta.length, tb.length); i++) { const x = (tb[i] ?? 0) - (ta[i] ?? 0); if (x) return x; }
  return 0;
}

export const KRAJE: Record<string, KrajUefa> = Object.fromEntries(KRAJE_UEFA_DANE.map((k) => [k.kod, k]));
export const ELIM: Etap[] = ["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL"];
export const czyElim = (e: Etap) => ELIM.includes(e);

/** Punkty za wynik meczu: [klub, kraj] dla drużyny z wynikiem w (1 — zwycięstwo, 0.5 — remis, 0 — porażka). */
export function punktyMeczu(e: Etap, w: 0 | 0.5 | 1): [number, number] {
  if (czyElim(e)) return [0, w]; // eliminacje — tylko kraj (1 / 0,5)
  const p = w * 2;
  return [e === "KPO" ? 0 : p, p];
}
/** Bonus za miejsce w fazie ligowej (klub i kraj). */
export function bonusFazyLigowej(r: Rozg, miejsce: number): number {
  if (r === "LM") return miejsce <= 24 ? 12 - 0.25 * (miejsce - 1) : 6;
  if (r === "LE") return Math.max(0, 6 - 0.25 * (miejsce - 1));
  return miejsce <= 9 ? 4 - 0.25 * (miejsce - 1) : Math.max(0, 2 - 0.125 * (miejsce - 9));
}
/** Bonus za udział w rundzie fazy pucharowej (od 1/8 finału): LM 1,5, LE 1, LK 0,5 za każdą rundę. */
export const bonusRundy = (r: Rozg): number => (r === "LM" ? 1.5 : r === "LE" ? 1 : 0.5);
/** Punkty klubu za odpadnięcie w eliminacjach LK (bez fazy ligowej). */
export function punktyOdpadnieciaLK(e: Etap): number { return e === "Q1" ? 1 : e.startsWith("Q2") ? 1.5 : e.startsWith("Q3") ? 2 : 2.5; }
export const MINIMUM_FAZY: Record<Rozg, number> = { LM: 0, LE: 3, LK: 2.5 };

/** Współczynnik sezonowy federacji w roku `rok` (dane UEFA do 2025, potem gra). Rosja — zamrożony. */
export function wspSezonowyKraju(h: HistoriaUefa | undefined, kod: string, rok: number): number {
  const k = KRAJE[kod]; if (!k) return 0;
  const i = rok - PIERWSZY_SEZON_DANYCH;
  if (i >= 0 && i < 5) return k.sezony[i];
  if (k.zawieszony) return k.sezony[4];
  return h?.kraje[kod]?.[rok] ?? 0;
}
/** Współczynnik 5-letni federacji po sezonie `rokKonca` (sezony rokKonca-4 … rokKonca). */
export function wspKraju5(h: HistoriaUefa | undefined, kod: string, rokKonca: number): number {
  let s = 0; for (let r = rokKonca - 4; r <= rokKonca; r++) s += wspSezonowyKraju(h, kod, r); return doTysiecznych(s);
}
/** Ranking federacji, który wyznacza listę dostępu sezonu `rok` (ranking z końca sezonu rok-2). */
export function rankingDlaSezonu(h: HistoriaUefa | undefined, rok: number): { kolejnosc: string[]; zrodlo: string; punkty: Record<string, number> } {
  const koniec = rok - 2;
  if (koniec < PIERWSZY_SEZON_DANYCH + 4) {
    // 2026/27: ranking 2025 (sezony 2020/21–2024/25) — oficjalna kolejność UEFA
    return { kolejnosc: [...RANKING_2025], zrodlo: "ranking UEFA 2025 (oficjalny)", punkty: {} };
  }
  const punkty: Record<string, number> = {};
  for (const k of KRAJE_UEFA_DANE) punkty[k.kod] = wspKraju5(h, k.kod, koniec);
  // Annex D.8: przy równych punktach — współczynnik najnowszego sezonu, potem kolejnych (do pierwszej różnicy)
  const sezonami = (a: string, b: string) => { for (let r = koniec; r >= koniec - 4; r--) { const x = wspSezonowyKraju(h, b, r) - wspSezonowyKraju(h, a, r); if (x) return x; } return 0; };
  const kolejnosc = KRAJE_UEFA_DANE.map((k) => k.kod).sort((a, b) => punkty[b] - punkty[a] || sezonami(a, b) || a.localeCompare(b));
  const gra = koniec >= PIERWSZY_SEZON_DANYCH + 5;
  return { kolejnosc, zrodlo: gra ? `ranking ${koniec + 1} (sezony ${koniec - 4}/${String(koniec - 3).slice(2)}–${koniec}/${String(koniec + 1).slice(2)}, w tym wyniki z gry)` : `ranking UEFA ${koniec + 1} (oficjalne współczynniki)`, punkty };
}
/** Dwie federacje z najlepszym współczynnikiem sezonu rok-1 — dodatkowe miejsce w fazie ligowej LM (European Performance Spot). */
export function federacjeEPS(h: HistoriaUefa | undefined, rok: number): string[] {
  return KRAJE_UEFA_DANE.map((k) => k.kod).filter((k) => !KRAJE[k].zawieszony).sort((a, b) => wspSezonowyKraju(h, b, rok - 1) - wspSezonowyKraju(h, a, rok - 1)).slice(0, 2);
}

/** Punkty klubu w sezonie `rok` (dane UEFA do 2025; -1 w danych = nie grał → 0; później historia gry). */
export function punktyKlubu(h: HistoriaUefa | undefined, klucz: string, rok: number, punktyDanych?: number[]): number {
  const i = rok - PIERWSZY_SEZON_DANYCH;
  if (i >= 0 && i < 5) return Math.max(0, punktyDanych?.[i] ?? 0);
  return h?.kluby[klucz]?.[rok] ?? 0;
}
/** Współczynnik klubowy do rozstawień w sezonie `rok`: suma 5 sezonów rok-5 … rok-1 lub 20% współczynnika federacji. */
export function wspKlubu(h: HistoriaUefa | undefined, klucz: string, kraj: string, rok: number, punktyDanych?: number[]): number {
  let s = 0; for (let r = rok - 5; r <= rok - 1; r++) s += punktyKlubu(h, klucz, r, punktyDanych);
  return doTysiecznych(Math.max(s, 0.2 * wspKraju5(h, kraj, rok - 1)));
}
/** Punkty polskiego klubu z danych UEFA 2021/22–2025/26 (ranking klubowy 2026). */
export const punktyPolskiegoKlubu = (nazwa: string): number[] | undefined => PUNKTY_POLSKICH[nazwa];
