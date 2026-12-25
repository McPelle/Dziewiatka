# aiKlubu — decyzje klubu prowadzonego przez trenera AI (łatka 2.1.22)

Jedna funkcja na decyzję, wołana dla KAŻDEGO klubu: kluby AI, asystent gracza w trybie AUTO (menedżer symulowany)
i klub postaci w karierze zawodnika (prowadzi go trener AI). Menedżer-gracz w trybie ręcznym decyduje sam — przepisy
i skutki są te same. Bez losowań z globalnego strumienia (P34, P36, P40, P41 — decyzje deterministyczne ze stanu gry).
Parytet: `scripts/parytet-trybow/tester.ts --tylko 92`.

| Plik | Punkt | Co robi | Hak |
|---|---|---|---|
| `rotacja.ts` | P34 | tydzień z dwoma meczami (liga + Puchar Polski / UEFA ≤ 4 dni): przed ważniejszym meczem (różnica wagi ≥ 0,15) odpoczywa 2–3 najbardziej zmęczonych z przewidywanej XI (tylko gdy jest zmiennik na pozycji, nigdy bramkarz); plan minut — zmęczeni z XI schodzą ok. 58.–68. min; ochrona przed pauzą — zawodnik, któremu kolejna żółta da pauzę, odpoczywa w zwykłym meczu ligi przed ważnym meczem następnej kolejki (waga ≥ 0,65: derby, szczyt, utrzymanie) | `mecz.ts` `autoSklad` (`bezOdpoczywajacych`), zmiany ze zmęczenia (`planMinut60`); `puchar.ts`, `generatorTaktyki`, UEFA — rodzaj meczu |
| `graNaCzas.ts` | P36 | trener AI gra na czas przy prowadzeniu 1–2 bramkami (asekurant także 3) od minuty cofania zespołu (nie przed 80., pragmatyk od 77.; hazardzista nigdy); efekt = instrukcja gracza (`EFEKT_GRY_NA_CZAS`, wspólna z `taktyka.ts`), skłonność do żółtej = okrzyk gracza „Gramy na czas” (`KARTKI_GRY_NA_CZAS`) | `meczNaZywo.ts` `efektLive`, `czasMn` |
| `stylKlubu.ts` | P40 | pamięć stylu trenerów (średnia krocząca: ×0,8 + 0,2 za sezon); tożsamość od 0,35 (≈ 2 sezony tej samej filozofii); zgodność trenera ±siła; zarząd: szansa zwolnienia AI × (1 − 0,5·zgodność), gracz: zarząd ±5·zg, kibice ±4·zg na przełomie sezonu; akademia: +1–2 do dwóch umiejętności stylu u wychowanka (w granicy potencjału) | `sezon.ts` przełom i zwolnienia AI; `juniorzy.ts`, `kadryLimity/ai.ts`, `aktualizacjaSwiata` — nabór wychowanków |
| `potrzeby.ts` | P41 | luki w ustawieniu trenera (zachłanny przydział do miejsc formacji, luka = średnia XI − OVR miejsca, +3 za brak zmiennika); kandydat = OVR + 1,5 × poprawa luki | `sezon.ts` `rynekAI` (kupno i wolni), `rownowaga/szczeble.ts` `indeksWolnegoAI` (premia) |
| `sprzedazZPrzymusu.ts` | P78 | klub w presji finansowej (postępowanie restrukturyzacyjne / upadłość, zakaz transferów w nadzorze albo zaległość wobec zawodników na szczeblu z licencją 1–4, zakaz rejestracji lub trwająca zaległość, dług > 10% rocznych przychodów planu — MODEL) w oknie sprzedaje najwyżej 3 zawodników (szansa dnia 0,25, pewnie w końcówce okna; MODEL): najpierw najdrożej opłacani spoza podstawowej XI, kluczowi tylko przy głębokim długu (> 25% przychodów, nadzór, upadłość); minimum kadry (pełny protokół), minimum pozycji, 2 bramkarzy (B5), 8 Polaków (B3), wymóg młodzieżowca; szczebel 1–2 — za granicę (`zagranica.kandydatWyjazdu`, `kwotaZagraniczna`, `wyjazdZaGranice`), w kraju — `kadryLimity/ai.sprzedajKrajowo` (kupiec z tego samego szczebla lub wyżej, rezerwowy/weteran także o szczebel niżej; lista zgłoszeń i zakaz rejestracji kupca); cena × 0,7 (MODEL). Wiadomość w lidze gracza. Menedżer-gracz: raz na okno ostrzeżenie zarządu, decyzja gracza | `generatorRynku/index.ts` `dzienRynku` (po wyjazdach za granicę) |

## KROK 0 — organ i źródło

* **Pauza za napomnienia** (P34): Regulamin Dyscyplinarny PZPN (tekst jednolity, styczeń 2026), art. 58 § 1 — 4., 8. napomnienie:
  1 mecz, 12., 16.: 2 mecze. Liczby z jednego miejsca: `generatorDyscypliny/przepisy.ts` `PAUZA_ZA_NAPOMNIENIA` (import).
  Kartki ligowe dają pauzę w lidze (puchar ma osobną ewidencję, RD art. 60) — dlatego ochrona działa liga → liga.
* **Zmiany i okienka** (P35): PZPN R123 2026/27 art. 7 (5 zmian w 3 przerwach + przerwa między połowami), regulaminy ZPN —
  `zmiany.ts` (bez zmian w tej łatce). IFAB Przepisy Gry 2026/27, Przepis 3 i „Uwagi i modyfikacje” — dodatkowe zmiany
  z powodu wstrząśnienia mózgu tylko w rozgrywkach, których organizator przyjął protokół (`lista2Reszta/naZywo.ts`
  `PROTOKOL_WSTRZASNIEN` — pusta lista: brak źródła, że PZPN/ZPN go przyjął). Plan zmian AI w meczu na żywo — moduł agenta
  ifab (`silnikSymulacja/planZmian`, P114/P52); tu tylko test parytetu.
* **Gra na czas** (P36): IFAB Przepisy Gry 2026/27 — Przepis 12.3 (napomnienie za opóźnianie wznowienia gry), Przepis 7.3
  (czas doliczony za m.in. marnowanie czasu i zmiany; minuty — `przepisyIfab/doliczony`, moduł agenta ifab), Przepisy 15.2/16.2
  (5 sekund odliczania — `meczNaZywo`, wspólne dla obu drużyn).
* **Sprzedaż z przymusu** (P78): sygnał z `nadzorFinansowy` (RSTP FIFA art. 12bis, 24; Podręcznik Licencyjny PZPN 2026/27
  pkt 12.19.9–12.19.10, 6.2.4 b — kryterium F.09: brak przeterminowanych zobowiązań wobec zawodników, klubów i ZUS/US;
  UEFA CL&FSR — „no overdue payables”); przepis nie każe sprzedawać — sprzedaż to decyzja klubu (MODEL: progi, rabat, limit).
* **Styl klubu** (P40) i **rynek wg potrzeb** (P41): bez przepisu — model gry. Stylu klubów nie zmyślamy: każdy klub startuje
  neutralnie i tożsamość buduje się z rozegranych sezonów.

## Do zrobienia w obszarze agenta ifab (prośba, bez zmian tutaj)

* `meczNaZywo.ts` — powód żółtej „gra na czas” (`powodK`) wciąż tylko dla drużyny gracza: dla AI grającej na czas
  (`graNaCzasAI`) powinien być ten sam powód (i `DOLICZ.naCzas` w doliczonym, Przepis 7.3).
