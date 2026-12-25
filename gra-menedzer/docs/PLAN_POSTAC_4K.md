# PLAN — nowa postać 4K (twarz, ciało, ruch) — od twarzy do stóp

Status: **PLAN** (2.1.18). W tej łatce nie wdrażamy go, tylko zapisujemy. Wymóg gracza: „cały model ciała i twarzy budujemy od nowa, w 4K”. Obecna grafika postaci jest „do wywalenia całkowicie”, a postać ma się „naturalnie poruszać”.

## Decyzja gracza (22.12) — ramy techniczne

- Gra zostaje **darmowa, w przeglądarce / PWA**. Na iPhonie to ikona z Safari („Do ekranu początkowego”), bez sklepu i bez płatnego konta deweloperskiego.
- **Jeden silnik**: three.js z rendererem **WebGPU** (Safari na iOS 26+, Chrome) i zapasem **WebGL2**. **Bez Unity, Godota i wersji natywnej.**
- **Ruch**: gracz niczego nie nagrywa. Źródła animacji: (1) darmowe biblioteki mocap **wyłącznie z licencją pozwalającą na użycie w grze**, (2) nasze klipy z Blendera (strzał, przyjęcie, wślizg, cieszynki), (3) **motion matching** i **IK stóp**.

## 0. Skąd startujemy (stan obecny, sprawdzony)

| Co | Stan dziś | Źródło |
|---|---|---|
| Siatka zawodnika | jedna siatka z Blendera (MakeHuman/MPFB, **CC0**), ~12 tys. trójkątów, wspólna dla wszystkich | `src/ui/three/pilkarzModel.ts` (nagłówek), `modelPilkarza.ts` (GLB w data-URI) |
| UV skóry i strojów | układ MakeHuman; strój jest rzutem przód/tył (`wzorStroju.RZUT`) i osobnym atlasem rękawów | `tkaniny.ts`, `wzorStroju.ts` |
| Tekstura skóry | jedna, 1024 px, jednolita skóra (łatka 1.6) | `skoraJednolita.ts` |
| Twarz | osobny awatar portretowy z parametrami (`twarz3d.ts`, `twarzParametry.ts`). Parametry realnych osób są wyliczone ze zdjęć Commons, gra ma tylko liczby | `docs/ATRYBUCJE_TWARZE.md` |
| Animacje | klipy z Blendera i proceduralne: trucht, sprint, stoi, strzał, podanie, główka, wślizg, cieszynka, parada, leżenie, aut | `pilkarzModel.ts`; narzędzia w `scratchpad/studio_ruchu*`, `stroje3d/*.mjs` |
| Cywile / sędziowie / sztab | osobny GLB cywila i ta sama postać w stroju sędziego | `zasoby/cywil`, `pilkarzModel.mankietCywila` |
| Narzędzia | Blender headless (`stroje3d/apt_blender.log`, `scal_glb.py`, `glb*.mjs`), studia zrzutów `studio_grafiki*`, `studio_meczu` | scratchpad |

Wniosek: szkielet i potok Blender → GLB już działają. Wymieniamy **siatkę, tekstury, rig twarzy i zestaw animacji**. Format i silnik (three r170, WebGL2/WebGPU) zostają.

## 1. Poprzeczka jakości = filmy gracza (20.12)

Opis filmów jest w `lista_zaleglosci.md` (pkt 1, filmy 1–21), a plan meczu 3D w `PKT1_mecz3d_plan.md`. Z filmów bierzemy **poziom realizmu i mechanikę**. **Nie bierzemy wyglądu** tamtej gry: żadnych jej modeli, strojów, kart, interfejsu ani marki. Projekt postaci i stylistyka są nasze.

**Ujęcia wzorcowe**. Każdy etap kończy się zrzutem naszej sceny w tym samym typie ujęcia, a gracz ocenia go obok opisu filmu:

| # | Ujęcie (film) | Co sprawdzamy |
|---|---|---|
| W1 | zbliżenie strzelca po celnym strzale (film 5), rozczarowany z rękami na biodrach (film 12) | twarz w kadrze ~40% wysokości ekranu: skóra (pory, połysk), oczy (wilgoć, odblask), zęby, mimika |
| W2 | cieszynka z bliska, kamera z ręki, noc, reflektory (filmy 5, 10, 11) | ciało w ruchu, ciężar, zginanie stroju, światło nocne i odbicia na skórze (pot) |
| W3 | kontuzja: siedzi lub leży, fizjo opatruje nogę (filmy 9, 14) | dłonie, kontakt dłoń–ciało, nogi, getry i ochraniacze z bliska |
| W4 | wywiad / ramka trenera (plan pkt 6, 16) | twarz frontalnie, włosy i zarost, mowa (synchronizacja ust) |
| W5 | bieg i sprint w ujęciu TV wysokim (film 2) | proporcje z daleka, rytm kroku, stopy bez ślizgu, LOD |
| W6 | szpaler i przejazd kamery wzdłuż zawodników (film 7) | 11 różnych twarzy i sylwetek obok siebie (DNA), noc i dach |
| W7 | zmiana przy linii: schodzący z opuszczoną głową, piątka z trenerem (filmy 17–19) | emocje całego ciała, interakcja dwóch postaci |
| W8 | powtórka zza bramki, wślizg i główka (filmy 3, 9) | dynamiczne pozy, przenikanie, cienie dachu na murawie i postaci |

## 2. Źródło modelu i licencje (twarde zasady)

- **Siatka bazowa**: nasz generator parametryczny na bazie **MakeHuman/MPFB** (skrypty i assety CC0; dla każdego użytego assetu sprawdzamy licencję w jego pliku `.mhclo` lub `.json`). Dopuszczalne są assety **CC0** oraz **CC-BY** z wpisem w `docs/ATRYBUCJE_*.md`. Nic na licencji NC/ND ani o nieznanej licencji.
- **Zakazy**: **bez Mixamo** (licencja wyklucza redystrybucję jako asset), **bez skanów prawdziwych osób**, bez modeli i tekstur zdjętych z innych gier. Twarze realnych osób dalej powstają wyłącznie z **liczb** (parametry ze skanera, jak w P8), nigdy z tekstur ze zdjęć.
- Tekstury skóry, porów i zmarszczek generujemy **proceduralnie** (nasz generator: szum komórkowy porów, mapy wysokości zmarszczek z parametrów wieku, plamy i piegi z DNA). Ewentualnie bierzemy materiały CC0 (np. ambientCG lub Poly Haven, z licencją sprawdzoną przy każdym pliku).
- **Proporcje z DNA** (`engine/dna.ts`): wzrost, masa, budowa (ektomorfik / mezomorfik), długość kończyn, szerokość barków. To są **shape keys** generatora, a nie osobne siatki.

## 3. Tekstury 4K (profil „4K”) i mapy

| Mapa | 4K | Wysoki | Średni | Słaby telefon |
|---|---|---|---|---|
| albedo skóry ciała (atlas) | 4096 | 2048 | 1024 | 512 + kolor wierzchołków |
| albedo twarzy (osobny atlas głowy) | 4096 | 2048 | 1024 | 512 |
| normalne (pory, zmarszczki, mięśnie) | 4096 (twarz) / 2048 (ciało) | 2048 / 1024 | 1024 / 512 | brak (tylko gładka normalna) |
| roughness + specular (połysk nosa i czoła, pot) | 2048 (kanały spakowane) | 1024 | 512 | stała |
| oczy (tęczówka, twardówka, rogówka z odblaskiem) | 1024 / oko | 512 | 256 | 128 |
| zęby i język | 1024 | 512 | 256 | brak (zamknięte usta) |
| włosy (karty włosów + alfa, kierunek) | 2048 | 1024 | 512 | siatka „hełm” z teksturą |

Wszystkie źródła powstają w 4096 (`zrodlo4k`), a niższe profile je tylko zmniejszają. Budżet idzie przez `BudzetTekstur` (`jakosc4k/tekstury3d.ts`), tak jak dziś stroje. Skóra w 4K dostaje **subsurface scattering w przybliżeniu** (wrap lighting + profil czerwieni) oraz **mapę potu** zależną od minuty meczu (spójne ze stanem stroju: brud, deszcz).

## 4. Siatka i LOD (tłum i daleko)

| LOD | Trójkąty | Kiedy |
|---|---|---|
| L0 bohater | ~60–80 tys. (twarz ~20 tys., dłonie z paznokciami) | zbliżenia W1–W4, ceremonie |
| L1 boisko blisko | ~25 tys. | kamera TV bliska, powtórki |
| L2 boisko daleko | ~8 tys. | kamera TV wysoka (22 postaci + sędziowie) |
| L3 tłum / ławki | ~1,5 tys. (impostory na trybunach) | kibice, sztab daleko |

Przełączanie po wielkości postaci na ekranie (px), z histerezą bez „skakania”. Tłum na trybunach: instancjonowanie + impostory (atlas 8 kierunków × kilka póz), kolory z barw klubu i DNA kibica.

## 5. Wydajność: słaby telefon kontra 4K

- **Słaby telefon**: tylko L2/L3 (L1 w zbliżeniach), jedna tekstura 512, bez normalnych twarzy, animacje z mniejszą liczbą kości (twarz: 8 blendshape'ów zamiast ~50), cienie tylko z blobów. Cel: 30 kl./s przy 22+3 postaciach, ≤ 60 MB GPU na postaci.
- **4K**: L0/L1, pełne mapy, ~50 blendshape'ów twarzy (FACS-podobne, własne), pełne SSS i pot. Cel: 60 kl./s na mocnym telefonie i komputerze. Pamięć sprawdza `BudzetTekstur`, a przy braku pamięci profil schodzi o stopień.
- Testy: rozszerzamy `scripts/jakosc4k/tester.ts` o rozmiary atlasów postaci i liczbę trójkątów na LOD oraz o zrzuty W1–W8 (SwiftShader, jak dla strojów).

## 6. Naturalny ruch (animacje)

**Zestaw ruchów**: chód, trucht, bieg, sprint (z rozpędzaniem i hamowaniem), zwroty (90° i 180° z przekroczeniem nogi), krok boczny i tyłem, prowadzenie piłki, podanie (wewnętrzna, zewnętrzna, długie), strzał (prosty podbicie, podkręcony, wolej), główka (z wyskokiem i z miejsca), wślizg, przyjęcie (pierś, udo), bark w bark, upadek i podniesienie, bramkarz (rzut w bok, chwyt, wybicie, wyrzut). Do tego cieszynki: indywidualne (salto, wślizg na kolanach, leżenie „gwiazda”), grupowe, bieg do ławki. Emocje: rozczarowanie, ręce na głowie i na biodrach, oklaski dla kibiców, piątka z trenerem, podanie ręki rywalowi.

**Technika**:
- **Blending** między klipami: drzewo mieszania po prędkości i kierunku (blend space 2D) oraz płynne przejścia z wyrównaniem fazy kroku (bez „przeskoków” nogi).
- **IK stóp bez ślizgu**: stopa przyklejona do murawy w fazie podporu (znaczniki kontaktu w klipach), a miednica obniża się, gdy nogi się rozjeżdżają.
- **Ciężar ciała**: wychylenie tułowia w zakrętach i przy hamowaniu, sprężynowanie przy lądowaniu, opóźniony ruch głowy i ramion (drugorzędna dynamika).
- **Twarz**: blendshape'y emocji (radość, złość, ból, skupienie, zmęczenie), mruganie, ruch oczu za piłką, usta do mowy (wizemy) w wywiadach i konferencjach.
- **Spójność z mechaniką meczu**: chwile kontaktu z piłką zgodne z `CHWILE_KONTAKTU` (`pilkarzModel.ts`), prędkości z symulacji i zdarzenia (faul, spalony, kontuzja) zgodne z planem meczu 3D. Mechanika wzorowana na filmach, wygląd nasz.

**Źródła animacji** (gracz nie nagrywa ruchu):
1. **darmowe biblioteki mocap z licencją na użycie w grze**. Kandydat: baza CMU Graphics Lab Motion Capture (strona bazy pozwala na swobodne użycie, także komercyjne; przed importem sprawdzamy aktualny tekst warunków). Każdy inny zbiór dopuszczamy tylko po sprawdzeniu licencji (CC0 lub CC-BY z atrybucją). **Odrzucamy zbiory „tylko niekomercyjne / badawcze”** (NC, licencje akademickie) oraz Mixamo.
2. **nasze klipy z Blendera** (studio_ruchu): strzał, przyjęcie, wślizg, cieszynki, gesty. Klucze ręczne plus generatory proceduralne (bieg z parametrów kroku).
3. **motion matching**: baza klatek z (1) i (2) z cechami (prędkość i kierunek miednicy, pozycje stóp, trajektoria 0,5 s naprzód). W każdej klatce wybieramy najbliższą klatkę bazy i miksujemy przejście (inercjalizacja). Do tego **IK stóp** (bez ślizgu) i IK głowy (patrzenie na piłkę).
Każdy klip ma wpis w `docs/ATRYBUCJE_ANIMACJE.md`: źródło, licencja, autor, zmiany.

## 6a. Potok realizmu obrazu (jeden silnik: WebGPU, zapas WebGL2)

| Element | iPhone 17 Pro Max, profil 4K (cel 60 kl./s) | Słaby telefon (cel 30 kl./s) |
|---|---|---|
| Oświetlenie obrazem (IBL): mapa otoczenia stadionu (dzień, noc z reflektorami, zachód) | prefiltrowana kostka 256 + SH | tylko SH (9 współczynników) |
| Wypalone lightmapy stadionu (trybuny, dach, tunel) i cienie dachu na murawie | 2048 na stadion, cienie dachu jako maska wypalona + ruch słońca | 512 |
| Cienie dynamiczne postaci + **cienie kontaktowe / AO** (stopy, piłka, pachy) | mapa 4096 kaskadowo + GTAO w połowie rozdzielczości | bloby pod stopami |
| **Skóra: subsurface scattering** (rozmycie w przestrzeni ekranu, profil czerwieni), pot | zbliżenia L0/L1 | wrap lighting |
| **Włosy: karty włosów** z alfą i anizotropowym połyskiem | L0/L1, sortowanie warstw | siatka „hełm” |
| **Tkanina**: fałdy z kości pomocniczych i shader dzianiny (połysk poliestru, perforacja), brud/deszcz | L0/L1 | normalna 512 |
| **Grading ACES / TV** (krzywa tonalna jak transmisja), bloom reflektorów, winieta powtórek | tak | ACES bez bloomu |
| **Głębia ostrości** w zbliżeniach (cieszynka, kontuzja, wywiad) | bokeh w połowie rozdzielczości | brak |
| **TAA** (wygładzanie czasowe) + wyostrzenie | tak, z MSAA 4× na postaciach | FXAA |

**Budżet klatki** iPhone 17 Pro Max 60 kl./s (16,6 ms): postaci ~4 ms (22+5 w L1/L2, L0 tylko w zbliżeniu), stadion i murawa ~3 ms, cienie ~2,5 ms, SSS/AO/DOF ~3 ms, TAA i grading ~1,5 ms, zapas ~2,5 ms. Pamięć GPU ≤ 1,2 GB (BudzetTekstur). Słaby telefon 30 kl./s: wszystkie efekty ekranowe poza FXAA wyłączone, postacie L2/L3, tekstury ≤ 1024. Profil schodzi automatycznie o stopień przy spadku kl./s (już działa w fundamencie 4K).

## 7. Wiersze inwentarza 4K (INWENTARZ_4K.md)

Twarz (skóra, pory, oczy, zęby) · włosy i zarost · ciało (skóra, mięśnie, proporcje z DNA) · dłonie · inne osoby (sędziowie, sztab, kibice). Wszystkie mają status „plan” z odnośnikiem do tego dokumentu i przechodzą na „4K” dopiero po spełnieniu etapu poniżej i zrzucie W1–W8.

## 8. Etapy na łatki

| Łatka | Etap | Co dostaje gracz | Ujęcia W |
|---|---|---|---|
| 2.1.19 | **E1: generator siatki** | nowa siatka L0–L3 z generatora (MPFB CC0), proporcje z DNA, ten sam szkielet (stare animacje dalej działają); stroje przeniesione na nowe UV | W5, W6 (sylwetki) |
| 2.1.20 | **E2: skóra i twarz 4K** | atlasy 4096 twarzy i ciała, pory, SSS, oczy, zęby, pot; nowa głowa scalona z awatarem portretu (jedno źródło twarzy) | W1, W4 |
| 2.1.21 | **E3: włosy i zarost** | karty włosów (fryzury z obecnego katalogu), zarost warstwowy, brwi | W1, W4, W6 |
| 2.1.22 | **E4: ruch** | blend space biegu, IK stóp, zwroty, ciężar ciała, nowe strzały, główki i wślizgi | W5, W8 |
| 2.1.23 | **E5: emocje i cieszynki** | blendshape'y twarzy, cieszynki indywidualne i grupowe, interakcje (piątka, ręka na ramieniu, uścisk dłoni) | W2, W7 |
| 2.1.24 | **E6: dłonie, inne osoby, tłum** | dłonie z palcami w L0, sędziowie i sztab na nowej postaci, impostory kibiców | W3, W6 |
| 2.1.25 | **E7: domknięcie** | profil słaby (telefon) na nowym modelu, budżety, wszystkie W1–W8 obok siebie dla gracza | W1–W8 |

Kolejność E2 przed E4 jest celowa: zbliżenia twarzy (W1) gracz zauważa najpierw, a ruch wymaga gotowej siatki i wag. Po każdym etapie: duże zrzuty 1600×1600 (jak stroje) i tabela „poziom z filmu: osiągnięty / częściowo / jeszcze nie” dla ujęć danego etapu.

## Stan W1/W4 24.12 (sesja 5, po wznowieniu)

Zrzuty 1600×1600 (okno stroju 360°, prawdziwa ścieżka gry: twarz z DNA, oczy, włosy, kołnierz), WebGL/SwiftShader, przed
(625e65b14) i po (80e7bee04). Cztery DNA z kadry stanu podglądu: jasna karnacja + „boki” bez zarostu (Henriksson), jasna +
zaczes + kilkudniowy (Marchwiński), jasna + krótkie rude (Bogacz), ciemna + dredy (Burlet). Kadry: twarz frontalnie (W1),
popiersie (W4), czoło z bliska, ucho, bok, uśmiech/zęby. WebGPU nie zrzucone: okno 360° nie idzie przez fabrykę renderera,
a SwiftShader bez sprzętowego adaptera wybiera WebGL; tor TSL sprawdza parytet 169 (statycznie). Zrzuty poza repo.

Poprawki tej tury: ucho bez farby włosów (034f9ecd8), zęby z teksturą łuku (653cba671), jaśniejsze pasma i końce nad
czołem (feeb3cb8f), próg kart brzegu na długości rzeczywistej (80e7bee04). Po żadnej nie jest gorzej niż przed.

| element (W1/W4) | poziom z opisu filmów | co konkretnie odstaje |
|---|---|---|
| ucho | osiągnięty (po 034f9ecd8) | wcześniej górna połowa małżowiny w farbie włosów; teraz skóra, włosy do nasady. Obrys ucha kanciasty (mało wierzchołków) |
| skóra: pory, połysk, SSS | częściowo | pory i ziarno widać z bliska; ciemna karnacja ma twardy, „plastikowy” blik na czole i nosie; światło studia płaskie — mało modelowania policzków |
| bryła twarzy | częściowo | obrys żuchwy i policzków łamany na fasetki w kadrze W1 (siatka L0 za rzadka na 40% ekranu) |
| oczy | częściowo | gałki 3D, tęczówka, rzęsy, wilgotny blik są; szpara powiek wąska, spojrzenie „martwe” (słaby odblask), dolne rzęsy rzadkie |
| brwi | częściowo | malowany pas; w zbliżeniu jasne kreski (pojedyncze „włoski” jaśniejsze od skóry) w środku brwi |
| zęby | częściowo (po 653cba671) | zęby mają już podział (szczeliny, brzeg sieczny); przy otwarciu żuchwy (e_szczeka) dolny łuk niewidoczny — widać język i różowe dziąsło; u ciemnej karnacji widoczne tylko kły jako dwa białe szpice |
| mimika (uśmiech) | jeszcze nie | e_usmL/P mocno zamyka oczy (zaczes: oczy zaciśnięte przy uśmiechu); otwarcie ust bez zębów górnych |
| włosy: zaczes, boki | częściowo (po feeb3cb8f, 80e7bee04) | pasma nad czołem jaśniejsze, mniej strzępków na brzegu; karty nadal czytelne jako płaskie prostokąty z twardą alfą, nasady nad czołem tworzą równy „grzebień” |
| włosy: krótkie | częściowo | farba + płatki kart; na karku i za uchem płatki odstają od sylwetki (to nie brzeg maski — pełna maska; do osobnej poprawki kształtu kart „krótkie”) |
| włosy: dredy | jeszcze nie | pasma jak płaskie wstążki, czapka farby nad czołem gładka (bez struktury dredów) |
| zarost | częściowo | kilkudniowy ledwo widoczny w W1; pełnej brody nie było w próbce DNA (do sprawdzenia osobnym DNA) |
| kołnierz, szyja | osiągnięty | bez szpar i beżowego pasa |

Następne (kolejność wg tego, co gracz zobaczy najpierw w W1): (1) zęby przy otwartych ustach — dolny łuk za żuchwą i
górne siekacze spod wargi, (2) gęstsza siatka L0 twarzy w obrysie (żuchwa, policzki, ucho), (3) karty włosów: miękka alfa
i rozrzut nasad nad czołem, (4) uśmiech bez zaciskania oczu, (5) brwi bez jasnych kresek, (6) blik ciemnej skóry.

## 9. Ryzyka

- **Rozmiar paczki**: siatka L0 i atlasy 4K mogą dodać kilkadziesiąt MB, więc trzeba je ładować leniwie (zbliżenia) i kompresować (KTX2/Basis, jeśli WebGL2 na to pozwala).
- **Słabe telefony**: twarde progi profilu; nowa postać nie może obniżyć kl./s względem obecnej w profilu słabym.
- **Licencje**: każdy asset z zewnątrz trafia do pliku atrybucji przed commitem. Bez wpisu nie ma go w grze.
- **Przeniesienie strojów** na nowe UV: wszystkie warstwy (kołnierz, rękawy, opaska 3D, naszywki, numery) trzeba przetestować na nowej siatce. Tester parytetu i audyt strojów muszą przejść przed wydaniem E1.

## Wersje docelowe (decyzja koordynatora i gracza, 24.12)

Zasada gracza (nadrzędna): nie budujemy od nowa tego, co już jest. Najpierw szukamy gotowego modułu i go **podłączamy**.
Nowe zastępuje stare dopiero wtedy, gdy ma wszystko, co stare.

| kolejność | zakres | wersja |
|---|---|---|
| 1 | kształt głowy (owal, zwężenie ku brodzie, czoło ~1/3, kości policzkowe) + skóra jasna na poziomie ciemnej | 2.1.24 |
| 2 | ubiór w nowej scenie meczu (MeczGrany3D): podłączenie `opcjeModeluUbioru` i `warstwyPoUtworzeniu` z kodu Mecz3D — sponsorzy, herby, naszywki, długi rękaw, termo, lajkry, ochraniacze z opaską lub taśmą, opuszczone getry, korki z umowy, brudzenie, koszulka zapasowa; ubiór zależny od pogody i nawyków; hala i plaża: opaski na stopy, lajkry, obuwie z S3. Hak w scenie przygotowuje S4, my podłączamy. Koszt: 22 postacie na telefonie, tekstury wspólne dla drużyny, detale tylko w LOD 0/1 | 2.1.24 |
| 3 | włosy (miękkie końce, nasady, przejście na bokach) + brwi neutralne | 2.1.24 |
| 4 | emocje twarzy ze starej sceny podłączone w MeczGrany3D, uśmiech z górnymi zębami | scena wzorcowa 26.12 / 2.1.24 |
| 5 | oczy z bliska (wilgoć, odblask, menisk, cień powieki) | 2.1.25 |
| 6 | E4 ruch (główki, strzały, wślizgi, ciężar) — **S4**; sesja 5 udostępnia szkielet i morfy | wg S4 |
| 7 | W3 (kontuzja z bliska), W7 (zmiana przy linii), W8 (powtórka dynamiczna) | 2.2.0–2.6.0 |
| 8 | E6 (dłonie z palcami, sędziowie i sztab na nowej postaci, tłum) i E7 (domknięcie, profil słaby, wszystkie W obok siebie) | 2.2.0–2.6.0 |
| 9 | z listy 150: P55 uraz wynikający ze zdarzenia meczu, P65 wykres testów, P63 podróże UEFA (zmęczenie) | 2.2.0 |

Włosy (poz. 3), decyzja koordynatora z 24.12: linia włosów i boki to **maska z zanikaniem wypalona w Blenderze** z gęstych
pojedynczych włosków przy skórze (`scripts/postac4k/liniaWlosow/` → `zasoby/liniaWlosowDane.ts`, shader skóry 4K w GLSL i TSL),
a nie dalsze strojenie kart. Fryzury z maską (jedna tekstura RGBA, kanał na fryzurę): undercut, krótkie, krótkie boki oraz maszynka
(też ogolona — słabiej — i fryzury tylko malowane). Kolejne fryzury i brwi idą tą samą drogą: wpis w `STYLE` w `wypiek.py`, kanał
w `pakuj.py` (KANALY) i w `KANAL` w `postac4k/liniaWlosow4k.ts` (przy piątej fryzurze — druga tekstura albo atlas 2×).

Arkusze porównawcze po każdej turze: scripts/regresja/zrzuty_sesja5/ (te same osoby, przodem / 3/4 / profil, światło stadionowe
w dzień i w nocy). Koordynator porównuje je z klatkami N1–N14 u siebie; klatek nie ma w repo, bo to obrazy z cudzej gry.

## 10. Jeden zawodnik do końca (decyzja gracza 25.12, wersja 2.2.0)

Gracz o obecnej grafice: „w ogóle nie przypomina” jego nagrań. Dlatego wygląd idzie przed dodatkami. Najpierw **jeden**
zawodnik z pola w stroju Lecha, w profilu 4K i słabym, dopracowany do końca. Dopiero potem reszta osób (bramkarz, sędziowie,
sztab, eskorta). Kolejność według tego, co najbardziej razi. Każdy krok kończy arkusz **poprzednio | teraz** w tych samych
kadrach (twarz z bliska, pół postaci, cała postać w biegu, dłoń). Klatki z nagrań gracza nie trafiają do repo, porównuje je koordynator.
Koszty oznaczone „szac.” to szacunki; pomiar idzie w arkuszu danego kroku.

### 10.0 Gotowe, a niepodłączone (najpierw podłączamy)
| co | gdzie | stan |
|---|---|---|
| oczy 4K (tęczówka, źrenica, błysk), skóra 4K, `korektaBryly4k` (owal głowy) | lokalna gałąź agenta A (c6d72655c, 883308fc3, 24996ca95) | odrzucone 24.12: różnica za mała; wraca jako punkt wyjścia do 10.2 i 10.7 |
| włosy, tura 1 (B2) | lokalnie 681e82df6, cofnięte b1996bea1 | odrzucone (brwi jak naklejka, pasma na skroni); zostaje tylko jako materiał |
| maski linii włosów (undercut, krótkie, krótkie boki, maszynka) | w grze (d2b420ae2, E2) | gotowe; kolejne fryzury przez `STYLE` w `wypiek.py` |
| skóra: albedo 0,56, AO wnęk, pory 0,45; czapka i opaska na mapie czaszki | w grze (F, eea536efc) | gotowe |
| poziom szczegółu postaci otoczenia wg ekranu | agent B (c7448dfdf) | do scalenia w 2.1.26 |
| kości palców: 15 na dłoń (index/middle/ring/pinky/thumb_01–03) | szkielet modelu | są w GLB, a 285 klipów trzyma je w jednej stałej pozie (2 klatki, ok. 32°) |

### 10.1 Sylwetka, dłonie, postawa (G39)
- **Dłoń** (G39 (1), agent B, 2.1.26): nakładka po mikserze tylko przy domyślnej pozie palców. Zgięcie stopniowane od
  wskazującego do małego, wartości z DNA. Kciuk przy dłoni, w sprincie dłoń półzamknięta. Klipy celowe (radość, chwyty,
  sygnały) bez zmian. Koszt: 30 kości × kwaternion na postać w klatce (szac. < 0,05 ms na 25 postaci, słaby profil co 2.–3. klatkę jak mikser).
- **Ławka** (G39 (3)): dłonie na udach, splecione albo ręce skrzyżowane, wariant z DNA osoby.
- **Postawy stania** (G39 (2), po resecie): 4–5 postaw dobieranych z DNA i sytuacji (czeka, gotowy, zmęczony), asymetrycznie,
  jak na nagraniu gracza (trening w kole):
  - ręce na biodrach;
  - ręce luźno, dłonie przed udami, łokcie lekko ugięte;
  - gotowość: kolana ugięte, ręce z boku;
  - ciężar na jednej nodze, tułów pochylony.
  Najpierw istniejące: klip `stoi`, `r.rece` (zaPlecami, biodra, luzno), `r.pochylenie`. Brakujące jako klucze z Blendera (nasze).
  Koszt 0 trójkątów, szac. 2–4 klipy po ok. 20 KB.
- **Sylwetka**: barki i szyja (szyja „prawie jak głowa”, G50), talia i biodra z DNA. Shape keys MPFB, które już są w generatorze, a nie nowe siatki.
- Czas: G39 (1)+(3) dziś; (2) i sylwetka szac. 1 dzień.

### 10.2 Twarz (G50, zgłoszenie gracza „twarda, źle wygląda”; Dampc w oknie 360°, 2.1.25)
| wada | przyczyna (ustalona albo do potwierdzenia) | co robimy |
|---|---|---|
| skóra jak plastik, płaskie światło, rozmyte oczy, włosy jak naklejka | **prawdopodobny prosty błąd**: okno 360° używa automatycznego poziomu twarzy z meczu (`twarzZywa.sprawdzLod`, progi 36/90 px). Przy całej postaci w kadrze (fov 26) głowa zajmuje ok. 11% płótna, więc na telefonie zostaje poziom 1 lub 0: bez mikrostruktury skóry i bez gęstych kart | sceny bliskie (360°, karta, zdjęcie, kreator) wymuszają poziom 2 (`wymusLod(2)`); może wejść przed 2.2.0 |
| głowa jak klocek: płaski czubek, równoległe boki, kwadratowa żuchwa | cele MakeHuman głowy i żuchwy, siatka L0 twarzy za rzadka w obrysie | podłączenie `korektaBryly4k` (10.0), gęstszy obrys L0 (szac. +3–5 tys. trójkątów tylko w L0) |
| szyja prawie tak szeroka jak głowa | proporcje szyi z DNA plus kołnierz | shape key szyi, sprawdzone w kołnierzu i golfie |
| oczy bez wyrazu: brak źrenicy, błysku, ciemne plamy wokół | AO wnęk (F) za mocne w oczodole przy płaskim świetle; oczy 4K z gałęzi A niepodłączone | ściszyć AO oczodołu, podłączyć oczy 4K (tęczówka 1024 na oko, szac. 4 MB GPU w 4K) |
| brwi cienkie, przerwane | malowany pas, jasne kreski | brwi przez wypiek z Blendera, tą samą drogą co linia włosów (kanał w masce) |
| usta blade, wąska kreska, mina zacięta | mimika spoczynkowa zero, kolor warg z palety | rozluźniona mina spoczynkowa z DNA (lekko rozchylone usta, asymetria), kolor warg z karnacji |
| golf termo: z przodu szczelina ze skórą | geometria golfu (`termoGolf`, bielizna3d) odstaje od szyi z przodu | **prosty błąd**, może wejść wcześniej |
Zasada: unikalność każdej osoby (DNA) i podobieństwo prawdziwych zawodników (parametry z liczb) muszą zostać.

**Wynik G50 cz. 1 (agent A, 25.12)**: na pełnym oknie 360° twarz była już na najwyższym poziomie szczegółu. Wymuszenie poziomu 2
zabezpiecza tylko mniejsze podglądy i kartę, a golf ma teraz zakrytą szczelinę. „Twarda twarz” to więc **wygląd samego modelu**,
nie poziom szczegółów. Zakres na start po resecie limitu, w tej kolejności. Przy każdym punkcie arkusz poprzednio | teraz, a obok
kadr z filmu gracza (tylko lokalnie u koordynatora):
1. **Kształt głowy**: zaokrąglony czubek, skronie zwężające się ku górze, żuchwa zwężona ku brodzie, policzki i skronie z miękkim
   przejściem, szyja węższa od głowy. Środki: `korektaBryly4k` z gałęzi A (24996ca95), shape key szyi, gęstszy obrys L0.
2. **Żywe oczy z powiekami**: źrenica i tęczówka z kontrastem, błysk (odbicie światła sceny), wilgotny menisk przy dolnej powiece,
   górna powieka rzucająca cień na gałkę, szpara powiek z DNA. Ściszone AO oczodołu (dziś daje ciemne plamy). Oczy 4K z gałęzi A.
3. **Brwi**: włoski z wypieku Blendera, tą samą drogą co linia włosów (kanał w masce), gęstość i łuk z DNA, bez przerw i jasnych kresek.
4. **Usta**: kolor warg z karnacji (nie blady), pełniejsza dolna warga, rozluźniona mina spoczynkowa (lekko rozchylone, mała asymetria z DNA).
5. **Włosy przy skórze**: odrost i miękka linia dla fryzur bez maski (zaczes, przedziałek, grzywka) oraz karty z miękką alfą.
6. **Materiał skóry**: przybliżony SSS w L0, ciepło (czerwień pod skórą), pory i mikrocienie bez plastikowego bliku, światło z S4.

### 10.3 Skóra i oczy
Punkt wyjścia: skóra F (albedo, AO, pory) i oczy z gałęzi A. Do zrobienia: przybliżony SSS (profil czerwieni) w L0, mapa
potu zależna od minuty, połysk ciemnej skóry bez plastikowego bliku. Koszt w 4K szac. 0,3 ms (L0, 1–2 postaci w zbliżeniu);
w profilu słabym bez zmian (wrap lighting).

### 10.4 Włosy
Maski linii włosów są gotowe dla 4 fryzur. Dalej:
- odrost i miękka linia dla fryzur bez maski (zaczes, przedziałek, grzywka) — druga tekstura albo atlas 2×, ok. +2,7 MB GPU;
- karty z miękką alfą i rozrzutem nasad;
- dredy jako pasma okrągłe, a nie wstążki.
Brwi idą tą samą drogą co linia włosów.

### 10.5 Strój i sprzęt (G43)
Wzory są nasze, bez znaków producentów.
| element | dziś | cel |
|---|---|---|
| krój koszulki | sztywna, równo przylega | luźna w pasie, przylega na barkach (shape key tkaniny + kości pomocnicze tułowia) |
| fałdy | brak | przy skręcie tułowia i w biegu: normalna fałd sterowana kątem skrętu i fazą kroku (szac. 0,1 ms) |
| z bliska | dzianina PBR, splot 4K w czapce | splot i szwy na koszulce (`dzianina4k` dla stroju), szwy boczne i ramion |
| nadruk nazwiska i numeru | płaszczyzna nad tkaniną | nadruk w atlasie koszulki, układa się z fałdą (ta sama normalna) |
| spodenki | ruszają się z udem | osobna kość albo przesunięcie wierzchołków od fazy kroku |
| getry | nawyki i warianty działają (G47 naprawiany w 2.1.26) | marszczenie przy kostce, ochraniacz widoczny pod dzianiną |
| korki | wzór i znak marki z umowy | podeszwa z kołkami, sznurówki, połysk i brud zależny od murawy i pogody |
Szczegółowe opisy z 40 nagrań gracza koordynator przekaże po resecie limitu.

### 10.6 Światło na postaci (z S4) i 10.7 płynność ruchu
- **Światło** należy do S4 (ekspozycja zbliżeń, ACES, bloom). Od nas: materiały bez przepaleń (p95 skóry jest już mierzone, F) i AO kontaktowe.
- **Ruch**: inercjalizacja przejść jest. Dalej IK stóp z blokadą kontaktu i drugorzędna dynamika ramion i głowy.

### 10.8 Darmowe źródła (CC0 / CC-BY, bez logowania)
| co | źródło | licencja | uwaga |
|---|---|---|---|
| siatka, shape keys, brwi, rzęsy | MakeHuman / MPFB (static.makehumancommunity.org) | CC0 | paczka brwi leży na files.makehumancommunity.org, którego nie ma na liście dozwolonych hostów |
| tkanina (dzianina, siatka poliestru), skóra (pory jako szum) | ambientCG, Poly Haven | CC0 | hosty spoza listy; do decyzji: dodać hosty albo generować proceduralnie (dziś: proceduralnie) |
| ruch (chód, bieg, stanie, siedzenie) | CMU Graphics Lab Motion Capture | swobodne użycie, także komercyjne | przed importem sprawdzić aktualny tekst warunków; host spoza listy |
| narzędzie | Blender 4.5 LTS (download.blender.org) | GPL (tylko narzędzie, wyniki wolne) | już używany |
Każdy asset dostaje wpis w `LICENCJE/MAPA.md` przed commitem.

### 10.9 Kolejność i czas (szac.)
| krok | zakres | czas | koszt 4K | koszt słaby |
|---|---|---|---|---|
| 1 | dłonie, ławka, postawy, sylwetka (10.1) + proste błędy G50 (poziom twarzy w 360°, golf) | 1–1,5 dnia | 0 trójkątów, < 0,1 ms | 0 |
| 2 | twarz i oczy (10.2, 10.3) | 2 dni | +3–5 tys. trójkątów L0, +4–8 MB GPU, +0,3 ms | bez zmian |
| 3 | włosy (10.4) | 1–2 dni | +2,7 MB GPU | bez zmian |
| 4 | strój z fałdami i sprzęt (10.5) | 2–3 dni | +0,1–0,2 ms, atlas stroju bez zmian rozmiaru | normalna 512 |
| 5 | światło (S4) i płynność | wg S4 | — | — |
Po kroku 5 to samo dla bramkarza, sędziów, sztabu i eskorty.
