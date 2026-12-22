# Wspólne zasady wszystkich działów (obowiązują sesje 1–5 i agentów)

Jedno źródło prawdy. Przed każdym etapem przeczytaj (git fetch origin claude/wspolne-zasady). Sprzeczność z tym plikiem = błąd do naprawy.

## 1. Kto jest właścicielem czego (nikt nie robi „własnej wersji” cudzej rzeczy)
| Rzecz | Właściciel | Inni |
|---|---|---|
| Stroje: koszulka, spodenki, getry, korki, opaska, kołnierz, ochraniacze, rękawice, bielizna termoaktywna (lajkry) — kształt, wymiary, tekstury | agent 4K (sesja 1, `jakosc4k`, `pilkarzModel`, `wzorStroju`, `kolnierz*`, `bielizna3d`) | TYLKO przez jego API, bez własnych wymiarów/kształtów |
| Ciało i twarz człowieka, szkielet, LOD tłumu | sesja 5 (`claude/sesja5-postac`) | przez API szkieletu/modelu |
| Mecz 3D: kamera, sterowanie, fizyka, animacje, AI, reżyser, laboratorium | sesja 4 (`claude/sesja4-mecz`) | — |
| Silnik meczu (wyniki): `mecz.ts`, `meczNaZywo.ts`; przepisy IFAB | sesja 1 (agent ifab) | sesja 4 kalibruje się DO niego |
| Kariery, zapis, UI kariery, trening, rozwój, zdrowie | sesja 2 | — |
| Hala i plaża | sesja 3 | — |
| Rejestr ludzi przy meczu (DNA, kto gdzie) | sesja 1 (agent ludzie) | sesja 5 daje model wg DNA |
Potrzebujesz zmiany w cudzym obszarze → minimalny hak opisany w commicie albo prośba do głównego wątku.

## 2. Stroje — zasady wspólne (dotyczą każdej postaci w każdym dziale)
- Strój zakłada się WYŁĄCZNIE funkcjami agenta 4K; żaden dział nie modeluje własnych spodenek/koszulek/getrów.
- Bielizna termoaktywna (lajkry/spodenki pod spodem): NIGDY nie wystaje spod spodenek (decyzja gracza 22.12). Kolor zgodny z kolorem spodenek (IFAB Przepis 4). Pod koszulką: kolor rękawa (IFAB Przepis 4).
- Kołnierz zawsze zapięty pod szyję, zero rozcięć i zero szpar między kołnierzem a koszulką (decyzja gracza 22.12).
- Opaska kapitana dociśnięta do ręki, zero szpary (decyzja gracza 22.12).
- Korki: realistyczne buty piłkarskie (cholewka, podeszwa, kołki), nigdy „laczki”.
- Długość spodenek, getrów, rękawów: jedna definicja w module agenta 4K (z opisem źródła/modelu w jego README); inne działy jej nie nadpisują.

## 3. Wymiary z przepisów (IFAB Laws of the Game 2026/27) — jedna wartość wszędzie
- Bramka: 7,32 m × 2,44 m (Przepis 1); linie ≤ 12 cm szerokości (Przepis 1).
- Piłka nr 5: obwód 68–70 cm, masa 410–450 g, ciśnienie 0,6–1,1 atm (Przepis 2).
- Wymiary boiska z danych stadionu (OSM/regulamin), nie zmyślane.
Liczby przepisowe trzymaj w jednym module (`przepisyIfab` — sesja 1), importuj zamiast przepisywać.

## 4. Jakość (decyzje gracza)
- Wszystko w 4K (źródła do 4096), profil najwyższy „4K”; słabe telefony tylko automatycznie obniżają.
- Wzorzec: iPhone 17 Pro Max, 60 kl./s, WebGPU (+ WebGL2 zapas), przeglądarka/PWA, darmowo.
- ZERO kanciastych/zastępczych kształtów na każdym poziomie LOD. Rzecz tymczasowa nie wchodzi do wydania.
- Poziom realizmu i mechaniki = filmiki gracza (opis tekstowy: `docs/FILMY_WZORCOWE.md`, specyfikacja: `docs/FILMY_ANALIZA.md` gdy dojdzie). Nasz wygląd, nic nie kopiujemy.
- Darmowe narzędzia faktycznie używane: Blender (headless), MakeHuman CC0, Rapier, basisu/KTX2, gltf-transform. Bez Mixamo, bez skanów/zdjęć prawdziwych ludzi, bez danych „tylko niekomercyjnie”.
- Każdy zrzut sprawdź sam przed wysłaniem.

## 5. Jeden organizm
- 4 kariery 1:1 (menedżer sym./grany, zawodnik sym./grany), jeden silnik, determinizm z ziarna.
- KROK 0: organ + źródło w README, nie w UI; NIC NIE ZMYŚLAMY.
- Unikalność ludzi 100% (bariera parytetu 86).
