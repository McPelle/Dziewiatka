# Generator taktyki — asystent AUTO

Asystent trenera przygotowuje pełny plan na najbliższy mecz i (gdy gracz włączy AUTO) stosuje go przed każdą kolejką.
Silnik meczu dostaje wszystko przez **istniejące** pola taktyki (`engine/taktyka.ts`, `data/role.ts`, `s.wykonawcy`,
`s.taktyka.lawka` w meczu na żywo) — model wyniku meczu się nie zmienia.

## AUTO = cała drużyna, w 6 trybach (9.12)

AUTO zawsze przygotowuje drużynę w CAŁOŚCI (dawny zakres „tylko skład” ze starych zapisów działa jak pełny). Tryb
(`s.taktyka.asystent.tryb`, `tryby.ts`) to osobny mechanizm na każdym etapie: ocena zawodników (kogo wystawić), ranking
formacji, mentalność, instrukcje, plan zmian i plany na wynik:

| tryb | co robi |
|---|---|
| `auto` | najlepsza drużyna na TEN mecz z myślą o terminarzu: zagrożony pauzą nie gra przed hitem tych samych rozgrywek, kluczowi lekko oszczędzani przed bliskim ważniejszym meczem, pogoda, boisko, raport skauta |
| `najmocniejszy` | najsilniejsza XI bez kalkulacji (zmęczenie tylko < 65%), mniej przywiązania do starej formacji, wyższy pressing przy świeżym składzie |
| `rotacja` | najświeżsi: kondycja, ACWR, ryzyko urazu (podatność, wiek), kto grał ostatnio, dni do następnego meczu; znane ustawienie, bez wysokiego pressingu, wcześniejsze zmiany |
| `mlodziez` | U-21/U-23 z potencjałem do XI, weterani odpoczywają |
| `podRywala` | zawodnicy i formacja pod słabości rywala (powietrze, wolni obrońcy, wysoki pressing, bramkarz) |
| `oszczedzanie` | przed pucharem/Europą/hitem: kluczowi i zagrożeni pauzą odpoczywają, spokojniejsza taktyka, zmiany od 55' |

* **Przydział ról** (`przydzial.ts`): algorytm węgierski na kolumnach „rola × kopia” z rosnącą karą (drugi rozgrywający
  z głębi, drugi „słup”…) — optimum globalne sumy przydatności zawodników w rolach przy ograniczeniach układu drużyny.
  Wybór XI i ustawienie na slotach też węgierskie, z lekkim składnikiem roli (box-to-box idzie do środka, nie na skrzydło).
  Błąd gracza (135% box-to-box → „niszczyciel”) — test: `npx tsx scripts/asystent-auto/rola.ts`.
* **Kontekst meczu** (`kontekst.ts`): rodzaj (liga/puchar/UEFA/reprezentacja), waga („hit”: derby, czołówka, dół tabeli,
  końcówka, finał pucharu), następny mecz i dni przerwy (liga, puchar, UEFA), pogoda i boisko z `generatorPogody`,
  murawa (`murawa/hak`), raport skauta (`s.raportRywala`), miejsca w tabeli.
* **Przepisy wg rodzaju meczu** (`przepisy.ts: regulyZmianMeczu`): PZPN/ZPN (zmiany.ts), puchar (dogrywka), UEFA
  (5 zmian/3 przerwy, 12 rezerwowych, bez krajowego młodzieżowca i limitu spoza UE, osobne kartki), reprezentacja
  (o punkty / towarzyski do 6 zmian). Plan zmian: maks. limit − 1, w dozwolonych okienkach, młodzieżowiec za młodzieżowca.
* **Odprawa** (`odprawa.ts`): dlaczego to ustawienie, co zmieniłem względem poprzedniego (formacja, kto za kogo z powodami,
  role, mentalność, pressing, rozegranie, wykonawcy SFG, tryb), zadania, na co uważać u rywala (+ raport skauta),
  warunki, terminarz, zmiany i przepisy. Warianty zdań deterministyczne z ziarna.
* **Model meczu** (`modelMeczu.ts`): asystent ocenia kandydatów TYM SAMYM wzorem, którym gra silnik — `silaSkladu`
  (dopasowanie slotów, linie, kształt), `xgSil` (nachylenie i nasycenie szczebla), atut boiska, `NAST_MN`,
  `starcieKsztaltow`, `efektTaktyki` (jakość wykonania wg licencji/sztabu/zgrania), zgranie z ustawieniem — i z rozkładu
  Poissona liczy oczekiwane punkty. Ranking formacji (×10 + małe dodatki trybu i +0,8 za znane ustawienie), wybór
  nastawienia (w granicach trybu; pomysł trenera zostaje przy różnicy < 0,02 pkt) i strażnik instrukcji (instrukcja
  kosztująca > 0,01 pkt wraca do neutralnej). Statystyka i diagnoza: `scripts/asystent-auto/porownanie.ts`.
* **Haki** (`haki.ts`, liść bez cyklu importów): `mecz` — puchar.ts (`rundaPucharu`, rodzaj „puchar”, pauzujący w PP
  poza składem); `kadra` — generatorReprezentacji/mecz.ts (`ustawSklad`, gracz-selekcjoner z AUTO: `reprezentacja.ts`,
  formacja i XI algorytmem węgierskim, 12 rezerwowych, zmiany wg meczu towarzyskiego / o punkty, `MeczR.odprawa`);
  `zmianyLive` — meczNaZywo.ts (co minutę: plan zmian AUTO przez `zmianaGracza`, te same przepisy co zmiana gracza).
* API: `planAsystenta(s, { tryb, rodzaj, rywalId… })`, `zastosujTryb(s, tryb)`, `asystentMeczu(s, { rywalId, uSiebie, rodzaj })`
  (hak meczów UEFA), `TRYBY`, `kontekstMeczu`, `regulyZmianMeczu`, `optymalneRole`, `najlepszeRolePelne`.
* UI: `ui/taktyka/AsystentTaktyki.tsx` (Ręcznie/AUTO, tryby, zakładka „Odprawa”), `ui/taktyka/TrybyAsystenta.tsx` (przyciski
  trybów na ekranie składu zamiast dawnych „Najmocniejszy / Rotacja / Szansa dla młodych”).
* Tester: `npx tsx scripts/asystent-auto/tester.ts [--ziarna 2026,7]` (README: `scripts/asystent-auto/README.md`).

## Obszar E (sesja 6, 23.12): A–Z w każdym trybie i 4 kariery 1:1

**Kontrola A–Z** (parytet 187): każdy z 6 trybów × rywal (najsilniejszy i najsłabszy w lidze). Sprawdzane:
- XI wg przepisów (`bledySkladu`);
- ławka w limicie rezerwowych;
- role z katalogu i zgodne z miejscem;
- 3 karnych, wolne i rożne z XI;
- kapitan z opaską w XI;
- plan zmian w limicie i okienkach, schodzący z XI, wchodzący z ławki;
- plan pod TEGO rywala (inny plan na silnego i słabego).

**Role „z nazwy” na swoim miejscu:** „Ofensywny boczny obrońca” (`boczny_of`) na LO/PO i „Cofnięty rozgrywający” (`regista`) na DP.
`ROLE_SLOTU` je dopuszczało, a `rolaSprzecznaZeSlotem` odrzucało, i w trybie „oszczędzanie” plan dostawał rolę „sprzeczną”.
Teraz nie są sprzeczne (`przydzial.ts: ROLE_MIEJSCA`).

**Zmiany AUTO w meczu symulowanym i granym** — jeden mechanizm:
1. Najpierw plan asystenta (`planZmian`): w symulacji w `mecz.ts`, na żywo w `zmianyAsystentaLive`.
2. Potem ten sam ogólny mechanizm co trener AI w danym trybie (symulacja: zmęczenie, forma, kartki; na żywo: przerwa i okna trenera).
   Ogólne zmiany ruszają dopiero po ostatniej minucie planu.
3. Drużyna gracza zmienia przez `zmianaGracza`, czyli z przepisami o młodzieżowcu i limicie spoza UE.
4. Taktyka i nastawienie zostają decyzją gracza (plany na wynik).

Wcześniej:
- w meczu symulowanym plan asystenta był ignorowany (zmiany robił ogólny automat), a ławka nie była ławką asystenta;
- w meczu granym drużyna menedżera z AUTO przy pustym planie nie robiła żadnej zmiany;
- w karierze zawodnika działał plan i do tego drugi, ogólny mechanizm.

**Ławka:** symulacja i mecz na żywo używają jednej funkcji (`lawkaMeczu`: rezerwowy bramkarz, ławka asystenta AUTO, młodzieżowcy na miejscach 10–12).
A/B na szczeblu 5 (3000 meczów, ziarno 7): gole, kartki i wyniki bez zmian.

**Gra B:** nagrania nie pokazują ustawiania składu. Widać tylko zmiany w meczu (N6 0:50, N10 0:54: tablica sędziego technicznego, 8–10 s).
To robi oprawa 3D (sesja 4) i sędzia techniczny w `aiSedziow3d`.

**Kluby AI** (decyzja koordynatora 23.12): skład klubów AI liczy ten sam rdzeń oceny co AUTO gracza (`wybor.ts: skladKlubuAI`).
Wspólne są ocena tygodnia (forma, kondycja, obciążenia), przydział do slotów algorytmem węgierskim z rolą, młodzieżowiec i limit spoza UE.
Tania ścieżka: jedna formacja, wybrana przez trenera AI (`formacjaAI`, przeciw graczowi `formacjaAIPodRywala`), bez planu pod rywala.

Gdzie działa:
- kolejka: `sezon.ts autoSkladAI` i szybka kolejka;
- mecz na żywo z klubem AI: `rozpocznijMeczNaZywo`.

Pomiar:
- 0,88 ms na klub po rozgrzaniu (cel ≤ 1 ms); dawny `autoSklad` 0,12 ms;
- 149/149 składów zgodnych z przepisami;
- siła jedenastki jak dawniej (różnica 0,28%; atak i obrona ± 0,2 na każdym szczeblu przy 2 ziarnach);
- średnio 0,3–1,2 zawodnika inaczej niż dawniej (forma i zmęczenie).

Laboratorium kalibracji całego świata (1 sezon, 1500 + 300 meczów na szczebel) mieści się w szumie losowania.
Warstwa „mecze”, której zmiana nie dotyczy, waha się o ± 0,25 gola.

**Nie zrobione:** pełny plan asystenta dla rywala gracza. Instrukcje klubów AI pochodzą z tożsamości trenera (`taktykaZespolu/plan`), a nie z `s.taktyka`.
Pełny plan zmieniłby więc tylko formację, XI i nastawienie. Formację pod gracza wybiera już `formacjaAIPodRywala`, a XI to ten sam rdzeń.

## Co decyduje asystent

| obszar | jak | plik |
|---|---|---|
| ustawienie | ranking wszystkich formacji (14 standardowych + 6 wariantów: 4-3-1-2, 4-2-2-2, 4-3-3 z dwiema szóstkami, 3-4-2-1, 3-5-2 i 3-4-3 z wahadłowymi) — siła jedenastki w danym ustawieniu, zgranie, starcie z ustawieniem rywala, mentalność, stabilność (zespół zna obecne ustawienie). Trener bez licencji/sztabu dostaje tylko proste formacje, warianty — od pełnego poziomu narzędzi. | `formacje.ts`, `index.ts` |
| jedenastka tygodnia | ocena gotowości: OVR × kondycja + forma (z treningu) i morale, wellness i ACWR z monitoringu obciążeń, rytm meczowy po urazie, prośba o transfer, bariera językowa w obronie; przydział do slotów (zachłanny + poprawa zamianami); przepisy: młodzieżowiec (PZPN/ZPN, z preferencją młodego bramkarza — gra 90 minut), limit spoza UE, bramkarz tylko w bramce; po przepisach jeszcze raz zamiany slotów w XI, boczni obrońcy „po nodze” |  `wybor.ts` |
| ławka | liczba rezerwowych wg szczebla (UEFA 12, PZPN 9, ZPN wg regulaminu), rezerwowy bramkarz, rezerwowy młodzieżowiec, każda linia, uniwersalni | `wybor.ts`, `przepisy.ts` |
| role i zadania | rola z katalogu `data/role.ts` wg slotu, umiejętności i nogi (odwrócony skrzydłowy), jeden rozgrywający z głębi, para napastników uzupełniająca się, bramkarz-libero tylko przy wysokiej linii, para stoperów „stoper + asekurujący”; rola sprzeczna z miejscem (boczna na środku, ściśle środkowa na boku, ofensywna na stoperze/„szóstce”, defensywna w ataku — `rolaSprzecznaZeSlotem`) praktycznie zakazana (łatka 1.5); zadania obrona/wsparcie/atak — jeden boczny atakuje (po słabszej stronie rywala), drugi asekuruje | `role.ts` |
| mentalność i instrukcje | nastawienie z przewagi sił, miejsca meczu, derby; pressing, linie, pułapka ofsajdowa, szerokość, tempo, rozegranie (murawa, „słup”, technika), kanał, kontry, wznowienie bramkarza, krycie; narzędzia zablokowane licencją zostają neutralne | `instrukcje.ts` |
| stałe fragmenty | karne (kolejka 3), wolne bezpośrednie i z boku, rożne z lewej/prawej wg nogi (dokręcane/wykręcane), na główki / asekuracja, obrona rożnych (strefa / indywidualne / mieszane), słupki wg zwyczaju szczebla, kto zostaje do kontry, mur, długi aut | `sfg.ts` |
| rywal | formacja (ta sama, którą zagra w silniku), przewidywana XI, słabsza flanka, gra w powietrzu, szybkość obrońców, bramkarz, pressing; krycie indywidualne gwiazdy (od poziomu 3) albo podwajanie; opis starcia ustawień | `rywal.ts` |
| kapitan | hierarchia z `engine/kapitanowie` (kapitan, wice, 3.), opaska na boisku; gdy klub gracza nie ma kapitana — AUTO utrwala hierarchię (`utrwalKapitanow`) | `index.ts` |
| plan zmian | do 3 zmian (60'/70'/80') za zmęczonych, wracających po urazie, skrzydłowych przy pressingu; młodzieżowiec tylko za młodzieżowca | `index.ts` |
| przepisy | młodzieżowiec, zmiany i okienka (dogrywka: dodatkowa zmiana), protokół, limit spoza UE, zagrożeni pauzą | `przepisy.ts` |

## API

```ts
planAsystenta(s, { formacja?, rywalId?, uSiebie?, puchar? }): PlanAsystenta   // czysty plan
zastosujPlan(s, plan, "sklad" | "wszystko")                                 // zapis do s.taktyka, s.wykonawcy
asystentTaktyki(s): string[] | null                                         // hak przed kolejką (sezon.ts)
bledySkladu(s, klubId, xi, lawka): string[]                                 // kontrola przepisów
zarejestrujWarianty()                                                       // warianty w FORMACJE (niewyliczalne)
```

Stan w zapisie (opcjonalny, stare zapisy działają bez migracji): `s.taktyka.asystent` (`zakres`, raport, SFG, analiza
rywala, plan zmian, zadania) i `s.taktyka.lawka`. Zakres domyślny `"sklad"` (dawne „Auto skład”); „Wszystko” włącza
gracz w Skład → Taktyka → Asystent trenera.

## Haki

* `engine/sezon.ts` (przygotowanie kolejki, `if (s.taktyka.auto)`): `asystentTaktyki(s)`, przy `null` stary `autoSklad`.
* `engine/meczNaZywo.ts` (`rozpocznijMeczNaZywo` → ławka): przy AUTO ławka asystenta (`s.taktyka.lawka`).
* `engine/taktyka.ts` (`zarejestrujFormacjeWlasne`): rejestracja wariantów przy wczytaniu gry.
* UI: `ui/taktyka/AsystentTaktyki.tsx` w `ui/TaktykaPanel.tsx` (zakładki: Plan, Skład XI, Stałe fragmenty, Rywal,
  Przepisy, Uzasadnienie).

## Testy

`npx tsx scripts/taktyka/tester.ts [--kluby 60] [--ziarno 7] [--bez-sezonow] [--porownaj]` — losowe kluby wszystkich
szczebli i województw z zaburzeniami (kontuzje, pauzy, zmęczenie) + sezony Ekstraklasy, III ligi i klasy B.
Odporność (zepsute stany, puste kadry, rywal z pucharu/spoza ligi): `npx tsx scripts/taktyka/odpornosc.ts`.
Audyt 6 trybów od A do Z na wszystkich szczeblach 5 województw: `npx tsx scripts/asystent-auto/audyt.ts` (README tamże).
Zrzuty: `bash scripts/studio-grafiki/szybki.sh <build>` i `node scripts/taktyka/zrzuty.mjs <build> <wyjście>`.

## Drużyna A–Z (łatka 1.13, druzynaAZ.ts)

Jedna drużyna meczowa dla każdego trybu: `ustawDruzyneAZ(s, { rywalId, uSiebie, rodzaj, zastosuj })` (kariera menedżera z AUTO
i trener AI w karierze zawodnika — `asystentTaktyki` i `asystentMeczu` idą tą drogą) oraz `ustawKadreAZ(s, powołani, towarzyski)`
(kadry: selekcjoner AI, gracz-selekcjoner z AUTO, mecz kadry na żywo). Wynik `DruzynaAZ`: formacja, XI z miejscami, ławka, role
(kapitan/opaska, karne, rzuty wolne, rożne — z jedenastki, bez bramkarza przy SFG), zmiany i liczba rezerwowych wg przepisów
(`przepisy.ts: regulyZmianMeczu / rezerwowiWProtokole` — te same liczby co `meczNaZywo.zasadyZmian`), taktyka pod rywala.
Kontrola: `kontrolaDruzynyAZ` (pusta lista = drużyna poprawna). Tester: `npx tsx scripts/latka113/tester.ts`.
