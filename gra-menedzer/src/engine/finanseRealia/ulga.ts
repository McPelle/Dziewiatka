// P81 — ulga sponsoringowa (prosportowa). Ustawa o CIT art. 18ee (Dz.U. 2026 poz. 554) i ustawa o PIT art. 26ha
// (Dz.U. 2026 poz. 592): podatnik odlicza od podstawy opodatkowania 50% kosztów uzyskania przychodów poniesionych na
// działalność sportową, tj. na finansowanie: 1) klubu sportowego z art. 28 ust. 1 ustawy o sporcie (klub NIEdziałający
// w celu osiągnięcia zysku) na cele z art. 28 ust. 2; 2) stypendium sportowego; 3) imprezy sportowej niebędącej masową
// imprezą sportową. Odliczenie nie większe niż dochód (CIT: z przychodów innych niż zyski kapitałowe; PIT: z działalności
// gospodarczej), w zeznaniu za rok poniesienia kosztów, z informacją o kosztach (art. 18ee ust. 9–10). PIT: tylko skala
// (art. 26 ust. 1) albo liniowy (art. 30c) — ryczałt nie ma tej ulgi. Samorząd (gmina) nie płaci podatku dochodowego.
// Gra: oszczędność podatkowa obniża realny koszt sponsora, więc w negocjacjach może on dołożyć do tej kwoty (górna granica).
import type { Klub } from "../types";
import { CIT, CIT_MALY, PIT_LINIOWY, PIT_SKALA_1, PROG_IMPREZY_MASOWEJ, ULGA_ODLICZENIE } from "./stale";

export type PodatekSponsora = "CIT" | "CIT-maly" | "PIT-skala" | "PIT-liniowy" | "brak";
export type WlasnoscK = "spolka" | "inwestor" | "samorzad" | "stowarzyszenie";
export const STAWKA_PODATKU: Record<PodatekSponsora, number> = { CIT, "CIT-maly": CIT_MALY, "PIT-skala": PIT_SKALA_1, "PIT-liniowy": PIT_LINIOWY, brak: 0 };

/** Forma opodatkowania sponsora (model gry wg wielkości firmy): mikro — jednoosobowa działalność (PIT, skala), mała — mały
 *  podatnik CIT (9%), średnia i duża — CIT 19%; samorząd — brak podatku dochodowego. */
export function podatekSponsora(wielkosc: "mikro" | "mala" | "srednia" | "duza", samorzad = false): PodatekSponsora {
  if (samorzad) return "brak";
  return wielkosc === "mikro" ? "PIT-skala" : wielkosc === "mala" ? "CIT-maly" : "CIT";
}
/** Podstawa ulgi dla wydatku na klub: pkt 1 (klub non-profit: stowarzyszenie albo klub samorządowy), pkt 3 (spółka
 *  — tylko mecze, które nie są masową imprezą sportową: stadion poniżej 1000 miejsc), inaczej brak. */
export function podstawaUlgi(k: Pick<Klub, "pojemnosc">, wl: WlasnoscK): { pkt: 1 | 3 | null; opis: string } {
  if (wl === "stowarzyszenie" || wl === "samorzad") return { pkt: 1, opis: "finansowanie klubu sportowego niedziałającego w celu osiągnięcia zysku" };
  if ((k.pojemnosc ?? 0) < PROG_IMPREZY_MASOWEJ) return { pkt: 3, opis: "finansowanie meczów, które nie są masową imprezą sportową" };
  return { pkt: null, opis: "klub działa dla zysku, a mecze są masowymi imprezami — ulga nie przysługuje" };
}
export interface UlgaSponsora { podatek: PodatekSponsora; pkt: 1 | 3 | null; odliczenie: number; oszczednosc: number; udzial: number; opis: string }
/** Ulga dla konkretnego wydatku sponsora (kwota roczna). `dochod` — dochód firmy (limit odliczenia); brak — bez limitu. */
export function ulgaSponsora(kwota: number, podatek: PodatekSponsora, podst: { pkt: 1 | 3 | null; opis: string }, dochod?: number): UlgaSponsora {
  if (!podst.pkt || podatek === "brak" || kwota <= 0) return { podatek, pkt: podst.pkt, odliczenie: 0, oszczednosc: 0, udzial: 0, opis: podatek === "brak" ? "samorząd nie płaci podatku dochodowego — bez ulgi" : podst.opis };
  const odliczenie = Math.min(kwota * ULGA_ODLICZENIE, dochod ?? Infinity);
  const oszczednosc = Math.round(odliczenie * STAWKA_PODATKU[podatek]);
  return { podatek, pkt: podst.pkt, odliczenie: Math.round(odliczenie), oszczednosc, udzial: oszczednosc / kwota, opis: podst.opis };
}
/** Opis dla negocjacji (bez przypisów). */
export function opisUlgi(u: UlgaSponsora, kwota: number): string {
  if (!u.oszczednosc) return `Ulga sponsoringowa: brak (${u.opis}).`;
  return `Ulga sponsoringowa: firma odliczy ${Math.round(u.odliczenie).toLocaleString("pl-PL")} zł od podstawy opodatkowania — podatek niższy o ok. ${u.oszczednosc.toLocaleString("pl-PL")} zł, realny koszt ${Math.round(kwota - u.oszczednosc).toLocaleString("pl-PL")} zł.`;
}
/** Hak negocjacji: wydatek sponsora z ulgą kosztuje go mniej, więc górna granica oferty rośnie o oszczędność. */
export const mnoznikGranicyUlgi = (u: UlgaSponsora) => 1 + u.udzial;
