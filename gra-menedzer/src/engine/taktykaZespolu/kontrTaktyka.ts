// Taktyka zespołu (sesja 6) — P37: kontrtaktyka. Gdy jedna drużyna zmieni USTAWIENIE (gracz, trener AI klubu zawodnika,
// trener AI rywala, plan na wynik), trener AI drużyny przeciwnej po kilku minutach odpowiada formacją dobraną POD KSZTAŁT
// rywala (engine/taktyka.ts: starcieKsztaltow — przewaga w środku, trójka stoperów, szerokość), a nie tylko pod wynik.
// Szybkość i trafność odpowiedzi zależą od bystrości trenera AI (poziom trudności: silnikSymulacja.bystroscAI — tylko gdy
// gra przeciw drużynie gracza) i jego elastyczności (DNA: generatorAkcji/trenerAI.charakterTrenera). Uparty nie reaguje.
// Deterministycznie (hasz z klucza meczu) — bez Math.random, strumień losowania silników bez zmian.
// Model gry (minuty reakcji, próg zysku) — README.
import { charakterTrenera } from "../generatorAkcji/trenerAI";
import { bystroscAI } from "../silnikSymulacja/trenerMeczu";
import { tozsamoscTrenera } from "../karuzelaTrenerska/tozsamosc";
import { starcieKsztaltow } from "../taktyka";
import { FORMACJE } from "../mecz";
import type { StanGry } from "../types";

function u01(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

const REPERTUAR: Record<"centralne" | "regionalne" | "okregowe", string[]> = {
  centralne: ["4-2-3-1", "4-3-3", "4-4-2", "4-1-4-1", "3-5-2", "5-3-2", "5-4-1", "4-5-1", "4-2-2-2", "3-4-2-1"],
  regionalne: ["4-4-2", "4-2-3-1", "4-3-3", "4-5-1", "5-3-2"],
  okregowe: ["4-4-2", "4-5-1"],
};

/** Bystrość trenera AI w tym meczu (b ≈ 0,8–1,35 przeciw graczowi, 1 poza tym) × elastyczność (DNA). */
export function bystroscReakcji(s: StanGry, klubAI: string, przeciwGraczowi: boolean): number {
  const b = przeciwGraczowi ? bystroscAI(s) : 1;
  let el = 0.5; try { el = charakterTrenera(s, klubAI).elastycznosc; } catch { /* brak trenera */ }
  return el * b;
}

/** Po ilu minutach trener AI odpowie (null = uparty, nie reaguje). Bystrzejszy — szybciej. */
export function opoznienieReakcji(s: StanGry, klubAI: string, przeciwGraczowi: boolean, klucz: string): number | null {
  const e = bystroscReakcji(s, klubAI, przeciwGraczowi);
  if (e < 0.3) return null;
  return Math.max(2, Math.min(15, Math.round(13 - 8 * e + u01(`${klucz}|opozn`) * 3)));
}

/** Przewaga kształtu: ile nasze ustawienie `f` daje względem ustawienia rywala `r` (mnożnik stosunku goli). */
export function przewagaKsztaltu(f: string, r: string): { atak: number; obrona: number; razem: number } {
  const kM = starcieKsztaltow(f, r), kR = starcieKsztaltow(r, f);
  const atak = kM.atak * kR.przeciek, obrona = kR.atak * kM.przeciek; // nasze gole / gole rywala (mnożniki)
  return { atak, obrona, razem: atak / obrona };
}

/** Odpowiedź trenera AI na ustawienie rywala: formacja z repertuaru (szczebel + tożsamość trenera) o największej przewadze
 *  kształtu; prowadzący waży obronę, goniący — atak. Mniej bystry trener czasem zostaje przy swoim (null). */
export function kontraNaUstawienie(s: StanGry, klubAI: string, formacjaRywala: string, obecna: string, roznica: number, przeciwGraczowi: boolean, klucz: string): string | null {
  const k = s.kluby[klubAI]; if (!k || !FORMACJE[formacjaRywala]) return null;
  const e = bystroscReakcji(s, klubAI, przeciwGraczowi);
  if (u01(`${klucz}|traf`) < Math.max(0, 0.55 - 0.45 * e)) return null; // nie dostrzegł / nie ufa zmianie
  const rep = new Set(k.poziom <= 4 ? REPERTUAR.centralne : k.poziom <= 6 ? REPERTUAR.regionalne : REPERTUAR.okregowe);
  try { const t = tozsamoscTrenera(s, klubAI); rep.add(t.ulubiona); rep.add(t.kryzys); rep.add(t.naFaworyta); } catch { /* bez tożsamości */ }
  rep.add(obecna);
  const ocena = (f: string) => { const p = przewagaKsztaltu(f, formacjaRywala); return roznica > 0 ? -p.obrona * 1.5 + p.atak * 0.5 : roznica < 0 ? p.atak * 1.5 - p.obrona * 0.5 : p.razem; };
  const lista = [...rep].filter((f) => FORMACJE[f]).sort();
  const baza = ocena(obecna);
  let best = obecna, bestV = baza;
  // neutralność kalibracji (jak rownowaga/formacjaAI: TOLERANCJA_GOLI): odpowiedź nie zmienia łącznej liczby goli meczu o > 3%
  const p0 = przewagaKsztaltu(obecna, formacjaRywala), suma0 = p0.atak + p0.obrona;
  for (const f of lista) { const pf = przewagaKsztaltu(f, formacjaRywala); if (Math.abs(pf.atak + pf.obrona - suma0) > 0.03 * suma0) continue; const v = ocena(f); if (v > bestV + 1e-9) { best = f; bestV = v; } }
  return best !== obecna && bestV - baza > 0.004 ? best : null;
}

/** Mecz symulowany: plan na wynik drużyny zmienia ustawienie w 61' — rywal AI odpowiada po opóźnieniu.
 *  Zwraca nową formację rywala i udział minut 61–90, w których już gra odpowiedzią (0–1). */
export function kontraWSymulacji(s: StanGry, klubAI: string, nowaRywala: string, obecnaAI: string, roznicaAI: number, przeciwGraczowi: boolean, klucz: string): { formacja: string; udzial: number } | null {
  const op = opoznienieReakcji(s, klubAI, przeciwGraczowi, klucz); if (op == null) return null;
  const f = kontraNaUstawienie(s, klubAI, nowaRywala, obecnaAI, roznicaAI, przeciwGraczowi, klucz); if (!f) return null;
  return { formacja: f, udzial: Math.max(0, (90 - (61 + op)) / 30) };
}
