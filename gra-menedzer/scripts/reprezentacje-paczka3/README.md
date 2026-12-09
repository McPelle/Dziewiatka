# Paczka 3 — reprezentacje (testy i zrzuty)

Sprawdza zaległe prośby gracza o reprezentacje (#57, #809–814, #887–889, #1125) na żywym stanie gry.

## Tester

```
npx tsx scripts/reprezentacje-paczka3/tester.ts [--lata 3]
```

1. **Stroje**: każda z 211 federacji i każda kategoria ma 3 komplety z pola i 3 bramkarskie. Komplety dobrane przez grę
   (rezerwowy z barw flagi, komplet kadry A dobrany do młodzieżówki) muszą się odróżniać (prawidło 4). Generator reprezentacji
   (mecze Polski) dostaje trzeci komplet każdego rywala.
2. **Wiek**: kategorie młodzieżowe wg konfederacji i rocznika (UEFA: U-17/U-19/U-21, reszta: U-17/U-20/U-23). 14 przypadków
   granicznych (31.12 / 1.01, cykl U-21, igrzyska).
3. **Symulacja świata** (kilka sezonów, kalendarz kadr PZPN i świat): nikt za stary na kategorię. Reprezentanci słabych federacji
   z III ligi i klasy B dostają powołania (#814). Występy trafiają do historii kariery (`z.kadry`): każda kategoria, debiut
   z rywalem, turnieje; kadra A zgodna z `kadraStat`.
4. **Kalendarz klubu** (`src/engine/reprezentacjeKlubu`) dla Ekstraklasy, III ligi i klasy B:
   - okna FIFA;
   - informacja „liga pauzuje” tylko w Ekstraklasie;
   - powołania i powroty zawodników klubu;
   - mecze Polski;
   - turnieje finałowe kadr A;
   - bez źródeł w tekstach.

Powiązane testery: `scripts/reprezentacje-zagraniczne/tester.ts` (dane 211 federacji), `tester_wieku.ts` (roczniki kadr
w danych i w silniku), `scripts/swiat-reprezentacji/tester.ts` (świat reprezentacji).

## Zrzuty

```
bash scripts/studio-grafiki/szybki.sh <katalog>
node scripts/reprezentacje-paczka3/zrzuty.mjs <wyjście> --katalog <katalog> [--profil iphone|android|oba]
```

Zrzuty pokazują:
- kalendarz (okno FIFA);
- ekran Reprezentacje;
- podgląd rywala: kadra (imię, nazwisko, klub) i stroje (3 + 3).
