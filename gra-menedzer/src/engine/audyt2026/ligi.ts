// Audyt 2026 — miejscownik nazw lig („w Betclic 2. Lidze”, „w TEXOM Małopolskiej 4. Lidze”, „w klasie okręgowej”) — z jednej funkcji
// nazw lig (engine/nazwaLigiTekst, uwaga 307): miejsca oficjalne (nagrody, baraże) dostają nazwę oficjalną ze sponsorem.
// Nazwy, których nie rozpoznaje (ligi juniorskie, zagraniczne), wracają w formie „w rozgrywkach: <nazwa>” — bez złej odmiany.
import { wLidzeTekst } from "../nazwaLigiTekst";

export function wLidze(nazwa: string): string {
  return wLidzeTekst(nazwa, "nagroda");
}
