# Łatka 1.11.3 — piłki zimowe (sezon 2026/27)

Każda piłka z katalogu 1.11.2 (`src/engine/pilkaRozgrywek/katalog.ts`) ma wersję zimową: barwy producenta, gdy znaleziono
je w dozwolonych źródłach, a w pozostałych przypadkach zastępczą zimową wersję gry (pomarańczowa baza `#ff7a1a`, wzór i
akcenty bez zmian). Nazwy producentów występują tylko w kodzie i w tym pliku, nigdy w tekstach gry. W grze widać naszą
markę i nasz model (`marki.ts`).

## Zimowe piłki producentów (stan 16.12.2026)
| Rozgrywki | Wersja zimowa 2026/27 | Barwy w grze | Badanie |
|---|---|---|---|
| Liga Mistrzów (faza ligowa, eliminacje, play-off, faza pucharowa) | Pro Winter „Lucid Lemon / Purple Burst” | baza cytrynowo-zielona `#dcf03c`, gwiazdy: fiolet `#7b3ff2`, neonowa zieleń `#33d96a`, błękit `#2f62e8` | footyheadlines.com (premiera 22.07.2026; mecz Bayern–Slavia), prodirectsport.com (opis producenta: „neon green, purple and blue”) |
| Liga Konferencji | wersja zimowa („Winter Version”) | fluo pomarańcz `#ff5a14`, przydymiona czerń, grafit | karta produktu w sklepie producenta (decathlon.co.uk / decathlon.ch: „fluo ultra orange / smoked black / carbon grey”). Strona zwraca 403, więc dane pochodzą z indeksu wyszukiwarki; blokady nie obchodzono |
| Liga Narodów, eliminacje EURO/MŚ (UEFA) | Pro Winter (z 1.11.2) | żółta baza, granat i srebro | footyheadlines, adidas.co.uk, dickssportinggoods.com |
| MŚ 2026 (ostatnia edycja) | Pro Winter (z 1.11.2) | żółta baza, barwy gospodarzy | inside.fifa.com, dickssportinggoods.com |

## Kiedy gramy piłką zimową — zasada (`src/engine/pilkaRozgrywek/zima.ts: decyzjaPilkiZimowej`)
* Przepisy Gry 2026/27, Przepis 2 (theifab.com): piłki nie wolno zmienić bez zgody sędziego, a piłki zapasowe są pod jego
  kontrolą. Przepisy nie określają koloru piłki, więc o piłce zimowej **decyduje sędzia** przy kontroli boiska przed meczem.
* PZPN: sędzia ostatecznie ocenia stan nawierzchni i zdatność boiska do gry (Postanowienia PZPN; relacje z odwołanych
  meczów Ekstraklasy, meczyki.pl).
* Praktyka 2026/27 (producent, footyheadlines): piłka zimowa jest „tylko na boiska pokryte śniegiem”. W meczu
  Bayern–Slavia padał śnieg, ale płyta była zielona, więc grano białą piłką.
* W grze: piłka zimowa ⇔ płyta pod śniegiem (stan boiska `zasniezona` z generatora pogody i boisk) i mecz się odbywa.
  Śnieg padający na zieloną płytę (podgrzewaną, odśnieżoną albo zastępczą sztuczną) oznacza zwykłą piłkę. Mróz bez
  śniegu na płycie niczego nie zmienia, bo w źródłach nie ma kryterium temperatury. W starym zapisie albo meczu świata
  bez danych boiska decyduje śnieg w pogodzie lub scenie.
* Jedna decyzja dla całej gry: `realizmMeczu/pogodaLive` zapisuje ją raz w `m.realizm.pogoda.zimowa`. Korzystają z niej
  `pilkaZimowaMeczu` (scena 3D `Mecz3D`, podgląd piłki `MeczNaZywo`), relacja i komunikat kolejki (`sezon.ts`). Kariera
  menedżera i kariera zawodnika liczą ją w tym samym silniku.

## Luki — wersji zimowej nie znaleziono (zastępcza zimowa wersja gry)
* PKO BP Ekstraklasa (piłka 100-lecia 26/27): wersji zimowej nie ma w komunikatach ligi, producenta ani mediów (są tylko
  wersje Pro, Training i Mini).
* Betclic 1. Liga, Betclic 2. Liga: wersji zimowej piłki ligowej nie znaleziono. Betclic 3. Liga nadal nie ma ustalonej
  marki ani modelu.
* STS Puchar Polski, STS Superpuchar Polski, ligi, puchary i superpuchary ZPN (w tym piłki ZZPN, W-M, Pomorskiego,
  K-P, DZPN, MZPN, Mazowieckiego ZPN): brak komunikatów o piłkach zimowych.
* Liga Europy: wersja zimowa 26/27 istnieje (karta produktu producenta „Winter Version”), ale nie podano barw, a strona
  zwraca 403.
* Finał LM 2027 (czerwiec — bez zimy), EURO 2024/2028, MŚ 2026 (finałowa), CONMEBOL, CAF, AFC, CONCACAF, rozgrywki
  młodzieżowe i OFC: wersji zimowej w źródłach brak.
* Regulaminy rozgrywek PZPN 2026/27 (1.–3. Liga) i UEFA 2026/27: nie znaleziono w nich zapisu o kolorze piłki ani o piłce
  zimowej. Zasada opiera się na Przepisie 2 i praktyce opisanej wyżej.

```bash
npx tsx scripts/latka1113/tester.ts [--szybko]   # pokrycie rozgrywek, badanie, zasada, generator pogody, silnik meczu, parytet
node scripts/latka1113/zrzut.mjs <katalog wyjścia>  # mecz 3D ze śniegiem i piłką zimową (lekki harness)
```
