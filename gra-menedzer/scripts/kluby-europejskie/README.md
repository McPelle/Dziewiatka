# Prawdziwe kluby europejskie (LM / LE / LK 2026/27)

Rywale w europejskich pucharach są tak samo realni jak polskie kluby: prawdziwe kadry (imię, nazwisko, data urodzenia,
narodowość, pozycja, numer, wzrost, waga), kariery zawodników (kluby, lata, mecze, gole), trenerzy, prezesi i sztaby,
stadiony (nazwa, pojemność, miasto, położenie, układ i otoczenie z OpenStreetMap), dane klubów (rok założenia, barwy,
przydomki, kraj, współczynnik UEFA, udział w pucharach 2026/27) i stroje 2026/27 (domowy, wyjazdowy, trzeci).

**Zakres:** wszyscy uczestnicy LM/LE/LK 2026/27 od I rundy eliminacji do fazy ligowej (232 kluby zagraniczne; polskie są
w świecie gry). **Zasada:** nic wymyślonego — brak danych w źródłach = pole puste. Herby: własne emblematy gry (HerbEuro,
z barw klubu). Stroje: bez logotypów producentów; sponsorzy — fikcyjne marki z generatora reklam gry, wg zasad UEFA.

## Źródła (publiczne, bez blokad, bez udawania przeglądarki)

| zbiór | źródło |
|---|---|
| lista uczestników, runda wejścia | en.wikipedia: „2026–27 UEFA Champions/Europa/Conference League” (+ „… league phase”) |
| zgłoszeni zawodnicy, daty ur., numery, pozycje, część wzrostu/wagi | comp.uefa.com/v2/players (publiczne API, z którego korzysta uefa.com) |
| współczynniki klubowe | comp.uefa.com/v2/coefficients |
| kadry pierwszych drużyn, trener, prezes, sztab, stadion, pojemność, przydomek, stroje (kolory + nakładki) | en.wikipedia — artykuł klubu (infoboks, „Current squad”, „Technical staff”) |
| data ur., wzrost, waga, obywatelstwo, kariera (P54 z P580/P582/P1350/P1351), stadion (P115, P1083, P625, P131), rok założenia (P571), barwy (P6364) | Wikidane — publiczny SPARQL query.wikidata.org |
| wzór, drugi kolor, kołnierz, kolory spodenek/getr bez parametru | grafiki infoboksu z Commons (upload.wikimedia.org, Kit_body/Kit_left_arm…) — tylko parametry, bez kopiowania grafiki |
| stroje 2026/27 z artykułów sezonowych (w tym bramkarskie) | en.wikipedia: „2026–27 <klub> season” ({{Football kit}}) |
| brakujące komplety (głównie trzeci), trener gdy brak w en | infoboksy klubów na es/it/fr/de/pt/uk/ru/tr/nl/pl i w języku kraju klubu — komplet tylko z kodem bieżącego sezonu |
| wzrost / waga, gdy brak w UEFA i Wikidanych; kariera (lata, kluby, mecze, gole), gdy pełniejsza niż P54 | infoboksy artykułów zawodników: en (height, years/clubs/caps/goals), it (Altezza, Peso), es (altura, peso), de (Größe) |
| stadion brakujący w en/Wikidanych | infoboks Wikipedii w języku kraju (np. sr: Železničar Pančevo) |
| mecze z polskimi klubami, sukcesy w Europie, legendy | pl.wikipedia (tabele „Europejskie puchary”, „… w europejskich pucharach”, szablon „Trofea międzynarodowe”), en.wikipedia („European record”, „Notable players”) |
| przydomek stadionu, rekord frekwencji, architekt | en.wikipedia — infoboks artykułu stadionu |
| układ obiektu i otoczenie | OpenStreetMap (API /map) — moduły `scripts/stadiony` (siec, analiza, koduj), © autorzy OSM, ODbL |

Transfermarkt (wg robots.txt sprawdzony 03.12.2026: strony kadr odpowiadają 405 uczciwemu klientowi) i worldfootball blokują
skrypty — nie obchodzimy blokad; dlatego **wartości rynkowe są puste** (inne publiczne źródła ich nie podają).
W grze NIE pokazujemy źródeł (zasada projektu) — URL-e są tylko w danych (`zrodla`, `smaczki.zrodla`) i w tym README.
Wikipedia bywa limitowana (HTTP 429) — skrypty czekają (Retry-After), pamięć podręczna w `.dane/cache`.

## Uruchomienie (od zera; kolejne przebiegi korzystają z pamięci podręcznej)

```bash
cd gra-menedzer/scripts/kluby-europejskie
python3 -I lista.py            # strony rozgrywek → lista.json (kluby + runda wejścia)
python3 -I pobierz_kluby.py    # artykuły klubów (wikitekst)
python3 -I uefa.py             # zgłoszenia UEFA + współczynniki
python3 -I dopasuj_uefa.py && python3 -I mapuj_baze.py   # klub ↔ id UEFA ↔ id bazy generatora pucharów
python3 -I parsuj.py           # infoboksy, kadry, sztaby, stroje
python3 -I wikidane.py         # SPARQL: osoby, kariery, kluby, stadiony
python3 -I sezony.py           # artykuły sezonowe 2026–27: komplety + bramkarze (dopisuje do kluby_wiki.json)
python3 -I kity_jezyki.py      # brakujące komplety i trenerzy z innych wersji językowych
python3 -I wzrost.py           # wzrost/waga (+ kariery z infoboksów en → kariera_wiki.json); --jezyki en,it zawęża języki
python3 -I wzrost.py --kariery-z-pamieci   # tylko kariery: ponowny parser infoboksów en z pamięci podręcznej (bez sieci)
python3 -I smaczki.py          # mecze z polskimi klubami, sukcesy, legendy, stadion
python3 -I kity.py && python3 -I kity_klas.py              # grafiki strojów → wzór/kolory/kołnierz
python3 -I buduj.py            # → src/data/kluby-europejskie/{uzupelnienia,kadry,historia,szczegoly,otoczenie}.ts (+ osm_wej.json)
python3 -I osm.py .dane/osm_wej.json 60 && python3 -I buduj.py   # otoczenie OSM stadionów, potem ponowne scalenie
npx tsx tester.ts [--klub "Real Madryt"] [--szczegoly]    # (z katalogu gra-menedzer: npx tsx scripts/kluby-europejskie/tester.ts)
```

Dane pośrednie: `.dane/` (poza repo). Zmienna `KE_DANE` zmienia katalog, `GRA` — katalog gry.

## Pliki gry (wszystkie ładowane leniwie — `node scripts/paczka/graf.mjs --sciezka …` potwierdza)

- `src/data/kluby-europejskie/uzupelnienia.ts` — rekordy `UzupelnienieKlubu` (format wspólny z generatorem pucharów, `typy.ts`):
  miasto, stadion, pojemność, rok założenia, barwy, przydomek, trener, prezes, stroje, źródła. Kluby spoza `baza.ts` mają
  dodatkowo nazwę i kraj (lista w raporcie testera / `poza_baza`).
- `kadry.ts` — zwięzłe wiersze kadr (`WierszKadryEuro`), `historia.ts` — kariery (`HistoriaZawodnikaEuro`),
  `szczegoly.ts` — udział w pucharach, współczynnik UEFA, lat/lon, sztab, uwagi (kapitan, wypożyczenia), parametry strojów,
  układ obiektu z OSM, `otoczenie.ts` — otoczenie OSM (format `otoczenieOsm.ts`), `typyRealne.ts` — typy.
- `src/engine/klubyEuropejskieRealne/index.ts` — API: `wczytajKlubEuro(nazwaLubId, dzis)` (pełny klub, każda osoba z trwałym
  id i DNA `dnaOsoby`), `kadraKlubuEuro(id)` (format `ZawodnikKlubuEuro` dla generatora pucharów), `historiaZawodnikaEuro`,
  `kompletyPola(stroje)` → komplety dla generatora strojów 3D, `otoczenieStadionuEuro(id)`, `idKlubuEuro(nazwa)`.
- `src/ui/PodgladKlubuEuro.tsx` — podgląd klubu (Skład z karierą po dotknięciu, Sztab, Stadion, Stroje 3D z numerem
  i nazwiskiem kapitana + bramkarze, Dane i źródła). Podpięty w `PucharEkran.tsx` (karta rywala → „skład ›”).

## Ograniczenia

- Stroje bramkarskie: realne tylko tam, gdzie artykuł sezonu 2026–27 je podaje; reszta → generator gry (`strojeDane.kity`).
- Komplety z innych wersji językowych przyjmujemy tylko z kodem bieżącego sezonu w nazwie nakładki (2627, a w ligach
  grających w roku kalendarzowym 26) albo bez nakładki, gdy domowy z tego samego infoboksu ma kod bieżącego sezonu.
- Mecze z polskimi klubami: tylko wiersze z pewną kolejnością kolumn (dom · wyjazd · dwumecz); wyniki z perspektywy
  klubu zagranicznego. Sukcesy wg stanu w źródle (szablon podaje datę „stan na”).
- Trzeci komplet tylko tam, gdzie infoboks go podaje; sezon kompletu z nazwy nakładki (np. `_realmadrid2627h` → 2026/27),
  kluby bez nakładek mają kolory z infoboksu bez oznaczenia sezonu.
- Kołnierz rozpoznawany z grafiki (V / okrągły); generator 3D bierze krój z koloru, dopóki `OpcjeStroju3D` nie przyjmie
  pola `kolnierz` (hak opisany w raporcie agenta).
- Kariery: tylko zawodnicy z wpisami P54 w Wikidanych (~45%); reszta — „brak opublikowanej historii”.

### Kariery z infoboksów en (wzrost.py → kariera_wiki.json → historia.ts)

- `pole()` czyta parametr infoboksu z zagnieżdżeniami (`{{ill|…}}`, `[[:de:X|Y]]`, `<ref>` nie ucinają wartości na „|”).
- `nazwa_klubu()`: `{{ill|Tytuł|kod|…}}` / `{{Interlanguage link|…}}` → tytuł artykułu (z `lt=`, gdy tytuł ma dopisek
  w nawiasie), `{{Abbr|skrót|pełna}}` → pełna nazwa, `[[:de:SV Kuchl|…]]` → „SV Kuchl”, „SG Taucha 99 ([[:de:…|de]])” → bez
  dopisku, `{{efn}}` → usunięte. „→ Klub (loan)” = **wypożyczenie**: 6. pole wpisu = 1 (`WpisKarieryEuro`), nazwa bez „(wyp.)”;
  w podglądzie klubu (`ui/PodgladKlubuEuro.tsx`) dopisek „(wyp.)” dokłada UI.
- Kontrola: w `historia.ts` 0 nazw z `{`/`}`, z dwukropkiem na początku, z „wyp.”, „loan”, `|`, `#`, `[[`.
