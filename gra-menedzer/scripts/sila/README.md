# Kalibrator siły klubów

Ustawia siłę kadr klubów przy starcie gry (`nowaGra`) tak, żeby **faworyci i outsiderzy w każdej lidze odpowiadali
rzeczywistości** — od PKO BP Ekstraklasy po klasę C, we wszystkich 16 województwach (także tych wpinanych później:
dane są kluczowane nazwą klubu, więc nowe województwo „łapie” siłę automatycznie).

## Jedna komenda

```bash
cd gra-menedzer
python3 scripts/sila/pobierz.py                     # (raz) prawdziwe tabele → scripts/sila/dane/tabele.json  (~1 h, potem pamięć podręczna)
npx tsx scripts/sila/kalibruj.ts                    # model siły + dopasowanie + zapis src/data/silaKlubow.ts + ocena przed/po
npx tsx scripts/sila/kalibruj.ts --mapa             # dodatkowo zmierz na nowo krzywą silnika meczu (po zmianach silnika!)
npx tsx scripts/sila/kalibruj.ts --ocena-pelna      # ocena na wszystkich ścieżkach (dłużej)
npx tsx scripts/sila/kalibruj.ts --tylko-ocena --pokaz Wisła   # bez zapisu; pokaż siłę wybranych drużyn
python3 scripts/sila/pobierz.py --odswiez-biezacy   # w trakcie sezonu: odśwież bieżące tabele
```

Opcje `kalibruj.ts`: `--ziarno N` (powtarzalność symulacji), `--sezony-oceny N` (ile sezonów symulacji na ligę w ocenie,
domyślnie 2), `--bez-oceny`, `--pobierz` (wymuś pobranie), `--odswiez`. Raport: `scripts/sila/dane/raport.txt`.

## Źródła

- **regiowyniki.pl** — publiczne tabele (bez logowania) sezonów 2024/25, 2025/26 i bieżącego 2026/27 (w trakcie):
  Ekstraklasa, 1. i 2. Liga, cztery grupy III ligi oraz IV liga → klasa C w 16 województwach. Identyfikator drużyny
  regiowyniki jest stały między sezonami i ligami — po nim śledzimy awanse i spadki. Uczciwy User-Agent, odstęp między
  zapytaniami, pamięć podręczna (`dane/cache`), blokad nie obchodzimy. Część starszych tabel regiowyniki przekierowuje do
  aplikacji JS innego serwisu — takie grupy pomijamy.
- **Archiwum sezonów** (`scripts/archiwum`, 90minut.pl — osobny moduł): jeśli jest pobrane, kalibrator dołącza jego tabele
  końcowe (starsze sezony i grupy, których brak w regiowyniki). Tożsamość drużyn między źródłami — dopasowanie nazw w tej
  samej grupie w sezonie wspólnym dla obu źródeł.

## Model

1. **Wynik względny** drużyny w tabeli: `x = ½·(pkt/mecz − średnia ligi) + ½·β·(bilans bramek/mecz)`, β — nachylenie
   punktów względem bilansu w tej lidze (bilans niesie mniej przypadku niż same punkty).
2. **Regresja do średniej**: `x · τ² / (τ² + σ²/n)` — τ² (prawdziwy rozrzut siły na szczeblu) = wariancja wyników minus
   szum (σ² = 1 na mecz). Bez tego „szczęśliwe” sezony robiłyby z przeciętniaków potęgi.
3. **Siła drużyny** θ (pkt/mecz względem średniej Ekstraklasy) = średnia ważona `x + μ(ligi)`, wagi = mecze × 0,5^wiek
   sezonu (bieżący 1, poprzedni 0,5, …) — starsze sezony wygasają.
4. **Poziom ligi** μ (Ekstraklasa = 0; III liga — osobno każda grupa; IV liga i niżej — osobno każde województwo) z drużyn,
   które zmieniały szczebel (awanse, spadki): naprzemienne najmniejsze kwadraty, łagodnie przyciągane do średniej szczebla
   w kraju. Raport pokazuje np. że IV liga jednego województwa jest wyraźnie mocniejsza od innej.
5. **Krzywa silnika** (`--mapa`): symulacja sezonów silnikiem gry przy szerokim rozrzucie kadr → dla każdego szczebla
   `Δ pkt/mecz = A · tanh(k · ΔOVR jedenastki)`.
6. **W grze** (`src/engine/silaKlubow.ts: dostrojSileLigi`, wywołanie w `swiat.ts: nowaGra` po wygenerowaniu kadr ligi):
   cel klubu = odwrotność krzywej dla `θ − średnia θ ligi`; kadra klubu przesuwana równo (hierarchia w kadrze zostaje),
   **średnia siła ligi bez zmian** (poziomy szczebli to osobna kalibracja — `kalibracja.ts`, `UMIEJ`). Kluby z prawdziwą
   wyceną rynkową (Ekstraklasa, 1. Liga) łączą siłę „z rynku” z wynikami w proporcji n/(n+15); kluby bez danych
   (wylosowane) zachowują losową klasę z generatora. Przełącznik: `USTAWIENIA_SILY.wlaczona`.

## Ocena

`kalibruj.ts` buduje światy gry (te same ziarna) bez kalibracji i z kalibracją, rozgrywa pełne sezony każdej ligi
meczami tła (`zagrajMecz`) i porównuje końcową tabelę z prawdziwą (bieżący sezon): korelacja Spearmana miejsc ρ,
oraz rozrzut punktów (mistrz / ostatni / odchylenie std.) wobec pełnego poprzedniego sezonu. „ρ siła” to korelacja
samej siły z modelu z tabelą — pułap (symulacja ma własny przypadek, a tabela bieżąca jest po ~połowie sezonu).

## Ograniczenia

- Bieżący sezon jest w trakcie — tabela prawdziwa to stan po rundzie jesiennej.
- Kluby gry bez odpowiednika w tabelach (wylosowane nazwy, zespoły wycofane, inne nazwy niż w źródle) — bez korekty.
- Siła to stan na start gry; dalej świat żyje własnym życiem (transfery, rozwój, awanse).
- Po zmianach silnika meczu lub `UMIEJ` uruchom `--mapa`, inaczej przełożenie pkt/mecz → OVR będzie nieaktualne.
