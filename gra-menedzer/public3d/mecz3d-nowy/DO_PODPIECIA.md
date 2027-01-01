# Co podpiąć w grze (`src/`), żeby nowy silnik meczu działał wszędzie

Pliki w `src/` nie są tu zmieniane. Wszystko poniżej jest już sprawdzone: przy budowaniu strony (`narzedzia/buduj.mjs`)
te same zmiany nakłada `podlaczenie/laty.mjs`. Każda łatka ma tam dokładny fragment „przed → po”, więc przeniesienie do gry
to wklejenie tych fragmentów. Gdy źródło się zmieni, budowanie zatrzyma się z nazwą łatki, która już nie pasuje.

## 0. Podłączenie krok po kroku

Wszystko robi jedno polecenie. Stary mecz zostaje w całości, nowy włącza gracz w ustawieniach.

1. Wziąć z tej gałęzi folder `public3d/mecz3d-nowy` oraz dwa scalone pliki `src/ui/three/pilkarzModel.ts` i `src/ui/three/strojGladki4k.ts` (najprościej: scalić gałąź).
2. `node public3d/mecz3d-nowy/narzedzia/test-latek.mjs` (5 sekund). Ma być „chybione 0”. Jeśli coś chybia, wypisze plik i nazwę łatki; resztę można podłączać dopiero po poprawce.
3. `node public3d/mecz3d-nowy/narzedzia/typy-latek.mjs` (45 sekund). Ma być „nowe błędy typów 0”.
4. `node public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs --sprawdz` (ok. 2 minut). Robi wszystko na kopii w katalogu tymczasowym, repo zostaje bez zmian. Ma być: „✓ w kodzie startowym gry plików nowego meczu: 0” i „✓ typy”.
5. `node public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs`. Zapisuje do `src/`:
   - `src/ui/mecz2/silnik`: silnik i obraz, `src/ui/mecz2/ekrany`: własne kopie ekranów, które nowy mecz zmienia (stare zostają, jak były), `src/ui/mecz2/wejscie.tsx`: wejście pobierane dopiero po włączeniu;
   - `src/ui/mecz2/przelacznik.tsx`: `nowyMeczWlaczony()`, `wlaczNowyMecz(tak)`, `pobierzNowyMecz()`;
   - `src/ui/mecz2/UstawieniaNowegoMeczu.tsx` i jedna linia w `src/ui/Wiecej.tsx`: **przełącznik „Nowy mecz 3D” w Ustawieniach → Grafika**;
   - `src/ui/mecz2/EkranTreningu.tsx` oraz krótkie wstawki w `App.tsx` (ekran „trening”) i `src/ui/MenuGlowne.tsx` (przycisk **„Trening”** pod „Szybkim meczem”). Przycisk widać tylko przy włączonym nowym meczu;
   - `src/ui/MeczNaZywo.tsx` i `src/ui/futsalPlaza/Mecz3DFP.tsx`: przy otwarciu meczu wybór nowy albo dotychczasowy (kariera, puchary, kadra, kariera zawodnika i sekcje działają bez zmian w swoich ekranach);
   - łatki wspólne w plikach z listy `podlaczenie/laty.mjs`. Bez nowego silnika nie zmieniają przebiegu starego meczu, tylko naprawiają obraz.
     Poprawki pamięci działają w **obu** meczach: łatka z `oba: true` wchodzi także do pliku, którego używa dawny mecz (nowy ma swoją kopię), a z `stary: true` tylko do niego. Pamięć dawnego meczu sprawdza `node public3d/mecz3d-nowy/narzedzia/pamiec-dawnego.mjs --strona=KATALOG` (strona z punktu 4 z `--strona=KATALOG`).
6. Budowa i testy gry jak zawsze. Próba ręczna: Więcej → Ustawienia → Grafika → „Nowy mecz 3D” → dowolny mecz ligowy, mecz hali, mecz plaży, Trening w menu głównym; potem wyłączyć i zagrać starym. Próba treningu sama: `node public3d/mecz3d-nowy/narzedzia/trening-z-menu.mjs` (ok. 15 minut, na kopii gry).
7. Podłączenie zapisać jako **osobny commit**, bez innych zmian. Dzięki temu da się je cofnąć i zaktualizować bez ręcznej pracy.

**Kto ma nowy mecz bez wybierania w ustawieniach:** nikt. Jedna stała, `DOMYSLNIE` w `przelacznik.tsx` (powstaje z `narzedzia/wloz-do-gry.mjs`), zmienia to dla wszystkich, którzy sami nie wybrali. Wybór gracza jest w `localStorage` pod kluczem `dziewiatka:nowyMecz3D`; zapisu kariery nie dotyka.

**Trening** (menu główne): boisko (rzuty wolne, karne, rożne), hala (karne z 6 m, rzuty z 10 m), plaża (karne z 9 m, wolne bez muru). Ćwiczy kopia kariery trzymana w pamięci, więc gracz ma swoją drużynę, a kariera, zapis i pamięć modułów silnika zostają nietknięte (celowo bez `nowaGra`, które czyści pamięć modułów wczytanej kariery). Bez kariery powstaje nowy świat gry, też tylko w pamięci. Reguły: `silnik/trening.ts`, scena: `silnik/obraz/TreningSfg3D.tsx`.

**`NOWY_MECZ_3D_WLACZONY`** w `src/ui/NowyMecz3D.tsx` zostaje `false`: to dawna próba w ramce, której ten przełącznik nie używa. Można ją usunąć razem z importem i dwoma miejscami w `src/ui/MeczNaZywo.tsx` (`nowy3D`, `nowyMecz3DMozliwy`).

**Wycofanie:** `git revert <commit podłączenia>`.

**Aktualizacja** (gdy dojdzie nowa wersja tej gałęzi): `git revert --no-edit <commit podłączenia>`, scalić nową wersję gałęzi, uruchomić polecenie z punktu 5, zapisać jako nowy commit. Gdyby ktoś w międzyczasie zmienił te same linie, pokaże to `git`. Uruchomione na podłączonych już źródłach polecenie zatrzyma się i nic nie zmieni.

Rozmiar: w kodzie startowym gry nowych plików jest 0. Po włączeniu przeglądarka dobiera silnik i kopie ekranów (wielkość podaje punkt 4).

## 1. Pliki do przeniesienia

| Skąd | Dokąd (propozycja) |
|---|---|
| `silnik/gra/*.ts`, `silnik/odgrywaczGra.ts` | `src/ui/mecz3d/silnik2/` |
| `podlaczenie/hakBoiska.ts` | `src/engine/hakBoiska.ts` |
| `podlaczenie/most2.ts` | treść do `src/ui/mecz3d/most.ts` (punkt 3) |

Silnik bierze z gry gotowe rzeczy i niczego nie dubluje: `rdzen/pilka.ts`, `rdzen/ciala.ts`, `rdzen/stale.ts`,
`engine/umiejetnosci`, `engine/aiSedziow3d`.

## 2. `src/engine/meczNaZywo.ts`: akcję minuty daje boisko

Zegar, doliczony czas, trenerzy, zmiany, urazy, kibice i komentarz zostają bez zmian. Gdy boisko 3D jest podłączone:

- `krokMinuty` czeka, aż minuta na boisku się skończy; gol i czerwona kartka zapisują się od razu;
- gole, strzały, faule, kartki, rożne, spalone i posiadanie pochodzą z boiska, a losowe wersje są wtedy wyłączone;
- wynik strzału w serii rzutów karnych pochodzi z boiska;
- `dograjDoKonca` odłącza boisko (dogranie liczy sam silnik minutowy);
- po 4 s bez klatki (widok 2D, zamknięta scena) minuty znowu liczy silnik minutowy.

## 3. `src/ui/mecz3d/most.ts`: jeden warunek

`odgrywaczMeczu` zwraca `OdgrywaczGra` zamiast `Odgrywacz`, chyba że: powtórka z zapisu, hala lub plaża, albo wyłączone
ustawienie „nowy silnik”. `kluczMinuty` dostaje numer zapisu z boiska (`nrBoiska`).

## 4. `src/ui/mecz3d/MeczGrany3D.tsx`

- powtórki akcji z zapisu dalej odtwarza dotychczasowy odgrywacz;
- znacznik idzie za zawodnikiem wybranym przez silnik, przycisk ZMIANA woła silnik;
- przyciski kopnięcia są zawsze czynne (gracz decyduje sam, nie czeka na moment decyzji);
- klip animacji ustawia się na chwili kontaktu z piłką podanej przez silnik (`akcjaObrazu`).

### Ruch postaci: rzeczy, które warto przenieść także do obecnego meczu

Wszystko jest w `silnik/obraz/cialo3d.ts` (jedna funkcja `ruchZSilnika`) i w łatkach tego pliku. Znalezione przy pomiarach:

- **Chwila kontaktu w klipach była o 0,05–0,10 s za wczesna.** Przy strzale piłka ruszała, gdy stopa była jeszcze 35 cm za
  miednicą; przy podaniu 9 cm przed nią, a piłka leżała pół metra dalej. Zmierzone wartości: tabela `KONTAKT_STOPY`.
- **Stopa sięga do piłki** (IK nogi: biodro, kolano, kostka) przy prowadzeniu, przyjęciu, podaniu, strzale i odbiorze.
- **Scena meczu nie włączała** wzroku na piłkę (`rig.patrz`), blokady stóp (`rig.stopyIK`) i zmęczenia (`rig.zmeczenie`), choć
  model postaci to umie.
- **Poza liczyła się w środku rysowania klatki**, więc ciało było o klatkę spóźnione, a włosy i dodatki nie (migały przy szybkim
  ruchu głowy). Teraz liczy się przed rysowaniem (`policzPoze`), a haczyk szkieletu w `pilkarzModel.ts` pyta `rig.policzona`, czy ma
  co robić. Pozostałe haczyki siatek (mruganie, wzrok i mina, gałki oczu, opaska, kołnierz) działają w każdej klatce.
- **Poziom twarzy i gęstość włosów** ustala haczyk siatki głowy, a na planie średnim i dalekim tej siatki nie ma w kadrze. Po jednym
  zbliżeniu gęste włosy (20–40 tys. punktów na osobę) zostawały w kamerze TV do końca meczu. Teraz poziom idzie za planem postaci
  (`cialo3d.poziomTwarzy`), a w meczu gęste włosy powstają w krokach poza klatką i zwalniają pamięć karty, gdy kamera odjedzie.
- **Klip `upadekFaul` kończy się ze stopami metr nad ziemią**, a poza „leży” nigdy sama się nie kończyła: faulowany zostawał na
  murawie do następnej akcji. Teraz po uderzeniu o murawę wchodzi `wstawanieBrzuch`.
- **Powtórki gola** trzymały tylko położenie i obrót: bez kopnięcia, parady i upadku, a w zwolnieniu powtarzały te same klatki.
  Teraz jest zapis ruchu (`silnik/obraz/zapisRuchu.ts`, ok. 1,5 MB) i klatki pośrednie.
- Sztuczne przesuwanie piłki przy nodze (`oslonaPilki`) jest wyłączone, bo robi to silnik.

### Powtórki i scenki w przerwach w grze

| Plik | Co robi |
|---|---|
| `silnik/obraz/widokSedziego.ts` | ujęcie z kamery na głowie sędziego w powtórce gola (tylko przy pełnej realizacji TV: `oprawaRozgrywek(...).realizacja === "tv"`) i zapis biegu sędziów |
| `silnik/obraz/powtorki.ts` | krótkie powtórki (obrona, pudło, słupek, faul, spalony z linią), licznik km/h, wybór kamery przed bramką |
| `silnik/przerwy.ts` | kartka z bliska i rozmowa kapitana z sędzią, zmiana przy linii (tablica, wskazówki trenera, uścisk ze schodzącym, owacja dla bohatera, debiut), kontuzja i uraz głowy, przerwa na nawodnienie, cieszynka przy ławce, zejście do szatni z trenerem, sceny po meczu (podziękowanie, koszulki, zawodnik meczu, piłka za hat-trick, ukłon pod trybuną, uścisk trenerów), minuta ciszy i szpaler dla mistrza |
| `silnik/rytmGola.ts`, `silnik/obraz/odtwarzaczGola.ts` | sekwencja gola jak w transmisji: kamera TV trzyma 2,4 s, przenikanie, cieszynka w 3–4 ujęciach, plansza „GOL!” ze strzelcem i wynikiem, dwie powtórki w zwolnieniu, wznowienie; razem ok. 20 s, każdy etap pomija dotknięcie. Zapis ruchu do powtórek czeka przez cieszynkę (`nagranieStoi`), bo pierścień ma 10 s |
| `silnik/obraz/przenikanie.ts` | miękkie przejście między kamerami: ostatnia klatka zostaje nad sceną i znika, scena nie rysuje się dwa razy |
| `silnik/obraz/rozmycieTla.ts` | miękkie tło w zbliżeniach na telefonie: dal w ćwiartce rozdzielczości, rozmyta krążkiem (ok. 5 MB zamiast ok. 60 MB głębi ostrości) |
| `silnik/obraz/pomocMedyczna.ts` | lekarz i fizjoterapeuta na murawie (osoby i ubiór ze sztabu klubu) |
| `silnik/obraz/podpowiedzi.ts` | celownik w bramce, wybór strony bramkarza przy karnym, podpisy scenek |
| `silnik/ludzie.ts` | kto stoi przy boisku i co robi: trenerzy (gesty zależne od gry), rezerwowi na ławce i na rozgrzewce (ilu — zależy od wyniku), podający piłki; tempo wznowień zależne od wyniku |
| `silnik/obraz/ludzie3d.ts` | rysowanie tych osób: postać powstaje co kilka klatek, ławkę liczy się tylko w ujęciach, które ją pokazują, dalekie pozy co 2–3 klatki; piłki podających, bidony i koszulki to siatki instancjonowane |
| `silnik/obraz/Okienka.tsx` | małe okienka w prawym górnym rogu: porównanie dwóch zawodników przed karnym, wolnym i rożnym oraz zmiana taktyki rywala |
| `silnik/obraz/cialo3d.ts`: `dlonie` | ręka do dowolnego punktu (uścisk, objęcie, dłoń na ramieniu, bidon przy ustach, piłka pod pachą) |
| `silnik/obraz/klipy.ts` | gol i groźna akcja zapisują się jako krótki klip ruchu; `OdtwarzaczKlipu` podaje go scenie powtórki, więc „Powtórka gola” i skrót pokazują prawdziwą akcję. Numer klipu niesie punkt toru w `m.skroty[].sek` (pole `klip`). Klipy żyją tak długo jak mecz w pamięci (najwyżej 12, razem ok. 7 MB); po wczytaniu zapisu gry powtórka rysuje się po staremu |

Gra stoi w czasie powtórki i scenki, a dotknięcie ekranu ją pomija. Zmiana z silnika minutowego czeka na najbliższą przerwę w grze
(najwyżej 15 s), bo w piłce zmiennik wchodzi dopiero po zejściu kolegi. Po ostatniej minucie połowy scena czeka ok. 5 s na zejście
zawodników, zanim poprosi o następną minutę (`gotowa`).

**Belka „strzały” w oprawie** (`transmisja/most3d.tsx`) liczyła obronę bramkarzowi, a nie strzelcowi, gdy zdarzenie `obrona` nie miało
pola `ofiara`. Nowy silnik podaje strzelca w `ofiara`; w starym odgrywaczu warto zrobić to samo.

### Hala i plaża: osobne silniki

`silnik/gra/silniki.ts` wybiera silnik: `Gra` (11 na 11), `GraHali` albo `GraPlazy`. Wspólny jest tylko stan meczu, pomocnicza matematyka i format poleceń z palców (`wejscie.ts`).
Każdy ma własną fizykę piłki, mechanikę, decyzje i sterowanie (`futsal/`, `plaza/`). Zmiana liczby w jednym nie rusza pozostałych: `test-dyscyplin.mjs --izolacja`.

- Mecz oglądany jest już rozegrany w lidze, więc wynik i strzelcy są z ligi: `scen` mówi, ile goli i czyich ma paść w danej minucie, reszta gry toczy się swobodnie.
- Bez `scen` silnik gra o wynik sam. To wersja do meczu granego palcem; brakuje jej zapisu wyniku do ligi hali.
- Mecz kadr: źródło hali dostaje pole `kadry` (wpis katalogu, rok, etap). Naszywkę edycji i brak sponsorów daje `silnik/obraz/edycjaKadr.ts`, piłkę edycji `silnik/obraz/pilkaSceny.ts`.
- Ławki, trenerzy i podający w hali i na plaży: `silnik/obraz/obsadaHali.ts`.

### Przepisy w grze: czas na piłkę, przerwa na żądanie, karny

- `silnik/gra/odliczanie.ts` (trzy silniki): ile sekund ma wykonawca i co dostaje rywal, gdy czas minie. 11 na 11: bramkarz 8 s (rzut rożny), gra na czas przy wrzucie i rzucie od bramki 5 s. Hala i plaża: 4 s na wznowienie i 4 s bramkarza na własnej połowie, także z piłką przy nodze; na plaży jeszcze 4 s drużyny we własnym polu karnym.
- Gracz z pomocą przy podaniach: zespół wznawia sam, zanim czas minie. Sterowanie ręczne (`pomoc: 2`): piłkę dostaje rywal.
- Sędziowie dostają z boiska to, co ich AI już umie (`engine/aiSedziow3d`): rodzaj i miejsce wznowienia, początek odliczania, faule akumulowane, przerwę na żądanie. Stąd palce w górze i ustawienie z wytycznych. Obsada hali: `most2.ts` bierze `zrodlo.aiSedziow`.
- Przerwa na żądanie i przekroczone 4 sekundy w hali biorą się z minuty ligi (`minutaFP`: `timeouty`, `czterySekundy`); boisko pokazuje je przy najbliższym wznowieniu tej drużyny (`przerwy.czasDruzyny`).
- Trener przy ławce hali i plaży żyje (`silnik/obraz/trenerzyHali.ts`); do tego `lawkaFP.ts` zapisuje postać w `userData.postac`.
- Karny (Przepis 14): naruszenia i skutki z `engine/przepisyIfab` (te same częstości co w meczu bez obrazu). Winnego widać: bramkarz wychodzi przed linię, zawodnik wbiega w pole.
- Kontuzja mojego zawodnika i czerwona kartka: najpierw scenka na boisku, po 6,5 s ekran pauzy z powodem i przyciskiem „Zrób zmianę” (dotąd sam napis „Wznów grę”).

### Hala i plaża: wszystkie rozgrywki, dogrywka i karne
Do tej pory w 3D dało się obejrzeć tylko ostatni mecz ligi. Teraz w zakładce „Hala i plaża” jest lista **wszystkich rozegranych meczów poza ligą** (`podlaczenie/MeczeRozgrywekFP.tsx`): Puchar Polski, play-off, baraże, Superpuchar, turniej mistrzowski na plaży, Liga Mistrzów w futsalu, Euro Winners Cup, turniej zimowy, reprezentacje (eliminacje, turnieje, towarzyskie, U-19), CLJ U-19 i MMP U-19 w hali, MMP U-21 na plaży. Rozgrywek kobiet nie ma, bo postacie meczu 3D to mężczyźni.

- `podlaczenie/rozgrywkiFP.ts` zamienia zapisany mecz na mecz do sceny. **Nic nie wraca do zapisu gry**: kadry liczą się na kopii, a dodane osoby istnieją tylko w oglądanym meczu.
- `podlaczenie/rozstrzygniecie.ts` — dogrywka i karne. Futsal: 2 × 5 minut, bez przerwy na żądanie, faule akumulowane z drugiej połowy liczą się dalej (Futsal Laws 2025/26, 7.3, 10, 13.4). Plaża: 3 minuty (Beach Soccer Laws 2024/25, 10). Karne: pięć rzutów na zmianę, potem do pierwszej różnicy; strzelają też rezerwowi, nikt drugi raz przed innymi; ustawienie zawodników, bramkarza strzelających i sędziów z Przepisu 10.3. Superpuchar i MMP: po remisie od razu karne, tak jak w silniku gry.
- Gole wpadają w tym okresie, w którym są zapisane. Gdy okazja nie przychodzi przez 50 sekund, drużyna dostaje rzut karny (MODEL; w teście około 6 na 100 goli).
- Żółte kartki z zapisu ligi też muszą paść w obrazie. Gdy drużynie brakuje fauli, gra ostrzej i przerywa akcje faulem taktycznym, a w ostatniej ćwiartce meczu brakująca żółta jest za protesty, gdy gra stoi (Futsal Laws, 12: dissent by word or action). Test: `node narzedzia/test-rozgrywek.mjs --tylko=liga --dysc=futsal --mecze=10`.
- `OprawaZdarzenFP.tsx` (łatka): plansza statystyk nie zasłania radości po ostatnim gwizdku i karnym, a wynik serii karnych jest także na planszy, nie tylko na belce.
- Belka TV i tablica sceny mają zegar co do sekundy, w dogrywce napis „DOGRYWKA”, w serii „KARNE 3:2”. Plansza statystyk bierze liczby z boiska: posiadanie, strzały, celne, zablokowane, słupki i poprzeczki, rożne, faule, żółte i czerwone.
- MODEL: podział goli na czas gry i dogrywkę (silnik zapisuje sumę); to, czy karny obronił bramkarz, czy piłka minęła bramkę; kadra Polski (najlepsi Polacy z lig gry); rywale z zagranicy i juniorzy (osoby wymyślone, w U-19 tylko osiemnastolatkowie). Bez źródła: miejsce Superpucharu futsalu oraz piłki Ligi Mistrzów futsalu i Euro Winners Cup, więc obiekt neutralny i piłka bez znaku PZPN.

**Seria karnych (trzy silniki).** Strzela gracz: gałka wybiera stronę, STRZAŁ chwilę; po 9 sekundach bez dotknięcia drużyna strzela sama. Przy rzucie rywala gałka wybiera stronę bramkarza. W hali i na plaży wynik rzutu jest z zapisu rozgrywek, ale strony dalej wybiera gracz. Pozostali stoją objęci w rzędzie: 11 na 11 w kole środkowym (wcześniej stali przy polu karnym, niezgodnie z Przepisem 10), hala na linii środkowej, plaża na drugiej połowie. Kamera stoi po stronie rozbiegu, więc widać strzelca, piłkę i całą bramkę także przy lewonożnym. Skuteczność karnych: 11 na 11 71–76%, hala i plaża 74–78% (MODEL). Test: `node narzedzia/test-dyscyplin.mjs --seria --rzutow=200`.

Test: `node narzedzia/test-rozgrywek.mjs --mecze=3` (bez obrazu, około minuty): wynik, dogrywka, każdy rzut karny, strzelcy, belka, statystyki i pełnoletność kadr. Podgląd na stronie: `#tylko=rozgrywki&dysc=futsal&szukaj=Puchar Polski&co=karne&nr=0`.

### Ekrany przed meczem, w przerwie i po meczu

| Plik | Co robi |
|---|---|
| `silnik/obraz/EkranSkladow.tsx` | dwa boiska z kartami zamiast „Przygotowuję mecz…”; pasek pokazuje prawdziwe etapy budowy sceny, „Graj” zastępuje „Rozpocznij mecz”; plansze składów z sekwencji TV są wtedy pomijane |
| `silnik/obraz/przelot.ts`, `KartySkladu.tsx` | przelot nad okolicą i stadionem, potem trzy ujęcia po ok. 3 s w ruchu (piłka z bliska na tle bramki, chorągiewka albo słupek, zjazd z góry na koło) — także w hali i na plaży, tam bez lotu; karty nad murawą |
| `silnik/obraz/PlanszaPrzerwy.tsx` | przerwa, pauza (przycisk „Mecz”) i koniec: wynik, strzelcy, statystyki, najlepsi, pasek kolejki; przyciski otwierają istniejące menu, panel, powtórkę i zakończenie |
| `silnik/obraz/rama.ts` | rozmiar i wcięcia ekranu, także gdy w pionie gra obraca obraz o 90° |

Gwizdek i napis końca połowy albo meczu padają na początku scenki (`przerwy.gwizd`), dlatego `krok()` w `MeczNaZywo` już ich nie powtarza w nowej scenie.

### Światło, siatka, parkiet, piasek, nadruki

- `silnik/obraz/swiatloOdbite.ts`: ludzie po stronie cienia dostają światło odbite od murawy, piasku i trybun; w hali jasny parkiet rozjaśnia ściany i dach;
- `siatkaTkanina.ts`: opór powietrza cienkiej linki, sztywniejsze linki, gładka powierzchnia (`silnik/obraz/siatkaGladka.ts`);
- `silnik/obraz/podlogiFP.ts`: klepki o różnym odcieniu, malowane wybiegi i pola pod koszami (stałe dla drużyny), piasek zryty grą;
- plaża wg Przepisu 1 (2024/25): słupki 10 × 10 cm, bez taśmy między słupkami, kotwy taśmy w narożnikach i w połowie linii bocznych;
- `logoSponsora.ts`, `wzorStroju.ts`: długa nazwa sponsora w dwóch wierszach, gdy litery wychodzą wtedy większe.

### Proporcje i stopy na podłożu

Piłka ma w każdej kamerze rozmiar z przepisów (`engine/przepisyIfab/wymiary.ts`, `PILKI_PRZEPISOWE`): bez powiększania na obrazie z daleka. Kamera transmisji w hali i na plaży stoi bliżej i niżej, więc zawodnik zajmuje ok. jednej piątej wysokości ekranu.
`silnik/obraz/stopyNaPodlozu.ts`: w każdej klatce najniższy punkt podeszwy (but, korki albo bosa stopa, z kształtem i rozmiarem tej osoby) trafia na podłoże: parkiet ±0,5 cm, murawa z korkami do 1,3 cm, piasek 1–3 cm z odciskiem. Dotyczy zawodników, bramkarzy i sędziów na wszystkich trzech planach.
**Stała próba:** `node narzedzia/test-proporcji.mjs` (ok. 25 minut na trzy dyscypliny): piłka w 12 kamerach, wzrost osób, bramka, linie, bandy, widzowie, wysokość zawodnika w kadrze i stopy klatka po klatce.

### Piłka

Wzór i materiał z `ui/three/pilkaTekstura.ts`, obrót z `ui/mecz3d/obrotPilki.ts`. Tu dochodzi:
- rotacja i „w dłoniach” z silnika także w powtórce (`zapisRuchu.ts` → `obrotPilki(t)`);
- smuga wzoru przy mocnym strzale (`smugaPilki.ts`; czas naświetlania klatki to MODEL);
- piłka leży na widocznej siatce piasku, nie na płaskiej płycie (`pilkaNaPiasku.ts`);
- wzór malowany do 1024 na telefonie i 2048 na komputerze: 4096 malowało się średnio 8,4 s, najdłużej 20,7 s; 2048 średnio 2,1 s; 1024 średnio 0,55 s, najdłużej 2,1 s (komputer testowy pod obciążeniem).

### Błędy w `src/` do poprawienia u źródła

| Gdzie | Co się dzieje | Poprawka |
|---|---|---|
| `three/brudCiala3d.ts` | mokre włosy w materiale bez skóry 4K: ten sam skutek | kod w `#if defined(SKORA_4K) && defined(STANDARD)` |
| `three/pilkarzModel.ts` | powyżej ok. 58 m dłonie znikają | poziom szczegółu dłoni |
| `three/jakoscObrazu.ts` | cień styku spóźniony o klatkę, pod warstwą odbicia parkietu, okrągły także pod leżącym | łatki w `laty.mjs` |
| `ubiorSztabu3d.ts`, `three/osoby3d.ts` | torba medyka to czerwone pudełko | `silnik/obraz/torbaMedyka.ts` |
| `three/liniiBoiska.ts` `glslLinii` | punkt karny i środkowy malowane o 12 cm za szeroko (farba sięga jeszcze pół szerokości linii) | promień plamki minus pół linii; łatka w `laty.mjs` |
| `three/stadion3d.ts` | ściana stadionu w cieniu jest czarną bryłą | kilka procent odbicia nieba w okładzinie; łatka w `laty.mjs` |
| `three/pilkaTekstura.ts` | wzór 4096 zatrzymuje start meczu | rozmiar jak wyżej |

### Postacie z daleka (błąd także w wydanej grze)

`src/ui/three/pilkarzModel.ts`: w pętli kolorów planu średniego i dalekiego reszta warunku wpadła do komentarza (`// przedramię długiego rękawa… else if (n === 2 …) … else c.setRGB(1, 1, 1);`).
Skutek: z kamery TV zawodnik z długim rękawem ma dłonie w kolorze rękawa, a trener, steward i każda osoba w spodniach — ciemną twarz. Wystarczy zamienić `// …` na `/* … */`.

`silnik/obraz/lodPoprawki.ts` (trzy funkcje, wołane w tej samej pętli) usuwa resztę „kanciastości” z daleka:

| Funkcja | Co robi |
|---|---|
| `normalneLod` | kierunki powierzchni liczone od nowa — bez ostrych jasnych i ciemnych klinów na nogach i koszulce |
| `skoraBezUkrytej` | skóra schowana pod getrem, spodenkami, koszulką i włosami nie jest rysowana — nie przebija |
| `rekawLod` | długi rękaw bez bufki na ramieniu |

W `twarzModelu.ts` (`kolorujLod`) skóra między kartami włosów dostaje kolor włosów. Zrzuty: `docs/zrzuty/mecz3d-silnik2/postacie-z-daleka-przed-po.jpg`, `kamera-tv-postacie-przed-po.jpg`.

### Ludzie przy boisku: prawdziwe postacie zamiast pionków

`silnik/obraz/pieczone.ts`: postać z naszego generatora staje w swojej pozie i raz zapisuje się do zwykłej siatki (bez szkieletu, bez liczenia pozy co klatkę; 2–3 wywołania rysowania na osobę w kadrze, poza kadrem 0).
Zastępuje `sylwetkiOsob` w `three/otoczenieNowejSceny/ludzie.ts` (to samo API): stewardzi, policja, ratownicy, fotoreporterzy, operatorzy, ławki i sztab, także w lekkim profilu. Osoby, które prowadzi silnik (trenerzy, rezerwowi z bliska, rozgrzewka, podający), nie powstają drugi raz.
`silnik/obraz/obsadaHali.ts`: to samo w hali i na plaży (ławki, trenerzy, stolik sędziowski, porządkowi, fotoreporterzy, ratownik, podający).
Każda osoba jest inna (własne DNA, twarz, budowa, poza): 11 na 11 ok. 90 osób, hala 28. Osoby do upieczenia budują się w lekkiej wersji (`__pieczeLekko`). Koszt startu sceny (komputer testowy bez karty graficznej): ok. 5 s na 92 osoby, w krokach za kurtyną. Na telefonie niezmierzone.

### Ruch stroju, pot i brud

`silnik/obraz/ruchStroju.ts`; łatki: `three/pilkarzModel.ts`, `three/zasoby/tkaniny.ts`, `mecz3d/ubiorPostaci.ts`.

| Co | Jak działa |
|---|---|
| Bezwładność | dół koszulki, brzeg rękawa i nogawki zostają w tyle przy starcie i dolatują przy hamowaniu (sprężyna na postać, 3 wektory uniformów); materiał nie wchodzi w ciało |
| Fałdy | ukośne przy skręcie tułowia, poziome w pasie przy schyleniu i uniesionym kolanie |
| Podciąganie | uniesione ręce podnoszą dół koszulki (do 5 cm) |
| Mokry strój | cięższy: mniejsza amplituda |
| Plan średni i daleki | to samo na scalonej siatce, więc ruch widać także z kamery TV |

Silnik podaje stan stroju każdej osoby: `odgrywacz.stroj(id)` → `{ pot, brud, slady, rodzaj }`. Pot rośnie z jej własnego dystansu i zmęczenia. Ślad powstaje w chwili kontaktu z podłożem: wślizg (udo, pośladek, łydka), upadek (przód albo bok), parada (bark, biodro, rękaw); `rodzaj`: trawa, błoto (deszcz, niskie ligi) albo piasek (plaża). `nrSladow` rośnie z każdym nowym śladem.
Do 6 śladów na osobę, pozycje w układzie modelu spoczynkowego (x > 0 — lewa strona ciała). Shader rysuje je na koszulce, spodenkach i getrach (tylko pełna grafika; w lekkim profilu tkanin nie ma).

### Schodkowy cień dachu na murawie (także w wydanej grze)

`src/ui/three/trybuny3d.ts`: trybuny głębsze niż 20 m mają przednią krawędź dachu cofniętą o 2 m, a dach narożnika zawsze
o 0,2 m. W rogu powstawały ząbki, a na boisku schodkowy cień. Jedna wspólna wartość to naprawia.

### Dwa palce naraz (błąd także w wydanej grze)

`src/ui/mecz3d/hud/Sterowanie.tsx`: gałka i przyciski używają systemu „responder” React Native, który obsługuje jeden element
naraz. Kto trzyma gałkę, ten nie może jednocześnie podać ani strzelić. Poprawka jest już w grze: `src/ui/mecz3d/hud/wieloDotyk.ts` (zdarzenia
wskaźnika dla każdego palca osobno); nowe sterowanie korzysta z tego samego pliku. Test: `narzedzia/palec.mjs`.

### Wczytywanie, tańsza klatka i pamięć karty (telefon)

| Plik | Co robi |
|---|---|
| `silnik/obraz/szybkieWczytanie.ts` | kształty twarzy i ciała czytane tylko tam, gdzie coś zmieniają (rzadkie tablice), bez eksportu obrazów do PNG przy kopiowaniu materiałów, shadery przygotowywane porcjami; tempo i kolejka budowy w krokach (`tempo`, `poKolei`, `zKrokami`) |
| `podlaczenie/kroki.mjs` | przy budowaniu gry dopisuje do funkcji budujących ludzi drugą wersję „…Kroki”: ta sama treść, ale oddaje ekran co 32 ms (w trakcie gry co 6 ms, z przerwą 12 razy dłuższą; przy zmianie zawodnika co 9 ms). Lista funkcji na początku pliku. Zwykłe wersje zostają bez zmian |
| `silnik/obraz/dobudowa.ts` | kolejka ludzi przy boisku: cała powstaje przed meczem, pod ekranem składów (hala i plaża: pod kurtyną), z postępem na pasku; „Graj” zapala się, gdy stoją wszyscy. Kto pojawia się dopiero w akcji (kibice na dachu trybuny), powstaje w krokach po kilka milisekund na klatkę |
| `silnik/obraz/rozgrzewka.ts` | każdy zawodnik raz narysowany w małym obrazku, więc pierwsze zbliżenie nie zatrzymuje ekranu |
| `silnik/obraz/oszczednosc.ts` | macierze liczone tylko po zmianie, dalsza mapa cieni i odbicie w parkiecie co drugą klatkę, puste kafle trybun nierysowane |
| `src/ui/jakosc4k/pamiecKarty.ts` (już w grze) | rozmiary obrazów na telefonie: koszulka 3072 px (bramkarz 2048), rękawy 2048 × 1024, opaska 2048 × 256, mankiet rękawic 1024, oko 512, pas piasku 2048; kształty osób w połowie precyzji. Komputer dalej 4096. W największym zbliżeniu nadruk jest ostrzejszy niż ekran |
| `src/ui/jakosc4k/kompresjaNaKarcie.ts`, `morfyBezBuforow.ts` (już w grze) | stroje, parkiet, piasek i zdjęcia z modelu w ASTC 4×4 (cztery razy mniej pamięci), liczone raz przez kartę gracza. Najpierw próba na małym wzorcu; gdy karta się myli, nie odpowiada albo zgłasza błąd, zostają zwykłe obrazy. Testy: `test-astc.ts` (bez przeglądarki), `kompresja-awarie.mjs` (utrata karty, zły odczyt, brak odpowiedzi) |
| `silnik/obraz/mniejszeOko.ts` | obraz oka 2048 → 512 px liczony na karcie, każdy kanał osobno: barwa pod przezroczystą maską zostaje, więc białka są jasne (płótno 2D ją kasuje). Ok. 20 MB mniej |
| `silnik/obraz/koszulki3d.ts` | wymiana koszulek po końcowym gwizdku: kiedy kto ma swoją, a kiedy koszulkę rywala w dłoni; kroje i shadery gotowe wcześniej, w krokach. Przebieg i ujęcia: `silnik/przerwy.ts` (`wymieniaja`), wygląd: `src/ui/three/koszulkaWRece.ts`. Ile par: `podlaczenie/most2.ts` (`paryWymiany`) |
| `silnik/obraz/atrybuty.ts` | normalne, barwy, uv i wagi kości w 1–2 bajtach zamiast 4; ta sama treść u wielu osób to jeden bufor |
| `silnik/obraz/krotszeListy.ts` | druga, krótsza lista trójkątów z tych samych wierzchołków dla osób małych w kadrze i dla cieni (ten sam wygląd, o jedną czwartą mniej trójkątów) |
| `silnik/obraz/lekkiCien.ts` | do mapy cieni rysuje się siatka planu dalekiego, pełna tylko u osób z bliska |
| `silnik/obraz/cienieLamp.ts` | cienie zawodników od lamp w hali i nocą, cień styku na piasku |
| `silnik/obraz/naKarcie.ts` | siatki, stroje i fryzury, które nie przeżywają meczu, po wysłaniu zostają tylko na karcie graficznej. Kto czyta taką tablicę, dostaje ją z powrotem z karty; przy zamykaniu meczu nic nie wraca. Siatki wspólne dla kolejnych meczów (drobne rzeczy, bryła widza z tłumu, dodatki ludzi) zostają w całości. Licznik: `window.__naKarcie` (`brak` ma być zerem). Model zawodnika, siatki wspólne dla kilku osób i listy trójkątów ludzi (9 MB) też zostają, bo z nich powstaje zmiennik. Reszta przychodzi z karty w tle, zanim ktoś zacznie ją czytać (`zKarty`, `zSiatkamiModelu`, `gdySaDane`): odczyt od razu zatrzymywał obraz. Listy trójkątów karta kopiuje tylko do bufora zaczętego jako lista i nie „do odczytu” |
| `silnik/obraz/leniwaTablica.ts` | tablica atrybutu, której chwilowo nie ma w pamięci (kształt w skrócie, dane na karcie), ma jeden wspólny dostęp na prototypie three.js. Nie dokładać metod ani pól pojedynczym atrybutom: powyżej czterech odmian obiektu każdy odczyt liczby w grze trwa cztery razy dłużej |
| `narzedzia/test-latek.mjs`, `ZASTAPIONE` | funkcje gry, które w meczu w całości zastępuje szybsza wersja. Gdy gra zmieni oryginał, test się zapala: zmianę trzeba przenieść i wpisać nowy skrót; zgodność liczb sprawdza `narzedzia/test-szybkich.mjs` |
| `silnik/obraz/oddajWzorzec.ts` | osoba z upieczoną pozą (ławka, służby) i widz z bliska oddają pełny model, gdy ich obraz jest gotowy |
| `silnik/obraz/sluchaczeKarty.ts` | zamknięty silnik rysowania nic nie zostawia. three.js dopisuje „dispose” do każdej rzeczy, którą rysował, a wspólne obrazy (skóra, włosy, wzorcowy model) żyją dłużej niż silnik, więc przez ten wpis zostawało płótno, spisy i cała scena. Najwięcej ważyły portrety ze składów (`three/twarz3d.ts`): ok. 19 MB na mecz. Podpina się przy tworzeniu silnika, zanim cokolwiek narysuje: `three/renderer/utworzRenderer.ts`, `three/twarz3d.ts`, `obraz3d/renderer.ts` |
| `mecz3d/wydajnosc.ts`, `profilWgGracza` (plik gry) | jakość z Ustawień gry działa też w nowym meczu: Słaby, Średni, Wysoki i 4K to cztery różne rozdzielczości. Próba: `narzedzia/test-jakosci.mjs` |
| `three/pilkarzModel.ts`, `modeleNaMecz` (plik gry) | mecz czeka na model zawodnika do skutku, pod ekranem wczytywania. Dawniej po 6 s ludzie powstawali z prostych brył (na czterokrotnie spowolnionym procesorze wszyscy zawodnicy w hali). Każda próba sprawdza, czy nikt nie stoi bez modelu (`narzedzia/przegladarka.mjs`, `bezModelu`) |
| łatka `mecz3d/MeczGrany3D.tsx`, „siatki tylko na karcie” | dawny mecz ma od 2.3.0 własny zapis siatek na karcie (`jakosc4k/naKarcie.ts`). W nowym jest wyłączony: dwa takie mechanizmy na tych samych tablicach przeszkadzałyby sobie. Lżejsza głębia cieni (`lekkaGlebiaCieni`) działa w obu |

**Płótno bez wygładzania, gdy obraz składa `KompozytorTV`** (`MeczGrany3D.tsx`, `utworzRenderer({ antialias })`): płótno dostaje wtedy tylko gotowy obraz, a Safari i tak zakłada dla niego bufory po 4 próbki (barwa i głębia, przy 2868 × 1320 px razem 115 MB; źródło: WebKit, `WebGLDefaultFramebuffer.cpp`). To samo dotyczy każdej sceny z `EffectComposer`.
Te same zmiany pomogą obecnemu meczowi: na profilu iPhone'a Pro Max cztery komplety strojów zajmują w nim 512 MB (`ubiorPostaci.projektKompletu`, `zrodlo4k`), a lustro parkietu 220 MB (`Reflector` z czterema próbkami na piksel).
Łatki: `ubiorPostaci.ts`, `wyglad3d2110.ts` (opaska), `rekawice3d.ts`, `odbicieParkietu.ts`, `nawierzchnia3d.ts`, `obiekt3dBudowa.ts`, `lawkaFP.ts` (kształt osób na ławce), `pilkarzModel.ts`.
**Budowa ludzi w krokach.** Żadna osoba nie powstaje już jednym ciągiem. Przed meczem, pod ekranem składów: zawodnicy, sędziowie, ławki, sztaby, służby, media, kibice z bliska, lekarze, kibice z racami, w hali i na plaży także wszyscy rezerwowi. W 11 na 11 zmiennik zaczyna powstawać w chwili decyzji o zmianie i jest gotowy, zanim stanie przy linii. Przy przenoszeniu do `src/` najprościej zostawić `kroki.mjs` jako krok budowania (tak działa `wloz-do-gry.mjs`); wtedy poprawka w zwykłej funkcji sama trafia do wersji w krokach. Długość kroków: `MECZ_KROKI_NAZWY=1 node narzedzia/buduj.mjs --szybko`, potem `node narzedzia/wczytanie.mjs --cpu=2` (lista najdłuższych kroków z miejscem w kodzie). Wersja bez kroków do porównań: `MECZ_BEZ_KROKOW=1`.
Pomiar: `node narzedzia/tekstury.mjs --co=11|futsal|plaza --okno=956x440 --dpr=3` (lista największych obrazów i skąd są), `node narzedzia/wczytanie.mjs`, `node narzedzia/plynnosc.mjs`.

### Areny plażowe i hale: różne układy, nie tylko kolory

`silnik/obraz/areny.ts` — układ z ziarna areny i liczby miejsc: trybuny z trzech stron, z dwóch, dwa bloki z podestem, zadaszona, niska z rur, stopnie przy promenadzie, kosze plażowe bez trybun; do tego osłona ławek (wiata, plandeka, parasole, nic), wieże świetlne i tablica w innym miejscu.
`silnik/obraz/hale.ts` — charakter hali: trybuna na cokole z banerami i lożą, dwa poziomy z galerią, słupowa, z wielkimi oknami, ze ścianą w barwie klubu, ciemna arena, drewno albo cegła. Hale siedmiu klubów ligi mają typ ze zdjęć na stronach klubów i zarządców (adresy w pliku).
`silnik/obraz/miejsca.ts` — otoczenie areny plażowej z miejscowości gospodarza: morze i molo tylko tam, gdzie są naprawdę (Sopot, Gdańsk, Międzyzdroje, Kołobrzeg…), jezioro (Chodecz, Pabianice, Poznań…), park albo miasto w głębi kraju. Długości mol i źródła w pliku; miejsca spoza listy dostają park.
Światło hali: cztery lampy bliżej środka i słabsze światło rozproszone (`hala3d.ts`, `hale.ts`), więc podłoga świeci równo; tworzywo jest matowe, świetliki odbijają się w parkiecie o jedną trzecią słabiej.
Wpięcie: łatki `arena3d.ts`, `hala3d.ts`, `generatorObiektow.ts`, `arenaOtoczenie.ts`, `nawierzchnia3d.ts`. Podgląd wielu obiektów naraz: `node narzedzia/obiekty.mjs --dysc=plaza --ligi=pI --nr=0,1,2,3 --plik=arkusz.jpg`.

### Przyciski zależne od sytuacji

`silnik/obraz/przyciski.ts` → `sytuacjaPrzyciskow(od, strona, atak | obrona)` daje podpisy i listę nieczynnych: przy karnym sam STRZAŁ, przy karnym rywala przyciski znikają (stronę wybiera gałka), rożny WRZUTKA i KRÓTKO, aut WRZUT i DALEKO, wkopnięcie WKOP, bramkarz z piłką WYRZUT i WYKOP, wysoka piłka GŁÓWKA albo na plaży PRZEWROTKA, stojąca piłka na piasku PODRZUT.

### Wygląd sterowania („Szkło”)

| Plik | Co robi |
|---|---|
| `silnik/obraz/rysunekSterowania.ts` | tarcze przycisków, drążek i znaki akcji jako grafika wektorowa (własny zestaw znaków, ostry na każdym ekranie, bez obrazków do pobrania) |
| `silnik/obraz/SterowanieMeczu.tsx` | drążek, sześć przycisków, pasek siły, mini-mapa i nazwisko prowadzonego. Zastępuje wygląd z `hud/Sterowanie.tsx` i `hud/Hud.tsx` (tablica wyniku zostaje); działanie, układ pod kciuki i pola dotyku bez zmian. Położenie drążka i siła idą prosto do elementów na ekranie, więc ruch palca nie odświeża ekranu meczu |
| `silnik/obraz/PrzyciskEkranu.tsx` | okrągłe przyciski pauzy, zamknięcia i kamery (pole 44 px, poza wycięciem telefonu, działają drugim palcem) |

Stany: spoczynek, wciśnięty, ładowanie siły (pierścień i pasek na dole, czerwone powyżej 88 %), sprint (dalszy pierścień drążka), nieczynny. Na parkiecie i piasku (`jasne`) mocniejszy obrys i ciemniejsze szkło.
Podpis ma na telefonie co najmniej 11 px, odsuwa się od sąsiedniej tarczy, a gdy brakuje miejsca, jest węższy, nie mniejszy; można go wyłączyć w ustawieniach meczu („Napisy pod przyciskami”). Gdy mały przycisk robi to samo co główny (rożny, wykop), działa, ale się nie rysuje.
Próba bez meczu: `node narzedzia/test-przyciskow.mjs` (18 sytuacji × 8 ekranów × 2 podłoża). Próba w całej grze: `node narzedzia/mecz-z-menu.mjs --dysc=11|futsal|plaza`.

### Koniec meczu: nic nie trzyma starej sceny

Jedna scena to ok. 100 MB buforów i 25 MB obiektów, a karta przeglądarki żyje przez wiele meczów. Dotąd po każdym meczu i treningu zostawała w pamięci cała.
`silnik/obraz/sprzatanie.ts` (`scenaZamknieta`) i `silnik/obraz/koniecSceny.ts` (`naKoniecSceny`, `poOstatniejScenie`): przy zamknięciu sceny odpinają się słuchacze szyny zdarzeń, czyszczą kolejki ludzi do zbudowania, zegar i liczby belki hali oraz okienka do prób (`window.__…`), a części sceny tracą połączenie z nią.
W modułach gry trzymały scenę: `ubiorStadionuMeczu.ts` i `stadionFP.ts` (słuchacze bez odpięcia; od 2.2.0 gra ma własne `odlacz()` i łatki same ustępują) oraz `zasoby/tkaniny.ts` (`_uzycia` — spis strojów, teraz ze słabymi odwołaniami; zmiana wprost w pliku gry, działa też przy dotychczasowym meczu).
**Wyjście w każdej chwili.** `MeczGrany3D.tsx` ma jedną funkcję `posprzataj`: każda część sceny zgłasza sprzątanie od razu, gdy powstaje, więc mecz zamknięty w trakcie wczytywania, budowy ludzi albo przed gwizdkiem też oddaje wszystko. Kto dokłada do sceny coś nowego (słuchacz okna, bufor, obraz), dopisuje zwolnienie w tym samym miejscu, nie na końcu pliku.
Pomiar: `node narzedzia/trening-z-menu.mjs` liczy kopie stanu gry po wyjściu (ma być zero). Migawka pamięci z prawdziwymi nazwami: budowa `wloz-do-gry.mjs --strona=… --czytelnie`.

**Próby pamięci** (wszystkie w ekranie iPhone'a Pro Max: 956 × 440, gęstość 3; od niej zależą bufory obrazu i wygładzanie):

| Polecenie | Co sprawdza |
|---|---|
| `node narzedzia/wyjscie-z-meczu.mjs --co=11\|futsal\|plaza` | wyjście w czasie wczytywania, budowy ludzi, przed gwizdkiem i w grze, po dwa razy z rzędu: drugie wyjście nie zostawia więcej niż 20 MB |
| `node narzedzia/szczyt-pamieci.mjs --co=… --mecze=3` | największe zużycie od wejścia do pierwszych minut w trzech meczach z rzędu (grafika do 650 MB) |
| `node narzedzia/mecz-z-menu.mjs --pamiec --strona=… --dysc=… --profil=slaby\|iphone17promax` | cała gra: menu, po gwizdku, w połowie, po wyjściu |
| `node narzedzia/test-wczytania.mjs` | wczytywanie meczu na trzy dyscypliny przy procesorze zwolnionym dwa razy, wobec wersji z 31.12.2026 18:06; czerwone przy +35% czasu albo ponad 6 długich kroków więcej |
| `node narzedzia/test-szybkich.mjs` | szybkie wersje liczenia głowy pod włosy, światła twarzy i kształtu osób wobec funkcji gry, które zastępują |
| `node narzedzia/test-zblizen.mjs` | kamera podchodzi dwa razy do tych samych osób: gęste włosy znikają z karty po odjeździe i wracają takie same |
| `node narzedzia/najciezszy.mjs --co=…` | najcięższy przypadek: pełny stadion, noc, opady, pięć zmian, dogrywka |

### Pełne trybuny

Liczbę rysowanych widzów podaje gra (`src/ui/jakosc4k/profil.ts`, `tlumProfilu`): 45 000 w lekkiej grafice, 60 000 w średniej, 100 000 w wysokiej i 4K. Dawna łatka nowego meczu
(24 000 i 48 000, z czasu, gdy gra rysowała 9000 i 32 000) jest usunięta: zmniejszałaby lekką widownię także w dawnym meczu i na ekranie stadionu. Jeden kibic to 2 trójkąty i ok. 116 B.

### Pamięć: zapis polskich liter w zbudowanym kodzie (−61 MB)

Przeglądarka trzyma kod strony w pamięci po 1 bajcie na znak tylko wtedy, gdy plik nie ma ani jednego znaku spoza Latin-1.
Jedno „ł” podwaja cały plik, a nasze pliki mają w środku modele i herby. Po zapisaniu tych znaków jako `\uXXXX`
(`narzedzia/buduj.mjs`: `charset: "ascii"` i zamiana w szablonach) prywatna pamięć procesu na scenie meczu spadła
z 572 do 511 MB (dwa pomiary na wersję, te same warunki). Warto zrobić to samo w budowaniu wydanej gry.

Pamięć JS po wymuszonym sprzątaniu stoi w miejscu przez cały mecz (143 → 145 MB), więc wzrost widoczny w zwykłym pomiarze
to śmieci czekające na sprzątanie, a nie wyciek. Bufory rosną o ok. 26 MB przy 10 zmianach (postacie nowych zawodników).
Pomiar: `narzedzia/pamiec.mjs`.

### Kamery do wyboru i kamera zawodnika

| Plik | Co robi |
|---|---|
| `silnik/obraz/kameryWybor.ts` | lista 11 widoków (Transmisja, Meczowa, Bliska, Daleka, Szeroka, Klasyczna, Dynamiczna, Taktyczna, Ze środka, Wzdłuż boiska, Z lotu ptaka) i kamera zawodnika; zapis wyboru osobno dla boiska 11, hali i plaży (`localStorage`, klucz `dziewiatka:kamery`). Bez biblioteki 3D, więc ekran ustawień jej nie pobiera |
| `silnik/obraz/kameryGry.ts` | liczy kadr co klatkę: piłka zawsze w obrazie, żadna kamera w ścianie hali, trybunie ani ławce; kamera zawodnika stoi za plecami, widzi piłkę i bramkę rywala, unosi się, gdy ktoś zasłania, a gałka działa względem obrazu także po zmianie stron |
| `silnik/obraz/PanelKamer.tsx` | przycisk w meczu (`PrzyciskEkranu.tsx`) i panel: „Widok drużyny” (wysokość, zbliżenie) i „Kamera zawodnika” (wysokość, zbliżenie, szybkość obrotu, kołysanie; menedżer wskazuje jednego zawodnika). Gra w tym czasie zwalnia |
| `silnik/obraz/znacznik.ts` | pierścień w barwie drużyny pod prowadzonym, strzałka, nazwisko i pasek kondycji nad nim; mini-mapa blednie, gdy ktoś pod nią wejdzie |

Transmisja jest domyślna; powtórki, scenki i zbliżenia zostają takie same we wszystkich widokach.

**Transmisja na telefonie** (łatki `rdzen/rezyser.ts`, próba `node narzedzia/test-kamery.mjs`; liczone na prawdziwym silniku, ekran 956 × 440 z wcięciami iPhone'a):

| | Zawodnik, % wysokości ekranu | Szerokość kadru | Piłka poza kadrem | Piłka pod mini-mapą | Wolni partnerzy do 25 m (hala, plaża: 12 m) widoczni |
|---|---|---|---|---|---|
| 11: przed → po | 9,5 → 11,4 | 41 → 34 m | 1,3 → 0,3% | 10,5 → 3,4% | 83 → 78% |
| hala: przed → po | 21,3 → 21,0 | 19 → 20 m | 5,4 → 0,0% | 0,5 → 0,6% | 82 → 83% |
| plaża: przed → po | 19,7 → 19,5 | 20 → 21 m | 2,9 → 0,1% | 0,6 → 0,8% | 81 → 82% |

Piłka uciekała pod dolną krawędź przy bliższej linii bocznej. Teraz kamera pochyla się tylko tyle, ile trzeba, a przy linii kadr jest o 30% szerszy. Na dużym boisku kadr idzie za piłką także w poprzek i trzyma ją nad mini-mapą.

### Uściski dłoni

| Plik | Co robi |
|---|---|
| `silnik/podanieReki.ts` | kto, z kim i kiedy: podejście na odległość ręki, 1–3 ruchy, spojrzenie w oczy, czasem druga ręka na ramieniu; różnice biorą się z nazw osób, nie z losowania |
| `silnik/obraz/uscisk3d.ts`, `usciskDane.ts` | dłonie trafiają w siebie przy każdym wzroście; zgięcia palców policzone raz na siatce naszej dłoni, osobno dla gołych rąk i rękawic. Dwa rodzaje: zwykły i na kciuk |
| `silnik/obraz/usciskiPrzedmeczu.ts` | drużyny przed meczem, sędzia i kapitanowie na losowaniu |
| `silnik/przerwy.ts` | po meczu, sędzia, zmiana przy linii (czeka, aż zmiennik stoi), trenerzy, podanie koszulki |

## 5. Ustawienia gry

Gotowe: `podlaczenie/ustawieniaGry.ts` (zapis, `localStorage`, klucz `dziewiatka:nowyMecz3D:gra`) i `podlaczenie/PanelUstawienMeczu.tsx` (panel pod przełącznikiem nowego meczu w Ustawieniach → Grafika):
minuty na połowę, poziom rywala, pomoc przy podaniach, kamera osobno dla boiska 11, hali i plaży oraz kamera zawodnika. `most2.ts` czyta te wartości przy starcie meczu.

## 6. `src/ui/NowyMecz3D.tsx`: wiadomości `dz3d:*`

Żadne pole nie znika i nie zmienia znaczenia. Do wiadomości `dz3d:mecz` potrzebne są dwa nowe, nieobowiązkowe pola:

- `stan`: zapis gry (`StanGry`), żeby strona meczu miała prawdziwe kluby, składy i umiejętności;
- `mecz`: trwający `MeczLive` (kariera, puchar, dogrywka).

Jeśli mecz działa wewnątrz aplikacji (punkty 1–4), osobna strona i te pola nie są potrzebne.

## 7. Do decyzji użytkownika

Zbudowana strona ma około 190 MB (kod 81 MB, zasoby 111 MB), więc nie trafia do repo. Trzeba wskazać miejsce na paczkę
albo użyć silnika wewnątrz aplikacji, gdzie te same zasoby już są.

## Numer i nazwisko w tkaninie (zmiana w `src/`, osobny commit)
`src/ui/three/nadrukKoszulki.ts` + kilka linii w `pilkarzModel.ts` (`materialStroju`, `wzorStrojuLod`, `stworzModel`), `renderer/portyPostaci.ts` (WebGPU), `Mecz3D.tsx`, `mecz3d/MeczGrany3D.tsx`, `mecz3d/ubiorPostaci.ts`, `wzorStroju.ts`.
Dawna płaska kartka 0,3 × 0,3 m przypięta do kręgosłupa zniknęła. Numer rysuje materiał koszulki, więc leży na tkaninie w każdej pozie i na każdym poziomie szczegółu, bez dodatkowego wywołania rysowania.
- Wymiary: cyfry 25 cm, nazwisko 5,5 cm nad numerem, odstęp 4 cm, numer na prawej nogawce 11 cm, numer z przodu tam, gdzie wymaga go regulamin (`naszywki.numerPrzod`).
- Projekt drużyny może podać `napisy` (kolor, obwódka, numer z przodu): `napisyProjektu(projekt)`. Gdy projekt ma już własny numer (`dataset.numer`), nadruk się wyłącza.
- Do uzgodnienia: ekran stroju 360° rysuje numer o wysokości ok. 14 cm (`wzorStroju.ts`, `napis(tyl, p.numer, …, 0.2, …)`) — przepisy mówią 25–35 cm.

## Pasek siły i adresat zagrania
- `akcjaGracza(a, sila)` bez zmian; siła 0..1 to 0,9 s przytrzymania. Strzał 60–110 km/h i coraz wyżej (powyżej 0,9 często nad bramkę, poniżej 0,3 techniczny po ziemi), podanie i prostopadłe: dalej i mocniej, dośrodkowanie: bliższy słupek → środek → dalszy słupek, górna: zasięg.
- `od.celZagrania(akcja, sila)` → `{ id, x, z, typ } | null` — do kogo albo gdzie poleci piłka, gdy gracz puści przycisk teraz (układ sceny, metry). Tylko odczyt; można wołać co klatkę podczas ładowania paska.
- Gałka: od połowy wychylenia pełny sprint, niżej tempo jak w `tempoZGalki` z hudu.

## Kontakt z podłożem (żywa nawierzchnia, brud)
`silnik/obraz/kontaktyPodloza.ts`, w przeglądarce `window.__kontaktyPodloza`. Czyta gotową pozę, więc ślad jest dokładnie pod butem — na żywo i w powtórce, w trzech dyscyplinach. Nie wpływa na grę ani losowość i nie tworzy obiektów w trakcie meczu.
```ts
let nr = K.licznik;                       // raz, na starcie
nr = K.nowe(nr, (k) => slad(k));          // co klatkę: nowe dotknięcia i oderwania
// k: { kto, czesc: "stopa"|"kolano"|"biodro"|"plecy"|"bark"|"dlon"|"glowa"|"pilka", strona, faza: "dotyk"|"oderwanie",
//      x, z, kx, kz (kierunek ruchu), kat (obrót buta), sila 0..1, poslizg [m/s], trwal [s], droga [m] }
K.stopy, K.ileStop                        // stopy stojące teraz: x, z, obrót, nacisk — Float32Array gotowa na uniform
K.pilka, K.toczy                          // tocząca się piłka: x, z, vx, vz
K.nawierzchnia                            // trawa | trawaMokra | bloto | snieg | piasek | parkiet
K.zabrudz = (osoba, czesc, strona, rodzaj, sila) => …   // odbiorca brudu: raz przy każdym dotknięciu ciałem
```
Pomiar: `node narzedzia/kontakty.mjs [--tylko=hala --hash=dysc=plaza]`.
