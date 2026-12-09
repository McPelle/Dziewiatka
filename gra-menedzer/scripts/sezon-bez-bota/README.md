# Sezon bez bota — test regresji

Jeden pełny sezon **bez żadnej decyzji gracza** (tylko „Dalej” = `dalejDzien`) na kilku szczeblach. Sezon musi dojść do końca,
a kalendarz nie może stanąć (10 dni bez zmiany daty = błąd).

```
npx tsx scripts/sezon-bez-bota/tester.ts                       # Ekstraklasa, 1. liga, III liga, IV liga, klasa B, najniższa klasa
npx tsx scripts/sezon-bez-bota/tester.ts --ziarna 2026,7,42     # kilka światów
npx tsx scripts/sezon-bez-bota/tester.ts --szczeble 4,5 --bez-zwolnien   # zwolnienie trenera = błąd (strojenie balansu)
npx tsx scripts/sezon-bez-bota/tester.ts --sciezki opolskie-b11,krakow-i   # wybrane prawdziwe ścieżki (po kolei dla przebiegów)
```

Każdy przebieg gra na **prawdziwej ścieżce** (domyślnie po kolei: Kraków I, Prudnik, Gdańsk VI, Warszawa VI, Sieradz VIII),
a klub dostaje ścieżkę zgodną ze swoim województwem (`sciezkaDlaKlubu`, jak ekran Nowa gra). Dawny sztuczny „Losowy region”
(gdzie „III liga” to kluby klasy A spod Krakowa) jest dostępny już tylko jako `--sciezki losowy`. Wszystkie polecenia —
przez kolejkę ciężkich poleceń (`flock …/ciezkie.lock`).

Jedyna legalna blokada to zwolnienie trenera (Pulpit pokazuje ekran „Zostałeś zwolniony” z listą klubów). Tester robi wtedy
to samo co gracz: podpisuje pierwszy klub z listy i gra dalej (w raporcie: „zwolnienia: …”). Brak klubów do objęcia = błąd.

Na wyjściu: liczba dni sezonu, miejsce i punkty klubu gracza, ewentualne zwolnienia. Kod wyjścia 1 przy błędzie.

## Równowaga: gracz bez decyzji vs kluby AI

Przy każdym sezonie (bez zwolnienia) tester dopisuje: ranking siły kadry na starcie (średnia 11 najlepszych), różnicę
„miejsce − ranking” (dodatnie = gracz bez decyzji gorszy niż jego kadra), siłę na starcie → na koniec oraz średnie
morale / kondycję / formę 14 najlepszych zawodników klubu gracza i klubów AI tej ligi (próbka przy każdej kolejce).
Na końcu — średnia różnica ze wszystkich sezonów.

Szum odniesienia (same kluby AI, ta sama miara): `npx tsx scripts/sezon-bez-bota/liga-ai.ts --ziarna 2026,7 --poziom 2`
— tabela wybranej ligi bez klubu gracza i średnie |miejsce − ranking siły| klubów AI (I liga: ~3,3).

Mechanizmy wyrównane w `src/engine/rownowaga/` (sztab każdego klubu względem standardu szczebla, odnowa po zwykłym
mikrocyklu przed meczem, morale i forma klubów AI po meczu jak u gracza) — opis w nagłówkach plików.
