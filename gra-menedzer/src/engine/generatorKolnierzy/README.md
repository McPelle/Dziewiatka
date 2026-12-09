# Generator kołnierzy (#1155)

Każdy komplet (domowy, wyjazdowy, trzeci, bramkarskie) każdej drużyny w grze ma realistyczny i unikalny kołnierz. Dotyczy to klubów od Ekstraklasy do klasy C, rezerw, juniorów U-19/U-17/U-15, klubów UEFA oraz reprezentacji, w tym Polski, we wszystkich kategoriach.

- `typy.ts`: 12 krojów (okrągły, V, polo z 1–3 guzikami, henley, stójka, zakładka, mandaryn, kopertowy, sznurowany retro, serek z trójkątną wstawką, okrągły z wycięciem, podwójny ściągacz). Do tego parametry: szerokość ściągacza, głębokość dekoltu lub listwy, pasy 0–3 i ich ułożenie, lamówka, taśma na karku (flaga, barwy, napis), dzianina gładka lub prążkowana, styl guzików, kolory.
- `kod.ts`: kod `K1.…` w `Kit.kolnierz`, który przechodzi przez wszystkie ścieżki strojów. Plik zawiera też normalizację, lustro geometrii GLSL (`kolnierzPunkt`) i `krojBazowy`, czyli dawny krój, którego narysowany kształt obejmuje cały kołnierz. Z kroju bazowego korzysta `ukladPiersi`, więc jego API się nie zmienia. Jest tu również `opisSlowny`.
- `generator.ts`: szablon grupy (pole, wyj, trzeci, bramkarz) liczony z ziarna `id#grupa#sol`, z profilu producenta i szczebla. Rezerwy, juniorzy i młodzieżówki dostają wariant szablonu pierwszej drużyny z taśmą z napisem i detalem zależnym od kategorii. Kolory ról są rozwiązywane względem palety kompletu, a pasy zawsze kontrastują ze ściągaczem.
- `profile.ts`: szkoły kroju producentów (w grze producenci są fikcyjni), rozkład producentów według szczebla, dostawcy Ekstraklasy 2026/27 i barwy flag.
- `realne.ts`: kroje z prawdziwych strojów 2026/27. Źródła są w komentarzach: flashscore.pl (przegląd koszulek Ekstraklasy), footyheadlines.com oraz opisy kompletów Polski.
- `rejestr.ts`: szczebel i kraj drużyny oraz kanoniczna lista drużyn. `kadry.ts`: obsługa reprezentacji.
- `rozwiazania.ts` (WYGENEROWANY): spakowany rejestr rozwiązań kolizji całego świata. Plik trzeba przebudować po każdej zmianie danych strojów lub barw: `npx tsx scripts/kolnierze/buduj.ts`.
- `swiat.ts` + `src/ui/kolnierzeSwiata.ts` (1.4.2): kluby SPOZA rejestru (wylosowane przy `nowaGra`, np. „Losowy region”, własny klub gracza, rywale spoza ścieżek) dostają numery rozwiązań kolizji w świecie gry — deterministycznie: kluby z rejestru zajmują swoje stałe kołnierze, potem kluby spoza rejestru w kolejności ID (pierwsze zespoły, potem rezerwy). Wynik w `Klub.kolnierzSol` (zapis); wołane w `nowaGra` i przy wczytaniu (`przygotuj`), a po dodaniu klubów w trakcie gry — samo przy pierwszym `kity()` klubu spoza rejestru. Kołnierze klubów kanonicznych się nie zmieniają.

Testy:
- `npx tsx scripts/kolnierze/tester.ts [--pokaz=8] [--druzyna="Legia Warszawa"] [--bez-swiatow] [--swiatow=8]` sprawdza unikalność między drużynami (także w światach gry z klubami wylosowanymi i dodanymi w trakcie gry), zgodność z danymi realnymi i podpowiedziami, koperty `ukladPiersi`, stałe GLSL i kontrast oraz pokazuje rozkład krojów.
- `npx tsx scripts/naszywki/tester.ts uklad` sprawdza układ przodu. Tester liczy już krój z kodu.
