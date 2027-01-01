# EW1: wejście do gry (2.4.0)

Projekty do wyboru z 31.12.2026 (`docs/zrzuty/grafika-240/02`, `03`, `04`) i klatki, z których powstał gotowy ekran startowy „Trzy światy” i menu „Noc meczowa” (`src/ui/wejscie/`, obrazy w `assets/wejscie/`).

## Klatki do gry

1. Kopia katalogu `gra-menedzer` poza repo, w niej `patch -p1 < scripts/grafika4k/wejscie/kopia.diff` i `src/ui/zasoby/tarczaEw1.ts` (`export const TARCZA_EW1 = "data:image/webp;base64,…"` z pliku `tarcza.webp` — odznaka na stroju „Dziewiątki”) oraz `znakEw1.ts` (`ZNAK_EW1` z `assets/wejscie/znak.webp` albo ostrzej z bryły `C.png` — znak gry na środku parkietu). Łatka nigdy nie trafia do gry: ustawia wybrane osoby w dowolnym miejscu, zatrzymuje klip w wybranej chwili i ubiera gospodarzy w strój „Dziewiątki”.
2. `node scripts/grafika4k/wejscie/scena.mjs --buduj --cmd <katalog> --wyj <katalog> --hash "<scena>"` — stała strona z meczem; polecenia to pliki `.js` wkładane do `--cmd` (adresy scen są w pierwszych wierszach plików z `klatki/`).
3. Stadion: `swiatlo.js`, potem `klatki/stadion.js`. Hala i plaża: `klatki/hala-plaza.js`, a tło menu z plaży jeszcze raz z dopiskiem `&godz=20:50` (zachód słońca).
4. „9” z napisem DZIEWIĄTKA na plecach: `node scripts/obraz3d/pamiec.mjs --profil ultra --scen dziewiatka --kat 3.5 --dna 90911 --herb scripts/grafika4k/wejscie/tarcza.webp --obrazy <katalog>`.
5. `python3 scripts/grafika4k/wejscie/obrazy.py <katalog z PNG> --dziewiatka <plik>` — WebP w trzech wielkościach, razem 1,6 MB.

| plik | co robi |
|---|---|
| `kopia.diff` | łatka na kopię kodu meczu |
| `tarcza.webp` | odznaka na stroju „Dziewiątki”: dawna tarcza z „9”, wycięta z `assets/ikona/ikona9-1024.png` obrysem z `logoGry/zrodlo/ksztalty_4.json` (znak gry na ekranach to `assets/wejscie/znak.webp`, robi go `logoGry/ikonaEw1Komplet.py`) |
| `scena.mjs`, `swiatlo.js` | strona sceny i przepis na „noc meczową” (maszty przygaszone, trzy światła bohatera, latarki telefonów) |
| `klatki/` | ostateczne ujęcia: kamera, poza, światło |
| `strona.tsx`, `makiety.mjs`, `plansza.mjs` | makiety i plansze projektów A i B z 31.12 |

Podgląd i testy gotowych ekranów: `scripts/wejscie/` (`podglad.mjs`, `tester.ts`, `pomiar.mjs`). Czcionka: Barlow Condensed (OFL), wpis w `LICENCJE/MAPA.md`.
