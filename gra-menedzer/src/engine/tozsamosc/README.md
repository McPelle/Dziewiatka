# Tożsamość zawodnika (łatka 2.1.10) — osobowość i pochodzenie

Jeden moduł dla kariery zawodnika (kreator: krok „Osobowość”), zawodnika tworzonego przez menedżera („Stwórz zawodnika”:
zakładka „Osobowość”) i każdego generowanego piłkarza. Zapis: `Zawodnik.tozsamosc` (wszystkie pola opcjonalne) oraz
`Zawodnik.pochodzenie` (miasto). Brak pola = wartość z DNA osoby (`rdzen.ts`, hasz `tozs|…|dna`) — deterministycznie, bez
`Math.random`, więc stare zapisy wczytują się bez migracji, a każdy generowany zawodnik ma swój, stały zestaw.

Wszystkie liczby poniżej to **model gry** (widełki dobrane do balansu, nie dane z rzeczywistości).

## Charakter (`lider` / `cichy` / `porywczy` / `showman`)
Z DNA: lider 14%, cichy 38%, porywczy 20%, showman 28%; cechy mają pierwszeństwo (lider → lider, nerwowy → porywczy,
profesjonalista → cichy — wtedy mnożniki cech nie są dublowane).

| system | lider | cichy | porywczy | showman |
|---|---|---|---|---|
| kartki (silnik meczu `mecz.ts`, mnożnik szansy) | ×1 | ×0,88 | ×1,25 | ×1 |
| osobowość rozmówcy (ton rozmów, konferencji, wywiadów) | ego +, gadatliwość +, profesjonalizm + | temperament −, gadatliwość − | temperament +0,25 | ego +, gadatliwość +, humor + |
| ocena kapitańska (`kapitanowie`) | +10 | +2 | −6 | −1 |
| relacje w szatni (para) | +3 | cichy+cichy +3 | porywczy+porywczy −5 | showman+cichy −3 |
| morale (poziom docelowy) | +1,5 | — | −1,5 bez gry | +1,5 w XI |
| popularność bazowa (rozgłos) | +1 | −2 | 0 | +5 |
| oferty sponsorskie | ×1 | ×0,95 | ×0,97 | ×1,12 |
| ton wywiadu AI | dyplomatyczny | skromny | krytyczny | pewny |

Kariera zawodnika: po żółtej kartce porywczego — wpis o dyskusji z sędzią w raporcie dnia.

## Cieszynki
Lista 10 własnych opisów (`katalog.ts`), wybór 1–4 i ulubiona. Ulubiona — na ważne gole (puchar/kadra, dublet, gol przy
zwycięstwie jedną bramką lub remisie), inne gole — rotacja wybranych (hasz meczu). Użycie: raport dnia kariery zawodnika
i rozgłos zawodników menedżera. Mecz 3D: `cieszynkaGolu(z, { wazny, klucz }).id3d` — najbliższa radość z katalogu 3D
(`engine/szatnia/cieszynki.ts`); podpięcie w scenie — później.

## Pochodzenie
Miasto i województwo wyłącznie z miast klubów świata gry (`wojKlubu`), klub młodzieżowy — istniejący klub III ligi lub
niższej z województwa pochodzenia. Sympatia kibiców (`sympatiaRegionu`): klub młodzieżowy/wychowanek +7, to samo miasto +5,
to samo województwo +3 punktów popularności bazowej. Zaufanie kibiców klubu menedżera: „swoi” (klub młodzieżowy, miasto)
liczą się jak wychowankowie w składzie. „Powrót do domu”: transfer do klubu młodzieżowego / klubu z miasta pochodzenia
(z klubu, który nim nie był) — popularność +(pkt+4), morale +5, wpis w rozgłosie (oba tryby).

## Ścieżka startowa (kariera zawodnika)
| ścieżka | warunek | poziom startowy (OVR) | potencjał | historia |
|---|---|---|---|---|
| wychowanek akademii | — | 0 | 0 | — |
| późny talent | amator, ≥ 19 lat | −2,5 | +6 | wpis „orlik i liga szóstek” |
| powrót z zagranicy | ≥ 17 lat, U-19 lub amator | +2 | −3 | 2 sezony „Akademia za granicą (kraj)” w historii kariery |
Klub młodzieżowy inny niż klub startowy trafia do historii kariery. Potencjał nadal ≤ 94.

## Agent i rodzina
Typ agenta działa, gdy zawodnik ma umowę z agentem (`kontrakty/agent.ts`): chciwy — prowizja +1 pkt proc., żądania płacowe
×1,06; lojalny — prowizja −1, żądania ×0,97, oferty ×0,9, oferty z zagranicy ×0,7; z kontaktami za granicą — oferty ×1,05,
szansa na ofertę z zagranicy ×1,8 (`generatorRynku` — wyjazdy z lig centralnych).
Rodzina (`smaczki/bliscy.ts`, zakładka „Życie”): wsparcie — relacja z rodzicami +15, presja −10, rzadziej trudne rozmowy;
presja — presja +25, częstsze rozmowy z rodzicami; przeprowadzka — jednorazowe wydarzenie: rodzina przenosi się bliżej
klubu (dojazd ~15% dawnego, morale +3, stres −4).

## Cel kariery
Pięć celów po 4 etapy (`katalog.ts: CELE`), rozliczane codziennie w rytmie rozgłosu (`rozglos/dzien.ts`) — oba tryby.
Nagrody za etap 1–4: morale +3/+4/+5/+8, popularność +2/+3/+4/+6, premia do ofert sponsorskich +2/+3/+4/+6% (łącznie ≤ 15%).
Zawodnik bez zapisanych etapów (stary zapis, generowany) dostaje etapy już osiągnięte bez nagród.
Cel „Kariera międzynarodowa” (dawniej „Transfer za granicę”): agent → gra na szczeblu centralnym → oferta klubu z zagranicy
(rynek: wyjazdy z lig centralnych, agent „z kontaktami za granicą” ×1,8) → mecz klubu zawodnika w pucharach UEFA w sezonie,
w którym zawodnik gra. Samego wyjazdu nie ma wśród etapów: świat gry symuluje tylko piramidę polską, więc w karierze
zawodnika oferta z zagranicy kończy się odmową klubu (przyjęcie oznaczałoby karierę poza symulowanym światem) — każdy
etap jest osiągalny w obu karierach.

## Rytuał i styl gry
Tylko dane (`rytual`, `styl`) i wybór w kreatorze — pod przyszłe sceny meczu 3D.
