# AI zespołu sędziowskiego w meczu 3D (sesja 6, obszar D)

Sędzia główny, dwóch asystentów i sędzia techniczny w meczu 3D, VAR/AVAR w centrum VAR.
Moduł dobiera **sposób**: ustawienie, bieg, gest, chorągiewkę, gwizdek i przebieg VAR.
**Decyzje** (faul, kartka, spalony, gol, wpis VAR, korzyść) przychodzą z szybkiego silnika (`meczNaZywo`) przez zdarzenia odgrywacza sesji 4.
To jeden organizm: w 3D widać to, co policzył silnik.
Działanie jest deterministyczne: czysta funkcja migawki, bez `Math.random`, ten sam kod dla 4 karier.

## API

| Funkcja | Co robi |
|---|---|
| `zespolSedziowski3D(s, mecz, { stronaLawek })` | skład: asystenci związkowi/klubowi, techniczny, VAR/AVAR, nazwiska z obsady |
| `decyzjeSedziow(migawka, zespol)` | intencje na tick: `{ id, ruch: { cel, v, patrz, chod }, gest?, gwizdek?, zadanie }` + stan VAR |
| `aiSedziowDlaRdzenia(s, mecz)` | funkcja dla rdzenia sesji 4 (migawka rdzenia + `zdarzenia` + `sedziowie`) |
| `kontekstMinuty(s, mecz, t0)` | VAR, korzyść, zmiany, doliczony czas bieżącej minuty z silnika |
| `ustawienieSeriiKarnych(h)` | pozycje przy serii rzutów karnych |
| `symulujDystans(minuty, zespol)` | laboratorium dystansu (90 min na sekwencjach silnika) |

**Układ współrzędnych** to układ rdzenia sesji 4:
- metry, środek boiska (0,0), x wzdłuż boiska, z w poprzek;
- gospodarze atakują ku +x;
- A1 stoi przy linii z+ (połowa x > 0), A2 przy linii z− (połowa x < 0). To „lewa przekątna” z grafiki IFAB.

**Format migawki** to `MigawkaSwiata` z `hakAI.ts`, uzupełniona o trzy pola:
- `zdarzenia` (`Zdarzenie3D` odgrywacza z ostatnich sekund);
- `sedziowie` (pozycje i kondycja 0–1);
- opcjonalnie `var`, `korzysc`, `zmiany`, `doliczony` z `kontekstMinuty`.

**Gwizdek:** intencja niesie `gwizdek` przez 0,5 s od chwili `t`. Rdzeń odtwarza dźwięk raz na klucz (t, rodzaj).

## Skład wg szczebla (jeden organizm z silnikiem)

| Element | Źródło |
|---|---|
| VAR/AVAR | dokładnie `MeczLive.var` = `varMeczu()` (generatorSedziow/obsada): skład obsady wg Konwencji Sędziowskiej PZPN zał. 6 — Ekstraklasa, I liga, Puchar Polski od 1/32, Superpuchar; to samo w symulacji |
| Sędzia techniczny | `obsada.sklad.techniczny` (generatorSedziow/zasady: E, I, II liga, PP od 1/32) |
| Asystenci klubowi | obsada TEGO meczu (`bledySpalonegoMeczu`) — ta sama w silniku (ocena spalonego), relacji i 3D. Postanowienia PZPN do Przepisów Gry art. 6 pkt 10: klubowy asystent sygnalizuje tylko wyjście piłki, o spalonym decyduje sędzia |
| Nazwiska | `sedziaNaZywo(s, m).obsada` (ten sam generator, co rozgrzewka 3D i relacja) |

## Ustawienie — IFAB, „Practical guidelines for match officials”

**Źródło:** theifab.com/laws/latest/guidelines/positioning-movement-and-teamwork. Tekst wytycznych:
- „play should be between the referee and the lead AR”, „wide diagonal system”;
- sędzia „close enough to see play without interfering with play”;
- asystent w linii z przedostatnim obrońcą albo z piłką, gdy jest bliżej linii bramkowej;
- „The AR must always face the field of play, even when running”; „Side-to-side movement should be used for short distances”.

**Pozycje stałych fragmentów zmierzono z grafik IFAB** na tej stronie:
- skala z pola karnego (40,32 × 16,5 m), dokładność ±1 m;
- d to głębokość od atakowanej linii bramkowej, l to odległość w poprzek (dodatnia ku stronie asystenta tej połowy).

| Sytuacja | Sędzia (d, l) | Asystent |
|---|---|---|
| rzut rożny | 16,5 / −14,1 | za chorągiewką, w linii bramkowej |
| wolny szeroko po stronie asystenta | min(19,2; d−1,4) / −12,4 | linia przedostatniego obrońcy |
| wolny szeroko po drugiej stronie | 16,5 / l piłki + 15 | jw. |
| wolny na wprost ~20 m | d−1,2 / −12,4 | jw. |
| wolny 16–19 m | d−4 / min(l,0)−9 | jw. |
| rzut karny | 12,8 / −11,4 | z VAR/GLT: linia boczna na wysokości punktu karnego (tekst IFAB); bez: przecięcie linii bramkowej i pola karnego |
| rzut od bramki | 47 / +20 (przy linii środkowej) | najpierw na wysokości pola bramkowego (kontrola piłki), potem linia spalonego |
| rozpoczęcie gry | 6 m na połowie broniącej / +11,9 | linia przedostatniego obrońcy |
| seria rzutów karnych | 10,3 / −13,7 | przecięcie linii bramkowej i pola bramkowego; drugi w kole środkowym |
| gol | — | bieg 25–30 m wzdłuż linii ku środkowej, bez chorągiewki (tekst IFAB) |

**W grze:** sędzia stoi na przekątnej od narożnika pola karnego (−XD, +ZD) do (+XD, −ZD). Obowiązują dwie reguły:
- jest co najmniej 4 m dalej od linii asystenta prowadzącego niż piłka;
- trzyma się pasma 11–20 m od piłki.

Źródła pasma:
- Mallo i in. 2012: 11–15 m daje najmniej błędów w strefie środkowej. Cytat za Johansen i Erikstad, *Front. Sports Act. Living* 2021, PMC7820113.
- Standard FA: nie dalej niż 20 m od sytuacji. Tamże oraz *Sensors* 2021, PMC8038568.

## Sygnały — IFAB Przepis 5.6 i 6.6 (grafiki), „Body language, communication and whistle”

**Sygnały z grafik IFAB:**
- sędzia: wrzut, karny, wolny pośredni (ręka w górze do wykonania i dotknięcia piłki przez innego zawodnika — `trzymajPosredni` ze zdarzeń: wykonanie, potem przyjęcie / odbiór / obrona / mur / zagranie innego / wyjście z gry; IFAB Przepis 13: „is maintained until the kick has been taken and the ball touches another player, goes out of play or it is clear that a goal cannot be scored directly”, theifab.com/laws/latest/free-kicks; pkt 38), wolny bezpośredni, korzyść, rożny, od bramki, kartki, „Check” (palec przy słuchawce, druga ręka wyciągnięta), „Review” (sygnał TV);
- asystent: zmiana, wrzut, rożny, rzut wolny (chorągiewka w górę z machnięciem, potem kierunek), od bramki, spalony (1, potem 2a/2b/2c: bliższa / środek / dalsza część boiska).

**Zasady wykonania (tekst wytycznych):**
- chorągiewka zawsze rozwinięta; asystent zatrzymuje się, staje przodem do boiska i podnosi ją z rozmysłem;
- przy spalonym chorągiewka idzie w górę prawą ręką;
- sygnał jest trzymany do potwierdzenia przez sędziego;
- obowiązuje „wait and see”;
- asystent sygnalizuje faul tylko w swoim pobliżu i poza zasięgiem wzroku sędziego.

**Gwizdek wg IFAB:**
- potrzebny: rozpoczęcie gry, zatrzymanie gry przy rzucie wolnym lub karnym, koniec połowy, wznowienie rzutu wolnego z murem i karnego;
- niepotrzebny: przy oczywistym golu, rożnym, wrzucie i rzucie od bramki.

**Korzyść:** Przepis 5.3, „within a few seconds”. Sygnał to obie ręce do przodu, bez gwizdka. Kiedy korzyść wystąpiła, decyduje silnik: profil sędziego (`sedziaNaZywo.korzysc`) i wpis „👐”.

**Kartka:** tylko z silnika (`Zdarzenie3D.kartka`). Najpierw gwizdek (mocniejszy), potem sędzia podchodzi na ~3 m do sprawcy i pokazuje kartkę.

**Spalony z VAR przy golu:** chorągiewka jest opóźniona do końca akcji. VAR protocol: „Delaying the flag/whistle … only … in a very clear attacking situation”.

**Klipy studia ruchu** (`scripts/studio-ruchu/ruch/pozy_sedzia.py`):
- brakuje trzech sygnałów IFAB: `sedziaAut`, `asystentFaul`, `technicznyTablica`;
- intencja niesie dla nich `zastepczy` z istniejących klipów;
- do zrobienia przez sesję 4: wariant spalonego bliższa/dalsza (studio ma tylko „środek”) i odliczanie 5 s (grafika IFAB „Five-second countdown”).

## VAR — IFAB „Video Assistant Referee (VAR) protocol” i Przepis 6.5

**Zakres:** 4 kategorie. Od 2026/27 dochodzi wyraźnie błędna druga żółta (IFAB, zmiany 2026/27).

**Przebieg:**
- **check** jest cichy; gdy trzeba wstrzymać wznowienie, sędzia pokazuje sygnał „Check”;
- **review** jest tylko przez VAR dla decyzji faktycznych (spalony, miejsce przewinienia, piłka poza boiskiem) albo na monitorze (OFR) dla ocen subiektywnych;
- na końcu sygnał TV i zaraz decyzja.

**Kiedy i co:** z silnika (wpis „var” → `varZMeczu`, klasyfikacja `opisVar` z realizmMeczu/oprawaTV).

**Czasy:**

| Faza | Czas | Źródło |
|---|---|---|
| spalony przy golu | 72 s | = doliczony czas silnika (1,2 min) |
| przegląd tylko przez VAR | 62 s | średnia pierwszych przeglądów PL 2019/20 (PGMOL) |
| OFR | 80 s | doniesienia o średnim czasie decyzji zmienionej; sezon niepotwierdzony |
| cicha weryfikacja z wstrzymaniem | 20 s | MODEL |
| proporcje faz 30/60/10 | — | MODEL |
| tryb „skrot” | ×0,08 | MODEL |

## Kalibracja

**Na odgrywaczu sesji 4** (prawdziwy ruch piłki i zawodników z rdzenia 3D, AI zawodników sesji 6):
`npx tsx scripts/sedziowie3d/laboratorium3d.ts --mecze 4 --poziom 1 --ai-sesja6` (gałąź scalona z claude/sesja4-mecz).

| Miara | Gra (4 mecze, Ekstraklasa) | Badania |
|---|---|---|
| dystans sędziego | 10,78 km | 9–12 km (przegląd systematyczny *PLoS One* 2025, PMC11759383) |
| bieg sędziego > 19,8 km/h | 1,82 km (16,9%) | 2,0–18,7% dystansu (tamże; progi 19,8 / 25,2 km/h — tab. 4) |
| średnia odległość od piłki | 17,0 m | 11–15 m optimum, ≤ 20 m (Mallo; FA); > 80% czasu 5–30 m (*Sensors* 2021, PMC8038568) |
| dystans asystenta | 5,72–6,14 km | ok. 5 km (elita kobiet, PMC12244414); mężczyźni ~6,5–6,8 km — źródło wtórne, niepotwierdzone |

**Laboratorium uproszczone** (bez rdzenia, w parytecie 198): `npx tsx scripts/sedziowie3d/laboratorium.ts --mecze 8 --poziom 1,4,9`.
Piłka idzie tam po prostych między punktami sekwencji silnika, a linia obrony to piłka − 12 m.
Wynik: sędzia ok. 9,3 km, asystenci 4,3–4,5 km.

## Odliczanie 5 s (11-os.)

Klip studia: `sedziaOdliczanie` (uniesiona ręka, palce 5 → 1, pole `licznik`). Sędzia odlicza:
- gdy bramkarz kontroluje piłkę rękami, od 3. do 8. sekundy (`bramkarzZPilka.od` z rdzenia). IFAB Przepis 12.3: „The referee will decide when the goalkeeper has control of the ball and the eight seconds begin … will visually count down the last five seconds with a raised hand”, potem rzut rożny (decyzja silnika);
- przy celowym opóźnianiu wrzutu albo rzutu od bramki (`opoznienie` z rdzenia, gdy silnik zgłosi `odliczanie5s`): gwizdek i 5 s. Przepisy 15.2 / 16.2: „the referee will whistle and signal the start of a five-second countdown … visually count down the five seconds with a raised hand”.

Do sesji 4: rdzeń 11-os. powinien wypełniać `bramkarzZPilka` i `opoznienie` w migawce sędziów. Parytet 199.

## Futsal i piłka plażowa (`hala.ts`)

Mechanizm jest ten sam: czysta funkcja migawki, decyzje z silnika, tylko sposób.
API: `decyzjeHali(migawka, { dyscyplina, stronaStolika, trzeci, czasowy })`, role `S`, `S2`, `T3`, `CZ`.

**Źródła:**
- *Futsal Laws of the Game 2025/26* (FIFA; kopia HKFA): Practical Guidelines — „Positioning” s. 137–151, „Signalling” s. 124–129; Przepis 1, 5–6, 13.
- *Beach Soccer Laws of the Game 2024/25* (FIFA; kopia czeskiego związku): „Positioning” s. 127–139; Przepis 1, 7.

**Ustawienie** (cytaty z wytycznych):
- „play should be between the referee and the second referee”, „diagonal system” (plaża: „wide diagonal”);
- „staying outside and parallel to the touchline”;
- jeden z sędziów „in line with, or behind, the second-last defending-team player or the ball if it is nearer the end line”.

| Sytuacja | Futsal | Plaża |
|---|---|---|
| rożny | bliższy sędzia na linii bocznej ok. 5 m od łuku, drugi w rogu tego samego końca po drugiej stronie | bliższy 6–8 m od łuku, drugi jak w futsalu |
| rzut wolny | bliższy w linii miejsca rzutu, drugi w linii przedostatniego obrońcy albo linii końcowej | drugi na linii bramkowej; przy polu karnym trzeci sędzia 5 m od sędziego w stronę bramki |
| karny | w linii punktu (6 m) ok. 5 m od niego, drugi na przecięciu linii końcowej i pola karnego | w linii umownego punktu (9 m), drugi na linii bramkowej |
| DFKSAF (10 m) | jak karny z punktu 10 m; trzeci sędzia w linii znaku 5 m w polu karnym | — |
| rozpoczęcie | jeden po stronie stref zmian 1 m od linii środkowej po stronie wykonującej drużyny, drugi w linii przedostatniego zawodnika drużyny niewykonującej | jeden na linii bramkowej po stronie strefy zmian, drugi przy znakach 5 m, trzeci na wysokości linii środkowej |
| rzut od bramki | w linii bramkarza | w linii krawędzi pola karnego |
| gol | sędzia bliższy stolika podchodzi do mierzącego czas i trzeciego sędziego z numerem strzelca | jak w futsalu |
| lotny bramkarz | trzeci sędzia na linii końcowej drużyny z lotnym bramkarzem | jak w futsalu |
| seria karnych | sędzia na linii końcowej ok. 2 m od bramki, drugi w linii punktu ok. 3 m, trzeci w kole środkowym | trzeci sędzia na linii bramkowej 2 m od bramki po drugiej stronie |

**Sygnały z grafik futsalu:**
- odliczanie 4 s: kroki I–V, palce 1–4. Przy rożnym, wrzucie, rzucie od bramki i rzutach wolnych (także DFKSAF) oraz gdy bramkarz kontroluje piłkę na własnej połowie. Nie przy rozpoczęciu i karnym. Liczy od `gotowyOd` z rdzenia;
- piąty faul akumulowany (ręka w górze, otwarta dłoń) i sygnał dźwiękowy mierzącego czas;
- czas dla drużyny (time-out);
- faul akumulowany po korzyści.

**Brakujące klipy:** `futsalOdliczanie`, `sedziaPiatyFaul`, `futsalCzas`, `sedziaFaulAkumulowany`, `czasowySygnal`.
Intencja niesie dla nich klip zastępczy (lista dla studia ruchu sesji 4).

## Luki (MODEL GRY, do weryfikacji)

**Czasy i ruch:**
- reakcja sędziego 0,3 s, gest 2,4 s, kartka po 3,5 s, „kilka sekund” korzyści = 3 s, chorągiewka → gwizdek 0,6 s;
- prędkość maks. sędziego 7,5 m/s, asystenta 7,2 m/s, krok bokiem do 4 m/s i do 5 m różnicy, asystent klubowy 4,5 m/s;
- tempo korekty 2,5 m/s + 0,55 m/s na metr błędu ustawienia; zmęczenie −15% prędkości maks. (dobrane w laboratorium).

**Ustawienie i sygnały:**
- strona przekątnej przy linii środkowej przechodzi płynnie (tanh(x/6)); strefa przeglądu (RRA) przy linii środkowej po stronie ławek;
- tercje szerokości boiska przy spalonym (IFAB nie podaje granic liczbowych);
- próg sygnału faulu przez asystenta: < 15 m od asystenta i > 25 m od sędziego;
- które przekątne (lewa/prawa) wybiera sędzia — przyjęta lewa (grafika IFAB); GLT na polskich stadionach — brak danych (false).

**Futsal i plaża:**
- drugi sędzia po stronie stolika;
- 1 m za linią boczną;
- prędkości 7 / 3,5 m/s;
- „ok. 5 m” od punktu wrzutu w środku boiska;
- start odliczania 0,4 s po gotowości;
- brak pomiarów dystansu sędziów futsalu i plaży.

**Laboratorium:**
- próba na odgrywaczu to 4 mecze (34 s na mecz) — do powtórzenia na 200 meczach razem z laboratorium sesji 4;
- przyspieszenie sędziego powyżej 26 m i przyrost 0,4 m/s na metr dobrano na odgrywaczu (MODEL).

## Sędziowie hali dla rdzenia bez MeczLive (G6-69)

`aiSedziowHaliDlaRdzenia(dyscyplina, { obsada, stronaStolika })` buduje zespół z obsady meczu (`futsalPlaza/sedziowie.obsadaFP`:
trzeci sędzia i mierzący czas, gdy są) i zwraca funkcję migawka → intencje (`decyzjeHali`). Bez obsady na boisku jest dwóch
sędziów. Źródła: Przepisy Gry w Futsal FIFA 2025/26 i Piłki Nożnej Plażowej FIFA 2024/25, Przepis 5 („The Referees”, s. 43)
i 6 („The Other Match Officials”, s. 50). Test: sekcja 199.
