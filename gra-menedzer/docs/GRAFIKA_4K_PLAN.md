# Grafika 4K — plan etapów (gałąź `claude/grafika-4k`)

Cel: obraz na poziomie najlepszych gier piłkarskich, własny styl i własne marki. Rozwijamy istniejące moduły
(`src/ui/three`, `src/ui/mecz3d`), menu bez zmian, silnika meczu nie ruszamy.

Zasady: dane klubów i stadionów tylko z gry; zasoby wyłącznie na wolnych licencjach bez NC (wpis w `LICENCJE/MAPA.md`);
poziom wysoki bez limitu rozmiaru, poziom lekki (iPhone w przeglądarce) do 650 MB pamięci grafiki.

| Etap | Zakres | Co najbardziej razi dziś |
|---|---|---|
| 1. Obraz i światło | jeden łańcuch obrazu (okluzja, blask, głębia ostrości, krzywa filmowa, barwy pory dnia), słońce, jupitery, cienie wszystkich postaci, miękkie cienie dachu | brak cieni zawodników w kamerze TV, neonowa zieleń, płaskie światło |
| 2. Murawa | naturalna darń, koszenie, źdźbła z bliska, zużycie, rosa, deszcz, śnieg, linie | jednolita płaszczyzna, rzadkie „kolce” zamiast trawy |
| 3. Twarz i głowa | gładka bryła, prawdziwa skóra, oczy, brwi, usta; każda osoba inna i zawsze ta sama | kanciasta głowa, namalowane cienie |
| 4. Włosy i zarost | pasma zamiast płytek, miękka linia włosów, fryzury, broda | płytki i „hełm” |
| 5. Strój i sprzęt | tkanina z fałdami, koszulka, spodenki, getry, korki, rękawice, opaska kapitana | gumowy, obcisły strój |
| 6. Sylwetka i ruch w obrazie | proporcje, dłonie, praca tkaniny, oddech, mimika | sztywność |
| 7. Kibice i trybuny | gęste trybuny, osoby z bliska i z daleka, ruch, szaliki, flagi, krzesełka | pionki i wycinanki |
| 8. Stadion, otoczenie, pogoda | materiały, dach, okolica, niebo, deszcz, śnieg, mgła, zmierzch | puste tło, brak nieba |
| 9. Sędziowie, sztab, ławki, służby, eskorta | ta sama jakość co zawodnicy | postacie z prostych brył |
| 10. Kamery, powtórki, oprawa TV, ekrany | kadry i przejścia, plansze, belka wyniku, ekrany gry | — |
| 11. Poziomy i testy | poziom wysoki i lekki, pamięć, płynność, komplet testów | — |

Każdy etap kończą te same ujęcia przed i po: `docs/zrzuty/grafika-4k/` (narzędzie: `scripts/grafika4k/zrzuty.mjs`).
Zrzuty powstają na rysowaniu programowym, więc pokazują wygląd. Płynność trzeba sprawdzić na telefonie.

## Wykonane

**Etap 1 — obraz i światło (29.12.2026).** `src/ui/three/tv/kompozytorTV.ts` zastępuje łańcuch EffectComposera: jeden przebieg sceny (HDR, MSAA) i tanie przebiegi ekranowe — okluzja z samej głębi, blask, głębia ostrości w zbliżeniach, przysłona automatyczna jak w kamerze, krzywa filmowa, wygładzenie krawędzi. `src/ui/mecz3d/swiatloMeczu.ts` — jedno miejsce liczb światła i obrazu dla dnia, wieczoru, nocy, deszczu, śniegu, mgły, hali i plaży. `src/ui/three/tv/cienieMiekkie.ts` — miękkie cienie i druga, bliska mapa cieni przy akcji; cienie rzucają wszyscy zawodnicy także w szerokim planie. Przy okazji: kolana w deszczu bez białych i czarnych łat (znacznik skóry pod getrem), budowa ciała działa też na koszulce z bliska.

**Etap 2 — murawa (29.12.2026).** `src/ui/three/zasoby/murawa4k.ts` (darń ze 100 tys. własnych źdźbeł 3D wypalonych z góry w Blenderze, kierunek źdźbeł w każdym pasie koszenia, światło przechodzące przez trawę, farba linii na źdźbłach, gleba CC0) i `src/ui/three/zdzbla4k.ts` (gęste kępki 3D w zbliżeniach). Działa na dotychczasowych parametrach murawy (`ustawMurawe`). Menu i podglądy używają dotychczasowej wersji. Generatory: `scripts/generatory/murawa_blender.py`, `murawa_pakuj.py`, `tekstury_ktx2.mjs`.

Narzędzia: `scripts/grafika4k/zrzuty.mjs`, `sesja.mjs`, `sprawdz_laty.mjs` (czy łatki nowego silnika nakładają się na bieżące `src/`).
