# Fundament 4K — profile jakości, tekstury do 4096 px, budżet pamięci (łatka 2.1.18)

Decyzja gracza: każdy element grafiki w 4K, a gra płynna na każdym telefonie (słaby Android/iOS płynnie; iPhone 17 Pro Max
= najwyższy profil, 60 kl./s, z pilnowaniem pamięci Safari). Ten katalog to wspólny fundament; kolejne kroki 4K (niżej)
podpinają do niego następne sceny i zasoby.

## Jak działał system jakości przed 2.1.18 (stan zastany)

| Element | Plik | Co robi |
|---|---|---|
| Lekka grafika | `ui/leniwe/grafika.ts`, `three/Stadion3DWidok.tsx` (`lekkaGrafika`) | `localStorage.dz_lekka` = "1"/"0"; brak klucza → iPhone/iPad lekka. Lekka: szybkie materiały, bez cieni i poświaty, DPR 1–1,5. |
| Auto-jakość startowa | `ui/ds/autoJakosc.ts` | Po starcie: renderer programowy, ≤ 3 GB, ≤ 4 rdzenie Androida, wolny test CPU → `dz_lekka=1` (+ `dz_lekka_auto`). Czuwanie: mediana klatki > 28 ms przez 6 s przy dużym płótnie → lekka dla następnych scen. |
| Fabryka renderera | `three/renderer/utworzRenderer.ts`, `ustawienia.ts` | WebGPU (iOS 26, nowy Chrome) albo WebGL z automatycznym przejściem po awarii / niezgodnym shaderze; `dz_renderer`; licznik FPS (`dz_fps`). Nie ustala rozdzielczości — robi to każda scena. |
| Mecz 3D | `three/Mecz3D.tsx` + `realizm3d/profilLod` | Własna auto-jakość w locie (poziomy 0–3): DPR ×0,66–1 od sufitu (lekka 1,25 / 2), cienie, bloom, aktualizacje szkieletów, limit 30 kl./s na telefonie. |
| Sceny rozmów | `three/zywePostacie/autoJakosc.ts` | Poziomy DPR 2 → 1, 60/30 kl./s, cienie (zamrożenie mapy), udział postaci tła; z blokadą powrotu. |
| Obraz meczu | `three/jakoscObrazu.ts` | Tone mapping (ACES/AgX/Neutral), cienie kontaktowe (1 instancja na wszystkich), limit cieni dalekich postaci, GTAO na mocnych. |
| Pogoda i światło | `three/pogodaSwiatlo/plan.ts` | Plany komputer / telefon / lekki: krople, płatki, oktawy, mapa cieni 2048/1024. |
| Murawa | `three/zasoby/murawa.ts` (PBR w shaderze), `stadion3d.ts` (płótno zapasowe) | Kafelkowalne mapy (albedo/normalne darni i gleby) + mapa zużycia, linie liczone proceduralnie w shaderze (ostre w każdej rozdzielczości). Anizotropia 8. Płótno zapasowe 2048×1328 (lekka 1024×664). |
| Tekstury proceduralne | stroje (`wzorStroju`/`stroj3d`: atlas 2×768–2×1024), herb 3D (512 + normalne 256), banery (`sponsorzyStadionu3d`: 1024×158/205), piłka (`pilkaTekstura`: 256–1024), zdjęcie drużyny (`zdjecie/scena3d`: tło 1536/2048) | Każde miejsce miało własną stałą i własną anizotropię (4–8); brak wspólnego limitu i licznika pamięci. |
| Pamięć obrazów | `obraz3d/pamiec.ts` | LRU gotowych obrazów 2D (blob: w RAM, limit kB) + IndexedDB; to pamięć obrazów, nie GPU. |
| Konteksty WebGL | `stabilnosc/strazWebgl.ts`, `sondaWebgl.ts` | Liczenie kontekstów (iOS trzyma ich niewiele), jedna próbna sonda na sesję. |
| Sprzątanie | `three/sprzatanie.ts` | `zwolnijScene` / `zwolnijWidok`: dispose geometrii, materiałów, tekstur, renderera. |

## Co dodaje fundament 4K

### 1. Profile (`profil.ts`, bez three.js)

| | Słaby | Średni | Wysoki | 4K |
|---|---|---|---|---|
| DPR (sufit) | 1,5 | 2 | 2 | natywny (3×), limit 8,3 Mpx |
| Maks. tekstura | 1024 | 2048 | 2048 | 4096 |
| Tekstury proceduralne | przycięte | jak dotąd | jak dotąd | ×2 |
| Anizotropia | 2 | 4 | 8 | 16 |
| Mapa cieni | brak (kontaktowe) | 1024 | 2048 miękkie | 4096 miękkie |
| Antyaliasing (MSAA) | nie | tak | tak | tak |
| Tłum (udział / pełne sylwetki do) | 35% / 25 m | 60% / 40 m | 85% / 60 m | 100% / 90 m |
| Cel klatek | 30 | 60 | 60 | 60 |
| Budżet tekstur | 96 MB | 192 MB | 384 MB | 768 MB (iOS 512 MB) |

* **Wykrywanie** (`wykryjProfil`, czyste): renderer GPU (programowy → słaby; mapy znanych GPU Adreno/Mali/Immortalis/Xclipse,
  NVIDIA/Radeon/Apple M), `deviceMemory`, rdzenie, test CPU, DPR i ekran, iOS + WebGPU/iOS 26 (klasa iPhone 16/17 Pro Max:
  440×956 pt, DPR 3 → 4K), `MAX_TEXTURE_SIZE` (< 4096 → bez 4K, < 2048 → słaby). Starsze iPhone'y zostają na lekkiej
  grafice (jak dotąd), Androidy średnie na pełnej (jak dotąd).
* **Rozgrzewka** (`krokRozgrzewki` + `rozgrzewka.ts`): przy każdej nowej scenie 3D na ekranie 5 s pomiaru, potem 3 s co 20 s.
  Mediana > 125% czasu celu → profil niżej; < 55% przez ≥ 30 s → wyżej, najwyżej do wykrytego sufitu. Wynik w
  `dz_profil_korekta`, tylko w „Auto”. Bieżący mecz dalej ma swoją auto-jakość w locie (Mecz3D) — profil wyznacza jej sufit.
* **Ustawienia**: Więcej → Ustawienia → Grafika → „Jakość obrazu 3D”: Auto / Słaby / Średni / Wysoki / 4K
  (`UstawieniaProfilu.tsx`, `dz_profil`). Ręczny wybór ustawia też `dz_lekka` (słaby = lekka), Auto oddaje decyzję.
  Ta sama karta w karierze zawodnika (SwiatZawodnika → Grafika) — **identycznie w 4 karierach**: profil zależy tylko od urządzenia.
* `lekkaDomyslna(ios)`: przy pustym `dz_lekka` iPhone jest lekki, chyba że profil Auto to wysoki/4K (Pro Max).
* `dprSceny(p, dpr, w, h, sufitSceny)`: niższe profile mogą tylko obniżyć sufit sceny (dzisiejsza ostrość bez regresji),
  4K podnosi do natywnego DPR w limicie pikseli 4K.

### 2. Potok tekstur (`tekstury3d.ts`, three.js)

* `rozmiar4k(bazowy, proporcja)` — bazowy = dzisiejsza pełna jakość; 4K ×2 (maks. 4096), średni/wysoki bez zmian
  (maks. 2048), słaby maks. 1024; zawsze ≤ `MAX_TEXTURE_SIZE` i zmniejszane (połowa boku), gdy nie mieści się w budżecie.
* `skala4k(bazowy)` — mnożnik dla kodu rysującego w stałych współrzędnych (`S` w murawie, `w/h` banerów).
* `teksturaProceduralna(nazwa, w, h, rysuj)` — nowa tekstura: płótno w rozmiarze profilu, kontekst przeskalowany, mipmapy
  (LinearMipmapLinear), anizotropia, rejestracja w budżecie.
* `dostosujTeksture(tex, renderer)` / `anizotropia4k()` — anizotropia z profilu ograniczona przez GPU.
* Podpięte w 2.1.18: mecz (DPR), podgląd stadionu (DPR), murawa PBR (anizotropia, licznik), płótno murawy, banery sponsorów,
  atlas strojów (2×2048 na 4K, klucz pamięci obrazów z sufiksem „u”), herb 3D (512→1024, normalne 256→512), tło zdjęcia
  drużyny (do 4096).

### 3. Tekstury plikowe KTX2 / Basis (`ktx2.ts`)

* `ladujTeksture({ ktx2, zapas }, renderer)` — `KTX2Loader` (jeden na sesję, leniwy import) → ASTC (iPhone, nowe Androidy),
  BC7 (komputer), ETC (starsze). Każdy błąd / brak WebAssembly / profil słaby → zapasowy obraz (PNG/WebP).
* Transkoder (`basis_transcoder.js` + `.wasm`, ~0,6 MB) nie jest w repozytorium: `scripts/build-strona.mjs` kopiuje go z
  `node_modules/three/examples/jsm/libs/basis` do `3d/basis/` (poza `sw.js`, pobierany przy pierwszej teksturze KTX2).
* Gra nie ma jeszcze plików `.ktx2` — patrz „Dalej”.

### 4. Budżet pamięci (`budzet.ts`)

* `BudzetTekstur`: szacunek bajtów (RGBA 4 B/px + ⅓ mipmapy; ASTC/BC7 1 B/px, ETC1/BC1 0,5 B/px), wpisy wg sceny, szczyt,
  liczba przekroczeń. Tekstura z potoku wyrejestrowuje się sama przy `dispose()`.
* `zwolnijTeksturySceny(scena, nazwa)` — przy zmianie sceny (tekstury `userData.wspolna` zostają, np. mapy murawy).
* iOS: niższy sufit budżetu (4K 512 MB) — Safari zamyka kartę po przekroczeniu pamięci WebContent; nowe tekstury
  zmniejszają się zamiast przekroczyć limit.
* Diagnostyka: `window.__dz4k.stan(renderer?)` (profil, parametry, budżet, `renderer.info.memory`), `window.__dzRozgrzewka`.

## Testy

* `npx tsx scripts/jakosc4k/tester.ts` — wykrywanie profili (iPhone 17 Pro Max, starszy iPhone, Androidy, komputery, renderer
  programowy), rozgrzewka (przycięcia, obniżenie, powrót po 30 s, sufit), rozmiary tekstur, DPR, budżet, ustawienia gracza / Auto.
* Parytet trybów, sekcja 76 (łańcuch wydania) — to samo + kontrola, że profil nie zależy od trybu i że karta jest wspólna.

## Krok 2 (2.1.18, ciąg dalszy)

* **Cienie** (`mapaCieni`): 4K — mapa ×2 (do 4096, w limicie GPU) w kaskadzie cieni meczu (`tv/oswietlenieTV.ts`, także
  gdy auto-jakość meczu schodzi) i w słońcu stadionu (`stadion3d.ts`); średni przycina do 1024; wysoki/słaby jak dotąd.
* **MSAA** (`probkiMsaa`): łańcuch efektów meczu 4 próbki jak dotąd; 4K przy natywnym 3× — 2 (gęstość pikseli wygładza,
  oszczędność przepustowości dla 60 kl./s). Podgląd stadionu na 4K zawsze z antyaliasingiem.
* **Tłum** (`tlumProfilu`, `stadion3d.ts`): lekka 9000 sylwetek bez kibiców 3D, średni/wysoki 22 000 + kibice 3D do 40 m
  (700 na klatkę), 4K 32 000 + kibice 3D do 60 m (1400 na klatkę). `duchTrybuny` to podgląd projektowanej trybuny
  (bryła + obrys), nie tłum — nie ma LOD do sterowania.
* **Atlas strojów meczu** (Mecz3D): 4K 2×1536 (rękawy 2×1024), rezerwacja w budżecie od razu (kolejne atlasy mniejsze, gdy
  brak miejsca), zwolnienie wszystkich atlasów po meczu; inne profile jak dotąd. **Piłka**: do 2048×1024 na 4K.
* **Linie murawy**: dalekie linie były przerywane pod płaskim kątem — `fwidth(dL)` zanika, gdy czwórka pikseli leży po obu
  stronach środka linii (załamanie `abs()` w SDF). Szerokość wygładzenia teraz także ze śladu piksela (`fwidth(pl)`), linia
  węższa niż piksel poszerzona do ~1,5 px z jasnością wg pokrycia. Poprawka dla wszystkich profili.

## Opaski kapitana (2.1.18)

### KROK 0 — wymogi rozgrywek (tylko źródła już cytowane w grze, `engine/generatorNaszywek/zrodla.ts`)

| Rozgrywki | Wymóg | Źródło (klucz) | W grze |
|---|---|---|---|
| Każdy mecz | Ubiór bez haseł, oświadczeń i wizerunków politycznych, religijnych, osobistych; opaska — część ubioru kapitana | IFAB, Przepis 4 pkt 5 (`ifabPrawo4`) | znak wodny = neutralny monogram drużyny i wzór splotu; bez herbów, logo i haseł |
| UEFA (kluby) | Opaska: tylko „C”, bez ozdób; jedno oznaczenie ≤ 50 cm², bez producenta | UEFA Equipment Regulations 2026, art. 42.01h (`uefaArt10_11`) | eliminacje/play-off — opaska drużyny bez znaku wodnego; faza ligowa — opaska kampanii UEFA (dostarcza UEFA) |
| Ekstraklasa | Szczegóły stroju w Regulaminie Strojów Meczowych Ekstraklasy S.A. — załącznik NIEPUBLIKOWANY | Regulamin Ekstraklasy 2026/27 (`regEkstra2627`) | opaska ligowa (praktyka ligi, pewność NV) — bez zmian |
| 1.–3. Liga | Elementy ligowe na stroju: naszywka ligi i sponsor rozgrywek (art. 3, 6) — opaski ligowej podręcznik nie wymienia | Podręcznik marketingowy PZPN 2025/26 (`pmBetclic2526`) | opaska klubowa |
| ZPN (IV liga → klasa C), Puchar Polski, juniorzy, rezerwy | Brak osobnego wymogu — Przepis 4 IFAB | `ifabPrawo4`, Uchwała IX/140 (`ix140`) | opaska klubowa |
| Reprezentacja Polski | Opaska biało-czerwona (praktyka PZPN, V2) | jak dotąd w `edycje.opaskaKapitana` | bez zmian; reprezentacje zagraniczne — opaska w barwach narodowych (gra) |

Niczego nie dopisano bez źródła: brakujący regulamin strojów Ekstraklasy zostaje oznaczony jako niepublikowany.

### Opaska klubowa — jeden generator dla wszystkich
* `engine/generatorBrandinguLig/opaskaKlubowa.ts` — `projektOpaskiKlubowej(drużyna, barwy)`: jeden kolor (drugi kolor klubu, biały → pierwszy), „C”, obwódka = drugi kolor klubu (zamiana przy braku kontrastu zostaje w barwach), **znak wodny ton w ton** — monogram z nazwy właściwej (bez form prawnych, rezerw i kategorii) + wzór splotu (6 wzorów, stały dla drużyny). Kolor znaku: ±10% jasności koloru opaski — widoczny z bliska (360°, zdjęcie, karta), z kamery TV opaska jest jednolita.
* `edycje.opaskaKapitana(r, { druzyna })` — kolejność: UEFA → reprezentacja → 11.11 → Ekstraklasa → klubowa. Jedno źródło dla meczu, zdjęcia drużyny, 360°, karty, ceremonii i trofeów (4 kariery identycznie).
* Bryła 3D (`three/wyglad3d2110.ts`): `opaskaNaRamie3D(rig, opaska, ±1)` — pierścień z osi ramienia dociśnięty do rękawa, skórowany jak koszulka (porusza się z ramieniem 1:1); kapitańska na lewym, żałobna / własna z kreatora jako druga bryła (u kapitana na prawym) — portret i 360°.
* Kolor przy rękawie w tych samych barwach (`opaskaNaRekaw`, opaska klubowa): najpierw druga barwa klubu; gdy żadna nie odcina się od rękawu (kontrast < 3:1) — barwa klubu z **cienką białą/czarną krawędzią** (2,5 mm przy brzegach), nie żółć. Opaska w barwach drużyny: ≥ 97% w każdej grupie.
* „C”: jedno, duże (212 px na 256 px wysokości taśmy, w proporcjach haftu), na środku ZEWNĘTRZNEJ strony ramienia — do kamery TV; obwód mapowany bez lustra (u 0,25 zewnątrz, 0,5 przód, rzep od tyłu-wewnątrz, szew z tyłu). Znak wodny na 4K wyraźniejszy (±17% zamiast ±10%), nadal ton w ton.
* Mecz 3D: opaska żałobna drużyny — czarna bryła 3D na każdym zawodniku (u kapitana na prawym ramieniu), nadruk żałoby na rękawie wyłączony; przy przekazaniu opaski kapitańskiej żałobna przechodzi na drugie ramię.
* Zrzuty na prawdziwym modelu zawodnika (ten sam kod co Mecz3D): `scratchpad/zrzuty_4k/opaska_postac_*.jpg`.
* Tekstura: `rozmiar4k(2048)` → 4K 4096×512, słaby 1024×128, rejestrowana w budżecie (`opaska-kapitana`, `opaska-wypuklosci`), pamięć podręczna 8 opasek.
* Test: `parytet-trybow --tylko 79` — 100% drużyn w każdej grupie (seniorzy centralni i ZPN, rezerwy, juniorzy U-15/17/19, kluby UEFA, reprezentacje każdej kategorii), kontrast do rękawa ≥ 3:1, znak wodny, regulaminy.

## Źródło 4K i cały strój (2.1.18, wymóg gracza 22.12)

**Wszystko w 4K, od A do Z.** Najwyższy profil nazywa się „4K” (nie „ULTRA”). Każdy element ma źródło 4096 px:
`zrodlo4k(proporcja)` = `rozmiar4k(ZRODLO_4K)` → profil 4K 4096, wysoki/średni 2048, słaby 1024 (tylko automatyczne
zmniejszenie, także limitem GPU i wolnym budżetem pamięci). Pełna lista elementów, ich źródło dziś, status i łatka:
**`INWENTARZ_4K.md`** (dane `inwentarz.ts`; tester: „elementy ze źródłem 4K: N/M”, liczba rośnie z każdą łatką).

| Element | Źródło na profilu 4K |
|---|---|
| Strój meczowy (koszulka, spodenki, numery i nazwiska, herb, sponsorzy) — atlas | 4096×4096 |
| Rękawy (naszywki, sponsor rękawa) | 4096×2048 |
| Strój na postaci (360°, kreator, portret, karta) | 4096×4096 / 4096×2048 |
| Opaska kapitana / klubowa / żałobna + wypukłości | 4096×512 |
| Piłka | 4096×2048 |
| Murawa | 4096×2656 |
| Banery sponsorów, telebim | dłuższy bok 4096 |
| Herb 3D (kalka) | 4096 (normalne 2048) |
| Zdjęcie drużyny | 4096 |

### KROK 0 — wymogi strojów (numery, nazwiska, wymiary; źródła z `engine/generatorNaszywek/zrodla.ts`)

| Wymóg | Źródło (klucz) | W grze 3D |
|---|---|---|
| Numery 1–99; nazwisko NAD numerem, litery 5,5–7,5 cm; herb na lewej piersi ≤ 50 cm²; reklama przód ≤ 350 cm², rękaw ≤ 64 cm², spodenki ≤ 200 cm²; naszywka ligi na prawym rękawie ≤ 81 cm² | Podręcznik marketingowy PZPN 1.–3. Liga 2025/26 (`pmBetclic2526`) | atlas stroju (nadruki z `wzorStroju` — dane i rozmieszczenie bez zmian), rysowany w 4096 |
| Stałe numery 1–99 w Ekstraklasie; szczegóły stroju w regulaminie strojów Ekstraklasy S.A. (niepublikowany) | `regEkstra2627` | jw. |
| Dwa komplety, stałe numery w 1. Lidze | `reg123_2627` | jw. |
| Ligi ZPN: ponumerowane koszulki, bramkarz w innym kolorze, kolizja barw — bez przepisów o reklamach | `ix140` | jw. |
| UEFA: numer na przodzie spodenek 10–15 cm; nazwisko jednym kolorem, alfabet łaciński, litery ≤ 7,5 cm | UEFA Equipment Regulations 2026 art. 10–11 (`uefaArt10_11`) | jw. |

Dane strojów (`strojeDane`) i rozmieszczenie nadruków należą do innych agentów — ta łatka zmienia wyłącznie rozdzielczość
i wygląd 3D. Do zrobienia wg inwentarza (2.1.19+): tkanina (kafel splotu 1024), fałdy w ruchu 4096, getry/skarpety, buty,
rękawice, kołnierze, bielizna, maska zabrudzeń.

### Opaska — dopasowanie (2.1.18)
* Pierścień z przekroju ramienia: dwie elipsy (górny i dolny brzeg opaski) dopasowane do wierzchołków rękawa z dominującą kością
  ramienia (tułów wykluczony), odporne dopasowanie w 3 przejściach. Taśma ma kształt ramienia i nigdzie nie wchodzi w rękaw.
* „Płat” przy pasze z poprzednich zrzutów **nie był opaską** (diagnoza: opaska pokolorowana sektorami, potem ukryta). Były to:
  (1) górna część wstawek bocznych koszulki (`wzorStroju`, krój jednolity, do 1,47 m), którą rzut z przodu rozlewał w klin
  między tułowiem a rękawem; teraz kończą się na 1,36 m. (2) Lamówka i cięcie rękawa (`bielizna3d`) liczone od osi ramienia
  łapały tułów przy pasze; teraz działają tylko przy wadze kości ramienia > 0,93 (`kosciRamion` z `pilkarzModel`).
* Znak wodny (monogram) mniejszy (72/88 px), nie wchodzi pod krawędź taśmy.

### Opaska kapitana — zero szpary (2.1.18, D8)
* `geometriaOpaskiNaRamie` (jedna ścieżka: gra i strażnik): promień w każdym z 160 kierunków na obu brzegach z powierzchni
  trójkątów rękawa (dominująca kość ramienia, siatka 6×6), mediana ±5 kierunków + średnia; wierzch `DOCISK_OPASKI` = 1 mm nad
  materiałem, ścianki brzegów 4 mm w głąb (brak prześwitu). Wagi kości w każdym kierunku = wagi rękawu pod opaską.
* Strażnik parytet 79: wierzch nad rękawem < 4 mm wszędzie (jest 2,1 / 3,0 mm), nigdy pod rękawem, > 2 mm w ≤ 3% kierunków.
* Ściągacz kołnierza 1,4 cm (FILMY_ANALIZA §10.5: 1–1,5 cm).

### Długości stroju — jedna definicja (2.1.18, WSPOLNE_ZASADY §2)
* `ui/three/dlugosciStroju.ts` → `DLUGOSCI_STROJU`: dół spodenek (0,705 m, ~2/3 uda), lajkry (najniżej brzeg nogawki − 3,5 mm),
  spodnie bramkarza (do kostki pod skarpetą), getry (`WYSOKOSC_GETRA`), brzeg krótkiego rękawa (`BRZEG_REKAWA`).
* Źródło: IFAB Laws of the Game, Przepis 4 „The Players' Equipment” (theifab.com) — przepis NIE podaje długości spodenek,
  getrów, rękawów ani bielizny; reguluje kolory (spodenki termoaktywne/rajtuzy w kolorze głównym spodenek lub ich dołu,
  bielizna pod koszulką w kolorze rękawa, ochraniacze zakryte getrami; bramkarz może grać w spodniach dresowych).
  Regulaminu sprzętowego UEFA pod kątem długości nie sprawdzaliśmy — długości są **modelem gry** (współczesne komplety).
* Decyzja gracza 22.12: lajkry NIGDY nie wystają spod spodenek. `ciecieLajkr` — każda długość z DNA (krótkie, udo, kolano,
  łydka) kończy się z nogawką; do kostki tylko spodnie dresowe bramkarza (odzież wierzchnia). Sędzia — też bez legginsów.
  Cięcie liczone w shaderze z pozycji spoczynkowej → niezależne od pozy, budowy ciała i profilu. Strażnik: parytet 83.

### Kołnierz zapięty pod szyję (2.1.18, wymóg gracza)
* Wszystkie kroje (12 z generatora kołnierzy) są w 3D zamknięte: głębokość dekoltu = 0 w shaderze `kolnierz3d` i w jego lustrze
  `kod.ts`. Bez serka, rozcięcia mandaryna, listwy i guzików z przodu. Kroje różnią się dalej kolorem, pasami, lamówką,
  zakładką i szwem koperty.
* Kołnierz 3D (`ui/three/kolnierzSzyja3d.ts`): ściągacz z grubością od brzegu dekoltu siatki koszulki (krawędzie brzegowe) do
  szyi (promień skóry + 2,5 mm luzu), prążek w mapie normalnych, wagi skóry z najbliższych wierzchołków, kolor = kolor kołnierza
  z projektu. Dokładany w `pilkarzModel` każdej postaci w stroju, w każdym profilu (na słabym telefonie Lambert).
* Szczerba przy obojczykach (zgłoszenie gracza: biały ząbek i skóra przy kołnierzu po prawej): brzeg dekoltu siatki wystawał
  ~3 mm nad kołnierz w 4 kierunkach (oba barki), a górny brzeg miał „piłę”. Teraz: przekrój ściągacza (12 rzędów) idzie po
  mapie wysokości skóry próbkowanej PO TRÓJKĄTACH (nie tylko wierzchołkach), przykrywa brzeg dekoltu z ±2 kierunków, wysokości
  wygładzone wokół szyi (maksimum w oknie, potem średnia), 144 kierunki; siatka koszulki nad brzegiem w kolorze ściągacza.
  Strażnik (parytet 83, model gry z GLB): 0 wierzchołków/punktów trójkątów skóry i 0 wierzchołków brzegu dekoltu nad kołnierzem
  w 360°, odchylenie górnego brzegu < 0,6 mm (jest 0,07 mm).
* Strażnik w parytecie 83: każdy krój × 216 wariantów parametrów nie jest nigdzie bardziej otwarty niż okrągły (z elipsą szyi),
  zero listew i guzików. Kod kołnierza w katalogu to zawsze (krój, parametry), więc test obejmuje cały katalog klubów.

## Dalej (kolejne kroki 4K)

1. Mapy murawy 4096 jako KTX2: brak w środowisku narzędzi `toktx`/`basisu` — plan: `scripts/generatory/murawa.py` generuje
   4096² (albedo/normalne trawy i gleby), `basisu -uastc -uastc_rdo_l 1 -mipmap` (normalne: `-normal_map`) → ~4 pliki po
   ~3–6 MB w `public3d/tekstury/` (poza paczką startową i sw.js), zapas: obecne mapy z `murawaDane`. Wczytanie przez
   `ladujTeksture({ ktx2, zapas })` tylko na profilu wysoki/4K; pamięć GPU ~4×21 MB (UASTC→ASTC) zamiast ~4×85 MB.
2. Pomiar na prawdziwym iPhonie 17 Pro Max (Safari 26): fps meczu na 4K i szczyt pamięci (`__dz4k.stan()`).
3. Pozostałe sceny 3D (szatnia, konferencje, ośrodek, biuro) — DPR i mapy cieni przez `dprSceny` / `mapaCieni`.

## Postać 4K (sesja 5, łatka 2.1.20) — KROK 0: licencje zasobów postaci

| Zasób | Źródło | Licencja (sprawdzona przy pobraniu) | Użycie w grze |
|---|---|---|---|
| Siatka bazowa człowieka `base.obj` (13 380 wierzchołków ciała, palce z paznokciami, uszy, powieki) | MakeHuman / MPFB2 (`github.com/makehumancommunity/mpfb2`, `src/mpfb/data/3dobjs`) | **CC0 1.0** (`LICENSE.ASSETS.md`; nagłówek pliku: „explicitly released as CC0 in september 2020”) | ciało każdej postaci (`scripts/postac4k/generuj.py`) |
| Cele kształtu `.target.gz` (makro: płeć, wiek, mięśnie, waga, pochodzenie, proporcje; twarz: nos, broda, policzki, oczy, brwi, czoło, uszy, usta, głowa, szyja; mimika FACS „expression/units”) | MPFB2 `src/mpfb/data/targets` | **CC0 1.0** | morfy DNA (tożsamość, wiek, budowa) i mimika |
| Rig „game_engine” (53 kości) i jego wagi | MPFB2 `src/mpfb/data/rigs/standard/{rig,weights}.game_engine.json` | **CC0 1.0** | wagi skóry nowej siatki; szkielet = dotychczasowy szkielet gry (te same nazwy i orientacje) |
| Gałki oczne „high-poly eyes” (`.obj` + `.mhclo`) | MakeHuman 1.x (`github.com/makehumancommunity/makehuman`, `makehuman/data/eyes/high-poly`) | **CC0 1.0** | oczy i rogówka |
| Tekstura oka (białko, rąbek, tęczówka), stroje, buty (kopyto) | **własne**: generatory proceduralne `scripts/postac4k/tekstury.py`, `generuj.py` | nasze | bez zdjęć i cudzych tekstur |

Zakazy (jak w PLAN_POSTAC_4K.md): bez Mixamo, bez skanów prawdziwych osób, bez tekstur ze zdjęć. Zasoby są pobierane do
katalogu roboczego (`scripts/postac4k/pobierz.sh`, kontrola licencji CC0 przed użyciem) — w repozytorium jest tylko wynik
(GLB w `src/ui/three/modelPilkarza.ts`) i skrypty, z których powstaje (odtwarzalny bajt w bajt). Atrybucja (dobrowolna przy CC0):
`docs/ATRYBUCJE_POSTAC4K.md`.

## Koszulka: poliester sublimowany, opaska w ruchu, pasy do szwu (2.1.18)
- Tkanina koszulki: gładki poliester z nadrukiem sublimacyjnym (FILMY_ANALIZA §10.5: splot niewidoczny w zbliżeniach) — normal mapa prawie płaska, mikrosplot widoczny ≤ 1 m, chropowatość 0,45–0,55 (satyna); generator `scripts/generatory/tkaniny.py`.
- Opaska kapitana: gładka elastyczna taśma, „C” płaskim nadrukiem; promień z powierzchni rękawa osobno w każdym rzędzie, wagi kości z punktu na rękawie; pod opaską bez odsunięcia rękawa i fałd (`aOpaska`). Strażnik `opaskaWRuchu` w 8 pozach: odstaje ≤ 4 mm, nie wchodzi w rękaw.
- Kołnierz 3D: pas między dekoltem a ściągaczem w nadruku koszulki (ten sam rzut), prążek tylko na 1,4 cm ściągacza.
- Fałdy (`uTkFaldy`) tylko tam, gdzie robi je ciało (Gra B N1/N5/N9/N10): pacha i boki, pas wyłożony na spodenki, rękaw. Płaski tors jest gładki, bez „bąbli” na ciele 4K. Nadruk sponsora matowy (0,8–0,92).
- Koszulka HD (`koszulkaHD.ts`): jeden poziom podziału Loopa (interpolujący, przesunięcie ≤ 0,25 krawędzi, tylko na zewnątrz), wagi skóry uśrednione, na szwach kości z najbliższej skóry. Wygładzanie Taubina tułowia (barki i rękawy tylko po normalnej), potem odsunięcie od skóry ≥ 2 mm. LOD: HD < 14 m (powrót > 18 m), na słabych profilach (`lekka`) tylko siatka bazowa — 4525 → ~18 100 trójkątów jednej koszulki, tylko blisko kamery.
- Kołnierz 3D na ciele 4K: dolny rząd pod najniższym brzegiem dekoltu (przód bez pasa skóry). Rzędy zewnętrzne leżą na mapie wysokości koszulki (+1,8 mm), ściągacz wstaje przy szyi, prążek od górnego brzegu do miejsca styku z koszulką (≤ 2,4 cm). Nadruk wypełnienia liczony od punktu szwu (`aKzX`) — pasy idą prosto w górę. Wagi: rzędy na koszulce z koszulki, przejście do szyi, wewnętrzna ściana tylko z szyją.
- **Barki: na starej siatce (dekolt do 13 cm od szyi) dalej niezgodne z Grą B. Na ciele 4K sesji 5 przód, 3/4 i lewy bok zgodne, tylny prawy bok z lekkim pierścieniem.** Opaska na ciele 4K: postrzępiony tylny brzeg — w toku.
