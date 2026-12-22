# PLAN — nowa postać 4K (twarz, ciało, ruch) — od twarzy do stóp

Status: **PLAN** (2.1.18). W tej łatce nie wdrażamy go, tylko zapisujemy. Wymóg gracza: „cały model ciała i twarzy budujemy od nowa, w 4K”. Obecna grafika postaci jest „do wywalenia całkowicie”, a postać ma się „naturalnie poruszać”.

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

**Źródła animacji**:
1. **nasze nagrania/klucze w Blenderze** (studio_ruchu): klucze ręczne i proceduralne generatory (bieg z parametrów kroku);
2. biblioteki **CC0** z licencją sprawdzaną przy każdym pliku (np. zestawy mocap udostępnione jako CC0);
3. **bez Mixamo** i bez mocapów o licencji niepozwalającej na redystrybucję.
Każdy klip ma wpis w `docs/ATRYBUCJE_ANIMACJE.md`: źródło, licencja, autor, zmiany.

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
