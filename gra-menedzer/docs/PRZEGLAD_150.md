# Dziewiątka — przegląd całej gry: 150 punktów rozwoju i naprawy (22.12.2026)

Przegląd był tylko do odczytu, w kodzie nic nie zmieniałem. Punkty opisują to, co widać w kodzie (gałąź wt_2115, `src/engine`, `src/ui`).
**Nie powtarzają** tego, co już jest zaplanowane: komentatorów K1–K14, spikerów S1–S8, unikalności ludzi L1–L4, strojów A–Z i audytu strojów,
herbów 3D, flag kibiców i zniknięte funkcje, siły rezerw, listy 50 punktów hali i plaży (punkty P121–P150 nie dublują żadnego z nich), nowego silnika meczu według klipów,
konstrukcji stadionu ULTRA, kibiców ULTRA ani 4K/auto-jakości.

**4 kariery 1:1:** każdy punkt obejmuje menedżera symulowanego (MS), menedżera granego (MG), zawodnika symulowanego (ZS) i zawodnika granego (ZG).
Logika powstaje w jednym module, a widok idzie wszędzie. Gdzie kariery różnią się tylko tym, *kto decyduje*, dopisałem to w opisie.
**KROK 0:** przy każdym punkcie najpierw trzeba sprawdzić w oficjalnym dokumencie podany organ i źródło. „do weryfikacji w KROKU 0” oznacza,
że nie jestem pewien konkretnego dokumentu albo artykułu, więc nic nie wpisałem z pamięci.
**Stan obecny %** to moja ocena, ile z punktu już jest w grze. **⭐** to ważność: ⭐⭐⭐ pilne lub błąd, ⭐⭐ ważne, ⭐ dopracowanie.

## Podsumowanie

| Obszar | Punkty | Liczba | w tym ⭐⭐⭐ |
|---|---|---|---|
| A. Przepisy gry IFAB w logice meczu | P1–P18 | 18 | 6 |
| B. Sędziowie, VAR, dyscyplina | P19–P28 | 10 | 3 |
| C. Taktyka i inteligencja trenerów AI | P29–P42 | 14 | 2 |
| D. Mecz: statystyki, relacja, ekrany meczu (bez nowego silnika 3D) | P43–P52 | 10 | 3 |
| E. Zawodnicy: rozwój, trening, zdrowie | P53–P66 | 14 | 1 |
| F. Transfery, kontrakty, agenci | P67–P80 | 14 | 4 |
| G. Finanse, licencje, właściciele, ekonomia | P81–P92 | 12 | 3 |
| H. Rozgrywki, tabele, kalendarz, puchary, UEFA, kadry | P93–P106 | 14 | 2 |
| I. Parytet 4 karier i kariera zawodnika | P107–P114 | 8 | 4 |
| J. Interfejs, zapis, dostępność, dane | P115–P120 | 6 | 1 |
| **Razem piłka 11-osobowa (ULTRA)** | P1–P120 | **120** | 29 |
| K. Futsal (STRESZCZONE) | P121–P135 | 15 | 3 |
| L. Beach soccer (STRESZCZONE) | P136–P145 | 10 | 2 |
| M. Hala i plaża: wspólne (STRESZCZONE) | P146–P150 | 5 | 1 |
| **Razem hala i plaża** | P121–P150 | **30** | 6 |
| **RAZEM** | | **150** | 35 |

---

## PIŁKA 11-OSOBOWA (ULTRA)

### A. Przepisy gry IFAB w logice meczu

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P1 | Przepisy | **Rzut sędziowski (Przepis 8) nie istnieje.** W silniku nie ma ani jednego wystąpienia (`meczNaZywo.ts`, `mecz.ts`). Trzeba go dodać: piłka dla bramkarza w polu karnym albo dla drużyny, która ostatnia jej dotknęła, rywale 4 m dalej, sytuacje po urazie i po trafieniu sędziego. | IFAB, Przepisy Gry 2026/27, Przepis 8 | 0 | ⭐⭐⭐ |
| P2 | Przepisy | **Procedura rzutu karnego (Przepis 14):** powtórka po wbiegnięciu w pole karne albo po zejściu bramkarza z linii, niezamierzone podwójne dotknięcie, rzut wolny pośredni przy naruszeniu przez strzelca. Dziś karny to tylko szansa gola (`pGolKarnego`). | IFAB, Przepis 14 (zmiana o podwójnym dotknięciu: do weryfikacji w KROKU 0, czy weszła w 2025/26) | 15 | ⭐⭐⭐ |
| P3 | Przepisy | **Rzuty wolne pośrednie (Przepis 12/13):** gra niebezpieczna, przeszkadzanie bez kontaktu, bramkarz trzymający piłkę po podaniu nogą od partnera, piłka „z ręki do ręki”. W silniku nie ma przewinień pośrednich, zostaje tylko „faul”. | IFAB, Przepisy 12 i 13 | 10 | ⭐⭐⭐ |
| P4 | Przepisy | **Bramka bezpośrednio z wrzutu i z rzutu od bramki do własnej siatki się nie liczy** (wrzut i rzut rożny). Nie ma tej reguły i nie ma żadnego zdarzenia, które by ją uruchamiało. | IFAB, Przepisy 15 i 16 | 0 | ⭐⭐ |
| P5 | Przepisy | **Seria rzutów karnych (Przepis 10):** wyrównanie liczby wykonawców po czerwonej kartce lub urazie, bramkarz zastępczy, kolejność bez powtórek, zawodnicy uprawnieni tylko z boiska w chwili końca meczu. Kod do sprawdzenia: `krokKarnych` / `startKarnych`. | IFAB, Przepis 10.3 | 50 | ⭐⭐ |
| P6 | Przepisy | **Korzyść (Przepis 5):** zdarzenie z „puszczoną korzyścią”, kartka pokazana przy najbliższej przerwie i powrót do przewinienia, gdy korzyść nie nastąpiła w ciągu kilku sekund. Dziś faul zawsze przerywa grę. | IFAB, Przepis 5.3 | 25 | ⭐⭐ |
| P7 | Przepisy | **Kartki dla osób funkcyjnych (Przepis 5/12):** trener lub asystent dostaje żółtą lub czerwoną w trakcie meczu (protesty, wyjście ze strefy technicznej), sędzia odsyła na trybuny, nie można się kontaktować z ławką. Dyscyplina sztabu po meczu już istnieje (`generatorDyscypliny`), ale w meczu na żywo takiego zdarzenia nie ma. | IFAB, Przepis 5.3; PZPN, Regulamin Dyscyplinarny | 35 | ⭐⭐ |
| P8 | Przepisy | **Pełna lista powodów kartek:** w meczu na żywo żółta dostaje 3–4 opisy („faul na dryblującym”, „spóźnione wejście”, „faul taktyczny”). Brakuje: symulacji, zdjęcia koszulki po golu, opóźniania wznowienia, niezachowania odległości, protestów, wejścia bez zgody sędziego. | IFAB, Przepis 12.3 | 30 | ⭐⭐⭐ |
| P9 | Przepisy | **Ręka (Przepis 12):** w regułach brak rozróżnienia: ręka powiększająca obrys ciała, ręka przypadkowa tuż przed golem atakującego, ręka obrońcy w polu karnym (karny i kartka tylko przy DOGSO/SPA). | IFAB, Przepis 12.1 | 30 | ⭐⭐ |
| P10 | Przepisy | **Spalony — komplet sytuacji:** spalony bierny (przeszkadzanie bramkarzowi w polu widzenia), „celowe zagranie” obrońcy, które kasuje spalonego, brak spalonego z wrzutu, rzutu rożnego i rzutu od bramki. Model spalonego z pozycji już jest (`silnikSymulacja/spalony.ts`). | IFAB, Przepis 11 | 55 | ⭐⭐ |
| P11 | Przepisy | **Doliczony czas wyliczany z przerw** (zmiany, urazy, VAR, gole, celebracje, gra na czas), a nie z kilku stałych. `dolicz()` dodaje stałe ułamki. Do tego komunikat czwartego sędziego. | IFAB, Przepis 7.3 | 40 | ⭐⭐ |
| P12 | Przepisy | **Przerwa na schłodzenie i nawodnienie** w upale, z progiem temperatury według regulaminu rozgrywek (FIFA/UEFA i komunikaty PZPN), z wpływem na zmęczenie i doliczony czas. | FIFA/UEFA, protokoły medyczne; PZPN, komunikat o upałach (do weryfikacji w KROKU 0) | 30 | ⭐ |
| P13 | Przepisy | **Zasady IFAB 2026 także w meczach symulowanych:** Law 5.3 (minuta poza boiskiem), odliczanie 5 sekund i 8 sekund bramkarza działają tylko w `meczNaZywo.ts` (`przepisyIfab2026`), w `mecz.ts` i w szybkim trybie tła ich nie ma. Raporty MS i ZS mają przez to mniej zdarzeń niż MG i ZG. | IFAB 2026/27 | 50 | ⭐⭐⭐ |
| P14 | Przepisy | **Zdarzenia z przepisów losowane hashem, oderwane od sytuacji:** Law 5.3 i 5 sekund losują się z prawdopodobieństwem na minutę (`u01Sprzetu(...) < 0.006`), a nie po realnym faulu, wrzucie czy rzucie od bramki. Trzeba je powiązać z sekwencją akcji (`m.sekwencja`). | IFAB 2026/27 | 30 | ⭐⭐⭐ |
| P15 | Przepisy | **Wymiana zawodnika z wstrząśnieniem mózgu** jako pełny protokół: dodatkowa zmiana dla obu drużyn, osobny limit, wpis do protokołu. Dziś jest tylko funkcja `zmianaWstrzasnieniaGracza` dla gracza; sprawdzić AI i symulację. | IFAB, protokół trwałych zmian przy urazie głowy; regulaminy PZPN/UEFA (do weryfikacji w KROKU 0) | 45 | ⭐⭐ |
| P16 | Przepisy | **Wymogi wobec boiska przed meczem (Przepis 1):** oznakowanie, siatki, chorągiewki, stan murawy. Delegat lub sędzia może nie dopuścić do gry, wtedy mecz przełożony albo walkower według regulaminu. Łączyć z modułem `murawa`. | IFAB, Przepis 1; PZPN/ZPN, regulaminy rozgrywek | 30 | ⭐ |
| P17 | Przepisy | **Zawodnik wchodzący bez zgody, osoba z zewnątrz, piłka nr 2 na boisku** (Przepis 3): rzadkie zdarzenia z prawidłowym wznowieniem i bramką uznaną lub nieuznaną. | IFAB, Przepis 3.9 | 0 | ⭐ |
| P18 | Przepisy | **Asystent przepisów w trakcie meczu:** wyjaśnienie każdej decyzji sędziego z numerem przepisu (dziś `asystentPrzepisow.ts` tłumaczy tylko, czemu zawodnik nie gra, i wymogi przed meczem). | IFAB; PZPN | 20 | ⭐⭐ |

### B. Sędziowie, VAR, dyscyplina

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P19 | VAR | **Pełny protokół VAR w logice:** tylko „oczywisty i ewidentny błąd”, cztery kategorie, sprawdzenie a analiza, przegląd na monitorze (OFR) a decyzja tylko z wozu (fakty), czas przeglądu wliczany do doliczonego. Fraza „clear and obvious” nie występuje w silniku. | IFAB, Protokół VAR (Przepisy Gry) | 45 | ⭐⭐⭐ |
| P20 | VAR | **Gdzie jest VAR, według szczebla i rozgrywek:** Ekstraklasa, 1. Liga (zakres do sprawdzenia), STS Puchar Polski od określonej rundy, puchary UEFA (od której rundy) i kadry. W klasach niższych VAR-u nie ma. Jedna tabela źródłowa dla wszystkich 4 karier. | PZPN, Kolegium Sędziów (do weryfikacji w KROKU 0); UEFA, regulaminy rozgrywek | 50 | ⭐⭐⭐ |
| P21 | Sędziowie | **Charakter sędziego wpływa na mecz:** surowość (liczba kartek), próg fauli i korzyści, styl przy spalonych. Dziś sędzia wpływa głównie na błędy spalonego (`obsadaSedziowska.bledySpalonego`). Profil budowany z ocen obserwatorów (`generatorSedziow/oceny.ts`). | PZPN, Kolegium Sędziów (oceny obserwatorów) | 35 | ⭐⭐ |
| P22 | Sędziowie | **Skład zespołu sędziowskiego według szczebla:** w klasach A–C bez asystentów z obsady (asystenci klubowi), czwarty sędzia od określonej ligi, AVAR, sędziowie bramkowi w UEFA. Jest model „bez asystentów” jako uproszczenie (`obsadaSedziowska.ts:13`); trzeba go oprzeć na regulaminach ZPN. | ZPN, regulaminy rozgrywek; UEFA | 55 | ⭐⭐ |
| P23 | Dyscyplina | **Rzut monetą i wybór stron** przed meczem i przed serią karnych (kapitanowie): logika i wpis do relacji. Dziś jest tylko w 5 plikach jako tekst. | IFAB, Przepis 8.1 i 10.2 | 30 | ⭐ |
| P24 | Dyscyplina | **Zakaz rejestracji zawodników (FIFA/PZPN) za długi wobec zawodników i klubów:** sankcja z okienkiem płatności, blokada transferów przychodzących, zniesienie po spłacie. W `kontrakty/spory.ts` są tylko ślady. | FIFA, Kodeks Dyscyplinarny i RSTP (art. 24/12bis — numer do weryfikacji w KROKU 0); PZPN, Izba ds. Rozwiązywania Sporów | 25 | ⭐⭐⭐ |
| P25 | Dyscyplina | **Przedawnienie i kasowanie żółtych kartek** (po fazie sezonu, przed fazą pucharową, w UEFA po ćwierćfinale), osobne liczniki dla rozgrywek. Sprawdzić w `generatorDyscypliny/przepisy.ts` (PAUZA_ZA_NAPOMNIENIA) dla każdej rozgrywki. | UEFA, regulaminy UCL/UEL/UECL; PZPN, RD i regulaminy | 55 | ⭐⭐ |
| P26 | Dyscyplina | **Odwołania od kar z realną procedurą:** termin, opłata, skład organu II instancji, odroczenie wykonania kary, decyzja z uzasadnieniem. Jest `TERMIN_ODWOLANIA`; brakuje przebiegu i skutku. MS i ZS: decyzję podejmuje AI lub klub. | PZPN, Regulamin Dyscyplinarny (Komisja Odwoławcza); ZPN, wydziały dyscypliny | 35 | ⭐⭐ |
| P27 | Dyscyplina | **Kary za dyskryminację i rasizm** (zatrzymanie meczu w 3 krokach, mecz bez publiczności, odjęcie punktów). Jest tylko 8 trafień, bez procedury trzech kroków w meczu. | UEFA, Przepisy Dyscyplinarne art. 14; FIFA, Kodeks Dyscyplinarny; PZPN, RD | 20 | ⭐⭐ |
| P28 | Dyscyplina | **Pomyłka co do osoby i anulowanie kartki po meczu** (Komisja Ligi lub wydział dyscypliny na podstawie nagrania), także kara za symulację dowiedzioną po meczu. | PZPN, RD; Ekstraklasa SA, Komisja Ligi | 20 | ⭐ |

### C. Taktyka i inteligencja trenerów AI

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P29 | Taktyka | **Osobne fazy gry:** ustawienie w posiadaniu i bez piłki (np. 4-3-3 w ataku, 4-4-2 w obronie) oraz przejścia po stracie i po odbiorze. Dziś jest jedna `Taktyka.formacja`, a `silnikSymulacja/blok.ts` liczy tylko blok obronny. | — (taktyka, bez przepisu) | 25 | ⭐⭐⭐ |
| P30 | Taktyka | **Brakujące formacje:** 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1 (w `mecz.ts` FORMACJE jest 15). Każda z prawdziwymi slotami i rolami. | — | 70 | ⭐ |
| P31 | Taktyka | **Więcej instrukcji indywidualnych:** dziś 9 (`INSTRUKCJE_ZAW`). Brakuje: krycie konkretnego rywala, pressing wyzwalany, gra pod nogi / za plecy, wykonawca wrzutów, „nie wdawaj się w pojedynki”, bramkarz: krótkie i długie wznowienia, wychodzenie do dośrodkowań. | — | 40 | ⭐⭐ |
| P32 | Taktyka | **Edytor stałych fragmentów:** warianty rożnych (strefa / krycie / mieszane, blok, krótki), rzutów wolnych (zasłona, mur rywala 3+ zawodników, 1 m od muru według IFAB), wrzutów długich. Warianty muszą wpływać na model wyniku. W `generatorTaktyki` są tylko wykonawcy i ogólne SFG. | IFAB, Przepis 13 (mur, 1 m) | 35 | ⭐⭐ |
| P33 | AI | **Trener AI przygotowuje plan pod rywala:** analizuje formę i styl rywala (raport skauta, wyniki), dobiera taktykę na mecz, inaczej gra u siebie i na wyjeździe. Dziś reaguje głównie w meczu (`trenerMeczu.formacjaNaWynik`). | — | 35 | ⭐⭐⭐ |
| P34 | AI | **Rotacja składu przez AI w tygodniu z dwoma meczami** (puchar plus liga, UEFA), z planem minut i ochroną zawodników zagrożonych pauzą za kartki przed ważnym meczem. | — | 30 | ⭐⭐ |
| P35 | AI | **Zmiany AI zgodne z regulaminem okienek:** sprawdzić, czy AI wykorzystuje okienka (3 przerwy plus przerwa w połowie) tak jak gracz, z podwójnymi zmianami i ze zmianą „na czas” w doliczonym. Reguły są w `zmiany.ts`, potrzebny test parytetu AI i gracza. | PZPN R123 art. 7; ZPN, regulaminy (w kodzie) | 60 | ⭐⭐ |
| P36 | AI | **AI chroni wynik i gra na czas w granicach przepisów:** zmiany w doliczonym, zwalnianie wznowień, za co sędzia daje kartkę (Przepis 12) i dolicza czas (P11). | IFAB, Przepisy 7 i 12 | 30 | ⭐ |
| P37 | Taktyka | **Kontra-taktyka i „mecz szachowy”:** gdy gracz zmienia ustawienie, AI odpowiada po kilku minutach zależnie od bystrości (`bystroscAI`), a nie tylko na wynik. | — | 30 | ⭐⭐ |
| P38 | Taktyka | **Znajomość taktyki rośnie z treningiem i maleje po zmianie:** jest `kluczZnajomosci`; trzeba to pokazać graczowi (pasek znajomości dla formacji i instrukcji) i dać ten sam efekt AI przy zmianie trenera. | — | 50 | ⭐⭐ |
| P39 | Taktyka | **Odprawa przedmeczowa z danymi:** mocne i słabe strony rywala, jego wykonawcy SFG, ostatnie 5 meczów, prawdopodobny skład. Jest `bonusRaportuRywala`, ale ekran jest ubogi. | — | 40 | ⭐⭐ |
| P40 | AI | **Styl gry klubu (tożsamość) budowany latami:** zarząd i kibice oczekują stylu, akademia uczy pod styl, nowy trener spoza stylu ma trudniej. | — | 25 | ⭐ |
| P41 | AI | **Rynek AI według potrzeb taktycznych:** klub AI kupuje zawodnika na brakującą rolę w swojej formacji, a nie tylko „najlepszego dostępnego”. | — | 35 | ⭐⭐ |
| P42 | Taktyka | **Kapitan i lider na boisku wpływają na reakcje po stracie gola** (morale w trakcie meczu, skłonność do kartek). Kapitanowie istnieją (`kapitanowie/`); brak efektu w modelu minutowym. | IFAB / PZPN — „tylko kapitan” (już w kodzie) | 40 | ⭐ |

### D. Mecz: statystyki, relacja, ekrany meczu (bez nowego silnika 3D)

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P43 | Statystyki | **Ziarno losowania meczu:** `meczNaZywo.ts` woła `Math.random()` około 60 razy (`losuj.ts` to globalny `Math.random`). Mecz nie jest powtarzalny po wczytaniu zapisu, co pozwala „przegrywać do skutku”, a test parytetu 4 karier nie może porównać meczu 1:1. Rozwiązanie: ziarno w zapisie. | — (spójność silnika) | 30 | ⭐⭐⭐ |
| P44 | Statystyki | **Pełne statystyki meczu dla obu drużyn:** podania i celność, wejścia w pole karne, pojedynki w powietrzu i na ziemi, przechwyty, wybicia, interwencje bramkarza, faule, spalone. Wspólny rejestr `statystykiLigowe/rejestr.ts` dla meczu na żywo i szybkiego. | — | 55 | ⭐⭐ |
| P45 | Statystyki | **Mapa strzałów i mapa ciepła z danych akcji** (`m.sekwencja` ma x/y) w relacji i po meczu, identycznie w MS i ZS (dziś tylko 4 pliki z mapą strzałów). | — | 25 | ⭐⭐ |
| P46 | Statystyki | **Ocena zawodnika z rozpisaniem**, za co plus i za co minus (gole, straty, pojedynki, błędy prowadzące do gola), także w ZS, żeby gracz-zawodnik rozumiał notę. | — | 35 | ⭐⭐⭐ |
| P47 | Relacja | **Protokół meczowy jak w Extranecie:** skład, ławka, sztab, zmiany z minutą, kartki z powodem, sędziowie, delegat, widzowie, uwagi. Do tego wydruk lub widok po meczu (`kartaMeczu.ts` ma 120 linii). | PZPN, Extranet / protokół zawodów | 50 | ⭐⭐ |
| P48 | Relacja | **Ekran przerwy z analizą:** co działa, a co nie (strefy strat, xG na tle stylu), z rekomendacją asystenta; dla ZS i ZG: uwagi trenera AI do zawodnika (`mowaWPrzerwie`). | — | 40 | ⭐⭐ |
| P49 | Statystyki | **Statystyki w przeliczeniu na 90 minut** (gole, asysty, xG, podania kluczowe) w profilu, skautingu i porównaniach. W silniku jest tylko 2 trafień. | — | 10 | ⭐⭐ |
| P50 | Relacja | **Powtórka meczu z zapisu zdarzeń** (oś czasu: kliknięcie w minutę pokazuje sytuację na boisku 2D). Wymaga ziarna z P43. | — | 15 | ⭐ |
| P51 | Relacja | **Mecze innych drużyn z relacją na żywo** („wyniki z innych boisk” z bramkami w trakcie, wpływ na tabelę na żywo w ostatniej kolejce). | — | 35 | ⭐⭐ |
| P52 | Statystyki | **Szybki tryb tła a mecz gracza:** tryb „szybki” (`silnikSymulacja/hakTla.ts`) liczy mecze innych prostszym modelem. Trzeba zmierzyć, czy rozkład wyników, kartek i urazów jest taki sam, i ostrzec gracza o różnicach. | — | 50 | ⭐⭐⭐ |

### E. Zawodnicy: rozwój, trening, zdrowie

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P53 | Trening | **Obciążenie treningowe z monitoringiem** (ostre i przewlekłe, ACWR): ryzyko urazu rośnie przy skokach obciążenia, zalecenia sztabu. Są `mikrocykl` i `GPS`; trzeba spiąć je z `urazy.ts`. | — (metodyka; nie przepis) | 40 | ⭐⭐ |
| P54 | Zdrowie | **Testy medyczne przed transferem i umową:** wynik może obniżyć kwotę, opóźnić podpis albo go zerwać. W grze nie ma ani jednego wystąpienia. | FIFA RSTP (umowa nie może zależeć od wyniku badań, art. 18.4) | 0 | ⭐⭐⭐ |
| P55 | Zdrowie | **Urazy powiązane z mechaniką meczu:** typ urazu zależny od zdarzenia (zderzenie głów, wślizg, sprint, zmęczenie), boiska (sztuczne/naturalne) i pogody. `TYPY_URAZOW` są dziś losowane według częstości. | — | 40 | ⭐⭐ |
| P56 | Zdrowie | **Rehabilitacja z decyzjami:** zachowawczo albo operacja, przyspieszony powrót z ryzykiem nawrotu, wyjazd do specjalisty (koszt). Dotyczy MS i MG (decyduje gracz) oraz ZS i ZG (decyduje zawodnik razem z lekarzem). | — | 35 | ⭐⭐ |
| P57 | Rozwój | **Nauka nowej pozycji i słabszej nogi jako plan treningowy** z postępem w tygodniach (dziś 8 plików o przekwalifikowaniu, bez widocznego paska). | — | 35 | ⭐⭐ |
| P58 | Rozwój | **Rozwój zależny od minut na właściwym szczeblu:** wypożyczenie do niższej ligi rozwija bardziej niż ławka w wyższej, z widocznym wskaźnikiem. | — | 45 | ⭐⭐ |
| P59 | Rozwój | **Mentoring:** starszy zawodnik przekazuje cechy (profesjonalizm, opanowanie) młodemu, z efektem w DNA i charakterze (`charakter.ts`, `dna.ts`). | — | 30 | ⭐ |
| P60 | Trening | **Trening indywidualny pod mecz:** stałe fragmenty dla wykonawców, rzuty karne (znajomość bramkarza rywala), sesje dla bramkarzy. | — | 40 | ⭐ |
| P61 | Zdrowie | **Antydoping z kontrolą po meczu i poza zawodami:** lista zabronionych substancji (TUE), suplementy z ryzykiem, kara i ochrona danych. Są 73 trafienia, ale sprawdzić, czy kontrole dotyczą także ZS i ZG (np. zawodnik bierze lek na przeziębienie). | Ustawa o zwalczaniu dopingu w sporcie (2017); POLADA; Kodeks WADA | 45 | ⭐⭐ |
| P62 | Rozwój | **Potencjał niepewny, ale jawny przez skautów:** przedział zamiast liczby, raport z pewnością rosnący z obserwacjami (dla MS i MG), a w ZS i ZG gracz widzi tylko opinie trenera i agenta. | — | 50 | ⭐⭐ |
| P63 | Zdrowie | **Choroby i obciążenia życiowe** (sezon grypowy, podróże UEFA, praca w niższych ligach) z wpływem na formę. Jest część w `smaczki`; trzeba spiąć ze zmęczeniem. | — | 45 | ⭐ |
| P64 | Rozwój | **Odżywianie, sen i regeneracja jako decyzje sztabu i zawodnika** (dietetyk już istnieje w sztabie), z efektem na regenerację między meczami. | — | 30 | ⭐ |
| P65 | Trening | **Okres przygotowawczy ze sprawdzalnymi testami** (beep test, sprint 30 m, skok) i porównaniem z poprzednim sezonem w wykresach zawodnika. | — | 40 | ⭐ |
| P66 | Rozwój | **Spadek formy i „kryzys” psychiczny po błędzie lub krytyce mediów**, z pomocą psychologa sportowego (29 plików o psychologu). Brakuje pętli zdarzenie → spadek → interwencja. | — | 35 | ⭐⭐ |

### F. Transfery, kontrakty, agenci

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P67 | Transfery | **Płatności warunkowe w transferze:** bonus za awans, występy, gole, powołanie do kadry, wypłacany automatycznie z księgi. W kodzie nie ma żadnego wystąpienia „bonusu za awans”. | FIFA RSTP (umowy transferowe), praktyka; do weryfikacji w KROKU 0 | 10 | ⭐⭐⭐ |
| P68 | Transfery | **Procent od następnego transferu:** jest 8 plików. Trzeba sprawdzić naliczanie przy odsprzedaży w AI i u gracza i pokazać graczowi, ile klub „ma” na zawodnikach. | — | 40 | ⭐⭐ |
| P69 | Transfery | **Wymiana zawodnik za zawodnika plus dopłata** (3 trafienia), w negocjacjach z AI i z wyceną obu stron. | — | 15 | ⭐⭐ |
| P70 | Transfery | **Ekwiwalent za wyszkolenie i mechanizm solidarnościowy przez FIFA Clearing House** przy transferach międzynarodowych; krajowy ekwiwalent PZPN za młodzieżowca. Jest 60 trafień; sprawdzić naliczanie małym klubom (wychowawcom) w świecie AI. | FIFA RSTP, załączniki 4 i 5; FIFA Clearing House Regulations; PZPN, uchwała o statusie zawodników | 55 | ⭐⭐ |
| P71 | Agenci | **Limity prowizji agentów (FFAR):** 3%/5%/10% zależnie od strony i progu 200 tys. USD, zakaz reprezentacji wielostronnej, wpis do platformy FIFA. Sprawdzić `kontrakty/agent.ts` (38 trafień „prowizj”). | FIFA, Football Agent Regulations (FFAR) — stan prawny po orzeczeniach z 2024–2025 do weryfikacji w KROKU 0 | 45 | ⭐⭐⭐ |
| P72 | Kontrakty | **Umowa wstępna z zawodnikiem w ostatnich 6 miesiącach umowy:** zawodnik może podpisać z innym klubem, a klub jest powiadamiany. Dla ZS i ZG to kluczowa decyzja kariery. | FIFA RSTP art. 18.3; PZPN, uchwała o statusie (krajowo do weryfikacji w KROKU 0) | 40 | ⭐⭐⭐ |
| P73 | Kontrakty | **Rozwiązanie umowy z „uzasadnionej przyczyny”** (zaległości płacowe dwa miesiące lub więcej, art. 14bis) i sport (art. 15: mniej niż 10% meczów). Zawodnik odchodzi za darmo, klub płaci odszkodowanie (art. 17). | FIFA RSTP art. 14bis, 15, 17; PZPN, Izba ds. Rozwiązywania Sporów | 35 | ⭐⭐⭐ |
| P74 | Transfery | **Okno transferowe z ostatnim dniem pod presją** (oferty w ostatnich godzinach, „deadline day”); zawodnik bez klubu może się zarejestrować poza oknem. | PZPN, uchwała o statusie i terminach okien; FIFA RSTP art. 6 | 50 | ⭐⭐ |
| P75 | Transfery | **Wypożyczenie z opcją i obowiązkiem wykupu** (warunki: awans, liczba meczów), wypożyczenie z powrotem w trakcie (klauzula odwołania). Sprawdzić `przepisyKadrowe/wypozyczenia.ts`. | FIFA RSTP art. 10 i zał. 7 | 50 | ⭐⭐ |
| P76 | Kontrakty | **Premie w kontrakcie zawodnika:** za mecz, za punkty, za gol, za awans, za utrzymanie, wypłacane z księgi. Premie meczowe mają 2 trafienia. | — (umowa cywilna lub o pracę) | 20 | ⭐⭐ |
| P77 | Kontrakty | **Prawa do wizerunku jako osobna część wynagrodzenia** (24 trafienia „wizerunk”) i forma umowy (o pracę, cywilnoprawna, działalność) z wpływem na netto i podatki. | Ustawa o PIT; przepisy prawa pracy (do weryfikacji w KROKU 0) | 45 | ⭐ |
| P78 | Transfery | **Klub AI sprzedaje, kiedy musi:** kłopoty z płynnością, wymóg licencji, presja zawodnika. Sprzedaż zależna od finansów, a nie tylko od oferty. | — | 35 | ⭐⭐ |
| P79 | Transfery | **Transfer z „zakazem gry przeciwko klubowi macierzystemu”** tylko przy wypożyczeniu, w zgodzie z przepisami danych rozgrywek (UEFA tego nie dopuszcza w pucharach). Dziś klauzula jest ogólna (`asystentPrzepisow.ts`). | UEFA, regulaminy rozgrywek; PZPN | 40 | ⭐⭐ |
| P80 | Transfery | **Raport transferowy sezonu:** wydatki i wpływy, saldo, porównanie z ligą, zwrot z inwestycji, odsprzedaż wychowanków. | — | 35 | ⭐ |

### G. Finanse, licencje, właściciele, ekonomia

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P81 | Finanse | **Ulga sponsoringowa (prosportowa) dla sponsorów:** sponsor odlicza część wydatku, co zmienia argumenty w negocjacjach z lokalnymi firmami. W grze nie ma żadnego wystąpienia. | Ustawa o CIT art. 18ee, ustawa o PIT art. 26ha (do weryfikacji w KROKU 0) | 0 | ⭐⭐ |
| P82 | Finanse | **Upadłość, układ i zarząd komisaryczny klubu:** proces krok po kroku (wniosek, kurator lub nadzorca, licencja odebrana, zespół wycofany albo zdegradowany). Jest 1 trafienie oraz tryb „Ratuj klub” (`tryby.ts`). | Prawo upadłościowe i restrukturyzacyjne; PZPN, Podręcznik Licencyjny | 15 | ⭐⭐⭐ |
| P83 | Licencje | **Nadzór finansowy licencji w trakcie sezonu:** kwartalne raporty zaległości (zawodnicy, ZUS, US, kluby), kara punktowa i zakaz transferów przy zaległościach. Kara punktowa już jest (`swiat.ts:1079`), brakuje cyklicznej kontroli. | PZPN, Podręcznik Licencyjny (kryteria finansowe); UEFA CLFSR | 40 | ⭐⭐⭐ |
| P84 | Finanse | **Prawa medialne:** podział puli w Ekstraklasie (część równa, za miejsce, za oglądalność) i 1. Lidze. Dziś prawa TV mają 10 trafień. Źródło podziału musi być oficjalne, inaczej neutralny model. | Ekstraklasa SA, zasady podziału praw (do weryfikacji w KROKU 0) | 35 | ⭐⭐ |
| P85 | Właściciel | **Zmiana właściciela i inwestor:** sprzedaż klubu, nowy inwestor z celami (szybki awans, oszczędności), konflikt z kibicami i miastem. Są 4 trafienia o przejęciu. | Kodeks spółek handlowych; PZPN, Podręcznik Licencyjny (zmiana struktury właścicielskiej) | 15 | ⭐⭐ |
| P86 | Finanse | **Ceny biletów i karnetów z elastycznością popytu** (derby, pogoda, forma, godzina meczu) oraz strefy cenowe. Jest 9 trafień o cenach biletów. | — (model; ustawa o imprezach masowych dla limitów) | 35 | ⭐⭐ |
| P87 | Finanse | **Godzina meczu ustalana przez nadawcę (TV)** w lidze centralnej, z wpływem na frekwencję i przychody (6 trafień). | Ekstraklasa SA / PZPN, terminarze | 25 | ⭐ |
| P88 | Finanse | **Kredyt, pożyczka od właściciela, faktoring wpływów z praw TV** z oprocentowaniem i ryzykiem dla licencji. | Podręcznik Licencyjny PZPN | 30 | ⭐ |
| P89 | Licencje | **Kryteria infrastrukturalne licencji:** oświetlenie (natężenie w luksach według poziomu), podgrzewana murawa, pojemność, monitoring. „lux” ma tylko 2 trafienia. | PZPN, Podręcznik Licencyjny (kryteria infrastrukturalne) | 35 | ⭐⭐ |
| P90 | UEFA | **Kontrola kosztów kadry UEFA (limit 70%) z sankcją:** jest `ksiegaFinansow/uefaKosztyKadry.ts` z uproszczeniem („okres = sezon gry”, amortyzacja ≈ 1/3). Trzeba liczyć rok kalendarzowy i prawdziwą amortyzację. | UEFA, Club Licensing and Financial Sustainability Regulations | 50 | ⭐⭐ |
| P91 | Finanse | **Dotacje miejskie i konkursy grantowe gminy** według ustawy o sporcie (wniosek, termin, rozliczenie, zwrot przy złym rozliczeniu), jasny podział: spółka miejska / stowarzyszenie / prywatny. | Ustawa o sporcie art. 27–28; uchwały rad gmin | 50 | ⭐⭐ |
| P92 | Finanse | **Równowaga ekonomii AI kontra gracz w czasie:** test 10 sezonów: inflacja pensji, kasy klubów AI, czy świat nie bankrutuje i nie „puchnie”. W skryptach `ekonomia-rownowaga` jest test, trzeba go rozszerzyć na wiele sezonów i na 4 kariery. | — | 50 | ⭐⭐⭐ |

### H. Rozgrywki, tabele, kalendarz, puchary, UEFA, kadry

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P93 | Tabele | **Ostatnie kryterium tabeli to losowanie, a gra układa kluby alfabetycznie** (`swiat.ts:1084`, `localeCompare`). Do dodania losowanie z zapisem w wiadomościach, a gdzie regulamin tak mówi, dodatkowy mecz. | PZPN, regulaminy 1.–3. Ligi i Ekstraklasy; ZPN, regulaminy | 70 | ⭐⭐⭐ |
| P94 | UEFA | **Fair play w kryteriach fazy ligowej UEFA pominięte** (`generatorPucharowEuropejskich/symulacja.ts:394`). Do dodania punkty dyscyplinarne jako kryterium przed współczynnikiem. | UEFA, regulaminy UCL/UEL/UECL art. 18 | 80 | ⭐⭐ |
| P95 | Kalendarz | **Przekładanie meczów:** pogoda, kadra (3+ powołanych), puchary UEFA, epidemia. Wniosek klubu, decyzja organu, nowy termin w kalendarzu i kolizje. Jest 17 trafień; trzeba sprawdzić wniosek gracza. | PZPN/ZPN, regulaminy rozgrywek (przekładanie) | 45 | ⭐⭐ |
| P96 | Puchary | **Losowanie Pucharu Polski z koszykami i zasadą gospodarza** (niższa liga gospodarzem), relacja z losowania. Sprawdzić `puchar.ts` i `ppZpn.ts`. | PZPN, Regulamin STS Pucharu Polski; ZPN, regulaminy PP | 60 | ⭐⭐ |
| P97 | UEFA | **Współczynnik krajowy i klubowy UEFA liczony z wyników z gry** (nie stały), wpływ na liczbę miejsc Polski w pucharach w kolejnych sezonach. | UEFA, Regulations on coefficients | 45 | ⭐⭐⭐ |
| P98 | UEFA | **Klubowe Mistrzostwa Świata FIFA** (cykl 4-letni, kwalifikacja z rankingu UEFA) i Superpuchar UEFA w kalendarzu świata (3 trafienia). | FIFA, regulamin KMŚ (edycja 2029 do weryfikacji w KROKU 0) | 15 | ⭐ |
| P99 | Kadry | **Okna FIFA ze zwolnieniem zawodnika do kadry:** obowiązek klubu, mecze klubowe w oknie, odszkodowanie za uraz z kadry (program FIFA). | FIFA RSTP, załącznik 1; FIFA Club Protection Programme | 50 | ⭐⭐ |
| P100 | Kadry | **Zmiana federacji przez zawodnika** (obywatelstwo, gra w młodzieżówkach, dozwolony jeden przypadek), ważne w ZS i ZG z podwójnym obywatelstwem. Jest moduł `lista2Reszta/obywatelstwo`. | FIFA, Regulations Governing the Application of the Statutes (art. 9) | 35 | ⭐⭐ |
| P101 | Rozgrywki | **Baraże o Ekstraklasę i niższe:** format, gospodarz, dogrywka i karne, 6. zmiana. Reguły są w `zmiany.ts`; trzeba przejść cały cykl w teście dla 4 karier. | PZPN, regulamin 1. Ligi (baraże) | 70 | ⭐⭐ |
| P102 | Rozgrywki | **Centralna Liga Juniorów z awansami i spadkami** oraz juniorzy w karierze gracza: ten sam model wyników co seniorzy. Sprawdzić `ligaJuniorow.ts`. | PZPN, Regulamin CLJ | 50 | ⭐⭐ |
| P103 | Kalendarz | **Przerwa zimowa i obozy:** sparingi zagraniczne (Turcja, Cypr) z kosztami, a w niższych ligach halowe turnieje i sparingi lokalne (`obozy.ts`). | — | 55 | ⭐ |
| P104 | Rozgrywki | **Reorganizacja lig w trakcie gry** (zmiana liczby drużyn w lidze przez PZPN lub ZPN) z wiadomościami i nowymi regułami spadków. Jest `reorganizacja.ts`; trzeba sprawdzić, czy zmiany idą ze źródeł. | PZPN/ZPN, uchwały | 50 | ⭐ |
| P105 | UEFA | **Lista A i B w UEFA:** 25 zawodników, 8 wyszkolonych lokalnie, w tym 4 w klubie; lista B dla młodych. Sprawdzić walidację przy zgłoszeniu i zmiany w przerwie zimowej. | UEFA, regulaminy UCL/UEL/UECL (zgłaszanie zawodników) | 55 | ⭐⭐ |
| P106 | Kadry | **Selekcjoner AI z logiką powołań** (forma, minuty, pozycje, debiutanci), a dla ZS i ZG: rozmowa z selekcjonerem, ranking szans na powołanie. | PZPN (kadry) | 45 | ⭐⭐ |

### I. Parytet 4 karier i kariera zawodnika

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P107 | Parytet | **Test parytetu „ten sam mecz w 4 karierach”:** przy tym samym ziarnie (P43) wynik, statystyki i zdarzenia identyczne w MS/MG/ZS/ZG, gdy gracz nic nie robi. Dziś parytet sprawdza podpięcia modułów, a nie wynik meczu 1:1. | — | 30 | ⭐⭐⭐ |
| P108 | Parytet | **Wydarzenia z przepisów (P1–P17) w relacjach wszystkich 4 karier**, także w podsumowaniu MS i ZS po „Dalej”. | — | 30 | ⭐⭐⭐ |
| P109 | Kariera zawodnika | **ZG: decyzje zawodnika w meczu oparte o przepisy** (np. symulacja = ryzyko kartki, protest = kartka, „tylko kapitan” rozmawia z sędzią). Dziś w `akcjaOczu` kartki losuje `Math.random()`, bez stylu sędziego. | IFAB, Przepisy 12 i 5 | 35 | ⭐⭐ |
| P110 | Kariera zawodnika | **ZS i ZG: relacja z trenerem AI zmienia rolę i minuty** (obietnice, rozmowy, konkurencja na pozycji), wszystko widoczne na jednym ekranie. | — | 55 | ⭐⭐ |
| P111 | Kariera zawodnika | **Zawodnik po karierze → trener lub działacz:** płynne przejście do kariery menedżera z kursami PZPN (UEFA C → Pro) i stażem; jest `koniecKariery`, sprawdzić ciągłość zapisu. | PZPN, Szkoła Trenerów (licencje UEFA) | 45 | ⭐⭐ |
| P112 | Parytet | **Menedżer: kariera trenera z licencją** (blokada pracy wyżej bez licencji, wyjątek na ograniczony czas). Parytet z kursami zawodnika-trenera. | PZPN, Uchwała o licencjach trenerskich; UEFA Coaching Convention | 60 | ⭐⭐ |
| P113 | Kariera zawodnika | **ZS: tygodniowe podsumowanie „co zrobiłem”** (trening, minuty, oceny, rozwój), równe bogactwem raportowi MS. | — | 45 | ⭐⭐⭐ |
| P114 | Parytet | **MG a MS: identyczne skutki decyzji taktycznych.** Symulowany mecz po „Dalej” bierze te same instrukcje (`bonusInstrukcji`, role, plan na wynik), co trzeba potwierdzić testem różnicy rozkładów. | — | 55 | ⭐⭐⭐ |

### J. Interfejs, zapis, dostępność, dane

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P115 | UI | **Porównanie zawodników obok siebie** (2–3 osoby: atrybuty, statystyki na 90 min, kontrakt, wycena) w skautingu, transferach i składzie. Jest częściowe porównanie w `ProfilZawodnika.tsx`. | — | 25 | ⭐⭐ |
| P116 | UI | **Globalna wyszukiwarka z filtrami** (zawodnik, klub, sędzia, liga) oraz zapisane filtry w skautingu. | — | 45 | ⭐⭐ |
| P117 | Zapis | **Kilka slotów zapisu, autozapis z rotacją, eksport i import pliku** i odporność na przerwane zapisywanie na telefonie (8 trafień „autozapis”). | — | 55 | ⭐⭐⭐ |
| P118 | Dostępność | **Dostępność:** wielkość czcionki, tryb dla daltonistów (barwy drużyn w tabelach i na boisku 2D), czytnik ekranu dla relacji tekstowej. Jest 19 trafień. | — (WCAG jako wzór) | 25 | ⭐⭐ |
| P119 | Dane | **Coroczna aktualizacja danych świata** (kluby, ligi, przepisy nowego sezonu) z raportem zmian i bez psucia starych zapisów (migracja). | Wszystkie organy (sezon 2027/28) | 40 | ⭐ |
| P120 | UI | **Centrum przepisów sezonu:** jeden ekran ze zmianami IFAB/PZPN w nowym sezonie i ich skutkami w grze (rozszerzenie `ui/przepisy/PrzepisyPzpn.tsx`). | IFAB, PZPN | 35 | ⭐ |

---

## HALA I PLAŻA (STRESZCZONE: logika, wpisy w zakładce „Hala i plaża” i w raporcie dnia, bez grafiki 3D)

Każdy punkt działa tak samo w 4 karierach (hala i plaża są zawsze symulowane). Żaden nie dubluje listy 50 punktów (A1–I50) ani punktów już zrobionych (25, 26, 28, 40, 44).
Moduł: `src/engine/futsalPlaza/` (liga.ts, dzien.ts, przepisy.ts, rozgrywki.ts, kadry.ts, zgoda.ts) i `src/ui/futsalPlaza`.

### K. Futsal

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P121 | Futsal | **Kryteria tabeli futsalu przy równej liczbie punktów** według regulaminu PZPN, a nie kryteriów z 11-osobowej. Wpis w tabeli w zakładce. | PZPN, regulaminy Futsal Ekstraklasy, I i II ligi (do weryfikacji w KROKU 0) | 20 | ⭐⭐⭐ |
| P122 | Futsal | **Protokół meczowy futsalu:** liczba zawodników w protokole (do 14), sztab, zmiany lotne bez limitu, w raporcie dnia. | FIFA, Przepisy Gry w Futsal (Przepis 3) | 30 | ⭐⭐ |
| P123 | Futsal | **Walkower i nieprzystąpienie do meczu w futsalu** (wynik regulaminowy, kara, wycofanie po kilku walkowerach). | PZPN, regulaminy rozgrywek futsalu; RD PZPN | 10 | ⭐⭐ |
| P124 | Futsal | **Limit obcokrajowców i młodzieżowców w futsalu** (jeśli regulamin przewiduje) przy zgłoszeniu zawodnika z kariery. | PZPN, regulamin Futsal Ekstraklasy (do weryfikacji w KROKU 0) | 0 | ⭐⭐ |
| P125 | Futsal | **Uprawnienie do gry w futsalu w Extranecie** (osobna rejestracja i potwierdzenie, termin zgłoszenia) dla zawodnika gracza i AI. | PZPN, uchwała o statusie zawodników (futsal) | 25 | ⭐⭐⭐ |
| P126 | Futsal | **Wiek dopuszczenia juniora do seniorskiego futsalu** (zgoda lekarza i rodziców), spięte z `przepisyKadrowe/mlodzi.ts`. | PZPN, regulaminy futsalu; przepisy o orzecznictwie | 20 | ⭐⭐ |
| P127 | Futsal | **Protesty i odwołania w futsalu** (wydział gier i dyscypliny futsalu, termin, opłata), wpis w raporcie. | PZPN, Regulamin Dyscyplinarny | 10 | ⭐ |
| P128 | Futsal | **Puchar Fair Play / klasyfikacja kartek futsalu** w tabeli sekcji. | PZPN (do weryfikacji w KROKU 0) | 0 | ⭐ |
| P129 | Futsal | **Czerwona kartka w futsalu wpływa na wynik:** drużyna gra w osłabieniu 2 minuty albo do straty gola. Model wyniku w `liga.ts` (znana luka: dziś bez wpływu). Uzupełnienie wyniku, a nie nowy przepis listy 25. | FIFA, Przepisy Gry w Futsal (Przepis 12) | 20 | ⭐⭐⭐ |
| P130 | Futsal | **Statystyki zawodnika futsalu w profilu:** mecze, gole, asysty, kartki, gole z 10 m, osobno od 11-osobowej, w obu karierach. | — | 40 | ⭐⭐ |
| P131 | Futsal | **Bezpieczeństwo meczu w hali:** czy mecz jest imprezą masową (próg miejsc w hali), służby, koszty dla klubu. | Ustawa o bezpieczeństwie imprez masowych (art. 3, próg dla hal) | 0 | ⭐ |
| P132 | Futsal | **Ubezpieczenie NNW zawodnika futsalu** i urazy z hali w historii zdrowia wspólnej z 11-osobową. | PZPN, regulaminy (wymóg ubezpieczenia: do weryfikacji w KROKU 0) | 15 | ⭐ |
| P133 | Futsal | **Rozstrzyganie meczów pucharowych:** dogrywka 2×5 min, potem karne, osobno od listy 1 (sama reguła meczu, nie drabinka). | FIFA, Przepisy Gry w Futsal (Przepis 10) | 30 | ⭐⭐ |
| P134 | Futsal | **Kary finansowe i dyscyplinarne sekcji** (zaległości, kartki zespołowe), wpis w raporcie dnia i saldo sekcji. | PZPN, RD i regulaminy futsalu | 10 | ⭐ |
| P135 | Futsal | **Kolejność wykonawców w serii karnych futsalu** (zawodnicy uprawnieni, wyrównanie liczby), wspólna funkcja z P5. | FIFA, Przepisy Gry w Futsal (Przepis 10) | 25 | ⭐ |

### L. Beach soccer

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P136 | Plaża | **Punktacja tabeli plażowej:** inna liczba punktów za wygraną w czasie podstawowym, po dogrywce i po karnych, jeśli tak mówi regulamin. Dziś trzeba ją sprawdzić w `futsalPlaza/liga.ts`. | BSWW / PZPN, regulamin Ekstraklasy beach soccera (do weryfikacji w KROKU 0) | 30 | ⭐⭐⭐ |
| P137 | Plaża | **Czerwona kartka na plaży:** zawodnik usunięty, drużyna uzupełnia skład po 2 minutach, z wpływem na wynik meczu w modelu. | FIFA, Przepisy Gry w Beach Soccer (Przepis 12) | 20 | ⭐⭐⭐ |
| P138 | Plaża | **Turniejowy format kolejek** (kilka meczów w 2–3 dni w jednym miejscu) ze zmęczeniem między meczami turnieju. | PZPN, regulamin rozgrywek beach soccera (do weryfikacji w KROKU 0) | 30 | ⭐⭐ |
| P139 | Plaża | **Pogoda na plaży:** burza lub wiatr przerywa i przekłada mecze, upał daje przerwy na nawodnienie, wpis w raporcie. | FIFA, Przepisy Gry w Beach Soccer; regulaminy organizatora | 15 | ⭐⭐ |
| P140 | Plaża | **Protokół meczowy plaży:** do 12 zawodników, zmiany bez limitu w strefie zmian. | FIFA, Przepisy Gry w Beach Soccer (Przepis 3) | 30 | ⭐ |
| P141 | Plaża | **Uprawnienie do gry w beach soccerze w Extranecie** i okno zgłoszeń sezonu letniego. | PZPN, uchwała o statusie (beach soccer) | 20 | ⭐⭐ |
| P142 | Plaża | **Statystyki zawodnika plażowego w profilu** (gole, przewrotki jako typ gola, kartki), osobno od 11-osobowej i futsalu. | — | 35 | ⭐ |
| P143 | Plaża | **Walkower i niedotarcie drużyny na turniej**, kary według regulaminu, wpis w raporcie. | PZPN, regulamin beach soccera; RD PZPN | 10 | ⭐ |
| P144 | Plaża | **Kolizja z okresem przygotowawczym 11-osobowej** (lato): zawodnik musi wybrać, klub może odmówić zgody. Spięte z `zgoda.ts` w kontrakcie (pkt 2.1.9). | — (zapis w umowie) | 40 | ⭐⭐ |
| P145 | Plaża | **Sędziowie plażowi a obsada turnieju** (dwóch sędziów plus trzeci i mierzący czas) jako wpis w relacji. Tylko wpis, bez nowych osób (unikalność ludzi to L1–L4). | FIFA, Przepisy Gry w Beach Soccer (Przepis 5/6) | 15 | ⭐ |

### M. Hala i plaża: wspólne

| Nr | Obszar | Opis | Organ/źródło przepisu | Stan obecny % | ⭐ |
|---|---|---|---|---|---|
| P146 | Wspólne | **Ziarno losowania meczów hali i plaży** (jak P43): wyniki powtarzalne po wczytaniu, test parytetu 4 karier 1:1. | — | 40 | ⭐⭐⭐ |
| P147 | Wspólne | **Doping w futsalu i na plaży:** te same kontrole i kary co w 11-osobowej (jeden moduł). | Ustawa o zwalczaniu dopingu; POLADA; WADA | 10 | ⭐ |
| P148 | Wspólne | **Raport tygodnia sekcji „Hala i plaża”** w raporcie dnia: wyniki, tabela, kartki i pauzy, zbliżające się mecze, w jednym wpisie. | — | 40 | ⭐⭐ |
| P149 | Wspólne | **Wpływ hali i plaży na wycenę i rozgłos zawodnika** w 11-osobowej (np. powołanie do kadry futsalu zwiększa rozgłos), łagodnie, z opisem modelu. | — | 20 | ⭐ |
| P150 | Wspólne | **Asystent przepisów dla hali i plaży:** „dlaczego nie gra” (pauza futsal, brak uprawnienia, brak zgody klubu) z podstawą prawną, wspólny z P18. | FIFA (futsal/plaża); PZPN | 15 | ⭐⭐ |
