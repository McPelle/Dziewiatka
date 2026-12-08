# Testy gry (headless + przeglądarka)

Generator testów przechodzi „Dziewiątkę” na **prawdziwym silniku** (`dalejDzien`, `nowySezon`, zapis/wczytanie z
`src/ui/zapis.ts`) — bez UI, z botem, który podejmuje decyzje jak gracz — i wyłapuje błędy: wyjątki, zawieszenia,
NaN/undefined w stanie, niespójności lig i kadr, dziury w kalendarzu, awanse/spadki niezgodne z regułami, gubienie klubów
przy przejściu sezonu, puchnięcie zapisu i wolne dni. Każda kariera ma ziarno — każdy błąd da się odtworzyć jedną komendą.

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/testy-gry/uruchom.ts --szybko                 # krótki przebieg: 6 karier × 1 sezon (~2–3 min)
npx tsx scripts/testy-gry/uruchom.ts                          # pełny: każde województwo × 3 sezony
npx tsx scripts/testy-gry/uruchom.ts --kariery 24 --sezony 5  # długi przebieg
npx tsx scripts/testy-gry/uruchom.ts --scenariusz "<kod>" --sezony 3   # odtworzenie jednej kariery z raportu
npx tsx scripts/testy-gry/uruchom.ts --szybko --przegladarka  # + Playwright: główne ekrany wersji web, błędy JS
npx tsx scripts/testy-gry/uruchom.ts --tylko-przegladarka --dist /ścieżka/do/dist   # tylko przeglądarka, gotowy build
```

| opcja | znaczenie |
|---|---|
| `--sezony N` | sezony na karierę (domyślnie 3, `--szybko`: 1) |
| `--kariery K` | liczba karier (domyślnie: liczba województw, `--szybko`: 6) |
| `--szybko` | krótki przebieg; pełne kontrole stanu co 14 dni zamiast co 7 |
| `--ziarno Z` | ziarno bazowe (domyślnie z zegara — wypisywane w raporcie) |
| `--scenariusz KOD[,KOD…]` | kariera (lub kilka, po przecinku) z kodu `ziarno:ścieżka:poziom:typ:tryb:klub` (z raportu) |
| `--rownolegle P` | ile karier naraz (osobne procesy; domyślnie liczba rdzeni − 1, maks. 6) |
| `--wyjscie KATALOG` | gdzie zapisać raport (domyślnie `$TESTY_GRY_WYJSCIE` albo `/tmp/dziewiatka-testy-gry`) |
| `--limit-zawieszenia S` | po ilu sekundach bez postępu proces kariery uznajemy za zawieszony (domyślnie 180) |
| `--prog-dnia MS` | dzień dłuższy niż MS ms → ostrzeżenie „czas-dnia” (domyślnie 4000) |
| `--przegladarka` / `--tylko-przegladarka` | tryb Playwright (Chromium) |
| `--z-3d` | nie wyłączaj grafiki 3D w teście przeglądarkowym (domyślnie `dz_3d=0`: WebGL na SwiftShader w headless zabija kartę i zasłania przyciski; service worker strony jest blokowany) |
| `--url` / `--dist` / `--html` | źródło wersji web: działający serwer, gotowy folder strony (wynik `scripts/build-strona.mjs`) albo katalog `expo export`; bez nich — świeży build jak przy wydaniu: `expo export` → `build-strona.mjs` (gra ładowana w częściach; stary jednoplikowy build już nie działa) |

Kod wyjścia: 0 — brak błędów, 1 — są błędy (ostrzeżenia nie psują wyniku), 2 — awaria samego testera.

## Co robi przebieg

* **Scenariusze** (`scenariusze.ts`): K karier z ziarna — województwa po kolei (wszystkie z `SCIEZKI`, także dodane później
  przez generator województw), szczeble od Ekstraklasy do najniższej klasy (pierwsza kariera zawsze w Ekstraklasie, ostatnia
  w najniższej klasie), co trzecia kariera to **własny klub** (`stworzWlasnyKlub`, w klasach A/B/C dołącza do grupy jak w
  kreatorze), co siódma inny tryb (`runda`, `ratuj`). Klub istniejący wybierany tak jak w `NowaGra` (ścieżka zgodna z
  województwem klubu).
* **Bot** (`bot.ts`) codziennie: odpowiada na konferencje, decyzje reżysera (część zostawia do terminu), oferty za
  zawodników (przyjmij/odrzuć/kontra), oferty pracy trenera (rzadko zmienia klub), prowadzi negocjacje (podbija, proponuje
  kontrakt, decyzje medyczne), w tygodniu: fokus/intensywność treningu, transfery (oferty i szybkie kupno), zwolnienia przy
  przepełnionej kadrze, przedłużenia kontraktów (negocjacje i szybkie), kontrakt trenera, sponsorzy (podpisanie, czasem
  zerwanie), przetargi na budowy (obiekty i stadion), rozmowy z zawodnikami, ręczny skład z inną formacją albo asystent.
  Po zwolnieniu szuka pracy. Każde wywołanie API w `try/catch` — wyjątek to błąd gry (`wyjatek:<akcja>`).
* **Sezon**: `dalejDzien` aż do końca sezonu → baraże gracza → `nowySezon` → **zapis i wczytanie** przez
  `zapisZTekstu` (wszystkie migracje `przygotuj` z `src/ui/zapis.ts`), dalsza gra na wczytanym stanie. Po pierwszym
  sezonie dodatkowo „stary zapis” (bez reżysera, transmisji, pamięci rozmów, DNA i biografii) musi się wczytać i grać.
* **Pomiar**: czas każdego dnia (średnia, p95, max z opisem dnia), `nowySezon`, zapisu/wczytania, rozmiar zapisu po sezonie.
* **Zawieszenia**: każda kariera to osobny proces z pulsem co 10 dni; brak pulsu przez `--limit-zawieszenia` → proces
  zabity i zgłoszony z ostatnim stanem. Sezon dłuższy niż 520 dni → „zawieszenie”.

## Inwarianty (`inwarianty.ts`)

Dopisanie nowego: obiekt w tablicy `INWARIANTY` — `id`, `opis`, `waga` (`blad`/`ostrzezenie`), `kiedy`
(`dzien`, `tydzien`, `koniec`, `przejscie`, `wczytanie`) i `sprawdz(kontekst) → string[]`. Kontekst: stan `s`, migawka
sprzed przejścia/zapisu `przed`, liczebności lig na starcie, prywatna `pamiec` inwariantu, tryb gry. Opis zaczynający się
od `[ostrzeżenie] ` jest zgłaszany jako ostrzeżenie mimo wagi `blad`.

Obecne: `nan-undefined`, `teksty-z-dziura` (undefined/NaN w wiadomościach, raportach dnia, konferencjach),
`zawodnik-w-dwoch-klubach`, `kluby-bez-ligi`, `liczba-druzyn`, `reguly-zpn` (brak reguły ZPN dla granicy, strefy większe
od ligi), `terminarz`, `mecze-bez-wyniku`, `koniec-sezonu-kompletny`, `kalendarz` (cofanie, dziury > 3 dni),
`kolejka-monotoniczna`, `sklad`, `awanse-spadki` (awans z dolnej połowy / spadek z górnej = błąd — chyba że silnik zapisał awans w rejestrze
`generatorAwansowSpadkow/awanseSpozaStrefy` jako zgodny z regulaminem: rezerwy wyżej w tabeli bez prawa awansu, przy czym miejsce po
pominięciu rezerw musi mieścić się w strefie, albo uzupełnienie wolnych miejsc po spadkach zależnych; gracz grający w jednej z lig granicy
musi dostać wyjaśnienie; spoza strefy
`strefyTabeli` ±3 = ostrzeżenie; mistrz bez awansu = ostrzeżenie), `przejscie-sezonu` (zgubione kluby, sezon/kolejka,
historia trenera), `zapis-wczytanie` (kluby, ligi, kadry, kasa, data po migracjach), `finanse`.

## Raport

`raport-<data>.html` i `.json` (+ `raport-ostatni.*`) w katalogu wyjściowym: kafle z podsumowaniem, tabela karier (liga,
klub, historia sezonów, błędy, czasy, rozmiar zapisu, kod scenariusza), problemy pogrupowane po rodzaju z przykładami,
stosami wywołań i **komendą odtworzenia**, zawieszenia, wynik przeglądarki (ekrany, zrzuty w `zrzuty/`, błędy JS),
pokrycie akcji bota i ostrzeżenia z konsoli silnika.

## Tryb przeglądarkowy (`przegladarka.ts`)

Playwright (globalny, Chromium z `PLAYWRIGHT_BROWSERS_PATH`) otwiera wersję web (folder strony serwowany lokalnym serwerem), przechodzi: menu → Nowa kariera →
Ekstraklasa → klub → zakładki (Klub, Skład, Tabela, Mecze, Transfery, Więcej + pozycje menu „Więcej”) → 40 × „Dalej” /
„Rozegraj mecz” → zakładki ponownie; potem wstrzykuje do IndexedDB zapis wygenerowany silnikiem (najniższa klasa, środek
sezonu), „Kontynuuj karierę”, zakładki i 7 dni. Zbiera `pageerror`, `console.error`, awarie karty (`crash`), zamyka nakładki (samouczek, konferencje), robi zrzuty każdego kroku.

## Pliki

* `uruchom.ts` — CLI, równoległe procesy, strażnik zawieszeń, raport.
* `kariera.ts` — jedna kariera (`npx tsx scripts/testy-gry/kariera.ts "<kod>" '{"sezony":2}'`).
* `scenariusze.ts`, `bot.ts`, `inwarianty.ts`, `raport.ts`, `przegladarka.ts`.
* `srodowisko.ts` + `zaslepki/` — zaślepki `react-native` i AsyncStorage (żeby `src/ui/zapis.ts` działał w Node) oraz
  deterministyczne `Math.random`/`Date.now` z ziarna.
