# Rehabilitacja z decyzjami (P56, 2.1.20) — `rehabilitacja.ts`

KROK 0 — źródła: brak przepisu; MODEL GRY bez nowych liczb (wartości z istniejącego silnika):
* szybszy powrót (urazy lżejsze) / leczenie zachowawcze (ciężkie): powrót w dniu etapu „pełny trening z drużyną” (`urazy.ts`:
  `pelny` = 85% przerwy); ryzyko nawrotu w tym samym 21-dniowym oknie (`ryzykoNawrotu`) × (1 + skrócone dni / 21);
* pełna rehabilitacja / operacja: pełny czas przerwy (jak dotąd);
* konsultacja u specjalisty (raz na uraz): −4,5% pozostałej przerwy (= jeden poziom fizjoterapeuty w `losujUraz`), koszt = wyjazd
  jak wyjazd skauta na mecz rywala (`skauting.ts: analizaRywala`); księga „sztab”.
Decyduje menedżer (własny zawodnik) albo zawodnik-gracz z lekarzem klubu (kariera zawodnika); kluby AI — pełna rehabilitacja.
Pola: `Uraz.decyzja`, `Uraz.spec`, `Zawodnik.skrotRehab` (stare zapisy bez pól). UI: `ui/szatnia/BlokRehabilitacji.tsx`. Parytet 130.
