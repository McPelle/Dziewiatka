// Nakładka zgodna z API starego modułu src/ui/three/dzwiek.ts (te same nazwy i sygnatury) — przełącza widok 3D
// na nowy silnik jedną zmianą importu w Mecz3D.tsx:
//   import { gwizdek, gwizdyTrybun, kopniecie, napiecie, oklaski, reakcjaTrybun } from "../dzwiek/zgodnosc";
// oraz ustawieniem DZWIEK_3D_NOWY = true (MeczNaZywo startuje wtedy nowy silnik także w widoku 3D).
import { dzwiekMeczu, ustawWyciszenieMeczu, wyciszonyMecz } from "./dzwiekMeczu";

/** Czy widok 3D używa nowego silnika (włączyć razem z podmianą importu w Mecz3D.tsx). */
export const DZWIEK_3D_NOWY = false;

export function startDzwieku(frekwencja: number) { if (!dzwiekMeczu.aktywny) dzwiekMeczu.start({ klucz: "mecz", pojemnosc: 5000, poziom: 4, widzow: Math.round(Math.max(0, Math.min(1, frekwencja)) * 5000) }); }
export const stopDzwieku = () => dzwiekMeczu.stop();
export const wycisz = (w: boolean) => ustawWyciszenieMeczu(w);
export const czyWyciszony = () => wyciszonyMecz();
export const napiecie = (n: number, _pan?: number) => dzwiekMeczu.napiecie(n);
export function gwizdek(dlugi = false, ile = 1) { dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: ile >= 3 ? "potrojny" : ile === 2 ? "podwojny" : dlugi ? "dlugi" : "krotki" }); }
export function kopniecie(sila = 1) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: sila >= 0.8 ? "strzal" : sila >= 0.35 ? "podanie" : "przyjecie", sila: Math.max(0.2, sila) }); }
export function reakcjaTrybun(typ: "gol" | "zawod" | "ooo", przyspiewka = false, sila = 1) {
  if (typ === "gol") { dzwiekMeczu.zdarzenie(sila < 0.5 ? "golGosci" : "gol", { sila: Math.max(0.5, sila) }); if (przyspiewka) setTimeout(() => dzwiekMeczu.zdarzenie("doping"), 5000); }
  else dzwiekMeczu.zdarzenie(typ === "zawod" ? "pudlo" : "obrona", { sila });
}
export const gwizdyTrybun = (sila = 1) => dzwiekMeczu.zdarzenie("gwizdy", { sila });
export const oklaski = (sila = 1, sek = 3) => dzwiekMeczu.zdarzenie("oklaski", { sila, sek });
