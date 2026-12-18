# Łatka 2.1.10 (część A) — wygląd i sprzęt z kreatora

Podgląd 3D wszystkich nowych elementów (kafle, WebGL):

    node scripts/latka2110/sonda.mjs sprzet ../zrzut.png [?f=filtr]

Wspólna logika: `src/engine/wygladDodatki.ts` (cechy z DNA + wybór z kreatora — `cechyWygladu`), schemat pól
`src/ui/zawodnik/wygladSchemat.ts`, model 3D `src/ui/three/wyglad3d2110.ts` (geometria na kościach / skórowana — działa tak samo
w WebGL, trybie lekkim i WebGPU), wpinane przez `sprzet3d.nalozSprzetOsoby` we wszystkich scenach.

## Krój napisu na plecach — MODEL (uproszczenie, nie przepis cytowany)

Gra przyjmuje model:

* **jednolity krój drużyny** — rozgrywki UEFA oraz ligi centralne (Ekstraklasa, 1. Liga, 2. Liga, 3. Liga; `poziom ≤ 4`):
  nadruk nazwisk i numerów robi klub według jednego wzoru, więc wszyscy zawodnicy drużyny mają ten sam krój
  (`krojDruzyny(klub)` — stały dla klubu, z haszu jego identyfikatora);
* **krój własny** — ligi ZPN (IV liga i niżej) i rozgrywki juniorów: zawodnik drukuje napis w kroju wybranym w kreatorze
  (blokowy, zaokrąglony, wąski, szeryfowy klasyczny); bez wyboru — krój z DNA.

Funkcja `krojNaKoszulce(dna, { poziom, uefa, klub })` jest jedynym miejscem tej decyzji (mecz 3D, podgląd 360°, tekstury).
To model rozgrywkowy gry — nie odwzorowuje konkretnych regulaminów strojów.
