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

`eksport_herbow.ts` bierze herb tak jak gra: najpierw `HERB_PO_NAZWIE`, potem pole `herb` klubu w danych ligi
(np. `malopolskaPpn.ts`). Herb jednobarwny (sam biały albo grafitowy znak) daje tę barwę i kontrastową biel lub czerń.
Kolejne uruchomienia dopisują nowe wpisy. Wpisy z poprzednich uruchomień zostają.

## Barwy ze źródeł (cykl) — przed barwami z herbu

```
python3 -I scripts/stroje-audyt/barwy_90minut.py        # karty „Skarb – O klubie” 90minut.pl, pole „Barwy:”
python3 -I scripts/stroje-audyt/barwy_zrodla.py         # pl.wikipedia, pole „barwy” infoboksu (tylko braki po 90minut)
npx tsx scripts/stroje-audyt/eksport_herbow.ts > /tmp/h.json
python3 -I scripts/stroje-audyt/barwy_scal.py /tmp/h.json   # → src/data/barwyZeZrodel.ts (WYGENEROWANY)
npx tsx scripts/stroje-audyt/audyt.ts --etykieta po2 --porownaj po   # E14/E04 przed → po
```

* Wejście: kluby z E14 (barwy zgadywane) i E04 (domowy poza barwami) z ostatniego `wynik/po.json`.
* `barwy_90minut.py` przegląda tabele 2026/27 wszystkich 16 województw (ligireg-1…16) i paruje nazwy (`wojewodztwa/minut90`).
  Pary sprawdzone ręcznie (inna nazwa w serwisie, adres z karty) są w `RECZNE`. Rezerwy bez barw na karcie biorą kartę
  pierwszego zespołu.
* `barwy_zrodla.py` (Wikipedia) ma odstęp 8 s. Przy 429 czeka według Retry-After, a gdy limit trwa, kończy (nie obchodzi blokady).
* `wynik/barwy_stadiony_m90.json` — te same karty 90minut zebrane przez agenta stadionów (pole `barwy`). Wchodzą do scalenia.
* `barwy_scal.py` sprawdza zgodność z oryginalnym herbem przez rodziny barw (czerwony, niebieski z granatem i błękitem,
  zielony, …). Co najmniej jedna barwna rodzina z opisu musi być w herbie. Herb bez barw (biało-czarny, szary) nie przeczy
  opisowi. Sprzeczne nie są wstawiane, zostają barwy z herbu; lista jest w `wynik/barwy_sprzeczne.txt`.
* `KOREKTY` (E04) w `barwy_scal.py` to lista ręczna z uzasadnieniem: źródło lub herb potwierdza kolor prawdziwego kompletu.
  `REZERWY` to rezerwy o innej nazwie niż „X II”.
* Pamięć podręczna: `cache/` (gitignorowana). Ponowne uruchomienie to kolejny cykl: dopytuje tylko o braki.
* Podgląd wzrokowy: `arkusz_eksport.ts --lista nazwy.txt` + `arkusz.py kluby.json arkusz.png "tytuł"`.
  Arkusz pokazuje herb, barwy, opis ze źródła, 3 komplety z pola i 3 bramkarskie.

## Herby polskich klubów — kontrola

```
npx tsx scripts/herby-brakujace/lista.ts --json braki.json    # kluby bez oryginalnego herbu (HerbGenerowany / zaślepka)
python3 scripts/herby-audyt-tla/audyt.py --sprawdz            # tło: kod 1, gdy BRAK_ALFY / PROSTOKAT / SZACHOWNICA
python3 scripts/herby-audyt-tla/audyt.py --wyjscie KATALOG    # raport + arkusze podejrzanych (OBWODKA/LINIA/KWADRAT do obejrzenia)
```

## Zrzuty ekranu

```
npx tsx scripts/stroje-audyt/zrzuty.ts --strona <katalog build strony> --wyjscie <katalog> [--kluby "A;B"] [--sponsor "Nazwa"]
```

Ustawienia: telefon 390×844, deviceScaleFactor 2, WebGL (SwiftShader). Skrypt tworzy karierę wybranym klubem i otwiera Więcej → Stroje.
