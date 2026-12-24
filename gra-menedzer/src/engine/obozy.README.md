# Obozy i okres przygotowawczy — wpływ na kondycję, zgranie, formę i urazy (MODEL GRY)

Opis mechaniki po wdrożeniu decyzji L1–L3 (sesja 5: przygotowanie zawodnika — `generatorOkresuPrzygotowawczego/przygotowanie.ts`).
Tester: `scripts/audyt-szkolenia/obozy.ts` (`npx tsx scripts/audyt-szkolenia/obozy.ts [--ziarna 1] [--od 2026] [--tygodnie 7]`,
ok. 1,5 min na ziarno).

**To MODEL GRY, nie przepis ani badanie.** Liczby pochodzą z silnika. Z literatury sportowej bierzemy tylko **kierunek**
efektów (bez przenoszenia liczb):
* po przerwie (urlop) wydolność tlenowa spada, a okres przygotowawczy ją odbudowuje (literatura o „detreningu”, np. Mujika
  i Padilla, Sports Med 2000);
* gwałtowny wzrost obciążeń (wysoki stosunek obciążenia ostrego do przewlekłego) zwiększa ryzyko urazów, a wysokie i
  stopniowo budowane obciążenie przewlekłe jest raczej ochronne w sezonie („paradoks prewencji”, Gabbett, Br J Sports Med 2016;
  podobne wyniki dla udziału w przygotowaniach w innych sportach drużynowych, Windt i in., Br J Sports Med 2017);
* w piłce zawodowej urazy na treningach są częstsze w okresie przygotowawczym niż na treningach w sezonie (UEFA Elite Club
  Injury Study, Ekstrand i in.);
* zgrupowanie poprawia spójność zespołu i atmosferę; efekt wysokości i klimatu jest w badaniach niejednoznaczny
  (w grze tylko mała premia).

## Gdzie to jest

| Element | Plik |
|---|---|
| ramy okresu (urlop, przygotowania wg szczebla) | `kalendarz.ts` (`okresyDlaPoziomu`), `generatorOkresuPrzygotowawczego/terminy.ts` |
| start okresu, dzień po dniu, sparingi | `okres.ts` (`rozpocznijOkres`, `dzienOkresu`, `rozegrajSparing`) |
| oferty obozów i ich efekty | `generatorOkresuPrzygotowawczego/oboz.ts` (`ofertyObozow`), `osrodki.ts` (miejsca) |
| stare, stałe obozy (zapisy sprzed generatora) | `okres.ts` (`OBOZY_PRZYG`) |
| plan dnia, zmęczenie, urazy przeciążeniowe | `generatorOkresuPrzygotowawczego/gra.ts` (`dzienPrzygotowanGen`), `fazy.ts` (`OBC`, `dzienTygodnia`) |
| plan obciążeń wybrany przez trenera | `generatorOkresuPrzygotowawczego/szczeble.ts` (`OBCIAZENIA`) |
| kluby AI | `generatorOkresuPrzygotowawczego/ai.ts` (`planyAI`, `efektPrzygotowanAI`), `rownowaga/kalendarzAI.ts` (morale), `rownowaga/rozwoj.ts` (rozwój) |
| przygotowanie (L1–L3): sufit kondycji, wyrównanie w rundzie, ochrona przed urazami mięśniowymi | `generatorOkresuPrzygotowawczego/przygotowanie.ts`; haki: `okres.ts`, `gra.ts`, `sezon.ts: tydzien`, `smaczki/dieta.ts`, `rownowaga/index.ts: odnowaPrzedMeczem`, `urazyMeczu.ts` |
| obóz akademii (`polityka.obozy`) | `akademia/rok.ts`: tylko finanse i kronika, **bez wpływu** na kondycję i urazy |

## Efekty — klub gracza

| Efekt | Wzór (MODEL GRY) | Gdzie |
|---|---|---|
| start okresu | kondycja +10 (maks. 100) | `okres.ts: rozpocznijOkres` |
| dzień urlopu | kondycja −0,8 (min. 55), forma × 0,97, morale +0,3 | `okres.ts: dzienOkresu` |
| powrót z urlopu (1. dzień przygotowań) | kondycja = min(kondycja, 72) | `okres.ts: dzienOkresu` |
| sufit kondycji w przygotowaniach (L1) | przyrost kondycji (trening, wolne, plan dnia, dieta, odnowa) do **sufitu z P** (łamana: P = 0 → 88, P = ⅓ → 95, P = 1 → 100; patrz „Sufit L1 — korekta”) liczonego z dotychczasowej pracy okresu; spadek i wartość już ponad sufitem bez zmian | `przygotowanie.ts: kondycjaWOkresie` |
| zwykły dzień treningowy | kondycja += (1,5 + **b.kondycja**) × mnK × styl trenera; zgranie += **b.zgranie** × 0,3; morale += **b.morale** × 0,2; rozwój: `rozwojTreningowy(0,1 + **b.rozwoj** × 0,1) × mnR` (b = efekty obozu w dniu obozu, inaczej 0) | `okres.ts: dzienOkresu` |
| dzień wolny / regeneracja (poza obozem) | kondycja += 1,5 × mnK (mnK = 1,5 / 1,4), morale +0,2 | `okres.ts: dzienOkresu` |
| mnK (mnożnik kondycji dnia) | wolne 1,5; regeneracja 1,4; badania 0,3; mikrocykl startowy (ostatnie ~12% okresu) 2 × plan; dwa treningi 1,35 × plan; inaczej 1 × plan | `gra.ts: dzienPrzygotowanGen` |
| plan obciążeń (mnożnik „plan”) | lekkie: kondycja ×0,75, rozwój ×0,85, uraz ×0,6, morale +0,15; zrównoważone ×1; wysokie: kondycja ×1,3, rozwój ×1,12, uraz ×1,9, morale −0,2 | `szczeble.ts: OBCIAZENIA` |
| efekty oferty obozu (na dzień) | kondycja: 2 (zagranica) / 1,4 (kraj) + 0,8 (wysokość ≥ 600 m) + 0,4 (góry); zgranie 4 / 3 / 2,5 (zgrupowanie weekendowe); morale 2 / 1,2 (morze, kurort) / 0 (góry) / 0,6; rozwój 0,45 (zagranica zimą) / 0,38 / 0,33 (wysokość) / 0,27 | `oboz.ts: ofertyObozow` |
| rytm dnia na obozie | szczeble z dwoma treningami (do III ligi): dwa treningi (OBC 1,75) poza środą i niedzielą; niedziela regeneracja (do 2. ligi) lub wolne | `fazy.ts: dzienTygodnia` |
| kto nie pojechał na obóz | trenuje w domu bez efektów obozu | `gra.ts` (`pozaObozem`), `okres.ts` (`obZ`) |
| sparing | zgranie +3 (+2 przy rotacji), forma +0,4 / +0,2 / −0,1 (Z/R/P, zakres −5…5), kondycja −6 (−4), min. 45 | `okres.ts: rozegrajSparing` |
| zmęczenie drużyny (ostre:przewlekłe) | zm = zm × 0,82 + OBC[typ dnia] × plan.kondycja; OBC: trening 1, dwa treningi 1,75, sparing 1,35, regeneracja 0,3, badania 0,4, wolne 0 | `gra.ts: dzienPrzygotowanGen`, `fazy.ts: OBC` |
| uraz przeciążeniowy na treningu (na zawodnika, dzień) — wspólny z AI | p = 0,0016 × OBC × plan.uraz × (1,35 w pierwszych 6 dniach) × (1 + max(0, zm − 6) × 0,2) × podatność × (1,15 upał) × (1,2 śnieg, od IV ligi) × (1,2 wiek ≥ 31); 70% lekkie; zimą murawa sztuczna | `przygotowanie.ts: szansaUrazuPrzygotowan` (wołane z `gra.ts` i `ai.ts`) |
| przygotowanie P (koniec okresu, na zawodnika) | P = ⅓ × u + ⅔ × o; u = obciążenie dni, w których trenował zdrowy i obecny (OBC × plan), / obciążenie planu zrównoważonego całego okresu (maks. 1; plan lekki ≈ 0,75); o = Σ premii kondycji obozu z dni obozu (efekty.kondycja × mnożnik dnia) / 16 (maks. 1). Bez przygotowań 0, pełny okres bez obozu ⅓, z pełnym obozem 1. Zapis `z.przygotowanie = { p, k0 (kolejka startu rundy), sez }` | `przygotowanie.ts`, `gra.ts: zakonczOkresGen` |
| sufit w rundzie (L1) | regeneracja tygodnia (i dieta, odnowa przed meczem) do sufitu z P (88 / 95 / 100) po 1. kolejce, potem liniowo do 100 po 5. kolejce (6. mecz rundy bez różnicy) | `przygotowanie.ts: kondycjaPoRegeneracji`, `sezon.ts: tydzien` |
| ochrona w meczu (L2) | urazy mięśniowe (`urazy.ts: URAZ_PRZECIAZENIOWY` — mięśnie, ścięgna, pachwina) × (1 − f), f = 0,18 × P przez kolejki 1–6 rundy, potem liniowo do 0 w 13.; pozostałe urazy bez zmian (szansa drużyny × (1 − f̄ × m), m ≈ 0,5 — udział mięśniowych; uraz mięśniowy zostaje z p = (1 − f)/(1 − f × m), inaczej losowany niemięśniowy) | `urazyMeczu.ts: szansaUrazuDruzyny, urazMeczowy` |
| obóz a forma | **brak bezpośredniego efektu** (forma tylko z urlopu i sparingów) | — |
| obóz a urazy | w okresie pośrednio (więcej dni z dwoma treningami → wyższe OBC i zmęczenie); w rundzie ochrona L2 przez P | — |
| koszt | koszt klubu (od IV ligi część dopłacają zawodnicy) | `oboz.ts: kosztObozu`, `gra.ts: wybierzObozGen` |

## Efekty — kluby AI

| Efekt | Wzór (MODEL GRY) | Gdzie |
|---|---|---|
| decyzja o obozie | szansa zagranicy/kraju wg szczebla (`PROFILE.zagr/kraj`) × 1,15 (kasa powyżej mediany) lub × 0,85; latem w eliminacjach UEFA bez zagranicy | `ai.ts: budujPlany` |
| dni przygotowań (L3) | ten sam rytm tygodnia szczebla co gracz (`fazy.ts: dzienTygodnia`, obóz, sparingi z planu AI, dzień przylotu), plan zrównoważony, zmęczenie drużyny jak u gracza | `ai.ts: efektPrzygotowanAI` |
| urazy treningowe w okresie (L3) | ta sama szansa co u gracza (`szansaUrazuPrzygotowan`, bez pogody dnia), los z ziarna kariery (`rng(ziarno, "uraz-ai", sezon, rodzaj, id)`, typ urazu w osobnym strumieniu `zLosem`); uraz trwający na start rundy — `nadajUraz` na resztę dni; dni urazu obniżają u | `ai.ts: efektPrzygotowanAI` |
| kondycja na start rundy (L1) | sufit z P (88 / 95 / 100, ta sama funkcja `sufitZPrzygotowania`) − 0…3 (zdrowi); P jak u gracza (u z dni zdrowia, o z premii obozu — `oboz.ts: efektKondycjiMiejsca`) | `ai.ts: efektPrzygotowanAI` |
| sufit w rundzie i ochrona (L1, L2) | te same funkcje co u gracza (`z.przygotowanie`) | `sezon.ts`, `urazyMeczu.ts` |
| zgranie | +2 + 2 × ob + min(4, 0,6 × sparingi) | `ai.ts: efektPrzygotowanAI` |
| forma | forma × 0,5 + szum (−0,36…+0,44) | `ai.ts: efektPrzygotowanAI` |
| morale | urlop +0,3/dzień, wolne +0,2, dzień medialny, prezentacja, chemia sztabu | `rownowaga/kalendarzAI.ts: moralePrzygotowanAI` |

## Sufit L1 — korekta (sesja 5, decyzja koordynatora, MODEL GRY)

Klub bez obozu też trenuje cały okres u siebie, więc kara za brak obozu była za duża (85 + 15 × P: pełny okres bez obozu 90,
z obozem 100 — 10 pkt różnicy na start ligi). Teraz `sufitZPrzygotowania(P)` to łamana z punktami
**P = 0 → 88** (bez przygotowań: uraz przez cały okres, dołączył po okresie), **P = ⅓ → 95** (pełny okres bez obozu)
i **P = 1 → 100** (pełny okres z dobrym obozem); pomiędzy liniowo (88 + 21 × P do ⅓, potem 95 + 7,5 × (P − ⅓)). Plan lekki
bez obozu (P ≈ 0,25) daje ok. 93. Parametry: `PRZYGOTOWANIE.sufitMin / sufitBezObozu / sufitMaks`. Wyrównanie w rundzie bez
zmian (do 100 po 5. kolejce), ochrona L2 bez zmian (zależy od P, nie od sufitu). Kluby AI — ta sama funkcja.
Kontrola L4 testera: ten sam świat i ziarno z modelem sprzed korekty i po — wyniki i urazy lig w kolejkach 1–6 (wyniki niżej).

Pomiar (ziarno 2026, 1. Liga, `obozy.ts`, 14/14 ✓, 135 s):

| Miara | przed (85 / 90 / 100) | po (88 / 95 / 100) |
|---|---|---|
| A bez obozu (pełny okres): kondycja na start | 89,9 | 94,8 |
| B obóz (Wysokie Tatry, 11 dni): kondycja na start | 98,4 | 98,8 |
| B − A na start → po 6 kolejkach | 8,5 → ~0 | 4,0 → 0,0 |
| kluby AI bez obozu / kraj / zagranica | 88,5 / 96,4 / 97,0 | 93,5 / 97,4 / 97,7 |
| L4: wszystkie ligi, kolejki 1–6 — mecze | 445 | 447 |
| L4: gole na mecz | 3,00 | 3,10 |
| L4: remisy | 26,5% | 26,0% |
| L4: zwycięstwa gospodarzy | 43,6% | 43,2% |
| L4: nowe urazy (zawodnicy lig) | 791 | 731 (−7,6%) |
| L4: średnia kondycja zawodników lig na start rundy | 91,6 | 95,1 |

Rozkład wyników bez zmian w granicach szumu dwóch przebiegów; urazów nieco mniej (wyższa kondycja w pierwszych kolejkach
— próg zmęczenia rzadziej przekraczany), w progu ±20%.

## Pomiar po wdrożeniu L1–L3 (ziarno 2026, 1. Liga, 7 tygodni sezonu, model sufitu 85 + 15 × P sprzed korekty) — 13/13 ✓

| Miara | A bez obozu | B obóz (Wysokie Tatry, 11 dni) | C obóz + plan wysoki |
|---|---|---|---|
| przygotowanie P (średnio / mediana B) | 0,31 | 0,92 / 1,00 | — |
| kondycja na start sezonu | 89,9 | 98,4 | 96,8 |
| kondycja po kolejkach 1–8 | 91,4 90,9 95,1 95,8 99,6 98,8 97,7 99,0 | 98,8 97,4 99,1 97,8 99,9 98,7 97,3 98,8 | — |
| urazy na treningach w okresie (34 zawodników) | 4 | 4 | 11 |

* L2 (Monte Carlo `urazMeczowy`, 30 000 losowań): przy P = 1 urazy mięśniowe −18,7% (wzór −18%), pozostałe +0,4%;
  P = ⅓ (pełny okres bez obozu) −5,9%; od 12. kolejki rundy bez ochrony.
* L3: kluby AI — 138 urazów treningowych na 3108 zawodników (0,04; kluby 1. Ligi 0,07, gracz A 0,12 — AI bez pogody dnia,
  niższe szczeble mniej treningów); kondycja na start: zagranica 97,0, kraj 96,4, bez obozu 88,5; przygotowanie u wszystkich;
  dwa przebiegi identyczne (deterministycznie z ziarna kariery).

## Pomiar z testera PRZED zmianą (1. Liga, Kraków, ziarno 2026, 33 dni przygotowań bez urlopu, bez sparingów)

Warianty: A bez obozu, B obóz (Wysokie Tatry, 11 dni, +3,2 kondycji na dzień), C obóz + plan wysoki.

| Miara | A | B | C |
|---|---|---|---|
| kondycja na start sezonu | 99,9 | 99,3 | 98,4 |
| maks. przewaga kondycji B − A w trakcie okresu | — | +6,7 pkt | — |
| dzień przygotowań z kondycją ≥ 95% | 14 | 12 | — |
| zgranie na start sezonu | 70,0 | 83,2 | 83,2 |
| forma | 0,14 | 0,12 | 0,03 |
| morale | 68,4 | 70,8 | 70,3 |
| urazy na treningach w okresie (34 zawodników) | 4 | 4 | 11 |
| urazy w 4 pierwszych tygodniach sezonu | 5 | 2 | 3 |
| kluby AI (sztuczny start z 60%): kondycja | bez obozu 84,3 | kraj 88,7 | zagranica 92,8 |

Trzy ziarna (2026, 2027, 2028; każde osobno `--ziarna 1 --od …`, ok. 1 min): 10/10 ✓ w każdym.

| Ziarno (obóz) | kondycja start A / B / C | maks. B − A w okresie | dzień ≥ 95% A / B | zgranie A / B | urazy okres A / B / C | urazy 4 tyg. sezonu A / B / C |
|---|---|---|---|---|---|---|
| 2026 (Wysokie Tatry, 11 dni) | 99,9 / 99,3 / 98,4 | +6,7 | 14 / 12 | 70,0 / 83,2 | 4 / 4 / 11 | 5 / 2 / 3 |
| 2027 (Kranjska Gora, 8 dni) | 99,1 / 99,2 / 99,1 | +6,9 | 14 / 12 | 64,1 / 73,7 | 3 / 3 / 5 | 8 / 4 / 3 |
| 2028 (Kitzbühel, 9 dni) | 99,0 / 99,1 / 97,9 | +6,9 | 15 / 13 | 70,0 / 80,8 | 4 / 4 / 9 | 8 / 6 / 6 |

Urazy w sezonie (A 21, B 12, C 12) są niższe po obozie we wszystkich trzech ziarnach, ale żaden wzór tego nie
przewiduje (L2) — to raczej inna ścieżka losowań (inne składy, inne zmęczenie meczowe) niż efekt modelu; mała próba.

Wnioski:
* **Kondycja:** obóz przyspiesza odbudowę kondycji (o ok. 2 dni do progu 95%), ale na start sezonu obie drużyny mają
  ~100% — przewaga znika na suficie (luka L1).
* **Zgranie:** obóz to jedyna trwała przewaga (+13 pkt na start sezonu).
* **Forma:** obóz nie wpływa (zgodnie z modelem).
* **Urazy:** obóz z planem zrównoważonym — tyle samo urazów (te same losowania dnia); plan wysoki — ok. 2,5 × więcej
  (zgodne z kierunkiem z literatury). W sezonie brak związku z przygotowaniami (luka L2).

## Luki modelu — stan

L1–L3 **wdrożone** w sesji 5 (opis wyżej; tabele „przed zmianą” zostają dla porównania). Stare zapisy: brak `z.przygotowanie`
(albo okres rozpoczęty przed zmianą — licznik bez pierwszego dnia przygotowań) = sufit 100 i brak ochrony, czyli zachowanie
sprzed zmiany; nowa wartość pojawia się po pierwszym pełnym okresie przygotowawczym. Poniżej pierwotne propozycje (historia):

* **L1 — sufit kondycji.** 33 dni × ≥ 1,5 pkt/dzień od 72% daje 100% także bez obozu, więc premia kondycji obozu
  (`efekty.kondycja`) nie przekłada się na start sezonu. Propozycja: osobny „poziom przygotowania” (np. `z.przygotowanie`,
  0–100, rośnie w okresie jak dziś kondycja, nie jest zerowany przez mecze, wygasa ~1 pkt/tydzień), stosowany w sezonie jako mały
  mnożnik regeneracji/zmęczenia (`zmeczenieMeczu.ts`). Wariant minimalny: w `okres.ts: dzienOkresu` ograniczyć kondycję
  w przygotowaniach do `95 + premia z obozu`, żeby obóz decydował o ostatnich punktach.
* **L2 — brak efektu ochronnego w sezonie.** Ryzyko urazu na treningu w sezonie (`generatorTreningu/rozliczenie.ts`, ok. linii 181)
  zależy od kondycji tylko progiem `< 55` (×1,3); ryzyko w meczu (`urazyMeczu.ts: szansaUrazuDruzyny`) nie zależy od przygotowań.
  Propozycja: w `rozliczenie.ts` mnożnik `(1 − 0,1 × min(1, przygotowanie / 100))` przez pierwsze 6 tygodni rundy (kierunek:
  przewlekłe obciążenie chroni), liczby do kalibracji testerem.
* **L3 — asymetria AI.** Kluby AI nie ponoszą urazów treningowych w okresie (tester: 0 urazów u ok. 3400 zawodników AI),
  gracz ma ok. 0,12 na zawodnika (0,32 przy planie wysokim). Propozycja: w `ai.ts: efektPrzygotowanAI` losować urazy
  lekkie z tą samą bazą co gracz (0,0016 × OBC × dni przygotowań, plan zrównoważony), np. `losujUraz(s, z, { lekki: true })`
  + `nadajUraz` z ziarnem `rng(ziarnoKariery(s), "uraz-ai", s.sezon, rodzaj, z.id)`.
* **L4 — obóz akademii** (`akademia/rok.ts`, `polityka.obozy`) — tylko saldo i kronika, bez wpływu na juniorów. Zgodne z opisem
  polityki (finanse), odnotowane dla porządku.
