# Księga operacji finansowych (`engine/ksiegaFinansow`)

Lekka księga przychodów i kosztów klubu gracza **i klubów AI jego ligi** — sumy sezonu w kategoriach (bilety, dzień
meczowy, TV, sponsorzy, sklep, dotacje, właściciel, nagrody, transfery, pensje, premie, sztab, koszty meczowe, wyjazdy,
kary, budowy, obiekt, akademia, biuro/licencja, inwestycje, inne). Służy ekranowi „Rachunek wyników” (Finanse),
testerowi równowagi gracz–AI i monitoringowi kosztów kadry UEFA.

## Zasada: księga uzgadniana (zawsze równa zmianie kasy)

W grze jest ~300 miejsc `k.kasa += …`. Zamiast przepisywać je wszystkie:

- `ksieguj(s, klubId, kwota, kat)` — jawne zaksięgowanie zmiany, którą właśnie zrobiłeś na `k.kasa`;
- `wplac(s, klubId, kwota, kat)` — zmienia kasę i księguje w jednym;
- `uzgodnij(s, kat, etykieta?)` — każdą NIEzaksięgowaną zmianę kasy śledzonych klubów od ostatniego uzgodnienia
  przypisuje do `kat`. Wołane po etapach dnia/kolejki z sensowną kategorią (np. po sklepie → `sklep`);
- `etap(s, kat, fn, etykieta)` — opakowanie etapu: uzgodnienie „przed” (do `inne`) i „po” (do `kat`).

Dzięki temu suma kategorii = kasa(koniec) − kasa(start) zawsze (sprawdza to tester). Nowy kod może po prostu zmieniać
kasę — trafi do kategorii najbliższego `uzgodnij`; jeśli chcesz dokładnej kategorii, użyj `wplac`/`ksieguj`.

## Pamięć (lekko)

- `s.ksiega.kluby[id].sumy` — tylko sumy bieżącego sezonu `[wpływy, wydatki]` na kategorię (kluby śledzone: gracz + liga);
- `s.ksiega.kasa` — próbka kasy gracza raz w tygodniu (wykres), na koniec sezonu skracana do stanu na koniec miesięcy;
- `s.ksiega.historia` — 15 ostatnich sezonów gracza: sumy kategorii, kasa start/koniec, średnia klubów AI ligi,
  wskaźnik kosztów kadry UEFA (gdy liczony). Sezon zamyka `przelomSezonuKsiegi` (hak przed `s.sezon++` w sezon.ts).

## Migracja zapisu

`migrujKsiegeFinansow(s)` (krok „księga finansów” w `src/ui/zapis.ts`): stary zapis dostaje księgę od bieżącego
sezonu; znane już sumy (raty sponsorów z `poprawki.ksiegaSponsorow`, sklep z `sklepKibica.sezony`) trafiają do kategorii,
a start = kasa − znane saldo. Pola opcjonalne, stary zapis działa bez zmian.

## Wskaźnik kosztów kadry UEFA (`uefaKosztyKadry.ts`)

2.1.20 (P90) — wg UEFA Club Licensing and Financial Sustainability Regulations, edycja 2025, art. 93–94, zał. K i L.
Dotyczy **każdego** polskiego klubu w pucharach UEFA (gracz i AI), te same reguły.

* Okres (art. 93.04 a): 12 miesięcy do 31 grudnia w trakcie sezonu licencyjnego (sezon 2026/27 → rok 2026). Gra składa go
  ze stycznia–czerwca poprzedniego sezonu księgi i lipca–grudnia bieżącego; stan „na 31 grudnia” zapisuje pierwsza
  tygodniowa próbka w przerwie zimowej (`s.uefaKal`, model gry). Bez danych z poprzedniego sezonu pierwsze półrocze = drugie.
* Licznik: pensje + premie + 15% sztabu (pierwszy trener, model) + **amortyzacja kart** — liniowo przez długość kontraktu od
  nabycia, do pełnego umorzenia albo odejścia (zał. K; `kartyKlubu`, z rejestru transferów; długość = do końca obecnej umowy).
* Mianownik: przychody operacyjne + wynik na zbyciu kart (cena − wartość księgowa; wychowanek = 0) z 36 miesięcy, przeliczony
  na 12 (art. 93.04 b). Dopłaty właściciela się nie liczą.
* Limit 70% (art. 94; 90%/80% w latach przejściowych). Kara (zał. L.3–L.4): procent nadwyżki licznika ponad 70% mianownika
  wg siatki (pp ponad limit × które naruszenie w 4 sezonach); gra bierze środek przedziału siatki (np. 10–25% → 17,5%).
  Istotne naruszenie (zał. L.2) → lista A 23 zamiast 25 w kolejnym sezonie (liczba 23 — model gry; regulamin każe stosować
  dodatkowe środki z przepisów proceduralnych CFCB).
* Źródło danych: klub śledzony przez księgę (klub gracza i jego liga) — księga; inne kluby w pucharach — plan budżetu
  (pensje kadry i przychody planu; model, bo księga ich nie śledzi).

## Diagnostyka

`wlaczDiagnostykeKsiegi()` zwraca mapy „kategoria:etykieta → suma” (gracz / AI) — używa ich
`scripts/ekonomia-rownowaga/tester.ts --diag`, żeby znaleźć źródło nierówności.
