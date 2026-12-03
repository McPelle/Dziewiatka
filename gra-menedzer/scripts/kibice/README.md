# Generator kibiców i opraw — tester

Moduł: `src/engine/generatorKibicow/` (API w `index.ts`). Rysowanie opraw w 3D: `src/ui/three/zasoby/oprawaRender.ts`.

| Plik | Co robi |
|---|---|
| `tozsamosc.ts` | tożsamość klubu na trybunach: krótka nazwa, rodzaj gramatyczny, przydomek, miasto (dopełniacz), rok założenia, barwy, motywy (herb, rok, przydomek, panorama miasta, motyw z nazwy klubu, motywy regionu dla wszystkich 16 województw), siła sceny |
| `okazje.ts` | okazje z żywego stanu gry: derby/kosa, zgoda, jubileusz (okrągłe rocznice), awans i mistrzostwo (historia), pożegnanie legendy (weteran 34+ z dorobkiem w klubie, ostatni mecz u siebie), start/koniec sezonu, wielki mecz, puchar, pamięć |
| `hasla.ts` | hasła wymyślone i kompozycyjne (szablon × sloty × pas dolny), bez wulgaryzmów i polityki; szablon z niepewną odmianą jest pomijany |
| `oprawa.ts` | oprawa: rodzaj (wg sceny, liczby kibiców, pogody), motyw, układ barw, pirotechnika, opis do relacji i `render` (warstwy dla 3D); każda oprawa klubu inna (podpis w `s.oprawyUzyte`) |
| `plan.ts` | plan opraw meczu (gospodarze i goście, minuty) |
| `wyjazd.ts` | wyjazdy: liczba (szczebel, renoma, odległość drogowa, derby/kosa, zgoda, pogoda, sektor), transport, eskorta, zakaz wyjazdowy, zgody na miejscu |
| `relacje.ts` | zgoda / układ / kosa / derby na meczu (dane + relacje zmienione w grze) |
| `atmosfera.ts` | głośność i nastrój trybun wg wyniku, minuty, relacji, frekwencji, pogody |
| `doping.ts` | prawdziwe przyśpiewki (tylko z `data/przyspiewki.ts`, filtr treści, maskowanie k***a) i generowane szablony dopingu |
| `relacja.ts` | wpisy do relacji: przed meczem, co minutę (gole, przerwa, końcówka, protest, doping), po meczu; zdanie dla komentatora |

Realne nazwy grup kibicowskich pojawiają się tylko na flagach (`flagi.ts`); generator mówi zawsze o „kibicach klubu”.

## Uruchomienie

```
npx tsx scripts/kibice/test.ts [wszystkie|małopolskie,pomorskie,...] [--krotko] [--mecz]
npx tsx scripts/kibice/test.ts --filtr      # które przyśpiewki z danych odrzuca filtr treści
```

Na końcu raport kontroli: słowa zakazane, niezamaskowane wulgaryzmy, puste sloty, powtórzone oprawy, determinizm.

## Relacje kibicowskie w całym kraju (zgody, układy, kosy, derby — stan 2026)

Właściciel danych relacji w grze: ten katalog. Gra czyta je przez `src/data/kibiceSiec.ts` (zastosowanie) i
`src/data/relacjeKibicowSiec.ts` (plik generowany — tylko dane). Źródła każdego wpisu (URL + data odczytu):
`scripts/kibice/zrodla.json`.

```
npx tsx scripts/kibice/lista.ts                 # 1. kluby gry + stan relacji (% klubów z relacjami per województwo/szczebel)
python3 -I scripts/kibice/zbierz_so.py          # 2a. wszystkie karty ekip stadionowioprawcy.net (zgody/układy/kosy/byłe, daty „od”/„koniec”)
python3 -I scripts/kibice/zbierz_wiki.py        # 2b. sekcje „Kibice” artykułów pl.wikipedia o klubach gry (kategorie 16 województw)
python3 -I scripts/kibice/scal.py [--sucho]     # 3–5. dopasowanie nazw, aktualność, symetria, zapis do gry (atomowo) + zrodla.json + dane/raport.txt
npx tsx scripts/kibice/sprawdz.ts [Klub ...]    # kontrola: symetria, sprzeczności, nazwy; przykłady (domyślnie Legia, Lech, Wisła, Widzew + kluby kl. A/B)
```

Reguły (szczegóły w nagłówku `scal.py`): karta ekipy (stan 2026) > Wikipedia > dotychczasowe dane gry; para A–B jest
nieuporządkowana (symetria z konstrukcji, listy `GRUPY_KIBICOW` symetryzowane w `kibiceSiec.ts`); „Byłe zgody/układy”
z kart i „zerwana/dawniej” z Wikipedii → `stan: "byla"` (gra: `RELACJE_BYLE`, opis „Była zgoda … (zerwana 2018)” na
meczu i „Dawniej:” w widoku klubu); zgoda z dawnych danych gry, której nie wymienia żadna z dwóch prowadzonych kart
2026 → `niepotwierdzona` (usunięta z aktywnych); rezerwy dziedziczą relacje 1. drużyny (`REZERWY_SIECI`); nazwy z
dawnych danych → nazwy gry (`ALIASY_SIECI`, np. „KKS Kalisz” → „KKS 1925 Kalisz”); kluby zagraniczne →
`RELACJE_ZAGRANICZNE` (tekst w widoku klubu). Nazwy grup, opisy zdarzeń i treść artykułów nie trafiają do gry.
Źródła: tylko publiczne strony bez logowania, uczciwy User-Agent, odstęp ≥ 2 s, pamięć podręczna `dane/cache/` (poza repo).
