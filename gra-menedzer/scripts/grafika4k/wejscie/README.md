# EW1: projekty wejścia do gry (2.4.0)

Dwa projekty ekranu tytułowego i menu (komputer, telefon) oraz szkic czołówki: `docs/zrzuty/grafika-240/02`, `03`, `04`.
To obrazki do wyboru. Menu gry (`src/ui/MenuGlowne.tsx`) zostaje bez zmian do decyzji gracza.

| plik | co robi |
|---|---|
| `kopia.diff` | łatka na KOPIĘ kodu meczu (`patch -p1` w kopii katalogu gra-menedzer, nigdy w repo): wybrane osoby w dowolnym miejscu, klip w wybranej chwili, strój „Dziewiątki” (biel, czerwień, granatowa 9), trener |
| `tarcza.webp` | sama tarcza z „9”, wycięta z `assets/ikona/ikona9-1024.png` obrysem z `logoGry/zrodlo/ksztalty_4.json`; w kopii jako `src/ui/zasoby/tarczaEw1.ts` |
| `scena.mjs --cmd <katalog> --wyj <katalog> --hash <scena>` | stała strona z meczem; polecenia to pliki `.js` w katalogu `--cmd` |
| `swiatlo.js` | przepis na „noc meczową”: maszty przygaszone, trzy światła bohatera, kibice przyciemnieni, latarki telefonów |
| `strona.tsx`, `makiety.mjs <czcionki> <kadry> <wynik>` | osiem ekranów z kadrów silnika i prawdziwych klocków gry |
| `plansza.mjs <czcionki> <ekrany> <wynik>` | plansze A i B oraz czołówka |

Napisy makiet: Barlow Condensed (SIL OFL 1.1). Plik czcionki nie jest w repo; gdy gracz wybierze projekt, dochodzi wpis w `LICENCJE/MAPA.md`.
