# Reprezentacje rywali Polski (dane prawdziwe)

Kadry U-15 … A rywali Polski w tej samej jakości co kadry PZPN. Obejmuje wszystkie 211 federacji członkowskich FIFA (UEFA 55, CAF 54, AFC 47, CONCACAF 35, OFC 11, CONMEBOL 10 — lista: `kraje_rz.py`), z Polską jako punktem odniesienia. Emblematy: opisane ręcznie po obejrzeniu oryginału (`emblematy.json`), dla pozostałych federacji — automatyczny, wyraźnie oznaczony emblemat uproszczony w barwach flagi ze skrótem federacji (`buduj.py: emblemat_auto`).

Dla każdego kraju zbieramy:

- federację: nazwę, skrót, rok założenia, siedzibę, prezesa i stronę WWW;
- ranking FIFA;
- bilans meczów z Polską i rekordzistów;
- turnieje (ME, MŚ, młodzieżowe);
- sztab: selekcjonera z asystentami;
- kadry, czyli zawodników: imię, nazwisko, datę urodzenia, klub, pozycję, wzrost i wagę (gdy są w źródle), mecze i gole;
- stadiony domowe: nazwę, miasto, pojemność, położenie i otoczenie OSM;
- stroje 2026: komplety z pola i 3 bramkarskie;
- flagę (SVG z Wikimedia Commons, symbol państwowy w domenie publicznej);
- emblemat federacji (własny rysunek według zasad herbów gry).

**Nic nie jest zgadywane: gdy źródło nie podaje danej, pole zostaje puste.**

## Pliki

| | |
|---|---|
| `src/data/reprezentacje-zagraniczne/typy.ts` | typy danych |
| `src/data/reprezentacje-zagraniczne/kraje.ts`, `kadry.ts`, `flagi.ts`, `otoczenie.ts` | dane, wygenerowane, ładowane **leniwie** (`import()`) |
| `src/data/reprezentacje-zagraniczne/stadiony.ts` | mały, synchroniczny spis stadionów domowych dla terminarza |
| `src/engine/reprezentacjeZagraniczne/index.ts` | API (patrz niżej) |
| `src/ui/reprezentacje/PodgladReprezentacji.tsx` | podgląd rywala: kadra, sztab, stadion, stroje 3D, historia, federacja, najbliższy mecz z Polską |
| `src/ui/reprezentacje/emblematSvg.ts`, `EmblematFederacji.tsx`, `FlagaKraju.tsx` | emblemat (SVG z opisu) i flaga |
| `src/ui/reprezentacje/strojeReprezentacji.ts` | 3 komplety bramkarskie oraz dobór kontrastujących strojów na mecz (`strojeMeczuZ`) |
| `scripts/reprezentacje-zagraniczne/emblematy.json` | opisy emblematów: kształt, barwy, motyw, napis, gwiazdy, opis oryginału |

## API (`src/engine/reprezentacjeZagraniczne`)

- `krajeZ()`, `reprezentacjaZ(kraj)`: dane kraju (async, leniwie). `reprezentacjaZTeraz(kraj)` działa po wcześniejszym wczytaniu.
- `wczytajReprezentacjeZ(kraj, dzis)`: pełne kadry. Zawodnicy i ludzie sztabu mają stałe id (`repz:kraj:kat:nazwisko:dataUr`) i DNA (`dnaOsoby`).
- `zawodnicyZ(kraj, kat, dzis)`, `kompletyZ(r, kat)`: komplety z pola w formacie generatora strojów 3D. Młodzieżówka bez własnych strojów dostaje stroje kadry A, z oznaczeniem.
- `stadionRywala(kraj, kat)` (synchronicznie): „Nazwa, Miasto” głównego stadionu domowego. Korzysta z niego generator reprezentacji (`etapy.ts` → `meczPL`) przy meczach domowych rywala.
- `flagaSvg(kraj)`, `otoczenieStadionuZ(id)`, `pokrycieZ()`.

Nazwy krajów są takie jak w `generatorReprezentacji/kraje.ts` (mianownik).

### Integracja z innymi generatorami

- Sędziowie meczów: `generatorSedziow` (`obsadaUefa`).
- Naszywki rozgrywek: `generatorNaszywek` (`naszywkaMeczu`) oraz `naszywkiObraz.naszywkiProjektu`.
- Stroje 3D: `StrojSvg` / `stroj3d`.
- Reklamy: brak, bo UEFA Equipment Regulations art. 26.02 zabrania reklam na strojach reprezentacji.
- Logo producentów: nie są rysowane.

## Źródła

Przy każdym zbiorze zapisany jest URL. Korzystamy tylko z publicznego dostępu: bez udawania przeglądarki, bez proxy i bez scrapowania wyszukiwarek.

- **en.wikipedia.org** (API, wikitekst):
  - infoboksy reprezentacji;
  - kadry (`nat fs g player`);
  - sztaby;
  - parametry strojów (`Football kit`);
  - turnieje i rekordziści;
  - tabela „head-to-head” w artykule *Poland national football team*;
  - ranking FIFA (`Module:SportsRankings/data/FIFA World Rankings`).
- **Wikidata** (SPARQL) dostarcza:
  - dane osób: data urodzenia P569, wzrost P2048, waga P2067;
  - federacje: założenie P571, siedziba P159, aktualny prezes P488 bez P582, WWW P856;
  - stadiony: P115, pojemność P1083, miasto P131, położenie P625.
- **uefa.com**, publiczne API:
  - `match.uefa.com/v5/matches`: stadiony rzeczywistych meczów domowych kadr A, U-21, U-19 i U-17 w sezonach 2026 i 2027 (kraj stadionu = kraj drużyny);
  - `comp.uefa.com/v2/players`: kadry zgłoszone do rozgrywek UEFA 2026/27, używane dla U-21, U-19 i U-17 oraz dla kadr A bez kadry w Wikipedii;
  - `comp.uefa.com/v2/teams`: kluby.
- **uefa.com — protokoły meczowe** (`match.uefa.com/v5/matches/{id}/lineups`): trenerzy kadr młodzieżowych i A (łatka 1.4).
- **fifa.com — publiczne API** (`api.fifa.com/api/v3`): kadry MŚ U-17 i U-20 z oficjelami (łatka 1.4).
- **Wikimedia Commons**: flagi SVG oraz parametry strojów (szablony kit).
- **OpenStreetMap** (Overpass, © autorzy OSM, ODbL): otoczenie stadionów. Używamy modułów `scripts/stadiony` bez ich modyfikacji.

## Emblematy

Logo federacji to znaki chronione, więc ich **nie kopiujemy**. `emblematy.json` zawiera ręczny opis każdego znaku po obejrzeniu oryginału: kształt tarczy, barwy, motyw (np. lew, kogut, orzeł, krzyż, tryzub), skrót federacji, gwiazdy za tytuły i rok założenia. Na tej podstawie `emblematSvg` rysuje emblemat z własnych kształtów gry.

## Stroje

- **Komplety z pola (2026)**: barwy, wzór, kołnierz i spodenki z parametrów `Football kit` w Wikipedii. Domowy, wyjazdowy i trzeci, jeśli występuje.
- **Komplety bramkarskie**: publicznego źródła brak, więc są **generowane**. Dostajemy 3 komplety kontrastujące z kompletami z pola, oznaczone `zrodlo: "generowany"`.
- **Mecz**: gospodarz gra w kompletcie domowym, gość w pierwszym kontrastującym, a bramkarze kontrastują z obiema drużynami (Przepisy gry, prawidło 4).

## Nazwy bez marek

Nazwy sponsorów stadionów są zastępowane przez „Stadion (Miasto)”. Lista marek znajduje się w `buduj.py` (`nazwa_stadionu`).

## Odświeżenie danych

Dane robocze trafiają do `.dane/` (gitignore).

```
cd scripts/reprezentacje-zagraniczne
python3 -I pobierz.py        # wikitekst artykułów (cache, limit zapytań)
python3 -I parsuj.py         # → .dane/parsed.json, kluby_wiki.json, ranking.json
python3 -I wikidane.py       # → .dane/wikidane.json
python3 -I flagi.py          # → .dane/flagi/*.svg (Commons; przy 429 Special:FilePath, zapas flagcdn.com)
python3 -I herby.py          # → assets/herby/reprezentacje/<KOD>.png (uefa.com, infoboks, Wikidata P154, inne wersje językowe; bez flag)
python3 -I trzeci_stroj.py   # trzeci komplet z pola z fr/it/es/pt/de/nl/ca.wikipedii → .dane/trzeci.json (przy 429 — koniec)
python3 -I inne_wiki.py      # luki kadry A (stroje, stadion, selekcjoner) z fr/it/es/pt/de/ar/ru.wikipedii → .dane/inne_wiki.json
                             #   wejście: .dane/braki_a.json (lista luk po poprzednim buduj.py)
python3 -I uefa.py           # → .dane/uefa_*.json
KE_DANE=$PWD/.dane python3 -I ../kluby-europejskie/kity.py && KE_DANE=$PWD/.dane python3 -I ../kluby-europejskie/kity_klas.py   # grafiki strojów (Commons) → kity_klas.json
python3 -I mlodziez_wd.py    # kadry młodzieżowe z Wikidanych (P54, data ur., pozycja, klub) → .dane/mlodziez_wd.json
python3 -I mlodziez_iw.py    # kadry młodzieżowe z innych Wikipedii (de, es, fr, it, nl, pl, hr…; tylko właściwy rocznik) → .dane/mlodziez_iw.json
python3 -I mlodziez_sztaby.py  # trenerzy, asystenci i zawodnicy młodzieżówek (UEFA, FIFA, Wikidane, inne Wikipedie) → .dane/mlodziez_sztaby.json
python3 -I buduj.py          # → src/data/reprezentacje-zagraniczne/*.ts + .dane/osm_wej.json (wiek kadr: mlodziez.py; młodzieżówki: mlodziez_nakladka.py)
KE_DANE=$PWD/.dane python3 -I ../kluby-europejskie/osm.py .dane/osm_wej.json 50   # otoczenie OSM (limit minut)
python3 -I buduj.py          # ponownie, z otoczeniem
```

## Trenerzy, sztaby i kadry młodzieżówek (łatka 1.4)

`mlodziez_sztaby.py` (pobieranie, pamięć podręczna w `.dane/cache` albo w katalogu z `RZ_DANE`) + `mlodziez_nakladka.py` (scalanie;
wołane z `buduj.py` tuż przed zapisem). Bez pełnego `.dane/` z Wikipedii nakładkę można nałożyć na już wygenerowane pliki gry:
`RZ_DANE=<katalog> python3 -I mlodziez_nakladka.py --na-danych` (najlepiej na wersji z gita — nakładka jest idempotentna).

| część | źródło | co daje |
|---|---|---|
| `uefa` | `match.uefa.com/v5/matches/{id}/lineups` — protokoły meczów el. ME U-21 2027, el. ME U-19/U-17 2027, ME U-19/U-17 2026, Liga Narodów 2026/27 | trener prowadzący kadrę w NAJNOWSZYM meczu (asystent, gdy podany), zawodnicy z datą ur.; kadra A — tylko gdy infoboks nie ma selekcjonera |
| `zgloszenia` | `comp.uefa.com/v2/players` (odświeżone) | zawodnicy zgłoszeni do rozgrywek (data ur., pozycja, numer, klub, wzrost/waga) |
| `fifa` | `api.fifa.com/api/v3/teams/{id}/squad` — MŚ U-17 Katar 2026 i 2025, MŚ U-20 Chile 2025 (MŚ U-20 2027, gdy kadry zgłoszone) | trener główny (Role 0), asystenci (Role 1) z datą ur. i krajem; zawodnicy (data ur., pozycja, wzrost) |
| `wikidane` | SPARQL: drużyny młodzieżowe (artykuł en.wikipedii „… national under-NN … team”), P286 bez P582 | trener (od 2022 r.), imię/nazwisko P735/P734, data ur. P569, obywatelstwo P27 |
| `inne_wiki` | infoboksy de/es/fr/it/pt/nl/pl/… Wikipedii (API, partie po 40) — tylko kategorie nadal bez trenera | trener z artykułu edytowanego od 2025 r.; sprzeczność z nowszą edycją innej wersji → pomijamy |

Kolejność pewności trenera: protokół UEFA (sezon 2026/27) → kadra MŚ U-17 2026 → dotychczasowy infoboks en.wikipedii → Wikidane →
kadra MŚ U-20 2025 → inne Wikipedie. W Europie MŚ U-17 2026 (XI 2026) gra rocznik 2009, czyli w sezonie 2026/27 kadra **U-18**
(U-17 UEFA = rocznik 2010) — dlatego trener z kadry FIFA trafia tam do U-18. Nowa kategoria powstaje tylko, gdy źródło potwierdza
drużynę. Zawodnicy trafiają do kategorii wg rocznika (`mlodziez.oczysc`), bez dubli (ta sama osoba z inną datą — data z kadry
oficjalnej). Nakładka usuwa też zaślepki z infoboksów („Vacant”, „TBD”, „unknown”) i dopiski typu „U19/U20:”.
Czego brak w źródłach (trenerzy U-16/U-15 większości federacji, pełne sztaby młodzieżówek), uzupełnia generator gry.

## Wiek kadr młodzieżowych (roczniki)

Nikt nie może być za stary na swoją kategorię — w żadnej reprezentacji i w żadnym sezonie.

- **Granice** (regulaminy UEFA/FIFA, ta sama reguła co kadry PZPN w `generatorReprezentacji/dane.ts`): U-X w sezonie Y/Y+1 — urodzeni
  od 1.01.(Y+1−X); U-21 — cykl dwuletni ME (eliminacje od roku C nieparzystego → od 1.01.(C−21)). Sezon 2026/27: U-21 2004, U-20 2007,
  U-19 2008, U-18 2009, U-17 2010, U-16 2011, U-15 2012. Gra w starszej kategorii jest dozwolona.
- **Dane** (`mlodziez.py`, wołane z `buduj.py`, sezon 2026/27): za stary z datą → najbliższa starsza kategoria kraju z miejscem
  (do kadry A tylko świeżo po U-21), inaczej wypada; bez daty → rocznik z opisu powołania (rok i kategoria rozgrywek albo data);
  pasuje → w polu daty sam rok „RRRR” („rocznik zgodny z kategorią, data nieznana”), nie pasuje albo kadra przestarzała → wypada;
  uzupełnienia prawdziwymi zawodnikami właściwego rocznika: zgłoszenia UEFA 2026/2027 (po roczniku), inne Wikipedie, Wikidane.
- **Silnik** (`src/engine/reprezentacjeZagraniczne/roczniki.ts`, dynamicznie od daty gry): przy każdym sezonie przerośnięci awansują
  (U-15 → … → U-21 → A) albo wypadają; kadra < 20 → uzupełnienie GENEROWANYMI zawodnikami właściwego rocznika (imię i nazwisko
  z puli zawodników federacji, nigdy pełne dane prawdziwej osoby; trwałe id `repz-gen:kraj:rocznik:n` → ten sam chłopak rok później
  w starszej kategorii; DNA z id). Podgląd pokazuje „rocznik RRRR” przy zawodnikach bez daty.
- **Powołania**: PZPN (`generatorReprezentacji/powolania.ts`) — straż rocznika; federacje świata (`generatorSwiataReprezentacji/powolania.ts`,
  `katMlodziezowa`) — kategoria wg rocznika, nie wieku, i wg konfederacji: UEFA U-17/U-19/U-21, pozostałe U-17/U-20/U-23
  (turniej olimpijski: urodzeni od 1.01. roku igrzysk − 23, `rocznikU23`). Tester: `scripts/reprezentacje-paczka3/tester.ts`.
- **Tester**: `npx tsx scripts/reprezentacje-zagraniczne/tester_wieku.ts [--kraj X] [--bez-pzpn]` — 0 za starych w danych i w sezonach
  2026/27–2028/29, kadry ≥ 18, generowani ≠ prawdziwi, determinizm, powołania PZPN przez 3 sezony.

## Teksty po polsku

`powolania.py` tłumaczy zdania o ostatnim powołaniu („The following players were called up for…”) szablonami:
rodzaj (mecze towarzyskie, rozgrywki, turniej, zgrupowanie, szeroka kadra), nazwa rozgrywek ze słownika,
rywale po polsku, daty z polskimi miesiącami. Elementu, którego nie da się przetłumaczyć, nie pokazujemy.
`python3 -I powolania.py` sprawdza wszystkie opisy (0 angielskich słów). Stan kadry: `stan_pl` w `buduj.py`.

## Stroje — zasady

Komplet domowy i wyjazdowy z infoboksu en.wikipedii, a przy braku z innych wersji językowych (te same pola szablonu
Football kit; es: `color_cuerpo…`, pt: `corpo…`). Trzeci tylko, gdy istnieje w źródle — inaczej mecz wybiera
komplet z reguły kontrastu. Kraj bez żadnego stroju w źródłach dostałby komplet domowy w barwach flagi
(`zBarwNarodowych`, oznaczony w nazwie) — obecnie nie dotyczy żadnego kraju. Kolor rękawów → `rekawy` (wygląd 3D).

## Tester

```
npx tsx scripts/reprezentacje-zagraniczne/tester.ts [--pelny]
```

Sprawdza:

- pokrycie: kraje, kategorie i wszystkich rywali z generatora reprezentacji;
- URL-e źródeł;
- komplety z pola i 3 bramkarskie;
- flagi, emblematy (poprawny SVG) i selekcjonerów;
- nazwy stadionów bez marek;
- DNA osób i determinizm (id i DNA takie same przy dwóch wczytaniach).
