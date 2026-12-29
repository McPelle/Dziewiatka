# Wzorce meczu: co robią najlepsze gry i gdzie jesteśmy my

Stan na 29.12.2026. Porównujemy zachowanie i jakość meczu. Niczego nie kopiujemy: ani grafik, ani nazw, ekranów czy dźwięków.

- **Tam**: tylko to, co podał producent albo nazwany serwis (odnośniki na dole). Nikt z nich nie podaje liczb, więc liczb tu nie ma.
- **U nas**: nowy silnik z `public3d/mecz3d-nowy`, wartości z testów w tym folderze (mecz 2 × 3 min).
- **[niepotwierdzone]**: nie znalazłem źródła, więc trzeba to sprawdzić na nagraniach.

## Kto jest najlepszy w czym i co z tego bierzemy

Bierzemy zasadę działania, nie wygląd. Tam, gdzie źródła nie dają jasnego zwycięzcy, jest to napisane.

| Element | Najlepszy wzór | Dlaczego on | Co robimy u nas | Stan |
|---|---|---|---|---|
| **Sterowanie** | EA Sports FC 27 | Recenzja porównawcza: „responsive, varied and accessible”. Producent zabrał odbiory robione za gracza, więc o obronie decyduje człowiek. Przestroga z UFL Mobile: podania „feel automated”, a drybling samą gałką to za mało. | Szybka reakcja na palec, trzy poziomy pomocy przy podaniu, kolega tylko asekuruje, pressing pod przyciskiem. | jest: reakcja 184 ms, podanie wychodzi po 204 ms |
| **Ruch zawodników** | eFootball 2027 | Część graczy woli jego „physical movement and ball interactions”. Jasnego zwycięzcy źródło nie wskazuje; wybieramy go, bo stawia na bezwładność ciała i rytm kroku. | Ograniczone przyspieszenie i skręt, stopa trafia w piłkę, krok w rytmie dotknięć, pochylenie w zakręcie. | jest |
| **Piłka i fizyka** | EA Sports FC 27 | Beebom: fizyka „even more grounded”, piłka ma „real weight off the boot”. | Piłka to osobne ciało: toczenie, odbicie, rotacja, wiatr, mokra murawa. | jest |
| **Mądrość rywala** | EA Sports FC 27 | Zawodnicy mają różne charaktery, a rywal zmienia taktykę w meczu; komputer nie ratuje gracza w obronie. UFL 0.73 dodaje dobry wzór ruchu w polu karnym. | Blok, pressing i styl gry z naszej taktyki albo z charakteru trenera rywala (posiadanie, kontra, długa piłka, skrzydła, pressing); wynik w końcówce zmienia tempo. | jest, różnice stylów do wzmocnienia |
| **Kamera** | EA Sports FC 27 | Bleacher Report chwali świeże ujęcia jak z transmisji. | Kamera TV z boku, zbliżenia po pudle i kartce, ujęcie rzutu wolnego i karnego trzymane do kopnięcia. | jest |
| **Powtórki** | EA Sports FC 27 | Osobne miejsce na powtórki z gotowymi zestawami ujęć. | Cztery ujęcia gola, w tym **widok z kamery sędziego**; płynne zwolnienie z prawdziwym ruchem ciała; krótkie powtórki obrony, pudła, faulu i spalonego z linią; licznik prędkości strzału. | jest |
| **Kibice** | EA Sports FC 27 | Recenzje chwalą nastrój dnia meczowego. UFL Mobile ma dobre race i przejścia. | Pełne trybuny, flagi, oprawy, race zgodnie z realiami klubu. | częściowo: trybuny mają jeszcze reagować na narastający atak |
| **Komentarz** | żaden nie jest wzorem | FC 27: „a little stale” i nie zawsze pasuje do gry. UFL Mobile: głosy nie oddają emocji. FC Mobile ma za to polski duet. | Polski duet mówi o tym, co właśnie się stało, bez powtarzania zdań. Tu możemy być lepsi od wszystkich. | częściowo |
| **Oprawa TV** | EA Sports FC 27 | FIFPlay: „has the advantage” w pokazaniu meczu jak w telewizji. eFootball 6.0.0 ma dobre scenki po starciach i przed wolnym. | Własna oprawa rozgrywek, plansze gola, kartki i zmiany; scenki: sędzia z kartką, tablica zmian, lekarz przy kontuzjowanym, zejście do szatni, reakcje po meczu. | jest |

### Widok z kamery sędziego

To wzór z prawdziwych transmisji, nie z gier. Kamera siedzi przy uchu sędziego, obraz jest stabilizowany, a realizator pokazuje go głównie
w powtórkach. W Ekstraklasie taka kamera zadebiutowała jesienią 2025 (Korona Kielce – Górnik Zabrze), na razie w wybranych meczach.

- **Gdzie u nas jest:** w powtórce każdego gola w meczach z pełną realizacją telewizyjną: Ekstraklasa, Puchar Polski od 1/16 finału,
  Superpuchar, puchary europejskie i mecze kadry.
- **Gdzie jej nie ma:** od 1. ligi w dół, w sparingach i w meczach juniorów. Tam takich kamer nie używa się, więc powtórka ma trzy ujęcia.
- **Jak działa:** miejsce i bieg sędziego są z nagrania akcji, wzrok idzie za piłką, a z biegu zostaje tylko delikatne kołysanie.

## Porównanie

| Obszar | Jak jest tam | Jak jest u nas | Co poprawić |
|---|---|---|---|
| **Ruch z piłką** | eFootball 2027: nowe ruchy dryblingu, stabilniejsze zwroty, trochę wolniejszy sprint z piłką. FC 27: część zawodników utrzymuje piłkę po kontakcie, zależnie od równowagi, zwinności i dryblingu. | Piłka jest osobnym ciałem, zawodnik ją popycha w rytmie kroku, a zwrot ogranicza hamowanie ciała. Gubi ją ok. 0,2 razy na mecz. Reakcja na gałkę 184 ms. | Utrzymanie piłki po kontakcie barkiem zależne od siły i równowagi. |
| **Podania** | FC 27: podanie na dobieg leci ściśle tam, gdzie wskazuje gracz, bez samoczynnego szukania luki. FC Mobile: przy długim podaniu górą celność spada z odległością i wysokością. | Podanie po ziemi zwykle 13 m/s, 10 metrów w 0,7 s, celność ok. 90%; na dobieg ok. 58%. Adresata wybiera stożek wokół gałki (±7° od kierunku). | Ustawienie pomocy: pełna, częściowa, ręczna. Przy częściowej i ręcznej kierunek dokładnie z gałki. |
| **Strzały** | FC 27: prędkość strzału zależy od umiejętności i siły przycisku. eFootball: celniejsze strzały z pierwszej piłki. FC Mobile: gorsza celność przy strzale z obrotu. | Prędkość zależy od siły i techniki, celność od umiejętności, presji, biegu, obrotu i słabszej nogi. Skuteczność sprawdzona na strzelnicy. | Strzał z powietrza (wolej) jako osobny ruch i osobna trudność. |
| **Obrona gracza** | FC 27: koledzy sterowani przez komputer nie odbierają sami piłki, tylko asekurują z nieco większej odległości; zawodnik gracza sięga dalej i szybciej porusza się w postawie obronnej (tryb rywalizacji). | Kolega asekuruje, gdy gracz sam atakuje rywala z piłką. Zawodnik gracza ma większy zasięg i trochę większą szansę odbioru. | Postawa obronna: przytrzymanie przycisku ustawia przodem do rywala i zwalnia krok. |
| **SI w ataku** | UFL 0.73: skrzydłowi schodzą do środka, napastnicy częściej wbiegają w pole karne i nikt tam nie stoi w miejscu. FC 27: biegi po łuku, podaj i biegnij; biegi bez polecenia uwzględniają spalonego. | Wbiegnięcia za obronę z rozpędu, obieg bocznego obrońcy, klepka, podział miejsc przy dośrodkowaniu, dobitki. | Biegi po łuku i zejście skrzydłowego do środka. Polecenie „biegnij” dla kolegi. |
| **SI w obronie** | eFootball: częstość zamykania linii podania zależy od zaangażowania i umiejętności przechwytu; nowe ustawienie, czas pressingu i odległości krycia. | Blok z taktyki naszego silnika, krycie wg zagrożenia z ludzkim opóźnieniem, asekuracja, równa linia obrony. | Różne style obrony widoczne gołym okiem: niski blok, wysoki pressing. |
| **Dośrodkowania i główki** | FC 27: dośrodkowania częściej w wolne miejsce, w tłoku nikt sam nie ustawia się idealnie, czysta główka jest rzadsza, ale celniejsza. FC Mobile: liczy się wyskok, pozycja i rywal. | Pojedynek w powietrzu rozstrzygają wzrost, skoczność, gra głową i pozycja. Po rożnym strzał w ok. połowie prób, gol w ok. 15%. | Za skuteczne rożne: obniżyć do ok. 30% strzałów i 8% goli. |
| **Bramkarz** | eFootball: nowe animacje obron, chwytów i odbić, zmieniona prędkość wyjścia (z podsumowania strony, nie z cytatu). FC Mobile: bramkarze celowo trochę słabsi niż wcześniej. | Ustawia się na dwusiecznej, rzuca się tak, żeby zdążyć do piłki, skraca kąt, zbija na rożny. | Obrona nogą i piąstkowanie już są; częstsze wyjścia do rożnych. |
| **Pojedynki i faule** | FC Mobile: lekkie zderzenie nie jest z automatu faulem, silniejszy zyskuje w przepychaniu. eFootball: rzadsze łatwe odbiory. | 7–8 fauli na mecz, prawo korzyści, faul taktyczny i w powietrzu, ok. 2 żółte kartki. | Przepychanie bark w bark przy piłce. |
| **Stałe fragmenty** | FC 27: przy rożnym kamera przechodzi na pole karne, można osłaniać się i odrywać od krycia. eFootball: tor rzutu wolnego bliżej tego, co ustawił gracz. | Mur 2–6 zawodników z wyskokiem, przepychanie przed rożnym, celownik w bramce przy wolnym i karnym, wybór strony bramkarza przy karnym rywala. | Widoczny tor rzutu wolnego. |
| **Płynność ruchu** | [niepotwierdzone] Producenci nie opisują jej na tych stronach. | Zero obrotów szybszych niż 900°/s, przenikanie ciał 0,02 na zawodnika i minutę. | Miękkie wejście w kopnięcie z biegu, więcej wariantów przyjęcia. |
| **Kamera** | FC Mobile: więcej ujęć przed meczem (z listy zmian). Kamera w trakcie gry [niepotwierdzone]. | Kamera TV z boku, dobrana wg nagrań, prowadzi piłkę także w locie. | Test na telefonie, czy zawodnicy nie są za mali. |
| **Powtórki, kibice, komentarz, oprawa TV** | [niepotwierdzone] Tych stron nie opisują tego dla rozgrywki. | Powtórka gola z kilku ujęć, oprawa TV, komentarz dwóch osób, pełne trybuny przy komplecie. | Reakcja trybun na groźny atak, a nie tylko na gola. |

## Kolejność prac

1. **Obrona palcem**: postawa obronna i większy udział gracza. Tu mamy najwięcej do nadrobienia, bo pressing gracza rzadko odbiera piłkę.
2. **Poziomy pomocy przy podaniu**: pełna dla początkujących, częściowa i ręczna dla reszty.
3. **Rożne i bramkarz w powietrzu**: mniej strzałów po rożnych, wyjścia i piąstkowanie, kamera na pole karne.
4. **Biegi**: po łuku, zejście skrzydłowego do środka, polecenie „biegnij”.
5. **Kontakt**: bark w bark i utrzymanie piłki po zderzeniu.
6. **Animacje**: wolej, obrona nogą, warianty przyjęcia.
7. **Trybuny i komentarz** reagujące na narastającą akcję.

## Źródła

- EA SPORTS FC 27, opis rozgrywki (29.07.2026): <https://www.ea.com/games/ea-sports-fc/fc-27/news/pitch-notes-fc27-gameplay-deep-dive>
- eFootball 6.0.0, lista zmian: <https://www.konami.com/efootball/en/page/v6/versioninfo_v6-00>
- UFL 0.73, opis w RealSport101 (12.05.2026): <https://realsport101.com/article/ufl-update-073-strikerz-inc-reveals-massive-ai-overhaul-and-new-game-modes>
- FC Mobile 26, opis rozgrywki (25.09.2025): <https://www.ea.com/games/ea-sports-fc/fc-mobile/news/fc-mobile-26-update-gameplay>
- FC Mobile 26, lista zmian (ujęcia kamery, scenki, polski duet komentatorów): <https://www.ea.com/games/ea-sports-fc/fc-mobile/news/fc-mobile-26-patch-notes>
- EA SPORTS FC 27, strona o rozgrywce: <https://www.ea.com/en/games/ea-sports-fc/fc-27/features/fc-27-gameplay>
- FIFPlay, porównanie FC 27 i eFootball 2027: <https://www.fifplay.com/fc-27-vs-efootball-2027/>
- Beebom, recenzja FC 27 (27.09.2026): <https://beebom.com/ea-sports-fc-27-review/>
- Bleacher Report, recenzja FC 27 (ujęcia i komentarz): <https://bleacherreport.com/articles/25501514-ea-sports-fc-27-review-gameplay-impressions-videos-features-career-fut-and-more>
- FIFA U Team, powtórki w FC 27: <https://fifauteam.com/fc-27-replay-match-highlights/>
- SportsDunia, recenzja UFL Mobile (23.05.2026): <https://www.sportsdunia.com/gaming/ufl-mobile-review-and-ratings>
- Kamera sędziego w Ekstraklasie (27.10.2025): <https://www.insideworldfootball.com/2025/10/27/refcam-debuts-polands-ekstraklasa/>
- Kamera sędziego, PZPN i Orlen Ekstraliga (14.10.2025): <https://pzpn.pl/en/association/news/2025-10-14/an-important-step-forward-for-women-s-football-refcam-makes-its-debut-in-the-orlen-ekstraliga>
