// Audyt 2026 — miejscownik nazw lig („w Betclic 2. Lidze”, „w IV lidze małopolskiej”, „w klasie okręgowej”), zbudowany na
// dopełniaczu z generatorAwansowSpadkow/tekst (przymiotniki żeńskie mają tę samą końcówkę w obu przypadkach: małopolskiej).
// Nazwy, których nie rozpoznaje (ligi juniorskie, zagraniczne), wracają w formie „w rozgrywkach: <nazwa>” — bez złej odmiany.
import { dopLigi } from "../generatorAwansowSpadkow/tekst";

export function wLidze(nazwa: string): string {
  const d = dopLigi(nazwa);
  if (d === nazwa.replace(/^(PKO BP |Betclic )/, "")) return /liga|klasa|ekstraklasa/i.test(nazwa) ? `w rozgrywkach: ${nazwa}` : `w ${nazwa}`;
  return "w " + d.replace(/^Ekstraklasy/, "Ekstraklasie").replace(/^(\d\.) Ligi/, "$1 Lidze").replace(/^([IV]+) ligi/, "$1 lidze").replace(/^klasy /, "klasie ");
}
