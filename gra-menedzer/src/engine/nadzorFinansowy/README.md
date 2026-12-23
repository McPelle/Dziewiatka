# nadzorFinansowy — długi, licencja w sezonie, niewypłacalność (2.1.18: P24, P83, P82)

Jedne reguły dla **każdego klubu piramidy**: klubu gracza (menedżer i zawodnik, symulowany i grany) oraz klubów AI.
`tydzienNadzoru(s)` (z `tydzienWydzialu`, raz na kolejkę ≈ tydzień) woła dla każdego klubu tę samą `krokKlubu(s, k, dzis)`.
Komunikaty dostaje tylko klub gracza; stan i skutki są takie same. Parytet: `scripts/parytet-trybow/tester.ts --tylko 85`.

## KROK 0 — źródła (sprawdzone 22.12.2026)

| Reguła w grze | Źródło |
|---|---|
| Zaległość > 30 dni bez podstawy umownej; wierzyciel wzywa na piśmie z terminem ≥ 10 dni | FIFA RSTP (lipiec 2025) art. 12bis ust. 2–3 |
| Decyzja izby → 45 dni na zapłatę od doręczenia | RSTP art. 24 ust. 4–5 |
| Brak zapłaty → zakaz rejestracji nowych zawodników (krajowo i międzynarodowo) do zapłaty, łącznie najwyżej 3 pełne kolejne okresy rejestracyjne | RSTP art. 24 ust. 2 lit. a |
| Zakaz zdjęty od razu po zapłacie całej kwoty (z odsetkami; częściowa wpłata ≠ zapłata) | RSTP art. 24 ust. 8 lit. c, art. 25 ust. 2 |
| Zakaz nie obejmuje powrotu z wypożyczenia ani zawodnika już zarejestrowanego w klubie | RSTP art. 25 ust. 3 |
| Postępowanie upadłościowe/restrukturyzacyjne → skutki z art. 24 mogą być wyłączone | RSTP art. 24 ust. 3 lit. b |
| 30 września: przeterminowane zobowiązania wobec pracowników → obowiązkowo punkty ujemne w bieżącym sezonie + nadzór finansowy | Podręcznik Licencyjny PZPN dla Ekstraklasy 2026/27 (uchwała VI/133 z 10.12.2025) pkt 12.19.9–12.19.10, 6.2.4 f (1–10 pkt) |
| Nadzór finansowy: kwartalne informacje; dwumiesięczne zaległości → obowiązkowy środek kontroli | PLE pkt 12.20.1–12.20.6 e |
| Środek kontroli: zakaz transferów najdłużej do końca sezonu licencyjnego; zmiana/cofnięcie po osiągnięciu celu | PLE pkt 6.2.4 b, 6.2.6 |
| Opóźnienie > 3 miesiące = domniemanie niewypłacalności | Prawo upadłościowe (t.j. Dz.U. 2026 poz. 913) art. 11 ust. 1a |
| 30 dni na wniosek; otwarcie restrukturyzacji w tym terminie zwalnia z odpowiedzialności | tamże art. 21 ust. 1 i 3 |
| Restrukturyzacja dla dłużnika niewypłacalnego; cel — układ z wierzycielami | Prawo restrukturyzacyjne (t.j. Dz.U. 2026 poz. 533) art. 3 ust. 1, art. 6 ust. 1 |
| Licencja zostaje przy restrukturyzacji, jeśli układ nie uszczupla należności piłkarzy i trenerów, a spłata ≤ 12 miesięcy od zatwierdzenia | PLE pkt 4.3.8 |
| Upadłość likwidacyjna → licencja wygasa | PLE pkt 4.3.4 lit. d |

Podręczniki 1.–3. Ligi (I/5, I/6, IV/67 z 2026) mają ten sam układ kryterium F.09; widełki punktów — `WIDELKI_KAR_LICENCYJNYCH`
w `przepisyPzpn/licencjaCykl.ts` (1. i 2. Liga: bez odczytanych widełek → 1 pkt).

## Uproszczenia (bez źródła — neutralnie)

* Zaległość = saldo poniżej ~2 tygodni płac (min. 3000 zł) — ten sam próg co dotąd Izba w `wydzialGier` (tylko klub gracza).
* Czas pracy izby i sądu nie jest w źródłach: decyzja / otwarcie postępowania / zatwierdzenie układu przy najbliższej
  kontroli tygodniowej. Zarząd składa wniosek ostatniego dnia 30-dniowego terminu (czeka na spłatę).
* Spośród środków z pkt 6.2.4 gra stosuje zakaz transferów (b); kary z pkt 12.20.6 c–d (odchylenia od prognoz) — brak prognoz w grze.
* Upadłość: drużyna wycofana z rozgrywek (`wycofajDruzyne`, skutki wg `przepisyKadrowe/wycofanie`); dług nie jest umarzany
  (RSTP art. 25 ust. 1 — następca sportowy odpowiada za długi), postępowanie kończy się przy saldzie ≥ 0.
* Kryterium F.09 dla klubu gracza liczone dotąd w `licencjaCykl` — przeniesione tutaj (te same widełki, wszystkie kluby 1–4).

## 2.1.19

* **Każda ścieżka pozyskania przechodzi przez zakaz** (`wolnoRejestrowac` / `zakazRejestracji`): `kadryLimity/blokadaZgloszenia`
  (gracz i rynek AI), kupcy i wypożyczenia AI, powroty weteranów i wolni zawodnicy w `uzupelnijKadreAI` (przełom kadr AI,
  `przelomKadrAI`), `kadryLimity/ai` (dobór wolnych, wypożyczenie, sprzedaż), `generatorRynku` (`transferRynkuAI`, przyjazdy
  z zagranicy), `kontrakty/przepisy.moznaZarejestrowac` (oferty w karierze zawodnika — czekają do zdjęcia zakazu), wypożyczenie
  zawodnika gracza do klubu z zakazem. **Wyjątek (model gry, bez źródła):** zawodnik „z miejscowej drużyny” generowany, gdy kadra
  spada poniżej minimum do protokołu (16, w tym 2 bramkarzy), oraz wychowanek z akademii — jak zawodnik już zarejestrowany
  w klubie (RSTP art. 25 ust. 3 lit. d), żeby klub mógł wystawić drużynę.
* **Trener po upadłości klubu gracza (kariera menedżera)** — `trener.ts`. Kodeks pracy (t.j. Dz.U. 2026 poz. 1245): art. 41[1] § 1
  (przy upadłości bez ochrony przed wypowiedzeniem), art. 36 § 1 (okres wypowiedzenia wg stażu: 2 tyg. / 1 mies. / 3 mies.),
  art. 36[1] § 1 (przy upadłości 3 mies. można skrócić do 1). Gra: syndyk wypowiada umowę ze zwolnieniem z obowiązku pracy,
  trener od razu jest wolny (ekran bez klubu, oferty jak po wygaśnięciu kontraktu — bez winy trenera). Wynagrodzenie za okres
  wypowiedzenia to wierzytelność w upadłości — gra niczego nie wypłaca (brak źródła, ile odzyska masa). Kariera zawodnika:
  postać traci klub razem z kadrą (`wycofajDruzyne`).
