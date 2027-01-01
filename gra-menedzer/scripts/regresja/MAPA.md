# Regresja wszystkich wydanych wersji — mapa pokrycia

Każda linia listy nowości (`src/data/wersja.json` → `historia`, od 1.0 do dziś) ma tu stałą kontrolę automatyczną albo
jest oznaczona jako **wizualne — bramka zrzutów** (`scripts/studio-grafiki/bramka.sh`: czysty wygląd, którego nie da się
sprawdzić bez przeglądarki). Kontrole uruchamia się przy KAŻDYM wydaniu:

* **łańcuch** — testery, które już uruchamia łańcuch wydania (paczki P2–P13, parytet trybów, łatki 1.13–1.19, …);
* **wszystkie.sh** — testery spoza łańcucha, potrzebne do pełnego pokrycia: `bash scripts/regresja/wszystkie.sh` (każdy z `timeout 1500`,
  wiersz `== <tester> EXIT <kod> (<s>s)`, kod wyjścia ≠ 0, gdy którykolwiek jest czerwony);
* **nowe: regresja/tester.ts** — małe kontrole pozycji bez własnego testera (sekcje „== <wersja> …”), też w `wszystkie.sh`.

Liczby w nawiasach to sekcje/punkty testera (jak w jego nagłówku). Wewnętrzne numery łatek (1.9–1.19, P2–P21) nie pokrywają się
z numerami wydań — przypisanie jest wg treści linii, nagłówków testerów i historii commitów.

## 2.3.0 (01.01.2027)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowy mecz 3D do włączenia (Ustawienia → Grafika): piłka 11-osobowa, hala i plaża, każda z własnym silnikiem ruchu, piłki i przepisów. Dawny mecz zostaje i działa domyślnie. | `mecz-aaa` [wszystkie.sh]; `mecz3d/kontrole` [wszystkie.sh]; próby nowego meczu: `public3d/mecz3d-nowy/narzedzia` |
| 2 | Nowe przyciski sterowania z przezroczystego szkła: strzał, podanie, prostopadłe, zwód, pressing, wślizg i kierowanie bramkarzem, sprint w joysticku. | `mecz-aaa` [wszystkie.sh]; próby palca: `public3d/mecz3d-nowy/narzedzia` |
| 3 | Dwanaście kamer w nowym meczu, z własną wysokością i zbliżeniem. | `public3d/mecz3d-nowy/narzedzia/test-kamery.mjs` |
| 4 | Trening w nowym silniku: rzuty wolne, karne i rożne, na trawie, w hali i na plaży. | `mecz3d/kontrole` [wszystkie.sh]; próby treningu: `public3d/mecz3d-nowy/narzedzia` |
| 5 | iPhone: mecz, stadion i stroje w 360° zajmują dużo mniej pamięci, a po meczu gra ją oddaje. Jakość wybrana w ustawieniach działa też w meczu. | `jakosc4k/naKarcie.test` [wszystkie.sh]; `stabilnosc` [wszystkie.sh] |
| 6 | Po nagłym zamknięciu gry wracasz do tej samej kariery, a jakość „Auto” sama się obniża. | `stabilnosc` [wszystkie.sh] |
| 7 | Zawodnicy nie zmieniają się już w klocki na wolnym telefonie: mecz czeka, aż wczytają się prawdziwe postacie. | `mecz3d/kontrole` [wszystkie.sh] |
| 8 | Awatary pojawiają się od razu, a pełne zdjęcia dochodzą chwilę później. | `jakosc4k/naKarcie.test` [wszystkie.sh] |
| 9 | Krótkie lajkry widać spod spodenek, przylegają do ciała; równa guma w pasie, proste herby i pasy na koszulkach. | `ubior` [wszystkie.sh] |
| 10 | Każdy klub i każda kadra w piłce 11-osobowej, hali i na plaży ma trzy stroje z pola i trzy bramkarskie. | `ubior` [wszystkie.sh] |
| 11 | Gładsza skóra i nadgarstki, owłosienie i budowa ciała każdego zawodnika, naturalne usta i nosy, nowe twarze kobiet. | `twarze-mecz` [wszystkie.sh]; `ubior` [wszystkie.sh] |
| 12 | Zgody i kosy na każdym meczu: przyjaciele wspierają swoich, a ekipa ze zgodą z obiema drużynami nie przyjeżdża. | `kibice/wsparcieZgod` [wszystkie.sh] |
| 13 | Prowadzący doping sam układa przyśpiewki, a goście mają swojego; kordon przy sektorze gości. | `kibice/wulgarne` [wszystkie.sh] |
| 14 | Hala i plaża: zwykli widzowie i rodziny, bez ultrasów i rac. | `kibice/halaPlazaBezUltrasow` [wszystkie.sh] |
| 15 | Kluby grają derby i mecze okolicznościowe w prawdziwych strojach; prawdziwe barwy 26 klubów hali i plaży. | `ubior` [wszystkie.sh] |
| 16 | Komentator tylko mówi, bez napisów na ekranie; jeden przełącznik w ustawieniach. | `komentarz3d` [wszystkie.sh] |
| 17 | Piłki w dokładnym rozmiarze z przepisów, na murawie, w hali i na piasku. | `pilki-rozgrywek` [wszystkie.sh] |
| 18 | Kariera zawodnika z klubu europejskich pucharów: zawsze właściwa nazwa klubu, a wypożyczonego zawodnika sprzedaje klub macierzysty. | `kluby-uefa/karieryRynku` [wszystkie.sh] |
| 19 | Po stracie gola każdy zawodnik, bramkarz i ławka reagują inaczej, w piłce 11-osobowej, w hali i na plaży (nowy mecz). | `mecz3d/strataGola` [wszystkie.sh] |
| 20 | W meczu widać prawdziwe wzory koszulek: obręcze, szachownice, prążki, szarfy i połówki, także na słabszym telefonie. | `ubior` [wszystkie.sh] |

## 2.2.0 (31.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Zawodnicy: dokładniejsze twarze, włosy i mimika, każdy inny od stóp do głów, z prawdziwym wzrostem i wagą. | `twarze-mecz` [wszystkie.sh]; `latka166/test_unikalnosc_swiata` [wszystkie.sh] |
| 2 | Stroje: fałdy, mokry i zabrudzony materiał, równe kołnierze, mankiety i spodenki; jeden krój cyfr dla całej drużyny. | `ubior` [wszystkie.sh]; `kolnierze` [wszystkie.sh]; `komplet-meczowy` [wszystkie.sh] |
| 3 | Buty bez dwóch takich samych par, ze skarpetą i bez: własne kołki, język i sznurówki; gra pamięta je po wczytaniu. | `korki` [wszystkie.sh]; `komplet-meczowy` [wszystkie.sh] |
| 4 | Rękawice bramkarzy: każda para inna, z marką i nazwiskiem na pasku. | `ubior` [wszystkie.sh] |
| 5 | Piłki: każde rozgrywki mają swoją, z prawdziwych zdjęć albo własną z herbem związku; co sezon nową. Tak samo hala, plaża i turnieje reprezentacji. | `pilki-rozgrywek` [wszystkie.sh]; `pilki-rozgrywek/unikalne` [wszystkie.sh]; `pilki-edycji` [wszystkie.sh] |
| 6 | Turnieje reprezentacji bez końca: nowi gospodarze, znak, maskotka i piłka każdej edycji. | `horyzont-reprezentacji` [wszystkie.sh]; `gospodarze-turniejow` [wszystkie.sh]; `naszywki-reprezentacji` [wszystkie.sh]; `pilki-edycji` [wszystkie.sh] |
| 7 | Piłka toczy się po murawie, parkiecie i piasku, zamiast się ślizgać. | `mecz3d/obrotPilki` [wszystkie.sh] |
| 8 | Kibice z bliska: twarze, fryzury i ubrania, szaliki, młyn w barwach klubu, race i dym. | `kibice-kolory` [wszystkie.sh]; `mecz3d-otoczenie` [wszystkie.sh] |
| 9 | Prawdziwe flagi kibiców od Ekstraklasy do niższych lig, odtworzone ze zdjęć; na meczach kadry flagi klubów z całej Polski. Zgody wspierają swoich, a przyjaciel obu drużyn nie przyjeżdża. | `kibice/flagi/test` [wszystkie.sh]; `kibice/wsparcieZgod` [wszystkie.sh] |
| 10 | Przyśpiewki z gwiazdkami; wyłączysz je w ustawieniach dźwięku. | `kibice/wulgarne` [wszystkie.sh] |
| 11 | Koronacja mistrza, puchary i feta: medale, prawdziwe trofeum w rękach kapitana, radość całej drużyny. | `ubior` [wszystkie.sh] |
| 12 | Ławka, sztab i służby: naturalne pozy, kurtki klubowe, kamizelki; kamerzyści i fotoreporterzy śledzą grę. | `mecz3d-otoczenie` [wszystkie.sh]; `mecz3d/nicNieGinie` [wszystkie.sh] |
| 13 | Hala i plaża: stewardzi, fotoreporterzy i kamera przy boisku, buty i opaski na stopy wybrane przez Ciebie. | `mecz3d-otoczenie` [wszystkie.sh]; `komplet-meczowy` [wszystkie.sh] |
| 14 | Mecze kadr na prawdziwym stadionie gospodarza; komplet 211 prawdziwych herbów reprezentacji. | `herby-kadr` [łańcuch] |
| 15 | Słabszy telefon: pełne stroje, numery i getry oraz mniejsze zużycie pamięci w meczu; czytelniejsza mini-mapa. | `komplet-meczowy` [wszystkie.sh]; `mecz3d/kontrole` [wszystkie.sh] |
| 16 | Dzieci wyprowadzające drużyny: dziecięce twarze i fryzury, pełny strój klubu, zimą kurtki. | `mecz3d/nicNieGinie` [wszystkie.sh]; `ubior` [wszystkie.sh] |
| 17 | Plaża: nagroda dla najlepszego bramkarza rozgrywek. | `parytet-trybow (67)` [łańcuch] |
| 18 | Kolejne prawdziwe lata założenia i stadiony klubów. | `parytet-trybow` [łańcuch] |

## 2.1.28 (30.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Po meczu widzisz premie: za gole i występy, za punkty i premię drużyny, dokładnie tyle, ile klub wypłacił. | `klauzule-kontraktow` [wszystkie.sh] |
| 2 | Umowy wstępne: inne kluby mogą podpisać zawodnika, któremu kończy się kontrakt, na tych samych zasadach co Ty. Dostaniesz wiadomość, gdy dotyczy to Twojej drużyny. | `umowy-wstepne` [wszystkie.sh] |
| 3 | Agenci: jedna zasada i te same limity prowizji dla Ciebie i dla wszystkich klubów. | `klauzule-kontraktow` [wszystkie.sh]; `umowy-wstepne` [wszystkie.sh] |
| 4 | Wypożyczenia: zawodnik nie zagra przeciw swojemu klubowi, jeśli tak zapisano w umowie wypożyczenia. | `macierzysty-odszkodowanie` [wszystkie.sh] |
| 5 | Rozwiązanie umowy z winy klubu: zawodnik może dostać odszkodowanie, o którym decyduje izba PZPN. | `macierzysty-odszkodowanie` [wszystkie.sh] |
| 6 | Reprezentacja: rozmowa z selekcjonerem, szanse na powołanie i podpowiedź, co poprawić. | `parytet-trybow (360)` [łańcuch] |
| 7 | Hala i plaża: raport tygodnia z wynikami, kartkami, pauzami i najbliższymi meczami. | `parytet-trybow (100)` [łańcuch] |
| 8 | Mecz 3D: gałka i przyciski działają jednocześnie, dwoma palcami naraz. | `sterowanie-dotyk` [wszystkie.sh] |
| 9 | Odprawa przed meczem: nie pokazuje już zmyślonej różnicy sił, gdy rywal nie ma znanej kadry. | `parytet-trybow (370)` [łańcuch] |
| 10 | Prawdziwy rok założenia kolejnych ośmiu klubów. | `regresja (2.1.28)` [nowe] |

## 2.1.27 (25.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Getry: jeden materiał od buta do góry, równo przylegają do nogi i pracują razem z kolanem. | `ubior` [wszystkie.sh]; `komplet-meczowy` [wszystkie.sh] |
| 2 | Opaska kapitana: barwy i herb klubu oraz dokładnie ten sam znak rozgrywek co na rękawie koszulki; zmienia się z ligą, województwem i pucharem. | `opaska-kapitana` [wszystkie.sh]; `naszywki-meczu` [wszystkie.sh] |
| 3 | Mecz 3D: mniej pamięci na telefonie, po golu koledzy biegną do strzelca, a ustawienie do wznowienia jest zgodne z przepisami. | `parytet-trybow (143)` [łańcuch]; `mecz3d/kontrole` [wszystkie.sh] |
| 4 | Trybuny: pełniejsze miejsca za bramkami i w dolnych rzędach; na plaży kibice w letnich ubraniach. | `regresja (2.1.27)` [nowe]; `mecz3d-otoczenie` [wszystkie.sh] |
| 5 | Futsal i plaża: klub bez prawdziwego herbu w danych ma neutralne pole ze skrótem nazwy, nie wymyślony znak. | `herby-kadr` [łańcuch]; `parytet-trybow (100)` [łańcuch] |
| 6 | Herby reprezentacji tylko oryginalne, z jednego źródła. | `herby-kadr` [łańcuch] |
| 7 | Taktyka: dwie nowe instrukcje dla zawodnika i bramkarza; analiza w przerwie ze strefami strat i jakością sytuacji obu drużyn. | `taktyka` [wszystkie.sh]; `analiza-przerwy` [wszystkie.sh] |
| 8 | Asystent przepisów: przycisk „Dlaczego?” przy blokadach i ostrzeżeniach. | `przepisy-dlaczego` [wszystkie.sh] |
| 9 | Transfery: premie od zawodników kupionych i ekran „Ile mamy na sprzedanych”. | `klauzule-kontraktow` [wszystkie.sh] |
| 10 | Kalendarz: data nie cofa się na styku sezonów, a przygotowania klubów ruszają po końcu ich własnej ligi. | `parytet-trybow (350, 351, 352)` [łańcuch] |
| 11 | Protokół meczu: powody kartek, osoby na ławce, delegat i obserwator. | `parytet-trybow (310)` [łańcuch] |
| 12 | Kariera zawodnika: prawdziwy trener klubu, zawsze z tą samą twarzą. | `parytet-trybow (313)` [łańcuch] |
| 13 | Komentator wita widzów stosownie do godziny; mały ekran: pełne nazwy klubów i płynniejsze listy. | `komentarz3d/tester-kontekst` [wszystkie.sh]; `parytet-trybow (314, 315)` [łańcuch] |

## 2.1.26 (25.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Mecz 3D: wyjście drużyn z tunelu z dziećmi z eskorty, a po golu zbliżenie strzelca przodem i od razu powtórka. | `mecz3d/nicNieGinie` [wszystkie.sh]; wizualne — bramka zrzutów |
| 2 | Mecz 3D na iPhonie potrzebuje znacznie mniej pamięci, a po awarii strony następny mecz rusza w lżejszej grafice. | `parytet-trybow (143, 292)` [łańcuch] |
| 3 | Herby reprezentacji: prawdziwe na dużym boisku, w futsalu i na plaży; Polska z godłem na koszulce. | `herby-kadr` [łańcuch] |
| 4 | Plaża to lato: zawodnicy i sędziowie boso, bez zimowych kurtek na trybunach, wyjście z tunelu, wyraźniejszy piasek i przewrotka. | `parytet-trybow (100)` [łańcuch]; wizualne — bramka zrzutów |
| 5 | Trener rywala reaguje na wynik: atakuje, gdy przegrywa, i pilnuje prowadzenia. | `taktyka-p31` [wszystkie.sh]; `parytet-trybow (183)` [łańcuch] |
| 6 | Stroje: getry bez resztek nad kolanem, opaska kapitana w barwach klubu, spodenki z właściwego kompletu. | `komplet-meczowy` [wszystkie.sh]; `opaska-kapitana` [wszystkie.sh] |
| 7 | Ławka rezerwowych z bliska: naturalne dłonie i włosy, ten sam strój co na boisku. | `stadion-baza` [wszystkie.sh]; wizualne — bramka zrzutów |
| 8 | Stadion Lecha: niebieskie krzesełka i jasny dach; stewardzi z numerami, operatorzy przy kamerach; cieplejsza murawa nocą. | `regresja (2.1.26)` [nowe]; wizualne — bramka zrzutów |
| 9 | Futsal: tunel w halach, portrety, plansza końcowa i herb w kole. | `parytet-trybow (100)` [łańcuch] |
| 10 | Ten sam mecz we wszystkich czterech karierach i po wczytaniu zapisu; statystyki zawodnika liczone na 90 minut. | `parytet-trybow (330, 298, 299)` [łańcuch] |
| 11 | „Do meczu” zatrzymuje się także przed meczem pucharu w okresie przygotowawczym. | `parytet-trybow (340)` [łańcuch] |
| 12 | Kalendarz: w Betclic 1. Lidze i Ekstraklasie ostatni tydzień jesieni nie leci już drugi raz. | `parytet-trybow (350, 133)` [łańcuch] |
| 13 | Tabela: kolory stref czytelne także w trybie dla daltonistów. | `parytet-trybow (311, 95)` [łańcuch] |

## 2.1.25 (25.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Mecz 3D w zimie: kurtki i czapki, sędziowie z długim rękawem. | `mecz3d-otoczenie` [wszystkie.sh]; `ubior` [wszystkie.sh] |
| 2 | Mecz 3D rusza płynniej po „GRAJ”: stadion i otoczenie budują się małymi krokami, bez kilkusekundowych przestojów. | `parytet-trybow (291, 297)` [łańcuch] |
| 3 | Herb klubu na koszulkach i bluzach w meczu 3D; numer i nazwisko chowają się pod kurtką, opaska kapitana leży równo. | `komplet-meczowy` [wszystkie.sh]; `opaska-kapitana` [wszystkie.sh] |
| 4 | Trybuny i noc: ciemniejsze widownie przy sztucznym świetle, ostrzejsze cienie, naturalniejsze twarze i ubrania kibiców. | `pogoda-swiatlo` [wszystkie.sh] |
| 5 | Twarze i fryzury: naturalniejsza linia włosów. | `parytet-trybow (160)` [łańcuch]; wizualne — bramka zrzutów |
| 6 | Karta zawodnika: liczby meczów, goli i asyst są takie same jak w kalendarzu, także po przejściu z juniorów do seniorów i w drugim zespole klubu. | `parytet-trybow (293, 294, 295)` [łańcuch] |
| 7 | „Dalej” liczy dzień w częściach, więc ekran nie zamiera na słabszym telefonie; gra schowana w tło zapisuje cały dzień. | `parytet-trybow (296)` [łańcuch] |
| 8 | Finanse: klub komputera w długach albo z zagrożoną licencją sprzedaje zawodników w oknie, zamiast się zadłużać; Twój klub dostaje ostrzeżenie zarządu. | `sprzedaz-z-przymusu` [wszystkie.sh] |
| 9 | Hala i plaża: uzupełnione protokoły meczów i klasyfikacja fair play. | `parytet-trybow (100)` [łańcuch] |
| 10 | Spiker zapowiada serię rzutów karnych. | `parytet-trybow (78)` [łańcuch] |
| 11 | Rozmowa o stałych fragmentach: zawodnik odróżnia wybór na jeden mecz od roli ustalonej na dwa miesiące i nie prosi drugi raz o to samo. | `regresja (2.1.25)` [nowe]; `latka201/test_rozmowy` [wszystkie.sh] |

## 2.1.24 (25.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Mecz 3D: powtórka gola z kilku ujęć i skróty, ławki, sztab, służby i flagi wokół boiska, reżyser trybun, rozgrzewka rezerwowych. | `mecz3d/nicNieGinie` [wszystkie.sh]; `mecz3d/kontrole` [wszystkie.sh] |
| 2 | Dźwięk meczu 3D: kopnięcia, gwizdki i reakcje trybun słychać dokładnie wtedy, gdy coś się dzieje, bez podwojeń. | `dzwiek/tester.przestrzen` [wszystkie.sh] |
| 3 | Twarze zawodników: emocje po golu, pudle i urazie, naturalniejsze włosy, dredy, zarost, brwi, uszy i zęby. | `parytet-trybow (160, 165, 166)` [łańcuch]; `twarze-mecz` [wszystkie.sh] |
| 4 | Stroje w meczu 3D z czytelnym sponsorem, herbem i naszywkami rozgrywek; bluzy na wyjście z tunelu, brud i mokry strój, czapki zimowe. | `komplet-meczowy` [wszystkie.sh]; `naszywki-meczu` [wszystkie.sh] |
| 5 | Ubiór i pogoda: para z ust i śnieg wyglądają spokojniej, obraz zgodny z planem pogody na dany dzień. | `pogoda-swiatlo` [wszystkie.sh] |
| 6 | Profil zawodnika pokazuje zakończony sezon w juniorach od razu po jego końcu (wcześniej znikał na całe lato). | `parytet-trybow (290)` [łańcuch] |
| 7 | Kontrakty: klauzula procentu od kolejnej sprzedaży działa w obie strony i za granicę, a kwota odstępnego zależy od szczebla. | `klauzule-kontraktow` [wszystkie.sh] |
| 8 | Taktyka: rozsądniejsza rotacja zmęczonych zawodników, a plan zmian działa tak samo w meczu oglądanym i symulowanym. | `parytet-trybow (92)` [łańcuch]; `asystent-auto` [łańcuch] |
| 9 | Rozmowy z zawodnikami: każdy mówi po swojemu, bez powtarzania tych samych zdań u wszystkich. | `parytet-trybow (259)` [łańcuch]; `latka201/test_rozmowy` [wszystkie.sh] |
| 10 | Szybciej: „Mój klub”, zdjęcie drużyny, Tabela i podgląd stadionu mniej zacinają ekran na słabszych telefonach. | `parytet-trybow (283, 286, 289)` [łańcuch] |
| 11 | Zapis gry: ryzyko urazu od butów po wczytaniu jest takie samo jak w grze bez przerwy. | `parytet-trybow (263, 282)` [łańcuch] |
| 12 | Spiker na hali: „przerwa na żądanie” i zapowiedź przedłużonego rzutu karnego tylko wtedy, gdy naprawdę jest. | `parytet-trybow (100)` [łańcuch] |

## 2.1.23 (25.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Menu na iPhonie: murawa na stadionie w tle nie zamienia się już w szarą płytę. | `parytet-trybow (76)` [łańcuch]; wizualne — bramka zrzutów |
| 2 | Mecz 3D: lepsze sterowanie, główkowanie i dośrodkowania, zbliżenie strzelca po golu, opaska kapitana, naturalniejsze kolory murawy w dzień i w nocy, spokojniejsza kamera, szron i śnieg zimą. | `sterowanie-dotyk` [wszystkie.sh]; `mecz3d-otoczenie` [wszystkie.sh]; `parytet-trybow (64)` [łańcuch] |
| 3 | Spiker w meczu 3D zapowiada składy, gole, zmiany i zawodnika meczu; długie nazwy klubów na planszach nie są ucinane. | `parytet-trybow (78)` [łańcuch] |
| 4 | Zapis w trakcie meczu jest pewniejszy: przy wyjściu gra zapisuje spotkanie, a „Wznów mecz” pokazuje minutę. | `parytet-trybow (276, 238)` [łańcuch] |
| 5 | Nowa kariera i ekran klubu działają płynniej: postacie i stadion 3D wczytują się krótszymi krokami, menu pokazuje się szybciej. | `parytet-trybow (280, 281)` [łańcuch] |
| 6 | Stadiony: dach w Gdańsku bliższy prawdziwemu i pełniejsze trybuny. | wizualne — bramka zrzutów |
| 7 | Hala i plaża: pełny komentarz i belka wyniku, spiker, zapisane wyniki futsalu, ochraniacze na kolana i czapka bramkarza na plaży. | `parytet-trybow (100)` [łańcuch] |
| 8 | Sztab: najlepsi trenerzy potrafią odejść z polskich lig, a pensje sztabu mieszczą się w budżecie klubu. | `audyt-szkolenia/sztabPozaPiramida` [wszystkie.sh]; `parytet-trybow (30)` [łańcuch] |
| 9 | Finanse i transfery: solidarność FIFA, wypożyczenia z zagranicy, zimowe wypożyczenia do końca sezonu. | `wypozyczenia-zagranica` [wszystkie.sh]; `parytet-trybow (9)` [łańcuch] |
| 10 | Czerwona kartka widoczna w dzienniku meczów zawodnika; nazwy nowych klubów się nie powtarzają. | `parytet-trybow (277, 276)` [łańcuch] |
| 11 | Ludzie świata: brak imienników wśród osób klubowych, a po powrocie do dawnego klubu spotykasz te same osoby. | `parytet-trybow (86)` [łańcuch]; `latka19/test-powrot-klubu` [wszystkie.sh] |
| 12 | Zapis gry: po wczytaniu te same opisy urazów i ci sami strzelcy w wiadomościach o finale Pucharu Polski. | `parytet-trybow (282, 285)` [łańcuch] |

## 2.1.22 (24.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Podgląd stroju 360° na iPhonie: naprawione zamykanie gry przy przełączaniu „Z zawodnikiem” i „Sam strój”, powrót do zawodnika jest natychmiastowy, a sam strój jest bez oczu i zębów w powietrzu. | `parytet-trybow (275)` [łańcuch] |
| 2 | Pogoda przekłada mecze: odwołany mecz ligowy wraca w terminie zastępczym, także w środku tygodnia. | `parytet-trybow (133)` [łańcuch] |
| 3 | Obozy i okres przygotowawczy budują kondycję i chronią przed urazami mięśniowymi; tak samo działa to u klubów komputera. | `audyt-szkolenia/obozy` [wszystkie.sh]; `parytet-trybow (134)` [łańcuch] |
| 4 | Trener bramkarzy, trener przygotowania fizycznego i analityk mają realny wpływ na drużynę; licencje w sztabie wg wymogów szczebla, z czasem na obsadzenie wakatu. | `audyt-szkolenia/kondycjaAnalityk` [wszystkie.sh]; `audyt-szkolenia/licencjeSztabu` [wszystkie.sh]; `parytet-trybow (137, 230)` [łańcuch] |
| 5 | Skauting młodzieży zależy od poziomu skauta, a wychowankowie częściej trafiają do kadr. | `audyt-szkolenia/skautingMlodziezy` [wszystkie.sh] |
| 6 | Puchary europejskie: kadry 232 klubów na sezon 2026/27 i siła polskich klubów bliższa prawdziwym wynikom. | `puchary-europejskie` [wszystkie.sh]; `kluby-europejskie` [łańcuch] (przez parytet) |
| 7 | Baraże o Ekstraklasę, 1. i 2. Ligę: licencje sprawdzane przed barażami, poprawione terminy. | `rozgrywki/baraze` [wszystkie.sh] |
| 8 | Nowe gry: prawdziwi prezesi klubów Ekstraklasy, 1. i 2. Ligi oraz uzupełnione dane klubów z niższych lig. | `latka19/test-prezesi` [wszystkie.sh] |
| 9 | Hala i plaża: wypożyczenia w futsalu, puchary europejskie i kalendarz plaży wg regulaminów. | `parytet-trybow (100)` [łańcuch] |
| 10 | Zapis gry: naprawa dawnych karier z podwojonymi statystykami; nowa kariera i jej wczytanie dają ten sam świat. | `parytet-trybow (271, 273)` [łańcuch] |

## 2.1.21 (24.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowa kariera bez podwójnych statystyk: prawdziwi zawodnicy mają przy starcie poprawny dorobek (wcześniej część była liczona dwa razy). | `parytet-trybow (266, 271)` [łańcuch] |
| 2 | 1. Liga: jesień ma 18 kolejek z przerwami na okna FIFA; trwający sezon w starym zapisie kończy się po staremu. | `okres-przygotowawczy` [wszystkie.sh] |
| 3 | Mecz: urazy liczone jednym wzorem we wszystkich trybach, czerwone kartki zależne od poziomu ligi, rzuty karne na żywo jak w symulacji, walkower przy mniej niż 7 zawodnikach. | `regresja (2.1.21)` [nowe]; `parytet-trybow (139, 74, 270)` [łańcuch]; `puchary` [wszystkie.sh] |
| 4 | Szybszy „Kontynuuj karierę” (na iPhonie poniżej 1 s), mniejsza paczka startowa, autozapis bez przycinania gry na Androidzie. | `parytet-trybow (265, 264)` [łańcuch] |
| 5 | Zapis gry: przełom sezonu i ekrany sponsorów i sprzętu nie zmieniają już gry zależnie od klikania; historia karier nie jest podmieniana przy wczytaniu. | `parytet-trybow (269, 270, 263)` [łańcuch] |
| 6 | Puchar wojewódzki gra się w swój dzień także w okresie przygotowawczym; zawodnik, który odszedł, znika ze składu i ławki. | `parytet-trybow (267, 268)` [łańcuch] |
| 7 | Ludzie świata: osoby z życia klubu zachowują imię przez kolejne sezony, każda osoba jest jedna na cały świat; mniejszy zapis. | `parytet-trybow (86)` [łańcuch]; `latka19/test-zycie-ciaglosc` [wszystkie.sh] |
| 8 | Kluby komputera częściej zmieniają trenera po słabych wynikach; asystent mocniej dopasowuje ustawienie do rywala. | `parytet-trybow (30, 183)` [łańcuch]; `latka19/test-tymczasowi` [wszystkie.sh] |
| 9 | Hala i plaża: urazy, sędziowie i kartki oraz finanse sekcji przez wiele sezonów. | `parytet-trybow (100)` [łańcuch] |

## 2.1.20 (24.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Szybszy start i wczytanie: gra startuje z mniejszej paczki, a zapis wczytuje się nawet 2 razy szybciej, także na słabszych telefonach. | `parytet-trybow (265, 281, 260, 261)` [łańcuch] |
| 2 | Zapis gry pewniejszy: po wczytaniu gra toczy się tak samo jak bez przerwy (trening, budżety klubów, ustawienia drużyn komputera, zużycie sprzętu); starsze zapisy dalej działają. | `parytet-trybow (263, 270, 252)` [łańcuch] |
| 3 | Hala i plaża: prawdziwe hale Futsal Ekstraklasy, Puchar Polski w futsalu wg regulaminu 2026/27, juniorzy futsalu w akademiach, kariera zawodnika w hali i na plaży przez kolejne sezony. | `parytet-trybow (77, 100)` [łańcuch] |
| 4 | Hala i plaża jak 11 na 11: finanse sekcji, zarząd z celem sezonu, trening, rynek i przejścia zawodników wg przepisów PZPN, stroje bramkarza wg przepisów, licencja hali. | `parytet-trybow (82, 100)` [łańcuch] |
| 5 | Finanse: spłata pożyczki właściciela przez gracza, podatek od nieruchomości za własny stadion. | `parytet-trybow (262, 251)` [łańcuch] |
| 6 | Czytelność na telefonie: rozmiar tekstu z ustawień telefonu i suwak, lepsze zawijanie tytułów na małych ekranach, mapa meczu w barwach koszulek z wersją dla daltonistów. | `parytet-trybow (253, 256, 95)` [łańcuch] |
| 7 | Komentarz i rozmowy: bez powtarzania tych samych zdań w meczu i w sezonie, poprawiona odmiana nazw klubów. | `parytet-trybow (258, 259)` [łańcuch]; `komentarz3d/tester-zdania` [wszystkie.sh] |

## 2.1.22 (sesja 6)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowe ustawienia 4-3-1-2, 4-2-2-2, 3-4-2-1 i 3-2-4-1 — z miejscami i rolami, dla gracza, asystenta i trenerów AI. | `parytet-trybow (180)` [łańcuch] |
| 2 | Siedem nowych instrukcji indywidualnych (krycie wskazanego rywala, pressing na sygnał, do nogi, za plecy, szerokość, powrót, auty) z efektem w meczu. | `parytet-trybow (181)` [łańcuch] |
| 3 | Edytor stałych fragmentów: rożne (strefa/krycie/mieszana, blok, krótko), mur i zasłona wg przepisów, kolejka karnych, auty. | `parytet-trybow (182)` [łańcuch] |
| 4 | Kontrtaktyka: trener rywala po kilku minutach odpowiada na zmianę ustawienia — szybciej na wyższym poziomie trudności. | `parytet-trybow (183)` [łańcuch] |
| 5 | Zgranie z instrukcjami obok zgrania z formacją: rośnie z meczami i treningiem, spada po zmianie. | `parytet-trybow (184)` [łańcuch] |
| 6 | Odprawa przed meczem: mocne i słabe strony rywala, jego wykonawcy stałych fragmentów, 5 ostatnich meczów, przewidywana jedenastka. | `parytet-trybow (185)` [łańcuch] |
| 7 | Kapitan i liderzy: reakcja drużyny po straconym golu i spokój w kartkach — w każdym klubie. | `parytet-trybow (186)` [łańcuch] |
| 8 | Asystent AUTO ustawia od A do Z także nowe instrukcje, krycie i pełny plan stałych fragmentów — w każdym trybie. | `parytet-trybow (187)` [łańcuch] |
| 9 | Mecz 3D dostaje od taktyki kształt drużyny, pressing, krycie i ustawienia przy stałych fragmentach — te same co w symulacji. | `parytet-trybow (188)` [łańcuch] |
| 10 | Kreator zawodnika: komplet wyborów (cel, pochodzenie, charakter, rytuały, styl, cieszynki, sprzęt, wygląd) w obu kreatorach i jeden profil dla meczu 3D. | `parytet-trybow (189)` [łańcuch] |
| 11 | Mecz 3D: AI każdego zawodnika — podania, drybling, wybiegi, pressing, krycie, bramkarz — wg umiejętności i taktyki, poziom trudności przez czas reakcji. | `parytet-trybow (190–196)` [łańcuch] |
| 12 | Mecz 3D: sędzia i asystenci wg przepisów IFAB — ustawienie po przekątnej, linia spalonego, sygnały i chorągiewki, korzyść, kartki z silnika, VAR tylko tam, gdzie jest (Ekstraklasa, I liga), asystenci klubowi w klasach A–C. | `parytet-trybow (197–199)` [łańcuch] |
| 13 | Asystent AUTO A–Z: każdy tryb ustawia całą drużynę pod konkretnego rywala; zmiany z planu asystenta tak samo w meczu symulowanym i granym. | `parytet-trybow (187)` [łańcuch] |
| 14 | Futsal i piłka plażowa: sędziowie (ustawienie i sygnały FIFA, odliczanie 4 s, faule akumulowane) i AI zawodnika 5 na 5 (systemy, lotny bramkarz, bez spalonego). | `parytet-trybow (199)` [łańcuch] |
| 15 | Mecz 3D: przejścia po odbiorze i stracie (5 s), pressing na sygnał (podanie do tyłu, słabe przyjęcie, bramkarz, podanie do boku), linia obrony wychodzi i cofa się, w karierze zawodnika koledzy wołają o piłkę i robią miejsce. | `parytet-trybow (192, 193)` [łańcuch] |
| 16 | Futsal i piłka plażowa: stałe fragmenty wg przepisów FIFA — 5 m od piłki, mur w futsalu (bez muru na plaży), karny i rożny. | `parytet-trybow (199)` [łańcuch] |
| 17 | Mecz 3D: bramkarz wprowadza piłkę jak w lidze (ok. 45% podań ≥ 32 m), skraca kąt w sytuacji sam na sam i wychodzi do wypuszczonej piłki; rzut od bramki wg Przepisu 16 (krótko albo długo wg taktyki). | `parytet-trybow (191, 193, 194)` [łańcuch] |
| 18 | Futsal i plaża: lotny bramkarz (gra 5 na 4) przy porażce, rzut za 6. faul bez muru, przewrotki i podania górą na piasku. | `parytet-trybow (199)` [łańcuch] |
| 19 | Mecz 3D: zmęczenie — pod koniec meczu zawodnicy zwalniają (bieg > 14,4 km/h −22% jak w lidze), zmęczony w silniku biega wolniej; bramkarz gracza z piłką ma krótką opcję od stoperów. | `parytet-trybow (192)` [łańcuch] |
| 20 | Futsal i plaża: bramkarz wprowadza piłkę ręką, na plaży nie wykopuje z rąk; bramkarz gracza w futsalu gra jako lotny dopiero po wyjściu z bramki. | `parytet-trybow (199)` [łańcuch] |
| 21 | 2.1.20: kariera zawodnika i menedżera 1:1 (sędziowie, pogoda, plan zmian), charakter każdej osoby z DNA (prezes, agent, dziennikarz), systemy 5×5 wg FIFA, rezerwy bez dominacji. | `parytet-trybow (188, 199)`, `rezerwy` [łańcuch] |

## 2.1.21 (prace, 22.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Komentarz meczów reprezentacji: rozgrywki i faza, tabela grupy, stawka wg regulaminów UEFA, ranking FIFA, debiutanci, jubileusze występów, kapitan, nowi powołani, dwumecz baraży — z kalendarza kadr… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |

## 2.1.20 (prace, 22.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Prawdziwi zawodnicy nie trafiają wypożyczeniem ani transferem AI do lig generowanych (III liga i niżej); w rezerwach własnego prawdziwego klubu (Korona II, Cracovia II…) — dozwoleni | `osoby-generowane/test-nowa-gra` [łańcuch] · `parytet-trybow (86)` [łańcuch] |
| 2 | Komentarz K9: runda pucharu, finał, Superpuchar (regulamin PZPN), dwumecz z wynikiem 1. meczu i stanem dwumeczu, VAR wg składu obsady (Konwencja PZPN), wymowa obcych nazwisk w głosie… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 3 | Komentarz K10: studio — statystyki po połowie i meczu, bohater i kluczowy moment z policzonych zdarzeń silnika… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 4 | Głos K11: najlepszy polski głos, płeć głosu zgodna z osobą duetu, tempo i ton wg emocji i rodzaju wypowiedzi… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 5 | Głos K12: komentarz głosami gry offline, tryb wg szybkości urządzenia (pełny / oszczędny / systemowy), rozgrzanie modeli przed meczem… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 6 | Komentarz K13: emocje zdań w rytm trybun i zdania o trybunach zgodne ze scenariuszem dźwięku meczu… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 7 | Komentarz K14: hala i plaża — faule akumulowane futsalu (5. ostrzeżenie, od 6. rzut z 10 m), remis na piasku (dogrywka 3 min, karne), przepisy FIFA 2025/26 i BSWW… | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |

## 2.1.22 (sesja 7)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Napisy pod wynikiem w transmisji: SPALONY, RZUT WOLNY, AUT, RZUT OD BRAMKI, RZUT ROŻNY, PRZERWA, KONIEC MECZU — w stylu rozgrywek | `parytet-trybow (200, 203)` [łańcuch]; zrzuty `regresja/zrzuty_sesja7/plansze_*.jpg` |
| 2 | Plansza kontuzji, ostrzeżenie po pierwszej żółtej kartce, belka strzału i plansza zawodnika meczu — dane z silnika meczu | `parytet-trybow (202)` [łańcuch] |
| 3 | Komplet plansz TV w każdych rozgrywkach (od Ekstraklasy do klasy B, puchary, UEFA, kadry) — to samo w 4 karierach | `parytet-trybow (200, 201)` [łańcuch] |
| 4 | Bandy LED: czas reklamy wg wartości umowy sponsora, „GOL! NAZWISKO” po golu gospodarzy | `parytet-trybow (210, 211)` [łańcuch]; zrzuty `regresja/zrzuty_sesja7/led_*.jpg` |
| 5 | Liga Mistrzów: stadion „czysty” (bez reklam klubu) już od rundy play-off, w pucharach UEFA zawsze bandy LED (regulamin UEFA) | `parytet-trybow (210)` [łańcuch]; `banery-tv` [wszystkie.sh] |
| 6 | Roczna aktualizacja świata: zmiany z prawdziwego futbolu tylko ze źródeł, stare zapisy wczytują się bez zmian | `parytet-trybow (215)` [łańcuch] |
| 7 | Bandy reklamowe w 4K: ostrzejsze reklamy sponsorów, plansze ligi i napis gola na bandach | `parytet-trybow (210)` [łańcuch]; `banery-tv` [wszystkie.sh]; zrzuty `regresja/zrzuty_sesja7/led_*.jpg` |
| 8 | Herby na grafikach transmisji zawsze same, bez tła | `parytet-trybow (204)` [łańcuch] |
| 9 | Trybuny: prawdziwe krzesełka 3D, schody między sektorami, wyjścia (vomitoria), poręcze, kratownica pod dachem; ławki rezerwowych z wiatą z poliwęglanu i stolik sędziego technicznego | `banery-tv` [wszystkie.sh]; pojemność: `stadiony-dane/pojemnosc3d.ts` (uruchamiany ręcznie); zrzuty `regresja/zrzuty_sesja7/trybuny_*.jpg` |

## Podsumowanie

| | przed: uruchamiane w łańcuchu wydania | przed: jakikolwiek tester istniał (także nieuruchamiany) | po: łańcuch + wszystkie.sh + regresja |
|---|---|---|---|
| linie z kontrolą (bez czysto wizualnych: 420) | 287 | 415 | **420** |
| wersje w pełni pokryte (z 36) | 13 | — | **36** |

Linii razem: 439, z czego czysto wizualnych (tylko bramka zrzutów): 19.

### Naprawy przy pierwszym pełnym przebiegu `wszystkie.sh`

* `awanse-spadki` — **błąd silnika**: klub wycofany z rozgrywek reaktywował się od najniższej klasy, choć jego rezerwy nadal grały
  szczebel wyżej (rezerwy wyżej niż I zespół, wbrew PZPN IX/140). Poprawka w `src/engine/sezon.ts` (reaktywacje): klub z grającymi
  rezerwami nie reaktywuje się.
* `kariera-zawodnika/test_starzenie` — **błąd silnika**: na przełomie sezonu umowa postaci gracza wygasała, a w tym samym kroku
  uzupełnianie kadr AI (`uzupelnijKadreAI` → `indeksWolnegoAI`, `src/engine/rownowaga/szczeble.ts`) brało ją z puli wolnych,
  zanim gracz mógł wybrać klub (cofał to dopiero strażnik). Pula wolnych dla AI pomija teraz postać gracza; kontrola w
  `regresja/tester.ts` (sekcja 2.0.0).
* `latka110` — **błąd silnika**: `minimumUstawowe` (trybunyKibicow/sluzby.ts) liczył jeszcze starym wzorem sprzed 1.17; teraz
  korzysta z tej samej reguły co plan zabezpieczenia (`minimumSluzbUBIM`). Opis sekcji testera poprawiony.
* `statystyki-r9` (S5) — tester nieaktualny od 1.17: po czerwonej za dwie żółte obie żółte wliczają się do rejestru (RD art. 63 § 4),
  więc `z.kartki = żółte + druga żółta`, a nie `−`.
* `latka204` — licznik systemów rozmów zeruje się przy każdej nowej grze (1.19 pkt 21); tester sumuje go teraz przed każdą kolejną grą.
* `latka201` — mediana morale 79 przy tych samych ziarnach (2.1.10: lider trzyma szatnię) — próg 78 → 80; zawieszenie na 100 łapie osobna kontrola.
* `latka116` (sekcja C) — od 2.1.6 okna używają `<ArkuszEkranu onZamknij>` (nagłówek z ✕ rysuje ds/arkusz); audyt to uwzględnia.
* `oprawa-tv` — **błąd danych**: 6 sędziów UEFA (`src/data/sedziowieUefaZespoly.ts`) miało pełne imię i nazwisko w polu nazwiska
  (pusta plansza „imię” w transmisji meczu kadry) — rozdzielone.
* `asystent-auto` — od P7 (pkt 37) bramkarz awaryjnie w polu dostaje role linii slotu (tester sprawdzał tylko role pozycji);
  kontrola „zastosowany skład” nie liczy zawodnika zawieszonego PO ustaleniu składu tego samego dnia (kontrola antydopingowa po meczu).
* `latka111` — scenariusze `lm_final` i `superpuchar_uefa` (P3) to UEFA od fazy ligowej wzwyż: oczekiwany stadion „czysty”.
* `latka1112`, `latka1113` — piłka gospodarza bierze markę z umowy producenta strojów (klub gracza: prawdziwa umowa, AI: przetarg P2),
  więc odcisk parytetu trybów liczy piłkę gospodarza z jednego źródła.
* `herb-wlasny` — los zestawu trafił (po rozbudowie puli herbów 18.12) na 96-pikselowy herb jako przypadek „bez tła”; taki przypadek
  dla źródeł < 200 px jest pomijany (`zestaw.py`), silnik bez zmian.
* `nowy-sezon/tester-nowe-kluby` wymaga pliku puli z sieci (`--pula`) — w zestawie offline zastąpiony `tester-sezony-nowe-kluby`.

### Naprawy po scaleniu 2.1.11 (pierwszy przebieg `wszystkie.sh` na 2.1.11)

* `kolnierze` (16 × „DUPLIKAT K1…”) — **nieprzebudowany rejestr**: 2.1.11 zmieniła dobór kompletów (trzeci Górnika Zabrze,
  prawdziwe bramkarskie Piasta/Lecha/GKS-u, bramkarskie kontrastujące ze WSZYSTKIMI kompletami z pola, wyjazdowy/trzeci omijający
  bramkarskie), a spakowany rejestr rozwiązań kolizji `src/engine/generatorKolnierzy/rozwiazania.ts` (WYGENEROWANY) został z 2.1.10.
  Przebudowa `npx tsx scripts/kolnierze/buduj.ts` (137 396 unikalnych kodów, 0 duplikatów); zasady 2.1.11 bez zmian.
* `latka203` B1 — **błąd silnika** (ujawniony przesunięciem losowań): losowy walkower „nieuprawniony zawodnik” (V liga↓, 1,2%)
  trafiał w mecz już rozegrany na żywo i kasował go (wynik 0:3, minuty/nota/gole zawodnika przepadały, w lidze brak wyniku 2:0).
  `src/engine/sezon.ts` (`zagrajKolejke`): losowanie zostaje, ale nie dotyczy meczu z transmisji (skład z boiska jest znany).
* `latka203` G — **świadoma zmiana 2.1.11**: styl gry skaluje zmęczenie (`tozsamosc/rdzen` `WPLYW_STYLU.zmeczenie`, lis pola karnego
  ×0,9), więc świeży zawodnik z +50 wytrzymałości kończy 90′ z 85,3%. Górna granica 85% liczona teraz z tego mnożnika
  (95 − 10 × min(1, zmęczenie stylu): 85% dla stylów bez ulgi, 86% dla lisa); dolna 55% bez zmian.
* `latka201` (mediana morale 81 w karierze „druga próba” i u menedżera, mediana − p10 = 5 w bilansie) — **świadoma zmiana 2.1.11**:
  styl gry i rytuał działają w silnikach meczu. Pomiar (kariera zawodnika, te same ziarna): po wyłączeniu trzech funkcji
  (`wplywStylu`, `mnoznikFauliRywala`, `bonusOpanowaniaRytualu`) przebieg jest identyczny z 2.1.10 (mediana 74,2, p10 62,4), a z każdą
  z nich osobno ten sam start daje medianę 73,5–77,3 i p10 57,8–70,6 — chaos przebiegu jednego ziarna, bez trendu (menedżer bez próśb:
  mediana 79,1 → 79,2; 76,9 → 77,0; 76,0 → 74,5). Progi: mediana pojedynczej kariery i kadry menedżera ≤ 82 (było 80), rozrzut
  bilansu mediana − p10 ≥ 5 (było 6; pojedyncza kariera ma 4). Mediana wszystkich karier zostaje ≤ 80, a przyklejanie do 100
  łapie osobna kontrola (dni ≥ 98).

### Otwarte (do zrobienia poza testerami)

* Okno skanera twarzy (`src/ui/skaner/SkanerTwarzy.tsx`) ma własny wiersz tytułu z ✕ zamiast `NaglowekArkusza` — jedyny wyjątek
  dopisany do listy audytu `scripts/latka116/tester.ts` (sekcja C); po poprawce w UI usunąć go z listy.
* Jak dopisać nową wersję: każda łatka dopisuje sekcję do `parytet-trybow` albo własny tester do łańcucha; gdy linia nie ma
  testera — kontrola w `scripts/regresja/tester.ts` (sekcja „== <wersja>”) i wiersz w tej mapie (`scripts/regresja/MAPA.md`).

## 2.1.25

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kibice: kluby AI płacą w meczach świata kary za pirotechnikę w oprawach i akcje kibiców, z tych samych reguł co w meczu gracza… | `parytet-trybow (92)` [łańcuch], `ekonomia-rownowaga --szczeble 1,4` |
| 2 | Umowy: kluby AI dają premie za gole i mecze według tej samej reguły co oczekiwania zawodnika wobec gracza… | `parytet-trybow (92)` [łańcuch], `ekonomia-rownowaga --szczeble 1` |
| 3 | Hala i plaża: przepisy meczowe podłączone do silnika ligi — protokół meczu z limitami spoza UE, młodzieżowców i 3 Polaków (P124), walkower przy niestawieniu (P123, P143), protest przy naruszeniu (P127), kolejność karnych w relacji (P135); zwykłe mecze bez zmian… | `parytet-trybow (100)` [łańcuch], `futsalPlaza3d/sonda10.ts --sezony 2` |

## 2.1.24

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Budżet: plan obiektu klubów AI nie schodzi poniżej budżetu murawy (ten sam co w module murawy gracza) — obiekt gminny i małe trybuny nie tanieją murawy… | `parytet-trybow (92)` [łańcuch], `ekonomia-rownowaga --szczeble 1,4` |
| 2 | Budżet: właściciel klubu gracza widzi rzeczywisty rachunek sztabu z gry (jak pensje), nie tylko plan… | `parytet-trybow (92)` [łańcuch], `ekonomia-rownowaga --szczeble 4` |

## 2.1.23

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Budżet: dopłata właściciela klubu gracza liczona z tej samej luki co u klubów AI — sztab nie jest już liczony dwa razy… | `parytet-trybow (92)` [łańcuch], `ekonomia-rownowaga --szczeble 1,4` |

## 2.1.22

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Rotacja w tygodniu z dwoma meczami (liga + puchar / UEFA): odpoczywają zmęczeni z XI, plan ok. 60 minut — kluby AI i asystent gracza tak samo… | `parytet-trybow (92)` [łańcuch] |
| 2 | Ochrona przed pauzą za kartki: zawodnik o krok od pauzy (RD PZPN art. 58 § 1) odpoczywa przed derbami / ważnym meczem… | `parytet-trybow (92)` [łańcuch] |
| 3 | Okienka zmian: każda drużyna (gracz i AI) ≤ limit zmian w ≤ 3 przerwach, przerwa w połowie się nie liczy; protokół wstrząśnień wspólny… | `parytet-trybow (92)` [łańcuch] |
| 4 | Trener AI gra na czas wg charakteru (Przepis 12.3 — żółta za opóźnianie, Przepis 7.3 — doliczony) z tym samym efektem co instrukcja gracza… | `parytet-trybow (92)` [łańcuch] |
| 5 | Styl klubu budowany latami: zarząd i kibice oczekują stylu, akademia szlifuje umiejętności stylu, trener spoza stylu ma krótszą cierpliwość… | `parytet-trybow (92)` [łańcuch] |
| 6 | Rynek AI wg potrzeb taktycznych: kupno i wolni na brakującą rolę w formacji; klub postaci w karierze zawodnika też kupuje… | `parytet-trybow (92)` [łańcuch] |

## 2.1.20

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowa postać piłkarza: pełne ciało z palcami, uszami i prawdziwymi oczami (tęczówka w kolorze oczu, błysk na… | `parytet-trybow (160, 161)` [łańcuch]; wizualne — bramka zrzutów |
| 2 | Każdy zawodnik ma inną twarz i budowę ciała z DNA — nos, oczy, brwi, uszy, usta, broda, tusza, mięśnie; ten sam… | `parytet-trybow (160, 161, 162)` [łańcuch] |
| 3 | Stroje leżą na ciele jak tkanina: równe brzegi rękawów i nogawek, podwinięty obrąbek, koszulka opada z ramion… | wizualne — bramka zrzutów; `parytet-trybow (83)` [łańcuch] |
| 4 | Spodenki we współczesnej długości (ok. 9 cm nad kolanem, jak w transmisjach), lajkry kończą się równo z nogawką. | `parytet-trybow (56, 162)` [łańcuch]; wizualne — bramka zrzutów |
| 5 | Opuszczone getry odsłaniają tę samą skórę co ręce i twarz — jeden odcień skóry na całym ciele. | `parytet-trybow (162)` [łańcuch] |
| 6 | Masywni zawodnicy trzymają ręce przy boku, nie wchodzą nimi w koszulkę. | `parytet-trybow (162)` [łańcuch]; wizualne — bramka zrzutów |
| 7 | Korki niskie albo z dzianinowym kołnierzem na kostce (z DNA zawodnika), skarpeta antypoślizgowa wchodzi do buta. | `parytet-trybow (161)` [łańcuch]; wizualne — bramka zrzutów |
| 11 | Oczy żywe: tęczówka z DNA (włókna, kołnierz, rąbek), rzęsy 3D zamykające się z powieką, film łzowy, cień oczodołu, wilgotna rogówka. | `parytet-trybow (166)` [łańcuch]; wizualne — bramka zrzutów |
| 12 | Kibice z bliska zbudowani z modelu zawodnika: prawdziwa anatomia zamiast klocków, siedzą z dłońmi na udach, wstają i podnoszą ręce. | `parytet-trybow (168)` [łańcuch]; wizualne — bramka zrzutów |
| 13 | Jasna skóra naturalna w świetle meczu — bez żółto-pomarańczowego „plastiku”, jeden odcień na twarzy i rękach. | `parytet-trybow (165, 162)` [łańcuch]; wizualne — bramka zrzutów |
| 14 | Słabsze telefony dostają lżejszą postać (3 poziomy szczegółu) bez zmiany wyglądu stroju i twarzy. | `parytet-trybow (167)` [łańcuch] |
| 10 | Skóra jak prawdziwa: pory i drobny relief naskórka widoczne z bliska (twarz, ręce, nogi). | `parytet-trybow (165)` [łańcuch]; wizualne — bramka zrzutów |
| 9 | Strój nie przenika ciała w ruchu: strażnik 13 póz × 5 typów ciała (przenikanie, szpary przy brzegach, ręce w stroju, szew kołnierz–szyja). | `parytet-trybow (164)` [łańcuch] |
| 8 | Korki jak prawdziwe: cholewka zakrywa podbicie aż do języka, sznurówki z kokardką, język, cienka podeszwa z lankami… | `parytet-trybow (163)` [łańcuch]; wizualne — bramka zrzutów |
| 1 | Wskaźnik kosztów kadry UEFA za rok kalendarzowy do 31 grudnia, amortyzacja kart przez kontrakt, wynik na zbyciu z 3 lat, siatka kar UEFA — każdy polski klub w pucharach… | `parytet-trybow (85)` [łańcuch] |
| 2 | Lista A/B w pucharach: szkolenie lokalne z historii kariery (bez względu na obywatelstwo), lista B po 2 latach w klubie, zimą maks. 3 nowe nazwiska, te same zgłoszenia dla klubów AI… | `parytet-trybow (85)` [łańcuch] |
| 3 | Licencja na awans: oświetlenie, podgrzewana murawa i monitoring obok pojemności — ta sama ocena dla klubów AI… | `parytet-trybow (85)` [łańcuch] |
| 4 | Zmiana właściciela: sprzedaż klubu nowemu inwestorowi (szybki awans albo oszczędności), zgłoszenie do komisji licencyjnej, reakcja kibiców… | `parytet-trybow (85)` [łańcuch] |
| 5 | Klubowe Mistrzostwa Świata FIFA co 4 lata — ogłoszenie 12 klubów z Europy (mistrzowie Ligi Mistrzów i ranking)… | `parytet-trybow (85)` [łańcuch] |
| 6 | Karta umowy: składka zdrowotna w rozbiciu wynagrodzenia (9%, przy działalności 4,9%)… | `parytet-trybow (85)` [łańcuch] |
| 7 | Sponsorzy nie grożą klauzulą etyczną po szkoleniu z uczciwości ani po aferze na stadionie rywala — tylko po aferach własnego klubu… | `parytet-trybow (85)` [łańcuch] |
| 8 | Ekstraklasa plażowa (3 sezony): 10 drużyn, 3 zjazdy pt–nd po 3 kolejki, bez remisów (dogrywka, karne), punkty 3/2/1 (II/29 art. 8), turniej MP 8 drużyn z punktami startowymi 2/2/1/1 (art. 2 ust. 3) [łańcuch: rozgrywki.terminy → liga.symulujMecz/punktyFP → finaly.turniejMP] | `parytet-trybow (100)` [łańcuch] |
| 9 | Kalendarz: zawodnik klubu 11 × 11 grający też w III lidze futsalu ZPN i w 1 Lidze plażowej — 730 dni bez dnia z dwoma meczami (mecz 11 × 11 ma pierwszeństwo) [łańcuch: scripts/futsalPlaza3d/kalendarzSekcji.ts → dzien.rozegrajLigi (zagrali, meczLigowyKlubuWDniu, naKadrze, naZgrupowaniu)] | `parytet-trybow (100)` [łańcuch] |
| 10 | Kariera zawodnika (gracz) w hali i na plaży przez 3 sezony: oferty, wnioski o zgodę klubu (także po wygaśnięciu zgody z nowym sezonem), odmowy, dołączenie, mecze, gole, historia — ta sama ścieżka dnia co w 11 × 11 [łańcuch: scripts/futsalPlaza3d/karieraZawodnikaFP.ts → dalejDzienZawodnika → futsalPlazaDnia] | `parytet-trybow (100)` [łańcuch] |
| 11 | Puchar Polski w futsalu 2026/27: etap ZPN, I runda 24 mecze (32 z II ligi + 16 zdobywców ZPN), 1/32 — 32 mecze (16 z FE, 24 z I ligi), jeden mecz u niżej sklasyfikowanego do 1/4, 1/2 i finał w dwumeczu (1 i 3 maja) [łańcuch: puchar.rundyFutsalu → postepPucharu] | `parytet-trybow (100)` [łańcuch] |
| 12 | Transfer w 11 × 11 a hala: zgoda wygasa przy zmianie klubu macierzystego, klub z sekcją futsalu — tylko własna sekcja (VII/104 art. 3), jeden klub drugiej dyscypliny w sezonie (art. 4), nowy sezon bez blokady [łańcuch: zgoda.zgodyDnia, uprawnienie] | `parytet-trybow (100)` [łańcuch] |

## 2.1.19

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Zakaz rejestracji obejmuje każdą drogę pozyskania zawodnika przez kluby AI (wolni, wypożyczenia, zakupy, zagranica, powroty weteranów) i oferty w karierze zawodnika… | `parytet-trybow (85)` [łańcuch] |
| 2 | Ratunek zadłużonego klubu (samorząd, właściciel, inwestor) — jeden model dla każdego klubu, także klubu gracza… | `parytet-trybow (85)` [łańcuch] |
| 3 | Upadłość klubu w karierze menedżera: syndyk wypowiada umowę trenera (Kodeks pracy art. 41[1], 36), trener od razu wolny i z ofertami… | `parytet-trybow (85)` [łańcuch] |
| 4 | Premie w umowie: za punkt w meczu z udziałem zawodnika (nowe), za gola, występ, awans, utrzymanie — płaci każdy klub, z księgi… | `parytet-trybow (85)` [łańcuch] |
| 5 | Forma umowy (o pracę, zlecenie, działalność) i licencja na wizerunek jako osobna część wynagrodzenia; karta umowy pokazuje brutto, ZUS, PIT i netto… | `parytet-trybow (85)` [łańcuch] |
| 6 | Raport transferowy sezonu: wydatki, wpływy, saldo, porównanie z ligą, zwrot z inwestycji, odsprzedaż wychowanków (każdy klub, obie kariery)… | `parytet-trybow (85)` [łańcuch] |
| 7 | Tester ekonomii (ekonomia-rownowaga/tester.ts): po zwolnieniu przejmuje klub poprawnie (lista id klubów)… | `parytet-trybow (85)` [łańcuch] |

## 2.1.18

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Długi wobec zawodników (każdy klub — gracz i AI): wezwanie z 10-dniowym terminem po 30 dniach zwłoki, decyzja izby, 45 dni na zapłatę, potem zakaz rejestracji nowych zawodników do spłaty (najdłużej 3 pełne okresy); spłata zdejmuje zakaz od razu (RSTP FIFA 12bis/24)… | `parytet-trybow (85)` [łańcuch] |
| 2 | Nadzór finansowy licencji w sezonie (Ekstraklasa–3. Liga, gracz i AI): 30 września — punkty ujemne za przeterminowane zaległości i nadzór; raport kwartalny z ≥ 2 miesiącami zaległości → zakaz transferów do końca sezonu licencyjnego (PLE 12.19–12.20)… | `parytet-trybow (85)` [łańcuch] |
| 3 | Niewypłacalność krok po kroku: > 3 miesiące opóźnienia → 30 dni na wniosek → restrukturyzacja (zakaz rejestracji wstrzymany) → układ do spłaty w 12 miesięcy → wykonany albo upadłość likwidacyjna i wycofanie drużyny (prawo upadłościowe/restrukturyzacyjne, PLE 4.3.4–4.3.8)… | `parytet-trybow (85)` [łańcuch] |
| 4 | Ekonomia w długiej grze: 10 sezonów w karierze menedżera i zawodnika — inflacja płac, finanse klubów AI, bez masowych upadłości i bez nieograniczonych pieniędzy… | `ekonomia-rownowaga/dziesiecSezonow.ts --sezony 3 --kariery m` i `--kariery z` (wszystkie.sh; pełne 10 sezonów ręcznie — README) |

## 2.1.20 (sesja 4 — nowy mecz 3D: etapy 0–1)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowy rdzeń meczu 3D: wynik meczu zawsze z silnika, a 3D rozgrywa go fizyką piłki i zawodników oraz AI bez piłki (gole i strzały 1:1, obie kariery) | `parytet-trybow (140)` [łańcuch]; `mecz3d/kontrole` [wszystkie.sh] |
| 2 | Mecz 3D jest powtarzalny: ten sam mecz z tego samego ziarna wygląda identycznie (bez losowania poza ziarnem) | `parytet-trybow (141)` [łańcuch] |
| 3 | Fizyka piłki: opór powietrza, podkręcenie (efekt Magnusa), kozioł i toczenie wg norm FIFA dla murawy naturalnej i sztucznej, pogoda | `parytet-trybow (142)` [łańcuch] |
| 4 | Profile telefonów: iPhone 17 Pro Max w jakości 4K i 60 klatkach, słabsze telefony płynnie obniżają jakość (najpierw rozdzielczość) | `parytet-trybow (143)` [łańcuch] |
| 5 | Laboratorium meczu 3D: tysiące meczów porównanych z oficjalnymi statystykami Ekstraklasy, FIFA i UEFA | `mecz3d/laboratorium` [wszystkie.sh] |

## 2.1.20 (sesja 5 — postać 4K)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowa postać piłkarza: pełne ciało z palcami, uszami i prawdziwymi oczami (tęczówka w kolorze oczu, błysk na… | `parytet-trybow (160, 161)` [łańcuch]; wizualne — bramka zrzutów |
| 2 | Każdy zawodnik ma inną twarz i budowę ciała z DNA — nos, oczy, brwi, uszy, usta, broda, tusza, mięśnie; ten sam… | `parytet-trybow (160, 161, 162)` [łańcuch] |
| 3 | Stroje leżą na ciele jak tkanina: równe brzegi rękawów i nogawek, podwinięty obrąbek, koszulka opada z ramion… | wizualne — bramka zrzutów; `parytet-trybow (83)` [łańcuch] |
| 4 | Spodenki we współczesnej długości (ok. 9 cm nad kolanem, jak w transmisjach), lajkry kończą się równo z nogawką. | `parytet-trybow (56, 162)` [łańcuch]; wizualne — bramka zrzutów |
| 5 | Opuszczone getry odsłaniają tę samą skórę co ręce i twarz — jeden odcień skóry na całym ciele. | `parytet-trybow (162)` [łańcuch] |
| 6 | Masywni zawodnicy trzymają ręce przy boku, nie wchodzą nimi w koszulkę. | `parytet-trybow (162)` [łańcuch]; wizualne — bramka zrzutów |
| 7 | Korki niskie albo z dzianinowym kołnierzem na kostce (z DNA zawodnika), skarpeta antypoślizgowa wchodzi do buta. | `parytet-trybow (161)` [łańcuch]; wizualne — bramka zrzutów |
| 11 | Oczy żywe: tęczówka z DNA (włókna, kołnierz, rąbek), rzęsy 3D zamykające się z powieką, film łzowy, cień oczodołu, wilgotna rogówka. | `parytet-trybow (166)` [łańcuch]; wizualne — bramka zrzutów |
| 12 | Kibice z bliska zbudowani z modelu zawodnika: prawdziwa anatomia zamiast klocków, siedzą z dłońmi na udach, wstają i podnoszą ręce. | `parytet-trybow (168)` [łańcuch]; wizualne — bramka zrzutów |
| 13 | Jasna skóra naturalna w świetle meczu — bez żółto-pomarańczowego „plastiku”, jeden odcień na twarzy i rękach. | `parytet-trybow (165, 162)` [łańcuch]; wizualne — bramka zrzutów |
| 14 | Słabsze telefony dostają lżejszą postać (3 poziomy szczegółu) bez zmiany wyglądu stroju i twarzy. | `parytet-trybow (167)` [łańcuch] |
| 10 | Skóra jak prawdziwa: pory i drobny relief naskórka widoczne z bliska (twarz, ręce, nogi). | `parytet-trybow (165)` [łańcuch]; wizualne — bramka zrzutów |
| 9 | Strój nie przenika ciała w ruchu: strażnik 13 póz × 5 typów ciała (przenikanie, szpary przy brzegach, ręce w stroju, szew kołnierz–szyja). | `parytet-trybow (164)` [łańcuch] |
| 8 | Korki jak prawdziwe: cholewka zakrywa podbicie aż do języka, sznurówki z kokardką, język, cienka podeszwa z lankami… | `parytet-trybow (163)` [łańcuch]; wizualne — bramka zrzutów |

## 1.0 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Drużyna rezerw jako sekcja klubu: nowy ekran Skład → Rezerwy, przepisy o grze zawodników z pierwszej drużyn… | `lowca-bledow/test_lataka10 (1)` [wszystkie.sh]; `rezerwy` [wszystkie.sh] |
| 2 | Statystyki ligowe: liga w liczbach, zestawienie kartek, plany rozwoju zawodników i raport dyrektora sportowego | `lowca-bledow/test_lataka10 (2)` [wszystkie.sh]; `statystyki-r9` [wszystkie.sh] |
| 3 | Nowe przepisy (Młodzieżowiec 2.0, delegat meczowy, agenci z licencją FIFA), urodziny zawodników, fair play… | `lowca-bledow/test_lataka10 (3)` [wszystkie.sh]; `przepisy-r9 (#5, #6/#13)` [wszystkie.sh]; `pozostale-r9 (fair play, hot-seat)` [wszystkie.sh] |

## 1.1 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Każdy klub ma własny kołnierz koszulki: różne kroje i wykończenia, także w strojach reprezentacji | `lowca-bledow/test_lataka11 (1)` [wszystkie.sh]; `kolnierze` [wszystkie.sh] |
| 2 | Korki i sprzęt: buty różnych marek, nowy ekran sprzętu w profilu zawodnika, a stan butów ma wpływ na ryzyko… | `lowca-bledow/test_lataka11 (2)` [wszystkie.sh]; `korki` [wszystkie.sh] |
| 3 | Stroje meczowe bliżej realiów: reklama na piersi według przepisów, ubiór na pogodę (termo, czapki, ochrania… | `lowca-bledow/test_lataka11 (3)` [wszystkie.sh]; `ubior` [wszystkie.sh]; `komplet-meczowy (A, D)` [łańcuch] |
| 4 | Nowa ekonomia: rachunek wyników sezonu w Finansach i te same zasady pieniędzy dla Ciebie i klubów AI | `lowca-bledow/test_lataka11 (4)` [wszystkie.sh] |
| 5 | Asystent trenera w trybie AUTO dobiera taktykę i zmiany, a przed meczem przygotowuje odprawę | `lowca-bledow/test_lataka11 (5)` [wszystkie.sh]; `asystent-auto` [wszystkie.sh] |
| 6 | Poprawki: okna transferowe w przerwie zimowej, cele zarządu, siła rezerw i teksty wiadomości | `lowca-bledow/test_lataka11 (6)` [wszystkie.sh]; `cele-zarzadu` [wszystkie.sh]; `rezerwy` [wszystkie.sh] |

## 1.2 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Pięć poziomów trudności przy nowej grze, od Łatwego do Legendarnego z jednym zapisem; poziom można później… | `lowca-bledow/test_lataka12 (1)` [wszystkie.sh] |
| 2 | Rozbudowany sztab: etaty, wpływ ludzi na drużynę i zlecenia dla skautów (kraj, status zawodnika, dopasowani… | `lowca-bledow/test_lataka12 (2)` [wszystkie.sh]; `sztab-rozbudowa` [wszystkie.sh]; `skauting-zlecenia` [wszystkie.sh] |
| 3 | Wygodniejszy interfejs: dolny pasek chowa się przy przewijaniu, jeden przycisk zamykania okien i poprawne n… | `lowca-bledow/test_lataka12 (3)` [wszystkie.sh]; `interfejs (307)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 4 | Nowe naszywki oficjalne: STS Puchar Polski, Superpuchar, PZPN i kampania UEFA | `lowca-bledow/test_lataka12 (4)` [wszystkie.sh]; `naszywki-rozgrywek` [wszystkie.sh] |
| 5 | Reprezentacje: wiek kadr młodzieżowych według konfederacji, debiuty w historii zawodnika i zgrupowania wido… | `lowca-bledow/test_lataka12 (5)` [wszystkie.sh]; `reprezentacje-paczka3 (2, 3)` [wszystkie.sh]; `reprezentacje-zagraniczne/tester_wieku` [wszystkie.sh] |

## 1.3 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Reprezentacje zgodne z regulaminami UEFA, FIFA i konfederacji: kryteria tabel, karne i dogrywki, baraże, lo… | `reprezentacje` [wszystkie.sh]; `swiat-reprezentacji` [wszystkie.sh] |
| 2 | Prawdziwi trenerzy i zawodnicy młodzieżówek: 513 kategorii z trenerem (wszystkie federacje UEFA w U-21 i U-… | `reprezentacje-zagraniczne` [wszystkie.sh] |
| 3 | Naszywki zgodne z przepisami: towarzyskie i eliminacje młodzieżowe bez odznaki, oficjalne naszywki rozgrywe… | `naszywki-rozgrywek` [wszystkie.sh]; `naszywki/tester_konfederacje` [wszystkie.sh]; `naszywki-reprezentacji (1)` [wszystkie.sh] |
| 4 | Ekonomia niższych lig: diety amatorów, realna frekwencja derbów, tańsza ochrona małych meczów; nowy klub ni… | `regresja (1.3)` [nowe: regresja/tester.ts]; `lowca-bledow/test_lataka13 (2)` [wszystkie.sh] |
| 5 | Bramkarz nie zlewa się już z rywalem, asystent pokazuje zmiany w składzie, krótki cel zarządu w rozmowach | `lowca-bledow/test_lataka13 (1)` [wszystkie.sh]; `asystent-auto` [wszystkie.sh]; `regresja (1.3)` [nowe: regresja/tester.ts] |

## 1.3.1 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Naprawa: po aktualizacji gry ekrany (np. Więcej) i twarze nie kręcą się już bez końca — gra sama pobiera no… | `regresja (1.3.1)` [nowe: regresja/tester.ts]; `latka-aktualizacja` [łańcuch] |

## 1.4 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Ochraniacze dla każdego zawodnika w każdym wieku — prawdziwe, nie mini, rozmiar wg wzrostu, widoczne przy o… | `lowca-bledow/test_lataka14 (3)` [wszystkie.sh]; `komplet-meczowy (D)` [łańcuch] |
| 2 | Skarpety antypoślizgowe i obcinane getry (tak samo od Ekstraklasy po klasę B i C) oraz poprawiony kolor skó… | `lowca-bledow/test_lataka14 (2)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 3 | Rękawiczki zawsze w innym kolorze niż długi rękaw, koszulka termoaktywna czy bluza — w całej grze | `lowca-bledow/test_lataka14 (1)` [wszystkie.sh] |
| 4 | Asystent AUTO: każdy tryb ustawia drużynę od A do Z — kapitan, role pasujące do pozycji, młodzieżowiec, ław… | `asystent-auto` [wszystkie.sh]; `paczka-p5 (A)` [łańcuch]; `latka113 (B)` [łańcuch] |
| 5 | Ekonomia: poprawione koszty klasy A, B i okręgówki (bez podwójnych kosztów wyjazdów), naszywka STS Pucharu… | `regresja (1.4)` [nowe: regresja/tester.ts]; `lowca-bledow/test_lataka12 (4)` [wszystkie.sh] |

## 1.4.1 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Reprezentacje: każdy turniej świata ma kolejne edycje bez końca, każda z własnymi eliminacjami wg UEFA/FIFA… | `horyzont-reprezentacji` [wszystkie.sh]; `gospodarze-turniejow` [wszystkie.sh]; `naszywki-reprezentacji/tester_edycje` [wszystkie.sh]; `swiat-reprezentacji` [wszystkie.sh] |
| 2 | Banery w transmisji meczu jak na prawdziwych stadionach: w wyższych ligach ekrany LED z reklamami Twoich sp… | `banery-tv` [wszystkie.sh]; `latka111 (2)` [wszystkie.sh] |
| 3 | Naprawa: pusty podgląd stroju (np. wyjazdowego) na iPhonie — gdy grafika 3D nie zdąży się narysować, gra ry… | wizualne — bramka zrzutów |

## 1.4.2 (09.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Każdy klub w Twojej karierze ma własny, niepowtarzalny kołnierz — także kluby wylosowane w świecie „Losowy… | `kolnierze` [wszystkie.sh] |
| 2 | Finanse czytelniejsze: premie za gole, kary za oprawy, ulgi biletowe, bufet, delegat, obozy, karnety z prez… | `lowca-bledow/test_lataka11 (4)` [wszystkie.sh] |
| 3 | Jeden, wyraźny przycisk zamykania także w Muzeum, Rozmowie, Sklepie kibica i oknie stroju 360° | `lowca-bledow/test_lataka12 (3)` [wszystkie.sh]; wizualne — bramka zrzutów |

## 1.5 (10.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Co sezon w najniższej klasie 11 województw powstają nowe kluby w prawdziwych miejscowościach — z prawdziwym… | `nowy-sezon/tester-sezony-nowe-kluby` [wszystkie.sh]; `paczka-p5 (24)` [łańcuch] |
| 2 | Klasa okręgowa jak w rzeczywistości: zamiast pełnego pierścienia band kilka banerów lokalnych firm na barie… | `banery-tv` [wszystkie.sh] |
| 3 | Finanse klas A i B pod kontrolą: gminny klub prowadzony rozsądnie kończy sezon blisko zera; poprawiony kosz… | `regresja (1.5)` [nowe: regresja/tester.ts]; `lowca-bledow/test_lataka13 (2)` [wszystkie.sh] |
| 4 | Turnieje reprezentacji sprawdzone na 20 lat gry naprzód — zapis gry przestaje rosnąć | `horyzont-reprezentacji` [wszystkie.sh] |

## 1.6 (10.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowy herb gry: biało-czerwona tarcza z polerowanego chromu z lakierowaną granatową „9” — w menu i na ekrani… | wizualne — bramka zrzutów |
| 2 | Skóra zawodników jednolita na całym ciele: uda, łydki nad getrami, ręce, dłonie, dekolt i twarz w tym samym… | wizualne — bramka zrzutów |
| 3 | Nowe kluby co sezon już we wszystkich 16 województwach (doszły lubuskie, zachodniopomorskie, warmińsko-mazu… | `lowca-bledow/test_lataka12` [wszystkie.sh]; `nowy-sezon/tester-odnowa-puli` [wszystkie.sh] |
| 4 | Ekonomia niższych lig: kluby z klas A–C płacą te same diety i premie za zwycięstwo co Twój klub, w III lidz… | `regresja (1.6)` [nowe: regresja/tester.ts] |
| 5 | STS Puchar Polski i Superpuchar: na przodzie koszulki, jak w rzeczywistości, logo rozgrywek zamiast samego… | `lowca-bledow/test_lataka12 (4)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 6 | Piłkarz Miesiąca za samotną końcówkę rundy przyznawany łącznie (listopad–grudzień, lipiec–sierpień, styczeń… | `regresja (1.6)` [nowe: regresja/tester.ts] |
| 7 | Sztab: trenerzy grup młodzieżowych od pierwszego dnia kariery i ich wpływ na rozwój juniorów, kursy UEFA z… | `sztab-rozbudowa` [wszystkie.sh]; `latka115 (1)` [wszystkie.sh] |
| 8 | Wielkie stadiony w 3D: Bernabéu, Allianz Arena, Signal Iduna Park, San Siro i ok. 60 innych aren z prawdziw… | `latka116 (D)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 9 | Żywy świat: kluby AI kupują, sprzedają i wypożyczają tylko w oknie transferowym swojego szczebla, nie odspr… | `paczka-p5 (B)` [łańcuch]; `latka113 (A)` [łańcuch] |
| 10 | Naszywki lig zagranicznych na rękawach: Premier League, Bundesliga, Eredivisie i inne — kluby zagraniczne b… | `naszywki/tester_zagraniczne` [wszystkie.sh] |
| 11 | Oprawa TV meczów UEFA, reprezentacji i turniejów (27 rodzin grafik): spójny, neutralny sędzia przez cały me… | `oprawa-tv` [wszystkie.sh]; `oprawa-kadr` [wszystkie.sh] |
| 12 | 134 nowe oryginalne herby klubów zagranicznych — komplet herbów wszystkich 433 rywali z pucharów europejskich | `herby-obce` [łańcuch]; `paczka-p4` [łańcuch] |
| 13 | Równowaga: kluby AI mają ten sam kalendarz morale i formy co Twój klub (obozy, sparingi, atmosfera w szatni… | `regresja (1.4)` [nowe: regresja/tester.ts]; `latka119 (18)` [łańcuch] |

## 1.6.1 (10.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Menu od razu ze stadionem: zamiast rysunku na start gra pokazuje ostatni kadr Twojego stadionu 3D i płynnie… | wizualne — bramka zrzutów |

## 1.6.2 (10.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Termo pod krótkim rękawem: wyraźny brzeg rękawa z lamówką, cień i matowa dzianina – rękaw koszulki już nie… | `lowca-bledow/test_lataka162 (3)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 2 | Termo przy szyi: okrągły dekolt albo golf (częściej w mrozie i u bramkarzy), w kolorze rękawa zgodnie z Prz… | `lowca-bledow/test_lataka162 (1, 2)` [wszystkie.sh] |
| 3 | Lajkry wystają spod spodenek: połysk lycry, ściągacz i cień, kolor spodenek; zawodnicy bez lajkr mają gołe uda | `lowca-bledow/test_lataka162 (4)` [wszystkie.sh]; `latka166/test_lajkry` [wszystkie.sh] |
| 4 | Getry bez stopy i skarpety antypoślizgowe u każdego zawodnika, w kolorze getrów – granica getr/skarpeta wid… | `lowca-bledow/test_lataka14 (2)` [wszystkie.sh]; `lowca-bledow/test_lataka162 (1)` [wszystkie.sh] |

## 1.6.3 (10.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Korki: 50 fikcyjnych marek (giganci i specjaliści), znak marki bez tła na cholewce, każda para w grze inna… | `korki (A)` [wszystkie.sh] |
| 2 | Rękawice bramkarskie: 50 marek, w tym 36 wyłącznie rękawicowych (także polskie), szeroki rzep w kontrastowy… | `lowca-bledow/test_lataka163 (0, 6)` [wszystkie.sh]; `latka119c (6)` [łańcuch] |
| 3 | Rękawiczki zimowe w marce producenta stroju, mankiety przylegają do nadgarstka; ochraniacz wypycha getr, op… | `lowca-bledow/test_lataka163` [wszystkie.sh]; `parytet-trybow (49 — opaska/taśma od 2.1.8: jeden pas)` [łańcuch] |
| 4 | Sędziowie: komplety we wszystkich rozgrywkach (od Ekstraklasy po klasę C, puchary, UEFA, mecze reprezentacj… | `lowca-bledow/test_lataka163` [wszystkie.sh] |
| 5 | Odzież klubowa – termo, lajkry, kurtki ławki, znaczniki, dresy sztabu – w marce producenta z aktualnej umow… | `lowca-bledow/test_lataka163` [wszystkie.sh] |
| 6 | Znaczniki rozgrzewki przez cały rok: w UEFA i rozgrywkach PZPN zawsze, w ligach ZPN tylko w klubach, które… | `lowca-bledow/test_lataka163` [wszystkie.sh] |
| 7 | Sędziowie w 3D: znak partnera technicznego na piersi koszulki, bez tła | wizualne — bramka zrzutów |
| 8 | Sztab przy ławce w 3D: znak producenta i herb na piersi, nazwa klubu na plecach kurtki i dresu | wizualne — bramka zrzutów |
| 9 | Producent strojów „Pumax” nazywa się teraz „Wichura” (zapisy przechodzą automatycznie) | `lowca-bledow/test_lataka163` [wszystkie.sh] |

## 1.6.4 (15.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Aktualizacja na wolnym internecie: gra startuje na dotychczasowej wersji, dopóki nowa nie pobierze się w ca… | `latka-aktualizacja` [łańcuch] |
| 2 | „Napraw i uruchom ponownie” ponawia tylko brakujące pobieranie zamiast kasować całą grę; pobrane głosy w gr… | `latka-aktualizacja` [łańcuch]; `latka119a (A)` [łańcuch] |
| 3 | Sędziowie w 3D: znak partnera technicznego i tarcza Kolegium Sędziów widoczne w całości (wcześniej częściow… | wizualne — bramka zrzutów |
| 4 | Szatnia i konferencja prasowa: dres, kurtka i polo trenera oraz sztabu ze znakiem producenta, herbem i nazw… | wizualne — bramka zrzutów |

## 1.6.5 (15.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Awanse i spadki 2026/27 sprawdzone z regulaminami 15 ZPN i lig centralnych: IV liga pomorska spuszcza bazow… | `awanse-spadki` [wszystkie.sh] |
| 2 | Przed pierwszą kolejką tabele pokazują bazową liczbę spadków z regulaminu zamiast prognozy z pustych tabel | `awanse-spadki` [wszystkie.sh] |
| 3 | IV liga podkarpacka: spadają miejsca 14–18; IV liga lubelska: 13–16; Małopolska Zachodnia: jeden wicemistrz… | `awanse-spadki` [wszystkie.sh] |
| 4 | Rezerwy: drużyny II i III jednego klubu nie grają w jednej lidze i nigdy nie są wyżej niż pierwszy zespół | `awanse-spadki` [wszystkie.sh]; `rezerwy` [wszystkie.sh] |
| 5 | STS Puchar Polski: od 1/16 wchodzą dokładnie kluby grające w pucharach UEFA, a runda wstępna dopasowuje się… | `puchary` [wszystkie.sh]; `puchary/tester_miejsc` [wszystkie.sh] |
| 6 | Superpuchar Polski: rywalem mistrza jest zdobywca Pucharu Polski, a przy dublecie jego finalista | `puchary` [wszystkie.sh]; `puchary/tester_miejsc` [wszystkie.sh] |

## 1.7 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Koniec „kartoniady”: piłkarze w meczu 3D płynnie przyspieszają, hamują i skręcają, zamiast obracać się w mi… | `silnik-ruchu` [wszystkie.sh] |
| 2 | Lewonożni zawodnicy podają i strzelają lewą nogą | `silnik-ruchu` [wszystkie.sh] |
| 3 | Wślizg ma rozpęd, a po upadku zawodnik naturalnie wstaje | `silnik-ruchu` [wszystkie.sh] |
| 4 | Cieszynka po golu w biegu, z kamerą na strzelcu | `dodatkowy-realizm (cieszynki)` [wszystkie.sh] |
| 5 | Kamera TV prowadzi akcję spokojniej, bez szarpnięć | `mecz-aaa` [wszystkie.sh] |
| 6 | Płynniejszy mecz na telefonach: mniej zacięć na Androidzie i iPhonie | wizualne — bramka zrzutów |

## 1.6.6 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kreator własnego klubu: projektant trzech strojów bramkarskich, a podgląd 360° pokazuje edytowany komplet | `latka166/test_bramkarze` [wszystkie.sh] |
| 2 | Naszywka PKO Bank Polski Ekstraklasy na rękawie w meczach ligowych — wyraźniejszy, grubszy haft | `latka166/test_naszywka_ekstraklasy` [wszystkie.sh] |
| 3 | Sprawdzone naszywki wszystkich rozgrywek na sezon 2026/27 (ligi od Ekstraklasy w dół, STS Puchar Polski, Su… | `naszywki-rozgrywek` [wszystkie.sh]; `paczka-p3 (F)` [łańcuch]; `komplet-meczowy (A, B)` [łańcuch] |
| 4 | Podgląd stroju 360°: zawodnik stoi naturalnie — ręce lekko odsunięte od tułowia, dłonie obok ud, a nie w sp… | wizualne — bramka zrzutów |
| 5 | Twarz trenera gracza, sztabu i innych trenerów starzeje się z upływem lat tak jak twarze zawodników | `latka166/test_starzenie` [wszystkie.sh]; `latka167 (3)` [wszystkie.sh] |
| 6 | Każda osoba w grze ma unikalną twarz — także trenerzy i sędziowie | `latka166/test_unikalnosc` [wszystkie.sh]; `latka166/test_unikalnosc_swiata` [wszystkie.sh] |
| 7 | Spodenki są luźniejsze na dole nogawki, a pod nimi widać obcisłą krawędź lajkr — równo z nogawką, bez pasa… | `latka166/test_lajkry` [wszystkie.sh] |
| 8 | W sezonie 2026/27 na rękawie klubów Ekstraklasy jest jubileuszowe złote logo „100”, od 2027/28 wraca zwykła… | `latka166/test_naszywka_ekstraklasy` [wszystkie.sh] |

## 2.0.0 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowa nazwa: Dziewiątka: Piłkarski Świat — w menu wybierasz Karierę menedżera albo nowy tryb Kariera zawodnika | `kariera-zawodnika` [łańcuch]; `parytet-trybow (1–5)` [łańcuch] |
| 2 | Kariera zawodnika: tworzysz piłkarza i grasz nim od juniora — trening, mecze, rozwój i decyzje trenera, w t… | `kariera-zawodnika` [łańcuch] |
| 3 | Kreator zawodnika i kreator klubu działają tak samo w obu karierach, także przy tworzeniu i edycji piłkarzy… | `parytet-trybow (6, 8)` [łańcuch]; `kariera-zawodnika/test_wyglad` [wszystkie.sh] |
| 4 | Zacznij w swoim klubie: własny klub także w karierze zawodnika | `kariera-zawodnika` [łańcuch]; `parytet-trybow (8)` [łańcuch] |
| 5 | Wgraj własny herb: gra sama wycina tło, wygładza krawędzie, wyostrza i poprawia kontrast — wszystko na Twoi… | `herb-wlasny` [wszystkie.sh] |
| 6 | Realny rozwój juniorów akademii i stopniowy, naturalny spadek formy z wiekiem — jedna reguła dla wszystkich… | `kariera-zawodnika/test_rozwoj_juniorow` [wszystkie.sh]; `kariera-zawodnika/test_starzenie` [wszystkie.sh] |

## 2.0.1 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Zakładka Szatnia: morale, pewność siebie i presja, relacje z kolegami i głosowanie na kapitana | `latka201 (A)` [wszystkie.sh] |
| 2 | Rozmowy z trenerem jako pełne scenki — trener pamięta, co mówiłeś, zna wyniki, tabelę, pogodę i Twoje liczb… | `latka201/test_systemy` [wszystkie.sh]; `latka201 (A)` [wszystkie.sh] |
| 3 | Każda rozmowa w grze jest inna: szatnia, konferencje prasowe, zarząd, sponsorzy i szybkie rozmowy w obu kar… | `latka201/test_rozmowy` [wszystkie.sh]; `latka201/test_systemy` [wszystkie.sh] |
| 4 | Mowy trenera przed meczem, w przerwie i po meczu — w karierze zawodnika słyszysz odprawę trenera | `latka201/test_systemy` [wszystkie.sh] |
| 5 | Prośby do trenera (pozycja, rzuty wolne, więcej minut) — rozpatruje je trener, a u menedżera Ty | `latka201 (A, B)` [wszystkie.sh] |
| 6 | Kartki według przepisów PZPN 2026/27, cieszynki i kamizelka GPS z danymi z treningu | `latka201 (A)` [wszystkie.sh]; `latka119c (9)` [łańcuch] |

## 1.8 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Stadion brzmi jak trzeba: kameralna klasa C, pełna Ekstraklasa, europejskie noce i derby — słychać kopnięci… | `komentarz3d (atmosfera)` [wszystkie.sh]; `dzwiek/tester.przestrzen (część Node)` [wszystkie.sh] |
| 2 | Dźwięk podąża za piłką i kamerą: im bliżej akcji, tym głośniej | `dzwiek/tester.przestrzen (część Node)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 3 | Nowy komentarz zgrany z akcją na boisku — komentator się nie powtarza, odmienia nazwiska i pamięta dublety | `komentarz3d` [wszystkie.sh] |
| 4 | W ustawieniach wybierasz komentarz: napisy, głos, oba albo wyłączony, do tego tempo głosu i przycisk „Posłu… | `regresja (1.8)` [nowe: regresja/tester.ts] |
| 5 | Grafika meczu sama dobiera jakość do telefonu lub komputera i zapamiętuje ją na kolejne mecze | `latka111 (4)` [wszystkie.sh] |
| 6 | Lajkry, krótkie i długie, zawsze w kolorze spodenek, a koszulka termoaktywna zawsze w kolorze koszulki | `ubior/test_kolory_bielizny` [wszystkie.sh]; `ubior (kolory)` [wszystkie.sh] |

## 1.11.2 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Oprawa stadionu według rozgrywek: łuk, tablica, flagi i bandy z pełną oficjalną nazwą sezonu 2026/27 (PKO B… | `latka1112 (1, 2)` [wszystkie.sh] |
| 2 | Oryginalne piłki meczowe każdej rozgrywki 2026/27 pod naszymi markami — wierne wzory paneli i barwy, także… | `latka1112 (3)` [wszystkie.sh] |
| 3 | Ceremonia przedmeczowa: wyjście drużyn, hymn rozgrywek, hymny narodowe, powitanie i wspólne zdjęcie | `latka111` [wszystkie.sh]; `oprawa-kadr (hymny)` [wszystkie.sh] |
| 4 | Mecz 3D gra tak jak symulacja: ustawienie bez piłki, pressing i linia obrony według Twojej taktyki, wyjścia… | `latka1111 (a, b)` [wszystkie.sh] |
| 5 | Prawdziwsza fizyka piłki: podkręcenie, odbicia, rykoszety, wiatr i deszcz, a siatka reaguje na gola | `latka1111 (c)` [wszystkie.sh] |
| 6 | Kreator klubu: każdy archetyp ma teraz swoją ikonę (kłosy, miasto, rakieta, młot, szalik, DNA) | `regresja (1.11.2)` [nowe: regresja/tester.ts] |

## 2.0.4 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kontrakty jak w prawdziwej piłce: amatorski, kontraktowy i zawodowy, od 16 lat, maksymalnie na 5 lat (do 18… | `latka202 (A)` [łańcuch] |
| 2 | Agent piłkarski: z licencją FIFA albo bez, z prowizją, jakością i umową na najwyżej 2 lata | `latka202 (A)` [łańcuch] |
| 3 | Oferty klubów, testy i negocjacje: pensja, długość umowy, odstępne, premie i procent od kolejnej sprzedaży | `latka202 (B)` [łańcuch] |
| 4 | Transfery i wypożyczenia tylko w oknach — wypożyczeni wracają do macierzystego klubu | `latka202 (B, C)` [łańcuch] |
| 5 | Ekwiwalent PZPN, rekompensata FIFA za szkolenie i 5% solidarności dla klubów, które wychowały zawodnika | `latka202 (A)` [łańcuch] |
| 6 | Spory kontraktowe w Izbie PZPN, giełda plotek i prezentacja nowego klubu po transferze | `latka202 (B)` [łańcuch] |
| 7 | Rozmowy z trenerem i zarządem o nowym kontrakcie albo zgodzie na transfer — w karierze zawodnika i menedżera | `latka202 (B)` [łańcuch] |
| 8 | Nowa zakładka „Kontrakt” w karierze zawodnika: umowa, agent, oferty i rozliczenia | `latka202` [łańcuch]; `parytet-trybow (9)` [łańcuch] |
| 9 | Mecz z oczu zawodnika: kamera podąża za Twoim piłkarzem, a Ty podejmujesz decyzje i widzisz notę na żywo | `latka203` [wszystkie.sh] |
| 10 | Kondycja na żywo: zmęczenie po treningu odrabia się przed meczem, karta decyzji bez powtórzeń | `latka203 (A)` [wszystkie.sh] |
| 11 | Rozgłos zawodnika: powołania do kadry, media, kibice i sponsor osobisty — jeden silnik w karierze zawodnika… | `latka204 (A, C)` [wszystkie.sh]; `parytet-trybow (11)` [łańcuch] |
| 12 | Konsultacje kadr także poza oknem FIFA | `latka204 (B)` [wszystkie.sh] |
| 13 | Kreator klubu: każdy archetyp ma swoją ikonę | `regresja (1.11.2)` [nowe: regresja/tester.ts] |

## 2.0.5 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Koniec kariery z prawdziwą decyzją: wiek, kontuzje, forma, oferty i rodzina, a w klasach A–C można grać i p… | `latka205 (A, B)` [wszystkie.sh] |
| 2 | Zarząd może zaproponować zakończenie kariery, ale decyzja należy do Ciebie | `latka205 (C)` [wszystkie.sh] |
| 3 | Pożegnanie z klubem: szpaler, mecz pożegnalny, zastrzeżony numer legendy i trybuna imienia | `latka205 (C)` [wszystkie.sh] |
| 4 | Podsumowanie kariery ze statystykami, trofeami, rekordami, osią czasu, galerią i miejscem w historii klubu | `latka205` [wszystkie.sh]; `parytet-trybow (12)` [łańcuch] |
| 5 | Dziewięć dróg po karierze: trener, dyrektor, skaut, ekspert TV, agent, działacz, sędzia, oldboje albo życie… | `latka205` [wszystkie.sh]; `latka206b (C)` [łańcuch] |
| 6 | Kursy trenerskie od UEFA C do UEFA Pro, a po licencji możesz objąć klub tą samą postacią w karierze menedżera | `latka205` [wszystkie.sh]; `paczka-p13` [łańcuch] |
| 7 | W karierze menedżera Twoi zawodnicy też kończą kariery według tych samych reguł i mogą wrócić do sztabu | `latka205 (C)` [wszystkie.sh] |
| 8 | Piłka zimowa tylko na zaśnieżonym boisku — decyduje sędzia; gdy śnieg pada na zieloną, podgrzewaną murawę,… | `latka1113 (3)` [wszystkie.sh]; `parytet-trybow (13)` [łańcuch] |
| 9 | Prawdziwe zimowe piłki 2026/27: w Lidze Mistrzów cytrynowo-zielona z fioletowymi gwiazdami, w Lidze Konfere… | `latka1113 (2)` [wszystkie.sh] |
| 10 | Kreator zawodnika i menedżera z podglądem 3D na żywo — obracasz, przybliżasz, a każdą zmianę widać od razu | wizualne — bramka zrzutów; `parytet-trybow (14)` [łańcuch] |
| 11 | Nowy kreator menedżera: twarz, wygląd, strój na ławkę (garnitur, dres, kurtka, czapka, szalik), licencja, s… | `latka112` [wszystkie.sh] |
| 12 | Wybierz napis na koszulce: nazwisko, imię, pseudonim albo własny — według przepisów Twojej ligi, widoczny t… | `latka112` [wszystkie.sh]; `latka115 (4)` [wszystkie.sh] |
| 13 | Napis zmienisz w trakcie kariery: sam jako zawodnik albo jako menedżer swoim piłkarzom | `latka112` [wszystkie.sh] |
| 14 | Zakładanie klubu jak w PZPN: forma prawna, zgłoszenie do ZPN, boisko, kadra i sztab; w klasie B/C dopisujes… | `latka112` [wszystkie.sh] |
| 15 | Rejestracja zawodnika w Extranecie: badania, zgoda rodzica, kategoria wiekowa i smaczki (pochodzenie, idol,… | `latka112` [wszystkie.sh] |
| 16 | Zimowa czapka trenera na ławce wyraźna z daleka — w barwach klubu, z pomponem | `poprawki-zrzutow (2)` [wszystkie.sh] |

## 1.12.1 (16.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kariera zawodnika ma teraz wszystko 1:1 z kariery menedżera: kontrakty, transfery, wypożyczenia, agent, neg… | `parytet-trybow (15, 16)` [łańcuch] |
| 2 | Kalendarz w karierze zawodnika wygląda i działa tak samo jak u menedżera, a „Do meczu” zatrzymuje się w dni… | `kalendarz-zawodnika (A, B)` [wszystkie.sh]; `parytet-trybow (20)` [łańcuch] |
| 3 | Każdy mecz — liga, puchar, sparing, baraże, puchary UEFA i juniorzy U-17/U-19 — zagrasz na żywo w 3D oczami… | `kalendarz-zawodnika (C)` [wszystkie.sh] |
| 4 | Ludzie wokół klubów żyją z sezonu na sezon: prezes, działacze, spiker, stewardzi, policjanci, gniazdowi, ul… | `latka167` [wszystkie.sh] |
| 5 | Zgody, układy i kosy kibiców pierwszych drużyn (stan 2026) wpływają na mecz: kategorię spotkania, frekwencj… | `latka19 (2)` [wszystkie.sh]; `parytet-trybow (18)` [łańcuch] |
| 6 | Transfer do klubu, z którym kibice są na kosie, oznacza transparenty, gwizdy i większą presję | `latka19 (4)` [wszystkie.sh] |
| 7 | Oprawy na trybunach od klasy B po Ekstraklasę — każda inna, z neutralnymi hasłami; wędrująca oprawa „Do boj… | `latka110 (2)` [wszystkie.sh]; `paczka-p2` [łańcuch] |
| 8 | Rozróby w meczach całego świata z karami według przepisów PZPN i UEFA (grzywny, zamknięte trybuny, zakazy w… | `latka110 (1, 5)` [wszystkie.sh] |
| 9 | Nowy widok bezpieczeństwa meczu: służby porządkowe, policja oraz rejestr zdarzeń i kar | `latka110 (3)` [wszystkie.sh] |
| 10 | Wszystko to działa tak samo w karierze menedżera i w karierze zawodnika | `parytet-trybow (17–19)` [łańcuch]; `latka19 (3)` [wszystkie.sh]; `latka110 (6)` [wszystkie.sh] |
| 11 | Herby: wróciły białe pola wewnątrz 535 herbów (m.in. Pogoń Lębork, Malta); jedna wspólna logika herbów spra… | `herby-dziury` [łańcuch] |
| 12 | Śnieg pokrywa całą płytę aż za bandy, a przy opadach niebo jest zachmurzone, bez ostrych cieni | `poprawki-zrzutow (1)` [wszystkie.sh] |
| 13 | Czapka zimowa trenera w barwach klubu: ciemniejszy otok i mały pompon w drugiej barwie, a w kreatorze także… | `poprawki-zrzutow (2)` [wszystkie.sh] |
| 14 | Mecz z oczu zawodnika: kolor szansy według jej wartości (zielony, złoty, czerwony) — strzał i karny względe… | `poprawki-zrzutow (3b)` [wszystkie.sh] |
| 15 | Kariera zawodnika: przewijany pasek zakładek z pełnymi nazwami i ikonami | wizualne — bramka zrzutów; `parytet-trybow (21 — menu kariery)` [łańcuch] |
| 16 | Herby same wczytują się ponownie po braku sieci i po powrocie do aplikacji | `poprawki-zrzutow (herbPonawianie)` [wszystkie.sh] |

## 2.0.6 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowa zakładka „Życie” w karierze zawodnika i w profilu zawodnika u menedżera: wszystko, co dzieje się poza… | `latka206 (A)` [wszystkie.sh]; `parytet-trybow (21)` [łańcuch] |
| 2 | Szkoła i matura 2027 obok treningów — oceny, sprawdziany, zwolnienia na mecze; potem studia, praca albo tyl… | `latka206 (B, C)` [wszystkie.sh] |
| 3 | Dieta, sen i suplementy wpływają na formę i świeżość; kontuzje leczysz z klubowym albo prywatnym fizjoterap… | `latka206 (C)` [wszystkie.sh] |
| 4 | Praca na etacie i urlop na mecze w niższych ligach, dojazdy na treningi i portfel z miesięcznym rozliczeniem | `latka206 (B, C)` [wszystkie.sh] |
| 5 | Rodzice, partnerka i agent mają swoje zdanie — a decyzje osobiste podejmujesz sam | `latka206 (C)` [wszystkie.sh] |
| 6 | Lokalna prasa, jedenastki kolejki i plebiscyt kibiców; Galeria Sław klubu z rekordami i jubileuszami | `latka206 (C)` [wszystkie.sh] |
| 7 | Życie miasta: festyny, Dni Miasta, turnieje Orlików i letnie kampy dla dzieci | `latka206 (C)` [wszystkie.sh] |
| 8 | Obozy przygotowawcze, testy beep i Yo-Yo oraz trener personalny poza klubem | `latka206b (A, C)` [łańcuch] |
| 9 | Kursy trenerskie PZPN już w trakcie kariery — licencja czeka na Ciebie po zejściu z boiska | `latka206b (C)` [łańcuch] |
| 10 | ZUS i PIT według zasad 2026 z paskiem wypłaty, lokalni sponsorzy i wyjazdy autokarem z noclegiem przed meczem | `latka206b (A)` [łańcuch] |
| 11 | Powołania do kadr wojewódzkich, sprawy w szatni oraz przesądy i rytuały meczowe | `latka206b (B)` [łańcuch] |
| 12 | Po 35. roku życia: oldboje, halówka, plażówka albo grupa dzieci w akademii — wybór przechodzi na życie po k… | `latka206b (C)` [łańcuch] |
| 13 | Futsal i piłka plażowa w nowej zakładce „Hala i plaża” — liga, turnieje i kadry, gdy klub wyrazi zgodę w Ex… | `latka206b (A, C)` [łańcuch] |
| 14 | Menu kariery zawodnika jak w karierze menedżera: dolny pasek z pełnymi nazwami, pozostałe działy w „Więcej” | `parytet-trybow (21)` [łańcuch] |
| 15 | Herby bez jasnych obwódek i poszarpanych krawędzi — ponad 3400 herbów wyciętych na nowo, czysto na ciemnym… | `herby-krawedzie` [łańcuch] |
| 16 | 🌍 Żywy świat: kluby AI same kupują i wypożyczają w oknach letnim i zimowym, zwalniają i zatrudniają treneró… | `latka113 (A)` [łańcuch]; `paczka-p5 (B)` [łańcuch] |
| 17 | 🧑‍🏫 Trener to zawsze ta sama osoba: zwolniony szkoleniowiec zabiera swoją twarz do nowego klubu, a imiennic… | `latka113 (A)` [łańcuch] |
| 18 | 🤖 Asystent AUTO od A do Z: skład, ławka, opaska, karne, rzuty wolne i rożne oraz zmiany według przepisów li… | `latka113 (B)` [łańcuch]; `paczka-p5 (A)` [łańcuch] |
| 19 | 🏆 Puchar juniorów U-17/U-19 zagrasz na żywo prosto z kalendarza | `latka113 (C)` [łańcuch] |
| 20 | 🇵🇱 Powołanie do kadry: w dniu meczu reprezentacji zagrasz go na żywo, a występ, gole i nota trafiają do Two… | `latka113 (C)` [łańcuch] |
| 21 | ⭐ Mecze w europejskich pucharach liczą się w statystykach zawodnika | `latka113 (C)` [łańcuch] |
| 22 | Nowy sezon w karierze menedżera zaczyna się sam: po ostatniej kolejce wystarczy „Dalej”, „Do meczu” albo pr… | `latka114 (A)` [łańcuch]; `parytet-trybow (23)` [łańcuch] |
| 23 | Podsumowanie sezonu, cele zarządu i lista kończących się umów czekają w skrzynce i w raporcie dnia — nic ni… | `latka114 (A)` [łańcuch] |
| 24 | Przycisk „Dalej — nowy sezon” na pulpicie nadal działa jako skrót. | `latka114 (A)` [łańcuch] |
| 25 | Feta za awans, mistrzostwo albo puchar pojawia się także wtedy, gdy sezon zmieni się z kalendarza. | `latka114 (A)` [łańcuch] |
| 26 | Nowa gra po rozegranym sezonie jest taka sama jak gra rozpoczęta od zera — poprzednia rozgrywka nie zmienia… | `latka114 (B)` [łańcuch] |
| 27 | Wczytanie zapisu nie przenosi „pamięci” poprzedniej gry (boiska, rozmowy, puchary, trenerzy rywali, nowe mi… | `latka114 (B)` [łańcuch]; `latka119 (21)` [łańcuch] |
| 28 | Gra wieloosobowa: księga finansów, koszty wyjazdów kadry w pucharach i feta sezonu są osobne dla każdego me… | `latka114 (C)` [łańcuch] |
| 29 | Poprawki tekstów: „5 meczów bez punktu”, „Oferta za Krzysztofa … wygasła”, pensja z zagranicy pokazana „/ko… | `latka114 (C)` [łańcuch] |
| 30 | Kariera zawodnika: data urodzenia w profilu nie jest już ucinana na wąskim ekranie. | wizualne — bramka zrzutów |
| 31 | Sekcja kobieca: każde okno FIFA reprezentacji kobiet ma własną wiadomość zamiast pięciu identycznych. | `latka114 (C)` [łańcuch] |

## 2.1 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Sztab szkoleniowy na karcie: każdy pracownik osobno — rola, licencja trenerska, gwiazdki i to, co naprawdę… | `latka115 (1)` [wszystkie.sh]; `parytet-trybow (24)` [łańcuch] |
| 2 | Juniorzy w akademii widzą trenera swojej grupy, jego licencję i to, jak kadra grupy wpływa na rozwój. | `latka115 (1)` [wszystkie.sh] |
| 3 | Kalendarz pokazuje sprawy sztabu: egzaminy na kursach trenerskich, powroty ze staży, końce umów, terminy de… | `latka115 (2)` [wszystkie.sh] |
| 4 | Na ławce w meczu 3D siedzą prawdziwi ludzie ze sztabu — asystent, kierownik drużyny, fizjoterapeuta i lekar… | `latka115 (1)` [wszystkie.sh] |
| 5 | Wywiad po meczu w 3D: w karierze zawodnika siadasz przy stole konferencyjnym w stroju klubu, reporter pyta,… | `latka115 (5)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 6 | Rozmowa z trenerem w 3D: prośba o minuty, pozycję czy rolę toczy się w gabinecie trenera (w niższych ligach… | `latka115 (5)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 7 | Konferencje i rozmowy 3D same obniżają jakość obrazu na słabszych telefonach (rozdzielczość, płynność, cien… | `latka115 (3)` [wszystkie.sh] |
| 8 | Numery na koszulkach w meczu 3D: w ligach, w których klub nie ma stałych numerów, zawodnicy grają w komplet… | `latka115 (4)` [wszystkie.sh] |
| 9 | Niepełnoletni zawodnicy w Pucharze Polski i Superpucharze grają bez logo rozgrywek na przodzie koszulki — w… | `latka115 (4)` [wszystkie.sh] |
| 10 | Podgląd stroju: numer z przodu koszulki tylko tam, gdzie się go nosi (reprezentacje). | `latka115 (4)` [wszystkie.sh]; wizualne — bramka zrzutów |
| 11 | W aplikacji na Androida i iPhone'a bez grafiki 3D wywiady i rozmowy działają jak dotąd — tekstem. | `latka115 (5)` [wszystkie.sh] |
| 12 | Kariera zawodnika wygląda jak kariera menedżera: każda zakładka ma belkę w barwach klubu z najważniejszymi… | `latka116 (B)` [wszystkie.sh]; `parytet-trybow (25)` [łańcuch] |
| 13 | Profil, Kontrakt, Szatnia, Mecze, Dziennik i Media pokazują na górze formę, kondycję, portfel, oferty, hier… | `latka116 (B)` [wszystkie.sh] |
| 14 | Dolny pasek mieści pełne nazwy także na wąskich telefonach (360 px) — „Transfery” i „Kalendarz” bez ucinania | `latka116 (A)` [wszystkie.sh] |
| 15 | Okna edytora zawodnika i klubu, zapisu gry, wyboru kapitana i własnego herbu mają jednolity nagłówek z przy… | `latka116 (C)` [wszystkie.sh] |
| 16 | Stadiony 3D: żadna trybuna, dach ani budynek nie wchodzi na murawę ani w pas przy boisku — także przy deszc… | `latka116 (D)` [wszystkie.sh] |
| 17 | Okno dnia w kalendarzu, kadrowanie zdjęcia i wybór wykonawcy stałych fragmentów mają ten sam nagłówek z ✕ c… | `latka116 (C)` [wszystkie.sh] |
| 18 | Mecz 3D na małych stadionach: dach trybuny pod kamerą telewizyjną nie zasłania już dołu obrazu i bliższej l… | `latka116 (D — kamera TV)` [wszystkie.sh] |
| 19 | Mecz 3D: drzewa, domy i latarnie za trybuną pod kamerą telewizyjną nie wchodzą już w dół obrazu — widać cał… | `latka116 (D — kamera TV)` [wszystkie.sh] |
| 20 | Dach rozsuwany na wielkich arenach zasuwa się w mroźne dni także przy zwykłym obrazie meczu | `latka116 (D)` [wszystkie.sh] |
| 21 | Gra wieloosobowa na jednym urządzeniu: panel tury z belką klubu, liczbą gotowych menedżerów i tym, kto gra… | `latka116 (C — hot-seat)` [wszystkie.sh] |
| 22 | Trening na żywo ma nagłówek jak inne okna gry, z przyciskiem zamknięcia; sekcje treningu są czytelnie podpi… | `latka116 (C — trening)` [wszystkie.sh] |
| 23 | Przegląd lig: ligi i kluby jako wygodne karty do dotknięcia, a podgląd klubu pokazuje stadion, średnią ocen… | `latka116 (C — przegląd lig)` [wszystkie.sh] |
| 24 | Licencja trenera: przedłużenie wymaga 15 godzin doszkalania w ciągu trzech lat — każda konferencja szkoleni… | zastąpione w 2.1.7 (punkty doszkalania zamiast godzin); `paczka-p13` [łańcuch]; `parytet-trybow (26)` [łańcuch] |
| 25 | Mecz: zawodnik, któremu udzielono pomocy na boisku, schodzi na minutę i wraca po wznowieniu (nie dotyczy br… | `latka117 (1)` [łańcuch]; `parytet-trybow (26)` [łańcuch] |
| 26 | Mecz: sędzia odlicza 5 sekund przy wrzucie i rzucie od bramki — kto się spóźni, oddaje wrzut rywalowi, a z… | `latka117 (1)` [łańcuch] |
| 27 | Mecz: VAR może cofnąć czerwoną kartkę po niesłusznej drugiej żółtej i poprawić pomyłkę co do ukaranego zawo… | `latka117 (1)` [łańcuch] |
| 28 | Upał: w meczach ligowych krótka przerwa na napój na wniosek sędziego (około 30. i 75. minuty), w meczach eu… | `latka117 (1)` [łańcuch] |
| 29 | Ekstraklasa: na ławce do 12 rezerwowych, ale miejsca 10–12 tylko dla młodzieżowców. | `latka117 (1)` [łańcuch]; `parytet-trybow (26)` [łańcuch] |
| 30 | Puchar Polski: w dogrywce szósta zmiana bez dodatkowej przerwy; w barażach i pucharach europejskich dodatko… | `latka117 (1)` [łańcuch] |
| 31 | Towarzyskie mecze kadry: 8 zmian (11, gdy obie drużyny się zgodzą) i do 15 rezerwowych. | `latka117 (1)` [łańcuch] |
| 32 | Kartki: czerwona za dwie żółte — obie żółte liczą się do serii; opłaty za 3., 6. i 9. żółtą w 1.–3. Lidze i… | `latka117 (2)` [łańcuch] |
| 33 | Trener: osobne kary za czerwoną po dwóch żółtych, samoistną, ciężkie przewinienie i zachowanie wobec sędzie… | `latka117 (2)` [łańcuch] |
| 34 | Kibice: treści dyskryminujące to osobne przewinienie z wysoką karą; wojewoda może zamknąć sektory albo cały… | `latka117 (2)` [łańcuch]; `latka110 (3)` [wszystkie.sh] |
| 35 | Dawne kary zacierają się po 3 latach (poza korupcją). | `latka117 (2)` [łańcuch] |
| 36 | Transfery: wolny zawodnik może dołączyć poza oknem tylko do końca marca; bramkarza można dobrać w razie kon… | `latka117 (3)` [łańcuch] |
| 37 | Wypożyczenia: między dwoma klubami najwyżej 4, w kraju 8 zawodowców; skrócenie wypożyczenia tylko w oknie i… | `latka117 (3)` [łańcuch] |
| 38 | Ekwiwalent za wychowanka liczy się także według ligi klubu, który oddaje zawodnika. | `latka117 (3)` [łańcuch] |
| 39 | Zawodnicy z Ukrainy nie liczą się do limitu spoza UE; w składzie musi być co najmniej 8 Polaków. | `latka117 (3)` [łańcuch] |
| 40 | Młodzi w seniorach: od 16 lat, wcześniej tylko za zgodą rodziców, lekarza i (dla 14-latków) związku. | `latka117 (3)` [łańcuch] |
| 41 | 3. Liga: Pro Junior System — punkty za minuty młodzieżowców i nagrody pieniężne po sezonie. | `latka117 (4)` [łańcuch] |
| 42 | Licencje: wymagane oświetlenie, monitoring, sektor gości w Ekstraklasie, liczba drużyn młodzieżowych i kont… | `latka117 (6)` [łańcuch] |
| 43 | Tabela Ekstraklasy: przy równej liczbie punktów kilku drużyn liczą się też bramki zdobyte w meczach między… | `latka117 (5)` [łańcuch] |
| 44 | Kadra: jesienią 2026 Polska gra w Lidze Narodów; po urazie w kadrze klub dostaje odszkodowanie. | `latka117 (8)` [łańcuch] |
| 45 | Telebim i bandy LED kosztują tyle, ile sprzęt: w klasie C to już nie kilkaset złotych. | `latka119 (17)` [łańcuch]; `parytet-trybow (27)` [łańcuch] |
| 46 | Selekcjoner reprezentacji A pracuje tylko dla PZPN. Trener klubu nie dostanie oferty na kadrę A. | `latka119 (19)` [łańcuch] |
| 47 | Stary zapis, w którym prowadziłeś klub i kadrę A naraz: PZPN kończy łączenie funkcji, zostajesz w klubie. | `latka119 (19)` [łańcuch] |
| 48 | Kadry młodzieżowe można nadal prowadzić razem z klubem. | `latka119 (19)` [łańcuch] |
| 49 | Nowy selekcjoner wybrany przez PZPN nie jest jednocześnie trenerem żadnego klubu. | `latka119 (19)` [łańcuch] |
| 50 | CLJ: dopóki decydujesz o trenerze bez licencji, mecz juniorów nie kończy się karą. | `latka119 (20)` [łańcuch] |
| 51 | CLJ: koordynator szkolenia z właściwą licencją może być wpisany do protokołu meczu. | `latka119 (20)` [łańcuch] |
| 52 | CLJ: walkower 0:3 trafia naprawdę do tabeli juniorów, a nie tylko do wiadomości. | `latka119 (20)` [łańcuch] |
| 53 | Nowa gra i wczytanie zapisu nie pamiętają już poprzedniej gry (agenci, delegaci, wygląd osób, buty, przyśpi… | `latka119 (21)` [łańcuch]; `latka114 (B)` [łańcuch] |
| 54 | Kluby rywali przeżywają ten sam „codzienny” rytm co Twoja drużyna — bot bez Twojej taktyki rzadziej zgarnia… | `latka119 (18)` [łańcuch]; `regresja (1.4)` [nowe: regresja/tester.ts] |
| 55 | Media w grze mają wyłącznie wymyślone nazwy; zniknął tytuł łudząco podobny do prawdziwej gazety. | `latka119 (39)` [łańcuch]; `bez-zrodel` [łańcuch] |

## 2.1.1 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Skaner twarzy w kreatorach: zrób selfie albo wybierz zdjęcie z telefonu, a gra dopasuje do niego głowę 3D T… | `latka1171` [łańcuch] |
| 2 | Działa w kreatorze zawodnika, w kreatorze menedżera i przy tworzeniu zawodnika w karierze menedżera — to te… | `latka1171` [łańcuch] |
| 3 | Skaner mierzy proporcje twarzy: szerokość i długość głowy, rozstaw i wielkość oczu, szerokość ust, wargi, d… | `latka1171` [łańcuch] |
| 4 | Drobnych rysów nosa i profilu z selfie nie da się pewnie zmierzyć — dostają przeciętny kształt, do poprawki… | `latka1171` [łańcuch] |
| 5 | Odczytuje też karnację, kolor oczu, kolor włosów, linię włosów, grubość brwi i zarost, z korektą światła na… | `latka1171` [łańcuch] |
| 6 | Możesz dodać drugie zdjęcie z głową obróconą w bok | `latka1171` [łańcuch] |
| 7 | Fryzurę skaner tylko podpowiada (krótkie, maszynka, długie, ogolona) — dokładny styl wybierasz sam | `latka1171` [łańcuch] |
| 8 | Podgląd: Twoje zdjęcie obok obracanej głowy 3D, przełącznik przed/po i wskaźnik dopasowania | `latka1171` [łańcuch]; wizualne — bramka zrzutów |
| 9 | Po skanie wszystkie suwaki zostają do ręcznej poprawki, a „Cofnij” przywraca poprzedni wygląd | `latka1171` [łańcuch] |
| 10 | Słabe zdjęcie albo brak twarzy? Dostaniesz jasną wskazówkę, co poprawić, a kreator działa jak dotąd | `latka1171` [łańcuch] |
| 11 | Prywatność: zdjęcie nie opuszcza urządzenia i nie trafia do zapisu gry — zapisujemy tylko parametry twarzy | `latka1171` [łańcuch] |
| 12 | W grze zawsze jest nasza twarz 3D — zdjęcie nie jest naklejane na model | `latka1171` [łańcuch] |
| 13 | Skaner pobiera się przy pierwszym użyciu (ok. 8 MB) i potem działa bez internetu | `latka1171` [łańcuch] |
| 14 | Po aktualizacji gry przyciski działają od razu — nowa wersja nie blokuje już ekranu przez kilka sekund | `latka119a (A)` [łańcuch] |
| 15 | Porządki w pamięci gry po aktualizacji robią się w tle, gdy już grasz | `latka119a (A)` [łańcuch] |
| 16 | Szybszy start na telefonie: menu główne pokazuje się wcześniej, reszta gry wczytuje się w tle | `latka119a` [łańcuch]; `paczka-p7 (35)` [łańcuch] |
| 17 | Kalendarz: strzałki « » przewijają o cały rok — widać planowe kolejki trzech kolejnych sezonów i święta | `latka119a (B)` [łańcuch] |
| 18 | Nowa ikona na Androidzie: tablica z „9” w aluminiowej ramie, dobrze wygląda w kółku, kwadracie i ikonach te… | wizualne — bramka zrzutów |

## 2.1.2 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Aktualizacja jednym zamachem: po otwarciu gry od razu pobiera się najnowsza wersja, nawet po kilku łatkach… | `latka-aktualizacja` [łańcuch] |
| 2 | Ekran startowy pokazuje, do jakiej wersji się aktualizujesz i ile już pobrano (MB i procenty), a potem gra… | `latka-aktualizacja` [łańcuch]; wizualne — bramka zrzutów |
| 3 | Łatka wydana w trakcie gry: pasek u góry pokazuje postęp, a „Uruchom ponownie” pojawia się raz, dopiero gdy… | `latka-aktualizacja` [łańcuch] |
| 4 | Bez internetu albo przy bardzo słabym łączu gra startuje w obecnej wersji, a nowa dokończy się przy następn… | `latka-aktualizacja (3)` [łańcuch] |
| 5 | Karuzela trenerska: zwolniony trener AI zostawia klub trenerowi tymczasowemu, a każdy trener ma swój styl i… | `trener-kariera` [łańcuch] |
| 6 | Raport skauta mówi teraz także o trenerze rywala — jak lubi grać i czego się spodziewać | `trener-kariera` [łańcuch] |
| 7 | Na wyższych poziomach trudności rywal dobiera taktykę pod Twoją drużynę | `parytet-trybow (30 — kontra rywala)` [łańcuch] |
| 8 | Rozstanie za porozumieniem i czas bez pracy: oferty klubów przychodzą do Ciebie, a wypoczęty trener w nowym… | `trener-kariera` [łańcuch] |
| 9 | Zaufanie kibiców wraca do równowagi zamiast przyklejać się do 0 albo 100 — pasek na pulpicie wyjaśnia, skąd… | `kibice-zaufanie` [łańcuch] |
| 10 | Sondaże wśród kibiców przed ważnymi decyzjami klubu | `kibice-zaufanie` [łańcuch] |
| 11 | Pensje pokazujemy i negocjujemy miesięcznie (zł/mies.) — stare zapisy przeliczają się same | `latka202` [łańcuch]; `lista2-reszta` [łańcuch]; `latka114 (C)` [łańcuch] |
| 12 | Akademia: przyjęcia nowych chłopaków i zgody na grę 14- i 15-latków w seniorach (rodzice, lekarz) | `przepisy-r9b` [łańcuch] |
| 13 | Wypożyczenia z gwarancją minut i raportami; przerwanie wypożyczenia ma swoje warunki | `przepisy-r9b` [łańcuch] |
| 14 | Limit zawodników spoza UE egzekwowany zależnie od szczebla; wycofanie drużyny oznacza karę i degradację | `przepisy-r9b` [łańcuch] |
| 15 | Bramkarze mają na rzepie rękawic nazwisko, imię albo inicjały (czasem z numerem). | `latka119c (6)` [łańcuch] |
| 16 | Krwawiąca rana: zawodnik schodzi, wraca w zapasowej koszulce z tym samym numerem. | `latka119c (7)` [łańcuch] |
| 17 | W niższych ligach zapasowa koszulka jest czysta — numer nakleja się z taśmy. | `latka119c (7)` [łańcuch] |
| 18 | Po ranie głowy wraca z opaską, po rozciętym łuku — z plastrem. | `latka119c (7)` [łańcuch] |
| 19 | Puchary europejskie i kadry: sztab nosi imienne akredytacje na smyczy (funkcja, strefy, numer). | `latka119c (8)` [łańcuch] |
| 20 | Lekarz i fizjoterapeuta też mają akredytację — w kolorze służby medycznej. | `latka119c (8)` [łańcuch] |
| 21 | Kamizelka GPS pod koszulką: widać moduł na plecach na treningu, w szatni i w meczach wyższych lig. | `latka119c (9)` [łańcuch] |
| 22 | W szatni stoi skrzynia ładująca moduły GPS (tylko w klubach z systemem GPS). | `latka119c (9)` [łańcuch] |
| 23 | Wyjście z tunelu: kadry w bluzach hymnowych, w chłodzie także drużyny w pucharach. | `latka119c (10)` [łańcuch] |
| 24 | Bluzy i kurtki zdejmują po hymnie, a gdy hymnu nie ma — przy powitaniu. | `latka119c (10)` [łańcuch] |
| 25 | W mrozie część zawodników gra w czarnej czapce zimowej — zależnie od nawyku. | `latka119c (13)` [łańcuch] |
| 26 | Zmarzluchy zakładają rękawiczki już w chłodzie, twardziele grają w krótkim rękawie. | `latka119c (13)` [łańcuch] |
| 27 | Lajkry zawsze w kolorze spodenek, koszulka termiczna zawsze w kolorze koszulki. | `latka119c (13)` [łańcuch]; `ubior/test_kolory_bielizny` [wszystkie.sh] |
| 28 | Szybki mecz nie pokazuje już samouczka kariery nad boiskiem. | `latka119c (3/4)` [łańcuch] |
| 29 | Dłonie: rękaw marynarki i kurtki sztabu domyka się równo na nadgarstku — ręka nie wygląda na uciętą. | wizualne — bramka zrzutów |
| 30 | Rękawice (bramkarskie i zimowe) bez termo: skóra przedramienia nie wchodzi już zębami w mankiet. | wizualne — bramka zrzutów |
| 31 | Akredytacja wisi na mostku przed marynarką, a nie w niej. | wizualne — bramka zrzutów |

## 2.1.3 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowy ekran aktualizacji w stylu gry: noc meczowa z jupiterami i murawą, duży numer wersji, złoty pasek z to… | wizualne — bramka zrzutów; `latka-aktualizacja` [łańcuch] |
| 2 | Pasek nowej wersji w trakcie gry wygląda jak menu gry — piłka, procent i złoty przycisk „Uruchom ponownie” | wizualne — bramka zrzutów; `latka-aktualizacja` [łańcuch] |
| 3 | Skaner twarzy, runda 2: koniec z fałszywymi wąsami, fryzura rozpoznana w 89%, zarost w 89% | `latka1171` [łańcuch] |
| 4 | Asystent AUTO ustawia całą drużynę od A do Z: jedenastka, ławka, rola i zadanie każdego zawodnika, kapitan… | `paczka-p5 (A)` [łańcuch]; `parytet-trybow (32)` [łańcuch] |
| 5 | Tak samo działa w karierze menedżera, w karierze zawodnika (trener AI; gdy jesteś kapitanem, opaska jest Tw… | `paczka-p5 (A)` [łańcuch] |
| 6 | Kluby AI kupują, sprzedają i wypożyczają zawodników w trakcie sezonu — tylko w otwartym oknie transferowym… | `paczka-p5 (B)` [łańcuch] |
| 7 | Nowy sezon 2027/28 i kolejne: awanse i spadki, kadry, numery, kontrakty — świat gra dalej bez błędów przez… | `paczka-p5 (B)` [łańcuch] |
| 8 | Nowe kluby w najniższych klasach: gdy w podokręgu zabraknie wolnych miejscowości, klub może powstać w sąsie… | `paczka-p5 (24)` [łańcuch] |
| 9 | Sztaby z czasem się zmieniają: trenerzy i specjaliści klubów AI podnoszą kwalifikacje, a najlepszych podkup… | `paczka-p5 (25)` [łańcuch] |
| 10 | Kariera zawodnika: gdy ktoś ze sztabu Twojego klubu odchodzi, klub zatrudnia następcę; trener AI wysyła lud… | `paczka-p5 (25)` [łańcuch] |
| 11 | Lepszy fizjoterapeuta i trener przygotowania fizycznego w klubach AI to mniej urazów. | `paczka-p5 (25)` [łańcuch] |
| 12 | Kadry U-15 na całym świecie: w Europie turnieje rozwojowe w czterech drużynach, na innych kontynentach mecz… | `paczka-p5 (55)` [łańcuch] |
| 13 | Powołania do kadry U-15 dla zawodników z rocznika U-15. | `paczka-p5 (55)` [łańcuch] |
| 14 | Sędziowie meczów reprezentacji: prawdziwi sędziowie międzynarodowi z kraju neutralnego, cały zespół z jedne… | `paczka-p5 (57)` [łańcuch] |
| 15 | Obsada sędziowska jest znana kilka dni przed meczem — w zapowiedzi i w relacji meczu kadry, tak samo dla se… | `paczka-p5 (57)` [łańcuch] |
| 16 | Puchary europejskie: obsady sędziowskie tylko z prawdziwych sędziów UEFA — bez wymyślonych nazwisk | `paczka-p9 (A)` [łańcuch]; `paczka-p4` [łańcuch] |
| 17 | Po skanie 2–3 warianty fryzury i zarostu do wyboru jednym dotknięciem — ten sam edytor we wszystkich 3 krea… | `latka1171` [łańcuch] |
| 18 | Skaner mierzy 24 proporcje twarzy zamiast 12 (nos, żuchwa, kości policzkowe, broda); zdjęcie z boku poprawi… | `latka1171` [łańcuch] |
| 19 | Przy wolnym łączu widać szacowany czas pobierania, a gra może wystartować w obecnej wersji | `latka-aktualizacja` [łańcuch] |
| 20 | Prywatność bez zmian: zdjęcie nie opuszcza telefonu, do gry trafiają tylko liczby parametrów twarzy | `latka1171` [łańcuch] |
| 21 | Kibice reprezentacji Polski rozwijają oprawę „Do boju Polsko” — biało-czerwona sektorówka z hasłem przez ob… | `paczka-p2 (40)` [łańcuch]; `parytet-trybow (31)` [łańcuch] |
| 22 | Kibice rywali kadry machają flagami w barwach swojego kraju | `paczka-p2 (40)` [łańcuch] |
| 23 | Wędrująca oprawa „Do boju Polsko” ma nowy wygląd: dwa pola jak flaga, hasło, flagi na kijach i rząd szalikó… | `paczka-p2 (40)` [łańcuch] |
| 24 | Na flagach i pasach opraw wiszą prawdziwe nazwy grup i fanklubów | `paczka-p2 (40)` [łańcuch] |
| 25 | Przyśpiewki i hasła bez wulgaryzmów, przemocy, narkotyków, alkoholu, polityki i religii — także tych „zamas… | `paczka-p2 (50)` [łańcuch] |
| 26 | Własne hasła w sklepie kibica przechodzą ten sam filtr | `paczka-p2 (50)` [łańcuch] |
| 27 | Bandy w stylu branż: marki sprzętu ze strzałką, bukmacherzy z oznaczeniem 18+, banki w granacie i złocie, n… | `paczka-p2` [łańcuch] |
| 28 | 100 marek strojów, 100 marek butów i 100 marek rękawic — wszystkie wymyślone, każda z własnym logo | `paczka-p2` [łańcuch]; `korki` [wszystkie.sh] |
| 29 | Każdy zawodnik ma inne korki, każdy bramkarz inne rękawice, każdy sędzia inne buty — w całej grze, także po… | `paczka-p2` [łańcuch]; `parytet-trybow (31)` [łańcuch] |
| 30 | Ten sam sędzia zawsze gra w swoich butach | `paczka-p2` [łańcuch] |
| 31 | Numer 1 w kadrach rywali nosi już tylko bramkarz | `paczka-p2 (numery kadr)` [łańcuch] |
| 32 | Superpuchar UEFA: w sierpniu zwycięzca Ligi Mistrzów gra ze zwycięzcą Ligi Europy na neutralnym stadionie —… | `paczka-p3 (A)` [łańcuch]; `parytet-trybow (33)` [łańcuch] |
| 33 | Edycja 2026 zgodna z rzeczywistością: 12 sierpnia, 21:00, Stadion Salzburg; remis to od razu rzuty karne. | `paczka-p3 (A)` [łańcuch] |
| 34 | Na rękawie w Superpucharze odznaka obrońcy trofeum i odznaka kampanii UEFA, a zwycięzca dostaje replikę tro… | `paczka-p3 (A, B)` [łańcuch] |
| 35 | Nowa oprawa TV i stadionu Superpucharu UEFA: własny emblemat, stadion „czysty”, trofeum na postumencie i ce… | `paczka-p3 (C)` [łańcuch] |
| 36 | Naszywka DEBUT w Lidze Mistrzów 2026/27: zawodnik w pierwszym meczu LM ma niebieski element na odznace — ty… | `paczka-p3 (B, D)` [łańcuch] |
| 37 | Finał LM, LE i LK: na piersi haftowany opis meczu — drużyny, miasto i data. | `paczka-p3 (B)` [łańcuch] |
| 38 | Każda liga ZPN (IV liga → klasa C) i każdy wojewódzki Puchar Polski ma własny puchar w barwach swojego zwią… | `paczka-p3 (E)` [łańcuch] |
| 39 | Mapa oznaczeń strojów A–E: Polska, ZPN, puchary europejskie, reprezentacje i ligi świata — naszywki i zasad… | `paczka-p3 (F)` [łańcuch] |

## 2.1.4 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Nowy nagłówek kariery: złota linia zamiast niebieskiego paska u góry, herb klubu wyraźny na ciemnym tle — h… | `paczka-p6 (A)` [łańcuch]; wizualne — bramka zrzutów |
| 2 | Grafika 3D: nowy renderer WebGPU na urządzeniach, które go obsługują, z automatycznym powrotem do WebGL; na… | `paczka-p6 (B)` [łańcuch] |
| 3 | Opaski na nadgarstek są dwukolorowe, rękawice też — z kontrastowym chwytem dłoni; w 3D widać taśmy kinesio… | `paczka-p6` [łańcuch]; `parytet-trybow (35)` [łańcuch] |
| 4 | Scena 3D w nagłówku nie prześwituje pod napisami; tablica z tabelą pokazuje strefy (awans, puchary, spadek)… | `paczka-p6 (A)` [łańcuch]; wizualne — bramka zrzutów |
| 5 | „Tabela wokół Ciebie” na pulpicie: strefy miejsc z legendą (w Ekstraklasie także miejsca w eliminacjach eur… | `paczka-p6 (A)` [łańcuch] |
| 6 | Wspólny motyw gry rozszerzony o nowe kolory, gradienty i cienie nagłówka — menu, ekran startu i ekrany kari… | `paczka-p6 (A)` [łańcuch] |
| 7 | Długie listy kadry i sztabu ładują się partiami, a wiersze poza ekranem nie obciążają telefonu — ekrany otw… | `paczka-p6 (A)` [łańcuch] |
| 8 | Twój trener wygląda wszędzie tak samo: pulpit, profil, konferencja, rozmowy i sceny 3D (koniec z raz łysym,… | `paczka-p6 (A)` [łańcuch]; `parytet-trybow (35)` [łańcuch] |
| 9 | Plansza przerwy i końca meczu: nazwiska strzelców nie są ucinane. | `paczka-p6 (A)` [łańcuch] |
| 10 | Ustawienia → Grafika: wybór renderera (automatycznie, WebGPU, WebGL) i licznik klatek. | `paczka-p6 (B)` [łańcuch] |
| 11 | Duże herby klubów oraz puchary i medale w gablotach wyglądają jak prawdziwe przedmioty 3D. | `paczka-p6 (B)` [łańcuch] |
| 12 | Wokół Twojego stadionu powstało mini-miasto dnia meczowego: bramy, kasy, parkingi, budki z jedzeniem, sklep… | `paczka-p6 (B)` [łańcuch] |
| 13 | Konferencje i rozmowy: parkiet, tynk, drewniane meble i prawdziwy widok z okna na boisko; trener reaguje mi… | `paczka-p6 (C)` [łańcuch] |
| 14 | Dolna krawędź rękawicy bramkarza jest gładka (bez ząbków). | wizualne — bramka zrzutów |
| 15 | Lekarz na ławce siedzi z założonymi rękami — palce nie przenikają już przez spodnie. | wizualne — bramka zrzutów |
| 16 | Kibice rywali w meczach reprezentacji machają prawdziwymi flagami swoich państw (np. Austria: czerwono-biał… | `paczka-p2` [łańcuch]; wizualne — bramka zrzutów |
| 17 | Oprawa „Do boju Polsko” wygląda jak materiał: faktura tkaniny, fałdy i światło. | wizualne — bramka zrzutów |
| 18 | Motyw oprawy (np. koło na oprawie Widzewa) nie zasłania już hasła — napis zawsze ma wolne miejsce i jest na… | wizualne — bramka zrzutów |
| 19 | Emblemat Superpucharu UEFA: napis „SUPERPUCHAR” nie dotyka krawędzi tarczy. | `paczka-p6` [łańcuch]; `parytet-trybow (35)` [łańcuch] |
| 20 | Herby klubów zagranicznych: 2805 → 4389 (bez przezroczystego tła), klubów bez herbu 4463 → 2453. | `paczka-p4` [łańcuch] |
| 21 | Znaki federacji reprezentacji: 135 → 142 z 211 (dodane: Bangladesz, Boliwia, Republika Zielonego Przylądka,… | `paczka-p4` [łańcuch] |
| 22 | Sędziowie UEFA i FIFA z datą urodzenia: 0 → 299 z 440, z rokiem wejścia na listę FIFA: 0 → 40 (pozostali: b… | `paczka-p4` [łańcuch] |
| 23 | Kluby europejskie z herbem: 427/433 → 433/433, sparingi 107/315 → 268/315, transfery 42/170 → 149/171. | `paczka-p4` [łańcuch]; `herby-obce` [łańcuch] |
| 24 | Kadry z herbami klubów: 427/2821 → 2547/2821, wypożyczenia 692/6021 → 4814/6021, kariery 163/1469 → 824/1470. | `paczka-p4` [łańcuch]; `herby-obce` [łańcuch] |
| 25 | Opis obsady meczu pucharowego pokazuje datę urodzenia i staż FIFA głównego sędziego: 0 → 1 pole. | `paczka-p4` [łańcuch] |
| 26 | Kluby bez nazwy stadionu: 169 → 168 (Naprzód Jędrzejów). | `paczka-p4` [łańcuch] |

## 2.1.5 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Szybszy start na telefonie — menu gotowe wcześniej (ok. 1,3 s szybciej na iPhonie), tło stadionu nie blokuj… | `paczka-p7 (35)` [łańcuch] |
| 2 | Ekran „Nowa kariera” otwiera się od razu, dane gry dochodzą w tle; mniej danych do pobrania przy pierwszym… | `paczka-p7 (35)` [łańcuch] |
| 3 | Ustawienia → Grafika: czytelny opis silnika 3D (np. „WebGPU: dostępne na tym urządzeniu”, „Ostatnia scena 3… | `paczka-p7` [łańcuch] |
| 4 | Lista sztabu i personelu oraz kadra otwierają się płynnie także w Ekstraklasie. | `paczka-p7` [łańcuch] |
| 5 | Bramkarz grający awaryjnie w polu dostaje rolę pomocnika lub obrońcy. | `paczka-p7 (37)` [łańcuch] |
| 6 | Napisy kibiców: „Zarząd do dymisji” i nazwy miejscowości już przechodzą przez filtr. | `paczka-p7 (37)` [łańcuch] |
| 7 | „Co dziś ważne”: niedostępni z tym samym powodem w jednym zdaniu; zgłoszeni spoza listy nie liczą się jako… | `paczka-p7 (37)` [łańcuch] |
| 8 | Telefony: bez ucinania etykiet liczb, opisów poziomu trudności, wpisów dziennika, historii transferów i ter… | `paczka-p7 (37)` [łańcuch]; wizualne — bramka zrzutów |
| 9 | Profil zawodnika: podpisy strojów i nagłówek mieszczą się na ekranie; tytuły okien mieszczą się w dwóch lin… | `paczka-p7 (37)` [łańcuch]; wizualne — bramka zrzutów |

## 2.1.6 (17.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Konferencje, rozmowy, szatnia, prezentacja, biuro trenera, a także ceremonie, gablota trofeów, losowanie pu… | `paczka-p9 (B)` [łańcuch] |
| 2 | Po pierwszym wejściu scena pokazuje się od razu: zanim grafika 3D się wczyta, widać jej ostatni obraz, któr… | `paczka-p9 (B)` [łańcuch] |
| 3 | Na urządzeniu, które nie obsługuje grafiki 3D, zamiast pustej ramki zobaczysz obraz sceny. | `paczka-p9 (B)` [łańcuch] |
| 4 | Przy słabej baterii sceny 3D zwalniają, a gdy są poza ekranem albo gra jest w tle — zatrzymują się. | `paczka-p9 (B)` [łańcuch] |
| 5 | W szatni trener i zawodnicy poruszają ustami w rytm głosu, patrzą na mówiącego, mrugają, a ich miny zmienia… | `paczka-p9 (B)` [łańcuch] |
| 6 | Postacie na konferencjach i w rozmowach mrugają i biorą oddech na przecinkach i kropkach; mimika po odpowie… | `paczka-p9 (C)` [łańcuch] |
| 7 | Garnitury, swetry i dresy mają fakturę materiału, a w szatni i sali konferencyjnej widać tynk ścian, słoje… | `paczka-p9 (C)` [łańcuch]; wizualne — bramka zrzutów |
| 8 | Ścianka sponsorów na konferencji i prezentacji pokazuje znaki sponsorów Twojego klubu obok herbu. | `paczka-p9 (C)` [łańcuch] |
| 9 | W pucharach europejskich sędziów prowadzą ich prawdziwe zespoły — asystenci, sędzia techniczny i VAR. | `paczka-p9 (A)` [łańcuch] |
| 10 | Wszystkie okna w grze — od finansów i akademii po profil zawodnika, puchary, encyklopedię i negocjacje — wy… | `paczka-p10` [łańcuch]; `parytet-trybow (39)` [łańcuch] |
| 11 | Na tablecie ekrany i okna układają się w dwie kolumny (także w karierze zawodnika: profil, kontrakt, szatni… | `paczka-p10` [łańcuch] |
| 12 | Długie imiona i nazwiska, nawet z łącznikiem, mieszczą się w nagłówkach, kadrze i na karcie zawodnika — mni… | `paczka-p10` [łańcuch] |
| 13 | Okno sztabu otwiera się od razu, a twarze i dalsze sekcje dochodzą chwilę później. | `paczka-p10` [łańcuch] |
| 14 | Długie listy i tabele przewijają się płynniej, bo telefon rysuje tylko to, co widać. | `paczka-p10` [łańcuch] |
| 15 | W karierze zawodnika zmiana zakładki ma to samo płynne przejście co u menedżera (przy „ograniczaniu ruchu”… | `paczka-p10` [łańcuch] |
| 16 | Tablica świetlna w tle paska u góry nie prześwituje już za nazwą klubu, a pasek nowej wersji pokazuje aktua… | `paczka-p10` [łańcuch]; wizualne — bramka zrzutów |
| 17 | Skaner twarzy jest na kroku „Twarz” w kreatorze menedżera i zawodnika — zdjęcie zostaje w telefonie, gra za… | `paczka-p10` [łańcuch]; `parytet-trybow (39)` [łańcuch] |
| 18 | W karierze zawodnika pod nagłówkiem na telefonie też porusza się żywa scena 3D. | `paczka-p10` [łańcuch]; `parytet-trybow (39)` [łańcuch] |
| 19 | Ustawienia → Grafika: „Oszczędzanie baterii” — Auto, Wł. albo Wył. | `paczka-p10` [łańcuch]; `paczka-p9 (B)` [łańcuch] |

## 2.1.7 (18.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Twarze prawdziwych piłkarzy i trenerów są bardziej podobne: kształt twarzy (szczęka, podbródek, długość twa… | `paczka-p11` [łańcuch]; `parytet-trybow (40)` [łańcuch] |
| 2 | Ponad 140 najważniejszych osób — Ekstraklasa, kadra i gwiazdy — sprawdzonych ręcznie: kolor włosów, fryzura… | `paczka-p11` [łańcuch] |
| 3 | Trenerzy noszą okulary tylko wtedy, gdy noszą je naprawdę (np. Marek Papszun); łysi trenerzy (np. Mariusz J… | `paczka-p11` [łańcuch] |
| 4 | Broda i kolor włosów odczytywane trafniej; sprawdzone osoby nie siwieją przedwcześnie. | `paczka-p11` [łańcuch] |
| 5 | 130 kolejnych zagranicznych klubów ma prawdziwy herb zamiast zastępczego emblematu (m.in. Galatasaray, Spar… | `paczka-p12` [łańcuch]; `herby-obce` [łańcuch] |
| 6 | Nowe herby widać w historii kariery, przy transferach i wypożyczeniach, w kadrach reprezentacji i przy spar… | `paczka-p12` [łańcuch]; `herby-obce` [łańcuch] |
| 7 | Nazwy klubów przy wypożyczeniach zawodników zagranicznych bez zbędnych znaków „[[”. | `paczka-p12` [łańcuch] |
| 8 | Licencja trenera jest ważna do 31 grudnia trzeciego roku, jak w Konwencji Trenerskiej PZPN. | `paczka-p13` [łańcuch] |
| 9 | Doszkalanie w punktach: 15 pkt w czasie ważności licencji; pięć form szkoleń — kursokonferencja (5 pkt), ko… | `paczka-p13` [łańcuch] |
| 10 | Przedłużenie licencji: UEFA Pro i A bez opłaty, UEFA B 300 zł, UEFA C 150 zł; spóźniony wniosek drożej (Pro… | `paczka-p13` [łańcuch] |
| 11 | Trener bez pracy i asystenci w sztabie zbierają punkty tak samo; godziny doszkalania z wcześniejszych zapis… | `paczka-p13` [łańcuch] |

## 2.1.8 (18.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | 244 kolejne kluby mają prawdziwy herb zamiast zastępczego emblematu (m.in. Bury, Kidderminster Harriers, Ma… | `parytet-trybow (P14)` [łańcuch]; `herby-obce` [łańcuch] |
| 2 | Nowe herby widać w historii kariery, przy transferach, w kadrach reprezentacji i przy sparingach — w każdym… | `parytet-trybow (P14)` [łańcuch]; `herby-obce` [łańcuch] |
| 3 | Kolejni kadrowicze (m.in. Puchacz, Skóraś, Poręba, Kubiak, Rózga, Pyrka) mają twarze na podobieństwo prawdz… | `parytet-trybow (P15)` [łańcuch] |
| 4 | Sędziowie Ekstraklasy z twarzą na podobieństwo: Marciniak, Stefański, Sylwestrzak, Kwiatkowski, Musiał, Myć. | `parytet-trybow (P15)` [łańcuch] |
| 5 | Polski sędzia w Lidze Mistrzów, Lidze Europy i Lidze Konferencji wygląda tak samo jak w Ekstraklasie. | `parytet-trybow (P15)` [łańcuch] |
| 6 | Rozmowy, konferencje i szatnia 3D mogą działać na nowszej grafice WebGPU (twarze, stroje, buty) — płynniej… | `parytet-trybow (P16)` [łańcuch] |
| 7 | Postacie bez prawdziwej twarzy ruszają ustami w rytm głosu podczas rozmów i konferencji. | `parytet-trybow (P16)` [łańcuch] |
| 8 | Na iPhonie (tryb lekki) twarze mają oczy, brwi i usta z mimiką, a ubrania cywilne fakturę tkaniny. | `parytet-trybow (P16)` [łańcuch]; wizualne — bramka zrzutów |
| 9 | Kalendarz zawodnika na tablecie w dwóch kolumnach; długie nazwisko w karcie profilu mieści się w 2 liniach. | `parytet-trybow (P16)` [łańcuch]; wizualne — bramka zrzutów |
| 10 | Start kariery bez zacięć: po wybraniu ligi i klubu gra pokazuje pasek „Tworzę świat…” zamiast zamrażać ekra… | `parytet-trybow (P17)` [łańcuch] |
| 11 | Start kariery jest też szybszy — porządkowanie kadr rywali trwa kilka razy krócej, a wylosowany świat jest… | `parytet-trybow (P17)` [łańcuch] |
| 12 | Herby 3D: herb Twojego klubu stoi jako złota, obracająca się bryła na stoliku przy prezentacji nowego zawod… | `parytet-trybow (P18)` [łańcuch] |
| 13 | Ten sam herb co w całej grze — dla klubów polskich, zagranicznych, reprezentacji i klubów z emblematem gry. | `parytet-trybow (P18)` [łańcuch] |
| 14 | Stadion „Mój klub” w 3D uruchamia się szybciej z zapamiętanego kadru i oszczędza baterię, gdy jest poza ekr… | `parytet-trybow (P16b)` [łańcuch] |
| 15 | Start kariery bez zacięcia: portrety na pulpicie pojawiają się chwilę po ekranie (do tego czasu lekka sylwe… | `parytet-trybow (P19)` [łańcuch] |
| 16 | Ochraniacz trzyma jeden pas na każdej nodze, na dole, tuż pod ochraniaczem: albo opaska na rzep z wyraźnym… | `parytet-trybow (49)` [łańcuch]; `lowca-bledow/test_lataka163` [wszystkie.sh] |
| 17 | Opaska i taśma mają u wszystkich tę samą szerokość i równe, proste krawędzie; zgodnie z przepisami zawsze w… | `parytet-trybow (49)` [łańcuch] |
| 18 | Kreator zawodnika: zakładka „Sprzęt” naprawdę działa w grze — getry nad kolano (aż pod spodenki), do kolana… | `parytet-trybow (50)` [łańcuch] |
| 19 | Nowe opcje sprzętu: kolorystyka korków, kolor rękawic bramkarskich, opaska na ramię, opaska na nadgarstek,… | `parytet-trybow (50)` [łańcuch] |
| 20 | Przycisk „🎒 Losuj sprzęt” losuje tylko sprzęt, a „💾 Zapisz jako szablon” zapamiętuje do 5 Twoich wyglądów —… | `parytet-trybow (50)` [łańcuch] |
| 21 | Zgodnie z przepisami opaski i taśma mają zawsze kolor tej części getra, na której leżą. | `parytet-trybow (49)` [łańcuch] |
| 22 | Płynniej na słabszych telefonach: wejście w Skład i Klub bez kilkusekundowego zacięcia, a menu i sceny 3D p… | `parytet-trybow (51)` [łańcuch] |
| 23 | Herby 3D na odznakach ładują się szybciej, a pasek u góry kariery nie przycina, gdy w tle powstają portrety. | `parytet-trybow (51)` [łańcuch] |

## 2.1.9 (18.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kariera zawodnika wygląda teraz tak samo jak kariera menedżera: ten sam nagłówek z herbem klubu, rozgrywkam… | `parytet-trybow (52)` [łańcuch] |
| 2 | Zapis w karierze zawodnika działa jak u menedżera: w „Więcej” są „Szybki zapis” i „Zapisz jako…” (slot, now… | `parytet-trybow (52)` [łańcuch] |
| 3 | Komunikaty i pytania w całej grze wyświetlają się w oknie gry zamiast w systemowym okienku przeglądarki. | `parytet-trybow (52)` [łańcuch] |
| 4 | Skaner twarzy na iPhonie działa: po „Zrób selfie” albo „Wybierz zdjęcie” zdjęcie wraca do gry (także w apli… | `parytet-trybow (53)` [łańcuch] |
| 5 | OVR wszędzie liczony tak samo jak na karcie zawodnika (24,7 to 24) — belka kariery i karta pokazują tę samą… | `parytet-trybow (53)` [łańcuch] |
| 6 | Profil zawodnika liczy też mecze, gole i asysty w lidze juniorów w tym sezonie (koniec z „Mecze 0” po 12 me… | `parytet-trybow (53)` [łańcuch] |
| 7 | Umowy mają zapis o hali i plaży (gra dozwolona, za zgodą klubu albo zakaz) — ustalasz go w negocjacjach jak… | `parytet-trybow (53)` [łańcuch]; `latka206b` [łańcuch] |
| 8 | Każda zgoda albo odmowa na halę i plażę ma skutki: zawodnik, któremu na tym zależy, traci po odmowie morale… | `parytet-trybow (53)` [łańcuch] |
| 9 | Nowe zapisy w umowach: premia za awans, za utrzymanie, za liczbę występów, premia lojalnościowa, niższa pen… | `parytet-trybow (53)` [łańcuch] |
| 10 | Premie z umów klub wypłaca po sezonie, a świadczenia są kosztem klubu co kolejkę — w obu karierach tak samo. | `parytet-trybow (53)` [łańcuch] |

## 2.1.10 (19.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | W karierze juniora tabela otwiera się na Twojej lidze juniorów, a Twoja drużyna jest wyróżniona; ligi junio… | `parytet-trybow (54)` [łańcuch] |
| 2 | Umowa amatorska i szkoleniowa juniora pokazuje zapis o hali i plaży (i szkołę) — tak samo jak panel „Hala i… | `parytet-trybow (54)` [łańcuch] |
| 3 | Kreator wyglądu: krój napisu na plecach, podeszwa i cholewka korków, krój rękawic bramkarskich, plaster na… | `parytet-trybow (54)` [łańcuch] |
| 4 | W kreatorze możesz porównać wygląd przed zmianami i po, a w karierze zawodnika („Życie”) zmienić fryzurę w… | `parytet-trybow (54)` [łańcuch] |
| 5 | Na modelu 3D lepiej widać getry nad kolanem, tejpy (kostki, nadgarstki, dwa palce razem), opaskę na włosy i… | `parytet-trybow (54)` [łańcuch]; wizualne — bramka zrzutów |
| 6 | Kreator zawodnika ma nowy krok „Osobowość”: charakter (lider, cichy profesjonalista, porywczy, showman), ci… | `parytet-trybow (55)` [łańcuch] |
| 7 | Charakter działa w grze: porywczy częściej dyskutuje z sędzią i łapie kartki, lider ma większe szanse na op… | `parytet-trybow (55)` [łańcuch] |
| 8 | Po Twoim golu relacja opisuje cieszynkę — na ważne gole tę ulubioną. | `parytet-trybow (55)` [łańcuch] |
| 9 | Kibice z Twoich stron lubią „swojego”: wyższa popularność w klubie z regionu, a transfer do klubu młodzieżo… | `parytet-trybow (55)` [łańcuch] |
| 10 | Ścieżka startowa: wychowanek akademii, późny talent (niżej na start, większy zapas rozwoju) albo powrót z z… | `parytet-trybow (55)` [łańcuch] |
| 11 | Typ agenta ma znaczenie: chciwy żąda więcej i bierze wyższą prowizję, lojalny bierze mniej, a agent z konta… | `parytet-trybow (55)` [łańcuch] |
| 12 | Cel kariery z etapami i nagrodami (morale, popularność, lepsze oferty sponsorów) — w „Więcej” → „Cel karier… | `parytet-trybow (55)` [łańcuch] |

## 2.1.11 (19.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Rytuał przedmeczowy ma znaczenie: dziewięć rytuałów do wyboru (m.in. dotknięcie murawy, spojrzenie w niebo, … | `parytet-trybow (56)` [łańcuch] |
| 2 | Styl gry działa w każdym meczu — w tle, z raportem i na żywo: drybler częściej idzie na obrońcę i wymusza fa… | `parytet-trybow (56)` [łańcuch] |
| 3 | Styl gry musi pasować do pozycji (bramkarz nie zostanie lisem pola karnego); profil zawodnika pokazuje rytua… | `parytet-trybow (56)` [łańcuch] |
| 4 | W kreatorze kariery zawodnika poziom trudności wybierasz z tych samych kafli co w karierze menedżera (gwiazd… | `parytet-trybow (56)` [łańcuch] |
| 5 | Strój w 3D jak współczesny komplet meczowy: dłuższe spodenki (ok. dłoń nad kolanem, prosty brzeg, matowa tka… | `parytet-trybow (56)` [łańcuch]; wizualne — bramka zrzutów |
| 6 | Drużyna wycofana lub skreślona z rozgrywek ma w tabeli dopisek „wycofana” i zajmuje ostatnie miejsce — zamia… | `parytet-trybow (58)` [łańcuch]; `przeglad-pol` [łańcuch] |
| 7 | Grafika 3D: automatyczny przegląd stadionów, murawy i postaci + poprawki — linie i bramki zgodne z przepisam… | `parytet-trybow (57)` [łańcuch]; `audyt3d` [łańcuch]; wizualne — bramka zrzutów |
| 8 | Przegląd strojów wszystkich drużyn w grze — od Ekstraklasy po klasę C, rezerwy, juniorzy, kluby europejskie … | `parytet-trybow (56)` [łańcuch]; `stroje-komplet` [łańcuch] |
| 9 | Kariera zawodnika na tych samych ekranach co kariera menedżera: w Meczach terminarz i wyniki całej kolejki l… | `parytet-trybow (59)` [łańcuch] |

## 2.1.12 (19.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Kariera zawodnika w akademii: na karcie i w profilu numer wybrany w kreatorze, data meczu w terminarzu zgodn… | `parytet-trybow (60)` [łańcuch] |
| 2 | Ligi juniorów bez powtórzonych nazw, tabela z właściwym organizatorem i bez prześwitującego tła, a mapa woje… | `parytet-trybow (60)` [łańcuch] |
| 3 | Kreator zawodnika: podgląd wieku od wieku zawodnika, tatuaże od 18 lat, 15-latek bez zarostu, kasztanowe wło… | `parytet-trybow (60)` [łańcuch] |
| 4 | Zawodnik nie decyduje za klub: obóz, obciążenia i sparingi są tylko do podglądu; opisy poziomu trudności i o… | `parytet-trybow (60)` [łańcuch] |
| 5 | Stroje: juniorzy z naszywką swojej ligi, w Sprzęcie getry, które wybrałeś, okno strojów w pełni kryjące, a d… | `parytet-trybow (60)` [łańcuch]; `parytet-trybow (56)` [łańcuch]; wizualne — bramka zrzutów |
| 6 | Sędziowie ubrani tak starannie jak zawodnicy i sztab: termo i lajkry w kolorach stroju i w marce partnera ko… | `parytet-trybow (60)` [łańcuch]; `parytet-trybow (56)` [łańcuch] |
| 7 | Każda osoba na stadionie i wokół meczu kompletnie ubrana według roli i pogody… | `osoby-stadion` [łańcuch] (B, C, F); `parytet-trybow (61)` [łańcuch] |
| 8 | Dziennikarze, goście losowania, oficjele, robotnicy, greenkeeper i kibice w menu jako pełne postacie… | `osoby-stadion` [łańcuch] (A); `parytet-trybow (61)` [łańcuch] |
| 9 | Portrety agentów, dziennikarzy, rodziny i prezesów w stroju swojej roli… | `osoby-stadion` [łańcuch] (E) |
| 10 | Opaska na włosy to prawdziwy pas materiału opinający głowę, a włosy wychodzą spod niej. Kolor wybierasz w… | `parytet-trybow (62)` [łańcuch] |
| 11 | Stewardzi, ochrona i fotoreporterzy mają mniejszy napis z przodu kamizelki, a agent w rozmowie występuje… | `osoby-stadion` [łańcuch] (E, F); `parytet-trybow (62)` [łańcuch] |
| 12 | Dres zawodników w szatni przed meczem ma kolory i markę z kontraktu sprzętowego klubu, tak jak odzież na… | `parytet-trybow (62)` [łańcuch] |
| 13 | Kariera zawodnika: na pulpicie kafelki z formą, najbliższym meczem, ligą i tabelą, także w drużynie junio… | `parytet-trybow (62)` [łańcuch] |
| 14 | Kariera zawodnika: nowa zakładka „Skład” z wyjściową jedenastką i ustawieniem na najbliższy i ostatni mec… | `parytet-trybow (62)` [łańcuch] |
| 15 | Kariera zawodnika: dziennik z meczami i ocenami, transferami, powołaniami, kontuzjami i rytuałami przedme… | `parytet-trybow (62)` [łańcuch] |
| 16 | Jedna osobista umowa na buty: skarpety antypoślizgowe, frotki na nadgarstki i opaska na włosy noszą logo … | `parytet-trybow (63)` [łańcuch]; `parytet-trybow (57: A4.1 przegląd strojów, S10)` [łańcuch] |
| 17 | Skarpety antypoślizgowe nosi każdy zawodnik, a w kreatorze wybierasz tylko ich kolor. Frotki zakładasz na… | `parytet-trybow (63)` [łańcuch]; `parytet-trybow (50)` [łańcuch] |
| 18 | Bandaż na rękach: owinięty dookoła i dociśnięty do ręki, zawsze do samych kostek dłoni, z owiniętym kciukiem… | `parytet-trybow (63)` [łańcuch]; `parytet-trybow (50)` [łańcuch] |
| 19 | Kariera zawodnika: klub, w którym grasz, uzupełnia kadrę jak każdy inny klub — po transferze drużyna nie zost… | `parytet-trybow (65)` [łańcuch]; `kariera-zawodnika/test_starzenie` [łańcuch] |

## 2.1.13 (20.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Opaska kapitana to prawdziwa opaska 3D, a nie nadruk: równy pierścień dociśnięty do rękawa, jeden kolor, haftowane „C” i rzep z tyłu… | `parytet-trybow (64)` [łańcuch] |

## 2.1.18 (22.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| ł1 | [łańcuch] Kołnierz 3D na krzywej dekoltu (koszulkaHD.wyprostujDekolt → geometry.userData.dekolt2118.krzywa → kolnierzSzyja3d): dekolt wyprostowany pod szyję gładkim szeregiem cos (krzywa nigdy w skórze — próbkowanie po trójkątach), szew ściągacza z tej samej krzywej, ściana = stożek z górną otoczką, prążek na całej ścianie — 0 schodków z przodu/boku/3/4/tyłu, 2 stroje (jasny kołnierz/ciemna koszulka i odwrotnie). | tryb=duze widoki szyi, zoom 4×. |
| ł2 | [łańcuch] Kołnierz 3D już dodany (postać 4K) → uKol3d = 1 także gdy dodajKolnierzSzyi zwraca null (bez prostokątnych łat malowanego kołnierza 2D pod prążkiem). | tryb=duze/sylw, zoom 4× |
| ł3 | [łańcuch] Rękaw/bark ciała 4K (koszulkaHD.dopasujRekawy + obnizBarki): rękaw ≤ 1 cm od ramienia, bark bez „bańki”; brzeg rękawa i strefa opaski w osi ramienia ze szkieletu (bielizna3d.ramieRekawa, GLSL_RAMIE_K), opaska z morfami koszulki (wyglad3d2110.morfyOpaski), polygonOffset −3/−12. | tryb=duze/sylw, zoom 4× |
| ł4 | [łańcuch] Prążek ściągacza kołnierza 3D tylko w mapie normalnych (TK_PRAZEK_N z Blendera, podziałka ~1,8 mm, normalScale 0,27 = ×0,3), mipmapy + anizotropia 8, wygasa z odległością (1,2–5 m) i przy podziałce < 2 px — bez „karbowania” i zygzaka w zbliżeniu 4×. | tryb=duze (szyja 4 kadry), zoom 4× ciemny/jasny strój |
| ł5 | [łańcuch] Górny wałek kołnierza: górna otoczka obwodowa (≤ 4 mm w górę) — równy łuk także z tyłu po prawej; styk ze skórą = miękkie AO ≤ 1 mm (×0,8, atrybut aKzW), tylne ścianki na sylwetce brzegu rozjaśnione (bez czarnej kreski 1 px). Prostowanie dekoltu (wyprostujDekolt) tylko na ciele 4K — stary model jak przed 2.1.18. | tryb=duze 3/4 tył, zoom linii styku |
| ł6 | [łańcuch] Tkaniny strojów z Blendera (scripts/generatory/tkaniny_blender.py → tkaniny_pakuj.py → tkaniny_ktx2.mjs): dżersej koszulki, splot skośny spodenek (144 nitki/kafel), prążek; średni 512 px wbudowane, wysoki/4K 1024 px KTX2 (UASTC + mipmapy) z zapasem WebP (public3d/tekstury/tkaniny, LICENCJE.txt); słaby bez map. | tryb=tkanina (pierś, spodenki, tors), fps.cjs słaby/ultra |
| 12 | Koszulka wysokopoligonowa blisko kamery (podział Loopa z wagami skóry, wygładzony bark, LOD < 14 m z histerezą 18 m) i kołnierz 3D na ciele 4K: wypełnienie leży na materiale, prążek wstaje przy szyi, nadruk pasów od szwu w górę, bez skóry pod ściągaczem z przodu; maska opaski także przy pasze [łańcuch] | `parytet-trybow (79, 83)`, `kolnierze` [łańcuch] |
| 11 | Fałdy koszulki tylko w strefach ciała (pacha, pas, rękaw) — gładki tors bez „bąbli”; nadruk sponsora matowy (05e4b366) [łańcuch] | `parytet-trybow (79)` [łańcuch] |
| 10 | Koszulka z gładkiego poliestru sublimowanego (splot niewidoczny z dystansu, satyna 0,45–0,55); opaska kapitana jako gładka taśma z płaskim „C”, przylega w 8 pozach ruchu (maska pod opaską bez fałd); pasy nadruku dochodzą do szwu ściągacza. **Barki: niezgodne z Grą B — wstrzymane do wydania** (siatka koszulki 2235 trójkątów; w toku: koszulka wysokopoligonowa) [łańcuch] | `parytet-trybow (79)` ruch opaski, `parytet-trybow (83)` [łańcuch] |
| 9 | Opaska kapitana maksymalnie dociśnięta: promień z rzeczywistej powierzchni rękawa (wierzch 1 mm nad materiałem), wagi kości rękawu w każdym kierunku — idzie za ramieniem w biegu i cieszynce; ściągacz kołnierza 1,4 cm [łańcuch] | `parytet-trybow (79)` [łańcuch] |
| 8 | Lajkry nigdy spod spodenek (każda długość z DNA, sędzia też; do kostki tylko spodnie bramkarza); jedna definicja długości stroju `DLUGOSCI_STROJU` (IFAB P4 — tylko kolory, długości = model gry) [łańcuch] | `parytet-trybow (83)` [łańcuch] |
| 7 | Kołnierz bez szczerby przy obojczykach: ściągacz po powierzchni skóry (trójkąty), przykrywa brzeg dekoltu 360°, gładki górny brzeg (144 kierunki) [łańcuch] | `parytet-trybow (83)` [łańcuch] |
| 5 | Kołnierz zawsze zapięty pod szyję: każdy krój (okrągły, V, polo, stójka, mandaryn, koperta…) bez serka, rozcięcia, listwy i guzików; kołnierz 3D ze ściągaczem od brzegu dekoltu do szyi (prążek, grubość, bez szpary), każdy profil i każda postać (zawodnicy, bramkarze, sędziowie); oba tryby… [łańcuch] | `parytet-trybow (83)`, `kolnierze` |
| 6 | Opaska kapitana jako pierścień z przekroju ramienia (dwie elipsy z wierzchołków rękawa), bez „płata” przy pasze: wstawki boczne koszulki kończą się pod pachą, lamówka rękawa tylko na rękawie (wagi kości); oba tryby… [łańcuch] | `parytet-trybow (83)` |
| 1 | Fundament 4K: jakość obrazu 3D Auto / Słaby / Średni / Wysoki / ULTRA 4K (wykrywanie urządzenia, pomiar klatek na rozgrzewce z obniżaniem i powrotem), tekstury do 4096 px (murawa, stroje, herby 3D, banery, zdjęcie drużyny), budżet pamięci tekstur (iOS), KTX2/Basis z zapasem; oba tryby… | `parytet-trybow (76)` [łańcuch] |
| 2 | 4K krok 2: cienie (ULTRA ×2 do 4096) i MSAA z profilu, LOD tłumu (ULTRA 32 000, kibice 3D do 60 m), atlas strojów meczu i piłka w 4K, ciągłe dalekie linie murawy; oba tryby… | `parytet-trybow (76)` [łańcuch] |
| 3 | Opaski kapitana klubowe: każda drużyna (kluby Ekstraklasa→klasa C, rezerwy, juniorzy, kluby UEFA, reprezentacje) w barwach ze znakiem wodnym ton w ton; opaska rozgrywek tam, gdzie wymaga regulamin (UEFA tylko „C”); tekstura 4K; duże „C” na zewnątrz ramienia; barwy klubu z cienką krawędzią zamiast żółci (≥95%); żałobna/własna jako bryła 3D (mecz — cała drużyna); oba tryby… [łańcuch] | `parytet-trybow (79)` |
| 4 | Źródło 4K wszystkich elementów: profil „4K” (nie ULTRA), strój meczu/360°/opaska/piłka/murawa/banery/herb/zdjęcie ze źródła 4096, niższe profile tylko zmniejszają; inwentarz 4K (N/M rośnie z łatkami); opaska dopasowana pod pachą; oba tryby… [łańcuch] | `parytet-trybow (83)`, `jakosc4k` |
## 2.1.19 (sesja 3 — hala i plaża, numeracja sesji)
## 2.1.19.1 (sesja 3 — hala i plaża, numeracja sesji)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Hala i plaża: kontrola formatu — play-off (serie do 2/3 zwycięstw, gospodarze 1-2 / 1-2-2), Superpuchar, baraże, MP plażowe i dwumecze Pucharu Polski sprawdzane z regulaminami na 5 sezonach (H8) | `parytet-trybow (100)` [łańcuch] |
| 2 | Hala: puchary ZPN — 16 zdobywców i finalistów etapu wojewódzkiego Pucharu Polski w futsalu w zakładce; finał ZPN drużyny osoby w gablocie i raporcie dnia (H9) | `parytet-trybow (100)` [łańcuch] |
| 3 | Hala: zimowy turniej halowy w tle — klub osoby i kluby z jego ligi, 2 grupy po 4, półfinały A1–B2/B1–A2, finał; raport dnia, gablota, nowa zakładka „Świat” (H10, model gry) | `parytet-trybow (100)` [łańcuch] |
| 4 | Plaża: Młodzieżowe Mistrzostwa Polski U-21 w tle — 8 drużyn, grupy, półfinały i finał bez remisów; junior plażowy gra w zespole U-21 swojej drużyny; raport dnia, gablota (H13, formuła — model) | `parytet-trybow (100)` [łańcuch] |
| 5 | Hala: akademia — sekcja futsalu juniorów klubu z sekcją futsalu (kategorie MMP wg wieku, kadra 14, wymóg licencyjny S.01); junior gra MMP w drużynie „<klub> Futsal U-19” (H15) | `parytet-trybow (100)` [łańcuch] |
| 6 | Hala i plaża: rozgrywki kobiet w tle — Ekstraliga futsalu kobiet (2 grupy po 6, ćwierćfinały II4–I1…, Final Four), I liga, Puchar Polski kobiet (od rundy wstępnej do finału w dwumeczu); plaża: Ekstraklasa, Puchar i MP kobiet (grupy 1-4-5 / 2-3-6 + Puchar) — tabele w zakładce „Świat” (H14) | `parytet-trybow (100)` [łańcuch] |
| 7 | Hala: Liga Mistrzów UEFA w futsalu w tle — runda wstępna, Path A/B (4×4), 1/8 i 1/4 w dwumeczach, Final Four; mistrz Polski (2026/27: Piast Gliwice w prawdziwej grupie 5 Path B); zawodnik mistrza gra w Europie (H16) | `parytet-trybow (100)` [łańcuch] |
| 8 | Plaża: Euro Winners Cup w tle od 2027 — 35 klubów, 9 grup, 1/8 … finał bez remisów; mistrz Polski w piłce plażowej z zawodnikiem osoby (H17) | `parytet-trybow (100)` [łańcuch] |
| 9 | Hala: Mistrzostwa Europy w futsalu 2030 z eliminacjami w tle (runda wstępna, główna 10×4 mecz i rewanż, baraże, finały 16 drużyn); powołany zawodnik gra w meczach Polski — historia kadry; EURO 2026 jako zapis historyczny (H18) | `parytet-trybow (100)` [łańcuch] |
| 10 | Hala: Mistrzostwa Europy U-19 w futsalu w tle — eliminacje (wstępna 12, główna 7×4) i finał 8 drużyn w Astanie 2027; powołany junior gra w meczach kadry U-19 (H19) | `parytet-trybow (100)` [łańcuch] |
| 11 | Hala: Mistrzostwa Europy kobiet w futsalu 2027 w tle — runda elitarna 4×4, baraż, finał 8 drużyn w Chorwacji; tabele w zakładce „Świat” (H20) | `parytet-trybow (100)` [łańcuch] |
| 12 | Hala i plaża: Mistrzostwa Świata FIFA w tle — futsal 2028 (eliminacje UEFA: wstępna, główna 12×3, elitarna 5×4 + baraże → 7 miejsc; finał 24 drużyn) i plaża 2027 w Salwadorze (kwalifikacje 24 → 4 miejsca; finał 16 drużyn, 32 mecze); powołany zawodnik gra w meczach Polski (H21) | `parytet-trybow (100)` [łańcuch] |
| 13 | Plaża: Euro Beach Soccer League w tle od 2027 — Dywizja A (faza zasadnicza, Superfinał 8 drużyn, runda spadkowa), Dywizja B (finał, awans 2); awanse i spadki między sezonami; powołany zawodnik gra w meczach Polski (H22) | `parytet-trybow (100)` [łańcuch] |
| 14 | Hala i plaża: turniej towarzyski reprezentacji futsalu w listopadzie (model; 4 drużyny, każdy z każdym); Igrzyska Europejskie 2027 bez piłki plażowej — brak turnieju, Tarnów 2023 w historii kadr (H23) | `parytet-trybow (100)` [łańcuch] |
| 15 | Hala i plaża: ranking reprezentacji (Elo jak ranking FIFA; wygrana/porażka po karnych 0,75/0,5) zmienia się po meczach kadr; rozstawienie do koszyków i siła w losowaniach z rankingu; czołówka i Polska w zakładce Kadry (H24) | `parytet-trybow (100)` [łańcuch] |
| 16 | Hala i plaża: sędziowie — klasy PZPN (Ekstraklasa, TopAmator A/B/C, plaża), limit wieku 48, lista FIFA po 15 meczach Ekstraklasy; obsada każdego meczu (2 sędziów, w Ekstraklasie trzeci i mierzący czas), awanse i spadki po sezonie (H27) | `parytet-trybow (100)` [łańcuch] |
| 17 | Hala: licencja klubowa drużyny osoby (Futsal Ekstraklasa, I liga) — 6 kryteriów V/85 (S.01, S.02, I.03, I.04, P.04, F.01), decyzja do 25.06 / 30.06, sankcje 100–5000 zł albo 1–5 pkt (H29) | `parytet-trybow (100)` [łańcuch] |
| 18 | Hala: obiekt drużyny osoby — wymiary boiska z Przepisu 1 (25–42 × 16–25 m; Ekstraklasa ≥ 38 × 18 wg licencji), pojemność, sektor gości ≥ 5% (min. 15), wynajem za mecz (model) (H30) | `parytet-trybow (100)` [łańcuch] |
| 19 | Plaża: sezonowa arena drużyny — boisko 35–37 × 26–28 m, piasek ≥ 40 cm (Przepis 1), trybuny tymczasowe, koszt rozstawienia (model), rozstawiona czerwiec–sierpień (H31) | `parytet-trybow (100)` [łańcuch] |
| 20 | Hala i plaża: budżet sezonu drużyny osoby — sponsorzy i dotacja (model), nagrody i opłaty z regulaminów (Superpuchar 10/5 tys. zł, wpisowe plaży, sędziów Ekstraklasy płaci PZPN), koszty hali, podróży, premii; saldo (H32) | `parytet-trybow (100)` [łańcuch] |
| 21 | Hala i plaża: okna rejestracyjne — letnie (1.07 – piątek przed rundą jesienną) i zimowe (koniec jesieni – piątek przed wiosną); dołączenie poza oknem = uprawnienie w Extranecie od okna, plaża — 7 dni przed zjazdem; zakładka pokazuje okna (H33) | `parytet-trybow (100)` [łańcuch] |
| 22 | Hala: frekwencja meczów domowych (≤ pojemność hali, czołówka, derby, końcówka sezonu), bilety w budżecie, transmisje (Ekstraklasa — internet / TV) — model (H35) | `parytet-trybow (100)` [łańcuch] |
| 23 | Zawodnik: stałe przejście do futsalu (albo na plażę) jako dyscyplina główna — tylko wolny zawodnik, gra bez zgody klubu, kontrakt zawodowy; umowa w piłce 11-osobowej przywraca układ; „Kariera dwutorowa” w Historii (H37) | `parytet-trybow (100)` [łańcuch] |
| 24 | Trener: licencje UEFA Futsal C (60 h) → B (120 h) → A (180 h, po roku pracy w futsalu po licencji B) — zapis na kurs, postęp, zaliczenie; w obu karierach (H38) | `parytet-trybow (100)` [łańcuch] |
| 25 | Kadry: powołania we wszystkich kategoriach (A i U-19 futsalu, A plaży) do zgrupowań i turniejów; statystyki reprezentacyjne — powołania, mecze, gole, debiut, turnieje (H39) | `parytet-trybow (100)` [łańcuch] |
| 26 | Hala i plaża: trening w drużynie — futsal wt/czw, plaża pn/śr/pt latem; programy (mała przestrzeń, technika, lotny bramkarz, zwinność / gra w powietrzu, siła w piasku, skoczność, wytrzymałość); wspólny limit przyrostu z meczami (H41) | `parytet-trybow (100)` [łańcuch] |
| 27 | Hala i plaża: przeniesienie na boisko 11-osobowe — przyrost cech z hali i plaży × waga cechy w OVR pozycji zawodnika (wagi silnika); sekcja w Historii (H42) | `parytet-trybow (100)` [łańcuch] |
| 28 | Hala i plaża: urazy typowe dla parkietu i piasku (gra boso — oparzenia i otarcia stóp), upał na plaży (+40% zmęczenia), jeden mecz drugiej dyscypliny dziennie — kolizja futsal / plaża (H43) | `parytet-trybow (100)` [łańcuch] |
| 29 | Hala i plaża: prasa i wywiady — artykuł po medalu, nagrodzie, dublecie w kadrze; wywiad z wyborem odpowiedzi (morale, rozpoznawalność); redakcje fikcyjne (H45) | `parytet-trybow (100)` [łańcuch] |
| 30 | Hala i plaża: relacja tekstowa na żywo z ostatniego meczu — futsal 2×20 (time-outy, faule akumulowane, 10 m), plaża 3×12 (przewrotki, tercje), czerwona = 2 min, sędziowie z obsady; wynik z silnika (H46) | `parytet-trybow (100)` [łańcuch] |
| 31 | Hala i plaża: grafiki TV (własne, bez logo) — tablica wyniku z okresem, czasem, faulami akumulowanymi i time-outami (futsal) albo tercją (plaża), zmieniana z relacją; plansza tabeli ze skrótami drużyn (H47) | `parytet-trybow (100)` [łańcuch] |
| 32 | Hala i plaża: obiekt drużyny w 3D na wspólnym rendererze — parkiet z liniami futsalu (koło 3 m, pola karne 6 m, punkty 6 i 10 m, bramki 3×2) i arena plażowa (taśmy, pole karne 9 m, bramki 5,5×2,2, chorągiewki) (H48) | `parytet-trybow (100)` [łańcuch] |
| 33 | Hala i plaża: stroje drugiej dyscypliny — plaża boso albo opaski na stopy (obuwie i pełne skarpety niedozwolone — Przepis 4.4), futsal — obowiązkowe obuwie halowe (Przepis 4); kolory (H49) | `parytet-trybow (100)` [łańcuch] |
| 34 | Hala i plaża: jeden organizm — rok gry dzień po dniu w świecie menedżera i zawodnika: identyczny stan przy dwóch przebiegach, te same rozgrywki w tle; 24 nowe moduły bez rozróżniania trybów (H50) | `parytet-trybow (100)` [łańcuch] |
| 35 | Hala: protokół meczu futsalu — do 14 zawodników (5 + 9), mecz nie rusza przy mniej niż 3, zmiany lotne bez limitu; sekcja „Przepisy meczu” w Zasadach (P122) | `parytet-trybow (100)` [łańcuch] |
| 36 | Hala: walkower 0:5 (powody z regulaminu, korzystniejszy wynik z boiska zostaje, obustronny) i wycofanie (Ekstraklasa −2 klasy, I/II liga −1, anulowanie <50%, wykluczenie po 3 meczach, kary) (P123) — od 2.1.25 w silniku ligi: drużyna bez protokołu (mniej niż 3) — walkower bez gry, kara I/II ligi | `parytet-trybow (100)` [łańcuch] |
| 37 | Hala i plaża: limity w protokole — futsal najwyżej 2 spoza UE (kobiety 1), 2 młodzieżowców w Ekstraklasie i I lidze (brak = mniej miejsc); plaża 1 spoza UE, 3 Polaków na boisku, 3 młodzieżowców w Ekstraklasie (P124) — od 2.1.25 protokół meczu (skladyFP.protokolMeczuFP) z limitami: nadmiarowi spoza UE i brak młodzieżowców poza protokołem, 3 Polaków w rotacji | `parytet-trybow (100)` [łańcuch] |
| 38 | Hala: uprawnienie w Extranecie — w ostatnim dniu okna do 16:00, badania ważne 12 miesięcy, sprawozdanie sędziego w 12 godzin (P125) | `parytet-trybow (100)` [łańcuch] |
| 39 | Hala: junior w seniorskim futsalu — od 16 lat, 15-latek tylko ze zgodą rodziców i opinią lekarza sportowego (P126) | `parytet-trybow (100)` [łańcuch] |
| 40 | Hala i plaża: protesty — futsal 48 h i kaucja 500 zł (zwrot po uwzględnieniu, odwołanie w 3 dni), plaża 2 h do Komisji Technicznej, decyzji sędziego nie można oprotestować (P127) — od 2.1.25 protest rywala przy protokole z naruszeniem (los „protestFP”), uwzględniony — walkower, relacja z meczu na boisku | `parytet-trybow (100)` [łańcuch] |
| 41 | Hala i plaża: Fair Play — klasyfikacja kartek osoby w sezonie (model: żółta 1, czerwona 3 pkt), bez wpływu na tabelę (regulaminy nie przewidują) (P128) | `parytet-trybow (100)` [łańcuch] |
| 42 | Hala i plaża: profil — statystyki futsalu i plaży osobno od piłki 11-osobowej: minuty, gole i asysty na 40 min (plaża — na 36), najlepszy sezon (P130) | `parytet-trybow (100)` [łańcuch] |
| 43 | Hala i plaża: zgodność z WSPOLNE_ZASADY — liczby przepisowe futsalu i plaży tylko z jednego modułu (PRZEPIS_1), widok 3D bez kształtów zastępczych, stroje 3D tylko przez agenta 4K (przegląd) | `parytet-trybow (100)` [łańcuch] |
| 44 | Hala i plaża: bezpieczeństwo — mecz w hali od 300 udostępnionych miejsc (arena plażowa od 1000) to masowa impreza sportowa wg ustawy; zawody młodzieży poza ustawą (P131) | `parytet-trybow (100)` [łańcuch] |
| 45 | Hala i plaża: zdrowie — uraz z hali i plaży to wspólny uraz zawodnika (wyklucza też z 11-osobowej) + dziennik urazów; plaża bez NNW i dokumentu — brak dopuszczenia (P132) | `parytet-trybow (100)` [łańcuch] |
| 46 | Hala i plaża: mecz pucharowy bez zwycięzcy — dogrywka 2 × 5 min (plaża 3 min), potem karne; kontrola wszystkich meczów jednorazowych Pucharu Polski (P133) | `parytet-trybow (100)` [łańcuch] |
| 47 | Hala i plaża: kary sekcji z regulaminów — niestawienie 5000 / 2000 zł (futsal) i 1000 zł (plaża), wycofania 2000 / 5000 zł, trzecia czerwona na plaży — walkower; kara licencyjna w budżecie drużyny (P134) | `parytet-trybow (100)` [łańcuch] |
| 48 | Hala i plaża: kolejność karnych — strzelają wszyscy uprawnieni (bez wykluczonych i kontuzjowanych), każdy przed drugim rzutem kogokolwiek, liczba wyrównana do rywala (P135) — od 2.1.25 kolejność z protokołu w relacji serii karnych plaży (bez wykluczonego) | `parytet-trybow (100)` [łańcuch] |
| 49 | Plaża: czerwona kartka — uzupełnienie składu po 2 min albo po golu rywala (wpływ na wynik od 2.1.16), trzecia jednoczesna czerwona — przerwanie i walkower 0:5 (P137) | `parytet-trybow (100)` [łańcuch] |
| 50 | Plaża: zjazd piątek–niedziela — kolejne mecze dzień po dniu męczą bardziej i obniżają ocenę (model), przerwa między zjazdami ok. 4 tygodni (P138) | `parytet-trybow (100)` [łańcuch] |
| 51 | Plaża: pogoda — temperatura i wiatr w relacji, upał ≥ 30 °C → przerwa na napój w każdej tercji, burza → przerwa i wznowienie decyzją sędziów (Przepisy 5 i 7.5) (P139) | `parytet-trybow (100)` [łańcuch] |
| 52 | Plaża: protokół meczu 3–12 zawodników (5 + 7 rezerwowych) i 4 osoby towarzyszące, 45 min przed meczem; zmiany bez limitu; kadra do 24, w sezonie do 3 spoza klubu (P140) | `parytet-trybow (100)` [łańcuch] |
| 53 | Plaża: zgłoszenia drużyn do 22.03 (Ekstraklasa) / 18.05, listy zawodników 7 dni przed rozgrywkami, później — od kolejnego zjazdu (P141) | `parytet-trybow (100)` [łańcuch] |
| 54 | Plaża: gole z przewrotki i nożyc jako osobny typ gola w statystykach osoby (model udziału; Przepis 12 chroni takie strzały) (P142) | `parytet-trybow (100)` [łańcuch] |
| 55 | Plaża: walkower 0:5 — niestawienie (+1000 zł), nieuprawniony, druga drużyna w sezonie, brak 3 Polaków, trzecia czerwona; zwycięzca 3 pkt (P143) — od 2.1.25 w silniku ligi plażowej (niestawienie, brak 3 Polaków po proteście) | `parytet-trybow (100)` [łańcuch] |
| 56 | Hala i plaża: okres przygotowawczy klubu 11-osobowego — gracz wybiera drużynę albo obóz, menedżer może nie puścić zawodnika, klub AI zatrzymuje zawodnika z kontraktem (model); opuszczony mecz w raporcie dnia (P144) | `parytet-trybow (100)` [łańcuch] |
| 57 | Plaża: sędziowie w komentarzu relacji — decyzje obu sędziów, trzeci sędzia i mierzący czas z obsady (P145) | `parytet-trybow (100)` [łańcuch] |
| 58 | Hala i plaża: antydoping — wspólny moduł zasad z piłką 11-osobową (POLADA, 4 / 2 lata, kara na wszystkie dyscypliny), kontrole po meczach hali i plaży z ujemnym wynikiem (model) (P147) | `parytet-trybow (100)` [łańcuch] |
| 59 | Hala i plaża: tygodniowy raport — mecze, urazy, kadra, drużyny i miejsca w tabelach; wpis w poniedziałek i sekcja w zakładce (P148) | `parytet-trybow (100)` [łańcuch] |
| 60 | Hala i plaża: wycena — szacunek premii za trofea, nagrody, mecze kadry i rozpoznawalność (model, maks. 10%) w Historii; moduł transferów bez zmian (P149) | `parytet-trybow (100)` [łańcuch] |
| 61 | Hala i plaża: asystent przepisów „dlaczego nie gra?” — drużyna, zgoda klubu, wiek, okno w Extranecie, uraz, kondycja, pauza, okres przygotowawczy, NNW, kolizja (P150) | `parytet-trybow (100)` [łańcuch] |
| 62 | Hala i plaża 3D: siatki bramek ze wspólnego modułu (futsal 3×2 m, głębokość 0,8/1 m; plaża 5,5×2,2 m), poprawione pola karne futsalu; zrzuty kontrolne (poprawka H48) | `parytet-trybow (100)` [łańcuch] |
| 63 | Hala i plaża: premia z futsalu / plaży (maks. +10%) wliczana do wyceny transferowej — wydzielony hak w rynekTransferowy/wycena.ts; bez osiągnięć w hali wycena bez zmian [łańcuch: osiągnięcia FP → premiaWycenyFP → wycenaTransferowa] | `parytet-trybow (100)` [łańcuch] |
| 64 | Hala: parkiet sportowy 4K (deski 129 mm × 3,7 m z dwóch rzędów klepek, lakier półmatowy), pełne oznaczenia Przepisu 1 (łuki rożne, kreski 8×40 cm, znaczniki 10 m, strefy zmian, pole karne od zewnętrznej krawędzi słupków); bramki 80×80 w pasy z przeciwwagami [łańcuch: PRZEPIS_1 → obiekt3dBudowa → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 65 | Plaża: piasek 4K z górkami i dołkami w geometrii, taśmy na nierównościach, bez linii środkowej i linii pola karnego — 10 chorągiewek (czerwone/żółte), żółte bramki owalne w tulejach z siatką 120 mm [łańcuch: PRZEPIS_1 → obiekt3dBudowa → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 66 | Hala 3D: budynek (trybuny teleskopowe 0,85/0,35 m z krzesełkami, ściany z odbojnicami, kratownice, oprawy LED, tablica, ławki, stolik), parkiet z odbiciem świateł, linie IHF/FIBA/FIVB; wariant z nazwy i pojemności [łańcuch: obiekt → wariantHali → zbudujHale → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 67 | Plaża 3D: arena tymczasowa (trybuna na rusztowaniu, bandy ≥ 1 m, siatki za bramkami, ławki, tablica, niebo, morze), piasek zryty grą w geometrii [łańcuch: obiekt → terenPiasku → zbudujArene → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 68 | Hale i areny 3D: generator setek unikalnych obiektów — każdy element własny (podłoga drewno/PU, bramka, trybuny, budynek: dach, okna, wentylacja, oprawy, tablica, wejścia; piasek, trybuny, tło, maszty, namioty), w granicach przepisów [łańcuch: ObiektFP.ziarno → projektHali/projektAreny → hala3d/arena3d → strażnik: unikalność per element + przepisy] | `parytet-trybow (100)` [łańcuch] |
| 69 | Areny 3D: morze z falami, pianą i odbiciem nieba, molo, sosny i drzewa liściaste z listowiem, maszty z naświetlaczami, namioty z ramą, bandy z fikcyjnymi markami, mgiełka; hale: flagi na ścianach, słupy i rygle, blacha trapezowa, dach i oprawy w ujęciu TV [łańcuch: projektAreny → arenaOtoczenie → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 70 | Hale i areny 3D: trybuny pełne kibiców (wspólny tłum 3D gry), bandy LED z fikcyjnymi markami, jasne chłodne światło — porównanie z wzorcem Gra B [łańcuch: miejsca krzesełek → tlumFP (kibic3d, dna, budowaGra, ubiorKibicow) → zrzut] | `parytet-trybow (100)` [łańcuch] |
| 71 | Hale i areny 3D: cienie słońca, grunt piasek–trawa z kępami, maszty poza kadrem TV, banery z fałdami, wstęga LED, znaki WYJŚCIE, mapa światła podłogi — porównane z wzorcem Gra B [łańcuch: projekt → hala3d/arena3d → zrzut + pary klatek] | `parytet-trybow (100)` [łańcuch] |
| 72 | Hala i plaża 3D we wspólnym potoku meczu: adapter stadionFP (kształt Stadion3D, tablica, tłum), łańcuch obrazu jak Mecz3D (bloom TV, OutputPass) [łańcuch: obiekt → stadionFP → Mecz3D (podpięcie sesji 4)] | `parytet-trybow (100)` [łańcuch] |
| 73 | Hala 3D: zapełnienie trybun z frekwencji ligi (H35), obchód 360° bez prześwitów [łańcuch: frekwencjaDruzyny → widok.obiekt.zapelnienie → tlumFP] | `parytet-trybow (100)` [łańcuch] |
| 74 | Hala i plaża 3D na wspólnych modułach stadionu (trybuny, bandy LED z rotacją, maszty, ławki) i kamera TV z Mecz3D; bandy ≥ 1 m od siatek (Przepis 1) [łańcuch: generator → hala3d / arena3d → moduły sesji 7 → podgląd / stadionFP] | `parytet-trybow (100)` [łańcuch] |
| 75 | Drzewa wokół areny plażowej: wspólne impostory otoczenia stadionu (atlas, pora roku) zamiast własnych kart liści [łańcuch: generator → arenaOtoczenie.drzewa → otoczenie/roslinnosc (sesja 7)] | `parytet-trybow (100)` [łańcuch] |
| 76 | Grunt wokół areny plażowej: faktura gruntu otoczenia stadionu zamiast własnych kępek trawy 3D [łańcuch: arena3d → otoczenie/materialy.teksturaGruntu (sesja 7)] | `parytet-trybow (100)` [łańcuch] |
| 77 | Arena plażowa: maszty poza kadrem kamer TV (przegląd kadrów w teście), naświetlacze na ramie trybuny, niebo z planu pogody i światła Mecz3D [łańcuch: arena3d.planAreny → pogodaSwiatlo/niebo → podgląd / Mecz3D] | `parytet-trybow (100)` [łańcuch] |
| 78 | Oprawa TV meczów hali i plaży na typach wspólnej oprawy (realizacja wg realiów Futsal Ekstraklasy, okresy, faule akumulowane, time-out) i gesty sędziego futsalu [łańcuch: engine/futsalPlaza/oprawaTV → profilOprawyTV (sesja 7) / stadionFP.gestSedziego → Mecz3D (sesja 4)] | `parytet-trybow (100)` [łańcuch] |
| 79 | Arena plażowa: morze do horyzontu wspólnego nieba (barwy z planu pogody i światła), trybuna po stronie kamery TV bez dachu [łańcuch: arena3d → arenaOtoczenie.morze ← pogodaSwiatlo.koloryNieba] | `parytet-trybow (100)` [łańcuch] |
| 80 | Relacja meczu hali i plaży: belka TV wspólnej oprawy (okres, faule akumulowane, time-out wg profilu dyscypliny) [łańcuch: widokFP.tv.tablica + profilOprawyFP → BelkaHalowaTV (sesja 7) → PanelHaliPlazy (obie kariery)] | `parytet-trybow (100)` [łańcuch] |
| 81 | Profil dyscypliny 3D dla wspólnej sceny meczu: boisko, bramki, strefy zmian, ławki i stolik, skład, sędziowie, czas, piłka, podłoże, kamery — futsal i plaża [łańcuch: profilDyscypliny3d + stadionFP → MeczGrany3D (sesja 4)] | `parytet-trybow (100)` [łańcuch] |
| 82 | H6: Ekstraklasa plażowa 2026 z 6 prawdziwymi klubami (źródło: Kujawsko-Pomorski ZPN), reszta modelowa; los ligi bez zmian [łańcuch: kluby2026.KLUBY_PE_2026 → ligaFP pEkstra|2026 → tabela, puchar, MP (obie kariery)] | `parytet-trybow (100)` [łańcuch] |
| 83 | H22: EBSL od 2027 w formacie 2026 (beachsoccer.com: 16 drużyn w Dywizji A, dwa turnieje, Superfinał 8, runda spadkowa 4, półfinały Dywizji B o awans); H21: MŚ plażowe 2027 w drugiej połowie roku [łańcuch: reprezentacje.ts → swiatDnia → zakładka Świat / Kadry, powołanie (obie kariery)] | `parytet-trybow (100)` [łańcuch] |
| 84 | Przegląd źródeł: eliminacje MŚ futsalu 2028 z prawdziwą rundą główną i terminarzem UEFA, U-19 EURO 2027 i EURO kobiet 2027 z prawdziwymi grupami [łańcuch: reprezentacje.ts → swiatDnia → zakładka Świat / Kadry, powołania (obie kariery)] | `parytet-trybow (100)` [łańcuch] |
| 85 | P43: mecz na żywo losuje z ziarna zapisanego w meczu (losuj.zLosem); to samo ziarno — ten sam mecz, zapis w trakcie odtwarza przebieg 1:1 [łańcuch: losuj.rnd/zLosem → meczNaZywo (start, minuta, decyzje gracza) → zapis gry / powtórka / Mecz3D] | `parytet-trybow (100)` [łańcuch] |
| 86 | Kalibracja silnika: strzały celne, rozkład posiadania, żółte i czerwone kartki Ekstraklasy w normie wzorców (mecz na żywo i symulowany) [łańcuch: kalibracja.ts / meczNaZywo → staty meczu → laboratorium sesji 4, parytet 100] | `parytet-trybow (100)` [łańcuch] |
| 87 | Zgranie z ustawieniem ze znajomości formacji własnego klubu (engine/mecz.chemiaSkladu — jeden wzór: mecz symulowany, na żywo, model taktyki); mecz na żywo zalicza własną formację pod kluczem kluczZnajomosci jak mecz symulowany | `parytet-trybow (100)` [łańcuch] |
| 88 | Przepis 8.1: losowanie stron przez kapitanów także w meczu symulowanym — ten sam wynik losowania i wpis w raporcie meczu co na żywo (kapitanowie.wpisLosowania) | `parytet-trybow (100)` [łańcuch] |
| 89 | ocenyLog: każda zmiana oceny zawodnika w meczu na żywo zapisana z minutą, wielkością (po obcięciu 1–10) i powodem (MeczLive.ocenyLog, pole opcjonalne) | `parytet-trybow (100)` [łańcuch] |
| 90 | Statystyki zawodnika w meczu: strzały, celne, xG, podania (celne), kluczowe podania, przechwyty, pojedynki wygrane, wybicia — z toru piłki meczu na żywo (engine/statystykiMeczu), w MeczZawodnika.staty kariery zawodnika i w statystykach sezonu (LZ, minuty modelu na żywo minP) | `parytet-trybow (100)` [łańcuch] |
| 91 | Mecz drużyny gracza nieoglądany na żywo liczony modelem meczu na żywo w tle (asystent robi zmiany, plany na wynik gracza zostają) — statystyki zawodników, strzały i oceny także bez oglądania; rozkład wyników jak w meczu symulowanym | `parytet-trybow (100)` [łańcuch] |
| 92 | Jeden zestaw czynników siły i modelu w obu silnikach (mecz.skladnikiSily, mecz.czynnikiModelu): trening i przygotowanie, analityk i raport skauta, sztab, passa, murawa, stałe fragmenty, krycie, cechy, role i instrukcje, lider, wielkie mecze, motywacja z konferencji — wcześniej mecz na żywo ich nie liczył | `parytet-trybow (100)` [łańcuch] |
| 93 | P19 + P20 (port z agent-ifab-2117 b8ae4599b): protokół VAR IFAB (4 kategorie, oczywisty i ewidentny błąd, sprawdzenie / OFR / z wozu, czas doliczany) i VAR wg rozgrywek (przepisyIfab/var.ts) w obu silnikach; losowanie meczu z moim ziarnem P43 (zLosem) | `parytet-trybow (74)` [łańcuch] |
| 94 | P108 (port z agent-ifab-2117 cfdf4f776): przepisy gry, wpisy VAR i powody kartek w raporcie dnia i relacji — jeden generator (przepisyIfab/raport.ts) dla 4 karier | `parytet-trybow (74)` [łańcuch] |
| 95 | Przepis 7.3 (port z agent-ifab-2117 b445ca120): doliczony czas z tych samych zdarzeń i jednej tabeli w obu silnikach (przepisyIfab/doliczony: gol, zmiana, uraz, kartki, gra na czas, opieka, krew, powtórka karnego, VAR), wspólny plan zmian trenera AI (silnikSymulacja/planZmian), przepisy meczu tła wg ligi meczu | `parytet-trybow (74)` [łańcuch] |
| 96 | P5–P18, P21–P22 (port z agent-ifab-2117 b8efb4e9f, 68e3b8554): seria karnych z wyrównaniem wykonawców (10.3), korzyść z powrotem (5.3), kartki sztabu, ręka (12), spalony: bramkarz / celowe zagranie / stały fragment (11), ogłoszenie doliczonego (7.3), przerwa na schłodzenie, urazy głowy, kontrola boiska (1), osoba z zewnątrz i wejście bez zgody (3.9), numer przepisu przy wpisach; profil i skład obsady sędziowskiej — oba silniki, na moim ziarnie meczu | `parytet-trybow (74)` [łańcuch] |
| 97 | P17 / Przepis 12.3 i P15 (port z agent-ifab-2117 4b7ae724e): w meczu symulowanym druga żółta za napomnienie proceduralne = czerwona, wykluczony nie dostaje kartki; podejrzenie wstrząśnienia = prawdziwy uraz 7–15 dni (jak na żywo), doliczony bez podwójnego liczenia | `parytet-trybow (74)` [łańcuch] |
| 98 | Podania w statystykach zawodników: tor akcji + rozegranie z posiadania (statystykiMeczu.ROZEGRANIE, MODEL) — Ekstraklasa ok. 820 podań na mecz przy celności ok. 81% (wzorzec sesji 4: 814 ± 160, 80,3 ± 5%) | `parytet-trybow (100)` [łańcuch] |
| 99 | Mecz symulowany: znajomość formacji klubu gracza zaliczana PO policzeniu siły (jak na żywo) — bieżący mecz nie obniża już własnego zgrania (−2,8% siły); kalibracja.asystentNaZywo {1; 1} (bez korekty) | `parytet-trybow (100)` [łańcuch] |
| 100 | Herby Futsal Ekstraklasy: 16 prawdziwych herbów klubów (futsalekstraklasa.pl) przy pełnych nazwach ze sponsorem — tabela ligi i plansza TV; luki: plaża (brak oficjalnego źródła) | `parytet-trybow (100)` [łańcuch] |
| 101 | P129: czerwona kartka w futsalu wg FIFA Futsal Law 3 — uzupełnienie po golu w osłabieniu (5 na 4, 4 na 4, 5 na 3, 4 na 3, gol drużyny w mniejszej liczbie), wspólne osłabienie obu drużyn bez przewagi | `parytet-trybow (68)` [łańcuch] |
| 102 | Zdarzenia meczu z połową i minutą doliczoną (Zdarzenie.pol/dol, engine/czasZdarzen): „45+1” liczy się do I połowy i wyniku do przerwy, „46” — II połowa; oba silniki; stare zapisy — połowa z minuty | `parytet-trybow (100)` [łańcuch] |
| 103 | Gole 1. Ligi wg danych ligi (2,71 gola/mecz, 1liga.org): baza modelu 1,18 → 1,14, korekta na żywo 0,84 → 0,785 — symulowany 2,71 / na żywo 2,68 (lab); 2. Liga w normie bez zmian | `parytet-trybow (100)` [łańcuch] |
| 104 | Delegat meczowy w protokole obu silników (Wynik.sedzia.delegat) i w relacji na żywo: Ekstraklasa i 1.–3. Liga — Delegat Meczowy PZPN na każdym meczu, IV liga i niżej — delegat związku tylko na meczu podwyższonego ryzyka | `parytet-trybow (100)` [łańcuch] |
| 105 | minutaFP: minuta meczu hali i plaży dla sceny 3D (sesja 4) — gole w minutach relacji, faule akumulowane z wyniku ligi, czerwona kartka, sekwencja zagrań jak w meczu na żywo | `parytet-trybow (68)` [łańcuch] |
| 106 | Frekwencja meczu z ziarna meczu (derby.frekwencja: sezon, kolejka, gospodarz, gość) — ten sam mecz ma tę samą frekwencję w karierze menedżera i zawodnika; kary za trybuny z ziarna zdarzenia — sesja 2 (7e6025c57) | `parytet-trybow (100)` [łańcuch] |
| 107 | Parytet 74 J (port z agent-ifab-2117 adb85c065): doliczony czas i plan zmian z jednej tabeli, P114 — ten sam kierunek efektu taktyki w meczu symulowanym i na żywo; czerwone w meczu symulowanym wyrównane do meczu na żywo (Ekstraklasa 0,15 / 0,14) | `parytet-trybow (74)` [łańcuch] |
| 108 | P109 (port z agent-ifab-2117 92c75a1ef, Przepis 12): decyzje zawodnika wobec sędziego w meczu z oczu zawodnika — symulowanie (napomnienie; VAR odwołuje karnego), okazywanie dezaprobaty (napomnienie), rozmowa kapitana, protest; surowość z profilu sędziego; losowanie z ziarna meczu | `parytet-trybow (100)` [łańcuch] |
| 109 | P29 (port z agent-ifab-2117 69eaa53d2): fazy gry — kształt z piłką i bez piłki, zachowanie po stracie (efektTaktyki — oba silniki, panel taktyki) | `parytet-trybow (100)` [łańcuch] |
| 110 | P33 (port z agent-ifab-2117 83bc17848): plan trenera AI na rywala (forma, styl, dom/wyjazd) — jedno nastawienie AI dla ligi, meczu na żywo, tła i pucharu (karuzelaTrenerska/planMeczu) | `parytet-trybow (100)` [łańcuch] |
| 111 | P52: żółte kartki na żywo dopasowane do meczu symulowanego (I liga, IV liga, klasa A, klasa B); test P52 w sekcji 74 zamiast informacyjnego [łańcuch: kalibracja.kartkiNaZywo.zolteSzczebla → meczNaZywo] | `parytet-trybow (74)` [łańcuch] |
| 112 | Mecz oglądany dograny bez decyzji gracza: zmiany w drużynie gracza robi asystent jak trener AI (planZmian, okienka, urazy); taktyka z planów gracza [łańcuch: dograjDoKonca → m.asystent → zmieniaGracz] | `parytet-trybow (100)` [łańcuch] |
| 113 | Statystyki zawodników: samobój nie dolicza strzału zawodnikowi z toru akcji [łańcuch: zbierzMinute → statyZawodnikaWMeczu] | `parytet-trybow (100)` [łańcuch] |
| 114 | Belka TV meczu w hali i na plaży: herb drużyny z tabeli ligi (prawdziwy herb klubu Futsal Ekstraklasy albo zastępczy w barwach) [łańcuch: tablicaTV.nazwaA/B → PanelHaliPlazy.herbBelki → BelkaHalowaTV.herb] | `parytet-trybow (100)` [łańcuch] |
| 115 | Test stylu gry (lis vs rozgrywający) w meczu symulowanym: 3 ziarna × 200 meczów zamiast jednego ziarna [łańcuch: wplywStylu → zagrajMecz] | `parytet-trybow (56)` [łańcuch] |
| 116 | Mecz drużyny gracza liczony w tle: ziarno z tożsamości meczu (gra, sezon, kolejka, para) — ten sam przebieg w obu karierach [łańcuch: sezon → meczGraczaModelemNaZywo → zagrajMeczTla → rozpocznijMeczNaZywo(ziarno)] | `parytet-trybow (18)` [łańcuch] |
| 117 | Stroje wg dyscypliny w profilu sceny 3D: futsal — getry, ochraniacze, obuwie halowe (korki IC); plaża — boso, opaski stóp dozwolone; numery 1–99, opaska kapitana, termo w kolorach stroju [łańcuch: profilDyscypliny3d.modelPostaci → MeczGrany3D → stworzModel] | `parytet-trybow (100)` [łańcuch] |
| 118 | Dźwięk meczu w hali: wymiary i pojemność prawdziwej hali dla pogłosu (startZHali sesji 7) [łańcuch: hala3d.userData.akustyka → stadionFP.akustyka → startZHali] | `parytet-trybow (100)` [łańcuch] |
| 119 | Mecz w hali i na plaży w nowej scenie 3D: prawdziwa hala / arena gospodarza, minuty z silnika hali, wynik = liga; przycisk „Obejrzyj mecz w 3D” [łańcuch: ostatniMeczFP → scenaMeczuFP → MeczGrany3D (mostFP) → stadionFP] | `parytet-trybow (100)` [łańcuch] |
| 120 | Dźwięk meczu 3D w hali i na plaży: trybuny wg szczebla, pogłos prawdziwej hali, komentator i spiker z relacji meczu [łańcuch: stadionFP.akustyka → startDzwiekuFP → dzwiekMeczu; minutaFP → wypowiedziMinutyFP → mow] | `parytet-trybow (100)` [łańcuch] |
| 121 | Ekstraklasa: mecz na żywo strzelał 3,09 gola wobec 2,82 w symulacji — korekta modelu minutowego wyrównana (2,75 / 2,76 na żywo, sim 2,76) [łańcuch: modelWyniku.NA_ZYWO.korekta → meczNaZywo.tempoGoli] | `parytet-trybow (74)` [łańcuch] |
| 122 | Stroje hali i plaży: tabela przepis → stan w grze z zbliżeniami (zawodnicy, bramkarz, sędzia; przód i plecy) [łańcuch: zrzutHali.mjs --zblizenia] | `parytet-trybow (100)` [łańcuch] |
| 123 | Hala i plaża: producent strojów, sponsorzy drużyny i umowa butów zawodnika ze wspólnego kodu 11 × 11 [łańcuch: umowyDruzynyFP → umowyKlubu; umowaButowFP → umowaButowOsoby → widokFP → PanelHaliPlazy] | `parytet-trybow (100)` [łańcuch] |
| 124 | Stroje w scenie 3D hali i plaży: sponsorzy, producent i herb na koszulce (wspólny malarz i rozmieszczenie reklam 11 × 11) [łańcuch: reklamyStrojuFP → HalaSceny.projekt → MeczGrany3D → malujProjekt] | `parytet-trybow (100)` [łańcuch] |
| 125 | Stroje hali i plaży w 3D: naszywka rozgrywek na rękawie (znak PZPN / ZPN wspólnym kodem 11 × 11), herb klubu dla sekcji plażowej [łańcuch: naszywkiFP → naszywkiProjektu → MeczGrany3D] | `parytet-trybow (100)` [łańcuch] |
| 126 | Hala i plaża: drużyny grają prawdziwymi osobami świata — twarze z DNA, nazwiska i numery na plecach, te same osoby co w 11 × 11 [łańcuch: kadryLigiFP → scenaMeczuFP → MeczGrany3D] | `parytet-trybow (100)` [łańcuch] |
| 127 | Budżet drużyny hali i plaży: przychody z umów sponsorskich i producenta strojów (wspólny kod 11 × 11, kwoty wg szczebla) [łańcuch: umowyDruzynyFP → widelki → budzetDruzyny] | `parytet-trybow (100)` [łańcuch] |
| 128 | Komentarz meczu na żywo: zero powtórzeń tej samej frazy w meczu — wybór wariantu pomija użyte (losowania bez zmian), zapora na linie opisowe, pamięć fraz w meczu (zapis 1:1) [łańcuch: generatorAkcji.Los.wez → meczNaZywo.bezPowtorzen → m.frazy] | `parytet-trybow (100)` [łańcuch] |
| 129 | Lektor widoku 2D mówi głosem sprawozdawcy z duetu meczu (id, DNA, wiek, płeć, tempo mowy) — ten sam człowiek co w 3D; odmiana klubów ze skrótem („dla MKS Gromu Michałowice”); interpunkcja komentarza („Jr..”, wielka litera po „!”) [łańcuch: komentarz3d/duetZMeczu → MeczNaZywo.glosSprawozdawcy → glos.mow; odmiana.odmien; meczNaZywo.interpunkcja] | `parytet-trybow (73)` [łańcuch] |
| 130 | Mecz 3D hali i plaży: belka ligi halowej/plażowej (wynik, połowa/tercja, czas, faule akumulowane, time-out) i napisy (rzut karny, time-out) nad sceną; wynik narasta z relacją do bieżącej minuty; bez drugiej tabelki HUD [łańcuch: Mecz3DFP → tablicaTV(relacjaMeczu, n) → MostOprawyFP; MeczGrany3D: mostOprawyAktywny] | `parytet-trybow (100)` [łańcuch] |
| 131 | Profil dyscypliny: bramkarz hali i plaży — długie spodnie, rękawice i miękkie ochraniacze kolan dozwolone (kolor spodenek/spodni albo czarne/białe); czapka bramkarza tylko na plaży [łańcuch: profilDyscypliny3d.stroj.bramkarz → modelPostaci (sesja 5)] | `parytet-trybow (100)` [łańcuch] |
| 132 | Hala i plaża: przejście do innej drużyny tej samej dyscypliny w otwartym oknie (dyscyplina główna), agent przy ofercie — negocjuje zwrot, wynagrodzenie w limitach regulaminu agentów [łańcuch: dzien.ofertyDnia → przejdz / agentOferty → generatorRynku.profilAgenta, agenciFifa.rozliczenieAgenta] | `parytet-trybow (100)` [łańcuch] |
| 133 | Hala i plaża: cel zarządu sekcji (awans, czołowa czwórka, górna połowa, utrzymanie, miejsce w pierwszych ~60%) i ocena w trakcie i po sezonie [łańcuch: zarzad.celZarzaduFP → widokFP.zarzad → PanelHaliPlazy] | `parytet-trybow (100)` [łańcuch] |
| 134 | Hala i plaża: komplety (2 z pola + 2 bramkarskie), kto zmienia strój przy kolizji barw (futsal — gospodarz, FE art. 32.1 b), zgłoszenie kolorów (FE art. 10.8), umowa sprzętowa: liczba kompletów i wartość sprzętu wg szczebla [łańcuch: komplety.kompletyDruzynyFP → umowyDruzynyFP + generatorSponsorow.KOMPLETY_SPRZETU → widokFP.komplety] | `parytet-trybow (100)` [łańcuch] |
| 135 | Hala: wiersz „Licencja hali” — wymóg boiska 38 × 18 m w Futsal Ekstraklasie i I lidze (V/85 I.04), niżej boisko wg Przepisu 1 [łańcuch: obiektDruzyny.licencjaOK → PanelHaliPlazy] | `parytet-trybow (100)` [łańcuch] |
| 136 | Rozgrywki hali i plaży 2026–2028: liczba drużyn, mecz i rewanż, strefy, bilans awansów i spadków między szczeblami (FE art. 4.2, 4.2.1, 7.1–7.2) [łańcuch: ligaFP → piramida.strefa → finaly.rozliczLige] | `parytet-trybow (100)` [łańcuch] |
| 137 | Hala i plaża: kolizja z meczem ligowym 11 × 11 u zawodników klubów AI, okna FIFA kadry A futsalu (IMC 2025–2028), zgrupowanie blokuje mecz klubowy [łańcuch: kalendarz.meczLigowyKlubuWDniu → dzien.rozegrajLigi; kadry.OKNA_FIFA_FUTSAL → kadryFPDnia → naZgrupowaniu] | `parytet-trybow (100)` [łańcuch] |
| 138 | Kadry FP: próg powołania z prawem gry dla Polski (generatorReprezentacji.kwalifikujeSieDoPolski), jeden próg dla zgrupowań i turniejów (progKadry); zawodnik na zgrupowaniu reprezentacji 11 × 11 (naKadrze) opuszcza mecz hali [łańcuch: kadry.progKadry → kadryFPDnia, reprezentacje; dzien.rozegrajLigi → powolaniaApi.naKadrze] | `parytet-trybow (100)` [łańcuch] |
| 139 | Futsal: kalibracja z oficjalnymi sprawozdaniami FE 2025/26 — remisy 15%, czerwone kartki 0,18 na mecz, gole ok. 7 [łańcuch: liga.symulujMecz → CZERWONA_SZANSA, REMIS_FUTSAL (los remisFE)] | `parytet-trybow (100)` [łańcuch] |
| 140 | Mecz rozegrany modelem na żywo (także mecz gracza w tle): zdarzenie „zmiana” zapisuje, kto schodzi — protokół meczu pokazuje zmienników z ich golami i kartkami [łańcuch: mecz.meczZeScenariusza → Wynik.zdarzenia → protokolMeczu] | `parytet-trybow (100)` [łańcuch] |
| 141 | Futsal: żółte kartki drużyn w meczu ligi (norma 1,63 na mecz z 240 sprawozdań FE 2025/26), osobny los — pozostałe losowania bez zmian [łańcuch: liga.symulujMecz → MeczFP.zolte] | `parytet-trybow (100)` [łańcuch] |
| 142 | Trening hali i plaży: rozwój przez wspólne rozwinCel (wagi pozycji, cechy ukryte, pułap potencjału) i fokusDotyczy (bramkarz bez celów technicznych z pola) — jak trening w piłce 11-osobowej [łańcuch: futsalPlaza/trening.treningDnia → generatorTreningu/katalogUm] | `parytet-trybow (100)` [łańcuch] |
| 143 | Finanse sekcji hali i plaży: plan budżetu jak w klubach 11 × 11 (fundusz zawodników z przychodów, margines szczebla, ochrona, premie amatorów), kara FE art. 14.2; bez deficytów ponad normę w 3 sezonach [łańcuch: budzet.budzetDruzyny → generatorFinansow.stawki (MARGINES, PREMIA_ZWYCIESTWA_AMATOROW), rownowaga.ochronaAI] | `parytet-trybow (100)` [łańcuch] |
| 144 | Historia kariery (profil zawodnika u menedżera i kariera zawodnika): sezony w hali i na plaży — drużyna, liga, mecze, gole, kartki; sumy; reprezentacje futsalu i plaży (powołania, mecze, gole, debiut) [łańcuch: ui/HistoriaKariery.HalaIPlaza → futsalPlaza odczytFP + statystykiKadry] | `parytet-trybow (100)` [łańcuch] |
| 145 | MMP U-19 i U-17 w futsalu: drużyny akademii klubów z sekcją futsalu (nazwa „<klub> Futsal U-19”) w eliminacjach swojego ZPN; siła z prawdziwych juniorów albo z ligi juniorów 11 × 11 (silaJun) [łańcuch: mlodziez.edycjaMMP → druzynyAkademii → ligaJuniorow.silaJun / akademia.nazwaSekcjiJuniorow] | `parytet-trybow (100)` [łańcuch] |
| 146 | Kadry FP: każdy pełnoletni zawodnik klubu 11 × 11 ma jedną ligę preferowaną w dyscyplinie (szczebel i województwo klubu; kluby centralne — hasz), kolejność bez sezonu (ci sami zawodnicy zostają — przedłużenia), uzupełnienie z puli III ligi ZPN grupy i bramkarz zawsze [łańcuch: skladyFP.kadryLigiFP → ligaPreferowana] | `parytet-trybow (100)` [łańcuch] |
| 147 | Mecz hali i plaży: asystent AUTO (asystentFP) — bramkarz + 4 najlepszych z pola wg oceny halowej/plażowej, zmiany hokejowe blokami (cykl 7 min), lotny bramkarz przy stracie 1–2 goli w ostatnich 5 min (futsal); minuta sceny podaje naBoisku i lotny [łańcuch: skladyFP.skladMeczowyFP → piatkaAuto; minutaFP → naBoiskuAuto, lotnyAuto] | `parytet-trybow (100)` [łańcuch] |
| 148 | Kadry FP: turnieje spoza piramidy (amatorskie, letnie) — pula bez podziału jak dawniej; III liga ZPN bez województwa (starsze zapisy) — zawodnicy z ligą preferowaną III ligi ZPN [łańcuch: skladyFP.kadryLigiFP → pasuje] | `parytet-trybow (100)` [łańcuch] |
| 149 | Obiekt drużyny Futsal Ekstraklasy: prawdziwa hala (nazwa, adres, pojemność, gdy źródło podaje) z data/haleFutsalu (sesja 7); wymiary i wynajem — model [łańcuch: obiekty.obiektDruzyny → HALE_FUTSAL_EKSTRAKLASY_2026] | `parytet-trybow (100)` [łańcuch] |

## 2.1.22 (sesja 2 — w przygotowaniu)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Urazy: mecz oglądany na żywo i mecz symulowany dają tyle samo urazów (jedna ścieżka: boisko, aura, sztab medyczny, wybór poszkodowanego) | `parytet-trybow (139)` [łańcuch] |
| 2 | Kluby AI: pierwszy trener bez wymaganej licencji (dane startowe, awans) — po 30 dniach w Ekstraklasie i 1. Lidze, niżej po zgodzie warunkowej, klub zatrudnia trenera z licencją | `parytet-trybow (230)` [łańcuch] |
| 3 | Poprawki z testu 4 karier w przeglądarce: noty w sparingu jak w meczu, „opatrywany” z nazwiskiem, rozegrane kolejki, waga w kg | `parytet-trybow (231)` [łańcuch] |
| 4 | Muzyka w menu gra bez przerwy na wszystkich ekranach (start przy pierwszym dotknięciu, wznowienie po powrocie z tła), aż do wyłączenia w ustawieniach | `parytet-trybow (232)` [łańcuch]; przeglądarka: `testy-gry/e2e4/muzyka.js` |
| 5 | Zmęczenie: mecz oglądany na żywo i symulowany męczą zawodników tak samo (murawa, sztab, przerwa) | `parytet-trybow (233)` [łańcuch] |
| 6 | Kadry klubów AI wypełniają protokół meczowy swojego szczebla (pełna ławka), a mecze innych lig w tle grają według swoich przepisów zmian | `parytet-trybow (234)` [łańcuch] |
| 7 | Gra zachowuje pliki i zapisy: prośba o trwały magazyn, po wyczyszczeniu pamięci przez przeglądarkę ciche ponowne pobranie (zapis nienaruszony), podpowiedź instalacji na iPhonie | `parytet-trybow (235)` [łańcuch]; przeglądarka: `testy-gry/e2e4/magazyn.js` |
| 8 | Mecz na żywo: menu pauzy — statystyki, skład z notami, formacja (zastosuj), dźwięk, „Wznów” | `parytet-trybow (235)` [łańcuch]; przeglądarka: `testy-gry/e2e4/pauza.js` |
| 9 | Ciężkie rendery (stroje, obrazy 3D) idą przez wspólny planer: po jednym na chwilę bezczynności, pilne najpierw, na słabym telefonie tylko widoczne | `parytet-trybow (236)` [łańcuch] |
| 10 | Ekran wczytywania (maks. 1 s) przed karierą (obie) i meczem; w menu pauzy scena 3D nie rysuje się co klatkę | `parytet-trybow (237)` [łańcuch]; przeglądarka: `testy-gry/e2e4/pauza.js` |
| 11 | Mecz na żywo zapisuje stan sceny w środku minuty (także przy schowaniu karty) i po wznowieniu gra dalej bez różnic | `parytet-trybow (238)` [łańcuch] |
| 12 | P44: pełne statystyki meczu obu drużyn (sim = na żywo) w menu pauzy, relacji i raporcie zawodnika; P49: wskaźniki na 90 minut w profilu, skautingu i porównaniu | `parytet-trybow (239)` [łańcuch] |
| 13 | P47: protokół meczu jak w Extranecie (składy obu drużyn, minuty, bramki, kartki, zmiany, widzowie) — sim i na żywo, obie kariery | `parytet-trybow (240)` [łańcuch] |
| 14 | P48: przerwa meczu — analiza 1. połowy i zalecenie asystenta (mowa trenera AI, podpowiedzi silnika), obie kariery | `parytet-trybow (241)` + ręcznie, w przeglądarce: e2e4/pauza.js DZ_PRZERWA=1 |
| 15 | P50: powtórka meczu z zapisu toru piłki (mecze oglądane, obie kariery); P52: zmierzone różnice modelu szybkiego w ustawieniu meczów tła | `parytet-trybow (242)` + narzędzie uruchamiane ręcznie: scripts/statystyki-meczu/pomiar-modeli.ts |
| 19 | Przeglądanie klubu i zawodników bez wyrzucania do menu startowego: „wstecz” pyta, restart wraca do tego samego okna, czarna skrzynka z błędami | `parytet-trybow (246)` + `e2e4/stabilnosc.js` (200 kroków × SE2/XR/Pro) [łańcuch] |
| 20 | Rezerwy II/III mają kibiców pierwszej drużyny 1:1 — zgody, układy, kosy, młyn, grupy, flagi i herb; mecz rezerw z rywalem jak mecz pierwszej drużyny (regresja łatki 1.9) | `parytet-trybow (247)` + `latka19` + ręcznie, w przeglądarce: e2e4/rezerwyKibice.js |
| 21 | Historia kariery: przy klubie tylko herb (bez koszulki), klub bez herbu — neutralna tarcza, „cz.k.” bramkarza w każdym wierszu, „Rozwój umiejętności” z jednym pomiarem — punkt zamiast żółtego pasa | `parytet-trybow (248)` + ręcznie, w przeglądarce: e2e4/historiaHerby.js |
| 22 | Kariera trenera i kariera zawodnika: wykres przebiegu sezonu — miejsce w tabeli po każdej kolejce (bieżący sezon i każdy sezon historii) | `parytet-trybow (250)` + ręcznie, w przeglądarce: e2e4/przebieg.js |
| 23 | Własny stadion (klub gracza i klub AI z własnym obiektem, te same zasady): podatek od nieruchomości od budowli (2% wartości rocznie, raty do 15. dnia miesiąca od stycznia po oddaniu obiektu; UKS zwolniony; obiekt gminny — bez podatku) w Finansach | `parytet-trybow (251)` + ręcznie, w przeglądarce: e2e4/wlasnyKlub.js |
| 24 | Zapisy starszych wersji (2.1.10–2.1.17) wczytują się i grają dalej; to samo wczytanie zawsze daje ten sam stan (agenci uzupełniani raz); ucięty zapis → kopia zapasowa i wpis w skrzynce | `parytet-trybow (252)` + `zapis-migracje/generuj.mjs` + narzędzie uruchamiane ręcznie: zapis-migracje/rozmiar.ts |
| 25 | Dostępność: rozmiar tekstu „Systemowy” (iOS Dynamic Type, Android Chrome env(preferred-text-scale)), suwak 85–160% (A− / A+), mapa 2D meczu w barwach koszulek meczu — w trybie dla daltonistów rozróżnialne | `parytet-trybow (253, 95)` + ręcznie, w przeglądarce: e2e4/dostepnosc.js |
| 26 | Szatnia (obie kariery): przebieg urazu — etapy leczenia z datami, znacznik „dziś”, dni do powrotu; po powrocie wykres ryzyka nawrotu przez 21 dni (fizjoterapeuta, skrócona rehabilitacja) | `parytet-trybow (254)` + ręcznie, w przeglądarce: e2e4/uraz.js |
| 27 | Wykresy dotykowe: przebieg sezonu i ryzyko nawrotu urazu — dotknięcie lub przeciągnięcie palcem pokazuje wartość punktu („Kolejka N: X. miejsce”, „Dzień N: ryzyko ×…”), ponowne dotknięcie chowa; bez nowych bibliotek | `parytet-trybow (255)` + ręcznie, w przeglądarce: e2e4/przebieg.js |
| 28 | Przegląd ekranów (SE2/Pro): tekst nie mniejszy niż 10 px (wyjątki: grafika TV, mapa, karta, boisko — oznaczone), kontrast AA w Muzeum i na wybranym chipie grafiki, długie nazwiska/role/opisy zawijają się zamiast ucinać (transfery, sztab, album, szatnia, filtr skautów) | `parytet-trybow (256)` + ręcznie, w przeglądarce: e2e4/przeglad.js |
| 29 | Głosy A–Z (cz. 1): spis mówiących miejsc generowany z kodu (scripts/glosy/GLOSY_A_Z.md); prezes, sztab, sędzia, kibic, dziennikarz i trener rywala mówią własną barwą z DNA i wiekiem; rozmowa tekstowa (bez 3D) ma „🔊 Odsłuchaj” | `parytet-trybow (257)` [łańcuch] |
| 30 | Dialogi (cz. 1): odmiana sprawdzona słownikiem Morfeusz 2 (6193 formy świata, 97,1 → 98,4% zgodnych: Cezarego, Wróbla, Olka, Bińka, Soi, Spójni, w Bochni, w Chełmku…); po przyimkach właściwy przypadek (LanguageTool: 129 → 70 uwag w 120 dniach, „z Górnika Łęczna do Sokoła Kleczew”) | `parytet-trybow (258)` + narzędzie uruchamiane ręcznie: scripts/jezyk |
| 31 | Dialogi (cz. 2): ta sama osoba nie powtarza kwestii w sezonie — trener akademii, ojciec-sponsor, trener rywala w kryzysie, reakcje trenera na spotkaniach z zarządem (sezon gry: powtórzonych par osoba–kwestia 1 → 0) | `parytet-trybow (259)` + narzędzie uruchamiane ręcznie: scripts/jezyk/powtorkiKwestii.ts |
| 32 | Bramka polszczyzny szablonów: LanguageTool lokalnie na 120 dniach gry (suma uwag 129 → 63; przyimek + mianownik 63 → 5, wyłącznie sprawdzone fałszywe alarmy) — nowe „z Górnik Łęczna” oblewa bramkę; 13 nowych rdzeni klubów z Morfeusza 2 (Hetmana, Przeboju…), Bruk-Betu, „spierają się o…” | `parytet-trybow (258)` + narzędzie uruchamiane ręcznie: scripts/jezyk/bramka.sh |
| 33 | Zapis gry kompresowany gzipem (CompressionStream w Web Workerze, format gz1): nowa kariera 8,6 → 1,0 MB w IndexedDB, autozapis bez zacięcia (najdłuższa klatka 23 ms przy CPU ×4); stare zapisy czytane bez zmian, bez CompressionStream — jak dotąd | `parytet-trybow (260)` + `e2e4/gzipAB.js`, `e2e4/zapisGzip.js`, ręcznie, w przeglądarce: e2e4/zapisStaryIFallback.js |
| 34 | Szybsze wczytanie zapisu: kołnierze strojów z zapisu (szybka ścieżka), migracja marek raz na zapis, rozpakowanie w wątku — te same stroje co pełne rozstrzygnięcie | `parytet-trybow (261)` [łańcuch]; przeglądarka: `testy-gry/e2e4/czasWczytania.js` |
| 35 | Finanse (realia): gracz spłaca pożyczkę właściciela — podporządkowaną dopiero po sezonie udzielenia, na odsetkach od razu, gdy kasa wystarcza | `parytet-trybow (262)` [łańcuch] |
| 36 | Paczka startowa 37,3 → 24,9 MB: otoczenie stadionów z OSM (12,3 MB) ładowane dopiero przy scenie stadionu; menu SE2 1677 → 1362 ms | `paczka-p7 (36)` [łańcuch]; `scripts/paczka/rozbicie.mjs` (raport paczki) |
| 37 | Zapis i wczytanie nie zmieniają gry: plan budżetu klubów, formacje trenerów AI w kolejce, plan treningu, umiejętności i budowa osób z ostatniego dnia, kotwice talentów — po wczytaniu tak samo jak bez przerwy (4 kariery × 2 sezony ze startu z zapisu 2.1.18) | `parytet-trybow (263)` [łańcuch]; pełny: `scripts/zapis-migracje/czteryKariery.ts` + `porownajKariery.mjs` |
| 38 | Nowa gra: pierwsze wczytanie nie podwaja meczów i goli prawdziwych zawodników (kariera klubowa i reprezentacja; wcześniej ok. 350–480 osób) | `parytet-trybow (266)` [łańcuch] |
| 39 | Zapis zepsuty dawnym pierwszym wczytaniem (podwojony dorobek, kadry z do = null) w 1. sezonie: wczytanie naprawia kariery i kadry do stanu świeżej gry (+ dorobek z gry), raz na zapis; poprawne zapisy bez zmian | `parytet-trybow (271)` [łańcuch]; zapis kodem sprzed poprawki: `scripts/zapis-migracje/generujB1.mjs` |
| 40 | Ekrany sponsorów i sprzętu tylko pokazują dane — otwarcie nie zmienia gry (warunki umów i zegar butów w logice dnia); nowe kluby z przełomu sezonu mają kołnierze od razu, nie dopiero po wczytaniu | `parytet-trybow (269)` [łańcuch] |
| 41 | Nowa kariera od pierwszego dnia taka, jak po wczytaniu zapisu (agenci, przynależność, stany modułów, znaczniki migracji) — pierwsze wczytanie niczego w świecie nie zmienia | `parytet-trybow (273)` [łańcuch] |
| 42 | Aktualizacja danych karier nie podwaja występów prawdziwych zawodników w reprezentacjach; mecze zagrane w grze zostają | `parytet-trybow (274)` [łańcuch] |
| 43 | Kołnierz koszulki klubu jest stały przez całą karierę — nie zmienia się po przełomie sezonu, gdy w świecie przybywa albo ubywa klubów | `parytet-trybow (261)` [łańcuch] |
| 44 | Zasada 48 h (rezerwy): występy z bieżącej kolejki zapisują się w grze — zapis między meczem pierwszej drużyny a rezerw ich nie gubi; mecz zaległy w tygodniu liczy się tak samo | `parytet-trybow (278)` [łańcuch] |
| 45 | Mecz na żywo: zapis przy wyjściu z meczu pewny (potwierdzenie przy błędzie); szybki mecz: „Wznów mecz”; nowe kluby bez powtórzonych nazw (także fikcyjne kluby świata) | `parytet-trybow (276)` [łańcuch] |
| 46 | Dziennik meczu zawodnika: czerwona kartka (także po drugiej żółtej) zapisana w meczu i liczona w rozpisce noty; stare zapisy bez zmian | `parytet-trybow (277, 92)` [łańcuch] |
| 47 | Każda droga startu (Kontynuuj, nowa kariera, kreator zawodnika, wczytanie z pliku) wczytuje komplet modułów silnika z hakami przed pierwszym dniem — ten sam zapis i ziarno dają ten sam wynik | `parytet-trybow (279)` [łańcuch] |
| 48 | Start nowej kariery: przygotowanie świata w małych kawałkach w wolnych chwilach po pokazaniu kariery (najdłuższe zacięcie przy SE2 ×4 ok. 0,7 s zamiast 2 s), wynik co do bitu ten sam | `parytet-trybow (280)` [łańcuch] |
| 49 | „Kontynuuj karierę”: odczyt i rozpakowanie zapisu ruszają razem z wczytywaniem silnika gry (wcześniej po nim) — szybsze wejście do kariery na słabych telefonach | `parytet-trybow (281, 260)` [łańcuch] |
| 50 | Mechanizm urazu (P55) tylko z losowania tego samego dnia — uraz z okresu przygotowawczego nadany przy starcie rundy taki sam z zapisem i bez (zapis = gra bez przerwy) | `parytet-trybow (282)` [łańcuch] |
| 51 | (2.1.24) „Mój klub”: obrazy 3D postaci i strojów rysowane po jednym na zadanie, z oddechami między krokami; zdjęcie drużynowe w tle — postać po postaci (nie 6 naraz) — krótsze zacięcia, obrazy te same | `parytet-trybow (283)` [łańcuch] |
| 52 | (2.1.24) Czytelne napisy: przycisk „Obniż” (i inne czerwone przyciski potwierdzenia) oraz wybrane „Auto” w jakości obrazu 3D — kontrast WCAG AA | `parytet-trybow (284)` [łańcuch] |
| 53 | Puchar Polski: strzelcy meczów sezonu, którego puchar policzono zawczasu (w poprzednim sezonie), tacy sami z zapisem i bez — kadry ze składów bieżącego sezonu | `parytet-trybow (285)` [łańcuch] |
| 54 | (2.1.24) Stadion 3D w „Mój klub” (i tło menu) buduje się w trzech krokach — po przewinięciu do podglądu bez jednego długiego zacięcia, obraz ten sam | `parytet-trybow (286, 45, 76)` [łańcuch] |
| 55 | Kadry klubów AI (lista A): „szkolony w federacji” z aktualnych nazw klubów — zwolnienia i dobór zawodników AI takie same z zapisem i bez | `parytet-trybow (287)` [łańcuch] |
| 56 | (2.1.24) Urodziny, rezerwy i konferencje liczone z bieżącego świata (pamięć podręczna z dnia gry) — zapis = gra bez przerwy | `parytet-trybow (288)` [łańcuch] |
| 57 | (2.1.24) Płynność ekranów z postaciami i piłką: opaski na ochraniaczach, tekstury zdjęcia drużynowego, wzór piłki liczony szybciej — te same obrazy | `parytet-trybow (288, 283, 289)` [łańcuch] |
| 58 | (2.1.24) G23: kariera zawodnika w U-17 — mecze, gole i asysty juniorów te same w kalendarzu i profilu („W sezonie” = seniorzy + juniorzy), także po zapisie i wczytaniu | `parytet-trybow (290)` [łańcuch] |
| 59 | (2.1.25) G23: profil zawodnika pokazuje zakończony sezon juniorski także w przerwie między sezonami (jak kalendarz) — mecze, gole, asysty | `parytet-trybow (290)` [łańcuch] |
| 60 | (2.1.25) Rozgrzanie obrazu 3D (wspólne z meczem S4): porcje z budżetem czasu, kompozytor raz, LOD na czas rozgrzania; shadery kompilowane przy celu kompozytora (ten sam wariant co klatka) i hak przed renderem (cięcie kamery TV); z budżetem porcje po kluczu programu, tekstury w budżecie, płot GPU raz na fazę; porcja kompiluje tylko swoje siatki (compile(siatka, kamera, scena)), bez KHR bez końcowego compileAsync; czasy faz w diagRenderera.przygotowanie; obrazy bajt w bajt (portrety3d.js DZ_SKROTY) | `parytet-trybow (291, 283)` [łańcuch] |
| 61 | (2.1.25) G23: karta zawodnika (Mój zawodnik, Mecze, Pełna karta, historia kariery) = kalendarz przy U-17 → U-19 w sezonie, przejściu juniorzy → seniorzy i ze starych zapisów; mecz w drugim zespole klubu osobnym wpisem kalendarza i „w tym w innym zespole klubu” w profilu | `parytet-trybow (293, 294, 295, 290)` [łańcuch] |
| 62 | (2.1.25) „Dalej” bez długiej blokady: zwykły dzień menedżera (i okres przygotowawczy) liczony etapami — ten sam stan co dalejDzien bit w bit; zapis, eksport, wczytanie innego zapisu, schowanie gry w tło i każdy nowy dzień najpierw kończą dzień w toku (w zapisie nigdy pół dnia) | `parytet-trybow (296, 263)` [łańcuch]; przeglądarka: `testy-gry/e2e4/dalejTelefon.js` (szybkie „Dalej”, schowanie w połowie dnia) |
| 63 | (2.1.25) Planer prac w bezczynności: pas budowy sceny meczu — krok sceny przed kolejką obrazów (bez czekania na trwający render), niewidoczne obrazy czekają na koniec budowy, widoczne bez głodzenia (≤ 1 s), bezpiecznik sesji 90 s; nazwy prac w diagnostyce | `parytet-trybow (297, 236)` [łańcuch] |
| 64 | (2.1.25) G24: długie przeglądanie klubów i zawodników z grafiką 3D — pamięci geometrii obrazów 3D (tekstury morfów, przekroje i pierścienie opasek) z limitem w MB, mniejszym na słabym telefonie; zwolnienie w tle i po kilku minutach bez portretów; obrazy te same | `parytet-trybow (292, 288)` [łańcuch] |
| 76 | (2.1.26) P47: protokół meczu uzupełniony — powód każdej kartki z kategorią Przepisu 12.3 IFAB (14: procedura karnego; sztab: Przepis 5.3/12), osoby funkcyjne na ławce obu drużyn z dnia meczu, delegat meczowy (PZPN/ZPN) z oceną organizacji, obserwator sędziów, uwagi (urazy, VAR, przepisy, kartki sztabu, raport delegata) — sim i na żywo, obie kariery | `parytet-trybow (310, 240)` [łańcuch] |
| 77 | (2.1.26) Z16: pełna tabela i skrócona tabela pulpitu (obie kariery) liczą strefy jedną funkcją — rezerwy bez prawa awansu nie zajmują już w pełnej tabeli miejsca awansu ani baraży (jak w kaflu) | `parytet-trybow (311)` [łańcuch] |
| 78 | (2.1.26) Z17: herby klubów, które zlewały się z ciemnym tłem (3524 z 5201 plików: < 85% krawędzi z kontrastem WCAG ≥ 3:1 do granatu UI), dostają wyraźną poświatę z tej samej reguły co emblematy lig (kontrastLogo); dane z generatora scripts/herby-kontrast/kontrast.py | `parytet-trybow (312)` [łańcuch] |
| 79 | (2.1.27) Z7: ta sama osoba — ta sama twarz: specjalista z rynku wolnych zachowuje po podpisie twarz z listy rynku (dotąd losowe DNA po nocy); w karierze zawodnika trener klubu to trener AI klubu (DNA, wiek, charakter z danych klubu — także po zmianie trenera i transferze; strona klubu bez „(Ty)”); rozmowa z wiekiem, krajem i płcią rozmówcy; kraj na listach sztabu | `parytet-trybow (313, 35)` [łańcuch] |
| 80 | (2.1.26) Z8: ucięte kafelki i nazwy — pomiar 35 ekranów na 320/375/393/440 px i poziomo (844×390, 667×375), Ekstraklasa i Betclic 1. Liga (najdłuższe nazwy): od 375 px bez uwag; 320 px — przyciski i suwak w karcie, pasek liczb dobiera rozmiar do szerokości ekranu, nadtytuły/podpisy kafli w 2 liniach, pełne nazwy klubów w terminarzu, tabeli i odległościach | `parytet-trybow (314)` [łańcuch]; przeglądarka: `testy-gry/e2e4/przeglad.js` (DZ_W, DZ_H, DZ_POZIOM) |
| 81 | (2.1.26) Z18: przewijanie list piłkarzy — portrety i obrazy 3D w tle czekają, aż przewijanie ustanie (220 ms), bilans po transferze liczony raz na listę; pomiar profil android (CPU ×6), 3 pary A/B: Transfery „Z klubów” 19–39 kl./s, 36–102 long tasks (bez wstrzymania 6,5–34 kl./s, 76–306) | `parytet-trybow (315)` [łańcuch]; przeglądarka: `testy-gry/e2e4/przewijanie.js` |
| 14 | P48: przerwa meczu — analiza 1. połowy i zalecenie asystenta (mowa trenera AI, podpowiedzi silnika), obie kariery | `parytet-trybow (241)` [łańcuch]; przeglądarka: `testy-gry/e2e4/pauza.js DZ_PRZERWA=1` |
| 20 | Rezerwy II/III mają kibiców pierwszej drużyny 1:1 — zgody, układy, kosy, młyn, grupy, flagi i herb; mecz rezerw z rywalem jak mecz pierwszej drużyny (regresja łatki 1.9) | `parytet-trybow (247)` [łańcuch]; `latka19` [wszystkie.sh]; przeglądarka: `testy-gry/e2e4/rezerwyKibice.js` |
| 65 | P43: ziarno meczu ustalone w stanie gry przed startem (s.ziarnoMeczow + sezon, dzień, kolejka, para — engine/ziarnoMeczuGracza) — zapis przed „GRAJ” / dniem meczowym → wczytanie → ten sam mecz (wynik, zdarzenia) co gra bez przerwy, obie kariery; stare zapisy bez ziarna: baza z dotychczasowego wzoru meczu tła; mecz w tle niezależny od slotu (autozapis, import) [łańcuch: zapis.przygotuj/doZapisu → ziarnoMeczuGracza → ui/MeczNaZywo (rozpocznijMeczNaZywo ze ziarnem, oprawa z zLosem) / meczTla] | `parytet-trybow (298, 263, 100)` [łańcuch]; `zapis-migracje/czteryKariery.ts` |
| 66 | P49: xG, strzały (celne), kluczowe podania, podania (celne), przechwyty i wygrane pojedynki zawodnika także na 90 minut — profil (blok „Na 90 minut”, obie kariery), skauting, porównanie; mianownik = minuty meczów modelu na żywo (LZ.minP), próg 90 min (MODEL), stare liczniki bez tych pól — „—” [łańcuch: statystykiMeczu → statystykiLigowe/rejestr (LZ) → odczyt.modelNa90/wskazniki → StatystykiZawodnika / SkautPanel / porownanieZawodnikow] | `parytet-trybow (299, 239)` [łańcuch] |
| 67 | Zapis = gra ciągła (4 kariery, regresja z latka-2126): kadry lig hali i plaży zapisane w lidze (LigaFP.kadryFP — stan gry), a nie w pamięci modułu kluczowanej obiektem s.zawodnicy; skład z dnia meczu (MeczFP.sklady, 2.1.26) po wczytaniu ten sam co bez przerwy; kadra stała w sezonie — podmiana tylko osób, które odeszły ze świata albo zmieniły udział w dyscyplinie (bez przejść między drużynami bez transferu); stare zapisy bez pola — kadra przy pierwszym użyciu [łańcuch: futsalPlaza/dzien (rozegrajLigi → protokolMeczuFP) → skladyFP.kadryLigiFP → MeczFP.sklady → zapis] | `parytet-trybow (320, 263, 288, 100)` [łańcuch]; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |
| 68 | P107: ten sam mecz w 4 karierach — to samo ziarno, składy i warunki → ten sam przebieg (zdarzenia, kartki, zmiany, statystyki, oceny, stan zawodników po meczu) i wynik u menedżera, zawodnika, we własnym klubie i w karierze hali/plaży: 11 × 11 model kolejki, silnik tła i na żywo (klub gracza z zawodnikiem gracza w XI oraz dwa kluby AI), hala i plaża w obrębie dyscypliny (liga + minuty sceny); naprawa: start meczu dnia zawodnika bez ekranu (karieraZawodnika/mecz.startMeczuZawodnika) z ziarnem ze stanu gry jak ekran meczu (wcześniej rnd() przy starcie); jedyna różnica tekstowa — rytuał w tunelu wyróżnia bohatera kariery (z hasza, bez losowań meczu) [łańcuch: ziarnoMeczuGracza → meczNaZywo.rozpocznijMeczNaZywo / mecz.zagrajMecz / silnikSymulacja (hakTla) / futsalPlaza/liga.symulujMecz + minutaFP] | `parytet-trybow (330, 298, 10, 16, 22, 263)` [łańcuch] |
| 75 | (2.1.26) Kalendarz: „Do meczu” (zawodnik), „Do startu rozgrywek” (menedżer, własny klub) i przewijanie stają w dniu pucharowym okresu przygotowawczego (PP ZPN 12.08); zawodnik zagra ten mecz na żywo — gra nie rozgrywa po cichu meczu drużyny gracza | `parytet-trybow (340)` [łańcuch]; `kalendarz-zawodnika` |
| 82 | 5.2: co rośnie w zapisie co sezon — pomiar po 1, 3 i 5 sezonach (scripts/zapis-migracje/coRosnie.ts: gen / tabela / porownaj), pola i podpola w KB; przycięte to, co rosło bez potrzeby: smaczkiB.osoby — wpisy osób spoza świata (koniec kariery) usuwane w dniu gry (zawodnik kariery chroniony), zakończone eliminacje świata reprezentacji (rok turnieju późniejszy niż ostatni mecz) przycinane sezon po ostatnim meczu — wcześniej po roku turnieju, więc pełne tabele trzymały się 4–6 lat (zostaje faza pucharowa, awans, mecze Polski i kraju zawodnika kariery; turnieje finałowe jak dotąd); gra przed/po identyczna poza przyciętym (porownaj, 5 sezonów obu karier); menedżer po 5 sezonach 17 420 → 16 958 KB, zawodnik 14 763 → 14 659 KB [łańcuch: smaczkiB/dzien.smaczkiBDnia → stanB.osoby; generatorSwiataReprezentacji/stan.dzienS (1.08) → przytnij → zapis] | `parytet-trybow (331, 21, 263)` [łańcuch]; `swiat-reprezentacji/tester.ts`, `horyzont-reprezentacji/tester.ts`; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |
| 83 | P63: obciążenie podróżą na mecze pucharów europejskich — jeden mechanizm dla klubu gracza (menedżer, zawodnik, własny klub) i polskich klubów AI: po meczach dnia UEFA drużyna przyjezdna (w finale obie) traci kondycję wg odległości lotu między stadionami (polskie kluby — data/miasta, zagraniczne — położenie stadionów z Wikidanych P625: data/kluby-europejskie/polozenie, brak — środek federacji); MODEL: do 400 km 0, 1 pkt na rozpoczęte 700 km, najwyżej 5, dolna granica 40, kadra podróżująca 23 zgłoszonych zdrowych (protokół UEFA 11 + 12); rozliczenie raz na mecz (MeczU.pdr), wyjazdy starsze niż 3 dni (stary zapis) bez skutku wstecz; wiadomość tylko dla gracza [łańcuch: dzien → most.uefaDzien → gra.dzienUefa → przetworzDo → podroze.podrozeUefa → kondycja → mecz ligowy] | `parytet-trybow (332, 33, 78, 80, 85, 263)` [łańcuch]; `puchary-europejskie/tester.ts`; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |
| 84 | G136: styk sezonów — nowy sezon rusza najwcześniej dzień po ostatnim dniu starego (wcześniej data się cofała: koniec 2. Ligi 14.06.2027, lato 1. Ligi po awansie od 28.05.2027; na 30 z 50 przejść szczebel × kierunek). Ostatni dzień liczony w nowySezon przed awansami i spadkami (dataGry, szczebel, na którym klub grał); okres letni (kalendarz.okresyDlaPoziomu, `najwczesniej`) skraca urlop do 7 dni, potem przygotowania do 14, potem resztę urlopu (MODEL) — pierwsza kolejka ligi i rundy pucharów w terminach kalendarza; terminy generatora okresu (urlop, badania) z tych samych ram (Okres.najwczesniej); stary zapis i trwający okres letni bez zmian [łańcuch: przełom (menedżer, zawodnik) → sezon.nowySezon → nowySezonWlasciwy → okres.rozpocznijOkres → kalendarz.okresyDlaPoziomu → terminy.ramyOkresu] | `parytet-trybow (350, 20, 23, 340, 263)` [łańcuch]; `kalendarz-zawodnika/tester.ts`, `okres-przygotowawczy/tester.ts`; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |
| 85 | G136 cd.: styk sezonów w przypadkach szczególnych — baraże klubu gracza (o awans i utrzymanie, wygrane i przegrane: każdy mecz raz, przełom nie dogrywa rozegranych, lato od dnia po końcu sezonu), zwolnienie po spadku (tygodnie bez pracy w lecie, oferta, przejęcie w okresie), zmiana klubu po sezonie i latem (menedżer i zawodnik). Poprawione: (1) zmiana klubu po ostatniej kolejce, przed przełomem, do ligi, która skończyła sezon wcześniej (klasa B 14.06 → Ekstraklasa 31.05; IV liga 28.06 → 1. Liga) cofała datę i lato liczyło się od końca krótszej ligi — „dziś” zostaje (StanGry.dataKoncaSezonu, usuwane na przełomie; brak = data z terminarza, stary zapis bez zmian); (2) trener zwolniony w trakcie sezonu: przełom w tydzienSwiata szedł bez okresu letniego (zwolniony = brak rozpocznijOkres) i jeden „tydzień” bez pracy przeskakiwał z 25.05 do 20.07 — lato tydzień po tygodniu, jak po zwolnieniu po sezonie [łańcuch: przejmijKlub / przejdzDoKlubu → rozpocznijKariereEtapami → extranet.dataGry → nowySezon (ostatniDzien) → rozpocznijOkres; bezPracy.tydzienSwiata → nowySezon → rozpocznijOkres] | `parytet-trybow (351, 350, 340, 263)` [łańcuch]; `kalendarz-zawodnika/tester.ts`, `okres-przygotowawczy/tester.ts` |
| 86 | G136 cd.: lato klubów AI od dnia po końcu ICH ligi — przełom (nowySezon, przed awansami i spadkami) zapisuje ostatni dzień sezonu każdego szczebla (poniedziałek po tygodniu ostatniej kolejki, jak dataGry gracza) i szczebel sprzed przełomu klubów, które zmieniły ligę (StanGry.stykSezonuAI); plany okresu AI (generatorOkresuPrzygotowawczego/ai) i terminy okresu klubu AI liczą ramy szczebla z `najwczesniej` = dzień po końcu ligi, w której klub grał (terminy.najwczesniejKlubu) — urlop, obóz i sparingi nie przed ostatnią kolejką (świat krakow-i, przełom 2026/27: 97 ze 149 klubów AI miało wcześniej lato przed końcem swojej ligi, np. Lech Poznań urlop od 21.05, koniec Ekstraklasy 24.05), start rundy bez zmian; zima i stary zapis (bez pola) jak dotąd — także klucz planów AI (dopisek |g136 tylko przy ramie styku) [łańcuch: przełom → sezon.nowySezon → migawkaStykuAI → s.stykSezonuAI → ai.planyAI / terminy.terminyOkresu → ramyOkresu → kalendarz.okresyDlaPoziomu] | `parytet-trybow (352, 351, 350, 340, 263)` [łańcuch]; `okres-przygotowawczy/tester.ts`, `kalendarz-zawodnika/tester.ts`; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |
| 87 | Tester okresu przygotowawczego: 6 ✗ zimy Ekstraklasy i 1. Ligi (oczekiwany koniec okresu 12.12) — błąd testu, nie gry. Test liczył koniec jesieni jako połowę terminarza (17 z 34), a oficjalny terminarz 2026/27 ma jesienią 18 kolejek: Ekstraklasa — terminarz ramowy ESA/PZPN zatwierdzony 22.04.2026 (18. kolejka 11–14.12.2026, wiosna od 19. kolejki 29.01.2027), 1. Liga — en.wikipedia „2026–27 I liga”, meczyki.pl (18. kolejka 12.12.2026, wiosna 6.02.2027); 12.12 to ostatnia kolejka jesieni, nie pierwsza wiosny. Gra (kalendarz.kolejekJesieni, jesienKolejek: 18) zgodna z terminarzem; test bierze podział z danych szczebla i ma kotwicę dat 2026/27 (Ekstraklasa 29.01, 1. Liga 6.02) niezależną od wzoru dat; kariera gracza zimą startuje po 18. kolejce | `okres-przygotowawczy/tester.ts` |
| 95 | 5.9: porządek ścieżek w skryptach — katalog gry liczony z położenia skryptu (`GRA="$(cd "$(dirname "$0")/../.." && pwd)"`, w TS `join(__dirname, "../..")` / `path.join(GRA, …)` w testerze parytetu), bez twardych `/home/user/Dziewiatka/…` i ścieżek względem katalogu startowego: zrzuty.sh (trening, okres-przygotowawczy, sklep-kibica, murawa, kluby-europejskie, kadry-ceny, realizm-meczu, sztab), lowca-bledow (klikacz, sonda_tabela: domyślna strona = <repo>/strona tej kopii), mecz3d/arkusz_bylo_jest.py, latka19 (test-prezesi, test-zycie-ciaglosc), latka201/test_systemy, dialogi/test-warianty-odpowiedzi, herby-kadr/kody, tester parytetu (sekcje 187, 199, cwd 2701/2907). Bez zmian: domyślny DZ_SCRATCH (wspólna kolejka build.lock), wydaj.sh (wydanie celowo z głównego drzewa) | `parytet-trybow (187,199)` uruchomiony spoza katalogu gry; `tsc` |
| 96 | 6.1g „+76 pkt”: rywal bez kadry w świecie gry (kluby niższych lig — kadra powstaje dopiero na mecz pucharowy; w zapisie 2119 27–31 takich klubów) — analizujRywala liczyła średnią z pustej listy jako 0, więc „Siła względem nas: słabszy (71–76 pkt)” i w odprawie „Słabsza kadra (średnio o 76 pkt)”, „Przegrywa w powietrzu”. Teraz bezKadry: siła względna 0, bez ocen powietrza; odprawa — „Kadra rywala nie jest jeszcze znana”, asystent — „brak danych o kadrze” [łańcuch: generatorTaktyki/rywal.analizujRywala → taktykaZespolu/odprawa → OdprawaRywala, AsystentTaktyki]; silnik: asystent AUTO w takim meczu traktuje siły jako wyrównane | `parytet-trybow (370)` [łańcuch] |
| 90 | P106: rozmowa z selekcjonerem i logika powołań AI — selekcjoner AI, gracz-selekcjoner i rozmowa liczą z jednej oceny sztabu (generatorReprezentacji/powolania: pulaZgrupowania, powodNiedostepnosci, werdyktSztabu; pula.skladnikiOceny = ocenaKandydata): forma, gra w klubie (mecze w sezonie), szczebel ligi, umiejętności na tle konkurentów na pozycji, rocznik i potencjał (kadry młodzieżowe), doświadczenie w kadrze; kwalifikacja z obywatelstwa i wyboru federacji (FIFA RGAS art. 5–9), uraz (FIFA RSTP zał. 1 art. 4) i zgrupowanie starszej kadry w tym terminie wykluczają — także w ręcznym wyborze gracza-selekcjonera (wcześniej tylko uraz). Kariera zawodnika: „Zapytaj o szanse powołania” / „Dlaczego nie ma mnie w kadrze?” — selekcjoner mówi, którym jesteś na pozycji i co poprawić (braki wobec ostatniego powołanego). Kariera menedżera: selekcjoner o zawodniku klubu — powołanie, lista rezerwowa albo obserwacja; zasady zwolnienia (RSTP zał. 1 art. 1–5: okno FIFA obowiązkowe, poza oknem nie, powrót 24/48 h, bez rekompensaty, skutki niestawienia się); zatrzymanie poza oknem istniejącą akcją. Rozmowa tylko czyta stan, deterministyczna z ziarna [łańcuch: ui/rozglos/PanelRozglosu (Kadra) → rozglos/selekcjoner → powolania.werdyktSztabu → wybierzKadre → pula.kandydaci/ocenaKandydata; studio.powolaj → wybierzKadre / kadraZRecznego] | `parytet-trybow (360, 3, 4, 11, 24, 44, 263)` [łańcuch]; `swiat-reprezentacji/tester.ts`, `horyzont-reprezentacji/tester.ts`; `zapis-migracje/czteryKariery.ts` (4 kariery, 0 różnic) |

## 2.1.21 (sesja 2 — w przygotowaniu)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Mecz na żywo: zła aura i stan boiska zwiększają ryzyko urazu tak samo jak w meczu symulowanym; sztuczna murawa wpływa na rodzaj urazu w obu | `parytet-trybow (135)` [łańcuch] |
| 2 | Przegląd lig: lista nowych klubów założonych w świecie gry (miejscowość, województwo, klasa, status) — obie kariery | `parytet-trybow (136)` [łańcuch] |
| 3 | Sztab szkoleniowy: kontrola licencji (Konwencja Trenerska UEFA, PZPN), wymogi szczebli i sztaby klubów AI — obie kariery | `parytet-trybow (137)` [łańcuch] |
| 4 | Jeden organizm w UI: ekrany treningu, rozwoju, zdrowia, terminarza i świata wspólne dla kariery menedżera i zawodnika | `parytet-trybow (138)` [łańcuch] |

## 2.1.20 (sesja 2 — w przygotowaniu)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Obciążenia treningowe a urazy: przy skoku obciążeń (ACWR) częściej urazy mięśniowe i ścięgien — w meczu i na treningu; w szatni wskaźnik ryzyka z zaleceniem sztabu | `parytet-trybow (120)` [łańcuch] |
| 2 | Trening przed meczem: zajęcia indywidualne dla wykonawców karnych, wolnych i rożnych oraz bramkarza; ze skautem lub analitykiem — bramkarz i wykonawcy rywala | `parytet-trybow (121)` [łańcuch] |
| 3 | Testy okresu przygotowawczego (Yo-Yo/beep test, sprint 30 m, skok, tkanka tłuszczowa) zapisywane przy zawodniku i porównywane z poprzednim sezonem w jego profilu | `parytet-trybow (122)` [łańcuch] |
| 4 | Nauka nowej pozycji i słabszej nogi z paskiem postępu, tempem, liczbą tygodni do końca i historią ostatnich tygodni (profil zawodnika w obu karierach) | `parytet-trybow (123)` [łańcuch] |
| 5 | Rozwój a minuty: wskaźnik w profilu (teraz / przy regularnej grze / sama ławka) — młody gracz rozwija się szybciej, gdy gra, także na wypożyczeniu w niższej lidze | `parytet-trybow (124)` [łańcuch] |
| 6 | Mentoring: w szatni widać parę mentor–podopieczny i ich cechy; porywczy młody, który dorówna mentorowi w opanowaniu, uspokaja się; w karierze zawodnika można poprosić o mentora albo nim zostać | `parytet-trybow (125)` [łańcuch] |
| 7 | Potencjał jako przedział zamiast liczby: ocena sztabu albo raport skauta (pewność rośnie z obserwacjami), obcy bez raportu — „?”; w karierze zawodnika opinia trenera i agenta | `parytet-trybow (126)` [łańcuch] |
| 8 | Dieta, sen i regeneracja: sen z planu zawodnika trafia do ankiety wellness (ryzyko urazu), w szatni widać regenerację między meczami (dieta, sen, dług snu, kondycja dziennie) | `parytet-trybow (127)` [łańcuch] |
| 9 | Kryzys po nieudanym meczu: krytyka obniża pewność siebie i formę, seria pogłębia kryzys; pomaga rozmowa z psychologiem sportu albo dobry mecz | `parytet-trybow (128)` [łańcuch] |
| 10 | Rodzaj urazu zależy od mechanizmu: gra głową (wstrząśnienia), wślizgi (staw skokowy, więzadła), sprinty (mięśnie dwugłowe), zmęczenie (mięśnie i ścięgna); mechanizm widać w opisie urazu | `parytet-trybow (129)` [łańcuch] |
| 11 | Leczenie urazu z decyzjami: operacja albo leczenie zachowawcze, pełna albo szybsza rehabilitacja (większe ryzyko nawrotu), wyjazd do specjalisty; w karierze zawodnika decydujesz z lekarzem klubu | `parytet-trybow (130)` [łańcuch] |
| 12 | Antydoping: kontrole po meczu i poza zawodami, lista zabroniona z wyjątkami terapeutycznymi (lek na przeziębienie groźny tylko w dniu meczu), kary według Kodeksu, wynik widzi tylko zawodnik i jego klub | `parytet-trybow (131)` [łańcuch] |
| 13 | Choroby i infekcje: przeziębienia (najczęściej jesienią i zimą) i grypa obniżają kondycję i formę zawodników — w obu karierach, z wpisem w dzienniku życia | `parytet-trybow (132)` [łańcuch] |
| 14 | Przełożenia meczów w terminarzu: aura, powołania do kadry (wniosek klubu i decyzja organu), puchary UEFA, zaległe mecze — obie kariery | `parytet-trybow (133)` [łańcuch] |
| 15 | Przerwa zimowa: w niższych ligach lokalny turniej halowy w styczniu (rywale z okolicy, tabela), obozy w Turcji i na Cyprze z kosztami — obie kariery | `parytet-trybow (134)` [łańcuch] |

## 2.1.19 (23.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Muzyka: 50 nowych, własnych utworów zamiast dawnych syntezowanych — motyw menu na start, fanfara po trofeum, inne nuty po awansie i spadku, a playlist… | `parytet-trybow (232)` [łańcuch] |
| 2 | Nowy mecz 3D: wynik liczy ten sam silnik co w symulacji, a piłka i zawodnicy ruszają się według fizyki — piłka hamuje, skręca i odbija się inaczej na… | `parytet-trybow (140, 142)` [łańcuch] |
| 3 | Mecz 3D jak w telewizji: kamera transmisyjna i ujęcie zza bramki, rzut karny z rozbiegiem i kamerą za strzelcem, rzut wolny z murem i odległością do b… | `parytet-trybow (141, 211)` [łańcuch] |
| 4 | Pogoda w meczu 3D: wyraźniejsza śnieżyca, odśnieżone boisko, mokra murawa i mgiełka w deszczu, para z ust na mrozie; nocą jasne boisko i ciemne trybun… | `parytet-trybow (142)` [łańcuch] |
| 5 | Zawodnicy w 3D biegają jak na swoich pozycjach i pokonują ok. 10 km, pod koniec meczu zwalniają; bramkarz wybija daleko albo rozgrywa krótko według ta… | `parytet-trybow (191, 194)` [łańcuch] |
| 6 | Nowa postać piłkarza: każdy ma inną twarz i budowę ciała, żywe oczy z błyskiem, skórę z porami, stroje leżące jak tkanina i korki jak prawdziwe. | `parytet-trybow (160, 163, 165, 166)` [łańcuch] |
| 7 | Hala i plaża w 3D: ostatni mecz drużyny obejrzysz w prawdziwej hali albo na arenie plażowej, z tym samym wynikiem co w tabeli, z pogłosem hali, koment… | `parytet-trybow (100)` [łańcuch] |
| 8 | Hala i plaża zgodnie z przepisami: na plaży gra się boso, w hali w butach halowych; przegrywająca drużyna futsalu gra z lotnym bramkarzem, a bramkarz… | `parytet-trybow (100)` [łańcuch] |
| 9 | Mecz według przepisów: losowanie stron w raporcie meczu, VAR tylko tam, gdzie jest w rozgrywkach, doliczony czas z przerw w grze, powody kartek i decy… | `parytet-trybow (74)` [łańcuch] |
| 10 | Każdy zawodnik ma statystyki meczu: strzały, celne, xG, podania, kluczowe podania, przechwyty i pojedynki. | `parytet-trybow (239)` [łańcuch] |
| 11 | Każda osoba ma charakter z własnego DNA — inne cechy i opis, a dziennikarz pyta we własnym stylu. | `parytet-trybow (188)` [łańcuch] |

## 2.1.18 (23.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Komentatorzy świata (~400, duety wg rangi meczu, ok. 3000 zdań z odmianą, kontekst z silnika K7, przepisy K8) | `parytet-trybow (73)` [łańcuch] · `komentarz3d/tester-pula` [łańcuch] · `komentarz3d/tester-zdania` [łańcuch] · `komentarz3d/tester-kontekst` [łańcuch] |
| 2 | Spiker każdego klubu (S1–S8): prowadzenie meczu, bezpieczeństwo i procedura UEFA przeciw rasizmowi (walkower 0:3), życie klubu, trybuny, języki, kadry/hala/plaża, głos wg szczebla | `parytet-trybow (78)` [łańcuch] |
| 3 | Każda osoba generowana jedyna: imię i nazwisko w kategorii, DNA globalnie — na starcie i po 12 sezonach; stare zapisy | `parytet-trybow (86)` [łańcuch] · `sedziowie/test` [łańcuch] · `latka167` [wszystkie.sh] |
| 4 | Hala i plaża — rozgrywki: piramida futsalu 1:1, play-off, Superpuchar, MP plaża, MMP i CLJ juniorów, kobiety, LM UEFA futsalu, Euro Winners Cup, kadry (ME/MŚ, EBSL, ranking) | `parytet-trybow (82)` [łańcuch] · `parytet-trybow (100)` [łańcuch] |
| 5 | Hala i plaża — przepisy i regulaminy (protokół, okna, licencje, walkower, kary, dogrywka/karne, plaża: czerwona 2 min, pogoda, zjazdy); P121 tabela futsalu, P136 punktacja plażowa | `parytet-trybow (80)` [łańcuch] · `parytet-trybow (100)` [łańcuch] |
| 6 | Hala i plaża — obraz i transmisja: hala/arena 3D każdej drużyny, belka TV dyscypliny, relacja na żywo, profil 3D 5×5 | `parytet-trybow (100)` [łańcuch] |
| 7 | P97: współczynniki UEFA z wyników gry (Annex D), rozstawienie przy remisie współczynnika, tysięczne bez zaokrąglania | `parytet-trybow (80)` [łańcuch] |
| 8 | Sesja 6: formacje, zadania, SFG, reakcja trenera rywala, zgranie, odprawa, kapitan, asystent AUTO A–Z, plan zmian także w symulacji | `parytet-trybow (180–189)` [łańcuch] · `asystent-auto` [wszystkie.sh] |
| 9 | Sesja 6: mecz 3D — taktyka silnika, AI zawodników (pressing, kontra, spalony), sędziowie i VAR, futsal i plaża 5×5 | `parytet-trybow (190–199)` [łańcuch] |
| 10 | Sesja 7: plansze i napisy transmisji we wszystkich rozgrywkach, bandy LED (rotacja wg sponsora, GOL!), czysty stadion UEFA, herby bez tła, trybuny i ławki 3D | `parytet-trybow (200–215)` [łańcuch] · `banery-tv` [wszystkie.sh] |
| 11 | Mój tydzień, relacja z trenerem, potencjał-przedział, mentoring, droga trenerska UEFA C → Pro, licencja trenera (10/30 dni) | `parytet-trybow (90)` [łańcuch] · `parytet-trybow (97–99)` [łańcuch] · `parytet-trybow (120–126)` [łańcuch] |
| 12 | Urazy (mechanizm, ACWR, aura i boisko — jedna ścieżka live/sim), leczenie z decyzjami, sen i dieta, kryzys, choroby, antydoping, testy przygotowań | `parytet-trybow (120–132)` [łańcuch] · `parytet-trybow (135)` [łańcuch] · `parytet-trybow (139)` [łańcuch] |
| 13 | Zapis odporny na przerwanie i zapis meczu w trakcie, Szukaj, Porównaj, nota z rozbiciem, dostępność, menu pauzy, wydajność na słabych telefonach, gest wstecz | `parytet-trybow (91–96)` [łańcuch] · `parytet-trybow (230–241)` [łańcuch] |
| 14 | Statystyki meczu, protokół Extranet, analiza przerwy, przełożenia, turniej halowy, kadry AI na protokół, nowe kluby w świecie, licencje trenerów AI | `parytet-trybow (133–134)` [łańcuch] · `parytet-trybow (136–138)` [łańcuch] · `parytet-trybow (231–241)` [łańcuch] |
| 15 | Rezerwy: kibice 1:1 z pierwszej drużyny (sekcja 247); IX/140 § 2 — II i III jednego klubu nigdy w jednej klasie (uzupełnienie ligi, awans rezerw) | `parytet-trybow (247)` [łańcuch] · `latka19` [wszystkie.sh] · `awanse-spadki` [wszystkie.sh] · `inwentarz` [wszystkie.sh] |

## 2.1.18.1 (22.12.2026 — prace 4K w ramach 2.1.18, poza listą nowości)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| ł1 | [łańcuch] Kołnierz 3D na krzywej dekoltu (koszulkaHD.wyprostujDekolt → geometry.userData.dekolt2118.krzywa → kolnierzSzyja3d): dekolt wyprostowany pod szyję gładkim szeregiem cos (krzywa nigdy w skórze — próbkowanie po trójkątach), szew ściągacza z tej samej krzywej, ściana = stożek z górną otoczką, prążek na całej ścianie — 0 schodków z przodu/boku/3/4/tyłu, 2 stroje (jasny kołnierz/ciemna koszulka i odwrotnie). | tryb=duze widoki szyi, zoom 4×. |
| ł2 | [łańcuch] Kołnierz 3D już dodany (postać 4K) → uKol3d = 1 także gdy dodajKolnierzSzyi zwraca null (bez prostokątnych łat malowanego kołnierza 2D pod prążkiem). | tryb=duze/sylw, zoom 4× |
| ł3 | [łańcuch] Rękaw/bark ciała 4K (koszulkaHD.dopasujRekawy + obnizBarki): rękaw ≤ 1 cm od ramienia, bark bez „bańki”; brzeg rękawa i strefa opaski w osi ramienia ze szkieletu (bielizna3d.ramieRekawa, GLSL_RAMIE_K), opaska z morfami koszulki (wyglad3d2110.morfyOpaski), polygonOffset −3/−12. | tryb=duze/sylw, zoom 4× |
| ł4 | [łańcuch] Prążek ściągacza kołnierza 3D tylko w mapie normalnych (TK_PRAZEK_N z Blendera, podziałka ~1,8 mm, normalScale 0,27 = ×0,3), mipmapy + anizotropia 8, wygasa z odległością (1,2–5 m) i przy podziałce < 2 px — bez „karbowania” i zygzaka w zbliżeniu 4×. | tryb=duze (szyja 4 kadry), zoom 4× ciemny/jasny strój |
| ł5 | [łańcuch] Górny wałek kołnierza: górna otoczka obwodowa (≤ 4 mm w górę) — równy łuk także z tyłu po prawej; styk ze skórą = miękkie AO ≤ 1 mm (×0,8, atrybut aKzW), tylne ścianki na sylwetce brzegu rozjaśnione (bez czarnej kreski 1 px). Prostowanie dekoltu (wyprostujDekolt) tylko na ciele 4K — stary model jak przed 2.1.18. | tryb=duze 3/4 tył, zoom linii styku |
| ł6 | [łańcuch] Tkaniny strojów z Blendera (scripts/generatory/tkaniny_blender.py → tkaniny_pakuj.py → tkaniny_ktx2.mjs): dżersej koszulki, splot skośny spodenek (144 nitki/kafel), prążek; średni 512 px wbudowane, wysoki/4K 1024 px KTX2 (UASTC + mipmapy) z zapasem WebP (public3d/tekstury/tkaniny, LICENCJE.txt); słaby bez map. | tryb=tkanina (pierś, spodenki, tors), fps.cjs słaby/ultra |
| 12 | Koszulka wysokopoligonowa blisko kamery (podział Loopa z wagami skóry, wygładzony bark, LOD < 14 m z histerezą 18 m) i kołnierz 3D na ciele 4K: wypełnienie leży na materiale, prążek wstaje przy szyi, nadruk pasów od szwu w górę, bez skóry pod ściągaczem z przodu; maska opaski także przy pasze [łańcuch] | `parytet-trybow (79, 83)`, `kolnierze` [łańcuch] |
| 11 | Fałdy koszulki tylko w strefach ciała (pacha, pas, rękaw) — gładki tors bez „bąbli”; nadruk sponsora matowy (05e4b366) [łańcuch] | `parytet-trybow (79)` [łańcuch] |
| 10 | Koszulka z gładkiego poliestru sublimowanego (splot niewidoczny z dystansu, satyna 0,45–0,55); opaska kapitana jako gładka taśma z płaskim „C”, przylega w 8 pozach ruchu (maska pod opaską bez fałd); pasy nadruku dochodzą do szwu ściągacza. **Barki: niezgodne z Grą B — wstrzymane do wydania** (siatka koszulki 2235 trójkątów; w toku: koszulka wysokopoligonowa) [łańcuch] | `parytet-trybow (79)` ruch opaski, `parytet-trybow (83)` [łańcuch] |
| 9 | Opaska kapitana maksymalnie dociśnięta: promień z rzeczywistej powierzchni rękawa (wierzch 1 mm nad materiałem), wagi kości rękawu w każdym kierunku — idzie za ramieniem w biegu i cieszynce; ściągacz kołnierza 1,4 cm [łańcuch] | `parytet-trybow (79)` [łańcuch] |
| 8 | Lajkry nigdy spod spodenek (każda długość z DNA, sędzia też; do kostki tylko spodnie bramkarza); jedna definicja długości stroju `DLUGOSCI_STROJU` (IFAB P4 — tylko kolory, długości = model gry) [łańcuch] | `parytet-trybow (83)` [łańcuch] |
| 7 | Kołnierz bez szczerby przy obojczykach: ściągacz po powierzchni skóry (trójkąty), przykrywa brzeg dekoltu 360°, gładki górny brzeg (144 kierunki) [łańcuch] | `parytet-trybow (83)` [łańcuch] |
| 5 | Kołnierz zawsze zapięty pod szyję: każdy krój (okrągły, V, polo, stójka, mandaryn, koperta…) bez serka, rozcięcia, listwy i guzików; kołnierz 3D ze ściągaczem od brzegu dekoltu do szyi (prążek, grubość, bez szpary), każdy profil i każda postać (zawodnicy, bramkarze, sędziowie); oba tryby… [łańcuch] | `parytet-trybow (83)`, `kolnierze` |
| 6 | Opaska kapitana jako pierścień z przekroju ramienia (dwie elipsy z wierzchołków rękawa), bez „płata” przy pasze: wstawki boczne koszulki kończą się pod pachą, lamówka rękawa tylko na rękawie (wagi kości); oba tryby… [łańcuch] | `parytet-trybow (83)` |
| 1 | Fundament 4K: jakość obrazu 3D Auto / Słaby / Średni / Wysoki / ULTRA 4K (wykrywanie urządzenia, pomiar klatek na rozgrzewce z obniżaniem i powrotem), tekstury do 4096 px (murawa, stroje, herby 3D, banery, zdjęcie drużyny), budżet pamięci tekstur (iOS), KTX2/Basis z zapasem; oba tryby… | `parytet-trybow (76)` [łańcuch] |
| 2 | 4K krok 2: cienie (ULTRA ×2 do 4096) i MSAA z profilu, LOD tłumu (ULTRA 32 000, kibice 3D do 60 m), atlas strojów meczu i piłka w 4K, ciągłe dalekie linie murawy; oba tryby… | `parytet-trybow (76)` [łańcuch] |
| 3 | Opaski kapitana klubowe: każda drużyna (kluby Ekstraklasa→klasa C, rezerwy, juniorzy, kluby UEFA, reprezentacje) w barwach ze znakiem wodnym ton w ton; opaska rozgrywek tam, gdzie wymaga regulamin (UEFA tylko „C”); tekstura 4K; duże „C” na zewnątrz ramienia; barwy klubu z cienką krawędzią zamiast żółci (≥95%); żałobna/własna jako bryła 3D (mecz — cała drużyna); oba tryby… [łańcuch] | `parytet-trybow (79)` |
| 4 | Źródło 4K wszystkich elementów: profil „4K” (nie ULTRA), strój meczu/360°/opaska/piłka/murawa/banery/herb/zdjęcie ze źródła 4096, niższe profile tylko zmniejszają; inwentarz 4K (N/M rośnie z łatkami); opaska dopasowana pod pachą; oba tryby… [łańcuch] | `parytet-trybow (83)`, `jakosc4k` |

## 2.1.17 (20.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Hala: przepisy futsalu wpływają na wynik — faule akumulowane (od 6. faulu drużyny w połowie rywal strzela z… | `parytet-trybow (69)` [łańcuch] |
| 2 | Stroje od A do Z: każda drużyna — reprezentacje (także młodzieżowe), kluby od Ekstraklasy do klasy C, rezerw… | `parytet-trybow (71)` [łańcuch]; `stroje-ultra/audyt` [łańcuch] |
| 3 | Tabele zgodne z regulaminami: gdy drużyny są równe we wszystkich kryteriach, o miejscu decyduje losowanie zw… | `parytet-trybow (75)` [łańcuch] |
| 4 | Śląskie: w celach zarządu, kronice i historii klubu ligi Śląskiego ZPN mają właściwy szczebel — „I Liga Śląs… | `parytet-trybow (75)` [łańcuch] |
| 5 | Pomorskie: w celach zarządu, kronice i historii klubu okręgówka Pomorskiego ZPN nazywa się „klasa okręgowa”… | `parytet-trybow (75: zwykła nazwa ligi = oficjalna)` [łańcuch] |
| 6 | Hala i plaża: Puchar Polski w futsalu (od pucharów wojewódzkich do finału 1 i 3 maja) i w piłce plażowej toc… | `parytet-trybow (77)` [łańcuch] |
| 7 | Wróciły flagi kibiców, które zniknęły z płotów w części klubów (np. Arka Gdynia — „HFA”): na flagach znów pr… | `parytet-trybow (72)` [łańcuch]; `paczka-p2 (40)` [łańcuch]; `inwentarz` [wszystkie.sh] |
| 8 | Komentarz meczu w duecie: każdy mecz komentują dwie osoby — sprawozdawca prowadzi akcję, ekspert ocenia gole… | `parytet-trybow (73)` [łańcuch]; `komentarz3d/tester-duet` [wszystkie.sh]; `komentarz3d/tester` [wszystkie.sh] |
| 9 | Komentarz dopasowany do meczu: inna transmisja w klasie A (swojsko, lokalnie), w lidze okręgowej i IV lidze… | `parytet-trybow (73)` [łańcuch]; `komentarz3d/tester-duet` [wszystkie.sh] |
| 10 | Nowe przepisy gry działają po prawdziwych sytuacjach meczu (także w meczach symulowanych): opatrywany po fau… | `parytet-trybow (74)` [łańcuch] |
| 11 | Przepisy gry w meczu: rzut sędziowski (bramkarz w polu karnym albo drużyna ostatnio przy piłce, rywale 4 m),… | `parytet-trybow (74)` [łańcuch] |
| 12 | Rezerwy bliżej realiów: zawodnik kadry rezerw wyraźnie ponad poziom ligi przechodzi do kadry pierwszego zesp… | `parytet-trybow (70)` [łańcuch]; `rezerwy/tester` [łańcuch] |
| 13 | Mecz 3D: gol główką z ostrego kąta nie odbija się już od bliższego słupka — piłka wpada do bramki tak, jak w… | `latka1111 (boisko: celGolaZ jak Mecz3D)` [wszystkie.sh] |
| 14 | Rezerwy: drużyny rezerw nie podpisują wolnych zawodników znacznie mocniejszych od swojej ligi — koniec sezon… | `rezerwy` [wszystkie.sh] |
| 15 | Sponsorzy: ponowne zerwanie umowy z tą samą marką ma własny komunikat zamiast powtórzonego. | `latka204 (zerwania umów sponsora)` [wszystkie.sh] |

## 2.1.16 (20.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Hala i plaża: czerwona kartka = 2 minuty gry w osłabieniu wpływa na wynik (futsal: do 2 min albo straconego gola; plaża: zastępca po 2 min); oba tryby… | `parytet-trybow (68)` [łańcuch] |

## 2.1.15 (20.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Hala i plaża: nagrody indywidualne po sezonie (król strzelców, najlepszy zawodnik rozgrywek, drużyna sezonu / najlepszy w drużynie); gablota Historii i raport dnia; oba tryby… | `parytet-trybow (67)` [łańcuch] |

## 2.1.14 (20.12.2026)

| # | Nowość (skrót) | Kontrola |
|---|---|---|
| 1 | Hala i plaża: zakładka „Historia” — gablota (miejsca 1–3), kariera w liczbach osobno dla futsalu i plaży, sezony z miejscem; oba tryby… | `parytet-trybow (66)` [łańcuch] |
