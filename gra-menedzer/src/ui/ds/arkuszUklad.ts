// P10: progi arkusza ekranu (czyste, bez react-native — testowalne w Node: scripts/paczka-p10/tester.ts).
import type { Uklad } from "./responsywnoscProgi";

/** Ile kolumn kart w arkuszu: telefon 1; tablet/komputer 2, gdy arkusz ma ≥ 880 px (dwie karty po ≥ 420 px). */
export function kolumnyArkusza(u: Pick<Uklad, "typ" | "szer">): 1 | 2 {
  return u.typ !== "telefon" && u.szer - 32 >= 880 ? 2 : 1;
}

/** Maks. szerokość arkusza [px]: telefon — cały ekran (null), tablet/komputer — 760 px dla jednej kolumny, do 1120 px dla dwóch. */
export function szerokoscArkusza(u: Pick<Uklad, "typ" | "szer">, kolumny: number): number | null {
  if (u.typ === "telefon") return null;
  return Math.min(kolumny > 1 ? 1120 : 760, u.szer - 32);
}
