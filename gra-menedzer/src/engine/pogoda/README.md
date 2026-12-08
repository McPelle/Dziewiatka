# Mechanizm pogody kariery (`src/engine/pogoda/`)

Fasada nad generatorem pogody (`src/engine/generatorPogody/`: klimat 16 województw z norm stacji, ciągłość dzień po dniu
z frontami i seriami, pokrywa śnieżna, gleba, zmarzlina, boisko, decyzja sędziego, termin zastępczy). Uwaga: plik
`src/engine/pogoda.ts` to stare API (`Pogoda`, `prognozaMeczu`) — ten katalog importuj jawnie: `../engine/pogoda/index`.

Deterministyczny z ziarna kariery (`s.ziarnoPogody`), miejsca (miasto + województwo klubu) i daty gry.

| API | do czego |
|---|---|
| `pogodaDniaKlubu(s, klubId?, data?, godz?)` | aura dnia w mieście klubu: temp. teraz / min / max, przy gruncie, odczuwalna, ikona, opis, pora roku (4 pory) i termiczna pora roku, zjawiska |
| `pogodaKolejki(s, kolejka, klubId?)` | temperatura meczu w terminarzu: `rozegrany` / `prognoza` (≤ 10 dni) / `norma` (norma klimatyczna — dalej nikt nie zna pogody) |
| `zjawiskaDnia(lok, ziarno, dzien)` | grad, krupa, burza, ulewa, śnieżyca, gołoledź, pierwszy śnieg, upał/skwar, mróz, siarczysty mróz, przymrozek (też przygruntowy), zimni ogrodnicy, szron, babie lato, odwilż, halny, orkan, mgła przez cały dzień |
| `wiadomosciPogodyDnia(s, data)` | newsy dnia (hak w `dzien.ts`): epizody, nie codzienność — pierwszy dzień upału, pierwszy przymrozek jesieni itd. |
| `komentarzPogodyPoMeczu` / `komentarzPoMeczuDnia(s)` | wypowiedź trenera rywala po meczu w trudnych warunkach (konferencja — III liga i wyżej; niżej portal lokalny / rozmowa przy linii) |
| `przerwaNaSchlodzenie(dzien, godz)` | protokół upałowy (odczuwalna ≥ 32°C → przerwy ok. 30. i 75. min) |
| `sezonSceny(...)` | wskazówki dla 3D (`ui/three/pogodaSwiatlo/sezon3d.ts`): liście, czapki kibiców, szron/śnieg na trybunach, grad, para z ust |

Gdzie widać: Pulpit (aura dnia, zapowiedź meczu: upał / piłka zimowa / mróz, podgląd pucharowy), Terminarz (temperatura
każdej kolejki), belka transmisji (temperatura na początku połowy), wiadomości, mecz 3D i tło stadionu (pory roku).
Skutki dla gry (murawa, kontuzje, zmęczenie, frekwencja, przełożenia wg sędziego i organu rozgrywek, wiatr wg połowy,
piłka zimowa) liczą `generatorPogody/warunki.ts`, `realizmMeczu/pogodaLive.ts` i `sezon.ts` — tu ich nie dublujemy.

Tester: `npx tsx scripts/pogoda/sezony.ts [szczeble=1,4,9] [sezony=2]` — klimat 10 lat w 6 miastach (dni upalne, mroźne,
grad, przymrozki, pierwszy śnieg), kariera dzień po dniu, sceny 3D, kontrola reguł.
