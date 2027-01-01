# Kluby zagraniczne w szybkim meczu (np. Ajax – PSG) — ocena do 2.4.0, bez kodu

**Wniosek: wykonalne bez nowego silnika.** Mecz 11 na 11 z zagranicznym rywalem gra już działa w europejskich pucharach.

Co już jest:
- 433 kluby z nazwą, herbem, strojami i stadionem (`src/data/kluby-europejskie/`), kadry i kariery wczytywane leniwie;
- `generatorPucharowEuropejskich/gra.ts` → `klubGoscia`: buduje klub z prawdziwą kadrą, trenerem, stadionem i strojami; gdy kadry brak, skład z puli imion.

Czego brakuje:
1. Wydzielić z `klubGoscia` część niezależną od sezonu UEFA (dziś bierze siłę klubu, rok i ziarno z `SezonUefa`) — puchary i szybki mecz z jednej funkcji.
2. Siła klubu poza pucharami: dziś z modelu UEFA; klubom bez współczynnika trzeba ją nadać (MODEL).
3. Ekran `SzybkiMecz.tsx`: trzecia zakładka „Europa” (kraj → klub, wyszukiwarka) i czekanie na wczytanie kadry przed „Graj”.
4. Gospodarz spoza Polski: `rozpocznijKariere` robi z niego klub gracza — sprawdzić taktykę, sponsorów na koszulce, przepisy i sędziów (dziś liczone jak dla polskiej ligi).
5. Oprawa: bez „PKO BP Ekstraklasa” na bandach, belce i w komentarzu — `poziom: 1` oznacza dziś Ekstraklasę. To największe ryzyko.
6. Stadion 3D: wygląd zagranicznych obiektów z generatora (MODEL), nie prawdziwy.
7. Testy: para zagraniczna jako gospodarz i gość, stare zapisy bez zmian, pamięć przy 2. meczu z rzędu.

Kolejność: najpierw gość zagraniczny u polskiego gospodarza (najbliżej dzisiejszych pucharów), potem para zagraniczna.
