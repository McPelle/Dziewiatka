# KONTROLA PRZED WYSŁANIEM: etap 8 (moduły stadionu sesji 7 i kamera TV z Mecz3D), sesja 3

## 1. Gra B obok, z tych samych ujęć
- `kadr_N4_hala_arena.jpg` ↔ **N4 01:38**: niska kamera przy linii środkowej, skierowana na trybunę naprzeciw, z pasem band LED przed pierwszym rzędem.
- `bylo_jest_TV.jpg` (JEST) ↔ **N1 00:48**: kamera TV z wysokości, panorama za piłką w stronę bramki.
- Klatki Gry B służą tylko do porównania i nie trafiają do repozytorium.

## 2. Było → jest dla każdego punktu poprzedniej recenzji
Sedno recenzji: własne, uproszczone trybuny, bandy, maszty, ławki, światło i tłum zamiast wspólnych modułów.

| Punkt | Było | Jest | Zrzut |
|---|---|---|---|
| Trybuny hali | Własne podesty, fasady i krzesełka. | `zbudujTrybuneModulowa` (sesja 7): rzędy według Green Guide, przejścia ze stopniami, krzesełka 3D z LOD, balustrada przed pierwszym rzędem. Obrys mieści się w ścianach w 60/60 wariantów (kontrola liczbowa). | `bylo_jest_N4.jpg`, góra |
| Trybuny areny | Własne rury i pokłady. | `zbudujTrybuneModulowa({ rusztowanie: true })`: stopnie na rurach, otwarty tył, poręcz tylna. Membrana dachu z generatora jest liczona z obrysu modułu. | `bylo_jest_N4.jpg`, dół |
| Bandy | Własne płyty z grafiką. | `zbudujBandy(…, pole, strefa)` (sesja 7): ekran LED 4K, emisja pod bloom, rotacja reklam (`ledy.aktualizuj`, w podglądzie i w `stadionFP`). Bandy stoją za wiatami ławek (`zZaLawkami`), więc strefa zmian zostaje wolna. Marki są fikcyjne. | `bylo_jest_N4.jpg`, `bylo_jest_TV.jpg` |
| Maszty areny | Własny maszt. | `zbudujMaszt(20, 3, 4)` (sesja 7), obrócony na środek boiska (`atan2(x, z)`). | `obchod360_arena.jpg` |
| Ławki areny i stolik | Krzesła z daszkiem. | `zbudujLawkeRezerwowych` i `zbudujStanowiskoCzwartego` (sesja 7). Przód wiaty stoi 1,35 m od linii. | `bylo_jest_TV.jpg`, dół |
| Ławki hali | Bez zmian, świadomie. | Wiata z poliwęglanu to wymóg stadionowy (UEFA SIR art. 8.01). W halach futsalowych ławki stoją bez zadaszenia. | — |
| Kamera | Własne pozycje. | Operator TV z Mecz3D (`operatorTV`: wariant małego boiska, kamera 9 m nad ziemią, 13 m za linią, `fovBazowy`). W hali kamera stoi na galerii 6,5 m za linią, wewnątrz budynku. Tak jest w podglądzie i w skrypcie zrzutów. | `bylo_jest_TV.jpg` |
| Światło i obraz | — | Bez zmian od etapu 7: łańcuch obrazu Mecz3D (bloom TV i OutputPass). | — |
| Tłum | `tlumFP` na własnych miejscach. | `tlumFP` na miejscach `MiejscaKibicow` z modułu (`miejscaZModulu`), z tym samym DNA, ubiorem i ruchem co na stadionie. | `bylo_jest_N4.jpg` |
| Przepis 1, bandy | Bandy areny 1 m od linii. Za linią końcową wychodziło 0,6 m do siatki bramki (za mało). | Bandy areny stoją 2 m od linii, więc do siatki (głębokość 1 m) jest 1,15 m. Bandy hali stoją 1,6 m od linii, co daje 1,17 m do siatki. | `bylo_jest_TV.jpg` |

## 3. Werdykt w 7 kryteriach (względem Gry B, uczciwie)
1. **Kształt i detal: lepiej niż było.** Trybuny mają teraz przejścia, stopnie i balustrady. Względem Gry B jest nadal **gorzej**: obiekty hali i plaży są małe, bez dachu stadionu i pierścienia LED.
2. **Materiały:** tak samo jak było (parkiet, PU i piasek 4K bez zmian).
3. **Światło i cienie:** tak samo (łańcuch Mecz3D).
4. **Ludzie: gorzej niż Gra B.** To moduł `kibic3d` sesji 5; sesja 3 go nie zmienia, tylko używa.
5. **Ruch:** tak samo. Bandy LED mają teraz rotację reklam.
6. **Kamera: tak samo jak mecz 11-os.** (ten sam operator TV).
7. **Otoczenie: lepiej niż było** (etap 8b: drzewa to impostory z atlasu sesji 7, zrzut `bylo_jest_drzewa.jpg`). Etap 8c: kępy trawy 3D zastąpiła faktura gruntu otoczenia sesji 7 (`bylo_jest_trawa.jpg`). Względem Gry B jest nadal **gorzej**, bo otoczenie areny jest proste (park lub morze, bez zabudowy).

W kryteriach 4 i 7 jest „gorzej” względem Gry B. Zgłaszam to, zamiast zaznaczać ✓.

## 4. Kanciatość, prześwity, przenikanie, migotanie
0 w sprawdzonych ujęciach: `obchod360_hala.jpg` (8 kierunków z wnętrza) i `obchod360_arena.jpg` (8 kierunków z zewnątrz). Jasne kliny w dwóch dolnych rogach areny to dno jeziora pod kamerą orbitalną, która wisi nad wodą.

## 5. Słabe urządzenia
Zastępczy profil słabego telefonu: CPU spowolnione 6×, 1170×540, lekka grafika, SwiftShader. Liczby to mediana z 3 przebiegów po 40 klatek, czas wysyłki klatki po stronie CPU. To nie jest pomiar na prawdziwym iPhonie SE2/XR ani na Mali-G52.

| Wariant | Hala JEST | Hala BYŁO | Arena JEST | Arena BYŁO |
|---|---|---|---|---|
| Wywołania rysowania | 183 | 186 | 61 | 70 |
| Trójkąty | 0,16 mln | 0,28 mln | 0,37 mln | 0,45 mln |
| Klatka CPU×6 | 6,7 ms | 5,1 ms | 4,5 ms | 5,0 ms |

Rozrzut pojedynczych przebiegów wynosi ±3 ms. Wszystkie wyniki są poniżej budżetu 16,7 ms (60 kl./s).

## 6. Mechanika
- Rotacja band LED: `ledy.aktualizuj(dt)` co klatkę (podgląd i `stadionFP.aktualizuj`).
- Zegar tablicy bez zmian: futsal 20:00, plaża 12:00.
- Generator: 300 hal i 300 aren, unikalność elementów, determinizm, 0 naruszeń (przekrój 100 zielony).

## Etap 8d: arena po recenzji (maszty w kadrze TV, drzewa, niebo, trawa)
| Punkt recenzji | Było | Jest | Zrzut |
|---|---|---|---|
| Maszty w kadrze TV | 4–6 masztów 20 m za trybuną N i na końcach przecinały kadr. | Maszty stoją daleko za kamerą TV (`POZ_MASZTOW`, z = S/2 + 32). Stronę naprzeciw oświetlają naświetlacze na tylnej ramie trybuny N (maszt sesji 7 w skali 1:2), jak na arenach BSWW. Przegląd kadrów jest w parytecie 100: 2880 punktów, 3 rozmiary boiska, 16:9 i 19,5:9, panorama operatora po całej długości oraz kamera niska. W kadrze 0. Cień popołudniowy kończy się przed linią boczną. | `bylo_jest_maszty_niebo.jpg` |
| Drzewa | Własne karty liści. | `zbudujDrzewa` sesji 7 (atlas, lato). | `bylo_jest_drzewa.jpg` |
| Niebo | Własny shader. | `zbudujNiebo` z planu `pogodaSwiatlo` (jak Mecz3D): słońce z miasta, daty i godziny, chmury fbm, ekspozycja i kolor mgły z planu. Podgląd przyjmuje lipiec, 17:00 (MODEL); w meczu plan bierze Mecz3D z terminarza. Odblask na morzu liczony z tego samego słońca. | `bylo_jest_maszty_niebo.jpg` |
| Kępy trawy | Własne karty 3D. | `teksturaGruntu` sesji 7. | `bylo_jest_trawa.jpg` |

- Kanciatość, prześwity, przenikanie, migotanie: 0 w kadrach N4, TV i obchodu.
- Lekka arena (CPU×6, 1170×540): 49 wywołań rysowania, 0,35 mln trójkątów, klatka 2,0–2,9 ms (było 4,5 ms).
- Werdykt (7 kryteriów, względem Gry B):
  - otoczenie i światło: lepiej niż było (wspólne moduły);
  - kamera: tak samo jak w meczu 11-os.;
  - ludzie: nadal gorzej (kibic3d, sesja 5).

## Etap 8e: morze i horyzont za trybunami
| Punkt recenzji | Było | Jest | Zrzut |
|---|---|---|---|
| Morze jako płaski jasny pas | Woda kończyła się 650 m od brzegu i przechodziła w stały kolor mgły (inny niż horyzont nieba). | Barwy odbicia i horyzontu pochodzą ze wspólnego nieba (`koloryNieba`, Mecz3D). Płaska woda bez fal ciągnie się do zasięgu kamery meczu (900 m). Przy 860 m ma pełny kolor horyzontu nieba, więc styk jest gładki. Przy niskiej kamerze zmiana jest subtelna. | `bylo_jest_morze.jpg`, góra |
| (nowe, wykryte przy przeglądzie) Dach trybuny S w kadrze TV | Membrana dachu trybuny po stronie kamery zasłaniała pół kadru operatora TV. | Trybuna S nie ma dachu (nad nią stoi podest kamery głównej, MODEL). Przegląd 14 aren z kamery TV: kadr czysty. | `bylo_jest_morze.jpg`, dół; `przeglad_14_aren_TV.jpg` |

Lekka arena nad morzem (nr 6): 58 wywołań rysowania, 0,16 mln trójkątów.
