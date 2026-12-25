# Komentarz meczu 3D — duet komentatorów

Moduł komentarza meczu granego (napisy i głos): duet sprawozdawca + ekspert, profile transmisji, pula ~400 komentatorów świata,
pamięć, kariery, przydział do meczów i słownik zdań. Wszystko deterministyczne (bez zegara), jeden kod dla 4 karier.

## KROK 0 — organ i źródło (źródeł nie pokazujemy w grze)

Zasada planu: wszystko, co komentator mówi o przepisach i rozgrywkach, ma organ i źródło. Brak źródła → nie robimy tej rzeczy
albo mówimy neutralnie. Liczby tylko z silnika gry albo ze źródła.

| Punkt | Co mówimy / robimy | Organ | Źródło | Uwagi |
|---|---|---|---|---|
| K5 | Przydział najlepszych duetów na kadrę, UEFA, derby i hity | — (decyzja redakcyjna transmisji, nie przepis) | brak przepisu | Zdania neutralne: tylko to, co wynika z kryterium. Derby — z danych gry (ta sama flaga co oprawa 3D). Hit — z tabeli silnika (`tabelaLigi`): obie drużyny w czołówce (4 z 16–18) po ≥ 5 kolejkach. Bez liczb i bez „meczu sezonu”. |
| K5 | Stały duet lokalny klubu (klasy A–C) | — | brak przepisu | Decyzja planu (sekcja 4). |
| K6 | Odmiana nazw klubów i osób | — | wspólny moduł gry `engine/odmiana` (reguły polszczyzny) | Nowe zdania K6 nie stawiają nazwy klubu jako podmiotu (liczba mnoga typu „Błękitni”) — tylko dopełniacz, narzędnik, „z/ze”. |
| K6 | Zdania o akcjach, golach, kartkach, stałych fragmentach | — | — | Zdania opisowe i oceniające, bez twierdzeń o przepisach i bez liczb. |
| K2 | „Gole na wyjeździe nie liczą się podwójnie od 2021/22” | UEFA | decyzja Komitetu Wykonawczego UEFA z 24.06.2021 (zniesienie zasady bramek na wyjeździe od sezonu 2021/22) | `cisza_uefa` |
| K2 | Futsal: czas zatrzymywany; od 6. faulu akumulowanego w połowie — rzut z 10 m; 4 sekundy na wznowienie | FIFA | Futsal Laws of the Game (Przepis 7 — czas gry; Przepis 13 — faule akumulowane i drugi punkt karny 10 m; Przepisy 15–17 — 4 sekundy) | `cisza_futsal` |
| K2 | Plaża: bez remisów; dogrywka 3 minuty, potem rzuty karne | FIFA / BSWW | Beach Soccer Laws of the Game (Przepis 10 — rozstrzygnięcie meczu) | `cisza_plaza` |
| 1.8 | Dogrywka 2 × 15 minut („trzydzieści minut”) | IFAB | Przepisy Gry, Przepis 7 i „Procedury wyłonienia zwycięzcy” | `dogrywka` |
| 1.8 | Kartki dla osób funkcyjnych (ławka, sztab) | IFAB | Przepisy Gry, Przepis 12 (osoby funkcyjne zespołu) | `kartkaSztab` |
| 1.8 | Czerwona kartka — zawodnik opuszcza boisko | IFAB | Przepisy Gry, Przepis 12 | `czerwona` |
| 1.8, K6 | Spalony (wznowienie rzutem wolnym); rzut karny z 11 m | IFAB | Przepisy Gry, Przepisy 11 i 14 | `spalony`, `spalonyBezLiniowych`, `golKarny`, `eGolKarny` |
| K7 | Kontekst z danych gry: miejsce w tabeli, lider, ostatnie miejsce, forma (5 meczów), serie, wynik pierwszego meczu w sezonie, nabytki sezonu, bilans piłkarza gracza, ustawienie i plan gry menedżera | — (dane gry, nie przepis) | silnik: `tabelaLigi`, wyniki ligi przed bieżącą kolejką, rejestr transferów, statystyki zawodnika, taktyka | `duet/kontekst.ts` (`faktyMeczu`), kategorie `k…`; liczby tylko z pól silnika; „strefy spadkowej” nie nazywamy (zależy od regulaminu ligi) |
| K8 | Spalony: bliżej bramki niż piłka i przedostatni rywal, na połowie rywala; rzut wolny pośredni | IFAB | Przepisy Gry, Przepis 11 | `ePrzepisSpalony` |
| K8 | Mur 9,15 m; przy murze z 3+ zawodników atakujący co najmniej 1 m od muru | IFAB | Przepisy Gry, Przepis 13 | `ePrzepisMur` |
| K8 | Bramka bezpośrednio z rzutu rożnego; bez spalonego bezpośrednio z rożnego | IFAB | Przepisy Gry, Przepisy 17 i 11 | `ePrzepisRozny` |
| K8 | Z autu nie ma bramki bezpośrednio; bez spalonego bezpośrednio z autu | IFAB | Przepisy Gry, Przepisy 15 i 11 | `ePrzepisAut` |
| K8 | Bramkarz przy karnym na linii (część stopy) do chwili kopnięcia | IFAB | Przepisy Gry, Przepis 14 | `ePrzepisKarny` |
| K8 | Druga żółta w meczu = czerwona | IFAB | Przepisy Gry, Przepis 12 | `eDrugaZolta` |
| K8 | VAR sprawdza bramkę | IFAB / PZPN | Przepisy Gry — Protokół VAR; VAR w Ekstraklasie — Kolegium Sędziów PZPN | `eVar`; w grze tylko liga na szczeblu 1 (niższych lig i pucharów nie zakładamy — brak źródła w danych gry) |
| K8 | Akumulacja żółtych kartek (pauzy) w lidze: 4. i 8. napomnienie — 1 mecz, 12. i kolejne co 4. — 2 mecze; od IV ligi w dół wg wojewódzkiego ZPN | PZPN | Regulamin Dyscyplinarny PZPN (styczeń 2026), art. 58 § 1 (engine/generatorDyscypliny/przepisy: `PAUZA_ZA_NAPOMNIENIA`, `bezPauzyZaZolte`) | `kPauzaZolte`, `kZolteKrawedz` — liczba z ewidencji silnika (`przepisyPzpn/kartki: skutekZoltejLigowej`, z.kartki sprzed meczu), tylko mecz ligowy ligi gracza; puchar, UEFA, kadra, sparing, młodzież, hala i plaża — NIE mówimy (inne ewidencje), klasa bez pauz za żółte — NIE mówimy o pauzie |
| K9 | Runda pucharu, finał, dwumecz (wynik 1. meczu, stan dwumeczu) | — (dane gry) | silnik: `meczNaZywo` puchar.nazwa / remis / bilans | `pRunda`, `pFinal`, `pDwumecz…`; bez reguły bramek na wyjeździe (zniesiona — `cisza_uefa`) |
| K9 | Superpuchar Polski: mistrz kontra zdobywca PP; przy remisie od razu karne | PZPN | uchwały Zarządu PZPN V/81 (2017), VII/92 (16.07.2026) — `engine/przepisyPzpn/rejestr` | `pSuperpuchar` |
| K9 | VAR w meczu: Ekstraklasa, I liga, PP od 1/32 i Superpuchar | PZPN | Konwencja Sędziowska PZPN, zał. 6 — `generatorSedziow/zasady: skladObsady` | `eVar`; UEFA i kadra — bez twierdzeń o VAR (brak źródła w danych gry) |
| K9 | Słownik wymowy obcych nazwisk (tylko głos, napis w oryginale) | — | reguły czytania wg języka kraju zawodnika (przybliżenie fonetyczne, nie fakt) | `wymowa.ts` |
| K10 | Studio: statystyki w przerwie i po meczu (strzały, celne, rożne), bohater (≥ 2 gole albo jedyny gol), kluczowy moment (gol, od którego zwycięzca prowadził do końca) | — (dane gry) | zdarzenia silnika 3D policzone w tym meczu (`odcinek`, `gol`, `kartka`) | `sStudio…`, `eBohater…`, `eKluczowyMoment`; tylko profile z oprawą „studio” (liga zawodowa, PP krajowy, UEFA, kadra) |
| K11 | Głos etap A: najlepszy polski głos urządzenia; komentatorka — głos kobiecy, komentator — męski (gdy tej samej jakości); analiza i studio wolniej, akcje i gol szybciej; krótka pauza przy zmianie mówiącego | — | Web Speech API (głosy systemowe urządzenia); bez danych faktograficznych | `wyborGlosu.ts: glosDlaOsoby, SPOKOJNE` |
| K12 | Głos etap B: komentarz pobranymi głosami gry offline; słaby telefon — głosem neuronowym tylko ważne kwestie, bardzo wolny — głos systemowy; modele rozgrzewane przed meczem | Licencje modeli | polskie modele Piper „darkman”/„gosia” (MIT; zbiór nagrań CC BY 4.0; „darkman” CC0), onnxruntime-web (MIT) — `src/ui/glosy/licencje.ts`; int8 + gzip, Cache Storage | `etapGlosuB.ts` |
| K13 | Emocje w rytm trybun: wybuch gospodarzy, pomruk zawodu po golu gości, gwizdy na przerwę — tylko gdy ten krok jest w scenariuszu dźwięku | — (dane gry) | zdarzenia silnika 3D → `dzwiek/przestrzen/reakcje` (ten sam scenariusz co dźwięk meczu, `dzwiek/most3d`) | `trybuny.ts`, `tWybuch…`, `tZawod`, `tGwizdy`; pełna synchronizacja z animacją trybun 3D — po nowym silniku meczu (Mecz3D nietknięty) |
| K14 | Futsal: faule akumulowane na połowę — ostrzeżenie przy 5., od 6. rzut wolny z 10 m bez muru; 4 sekundy; zatrzymywany czas | FIFA | Futsal Laws of the Game 2025/26, Przepisy 1, 7, 13–17 (digitalhub.fifa.com) | `fFaul5`, `fFaul6`, `cisza_futsal`; licznik z zdarzeń „faul” (strona = faulowany) |
| K14 | Plaża: remis po czasie gry — dogrywka do 3 min, potem rzuty karne (po 5, dalej do rozstrzygnięcia); 3 × 12 min | FIFA / BSWW | Beach Soccer Laws of the Game 2025/26, Przepis 10; BSWW „Laws of the game” (beachsoccer.com) | `plRemis`, `cisza_plaza`; bez „remisu” na koniec — wynik po dogrywce z silnika |
| 2.1.23 | Futsal: przerwa na żądanie — jedna 1-minutowa w każdej połowie (wpis relacji meczu hali, `Komentator.czasNaZadanie`) | FIFA | Futsal Laws of the Game 2025/26, Przepis 7 | `fTimeout`, `eTimeout` (opinia) |
| 2.1.23 | Futsal: po czerwonej kartce osłabienie 2 min albo do straconego gola; plaża: uzupełnienie po 2 min | FIFA / BSWW | Futsal Laws 2025/26, Przepis 3; Beach Soccer Laws 2024/25, Przepisy 3 i 12 | `fOslabienie`, `plOslabienie` (zamiast `eCzerwona` w hali i na plaży) |
| 2.1.23 | Plaża: 3 tercje po 12 min — koniec i start tercji zamiast „połowy”, bez dogrywki 2 × 15 i bez typu 1X2 z przerwy | FIFA / BSWW | Beach Soccer Laws 2024/25, Przepis 7 | `plKoniecTercji`, `plTercja`, `ePlTercja`, `ePlPrzewaga` (`polowa` zdarzenia minuty = numer tercji) |
| 2.1.23 | Hala i plaża w scenie 3D: komentarz meczu drużyn spoza klubów świata — `NapisyKomentarza` z `wlasny` (kontekst z `ui/futsalPlaza/transmisjaFP`); futsal: faule akumulowane z silnika hali (`fauleZZewnatrz`, `Komentator.fauleAkumulowane` — ten sam licznik co belka TV) | — | — | 11 × 11 bez zmian |
| Kadra | Rozgrywki i faza meczu (Liga Narodów, eliminacje, baraże, turniej finałowy, towarzyski, kadry młodzieżowe), tabela grupy przed meczem, ranking FIFA, debiutanci i jubileusze (10., 25., 50.…) — po pojawieniu się na boisku, kapitan ostatniego meczu, nowi na zgrupowaniu, dwumecz baraży | — (dane gry) | `generatorReprezentacji` (mecze, rozgrywki, tabelaGrupy, z.kadry / czapki, kapitan, ranking) | `duet/kadra.ts`, `kKadra…`, `kDebiut`, `kJubileusz`, `kKapitan` |
| Kadra | Stawka grupy: Liga Narodów (awans, baraże, spadek), eliminacje EURO (zwycięzcy grup + 8 najlepszych drugich, baraże) — z zasad rozgrywek w grze | UEFA | Regulations of the UEFA Nations League 2026/27 (art. 16); Regulations of the UEFA European Football Championship 2026–28 (art. 16, 23) — documents.uefa.com; zgodne z `generatorReprezentacji/etapy` ZASADY_LN, ZASADY_EURO | `kKadraStawka` |

Lista w kodzie: `zrodla.ts` (ZRODLA_ZDAN). Kontrola: `scripts/komentarz3d/tester-zdania.ts` (zdanie z twierdzeniem o przepisie w kategorii bez źródła = czerwony), `scripts/komentarz3d/tester-pula.ts`
i sekcja 73 `scripts/parytet-trybow/tester.ts`.

## Unikalność osób (wymóg gracza: 100%)

- W puli: imię z nazwiskiem, DNA, słownik (powiedzonka + porównanie), brzmienie głosu i charakter (8 cech) — N/N.
- Względem świata: wymyślony komentator nie nosi imienia i nazwiska ani DNA żadnej osoby świata w chwili, gdy powstaje
  (zawodnicy, trenerzy klubów, trener gracza, ludzie świata, źródła zarejestrowane przez `zarejestrujOsobySwiata`).
- Spikerzy (S1–S8, `src/engine/spiker/`, inna gałąź): przy scaleniu moduł spikera rejestruje swoje osoby:
  `zarejestrujOsobySwiata((s) => osobySpikerow(s))` — wtedy komentator nie powtórzy imienia i nazwiska ani DNA spikera,
  a tester-pula i parytet 73 liczą ich w „osobach świata”.
- Generatory zawodników (inny moduł) nie znają komentatorów, więc zawodnik wygenerowany później może dostać imię i nazwisko
  komentatora. Naprawa po stronie generatorów: zajęte imiona komentatorów w barierze imienników (`engine/osobyGenerowane/bariera`).
