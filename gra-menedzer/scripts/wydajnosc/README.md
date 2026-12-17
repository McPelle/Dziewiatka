# Regresja wydajności

Dwa narzędzia:

* **`mierz.mjs`** — pomiar gry w przeglądarce jak na telefonie (Playwright/Chromium, viewport iPhone 13, CPU spowolnione 4×
  przez CDP) + przebieg headless do rozmiaru zapisu. Wynik trafia do historii i jest porównywany z poprzednim pomiarem.
* **`profilSilnika.ts`** — szybki profil samego silnika (node, bez przeglądarki): start kariery, okres przygotowawczy,
  N dni, zapis/wczytanie; ranking funkcji z profilu CPU i **odcisk stanu końcowego** (do sprawdzenia, że optymalizacja
  nie zmieniła wyniku gry).

## Uruchomienie

```bash
cd gra-menedzer
node scripts/wydajnosc/mierz.mjs --buduj --etykieta baza          # kompilacja strony + pełny pomiar
node scripts/wydajnosc/mierz.mjs --porownaj                        # kolejny pomiar + tabela przed/po
node scripts/wydajnosc/mierz.mjs --strona /ścieżka/strona --bez-3d # gotowa kompilacja strony (folder PWA)
node scripts/wydajnosc/mierz.mjs --url http://localhost:8765/      # już serwowana strona
node scripts/wydajnosc/mierz.mjs --buduj-profil --bez-3d --bez-sezonow   # profil CPU z czytelnymi nazwami funkcji

npx tsx scripts/wydajnosc/profilSilnika.ts --dni 60                 # czasy silnika + odcisk stanu
npx tsx scripts/wydajnosc/profilSilnika.ts --dni 60 --profil /tmp/p.cpuprofile   # + ranking funkcji (self/total)
npx tsx scripts/wydajnosc/profilSilnika.ts --zakres start --profil /tmp/s.cpuprofile  # profil samego startu kariery
```

| opcja `mierz.mjs` | znaczenie |
|---|---|
| `--strona KATALOG` | kompilacja strony (wynik `scripts/build-strona.mjs`); domyślnie `$SCRATCH/strona_test` (bramka `bramka_strona.sh`) |
| `--buduj` / `--buduj-profil` | `expo export` + `build-strona.mjs` do `$SCRATCH/wydajnosc/strona` (profil: bez minifikacji) |
| `--url ADRES` | mierz już serwowaną stronę (bez wbudowanego serwera) |
| `--porownaj` | pełna tabela przed/po względem poprzedniego wpisu historii |
| `--wzgledem ETYKIETA` | porównuj z ostatnim wpisem o tej etykiecie (np. `baza`) zamiast z poprzednim |
| `--etykieta NAZWA` | nazwa wpisu w historii |
| `--prog 15` | próg alarmu w % (domyślnie 15) |
| `--cpu 4` / `--dni 60` | spowolnienie CPU i liczba dni `dalejDzien` |
| `--profil` | profil CPU (CDP) nowej kariery, dni i ekranów → `profil.cpuprofile` + ranking funkcji |
| `--bez-3d` / `--bez-sezonow` / `--tylko-3d` | pomija mecz 3D / przebieg 3 sezonów headless; tylko mecz 3D (np. powtórka, gdy audyt 3D nie przeszedł) |
| `--scenariusz KOD` | kariera headless (format `scripts/testy-gry`), domyślnie `20261203:slaskie-b-bytom:4:istniejacy:kariera:0` |
| `--gra KATALOG` | kopia gry dla przebiegu headless (np. migawka kodu „przed”) |

Wyniki: `$SCRATCH/wydajnosc/historia.json` (wszystkie pomiary), `ostatni.json`, `audyt3d/raport.html`, `profil.cpuprofile`
(`$SCRATCH` = katalog roboczy sesji albo `$WYDAJNOSC_TMP`). **Kod wyjścia 3 = alarm**: któraś metryka pogorszyła się o
ponad 15% (i ponad minimalną różnicę bezwzględną — żeby szum kilku ms nie alarmował).

## Co jest mierzone

| metryka | jak |
|---|---|
| start → menu | od nawigacji do klatki z „Nowa kariera” |
| nowa kariera | suma kroków kreatora (Śląskie → Klasa C → Racibórz → Wybierz): od dotknięcia do klatki z kolejnym ekranem |
| okres przygotowawczy | wszystkie dni okresu przed startem ligi |
| dalejDzien (śr / p95 / max) | N dni przez hak `window.__dz` (src/ui/pomiarWydajnosci.ts): sam silnik oraz z odświeżeniem widoku |
| autozapis | `zapisz()` po N dniach: JSON + IndexedDB, rozmiar zapisu w przeglądarce |
| zapis po 1 i 3 sezonach | `scripts/testy-gry/kariera.ts` (prawdziwy silnik + bot), także dzień i `nowySezon` w node |
| sterta JS | `Runtime.getHeapUsage` po wymuszonym GC: menu / po starcie kariery / po N dniach |
| długie zadania | `PerformanceObserver("longtask")` w każdej fazie (bez meczu 3D) |
| zakładki | Event Timing: od dotknięcia paska do namalowania klatki (najlepszy z 2 przejść) |
| mecz 3D | `scripts/silnik/audyt.mjs` (FPS, 1% low, wywołania rysowania, długie zadania przy CPU 1× i 4×) — przez stronę-przekierowanie na serwowaną kompilację |

Hak `src/ui/pomiarWydajnosci.ts` działa tylko, gdy narzędzie ustawi `window.__dzPomiar` przed startem (w grze nic nie robi).

## Uwagi

* Maszyna współdzielona z innymi procesami daje duży szum czasów — narzędzie zapisuje obciążenie (`loadavg`) i ostrzega.
  Do oceny optymalizacji silnika używaj `profilSilnika.ts` naprzemiennie przed/po na tej samej migawce kodu i porównuj
  **odcisk** — musi być identyczny (czyste przyspieszenie, ten sam przebieg gry).
* Service worker jest w pomiarze zablokowany (inaczej w tle pobierałby wszystkie części gry i herby).
* **Determinizm**: moduł silnika nie może zapamiętać `Math.random` przy imporcie (`const los = Math.random`) — taka
  referencja omija ziarno ustawiane później (`testy-gry/srodowisko` → `ustawZiarno`, `generatorTreningu/los` → `zLosem`)
  i daje rzadki inny odcisk przy tym samym ziarnie (tak było w `engine/wydzialGier.ts`: protest po meczu losowany „naprawdę”).
  Zawsze `() => Math.random()`.

## Runda 2 (strażnicy dnia, autoskład, historia klubu)

* `dalejDzien` liczy `Object.values(s.zawodnicy)` raz i podaje listę strażnikom (`zapewnijUmiejetnosci`, `zapewnijDna`,
  `zapewnijBiografie`); `zapewnijDna` w dniu bez nowych osób robi tylko przejście sprawdzające (mapa DNA → osoba
  z ostatniego pełnego przebiegu; nowa osoba / brak DNA / duplikat → pełny przebieg w tej samej kolejności co dawniej).
  (Runda 3: mapę zastąpiło sprawdzenie unikalności DNA w buforze Float64Array — generatory tworzą obiekty osób co dzień
  od nowa, więc mapa po tożsamości obiektu prawie nigdy nie trafiała.)
* `autoSklad` / `przydzielSloty`: wartości par (ocena × dopasowanie) liczone raz do macierzy, sortowanie indeksów tym
  samym porównaniem (stabilne — identyczna kolejność), młodzieżowiec / spoza UE raz na zawodnika.
* `historiaKlubu`: część stała (media, legendy, ludzie, tradycje, sezony, puchary i rekordy z archiwum) w pamięci po
  faktach klubu i rozegranych sezonach; co kolejkę tylko rywalizacje, rekordy kadry, trofea i wstęp.

## Runda 3 (nowe generatory, start gry, paczka startowa)

* `zapewnijBudowe(s, { lista })` — `dalejDzien` podaje tę samą listę osób co pozostałym strażnikom.
* `zapewnijDna`: szybkie sprawdzenie = DNA wszystkich osób do bufora, sortowanie, szukanie duplikatów (bez alokacji);
  pełny przebieg tylko przy nowej osobie / braku DNA / duplikacie (12,8 → 5,2 ms/dzień).
* Nowa gra: `klubDoKariery` (generatorKarier/klubyKariery) odrzuca kluby po różnicy szerokości geograficznej przed
  liczeniem odległości (ścisła dolna granica — wynik ten sam), `umiejetnosci.zapisz` nie dekoduje świeżo zakodowanego
  napisu, `wydarzeniaZycia` pamięta hasze id.
* Puchary krajowe (`pucharyKrajuDzien`): ~1 s w PIERWSZYM dniu rozstrzygnięć to jednorazowe dekodowanie statycznych
  danych okręgów/podokręgów, nie koszt dzienny.
* Paczka startowa: dane przynależności (`src/data/przynaleznosc/wszystkie.ts`, ~0,43 MB) są osobną częścią ładowaną przez
  `import()`. `ui/zapis.ts → wczytajDaneGry()` (przynależność + prawdziwe flagi kibiców) jest czekane przed wczytaniem
  zapisu, a App.tsx pokazuje „Wczytywanie danych gry…” poza menu, dopóki dane nie dojdą. W node (narzędzia, testy) dane
  wczytują się synchronicznie (`module.require`) przy pierwszym użyciu.
* `relacjeKibicowSiec` (0,12 MB) zostaje w paczce startowej: przy imporcie modyfikuje bazowe dane derbów/relacji.

## Bramka wydajności przed łatką (ocalone w P9)

* **`bramka.mjs`** + **`przegladarka3.mjs`** + **`buduj.sh`** — cała gra na 3 profilach (komputer, iPhone, słaby Android) na buildzie
  produkcyjnym: rozmiary paczek, start zimny/ciepły, FPS menu/stadionu/konferencji/meczu 3D, sterta, czas dnia i sezonu.
  `node scripts/wydajnosc/bramka.mjs [--buduj] [--strona KATALOG] [--zapisz-baze]` (kod 3 = regresja > progu). Ciężkie — przez
  kolejkę `flock $S/ciezkie.lock`, build sam staje w `build.lock`.
