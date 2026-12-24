# Trener bramkarzy — rozwój bramkarzy osobno (MODEL GRY)

Wszystkie liczby poniżej to **MODEL GRY**, a nie dane zmierzone w polskich klubach. Kierunek efektu jest realny: bramkarz z własnym trenerem trenuje osobny blok (refleks, przedpole, gra nogami, 1 na 1) i rozwija się szybciej, a drużyna traci mniej goli. Literatura nie podaje jednak przelicznika „poziom trenera bramkarzy → punkty OVR / gole”. Wartości dobrano tak, żeby trener bramkarzy był odczuwalną, ale marginalną przewagą, dotyczącą **tylko bramkarzy**.

Efekt każdego klubu (także AI) liczy się **względem standardu jego szczebla**, czyli średniego poziomu trenera bramkarzy w klubach AI tej samej ligi (`rownowaga/index.ts: standardSztabu`). Klub ze standardowym trenerem ma mnożnik ≈ 1. Poziom klubu gracza = gwiazdki etatu (`Klub.sztab.bramkarzy`) + premia personelu (`s.personel.bonus`), maks. 5; cudzoziemiec bez polskiego działa słabiej (`sztab.ts: poziomBazowy`). Klub AI: `poziomSztabuKlubu` (cudzoziemiec z tłumaczem ×0,9).

## Łańcuch wpływu

| Efekt | Wzór | Gdzie |
|---|---|---|
| Rozwój treningowy BR (OVR) — każdy klub | `czynnikBR = max(0,85; 1 + (trenerBR − standard)·0,08·(szczebel ≥ 6 ? 0,5 : 1))`, tylko `z.poz === "BR"`; mnoży bazę tygodnia (wiek 0,18/0,10/0,04 × kalibracja × talent × akademia/minuty/baza/asystent) | `rownowaga/rozwoj.ts:86` (`mnoznikRozwojuKlubu`) → `sezon.ts:2144` (`rozwojTreningowy`) |
| … klub gracza (trening dzienny) | 65% przyrostu przez `rozwojTreningowy`, a 35% (`UDZIAL_CWICZEN`) proporcjonalnie do zysku kierowane w ćwiczone umiejętności — czynnik BR skaluje oba | `generatorTreningu/rozliczenie.ts:172–174` |
| … kluby AI | ten sam `rozwojTreningowy` co kolejkę (`sezon.ts:1870`) i w przygotowaniach (`rozwojPrzygotowanAI`, `sezon.ts:2169`), z własnym trenerem bramkarzy względem standardu | `sezon.ts` |
| Umiejętności bramkarskie (`ref`, `przed`, `reka`, `nogi`, `wybic`, `wyrz`, `jeden`, `kom`, `ekscen`, `chwyt`, `piast`) | blok „bramkarze” waży u BR ×2,5 (blok drużynowy ×0,25): rodziny `br_refleks` (ref 1,3, reka 0,7), `br_1v1` (jeden 1,3, ref 0,5), `br_przedpole` (przed 1,2, chwyt 1, kom 0,8), `br_nogi` (nogi 1,2, wybic 1, wyrz 0,8) | `generatorTreningu/rozliczenie.ts:46–55` (`celeZawodnika`), `cwiczenia.ts:288–305`, `plan.ts:187–192` |
| Blok bramkarski w planie | jest zawsze, gdy na zajęciach są bramkarze (`p.br > 0`); trener bramkarzy zmienia tylko opis („z trenerem bramkarzy”), nie minuty ani wagi | `plan.ts:188`, `plan.ts:287` (`trenerBr`) |
| Plan indywidualny na umiejętność BR (tylko gracz) | tempo × `(1 + 0,05·asystent + 0,10·trenerBR)` (bezwzględnie); limit planów +1, gdy trener bramkarzy > 0 | `generatorTreningu/indywidualne.ts:64–70`, `:21` (`limitPlanow`) |
| Obciążenie BR | bramkarz liczy tylko blok bramkarski + rozgrzewkę/SFG/wyciszenie (niezależnie od trenera) | `generatorTreningu/obciazenia.ts:55–62` (`obciazenieSesji`) |
| Gole tracone (mecz) | `f = 1 − (0,02·trenerBR + 0,008·analityk)`; mnożnik = f(klub) / f(standard) — **bez** połowy od szczebla 6 i bez granic | `rownowaga/index.ts:65–70` (`mnoznikObronySztabu`) → `mecz.ts:486–487, 758` |
| Umiejętności BR w meczu | `ref`, `jeden`, `reka`, `przed`, `chwyt` w obronie strzałów, sam na sam, karnych, wolnych | `meczNaZywo.ts:434–777, 1587–1605`, `silnikSymulacja/decyzje.ts:101, 147` |
| `modRozwojBR` | `trenerBR·0,08·(szczebel ≥ 6 ? 0,5 : 1)` — bezwzględnie, tylko klub gracza; **eksport nieużywany** w silniku (zastąpiony przez `rozwoj.ts:86`) | `sztab.ts` (`modRozwojBR`, ok. l. 321) |

Uwagi do modelu:
- W I lidze standard ≈ 3,06, więc wakat i trener poziomu 1 dają ten sam czynnik 0,85 (dolna granica). Różnica 0 → 5 to ×0,85 → ×1,16 (stosunek ×1,36) bazowego rozwoju bramkarza.
- Rozwój bazowy działa tylko do potencjału (`z.umiej < z.potencjal`), więc trener bramkarzy przyspiesza dojście do potencjału, a nie podnosi sufitu. U starszych (baza 0,04/tydz., spadek wiekowy) efekt jest mały.
- Gole tracone: 0 → 5 w I lidze to −10,3% (×1,06 → ×0,95).

## Pomiar (`scripts/audyt-szkolenia/rozwojBramkarzy.ts`)

Testy jednostkowe (U1–U5, `npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts`, 5/5 ✓): `modRozwojBR` 0/0,40/0,20 (szczebel ≥ 6 — połowa); czynnik BR ×0,85 → ×1,16, w polu stały; nachylenie 0,08 → 0,04 na poziom od szczebla 6; kluby AI ten sam wzór i niezależne od sztabu gracza; gole tracone −10,3%.

Przebieg wielosezonowy: ziarno 2026, ścieżka „krakow-i”, klub gracza w I lidze (Miedź Legnica), warianty trener bramkarzy 0 i 5 (`p.kraj = "Polska"`, `s.personel.bonus = {}`, wariant przywracany co dzień). Miara: roczna zmiana OVR i średniej 11 umiejętności bramkarskich zawodników, którzy cały rok byli w klubie, **klub gracza minus kluby AI tej samej ligi**; „efekt” = (wariant 5) − (wariant 0).

14 sezonów na wariant (2026–2039, klub gracza na szczeblach 1–3, po zwolnieniu przejmuje inny klub). Wartości w OVR (umiejętności) na rok:

| Wiek | BR gracz−AI, trener 0 | BR gracz−AI, trener 5 | **Efekt BR OVR** | **Efekt BR umiejętności bramkarskie** | Efekt w polu (OVR) | n BR gracza (0/5) |
|---|---|---|---|---|---|---|
| ≤21 | −0,17 | +0,76 | **+0,93** | **+0,72** | −0,16 | 9/14 |
| 22–25 | −0,15 | +0,41 | **+0,55** | **+0,55** | +0,21 | 6/4 |
| 26–30 | −0,03 | +0,67 | **+0,70** | **+0,69** | −0,17 | 7/2 |
| 31+ | +0,49 | +0,77 | **+0,28** | **+0,21** | +0,57 | 1/1 |
| wszyscy (ważone wg wieku) | | | **+0,77** | **+0,66** | −0,07 | 23/21 |

Gole tracone na mecz (informacyjnie, mała próba i różne wyniki drużyny): trener 0 — 1,11 przy średniej ligi 1,30; trener 5 — 0,97 przy średniej 1,26.

Kontrole porównania: ✓ S1 efekt BR dodatni (+0,77 OVR/rok), ✓ S2 w polu ≈ 0 (−0,07), ✓ S3 widełki 0 < Δ ≤ 3.

Interpretacja: wynik dla ≤21 (+0,93) zgadza się z modelem. Bazowy rozwój młodego bramkarza AI to około +2,4/rok, a ×1,36 daje około +0,85. W koszykach 26–30 i 31+ jest tylko 1–7 bramkarzy gracza, więc te liczby to głównie szum. Wynik dla 26–30 (+0,70) jest wyższy niż daje model (baza 0,04/tydz.), więc nie należy go odczytywać jako efektu. Klub gracza ma zwykle 2–4 bramkarzy, a część z nich odchodzi w trakcie roku, więc próba jest mała. Pewnym potwierdzeniem jest test jednostkowy U2, a przebieg potwierdza kierunek i rząd wielkości efektu.

Polecenia:

```
npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts                      # U1–U5
flock …/ciezkie.lock timeout 5000 npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts --br 0 --sezony 14 --json br0.json
flock …/ciezkie.lock timeout 5000 npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts --br 5 --sezony 14 --json br5.json
npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts --porownaj br0.json br5.json   # tabela + S1–S3
```

Jeden sezon trwa około 2 min (14 sezonów to około 28 min na wariant).
