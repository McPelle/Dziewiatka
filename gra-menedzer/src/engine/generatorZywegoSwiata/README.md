# Generator żywego świata

Deterministyczny (ziarno = klub, sezon, kolejka, zawodnik — bez `Math.random`), oparty na żywym stanie gry, dla każdego
szczebla od Ekstraklasy do klasy C i każdego województwa (także dodanych później — nic nie jest przypięte do listy regionów).
Stan zapisu bez nowych pól obowiązkowych: stare zapisy działają bez migracji (`Artykul` dostał tylko pola opcjonalne).

| Plik | Co robi | API |
|---|---|---|
| `pora.ts` | pora roku z DATY GRY, wschód/zachód/zmrok (NOAA, czas CET/CEST), święta stałe i ruchome (Wielkanoc, Boże Ciało…) z uwagami dla terminarza | `poraRoku(data, miasto, woj)`, `slonce`, `slonceMiasta`, `swietaRoku`, `swietoDnia`, `wielkanoc`, `czasLetni` |
| `godziny.ts` | godzina meczu: sloty E/1L/2L/III liga (sob/nd), od IV ligi „godzina urzędowa” ZPN wg miesiąca (sierpień 17:00 … listopad 13:00), wcześniejsze terminy gospodarza, niedziela 11:00; bez oświetlenia — mecz musi skończyć się przed zmierzchem | `godzinaMeczuRealna(s, domId, kolejka, data)` (= `zywySwiat.godzinaMeczu`) |
| `podroz.ts` | wyjazd: autokar klubowy / wynajęty autokar / bus 20-os. / busy 9-os. / prywatne auta; czas jazdy, zbiórka (pełny kwadrans), nocleg, koszt, przygody, zmęczenie PRZED meczem | `planWyjazdu(s, domId, godz)`, `kosztBusa` |
| `amatorzy.ts` | życie amatorów (IV liga i niżej): praca za granicą (2–8 kolejek), ślub + podróż poślubna, narodziny dziecka, praca w soboty, egzaminy zawodowe; powroty | `sprawyZawodnika`, `sprawyKolejki`, `zycieAmatorowKolejki(s, n, dzienMeczu)` |
| `prasa.ts` | relacja po meczu (przebieg z osi zdarzeń: pierwszy gol, odwrócenie, gol w końcówce, hat-trick, czerwone, czyste konto, seria, miejsce po meczu), zapowiedź meczu (tabela, forma, bilans, nieobecni, snajper rywala), felieton tygodnia; autorzy = dziennikarze klubu z DNA z generatora rozmów | `relacjaPoMeczu`, `zapowiedzMeczu`, `felietonTygodnia`, `formaDruzyny` |
| `dzisiaj.ts` | „Co dziś ważne”: data i pora roku, święto, mecz dziś/jutro z godziną i zbiórką, pogoda, urodziny w kadrze, nieobecni z powodami, najnowszy artykuł | `coDzisWaznePodsumowanie(s)` |

Haki (podpięte): `zywySwiat.ts` (godzinaMeczu, wyjazdBusem, poMeczu → relacja), `sezon.ts` (przygotujKolejke →
`zycieAmatorowKolejki`; wyjazd liczony przed `zagrajMecz`), UI: `ZywySwiat.tsx` (prasa: zapowiedź/felieton/relacje
z rozwijaniem, „Co dziś ważne”), `KalendarzMiesiac.tsx` (godziny meczów, światła, święta).

Cykle: `zywySwiat.ts` importuje tylko `godziny`, `podroz`, `prasa`, `los` (nie `index.ts`), bo `dzisiaj.ts` sięga do
`dzien.ts` i generatora pogody, które importują `zywySwiat`.

Tester: `npx tsx scripts/zywy-swiat/tester.ts [--kolejek N] [--region fragment] [--cicho]`.
