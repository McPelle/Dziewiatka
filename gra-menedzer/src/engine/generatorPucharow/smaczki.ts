// Smaczki Pucharu Polski: „Kopciuszek” (najniżej notowana drużyna w stawce), niespodzianki rundy i seria „pogromców”
// (drużyna eliminująca wyżej notowanych w kolejnych rundach), rekordy frekwencji klubów z niższych lig (zapis w stanie gry),
// premie PZPN za rundy (regulamin pkt 14, data/nagrodyCentralne.ts) i losowanie następnej rundy (UI: losowanie na żywo).
// Czyste funkcje na wynikach symulacji (kraj.ts) — bez losowości i bez pieniędzy (premie klubu gracza wypłaca puchar.ts).
import { PREMIE_PP_CENTRALNY } from "../../data/nagrodyCentralne";
import type { StanGry } from "../types";
import { narzKlubu } from "../odmiana";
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
    if (st || ranga(m.gosc) <= 2) out.push(`${m.dom.nazwa} (${NAZWA_KLASY[m.dom.klasa] ?? m.dom.klasa}) — ${m.widzowie.toLocaleString("pl-PL")} widzów na meczu z ${narzKlubu(m.gosc.nazwa)}${m.komplet ? " (komplet)" : ""}${st ? `, poprzedni rekord ${st.w.toLocaleString("pl-PL")} (${st.rywal}, ${st.rok})` : ""}`);
  }
  const klucze = Object.keys(rek); if (klucze.length > 250) for (const k of klucze.sort((a, b) => rek[a].w - rek[b].w).slice(0, klucze.length - 250)) delete rek[k];
  return out;
}

/** Pary losowania rundy `i` (do pokazu „na żywo”): mecze bazowej symulacji; para klubu gracza — z silnika gry (`najblizszy`). */
export function paryLosowania(s: StanGry, roz: Rozgrywki, i: number, moj: string): { dom: string; gosc: string; nasz?: boolean; czeka?: boolean }[] {
  const r = roz.rundy[i]; if (!r) return [];
  const pary = r.mecze.map((m) => ({ dom: m.dom.nazwa, gosc: m.gosc.nazwa }));
  const p = s.puchar; const n = p?.najblizszy;
  const fazaOk = roz.kod === "STS" ? p?.faza === "glowny" : p?.faza === "regionalny";
  const rywal = n && fazaOk && n.runda === p?.runda ? s.kluby[n.rywal]?.nazwa : undefined;
  const mojaPara = pary.findIndex((x) => x.dom === moj || x.gosc === moj); if (mojaPara < 0) return pary;
  if (!rywal) { const x = pary.splice(mojaPara, 1)[0]; const sam = x.dom === moj ? x.gosc : x.dom; return [...pary, { dom: moj, gosc: "?", nasz: true, czeka: true }, { dom: sam, gosc: "?", czeka: true }]; }
  const a = pary.splice(mojaPara, 1)[0]; const sierota1 = a.dom === moj ? a.gosc : a.dom;
  const j = pary.findIndex((x) => x.dom === rywal || x.gosc === rywal);
  let sierota2: string | undefined; if (j >= 0) { const b = pary.splice(j, 1)[0]; sierota2 = b.dom === rywal ? b.gosc : b.dom; }
  const out = [...pary, n!.uSiebie ? { dom: moj, gosc: rywal, nasz: true } : { dom: rywal, gosc: moj, nasz: true }];
  if (sierota2 && sierota1 !== rywal) out.push({ dom: sierota1, gosc: sierota2 });
  return out;
}
