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
