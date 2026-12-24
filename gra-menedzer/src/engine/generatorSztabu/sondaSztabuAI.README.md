# Sonda sztabu klubów AI — 10 sezonów świata

Skrypt: `scripts/audyt-szkolenia/sondaSztabuAI.ts`
(`npx tsx scripts/audyt-szkolenia/sondaSztabuAI.ts [--sezony 10] [--ziarno 2026] [--poziom 8] [--json plik]`, ~17 min / 10 sezonów).

Pytanie: czy sztaby klubów AI nie dryfują przez lata — a od nich zależy WSZYSTKO, bo efekty sztabu każdego klubu
(urazy, analityk, trener bramkarzy, kondycja — `rownowaga/index.ts`) liczą się względem `standardSztabu` = średniego
poziomu specjalisty AI na szczeblu. Dryf standardu przesuwa punkt odniesienia dla klubu gracza (sztab stały przy rosnącym
standardzie = coraz gorzej) i dla rywali.

Metoda: świat `krakow-i`, ziarno 2026, gracz w klasie B (szczebel 8 — bez etatów sztabu; jego klub i tak jest wyłączony ze
standardu). Pętla: `dalejDzien` do `s.koniecSezonu` (przejęcie wolnego klubu przy zwolnieniu), `nowySezon`, pomiar.
Pomiar s0 = świeży świat, sN = stan po N-tym przełomie (z tym sztabem kluby wchodzą w sezon). Kluby: bez gracza, rezerw,
`pozaPiramida`, `pozaLiga`, `wycofany`.

## Kontrole

| | kontrola | próg i uzasadnienie |
|---|---|---|
| K1 | dryf standardu szczebli 1–4 | od P1: szczeble 1–3 — jakość szczebla (średnia standardów ról z `roleDlaPoziomu`) \|Δ\| ≤ 0,3★ od startu w każdym pomiarze (pojedyncza rola ma szum ±0,3–0,4, więc role tylko informacyjnie); szczebel 4 — każda rola ≤ 0,5. Wcześniej: każda rola szczebli 1–4 ≤ 0,5 |
| K2 | wymogi licencyjne | ≥ 98% klubów AI spełnia `wymogiLicencyjne` w każdym sezonie |
| K3 | wakaty ról wymaganych | 0 w każdym sezonie |
| K4 | pensje bez inflacji | (a) średnia pensja etatu, szczeble 1–5: sN ≤ +15% wobec s0. Gra nie ma inflacji płac (`PENSJA_BAZA` stała), więc wzrost = dryf jakości albo pensje zabrane z wyższej ligi; stawki rosną ×2,2–2,4 na poziom, więc 15% ≈ +0,2–0,3 poziomu na średniej — więcej to systematyczny dryf, nie szum. (b) średni stosunek pensja / `pensjaSztabu(poziom, szczebel)` ≤ 1,10 w każdym sezonie i na każdym szczeblu (płaci się po stawce swojej ligi). Szczeble 6–7 tylko (b), bo mają po 13–35 etatów (jeden 3★ przesuwa średnią o 30%). |
| K5 | brak specjalistów ponad sufit NA STAŁE | rozwój AI może wynieść specjalistę ponad `sufitKlubu`, wtedy co sezon 35% szans na podkupienie. Przeżywalność „ponad sufit” z pomiaru na pomiar ≤ 70% (oczekiwane ≈ 65% minus rotacja i emerytury) oraz ≤ 15% etatów ponad sufit w ostatnim sezonie (szczeble 1–7) |
| K6 | wakaty ról niewymaganych, szczeble 1–5 | ≤ 10% (start: 0%) |

Przebieg 1 liczył K4 starszą wersją: tylko (a), na szczeblach 1–7.

## Wyniki kontroli

**Przebieg 1 — przed poprawkami:**
```
✗ K1 dryf standardu szczebli 1–4 ≤ ±0,5: 1/kondycja 2.94→3.72 (maks. |Δ| 1.22); 1/skaut 3.11→2.94 (maks. |Δ| 0.72); 2/bramkarzy 3.06→3.83 (maks. |Δ| 1.11); 2/kondycja 3.06→3.44 (maks. |Δ| 0.83); 2/skaut 3.17→2.06 (maks. |Δ| 1.11); 3/bramkarzy 2.38→2.61 (maks. |Δ| 0.80); 3/analityk 2.88→1.28 (maks. |Δ| 1.60); 4/kondycja 2.93→2.56 (maks. |Δ| 0.88)
✗ K2 wymogi licencyjne ≥ 98% klubów AI: minimum 88.9%; przykłady: s2033 Podhale Nowy Targ (szcz. 3): asystent 2<4; s2034 Zawisza Bydgoszcz (szcz. 3): asystent 3<4; s2035 AKS 1947 Busko Zdrój (szcz. 3): fizjo 1<2; s2035 Victoria Września (szcz. 3): asystent 3<4
✓ K3 wakaty ról wymaganych = 0: 0 w każdym sezonie
✗ K4 pensje etatu bez inflacji (≤ +15% przez sezony): szcz. 2 5624→8422 zł (+49.8%); szcz. 4 1703→2384 zł (+40.0%); szcz. 6 339→519 zł (+53.4%); szcz. 7 215→300 zł (+39.5%)
✓ K5 brak specjalistów ponad sufit na stałe: przeżywalność ponad sufit z sezonu na sezon 41% (49/119; podkupienie 35% → oczekiwane ≤ 65%), ostatni sezon maks. 6.9% etatów, najdłuższa seria 4 pomiarów
✗ K6 wakaty ról niewymaganych (szczeble 1–5) ≤ 10%: s1/szcz.5 16.7%, s2/szcz.3 11.8%, s2/szcz.5 12.5%, s3/szcz.3 13.7%, s3/szcz.5 18.8%, s4/szcz.3 11.8%, s4/szcz.5 14.6%, s5/szcz.3 13.7%
```
**Przebieg 2 — po poprawkach:**
```
✗ K1 dryf standardu szczebli 1–4 ≤ ±0,5: 1/kondycja 2.94→3.94 (maks. |Δ| 1.06); 1/skaut 3.11→3.50 (maks. |Δ| 0.56); 2/bramkarzy 3.06→4.17 (maks. |Δ| 1.11); 2/kondycja 3.06→3.50 (maks. |Δ| 0.72); 2/skaut 3.17→3.67 (maks. |Δ| 1.11); 3/bramkarzy 2.38→3.13 (maks. |Δ| 0.81); 3/fizjo 3.06→3.25 (maks. |Δ| 0.63); 3/kondycja 2.63→2.88 (maks. |Δ| 0.81); 4/bramkarzy 2.67→2.61 (maks. |Δ| 0.71)
✓ K2 wymogi licencyjne ≥ 98% klubów AI: minimum 100.0%
✓ K3 wakaty ról wymaganych = 0: 0 w każdym sezonie
✗ K4 pensje bez inflacji (etat szczebli 1–5 ≤ +15%, pensja/stawka ≤ 1,10 wszędzie): szcz. 1 10250→12459 zł (+21.5%); szcz. 2 5624→8518 zł (+51.5%); szcz. 3 3586→4432 zł (+23.6%); szcz. 4 1703→2141 zł (+25.7%); szcz. 5 942→1134 zł (+20.4%); pensja/stawka szczebla maks. 1.34; pensja/stawka maks. 1.34
✗ K5 brak specjalistów ponad sufit na stałe: przeżywalność ponad sufit z sezonu na sezon 40% (64/160; podkupienie 35% → oczekiwane ≤ 65%), ostatni sezon maks. 15.4% etatów, najdłuższa seria 6 pomiarów; s2033 Wiślanie Skawina (szcz. 5) fizjo 4★ > sufit 3 od 5 pomiarów; s2034 Wiślanie Skawina (szcz. 5) fizjo 4★ > sufit 3 od 6 pomiarów; s2036 Garbarnia Kraków (szcz. 5) fizjo 5★ > sufit 3 od 5 pomiarów
✓ K6 wakaty ról niewymaganych (szczeble 1–5) ≤ 10%: w normie
```

| kontrola | przed | po | komentarz |
|---|---|---|---|
| K1 dryf ≤ ±0,5 (szczeble 1–4) | ✗ | ✗ | Przed: dwa dryfy naraz — w dół od wakatów u beniaminków (analityk II ligi −1,60, skaut I ligi −1,11) i w górę od rozwoju. Po: zostaje tylko dryf w GÓRĘ na szczeblach 1–3 (trener przygotowania Ekstraklasy +1,00, trener bramkarzy I ligi +1,11, II ligi +0,75) — patrz propozycja P1 |
| K2 licencja ≥ 98% | ✗ (88,9%, II liga) | ✓ (100%) | poprawka 1 |
| K3 wakaty wymaganych = 0 | ✓ | ✓ | — |
| K4 pensje | ✗ | ✗ | Przed: I liga +50%, III liga +40%, nadpłata 15–24% etatów. Po: stosunek pensja/stawka 0,89–1,13 na szczeblach 1–5, ale średnia pensja nadal rośnie (+20–50%), bo rośnie jakość (K1). Szczebel 6: pensja/stawka do 1,34 (spadkowicze przed końcem umowy). Patrz P1, P2 |
| K5 ponad sufit na stałe | ✓ | ✗ (formalnie) | Przeżywalność 41% → 40% (≪ 65%). Podkupienie działa. Przebieg 2 nie przeszedł tylko przez klasę A: 2 z 13 etatów (15,4%) ponad sufit w s10. Najdłuższa seria to 6 pomiarów (0,65⁵ ≈ 12% — przy 160 przypadkach to normalne) |
| K6 wakaty niewymagane ≤ 10% | ✗ (IV liga do 33%, II liga do 19%, I liga do 13%) | ✓ (0%) | poprawka 2 |

## Wykryte błędy i poprawki (silnik)

1. **`rozwojSztabu.ts` — następca podkupionego łamał licencję** (commit ab98cd69b). `rozwojSztabuKlubow` działa PO
   `dopelnijWymogiAI` i zastępował podkupionego losowym `nowyPracownik` szczebla. W II lidze (sufit 4★, wymóg I asystenta
   UEFA A = 4★) następca 1–4★ → klub cały sezon bez kryteriów (Podhale: asystent 2<4; AKS Busko: fizjo 1<2).
   Teraz następca w roli wymaganej dostaje minimum licencyjne (jak `dopelnijWymogiAI`).
2. **`sztab.ts` / `sztabNowySezon` — wakaty AI nie były obsadzane** (commit e2606bc71). Obsadzano tylko role wymagane
   licencją. Beniaminek przychodził bez ról wyższej ligi (analityk II ligi, skaut I ligi, trener przygotowania III ligi)
   i miał wakat na zawsze. Wakaty: klasa A 38% → 86%, V liga 30% → 53%, IV liga 0% → 27%. Teraz do V ligi wakat jest
   obsadzany zawsze (jak na starcie świata), niżej z szansą 30% na sezon.
3. **`sztab.ts` — przedłużenie AI zachowywało pensję** (ten sam commit). Po spadku etat zostawał na stawce wyższej ligi
   bezterminowo. Teraz nowa umowa = `pensjaSztabu(poziom, obecny szczebel)`.

Skutek uboczny poprawki 2: wakaty na szczeblach 6–7 ustalają się na ~10–20% zamiast startowych 30–38%, więc standard
asystenta w V lidze i klasie A rośnie o ~0,7. To jednorazowe przejście do stanu ustalonego, nie narastający dryf
(s4–s10 ≈ płasko).

## Propozycje (bez zmian w silniku)

- **P1 — dryf jakości w górę na szczeblach 1–3.** `szansaRozwojuAI` daje +1★ (6–24%/sezon do 56 lat), a nic nie działa
  w drugą stronę. Na szczeblach 1–2 sufit to 5★, więc nie ma podkupienia. Zostaje rotacja ~11%/sezon (30% przy wygaśnięciu
  umowy + emerytury). Średnia rośnie więc od rozkładu startowego (`los(1, sufit+0,4)`, średnio ~3,1) do stanu ustalonego
  ~4. Do wyboru (rekomendacja: a + b):
  (a) odejście/podkupienie także NA sufit na szczeblach 1–2 (np. 10–15%/sezon dla 5★ — wyjazd za granicę, kadra);
  (b) spadek formy po 58–60 r.ż. (−1★ z szansą ~20%) — jak `przyrostPersonelu` dla personelu gracza: „jeden mechanizm”;
  (c) start świata od razu w stanie ustalonym (rozkład poziomów jak po ~8 sezonach) — zmienia generację świata (parytet).
  Bez tego `standardSztabu` Ekstraklasy/I ligi rośnie o ~0,5–1★ w 10 lat, a sztab gracza „starzeje się” względem standardu.
- **P2 — pensja beniaminka.** Po awansie pensja zostaje stawką niższej ligi do końca umowy (pensja/stawka 0,89–0,98 na
  szczeblach 1, 3, 5), a po spadku — stawką wyższej (1,01–1,34 na 2, 4, 6). Można przeliczać stawkę przy zmianie
  szczebla w `sztabNowySezon` (AI), a nie dopiero przy przedłużeniu. Kosmetyka finansów AI, na efekty nie wpływa.
- **P3 — wiek.** Średni wiek rośnie z 45–47 do 49–53 (nowi 32–62 lat, emerytura 64). To przejście do stanu ustalonego
  (prawie płasko od ~s6), nie błąd. Jeśli ma zostać ~46, nowych zatrudniać w wieku 30–58.
- **P4 — K5 w klasie A.** Na 13 etatach jeden lub dwa 3★ (relegowani, rozwój) dają 8–15%. Podkupienie działa
  (przeżywalność 40%). Nie trzeba nic zmieniać.

## P1 — wdrożenie (MODEL GRY, decyzja koordynatora, sesja 5) — cel NIE osiągnięty

Decyzja: 5★ na sufitie (szczeble 1–2) odchodzi 10–15%/sezon przez mechanizm podkupienia, do REALNEGO innego klubu (osoby
nie znikają), ziarno wspólne dla obu trybów, bez spadku po wieku; następca z minimum licencyjnym. Cel: jakość szczebli 1–3
w ±0,3★ od startu po 10 sezonach, pensje bez wzrostu z dryfu (K4).

Wdrożenie (`rozwojSztabu.ts: rozwojSztabuKlubow`, `klubDocelowy`, `SZANSA_ODEJSCIA_NA_SUFICIE = 0,15`):
* 5★ na sufitie — z szansą 15% przechodzi do innego klubu AI tego samego szczebla (wygrywa klub z najmocniejszym etatem
  poniżej 5★); jego dotychczasowy specjalista wraca na rynek sztabu (`sztabWolni`); klub źródłowy zatrudnia następcę z rynku
  szczebla (losowy poziom podniesiony do minimum licencyjnego);
* ponad sufit (jak dotąd 35%) — też do realnego klubu: najbliższego wyższego szczebla, który go zatrzyma (wcześniej osoba
  znikała); bez kandydata — zostaje;
* następca i umowa z ziarna (`Los` + `zLosem(ziarnoZ("nastepcaSztabu|klub|rola|osoba|sezon"))`) — ten sam wynik w obu
  trybach (tester paczki P5, sekcja D: 7/7 ✓; poprawione `sztab.ts: nowyPracownik` — narodowość z `rnd()` zamiast
  `Math.random()`).

Wyniki sondy (ziarno 2026, 10 sezonów) — jakość szczebla (średnia ról) s0 → s10:

| szczebel | przed (przebieg 2) | wariant 1: 12%, cel = najwyższy szczebel | wariant 2 (w kodzie): 15%, cel = ten sam szczebel |
|---|---|---|---|
| 1 | 3,63 → 3,99 (+0,36) | 3,63 → 4,40 (+0,77) | 3,63 → 4,06 (+0,43) |
| 2 | 3,38 → 3,92 (+0,54) | 3,38 → 3,58 (+0,20) | 3,38 → 3,93 (+0,55) |
| 3 | 2,99 → 3,29 (+0,30) | 2,99 → 3,00 (+0,01) | 2,99 → 3,21 (+0,22) |
| K4 pensja etatu szcz. 1 / 2 | +21,5% / +51,5% | +64,3% / +33,8% | +30,1% / +68,9% |
| K1 / K4 / K5 | ✗ / ✗ / ✗ | ✗ / ✗ / ✓ | ✗ / ✗ / ✗ (klasa A 23%) |

Wniosek: **przejście do realnego klubu w piramidzie nie zdejmuje jakości ze szczebli 1–3** — 5★ zostaje w tym samym
(albo wyższym) szczeblu, a różnica „wypchnięty (zwykle 4★) − następca z rynku (~3★)” jest mała; w wariancie 1 jakość
spływa po prostu z I ligi do Ekstraklasy. Ponad-sufitowi, którzy wcześniej znikali, teraz zasilają wyższy szczebel (I liga +0,55).
Żeby osiągnąć ±0,3★, potrzebny jest odpływ POZA szczeble 1–3: (a) wyjazd za granicę / do kadry (osoba opuszcza piramidę —
np. na rynek sztabu albo do puli „zagranica”), (b) spadek formy po 58–60 r.ż. (odrzucone przez decyzję), albo (c) start świata
w stanie ustalonym. Do decyzji koordynatora.

## P1 — wariant (a) (MODEL GRY, decyzja koordynatora) — w kodzie

* 5★ na sufitie (szczeble 1–2) z szansą 12%/sezon WYCHODZI z piramidy (zagranica / sztab reprezentacji / przerwa):
  `s.sztabPozaPiramida`, osoba zachowuje id, imię i historię, po 1–3 sezonach wraca jako kandydat na rynek sztabu
  (`sztabWolni`). Ponad sufit (35%) — odchodzi na rynek sztabu (wcześniej znikała). Przejście do innego klubu piramidy
  (pierwsza wersja P1) usunięte.
* Następca na sufitie: poziom TYPOWY dla szczebla (`standardSztabu` zaokrąglony losowo), z minimum licencyjnym, z ziarna.
* Hak finansów (do akceptacji S6): `sztab.ts: dopasujDoBudzetuAI` — roczny koszt etatów sztabu po zatrudnieniu ≤ 2,5 × kasa
  klubu (tylko odczyt); gdy nie stać — kandydat słabszy, nie niżej niż minimum licencyjne. Stosowane przy następcy,
  rotacji po umowie i obsadzie wakatów klubów AI.
* Nowa kontrola K7: wzrost pensji sztabu klubu s0→sN ≤ wzrost średniej kasy klubów szczebla + 10 p.p.

Sonda (ziarno 2026, 10 sezonów), jakość szczebla (średnia ról) s0 → s10:

| szczebel | przed | P1 v1 (inny klub piramidy) | P1 (a) |
|---|---|---|---|
| 1 | 3,63 → 3,99 (+0,36) | 3,63 → 4,06 (+0,43) | 3,63 → 3,84 (+0,21; maks. 0,26) |
| 2 | 3,38 → 3,92 (+0,54) | 3,38 → 3,93 (+0,55) | 3,38 → 3,42 (+0,04; maks. 0,37) |
| 3 | 2,99 → 3,29 (+0,30) | 2,99 → 3,21 (+0,22) | 2,99 → 3,22 (+0,24; maks. 0,28) |

K1 ✗ formalnie: s10 w ±0,3 na 1–3, ale I liga w jednym sezonie +0,37 i dwie role III ligi > 0,5 (fizjo 0,54, kondycja 0,79).
K2 ✓, K3 ✓, K4 ✗ (II liga etat +37%, pensja/stawka 1,28 — spadkowicze, P2), K5 ✗ (17% etatów ponad sufit w s10 na
szczeblach 5–7 — ponad-sufitowi z szansą 35% bez zmian), K6 ✓, K7 ✓ (sztab +9…+48%, kasa +132…+207%).

## Tabele (sezon × szczebel)

Szczeble: 1 Ekstraklasa, 2 I liga, 3 II liga, 4 III liga, 5 IV liga, 6 V liga/okręgówka, 7 klasa A. Role: as asystent,
br trener bramkarzy, fz fizjoterapeuta, kd trener przygotowania, an analityk, sk skaut. Szczeble 8–9 (klasa B/C) nie mają ról w `roleDlaPoziomu`; pojedyncze etaty mają tam tylko spadkowicze z klasy A.

### Przebieg 2 — po poprawkach (commity ab98cd69b, e2606bc71)

**Standard szczebla** (średni poziom roli, wakat = 0 — `standardSztabu`):

| szcz./rola | s0 | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 | s9 | s10 | Δ s0→s10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 as | 4.22 | 4.28 | 4.28 | 4.33 | 4.33 | 4.56 | 4.56 | 4.44 | 4.44 | 4.50 | 4.33 | +0.11 |
| 1 br | 4.22 | 4.33 | 4.44 | 4.44 | 4.56 | 4.39 | 4.33 | 4.28 | 4.39 | 4.44 | 4.39 | +0.17 |
| 1 fz | 3.78 | 3.94 | 3.89 | 4.11 | 4.11 | 3.89 | 3.83 | 3.83 | 4.00 | 3.78 | 4.00 | +0.22 |
| 1 kd | 2.94 | 3.22 | 3.39 | 3.50 | 3.28 | 3.44 | 3.72 | 3.67 | 3.89 | 4.00 | 3.94 | +1.00 |
| 1 an | 3.50 | 3.44 | 3.72 | 3.28 | 3.56 | 3.78 | 3.61 | 3.50 | 3.83 | 3.72 | 3.78 | +0.28 |
| 1 sk | 3.11 | 3.17 | 3.56 | 3.33 | 3.17 | 3.06 | 3.39 | 3.17 | 3.39 | 3.67 | 3.50 | +0.39 |
| 2 as | 4.11 | 4.11 | 4.22 | 4.28 | 4.28 | 4.11 | 4.33 | 4.22 | 4.28 | 4.44 | 4.56 | +0.44 |
| 2 br | 3.06 | 3.00 | 3.28 | 3.72 | 3.89 | 3.94 | 4.06 | 4.06 | 4.11 | 4.00 | 4.17 | +1.11 |
| 2 fz | 3.56 | 3.33 | 3.61 | 3.44 | 3.78 | 3.78 | 3.94 | 4.00 | 3.89 | 3.78 | 3.94 | +0.39 |
| 2 kd | 3.06 | 3.11 | 3.06 | 3.61 | 3.61 | 3.78 | 3.61 | 3.61 | 3.28 | 3.44 | 3.50 | +0.44 |
| 2 an | 3.33 | 3.39 | 3.28 | 3.83 | 3.50 | 3.50 | 3.56 | 3.33 | 3.28 | 3.33 | 3.67 | +0.33 |
| 2 sk | 3.17 | 3.28 | 3.33 | 3.50 | 4.00 | 4.28 | 3.72 | 3.94 | 3.67 | 3.39 | 3.67 | +0.50 |
| 3 as | 4.00 | 4.00 | 4.00 | 4.06 | 4.31 | 4.19 | 4.06 | 4.06 | 4.12 | 4.12 | 4.12 | +0.12 |
| 3 br | 2.38 | 2.50 | 2.81 | 3.06 | 3.19 | 3.00 | 3.00 | 3.12 | 3.19 | 3.06 | 3.12 | +0.75 |
| 3 fz | 3.06 | 3.19 | 3.62 | 3.69 | 3.44 | 3.50 | 3.12 | 2.94 | 3.19 | 3.12 | 3.25 | +0.19 |
| 3 kd | 2.62 | 2.56 | 2.81 | 2.62 | 3.31 | 3.12 | 3.12 | 3.25 | 3.44 | 2.75 | 2.88 | +0.25 |
| 3 an | 2.88 | 3.25 | 3.19 | 3.06 | 3.06 | 2.94 | 2.69 | 3.19 | 2.75 | 3.31 | 3.06 | +0.19 |
| 4 as | 3.13 | 3.13 | 3.62 | 3.56 | 3.50 | 3.06 | 3.06 | 3.06 | 3.18 | 3.29 | 2.89 | -0.24 |
| 4 br | 2.67 | 2.60 | 3.12 | 3.38 | 3.19 | 2.88 | 3.12 | 3.29 | 3.29 | 2.71 | 2.61 | -0.06 |
| 4 fz | 2.73 | 3.00 | 2.88 | 3.00 | 2.94 | 2.62 | 2.69 | 2.53 | 2.35 | 2.76 | 2.72 | -0.01 |
| 4 kd | 2.93 | 3.07 | 3.12 | 3.06 | 3.12 | 2.81 | 2.88 | 2.76 | 2.82 | 3.00 | 3.17 | +0.23 |
| 5 as | 2.25 | 2.50 | 2.50 | 2.56 | 2.62 | 2.59 | 2.41 | 2.62 | 2.56 | 2.94 | 2.47 | +0.22 |
| 5 br | 2.31 | 2.38 | 2.19 | 2.38 | 2.25 | 2.24 | 2.35 | 2.25 | 2.50 | 2.44 | 2.40 | +0.09 |
| 5 fz | 2.44 | 2.44 | 2.19 | 2.19 | 2.69 | 2.41 | 2.53 | 2.56 | 2.69 | 2.44 | 2.73 | +0.30 |
| 6 as | 1.13 | 1.67 | 2.12 | 2.31 | 2.19 | 2.53 | 2.00 | 1.93 | 2.00 | 1.50 | 1.81 | +0.68 |
| 6 fz | 1.53 | 1.73 | 1.88 | 1.44 | 1.44 | 2.00 | 1.53 | 1.60 | 1.93 | 1.38 | 1.81 | +0.28 |
| 7 as | 0.92 | 1.14 | 0.93 | 1.00 | 1.36 | 1.43 | 1.71 | 1.77 | 1.57 | 1.69 | 1.64 | +0.72 |

**Wakaty ról z roleDlaPoziomu, %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0 | 0 | 0 | 0 | 0 | 30 | 38 |
| s1 | 0 | 0 | 0 | 0 | 0 | 13 | 36 |
| s2 | 0 | 0 | 0 | 0 | 0 | 16 | 43 |
| s3 | 0 | 0 | 0 | 0 | 0 | 22 | 43 |
| s4 | 0 | 0 | 0 | 0 | 0 | 19 | 29 |
| s5 | 0 | 0 | 0 | 0 | 0 | 3 | 21 |
| s6 | 0 | 0 | 0 | 0 | 0 | 17 | 14 |
| s7 | 0 | 0 | 0 | 0 | 0 | 10 | 8 |
| s8 | 0 | 0 | 0 | 0 | 0 | 7 | 21 |
| s9 | 0 | 0 | 0 | 0 | 0 | 22 | 23 |
| s10 | 0 | 0 | 0 | 0 | 0 | 16 | 21 |

**Kluby AI z licencją (wymogiLicencyjne), %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s1 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s2 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s3 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s4 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s5 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s6 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s7 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s8 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s9 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s10 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |

**Średnia pensja etatu, zł/kolejkę** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 10250 | 5624 | 3586 | 1703 | 942 | 339 | 215 |
| s1 | 10476 | 6020 | 4073 | 1924 | 1007 | 395 | 289 |
| s2 | 11648 | 6232 | 4198 | 2219 | 960 | 593 | 269 |
| s3 | 11296 | 7561 | 5101 | 2302 | 1104 | 574 | 290 |
| s4 | 12052 | 7729 | 5016 | 2704 | 1231 | 631 | 353 |
| s5 | 11964 | 8086 | 4816 | 1937 | 1154 | 703 | 274 |
| s6 | 12171 | 8487 | 4217 | 1958 | 1097 | 604 | 304 |
| s7 | 11745 | 8106 | 4258 | 1854 | 1176 | 407 | 276 |
| s8 | 12119 | 7586 | 4645 | 1997 | 1339 | 479 | 300 |
| s9 | 12451 | 7721 | 4629 | 2108 | 1261 | 438 | 348 |
| s10 | 12459 | 8518 | 4432 | 2141 | 1134 | 556 | 348 |

**Średnia pensja sztabu klubu, zł/kolejkę** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 61502 | 33744 | 17931 | 6813 | 2825 | 474 | 132 |
| s1 | 62859 | 36121 | 21128 | 7823 | 3083 | 711 | 206 |
| s2 | 69889 | 37392 | 22038 | 9153 | 2999 | 1112 | 173 |
| s3 | 67779 | 45367 | 26778 | 9497 | 3450 | 1004 | 228 |
| s4 | 72313 | 46376 | 26650 | 11494 | 4078 | 1222 | 328 |
| s5 | 71783 | 48513 | 26188 | 8353 | 3868 | 1687 | 254 |
| s6 | 73027 | 50923 | 22928 | 8200 | 3677 | 1289 | 326 |
| s7 | 70471 | 48633 | 22884 | 7632 | 3821 | 896 | 297 |
| s8 | 72711 | 45513 | 25256 | 8341 | 4269 | 1054 | 257 |
| s9 | 74707 | 46323 | 25459 | 9176 | 4177 | 849 | 348 |
| s10 | 74752 | 51108 | 24653 | 9753 | 3779 | 1181 | 324 |

**Pensja / stawka szczebla (1 = po stawce swojej ligi)** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| s1 | 0.94 | 1.09 | 0.93 | 1.08 | 0.96 | 1.11 | 1.00 |
| s2 | 0.97 | 1.05 | 0.91 | 1.09 | 0.94 | 1.10 | 1.00 |
| s3 | 0.94 | 1.09 | 0.93 | 1.03 | 0.98 | 1.07 | 1.00 |
| s4 | 0.97 | 1.04 | 0.89 | 1.13 | 0.98 | 1.22 | 1.00 |
| s5 | 0.97 | 1.07 | 0.93 | 1.09 | 0.96 | 1.30 | 1.00 |
| s6 | 0.96 | 1.09 | 0.91 | 1.04 | 0.94 | 1.34 | 1.00 |
| s7 | 0.97 | 1.06 | 0.91 | 1.01 | 0.93 | 1.09 | 1.00 |
| s8 | 0.95 | 1.07 | 0.92 | 1.04 | 0.95 | 1.15 | 1.00 |
| s9 | 0.95 | 1.09 | 0.93 | 1.09 | 0.92 | 1.13 | 1.00 |
| s10 | 0.95 | 1.08 | 0.94 | 1.11 | 0.94 | 1.14 | 1.00 |

**Rotacja (etaty z nową osobą), %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| s1 | 0 | 3 | 20 | 28 | 22 | 30 | 20 |
| s2 | 10 | 7 | 30 | 38 | 26 | 27 | 0 |
| s3 | 9 | 21 | 31 | 26 | 26 | 11 | 27 |
| s4 | 9 | 12 | 28 | 29 | 34 | 29 | 15 |
| s5 | 22 | 13 | 33 | 48 | 30 | 28 | 38 |
| s6 | 8 | 6 | 36 | 30 | 21 | 22 | 27 |
| s7 | 16 | 14 | 38 | 34 | 23 | 36 | 29 |
| s8 | 10 | 8 | 33 | 38 | 25 | 21 | 17 |
| s9 | 15 | 9 | 39 | 35 | 28 | 29 | 31 |
| s10 | 14 | 13 | 31 | 39 | 28 | 18 | 23 |

**Średni wiek specjalisty** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 45.2 | 46.5 | 49.0 | 46.4 | 45.7 | 46.8 | 46.8 |
| s1 | 47.3 | 47.6 | 48.6 | 47.1 | 46.7 | 47.3 | 47.5 |
| s2 | 47.1 | 48.8 | 50.3 | 46.2 | 47.0 | 49.5 | 49.3 |
| s3 | 47.2 | 47.6 | 48.8 | 47.2 | 48.8 | 48.1 | 52.3 |
| s4 | 47.6 | 48.9 | 49.0 | 48.2 | 48.8 | 50.0 | 51.8 |
| s5 | 49.1 | 49.1 | 49.8 | 49.3 | 49.8 | 50.1 | 53.2 |
| s6 | 48.5 | 48.8 | 50.4 | 49.1 | 49.5 | 50.3 | 52.1 |
| s7 | 48.5 | 49.3 | 48.8 | 50.8 | 49.9 | 51.2 | 50.1 |
| s8 | 48.7 | 49.4 | 48.9 | 48.3 | 50.2 | 53.5 | 52.1 |
| s9 | 48.8 | 49.6 | 48.1 | 49.4 | 48.8 | 50.8 | 47.6 |
| s10 | 49.7 | 49.5 | 48.8 | 49.7 | 50.3 | 50.4 | 52.7 |

**Etaty ponad sufit szczebla, %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| s1 | 0.0 | 0.0 | 6.0 | 0.0 | 2.0 | 0.0 | 10.0 |
| s2 | 0.0 | 0.0 | 4.8 | 0.0 | 8.0 | 6.7 | 11.1 |
| s3 | 0.0 | 0.0 | 13.1 | 3.0 | 12.0 | 7.1 | 9.1 |
| s4 | 0.0 | 0.0 | 12.9 | 8.8 | 15.1 | 6.5 | 23.1 |
| s5 | 0.0 | 0.0 | 11.5 | 1.4 | 14.0 | 8.3 | 0.0 |
| s6 | 0.0 | 0.0 | 5.7 | 1.5 | 12.3 | 3.1 | 6.7 |
| s7 | 0.0 | 0.0 | 5.8 | 1.4 | 11.5 | 0.0 | 0.0 |
| s8 | 0.0 | 0.0 | 9.2 | 5.6 | 11.8 | 0.0 | 0.0 |
| s9 | 0.0 | 0.0 | 9.1 | 5.4 | 13.2 | 0.0 | 15.4 |
| s10 | 0.0 | 0.0 | 7.9 | 4.9 | 6.0 | 2.9 | 15.4 |


### Przebieg 1 — przed poprawkami (commit 560ba022d)

**Standard szczebla** (średni poziom roli, wakat = 0 — `standardSztabu`):

| szcz./rola | s0 | s1 | s2 | s3 | s4 | s5 | s6 | s7 | s8 | s9 | s10 | Δ s0→s10 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 as | 4.22 | 4.28 | 4.33 | 4.28 | 4.33 | 4.33 | 4.44 | 4.56 | 4.61 | 4.61 | 4.50 | +0.28 |
| 1 br | 4.22 | 4.33 | 4.33 | 4.50 | 4.50 | 4.50 | 4.56 | 4.50 | 4.61 | 4.44 | 4.44 | +0.22 |
| 1 fz | 3.78 | 3.94 | 4.06 | 3.78 | 3.78 | 3.67 | 3.83 | 3.67 | 3.89 | 3.94 | 3.94 | +0.17 |
| 1 kd | 2.94 | 3.22 | 3.39 | 3.33 | 3.39 | 3.28 | 3.72 | 4.11 | 3.83 | 4.17 | 3.72 | +0.78 |
| 1 an | 3.50 | 3.44 | 3.44 | 3.44 | 3.72 | 3.39 | 3.72 | 3.72 | 3.72 | 3.78 | 3.72 | +0.22 |
| 1 sk | 3.11 | 3.17 | 3.33 | 3.61 | 3.67 | 3.67 | 3.83 | 3.39 | 3.17 | 3.28 | 2.94 | -0.17 |
| 2 as | 4.11 | 4.11 | 4.28 | 4.39 | 4.33 | 4.28 | 4.50 | 4.39 | 4.39 | 4.44 | 4.44 | +0.33 |
| 2 br | 3.06 | 3.00 | 3.56 | 3.67 | 4.17 | 3.78 | 3.50 | 3.72 | 3.78 | 3.78 | 3.83 | +0.78 |
| 2 fz | 3.56 | 3.33 | 3.72 | 3.78 | 4.00 | 4.00 | 3.72 | 4.06 | 3.89 | 3.89 | 3.89 | +0.33 |
| 2 kd | 3.06 | 3.11 | 2.94 | 3.17 | 3.28 | 3.33 | 3.61 | 3.56 | 3.89 | 3.61 | 3.44 | +0.39 |
| 2 an | 3.33 | 3.39 | 3.22 | 3.50 | 3.17 | 3.22 | 3.00 | 2.83 | 3.11 | 3.06 | 3.17 | -0.17 |
| 2 sk | 3.17 | 2.72 | 3.11 | 2.72 | 2.78 | 3.39 | 2.72 | 2.28 | 2.39 | 2.22 | 2.06 | -1.11 |
| 3 as | 4.00 | 4.00 | 4.00 | 4.12 | 4.06 | 4.12 | 4.24 | 4.06 | 4.06 | 4.06 | 4.22 | +0.22 |
| 3 br | 2.38 | 2.62 | 2.71 | 3.18 | 2.82 | 2.82 | 3.18 | 2.94 | 2.78 | 2.78 | 2.61 | +0.24 |
| 3 fz | 3.06 | 3.19 | 2.88 | 3.06 | 3.24 | 3.35 | 3.18 | 3.24 | 3.39 | 3.06 | 2.94 | -0.12 |
| 3 kd | 2.62 | 2.56 | 2.47 | 2.53 | 2.41 | 2.41 | 2.65 | 2.82 | 3.06 | 2.78 | 2.67 | +0.04 |
| 3 an | 2.88 | 2.62 | 2.12 | 2.12 | 2.41 | 1.88 | 1.76 | 1.94 | 1.44 | 1.56 | 1.28 | -1.60 |
| 4 as | 3.13 | 3.13 | 3.19 | 2.94 | 3.18 | 2.88 | 3.29 | 3.28 | 3.11 | 3.28 | 3.28 | +0.14 |
| 4 br | 2.67 | 2.60 | 2.75 | 2.94 | 3.00 | 2.76 | 2.71 | 2.78 | 2.44 | 2.56 | 2.61 | -0.06 |
| 4 fz | 2.73 | 3.00 | 3.19 | 3.12 | 2.94 | 3.06 | 3.12 | 2.83 | 2.83 | 2.83 | 2.67 | -0.07 |
| 4 kd | 2.93 | 2.93 | 2.94 | 2.62 | 2.29 | 2.65 | 2.65 | 2.06 | 2.22 | 2.33 | 2.56 | -0.38 |
| 5 as | 2.25 | 2.19 | 2.69 | 2.38 | 2.38 | 2.29 | 2.18 | 1.81 | 2.06 | 1.88 | 1.94 | -0.31 |
| 5 br | 2.31 | 1.75 | 1.38 | 1.25 | 1.44 | 1.47 | 1.18 | 1.38 | 1.18 | 1.00 | 1.06 | -1.25 |
| 5 fz | 2.44 | 2.19 | 2.44 | 2.44 | 2.69 | 2.53 | 2.53 | 2.38 | 2.24 | 1.82 | 2.19 | -0.25 |
| 6 as | 1.13 | 1.33 | 1.13 | 1.25 | 0.93 | 1.40 | 0.93 | 1.27 | 1.20 | 0.93 | 1.25 | +0.12 |
| 6 fz | 1.53 | 1.33 | 1.40 | 1.19 | 0.87 | 1.13 | 0.73 | 0.67 | 0.80 | 0.93 | 0.69 | -0.85 |
| 7 as | 0.92 | 0.93 | 0.79 | 0.64 | 0.86 | 0.57 | 0.71 | 0.29 | 0.29 | 0.31 | 0.29 | -0.64 |

**Wakaty ról z roleDlaPoziomu, %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0 | 0 | 0 | 0 | 0 | 30 | 38 |
| s1 | 0 | 3 | 5 | 2 | 17 | 30 | 50 |
| s2 | 0 | 2 | 7 | 2 | 12 | 33 | 57 |
| s3 | 0 | 4 | 8 | 2 | 19 | 47 | 57 |
| s4 | 0 | 5 | 7 | 3 | 15 | 60 | 50 |
| s5 | 0 | 3 | 8 | 0 | 20 | 43 | 71 |
| s6 | 0 | 6 | 8 | 3 | 18 | 60 | 71 |
| s7 | 0 | 8 | 7 | 6 | 23 | 57 | 86 |
| s8 | 0 | 7 | 10 | 3 | 22 | 53 | 86 |
| s9 | 0 | 6 | 10 | 3 | 33 | 57 | 85 |
| s10 | 0 | 7 | 11 | 6 | 27 | 53 | 86 |

**Kluby AI z licencją (wymogiLicencyjne), %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s1 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s2 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s3 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s4 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s5 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s6 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| s7 | 100 | 100 | 94 | 100 | 100 | 100 | 100 |
| s8 | 100 | 100 | 94 | 100 | 100 | 100 | 100 |
| s9 | 100 | 100 | 89 | 100 | 100 | 100 | 100 |
| s10 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |

**Średnia pensja etatu, zł/kolejkę** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 10250 | 5624 | 3586 | 1703 | 942 | 339 | 215 |
| s1 | 10476 | 6021 | 4218 | 1946 | 1017 | 398 | 308 |
| s2 | 10644 | 7183 | 3487 | 2111 | 1140 | 416 | 309 |
| s3 | 11446 | 7392 | 4575 | 1945 | 1233 | 564 | 282 |
| s4 | 11727 | 8157 | 4214 | 1896 | 1190 | 480 | 267 |
| s5 | 11177 | 8244 | 3901 | 1948 | 1268 | 714 | 300 |
| s6 | 12743 | 7997 | 4452 | 2186 | 1090 | 452 | 560 |
| s7 | 12456 | 8418 | 4476 | 2181 | 1103 | 649 | 300 |
| s8 | 12243 | 8817 | 4120 | 1894 | 1010 | 505 | 300 |
| s9 | 12466 | 8111 | 3967 | 2024 | 1005 | 619 | 300 |
| s10 | 11612 | 8422 | 4006 | 2384 | 828 | 519 | 300 |

**Średnia pensja sztabu klubu, zł/kolejkę** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 61502 | 33744 | 17931 | 6813 | 2825 | 474 | 132 |
| s1 | 62859 | 35121 | 20828 | 7783 | 2605 | 584 | 176 |
| s2 | 63867 | 42298 | 16615 | 8575 | 3063 | 611 | 154 |
| s3 | 68677 | 42708 | 22068 | 7900 | 3082 | 635 | 181 |
| s4 | 70364 | 46677 | 20576 | 7582 | 3122 | 384 | 191 |
| s5 | 67062 | 48089 | 18129 | 8021 | 3058 | 905 | 107 |
| s6 | 76458 | 45318 | 21215 | 8874 | 2756 | 392 | 200 |
| s7 | 74734 | 46297 | 21591 | 8844 | 2619 | 605 | 43 |
| s8 | 73460 | 48984 | 18769 | 7786 | 2615 | 505 | 43 |
| s9 | 74793 | 45960 | 17853 | 8208 | 2188 | 619 | 46 |
| s10 | 69671 | 46791 | 18025 | 9536 | 1862 | 519 | 43 |

**Rotacja (etaty z nową osobą), %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| s1 | 0 | 0 | 16 | 27 | 7 | 14 | 0 |
| s2 | 10 | 7 | 26 | 38 | 19 | 27 | 0 |
| s3 | 12 | 11 | 27 | 38 | 18 | 33 | 0 |
| s4 | 9 | 12 | 29 | 38 | 21 | 17 | 20 |
| s5 | 17 | 11 | 37 | 26 | 20 | 32 | 20 |
| s6 | 13 | 13 | 31 | 25 | 28 | 8 | 0 |
| s7 | 14 | 9 | 30 | 26 | 18 | 21 | 0 |
| s8 | 13 | 17 | 32 | 38 | 34 | 27 | 50 |
| s9 | 7 | 15 | 25 | 22 | 8 | 13 | 0 |
| s10 | 10 | 10 | 31 | 29 | 25 | 19 | 0 |

**Średni wiek specjalisty** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 45.2 | 46.5 | 49.0 | 46.4 | 45.7 | 46.8 | 46.8 |
| s1 | 47.3 | 47.3 | 49.0 | 47.0 | 47.1 | 48.0 | 47.8 |
| s2 | 48.2 | 47.3 | 49.2 | 47.2 | 47.6 | 46.9 | 52.6 |
| s3 | 47.8 | 48.3 | 48.9 | 47.8 | 48.2 | 48.7 | 50.6 |
| s4 | 48.0 | 49.0 | 48.7 | 48.2 | 49.1 | 47.0 | 50.3 |
| s5 | 49.1 | 48.4 | 50.1 | 49.8 | 48.4 | 46.3 | 50.6 |
| s6 | 49.4 | 49.0 | 49.4 | 49.1 | 49.3 | 48.9 | 47.2 |
| s7 | 49.3 | 49.8 | 49.4 | 49.8 | 49.6 | 47.1 | 47.0 |
| s8 | 49.5 | 49.0 | 50.3 | 47.9 | 51.3 | 48.1 | 49.5 |
| s9 | 50.8 | 49.0 | 48.3 | 50.0 | 52.6 | 50.7 | 50.5 |
| s10 | 51.0 | 49.1 | 48.4 | 49.6 | 52.5 | 52.1 | 51.5 |

**Etaty ponad sufit szczebla, %** (sezon × szczebel):

| sezon | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| s0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| s1 | 0.0 | 0.0 | 6.3 | 0.0 | 2.4 | 0.0 | 12.5 |
| s2 | 0.0 | 0.0 | 2.5 | 1.5 | 14.0 | 0.0 | 14.3 |
| s3 | 0.0 | 0.0 | 11.0 | 1.5 | 15.0 | 5.6 | 11.1 |
| s4 | 0.0 | 0.0 | 6.0 | 2.9 | 9.5 | 8.3 | 10.0 |
| s5 | 0.0 | 0.0 | 6.3 | 4.3 | 14.6 | 10.5 | 0.0 |
| s6 | 0.0 | 0.0 | 11.1 | 2.9 | 11.6 | 0.0 | 20.0 |
| s7 | 0.0 | 0.0 | 11.0 | 5.5 | 10.5 | 7.1 | 0.0 |
| s8 | 0.0 | 0.0 | 7.3 | 2.7 | 4.5 | 0.0 | 0.0 |
| s9 | 0.0 | 0.0 | 6.2 | 5.5 | 2.7 | 0.0 | 0.0 |
| s10 | 0.0 | 0.0 | 6.2 | 6.9 | 0.0 | 0.0 | 0.0 |

## P1 — pomiar końcowy na finansach S6 (7b9e29354) i znane odchylenie (2.1.23)

Sonda 10 sezonów, ziarno 2026, jakość szczebla (średnia ról) s0 → s10:

| szczebel | s0 | s10 | Δ | maks. \|Δ\| w trakcie |
|---|---|---|---|---|
| 1 | 3,63 | 3,70 | +0,07 | 0,11 |
| 2 | 3,38 | 3,51 | +0,13 | 0,30 |
| 3 | 2,99 | 3,16 | +0,18 | **0,33** |

Wynik po 10 sezonach mieści się w celu ±0,3★ (decyzja koordynatora: liczy się wynik końcowy). K1 sondy pozostaje formalnie ✗.
Próg testera bez zmian. **Znane odchylenie:** jednorazowe wahanie 0,33 na szczeblu 3 (zaakceptowane) oraz trener bramkarzy
na szczeblu 4 (2,67 → 2,71, przejściowo maks. |Δ| 0,86). K7 ✓: pensje sztabu +0,6 / +21 / +33% przy kasie klubów +69 / +161 / +154%.

### Do 2.1.24
- K4: pensja etatu szczebli 2–4 +18–23% (próg +15%), pensja/stawka maks. 1,22.
- K5: specjaliści ponad sufit na szczeblach 5–7 (ostatni sezon do 15% etatów, przeżywalność 50%).
- Trener bramkarzy na szczeblu 4: przejściowe odchylenie do 0,86★.
