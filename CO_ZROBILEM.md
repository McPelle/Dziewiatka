# Dziewiątka — przekazanie z 25 grudnia 2026

Baza obu folderów: [2.1.18, commit 188738b4](https://github.com/McPelle/Dziewiatka/commit/188738b480fa56bb0e1e9cd5e8c0fdfc06c4e209). Na czystą kopię bazy skopiuj zawartość jednego folderu, zachowując ścieżki od `gra-menedzer/`. Test 7 zawiera wcześniejsze poprawki. Nie scalaj całej gałęzi z grą.

## Test 7 — zmiany od RC1

Ścieżki względem `test-7/gra-menedzer/`.

| Plik | Zmiana |
|---|---|
| `src/engine/szatnia/prosby.ts` | Rozróżnienie automatycznego wyboru wykonawcy na mecz i ustalenia na 60 dni. Blokada ponownej prośby podczas ważnego ustalenia. |
| `src/engine/generatorRozmow/szatnia.ts` | Osobne wypowiedzi przy przedłużaniu roli wykonawcy stałych fragmentów oraz przy zgodzie i odmowie trenera. |
| `scripts/latka110/tester.ts` | Test kar UEFA rozpoznaje nowe wpisy po identyfikatorach i sprawdza ich liczbę po skróceniu historii. Zasady kar w grze pozostały bez zmian. |

Potwierdzone na RC3: 003 (192 światy), 005 (rozmowy i powtarzalność), 008 (58/58 kontroli), 018 (8 karier rezerw, 16 sezonów).

## Wcześniejsze zmiany

- `test-6/` (17 plików, bez zmian w tej aktualizacji) — ruch, kamera, stadiony, murawa, wznawianie meczu, odtwarzacz i odprawy.
- `test-7/` (30 plików względem bazy) — także widownia i kamera (`rozlozWidownie.ts`, `operatorTV.ts`), herby (`herb3d.ts`), nazwy klubów (`generatorNowychKlubow/index.ts`) oraz rezerwy (`rezerwyKlubu/index.ts`, `silaRezerw.ts`).

## Niedokończone

Brak pełnego wyniku 85/85 dla RC3. Etap 002 przekroczył limit 25 minut. Pełna kontrola karier, ponowna próba nazw klubów (048) i wydajność na telefonie pozostają niepotwierdzone. Osobny wariant 2.1.21 oraz prototypy grafiki, fizyki, dźwięku i zapisu pozostają poza tym przekazaniem.
