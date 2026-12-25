// H29 (sesja 3) — licencje klubowe w futsalu (wersja streszczona, ten sam kod w 4 karierach). Los: losFP "licencjaFP".
// Źródła: Przepisy Licencyjne dla klubów futsalu na sezon 2021/2022 i następne (uchwała Zarządu PZPN nr V/85 z 25.05.2021): kryteria prawne,
// sportowe, infrastrukturalne, personalne i finansowe; organ — Komisja ds. Licencji Klubowych PZPN, odwołanie do Komisji Odwoławczej ds. Licencji
// Klubowych PZPN w 5 dni od decyzji; dokumenty do 10.06 (Futsal Ekstraklasa) / 15.06 (I liga), decyzje do 25.06 / 30.06; sankcje 100–5000 zł albo
// 1–5 pkt; S.01 — drużyny w MMP w co najmniej 2 kategoriach (w tym U-19 albo U-17), S.02 — co najmniej 2 młodzieżowców w protokole przy 14
// zawodnikach, I.03 — dla kibiców gości ≥ 5% miejsc (min. 15) w osobnym sektorze, I.04 — boisko co najmniej 38 × 18 m, P.04 — trener pierwszej
// drużyny z ważną licencją trenerską, F.01–F.03 — brak przeterminowanych zobowiązań na 31.05 (powstałych do 31.03). Regulamin Futsal Ekstraklasy
// (tekst jednolity 28.08.2024) art. 2.1–2.3 i 23.1–23.4 — gra w lidze wymaga licencji, hala spełnia wymogi licencyjne (protokół weryfikacji hali).
// Uwaga: aktualność przepisów z 2021 na sezon 2026/27 — niezweryfikowana (nowszego tekstu nie znaleziono).
// MODEL GRY (README): spełnienie kryteriów przez drużyny (los z poziomu ligi), wysokość sankcji, czy odwołanie się udaje; drużyna bez licencji
// w grze — licencja z nadzorem (kara finansowa) zamiast wycofania (wycofania nie symulujemy).
import type { StanGry } from "../types";
import { losFP } from "./stan";
import type { LigaFP } from "./typy";

export type KryteriumLic = "S.01" | "S.02" | "I.03" | "I.04" | "P.04" | "F.01";
export const KRYTERIA_LICENCJI: { kod: KryteriumLic; grupa: "sportowe" | "infrastrukturalne" | "personalne" | "finansowe"; opis: string }[] = [
  { kod: "S.01", grupa: "sportowe", opis: "drużyny młodzieżowe w MMP w futsalu (co najmniej 2 kategorie, w tym U-19 albo U-17)" },
  { kod: "S.02", grupa: "sportowe", opis: "co najmniej 2 młodzieżowców w protokole przy 14 zawodnikach" },
  { kod: "I.03", grupa: "infrastrukturalne", opis: "sektor gości: co najmniej 5% miejsc, nie mniej niż 15" },
  { kod: "I.04", grupa: "infrastrukturalne", opis: "boisko co najmniej 38 × 18 m" },
  { kod: "P.04", grupa: "personalne", opis: "trener pierwszej drużyny z ważną licencją trenerską" },
  { kod: "F.01", grupa: "finansowe", opis: "brak przeterminowanych zobowiązań na 31 maja (powstałych do 31 marca)" },
];
export const TERMINY_LICENCJI = { fEkstra: { dokumenty: "06-10", decyzja: "06-25" }, fI: { dokumenty: "06-15", decyzja: "06-30" }, odwolanieDni: 5, sankcje: { zlMin: 100, zlMax: 5000, pktMin: 1, pktMax: 5 } };
export interface LicencjaFP { druzyna: string; kod: string; sezon: number; spelnione: KryteriumLic[]; niespelnione: KryteriumLic[]; decyzja: "przyznana" | "z nadzorem" | "odmowa → odwołanie uwzględnione"; sankcja?: string; data: string }

/** Postępowanie licencyjne drużyny na sezon R/R+1 (liga z sezonu R−1, w której drużyna grała). */
export function licencjaDruzyny(s: StanGry, druzyna: string, kod: "fEkstra" | "fI", R: number): LicencjaFP {
  const r = losFP(s, "licencjaFP", druzyna, kod, R); const pSp = kod === "fEkstra" ? 0.9 : 0.8;
  const spelnione: KryteriumLic[] = [], niespelnione: KryteriumLic[] = [];
  for (const k of KRYTERIA_LICENCJI) (r.szansa(k.kod === "I.04" || k.kod === "P.04" ? Math.min(0.97, pSp + 0.05) : pSp) ? spelnione : niespelnione).push(k.kod);
  const T = TERMINY_LICENCJI[kod]; const data = `${R}-${T.decyzja}`;
  if (!niespelnione.length) return { druzyna, kod, sezon: R, spelnione, niespelnione, decyzja: "przyznana", data };
  const S = TERMINY_LICENCJI.sankcje; const fin = niespelnione.includes("F.01");
  const sankcja = fin || niespelnione.length >= 3 ? `${r.int(S.pktMin, Math.min(S.pktMax, niespelnione.length + 1))} pkt ujemne` : `${Math.round(r.int(S.zlMin, S.zlMax) / 100) * 100} zł kary`;
  return { druzyna, kod, sezon: R, spelnione, niespelnione, decyzja: fin && r.szansa(0.5) ? "odmowa → odwołanie uwzględnione" : "z nadzorem", sankcja, data };
}
/** Licencja drużyny osoby w lidze L (Futsal Ekstraklasa / I liga) na sezon L.sezon. */
export function licencjaLigi(s: StanGry, L: LigaFP | undefined, druzyna: string | undefined): LicencjaFP | undefined {
  if (!L || !druzyna || (L.kod !== "fEkstra" && L.kod !== "fI")) return undefined; return licencjaDruzyny(s, druzyna, L.kod, L.sezon);
}

/** 2.1.26 (H29): punkty ujemne z decyzji licencyjnych drużyn ligi (Futsal Ekstraklasa / I liga) na sezon L.sezon — sankcja „n pkt ujemne”
 *  (PZPN V/85: 1–5 pkt) odejmowana w tabeli (tabelaFP). Ten sam los „licencjaFP” co widok licencji — bez nowych losowań. */
export function ujemneLicencji(s: StanGry, L: LigaFP): Record<string, number> {
  const out: Record<string, number> = {}; if (L.kod !== "fEkstra" && L.kod !== "fI") return out;
  for (const d of L.druzyny) { const lic = licencjaDruzyny(s, d.nazwa, L.kod, L.sezon); const m = lic.sankcja?.match(/^(\d+) pkt ujemne$/); if (m) out[d.nazwa] = Number(m[1]); }
  return out;
}
/** Ustawia L.ujemne (nowa liga, zmiana drużyny osoby, liga ze starego zapisu przed rozliczeniem). */
export function ustawUjemneLicencji(s: StanGry, L: LigaFP): void { if (L.rozliczona || (L.kod !== "fEkstra" && L.kod !== "fI")) return; L.ujemne = ujemneLicencji(s, L); }
