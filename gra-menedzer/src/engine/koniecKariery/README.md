# Koniec kariery (łatka 2.0.5) — wspólny moduł obu trybów

Jedne reguły końca kariery i życia po niej dla **kariery menedżera** (zawodnicy świata i kadra gracza) oraz **kariery
zawodnika** (postać gracza). Import: `src/engine/koniecKariery` (`index.ts`). Test: `scripts/latka205/tester.ts`,
parytet: `scripts/parytet-trybow/tester.ts` (sekcja 9).

## Pliki

| Plik | Co robi |
|---|---|
| `typy.ts` | `OcenaKonca`, `PowodKonca`, `Ceremonia`, `PodsumowanieKariery`, `StanPoKarierze` (`StanGry.poKarierze`), `EmeryturaSwiata` (`StanGry.emerytury`) |
| `zasady.ts` | `ZASADY` (każda z polem `zrodlo` i `pewnosc`: zweryfikowane / model), drabina licencji, kursy, staż, egzamin agenta |
| `decyzja.ts` | `ocenaKonca(z, poziom, sezon, o)` — wiek, kontuzje, forma, oferty, rodzina; deterministyczny rzut z DNA i sezonu (bez `Math.random`) |
| `ceremonia.ts` | dorobek w klubie, status zasłużonego/legendy, `ceremoniaPozegnania` (szpaler, mecz pożegnalny, zastrzeżony numer, trybuna) |
| `podsumowanie.ts` | `podsumowanieKariery` — statystyki, kluby, trofea, nagrody, rekordy, oś czasu, galeria (portrety z DNA, bez zdjęć), miejsce w historii klubu |
| `sciezki.ts` | 9 ścieżek (trener, dyrektor sportowy, skaut, ekspert TV, agent, działacz/prezes, sędzia, oldboje/futsal/plażówka, wyjście z piłki), wybór AI, wejście byłego zawodnika do sztabu (`generatorSztabu`) |
| `poKarierze.ts` | stan po karierze postaci gracza: wybór ścieżki, kursy i egzaminy, uprawnienia, praca, oferty trenera, postęp dnia i sezonu |
| `przejscie.ts` | `przejdzDoKarieryMenedzera` — ta sama osoba (imię, DNA, data urodzenia, wzrost, wygląd z edytora, kariera piłkarska) obejmuje klub |
| `rozmowy.ts` | rozmowa z zarządem, pożegnanie kibiców, opis ceremonii, teksty ścieżek — wyłącznie przez `generatorRozmow` (system „koniecKariery”) |
| `rynek.ts` | `rynekKonca` — czynnik „brak ofert” z rynku kontraktów (`kontrakty/oferty.ts: brakOfert`: oferty w toku, licytacje, miejsce w kadrze i ważny kontrakt, kluby chętne na wolnego zawodnika); ten sam w `sezon.ts` i karierze zawodnika |
| `swiat.ts` | emerytura zawodnika świata (`sezon.ts: nowySezon`), archiwum `s.emerytury`, migracja zapisów |

## Jak działa decyzja

`progKonca` (od kiedy szansa rośnie) i `maksKonca` (wiek, w którym prawie każdy kończy) zależą od szczebla i pozycji
(bramkarze dłużej). Czynnik „brak ofert” pochodzi z prawdziwego rynku kontraktów (2.0.2, `engine/kontrakty`) —
oferta albo miejsce w kadrze go zeruje, wolny zawodnik bez chętnych klubów ma 1; modele bez stanu gry (testy rozkładu)
używają przybliżenia z poziomu względem ligi. Szansa = ważona suma czynników (wiek 0,42, kontuzje 0,22, oferty 0,22, forma 0,14, rodzina 0,1),
po `maks` mocno rośnie; orzeczenie lekarza i wiek ≥ maks + 4 to „twardy” koniec (tylko AI). Profesjonaliści grają dłużej
(charakter). Postać gracza: ta sama ocena → **propozycja zarządu**, nigdy automatyczny koniec.

Rozkład z testu (400 karier na grupę, model sezon po sezonie): Ekstraklasa / I liga — mediana 36 l. (p90 39);
II–III liga — 38; IV liga / okręgówka — 40; klasy A–C — 42 (p90 46, maks. 51; po 40. gra 82%, po 45. — 23%).

## Źródła (zweryfikowane)

* Uchwała Zarządu PZPN nr V/75 z 25.05.2017 w sprawie organizacji kursów trenerskich (tekst jednolity udostępniony
  przez Śl. ZPN, 02.2025): § 4 (wniosek PZPN24), § 46 (Grassroots C — kolejność zgłoszeń), § 30 (UEFA B: licencja C
  i dyplom ≥ 1 rok albo 5 lat gry na poziomie III ligi lub wyżej), § 14–15 (UEFA A), § 5–7 (UEFA Pro — Szkoła Trenerów,
  do 24 osób), § 17–20 (UEFA B+A dla byłych zawodników — 7 lat Ekstraklasy/dawnej I ligi, daje UEFA A), § 1 ust. 5–7
  (obecność 100%, dwie poprawki, licencja na ≥ 3 lata).
* FIFA Football Agent Regulations i strony FIFA o licencji agenta: egzamin 20 pytań / 60 min / próg 75%, opłata roczna,
  doszkalanie (CPD).
* Sędziowie: istniejący `generatorSedziow` (klasy, granice wieku kolegiów).

## Luki (model gry, do uzupełnienia)

* Nowsza uchwała PZPN o kursach (III/29 z 9.02.2022) — tekstu nie udało się pobrać; reguły oparte na V/75 (tekst
  jednolity z 2025 r.), mogą się różnić w szczegółach.
* Czas trwania i koszt kursów (`licencje.ts: KURSY`, kurs C) — model; uchwała nie podaje liczby godzin, planów kursów
  ZPN na 2026/27 nie przeczytano.
* Terminy egzaminu agenta FIFA w 2026/27 — model (raz w roku, wiosną); zdawalność egzaminów — model.
* Program UEFA CFM dla dyrektora sportowego — dokument PZPN nieprzeczytany w całości; ścieżka dyrektora to model.
* Granica wieku przyjęcia na kurs sędziowski (limit kolegium − 8 lat) — model.
* Brak oficjalnej statystyki wieku zakończenia kariery w ligach PZPN — progi wieku to model (zgodny z obserwacją, że
  w klasach A–C gra się po czterdziestce).
* Ścieżki inne niż trener to epilog (praca, awanse, uprawnienia, wiadomości) — bez osobnej rozgrywki.

## P111 (2.1.18) — droga trenerska UEFA C → Pro i płynne przejście do kariery menedżera

KROK 0 — źródła: uchwała PZPN V/75 (tekst jednolity, 02.2025 — jak wyżej: § 30 UEFA B po roku od dyplomu C albo po 5 latach
gry na III lidze lub wyżej, § 14–15 UEFA A, § 5–7 UEFA Pro w Szkole Trenerów, § 17–20 kurs B+A dla byłych zawodników);
kolejność stopni C → B → A → Pro — UEFA Coaching Convention (UEFA, wydanie 2020).

* `drabina.ts: drabinaLicencji(s)` — stopnie z ich stanem (posiadana / kurs w toku / dostępna / później / dalej) i ligami, w których
  są wymagane (`licencje.ts: wymaganaLicencja`) — jeden widok „Po karierze” i w profilu trenera (`ui/trener/DrabinaLicencji.tsx`).
* `przejscie.ts`: kurs licencyjny w toku przechodzi jako `s.kursLicencji` (pozostałe tygodnie, bez drugiej opłaty); dyplomy
  (`s.trenerDyplomy`) i staż zawodniczy (`s.trenerStaz`) przechodzą do profilu trenera.
* `licencje.ts: warunekKursu` — te same zasady co `nastepnyKurs`: rok po dyplomie (`ODSTEP_KURSOW`), skrót UEFA B dla byłego
  zawodnika (`STAZ_B`); stałe w `staleKursow.ts` (bez cyklu importów). Stare zapisy bez dat dyplomów — bez blokady odstępu.
* Ścieżki „działacz” i „dyrektor” (urzędnik klubu/związku) były już w 2.0.5 (`sciezki.ts`) — bez zmian. Parytet 98.
