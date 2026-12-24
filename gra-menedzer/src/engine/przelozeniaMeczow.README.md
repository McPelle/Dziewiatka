# przelozeniaMeczow (P95, 2.1.20)

Rejestr przełożeń meczów klubu gracza i widok sezonu dla terminarza (menedżer i kariera zawodnika).

## Źródła (KROK 0)

* **PZPN — regulaminy rozgrywek 1., 2. i 3. Ligi, sezon 2026/27, art. 18:** klub, którego zawodnicy zostali powołani do
  reprezentacji na mecz w terminie FIFA, może wnioskować o przełożenie; decyduje organ prowadzący rozgrywki (zgoda nie jest
  obowiązkowa). Mechanizm: `generatorSwiataReprezentacji/powolania.ts: wniosekOPrzelozenie` (bez zmian, tylko zapis).
* **Aura:** decyzja sędziego / organu przy boisku niezdatnym do gry — istniejący mechanizm `sezon.ts` + generator pogody.
* **Puchary UEFA:** przesunięcie meczu ligowego — istniejący `kalendarz.ts: przelozenieZPowoduPucharow`.
* Zawodnik nie jest stroną wniosku — składa go klub.
* **Brak źródła:** przełożenia z powodu epidemii (brak przepisu w regulaminach 2026/27) — nie robione.
