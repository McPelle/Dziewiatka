# Audyt strojów klubowych

Tester sprawdza komplety wszystkich klubów z 16 województw (wszystkie szczeble, łącznie z rezerwami), reprezentacji narodowych i klubów europejskich. Korzysta z tego samego kodu co gra (`src/ui/strojeDane.ts`: `kity`, `dobierzStroje`). Miary kolorów ma jednak własne, więc zmiana progów w grze nie „naprawia” wyniku audytu.

## Uruchomienie

```
npx tsx scripts/stroje-audyt/audyt.ts --etykieta po --mecze --porownaj przed
```

Opcje:

- `--etykieta <nazwa>` — zapisuje wynik do `wynik/<nazwa>.json`.
- `--mecze` — symuluje każdy mecz każdej ligi (gospodarz w domowym, gość dobiera komplet wg `dobierzStroje`), sprawdza kolizje pole/pole, bramkarz/pole, bramkarz/bramkarz i kolor sędziów.
- `--porownaj <etykieta>` — pokazuje tabelę różnic względem wcześniejszego wyniku.
- `--pokaz "Klub"` — wypisuje komplety jednego klubu (JSON).
- `--szczegoly N` — wypisuje N przykładów na każdy kod błędu.
- `--modul <plik.ts>` — sprawdza inny moduł strojów (np. kopię starej wersji), żeby policzyć stan „przed”.

## Kody

| Kod | Co sprawdza |
|---|---|
| E01 / E07 | 3 komplety z pola i 3 bramkarskie |
| E02 | role i podpisy dokładnie: Domowy, Wyjazdowy, Trzeci (bez dwóch „Domowy”) |
| E03 | w podpisie nie ma źródła, roku ani dopisków |
| E04 | domowy w barwach klubu; E04r (informacja): prawdziwy komplet z prezentacji sezonu, celowo bez zmian |
| E05 | wyjazdowy kontrastuje z domowym; E05r: oba prawdziwe (informacja); E05b: kontrast słaby |
| E06 / E09 | brak duplikatów kompletów |
| E07b | podpisy „Bramkarski 1–3” |
| E08 / E10 | bramkarz różni się od obu kompletów z pola i zostawia sędziom wolny kolor |
| E11 | prawdziwy komplet z danych nie został nadpisany |
| E12 | kapitan i żałoba na komplecie domowym |
| E13 | sponsorzy i producent nie przypominają prawdziwych marek |
| E14 | barwy zgadywane z nazwy klubu (brak danych, herbu i strojów) — informacja |

## Barwy z herbów

Klubom, które nie mają barw w danych, gra dawniej zgadywała barwy z nazwy. Barwy można teraz wziąć z oryginalnego herbu:

```
npx tsx scripts/stroje-audyt/eksport_herbow.ts > /tmp/h.json
python3 -I scripts/stroje-audyt/barwy_z_herbow.py /tmp/h.json
```

Skrypt tworzy plik `src/data/barwyZHerbowStrojow.ts` (wygenerowany, nie edytować ręcznie). Zawiera dwa dominujące kolory herbu oraz korekty: kolor kompletu domowego z prezentacji sezonu zostaje przyjęty tylko wtedy, gdy herb go potwierdza.

## Zrzuty ekranu

```
npx tsx scripts/stroje-audyt/zrzuty.ts --strona <katalog build strony> --wyjscie <katalog> [--kluby "A;B"] [--sponsor "Nazwa"]
```

Ustawienia: telefon 390×844, deviceScaleFactor 2, WebGL (SwiftShader). Skrypt tworzy karierę wybranym klubem i otwiera Więcej → Stroje.
