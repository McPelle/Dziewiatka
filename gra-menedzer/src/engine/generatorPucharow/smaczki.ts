// Smaczki Pucharu Polski: „Kopciuszek” (najniżej notowana drużyna w stawce), niespodzianki rundy i seria „pogromców”
// (drużyna eliminująca wyżej notowanych w kolejnych rundach), rekordy frekwencji klubów z niższych lig (zapis w stanie gry),
// premie PZPN za rundy (regulamin pkt 14, data/nagrodyCentralne.ts) i losowanie następnej rundy (UI: losowanie na żywo).
// Czyste funkcje na wynikach symulacji (kraj.ts) — bez losowości i bez pieniędzy (premie klubu gracza wypłaca puchar.ts).
import { PREMIE_PP_CENTRALNY } from "../../data/nagrodyCentralne";
import type { StanGry } from "../types";
import { narzKlubu, zKlubem } from "../odmiana";
import type { Druzyna, MeczPuch, Rozgrywki, RundaPuch } from "./typy";

/** Ranga klasy (1 = Ekstraklasa … 10 = niezrzeszeni). */
export const KLASY_RANGA: Record<string, number> = { E: 1, "1L": 2, "2L": 3, III: 4, IV: 5, V: 6, OKR: 6, A: 7, B: 8, C: 9, NZ: 10 };
export const ranga = (d: Druzyna) => KLASY_RANGA[d.klasa] ?? d.poziom;
export const NAZWA_KLASY: Record<string, string> = { E: "Ekstraklasa", "1L": "I liga", "2L": "II liga", III: "III liga", IV: "IV liga", V: "V liga", OKR: "klasa okręgowa", A: "klasa A", B: "klasa B", C: "klasa C", NZ: "drużyna niezrzeszona" };
export const zwyciezcaMeczu = (m: MeczPuch) => (m.zwyciezca === m.dom.klucz ? m.dom : m.gosc);
export const przegranyMeczu = (m: MeczPuch) => (m.zwyciezca === m.dom.klucz ? m.gosc : m.dom);
/** Różnica klas zwycięzcy i przegranego (> 0 = niespodzianka). */
export const roznicaKlas = (m: MeczPuch) => ranga(zwyciezcaMeczu(m)) - ranga(przegranyMeczu(m));

/** Największa niespodzianka rundy (zwycięzca niżej o ≥ 2 klasy). */
export function niespodzianka(r: RundaPuch): MeczPuch | undefined {
  let best: MeczPuch | undefined; let roz = 1;
  for (const m of r.mecze) { if (m.walkower) continue; const d = roznicaKlas(m); if (d > roz) { roz = d; best = m; } }
  return best;
}
/** Wszystkie niespodzianki rundy (zwycięzca z niższej klasy, bez walkowerów). */
export const niespodzianki = (r: RundaPuch) => r.mecze.filter((m) => !m.walkower && roznicaKlas(m) > 0);

/** „Kopciuszek” — najniżej notowana drużyna, która przeszła rundę `i` (tylko III liga i niżej; przy remisie rang — najdalej od Ekstraklasy wg siły). */
export function kopciuszek(roz: Rozgrywki, i: number): { d: Druzyna; ilu: number } | undefined {
  const r = roz.rundy[i]; if (!r?.mecze.length) return undefined;
  const zostaja = r.mecze.map(zwyciezcaMeczu);
  const k = [...zostaja].sort((a, b) => ranga(b) - ranga(a) || a.sila - b.sila)[0];
  return k && ranga(k) >= 4 ? { d: k, ilu: r.mecze.length + r.wolnyLos.length } : undefined;
}

/** „Pucharowy Kopciuszek” edycji — drużyna z najniższej klasy (III liga i niżej), która zaszła NAJDALEJ (do rundy `doRundy`):
 *  runda, do której dotarła, czy wciąż gra, i wyeliminowani rywale z wyższych klas. */
export function pucharowyKopciuszek(roz: Rozgrywki, doRundy = roz.rundy.length - 1): { d: Druzyna; runda: string; wGrze: boolean; ofiary: Druzyna[]; wygrane: number } | undefined {
  const st = new Map<string, { d: Druzyna; ost: number; wGrze: boolean; ofiary: Druzyna[]; wygrane: number }>();
  roz.rundy.slice(0, doRundy + 1).forEach((r, i) => {
    for (const m of r.mecze) {
      const w = zwyciezcaMeczu(m), p = przegranyMeczu(m);
      const ew = st.get(w.klucz) ?? { d: w, ost: i, wGrze: true, ofiary: [], wygrane: 0 }; ew.ost = i + 1; ew.wGrze = true; ew.wygrane++; if (!m.walkower && ranga(p) < ranga(w)) ew.ofiary.push(p); st.set(w.klucz, ew);
      const ep = st.get(p.klucz) ?? { d: p, ost: i, wGrze: false, ofiary: [], wygrane: 0 }; ep.ost = i; ep.wGrze = false; st.set(p.klucz, ep);
    }
  });
  const k = [...st.values()].filter((e) => ranga(e.d) >= 4 && e.wygrane >= 1 && e.ofiary.length >= 1)
    .sort((a, b) => b.ost - a.ost || ranga(b.d) - ranga(a.d) || b.ofiary.length - a.ofiary.length)[0];
  if (!k) return undefined;
  const r = roz.rundy[Math.min(k.ost, roz.rundy.length - 1)];
  return { d: k.d, runda: k.ost >= roz.rundy.length ? "zdobywca trofeum" : r?.nazwa ?? "", wGrze: k.wGrze, ofiary: k.ofiary, wygrane: k.wygrane };
}

/** „Pogromcy” — drużyny, które w ≥ 2 rundach wyeliminowały rywala z wyższej klasy (do rundy `doRundy` włącznie). */
export function pogromcy(roz: Rozgrywki, doRundy = roz.rundy.length - 1): { d: Druzyna; ofiary: Druzyna[] }[] {
  const m = new Map<string, { d: Druzyna; ofiary: Druzyna[] }>();
  for (const r of roz.rundy.slice(0, doRundy + 1)) for (const x of r.mecze) {
    if (x.walkower || roznicaKlas(x) <= 0) continue;
    const w = zwyciezcaMeczu(x); const e = m.get(w.klucz) ?? { d: w, ofiary: [] }; e.ofiary.push(przegranyMeczu(x)); m.set(w.klucz, e);
  }
  return [...m.values()].filter((e) => e.ofiary.length >= 2).sort((a, b) => b.ofiary.length - a.ofiary.length || ranga(b.d) - ranga(a.d));
}

/** Premie PZPN za rundy STS PP (kwota dla przegranego w rundzie; finał: finalista/zdobywca). */
export function premieRund(roz: Rozgrywki): { runda: string; premia: number; opis: string }[] {
  if (roz.kod !== "STS") return [];
  const P = PREMIE_PP_CENTRALNY;
  return roz.rundy.map((r, i) => r.nazwa === "Finał"
    ? { runda: r.nazwa, premia: P.zdobywca, opis: `zdobywca ${P.zdobywca.toLocaleString("pl-PL")} zł · finalista ${P.finalista.toLocaleString("pl-PL")} zł` }
    : { runda: r.nazwa, premia: P.przegranyWRundzie[i] ?? 0, opis: P.przegranyWRundzie[i] ? `odpadający: ${P.przegranyWRundzie[i].toLocaleString("pl-PL")} zł` : "bez premii (runda wstępna)" });
}

/** Rekordy frekwencji klubów z niższych lig w pucharach (zapis w stanie gry, mały: nazwa → widzowie, rywal, rok). */
export interface RekordFrekwencji { w: number; rywal: string; rok: number; runda: string }
export const rekordyFrekwencji = (s: StanGry) => ((s as unknown as { pucharyRekordy?: Record<string, RekordFrekwencji> }).pucharyRekordy ??= {});

/** Sprawdza mecze rundy: nowe rekordy frekwencji gospodarzy z III ligi i niżej (min. 800 widzów). Zwraca teksty wiadomości. */
export function noweRekordy(s: StanGry, r: RundaPuch, rok: number): string[] {
  const rek = rekordyFrekwencji(s); const out: string[] = [];
  for (const m of r.mecze) {
    if (m.zKariery || m.walkower || m.neutralny || m.przeniesiony || ranga(m.dom) < 4 || m.widzowie < 800) continue;
    const st = rek[m.dom.nazwa];
    if (st && st.w >= m.widzowie) continue;
    rek[m.dom.nazwa] = { w: m.widzowie, rywal: m.gosc.nazwa, rok, runda: r.nazwa };
    if (st || ranga(m.gosc) <= 2) out.push(`${m.dom.nazwa} (${NAZWA_KLASY[m.dom.klasa] ?? m.dom.klasa}) — ${m.widzowie.toLocaleString("pl-PL")} widzów na meczu ${zKlubem(m.gosc.nazwa)}${m.komplet ? " (komplet)" : ""}${st ? `, poprzedni rekord ${st.w.toLocaleString("pl-PL")} (${st.rywal}, ${st.rok})` : ""}`);
  }
  const klucze = Object.keys(rek); if (klucze.length > 250) for (const k of klucze.sort((a, b) => rek[a].w - rek[b].w).slice(0, klucze.length - 250)) delete rek[k];
  return out;
}

/** Pary losowania rundy `i` w rozgrywkach bez klubu gracza (losowanie kraju: losowanie.ts — ten sam kod co w silniku gry). */
export function paryLosowania(_s: StanGry, roz: Rozgrywki, i: number): { dom: string; gosc: string }[] {
  return (roz.rundy[i]?.mecze ?? []).map((m) => ({ dom: m.dom.nazwa, gosc: m.gosc.nazwa }));
}

/** Tekst bez przypisów do regulaminów/źródeł (UI pucharów: „(pkt 5.2)”, „(regulamin …)”, „(uchwała …)”, adresy, „zrodla.ts”). */
export function bezPrzypisow(t: string): string {
  return t
    .replace(/\s*\((?=[^()]*(?:pkt|regulamin|uchwał|źródł|zrodla|http|audyt|\.pdf|wg 2024))[^()]*\)/gi, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s*—\s*(?:regulamin|uchwała)[^.;]*?(?=[.;]|$)/gi, "")
    .replace(/\s+([.,;:])/g, "$1").replace(/\s{2,}/g, " ").trim();
}
