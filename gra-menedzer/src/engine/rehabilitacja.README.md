# Rehabilitacja z decyzjami (P56, 2.1.20) — `rehabilitacja.ts`

KROK 0 — źródła: brak przepisu; MODEL GRY bez nowych liczb (wartości z istniejącego silnika):
* szybszy powrót (urazy lżejsze) / leczenie zachowawcze (ciężkie): powrót w dniu etapu „pełny trening z drużyną” (`urazy.ts`:
  `pelny` = 85% przerwy); ryzyko nawrotu w tym samym 21-dniowym oknie (`ryzykoNawrotu`) × (1 + skrócone dni / 21);
* pełna rehabilitacja / operacja: pełny czas przerwy (jak dotąd);
* konsultacja u specjalisty (raz na uraz): −4,5% pozostałej przerwy (= jeden poziom fizjoterapeuty w `losujUraz`), koszt = wyjazd
  jak wyjazd skauta na mecz rywala (`skauting.ts: analizaRywala`); księga „sztab”.
Decyduje menedżer (własny zawodnik) albo zawodnik-gracz z lekarzem klubu (kariera zawodnika); kluby AI — pełna rehabilitacja.
Pola: `Uraz.decyzja`, `Uraz.spec`, `Zawodnik.skrotRehab` (stare zapisy bez pól). UI: `ui/szatnia/BlokRehabilitacji.tsx`. Parytet 130.

## Sztab medyczny a długość przerwy (MODEL GRY, audyt 2.1.20: `scripts/audyt-szkolenia/odnowa.ts`)

Bez przepisu i bez badania o liczbowym efekcie poziomu fizjoterapeuty. Wartości pochodzą z istniejącego silnika.

- **Przerwa** (`urazy.ts: losujUraz`, tylko klub gracza): dni × (1 − 0,045 × poziom fizjoterapii − 0,015 × poziom bazy
  treningowej), minimum 2 dni.
- **Poziom fizjoterapii** = etat `fizjo` (1–5) + premia pełnego personelu (`generatorSztabu/wplyw.ts: premieEtatow`), maks. 5.
  Premię dają: drugi fizjoterapeuta ×1, lekarz ×0,7 (×0,9 z zadaniem „powroty”), ortopeda ×0,4, masażysta ×0,45, dietetyk ×0,3,
  kucharz ×0,12, trener motoryczny z zadaniem „rehab” ×0,3, „złota ręka” +1; razem × 0,2, maks. +2.
- **Nawrót** (`ryzykoNawrotu`): przez 21 dni po powrocie mnożnik ryzyka 1 + (1,2 − 0,15 × poziom fizjoterapii) × (1 − dni / 21).
- **Kluby AI:** przerwy bez sztabu gracza (stała odniesienia: fizjo 2 przy nawrocie).

Wynik audytu (400 losowań, te same ziarna):

| poziom fizjoterapii | średnia przerwa |
|---|---|
| 0 | 25,7 dnia |
| 1 | 24,5 dnia |
| 2 | 23,4 dnia |
| 3 | 22,2 dnia |
| 4 | 21,1 dnia |
| 5 | 19,9 dnia (−22,5%) |

Mnożnik nawrotu 5 dni po powrocie: 1,91 przy fizjo 0, 1,57 przy 3, 1,34 przy 5.
