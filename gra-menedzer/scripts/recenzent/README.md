# Recenzent AAA

Program, który ogląda **całą grę** jak krytyk gier AAA i układa listę konkretnych poprawek dla innych programów
(studio graficzne, studio obrazu meczu, studio rozmów, herby, twarze, stadiony, nagrody…).

```bash
cd gra-menedzer
node scripts/recenzent/recenzuj.mjs --buduj        # build strony + pełny przebieg (ok. 40–70 min)
node scripts/recenzent/recenzuj.mjs                # to samo na ostatnim buildzie (<tmp>/recenzja/build/strona)
node scripts/recenzent/recenzuj.mjs --szybko --rozmiary 390x844    # próbny przebieg
node scripts/recenzent/recenzuj.mjs --zrzuty <katalog przebiegu scripts/zrzuty> --bez-kariery   # tylko ocena gotowych zrzutów
```

`<tmp>` = katalog roboczy sesji (scratchpad) albo `$RECENZJA_TMP`, albo `os.tmpdir()/dziewiatka`.

## Co robi

1. **Build strony** (tak jak publikacja: `npx expo export --platform web` → `scripts/build-strona.mjs`, folder PWA
   z podziałem kodu) i serwer `python3 -m http.server` na wolnym porcie. Gra z podziałem kodu nie działa z `file://`
   — dlatego nie `test_u.html`.
2. **Przejście gry w Playwright** — `scripts/zrzuty/fotografuj.mjs --url …` (iPhone 390×844 i 430×932, DPR 2): menu,
   nowa kariera, każdy ekran kariery, „Więcej” i kafelki, profil zawodnika, rozmowa 3D, konferencja, mecz 3D ze
   wszystkich kamer (Ekstraklasa dzień, Ekstraklasa noc, klasa B w deszczu), widok 2D, stadion, mapa, trofea.
   Do tego `kariery.mjs` — **kariery w kilku województwach i ligach** (1. Liga, mazowiecka IV liga, małopolska
   okręgówka, pomorska klasa A, podkarpacka klasa B): wybór klubu, pulpit, skład, profil, tabela, terminarz, mapa.
3. **Metryki obrazu** (`metryki.mjs`, liczone w Chromium): ostrość (laplasjan), kontrast, jasność, nasycenie, udział
   pustych bloków, zieleń murawy i czerń w scenie 3D, dHash (odcisk obrazu), miniatury JPEG. **Płynność**: generator
   zrzutów mierzy klatki `requestAnimationFrame` przez 2 s przy każdej scenie 3D (SwiftShader — wartość względna,
   do porównań między przebiegami i scenami, nie FPS iPhone'a).
4. **Ocena 1–10 per ekran**:
   * **wzrokowa** — z `oceny_wzrokowe.json` (krytyk ogląda zrzuty i wpisuje ocenę, kryteria, uwagi i poprawki);
     jeżeli obraz ekranu zmienił się od chwili oceny (odległość dHash > 10 bitów, w 3D > 22), ocena jest oznaczana
     jako **nieaktualna** (liczona pół na pół z automatyczną) i ekran trafia do `do_oceny.json`;
   * **automatyczna** — 9 minus kary za usterki z `scripts/zrzuty/kontrole.mjs` (ucięte teksty, nachodzenie, puste
     obrazy, białe tła herbów, kontrast, pusta scena, błędy konsoli) i metryki (rozmyta scena, dużo pustego miejsca).
5. **Poprawki**: ekran → problem → priorytet (P1 krytyczny, P2 ważny, P3 drobny) → plik źródłowy → wykonawca
   (`mapa.mjs`). Te same problemy z wielu ekranów są łączone; ranking: priorytet, liczba ekranów, ocena wzrokowa
   przed automatyczną. Spadek FPS o > 25% względem poprzedniego przebiegu albo scena < 60% średniej 3D → poprawka
   dla „wydajności”.
6. **Porównanie z poprzednim przebiegiem**: `<tmp>/recenzja/ostatni` → zmiana oceny per ekran (▲/▼), średnia,
   FPS, obrazy różnic pikseli (generator zrzutów `--porownaj`), `historia.json` z podsumowaniem każdego przebiegu.

## Wynik

`<tmp>/recenzja/przebieg-RRRR-MM-DD-GG-MM/`:

* `raport.html` — podsumowanie, **top-20 poprawek**, wszystkie poprawki (filtr po wykonawcy), karty ekranów od
  najsłabszych: miniatury obu rozmiarów (klik = pełny zrzut), ocena, kryteria, uwagi krytyka, FPS, zmiana;
* `recenzja.json` — to samo dla programów (`ekrany[]`, `poprawki[]`, `top20[]`, `podsumowanie`);
* `do_oceny.json` — ekrany bez aktualnej oceny wzrokowej (ścieżki zrzutów i ich dHash);
* `zrzuty/` — przebieg generatora zrzutów (galeria `zrzuty/index.html`), `miniatury/`.

`<tmp>/recenzja/raport.html` i `<tmp>/recenzja/recenzja.json` zawsze wskazują ostatni przebieg.

## Ocena wzrokowa (`oceny_wzrokowe.json`)

```json
{ "ekrany": { "mecz3d_klasaB_deszcz/kamera_tv": {
  "ocena": 6, "data": "2026-12-03",
  "kryteria": { "czytelnosc": 7, "spojnosc": 7, "grafika": 5, "realizm": 5, "bledy": 7, "plynnosc": 6 },
  "uwagi": "Deszcz widoczny tylko jako szare tło…",
  "poprawki": [ { "problem": "…", "priorytet": 2, "pliki": ["src/ui/three/…"], "wykonawca": "studio obrazu meczu (3D)", "propozycja": "…" } ],
  "dhash": { "033_mecz3d_klasaB_deszcz_kamera_tv.png": "f0e1…" } } } }
```

Klucz ekranu = `sekcja/nazwa` z nazwy zrzutu bez numeru i bez przewinięcia (`_2`, `_3`). Kryteria: czytelność,
spójność stylu, jakość grafiki (rozmycie, kanciastość, tła herbów, puste miejsca), realizm (twarze, stroje, murawa,
tłum), błędy (nakładanie, obcięcia, brakujące obrazy, dziwne kolory/pory roku), płynność.
Po dopisaniu ocen: `node scripts/recenzent/recenzuj.mjs --zrzuty <przebieg>/zrzuty --bez-kariery --zapisz-hashe`
zapisze odciski obrazów, względem których ocena była wystawiona (`--nadpisz-hashe` — odświeży wszystkie).

## Opcje

| opcja | znaczenie |
|---|---|
| `--buduj` | najpierw build strony (expo export + build-strona) do `<tmp>/recenzja/build/` |
| `--strona katalog` / `--url adres` | gotowy build strony / działający serwer gry |
| `--zrzuty katalog` | nie fotografuje — ocenia gotowy przebieg generatora zrzutów |
| `--dolacz katalog[,…]` | dołącza zrzuty z innych przebiegów generatora (np. powtórzone `--tylko mecz3d`); zastępują te same sekcje i rozmiary |
| `--bez-kariery`, `--kariery 1liga,pomorskie_a` | bez dodatkowych karier / tylko wybrane |
| `--kariery-rozmiary 390x844,430x932` | rozmiary dla dodatkowych karier (domyślnie pierwszy z `--rozmiary`) |
| `--rozmiary`, `--tylko`, `--scenariusze`, `--wiecej`, `--dpr`, `--szybko` | przekazywane do `scripts/zrzuty/fotografuj.mjs` |
| `--baza katalog`, `--wyjscie katalog` | katalog recenzji / konkretnego przebiegu |
| `--oceny plik` | inny plik ocen wzrokowych |
| `--zapisz-hashe`, `--nadpisz-hashe` | zapis odcisków obrazów do ocen wzrokowych |

Pliki: `recenzuj.mjs` (przebieg), `kariery.mjs` (kariery w województwach), `metryki.mjs` (analiza obrazu),
`mapa.mjs` (ekran → plik → wykonawca, usterka → poprawka), `raport.mjs` (HTML), `oceny_wzrokowe.json`.
