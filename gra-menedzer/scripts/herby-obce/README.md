# Oryginalne herby obcych klubów

Każdy obcy klub w grze (klub zawodnika reprezentacji zagranicznej — wszystkie kategorie wiekowe, kariery zawodników,
rejestr transferów, kluby europejskie i wypożyczenia, sparingi z rywalami zagranicznymi, historie trenerów) dostaje
**oryginalny herb** z artykułu klubu w Wikipedii, a nie emblemat gry. Gdy nie ma pewności, że to ten klub — zostaje
emblemat w barwach (lepszy emblemat niż zły herb).

## Jak to działa w grze

- `src/data/herbyObce.ts` (WYGENEROWANE): `HERBY_OBCE` (klucz `obcy-…` → `require` PNG z `assets/herby/obce/`) i
  `HERB_OBCE_NAZWY` (nazwa klubu z danych gry / jednoznaczna etykieta klubu → klucz).
- `src/ui/herbZNazwy.ts` (`herbDlaNazwy`, krok 3c): nazwa dokładna, bez znacznika rezerw (U23/B/II/Jong/Castilla →
  herb pierwszej drużyny) albo luźna (bez FC/FK, roku) — tylko klucz co najmniej dwuczłonowy i jednoznaczny. Wynik typu
  „plik” → `HerbKlubuNazwa` / `Herb`. Herb obcy ma pierwszeństwo przed emblematem w barwach (`herbyZagraniczne.ts`),
  ale nigdy przed klubem świata gry ani polskim herbem.
- `src/ui/HerbEuro.tsx`: rywal w pucharach europejskich — oryginalny herb, gdy jest; inaczej emblemat w barwach.
- `src/ui/SekcjeOkresu.tsx`: herb przy sparingach i propozycjach sparingów (kluby z gry, rezerwy, juniorzy, zagraniczni).
- Pliki PNG: 96 px (dłuższy bok), RGBA z paletą, ~5 KB; na webie bundler wydaje je jako osobne pliki, a `<Image>` pobiera
  je dopiero przy wyświetleniu (leniwie) — nie powiększają paczki JS.

## Uruchomienie (wznawialne; pamięć podręczna `.dane/` poza repo)

```bash
cd gra-menedzer
npx tsx scripts/herby-obce/zbierz.ts                         # nazwy obcych klubów z całej gry → .dane/nazwy.json
python3 -I scripts/herby-obce/uefa.py                        # katalog klubów pucharów uefa.com (logo 240 px z alfą) — pierwszeństwo
python3 -I scripts/herby-obce/pobierz.py --etap strony        # artykuły kandydatów (en.wikipedia, sekcja 0, przekierowania)
python3 -I scripts/herby-obce/pobierz.py --etap szukaj        # wyszukiwarka en/pl.wikipedii (hastemplate infoboksu klubu)
python3 -I scripts/herby-obce/pobierz.py --etap wikidane      # Wikidane (kraj P17, P31, logo P154, etykiety) + rozstrzygnięcie
python3 -I scripts/herby-obce/pobierz.py --etap logo          # plik herbu: infoboks en → P154 → wiki w języku kraju / pl
python3 -I scripts/herby-obce/pobierz.py --etap pliki         # licencje (imageinfo) i pobranie (thumb.wikimedia.org)
python3 -I scripts/herby-obce/wytnij.py                       # wycięcie tła → assets/herby/obce/*.png
python3 -I scripts/herby-obce/buduj.py                        # → src/data/herbyObce.ts, dane/zrodla.json, dane/niedopasowane.json
npx tsx scripts/herby-obce/tester.ts [--lista]                # pokrycie PRZED/PO (kadry, transfery, kariery, puchary, sparingi)
python3 -I scripts/herby-obce/arkusz.py --n 80 --ziarno 3     # próbka wizualna: siatka herbów na ciemnym tle UI
```

`--tylko kadry` (albo `euro`, `kariery`, `sparingi`, `transfery`…) ogranicza etap do nazw z danego źródła (kolejność prac:
najpierw reprezentacje, potem reszta). `--limit N` — pierwsze N nazw.

## Dopasowanie nazwy → klub (pobierz.py)

1. artykuł klubu wprost z danych: parametr `club = [[Artykuł|Nazwa]]` w kadrze reprezentacji (`reprezentacje-zagraniczne/.dane/parsed.json`)
   albo źródło klubu europejskiego (`SZCZEGOLY[id].zrodla.dane`),
2. artykuł z Wikidanych zebranych dla barw (`scripts/herby-transferow/dane/wikidane.json`), gdy kraj i nazwa się zgadzają,
3. tytuł = nazwa (przekierowania en.wikipedii), także bez dopisku rezerw (drużyny U23/B/II/Reserves → pierwsza drużyna),
4. wyszukiwarka en.wikipedii (`hastemplate:"Infobox football club"`), potem pl.wikipedii (`Klub piłkarski infobox`) — dla
   polskich egzonimów („Dynamo Kijów”, „Szachtar Donieck”).

Warunki: strona ma infoboks KLUBU PIŁKARSKIEGO (nie wielosekcyjnego — „AEK Athens” → przekierowanie do A.E.K. odpada,
właściwy jest „AEK Athens F.C.”); kraj klubu (Wikidane P17) zgodny z krajem z danych gry (kod FIFA/UEFA/ISO albo polska
nazwa kraju); wszystkie znaczące człony nazwy obecne w etykiecie/aliasie klubu; przy dwóch różnych pasujących klubach —
pierwszeństwo klubu piłkarskiego (P31) i pierwszej drużyny, a jeśli dalej niejednoznaczne — odrzucenie.

## Katalog uefa.com (uefa.py) — główne źródło dla klubów europejskich

Publiczne API uefa.com (`comp.uefa.com/v2/teams?competitionId=1|14|2019&seasonYear=2005…2027`, bez klucza i logowania)
daje kluby z oficjalnymi nazwami w kilku wariantach i kodem kraju, a logo `img.uefa.com/imgml/TP/teams/logos/240x240/{id}.png`
jest PNG z przezroczystością. Dopasowanie tylko pewne: dokładna/luźna nazwa w tym samym kraju, nazwa krótka (≥4 znaki)
w kraju, człony jednoznacznie w kraju, wiersz `baza.ts` (nazwa UEFA + kod kraju), albo Q klubu z Wikipedii → etykiety
Wikidanych ↔ nazwa UEFA w kraju klubu. Logo-zaślepki (ten sam plik u ≥3 klubów) odrzucone. Herb z uefa.com ma
pierwszeństwo w `buduj.py`; pozostałe kluby idą ścieżką Wikipedii. Wyniki: `.dane/uefa_rozw.json`, `uefa_wyciete.json`;
źródło zapisane w `dane/zrodla.json` (wiki = "uefa.com").

## Wycięcie tła (wytnij.py — narzędzia gry)

SVG: render po stronie Wikimedia (thumb.wikimedia.org, 500 px) albo cairosvg; obraz z przezroczystością zostaje; białe tło —
`scripts/oryginaly/wytnij_tlo.py: biel`; jednolite tło w kolorze narożników — `kolor`; zmniejszenie z premultiplikacją alfy
(`scripts/wojewodztwa/herby.py: _premul_resize`, ostre krawędzie bez ciemnej obwódki), paleta 256 kolorów (`herby.zapisz`).
Kontrola tym samym testem co strażnik `herb-tlo` (`scripts/herby-audyt-tla/audyt.py: ocena`): BRAK_ALFY / PROSTOKAT /
SZACHOWNICA = odrzucony (klub zostaje z emblematem). Odrzucone też obrazy prawie puste (sam napis).

## Źródła i licencje (nigdy w UI)

- Pliki: en.wikipedia (logotypy klubów jako non-free / fair use — znaki towarowe, używane jak dotychczasowe herby gry),
  Wikimedia Commons (PD-textlogo, CC), Wikipedie w języku kraju. Każdy plik: `dane/zrodla.json` — nazwa pliku, wiki, strona
  opisu, licencja (`LicenseShortName`), znacznik non-free, artykuł, Q Wikidanych, nazwy z gry.
- `dane/niedopasowane.json` — nazwy bez herbu z przyczyną (brak artykułu, niejednoznaczne, brak logo, plik odrzucony).

## Zasady pobierania

API MediaWiki/Wikidanych z uczciwym User-Agentem projektu (bez danych osobowych), odstęp ≥ 1,2 s (API) / 1,5 s (pliki),
pamięć podręczna `.dane/cache` (wznawianie po przerwaniu), przy 429/503 coraz dłuższe czekanie (Retry-After, min. 10, 20,
40… s), po serii odmów przerwanie. `upload.wikimedia.org` odmawia oryginałów spoza swojej pamięci (429) — pobieramy
miniatury z `thumb.wikimedia.org` (standardowe szerokości 120/250/330/500), oryginał tylko jako zapas. Bez udawania
przeglądarki, proxy, logowania, Google/Facebooka/Instagrama.

## Uzupełnianie braków kadr (paczka 1, 09.12): `braki.ts`, `reczne.py`, `sportsdb.py`

```bash
npx tsx scripts/herby-obce/braki.ts                          # kluby kadrowiczów bez oryginału → .dane/braki_kadry.json (~5 s)
python3 -I scripts/herby-obce/reczne.py [--sprawdz] [--lista] # ręcznie wskazane artykuły Wikipedii (dane/artykuly_reczne.json)
python3 -I scripts/herby-obce/sportsdb.py [--sucho] [--arkusz PLIK.png]   # zapas: TheSportsDB (publiczne API, robots.txt Allow)
python3 -I scripts/herby-obce/wytnij.py && python3 -I scripts/herby-obce/buduj.py && npx tsx scripts/herby-obce/tester.ts
```

- **`reczne.py`** — `dane/artykuly_reczne.json`: `{nazwa, kraj, art, wiki?, plik?, szukaj?, uwagi}` dla klubów, których automat nie
  dopasował (inna nazwa artykułu, nazwa krótka używana w wielu krajach, drużyny uczelniane USA z infoboksem „college athletics”).
  Wpis w `rozw.json` ma `zr: "reczne"` i `pobierz.py --etap rozstrzygnij` go nie nadpisuje. Pole `szukaj` — nazwa klubu dla
  `sportsdb.py`, gdy różni się od nazwy w grze.
- **`sportsdb.py`** — TheSportsDB `searchteams.php` (klucz testowy `123`): tylko `strSport = Soccer`, kraj klubu = kraj z kadry
  (kod → nazwa angielska), wszystkie znaczące człony nazwy, dokładnie jeden wynik; bez kraju — nazwa identyczna. Herb (`strBadge/small`,
  PNG z alfą) przez `wytnij.przetworz` (bez tła, 96 px, test strażnika) → `assets/herby/obce/sdb-<id>.png`; `buduj.py` wpina go tylko
  dla nazw bez herbu z uefa.com i Wikipedii (nazwa z kilku krajów → `HERB_OBCE_NAZWY_KRAJ`). Wynik i powody: `.dane/sdb_rozw.json`.
- **`HERBY_429=stop`** (domyślnie w `reczne.py` i `sportsdb.py`): pierwsza odpowiedź 429 przerywa przebieg — bez ponawiania i bez
  obchodzenia limitu; pamięć podręczna zostaje, wystarczy uruchomić ponownie później.
- `herbZNazwy.ts`: „Unknown”, „Free” (klub nieznany / wolny zawodnik) i „Youth academy” z kadr Wikipedii to brak klubu, a nie klub
  bez herbu (ikona „bez klubu” / „akademia”).

## Paczka P12 (17.12): dopisywanie bez przebudowy — `scripts/paczka-p12/`

Pamięć `.dane/` z P4 nie jest pełna (część rozstrzygnięć i wycięć z P4 nie przetrwała), więc **`buduj.py` uruchomiony teraz zgubiłby
herby**. Nowe herby dopisuje `scripts/paczka-p12/dopisz_herby_obce.py`: istniejące wpisy `herbyObce.ts` zostają bez zmian
(odczyt + zapis w tym samym formacie, sprawdzone: identyczny plik), nowe pliki `assets/herby/obce/p12-*.png` przez `wytnij.przetworz`
(bez tła, bez dziur, test strażnika), źródło w `dane/zrodla.json` (pole `zrodlo_p12`), nazwa znika z `niedopasowane.json`.

- **Tylko wolne licencje**: Commons (PD, PD-textlogo, CC), de.wikipedia „Logo” (brak progu twórczości). Pliki niewolne (fair use,
  „marque déposée”, „Conteúdo restrito”) — pomijane (lista w LUKI_P12).
- Kandydaci: (1) nazwy „plik odrzucony: nie pobrany” z wolnym plikiem w pamięci podręcznej; (2) **Wikidane** — jedno zapytanie
  SPARQL: kluby piłkarskie z logo (P154) / herbem (P94) bez daty końca, dopasowanie nazwy z gry do etykiety/aliasu (`luzny`), zgodny kraj,
  jednoznaczne, element nieużyty; odrzucone zdjęcia (stadiony, flagi, pasy barw) i błędne tożsamości po przeglądzie wzrokowym.
- `pobierz_kandydatow.py` — imageinfo Commons (50 tytułów/zapytanie) + miniatury, odstęp 2 s, `HERBY_429=stop`.
