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
