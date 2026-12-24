# Raport sesji 6 — taktyka (gałąź `claude/sesja6-taktyka`)

## Stan D1–D16 (WSPOLNE_ZASADY §8)

| D | dotyczy? | stan |
|---|---|---|
| D1 4K | tak (ekrany Taktyki) | zgodne — UI wektorowy (React Native), bez bitmap; brak rysowanych tablic/boisk w części sesji 6 |
| D2 postać 4K | nie | — |
| D3 wzorzec nowsze filmy, wygląd nasz | częściowo | zgodne — nic nie skopiowane; ekrany w istniejącym systemie wizualnym gry |
| D4 silnik i mechanika najwyżej | tak | zgodne — jeden mechanizm w obu silnikach, efekty z danych tam, gdzie są (README „Dane z badań”), reszta = luki |
| D5 zero kanciastości | tak (UI) | zgodne — zaokrąglone przyciski/karty; znalezisko u innych: sylwetka na ekranie startowym |
| D6 iPhone 17 Pro Max, PWA, 60 kl./s | tak | zgodne — emulacja iPhone 390 / Pixel 7, bez uciętych tekstów i małych celów; efekty liczone raz na mecz/skład (pamięć), bez kosztu na klatkę 3D |
| D7 darmowe narzędzia | nie | — |
| D8 stroje | nie | — |
| D9 ludzie unikalni | nie (używa istniejących) | — |
| D10 mecz poziomo | nie (ekrany menu: pionowo) | — |
| D11 powtórki 3D | nie | — |
| D12 przepisy, nic nie zmyślamy, źródła w README | tak | zgodne dla przepisów (IFAB 12–17 w `przepisyIfab/odleglosci.ts`; sędziowie 3D: IFAB Przepis 5/6, wytyczne i grafiki, protokół VAR, PZPN); **luki** dla wielkości bez badań — wypisane |
| D13 4 kariery 1:1, jeden organizm | tak | zgodne — parytet 180–199; zgłoszenia i poprawka testów 53/56 wg §6 |
| D14 wszystkie punkty listy | tak | P30, P31, P32, P37, P38, P39, P42, #76 — zrobione |
| D15 zrzuty sprawdzone przed pokazaniem | tak | zgodne — 15 zrzutów obejrzanych (przeglądarka 1600 px, iPhone, Android) |
| D16 raz a porządnie | tak | zgodne — poprawki po przeglądzie (OVR, plan SFG dla aktualnej XI, neutralność kalibracji) zrobione przed oddaniem; 3D nie dotyczy |

Moduł: `src/engine/taktykaZespolu/` (README tamże: punkty, haki, KROK 0, model gry). Jeden system taktyczny dla klubu gracza,
trenera AI klubu zawodnika i wszystkich klubów AI; oba silniki (symulacja `mecz.ts`, mecz na żywo / tła `meczNaZywo.ts`),
4 kariery 1:1, bez `Math.random` (hasz z klucza meczu), stałe kalibracji bez zmian.

## Punkty

| punkt | stan | co jest |
|---|---|---|
| P30 | zrobione | 4-3-1-2, 4-2-2-2, 3-4-2-1 (wcześniej ukryte warianty asystenta) i nowa 3-2-4-1 — sloty i domyślne role; wybór w Taktyce i w meczu na żywo; asystent w rankingu; trenerzy AI w repertuarze stylu (na szczeblu 6+ rzadko, jak inne egzotyczne ustawienia). Wpisy niewyliczalne — hasz formacji bazowej AI bez zmian. |
| P31 | zrobione | 7 nowych instrukcji indywidualnych (16 zamiast 9): krycie wskazanego rywala (wybór celu z przewidywanej XI), pressing na sygnał, do nogi, za plecy, szerokość, powrót, auty — efekt w atak/obronę/kartki/zmęczenie/strzelców/rożne w obu silnikach; AI i AUTO tymi samymi regułami (`dobierzInstrukcje`). |
| P32 | zrobione | edytor SFG: obrona rożnych (strefa/krycie/mieszana), blok, krótko, słupek, na główki; mur 0–6 i zasłona wg Przepisu 13 (mur 3+ → atakujący ≥ 1 m, zasłona słabsza); kolejka karnych (też seria po dogrywce, obie drużyny); auty (wykonawca, długie). Liczby IFAB w `przepisyIfab/odleglosci.ts` (import). Plan zawsze dla aktualnej XI. |
| P37 | zrobione | kontrtaktyka: każda zmiana ustawienia (gracz, trener AI klubu zawodnika, AI rywala, plan na wynik) → trener AI drużyny przeciwnej odpowiada po 2–15 min (bystrość z poziomu trudności × elastyczność DNA: Łatwy śr. 11,4 min → Legendarny 8,4 min), formacją dobraną pod kształt rywala; uparty nie reaguje; łączne gole meczu ±3%. Mecz symulowany: odpowiedź na plan na wynik w 61'. |
| P38 | zrobione | paski „Zgranie z ustawieniem” i „Zgranie z instrukcjami” w Taktyce; zgranie instrukcji każdego klubu (+1/mecz, +0,5 trening zgrania, po zmianie 40%); efekt instrukcji × (0,6 + 0,4 × zgranie). |
| P39 | zrobione | odprawa: mocne/słabe strony, wykonawcy SFG rywala, 5 ostatnich meczów, przewidywana formacja (ta, którą zagra) i XI; bez raportu skauta okrojona. Ten sam komponent w Taktyce i na pulpicie kariery zawodnika. |
| P42 | zrobione | odporność drużyny z kapitana (na tle drużyny) i liderów: po straconym golu 8 min (atak, kartki, pewność siebie), w symulacji 61–90'; skłonność do kartek wg opanowania kapitana — w KAŻDYM klubie (zastępuje dawne ×0,92 tylko dla klubu gracza). |
| #76 | zrobione | AUTO A–Z w 6 trybach ustawia też nowe instrukcje, krycie, pełny plan SFG i kolejkę karnych; ta sama droga u trenera AI w karierze zawodnika. |

## Testy

* Parytet: `npx tsx scripts/parytet-trybow/tester.ts --tylko 180-187` — **OK** (180 formacje, 181 instrukcje, 182 SFG, 183 kontrtaktyka,
  184 zgranie, 185 odprawa, 186 kapitan, 187 AUTO A–Z; każda: 4 kariery, AI, determinizm). `esbuild` testera czysty, `tsc --noEmit` czysty.
* Regresja istniejących: `scripts/taktyka/odpornosc.ts` OK (84 przypadki), `scripts/latka113/tester.ts` OK, `scripts/asystent-auto/rola.ts` OK.
* Rozkład formacji AUTO (40 klubów, licencja PRO): 4-2-3-1 ×8, 3-2-4-1 ×5, 4-4-2 ×5, 4-2-2-2 ×4, reszta 1–3 — nowe nie dominują.
* Pełny parytet (wszystkie sekcje, 22.12): 1292 kontrole zielone, w tym 180–187; czerwone tylko 53 i 56 (poniżej) — po poprawce
  próbek (`7c530f51`) obie sprawdzone osobno: **zielone** (`--tylko 53`, `--tylko 56`).
* **Dwie czerwone kontrole innych działów po zmianie strumienia losowania (nie błąd taktyki — próbki za małe):**
  * sekcja 53 / `scripts/latka219/wyniki-dominatora.ts --ziarna 2026,7 --prog` (60 meczów na tryb): „z raportem” 8+ goli przewagi
    w 4/60 = 6,7% (próg 6%). Na 6 ziarnach (180 meczów na tryb) przed → po: średnia przewaga 3,70 → 3,70 (tło), 3,51 → 3,52
    (z raportem), 2,76 → 2,72 (na żywo); 8+ łącznie 12/540 → 15/540, każdy tryb poniżej 6%. Propozycja dla właściciela: `--ziarna`
    z 6 ziarnami w sekcji 53.
  * sekcja 56 (2.1.11, styl gry, 80 meczów na żywo): asysty lisa vs rozgrywającego 1 vs 6 przed, 5 vs 5 po (liczby jednocyfrowe);
    w tej samej sekcji na 200 meczach zależność trzyma się (lis 101 goli / 12 asyst, rozgrywający 66 / 17).
  Wg WSPOLNE_ZASADY §6 poprawione minimalnie osobnym commitem „Poprawka w obszarze parytetu 53 i 56” (`7c530f51`): większa próbka,
  progi i warunki bez zmian (53: 6 ziaren / 180 meczów na tryb; 56: 240 meczów → lis 132/12, rozgrywający 96/18). Zgłoszone sesji 1.

## Kalibracja (laboratorium, ta sama komenda przed i po; „przed” = commit 317372f5 w osobnym worktree)

`npx tsx scripts/laboratorium/symuluj.ts --sezony 0 --poziom 1,3,5,7,9 --mecze 1500 --na-zywo 300 --puchar 0 --ziarno Z`, Z = 42 i 7.
Statusy: zakres referencji laboratorium (`wzorce.ts`).

| szczebel | warstwa | metryka | referencja | ziarno 42 | ziarno 7 | zmiana (średnio) |
|---|---|---|---|---|---|---|
| 1 | mecze | czerwone | 0.2 ±0.08 | 0.2 → 0.24 (OK→OK) | 0.21 → 0.24 (OK→OK) | +17.1% |
| 1 | mecze | gole | 2.75 ±0.2 | 2.8 → 2.85 (OK→OK) | 2.8 → 2.82 (OK→OK) | +1.2% |
| 1 | mecze | żółte | 4.6 ±0.6 | 4.68 → 4.72 (OK→OK) | 4.68 → 4.69 (OK→OK) | +0.5% |
| 1 | na żywo | czerwone | 0.2 ±0.08 | 0.23 → 0.23 (OK→OK) | 0.23 → 0.22 (OK→OK) | -2.2% |
| 1 | na żywo | gole | 2.75 ±0.2 | 2.76 → 3.12 (OK→ZA_DUŻO) | 2.81 → 2.89 (OK→OK) | +7.9% |
| 1 | na żywo | żółte | 4.6 ±0.6 | 4.75 → 4.8 (OK→OK) | 4.85 → 4.77 (OK→OK) | -0.3% |
| 3 | mecze | czerwone | 0.24 ±0.12 | 0.27 → 0.25 (OK→OK) | 0.29 → 0.28 (OK→OK) | -5.4% |
| 3 | mecze | gole | 2.8 ±0.3 | 2.83 → 2.86 (OK→OK) | 2.89 → 2.9 (OK→OK) | +0.7% |
| 3 | mecze | żółte | 4.4 ±0.9 | 4.5 → 4.24 (OK→OK) | 4.52 → 4.36 (OK→OK) | -4.7% |
| 3 | na żywo | czerwone | 0.24 ±0.12 | 0.18 → 0.19 (OK→OK) | 0.26 → 0.19 (OK→OK) | -13.6% |
| 3 | na żywo | gole | 2.8 ±0.3 | 2.73 → 2.93 (OK→OK) | 2.88 → 2.94 (OK→OK) | +4.6% |
| 3 | na żywo | żółte | 4.4 ±0.9 | 4.63 → 4.35 (OK→OK) | 4.48 → 4.29 (OK→OK) | -5.2% |
| 5 | mecze | czerwone | 0.28 ±0.12 | 0.32 → 0.3 (OK→OK) | 0.33 → 0.29 (OK→OK) | -9.2% |
| 5 | mecze | gole | 3.3 ±0.35 | 3.69 → 3.75 (ZA_DUŻO→ZA_DUŻO) | 3.61 → 3.64 (OK→OK) | +1.2% |
| 5 | mecze | żółte | 4 ±0.9 | 4.14 → 3.87 (OK→OK) | 3.99 → 3.9 (OK→OK) | -4.4% |
| 5 | na żywo | czerwone | 0.28 ±0.12 | 0.2 → 0.23 (OK→OK) | 0.2 → 0.18 (OK→OK) | +2.5% |
| 5 | na żywo | gole | 3.3 ±0.35 | 3.04 → 3.61 (OK→OK) | 3.5 → 3.52 (OK→OK) | +9.0% |
| 5 | na żywo | żółte | 4 ±0.9 | 4.31 → 4.13 (OK→OK) | 4.28 → 4.24 (OK→OK) | -2.6% |
| 7 | mecze | czerwone | 0.3 ±0.12 | 0.34 → 0.31 (OK→OK) | 0.34 → 0.33 (OK→OK) | -5.9% |
| 7 | mecze | gole | 4 ±0.5 | 3.88 → 3.93 (OK→OK) | 3.84 → 4.09 (OK→OK) | +3.9% |
| 7 | mecze | żółte | 3.6 ±0.9 | 3.71 → 3.68 (OK→OK) | 3.71 → 3.74 (OK→OK) | +0.0% |
| 7 | na żywo | czerwone | 0.3 ±0.12 | 0.23 → 0.21 (OK→OK) | 0.19 → 0.19 (OK→OK) | -4.8% |
| 7 | na żywo | gole | 4 ±0.5 | 3.41 → 3.64 (ZA_MAŁO→OK) | 3.66 → 3.35 (OK→ZA_MAŁO) | -1.1% |
| 7 | na żywo | żółte | 3.6 ±0.9 | 4.04 → 3.92 (OK→OK) | 3.89 → 3.77 (OK→OK) | -3.0% |
| 9 | mecze | czerwone | 0.3 ±0.12 | 0.31 → 0.32 (OK→OK) | 0.33 → 0.32 (OK→OK) | +0.0% |
| 9 | mecze | gole | 5 ±0.8 | 4.36 → 4.03 (OK→ZA_MAŁO) | 4.14 → 4.25 (ZA_MAŁO→OK) | -2.6% |
| 9 | mecze | żółte | 3.2 ±0.9 | 3.41 → 3.31 (OK→OK) | 3.37 → 3.34 (OK→OK) | -1.9% |
| 9 | na żywo | czerwone | 0.3 ±0.12 | 0.18 → 0.16 (OK→ZA_MAŁO) | 0.2 → 0.18 (OK→OK) | -10.5% |
| 9 | na żywo | gole | 5 ±0.8 | 4.04 → 4.01 (ZA_MAŁO→ZA_MAŁO) | 3.98 → 4.08 (ZA_MAŁO→ZA_MAŁO) | +0.9% |
| 9 | na żywo | żółte | 3.2 ±0.9 | 3.58 → 3.9 (OK→OK) | 3.52 → 3.39 (OK→OK) | +2.7% |

Ocena: warstwa „mecze” (1500/szczebel) — gole +0,7…+3,9% / −2,6%, średnio ≈ +1%; kartki żółte −4,7…+0,5%; czerwone w Ekstraklasie 0,20 → 0,24 przy obu ziarnach (w zakresie ±0,08; żółte bez zmian, więc mnożnik kartek nie rośnie — najpewniej szum, do obserwacji). Każdy status poza
przedziałem po zmianie był na granicy już przed nią (szczebel 5: 3,69 → 3,75 przy górnej granicy 3,65 — ZA_DUŻO już przed; szczebel 9:
4,36 → 4,03 i 4,14 → 4,25 — między ziarnami po obu stronach dolnej granicy 4,2). Warstwa „na żywo” (300 meczów) ma rozrzut ±0,2 gola
między ziarnami; osobny pomiar 400 meczów na żywo na szczebel (przed / po, `strzały` — laboratorium ich nie mierzy):

| szczebel | strzały | celne | gole | kartki | rożne |
|---|---|---|---|---|---|
| 1 | 29.17 → 29.78 | 11.92 → 12.08 | 3.05 → 3.20 | 5.34 → 5.01 | 11.94 → 11.72 |
| 3 | 26.93 → 27.21 | 10.95 → 11.20 | 2.84 → 2.81 | 4.92 → 4.98 | 11.49 → 11.47 |
| 5 | 30.26 → 30.13 | 12.59 → 12.51 | 3.48 → 3.42 | 4.54 → 4.49 | 11.47 → 11.78 |
| 7 | 29.81 → 30.05 | 12.27 → 12.21 | 3.20 → 3.16 | 4.06 → 3.74 | 11.71 → 11.71 |
| 9 | 33.84 → 33.92 | 14.34 → 14.32 | 3.80 → 3.91 | 3.85 → 3.78 | 12.11 → 11.96 |

Wniosek: średnie goli, strzałów i kartek na każdym szczeblu zostają w dotychczasowych zakresach (różnice w granicach szumu, ≤ ±4%
w warstwie 1500 meczów); kartki lekko w dół (kapitan tonuje dyskusje we wszystkich klubach — wcześniej tylko w klubie gracza, −8%).

## Zrzuty (`scripts/regresja/zrzuty_sesja6/`, sprawdzone)

Przeglądarka 1600 px: `taktyka_formacje_zgranie`, `edytor_stalych_fragmentow`, `edytor_stalych_fragmentow_karne_auty`,
`odprawa_przed_meczem`, `instrukcje_indywidualne`. Telefon (emulacja iPhone 390×844 i Pixel 7 412×915): te same ekrany z prefiksem
`iphone_` / `android_` — bez uciętych tekstów i bez celów dotyku < 36 px, bez błędów strony.
**Wymaganie gracza (22.12):** w przeglądarce na komputerze zostaje układ z bocznym menu i belką klubu (jak na zrzutach 1600 px),
w aplikacji iOS/Android — obecny układ aplikacji (dolny pasek, jedna kolumna). Sesja 6 nie zmienia tego podziału (układ wybiera
`KolumnyUkladu` wg szerokości ekranu) — przy scalaniu nie ruszać.

## Odstępstwa, konflikty, braki

* **Cudze obszary (minimalne haki, opisane w README modułu i commitach):** `mecz.ts`, `meczNaZywo.ts`, `przepisyIfab/` (nowy plik
  `odleglosci.ts` + akapit README) — sesja 1; `zawodnik/KarieraZawodnika.tsx` (odprawa na pulpicie) — sesja 2; `karuzelaTrenerska/tozsamosc.ts`
  (nowe formacje w repertuarze trenerów). Do akceptacji przez główny wątek.
* **Zmiana zachowania:** dawna premia „kapitan na boisku ×0,92 kartek” działała tylko dla klubu gracza — zastąpiona jedną regułą dla każdego
  klubu (wg opanowania kapitana na tle drużyny; średnio −0,5…−3,4% kartek). Dawna losowa reakcja trenera AI na zmianę formacji gracza
  (`Math.random`) zastąpiona kontrtaktyką; reakcja na zmianę nastawienia — bez zmian.
* **Źródła danych (README modułu, „Dane z badań”):** krótki rożny ×0,8 zgodny z FIFA (MŚ U-17 K 2024: 2,7% vs 3,3%); baza rożnych/wolnych —
  Power i in. 2018; strefa vs krycie — badania sprzeczne (Pulling 2013, Power 2018, Kubayi i Larkin 2019).
* **LUKI (brak źródła — wielkości małe i średnio neutralne, do zastąpienia, gdy pojawią się dane):** wielkości efektów instrukcji, bloku, zasłony, muru 0–2, zgrania, kapitana, minut reakcji;
  poziom narzędzi trenerów AI bez licencji w danych — przyjęty wg szczebla. Publicznych statystyk o tych efektach nie znalazłem.
* **Trening klubów AI:** silnik nie symuluje dziennego treningu klubów AI, więc ich zgranie instrukcji rośnie tylko z meczami
  (klub gracza: mecze + trening). Reguła meczowa jest wspólna.
* **Blok przy rożnym:** Przepis 12.2 karze przeszkadzanie w poruszaniu się bez kontaktu — w grze „blok” to stojąca zasłona (dozwolona);
  silnik nie modeluje fauli z bloku (brak danych o częstości).

## Obszar A — API taktyki dla meczu 3D (zlecenie głównej sesji, 22.12)

`src/engine/taktykaZespolu/mecz3d.ts`: `intencjaTaktyczna3D`, `intencjaZMeczuNaZywo`, `miejsceZaslony` — blok (linia, długość, szerokość,
przesunięcie), pressing (intensywność, zasięg, wyzwalacze, naciskający), pułapka, tempo, rozegranie, kanał, cel i zadanie każdego
zawodnika w 6 fazach, stałe fragmenty z planu SFG z odległościami wg Przepisów 13–17, zmiany w meczu z MeczLive. Ten sam przydział
slotów i plan co szybki silnik. Parytet 188: 14/14. Nazwa API przekazana sesji 4. Źródła i luki liczb kształtu: README modułu.
`przepisyIfab/wymiary.ts` — kopia 1:1 pliku sesji 4 (ten sam hash) dla Przepisu 1.

## Obszar B — kreator zawodnika

Audyt (`src/engine/kreatorZawodnika/README.md`): wszystkie pozycje listy B już są w grze (łatki 2.1.10–2.1.14) — dane i UI w obu
kreatorach (kariera zawodnika, „Stwórz zawodnika”), ten sam edytor tożsamości i wyglądu. Dołożone: jedno API dla 3D
(`kreatorZawodnika/api3d.ts: profil3dZawodnika, cieszynkaNaGol`) i parytet 189. Bez zmian wizualnych (zrzuty niepotrzebne).
Zgłoszone: kolczyk w modelu 3D w meczu (Przepis 4, sesja 5), animacje cieszynek i gesty rytuałów (sesja 4/5 — API gotowe),
krój rękawic „hybryda” (istnieje u producentów; sesja 5).

## Obszar C — AI zawodnika w meczu 3D (zlecenie głównej sesji, priorytet silnika)

`src/engine/aiZawodnika3d/` (README tamże): `decyzjeTicku(s, migawka)` → intencja każdego niesterowanego zawodnika (cel ruchu,
prędkość, zadanie, akcja z piłką / bez piłki, czas reakcji). Jeden organizm: strzały, faule i gole tylko z wymogu sekwencji silnika
(AI dobiera sposób). Kształt drużyny z `taktykaZespolu/mecz3d`. Trudność = tylko czas reakcji i szum decyzji. Parytet 190–196: zielony.
Kalibracja decyzji (laboratorium migawek): podanie ~19,5 m (dane 19–21 m), > 30 m ~10% (dane 12,8%), celność ~81% w Ekstraklasie
i ~65% w klasie C (dane ~80% w ligach czołowych), strzały z pola karnego 70–82% w trybie swobodnym (dane 68%), drybling 37% przy
równych umiejętnościach (dane 36,7%). Luki: siatka wartości posiadania, PPDA (mierzalne dopiero na odgrywaczu sesji 4), dane niższych lig.
**Wspólne laboratorium (23.12):** sesja 4 podpięła `decyzjeTicku` (200 meczów: parytet 0 błędów, podania 964 @ 81,8%). Ruch poza normą: 7,76 km,
> 20 km/h 2278 m, 96 sprintów. Poprawione tempo bez piłki (marsz/trucht przy korekcie, sprint tylko przy zadaniu pilnym, mikroruch).
60 meczów na odgrywaczu sesji 4: **10,36 km** (norma 10,43 ± 1), **> 20 km/h 927 m** (900 ± 300), **sprinty 35,2** (48 ± 16), średnia prędkość maks. 31,5 km/h (31,3 ± 2),
najwyższa 36,2 km/h (≤ 37,6); gole, strzały, podania, faule, rożne, spalone w normie. Poza normą w tym laboratorium: żółte kartki 4,97 (3,84 ± 1) —
kartki pochodzą z sekwencji silnika (nie z AI 3D); przekazane sesji 1 do sprawdzenia na większej próbie i szczeblu laboratorium.

## Obszar D — AI zespołu sędziowskiego w meczu 3D (zlecenie głównej sesji, 23.12)

`src/engine/aiSedziow3d/` (README tamże: źródła, tabela pozycji, kalibracja, luki). `decyzjeSedziow(migawka, zespol)` → intencje sędziego,
asystentów A1/A2 i sędziego technicznego (cel, prędkość, kierunek patrzenia, chód, gest/chorągiewka, gwizdek) + stan VAR.
Adapter dla rdzenia sesji 4: `aiSedziowDlaRdzenia`, `kontekstMinuty` (VAR, korzyść, zmiany, doliczony czas z silnika).
* **Jeden organizm:** decyzje (faul, kartka, spalony, gol, VAR, korzyść) tylko z silnika; VAR dokładnie tam, gdzie `MeczLive.var`; asystenci
  klubowi dokładnie wtedy, gdy silnik ocenia spalone obsadą „klubowy”; czas VAR przy spalonym = doliczony czas silnika (1,2 min).
* **IFAB:** przekątna i linia asystenta (tekst „Positioning, movement and teamwork”); pozycje stałych fragmentów zmierzone z grafik IFAB
  (rożny, wolne, karny z/bez VAR, rzut od bramki, rozpoczęcie, seria karnych); sygnały z grafik Przepisu 5 i 6 (spalony 2a/2b/2c,
  prawa ręka, wait-and-see, gwizdek tylko tam, gdzie IFAB go wymaga); protokół VAR (check / VAR-only / OFR, sygnał TV, potem decyzja).
* **Kalibracja** (laboratorium 8 meczów × poziomy 1/4/9 na sekwencjach silnika): sędzia 9,2–9,7 km (badania 9–12 km), > 19,8 km/h 13–15%
  dystansu (badania 2–18,7%), średnio 15 m od piłki (optimum 11–15 m, maks. 20 m). Asystenci 4,3–4,5 km — poniżej źródeł (~5–7 km):
  luka laboratorium (uproszczona linia obrony), do sprawdzenia na odgrywaczu sesji 4.
* **Parytet 197–199:** zielony (skład wg szczebla = silnik, 4 kariery, ustawienie, sygnały, VAR, determinizm).
* **Dla sesji 4:** brak klipów `sedziaAut`, `asystentFaul`, `technicznyTablica`, wariantów spalonego bliższa/dalsza i odliczania 5 s —
  intencja niesie klip zastępczy z istniejących; rdzeń musi przekazać `zdarzenia` (Zdarzenie3D) i ciała sędziów w migawce.

## Obszar D — poprawki po przyjęciu (zlecenie głównej sesji, 23.12; sędziowie = obszar sesji 6)

* **(b) jedna kadra sędziów:** ziarno kadry (`generatorSedziow/kadra.ts`) bez nazwiska trenera — ten sam świat i klub → te same osoby
  w karierze menedżera i zawodnika. Strażnik: parytet 197 (zespół z nazwiskami równy w obu karierach). Zapisane kadry zachowują ziarno.
* **(c) jedno źródło prawdy:** `varMeczu()` (skład obsady wg Konwencji Sędziowskiej PZPN zał. 6: E, I liga, Puchar Polski od 1/32, Superpuchar)
  w symulacji (`mecz.ts`), meczu na żywo (start + przeliczenie po dopisaniu pucharu) i 3D; `bledySpalonegoMeczu()` — asystenci klubowi
  z obsady TEGO meczu (ta sama, którą widać w relacji i 3D). Strażniki 197: brak rozbieżności obsada/silnik na wszystkich szczeblach,
  PP 1/32 z VAR u klubu z niższej ligi, runda wstępna bez VAR.
* **(d) korzyść deterministyczna:** `komentarzKorzysci` z hasza klucza obsady, minuty i drużyny (bez `Math.random`). Strażnik 197.
* **(e) żółte kartki:** to nie logika sesji 6 — mecz na żywo w Ekstraklasie daje 4,77 żółtej przed sesją 6 (commit 317372f5) i 4,84 po
  (300 meczów, ta sama komenda). Symulacja ≈ na żywo ≈ wzorzec głównego laboratorium kalibracji **4,6 ± 0,6** ([E] Ekstraklasa 2018/19–2024/25,
  `scripts/laboratorium/wzorce.ts`). Laboratorium 3D sesji 4 ma inny wzorzec: **3,84** ([EK] 2024/25, sumy z ekstraklasa.org ÷ 306).
  **Konflikt wzorców** (4,6 vs 3,84; wcześniej podawane 3,67) — zgłoszony sesji 1; stałych kalibracji NIE zmieniam (zasada: konflikt → zgłoś).
  Oficjalnej liczby za 2025/26 nie udało się pobrać (ekstraklasa.org ładuje dane skryptem; fbref 403, footystats 403, worldfootball 402,
  90minut 503) — luka. Strażnik 197: żółte w symulacji i na żywo zgodne (±15%) i w normie laboratorium kalibracji.
* **Asystenci na odgrywaczu sesji 4** (`scripts/sedziowie3d/laboratorium3d.ts`, 4 mecze, Ekstraklasa, AI zawodników sesji 6): sędzia 10,78 km,
  > 19,8 km/h 1,82 km (16,9%), 17,0 m od piłki; **asystenci 5,72–6,14 km** (badania ~5–7 km). Przyspieszenie sędziego dopiero powyżej 26 m
  od piłki (> 80% czasu 5–30 m, Sensors 2021). Luka laboratorium uproszczonego zamknięta.
* Poprawka w obszarze parytetu 56 (§6, osobny commit): próba lis/rozgrywający 200 → 600 meczów (szum po zmianie kolejki losowania).

## Obszar E — asystent AUTO A–Z (zlecenie głównej sesji, 23.12)

* **Kontrola A–Z każdego trybu** (parytet 187): 6 trybów × rywal silny/słaby. XI wg przepisów, ławka, role zgodne z miejscem, 3 karnych
  i wykonawcy SFG w XI, kapitan z opaską, plan zmian w limicie i okienkach, plan pod tego rywala (inny w 6/6 trybach); ten sam świat → ta
  sama drużyna w karierze menedżera i u trenera AI w karierze zawodnika.
* **Znaleziony błąd ról:** tryb „oszczędzanie” dawał role uznane przez strażnika za sprzeczne (`regista` na DP, `boczny_of` na LO), choć
  `ROLE_SLOTU` je dopuszcza i to ich naturalne miejsca. Poprawione (`ROLE_MIEJSCA`). Testery `asystent-auto` (0 błędów) i `rola.ts` (160/160) zielone.
* **4 kariery 1:1, zmiany:** mecz symulowany ignorował plan zmian i ławkę asystenta; mecz grany menedżera z AUTO przy pustym planie nie robił
  zmian; w karierze zawodnika plan + drugi mechanizm. Teraz wszędzie: najpierw plan asystenta, potem ten sam mechanizm co trener AI w danym
  trybie (po ostatniej minucie planu), drużyna gracza przez `zmianaGracza` (przepisy). Zmęczony skład: plan 4, wykonane 3 w symulacji i 3 na żywo.
* **Ławka:** jedna funkcja `lawkaMeczu` w symulacji i na żywo. A/B szczebel 5 (3000 meczów): gole 3,60 / kartki 4,04 / gospodarze 46,6% — bez zmian.
* **Gra B:** nie pokazuje ustawiania składu; widoczne tylko zmiany w meczu (N6 0:50, N10 0:54) — po stronie oprawy 3D i sędziego technicznego.
* **Wydajność AI na profilach (23.12)** — Chromium z `Emulation.setCPUThrottlingRate`, te same migawki (60 sytuacji, Ekstraklasa):
  komputer — zawodnicy (22) 0,32 ms/tick, sędziowie 0,009 ms; **słaby iPhone (SE 2/XR, CPU ×4)** — 0,49 / 0,033 ms; **słaby Android
  (Mali-G52, 3–4 GB, CPU ×6)** — 1,03 / 0,060 ms. Nawet przy wywołaniu w każdej klatce ≈ 6% budżetu 16,7 ms (60 kl./s) na najsłabszym profilu.
  Pomiar spowolnieniem procesora — przybliżenie urządzenia (luka: pomiar na fizycznym telefonie).
* **Zgłoszone sesji 1:** kluby AI dobierają skład osobną funkcją (`autoSkladAI`), nie klockami asystenta. Koszty: plan asystenta 28–31 ms,
  przy jednej formacji 4,8 ms, `wybierzJedenastke` 1,4 ms, obecny dobór 0,07 ms na klub (144 kluby na kolejkę). Ujednolicenie = zmiana
  kalibracji świata — do decyzji sesji 1.

## Futsal i piłka plażowa — AI zawodnika i sędziów (zlecenie głównej sesji, 23.12)

* **Sędziowie** (`aiSedziow3d/hala.ts`): sędzia, drugi sędzia, trzeci sędzia, mierzący czas. Ustawienie z tekstu FIFA (Futsal Laws 2025/26 s. 137–151,
  Beach Soccer Laws 2024/25 s. 127–139): przekątna przy liniach bocznych, rożny, wolny, karny 6 m / 9 m, DFKSAF 10 m z trzecim sędzią, rozpoczęcie,
  rzut od bramki, gol (numer strzelca przy stoliku), lotny bramkarz (trzeci sędzia na linii końcowej), seria karnych. Sygnały z grafik futsalu:
  odliczanie 4 s (1–4 palce, wznowienia z listy przepisu, nie przy rozpoczęciu i karnym), piąty faul + sygnał dźwiękowy, czas.
* **AI zawodnika** (`aiZawodnika3d/hala.ts`): ten sam `decyzjeTicku`; kształt systemów 3-1 / 4-0 / 2-2 / 1-2-1, bramka 3 m / 5,5 m, bez spalonego,
  lotny bramkarz. 11-osobowa — bez zmian (parytet 190–196).
* **Parytet 199** rozszerzony (10 kontroli futsalu i plaży) — zielony.
* **Luki:** pozycje systemów halowych i prędkości sędziów hali = MODEL; brak pomiarów dystansu sędziów hali i xG futsalu/plaży; klipy studia
  ruchu dla sygnałów hali (sesja 4); brak meczu 3D futsalu/plaży w grze — moduły gotowe do podpięcia (sesja 3 / 4).

## Decyzje koordynatora 23.12: kartki i składy klubów AI

* **Kartki — jeden wzorzec:** najnowszy pełny sezon z oficjalnym źródłem. ekstraklasa.org (statystyki drużynowe): 2025/26 — 1215 żółtych i 44 czerwone
  w 306 meczach (3,97 i 0,14), 2024/25 — 1175 i 53 (3,84 i 0,17; liczba sesji 4 potwierdzona). Kalibracja Ekstraklasy (`kalibracja.ts`): symulacja
  1,35 → 1,13, mecz na żywo 1,42 → 1,20. Laboratorium (3000 + 600): żółte 3,88 / 3,99, czerwone 0,20 / 0,19, gole 2,78 / 2,75. Wzorce laboratorium:
  [EK], tolerancja ± 0,4. Strażnik 197 (pary z terminarza): symulacja 3,90, na żywo 3,60 — w paśmie. Mecz 3D gra sekwencje na żywo. Do sesji 4:
  wzorzec laboratorium 3D 3,84 → 3,97 (ich plik).
* **Składy klubów AI** — rdzeń oceny asystenta (`skladKlubuAI`): 0,88 ms na klub, 149/149 wg przepisów, siła jak dawniej (0,28%); strażnik 187.
  Pełny plan asystenta dla rywala gracza — nie zrobiony (uzasadnienie w README generatorTaktyki).

## Kształt drużyny, linia spalonego, rozegranie bramkarza (kolejka głównej sesji)

Pomiar `scripts/mecz3d-ai/ksztalt.ts` na odgrywaczu sesji 4, 4 mecze, 43 s:
- posiadanie 38,1 × 50,8 m (PLOS ONE: 38 m długości);
- obrona 34,0 × 40,9 m;
- linia obrony przy piłce w środkowej tercji 35,0 m (średni blok 35–45 m);
- piłka 12,6 m przed linią.

Wszystko mieści się w danych, więc bez zmian w kodzie gry. Bramkarz zagrywa 34% podań na ≥ 32 m, a Opta podaje 47,0% (PL 2024/25). Decyduje o tym rdzeń sesji 4, bo intencje nosiciela piłki są pomijane. Zgłoszone, bez własnego wariantu. Szczegóły: README aiZawodnika3d.

## Przejścia z `posiadanieOd` (rdzeń sesji 4, 5d4f8eefb)

Po podpięciu pola sprinty skoczyły do 99, a bieg > 20 km/h do 1912 m. Przyczyną było częste przejście i stare, szybkie tempo długiego dojścia.

Zmiany:
- okno 5 s (Bauer & Anzer 2021);
- sprint w przejściu, gdy cel jest dalej niż 35 m;
- nachylenie długiego dojścia 0,14 → 0,04 (po pomiarze SFG).

Przegląd 8 wariantów po 20 meczów, potem 40 meczów:
- dystans 10,47 km, > 20 km/h 834 m, sprinty 50,5, wszystko w normie (przy 0,06: 10,49 / 983 / 50,7);
- gole 3,02 bez zmian;
- parytet 1399 ✓ 0 ✗.

## Stałe fragmenty w 3D — rdzeń nie przekazuje `przepis`

`aiZewnetrzne` w odgrywaczu sesji 4 nie wypełnia `MigawkaSwiata.przepis`, więc plan SFG (mur, krycie przy rożnych, krótki rożny, zasłona) nie działa w 3D. Dziś przy wolnym w strefie strzału w 17 z 20 przypadków rywal stoi bliżej niż 9,15 m (Przepis 13).

Sprawdziłem propozycję w worktree, w pliku sesji 4 tylko lokalnie. Zawiera 3 linie:
- pole `sfgAkt` ustawiane przy zadaniu `przerwa` typu rożny / wolny / karny / aut;
- w migawce `przepis: sfgAkt`, gdy `stoi > 0`.

Wyniki z polem (8 meczów):
- rożne: 4,1 atakujących i 7,1 broniących w polu karnym;
- mur 3,9 zawodnika, najbliższy rywal 9,6 m;
- 1 z 20 wolnych bliżej niż 8,65 m.

Lab 40 meczów z polem: dystans 10,81 km, > 20 km/h 989 m, sprinty 50,1, gole 3,02, parytet 3D = silnik. Po mojej stronie dodałem tempo dojścia przy SFG ≤ 5 m/s; bez niego > 20 km/h wynosiło 1552 m. Narzędzie: `scripts/mecz3d-ai/sfg.ts`.

## Kolejka 23.12: wyzwalacze pressingu, linia obrony, trener AI w meczu

- **Wyzwalacze pressingu:** `wyzwalaczPressingu` (4 sygnały z migawki) trafia do API taktyki. Wcześniej pole `wyzwalacz` nie było wypełniane, więc instrukcje „pressing na sygnał” i „pressuj bramkarza” nie działały w 3D. Parytet 193 ma +5 kontroli.
- **Linia obrony:** wychodzi przy podaniu do tyłu i krytej piłce (o 3 m, przy pułapce 6 m), cofa się o 4 m przy piłce bez nacisku. Pole `pulapkaOfsajdowa` jest teraz używane. Lab 40 meczów: ruch w normie, kształt bez zmian.
- **Trener AI w meczu** (kod sesji 1, tylko pomiar). Mecze na żywo, 6 kolejek:
  - zmiany na drużynę: Ekstraklasa 4,27, poziom 3 4,62, poziom 6 5,07 (zmiany powrotne);
  - Opta Analyst: 8,3 zmiany na mecz w Premier League 2024/25, czyli 4,15 na drużynę;
  - 5 zmian w 67% meczów (Substack, nie Opta: 42,5% w PL 2023/24 — źródło słabe, bez kalibracji);
  - pierwsza zmiana średnio w 52. minucie (brak danych porównawczych).
  
  Bez zmian w kodzie.

## Kariera zawodnika i SFG w hali

- **Koledzy gracza:** akcja `wolaPilke` (jeden kolega woła, 40/40 migawek), odstęp ≥ 6 m od zawodnika gracza. Parytet 192 ma +2 kontrole. Do sesji 4: gest albo okrzyk dla `wolaPilke`.
- **SFG futsal / plaża** wg tekstu FIFA:
  - 5 m od piłki;
  - mur w futsalu, bez muru na plaży;
  - za linią piłki na plaży;
  - karny poza polem i za punktem.
  
  Parytet 199 ma +3 kontrole (10/10 sytuacji). Luka: DFKSAF — brak rodzaju w migawce.

## Rozegranie bramkarza w AI sesji 6 (prośba sesji 4)

Sesja 4 (e4b8bb7b8) przekazuje decyzję nosiciela do rdzenia. Moje AI dawało bramkarzowi tylko krótkie podania. Powody:
- przy podaniu „ktokolwiek” celowało w odbiorcę z sekwencji;
- przy wolnym wyborze bramkarz prowadził piłkę (227 z 773 decyzji).

Zmiany:
- bramkarz bez prowadzenia i dryblingu;
- swobodny wybór przy kto = „?”;
- premia za długie podanie do przodu 0,026 × styl.

Lab sesji 4, 40 meczów, `DLUGIE_BRAMKARZA` = 0:
- podania bramkarza ≥ 32 m: 45,1% (norma 47 ± 5);
- podania 970, celność 82,3%, gole 3,02;
- dystans 10,08 km, > 20 km/h 756 m, sprinty 44,1;
- parytet 3D = silnik.

Parytet 191 ma +1 kontrolę. Sesja 4 może usunąć stałą. Bez tego oba mechanizmy się sumują.

## Klipy sygnałów sędziów (studio ruchu sesji 4)

`sedziaAut`, `asystentFaul` i `technicznyTablica` działają już bez zastępczych. Futsalowe sygnały mają nazwy z GLB: `futsalOdliczanie`, `futsalCzas`.

Luki:
- `asystentWrzut`: studio ma tylko warianty L/P, a renderer nie dobiera wariantu, więc do tego czasu klip zastępczy `asystentChoragiewka`;
- piąty faul akumulowany: grafika „Fifth accumulated foul” w *Futsal Laws of the Game 2025/26*, Practical Guidelines, Signalling, s. 127 — jedna ręka wyprostowana wysoko nad głową, lekko w bok, otwarta dłoń z rozłożonymi pięcioma palcami, druga ręka wzdłuż ciała;
- tekst s. 165 („Assistant referee signals (mandatory)”): asystenci (trzeci sędzia i mierzący czas) „must give the signals for a team’s fifth accumulated foul … indicating with their arms the bench of the team that has committed its fifth accumulated foul”;
- faul akumulowany po korzyści (sygnał do mierzącego czas i trzeciego sędziego, gdy piłka wyjdzie z gry): s. 129. Kroki I–II: przedramiona poziomo jedno nad drugim przed klatką, ruch na zmianę w górę i w dół (oba warianty). Krok III: jedna ręka w górze z wyprostowanym palcem wskazującym, druga poziomo w bok, w stronę faulującej drużyny (dwa warianty lustrzane).

## Kolejka (7)–(11)

- **(7) DFKSAF:** rodzaj `dfksaf` w `PrzepisMigawki` i `StalyFragment`; ustawienie wg Przepisu 13 s. 96 (bez muru, 5 m, za piłką, poza polem karnym). W 11-os. traktowany jak wolny. Do sesji 4: podawać rodzaj w migawce hali.
- **(8) Lotny bramkarz:** „U” 5 na 4 na połowie rywala, sprint do bramki po stracie, decyzja `uzyjLotnegoBramkarza` (MODEL; FIFA TSG 2024: 4,2% / 6,5%).
- **(9) Plaża:** przewrotka i wolej (`technika`), podania górą na piasku (FIFA TSG 2024: 245 przewrotek w 16 meczach). N1–N14 nie pokazują plaży.
- **(10) Rzut od bramki:** Przepis 16, krótko albo długo z instrukcji „wznowienie” (wrzut z Przepisem 15.2 był już wcześniej).
- **(11) Bramkarz sam na sam:** skraca kąt (4,2 m przy piłce 12 m), gotowość przed strzałem, wyjście do wypuszczonej piłki.

Lab sesji 4 (40 meczów, `DLUGIE_BRAMKARZA` = 0):
- gole 3,02, podania 970, celność 82,2%, faule 26,5, spalone 3,3;
- dystans 10,07 km, > 20 km/h 753 m, sprinty 43,7;
- podania bramkarza ≥ 32 m 44,4%;
- parytet 3D = silnik.

## G6-31: bieg wg pozycji (Bradley i in. 2009) i odliczanie 5 s sędziego

**Bieg > 14,4 km/h na 90 min** (przed → po, Bradley 2009):
- boczni pomocnicy: 4156 → 3136 m (3138);
- środkowi pomocnicy: 4224 → 3125 m (2825);
- boczni obrońcy: 3478 → 2538 m (2605);
- napastnicy: 3538 → 2386 m (2341);
- środkowi obrońcy: 3076 → 1939 m (1834).

Zmiany: tempo dojścia 0,3 / 0,07 i mnożniki pozycji (MODEL). Lab 40 meczów: 9,82 km, > 20 km/h 713 m, sprinty 43,5, podania bramkarza ≥ 32 m 50,6%, wszystko w normie.

**Odliczanie 5 s** (e14b17fbe), klip `sedziaOdliczanie` z licznikiem 5 → 1:
- bramkarz z piłką w rękach od 3. do 8. s (IFAB 12.3);
- celowe opóźnianie wrzutu i rzutu od bramki, z gwizdkiem (IFAB 15.2 / 16.2).

**Regresja świeżości w karierze zawodnika** (e4322c6fe): plan asystenta działa tylko w karierze menedżera. latka203 G: 57,4% wobec 67,6% (limit 15 pp).

## G6-52…G6-55: bramkarz gracza, zmęczenie w 3D, zmiany w autogrze (23.12)

| Punkt | Commit | Było → jest | Źródło |
|---|---|---|---|
| G6-53 zmęczenie w tempie AI 3D | ff31bddc3 | bieg > 14,4 km/h, ostatnie 15 vs pierwsze 15 min: −6% → −22% | Bradley i in. 2009 (−20…−26%) |
| G6-52 bramkarz gracza z piłką | b4d0600b1 | stoperzy na boki pola karnego 0 → 30/30, pole bramkowe wolne | IFAB Przepis 1; MODEL |
| G6-54 sprinty 75–90′ | 324975b1f | pomiar −5% (dane −15…−30%); poprawki AI w szumie → nie wprowadzone, przekazane sesji 4 (vMax rdzenia) | Bradley 2009 |
| G6-55 kondycja z silnika w 3D | bff60ee8e | zmęczony w silniku (40) wolniej w 3D 0/111 → 111/111 | kondycja silnika |

| G6-57 wybór wznowienia bramkarza gracza | e860bd49b | wykop → koledzy pod wykop 0/30 → 30/30 (pole `zamiarBramkarza`, wypełnia rdzeń sesji 4) | IFAB Przepis 11; MODEL |
| G6-58 lotny bramkarz gracza (futsal) | b93929a7c | w bramce: system 5 na 4 → zwykły | MODEL |
| G6-60 poprawka G6-52/57 w hali | 95252eab6 | cele 11-osobowe na boisku 40 × 20 → system hali | IFAB Przepis 1 |
| G6-62 wprowadzenie ręką, plaża bez wykopu z rąk | 86d80ee3d, 225f59268 | rzut od bramki w hali: kopnięcie → wyrzut; plaża ≥ 30 m: wykop → wyrzut | Piłka Plażowa FIFA 2024/25 P16 s. 104, P12 s. 75; Futsal FIFA 2025/26 P16 s. 111 |
| G6-63 wydajność A/B | — | ten sam stan.json, 3 przebiegi: mediana iPhone ×4 1,20 → 0,79, Android ×6 0,93 → 0,98 ms/tick (rozrzut) | pomiar |
| G6-64 bramkarz hali 4 s | b5f4664df | test 6/6 (AI już zgodne, bez zmiany kodu) | P12 plaży s. 75, futsalu s. 76 |
| G6-66 pomiar wydajności w repo | ef88a7580 | rozgrzewka 500 ticków + mediana z 5: rozrzut Android ×6 ±100% → ±6% (0,53–0,59 ms/tick) | `scripts/mecz3d-ai/wydajnosc` |
| G6-67 sankcja za wykop z rąk (plaża) | — | 3D: przewinienie nie występuje (od G6-62). W silniku sesji 3 go nie ma; brak danych o częstości, bez modelu na oko | P12 plaży s. 75 |

* **Uzgodnienie BR ≥ 32 m z sesją 4:** czysty aac74d69d 29,9%, po scaleniu z tą gałęzią 45,5% (norma 47 ± 5). Różnica tylko w
  `BAZA_DLUGIE_BR` (−0,01 na stanie sesji 4, +0,03 tutaj).
* **Zmiany w autogrze (zgłoszenie sesji 3):** `dograjDoKonca` ustawia `m.asystent` na czas autogry. Pomiar (EK, 300 par, gracz − ta sama
  drużyna AI): −0,05:−0,20 → −0,14:−0,05, zmiany 0,03 → 3,91 na mecz (AI 3,92). Kod przekazany sesji 3, bo hak `zmieniaGracz` jest na
  jej gałęzi. Zostaje −0,14 w strzelonych (nie zmiany ani taktyka trenera) — do sprawdzenia przez sesję 3.

## 23.12 wieczór: 1:1 karier, charakter z DNA, rezerwy (2.1.20)

| Punkt | Commit | Było → jest |
|---|---|---|
| G6-77 (i) plan zmian asystenta w karierze zawodnika | 54337affa | kariera zawodnika vs widok menedżera: inny wynik meczu → ten sam |
| G6-77 (iii) kadra sędziów bez klubu gracza | b65b78105 | sędziowie tego samego meczu w obu karierach: różni → ci sami; „kosa” zielona (z d588ec0c3 sesji 2) |
| pogoda bez klubu gracza | bf0fe41fb | ziarno pogody: klub gracza → ścieżka świata |
| 5×5 (FIFA Futsal Coaching Manual 11.3.1) | e5615f129 | 4-0 w linii, 1-3, systemHaliAuto (pivot → 3-1) |
| charakter z DNA, luki 1, 2, 4 | 89b6b5180 | charakter z nazwiska → z DNA; 3521 osób, 0 powtórzeń wektora |
| charakter prezesa, wiek agenta | e67a3c447 | próg zwolnienia ±4 pkt (MODEL); agent 40 lat → 30–64 z DNA |
| agent w negocjacjach | b98e00ac5 | próg ±0,03, cierpliwość ±1 runda (MODEL) |
| Cracovia II | af5bee7f4 | 30-2-2 (seria 22) → 27-4-3 / 27-2-5; tester rezerw ✓, rezerwy śr. 0,44 |

Cofnięte (błędne założenie, kariera zawodnika = asystent AUTO na s.taktyka): G6-75 kluczKlubu, ręczne sloty (65dc2b796).

## Znalezione u innych (przegląd ostatniego wydania, https://mcpelle.github.io/Dziewiatka/, 22.12)

* Wydanie ładuje się bez błędów strony i konsoli (przeglądarka 1600 px i iPhone 390×844).
* **Ekran startowy (menu główne):** sylwetka piłkarza w grafice nagłówka złożona z kanciastych prostokątów (tułów, ręce, nogi) —
  niezgodne z D5 (zero kanciastych / zastępczych kształtów). Właściciel ekranu startowego / grafiki menu — do przekazania przez sesję główną.

* **(23.12) wydanie, ekran startowy (iPhone 390 i 1600 px, bez błędów strony/konsoli):** budynki wokół stadionu w nagłówku 3D to ciemne
  prostopadłościany (D5 — kanciaste kształty). Właściciel otoczenia stadionu: sesja 7.
* **(23.12, obszar D) generatorSedziow:** różne nazwiska sędziów w karierze menedżera i zawodnika — NAPRAWIONE (patrz „Obszar D — poprawki”).
* **(23.12) obsada vs silnik:** `obsadaNaMecz` może ustawić `spoleczni = true` przy braku wolnych asystentów (obsada.ts ok. l. 268), gdy silnik
  (`bledySpalonego`) ocenia spalone obsadą pełną; Puchar Polski od 1/32 ma VAR w `skladObsady`, a silnik daje VAR tylko wg poziomu (`m.var = poziom ≤ 2`).
  3D idzie za silnikiem; `rozbieznoscObsady()` to wykrywa.
* **(23.12) `komentarzKorzysci`** (generatorSedziow/obsada.ts) losuje `Math.random` — korzyść nie jest powtarzalna z ziarna meczu.

Zgodność z WSPOLNE_ZASADY: OK / odstępstwa: haki w cudzych modułach (mecz.ts, meczNaZywo.ts, przepisyIfab — sesja 1; KarieraZawodnika.tsx —
sesja 2; tozsamosc.ts) jako minimalne, opisane hooki — do zatwierdzenia przez główny wątek; liczby IFAB dopisane do modułu przepisyIfab
(jedno miejsce, import), nie przepisane.

## 2.1.20 (24.12) — luki modelu i kalibracje rynku / taktyki

* **Luka modelu (do PRZEKAZANIE):** brak wypożyczeń z zagranicy — kluby Ekstraklasy nie dostają wypożyczeń (0 na sezon
  przez 10 sezonów, `scripts/ekonomia-rownowaga/rynekDziesiec.ts`), bo w grze wypożycza się tylko od klubu wyższego szczebla,
  a klubów zagranicznych wypożyczających nie ma. W rzeczywistości Ekstraklasa przyjmuje wypożyczenia z lig zagranicznych.
* **Za nisko:** przychody transferowe Ekstraklasy w grze ~70–100 mln zł/sezon (krajowo 61–68 mln + za granicę 9–31 mln) wobec
  220–301 mln zł w raportach Grant Thornton / Ekstraklasa SA (2024/25–2025/26) — kalibracja sprzedaży za granicę do decyzji.
* Zrobione: limit 4 wypożyczeń na sezon w klubach AI III ligi, rzadkie wykupy klauzul przez AI w Ekstraklasie, waga kształtu ×2
  (efekt dobrego dopasowania ≈ +0,1 bramki/mecz, średnia bramek w ligach bez zmian), rotacja asystenta 97,9–98,4%.

## 2.1.21 (24.12) — dopełnienie składu (B2) bez własnego walkowera
- Walkower przy < 7 zawodnikach (IFAB Przepis 3) jest jeden: ścieżka meczu S4 (ba6c2b610). Wersję S6 z sezon.zagrajKolejke i meczNaZywo usunięto.
- S6 zostawia tylko dopełnienie do 11 (I zespół → akademia 16+ → rezerwy) i zawodnika z pola w bramce (skladMinimum.dopelnijSklad).
- Luka (do PRZEKAZANIA): brak dokładnego źródła PZPN, od jakiego wieku wychowanek z własnej akademii może zagrać w seniorach bez osobnego potwierdzenia. MODEL: junior 16+ z akademii klubu jest już zarejestrowany w klubie — bez osobnej karty (usunięto extranet.kartaWychowanka).
