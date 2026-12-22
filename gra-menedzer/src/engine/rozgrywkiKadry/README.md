# rozgrywkiKadry (2.1.21–2.1.22)

Rozgrywki i kadry z listy 150: P96, P99, P100, P101, P102, P104, P106. Każda reguła działa tak samo w 4 karierach
(menedżer symulowany/grany, zawodnik symulowany/grany), a kluby AI podlegają tym samym przepisom. Test: `scripts/parytet-trybow/tester.ts --tylko 89`.

## KROK 0 — źródła

| Punkt | Organ, dokument, przepis | Co z tego wynika w grze | Status |
|---|---|---|---|
| P96 | PZPN, Regulamin Pucharu Polski 2026/27: pkt 4.2–4.3, 5.2 a–b, 6.2–9.2, 10.2, 11.2 | gospodarz pary: runda wstępna wg schematu, I runda — zdobywca PP ZPN, dalej niższa klasa (ta sama — pierwszy wylosowany); koszyki I rundy | zweryfikowane |
| P99 | FIFA RSTP (01.2025) zał. 1 art. 1, 2 ust. 1, 3, 4, art. 3 ust. 5; FIFA Club Protection Programme 2023–2026 (biuletyn techniczny) | odszkodowanie: tylko kadra A, zawodowcy, niezdolność > 28 kolejnych dni, pierwsze 28 dni bez świadczenia, dziennie pro rata stałej pensji do 20 548 EUR, najwyżej 365 dni, do 7,5 mln EUR | zweryfikowane; kurs EUR jak w module UEFA (4,25 zł) |
| P100 | FIFA RGAS art. 5–9 (art. 9 ust. 2 — jednorazowa zmiana) | wybór federacji — decyzja zawodnika; zmiana na Polskę na jego życzenie, warunki art. 9.2 (`lista2Reszta/obywatelstwo.ts`) | zweryfikowane (warunki — moduł z 2.0.x) |
| P101 | PZPN, Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 art. 11; System licencyjny PZPN 2026/27 i podręczniki licencyjne (ESA — uchwała VI/133 z 10.12.2025; 1. i 2. Liga 2025/26); Podręcznik Licencyjny Ekstraklasy pkt 4.3.4 lit. d | baraże: półfinały 3–6 i 4–5 u wyżej sklasyfikowanego, finał u wyżej sklasyfikowanego, dogrywka i karne (`sezon.ts`); 2.1.22: licencja na awans także dla klubów AI — ta sama reguła co komisja dla klubu gracza (miejsca siedzące 4500 / 2000 / 900 / 500 na własnym albo zastępczym stadionie; upadłość likwidacyjna → brak licencji, odczyt `s.nadzorFin` po kształcie); klub bez licencji nie awansuje i nie gra w barażach, miejsce bierze kolejna drużyna | zweryfikowane; 6. zmiana w dogrywce — przepisy gry (poza zakresem); pozostałe kryteria licencyjne (finansowe poza upadłością, sportowe, prawne) — do weryfikacji |
| P102 | PZPN, Regulamin CLJ U-19, U-17, U-15 (2024/25 i nast.) pkt 2, 2.1–2.4 | 2.1.22: CLJ U-19 dla całej Polski (`cljKrajowa.ts`): 16 drużyn, 30 kolejek, 1–12 zostają, 13–16 spadają, 4 awansują; baraż mistrza ligi makroregionalnej regionu gracza z ziarna świata | zweryfikowane (liczby); skład startowy i awanse spoza regionu — model gry (opis niżej) |
| P104 | brak źródła dla losowych uchwał | 2.1.22: losowe reorganizacje wyłączone (`reorganizacja.ts` — ogłoszeń nie ma, stary wpis z zapisu jest usuwany bez skutku). Zostaje tylko reorganizacja z prawdziwej uchwały: Podkarpacki ZPN — V liga od 2027/28 (`przepisyPzpn/reformaPkr.ts`; Regulamin Podkarpackiego ZPN 2026/27 zał. 15, komunikat 17.07.2026) | wyłączone |
| P106 | brak przepisu — logika sztabu z `generatorReprezentacji/powolania.ts` (forma, minuty, szczebel, występy, potencjał, limity pozycji) | zawodnik kariery bez powołania dostaje swoje miejsce w tej samej hierarchii; 2.1.22: rozmowa z selekcjonerem (dlaczego go nie ma, co poprawić) | próg wiadomości — decyzja prezentacji (niżej) |

## Pliki

- `gospodarzPucharu.ts` — `gospodarzPucharu(s, a, b, { glowny, runda })`, używany w `puchar.ts` dla meczu gracza i par AI.
- `ochronaKlubow.ts` — `odszkodowanieCPP`, `wyplacCPP` (oba tory urazów kadr: `generatorReprezentacji/studio.ts`, `generatorSwiataReprezentacji/powolania.ts`).
- `szansePowolania.ts` — `szansePowolania`, `tekstSzansy` (wiadomość po ogłoszeniu powołań w `studio.ts`).
- Poza katalogiem: `lista2Reszta/index.ts` (decyzje federacji postaci), `ligaJuniorow.ts` (los baraży CLJ), `reorganizacja.ts` (los uchwał ZPN).

## Decyzje modelu gry (bez przepisu)

- **P106 — próg wiadomości o hierarchii:** po ogłoszeniu powołań zawodnik kariery dostaje wiadomość tylko wtedy, gdy jest
  w pierwszych „2 × liczba powołanych” na swojej pozycji (np. do 8. miejsca, gdy sztab powołuje 4 obrońców). To decyzja
  prezentacji gry (żeby nie było wiadomości przy każdym zgrupowaniu każdej kadry), nie przepis i nie część wyboru kadry —
  selekcjoner AI wybiera wyłącznie z oceny. Rozmowa z selekcjonerem (Szatnia zawodnika) jest dostępna przy każdym miejscu
  w puli, raz na zgrupowanie; mówcą jest „Selekcjoner (kadra)”, nie nazwisko — słowa pochodzą z generatora gry.
- **P102 — CLJ U-19:** liczby z regulaminu (16 / 12 / 4 / 2 rundy). Ligi makroregionalne poza regionem gracza nie są
  rozgrywane, więc w miejsce ich mistrzów wchodzi najsilniejsza drużyna U-19 spoza CLJ (kluby szczebla ≤ 3); kluby regionu
  gracza awansują przez baraż mistrza ligi makroregionalnej (#49). Skład startowy: 16 najsilniejszych drużyn U-19 klubów
  Ekstraklasy i 1. Ligi. Silnik meczów juniorów bez zmian: `ligaJuniorow.ts → grajMeczJun` (siła z bazy szczebla, renomy
  i akademii; klub gracza — realny skład akademii; gole z rozkładu Poissona) — inny niż silnik meczów seniorów.
  CLJ U-17 (2 grupy po 16) i U-15 (4 grupy po 14) — jak dotąd w piramidzie regionu (do zrobienia).
- **P101 — licencja AI:** sprawdzane kryterium infrastrukturalne (to samo co dla klubu gracza) i upadłość likwidacyjna.

## Pliki (2.1.22)

- `licencjaAwansu.ts` — `odmowaLicencjiNaAwans(s, klubId, poziomCel)`; używane w `sezon.ts` (nowySezon, pula baraży gracza, baraże PZPN).
- `cljKrajowa.ts` — `CLJ_U19`, `uczestnicyCljKrajowej`, `nastepnySkladClj`, `stanCljKrajowej`; liga w `ligaJuniorow.ts` (inicjujRozgrywkiJun / awanseSpadkiJun), tabela w Akademii i w Tabeli zawodnika U-19.
- `rozmowaSelekcjonera.ts` — `sprawaSelekcjonera`, `rozmowaZSelekcjonerem` (UI: `ui/zawodnik/SzatniaZawodnika.tsx`).
