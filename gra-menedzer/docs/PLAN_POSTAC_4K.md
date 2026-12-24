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
| brwi | częściowo (po 4ba26a7c9) | w spoczynku prawie poziomy łuk (bez skosu do nosa — „gniewnych” brwi), włoski na ciemnym podkładzie, bez jasnych kresek w środku; z bliska nadal nieco „kreskowane” (szum włosków), brzeg mógłby być miększy |
| zęby | częściowo (po 653cba671) | zęby mają już podział (szczeliny, brzeg sieczny); przy otwarciu żuchwy (e_szczeka) dolny łuk niewidoczny — widać język i różowe dziąsło; u ciemnej karnacji widoczne tylko kły jako dwa białe szpice |
| mimika (uśmiech) | jeszcze nie | e_usmL/P mocno zamyka oczy (zaczes: oczy zaciśnięte przy uśmiechu); otwarcie ust bez zębów górnych |
| włosy: zaczes, boki | częściowo (po bd8394f5e) | karty zwężone w szpic, różna szerokość i skręt, podkład atlasu z pasm (bez płaskiego końca płytki), nasady nad czołem nieregularne + krótkie włoski w zbliżeniu; skroń: linia niżej, fade na bokach — goły trójkąt w profilu w dużej mierze zamalowany. Brakuje kształtu z wzorca: róg na skroni, pionowe zejście przed uchem, bokobrody do połowy ucha; z bliska karty góry wciąż czytelne jako pasy |
| włosy: krótkie | częściowo (po 069b63331) | płatki na karku i za uchem przy skórze (przyczyna: gładki promień czaszki 3×3 wypychał karty nad wklęsłą skórą karku; normalne kart ciemniły je od spodu); karty węższe. Rudy nadal zbyt nasycony (kolor z twarzParametry — poza B2) |
| włosy: dredy | częściowo (po 50f9b9fcc) | w zbliżeniu tuba trójkątna (30 trójkątów/dred zamiast 32), atlas — sznur ze zwojami; w kadrze meczu nadal czytelne jako ciemne pasma, czapka farby nad czołem gładka |
| zarost | częściowo (po 4ba26a7c9) | kilkudniowy: cień zarostu + ziarno włosków (komórki 0,65 mm, uśrednione z daleka); pełna broda sprawdzona (Hasic, zarost 3: widoczna z ziarnem). Brak połączenia z bokobrodem; uwaga: część DNA kadry ma zarost 0 (np. Bogacz) |
| kołnierz, szyja | osiągnięty | bez szpar i beżowego pasa |

B2 (24.12, włosy i zarost): zrzuty przed/po w oknie 360° (1600×1600: twarz, czoło, kark, brew, broda, bok) i arkusz
w świetle stadionu (dzień/noc; przodem, 3/4, profil) poza repo. Trójkąty kart (okno 360°, lod 1) przed → po: boki 3970 → 3742,
zaczes 3396 → 3536 (krótkie włoski), krótkie (Bogacz) 8208 → 7956, krótkie (Kakabadze) 8490 → 8514, dredy 6208 → 5790. Shader
skóry 4K: +1 szum wartości (skroń), +1 hash komórki i fwidth (zarost), brwi bez zmiany liczby szumów; profil słaby bez nowych
kosztów (plan średni/ogólny kart bez zmian liczby trójkątów, tuba i krótkie włoski tylko przy lod ≥ 0,9).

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

Arkusze porównawcze po każdej turze: scripts/regresja/zrzuty_sesja5/ (te same osoby, przodem / 3/4 / profil, światło stadionowe
w dzień i w nocy). Koordynator porównuje je z klatkami N1–N14 u siebie; klatek nie ma w repo, bo to obrazy z cudzej gry.
