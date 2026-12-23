# Raport sesji 2 (gałąź `claude/sesja2-2118`, wydanie 2.1.18)

Każdy punkt to osobny commit. Parytet trybów: sekcje 90–99. „Co nowego”: `scripts/regresja/coNowego_sesja2.txt`.

## Uwaga przy starcie — naprawiony tester parytetu (scalenie)

`scripts/parytet-trybow/tester.ts` na `claude/latka-2116` (9831e40a) nie kompilował się: przy scaleniu ucięło funkcje
sekcji 70 (`sekcja2120RezerwyPonadLige`), 72 (`sekcja2120ZniknieteHerby`) i 77 (`sekcja2121PucharyHaliPlazy`) — zostało
osierocone `];` i odwołania do nieistniejących funkcji. Przywrócone dosłownie z commitów 1b51d172, ef67102d i fbe03914
(bez zmian treści). Bez tego żadna sekcja parytetu nie ruszała.

## P113 — kariera zawodnika: „Mój tydzień”

* **Co:** w poniedziałek podsumowanie minionego tygodnia — dni zajęć z drużyną, treningi 1:1 (fokus, przyrost), co trenowała
  drużyna (z raportu asystenta klubu — ten sam generator co u menedżera), obciążenie zawodnika (ACWR, wellness, sen), mecze
  z rolą, minutami, notami i średnią, rozwój OVR i umiejętności szczegółowych (wzrosty/spadki), forma/kondycja/morale
  początek → koniec, nowy uraz, status u trenera. Historia 8 tygodni; karta „Mój tydzień” w Profilu.
* **Pliki:** `src/engine/karieraZawodnika/tydzien.ts` (nowy), hak w `karieraZawodnika/dzien.ts` (3 miejsca), pola
  opcjonalne w `typy.ts`, `ui/zawodnik/MojTydzien.tsx`, jedna linia w `KarieraZawodnika.tsx`.
* **Źródła (KROK 0):** brak nowych przepisów — moduł niczego nie wymyśla, opisuje liczby silnika (README modułu).
* **Parytet:** sekcja 90 — mecz grany (z oczu zawodnika) i symulowany → identyczny raport; liczby = dziennik meczów;
  determinizm; stary zapis bez pól.
* **Ryzyka:** raport pierwszego tygodnia po wczytaniu starego zapisu pojawia się dopiero po pełnym tygodniu. Trening drużyny
  jest w raporcie tylko wtedy, gdy generator treningów klubu jest włączony (domyślnie tak).

## P117 — sloty, autozapis z rotacją, eksport/import, odporność na przerwany zapis

* **Co:** sloty i eksport/import już były — doszło: zapis z potwierdzeniem (klucz roboczy + znacznik długości i sumy
  kontrolnej), odczyt z zapasem (główny → roboczy → pierścień → dawna kopia), pierścień 3 autozapisów (co 10. autozapis)
  z listą w „Wczytaj grę”, odbudowa uszkodzonego indeksu slotów, eksport dowolnego slotu do pliku z listy.
* **Pliki:** `src/ui/zapisOdporny.ts` (nowy), `src/ui/zapis.ts`, `src/ui/WczytajGre.tsx`, `src/ui/ZAPIS_README.md`.
* **Zgodność:** format zapisu bez zmian (JSON StanGry); zapis bez znacznika (starszy, wstrzyknięty przez narzędzia zrzutów)
  wczytuje się po poprawności JSON. Tryb „jeden zapis” obejmuje też autozapisy z pierścienia.
* **Źródła (KROK 0):** funkcja techniczna — brak przepisów.
* **Parytet:** sekcja 91 — prawdziwe światy menedżera i zawodnika: przerwany zapis główny/roboczy, rotacja, uszkodzony
  główny, stary zapis, odbudowa indeksu.
* **Ryzyka:** pierścień to do 3 dodatkowych kopii (~4 MB każda) — na webie IndexedDB to mieści; natywnie (AsyncStorage
  na Androidzie ma domyślny limit ~6 MB) zapis pierścienia przy braku miejsca jest cicho pomijany, autozapis główny działa.
  Chwilowo (w trakcie zapisu) w magazynie są dwie kopie głównego zapisu.

## P46 — nota z rozbiciem (plusy i minusy)

* **Co:** moduł `src/engine/rozbicieNoty.ts` odtwarza notę z wag silnika: punkt wyjścia, OVR, forma, gole, asysty, czyste konto
  / stracone gole, wynik, kartki; w meczu granym („z oczu”) — decyzje zawodnika: odbiory, pojedynki w dryblingu, straty,
  błąd prowadzący do gola („strata i gol rywala”). Reszta = to, czego silnik nie zapisuje (zawsze składniki + reszta = nota).
  UI: `ui/mecz/RozbicieNoty.tsx` w raporcie meczu kariery zawodnika i w relacji meczu menedżera (dotknięcie oceny).
* **mecz.ts / meczNaZywo.ts — bez zmian.** W `src/engine/rozbicieNoty.README.md` opisane, co silnik musiałby wystawić
  (dziennik zmian noty w meczu na żywo, rozrzut noty w symulacji, asystent w zdarzeniu gola, znacznik meczu na żywo w Wyniku,
  czerwona kartka w dzienniku meczu zawodnika).
* **Źródła (KROK 0):** model gry — liczby tylko z silnika; strażnik wag w parytecie 92 czyta źródła silnika.
* **Parytet:** sekcja 92 — 20 wag zgodnych z silnikiem, prawdziwe mecze kariery zawodnika (reszta w zakresie rozrzutu)
  i relacje menedżera, mecz grany z decyzjami.
* **Ryzyka:** w relacji menedżera reszta jest większa (asysty nieznane z protokołu, mecz na żywo liczony wagami symulacji).
  Zmiana wagi w silniku zrobi parytet 92 czerwonym — trzeba wtedy poprawić `WAGI_*`.

## P115 — porównanie 2–3 zawodników

* **Co:** `src/engine/porownanieZawodnikow.ts` (tabela: wiek, OVR, potencjał z raportu, 9 grup atrybutów, mecze, minuty, gole/asysty/
  kartki na 90 min, średnia nota, kontrakt, pensja, wycena; najlepsza wartość wyróżniona), `src/ui/PorownanieZawodnikow.tsx`
  (przycisk, pasek listy, arkusz). Wpięte w profil zawodnika (otwierany z kadry, transferów, tabeli, przeglądu lig…) i w skauting.
* **Wiedza:** obcy zawodnicy tylko w zakresie raportu skauta — bez ujawniania ukrytych liczb.
* **Źródła (KROK 0):** brak przepisów — odczyt danych gry.
* **Parytet:** sekcja 93 — trzy poziomy wiedzy, statystyki na 90 min, wycena = profil, ta sama tabela w obu karierach.
* **Ryzyka:** lista porównania żyje w pamięci ekranu (nie w zapisie) — po odświeżeniu strony znika (celowo).

## P116 — globalne wyszukiwanie z filtrami i zapisane filtry skautingu

* **Co:** `src/engine/wyszukiwarka.ts` (zawodnik, klub, sędzia, liga; filtry pozycja/wiek/szczebel/bez klubu/koniec umowy;
  zapisane filtry misji skauta w `StanGry.filtrySkauta`), `src/ui/Wyszukiwarka.tsx` (kafel „Szukaj” w „Więcej” i w „Świecie”
  kariery zawodnika), sekcja „Zapisane filtry” w `SkautPanel.tsx`. Pole w `types.ts` (opcjonalne).
* **Źródła (KROK 0):** brak przepisów — odczyt danych gry. Filtry nie używają OVR/potencjału (liczby ukryte).
* **Parytet:** sekcja 94; dodatkowo przeszły sekcje 7, 21, 52 (hub „Więcej” / „Świat”).
* **Ryzyka:** wyszukiwanie po całym świecie (kilkadziesiąt tysięcy zawodników) liczone przy każdej literze — na słabym
  telefonie może chwilę trwać; wynik obcięty do 60 pozycji.

## P118 — dostępność

* **Co:** `src/ui/dostepnosc/` — rozmiar tekstu (100/115/130/150%), tryb dla daltonistów (protanopia, deuteranopia,
  tritanopia): strefy tabeli w palecie Okabe–Ito + znaki ▲ ▼, barwy drużyn na boisku 2D i paskach statystyk meczu
  (`paraDruzyn`), czytnik ekranu: relacja tekstowa jako obszar na żywo + odczyt nowych linii. Panel w „Więcej” obu karier.
* **Pliki:** `dostepnosc/{index,kolory,strefy}.ts`, `PanelDostepnosci.tsx`, `README.md`; `WierszTabeli.tsx`, `MeczNaZywo.tsx`
  (tylko kolory, obszar na żywo i odczyt), `Wiecej.tsx`, `KarieraZawodnika.tsx`.
* **Źródła (KROK 0):** WCAG 2.1 (1.4.1, 1.4.4, 4.1.3), Machado i in. 2009 (IEEE TVCG), Okabe & Ito 2008 (CUD), CIE 1976 ΔE.
* **Parytet:** sekcja 95.
* **Ryzyka:** powiększenie na webie to CSS `zoom` całego dokumentu (tekst i układ razem) — przy 150% na wąskim telefonie
  więcej przewijania. Napisy i grafika meczu 3D (`komentarz3d/`, `Mecz3D.tsx` — inne sesje) nie mają trybu daltonisty;
  boisko 2D to widok awaryjny (mecz domyślnie w 3D).

## P120 — centrum przepisów sezonu

* **Co:** `src/engine/centrumPrzepisow.ts` — 8 zmian sezonu 2026/27 (IFAB: minuta poza boiskiem, odliczanie 5 s, VAR; PZPN:
  tylko kapitan, Pro Junior System, podręczniki licencyjne, delegaci lig centralnych; Podkarpacki ZPN: V liga od 2027/28)
  z opisem „co się zmieniło” i „w grze”; sekcja na górze `ui/przepisy/PrzepisyPzpn.tsx` (rozwijane pozycje, licznik zdarzeń
  przepisów w meczach drużyny).
* **Źródła (KROK 0):** w `src/engine/centrumPrzepisow.README.md` i polu `zrodlo` — przejęte z modułów, które już je sprawdziły.
  Usunięte z listy: podwójne dotknięcie przy karnym (zmiana z 2025/26, nie „nowa”).
* **Parytet:** sekcja 96 — pozycje mają plik + funkcję w silniku, opisy = liczby silnika, UI bez źródeł, ten sam ekran w obu karierach.
* **Ryzyka:** lista jest ręczna — nowa zmiana przepisów w silniku nie pojawi się tu sama (trzeba dopisać pozycję).

## P110 — relacja z trenerem AI zmienia rolę i minuty

* **Co:** `src/engine/szatnia/relacjaTrenera.ts` — `korektaZaufania` (wyrównana rywalizacja ≤ 3% oceny na mecz, różnica zaufania
  ≥ 20 → gra bardziej zaufany; obietnica minut ma pierwszeństwo; tylko automat składu) i `rywalizacjaOPozycje` (hierarchia,
  różnica oceny, zaufanie, co trzeba, by wyprzedzić rywala). Hak: jedna linia w `szatnia/ustalenia.ts: przedKolejkaSzatni`.
  UI: sekcja w `ui/szatnia/PanelSzatni.tsx` (Szatnia zawodnika i profil u menedżera).
* Prośby, rozmowy, obietnice i ich rozliczenie już istniały — wykorzystane bez kopii.
* **Źródła (KROK 0):** brak przepisu — MODEL GRY (progi w `szatnia/README.md`).
* **Parytet:** sekcja 97 — zamiana przy wyrównanej rywalizacji, progi, pierwszeństwo obietnicy, ręczny skład, ten sam skład w obu karierach.
* **Ryzyka:** zmienia składy klubu gracza przy automacie (rzadko — tylko przy wyrównanej rywalizacji i dużej różnicy
  zaufania); testery z twardymi oczekiwaniami przebiegu kariery mogą wymagać przeliczenia.

## P111 — po karierze: trener albo działacz, płynne przejście, kursy PZPN UEFA C → Pro

* **Stan wyjściowy:** 2.0.5 miało już 9 ścieżek po karierze (trener, dyrektor, działacz, sędzia…), kursy PZPN wg V/75
  i przejście do kariery menedżera. Luki: kurs w toku przepadał przy objęciu klubu, kariera menedżera nie pilnowała odstępu
  między kursami ani skrótu dla byłego zawodnika, brak widoku całej drogi C → Pro.
* **Co:** `koniecKariery/drabina.ts` + `ui/trener/DrabinaLicencji.tsx` (Po karierze i profil trenera); `przejscie.ts` — kurs
  w toku, dyplomy i staż przechodzą; `licencje.ts: warunekKursu` (rok po dyplomie, UEFA B dla byłego zawodnika z 5 sezonami
  III ligi+); `koniecKariery/staleKursow.ts`; pola opcjonalne `trenerDyplomy`, `trenerStaz` w `types.ts`.
* **Źródła (KROK 0):** uchwała PZPN V/75 (§ 5–7, 14–15, 17–20, 30), UEFA Coaching Convention (kolejność stopni) — README koniecKariery.
* **Parytet:** sekcja 98; sekcje 9 i 12 bez zmian (zielone).
* **Ryzyka:** nowsza uchwała PZPN o kursach (III/29 z 2022) wciąż nieprzeczytana (luka z 2.0.5) — szczegóły mogą się różnić.

## P112 — kariera trenera z licencją: blokada i wyjątek ograniczony w czasie

* **Co:** `src/engine/uprawnieniaTrenera.ts` (stałe z podręcznika licencyjnego I ligi: P.08, P.09, P.21) + README;
  `licencje.ts: tydzienLicencji` — I liga: 10 dni na zastępstwo, potem sankcja za mecz (także w trakcie kursu; asystent
  z licencją w protokole zwalnia); `karuzelaTrenerska/tymczasowi.ts`, `bezPracy.ts` — trener tymczasowy pierwszego zespołu
  30 dni zamiast 60 (poprawka wg P.21). Blokada pracy wyżej bez licencji — istniała, teraz pilnowana testem.
* **Źródła (KROK 0):** PZPN, Podręcznik licencyjny dla klubów I ligi 2025/26 i następne (P.08, P.09, P.21) — przeczytany.
  **Brak źródła:** uchwała PZPN o licencjach trenerskich z wyjątkiem „w trakcie kursu” — nie znaleziona; prowadzenie
  warunkowe na niższych szczeblach zostaje jako dotychczasowy model gry (opisane w README). Podręczników Ekstraklasy,
  II i III ligi nie czytano — tam bez zmian.
* **Parytet:** sekcja 99 zielona; `scripts/trener-kariera/tester.ts` — bez błędów (EXIT 0).
* **Ryzyka:** klub AI z tymczasowym trenerem bez UEFA Pro wcześniej (po 4 zamiast 8 kolejkach) dostaje kary — zmienia finanse
  klubów AI I ligi i Ekstraklasy w przebiegu świata.

## Podsumowanie sesji 2

* Wszystkie 10 punktów zrobione (P113, P117, P46, P115, P116, P118, P120, P110, P111, P112) — każdy osobny commit, parytet 90–99.
* Końcowy pełny przebieg `npx tsx scripts/parytet-trybow/tester.ts` na ostatnim commicie: **EXIT 0** (1355 kontroli ✓, 0 ✗);
  `npx tsc --noEmit -p .` czysty; dodatkowo zielone: `scripts/latka205/tester.ts`, `scripts/trener-kariera/tester.ts`,
  `scripts/osoby-stadion/tester.ts --szybko`.
* Uwaga przy pierwszym pełnym przebiegu (pod obciążeniem — dwa testery naraz): sekcja 61 (podproces osoby-stadion) raz
  zwróciła pusty wynik; uruchomiona osobno — zielona; w końcowym przebiegu zielona.
* Stopka commitów: `Claude-Session` wg instrukcji sesji głównej (session_01GmL7GS7TS8eFAZMidCvEmR).
* Nie ruszane: `strona/`, `src/data/wersja.json`, `mecz.ts`, `meczNaZywo.ts`, `przepisyIfab/`, `komentarz3d/`, `spiker/`,
  `jakosc4k/`, `futsalPlaza/`, `rezerwyKlubu/`, `osobyGenerowane/`, `Mecz3D.tsx`. `MeczNaZywo.tsx` (ui) — tylko kolory boiska 2D
  i pasków, `aria-live` i odczyt komentarza (P118).

---

# Partia 2 (2.1.20) — sekcje parytetu 120–139

## P53 — monitoring obciążeń (ACWR) a ryzyko urazu

* **Co:** obciążenie zawodnika (istniejący ACWR i wellness z generatora treningów) wpływa teraz na RODZAJ urazu w każdym
  losowaniu (mecz symulowany, na żywo, trening): przy skoku obciążeń więcej urazów mięśniowych i ścięgien. Wskaźnik ryzyka
  z zaleceniem sztabu w panelu szatni (obie kariery). Pliki: `urazy.ts` (hak `ustawWplywObciazen`), `generatorTreningu/
  obciazenia.ts` (`ryzykoUrazuZawodnika`), `ui/szatnia/PanelSzatni.tsx`. `mecz.ts` bez zmian.
* **Źródła (KROK 0):** Gabbett 2016 (BJSM) — README generatora treningów. Wielkość efektu: istniejący model gry.
* **Parytet:** sekcja 120.
* **Ryzyka:** częstość urazów w meczu bez zmian (zmienia się tylko rodzaj); kto łapie uraz w meczu — nadal wg `mecz.ts`
  (obciążenie nie wpływa na wybór poszkodowanego; to wymagałoby haka w `mecz.ts`).

## P60 — indywidualny trening przedmeczowy

* **Co:** `generatorTreningu/przedmeczowe.ts` (propozycje: wykonawcy karnych/wolnych/rożnych i pierwszy bramkarz; analiza
  rywala: bramkarz i wykonawcy SFG ze skautem/analitykiem), `ui/trening/PanelPrzedmeczowy.tsx` (Trening › Kadra; Szatnia
  zawodnika — trening 1:1 z fokusem).
* **Źródła (KROK 0):** brak przepisu; efekt = istniejący plan indywidualny (bez nowych liczb).
* **Parytet:** sekcja 121.
* **Ryzyka / luka:** „znajomość bramkarza rywala” jest informacją dla gracza — nie zmienia skuteczności karnych w meczu
  (wymagałoby to haka w `mecz.ts` / `meczNaZywo.ts`, których nie ruszam).

## P65 — testy okresu przygotowawczego i porównanie z poprzednim sezonem

* **Co:** testy już były (`gra.ts: testyStartowe` — Yo-Yo/beep, sprint 30 m, CMJ, tkanka tłuszczowa), ale co okres były
  nadpisywane. Teraz historia przy zawodniku (`Zawodnik.testyHist`, max 8) i porównanie z poprzednim
  (`generatorOkresuPrzygotowawczego/historiaTestow.ts`); blok „Testy przygotowań” w profilu zawodnika i profilu kariery zawodnika.
* **Źródła (KROK 0):** istniejący model testów (README okresu); bez nowych liczb.
* **Parytet:** sekcja 122.
* **Ryzyka:** testy liczy się tylko dla kadry klubu gracza (jak dotąd) — zawodnicy innych klubów nie mają historii.

## P57 — nauka pozycji i słabszej nogi jako plan z postępem

* **Co:** `generatorTreningu/planNauki.ts` (historia tygodni w `Zawodnik.postepNauki`, tempo z `tempoNauki`, tygodnie do końca,
  słabsza noga 1–5 z postępem do kolejnego poziomu), hak w `generatorTreningu/tydzien.ts` (migawka tygodnia),
  `ui/zawodnik/PlanNauki.tsx` w obu profilach.
* **Źródła (KROK 0):** brak przepisu; bez nowych liczb (tempo i rozwój — istniejący silnik).
* **Parytet:** sekcja 123 (prawdziwa kariera zawodnika: postęp rośnie co tydzień).
* **Ryzyka:** historia tylko dla kadry klubu gracza (migawka tygodnia liczy się dla niego).

## P58 — rozwój zależny od minut (wypożyczenie vs ławka)

* **Co:** silnik już liczył czynnik minut młodych (×0,85–×1,30) — wydzielony do `rownowaga/rozwoj.ts: mnoznikMinut` (bez zmiany
  wartości), `wskaznikRozwojuMinut` + `ui/zawodnik/RozwojMinuty.tsx` w obu profilach (teraz / regularna gra / ławka).
* **Źródła (KROK 0):** brak przepisu; istniejąca formuła gry.
* **Parytet:** sekcja 124 (formuła bez zmian dla 0–10 meczów, wypożyczenie z grą > ławka, oba tryby).
* **Ryzyka / luka:** „właściwy poziom” = minuty i standard szczebla klubu; gra wyraźnie poniżej własnego poziomu nie ma osobnej
  kary (brak źródła na wielkość takiego efektu).

## P59 — mentoring (cechy i charakter)

* **Co:** `generatorTreningu/mentoring.ts` (pary, cotygodniowa zmiana charakteru porywczego podopiecznego po dorównaniu mentorowi
  w opanowaniu, prośba o mentora / zostań mentorem w karierze zawodnika), hak w `tydzien.ts`, `ui/szatnia/BlokMentoringu.tsx`.
* **Źródła (KROK 0):** brak przepisu; model gry bez nowych liczb.
* **DNA:** bez zmian celowo — w grze DNA = wygląd osoby (twarz, sylwetka); „wpływ na DNA” zrealizowany jako zmiana zapisanej
  tożsamości (charakter), która ma pierwszeństwo przed wartością wyliczoną z DNA.
* **Parytet:** sekcja 125.

## P62 — niepewny, ale widoczny potencjał

* **Co:** `src/engine/potencjalWidoczny.ts` + README; wszystkie ekrany, które pokazywały dokładny potencjał (profil, transfery
  z sortowaniem, akademia, skład, sztab, trening), pokazują przedział z oceny sztabu / raportu skauta albo „?”. Kariera
  zawodnika: opinia trenera i agenta (wcześniej przedział był wyśrodkowany na prawdziwej liczbie — zdradzał ją).
* **Źródła (KROK 0):** formuła raportu skauta (bez nowych liczb); agent — model.
* **Parytet:** sekcja 126.
* **Ryzyka:** zmiana w wielu ekranach (tylko tekst i sortowanie); logika AI i silnik nadal używają prawdziwego potencjału.

## P64 — odżywianie, sen i regeneracja

* **Co:** dieta i sen już były (`smaczki/dieta.ts`: plany, sen faktyczny, dług snu, kondycja dzień po dniu, dietetyk w sztabie).
  Teraz sen z planu zawodnika zasila ankietę wellness w monitoringu obciążeń (hak `ustawZrodloSnu`, bez cyklu importów) — więc
  wpływa na ryzyko urazu (P53) — oraz `regeneracjaZawodnika` w panelu szatni (obie kariery).
* **Źródła (KROK 0):** istniejący model (zalecenia snu w `smaczki/zasady.ts`); bez nowych liczb.
* **Parytet:** sekcja 127.
* **Ryzyka:** dla zawodników z planem diety ankieta wellness zmienia wynik losowania (ten sam ziarno, inna kolejność) — przebieg
  ich wellness różni się od poprzednich wersji.

## P66 — spadek formy i kryzys mentalny, pomoc psychologa

* **Co:** `szatnia/kryzys.ts` — pętla: nieudany mecz (nota < 5) → impuls pewności/presji + forma −0,5; drugi z rzędu pogłębia;
  wyjście: psycholog (sztab / plan treningu), dobry mecz albo 21 dni. Hak w `szatnia/ustalenia.ts: poKolejceSzatni`;
  `ui/szatnia/BlokKryzysu.tsx` (decyzja menedżera dla własnego zawodnika albo zawodnika-gracza dla siebie).
* **Źródła (KROK 0):** model gry; wielkości przejęte z istniejących zdarzeń (bez nowych liczb).
* **Parytet:** sekcja 128.
* **Ryzyka:** forma zawodników klubu gracza po bardzo słabych meczach spada o 0,5 — lekko zmienia przebiegi; „błąd prowadzący do
  gola” z meczu na żywo nie jest osobnym wyzwalaczem (protokół `Wynik` go nie zapisuje — patrz README P46).

## P55 — urazy zależne od mechanizmu

* **Co:** `urazy.ts: losujUraz` — rodzaj urazu wg gry głową, odbioru, szybkości, zmęczenia i przeciążenia (P53); mechanizm
  w `Uraz.mech` i w opisie powrotu. Murawa sztuczna — jak dotąd. Częstość urazów bez zmian.
* **Źródła (KROK 0):** Ekstrand i in. 2011 (BJSM) — jakościowo; liczby normalizowane do średniej (50) i z `ocenaNaMecz`.
* **Parytet:** sekcja 129.
* **Luka:** pogoda w meczu nie wpływa na rodzaj urazu (odczyt pogody losuje, a pogoda meczu wymagałaby haka w `mecz.ts`).

## P56 — rehabilitacja z decyzjami

* **Co:** `src/engine/rehabilitacja.ts` + README; `urazy.ts` (pola decyzji, ryzyko nawrotu po skróconej rehabilitacji),
  `ui/szatnia/BlokRehabilitacji.tsx`. Decyzje: menedżer — własny zawodnik; kariera zawodnika — gracz o sobie.
* **Źródła (KROK 0):** model gry; wartości z istniejących etapów urazu, okna nawrotu, efektu fizjoterapeuty i kosztu wyjazdu.
* **Parytet:** sekcja 130.
* **Ryzyka:** operacja vs zachowawczo różni się tylko czasem i ryzykiem nawrotu (bez osobnych typów powikłań — brak źródła).

## P61 — antydoping (jeden moduł z API)

* **Co:** `src/engine/antydoping/` (index + README): `szansaKontroli` (po meczu / poza zawodami), `wynikProby` (Lista zabroniona,
  TUE, kategorie tylko w zawodach), `sankcja` (Kodeks), `widocznyWynik` (ochrona danych), `KATEGORIE_LISTY`; parametr
  `dyscyplina` — pod halę i plażę (sesja 3, P147). `smaczki/badania.ts` korzysta z modułu (kontrola poza zawodami — nowa;
  lek na przeziębienie = S6, zabroniony tylko w zawodach; skażona odżywka = S1; kara w widełkach Kodeksu);
  `smaczki/index.ts` — widok „Zdrowie” z ochroną danych. Kariera zawodnika: postać gracza ma ten sam dzień badań (obie kariery).
* **Źródła (KROK 0):** Kodeks WADA 2027, Lista zabroniona, ISTUE, ISPPPI, ustawa z 21.04.2017 — README modułu.
* **Parytet:** sekcja 131; sekcja 21 (smaczki) zielona.
* **Ryzyka:** inna kolejność losowań w dniu badań (deterministycznie, ale przebieg inny niż w 2.1.18).

## P63 — choroby i obciążenia życia

* **Co:** `smaczki/choroby.ts` (nowy smaczek „Choroby i infekcje”, punkt 16, rejestracja w `smaczki/moduly.ts`): tygodniowa szansa
  przeziębienia i grypy wg miesiąca → kondycja i forma, wpis w dzienniku życia. Praca i dojazdy działały już przez sen (`dieta.ts`),
  od P64 także przez ankietę wellness.
* **Źródła (KROK 0):** CDC (przeziębienia 2–3/rok, grypa 3–11%/sezon); rozkład z wag frekwencji gry; skutki z decyzji „Choroba i lek”.
* **Parytet:** sekcja 132; sekcja 21 zielona.
* **Luka:** zmęczenie podróżą w pucharach UEFA — bez źródła na wielkość i bez haka w meczu (wyjazdy krajowe — jak dotąd).

## P95 — przełożenia meczów

* **Co:** `engine/przelozeniaMeczow.ts` — rejestr przełożeń (`s.przelozenia`, maks. 30) + widok sezonu (dokłada przesunięcia UEFA
  z `s.uefa.przelozenia` i zaległe mecze `s.zaleglosc`). Haki (po jednej linii): `sezon.ts` — obie gałęzie przełożenia z powodu aury;
  `generatorSwiataReprezentacji/powolania.ts` — wniosek klubu (zgoda i odmowa). Panel `ui/mecz/PanelPrzelozen.tsx` w Terminarzu
  i w Meczach kariery zawodnika. Kolizje terminów — rozwiązuje istniejący termin rezerwowy (bez zmian w silniku).
* **Źródła (KROK 0):** art. 18 regulaminów rozgrywek 1., 2. i 3. Ligi PZPN 2026/27 (powołania w terminie FIFA — wniosek klubu,
  decyzja organu prowadzącego); przełożenia z powodu aury i pucharów — istniejące mechanizmy gry; opis w nagłówku modułu.
* **Kariera zawodnika:** wniosek składa klub (zawodnik nie ma takiego uprawnienia w regulaminach) — panel to wyjaśnia.
* **Parytet:** sekcja 133.
* **Luka:** epidemia — brak aktualnego przepisu 2026/27, nie robione.

## P103 — przerwa zimowa i obozy

* **Co:** obozy zagraniczne zimą (Turcja, Hiszpania, Cypr, Portugalia) z kosztem osobodnia i przelotu oraz sparingi z klubami
  z regionu obozu — już były (`osrodki.ts`, `oboz.ts`, `sparingi.ts`); nowe: `generatorOkresuPrzygotowawczego/turniejHalowy.ts` —
  dla poziomu ≥ 5 konkretny turniej halowy w pierwszą styczniową sobotę urlopu (rywale z `pulaRywali`, wyniki z `wynikSparingu`,
  tabela 3/1/0, poza oficjalnymi statystykami, bez wpływu na kondycję/formę). Hak w `gra.ts` (plan na starcie okresu, rozegranie
  w dniu urlopu, `przelaczTurniejHalowy` dla menedżera). Blok w `ui/SekcjeOkresu.tsx` (zawodnik — odczyt + informacja o składzie).
* **Źródła (KROK 0):** README modułu; format turnieju — regulamin organizatora (gra go nie wymyśla), brak liczb spoza silnika.
* **Parytet:** sekcja 134.
* **Luka:** koszt wpisowego turnieju — brak źródła, nie liczony.

# Partia 3 (2.1.21) — sekcje parytetu 135–139

## (1) Domknięcie luk z partii 2

* **Aura → urazy (zrobione):** `zagrajMecz` już mnożył szansę urazu przez aurę i stan boiska (`kontuzjaMn`), mecz na żywo — nie
  (różnica trybów symulowany/grany). `urazy.ts: mnoznikUrazuWarunkow` (ta sama formuła; przy normalnej aurze = 1, kalibracja bez
  zmian); hak 1 linia w `meczNaZywo.ts` (szansa urazu) + murawa gospodarza w `losujUraz` (jak w `zagrajMecz`);
  `realizmMeczu/pogodaLive.ts` niesie `Pogoda.kontuzje`. `mecz.ts` nietknięty. Parytet 135 + 10, 17–20 zielone.
* **Zmęczenie podróżą:** wyjazdy krajowe — już są (`generatorZywegoSwiata/podroz.ts`: czas jazdy, nocleg, przygody;
  `smaczki/dojazdy.ts`: > 150 km). UEFA — klub leci czarterem dzień wcześniej (`przedmeczowe.ts`); badania (Fowler i in. 2017,
  podróże w elitarnej piłce) nie pokazują istotnego spadku wydolności przy < 3 strefach czasowych, a wielkości w punktach
  kondycji brak — nie dodaję (luka udokumentowana).
* **Epidemia:** regulaminy 2026/27 bez przepisu o przełożeniach z powodu epidemii — nie robione.
* **Wpisowe turnieju halowego:** brak źródła — nie liczone.
* **Wiedza o bramkarzu rywala:** efekt w meczu działa przez wytrenowane umiejętności (`pGolKarnego`, `pGolSerii`: karne,
  refleks, sam na sam); osobnej premii „za wiedzę” nie ma w źródłach — nie dodaję.

## (2) #87 — nowe fikcyjne kluby co sezon (audyt + przegląd)

* **Audyt — już jest (#1160, `generatorNowychKlubow/`, `sezon.ts: zalozNowyKlub`):** pula prawdziwych miejscowości OSM/PRNG/TERYT
  dla WSZYSTKICH 16 województw (od 30 do 186 miejscowości), zgłoszenie do najniższej klasy podokręgu (B/C, gdzie brak — A),
  przynależność ZPN z gminy (TERC), boisko i adres z OSM, nazwa bez powtórzenia członu prawdziwego klubu, herb SVG studia,
  barwy → stroje (generator 4K, bez zmian), trener z DNA, sztab, kadra; wycofania i odnowa puli po 5 sezonach; ten sam
  silnik sezonu w obu karierach; wiadomość „🆕 Nowy klub” widoczna także w karierze zawodnika (`wiadomosciZawodnika`).
* **Nowe:** `engine/noweKlubySwiata.ts` + sekcja „Nowe kluby w świecie gry” w `ui/PrzegladLig.tsx` (ten sam ekran w obu
  karierach; dotknięcie → WidokKlubu).
* **Luki / do sesji głównej:** częstość zgłoszeń (0,9 / grupa) i wycofań (0,6) to wciąż „szacunek modelu” w `data/noweKluby.ts` —
  pomiar (`nowy-sezon nowe-kluby czestosc`) wymaga list ZPN z dwóch kolejnych sezonów (2027/28 jeszcze nie ma). Licencja
  i wymogi obiektu najniższej klasy — moduł licencji poza moim obszarem (zakaz), liczony leniwie jak dla każdego klubu.
* **Parytet:** 136.

## (3) #83 — sztab szkoleniowy (audyt)

* **Już jest (generatorSztabu, licencje.ts):** 37 ról (trenerzy, medyczni, organizacja, skauting, klub/obiekt, akademia);
  drabiny kwalifikacji zgodne z Konwencją Trenerską UEFA i PZPN: Grassroots C → UEFA C/B/A/Pro, UEFA Goalkeeper B/A,
  UEFA Youth B, UEFA Elite Youth A; ważność 3 lata i doszkalanie; kursy i koszty; wymogi wg szczebla (uchwały PZPN + regulaminy
  ZPN KP, WM, WLKP, LUBL 2026/27), P.21 dla I ligi; wpływ na trening i mecz (`efekty.ts`, `wplyw.ts`, `poziomSztabu`); rynek
  kandydatów, negocjacje, kuszenie przez inne kluby; kluby AI — deterministyczny sztab z tego samego katalogu (`personelKlubu`);
  kariera zawodnika — ten sam ekran `Sztab` (odczyt).
* **Pomiar:** 150 pierwszych trenerów AI — 1 poniżej wymogu: Odra Opole (UEFA A w 1. Lidze, wymagana Pro; licencja z danych
  klubu, AI nie ma okresu P.21) → „Znalezione u innych” (dane klubów).
* **Nowego kodu nie dodaję** — brak luki w moim obszarze, której nie pokrywa istniejący moduł. Parytet 137 pilnuje stanu.

## (4) Audyt „jednego organizmu” w UI (MS/MG/ZS/ZG)

* MS = MG i ZS = ZG — te same ekrany (tryb gry nie zmienia UI kariery); porównanie menedżer ↔ zawodnik:
  10 ekranów mojego obszaru (`PanelSzatni` z obciążeniami, regeneracją, mentoringiem, kryzysem i rehabilitacją,
  `PanelPrzedmeczowy`, `TestyPrzygotowan`, `PlanNauki`, `RozwojMinuty`, `PanelPrzelozen`, `SekcjeOkresu`, `PrzegladLig`,
  `Sztab`, `PierscienOVR`) wpiętych w obu karierach; ekrany menedżera w karierze zawodnika — na kopii stanu (`kopiaDoOdczytu`).
* Hub „Więcej” vs „Świat” zawodnika: tylko u menedżera — dziennik, finanse, kariera, sklep, sponsorzy, trening, gra
  wieloosobowa (decyzje klubu albo własne zakładki zawodnika: portfel, trening, dziennik). Różnic do naprawy w moim obszarze brak.
* Parytet 138 pilnuje stanu.

## Znalezione u innych (partia 3)

* Dane klubów: Odra Opole — pierwszy trener z UEFA A w 1. Lidze (wymagana Pro); kluby AI nie mają okresu P.21 → raz sprawdzić dane.
* `data/noweKluby.ts`: częstość nowych/wycofanych klubów to szacunek (0,9 / 0,6) — pomiar po publikacji list ZPN 2027/28.
* Wydanie (ekran startowy): budynki w tle sceny stadionu — gołe prostopadłościany (zasada 4).

# Partia 4 (2.1.22) — sekcje parytetu 139, 230–239

## (1) Parytet urazów: mecz symulowany = na żywo

* **Przyczyna:** dwie ścieżki. Symulacja: `meczBaza 0,18 × aura × boisko (murawa, stan płyty, szczebel) × sztab medyczny` na drużynę
  na mecz. Na żywo: stałe 0,0016 / min (bez boiska i sztabu, inny wybór poszkodowanego — bez „profesjonalisty”, ciężki uraz
  zawsze 15%), losowanie także w doliczonym czasie, a do tego osobne wstrząśnienia ze zderzeń głowami (lista2Reszta), które
  w symulacji są typem urazu w tej samej puli.
* **Pomiar przed (moja uprząż, 300 par na szczebel, ta sama aura):** symulacja wyżej na 8 z 9 szczebli (średnio +0,05;
  zgodnie z P52 agenta IFAB). **Po (400 par):** różnice −0,04…+0,055, wszystkie w szumie, znaki mieszane.
* **Zmiana:** nowy `engine/urazyMeczu.ts` (mnożnik meczu, szansa drużyny, szansa na minutę regulaminową, waga poszkodowanego,
  szansa ciężkiego urazu, stałe zderzeń głowami). `mecz.ts` — 4 wiersze zastąpione wywołaniami (wartości i kolejność losowań
  bez zmian), `meczNaZywo.ts` — 1 blok, `lista2Reszta/naZywo.ts` — 2 stałe z modułu. Wzorem jest symulacja (kalibrowana);
  przepis: 2 × 45 min (IFAB, Przepis 7). `KALIBRACJA.urazy.naZywoNaMinute` — już nieużywane (zostawione, plik kalibracji).
* **Parytet:** 139 (+135 zaktualizowana; 10, 17–21, 129 zielone).

## (2) Licencje pierwszych trenerów klubów AI

* **Co:** `karuzelaTrenerska/tymczasowi.ts: kontrolaLicencjiAI` (co kolejkę, z `tydzienTymczasowych` ← `trenerzyWTrakcie` ←
  `zagrajKolejke`; obie kariery) — ta sama reguła co dla gracza i trenerów tymczasowych: Ekstraklasa i 1. Liga — 30 dni
  (P.21 ust. 2), niżej — licencja o stopień niższa do końca rundy (zgoda warunkowa), większa różnica — kara za mecz
  (taryfikator KARA_MECZ) i następca przed kolejnym meczem. Następca z rynku (`obsadzWakat`, licencja ≥ wymogu). Dane startowe
  (prawdziwe osoby) bez zmian — reguła działa w grze. Stan: `StanKaruzeli.brakLicAI`.
* **Pomiar:** 3 ścieżki × sezon: na starcie 1 klub poniżej wymogu (Odra Opole, UEFA A w 1. Lidze) → po 4 kolejkach (30 dni)
  trener z UEFA Pro; po sezonie 0 poniżej wymogu; bez powtórnych wymian.
* **Źródła (KROK 0):** Podręcznik licencyjny PZPN dla I ligi, P.08 i P.21 (już w `uprawnieniaTrenera.ts`); zgoda warunkowa —
  istniejąca `zgodaDla` (opis w nagłówku tymczasowi.ts). **Parytet:** 230; 16–19, 22, 137 zielone.

## (3) Test E2E 4 karier w przeglądarce (iPhone 17 Pro Max, pion)

* **Przebieg (scripts/testy-gry/e2e4):** MS, MG, ZS, ZG — po 60 dni gry: MS 6 meczów, MG 6 (4 na żywo), ZS 5, ZG 6 (5 na żywo);
  każda zakładka × 2 (start i po 60 dniach), zapis → menu → wczytanie — wszystkie 4 OK; **0 błędów JS**, 0 tekstów z
  `undefined`/`NaN`. Ok. 150 zrzutów przejrzanych.
* **Poprawione (mój obszar):** (1) sparing — wszyscy zawodnicy z tą samą notą (6,2 + forma… przy formie 0 identyczna) → wagi
  meczu symulowanego (`sparingRelacja.ts`, WAGI_SYM); (2) przebieg meczu — „opatrywany na boisku po faulu…” bez nazwiska
  (`mecz/Relacja.tsx`); (3) kafelek Liga „Kolejka 0 z 26” przy nagłówku „kolejka 1/26” → „Rozegrane kolejki: 0 z 26”;
  (4) waga „78.59 kg” (kropka, 2 miejsca) → zaokrąglona (karta zawodnika, podgląd klubu UEFA). Parytet 231.
* **Do sprawdzenia (mój obszar, następny krok):** kondycja zawodnika po 60 dniach niska w obu wersjach (ZS 58%, ZG 33%) przy
  statusie „Gotowy do gry” — jedna próba nie dowodzi różnicy trybów; pomiar silnikiem w kolejnym kroku.
* **Znalezione u innych:** (a) mecz na żywo w pionie — §7/D10 wymaga automatycznego poziomu (sesja 4/7); (b) menu „Zawodnik” —
  sylwetka piłkarza w tle z prostokątnymi kończynami (D5); (c) ekran startowy — budynki tła jak prostopadłościany (D5);
  (d) podgląd postaci 3D w kreatorze zawodnika — niska jakość ciała i stroju względem D2 (sesja 5).
* **Pomiar kondycji (silnik, 40 par × 3 szczeble, start 95):** po meczu symulowanym XI ma średnio 76,9–78,1, po meczu na żywo
  80,0–81,2 — na żywo spada o ok. 3 pkt mniej (kierunek odwrotny niż w ZG, więc niska kondycja z przeglądarki ma inne źródło:
  więcej minut/mecze z rzędu). Kondycja w meczu = kalibracja silnika meczu (sesja 1) → zgłoszone, nie zmieniane.

# Partia 5 (2.1.22) — sekcje 232–239

## (1) Muzyka w menu — globalny menedżer

* **Przyczyna:** start na jednym `pointerdown` (once) w MenuGlowne i App — gdy kontekst audio nie ruszył (iOS) albo został
  zawieszony (tło, blokada), nic go nie wznawiało; planowanie 0,18 s naprzód + `setInterval` 30 ms → przestój strony (ciężki
  ekran, symulacja dnia) urywał muzykę; wyciszenie bez licznika.
* **Zmiana (`ui/muzyka.ts`):** `zainstalujMuzyke()` raz w App.tsx — gest w dowolnym miejscu (pointerdown/up, touchend, click,
  keydown) i `visibilitychange`/`pageshow`/`focus` wznawiają kontekst i odtwarzanie, dopóki muzyka jest włączona (localStorage);
  w tle `suspend`; planowanie 1,2 s naprzód i pomijanie zaległych kroków; wyciszenie z licznikiem (mecz i trening na żywo).
  Usunięte starty z ekranów (MenuGlowne, App).
* **Test:** parytet 232 (źródła) + `scripts/testy-gry/e2e4/muzyka.js` (Playwright): przed gestem cisza, po dotknięciu gra,
  33 ekrany — gra cały czas, tło → wstrzymana, powrót → gra, wyłączenie trwałe po przeładowaniu, włączenie → gra. **OK.**

## (2) Jedno zmęczenie meczowe

* **Przyczyna:** na żywo 12–22/90 na każdą minutę (także doliczoną), bez murawy i sztabu, +3 w przerwie → ~3 pkt mniej zmęczenia.
* **Zmiana:** `engine/zmeczenieMeczu.ts` (mnożnik: taktyka, styl, wytrzymałość, murawa, sztab; na żywo — minuty regulaminowe,
  regeneracja w przerwie wliczona). `mecz.ts` — te same wartości i kolejność losowań. Usunięte `KALIBRACJA.urazy.naZywoNaMinute`.
* **Pomiar (grający 90 min, bez schłodzenia):** różnica −0,24…+0,17 pkt na 9 szczeblach (było ~3). Okrzyki trenera na żywo
  i przerwy na schłodzenie w upale — świadomie poza wspólną ścieżką (zdarzenia meczu na żywo). Parytet 233; 10, 16–20, 92,
  129, 135, 139 zielone.

## (3) Audyt danych rzeczywistych (4 ścieżki, ~560 klubów + E2E 4 karier)

* **Czysto:** bramkarz w XI — 1 w każdym meczu; sztab — 0 ogólnikowych nazwisk; prawdziwe kluby — 100% z oryginalnym herbem;
  E2E — 0 tekstów `undefined/NaN/[object Object]/null zł` (dodane „0 z 0”). Jednoczłonowe nazwiska (Josema, Luquinhas) — prawdziwe.
* **Naprawione:** (1) kadry AI 18 przy ławce 9 (III liga, część IV ligi) → minimum = pełny protokół szczebla
  (`zmiany.ts: zmianySzczebla / kadraProtokolu`; uzupełnianie AI, `brakiKadry`, próg sprzedaży AI i ofert dla gracza);
  (2) mecze tła modelem na żywo dostawały przepisy zmian SZCZEBLA GRACZA (np. Ekstraklasa z ławką 7 i zmianami powrotnymi,
  gdy gracz w klasie A) → przepisy szczebla gospodarza (mecze z udziałem gracza bez zmian). Parytet 234; 10, 16–20, 22, 135,
  139, 233 zielone.
* **Znalezione u innych:** drużyny rezerw („II”) poniżej protokołu (14–18/18–20) — uzupełnia je `rezerwyKlubu` (poza moim
  obszarem).

# Partia 6 (2.1.22) — sekcje 235–239

## (1) Magazyn i offline
* **Było:** service worker (rdzeń wersji, trwała pamięć `dz-pliki`, paczki, DOCIAGNIJ, postęp aktualizacji), fetch dociąga brakujące.
* **Nowe (`ui/magazyn/`):** `strazMagazynu` (start; wyczyszczenie wykrywane znacznikiem w pamięci plików — service worker odtwarza
  `dz-pliki` przy pierwszym zapytaniu, więc samo `caches.has` nie wystarcza), `poprosOTrwalosc` (pierwszy gest), `stanMagazynu`
  (estimate), `pobierzZasoby` + `PasekPobierania` (API dla scen 3D — sesja 4 decyduje CO pobrać wg profilu, moduł JAK i GDZIE),
  `PodpowiedzInstalacji` (iOS Safari). Źródła w README modułu (Storage Standard, WebKit 2023, Apple, MDN).
* **Test `e2e4/magazyn.js` (service worker włączony):** kariera → skasowanie CAŁEJ Cache Storage → przeładowanie: wykryte,
  gra sama wraca do kariery (ten sam dzień), pamięć odbudowana, 0 błędów JS — **OK**.
## (2) Zapis meczu 3D
* Już jest: zapis odporny (P117: suma kontrolna, roboczy klucz, pierścień 3 kopii), autozapis na visibilitychange/pagehide
  (`stabilnosc/wznowienie.ts`), zapis meczu na żywo w trakcie (`dz_mecz_live`, „▶ Wznów (min')”). Brak: stan RNG i fizyki
  piłki/siatki — mecz na żywo losuje z Math.random (wznowienie gra dalej, ale nie „krok w krok”); migawka fizyki wymaga API
  sesji 4 → do uzgodnienia.
## (3) Menu pauzy (wzorzec N5, N9)
* `ui/mecz/MenuPauzy.tsx` (przycisk ☰ w meczu na żywo): Statystyki (paski xG, strzały, posiadanie, rożne, faule, spalone
  z protokołu), Skład (boisko, numery, noty), Formacja (podgląd ustawień, „Zastosuj” — `zmienTaktyke`, tylko menedżer),
  Dźwięk (−/+: mecz, efekty boiska, trybuny, muzyka), „Wznów”. Pion i poziom; zrzuty porównane ze wzorcem przed pushem.
  Bez atrap: brak suwaka komentatorów (nie ma ustawienia głośności komentarza), brak HUD/Sterowania (minimapa, tor podania,
  układ przycisków — mecz grany sesji 4). Skład: wspólne boisko i karty z ekranu „Ustaw skład” (BoiskoGrafika, KartaBoisko),
  rozstawienie wg slotów formacji (taktyka.ts: siatkaFormacji + mecz.ts: przydzielSloty) — 4-2-3-1 jako 4-2-3-1.
## (4) Słabe profile (e2e4, `DZ_PROFIL=se2|xr|android`, dławienie CPU ×4/×3/×6)
* 6 przebiegów (SE2: MS, ZG; Android: MG, ZS; XR: ZS, MG) × 30 dni: **0 błędów JS**, kariery idą, zapis/wczytanie OK.
* Płynność menu: osobno (bez obciążenia) iPhone 17 Pro Max 53–60 kl./s, SE2 (CPU ×4) 32–47; w przebiegach równoległych
  z budowaniem strony liczby zaniżone (9–46) — do ponownego pomiaru na spokojnej maszynie. Długie zadania do ~450 ms tuż po
  wejściu na pulpit (SE2) — do analizy.
