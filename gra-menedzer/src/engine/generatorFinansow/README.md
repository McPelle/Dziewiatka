# Generator finansów klubów

Każdy klub — od PKO BP Ekstraklasy po klasę C, w każdym województwie (także przyszłych: wszystko liczone z danych klubu) —
ma **własny, realny plan budżetu na sezon**: skąd ma pieniądze i na co je wydaje. Plan jest deterministyczny
(ziarno: id klubu + sezon) i oparty na żywym stanie gry (szczebel, renoma, pojemność, akademia, kadra, właściciel, gmina).

## Struktura

| plik | co robi |
|---|---|
| `stawki.ts` | stałe ekonomii szczebli: `PENSJA_BAZA` (realne pensje), `SPONSOR_SEZON`, `KASA_START`, `PRAWA_TV`, typowe koszty pozapłacowe, stare stawki do migracji. `swiat.ts` re-eksportuje stąd stałe (moduł bez importów — bez cykli). |
| `gminy.ts` | wielkość gminy/miasta (tabela miast GUS ≈2023; wsie i miasteczka — szacunek 4–16 tys. z hasza nazwy). |
| `firmy.ts` | wymyślone firmy-sponsorzy: lokalne (piekarnia, transport, warsztat…) i duże marki (nazwa zgodna z branżą, filtr prawdziwych marek); umowy rotują co 1–4 sezony. |
| `budzet.ts` | `budzetKlubu(s, k)` — plan: przychody (dotacja gminy/miasta, sponsorzy, właściciel/inwestor/akcjonariusze, bilety i karnety, catering/bufet, sklepik, prawa TV — tylko szczeble centralne, inne, nagrody i transfery „wg wyników”) i koszty (pensje — niżej ryczałty i zwroty kosztów, sztab, obiekt, sędziowie i delegaci, wyjazdy, licencja i opłaty, młodzież, administracja). |
| `rozliczenie.ts` | co kolejkę: `rozliczKolejkeAI` (kluby AI), `wplywyKolejkiGracza` (klub gracza); przełom sezonu: `przelomSezonuFinanse` (klauzule spadkowe AI, oddłużanie przez gminę/właściciela), `karaZaDlug` (kary PZPN względem budżetu). |
| `migracja.ts` | `migrujEkonomie` — stare zapisy: pensje, kasa, raty i umowy sponsorskie × stosunek nowych/starych stawek szczebla (znacznik `s.ekonomia.wersja`). |
| `opis.ts` | opis tekstowy planu (tester, UI). UI: `src/ui/StrukturaBudzetu.tsx` (sekcja w ekranie Finanse). |

## Model

1. Typowy budżet szczebla = fundusz płac średniaka (`KADRA_TYP × PENSJA_BAZA × kolejki`) + koszty pozapłacowe + margines.
2. Zamożność klubu 0,6–1,6: pozycja renomy w lidze, trwała „zasobność” klubu, wahanie sezonowe, hojny inwestor.
3. Wpływy meczowe i TV szacowane z frekwencji; reszta dzielona wg właściciela (gmina / stowarzyszenie / inwestor /
   spółka) — dotacja rośnie z wielkością gminy i maleje, gdy w mieście jest wiele klubów.
4. Klub AI co kolejkę: stałe wpływy z planu − koszty z planu − pensje bieżącej kadry; właściciel pokrywa lukę: zapisaną
   w planie dopłatę w całości, ponad plan — wg swojej gotowości (0,62–1) i do limitu. Kto nie domknie budżetu, ma dług.
   Kasa ponad roczny budżet idzie w inwestycje/spłatę pożyczek (nie rośnie w nieskończoność).
5. Klub gracza: dotacja + stali partnerzy (70% puli planu) + dopłata właściciela **zatwierdzona na start sezonu**;
   bilety, bufet, sklep, sztab i koszty dnia meczowego liczą istniejące systemy gry, umowy sponsorskie negocjuje gracz.
   **2.1.23:** dopłata gracza z tej samej luki co u AI: płace + koszty pozapłacowe planu (`ulozPlanGracza`). Dawniej do potrzeb
   dodawany był jeszcze sztab z gry, który plan „sztab” już obejmuje (POKRYCIE) — właściciel gracza w 3. Lidze dopłacał ~270 tys.
   zł więcej niż właściciel porównywalnego klubu AI (`ekonomia-rownowaga --szczeble 4`: +10,1% → −5,4%).
   **2.1.24:** sztab jak pensje — do potrzeb planu dochodzi nadwyżka rzeczywistego rachunku sztabu z gry ponad
   „pokrycie × plan” (`pokrycieSystemu`). Obsada szczebla (generatorSztabu) losuje się niezależnie od planu i bywała
   o 20–35% droższa (Moravia: 276 tys. przy planie 212). Plan obiektu (`budzetKlubu`) nie schodzi poniżej budżetu murawy
   (`murawa/dane.budzetMurawyPlanu`, szczeble 1–6 — tam moduł murawy płaci etat greenkeepera i pomocników): mnożniki
   „obiekt gminny ×0,65” i „małe trybuny ×0,8” obcinały u AI także murawę, której u gracza nic nie obcina.
   Wynik `--szczeble 4`: −5,4% → +1,1% (ziarna +5,8 / −0,8 / −1,6); `--szczeble 1`: −7,7% → −7,3%.
6. Przełom sezonu: kluby AI z kadrą opłacaną ponad stan szczebla (np. po spadku) — klauzula spadkowa (pensje ku stawkom
   ligi, maks. −35%); zadłużone ≥12% budżetu mogą zostać oddłużone (gmina 55%, inwestor 45%, spółka 40%,
   stowarzyszenie 30% szans). Potem kary PZPN: −3 pkt przy długu > 20% budżetu, −6 > 40%, −9 > 70%.

## Tester

```bash
cd gra-menedzer
npx tsx scripts/finanse/symuluj-finanse.ts --profile 1          # plany budżetów (3 kluby na szczebel), bez symulacji
npx tsx scripts/finanse/symuluj-finanse.ts --klub "Wisła" --sezony 0
npx tsx scripts/finanse/symuluj-finanse.ts --sezony 3 --ziarno 7  # pełne sezony: pensje vs referencja, kasa, długi, kary
```

## Równowaga gracz – AI (audyt 9.12, `rownowaga.ts`)

Jedna zasada: **to samo źródło pieniędzy dla gracza i AI**. Klub AI żyje z planu, gracz z systemów gry — więc:

- sponsorzy AI w skali umów gracza (`sponsorzyRynkowi`), nadwyżka planu jako „partnerzy poza umowami” (gracz też ją dostaje);
- koszty planu, których gracz nie płaci w systemach gry (biuro, licencja, akademia, część obiektu, wyjazdów, sztabu),
  gracz płaci jako narzut `plan × (1 − POKRYCIE[kategoria][poziom])` (`wplywyKolejkiGraczaKsiega`);
- plan AI ma ochronę meczów (`ochronaAI`, zł/widz jak moduł bezpieczeństwa gracza) i wartość oczekiwaną Programu „KLUB”
  oraz zbiórek w niższych ligach;
- nagrody: miejsce i premia właściciela dla AI (`nagrodyKoncaSezonuAI`), premie Pucharu Polski dla AI (`premiaPucharuAI`
  w puchar.ts); usunięte dodatki tylko dla gracza (podwójna dotacja amatorska, zastrzyki modelu właściciela);
- dotacja miasta wg właściciela (ustawa o sporcie art. 27–28): gmina/stowarzyszenie — dotacja celowa, spółka i inwestor —
  umowa promocyjna (`nazwaDotacji`, `premiaSamorzaduZaAwans`).

Weryfikacja: `scripts/ekonomia-rownowaga/tester.ts` (README tam).

## Łatka 1.3 — balans szczebli 5–8 (IV liga … klasa A/B)

- **Diety amatorów** (`placeWyplacane`, `POZIOM_DIET = 6`, `UDZIAL_DIET`): od szczebla 6 klub płaci pełną kwotę tylko
  jedenastce, pozostałym amatorom 30% (zwrot dojazdu) — tak jak klub gracza w `sezon.ts`; teraz także kluby AI, plan budżetu
  (fundusz płac × 0,84) i dopłata właściciela gracza (`ulozPlanGracza`). Wcześniej gracz dostawał dotację/dopłatę na pełne
  pensje, a płacił diety.
- **Ochrona AI** od IV ligi 0,8–2 zł/widz (mecz poniżej 1000 widzów nie jest imprezą masową); w `bezpieczenstwo.ts` klub
  szczebla 5+ udostępnia 999 miejsc, gdy nie spodziewa się tłumu (bez licencjonowanej firmy przy 80 widzach).
- **Frekwencja derbów/zgody** od IV ligi: „komplet” liczony od skali szczebla (WIDZOWIE × 6 / × 4), nie od pojemności dawnego
  dużego stadionu.
- **Program „KLUB”** tylko raz (region.ts); grant akademii od IV ligi w dół to mały grant lokalnej fundacji.
- **Obiekt** klasy A/B w planie 4,5–6 tys. zł (koszty murawy w grze); **sztab** IV/V ligi — wyższy narzut gracza.

Pomiar: `scripts/finanse/symuluj-finanse.ts` (kolumna „saldo %” = zmiana kasy / przychody planu) i
`scripts/ekonomia-rownowaga/tester.ts --szczeble 5,6,7,8,B`.

## Łatka 1.4 — dojazdy klasy A/B

Klub gracza w klasie A płacił za wyjazdy 2–3× więcej niż porównywalne AI (księga: `wyjazdy:bus` 4–7 tys. zł vs plan AI
„Dojazdy na mecze” ok. 2,5 tys.): bus z `generatorZywegoSwiata/podroz.ts` liczony stawką przewoźnika **i dodatkowo** narzut
40% planu wyjazdów (`POKRYCIE.wyjazdy` 0,6). Teraz:

- `POKRYCIE.wyjazdy` od klasy A = 1 — plan amatorów to same dojazdy, które gra liczy w całości (bez hoteli i obozów);
- `kosztBusa` od klasy A 3,5 zł/km (dwa użyczone busy 9-osobowe: paliwo i ryczałt), okręgówka bez zmian (4,5 zł/km).

Tester `ekonomia-rownowaga --szczeble 5,6,7,8,B` (ziarna 2026, 7, 42): klasa A −5,8% → −3,2%, klasa B −4,6% → −1,9%,
szczeble 5–7 bez zmian (−0,7 / +1,7 / +12,0 — okręgówka odchylona na plus już przed łatką, niezależnie od dojazdów).

## Łatka 1.4 — klasa okręgowa (szczebel 7)

Diagnoza „+12% dla gracza” w okręgówce: to nie była przewaga systemowa, tylko dwa efekty pomiaru i jeden realny koszt.

- **Tester liczył przełom sezonu niesymetrycznie.** Premia samorządu i właściciela za awans/cel zostawała u gracza w
  „dotacjach” i „właścicielu”, a u AI szła do „nagród”, czyli poza wynik operacyjny. Awans gracza z okręgówki dawał mu
  +30–40% budżetu przewagi (ziarno 42: +27,1%). Teraz wynik operacyjny gracza też liczy się bez przełomu, jak u AI.
  Tester wypisuje też wiersz „przełom sezonu gracza”.
- **Kolejność szczebli w jednym przebiegu zmienia wynik** (stan generatorów między karierami). Okręgówka uruchomiona sama
  dawała −16,5% (6 ziaren), a po szczeblach 5–6 +12,0%.
- **Realna różnica: gracz w okręgówce płacił drobne koszty z wydarzeń** (sprzęt, OC, zwroty dojazdów, gala sponsorów,
  ekwiwalent sędziów), których plan nie miał. W klasie A/B wyrównuje to `drobne` w `budzet.ts`, a w okręgówce `drobne`
  wynosiło 0. Teraz `drobne` obejmuje szczebel 7 i wyżej (12 tys. zł).

Pomiar okręgówki uruchomionej samej (ziarna 2026, 7, 42, 1, 2, 3): −16,5% → −6,5%. Pełny przebieg `--szczeble 5,6,7,8,B`:
5: −2,7% · 6: −3,9% · 7: +6,3% · 8: −8,9% · B: −5,6% (wszystkie w progu 10%).

## Łatka 1.5 — klasa A i B (wynik sezonu amatorów)

Diagnoza „klasa A −8,9%”: to nie była przewaga systemowa AI, tylko trzy efekty.

- **Pomiar zależny od kolejności.** Tester liczył wszystkie szczeble w jednym procesie, a generatory trzymają stan modułów
  między karierami. Klasa A uruchomiona sama: −0,7%, po szczeblach 5–7: −8,9%. Teraz każdy przypadek szczebel × ziarno idzie w
  osobnym procesie (`scripts/ekonomia-rownowaga`, README tam).
- **Premie za zwycięstwo w klasach A–C** (`realia.ts` #65) zostają w „Pozostałych” i w wyniku operacyjnym. Próba
  przeniesienia ich do „premii za wyniki” przesuwała gracza na +12% wobec AI, bo w A–C gracz płaci niższe diety (kadra
  6–10 tys. zł wobec 13–15 tys. u AI): premia jest w praktyce częścią wynagrodzenia, a nie dodatkowym kosztem. Skutek
  uboczny: mistrz klasy B (ziarno 42, awans) płaci 8–10 tys. zł premii i w pojedynczym sezonie wypada na −22%. To szum
  jednego sezonu, a nie przewaga systemowa: średnia szczebla mieści się w progu.
- **Boisko klasy B** miało w planie 4,5 tys. zł, a jego utrzymanie w grze (koszenie, wapno, woda) kosztuje tyle co w klasie A,
  ok. 6 tys. zł. `KOSZTY_TYP` dla klasy B ma teraz 6 tys. zł, czyli tyle co klasa A.

W realiach gminny klub klasy A zamyka sezon blisko zera: dotacja z otwartego konkursu gminy (ustawa o sporcie, art. 27–28)
i kilku lokalnych sponsorów pokrywa diety, sędziów i dojazdy, a nadwyżek nikt nie planuje. Cel testera: średni wynik
operacyjny gracza w klasie A w przedziale ok. −3%…+3% budżetu, a różnica do porównywalnych klubów AI w progu 10%.

Pomiar po łatce (izolowane procesy, ziarna 2026, 7, 42, `--szczeble 5,6,7,8,B`): IV liga −1,3% · V liga −3,2% ·
okręgówka −1,9% · **klasa A −3,0% (wynik sezonu gracza średnio +2,2% budżetu)** · klasa B −12,2% → **−8,4%**
(wynik sezonu +7,7%).

## Łatka 1.6 — niższe ligi: wspólne zasady płac amatorów, III liga, „Pozostałe”

**1. Klasy A–C: te same zasady dla gracza i AI.**
- *Diety* (`stawki.ts` `DIETA_AMATORA`, `budzet.ts` `placeWyplacane`): w klasach A–C nikt nie ma pensji — zawodnik, który
  zagrał, dostaje zwrot kosztów („dietę”, paliwo), pozostali 30% tej kwoty. Wcześniej dieta = pensja ze wzoru umiejętności
  (sześcian), więc mocniejsze kluby AI płaciły 80–90 zł za mecz, a słabsze 5–10 zł (gracz 6–10 tys. zł za sezon, porównywalne AI
  13–15 tys.). Teraz te same, wąskie widełki szczebla: klasa A 35–40 zł, B 23–27 zł, C 17–21 zł za mecz (środek ≈ `PENSJA_BAZA`).
  Klub gracza płaci tę samą funkcją co AI (`sezon.ts`, tydzień: `placeWyplacane`).
- *Premie za zwycięstwo* (`PREMIA_ZWYCIESTWA_AMATOROW`, `rozliczenie.ts` `premieZwyciestwAmatorow`): płaci je teraz każdy
  klub klas A–C (wcześniej tylko gracz), „drobna premia” 30 zł (A) / 20 zł (B, C) na zawodnika kadry meczowej (14 osób) —
  wcześniej 60/40 zł, czyli mistrz klasy A oddawał w premiach ok. 1/4 budżetu. Walkower to nie mecz — bez premii. Premie idą
  do kategorii „Premie dla zawodników” (wcześniej „Pozostałe”).
- Realia: w gminnych klubach klas A–C zarząd stowarzyszenia ustala jedną stawkę „na paliwo” dla całej drużyny (kilkadziesiąt zł za
  mecz) i drobną premię za wygraną z kasy klubu (składki, dotacja z otwartego konkursu gminy — ustawa o sporcie, art. 27–28,
  pokrywa sprzęt, sędziów i dojazdy, ale nie wynagrodzenia zawodników amatorów).

**2. III liga (szczebel 4 testera): wynik sezonu gracza −15% budżetu.** Przyczyny:
- *Premia za gola 2000 zł* w silniku meczu (`mecz.ts`, stała `PREMIA_ZA_GOLA` w `stawki.ts`): płacił ją praktycznie tylko klub
  gracza — kluby AI tylko w meczach z graczem (szybki model meczów tła nie ma premii) — 117–154 tys. zł za sezon (8–10% budżetu)
  wobec 8–10 tys. u AI. W III lidze kontrakty to 2–4 tys. zł miesięcznie, a premie strzeleckie, jeśli są, to kilkaset zł; teraz
  500 zł za gola (Ekstraklasa–II liga bez zmian).
- *Narzut obiektu i sztabu* (`rownowaga.ts` `POKRYCIE`): murawa w grze przy „Dalej” kosztuje 160–185 tys. zł, czyli więcej niż cały
  plan obiektu klubu AI (110–150 tys.), a gracz płacił jeszcze 30% planu narzutu; sztab w grze to ~90–95% planu, a narzut liczył
  30%. Pokrycie III ligi: obiekt 0,7 → 1, sztab 0,7 → 0,95.
- Nie zmieniono (realne): ochrona meczów 10 zł/widz przy imprezie masowej (10 porządkowych na 300 osób — ustawa o bezpieczeństwie
  imprez masowych), kary za pirotechnikę kibiców klubu gracza.
Rozsądnie prowadzony klub III ligi (w realiach: budżet 1–3 mln zł, dotacja miasta i sponsor strategiczny pokrywają koszty, nagrody
z miejsca w tabeli i Pucharu Polski to „nadwyżka”) zamyka sezon operacyjnie w okolicach zera: cel testera −5%…+5% budżetu.

**3. „Pozostałe” u gracza.** Drobne pozycje realiów (`realia.ts`, `realia5.ts`, `region.ts`, `planDnia.ts`, `generatorTreningu`,
`poprawkiGracza/sparingZagr.ts`) księgują się wprost do kategorii (`ksieguj`), kwoty bez zmian: bufet/grill i festyny → „Loże,
catering, bufet”; służba porządkowa, ratownik, ekwiwalent sędziów → „Koszty meczowe”; prąd, wynajem obiektu, porządki boiska,
sprzęt na sezon, koszty zajęć → „Utrzymanie obiektu”; NNW, OC → „Biuro, licencja”; lokalny sponsor, zbiórka, sponsor tytularny,
gala sponsorów → „Sponsorzy”; Program „KLUB”, 1,5% → „Dotacje”; zwroty dojazdów, wyjazd na sparing → „Wyjazdy”; kary
dyscyplinarne, komornik → „Kary”; pożyczka prezesa → „Właściciel”; Klub Kibica → „Sklep”; bilety sparingów → „Bilety”; premia za
zwycięstwo, wyjazd integracyjny → „Premie”; badania wydolnościowe, psycholog → „Sztab”. Tester wypisuje udział „Pozostałych”
w obrocie gracza.

Pomiar (izolowane procesy, ziarna 2026, 7, 42; różnica gracz–AI / wynik sezonu gracza): Ekstraklasa −2,4% → −2,6% (wynik
+9,6% → +8,7%) · **III liga −8,4% → −2,2% (wynik −15,0% → −4,2%)** · klasa B −8,4% → −1,2% (wynik +7,7% → +8,2%; ziarno 42,
awans Milenium Radziemice: −21,8% → +6,3%) · „Pozostałe” w klasie B ~10–20% → 3,4–5,6% obrotu. Otwarte: klasa A (szczebel 8)
−3,0% → +16,2% — dawną równowagę trzymała premia płacona tylko przez gracza (840 zł za wygraną); po wyrównaniu diet i premii
widać przewagę gracza w przychodach (dopłata właściciela z planu ~4 tys. zł przy AI ≈ 0, sponsorzy +4 tys., dotacje +5 tys.) —
do zbadania w następnej łatce.

**Poprawka klasy A (1.6, po pomiarze).** Przewaga gracza w przychodach miała dwa źródła, których kluby AI nie miały:
- *pożyczka prezesa* przy ujemnej kasie (`realia.ts` #37) wynosiła co najmniej 3 tys. zł (~7% budżetu klasy A), nawet przy
  deficycie kilkuset złotych — teraz prezes pożycza tyle, ile brakuje (jak dopłata właściciela AI: tylko do faktycznego deficytu);
- *lokalni partnerzy*: plan gracza dawał partnerów spoza umów (`partnerzyPozaUmowami`), a realia dodawały jeszcze lokalnego
  sponsora z branży regionu (70%) i sponsora tytularnego drużyny w klasach A–C (30%) — w planie AI to ta sama pula sponsorów.
  Plan gracza jest pomniejszany o ich wartość oczekiwaną (`lokalniPartnerzyRealiow`, klasa A ok. 1,9 tys. zł).
Pomiar: klasa A +16,2% → **+1,7%** (wynik sezonu gracza −1,9%); ziarno 42 (Szreniawa) −22,1% — szum jednego sezonu:
Program „KLUB” (4,5–9 tys. zł, przyznawany z szansą 50–70%) tym razem nie przyszedł (dotacje 28 → 19 tys. zł), a plan AI liczy
go jako wartość oczekiwaną. Klasa B −7,7%, III liga −2,2%, Ekstraklasa −2,6%.

## Ratunek zadłużonego klubu (2.1.19) — jeden model dla wszystkich

`ratunekKlubu(s, k, budżet)` w `rozliczenie.ts`, wołany na przełomie sezonu (`przelomSezonuFinanse`) dla **każdego** klubu
piramidy — także klubu gracza w karierze menedżera i zawodnika (dotąd pomijanego). Model gry (brak źródła na częstość
oddłużeń w Polsce — wartości są założeniem, jawnie opisanym):

* warunek: dług ≥ 12% rocznych przychodów planu klubu;
* szansa: samorząd 55%, inwestor 45%, spółka 40%, stowarzyszenie 30% × (0,7 + 0,5 × gotowość właściciela);
* pokrycie: 50–100% długu; los z hasza (id klubu, sezon) — bez losowania silnika, powtarzalny przy wczytaniu;
* wpływ księgowany jako „właściciel”; gracz dostaje komunikat.

Obniżka pensji po spadku: kluby AI — klauzula renegocjacji w tej samej funkcji (kadra opłacana > 145% typowej dla szczebla);
klub gracza — zapisy umów (`kontrakty/zapisy`: `obnizkaPoSpadku`), które negocjuje gracz. Parytet: sekcja 85.

## Zmiana właściciela (2.1.20, P85) — `engine/zmianaWlasciciela.ts`

Jedna reguła dla każdego klubu (gracz i AI), na przełomie sezonu, tylko dla klubów-spółek i klubów inwestora. Źródło
procedury: System licencyjny dla klubów Ekstraklasy 2026/27 (uchwała PZPN VI/133), pkt 4.1.11–4.1.14 i 12.16 lit. k:
zbycie akcji dopuszczalne na zasadach ogólnych; klub zawiadamia Komisję ds. Licencji Klubowych w 3 dni robocze; przy
zbyciu ≥ 20% akcji (lub zmianie podmiotu kontrolującego) komisja z urzędu weryfikuje licencję (do 14 dni).
Model gry (bez źródła na częstość): szansa 3% na sezon (6% przy długu); nabywca — wymyślona firma; profil 55% „szybki
awans” (dokapitalizowanie 20–35% rocznych przychodów planu, księga: „właściciel”), 45% „oszczędności” (bez dopłat).
Klub staje się klubem inwestora. W karierze menedżera: zaufanie zarządu −6/−3, przy oszczędnościach zaufanie kibiców −8.

## Licencja na awans (2.1.20, P89) — `engine/licencjaKlubu.ts`

`ocenaLicencjiAwansu` — ta sama dla klubu gracza i klubów AI, które wywalczyły awans: pojemność, oświetlenie (Ekstraklasa
PLE I.10 A 1600 lx, 1. Liga PL1 I.10 A 1400 lx, 2./3. Liga — `przepisyPzpn/licencjaCykl`), podgrzewana murawa (PLE/PL1 I.16 A)
i monitoring wizyjny (PLE I.23 A, PL1 I.23 A, PL2 I.22 A). Kryterium liczy się tylko, gdy obiekt jest w grze opisany (brak
danych = bez zarzutu). Braki → stadion zastępczy w województwie, który je spełnia (licencja z nadzorem), inaczej odmowa
i awans przechodzi na kolejną drużynę.

## Kary za trybuny i premie w umowach — gracz = AI (2.1.25)

- `engine/karyTrybunSwiata.ts`: w meczach świata kluby AI płacą za oprawy z pirotechniką i za akcje kibiców tak jak w meczu
  gracza. Te same sloty opraw (`generatorKibicow/slotyOpraw`), ta sama szansa pirotechniki (`szansaPirotechnikiRodzaju`, wartość
  oczekiwana po wagach rodzajów), ten sam taryfikator kar z recydywą (`bezpieczenstwo.karaZaOprawe`) i katalog akcji.
  Działa bez projektowania opraw, więc rejestr opraw zostaje bez zmian. Deterministycznie z ziarna meczu (`zLosem` + `losZ`).
  Księga: „Kary i grzywny”.
- `aiKlubu/premieUmowy.ts`: umowy klubów AI (transfer, wolny, wykup, powrót wychowanka, przedłużenie, zagranica) dostają premie
  za gole i mecze z tej samej reguły co oczekiwania zawodnika wobec gracza (`zadaniaKontraktowe`). Umowa amatorska jest bez premii.
  Wypłata bez zmian (`rozliczPremieKontraktowe`, każdy klub).
- Wynik `ekonomia-rownowaga`: Ekstraklasa −7,3% → +0,8% (ziarna +0,4 / +2,4 / −0,5). 3. Liga +3,4% (+7,2 / +0,4 / +2,5).

## Skala GT Ekstraklasy i I ligi (2.1.21) — `stawki.ts: SKALA_GT_*`, `migracja.ts: migrujSkaleGT`

Decyzja koordynatora (kalibracja etapowa): gra trafia w **średnie** z raportów Grant Thornton 2025/26, nie w mediany z sekcji
niżej. Plan budżetu nie zawiera transferów, więc cel bez transferów: Ekstraklasa (1 587 − 301) / 18 ≈ 71 mln zł na klub,
I liga (360,2 − 19,3) / 18 ≈ 18,9 mln. Wszystkie mnożniki to MODEL:

| | pensje zawodników | koszty pozapłacowe planu, kasa startowa | sprzedaż za granicę |
|---|---|---|---|
| Ekstraklasa | ×2,3 (~33 mln zł/klub; GT ~46 mln płac, ~78% pierwsza drużyna ze sztabem) | ×1,4 | ×4 względem krajowej wyceny |
| I liga | ×2,9 (~11,5 mln zł/klub; GT > 298 mln / 18 ≈ 16,6 mln wszystkich pracowników) | ×1,15 | ×4 (rzadkie) |

- Oficjalne stałe bez zmian: `PULA_TV_ESA` 301 mln, `PRAWA_TV[1]` 2,69 mln, frekwencja I ligi 5 300, `BILET`, podział ESA,
  krajowy `CENNIK` transferów. II liga i niżej — bez zmian (brak raportu).
- Sponsorzy, właściciel, umowa z miastem i „inne” rosną jako reszta planu (plan = koszty + margines). `SPONSOR_SEZON`
  (umowy gracza) bez zmian — nadwyżka puli planu nad umowami to „partnerzy poza umowami”, tak jak dotąd.
- Równowaga gracz–AI: systemy gry gracza (sztab, murawa, ochrona, przejazdy) kosztują tyle co przed skalą, więc
  `pokrycieSystemu` / `narzutGracza` dzielą pokrycie przez mnożnik kosztów szczebla — cała różnica planu to narzut gracza.
- `pensjaDla(umiej, poziom, s)` wymaga stanu gry (skala z flagi `s.skalaGT`); `kasaStartu(s, poziom)` zamiast `KASA_START`.
- Stary zapis: do końca bieżącego sezonu stara skala. `nowySezon` (pierwszy krok) woła `migrujSkaleGT`: wg szczebla klubu
  w kończącym się sezonie pensje (pełne, dopłaty macierzystych) × mnożnik pensji, kasa, kredyt, pożyczka właściciela
  i kapitał własny netto × mnożnik kosztów, limit płac zarządu gracza × mnożnik pensji; raty transferowe bez zmian.
  Dług i poduszka zostają w tej samej proporcji do budżetu. Flaga idempotentna; komunikat w skrzynce gracza.
- Pomiar: `scripts/ekonomia-rownowaga/dziesiecSezonow.ts --poziomy` (wynik w README testera).
- Luka: rozrzut budżetów w grze węższy niż w źródle (Legia/Lech ponad 200 mln przy medianie 47 mln), więc kluby ze środka
  Ekstraklasy są bogatsze niż realna mediana. Kluby I ligi w źródle pokrywają straty dokapitalizowaniem — plan się bilansuje.

## Kalibracja wobec źródeł publicznych (2.1.25 — pełne raporty Grant Thornton 2025/26, mediany)

Źródło: Grant Thornton, „Finansowa Ekstraklasa 2025/26” (wersja angielska PDF) i „Finansowa pierwsza liga 2025/26”. Przychody
bez transferów, mediana 18 klubów:
- Ekstraklasa: mediana ≈ 47,0 mln zł (Lechia 47,8 / Motor 46,2). Gra (do 2.1.21): średni plan 46,7 mln, czyli **zgodnie z medianą**; od 2.1.21 gra trafia w średnią (sekcja wyżej). Struktura
  ligi wg źródła: komercyjne 41%, prawa centralne 37%, dzień meczowy 22%. Gra: komercyjne ok. 35%, TV ok. 35%, dzień meczowy
  ok. 30%. Dzień meczowy w źródle to suma ligi zawyżana przez Lecha i Legię, a podziału na klub dla mediany nie ma, więc
  bez korekty (luka).
- 1. Liga: mediana ≈ 13,3 mln zł (Pogoń Siedlce 14,0 / GKS Tychy 12,6). Gra: 10,7 mln, ok. 20% poniżej mediany. Struktura
  źródła: komercyjne 67%, prawa centralne 13% (48,5 mln = 2,7 mln na klub), dzień meczowy 14%. Gra: TV 3,0 mln na klub,
  zgodnie. Niedobór gry dotyczy przychodów komercyjnych. Korekta zmienia skalę płac całego szczebla, więc pozostaje do
  osobnej łatki: luka opisana, nie poprawiona.
- Płace: wskaźnik wynagrodzeń wszystkich pracowników do przychodów — Ekstraklasa np. Górnik 41%, GKS Katowice 75%, Korona 84%;
  1. Liga: 7 klubów powyżej 100%, straty pokrywane podwyższeniem kapitału. Gra liczy piłkarzy i sztab razem: ok. 52% (Ekstraklasa)
  i ok. 61% (1. Liga), a plan bilansuje się bliżej zera. Realne kluby 1. Ligi żyją z dokapitalizowania, czego plan nie odwzorowuje
  (luka).

## Kalibracja wobec źródeł publicznych (2.1.24)

Źródła sprawdzone (oficjalne raporty, dostęp bez logowania):
- Deloitte i PZPN, „1 Liga finansowa” (edycja 2019, rok 2018, pzpn.pl): przychody 18 klubów bez transferów 90,6 mln zł
  (śr. 5,0 mln), dzień meczu 6,44 mln (7%), transmisje 14,13 mln (16%), komercyjne 70,0 mln (77%); śr. frekwencja 1 870.
- Grant Thornton, „Finansowa pierwsza liga 2025/26” (streszczenia prasowe; PDF zwracał 503): przychody 360,2 mln zł.
  Transmisje 50 mln (≈2,8 mln na klub), dzień meczu 43 mln (≈2,4 mln na klub), akademie 58,9 mln.
- Grant Thornton, „Finansowa Ekstraklasa 2025/26” (streszczenia): przychody 1 587 mln zł, w tym transfery 301 mln
  (bez transferów ≈1 286 mln, ≈71 mln na klub). Dzień meczu 278 mln (≈15,4 mln na klub), frekwencja śr. 13 577.

Porównanie z planem gry (`budzetKlubu`, świat startowy):
- Zgodne: prawa TV 1. Ligi (gra 3,0 mln na klub, źródło ≈2,8 mln); dzień meczu 1. Ligi (gra ≈2,4 mln, źródło ≈2,4 mln)
  i Ekstraklasy (gra ≈14 mln, źródło ≈15,4 mln).
- Niezgodne, bez korekty w tej łatce: łączne przychody. Gra: Ekstraklasa śr. 46,7 mln, 1. Liga 10,7 mln. Źródła 2025/26:
  ≈71 mln i ≈20 mln, ale średnią windują kluby z czołówki (Wisła 56 mln, Wieczysta 49 mln). Streszczenia podają też
  sprzeczne kwoty przychodów komercyjnych 1. Ligi (172 mln albo 241 mln). Bez pełnego raportu (mediana, struktura
  kosztów) nie ma podstawy do zmiany skali budżetów; zmiana skali pociąga też płace.
- Luki (brak źródła): 2. i 3. Liga oraz niższe szczeble — PZPN/ZPN nie publikują zbiorczych sprawozdań finansowych.
  Brak też źródła na strukturę kosztów (obiekt, sztab, wyjazdy), więc tablice `KOSZTY_TYP` i `POKRYCIE` pozostają kalibracją
  z testera równowagi, nie z danych.
