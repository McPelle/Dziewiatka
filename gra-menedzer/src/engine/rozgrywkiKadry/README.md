# rozgrywkiKadry (2.1.21)

Rozgrywki i kadry z listy 150: P96, P99, P100, P101, P102, P104, P106. Każda reguła działa tak samo w 4 karierach
(menedżer symulowany/grany, zawodnik symulowany/grany), a kluby AI podlegają tym samym przepisom. Test: `scripts/parytet-trybow/tester.ts --tylko 89`.

## KROK 0 — źródła

| Punkt | Organ, dokument, przepis | Co z tego wynika w grze | Status |
|---|---|---|---|
| P96 | PZPN, Regulamin Pucharu Polski 2026/27: pkt 4.2–4.3, 5.2 a–b, 6.2–9.2, 10.2, 11.2 | gospodarz pary: runda wstępna wg schematu, I runda — zdobywca PP ZPN, dalej niższa klasa (ta sama — pierwszy wylosowany); koszyki I rundy | zweryfikowane |
| P99 | FIFA RSTP (01.2025) zał. 1 art. 1, 2 ust. 1, 3, 4, art. 3 ust. 5; FIFA Club Protection Programme 2023–2026 (biuletyn techniczny) | odszkodowanie: tylko kadra A, zawodowcy, niezdolność > 28 kolejnych dni, pierwsze 28 dni bez świadczenia, dziennie pro rata stałej pensji do 20 548 EUR, najwyżej 365 dni, do 7,5 mln EUR | zweryfikowane; kurs EUR jak w module UEFA (4,25 zł) |
| P100 | FIFA RGAS art. 5–9 (art. 9 ust. 2 — jednorazowa zmiana) | wybór federacji — decyzja zawodnika; zmiana na Polskę na jego życzenie, warunki art. 9.2 (`lista2Reszta/obywatelstwo.ts`) | zweryfikowane (warunki — moduł z 2.0.x) |
| P101 | PZPN, Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 art. 11 | baraże: półfinały 3–6 i 4–5 u wyżej sklasyfikowanego, finał u wyżej sklasyfikowanego, dogrywka i karne (`sezon.ts`) — bez zmian, kontrola łańcucha | zweryfikowane; 6. zmiana w dogrywce — przepisy gry (poza zakresem) |
| P102 | PZPN, Regulamin CLJ U-19, U-17, U-15 (2024/25 i nast.) pkt 2–4 | baraż o CLJ z ziarna świata; liczby drużyn i spadków CLJ (16 drużyn, miejsca 13–16 spadają) nie są jeszcze odwzorowane, bo ligi juniorów w grze obejmują tylko region gracza | do weryfikacji (model CLJ ogólnopolskiej) |
| P104 | brak źródła — uchwały ZPN o reorganizacji są zdarzeniem gry poza granicami z regulaminem 2026/27 (`regulyZpn.ts`, SIL-011) | los z ziarna świata i sezonu (ta sama uchwała w każdej karierze) | bez danych liczbowych |
| P106 | brak przepisu — logika sztabu z `generatorReprezentacji/powolania.ts` (forma, minuty, szczebel, występy, potencjał, limity pozycji) | zawodnik kariery bez powołania dostaje swoje miejsce w tej samej hierarchii | bez progów spoza modelu sztabu |

## Pliki

- `gospodarzPucharu.ts` — `gospodarzPucharu(s, a, b, { glowny, runda })`, używany w `puchar.ts` dla meczu gracza i par AI.
- `ochronaKlubow.ts` — `odszkodowanieCPP`, `wyplacCPP` (oba tory urazów kadr: `generatorReprezentacji/studio.ts`, `generatorSwiataReprezentacji/powolania.ts`).
- `szansePowolania.ts` — `szansePowolania`, `tekstSzansy` (wiadomość po ogłoszeniu powołań w `studio.ts`).
- Poza katalogiem: `lista2Reszta/index.ts` (decyzje federacji postaci), `ligaJuniorow.ts` (los baraży CLJ), `reorganizacja.ts` (los uchwał ZPN).
