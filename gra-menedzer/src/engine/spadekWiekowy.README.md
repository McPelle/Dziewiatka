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

- Tabela `KALIBRACJA.spadekWiekowyProc`: od 30 lat 1,2% OVR na rok, od 33 lat 3%, od 36 lat 3,5%, od 39 lat 4%, od 42 lat 4,5%,
  od 46 lat 5,5%. Spadek jest **względny** (procent bieżącego OVR), z losowym rozrzutem 60–140%.
- Bramkarze starzeją się o 2 lata później i wolniej (×0,7). Cecha „profesjonalista” daje ×0,6.
- Rozkład na umiejętności robi `umiejetnosci.rozwinDetale`: szybkość i siła tracą najwięcej, technika i bramkarstwo
  mało, czytanie gry i doświadczenie mogą rosnąć.

## Dlaczego 34+ traci w punktach niewiele więcej niż 31–33

Procent spadku rośnie z wiekiem (3% → 3,5% → 4%). Starsi zawodnicy grają jednak średnio w niższych ligach, przy niższym
OVR, więc ten sam procent daje mniej punktów. Model celowo pozwala 38–40-latkom grać w IV lidze i niżej, tak jak w
realiach niższych lig.

## Źródła jakościowe (kierunek się zgadza, liczb na rok nie podają)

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
