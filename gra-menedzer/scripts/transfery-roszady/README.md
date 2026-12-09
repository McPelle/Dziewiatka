# Program transferów i roszad — `scripts/transfery-roszady`

Osobny program dla **Ekstraklasy, I ligi i II ligi**: transfery, wypożyczenia, powroty z wypożyczeń, rozwiązania umów,
zawodnicy bez klubu, numery na koszulkach, **trenerzy i całe sztaby** (asystenci, trenerzy bramkarzy i przygotowania,
analitycy, kierownicy, lekarze, fizjoterapeuci).

Cykl: **codzienne migawki w trakcie okna → raport różnic → po zamknięciu okna scalenie do danych gry jako poprawka**
(domyślnie na sucho, zmiany potwierdzone w 2 źródłach, kopia zapasowa i rollback).

Program nowego sezonu (awanse, spadki, nowe kluby) to **osobny program**: `scripts/nowy-sezon/`. Oba korzystają ze wspólnej
biblioteki `scripts/aktualizacja-swiata/` (źródła, przepisy, konfiguracja sezonów, kopie, walidacja).

## Polecenia (z katalogu `gra-menedzer/`)

```bash
P="npx tsx scripts/transfery-roszady/index.ts"

$P migawka                                        # migawka dnia (sezon z daty; sezon zaczyna się 1 lipca) + raport różnic
$P migawka --sezon 2027/28 --kluby "Lech Poznań,Cracovia" [--bez-kadr] [--bez-sztabow]
$P roznice                                        # raport różnic ostatniej migawki
$P roznice --od 2027-07-01 --do 2027-07-31        # zestawienie różnic z okresu → dane/<RRRR-RR>/raporty/roznice_*.md
$P podglad [--od D] [--do D]                      # „co by weszło, gdyby scalić dziś” — zawsze na sucho
$P scal --sezon 2027/28 --okno lato               # po zamknięciu okna: raport scalenia NA SUCHO
$P scal --sezon 2027/28 --okno lato --zastosuj    # poprawka danych gry (kopia → zmiany potwierdzone → walidacja → testy)
$P harmonogram --sezon 2027/28                    # instrukcja codziennych migawek z terminów okien (nie tworzy zadania)

$P konfig --sezon 2027/28 [--potwierdz okna]      # okna PZPN sezonu (brak pliku → szablon z poprzedniego sezonu)
$P kopie --sezon 2027/28 | cofnij --sezon 2027/28 [znacznik] | walidacja | zrodla --plik zrodla.md
```

Opcje: `--jedno-zrodlo` (przyjmij też zmiany z jednego źródła), `--przed-zamknieciem` (świadome scalenie przy otwartym
oknie), `--pelne-testy`, `--gra <kopia danych gry>`, `--wyjscie <katalog>`, `--bez-sieci`, `--dzis RRRR-MM-DD` (próby).

## Migawki i różnice

`migawka` czyta źródła (tylko odczyt) i zapisuje `dane/<RRRR-RR>/migawki/RRRR-MM-DD.json`: fakty transferowe z oknem
(lato/zima) i pewnością źródła, sztaby, kadry z numerami, stan każdego źródła. Od razu zapisuje różnicę do poprzedniej
migawki (`dane/<RRRR-RR>/roznice/RRRR-MM-DD.{json,md}`): nowe fakty, fakty, które zniknęły (sprostowania, upadłe
przymiarki), nowe i odchodzące osoby sztabów. Źródło zablokowane danego dnia niczego „nie usuwa” — porównujemy tylko źródła
działające w obu migawkach.

## Scalenie po zamknięciu okna

`scal --okno lato|zima` bierze terminy okien z `konfig/sezony/<RRRR-RR>.json` (okna zawodowe E–II liga):

* okno letnie: od dnia po końcu okna zimowego poprzedniego sezonu do końca okna letniego,
* okno zimowe: od dnia po końcu okna letniego do końca okna zimowego (np. scalenie 26.02–2.03).

Przy otwartym oknie program odmawia (kod 3) i odsyła do `podglad`. Scalenie robi najpierw świeżą migawkę (stan po
zamknięciu okna), a do planu bierze fakty, które źródła przypisały do tego okna. Każde scalenie trafia do
`dane/<RRRR-RR>/scalenia.json`.

Pewność: ✅ potwierdzona = dwa niezależne źródła (90minut + Transfermarkt) albo wpis gracza w CSV; 🟡 jedno źródło;
⛔ sprzeczna (różne kluby); 💬 przymiarka (czarny wpis 90minut). Domyślnie stosowane są tylko potwierdzone.

Przepisy sprawdzane przy każdej zmianie:
* PZPN — okna rejestracyjne z konfiguracji sezonu; ruch ogłoszony po zamknięciu okna dostaje ostrzeżenie
  (wyjątek: zawodnik bez kontraktu — FIFA RSTP art. 6.1, `konfig/fifa.json`),
* FIFA RSTP art. 10 — limit wypożyczeń międzynarodowych (6/6, powyżej 21 lat): nadwyżka wstrzymana do decyzji,
* limity kadr / list zgłoszeń szczebla (z konfiguracji sezonu i silnika gry): przyjście do pełnej kadry jest wstrzymane,
* numer na koszulce bez kolizji w nowym klubie (kolizja → gra nada numer).

Kolejność w oknie: powrót z wypożyczenia → odejście → przyjście (np. koniec wypożyczenia i sprzedaż w tym samym oknie
dają stan końcowy w nowym klubie).

`--zastosuj`: kopia `assets/rostery-pelne.json` i `src/data/trenerzy.ts` → zmiany → walidacja przed/po (liczą się tylko
NOWE błędy) → testy gry (tester herbów transferowych, osoby generowane, nadruki: numery 1–99 bez dubli; z
`--pelne-testy` także testy-gry). Na kopii danych (`--gra`) testy gry są pomijane, bo testery importują główne drzewo.
Wycofanie: `cofnij --sezon <RRRR/RR> [znacznik]` (per sezon, SHA-1 przed/po w manifeście).

Sztaby (poza pierwszym trenerem): gra nie ma jeszcze realnych sztabów E–II ligi — program zapisuje je w
`dane/<RRRR-RR>/sztaby.json` i w raporcie; pierwszy trener trafia do `src/data/trenerzy.ts`.

## Raporty

`dane/<RRRR-RR>/raporty/`: `scalenie_<okno>_<data>.{md,json}`, `..._zastosowane.{md,json}`, `podglad_*.{md,json}`,
`roznice_*.md`. JSON zawiera pełną listę zmian (z polem `stosowana`) — gotową do migracji istniejących karier.

## Harmonogram (włączany dopiero po zgodzie gracza)

Program **nie tworzy** zadania cyklicznego. Po zgodzie gracza, np. cron (codziennie 7:40, czerwiec–wrzesień i
styczeń–luty; migawka jest tylko odczytem — **nigdy** `--zastosuj` w zadaniu cyklicznym):

```cron
40 7 * 6-9 * cd /ścieżka/Dziewiatka/gra-menedzer && npx tsx scripts/transfery-roszady/index.ts migawka >> scripts/transfery-roszady/dane/cron.log 2>&1
40 7 * 1-2 * cd /ścieżka/Dziewiatka/gra-menedzer && npx tsx scripts/transfery-roszady/index.ts migawka >> scripts/transfery-roszady/dane/cron.log 2>&1
```

`harmonogram --sezon X` wypisuje dokładne daty z konfiguracji sezonu.

## Źródła

90minut.pl (transfery E–II, zielony/czerwony = pewne, czarny = przymiarka; trenerzy), Transfermarkt (transfery,
wypożyczenia, kadry z numerami, sztaby — okresowo AWS WAF „Human Verification”: program się wycofuje, nic nie obchodzi;
dla sezonu jeszcze nieopublikowanego TM pokazuje bieżący — program to wykrywa i takich danych nie używa), pl.wikipedia
(sztaby — tylko bez 429), pliki gracza. Uczciwy klient, robots.txt, limity tempa, pamięć podręczna; bez Facebooka,
Instagrama, Google. Źródła są tylko w raportach — nigdy w UI gry.

**Obejście ręczne:** `scripts/aktualizacja-swiata/reczne/<RRRR-RR>/transfery.csv`, `sztaby.csv`, `numery.csv`
(wzory w `reczne/_wzor/`; separator `;`). Wpis gracza = potwierdzony (np. z komunikatu klubu).

## Tester

```bash
npx tsx scripts/transfery-roszady/tester.ts [--zostaw]
```

Bez sieci, na syntetycznych migawkach i kopii danych w katalogu tymczasowym (29 sprawdzeń): okresy scalenia z konfiguracji,
szablony 2027/28 → 2029/30, pewność (2 źródła / jedno / sprzeczne / przymiarka), stosowanie tylko potwierdzonych,
powrót + sprzedaż w jednym oknie, przepisy PZPN (po oknie) i FIFA (limit wypożyczeń), trener i sztab, pełna kadra,
numery, walidacja, rollback bit w bit, CLI `scal` (odmowa przy otwartym oknie, na sucho, `--zastosuj` + `cofnij`).
