# Brakujące oryginalne herby

Lista klubów, dla których gra NIE ma oryginalnego herbu — `ui/Herb.tsx: kluczHerbu()` zwraca `undefined`
(→ `HerbGenerowany`) albo klucz wskazuje plik-zaślepkę (szara tarcza „?” z regiowyniki `flags/0.jpg`).

```bash
cd gra-menedzer
npx tsx scripts/herby-brakujace/lista.ts                    # wszystkie ścieżki (ok. 3–5 min)
npx tsx scripts/herby-brakujace/lista.ts --woj Opolskie     # tylko ścieżki z tym prefiksem / województwem
npx tsx scripts/herby-brakujace/lista.ts --json braki.json  # + wynik do pliku
```

Jak liczy: dla KAŻDEJ ścieżki z `data/sciezki.ts` tworzy nową grę (`nowaGra`) i sprawdza wszystkie kluby świata gry
(Ekstraklasa → najniższa klasa, z rezerwami — rezerwy dziedziczą herb 1. drużyny jak w grze). Klub liczony raz,
w najwyższej lidze, w której wystąpił. Kluby **wylosowane** (`swiat.ts: nazwaWylosowana` — fikcyjne nazwy dopełniające
ligę, gdy ścieżka ma za mało drużyn w danych, np. „Losowy region”) wypisywane osobno: nie mają i nie mogą mieć oryginału.
Zaślepka = znany odcisk MD5 albo ten sam plik pod ≥ 8 kluczami.

Wynik: podsumowanie per województwo i szczebel, potem lista `poziom | liga | województwo | miejscowość | klub`.

## Dopisywanie znalezionych herbów

- 10 województw z danych ręcznych i ligi centralne: plik `assets/herby/hb-<woj>-<slug>.png` wycięty tym samym procesem co
  gra (`scripts/wojewodztwa/herby.py: wytnij` + `zapisz` — białe tło od krawędzi, kadrowanie, premultiplikacja alfy,
  256 px, paleta), wpis `require()` w `src/data/herby.ts` i nazwa → klucz w `src/data/herbyNazwy.ts` ze źródłem w komentarzu.
  Klub, który oficjalnie używa herbu innego klubu (np. akademia), dostaje klucz tamtego herbu — ze źródłem.
- Województwa z generatora (`scripts/wojewodztwa`): tylko przez dane generatora (`dane/<woj>/herby.json`,
  `scripts/herby-logotypy/herby_reczne.json`), potem `generuj.py --woj <woj> --od model` — nigdy ręcznie w plikach WYGENEROWANE.

Źródła: tylko publiczne strony bez logowania (regiowyniki.pl, futbolowo.pl, 90minut.pl, futbolowe.abceo.pl,
bazaherbow.pl, pl.wikipedia/Commons, strony klubów i gmin, lokalne serwisy); bez Facebooka, bez obchodzenia blokad.
Nic nie jest dorysowywane ani zastępowane podobnym herbem — brak w źródłach = brak (HerbGen).

## Automat dopisywania: `dopisz.py` (04.12)

```bash
python3 scripts/herby-brakujace/dopisz.py --sucho --podglad /tmp/podglad   # tylko podgląd wycięć
python3 scripts/herby-brakujace/dopisz.py                                   # pliki + bloki w herby.ts / herbyNazwy.ts
python3 scripts/herby-brakujace/dopisz.py --tylko "Inter Gomulin"
```

Wejście: `dane/znalezione.json` — dla każdego klubu `nazwa`, `woj`, `url` (plik herbu), `strona` (kontekst), `weryfikacja`
(dlaczego to herb TEGO klubu — napis/miejscowość/strona), opcjonalnie `obrobka` (`biel` domyślnie, `kolor` + `kolor`/`tol`,
`nasycenie` + `smin`/`vmin`, `grabcut`, `gotowy`), `ramka` [x0,y0,x1,y1] (ułamki — wycięcie z plakatu/zrzutu), `dpi` (PDF),
`klucz`, `aliasy`. Pobranie: uczciwy UA, cache `dane/cache`, 1,5 s odstępu. SVG → inkscape, PDF → pdftoppm.
Wynik zawsze przez `wojewodztwa/herby.py: wytnij` (256 px, premultiplikacja, paleta) — błąd, gdy brak przezroczystości.
Bloki między znacznikami `herby-brakujace/dopisz.py — początek/koniec` w `src/data/herby.ts` i `src/data/herbyNazwy.ts`
są przebudowywane w całości; źródła tylko w komentarzach (nigdy w UI). Wpis w `herbyNazwy.ts` wygrywa z mapami
generatora (`HERB_NAZWY_GEN` tylko uzupełnia), więc działa też dla województw z generatora bez uruchamiania `generuj.py`.

## Zasada rezerw: `rezerwy.ts`

`npx tsx scripts/herby-brakujace/rezerwy.ts [--json plik]` — dla każdej ścieżki porównuje plik (MD5) herbu rezerw
z herbem pierwszej drużyny (logika `ui/Herb.tsx: kluczHerbu`). Rozbieżne nazwy 1. drużyny (np. „Termalica Bruk-Bet
Nieciecza” vs „Bruk-Bet Termalica Nieciecza”) naprawia alias w `herbyNazwy.ts` (blok „zasada rezerw”).

`--szybko` (09.12): bez `nowaGra` — kluby wprost z `data/sciezki.ts` (~20 s; ligi centralne pominięte). „Oba bez herbu” nie jest
naruszeniem (rezerwy i 1. drużyna mają ten sam emblemat generowany z nazwy 1. drużyny) — wypisywane osobno jako informacja.
Kod wyjścia 1 = naruszenie. 1. drużyna spoza świata gry: alias nazwy 1. drużyny → klucz herbu rezerw (ten sam znak klubu,
sprawdzony wzrokowo) w bloku „zasada rezerw” w `herbyNazwy.ts` (paczka 1: 9 aliasów, 10 → 0 naruszeń).
