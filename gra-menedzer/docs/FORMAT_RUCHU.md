# Format ruchu (2.4.0)

Jeden zapis ruchu dla wszystkich ludzi w meczu: zawodnicy, sędziowie, ławka, służby i trybuny. Ruch nie jest klipem. To liczby w czasie, z których ciało układa się na żywo, więc każde wykonanie może być inne, a pamięć nie rośnie.

Pliki (nie zależą od meczu, można je importować osobno): `public3d/mecz3d-nowy/silnik/ruch/`

| Plik | Co robi |
|---|---|
| `pozy.ts` | język póz: liczby, tory w czasie, dłonie w miejscach, wzrok, drobne ruchy |
| `cialoPoz.ts` | układa kości postaci z pozy; odczytuje pozę, w której ciało jest teraz |
| `skladacz.ts` | losowanie z ziarna, stałe cechy osoby, składanie ruchu z części, odcisk, pamięć bez powtórek |
| `czekanie.ts` | ok. 40 części „czekania” (nogi, tułów, ręce, wzrok): działający przykład |
| `akcjeStudia.ts` | 70 programów ze studia ruchu; z tych samych powstały klipy gry |
| `kroki.ts` | kroki na znany czas: od tego, na czym ktoś stoi, do chwili i miejsca, w którym ma być gotowy |
| `chod.ts` | chód, trucht i bieg bez znanego końca: każda stopa ma swoje miejsce na podłożu |
| `siedzenie.ts` | czekanie na siedząco: ławka, sztab, trybuna |
| `gesty.ts` | gesty górą ciała (sygnały sędziów, machanie, oklaski); nogi prowadzi czekanie albo chód |
| `emocje.ts` | radość, zawód i sceny po meczu; kto i co robi, układa `silnik/emocje/ukladacz.ts` |
| `upadki.ts`, `wstawanie.ts`, `opatrunek.ts` | wślizg, upadek, leżenie, wstawanie z podparciem, opatrywanie na klęczkach |
| `uderzenia.ts`, `dojazd.ts`, `zongl.ts`, `triki.ts`, `rekami.ts`, `bramkarz.ts` | ruch z piłką; z tych plików trybuny nie korzystają |
| `powierzchnia.ts`, `dlonie.ts` | na czym leży dłoń i w co nie może wejść: ciało w stroju, druga ręka |

## Układ i jednostki
Postać stoi w zerze: **x w lewo, y do tyłu (przód to −y), z w górę**. Metry dla człowieka 180 cm, kąty w stopniach. Proporcje osoby uwzględnia układanie ciała.

| Liczby | Znaczenie |
|---|---|
| `px py pz` | przesunięcie miednicy od stania |
| `pyaw ppitch proll` | obrót miednicy: w lewo, w przód, przechył w lewo |
| `s_pitch s_yaw s_roll` | tułów względem miednicy |
| `h_pitch h_yaw h_roll`, `stab` | głowa; `stab` 1 trzyma kierunek w przestrzeni, 0 idzie z tułowiem |
| `L_gx L_gy L_lift` | staw palców stopy na podłożu i uniesienie (to samo z `R_`) |
| `L_pitch L_yaw L_roll` | stopa: pięta w górę, obrót, przechył |
| `L_kp L_kpe` | dokąd patrzy kolano: w bok, w górę |
| `L_w`, `L_bx L_by L_bz` | 1: stopa względem miednicy (lot, siedzenie, leżenie), 0: na podłożu |
| `L_abd L_sw L_tw L_el` | ręka: od uda w górę (52 … −130), do tyłu, obrót, łokieć |
| `L_ik`, `L_hx L_hy L_hz`, `L_ex L_ey L_ez` | dłoń w punkcie i kierunek łokcia |
| `L_bark L_barkp` | bark w górę i do przodu |
| `L_piesc L_wskaz` | pięść, palec wskazujący |

## Ruch
`Ruch` ma długość `T` [s] i:
- **tory**: każda liczba ma własne chwile i przechodzi gładko (splajn bez przestrzeleń, więc postawiona stopa stoi),
- **uchwyty** (`rece.l`, `rece.r`): dłoń trzymana w miejscu. Kotwica: `glowa`, `barki`, `biodra`, `kolano`, `kolanoDrugie`, `ziemia`, `swiat`, `cel` (kolega, piłka, trybuny). Miejsce to [bok, góra, przód]; do tego łokieć, kierunek palców i wnętrza dłoni, kształt dłoni, drganie. Następny uchwyt przejmuje rękę od poprzedniego po łuku,
  - **Dłoń na ciele** (kotwice `tulow`, `czaszka`, `udo`, `reka`): miejsce to [kąt od przodu w stronę tej ręki °, wysokość w spoczynku m, odstęp m], a dla `reka` [0..1 ramię, 1..2 przedramię drugiej ręki, kąt °, odstęp m]. Dłoń leży na stroju tej osoby (z jej budową), wnętrzem do ciała (`grzbiet: true`: grzbietem), palce idą w stronę `palce` i zginają się po powierzchni, kciuk sam szuka miejsca. Przykłady: biodro `[98, 1.10, 0]`, kark `[136, 1.683, 0]`, czoło `[2, 1.815, 0]`, udo nad kolanem `[14, 0.655, 0]`.
  - **Dłoń na drugiej dłoni** (kotwica `dlon`): miejsce to [kąt dookoła niej: 0 grzbiet, 90 od kciuka, 180 wnętrze, −90 od małego palca; miejsce wzdłuż: 0 nadgarstek … 1 kostki, ujemne przed nadgarstkiem; odstęp m], a `skret` to kąt między palcami obu dłoni. Ręka, która leży na drugiej, liczy się po niej. Ramię, przedramię, śródręcze i każdy palec to zmierzone bryły (`silnik/ruch/dlonie.ts`, budowa osoby z jej siatki), sprawdzane w obie strony, więc ręce się dotykają i nie przenikają. Oklaski i rozcieranie dłoni: druga dłoń na wnętrzu pierwszej, falą idzie odstęp albo miejsce; `plasko` zostawia palce w ich kształcie. Kształt `zlozona` jest dla dłoni, którą trzyma druga.
  - Każda ręka omija tułów, głowę, uda i drugą rękę: najpierw obraca się łokieć, potem odsuwa nadgarstek. Nie trzeba o to dbać w części ruchu, ale łokieć (`lok`) warto podać po stronie, po której naprawdę jest.
- **wzrok**: na co patrzy od danej chwili (nazwa punktu albo miejsce),
- **drobne**: oddech i kołysanie,
- **lot**: od odbicia do lądowania miednica leci jak rzucony kamień,
- **dotyki**: chwile kontaktu z piłką i część ciała.

Poza zależy tylko od chwili, więc powtórka i film pokażą to samo.

## Ułożenie ciała
```ts
const cialo = new CialoPoz(rig);                 // rig postaci: korzen i kosci
const w = pustaPoza();
// co klatkę, po mikserze:
cialo.uloz(poza(ruch, t, w), { ruch, t, gdzie: (nazwa, out) => punkt(nazwa, out) });
```
`waga`, `nogi`, `tulow`, `glowa`, `l`, `r` (0..1) mieszają pozę z tym, co policzył mikser: całość albo część ciała. Sama góra ciała na biegnących nogach to `nogi: 0`. `miejsce` trzyma ruch tam, gdzie się zaczął, gdy postać jedzie.

**Wejście bez przeskoku**: `cialo.odczytaj()` zwraca pozę, w której ciało jest teraz. Podaje się ją jako początek następnego ruchu.

**Koszt** (pomiar w Node na komputerze): poza z torów ok. 1 µs, całe ciało ok. 18 µs na osobę. Złożenie 12 s ruchu ok. 0,16 ms. Ruch 12 s ma średnio 168 kluczy.

Dla tłumu z daleka ten sam zapis można wypiec: ułożyć kilkanaście ruchów na jednej niewidocznej postaci, zapisać macierze kości i rysować kopie. Z bliska ta sama osoba przechodzi na układanie na żywo.

## Składanie z części
```ts
export const MACHA: Czesc<Sytuacja> = {
  id: "macha", grupa: "rece", waga: 2, czas: [1, 3],
  kiedy: (c, s) => s.napiecie,                   // 0: teraz nie wolno
  ma: ["rece2"], bez: ["szalik"],                // znaczniki, które się wykluczają
  daj: (k) => { /* dopisuje klucze (k.u.daj) i uchwyty (k.rece) między k.od a k.do */ },
};
const { ruch, uklad, odcisk } = zloz(ziarno, T, CZESCI, ["nogi", "tulow", "rece", "glowa"], cechy(osoba), sytuacja);
```
- **Grupy** idą obok siebie, każda w swoim rytmie. Wykluczenia między grupami załatwiają znaczniki.
- **Ziarno** to napis `osoba|mecz|minuta|numer`. To samo ziarno daje ten sam ruch.
- **Cechy osoby** (`cechy`): tempo, zamach, niepokój, rozkrok, stopy, garb, głowa, barki, łokcie, ulubiona noga i ręka. Stałe dla osoby; zależą od wzrostu, wagi, wieku i temperamentu.
- **Bez powtórek**: `odcisk` to cały ruch z liczbami, `uklad` to same nazwy części po kolei. `BezPowtorek.nowy(osoba, zrob)` daje ruch, którego układu ta osoba jeszcze nie miała.
- Liczby losuje się przy każdym wykonaniu (`k.los.od`, `k.los.kolo`), a szybkość i zamach mnoży przez cechy osoby.

## Sygnały z meczu dla trybun
Silniki trzech dyscyplin zgłaszają te same zdarzenia z chwilą i miejscem: gol, strzał (niecelny, obrona, słupek), faul, kartka, karny, zmiana, kontuzja, wznowienie, koniec okresu, koniec meczu, wejście drużyn. W 2.4.0 dochodzą rodzaj strzału (np. przewrotka) i udany trik. Siła 0..1 liczy się z wyniku, minuty i stawki, tak samo jak dla zawodników (`silnik/emocje`).

## Chód i kroki
`chod.ts` dostaje co klatkę prędkość, kierunek ciała i wzrok; sam dobiera kroki. Dwie rzeczy, o których trzeba pamiętać:
- stopa stojąca nie rusza się z miejsca; gdy druga jest w powietrzu, a pierwsza zostaje dalej niż 54 cm od biodra, następny krok przychodzi wcześniej i jest krótszy,
- dodatki: `kuleje` (boli noga), `schyl` (głowa w dół po pudle), `skan` (rozglądanie się), `pod` (podeszwa na piłce). To liczby przy wywołaniu, nie osobne ruchy.

## Klęczenie i podpory
Noga, na której ktoś klęczy, to `nogaKleczy(strona, tył, bok, droga)` z `pozy.ts`: kolano, piszczel i palce leżą na podłożu. Stopa ustawiona względem miednicy (`w: 1`) obraca się razem z nią, więc klęczący z pochylonym tułowiem wisiałby piszczelem w powietrzu.
Przy wstawaniu dłonie mają podpory (`podpory` w `wstawanie.ts`): na ziemi albo na kolanie, w miejscu, które zależy od sposobu wstawania.
Sprawdzenie liczbami: `node narzedzia/lab.mjs --podparcia --t=…` (wysokość kolan, kostek, palców, miednicy i dłoni) i `--golenie` (kto klęczy z piszczelem w powietrzu).

## Żywe osoby przy boisku
Osoba, której ruch prowadzi silnik, ma w jednej klatce: pozę z czekania, siedzenia albo sceny (`silnik/obraz/warstwaPoz.ts`: `stoiObok`, `ruchZPoz`, `obokZPoz`), gest górą ciała (`gestZPoz`), twarz i oczy (`silnik/obraz/twarze3d.ts`: `zyjTwarz`) i stopy na podłożu. Ławki, trenerzy, służby z bliska i podający piłki korzystają z tej samej drogi co piłkarze. Osoba, która potem wchodzi na boisko (hala, plaża), zostaje tą samą postacią.

## Jeden poziom jakości
Nowe i dotychczasowe ruchy mają wyglądać tak samo dobrze:
- każdy ruch prowadzi stopy, kolana, miednicę, tułów, barki, głowę, wzrok i dłonie z palcami; żadna część ciała nie zostaje sztywna,
- postawiona stopa nie jedzie i nie wchodzi pod podłoże; dłoń leży na ciele, a nie w ciele,
- start z pozy, w której osoba jest, i koniec w pozie, z której może iść dalej,
- ruch z ciężarem: ugięcie przed wyskokiem, lot po paraboli, amortyzacja przy lądowaniu,
- przed oddaniem: nowy i stary ruch obok siebie, klatka po klatce. Jeśli widać, który jest starszy, ruch wraca do poprawki.

## Zajęte ręce

Część, która sama prowadzi dłonie (na kolanach, rozciąganie, gotowość), ma `ma: ["zajeteRece"]` i `bez: ["rece"]`; zwykłe części rąk mają odwrotnie, więc nie wejdą jednocześnie. `k.dolu(...)` schodzi całym ciałem niżej, dokładając się do tego, co robią nogi.

## Próby

- **Przenikanie** (`node narzedzia/lab.mjs --przenikanie`): na siatkach postaci mierzy, jak głęboko dłoń i przedramię wchodzą w koszulkę, spodenki i głowę. Pięć sylwetek, wszystkie części rąk, próg 6 mm. To samo na prawdziwej postaci w stroju z gry: `arkusz-ruchu.mjs --przenikanie --osoba=…`.
- **Dotyk dwóch rąk** (`node narzedzia/lab.mjs --dlonie`): założone ręce, dłoń w dłoni, oklaski, rozcieranie, chwyt nadgarstka. Mierzy, jak głęboko jedna ręka jest w drugiej. Próg 6 mm.
- **Podgląd bez przeglądarki** (`node narzedzia/lab.mjs --plik=k.jpg …`): postać z modelu gry liczona w samym Node, ok. 0,1 s na kadr i ok. 200 MB. Do szybkiego oglądania; do przyjęcia ruchu potrzebny jest arkusz z prawdziwego meczu.
- **Scena meczu bez przeglądarki** (`node narzedzia/scena-node.mjs --dys=… --co=…`): zawodnicy, sędziowie, ławki i rekwizyty z prawdziwego silnika w samym Node. `--slizg` wypisuje, ile jadą postawione stopy.
- **Częstości** (`node narzedzia/test-dyscyplin.mjs --gra=plaza --cele`): ile czego wypada na mecz obok liczb z prawdziwych meczów.
- **Prawdziwe postacie**: `arkusz-ruchu.mjs --osoba=… --stroj=11|futsal|plaza` (kilkanaście sekund) i `pracownia.mjs` (otwarty mecz, do którego wkłada się nowe ruchy bez budowania).
```
node narzedzia/test-ruchu.mjs                 # zgodność z klipami studia, odczyt pozy, 10 000 złożonych ruchów, koszt
node narzedzia/arkusz-ruchu.mjs --plik=k.jpg czesc:biodra czekanie:trener:7
node narzedzia/arkusz-ruchu.mjs --film=k.mp4 czekanie:kibic:3
```
Stan z 1.01.2027: ruch liczony na żywo różni się od klipu studia średnio o 0,8 cm, a poza odczytana i ułożona z powrotem o 0,3 cm. W 10 000 złożonych czekań 400 osób nie ma ani jednego takiego samego odcisku i ani jednego takiego samego układu części.

Podgląd kilku części (sama postać z modelu gry, bez stroju klubu): `docs/zrzuty/mecz3d-silnik2/format-ruchu-czekanie.jpg`.

## Podział
- **Silnik meczu**: język, układanie ciała, składacz, ruch ludzi na boisku i przy linii, sygnały.
- **Trybuny**: własne części (siedzenie, wstawanie, skakanie, szalik, flaga, oklaski w rzędach, fala) w osobnym pliku z tym samym typem `Czesc`, wypiekanie tłumu, rozkład zachowań w sektorach.
- Nowe liczby w języku póz dodaje się tylko w `pozy.ts` i `cialoPoz.ts`, żeby zapis został jeden.

## Ruch dla tkaniny (UBR1)

Każda osoba, która jest pełną postacią (zawodnik, bramkarz, sędzia, trener, sztab, ławka, medyk, podający, służby), ma raz na klatkę policzony wspólny opis ruchu. Ubranie nie musi niczego zgadywać z pozycji: bierze gotowe liczby.

- Gdzie: `p.g.userData.ruchTkaniny` (typ `RuchTkaniny` w `silnik/obraz/ruchStroju.ts`, odczyt także przez `ruchTkaniny(p.g)`). To jeden obiekt na osobę, który tylko zmienia wartości, więc można go trzymać w uniformach.
- Kiedy: `krokStroju(p)` woła `policzPoze` przed ułożeniem kości. Źródłem są położenia kości, więc każdy nowy ruch (trik, przewrotka, cieszynka, klęczenie przy rannym) ma opis bez dodatkowej pracy.
- Układ: osoby. `x` w lewo, `y` w górę, `z` do przodu.

| pole | co to | jednostka |
|---|---|---|
| `v` | prędkość ciała; w pionie prędkość bioder | m/s |
| `a` | przyspieszenie, wygładzone | m/s² |
| `wiatr` | wiatr odczuwany: wiatr na boisku z podmuchami minus własny ruch | m/s |
| `obrot` | obrót całego ciała | rad/s |
| `skret`, `vSkret` | barki względem bioder i szybkość tego skrętu | rad, rad/s |
| `lot` | w powietrzu: 1 po wybiciu, −1 tuż przed ziemią; na ziemi 0 | −1..1 |
| `ladowanie` | uderzenie o ziemię, gaśnie w ok. 0,3 s | 0..1 |
| `rece`, `pochyl`, `mokro` | ręce w górze, pochylenie tułowia, mokry materiał | 0..1 |

Wiatr: `silnik/ruch/wiatr.ts` (`WIATR`, `podmuch(t, faza)`). Plaża bierze ten sam wiatr, który niesie piłkę, trawa z pogody meczu, w hali jest zero. Ten sam `WIATR` nadaje się do chorągiewek, siatek i banerów.

Koszulka i spodenki zawodników używają tego opisu już teraz (`GORA`, `DOL` w tym samym pliku): dół zostaje w tyle przy starcie, unosi się przy opadaniu, siada po lądowaniu, odstaje przy obrocie i faluje na wietrze.
