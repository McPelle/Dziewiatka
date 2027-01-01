# Plan 2.4.0–2.7.0: ruch, triki, emocje i realia meczu

Jeden mechanizm dla czterech punktów: EM1 (radość, zawód, koniec meczu), EK1 (triki, żonglerka, strzały ekwilibrystyczne), RN1 (ruch wszystkich ludzi) i SM1 (prawdziwe realia). Dane: [RUCHY_TRZY_DYSCYPLINY.md](RUCHY_TRZY_DYSCYPLINY.md) i [SMACZKI_TRZY_DYSCYPLINY.md](SMACZKI_TRZY_DYSCYPLINY.md), oba składane z `docs/ruchy/`.

## Zasada
Nic, co jest, nie powstaje od nowa. Zostają trzy silniki gry, fizyka piłki, klipy studia ruchu i modele. Dochodzi jedna warstwa: **plan ruchu**, który układa się z części i prowadzi ciało.

## Jak to działa
1. **Silnik gry decyduje** (już dziś: odbiór, strzał, zwód, obrona). Nowe: zamiast „zwód” wybiera rodzaj z tabeli dyscypliny. Waga = częstość z tabeli × umiejętności osoby × poziom ligi × sytuacja (miejsce, rywal, wynik, zmęczenie, nawierzchnia). „Nie występuje” ma wagę zero.
2. **Plan ruchu** to lista zdarzeń w czasie: kroki, kontakty z piłką (którą nogą, którą częścią stopy, z jaką prędkością), tor ciała, chwila ryzyka, lądowanie, podniesienie się. Ten sam plan czyta silnik (piłka leci od prawdziwego uderzenia, rywal może trafić w chwilę ryzyka) i obraz.
3. **Ciało** powstaje z planu: język póz ze studia ruchu (`scripts/silnik/ruch`, `scripts/studio-ruchu/ruch`) przeniesiony do gry. Miednica, tułów, głowa, każda ręka i noga mają własne tory, stopy trzymają się podłoża, piłka jest przy stopie w klatce kontaktu. Klip studia jest podstawą, części dokładają się na nim.
4. **Bez powtórek**: każde wykonanie ma ziarno (osoba, mecz, minuta, numer zdarzenia) i odcisk. Odcisk bez liczb (sam układ części) też nie może wrócić u tej samej osoby. Wspólne dla EM1, EK1, RN1.
5. **Osoba ma swój styl**: wzrost, waga, wiek, temperament, zmęczenie, pogoda, wynik i minuta zmieniają chód, bieg, postawę, tempo i ręce. Styl jest stały, wykonanie za każdym razem trochę inne.

Dyscypliny mają osobne pakiety części, bo inne jest podłoże, but (korki, płaska podeszwa, boso), piłka, odbicie i lądowanie.

## Co w której łatce
Liczby: wiersze tabeli ruchów (nowe + urealnione) oraz smaczki (nowe + urealnione).

| Łatka | 11 na 11: ruchy | futsal: ruchy | plaża: ruchy | 11 na 11: smaczki | futsal: smaczki | plaża: smaczki |
|---|---|---|---|---|---|---|
| 2.4.0 | 47 + 29 | 46 + 32 | 44 + 48 | 4 + 7 | 4 + 8 | 6 + 11 |
| 2.5.0 | 25 + 13 | 27 + 17 | 27 + 17 | 5 + 2 | 5 + 1 | 4 + 0 |
| 2.6.0 | 0 + 1 | 1 + 1 | 2 + 1 | 1 + 0 | 0 + 0 | 0 + 0 |
| 2.7.0 | 0 + 0 | 0 + 0 | 0 + 0 | 1 + 0 | 1 + 0 | 0 + 0 |
| już w grze | 72 | 68 | 52 | 22 | 23 | 18 |

| Łatka | Na pewno |
|---|---|
| **2.4.0** (do 8.01, najpóźniej 12.01) | Mechanizm z próbą 10 000. **EM1** w trzech dyscyplinach: gol, strata, koniec meczu, ławki i sztab. **EK1 rdzeń**: plaża (podbicie, prowadzenie w powietrzu, cztery przewrotki, nożyce, blok plecami, ochrona z przepisu 12), hala (podeszwa, rolka, ruleta, elastico, fałszywy strzał i podanie, wolej po rożnym i aucie, szpic z prawdziwą częstością), 11 (przekładanki, ruleta, siatka, puszczenie bokiem, nawrót, piętka, zewnętrzna, krzyżak, nożyce, przewrotka, szczupak). **RN1 rdzeń**: stały chód, bieg i postawa, czekanie, trenerzy, ławka, podający. Kalibracja hali i plaży: rożne, auty nogą, strzały bramkarzy, szpic. Lista typów goli dla statystyk i komentarza. Arkusze 12 trików, 12 strzałów i 12 żonglerek klatka po klatce i film na dyscyplinę. Dwie poprawki pamięci odłożone z 2.3.0. |
| **2.5.0** | Tęcza, przerzut nad rywalem, minięcie bramkarza, obrót z rywalem na plecach, wybicia ekwilibrystyczne, blok twarzą i stopą, karny podcięty, rotacje na plaży, obiegnięcie, pokazywanie rękami, gesty sędziów z drobnymi różnicami, medycy, operatorzy. |
| **2.6.0** | Przepychanki, rzadkie sytuacje z przepisów, druga runda uśmiechów, gestów i rozmów, smaczki z nagrań gracza. |
| **2.7.0** | Technologia linii, wideo na życzenie trenera, dalszy wzrost listy. |

## Próby stałe
- 10 000 trików, 10 000 strzałów, 10 000 żonglerek, 10 000 reakcji i 10 000 kroków na dyscyplinę: zero takich samych odcisków, sąsiednie wykonania różnią się widocznie, to samo ziarno daje to samo.
- **Częstość**: 200 meczów na dyscyplinę; liczba każdego rodzaju na mecz mieści się w przedziale z tabeli, rodzaje „nie występuje” mają zero, kolejność przewrotek i nożyc: plaża, potem 11 i hala; najwięcej podań na minutę w hali.
- **Równowaga**: gole, strzały, faule i posiadanie przed i po w granicach ±3%.
- **Kontakt**: stopa przy piłce w klatce uderzenia (do 2 cm), lot od uderzenia, lądowanie bez wiszenia, bez ślizgania stóp, bez przenikania i bez skręconych stawów.
- **Pamięć i płynność** jak w 2.3.0: cały mecz, dwa z rzędu, trzy dyscypliny, „Słaby” i 4K; po gwizdku żaden krok dłuższy niż 200 ms.

## Kolejność
| Dzień | Praca |
|---|---|
| 2.01 | język póz w grze, plan ruchu, kontakt stopy z piłką, lądowanie, próba 10 000; opis formatu dla trybun (`docs/FORMAT_RUCHU.md`) |
| 3.01 | EK1 plaża z ochroną przewrotki, blokami i bramkarzem |
| 4.01 | EK1 hala i 11, triki z umiejętnościami, przycisk ZWÓD (kierunek, przytrzymanie, pociągnięcie), trening |
| 5.01 | EM1 w trzech dyscyplinach |
| 6.01 | RN1 rdzeń, smaczki 2.4.0, kalibracja częstości |
| 7.01 | pełny zestaw prób, arkusze i filmy |
| 8.01 | oddanie; do 12.01 zapas na poprawki |

## Z czym porównane
| Punkt | Wzorzec |
|---|---|
| EM1 | 366 policzonych goli Ligi Mistrzów (badania gestów), nagrania gracza, cieszynki w dużych grach piłkarskich |
| EK1 | raporty FIFA z MŚ plażowych 2021, 2024 i 2025 oraz z MŚ w futsalu 2024, podręczniki FIFA, badanie 43 technik strzeleckich, nagrania gracza; układ sterowania: lista ok. 73 trików w pięciu stopniach trudności i 9 żonglerek w najnowszej dużej grze |
| RN1 | badania ruchu w Premier League, elitarnym futsalu i na plaży, nagrania gracza |
| SM1 | przepisy IFAB 2026/27, FIFA futsal 2025/26, FIFA piłka plażowa 2024/25 |

W opisach dużych gier nie ma mechanizmu „nic się nie powtarza”; opisują biblioteki gotowych ruchów.

## Czego brakuje
- **Liczb**: 121 wierszy na 11, 104 w futsalu i 79 na plaży nie ma liczby na mecz w żadnym znalezionym źródle (np. przewrotki i przekładanki na 11, rodzaje zwodów w futsalu). Do czasu źródła silnik traktuje je jak rzadkie (MODEL).
- **Nagrań**: triki podeszwą i pojedynki 1 na 1 z bliska w hali; rozegrania autów i rożnych w hali; żonglerka i gra zespołu w powietrzu na plaży; rzuty i gra nogami bramkarza na plaży; pojedynki na skrzydle na 11 w ujęciu z bliska; mecze niskich lig.
