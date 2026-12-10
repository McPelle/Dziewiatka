# Protokół testu wydania

Wymóg: grę wydajemy dopiero po pozytywnym teście, a po wydaniu testujemy jeszcze opublikowaną wersję.

```
bash scripts/test-wydania/pelny.sh                        # PRZED wydaniem: silnik + zbudowana strona ../strona
bash scripts/test-wydania/pelny.sh --strona <katalog>     # inny katalog builda (expo export + scripts/build-strona.mjs)
bash scripts/test-wydania/pelny.sh --po-wydaniu [URL]     # PO wydaniu: https://mcpelle.github.io/Dziewiatka/
```
Opcje: `--wyjscie <katalog>`, `--bez-grafiki`, `--tylko-e2e`, `--profile iphone,android`, `--scisle`; `TEST_WYDANIA_MNOZNIK=2` wydłuża limity kroków, gdy maszynę dławią inne zadania (raport podaje obciążenie).
Kod wyjścia 0 = ZIELONY (można wydawać), 1 = CZERWONY, 2 = brak builda albo zła opcja. Raport: `<wyjście>/raport.txt`
(domyślnie `$SCRATCHPAD/test_wydania/<data>/`), logi każdego kroku obok.

## Co sprawdza (przed wydaniem, cel < 15 min)
Faza 1 (równolegle, każdy krok z limitem czasu):
- `npx tsc --noEmit` — czysty; strażnik `scripts/straznik/sprawdz.ts` — 0 błędów;
- `scripts/testy-gry/uruchom.ts --szybko` (6 karier × 1 sezon, ziarno stałe w obrębie dnia);
- fuzzer audytu 2026 (`scripts/audyt-2026/fuzzer.ts`, 150 dni) — wyjątek silnika albo „undefined/NaN” w tekście = błąd, reszta to uwagi;
- `scripts/sztab/determinizm.ts --dni 30` — ta sama kariera dwa razy = ten sam stan, stałe DNA personelu.

Faza 2 (po kolei — na 4 rdzeniach równoległe przeglądarki z 3D dławią się i zabijają kartę):
- `e2e.mjs` (Playwright na zbudowanej stronie): menu → Nowa kariera → Ekstraklasa → klub → ~2 tygodnie „Dalej”
  z umówionym sparingiem i rozegranym meczem (Rozpocznij → Dograj do końca → Zakończ i zapisz), autozapis →
  przeładowanie strony → samoczynne wznowienie kariery (albo „Kontynuuj karierę”), Esc → menu → „Kontynuuj karierę”
  (data musi się zgadzać) → Klub, Terminarz, Kadra, Taktyka, Transfery,
  Tabela, Reprezentacje, Stadion 3D (nowe płótno WebGL). Profil iPhone 390×844 (pełny) + Android Pixel 7 412×915
  (kariera w klasie A pomorskiej, kilka dni, te same ekrany + Stadion 3D dwa razy: wejście → wyjście → wejście). Błąd: wyjątek strony, console.error, awaria karty,
  nieudane żądanie zasobu gry, HTTP ≥ 400, powrót do menu startowego w trakcie gry, krok, który nie doszedł do celu.
- `scripts/studio-grafiki/bramka.sh --katalog <strona>` w czasie, który został do 15 min; gdy nie zdąży — ostrzeżenie
  (z `--scisle` — błąd).

## Po wydaniu
Czeka (do 6 min), aż GitHub Pages poda wersję `__WERSJA` z lokalnego `../strona/index.html`, sprawdza, czy manifest,
`sw.js` i ikona odpowiadają 200, i puszcza `e2e.mjs` na opublikowanej grze.

## Numer wersji (dla gracza)
Jedno źródło: `src/data/wersja.json` (`numer` 1.0, 1.1…, `data`, `coNowego`, `historia`). Podbija go `$S/bin/wydaj_czysty.sh`
(`scripts/wersja/podbij.mjs`: +0.1, `WERSJA_GLOWNA=1` → X.0). Testy:
- `e2e.mjs` — krok „numer wersji w menu”: stopka menu startowego pokazuje „Wersja <numer>” równy `wersja.json` (przed i po wydaniu);
- `--po-wydaniu` — pozycja `numer`: znacznik `__WERSJA_NUMER` na opublikowanej stronie = `wersja.json` w repo.
Skrót `__WERSJA` (6 znaków) zostaje wewnętrzny: cache/PWA, pasek aktualizacji, porównanie „czy Pages się odświeżył”.

## Sam e2e
```
node scripts/test-wydania/e2e.mjs --katalog ../strona [--profile iphone] [--dni 14] [--wyjscie K]
node scripts/test-wydania/e2e.mjs --url https://mcpelle.github.io/Dziewiatka/
```
Zrzuty kroków: `<wyjście>/<profil>/NN-krok.png` (przy porażce `NN-BLAD-krok.png`), `raport.json`.
