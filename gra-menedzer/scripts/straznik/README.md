# Strażnik konfliktów i zdrowia kodu

Wiele agentów edytuje `src/` jednocześnie. Strażnik łapie to, co wywraca grę przy starcie
(cykle importów → TDZ / `undefined`), ślady równoległych edycji i bałagan, którego `tsc` nie widzi.

```bash
cd gra-menedzer
npx tsx scripts/straznik/sprawdz.ts            # pełny raport + test startu (ok. 20–60 s)
npx tsx scripts/straznik/sprawdz.ts --cicho    # tylko BŁĘDY i UWAGI
npx tsx scripts/straznik/sprawdz.ts --pelny    # + każdy moduł engine/data ładowany osobno jako pierwszy (kilka minut)
npx tsx scripts/straznik/sprawdz.ts --bez-startu --json /tmp/raport.json   # szybko, bez esbuild; raport JSON
npx tsx scripts/straznik/sprawdz.ts --minuty 60   # okno „świeżych” edycji w raporcie ryzyka (domyślnie 30 min)

bash scripts/straznik/bramka.sh                # BRAMKA PRZED WYDANIEM (tsc + strażnik + build strony PWA + start gry w przeglądarce)
bash scripts/straznik/bramka.sh --pelny        # j.w. ze strażnikiem w trybie pełnym
bash scripts/straznik/bramka.sh --bez-budowania   # szybka kontrola (bramka NIEPEŁNA — nie wydawać na tej podstawie)
```

Kod wyjścia `sprawdz.ts`: **0** — brak błędów (uwagi dozwolone), **1** — są błędy, **2** — błąd samego strażnika.
Kod wyjścia `bramka.sh`: **0** — wszystkie kroki przeszły, **1** — któryś nie przeszedł (logi w `/tmp/bramka-*`).

## Co sprawdza

| Kategoria | Poziom | Co |
|---|---|---|
| `cykl-start` | BŁĄD | Statyczna symulacja kolejności ładowania ES-modułów od `index.ts`: moduł używa przy ładowaniu stałej (`const/let/class`) z modułu, który jeszcze się nie zainicjował → pewny ReferenceError/`undefined` przy starcie. |
| `start` | BŁĄD | Test uruchomieniowy: esbuild pakuje importy w kolejności z `App.tsx`, pakiety zewnętrzne (react-native, three, expo…) zastępuje atrapą, wykonuje w node. Łapie ReferenceError (TDZ), TypeError z `undefined` (typowy objaw cyklu) i każdy inny wyjątek rzucony przy ładowaniu. `--pelny`: każdy moduł `src/engine` i `src/data` jako pierwszy. |
| `cykl` | BŁĄD / UWAGA | Silnie spójne składowe grafu importów *uruchomieniowych* (importy samych typów są pomijane — Babel/esbuild je wycina). BŁĄD, gdy w cyklu jest użycie przy ładowaniu modułu (ryzyko TDZ przy innej kolejności wejścia) albo gdy w cyklu jest `data/*`. UWAGA, gdy wszystkie użycia są leniwe (w funkcjach) — dziś działa, ale kruche. |
| `warstwy` | UWAGA | `src/data/*` importuje w czasie wykonania `src/engine/*` lub `src/ui/*`. |
| `brak` | BŁĄD | Import nieistniejącego modułu/zasobu (`require("../../assets/x.png")` też), niezainstalowanego pakietu, nazwy, której moduł nie eksportuje (np. po zmianie nazwy przez innego agenta), moduły node w kodzie gry. |
| `duplikat` | BŁĄD / INFO | Ta sama nazwa zadeklarowana 2× w pliku, ten sam eksport 2×, kolizje `export *`, znaczniki konfliktu gita (`<<<<<<<`); INFO: ten sam moduł importowany kilkoma instrukcjami, ta sama nazwa eksportowana z wielu modułów. |
| `równoległe` | UWAGA / INFO | Raport ryzyka niezatwierdzonych plików: `git status` + `git diff -U0` (liczba rozproszonych fragmentów) + mtime (ktoś edytuje TERAZ) + wspólne węzły (`types.ts`, `dzien.ts`, `swiat.ts`, `zapis.ts`, `sezon.ts`, `App.tsx`…) + fan-in + churn z 3 dni + **pliki generowane przez skrypty w `scripts/`** (ręczna zmiana zostanie nadpisana; plik zapisywany przez kilka generatorów — ostatni wygrywa). |
| `martwy` | INFO | Eksporty nigdzie nieużywane, eksporty używane tylko we własnym pliku, eksporty używane tylko przez `scripts/`, pliki nieosiągalne ze startu gry, zasoby `assets/` bez odwołania. |
| `rozmiar` | UWAGA / INFO | Pliki źródłowe > 400 KB / 5000 linii (UWAGA > 3 MB), zasoby > 512 KB, herby > 200 KB, łączny rozmiar `assets/`. |
| `bez-zrodel` | BŁĄD | Źródło danych widoczne dla gracza (polecenie użytkownika: „bez źródeł w grze”): URL-e, nazwy serwisów (Wikipedia, 90minut, OSM…), „źródło”, „wg infoboxu”, „potwierdzone”, kody techniczne, przypisy art./§/uchwał, UI renderujące pola `zrodlo`/`zrodla`/`url` albo `Linking.openURL`. Skaner AST z `scripts/bez-zrodel/tester.ts` (z samotestem). Tekst z `src/data` → `bezZrodel()`; wyjątek: ekran licencji `AutorzyZdjec.tsx`. README: `scripts/bez-zrodel/README.md`. |

## Jak naprawiać cykl (wzorzec)

1. Znajdź krawędź, która zamyka obieg (strażnik wypisuje `obieg: A → B → … → A`).
2. Wydziel to, czego potrzebuje „niższa” warstwa, do osobnego modułu **bez importów silnika**
   (np. `src/data/sciezkaDomyslna.ts`, `src/data/geografiaPogody.ts`).
3. W starym miejscu zostaw re-eksport (`export { x } from "…"`), żeby nie ruszać innych importów.
4. Albo importuj bezpośrednio z modułu-źródła zamiast z „huba” (np. `kalendarz.dzienMeczuTygodnia` zamiast `dzien.dzienMeczu`).
5. Haki rejestrowane z zewnątrz (tablica funkcji) zamiast importu w górę — ale pamiętaj, że moduł rejestrujący musi być gdzieś importowany (strażnik pokaże go jako „nieosiągalny”).

## Pliki

- `sprawdz.ts` — komenda główna i raport.
- `graf.ts` — parser (kompilator TypeScript, bez typowania), rozwiązywanie ścieżek, graf, Tarjan, symulacja startu. Pamięć podręczna: `node_modules/.cache/straznik/graf.json` (przeparsowuje tylko zmienione pliki).
- `testStartu.ts` — test uruchomieniowy esbuild + node (atrapa pakietów jako Proxy, zasoby jako puste moduły).
- `bramka.sh` — bramka przed wydaniem. Build i start opiera się na buildzie strony (`scratchpad/bin/bramka_strona.sh`: expo export + `build-strona.mjs` z podziałem kodu + serwer lokalny + `start_ok.js`); ścieżkę można nadpisać zmienną `BRAMKA_STRONA`.

Diagnostyka na starym stanie repo: `STRAZNIK_KORZEN=/ścieżka/do/kopii/gra-menedzer npx tsx scripts/straznik/sprawdz.ts --bez-startu`
(na kopii sprzed commita 951e8a4 strażnik zgłasza `cykl-start` swiat ↔ data/sciezki, a test startu — `TypeError` w `src/data/sciezki.ts`).

## Ograniczenia

- Esbuild zamienia stałe najwyższego poziomu na `var`, więc w teście startu TDZ zwykle objawia się jako `TypeError … undefined`, nie `ReferenceError` — strażnik opisuje oba jako prawdopodobny cykl.
- Atrapa pakietów nie wykonuje prawdziwego react-native/three — błędy *wewnątrz* tych bibliotek łapie dopiero `bramka.sh` (build Expo + przeglądarka).
- Martwy kod jest heurystyczny (dynamiczne `import()`/Worker, odwołania przez napisy) — to raport do przeglądu, nie lista do automatycznego usunięcia.
- Git nie rozróżnia agentów (wspólna sesja), więc „wiele źródeł” to heurystyka: świeży mtime + rozproszone fragmenty + wspólne węzły + generatory.
