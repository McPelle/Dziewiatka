# Generator świata reprezentacji

Żywy świat piłki reprezentacyjnej obok kadr PZPN (`generatorReprezentacji/`): wszystkie federacje FIFA (211 + 3 członków CONCACAF
spoza FIFA), rozgrywki FIFA i konfederacji, ranking FIFA liczony formułą SUM, powołania zawodników gry przez inne federacje,
przerwy ligowe i smaczki. Deterministycznie z ziarna kariery (`swiat|ziarno|klucz`), leniwie (stan w `s.swiatReprezentacji`,
stare zapisy dostają go przy pierwszym dniu — dni od 1.07.2026 nadrabiane po cichu), lekko (≈ 1,5 ms na dzień gry, stan ≈ 600 KB po 8 latach — edycje starsze niż 3 lata przycinane).

## Zasada podziału z innymi modułami
- **Polska** (składy, mecze, wyniki, powołania Polaków) — wyłącznie `generatorReprezentacji`. Świat bierze stamtąd grupy i wyniki
  Polski („lustro”: `grupaPolskiPZPN`, `zagraj` → wynik meczu PZPN tego samego rywala ±3 dni). Mecze Polski spoza świata
  (towarzyskie) idą do rankingu przez `plDoRankingu` bez podwójnego liczenia (`plMecze`).
- **Prawdziwe dane rywali** — `reprezentacjeZagraniczne/` (flagi, stroje, kadry); UI świata używa `FlagaKraju`.
- **Obcokrajowcy w polskich ligach** — ten moduł: `rejestrujPowolania("swiat", …)` (wspólny mechanizm z PZPN).

## Pliki
| plik | zawartość |
|---|---|
| `dane/kraje.ts`, `dane/realne.ts` | wygenerowane: ranking FIFA 25.11.2026 (pkt, konfederacja, hymn), ranking kobiet, 368 rzeczywistych meczów 2026 (LN UEFA, LN CONCACAF A/B/C i Play-in, eliminacje PNA 2027 — runda wstępna i grupy A–L), składy grup z losowań, ogłoszony terminarz marca 2027, półfinały finałów lig B/C, pary eliminacji Złotego Pucharu 2027, grupy Pucharu Azji 2027, finały MŚ/EURO (`scripts/swiat-reprezentacji/buduj.py`) |
| `dane/sedziowie.ts` | 362 sędziów międzynarodowych wszystkich konfederacji (główni, asystenci, VAR) z obsad MŚ 2026, PNA 2025, Pucharu Azji 2023, Copa América 2024, Złotego Pucharu 2025, Pucharu OFC 2024 (`scripts/swiat-reprezentacji/sedziowie.py`) |
| `sedziowie.ts` | obsada meczów spoza listy UEFA: sędzia, asystenci, 4. sędzia i VAR z federacji neutralnej; rozgrywki konfederacji — sędziowie tej konfederacji, turnieje FIFA — z innej konfederacji niż obie drużyny; trwałe id `sedzia-fifa:KOD:imie-nazwisko` |
| `pogodaSwiata.ts` | pogoda meczów poza Polską: model klimatu (szerokość geograficzna, pora roku, półkula, wysokość n.p.m. miast wysoko położonych, strefa pustynna), upał/mróz/wysokość w opisie |
| `zrodla.ts` | URL do każdej zasady i faktu (fifa.com, uefa.com, konfederacje, Wikipedia, PZPN) |
| `kraje.ts` | kody, nazwy, odmiana, siła (ta sama skala OVR co kadra Polski: 79 + Δpkt/40) |
| `kalendarz.ts` | okna FIFA 2026–2030 (kalendarz FIFA), 2031+ w tym samym rytmie (orientacyjnie) |
| `ranking.ts` | formuła SUM (wagi I, karne 0,75/0,5, brak strat w fazie pucharowej turniejów), przykład FIFA 1300/1500 → 1317/1483 |
| `silnik.ts`, `rozplan.ts`, `formaty.ts` | symulacja wyniku (Elo + Poisson), tabele (kryteria UEFA), losowania z koszyków (limity konfederacji, pary zakazane), terminarze (grupy 4/5/6/8/12), turnieje, drabinki, dwumecze, ścieżki barażowe |
| `katalog.ts` | wszystkie edycje: LN UEFA 2026/27 (rzeczywista faza ligowa, prawdziwe pary ćwierćfinałów), el. EURO 2028 (koszyki i terminy UEFA, ograniczenia losowania, baraże), EURO 2028, LN 2028/29 (3 × 18), el. MŚ 2030 (UEFA Liga 1/2, CONMEBOL, CONCACAF — format z 6.02.2026, AFC, CAF, OFC), baraż interkontynentalny, MŚ 2030 (48), Puchar Azji 2027 (rzeczywiste grupy), PNA 2027/2028, **eliminacje PNA 2027** (rzeczywista runda wstępna, losowanie i wyniki 1.–4. kolejki, 5.–6. kolejka wg terminarza, awans dwóch pierwszych — w grupach współgospodarzy gospodarz + najlepsza z pozostałych) i kolejnych edycji (runda wstępna 43.–54., 12 grup po 4), **eliminacje Pucharu Azji 2032+** (dwie pierwsze z 2. rundy el. MŚ + runda 3: 6 grup po 4), **eliminacje ME U-21 2029+** (9 grup po 6, zwycięzcy + najlepsza druga, baraże; grupa i baraż Polski — lustro generatora PZPN), Złoty Puchar 2027/2029 (pasma; 2027 — rzeczywista kwalifikacja: ćwierćfinały ligi A, zwycięzcy grup ligi B, eliminacje „Prelims” z prawdziwymi parami, zaproszona Arabia Saudyjska), LN CONCACAF 2026/27 (rzeczywiste ćwierćfinały, reguła bramek na wyjeździe; **ligi B i C** — rzeczywiste grupy i wyniki, Play-in, turnieje finałowe z prawdziwymi półfinałami), Copa América 2028, Puchar OFC 2028, IO 2028 (U-23), Finalissima 2029, ME U-21/U-19/U-17, MŚ U-20/U-17, MŚ kobiet 2027, cykl 2031+; **turnieje regionalne, młodzieżowe i zaproszeniowe** (`katalogRegionalny`): CHAN (strefy CAF, tylko ligi krajowe), PNA U-23/U-20/U-17, COSAFA, CECAFA, WAFU, Puchar Azji U-23/U-20/U-17, Puchar Zatoki, Mistrzostwa ASEAN (grupy u siebie/na wyjeździe, półfinały i finał dwumeczem), SAFF, EAFF E-1 (każdy z każdym), Sudamericano Sub-20/Sub-17 i Preolímpico (grupy po 5 + faza finałowa), CONCACAF U-20, eliminacje MŚ U-17 CONCACAF, Puchar Arabski FIFA (Katar 2029/2033), FIFA Series (marcowe okno lat parzystych). Awanse z turniejów młodzieżowych zasilają MŚ U-20/U-17 i IO 2028 (`zTurnieju`), terminy turniejów poza kalendarzem FIFA dobiera `wolnyTermin` (bez okien i kolizji). |
| `eliminacje.ts` | eliminacje kolejnych edycji bez osobnego modelu (kariera bez końca): **ME U-19 / U-17** (runda 1 — mini-turnieje w listopadzie, wolne losy; runda elitarna 28 drużyn w marcu, zwycięzcy grup; grupy Polski — lustro PZPN), **Puchar Narodów OFC** i mistrzostwa OFC U-19/U-16 (najniżej notowani w turnieju kwalifikacyjnym o ostatnie miejsce), **Złoty Puchar od 2029** (Liga Narodów CONCACAF A/B jako eliminacje, jesień roku poprzedniego — okna wolne od el. MŚ), **MŚ kobiet od 2031** (eliminacje 6 konfederacji, mecz i rewanż), młodzieżowe Puchary Azji, PNA U-20/U-17 (turnieje stref CAF), PNA U-23 (dwie rundy dwumeczów), CONCACAF U-20, CHAN (strefy, kwiecień — poza oknami). Wspólny silnik: rundy grupowe (≤ 4 drużyny, koszyki wg siły), gospodarze z awansem z urzędu, `awans` = dokładnie `inne.miejsca` drużyn |
| `stan.ts` | dzień świata: losowania, mecze, etapy, ranking, publikacje, archiwum, bilans z Polską, porządki; **katalog nieskończony** (leniwie dobudowywany z zapasem 12 lat przed bieżącym rokiem, wyszukiwanie binarne dnia), przycinanie zapisu (edycje > 12 lat, znaczniki „utworzone” > 2 lata, archiwum — 60 lat + historia sprzed gry) |
| `powolania.ts` | powołania obcokrajowców (okna, turnieje), podróże, zmęczenie, urazy, świadczenia, przerwy ligowe i wnioski o przełożenie |
| `smaczki.ts` | hymny, sensacje, rekord rankingu, „Reprezentant roku z polskich lig”, fakty (KWR, Narodowy, Arłamów), przynależność |
| `index.ts` | publiczne API |

## Haki (poza katalogiem)
- `engine/dzien.ts`: `swiatReprezentacjiDnia(s)` po `reprezentacjeDnia(s)`.
- `engine/sezon.ts`: `wniosekOPrzelozenie(s, data)` po `naKadrzePrzedSkladem` (I–III liga, art. 18 regulaminów 1./2./3. ligi);
  `powolaniWInnychKlubach(s)` na początku `zagrajKolejke` (powołani zawodnicy klubów AI niedostępni w dniu meczu swojej ligi).
- `engine/types.ts`: `swiatReprezentacji?: StanSwiata`.
- `engine/generatorReprezentacji/studio.ts`: uproszczony blok „obcokrajowcy z Twojego klubu” wyłączony, gdy zarejestrowane jest źródło „swiat”.
- UI: karta meczu `ui/reprezentacje/MeczSwiata.tsx` (dotknięcie meczu): stroje kontrastujące z prawdziwych kompletów + naszywka rozgrywek (`generatorNaszywek`), obsada z listy UEFA (`generatorSedziow.obsadaUefa`, kadry A w rozgrywkach UEFA) albo z list FIFA wszystkich konfederacji (`sedziowie.ts`), stadion gospodarza (teren neutralny — stadion kraju-gospodarza turnieju) w 3D (`Stadion3DWidok`, wieczorem przy sztucznym świetle wg zachodu słońca), pogoda: w Polsce `generatorPogody`, za granicą `pogodaSwiata.ts`.
- UI: przycisk „Obejrzyj” → `ui/reprezentacje/MeczSwiata3D.tsx` + adapter `ui/reprezentacje/swiat3d.ts`: osobny świeży świat gry, dwa kluby Ekstraklasy zastąpione reprezentacjami (prawdziwe kadry z trwałymi id i DNA, siła wg rankingu świata i kategorii, flaga jako herb, prawdziwe stroje rejestrowane w `STROJE_KLUBOW`/`STROJE_BRAMKARZY`, stadion meczu) → istniejący `MeczNaZywo` → `Mecz3D` (bez zmian w nich). Wynik nie zmienia świata. Ograniczenia bez edycji `MeczNaZywo`/silnika meczu: pogoda i sędziowie wewnątrz transmisji pochodzą z generatorów meczu ligowego (polski klimat, sędziowie Ekstraklasy), naszywki ligowe Ekstraklasy na rękawie w meczach grupowych (w pucharowych — naszywka rozgrywek z `puchar.nazwa`).
- Turnieje poza kalendarzem FIFA (`par.zwol`: „brak” / „krajowi” dla CHAN) — bez obowiązkowych powołań zawodników polskich klubów.
- UI: zakładka „Świat reprezentacji” w `ui/reprezentacje/EkranReprezentacji.tsx` → leniwy `ui/reprezentacje/SwiatReprezentacji.tsx`.

## Przerwy ligowe
Ekstraklasa nie gra w oknach FIFA (`kalendarz.ts` gry: `przerwyFifa`). I, II i III liga grają — regulaminy 2026/27 (art. 18)
dają tylko możliwość wniosku o przełożenie przy powołaniu zawodnika na mecz w terminie FIFA (decyzja organu prowadzącego, bez obowiązku).
W grze: wniosek składany automatycznie, zgoda z prawdopodobieństwem rosnącym z liczbą powołanych; zgoda → mecz w terminie
rezerwowym (jak przełożenie z powodu aury: `s.zaleglosc`), reprezentanci grają.

## Zasada UI
W grze nie pokazujemy źródeł ani URL-i (zasada projektu) — `zrodla.ts` i pola `zrodla` edycji służą tylko dokumentacji i testom.

## Założenia gry (oznaczone w UI „orientacyjnie”)
Liczba drużyn i podział miejsc MŚ 2030 (FIFA nie ogłosiła — w grze 48 jak w 2026), szczegóły awansu/baraży UEFA do MŚ 2030,
formaty eliminacji AFC/CAF/OFC/CONMEBOL 2030 (jak 2026), gospodarze i terminy turniejów po 2028, Finalissima 2029, przydział
drużyn do turniejów młodzieżowych i kobiet edycji 2027 (eliminacje w tle wg siły; od edycji z eliminacjami po starcie gry — `eliminacje.ts`), formaty uproszczonych eliminacji (`eliminacje.ts`, opisane w zasadach edycji), terminy i gospodarze turniejów regionalnych (CHAN, COSAFA, CECAFA, WAFU, Zatoka, ASEAN, SAFF, E-1), waga turniejów regionalnych w rankingu (jak towarzyski poza oknem, I = 5), uczestnicy FIFA Series (losowo spośród wolnych drużyn). Stawki świadczeń za eliminacje — szacunek z ogłoszonych pul.

## Tester
```
npx tsx scripts/swiat-reprezentacji/tester.ts            # 4 lata: liczby drużyn, podział miejsc, SUM, okna, kolizje, determinizm, czas, rozmiar
npx tsx scripts/horyzont-reprezentacji/tester.ts       # kariera bez końca: katalog/gospodarze/tożsamość do 2210, eliminacje każdej edycji, liczba awansów = miejsca, rozmiar zapisu (przebieg od startu i od 2196)
npx tsx scripts/swiat-reprezentacji/tester.ts --gra 1    # pełna gra: Ekstraklasa bez meczów w oknach, niższe ligi grają, powołani nie grają
npx tsx scripts/swiat-reprezentacji/tester.ts --pokaz ms2030
npx tsx scripts/swiat-reprezentacji/test3d.ts           # adapter „Obejrzyj” (kadry, stroje, symulacja meczu), sędziowie FIFA, pogoda poza Polską
```
Dane: `python3 scripts/swiat-reprezentacji/buduj.py` (Wikipedia przez `scripts/kluby-europejskie/wiki.py`, z pamięcią podręczną).

## Paczka 3 (9.12): kategorie młodzieżowe wg konfederacji, historia kariery, kalendarz klubu
- `katMlodziezowa(z, data, konf)` — UEFA: U-17/U-19/U-21 (ME UEFA), pozostałe konfederacje: U-17/U-20 (MŚ FIFA, mistrzostwa
  kontynentalne) i U-23 (turniej olimpijski i jego eliminacje — `rocznikU23`: urodzeni od 1.01. roku igrzysk − 23); zawsze wg ROCZNIKA.
- `zapiszDorobek` (w `powrotyZKadr`) — występy powołanych obcokrajowców gry trafiają do `z.kadry` (profil „Kariera reprezentacyjna”,
  biografia): każda kategoria, debiut „DD.MM.RRRR vs rywal”, turnieje finałowe; kadra A dodatkowo `kadraStat` jak dotąd.
- Kalendarz i profil klubu gracza: `src/engine/reprezentacjeKlubu` (`wpisyKadrKalendarza`, `oknaKadry`, `powolaniaKlubu`,
  `zgrupowanieTeraz`) — tylko odczyt wspólnego API powołań i stanów; podpięte w `ui/KalendarzMiesiac.tsx` i `ui/ProfilZawodnika.tsx`.
- Tester: `npx tsx scripts/reprezentacje-paczka3/tester.ts`.
