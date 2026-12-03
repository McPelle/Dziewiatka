# Spójność statystyk sezonu (mecze, gole, asysty, czyste konta)

Tester symuluje 1–2 sezony całego świata gry (Ekstraklasa → klasa B, zespoły rezerw, wypożyczeni, juniorzy, transfery
w trakcie sezonu). Sprawdza, czy tabelki sezonowe zawodników zgadzają się z meczami, które naprawdę rozegrali.

```
npx tsx scripts/statystyki/tester.ts                      # region 0, 2 sezony
npx tsx scripts/statystyki/tester.ts --sezony=1 --regiony=24,56,104,128,152,184
npx tsx scripts/statystyki/tester.ts --wszystkie-regiony --sezony=1   # 192 ścieżki, długo (ok. 15 s na sezon)
```

## Wzorzec

Każdy mecz symulacji szybkiej zgłasza się do `obserwatorzyMeczu` (`src/engine/mecz.ts`). W grze ta lista jest pusta.
Zgłoszenie zawiera wynik, zdarzenia (gole i gole samobójcze) i listę wszystkich, którzy zagrali (wyjściowa XI
i wchodzący z ławki). Na tej podstawie tester liczy, co powinno przybyć każdemu zawodnikowi danego dnia. Potem porównuje
to z przyrostem jego statystyk.

## Model statystyk

- `mecze`, `gole`, `asysty`, `czysteKonta` to występy w zespole zawodnika (`klubId`). Dzięki temu ich liczba nie
  przekracza liczby meczów drużyny w lidze, pucharach i barażach.
- `meczeRezerwy` i `goleRezerwy` to gra w innym zespole tego samego klubu (I↔II↔III, uchwała PZPN IX/140).
  Asysty i czyste konta w innym zespole nie trafiają do tabelki zespołu zawodnika.
  - Na koniec sezonu i przy transferze `naliczSezonDoKariery` rozdziela dorobek. Mecze w zespole rezerw idą do rubryki
    `rez`, a mecze w pierwszym zespole do etapu kariery (reguła R5, `generatorKarier/sciezka.ts`).
- Kto zagrał w kolejce w jednym zespole klubu, nie zagra w niej w drugim. Dotyczy to także rezerwowych wprowadzonych
  z ławki (zasada 48 h).

## Kody naruszeń

| kod | co znaczy |
|---|---|
| M1 | wynik ≠ liczba goli + samobójczych w meczu |
| M2 | strzelec, który w meczu nie grał |
| M3 | gol zaliczony zawodnikowi innego klubu |
| D1 / D2 / D3 | gol / asysta / czyste konto bez występu (czyste konto tylko bramkarz, który grał) |
| D4 | przyrost występów ≠ liczba meczów, w których zagrał |
| D5 | suma goli zawodników klubu ≠ gole klubu bez samobójczych (dzień) |
| D6 | przyrost goli ≠ gole strzelone |
| S1 | na koniec sezonu: gole > 0 przy 0 występów |
| S2 | występy > mecze drużyny |
| S3 | czyste konta > mecze albo u nie-bramkarza |
| S4 | gole/mecz ponad rekordowy zakres szczebla (twardo: >1,3 na szczeblu 1–3, >2,0 na 4–6, >3,0 na 7–9; miękko — uwaga) |
| S5 | udział goli samobójczych poza 0,5–5% |

Dzień transferu, wypożyczenia albo odejścia zawodnika jest pomijany. Tabelka sezonu startuje wtedy od zera w nowym
klubie, a dorobek przechodzi do kariery.
