# Tester regulaminów ZPN 2026/27 w silniku

Sprawdza, czy **strefy tabeli**, **przejścia między sezonami** i **opis „Zasady ligi”** są ze sobą zgodne i zgodne z regulaminami
ZPN 2026/27. Obejmuje 16 województw, od IV ligi do najniższej klasy (B/C), z podokręgami i awansem z IV ligi do grup 3. Ligi.

```bash
cd gra-menedzer
npx tsx scripts/regulaminy-zpn/tester.ts [katalog] [--sezony 3] [--woj dolnoslaskie,slaskie] [--sciezek N] [--szybko]
npx tsx scripts/regulaminy-zpn/diagnoza.ts "<nazwa ścieżki>" [sezony] [ziarno]   # silnik vs prognoza dla jednej ścieżki
```

`--szybko` oznacza 2 ścieżki na województwo i 2 sezony. Bez `--szybko` tester przechodzi wszystkie ścieżki i 3 sezony
(około 7–8 minut). Kod wyjścia wynosi 1, gdy są błędy.

## Co sprawdza

**Statycznie (każda liga każdej ścieżki):**
- opis bez źródeł;
- IV liga: strefa 1 awansu i baraż wicemistrza, a w opisie właściwa grupa 3. Ligi;
- strefa awansu i opis zgodne z regułą (`regulaGranicy`);
- baraż w opisie występuje wtedy i tylko wtedy, gdy jest w regule;
- minimum spadków w opisie zgodne z regułą (przy uzupełnianiu przez utrzymanie opis mówi „bazowo”);
- strefa spadku nie mniejsza niż minimum;
- strefa baraży o utrzymanie występuje, gdy reguła ma baraż z ligą niżej.

**Symulacja.** `nowaGra`, potem `nowySezon` na sztucznych tabelach: kolejność wg renomy, odwrócona i losowa. Tester sprawdza:
- grupy mają stałą liczebność, nie ma duplikatów, a poziom klubu odpowiada szczeblowi;
- kluby zostają w swoim województwie i podokręgu (`docelowaLiga`, `podokregLigi`);
- z IV ligi do 3. Ligi awansuje 1–2 drużyny, do grupy zgodnej z przydziałem województw;
- drużyny ze strefy awansu awansują (rezerwy wg IX/140 są pomijane): rezerwy najwyżej klasę niżej niż I zespół (§ 2), a także
  nie do klasy, w której po przejściu gra inny zespół tego klubu wyższego stopnia — uchwała PZPN IX/140 § 18 ust. 1: „W rozgrywkach
  mistrzowskich w danej klasie rozgrywkowej może brać udział tylko jedna drużyna tego samego klubu” (np. III zespół nie awansuje do
  klasy, do której zszedł II zespół za spadającym I zespołem); miejsce w strefie przechodzi na kolejną drużynę tabeli;
- liczba awansów mieści się w limicie wynikającym z bilansu granicy (`SLAD_GRANIC` z `sezon.ts`);
- spadło co najmniej minimum, nikt nie spadł z górnej połowy — chyba że sam bilans spadków zależnych sięga tego miejsca (wtedy
  spadek jest regulaminowy, np. PodkarpZPN zał. 15 pkt 2: „z V ligi spadają 15.–16. i tyle więcej, ile spadnie z IV ligi do tej
  grupy”); do bilansu liczy się też drużyna wycofana po sezonie z niższego miejsca (opuszcza ligę, zalicza się do spadkowiczów);
- prognoza (`prognozaGranic`, ta sama, której używają strefy tabeli) zgadza się z silnikiem.

Rozbieżność prognozy z silnikiem jest błędem tylko wtedy, gdy wejścia granicy (awanse, przybysze, spadkowicze z góry, awanse wyżej)
były identyczne. Inaczej jest skutkiem baraży lub wycofań i trafia do statystyk.

## Wynik

Wynik trafia na konsolę oraz do plików `<katalog>/raport.md` (statystyki per województwo, lista błędów) i `<katalog>/wynik.json`.

## Pliki silnika

| plik | rola |
|---|---|
| `src/engine/generatorAwansowSpadkow/prognoza.ts` | prognoza spadków zależnych i dodatkowych awansów, ślad `SLAD_GRANIC` |
| `src/engine/sezon.ts` | `strefyTabeli` (prognoza, `spadekMin`, `dodatkoweAwanse`, `pomin` dla rezerw), hak śladu w `nowySezonWlasciwy` |
| `src/engine/regulyZpn.ts` | `RegulaGranicy.uzupelnienie: "utrzymanie"` (wolne miejsce zostaje przy spadkowiczu, np. Dębica) |
| `src/ui/ZasadyLigi.tsx`, `Tabela.tsx`, `WierszTabeli.tsx` | sekcja „Przy obecnym układzie tabel”, legenda i strefy |

Liczby reguł ZPN znajdują się w `regulyZpn.ts` i `REGULY_GEN` (`scripts/wojewodztwa/konfig/*.json` → `tsgen.py`). Tester ich nie powiela.
