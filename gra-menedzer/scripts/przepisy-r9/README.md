# Tester przepisów — audyt r9 (punkty 5, 6, 7, 12, 13, 26, 30)

```
flock <kolejka> -c 'npx tsx scripts/przepisy-r9/tester.ts'            # przypadki graniczne + sezon bota (Ekstraklasa)
npx tsx scripts/przepisy-r9/tester.ts --bez-sezonu                    # tylko przypadki graniczne (sekundy)
npx tsx scripts/przepisy-r9/tester.ts --ziarno 17                     # inna ścieżka i ziarno bota
```

Co sprawdza:

| Punkt | Moduł | Przypadki |
|---|---|---|
| 5 — małoletni (art. 19 RSTP) | `src/engine/przepisyPzpn/maloletni.ts`, `maloletniZdarzenia.ts`, `generatorRynku/zagranica.ts` | 18 lat, UE/EOG 16–17 (Szwajcaria i Anglia poza), obywatelstwo spoza UE, rodzice, strefa 50/50/100 km (granice włącznie), zgoda federacji, uchodźca, wymiana szkolna (tylko amatorski), zgoda FIFA od 10 lat, rynek |
| 6, 13 — delegat | `src/engine/przepisyPzpn/delegat.ts` | delegat PZPN z DNA na każdym meczu szczebla centralnego, koszt gospodarza 0; ZPN tylko mecz ryzyka |
| 7 — agenci FIFA | `src/engine/generatorRynku/agenciFifa.ts`, `agenci.ts` | 5%/3% ponad 800 tys. zł, ≤800 tys. zł (200 000 USD) klub płaci za zawodnika, wyżej podwójna 10%/6% (klub połowa), zwalniający 10%, małoletni bez umowy zawodowej — 0 |
| 12 — Młodzieżowiec 2.0 | `src/engine/mlodziezowiec20/` | minuty z przebiegu (zmiana, czerwona, doliczony i dogrywka = 1 min), progi 270/5 i 450/10, wypłata ≤ pula, jednokrotne rozliczenie |
| 26 — obserwator | `src/engine/generatorSedziow/obserwacje.ts` | centralnie zawsze, IV liga → C malejąco (20 000 kluczy), ocena łamana raz w sezonie |
| 30 — PP, UEFA, kadry | `src/engine/mlodziezowiec20/` | PP ×1, eliminacje LM ×0,75, UEFA bez kontekstu pominięty, EURO ×3, towarzyski 0, wypożyczenie +20% |

Sezon bota: klasyfikacja każdej z lig 1–3 ma punkty, minuty nie są „90 × występ”, raporty delegatów, informacja śródsezonowa,
teksty przepisów bez źródeł (wzorce `scripts/bez-zrodel`), rozliczenie puli przy `nowySezon`. Kod wyjścia 1 przy błędach.
Narzędzie jest ciężkie (sezon na silniku) — uruchamiaj przez kolejkę ciężkich poleceń.
