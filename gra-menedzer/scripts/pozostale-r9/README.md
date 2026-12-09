# pozostale-r9 — tester punktów audytu 9.12 (4, 9–11, 16, 20, 23, 28, 40)

Jeden tester do modułów z tej rundy:

| Punkt | Moduł | Co sprawdza tester |
|---|---|---|
| 4 | `src/engine/puchar.ts` → `nazwaRundyPucharu` | Nazwy rund pucharu ZPN liczone od końca z liczby drużyn (2 → finał, 4 → półfinał, 8 → ćwierćfinał, 16 → 1/8). Rundy wstępne zachowują swoje nazwy, finał regionalny dostaje dopisek. Wolny los zapisany w historii rundy. |
| 16 | `src/engine/urodziny/` | Data urodzenia z ziarna id (bez pola w zapisie). Wiek rośnie w dniu urodzin, a 29 lutego w roku nieprzestępnym liczy się 28 lutego (art. 112 KC). Po sezonie nikt nie jest starszy o więcej niż rok. |
| 20 | `src/engine/fairPlay/` | Druga żółta liczy się jako ŻCK, bezpośrednia czerwona jako CK. Klasyfikacja ligi jest pełna, ogłoszenie pada raz, po ostatniej kolejce. Kryterium w tabeli działa tylko w Ekstraklasie. |
| 23 | `src/engine/uczciwoscRozgrywek/` | Szablony są zarejestrowane w reżyserze. Wymuszone łańcuchy (`rozpocznijLancuch`) dostają losowe odpowiedzi i zostawiają wpisy w raporcie integralności. Teksty bez prawdziwych bukmacherów, numerów artykułów i adresów. |
| 28 | `src/engine/pilkaKobieca/` | Sezon sekcji kobiecej trafia do historii, a wiadomości o piłce kobiecej i dziewczętach się nie powtarzają. |
| 40 | `src/engine/hotseat/` | Trzech menedżerów (III liga + inna liga). Pętla tur, przekazania i gospodarz kalendarza. Do tego zapis i wczytanie w trakcie, osobne skrzynki z raportem asystenta, taktyka gościa zachowana między turami, odejście gościa (klub dostaje trenera AI) i powrót do gry jednoosobowej. |

Punkty 9, 10 (teksty, odmiana) i 11 (`scripts/sezon-bez-bota --sciezki`) sprawdza `sezon-bez-bota` oraz strażnik tekstów.

## Uruchomienie (ciężkie — przez kolejkę)

```
flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/pozostale-r9/tester.ts'                # 3 sezony (E, III liga, klasa B) + hot-seat 400 dni
flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/pozostale-r9/tester.ts --szybko'       # testy jednostkowe + hot-seat 120 dni
```

Opcje:
- `--ziarno N` (domyślnie 2026);
- `--sezony N`: liczba sezonów na scenariusz.

Kod wyjścia: 0 = wszystko OK, 1 = błędy (lista ✗).

## Hot-seat — jak to działa (dla autorów innych modułów)

- Świat (kluby, zawodnicy, ligi, kalendarz, puchary, UEFA, reprezentacje) jest wspólny. Profil menedżera to jawna lista pól `PROFIL_KLUCZE` (`src/engine/hotseat/stan.ts`). Pole spoza listy jest wspólne.
  - **Dodajesz pole StanGry dotyczące klubu gracza** (skrzynka, finanse klubu gracza, sprawy trenera)? Dopisz je do `PROFIL_KLUCZE`. Literówkę złapie tsc.
- Klub czekającego menedżera gra jego formacją, nastawieniem i jedenastką. Robi to hak w `sezon.ts` (rozgrywanie kolejki) przez `taktykaCzlowieka`.
- Dla modułów AI (rynek, karuzela trenerska): `jestKlubemCzekajacegoCzlowieka(s, klubId)` i `klubyLudzi(s)` mówią, które kluby prowadzą ludzie.
- Dzień rusza, gdy wszyscy zakończą turę (`zakonczTure`). Rozgrywa go gospodarz kalendarza, czyli menedżer z najdłuższym sezonem ligowym. Po dniu `poDniuHotseat` (w `dodatkiDnia`) otwiera nową turę.
