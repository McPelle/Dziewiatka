# Audyt pamięci modułów a zapis gry (sesja 2, 2.1.23)

Zasada: **zapis i wczytanie mają dawać to samo co gra bez przerwy.** Przy wczytaniu `ui/zapis.ts` (`przygotuj`) woła
`wyczyscPamiecModulow()` (`engine/resetModulow.ts`), a stan po wczytaniu jest nowym obiektem, więc znikają też wpisy
każdej `WeakMap` przypiętej do stanu. Pamięć modułu jest bezpieczna tylko wtedy, gdy jest czystą funkcją stanu (wynik
liczony od nowa jest identyczny). Niebezpieczna, gdy wynik zależy od chwili pierwszego wyliczenia: niepełny klucz, wartość
liczona raz na sezon/kolejkę ze zmiennych wejść, rejestr narastający w pamięci, losowanie przy braku w pamięci.

Sposoby naprawy (wzorce): pełny klucz ze wszystkich wejść; podpis wejść (np. `engine/podpisKlubow.ts`) zamiast liczby
elementów; zmienne wejścia w stanie (`s.budzetyWe`, `s.okresAIWe`); pamięć w stanie (`s.formacjeAI`, `s.standardySezonu`,
`s.weteraniKolejki`, `s.kadryPPWe`, `s.rezerwyKlubu.kol`).

Kontrola: `scripts/zapis-migracje/czteryKariery.ts` (4 kariery × 2 sezony, zapis i wczytanie co miesiąc, skrót stanu
dzień po dniu i na koniec miesiąca) — wynik: 0 różnic (menedżer, zawodnik, hala/plaża 26/26 miesięcy). Szybka
kontrola jednej pamięci: wyczyścić tylko ją w wybranym dniu gry ciągłej — gdy skrót kolejnych dni się zmienia, pamięć
jest niebezpieczna. Testy: parytet-trybow 263 (zapis = gra bez przerwy), 270 (pamięć modułów), 275 (zasada 48 h).

## Rejestracje `przyNowejGrze`

| plik | co pamięta | klucz | zależy od chwili | wpływ | stan |
|---|---|---|---|---|---|
| generatorTreningu/frekwencja.ts | profil „poza boiskiem” + indeks miejsc | id\|sezon\|bio\|kontrakt\|wiek; indeks | TAK (indeks) | trening, rozwój | naprawione (podpis klubów) |
| urodziny/data.ts | zegar urodzin | z zapisu | NIE | — | — |
| przepisyPzpn/delegat.ts | delegat | id\|sezon | NIE | — | naprawione (klucz z sezonem) |
| generatorZyciaKlubu/ustroj.ts | ustrój klubu | id\|poziom\|właściciel\|miasto | NIE | teksty | — |
| generatorStarzenia/geny.ts, rejestr.ts, historia.ts | geny, wiek wg DNA, ślady | dna / ze stanu | NIE | wygląd | — |
| generatorUbioru/lawka.ts | strój trenera | z zapisu | NIE | wygląd | — |
| generatorAkcji/trenerAI.ts | charakter trenera | pełny klucz | NIE | — | — |
| generatorOkresuPrzygotowawczego/ai.ts | plany AI | `s.okresAIWe` | NIE | — | naprawione |
| generatorOkresuPrzygotowawczego/sparingi.ts | lokalizacja klubu | id | MOŻE (przeprowadzka) | sparingi | otwarte (bez objawu) |
| sezon.ts | tekst ostatniego barażu | w jednym wywołaniu | NIE | — | — |
| regiony.ts | grupa spadku | dane stałe | NIE | — | — |
| generatorRozmow/pamiec.ts | niedawne otwarcia | — | TAK | rozmowy UI | otwarte (bez objawu) |
| generatorRozmow/kontrakty.ts | wiadomość prezentacji | z dniem | NIE | — | — |
| generatorRozmow/gramatyka.ts | pamięć fraz sesji | — | TAK | teksty | prasa naprawiona; konferencje/rozmowy UI otwarte |
| generatorRozmow/tematyOsobiste.ts, charakter.ts | pasje, charakter rozmówcy | id\|sezon, kolejka | MOŻE | rozmowy UI | otwarte (bez objawu) |
| generatorRozmow/rejestr.ts | licznik systemów | tester | NIE | — | — |
| kompletMeczowy/nadruki.ts, wygladOsoby.ts | nadruki, wygląd | ze stanu | NIE | wygląd | — |
| przyspiewki.ts | niedawne przyśpiewki | — | TAK | komentarz meczu na żywo (strumień losowy) | otwarte (bez objawu; wołane z meczNaZywo) |
| resetModulow.ts | dopiszNaGre | odtwarzane | MOŻE | — | — |
| porownanieZawodnikow.ts, wyszukiwarka.ts, murawa/hak.ts | UI / wskaźnik | — | NIE | — | — |
| rezerwyKlubu/minuty.ts | minuty bieżącej kolejki (zasada 48 h) | sezon:kolejka | TAK | składy, wyniki | **naprawione** (`s.rezerwyKlubu.kol`) |
| karuzelaTrenerska/tozsamosc.ts | tożsamość trenera | pełny klucz | NIE | — | naprawione |
| generatorSpolecznosci/autorzy.ts | autor kibic | szczebel, miasto, województwo | TAK | wpisy kibiców | naprawione |
| generatorRynku/agenci.ts, generatorSwiataReprezentacji/u15.ts | profil agenta, U-15 | pełny klucz | NIE | — | — |
| generatorSedziow/obsada.ts (ZEWN) | obsada meczu kadry | przed meczem | NIE | — | — |
| urazy.ts | dzisiaj(), mechanizm urazu | pełny klucz / jedno wywołanie | NIE | — | — |
| generatorPucharow/silnik.ts, kraj.ts | skład i sezon pucharów | ziarno\|sezon\|… + bieżący/inny sezon | TAK | strzelcy finału PP (4 kariery, 2028-05) | naprawione 2.1.23 (klucz „bieżący sezon gry / inny”, też kadry.ts; sekcja 285) |
| kadryLimity/zgloszenie.ts | nazwy polskich klubów (_nazwyPL) | obiekt s.kluby → + dzień gry, liczba klubów | TAK | zwolnienie zawodnika AI (lista A), kasa klubu (4 kariery, zawodnik 2027-05) | naprawione 2.1.23 (sekcja 287) |
| urazy.ts | mechanizm urazu (ostatniMech) | id zawodnika + dzień gry | TAK | opis urazu z obozu AI (4 kariery, 2027-03) | naprawione 2.1.23 (tylko ten sam dzień gry; sekcja 282) |
| generatorPucharow/kadry.ts | kadry pucharowe | klucz\|sezon | TAK | strzelcy pucharów | naprawione (`s.kadryPPWe`) |
| generatorKorkow/rejestrGlobalny.ts, index.ts | sygnatury butów, zegar | kolejność rejestracji; zegar w `doZapisu` | MOŻE | wygląd butów | zegar naprawiony |
| generatorKorkow/wplyw.ts | ryzyko urazu od butów | id\|gospodarz\|sezon\|kolejka | MOŻE (wariant butów) | urazy | otwarte (bez objawu) |
| zaufanieKibicow/model.ts | mapa nazwa → id | liczba klubów | TAK | kibice | naprawione (podpis klubów) |
| smaczkiB/boisko.ts | pogoda dnia | pełny klucz | NIE | — | — |

## `WeakMap` przypięte do stanu lub jego części

| plik | co pamięta | klucz | zależy od chwili | wpływ | stan |
|---|---|---|---|---|---|
| kibiceRelacje/transfer.ts, druzyna.ts, trybunyKibicow/zgody.ts | mapa po nazwie | liczba klubów | TAK | kibice | naprawione (podpis klubów) |
| generatorKarier/klubyKariery.ts | lista klubów karier | liczba klubów | TAK | biografie | naprawione |
| generatorTalentow/pochodzenie.ts, roczniki.ts | indeks miejsc, rocznik akademii | sezon\|liczba klubów / niepełny | TAK | juniorzy | naprawione |
| generatorSwiata/fakty.ts | duże miasta | bez odświeżania | TAK | teksty | naprawione |
| generatorZyciaKlubu/zdarzenia/pomoc.ts | media klubu | samo id | TAK | teksty | naprawione |
| rownowaga/rozwoj.ts, index.ts | standard rozwoju i sztabu, weteran | sezon / kolejka | TAK | rozwój, mecze | naprawione (`s.standardySezonu`, `s.weteraniKolejki`) |
| rownowaga/formacjaAI.ts | formacja AI na kolejkę | sezon\|kolejka | TAK | mecze | naprawione (`s.formacjeAI`) |
| generatorFinansow/budzet.ts | plan budżetu sezonu | sezon | TAK | kasa | naprawione (`s.budzetyWe`) |
| modelWyniku/index.ts, fairPlay/index.ts | tabela, fair play | liczba meczów | TAK (walkower) | wyniki | naprawione (podpis wyników) |
| derby.ts, generatorRozmow/kontekst.ts | tabela | liczba meczów | MOŻE (walkower) | teksty | otwarte (bez objawu) |
| generatorSedziow/obsada.ts | obsada kolejki | sezon\|kolejka | MOŻE | kartki | otwarte (bez objawu) |
| generatorZyciaKlubu/kalendarz.ts | kalendarz klubu | id\|sezon\|poziom\|właściciel | MOŻE | teksty | otwarte (bez objawu) |
| rezerwy.ts | indeks zespołów | sezon\|kolejka | MOŻE | rezerwy | otwarte (bez objawu) |
| generatorRozmow/konferencja.ts | nazwy własne | bez odświeżania | MOŻE | konferencje UI | otwarte (bez objawu) |
| taktykaZespolu/kapitan.ts | odporność składu | sezon\|kolejka\|skład | MOŻE | mecz | otwarte (bez objawu) |
| pozostałe (ludzie klubu, personel AI, historia klubu, tożsamość kibiców, statystyki ligowe, umiejętności, indeks imion, rejestr transferów, przełożenia UEFA, styl i rytuał, na czas meczu) | — | pełny klucz / ze stanu / na czas meczu | NIE | — | — |

Poza pamięcią modułów (ten sam cel, inne przyczyny — naprawione w sesji 2): strażnicy wczytania wykonywani też w logice
dnia lub przełomu sezonu (przynależność, trybuny, relacje kibiców, statystyki ligowe, umowy sponsorów, kołnierze, DNA),
wczytanie nie przepisuje historii karier, współdzielone referencje zamienione na kopie, ekrany sponsorów i sprzętu tylko
czytają stan, nowa kariera przechodzi przez kroki wczytania (B5).

## Przegląd 2.1.24: pamięci kluczowane obiektem stanu (s.kluby / s.zawodnicy)

Ten sam rodzaj błędu co `kadryLimity/zgloszenie.ts` (2.1.23): obiekt `s.kluby` / `s.zawodnicy` w grze bez przerwy żyje cały czas
(nowe kluby i osoby, zmiany nazw), a po wczytaniu jest nowy — pamięć kluczowana samym obiektem (albo obiektem i liczbą) jest
w grze bez przerwy przestarzała, a po wczytaniu świeża.

| moduł | pamięć | klucz przed | stan | uwagi |
|---|---|---|---|---|
| kibiceRelacje/transfer.ts | kluby po nazwie | obiekt + `podpisKlubow` | bezpieczne | podpis obejmuje id, nazwę, miasto, województwo, szczebel |
| kibiceRelacje/druzyna.ts | kluby po nazwie | obiekt + `podpisKlubow` | bezpieczne | jw. |
| trybunyKibicow/zgody.ts | kluby po nazwie | obiekt + `podpisKlubow` | bezpieczne | jw. |
| generatorSwiata/fakty.ts | duże miasta (szczeble 1–3) | obiekt + `podpisKlubow` | bezpieczne | jw. |
| futsalPlaza/skladyFP.ts | kadry lig FP | obiekt + sygnatura udziałów + obecność osób | poprawione (sesja 2, latka-2126) | pamięć modułu usunięta: kadra w stanie gry (LigaFP.kadryFP), raz na sezon, podmiana tylko odchodzących — od 2.1.26 skład z dnia meczu (MeczFP.sklady) szedł do zapisu, a pamięć była w grze ciągłej przestarzała (4 kariery: menedżer 9, własny klub 22 różnice; sekcja 320) |
| kadryLimity/zgloszenie.ts | nazwy polskich klubów | sam obiekt | poprawione 2.1.23 | dzień gry + liczba klubów (sekcja 287) |
| urodziny/index.ts | indeks „DD.MM → id” | obiekt + liczba zawodników | poprawione 2.1.24 | + podpis zbioru id (sekcja 288) |
| rezerwy.ts | indeks zespołów (rdzeń nazwy + miasto) | obiekt + sezon/kolejka | poprawione 2.1.24 | + dzień gry i liczba klubów (sekcja 288) |
| generatorRozmow/konferencja.ts | nazwy własne (wielka litera) | sam obiekt, bez unieważnienia | poprawione 2.1.24 | dzień gry + liczby (sekcja 288) |
