# Awatary — realistyczne, unikalne i starzejące się twarze wszystkich osób

Twarz każdej osoby (zawodnik, junior, trener, sztab, sędzia, prezes, dziennikarz, kibic, steward, policjant…) powstaje z jej DNA
(`src/engine/dna.ts`) w jednym miejscu: `src/ui/three/twarzParametry.ts` → portret 3D (`src/ui/three/twarz3d.ts`) i twarze modeli
w scenach 3D (`twarzModelu.ts`). Wiek zmienia wygląd przez generator starzenia (`src/engine/generatorStarzenia/`):
siwienie (skronie → całość, broda wcześniej, brwi najpóźniej), łysienie wg skali Norwooda, zmarszczki wg regionów, opadanie tkanek,
**tusza z wiekiem** (`StarzenieTwarzy.tusza`) i **styl w czasie** (`styl.ts`: fryzura i zarost zmieniają się etapami życia).

Zasoby: głowa z MakeHuman/MPFB (CC0) przygotowana w Blenderze; wszystko inne proceduralnie (shader).

## Fryzury — karty włosów (`src/ui/three/wlosy/`, WERSJA 14)
- `karty.ts` — własny generator kart włosów (wstęgi z alfą) wyrastających ze skóry głowy według maski linii włosów osoby
  (zakola, łysina, gęstość); korzenie przy linii czoła są krótsze i cieńsze → miękkie przejście bez krawędzi „czepka”.
  Kolizje: mapa promieniowa czaszki, walec szyi, mapa wysokości barków. Karty idą za morfami głowy (najbliższy wierzchołek skóry).
  20 stylów (`STYLE_KART`): męskie — krótko, krótkie boki/dłuższa góra, undercut, zaczesane, przedziałek, grzywka, kręcone, afro, kok, dredy;
  damskie — długie proste, fale, kręcone, kucyk, warkocz, bob, bob podwinięty, pixie, afro, kok. Buzz cut / maszynka i ogolona głowa
  zostają malowane na skórze (shader), bez geometrii.
- `tekstura.ts` — atlas pasm rysowany na płótnie przy pierwszym użyciu (384×256, 6 kolumn: cienkie, kępki, fale, loki, warkocz, dredy).
- `wlosyModelu.ts` — te same karty w LOD 0,35 na modelach w scenach 3D (`twarzModelu.ts`, kość głowy, `alphaTest`).
- Rozmiar w paczce: 0 bajtów zasobów (wszystko liczone w locie); stare proxy MakeHuman `src/ui/three/zasoby/wlosy3d.ts` (~0,5 MB)
  nie są już importowane. Generowanie: 20–225 ms na fryzurę (raz, pamięć podręczna), 5–26 tys. wierzchołków w portrecie, ≤ 6,5 tys. w scenie.
- Mapowanie stylu: `fryzura3d()` w `twarzParametry.ts` (kod fryzury z `styl.ts` + kręcone/ciemne włosy + wiek + ziarno). Żadnych zdjęć ani twarzy
prawdziwych osób. Licencja widoczna wyłącznie na ekranie licencji (`src/ui/AutorzyZdjec.tsx`).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/awatary/tester.ts [liczba]          # styl w czasie, tusza, determinizm, ciągłość, rozkłady wg wieku, życiorysy wyglądu
node scripts/awatary/arkusz.mjs 30                   # arkusz 30 różnych osób (wiek, płeć, pochodzenie, role) + czas renderu
node scripts/awatary/arkusz.mjs wiek --osoby 1,4     # te same osoby w wieku 18/25/32/40/55/70
node scripts/awatary/scena.mjs                       # fryzury z kart na modelach w scenie 3D + pomiar klatki (22 postaci)
```
Wyniki PNG (deviceScaleFactor 2): `scratchpad/awatary/` (albo `$AWATARY_TMP`).

Zmiana wyglądu = podbij `WERSJA` w `twarzParametry.ts` (klucz portretu, obecnie 14) i nazwę bazy `BAZA_PORTRETOW` w `twarz3d.ts` (obecnie `dziewiatka-portrety3d-v4`)
(stara baza jest usuwana, portrety renderują się od nowa).
