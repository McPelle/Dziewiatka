# Archiwum sezonów

Prawdziwe **tabele końcowe** ostatnich sezonów — od Ekstraklasy, przez III ligę, po IV ligę, V ligę, okręgówki,
klasy A, B i C we wszystkich 16 województwach — oraz **zdobywcy Pucharu Polski na szczeblu ZPN**. Dane trafiają do gry
jako realna historia klubów (historia w podglądzie klubu, kalendarium, rekordy) zamiast symulacji wstecznej.

## Jedna komenda

```bash
cd gra-menedzer
python3 scripts/archiwum/pobierz.py                       # 16 województw + centralne, 5 sezonów (2021/22–2025/26)
python3 scripts/archiwum/pobierz.py --woj opolskie        # jedno województwo (pozostałe zostają z poprzednich przebiegów)
python3 scripts/archiwum/pobierz.py --woj centralne       # Ekstraklasa, I, II i III liga
python3 scripts/archiwum/pobierz.py --sezony 10           # 10 sezonów wstecz (2016/17–2025/26)
python3 scripts/archiwum/pobierz.py --buduj               # bez sieci: dopasowanie, pliki gry, raport
python3 scripts/archiwum/pobierz.py --odswiez             # ponowne przetworzenie stron z pamięci podręcznej (po zmianie parsera)
npx tsx scripts/archiwum/test-archiwum.ts [--region Opolskie] [--klub Odra] [--kluby 5] [--cicho]   # tester w grze
```

Wymagania: Python 3 (biblioteka standardowa), Node (`npx tsx`), sieć tylko przy pobieraniu. Pełny przebieg 5 sezonów
to ok. 3 tys. stron (ok. 70–80 min przy odstępie 1,3 s); przerwanie niczego nie psuje — pamięć podręczna `.cache/`
(HTML, gzip) i gotowe pliki `dane/<woj>/<rok>.json` są wykorzystywane przy wznowieniu.

## Etapy

| etap | co robi | wynik |
|---|---|---|
| pobranie | indeks rozgrywek województwa w sezonie (`ligireg.php?id_sezon=…&id_okreg=…`), dla centralnych — archiwum sezonu i indeks III ligi; tabela końcowa każdej grupy (miejsce, mecze, punkty, Z-R-P, bramki, kolor strefy awansu/baraży, `id_klub`); finał Pucharu Polski ZPN (zdobywca = drużyna podkreślona w finale; wynik z perspektywy zdobywcy, karne / dogrywka) | `dane/<woj>/<rok>.json` |
| zrzut klubów gry | `zrzut-klubow.ts` — kluby wszystkich ścieżek z województwem wg tych samych reguł co `scripts/spojnosc` (IV liga i niżej → województwo ścieżki, wyżej → `wojKlubu`) | `dane/_kluby_gry.json` |
| budowa (`buduj.py`) | szczebel grupy w sezonie (1 Ekstraklasa … 4 III liga, 5 IV liga, dalej kolejne szczeble obecne w województwie w tym sezonie); tożsamość drużyny między sezonami = `id_klub` 90minut; **wynik sezonu z faktów** — szczebel w sezonie następnym (awans/spadek/utrzymanie), dla ostatniego sezonu rozstrzyga gra (szczebel startowy klubu), bez danych — wynik pusty; dopasowanie do klubów gry; pliki gry; raport | `src/data/archiwum/*.ts`, `dane/raport.txt`, `dane/raport.json` |

### Dopasowanie nazw (reguły weryfikatora spójności)

Klucz nazwy jak `kluczDuplikatu` w `scripts/spojnosc/wspolne.ts`: bez ogonków, bez form prawnych (KS, LKS, GKS, MKS,
LZS…), bez lat i dopisków w nawiasach; słowa jako zbiór (więc „Ceramika II Opoczno” = „Ceramika Opoczno II”);
oznaczenie rezerw musi się zgadzać. W obrębie województwa: zgodność klucza (1,0) → podzbiór, gdy nadmiarowe słowa to
miejscowość klubu gry (0,9) → literówka o 1 znak (0,8) → podzbiór z innymi słowami (0,7, tylko gdy jednoznaczny).
Pary niejednoznaczne są pomijane i wypisane w raporcie. Drużyny znane tylko z lig centralnych — dokładna zgodność klucza,
jednoznaczna w całej Polsce. W grze działa też dopasowanie zapasowe (ta sama zgodność klucza w województwie), więc
województwa dodane później dostają historię bez ponownego uruchamiania skryptu.

## Format danych gry (`src/data/archiwum/`)

- `<woj>.ts` (i `centralne.ts`) — jeden obiekt: `k` słownik drużyn `id_klub:nazwa|…`, `g` grupy
  `[rok, szczebel, kod, liga, grupa, id ligi, wiersze]` (wiersze `indeks.mecze.punkty.bz.bs.flagi` rozdzielone `;`,
  kolejność = miejsce; flagi: `a` strefa awansu, `b` baraże, `A`/`S`/`U` wynik, `?` rozstrzyga gra), `m` dopasowanie
  klub gry → drużyny, `p` puchary `[rok, zdobywca, finalista, wynik, id]`.
- `pliki.ts` — rejestr (generowany), `index.ts` — dekodowanie leniwe (pierwsze pytanie o historię) i API:
  `archiwumKlubu`, `pucharyKlubu`, `pucharyWojewodztwa`, `tabeleArchiwum`, `pokrycieArchiwum`, `archiwumObejmuje`.
- Nazwy lig bez sponsorów (gra nie używa prawdziwych marek: „Klasa A”, „IV liga”, „Puchar Polski — X ZPN”).

## Wpięcie w grę

- `engine/generatorSwiata/historia.ts` — `sezonyKlubu`: najpierw sezony rozegrane w grze, potem **prawdziwe sezony**
  (`zrodlo: "archiwum"`, z punktami, bramkami i tabelą), a symulacja wsteczna (kronika gry) tylko tam, gdzie danych brak:
  nie w sezonach z archiwum klubu ani w lukach między nimi; starsze sezony fikcji zaczynają się od prawdziwego szczebla.
  Klub IV ligi / okręgówki bez żadnego wpisu w archiwum, a województwo i sezon są w archiwum — bez fikcji (te szczeble
  źródło obejmuje w całości). Kalendarium: mistrzostwa, awanse, spadki, puchary ZPN. Rekordy: najlepszy wynik ligowy,
  najwięcej punktów i goli w sezonie, najlepszy bilans bramek.
- `ui/KronikaKlubu.tsx` — sezony z archiwum podpisane „90minut.pl”, z punktami i bramkami; dotknięcie otwiera pełną
  tabelę końcową (`ui/TabelaArchiwum.tsx`, tylko odczyt).
- Muzeum klubu (`ui/Muzeum.tsx`) — poza zakresem tego modułu (plik innego agenta); hak opisany w raporcie: można
  wołać `sezonyArchiwum(klub, woj, startSezon)` z `engine/generatorSwiata/historia.ts` i `TabelaArchiwum`.

## Zasady źródeł i ograniczenia

Tylko publiczne strony bez logowania (90minut.pl przez zwykłe HTTP, ISO-8859-2), uczciwy User-Agent, odstęp 1,3 s,
pamięć podręczna, bez obchodzenia blokad. Nic nie jest dopowiadane: brak drużyny w archiwum = brak danych.

- 90minut.pl nie ma wszystkich grup klas A/B/C w każdym województwie i sezonie (zakres w `dane/raport.txt`); regiowyniki.pl
  dla sezonów archiwalnych nie publikuje tabel (tylko listy rozgrywek), więc nie jest używane.
- Spadki nie są oznaczane kolorem w tabelach źródła — wynik sezonu bierzemy z szczebla w sezonie następnym. Gdy drużyny
  nie ma w następnym sezonie (liga poza zakresem źródła, wycofanie, fuzja), wynik zostaje pusty („utrzymanie” bez ⬆️/⬇️).
- Sezon 2019/20 (przerwany przez pandemię) i rozgrywki dzielone na rundy (mistrzowska/spadkowa) — bierzemy tabelę z
  największą liczbą meczów drużyny.
- Puchar: tylko szczebel ZPN (bez finałów podokręgów).
