# Generator zawodników i karier (`src/engine/generatorKarier/`)

Biografia każdego zawodnika: skąd pochodzi, jak wyglądały juniorskie lata, droga seniorska z epizodami, życie poza boiskiem,
rodzina (bez danych wrażliwych), zdrowie, agent, charakter, ciekawostki i plotki. Do tego „dynamiczna kariera” — wydarzenia
z życia w trakcie gry (ślub, dziecko, studia, praca, tęsknota za domem, oferta z zagranicy…), lekko zmieniające morale i formę.

## Jak to działa
- **Kotwica** (`z.bio`, ~60 bajtów): ziarno z DNA, sezon/wiek/szczebel w chwili „poznania” zawodnika, miejscowość rodzinna,
  pierwszy klub i ewentualna akademia, lista wydarzeń z gry (max 12). Cała reszta tekstu powstaje deterministycznie
  przy wyświetleniu (te same dane → ten sam życiorys; zmiany w grze, np. transfer, aktualizują np. dojazdy i plotki).
- **Miejscowość rodzinna**: realna miejscowość z danych gry (miasta klubów + baza współrzędnych). Im niższa liga, tym bliżej klubu
  (B-klasa: sąsiednie wsie, ~6 km mediany; Ekstraklasa/I liga: cała Polska). Nowe województwa działają automatycznie.
- **Juniorzy**: prawdziwy klub z miejscowości/okolicy (z danych gry) albo „miejscowy LKS/UKS”; akademia najbliższego klubu
  Ekstraklasy/I ligi (sukces albo odrzucenie w wieku 15–17 lat), późny rozwój, inna dyscyplina w dzieciństwie, bramkarz „z przypadku”.
- **Droga**: z `z.kariera` (spójna z danymi), plus epizody: wyjazd do pracy za granicę i powrót, przerwa na studia, futsal zimą, awans/spadek.
- **Charakter**: z ukrytych cech osobowości (`prof`, `ambic`, `lojal`, `temper`, `presja`, `sport`, `przyw`) i cech specjalnych.
- **Agent**: prawdziwe agencje z `data/agenci.ts` — tylko nazwa, bez dopowiadania; wygenerowani agenci dostają wymyśloną,
  kompozycyjną agencję regionalną (np. „Kujawsko-Pomorska Agencja Piłkarska „Linia Boczna””).
- **Prawdziwi zawodnicy** (`z.realny`): wyłącznie ścieżka klubowa z danych, reprezentacje z danych i ciekawostki boiskowe.
  Bez miejscowości, rodziny, pracy, zdrowia, plotek i bez wydarzeń z życia.

## Wcześniejsze kluby (klubyKariery.ts)
`generujKariere` (swiat.ts) bierze poprzednie kluby z `klubDoKariery`: prawdziwe kluby ze świata gry, szczebel zależny od wieku
(młodzi z niższych lig, weterani czasem z wyższych), blisko domu (`z.bio.m`) albo obecnego klubu. Gdy szczebla jeszcze nie ma
(świat budowany od góry), zostaje stara nazwa, a `zapewnijBiografie` podmienia ją po zbudowaniu świata. Migracja
`uregulujKarieryFikcyjne` podmienia w starych zapisach tylko fikcyjne kluby spoza regionu (bez realnych zawodników i historii z gry).

## Podpięcie
- `src/engine/dzien.ts` → `dalejDzien`: `zapewnijBiografie(s)` (nowi zawodnicy) i `wydarzeniaZycia(s)` (każdy zawodnik sprawdzany raz w tygodniu, ~1 wydarzenie/sezon).
- `src/ui/zapis.ts` → `przygotuj`: krok migracji „biografie” (stare zapisy).
- `src/ui/ProfilZawodnika.tsx` → `<BiografiaZawodnika />` (`src/ui/BiografiaZawodnika.tsx`): zwinięta zajawka, „więcej ▾”.
- `src/engine/types.ts` → pole `Zawodnik.bio`.

## Tester
```
npx tsx scripts/kariery/tester-biografie.ts [liczba=6] [indeksRegionu=0] [--realni] [--sezony=1]   # biografie
npx tsx scripts/kariery/tester.ts [--sezony=3] [--pokaz="Imię Nazwisko"]                         # spójność ścieżek i kadr
```
Pokazuje przykładowe biografie z każdego szczebla (+ obcokrajowiec, wolny zawodnik, prawdziwi), sprawdza determinizm,
brak prywatnych sekcji u prawdziwych zawodników, odległości dom–klub, rozmiar zapisu i symuluje wydarzenia z życia.

## Ścieżka klubowa i prawdziwe kariery (sciezka.ts, realne.ts)
- `sciezka.ts` — reguły spójności (R1–R8: bez nakładania etapów poza wypożyczeniem, wypożyczenie zawsze z klubu-właściciela
  do INNEGO klubu, rezerwy w ramach etapu klubu, lata rosnąco, jeden otwarty etap = obecny klub, sumy bez dublowania),
  `sprawdzKariere` (walidator), `naprawKariere` (deterministyczna naprawa), `sumyKariery`, `opisSciezki`, `uporzadkujKariery`
  (krok migracji „spójność karier” w zapis.ts i koniec `nowaGra`).
- `realne.ts` — prawdziwe kariery klubowe i reprezentacyjne z `src/data/karieryRealne.ts` (pipeline: `scripts/kariery/README.md`).
- UI: `src/ui/HistoriaKariery.tsx` (Historia kariery + Kariera reprezentacyjna w profilu).
