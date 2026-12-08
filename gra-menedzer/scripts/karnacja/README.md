# Karnacja wg narodowości i pochodzenia

Zgłoszenie: Polacy (i generowani zawodnicy, trenerzy, personel z polskimi danymi) czasem mieli ciemną lub czarną karnację.

## Jak działa
- `src/engine/karnacja.ts` — jedno źródło prawdy: regiony (`AFRYKA`, `AZJA`, `POLUDNIE`), udział ciemniejszych karnacji w krajach
  o mieszanej populacji (`udzialCiemnejKarnacji`: Francja ok. 40%, Anglia/Holandia/Belgia 30%, Niemcy/Szwecja 14%, Polska 0%),
  `probkaKarnacji(kraj, R)` (0 bardzo jasna … 7 bardzo ciemna), `indeksKarnacji(rgb)` (indeks palety 2D).
- Polska: 98,5% jasnych, 1,5% śniadszych (1,9–3,0), nigdy ciemna — chyba że pochodzenie z danych (`src/data/cechyRealnych.ts`:
  obywatelstwa, kraj w sporcie, kategorie „… pochodzenia X”) wskazuje inaczej (rozkład mieszany).
- Europa Środkowo-Wschodnia jak Polska; Bałkany i Europa Południowa jaśniej niż Bliski Wschód, Maghreb i Ameryka Łacińska.
- Stabilność (#71): DNA się nie zmienia. Losowania mają ten sam strumień i tę samą liczbę co dawniej — reszta twarzy zostaje,
  zmienia się tylko błędna karnacja (i cechy od niej zależne: kolor włosów/oczu, brwi, rumieniec, starzenie skóry).
  Portrety w IndexedDB: `WERSJA` 15 w `twarzParametry.ts` (jednorazowy ponowny render).
- Podpięte: portret 3D, model 3D (`twarzParametry` → `twarzModelu`, `zawodnik3d.wyglad3D`), portret z puli (`portretPuli`),
  twarz wektorowa 2D (`ui/Twarz.tsx` → `ui/karnacjaPortretu.ts`), ręce na zdjęciu drużyny (`ZdjecieDruzyny`), kibice 3D
  (`three/zasoby/kibic3d.ts`: jasne trybuny, pojedynczo ciemne).

## Tester
    npx tsx scripts/karnacja/tester.ts [--dni 60] [--poziomy 1,4,8] [--szczegoly] [--galeria plik.json]
Przechodzi przez wszystkich ludzi świata gry (Ekstraklasa, III liga, klasa B; symulacja dni) i wypisuje rozkład karnacji wg
narodowości PRZED → PO. Błędy: Polak / Europejczyk Środkowo-Wschodni z ciemną karnacją bez pochodzenia w danych, zmiana karnacji
lub DNA między dniami, zmiana kształtu twarzy.

Galeria przed/po (studio grafiki):

    npx tsx scripts/karnacja/tester.ts --dni 0 --galeria <scratchpad>/karnacja/galeria.json
    STUDIO_TMP=<scratchpad>/karnacja node scripts/studio-grafiki/portrety.mjs karnacja --osoby <scratchpad>/karnacja/galeria.json --przedpo
