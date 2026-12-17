# Zgodność zapisów — kontrola przed każdą łatką

Sprawdza, czy kariera zapisana w **wydanej** wersji gry (to, co gracze mają dziś w telefonach) wczytuje się w **bieżącym kodzie
roboczym** i da się nią grać dalej. Zapis powstaje prawdziwym silnikiem starej wersji (worktree z commita źródeł wydania),
a nie ręcznie preparowanym JSON-em, więc łapie każdą niezgodność pól, migracji i nowych modułów.

## Uruchomienie (ciężkie — tylko przez kolejkę)

```bash
cd gra-menedzer
flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/zgodnosc-zapisow/uruchom.ts --fetch --katalog <scratchpad>/zgodnosc'
```

Pełny przebieg (5 szczebli, 30 dni w nowym kodzie): ok. 10–20 min, do 2–3 GB RAM na proces (jeden naraz).
Kod wyjścia: **0** = wszystko zgodne, **1** = błędy (łatki nie wydawać), **2** = nie udało się przygotować starej wersji.

Opcje:

| opcja | domyślnie | znaczenie |
|---|---|---|
| `--ref` | `gh-pages` | stara wersja. `gh-pages` = ostatnie wydanie: z `origin/gh-pages` brany jest opis commita „Wydanie: …” i numer wersji z `index.html` (`window.__WERSJA`, np. `4df093`), a commit źródeł o tym samym opisie (np. `3255749`) trafia do worktree. Można podać dowolny commit/gałąź. |
| `--fetch` | — | najpierw `git fetch origin gh-pages` (żeby porównywać z naprawdę ostatnim wydaniem) |
| `--szczeble` | `E:45,1L:75,III:120,okr:160,B:koniec` | szczebel:dni gry w STAREJ wersji przed zapisem. Szczeble: `E`, `1L`, `2L`, `III`, `IV`, `okr`, `A`, `B`, `C`. `koniec` = do końca sezonu — nowy kod zaczyna wtedy od przejścia sezonu (`nowySezon`) na starym stanie. |
| `--dni` | `30` | ile dni gra nowy kod po wczytaniu |
| `--ziarno` | `2026` | ziarno (ścieżka, klub, bot) — przebieg jest powtarzalny |
| `--katalog` | `$TMPDIR/dz-zgodnosc-zapisow` | worktree, zapisy i `wynik.json` |
| `--zostaw` | — | nie usuwaj worktree i zapisów (debugowanie: zapisy `zapisy/<szczebel>-<dni>-<ziarno>.json` można wczytać w grze przez „Wczytaj z pliku”) |

## Jak działa

1. `uruchom.ts` ustala starą wersję i robi `git worktree add --no-checkout --detach`, a potem wyciąga z commita tylko
   `src/`, `assets/`, `scripts/testy-gry/` i pliki konfiguracji (~170 MB zamiast ~600 MB, bez zmian w konfiguracji repo).
   `node_modules` to dowiązanie do bieżących (ostrzeżenie, gdy `package.json` się różni).
2. `stary.ts` (cwd = stara gra, wszystkie moduły importowane z worktree) tworzy karierę jak ekran „Nowa gra”
   (`scripts/testy-gry/kariera.startKariery` starej wersji), gra N dni botem decyzji starej wersji i zapisuje
   `JSON.stringify(stan)` — dokładnie to, co autozapis gry kładzie do IndexedDB — oraz migawkę stanu.
3. `nowy.ts` (bieżący kod) wczytuje zapis przez `src/ui/zapis.ts` → `zapisZTekstu` → wszystkie migracje `przygotuj` i sprawdza:
   - żadna migracja nie zgłosiła „Migracja zapisu … nieudana” (każdy krok jest w try/catch, więc bez tej kontroli błąd znika po cichu);
   - inwarianty `scripts/testy-gry/inwarianty.ts` z momentu „wczytanie” — z migawką zrobioną **starym** silnikiem
     (kluby, ligi, kadry, kasa, data, NaN/undefined, terminarz, liczebność lig);
   - tożsamość kariery: klub, liga, trener, kadra, historia, liczba rozegranych meczów;
   - (zapis z końca sezonu) `nowySezon` na starym stanie + inwarianty „przejście”;
   - 30 dni gry botem bieżącej wersji: wyjątki `dalejDzien` i akcji bota, inwarianty dnia/tygodnia, „undefined/NaN”
     w nowych wiadomościach, czy kalendarz idzie naprzód i czy klub gra mecze;
   - zapis i ponowne wczytanie w nowym kodzie.
   W wyniku jest też lista pól stanu dołożonych przez migracje (`poleDodaneMigracja`) — podgląd dla autora łatki.
4. Na koniec worktree jest usuwany (`git worktree remove --force` + `prune`), zostaje tylko `wynik.json`.

## Kiedy uruchamiać

Przed każdą łatką (procedura „test i audyt łatki”), po `tsc`, strażniku i `testy-gry --szybko`. Czerwony wynik oznacza, że
gracze po aktualizacji stracą albo uszkodzą karierę — trzeba dopisać migrację w `src/ui/zapis.ts` (`krok(...)`) albo
uczynić nowe pole opcjonalnym.

Ograniczenie: sprawdzany jest silnik i migracje (headless). Ekrany UI na starym zapisie sprawdza `scripts/stabilnosc/sesja.cjs`
(wstrzykuje zapis do IndexedDB w przeglądarce) — można mu podać zapis z `--zostaw`.
