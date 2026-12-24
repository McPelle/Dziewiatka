# PLAN — nowa postać 4K (twarz, ciało, ruch) — od twarzy do stóp

Status: **W REALIZACJI** — sesja 5 (gałąź `claude/sesja5-postac`), etap E1 wdrożony w 2.1.20 (sekcja 10). Plan zapisany w 2.1.18. Wymóg gracza: „cały model ciała i twarzy budujemy od nowa, w 4K”. Obecna grafika postaci jest „do wywalenia całkowicie”, a postać ma się „naturalnie poruszać”.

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

## 9. Ryzyka

- **Rozmiar paczki**: siatka L0 i atlasy 4K mogą dodać kilkadziesiąt MB, więc trzeba je ładować leniwie (zbliżenia) i kompresować (KTX2/Basis, jeśli WebGL2 na to pozwala).
- **Słabe telefony**: twarde progi profilu; nowa postać nie może obniżyć kl./s względem obecnej w profilu słabym.
- **Licencje**: każdy asset z zewnątrz trafia do pliku atrybucji przed commitem. Bez wpisu nie ma go w grze.
- **Przeniesienie strojów** na nowe UV: wszystkie warstwy (kołnierz, rękawy, opaska 3D, naszywki, numery) trzeba przetestować na nowej siatce. Tester parytetu i audyt strojów muszą przejść przed wydaniem E1.


## 10. Wdrożenie (sesja 5) — szkielet, API i kontrakt modelu (STABILNE — sesja meczu buduje na tym animacje)

**Zasada nadrzędna (wymóg gracza 22.12):** zanim cokolwiek wymodelujemy (strój, korki, opaska, twarz, włosy, dłonie, sędzia,
kibic…), oglądamy ogólnodostępne zdjęcia/opisy tego, jak to wygląda naprawdę, i odwzorowujemy proporcje i budowę. Zdjęcia są
wyłącznie wzorem do oglądania — do gry nie trafiają ich piksele, logo ani wzory marek (znaki producentów są chronione; marki
w grze dają generatory). Źródła wzorów zapisujemy w raporcie etapu.

### Potok (odtwarzalny z repozytorium)
`scripts/postac4k/buduj.sh` = `pobierz.sh` (MakeHuman/MPFB CC0, kontrola licencji) → `tekstury.py` (oko 2048) → `generuj.py`
(GLB) → `osadz.mjs` (`src/ui/three/modelPilkarza.ts`, base64 — offline/PWA). Ten sam wynik bajt w bajt (szablon szkieletu i klipów
= bieżący model gry). Podgląd bez gry: `node scripts/postac4k/podglad.mjs <glb> <katalog> <ujecia.json>`.

### Szkielet (bez zmian względem 2.1.19 — kontrakt dla Mecz3D, motion matching, IK)
53 kości „game_engine” (MPFB), węzeł `Human.rig` → `Root` (obrót −90° X, eksport Blendera) → `pelvis` (1,029 m nad podeszwą) →
`spine_01..03`, `neck_01`, `head`; `clavicle_l/r` → `upperarm` → `lowerarm` → `hand` → `thumb/index/middle/ring/pinky_01..03`;
`thigh_l/r` → `calf` → `foot` → `ball`. **Orientacje kości w pozie spoczynkowej identyczne jak w dawnym modelu** (klipy są
obrotami lokalnymi — każdy klip gry i studia ruchu działa bez retargetu); przesunięcia kości = stawy nowej siatki (różnica
do dawnych ≤ 5 mm: głowa 1,7276 m, szyja 1,6235 m, biodro 1,0225 m, kolano 0,558 m, kostka 0,078 m). Animowane przesunięcia
tylko `Root` i `pelvis`. Lewa = +x (strona postaci), przód = +z, metry.

### Części (materiały GLB → `userData.czesc`)
Kontrakt strojów bez zmian: `Skora, Koszulka, Spodenki, Getry, Buty, Wlosy, Lajkry, Skarpety, Przedramie, Dlonie`.
Nowe: `Oczy` (gałki, tekstura: tęczówka w kanale A), `Rogowka` (przezroczysta), `KolnierzButa` (korek „ze skarpetą”), `Sznurowki` (sznurówki 3D; widoczne przy kroju 0/1, ukryte przy „bez sznurówek” (2) i bocznym (3) — `buty4k.sznurowkiWidoczne`). Język buta jest częścią siatki `Buty`.
Stroje to **powłoki na ciele** (koszulka 10,5 mm + luz, spodenki 8,5 mm, getr 6 mm, skarpeta 4,5 mm) — skóra pod koszulką
i spodenkami usunięta (zakładka 3,5 cm przy brzegach w części sąsiedniej skóry), **pod getrem zostaje** (opuszczony getr
odsłania tę samą skórę — `Getry.userData.skoraPod`). Brzegi: cięcie dokładnie po linii (bez zębów), obrąbek podwinięty.
Nogawka: prosty brzeg 0,67 m (~9 cm nad środkiem rzepki — FILMY_ANALIZA §10 K11; `krojStroju.KROJ_SPODENEK`, `userData.kroj2111`), dekolt = dawna linia (kołnierz 3D). Korek: siatka z projektu
(`but_loft`: otwarty z tyłu, skarpeta wchodzi do buta), `userData.postac4k` → `korki3d` nie przebudowuje noska.

### Morfy (80; `mesh.extras.targetNames`)
* tożsamość (portret `twarzParametry.MORFY_TOZSAMOSCI`, wszystkie 40): `nos_*, szczeka, broda_*, kosci_pol, policzki, pol_zapad,
  oczy_*, brwi_*, czolo_*, skronie, uszy_*, usta_*, glowa_*, tusza, szyja` — cele MakeHuman (±1 ≈ cel incr/decr);
* wiek/płeć/pochodzenie: `stary, mlody, kobieta, afryka, azja`;
* ciało (sylwetka3d z BMI i somatotypu): `c_waga, c_chudy, c_miesnie, c_wiotki, c_brzuch, c_barki, c_klatka, c_vshape`;
* mimika (FACS MakeHuman): `e_usmL/P, e_szczeka, e_brwiDL/DP, e_brwiWew, e_smutek, e_mrugL/P, e_szerOczy, e_rozciag, e_zacisk,
  e_mruzL/P, e_nosZmarszcz, e_policzkiUn, e_wargaGora, e_brodaUn, e_warDolDol, e_brwiZewL/P, e_ustaDziob, e_ustaSciag,
  e_nozdrza, e_szyjaNap`; czapka włosów: `lysy` (0 = objętość 1,6 cm, 1 = przy czaszce), `grzywka` (zero).
API: `ustawTwarz(model, osoba)` (twarzModelu.ts) ustawia tożsamość i mimikę; `nalozSylwetke` ustawia morfy ciała
(`wagiMorfowCiala(budowa, tłuszcz, somatotyp)` — czysta funkcja) i odwodzenie ramion (`postawaSylwetki`).

### Ujęcie głowy (portret ↔ model)
`wlosy/wlosyModelu.ts`: `DOPAS_S = 0,9`, `DOPAS_T = (0; 1,7736; 0,1379)` — oczy nowej głowy w miejscu oczu portretu (karty
włosów, brwi, zarost i linia włosów z shadera twarzy). `KORONA_MODELU = 1,886`, `GLOWA_NAD_KOSCIA = 0,159` (sylwetka3d).

### API postaci dla innych sesji (KONTRAKT — nazwy i sygnatury stabilne)
* **Zawodnik/osoba z DNA (dziś):** `stworzPostac(opcje)` (`src/ui/three/zawodnik3d.ts`) — `dna`, `rola`, `osoba`, strój, `budowa`,
  `lekka` (profil słaby) → `Postac` (`korzen` z kośćmi powyżej, `mixer`, klipy z GLB). Twarz: `ustawTwarz`, ciało: `nalozSylwetke`.
* **Postać 4K z poziomem szczegółów (E6, sygnatura ustalona, implementacja w toku):**
  `stworzPostac4K(dna: number, o: { lod: 0 | 1 | 2 | 3; rola?: RolaOsoby; ubior?: UbiorOsoby; stroj?: OpcjeStroju }): Postac4K`
  — LOD0 pełny model (zbliżenia), LOD1 ten sam szkielet z uproszczoną siatką (środek boiska/trybuny bliskie), LOD2 siatka
  skórowana ~3 tys. trójkątów (trybuny dalsze), LOD3 impostor renderowany Z TEGO SAMEGO modelu (atlas póz) — nigdy prostopadłościany.
* **Trybuna (sesja 7 buduje trybuny, sesja 5 wypełnia miejsca):**
  `wypelnijTrybune(miejsca: { poz: Vec3; kier: number; sektor: string }[], dnaLista: number[], o: { lod?: "auto"; gest?: GestKibica; klub?: string }): TlumHandle`
  — instancjonowanie na GPU wg LOD z odległości kamery; gesty: `klaszcze | skacze | szalik | siedzi | stoi`; ubiór z barw klubu
  (rejestr ludzi — agent „ludzie” daje DNA i miejsca). `TlumHandle.ustawGest(sektor, gest)`, `.usun()`.
* **Wymiary stroju na nowym ciele (jedna definicja, sesja 5):** `krojStroju.KROJ_SPODENEK` (brzeg 0,67 m), `RZEPKA_Y`,
  `kompletMeczowy/getry.WYSOKOSC_GETRA` (siatka getra 0,506 m; do kolana 0,53; nad kolano 0,62–0,64 — ≥ 3 cm pod spodenkami;
  zrolowane 0,36–0,47), lamówka rękawa `bielizna3d.BRZEG_REKAWA` (dopasowana do siatki 4K).

## 11. Stabilne API stroju i szkieletu (dla sesji 4 — mecz, sesji 5 — nowe ciało)
Właściciel geometrii stroju: agent 4K (WSPOLNE_ZASADY §1–2). Inne sesje zakładają strój WYŁĄCZNIE tymi funkcjami, nie modelują
własnych spodenek/koszulek/getrów i nie nadpisują długości.

**Szkielet (stan 2.1.18, model MakeHuman/MPFB CC0, 53 kości, nazwy w stylu UE — zgodne z typowym retargetem):**
`Root pelvis spine_01 spine_02 spine_03 neck_01 head`, `clavicle_{l,r} upperarm_{l,r} lowerarm_{l,r} hand_{l,r}`,
palce `{thumb,index,middle,ring,pinky}_0{1,2,3}_{l,r}`, `thigh_{l,r} calf_{l,r} foot_{l,r} ball_{l,r}`.
Sesja 4 (animacje/IK) i sesja 5 (nowe ciało) trzymają TE NAZWY i tę hierarchię; nowe kości (twarz, skręty) wolno dodać jako
dzieci, nie zmieniać istniejących. Kod stroju szuka kości po nazwie (np. `upperarm.*_[lr]$` — opaska, lamówka rękawa).

**Wejście (pilkarzModel.ts):** `ladujModelPilkarza()`, `stworzModel(o: OpcjeModelu) → { g, rig }`, `zmienStroj(rig, kit)`,
`animujModel(rig, poza, v, dt)`, `klatkaRig(rig, cam)`, `ustawProgGetrow`, `koscRig/przyczep`. Strój = materiały i siatki
rozpoznawane po NAZWIE MATERIAŁU: `Koszulka, Spodenki, Getry, Buty, Lajkry, Skarpety, Przedramie, Dlonie, Skora, Wlosy`
(+ dokładane: `KolnierzSzyi`, opaska `Dodatek2110`, `Korki`). Nowe ciało musi dawać siatki z tymi nazwami materiałów.

**Moduły stroju (sygnatury stałe):** `wzorStroju` (projekt → tekstura 2×2 + atlas rękawów, `projektZOpcji`, `wlaczRekawy`),
`kolnierz3d` (12 krojów, zawsze zapięty), `kolnierzSzyja3d` (`dodajKolnierzSzyi(g, kosz, skora, kolor, lekka)`,
`szczelinyKolnierza` — strażnik), `bielizna3d` (`hakKoszulki`, `hakSpodenek`, `bieliznaWSkorze`, `ciecieLajkr`),
`krojStroju.dopasujKrojStroju(scena)`, `dlugosciStroju.DLUGOSCI_STROJU` (jedna definicja długości).

**Zależność od proporcji ciała (ważne dla E1 w sesji 5):** kilka stałych jest dopasowanych do obecnej siatki w pozie
spoczynkowej (m): rzut koszulki `RZUT.koszulka` (x0 −0,37, y1 1,68, s 0,74), `BIODRO/KOLANO` i `KROJ_SPODENEK.brzeg` 0,705,
`BRZEG_REKAWA` (Fourier), `WYSOKOSC_GETRA`, wstawki boczne do 1,36. Kołnierz 3D i opaska liczą się SAME z siatki (koszulka+skóra,
wagi kości) — przeniosą się na nowe ciało bez zmian. Jeśli nowe ciało zmieni wzrost/proporcje w pozie spoczynkowej, sesja 5
zgłasza to agentowi 4K: stałe zostaną przeliczone z nowej siatki (te same strażniki parytetu 79/83: kołnierz bez szpary 360°,
brzeg gładki, opaska bez szpary, lajkry nigdy spod spodenek). Najprościej: nowe ciało w tej samej pozie spoczynkowej i skali
(wzrost modelu ~1,80 m, szyja ~1,60 m) — wtedy strój pasuje 1:1.
