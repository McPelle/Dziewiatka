# Generator „logo gry” (studio grafiki) — herb „Dziewiątki” w 3D

Herb gry z dużą „9” renderowany realistycznie w Blenderze (Cycles: złoto z fazą i mikrorysami, emalia z lakierem,
gilosz, chrom, piłka z 32 łat ze szwami, trawa z włosów), z jednego źródła geometrii 2D (wersja wektorowa przez Inkscape).
Cztery wersje do wyboru — **gracz wybrał wersję 4** (wpięta w grę; źródło: `zrodlo/logo_4.blend`, `zrodlo/ksztalty_4.json`,
wektor `zrodlo/wektor_4.svg`):

| nr | nazwa | opis |
|---|---|---|
| 1 | Złota tarcza | tarcza z falistą „koroną”, ciemnozielona emalia z pasami koszenia, polerowana złota rama, wypukła satynowo-złota 9 z piłką w oczku, 3 gwiazdki |
| 2 | Medal 9 gwiazd | okrągły medal: złoty rant, czarna emalia z giloszem, 9 złotych gwiazd w łuku, biała emaliowana 9 w złotym obrysie |
| 3 | Złoty monolit | masywna szczotkowana złota 9 stojąca na cokole z prawdziwą murawą, piłka u stopy, w tle nocny stadion (jupitery, rozmyta trybuna) |
| 4 | Biało-czerwona | tarcza-kapsuła z grubej, polerowanej stali chromowej (faza 11 px), emalia biało-czerwona rozdzielona wypukłymi drucikami metalu (cloisonné) wzdłuż ramy i skosu, pochylona „9” z granatowego lakieru (pełna warstwa lakieru, delikatna fala „skórki”) wpuszczona w chromowany brzeg — cień wewnętrzny, odbicia pasków światła w chromie |

Kształty tarcz są własne; żadna wersja nie odwzorowuje herbu klubu, ligi, związku ani marki. „9” to glif kroju
Inter Display Black (SIL Open Font License), spłaszczony do wielokątów (fontTools) i obrabiany shapely.

## Polecenia (z katalogu `gra-menedzer`)

```bash
L=scripts/studio-grafiki/generatory/logoGry; K=<katalog wersji, np. scratchpad/logo_nowe/wersje>
python3 $L/geometria.py $K                       # ksztalty_<n>.json (dla Blendera) + wektor_<n>.svg (Inkscape)
B=/opt/blender45/blender-4.5.17-linux-x64/blender   # Blender 4.5 (odszumianie OIDN); awaryjnie /usr/bin/blender (4.0)
for n in 1 2 3 4; do nice $B -b --factory-startup -P $L/render.py -- $K/ksztalty_$n.json $K/herb_$n.png \
  --probki 128 --px 1024 --blend $K/logo_$n.blend; done     # ok. 2–6 min / wersja na 4 rdzeniach
# wersja wycięta (bez łapacza cieni — sam herb na przezroczystym tle, czyste krawędzie); tak powstał herb w grze:
nice $B -b --factory-startup -P $L/render.py -- $K/ksztalty_4.json $K/herb_4.png --probki 160 --px 1024 --wyciety --blend $K/logo_4.blend
python3 $L/komponuj.py finalny 4 $K <podgląd>/finalny_4.png   # wycięty herb: jasne / ciemne / szachownica + iPhone 180 + 32 px
python3 $L/komponuj.py arkusz $K <podgląd>       # koncepcjaN.png, arkusz_4_wersje.png (0 = obecne logo), ekran_iphone.png
python3 $L/komponuj.py wepnij <N> $K             # JEDNO polecenie: wersja N → wszystkie ikony i logo w menu
```

`wepnij N` zapisuje:
* `assets/ikona/ikona9-1024.png`, `ikona9-180.png` (iOS nie dopuszcza przezroczystości: wycięty herb na jednolitym granacie
  motywu `#0b1626` = `background_color` manifestu, herb 80% kadru — zapas na zaokrąglenie rogów iOS),
  `ikona9-512.png` (maskowalna Androida, herb 62% — strefa bezpieczna koła), `assets/icon.png` (Expo);
* `assets/favicon.png` (48 px, sam herb na przezroczystym tle, wyostrzony — czytelny w 32/48 px);
* `assets/android-icon-foreground.png` (przezroczysty, herb 58% — margines na maskę), `android-icon-background.png`
  (jednolity `#0b1626`, jak `adaptiveIcon.backgroundColor` w `app.json`), `android-icon-monochrome.png`, `assets/splash-icon.png`
  (przezroczysty);
* `src/ui/zasoby/logo.ts`: `LOGO_TARCZA` (WebP z przezroczystością, 400 px), `LOGO_TARCZA_WH`, `LOGO_TARCZA_3D = true` —
  menu i ekran ładowania (`TarczaZywa`) pokazują wtedy herb 3D z żywym refleksem światła (`src/ui/menu/HerbZywy.tsx`),
  a nagłówki (`ds/naglowki.tsx`), `HerbGry` i kurtyna przejść biorą ten sam obraz;
* `assets/ikona/wersja.txt` — znacznik: `scripts/ikony/ikony.py` (wołany przy wydaniu) nie nadpisuje już tych ikon.

`scripts/build-strona.mjs` kopiuje `ikona9-180/512.png` do strony i manifestu (wersja w adresie wg skrótu pliku), więc
nowa ikona trafia do PWA przy najbliższym wydaniu.

## Jak poprawiać

* Kształt, układ, rozmiar „9”, gwiazdki: `geometria.py` (`wersja(n)`), współrzędne w kadrze 1024×1024, y w dół.
* Materiały, światło (HDRI studio + softbox nad kamerą — bez niego płaskie lico złota „gaśnie”), kamera: `render.py`.
* Tło ikon (gradient, poświata, jupitery, rozmyta trybuna) i rozmiary/strefy bezpieczne: `komponuj.py`.
* Szybki podgląd: `--probki 32 --px 384` (ok. 15 s / wersja).

## Ikona aplikacji z tłem i ramką (jedna dla iOS i Androida)

Tło i ramka to osobne sceny Blendera (`geometria.py` → `ikona_tlo_<5..9>.json`, kamera prostokątna, pełny kwadrat bez
przezroczystości, ramka zgodna z zaokrągleniem iOS ≈ 22,4%). Herb v4 nakłada `komponuj.py` (bez zmian, z cieniem kontaktowym);
jupitery i winieta są dokładane tam. Warianty (w arkuszu 1–5): murawa nocą (pasy koszenia, koło środkowe), siatka bramki,
tablica taktyczna 1-4-4-2, droga od klasy C do Ekstraklasy (10 stopni, złoty szczyt), biało-czerwona rama (cloisonné).

```bash
for n in 5 6 7 8 9; do nice $B -b --factory-startup -P $L/render.py -- $K/ikona_tlo_$n.json $T/tlo_$n.png --probki 96 --px 1024; done
python3 $L/komponuj.py ramki $K/herb_4.png $T <podgląd>/ikony_ramka.png   # arkusz + ikona_ramka_1..5.png
python3 $L/komponuj.py wepnij-ramke <1..5> $K/herb_4.png $T                # wybrany wariant → icon.png, ikona9-*, Android
```

## Ikona Androida z aluminiową ramką (łatka 1.19)

Android przycina ikonę maską (koło, „squircle”, zaokrąglony kwadrat), więc ma osobną ikonę: okrągła tablica gry (środek
`ikona9-1024.png`: herb „9” na boisku) w fazowanym pierścieniu ze szczotkowanego aluminium, na aluminiowej płycie — brzeg
zawsze metalowy, niezależnie od maski. Ramka i płyta renderowane w Blenderze (Cycles, anizotropowe aluminium, rysy toczenia
na pierścieniu), składanie w PIL:

```bash
L=scripts/studio-grafiki/generatory/logoGry; T=<katalog roboczy>
nice $B -b --factory-startup -P $L/ramkaAndroid.py -- $T --probki 64 --px 1024     # ramka.png + tlo.png (ok. 1–3 min)
python3 $L/ikonaAndroid.py $T <podgląd>/android_maski.png                          # assets/android-icon-* + ikona9-android-512.png
python3 $L/ikonaAndroid.py --proceduralnie <podgląd>.png                           # awaryjnie bez Blendera (numpy)
```

Zapisuje `assets/android-icon-foreground.png` (pierścień ≈ 60% kadru — strefa bezpieczna 66/108 dp), `android-icon-background.png`
(płyta), `android-icon-monochrome.png` (pierścień + „9”, ikony tematyczne Androida 13+) i `assets/ikona/ikona9-android-512.png`
(ikona „maskable” manifestu PWA, pierścień ≈ 80% kadru). `app.json` → `android.adaptiveIcon` wskazuje te pliki.
`wepnij-ramke` nie nadpisuje już ikon Androida.

## Ikona „Trzy światy” w stylu wejścia do gry EW1 (2.4.0; IKO1 — cztery propozycje, IKO2 — komplet po wyborze gracza)

Cztery propozycje w barwach, świetle i złocie ekranu startowego „Trzy światy” i menu „Noc meczowa”: A — zawodnik tyłem z menu, B — nasza tarcza, C — biała „9” w złocie na tle trzech światów, D — złota „9”, której oczko jest piłką. Arkusz: `docs/zrzuty/grafika-240/18-ikona-cztery-propozycje.jpg`. Gracz wybrał C (1.01.2027).

1. Bryły B, C, D (Cycles, ok. 2–3 min każda): `python3.13 ikonaEw1.py <B|C|D> <katalog>/<B|C|D>.png --probki 192 --px 1400` (moduł `bpy`) albo `blender -b --factory-startup -P ikonaEw1.py -- …`. Światło otoczenia to `studio.exr` z Blendera — tylko przy renderze, pliku nie ma w repo.
2. Zawodnik A z silnika gry: polecenia w nagłówku `ikonaEw1Sklad.py` (`scripts/obraz3d/pamiec.mjs --scen dziewiatka`, raz z numerem, raz bez, `--dna 90902`).
3. `python3 ikonaEw1Sklad.py <katalog> <wyniki>` — tła z `assets/wejscie`, osobno iOS (pełny kwadrat 1024 bez przezroczystości), przód i tło Androida (1024 = 108 dp) oraz jednobarwna sylwetka. Skrypt przerywa pracę, jeśli znak wychodzi poza bezpieczne koło Androida (promień 33 dp).
4. `node ikonaEw1Arkusz.mjs <wyniki> <arkusz.jpg> --ekrany <katalog>` — arkusz i cztery ekrany telefonu w prawdziwej wielkości.

5. `python3 ikonaEw1Komplet.py <wyniki> <katalog>/C.png` — komplet wybranej ikony, ten sam obraz w każdym pliku: `assets/ikona/swiaty-*.png` (1024, 512, 192, 180; maskowalne 192 i 512; Android przód, tło, jednobarwna; favicon; kafel startowy), `assets/ikona/android-res` (gotowe zasoby dla `scripts/apk`), `assets/wejscie/znak.webp` (sama „9” bez tła) i kafel w `src/ui/zasoby/logo.ts`. Podbija `assets/ikona/wersja.txt`; adresy ikon na stronie mają skrót zawartości, więc przeglądarka nie trzyma starych.
6. `npx tsx scripts/grafika4k/znakGry.ts` — sprawdza pliki, podpięcie (app.json, manifest, strona, powłoka Androida) i to, że żaden moduł gry nie wczytuje dawnej tarczy. Dawne pliki (`ikona9-*`, `android-icon-*`, `icon.png`, `favicon.png`, `splash-icon.png`, `src/ui/zasoby/logoDawne.ts`) zostają w repo, ale nic ich nie używa.
