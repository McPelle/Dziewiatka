# Raport sesji 4 — nowy mecz 3D

## Status D1–D16 (WSPOLNE_ZASADY §8) i zgodność z WSPOLNE_ZASADY — stan na 22.12, po poprawkach
| D | dotyczy | stan |
|---|---|---|
| D1 4K | tak | profil 4K (bufor do 3840×2160, cienie 4096, anizotropia ×16, IBL, bloom), HUD wektorowy; **do poprawy u właścicieli**: tekstury stadionu/trybun |
| D2 postać | nie (sesja 5) | scena używa dziś stworzPostac/pilkarzModel; przejście na API sesji 5, gdy będzie |
| D3 Gra B | tak | **poprawione**: kamera główna wg FILMY_ANALIZA §1.1 (ok. 40 m, ok. 95 m za linią, poziomy FOV 15,5°, τ 0,35 s, stop przy polu karnym); własny wygląd |
| D4 TOP | tak | fundament i plan warstwy TOP w ARCHITEKTURA §4a; częściowo zrobione (rdzeń, IBL, bloom, cienie kontaktowe) |
| D5 kanciastość | tak | **poprawione**: czarna płyta na siatce bramki (GTAO wyłączone); **do poprawy u właścicieli**: schodkowe trybuny (stadion3d/trybuny3d) — zgłoszone |
| D6 | tak | zgodne |
| D7 narzędzia | tak | CMU BVH pobrane i użyte; Rapier zmierzony → **do poprawy**: Rapier w scenie do aktywnego ragdolla (ARCHITEKTURA §4) — następny krok |
| D8, D9 | nie | stroje i wygląd tylko przez API (agent 4K, DNA) |
| D10 poziomo | tak | **poprawione**: PowlokaPozioma (obrót 90° w pionie, blokada na Androidzie, marginesy bezpieczne, dotyk gałki w obróconym układzie); kontrola kadru OK w 3 układach |
| D11 powtórki 4K | tak | zaprojektowane (ARCHITEKTURA §4b: pierścień klatek + deterministyczne przewijanie do minuty); realizacja w etapie D |
| D12 | tak | zgodne; wymiary bramki/linii ze wspólnej stałej IFAB (`ui/three/liniiBoiska.ts`) — przepisyIfab nie wystawia wymiarów (zgłoszone) |
| D13 | tak | zgodne (parytet 140–143 w obu karierach) |
| D14 | tak | w toku (plan 44 kroków) |
| D15/D16 | tak | zrzuty sprawdzone przed wysłaniem; porównanie z liczbami W1/W2 z FILMY_ANALIZA (nagrania są lokalnie u sesji głównej — porównanie obok siebie poprosiłem) |

Zgodność z WSPOLNE_ZASADY: OK / odstępstwa: Rapier jeszcze nie w scenie (D7); porównanie obok siebie z nagraniami W1–W20 robi sesja główna (nie mam nagrań); trybuny stadionu kanciaste (moduł spoza sesji 4).

**Znalezione u innych:** silnik na żywo względem Ekstraklasy 2024/25 — strzały celne 11,1 vs 8,78, żółte 5,03 vs 3,84, czerwone 0,34 vs 0,17 na mecz;
trybuny `stadion3d`/`trybuny3d` schodkowo-kanciaste w kadrze TV (D5); `przepisyIfab` bez wymiarów boiska/bramki/piłki (D12).


Gałąź: `claude/sesja4-mecz`. Architektura: `docs/ARCHITEKTURA_MECZ3D.md`. Laboratorium: `scripts/mecz3d/README.md`.
Zrzuty etapów: `scripts/regresja/zrzuty_sesja4/`.

## Etap 0: KROK 0 (licencje ruchu) i plan architektury

**Zrobione**
- Sprawdzone licencje 15 bibliotek mocap i ich konwersji. Tabela z cytatami jest w `docs/ARCHITEKTURA_MECZ3D.md` (sekcja 5).
- Do użycia: CMU (z konwersją BVH Hahne/cgspeed), ACCAD (CC BY 3.0), 100STYLE (CC BY 4.0), Quaternius (CC0).
- Odrzucone: Bandai Namco i CMU-FBX z 4TU (CC BY-NC), LAFAN1 (CC BY-NC-ND), AMASS, SFU, Motorica, KIT, Mixamo. HDM05 odpada
  z powodu ryzyka ShareAlike, Truebones i Rokoko z powodu niepełnego tekstu licencji.
- Pomiar Rapiera i decyzja o własnym rdzeniu fizyki. Liczby: Rapier 0,09–0,13 ms na krok, 29–41 s na mecz, 1,66 MB gzip.
  Własny rdzeń: ok. 0,013 ms na krok (z AI), 2–4 s na mecz.
- Plan architektury: jeden organizm (wynik z silnika, 3D go rozgrywa), tryby czasu, WebGPU z powrotem do WebGL2, regulator
  jakości, potok ruchu (retarget, motion matching, IK stóp).

**Źródła**
- Strony licencji: CMU (cytat FAQ za 4TU i README konwersji), accad.osu.edu, ianxmason.com/100style, quaternius.com,
  GitHub Bandai Namco i Ubisoft, amass.is.tue.mpg.de, mocap.cs.sfu.ca.
- Wymiary boiska i piłki: IFAB, Przepisy 1 i 2.

**Co jest modelem**
- Wybór biblioteki. Klipy CMU, które pasują do piłki nożnej, wskazano na podstawie indeksu konwersji.

**Ryzyka**
- Strona CMU (mocap.cs.cmu.edu) w czasie sesji nie odpowiadała (503). Cytat FAQ pochodzi z kopii 4TU, więc trzeba go
  potwierdzić, gdy strona wróci.
- HDM05 zwracało 403.

## Etap 1: rdzeń 3D, laboratorium i licznik klatek

**Zrobione**
- `src/ui/mecz3d/rdzen/`:
  - `pilka.ts`: fizyka piłki (opór z kryzysem oporu, Magnus, kozioł z tarciem i rotacją, toczenie, słupki, poprzeczka,
    siatka, wiatr) i celowanie metodą strzałów;
  - `ciala.ts`: masa, przyspieszenie, skręt, zderzenia bark w bark, zmęczenie, sprinty;
  - `ai.ts`: kształt drużyny z bloku silnika, linia obrony, pressing z asekuracją linii podania, wolne pole, wbieganie bez
    spalonego, bramkarz;
  - `odgrywacz.ts`: minuta silnika rozgrywana w czasie rzeczywistym. Plan zagrań pochodzi ze wspólnego `mechanika/plan.ts`.
    Do tego podania obiegowe wg posiadania z silnika, przechwyty, stałe fragmenty, zmiany i czerwone kartki, gwarancja gola
    z silnika;
  - `los.ts`: losowanie z ziarna meczu, bez `Math.random`.
- `src/ui/mecz3d/most.ts`: silnik ↔ 3D, ten sam w scenie i w laboratorium.
- `src/ui/mecz3d/wydajnosc.ts`: profile (iPhone 17 Pro Max 4K 60 kl./s, iPhone, Android, słaby telefon, komputer)
  i płynny regulator jakości (najpierw rozdzielczość krokiem 5%, potem szczeble, z histerezą).
- Licznik klatek (`renderer/licznikFps.ts`, minimalny hak `ustawDopisekFps`) pokazuje profil, szczebel i skalę.
- `scripts/mecz3d/laboratorium.ts` (N meczów, wzorce, parytet, testy nawierzchni FIFA), `scripts/mecz3d/kontrole.ts`,
  sekcje 140–143 parytetu trybów, wpisy w `regresja/wszystkie.sh` i `MAPA.md` (2.1.20).

**Wynik laboratorium: 200 meczów Ekstraklasy, tryb pełny, ziarno 42**

| metryka | gra | wzorzec | status | źródło |
|---|---|---|---|---|
| dystans zawodnika z pola [km] | 10,64 | 10,43 ± 1 | OK | FIFA MŚ 2022 |
| dystans > 20 km/h [m] | 874 | 900 ± 300 | OK | FIFA MŚ 2022 |
| sprinty > 25 km/h | 42,7 | 48 ± 16 | OK | FIFA MŚ 2022 |
| prędkość maks. (średnia) [km/h] | 31,4 | 31,3 ± 2 | OK | FIFA MŚ 2022 |
| najwyższa prędkość [km/h] | 36,3 | ≤ 37,6 | OK | UEFA LM 2023/24 |
| podania / mecz | 932 | 814 ± 160 | OK | Ekstraklasa 2024/25 |
| celność podań [%] | 81,1 | 80,3 ± 5 | OK | Ekstraklasa 2024/25 |
| strzał p95 [km/h] | 111,5 | ≤ 112,2 | OK | testy (Sporis 2007, Rađa 2019) |
| odbicie z 2 m (naturalna / sztuczna) [m] | 0,71 / 0,81 | 0,60–1,00 | OK | FIFA Quality Turf |
| toczenie z rampy 1 m [m] | 6,5 / 7,3 | 4–10 | OK | FIFA Quality Turf |
| gole / strzały / rożne / spalone / karne | 2,85 / 27,7 / 11,1 / 3,3 / 0,33 | 2,75 / 27,7 / 10 / 3 / 0,31 | OK | Ekstraklasa 2024/25 |
| **parytet 3D z silnikiem** | gole i strzały zgodne w każdej minucie po poprawce (wcześniej 2 minuty na ok. 19 000), posiadanie ±2 pkt, 0 zawieszeń | — | OK | — |

**Odchylenia, które należą do silnika meczu.** Rdzeń 3D pokazuje je 1:1. Nie zmieniałem ich, bo kalibracja silnika jest wspólna.
Zgłaszam do koordynatora.

| metryka | silnik na żywo | Ekstraklasa 2024/25 |
|---|---|---|
| strzały celne / mecz | 11,1 | 8,78 |
| żółte kartki / mecz | 5,03 | 3,84 |
| czerwone kartki / mecz | 0,34 | 0,17 |
| mecze z posiadaniem > 60% | 24,5% | 56% (MŚ FIFA, bez czasu „w walce”). Ekstraklasa podaje tylko średnie drużyn 40–59%, więc wzorzec jest umowny |

**Co jest modelem**
- Opór toczenia i restytucja murawy (w normach FIFA).
- C_d i C_L (kształt z literatury).
- Mapowanie atrybutów na prędkość i przyspieszenie.
- Progi tempa AI.
- Skala prędkości strzału (34 m/s z silnika ↦ 112 km/h).
- Udział piłki w grze 60% i czasy przerw.
- Zasięg przyjęcia.

Wszystkie są opisane w `scripts/mecz3d/README.md`.

**Ryzyka**
- Brak oficjalnych pomiarów prędkości strzałów w meczach. Granica opiera się na testach.
- Determinizm międzyplatformowy kroku jest zapewniony (bez funkcji przestępnych). Silnik meczu losuje jednak przez
  `Math.random` z ziarnem P43. Za to odpowiada silnik.

## Etap B planu: kamera TV, sterowanie, tabelka, napisy (w toku)

**Zrobione**
- `src/ui/mecz3d/MeczGrany3D.tsx`: nowa scena na nowym fundamencie. Wynik z silnika, rozegranie w rdzeniu, stadion, bandy
  LED, kibice i postacie z istniejących modułów (postacie przez API agenta 4K), fabryka renderera WebGPU/WebGL2, regulator.
- `rdzen/rezyser.ts`:
  - kamera TV wysoko z boku z wyprzedzeniem, strefą martwą 3 m i sprężyną krytycznie tłumioną;
  - ujęcie zza bramki przy akcji pod polem karnym, z przytrzymaniem 1,5 s;
  - ujęcia wymuszone: zbliżenie, rzut wolny, rożny, karny.
- `hud/Hud.tsx`: tabelka (herby, skróty, wynik z błyskiem przy golu, zegar, czerwone „+N”), napisy pod tabelką (SPALONY,
  RZUT WOLNY, AUT, RZUT OD BRAMKI, RZUT ROŻNY, RZUT KARNY, KONIEC MECZU), mini-mapa ze stylem gry, znacznik sterowanego.
- `hud/Sterowanie.tsx`, przebudowane na prośbę gracza (22.12):
  - gałka pływająca: wychylenie do 85% to bieg z płynnym tempem, zewnętrzny pierścień to **sprint** (pierścień się zapala).
    Bez osobnego przycisku sprintu;
  - profesjonalne przyciski z ikonami na łuku pod kciukiem: główna akcja największa, przytrzymanie ładuje siłę (pierścień),
    lekkie wciśnięcie przy dotyku, płynne przejście atak/obrona;
  - atak: STRZAŁ, PODANIE, GÓRĄ, PROSTOPADŁE, ZWÓD, OSŁONA;
  - obrona: ODBIÓR, PRESSING, WŚLIZG, ZMIANA, PODWOJENIE, WYJŚCIE BR.;
  - przycisk wybiera decyzję silnika („mecz z oczu zawodnika”), a w 3D uruchamia ruch ciała: wślizg, zwód, osłona, doskok,
    podwojenie, wyjście bramkarza.
- Zrzuty 1600×1600 i arkusz sekwencji klatek (harness `scripts/mecz3d/harness.tsx`, `zrzuty.mjs`).

**Ryzyka**
- W kontenerze renderowanie jest programowe (SwiftShader), ok. 1–2 kl./s. Liczby klatek z kontenera nie mówią nic o iPhonie.
  Prawdziwy pomiar: licznik klatek na telefonie (Ustawienia → Grafika → „Licznik klatek”).
- Animacje postaci to na razie istniejące proceduralne `animuj` (bieg, strzał, parada). Motion matching i IK stóp to etap 4.

### Grafika „na maksa” (prośba gracza 22.12): szczebel 4K
- tonemapping Khronos PBR Neutral (barwy strojów i murawy bez przepaleń), miękkie cienie PCF; mapa cieni 4096 na szczeblu 4K
  (2048 wysoki, 1024 niżej), pudło cienia ciasno wokół akcji (przesuwane za kamerą) — ostre cienie zawodników;
- filtrowanie anizotropowe ×16 (murawa z pasami koszenia i bandy ostre w głębi kadru), mapa otoczenia PMREM (odbicia na strojach,
  piłce, bandach), cienie kontaktowe postaci, okluzja otoczenia GTAO na szczeblu 4K, blask reflektorów (bloom; nocą mocniej);
- oficjalna piłka rozgrywek z katalogu (wzór, barwy, wersja zimowa), pełne trybuny wg szczebla (4K: 26 tys. kibiców);
- kamera TV jak w transmisji (ok. 22 m nad murawą, ok. 36 m za linią, kąt ok. 22°), ujęcie zza bramki nad siatką z akcją w kadrze;
- sterowanie w stylu „szkło” (nasza oprawa, nie kopia gry z filmów): 3 duże przyciski główne w trójkącie (układ wzorca), akcje
  dodatkowe mniejsze; akcent czerwony w ataku, niebieski w obronie; wszystko wektorowe (ostre w 4K).
- Tekstury 4K postaci (skóra, twarze, stroje) — agent 4K; scena bierze najwyższy wariant przez jego API.

## Etap 4: potok ruchu (w toku — pierwsze pomiary)
**Zrobione**: parser BVH i kinematyka prosta (`ruch/bvh.ts`), import 17 klipów CMU (bieg, trucht ze zwrotami, start/stop, chód,
kopnięcia) do bazy cech motion matchingu (`public3d/ruch/baza-cmu.json`, 1226 klatek, 241 kB — tylko cechy, bez surowych danych CMU),
wyszukiwanie z histerezą i przejścia inercyjne (`ruch/dopasowanie.ts`), IK dwóch kości i blokada stopy (`ruch/ik.ts`), laboratorium
ruchu (`scripts/mecz3d/ruch/test_ruchu.ts`). Skala klipów sprawdzona: sprint 7,7 m/s, bieg ~4, trucht ~3, chód 1,4 m/s.
**Pierwszy pomiar (322 s, 10 zawodników)**: błąd prędkości animacji względem fizyki 1,76 m/s, 3,3 przełączenia/s, a miara poślizgu
wychodzi zawyżona (próg kontaktu stopy 13 cm łapie prawie każdą klatkę — kostka CMU jest nisko). **Wniosek**: baza jest za mała
(brak wolnego chodu, kroków w bok i tyłem, zwrotów w miejscu), a próg kontaktu trzeba liczyć z prędkości stopy i minimum wysokości
klipu. Animacji z motion matchingu NIE włączam jeszcze w scenie (zostaje dotychczasowe `animuj`), dopóki laboratorium ruchu nie
pokaże poślizgu < 3 cm na krok. Następne kroki: więcej klipów (CMU 69_xx bok/tył, 16_xx zwroty, ACCAD, 100STYLE), przeniesienie
rotacji na rig modelu (retarget z pozy T z klatki 0), kontakt stopy z prędkości.

## Tempo meczu z grą (FILMY_ANALIZA §7.1: zegar 12–15× szybciej niż czas rzeczywisty)
- Tryb skrótu gra decydujący fragment minuty silnika: od zagrania przed pierwszym zdarzeniem (strzał, faul, stały fragment,
  spalony). Minuta bez zdarzeń to jedno podanie (≤ 25 m) do zawodnika, który ma piłkę na końcu minuty. Przed wznowieniem piłka
  jest ustawiana na miejscu (piłka poza grą), bez podania przez pół boiska. Kolejni odbiorcy z sekwencji silnika wybiegają
  na swoje miejsca od startu minuty (ruch bez piłki pod podanie).
- Wynik: z 25 s gry na minutę (2,4×) do **7,3 s gry na minutę, czyli ok. 8×** (zegar stoi na przerwach). Parytet i strażniki
  bez zmian (0 błędów). **Do zrobienia: 12–15×.** Następny krok to krótsze podania przejściowe między minutami (silnik zaczyna
  minutę w innym miejscu boiska niż poprzednia; średnie podanie ma dziś 31 m).
- Tryb pełny (laboratorium) po zmianie: podania 958, celność 82%, dystans 9,8 km, bieg > 20 km/h 717 m, sprinty 35 (w normie,
  bliżej dolnych granic). Parytet 0 błędów.

## Poprawki po porównaniu obok siebie W1/W2 (sesja główna, 22.12)
- **Sterowanie 1:1 w języku projektowym Gry B, z naszymi rysunkami** (decyzja gracza):
  - 4 przyciski w romb: atak STRZAŁ, PODANIE, PROSTOPADŁE, ZWÓD; obrona PRESSING, WŚLIZG, PODWOJENIE, ZMIANA;
  - 2 dyskretne akcje dodatkowe: GÓRĄ, OSŁONA / ODBIÓR, WYJŚCIE;
  - ciemne półprzezroczyste krążki (0,56–0,62) z cienką obwódką, wektorowe piktogramy zawodnika (nasze), małe podpisy;
  - łuk akcentu na głównym przycisku, nacisk 0,94 z poświatą, pierścień siły;
  - przycisk przygasa do 0,25, gdy pod nim jest piłka albo zawodnik z piłką;
  - gałka: przezroczysty pierścień z małą gałką, sprint w strefie zewnętrznej;
  - rozmiary względem wysokości kadru, ok. 30% mniejsze niż wcześniej.
- **Tabelka** mniejsza o 25% (do czasu belki sesji 7). Mini-mapa ma 11% szerokości i jest półprzezroczysta.
- **Pierścień pod stopami** sterowanego zawodnika: gładki, 64 segmenty, z kreską kierunku.
- **Kamera:** czysta panorama wzdłuż linii bocznej, bez obrotu. Cel przesunięty ku dalszej linii, więc u góry kadru są bandy.
  Każda zmiana ujęcia poza kamerą główną to cięcie (powrót z rogu ok. 0,5 s).
- **Murawa** ustawiana wspólnym modułem (`zasoby/murawa`, wzór klubu albo pasy). Pomiar `scripts/mecz3d/kontrast_murawy.py`:
  kontrast pasów 8,5% (wzorzec 6–9%). Jasność murawy po podniesieniu ekspozycji — pomiar przy zrzutach.
- **Ustawienie do rozpoczęcia** zwarte (obrońcy ok. 22 m od linii środkowej). W kadrze głównym 16–17 zawodników (wzorzec 10–12
  przy rozegraniu, 14–16 w ataku).
- **AI:** bieg powrotny obrońców i pomocników, gdy piłka jest ≤ 35 m od własnej bramki. Laboratorium: sprinty 54 (wzorzec 48),
  > 20 km/h 1034 m (wzorzec 900), parytet 0 błędów.
- **Napis „RZUT OD BRAMKI”** pojawia się, gdy piłka minie linię końcową, a nie w chwili strzału.
- **Zrzuty porównawcze bez kibiców** (tłum: sesja 5, trybuny: sesja 7).
- **Znane:** w trybie skrótu silnik zaczyna minutę w innym miejscu niż kończy poprzednią, więc przy szybkim strzale obrona nie
  zawsze zdąży pod pole karne (bieg powrotny to poprawia). Następny krok: ciągłość akcji między minutami.
- **Hak dla komentarza** (dyscyplina futsal/plażowa do NapisyKomentarza): nowa scena jeszcze nie ma warstwy komentarza.
  Przy jej podpięciu przekażę `dyscyplina` i pole `strona` w „faul” (zgłoszenie agenta komentarza).

## Wzorzec jakości: hala sesji 3 (decyzja gracza) i AI sesji 6
- Tonemapping meczu jak w hali sesji 3 (ACES). Ekspozycja dobrana pomiarem: jasność murawy w kadrze głównym 0,51 (wzorzec
  Gry B 0,46–0,53), kontrast pasów 8,5–10% (wzorzec 6–9%). Parametr wysokości koszenia w module murawy zmniejszony o jeden
  stopień, pomiar przy następnych zrzutach.
- Hak AI zawodnika dla sesji 6 (`rdzen/hakAI.ts`, opcja `ai` odgrywacza): migawka świata (piłka, drużyny, kierunki ciał,
  kondycja, wymogi z sekwencji silnika) → intencje ruchu. Wykonanie i fizyka zostają w rdzeniu; błąd modułu nie zatrzymuje meczu.
  API taktyki sesji 6 (intencjaZMeczuNaZywo) podepnę po scaleniu ich gałęzi.

## Poprawki po ocenie W1 (sesja główna, 23.12) i profile urządzeń
- **Trawa:** korekta barwna kadru (nasycenie 0,85, lekko żółta zieleń) zamiast „neonu”. Bez plam zużycia w wariancie
  domyślnym; zużycie z klubu zostaje, gdy klub ma stan murawy. Pomiar W1: jasność 0,52 (wzorzec 0,46–0,53), pasy 8,8% (6–9%).
  Generator murawy należy do sesji 7: zgłoszone, korekty tylko parametrami modułu i postprocesem sceny.
- **Etykieta nad zawodnikiem** ok. 50% mniejsza (mała etykieta i mały trójkąt). **Akcje dodatkowe** mają 70% przycisku
  głównego, stoją przy zewnętrznej krawędzi i są lżejsze. Romb jest zwarty.
- **W2:** 15 zawodników w kadrze w chwili strzału pod polem karnym (wzorzec 14–16).
- **Urządzenia:** najsłabszy wspierany Android (Mali-G5x/T, Adreno 5xx/60x–61x, PowerVR, ≤ 4 GB) → profil „słaby telefon”
  (rozpoznanie GPU z WEBGL_debug_renderer_info; obniżane: rozdzielczość, LOD, cienie, tłum — mechanika nigdy). iPhone
  (Safari/PWA): główna ścieżka WebGL2. `navigator.storage.persist()` przy starcie meczu. Kontrola w parytecie 143.

## Wspólne laboratorium z sesją 6 (AI zawodnika `decyzjeTicku`) — 200 meczów, Ekstraklasa, tryb pełny

Polecenie: `npx tsx scripts/mecz3d/laboratorium.ts --mecze 200 --ai-sesja6`. Podpięcie: `rdzen/hakAI.ts` (typy z `engine/aiZawodnika3d`),
`Odgrywacz.aiZewnetrzne` (migawka co tick → intencje; prędkość z intencji przycięta tylko do vMax ciała), `most.ts::aiSesji6`
(minuta, połowa, ziarno, formacje, nastawienie, kondycja). Taktyka zespołu (`taktykaZespolu/mecz3d`) wchodzi przez `decyzjeTicku`.
Poprawka lustra gości (zgłoszenie sesji 6): `z` mnożone przez `kier` w `rdzen/ai.ts` i w ustawieniu do rozpoczęcia.

- Parytet: 0 minut bez zgodności goli i strzałów, 0 zawieszonych minut. Determinizm: to samo ziarno → ten sam odcisk (kontrola 141).
- W normie: gole 2,73, strzały 28,8, podania 964 @ 81,8%, faule 27,5, rożne 11,2, spalone 3,4, karne 0,37, vmax średnio 31,6 km/h, strzał p95 111,5.
- Poza normą (ruch, kalibracja AI sesji 6): dystans 7,76 km (norma 10,43 ± 1), > 20 km/h 2278 m (900 ± 300), sprinty 95,9 (48 ± 16),
  najwyższa prędkość 38,2 km/h (≤ 37,6). Przyczyna w `aiZawodnika3d/decyzje.ts:56` (`tempo`): od ok. 20 m do celu tempo = 0,85·vMax
  (≈ 26 km/h, powyżej progu sprintu), a przy dd < 1 m v = 0 (brak mikroruchu). Dla porównania moje AI rdzenia: 9,8–10,6 km, ~43–54 sprinty.
- Poza normą (silnik, bez zmian, jak wcześniej): strzały celne 11,2, żółte 5,0, mecze z posiadaniem > 60% 21%.

## Kadr W2, fizyka siatki, korekta rąk (prośby sesji głównej i sesji 5)

- **W2** (6013244e): przy polu karnym kamera płynnie wyżej i stromiej (40→52 m, D −22 m, FOV 15,5→21°), całe pole karne,
  bramka przed strefą HUD (strona przycisków ~62% kadru, strona gałki ~30%). Zrzut `zrzuty_sesja4/B_W2_akcja_pod_polem_karnym.jpg`
  z AI sesji 6. Tło za linią końcową (bloki trybun) — sesja 7.
- **Siatka bramki** (cde136a4, 9238097b): rdzeń — sprężyna siatki na 4 ścianach (worek 0,75 m przy 30 m/s, 0,47 m przy 20 m/s,
  odbicie ~15%, przy ramie sztywniej; boczna siatka, dach i tył od zewnątrz); scena — tkanina PBD `ui/three/siatkaTkanina.ts`
  (wspólna: hale/plaża przez `podepnijTkaniny`), LOD 0,16–0,42 m, nigdy wyłączona, deterministyczna. Klatki mocny/lekki:
  `zrzuty_sesja4/B_siatka_mocny_i_lekki.jpg`. Kontrole 140–143: OK. Źródła i luka (EN 748) — ARCHITEKTURA_MECZ3D.md.
- **Ręce vs strój** (d9fa1dd58): `ruch/korektaRak.ts` po mikserze. Miara strażnika sesji 5 (receWStroju): przed 37 mm / 170 póz,
  po 7,8 mm — przedramię i dłoń kontra spodenki, uda, biodra: 0. Reszta: skóra ramienia przy pasze w koszulce (wagi barku —
  sesja 5, zgłoszone wraz z prośbą o hak `__korektaRak` w strażniku; test `scripts/mecz3d/ruch/test_rak.ts`).

**Znalezione u innych**: sesja 5 — wagi skórowania barku (skóra upperarm w koszulce na piersi do 7,8 mm w sprincie);
sesja 6 — tempo biegu w `decyzje.ts:56` (sprinty 96 vs 48 ± 16, dystans 7,76 km).

## AI zawodnika sesji 6 domyślnie, sędziowie, ławki, orientacja meczu na żywo

- **AI sesji 6 po kalibracji tempa** (b382f48d9), 200 meczów, tryb pełny: dystans 10,40 km (10,43 ± 1), > 20 km/h 939 m (900 ± 300),
  sprinty 35,9 (48 ± 16), vmax śr. 31,6, najwyższa 36,7 km/h (≤ 37,6), podania 969 @ 82,0%, gole 2,73; parytet 0, zawieszone 0.
  → AI sesji 6 **domyślne** w scenie, laboratorium i zrzutach (`--ai-rdzen` / `?ai6=0` — porównanie z AI rdzenia, które zostaje
  podkładem i zapasem na wypadek błędu modułu). Poza normą jak wcześniej, z silnika: celne 11,2; żółte 5,0 (sesja 6 → sesja 1).
- **Sędziowie** (87d96f80d, cd26bd3a3): AI zespołu sędziowskiego sesji 6 w odgrywaczu i scenie — ruch, gesty IFAB z klipów studia
  (brakujące: zastępcze), bieg bokiem, gwizdek (dzwiek/zgodnosc), VAR; laboratorium `--sedziowie`: sędzia 11,9 km, asystenci 5,6–5,7.
  Do zrobienia: rekwizyty (kartka, tablica), klipy brakujących sygnałów w studiu ruchu.
- **Ławki** (4f65026e2): `mecz3d/lawki.ts` — wartości z UEFA SIR 2025 art. 8.01 i podręczników licencyjnych PZPN; luka poniżej III ligi.
- **D10, mecz na żywo** (64e3d419b): `MeczNaZywo` w `PowlokaPozioma`, wspólny moduł `apk/orientacja.ts` (sesja 3).
- **Kadr W2 i siatka wg Gra B** (c35a4719a): przy polu karnym kamera bliżej i szerzej (N2 @0:24), siatka z cienkiej linki 12 cm.

**Znalezione u innych**: sesja 7 — w moim harnessie po scaleniu z claude/sesja7-oprawa trybuny dalej kanciaste (zrzut
`B_W2_ze_scaleniem_sesji7.jpg`, widzowie=0, szczebel 4K) — nowe trybuny 4K chyba nie wchodzą przez `zbudujStadion` w tym wywołaniu.

## Przełączenie meczu na żywo na nową scenę (MeczGrany3D) — decyzja sesji głównej 23.12

`MeczNaZywo` (kariera menedżera, Szybki mecz, kariera zawodnika, puchary) gra nową sceną; stara `three/Mecz3D` tylko jako
zapas — automatycznie po błędzie WebGL / utracie kontekstu (`onBlad`, `webglcontextlost`) albo `localStorage dz_scena_meczu=stara`.
Silnik prowadzi `MeczNaZywo.krok` (scena prosi o minutę po odegraniu poprzedniej — `silnik.poKoncuMinuty`), więc wyniki,
komentarz, zmiany, taktyka, zapis i przerwy idą tą samą drogą co przy starej scenie.

| funkcja starej ścieżki | nowa scena | uwagi |
|---|---|---|
| komentarz (lista, lektor) | ✓ | strona meczu pod „☰”; komentarz 3D (duet) — szyna `three/zdarzenia3d` (`mecz3d/szynaZdarzen.ts`), napisy nad HUD-em |
| oprawa TV, plansze, belka | ✓ / częściowo | plansze przedmeczowe nad sceną; belka wyniku: własna tabelka sceny (docelowo API sesji 7) |
| powtórki | ✓ po golu | bufor 10 s, 0,45×, zza bramki → z boku, siatka z odtwarzanej piłki; pomeczowa powtórka skrótu (`PowtorkaSkrotu3D`) — jeszcze stara scena |
| zmiany i taktyka w trakcie | ✓ | panel „☰” (pauza); nowi zawodnicy wchodzą w odgrywaczu z `wejscieMinuty` |
| menu pauzy (sesja 2) | ✓ zastępczo | „☰” = pauza + strona meczu; `MenuPauzy` sesji 2 na jej gałęzi — podpięcie przy scaleniu (`setMenuPauzy(true)` zamiast panelu) |
| zapis i wznowienie w trakcie | ✓ | zapis silnika jak dotąd; migawka stanu 3D (`Odgrywacz.migawkaStanu`) gotowa dla sesji 2 |
| tempo (prędkość) | ✓ | `tempo={predkosc}`, 0 = pauza |
| Szybki mecz / kariera zawodnika | ✓ | przez `MeczNaZywo`; sterowany = `m.oczy.id` |
| pogoda i pora dnia | ✓ | `ust.pogoda`, `ust.godz`, noc z warunków meczu → `poraMeczu` |
| dźwięk trybun | ✓ | `dzwiekMeczu` jak dotąd (start w `MeczNaZywo`), gwizdek sędziego z AI sędziów |
| stroje | ✓ | z doboru meczu (PZPN IX/140 § 13) i komplet sędziów |

Test: `scripts/mecz3d/test_mecz_na_zywo.mjs` (iPhone pionowo 440×956, układ obrócony): przedmecz → plansze → start → minuty
lecą, komentarz 3D mówi, bez błędów strony. Zrzut porównawczy: `zrzuty_sesja4/B_mecz_na_zywo_stara_vs_nowa.jpg`.

Regresja `wszystkie.sh -j 2` (81 testerów) po przełączeniu: 78 zielonych; `dodatkowy-realizm` czerwony tylko równolegle,
osobno zielony (niestabilny przy -j); `latka203` (G: świeżość zawodnika 58,1% vs 75,6% kolegów) i `puchary/tester_miejsc`
(lista dostępu 2027/28 dla 12. miejsca) — czerwone od scalenia claude/sesja6-taktyka 174f567c7 (sprawdzone na 5d4f8eefb: zielone);
`latka203` B1 (0/8 meczów kariery zawodnika) — czerwony już przed dzisiejszymi zmianami. Zgłoszone sesji głównej.

## Zwrot 1 przełączenia na MeczGrany3D — poprawki (23.12)

Scalone: claude/zrodla-gry 857f8b93 (2.1.17), e4322c6fe (sesja 6, świeżość), b2a1b377d (sesja 7: darń i ubiór stadionu),
58039833 (sesja 5: LOD postaci). Pełna gałąź sesji 2 ma konflikty w silniku (mecz.ts, meczNaZywo.ts, sezon.ts), więc do sesji
głównej. Z sesji 2 skopiowane bez zmian `magazyn/planer.ts` i `magazyn/zapisMeczuKrok.ts` (z 1bb5f529c).

| punkt | stan | liczby / zrzut |
|---|---|---|
| 1 tłum nocą (bloki) | ✓ | `mecz3d/tlumTV.ts`: daleki tłum zlewa się w ton sektora, rzędy domknięte, nocą jasność ×0,5; `B_zwrot1_bylo_jest.jpg` |
| 2 noc / dzień jak N4 / N1 | ✓ | dzień: ekspozycja 0,72, nasycenie 1,02 → L 0,511 / nasycenie 0,682 (N1 ~0,50 / 0,69); noc: ekspozycja 0,5 → ~0,51–0,53 / ~0,66 (N4 0,51 / 0,68) |
| 3 trawa sesji 7 | ✓ / pasy | darń a1498d384 podpięta; kontrast pasów 4,8–5,2% (N1 8,7–11%), więc sesja 7 podnosi połysk pasów (zgłoszone) |
| 4 słabe telefony | ✓ CPU / ? GPU | CPU ×4 (jak bramka scen), szczebel „niska”: CPU klatki 26–29 ms → 35–38 kl./s; GPU to SwiftShader (rAF niemiarodajny) |
| 4 GRAJ → 1. klatka | ✓ | 724 ms (Android SM-A135F, CPU ×4); scena budowana za ekranem przedmeczowym, porcje (planer), compileAsync, LOD-y i sędziowie przed kompilacją |
| 4 długie zadania | ✗ częściowo | po GRAJ 392 ms (było 545); w trakcie ukrytej budowy do 4,9 s (kompilacja shaderów na SwiftShaderze, bez KHR_parallel_shader_compile) |
| 5 LOD sesji 5 | ✓ | wg wysokości postaci w px bufora, histereza 15%, progi wg szczebla; wywołania rysowania na słabych 106–112 (cel ~120) |
| 6 haki | ✓ | SFG/Przepis 13: 0/14 wolnych z rywalem < 9,15 m (było 4/14, laboratorium sfg.ts); DLUGIE_BRAMKARZA usunięte; dfksaf (futsal, fauleAkum); siatki + migawka sceny w onGotowe; wstrzymajRender; ubiór stadionu; klipy wolaPilke, asystentWrzut L/P, futsalPiatyFaul L/P, futsalFaulPoKorzysci L/P |
| 7 PowtorkaSkrotu3D | ✓ | nowa scena (`powtorkaAkcji`), stara tylko zapasem |

Pomiar: `node scripts/mecz3d/zrzuty.mjs --wydajnosc` (B_wydajnosc.json), `DLAW=4 ANDROID=1 node scripts/mecz3d/test_mecz_na_zywo.mjs`,
`node scripts/mecz3d/zrzuty.mjs --kalibracja [--noc]` + `python3 -I scripts/mecz3d/kontrast_murawy.py`.
Luki: puste krzesełka trybun (wzór krzesełek sesji 7) z bliska tworzą kanciaste białe pola (zbliżenie, powtórka); LOD 1/2 traci
wzór koszulki z tekstury drużyny (sesja 5, znane ograniczenie); prawdziwy GPU Mali/A12 niezmierzony.

## Zwrot 2 przełączenia (23.12, popołudnie)

Cały kadr (L, nasycenie — `scripts/mecz3d/jasnosc_kadru.py`) vs wzorzec Gra B; arkusz `zrzuty_sesja4/B_zwrot2_bylo_jest.jpg`:

| ujęcie | było 738cc937b | jest | wzorzec |
|---|---|---|---|
| dzień W1 | 0,531 / 0,486 | 0,501 / 0,674 | N1 0:06 0,501 / 0,687 |
| noc W2 | 0,434 / 0,598 | 0,389 / 0,575 | N4 2:06 0,347 / 0,550 |
| noc W1 | 0,516 / 0,617 | 0,420 / 0,636 | N4 1:52 0,456 / 0,582 |
| dzień W2 akcja | 0,502 / 0,499 | 0,425 / 0,536 | N1 0:48 0,473 / 0,680 |
| zbliżenie po golu | — | 0,504 / 0,480 | N1 0:54 0,426 / 0,562 |
| powtórka gola | 0,484 / 0,373 | 0,503 / 0,361 | N1 1:06 0,517 / 0,614 |

Noc: misa ×0,28 (`misaNocaTV`), tłum ×0,25, winieta 0,58, bloom 0,45; ekspozycja dzień 1,6 / noc 0,88, nasycenie 0,92 / 0,9 —
przekalibrowane po murawie sesji 7 (6a644abc9). Pasy (W1, bez winiety): dzień 7,0–7,3%, noc 9,2–9,7% (N1 8,7–11%).
GRAJ → 1. klatka 413 ms, jedyne długie zadanie po GRAJ 196 ms (strona meczu montowana 450 ms później, osobnym zadaniem).

## Najniższy szczebel ≥ 34 kl./s (warunek scalenia przełączenia, 23.12)

CPU ×4 (CDP), szczebel „niska”: bez mapy cieni (cienie kontaktowe zostają), LOD postaci ×2,2 agresywniej, bez kibiców 3D,
dalekie szkielety co 2.–3. klatkę (bez zmian). Wynik:

| profil | przed (ms → kl./s) | po (ms → kl./s) |
|---|---|---|
| iPhone SE2 | 32,8 → 30 | 25,1 → 40 |
| iPhone XR | 34,8 → 29 | 27,7 → 36 |
| Mali-G52 | 33,7 → 30 | 25,2–29,7 → 34–40 |

Rozkład CPU klatki na Mali (ms; różnica po wyłączeniu składnika, `ROZKLAD=1 zrzuty.mjs --wydajnosc`):

| składnik | przed | po |
|---|---|---|
| całość (logika + wysyłanie poleceń) | 29,7 (5,6 + 24,1) | 25,2 (5,3 + 19,9) |
| murawa sesji 7 (6a644abc9) | ~1,1 | ~0,9; prosta murawa zastępcza: −0,4 (shader murawy to koszt GPU, nie CPU) |
| postacie (26) | ~8,4 (46 wywołań) | ~7,0 (50 wywołań, bez przebiegu cieni) |
| trybuny z kibicami | ≈ 0 (w szumie) | ≈ 0 |
| UI (React) | poza klatką sceny | poza klatką sceny |

GPU to SwiftShader — czasy GPU nie odpowiadają telefonom; powyżej tylko CPU wątku głównego.

## Haki sesji 7: opady i tania murawa na słabym szczeblu (23.12, pomiar CPU ×4)

Ta sama maszyna, ten sam dzień, A/B z commitem z poprzedniego pomiaru (23a62a835, wtedy SE2 25,1 ms): stary commit
mierzy dziś SE2 30,9–31,6 ms, XR 32,1, Mali 28,5 — maszyna jest wolniejsza o ok. 6 ms/klatkę, więc liczby porównuję
tylko w parze stary ↔ nowy.

| profil | stary 23a62a835 (ms) | nowy, sucho (ms) | nowy, deszcz (ms) |
|---|---|---|---|
| iPhone SE2 | 31,6 | 34,2–34,4 (rozkład: 30,6) | 31,0 |
| iPhone XR | 32,1 | 35,2 | — |
| Mali-G52 | 28,5 | 31,0–33,8 | 32,8 |

- deszcz (opady sesji 7, plan za porą sceny — `noc`) nie dokłada kosztu ponad szum (±3 ms);
- tania murawa (47b8e6a5e) na „niskiej”/„minimalnej”: rozkład „murawaProsta wł.” po podmianie ≈ 0 (wcześniej −2,1 ms);
- profil CPU: czas klatki to głównie „(program)” — natywne wywołania GL rasteryzowane przez SwiftShader; JS < 3 ms;
- obniżenie skali bufora (0,85 → 0,72) nie dało zysku — koszt nie jest w rasteryzacji pikseli, tylko w wywołaniach;
- wzrost wobec starego commitu ok. +2,5 ms (wywołania 105 → 114 na SE2) — do odzyskania w pkt 23 (Web Worker) i
  scalaniu wywołań trybun/band; próg ≥ 34 kl./s mierzony na tej maszynie: stary 31–35, nowy 28–32 kl./s.
- sprawdzenie przyrostu wywołań (`zrzuty.mjs --wywolania`, widoczne siatki wg grup sceny na profilu SE/XR): stary 219 =
  nowy 219 — 105 → 114 wywołań to różnica kadru w chwili pomiaru (odrzucanie poza widokiem), nie nowe obiekty; różnica
  czasu klatki stary ↔ nowy mieści się w szumie pomiaru (rozkład SE2: stary 32,3, nowy 30,6 ms).

## 23.12 wieczór — podsumowanie (2.1.19 / 2.1.20)

| zakres | commit | wynik |
|---|---|---|
| dystans, cieszynka, zamiar bramkarza | 38ac2aa4e | 10,05 km; sprinty 75′+ −24% |
| most hali i plaży, scena hali | 200b17ba8, 765317545, c094d4794, 4dc078437 | gole 3D = silnik; osłabienie 2 min; światło obiektu |
| SFG etap C (wolny, rożny, karny, kursor) | 2f34220d5, 125a63ea2, d21e957af | mur 4, „RZUT WOLNY · 26 m”, Przepis 14 w wykonaniu |
| noc | 4d2730518 | vs N4:9 jasn −2,0, B−Y +1,8 (było −24 / +17) |
| niska: scalanie siatek | 5d89c9d21 | wywołania SE2 114 → 104 |
| opady i śnieg (poprawki S4 w obszarze S7) | 3703b2c08 … 5d0100562 | śnieg z datą meczu, druga i bliska warstwa, szron biały |
| G4.25 wygładzanie inercyjne | 7b01c3338, 329ba8ffa, be290c551 | szarpnięcia pozy 2912 → 1159 / 12 s (−60%); naprawa miksera dalekich postaci |
| sędziowie hali/plaży, opaska kapitana | 91f0d031a | Law 5–6, Przepis 4 |
| most oprawy TV S7 | 9e10e71c7 | belka rozgrywek zamiast Tabelki |
| tester: przywrócone main | 6ded01713 | — |

Otwarte (po 02:00, po zrodla-gry): posiadanie > 60% w 3D vs silnik (d1fd243e9), linie odśnieżone pod warstwą śniegu S7,
bliskie płatki w kadrze TV, ≥ 34 kl./s na „niskiej” liczone względem starego commitu, Worker (po 2.1.20).
