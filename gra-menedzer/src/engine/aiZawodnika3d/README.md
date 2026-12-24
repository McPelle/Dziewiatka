# AI zawodnika w meczu 3D (sesja 6)

Osobny, deterministyczny moduł, o który rdzeń meczu 3D (sesja 4: `src/ui/mecz3d/rdzen`) pyta co tick (~10 Hz):
`decyzjeTicku(s, migawka)` → `IntencjaZawodnika[]` dla każdego zawodnika, którego nie prowadzi gracz. Sesja 4 zostaje właścicielem
fizyki, ciał, odgrywacza minut i wykonania (intencja = cel; rdzeń = ruch).

## Jeden organizm
Wynik każdej minuty (strzały, gole, faule, kartki) rozstrzyga sekwencja silnika meczu (`meczNaZywo.krokMinuty`). AI **nie dodaje**
strzałów ani fauli: wykonuje je tylko z `migawka.wymog` (`strzal | gol | podanie | faul | strata | przerwa`, kto, do kogo, za ile s)
i dobiera **sposób** (prowadzenie do miejsca z wyższym xG przed strzałem, kierunek uderzenia, kto fauluje). Wszystko inne — podania,
prostopadłe, dośrodkowania, drybling, prowadzenie, osłona, wybicie, wsparcie, wybiegi, zakładki, pressing, krycie, czyste odbiory,
bramkarz — decyduje AI. Tryb `swobodnie: true` (laboratorium bez silnika) pozwala AI strzelać samemu (kalibracja).
Kształt drużyny, pressing, krycie i stałe fragmenty — z `taktykaZespolu/mecz3d` (te same dane co szybki silnik).

## Wejście / wyjście (układ rdzenia sesji 4: metry, środek boiska 0,0, x wzdłuż, z w poprzek, kier ±1)
* `MigawkaSwiata`: `t, min, polowa, ziarno, boisko?, pilka {p, v, wlasciciel?, wLocie?}, posiada, druzyny[2] {klubId, kier, formacja,
  nastawienie, zawodnicy[{id, p, v, kondycja, sterowany?, zolta?}]}, przepis?, wymog?, graczSd?, posiadanieOd?, swobodnie?`.
* `IntencjaZawodnika`: `{ id, ruch {cel, v [m/s], patrz?}, zadanie, akcja?, reakcja [s] }`; akcja z piłką: `podanie | prostopadle |
  dosrodkowanie | strzal | drybling | oslona | wybicie | prowadzenie` z `cel, doKogo?, sila, tor, p, uzytecznosc`; bez piłki:
  `odbior | wslizg | blokStrzalu | faulTaktyczny | wyjscieBramkarza | piastkowanie | chwyt | wybieg`.
* Ramka wewnętrzna: ramka drużyny z `taktykaZespolu/mecz3d` (X od własnej linii bramkowej, Y od lewej linii) — drużyna z kier = −1
  obrócona o 180° (x i z). Uwaga do rdzenia sesji 4 (zgłoszone): `rdzen/ai.ts` odbija tylko x, więc boki drużyny gości są lustrem.

## Decyzja z piłką — użyteczność opcji
`u = p · W(cel) − (1 − p) · (S(cel) + W(teraz)) + premia stylu + szum`, gdzie W — wartość posiadania w miejscu (kształt „expected
threat”: ~xG z miejsca w polu karnym, mało w środku pola), S — wartość, jaką strata daje rywalowi (× 2: premia kontrataku),
p — szansa podania (technika, nacisk, przechwyt na linii — rywal zdąży do toru przed piłką, przyjęcie odbiorcy) / dryblingu
(drybling, przyspieszenie, zwinność vs odbiór, przewidywanie, szybkość). Strzał (wymóg albo tryb swobodny): `xG − (1 − xG) · koszt`,
koszt mały w polu karnym, większy z dystansu (maleje ze strzałem z dystansu). Nastawienie zmienia wagę straty (autobus ×1,6 …
ofensywne ×0,8), instrukcja „rozegranie” (krótkie / długie / bezpośrednie) i „kanał” — premie za długie / krótkie podania i dośrodkowania.

## Kalibracja (parytet 196 — laboratorium migawek, 600 decyzji na szczebel)

| wielkość | gra (Ekstraklasa / klasa C) | dane publiczne |
|---|---|---|
| średnia długość podania | ~19,5 m / ~20 m | ~19–21 m (CIES Football Observatory, 35 lig, InStat 2018/19; najkrótsze ligi 18,9 m) |
| podania > 30 m | ~10% | 12,8% (UEFA, raport techniczny EURO 2012); 16–28% drużyny bezpośrednie (EURO 2016) |
| celność podań | ~81% / ~65% | ~80–81,5% (Premier League, 2020/21); Ekstraklasa ~350–405 celnych na drużynę na mecz (statz.ai) |
| strzały z pola karnego (tryb swobodny) | ~70–82% | 68% (Premier League 2024/25: 31,7% spoza pola, Opta Analyst) |
| xG strzału | z pola karnego ~0,11, z dystansu ~0,03 | skuteczność 14,7% z pola karnego (z karnymi), 4,2% spoza (PL 2024/25); szybki silnik: SYTUACJE 0,11 / 0,035 |
| skuteczność dryblingu (przy równych umiejętnościach) | 37% | 36,7% (Premier League 2025/26, Opta Analyst) |
| sprint | 7–9,6 m/s | najszybsi zawodnicy ~35 km/h (Premier League) — skalowanie wg szybkości: MODEL |

**Luki (MODEL, do kalibracji w laboratorium 200 meczów z sesją 4):** kształt funkcji W (brak publicznej siatki xT dla naszych lig),
premia kontrataku ×2, koszt strzału, prędkość podań do oceny przechwytu (9–24 m/s), czas doskoku rywala (0,25 s + 6,5 m/s), PPDA
(dane: ~10–12 średnio, 6–9 wysoki pressing — mierzalne dopiero na odgrywaczu), parametry trudności (reakcja 0,42–0,17 s, szum).
Dane niższych lig (IV liga–klasa C) niedostępne — różnica szczebli wynika z umiejętności zawodników.

## Ruch bez piłki — kalibracja na odgrywaczu sesji 4 (`scripts/mecz3d/laboratorium.ts --ai-sesja6`)

Tempo bez piłki to MODEL. Dobrano je do norm laboratorium sesji 4, które pochodzą z danych trackingowych FIFA i UEFA (tabela norm w tym laboratorium).
Wyniki dla zawodnika z pola na 40 meczów:

| Miara | Przed (23.12) | Bez przejść | Z przejściami (`posiadanieOd`) | + pole `przepis` (propozycja dla sesji 4) | Norma |
|---|---|---|---|---|---|
| dystans w pełnym meczu | 7,59 km | 10,41 km | 10,47 km | 10,81 km | 10,43 ± 1 km |
| > 20 km/h | 2184 m | 1111 m | 834 m | 989 m | 900 ± 300 m |
| sprinty > 25 km/h | 92,7 | 46,9 | 50,5 | 50,1 | 48 ± 16 |
| średnia prędkość maks. | 31,5 km/h | 31,5 km/h | 31,5 km/h | 31,5 km/h | 31,3 ± 2 km/h |
| najwyższa prędkość | — | 36,9 km/h | 35,8 km/h | 36,2 km/h | ≤ 37,6 km/h |

Przejścia: przez 5 s od zmiany posiadania (`posiadanieOd` z rdzenia sesji 4) drużyna jest w fazie przejścia. To okno kontrpressingu wg Bauer & Anzer 2021 (Data Mining and Knowledge Discovery 35), a dla kontrataku to samo okno jako MODEL. Po stracie dwóch najbliższych naciska, blok cofa się za piłkę. Po odbiorze drużyna się wydłuża (48 m), a przy instrukcji kontry napastnicy idą +8 m. Sprint w przejściu włącza się, gdy cel jest dalej niż 35 m (MODEL). Długie dojście poza przejściem: nachylenie 0,04 m/s na metr (MODEL). Dojście na pozycję przy stałym fragmencie: najwyżej 5 m/s (MODEL), bo przerwa trwa około 30 s. Parametry dobrane w przeglądzie 11 wariantów po 20 meczów.

Zasada tempa:
- korekta pozycji odbywa się marszem i truchtem;
- przy dłuższym dojściu zawodnik biegnie poniżej 20 km/h;
- szybki bieg dopiero przy dużej stracie;
- sprint tylko przy zadaniu pilnym (pressing, podłączenie, faul, odbiór podania w locie);
- przy celu bliżej niż 1,5 m mikroruch: cel drga ±2 m co 2,5 s, deterministycznie z hasza. Nie dotyczy bramkarza, wybiegu (trzyma linię spalonego) ani krycia.

**Bieg wg pozycji** (`scripts/mecz3d-ai/pozycje.ts`, 6 meczów). Porównanie: bieg > 14,4 km/h na 90 min wobec Bradley i in. 2009 (*J Sports Sci* 27: 159–168, Premier League, 28 meczów, 370 zawodników).

| Pozycja | Przed | Po | Bradley 2009 |
|---|---|---|---|
| boczni pomocnicy / skrzydłowi | 4156 m (×1,12) | 3136 m (×1,19) | 3138 m (×1,23) |
| środkowi pomocnicy | 4224 m (×1,14) | 3125 m (×1,19) | 2825 m (×1,11) |
| boczni obrońcy / wahadłowi | 3478 m (×0,94) | 2538 m (×0,97) | 2605 m (×1,02) |
| napastnicy | 3538 m (×0,96) | 2386 m (×0,91) | 2341 m (×0,92) |
| środkowi obrońcy | 3076 m (×0,83) | 1939 m (×0,74) | 1834 m (×0,72) |

Co zmieniłem:
- tempo dojścia 1,5–6 m i 6–15 m: nachylenia 0,35 / 0,1 → 0,3 / 0,07;
- mnożnik tempa pozycji: środkowi obrońcy 0,979, boczni obrońcy 1,02, boczni pomocnicy i skrzydłowi 1,018, środkowi pomocnicy 0,985, napastnicy 0,997.

Obie wartości to MODEL, z przeglądu 8 wariantów.

Laboratorium sesji 4, 40 meczów:
- dystans 9,82 km (norma 10,43 ± 1);
- > 20 km/h 713 m (norma 900 ± 300);
- sprinty 43,5 (norma 48 ± 16);
- celność 82,3%, gole 3,02.

Wolniejsze dojście kolegów podniosło bazowy udział długich podań bramkarza do 51%. Premia rozegrania zależy więc teraz od stylu: krótkie −0,015, długie / bezpośrednie +0,018, baza −0,01. Wynik: 50,6% (norma 47 ± 5). Później (rdzeń sesji 4 bez stałej `DLUGIE_BRAMKARZA`) baza wróciła na +0,03 — patrz tabela kształtu niżej.

**Stan aktualny (G6-59, 23.12; lab sesji 4, 40 meczów, aac74d69d + ta gałąź z G6-53 zmęczeniem):**

| Miara | Wynik | Norma |
|---|---|---|
| dystans zawodnika z pola | 9,88 km | 10,43 ± 1 km |
| > 20 km/h | 958 m | 900 ± 300 m |
| sprinty > 25 km/h | 50,3 | 48 ± 16 |
| średnia / najwyższa prędkość maks. | 31,6 / 35,8 km/h | 31,3 ± 2 / ≤ 37,6 km/h |
| podania bramkarza ≥ 32 m | 45,5% | 47 ± 5% |
| gole / celność podań | 2,90 / 81,4% | lab sesji 4 |

Liczby wyżej (tabele „Przed…”, „Laboratorium sesji 4”) to historia kalibracji na wcześniejszych stanach rdzenia.

## Kształt drużyny — pomiar na odgrywaczu sesji 4 (`scripts/mecz3d-ai/ksztalt.ts --ai-sesja6`, 4 mecze, I liga, zrównoważone)

| Miara | Gra (AI sesji 6) | Zamiar API taktyki | Dane |
|---|---|---|---|
| długość × szerokość w posiadaniu | 38,1 × 50,8 m | 38 × 52 m (szerokość „normalna”) | PLOS ONE: ~38 × 43 m (mecze z czołowymi rywalami); szerokość zależna od instrukcji — luka |
| długość × szerokość w obronie | 34,0 × 40,9 m | 32 × 40 m | MODEL (luka w danych) |
| linia obrony w obronie, piłka w środkowej tercji | 35,0 m od własnej bramki | 38 m, ≤ 12 m za piłką | średni blok ~35–45 m (the-footballanalyst.com, „Defensive Line Height”, nierecenzowane) |
| piłka przed linią obrony (cała faza obrony) | 12,6 m | 12 m | MODEL |
| podania bramkarza ≥ 32 m | 34% → 45,1% → 50,6% po kalibracji biegu wg pozycji (lab 40 meczów, bez stałej rdzenia `DLUGIE_BRAMKARZA`) | premia wg stylu: krótkie −0,015, długie / bezpośrednie +0,018, baza +0,03 (MODEL; na rdzeniu bez stałej DLUGIE_BRAMKARZA: 45,5%) | Opta Analyst: 47,0% w Premier League 2024/25 (próg Opta 32 m; 46,6% w 2023/24); norma laboratorium sesji 4: 47 ± 5 |

Kształt mieści się w danych i w zamiarze API. Od e4b8bb7b8 rdzeń sesji 4 wykonuje decyzję nosiciela piłki w podaniach przejściowych.

Rozegranie bramkarza ustala AI sesji 6:
- bramkarz nie prowadzi piłki i nie drybluje;
- przy podaniu przejściowym bez wskazanego wykonawcy (kto = „?”) sam wybiera sposób;
- wskazany przez silnik odbiorca zawsze dostaje piłkę;
- długie podanie do przodu (≥ 32 m) dostaje premię zależną od stylu rozegrania.

Kalibracja na odgrywaczu z wyłączoną stałą rdzenia: przegląd 0–0,04 dał 39–57%, a 0,026 daje 45,1% w laboratorium 40 meczów. Sesja 4 może usunąć `DLUGIE_BRAMKARZA`.

## Stałe fragmenty w meczu 3D (`scripts/mecz3d-ai/sfg.ts`)

Ustawienie przy SFG (plan P32, `taktykaZespolu/mecz3d.ts` → `ustawSfg`) działa tylko wtedy, gdy migawka rdzenia ma pole `przepis`. Rdzeń sesji 4 go nie wypełnia. Pomiar: 8 meczów, 53 rożne, 20 rzutów wolnych w strefie strzału (< 35 m od bramki).

| Miara | Dziś (bez pola) | Z polem `przepis` | Przepis / dane |
|---|---|---|---|
| atakujący w polu karnym przy rożnym | 1,3 | 4,1 | MODEL (plan: do 5 „na główki” + zasłona) |
| broniący w polu karnym przy rożnym | 4,1 | 7,1 | MODEL |
| zawodnicy w murze (8–11 m od piłki) | 0,6 | 3,9 | MODEL (mur 0–4 wg planu) |
| najbliższy rywal od piłki przy wolnym | 5,1 m | 9,6 m | Przepis 13: ≥ 9,15 m |
| rzuty wolne z rywalem bliżej niż 8,65 m | 17 z 20 | 1 z 20 | Przepis 13 |

Krycie przy rożnych: indywidualne, strefowe albo mieszane, z planu trenera. W Premier League (Pulling i in. 2013, 436 rożnych) krycie indywidualne stosowano przy 90,1% rożnych, strefowe przy 9,9%. Udział krótkich rożnych: luka (praca Casal i in. 2015 niedostępna do odczytu).

## Wyzwalacze pressingu i ruch linii obrony

`wyzwalaczPressingu` czyta migawkę w ramce drużyny broniącej i przekazuje jeden sygnał do API taktyki (`wyzwalacz`). Kolejność:
1. bramkarz rywala z piłką;
2. podanie rywala do tyłu (piłka leci w stronę jego bramki szybciej niż 4 m/s);
3. słabe przyjęcie (piłka odskoczyła od nogi o więcej niż 2,5 m/s albo jest wyżej niż 0,6 m);
4. podanie do boku (lot kończy się bliżej niż 8 m od linii bocznej).

Progi to MODEL. Na sygnał doskakują zawodnicy z instrukcją „pressing na sygnał” albo „pressuj obrońców i bramkarza” (plan P31 / role).

Linia obrony stosuje zasadę „piłka kryta — wychodzimy, piłka wolna — cofamy się”:
- przy podaniu do tyłu i krytej piłce (ktoś z nas bliżej niż 4 m) linia wychodzi o 3 m, a przy pułapce ofsajdowej z planu (wysoka linia) o 6 m;
- przy piłce bez nacisku i w zasięgu prostopadłego podania (< 35 m przed linią) linia cofa się o 4 m;
- linia nigdy nie stoi przed piłką.

Wielkości to MODEL. Na odgrywaczu sesji 4 (40 meczów) ruch zostaje w normie: 10,53 km, > 20 km/h 850 m, sprinty 51,6. Kształt bez zmian: linia 34,9 m przy piłce w środkowej tercji. Liczbę spalonych (3,3 na mecz) ustala szybki silnik, a nie ustawienie w 3D.

## Podaj i biegnij (1-2)

Podający do przodu (do kolegi nie dalej niż 5 m za sobą) wybiega w wolne miejsce: 8 m przed odbiorcę i 6 m w bok od jego linii, najdalej do linii spalonego. Ustawia się pod podanie zwrotne (szybki bieg 0,8 vMax, akcja `wybieg`). Wielkości to MODEL. Lab sesji 4 z polem `od` (40 meczów): 9,93 km, > 20 km/h 856 m, sprinty 48,7, najwyższa prędkość 34,9 km/h — w normie (przy pełnym sprincie: 38,5 km/h, ponad 37,6).

Wymaga pola `pilka.wLocie.od` (kto zagrał), które rdzeń sesji 4 zna jako `lot.kopnal` — prośba o jedną linię w migawce. Parytet 192.

## Rozpoczęcie gry (G6-47, Przepis 8)

Przy `przepis.rodzaj = "wznowienie"` (rozpoczęcie meczu, połowy, po golu) wszyscy stoją na własnej połowie. Rywale drużyny rozpoczynającej są poza kołem środkowym, co najmniej 9,15 m od piłki (`przepisyIfab/odleglosci`). Ustawienie trzymają bez zrywu do sygnału sędziego.

Do sesji 4: rdzeń ustawia rozpoczęcie sam (`ustawDoWznowienia`), ale w przerwie przed wznowieniem nie podaje AI pola `przepis` (`sfgAkt` tylko dla rożnego, wolnego, karnego i autu). Bez tego AI gra w przerwie zwykłym kształtem. Potrzebny jest `przepis: { rodzaj: "wznowienie", sd: rozpoczynający, miejsce: [0, 0] }` na czas przerwy przed rozpoczęciem. Parytet 194.

## Gra na czas w końcówce (G6-46)

Drużyna prowadząca od 80. minuty dochodzi na pozycje przy stałych fragmentach najwyżej 2,5 m/s (zwykle 5 m/s). To w granicach przepisów: przy przewlekaniu wznowienia sędzia odlicza 5 s (IFAB 15.2 / 16.2, `aiSedziow3d`). Osłona piłki przy chorągiewce przez prowadzącego w końcówce działała już wcześniej. Tempo to MODEL. Parytet 194.

## Obrona przy dośrodkowaniu (G6-37/38)

Gdy rywal z piłką jest w bocznej strefie przy naszym polu karnym (bliżej niż 32 m od bramki, poza szerokością pola karnego − 4 m), drużyna ustawia się tak:
- stoperzy wg kolejności id zajmują bliższy słupek (5,5 m, 2,5 m od osi w stronę piłki), środek (8,5 m) i dalszy słupek (7 m);
- boczny obrońca z dalszej strony staje na dalszym słupku (7 m, 6 m od osi);
- defensywny albo środkowy pomocnik pilnuje strefy wycofania (12,5 m);
- na dośrodkowującego naciska najbliższy zawodnik bez tych ról, czyli boczny, a nie stoper wyciągnięty z pola karnego;
- krycie indywidualne z planu ma pierwszeństwo.

Miejsca to MODEL: strefa między polem bramkowym a punktem karnym. Parytet 193.

## Wycofanie spod linii końcowej (cutback)

Gdy nosiciel jest przy linii końcowej (mniej niż 7 m od niej, w szerokości pola karnego + 6 m), dostaje opcję podania po ziemi do kolegi 8–16 m od bramki (w osi ±12 m). Użyteczność to szansa podania × xG strzału nogą. Model wybiera ją zamiast dośrodkowania, gdy kolega jest wolny.

Stats Perform („The art of crossing”): dośrodkowania z głębi za polem karnym dają 0,5% skuteczności, z dalszej strefy 1,7%. Parytet 191. Kalibracja decyzji 196 bez zmian: podanie 19,2 m, celność 81%, strzały z pola karnego 78%.

## Trzeci zawodnik

Przy podaniu do przodu w locie (odbiorca co najmniej 8 m przed podającym) jeden zawodnik z drugiej linii wybiega za odbiorcę pod zgranie i podanie prostopadłe. To ten, który jest najbliżej połowy drogi podający–odbiorca. Wybiega 10 m przed odbiorcę i 9 m w bok, najdalej do linii spalonego, z prędkością 0,8 vMax. Wymaga `wLocie.od`. Wielkości to MODEL.

Lab sesji 4 (40 meczów): 9,98 km, > 20 km/h 925 m, sprinty 51,8, najwyższa prędkość 37,2 km/h, spalone 3,3 — w normie. Parytet 192 44/44.

## Kariera zawodnika — koledzy reagują na zawodnika gracza

Pomiar na odgrywaczu sesji 4 (`scripts/mecz3d-ai/gracz.ts`, 3 mecze, sterowany środkowy pomocnik): wołanie 100% → 37% czasu z piłką u gracza. Cele kolegów bliżej niż 6 m od gracza stanowią 0,5% (ruch gracza między tickami).

Gdy zawodnik gracza (`sterowany`) ma piłkę, w oknach 1,5 s (około 40% czasu) woła o nią najlepiej ustawiony wolny kolega (co najmniej 4 m od rywala) bez innej akcji: nowa akcja `wolaPilke` (`naKogo` = zawodnik gracza), wybierana według iloczynu szansy podania i wartości miejsca, 8–35 m od gracza. Wybiegający za obrońców „woła” samym biegiem. Wszyscy koledzy trzymają się co najmniej 6 m od zawodnika gracza, żeby nie zabierać mu miejsca. Wielkości to MODEL. Gest albo okrzyk przy `wolaPilke` wykonuje rdzeń sesji 4 (zgłoszone). Parytet 192.

## Bramkarz: technika wprowadzenia

Bramkarz z piłką w polu karnym dostaje pole `technika` przy podaniu:
- `wyrzutDolny` poniżej 15 m (po ziemi);
- `wyrzut` na 15–30 m;
- `wykop` od 30 m.

Rzut od bramki to zawsze kopnięcie z ziemi (Przepis 16), bez techniki. Klipy studia sesji 4: `bramkarzWyrzutDolny`, `bramkarzWyrzut`, `bramkarzWykop`. Progi to MODEL (brak publicznych danych o udziale wyrzutów). Parytet 191.

## Bramkarz: sam na sam i wyjścia

Gdy rywal z piłką nie ma obrońcy na linii do bramki i jest bliżej niż 20 m od niej:
- bramkarz skraca kąt na dwusiecznej: wychodzi na 35% odległości piłki, 2–7 m od linii;
- przy wymogu strzału za mniej niż 0,5 s stoi w gotowości (0,5 m/s);
- gdy napastnik wypuści piłkę dalej niż 1,5 m od nogi, a bramkarz jest bliżej niej, wychodzi do piłki (`wyjscieBramkarza`).

Wyjście za linię obrony (sweeper) działa jak dotąd. W futsalu i na plaży bramkarz daleko od bramki wraca sprintem. Wielkości to MODEL. Parytet 193.

## Rzut od bramki i wrzut (Przepisy 15 i 16 IFAB)

- **Wrzut:** przeciwnicy co najmniej 2 m od miejsca wrzutu (Przepis 15.2, już wcześniej).
- **Rzut od bramki:** przeciwnicy poza polem karnym, dopóki piłka nie jest w grze (Przepis 16). Koledzy wykonującego mogą stać w polu karnym.
- **Wariant z instrukcji „wznowienie”:**
  - krótko: stoperzy w narożnikach pola karnego, defensywny pomocnik schodzi;
  - długo: drużyna wychodzi z pola karnego, a cała linia przesuwa się o 12 m;
  - mieszane: długo, gdy rywal pressuje wysoko;
  - kluby AI: wariant ze stylu rozegrania.
- **Rywal przy naszym rzucie od bramki:** przy wysokim pressingu stoi na granicy pola karnego, w innym razie czeka w średnim bloku (≤ 70 m od własnej bramki). Ustawienia to MODEL. Parytet 194.

## Futsal i piłka plażowa (`hala.ts`)

Mechanizm decyzji jest ten sam (`decyzjeTicku`). Zmieniają się trzy rzeczy, wszystkie z przepisów albo z modelu:
- **Kształt drużyny 5 na 5:** `SYSTEMY_HALI` — futsal 3-1 / 4-0 / 2-2, plaża 1-2-1 / 2-2; ustawienie z `formacja` drużyny.
  Blok przesuwa się do piłki o 35% w poprzek i 25% wzdłuż; najbliższy zawodnik pressuje.
- **Geometria z przepisów FIFA:** bramka futsalu 3 m, plaży 5,5 m; pole karne 6 / 9 m; brak spalonego (linia spalonego wyłączona).
  Wymiary z jednego źródła: `aiSedziow3d/hala.ts` (`BOISKO_HALI`).
- **Lotny bramkarz** (`migawka.lotnyBramkarz`): przy posiadaniu bramkarz gra w polu jako piąty zawodnik.

Gra 11-osobowa bez zmian: domyślna geometria to `GEO_11`; parytet 190–196 zielony.

**Luki:** pozycje systemów halowych to MODEL (brak publicznych pomiarów pozycji). Model xG strzału jest ten sam co w 11-os., a liczy go mniejsza bramka (brak danych xG futsalu i plaży).


**Stałe fragmenty 5 na 5** (`ustawSfgHali`, Futsal Laws 2025/26 i Beach Soccer Laws 2024/25):
- rywale co najmniej 5 m od piłki przy rzucie wolnym, wprowadzeniu i rożnym (Przepisy 13, 15, 17);
- futsal: mur 2 zawodników przy wolnym bliżej niż 15 m od własnej bramki (dozwolony, Przepis 13 s. 94; liczba = MODEL);
- plaża: bez muru („The players may not form a wall”, Przepis 13 s. 89), na połowie faulujących wszyscy za linią piłki;
- karny: pozostali poza polem karnym, za punktem, co najmniej 5 m od niego (Przepis 14);
- rożny: dwóch przed bramką, jeden na skraju pola, jeden krótko; broniący w strefie przy słupkach (rozmieszczenie = MODEL).

- DFKSAF (`przepis.rodzaj = "dfksaf"`, futsal, Przepis 13 s. 96): bez muru; wszyscy poza wykonawcą i bramkarzem broniących ≥ 5 m od piłki, za piłką i poza polem karnym. Rdzeń musi podawać ten rodzaj (sędziowie hali już go czytają);
- rzut od bramki w hali (Przepis 16): przeciwnicy poza polem karnym.

**Lotny bramkarz (futsal, gra 5 na 4):**
- przy posiadaniu ustawienie „U”: bramkarz na szczycie U zawsze na połowie rywala (Przepis 12: bramkarz z piłką na własnej połowie najwyżej 4 s i bez ponownego dotknięcia po podaniu od kolegi), dwóch szeroko, dwóch wysoko przy słupkach;
- po stracie sprint do bramki;
- `uzyjLotnegoBramkarza(min, dlMeczu, roznica)` — kiedy trener wycofuje bramkarza: przegrywając 1–2 golami w ostatnich 5 min albo 3+ golami w ostatnich 8 min (MODEL progów).

- **Wprowadzenie piłki przez bramkarza (G6-62):** rzut od bramki w hali zawsze ręką (`wyrzutDolny` / `wyrzut`). Przepis 16 Piłki
  Plażowej FIFA 2024/25, s. 104: „The ball is thrown or released from any point within the penalty area by the goalkeeper”, 4 s,
  rywale poza polem karnym. Na plaży bramkarz w grze nie wykopuje piłki z rąk. Przepis 12, s. 75 (rzut wolny ze środka, gdy
  bramkarz „releases the ball from the hands and kicks it into the air before it touches the ground”), więc daleko — tylko wyrzut.
  Futsal: Przepisy Gry w Futsal FIFA 2025/26 (obowiązują od 5.09.2025), Przepis 16, s. 111 — ten sam zapis („The ball is thrown or
  released from any point within the penalty area by the goalkeeper of the defending team”, 4 s, rywale poza polem karnym).
  Źródła: broszury FIFA zatwierdzone przez Radę FIFA. Na domenie FIFA (digitalhub.fifa.com / inside.fifa.com) nie znalazłem PDF tych
  wydań (23.12; jedyny trafiony plik digitalhub to regulamin turnieju Beach Soccer World Cup 2021). Kopie federacji AIFF:
  the-aiff.com/media/uploads/2024/11/Beach-Soccer-Laws-of-the-Game-2024-25.pdf,
  the-aiff.com/media/uploads/2025/09/Futsal-Laws-of-the-Game-2025-2026_EN.pdf (tekst sprawdzony pdftotext).
- **Zawodnicy spoza `s.zawodnicy` (G6-69):** w hali zawodnicy pochodzą z protokołu futsalPlaza. Bramkarza AI rozpoznaje z flagi
  migawki `bramkarz` (rdzeń: `z.c.bramkarz`), a umiejętności bez danych przyjmują wartość 40 (model.ts `A`). Test: sekcja 199.
- **Systemy 5×5 i AUTO:** 3-1 / 1-2-1, 4-0 (jedna linia, bez pivota), 2-2, 1-3 (miejsca MODEL). `systemHaliAuto` wybiera 3-1
  (plaża 1-2-1), gdy jest wyraźny pivot, a 4-0, gdy go nie ma; bez profili zostaje system domyślny. Źródło: FIFA Futsal Coaching
  Manual (FIFA GFD), rozdz. 11.3.1 „Playing systems – formations”, s. 154–155, fifatrainingcentre.com. Silnik hali nie ma asystenta
  AUTO ani składu z cechami, więc podpięcie zależy od sceny (profil ciała w mostFP).
- **Bramkarz sterowany przez gracza (G6-58):** gra 5 na 4 tylko wtedy, gdy gracz sam wyjdzie bramkarzem na połowę rywala. Dopóki stoi
  w bramce, drużyna gra zwykłym systemem (**MODEL**). Test: sekcja 199.

Dane: FIFA TSG, Futsal World Cup 2024 — akcji 5 na 4 było o 38,1% więcej niż w 2021, golem kończy się 4,2%, golem straconym 6,5%. Méndez-Domínguez i in. 2021 (*Apunts*): 582 gole z 11 446 sytuacji z lotnym bramkarzem.

**Piłka plażowa — technika:**
- przewrotka z piłki w powietrzu (0,9–2,2 m), gdy zawodnik stoi tyłem do bramki; wolej z piłki do 1,4 m (pole `technika`, klipy `strzalPrzewrotka` i `strzalWolej` w studiu sesji 4);
- podania dłuższe niż 8 m górą (piasek);
- FIFA TSG, Beach Soccer World Cup 2024: 245 prób przewrotką, 31 celnych i 15 goli w pierwszych 16 meczach.

Częstość strzałów ustala silnik. Nagrania N1–N14 Gry B pokazują tylko piłkę 11-osobową, więc dla plaży nie ma odniesienia w Grze B.

Rdzeń 3D hali nie istnieje, więc kontrola jest funkcyjna (parytet 199).
## Poziom trudności
Tylko czas reakcji i szum decyzji (`TRUDNOSC_AI`), tylko dla drużyny przeciwnej graczowi (`graczSd`); reguły te same. Szum stały
w oknie reakcji (decyzja nie „drga” co tick), z hasza (ziarno, zawodnik, okno).

## Testy
`npx tsx scripts/parytet-trybow/tester.ts --tylko 190-196`.

## Zmęczenie w tempie biegu (G6-53)

Tempo dojścia bez zadania pilnego mnożone przez `ZM_A + ZM_B × kondycja / 100` (ZM_A = 0,6 — **MODEL**); kondycja z migawki
(`1 − zmecz` ciała w rdzeniu sesji 4). Sprinty pilne (pressing, pościg, wybieg) zostają bez zmian — maleje tylko vMax rdzenia.

| Bieg > 14,4 km/h, m na zawodnika na 15 min | 0–15 | 15–30 | 30–45 | 45–60 | 60–75 | 75–90 | ostatnie vs pierwsze |
|---|---|---|---|---|---|---|---|
| Bradley i in. 2009 (J Sports Sci 27:159, Premier League) | — | — | — | — | — | — | −20% do −26% |
| 3D przed (bez czynnika) | 609 | 722 | 545 | 656 | 705 | 570 | −6% |
| 3D po (ZM_A 0,6; 6 meczów, `scripts/mecz3d-ai/pozycje.ts`) | 591 | 684 | 498 | 580 | 601 | 459 | −22% |

Przegląd: ZM_A 0,8 → −13%, 0,4 → −33%, 0,1 → −44%.

**Kondycja z silnika (G6-55):** AI bierze mniejszą z dwóch wartości: kondycję ciała z rdzenia 3D (`1 − zmecz`) i kondycję zawodnika
z silnika (`s.zawodnicy[id].kondycja`, ta sama, wg której trener zdejmuje zmęczonych). Zawodnik zmęczony w silniku (np. po
poprzednim meczu albo przed zmianą) biega w 3D wolniej. Wchodzący z ławki ma świeże ciało i swoją kondycję z silnika. W laboratorium
3D (zawodnicy wypoczęci) bez zmiany: −22%. Test: sekcja 192 (kondycja 40 → wolniejsze dojście 111/111).

## Bramkarz sterowany przez gracza (G6-52, kariera zawodnika)

- Piłka u bramkarza gracza (bez stałego fragmentu): dwaj obrońcy najbliżsi własnej bramki rozchodzą się na boki pola karnego —
  cel 18 m od linii bramkowej, 20 m od osi boiska (lewy na lewo, prawy na prawo) — krótka opcja do wyprowadzenia (**MODEL**:
  wyprowadzenie z rozstawionymi stoperami; szerokość pola karnego 40,32 m — Przepis 1 IFAB 2025/26).
- Zawsze przy bramkarzu gracza: żaden zawodnik z pola nie ma celu w polu bramkowym (5,5 m × 18,32 m, Przepis 1) — cel
  przesuwany na 6 m od linii, żeby nie zasłaniać bramkarza.
- Wołanie o piłkę (`wolaPilke`) działa także przy bramkarzu gracza (okna 1,5 s, wolny kolega 8–35 m).
- Test: sekcja 192 testera parytetu (30/30 migawek).
- **Wybór wznowienia (G6-57):** pole migawki `zamiarBramkarza` ("krotko" | "dlugo", rdzeń sesji 4 z wejścia gracza; brak = krótko).
  Przy „dlugo” stoperzy nie rozchodzą się. Dwaj napastnicy idą pod piłkę (62% długości boiska, nie za linią spalonego, ±5 m od osi),
  a środkowy pomocnik najbliżej osi — pod drugą piłkę 8 m za nimi (**MODEL**). Test: sekcja 192 (30/30).

## A/B: Yuka (punkt 22 WSPOLNE_ZASADY) — wniosek: zostaje własne AI

Yuka 0.7.8 (MIT) liczy prędkość dojścia `ArriveBehavior` jako odległość / hamowanie (limit: prędkość maksymalna) i ma siły
sterujące (seek, separation, pursuit). Fizykę ruchu (przyspieszenia, siły) ma u nas rdzeń sesji 4, a AI podaje cel i prędkość.
Odpowiednikiem w Yuce jest więc dobór prędkości dojścia. Wariant B: `tempo` bez zadania pilnego = `ArriveBehavior.calculate`
(prawdziwa biblioteka, poza repo), te same cele, mnożniki pozycji i zmęczenia. Lab sesji 4, 40 meczów (aac74d69d + ta gałąź):

| Miara | A: nasze `tempo` | B: Yuka, hamowanie 3 (domyślne) | B: Yuka, hamowanie 6 | Norma |
|---|---|---|---|---|
| dystans zawodnika z pola | 9,88 km | 8,68 km | 6,92 km | 10,43 ± 1 |
| > 20 km/h | 958 m | 1955 m | 1018 m | 900 ± 300 |
| sprinty > 25 km/h | 50,3 | 103,3 | 52,3 | 48 ± 16 |
| najwyższa prędkość | 35,8 | 36,6 | 35,1 | ≤ 37,6 |
| kształt w obronie (długość × szerokość) | 39,4 × 42,9 m | 39,1 × 43,1 m | — | jak wyżej |
| ms/tick, Android ×6 (mediana z 3, rozgrzewka) | 0,57 | 0,62 (hamowanie 6) | — | — |

Wzór liniowy nie trafia jednocześnie w dystans i w sprinty: przy hamowaniu 3 jest za szybko, przy 6 za mało biegu. Nasze
`tempo` jest odcinkowe i skalibrowane do danych (Bradley 2009, FIFA), więc trafia w oba. Gole, strzały, podania i parytet
z silnikiem są w obu wariantach takie same, a kształt drużyny bez różnicy. Yuka nie wchodzi (zapadka: nie lepiej). Separacji
z Yuki nie potrzeba, bo odstępy kolegów ustawiają jawne reguły (6 m od zawodnika gracza, krycie, wsparcie 8–15 m).

## Karny i rożny — poprawki ze zgłoszenia sesji 4 (G4.24 C)

- **Karny (IFAB Przepis 14.1):**
  - bramkarz broniących stoi na linii bramkowej między słupkami (wcześniej szedł ścieżką wyjścia sam na sam, ok. 4 m przed linią);
  - na punkcie stoi tylko zawodnik z piłką od rdzenia; wykonawca z planu, który piłki nie ma, staje za łukiem;
  - reszta jest poza polem karnym i ≥ 9,15 m od punktu (API taktyki);
  - test: sekcja 192, 20/20.
- **Rożny w ataku:** liczba w polu strzału zależy od wyniku i czasu, wg Casal, Losada, Maneiro, Ardá 2017 (*RIMCAFD* 17(68):715–728,
  902 rożne Euro 2012 i MŚ 2010): przy remisie i prowadzeniu 2–5 atakujących, przy porażce w 60–90′ 6 i więcej.
  - Wcześniej było stałe 4.
  - Teraz drużyna goniąca wynik w 60–90′ zostawia jednego asekurującego, a reszta wchodzi w pole karne (pole `stan` zapytania taktyki).
  - Zgłoszone „5–7 z transmisji” nie ma potwierdzenia w danych dla remisu, więc przy remisie zostaje 4 (w przedziale 2–5).
  - Test: sekcja 192 (20/20, 20/20).

## Licencje źródeł danych i narzędzi (G6-72)

| Źródło | Licencja / warunki | Użycie w grze |
|---|---|---|
| Yuka 0.7.8 | MIT | tylko A/B poza repo (punkt 22); nie wchodzi |
| StatsBomb Open Data (github.com/statsbomb/open-data) | „StatsBomb Public Data User Agreement”: pkt 1.2.1 zakaz udostępniania danych osobom trzecim; pkt 1.2.2 zakaz „commercially exploit the data or any analysis derived from the use of the Service”; przy publikacji wymagane oznaczenie źródła i logo StatsBomb (README repozytorium) | **NIE używane.** Liczby kalibracji w grze byłyby analizą pochodną; przy grze komercyjnej naruszałoby to pkt 1.2.2. Decyzja o ewentualnym niekomercyjnym użyciu należy do gracza (właściciela projektu) |
| Badania naukowe (Bradley 2009, Casal 2017, Bauer & Anzer 2021…) | cytowanie liczb z publikacji | wartości opisane w sekcjach wyżej |
| Przepisy IFAB / FIFA (futsal, plaża) | teksty publiczne, cytaty krótkie | zasady gry, cytaty ze stroną |
