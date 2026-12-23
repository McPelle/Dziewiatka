// Czas wczytania (sesja 2, zgoda sesji głównej): szybka ścieżka kołnierzy przy wczytaniu zapisu. Pełne rozstrzygnięcie
// (ui/kolnierzeSwiata.ts) liczy komplety każdego klubu świata — 3,4–4,4 s na SE2 (CPU ×4) przy KAŻDYM wczytaniu, choć wynik
// (Klub.kolnierzSol) jest już w zapisie. Gdy każdy klub spoza rejestru ma kolnierzSol — aktywny świat budujemy wprost z
// zapisanych rozwiązań (to samo, co pełna ścieżka przekazuje do ustawAktywnySwiat). Stary zapis bez kolnierzSol → pełna ścieżka.
// Plików strojów nie zmieniamy; test 261: kity() wszystkich klubów identyczne dla obu ścieżek (świeży, 2.1.18, 10 sezonów).
import type { Klub } from "../engine/types";
import { wRejestrze } from "../engine/generatorKolnierzy/rejestr";
import { ustawAktywnySwiat } from "../engine/generatorKolnierzy/swiat";
import type { SolKolnierza } from "../engine/generatorKolnierzy/generator";
import { rozstrzygnijKolnierzeSwiata } from "./kolnierzeSwiata";

type KlubK = Pick<Klub, "nazwa"> & Partial<Pick<Klub, "kolnierzSol">>;

/** Aktywny świat kołnierzy z rozwiązań zapisanych w klubach; false (nic nie zmienia), gdy któremuś klubowi spoza rejestru brakuje rozwiązania. */
export function kolnierzeZZapisu(kluby: Record<string, KlubK | undefined>): boolean {
  const wynik = new Map<string, SolKolnierza>();
  for (const k of Object.values(kluby)) {
    if (!k?.nazwa || wRejestrze(k.nazwa)) continue;
    if (!k.kolnierzSol || typeof k.kolnierzSol !== "object") return false;
    if (!wynik.has(k.nazwa)) wynik.set(k.nazwa, k.kolnierzSol as SolKolnierza); // pełna ścieżka: pierwsza nazwa wygrywa
  }
  ustawAktywnySwiat(kluby as never, wynik);
  return true;
}

/** Krok wczytania: szybka ścieżka albo (stary zapis) pełne rozstrzygnięcie. Zwraca, którą ścieżką poszło. */
export function kolnierzePrzyWczytaniu(kluby: Record<string, KlubK | undefined>): "zapis" | "pelna" {
  if (kolnierzeZZapisu(kluby)) return "zapis";
  rozstrzygnijKolnierzeSwiata(kluby as never);
  return "pelna";
}
