# Murawa — osobna gałąź klubu

Kod: `src/engine/murawa/` (typy, dane, czysty model dnia, stan początkowy, licencja, haki, gra), ekran: `src/ui/murawa/`
(Więcej › Klub › Murawa), obraz 3D: `src/ui/three/zasoby/murawa.ts` (wzory 0–7, wysokość, herb w kole) i
`src/ui/three/zwiedzanie/detaleZblizenia.ts` (źdźbła przy zbliżeniu).

## Co jest w modelu
- Nawierzchnie: naturalna, hybrydowa (wszywana / mata / włókna), sztuczna (certyfikat FIFA Quality / Quality Pro), boisko treningowe ze sztuczną trawą. Mieszanki traw (życica, wiechlina, kostrzewy, mietlica), podłoże (piasek, drenaż, nawadnianie).
- Koszenie: 8 wzorów (pasy poprzeczne/wzdłużne, szachownica, kratka, ukos, romby, koła, bez wzoru), liczba pasów, wysokość (Ekstraklasa ok. 22–28 mm, niżej wyżej), koszeń w tygodniu; ograniczenia sprzętu (rotacyjna nie zejdzie nisko, wzory wymagają walca/bębna), nierówne pasy w niższych ligach.
- Dzień: wzrost od temperatury gleby, opadu, cienia trybun, azotu, wody; choroby (pleśń śniegowa, fuzarioza, czerwona nitkowatość, rdza, plamistość dolarowa, zgorzel), mróz, susza, zalanie; mapa zużycia 12×8 (pola bramkowe, środek, linie asystentów); dosiewka, darń z rolek, odpoczynek płyty, imprezy (koncert/festyn) i regeneracja.
- Zima: podgrzewanie (gaz / ciepło miejskie / pompa ciepła / maty elektryczne) z kosztem dobowym z temperatury, tryby auto/stałe/wyłączone, protokół sprawności, okresy obowiązkowe; plandeki, lampy, odśnieżanie.
- Licencja: wymiary, nawierzchnia, podgrzewanie (Ekstraklasa i I liga — kryterium A, II liga — zalecenie, niżej brak), ocena boiska po meczu 1–6, kary, przełożenia przez stan boiska, inspekcja UEFA przed pucharami.
- Zarządzanie: greenkeeper z umiejętnościami (DNA), pomocnicy, sprzęt, budżet, przetargi fikcyjnych firm, ranking ocen boisk (wyróżnienie sezonu), skargi kibiców, krety, herb w kole przed wielkimi meczami.
- Mecz: `hakMurawyMeczu` — małe mnożniki gole/urazy/atut gospodarza (sztuczna trawa gospodarza vs goście z naturalnej: atut 1,03), stan boiska w dniu meczu (`boiskoHak.ts` → `generatorPogody/boisko.ts`).

## Zapis
`s.murawa?` — pole opcjonalne; stare zapisy dostają stan przy wczytaniu (`migrujMurawe` w `src/ui/zapis.ts`) albo w pierwszym dniu.

## Skrypty
- `npx tsx scripts/murawa/tester.ts model [--lata 12] [--svg KATALOG]` — model na 12 lat dla profili (Ekstraklasa z podgrzewaniem i bez, III liga, klasa B), koszty, odwołania, oceny, wykresy ASCII i SVG.
- `npx tsx scripts/murawa/tester.ts kariera` — sezon na prawdziwym silniku gry (Ekstraklasa, III liga, klasa B), synchronizacja z polem klubu, migracja starego zapisu.
- `npx tsx scripts/murawa/przygotujZapis.ts --poziom 1 --kolejka 15 --wzor szachownica --logo 1 --wyjscie zapis.json` — zapis do zrzutów.
- `bash scripts/murawa/zrzuty.sh KATALOG zapis1.json [zapis2.json]` — build strony przez kolejkę `build.lock` i zrzuty Playwright (390×844, DPR 2): wszystkie zakładki, podgląd 3D/2D wzorów, stadion 3D z wybranym wzorem.
