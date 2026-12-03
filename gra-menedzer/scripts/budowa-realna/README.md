# budowa-realna — prawdziwy wzrost i waga zawodników

Zbiera wzrost (cm) i wagę (kg) zawodników z kadr gry (`assets/rostery-pelne.json`) z publicznych źródeł i zapisuje
w formacie z `assets/budowa-realna/README.md` (`"Imię Nazwisko|DD.MM.RRRR": { w, k, zw, zk }`, gdzie `zw`/`zk` to
URL źródła danego pola). Gra czyta to w `src/data/budowaRealna.ts`; brak pola = gra generuje z DNA.

## Uruchomienie (z katalogu `gra-menedzer`)

```
python3 scripts/budowa-realna/ekstraklasa.py              # pełny przebieg (pobiera tylko to, czego nie ma w cache)
python3 scripts/budowa-realna/ekstraklasa.py --offline    # tylko z pamięci podręcznej (szybko, bez sieci)
python3 scripts/budowa-realna/ekstraklasa.py --bez-wiki   # bez Wikipedii
python3 scripts/budowa-realna/ekstraklasa.py --tylko-kluby # tylko oficjalne strony klubów
```

Wyjście: `assets/budowa-realna/ekstraklasa.json` + `scripts/budowa-realna/wyniki/ekstraklasa-raport.json`
(pokrycie per klub, lista braków, sprzeczności między źródłami z wybraną wartością, różnice względem wzrostu
w rosterze gry ≥ 2 cm, hosty, które zablokowały zapytania). Odświeżenie danych: usuń `cache/` (całe albo katalog hosta).

Kluby Ekstraklasy = poziom 1 w `src/data/kluby.ts` (`KLUBY_PRAWDZIWE[1]`), czytane automatycznie.

## Źródła i pierwszeństwo

1. **Oficjalne strony klubów** (najwyższe pierwszeństwo): legia.com (dane schema.org w profilu), gornikzabrze.pl,
   zaglebie.com, cracovia.pl, kswieczysta.com (tabela kadry).
2. **90minut.pl** — wyszukiwarka zawodników + karta „Wzrost / waga” (dopasowanie po dacie urodzenia).
3. **Wikipedia** pl → en (API, infoboks: `wzrost`/`waga`, `height`/`weight`; data urodzenia musi się zgadzać).

ekstraklasa.org nie podaje wzrostu ani wagi w profilach. Strony klubów bez tych danych w HTML (Lech, GKS, Wisła Płock)
lub ładujące kadrę skryptem (Jagiellonia, Piast, Wisła Kraków, Radomiak) są pominięte. Raków, Pogoń, Korona, Motor,
Widzew, Śląsk zwracają 403 dla uczciwego User-Agenta — **nie obchodzimy** blokad.

Sprzeczne źródła: wygrywa oficjalna strona klubu, potem 90minut, potem Wikipedia; każda sprzeczność jest zapisana
w raporcie (`sprzecznosci`: wybrana wartość + inne wartości z URL-ami).

## Zasady

- Uczciwy User-Agent (`DziewiatkaBudowaRealna/1.0 …`), bez udawania przeglądarki, bez proxy/readerów, bez
  wyłączania TLS, bez logowania, bez Facebooka.
- Odstęp ≥ 1,5 s między zapytaniami do jednego hosta (Wikipedia 3 s); 429/503 z krótkim `Retry-After` (≤ 120 s) =
  czekamy i ponawiamy (maks. 2 razy, potem odstęp ≥ 4 s); 403 albo dalszy limit = host pomijany do końca przebiegu
  (brakujące odpowiedzi nie trafiają do cache, więc kolejny przebieg dociągnie resztę).
- Pamięć podręczna (gzip) w `scripts/budowa-realna/cache/` — gitignorowana.
- Tylko dane pewne: wpis powstaje wyłącznie przy zgodnej dacie urodzenia i nazwisku; wartości spoza
  155–210 cm / 50–115 kg są odrzucane.

Pliki: `siec.py` (pobieranie + cache), `ekstraklasa.py` (źródła, dopasowanie, scalanie, raport).
Kolejne zakresy (I liga, II liga) można dodać, kopiując `ekstraklasa.py` i zmieniając poziom w `kluby_ekstraklasy()`.

## Trenerzy i sędziowie — `wzrost_trenerzy_sedziowie.py`

```
python3 scripts/budowa-realna/wzrost_trenerzy_sedziowie.py             # trenerzy + sędziowie
python3 scripts/budowa-realna/wzrost_trenerzy_sedziowie.py trenerzy    # tylko trenerzy
```

- Lista osób czytana z gry: trenerzy E–II liga z `src/data/trenerzy.ts` (sekcje Ekstraklasa / I liga / II liga /
  „uzupełnienia E–II”), sędziowie z `src/data/sedziowieKs.ts` (Ekstraklasa, I i II liga) i międzynarodowi z `src/data/sedziowie.ts`.
- Źródła: 90minut.pl (karta „Wzrost / waga” — profil przyjmowany tylko, gdy 90minut sam łączy go z pracą trenerską,
  tj. na stronie są przypisane newsy „<Imię Nazwisko> trenerem …”), Wikipedia pl/en/de (`action=raw`, infoboks),
  Wikidata SPARQL (P2048/P2067; tylko przy zgodnej dacie urodzenia z innego źródła).
- Sprzeczne wzrosty (różnica ≥ 2 cm): wygrywa wartość z wyraźną większością źródeł, inaczej pole jest pomijane.
- Wynik: `assets/budowa-realna/trenerzy.json` (klucz `Imię Nazwisko|DD.MM.RRRR`, bez daty `|klub:<klub>`),
  `assets/budowa-realna/sedziowie.json` (`Imię Nazwisko|sedzia`). Wpisy z polem `"r": true` (ręczne) nie są nadpisywane.
- Cache: `scripts/budowa-realna/.cache/trenerzy-sedziowie/` + dziennik decyzji `trenerzy.log.json`, `sedziowie.log.json`.
- transfermarkt.pl odpowiada 405 na zapytania skryptu, worldreferee.com i worldfootball.net — 403: pominięte (bez obchodzenia).

## I liga i II liga — `ligi-90minut.py` (+ `kluby_ligi.py`)

```
python3 scripts/budowa-realna/ligi-90minut.py                     # pełny przebieg (z pamięcią podręczną)
python3 scripts/budowa-realna/ligi-90minut.py --odswiez           # pobierz od nowa listy kadr 90minut (transfery)
python3 scripts/budowa-realna/ligi-90minut.py --klub="Odra Opole" # jeden klub (reszta pliku bez zmian)
python3 scripts/budowa-realna/ligi-90minut.py --bez-uzupelnien    # bez drugiej rundy (wyszukiwarka 90minut + Wikipedia)
python3 scripts/budowa-realna/ligi-90minut.py --bez-wiki          # druga runda bez Wikipedii
```

Kluby = poziomy 2 i 3 w `src/data/kluby.ts` (`KLUBY_PRAWDZIWE[2]`, `[3]`), kadry z `assets/rostery-pelne.json`.
Wyjście: `assets/budowa-realna/i-liga.json`, `assets/budowa-realna/ii-liga.json`; raport pokrycia (per klub, braki,
sprzeczne źródła, różnice ≥ 3 cm względem rosteru gry) w `scripts/budowa-realna/.cache/raport-ligi.txt`.

Źródła w kolejności pierwszeństwa (osobno dla wzrostu i wagi; pierwsze niepuste wygrywa, sprzeczności ≥ 3 cm w raporcie):
1. **Oficjalne strony klubów** z danymi w HTML (`kluby_ligi.py`): tspodbeskidzie.pl, stalrzeszow.pl, gornikleczna.pl,
   sokolkleczew.pl, sandecja.pl, arka.gdynia.pl (tam tylko wiek → dopasowanie imię+nazwisko+wiek ±1).
2. **90minut.pl** — kadra sezonu 2026/27 (`kadra.php`, runda jesienna i wiosenna) → karta zawodnika „Wzrost / waga”;
   dla zawodników spoza kadry — wyszukiwarka 90minut (funkcje z `ekstraklasa.py`).
3. **Wikipedia pl/en** — tylko artykuły o dokładnym tytule „Imię Nazwisko” / „… (piłkarz)” / „… (footballer)”, pobierane
   paczkami po 50 tytułów; data urodzenia w infoboksie musi się zgadzać.
4. **stalstalowawola.pl** (strona kibiców Stali Stalowa Wola, nieoficjalna) — tylko gdy nic wyżej nie dało wyniku.

Dopasowanie: ta sama data urodzenia + zbliżone imię/nazwisko (z uwzględnieniem transliteracji). Wartości spoza
150–215 cm / 50–120 kg są odrzucane. Pamięć podręczna: `.cache/90minut/` (karty i kadry 90minut) i `cache/` (`siec.py`).
Pominięte strony klubów (brak danych w HTML, 403, niedostępne) — lista w nagłówku `kluby_ligi.py`.
