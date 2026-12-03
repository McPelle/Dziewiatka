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
- Odstęp ≥ 1,5 s między zapytaniami do jednego hosta; 403/429/503 = host pomijany do końca przebiegu.
- Pamięć podręczna (gzip) w `scripts/budowa-realna/cache/` — gitignorowana.
- Tylko dane pewne: wpis powstaje wyłącznie przy zgodnej dacie urodzenia i nazwisku; wartości spoza
  155–210 cm / 50–115 kg są odrzucane.

Pliki: `siec.py` (pobieranie + cache), `ekstraklasa.py` (źródła, dopasowanie, scalanie, raport).
Kolejne zakresy (I liga, II liga) można dodać, kopiując `ekstraklasa.py` i zmieniając poziom w `kluby_ekstraklasy()`.
