# Architektura nowego meczu 3D (sesja 4)

Cel: mecz rozgrywany w 3D z tą samą mechaniką, płynnością i poziomem realizacji co w filmach wzorcowych gracza
(`docs/FILMY_WZORCOWE.md`), ale z naszym wyglądem. Plan prac krok po kroku: `docs/PLAN_MECZ3D.md` (44 kroki, etapy A–H).
Model i tekstury postaci 4K robi osobny agent (`docs/PLAN_POSTAC_4K.md`). Ta sesja odpowiada za ruch, fizykę, kamerę, AI,
realizację TV i narzędzia.

## 1. Zasada jednego organizmu

```
 engine/meczNaZywo.krokMinuty ──► MeczLive (sekwencja akcji, statystyki, kartki, blok drużyn)    ← JEDYNE źródło wyniku
          │                                    (ziarno meczu P43; ten sam model co mecze tła i symulator sezonu)
          ▼
 ui/mecz3d/most.ts ──► WejscieMinuty (sekwencja, przyrost statystyk, kartki, blok, posiadanie, zmiany)
          │
          ▼
 ui/mecz3d/rdzen/odgrywacz.ts  ◄── ui/three/mechanika/plan.ts (wspólny plan zagrań: rodzaj, wynik strzału, faule, kartki)
   ├─ rdzen/pilka.ts   fizyka piłki (opór z kryzysem oporu, Magnus, kozioł z tarciem, toczenie, słupki, siatka)
   ├─ rdzen/ciala.ts   ciała zawodników (masa, bezwładność, skręt, zderzenia bark w bark)
   ├─ rdzen/ai.ts      AI bez piłki (kształt, linia obrony, pressing, wolne pole, wbieganie, bramkarz)
   └─ zdarzenia 3D ──► reżyser TV, powtórki, napisy, dźwięk, komentarz (szyna zdarzeń)
          │
          ▼
 scena (three.js: WebGPU → WebGL2) + HUD (React Native Web)        scripts/mecz3d/laboratorium.ts (bez grafiki)
```

* **Wynik meczu rozstrzyga wyłącznie silnik** (`mecz.ts` w tle, `meczNaZywo.ts` na żywo). 3D rozgrywa go fizyką i AI:
  zagrania są celowane metodą strzałów (ten sam model fizyki), więc piłka trafia tam, gdzie chce silnik, ale leci jak piłka.
  Dzięki temu gole, kartki i stałe fragmenty w meczu granym i symulowanym są z definicji te same na każdym szczeblu,
  a wszystkie 4 kariery (menedżer symulowany/grany, zawodnik symulowany/grany) używają jednego kodu.
* **Gracz wpływa na mecz przez istniejące, skalibrowane decyzje silnika** (`silnikSymulacja/decyzje.ts`: „mecz z oczu
  zawodnika”, `wybierzDecyzje`). Przycisk w 3D (podanie, strzał, drybling, odbiór, pressing, strona karnego) = decyzja
  silnika w kluczowym momencie. Ruch joystickiem steruje ciałem zawodnika w fizyce (pozycja, bieg, sprint), a punkt przyjęcia
  podania przesuwa się do sterowanego zawodnika w granicach modelu. Rozstrzygnięcie zostaje w silniku, więc parytet
  z symulacją jest mierzalny (laboratorium + sekcje 140–143 parytetu trybów).
* **Determinizm**: rdzeń 3D nie woła `Math.random`. Losowość pochodzi z `rdzen/los.ts` (mulberry32 z ziarna meczu,
  połowy i minuty). Krok fizyki używa tylko + − × ÷ i √, bez funkcji przestępnych, więc wynik kroku jest taki sam
  w Safari, Chrome i Node.
* **Przepisy (IFAB)** liczy `engine/przepisyIfab` (osobny agent). 3D ich nie zmienia, tylko pokazuje ich skutki
  (spalony z linią, rzut wolny z murem w 9,15 m, karny).

## 2. Tryby czasu

| tryb | minuta silnika | gdzie | po co |
|---|---|---|---|
| `pelny` | 60 s gry; przed akcją z sekwencji drużyny rozgrywają piłkę podaniami obiegowymi (podział wg posiadania z silnika), przerwy trwają realnie | laboratorium | statystyki „na 90 minut” do porównania z oficjalnymi |
| `skrot` | tylko akcja z sekwencji (+ ≤ 1 podanie obiegowe), krótkie przerwy | mecz z grą, skrót meczu | zegar przyspieszony, jak w filmach wzorcowych |

## 3. Renderowanie: WebGPU z powrotem do WebGL2

* Jedna fabryka: `ui/three/renderer/utworzRenderer.ts` (istnieje). WebGPU w Safari iOS 26+ i Chrome, w pozostałych
  przypadkach WebGL2. Przejście następuje przy każdej awarii i przy własnym GLSL bez portu TSL.
* Nowa scena meczu używa tylko materiałów z portem TSL (`renderer/portyTSL.ts`, `portyPostaci.ts`), więc ten sam kod
  działa w obu trybach.
* Regulator jakości (`ui/mecz3d/wydajnosc.ts`):
  * profile: iPhone 17 Pro Max „4K” 60 kl./s, iPhone, Android, słaby telefon (30 kl./s), komputer;
  * zejście w dół najpierw rozdzielczością (krok 5%), potem szczeblami (cienie, tłum, trawa 3D, blask, głębia ostrości,
    rozmiar tekstur);
  * histereza: w dół po 1 s przekroczenia budżetu, w górę po 4 s zapasu;
  * limit pamięci tekstur na szczebel, bo Safari jest wrażliwe na pamięć;
  * tekstury KTX2/Basis ładowane w wariancie szczebla (zestaw tekstur dostarcza agent 4K).
* Licznik klatek: `renderer/licznikFps.ts` (Ustawienia → Grafika → „Licznik klatek”) z dopiskiem sceny:
  profil, szczebel i skala.

## 4. Fizyka: decyzja „Rapier czy własny rdzeń” (KROK 0, pomiar 22.12.2026)

Pomiar w tym kontenerze (Node 22): 22 kapsuły zawodników + piłka z CCD, krok 1/60 s.

| | krok fizyki | pełny mecz (90 min, 60 Hz) | paczka |
|---|---|---|---|
| `@dimforge/rapier3d-compat` 0.21 (Apache-2.0) | 0,089 ms | 29 s | 4,3 MB JS z WASM (1,66 MB gzip) |
| `@dimforge/rapier3d-deterministic-compat` 0,21 | 0,107–0,127 ms | 35–41 s | j.w. |
| własny rdzeń (`rdzen/pilka.ts` + `rdzen/ciala.ts` + AI) | ok. 0,013 ms (z AI i odgrywaczem) | 1,9–3,4 s | ok. 25 kB |

**Decyzja (pierwotna, pomiar): własny, deterministyczny rdzeń.** **Zmieniona przez D7 (WSPOLNE_ZASADY §8):** Rapier ma być
pobrany i faktycznie użyty — podział: rdzeń wyniku (piłka z aerodynamiką, ciała na płaszczyźnie, AI, laboratorium) zostaje
własny i deterministyczny; **Rapier (`@dimforge/rapier3d-deterministic-compat`, Apache-2.0) w scenie** do fizyki ciała przy
kontakcie: aktywny ragdoll mieszany z animacją (wślizg, upadek, bark w bark, walka w powietrzu), kolizje kończyn z piłką
w zbliżeniach, chorągiewki i siatka. Rapier nie zmienia przebiegu (pozycje ciał i piłki z rdzenia są celem ragdolla), więc
parytet z silnikiem i laboratorium zostają nietknięte. Uzasadnienie pierwotnego podziału:

* Laboratorium ma rozgrywać tysiące meczów. Z Rapierem 1000 meczów to ok. 10 godzin, z własnym rdzeniem kilkadziesiąt minut.
* Aerodynamikę piłki (opór, Magnus) i tak trzeba liczyć ręcznie: Rapier nie ma sił aerodynamicznych.
* Kolizje w meczu to proste bryły: koła ciał na płaszczyźnie, walce słupków i poprzeczki, prostopadłościan siatki.
* Paczka i pamięć Safari: WASM z kodem JS to +1,7 MB pobierania i asynchroniczny start.
* Determinizm międzyplatformowy: rdzeń bez funkcji przestępnych jest bitowo powtarzalny. Rapier zapewnia to tylko w wariancie
  deterministycznym, wolniejszym o 20–40%.

Rapier zostaje opcją dla efektów czysto wizualnych, które nie wpływają na przebieg: bezwładność ciała przy upadku,
chorągiewki, siatka. Mogą trafić do sceny przez adapter, jeśli zajdzie potrzeba.

Model rdzenia:

* **Piłka:** grawitacja, opór ½ρC_dAv² z przejściem C_d 0,47 → 0,27 (kryzys oporu ok. 11 m/s), siła nośna Magnusa
  ½ρC_LAv² z C_L = min(0,35; 1,05·S), S = rω/v. Do tego wygasanie rotacji 4%/s, kozioł z restytucją murawy i impulsem
  tarcia, który sprzęga rotację z poślizgiem (powłoka, I = ⅔mR²), opór toczenia, wiatr. Słupki i poprzeczka to walce
  o średnicy 12 cm, siatka pochłania energię.
* **Celowanie:** metoda strzałów, która dobiera prędkość startową tak, żeby po czasie T piłka była w celu z silnika.
  Przy strzale ze znaną prędkością dobiera też czas.
* **Ciała:**
  * masa z budowy ciała (`engine/budowaGra`), prędkość maksymalna 7,2–9,7 m/s i przyspieszenie 3,4–5,6 m/s² z atrybutów
    (szybkość, przyspieszenie);
  * przy pełnej prędkości przyspieszenie maleje, a skręt ograniczają przyspieszenie boczne i zwinność, więc promień skrętu
    wynosi v²/a;
  * zderzenia: impuls ważony masą × krzepą (siła, równowaga), restytucja 0,15;
  * zmęczenie obniża prędkość i przyspieszenie.
* **AI bez piłki:**
  * blok z silnika (`silnikSymulacja/blok`: linia obrony, pressing, kompaktowość, szerokość);
  * wspólna linia obrony: cofanie, wyjście za akcją, linia spalonego;
  * doskok najbliższego zawodnika i krycie linii podania przez drugiego;
  * wolne pole z próbek wokół slotu (odległość od rywali, czyli przybliżona „kontrola boiska”);
  * napastnicy wbiegają za linię obrony z zapasem 0,6 m na spalonego;
  * bramkarz na łuku między piłką a bramką;
  * drobne korekty ustawienia między akcjami.

## 4a. Warstwa TOP (D4) — fundament od razu pod najwyższy poziom (profil iPhone 17 Pro Max; słabsze telefony automatycznie niżej)

| element | jak | stan |
|---|---|---|
| tłum na GPU (tysiące animowanych kibiców) | WebGPU compute: pozycje/fazy w buforze, animacja wierzchołków w shaderze, reakcje (gol, och, doping) jako parametry bufora; WebGL2: instancje z teksturą animacji | plan (moduły kibiców — właściciel sesja 5 LOD tłumu; scena przekazuje reakcje) |
| trawa źdźbłami przy kamerze | WebGPU compute: źdźbła w kafelkach przy kamerze (LOD odległości), zgniatanie przez stopy/piłkę z rdzenia | plan |
| tkanina koszulek, siatka bramki | siatka: sprężyny (Verlet) na GPU, uderzenie piłki z rdzenia (wybrzuszenie 0,3–0,6 m, drganie 0,5–1 s — FILMY_ANALIZA §4); tkanina: we współpracy z agentem 4K (jego stroje) | plan |
| cząstki piłki (woda, śnieg, trawa) | emiter na zdarzeniach rdzenia (kozioł, kopnięcie) | plan |
| animacja fizyczna | aktywny ragdoll w Rapierze mieszany z motion matchingiem + IK stóp | potok ruchu w toku (§5) |
| obraz | dwa profile postprocessingu (FILMY_ANALIZA §5): kadr główny jasny bez DoF; zbliżenia „kino” (DoF, bloom, głęboka czerń); TAA + skalowanie rozdzielczości (regulator) dla 60 kl./s; IBL; światło objętościowe jupiterów nocą; SSGI/AO z pominięciem materiałów przezroczystych (GTAO three.js wyłączone — siatki bramek jako pełne płyty) | częściowo: tonemapping PBR Neutral, IBL (PMREM), cienie PCF 4096, bloom, cienie kontaktowe |
| AI | decyzje w kontekście (wolne pole, pressing, blok) z taktyki silnika (sesja 6) — bez własnej kopii taktyki | rdzeń AI czyta blok z silnika |
| reżyser | ujęcia i montaż wg FILMY_ANALIZA §1 (Gra B), powtórki z kilku kamer | kamera główna Gry B zrobiona; montaż gola/powtórki w etapie D |

## 4b. Powtórki w 4K (D11) — w meczu i „Zobacz w 3D” po meczu

* **W meczu:** pierścień klatek rdzenia (pozycje i kierunki 22 ciał, piłka z rotacją, pozy z motion matchingu) co 1/30 s
  za ostatnie 25 s — powtórka renderuje te klatki pełną sceną 4K z kamer reżysera (z boku wysoko, nisko przy słupku / za bramką,
  szeroki stadion), zwolnienie 0,5–0,6× przez interpolację klatek (rytm wg FILMY_ANALIZA §1.5: 3,6 s + 1,8 s).
* **Po meczu (przewijanie do dowolnej minuty):** rdzeń jest deterministyczny z ziarna minuty (rdzen/los.ts), a wejście minuty
  to zapis silnika (sekwencja, przyrost statystyk, kartki, blok). Z `powtorkaMeczu(idMeczu) → {ziarno, zdarzenia, tory}`
  (agent statystyk) odgrywacz odtwarza mecz bez grafiki do minuty M (tryb skrótu ≈ 2 s na cały mecz), a potem scena renderuje
  minutę M w 4K z kamerami TV. Migawka stanu odgrywacza na początku każdej minuty (ciała, piłka: ok. 1 kB/min) skraca
  przewijanie do jednej minuty. Tory z silnika (per-minute) są celem kontrolnym — rozjazd > 1 m zgłaszany jako błąd determinizmu.

## 4c. Powłoka meczu — zawsze poziomo (D10, WSPOLNE_ZASADY §7)

`ui/mecz3d/PowlokaPozioma.tsx`:
* ekran poziomy → zwykły układ poziomy;
* ekran pionowy → scena i HUD w układzie poziomym obróconym o 90° (iPhone: Safari/PWA nie blokuje orientacji);
  dotyk gałki przeliczany do obróconego układu, przyciski trafiane przez przeglądarkę;
* Android: pełny ekran + `screen.orientation.lock("landscape")` przy pierwszym dotknięciu, odblokowanie po meczu;
* bezpieczne marginesy (Dynamic Island, pasek home) przekazywane HUD-owi; podpowiedź „Obróć telefon” tylko przy pierwszym meczu;
* test: zrzuty iPhone 17 Pro Max poziomo i pionowo-obrócone + automatyczna kontrola, że żaden element HUD nie wychodzi poza kadr.

## 5. Ruch postaci: biblioteki mocap (KROK 0 — licencje)

Gracz niczego nie nagrywa. Dozwolone są tylko biblioteki, których licencja pozwala na użycie w grze, także darmowej, ale
bez klauzuli „non-commercial” i bez Mixamo. Stan sprawdzony 22.12.2026:

| biblioteka | licencja | w grze | przypisanie | co z niej bierzemy |
|---|---|---|---|---|
| CMU Graphics Lab Motion Capture Database | własne zezwolenie CMU: „free for use in research and commercial projects”; obecne FAQ: „You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form” | **TAK** (bez odsprzedaży surowych danych) | prośba (podziękowanie w README) | bieg i trucht (09_01–11, 16_35–57, 35_17–26, 143_01–04), start/stop (104_06–10), skoki (143_05–09), upadki (90_16, 90_18), kopnięcia piłki (10_01–03, 10_05, 10_06, 11_01), chód tyłem i bokiem (69_34–55, 143_39–40) |
| konwersja BVH CMU (B. Hahne / cgspeed; lustra GitHub una-dinosauria, meshula) | „no additional restrictions” | **TAK** | jak CMU | ten sam materiał w BVH 120 kl./s |
| ACCAD Open Motion Project (Ohio State) | CC BY 3.0 | **TAK** | **wymagane** | bieg i sprint, zwroty |
| 100STYLE (Ian Mason) | CC BY 4.0 | **TAK** | **wymagane** („The 100STYLE Dataset – Ian Mason”) | style biegu, chód, przejścia, podskoki |
| Quaternius Universal Animation Library 1/2 | CC0 | **TAK** | brak | lokomocja w 8 kierunkach, gesty (animacja ręczna, nie mocap) |
| Rokoko — darmowe zasoby | deklaracja Rokoko: „any … game … including for commercial use” | tak, ale tekst licencji jest za rejestracją | — | **nie używamy**, dopóki nie ma pełnego tekstu licencji |
| HDM05 | CC BY-SA 3.0 (wg opisu strony; strona zwracała 403) | ryzyko: ShareAlike obejmuje animacje pochodne | — | **nie używamy** |
| Truebones (darmowe paczki) | „royalty free” (pełnego tekstu nie przeczytano) | niepewne | — | **nie używamy**; paczka „Mixamo conversion” zakazana |
| Bandai Namco Research Motiondataset 1/2 | CC BY-NC 4.0 | **NIE** | — | — |
| Ubisoft LAFAN1 | CC BY-NC-ND 4.0 | **NIE** | — | — |
| AMASS | licencja MPI, tylko niekomercyjna | **NIE** | — | — |
| SFU Mocap, Motorica, KIT | tylko do badań / brak licencji danych | **NIE** | — | — |
| CMU w FBX z 4TU.ResearchData | CC BY-NC 4.0 (sama konwersja) | **NIE** | — | bierzemy BVH, nie FBX z 4TU |
| Mixamo | decyzja gracza | **NIE** | — | — |

Ruchy piłkarskie, których nie ma w dozwolonych bibliotekach, robimy sami w Blenderze bez okna (`bpy`, skrypty w repozytorium):
prowadzenie piłki, przyjęcie, strzał podbiciem i wewnętrzną częścią, wślizg, główka, cieszynki (salto, wślizg na kolanach,
„gwiazda”), wyrzut z autu, interwencje bramkarza. Źródła: `docs/ATRYBUCJE_RUCHU.md` (powstanie razem z potokiem ruchu).

Potok ruchu (etap 4):

1. Wczytanie BVH (CMU, ACCAD, 100STYLE) i przeniesienie ruchu na nasz szkielet (rig z `pilkarzModel`, API agenta 4K):
   kąty względne, korekta proporcji kości, wysokość bioder z budowy ciała.
2. Kompresja klipów do naszego formatu: kwaterniony 16-bitowe, 30 kl./s, ścieżka bioder osobno.
3. **Motion matching:**
   * cechy: pozycje i prędkości stóp, prędkość bioder, 3 punkty przyszłej trajektorii (0,33 / 0,66 / 1 s) z ciała w rdzeniu
     fizyki;
   * wybór klatki co 0,1 s, przejście inercjalne (inertialization) zamiast przenikania.
4. **IK stóp:**
   * analityczne IK dwóch kości;
   * blokada stopy w fazie podparcia, wykrywana z wysokości i prędkości stopy w klipie;
   * kontrola poślizgu stóp w laboratorium (cm na krok);
   * przechył ciała w zakręcie z przyspieszenia bocznego, czyli ciężar ciała.
5. Kontakt z piłką: zdarzenie „kopnięcie” z odgrywacza ma czas przygotowania (zamach), a motion matching dobiera klip
   z kontaktem stopy w tej chwili.

## 6. Realizacja TV i interfejs meczu

* **Reżyser (wg pomiarów Gry B, `docs/FILMY_ANALIZA.md` §1, gałąź claude/wspolne-zasady):**
  * kamera główna z boku: ok. 40 m nad murawą, ok. 95 m za linią boczną, długi obiektyw (poziomy FOV 15,5°, pionowy 7–8°
    w kadrze 2,18:1), stały zoom, panorama za piłką z wygładzaniem τ = 0,35 s;
  * przy polu karnym kamera przestaje gonić piłkę: bramka zostaje w ok. 75% szerokości kadru; w otwartej grze bez cięć;
  * ujęcie zza bramki (3–4 m nad ziemią, 6–10 m za linią) tylko wymuszone (rzut od bramki, powtórki);
  * zbliżenia po zdarzeniach;
  * powtórka z bufora klatek rdzenia (pozycje ciał i piłki co 1/30 s) z 3–4 ujęć: z boku, szeroko, zza bramki, piłka
    w siatce;
  * powtórka spalonego z szarą częścią boiska za linią z `MeczLive.spalonyTeraz`;
  * licznik prędkości strzału w km/h z prędkości startowej piłki.
* **Interfejs (React Native Web nad płótnem):**
  * tabelka wyniku (herby, 3-literowe skróty, zegar, czerwone „+N”) i napisy pod nią;
  * joystick po lewej, 3 przyciski kontekstowe po prawej;
  * znacznik sterowanego zawodnika;
  * mini-mapa z podpisem stylu gry.
* Napisy po polsku, nasze plansze, fikcyjni sponsorzy. Niczego nie kopiujemy z gry z filmów.

## 7. Narzędzia

* `scripts/mecz3d/laboratorium.ts`:
  * N meczów przez silnik i rdzeń 3D;
  * tabela metryk z oficjalnymi wzorcami (Ekstraklasa 2024/25, MŚ FIFA 2022, LM UEFA 2023/24);
  * testy nawierzchni FIFA;
  * parytet z silnikiem.
* `scripts/mecz3d/kontrole.ts`: kontrole wołane przez parytet trybów (sekcje 140–159).
* Zrzuty i sekwencje klatek etapów: `scripts/regresja/zrzuty_sesja4/`.

## 8. Źródła stałych

* IFAB, Laws of the Game:
  * Przepis 1 (boisko, bramka 7,32 × 2,44 m, słupki do 12 cm, pole karne 16,5 m, punkt karny 11 m, koło 9,15 m);
  * Przepis 2 (piłka: obwód 68–70 cm, masa 410–450 g, ciśnienie 0,6–1,1 atm): https://www.theifab.com/laws/latest/the-ball/
* FIFA Quality Programme for Football Turf:
  * Test Manual I i II (2024) oraz Handbook of Requirements (2015);
  * odbicie piłki z 2 m: 0,60–1,00 m (Quality) / 0,60–0,85 m (Quality Pro);
  * toczenie z rampy 45° z 1 m: 4–10 m / 4–8 m.
* FIFA Quality Programme for Footballs, Testing Manual 2018: odbicie piłki od stali z 2 m 125–155 cm (Quality), masa
  i obwód.
* Aerodynamika piłki:
  * J. E. Goff, M. J. Carré, „Trajectory analysis of a soccer ball”, Am. J. Phys. 77 (2009);
  * T. Asai i in., „Fundamental aerodynamics of the soccer ball”, Sports Engineering 10 (2007).
* Kozioł piłki: R. Cross, „Grip-slip behavior of a bouncing ball”, Am. J. Phys. 70 (2002).
* Ruch zawodników:
  * FIFA Training Centre, raporty pomeczowe MŚ 2022 (TRACAB): prędkość maksymalna 31,3 km/h średnio, 35,7 km/h najwyżej;
  * UEFA LM 2023/24, raport techniczny: najwyżej 37,6 km/h.
* Prędkość strzału: brak oficjalnych pomiarów meczowych. Górną granicę wyznaczają testy maksymalnego uderzenia podbiciem:
  Sporis i in., JSSM 2007 (104–112 km/h) i Rađa i in., PLoS One 2019 (111 km/h).

Wartości oznaczone w kodzie **MODEL** to parametry modelu gry. Laboratorium kalibruje je do powyższych wzorców, a opisy są
w `scripts/mecz3d/README.md`.

## Siatka bramki — fizyka (sesja 4)

- **Rdzeń** (`rdzen/pilka.ts::siatka`): sprężyna z tłumieniem prostopadle do 4 ścian (tył, boki, dach), od środka i od zewnątrz
  (boczna siatka, dach, piłka zza bramki); przy ramie sztywniej. ω = 16 rad/s, ζ = 0,9 (MODEL, zmierzone): worek ok. 0,75 m przy
  30 m/s, 0,47 m przy 20 m/s, odbicie ok. 15%. Gol liczy się na linii bramkowej — parytet bez zmian (kontrole 140–143).
- **Tkanina** (`ui/three/siatkaTkanina.ts`, wspólna dla każdej bramki z `siatkaNaBramke`): węzły (Verlet) i linki (więzy tylko na
  rozciąganie, bez ścinania), przypięcia jak w prawdziwym zawieszeniu (słupki, poprzeczka, ziemia, tylna rura i wysięgniki przy
  „box”; „chmurka” luźna), zderzenie jednostronne z piłką wzdłuż normalnej ściany (bez przelatywania), kapsuły zawodników,
  wiatr z porywem (fala trójkątna). Stały krok 1/120 s → ten sam tor piłki = ten sam ruch siatki (powtórki). LOD: 4K 0,16 m /
  4 iteracje … słaby telefon 0,42 m / 2 iteracje — nigdy wyłączona. Koszt (Node, 4K): ok. 0,3 ms na krok, śpi z dala od piłki.
- **Liczby i źródła**: oczko 120 mm — karty produktów siatek 7,32 × 2,44 m (allzweck.de: „120 mm square”; skor.nl: „12cm mesh”);
  linka 3/4/5 mm, najczęściej 4 mm (te same karty); głębokość 2,0 m góra / 2,0 m dół (skor.nl: „7.32x2.44x2-2m”), = BRAMKA.glebokosc.
  Przepis 1 (IFAB): siatki przymocowane do bramki i ziemi za bramką, odpowiednio podparte. **Luka**: EN 748 (bramki) — wartości
  dla siatki za płatnym tekstem normy; FIFA Quality Programme — brak liczb dla siatki. Oczko i linkę rysuje tekstura
  (`siatkaBramki.teksturaSiatki`), siatka cząstek jest rzadsza (MODEL).
