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
python3 -I sezony_jezyki.py    # artykuły sezonowe 2026–27 w innych językach (it/fr/hu/nl/tr/ru/es…; przez Wikidane P5138): komplety + bramkarze
python3 -I sztab_jezyki.py     # sztab z artykułów klubu w innych językach (gdy en go nie ma) → sztab_jezyki.json
python3 -I dociagnij.py        # Wikidane: pozycje P413, nazwa oficjalna P1448, siedziba P159, adresy P6375/P281; wzrost/waga z ~30 wiki
python3 -I kity_jezyki.py      # brakujące komplety i trenerzy z innych wersji językowych
python3 -I wzrost.py           # wzrost/waga (+ kariery z infoboksów en → kariera_wiki.json); --jezyki en,it zawęża języki
python3 -I wzrost.py --kariery-z-pamieci   # tylko kariery: ponowny parser infoboksów en z pamięci podręcznej (bez sieci)
python3 -I smaczki.py          # mecze z polskimi klubami, sukcesy, legendy, stadion
python3 -I kity.py && python3 -I kity_klas.py              # grafiki strojów → wzór/kolory/kołnierz
python3 -I buduj.py            # → src/data/kluby-europejskie/{uzupelnienia,kadry,historia,szczegoly,otoczenie}.ts (+ osm_wej.json)
python3 -I osm.py .dane/osm_wej.json 60 && python3 -I buduj.py   # otoczenie OSM stadionów, potem ponowne scalenie
python3 -I osm_adresy.py && python3 -I buduj.py                  # adresy stadionów (OSM addr:*), położenie brakujących (Nominatim) → osm.py dla nowych
python3 -I osm.py <wejście [{id,lat,lon}] z dopelnienia.json> 20 && python3 -I dopelnij.py   # poprawki ręczne ze źródłem (dopelnienia.json): miasto klubu po polsku, stadion, współrzędne + układ i otoczenie OSM
python3 -I kadry_uefa.py [--puchar LM|LE|LK] [--data RRRR-MM-DD] && python3 -I dopelnij.py   # kadry vs aktualne zgłoszenia UEFA (comp.uefa.com) → dopelnienia_kadry.json (źródło + data na klub) → kadry.ts
npx tsx integracja.ts [--rywal "Real Madryt"] [--do 2026-09-30]  # kariera Lecha w LM: rywal w grze = prawdziwe dane (kadra, trener, stroje, herb, stadion)
npx tsx herby.ts                # oryginalne herby 232 klubów (data/herbyObce) przez drogę UI (herbZNazwy)
npx tsx przygotujZapis.ts --wyjscie zapis.json [--mecz N]       # zapis w dniu meczu pucharowego (zrzuty Playwright: zrzuty.mjs)
npx tsx tester.ts [--klub "Real Madryt"] [--szczegoly]    # (z katalogu gra-menedzer: npx tsx scripts/kluby-europejskie/tester.ts)
npx tsx tester.ts --herby [--herby-lista]   # tylko audyt herbów: prawdziwy vs generowany herb KAŻDEGO klubu obcego w grze (herbyGry.ts)
bash arkusz_herbow.sh [katalog]             # zrzut dowodowy (iPhone/Pixel, dpr 2): prawdziwe komponenty HerbKlubuNazwa/HerbEuro/Herb, „przed” i „teraz”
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

## Integracja z grą (mecze pucharowe kariery)

- `engine/generatorPucharowEuropejskich/gra.ts → klubGoscia` buduje rywala z prawdziwych danych (`engine/klubyEuropejskieRealne/gosc.ts`):
  zgłoszenie A (maks. 25, min. 3 BR / 7 OBR / 7 POM / 4 NAP) + B (U-21, maks. 5) z prawdziwej kadry; imię, nazwisko, data ur.,
  narodowość, pozycja i pozycja szczegółowa, numer (zachowany — `realny`), wzrost, waga, kariera (historia.ts; brak = tylko obecny
  klub bez statystyk), DNA = to samo co w podglądzie klubu; prawdziwy trener (`trenerReal`, licencja PRO), stadion i pojemność,
  oryginalny herb (`herb` = klucz z data/herbyObce.ts). Siła zawodników to MODEL (współczynnik UEFA + rola w zgłoszeniu) — źródła
  nie podają ocen. Prawdziwa kadra ładuje się w tle 10 dni przed meczem; gdy nie zdąży — wiersze kadr; skład zastępczy (pula imion)
  tylko dla klubów bez danych (kolejne sezony) i jest przebudowywany, gdy dane dotrą.
- Stroje: `zarejestrujStrojeEuro` wpisuje prawdziwe komplety (z pola + bramkarskie) do słownika strojów gry po nazwie klubu
  (`ui/strojeDane.kity` — mecz na żywo, Mecz3D, przedmeczówka, zdjęcia), także po wczytaniu zapisu (`most.ts → meczUefaDnia`).
  Wzory obręcze/szarfa/połówki/kratka przechodzą jako `wzorSvg`. Brakujące komplety bramkarskie dobiera generator gry.
- Herby: `src/data/kluby-europejskie/herby.ts` (nazwa w grze → klucz herbu, z buduj.py) czytany w `ui/herbZNazwy.ts`; `ui/Herb.tsx`
  zna klucze `obcy-*` klubów-gości. Tabele i pary w `ui/EuropejskiePuchary.tsx` pokazują herby (`ui/KlubEuroWiersz.tsx`), a dotknięcie
  klubu w fazie ligowej rozwija jego podgląd.
- Stadion w 3D: `ui/three/otoczenieZagraniczne.ts` (otoczenie.ts po nazwie klubu-gospodarza).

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

## Herby klubów obcych wszędzie (8.12)

- Droga herbu: `ui/herbZNazwy.ts → herbDlaNazwy(s, nazwa, brak, kraj)` (HerbKlubuNazwa, HerbEuro) oraz `ui/Herb.tsx → kluczHerbu` (klub w świecie gry,
  strój, portret 3D). Klub-gość pucharów (`uefaKlucz/krajUefa/goscUefa`) bez pola `herb` (stare zapisy, 201 klubów bez herbu w danych) →
  `kluczHerbuKlubuObcego()` — oryginał po nazwie i kraju; wcześniej rysował się emblemat.
- `ALIASY_OBCE` (w herbZNazwy.ts): skróty prasowe i inne zapisy TEGO SAMEGO klubu („RB Salzburg”, „FC Metz”, „Oxford United F.C.”);
  sprawdzane ręcznie, kluby-następcy i kluby o tej samej nazwie z innych krajów (Fortaleza, Guarani, Lierse 1906, RFC Liège) — NIE.
- `MIASTO_PL_KONIEC`: polska nazwa prasowa „klub + egzonim miasta” („Juventus Turyn”, „Lazio Rzym”) → sam klub, tylko dokładnie,
  bez członów ogólnych („Sparta”, „Rapid”, „Dinamo”…).
- Korekty błędnych dopasowań id UEFA: `KOREKTA_HERBU` w buduj.py (Inter = 50138, nie 50058 = AC Milan), korekty nazw w
  `scripts/herby-obce/buduj.py` (CSKA 1948 Sofia; Araz, Kesla/Şamaxı, Sfântul Gheorghe, Kalev — ten sam id UEFA).
- Tester (`herbyGry.ts`) zgłasza błąd, gdy ta sama nazwa prowadzi do różnych herbów w dwóch mapach albo dwa kluby pucharowe mają jeden herb.
