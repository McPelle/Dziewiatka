# Stabilność kariery (iPhone / Android / PWA)

Narzędzia do wykrywania i powtarzania problemu „gra nagle wraca do ekranu ładowania (9, Ładowanie gry…)” w trakcie kariery.

Takie wyrzucenie to **przeładowanie strony**: iOS ubił kartę (pamięć, długi pobyt w tle), service worker przeładował
stronę po aktualizacji albo błąd zerwał całe drzewo React. Gra się przed tym broni (moduł `src/ui/stabilnosc/`):

| Przyczyna | Obrona |
|---|---|
| iOS ubija kartę (pamięć, tło) | autozapis z limitem czekania (najpóźniej co 8 s przy ciągłym „Dalej”), zapis od razu przy zejściu w tło (`visibilitychange`/`pagehide`), **automatyczne wznowienie kariery na tej samej zakładce** po ponownym starcie (`wznowienie.ts`, klucz `dz_wznow`), ochrona przed pętlą awarii (2 próby w ciągu 15 s → menu) |
| konteksty WebGL niezwolnione | `strazWebgl.ts`: kontekst, którego płótno zniknęło z dokumentu na >20 s, jest zwalniany; limit jednoczesnych kontekstów (iOS 6, reszta 12) — zwalniane najstarsze niewidoczne |
| głosy neuronowe (worker WASM, setki MB) | worker zamykany po 2 min ciszy i od razu po zejściu w tło (`src/ui/glosy/silnik.ts`) |
| aktualizacja (service worker) | przeładowanie TYLKO po „Uruchom ponownie”; przed nim zapis kariery (`window.__dzPrzedPrzeladowaniem`); zmiana kontrolera z innej karty nie restartuje gry (`scripts/build-strona.mjs`) |
| błąd renderu ekranu | `GranicaBledu.tsx` na każdej zakładce, na nagłówku i na całej grze — komunikat w miejscu ekranu, natychmiastowy zapis, gra działa dalej |
| kompilacja shaderów w tle (`compileAsync` three.js) | `kompilacja.ts`: bez rozszerzenia KHR_parallel_shader_compile (Safari iOS, część Androidów, WebGL programowy) oryginał odpytywał materiały co 10 ms bez końca (główny wątek, pamięć sceny), a po odmontowaniu sceny rzucał „TypeError … isReady”. `kompilujWTle(renderer, scena, kamera, () => anulowano)` — przerywane przy odmontowaniu, utracie kontekstu, zwolnieniu renderera, po 8 s; bez rozszerzenia startuje od razu. Każdy nowy `WebGLRenderer` dostaje bezpieczne `compileAsync` (akcesor na prototypie, instalowany przez import w `three/sprzatanie.ts`) — także Mecz3D, zdjęcie drużyny, portrety. Diagnostyka `window.__dzKompilacja` |
| podgląd stadionu 3D w karcie klubu | `Stadion3DWidok`: scena tworzona dopiero, gdy podgląd zbliża się do ekranu (IntersectionObserver, 250 px zapasu); lekka grafika → piksele 1,5× zamiast 2× |
| zerwane połączenie IndexedDB (iOS po pobycie w tle) | `src/ui/zapis.ts`: zamknięte połączenie odrzucane, operacja ponawiana na świeżym; zapisy po kolei; kopia zapasowa co 10. zapis (`menedzer-zapis-1-kopia`), z której `wczytaj` korzysta przy uszkodzonym zapisie |

## Narzędzia

```bash
# 1. tester bez przeglądarki: kilka sezonów Ekstraklasy, III ligi i klasy B — rozmiar zapisu, czas autozapisu/wczytania,
#    wierność zapisu po wczytaniu, logika wznowienia i autozapisu
npx tsx scripts/stabilnosc/tester.ts [--sezony 2] [--ziarno 7]

# 2. zapis kariery z silnika do testu w przeglądarce
npx tsx scripts/stabilnosc/zapis.ts <ekstraklasa|iii|b> <dni> /tmp/zapis.json [ziarno]

# 3. długa sesja w przeglądarce (Playwright, emulacja iPhone'a 390×844 lub Pixela 7): zakładki, ekrany „Więcej” (3D),
#    dni gry; monitor: przeładowania strony, awarie karty, RSS karty i GPU, sterta JS, żywe konteksty WebGL (kto je
#    stworzył), szacunek pamięci GPU (tekstury), pamięć płócien 2D; na końcu przeładowanie i sprawdzenie, że kariera
#    wraca sama na tę samą zakładkę z tym samym dniem gry
node scripts/stabilnosc/sesja.cjs <katalog strony z build-strona.mjs> --zapis /tmp/zapis.json --iteracje 30 [--profil android] [--sw] [--pomiar-co 1] [--zrzuty] [--wyjscie katalog]

# 4. bezpieczna kompilacja shaderów (atrapa renderera, bez przeglądarki; --dlugi = także limit 8 s)
npx tsx scripts/stabilnosc/kompilacja.ts [--dlugi]

# 5. profil wczytania zapisu (które migracje `przygotuj` są najwolniejsze)
npx tsx scripts/stabilnosc/profil-wczytania.ts /tmp/zapis.json
```

Uwaga: awaria karty w teście na współdzielonej maszynie może pochodzić od systemowego OOM killera (sprawdź `dmesg`),
a nie od gry — wtedy liczy się trend RSS karty z pomiarów.
