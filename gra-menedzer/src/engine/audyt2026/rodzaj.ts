// Audyt 2026 — czasownik w czasie przeszłym zgodny z rodzajem nazwy klubu: „Legia odrzuciła”, „Czarni wycofali się”,
// „Zagłębie złożyło”, „Górnik wygrał”. Rodzaj wg rodzajKlubu (generatorSwiata/teksty): skróty LKS/KS → „klub” (m).
import { rodzajKlubu } from "../generatorSwiata/teksty";

/** `m` — forma męska („wycofał”), `mn` — mnoga („wycofali”); żeńska i nijaka tworzone z męskiej (+a / +o). */
export function czKlubu(nazwa: string, m: string, mn: string): string {
  const r = rodzajKlubu(nazwa);
  return r === "mn" ? mn : r === "z" ? `${m}a` : r === "n" ? `${m}o` : m;
}
