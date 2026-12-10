# Program nowego sezonu — `scripts/nowy-sezon`

Osobny program przejścia gry na **nowy sezon** — 2027/28 i każdy kolejny. Sezon jest zawsze parametrem
`--sezon RRRR/RR` (sezon, DO którego przechodzimy); nic nie jest wpisane na sztywno.

Obejmuje:
* **awanse, spadki i baraże wszystkich szczebli** — Ekstraklasa, I, II, III liga (grupy), IV liga, V liga / okręgówki,
  klasy A, B, C we wszystkich 16 województwach — według składów lig nowego sezonu publikowanych po rozstrzygnięciach
  regulaminów PZPN i ZPN (baraże z 90minut jako wyjaśnienie),
* **nowe i wycofane drużyny**, nowe grupy (III liga, ligi okręgowe), fuzje/przeniesienia do przeglądu,
* **nazwy lig ze sponsorem**, liczebność grup, przepisy sezonu (młodzieżowiec, limity kadr) — z konfiguracji sezonu,
* **pełne dane nowych klubów** jak w audycie 16 województw: herb (tylko pewny, bez tła), stroje 3+3, stadion z OSM,
  pojemność, adres, rok założenia, barwy, województwo/podokręg/ZPN, kadra, sztab, ekonomia, sponsorzy, kibice,
* polskie kluby w pucharach UEFA (do osobnego potoku `scripts/kluby-europejskie`).

Historia per sezon, dry-run domyślnie, `--zastosuj` z kopią zapasową, rollback per sezon.

Transfery i roszady w trakcie sezonu to **osobny program**: `scripts/transfery-roszady/`. Wspólna biblioteka:
`scripts/aktualizacja-swiata/`.

## Polecenia (z katalogu `gra-menedzer/`)

```bash
P="npx tsx scripts/nowy-sezon/index.ts"

$P konfig --sezon 2027/28                         # szablon z 2026/27 + lista do potwierdzenia
$P konfig --sezon 2027/28 --potwierdz okna,ligi.nazwy,ligi.liczebnosc,przepisy.mlodziezowiec,kalendarz
$P analiza --sezon 2027/28                        # wszystkie szczeble i województwa — NA SUCHO, raport + pakiety nowych klubów
$P analiza --sezon 2027/28 --woj opolskie,śląskie --szczeble IV,V,OKR,A,B,C
$P analiza --sezon 2027/28 --zastosuj             # kopia → zmiany potwierdzone → walidacja → testy
$P kompletnosc --sezon 2027/28 [--kluby "A,B"] [--zastosuj]   # pakiety danych nowych klubów (też dokończenie ponad --limit-pakietow)
$P historia --sezon 2027/28                       # raporty, kopie, zastosowania sezonu
$P kopie --sezon 2027/28 | cofnij --sezon 2027/28 [znacznik] | walidacja | zrodla --plik zrodla.md
```

Opcje `analiza`: `--bez-pakietow`, `--limit-pakietow 25`, `--regio-katalog <katalog>`, `--jedno-zrodlo`, `--pelne-testy`;
wspólne: `--gra <kopia danych gry>`, `--wyjscie <katalog>`, `--bez-sieci`, `DZ_KONFIG_SEZONOW=<katalog>`.

## Konfiguracja sezonu (`scripts/aktualizacja-swiata/konfig/sezony/RRRR-RR.json`)

Wspólna z programem transferów. Pola: `zrodla` (id sezonu 90minut, rok Transfermarktu, sezon regiowyniki, slug lig TM),
`okna` (PZPN: zawodowe i amatorskie), `ligi.nazwy` (sponsorzy), `ligi.liczebnosc` i `grupyIIIligi`, `przepisy`
(młodzieżowiec: rocznik i liczba wg szczebla; limity kadr, lista A/B), `kalendarz`, `status` (potwierdzone / do
potwierdzenia), `wykryte` (podpowiedzi ze źródeł). Brak pliku → **szablon z poprzedniego sezonu** (łańcuchowo:
2028/29 z 2027/28 z 2026/27; daty +1 rok, id źródeł +1, rocznik młodzieżowca +1), wszystkie pola „do potwierdzenia”.
Nazwy lig z szablonu nie trafiają do gry, dopóki `ligi.nazwy` nie zostanie potwierdzone.

## Jak liczone są zmiany

1. **Stan gry** — tekstowy indeks wszystkich lig w `src/data/*.ts` (329 grup, 16 województw; `rdzen/plikiLig.ts`).
2. **Źródła nowego sezonu** — ligi centralne i III liga: 90minut + Transfermarkt; IV liga → klasa C: regiowyniki
   (narzędzia audytu `zgodnosc_pobierz.py` + `zgodnosc.ts`) + 90minut (okręgi ZPN 1–16); wpisy gracza `sezon.csv`.
3. **Dopasowanie nazw** (warianty nazw, „(k. Miasta)”, sponsorzy w nazwie) — w obrębie ligi, zachłannie od najlepszego.
4. **Klasyfikacja**: awans / spadek / zmiana grupy / nowy klub / wycofany (brak w źródłach i w niższych grupach) —
   pewność: 2 niezależne źródła = potwierdzona, wpis gracza = potwierdzona, 1 źródło, sprzeczna.
5. **Zastosowanie** (tylko potwierdzone): ligi centralne w `kluby.ts` (+ kopie w `malopolska.ts`), grupy w plikach
   województw, nazwy w `nazwyLigOficjalne.ts`. Województwa z generatora (łódzkie, lubelskie, mazowieckie, podkarpackie,
   świętokrzyskie, wielkopolskie) — przez `scripts/wojewodztwa/generuj.py` (raport podaje polecenia).
6. **Walidacja i testy**: walidacja przed/po (tylko NOWE błędy), na głównym drzewie: test-wojewodztwa, stroje 3+3
   (`scripts/stroje-komplet/tester.ts`), tester herbów transferowych, osoby generowane, opcjonalnie testy-gry.

## Pakiet nowego klubu (`analiza` automatycznie, `kompletnosc` osobno)

| pole | skąd (istniejące narzędzia) |
|---|---|
| nazwa, skrót, poziom, grupa, województwo, podokręg, ZPN | źródła + indeks lig gry |
| adres, stadion | protokoły meczów regiowyniki (adres obiektu) |
| rok założenia, barwy | `audyt-wojewodztw/uzupelnij.py` (regiowyniki, futbolowo, Wikipedia bez 429), `minut90_audyt.py`, scalenie `scal.py` |
| herb | `aktualizacja-swiata/py/herby_nowych.py` (herb drużyny z regiowyniki → kontrola zaślepki → wycięcie → bez tła); **tylko pewny i bez tła, inaczej brak**; wpięcie `scripts/herby-brakujace/dopisz.py` |
| stroje 3+3 | generowane przez grę z barw klubu (3 z pola + 3 bramkarskie), kontrola `scripts/stroje-komplet/tester.ts` |
| stadion OSM, pojemność | `scripts/stadiony/buduj.py --kluby "…"` (po wpisaniu klubu do gry), pojemność z karty obiektu |
| kadra, sztab, ekonomia, sponsorzy, kibice | generatory gry (III liga i niżej); ligi centralne — prawdziwa kadra przez `transfery-roszady` |

Raport kompletności: 17 pól na klub, przy każdej luce powód; rezerwy dziedziczą herb, barwy, stroje i rok założenia
po pierwszej drużynie (jak w grze). Pliki: `dane/<RRRR-RR>/sezon/pakiety/{kompletnosc.json,propozycje.json,herby/}`.

## Nowe fikcyjne kluby z prawdziwych miejscowości (#1160) — `nowe-kluby`

Co sezon, bez końca, w najniższej klasie każdego z 16 województw zgłaszają się nowe drużyny — tak jak w rzeczywistości,
zawsze od najniższego szczebla (regulaminy ZPN). Silnik: `src/engine/generatorNowychKlubow/` (wołany z `sezon.ts`,
`zalozNowyKlub`), dane: `src/data/noweKluby.ts`.

**Co jest prawdziwe, a co wymyślone.** Prawdziwe: miejscowość (OSM `place=village|town`, nazwa urzędowa PRNG/TERYT,
`teryt:simc` gdy oznaczony), boisko (OSM `leisure=pitch`, położenie, nawierzchnia, układ i otoczenie 3D tym samym potokiem
co obiekty klubów z danych: `scripts/stadiony`), ulica, kod pocztowy, gmina, powiat, województwo. Wymyślone: wyłącznie
klub — człon nazwy, herb, stroje, ludzie, historia założenia.

**Styl nazw** — przełącznik `STYL_NAZW_NOWYCH` w `src/engine/generatorEpoki/nazwy.ts`: domyślnie `tylkoTradycyjne: true`
(LKS/LZS/GLKS/GKS/KS/MKS albo bez formy + przydomek Orzeł/Sokół/Iskra/rdzeń regionu + miejscowość; bez UKS, akademii, FC)
i `sponsorTytularny: false` (bez wymyślonych firm w nazwie fikcyjnego klubu, np. „KS Stanplast Przecza”).

**Nazwa** zawsze zawiera miejscowość w formie urzędowej (`LKS Orzeł Prężyna`); człon nie powtarza prawdziwego klubu tej
miejscowości (dane gry 16 województw + listy ZPN 2026/27 + kluby w zapisie). Do puli trafiają tylko miejscowości BEZ
klubu w grze.

**Adres** — dowolna prawdziwa ulica miejscowości (pula ulic: ulice z adresów `addr:city` = miejscowość, także czysto
mieszkalne; bez numeracji ulicznej — nazwane drogi w promieniu), domyślnie ulica boiska. Numer WYŁĄCZNIE z obiektu
niemieszkalnego na tej ulicy (boisko, szkoła, świetlica, remiza OSP, OSiR, sklep, kościół, urząd — nigdy dom jednorodzinny,
blok, gospodarstwo). Gdy takiego obiektu nie ma: `ul. X (boisko)` (ulica boiska) albo sama ulica bez numeru; wieś bez
nazw ulic: `Miejscowość NR` z obiektu (`addr:place`). Kod z obiektu albo z granicy kodu pocztowego / najczęstszy w
miejscowości; gmina i powiat z granic administracyjnych OSM (`boundary=administrative`, admin_level 7/6), TERC gminy
dopasowany w słowniku przynależności ZPN.

**Pakiet klubu** — istniejące generatory gry, bez uproszczonych odpowiedników: `wprowadzKlub` (stadion/obiekty,
trener z DNA i sylwetką, sztab, kadra, numery), `nadajTozsamosc` (barwy → stroje 3+3 z kołnierzami i naszywkami,
przydomek), herb SVG studia (`generatorNowychKlubow/herb.ts` → `klub.herbWlasny`: tarcze hiszpańska / zwieńczona /
ostrołukowa / owalna / odznaka, podział heraldyczny, godło dobrane do miejscowości i nazwy, wstęga z miejscowością, rok),
przynależność ZPN (jednostka, gmina TERC), historia założenia (`tozsamosc.historia`); resztę (zarząd i prezes, kibice,
sponsorzy, sklep, księga, rywale i derby z sąsiednich miejscowości, życie klubu, licencja) gra liczy leniwie z klubu
jak dla każdego innego. Herb własny jest też używany w meczu 3D (oprawy, telebim), szatni, konferencji, prezentacji.

**Częstość** — `nowe` i `wycofane` na grupę najniższej klasy na sezon, z porównania list ZPN sezon do sezonu (raporty
`analiza`). Do czasu pomiaru (łatka 1.4) wszystkie 16 województw ma szacunek modelu: 0,9 zgłoszenia i 0,6 wycofania na
grupę (pole `zrodlo` mówi „szacunek”) — `czestosc --zastosuj` nadpisze go pomiarem.
**Liczebność grup** (sezon.ts, blok „Nowo założone kluby”): najniższa klasa ŚCIEŻKI = najniższa klasa podokręgu (B/C, a gdzie
ZPN nie prowadzi klasy B — np. podlaskie, część zachodniopomorskiego, Gorlice — klasa A). Wolne miejsca po awansach i
wycofaniach wypełniają w pierwszej kolejności nowe zgłoszenia z puli (losowanie Poissona z częstości, najwyżej 3 na grupę
w sezonie), resztę luki — drużyny z okręgu (`uzupelnijLige`); grupa nie rośnie ponad regulaminową liczebność.
**Paczka gry** — `--zastosuj` zapisuje pulę odchudzoną (`odchudzWpis`: bez pustych pól i nazw obiektów, najwyżej 2 obiekty z
numerem na ulicę i 12 na miejscowość); `pula --bez-sieci` scala gotowe wyniki (pamięć OSM + `boiska_<woj>.json`) bez
pobierania. Pula okręgu wyczerpana → nikt się nie zgłasza
(geografii nie wymyślamy); pulę odświeża `nowe-kluby pula` w kolejnych sezonach.
**Okręg kandydata** (łatka 1.6) — miejscowość z puli trafia tylko do grupy SWOJEGO podokręgu: gmina (TERC z granic OSM) →
jednostka ZPN klubów z danych z tej gminy (gdy w gminie nie ma klubu — z powiatu) → linia klubu (`trafiaDoLigi`). Dawny dobór po
„najbliższej miejscowości z klubem” zostaje zapasem, gdy gminy nie da się dopasować (homonimy wciągały np. Gogołową z gm. Mszana
do klasy B Bytom). Wyczerpany okręg → dociąganie kandydatów z okolicy: `NOWE_KLUBY_OKOLICE="lat,lon,km[;…]"`
(+`NOWE_KLUBY_DOCIAG`, domyślnie 30) przy `nowe-kluby pula` — kandydaci z tych kół mają pierwszeństwo w zapytaniach adresowych.

```
npx tsx scripts/nowy-sezon/index.ts nowe-kluby pula --sezon 2027/28 --woj opolskie [--limit-boisk 40] [--zastosuj]
npx tsx scripts/nowy-sezon/index.ts nowe-kluby czestosc --sezon 2027/28 [--woj …] [--zastosuj]
npx tsx scripts/nowy-sezon/index.ts nowe-kluby podglad --sezon 2027/28 --woj opolskie --ile 3     # na sucho + herby SVG
npx tsx scripts/nowy-sezon/index.ts cofnij --sezon 2027/28                                       # rollback src/data/noweKluby.ts
npx tsx scripts/nowy-sezon/tester-sezony-nowe-kluby.ts [--woj opolskie,…] [--sezony 3] [--pule <katalog>] [--sciezka id,…]  # S1–S6
npx tsx scripts/nowy-sezon/tester-nowe-kluby.ts --pula dane/2027-28/nowe-kluby/pula_opolskie.json [--boiska …] [--zapis-ekranow z.json]
npx tsx scripts/testy-gry/uruchom.ts --tylko-przegladarka --z-3d --zapis z.json                  # ekrany z nowym klubem (przez flock)
```

Źródła puli: OpenStreetMap (ODbL) przez Overpass (uczciwy klient `scripts/stadiony/siec.py`, lustra, pauzy, pamięć
podręczna `dane/pamiec-osm/`; przy odmowie — wycofanie i ponowienie później), układ boisk także API OSM `/map`.
Na drzewie głównym pula jest pusta — zmiany w danych gry tylko przez `--zastosuj` (kopia zapasowa, `cofnij`).

## Historia per sezon

```
dane/<RRRR-RR>/raporty/sezon_<RRRR-RR>[_zastosowane].{md,json}
dane/<RRRR-RR>/sezon/{nowe_kluby.json, propozycje_stosowane.json, pakiety/}
dane/<RRRR-RR>/kopie/<znacznik>/ + manifest.json        → cofnij --sezon <RRRR/RR>
```

Przebieg zawężony (`--woj`, `--szczeble`) nadpisuje `nowe_kluby.json` sezonu — `kompletnosc` pracuje na ostatnim przebiegu.

## Cykl roczny

| kiedy | polecenie |
|---|---|
| maj–czerwiec | `konfig --sezon <nowy>` → uzupełnij plik (komunikaty PZPN: okna, uchwały: przepisy, sponsorzy) → `--potwierdz …` |
| po barażach (czerwiec–lipiec), gdy źródła opublikują składy | `analiza --sezon <nowy>` → przegląd raportu → `--zastosuj` |
| zaraz potem | `kompletnosc --sezon <nowy>` + polecenia z raportu (`dopisz.py`, `stadiony/buduj.py --kluby`, `generuj.py`) |
| kontrola | `historia`, `walidacja`, w razie potrzeby `cofnij --sezon <nowy>` |

Dopóki źródła nie opublikują sezonu, raport pokazuje „brak-danych / sezon jeszcze nieopublikowany” i nic nie proponuje.
Harmonogramu nie ma — program uruchamia się ręcznie raz w roku (ewentualny harmonogram dopiero po zgodzie gracza).

## Źródła

90minut.pl (ligi wszystkich szczebli, okręgi ZPN, baraże, nazwy lig), regiowyniki.pl (grupy IV liga → klasa C,
herby, adresy obiektów), Transfermarkt (składy E–II; WAF — wycofanie), en.wikipedia (puchary UEFA; bez 429),
futbolowo.pl i OSM przez istniejące skrypty, pliki gracza. Niedostępne legalnie: łączynaspiłkę i flashscore
(JavaScript), 1liga.org i sofascore (zapora), worldfootball (Cloudflare), Nominatim (robots.txt), Facebook/Instagram/
Google (zakaz). Obejście ręczne: `scripts/aktualizacja-swiata/reczne/<RRRR-RR>/sezon.csv`
(`zmiana;klub;z_ligi;do_ligi;miasto;wojewodztwo;uwagi`, zmiana: `awans|spadek|nowy|wycofany|grupa|nazwa-ligi`).

## Tester

```bash
npx tsx scripts/nowy-sezon/tester.ts [--zostaw]
```

Bez sieci, na kopii danych w katalogu tymczasowym, dwa kolejne sezony 2027/28 → 2028/29 (27 sprawdzeń): indeks lig
(329 grup, 16 województw, nikt w dwóch grupach), szablon konfiguracji, klasyfikacja nowy/awans/spadek/wycofany/nazwa
ligi, dry-run bez zmian w danych, pakiet nowego klubu (wszystkie pola z powodami), `--zastosuj` (grupy, nazwy,
walidacja), historia, rollback bit w bit, drugi sezon z osobną historią i rollbackiem.

## Dla koordynatora

* `src/engine/swiat.ts:680` — `nowaGra` startuje zawsze w sezonie 2026: rok startu powinien pochodzić z danych.
* Młodzieżowiec (`swiat.ts`, `przepisyPzpn/rejestr.ts`) — wartości 2026/27; przy nowej uchwale z konfiguracji sezonu.
* Istniejące kariery mają własny stan świata w zapisie — nowe dane wchodzą do nowych karier; migracja trwających
  karier = krok w `src/ui/zapis.ts` (lista zmian `stosowana` z raportu JSON; nowe kluby od następnego sezonu w grze).
