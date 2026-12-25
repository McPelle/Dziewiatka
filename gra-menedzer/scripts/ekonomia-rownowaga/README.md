# Tester równowagi ekonomii gracz – AI

Odpowiada na pytanie: **czy przy tych samych decyzjach klub gracza kończy sezon z podobnym wynikiem finansowym jak
porównywalny klub AI?** Gracz gra jeden sezon samym „Dalej” (asystent decyduje), a księga operacji
(`src/engine/ksiegaFinansow`) rozbija wynik gracza i klubów AI jego ligi na kategorie.

```bash
cd gra-menedzer
npx tsx scripts/ekonomia-rownowaga/tester.ts                          # ziarna 2026,7,42 × Ekstraklasa, III liga, klasa B
npx tsx scripts/ekonomia-rownowaga/tester.ts --ziarna 7 --szczeble 1 --diag   # jedno ziarno + źródła (etykiety uzgodnień)
npx tsx scripts/ekonomia-rownowaga/tester.ts --prog 0.2 --prog-sredniej 0.1   # progi (domyślne)
```

Szczeble: numer poziomu (`1` = Ekstraklasa, `4` = III liga) albo `B` (klasa B na ścieżce `--sciezka`, domyślnie krakow-i).

**Izolacja przypadków (łatka 1.5).** Każdy przypadek szczebel × ziarno liczy się w osobnym procesie (`--jeden 8:7` — jeden
przypadek ręcznie). Generatory trzymają stan modułów między karierami (pamięć ostatnio użytych treści, liczniki), więc w
jednym procesie wynik szczebla zależał od kolejności: klasa A sama dawała −0,7%, a po szczeblach 5–7 −8,9%. Stary tryb:
`--wspolny-proces`. Wiersz szczebla podaje też **wynik sezonu gracza** (wynik operacyjny / budżet planu).
Łatka 1.6: przy każdym przypadku tester podaje też **udział „Pozostałych” w obrocie gracza** (wpływy + wydatki wszystkich
kategorii) — drobne pozycje realiów mają trafiać do właściwych kategorii (cel ≤ 3%).

## Co jest porównywane

- **Wynik operacyjny** = przychody − koszty bez transferów, bez „nadwyżki na inwestycje” AI (decyzje o wydawaniu) i bez
  nagród (zależą od wyniku sportowego; nagrody AI i gracza liczy ten sam kod — `nagrodyKoncaSezonuAI`, `premiaPucharuAI`).
- **Porównywalne AI** = 3 kluby ligi najbliższe budżetem planu i planowanymi wpływami z biletów (frekwencja).
- Różnica normalizowana budżetem planu gracza.

## Progi i uzasadnienie

- jedno ziarno: |różnica| ≤ **20%** budżetu — sezon to szum: miejsce w tabeli zmienia bilety i podział TV o kilka mln,
  a dobór 3 klubów AI potrafi trafić na Legię i Lecha (+6–9 mln zł wyniku samych biletów);
- średnia szczebla (3 ziarna): |różnica| ≤ **10%** — to mierzy przewagę systemową. Przed poprawką (audyt 9.12, pkt 1)
  gracz w Ekstraklasie miał ok. +60% budżetu przewagi (Górnik +35 mln vs AI +13 mln).
- spójność księgi: suma kategorii = zmiana kasy (tolerancja max(1000 zł, 1e-5 zmiany) na zaokrąglenia).

Wyjście: tabela kategorii (gracz vs średnia 3 AI), frekwencja, koszt ochrony i marża sklepu na widza,
z `--diag` — największe pozycje wg etykiet uzgodnień. Kod wyjścia 1 przy przekroczeniu progu.

Pomocnicza sonda `_sonda.ts <poziom|B> <ziarno>` wypisuje 12 dni z największym przyrostem kasy gracza wraz z
komunikatami ze skrzynki (szybkie znalezienie wpływu tylko-dla-gracza).

## Monitoring UEFA w karierze (`uefaKariera.ts`)

`npx tsx scripts/ekonomia-rownowaga/uefaKariera.ts [--ziarno 2026] [--klub "Lech Poznań"] [--placa 3]` — jeden sezon klubem
z pucharów UEFA: ostrzeżenia wskaźnika kosztów kadry, rozliczenie na przełomie sezonu, wpis w historii księgi, limit listy A.
`--placa 3` mnoży pensje kadry, żeby wymusić przekroczenie 70% i sprawdzić karę.

## P92 (2.1.18) — długa gra: `dziesiecSezonow.ts`

```bash
npx tsx scripts/ekonomia-rownowaga/dziesiecSezonow.ts --sezony 10 --kariery m   # menedżer (III liga), ~45–75 min
npx tsx scripts/ekonomia-rownowaga/dziesiecSezonow.ts --sezony 10 --kariery z   # zawodnik (start amator), ~40–60 min
```

N sezonów samym „Dalej” (kariera menedżera i zawodnika na tym samym świecie i ziarnie; kariery „grane” różnią się
tylko rozgrywaniem meczów — kod finansów jest wspólny). Na koniec sezonu: zmiana średniej pensji od startu, odsetek klubów
AI pod kreską, mediana i p90 salda AI względem rocznych przychodów planu, saldo klubu gracza, zakazy rejestracji,
restrukturyzacje i upadłości (`engine/nadzorFinansowy`). Progi: upadłości ≤ 1% aktywnych klubów na sezon, pod kreską
≤ 30%, mediana salda ≤ 3× przychodów, inflacja płac ≤ +60% w N sezonów, saldo klubu gracza ≤ max(1, 2× p90 AI).
W `wszystkie.sh` — 3 sezony (limit 1500 s na tester).

Wynik 22.12.2026 (ziarno 2026, 10 sezonów 2026–2035):

| | pensje (zmiana) | AI pod kreską | saldo AI mediana / p90 | klub gracza | zakazy / restrukturyzacje / upadłości |
|---|---|---|---|---|---|
| menedżer | −2,9% … +5,0% | 0–4,3% | 0,15–0,30 / 0,33–0,54 | 0,03–0,33 | 0 / 0 / 0 |
| zawodnik — przed poprawką | −4,1% … −1,0% | 0–1,5% | 0,14–0,30 / 0,30–0,49 | **0,15 → 2,15 (rośnie bez końca)** | 0 / 0 / 0 |
| zawodnik — po poprawce | −4,4% … −2,2% | 0–1,5% | 0,14–0,31 / 0,30–0,51 | 0,15–0,67 (stabilne) | 0 / 0 / 0 |

Problem znaleziony: klub postaci w karierze zawodnika (zarządzany „przez AI”, bez decyzji gracza) nie miał hamulca
akumulacji, który mają kluby AI (`hamulecNadwyzki` — nadwyżka ponad 25% budżetu idzie w obiekt, młodzież, premie), więc
po 5 sezonach trzymał ponad 2× roczne przychody. Poprawka: ten sam hamulec dla tego klubu (`finanseKolejkiAI` w sezon.ts).
Kariera menedżera bez zmian (wydatki to decyzje gracza). Bez masowych upadłości i bez nieograniczonych pieniędzy.

## `--kasa` — kasa klubów AI na szczeblach 1–9 (pytanie S5, 24.12.2026)

`npx tsx scripts/ekonomia-rownowaga/dziesiecSezonow.ts --sezony 10 --kariery m --kasa [--ziarno 7]` — na start i po każdym
sezonie: mediana i p90 kasy, zmiana mediany od startu, kasa/przychody planu (mediana, p90), odsetek klubów z kasą > 1× i > 2×
przychodów; sztab: plan „sztab”/przychody, roczny koszt etatów (pensje `k.sztab` × kolejki)/przychody, odsetek klubów z etatami
> 2,5 × kasa (próg haka `dopasujDoBudzetuAI`).

Wynik (ziarna 2026 i 7, 2026–2035, mediana kasa/przychody start → koniec): szczeble 1–4 0,09–0,13 → 0,03–0,22,
5–6 0,12–0,13 → 0,18–0,31, 7–9 0,07–0,14 → 0,31–0,37; kasa > 2× przychodów: 0% wszędzie, > 1×: 0% (raz 7% w klasie B).
Wzrost mediany kasy o +100–500% na szczeblach 5–9 to dojście z kasy startowej (`KASA_START`, ~10–25% budżetu × los 0,6–1,5)
do równowagi hamulca akumulacji (`hamulecNadwyzki`, ~25–35% budżetu), nie nieograniczona akumulacja — po 3. sezonie płasko.

## 2.1.20 — Ekstraklasa −11,5% → −2,9%

Przyczyna: sponsorzy gracza zrywali umowy z klauzuli etycznej po „aferach”, których klub nie popełnił. `skanujSkandale`
(generatorSponsorow/haki.ts) brał każdą świeżą wiadomość pasującą do wzorca — w tym szkolenie z uczciwości rozgrywek
(słowo „korupcja” w treści, w każdym sezonie około 17. dnia) i zamknięty stadion RYWALA, na którym klub gracza grał jako
gość. W Ekstraklasie odchodził tak sponsor główny (np. 4,6 mln zł z 14 mln umów), a kluby AI dostawały pełny plan.
Poprawka: tylko afery własnego klubu (komunikaty organu dyscyplinarnego, wiadomości z nazwą/stadionem klubu lub „nasz”).

Pomiar 22.12.2026 (ziarna 2026, 7, 42): Ekstraklasa −10,4 / −8,8 / −11,4% → **−2,7 / +2,9 / −9,0%, średnia −2,9%**;
III liga (szczebel 4) średnia +9,2% (2026: +16,4%, bez poprawki +11,6%) — w progu, ale blisko; 3 sezony `dziesiecSezonow`
(m i z) bez zmian względem 2.1.19. Pozostaje asymetria: zdarzenie „sponsor chce zerwać umowę” (generatorWydarzen,
domyślnie „rozstanie za porozumieniem”) i upadłości sponsorów dotyczą tylko klubu gracza (ok. 1–3 mln zł w Ekstraklasie).
Czas `rozliczPremieKontraktowe` (2.1.19, wszystkie kluby): ok. 1,4 ms na kolejkę przy 3263 zawodnikach.

## 2.1.21 — skala GT Ekstraklasy i I ligi (`dziesiecSezonow.ts --poziomy`, `skalaGT.ts`)

`--poziomy` wypisuje na koniec sezonu dla szczebli 1–4: przychody planu na klub, fundusz płac zawodników, płace/przychody,
sprzedaże zawodników szczebla (w tym za granicę) i średnią kasę. Mnożniki skali i źródła: `generatorFinansow/README.md`.
`skalaGT.ts` (~2 min) sprawdza przejście starego zapisu (`migrujSkaleGT`) i podaje medianę pensji szczebla.

Kariera menedżera, ziarno 2026, średnie z 10 sezonów (mln zł; GT 2025/26 bez transferów — plan nie zawiera transferów):

| szczebel | przychody planu / klub | płace zawodników / klub | płace/przychody | sprzedaże szczebla / sezon (za granicę) |
|---|---|---|---|---|
| Ekstraklasa przed | 48,0 | 14,2 | 0,30 | 55 (13 wyjazdów, 20) |
| Ekstraklasa po | 74,8 | 33,7 | 0,45 (+ sztab ≈ 0,6) | 107 (11 wyjazdów, 66) |
| GT Ekstraklasa | ≈ 71 | ≈ 33–36 (z ~46 mln płac) | ≈ 0,61 wszystkie płace | 301 |
| I liga przed | 12,0 | 4,5 | 0,37 | 18 |
| I liga po | 20,8 | 12,4 | 0,60 (+ sztab ≈ 0,7) | 16 |
| GT I liga | ≈ 18,9 | ≈ 16,6 wszystkie płace | ≈ 0,87 | 19 |

Długa gra (ziarno 2026, kariery m i z): 0 upadłości przed i po; AI pod kreską przed 0,7–4,9%, po 2,2–13,4% (próg 30%);
restrukturyzacje 1 → 3 (w 20 sezonach-karierach). II liga: płace/przychody 0,41 → 0,52 (spadkowicze z I ligi z wyższymi
kontraktami; klauzule spadkowe tną pensje do −35% na sezon). Luka: transfery Ekstraklasy ~1/3 GT — gra ma ~11 wyjazdów za granicę
na sezon (częstość bez zmian, żeby nie zmieniać kadr świata), średnio ~6 mln zł.

Próg „klub gracza ≤ max(1, 2× p90 AI)” po skali (ziarno 2026): z/2027 1,00 i z/2030 1,47. Przyczyna (rozbicie księgi
klubu postaci, Bibiczanka Bibice, klasa A, plan ~58 tys. zł): kategoria „transfery” +48,7 tys. zł (2027) i +59,9 tys. zł
(2030) — to nie solidarność od sprzedaży za granicę ×4, tylko losowe zdarzenie realia5 #9/#10, wyłącznie dla klubu gracza
(od II ligi w dół): wymyślony „wychowanek” przechodził między klubami zagranicznymi za 0,3–6 mln zł (tu 3,22 i 5,99 mln),
klub dostawał 1–1,5% kwoty. Ten sam strumień był przed skalą (2d1accb89: +22,2 / +31,2 / +36,9 tys. zł w 2026/2027/2029,
saldo 0,51–0,81 — próg nie pękł z przypadku); skala zmieniła tylko przebieg losowania. Kluby AI tych pieniędzy nie
dostawały. Poprawka (2.1.21): zdarzenie usunięte; wkład solidarnościowy z dalszych transferów za granicą liczy
`generatorRynku/zagranica.ts: dalszeTransferyZagranica` dla każdego klubu (gracz i AI) — tylko za zawodników, którzy
naprawdę wyjechali ze świata gry, udziały wg RSTP FIFA zał. 5 z lat szkolenia 12–23 (`udzialySolidarnosci`, ten sam podział
co `rozliczenieSzkoleniowe`); szansa dalszego transferu (0,2/sezon), kwota (×0,5–1,5 poprzedniej) i wiek końca (33) — MODEL.

Pomiar po poprawce (10 sezonów, kariery m i z): ziarno 2026 — OK, 0 upadłości, klub postaci 0,31–0,67 (p90 AI 0,27–0,41),
menedżer −0,05–0,31; ziarno 7 — OK, klub postaci 0,11–0,76, menedżer −0,02–0,70, 1 upadłość (z/2035, w progu 1%).
