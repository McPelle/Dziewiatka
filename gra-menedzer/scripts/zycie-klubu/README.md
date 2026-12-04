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

## Zdarzenia klubowe (kronika, łańcuchy, ustrój)

```
npx tsx scripts/zycie-klubu/zdarzenia.ts [--sezony 2] [--poziomy 1,4,0] [--probka 30] [--odpowiedzi losowe|domyslne]
```

Symulacja `dalejDzien` + `nowySezon` dla Ekstraklasy, III ligi i najniższej klasy (0 = najniższa liga). Sprawdza:
powtórki kodu w krótkim czasie, ten sam tekst w 200 dniach, zgodność słów z ustrojem i szczeblem (walne zebranie
członków tylko w stowarzyszeniu, rada nadzorcza tylko w spółce z RN, sołtys/bus/kanapki nie w Ekstraklasie, klubowa
TV/biegły rewident nie w klasie B), treści zakazane (marki, media, polityka, wulgaryzmy), niewypełnione szablony,
sprawy prywatne prawdziwych zawodników, kolizje DNA gości, limit wiadomości na tydzień.

## Kontrola dryfu w laboratorium silnika

```
npx tsx scripts/zycie-klubu/lab.ts --zycie 0 --sezony 1 --poziom 1,6 --mecze 0 --na-zywo 0 --puchar 0 --ziarno 7 --cicho --json off.json
npx tsx scripts/zycie-klubu/lab.ts --zycie 1 --sezony 1 --poziom 1,6 --mecze 0 --na-zywo 0 --puchar 0 --ziarno 7 --cicho --json on.json
cmp off.json on.json   # identyczne = brak dryfu
```

`lab.ts` włącza/wyłącza studio i uruchamia `scripts/laboratorium/symuluj.ts` z tymi samymi argumentami.
