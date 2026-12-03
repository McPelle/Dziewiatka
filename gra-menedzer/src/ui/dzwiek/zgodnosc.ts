// Nakładka zgodna z API starego modułu src/ui/three/dzwiek.ts (te same nazwy i sygnatury) — przełącza widok 3D
// na nowy silnik jedną zmianą importu w Mecz3D.tsx:
//   import { gwizdek, gwizdyTrybun, kopniecie, napiecie, oklaski, reakcjaTrybun } from "../dzwiek/zgodnosc";
// oraz ustawieniem DZWIEK_3D_NOWY = true (MeczNaZywo startuje wtedy nowy silnik także w widoku 3D).
import { dzwiekMeczu, ustawWyciszenieMeczu, wyciszonyMecz } from "./dzwiekMeczu";
export { ustawKamereDzwieku } from "../leniwe/dzwiekPrzestrzenny";

/** Czy widok 3D używa nowego silnika (włączyć razem z podmianą importu w Mecz3D.tsx). */
export const DZWIEK_3D_NOWY = true;
/** Flaga + przełącznik testowy (localStorage „dz_dzwiek3d” = "1"/"0") — do pomiarów przed podmianą importu w Mecz3D. */
export function dzwiek3DNowy(): boolean { try { const v = localStorage.getItem("dz_dzwiek3d"); if (v === "1") return true; if (v === "0") return false; } catch { /* */ } return DZWIEK_3D_NOWY; }

export function startDzwieku(frekwencja: number) { if (!dzwiekMeczu.aktywny) dzwiekMeczu.start({ klucz: "mecz", pojemnosc: 5000, poziom: 4, widzow: Math.round(Math.max(0, Math.min(1, frekwencja)) * 5000) }); }
export const stopDzwieku = () => dzwiekMeczu.stop();
export const wycisz = (w: boolean) => ustawWyciszenieMeczu(w);
export const czyWyciszony = () => wyciszonyMecz();
/** Napięcie akcji 0–1 i pozycja piłki wzdłuż boiska (−1…1; Mecz3D podaje bx/52) — piłka dla dźwięku przestrzennego. */
export const napiecie = (n: number, pan?: number) => { dzwiekMeczu.napiecie(n); if (pan != null && Number.isFinite(pan)) dzwiekMeczu.ustawPilke(pan); };
export function gwizdek(dlugi = false, ile = 1) { dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: ile >= 3 ? "potrojny" : ile === 2 ? "podwojny" : dlugi ? "dlugi" : "krotki" }); }
export function kopniecie(sila = 1) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: sila >= 0.8 ? "strzal" : sila >= 0.35 ? "podanie" : "przyjecie", sila: Math.max(0.2, sila) }); }
export function reakcjaTrybun(typ: "gol" | "zawod" | "ooo", przyspiewka = false, sila = 1) {
  if (typ === "gol") { dzwiekMeczu.zdarzenie(sila < 0.5 ? "golGosci" : "gol", { sila: Math.max(0.5, sila) }); if (przyspiewka) setTimeout(() => dzwiekMeczu.zdarzenie("doping"), 5000); }
  else dzwiekMeczu.zdarzenie(typ === "zawod" ? "pudlo" : "obrona", { sila });
}
export const gwizdyTrybun = (sila = 1) => dzwiekMeczu.zdarzenie("gwizdy", { sila });
export const oklaski = (sila = 1, sek = 3) => dzwiekMeczu.zdarzenie("oklaski", { sila, sek });
