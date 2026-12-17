# Stadiony i dane klubów — dopełnienie (OSM, 90minut, Wikidane)

Dopełnia pipeline `scripts/stadiony` (jego moduły są tylko importowane, nic w nim nie zmieniamy) i audyt
`scripts/audyt-wojewodztw` (też tylko import). Zasada: **tylko potwierdzone dane**. Czego nie da się potwierdzić, zostaje
bez zmian — gra ma wtedy wartości generowane (pojemność z widełek ligi, otoczenie z DNA stadionu, „obiekt z profilu”).
Źródeł nie pokazujemy w grze — URL-e są tylko w komentarzach słowników i w plikach roboczych.

## Tester (liczby przed → po)

```bash
cd gra-menedzer
npx tsx scripts/stadiony-dane/tester.ts                         # stan teraz
npx tsx scripts/stadiony-dane/tester.ts --zapisz /tmp/przed.json # zapamiętaj „przed”
npx tsx scripts/stadiony-dane/tester.ts --porownaj /tmp/przed.json --braki /tmp/braki.json
```

Liczy tymi samymi funkcjami co gra: otoczenie OSM (z regułą rezerw), geometria boiska (`OBIEKTY_OSM`), kształt trybun
(`KSZTALTY_OSM`), rok (`rokZalozenia`), pojemność (`pojemnoscKlubu`), nazwa i adres stadionu (po nałożeniu
`krajowe-adresy`/`regionalne-adresy`). Pokazuje też kluby szczebli 1–4 z pojemnością poniżej wymogu licencji PZPN
(`licencjaKlubu.LIC_POJEMNOSC`) i boiska wielkości orlika. Kod wyjścia 1 przy błędzie spójności (rok poza 1880–2026,
pojemność ≤ 0 lub > 60 000, kształt trybun bez obiektu, klub bez stadionu). Stadion każdej drużyny liczy w trzech
grupach: prawdziwy obiekt z OSM / przybliżony (flaga `przyblizony` w `scripts/stadiony/dane/obiekty.json`) / brak (ma być 0).

## A. Obiekty z OpenStreetMap — `obiekty.py`

```bash
python3 scripts/stadiony-dane/obiekty.py --wszystko        # wspólne obiekty, orliki, nieznalezione, trybuny + przekodowanie
python3 scripts/stadiony-dane/obiekty.py --trybuny         # bez sieci (po każdym przebiegu buduj.py — odtwarza dodatki)
```

- `--wspolne`: klub na cudzym stadionie (`WSPOLNE_STADIONY` w `src/data/ksztaltyStadionow.ts`, np. Wieczysta → stadion
  im. Reymana, Pogoń Grodzisk → Znicz Pruszków). Najemca dostaje otoczenie i układ gospodarza, a jego dawny obiekt
  przechodzi na rezerwy (gra szuka danych „X” dla „X II”).
- `--orliki`: boisko klubu mniejsze niż 60 × 35 m (orlik/boisko szkolne), a mecze ligowe wymagają min. 90 × 45 m →
  jedyne duże boisko piłkarskie w 450 m od punktu lokalizacji.
- `--nieznalezione`: kluby bez obiektu — nazwa stadionu/klubu w nazwie obiektu OSM, ulica z adresu (highway o tej
  nazwie → jedyne duże boisko ≤ 150 m), miejscowość z adresu (wieś → jej jedyne duże boisko).
- `--przyblizone`: każda drużyna ma mieć stadion — klub, którego obiektu nie da się potwierdzić, dostaje obiekt
  PRZYBLIŻONY w swojej miejscowości: najbliższe duże boisko z OSM (≤ 3 km od środka miejscowości, jeszcze nieprzypisane
  innemu klubowi; prawdziwa geometria i otoczenie, typ `przyblizony_boisko`), a gdy takiego nie ma — wolne miejsce przy
  centrum z prawdziwym otoczeniem OSM i obiektem z profilu (`przyblizony_profil`). Flaga `przyblizony` jest tylko
  w `obiekty.json` (wewnętrznie) — gra jej nie pokazuje.
- `--trybuny`: trybuny z dodatkowych znaczników OSM: `building=roof` wzdłuż linii (zadaszona trybuna), budynek o nazwie
  „Trybuna…”, punkty i obrysy `leisure=bleachers`, `building=grandstand`, `man_made=grandstand` z całej Polski
  (`--pobierz-trybuny`: 15 kafli Overpass → `.cache/trybuny_pl.json`). Każda dodana trybuna ma pole `zr`.
- Wszystko zapisuje się do `scripts/stadiony/dane/obiekty.json` i pamięci `.cache/raw` → `src/data/stadionyOsm.ts`,
  `src/data/otoczenieOsm.ts`, raport `scripts/stadiony/dane/raport.txt`. Dziennik zmian: `dziennik.json`.
- Sieć: moduł `siec.py` pipeline'u (ogólny User-Agent bez danych osobowych, czekanie przy 429/504) + przerwa ≥ 2 s.

Rysunek: 3D bierze kształt z `ksztaltStadionu` (te same dane), 2D (`src/ui/WidokStadionu.tsx` + `src/ui/stadion2d/planOsm.tsx`)
rysuje trybuny po prawdziwych bokach, z ich długością, dachem i bieżnią, a pod spodem prawdziwe otoczenie (leniwie).

Podgląd danych bez budowania gry: `python3 scripts/stadiony-dane/zrzut.py <katalog> "Klub" … [--obiekty stare.json --raw stary_katalog --sufiks _przed]`.

## B. Dane klubów — `minut90.py`, `wikidane.py`, `scal.py`

```bash
npx tsx scripts/audyt-wojewodztw/macierz.ts $K przed                          # macierz braków (klubyBraki)
python3 -I scripts/stadiony-dane/minut90.py $K/macierz-przed.json $K/m90       # 16 województw (ligireg-1…16)
npx tsx scripts/stadiony-dane/tester.ts --braki $K/braki.json
python3 -I scripts/stadiony-dane/wikidane.py $K/braki.json $K/wd
python3 -I scripts/stadiony-dane/scal.py $K/braki.json $K/m90/propozycje.json $K/wd/propozycje.json --sucho   # przegląd
python3 -I scripts/stadiony-dane/scal.py $K/braki.json $K/m90/propozycje.json $K/wd/propozycje.json           # zapis
```

- 90minut.pl: karty „Skarb – O klubie” — rok, pojemność, nazwa stadionu, adres; potwierdzenie miejscowością klubu
  (rdzeń `minut90_audyt.py`), odstęp 2 s, pamięć podręczna, uczciwy User-Agent, bez obchodzenia blokad.
- Wikidane: P571 (rok), P115 → P1083 (pojemność); tylko jednoznaczna nazwa i zgodna miejscowość.
- regiowyniki.pl (wszystkie 16 województw — `audyt-wojewodztw/uzupelnij.py --etap regio`): stadion/adres z protokołu
  ostatniego meczu domowego, pojemność z karty obiektu → `regio_filtr.py <macierz.json> <uzup/propozycje.json> <uzup/cache> <wyj.json> [--pokaz]`
  przepuszcza tylko OBIEKT WŁASNY klubu (ta sama miejscowość albo nazwa obiektu = nazwa klubu z miejscowością; bez nazw
  ogólnych, bez obiektów innych klubów, w miastach z kilkoma klubami nazwa musi zawierać słowo nazwy klubu; pojemność
  w granicach szczebla) → wynik do `scal.py` jak propozycje 90minut/Wikidanych.
- `scal.py` dopisuje tylko to, czego nadal brakuje (nie nadpisuje, nie rusza wartości generowanych gdzie indziej).

## Stadiony przybliżone (ocalone w P9)

`python3 scripts/stadiony-dane/przyblizone.py [--sucho] [--kluby "…"]` — próba potwierdzenia w OSM obiektów oznaczonych
`przyblizony` (adres → obiekt klubu → nazwa boiska → jedyne boisko we wsi). Ostatni przebieg: `przyblizone_raport.md`
(63 → 54 przybliżonych). Sieć: `siec.py` pipeline'u (Nominatim ≤ 1 zapytanie/s, bez obchodzenia blokad).
