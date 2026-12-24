# Audyt szkolenia, akademii i sztabu — 2.1.20 (sesja 5)

Stan na 24.12.2026, gałąź `claude/sesja5-postac` po scaleniu `claude/zrodla-gry` (2.1.18). Ziarno 2026, ścieżka Kraków I.
Skrypty: `scripts/audyt-szkolenia/{sezony10,akademia,sztab}.ts` (uruchamiać pod `flock`, sezony10 ok. 25 min).

## 1. Trening i rozwój — 10 sezonów całego świata (`sezony10.ts`)

Pomiar: rok zawodnika to sezon plus przełom (`nowySezon`: starzenie, wiek +1). Porównywani są ci sami zawodnicy na starcie
i po roku. Wynik: 22 829 zawodniko-sezonów.

| kontrola | wynik | szczegóły |
|---|---|---|
| A1 katalog treningu = karta zawodnika | ✓ | 58 celów: 57 umiejętności z karty i podatność; brak luk i nadmiarów |
| A2 trening 1:1 | ✓ | `rozwinCel(k)` zmienia tylko umiejętność k, dla wszystkich 57 |
| B zakres | ✓ | 0 wartości poza 1–99 (słabsza noga 1–5), OVR i potencjał 1–100, przez 10 sezonów |
| C1 rozwój młodych | ✓ | 16–21: +2,76 / rok; 22–25: +0,91 |
| C2 szczyt 26–30 | ✓ | +0,17 / rok |
| C3 spadek od 31 | ✓ | 31–33: −0,47; 34+: −0,52 |
| D sufit potencjału | ✓ | 0 przypadków OVR > potencjał (+0,5) |

Poprawki: nie były potrzebne. Uwaga: spadek 34+ (−0,52) jest tylko trochę mocniejszy niż w wieku 31–33 (−0,47).
W realiach starsi zawodnicy tracą szybciej (szybkość, wytrzymałość). To kandydat do kalibracji, nie błąd.

## 2. Akademia (`akademia.ts`, 3 sezony, klub III ligi)

| kontrola | wynik | szczegóły |
|---|---|---|
| E1 przyrost co sezon, limit 30 | ✓ | nabór 6 / 6 / 3, skład 17 → 15 → 11 |
| E2 kategorie PZPN | ✓ | junior starszy A (U-19) ≤ 19 l., młodszy B (U-17) ≤ 17 l.; nikt ponad wiek juniora |
| E3 zwolnieni znikają | ✓ | `zwolnijJuniora` usuwa ze świata; absolwenci bez kontraktu bez wiszących wpisów |
| E4 ekwiwalent za wyszkolenie | ✓ | uchwała PZPN V/88 (t.j. 29.04.2021): 7 przypadków, np. 21 l. → Ekstraklasa 111 000 zł |

Uwagi:
- Akademia gracza, który nie podejmuje decyzji, się kurczy: odchodzi więcej osób, niż przychodzi w naborze. To trend
  do obejrzenia przy balansie naboru (`juniorzy.ts`: `naborUlicy`, `akademia/mnoznikNaboru`), nie błąd reguł.
- PZPN zmienił uchwałę statusową uchwałą III/42 z 31.03.2025 (od 1.07.2025), a uchwała VII/104 z 30.07.2024
  (łączenie piłki nożnej i futsalu) mówi, że ekwiwalent za okres łączenia należy się tylko klubowi macierzystemu. Tabeli kwot
  po zmianach nie odczytano. VII/104 dotyczy hali (sesja 3).

## 3. Sztab — licencje trenera (`sztab.ts`)

| kontrola | wynik | szczegóły |
|---|---|---|
| L1 licencja wg szczebla | ✓ | Ekstraklasa i I liga UEFA Pro, II i III liga A, IV liga, V liga i okręgówka B, klasy A–C C; monotonicznie |
| L2 I liga P.21 | ✓ | komunikat z terminem 10 dni, w terminie bez kary, po terminie 12 000 zł za mecz |
| L3 figurant | ✓ | asystent z licencją wpisany jako trener — bez kary |
| L4 niższe ligi | ✓ | bez prawa zapisu na kurs — prowadzenie warunkowe z komunikatem; z prawem zapisu — kara co 4. kolejkę |

Luka źródłowa: podręczniki licencyjne Ekstraklasy 2026/27 i II ligi 2025/26 („i następne”) są na pzpn.pl, ale serwer
zwraca 403 automatycznym pobraniom. Wartości dla Ekstraklasy, II i III ligi zostają według uchwał przytoczonych w
`licencje.ts`. Do sprawdzenia ręcznie (kryteria P.08/P.09): czy II i III liga wymagają UEFA A od pierwszego trenera i jaki
jest wymóg dla asystenta i trenerów juniorów.

## Dla sesji 3 (hala, plaża) — wspólne funkcje 11 × 11

- jednostka treningu i rozwój: `engine/generatorTreningu/katalogUm.ts` (`KATALOG`, `rozwinCel`, `fokusDotyczy`),
  `engine/trening.ts` (`treningGracza`, `mnoznikFokus`), `engine/generatorTreningu/indywidualne.ts` (`ustawPlanIndywidualny`, `indywidualneDnia`);
- licencje sztabu: `engine/licencje.ts` (`wymaganaLicencja`, `tydzienLicencji`), `engine/uprawnieniaTrenera.ts` (`wystarcza`, `terminP21`);
- akademia i juniorzy: `engine/juniorzy.ts` (`naborUlicy`, `rozwojJuniorow`, `juniorzyNowySezon`, `zwolnijJuniora`, `eligibleJun`),
  `engine/akademia/umowy.ts` (`podpiszUmoweSzkoleniowa`, `podpiszPierwszyKontrakt`), ekwiwalent `engine/sezon.ts: ekwiwalentPZPN`.
