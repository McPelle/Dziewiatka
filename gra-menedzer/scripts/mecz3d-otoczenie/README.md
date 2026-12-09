# Otoczenie meczu 3D (`src/ui/three/otoczenieMeczu/`)

Wszystko, co dzieje się wokół boiska w meczu 3D, skalowane wg szczebla — od Ekstraklasy do klasy C.

| moduł | rola |
|---|---|
| `plan.ts` | `planOtoczeniaMeczu(wejście)` — czysty, deterministyczny plan: służby porządkowe (stewardzi przy imprezie masowej, ochrona, porządkowi z klubu), policja (tylko przy ryzyku / sektorze gości; klasa B — brak, najwyżej patrol przy derbach), fotoreporterzy (za bramkami; w klasie B działacz z telefonem), podający piłki (chłopcy + stojaki z piłkami w systemie wielu piłek, juniorzy, działacz w klasie B), rozgrzewka rezerwowych (ilu, od której minuty, gdzie: za bramką / przy linii / przy ławce, pachołki i trener przygotowania), tablica zmian (elektroniczna / ręczna / brak), ławka (własne kurtki w A–C), reguły trybun (fala, latarki, wychodzenie, barierka, siła reakcji). `miejscePodajacego`, `celRozgrzewki` — pozycje w scenie. |
| `rezyserTrybun.ts` | `nowyRezyserTrybun(plan, ziarno)` — reakcje publiki na mecz na żywo: kartki (gwizdy na sędziego przy kartce dla gospodarzy, radość przy kartce dla gości), rzuty karne, VAR i gole nieuznane, spalone, doliczony czas przy remisie, koniec meczu (wygrana — śpiew i oklaski, remis — oklaski, porażka — gwizdy albo oklaski za walkę), fala (tylko duże stadiony, w spokojnej fazie, przy prowadzeniu ≥ 2), latarki (wieczorem, duże obiekty, końcówka / ważny mecz), wychodzenie przy wysokiej porażce gospodarzy (próg i tempo wg szczebla, po końcowym gwizdku szybciej). Zwraca impulsy dla uniformów tłumu i zdarzenia dźwiękowe. `wymus(typ)` dla studia. |
| `lawka.ts` | `wierzchLawki(wierzch, plan, id, temp, barwy)` — nakładka na `generatorUbioru.wierzchRezerwowego`: w klasach A–C rezerwowi we własnych kurtkach (bez herbu, czasem w barwach), wcześniej ubrani. |
| `sceneria3d.ts` | three.js, instancje: `tablicaReczna` (kierownik z ręczną tabliczką numerów), `rekwizytyPrzyBoisku` (stojaki z piłkami, pachołki strefy rozgrzewki — 3 wywołania), `racaNaMurawie` (blask + dym), `aparatFoto` (teleobiektyw / telefon). |

Haki w `Mecz3D.tsx` (małe): plan po wyliczeniu szczebla, liczby i wygląd służb/policji/fotoreporterów/podających, kurtki na ławce,
strefa rozgrzewki, tabliczka ręczna przy zmianie, raca na murawie przy wizualu „pirotechnika” z tekstem o murawie, reżyser trybun
zamiast stałych reguł fali/latarek/wychodzenia, `__studio.otoczenie` (`stan()`, `wymus(typ)`).

Silnik (`engine/meczNaZywo.ts`): `przerwaRac` — raca na murawie (akcja kibiców z wizualem „pirotechnika” i opóźnieniem ≥ 7 min)
przerywa grę na dwie minuty (piłkarze przy linii środkowej, stewardzi gaszą race), czas doliczany jak dotąd z `opoznienie`;
kara dla klubu — jak dotąd z `kara` akcji (incydent „race” → generator dyscypliny).

## Uruchomienie

```bash
npx tsx scripts/mecz3d-otoczenie/tester.ts [--sezony 3] [--mecze 4]   # plan + reżyser na meczach na żywo: Ekstraklasa, III liga, klasa B
bash scripts/studio-grafiki/szybki.sh <katalog>                        # szybki build strony (przez build.lock)
node scripts/mecz3d-otoczenie/zrzuty.mjs --strona <katalog> --wyjscie <katalog> [--klatki]   # iPhone 390×844, DPR 2
```

Koszt: postacie otoczenia mają limit (tryb lekki ≤ 30 osób), dalekie służby przechodzą na sylwetki (jak dotąd), rekwizyty to
instancje (stojaki, piłki, pachołki: 3 wywołania), raca — 3 wywołania tylko w czasie palenia. Żaden nowy materiał nie dodaje
atrybutów wierzchołka (limit 16 na iOS).
