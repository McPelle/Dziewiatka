# Paczka gry — szybki start na iPhonie

Gra jest wydawana jako **folder PWA** (`strona/`, publikowany na gałąź `gh-pages` → https://mcpelle.github.io/Dziewiatka/)
budowany przez `scripts/build-strona.mjs`, oraz opcjonalnie jako **jeden plik** `index.html` (`scripts/build-html.mjs`, tryb
awaryjny i lokalne testy `test_u.html`). Ten katalog zawiera narzędzia do odchudzania i pomiaru paczki.

## Jak to działa

1. **Podział kodu** (`src/ui/leniwe/`). Silnik 3D (three.js, cannon-es, modele GLB w base64, tekstury, otoczenie OSM ~6 MB)
   nie jest w paczce startowej. Ekrany importują sceny 3D z `src/ui/leniwe/trojwymiar.tsx` — opakowania `leniwy(() => import(...))`,
   które pobierają swój kawałek JS przy pierwszym użyciu, a do tego czasu pokazują zastępnik (tło menu 2D, ramkę „Wczytywanie…").
   Okna z 3D (Rozmowa, Konferencja, Muzeum, Kariera trenera) ładują się, gdy pierwszy raz mają się otworzyć.
   Portrety 3D: `src/ui/leniwe/twarz3d.ts` (do czasu wczytania — portret z puli dobrany do DNA).
   Lekkie ustawienia grafiki (`grafika3D`, `lekkaGrafika`) bez three.js: `src/ui/leniwe/grafika.ts`.
   Expo dzieli paczkę przy `import()` w trybie `experiments.chunking.mode = "granular"` (app.json).
   **Zasada:** pliku z `src/ui/three/*` (i ekranów 3D) nie importuj statycznie z kodu startowego — jeden import wciąga silnik 3D
   z powrotem. Sprawdzenie: `node scripts/paczka/graf.mjs` (rozmiar startowy, największe pliki, `--sciezka plik` pokazuje łańcuch importów).
2. **Obrazy poza JS.** `build-strona.mjs` wyjmuje z paczki startowej duże obrazy `data:image/...;base64` (pula portretów 4,5 MB,
   logo, relief mapy, tła) do `assets/osadzone/<hash>.webp`; herby i logotypy lig przekodowuje do prawdziwych plików `.webp`
   (`webp.py`, jakość 90, alfa bezstratnie; wyniki w pamięci po SHA-1: `~/.cache/dziewiatka/webp`, kolejne wydania sekundy).
3. **Offline (sw.js).** Instalacja Service Workera pobiera rdzeń (index.html, ikony, manifest) i wszystkie części JS (także 3D),
   więc gra działa bez sieci od pierwszego uruchomienia. Herby, logotypy i obrazy dociągane są w tle **paczkami ~2 MB**
   (`assets/paczki/*.bin`, kilkadziesiąt zapytań zamiast ~4000 — GitHub Pages odpowiada 429 przy masowym pobieraniu),
   po jednej, z przerwą 250 ms, przerwa przy 429/braku sieci (dokończy się przy kolejnym starcie). Service worker rozcina paczkę
   na wpisy pod zwykłymi adresami `assets/...`. Pliki z hashem w nazwie leżą w trwałej pamięci `dz-pliki` — aktualizacja
   pobiera tylko zmienione pliki.
4. **Jeden plik.** `build-html.mjs` wkleja skrypty startowe wprost, a części leniwe jako funkcje uruchamiane na żądanie
   (przechwycenie `<script src>` loadera Expo) — działa z `file://`, bez sieci; herby jako data URI (WebP po `herby_webp.py`).

## Pomiar

```
node scripts/paczka/graf.mjs                          # co jest w paczce startowej (źródła)
node scripts/paczka/pomiar.cjs <katalog_strony> --siec 3g --cpu 4 [--cieply]
node scripts/paczka/pomiar.cjs <katalog> jeden.html --siec 4g --cpu 4   # gra w jednym pliku
```
`pomiar.cjs` serwuje katalog z gzipem (jak GitHub Pages), dławi sieć (Fast 3G: 1,6 Mb/s, 562 ms; 4G: 12 Mb/s, 70 ms) i CPU (4×),
mierzy czas do menu, bajty pobrane do menu, czas reakcji na „Nowa kariera" i (z `--cieply`) drugi start z Service Workera.

## Dalsze kroki (wymagają zmian poza tym katalogiem)

- **GLB:** modele są w base64 w `src/ui/three/zasoby/*.ts` i dekodowane `atob` + `GLTFLoader.parse` (pilkarzModel.ts,
  zasobyBlender.ts, twarz3d.ts). Kompresja meshopt (`gltfpack -cc`) wymaga `loader.setMeshoptDecoder(MeshoptDecoder)`
  z `three/examples/jsm/libs/meshopt_decoder.module.js` w tych plikach (agent 3D) i przepuszczenia GLB przez gltfpack w generatorach.
  Tekstury już są WebP (EXT_texture_webp). KTX2 wymaga transkodera WASM (Basis) — dla iPhone'a mało opłacalne przy tych rozmiarach.
- `grafika3D`/`lekkaGrafika` w `src/ui/three/Stadion3DWidok.tsx` powinny importować z `src/ui/leniwe/grafika.ts` (jedno źródło reguł).
