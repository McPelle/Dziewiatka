# Generator budowy ciała — tester

Każda osoba w grze ma wzrost (cm) i wagę (kg):

- `src/engine/budowa.ts` — czysty generator `budowaOsoby(o, rola, ctx)` → `{ wzrost, waga, bmi, somatotyp, szerokosc }`
  (deterministyczny z DNA; prawdziwe `o.wzrost`/`o.waga` mają pierwszeństwo), `posturaZCiala()` dla 3D
  (`profilWygladu(dna, rola, plec, posturaZCiala(b))`), `typSylwetki()`, `opisBudowy()`, `czynnikiFizyczne()`.
- `src/engine/budowaGra.ts` — stan gry: `zapewnijBudowe(s)` (nowa gra / migracja zapisu / codziennie nowe osoby),
  `budowaZawodnika`, `budowaTreneraKlubu`, `budowaTreneraGracza`, `budowaPracownika`, `budowaSedziego(PoNazwie)`,
  `osobaTla(rola, kontekst, nr)` (kibice, ochrona, policja w 3D), `rocznyRozwojCiala` (juniorzy rosną, weterani tyją),
  `dzienBudowy` (urlop, uraz, trening, „po weselu”), `wazeniePoUrlopie` (ważenie, VO₂max, regulamin wewnętrzny),
  `treningNadwagi`, `ryzykoUrazuBudowy`, `wagaGlowkiBudowy` (silnik meczu).
- `src/data/budowaRealna.ts` — prawdziwe dane z `assets/budowa-realna/*.json` (klucze „Imię Nazwisko|DD.MM.RRRR”,
  „|klub:…”, „|sedzia”; bez polskich znaków też pasuje). Pliki mogą rosnąć — przy nowej wersji danych zapis się aktualizuje.

Uruchomienie:

    npx tsx scripts/budowa/tester.ts              # pełny raport (z nowaGra)
    npx tsx scripts/budowa/tester.ts --bez-swiata # tylko generator

Laboratorium „przed/po”: `BUDOWA_WYLACZ=1 npx tsx scripts/laboratorium/symuluj.ts ...` wyłącza wpływ budowy
(uzupełnianie, umiejętności, silnik meczu) — porównanie z przebiegiem bez zmiennej.
