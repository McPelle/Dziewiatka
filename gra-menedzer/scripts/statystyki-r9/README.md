# statystyki-r9 — tester minut, kartek i pauz (engine/statystykiLigowe)

Sprawdza, czy agregaty punktów 34/35/39/42–45 zgadzają się z PRZEBIEGIEM meczów. Uruchamiać tylko przez kolejkę:

```
flock $S/ciezkie.lock -c 'npx tsx scripts/statystyki-r9/tester.ts --sezony=2'
```

Opcje: `--sezony=N` (domyślnie 2), `--poziomy=1,4,0` (1 = Ekstraklasa, 4 = III liga, 0 = najniższy szczebel, klasa B),
`--ziarno=7`, `--szczegoly` (do 50 przykładów na kod zamiast 5). Kod wyjścia 1 przy rozbieżnościach.

| Kod | Co sprawdza |
|---|---|
| U | testy jednostkowe `minutyDruzyny` (przerwa, czerwona, uraz bez zmiany, 90. minuta, dogrywka) |
| M1–M3 | suma minut drużyny ≤ 11 × długość; każdy z „zagrali” ma 1…długość minut; bez czerwonej i osłabienia = pełne 11 × długość |
| M4 | pauzujący przed dniem nie zagrał w lidze w swoim zespole |
| M5 | 4./8./12. żółta w lidze daje pauzę (o ile szczebel ma automatyczne pauzy) |
| S1 | agregat (minuty, mecze, gole wg rozgrywek) = suma z przebiegu (słuchacz `sluchaczeStatystyk`) |
| S2–S4 | `z.mecze`, `z.meczeRezerwy`, `z.gole` = agregaty (bez REZ / REZ) |
| S5 | `z.kartki` = żółte − „druga żółta” (liga + inny zespół klubu; puchary mają osobną ewidencję) |
| S6–S7 | minuty zawodnika ≤ mecze × 120; minuty drużyny w lidze ≤ 11 × 90 × mecze |
| K1, T1, L1, UI | odczyty UI: zestawienie kartek = ewidencja, terminy kompletne, król strzelców = agregat, brak wyjątków |
| P1, P2 | plan rozwoju zapisany; rozliczenie po sezonie |
| Z1 | migracja starego zapisu (bez `statyLigowe`/`stL`) i odczyty po niej |
