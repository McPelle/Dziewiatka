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

Dla klubu gracza w pucharach UEFA: licznik = pensje + premie + 15% sztabu (pierwszy trener) + ⅓ wydatków transferowych
(amortyzacja); mianownik = przychody operacyjne + wpływy z transferów (bez dopłat właściciela). Próg 90% (2023),
80% (2024), 70% (od 2025). Ostrzeżenia w trakcie sezonu (próg − 10 pp i próg), rozliczenie na przełomie sezonu:
kara proporcjonalna do nadwyżki (połowa warunkowa — płatna przy ponownym naruszeniu), przy „istotnym naruszeniu”
lista A ograniczona do 23 (`limitListyA`, hak w `generatorPucharowEuropejskich/kadra.ts`).
**Niepotwierdzone** (model gry): widełki procentowe kar (15/30/45% nadwyżki) i próg istotnego naruszenia (20 pp).
Uproszczenie: okres pomiaru = sezon gry (UEFA: rok kalendarzowy).

## Diagnostyka

`wlaczDiagnostykeKsiegi()` zwraca mapy „kategoria:etykieta → suma” (gracz / AI) — używa ich
`scripts/ekonomia-rownowaga/tester.ts --diag`, żeby znaleźć źródło nierówności.
