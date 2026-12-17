# Kompletność strojów i nadruków (paczka 2 „Stroje”)

| Polecenie (przez kolejkę `flock`) | Co sprawdza |
|---|---|
| `npx tsx scripts/stroje-komplet/tester.ts [--przed <katalog z kopią stroje.ts/strojeBramkarzy.ts>] [--sezony N] [--lista]` | K01 każdy klub ma 3 stroje z pola + 3 bramkarskie; K02 komplety różne, bramkarz ≠ pole; K03 BR 1 nie zlewa się z domowym/wyjazdowym; K04 wpis w rejestrze weryfikacji (`src/data/strojeWeryfikacja.ts`) dla Ekstraklasy, 1. i 2. Ligi; K05 rejestr mówi „realny” → w grze realny; K06 realny w grze, a rejestr „brak/nieznany”; K07 komplety po N sezonach (`nowySezon`). Tabela szczebli i liczby przed → po. |
| `npx tsx scripts/stroje-komplet/nadruki.ts [--sciezek N] [--kadry-tylko] [--bez-kadr]` | Nadruki: N01 szczeble centralne mają nazwiska i stałe numery; N02 numery 1–99 bez dubli; N03 nazwisko do nadruku; N04 sponsor na piersi (szczeble 1–3); N05 nr 1 u bramkarza; kadry rywali (211 federacji × kategorie): N06 numery bez dubli (`numeryKadry`), N07 nazwisko, N08 nr 1 — bramkarz. |

Rejestr `WERYFIKACJA_STROJOW_2627` mówi dla każdego klubu trzech szczebli centralnych, które z 3+3 kompletów są potwierdzone
(„2026/27”, „2025/26”, „real”), których brak w źródłach („brak” — gra generuje) i których nie dało się sprawdzić („nieznany”).
Źródła są tylko w pliku danych — w UI ich nie pokazujemy.
