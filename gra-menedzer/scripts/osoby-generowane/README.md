# Osoby generowane od III ligi w dół — testy

Zasada gry: **prawdziwe osoby** (zawodnicy, trenerzy) są tylko w Ekstraklasie, 1. i 2. Lidze, w reprezentacjach
i w klubach zagranicznych. Kluby **III ligi i niżej** (do klasy C, wszystkie województwa) mają wyłącznie osoby
generowane: zawodników, juniorów akademii, trenera i sztab. Prawdziwe dane **klubów** (nazwa, herb, stadion, liga) zostają.

```bash
cd gra-menedzer
npx tsx scripts/osoby-generowane/test-nowa-gra.ts wszystkie   # każda ścieżka (województwo/okręg): nowa gra + start kariery
npx tsx scripts/osoby-generowane/test-nowa-gra.ts 5 2026      # pierwsze 5 ścieżek, ziarno 2026
npx tsx scripts/osoby-generowane/test-migracja.ts             # „stary zapis” z prawdziwymi osobami niżej → migracja
```

Kod wyjścia: **0** — 0 prawdziwych osób w III lidze i niżej, **1** — są (lista na wyjściu).

## Co sprawdza `test-nowa-gra.ts`
- w klubach o poziomie > 3: żaden zawodnik ani junior nie ma znacznika `realny`, prawdziwej daty urodzenia, wyceny
  ani prawdziwych występów w kadrach; żaden trener AI nie jest `trenerReal`;
- **nikt** (zawodnik, junior, trener, sztab) nie nosi imienia i nazwiska z listy prawdziwych osób z danych gry
  (`src/engine/osobyGenerowane/realne.ts`: rostery, kariery i kadry realne, budowa-realna, data/trenerzy.ts — ok. 10 tys. osób);
- wypisuje strukturę wieku seniorów wg szczebla (średnia, odsetek ≤ 21 lat i 33+).

## Co sprawdza `test-migracja.ts`
Zasada dotyczy **danych**: do klubów III ligi i niżej nie wczytujemy prawdziwych ludzi. Kto w trakcie gry trafi niżej
(spadek klubu, transfer, zatrudnienie), pozostaje prawdziwą osobą — jak w rzeczywistości.
- „stary zapis” z kadrą z dawnego rostera niższej ligi i dawnym prawdziwym trenerem niższej ligi → po
  `odrealnijNizsze(s, "migracja")` te osoby mają tożsamość generowaną (siła i numer bez zmian);
- spadkowicz z 2. Ligi (prawdziwa kadra i trener) i prawdziwy zawodnik Ekstraklasy kupiony przez gracza — **nietknięci**;
- DNA unikalne, drugi przebieg niczego nie zmienia.

## Gdzie to działa w grze
| miejsce | co robi |
|---|---|
| `swiat.ts: nowaGra` | rostery realne i prawdziwi trenerzy tylko dla poziomów 1–3; od III ligi wiek seniorów wg klasy (`wiekWgKlasy`); na końcu `odrealnijKluby(s, "start")` |
| `sezon.ts: rozpocznijKariere` | przy pierwszym starcie kariery `odrealnijKluby(s, "start")` (osoby wygenerowane przy starcie: akademie, puchary, sztab) |
| `swiat.ts: nowyZawodnik` | od III ligi w dół nowe osoby nie dostają imienia i nazwiska prawdziwej osoby (inne imię, to samo regionalne nazwisko) |
| `generatorPucharow/kadry.ts`, `generatorTalentow/profil.ts` | j.w. (kadry drużyn spoza świata gry, juniorzy akademii) |
| `data/trenerzy.ts` | brak prawdziwych trenerów niższych lig w danych; rynek trenerów pamięta prawdziwych (`real`) — zatrudnieni niżej zostają prawdziwi |
| `ui/zapis.ts` (krok „osoby generowane”) | migracja: tylko osoby z dawnych danych niższych lig (zastąpił dawny krok „trenerzy”) |
