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
- spadkowicz z 2. Ligi z prawdziwą kadrą i trenerem, prawdziwy zawodnik kupiony przez gracza do klubu III ligi,
  prawdziwy trener zatrudniony w V lidze → po `odrealnijNizsze(s, "migracja")` 0 prawdziwych osób;
- zawodnik gracza zostaje (to samo id, numer, siła, gole, mecze, spell w klubie gracza), ale z nową tożsamością
  (imię, nazwisko, DNA) i bez prawdziwych danych (data urodzenia, kadry, wycena, biografia sprzed gry);
- suma siły kadr III ligi i niżej bez zmian (brak dryfu siły lig), DNA unikalne, drugi przebieg niczego nie zmienia,
  prawdziwi zawodnicy Ekstraklasy–2. Ligi nietknięci.

## Gdzie to działa w grze
| miejsce | co robi |
|---|---|
| `swiat.ts: nowaGra` | rostery realne i prawdziwi trenerzy tylko dla poziomów 1–3; od III ligi wiek seniorów wg klasy (`wiekWgKlasy`); na końcu `odrealnijKluby(s, "start")` |
| `swiat.ts: nowyZawodnik` | od III ligi w dół nowe osoby nie dostają imienia i nazwiska prawdziwej osoby (inne imię, to samo regionalne nazwisko) |
| `generatorPucharow/kadry.ts` | kadry drużyn spoza świata gry — j.w. |
| `generatorTalentow/profil.ts` | juniorzy akademii (imię rocznika) — j.w. |
| `sezon.ts: nowySezon` | `odrealnijNizsze(s, "sezon")`: spadkowicze z 2. Ligi, prawdziwi zawodnicy kupieni niżej, trenerzy z rynku |
| `data/trenerzy.ts` | rynek trenerów pamięta prawdziwych (`real`) — nie trafiają do klubów III ligi i niżej; w danych nie ma prawdziwych trenerów niższych lig |
| `ui/zapis.ts` (krok „osoby generowane”) | migracja starych karier |
