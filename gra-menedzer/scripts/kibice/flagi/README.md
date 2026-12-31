# Prawdziwe flagi kibiców na trybunach

Zbieranie i wpięcie do gry **prawdziwych flag kibiców** (nazwy grup ultras/ekip, fankluby z miejscowości, hasła flag,
barwy i układ pól, kształt, symbole) dla klubów gry — od Ekstraklasy do najniższej klasy, 16 województw.
Relacje kibiców (zgody/układy/kosy/derby) to osobny etap (`scripts/kibice/*.py`, `lista.ts`) — tu ich nie zmieniamy.

## Kroki

```
npx tsx scripts/kibice/lista.ts                                   # lista klubów gry (dane/kluby.json, wspólna z relacjami)
npx tsx scripts/kibice/flagi/stan.ts [stan.json]                  # 1. stan: % klubów z grupami/fanklubami/flagami/wyglądem per województwo i szczebel
python3 -I scripts/kibice/flagi/pobierz_so.py [--nizsze]           # 2a. (--nizsze: najpierw raporty klubów III ligi i niżej)
# strony stadionowioprawcy.net do cache (karty ekip, oprawy, raporty meczowe)
python3 -I scripts/kibice/flagi/wyciagnij.py                      # 2b. wyciąg: karty ekip, opisy flag w raportach, zdjęcia klubu w raporcie → dane/wyciag.json
python3 -I scripts/kibice/flagi/arkusze.py <katalog_roboczy>      # 2c. arkusze zdjęć 2×2 do odczytu wyglądu flag (zdjęcia tylko w katalogu roboczym)
#    odczyt wyglądu → dane/odczyt.json (ręcznie / narzędziem: napis, kolory, układ, kształt, symbol + adresy źródła)
python3 -I scripts/kibice/flagi/zapisz.py                         # 3. scalenie → scripts/kibice/flagi_zrodla.json + src/data/flagiKibicow.ts
node scripts/kibice/flagi/zrzuty.mjs <katalog> "Klub A;Klub B"    # 4. zrzuty 3D (płot młyna) i 2D (pas flag) wybranych klubów
npx tsx scripts/kibice/flagi/test.ts                              # kontrola danych (filtr treści, kolory, układy, rezerwy, determinizm)
```

## Źródła i zasady

- **stadionowioprawcy.net** (publiczne strony, mapa strony z robots.txt): karty ekip (grupy u/h/fc, barwy), raporty meczowe
  (opisy flag w cudzysłowie, sekcje zdjęć klubu). Uczciwy User-Agent, odstęp ≥ 1,2 s, cache gzip (`dane/cache/flagi_so`).
  ultras-tifo.net — strona z blokadą dla automatów (nie obchodzimy); kibice.net — dziś głównie newsy bez danych o flagach.
- **Zdjęć nie kopiujemy do gry.** Ze zdjęcia odczytujemy napis, kolory, układ, kształt i symbol; flagę rysuje generator
  (`src/ui/flagaRysunek.ts` — canvas dla 3D, `src/ui/FlagaSvg.tsx` — 2D).
- Nazwy grup tylko jako napisy flag. Zdania o zdarzeniach (skrojenie/spalenie flagi, zajścia, zakazy) pomijane w całości —
  grupom nie przypisujemy żadnych incydentów. Filtr treści (`wspolne_flagi.dozwolony`): polityka, rasizm, antysemityzm,
  homofobia, wulgaryzmy, symbole zakazane, przemoc, upamiętnienia osób (nazwiska) — odrzucane. Grupy „anty-…” i nieaktywne pomijane.
- Każdy wpis w `scripts/kibice/flagi_zrodla.json`: `zrodlo` (URL), `data_zrodla` (data meczu / stan karty), `odczyt`
  (data odczytu), `wyglad` (z czego odczytano: zdjęcie / opis / barwy z karty). W grze tylko dane (`src/data/flagiKibicow.ts`).
- Kluby o tej samej nazwie w różnych województwach: dopasowanie po miejscowości/województwie (`wspolne_flagi.Dopasowanie`),
  niejednoznaczne — pomijane. Rezerwy nie mają wpisów: w grze dziedziczą flagi pierwszej drużyny (`engine/flagiRealne.ts`).

## W grze

- `src/data/flagiKibicow.ts` (generowany) — ładowany **leniwie** (`import()` w `engine/flagiRealne.ts`), poza paczką startową.
- `engine/flagi.ts → kulturaTrybun`: klub z prawdziwymi flagami ma na płocie WYŁĄCZNIE prawdziwe flagi (ekipy, nazwa klubu,
  grupy, hasła, fankluby) + flagi zgód; wymyślone flagi dzielnic/fanklubów z okolicy są tylko u klubów bez danych.
  `Flaga.wyglad` = układ (`gladka`, `pasy_poziom`, `pasy_pion`, `obszycie`, `ramka`, `pol_pion`, `ukos`, `krzyz`, `szachownica`),
  kolory pól, kolor napisu, kształt (`plot`, `sektorowka`, `transparent`, `kij`), symbol (`herb`, `korona`, `gwiazda`, `kotwica`).
- 2D: pas flag nad/pod boiskiem w podglądzie 2D meczu (`MeczNaZywo → PlotFlag2D`), lista flag w widoku klubu (`FlagaSvg`).
- 3D (`Mecz3D.tsx`): `flagaMesh(..., f?: Flaga)` rysuje teksturę generatorem `rysujFlage` w proporcji `proporcjaFlagi`
  (płot młyna, barierka trybuny głównej, płot klatki gości, flagi gości przy wspólnym dopingu). Flagi na kijach: do 8 prawdziwych
  flag w młynie (najpierw odczytane jako „kij”, potem ekipy/grupy; rozstawione po obrysie młyna) i 2 w klatce gości.
- Symbol `herb`: generator rysuje plik herbu klubu z `assets/herby` (ten sam co w grze: `HERBY[kluczHerbu(klub)]`) —
  3D `naHerbFlagi` (odrysowanie tekstury po wczytaniu), 2D `FlagaRys herb=…`; bez pliku herbu — uproszczona tarcza w barwach.
- Kamera „🚩 Trybuna kibiców” (`kamera: "trybuna"`) i automatyczny przelot wzdłuż młyna (przed meczem, w przerwie, po bramce
  nad sektorem strzelca) — flagi na kijach i płot w kadrze; zrzut: `scripts/zrzuty/fotografuj.mjs` (kamera `trybuna_kibicow`).

## Kroje pisma (pole `font`)

- `gotyk` (Pirata One), `pedzel` (Caveat Brush), `skrypt` (Kaushan Script) — fonty SIL OFL 1.1 z github.com/google/fonts,
  licencje w `fonty/OFL-*.txt`. Podzbiór łaciński + polskie znaki (pyftsubset → WOFF), nazwy wewnętrzne zmienione na
  FlagaGotyk/FlagaPedzel/FlagaSkrypt (Reserved Font Names OFL). `python3 -I fonty.py` → `src/ui/zasoby/fontyFlag.ts`
  (base64, ładowany leniwie przez `flagaRysunek.wczytajFontyFlag`, poza paczką startową). Brak `font` = Arial Bold.
- Krój wybierany według zdjęcia: `odczyt_font.py <plik.json>` (`[{klub, t, font}]`) dopisuje `font` do `dane/odczyt.json`
  i „| krój: …” do opisu wyglądu; potem `zapisz.py`.

## Nie znaleziono czytelnego zdjęcia płótna (30.12.2026)
Szukane w wyszukiwarce i na dostępnych stronach (kibice.net, bielskatwierdza.net, sportowepodhale.pl, sportowetempo.pl, eska.pl, motorlublin.com); stron z odmową (401/403/406/429) i ze sprawdzaniem przeglądarki nie obchodzimy.
Na meczach tych klubów nie wisi nic wymyślonego: zostaje flaga z nazwą klubu.
- I liga: Chrobry Głogów, Puszcza Niepołomice, Pogoń Grodzisk Mazowiecki, Pogoń Siedlce.
- II liga: Avia Świdnik, Górnik Łęczna, Lechia Zielona Góra, Olimpia Grudziądz, Podhale Nowy Targ, Rekord Bielsko-Biała, Sokół Kleczew, Świt Szczecin.
- Znalezione w tej rundzie: Wieczysta Kraków (1 płótno, finał baraży 31.05.2026), Podbeskidzie Bielsko-Biała (10 płócien).
