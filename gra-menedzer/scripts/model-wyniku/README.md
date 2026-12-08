# Model wyniku meczu — symulator sezonów (`scripts/model-wyniku/`)

Jeden model wyniku dla **szybkiej symulacji kolejki** (`mecz.ts → zagrajMecz`) i **meczu na żywo / 3D**
(`meczNaZywo.ts → tempoGoli → krokMinuty`; mecze tła w trybie „liga”/„wszystko” i obraz 3D idą tą samą drogą).
Kod modelu: `src/engine/modelWyniku/` (`index.ts` — parametry i funkcje, `relacja.ts` — komentarz na żywo).

## Co jest w modelu

| element | gdzie | opis |
|---|---|---|
| xG z siły | `xgSil` | `baza · exp(nachylenie · przewaga)`, przewaga z **malejącymi przychodami**: `S·tanh(d/S) + ogon·(d − S·tanh(d/S))` — dominator szczebla strzela ~3 gole na mecz zamiast 5–8; w pucharze z dużą różnicą klas słaby „ogon” nadal pozwala na wysokie wyniki |
| atut boiska | `atutSzczebla` × `derby.atutBoiska` (frekwencja) × 0,92 gościa | ~0,3 gola przewagi gospodarza, nieco więcej w niższych ligach |
| stan gry | `stanGry`, `przebiegGoli` | minuta po minucie: prowadzący AI zwalnia, rotuje, „szanuje rywala” (1:0 ×0,93 … 4+ ×0,52), przegrywający jednym golem ryzykuje (×1,16 po godzinie), przegrywający wysoko się poddaje; kontry prowadzącego w końcówce; drużyna gracza — wg własnej taktyki (planNaWynik), działa tylko rozluźnienie przy 3+ |
| dzień konia | `kontekstMeczu` | log-normalny los drużyny na mecz (σ 0,10 Ekstraklasa … 0,17 klasa C) |
| motywacja | `motywacjaTabeli` | od ~60% sezonu: walka o awans / utrzymanie ×1,05, „wakacje” w środku tabeli ×0,94 (×0,90 w ostatnich kolejkach), mecz z liderem ×1,04 |
| autobus | `kontekstMeczu` | przy dużej różnicy sił słabszy cofa się — mniej goli w obu kierunkach |
| derby / puchar | `kontekstMeczu` | derby ×1,04 obu stronom; w pucharze słabszy gospodarz „gra mecz życia”, parametry ze średniego szczebla obu drużyn |
| forma, morale, kondycja, zmęczenie, rotacja | `mecz.efektywna`, `autoSklad`, `sezon.autoSkladAI` | przez siłę składu |
| pogoda, murawa, sędzia, kartki, karne, słupki, błędy bramkarza | istniejące moduły | bez zmian (generatorPogody, realizmMeczu, murawa, generatorSedziow, krokMinuty) |
| mecz przerwany | `przerwanieMeczu` (hak w `sezon.ts`, mecze tła) | z winy drużyny → walkower 3:0, chyba że wynik z boiska korzystniejszy dla niewinnej (Regulamin Dyscyplinarny PZPN); częściej w niższych klasach |
| walkowery klas A–C | `generatorAwansowSpadkow/wydarzenia.ts → poKolejceLigi` | istniejący generator (symulator go woła) |
| mecz na żywo | `NA_ZYWO` | łagodniejsze nachylenie (w akcji działa jeszcze wykończenie vs bramkarz) i korekta średniej per szczebel — zmierzone tym symulatorem |
| relacja | `relacja.ts → komentarzModelu` | komentarz: mecz o awans / utrzymanie / „wakacje”, mecz z liderem, autobus, dzień konia / słabszy dzień (gdy widać to w wyniku) |

## Symulator

```bash
cd gra-menedzer
npx tsx scripts/model-wyniku/symulator.ts --sezony 50 --model szybki            # 50 sezonów, wszystkie szczeble (~5 min)
npx tsx scripts/model-wyniku/symulator.ts --sezony 6 --model zywy                # silnik meczu na żywo / 3D (~30 ms/mecz)
npx tsx scripts/model-wyniku/symulator.ts --sezony 50 --model oba --zywe-sezony 6
npx tsx scripts/model-wyniku/symulator.ts --poziomy 1,5,9 --param '{"5":{"nachylenie":0.12}}'   # próba parametrów
```

Każdy sezon: nowy świat (`nowaGra`, ziarno `--ziarno`·1000 + sezon), pełne terminarze 9 szczebli (mecz i rewanż), składy
i nastawienie AI jak w `sezon.ts`, atut z frekwencji (`atutBoiska`), derby (`jestDerby`), wyniki zapisywane w `liga.wyniki`
(motywacja z tabeli działa jak w grze), po kolejce `poKolejceLigi` (walkowery klas A–C), `przerwanieMeczu`.
Scenariusz **dominatora**: w IV lidze jeden klub podniesiony do średniej ligi + `--dominator` OVR (domyślnie 10 — przypadek
„Zenit Łęczyce”). Raport: gole/mecz, W/R/P gospodarzy, 0:0, 5+ goli, różnica 4+, wyniki dwucyfrowe, mistrz (pkt/mecz, max,
gole zdobyte/stracone), ostatni, najczęstsze wyniki, walkowery; ✓/▲/▼ względem norm (`normy.ts`, realne ligi polskie).

Inne testery, które warto puścić po zmianach modelu: `npx tsx scripts/silnik-symulacja/tester.ts porownaj`,
`npx tsx scripts/sztab/determinizm.ts`, `npx tsx scripts/testy-gry/uruchom.ts --szybko`, laboratorium (`scripts/laboratorium/symuluj.ts`).
