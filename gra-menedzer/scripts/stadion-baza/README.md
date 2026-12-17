# Stadion i baza (paczka 5)

Narzędzia do mini-miasta wokół stadionu, otoczenia boisk niższych lig oraz sprzętu i siatek ośrodka treningowego.

## Co gdzie jest w grze
- `src/engine/miniMiasto/plan.ts` to generator „mini-miasta” (czysta logika). Tworzy:
  - bramy, kołowroty (660 osób na godzinę), kasy i kasę gości;
  - parkingi P1/P2/VIP/Goście/Autokary/Wozy TV;
  - gastronomię, w tym regionalne przysmaki według województwa i piwo do 3,5% tylko na imprezie masowej szczebla centralnego;
  - sklep od stolika do megastore'u, toi-toi i pawilon sanitarny, strefę kibica, muzeum i hotel;
  - służby dnia meczowego;
  - otoczenie niższych lig (IV liga → klasa C): stolik „kasy”, banery lokalnych firm i gminy, maty, auta na trawie, gablotę, malowarkę, kosiarkę, juniorskie bramki, wiatę i ławki.
- Poziom obiektu = max(rozbudowa gracza, minimum szczebla i wielkości). Plan jest deterministyczny z DNA klubu.
- `src/ui/three/miniMiasto/scena3d.ts` buduje scenę 3D (`dodajMiniMiasto`). Elementy rozkłada na siatce zajętości 2 m, omijając:
  - trybuny,
  - budynek klubowy,
  - detale stadionu,
  - płot boiska,
  - budynki, drogi i wody z OSM.
- Wejście wybiera po stronie najbliższej drogi OSM. Kibice gości zawsze wchodzą od strony E.
- Budżet: 1 siatka brył, 1 siatka paneli i ogrodzeń, auta w instancjach i 1 siatka napisów (atlas 1024×512, w trybie lekkim 512×256).
- Wynik trafia do `grupa.userData.miniMiasto` (wejście, statystyki, ciekawostki).
- Hak w `stadion3d.ts` to jedna linia po sponsorach stadionu, plus `userData.plotBoiska` w bloku płotu niższych lig.
- Zwiedzanie: ujęcie „Wejście i kasy” w `src/ui/three/zwiedzanie/ujecia.ts`.
- Ośrodek treningowy:
  - `src/engine/osrodek/plan.ts` → `sprzetSzczebla`: sprzęt stały według szczebla (maszyna do podań, mur mechaniczny, stojak kamizelek GPS, tablica taktyczna, sanki, opony, malowarka), z wpisami do legendy.
  - Geometrie są w `src/ui/three/osrodek/scenaOsrodka.ts`.
- Siatki treningowe: `siatkaTreningowa()` w `src/ui/three/siatkaBramki.ts` wyprowadza siatki boisk treningowych z siatki klubu (`siatkaNaStadionie`):
  - `Osrodek3D` przekazuje `siatka` do `zbudujOsrodek`;
  - `BazaTreningowa3D` używa jej w `bramka()`.

## Narzędzia
- `npx tsx scripts/stadion-baza/tester.ts [--sezony 2] [--szczeble 1,4,8] [--pokaz]` to symulacja sezonów dla Ekstraklasy, III ligi i klasy B. Sprawdza:
  - impreza masowa ⇔ ≥ 1000 miejsc;
  - przepustowość kołowrotów;
  - bramę gości;
  - służby poza meczem;
  - piwo;
  - otoczenie niższych lig;
  - banery bez powtórzeń i bez prawdziwych marek;
  - że rozbudowa tylko dokłada elementy;
  - sprzęt ośrodka według szczebla;
  - siatki treningowe;
  - wszystkie kluby świata.

  Uruchamiaj w pasie ciężkim kolejki. `--probka` pomija sezony (pas lekki).
- `node scripts/stadion-baza/zrzuty.mjs <katalog> [--pomiar] [--src <kopia>] [--tylko klucz,…] [--bez-zrzutow]` to podgląd esbuild (`harness.tsx`) i zrzuty Playwright 390×844 DPR 2:
  - 9 stadionów (Ekstraklasa → klasa C), każdy w ujęciach ptak, róg, wejście, szatnie;
  - 5 ośrodków (całość, boisko).
  - Na końcu powstaje `arkusz.jpg`.
  - `--pomiar`: 3 profile urządzeń (desktop / iPhone / słaby Android z CPU ×4, profile ze `scripts/studio-meczu/urzadzenia.mjs`). Mierzy czas klatki, wywołania rysowania, trójkąty i pamięć po 3 wejściach i wyjściach → `pomiar.json`.
  - `--src` buduje podgląd z kopii `src` (zrzuty „przed”).
  - Parametry harnessu (hash): `tryb=stadion|osrodek`, `klub`, `poziom`, `nr`, `obiekty=parking:3,kasy:2`, `baza`, `akademia`, `poj`, `siatka=wzor,kolor,napiecie`, `zima`.
- Stadiony przybliżone: `python3 scripts/stadiony-dane/przyblizone.py [--sucho]`. Opis w `scripts/stadiony-dane/README.md`, raport w `przyblizone_raport.md`.
