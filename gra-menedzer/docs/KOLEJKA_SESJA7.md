# Kolejka sesji 7 — punkty WSTRZYMANE (decyzja gracza 23/24.12.2026)

Nic nie jest skasowane: kod i zrzuty zostają na gałęzi `claude/sesja7-oprawa` (szczegóły każdego punktu: `scripts/regresja/RAPORT_SESJA7.md`).
Grafikę meczu, stadiony, murawę, fizykę, animacje, kamery oraz dźwięk, komentarz, dialogi, głosy, spikera i muzykę przejmuje inny program.
Niedokończonych zmian (WIP) w chwili wstrzymania: brak — drzewo czyste, wszystko wypchnięte (`docs/wip/` niepotrzebne).

## A. Scena 3D stadionu i oprawa w 3D — wstrzymane

| Punkt | Stan | Ostatni commit / miejsce | Co zostało |
|---|---|---|---|
| #75 trybuny 4K (krzesełka, dach, mozaika, „mipmapa”) | cz. 1 gotowa, cz. 2 robocza | RAPORT: „Trybuny, część 2 (stan roboczy)” | dokończyć cz. 2 (nie zgłoszona do oceny) |
| #75 bandy LED po golu wg zasad oprawy | cz. 1 gotowa | RAPORT: „#75 (cz. 1)” | dalsze rozgrywki, animacje LED |
| G7.9 listwy LED na balustradach | luka źródłowa — nie zrobione | RAPORT: „G7.9” | potrzebne źródło (zdjęcia/regulamin) |
| G7.15 stadion w tle menu | cz. 1–2 gotowe | RAPORT: „G7.15” | — |
| G7.19 otoczenie boiska (sprzęt realizacji TV) | cz. 1 gotowa | RAPORT: „Otoczenie boiska (G7.19, cz. 1)” | cz. 2 |
| Punkt 6 (Poly Haven CC0: HDRI, beton, blacha) | cz. 1–2 gotowe | RAPORT: „Punkt 6” | dalsze materiały |
| Punkt 7 nocny tłum, światło jupiterów | cz. 1 gotowa | RAPORT: „Nocny tłum” | cz. 2 |
| Punkt 14 wypiekane światło nieba trybun | gotowe | RAPORT: „Punkt 14” | — |
| Punkt 17 pogoda / pory roku w nowej scenie | cz. 1–2 gotowe | RAPORT: „Punkt 17” | — |
| Punkt 18 smugi jupiterów | gotowe | RAPORT: „Punkt 18” | — |
| Punkt 29 źdźbła 3D, 30 ślady meczu, 45 tłum reaguje | gotowe | RAPORT | — |
| Murawa: kalibracja, pasy koszenia, tania murawa, śnieg (uSnieg/uSzron, zaspy) | gotowe | 0f0d3e285 i RAPORT „Murawa…” | uwaga sesji 4: koszenie w kręgi u Rakowa (przekazane) |
| Tablica wyników 3D 1024×512 | gotowe | cbccb7585, a90625a06 | — |
| #74 most oprawy TV w 3D (`ui/transmisja/most3d.tsx`), plansze, belki, flagi kadr | gotowe; podpięte przez sesję 4 (9e10e71c7) i sesję 3 (488ba265e) | 807952951, fbc1e2c7a, 59bfdea31 | EURO 2028 na polskim stadionie (uwaga dla sesji 4) |
| Lokalny harness zrzutów 3D (worktree sesji 4) | tylko lokalnie, nie w repo | — | przy wznowieniu: odtworzyć z `scripts/mecz3d/` |

## B. Dźwięk, głosy, spiker, dialogi, muzyka — wstrzymane (do przejęcia)

| Punkt | Stan | Commit | Testy |
|---|---|---|---|
| Akustyka hali / plaży, pogłos obiektu, spiker i komentator w pogłosie | gotowe | 11551b8b2, 12d7940ca, ff0230731 | tester dźwięku OK |
| Spiker przez nagłośnienie obiektu (barwa wg szczebla, echo z geometrii, megafon) | gotowe | 177ea8d8d | `scripts/glosy/spiker_obiekty.ts` ✓ |
| Hak `naglosnienie` dla spikera hali i plaży | gotowe — podpięte w 2.1.23 (spikerObiektuFP → spikerFP → powiedzSpiker; pogłos z dzwiekFP); 2.1.24: obiektZPoglosu wspólne dla silnika i testu | bf53f6405, e9ba7b31e | `scripts/glosy/spiker_fp_naglosnienie.ts` ✓ |
| Unikalne głosy nowych osób (spikerzy hali i plaży, trenerzy tymczasowi, prawdziwi prezesi, goście życia klubu) | gotowe — bez zmian u źródła (każda grupa ma własne DNA) | — | `scripts/glosy/unikalnosc_nowe_osoby.ts` ✓ |
| Unikalność głosów (rozsuwanie po DNA, Rozmowa/Konferencja z DNA) | gotowe | 415afe6fe | `scripts/glosy/unikalnosc10.ts` ✓ |
| Zwiad TTS (licencje Piper / RHVoice / Coqui) | gotowe, decyzja: zostają 3 głosy Piper | a8d3a5a90 | — |
| Muzyka: 50 utworów (FluidSynth + FluidR3_GM, −16 LUFS) | gotowe | 6588d992b, 46104c2a5 | — |
| Dialogi: idiolekt i pamięć fraz z DNA, repertuar spikera, warianty; audyt 10 sezonów | gotowe (do przejęcia) | 9b33e0378 | parytet 17/18 OK, latka201 ✓, `scripts/dialogi/dialogi10.ts` |
| Dialogi — nie ruszone: stałe opcje odpowiedzi trenera (engine/konferencje.ts), wspólne frazy zawodników (~220) | gotowe w 2.1.24 (warianty z DNA) | — | pomiar: RAPORT „Unikalność dialogów” |

## C. Zakres sesji 7 od 24.12 — dane i aktualizacja świata

Aktualizacja świata (rocznik, paczki 2026/27 i 2027/28), transfery w sezonie, luki danych (osobno), zgodność ze starszymi karierami; hale sportowe OSM dla futsalu (luka danych dla sesji 3).

## D. Audyt próśb gracza (koordynator, 24.12 wieczór) — z wersjami

Zasada gracza (nadrzędna): nie budujemy na nowo tego, co już jest — najpierw gotowy moduł i PODŁĄCZENIE; nowe zastępuje stare dopiero, gdy ma wszystko, co stare.

| Punkt | Wersja | Stan / skąd brać |
|---|---|---|
| Spiker w nowej scenie MeczGrany3D w pełnym zakresie S1–S8 (składy, zmiany, race, zadymy + napisy) — ten sam moduł co w starej Mecz3D.tsx | 2.1.24 (pierwszeństwo) | czeka na hak „otoczenie” sesji 4 |
| Ludzie wokół boiska w MeczGrany3D: ławki z rezerwowymi i trenerami, stewardzi, policja, fotoreporterzy, podający piłki — z Mecz3D.tsx | 2.1.24 | jw.; budżet telefonu: instancje, najniższy LOD, mniej na słabym profilu |
| Flagi kibiców z napisami, oprawy, race, rytuały — z Mecz3D.tsx | 2.1.24 | jw.; zrzuty z kamery TV w dzień i w nocy |
| Plansza „zawodnik meczu” (WarstwaPlanszTV) — gotowa, nikt jej nie wołał | 2.1.24 | podłączona: po „KONIEC MECZU”, wg profilu oprawy (kp.zawodnikMeczu) |
| Karty składu nad murawą i porównanie zawodników przed meczem | 26.12 | razem z tunelem i wyjściem drużyn (sesja 3) |
| Wywiad po meczu, przelot nad miastem | 2.2.0 | — |
| Osobne osoby z DNA dla służb, maskotki, podających, VIP; charakter stewardów i policji wpływający na grę | 2.2.x | — |
| Komentarz głosowy: tylko 3 głosy bazowe, domyślnie wyłączony — propozycja większej różnorodności bez płatnych usług | propozycja do 2.1.24 | wolne licencje (zwiad a8d3a5a90); każda osoba nadal z jednym własnym głosem |
| Ucięte i brakujące napisy (mecz 3D, oprawa TV) | 2.1.24 | gotowe: NapisDopasowany, scripts/oprawa-tv/ucinki.mjs (0 ucięć) |
| 220 wspólnych kwestii zawodników → idiolekty z DNA | 2.1.24 | gotowe: 192 frazy z wariantami `[@a|b]` (gramatyka.ts), pary osób z identycznym zdaniem 1941 → 630 (dialogi10) |
| Spiker hali i plaży (nagłośnienie) + unikalne głosy nowych osób | 2.1.24 | gotowe: testy spiker_fp_naglosnienie, unikalnosc_nowe_osoby |
| Nazwa stadionu na czołowej krawędzi dachu (Gdynia i inne) | 2.1.24 | po spikerze i otoczeniu |
| Mozaika krzesełek Gdyni (powrót) | 2.1.24 | gdy z daleka średni kolor sektora = dawny (uśredniać gotowy kolor sektora) |
| G45 trybuny i osoby z bliska: brzeg kamizelki poszarpany, skóra spod czapki, ręce bez dłoni, kanciaści kibice w 1. rzędach i strzępy, odłamki przy murku, nocą trybuny prawie czarne | 2.2.0 (po resecie) | najpierw przyczyna (LOD, wycinanie alfa, przenikanie siatek). Noc: S4 — mnożniki NOC_TV w MeczGrany3D (misa/krzesła 0,28, tłum 0,25, tłumKoniec 0,55; brak odbicia murawy na trybuny), S7 — materiał kibiców (emisja/albedo); wspólny pomiar L trybun nocą |
| Zrzuty sceny z kompletem widzów | przy G45 | bez zmiany silnika: harness sceny S4 (scripts/mecz3d/harness.tsx) — `widzowie=N` w haszu → prop widzowie MeczGrany3D; w mecz7.mjs N = pojemność stadionu z danych klubu |
| G46 napis z krzesełek (POZNAŃ i inne stadiony) | 2.4.0 | dane stadionu nie mają napisu ani mechanizmu (mozaika = losowe kolory; MOZAIKA_GDYNI wyłączona w 2.1.23 — brunatne sektory z kamery TV) |
| G41 opaska 3D: krawędzie opaski poszarpane i falujące, ząbkowane granice pasów tła (Lech, Polska z bliska) → gładka prosta taśma; herb w tle w 3D dużo słabszy niż na płaskim arkuszu (Lech prawie nieczytelny) → wzmocnić z bliska | po resecie (~21:30 PL), 2.1.27 | kadra towarzyska bez znaku wodnego i znaku rozgrywek (tabela przepisów zostaje do decyzji gracza); wpięcie hali/plaży przekazane S4 |
| G41 opaska — wykonanie „z wysokiej półki” (gracz zaakceptował układ, chce ładniej i profesjonalniej; układ bez zmian): (1) gładkie krawędzie taśmy i pasów w 3D, cienka lamówka w barwie klubu, równe przeszycie; (2) „C” z własnego sportowego kroju, cienka równa obwódka, lekka wypukłość nadruku; (3) „C” i znak tej samej wysokości optycznej, jedna oś, równy odstęp, wyśrodkowane na zewnętrznej stronie ręki, nic nieucięte; (4) herb w tle wyraźny, spokojny, w 3D jak na płasko; eleganckie przejścia barw (cieńsze pasy akcentu / wzór z koszulki), bez trzech grubych pasów; (5) elastyczna dzianina z subtelnym splotem i lekkim połyskiem, naturalne ułożenie, miękki cień pod krawędzią, estetyczny rzep; (6) ostre z bliska, czytelne z kamery TV, lżejsze na słabym telefonie | po resecie (~21:30 PL), 2.1.27, 1 agent | najpierw 2–3 warianty wykończenia dla Lecha, Cracovii i Polski (3D z bliska i z boku) do wyboru gracza, potem wszystkie kluby; UEFA/FIFA wg tabeli; własny projekt (bez cudzych marek) |
| G62 (piłka 11-osobowa, priorytet nadrzędny gracza: dane, herby i stroje prawdziwe i niepomieszane) — pełny przegląd klubów i kadr: czy herb, barwy i stroje należą do właściwego klubu (pomylone: podobne nazwy, rezerwy, klub z innego miasta), gdzie rysunek zastępczy, gdzie dane modelowe | po resecie; 2.1.27 (Ekstraklasa–III liga i kadry), 2.2.0 (IV liga i niżej) | tabela zgodne / pomylone / brakujące; poprawki przez istniejące moduły i audyty herbów i barw; kluby gracza i fikcyjne kluby najniższej klasy zostają; od III ligi do klasy C SKŁADÓW zawodników nie ruszamy (jak dawno ustalono) — oryginalne mają być nazwa, herb, barwy, stroje, adres, stadion, rozgrywki; futsal i plaża (kluby) — S3 (G61); ŹRÓDŁA G60/G62 (gracz: „cały internet”): federacje, ligi, strony klubów → strony miast, prasa, serwisy statystyczne, Wikipedia/Wikidata/Commons, archiwum internetu, inne języki; spoza oficjalnego — dwa niezależne zgodne źródła, inaczej luka z dopiskiem; bez omijania blokad/logowania/captcha/403/429/limitów, bez FB/IG/Google, źródeł nie w grze. ZASADA G60/G62: nic nie zmyślamy — brak herbu/stroju/danej → stała lista luk (drużyna, pole, sprawdzone źródła, data), ponawiane przy każdej łatce do 100%; do tego czasu neutralne pole (skrót na tle w prawdziwych barwach), nie wymyślony herb; po każdej łatce: ile luk ubyło i ile zostało (nie dotyczy klubu gracza i fikcyjnych nowych klubów najniższej klasy). WARUNEK G60/G62: herby, stroje i dane identyczne we wszystkich 4 karierach (menedżer, własny klub, zawodnik, hala/plaża), jedno wspólne źródło, bez kopii w ekranach; stały test porównuje tę samą kadrę i klub w każdej karierze, także w starej wczytanej z zapisu; G60 herby kadr — w toku (2.1.26) |
| Komentator (zgłoszenie z 2.1.26, Lech – Jagiellonia, słońce): „Dobry wieczór!” w dzień → powitanie wg godziny; „Pierwszy gwizdek!” przed powitaniem → najpierw powitanie; dwa duże pasy napisów zasłaniają środek boiska na telefonie poziomo → mniejsze, poza kołem środkowym i przyciskami | 2.1.27 | wszystkie dyscypliny i 4 kariery; osobny commit (agent w toku) |
| Wzorzec sceny 26.12 z nagrań gracza (wieczór, Poznań) — tabela „cel / u nas / różnica”. MURAWA NOCĄ: baza #5D7F18, jasny pas #65851E, ciemny #5C7F0D (różnica 5–7%), pasy 5–6 m z miękkim brzegiem, daleko chłodniej #56731F, bez ciemnych rogów, oliwkowa (nie neonowa), zużycie w polu bramkowym. ŚWIATŁO: trybuny 2–3× ciemniejsze od murawy (L 50–80 vs 110), dach prawie czarny #1E2126–#262B2F, lampy w skupiskach z poświatą 5–7% szer. kadru, lekka mgiełka (uzgodnić z S4). TŁUM: 60% granat/czerń, 25% biel/szary, 10% błękit, 5% inne; grupy i dziury po 2–8 krzesełek, 65–75% zajętych z bliska, różna wysokość głów; ~25% spokojnych, reakcje z opóźnieniem 0–0,6 s, 4–5 póz. BANDY: LED ~2× jaśniejsze od murawy; po golu gospodarzy fala na bandach ~1 s, 4 dysze za bramką po 1–1,5 s na 2–3 s (2,5–4 m); płótna w dwóch rzędach za bramką (własne napisy). BELKA: 5–26% szer., wys. 4,3%, 8% od góry; po golu ~4 s animacji. DŹWIĘK: narastanie 3–4 s przed strzałem, gol +8–11 dB w 1–2 s, opadanie 10–15 s | 2.1.27: murawa, światło i jasność trybun (jeśli przejdą porównanie i pomiar pamięci); reszta 2.2.0 / 2.4.0 | po opasce 1:1; światło z S4 |
