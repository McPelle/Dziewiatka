# Karuzela trenerska — testery i zrzuty

Silnik: `src/engine/karuzelaTrenerska/` (README tam). Wszystko ciężkie uruchamiaj przez kolejkę:
`flock /tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/ciezkie.lock -c '…'`.

| polecenie | co sprawdza |
|---|---|
| `npx tsx scripts/trener-kariera/tester.ts [--ziarna 2026,7] [--szczeble 1,4,B] [--sezony 2] [--cicho]` | kilka sezonów na Ekstraklasie, III lidze i klasie B: porozumienie stron / rezygnacja / zwolnienie przez zarząd, okres bez pracy (plan tygodnia, kurs z własnych pieniędzy, staż, TV, kadra wojewódzka), oferta albo klub od agenta, zapowiedź odejścia z końcem sezonu; świat: trenerzy tymczasowi (licencje, 60 dni, „z tymczasowego na stałe”), różnorodność formacji AI, raport skauta. Kod 1 przy błędzie |
| `npx tsx scripts/trener-kariera/szybki.ts [--szczebel B] [--typ rezygnacja] [--tygodnie 4]` | mała próbka: kilkadziesiąt dni, rozstanie, kilka tygodni przerwy, nowy klub, skaut |
| `npx tsx scripts/trener-kariera/zapis.ts <katalog> [--poziom 4]` | zapisy `zatrudniony.json` i `bez_pracy.json` do zrzutów |
| `node scripts/trener-kariera/zrzuty.mjs <wyjście> --katalog <build szybki.sh> --zapisy <katalog>` | iPhone/Pixel, DPR 2: karta „Rozstanie z klubem”, Scouting → „Trener rywala”, panel „Trener bez klubu” strona po stronie + `pomiar.json` |

## Stan w repozytorium (łatka 1.19, punkt 38)

Testery przeniesione z kopii lokalnej (wcześniej tylko na dysku, bez gałęzi). Moduł silnika, który sprawdzają
(`src/engine/karuzelaTrenerska/` oraz haki w `dzien.ts` i panele UI), też był tylko lokalnie i **nie ma go jeszcze w gałęzi gry** —
do czasu jego dołączenia tester kończy się kodem 3 z komunikatem „LUKA”.
