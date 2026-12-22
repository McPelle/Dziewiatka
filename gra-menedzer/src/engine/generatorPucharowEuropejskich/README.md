# Generator pucharów europejskich (Liga Mistrzów, Liga Europy, Liga Konferencji)

Cały sezon UEFA od I rundy eliminacji (lipiec) do trzech finałów (maj–czerwiec): polskie kluby z tabel gry, ponad 400
prawdziwych klubów zagranicznych, lista dostępu wg rankingu federacji, losowania, faza ligowa 36 drużyn, drabinka,
premie UEFA i współczynniki liczone z wyników gry. Od sezonu 2026/27. Generator jest deterministyczny: wszystko wynika
z ziarna kariery, a mecze klubu gracza rozgrywa silnik gry.

Każdy fakt ma źródło w `zrodla.ts` (`ZRODLA_UEFA`: klucz, URL, opis, pewność). Pewność „potwierdzone” oznacza dokument
UEFA albo PZPN, „wtorne” to Wikipedia lub kassiesa.net, a „model” to założenie gry. Klucze źródeł są cytowane
w komentarzach plików.

## Pliki

| plik | co robi |
|---|---|
| `zrodla.ts` | źródła (URL-e) — tylko dla skryptów i komentarzy, nigdy w UI |
| `typy.ts` | `SezonUefa` (stan w zapisie: `s.uefa`), `HistoriaUefa` (`s.uefaHist`), `MeczU`, `ParaU`, `Etap`, `Rozg` |
| `dostep.ts` | lista dostępu: `miejscaLigowe(n)`, `miejscePucharu(n)`, `przydzielFederacji(n, tabela, zdobywcaPP, {obroncy, eps, bezLigi})`, `tabelaDostepu(n)` |
| `terminy.ts` | kalendarz 2026/27 (wszystkie etapy) i `przesunDate` (kolejne lata, ten sam dzień tygodnia), godziny 18:45/21:00, finały 2027–2029 |
| `regulamin.ts` | przepisy meczowe (`ZASADY_MECZU`), VAR, kategorie stadionów, kartki, kary za pirotechnikę |
| `premie.ts` | premie UEFA 2026/27 (okólnik 48/2026), kurs 4,25 zł/€ |
| `wspolczynniki.ts` | punkty meczów, bonusy, współczynniki sezonowe i 5-letnie, `rankingDlaSezonu(h, rok)`, `wspKlubu` |
| `losowania.ts` | rozstawienie, eliminacje (bez par z jednej federacji, pary zakazane), koszyki, faza ligowa, pary play-off fazy pucharowej i drabinka 1/8 |
| `obsada.ts` | uczestnicy sezonu: 2026/27 z realnej obsady (`data/kluby-europejskie/sezon2026.ts`), dalej ligi zagraniczne symulowane, Polska z gry |
| `symulacja.ts` | `utworzSezon`, `przetworzDo(sz, data, silnik)` (idempotentne, dzień po dniu), balans etapów, tabela fazy ligowej, rozstrzygnięcia, premie i punkty |
| `kadra.ts` | zgłoszenie UEFA: lista A (25, w tym 8 szkolonych lokalnie, z nich maks. 4 w federacji) i lista B (ur. od 1.01 roku sezonu − 21), terminy zgłoszeń |
| `gra.ts` | most ze światem gry: tworzenie sezonu z tabel Ekstraklasy i z `zdobywcaPP` (generatorPucharow), licencja, mecze gracza, kluby-goście, stadion, sędzia, pirotechnika, premie do kasy, wiadomości, konferencje, archiwum |
| `skladyZastepcze.ts` | składy zastępcze (23 zawodników, deterministycznie) dla klubów bez prawdziwej kadry — pule nazwisk z `narodowosci` albo z prawdziwych kadr kraju |
| `przedmeczowe.ts` | smaczki przed meczem gracza: bilety dla kibiców gości (D-10: pula 5% pojemności, cena maks. LM 50 € / LE 35 € / LK 20 €, finał — pula UEFA dla finalisty ok. 28–30% biletów jak w finałach 2024–2026, zakaz wyjazdowy / recydywa pirotechniczna → brak puli), MD-1: przyjazd rywala lub nasz wylot czarterem z lotniska miasta klubu, godzinny oficjalny trening gości na stadionie (media: cały albo pierwsze lub ostatnie 15 min), konferencja prasowa UEFA w dwóch językach (PL/EN) |
| `most.ts` | **jedyny moduł ładowany statycznie** (dzien.ts, UI): `uefaDzien`, `meczUefaDnia`, `kontekstMeczuUefa`, `zasadyZmianUefa`, `zaladujUefa` |
| `index.ts` | publiczne API (tylko przez `import()`) |

## Format

* **Eliminacje:** I runda, II runda, III runda i play-off, ze ścieżką mistrzów (`…M`) i ligową/główną (`…L`). Dwumecze
  rozgrywane są bez goli na wyjeździe: przy równym bilansie jest dogrywka 2×15 min, a potem karne. Przegrani spadają
  niżej:
  - z LM: Q1 → LK Q2M, Q2M → LE Q3M, Q2L → LE Q3L, Q3M → LE POM, Q3L → LE LP, POM/POL → LE LP;
  - z LE: Q1 → LK Q2L, Q3 → LK PO, PO → LK LP;
  - z LK nikt nie spada niżej.
  Przepływy opisują tabele `ZW`/`PR` w `symulacja.ts`.
* **Faza ligowa** ma 36 drużyn w 4 koszykach po 9 (LK: 6 koszyków po 6):
  - LM i LE grają 8 meczów, po 2 rywali z każdego koszyka (jeden u siebie, jeden na wyjeździe);
  - LK gra 6 meczów, po 1 rywalu z koszyka (3 u siebie, 3 na wyjeździe);
  - nie ma rywali z własnej federacji, a z jednej federacji mogą być maksymalnie 2.
  Kryteria tabeli: punkty, różnica bramek, bramki, bramki na wyjeździe, zwycięstwa, zwycięstwa na wyjeździe, punkty,
  różnica bramek i bramki rywali, współczynnik. Miejsca 1–8 dają 1/8 finału, 9–24 play-off fazy pucharowej
  (9–16 rozstawieni), 25–36 odpadają.
* **Faza pucharowa:** play-off, 1/8 (drabinka wg miejsc), ćwierćfinał, półfinał i finał (jeden mecz, teren neutralny):
  - 2026/27: Madryt, Frankfurt, Stambuł;
  - 2027/28: Monachium, Bukareszt, Turyn;
  - 2028/29: Barcelona, Belgrad, Budapeszt;
  - później: pula kandydatów (model).
* **Terminy:** LM gra we wtorek i środę o 18:45 i 21:00, LE i LK w czwartek. Eliminacje odbywają się w lipcu i sierpniu
  (wt–czw). Kolejne sezony zachowują dzień tygodnia z kalendarza 2026/27.
* **Przepisy:**
  - 23 zawodników w protokole, w tym 12 rezerwowych;
  - 5 zmian w maks. 3 przerwach, +1 zmiana w dogrywce;
  - pauza za żółte kartki: w eliminacjach za 3. i 5., od fazy ligowej za 4. i 6.;
  - kartki zerowane po eliminacjach i po ćwierćfinałach;
  - VAR: LM i LE od eliminacji, LK od play-off;
  - kategoria stadionu UEFA: Q1–Q2 kat. 2, Q3 kat. 3, od play-off kat. 4; gdy stadion jej nie spełnia, gra się na
    obiekcie zastępczym;
  - sektor gości 5%, bilet dla gości maks. 50 €;
  - kara za pirotechnikę wg Aneksu A Regulaminu Dyscyplinarnego.
* **Premie** (okólnik 48/2026):
  - start: LM 18,62 mln €, LE 4,31 mln €, LK 3,17 mln €;
  - wygrana i remis, miejsce 1–36, filar wartości;
  - rundy pucharowe, zwycięzca;
  - eliminacje i premia solidarnościowa.
  Do kasy trafiają tylko premie klubu gracza. Polskie kluby AI mają premie tylko zapisane, więc ekonomia nie dryfuje.
* **Współczynniki:**
  - eliminacje: 1 pkt za zwycięstwo, 0,5 za remis (tylko dla federacji);
  - od fazy ligowej: 2 pkt i 1 pkt, plus bonusy za fazę i rundy;
  - współczynnik federacji = suma punktów / liczba klubów;
  - współczynnik klubu = maks(5 sezonów, 20% współczynnika federacji).
  Ranking z końca sezonu N−2 wyznacza listę dostępu sezonu N. Sezon 2026/27 korzysta z rankingu UEFA 2025, 2027/28
  z rankingu 2026, a od 2028/29 ranking liczy się z wyników gry (ostatnie 5 sezonów, w tym historyczne z danych).
  - P97 (2.1.18, KROK 0 — Annex D regulaminu LM 2026/27, D.3–D.8, `ANNEX_D`): wartości liczone do tysięcznych i **obcinane**
    (D.7, `doTysiecznych`); przy równym współczynniku klubu (rozstawienia w losowaniach eliminacji i koszykach fazy ligowej,
    wolny los, tabela fazy ligowej) decyduje współczynnik najnowszego sezonu, potem kolejnych, potem federacji (D.8,
    `kryteriaRownegoWsp`, pole `tb` uczestnika); przy równym współczynniku federacji — sezony od najnowszego (D.8). Ostatnie
    kryterium klubowe D.8 (miejsce w lidze krajowej) gra pomija — ligi zagraniczne nie mają tej historii; dalej decyduje klucz.
  - Przesunięcia listy dostępu: gdy same przepływy (nieparzysty etap bez drużyn bezpośrednich) dają fazie ligowej 35 albo 37
    drużyn, awaryjnie przesuwa się 1–4 drużyny bezpośrednie o etap (najniżej notowane wstecz, najwyżej naprzód), aż każda faza
    ligowa ma 36 (UEFA: decyzje administracji, D.9 / zasady przesunięć listy dostępu — model gry).

## Polska — miejsce / Puchar Polski → puchar i runda

**2026/27** (Polska 15. w rankingu 2025; źródła: `DOSTEP_2627`, `DOSTEP_LE_2627`, `DOSTEP_LK_2627`, `RANKING_2025`, `PP_DOSTEP`)

| miejsce / PP | puchar i runda | realnie 2026/27 |
|---|---|---|
| mistrz | LM, II runda el. (ścieżka mistrzów) | Lech Poznań |
| wicemistrz | LM, II runda el. (ścieżka ligowa) | Górnik Zabrze |
| zdobywca STS PP | LE, III runda el. (ścieżka główna); gdy zdobywca jest w top 2, miejsce przechodzi na 3. drużynę | (Górnik = wicemistrz) → Jagiellonia |
| 3. miejsce | LK, II runda el. (ścieżka ligowa); po przesunięciu gra 4. | Raków Częstochowa |
| 4. miejsce | LK, II runda el. (ścieżka ligowa); po przesunięciu gra 5. | GKS Katowice |

**2027/28** (Polska 12. w rankingu 2026; `RANKING_2026`, Annex D.2)

| miejsce / PP | puchar i runda |
|---|---|
| mistrz | LM, runda play-off (ścieżka mistrzów) |
| wicemistrz | LM, II runda el. (ścieżka ligowa) |
| zdobywca STS PP | LE, runda play-off |
| 3. miejsce | LE, II runda el. |
| 4. miejsce | LK, II runda el. (ścieżka ligowa) |

Przesunięcia:
- Zdobywca PP z miejsca dającego wyższą rundę zachowuje swoje miejsce, a jego miejsce pucharowe przechodzi na najwyższą
  drużynę ligi bez kwalifikacji.
- Klub bez licencji UEFA (`licencjaUefa`: poziom ≤ 2 i kasa > −15 mln zł) jest pomijany, a miejsce dostaje następny.
- Obrońca tytułu LM lub LE wchodzi do fazy ligowej LM, a obrońca tytułu LK do fazy ligowej LE. Jego miejsce krajowe
  zwalnia się dla kolejnej drużyny.
- Nieparzyste liczby drużyn i inna niż 36 liczba w fazie ligowej są wyrównywane przesunięciami jak w UEFA
  (`zbalansuj`; lista w `sz.przesuniecia`).

## Dane klubów zagranicznych — `src/data/kluby-europejskie/`

| plik | zawartość |
|---|---|
| `baza.ts` | wygenerowany przez `scripts/puchary-europejskie/buduj_kluby.py` z rankingu klubowego UEFA 2026 (kassiesa, `zrodla/kassiesa_trank2026.tsv`); wiersz: `[id, nazwa w grze, nazwa UEFA, kod federacji, punkty 2021/22…2025/26 (−1 = nie grał), siła 40–92]`; **nie edytować ręcznie** |
| `uzupelnienia.ts` | ręczne uzupełnienia (`UzupelnienieKlubu`): miasto, stadion, pojemność, kategoria UEFA, stadion zastępczy, barwy, trener, kadra, stroje, `zrodla` (URL-e) |
| `kraje.ts` | 55 federacji: współczynniki sezonowe 2021/22–2025/26, ranking 2025 (lista dostępu 2026/27), zawieszenie (Rosja), brak ligi (Liechtenstein) |
| `sezon2026.ts` | realna obsada 2026/27: kolejność kwalifikowanych drużyn w lidze i zdobywca pucharu dla każdej federacji, obrońcy tytułów |
| `typy.ts` | `KlubEuropejski`, `ZawodnikKlubuEuro`, `KompletEuro`/`StrojeEuro` (format wspólny z agentem danych) |
| `kadry.ts`, `szczegoly.ts`, `historia.ts`, `otoczenie.ts` | dane agenta „prawdziwe kluby europejskie” (API: `engine/klubyEuropejskieRealne`) |

Zasady danych:
- `id` = `KOD-slug-nazwy-uefa` (np. `ESP-real-madrid`). To stały klucz używany w zapisach gry.
- Polskie kluby mają w sezonie klucz `pl:<id klubu w grze>`.
- Siła klubu to model. W kolejnych sezonach siła dryfuje (`silaSezonu`), a ligi zagraniczne są symulowane z siły.
- Nowy klub dodaje się przez ponowne uruchomienie `buduj_kluby.py` (ranking) albo wpis w `uzupelnienia.ts` ze źródłami.
- Prawdziwe kadry rywali gracza wczytuje w tle `kadraKlubuEuro(id)`. Gdy nie zdążą się wczytać, skład jest generowany
  z puli imion federacji. Każda nowa osoba dostaje DNA (`zapewnijDna`).

## Integracja z grą

* **Krok dnia.** `dzien.ts` wywołuje `uefaDzien(s, data)` (most). Silnik ładuje się leniwie przy pierwszym dniu.
  Pominięte dni są nadrabiane, bo przetwarzanie po datach jest idempotentne. Sezon tworzy się w pierwszym dniu sezonu gry
  (okres letni; tabele z `tabelePoprzednie`, zdobywca PP z `zdobywcaPP`), a domyka po finałach, przy przejściu sezonu:
  archiwum, sprzątanie klubów-gości.
* **Plan tygodnia.** Dzień meczu UEFA ma typ `"europa"` i ikonę ⭐. Domowy STS PP omija ten tydzień (harmonogram
  `s.europa` z `zGeneratora`). `przewin` zatrzymuje się na meczu.
* **Mecz gracza.** Mecz na żywo pokazuje `PrzyciskUefa.tsx` (PanelDnia/PanelOkresu) przez `MeczNaZywo` z zasadami UEFA
  (`zasadyZmianUefa`). Bez meczu na żywo gra `zagrajMecz`. Obowiązują lista A/B i osobne kartki UEFA. Sędzia pochodzi
  z `obsadaUefa` (generatorSedziow). Do tego stadion lub obiekt zastępczy, relacja, prasa, konferencja, renoma,
  zaufanie kibiców i wyjazd kibiców.
* **Rozgrywki meczu** (naszywki, stroje, transmisja): `kontekstMeczuUefa(s, data)` zwraca `{ rozgrywki: "LM"|"LE"|"LK",
  nazwa, etap, neutralny, godz }`, a `meczUefaDnia(s, data).m.r` daje to samo.
* **UI.** Puchar → „⭐ Europejskie puchary” (leniwy `src/ui/EuropejskiePuchary.tsx`) ma zakładki: nasza droga, eliminacje,
  faza ligowa 36, drabinka, strzelcy (od fazy ligowej), losowania z koszykami (przycisk „🎥 3D”), premie, ranking UEFA
  i lista dostępu (z prognozą), historia. Bez źródeł, URL-i i numerów artykułów (źródła tylko w kodzie i skryptach).
  Emblematy rozgrywek są własne (`EmblematRozgrywek`), a nazwy rozgrywek prawdziwe.
* **Losowanie w 3D** (`src/ui/three/LosowanieUefa3D.tsx`, leniwie): gala fazy ligowej w Monako, losowania par w Nyonie.
  Ekran LED w barwach rozgrywek, szklane misy z kulami (po jednej na koszyk), prowadząca, dyrektor rozgrywek z tabletem
  i ambasador (trwałe id → DNA), który wyjmuje i otwiera kule (rekwizyt w dłoni modelu, Studio ruchu). Bez WebGL — lista.
* **Motyw przedmeczowy** (`src/ui/hymnUefa.ts`, leniwie z `MeczNaZywo`): WŁASNE, oryginalne kompozycje gry (nie hymn UEFA)
  — LM chór D-dur 3/4, LE blacha B-dur, LK smyczki G-dur — syntezowane na wspólnym DSP (`ui/dzwiek/dsp`) z pogłosem,
  grane przy wyjściu drużyn, cichną z pierwszym gwizdkiem; respektują wyciszenie meczu.
* **Przekładanie meczów ligi** (`kalendarz.ts: przelozenieZPowoduPucharow`, jak w Ekstraklasie SA na wniosek klubu):
  mecz UEFA w czwartek/piątek → mecz ligowy klubu z soboty na niedzielę; mecz UEFA we wtorek następnego tygodnia →
  z niedzieli na sobotę. Przekładany jest tylko mecz klubu grającego w pucharach (pozostałe mecze kolejki bez zmian),
  decyzja zapisana w `s.uefa.przelozenia["sezon:kolejka"]` i ogłoszona w wiadomościach. Data gry liczy się od prawdziwego
  poniedziałku tygodnia (`poniedzialekTygodnia`); stare zapisy dostają migrację `migrujKalendarz` (`s.wersjaKalendarza = 2`)
  z komunikatem „📅 Kalendarz uporządkowany…”.
* **Mecze po zakończeniu ligi** (finały LM/LE/LK, przełom maja i czerwca): karta `src/ui/FinalUefaPoSezonie.tsx` na pulpicie
  „Koniec sezonu” — „📺 Na żywo” (MeczNaZywo z zasadami UEFA, dogrywka i karne) albo „⏩ Rozegraj”; `most.ts:
  meczeUefaPoSezonie` / `rozegrajUefaPoSezonie`.
* **Mecze klubów zagranicznych** grają ze składami: hak `Silnik.kadra` — prawdziwe kadry (`data/kluby-europejskie/kadry`,
  wczytywane leniwie), a bez kadry — skład zastępczy. Strzelców przydziela `przypiszStrzelcow` (wagi pozycji, 4% samobójów)
  z osobnego strumienia losowości (wynik nie zależy od tego, czy kadry zdążyły się wczytać). Klasyfikacja strzelców
  od fazy ligowej (`sz.strzelcy`), strzelcy meczów polskich klubów w `m.strz`.
* **Stare zapisy.** Bez `s.uefa` sezon tworzy się przy pierwszym dniu. Jeśli sezon zaczął się po 6.07 przy istniejącym
  starym `s.europa`, ustawiane jest `sz.pozno`: klub gracza rozgrywa model, bez premii, a stary widok zostaje do końca
  sezonu.

## Tester i laboratorium

```bash
npx tsx scripts/puchary-europejskie/tester.ts            # silnik: 3 sezony + kariera Lecha do grudnia (~2 min)
npx tsx scripts/puchary-europejskie/tester.ts --bez-gry  # tylko silnik (~5 s)
npx tsx scripts/puchary-europejskie/tester.ts --pelny    # kariera przez cały sezon + przejście do 2027/28
npx tsx scripts/puchary-europejskie/laboratorium.ts --ziarno 7     # dryf ekonomii: ten sam świat z UEFA i bez (9 metryk)
npx tsx scripts/puchary-europejskie/laboratorium.ts --lab --sezony 2 --poziom 1   # pełne laboratorium z załadowanym UEFA
```

Tester sprawdza:
- listę dostępu (15. i 12. miejsce), przesunięcia, licencję i obrońców;
- liczby drużyn i par na każdym etapie oraz 36 w fazie ligowej;
- losowanie fazy ligowej (koszyki, federacje, dom/wyjazd) i tabelę 36 drużyn;
- terminy (wt/śr/czw, weekendy Ekstraklasy, okna FIFA także od 2027/28, 2 dni przerwy);
- przepisy (dogrywka i karne tylko w rewanżu lub finale, bez goli na wyjeździe) i premie;
- strzelców (> 90% goli od fazy ligowej przypisanych, zgodność ze stanem meczu);
- zmianę współczynnika, która zmienia przydział, oraz determinizm;
- w grze: mecze gracza silnikiem gry, mecze ligowe ≥ 2 dni od UEFA (przełożenia zapisane i ogłoszone), sędziów,
  stadion, gości z DNA i prawdziwą kadrą, bilety (pula 5%, limit ceny), MD-1 (przyjazd, trening, konferencja PL/EN),
  brak źródeł/URL-i w wiadomościach, premie w kasie, zapis i odczyt.

Laboratorium porównuje sezon bez silnika UEFA (stary moduł `europa`) i z nim: kasa klubów AI, mediana pensji, OVR ligi,
liczba klubów i zawodników, brak klubów-gości po sezonie, premie klubu gracza. Ziarna 7 i 11: bez dryfu.

## Ograniczenia (faktyczne)

- Ligi zagraniczne od 2027/28 są symulowane (prawdziwe tabele istnieją tylko do 2025/26).
- Przełożenie na poniedziałek: model tygodnia gry ma 7 dni (pon–nd, `s.dzien` 0–6), a mecz kolejki jest w tym samym
  tygodniu co plan — najpóźniejszy dzień to niedziela. Przy meczu UEFA w czwartek niedziela daje 3 dni przerwy
  (jak przy większości realnych przełożeń Ekstraklasy), więc poniedziałek nie jest potrzebny do uniknięcia kolizji.
- Losowania rund pucharowych odbywają się w dniu, w którym znani są wszyscy uczestnicy, a nie w realnych datach losowań.
- Mecze zagraniczne eliminacji i fazy ligowej są usuwane z zapisu po rozstrzygnięciu. Zostają wyniki par, tabela 1–36
  i klasyfikacja strzelców. Sezon zajmuje w zapisie ok. 180 KB.

## 2.1.20 — listy A/B (P105) i KMŚ (P98)

Regulamin LM 2026/27 (REG_LM), art. 31–32:
* „szkolony w klubie” (31.06) / „w federacji” (31.07): 3 pełne sezony albo 36 miesięcy zarejestrowania w wieku 15–21 lat
  w obecnym klubie / w klubach tej samej federacji, **bez względu na obywatelstwo**. Gra liczy to z historii kariery
  (`sezonyWWieku15do21`); bez historii — wychowanek klubu jest szkolony w klubie. Polak bez szkolenia w Polsce nie jest już
  liczony jako „szkolony w federacji”.
* lista B (31.12): urodzeni 1.01.2005 lub później **i** od 15. urodzin 2 lata nieprzerwanie uprawnieni do gry w klubie.
* min. 2 bramkarzy na liście A i 3 łącznie (31.13) — ostrzeżenie w zgłoszeniu.
* po fazie ligowej maks. 3 nowe nazwiska (32.01) — zimowe zgłoszenie bierze poprzednie.
* te same zgłoszenia robią polskie kluby AI (`sz.kadryPL`); siła i skład polskich klubów w meczach UEFA — tylko zgłoszeni.

KMŚ FIFA (`engine/klubowyMs.ts`): co 4 lata (od 2025), w czerwcu wiadomość z 12 klubami UEFA wg zasad edycji 2025
(inside.fifa.com: 4 zwycięzców LM z czterech sezonów + ranking czterech sezonów — w grze punkty współczynnika z archiwum).
Format edycji 2029 i limit klubów z jednej federacji nie są potwierdzone w oficjalnym źródle — gra turnieju nie rozgrywa.
