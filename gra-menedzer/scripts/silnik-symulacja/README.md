# Silnik i symulacja (`src/engine/silnikSymulacja/`)

Rozszerzenia meczu na żywo (`meczNaZywo.ts`) i spójność meczów tła. Korzysta z istniejących modułów: charakter trenera
(`generatorAkcji/trenerAI`), umiejętności (`umiejetnosci.detale`), obsada sędziowska (`obsadaSedziowska.bledySpalonego`),
realizm meczu (`realizmMeczu` — pogoda w tempie goli), rozliczenie meczu (`mecz.meczZeScenariusza`).

| plik | co robi |
|---|---|
| `blok.ts` | `blokDruzyny` — linia obrony, pierwsza linia pressingu, kompaktowość, szerokość, intensywność; z nastawienia, instrukcji gracza (linia obrony/pressingu, pułapka, szerokość), stylu trenera AI, wyniku i minuty, zmęczenia, szybkości obrońców. W meczu: `m.blok` co minutę + wpisy „📐 … cofa się — niski blok” |
| `spalony.ts` | spalony z pozycji (Przepis 11): linia przedostatniego obrońcy z bloku i zgrania obrońców, timing napastnika z atrybutów; decyzja asystenta (myli się przy kilkunastu cm) albo samego sędziego (klasy A–C: puszcza ciasne, gwiżdże wyraźne); VAR — linie w cm przy golu anulowanym. `PunktAkcji.spal`, `m.spalonyTeraz` |
| `fizykaZagran.ts` | `uzupelnijFizyke` — `PunktAkcji.fiz`: rodzaj zagrania, prędkość startowa, podkręcenie (noga, technika, inswinger/outswinger), rotacja górna/wsteczna, „knuckleball”; `rotacja3D` dla fizyki piłki w 3D |
| `trenerMeczu.ts` | `formacjaNaWynik` — trener AI zmienia USTAWIENIE (goni: 4-5-1→4-4-2→3-4-3; broni: →4-5-1 / 5-4-1) wg wyniku, minuty, zmęczenia i DNA (elastyczność, ryzyko); `bystroscAI` — poziom trudności przyspiesza reakcje rywala gracza |
| `hakTla.ts` | hak bez importów silnika (sezon.ts → brak cyklu): tryb meczów tła `szybki` / `liga` (domyślny: liga gracza minuta po minucie) / `wszystko`; `ustawTrybTla`, `wymusTrybTla` (testy) |
| `meczTla.ts` | `zagrajMeczTla` — mecz tła tym samym modelem co na żywo (`rozpocznijMeczNaZywo(..., { tlo: true })` → `dograjDoKonca` → `meczZeScenariusza`) |
| `korekta.ts` | korekta tempa goli modelu minutowego per szczebel (zmierzona testerem; laboratorium może ją przejąć do `kalibracja.ts`) |
| `index.ts` | rejestracja haka + eksport API (importowany z `dzien.ts`) |

Zmiany w silniku (`meczNaZywo.ts`): przydział slotów formacji liczony raz na skład (wcześniej co minutę), trener AI dla
**każdej** drużyny AI (w meczu dwóch drużyn AI wcześniej reagował tylko gospodarz), plany na wynik tylko dla drużyny gracza,
tryb `tlo` (bez relacji kibiców, studia, ceremonii kapitanów). Świat (`sezon.ts`): zmęczenie sezonowe także w klubach AI
(×0,7 — sztaby rotują), rozwój młodych (≤21) w klubach AI zależny od udziału w meczach.

Zapis: wszystkie nowe pola opcjonalne (`MeczLive.tlo/blok/spalonyTeraz/trenerAIPam`, `PunktAkcji.fiz/spal`,
`StanGry.silnikTla`) — stare zapisy działają bez migracji. Ustawienie trybu tła: Centrum klubu → Osiągnięcia i trudność.

Tester: `npx tsx scripts/silnik-symulacja/tester.ts [porownaj|sezon|spalone|wszystko] [--mecze N] [--sezony N] [--tryby=szybki,liga,wszystko]`.
