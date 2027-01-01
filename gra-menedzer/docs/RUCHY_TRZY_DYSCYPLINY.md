# Ruchy, triki, strzały i zachowania w trzech dyscyplinach

Plik składany z `docs/ruchy/` (`node narzedzia/tabela-ruchow.mjs`). 200 wierszy. Liczby: na jeden mecz, obie drużyny razem (11: 90 minut, futsal: 40 minut czystej gry, plaża: 36 minut).

**CZĘSTO**: 5 i więcej na mecz. **CZASEM**: od 0,5 do 5. **RZADKO**: mniej niż raz na dwa mecze. „(wg opisu)”: źródło mówi słowami, jak bywa, ale nie podaje liczby. **BRAK LICZBY**: nie znaleziono źródła z liczbą; do czasu znalezienia silnik traktuje taki ruch jak rzadki i ma on znak MODEL. **NIE WYSTĘPUJE**: przepis albo nawierzchnia to wyklucza; w silniku i w próbie twarda blokada.

Ten sam rodzaj ruchu może być w każdej dyscyplinie. Różnią się częstością i wykonaniem: but z kołkami na trawie, płaska podeszwa na parkiecie, bosa stopa w piasku; inna piłka, inne odbicie i inne lądowanie.

| | 11 na 11 | futsal | plaża |
|---|---|---|---|
| JEST (zostaje) | 72 | 68 | 52 |
| JEST, UREALNIĆ | 43 | 50 | 66 |
| BRAK (do zbudowania) | 72 | 74 | 73 |
| nie dotyczy (przepis, nawierzchnia) | 13 | 8 | 9 |
| częstość: CZĘSTO | 51 | 85 | 104 |
| częstość: CZASEM | 8 | 2 | 4 |
| częstość: RZADKO | 7 | 1 | 4 |
| częstość: BRAK LICZBY | 121 | 104 | 79 |

## Przyjęcie i prowadzenie

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Przyjęcie stopą piłki po ziemi (wewnętrzna, zewnętrzna, podbicie) | **CZĘSTO** · 662 podania po ziemi [PAP](#pap) | **CZĘSTO** (wg opisu) · (22,7% przyjęć) [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 26](#pbs) | trawa i parkiet: piłka toczy się równo; piasek: trzeba uważać na dołki | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts przyjmij · futsal/mechanika.ts przyjmij · plaza/mechanika.ts przyjmij | 2.4.0 |
| Przyjęcie podeszwą | **BRAK LICZBY** · [PFU 10](#pfu) (coraz częstsze też na trawie) | **CZĘSTO** · 77,3% przyjęć [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 31](#pbs) (zatrzymaj, potem podbij) | piłka hali prawie się nie odbija, parkiet jest równy; na trawie podskakuje | BRAK / UREALNIĆ / BRAK | futsal/mechanika.ts przyjmij | 2.4.0 |
| Przyjęcie od razu w bieg, w wolną stronę | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **CZĘSTO** (wg opisu) · [PBS 73](#pbs) | im mniej miejsca i czasu, tym częściej | JEST / JEST / JEST | siPilka.ts kierunekPrzyjecia · futsal/si.ts dokad · plaza/si.ts dokad | jest |
| Przyjęcie tyłem do bramki i obrót z rywalem na plecach | **BRAK LICZBY** | **CZĘSTO** · 21 podań do pivota [FBP](#fbp) | **CZĘSTO** (wg opisu) · [PBS 86](#pbs) | hala: pivot stoi tyłem do bramki; plaża: wysunięty zawodnik trzyma piłkę plecami do bramki | BRAK / BRAK / BRAK |  | 2.5.0 |
| Przyjęcie klatką piersiową | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** · 13,5 (razem z udem i stopą, przed przewrotką) [BK1](#bk1) | plaża: prawie każda piłka przychodzi górą; hala: rzadko leci wyżej niż kolano | UREALNIĆ / JEST / JEST | gra.ts przyjmij · futsal/si.ts doPilki · plaza/mechanika.ts przyjmij | 2.4.0 |
| Przyjęcie udem | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** · (w tych 13,5) [BK1](#bk1) | jak wyżej | UREALNIĆ / UREALNIĆ / JEST | jak wyżej | 2.4.0 |
| Zgaszenie lecącej piłki stopą (bez kozła) | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 29](#pbs) | na piasku kozioł jest niski i krzywy, więc gasi się w locie | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts przyjmij · plaza/mechanika.ts naWysokosci | 2.4.0 |
| Prowadzenie przy nodze w biegu | **CZĘSTO** · 13,3 rajdów [PAP](#pap) | **CZĘSTO** (wg opisu) · [FBP](#fbp) | **BRAK LICZBY** | piasek hamuje piłkę: na plaży krótko albo w powietrzu | JEST / JEST / JEST | gra.ts prowadz · futsal/mechanika.ts prowadz · plaza/mechanika.ts prowadz | jest |
| Prowadzenie podeszwą (piłka pod stopą) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **BRAK LICZBY** | równy parkiet, ciężka piłka rozmiaru 4, płaska podeszwa | BRAK / UREALNIĆ / BRAK | futsal/mechanika.ts prowadz | 2.4.0 |
| Prowadzenie w powietrzu: stopa, udo, klatka, głowa w biegu | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 27](#pbs) | jedyny pewny sposób biegu z piłką po piasku | BRAK / BRAK / UREALNIĆ | plaza/mechanika.ts prowadz (niesie) | 2.4.0 |
| Osłona piłki ciałem | **BRAK LICZBY** | **CZĘSTO** · 21 (pivot) [FBP](#fbp) | **CZĘSTO** (wg opisu) · [PBS 86](#pbs) | hala: mało miejsca, rywal zawsze na plecach | JEST / JEST / UREALNIĆ | gra.ts prowadz · futsal/si.ts zaslona · plaza/si.ts zaslona | 2.4.0 |
| Postój z piłką pod podeszwą i szukanie podania | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **BRAK LICZBY** | hala: zatrzymanie piłki nic nie kosztuje | BRAK / BRAK / BRAK |  | 2.4.0 |

## Zwody i triki (1 na 1)

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Mijanie rywala razem (wszystkie sposoby) | **CZĘSTO** · 27,2 (16,3 udanych) [PAP](#pap) | **CZĘSTO** · 102 (78 udanych) [YIA](#yia) | **CZASEM** · 1,9 gola z akcji indywidualnej [P2S](#p2s) (liczby prób brak) | hala: pięciu na małym boisku, pojedynek co chwilę; piasek: start i zmiana kierunku kosztują | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts zwod · futsal/mechanika.ts zwod · plaza/mechanika.ts zwod | 2.4.0 |
| Zwód ciałem bez dotknięcia piłki | **CZASEM** · 1,0 (tylko oznaczone) [PAP](#pap) | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **CZĘSTO** (wg opisu) · [PBS 28](#pbs) | najtańszy zwód: działa na każdym podłożu | UREALNIĆ / UREALNIĆ / UREALNIĆ | zwod · ruchStudio.ts klip zwodCialem | 2.4.0 |
| Przekładanka pojedyncza (na zewnątrz) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | na piasku stopa grzęźnie, więc wolniej i niżej | UREALNIĆ / UREALNIĆ / UREALNIĆ | zwod · klip przekladanka | 2.4.0 |
| Przekładanka podwójna i potrójna | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | potrzebne 2–3 m wolnego miejsca | BRAK / BRAK / BRAK |  | 2.4.0 |
| Przekładanka do środka (odwrotna) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | jak wyżej | BRAK / BRAK / BRAK |  | 2.4.0 |
| Szybka zmiana kierunku zewnętrzną albo wewnętrzną | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 25](#pbs) | but z kołkami trzyma, bosa stopa w piasku się osuwa | UREALNIĆ / UREALNIĆ / UREALNIĆ | zwod · klip zmianaKierunku | 2.4.0 |
| Ruleta (obrót z dwoma dotknięciami podeszwą) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | na piasku piłka nie jedzie za podeszwą | BRAK / BRAK / BRAK |  | 2.4.0 |
| Elastico (zewnętrzną i od razu wewnętrzną) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | wymaga piłki klejącej się do stopy: hala częściej niż trawa | BRAK / BRAK / BRAK |  | 2.4.0 |
| Siatka (między nogami) | **BRAK LICZBY** · (najlepsi w lidze po 8 w sezonie) [SIA](#sia) | **BRAK LICZBY** | **BRAK LICZBY** | hala: rywal w szerokim rozkroku; piasek: piłka staje | BRAK / BRAK / BRAK |  | 2.4.0 |
| Puszczenie piłki jedną stroną, bieg drugą | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | potrzebne miejsce za rywalem: głównie 11 | BRAK / BRAK / BRAK |  | 2.4.0 |
| Nawrót za nogą postawną | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | udawane dośrodkowanie albo strzał | BRAK / BRAK / BRAK |  | 2.4.0 |
| Cofnięcie piłki podeszwą i zmiana strony | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **BRAK LICZBY** | parkiet | BRAK / BRAK / BRAK |  | 2.4.0 |
| Rolka: podeszwa przetacza piłkę w bok przed ciałem | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **BRAK LICZBY** | parkiet i płaska podeszwa | BRAK / BRAK / BRAK |  | 2.4.0 |
| Piętka w biegu do siebie | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Tęcza (przerzut piętą nad sobą i rywalem) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | wolna, więc tylko przy wyniku i miejscu | BRAK / BRAK / BRAK |  | 2.5.0 |
| Zamach na strzał i zatrzymanie nogi | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **CZĘSTO** (wg opisu) · [PLA 13](#pla) (przy wolnym dozwolone) | rywal kładzie się do bloku | BRAK / BRAK / BRAK |  | 2.4.0 |
| Udawane podanie | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **CZĘSTO** (wg opisu) · [PBS 73](#pbs) | przesuwa blok obrony | BRAK / BRAK / BRAK |  | 2.4.0 |
| Zatrzymanie i nagły start | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | na piasku start jest wolny | BRAK / BRAK / BRAK |  | 2.4.0 |
| Przyspieszenie obok rywala bez triku | **CZĘSTO** · 13,3 [PAP](#pap) | **CZĘSTO** (wg opisu) · [FBP](#fbp) | **BRAK LICZBY** |  | JEST / JEST / JEST | prowadz + sprint | jest |
| Podbicie piłki nad głową rywala i obiegnięcie | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | plaża: piłka i tak jest w powietrzu | BRAK / BRAK / BRAK |  | 2.5.0 |
| Podbicie piłki nad nogą rywala przy wślizgu | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Minięcie bramkarza z piłką | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Walka bark w bark o pozycję | **BRAK LICZBY** · (dozwolona) [IFAB 12](#ifab) | **BRAK LICZBY** · (dozwolona) [FUT 12](#fut) | **BRAK LICZBY** · (dozwolona) [PLA 12](#pla) | tylko gdy piłka jest w zasięgu i bez nadmiernej siły | UREALNIĆ / JEST / JEST | gra.ts sily · klip bark_w_bark | 2.4.0 |
| Trik nieudany: strata, potknięcie, odbiór | **CZĘSTO** · 10,9 [PAP](#pap) | **CZĘSTO** · 24 [YIA](#yia) | **BRAK LICZBY** | im słabsza liga, tym częściej | JEST / JEST / JEST | zwod (wzór powodzenia) | jest |
| Faul na mijającym | **BRAK LICZBY** · (fauli razem 24,3) [PAP](#pap) | **BRAK LICZBY** · (od 6. faulu rzut z 10 m) [FUT 13](#fut) | **BRAK LICZBY** · (wolny zawsze bez muru) [PLA 13](#pla) | hala i plaża: faul kosztuje więcej niż na trawie | JEST / JEST / JEST | zwod, faul | jest |

## Żonglerka i piłka w powietrzu

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Podbicie piłki z podłoża (czubkiem, podeszwą i czubkiem) | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 25](#pbs), [PBS 27](#pbs), [PBS 73](#pbs) | na piasku z ziemi strzela się gorzej, więc najpierw w górę | BRAK / BRAK / UREALNIĆ | plaza/mechanika.ts podnies | 2.4.0 |
| Podbicie obiema stopami naraz | **BRAK LICZBY** · [IFAB 13](#ifab) (dozwolone przy wolnym) | **BRAK LICZBY** · [FUT 13](#fut) | **CZĘSTO** (wg opisu) · [PLA 13](#pla) | przy wolnym bez muru daje woleja | BRAK / BRAK / BRAK |  | 2.4.0 |
| Podbicie sobie do strzału, 1–3 kontakty | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** · 13,5 [BK1](#bk1) | atak w powietrzu jest chroniony przepisem | BRAK / BRAK / UREALNIĆ | plaza/si.ts zamiar · podnies | 2.4.0 |
| Wystawka koledze w powietrzu | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 29](#pbs) |  | BRAK / BRAK / JEST | plaza/si.ts podania (gora) | 2.5.0 |
| Trzy i więcej podań bez kontaktu z piaskiem | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 29](#pbs) |  | BRAK / BRAK / JEST | plaza/si.ts gora | 2.5.0 |
| Bramkarz podbija i idzie do przodu z piłką w powietrzu | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** · 12,8 strzałów bramkarzy [BR](#br), [PBS 47](#pbs) | plaża: bramkarz zaczyna prawie każdą akcję i strzela z własnej połowy | BRAK / BRAK / UREALNIĆ | plaza/si.ts wyrzut, planStrzalu | 2.4.0 |
| Żonglerka w rozgrzewce i w przerwie w grze | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.4.0 |

## Podania

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Krótkie po ziemi (do 25 m) | **CZĘSTO** · 453 [PAP](#pap) | **CZĘSTO** · 1294 razem [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 26](#pbs) | hala: najwięcej podań na minutę, bo pięciu na 40×20 m; plaża: piłka po piasku zwalnia | JEST / JEST / UREALNIĆ | siPilka.ts podanieDo · futsal/si.ts podania · plaza/si.ts dolem | 2.4.0 |
| Po ziemi na 25–40 m | **CZĘSTO** · 162 [PAP](#pap) | **BRAK LICZBY** | **NIE WYSTĘPUJE** · (boisko 35–37 m, piasek zatrzymuje piłkę) [PLA 1](#pla) | wymiary i nawierzchnia | JEST / JEST / nie dotyczy | podanieDo | jest |
| Górą na 10–40 m | **CZĘSTO** · 67 [PAP](#pap) | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **CZĘSTO** (wg opisu) · [PBS 26](#pbs), [PBS 29](#pbs) | plaża: podanie górą jest podstawowe | JEST / JEST / JEST | siPilka.ts · futsal/si.ts · plaza/si.ts gora | jest |
| Długie do przodu | **CZĘSTO** · 23,6 (ponad 40 m: 68) [PAP](#pap) | **CZĘSTO** · 49 [FBP](#fbp) | **CZĘSTO** (wg opisu) · [PBS 70](#pbs) (ręką bramkarza) |  | JEST / JEST / JEST | siPilka.ts wprowadzenie · si.ts wyrzut | jest |
| Prostopadłe za obronę | **CZĘSTO** · 15,6 [PAP](#pap) | **CZĘSTO** · 12,6 przez połowę [FBP](#fbp) | **CZĘSTO** (wg opisu) · [OST](#ost) |  | JEST / JEST / JEST | siPilka.ts podanieDo · futsal/si.ts podania | jest |
| Do wysuniętego zawodnika tyłem do bramki | **BRAK LICZBY** | **CZĘSTO** · 21 [FBP](#fbp) | **CZĘSTO** (wg opisu) · [PBS 86](#pbs) | hala i plaża: stały punkt ataku | JEST / JEST / UREALNIĆ | futsal/si.ts podania · plaza/si.ts podania | 2.4.0 |
| Dośrodkowanie z boku | **CZĘSTO** · 32,1 [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** | hala: bramka niska i blisko, gra się na dalszy słupek po ziemi | JEST / UREALNIĆ / UREALNIĆ | siPilka.ts dosrodkowanie | 2.4.0 |
| Mocne wzdłuż bramki na dalszy słupek | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 12](#pfu) | **CZĘSTO** (wg opisu) · [P25](#p25) | hala: najprostszy gol z bliska | UREALNIĆ / JEST / UREALNIĆ | futsal/si.ts atak, zPierwszej | 2.4.0 |
| Wycofanie spod linii końcowej | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [F5](#f5) | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / BRAK | siPilka.ts · futsal/si.ts podania | 2.5.0 |
| Klepka z pierwszej piłki | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [PBS 76](#pbs) |  | JEST / JEST / UREALNIĆ | siPilka.ts klepka · futsal/si.ts zPierwszej | 2.4.0 |
| Piętką | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Zewnętrzną częścią stopy | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | na boso i w piasku trudniej podkręcić | BRAK / BRAK / BRAK |  | 2.5.0 |
| Podeszwą do kolegi za plecami | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 10](#pfu) | **BRAK LICZBY** | parkiet | BRAK / BRAK / BRAK |  | 2.4.0 |
| Podcięte (łyżką) nad nogą rywala | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **CZĘSTO** (wg opisu) · [PBS 26](#pbs) | hala: nad liną nóg, na woleja | UREALNIĆ / UREALNIĆ / UREALNIĆ | typ podcinka · plaza/si.ts gora | 2.4.0 |
| Szpicem | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | boso boli, więc na plaży bez szpica | BRAK / BRAK / BRAK |  | 2.5.0 |
| Z powietrza (bez kozła) | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 29](#pbs) |  | BRAK / BRAK / JEST | plaza/si.ts zPierwszej | 2.5.0 |
| Głową | **CZĘSTO** · 49,9 [PAP](#pap) | **CZĘSTO** · 16 [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 33](#pbs) |  | JEST / UREALNIĆ / JEST | gra.ts uderzGlowa · mechanika.ts zGlowy | 2.4.0 |
| Klatką albo udem do kolegi | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | plaża: piłka i tak w powietrzu | BRAK / BRAK / BRAK |  | 2.5.0 |
| Nie patrząc | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Ręką bramkarza | **CZĘSTO** · 7,2 [PAP](#pap) | **CZĘSTO** · 27 [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 39](#pbs), [PBS 42](#pbs) | hala i plaża: piłkę po wyjściu za linię wprowadza się ręką | JEST / JEST / JEST | siBramkarz.ts wRekach · si.ts wyrzut | jest |
| Przerzut na drugą stronę | **CZĘSTO** (wg opisu) · (ponad 40 m: 68) [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 86](#pbs) |  | JEST / UREALNIĆ / UREALNIĆ | siPilka.ts podanieDo | 2.5.0 |

## Strzały

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Strzały razem | **CZĘSTO** · 23,7 [PAP](#pap) | **CZĘSTO** · 81 [F5](#f5) (92 [YIA](#yia)) | **CZĘSTO** · 80–95 [BK3](#bk3), [P2S](#p2s) | mniejsze boisko, czas zatrzymywany | JEST / JEST / JEST | planStrzalu w trzech silnikach | jest |
| Podbiciem z ziemi | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 30](#pbs), [PBS 73](#pbs) (nie z dołka) |  | JEST / JEST / JEST | uderz (styl podbicie) | jest |
| Wewnętrzną, technicznie | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / UREALNIĆ / UREALNIĆ | uderz (styl wewn) | 2.4.0 |
| Szpicem | **BRAK LICZBY** | **CZĘSTO** · 7,4 (8% strzałów) [YIA](#yia) | **BRAK LICZBY** | szybki zamach pod naciskiem, ciężka piłka; boso boli | BRAK / UREALNIĆ / BRAK | futsal/si.ts planStrzalu (dziś 35% strzałów) | 2.4.0 |
| Zewnętrzną częścią stopy | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Wolej | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [F5](#f5), [PFU 13](#pfu) (po rożnym i aucie) | **CZĘSTO** (wg opisu) · [PBS 31](#pbs) | plaża: piłka przychodzi górą; hala: po podciętym rozegraniu | JEST / BRAK / JEST | gra.ts uderz (wolej) · plaza/mechanika.ts uderz | 2.4.0 |
| Półwolej (zaraz po koźle) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | kozioł na piasku jest niski i losowy | BRAK / BRAK / BRAK |  | 2.4.0 |
| Nożyce w bok (noga w poziomie, ciało pochylone) | **BRAK LICZBY** | **BRAK LICZBY** · (dozwolone, gdy bezpieczne) [FUT 12](#fut) | **CZĘSTO** (wg opisu) · [PBS 32](#pbs), [PLA 12](#pla) | na plaży chronione przepisem | BRAK / BRAK / BRAK |  | 2.4.0 |
| Nożyce w locie, obie nogi w powietrzu | **BRAK LICZBY** | **BRAK LICZBY** · (dozwolone, gdy bezpieczne) [FUT 12](#fut) | **CZĘSTO** (wg opisu) · [PBS 32](#pbs), [PLA 12](#pla) | piasek łagodzi upadek; parkiet nie | BRAK / BRAK / BRAK |  | 2.4.0 |
| Przewrotka po jednym kontakcie (klasyczna) | **BRAK LICZBY** · (liczby nikt nie podaje) | **BRAK LICZBY** · (dozwolona, gdy bezpieczna) [FUT 12](#fut) | **CZĘSTO** · 15,3 wszystkie przewrotki [BK1](#bk1) | plaża: piasek, piłka w górze, przepis chroni wykonawcę | BRAK / BRAK / UREALNIĆ | plaza/si.ts zamiar · klip przewrotka (dziś 8–9,7) | 2.4.0 |
| Przewrotka po kilku podbiciach | **BRAK LICZBY** · (brak ochrony: rywal może atakować) [IFAB 12](#ifab) | **BRAK LICZBY** · [FUT 12](#fut) | **CZĘSTO** · 13,5 z przyjęciem [BK1](#bk1) | ochrona trwa, dopóki zawodnik ma piłkę w górze | BRAK / BRAK / BRAK |  | 2.4.0 |
| Przewrotka z pierwszej piłki | **BRAK LICZBY** | **BRAK LICZBY** | **CZASEM** · 1,8 [BK1](#bk1) |  | BRAK / BRAK / UREALNIĆ | plaza/si.ts zPierwszej | 2.4.0 |
| Przewrotka nad przeciwnym barkiem | **BRAK LICZBY** | **BRAK LICZBY** | **RZADKO** (wg opisu) · [BK1](#bk1) | umie to kilka osób na świecie | BRAK / BRAK / BRAK |  | 2.4.0 |
| Szczupak | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | hala: upadek na parkiet | BRAK / BRAK / BRAK |  | 2.4.0 |
| Głową z wyskoku lub w miejscu | **CZASEM** · 3,6 (gole 0,45) [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 33](#pbs) | hala: piłka rzadko leci tak wysoko | JEST / JEST / JEST | gra.ts uderzGlowa · mechanika.ts zGlowy | jest |
| Głową do tyłu (przedłużenie) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Piętą | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Krzyżak (noga za nogą postawną) | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | na piasku noga postawna grzęźnie | BRAK / BRAK / BRAK |  | 2.4.0 |
| Podcinka nad wychodzącym bramkarzem | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [PBS 48](#pbs) |  | JEST / JEST / BRAK | siPilka.ts planStrzalu · futsal/si.ts planStrzalu | 2.4.0 |
| Lob z dystansu nad wysuniętym bramkarzem | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 48](#pbs) | hala i plaża: bramkarz często daleko od bramki | UREALNIĆ / JEST / UREALNIĆ | siPilka.ts planStrzalu · futsal/si.ts pusta | 2.4.0 |
| Bez patrzenia na bramkę | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Z obrotu, po przyjęciu tyłem do bramki | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **BRAK LICZBY** | hala: pivot | BRAK / BRAK / BRAK |  | 2.4.0 |
| Z dystansu | **CZĘSTO** · 10,3 (ponad 18 m) [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** · 12,8 samych bramkarzy [BR](#br), [OST](#ost) | plaża: nie ma spalonego ani muru, strzela się z każdego miejsca | JEST / JEST / UREALNIĆ | planStrzalu | 2.4.0 |
| Celowo z kozłem przed bramkarzem | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 73](#pbs) | nierówny piasek zmienia kierunek | BRAK / BRAK / UREALNIĆ | plaza/fizyka.ts (ziarno piasku), celu brak | 2.4.0 |
| Do pustej bramki z daleka | **BRAK LICZBY** | **CZASEM** · 0,7 gola [F5](#f5) | **BRAK LICZBY** | hala: rywal gra lotnym bramkarzem | BRAK / JEST / BRAK | futsal/si.ts pusta | 2.5.0 |
| Dobitka po obronie lub słupku | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | siBezPilki.ts atak · si.ts atak | jest |
| Strzał bramkarza z gry | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [F5](#f5) | **CZĘSTO** · 12,8 [BR](#br) | pole gry 35–40 m | BRAK / JEST / UREALNIĆ | futsal/si.ts lotny · plaza/si.ts planStrzalu (dziś 2,8) | 2.4.0 |
| Akcja strzelecka prosto z rozpoczęcia | **BRAK LICZBY** · (wolno) [IFAB 8](#ifab) | **BRAK LICZBY** · (wolno) [FUT 8](#fut) | **CZASEM** · 0,6 gola [SF1](#sf1) | plaża: od środka do bramki 18 m, bez spalonego; gol tylko po dotknięciu drugiej osoby PLA8 | UREALNIĆ / UREALNIĆ / JEST | plaza/gra.ts rozpocznij | 2.5.0 |

## Obrona

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Odbiór w zwarciu, stojąc | **CZĘSTO** · 143,6 pojedynków [PAP](#pap) | **CZĘSTO** · 104 (odbiory i bloki) [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 34](#pbs) |  | JEST / JEST / JEST | gra.ts odbierz · mechanika.ts odbior | jest |
| Wślizg | **CZĘSTO** · 11,1 [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** | piasek hamuje ślizg, parkiet parzy skórę | JEST / JEST / UREALNIĆ | gra.ts wslizg · mechanika.ts wslizg | 2.4.0 |
| Wślizg goniącego, od boku albo z tyłu | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / UREALNIĆ / UREALNIĆ | siBezPilki.ts doskok | 2.5.0 |
| Przecięcie podania | **CZĘSTO** · 89,8 [PAP](#pap) | **CZĘSTO** · 88 [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 35](#pbs) |  | JEST / JEST / JEST | gra.ts przeciecie · futsal/gra.ts · plaza/gra.ts przeciecie | jest |
| Blok strzału nogą lub ciałem | **CZĘSTO** · 5,3 [PAP](#pap) | **CZĘSTO** · (w tych 104) [YIA](#yia) | **CZĘSTO** · 7,6 samych przewrotek [BK3](#bk3) |  | JEST / JEST / JEST | siBezPilki.ts blokiWslizgiem · mechanika.ts blokuje | jest |
| Blok z położeniem się | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | hala: strzał po ziemi z 8–12 m | JEST / JEST / JEST | wslizgBlok · si.ts blokWslizgiem | jest |
| Blok plecami w wyskoku, ręce skrzyżowane na piersi | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [BK2](#bk2) | przewrotki nie wolno atakować, można tylko zasłonić | BRAK / BRAK / BRAK |  | 2.4.0 |
| Blok twarzą do strzelca, głowa w dół | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [BK2](#bk2) | obrońca widzi dodatkowe podbicia | BRAK / BRAK / BRAK |  | 2.5.0 |
| Blok stopą w locie, ostatnia chwila | **BRAK LICZBY** | **BRAK LICZBY** | **RZADKO** (wg opisu) · [BK2](#bk2) |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Wybicie nogą | **CZĘSTO** · 29,3 [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | typ wybicie | jest |
| Wybicie głową | **CZĘSTO** · 43 pojedynki w powietrzu [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | gra.ts uderzGlowa | jest |
| Wybicie nożycami lub przewrotką | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Walka o piłkę w powietrzu | **CZĘSTO** · 43 [PAP](#pap) | **CZĘSTO** · 16 zagrań głową [YIA](#yia) | **BRAK LICZBY** |  | JEST / UREALNIĆ / UREALNIĆ | siBezPilki.ts walkaWGorze | 2.5.0 |
| Cofanie się i opóźnianie ataku | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [PBS 65](#pbs) |  | JEST / JEST / JEST | doskok · naciska | jest |
| Wspólny pressing wysoko | **BRAK LICZBY** | **CZASEM** · 3% czasu [F5](#f5) | **CZĘSTO** (wg opisu) · [PBS 66](#pbs) | hala: łatwo go ominąć lotnym bramkarzem | JEST / JEST / JEST | obrona | jest |
| Obrona blisko własnej bramki | **BRAK LICZBY** | **CZĘSTO** · 30% czasu [F5](#f5) | **CZĘSTO** (wg opisu) · [PBS 90](#pbs) |  | JEST / JEST / JEST | obrona · ustawienie | jest |
| Mur przy rzucie wolnym | **CZĘSTO** (wg opisu) · (4,5 wrzutki i 1,1 strzału z wolnego) [PAP](#pap) | **CZĘSTO** (wg opisu) · [FUT 13](#fut) | **NIE WYSTĘPUJE** · (zakazany) [PLA 13](#pla) | przepis | JEST / JEST / nie dotyczy | celeWznowienia · futsal/si.ts naWznowienie | jest |
| Wyjście obrony na spalonego | **CZASEM** · 4,2 spalone [PAP](#pap) | **NIE WYSTĘPUJE** · (nie ma spalonego) [FUT 11](#fut) | **NIE WYSTĘPUJE** · (nie ma spalonego) [PLA 11](#pla) | przepis | JEST / nie dotyczy / nie dotyczy | siBezPilki.ts obrona · gra.ts spalony | jest |
| Faul przerywający kontrę | **BRAK LICZBY** | **BRAK LICZBY** · (5 fauli na połowę bez rzutu z 10 m) [FUT 13](#fut) | **BRAK LICZBY** | hala: liczy się piąty i szósty faul | JEST / UREALNIĆ / UREALNIĆ | zwod, faul | 2.5.0 |
| Krycie przy rożnym: indywidualne, strefa, mieszane | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · (najwięcej indywidualne i mieszane) [RO2](#ro2) |  | JEST / UREALNIĆ / UREALNIĆ | naWznowienie | 2.5.0 |
| Zawodnik zostawiony wysoko przy obronie rogu | **BRAK LICZBY** | **BRAK LICZBY** | **RZADKO** (wg opisu) · [RO2](#ro2) | kontra rzutem bramkarza | BRAK / BRAK / BRAK |  | 2.5.0 |

## Bramkarz

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Obrony strzałów razem | **CZĘSTO** · 9,1 [PAP](#pap) | **CZĘSTO** · 21,7 [F5](#f5) | **CZĘSTO** · 23 [P2S](#p2s) |  | JEST / JEST / JEST | rekceBramkarza · mechanika.ts bramkarz | jest |
| Rzut w bok z wyciągnięciem | **CZĘSTO** · 5,6 (obrony odruchowe) [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 43](#pbs) | piasek i trawa łagodzą upadek; parkiet: częściej nogi | JEST / JEST / JEST | siBramkarz.ts · mechanika.ts bramkarz | jest |
| Chwyt na wysokości piersi i brzucha | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 49](#pbs) |  | JEST / JEST / JEST | siBramkarz.ts chwyt | jest |
| Piąstkowanie | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 44](#pbs) | tłok przed bramką | JEST / BRAK / BRAK | siBramkarz.ts skokPoPilke | 2.4.0 |
| Zbicie nad poprzeczkę lub za słupek | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | rekceBramkarza | jest |
| Obrona nogą | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **BRAK LICZBY** | strzał z bliska: na rzut nie ma czasu | JEST / JEST / JEST | mechanika.ts bramkarz (nogi) | jest |
| Szpagat: pięta sunie po podłożu, druga noga zgięta | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **BRAK LICZBY** | tylko gładki parkiet pozwala sunąć piętą | BRAK / UREALNIĆ / BRAK | futsal/mechanika.ts bramkarz (krzyz) | 2.4.0 |
| Rozpostarcie z bliska: ręce i nogi szeroko | **BRAK LICZBY** · (skuteczniejsze niż stanie z 4 m) [SAV](#sav) | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **CZĘSTO** (wg opisu) · [PBS 46](#pbs) |  | BRAK / UREALNIĆ / BRAK | jak wyżej | 2.4.0 |
| Wyjście sam na sam | **CZASEM** · 3,2 [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 46](#pbs) |  | JEST / JEST / JEST | siBramkarz.ts wyjscie | jest |
| Wyjście do dośrodkowania, chwyt nad głową | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 44](#pbs) |  | JEST / BRAK / UREALNIĆ | siBramkarz.ts skokPoPilke | 2.5.0 |
| Obrona piłki skaczącej tuż przed nim | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PBS 49](#pbs) | nierówny piasek | UREALNIĆ / UREALNIĆ / UREALNIĆ | plaza/fizyka.ts, mechanika.ts | 2.5.0 |
| Wyrzut dołem, piłka toczona | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [FUT 16](#fut) | **CZĘSTO** (wg opisu) · [PBS 42](#pbs) |  | JEST / JEST / UREALNIĆ | siBramkarz.ts · si.ts wyrzut | 2.4.0 |
| Wyrzut górą daleko | **CZĘSTO** · 7,2 wszystkie ręką [PAP](#pap) | **CZĘSTO** · (w 49 długich) [FBP](#fbp) | **CZĘSTO** (wg opisu) · [PBS 42](#pbs), [PBS 70](#pbs) | plaża: rzut wprost do przewrotki | UREALNIĆ / JEST / UREALNIĆ | si.ts wyrzut | 2.4.0 |
| Wykop z ręki | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / BRAK / BRAK | typ wykop | 2.5.0 |
| Gra nogami w rozegraniu | **CZĘSTO** (wg opisu) · (52% rzutów od bramki kopie bramkarz) [WC26](#wc26) | **CZĘSTO** (wg opisu) · (rekord 28 zagrań lotnego bramkarza na mecz) [FGR](#fgr) | **CZĘSTO** (wg opisu) · [PBS 47](#pbs) |  | JEST / JEST / JEST | siPilka.ts wprowadzenie · si.ts | jest |
| Pięciu na czterech z lotnym bramkarzem | **NIE WYSTĘPUJE** · (nie ma takiej zmiany) [IFAB 3](#ifab) | **CZĘSTO** (wg opisu) · (użycia +74,5% od 2021, gol w 5,9%) [F5](#f5) | **BRAK LICZBY** | hala: zmiany w locie, mała bramka i krótkie boisko | nie dotyczy / JEST / BRAK | futsal/si.ts lotny, piecNaCztery, kwadrat | 2.6.0 |
| Karny: rzut w wybraną stronę | **CZĘSTO** (wg opisu) · (94%) [KAR](#kar) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | siBramkarz.ts · pomoc.ts zgadujeStrone | jest |
| Karny: zostaje na środku | **CZĘSTO** (wg opisu) · (6%) [KAR](#kar) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | jak wyżej | jest |
| Karny: ruch rąk i nóg na linii przed strzałem | **BRAK LICZBY** · (nie wolno przeszkadzać nieuczciwie) [IFAB 14](#ifab) | **BRAK LICZBY** · [FUT 14](#fut) | **BRAK LICZBY** · [PLA 14](#pla) |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Szybki powrót do bramki po akcji z przodu | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [F5](#f5) | **CZĘSTO** (wg opisu) · [PBS 48](#pbs) |  | UREALNIĆ / JEST / UREALNIĆ | wyjscie · lotny | 2.5.0 |

## Stałe fragmenty

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Wprowadzenie z linii bocznej | **CZĘSTO** · 43,8 ręką [PAP](#pap) | **CZĘSTO** · 99 nogą [YIA](#yia) | **CZĘSTO** (wg opisu) · nogą albo ręką [PLA 15](#pla) | hala: linia blisko, piłka ciągle wychodzi | JEST / UREALNIĆ / JEST | wykonawca, zagranie (dziś hala 25, plaża 60) | 2.4.0 |
| Daleki wyrzut z autu w pole karne | **CZASEM** · 3,4 [PL25](#pl25) | **NIE WYSTĘPUJE** · (aut wykonuje się nogą) [FUT 15](#fut) | **CZĘSTO** (wg opisu) · (17 goli na turnieju) [SF1](#sf1) | przepis | BRAK / nie dotyczy / UREALNIĆ | plaza/si.ts zagranie | 2.4.0 |
| Aut nogą z udawanym podaniem | **NIE WYSTĘPUJE** · (aut ręką) [IFAB 15](#ifab) | **CZĘSTO** (wg opisu) · [PFU 12](#pfu) | **BRAK LICZBY** | 4 sekundy na decyzję | nie dotyczy / BRAK / BRAK |  | 2.4.0 |
| Rzut rożny | **CZĘSTO** · 9,95 [PAP](#pap) | **CZĘSTO** · 27 [YIA](#yia) | **CZĘSTO** · 23,5 [RO2](#ro2) |  | JEST / UREALNIĆ / UREALNIĆ | naWznowienie (dziś hala 15,7, plaża 4,8) | 2.4.0 |
| Rożny krótki | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | zagranieWznowienia | 2.5.0 |
| Rożny górą na dalszy słupek pod woleja | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **CZĘSTO** (wg opisu) · (10 z 16 goli) [SF1](#sf1) |  | UREALNIĆ / BRAK / BRAK |  | 2.4.0 |
| Rożny na bliższy słupek | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [RO1](#ro1) |  | UREALNIĆ / BRAK / BRAK |  | 2.4.0 |
| Rożny z zasłonami i biegami pozornymi | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **CZĘSTO** (wg opisu) · [RO1](#ro1) | krycie indywidualne | BRAK / BRAK / BRAK |  | 2.4.0 |
| Wolny wrzucany w pole karne | **CZASEM** · 4,5 [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / BRAK / BRAK | siPilka.ts zagranieWznowienia | 2.6.0 |
| Wolny bezpośrednio na bramkę | **CZASEM** · 1,1 [PAP](#pap) | **CZĘSTO** (wg opisu) · (wszystkich wolnych 12,6) [YIA](#yia) | **CZĘSTO** · (1,1 gola na mecz) [P2S](#p2s) | plaża: każdy faul to wolny bez muru dla sfaulowanego | JEST / JEST / JEST | planStrzalu | jest |
| Wolny: podbicie i strzał z powietrza | **BRAK LICZBY** · (wolno podbić) [IFAB 13](#ifab) | **BRAK LICZBY** · [FUT 13](#fut) | **CZĘSTO** (wg opisu) · [PLA 13](#pla) |  | BRAK / BRAK / UREALNIĆ | plaza/mechanika.ts podnies | 2.4.0 |
| Dwóch przy piłce, jeden przebiega | **BRAK LICZBY** | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · (udawanie dozwolone) [PLA 13](#pla) |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Kopczyk z piasku pod piłką | **NIE WYSTĘPUJE** · (trawa) [IFAB 13](#ifab) | **NIE WYSTĘPUJE** · (parkiet) [FUT 13](#fut) | **CZĘSTO** (wg opisu) · (wolny, karny, rożny) [PLA 13](#pla), [PLA 14](#pla), [PLA 17](#pla) | nawierzchnia | nie dotyczy / nie dotyczy / UREALNIĆ | plaza/gra.ts ustaw | 2.4.0 |
| Rzut z 10 m od szóstego faulu | **NIE WYSTĘPUJE** | **BRAK LICZBY** · [FUT 13](#fut) | **NIE WYSTĘPUJE** | przepis | nie dotyczy / JEST / nie dotyczy | futsal/gra.ts faul, naWznowienie | jest |
| Rzut karny | **RZADKO** · 0,34 [PAP](#pap) | **BRAK LICZBY** | **CZASEM** · 0,9 [SF1](#sf1) |  | JEST / JEST / JEST | karny · karnyMaly | jest |
| Karny podcięty w środek | **BRAK LICZBY** · (w środek celuje 15%) [KAR](#kar) | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Zwolnienie w rozbiegu (po rozbiegu już nie wolno) | **BRAK LICZBY** · [IFAB 14](#ifab) | **BRAK LICZBY** · [FUT 14](#fut) | **BRAK LICZBY** · [PLA 14](#pla) |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Seria rzutów karnych | **RZADKO** · [IFAB 10](#ifab) | **RZADKO** · [FUT 10](#fut) | **RZADKO** · [PLA 10](#pla) | tylko w pucharach | JEST / JEST / JEST | karnySerii | jest |
| Rzut od bramki nogą | **CZĘSTO** · 16,4 [PAP](#pap) | **NIE WYSTĘPUJE** · (ręką) [FUT 16](#fut) | **NIE WYSTĘPUJE** · (ręką) [PLA 16](#pla) | przepis | JEST / nie dotyczy / nie dotyczy | siPilka.ts wprowadzenie | jest |
| Wznowienie ręką bramkarza | **NIE WYSTĘPUJE** · (nogą) [IFAB 16](#ifab) | **CZĘSTO** · 27 [YIA](#yia) | **CZĘSTO** (wg opisu) · [PBS 39](#pbs), [PLA 16](#pla) | przepis | nie dotyczy / JEST / JEST | si.ts wyrzut | jest |
| Rzut wolny pośredni | **BRAK LICZBY** | **BRAK LICZBY** · [FUT 13](#fut) | **NIE WYSTĘPUJE** · (wszystkie bezpośrednie) [PLA 13](#pla) | przepis | JEST / JEST / nie dotyczy | zagranieWznowienia | jest |
| Rzut sędziowski | **BRAK LICZBY** · [IFAB 8](#ifab) | **BRAK LICZBY** · [FUT 8](#fut) | **BRAK LICZBY** · [PLA 8](#pla) |  | JEST / UREALNIĆ / UREALNIĆ | gra.ts ustaw | 2.5.0 |
| Gra w osłabieniu po wykluczeniu | **RZADKO** · 0,17 czerwonej (do końca) [PAP](#pap) | **CZĘSTO** (wg opisu) · (2 min albo do gola) [FUT 3](#fut) | **CZĘSTO** (wg opisu) · (2 min albo do gola) [PLA 3](#pla) | hala i plaża: drużyna wraca do kompletu | JEST / JEST / JEST | wykluczeni | jest |
| Cztery sekundy na wznowienie, odliczane palcami | **NIE WYSTĘPUJE** · (bramkarz: 8 s) [IFAB 12](#ifab) | **CZĘSTO** (wg opisu) · [FUT 13](#fut), [FUT 15](#fut) | **CZĘSTO** (wg opisu) · [PLA 13](#pla), [PLA 15](#pla) | przepis | nie dotyczy / JEST / JEST | zwleka | jest |
| Przerwa na żądanie drużyny | **NIE WYSTĘPUJE** | **CZĘSTO** (wg opisu) · (1 na połowę) [FUT 7](#fut) | **NIE WYSTĘPUJE** · [PLA 7](#pla) | przepis | nie dotyczy / JEST / nie dotyczy | przerwy.ts czasDruzyny | jest |

## Ruch bez piłki i zachowania

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Wyjście za plecy obrońcy | **CZĘSTO** (wg opisu) · (z tego 4,2 spalone) [PAP](#pap) | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [OST](#ost) |  | JEST / JEST / UREALNIĆ | ruchBezPilki · ruch | 2.4.0 |
| Ruch pozorny przed wyjściem do piłki | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [P25](#p25), [PBS 73](#pbs) |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Zamiana miejsc w ataku (3–1, 4–0) | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [RO1](#ro1) |  | UREALNIĆ / JEST / BRAK | futsal/si.ts miejsceRoli | 2.5.0 |
| Ustawienia 1-3-1, 1-2-2, 1-2-1-1 | **NIE WYSTĘPUJE** | **NIE WYSTĘPUJE** | **CZĘSTO** (wg opisu) · [PBS 92](#pbs), [U12](#u12) | pięciu na piasku | nie dotyczy / nie dotyczy / UREALNIĆ | plaza/si.ts ustawienie (dziś 1-2-1) | 2.4.0 |
| Obiegnięcie kolegi z piłką | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [PBS 76](#pbs) |  | JEST / JEST / BRAK | siBezPilki.ts atak · futsal/si.ts biegnij | 2.5.0 |
| Zasłona: stanięcie na drodze obrońcy bez pchania | **BRAK LICZBY** · (przeszkadzanie karane) [IFAB 12](#ifab) | **CZĘSTO** (wg opisu) · [PFU 13](#pfu) | **CZĘSTO** (wg opisu) · [RO1](#ro1) |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Nabieganie na dalszy słupek | **CZĘSTO** (wg opisu) · [PAP](#pap) (32 dośrodkowania) | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [P25](#p25), [SF1](#sf1) |  | JEST / JEST / UREALNIĆ | wPole · atak | 2.4.0 |
| Kontra | **CZĘSTO** · 25,4 [PAP](#pap) | **CZĘSTO** · 16,6% goli [FBP](#fbp) | **CZĘSTO** · 1,7 gola [SF1](#sf1) |  | JEST / JEST / JEST | kontra | jest |
| Zmiana w trakcie gry | **NIE WYSTĘPUJE** · (w przerwie, 5 zmian) [IFAB 3](#ifab) | **CZĘSTO** (wg opisu) · [FUT 3](#fut) | **CZĘSTO** (wg opisu) · [PLA 3](#pla) | przepis | nie dotyczy / JEST / JEST | futsal/gra.ts · przerwy.ts | jest |
| Pokazywanie ręką, gdzie zagrać | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) (gesty) | **CZĘSTO** (wg opisu) · [P25](#p25) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | obraz/stylRuchu.ts | 2.4.0 |
| Poślizgnięcie | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | mokra trawa; na hali mokra plama | JEST / BRAK / BRAK | gra.ts upadek | 2.5.0 |
| Gra na czas | **RZADKO** · 0,11 ukaranych [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** | hala i plaża: zegar stoi, pilnują 4 s | JEST / JEST / JEST | zwleka | jest |
| Protest u sędziego | **RZADKO** · 0,31 ukaranych [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | JEST / JEST / JEST | przerwy.ts zSedzia | jest |
| Symulowanie faulu | **RZADKO** · 0,06 ukaranych [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.5.0 |
| Wybicie piłki, gdy ktoś leży | **CZASEM** · 1,4 [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | BRAK / BRAK / BRAK |  | 2.4.0 |
| Przepychanka | **RZADKO** · 0,04 ukaranych [PAP](#pap) | **BRAK LICZBY** | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | przerwy.ts | 2.6.0 |
| Przemycie oczu z piasku wodą | **NIE WYSTĘPUJE** · (trawa) | **NIE WYSTĘPUJE** · (parkiet) | **CZĘSTO** (wg opisu) · [PLA 5](#pla) | nawierzchnia | nie dotyczy / nie dotyczy / BRAK |  | 2.4.0 |

## Ruch ciała zawodnika (wspólny dla wszystkich akcji)

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Chód | **CZĘSTO** (wg opisu) · [BLO](#blo) | **CZĘSTO** · 1645 m na zawodnika [FUTS](#futs) | **CZĘSTO** (wg opisu) · [PLAB](#plab) | hala i plaża: krótsze przerwy, zmiany w locie | UREALNIĆ / UREALNIĆ / UREALNIĆ | klipy chodu · obraz/stylRuchu.ts | 2.4.0 |
| Trucht i bieg | **CZĘSTO** (wg opisu) · [BLO](#blo) | **CZĘSTO** · 1322 m samego truchtu [FUTS](#futs) | **CZĘSTO** (wg opisu) · [PLAB](#plab) | piasek: krótszy krok, kolano wyżej, stopa się zapada | UREALNIĆ / UREALNIĆ / UREALNIĆ | klipy · stylRuchu.ts · gra/ruch.ts | 2.4.0 |
| Sprint | **CZĘSTO** (wg opisu) · [BLO](#blo) | **CZĘSTO** · 135 m, ok. 2 sprinty na minutę [FUTS](#futs) | **CZĘSTO** (wg opisu) · [PLAB](#plab) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | jak wyżej | 2.4.0 |
| Zmiana tempa albo kierunku | **CZĘSTO** (wg opisu) · [BLO](#blo) | **CZĘSTO** · co 8–9 s [FUTS2](#futs2) | **CZĘSTO** (wg opisu) · [PLAB](#plab) |  | JEST / JEST / JEST | gra/ruch.ts · pomoc.ts rozpedz | jest |
| Bieg tyłem i krok dostawny | **CZĘSTO** (wg opisu) · [BLO](#blo) | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [PBS 44](#pbs), [PBS 48](#pbs) (krok skrzyżny bramkarza) | obrońca i bramkarz twarzą do piłki | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts twarz · klipy | 2.5.0 |
| Hamowanie z kilkoma krótkimi krokami | **BRAK LICZBY** | **CZĘSTO** · 5 na minutę [FUTS](#futs) | **CZĘSTO** (wg opisu) · [PLAB](#plab) | kołki trzymają, parkiet piszczy, piasek ucieka | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra/ruch.ts | 2.5.0 |
| Wyskok i lądowanie z ugięciem kolan | **CZĘSTO** · 43 pojedynki w powietrzu [PAP](#pap) | **CZĘSTO** · 9 wyskoków na zawodnika [FUTS](#futs) | **CZĘSTO** · 15,3 przewrotek [BK1](#bk1) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts wyskocz | 2.4.0 |
| Upadek po faulu lub zderzeniu | **CZĘSTO** · (z 24,3 fauli) [PAP](#pap) | **CZĘSTO** · (z 12,6 wolnych) [YIA](#yia) | **BRAK LICZBY** | parkiet: od razu podparcie dłonią; piasek: miękko, z rozsypaniem | UREALNIĆ / UREALNIĆ / UREALNIĆ | gra.ts upadek · klipy upadek_faul | 2.5.0 |
| Podniesienie się z ziemi | **CZĘSTO** · (po 11,1 wślizgu i upadkach) [PAP](#pap) | **BRAK LICZBY** | **CZĘSTO** · (po 15,3 przewrotkach) [BK1](#bk1) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | klip wstaje | 2.4.0 |
| Leżenie z bólu | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | przerwy.ts uraz · klip lezy_bol | 2.5.0 |
| Ręce na kolanach albo biodrach, głęboki oddech | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** | rośnie ze zmęczeniem i upałem | UREALNIĆ / UREALNIĆ / UREALNIĆ | obraz/stylRuchu.ts · receNaBiodrach.ts | 2.4.0 |
| Czekanie w miejscu: przenoszenie ciężaru, poprawianie stroju | **CZĘSTO** (wg opisu) · [BLO](#blo) (stanie i chód) | **CZĘSTO** (wg opisu) · [FUTS2](#futs2) (stanie) | **CZĘSTO** (wg opisu) · [PLAB](#plab) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | klipy stania | 2.4.0 |
| Gest do kolegi: wskazanie, klaśnięcie, kciuk | **BRAK LICZBY** | **CZĘSTO** (wg opisu) · [PFU 11](#pfu) | **CZĘSTO** (wg opisu) · [P25](#p25) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | stylRuchu.ts · klipy wola_pilke | 2.4.0 |

## Ludzie przy boisku

| Ruch | 11 na 11 | Futsal | Plaża | Dlaczego | W grze: 11 / futsal / plaża | Gdzie w kodzie | Łatka |
|---|---|---|---|---|---|---|---|
| Trener: stoi, chodzi po strefie, tłumaczy, reaguje | **CZĘSTO** (wg opisu) · [IFAB 1](#ifab) (strefa techniczna) | **CZĘSTO** (wg opisu) · [FUT 1](#fut) | **CZĘSTO** (wg opisu) · [PLA 1](#pla) | przepis wyznacza miejsce | UREALNIĆ / UREALNIĆ / UREALNIĆ | silnik/ludzie.ts pomyslTrenera | 2.4.0 |
| Ławka: siedzenie, zrywanie się, komentowanie | **CZĘSTO** (wg opisu) · [IFAB 3](#ifab) | **CZĘSTO** (wg opisu) · [FUT 3](#fut) | **CZĘSTO** (wg opisu) · [PLA 3](#pla) | hala i plaża: zmiennicy wchodzą co chwilę | UREALNIĆ / UREALNIĆ / UREALNIĆ | ludzie.ts · klipy lawka | 2.4.0 |
| Rozgrzewka rezerwowych | **CZĘSTO** (wg opisu) · [IFAB 3](#ifab) | **CZĘSTO** (wg opisu) · [FUT 3](#fut) | **CZĘSTO** (wg opisu) · [PLA 3](#pla) | 11: za bramką albo przy linii, od 12. minuty w naszej grze | UREALNIĆ / UREALNIĆ / UREALNIĆ | ludzie.ts pomyslRozgrzewki | 2.4.0 |
| Wejście lekarza i fizjoterapeuty | **BRAK LICZBY** · [IFAB 5](#ifab) (na znak sędziego) | **BRAK LICZBY** · [FUT 5](#fut) | **BRAK LICZBY** · [PLA 5](#pla) |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | przerwy.ts uraz · obraz/pomocMedyczna.ts | 2.5.0 |
| Gesty sędziego głównego | **CZĘSTO** · przy każdym z 24,3 fauli i 10 rożnych [PAP](#pap), [IFAB 5](#ifab) | **CZĘSTO** (wg opisu) · [FUT 5](#fut) (dwóch na boisku) | **CZĘSTO** (wg opisu) · [PLA 5](#pla) | znaczenie gestu z przepisów, wykonanie własne | UREALNIĆ / UREALNIĆ / UREALNIĆ | 31 klipów sędziów · aiSedziow3d | 2.4.0 |
| Chorągiewka asystenta | **CZĘSTO** · 43,8 autu i 4,2 spalonego [PAP](#pap), [IFAB 6](#ifab) | **NIE WYSTĘPUJE** · (sędziowie z gwizdkiem przy obu liniach) [FUT 6](#fut) | **NIE WYSTĘPUJE** · [PLA 6](#pla) | przepis | UREALNIĆ / nie dotyczy / nie dotyczy | klipy sędziów | 2.5.0 |
| Trzeci sędzia i stolik: licznik fauli, zegar, przerwy | **NIE WYSTĘPUJE** · (jest techniczny) [IFAB 6](#ifab) | **CZĘSTO** (wg opisu) · [FUT 6](#fut) | **CZĘSTO** (wg opisu) · [PLA 6](#pla) | przepis | nie dotyczy / UREALNIĆ / UREALNIĆ | przerwy.ts · ludzie3d.ts | 2.5.0 |
| Podawanie piłek | **CZĘSTO** · 43,8 autu, 10 rożnych, 16,4 od bramki [PAP](#pap) | **CZĘSTO** (wg opisu) · (99 autów) [YIA](#yia) | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | ludzie.ts pilki | 2.4.0 |
| Operatorzy kamer i fotoreporterzy | **BRAK LICZBY** | **BRAK LICZBY** | **BRAK LICZBY** |  | UREALNIĆ / UREALNIĆ / UREALNIĆ | otoczenie boiska (stałe pozy) | 2.5.0 |
| Wycieranie parkietu | **NIE WYSTĘPUJE** | **BRAK LICZBY** | **NIE WYSTĘPUJE** | tylko parkiet robi się śliski od potu | nie dotyczy / BRAK / nie dotyczy |  | 2.4.0 |
| Równanie piasku przed meczem i w przerwach | **NIE WYSTĘPUJE** | **NIE WYSTĘPUJE** | **BRAK LICZBY** | nawierzchnia | nie dotyczy / nie dotyczy / BRAK |  | 2.4.0 |

## Źródła

- <a id="pap"></a>**PAP** liczenie własne: 1941 meczów (pięć lig 2017/18, MŚ 2018, ME 2016), Pappalardo i in. 2019, dane CC BY 4.0: https://www.nature.com/articles/s41597-019-0247-7
- <a id="ifab"></a>**IFAB** Przepisy Gry IFAB 2026/27 (numer = artykuł): https://www.theifab.com/laws/latest/
- <a id="fut"></a>**FUT** FIFA Futsal Laws of the Game 2025/26 (numer = artykuł): https://the-aiff.com/media/uploads/2025/09/Futsal-Laws-of-the-Game-2025-2026_EN.pdf
- <a id="pla"></a>**PLA** FIFA Beach Soccer Laws of the Game 2024/25 (numer = artykuł): https://the-aiff.com/media/uploads/2024/11/Beach-Soccer-Laws-of-the-Game-2024-25.pdf
- <a id="pbs"></a>**PBS** FIFA Beach Soccer Coaching Manual 2024 (numer = strona): https://fifatrainingcentre.com/media/native/bs-manuals/FIFA_Beach_Soccer_Manual_2024_EN_2.pdf
- <a id="pfu"></a>**PFU** FIFA Futsal Coaching Manual (numer = rozdział): https://fifatrainingcentre.com/media/native/community-area-document/resources/futsal/FIFA_GFD_Futsal_Coaching_Manual_EN.pdf
- <a id="bk1"></a>**BK1** FIFA Training Centre: przewrotki na MŚ plażowych 2024 (16 meczów: 245 prób, 31 celnych, 15 goli, 29 z pierwszej piłki): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/technical-study-group-articles/world-class-bicycle-kicks-at-the-beach-soccer-world-cup.php
- <a id="bk2"></a>**BK2** FIFA Training Centre: bloki przewrotek (trzy rodzaje): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/technical-study-group-articles/the-art-of-defending-bicycle-kick-blocks.php
- <a id="bk3"></a>**BK3** FIFA Training Centre: cały turniej 2024 (32 mecze: 37 goli z przewrotki, 244 próby bloku, skuteczność 50%): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/bicycle-kicks-continue-to-be-an-effective-attacking-weapon.php
- <a id="br"></a>**BR** FIFA Training Centre: bramkarze na MŚ plażowych 2024 (408 strzałów, 11 goli, 40 asyst w 32 meczach): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/goalkeepers-come-to-the-fore-at-record-breaking-beach-soccer-world-cup.php
- <a id="ro1"></a>**RO1** FIFA Training Centre: rożny na bliższy słupek, zasłony i biegi pozorne (plaża 2024): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/targeting-the-near-post-from-attacking-corners.php
- <a id="ro2"></a>**RO2** FIFA Training Centre: obrona rożnych (plaża 2024: 753 rożne, 8 goli): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/defending-corners-and-spain-s-transitions-to-attack.php
- <a id="u12"></a>**U12** FIFA Training Centre: ustawienie 1-2-2 (plaża 2024): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/the-1-2-2-evolved--the-advent-of-narrow-wingers.php
- <a id="ost"></a>**OST** FIFA Training Centre: ostatni obrońca jako napastnik (plaża 2024): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2024/post-tournament-analysis/last-defender-becoming-key-attacker.php
- <a id="sf1"></a>**SF1** FIFA Training Centre: stałe fragmenty na MŚ plażowych 2021 (32 mecze, 302 gole): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2021/set-play-goal-analysis.php
- <a id="p25"></a>**P25** FIFA Training Centre: ruch napastników (plaża 2025): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2025/technical-study-group-articles/forwards-goalscoring-opportunities.php
- <a id="p2s"></a>**P2S** FIFA Training Centre: gole i obrony w fazie grupowej 2025 (24 mecze): https://www.fifatrainingcentre.com/en/game/tournaments/fifa-beach-soccer-world-cup/2025/technical-study-group-articles/goals-and-saves.php
- <a id="f5"></a>**F5** FIFA Training Centre: MŚ w futsalu 2024 w pięciu obserwacjach (52 mecze: 81 strzałów i 6,96 gola na mecz, 35,4% celnych): https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/understanding-fifa-futsal-world-cup-2024-in-5-key-observations.php
- <a id="fbp"></a>**FBP** FIFA Training Centre: MŚ w futsalu 2024, podania i gole wg fazy: https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/performance-blueprint-fifa-futsal-world-cup-2024.php
- <a id="fgr"></a>**FGR** FIFA Training Centre: faza grupowa MŚ w futsalu 2024: https://www.fifatrainingcentre.com/en/game/tournaments/ffwc/2024/group-stage-review.php
- <a id="yia"></a>**YIA** Yiannaki i in. 2020, reprezentacja w turnieju futsalu (wartości jednej drużyny × 2): https://pmc.ncbi.nlm.nih.gov/articles/PMC7249802/
- <a id="esp"></a>**ESP** gole w ligach hiszpańskiej i włoskiej futsalu 2014/15 (2490 goli): https://pmc.ncbi.nlm.nih.gov/articles/PMC8046907/
- <a id="wc18"></a>**WC18** gole na 14 mistrzostwach świata 1966–2018: https://pmc.ncbi.nlm.nih.gov/articles/PMC9846231/
- <a id="pus"></a>**PUS** 43 techniki strzeleckie, nominacje do nagrody Puskása: https://pmc.ncbi.nlm.nih.gov/articles/PMC9394376/
- <a id="wc26"></a>**WC26** FIFA: raport z MŚ 2026: https://inside.fifa.com/media-releases/comprehensive-post-tournament-report-fifa-world-cup-2026
- <a id="pl25"></a>**PL25** Premier League 2025/26: wyrzuty z autu w pole karne i długie podania (Opta): https://www.premierleague.com/en/news/4426039/opta-analyst-on-long-balls-long-throws-key-tactical-trends-spotted-in-2025-26-season
- <a id="sia"></a>**SIA** siatki: najlepsi zawodnicy Premier League 2022/23 mieli po 8 w sezonie: https://www.goal.com/en-au/news/brenden-aaronson-usmnt-most-nutmegged-players-premier-league-2022-23-season/blt4d4c007445aa63f4
- <a id="kar"></a>**KAR** City, University of London: serie karnych na MŚ do 2010 (204 rzuty, 15% w środek; bramkarz rzuca się w 94%): https://www.city.ac.uk/news/2018/july/decision-making-on-the-spot
- <a id="sav"></a>**SAV** arXiv 2202.12259: techniki bramkarza z obrazu TV (rozpostarcie z 4 m o 10% lepsze od stania): https://arxiv.org/abs/2202.12259
- <a id="blo"></a>**BLO** Bloomfield i in. 2007: ruch zawodników Premier League (klasyfikacja ruchów: stanie, chód, trucht, bieg, sprint, bieg tyłem i bokiem, obroty): https://pmc.ncbi.nlm.nih.gov/articles/PMC3778701/
- <a id="futs"></a>**FUTS** Ribeiro i in. 2020: profil ruchu w elitarnym futsalu (progi prędkości; 3750 m, w tym 135 m sprintem; 5 przyspieszeń i 5 hamowań na minutę): https://pmc.ncbi.nlm.nih.gov/articles/PMC7393767/
- <a id="futs2"></a>**FUTS2** Dogramaci i in.: analiza czasu i ruchu w futsalu (zmiana aktywności co 8–9 s): https://opus.lib.uts.edu.au/handle/10453/18628
- <a id="plab"></a>**PLAB** profil ruchu elitarnych zawodników plażowych, 2024 (100 m na minutę, praca do odpoczynku 4:1): https://pmc.ncbi.nlm.nih.gov/articles/PMC11645014/
