# Taktyka zespołu (sesja 6)

Jeden system taktyczny dla **każdego** klubu (gracz, trener AI klubu zawodnika, kluby AI) i dla obu silników meczu:
symulacji (`engine/mecz.ts`) i meczu na żywo / tła (`engine/meczNaZywo.ts`) — 4 kariery 1:1 (menedżer symulowany/grany,
zawodnik symulowany/grany). Silniki wołają wyłącznie `hakiMeczu.ts`; moduł nie zna trybu kariery i nie używa `Math.random`
(losowanie haszem z klucza meczu), więc strumienie losowania silników i determinizm z ziarna zostają.

| punkt | plik | co robi |
|---|---|---|
| P30 | `formacje.ts` | 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1: sloty i domyślne role; rejestracja w `FORMACJE`/`FORMACJE_SLOTY` jako wpisy niewyliczalne (hasz formacji bazowej AI bez zmian); gracz — lista `formacjeGry`, trener AI — repertuar stylu (`karuzelaTrenerska/tozsamosc`), asystent — ranking (`generatorTaktyki/formacje`) |
| P31 | `instrukcje.ts` | 7 instrukcji indywidualnych z efektem (atak, obrona, kartki, zmęczenie, waga strzelca, rożne); dobór dla AI i AUTO tymi samymi regułami (`dobierzInstrukcje`) |
| P32 | `sfg.ts` | plan stałych fragmentów (rożne, wolne, kolejka karnych, auty) — edytor gracza, AUTO i AI; efekty bloku, zasłony i muru; seria karnych |
| P37 | `kontrTaktyka.ts` | odpowiedź trenera AI na zmianę ustawienia rywala po opóźnieniu zależnym od bystrości (poziom trudności) i elastyczności (DNA trenera), formacja dobrana pod kształt rywala |
| P38 | `znajomosc.ts` | zgranie instrukcji (`Klub.zgranieInstrukcji`) — każdy klub; trening zgrania (klub gracza); zgranie formacji — istniejące `znajomoscFormacji` |
| P39 | `odprawa.ts` | odprawa z danymi o rywalu; szczegółowość wg raportu skauta |
| P42 | `kapitan.ts` | odporność drużyny (kapitan z `engine/kapitanowie`, liderzy) — reakcja po straconym golu, skłonność do kartek |
| #76 | `auto.ts` | AUTO A–Z: część sesji 6 w `generatorTaktyki/index.ts: zastosujPlan` (każdy tryb, obie kariery) |
| P33 (audyt 150) | `planWynikuAI.ts` | plan trenera AI na wynik w meczu: poza nastawieniem także pressing (`efektPressingu` z `taktyka.ts`), instrukcje oszczędzające siły (`dobierzInstrukcje` z `oszczedzaj`) i ustawienie (kryzysowe z tożsamości / najbardziej ofensywne z repertuaru stylu; tylko trener elastyczny ≥ 0,55); jedna funkcja `zastosujPlanyAI` w meczu na żywo/tła (`planyAILive`) i w symulacji (`planyAISym` w `przebiegGoli`, minuta po minucie, z kontrtaktyką P37); pressing planu widzi też 3D (`intencjaZMeczuNaZywo`) |
| — | `plan.ts` | `planZespolu` / `efektPlanu` — jeden plan i jeden efekt dla klubu gracza i AI |

## Haki w cudzych modułach (minimalne, opisane w commitach)

* `mecz.ts` (sesja 1): `dodajFormacjeZespolu` po mapach formacji; `taktykaMeczu` → mnożniki goli, kartek, zmęczenia, waga
  strzelca, plan SFG w `udzialyGoli` i `korektaUdzialow`; `kontraSym` w planie na wynik; `reakcjaPoStracieSym` na 61–90';
  `kartkiOdKapitana` zamiast premii 0,92 tylko dla klubu gracza; `poMeczuTaktyka` w obu rozliczeniach. Stałe kalibracji bez zmian.
* `meczNaZywo.ts` (sesja 1): `mnoznikiLive` w `tempoGoli`, `kartkiLive` w szansie kartki, `zmeczenieLive`, `poStracieLive`
  w `zapiszGol`, `kontrTaktykaLive` w pętli AI, `kolejkaSerii` w `startKarnych`; dawna losowa reakcja na zmianę formacji
  zostaje tylko dla nastawienia; pole `MeczLive.tz`.
* `taktyka.ts`: `INSTRUKCJE_ZAW` + `INSTRUKCJE_ZESPOLU`; `udzialyGoli(…, sfg?)` — opcjonalny plan SFG obu drużyn.
* `przepisyIfab/odleglosci.ts` (sesja 1, nowy plik): liczby Przepisów 13–17 (import zamiast przepisywania).
* `trening.ts`: zgranie instrukcji z treningu. `karuzelaTrenerska/tozsamosc.ts`: nowe formacje w repertuarze stylów.
* UI: `TaktykaPanel.tsx` (lista formacji, paski zgrania, cel krycia, edytor SFG, odprawa), `MeczNaZywo.tsx` (lista formacji),
  `taktyka/EdytorSfg.tsx`, `taktyka/OdprawaRywala.tsx`, `zawodnik/KarieraZawodnika.tsx` (ta sama odprawa na pulpicie).

## KROK 0 — przepisy (organ + źródło)

* **IFAB, Przepisy Gry 2026/27** (theifab.com; w Polsce PZPN „Przepisy Gry”) — liczby w `przepisyIfab/odleglosci.ts`:
  * Przepis 13.2: przeciwnicy ≥ 9,15 m od piłki; przy murze z **co najmniej 3** obrońców atakujący ≥ **1 m** od muru →
    w grze zasłona przy murze 3+ działa słabiej (stoi z odstępem), przy murze 1–2 — może stać tuż obok.
  * Przepis 12.2: przeszkadzanie w poruszaniu się rywala bez kontaktu = rzut wolny pośredni → „blok” przy rożnym w grze to
    **stojąca** zasłona na drodze kryjącego (dozwolona), nie wbieganie w rywala.
  * Przepis 14.1 (karny ≥ 9,15 m), 15.2 (wrzut — przeciwnicy ≥ 2 m; z wrzutu nie można zdobyć gola bezpośrednio), 17.2
    (rożny ≥ 9,15 m). Seria rzutów karnych: Przepis 10 (kolejność wykonawców wyznacza drużyna; obie strzelają tyloma
    zawodnikami, ilu ma drużyna z mniejszą liczbą — bez zmian, `meczNaZywo.startKarnych`).
* Kapitan jako rozmówca z sędzią — opis organu w `engine/kapitanowie` (PZPN, Postanowienia do Przepisów Gry 2026/27).
* Nazwy ustawień (4-3-1-2, 3-2-4-1 …) i instrukcji — ogólna terminologia piłkarska, bez źródła prawnego.

## Dane z badań (sprawdzone 22.12) i luki

| wielkość | źródło | jak w grze |
|---|---|---|
| rożny krótki vs bezpośredni | FIFA Training Centre, MŚ U-17 kobiet 2024 (stałe fragmenty, pierwsza faza): gol 1/37 = 2,7% (krótki) vs 1/30 = 3,3% (bezpośredni) → 0,82 | wariant „krótko” = ×0,8 udziału goli z rożnych (`engine/taktyka.ts: udzialyGoli`) — zgodne |
| skuteczność rożnych i wolnych | Power i in. (2018): ok. 2,1% gola z rożnego, 1,1% z wolnego | baza udziałów goli SFG w `udzialyGoli` (sesja 1) — bez zmian |
| krycie strefowe vs indywidualne przy rożnych | Pulling i in. (2013, Premier League, 436 rożnych): brak istotnego związku systemu z liczbą strzałów, mniej goli przy strefie (bez testu istotności); Power i in. (2018) — za strefą; Kubayi, Larkin (2019) — za kryciem | **wyniki sprzeczne** — dawne mnożniki `udzialyGoli` zależą od jakości kryjących/strefy (nie od samego systemu); blok ×1,4 na krycie / ×0,5 na strefę — **luka** (logika trenerska, bez danych) |
| strzały i gole po straconym golu | preprint arXiv 2501.18606 (2025): gole tej samej drużyny skupiają się w czasie (hipoteza: pewność siebie); Gonin (2018): brak istotnego efektu „momentum” | P42 ±5% ataku przez 8 min — **luka** (brak badania o roli kapitana) |
| czas reakcji trenera na zmianę ustawienia | brak badań (są tylko o czasie zmian zawodników: np. Myers / Wharton, KU Leuven) | P37: 2–15 min — **luka** |
| zgranie instrukcji, wpływ pojedynczych instrukcji, zasłona przy wolnym | brak publicznych danych | **luka** — wielkości małe, neutralne średnio (pomiar w raporcie) |

## Model gry (wartości bez źródła — oznaczone, do kalibracji)

Brak publicznych danych o wielkości wpływu poszczególnych instrukcji, bloku, zasłony, zgrania czy kapitana na wynik. Wartości
są **modelem gry**, dobranym tak, by przeciętna drużyna miała efekt ≈ neutralny (pomiar: średnie łącznych mnożników goli
na wszystkich szczeblach w przedziale 0,997–1,007; laboratorium — tabela w `scripts/regresja/RAPORT_SESJA6.md`):

* instrukcje: ±0,4–1,2% ataku/obrony na zawodnika wg jego atutów, krycie indywidualne do −10% udziału celu, kartki +1,2%;
  wszystko × jakość wykonania × (0,6 + 0,4 × zgranie instrukcji), łącznie ograniczone do ±8%;
* SFG: blok +5% udziału goli z rożnych (×1,4 na krycie indywidualne, ×0,5 na strefę), zasłona +5% (mur 1–2) / +2% (mur 3+),
  mur 0 → +30%, mur 1–2 → +12% goli z wolnych rywala;
* poziom narzędzi trenera AI: licencja trenera klubu, bez niej — wg szczebla (1–3: UEFA A, 4–6: UEFA B, niżej: C);
* zgranie instrukcji: +1 na mecz (0–10), +0,5 za trening zgrania, po zmianie zestawu 40%; start 6;
* kontrtaktyka: opóźnienie 2–15 min = 13 − 8 × (elastyczność × bystrość) + 0–3; próg zysku kształtu 0,4%; odpowiedź nie zmienia
  łącznych oczekiwanych goli meczu o > 3% (ta sama zasada co `rownowaga/formacjaAI`: TOLERANCJA_GOLI);
* kapitan: cechy kapitana liczone NA TLE drużyny na boisku; po straconym golu 8 minut, atak ×(1 + 0,05·r), kartki ×(1 − 0,3·r);
  kartki przez mecz ×(1 − 0,08·rk) (średnio −0,5…−3,4% zależnie od szczebla);
* SFG trenera AI/AUTO: zasłona przy wolnym tylko przy groźnym wykonawcy (ocena wolnych ≥ średnia XI + 6).

## Testy

`npx tsx scripts/parytet-trybow/tester.ts --tylko 180-187` — każdy punkt: to samo w 4 karierach, AI tym samym systemem,
determinizm. Kalibracja: `npx tsx scripts/laboratorium/symuluj.ts --sezony 0 --poziom 1,3,5,7,9 --mecze 1500 --ziarno 42`.

## API dla meczu 3D (`mecz3d.ts`, dla sesji 4)

```ts
import { intencjaZMeczuNaZywo, intencjaTaktyczna3D, miejsceZaslony, BOISKO_DOMYSLNE } from "src/engine/taktykaZespolu";
// co tick (albo przy zmianie fazy / piłki o kilka metrów) — dla każdej drużyny:
const i = intencjaZMeczuNaZywo(s, meczLive, "dom", { x, y }, "obrona", { wyzwalacz: "podanieDoTylu", boisko: { dl: 105, sz: 68 } });
// i.blok {liniaObrony, dlugosc, szerokosc, przesuniecieDoPilki} · i.pressing {intensywnosc, zasieg, wyzwalacze, naciskajacy[]}
// i.pulapkaOfsajdowa · i.tempo · i.rozegranie · i.kanal · i.zawodnicy[{ id, slot, slotSiatki, instrukcje[], cel{x,y}, zadanie, kryje? }]
// stały fragment: faza "sfg" + { sfg: { rodzaj: "rozny"|"wolny"|"karny"|"aut", atakujemy, miejsce } } → i.sfg {wykonawca, wariant, mur[], liczbaMuru}
// zasłona przy własnym wolnym (zna mur rywala): miejsceZaslony(plan, punktyMuru) — odstęp ≥ 1 m przy murze 3+ (Przepis 13.2)
```

* **Ramka współrzędnych** (metry, ramka drużyny): x od własnej linii bramkowej (0) do bramki rywala (`dl`), y od lewej linii
  bocznej patrząc na bramkę rywala. Druga drużyna w scenie: x' = dl − x, y' = sz − y. Domyślne boisko 105 × 68 m (FIFA, zalecenia
  stadionowe; w zakresie Przepisu 1 dla meczów międzynarodowych 100–110 × 64–75 m).
* **Fazy:** `budowanie`, `atak`, `przejscieDoAtaku`, `przejscieDoObrony`, `obrona`, `sfg`. **Zadania:** `pozycja`, `pressing`, `kryje`,
  `asekuracja`, `wykonawca`, `mur`, `zaslona`, `naGlowki`, `slupek`, `strefa`, `kontra`, `bramka`, `bieg`.
* **Jeden mechanizm:** przydział slotów = `przydzielSloty` (silnik), instrukcje/krycie/SFG/wykonawcy = `planZespolu` (to samo co
  `hakiMeczu` w obu silnikach), linia/pressing/szerokość/tempo/pułapka = pola `Taktyka` klubu gracza (te, które czyta `efektTaktyki`)
  albo tożsamość trenera AI; zmiany w meczu — z `MeczLive` (formacja, nastawienie, skład po zmianach, odpowiedź kontrtaktyki P37).
  Parytet 188 sprawdza zgodność, odległości przepisowe i determinizm.
* **Przepisy (liczby z `przepisyIfab/wymiary` — Przepis 1 — i `przepisyIfab/odleglosci` — 13–17):** mur 9,15 m od piłki na prostej do
  środka bramki; zasłona ≥ 1 m od muru 3+; karny — pozostali poza polem karnym i ≥ 9,15 m od punktu, bramkarz broniący na linii;
  rożny rywala — obrońca ≥ 9,15 m od łuku; aut rywala — przeciwnicy ≥ 2 m. `wymiary.ts` — kopia 1:1 pliku z gałęzi sesji 4
  (ten sam hash 17e1d864…), żeby scalanie nie dało konfliktu.

### Liczby kształtu — źródła i luki

| liczba | wartość | źródło |
|---|---|---|
| linia obrony: niska / normalna / wysoka | 25 / 38 / 50 m od własnej bramki (± nastawienie −8…+5 m) | analityka publiczna (nierecenzowana): niski blok ~22–28 m, średni ~35–45 m, wysoki ~52–55 m (the-footballanalyst.com, „Defensive Line Height”); SkillCorner: wysoka linia > 30 m — **częściowo luka** |
| długość × szerokość drużyny w posiadaniu | 38 × 43–62 m (szerokość wg instrukcji) | PLOS ONE (mecze z czołowymi rywalami): ~38 m długości na ~43 m szerokości — baza; warianty szerokości — **luka** |
| blok w obronie 32 × 40 m, przesunięcie do piłki 0,35, linia ≤ 12 m za piłką, zasięg pressingu 45/65/100% długości | — | **luka** (model; do kalibracji z danymi śledzenia, gdy będą dostępne) |
| odstęp w murze 0,6 m | — | **luka** (szerokość barków dorosłego; brak źródła przyjętego w grze) |

Uwaga dla sesji 1 (zgłoszone): szybki silnik liczy instrukcje ZESPOŁOWE klubów AI neutralnie (dawna zasada kalibracji, `efektTaktyki`),
a kształt 3D klubu AI bierze linię/pressing z tożsamości trenera — liczby gry (gole, kartki) się nie rozjeżdżają, ale pressing
i linia AI w szybkim silniku nie mają efektu. Decyzja należy do właściciela silnika.


## Krótki rożny — udział (G6-30)

`rozegranieRoznego(plan, klucz)` decyduje deterministycznie, czy dany rożny idzie krótko:
- plan „krótko”: 0,35 (Manchester City 34,8%, Opta Analyst 2024/25);
- pozostałe plany: 0,17.

Średnio daje to ≈ 18%, tak jak w Premier League: 18,5% (2024/25), 18,8% (2023/24), 17,7% (2022/23; premierleague.com, „Tactical trends of the 2024/25 season so far”). Podział 0,35 / 0,17 to MODEL.

`StalyFragment.krotko` i `PrzepisMigawki.krotko` przekazują decyzję do ustawienia w 3D (opcja krótka, bez zasłony).

Pomiar w 3D (`scripts/mecz3d-ai/sfg.ts`): dziś 0% rożnych kończy się pierwszym podaniem krótszym niż 20 m, bo sekwencja silnika zawsze dośrodkowuje. Do sesji 1 i 4: wywołać `rozegranieRoznego` przy budowie sekwencji rożnego i podać wynik w migawce.


## Krycie przy rożnych — jeden plan w obu silnikach (G6-40)

Mecz na żywo brał wariant rożnego i krycie (strefowe / indywidualne / mieszane) tylko z ustawień klubu gracza. Kluby AI grały więc bez swojego planu, a mecz symulowany używał planu SFG obu drużyn (`sfgSilnika`). Teraz `sfgLive(s, m, klubId)` daje ten sam plan z `taktykaLive` (pamięć na skład) dla obu drużyn.

Laboratorium Ekstraklasy (600 meczów symulowanych + 200 na żywo, ziarno 7):
- gole na żywo 2,77 bez zmian;
- wygrane gości 34,5% → w normie;
- prowadzący do przerwy wygrywa 76,1% → w normie.

Siła efektu krycia bez zmian. Dane są sprzeczne: Pulling i in. 2013 (Premier League) — przy kryciu strefowym mniej straconych goli; MŚ 2018 — strefowe 6,0% straconych goli z rożnego, mieszane 3,7%. Dlatego efekty pozostają małe (MODEL). Pomiar krycia na odgrywaczu 3D nic nie da, bo przejęcia po rożnym ustala sekwencja silnika.


## Krótki rożny w wykonaniu (G6-41)

Hak w meczu na żywo (`krotkiRoznyLive`): gdy `rozegranieRoznego` wybierze krótko, sekwencja rożnego dostaje krótkie podanie przy narożniku do kolegi, wybranego deterministycznie bez losowania, a dopiero potem dośrodkowanie. Szansa gola i strumień losowań silnika są bez zmian: laboratorium Ekstraklasy (ziarno 7, 600 + 200) daje liczby identyczne.

Odgrywacz sesji 4 (`scripts/mecz3d-ai/sfg.ts`, 10 meczów): 8% z 61 rożnych zaczyna się podaniem krótszym niż 20 m (wcześniej 0%). Rożne z sekwencji silnika idą krótko w ~17% przypadków. Pozostałe rożne powstają w rdzeniu 3D (piłka za linią po obrońcy) bez planu — do sesji 4: dla tych rożnych też wołać `rozegranieRoznego`.

**Gole ze stałych fragmentów (G6-42), porównanie bez zmian w kodzie:**
- w grze rożne to 10% goli, wolne bezpośrednie 4,5%, karne 9% (`taktyka.ts: BAZA`, MODEL);
- Premier League (Opta Analyst): rożne 11,5% goli (2024/25, pół sezonu), stałe fragmenty bez karnych 22,0% (2024/25) i 23,5% (historycznie). W tym ostatnim są też wolne pośrednie i wrzuty, które w grze należą do „z gry”;
- karne w Ekstraklasie: 0,23 gola na mecz [E], czyli ~8% goli.

Rząd wielkości się zgadza. Danych dla Ekstraklasy brak, więc kalibracji nie zmieniam.


## Wrzut rywala przy polu karnym (G6-44)

Wrzut rywala bliżej niż 30 m od naszej bramki ustawia obronę strefowo, jak przy dośrodkowaniu:
- stoperzy na bliższym słupku (5,5 m), w środku (8,5 m) i na dalszym słupku (7 m);
- defensywny albo środkowy pomocnik w strefie zgrania (12,5 m);
- krycie indywidualne z planu ma pierwszeństwo;
- wszyscy przeciwnicy co najmniej 2 m od miejsca wrzutu (Przepis 15.2).

Miejsca to MODEL. Parytet 194.

**Luka (G6-43):** rzut wolny pośredni w polu karnym bliżej niż 9,15 m od bramki. Przepis 13.2 pozwala wtedy obrońcom stać na linii bramkowej między słupkami. Wymaga rozróżnienia wolnego pośredniego w migawce (`PrzepisMigawki.posredni`) — do sesji 1 i 4.


## Kontra po rożnym rywala (G6-45)

Kto zostaje wysoko przy rożnym rywala, zależy od nastawienia:
- autobus / obronne: nikt — zawodnik „na kontrę” z obsady wraca na skraj pola karnego;
- zrównoważone: jeden przy linii środkowej (jak dotąd);
- ofensywne: dwóch — drugi to najlepszy wolny napastnik albo skrzydłowy (42% długości, bliżej linii bocznej po drugiej stronie).

Liczby to MODEL. Parytet 194.
