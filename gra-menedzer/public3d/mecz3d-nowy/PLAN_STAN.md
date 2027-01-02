# Kroki z `docs/PLAN_MECZ3D.md` w nowym silniku: działa / część / brak (31.12.2026)

„Dowód” to plik, który to robi, i miejsce, gdzie to widać: zdjęcie z `docs/zrzuty/mecz3d-silnik2/` albo narzędzie, które to sprawdza.
Wszystko sprawdzone w Chromium z profilem iPhone'a. **Na prawdziwym telefonie: nie zrobione.**

| Krok | Stan | Co jest | Dowód |
|---|---|---|---|
| 1 ekran składów | działa | dwa boiska, 11 kart, herby, trenerzy, prawdziwy pasek wczytywania, „Graj” startuje mecz; działa też w pionie | `silnik/obraz/EkranSkladow.tsx`, `wejscie-sklady-przelot.jpg` |
| 2 plansza meczu | działa | zapowiedź, rezerwowi i sędziowie z oprawy TV gry (bez powtarzania składów) | `SekwencjaPrzedmeczowaTV` + `podlaczenie/laty.mjs` |
| 2a, 4 przelot nad okolicą i stadionem | działa | okolica z danych OSM, łuk nad trybunami, nazwa stadionu, godzina, widzowie; potem piłka i chorągiewka z bliska, zjazd z góry na koło | `silnik/obraz/przelot.ts`, `wejscie-sklady-przelot.jpg` |
| 3 tunel i wyjście | działa | sekwencja z gry: sędziowie, kapitanowie, dzieci, drużyny | `src/ui/mecz3d/przedmecz/`, `narzedzia/przedmecz.mjs` |
| 5 szpaler i rozgrzewka | część | szpaler działa; rozgrzewka jest osobną sceną przed meczem, nie w tym przejściu | `src/ui/mecz3d/przedmecz/szpaler.ts` |
| 6 karty nad murawą | działa | 11 kart w ustawieniu i ramka trenera, obie drużyny | `silnik/obraz/KartySkladu.tsx` |
| 7 gwizdek i pominięcie | działa | dotknięcie pomija przelot, tunel i karty | `narzedzia/przebieg.mjs` |
| 8 race i oprawa | działa | z danych gry o kibicach klubu | `cieszynka-lawka.jpg` |
| 9 kamera TV | działa | obok transmisji 11 widoków do wyboru i kamera zawodnika za plecami, osobno dla boiska, hali i plaży; wysokość i zbliżenie na suwakach | `silnik/obraz/kameryGry.ts`, `kamery-boisko-4k.jpg`, `kamery-hala-4k.jpg`, `kamery-plaza-4k.jpg` |
| 10 tabelka wyniku | działa | oprawa TV gry, doliczony czas, napisy pod wynikiem | `film_57s.mp4` |
| 11 sterowanie dotykowe | działa | drążek i przyciski zależne od sytuacji, dwa palce naraz, w hali i na plaży także; nowy wygląd „Szkło” wybrany przez gracza: własne znaki, siła na pierścieniu i pasku, sprint, stan nieczynny, napisy od 11 px, pauza i kamera w tym samym stylu | `silnik/obraz/SterowanieMeczu.tsx`, `narzedzia/test-przyciskow.mjs` (288 prób na 8 ekranach), `narzedzia/palec.mjs`, `narzedzia/mecz-z-menu.mjs` |
| 12 znacznik zawodnika | działa | pierścień w barwie drużyny, strzałka, nazwisko i pasek kondycji; czytelny na trawie, parkiecie i piasku, nie chowa się pod wynikiem | `silnik/obraz/znacznik.ts`, `kamery-plaza-4k.jpg` |
| 13 mini-mapa | działa | blednie, gdy ktoś jest pod nią | `silnik/obraz/znacznik.ts` |
| 14 murawa | działa | pasy, zużycie, mokra, śnieg, boisko odśnieżone i zimowa piłka | `ruch-stroju-i-slady.jpg` |
| 15 bandy LED | działa | „GOL!” z nazwiskiem | `gol-radosc.jpg` |
| 16 małe okienka | działa | porównanie zawodników, komunikaty taktyczne | `silnik/obraz/Okienka.tsx` |
| 17 kontuzja | działa | leży, sędzia przerywa, fizjoterapeuta i lekarz z torbą, zmiana; mój zawodnik: ekran pauzy z powodem i przyciskiem zmiany; także krwawienie i zmiana koszulki | `uraz-lekarz.jpg`, `wslizg_krwawiacy.jpg` |
| 18 rzut wolny | działa | mur, odległość, znacznik celu, podkręcenie | `silnik/gra/gra.ts` |
| 19 rzut rożny | działa | kamera z narożnika, kursor, powrót do TV | `silnik/przerwy.ts` |
| 20 rzut karny | działa | także w roli bramkarza; naruszenia, powtórka i rzut pośredni wg Przepisu 14 | `narzedzia/test-silnika.mjs` |
| 21 seria karnych | działa | tabelka, zbliżenia, radość | `narzedzia/test-silnika.mjs --scenki` |
| 22–24 gol, plansza, cieszynka | działa | plansza z asystentem, cieszynki, bieg do ławki | `gol-radosc.jpg`, `cieszynka-lawka.jpg` |
| 25, 25a powtórka i prędkość | działa | kilka ujęć, prawdziwy ruch i obrót piłki z zapisu, licznik km/h | `silnik/obraz/powtorki.ts`, `gol-zza-bramki.jpg` |
| 26 przejście przez logo | działa | | `silnik/obraz/powtorki.ts` |
| 26a powtórka spalonego | działa | linia, szara część boiska, zawodnik w kolorze | `silnik/obraz/powtorki.ts` |
| 27 krótkie powtórki | działa | spalony, faul, obrona, pudło | `silnik/obraz/powtorki.ts` |
| 28 po celnym strzale | działa | zbliżenie i belka ze statystyką | `silnik/przerwy.ts` |
| 29–31 faul, kartki, gra w dziesięciu | działa | sędzia z kartką, ostrzeżenie, zejście z boiska | `zolta-kartka.jpg` |
| 32 zmiana | działa | tablica z dwiema dużymi liczbami, uścisk schodzącego z wchodzącym przy linii, karty obu zawodników, owacja | `tablica-zmian-przed-po.jpg`, `uscisk-sceny-4k.jpg`, `zmiana-owacja.jpg` |
| 33, 34b przerwa i zejście | działa | gwizdek i napis od razu, trener z ręką na ramieniu zawodnika | `przerwa-trener.jpg` |
| 34 ekran przerwy i pauzy | działa | wynik, strzelcy, statystyki, najlepsi, przyciski, pasek kolejki | `silnik/obraz/PlanszaPrzerwy.tsx`, `ekran-przerwy-i-konca.jpg` |
| 34a skład w pauzie | działa | menu gry: boisko z kartami, ławka, formacje, zmiany | `src/ui/mecz/MenuPauzy.tsx` |
| 35 bez reklam | działa | | |
| 36 końcowy gwizdek | działa | trzy gwizdki i napis od razu | `silnik/przerwy.ts` |
| 37 reakcje po meczu | działa | radość, rozczarowanie, prawdziwe uściski dłoni (zwykły i na kciuk), trenerzy, wymiana koszulek na boisku, w hali i na plaży | `uscisk-dloni-zblizenie-4k.jpg`, `uscisk-sceny-4k.jpg`, `po-meczu-kibice.jpg` |
| 38 zawodnik meczu | część | ogłasza go spiker i jest na ekranie końca; nie ma osobnej planszy na tle drużyny | `silnik/obraz/PlanszaPrzerwy.tsx` |
| 39 wywiad pomeczowy | część | scena wywiadu jest w grze (panel mediów), nie otwiera się prosto z meczu | `src/ui/rozglos/Wywiad3D.tsx` |
| 40 ekran po meczu | działa | statystyki, najlepszy z każdej drużyny, „Skrót meczu”, „Dalej” | `ekran-przerwy-i-konca.jpg` |
| 41 premie, bilety, forma | działa | silnik kariery gry, mecz oddaje mu wynik | `podlaczenie/most2.ts` |
| 41a aplikacja | brak | poza tą gałęzią | |
| 42 płynność | część | jakość sama się obniża; pomiar na profilu iPhone'a niżej („Wczytywanie, klatka, pamięć”); liczby z prawdziwego telefonu: brak | `narzedzia/plynnosc.mjs`, `narzedzia/wczytanie.mjs`, `narzedzia/tekstury.mjs` |
| 43 jeden silnik wszędzie | część | mecz grany, oglądany, hala i plaża; skrót z zapisu odtwarza dotychczasowy odtwarzacz | `podlaczenie/most2.ts` |
| 44 testy | część | automat od przedmeczu do ekranu końca na profilu iPhone'a; profil Androida do powtórzenia | `narzedzia/przebieg.mjs` |

## Wczytywanie, klatka, pamięć (LD1, G30, X94): przed i po

Pomiar w Chromium z profilem iPhone'a na wolnej maszynie bez karty graficznej (kartę udaje procesor), więc liczą się proporcje, nie same milisekundy. **Na prawdziwym telefonie: nie zrobione.**

**Wczytanie zawodnika i meczu (LD1)**

| Co | Przed | Po |
|---|---|---|
| koszulka modelu | 1043 ms w jednym kawałku | 459 ms w kawałkach |
| buty modelu | 761 ms w jednym kawałku | 502 ms w kawałkach |
| gładki strój | 672 ms | 531 ms w kawałkach |
| najdłuższe zatrzymanie przy przygotowaniu modelu | 740 ms | 184 ms |
| jeden zawodnik, najdłuższe zatrzymanie | 6,3 s | 1,6 s |
| wszyscy ludzie meczu razem | 75,6 s | 12,9 s |
| 11 na 11 od wejścia do pierwszej klatki | 172,6 s | 60,7 s |
| pierwsze zbliżenie na zawodnika | 1238 ms zatrzymania | najdłuższa klatka 78 ms |

Wygląd zawodników bez zmian: 14 682 porównań siatek, 0 różnic (`narzedzia/zrzut-postaci.mjs`). Ludzie przy boisku powstają po pierwszej klatce, pod ekranem składów.

**Jedna klatka w czasie gry** (mediana / 95% klatek)

| Mecz | Logika przed | Logika po | Zlecenie rysowania przed | Zlecenie rysowania po | Wywołania | Trójkąty (tys.) |
|---|---|---|---|---|---|---|
| 11 na 11 | 58,5 / 213,5 ms | 19,4 / 30,2 ms | 33,1 / 41,5 ms | 25,3 / 33,3 ms | 336 → 255 | 649 → 485 |
| hala | 34,5 / 47,0 ms | 10,4 / 15,0 ms | 47,5 / 70,7 ms | 31,0 / 44,1 ms | 571 → 313 | 1401 → 1021 |
| plaża | 52,7 / 139,2 ms | 10,4 / 14,9 ms | 40,1 / 89,3 ms | 30,4 / 38,4 ms | 620 → 551 | 1670 → 1562 |

**Pamięć karty graficznej** przy pełnym ekranie iPhone'a Pro Max (2868 × 1320, obrazy skompresowane jak na telefonie)

| Mecz | Przed | Po |
|---|---|---|
| 11 na 11 | 989 MB | 623 MB |
| hala | 1114 MB | 599 MB |
| plaża | 802 MB | 591 MB |

Budżet gry dla iPhone'a to 512 MB obrazów (`jakosc4k/profil.ts`); strona, która bierze ok. 1,5 GB razem z programem, bywa zamykana przez Safari ([WebKit, zgłoszenie 277848](https://bugs.webkit.org/show_bug.cgi?id=277848)). Pamięć programu w czasie gry stoi: 0,3–1,1 MB na minutę.

**Pamięć całej gry w nowym meczu** (2.3.0, `node narzedzia/mecz-z-menu.mjs --pamiec --strona=… --dysc=11|futsal|plaza --profil=slaby|iphone17promax`; MB po odśmieceniu: strona — program i tablice, + grafika)

| | W menu | Po pierwszym gwizdku | W połowie | Po wyjściu |
|---|---|---|---|---|
| 11, „Słaby” | 235 + 102 | 498 + 323 | 507 + 330 | 284 + 22 |
| hala, „Słaby” | 258 + 6 | 483 + 211 | 489 + 230 | 416 + 25 |
| plaża, „Słaby” | 258 + 6 | 493 + 218 | 505 + 225 | 417 + 24 |
| 11, 4K | 277 + 102 | 725 + 520 | 729 + 518 | 306 + 23 |
| hala, 4K | 260 + 6 | 617 + 329 | 634 + 360 | 453 + 27 |
| plaża, 4K | 264 + 6 | 627 + 443 | 645 + 461 | 458 + 26 |

Hala i plaża kończą próbę na ekranie kariery zawodnika, który sam pokazuje postać 3D (ok. 90 MB). Przed poprawkami 11 w 4K: 984 + 539 po gwizdku i 560 po wyjściu.

**Kilka meczów z rzędu w jednej karcie** (2.3.0, 4K, `narzedzia/pamiec-meczu.mjs`; grafika na końcu meczu bez płótna / z płótnem, MB):

| | Mecz 1 | Mecz 2 | Mecz 3 | Ten sam mecz osobno | Ten sam mecz trzy razy |
|---|---|---|---|---|---|
| plaża | 419 / 448 | 449 / 478 | 405 / 434 | mecz 2: 464 / 493 | 406, 411, 401 |
| hala | 391 / 420 | 415 / 444 | 440 / 469 | mecz 3: 444 / 473 | 363, 363, 360 (do 13. minuty) |
| 11 (śnieg, 43 tys. widzów, mecz 1 z dogrywką) | 430 / 459 | 425 / 454 | — | mecz 2: 446 / 475 | — |

Liczba z samego końca meczu zależy od ostatnich scen: ten sam mecz na 11 grany osobno dał raz 392, raz 446 MB. Pewniejsza jest średnia z całego meczu: 394 (mecz 1), 395 (mecz 2), 396 (mecz 2 osobno). Po wyjściu z meczu w 4K na karcie nie zostaje nic (obrazy 0, siatki 0, po pierwszym i po drugim meczu).

**Jakość „Średni”, pełny mecz** (grafika przy pomiarach / w środku scen / strona, MB): hala 291 / 350 / 577, plaża 336 / 381 / 562; granica grafiki 420.

Różne mecze mają różnych ludzi i różne areny, więc kolejny może skończyć wyżej niż pierwszy, choć nic nie zostaje w pamięci. Dlatego próba porównuje każdy mecz z nim samym granym osobno (najwyżej +20 MB), a z pierwszym tylko wtedy, gdy to ten sam mecz (`--ci-sami`). Granice się nie zmieniły: 620 MB, z płótnem 650 MB, na „Słabym” wzrost od 5. minuty do 30 MB.

Zasady, które to trzymają (`silnik/obraz/naKarcie.ts`, `oddajWzorzec.ts`, `koniecSceny.ts`):
- Siatka, która nie przeżywa meczu (trybuny, osoby, stroje, fryzury), po wysłaniu zostaje tylko na karcie; gdy ktoś ją czyta, wraca z karty. Siatki wspólne dla wszystkich meczów (drobne rzeczy, bryła widza z tłumu) mają tablice cały czas. `window.__naKarcie.brak` musi być zerem po kilku meczach z rzędu.
- Człowiek z upieczoną pozą i widz z bliska oddają pełny model, gdy ich obraz jest gotowy: przez materiał stroju trzymały go do końca meczu.
- Wzorcowy model zawodnika z wariantami strojów znika po meczu; następny ekran z postacią wczytuje go od nowa.
- Każda część sceny zgłasza sprzątanie w chwili powstania, więc wyjście w trakcie wczytywania też zwalnia wszystko: `node narzedzia/wyjscie-z-meczu.mjs --co=11|futsal|plaza`.

**Pamięć po wyjściu z meczu** (cała gra z podłączonym nowym meczem, `narzedzia/trening-z-menu.mjs`): dotąd po każdym meczu i treningu zostawała cała scena, ok. 100 MB buforów i 25 MB obiektów. Teraz cztery wejścia z rzędu (boisko, plaża, hala, boisko) kończą się tak samo: w pamięci jest tylko kariera, a drugie wyjście z boiska zostawia tyle samo co pierwsze po wczytaniu modeli trzech dyscyplin (146 MB programu, bufory +5 MB).

**Budowa ludzi w krokach (LD2)**, procesor spowolniony dwa razy. „Przed”: ta sama wersja gry, ale każda osoba powstaje jednym ciągiem (`MECZ_BEZ_KROKOW=1`).

| 11 na 11 | Przed | Po |
|---|---|---|
| ludzie wokół boiska: najdłuższe zatrzymanie ekranu | 38,5 s | 0,2 s |
| zawodnicy: najdłuższe zatrzymanie | 2,1 s | 0,6 s (portret na karcie, sam zawodnik 0,2 s) |
| stadion i otoczenie: najdłuższe zatrzymanie | 3,6 s | 0,8 s |
| zatrzymania dłuższe niż 0,2 s do pierwszej klatki | 92 | 46 (głównie shadery i obrazy na udawanej karcie) |
| po pierwszym gwizdku: kawałki budowy dłuższe niż 0,2 s | 15, najdłuższy 3,7 s | 0, najdłuższy 0,14 s |
| zmiennik | budowa dopiero, gdy stoi przy linii | budowa od decyzji o zmianie: ok. 30 kawałków, po jednym na klatkę, czyli ok. sekundy gry |

Wszyscy powstają pod ekranem składów (hala i plaża: pod kurtyną), a pasek pokazuje, ile już stoi; „Graj” zapala się na końcu. Najdłużej bez reakcji na dotyk przy budowie ludzi: 11 na 11 0,22 s, plaża 0,23 s, hala 0,34 s (`narzedzia/ekran-skladow.mjs --cpu=2`). Dłużej stoją jeszcze kroki budowy stadionu (do 1,2 s) i areny plażowej (do 2,1 s).
Kształty przed i po: zawodnicy, sędziowie i kibice z bliska w 11 na 11 bez różnic (14 833 porównania). U ludzi z upieczoną pozą ręce różnią się do 8 cm, tak samo jak między dwoma uruchomieniami tej samej wersji. W hali i na plaży zmieniły się też buty: para bierze się teraz z daty meczu, jak na karcie „Sprzęt”.
Pamięć karty graficznej z kompletem ludzi (pomiar jak wyżej): 11 na 11 641 MB, hala 595 MB, plaża 576 MB. Na telefonie mapa śladów na murawie ma 2048 px zamiast 3072, a atlas włosów 1024 zamiast 2048.

Twarze prawdziwych osób (etap T) robi sesja grafiki.

## Punkty z listy gracza (same numery)
**Zrobione** (obraz albo test): 2.7, 5.6, 6.1l, 35, 36, F1–F6, F8–F12, F14–F18, G1, G57, G95, G97, G99, G101, G105, G110–G118 (odliczanie sędziego na palcach i skutki w trzech silnikach), G120–G125, G130–G134, GP1, H25, HP1 (305 drużyn — 305 różnych hal), HP2 (105 drużyn — 105 aren), HP3, HP4, HP5, HP6 (podłogi składane do 4096 px, słabszy telefon 2048), NK1, style ruchu z DNA (`style-biegu.jpg`), SG1, SG3, światło w cieniu (`swiatlo-w-cieniu-nr21.jpg`), głowa i siatka (`cien-glowa-siatka.jpg`), G48 (rożne, bloki, słupki, żółte, zegar co do sekundy), G98 (dotyk w hali i na plaży), P1–P4, PI1, PL1, X93, X103, X104.
**W toku** (kod jest, brakuje sprawdzenia albo części): 2.11, FP1 i G55 (test zielony, brakuje zdjęć), SG2, SG4, G129, W7, X106.
**Bez pomiaru na prawdziwym telefonie:** 1.6, 1.7c, G30, X94.
**Do zrobienia:** G42, G49, G51.

## Zapisane na 2.4.0
- **Przerwa, gdy murawa jest zajęta** (środki pirotechniczne albo osoba spoza gry na boisku; tylko 11 na 11): zdarzenie z miejscem `{x, z}` i promieniem. Sędzia gwiżdże, piłka jest martwa, zawodnicy odchodzą poza promień, bramkarz odsuwa się, jeśli to jego pole karne; sygnał „murawa czysta” od modułu kibiców; wznowienie rzutem sędziowskim (Przepis 8, przed budową sprawdzić aktualny tekst; piłka w polu karnym → bramkarz drużyny broniącej). Zegar, doliczanie i kary liczy już `m.przerwaRac` w silniku minutowym — podpiąć się pod nie, nie liczyć drugi raz.
- **Lustro parkietu co druga klatka.** `oszczedneOdbicie` liczy przebiegi, a nie klatki. Scena hali rysuje się dwa razy na klatkę (mały podgląd i obraz), więc odbicie odświeża się w każdej klatce zamiast w co drugiej (zmierzone: 32 przebiegi lustra w 32 klatkach). Liczyć po numerze klatki; oszczędność ok. 280 wywołań i 0,7 mln trójkątów w co drugiej klatce.
- Reszta treningu (ćwiczenia poza stałymi fragmentami), pełna tkanina koszulki, film z kamery zawodnika.

## Zapisane na 2.5.0
- **Rzut karny w czasie gry w hali i na plaży (Przepisy 12.1 i 14), pierwszy punkt 2.5.0.** Dziś karny z faulu na boisku może wpaść tylko wtedy, gdy drużyna ma jeszcze gola w zapisie ligi, a `zaleglyGol` czasem gwiżdże karnego po to, żeby dogonić wynik.
  1. Silnik ligi (`engine/futsalPlaza/liga.ts`, `minutaFP.ts`): osobny los z liczbą karnych meczu, minutą, drużyną i tym, czy wpadł. Gole z karnych są częścią goli już zapisanych, więc wyniki i tabele się nie zmieniają. Częstość i skuteczność z danych turniejowych, a gdy ich nie ma, MODEL z podanym powodem.
  2. Most (`podlaczenie/most2.ts`): minuta z karnym trafia do boiska tak samo jak czerwona kartka, z kilkuminutowym wyprzedzeniem, żeby właściwe osoby były na boisku.
  3. Boisko: obrońca fauluje we własnym polu przy najbliższym odbiorze (ten sam mechanizm co `kartkiLigi.ts`, tylko we własnym polu). Rzut ma z góry znany los (gol, obrona, obok) jak w serii karnych; kopnięcie i obronę pokazuje ten sam kod.
  4. `zaleglyGol` przestaje gwizdać karne dla wyniku. Zaległego gola zdobywa zwykłą akcją.
  5. Stała próba: w każdym meczu karnych na boisku tyle, ile w zapisie, ten sam los i strzelec; gole na mecz bez zmian (±3%).
- **Czerwona jako skutek sytuacji** (pozbawienie szansy na gola, brutalny faul, także bramkarz) i dwie czerwone w jednym meczu: razem z karnymi, bo korzysta z tego samego zapisu minut.
