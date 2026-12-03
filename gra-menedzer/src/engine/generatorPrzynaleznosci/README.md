# Generator przynależności terytorialnej klubów

Każdy klub ma **stałą** przynależność: **województwo (ZPN) / okręg–podokręg (OZPN, PPN, podokręg) / powiat / gmina**
(TERYT). Na jej podstawie silnik wyznacza **linię klubu** — dla każdego szczebla dokładnie jedną ligę/grupę, do której
klub trafia po spadku albo awansie. Zawsze w swoim ZPN, swoim podokręgu i swojej grupie terytorialnej: klub z Krakowa,
spadając do klasy B, gra w klasie B podokręgu Kraków — nigdy Nowego Sącza ani Tarnowa.

Ten generator mówi **DOKĄD** trafia klub. **ILE** drużyn awansuje/spada i kto gra baraże — `generatorAwansowSpadkow`
(`przepisyLigi`, `strefyTabeli` w `sezon.ts`).

## Pliki

| plik | co |
|---|---|
| `index.ts` | API silnika (niżej) — drzewo lig z `SCIEZKI` (16 województw, bez „Losowego regionu”), wybór grup |
| `src/data/przynaleznosc/podzial.ts` | podział 16 ZPN 2026/27: jednostki (OZPN/PPN/podokręgi) ze źródłami (URL), reguły rozpoznawania jednostki z nazwy grupy, terytorium deklarowane (MZPN, WZPN) |
| `src/data/przynaleznosc/<woj>.ts` | WYGENEROWANE: kluby województwa → gmina TERYT, jednostka, źródło, uwagi (JSON w napisie, parsowany leniwie) |
| `src/data/przynaleznosc/index.ts` | WYGENEROWANE: `danePrzynaleznosci(woj)` (leniwie), `WOJ_PRZYNALEZNOSCI` |
| `scripts/przynaleznosc/` | pipeline danych (`zrzut.ts` → `geo.py` → `buduj.ts`) i `analiza.ts` |

## API (`src/engine/generatorPrzynaleznosci`)

```ts
przynaleznoscKlubu(k, ligaPodp?)  // { woj, zpn, jednostka, podokreg, okreg?, terc, gmina, powiat, liga?, zrodlo, uwagi? } | null
opisPrzynaleznosci(k)             // „MZPN / OZPN Kraków · PPN Wieliczka / pow. wielicki / gm. Niepołomice” (UI: profil klubu)
docelowaLiga(k, poziom)           // { poziom, nazwa, wGrze, jednostka, powod } — grupa klubu na szczeblu (1 = Ekstraklasa)
liniaKlubu(k)                     // DocelowaLiga[] od Ekstraklasy do najniższej klasy jego podokręgu
najnizszaLiga(k) / ligaPoWycofaniu(k) // najniższa klasa podokręgu — powrót po wycofaniu / upadku finansowym (XII/183 § 19)
trafiaDoLigi(k, nazwaLigi)        // true/false; null — liga spoza danych (losowy region) albo klub nieznany
zapewnijPrzynaleznosc(s)          // utrwala Klub.przynaleznosc (nowa gra, zapis, nowe kluby) — raz ustalona się nie zmienia
poziomLigi(nazwa), jednostkiLigi(nazwa), wojLigiDanych(nazwa), klubZDanych(nazwa), wszystkieKlubyDanych()
```

`k` to klub gry (`Klub`) albo klub z danych (`{ nazwa, miasto }`). `wGrze: false` — **grupa wirtualna**: podokręg ma tę
klasę w rzeczywistości, ale gra nie ma jej w danych — klub schodzi do niej poza symulacją. Od 12.2026 w 16 województwach
nie ma już żadnej (brakujące klasy A/B podokręgów MZPN dodał `scripts/przynaleznosc/mzpn_grupy.py`, niżej). Jednostka bez
niższej klasy w rzeczywistości (`najnizszaKlasa` w `podzial.ts`, np. PPN Gorlice — tylko klasa A) kończy linię bez grupy
wirtualnej.

### Dla `generatorAwansowSpadkow` i silnika sezonu

- spadek z ligi `s.ligi[i]`: `docelowaLiga(klub, i + 2)?.nazwa === s.ligi[i + 1].nazwa` → zostaje w grze, inaczej opuszcza
  piramidę (gra w swojej grupie poza symulacją) — to robi `regiony.trafiaDo` (deleguje tutaj),
- awans: linia w górę biegnie po realnych awansach z danych (np. klasa A Rzeszów III (Mielec) → okręgowa Stalowa Wola —
  uchwała Podokręgu Rzeszów 2026/27); 3. Liga — grupa województwa (VI/78),
- wycofanie: `ligaPoWycofaniu(klub)`; rezerwy: jak pierwszy zespół, chyba że źródło (grupa 2026/27) mówi inaczej.

Integracja: `regiony.ts` (`grupaSpadku`, `trafiaDo` → linia klubu; stare reguły tylko dla lig spoza danych), `sezon.ts`
(`zapewnijPrzynaleznosc` na początku i końcu `nowySezon`; rezerwy przesuwane za pierwszym zespołem — do grupy swojego
podokręgu), `ui/zapis.ts` (migracja „przynależność”), `ui/WidokKlubu.tsx` (wiersz „Przynależność”), `types.ts`
(`Klub.przynaleznosc`). Wszystkie wywołania `trafiaDo`/`grupaSpadku`/`podokregKlubu` (sezon, puchary, generatorEpoki,
NowaGra) korzystają z linii automatycznie.

## Zasady

1. **ZPN** = województwo rozgrywek, w których klub gra w 2026/27 (ligi centralne — siedziba klubu).
2. **Gmina/powiat** (TERYT TERC, PRG GUGiK) = położenie stadionu (OSM), a gdy stadion leży poza województwem rozgrywek —
   miejscowość klubu. Kluby z gmin sąsiedniego województwa grające w „obcym” ZPN zostają tam, gdzie grają (wyjątek,
   np. Victoria 1918 Jaworzno → MZPN/PPN Chrzanów, Piliczanka Pilica → PPN Olkusz, Korona Czernina → WZPN/Leszno).
3. **Podokręg** = jednostka wskazana nazwą grupy, w której klub gra (źródło); grupa bez jednostki w nazwie należy do
   jednostki swojej ligi nadrzędnej; dla lig wielu jednostek (IV/V liga, wspólne okręgówki) — jednostka gminy (większość
   klubów gminy w grupach podokręgów), terytorium deklarowane ZPN, powiat, sąsiedztwo. Ręczne poprawki: `RECZNE`,
   `RECZNE_JEDN` w `scripts/przynaleznosc/buduj.ts` (z uzasadnieniem).
4. **Wybór grupy** (deterministycznie, stale): powyżej ligi 2026/27 — przodkowie z danych; poniżej — grupy jego jednostki
   (najpierw wskazane nazwą, potem bez nazwy obejmujące jednostkę), wśród nich: gmina → powiat → jednostka → najbliższa;
   gdy liga nadrzędna nie ma grupy jego jednostki — grupa jego jednostki spod innej ligi nadrzędnej tego samego szczebla;
   gdy takiej nie ma w danych — grupa wirtualna.
5. Kluby spoza danych (nowe kluby, klub gracza, rezerwy): rezerwy — jak pierwszy zespół; reszta — kluby tej samej
   miejscowości / najbliższy klub województwa, z jednostką ligi, w której klub startuje.

## Pipeline danych i analiza

```bash
cd gra-menedzer
P=<katalog roboczy>
npx tsx scripts/przynaleznosc/zrzut.ts $P/zrzut.json            # kluby + ligi ze SCIEZKI
curl -o $P/gminy.json   https://raw.githubusercontent.com/jusuff/PolandGeoJson/master/data/poland.municipalities.json
curl -o $P/powiaty.json https://raw.githubusercontent.com/jusuff/PolandGeoJson/master/data/poland.counties.json
python3 -I scripts/przynaleznosc/geo.py $P/zrzut.json $P/gminy.json $P/powiaty.json $P/geo.json   # shapely
npx tsx scripts/przynaleznosc/buduj.ts $P/geo.json             # → src/data/przynaleznosc/*.ts + statystyki
npx tsx scripts/przynaleznosc/analiza.ts [--bez-symulacji] [--sezony 5] [--sciezek N] [--woj małopolskie] [--wyj kat]
```

`analiza.ts` sprawdza każdy klub (ZPN, podokręg, gmina, linia przez ligę 2026/27, ścieżki skrajne w dół i w górę: obce
województwo, obcy podokręg, obca grupa 3. Ligi, niejednoznaczność) i symuluje 5 sezonów silnikiem na ścieżkach 16 województw
(żaden klub nie zmienia województwa/podokręgu, każdy klub IV ligi i niżej gra w grupie ze swojej linii). Cel: 0 niezgodności.
Brakujące grupy podokręgów MZPN (klasy A i B PPN Kraków III, Wieliczka, Olkusz, Oświęcim, Wadowice I/II, Nowy Sącz,
Podhale, Brzesko, Tarnów IV/V; prawdziwe składy 2026/27 z regiowyniki.pl, herby regiowyniki → assets/herby, miejscowości
z Nominatim sprawdzone w powiatach PPN) generuje `python3 -I scripts/przynaleznosc/mzpn_grupy.py --cache <kat> --powiaty
$P/powiaty.json` → `src/data/malopolskaPpn.ts`; `src/data/malopolska.ts` buduje z nich ścieżki (okręgówka ścieżki-rodzica →
klasa A → klasa B). Potem stadiony: `python3 scripts/stadiony/buduj.py --kluby …` i pipeline przynależności od `zrzut.ts`.

Kontrola kompletności grup (czy w 2026/27 są grupy IV liga → klasa C, których gra nie ma): `python3 -I
scripts/przynaleznosc/przeglad_regiowyniki.py $P/zrzut.json <kat>` i `przeglad_90minut.py` (oba źródła: lista grup każdego
województwa, liczba drużyn, ile jest w grze). Stan 12.2026: 400 grup w obu źródłach, wszystkie w grze (Śląsk: klasa C
Racibórz „mistrzowska/dolna” to druga faza tych samych drużyn); dopisany jedyny brakujący klub — Zawisza Sulechów (klasa A
Kraków I).

Nowe województwo/ścieżka: wystarczy dopisać jednostki i reguły do `podzial.ts` i przebudować dane (`buduj.ts`).
