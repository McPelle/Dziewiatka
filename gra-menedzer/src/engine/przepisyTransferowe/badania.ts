// P54 — badania medyczne PRZED podpisaniem umowy / rejestracją transferu (wszystkie kluby, oba tryby kariery).
// RSTP FIFA art. 18 ust. 4: ważność umowy nie może zależeć od pozytywnego wyniku badań lekarskich — badania odbywają się
// więc przed podpisem, a ich wynik zmienia decyzję klubu (kwota, termin, zerwanie), nigdy nie unieważnia podpisanej umowy.
// Werdykt (model gry): ryzyko z historii urazów, wieku, obecnego urazu i podatności (rynekTransferowy/przepisy: ryzykoMedyczne).
import type { StanGry, Zawodnik } from "../types";
import { ryzykoMedyczne } from "../rynekTransferowy/przepisy";
import { losPT } from "./los";

export type WerdyktBadan = "zdolny" | "uwagi" | "leczenie" | "niezdolny";
export interface WynikBadan {
  werdykt: WerdyktBadan;
  /** uwagi: o ile (ułamek) klub obniża kwotę transferu / premię za podpis */
  obnizka: number;
  /** leczenie: o ile dni przesuwa się podpis (zawodnik kończy leczenie, powtórne badania) */
  dni: number;
  opis: string;
}
export type DecyzjaPoBadaniach = "kontynuuj" | "renegocjuj" | "zerwij";

/** Wynik badań zawodnika `z` w sprawie `klucz` (oferta, negocjacje) — ten sam w obu trybach dla tego samego świata. */
export function wynikBadan(s: StanGry, z: Zawodnik, klucz: string): WynikBadan {
  const r = losPT(s, "badania", klucz, z.id);
  const ryz = ryzykoMedyczne(z);
  const x = r.f();
  const uraz = (z.kontuzja ?? 0) > 0;
  if (x < ryz * 0.3) return { werdykt: "niezdolny", obnizka: 0, dni: 0, opis: uraz ? "uraz, który wyklucza zawodnika na dłużej" : "poważne zmiany przeciążeniowe w badaniu obrazowym" };
  if (x < ryz * 0.65) { const ob = Math.round((0.1 + r.f() * 0.15) * 100) / 100; return { werdykt: "uwagi", obnizka: ob, dni: 0, opis: "przebyte urazy — lekarz klubu zaleca ostrożność" }; }
  if (uraz || x < ryz) { const dni = uraz ? Math.max(3, Math.min(28, Math.round((z.kontuzja ?? 1) * 7))) : r.int(4, 10); return { werdykt: "leczenie", obnizka: 0, dni, opis: uraz ? "bieżący uraz — podpis po zakończeniu leczenia" : "drobny uraz — powtórne badania" }; }
  return { werdykt: "zdolny", obnizka: 0, dni: 0, opis: "badania bez zastrzeżeń" };
}

/** Decyzja klubu AI po badaniach (ta sama reguła dla klubu kupującego zawodnika gracza, AI–AI i ofert dla zawodnika kariery). */
export function decyzjaKlubuPoBadaniach(w: WynikBadan): DecyzjaPoBadaniach {
  return w.werdykt === "niezdolny" ? "zerwij" : w.werdykt === "uwagi" ? "renegocjuj" : "kontynuuj";
}
/** Kwota po renegocjacji (uwagi lekarza) — zaokrąglona do 100 zł. */
export const kwotaPoBadaniach = (kwota: number, w: WynikBadan) => (w.werdykt === "uwagi" ? Math.round((kwota * (1 - w.obnizka)) / 100) * 100 : kwota);

/** Transfer z kwotą między klubami (AI–AI, AI kupuje zawodnika klubu gracza): badania przed rejestracją. Zwraca kwotę po
 *  badaniach albo null — klub kupujący rezygnuje (niezdolny). `leczenie` — transfer dochodzi do skutku, zawodnik leczy uraz w nowym klubie. */
export function badaniaTransferuAI(s: StanGry, z: Zawodnik, kupiecId: string, kwota: number, klucz: string): { kwota: number; wynik: WynikBadan } | null {
  const w = wynikBadan(s, z, `${klucz}|${kupiecId}|${s.sezon}|${s.licznikDni ?? 0}`);
  const d = decyzjaKlubuPoBadaniach(w);
  if (d === "zerwij") return null;
  return { kwota: kwotaPoBadaniach(kwota, w), wynik: w };
}
