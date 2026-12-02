# Generator rozmów — próbki i testy

Silnik wszystkich rozmów w grze: `src/engine/generatorRozmow/`. Ten katalog zawiera narzędzie do przeglądania
jakości (`probka.ts`) i testów unikalności.

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/rozmowy/probka.ts                 # 50 rozmów (Ekstraklasa → B klasa; zawodnicy, sztab, prezes, agent) + 4 konferencje
npx tsx scripts/rozmowy/probka.ts --ile 80        # więcej rozmów
npx tsx scripts/rozmowy/probka.ts --trenerka      # to samo z trenerką (zgodność „pani trener”, „mówiła pani”, „chciałam”)
npx tsx scripts/rozmowy/probka.ts --konferencje 6 # same konferencje prasowe (dziennikarze, nagłówki, dopytania)
npx tsx scripts/rozmowy/probka.ts --ta-sama 200   # 200 rozmów w IDENTYCZNEJ sytuacji + statystyki powtórek
npx tsx scripts/rozmowy/probka.ts --stres 10000   # test nasycenia na 10 000 rozmów
npx tsx scripts/rozmowy/probka.ts --rozmiar       # szacunek przestrzeni kombinacji szablonów
```

Format wydruku: `· narracja sceny`, `NAZWISKO (mowa ciała) 😠emocja: „kwestia”`, `[wchodzi w słowo]` — przerwanie,
`↳ tłumacz/sens` — cudzoziemiec, `opcje:` — odpowiedzi trenera z tonem, `⇒` — bilans skutków rozmowy.

## Architektura (`src/engine/generatorRozmow/`)

| plik | rola |
|---|---|
| `typy.ts` | wspólne typy: rozmówca, osobowość, kwestia (tekst + emocja + gest + pauza + przerwanie + tłumaczenie), opcje, skutki |
| `los.ts` | deterministyczna losowość z ziarna (DNA × data × licznik rozmów) |
| `odmiana.ts` | odmiana przez przypadki: imiona, nazwiska (także obce), kluby („Legii”, „Lechowi”, „z Wisłą”, „GKS-em”), miejscowości („w Krakowie”, „we Wrocławiu”), zdrobnienia i ksywki z szatni; niepewna odmiana → `null` → gramatyka wybiera inny wariant zdania |
| `gramatyka.ts` | rekurencyjna gramatyka: `[a|b]`, `#symbol#`, `{slot}`, `<m:…|…>` (płeć mówiącego), `<a:…|…>` (płeć adresata); pamięć fraz z karą za powtórki |
| `osobowosc.ts` | osobowość z DNA + danych (wiek, OVR na tle kadry, cechy, wychowanek, szczebel, narodowość): temperament, ambicja, lojalność, ego, profesjonalizm, humor, gadatliwość, rejestr, gwara regionu, stałe wtrącenia, sposób zwracania się do trenera |
| `kontekst.ts` | fakty z gry: ostatni mecz (wynik, własna ocena, gole, kartki), najbliższy rywal, derby, tabela/strefa, seria, kontuzja w dniach, miesiące do końca umowy, kluby zainteresowane, pensja, praca i dojazdy amatora, sprawy rodzinne |
| `pamiec.ts` | pamięć w zapisie gry (`s.pamiecRozmow`): wpisy (obietnice, złamane/dotrzymane, pochwały, krytyka, awantury…), sympatia, nastrój szatni, echa w świecie, kształty rozmów; `zapewnijPamiecRozmow` = migracja starych zapisów |
| `styl.ts` | warstwa głosu postaci: wtrącenia, gwara (Śląsk, Podhale, Poznań…), zawahania, maskowane przekleństwa (tylko przy kolegach i w złości), łamana polszczyzna, „pani trener”, rodzaj żeński |
| `emocje.ts` | emocja kwestii → mimika 3D (`twarzModelu.EMOCJE`), walencja, intonacja głosu, etykieta |
| `wspolne.ts` | wspólne klocki gramatyki, rejestry, miejsca rozmów, powitania, small talk, zamknięcia, przerywacze |
| `tematyZawodnik.ts` | 17 tematów rozmów z zawodnikiem (forma, minuty, kontrakt, podwyżka, transfer, kontuzja, kartki, praca…) |
| `tematySztab.ts` | asystent, trener bramkarzy, fizjo, lekarz, przygotowanie motoryczne, skaut, analityk, kierownik drużyny, prezes, agent |
| `silnik.ts` | sesja rozmowy: scena → otwarcie → odpowiedzi → odbiór → eskalacja / dopytanie / wątek poboczny → zamknięcie; skutki i pamięć |
| `konferencja.ts` | konferencje: dziennikarze z charakterem i fikcyjnymi redakcjami, nowe sformułowania pytań, dopytania przy unikach, nagłówki z cytatów |
| `swiatReaguje.ts` | co kolejkę: przecieki do prasy, dryf nastroju szatni, wygaszanie pamięci |

## Gdzie podpięte

* `src/ui/Rozmowa.tsx` — rozmowa z zawodnikiem (z profilu) i z dowolną osobą (`rozmowca`); kolejne kwestie z pauzami,
  mowa ciała, etykieta emocji, przerwania, tłumacz; głos z intonacją; mimika w `Rozmowa3D` (`mina`); „Wysłuchaj — niech sam zacznie”;
  „Zadzwoń do agenta”.
* `src/ui/Sztab.tsx` — przycisk „💬 Rozmowa” przy każdym członku sztabu + prezes, lekarz klubowy, kierownik drużyny.
* `src/engine/konferencje.ts` — pakiety pytań przechodzą przez `ubierzKonferencje` (dziennikarze, nagłówki, dopytania);
  pytanie o wynik generowane; prawdziwe tytuły prasowe zastąpione fikcyjnymi.
* `src/engine/sezon.ts` — `odpowiedzKonferencja`: dopytanie po uniku, nagłówki → wiadomości i prasa; co kolejkę `tydzienRozmow`.
* `src/engine/rozmowy.ts` — rozliczanie obietnic zapisuje się w pamięci i tworzy echo („złamana obietnica”).
* `src/ui/zapis.ts` — migracja `zapewnijPamiecRozmow` (stare zapisy).
* `src/ui/three/glos.ts` — opcja `intonacja` w `mow()`; `Rozmowa3D.tsx` — prop `mina`; `Konferencja.tsx` — dziennikarz, dopytania, nagłówki.

## Nieskończoność i unikalność

* Każda rozmowa ma ziarno: DNA osoby × data gry × licznik wszystkich rozmów — więc kolejne rozmowy z tą samą osobą
  w tej samej sytuacji są inne.
* Gramatyka jest rekurencyjna (symbole w symbolach, opcjonalne człony, ogony z faktami), a fakty z gry (rywale, tabela,
  gole, kontuzje, praca, rodzina) zmieniają się co tydzień — przestrzeń przebiegów nie jest listą do „przewinięcia”.
* Pamięć fraz karze niedawno użyte warianty (globalnie), strażnik kształtu odrzuca rozmowy o takim samym
  „kształcie” (miejsce + powitanie + kto zaczyna + kolejność tematów + echa + zamknięcie) jak niedawne u tej osoby i globalnie,
  a otwarcia zbyt podobne trigramowo (Jaccard) do niedawnych są generowane ponownie (do 8 prób).
* `--rozmiar`: sama przestrzeń szablonów (bez faktów, wątków pobocznych i stylu osoby) to rząd **10²⁰** przebiegów;
  pojedynczy temat „Za mało minut” ≈ 10⁹ kombinacji treści × ~10³ scen × ~10³ powitań × ~10³ zamknięć.
* `--stres 10000` raportuje: unikalne otwarcia, identyczne otwarcia z rzędu, prawie-duplikaty, unikalne całe rozmowy,
  unikalne dłuższe kwestie, unikalne zdania, distinct-n i **krzywę nasycenia** (odsetek nowych zdań w kolejnych paczkach —
  nie spada do zera, bo świat gry się zmienia).

## Zasady treści

Bez treści rasistowskich, antysemickich, homofobicznych i politycznych. Przekleństwa wyłącznie maskowane (`k***a`)
i tylko w szatni/autokarze/przy kolegach, przy złości i wybuchowym charakterze. Wyłącznie fikcyjne redakcje i marki.
