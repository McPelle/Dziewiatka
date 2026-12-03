# Tester generatora reprezentacji

Generator: `src/engine/generatorReprezentacji/` (README i `zrodla.md` w katalogu).

```bash
npx tsx scripts/reprezentacje/tester.ts               # szybki: sam kalendarz kadr przez 3 sezony + test determinizmu (~5 s)
npx tsx scripts/reprezentacje/tester.ts --lata 6      # szybki przez 6 sezonów (EURO/MŚ, Liga Narodów, ME U-21, MŚ U-20/U-17)
npx tsx scripts/reprezentacje/tester.ts --gra 2       # pełna gra: dalejDzien → zagrajKolejke → nowySezon (~35 s/sezon)
npx tsx scripts/reprezentacje/tester.ts --kadra U19   # pełna lista powołanych wybranej kadry
REPR_WYL=1 npx tsx scripts/laboratorium/symuluj.ts --sezony 2 --poziom 1 --ziarno 42   # laboratorium bez generatora („przed”)
```

## Co tester wypisuje

- **Rozgrywki** — mecze Polski (rzeczywiste, z terminem orientacyjnym albo symulowane), strzelcy, stadiony, tabele grup.
- **Archiwum** — rozstrzygnięcia sezon po sezonie.
- **Powołania** — pierwsze zgrupowanie każdej kadry: liczba powołanych, rezerwowi, średni OVR, podział liga/zagranica, rocznik, kapitan.
- **Kalibracja** — średni OVR najlepszej jedenastki powołanych, bilans i bramki Polski w każdej kadrze. Porównaj z `REF_XI` w `mecz.ts`.
- **Ranking FIFA** — miejsce, punkty, historia.
- **Wiadomości** — próbka tekstów, takich jakie trafiają do skrzynki gracza.

## Kryteria błędu (kod wyjścia 1)

- wyjątek w `reprezentacjeDo`, `dalejDzien` albo `nowySezon`;
- różne wyniki dwóch kopii tego samego stanu (determinizm);
- zawodnik spoza rocznika kadry;
- za mała kadra albo mniej niż 2 bramkarzy;
- wynik meczu poza zakresem;
- ranking poza zakresem 1–210;
- w wiadomości `undefined`, `NaN`, `[object` albo `null`.

## Uwaga o trybie szybkim

W trybie szybkim świat się nie starzeje: ligi nie grają, więc nie przybywa juniorów. Od drugiego sezonu kadry U-18–U-20 mają przez to mniej kandydatów z lig i częściej sięgają po wirtualne roczniki. Realistyczny przebieg pokazuje dopiero `--gra N`.
