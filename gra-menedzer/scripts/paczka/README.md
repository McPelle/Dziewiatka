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

## Aktualizacja jednym kliknięciem (punkt 44)

Zgłoszenie: „spałem, wyszło kilkanaście łatek, a po włączeniu gra aktualizuje się poprawka po poprawce i muszę ciągle klikać
»Uruchom ponownie«”. Kod: `aktualizacja.js` (strona), `serviceWorker.mjs` (sw.js), `pasekAktualizacji.js` (pasek),
`indexHtml.mjs` (szablon index.html), `wydanie.mjs` (składanie index.html + sw.js + `wersja-gry.json` — też dla testów).

**Skąd wielokrotne klikanie (do 2.1.1):**
1. Nawigacja zwracała zapamiętany STARY index.html, gdy skrypty nowej wersji nie były w pamięci (lub sieć nie zdążyła w 3,5 s)
   → gra startowała w starej wersji, nowa instalowała się w tle, potem pasek. O wersji decydował wyścig, nie gracz.
2. Instalacja trwa (dziesiątki MB na 3G); gdy w tym czasie wyjdzie kolejna łatka, przeglądarka kończy instalację POŚREDNIEJ,
   gracz dostaje pasek, klika, a przy następnym sprawdzeniu (`visibilitychange` → `reg.update()`) — kolejna instalacja i pasek.
3. `reg.waiting` z poprzedniej sesji („Później”, zamknięcie gry) — przy starcie pasek dla starej oczekującej wersji, a za chwilę
   drugi dla nowszej.
4. `controllerchange` z innej karty/Safari obok PWA → pasek „Uruchom ponownie” w tej karcie, niezależnie od własnego.
5. GitHub Pages wysyła `Cache-Control: max-age=600` także dla index.html: `cache.addAll(RDZEN)` mógł zapisać w nowej wersji
   STARY index.html z pamięci HTTP przeglądarki (wersja strony ≠ wersja service workera), a nawigacja w ciągu 10 min też
   dostawała stary index — gra uruchamiała się w starej wersji mimo „aktualizacji”.
6. iOS PWA wznawiana z tła: `visibilitychange` → `reg.update()` → kolejna instalacja i pasek — po każdej łatce osobno.
7. Postęp nie był widoczny (instalacja service workera nie raportowała bajtów), więc nie było wiadomo, kiedy „już”.

**Teraz:**
- Start (zimny albo powrót do aplikacji w MENU): strona pobiera `wersja-gry.json?t=…` (`cache: "no-store"`, limit 3,5 s).
  Nowsza wersja → ekran „Aktualizacja do wersji X — Pobieranie a / b MB — n%” zamiast gry; `reg.update()` instaluje od razu
  NAJNOWSZĄ (pośrednie pomijane — serwer ma tylko bieżące wydanie), sw.js raportuje bajty (`postMessage` „dz-postep”), po
  100% sama aktywacja i przeładowanie — 0 kliknięć. Wyszła nowsza w trakcie → `PRZERWIJ` dla instalującego się workera
  (pobrane pliki zostają w `dz-pliki`) i instalacja najnowszej. Po 20 s — „Zagraj w obecnej wersji”; wolne łącze — „Wolne połączenie…”.
- Offline / brak odpowiedzi / błąd: start obecnej wersji bez czekania dłużej niż limit; oczekująca, w całości pobrana wersja
  (`reg.waiting`) włącza się od razu przy starcie także bez sieci. Zerwane pobieranie na ekranie aktualizacji → start obecnej
  wersji, a przy następnym starcie wznowienie (pobierane tylko brakujące pliki). Bezpiecznik pętli: najwyżej 2 przejścia na tę
  samą wersję w sesji (`sessionStorage.dzAktProby`); serwer bez nowego sw.js (opóźnienie CDN) → po 3 próbach start obecnej.
- W trakcie gry (sprawdzanie przy starcie, powrocie do aplikacji, `online`, co 15 min): pasek pokazuje postęp pobierania (bez
  przycisków, nie przyjmuje dotyku, te same zasady: tylko zwykły ekran, u góry), „Uruchom ponownie” dopiero przy 100%
  NAJNOWSZEJ; kolejna łatka → pasek wraca do postępu (`wycofaj`) — nigdy osobny pasek dla wersji pośredniej.
- Nawigacja: index.html TEJ wersji z jej pamięci (`dz-rdzen-<wersja>`), bez wyścigu z siecią. Rdzeń pobierany z `?v=<wersja>`
  i `cache: "no-store"`; plik rdzenia o tym samym skrócie (manifest, ikony, modele 3D) kopiowany z poprzedniej wersji.
- Wersja (`wersja-gry.json` → `wersja` = ID service workera) zależy też od treści rdzenia (index.html, ikony, modele).
- Pamięci `glosy`/`skaner`, `dz-stan`, `dz-pliki` i zapisy kariery (localStorage/IndexedDB) — nietknięte; aktywacja krótka (1.19 A).
- Pierwsza wizyta (bez service workera) — jak dotąd: ładowanie z postępem, instalacja w tle.
- Uwaga: przejście z 2.1.1 na pierwszą wersję z tym mechanizmem idzie jeszcze starą drogą (stara strona, jeden pasek).

Testy: `npx tsx scripts/latka-aktualizacja/tester.ts` (atrapa przeglądarki: pełny cykl życia service workera, prawdziwy sw.js
i skrypty z index.html), `node scripts/latka-aktualizacja/przegladarka.mjs` (Chromium, sztuczna gra z kilkunastoma wydaniami,
zrzuty `akt44_*.png`), `node scripts/konferencja-restart/pasek.mjs` (prawdziwa gra, łatka w trakcie konferencji).

**Aplikacja natywna (Android/iOS) — później, ten sam model:** EAS Update / expo-updates (OTA dla JS i zasobów; zmiany natywne
tylko przez sklep). Odpowiedniki: `wersja-gry.json` → manifest kanału; `checkForUpdateAsync()` przy starcie z limitem 3–4 s
(`fallbackToCacheTimeout` / własny ekran startowy z `SplashScreen.preventAutoHideAsync()`); `fetchUpdateAsync()` pobiera tylko
NAJNOWSZĄ aktualizację kanału (pośrednie pomijane), postęp z `useUpdates()` (`downloadProgress`); po pobraniu przy starcie —
`reloadAsync()` bez pytania (0 kliknięć), w trakcie gry — ten sam pasek (tylko zwykły ekran) i `reloadAsync()` po zapisie kariery
(`__dzPrzedPrzeladowaniem` → wspólna funkcja zapisu). Offline: `checkAutomatically: "ON_LOAD"` + start z wbudowanej/ostatniej
aktualizacji; zapisy w AsyncStorage/plikach są poza aktualizacją. Na natywnym ten plik i `window.__dzEkranGry` nie działają
(App.tsx ustawia go tylko na webie).

## Ekran startowy / aktualizacji i pasek nowej wersji — wygląd w stylu gry

Zgłoszenie gracza: ekran aktualizacji ma wyglądać jak w grach mobilnych, nie jak „ciemny ekran z paskiem”. Mechanizm (punkt 44)
bez zmian — zmienił się tylko wygląd:

- **Ekran startowy i aktualizacji** (`#start`, a gdy gra już działa — nakładka `#akt-ekran`, ta sama klasa `dz-ekran`): noc meczowa —
  dwa jupitery ze snopami światła, murawa w pasy koszenia z liniami boiska w perspektywie (CSS + małe SVG), logo „9” z poświatą,
  złoty napis DZIEWIĄTKA. Karta aktualizacji: „AKTUALIZACJA GRY”, duży numer wersji („v2.1.3”, „z wersji 2.1.2”), gruby pasek
  (tor = mini-murawa z linią środkową, wypełnienie = złoto gry z przesuwającym się połyskiem, na czele tocząca się piłka), stan,
  duży procent, MB, szacowany czas („zostało ok. 20 s”), „Co nowego w …” (3 punkty z `wersja-gry.json`), komunikat o wolnym
  łączu (ikona sygnału) i przycisk „Zagraj w obecnej wersji”. Zwykłe ładowanie (bez aktualizacji) ma ten sam pasek.
- **Pasek w trakcie gry** (`#nowa-wersja`): karta jak w menu gry (gradient karty, złota krawędź), piłka (kręci się w trakcie pobierania,
  z zielonym ✓ gdy gotowe), tytuł + opis + duży procent, gruby złoty pasek; „Uruchom ponownie” = złoty przycisk gry, „Później” = szkło.
  Pełny tekst zostaje w `#nw-tekst` (czytnik ekranu, `stan()`), na ekranie rozbity przez `rozloz()` w `pasekAktualizacji.js`.
- Pliki: `ekranStartu.mjs` (CSS i SVG), `indexHtml.mjs` (znaczniki), `aktualizacja.js` → `ekran()`/`widok()` (tylko widok),
  `wydanie.mjs` → `coNowegoDla(numer)` (pierwsze 3 punkty `coNowego` z `src/data/wersja.json`, gdy numer się zgadza → `wersja-gry.json`).
- Lekkość: ekran (CSS + znaczniki, bez ikony gry) ok. 23 KB, zero obrazów z sieci i zewnętrznych czcionek; animacje tylko
  transform/opacity/background-position; `prefers-reduced-motion` wyłącza wszystkie; safe-area (wycięcie, pasek „home”),
  pion/poziom (w poziomie dwie kolumny), telefony 320–430 px, tablet/komputer (większa skala).
- Zrzuty i sprawdzenia: `node scripts/latka-aktualizacja/zrzuty-ekranu.mjs [--tylko start|ladowanie|wolne|pasek]` (2.1.2 → 2.1.3,
  iPhone 13 pion/poziom, tablet; `ekran_*.png`), a `przegladarka.mjs` sprawdza też nowe elementy.

### Jedno źródło motywu (pod przyszłe przeprojektowanie menu)

Kolory, gradienty, cienie, zaokrąglenia i czcionka są w **`src/ui/motywGry.json`**. Czyta go `src/ui/styl.ts` (`K`, `G`, `CZCIONKA`,
cienie kart/przycisków, zaokrąglenia `st.karta`/`st.przycisk`…) ORAZ `ekranStartu.mjs` → `zmienneMotywu()`, który przy składaniu
`index.html` zamienia go na zmienne CSS `--dzm-k-*` (kolory; `--dzm-k-*-rgb` do przezroczystości), `--dzm-g-*` (gradienty), `--dzm-c-*`
(cienie), `--dzm-r-*` (zaokrąglenia), `--dzm-font`, `--dzm-brzeg`. CSS ekranu i paska używa wyłącznie tych zmiennych — zmiana motywu
gry (np. paczka „3D wszędzie”) w `motywGry.json` zmienia automatycznie i grę, i ekran aktualizacji, i pasek. Nowy kolor motywu:
dopisz klucz w JSON — pojawi się i w `K`, i jako `--dzm-k-<klucz>`.

### Odwzorowanie w aplikacji natywnej (ekran OTA, np. expo-updates)

W aplikacji natywnej ekran aktualizacji jest komponentem React Native pokazywanym, gdy `Updates.checkForUpdateAsync()` zwróci
nowszą wersję, a `Updates.fetchUpdateAsync()` pobiera paczkę (postęp: `useUpdates()` → `downloadProgress`, w nowszych wersjach
expo-updates). Ten sam wygląd:
- motyw: `import MOTYW from "src/ui/motywGry.json"` (te same wartości co CSS); gradienty → `expo-linear-gradient`
  (`G.zloto` = kolory `#fff0a6 → #ffd54a → #f2b322 → #d6930f`), cienie → `shadow*`/`elevation`;
- tło: `react-native-svg` — te same SVG co w `ekranStartu.mjs` (`LINIE`, `JUPITER`, `PILKA`): murawa jako `<Svg>` z pasami
  (`Rect` naprzemiennie `murawa`/`murawaCien`) i liniami; perspektywa `transform: [{ perspective: 600 }, { rotateX: "56deg" }]`;
- pasek: `View` toru (pasy murawy) + `Animated.View` wypełnienia (szerokość z `downloadProgress`, `withTiming`/`Animated.timing`
  450 ms), połysk = przesuwany `LinearGradient` w pętli (`Animated.loop`), piłka = `Svg` z `rotate` w pętli na czele wypełnienia;
- teksty identyczne („Aktualizacja do wersji”, „Pobieranie”, „zostało ok. …”, „Co nowego w …”, „Zagraj w obecnej wersji”) —
  „Co nowego” z manifestu aktualizacji (`Updates.manifest.extra.coNowego`, wpisywane przy `eas update` z `src/data/wersja.json`);
- safe-area: `SafeAreaView`/`useSafeAreaInsets`; mniej ruchu: `AccessibilityInfo.isReduceMotionEnabled()` → bez pętli animacji;
- natywny splash (przed JS) — statyczny obraz w tych samych barwach (`tlo` + logo), a ekran OTA przejmuje go płynnym `opacity`.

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
