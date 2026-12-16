# Własny herb gracza — obróbka jak nasz proces herbów (łatka 2.0.0)

Gracz w kreatorze klubu (kariera menedżera „Własny klub” i kariera zawodnika „Zacznij w swoim klubie” — jeden
`ui/KreatorKlubu`) oraz w edycji klubu (`ui/EdytorKlubu`) może wgrać **dowolny obraz herbu**: z internetu, zdjęcie,
rozmyty, o niskim kontraście, z tłem albo już bez. Gra sama robi z niego herb jak oryginały przygotowane dla
prawdziwych klubów — **tym samym schematem co nasz proces** (`scripts/herby-*`, `scripts/oryginaly`, `scripts/wojewodztwa`).

| plik | rola |
|---|---|
| `silnik.ts` | cały algorytm — samowystarczalna funkcja `silnikHerbu()` (czysta arytmetyka na RGBA, bez importów) |
| `praca.ts` | przeglądarka: rozpoznanie i dekodowanie pliku, Web Worker (tekst funkcji silnika → `Blob`), zapis WebP/PNG |
| `ui/herbWlasny/PanelHerbuWlasnego.tsx` | JEDEN komponent UI: „Wgraj własny herb”, postęp, przed/po, poprawki, „Użyj” |
| `scripts/herb-wlasny/` | zestaw testowy (`zestaw.py`), `tester.ts`, test w Chromium (`przegladarka.mjs`), zrzuty (`zrzuty.mjs`) |

## Zasady

- **Prywatność:** obraz nigdy nie opuszcza urządzenia. `File` → `createImageBitmap`/`<img>` (SVG z `Blob` — `<img>` nie
  pobiera zasobów zewnętrznych) → płótno → tablice → worker → data URI. Żadnego `fetch`/XHR (test w Chromium blokuje sieć
  i sprawdza, że nie było prób).
- **Zapis:** wynik 256 px (dłuższy bok herbu) + 2% marginesu — jak `herby.wytnij` — jako WebP z alfą albo PNG (mniejszy),
  limit 180 KB (typowo 10–30 KB), w polu `klub.herbWlasny` (data URI). Pole czytają już wszystkie miejsca z herbem klubu:
  `ui/Herb` (menu, tabele, listy), `uriHerbu`, stroje i tekstury 3D (`three/*`, `wzorStroju.malujProjekt`), motyw klubu.
- **Wątek:** Web Worker bez osobnego pliku (Metro): `silnikHerbu.toString()` + pętla wiadomości w `Blob`. Dlatego w ciele
  silnika nie ma klas, async, `for…of`, spread ani destrukturyzacji (Babel wstawiłby helpery spoza funkcji) —
  `tester.ts` sprawdza to Babelem z presetem Expo i uruchamiając tekst funkcji przez `new Function`. Zapas bez Workera:
  ten sam silnik w wątku głównym.
- **Pliki:** PNG, JPG, WebP, SVG (+ GIF/BMP, gdy przeglądarka je dekoduje); rozpoznanie po zawartości, nie rozszerzeniu.
  Inny plik → „To nie jest obraz. Wybierz plik PNG, JPG, WebP albo SVG.”; > 30 MB, < 24 px, uszkodzony — komunikat po polsku.
  Duże zdjęcia zmniejszane już przy dekodowaniu (po połowie, potem ≤ 1024 px) — pamięć telefonu.
- **Unikalność:** strażnik `walidujKlub` (`engine/tworzenieKlubu.ts`) — ten sam wgrany herb co klub z tej ligi = błąd;
  dotychczasowe reguły (nazwa, skrót, herb z projektu + barwy) bez zmian.
- **Natywnie** (bez płótna) panel zostaje przy dotychczasowym wyborze zdjęcia (`ui/zdjecie.ts`), bez obróbki.

## Proces → przeglądarka (krok po kroku)

| # | nasz proces (plik: funkcja) | w przeglądarce (`silnik.ts` / `praca.ts`) |
|---|---|---|
| 1 | `herby-obce/wytnij.py: wczytaj_obraz` — SVG render cairosvg 512 px (Inkscape zapasowo), raster → RGBA; `Image.MAX_IMAGE_PIXELS` | `praca.wczytajPlik`: SVG przez `<img>` z `Blob` na płótno 1024 px; raster `createImageBitmap` (orientacja EXIF), zmniejszanie po połowie do ≤ 1024 px; limit 30 MB |
| 2 | `herby-brakujace/dopisz.py: obrob` — źródło > 1400 px (A4): kadr do treści (`min < 235`) z marginesem | `sesja`: to samo kryterium po dekodowaniu (próg 900 px, margines ≥ 4% — pas zalewania od ramki musi zostać tłem) |
| 3 | `herby-logotypy/logotypy.py: zrob` — mały obraz 2× większy (Lanczos) przed wycięciem, „żeby krawędź tła była miękka” | `sesja`: obraz roboczy 512–640 px: mniejszy powiększany, większy zmniejszany — `skaluj` (Lanczos 3 z premultiplikacją, jak `_premul_resize`) |
| 4 | `herby-audyt-tla/audyt.py: ocena` — rogi, ramka, przezroczyste, BRAK_ALFY, PROSTOKAT, SZACHOWNICA, KWADRAT, LINIA, OBWODKA | `ocena` — port 1:1 (z tą samą kolejnością obwódki co w `audyt.py`) |
| 5 | `wytnij.py: bez_tla` — przezroczyste ≥ 0,5% i < 3 kryjące rogi → obraz zostaje (`alfa`) | to samo; herb bez tła wychodzi nietknięty (tylko kadr i skala; wyostrzenie tylko przy zmierzonym rozmyciu) |
| 6 | `audyt.py: SZACHOWNICA` — „fałszywa przezroczystość” = odrzucenie | zamiast odrzucić: zalewanie od ramki po szarościach z zakresu szachownicy (`szachownicaTlo`) |
| 7 | `wytnij_tlo.py: biel(226)`, potem `biel(200)` — zalewanie bieli od krawędzi (`herby.wytnij`); akceptacja: udział 8–99,5% i < 3 rogi | `biel` — te same progi i warunki (+ tolerancja gracza ±18) + udział herbu w pasie ramki < 20%; nasiona zalewania w pasie 1,5% boku (cienka ramka zrzutu nie blokuje) |
| 8 | `wytnij.py`: jednolite tło = mediana rogów, ≥ 90% pikseli rogów w promieniu 40 → `wytnij_tlo.kolor(rgb, 50)` | `kolor` — te same liczby; maska liczona na obrazie po medianie 3×3 (`kolor(…, mediana=3)`) przy szumie JPEG |
| 9 | `wytnij_tlo.py: zalewanie(tol=48)` — tło podobne do sąsiada (gradient, szum); ręczny przepis | `zalewanie(48)` + model tła (płat Coonsa z czterech brzegów): piksel tła musi pasować do modelu — rozmyta krawędź herbu ma małe skoki, ale inny kolor niż tło w tym miejscu |
| 10 | `wytnij_tlo.py: grabcut` (OpenCV, ramka = tło) + `dopisz.py: nasycenie` — ręczne przepisy dla zdjęć | tło z fakturą (ziarno w pasie ramki > 12): zalewanie „miękkie” (przechodzi przez płaskie okolice i miękkie krawędzie plam — szerokość krawędzi σ ≥ 2,2× σ konturu herbu) → `grabcut`: GMM 5+5 składowych z pełną kowariancją + wygładzanie ICM z wagami n-linków jak w GrabCut (β = 1/2⟨ΔC²⟩, γ = 50) na ≤ 160 px, pas przy krawędzi w pełnej rozdzielczości wg modeli kolorów; wybór między wynikami jak przy ocenie wzrokowej: granica maski ma leżeć na krawędziach obrazu (`zgodnoscKrawedzi`) |
| 11 | `wytnij_tlo.py: wykoncz` — `_najwieksza` (składowe ≥ 1% maski), `wypelnij` (dziury otoczone herbem), piórko Gauss 0,8–1 px | `najwieksze(0,01)`, `wypelnijDziury` (4-spójność), `skupisko` (plamy tła daleko od herbu / z miękkim brzegiem odpadają); piórko 0,9 px w `matuj` |
| 12 | `herby-audyt-tla/popraw_krawedzie.py` — odcinki przy krawędzi obrazu (≥ 15% boku, pod nimi pusto) i kropki ≤ 0,08% przy brzegu | `poprawKrawedzie` — te same progi (pas 4 px przeliczony na rozdzielczość roboczą); `bezDrobinek` — drobinki szumu |
| 13 | `herby.py: wytnij` — „miękka krawędź”: jasne piksele przy tle → alfa `(255 − jas)·255/55` | `matuj`: w pasie przy krawędzi alfa z rzutu koloru na odcinek tło→herb (C = αF + (1−α)B, tło B: kolor z wycięcia albo pole z normalizowanego splotu, herb F: z wnętrza), zapas — wzór procesu; **dekontaminacja koloru** F = B + (C − B)/α → bez poświaty tła |
| 14 | (proces brał ostre źródła) | **dodatki na życzenie gracza:** pomiar rozmycia krawędzi σ (maks. gradient vs kontrast) → zwężenie rozmytej krawędzi alfy; odszumianie medianą przy szumie > 3,5 (Immerkær); kontrast: percentyle 1/99 jasności herbu → rozciągnięcie, gdy zakres < 205 (maks. ×2,4); wyostrzanie maską wyostrzającą na kolorach (rozmycie normalizowane po alfie — bez ciemnej obwódki), siła wg σ po zmniejszeniu (ostre źródło → 0) |
| 15 | `wytnij.py: kadr` (alfa > 8) → `herby.wytnij`: skala premultiplikowana do 256 px dłuższego boku, margines `round(256·0,02)` | to samo (`zF(skalujF(…))`, margines 5 px); poprawki gracza: obrót (po wycięciu, 90° dokładnie, drobny — dwuliniowo) i wielkość w kadrze 60–100% |
| 16 | `wytnij.py`: kontrola `audyt.ocena` — BRAK_ALFY / PROSTOKAT / SZACHOWNICA = odrzucony; „cienki” (< 12% kryjących) | ta sama kontrola, ale zamiast odrzucenia — ostrzeżenie po polsku z podpowiedzią (tolerancja, pędzel) |
| 17 | `herby.zapisz` — PNG z paletą 256 kolorów | `herbDoZapisu`: WebP z alfą albo PNG (mniejszy), ≤ 180 KB |

Pędzel „Usuń obszar” / „Przywróć obszar” nadpisuje maskę po sprzątaniu (przywrócenie = piksele źródła, alfa oryginału) —
jak ręczne `wielokat`/`ramka` przepisów procesu. Worker trzyma sesję: zmiana pędzla, obrotu i wielkości liczy tylko
krawędź i kadr; zmiana tolerancji — wycięcie od nowa.

## Testy

```bash
cd gra-menedzer
python3 -I scripts/herb-wlasny/zestaw.py /tmp/herb-zestaw            # zepsute NASZE herby (12 herbów, 108 przypadków)
npx tsx scripts/herb-wlasny/tester.ts --zestaw /tmp/herb-zestaw --wyniki /tmp/herb-wyniki [--przegladarka]
node scripts/herb-wlasny/zrzuty.mjs PLIK_OBRAZU KATALOG               # zrzuty: krok Herb, postęp, przed/po, pędzel, strój, tabela
```

Progi testera: IoU alfy > 0,95 (czyste tła), > 0,90 (zaszumione); herb bez tła nietknięty (≥ 99% pikseli z alfą jak w pliku, ±64);
poświata tła na krawędzi ≤ 0,05 ponad oryginał; ostrość i kontrast ≥ wersja bez wzmocnień w ≥ 90% zepsutych plików;
w Chromium (CPU ×4): Web Worker, mediana dla 2000 px ≤ 3 s, zero prób sieci, czytelny błąd dla pliku, który nie jest obrazem.
