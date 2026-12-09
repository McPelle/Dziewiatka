# Audyt 2026 — narzędzia

Narzędzia audytu gry (błędy tekstów, spójność, realia 2026/27, ekrany telefonu). Nic tu nie zmienia stanu repo poza `polskie_znaki.py --zapisz`.

## fuzzer.ts — kariera botem + kontrola tekstów i realiów
```
npx tsx scripts/audyt-2026/fuzzer.ts --lista                       # ścieżki (id, liczba szczebli, nazwa)
npx tsx scripts/audyt-2026/fuzzer.ts <ziarno> <sciezkaId> <poziom> [istniejacy|wlasny] [sezony=2] [dni]
```
Gra karierę botem z `scripts/testy-gry` i zbiera z wiadomości, raportów dni, prasy, social, konferencji i historii:
dziury (`undefined`/`NaN`), podwójne spacje, spację przed interpunkcją, puste nawiasy, zdublowaną interpunkcję
i błędną odmianę liczebników („3 meczów”, „5 mecze”). Po każdym sezonie — statystyki realiów na każdym szczeblu
(pensje, wiek, kasa, pojemność, kadry, obcokrajowcy, <16 / >40 lat) i spójność (mecze vs kolejki, gole zawodników vs drużyny;
mecze pucharowe dają tu fałszywe alarmy). Wynik: linia `@@WYNIK{json}` na stdout.

## ui.ts — przegląd ekranów (Playwright, 390×844)
```
npx tsx scripts/audyt-2026/ui.ts <katalog_strony> <wyjście> "krakow-i:1,opolskie-b5:6" --dni 60
```
Wstrzykuje zapis z silnika do IndexedDB, przechodzi zakładki i kafelki „Więcej”, robi zrzuty (góra/dół) i sprawdza DOM:
tekst poza ekranem, ucięty, `undefined/NaN`, błędy konsoli → `<wyjście>/raport.json`. Playwright globalny
(`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`), 3D wyłączone (`dz_3d=0`).

## polskie_znaki.py — polskie znaki w prawdziwych kadrach
```
python3 scripts/audyt-2026/polskie_znaki.py --90minut <katalog_cache>[,<katalog>] [--bez-wiki] [--zapisz]
```
Przywraca znaki w `assets/rostery-pelne.json` (Transfermarkt bywa bez „ł/ą/ę…”): zmiana tylko przy dokładnym dopasowaniu
imię+nazwisko po złożeniu znaków do pisowni z 90minut.pl (cache lokalny, ISO-8859-2/UTF-8) lub Wikipedii (uczciwy UA,
cache `AUDYT_CACHE`, odstęp, obsługa 429). Uruchamiać PO każdej przebudowie `rostery-pelne.json` (`scripts/dane/kadry-tm-zbuduj.py`).
Prawdziwe kariery (`generatorKarier/realne.ts`) mają też zapasowe dopasowanie bez znaków.

## fuzzer.ts — zrzut wszystkich tekstów
`AUDYT_ZRZUT=plik.txt npx tsx scripts/audyt-2026/fuzzer.ts …` zapisuje wszystkie unikalne teksty kariery (do czytania pod kątem realiów
i odmiany — np. `grep -P ' z S[tw]'` łapie brak „ze”).

## cudzyslow.ts — polskie cudzysłowy w literałach
```
npx tsx scripts/audyt-2026/cudzyslow.ts [--zapisz] plik.ts …
```
„tekst" → „tekst” wyłącznie w literałach znalezionych parserem TypeScript (kod i komentarze bez zmian).

## Pomocniki odmiany (silnik)
- `odm(n, "mecz", "mecze", "meczów")` (`engine/losuj.ts`) — liczba + forma.
- `zKlubem` / `zKlubu` / `zZe` / `bierOsoby` (`engine/odmiana.ts`) — „ze Stalą”, „ze Stali”, „ze Szymonem”, „o Michała Kozajdę”.
- `wMiejscowosci` / `zMiejscowosci` / `doMiejscowosci` (`engine/audyt2026/miejsce.ts`) — „w Krasiejowie”, „z Opola”; niepewna odmiana → „w miejscowości X”.

## Runda 7 (9.12) — testy i diagnostyka
- `npx tsx scripts/audyt-2026/r7.ts` — testy regresji poprawek 274–288 (propozycje z zagranicy wg limitu szczebla, przyjazdy realnych zawodników, gospodarze turniejów, walkower, konferencja, Extranet).
- `npx tsx scripts/audyt-2026/rozwoj_gracz_ai.ts [1,2,4,9] [2026,7]` — przyrost siły i umiejętności tych samych zawodników w sezonie samym „Dalej”: klub gracza vs kluby AI ligi.
- `npx tsx scripts/audyt-2026/puchar_gracz_ai.ts [sezony] [poziom]` — STS Puchar Polski: jak daleko dochodzi klub gracza bez decyzji vs kluby AI tej ligi.
- Stare zapisy: zapis starą wersją z gita (`git archive <commit> gra-menedzer/src gra-menedzer/scripts/testy-gry …` + `zrob_zapis.ts`), wczytanie nową (`zapisZTekstu`) i gra dalej botem z inwariantami testy-gry — opis w raporcie rundy 7 (CHECKLISTA).

## Runda 8 (9.12) — testy i ścieżki rzadkie
- `npx tsx scripts/audyt-2026/r8.ts [--bez-karier]` — testy regresji poprawek 293–304: nagłówki konferencji wg treści cytatu (wsparcie, krytyka zawodnika, ostrożność), szablony pytań pomeczowych zgodne z meczem i ligą, race w doliczonym czasie a przerwa, termin celu „2027/28”, karuzela trenerska (biernik, liczba klubu), rodzaj nazw klubów, „Sprawy lokalne” z wypowiedzią z engine/pogoda (od III ligi).
  Bez `--bez-karier` także dwie ścieżki rzadkie botem (~6 min): spadek z Ekstraklasy → cel „natychmiastowy powrót” → awans → nowy cel w E (raport sezonu zgodny z rozliczeniem celu); zwolnienie w III lidze → nowy klub w innym województwie (cel nowego klubu, wiadomości powitalne, sezon do końca) + kontrola wolnych zawodników podpisanych przez AI (rownowaga/szczeble: na miarę ligi).
