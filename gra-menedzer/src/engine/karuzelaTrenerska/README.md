# Karuzela trenerska (audyt 9.12: punkty 18, 32, 33, 38)

Stan w zapisie: opcjonalne `s.karuzela` (`typy.ts → StanKaruzeli`), tworzony leniwie (`stan.ts → stanKaruzeli`). Stare zapisy
działają bez migracji. Tożsamość taktyczna nie zajmuje miejsca w zapisie — liczy się z DNA trenera.

| plik | co robi |
|---|---|
| `tymczasowi.ts` (#18) | zwolnienie trenera klubu AI: 30–60% okres tymczasowy (asystent, trener rezerw / U-19, dyrektor sportowy, trener juniorów, kierownik z licencją; 1–6 kolejek, pod koniec sezonu do końca), status licencji: `ok` / `60dni` (licencja klubowa Ekstraklasy i I ligi: 60 dni na trenera z UEFA Pro) / `warunkowa` (zgoda związku dla licencji o stopień niższej) / `brak` (kara za mecz z taryfikatora szczebla); koniec okresu: „z tymczasowego na stałe” (dobry bilans) albo następca z rynku (`data/trenerzy → obsadzWakat`); klub czeka, gdy złożył ofertę trenerowi gracza bez pracy |
| `tozsamosc.ts` (#38) | profil taktyczny z `generatorAkcji/trenerAI → charakterTrenera` (DNA): ulubione ustawienie wg stylu i szczebla, plan kryzysowy (seria porażek; uparty trzyma się planu, nerwowy reaguje szybciej), plan na faworyta (analityk/elastyczny), pressing, linia obrony, młodzież; korekta nastawienia (hazardzista / asekurant / kryzys); raport skauta; wiadomości „📋 Taktyka rywali” (nowy trener, kryzys, powrót do stylu) |
| `reputacja.ts` | renoma trenera gracza 0–100 (szczebel, tytuły, awanse, spadki, bilans, licencja, nagrody, rozstania, media, czas bez pracy) |
| `rozstanie.ts` (#32) | porozumienie stron (odprawa wg postawy zarządu), rezygnacja (kara umowna przy umowie zawodowej, miesiąc wypowiedzenia przy półzawodowej, nic przy amatorskiej), zapowiedź odejścia z końcem sezonu; reakcje zarządu, kibiców (miejsce w tabeli), prasy; wpis w karierze i dzienniku |
| `bezPracy.ts` (#33) | okres bez pracy tydzień po tygodniu: świat gra dalej (`dalejDzien`, klub gracza prowadzi AI, dane trenera zabezpieczone), plan tygodnia (odpoczynek, obserwacje, staż krajowy/zagraniczny, ekspert TV, kadra wojewódzka ZPN, doszkalanie), kurs UEFA z własnych oszczędności (nabór na UEFA Pro raz w roku, egzamin wstępny), oferty wg renomy (kluby z tymczasowym, kluby w kryzysie „za plecami” trenera, latem; oferty „strażaka”), odprawa przy zwolnieniu |
| `zmianaKlubu.ts` | hak `przejmijKlub`: wakat w starym klubie, trener AI nowego klubu na rynek, koniec przerwy (efekt świeżości) |

## Haki
* `engine/sezon.ts`: `formacjaAI(klubId, s?, rywalId?)` i `nastawienieAI` → tożsamość; `stylRywala` (dopisek), `scoutRywala` (pole `trener`),
  `trenerzyWTrakcie` (zwolnienie AI → `zwolnienieAI`, co kolejkę `tydzienTymczasowych` + `tydzienTozsamosci`), `przejmijKlub` → `poZmianieKlubuGracza`.
* `engine/meczNaZywo.ts` (formacja i nastawienie AI), `engine/puchar.ts` (rywal w pucharze), `engine/kartaMeczu.ts`, `generatorTaktyki/rywal.ts` (analiza asystenta — ta sama formacja co w silniku).
* `engine/types.ts`: `StanGry.karuzela`. `generatorTransmisji/media.ts`: eksport `STACJE_TV` (wymyślone stacje dla eksperta TV).
* UI: `ui/karuzela/BezPracyPanel.tsx` i `RozstanieKarta.tsx` na Pulpicie, sekcja „Trener rywala” w `ui/Scouting.tsx`.

## Testy
`flock …/ciezkie.lock -c 'npx tsx scripts/trener-kariera/tester.ts [--szczeble 1,4,B] [--sezony 2]'`, szybka próbka `scripts/trener-kariera/szybki.ts`,
zapisy i zrzuty: `scripts/trener-kariera/zapis.ts` + `zrzuty.mjs` (opis w `scripts/trener-kariera/README.md`).
