# Plan 2.4.0–2.7.0: ruch, triki, emocje i realia meczu

Jeden mechanizm dla czterech punktów: EM1 (radość, zawód, koniec meczu), EK1 (triki, żonglerka, strzały ekwilibrystyczne), RN1 (ruch wszystkich ludzi) i SM1 (prawdziwe realia). Dane: [RUCHY_TRZY_DYSCYPLINY.md](RUCHY_TRZY_DYSCYPLINY.md) i [SMACZKI_TRZY_DYSCYPLINY.md](SMACZKI_TRZY_DYSCYPLINY.md), oba składane z `docs/ruchy/`.

## Zasada
Nic, co jest, nie powstaje od nowa. Zostają trzy silniki gry, fizyka piłki, klipy studia ruchu i modele. Dochodzi jedna warstwa: **plan ruchu**, który układa się z części i prowadzi ciało.

**Jeden poziom jakości** (11, hala, plaża): nowe i dotychczasowe ruchy mają wyglądać tak samo dobrze, żaden nie może być bardziej ani mniej dopracowany od drugiego.
1. Każdy ruch przechodzi przez ten sam plan ruchu: stopy, kolana, miednica, tułów, barki, głowa, wzrok, twarz, dłonie z palcami, strój, kontakt z piłką, lądowanie i wstawanie; ta sama płynność i te same próby.
2. Wiersze „JEST” też są przeglądane. Ruch, który odstaje od nowych, przechodzi na „UREALNIĆ”.
3. Próba przed każdą łatką: nowy i stary ruch obok siebie, klatka po klatce, w każdej dyscyplinie. Jeśli widać, który jest starszy, łatka nie jest gotowa.
4. Ruch, który nie osiąga poziomu, czeka na następną łatkę. Jakości się nie obniża.

**Jeden poziom ludzi (JL1)**, punkt stały i nadrzędny: sztab, rezerwowi, medycy, sędziowie, fotografowie, operatorzy kamer, podający piłki i ochrona wyglądają tak samo żywo jak zawodnicy z pola, w 11, hali i na plaży (widzowie i służby na trybunach: sesja Kibice; twarze i skóra: sesja Grafika).
1. Mruganie i spojrzenie każdej osoby z bliska: oczy idą za piłką pierwsze, głowa za nimi, a wzrok czasem ucieka na trenera, rywala albo zegar.
2. Mimika zależy od meczu: bramka, pudło, kartka, wynik, końcówka, i od tego, po czyjej stronie stoi osoba.
3. Drobne ruchy w bezruchu (oddech, ciężar ciała, dłonie) z tego samego zapisu co u zawodników (`docs/FORMAT_RUCHU.md`), każdy we własnym rytmie.
4. „Słaby” nie cięższy niż w 2.3.0: z daleka rzadsze liczenie i mniejszy zakres, bez osobnych bibliotek ruchów.
5. Na arkuszu te osoby stoją obok zawodnika w tym samym ujęciu.

## Jak to działa
1. **Silnik gry decyduje** (już dziś: odbiór, strzał, zwód, obrona). Nowe: zamiast „zwód” wybiera rodzaj z tabeli dyscypliny. Waga = częstość z tabeli × umiejętności osoby × poziom ligi × sytuacja (miejsce, rywal, wynik, zmęczenie, nawierzchnia). „Nie występuje” ma wagę zero.
2. **Plan ruchu** to lista zdarzeń w czasie: kroki, kontakty z piłką (którą nogą, którą częścią stopy, z jaką prędkością), tor ciała, chwila ryzyka, lądowanie, podniesienie się. Ten sam plan czyta silnik (piłka leci od prawdziwego uderzenia, rywal może trafić w chwilę ryzyka) i obraz.
3. **Ciało** powstaje z planu: język póz ze studia ruchu (`scripts/silnik/ruch`, `scripts/studio-ruchu/ruch`) przeniesiony do gry. Miednica, tułów, głowa, każda ręka i noga mają własne tory, stopy trzymają się podłoża, piłka jest przy stopie w klatce kontaktu. Klip studia jest podstawą, części dokładają się na nim.
4. **Bez powtórek**: każde wykonanie ma ziarno (osoba, mecz, minuta, numer zdarzenia) i odcisk. Odcisk bez liczb (sam układ części) też nie może wrócić u tej samej osoby. Wspólne dla EM1, EK1, RN1.
5. **Osoba ma swój styl**: wzrost, waga, wiek, temperament, zmęczenie, pogoda, wynik i minuta zmieniają chód, bieg, postawę, tempo i ręce. Styl jest stały, wykonanie za każdym razem trochę inne.

Dyscypliny mają osobne pakiety części, bo inne jest podłoże, but (korki, płaska podeszwa, boso), piłka, odbicie i lądowanie.

## Co w której łatce
Liczby: wiersze tabeli ruchów (nowe + urealnione) oraz smaczki (nowe + urealnione).

<!-- liczby -->
| Łatka | 11 na 11: ruchy | Futsal: ruchy | Plaża: ruchy | 11 na 11: smaczki | Futsal: smaczki | Plaża: smaczki |
|---|---|---|---|---|---|---|
| 2.4.0 | 67 + 34 | 68 + 37 | 59 + 61 | 9 + 8 | 8 + 9 | 10 + 12 |
| 2.5.0 | 47 + 14 | 48 + 20 | 48 + 20 | 5 + 2 | 5 + 1 | 4 + 0 |
| 2.6.0 | 5 + 2 | 7 + 1 | 7 + 1 | 1 + 0 | 0 + 0 | 0 + 0 |
| 2.7.0 | 0 + 0 | 0 + 0 | 0 + 0 | 1 + 0 | 1 + 0 | 0 + 0 |
| już w grze | 76 | 70 | 53 | 22 | 24 | 18 |
<!-- koniec liczb -->

| Łatka | Na pewno |
|---|---|
| **2.4.0** (kod 8.01, próby 9.01, oddanie 10.01, najpóźniej 12.01) | Mechanizm z próbą 10 000 oraz **EM1** w trzech dyscyplinach. Potem w tej kolejności, od najbardziej widocznych: **plaża** (podbicia, żonglerka w biegu i z rywalem na plecach, przewrotki, nożyce, przejścia z żonglerki w strzał, blok plecami, ochrona z przepisu 12, strzelający bramkarz, ustawienia 3–1 i 2–2); **hala** (gra podeszwą, rolka, ruleta, elastico, fałszywy strzał i podanie, wolej po rożnym i aucie, szpic z prawdziwą częstością, auty nogą i rożne); **11** (przekładanki, siatka, puszczenie bokiem, nawrót, piętka, zewnętrzna, woleje, nożyce, szczupak, głowa ze skrętem). **RN1 rdzeń**: stały chód, bieg i postawa, czekanie, trenerzy, ławka, podający. Lista typów goli dla statystyk i komentarza. Arkusze 12 trików, 12 strzałów i 12 żonglerek klatka po klatce i film na dyscyplinę. Dwie poprawki pamięci odłożone z 2.3.0. **JL1**: ludzie przy boisku na poziomie zawodników. Nic z tej listy nie przechodzi do 2.5.0. |
| **2.5.0** | Pozostałe woleje (z wyskoku, w poprzek, zewnętrzną), piętą z powietrza, klatką, bez rotacji, ślizgiem, tęcza, przerzut nad rywalem, minięcie bramkarza, obrót z rywalem na plecach, blok twarzą i stopą, karny podcięty, ustawienia 4–0 i 2–2 w hali, rotacje na plaży, rozgrzewka bramkarzy, noszowi, delegat, wyprowadzenie drużyn, medycy, operatorzy, gesty sędziów z drobnymi różnicami. |
| **2.6.0** | Najrzadsze techniki strzału (skorpion, podeszwą z powietrza, lob z wyskoku), sędzia przy monitorze, przepychanki, rzadkie sytuacje z przepisów, druga runda uśmiechów, gestów i rozmów, smaczki z nagrań gracza. |
| **2.7.0** | Technologia linii, wideo na życzenie trenera, dalszy wzrost listy. |

## Próby stałe
- 10 000 trików, 10 000 strzałów, 10 000 żonglerek, 10 000 reakcji i 10 000 kroków na dyscyplinę: zero takich samych odcisków, sąsiednie wykonania różnią się widocznie, to samo ziarno daje to samo.
- **Częstość**: 200 meczów na dyscyplinę; liczba każdego rodzaju na mecz mieści się w przedziale z tabeli, rodzaje „nie występuje” mają zero, kolejność przewrotek i nożyc: plaża, potem 11 i hala; najwięcej podań na minutę w hali.
- **Równowaga**: gole, wyniki i faule przed i po w granicach ±3%. Rożne, auty nogą, strzały bramkarza, przewrotki i szpice w hali i na plaży idą do prawdziwych liczb, więc ich ta granica nie dotyczy; gole na mecz porównane z prawdziwymi (futsal MŚ 2024: 6,96, plaża wg raportu FIFA). To samo dla trenera i kariery zawodnika.
- **Jeden poziom**: nowy i stary ruch obok siebie, klatka po klatce (arkusz na dyscyplinę).
- **Kontakt**: stopa przy piłce w klatce uderzenia (do 2 cm), lot od uderzenia, lądowanie bez wiszenia, bez ślizgania stóp, bez przenikania i bez skręconych stawów.
- **Pamięć i płynność** nie gorsze niż w 2.3.0 („Słaby” nie cięższy): cały mecz, dwa z rzędu, trzy dyscypliny, „Słaby” i 4K; po gwizdku żaden krok dłuższy niż 200 ms.

## Kolejność
| Dzień | Praca |
|---|---|
| 2.01 | język póz w grze, plan ruchu, kontakt stopy z piłką, lądowanie, próba 10 000; opis formatu dla trybun (`docs/FORMAT_RUCHU.md`) |
| 3.01 | EK1 plaża z ochroną przewrotki, blokami i bramkarzem |
| 4.01 | EK1 hala i 11, triki z umiejętnościami, przycisk ZWÓD (kierunek, przytrzymanie, pociągnięcie), trening |
| 5.01 | EM1 w trzech dyscyplinach |
| 6.01 | RN1 rdzeń, smaczki 2.4.0, kalibracja częstości |
| 7.01 | JL1: sztab, rezerwowi, medycy, sędziowie, fotografowie, operatorzy i podający piłki żyją tak jak zawodnicy; ruchy, które już są, w tym samym zapisie co nowe |
| 8.01 | koniec kodu, arkusze i filmy |
| 9.01 | pełny zestaw prób |
| 10.01 | oddanie; do 12.01 zapas na poprawki |

## Z czym porównane
| Punkt | Wzorzec |
|---|---|
| EM1 | 366 policzonych goli Ligi Mistrzów (badania gestów), nagrania gracza, cieszynki w dużych grach piłkarskich |
| EK1 | raporty FIFA z MŚ plażowych 2021, 2024 i 2025 oraz z MŚ w futsalu 2024, podręczniki FIFA, badanie 43 technik strzeleckich, nagrania gracza; układ sterowania: lista ok. 73 trików w pięciu stopniach trudności i 9 żonglerek w najnowszej dużej grze |
| RN1 | badania ruchu w Premier League, elitarnym futsalu i na plaży, nagrania gracza |
| SM1 | przepisy IFAB 2026/27, FIFA futsal 2025/26, FIFA piłka plażowa 2024/25 |

W opisach dużych gier nie ma mechanizmu „nic się nie powtarza”; opisują biblioteki gotowych ruchów.

## Czego brakuje
- **Liczb**: duża część pól nie ma liczby na mecz w żadnym znalezionym źródle (np. przewrotki i przekładanki na 11, rodzaje zwodów w futsalu). Każde takie pole ma ocenę ze znakiem MODEL i podaną podstawę: policzone mecze, podręcznik, przepis albo podobny ruch. Następny krok: policzenie ich z nagrań, po pięć pełnych meczów na dyscyplinę.
- **Nagrań**: triki podeszwą i pojedynki 1 na 1 z bliska w hali; rozegrania autów i rożnych w hali; żonglerka i gra zespołu w powietrzu na plaży; rzuty i gra nogami bramkarza na plaży; pojedynki na skrzydle na 11 w ujęciu z bliska; mecze niskich lig.

## Włosy przed zbliżeniem (do zrobienia razem z kodem ruchów)

Dziś przez 2–16 klatek po cięciu na zbliżenie widać rzadszą fryzurę, bo gęsta liczy się dopiero wtedy, gdy głowa jest już duża. Reżyser ujęć zna następne ujęcie wcześniej, więc ma zamówić gęste włosy osoby chwilę przed cięciem
(`userData.przygotujGestosc` na siatce włosów, w tle) i ciąć, gdy są gotowe albo po najwyżej 0,5 s. Sprawdzian: `test-zblizen.mjs` liczy klatki od cięcia do pełnej fryzury, ma wyjść 0 we wszystkich zbliżeniach (11, hala, plaża).
Na „Słabym” bez zmian w pamięci: gęste włosy najwyżej kilku osób naraz, jak dotąd.
