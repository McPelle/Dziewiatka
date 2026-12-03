# Tester „Studia życia klubu”

```
npx tsx scripts/zycie-klubu/tester.ts [probka|unikalnosc|determinizm|sezon|wszystko] [--dni N] [--sciezek N]
```

- `probka` — ludzie (z funkcją, zawodem i charakterem), relacje, atmosfera, sprawy dnia w 4 dniach roku i kalendarz
  dla klubów z różnych szczebli (Ekstraklasa, II liga, IV liga, klasa okręgowa/A) i ścieżek (województw);
- `unikalnosc` — ile różnych tekstów spraw dnia na 40 klubach × N dni (próg 85%), kolizje DNA osób, zakazane słowa/marki,
  niewypełnione szablony;
- `determinizm` — migawka 30 klubów na stanie i na jego głębokiej kopii musi być identyczna;
- `sezon` — pełny sezon `dalejDzien` na trzech szczeblach: wiadomości na tydzień (limit), liczba decyzji, odpowiedzi
  „gracza” (losowe), pamięć, atmosfera + próbka wiadomości i decyzji.

Kod wyjścia 0 = brak błędów.

## Kontrola dryfu w laboratorium silnika

```
npx tsx scripts/zycie-klubu/lab.ts --zycie 0 --sezony 1 --poziom 1,6 --mecze 0 --na-zywo 0 --puchar 0 --ziarno 7 --cicho --json off.json
npx tsx scripts/zycie-klubu/lab.ts --zycie 1 --sezony 1 --poziom 1,6 --mecze 0 --na-zywo 0 --puchar 0 --ziarno 7 --cicho --json on.json
cmp off.json on.json   # identyczne = brak dryfu
```

`lab.ts` włącza/wyłącza studio i uruchamia `scripts/laboratorium/symuluj.ts` z tymi samymi argumentami.
