# Generator meczów i akcji — tester

Moduł: `src/engine/generatorAkcji/` (los, profil szczebla, trenerzy AI z DNA, budowa akcji, stałe fragmenty,
sytuacje sporne z VAR tylko w Ekstraklasie i 1. Lidze, błędy bramkarzy, kody akcji meczów tła).

```bash
cd gra-menedzer
npx tsx scripts/akcje/tester.ts                                  # Ekstraklasa, III liga, A klasa, klasa C
npx tsx scripts/akcje/tester.ts --poziom 1,7 --mecze 40 --pokaz 2 --ziarno 7
```

| opcja | znaczenie | domyślnie |
|---|---|---|
| `--poziom` | szczeble (1 = Ekstraklasa … 9 = klasa C), lista po przecinku | 1,4,7,9 |
| `--mecze` | mecze na żywo na szczebel (statystyki różnorodności) | 30 |
| `--pokaz` | ile pełnych relacji wypisać na szczebel | 1 |
| `--ziarno` | ziarno `Math.random` silnika (powtarzalny przebieg) | brak |

Tester wypisuje: trenerów AI (DNA → styl, temperament, ryzyko, minuty reakcji), relacje meczów na żywo (opisy budowy akcji
🔁, sytuacje sporne 🤔/📺, karne, stałe fragmenty, reakcje trenerów 📋), rozkład rodzajów budowy akcji na szczeblu,
odsetek goli po błędzie bramkarza, różnorodność opisów oraz opisy goli meczów tła (kod w zapisie → pełny opis).
Kontrole: brak VAR poniżej 1. Ligi, determinizm opisów.
Kontrola: każdy gol meczu na żywo ma kod akcji (`ScenGol.akcja` → `meczZeScenariusza` → `Zdarzenie.akcja`).

Kod akcji (`generatorAkcji/tla.ts`): `budowa[~s|~g|~d][@asystentId][!b]`, `rozny:wariant[@id]`, `wolny:wariant[!b]`, `karny:wariant`
(`~s` sam na sam, `~g` główka, `~d` z dystansu, `!b` błąd bramkarza). Na żywo kod tworzy `kodAkcjiNaZywo`, czyta go `czytajKod`.
Transmisja (`generatorTransmisji/komentarz.ts`) bierze z kodu rodzaj gola i budowę akcji (frazy `BUDOWA_GOLA`, `JAK_BUDOWA`,
`BLAD_BRAMKARZA_GOL`), a z linii „🔁” (pole `Komentarz.akcja`) — krótkie zapowiedzi groźnych akcji (`BUDOWA_AKCJI`).

Zasada: generator NIE używa `Math.random` — ma własny losownik z ziarna (mecz, minuta, wynik, zawodnik), więc nie
zmienia przebiegu symulacji. Statystyki sprawdza laboratorium: `npx tsx scripts/laboratorium/symuluj.ts`.
