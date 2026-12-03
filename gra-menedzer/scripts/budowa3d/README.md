# Budowa 3D — sylwetki z prawdziwego wzrostu i wagi

Każda postać 3D (zawodnik, bramkarz, trener, sztab, sędzia, kibic, ochrona, policja) ma **dokładnie swój wzrost**
(1 jednostka = 1 m, czubek głowy nad podeszwą) i **szerokość ciała z wagi/BMI i somatotypu** — jedno źródło liczb:
`src/engine/budowa.ts` / `src/engine/budowaGra.ts` (te same cm i kg co w profilu).

Kod: `src/ui/three/sylwetka3d.ts`, wołany w `stworzModel` (`pilkarzModel.ts`):

- wysokość: skala całej postaci tak, by czubek głowy = wzrost + podeszwa; głowa rośnie wolniej (~wzrost^0,3),
  więc 160 cm ma względnie większą głowę niż 198 cm; nogi skalują się jak postać (stopy zostają na murawie),
  osobnicze proporcje nogi/tułów z DNA idą w długość tułowia;
- szerokość: przekrój ciała = √(BMI / (23·skala)); brzuszek (BMI > 24,5, mocniej u endomorfików) — głębsza talia
  i dolna klatka, szersze biodra i uda; „szczypiorek” (ektomorfik) — smukłe kończyny; mezomorfik — barki, ramiona;
  skale kości z kompensacją skali rodzica (gruby brzuch nie pogrubia głowy ani rąk);
- stroje dopasowują się same (koszulka, spodenki, numer na plecach są skórowane na tym samym szkielecie);
- ruch: długość kroku i kadencja wynikają ze skali (faza kroku z przebytej drogi / długość nogi); ciężsi dłużej
  ruszają i hamują (`bezwl` wydłuża klipy „przyspieszenie”/„hamowanie”); wyskok do główki ± ze skoczności i wagi;
  masywni mają lekko odwiedzione ramiona;
- cień (koło pod postacią) i separacja zawodników w meczu (`promien`) z obrysu ciała;
- trybuny: skala instancji kibica z `osobaTla("kibic", …)` (także dzieci i młodzież).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/budowa3d/test.ts                      # liczby: przykłady, przekrój lig, kibice (bez WebGL)
node scripts/budowa3d/szereg.mjs przod bok blisko     # zrzuty (Playwright, SwiftShader, deviceScaleFactor 1)
node scripts/budowa3d/szereg.mjs glowka jeden:0       # szczyt wyskoku do główki; zbliżenie osoby nr 0
```

Zrzuty: `scratchpad/budowa3d/szereg_<widok>.png` (albo `$BUDOWA3D_TMP`). Czerwone kreski = deklarowany wzrost,
pod postaciami: budowa, skala, szerokość, bezwładność, wyskok i zmierzony czubek głowy.

Widoki: `przod`, `bok`, `tyl`, `blisko`, `jeden:<i>`, `twarz:<i>` (zbliżenie oczu), `bieg` (3,2 m/s), `sprint` (6,5 m/s), `glowka`.
Diagnostyka (zmienne środowiska): `CYWILE=1` — piłkarz obok modelu cywila (rola zawodnika, kibic, trener) do porównania
postawy; `BEZMORF=1` — twarze bez morfów. Wynik JSON zawiera m.in. `pochyl` (kąt kości od pionu, stopnie), `cykl`
(długość cyklu kroku w m), wagi klipów.

Oczy i okulary (`twarzModelu.ts`): zdecymowany model ma dziury w powierzchni twarzy wokół oczu — wnętrze oczodołu
jest przesuwane tuż za twarz (`zalepOczodoly`), oko malowane w shaderze ma szparę w kształcie migdała z powiekami;
okulary są osadzane w układzie kości głowy z macierzy wiązania (skale kości z budowy ciała ich nie przesuwają).
