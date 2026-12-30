# Grafika 4K — plan etapów (gałąź `claude/grafika-4k`)

Cel: obraz na poziomie najlepszych gier piłkarskich, własny styl i własne marki. Rozwijamy istniejące moduły
(`src/ui/three`, `src/ui/mecz3d`), menu bez zmian, silnika meczu nie ruszamy.

Zasady: dane klubów i stadionów tylko z gry; zasoby wyłącznie na wolnych licencjach bez NC (wpis w `LICENCJE/MAPA.md`);
poziom wysoki bez limitu rozmiaru, poziom lekki (iPhone w przeglądarce) do 650 MB pamięci grafiki.

Znaki: ✅ zrobione i widoczne na zrzucie, 🟡 zaczęte, ⬜ brak. Punkt dostaje ✅ dopiero po zrzucie albo teście.
Główna praca to mecz 11 na 11 i stadiony. Futsal i plaża są prostym dodatkiem: te same postacie i światło, proste i poprawne otoczenie.
Wszystkie osoby na meczu (kibice, służby, sztaby, rezerwowi, sędziowie, media) mają wyglądać tak dobrze jak zawodnicy — jeden wspólny generator (9.6).

**1. Obraz i światło** — 1.1 ✅ łańcuch HDR, krzywa filmowa, barwy pory dnia i pogody · 1.2 ✅ miękkie cienie, druga mapa przy akcji, cienie w planie ogólnym ·
1.3 ✅ noc: cztery jupitery, poświata lamp · 1.4 ✅ głębia ostrości umiarkowana, kibice w tle czytelni · 1.5 ✅ dwa obrazy: plan ogólny ostry, zbliżenie kinowe ·
1.6 ✅ cień dachu trybuny na murawie · 1.7 🟡 mgła — jasność kadru · 1.8 ⬜ krople i płatki na obiektywie, płatki widoczne z wysokiej kamery (moduł `tv/obiektywTV.ts` gotowy, niepodłączony) · 1.9 ⬜ lekkie rozmycie ruchu w powtórkach

**2. Murawa** — 2.1 ✅ darń i źdźbła 3D · 2.2 ✅ koszenie: spokojna różnica pasów, miękki brzeg · 2.3 ✅ cień kontaktowy butów także na źdźbłach · 2.4 ✅ zużycie, ślady, deszcz, kałuże, śnieg · 2.5 ✅ barwa murawy nocą (oliwkowa zieleń, ciemniejsza od skóry i strojów) ·
2.6 ⬜ wzory koszenia wg wymogów rozgrywek i życzenia klubu · 2.7 🟡 szron i linie w śniegu

**3. Twarz i głowa** — 3.1 ✅ skóra z map (barwniki, pory, rozproszenie światła) · 3.2 ✅ zmarszczki z wiekiem i miną · 3.3 ✅ żywe oczy: źrenica, błysk, wilgotna powieka, ruch gałek za piłką · 3.4 ✅ bryła: wielkość głowy, szyja i barki jak u człowieka ·
3.5 ✅ zęby i język przy otwartych ustach, uśmiech z górnymi zębami i widoczną źrenicą · 3.6 ✅ mruganie i mina w ruchu, wzrok przed obrotem głowy (test `oczy.ts`) · 3.7 ✅ jasność i połysk skóry jasnej i ciemnej (pomiar), twarz w cieniu czytelna ·
3.8 🟡 każda osoba inna: zawodnicy i sędziowie gotowi, próba podobieństwa bez bliźniaków; ławka i kibice z bliska w etapach 7 i 9 · 3.9 🟡 krople deszczu na skórze widać na zrzucie, pot po wysiłku i para z ust na mrozie są podłączone — do potwierdzenia na zrzucie przy pogodzie (etap 8) · 3.10 ✅ brwi z pojedynczych włosków, miękki brzeg

**4. Włosy i zarost** — 4.1 ✅ pasma z odbiciem wzdłuż włosa · 4.2 ✅ loki 3D, w zbliżeniu także na poziomie lekkim · 4.3 ✅ linia włosów o osobniczym kształcie, rzednie stopniowo · 4.4 ✅ zarost i broda z miękkim, rzednącym brzegiem · 4.5 ✅ dredy i warkoczyki przy głowie jako okrągłe sploty, afro z drobnych sprężynek · 4.6 ✅ długie włosy z pasm różnej długości, zostają za głową w ruchu · 4.7 ✅ krótkie i średnie fryzury z cech osoby: bez półki i „kasku”

**5. Strój i sprzęt** — 5.1 ✅ fałdy: ukośne spod pach, pionowe na dole pleców · 5.2 ✅ sylwetka luźniejsza w pasie, szersze nogawki · 5.3 ✅ kołnierz: wąski ściągacz przy szyi, równy także z daleka · 5.4 ✅ długość i luz rękawa, długi rękaw bramkarza w jednym kawałku ·
5.5 ⬜ numer i nazwisko w rozmiarze z przepisów, nadruk układa się z fałdą (sesja silnika) · 5.6 ⬜ ostre brzegi pasów i lamówek z bliska · 5.7 🟡 getry: brzeg, marszczenie, ochraniacz pod dzianiną (sesja ubiorów) · 5.8 ✅ buty: 0 podobnych par w świecie gry (korki i halówki), cztery warianty skarpeta/niskie × sznurówki/bez, podeszwa na model, skarpeta wyrasta z cholewki ·
5.9 ⬜ opaska kapitana (sesja opasek): ten sam wzór, gładka taśma, równe brzegi, czytelny herb w tle, 2–3 wykończenia; każdy klub i kadra · 5.10 ⬜ rękawice bramkarza · 5.11 🟡 brud, deszcz, pot, błoto, piasek · 5.12 🟡 fałdy zależne od ruchu (siła rośnie z prędkością; strzał, wślizg i ręce w górze do zrobienia) ·
5.13 ⬜ stroje bramkarzy i sędziów, kontrast kompletów, strój bramkarza wg pogody · 5.14 ✅ futsal: buty halowe z gumową podeszwą; plaża: boso (taśmy — sesja ubiorów) · 5.15 ⬜ reprezentacje: komplety, naszywki i godło we wszystkich kadrach · 5.16 ⬜ dodatki: nakolanniki, nałokietniki, plastry, czujnik GPS pod koszulką jako lekkie wybrzuszenie ·
5.17 ⬜ ubiór na ławce i rozgrzewce, wymiana koszulek po meczu · 5.18 ⬜ arkusz kontrolny strojów (przód, tył, bieg, wślizg; trzy dyscypliny; pogody)

**6. Sylwetka i ruch w obrazie** — 6.1 🟡 dłonie z palcami · 6.2 🟡 postawy stania z DNA (barki opadają, ręce luźno przy udach) · 6.3 🟡 oddech i drobne ruchy · 6.4 ⬜ stopy bez ślizgu (IK, dopasowanie kroku — moduły gotowe, niepodłączone; z sesją silnika) · 6.5 ⬜ włosy, koszulka i spodenki z opóźnieniem ruchu · 6.6 ✅ proporcje: barki ok. 28% wzrostu ze strojem, szyja węższa od głowy, równy dół spodenek na każdym poziomie

**7. Kibice i trybuny** — 7.1 🟡 różne sylwetki, twarze i ubrania · 7.2 ⬜ rozkład barw i pustych miejsc jak na prawdziwych trybunach · 7.3 🟡 ruch niezsynchronizowany, większość wstaje po golu · 7.4 ⬜ pierwsze rzędy z modelu zawodnika, sylwetki ku kamerze za bramką · 7.5 🟡 flagi, szaliki, oprawy, race · 7.6 🟡 krzesełka, schody, barierki z bliska · 7.7 ⬜ jasność trybun nocą · 7.8 ⬜ pełne trybuny na poziomie lekkim

**8. Stadion, otoczenie, niebo, pogoda** — 8.1 🟡 bryła i materiały (beton, stal, dach), narożniki dachu · 8.2 ⬜ widok z lotu: elewacja, okolica z OpenStreetMap (miasto albo wieś, drogi, drzewa, woda) — każdy obiekt z danych gry · 8.3 ⬜ noc z lotu: światła miasta i stadionu · 8.4 🟡 niebo i chmury · 8.5 ⬜ deszcz i śnieg w powietrzu ·
8.6 🟡 bandy LED (jasność, treść po golu), listwy LED na balustradach tam, gdzie obiekt je ma · 8.7 🟡 bramka, siatka, chorągiewki · 8.8 🟡 tunel, wiaty ławek, sprzęt TV · 8.9 ⬜ nazwa stadionu na krawędzi dachu, obiekt gospodarza turnieju kadr

**9. Ludzie przy boisku** — 9.1 🟡 sędziowie · 9.2 🟡 sztab i rezerwowi na ławkach (ubrania i twarze gotowe, ławki w scenie do sprawdzenia) · 9.3 🟡 stewardzi, policja, medycy, fotoreporterzy (wygląd gotowy), operatorzy, podający piłki · 9.4 ⬜ dzieci z eskorty · 9.5 ⬜ VIP, spiker, maskotka · 9.6 ✅ wspólny generator wszystkich osób (ciało, twarz, włosy, dłonie, materiały; wiek, płeć, budowa, ubiór), arkusz 10 osób w jednym kadrze, tańsze plany 1 i 2 (tłum z tego samego generatora — 7.4)

**10. Kamery, powtórki, oprawa TV, ekrany** — 10.1 🟡 kadr transmisji (długi obiektyw, płynne śledzenie) · 10.2 🟡 powtórka gola z 3–4 kamer · 10.3 ⬜ powtórka spalonego z linią i szarą częścią boiska · 10.4 ⬜ prędkość strzału · 10.5 🟡 przedmecz: tunel, szpaler, przelot, karty składu · 10.6 🟡 kartka, zmiana, kontuzja, karne z bliska · 10.7 🟡 przerwa, koniec, reakcje, zawodnik

**11. Futsal i plaża — prosty dodatek** — 11.1 🟡 parkiet i linie hali · 11.2 🟡 prosta, poprawna hala i jej światło · 11.3 🟡 piasek, słońce, prosta arena plażowa · 11.4 ⬜ ujęcia kontrolne obu odmian. Zakres zmniejszony decyzją kierownika (29.12): ławki, media, obsługa, grabienie piasku i lotny bramkarz tylko wtedy, gdy wystarczą części z meczu 11 na 11

**12. Poziomy i testy** — 12.1 🟡 poziom wysoki do 4K · 12.2 🟡 poziom lekki: do 650 MB grafiki (pomiar sceny: 414 MB), 60 klatek do sprawdzenia na telefonie · 12.3 ⬜ pomiar na telefonie · 12.4 🟡 komplet testów

Kolejność: punkt po punkcie; niczego nie skreślamy bez podania powodu.

Każdy etap kończą te same ujęcia przed i po: `docs/zrzuty/grafika-4k/` (narzędzie: `scripts/grafika4k/zrzuty.mjs`).
Wzorem jest obraz z prawdziwych transmisji. Zrzuty przed i po powstają zawsze w tych samych ujęciach.
Zrzuty powstają na rysowaniu programowym, więc pokazują wygląd. Płynność trzeba sprawdzić na telefonie.

## Wykonane

**Etap 1 — obraz i światło (29.12.2026).** `src/ui/three/tv/kompozytorTV.ts` zastępuje łańcuch EffectComposera: jeden przebieg sceny (HDR, MSAA) i tanie przebiegi ekranowe — okluzja z samej głębi, blask, głębia ostrości w zbliżeniach, przysłona automatyczna jak w kamerze, krzywa filmowa, wygładzenie krawędzi. `src/ui/mecz3d/swiatloMeczu.ts` — jedno miejsce liczb światła i obrazu dla dnia, wieczoru, nocy, deszczu, śniegu, mgły, hali i plaży. `src/ui/three/tv/cienieMiekkie.ts` — miękkie cienie i druga, bliska mapa cieni przy akcji; cienie rzucają wszyscy zawodnicy także w szerokim planie. Przy okazji: kolana w deszczu bez białych i czarnych łat (znacznik skóry pod getrem), budowa ciała działa też na koszulce z bliska.

**Etap 2 — murawa (29.12.2026).** `src/ui/three/zasoby/murawa4k.ts` (darń ze 100 tys. własnych źdźbeł 3D wypalonych z góry w Blenderze, kierunek źdźbeł w każdym pasie koszenia, światło przechodzące przez trawę, farba linii na źdźbłach, gleba CC0) i `src/ui/three/zdzbla4k.ts` (gęste kępki 3D w zbliżeniach). Działa na dotychczasowych parametrach murawy (`ustawMurawe`). Menu i podglądy używają dotychczasowej wersji. Generatory: `scripts/generatory/murawa_blender.py`, `murawa_pakuj.py`, `tekstury_ktx2.mjs`.

**Etap 3 — twarz i głowa (29.12.2026).** Skóra z map: barwniki, pory, zmarszczki zależne od wieku i miny (`twarzSkora4k.ts`, generator `scripts/postac4k/skora_twarzy.py`); jasna karnacja mniej pomarańczowa, jedna funkcja barwy dla twarzy, rąk i nóg (`skoraJednolita.ts`). Brwi i zarost z pojedynczych włosków (`wloski_twarzy.py`), linia włosów o osobniczym kształcie, rzednie stopniowo. Żywe oczy: gałki obracają się za wzrokiem, powieka idzie za okiem, film łzowy przy powiece (`twarzMeczu/galkiOczne.ts`), rozluźniona mina spoczynkowa (`twarzZywa.ts`). Bryła (`sylwetka3d.ts`): głowa w ludzkich granicach, węższe barki i klatka, wzrost bez zmian co do centymetra. Zbliżenie: przysłona mierzy światło na twarzy, więc twarz w cieniu jest czytelna (`tv/kompozytorTV.ts`); więcej światła nieba w dzień; murawa nocą ciemniejsza od skóry i strojów (`mecz3d/swiatloMeczu.ts`). Uśmiech odsłania górne zęby, krople deszczu i potu widać w zbliżeniu. Na poziomie lekkim te same twarze i loki. Testy: `scripts/grafika4k/oczy.ts` (wzrok przed głową, tempo mrugania), `podobienstwo.ts` (1200 osób, brak bliźniaków).

**Z etapów 4 i 5 gotowe przy okazji:** pasma i loki z odbiciem wzdłuż włosa (`wlosy_atlas.py`); fałdy stroju rzeźbione wzdłuż napięcia tkaniny i luźniejsza sylwetka (`strojFaldy4k.ts`, `fald_rzezba.py`, `faldy_rzut.py`); korki od nowa: kopyto, sznurówki, podeszwy, cztery cholewki, lżejsze o połowę od poprzednich (`korki4k.ts`, `korki_model.py`); cień kontaktowy stóp na murawie i źdźbłach (`tv/cienStop.ts`).

**Odbiór etapów 3–5 (29.12.2026).** Buty: `korki4k.ts` (`modelButa`, `ksztaltButa` — wymienne części jednej siatki), `korki_model.py` (pięć brył × trzy wiązania), `buty4k.ts` (kołnierz-skarpeta z kroju pary). Twarze: `twarzParametry.wyrazistaTwarz` (mocniejsze rysy w modelu 3D, dane bez zmian). Strój: `strojFaldy4k.rownyBrzeg`, fałdy zależne od prędkości (`uTkRuch`). Arkusze: `04-przed-po.jpg`, `04-buty.jpg`.

**Buty: każda para inna (30.12.2026, punkt 5.8).** Pary podobne (znak, kolor, akcent, wzór) w świecie gry: 1549 → 0 z 3311, w drużynie i w meczu 0; dwie pary jednej marki różnią się co najmniej 3 z 10 widocznych cech (`engine/generatorKorkow/unikalnosc.ts`). Przydział w stałej kolejności dla całego świata, w tle po wczytaniu gry; pary noszone latami zapisane z grą (`czasSprzetu.pary`) — zawodnik zmienia buty tylko przy wymianie albo powtórce. Halówki to osobna para. Podeszwa z danych modelu (`podeszwaModelu.ts`, `podeszwy4k.ts`): 0 powtórzonych układów na 9444 modele w każdym z sześciu rodzajów. Test: `scripts/korki/pary.ts`. Arkusze: `docs/zrzuty/grafika-220/arkusz_buty_bok.jpg`, `arkusz_buty_spod.jpg`. Wzory z natury: `docs/GRAFIKA_4K_WZORY.md`.

**Twarze i włosy (30.12.2026, punkty 3.8, 4.5–4.7).** Spokojna mina: brwi płaskie jak u mężczyzn (dawna farba miała niski początek i wysoki szczyt — gniew u wszystkich), głowa patrzy przed siebie, kąciki ust w poziomie. Mimika z DNA (`twarzParametry.StylMimiki.cechy`): brwi, oczy, nos, usta, zaciśnięte wargi, szczęka, asymetria — ta sama emocja u każdego inna. Test `scripts/twarze-mecz/mimika.ts`: 3371 twarzy, 0 powtórzonych podpisów, średnia różnica radości między osobami 1,95 sumy wag (złość 2,22, skupienie 1,28). Do 18 lat bez pełnej brody. Śniada i ciemna skóra mniej pomarańczowa. Fryzury krótkie i średnie z cech osoby (`wlosy/fryzKrotka.ts`), karty w jednej jasności z farbą na skórze (pomiar), dredy i warkoczyki jako bryły, afro ze sprężynek, ruch długich włosów (`ruchWlosow`).

**Noc (30.12.2026).** Komentarz w środku linii połykał nocną korektę obrazu w `MeczGrany3D.tsx` (i trzy inne miejsca) — naprawione, obraz bez skoku jasności.

**Kolejność prac od kierownika (30.12.2026):** buty ✅ → twarze (neutralna mina i mimika z DNA) i włosy bez kasku, dredy, warkoczyki, długie włosy ✅ → koszulka bez pępka i mięśni, równy dół, długość spodenek w hali i na plaży, ostre pasy i lamówki → bramkarze i kontrast kompletów → pot i para na zrzucie → dłonie i postawy → arkusz 22 zawodników z meczu (przód, tył, twarz, TV; trzy dyscypliny) → żywa nawierzchnia (trawa, piasek, parkiet) → kibice.

**Wspólny generator osób (30.12.2026, punkt 9.6).** Każda osoba na meczu to ta sama postać 4K co zawodnik. Ubranie z danych: `ubranieOsob.ts` → `odziez4k.ts` (siedem gór, cztery kroje spodni, kołnierze, kaptur, szalik w barwach klubu, czapka z daszkiem; kształt liczony z siatki koszulki i spodni, mapy `odziez_mapy.py`). Napis służby leży na tkaninie, aparat trzymają obie dłonie (`Rig.trzyma`). Budowa: szerokości i głębokości przy nadwadze według danych antropometrycznych, kobiety z własną budową i rysami. Włosy długie zakrywają kark, spięte leżą na głowie. Czaszka i szyja gęstsze (`skoraKolana.ts`). Plany 1 i 2 zbudowane od nowa (`lod_zdejmij.mjs`, `lod.mjs`): twarz bez rozdartych ust, broda, brwi, linia włosów i ubiór widoczne z daleka. Arkusz: `docs/zrzuty/grafika-4k/05-osoby.jpg` (`arkusz3d.mjs osoby`, parametry `--temp`, `--od`, `--kto`, `--lod`, `--obrot`, `--zoom`).

Narzędzia: `scripts/grafika4k/arkusz3d.mjs` (arkusze butów i twarzy, ok. 30–60 s), `postac360.mjs` (zbliżenia postaci z każdej strony), `zrzuty.mjs`, `sesja.mjs`, `oczy.ts`, `podobienstwo.ts`, `sprawdz_laty.mjs` (czy łatki nowego silnika nakładają się na bieżące `src/`).
