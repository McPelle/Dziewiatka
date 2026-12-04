# Tester żywego świata

`npx tsx scripts/zywy-swiat/tester.ts [--kolejek 8] [--region małopol] [--cicho]`

Dla każdego województwa (po jednej ścieżce) gra karierę klubem z III ligi i z najniższej klasy, a potem sprawdza:
wartości kontrolne słońca i świąt (Kraków 21.06 / 21.12, Wielkanoc 2026/2027, Boże Ciało 2027), godziny meczów całego
terminarza (zakres 11:00–20:30, determinizm, brak meczów bez oświetlenia po zmroku), wyjazdy (koszt, zmęczenie,
determinizm), życie amatorów, relacje/zapowiedzi/felietony i „Co dziś ważne” (brak „undefined/NaN”, prawdziwych mediów,
wulgaryzmów). Drukuje rozkład godzin wg ligi i miesiąca oraz próbki tekstów do przeczytania.
Opis generatora: `src/engine/generatorZywegoSwiata/README.md`.
