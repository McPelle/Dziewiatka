# Audyt szkolenia, akademii i sztabu — 2.1.20 (sesja 5)

Stan na 24.12.2026, gałąź `claude/sesja5-postac` po scaleniu `claude/zrodla-gry` (2.1.18). Ziarno 2026, ścieżka Kraków I.
Skrypty: `scripts/audyt-szkolenia/{sezony10,akademia,sztab}.ts` (uruchamiać pod `flock`, sezony10 ok. 25 min).

## 1. Trening i rozwój — 10 sezonów całego świata (`sezony10.ts`)

Pomiar: rok zawodnika to sezon plus przełom (`nowySezon`: starzenie, wiek +1). Porównywani są ci sami zawodnicy na starcie
i po roku. Wynik: 22 829 zawodniko-sezonów.

| kontrola | wynik | szczegóły |
|---|---|---|
| A1 katalog treningu = karta zawodnika | ✓ | 58 celów: 57 umiejętności z karty i podatność; brak luk i nadmiarów |
| A2 trening 1:1 | ✓ | `rozwinCel(k)` zmienia tylko umiejętność k, dla wszystkich 57 |
| B zakres | ✓ | 0 wartości poza 1–99 (słabsza noga 1–5), OVR i potencjał 1–100, przez 10 sezonów |
| C1 rozwój młodych | ✓ | 16–21: +2,76 / rok; 22–25: +0,91 |
| C2 szczyt 26–30 | ✓ | +0,17 / rok |
| C3 spadek od 31 | ✓ | 31–33: −0,47; 34+: −0,52 |
| D sufit potencjału | ✓ | 0 przypadków OVR > potencjał (+0,5) |

Poprawki: nie były potrzebne. Uwaga: spadek 34+ (−0,52) jest tylko trochę mocniejszy niż w wieku 31–33 (−0,47).
W realiach starsi zawodnicy tracą szybciej (szybkość, wytrzymałość). To kandydat do kalibracji, nie błąd.

## 2. Akademia (`akademia.ts`, 3 sezony, klub III ligi)

| kontrola | wynik | szczegóły |
|---|---|---|
| E1 przyrost co sezon, limit 30 | ✓ | nabór 6 / 6 / 3, skład 17 → 15 → 11 |
| E2 kategorie PZPN | ✓ | junior starszy A (U-19) ≤ 19 l., młodszy B (U-17) ≤ 17 l.; nikt ponad wiek juniora |
| E3 zwolnieni znikają | ✓ | `zwolnijJuniora` usuwa ze świata; absolwenci bez kontraktu bez wiszących wpisów |
| E4 ekwiwalent za wyszkolenie | ✓ | uchwała PZPN V/88 (t.j. 29.04.2021): 7 przypadków, np. 21 l. → Ekstraklasa 111 000 zł |

Uwagi:
- Akademia gracza, który nie podejmuje decyzji, się kurczy: odchodzi więcej osób, niż przychodzi w naborze. To trend
  do obejrzenia przy balansie naboru (`juniorzy.ts`: `naborUlicy`, `akademia/mnoznikNaboru`), nie błąd reguł.
- PZPN zmienił uchwałę statusową uchwałą III/42 z 31.03.2025 (od 1.07.2025), a uchwała VII/104 z 30.07.2024
  (łączenie piłki nożnej i futsalu) mówi, że ekwiwalent za okres łączenia należy się tylko klubowi macierzystemu. Tabeli kwot
  po zmianach nie odczytano. VII/104 dotyczy hali (sesja 3).
- Ekwiwalent i SMS porównane z przepisem (24.12.2026): `src/engine/ekwiwalentSms.README.md`, tester
  `scripts/audyt-szkolenia/ekwiwalentSms.ts` (11/11 ✓). Zał. 2A K-PZPN 2026/27 powtarza stawki V/88. Poprawki:
  brak ekwiwalentu po 12 miesiącach od wygaśnięcia umowy (art. 2 ust. 2d), rezerwy płacą wg mnożnika klubu głównego
  (art. 2 ust. 4), wzór przyjmuje okres szkolenia w ostatnim klubie (`wiekOd`), nabór do SMS wg prób sprawności
  (Prawo oświatowe art. 137), internat ucznia SMS z § 15 rozporządzenia MEN.

## 3. Sztab — licencje trenera (`sztab.ts`)

| kontrola | wynik | szczegóły |
|---|---|---|
| L1 licencja wg szczebla | ✓ | Ekstraklasa i I liga UEFA Pro, II i III liga A, IV liga, V liga i okręgówka B, klasy A–C C; monotonicznie |
| L2 I liga P.21 | ✓ | komunikat z terminem 10 dni, w terminie bez kary, po terminie 12 000 zł za mecz |
| L3 figurant | ✓ | asystent z licencją wpisany jako trener — bez kary |
| L4 niższe ligi | ✓ | bez prawa zapisu na kurs — prowadzenie warunkowe z komunikatem; z prawem zapisu — kara co 4. kolejkę |

Luka źródłowa: podręczniki licencyjne Ekstraklasy 2026/27 i II ligi 2025/26 („i następne”) są na pzpn.pl, ale serwer
zwraca 403 automatycznym pobraniom. Wartości dla Ekstraklasy, II i III ligi zostają według uchwał przytoczonych w
`licencje.ts`. Do sprawdzenia ręcznie (kryteria P.08/P.09): czy II i III liga wymagają UEFA A od pierwszego trenera i jaki
jest wymóg dla asystenta i trenerów juniorów.

## Dla sesji 3 (hala, plaża) — wspólne funkcje 11 × 11

- jednostka treningu i rozwój: `engine/generatorTreningu/katalogUm.ts` (`KATALOG`, `rozwinCel`, `fokusDotyczy`),
  `engine/trening.ts` (`treningGracza`, `mnoznikFokus`), `engine/generatorTreningu/indywidualne.ts` (`ustawPlanIndywidualny`, `indywidualneDnia`);
- licencje sztabu: `engine/licencje.ts` (`wymaganaLicencja`, `tydzienLicencji`), `engine/uprawnieniaTrenera.ts` (`wystarcza`, `terminP21`);
- akademia i juniorzy: `engine/juniorzy.ts` (`naborUlicy`, `rozwojJuniorow`, `juniorzyNowySezon`, `zwolnijJuniora`, `eligibleJun`),
  `engine/akademia/umowy.ts` (`podpiszUmoweSzkoleniowa`, `podpiszPierwszyKontrakt`), ekwiwalent `engine/sezon.ts: ekwiwalentKlubu` (wzór `ekwiwalentPZPN`).

## Decyzje po audycie (24.12.2026)

- **Akademia biernego gracza:** `juniorzy.ts: naborDyrektoraAkademii` działa na przełomie sezonu, po odejściach.
  Gdy gracz nie prowadzi naboru sam (polityka `naborDyrektor` ≠ false), dyrektor akademii uzupełnia U-17 i U-19 do
  `minimumGrupyJuniorow(cert)` = 11 + gwiazdki certyfikatu (11–14). Uzupełnia tym samym generatorem adeptów co start
  akademii, a limit 30 zostaje. To MODEL: Program Certyfikacji PZPN obejmuje drużyny do U-13 i nie podaje liczebności
  U-17/U-19. Audyt E5 ✓: 3 sezony, skład 26–29 juniorów (wcześniej 17 → 11).
- **Spadek 34+:** bez liczbowego źródła zostaje model. Opis i źródła jakościowe: `src/engine/spadekWiekowy.README.md`.

## Luki do sprawdzenia ręcznie (gracz albo później)

| luka | dlaczego otwarta | co sprawdzić |
|---|---|---|
| Podręcznik licencyjny Ekstraklasy 2026/27 (zał. do uchwały VI/133 z 10.12.2025) | pzpn.pl: 403 dla automatu | kryteria personelu P.08/P.09: licencja trenera, asystenta, trenerów juniorów |
| Podręcznik licencyjny II ligi 2025/26 i następne | pzpn.pl: 403 dla automatu | czy pierwszy trener II ligi musi mieć UEFA A (gra: A) |
| Wymogi III ligi | nie znaleziono podręcznika (tylko terminarz) | licencja pierwszego trenera (gra: A) |
| Uchwała PZPN III/42 z 31.03.2025 (zmiana VIII/124, od 1.07.2025) | treść zmian nieodczytana (kopia MZPN Kraków: 404, 24.12.2026) | czy zmienia zasady ekwiwalentu za wyszkolenie (regulamin K-PZPN 2026/27 podaje wciąż stawki V/88) |
| Uchwała PZPN VII/104 z 30.07.2024 (łączenie piłki nożnej i futsalu) | obszar sesji 3 | ekwiwalent za okres łączenia — tylko klub macierzysty |
| ~~Załącznik 2A K-PZPN 2025/26 i 2026/27~~ | odczytany 24.12.2026 — ta sama treść i tabela co V/88 | zamknięta (`ekwiwalentSms.README.md`) |
| Wymogi licencyjne/certyfikacyjne a współpraca z SMS; próby sprawności PZPN do SMS | pzpn.pl: 403 dla automatu | czy SMS wpływa na licencję lub certyfikację akademii (gra: nie) |

## 4. Kontrakty sztabu i przedłużenia — 10 sezonów (`kontraktySztabu.ts`, klub I ligi, gracz bierny)

| kontrola | wynik | szczegóły |
|---|---|---|
| S1 brak pracy na wygasłej umowie | ✓ | 10 przełomów sezonu: etaty `Klub.sztab` i personel |
| S2 kluby AI: obsada etatów | ✓ | ≥ 100% obsady ze startu (rośnie do 136%: kluby uzupełniają role do kompletu 6) |
| S3 pensje i wiek | ✓ | pensje > 0, etaty < 64 l. (emerytura), personel < 75 l. |
| S4 klub gracza bierny | ✓ (po poprawce) | przed: etaty 6 → 1; po (818b3cc77, 647a0fb6b): 6/6 przez 10 sezonów; z `--sam` wakaty zostają dla gracza (dawne zachowanie) |
| S5 lustro etatu w personelu | ✓ | umowa i pensja zgodne co sezon |

S4: w klubie gracza wygasła umowa etatu oznacza odejście (`sztab.ts: sztabNowySezon`), bo gracz ma zatrudnić następcę.
Kluby AI przedłużają umowę w 70% przypadków, a w 30% biorą nowego specjalistę. Gracz, który nie zarządza sztabem,
traci asystenta, trenera bramkarzy, fizjoterapeutę i innych, a w ślad za tym przychodzą kary licencyjne.
Decyzja (24.12.2026) i wdrożenie: `StanGry.kadrySam` (brak = dyrektor, także stare zapisy).
- Dyrektor sportowy przedłuża wygasłe etaty regułą klubów AI (70% przedłużenie, 30% nowy specjalista, emerytura → następca).
- Umowy personelu (70%) przedłuża tak samo, a dla reszty zatrudnia następców.
- Na przełomie sezonu obsadza wakaty po odejściach w trakcie sezonu (podkupienie, konflikt).
- W czerwcu, 30 dni przed 30.06, gracz dostaje listę wygasających umów.

## Wspólne funkcje 11 × 11 dla hali i plaży (sesja 3)

Sesja 3 podpięła trening (aa2ba0100: `rozwinCel`, `fokusDotyczy`) i akademię futsalu na juniorach 11 × 11. Licencje futsalu
(V/85 P.04: „ważna licencja” bez poziomu) zostają w `futsalPlaza/trener.ts`. Typ `Licencja` w `licencje.ts` można rozszerzyć,
gdy futsal zacznie wymagać poziomu; wtedy `trener.ts` przepina się na `wystarcza`.

## 5. Przełączniki gracza (324977822)

- **Sztab → „Prowadzę sztab sam”** (`StanGry.kadrySam`): włączony — przedłużenia i wakaty po stronie gracza; wyłączony
  (domyślnie) — dyrektor sportowy.
- **Akademia → Nabór → „Nabór prowadzę sam”** (`polityka.naborDyrektor = false`): dyrektor akademii nie uzupełnia U-17/U-19.

## 6. Odnowa — fizjoterapeuta i sztab medyczny (`odnowa.ts`, 6b9de5d30)

| kontrola | wynik | szczegóły |
|---|---|---|
| O1 przerwa maleje z poziomem | ✓ | fizjo 0 → 5: 25,7 → 19,9 dnia (4,5% na poziom) |
| O2 granice | ✓ | poziom 5: −22,5%, min. 2 dni |
| O3 nawrót | ✓ | mnożnik 5 dni po powrocie: 1,91 / 1,57 / 1,34 (fizjo 0 / 3 / 5) |
| O4 kluby AI | ✓ | bez wpływu sztabu gracza |

MODEL opisany w `src/engine/rehabilitacja.README.md` (lekarz, drugi fizjoterapeuta, ortopeda, masażysta i dietetyk — premia do poziomu fizjoterapii).

## 7. Juniorzy: pierwsza drużyna, rezerwy, kontrakt (`juniorzy.ts`)

| kontrola | wynik | szczegóły |
|---|---|---|
| J1 awans do pierwszej drużyny | ✓ | poprawka: 14-latek odrzucony (gra w seniorach od 16 lat, od 15 za zgodami); 17-latek — umowa wg szczebla ≤ 3 lata |
| J2 do rezerw | ✓ | nowe `promujJunioraDoRezerw`: ten sam klub, bez transferu i ekwiwalentu, umowa wg szczebla rezerw ≤ 3 lata; bez rezerw — odmowa |
| J3 pierwszy kontrakt zawodowy | ✓ | od 16 lat; prośba o 5 lat u 16-latka → 3 lata (RSTP FIFA art. 18 ust. 2) |
| J4 absolwent do rezerw | ✓ | poprawka: absolwent bliski poziomu rezerw (próg rezerw − 6) przechodzi do rezerw zamiast odchodzić |

UI: przycisk „Do rezerw” w karcie wychowanka i na liście akademii (tylko gdy klub ma rezerwy). Ekwiwalent przy odejściu do
innego klubu — V/88 (sekcja 2, E4).

## 8. Wpływ sztabu na rozwój — 10 sezonów (`wplywSztabu.ts`)

To samo ziarno (2026), klub gracza w I lidze. Wariant „pełny”: licencja UEFA Pro i 6 specjalistów na poziomie 5. Wariant
„brak”: licencja C, bez etatów i bez dyrektora sportowego. Miara: średnia roczna zmiana OVR zawodników klubu gracza minus ta
sama miara dla klubów AI tej samej ligi (odniesienie, które niweluje różnice szczebla).

| wiek | pełny sztab (gracz − AI) | bez sztabu (gracz − AI) | różnica | n (pełny / brak) |
|---|---|---|---|---|
| ≤21 | +0,42 | −0,03 | **+0,45** | 77 / 59 |
| 22–25 | +0,43 | −0,12 | **+0,55** | 17 / 28 |
| 26–30 | +0,45 | +0,51 | ok. 0 | 31 / 24 |
| 31+ | +0,08 | +0,93 | (próba za mała) | 7 / 3 |
| urazy (zawodniko-dni) | 3,32% | 5,20% | **−36%** | |

Wnioski: sztab przyspiesza rozwój młodych (do 25 lat) o ok. 0,5 OVR na rok względem ligi i wyraźnie zmniejsza czas
urazów. U zawodników w wieku 26–30 lat i starszych efekt jest w szumie.

Ograniczenia pomiaru:
- to jeden klub;
- bierny gracz bywa zwalniany i przejmuje inny klub (oba warianty), więc próby są małe.

Wielkość efektu jest zgodna z modelem (`trening.ts: mnoznikFokus`, poziomy etatów). Silnik bez zmian.

## 9. Wychowankowie w kadrach — 10 sezonów (`wychowankowie.ts`)

**Odniesienie.** Oficjalnego raportu Ekstraklasy ani PZPN (Pro Junior System, od 2024/25 „Młodzieżowiec 2.0”) z odsetkiem
wychowanków w kadrach nie znalazłem. PJS mierzy minuty młodzieżowców, nie wychowanków. Dlatego pasmo jest **MODELEM** na
podstawie CIES Football Observatory: „club-trained” to co najmniej 3 lata w klubie w wieku 15–21. Średnia europejska wynosi
ok. 13% minut; udział w kadrze bywa wyższy. Pasmo gry dla kadr Ekstraklasy: **8–25%**. Miara to pole `z.wychowanek`, czyli
reguła silnika R015 (ta sama definicja co UEFA i CIES). Gracz prowadzi klub III ligi, więc Ekstraklasa i I liga to kluby AI.

**Pierwszy pomiar był artefaktem miary.** Liczył „pierwszy etap kariery w obecnym klubie”. Rekruci AI (`sezon.ts:
rekrutAI` — nowy zawodnik bez historii) mają pierwszy etap w klubie, który ich dobrał, choć nie są wychowankami. Stąd
20% → 54% w 10 sezonów. Ta miara jest w raporcie skryptu jako „pierwszy klub”, tylko informacyjnie.

**Poza normą był start świata.** Reguła R015 działała dopiero na przełomie sezonu i tylko na bieżący etap kariery, a
wygenerowana prehistoria startowych kadr była pomijana. Świat startował więc z 0% wychowanków i przez 4 sezony był poniżej
pasma (0 → 7,9 → 6,9 → 6,7%). Stan ustalony (12–15%) mieścił się w paśmie.

**Korekta:** `src/engine/akademia/wychowankowieStartu.ts`, hak w `swiat.ts` po `uporzadkujKariery`. To ta sama reguła 3 sezonów
w wieku 15–21 zastosowana do prehistorii, jak przy liście A (`kadryLimity/zgloszenie.ts: lataSzkolenia`). Bez losowania,
więc oba tryby mają ten sam świat.

| sezon | 2026 | 2027 | 2028 | 2029 | 2030 | 2031 | 2032 | 2033 | 2034 | 2035 | 2036 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Ekstraklasa przed korektą | 0,0 | 7,9 | 6,9 | 6,7 | 9,0 | 14,1 | 14,3 | 14,6 | 15,3 | 13,3 | 12,4 |
| Ekstraklasa po korekcie | **11,6** | 10,6 | 9,3 | 10,0 | 11,8 | 10,1 | 12,2 | 10,9 | 12,9 | 12,4 | **14,6** |
| I liga po korekcie | 9,4 | 11,8 | 14,3 | 15,9 | 22,1 | 27,4 | 18,9 | 26,9 | 26,0 | 26,3 | 23,9 |

Po korekcie: W1 ✓ (średnio 11,5%, po 10 sezonach 14,6%), W2 ✓ (dryf +3,0 pp). Mediana klubu Ekstraklasy wynosi 7–11%, a
rozrzut 0–45%, co odpowiada CIES, gdzie są kluby z 0% i kluby z ponad 30%. I liga ma 20–27%, więcej niż Ekstraklasa, co jest
zgodne z kierunkiem w danych CIES: niższe ligi mają więcej wychowanków. Pasmo stosuję tylko do Ekstraklasy.

**Skutek uboczny (parytet 86) i hak w ludziach świata.** Ze zmienioną trajektorią świata w ludziach świata pojawił się na 9
sezonów duplikat „Grzegorz Kołodziej”: policjant z Lublina oraz prezes klubu gracza. Prezes klubu gracza zachowuje imię
bez kontroli zajętości (ciągłość starych zapisów), a jego zakres był obsadzany po innych zakresach z tej samej rotacji.
Hak: `ludzieSwiata/index.ts: klubyWCentrum` obsadza klub gracza jako pierwszy. Po haku: pełny parytet 2115 ✓ / 0 ✗,
latka19 61/61, latka167 54/54. Do właściciela ludzi świata: przy przejęciu NOWEGO klubu w późniejszym sezonie zwolnienie
prezesa z kontroli może nadal dać imiennika osoby świata (przypadek brzegowy, poza tym przebiegiem).

## 10. Dyrektorzy a stare kariery (migracja zapisu)

Zapis sprzed 2.1.20 nie ma `kadrySam` ani `naborDyrektor`, a gracz prowadził w nim sztab i nabór sam. Migracja
(`src/engine/dyrektorzy.ts`, krok „dyrektorzy” w `ui/zapis.ts`) ustawia tryb „sam” (`kadrySam = true`,
`naborDyrektor = false`) i zostawia w skrzynce jedną wiadomość, gdzie włączyć dyrektorów. Nowa gra ustawia automaty jawnie:
`rozpocznijKariere` daje `kadrySam = false`, a nowa akademia `naborDyrektor = !kadrySam`. Nabór dyrektora akademii nie działa
w karierze zawodnika, bo tam klub gracza to klub AI. Test `scripts/audyt-szkolenia/migracjaDyrektorow.ts` na zapisach
wzorcowych 2.1.19 (sesja 7): 4/4 ✓.

Ludzie świata: mój hak w `klubyWCentrum` usunięty. Właściciel (S7, 426e7e224) rezerwuje imię prezesa klubu gracza u źródła.
