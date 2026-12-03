# Weryfikator spójności danych

Ładuje wszystkie dane gry (`src/data/*`, ścieżki `SCIEZKI`, słowniki klubów, herby, kibice, `assets/stadiony.json`)
oraz **stan świata po `nowaGra`** dla każdej ścieżki każdego województwa i wyłapuje sprzeczności.

```bash
cd gra-menedzer
npx tsx scripts/spojnosc/sprawdz.ts                 # pełny przebieg (~110 światów, ok. 2–3 min)
npx tsx scripts/spojnosc/sprawdz.ts --woj opolskie  # jedno województwo („centralny” = Ekstraklasa–III liga)
npx tsx scripts/spojnosc/sprawdz.ts --szybko        # jeden świat na województwo
npx tsx scripts/spojnosc/sprawdz.ts --bez-swiata    # tylko dane statyczne
npx tsx scripts/spojnosc/sprawdz.ts --napraw        # + poprawki pewne i mechaniczne
npx tsx scripts/spojnosc/sprawdz.ts --wyj <katalog> # katalog raportu (domyślnie scratchpad/spojnosc)
```

Wynik: `spojnosc.json` + `spojnosc.html` (podsumowanie per województwo, lista problemów, filtr wagi i rodzaju).
Wagi: **błąd** (pewna sprzeczność), **ostrzeżenie** (prawdopodobny problem — do przejrzenia), **info**.

## Kontrole

| kod | co sprawdza |
|---|---|
| `klub-dwa-stadiony` | ten sam klub z różną miejscowością/stadionem w różnych ścieżkach; stadion w danych ligi ≠ `assets/stadiony.json` |
| `stadion-dwa-kluby` | ten sam stadion (nazwa + miejscowość) u kilku klubów — rezerwy pomijane; nazwy ogólne („Stadion Miejski”) jako info |
| `stadion-obcy` | nazwa stadionu zawiera nazwę innego klubu z danych („Stadion KS Brzoza” u „AF Brzoza”) |
| `zawodnik-dwa-kluby` | id zawodnika w dwóch kadrach, niezgodne `klubId`, wolny i w kadrze, ta sama prawdziwa osoba (imię+nazwisko+data ur.) w dwóch klubach |
| `klub-duplikat` | ta sama drużyna pod różnymi nazwami (klucz bez form prawnych i lat + województwo + miejscowość), literówki, duplikat w lidze. Pary występujące razem w jednej tabeli ligi = osobne zespoły wg źródła (pomijane); AP/UKS/Akademia traktowane jako osobne kluby |
| `klub-dwie-ligi` | jedna nazwa klubu w dwóch różnych ligach (zwykle kolizja nazw dwóch klubów) |
| `zalozenie-*` | rok nierealny (<1860, >2026; <1890 ostrzeżenie), `zalozenie.ts` ≠ `stadiony.json`, rok w nazwie ≠ rok założenia, rezerwy ≠ 1. zespół, kronika (`historiaKlubu`) z wpisami/legendami/sezonami sprzed założenia |
| `herb-identyczny` | ten sam obraz (MD5 pliku PNG) u różnych klubów (poza rezerwami) |
| `herb-obcy` / `herb-brak-pliku` | nazwa pliku herbu = slug innego klubu albo nie pasuje do nazwy; różne herby jednego klubu; brak pliku |
| `stroj-barwy` | strój domowy (`stroje.ts`) bez barw klubu (`barwy.ts`) — porównanie w CIE Lab + odcień |
| `miejscowosc-woj` | współrzędne miejscowości poza konturem województwa (`granice.ts`), >8 km |
| `odleglosc` | klub daleko od środka swojej grupy (IV liga >170 km, okręgówka >110, A/B >75 i 3× typowej odległości) |
| `stadion-przypadek` | „Boisko w Klukowo” → „w Klukowie” (miejscownik z `generatorRozmow/odmiana.ts` + `generatorKarier/miejsca.ts`, muszą się zgadzać) |
| `pojemnosc` | pojemność nierealna dla szczebla (z danych i ze świata) |
| `liga-liczba` / `liga-sklad` | liczba drużyn vs źródło (komentarz „(16) — URL”) i vs opis regulaminu (`regulyZpn`: „spadają 16.–18.”), liga o tej samej nazwie z różnym składem w ścieżkach |
| `rezerwy-liga` | rezerwy w lidze 1. zespołu albo wyżej (dane i świat po `polaczRezerwy`); nazwa rezerw niepasująca do 1. zespołu („Fablok II” vs „MKS Fablok”) |
| `dna-duplikat` / `dna-brak` | zderzenia DNA w świecie (zawodnicy, sztaby, trenerzy AI jak w UI, sędziowie), osoby bez zapisanego DNA |
| `kibice-sprzecznosc` / `kibice-asymetria` | zgoda i kosa (lub przyjaźń z `derby.ts`) jednocześnie; A ma B na liście zgód/kos, a B (z własnym wpisem) nie ma A |

## Tryb `--napraw`

Tylko poprawki pewne i mechaniczne, tylko dla 10 „ręcznych” województw (pliki z nagłówkiem „WYGENEROWANE przez
scripts/wojewodztwa” są pomijane; województwa z generatora — świętokrzyskie, łódzkie, lubelskie, mazowieckie,
podkarpackie, wielkopolskie — są tylko raportowane, poprawki należą do `scripts/wojewodztwa`):

- nazwa stadionu w mianowniku po „w” → miejscownik (podmiana literału w pliku danych, gdy odmiana pewna),
- symetria relacji kibiców w `grupyKibicow.ts` (literał obiektu to czysty JSON — zapis bez zmiany formatu).

Wszystko inne (duplikaty, herby, roki, współrzędne) wymaga decyzji człowieka — jest w raporcie.
