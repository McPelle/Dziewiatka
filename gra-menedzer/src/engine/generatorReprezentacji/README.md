# Generator reprezentacji (kadry PZPN)

Kadry narodowe Polski od pierwszej reprezentacji do U-15: prawdziwe sztaby, roczniki, rozgrywki i terminarze sezonu 2026/27.
Od 2027/28 kalendarz układa się według cyklu UEFA/FIFA. Powołania obejmują całą pulę Polaków w grze, także kadrowiczów grających za granicą.
Generator rozgrywa mecze, liczy tabele z kryteriami UEFA i ranking FIFA (formuła SUM), prowadzi archiwum i tryb selekcjonera.
Wszystko jest deterministyczne z ziarna kariery i nie używa `Math.random`.

## Pliki

| plik | co robi |
|---|---|
| `typy.ts` | typy stanu (`s.reprezentacjePZPN`): rozgrywki, mecze, zgrupowania, kadrowicze spoza ligi, ranking, selekcjoner |
| `dane.ts` | kadry PZPN (roczniki, limity kadry, zmiany, licencja), sztaby z pzpn.pl, ścieżka szkolenia, mecze 2026/27 (wyniki i strzelcy rzeczywiści), koszyki i terminy el. EURO 2028, grupy ME U-21 2027 |
| `kraje.ts` | 54 federacje UEFA i 9 spoza Europy: koszyki, punkty FIFA (18.11.2026), siła, odmiana nazw („ze Szwecją”, „na Ukrainie”) |
| `kadrowiczeRealne.ts` | 144 prawdziwych kadrowiczów (A, U-21, U-20, U-17) z datą urodzenia, klubem i dorobkiem. Generuje go `scripts/reprezentacje/dane/ekstrakt.py` |
| `rozgrywki.ts` | daty i okna, terminarz „każdy z każdym”, symulacja wyniku (Poisson, dogrywka, karne), tabele UEFA z „małą tabelą”, losowanie grup z koszyków |
| `pula.ts` | pula kandydatów (szczegóły niżej) |
| `powolania.ts` | wybór kadry według pozycji, oceny sztabu i dostępności; lista rezerwowa; kadry na siebie nie nachodzą (pierwszeństwo ma starsza). P106: jedna pula (`pulaZgrupowania`) i reguła dostępności (`powodNiedostepnosci`) dla AI i gracza-selekcjonera; `werdyktSztabu` — status i składniki oceny jednego zawodnika dla rozmowy z selekcjonerem (`rozglos/selekcjoner.ts`) |
| `mecz.ts` | skład, siła z jedenastki, strzelcy, kartki (pauza po 3., 5.… żółtej i po czerwonej), urazy, statystyki (szczegóły niżej) |
| `etapy.ts` | sezon 2026/27 z rzeczywistości i cykl dla kolejnych sezonów (szczegóły niżej) |
| `studio.ts` | przetwarzanie dzień po dniu, wiadomości (limit 4 na tydzień, mecze kadry A zawsze), skutki dla klubu, ranking FIFA, świadczenia dla klubów, migracja, przełącznik |
| `selekcjoner.ts` | oferta PZPN (licencja i renoma), tryb selekcjonera, decyzje PZPN wobec selekcjonerów AI, tematy rozmów |
| `stroje.ts` | stroje 2026 (2 komplety z pola + 3 bramkarskie, każdy z URL i pewnością), komplety kadr młodzieżowych, historia strojów, herb na koszulce (własny SVG), dobór kompletu na mecz (kontrast), API strojów rywali |
| `emblematy.ts` | emblematy rozgrywek (własne stylizowane SVG — kształt trofeum i barwy, bez plików logo) |
| `sztabOsoby.ts` | biogramy sztabów (data/miejsce urodzenia, kariera zawodnicza i trenerska) z Wikipedii; osoby bez biogramu — tylko funkcja z PZPN |
| `regulaminy.ts` | regulaminy UEFA/FIFA wszystkich rozgrywek Polski (zasady, uproszczenia gry, URL, pewność) |
| `powolaniaApi.ts`, `rejestrPowolan.ts` | wspólne API powołań (PZPN + inne federacje), szczegóły niżej |
| `budowaKadry.ts`, `wzrostRealny.ts` | budowa ciała kadrowiczów spoza ligi przez generator budowy (`engine/budowa.ts`); wzrost 74 prawdziwych kadrowiczów z Wikipedii — generator pobierający `scripts/reprezentacje/dane/wzrost.py` (uczciwy UA, pauza 1,2 s, cache `dane/cache/`, poza repo) |
| `index.ts` | publiczne API |

Szczegóły trzech plików:
- **`pula.ts`** — pula kandydatów: Polacy ze świata gry (wszystkie szczeble), prawdziwi kadrowicze zagraniczni (`rz:<slug>`), wychowankowie, którzy wyjechali za granicę (`rz:wy-<id>`), oraz wirtualne roczniki U-15–U-17 z akademii klubów centralnych (`rw:<rocznik>:<n>`). Każdy kadrowicz spoza ligi ma DNA wyprowadzone z trwałego id (`dnaOsoby("zawodnik", id)`).
- **`mecz.ts`** — statystyki trafiają do `z.kadry`, `z.kadraStat` i `z.reprezentant`. Liczone są też debiuty, kapitan (najwięcej występów) i MVP.
- **`etapy.ts`** — zawiera:
  - sezon 2026/27 z rzeczywistości;
  - cykl na kolejne sezony: Liga Narodów w latach parzystych z barażami, el. EURO/MŚ (12 grup), baraże, EURO (24 drużyny) i MŚ (48 drużyn);
  - młodzieżówkę: el. ME U-21 (9 grup po 6), baraże, ME U-21;
  - Elite League U-20;
  - U-19 i U-17: rundy jesienne i wiosenne, ME U-19 i ME U-17, MŚ U-20 i MŚ U-17;
  - Turniej Syrenki i sparingi w wolnych terminach okien FIFA.
  - Liga Narodów wg regulaminu 2026/27 (system awansów i spadków UEFA z 15.09.2026): w A ćwierćfinały (dwumecz) i Final Four (`LN_KO`),
    baraże najsłabszych trzecich i najlepszych czwartych, spadek najsłabszych czwartych; w B baraże 2. i 4. miejsc; w C bez spadków; D awansuje cała.

## Haki (integracja)

- `engine/dzien.ts` → `reprezentacjeDnia(s)` po `zycieKlubuDnia(s)`. Przetwarza dzień po dniu: zadania (losowania), ogłoszenia powołań, mecze, rozstrzygnięcia, koniec zgrupowań.
- `engine/sezon.ts`, `zagrajKolejke`:
  - `reprezentacjeDo(s, dk)` zastępuje stare `czasNaKadre/przerwaNaKadre` (ta ścieżka zostaje, gdy generator jest wyłączony);
  - `naKadrzePrzedSkladem(s, dataKolejki)` stoi po `pzpnPrzedSkladem`. Twoi zawodnicy na zgrupowaniu trafiają do `s.niedostepni`.
- `engine/sezon.ts`, `nowySezon` → `reprezentacjeNowySezon(s)` zamiast `turniejReprezentacji(s)`. Dogrywa czerwcowe turnieje i planuje nowy sezon kadr.
- `engine/types.ts` → pole `reprezentacjePZPN?`. Zgodność: `s.kadraMecze` (A i U-21) jest dalej wypełniane dla `SerwisKraj` i widżetu `ui/Reprezentacja.tsx`.
- `ui/zapis.ts` → `krok("reprezentacje", migrujReprezentacje)`. Stare zapisy dostają stan od 1 lipca sezonu, a dni do „dziś” są przeliczane po cichu.
- UI: Więcej → kafel „Reprezentacje” otwiera leniwy `ui/reprezentacje/EkranReprezentacji.tsx` z zakładkami: kadry, stroje (3D, historia, kontrast), sztab (biogramy, rekordy kadry A), terminarz (z kompletem meczu), tabele (z emblematami), powołani (wąska, rezerwowa, szeroka), ranking FIFA, historia, ścieżka PZPN, regulaminy (UEFA/FIFA z URL), selekcjoner (`ui/reprezentacje/StrojeKadry.tsx`). Ikona 🇵🇱 → `flaga` ze Studia graficznego.

## Realia (stan 3.12.2026, źródła w `zrodla.md`)

**Kadra A**
- MŚ 2026: porażka w finale baraży ze Szwecją 2:3 (31.03.2026).
- Liga Narodów 2026/27, Dywizja B, grupa 4: Szwecja, Bośnia i Hercegowina, Polska, Rumunia. Wszystkie wyniki i strzelcy są rzeczywiste; Polska zajęła 3. miejsce i zostaje w Dywizji B.
- Losowanie el. EURO 2028 odbędzie się 6.12.2026 w Belfaście. Polska jest w 3. koszyku; koszyki i terminy są prawdziwe, gospodarze rozdzieleni.
- Selekcjoner: Jan Urban. Ranking FIFA: 38. miejsce, 1506,49 pkt.

**U-21**
- Eliminacje: grupa E (dwa ostatnie mecze rzeczywiste) → awans jako najlepszy wicelider.
- Sparingi z Norwegią i Serbią.
- ME U-21 2027 w Serbii i Albanii, grupa A: Serbia, Anglia, Francja (prawdziwe terminy i stadiony).

**U-20**: Elite League 2026/27, cztery rozegrane mecze rzeczywiste (wyniki pozostałych drużyn są symulowane).

**U-19**: runda 2, liga B, grupa B7 w Przeworsku i Leżajsku (5:0 z Andorą, 2:1 z Luksemburgiem) → runda wiosenna ligi A → ME U-19 w Czechach.

**U-17**
- Turniej Syrenki 2026: wygrany, wyniki rzeczywiste.
- El. ME U-17, grupa 9 na St George's Park: wyniki Polski rzeczywiste. Wyniki meczów bez udziału Polski dobrano tak, by zgadzała się kolejność końcowa (Polska 2.).
- Dalej: runda 2 → ME U-17 na Łotwie → MŚ U-17 w Katarze.

**Kadry U-18, U-16, U-15**: dwumecze towarzyskie w oknach. Terminy i rywale są orientacyjne i oznaczone jako takie w UI.

**Przepisy**
- Zał. 1 RSTP FIFA: w oknach i na turnieje klub musi zwolnić zawodnika. Poza oknem polski klub zwalnia na mocy uchwały PZPN, a klub zagraniczny może odmówić (15%).
- Kadry 26/23/24/20/22 zawodników, zmiany 5 albo 7.
- Kartki według art. 54 regulaminu UEFA.
- Program świadczeń dla klubów: 20 tys. zł za dzień zawodnika na EURO lub MŚ (≈ 5000 USD).

## Selekcjoner (gracz)

PZPN dzwoni, gdy zwolni się stanowisko. Dzieje się to po nieudanych eliminacjach (kadra A, 70%) albo przy rotacji w kadrach młodzieżowych (7% rocznie na kadrę). Oferta wymaga:
- licencji UEFA Pro dla kadr A, U-21, U-20 i U-19; UEFA A dla młodszych;
- renomy, czyli dorobku z `trenerKariera` albo pracy na odpowiednim szczeblu.

Gracz:
- przyjmuje ofertę w zakładce „Selekcjoner” (praca jest łączona z klubem — uproszczenie gry);
- sam wybiera powołanych na najbliższe zgrupowanie;
- dostaje cele PZPN i ocenę 0–100; przy porażce i ocenie poniżej 40 może zostać zwolniony.

Media naciskają, gdy ocena spada poniżej 30.

## API dla modułów rywali (src/data/reprezentacje-zagraniczne/, src/engine/generatorSwiataReprezentacji/)

Jeden mechanizm powołań i jedno źródło strojów rywali — bez dublowania:

```ts
import { rejestrujPowolania, rejestrujStrojeRywali, kwalifikujeSieDoPolski, powolaniNaDzien, naKadrze } from "../generatorReprezentacji";
// 1) powołania innych federacji (FIFA RSTP zał. 1): zwracaj tylko zawodników, dla których kwalifikujeSieDoPolski(z) === false
rejestrujPowolania("swiatReprezentacji", (s, dataIso) => [{ zawodnikId, kraj: "Czechy", kat: "A", zgrupowanieId, od, do, obowiazkowe: true, zrodlo: "swiatReprezentacji" }]);
// 2) stroje rywali (3 z pola + 3 bramkarskie): używane przez kompletNaMecz() do kontrastu
rejestrujStrojeRywali((kraj, kat) => ({ dom: { baza, spodenki, getry }, wyj: {...}, trzeci: {...}, bramkarze: [...], zrodla: [url] }));
```

- `powolaniNaDzien(s, data)` / `naKadrze(s, id, data)` — jedyne miejsce, z którego klub/terminarz biorą powołania (PZPN + zarejestrowane).
- Polskich zawodników (U-15…A) powołuje wyłącznie PZPN (ten moduł): kandydaci z każdej ligi gry, także niższych, i z zagranicy;
  lista szeroka (`zg.szeroka`, przed turniejami finałowymi), wąska (`zg.powolani`) i rezerwowa (`rez`); terminy ogłoszeń 8–10 dni przed zgrupowaniem.
- `naKadrzePrzedSkladem` oznacza w `s.niedostepni` także zawodników mojego klubu powołanych przez inne federacje.
- Przerwy ligowe w oknach FIFA — po stronie generatora świata reprezentacji; ten moduł podaje okna (`oknaSezonu(rJ)`).
- Z modułu rywali biorę: stroje (domowy/wyjazdowy/trzeci + bramkarze) przez `rejestrujStrojeRywali`, powołania obcych federacji przez `rejestrujPowolania`.
  Do czasu rejestracji kontrast liczony jest z barw flag (`strojeRywala(...).zrodlo === "flaga"`).

## Stroje (stroje.ts)

- Komplety 2026 (dostawca 2009–2026; od 2027 nowy dostawca, projekty nieopublikowane — do ich publikacji gra używa 2026): domowy biały,
  czerwony dekolt V, czerwone panele boczne, czerwone spodenki, białe getry; wyjazdowy ciemnoczerwony (Noble Red) z jaśniejszym wzorem,
  spodenki i getry czerwone. Trzeciego kompletu w cyklu 2026 nie było — gra dodaje „Rezerwowy (cały biały)” (nawiązanie do 1982
  i 2014–2015), zakładany tylko przy braku kontrastu. Bramkarski 1 — zielony z żółtym zygzakiem (pewność NV);
  bramkarskie 2 (czarny) i 3 (pomarańczowy) — brak publicznych danych, komplety gry.
- ŻADNYCH ŹRÓDEŁ W UI: gracz widzi tylko `opis` (naturalny tekst: „Biała koszulka…, czerwone spodenki, białe getry”).
  `zrodla`, `pewnosc`, `uwaga`, `producent`, `ograniczenia` to pola wewnętrzne — nie renderować. Tester skanuje `src/ui/reprezentacje/*.tsx`
  i teksty modułu (URL, wikipedia, infobox, kody _pol…, „art. N”, RSTP, „potwierdzone”, „źródło”).
- Kadry młodzieżowe: te same wzory (infoboksy Wikipedii U-21 i U-17), pozostałe — przyjęte (NV).
- Rysowane generatorem strojów 3D (`ui/StrojSvg` → `ui/three/stroj3d.ts`), herb: `herbKadryUri()` (własny SVG), bez znaku producenta
  i bez reklam (zasady reklam: `generatorReklamStroju`, rodzaj „reprezentacja”), naszywka rozgrywek z `generatorNaszywek` (LN, el. EURO, el. MŚ).
- `kompletNaMecz(kat, rywal, polskaGospodarzem)` — komplet z pola i bramkarski kontrastujące z rywalem; zapisywane w `m.stroje` każdego meczu.
- Hak w plikach chronionych (do dopisania przez właściciela `ui/three/wzorStroju.ts`): opcjonalne pola `kolnierz`, `kolorNumeru`,
  `wzorRekawow` w `OpcjeStroju3D`/`ProjektStroju` (dziś kołnierz wynika z kolorów — odcienie dodatków dobrano tak, by wyszedł dekolt V;
  numery domowe są czerwone w rzeczywistości, a generator rysuje je ciemne na jasnym).

## Ograniczenia i haki do zrobienia (pliki chronione)

- **Mecz kadry w 3D i konferencja prasowa** — dziś mecze kadry są symulowane. Hak do dopisania przez właściciela `Mecz3D.tsx`/`konferencje.ts`:
  - w `studio.ts → zagraj()`, gdy `st.gracz?.kat === m.kat`, zamiast `rozegrajMeczPolski` otworzyć mecz 3D;
  - jako drużyny podać skład z `ustawSklad(s, st, zg, roz, m)` i rywala z `mlodziezowaSila(rywal, kat)`;
  - wynik wpisać do `m.gd/m.gg` i wywołać `rozstrzygnij`.
- **Tematy rozmów** — `tematyKadry(s, st, zawodnikId)` zwraca tematy (powołanie, kadra wojewódzka, praca selekcjonera, ranking). Podpięte: `generatorRozmow/tematyKadry.ts` (`sprawaKadry` + tematy `kadraPowolanie`, `kadraPominiety`, `kadraWojewodzka` w `WSZYSTKIE_TEMATY`); test: `npx tsx scripts/rozmowy/probka.ts --kadra`.
- **MŚ 2030/2034 i EURO 2032** — gospodarze i format zgodnie z cyklem (48/24 drużyny). Uczestników spoza UEFA jest w danych tylko 9, więc w MŚ dobiera się więcej drużyn europejskich.
- **Siła rywali** — z punktów FIFA (20 drużyn) albo z koszyka EURO 2028 (pozostałe); kadry młodzieżowe są skompresowane względem seniorów. Polska: siła z rankingu ± forma powołanej jedenastki (`REF_XI` skalibrowane testerem na świecie gry).
- **Wirtualni juniorzy** (`rw:`) — nie trafiają do lig świata gry. W kadrach U-18 i starszych pojawiają się tylko wtedy, gdy w ligach brakuje chłopców z rocznika.

- **Zwolnienia klubów (2.0.4, `zwolnienia.ts`)** — po każdym powołaniu `decyzjeKlubowPoPowolaniu`: na zgrupowanie poza oknem FIFA (kadry młodzieżowe) klub AI może nie zwolnić zawodnika (`POWOD_ODMOWY_KLUBU`); menedżer decyduje sam (`zatrzymajWKlubie` / `puscNaKadre`). W oknie FIFA, na turnieju i w kadrze A — zawsze zwolnienie. Konsultacje szkoleniowe U-15–U-19 (`zaplanujKonsultacje`, bez meczów, 2 na sezon poza oknami) — planowane przy starcie i każdym nowym sezonie kadr. Przepis PZPN do weryfikacji: `engine/rozglos/README.md`.

## Testy

- `npx tsx scripts/reprezentacje/tester.ts` — szybki: sam kalendarz kadr przez 3 sezony, determinizm. Zobacz `scripts/reprezentacje/README.md`.
- `npx tsx scripts/reprezentacje/tester.ts --gra 1` — pełna gra (dalejDzien).
- Laboratorium „przed”: `REPR_WYL=1 npx tsx scripts/laboratorium/symuluj.ts …` (stara ścieżka `engine/reprezentacje.ts`).

## Liga Narodów od 2028/29 i losowanie el. EURO 2028 (etapy.ts)

- LN 2028/29+: 3 dywizje × 18, grupa 6 drużyn (po 2 z koszyka), 6 kolejek; terminarz `terminarzLN18` (dwumecz z drużyną z tego samego
  koszyka + 4 pojedyncze mecze, z każdego koszyka jeden u siebie i jeden na wyjeździe). Rozstrzygnięcie w `rozstrzygnij` (case "LN", gałąź 6 drużyn).
  Źródło: uefa.com (koncepcja z 20.05.2026), en.wikipedia „2028–29 UEFA Nations League”.
- El. EURO 2028: `losujEuro2028` — grupy A–F po 4 (kolejki 5–10), G–L po 5; zwycięzcy ćwierćfinałów LN w różnych grupach A–F, w G–L najwyżej
  jedna drużyna zajęta w marcu (`LN_BARAZE_2027` + przegrani ćwierćfinaliści), koszyk 5 tylko do G–L, gospodarze + Irlandia Płn. rozdzieleni.
  Źródło: en.wikipedia „UEFA Euro 2028 qualifying” (Competition-related restrictions).
- Ranking FIFA: EURO 35 / od ćwierćfinału 40, MŚ 50 / 60. Zakładka „Ranking” pokazuje miejsce z `miejsceWRankingu` (generatorSwiataReprezentacji).

## Mecz kadry na żywo z kalendarza zawodnika (łatka 1.13, naZywo.ts)

- Zawodnik kariery powołany na listę podstawową (nie rezerwową, nie odesłany, zdrowy, bez pauzy za kartki): w dniu meczu Polski
  `meczKadryDnia` daje wejście „Zagraj mecz” — ta sama droga co każdy mecz dnia (`karieraZawodnika/mecz.ts`).
- Na czas meczu powstają dwie drużyny meczowe (`kadra-pl`, `kadra-rywal`), znikają po meczu. Skład, ławka i role (kapitan, karne,
  wolne, rożne) — asystent AUTO A–Z (`generatorTaktyki/druzynaAZ.ts: ustawKadreAZ`); zmiany i 12 rezerwowych — przepis 3 IFAB /
  regulaminy UEFA (`generatorTaktyki/przepisy.ts`). Wynik, skład, strzelcy i kartki trafiają do meczu (`MeczR.naZywo`), a
  `rozegrajMeczPolski` liczy z nich występy, gole i debiuty (te same liczniki co przy symulacji).
- Mecz Polski z powołanym zawodnikiem kariery czeka na jego dzień (`studio.ts: czekaNaZawodnika`) — przegląd kolejki, który sięga
  kalendarzem naprzód, nie rozgrywa go wcześniej. Junior na zgrupowaniu nie gra w tym czasie w lidze juniorów.
- Mecze z prawdziwym wynikiem (już rozegrane w rzeczywistości) nie mają wejścia na żywo — liczy się prawdziwy wynik.
- Luka: kadra rywala jest generowana (siła z tabeli krajów i rankingu młodzieżowego, imiona z narodowości rywala) — gra nie ma
  pełnych kadr innych federacji.
