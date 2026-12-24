# Stadion 3D — API dla innych scen (sesja 7)

Krótka notka dla sesji 3 (hala futsalu, plaża) i każdej sceny, która chce trybun, ławek, masztów i band ze stadionu
zamiast uproszczonych własnych. Wszystko poniżej jest w `src/ui/three/`, buduje `THREE.Group` w metrach, oś Y w górę,
środek boiska w (0, 0, 0). Tryb `lekka` = telefon (mniej geometrii, bez cieni, krzesełka jednym poziomem LOD).

## Trybuny
- **`zbudujTrybuneModulowa(o)`** (`trybuny3d.ts`): jedna trybuna na prostej z rzędami, przejściami ze stopniami, krzesełkami 3D (LOD w kawałkach ~30 m) i miejscami kibiców.
  - Opcje:
    - `st` (`"S" | "N" | "W" | "E"`);
    - `front`: odległość frontu od środka;
    - `dl`: długość;
    - `rzedy`;
    - `y0`: wysokość pierwszego stopnia;
    - `krzeselka`: paleta kolorów;
    - `wzor`: `"jednolity" | "sektory" | "pasy" | "mozaika"`;
    - `rusztowanie`: trybuna tymczasowa (plaża, wydarzenia), stopnie na rurach, otwarty tył, poręcz tylna;
    - `barierka`: balustrada przed pierwszym rzędem (hala: rzędy przy samym boisku);
    - `lekka`, `ziarno`, `mat`.
  - Zwraca `{ grupa, miejsca }`. `miejsca` ma kształt `MiejscaKibicow`, który przyjmuje tłum sesji 5.
- **`zbudujTrybuny(ks, poj, mat, opcje, ziarno)`**: cały stadion z kształtu `KsztaltStadionu`: boki, narożniki (misa), dach z kratownicą, naświetlacze pod dachem, vomitoria, loże.
  - Zwraca `Trybuny3D`, w tym `miejsca`, `glowiceDachu` (położenia jupiterów dla `oswietlenieTV`) i `zasieg`.
- Klocki: `Geo` (siatka z kolorami wierzchołków, `quadF` z AO), `belka(g, A, B, w, kolor)` (stal, poręcze), `kolor`, `paletaMiejsc`, `MIEJSCE` (0,55 m).
- Wymiary według Green Guide (SGSA, wyd. 6): przejście co 28 miejsc, rząd 0,8 m.

## Ławki, sędzia techniczny, maszty
- **`zbudujLawkeRezerwowych(sx, uklad, kolorFotela, lekka)`** (`lawkaRezerwowych3d.ts`): wiata z poliwęglanu i fotele.
  - `sx`: −1 gospodarze, +1 goście.
  - `uklad`: `UkladLawek { miejsca, naOsobe, odLinii, srodek? }`, ten sam kształt co `lawkiSzczebla` sesji 4.
  - Fotele mają materiał `"krzeslo"`, więc w meczu chowa je `schowajKrzeslaWiaty`.
- **`zbudujStanowiskoCzwartego(lekka, uklad)`**: stolik i krzesło między ławkami (UEFA SIR 2025, art. 8.04).
- **`zbudujMaszt(h, rzedy, kolumny, lekka)`** (`maszt3d.ts`): maszt z ramą naświetlaczy patrzących w −Z.
  - Obróć go na środek pola: `rotation.y = atan2(x, z)`.
  - Szyby mają materiał `"lampa"`: jarzenie ustaw w `emissiveIntensity`.
  - Dla poświaty dodaj znacznik `Object3D` nad ramą do `reflektory`.

## Bandy
- **`zbudujBandy(sponsorzy, led, odl, paleta?, czasy?, pole?)`** (`stadion3d.ts`): bandy wokół pola `pole = { dl, sz }`, np. hala 40 × 20, w odległości `odl` od linii.
  - `led = true`: ekran LED 4K z rotacją. Plansze to nazwy marek z `sponsorzyBand(s, klub)`, a czasy z `rotacjaBand(s, klub)`.
  - Materiał emisyjny, więc bloom łapie go w composerze sceny.
  - `ledy.gol(tlo, akcent, napis)`: napis gola. Treść: `trescLedGola` z `engine/reklamyStadionu/ledTresc.ts`.
  - `ledy.aktualizuj(dt)` wołać co klatkę.
- Plan band według szczebla i rozgrywek (LED / drukowane / banery, stadion „czysty” UEFA): `planBand(s, klub)` (`sponsorzyStadionu3d.ts`).

## Otoczenie
- `zbudujOtoczenieKlubu(klub, typ, r, R0, mat, opcje, orbita, strefa)` (`otoczenie3d.ts`): otoczenie z OpenStreetMap (moduł `otoczenie/`, każdy klub gry ma dane), drzewa jako impostory z atlasu.
  - `strefa = { hx, hz }`: prostokąt wolny od zabudowy (hala: obrys budynku).

## Tłum (impostory z atlasu, do LOD z kibicami 3D sesji 5)
- `materialKibica(lodS, uniformyBarw(kol1, kol2, goscie?))`, `geometriaSylwetkiKibica()`, `atrybutyKibicow(geo, { kafel, prog, gosc?, dna, kurtka })`, `uniformyTlumu()` (`stadion3d.ts`).
- Ten sam materiał i atrybuty co na stadionie. Bliskich rysuje `kibic3d` sesji 5 (`geometriaKibica3D` / `materialKibica3D`), a `lodS.value` to promień, w którym sylwetka się zwija.
- Uniformy animacji ustawiać co klatkę: `uCzas`, `uEmocje`, `uDoping`, `uGwizdy`.

## Grafika TV (nakładki)
- `WarstwaPlanszTV`, `pokazPlansze(typ, dane)` (`ui/transmisja/plansze/`): plansze transmisji według rozgrywek (`oprawaRozgrywek`, `profilOprawyTV`).
- Herb zawsze przez `HerbTV` (bez tła).
- **Futsal i plaża:** `BelkaHalowaTV({ t, klubA, klubB, kolA, kolB, prof })` (`ui/transmisja/hala/BelkaHalowaTV.tsx`).
  - `t` ma kształt `TablicaTV` sesji 3: `dysc`, skróty, wynik, `okres`, `czas`, `faule?`, `timeout?`.
  - Faule akumulowane to 5 kropek, od 6. faulu pasek „10 M”. Do tego znacznik „T” przy time-oucie i okres pod czasem; `prof` to pola `faule` i `timeout` z `profilOprawyFP` sesji 3 (Futsal FIFA 2025/26, 7.1, 7.3, 13.4–13.5; plaża FIFA 2024/25, 7.1).
  - Podgląd: `scripts/oprawa-tv/zrzuty7.mjs --poziom=ekstraklasa:hala,ekstraklasa:plaza`.

## Ubiór stadionu meczu (`ubiorStadionuMeczu.ts`) — dla sesji 4 (MeczGrany3D)

Jedna funkcja zamiast kodu rozsianego w starym Mecz3D: reklamy z umów i „czysty stadion” (UEFA SIR 2025 art. 8.01/8.04, PP od 1/4),
rodzaj tablicy wg szczebla, oprawa rozgrywek (postument, owijki, flagi, kubiki, akredytacje), plansza LED rozgrywek, treść tablicy.

```ts
const ubP = przygotujUbiorStadionu(s, m);
const stad = zbudujStadion(s, ubP.obiekt(kD), { ...opcje, tablica: ubP.tablica });
const ubior = ubP.zaloz(scena, stad, { lekka, pogoda: o.pogoda }); ubior.plansza(12);
// pętla: ubior.klatka(teraz / 1000, 0, dt, m);   zmiana połowy: ubior.plansza(7);   auto-jakość: ubior.ustawJakosc(j, lekka)
```
`klatka(…, golTab)` — opcjonalnie wynik pokazany przez scenę (gol na tablicy dopiero po animacji gola).
