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
| `dane/kraje.ts`, `dane/realne.ts` | wygenerowane: ranking FIFA 25.11.2026 (pkt, konfederacja, hymn), ranking kobiet, 186 rzeczywistych meczów LN UEFA/CONCACAF 2026, grupy Pucharu Azji 2027, finały MŚ/EURO (`scripts/swiat-reprezentacji/buduj.py`) |
| `zrodla.ts` | URL do każdej zasady i faktu (fifa.com, uefa.com, konfederacje, Wikipedia, PZPN) |
| `kraje.ts` | kody, nazwy, odmiana, siła (ta sama skala OVR co kadra Polski: 79 + Δpkt/40) |
| `kalendarz.ts` | okna FIFA 2026–2030 (kalendarz FIFA), 2031+ w tym samym rytmie (orientacyjnie) |
| `ranking.ts` | formuła SUM (wagi I, karne 0,75/0,5, brak strat w fazie pucharowej turniejów), przykład FIFA 1300/1500 → 1317/1483 |
| `silnik.ts`, `rozplan.ts`, `formaty.ts` | symulacja wyniku (Elo + Poisson), tabele (kryteria UEFA), losowania z koszyków (limity konfederacji, pary zakazane), terminarze (grupy 4/5/6/8/12), turnieje, drabinki, dwumecze, ścieżki barażowe |
| `katalog.ts` | wszystkie edycje: LN UEFA 2026/27 (rzeczywista faza ligowa, prawdziwe pary ćwierćfinałów), el. EURO 2028 (koszyki i terminy UEFA, ograniczenia losowania, baraże), EURO 2028, LN 2028/29 (3 × 18), el. MŚ 2030 (UEFA Liga 1/2, CONMEBOL, CONCACAF — format z 6.02.2026, AFC, CAF, OFC), baraż interkontynentalny, MŚ 2030 (48), Puchar Azji 2027 (rzeczywiste grupy), PNA 2027/2028, Złoty Puchar 2027/2029 (pasma), LN CONCACAF 2026/27 (rzeczywiste ćwierćfinały, reguła bramek na wyjeździe), Copa América 2028, Puchar OFC 2028, IO 2028 (U-23), Finalissima 2029, ME U-21/U-19/U-17, MŚ U-20/U-17, MŚ kobiet 2027, cykl 2031+; **turnieje regionalne, młodzieżowe i zaproszeniowe** (`katalogRegionalny`): CHAN (strefy CAF, tylko ligi krajowe), PNA U-23/U-20/U-17, COSAFA, CECAFA, WAFU, Puchar Azji U-23/U-20/U-17, Puchar Zatoki, Mistrzostwa ASEAN (grupy u siebie/na wyjeździe, półfinały i finał dwumeczem), SAFF, EAFF E-1 (każdy z każdym), Sudamericano Sub-20/Sub-17 i Preolímpico (grupy po 5 + faza finałowa), CONCACAF U-20, eliminacje MŚ U-17 CONCACAF, Puchar Arabski FIFA (Katar 2029/2033), FIFA Series (marcowe okno lat parzystych). Awanse z turniejów młodzieżowych zasilają MŚ U-20/U-17 i IO 2028 (`zTurnieju`), terminy turniejów poza kalendarzem FIFA dobiera `wolnyTermin` (bez okien i kolizji). |
| `stan.ts` | dzień świata: losowania, mecze, etapy, ranking, publikacje, archiwum, bilans z Polską, porządki |
| `powolania.ts` | powołania obcokrajowców (okna, turnieje), podróże, zmęczenie, urazy, świadczenia, przerwy ligowe i wnioski o przełożenie |
| `smaczki.ts` | hymny, sensacje, rekord rankingu, „Reprezentant roku z polskich lig”, fakty (KWR, Narodowy, Arłamów), przynależność |
| `index.ts` | publiczne API |

## Haki (poza katalogiem)
- `engine/dzien.ts`: `swiatReprezentacjiDnia(s)` po `reprezentacjeDnia(s)`.
- `engine/sezon.ts`: `wniosekOPrzelozenie(s, data)` po `naKadrzePrzedSkladem` (I–III liga, art. 18 regulaminów 1./2./3. ligi);
  `powolaniWInnychKlubach(s)` na początku `zagrajKolejke` (powołani zawodnicy klubów AI niedostępni w dniu meczu swojej ligi).
- `engine/types.ts`: `swiatReprezentacji?: StanSwiata`.
- `engine/generatorReprezentacji/studio.ts`: uproszczony blok „obcokrajowcy z Twojego klubu” wyłączony, gdy zarejestrowane jest źródło „swiat”.
- UI: karta meczu `ui/reprezentacje/MeczSwiata.tsx` (dotknięcie meczu): stroje kontrastujące z prawdziwych kompletów + naszywka rozgrywek (`generatorNaszywek`), obsada z listy UEFA (`generatorSedziow.obsadaUefa`, rozgrywki UEFA), stadion gospodarza w 3D (`Stadion3DWidok`, wieczorem przy sztucznym świetle wg zachodu słońca), pogoda z `generatorPogody` (tylko mecze w Polsce — model klimatu Polski).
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
drużyn do turniejów młodzieżowych i kobiet (eliminacje w tle wg siły), terminy i gospodarze turniejów regionalnych (CHAN, COSAFA, CECAFA, WAFU, Zatoka, ASEAN, SAFF, E-1), waga turniejów regionalnych w rankingu (jak towarzyski poza oknem, I = 5), uczestnicy FIFA Series (losowo spośród wolnych drużyn). Stawki świadczeń za eliminacje — szacunek z ogłoszonych pul.

## Tester
```
npx tsx scripts/swiat-reprezentacji/tester.ts            # 4 lata: liczby drużyn, podział miejsc, SUM, okna, kolizje, determinizm, czas, rozmiar
npx tsx scripts/swiat-reprezentacji/tester.ts --gra 1    # pełna gra: Ekstraklasa bez meczów w oknach, niższe ligi grają, powołani nie grają
npx tsx scripts/swiat-reprezentacji/tester.ts --pokaz ms2030
```
Dane: `python3 scripts/swiat-reprezentacji/buduj.py` (Wikipedia przez `scripts/kluby-europejskie/wiki.py`, z pamięcią podręczną).
