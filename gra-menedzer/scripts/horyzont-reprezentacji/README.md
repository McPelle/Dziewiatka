# Tester długiego horyzontu rozgrywek reprezentacji

Kariera nie ma końca, więc rozgrywki reprezentacji też nie: katalog edycji (`generatorSwiataReprezentacji/stan.ts` — leniwie
dobudowywany), gospodarze (`gospodarzeTurniejow`), tożsamość edycji (`naszywkiReprezentacji/tozsamosc.ts`) i eliminacje
(`generatorSwiataReprezentacji/katalog.ts` + `eliminacje.ts`) muszą działać w roku 2200 tak samo jak w 2030.

```
npx tsx scripts/horyzont-reprezentacji/tester.ts                    # katalog i gospodarze do 2210 + świat 14 lat od startu i 4 lata od 2196
npx tsx scripts/horyzont-reprezentacji/tester.ts --bez-swiata       # tylko część strukturalna (~15 s)
npx tsx scripts/horyzont-reprezentacji/tester.ts --do 2300 --daleko 2290 --lataD 4
```

Sprawdza: (1) każda rodzina cykliczna ma edycję w każdym roku cyklu do horyzontu, każdy turniej finałowy ma eliminacje
(`Wpis.kw`, tworzone przed turniejem) albo zapisany powód ich braku (`Wpis.bezEl`: pełny skład CONMEBOL, turniej regionalny,
prawdziwe losowanie 2026/27), żadne eliminacje bez turnieju; (2) gospodarze każdego cyklu w każdym roku edycji, deterministyczni,
tożsamość edycji (logo, maskotki, hasło) unikalna w cyklu; (3) symulacja świata dzień po dniu — od startu gry i od roku
`--daleko`: zakończone eliminacje mają `awans` = liczba miejsc, uczestnicy turnieju = liczba miejsc i wszyscy z eliminacji
(albo gospodarze), turniej nie powstaje przed końcem eliminacji, rozmiar zapisu i czas dnia nie rosną z rokiem kariery.
