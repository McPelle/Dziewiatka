// Lista dostępu UEFA (cykl 2024–27; gra przyjmuje ją też dla kolejnych sezonów, dopóki UEFA nie opublikuje listy 2027–30).
// Miejsca federacji zależą od jej pozycji w rankingu krajowym (ranking z końca sezonu N-2 → sezon N; Annex D.2).
// ŹRÓDŁA: zrodla.ts — DOSTEP_2627, DOSTEP_LE_2627, DOSTEP_LK_2627 (pozycje 1–55; Polska 15. w 2026/27, 12. w 2027/28), REG_LM art. 3–4.
// [rozgrywki] Audyt 24.12.2026: REG_LM Annex A (lista dostępu 2026/27, decyzja Komitetu Wykonawczego UEFA z 20.05.2026) — Polska 15.:
// mistrz LM Q2 (ścieżka mistrzów), wicemistrz LM Q2 (ligowa), zdobywca PP LE Q3 (główna), 3. i 4. miejsce LK Q2 (główna) — zgodne z funkcjami niżej.
// ZASADY PRZESUNIĘĆ (art. 3.03–3.04 regulaminu LM i praktyka UEFA): zdobywca pucharu krajowego, który zakwalifikował się z ligi do LM,
// oddaje swoje miejsce (pucharowe) kolejnej drużynie ligi; zdobywca pucharu z miejsca premiowanego LE/LK bierze miejsce pucharowe,
// a jego miejsce ligowe przechodzi niżej. Obrońca tytułu LM/LE gra w fazie ligowej LM — jeśli awansował z ligi, wolne miejsce
// przechodzi (przesunięcia — symulacja.ts); jeśli z ligi miał tylko LE/LK, jego federacja traci jedno (najniższe) miejsce.
// Klub bez licencji UEFA nie gra — miejsce przechodzi na kolejną drużynę ligi (art. 4.01c).
import type { Etap, Pozycja, Rozg } from "./typy";
import { czTer } from "../audyt2026/rodzaj";

export interface Miejsce { r: Rozg; e: Etap }
const M = (r: Rozg, e: Etap): Miejsce => ({ r, e });

/** Miejsca ligowe federacji z pozycji `n` w rankingu (1 = mistrz…); `eps` — dodatkowe miejsce w fazie ligowej LM
 *  (European Performance Spot: dwie federacje z najlepszym współczynnikiem poprzedniego sezonu). */
export function miejscaLigowe(n: number, eps = false): Miejsce[] {
  const out: Miejsce[] = [];
  // mistrz
  out.push(n <= 10 ? M("LM", "LP") : n <= 14 ? M("LM", "POM") : n <= 23 ? M("LM", "Q2M") : M("LM", "Q1"));
  // wicemistrz
  out.push(n <= 6 ? M("LM", "LP") : n <= 9 ? M("LM", "Q3L") : n <= 15 ? M("LM", "Q2L") : n <= 33 ? M("LK", "Q2L") : M("LK", "Q1"));
  // 3. miejsce
  if (n <= 50) out.push(n <= 5 ? M("LM", "LP") : n === 6 ? M("LM", "Q3L") : n <= 12 ? M("LE", "Q2M") : n <= 29 ? M("LK", "Q2L") : M("LK", "Q1"));
  // 4. miejsce
  if (n <= 15) out.push(n <= 4 ? M("LM", "LP") : n === 5 ? M("LM", "Q3L") : n === 6 ? M("LE", "Q2M") : M("LK", "Q2L"));
  // 5. miejsce
  if (n <= 6) out.push(n <= 5 ? M("LE", "LP") : M("LK", "Q2L"));
  // 6. miejsce
  if (n <= 5) out.push(M("LK", "POL"));
  if (eps) { const i = out.filter((m) => m.r === "LM").length; out.splice(i, 0, M("LM", "LP")); }
  return out;
}

/** Miejsce zdobywcy pucharu krajowego federacji z pozycji `n`. */
export function miejscePucharu(n: number): Miejsce {
  return n <= 7 ? M("LE", "LP") : n <= 12 ? M("LE", "POM") : n <= 15 ? M("LE", "Q3L") : n <= 20 ? M("LE", "Q2M") : n <= 33 ? M("LE", "Q1") : n <= 44 ? M("LK", "Q2L") : M("LK", "Q1");
}
// LE używa etapów: Q1, Q2M (= II runda), Q3M (ścieżka mistrzów), Q3L (ścieżka główna), POM (= runda play-off), LP.

/** Opis etapu po polsku (dla UI i wiadomości). */
export function nazwaEtapu(r: Rozg, e: Etap): string {
  const sc = (x: string) => (r === "LE" ? (x === "M" ? " (ścieżka mistrzów)" : " (ścieżka główna)") : x === "M" ? " (ścieżka mistrzów)" : " (ścieżka ligowa)");
  switch (e) {
    case "Q1": return "I runda eliminacji";
    case "Q2M": return r === "LE" ? "II runda eliminacji" : `II runda eliminacji${sc("M")}`;
    case "Q2L": return `II runda eliminacji${sc("L")}`;
    case "Q3M": return `III runda eliminacji${sc("M")}`;
    case "Q3L": return `III runda eliminacji${sc("L")}`;
    case "POM": return r === "LE" ? "Runda play-off" : `Runda play-off${sc("M")}`;
    case "POL": return `Runda play-off${sc("L")}`;
    case "LP": return "Faza ligowa";
    case "KPO": return "Play-off fazy pucharowej";
    case "R16": return "1/8 finału";
    case "QF": return "Ćwierćfinał";
    case "SF": return "Półfinał";
    case "F": return "Finał";
  }
}
export const NAZWA_R: Record<Rozg, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };
export const NAZWA_R_DOP: Record<Rozg, string> = { LM: "Ligi Mistrzów", LE: "Ligi Europy", LK: "Ligi Konferencji" };

export interface KandydatFederacji { k: string; nazwa: string; licencja?: boolean }
export interface WynikPrzydzialu { k: string; nazwa: string; poz: Pozycja; r: Rozg; e: Etap; opis: string }

/** Przydział miejsc w federacji: tabela ligowa (kolejność), zdobywca pucharu, obrońcy tytułów z tej federacji (grają z osobnego miejsca). */
export function przydzielFederacji(n: number, tabela: KandydatFederacji[], zdobywcaPucharu: KandydatFederacji | undefined, o: { eps?: boolean; bezLigi?: boolean; obroncy?: Set<string> } = {}): WynikPrzydzialu[] {
  const liga = o.bezLigi ? [] : miejscaLigowe(n, o.eps);
  const puchar = miejscePucharu(n);
  const zajete = new Set<string>();
  const out: WynikPrzydzialu[] = [];
  const ok = (x: KandydatFederacji) => x.licencja !== false && !zajete.has(x.k);
  const lista = tabela;
  // 1) miejsca LM z ligi (po kolei)
  let i = 0;
  const nastepny = (): { x: KandydatFederacji; poz: number } | undefined => {
    while (i < lista.length) { const x = lista[i++]; if (ok(x)) return { x, poz: i }; }
    return undefined;
  };
  const opisPoz = (p: number) => (p === 1 ? "mistrz kraju" : p === 2 ? "wicemistrz kraju" : `${p}. miejsce w lidze`);
  const lm = liga.filter((m) => m.r === "LM");
  for (const m of lm) { const t = nastepny(); if (!t) break; zajete.add(t.x.k); out.push({ k: t.x.k, nazwa: t.x.nazwa, poz: Math.min(7, t.poz) as Pozycja, r: m.r, e: m.e, opis: opisPoz(t.poz) }); }
  // 2) miejsce pucharowe: zdobywca, jeśli wolny i z licencją; inaczej — kolejna drużyna ligi
  if (zdobywcaPucharu && ok(zdobywcaPucharu)) { zajete.add(zdobywcaPucharu.k); out.push({ k: zdobywcaPucharu.k, nazwa: zdobywcaPucharu.nazwa, poz: "P", r: puchar.r, e: puchar.e, opis: "zdobywca pucharu kraju" }); }
  else if (!o.bezLigi) { const t = nastepny(); if (t) { zajete.add(t.x.k); out.push({ k: t.x.k, nazwa: t.x.nazwa, poz: Math.min(7, t.poz) as Pozycja, r: puchar.r, e: puchar.e, opis: `${opisPoz(t.poz)} (miejsce zdobywcy pucharu${zdobywcaPucharu ? ` — ${zdobywcaPucharu.nazwa} ${czTer(zdobywcaPucharu.nazwa, "gra", "grają")} wyżej / bez licencji` : ""})` }); } }
  // 3) pozostałe miejsca ligowe (LE, LK) — kolejne drużyny (zdobywca pucharu i drużyny bez licencji pomijane)
  for (const m of liga.filter((x) => x.r !== "LM")) { const t = nastepny(); if (!t) break; zajete.add(t.x.k); out.push({ k: t.x.k, nazwa: t.x.nazwa, poz: Math.min(7, t.poz) as Pozycja, r: m.r, e: m.e, opis: opisPoz(t.poz) }); }
  // obrońcy tytułów dostają osobne miejsce (LM i LE → faza ligowa LM, LK → faza ligowa LE); ich miejsce krajowe zostaje wolne
  // i wypełniają je przesunięcia UEFA (symulacja.ts — zbalansuj), a nie kolejna drużyna ligi
  if (o.obroncy?.size) for (const k of o.obroncy) { const j = out.findIndex((x) => x.k === k); if (j >= 0) out.splice(j, 1); }
  return out;
}

/** Tabela „miejsce/PP → puchar i runda” dla pozycji federacji `n` (do UI i raportu) — bez przesunięć. */
export function tabelaDostepu(n: number, eps = false): { kto: string; r: Rozg; e: Etap; opis: string }[] {
  const liga = miejscaLigowe(n, eps); const p = miejscePucharu(n);
  const lbl = (i: number) => (i === 0 ? "Mistrz Polski" : i === 1 ? "Wicemistrz" : `${i + 1}. miejsce`);
  const out = liga.filter((m) => m.r === "LM").map((m, i) => ({ kto: lbl(i), r: m.r, e: m.e, opis: `${NAZWA_R[m.r]} — ${nazwaEtapu(m.r, m.e)}` }));
  out.push({ kto: "Zdobywca STS Pucharu Polski", r: p.r, e: p.e, opis: `${NAZWA_R[p.r]} — ${nazwaEtapu(p.r, p.e)}` });
  const lmN = out.length - 1;
  liga.filter((m) => m.r !== "LM").forEach((m, i) => out.push({ kto: lbl(lmN + i), r: m.r, e: m.e, opis: `${NAZWA_R[m.r]} — ${nazwaEtapu(m.r, m.e)}` }));
  return out;
}
