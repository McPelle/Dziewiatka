# Spiker stadionowy (S1–S2, łatka 2.1.18)

Silnik: `osoba.ts` (S1 — kto mówi), `przebieg.ts` (S2 — co mówi), stare kwestie w `index.ts` (przerwa, rzuty karne,
pirotechnika). Głos i napisy: `src/ui/spiker` (API mowy `ui/three/glos → mow` tylko używane). Hak: `Mecz3D` (przed meczem,
zmiany, doliczony czas, frekwencja, koniec) i `MeczNaZywo` (gol gospodarzy). Te same komponenty meczu w karierze menedżera
i zawodnika; kwestie deterministyczne (ziarno: spiker + mecz), więc 4 kariery mówią 1:1. Źródeł nie pokazujemy w grze.

## KROK 0 — wymogi i zwyczaje (źródła)
- UEFA Stadium Infrastructure Regulations (obowiązują od 1.06.2025), art. 23: stadion musi mieć elektroniczny system
  nagłośnienia, który natychmiast przekazuje komunikaty słowne do wszystkich części stadionu; zasilanie awaryjne; słyszalny
  wewnątrz i na zewnątrz stadionu.
- UEFA Safety and Security Regulations (ed. 2019), art. 46: decyzję o zatrzymaniu grupy kibiców w stadionie ogłasza się przez
  nagłośnienie w języku tej grupy i powtarza krótko przed końcem meczu. W grze: komunikat dla sektora gości w pożegnaniu.
- Regulamin rozgrywek 1., 2. i 3. Ligi PZPN 2026/27 (uchwała VI/78), art. 19 ust. 2: spiker wśród obowiązków organizatora
  zawodów (por. `przepisyPzpn/delegat.ts`).
- Zwyczaj polskich stadionów (nie przepis): przy składzie i golu gospodarzy spiker podaje numer i imię, trybuny odkrzykują
  nazwisko; frekwencję podaje się w drugiej połowie; na końcu wynik i komunikat dla sektora gości.

## S3 i S4 — bezpieczeństwo i procedura przeciw rasizmowi (KROK 0, `bezpieczenstwo.ts`)
Spiker mówi o skutku tylko wtedy, gdy ma on przepis w `PRZEPISY_SPIKERA` (test: każdy wariant komunikatu ze skutkiem ma źródło).
- Ustawa o bezpieczeństwie imprez masowych, t.j. Dz.U. 2023 poz. 616 (tekst z api.sejm.gov.pl): art. 59 ust. 1 — wyroby
  pirotechniczne (grzywna min. 180 stawek dziennych, ograniczenie wolności albo pozbawienie wolności 3 mies.–5 lat); art. 60 ust. 1 —
  wdarcie się na teren zawodów (do 3 lat); art. 60 ust. 2 — rzucanie przedmiotów (min. 120 stawek, do 2 lat); art. 57a — zasłanianie
  twarzy (min. 2000 zł); art. 54 ust. 1 — niewykonanie poleceń służb porządkowych (min. 2000 zł); art. 61 — prowokowanie kibiców;
  art. 34 ust. 1 pkt 1 — wojewoda: zakaz imprezy z publicznością na obiekcie lub w sektorach; art. 34a — wojewoda może przerwać
  imprezę. Ustawa zmieniająca Dz.U. 2026 poz. 875 (od 1.01.2027, tekst z api.sejm.gov.pl, art. 11) zmienia w tej ustawie tylko
  art. 25a, 26, 29a, 31, 32 i art. 58 ust. 1 (milczące zezwolenie na imprezy artystyczno-rozrywkowe); art. 34, 34a, 54, 57a, 59,
  60 i 61 zostają bez zmian, więc katalog spikera jest ten sam przed i po 1.01.2027 (art. 58 nie jest w katalogu). Wcześniejszy komentarz „art. 54 — pirotechnika” poprawiony na art. 59.
- IFAB, Przepisy Gry, Przepis 5.3: sędzia przerywa, wstrzymuje lub kończy zawody z powodu ingerencji z zewnątrz (np. przedmiot
  rzucony przez widza). W grze: race na murawie i nieopanowane race/przedmioty — przerwa gry i doliczony czas (istniejący silnik).
- UEFA Safety and Security Regulations, Annex B pkt 6 i komunikat UEFA z 15.10.2019: procedura trzech kroków — 1) przerwanie gry
  i komunikat przez nagłośnienie, 2) zawieszenie meczu na rozsądny czas (np. 5–10 minut), drużyny w szatniach, kolejny komunikat,
  3) po uzgodnieniu ze służbami — zakończenie meczu (drużyna odpowiedzialna przegrywa).
- Odpowiednik krajowy: Regulamin rozgrywek 1., 2. i 3. Ligi PZPN 2025/2026, art. 3 ust. 10–11 (sędzia wstrzymuje grę, spiker
  wygłasza oświadczenie; drużyny do szatni i kolejne oświadczenie; po konsultacji z Delegatem Meczowym PZPN — zakończenie meczu).
  Ekstraklasa, ligi ZPN, Puchar Polski — regulaminu z taką procedurą nie odczytano: apel spikera + kara klubu z RD PZPN art. 67.
- Kary klubów, zamknięte trybuny i decyzje wojewody liczą dotychczasowe moduły (`bezpieczenstwo.ts`, `generatorDyscypliny`).
- Oba silniki: procedura i jej opis w raporcie po meczu powstają w `rozliczBezpieczenstwo` (ten sam rozrachunek dla meczu
  symulowanego i rozegranego na żywo); scena 3D mówi głosem spikera te same komunikaty (`komunikatyBezpieczenstwa`).
  Krok: zdarzenie opanowane — krok 1; nieopanowane — krok 2 (bez nowego losowania); czas zawieszenia (UEFA) z ziarna meczu.
- Krok 3 i wynik przerwanego meczu (zad. 2.1.18). UEFA Disciplinary Regulations (edycja 2026 i 2024, documents.uefa.com): art. 14
  ust. 4 — mecz zawieszony przez sędziego z powodu zachowań rasistowskich może zostać uznany za walkower; art. 27 ust. 1 — mecz, którego
  nie da się rozegrać w całości, przegrywa odpowiedzialny klub; ust. 4 lit. a — 0:3 (futsal 0:5), chyba że wynik z boiska jest dla
  niego mniej korzystny. W grze (deterministycznie, bez losowania): w rozgrywkach UEFA nieopanowane zachowania dyskryminacyjne po
  kroku 2 (po wznowieniu gry) w tym samym meczu → krok 3, koniec meczu; odpowiada klub, którego sektor (gospodarzy/gości) to zrobił;
  wynik 0:3 dla niego, chyba że przegrywał na boisku różnicą ≥ 3 (wtedy wynik z boiska). Jedna funkcja `zakonczenieKrokiem3`:
  silnik na żywo (`meczNaZywo.ts` — hak: `m.koniec`, `m.krok3`) i rozliczenie meczu UEFA (`generatorPucharowEuropejskich/gra.ts` —
  hak: wynik z funkcji). Mecz UEFA symulowany nie ma silnika incydentów, więc kroku 3 nie ma w nim z definicji.
  PZPN: regulamin 1.–3. Ligi opisuje krok 3, ale wyniku nie ustala — art. 8 ust. 1 (dokończenie/powtórka) dotyczy tylko przyczyn
  niezależnych od klubów i kibiców, a RD PZPN (styczeń 2026) art. 67 § 1 pkt 1 lit. b i art. 28 dają walkower (0:3) jako jedną
  z możliwych kar organu dyscyplinarnego. Brak reguły w źródle → w 1.–3. Lidze gra zatrzymuje się na kroku 2 (wynik z boiska).
  Ponowne sprawdzenie (25.12.2026, wersja 2.1.27): wyszukiwanie regulaminów rozgrywek PZPN 2026/27 (Ekstraklasa, 1.–3. Liga,
  Puchar Polski) i RD PZPN pod kątem kroku 3 — w dostępnych publicznie dokumentach (pzpn.pl: manual „Piłka nożna bez
  dyskryminacji”, zał. 2; RD PZPN styczeń 2026) nie ma przepisu, który po kroku 3 ustala wynik meczu (tylko kary organu
  dyscyplinarnego do wyboru). Regulaminów Ekstraklasy i ZPN na 2026/27 z tym przepisem nie odczytano. Luka bez zmian:
  w rozgrywkach krajowych `zakonczenieKrokiem3` zwraca brak (gra kończy się na kroku 2, wynik z boiska).

## S5 i S6 — życie klubu i trybuny (KROK 0, `zycie.ts`)
- Przepisu dla tych komunikatów nie ma (ustawa o bezpieczeństwie imprez masowych, regulamin 1.–3. Ligi PZPN i UEFA SSR nie
  regulują minuty ciszy, konkursów ani zapowiedzi opraw) — zgodnie z zasadą „brak źródła → zdanie neutralne”: żadnych kar,
  zakazów ani liczb spoza silnika gry (test: brak słów o karach w S5/S6).
- Dane z gry: rok założenia klubu (`data/zalozenie`, jubileusz co 5 lat), okazje z generatora kibiców (`okazjeMeczu`: pamięć
  zmarłego kibica → minuta ciszy; pożegnanie legendy → minuta aplauzu i odzew trybun; awans/mistrzostwo z historii; start
  sezonu), zbiórka charytatywna = akcja kibiców z silnika meczu, oprawy = plan opraw meczu (pirotechnika bez zapowiedzi — S3).
- Partnerzy: tylko nazwy z gry (umowy klubu gracza, bez katalogu marek strojów); klub AI — „partnerzy klubu” bez nazw.
- Konkurs w przerwie (model): rodzaj z repertuaru spikera, wynik z ziarna meczu, nagroda bez kwoty. Sklep kibica — przy
  pełnym nagłośnieniu (I–III liga, Ekstraklasa, duże puchary).
- S6: doping „spiker kontra trybuna” raz w drugiej połowie (55.–79. min, z ziarna meczu): okrzyk spikera i odzew kibiców
  (nazwa klubu, miasto albo „My!”); derby — spokojny ton: apel o doping bez obrażania rywala i o spokój zamiast okrzyków.
- Unikalność: repertuar spikera (konkurs, okrzyk, słowa minuty ciszy i aplauzu, zapowiedź oprawy, podziękowanie partnerom)
  przydzielany raz (`s.spikerzy.repertuar`), różny od każdego innego spikera — test 150/150 i świat 600 klubów 600/600.

## S7 i S8 — za granicą, kadry, młodzież, hala i plaża (KROK 0, `zagranica.ts`, `jezyki.ts`, `hala.ts`)
- Za granicą (decyzja projektu 21.12): spiker gospodarza jest miejscowy i mówi w języku kraju (`JEZYK_KRAJU`: kraj klubu
  z pucharów — `krajUefa` — albo kadra rywala u siebie). W Polsce zawsze Polak. Teren neutralny — angielski.
  Imię i nazwisko: pula kraju (`data/narodowosci`), a gdy jej brak — imiona i nazwiska zawodników tego kraju, tego samego
  języka, wreszcie zagranicznych w świecie gry, łączone krzyżowo; filtr prawdziwych nazwisk i wspólny rejestr unikalności
  (imię + charakter) ze spikerami polskich klubów.
- Każde zdanie ma polskie tłumaczenie: napisy spikera z osobnym przełącznikiem „Za granicą: polskie napisy / w oryginale”
  (`dz_napisy_spikera_pl`), niezależnym od napisów komentarza; pasek u góry ekranu, przezroczysty dla dotyku (nie zasłania gry).
- UEFA Safety and Security Regulations, art. 46 (komunikaty do kibiców gości w ich języku): komunikat dla sektora gości
  — w języku gości, także w meczu UEFA w Polsce.
- Za granicą polskie prawo (UBIM, regulaminy PZPN) nie obowiązuje: rasizm — komunikat procedury UEFA (art. 14 DR,
  `uefa3kroki`), inne zdarzenia — neutralny apel bez kar. Życie klubu i doping (S5/S6) — tylko u siebie (brak danych
  o klubie zagranicznym).
- Kadry: Regulamin Ligi Narodów UEFA 2026/27, art. 50.03 — hymny obu drużyn (wersje instrumentalne do 90 s) po ustawieniu
  się zawodników; kolejności przepis nie podaje, więc spiker zapowiada „hymny obu reprezentacji” bez kolejności.
- Młodzież (model): rozgrywki U-xx / juniorzy / CLJ albo średni wiek składów ≤ 19 — spokojny ton (emocje głosu ×0,5),
  życzliwe powitanie, bez „spiker kontra trybuna”.
- Hala i plaża (zawsze symulowane) — spiker streszczony jednym zdaniem w raporcie meczu osoby, tylko ze zdarzeń liczonych
  przez silnik i przepisów FIFA z `futsalPlaza/README.md`: faule akumulowane (rzuty z 10 m), czerwona kartka (2 minuty
  osłabienia; futsal — albo do straconego gola), plaża — remis → dogrywka i karne (flaga `dk`, bez zmiany losowania).
- Luka (2.1.26): 15 krajów UEFA bez zestawu języka — spiker gospodarza mówi tam po angielsku. Język dodajemy tylko, gdy
  (a) jest głos TTS tego języka z licencją do gry (jak Piper „gosia”/„darkman”/„mc”: MIT, nagrania CC0/CC BY), bez logowania, i
  (b) jest pewne źródło formuł spikera w tym języku (oficjalne komunikaty stadionowe / regulaminy federacji lub UEFA).
  Warunek (b) nie jest spełniony dla żadnego z nich: federacje i UEFA nie publikują tekstów komunikatów stadionowych
  w tych językach (procedura UEFA i regulaminy podają treść, nie gotowe zdania), a własne tłumaczenie byłoby zgadywaniem.
  Głosy (zwiad 25.12.2026, huggingface.co/rhasspy/piper-voices, MODEL_CARD; gra i tak czyta obce języki głosem systemowym):
  - Łotwa — lv_LV „aivars”, CC0; Albania, Kosowo — sq_AL „edon”, CC0; Estonia — et_EE „news”, CC BY: głos jest, brak (b).
  - Litwa — lt_LT „ingute”: Open RAIL-D (ograniczenia użycia); Armenia — hy_AM „gor”: GPL 2.0; Andora — ca_ES „upc_ona”:
    CC BY-SA 3.0 ES (ta sama licencja dla pochodnych); Gruzja — ka_GE „natia” (RHVoice), Islandia — is_IS, Izrael — he_IL:
    licencja „zob. źródło”, niezweryfikowana: licencja wątpliwa, brak (b).
  - Azerbejdżan, Wyspy Owcze, Macedonia Północna, Bośnia i Hercegowina (bośniacki), Czarnogóra (czarnogórski) — brak głosu
    Piper w tym języku, brak (b). Bośni i Czarnogóry nie mapujemy na zestaw serbski/chorwacki: język klubu zależy od miasta,
    a czarnogórski i bośniacki są ijekawskie (zestaw serbski — ekawski).
  - Ponowne sprawdzenie (b) dla krajów z głosem (25.12.2026, wersja 2.1.27): Łotwa — lff.lv (Stadionu un infrastruktūras
    noteikumi: wymagania obiektu, bez tekstów komunikatów); Albania/Kosowo — fshf.org (Rregullore e infrastrukturës 2025,
    regulamin stadionu: wejście i bilety) oraz decyzja rządu Albanii nr 56/2022 (bezpieczeństwo imprez: definicja nagłośnienia,
    bez treści komunikatów); Estonia — jalgpall.ee (brak publicznego wzoru komunikatów spikera). Nigdzie gotowych formuł
    komunikatów stadionowych w lv/sq/et; dwóch zgodnych źródeł nieoficjalnych też brak. Wynik: luki bez zmian — 15 krajów,
    spiker po angielsku. Formuł nie tłumaczymy sami.
- Głos wg szczebla (istniejące filtry generatora głosów, `Emocje.naglosnienie`): pełne nagłośnienie — pogłos stadionu;
  skromne głośniki — ciszej; megafon (klasa C) — filtr pasmowy 320–3400 Hz, bez pogłosu trybun, mocniej. Web Speech — głośność.

## Model gry (brak przepisu)
- Warunki wg szczebla (`warunkiNaglosnienia`): Ekstraklasa i duże puchary — pełne nagłośnienie i telebim; I–III liga — pełne
  nagłośnienie; IV liga – klasa B — skromne głośniki; klasa C — wolontariusz z megafonem. Spiker jest na każdym meczu z widzami.
- Osoba: spiker z rejestru ludzi świata (funkcja „spiker”, stała dla klubu, wiek +1 co sezon, następcy); brak — generator osób.
  Filtr prawdziwych nazwisk: imię i nazwisko nie może się pokryć z prawdziwą osobą w danych gry (realni zawodnicy, trenerzy,
  sędziowie i obserwatorzy ZPN) — wtedy wymyślony zastępca. Publicznej, oficjalnej listy spikerów klubów nie ma, więc nie
  używamy żadnych nazwisk prawdziwych spikerów.
- Unikalność 100% w całym świecie: imię i nazwisko różne od wszystkich innych spikerów i od prawdziwych osób; charakter (6 cech
  1–20) w odległości ≥ 4 (suma różnic cech) od każdego innego spikera. Profil przydzielany raz i zapisywany (`s.spikerzy.profile`),
  zmiana nazwiska trafia tylko do wpisu tego spikera w rejestrze ludzi świata. Test: 150/150 i świat 600 klubów 600/600.
- Unikalność (KOMENTATORZY_PLAN §9): DNA osoby → cechy 1–20 (temperament, humor, gadatliwość, dokładność, patos, lokalność),
  styl (showman, klasyczny, rzeczowy, swojski, kibic z mikrofonem), własne zwroty (gol, doping, brawa, pożegnanie), stałe
  przesunięcie tonu i tempa głosu. Niska dokładność — czasem pomyli numer i od razu się poprawi.
- Pamięć z danych gry: od kiedy przy mikrofonie (sezon objęcia funkcji), ostatni mecz z rywalem (archiwum meczów klubu gracza),
  frekwencja wobec średniej sezonu, druga/trzecia bramka zawodnika w meczu.
- Zawodnik meczu: najwyższa ocena silnika (organizatorzy wybierają go różnie — model).
- Głos: rola „spiker” generatora głosów = nagłośnienie z pogłosem stadionu (akustyka „stadion”), inna niż studio komentatorów;
  odzew trybun — chór kibiców. Napisy spikera: u góry ekranu, osobny przełącznik w Ustawieniach dźwięku.

## Luki
- Zestawy zdań w innych językach — przygotowane w projekcie (stałe, krótkie formuły), bez weryfikacji przez rodzimych
  użytkowników. Kraje bez zestawu (m.in. Islandia, Albania, Kosowo, Macedonia Północna, Izrael, Azerbejdżan, Armenia, Gruzja,
  Łotwa, Litwa, Estonia, Wyspy Owcze, Andora) — angielski. Głos: etap A — głos systemowy urządzenia w danym języku; etap B
  (otwarty TTS dla innych języków) — nie zrobiony. Za granicą spiker nie przedstawia sędziów ani zawodnika meczu.
- Przerw na żądanie w hali i na plaży silnik nie liczy — spiker o nich nie mówi.
- 3. krok w rozgrywkach krajowych nie zachodzi (wynik zależy od decyzji organu dyscyplinarnego — brak reguły). Przy remisie
  w dwumeczu UEFA po walkowerze działa dotychczasowe zabezpieczenie rozliczenia (bez osobnej reguły). Ewakuacja — bez osobnego
  komunikatu (brak odczytanej procedury).
- S3 ewakuacja (sprawdzone 25.12.2026, wersja 2.1.27): silnik nie ma zdarzenia ewakuacji w meczu (`engine/bezpieczenstwo.ts`,
  `meczNaZywo.ts` — tylko incydenty kibiców, pirotechnika, dyskryminacja; „ewakuacja” występuje wyłącznie w życiu klubu:
  szkolenie służb, drogi ewakuacyjne w protokole delegata). Brakuje: (1) zdarzenia w silniku z przyczyną (np. zagrożenie
  w obiekcie) i skutkiem dla meczu, (2) źródła treści komunikatu — ustawa o bezpieczeństwie imprez masowych i regulaminy PZPN
  wymagają planu ewakuacji i nagłośnienia, ale nie podają wzoru komunikatu spikera. Nowego zdarzenia bez potwierdzenia nie
  dodajemy — komunikatu brak.
- S5–S7 — tylko w meczu na żywo (scena 3D);
  w meczu symulowanym nie ma głosu spikera.
- Pamięć z archiwum dotyczy meczów klubu gracza; innych par klubów spiker nie wspomina.
