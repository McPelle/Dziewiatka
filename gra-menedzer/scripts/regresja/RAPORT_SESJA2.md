# Raport sesji 2 (gałąź `claude/sesja2-2118`, wydanie 2.1.18)

Każdy punkt to osobny commit. Parytet trybów: sekcje 90–99. „Co nowego”: `scripts/regresja/coNowego_sesja2.txt`.

## Uwaga przy starcie — naprawiony tester parytetu (scalenie)

`scripts/parytet-trybow/tester.ts` na `claude/latka-2116` (9831e40a) nie kompilował się: przy scaleniu ucięło funkcje
sekcji 70 (`sekcja2120RezerwyPonadLige`), 72 (`sekcja2120ZniknieteHerby`) i 77 (`sekcja2121PucharyHaliPlazy`) — zostało
osierocone `];` i odwołania do nieistniejących funkcji. Przywrócone dosłownie z commitów 1b51d172, ef67102d i fbe03914
(bez zmian treści). Bez tego żadna sekcja parytetu nie ruszała.

## P113 — kariera zawodnika: „Mój tydzień”

* **Co:** w poniedziałek podsumowanie minionego tygodnia — dni zajęć z drużyną, treningi 1:1 (fokus, przyrost), co trenowała
  drużyna (z raportu asystenta klubu — ten sam generator co u menedżera), obciążenie zawodnika (ACWR, wellness, sen), mecze
  z rolą, minutami, notami i średnią, rozwój OVR i umiejętności szczegółowych (wzrosty/spadki), forma/kondycja/morale
  początek → koniec, nowy uraz, status u trenera. Historia 8 tygodni; karta „Mój tydzień” w Profilu.
* **Pliki:** `src/engine/karieraZawodnika/tydzien.ts` (nowy), hak w `karieraZawodnika/dzien.ts` (3 miejsca), pola
  opcjonalne w `typy.ts`, `ui/zawodnik/MojTydzien.tsx`, jedna linia w `KarieraZawodnika.tsx`.
* **Źródła (KROK 0):** brak nowych przepisów — moduł niczego nie wymyśla, opisuje liczby silnika (README modułu).
* **Parytet:** sekcja 90 — mecz grany (z oczu zawodnika) i symulowany → identyczny raport; liczby = dziennik meczów;
  determinizm; stary zapis bez pól.
* **Ryzyka:** raport pierwszego tygodnia po wczytaniu starego zapisu pojawia się dopiero po pełnym tygodniu. Trening drużyny
  jest w raporcie tylko wtedy, gdy generator treningów klubu jest włączony (domyślnie tak).
