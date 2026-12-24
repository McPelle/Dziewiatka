# Trener przygotowania fizycznego i analityk — wpływ na kondycję i taktykę (MODEL GRY)

Wszystkie liczby poniżej to **MODEL GRY**, a nie dane zmierzone w polskich klubach. Publikacje sportowe opisują kierunek efektu: lepsze planowanie obciążeń daje mniej zmęczenia i urazów, a analiza wideo daje przewagę w przygotowaniu do rywala. Nie podają jednak przelicznika „poziom specjalisty → punkty kondycji / gole”. Wartości dobrano tak, żeby specjalista był odczuwalną, ale marginalną przewagą. Specjalista nie może zastąpić siły składu.

Efekt każdego klubu (także AI) liczony jest **względem standardu jego szczebla**, czyli średniego poziomu specjalisty w klubach AI tej samej ligi (`rownowaga/index.ts: standardSztabu`). Klub ze standardowym sztabem ma mnożnik ≈ 1, więc kalibracja meczów AI się nie zmienia. Poziom = gwiazdki etatu (`Klub.sztab`) + premia personelu (`wplyw.ts: premieEtatow`, np. drugi trener przygotowania, dietetyk, zadanie „obciążenia”), maks. 5.

## Trener przygotowania fizycznego (`kondycja`)

| Efekt | Wzór | Gdzie |
|---|---|---|
| Zmęczenie w meczu | `f = 1 − 0,07·kond − 0,02·fizjo`; mnożnik = f(klub) / f(standard), **najwyżej 1,04** | `mnoznikZmeczeniaSztabu` → `zmeczenieMeczu.ts` (symulacja i mecz na żywo) |
| Regeneracja tygodniowa | `2·(kond − standard) + 1,5·(fizjo − standard)` pkt, **najmniej −1** | `regeneracjaSztabu` → `sezon.ts` |
| Ryzyko urazu w meczu (AI) | `1 − 0,06·fizjo − 0,02·kond` względem standardu, 0,8–1,25 | `mnoznikUrazowSztabuAI` |
| Monitoring obciążeń | szczebel ≤ 2: GPS zawsze; 3: GPS z trenerem przygotowania albo analitykiem; 4–5: pulsometry od poziomu 2; 6+: RPE od 1, pulsometry od 3 | `poziomMonitoringu` (obciazenia.ts) |
| Treningi indywidualne | +1 miejsce od poziomu 3 | `limitIndywidualnych` (trening.ts) |
| Plan treningu | blok prewencji urazów w półzawodowstwie (MD−4 i dalej), opis kondycyjnego w planie | `generatorTreningu/plan.ts` |

Limity: bez limitu wakat trenera przygotowania spychałby kondycję kadry w dół co kolejkę, bo tydzień regeneracji (18 pkt) ledwo równoważy mecz. Dlatego słabszy sztab traci najwyżej 4% zmęczenia i 1 pkt regeneracji. Lepszy sztab daje pełny zysk, bo to decyzja gracza o zatrudnieniu.

## Analityk (`analityk`)

| Efekt | Wzór | Gdzie |
|---|---|---|
| Skuteczność ataku | `(1 + 0,012·an) / (1 + 0,012·standard)` (×raport skauta o rywalu) | `mnoznikAnalityka` → `mecz.ts: anBoostKlubu` |
| Gole tracone | `f = 1 − (0,02·trenerBramkarzy·(szczebel ≥ 6 ? 0,5 : 1) + 0,008·an)` względem standardu | `mnoznikObronySztabu` |
| Analiza rywala | bramkarz i wykonawcy SFG najbliższego rywala tylko ze skautem albo analitykiem | `przedmeczowe.ts: analizaRywalaSfg` |
| Monitoring | na szczeblu 3 analityk daje GPS jak trener przygotowania | `poziomMonitoringu` |
| Skauting | wkład do dokładności raportów i ich liczby | `skauting.ts` |

## Pomiar (`scripts/audyt-szkolenia/kondycjaAnalityk.ts`, 9/9 ✓)

Polonia Warszawa (I liga), standard szczebla: przygotowanie 3,12, analityk 3,24.

- Zmęczenie meczowe: wakat ×1,04 (limit), poziom 3 ×1,00, poziom 5 ×0,80. Średni spadek kondycji w meczu 17,2 → 13,3 pkt.
- Regeneracja: wakat −1,0, poziom 4 +2,5, poziom 5 +4,5 pkt/tydz.
- Monitoring (poziomy 0–5): szczebel 4: 1/1/2/2/2/2, szczebel 7: 0/1/1/2/2/2, Ekstraklasa zawsze GPS.
- Analityk 0 → 5: atak +6,0%, gole tracone −4,1%; klub AI na standardzie ×0,997.
- Kluby AI niezależne od sztabu gracza.

Poniżej standardu (poziomy 0–2 w I lidze) mnożnik zmęczenia stoi na limicie 1,04. Różnica między wakatem a poziomem 2 jest więc zerowa. To świadome uproszczenie: kara za brak specjalisty jest stała, a zysk zaczyna się od standardu ligi.
