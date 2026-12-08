# Sezon bez bota — test regresji

Jeden pełny sezon **bez żadnej decyzji gracza** (tylko „Dalej” = `dalejDzien`) na kilku szczeblach. Sezon musi dojść do końca,
a kalendarz nie może stanąć (10 dni bez zmiany daty = błąd).

```
npx tsx scripts/sezon-bez-bota/tester.ts                       # Ekstraklasa, 1. liga, III liga, IV liga, klasa B, najniższa klasa
npx tsx scripts/sezon-bez-bota/tester.ts --ziarna 2026,7,42     # kilka światów
npx tsx scripts/sezon-bez-bota/tester.ts --szczeble 4,5 --bez-zwolnien   # zwolnienie trenera = błąd (strojenie balansu)
```

Jedyna legalna blokada to zwolnienie trenera (Pulpit pokazuje ekran „Zostałeś zwolniony” z listą klubów). Tester robi wtedy
to samo co gracz: podpisuje pierwszy klub z listy i gra dalej (w raporcie: „zwolnienia: …”). Brak klubów do objęcia = błąd.

Na wyjściu: liczba dni sezonu, miejsce i punkty klubu gracza, ewentualne zwolnienia. Kod wyjścia 1 przy błędzie.
