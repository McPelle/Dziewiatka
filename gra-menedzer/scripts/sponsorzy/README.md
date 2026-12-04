# Sponsorzy klubu — generator, obsługa i tester

Moduł `src/engine/generatorSponsorow/` rozbudowuje sponsorów klubu gracza: oferty, negocjacje, warunki umów,
przepisy o reklamie, obsługę sponsora, sprawy (smaczki) i raporty. Wszystkie firmy i osoby są generowane
(żadnych prawdziwych marek), loga rysuje istniejący `logoSponsora`.

## Pliki modułu

| plik | zawartość |
|---|---|
| `typy.ts` | typy umowy (`WarunkiUmowy`), oferty, spraw, raportów, `StanSponsoringu` (`s.sponsoring`, wersja 1) |
| `szczebel.ts` | widełki kwot według szczebla (Ekstraklasa 1–15 mln zł za głównego … klasa B 0–6 tys. zł), udziały typów, długości umów, CPM, terminy zgłoszeń stroju |
| `branze.ts` | branże, ryzyko bankructwa, wizerunek; `ocenaPrawna()` — zakazy: tytoń/e-papierosy, alkohol inny niż piwo, polityka, bukmacher bez zezwolenia MF; piwo tylko jako marka 0,0%, bukmacher i piwo nie na strojach młodzieży; `ZAKAZY_KRAJOW` (zasłanianie logo w meczach UEFA) |
| `oferty.ts` | `generujOferte()` — firma, branża zgodna z typem (techniczny/producent = odzież sportowa), kwota stała, premie, klauzule, barter, sprzęt, wymogi, agencja; `warunkiDomyslne()` dla starych umów |
| `negocjacje.ts` | podbicie kwoty, premie, wyłączność, długość, barter→gotówka; cierpliwość, kontroferta, konkurencja ofert |
| `obsluga.ts` | satysfakcja i jej składniki, poziom obsługi, eventy/wizyty/posty, miesięczny raport ekwiwalentu reklamowego, barter, upadłość sponsora i wierzytelności |
| `sprawy.ts` | derby, prezes chce wybierać skład, konkurencja, jubileusz, skandal sponsora/klubu, sponsor rozważa odejście, zakazana branża, naming rights (protest kibiców), herbata u prezesa, prośba o event |
| `haki.ts` | wywoływane z silnika: `dzienSponsorow` (dzien.ts), `meczDomowySponsorow` i `przelomSezonuSponsorow` (sezon.ts) |
| `index.ts` | API dla UI: `szukajPartnerow`, `negocjuj`, `podpiszOferte`, `odrzucOferte`, `rozstrzygnijSprawe`, `dzialanie`, `ustawObsluge`, `przepisyReklam`, `zaslonyUefa`, `podsumowanieSponsorow`, `migrujSponsoring` |

Ekran: `src/ui/sponsorzy/EkranSponsorow.tsx` (zakładki Umowy / Oferty / Sprawy / Obsługa / Raporty / Przepisy / Historia),
`src/ui/Sponsorzy.tsx` to cienka nakładka.

## Tester

```
npx tsx scripts/sponsorzy/tester.ts                      # domyślnie: Ekstraklasa, III liga, klasa B, 2 sezony
npx tsx scripts/sponsorzy/tester.ts --sezony 3 --szczeble 1,4,8 --pokaz
```

Gracz-automat szuka partnerów, negocjuje, podpisuje, robi eventy i wizyty, rozstrzyga sprawy. Kontrole:

- kwoty ofert w widełkach szczebla,
- brak nazw podobnych do prawdziwych marek (`nazwaPodejrzana`),
- sponsor techniczny/producent to marka sprzętu,
- zakazane branże zablokowane, bukmacher ma zezwolenie MF, żadnego bukmachera/piwa na strojach młodzieży,
- każda podpisana umowa zgodna z `ocenaPrawna`,
- sponsor w trakcie zgłoszenia zmiany nie trafia na koszulkę,
- osoby sponsorów mają DNA, determinizm (dwa przebiegi = ten sam wynik),
- migracja starego zapisu (lokalna firma jako sponsor techniczny zostaje przemianowana).

Kończy się `✔ Wszystkie kontrole OK` albo listą `✘`. Klasa B trwa ok. 1 min na sezon, Ekstraklasa dłużej.
