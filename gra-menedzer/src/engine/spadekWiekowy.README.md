# Spadek formy z wiekiem — `spadekWiekowy.ts` (MODEL GRY)

Status: **model gry**, nie przepis i nie wynik jednego badania. Audyt 2.1.20 (`scripts/audyt-szkolenia/sezony10.ts`,
10 sezonów świata) daje średnią roczną zmianę OVR:

| wiek | zmiana OVR / rok |
|---|---|
| 16–21 | +2,76 |
| 22–25 | +0,91 |
| 26–30 | +0,17 |
| 31–33 | −0,47 |
| 34+ | −0,52 |

## Reguła

- Tabela `KALIBRACJA.spadekWiekowyProc`: od 29 lat 1% OVR na rok, od 31 lat 2%, od 33 lat 3%, od 36 lat 3,5%, od 39 lat 4%,
  od 42 lat 4,5%, od 46 lat 5,5%. Spadek jest **względny** (procent bieżącego OVR), z losowym rozrzutem 60–140%.
- Bramkarze starzeją się o 3 lata później (`OPOZNIENIE_BR`) i wolniej (×0,7). Cecha „profesjonalista” daje ×0,6.
- Jedna reguła dla klubu gracza, klubów AI, wolnych zawodników i postaci kariery zawodnika (`sezon.ts: nowySezon`).

## MODEL krzywej wieku (sesja 5, `scripts/audyt-szkolenia/krzyweWieku.ts`)

Kształt docelowy (MODEL, nie liczby z jednego badania): zawodnicy z pola rosną do ok. 26 lat, plateau 26–29 (zmiana ≈ 0),
regres od ok. 30 lat rosnący z wiekiem; bramkarze — plateau do ok. 32–33 lat i łagodniejszy regres.
Szczyt w testerze = środek plateau krzywej kohorty (suma rocznych zmian od 18 lat; plateau = w granicy 0,5 OVR od maksimum).

Pomiar: 10 sezonów świata, ziarno 2026, ok. 22 500 zawodniko-sezonów (ci sami zawodnicy na starcie i po roku).
Wiek = wiek na starcie sezonu; Δ = zmiana OVR przez sezon i przełom (rozwój treningowy + spadek wiekowy).

| rocznik | pole przed | pole po | BR przed | BR po |
|---|---|---|---|---|
| ≤21 | +2,81 | +2,83 | +2,19 | +2,30 |
| 22–23 | +1,33 | +1,33 | +1,27 | +1,31 |
| 24–25 | +0,56 | +0,57 | +0,55 | +0,60 |
| 26–27 | +0,37 | +0,38 | +0,38 | +0,36 |
| 28–29 | +0,02 | −0,05 | +0,27 | +0,30 |
| 30–31 | −0,08 | −0,45 | −0,03 | +0,03 |
| 32–33 | −0,83 | −0,77 | −0,03 | −0,15 |
| 34–35 | −0,61 | −0,56 | −0,47 | −0,17 |
| 36+ | −0,53 | −0,50 | −0,24 | −0,15 |
| **szczyt kohorty** | **29,5 l.** (plateau 27–32) | **28,5 l.** (plateau 27–30) | 31,5 l. (29–34) | **32 l.** (29–35) |

Przed korektą (spadek od 30 lat 1,2%, BR o 2 lata później) plateau pola ciągnęło się do 32 lat (30–31: −0,08 OVR/rok),
bo rozwój treningowy do potencjału równoważył słaby spadek. Korekta: spadek od 29 lat (1%) i mocniejszy od 31 (2%),
bramkarze o 3 lata później. Od 33 lat tabela bez zmian. Kontrole testera: szczyt pola 26–29 ✓, BR ≥ pole + 2 ✓,
regres pola 30–33 −0,59 OVR/rok ✓ (norma −2,0…−0,1), BR 30–33 −0,05 ✓, 0 przypadków ponad potencjał ✓.
- Rozkład na umiejętności robi `umiejetnosci.rozwinDetale`: szybkość i siła tracą najwięcej, technika i bramkarstwo
  mało, czytanie gry i doświadczenie mogą rosnąć.

## Dlaczego 34+ traci w punktach niewiele więcej niż 31–33

Procent spadku rośnie z wiekiem (3% → 3,5% → 4%). Starsi zawodnicy grają jednak średnio w niższych ligach, przy niższym
OVR, więc ten sam procent daje mniej punktów. Model celowo pozwala 38–40-latkom grać w IV lidze i niżej, tak jak w
realiach niższych lig.

## Źródła jakościowe (kierunek się zgadza, liczb OVR na rok nie podają)

- [Oterhals i in., Frontiers in Psychology 2021](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.661523/full):
  nominacje do nagród jako miara szczytu — ogółem ok. 27–28 lat, wg pozycji 26–31; średni wiek nominacji: bramkarze 29,6,
  obrońcy 27,8, pomocnicy 26,5, napastnicy 26,0.
- [Kalén i in., Frontiers in Psychology 2019 (Liga Mistrzów)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6360147/): bramkarze
  i środkowi obrońcy utrzymują szczyt do ok. 31 lat; przytacza Dendir (2016): szczyt napastnika 25, obrońcy 27, pomocnika 25–27.
- [CIES Football Observatory, raport miesięczny nr 32](https://football-observatory.com/IMG/sites/mr/mr32/en/): bramkarze
  najstarsi (ok. 1,5 roku starsi od napastników), optymalny średni wiek kadry 26–27 lat (wiek kadr, nie krzywa formy).
- Luka: analiza ESPN o krzywych wieku wg pozycji — strona nie zwróciła treści do automatycznego odczytu.

- [The Aging Curve: How Age Affects Physical Performance in Elite Football](https://pmc.ncbi.nlm.nih.gov/articles/PMC12551122/):
  liga brazylijska 2020–2024 (GPS). Szczyt szybkości ok. 25,7 roku, wytrzymałości ok. 24,8, eksplozywności ok. 26.
  Po 32. roku życia spada praca o wysokiej intensywności i eksplozywna, a wytrzymałość jest względnie stabilna.
- [Scientific Reports, lipiec 2024 (Chinese Super League)](https://doaj.org/article/2d9d7821a01b465d8009309e63052c73):
  wskaźniki fizyczne spadają od wczesnych lat 20., stabilizują się na krótko, po 30. roku życia spadają dalej. Techniczne
  rosną do późnych lat 20. i wczesnych 30.
- [Peak age in Swedish football (liu.se)](https://www.ida.liu.se/~nikca89/papers/isace24.pdf): szczyt w wieku 25–27 lat.
  Napastnicy i pomocnicy tracą najszybciej, obrońcy i bramkarze wolno i długo.

Wniosek: krzywa gry (szczyt 26–30, spadek od 31, wolniej u bramkarzy, fizyczne szybciej niż techniczne) jest zgodna
z kierunkiem badań. Liczbowego, mocniejszego tempa po 34. roku życia źródła nie podają, więc tabela zostaje bez zmian.
