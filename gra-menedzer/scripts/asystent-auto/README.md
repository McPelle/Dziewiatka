# Asystent AUTO — testy i zrzuty

Generator: `src/engine/generatorTaktyki/` (README tamże: tryby, przydział ról, kontekst meczu, odprawa).

| polecenie | co sprawdza |
|---|---|
| `npx tsx scripts/asystent-auto/rola.ts [--ziarno 7] [--kluby 40]` | błąd gracza: pomocnik z dopasowaniem 135% w roli box-to-box ma ją dostać (formacje 4-2-3-1, 4-3-3, 4-4-2, 4-1-4-1, wszystkie szczeble) |
| `npx tsx scripts/asystent-auto/tester.ts [--ziarna 2026,7] [--porownaj] [--pokaz 1]` | pełne sezony Ekstraklasy, III ligi i klasy B samym „Dalej” z AUTO; przed każdym meczem 6 trybów: kompletność planu (XI, ławka, formacja, role i zadania, instrukcje, SFG, kapitan, plany, zmiany, odprawa), przepisy (młodzieżowiec, spoza UE, ławka, niedostępni, limit i okienka zmian, młodzieżowiec za młodzieżowca), plan UEFA, role = optimum pełnego przeszukania, różne tryby = różne pełne plany, rotacja świeższa niż auto, kartki przed hitem; `--porownaj` — orientacyjny wynik AUTO vs stary automat na tych ziarnach |
| `npx tsx scripts/asystent-auto/porownanie.ts [--n 12 \| --ziarna 1,2,…] [--ligi E,III,B] [--json plik]` | statystyka: pełne sezony AUTO i starego automatu (autoSklad w stałej formacji) na wielu ziarnach — średnie pkt/mecz, różnica w parach ± błąd standardowy (kod 1, gdy AUTO statystycznie gorsze w którejś lidze); diagnoza modelem silnika (generatorTaktyki/modelMeczu.ts): oczekiwane punkty planu AUTO, bez instrukcji, samej XI z formacją, starego automatu i planu AUTO z XI starego automatu, rozkład nastawień i formacji, Δsiła XI, Δkondycja. Pas ciężki (kilkadziesiąt sezonów) |
| `npx tsx scripts/asystent-auto/haki.ts [--ziarno 7]` | haki AUTO poza ligą (pas lekki, ~7 s): mecz na żywo — zaplanowane zmiany w zaplanowanych minutach przez `zmianaGracza` (limit, okienka, komentarz); puchar — `asystentMeczu` z rodzajem „puchar”, przepisy pucharu; reprezentacja — XI z jednym bramkarzem, ławka ≤ 12 z rezerwowym bramkarzem, odprawa |
| `node scripts/asystent-auto/zrzuty.mjs <build> <wyjście> [--android]` | zrzuty iPhone 390×844 (DPR 2): ekran składu z trybami, panel asystenta, odprawa każdego trybu, skład XI; `wynik.json` — błędy strony, ucięte teksty, małe cele dotyku |

Build do zrzutów: `flock <scratchpad>/build.lock bash scripts/studio-grafiki/szybki.sh <build>` (esbuild, kilka sekund).
