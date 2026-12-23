# Przepisy Gry IFAB w logice meczu (P1–P4)

Jeden moduł dla obu silników: `engine/mecz.ts` (mecz symulowany — MS, ZS) i `engine/meczNaZywo.ts` (mecz grany / oglądany /
mecz tła liczony minutą — MG, ZG). Losowanie tylko haszem z klucza meczu: strumień `Math.random` obu silników i wynik meczu
symulowanego bez zmian. Zdarzenia minut mają w obu silnikach TEN SAM klucz (`kluczMinuty`: para, sezon, kolejka, połowa, minuta),
więc ten sam mecz ma w MS i MG te same zdarzenia minut. Wpisy trafiają do `Wynik.zdarzenia` jako `typ: "przepis"`
(relacja meczu w obu karierach); w meczu na żywo także do komentarza. Szybki model tła (`zZdarzeniami: false`) nie zapisuje
zdarzeń w ogóle — nie dotyczy (zdarzenia przepisów nie zmieniają wyniku).

## Organ i przepisy (sprawdzone w KROKU 0)

Organ: **IFAB (International Football Association Board), Przepisy Gry 2026/27** (wydanie bieżące na theifab.com;
w Polsce publikowane przez PZPN jako „Przepisy Gry”). W UI nie pokazujemy źródeł.

* **Przepis 8.2 — rzut sędziowski.** Piłka w polu karnym → rzut sędziowski dla bramkarza drużyny broniącej w jej polu karnym;
  w innym miejscu → dla jednego zawodnika drużyny, która ostatnia dotknęła piłki. Wszyscy pozostali zawodnicy (obu drużyn)
  co najmniej 4 m od piłki, dopóki nie jest w grze; piłka w grze, gdy dotknie podłoża. Bramka z rzutu sędziowskiego tylko po
  dotknięciu przez co najmniej dwóch zawodników. Sytuacje w grze: przerwa z powodu urazu bez przewinienia (Przepis 5),
  piłka trafiła sędziego i zmieniła posiadanie / zaczęła obiecujący atak / wpadła do bramki (Przepis 9.2), ingerencja z zewnątrz
  (druga piłka), uszkodzona piłka (Przepis 2).
* **Przepis 14 — rzut karny.** Bramkarz na linii bramkowej (co najmniej część jednej stopy na linii / w jej linii / za nią)
  do kopnięcia; pozostali co najmniej 9,15 m od punktu karnego. Naruszenia przed wprowadzeniem piłki do gry (14.2):
  * strzelec lub partner: gol → **powtórka**; brak gola → **rzut wolny pośredni** dla obrońców;
  * wyjątki — rzut wolny pośredni bez względu na wynik: niedozwolony zwód po zakończeniu rozbiegu (+ napomnienie strzelca),
    kopnięcie do tyłu, wykonanie przez niewłaściwego zawodnika;
  * bramkarz lub jego partner: gol → **gol uznany**; obrona → **powtórka**; piłka obok bramki / od słupka — powtórka tylko,
    gdy naruszenie bramkarza wyraźnie wpłynęło na strzelca; bramkarz: ostrzeżenie za pierwsze, napomnienie za kolejne;
  * zawodnicy obu drużyn → **powtórka** (chyba że jeden popełnił poważniejsze przewinienie, np. zwód);
  * przypadkowe podwójne dotknięcie (obiema stopami jednocześnie, odbicie od nogi zakrocznej): gol → **powtórka**,
    brak gola → **rzut wolny pośredni** (zmiana obowiązuje w bieżącym wydaniu przepisów).
* **Przepisy 12.2 i 13 — rzut wolny pośredni.** Gra w niebezpieczny sposób; przeszkadzanie w poruszaniu się rywala bez kontaktu;
  bramkarz w swoim polu karnym: ponowne dotknięcie ręką po wypuszczeniu piłki, zanim dotknie jej inny zawodnik; dotknięcie ręką
  piłki celowo zagranej nogą przez partnera; dotknięcie ręką piłki bezpośrednio z wrzutu partnera. Przepis 13.2: rzut wolny
  pośredni wbity bezpośrednio do bramki rywala → rzut od bramki. (Trzymanie piłki przez bramkarza ponad 8 sekund → rzut
  rożny — Przepis 12.3, obsłużone wcześniej w `meczNaZywo.ts`.)
* **Przepis 15 — wrzut.** Bramki nie można zdobyć bezpośrednio z wrzutu: piłka w bramce rywala → rzut od bramki;
  w bramce wrzucającego → rzut rożny. **Przepis 16 — rzut od bramki**: piłka bezpośrednio do własnej bramki → rzut rożny.

## Częstotliwości — model gry (brak wiarygodnych statystyk ligowych; wartości konserwatywne)

| Zdarzenie | Na mecz / szansa |
|---|---|
| rzut sędziowski (sędzia trafiony, druga piłka, uszkodzona piłka) | 0,25 / mecz |
| rzut sędziowski po urazie bez przewinienia | 35% urazów meczowych (20% z nich — w polu karnym, dla bramkarza) |
| wolny pośredni: gra niebezpieczna / przeszkadzanie bez kontaktu | 0,45 / 0,20 na mecz |
| wolny pośredni: bramkarz — podanie nogą od partnera / z wrzutu / ponowne dotknięcie | 0,03 / 0,01 / 0,01 na mecz |
| strzał z wolnego pośredniego wprost do bramki (nieuznany) | 2% (12% dla pośrednich w polu karnym) |
| wrzut wprost do bramki rywala / własnej; rzut od bramki do własnej | 0,005 / 0,001 / 0,0005 na mecz |
| karny: bramkarz wcześniej z linii (ukarane) | 2% kopnięć (4% z VAR) |
| karny: wbiegnięcie obrońcy / atakującego / obu | 1% / 1% / 0,2% |
| karny: przypadkowe podwójne dotknięcie / niedozwolony zwód | 0,2% / 0,2% |

Mecz symulowany zna tylko gole z planu (bez niewykorzystanych karnych), dlatego przebieg karnego losuje warunkowo
(`przebiegKarnegoZWynikiem`: odrzucanie z tego samego modelu), a obok wykorzystanego karnego dokłada z hasza karny
niewykorzystany w proporcji modelu meczu na żywo (0,24 : 0,76). Kartki z procedury (zwód, kolejne wyjście bramkarza) liczą się
jak każda żółta w obu silnikach.

# P13–P14 i P8 — przepisy 2026/27 po sytuacjach meczu i powody kartek (`sytuacje.ts`)

## Przepisy (sprawdzone w KROKU 0 — IFAB, Przepisy Gry 2026/27)

* **Przepis 5.3** — zawodnik opatrywany / oceniany na boisku schodzi i wraca dopiero minutę po wznowieniu gry (czas biegnie);
  wyjątki: bramkarz, uraz po przewinieniu ukaranym kartką (żółtą lub czerwoną).
* **Przepisy 15.2 / 16.2** — przy grze na czas sędzia odlicza 5 s; wrzut nie wykonany → wrzut dla rywala, rzut od bramki
  nie wykonany → rzut rożny dla rywala.
* **Przepis 12** — bramkarz kontrolujący piłkę rękami w swoim polu karnym dłużej niż 8 s → rzut rożny dla rywala (sędzia
  pokazuje ręką ostatnie 5 s); kartka dopiero przy powtarzaniu.
* **Przepis 12 — sankcje dyscyplinarne (w wydaniu 2026/27 punkt 12.4).** Napomnienie: opóźnianie wznowienia gry, dyskusje
  słowem lub gestem, wejście / powrót / zejście z boiska bez zgody sędziego, niezachowanie wymaganej odległości przy wznowieniu,
  uporczywe przewinienia, niesportowe zachowanie (symulowanie, przewinienie nierozważne, zagranie ręką / faul przerywający
  obiecującą akcję, rozpraszanie rywala okrzykiem, zdjęcie koszulki lub zakrycie głowy przy celebracji gola), wejście do strefy
  przeglądu VAR, nadużywanie gestu „VAR”. Wykluczenie: pozbawienie bramki lub realnej szansy na bramkę (DOGSO — także ręką),
  poważny rażący faul, gryzienie lub plucie, gwałtowne zachowanie, obraźliwe / obelżywe słowa lub gesty, druga żółta,
  wejście do pomieszczenia operatorów VAR.

## Powiązanie z sytuacją (oba silniki, ten sam model)

| Przepis | Mecz na żywo / tło (`meczNaZywo.ts`) | Mecz symulowany (`mecz.ts`) |
|---|---|---|
| 5.3 | po faulu z tej minuty (także kartka za faul = wyjątek) | po faulach ze statystyk meczu i kartkach za faul |
| 5 s | koniec poprzedniej akcji: aut → wrzut, strzał obok → rzut od bramki; drużyna prowadzi albo ≥ 80. min | wrzuty z hasza minuty, rzuty od bramki po strzałach niecelnych rywala; wynik w tej minucie z planu goli |
| 8 s | obrona bramkarza (piłka w rękach); prowadzenie, decyzje bramkarza | obrony bramkarza ze statystyk; jak obok |
| kartki | powód z listy (waga, prowadzenie w końcówce → więcej gry na czas); koszulka — po golu | ten sam powód z listy; czerwona — powód zgodny z wymiarem kary |

Prawdopodobieństwo na sytuację = cel na mecz / liczba takich sytuacji w danym silniku (`SYTUACJE_NA_MECZ`, pomiar 500 meczów
Ekstraklasy; dla wrzutu i bramkarza w meczu symulowanym mianownik skalibrowany), więc częstość zdarzeń jest ta sama w obu
silnikach (sekcja parytetu 74). Cele na mecz — model gry (brak oficjalnych statystyk): Law 5.3 0,55, 5 s przy wrzucie 0,22
i przy rzucie od bramki 0,14, 8 s 0,11 (przed warunkami). Wagi powodów kartek — model gry; wykluczenia ważone jak rozkład
kar meczu symulowanego (1 mecz 24,5%, 2 mecze 45,5%, rażące 30%). Koszulka przy celebracji — 2% goli (bez samobójów).
Szybki model tła bez zdarzeń (`zZdarzeniami: false`) nie zapisuje powodów ani zdarzeń (skrócony zapis zna tylko gole, kartki i urazy).

# P43 / P107 / P146 — ziarno losowania meczu

Cała ścieżka meczu losuje z generatora meczu (`losuj.ts`: `rnd`, `zZiarnem`, mulberry32). Ziarno nowego meczu:
para, sezon, kolejka i numer meczu w świecie (`StanGry.licznikMeczow`, w zapisie) — mecz symulowany (`zagrajMecz`) i na żywo
(`rozpocznijMeczNaZywo`). Stan generatora meczu na żywo jest w `MeczLive.rng` i aktualizuje się w każdej akcji zmieniającej
mecz (minuta, zmiany, taktyka, okrzyki, mowa, decyzje zawodnika, karne), więc zapis w trakcie meczu → wczytanie daje
identyczny dalszy przebieg. Stare zapisy bez `rng` — ziarno z pary, połowy, minuty i wyniku. Poza meczem `rnd` = `Math.random`.
Mecze hali i plaży losują już z hasza pary i kolejki (`futsalPlaza/liga.ts`, `losFP`). Test statyczny i dynamiczny — sekcja 74.

# P19 + P20 — protokół VAR i gdzie VAR jest (`var.ts`)

Organ: IFAB, Przepisy Gry — „Video Assistant Referee (VAR) protocol” i Przepis 7.3 (czas sprawdzeń i przeglądów doliczany).
VAR pomaga **tylko przy oczywistym i ewidentnym błędzie** (albo poważnym niezauważonym zdarzeniu), w **4 kategoriach**: gol / brak
gola, rzut karny / brak karnego, bezpośrednia czerwona kartka (także ewidentnie błędna druga żółta — 2026/27), pomyłka co do
tożsamości. VAR sprawdza każdą taką sytuację (ciche sprawdzenie); przegląd zarządza sędzia: **przy monitorze (OFR)** przy
decyzjach subiektywnych (ręka, ingerencja przy spalonym, faul, DOGSO, brutalność, druga żółta), **na podstawie informacji z wozu**
przy faktach (pozycja spalonego, piłka poza grą, miejsce przewinienia, tożsamość). Bez błędu — decyzja boiskowa zostaje.

| Sytuacja (oba silniki) | Częstość | Przegląd | Doliczone |
|---|---|---|---|
| gol z akcji anulowany | 0,07 goli z VAR (symulowany: 0,07/0,93 na uznany) | spalony — z wozu; ręka, faul, ingerencja — OFR | 1 / 2 min |
| sprawdzenie uznanego gola z akcji | 0,25 goli | — | 0,5 min |
| karny po interwencji VAR | 0,28 karnych | OFR | 2 min |
| druga żółta anulowana | 0,06 drugich żółtych | OFR | 2 min |
| bezpośrednia czerwona po przeglądzie | 0,25 bezpośrednich czerwonych | OFR | 2 min |
| pomyłka tożsamości | 0,02 żółtych | z wozu | 0,5 min |

Częstości i czasy — model gry (IFAB nie podaje czasu: „dokładność ważniejsza niż szybkość”). Losowanie haszem z klucza meczu.

**Gdzie VAR jest** (`varWMeczu`, jedna tabela dla 4 karier, z tabel obsady `generatorSedziow`):
- liga: Ekstraklasa i I liga — tak, od II ligi w dół — nie (Konwencja Sędziowska PZPN, zał. 6; Regulamin 1., 2. i 3. Ligi
  2025/26: VAR lub VAR Light „może być wykorzystywany”, mecze wyznacza DRK PZPN; Podręcznik Licencyjny ESA 2026/27 I.66 bis);
- STS Puchar Polski: od 1/32 finału i w Superpucharze, runda wstępna — nie (Konwencja zał. 6; Regulamin PP 2025/26 pkt 15.4);
  puchary ZPN — nie;
- UEFA (uefa.com, cykl 2024–27): Liga Mistrzów — wszystkie rundy, Liga Europy — od I rundy eliminacji, Liga Konferencji — od
  rundy play-off;
- reprezentacje: mecze o punkty kadry A i turnieje finałowe U-21/U-20; towarzyskie i sparingi — nie.

Mecz na żywo dostaje rozgrywki (`m.puchar`) po starcie — pierwsza minuta przelicza VAR. Mecz symulowany: `opcje.rozgrywki`.

# P108 — przepisy w relacjach i raportach wszystkich 4 karier (`raport.ts`)

Relacja meczu (wspólna dla menedżera i zawodnika: `ui/mecz/Relacja.tsx`) pokazuje wpisy przepisów (`przepis`), protokół VAR
(`var`) i powody kartek (Przepis 12). Raport dnia po „Dalej” — menedżer (liga, puchar, UEFA: `engine/dzien.ts`) i zawodnik
(`karieraZawodnika/dzien.ts`, z protokołu meczu) — dostaje te same wpisy z `wpisyPrzepisowMeczu`: 📐 przepisy gry, ⚖ powody
kartek, 📺 VAR (sprawdzenia, przeglądy przy monitorze i z wozu, zmienione decyzje). Mecz rozegrany na żywo trafia do raportu
przez `meczZeScenariusza` (te same typy zdarzeń co mecz symulowany).

# Doliczony czas (Przepis 7.3) — `doliczony.ts`

Jedna tabela minut za zdarzenie (model gry) dla obu silników: gol 0,6, zmiana 0,4 (w przerwie 0), uraz 1, żółta 0,15 (gra na
czas 0,5), czerwona 0,5, opieka / krew 0,5, powtórka karnego 0,5, VAR wg protokołu (sprawdzenie 0,5, z wozu 1, OFR 2).
Ogłoszenie: suma + zaokrąglenie 0,3–1,2 min, 1–10 min. Na żywo — `dolicz()` w chwili zdarzenia (plus incydenty kibiców i
schłodzenie); symulowany — z protokołu zdarzeń (`minutyZZdarzen`), wstępnie przed przepisami 2026/27, ostatecznie po nich.
Plan zmian trenera AI (`silnikSymulacja/planZmian.ts`) — ta sama liczba zmian w obu silnikach; mecz tła na żywo stosuje
przepisy zmian ligi TEGO meczu (nie ligi gracza). Pomiar (sekcja 74, 60 meczów): Ekstraklasa II poł. 6,2 / 6,2 min,
IV liga 6,3 / 6,5; zmiany 8,2 / 7,7.

# P114 i P52 — te same skutki decyzji i ten sam rozkład w każdym trybie

P114: formacja, pressing, nastawienie i tempo działają przez `taktyka.ts: efektTaktyki` w obu silnikach; zmiany trenera AI —
wspólny plan. Pomiar 80 meczów na ustawienie (Ekstraklasa, względem 4-4-2): ofensywa + wysoki pressing — symulowany +0,85:+0,30,
na żywo +0,79:+0,24; obrona + niski pressing — −0,01:−0,58 / −0,23:−0,63. Więcej zmian AI na żywo podniosło gole o ~4,5%
(A/B, 400 meczów, szczeble 1, 2, 5) — `modelWyniku.NA_ZYWO.korekta` ×0,958; normy goli symulatora bez zmian (2,72 / 3,15).
P52: szybki model tła, mecz gracza symulowany i tło na żywo — gole, wygrane gospodarzy, kartki; bezpośrednie czerwone na
żywo wyrównane do meczu symulowanego (`kartkiNaZywo.czerwonaNaMinute` 0,0003 → 0,00052: Ekstraklasa 0,25 / 0,25 na mecz).

# 2.1.19 — szczeble, fazy gry (P29), plan trenera AI (P33), decyzje wobec sędziego (P109)

Szczeble: `modelWyniku.NA_ZYWO.korekta` (III liga ×1,065, V liga ×1,085, klasa A ×0,975) — symulator sezonów (4 sezony
szybkie / 3 na żywo, wszystkie szczeble): różnica goli ≤ 0,13 na każdym szczeblu, normy ✓. Druga żółta na żywo:
`kartkiNaZywo.ostroznoscSzczebla` (waga ukaranego zawodnika przy kolejnym napomnieniu, rośnie w niższych ligach, gdzie żółtych
jest mniej) — pomiar 300 meczów na szczebel. Uwaga: zerowanie kondycji/kartek w testach par daje sztuczną różnicę ~0,3 gola w
niższych ligach; przy stanie zawodników jak w sezonie (kopia i przywrócenie) różnica znika (IV liga 3,19 / 3,08).
P29: `ksztaltZPilka`, `ksztaltBezPilki` (od licencji A / analityka), `poStracie` + istniejące `przejscie` — w `efektTaktyki`.
P33: `karuzelaTrenerska/planMeczu.ts` — korekta zrównoważonego nastawienia AI (dom/wyjazd z terminarza, forma rywala z wyników
ligi, ryzyko trenera rywala); jedno źródło (`nastawienieKlubuAI`) dla ligi, meczu na żywo, tła i pucharu; A/B 3300 meczów:
gole 2,878 / 2,880. P109 (Przepis 12): symulowanie = napomnienie (VAR odwołuje karnego), okazywanie dezaprobaty słowem lub
gestem = napomnienie, rozmawia kapitan (lub wyznaczony, gdy kapitanem jest bramkarz — `przepisyGry2026.tylkoKapitanObowiazuje`),
surowość z profilu sędziego (`sedziaNaZywo`). Losowanie z ziarna meczu (`zZiarnem`); AI (kariera symulowana) nie symuluje i nie
protestuje.

## 2.1.20 — pozostałe przepisy z listy 150 (P5–P18) i sędziowie (P21, P22)

Jeden silnik dla meczu symulowanego (`mecz.ts`) i na żywo (`meczNaZywo.ts`), więc 4 kariery (MS, MG, ZS, ZG) dostają te same wpisy.
Zdarzenia liczone z hasza meczu / ziarna meczu; strumień losowania wyniku się nie zmienia (kody minut dopisane na KOŃCU `NA_MECZ`).

* **P5 (Przepis 10.3)** — `przebieg.wyrownajWykonawcow`: drużyna z większą liczbą zawodników zmniejsza liczbę wykonawców; bramkarz
  zostaje (odpadają najsłabsi z pola). `rozstrzygniecie.seriaKarnych` losuje przez `rnd`, w pucharze z ziarna meczu (`zZiarnem`).
* **P6 (Przepis 5.3)** — kod `korzyscPowrot` (korzyść nie nastąpiła → powrót do przewinienia); `sytuacje.kartkaPoKorzysci`: część
  żółtych za faul pokazana przy najbliższej przerwie (skala: profil sędziego `korzysc`).
* **P7 (Przepisy 5 i 12)** — `sztab.ts`: kartki trenera / asystenta z tego samego generatora strefy technicznej
  (`generatorUbioru.zdarzenieStrefy`) w obu silnikach; wpis do protokołu (relacja).
* **P9 (Przepis 12)** — kody `rekaObrys` / `rekaNaturalna`; `sytuacje.kartkaPrzyKarnym`: ręka SPA → żółta, DOGSO ręką → czerwona,
  DOGSO przy próbie gry piłką → żółta, bez próby (trzymanie, pchnięcie) → czerwona. Średnia czerwonych przy karnych bez zmian (model).
* **P10 (Przepis 11)** — kody `spalonyBramkarz` (przeszkadzanie bramkarzowi), `spalonyCelowe` (celowe zagranie obrońcy),
  `spalonyStaly` (brak spalonego z wrzutu, rożnego, rzutu od bramki).
* **P11 (Przepis 7.3)** — `przebieg.tekstDoliczonego`: tablica sędziego technicznego tam, gdzie jest w obsadzie
  (`generatorSedziow/zasady.skladObsady`), niżej sygnalizuje sędzia główny; wpis w protokole obu silników.
* **P12** — `przebieg.chlodzenieMeczu`: ten sam warunek (upał ≥ 32°C) i ta sama długość (`generatorUbioru.przerwaNaSchlodzenie`)
  w obu silnikach; czas doliczany (`doliczony.minutyZZdarzen`).
* **P15** — `przebieg.ocenaGlowySym`: zderzenie głowami z oceną przy linii w meczu symulowanym (częstość i powroty jak na żywo,
  2,5 min doliczone); zmiany poza limitem nadal tylko tam, gdzie organizator przyjął protokół (`lista2Reszta.PROTOKOL_WSTRZASNIEN`).
* **P16 (Przepis 1)** — `przebieg.kontrolaBoiska`: wpis kontroli boiska przed meczem wg warunków dnia (bez przekładania meczu).
* **P17 (Przepis 3.9 / 12)** — kody `osobaZZewnatrz` (rzut sędziowski) i `wejscieBezZgody` (żółta + rzut wolny pośredni).
* **P18** — `raport.numerPrzepisu`: numer przepisu przy każdym wpisie (relacja `ui/mecz/Relacja.tsx`, raport dnia).
* **P21** — `sedziaDoSymulacji` zwraca też `faule` i `korzysc` (jak `sedziaNaZywo`); mecz symulowany liczy z nich faule i korzyść.
* **P22** — `Wynik.sedzia.klubowi`: w klasach A–C, gdy kolegium deleguje samego sędziego, relacja pokazuje asystentów klubowych.

## 2.1.22 — domknięcie luk 2.1.20

* **P17 / Przepis 12.3** — `mecz.ts: kartkaProcedury` (napomnienia proceduralne meczu symulowanego): zawodnik już wykluczony nie
  dostaje kartki; druga żółta w meczu → czerwona („druga żółta — pauza 1 kol.”, pauza +1, kara jak za czerwoną), jak `dajKartke` na żywo.
* **P15** — podejrzenie wstrząśnienia w meczu symulowanym (`przebieg.ocenaGlowySym`, `wraca = false`) nadaje prawdziwy uraz
  „wstrząśnienie mózgu” przez `urazy.nadajUraz` (7–15 dni z hasza meczu — ten sam zakres co `lista2Reszta/naZywo`; fazy powrotu
  do gry z modelu urazów, bez zmian w module zdrowia). `doliczony.minutyZZdarzen` nie liczy tej kontuzji drugi raz (2,5 min za ocenę).
* Kalibracja na żywo II liga: `modelWyniku.NA_ZYWO.korekta[2]` 0,814 → 0,835 (symulator, 8 sezonów: 2,75 gola/mecz, norma 2,6–3,0).
  Szybki model bez zmian (korekta działa tylko w meczu minutowym).

## 2.1.25 — kształt wyników, atut boiska per szczebel, ławka ZPN

* **Dane — KROK 0**: wyniki sezonu 2024/25 — Ekstraklasa 306 meczów (ekstraklasa.org, terminarz kolejek 1–34, oficjalne: 843 gole,
  gospodarze 44,8% / remisy 25,2% / goście 30,1%, 0:0 5,9%, 5+ 14,7%, wariancja/średnia 1,05, gosp:gość 1,27 — wynik zgodny 1:1
  z 90minut.pl) i publiczne strony wyników 90minut.pl (1 zapytanie / 1,5 s, brak robots.txt): I liga 306, II liga 306 (2,79 gola
  — pełny sezon), III liga 4 grupy 1224 (3,10), IV liga 1566 (3,46), okręgowa 3539 (4,30), klasa A 2759 (4,65), klasa B 2219
  (5,45) meczów z 6 ZPN (śląski, wielkopolski, mazowiecki, dolnośląski, łódzki, pomorski). Klasa C — 104 mecze (luka).
* **Kształt (oba silniki, jeden mechanizm)**: `modelWyniku.SZCZEBLE[].rozrzut` — wspólny log-normalny czynnik meczu w
  `kontekstMeczu` (ten sam kontekst bierze mecz symulowany i na żywo), od okręgowej w dół 0,2 / 0,22 / 0,31 / 0,31: wariancja/średnia
  liczby goli wg parametru k rozkładu ujemnego dwumianowego z danych (k = 14,8 / 12,9 / 9,1; klasa C — k klasy B, luka) przeniesionego
  na średnią szczebla. Ekstraklasa–IV liga: rozkład bliski Poissonowi jak w danych (bez dodatkowego rozrzutu). Normy remisów, 0:0, 5+,
  gospodarzy i gosp:gość (`scripts/model-wyniku/normy.ts`) — z tych danych, przeniesione na średnią goli normy szczebla (dawne
  przybliżone normy 5+ były niezgodne z danymi: przy 2,9 gola realnie ~16–17% meczów 5+).
* **Atut boiska**: gosp:gość goli w danych — I–III poziom 1,186, III liga–okręgowa 1,215, klasy A–B 1,284. `atut` szczebli 1–6 ×0,96–0,965
  (baza ×1,021, żeby średnia goli została), klasy A–C bez zmian. Symulator (szybki / na żywo): gosp:gość 1,19–1,27 / 1,16–1,32.
* **II liga**: baza 1,33 → 1,285 (pełny sezon 2,79 zamiast samej jesieni 2,97). IV liga na żywo: `NA_ZYWO.korekta[4]` 0,766 → 0,79.
* **Średnie goli od okręgowej w dół (LUKA DO DECYZJI)**: dane 2024/25 — okręgowa 4,30, A 4,65, B 5,45 — wobec norm gry 3,1–3,6 / 3,25–3,85
  / 3,35–4,0. Średnich nie zmieniono (dotychczasowa reguła: kalibracja goli niższych lig bez zmian; 90minut.pl to serwis nieoficjalny,
  walkowery nieodróżnione).
* **Ławka ZPN — jedno źródło**: `zpn.rezerwowiZpn(ścieżka, klasa)` czyta `DaneZpn.rezerwowi` (Lubuski ZPN: 9 — regulamin IV ligi
  i niższych klas 2025/26); czytają go `meczNaZywo.zasadyZmian` (dawniej `min(max(7, limit), 9)` — bez źródła) i
  `generatorUbioru/lawka.regulaminLawki("zpn", zpnLawki(s, poziom))`. Pozostałe 15 ZPN — regulaminy 2026/27 nieodczytane:
  wartość zastępcza 9 (wzór LZPN) z oznaczeniem luki w uwagach regulaminu ławki.

## 2.1.24 — posiadanie, taktyka trenerów AI, gole I i II ligi

* **Posiadanie — KROK 0**: oficjalne statystyki meczowe ekstraklasa.org (strona „statystyki” każdego meczu PKO BP Ekstraklasy
  2024/25, wszystkie 306 meczów, pobierane pojedynczo, 1 zapytanie / 1,5 s): gospodarz średnio **50,94%** posiadania. Przy okazji
  (te same strony): strzały 27,7/mecz (gosp. 15,0 / gość 12,7), celne 8,78, żółte 3,84, czerwone 0,173, rożne 10,0, faule 24,0,
  spalone 3,0. Mecz symulowany dawał ~50,2%, na żywo ~55% (liczenie podań w akcjach premiowało stronę groźniejszą, z atutem boiska).
  Teraz **jeden wzór** `mecz.posiadanieDomuBaza` (różnica sił ×1,1 + taktyka + starcie kształtów + `ATUT_POSIADANIA` 0,8 pp):
  symulowany bierze go raz na mecz, na żywo co minutę przy bieżących składach (czerwone, zmiany) z odchyleniem strony akcji
  i momentum o średniej 0. Pomiar Ekstraklasa: 500 par 50,6% / 50,8%; klasa A 51,3% / 51,3%.
* **Taktyka trenerów AI (jeden mechanizm)**: `taktyka.efektTaktyki` nie zwraca już neutralnego efektu dla klubów AI — instrukcje
  zespołowe z tożsamości trenera (`taktyka.taktykaKlubuAI`: pressing, linia obrony, linia pressingu, rozegranie, kanał, kontry,
  szerokość, tempo, pułapka — to samo przypisanie co `taktykaZespolu/mecz3d.taktykaKlubu` sesji 6) działają tymi samymi wzorami co
  u gracza, w obu silnikach. Jakość wykonania AI: licencja wymagana na szczeblu (`licencje.wymaganaLicencja`), sztab i zgranie
  z danych klubu. Mecz na żywo stosuje teraz też mnożnik kartek taktyki (`efekt.kartki`, pressing) jak symulowany.
  Po zmianie średnie goli wszystkich 9 szczebli w normach w obu silnikach (symulator: szybki 5 sezonów, na żywo 3).
* **Gole I i II ligi — KROK 0**: Betclic 1 Liga 2024/25 — 831 goli w 306 meczach = **2,71** (1liga.org, „Liczby sezonu 2024/2025
  Betclic 1 Ligi”); Betclic 2. liga — runda jesienna 2024/25: 485 goli w 163 meczach = **2,97** (laczynaspilka.pl, „2,97, 10, 93…
  oto liczby jesieni w Betclic 2. lidze”; pełnego sezonu brak — cel ~2,9, wiosna zwykle niższa, norma 2,6–3,05). Przestawiona
  baza szczebla (`modelWyniku.SZCZEBLE[1/2].baza` 1,18 → 1,225, 1,24 → 1,33), a nie neutralizacja AI; korekta na żywo
  `NA_ZYWO.korekta[1/2]` 0,776 / 0,83. Symulator: I liga 2,72 / 2,67, II liga 2,89 / 2,88 (szybki / na żywo).
* **Luki (bez źródła — bez zmian w kalibracji)**: kartki I i II ligi (oficjalnie tylko skrajne drużyny: I liga 50–82 żółtych na
  drużynę w sezonie — bez sumy ligi); III liga, IV liga, okręgówki — gole i kartki: oficjalne serwisy ZPN/PZPN (laczynaspilka.pl
  — aplikacja JS bez danych w HTML) nie publikują zestawień w dostępnej formie; 1liga.org odpowiada 403 na pobranie strony — nie
  obchodzone. Posiadanie, strzały i celne niższych lig — brak oficjalnych statystyk meczowych.

## 2.1.23 — gra na czas AI i Ekstraklasa wg danych ligi

* **Gra na czas (Przepis 12.3 / 7.3)** — `meczNaZywo`: powód żółtej „gra na czas” (40%, `sytuacje.kartkaZaGreNaCzas`, hasz meczu)
  dla każdej drużyny, której mnożnik `czasMn` > 1 — gracz (okrzyk) albo trener AI (hak `aiKlubu/graNaCzas.graNaCzasAI` ustawia
  `czasMn`, gdy moduł jest scalony; bez niego zachowanie jak dotąd). `dajKartke` dolicza za taką kartkę `DOLICZ.naCzas`.
* **Ekstraklasa — KROK 0**: oficjalne podsumowania kolejek PKO BP Ekstraklasy 2024/25 (ekstraklasa.org, „Podsumowanie N. kolejki”):
  żółte dla zawodników 463 w 14 kolejkach (126 meczów → 3,67/mecz), czerwone 21 w 14 kolejkach (0,17/mecz), strzały celne 958
  w 12 kolejkach (108 meczów → 8,87/mecz); gole sezonu 843 w 306 meczach (2,75). Pełnych sum sezonu dla kartek i strzałów liga nie
  publikuje — wartości z próbki ok. 40% meczów sezonu. Dostrojony tylko szczebel 1 (`kalibracja`: `kartki.zolteSzczebla[0]`,
  `kartki.czerwoneSzczebla[0]`, `kartkiNaZywo.zolteSzczebla[0]`, `czerwoneKorektaSzczebla[0]`, `ostroznoscSzczebla[0]`, `celne`);
  pomiar 500 par: symulowany / na żywo — żółte 3,58 / 3,69, czerwone 0,19 / 0,16, celne 8,8 / 8,7. Niższe szczeble bez zmian.
* **Strzały (parytet)** — mecz symulowany liczył ok. 12 strzałów na mecz wobec ok. 27 na żywo (oficjalnie Ekstraklasa 3093 strzały
  w 12 kolejkach = 28,6/mecz). Teraz strzały drużyny = 4·λ + `kalibracja.strzalyStale` (7,7, z pomiaru meczu na żywo) — 27,1 / 27,4.
