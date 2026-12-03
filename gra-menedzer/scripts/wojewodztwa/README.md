# Generator województw

Jeden program dla wszystkich 16 województw: zbiera **prawdziwe** dane rozgrywek sezonu 2026/27 (IV liga → V liga →
klasa okręgowa → A → B → C), klubów (nazwa, miejscowość, grupa, stadion, adres, pojemność, wymiary boiska, rok założenia,
barwy, stroje, przydomek, herb) i wpina województwo do gry w formacie identycznym jak ręcznie dodane województwa
(`src/data/opolskie.ts`, `slaskie.ts`).

## Jedna komenda

```bash
cd gra-menedzer
python3 scripts/wojewodztwa/generuj.py --woj swietokrzyskie --wszystkie # WSZYSTKO: dane → herby → stroje → stadiony → kibice → wpięcie → OSM 3D → mapa → raport
python3 scripts/wojewodztwa/generuj.py --woj swietokrzyskie            # etapy danych i wpięcia (bez OSM 3D i mapy), wznawialnie
python3 scripts/wojewodztwa/generuj.py --woj lodzkie --etap kluby      # jeden etap (można powtarzać --etap)
python3 scripts/wojewodztwa/generuj.py --woj lodzkie --od model        # od etapu do końca
python3 scripts/wojewodztwa/generuj.py --wpnij                          # tylko przebuduj pliki gry ze wszystkich gotowych województw
python3 scripts/wojewodztwa/generuj.py --woj lodzkie --etap stadiony3d # stadiony 3D z OSM (uruchamia scripts/stadiony/buduj.py --woj)
npx tsx scripts/wojewodztwa/test-wojewodztwa.ts [Prefiks] [sezony]     # test dymny: kariera na każdej ścieżce, sezon(y), kontrola regionów
npx tsx scripts/wojewodztwa/test-kariery.ts [Prefiks] [sezony]         # kariera w klubie z każdej klasy, kalendarz dzienny (dalejDzien) + nowy sezon
```

Wymagania: Python 3 z Pillow i numpy, Node (`npx tsx`), sieć. Bez kluczy API.

## Etapy (wyniki w `dane/<woj>/`, pamięć podręczna HTTP w `dane/<woj>/cache/` — przerwanie niczego nie psuje)

| etap | co robi | wynik |
|---|---|---|
| `struktura` | indeks rozgrywek województwa na regiowyniki.pl (kalendarz 2026/2027): wszystkie grupy IV/V liga, okręgówki, A, B, C i puchary ZPN/podokręgów; tabele (drużyny, liczba), terminarze, rundy pucharów | `struktura.json` |
| `kluby` | dla każdej drużyny ostatni mecz domowy → protokół meczu (stadion, miejscowość, ulica) → karta obiektu (pojemność, wymiary) | `kluby.json`, `stadiony.json` |
| `geo` | miejscowość klubu (z protokołu i z nazwy klubu) + współrzędne: jedno zapytanie Overpass o wszystkie miejscowości województwa (OSM, ODbL), rezerwowo Nominatim; powtarzające się nazwy wsi rozstrzyga środek grupy | `geo.json` |
| `wiki` | kategoria „Kluby piłkarskie w województwie …” (z podkategoriami) na pl.wikipedia → infoboks: rok założenia, barwy, przydomek, stadion i pojemność, komplety strojów | `wiki.json` |
| `futbolowo` | strony klubów na futbolowo.pl (adres odgadywany z nazwy klubu; tabele lig dają identyfikatory pozostałych klubów): data powstania (lata ≥ 2009 odrzucane — często data założenia strony), barwy (hex), herb do 500 px | `futbolowo.json`, `futbolowo_id.json` |
| `europlan` | europlan-online.de (źródło pojemności z poprzednich rund): wyszukiwarka po miejscowości klubu → karta obiektu: nazwa obiektu, adres, pojemność (wg związku), nawierzchnia, oświetlenie | `europlan.json` |
| `kibice` | relacje kibicowskie zapisane w grze u klubów innych województw (zgody/kosy) — dopisane symetrycznie po stronie nowego klubu; derby z sekcji „Derby…” pl.wikipedia; ręczne uzupełnienia ze źródłami (`kibiceRecznie`) | `kibice.json` |
| `herby` | herb ze strony klubu na futbolowo.pl (do 500 px), a gdy go brak — z tabeli regiowyniki.pl (`flags/<id>.jpg`) — **ten sam proces co wcześniej**: białe tło usuwane wypełnieniem od krawędzi (jak `scripts/dane/wytnij-herby.py`), ciasne kadrowanie, skalowanie z premultiplikacją alfy (256 px), PNG `assets/herby/<id>.png`; zaślepki odrzucane; istniejące pliki gry nie są nadpisywane | `herby.json` |
| `stroje` | barwy: infoboks Wikipedii (`barwa1/2` albo opis „biało-niebieskie” → odcienie przybliżone); komplety strojów z infoboksu; gdy brak — 2 dominujące kolory herbu (`BARWY_Z_HERBU`, gra składa z nich komplety) | `stroje.json` |
| `model` | nazwy lig w grze, nazwy klubów (kolizje z klubami innych województw → dopisek miejscowości), hierarchia grup (B → A → okręgowa → V → IV: konfiguracja > ta sama nazwa grupy > nazwa podokręgu > położenie klubów), ścieżki kariery | `model.json` |
| `ts` | generuje pliki gry i (jednorazowo) haki — patrz niżej | `src/data/…` |
| `walidacja` | liczba drużyn w każdej grupie = źródło (regiowyniki) i = oficjalne terminarze ZPN (`tabeleZpn` w konfiguracji), spójność terminarza, duplikaty, miejscowości, kompletność pól, ścieżki, braki regulaminów, **tabela porównawcza z istniejącymi województwami** | `raport.txt` |
| `stadiony3d` | `scripts/stadiony/buduj.py --woj <woj>` — prawdziwe otoczenie stadionów z OSM (po etapie `ts`) | `src/data/stadionyOsm.ts`, `otoczenieOsm.ts` |
| `mapa` | `scripts/mapa/pobierz.sh $MAPA_DANE` (domyślnie `dane/_mapa`) — mapa Polski i podokręgi ZPN z powiatów wg klubów | `src/ui/zasoby/mapaPolski.ts` … |

Etapy dodatkowe (osobne moduły, uruchamiane ręcznie — nie zmieniają rdzenia; kolejność jak niżej):

| moduł | kiedy | co robi |
|---|---|---|
| `kluby_uzupelnij.py --woj X` | po `kluby` | druga runda stadionów: mecze domowe dopasowane po **nazwie** (id w tabeli ≠ id w liście meczów), zapisuje `idMeczowe` (wielkopolskie: 328 → 463/463) |
| `herby_zpn.py --woj X` | po `herby` | oryginalne herby z oficjalnej bazy herbów związku (pole `bazaHerbow` w konfiguracji, np. wielkopolskizpn.pl/baza-herbow-wielkopolskiego-zpn); tylko jednoznaczne dopasowania, bez szkółek/UKS |
| `herby_wiki.py --woj X` | po `herby`, `herbyzpn`, `wiki` | herb z infoboksu artykułu pl.wikipedia (Special:FilePath, 512 px) + herb regiowyniki z `idMeczowe` |
| `herby_tlo.py --woj X` | po wszystkich etapach herbów | kontrola kanału alfa: herby-„kwadraty” z jednolitym kolorowym tłem → tło usunięte (ten sam proces wytnij/256 px); kwadratowe z natury wypisane do kontroli |
| `kibice_symetria.py --woj X` | po `kibice` (i `kibice_so.py --scal`), przed `ts` | listy zgód/kos: nazwa bez roku („KKS Kalisz”) → nazwa klubu w grze („KKS 1925 Kalisz”); relacja zwrotna dopisana u drugiego klubu z wpisem w `kibice.json` (wpisy ręczne `grupyKibicow.ts` bez zmian) |
| `wiki_dodatkowe.py --woj X` | po `wiki` | „wiki+”: artykuły pl.wikipedia dla klubów bez dopasowania — tytuły z kategorii (głęb. 2) i tytuły bezpośrednie (`?action=raw`: pełna nazwa, bez formy prawnej, „(piłka nożna)”); ścisłe dopasowanie słów + miejscowość w tytule/infoboksie; zapis do `wiki.json` (`"dopasowanie": "wiki+"`) |
| `kibice_so.py --woj X --scal` | po `kibice`, przed `model` | pola strukturalne kart ekip stadionowioprawcy.net (zgody/układy/kosy/grupy → flagi); tylko relacje z klubami w grze, odbicie symetryczne; kluby z wpisem ręcznym w `grupyKibicow.ts` pomijane (lista `pominiete`) |
| `minut90.py --woj X` / `--scal` | pobranie raz; `--scal` po KAŻDYM `model` | karty klubów 90minut.pl (http, ISO-8859-2): rok założenia, barwy, pojemność, wymiary boiska — tylko braki; dopasowanie grup i drużyn po słowach (bez form prawnych, rezerwy osobno, próg 0,55) |
| `abceo.py --woj X` / `--scal` / `--herby` / `--stadiony` | pobranie raz; `--scal` po `minut90.py --scal` | katalog futbolowe.abceo.pl (województwo → powiaty → gminy → karty klubów): rok założenia, barwy (opis), pojemność (tylko gdy adres obiektu = ulica z protokołu), herb (PNG z przezroczystością, klubom z zaślepką/bez herbu), położenie stadionu → najbliższe boisko OSM ≤ 250 m dla klubów bez lokalizacji w `scripts/stadiony/dane/obiekty.json` (potem `buduj.py --woj X --ponow`); tylko braki, pary jednoznaczne (nazwa poza miejscowością + miejscowość/gmina), rok w nazwie klubu („OKS 1926”) musi się zgadzać |
| `kontrola.py --woj X` | po `minut90.py --scal`, przed `ts` | herby-zaślepki (ten sam plik u ≥ 3 klubów, kryte rogi), barwy 90minut > futbolowo przy niezgodności, pojemność nierealna dla szczebla, ta sama drużyna w dwóch grupach |
| `uzupelnienia.py --woj X` / `--wikidata` | `--wikidata` pobranie raz; nakładanie AUTOMATYCZNIE na końcu etapu `model` | łączy po każdym przebudowaniu modelu: `minut90.py --scal` → `abceo.py --scal` → Wikidata (wszystkie kluby piłkarskie w Polsce z query.wikidata.org: P571 rok, P6364 barwy ≥ 2, P115 obiekt → P1083 pojemność; para tylko jednoznaczna: słowa nazwy bez form prawnych + miejscowość w nazwie elementu lub P131/P159) → kontrola (kroki bez herbów); tylko braki, źródło w polu `…Z` |

## Konfiguracja województwa (`konfig/<woj>.json`)

Pola podstawowe (wystarczą do etapów 1–7): `woj`, `regio` (katalog na regiowyniki.pl), `plik`, `stala`, `prefiks`
(początek nazw ścieżek, np. „Łódzkie”), `etykieta`, `przym` („łódzka” → „IV liga łódzka”, „Klasa A — łódzka (…)”),
`iiiLiga` (grupa III ligi: I/II/III/IV), `kod`/`region` (rejestr ZPN), `wikiKategorie`, `barwyWoj`, `najnizsza`.
`"wpiete": false` — województwo zbierane, ale jeszcze niewpinane do gry (zmień na `true` po sprawdzeniu raportu).

Regulaminy (wpisywać tylko ze źródeł; czego nie ma — opisać w `braki`, wtedy gra używa zasad domyślnych):
`zpn` (młodzieżowcy, limit spoza UE, zmiany, dogrywki; `zrodlo` z paragrafami), `reguly` (`"IV>OKR"`, `"OKR>A"`, … jak
`engine/regulyZpn.ts`: `awans`, `spadekMin`, `opis`, `baraz`, `podokregi`), `wymiana`, `pp` (regulamin pucharu w formacie
`engine/ppZpn.ts`), `zmianyTab`, `zmianyPuchar`, `nazwyOficjalne` (po szczeblu `IV/OKR/A/B` lub kluczu grupy
`Klasa_A/Kielce_I`, `{et}` = etykieta grupy), `media` (nazwy WYMYŚLONE — gazeta, telewizja, radio, portal; prawdziwe media zatrzymują etap `ts`, brak pola → nazwy z przymiotnika województwa), `branze`, `gwara`, `sasiad`.
Ręczne poprawki danych: `nazwyFutbolowo` (nazwa w tabeli → nazwa na futbolowo), `kibiceRecznie` (grupy/derby/afiliacje ze źródłami), `tabeleZpn` (klucz grupy → URL oficjalnego terminarza ZPN, bez rozszerzenia), `przypisanie` (`"Klasa_B/X": "Klasa_A/Y"` — przydział grupy wg regulaminu), `etykiety`,
`nazwy` (nazwa źródłowa → nazwa w grze), `miasta` (nazwa klubu → miejscowość), `pominGrupy`, `podokregi` (klucz grupy najniższej klasy → podokręg ZPN, gdy nazwy grup są tylko numerami — nazwa ścieżki „<Prefiks> — <podokręg> / klasa B gr. III” i podokręgi na mapie; źródło w `podokregiZrodlo`, np. Puchar Polski podokręgów z kart 90minut.pl/regiowyniki).

## Pliki gry tworzone przez etap `ts`

- `src/data/<plik>.ts` — kluby i ścieżki województwa (jak `opolskie.ts`), komentarze ze źródłami i przydziałem grup,
- `src/data/sciezkiGen.ts` — ścieżki wszystkich wygenerowanych województw,
- `src/data/wojewodztwaGen.ts` — rejestr (bez importów modułów gry): `WOJ_GEN`, `ZPN_GEN`, `KAL_GEN`, `REGULY_GEN`,
  `NAZWY_GEN`, `MEDIA_GEN`, `BRANZE_GEN`, `PP_GEN`, `ZMIANY_GEN`, `ZMIANY_PUCHAR_GEN`, `GWARA_GEN`,
- `src/data/wojewodztwaGenDane.ts` — barwy, stroje, barwy z herbu, rok założenia, pojemność, przydomek, herb, współrzędne,
- `src/data/herbyGen.ts` — `require()` nowych herbów.

Haki (dopisywane raz, idempotentnie; znacznik `wojewodztwaGen`): `data/sciezki.ts` (`...SCIEZKI_GEN`),
`engine/regiony.ts` (`PREFIKS_WOJ` → `wojSciezki`, mapa i spadki), `engine/zpn.ts` (typy `KodZpn`/`RegionZpn`, `ZPN`,
`KOLEJNOSC`), `engine/types.ts` (region sędziego), `engine/kalendarz.ts`, `engine/regulyZpn.ts`, `engine/region.ts`,
`engine/ppZpn.ts`, `engine/zmiany.ts`, `engine/realia.ts`, `data/nazwyLigOficjalne.ts`, `ui/NowaGra.tsx`,
`ui/PrzegladLig.tsx`, oraz uzupełnienie słowników (dane ręczne mają pierwszeństwo) w `data/barwy.ts`, `zalozenie.ts`,
`pojemnosci.ts`, `przydomki.ts`, `stroje.ts`, `herby.ts`, `herbyNazwy.ts`, `miastaWoj.ts`, `miasta.ts`, `grupyKibicow.ts`,
`relacjeKibicow.ts`, `derby.ts`; `nagrodyZpn.ts` — wpis województwa uzupełniany ręcznie ze źródłami (regulamin PP ZPN).
DNA, twarze, zawodnicy, trenerzy i sędziowie regionu generują się automatycznie. Stare zapisy działają bez migracji:
nowe województwo pojawia się w nowych karierach (zapisy trzymają własne ligi i kluby; nowe dane są tylko dodawane).

## Zasady źródeł

Tylko publiczne strony bez logowania: regiowyniki.pl (kalendarz, tabele, protokoły, karty obiektów), pl.wikipedia
(strony `/wiki/` i `?action=raw`; API bywa limitowane), OpenStreetMap (Overpass, Nominatim), strony i pliki PDF ZPN.
Uczciwy User-Agent generatora (bez podszywania się pod przeglądarkę), odstępy między zapytaniami (`wspolne.ODSTEP`),
pamięć podręczna. Bez obchodzenia captchy/Cloudflare/logowania, bez proxy i „readerów”, bez `curl -k`, bez Facebooka.
Źródło blokuje → notujemy w `braki` konfiguracji i w raporcie, używamy innego. Nic nie jest zmyślane: brak danych = brak
pola (gra generuje wtedy wartość jak dla innych klubów bez danych) i wpis w `raport.txt`.

Znane ograniczenia źródeł: karty drużyn regiowyniki przekierowują do innego serwisu (nieużywane — stadion z protokołu
meczu); herby regiowyniki mają 100 px (skalowane do 256 px); 90minut.pl niedostępny z sieci generatora; część stron ZPN
(np. szpnkielce.pl) stoi za wyzwaniem anty-botowym — wtedy tylko bezpośrednie pliki PDF.
