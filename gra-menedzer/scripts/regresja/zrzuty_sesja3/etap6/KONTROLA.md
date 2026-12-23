# KONTROLA PRZED WYSŁANIEM — etap 6 (hale i areny), sesja 3

1. **Pary z wzorcem Gra B** (porównanie obok siebie w scratchpadzie; klatki nie w repo): hala_00…11 ↔ N4 01:38, N4 01:52 (kamera z trybuny na boisko,
   nocne oświetlenie), hala_04_zblizenie ↔ N7 00:36–00:42 (tłum z bliska), arena_00…07 ↔ N1 00:48 i N4 01:10 (szeroki plan z wysokości),
   arena_02/03_zblizenie ↔ N1 01:06 (bramka z bliska). Potok: zbudujObiektFP (ten sam co Obiekt3DFP w grze), WebGL, ACES, ekspozycja 1,15.
2. **Było → jest** (każdy punkt przeglądu etapu 4; zrzut na punkt w kontrola/):
   | Punkt | Zrzut | Stan |
   |---|---|---|
   | arena: pełne ściany banerowe (3 z 8) | 1_arena_sciany_banerowe.jpg | usunięte — tył trybun otwarty (rusztowanie) |
   | arena: maszty tną kadr | 2_arena_maszty.jpg | maszty za trybuną naprzeciw kamery i za końcami, pionowo w tle |
   | arena: płaskie plamy trawy | 3_arena_trawa_drzewa.jpg | grunt z miękkim przejściem + kępy trawy wydmowej |
   | arena: drzewa-karty | 3_arena_trawa_drzewa.jpg | listowie cieniowane, drzewa odsunięte w mgiełkę (85–170 m) |
   | arena: płaskie światło, bez cieni, bez ludzi | 4_arena_cienie_tlum.jpg | cienie słońca PCF 2048, tłum 3D |
   | arena: piasek bez śladów z daleka | 5_arena_piasek.jpg, 6_… | zacienienie zagłębień (dołki, kopki, grabienie) |
   | hala: flagi-naklejki, puste ściany, płaskie światło, puste trybuny | 7_hala_flagi_sciany_swiatlo.jpg | banery 1,6 × 3,5–5 m z fałdami, wstęga LED, znaki WYJŚCIE, mapa światła podłogi, światło na boisko, tłum |
   | hala: trybuny z bliska | 8_hala_trybuny_zblizenie.jpg | pełne, kibice siedzą na krzesełkach |
3. **Werdykt własny wobec Gra B:** kształt i detal obiektu — tak samo; materiały (parkiet, piasek, morze) — tak samo; światło i cienie —
   hala tak samo (kontrast boisko/otoczenie), arena tak samo (cienie), **brak bloom / post-processingu jak w Gra B — gorzej** (wspólny potok obrazu
   meczu — następny punkt kolejki: przejście na wspólne moduły); ludzie — **gorzej** (bryłowy kibic3d z bliska — moduł sesji 5); ruch tłumu —
   wspólny shader (tak samo jak stadion); kamera — ujęcie z harnessu (w grze — wspólna kamera TV po przejściu na moduły meczu); otoczenie — tak samo
   na planie szerokim, drzewa z bliska ≈.
4. **Kanciastość / prześwity / migotanie:** usunięta podwójna posadzka (migotanie głębi), kostka wideo nie przecina kadru, kamera nie wchodzi w kanały;
   pełny obchód „ze wszystkich stron” — nie wykonany (sprawdzone ujęcia: TV, narożnik, przy bramce, wysokie).
5. **Wydajność** (renderer.info, kamera TV; urządzeń SE2/XR i Mali-G52 brak w kontenerze — liczby zastępcze z renderera):
   | Scena | wywołania | trójkąty | uwagi |
   |---|---|---|---|
   | hala pełna / lekka | 221 / 220 | 0,76 mln / 0,29 mln | lekka: bez odbicia, ≤ 320 kibiców, krzesełka ~60 tr. |
   | arena pełna / lekka | 187 / 179 | 3,95 mln (z cieniami) / 0,89 mln | lekka: bez cieni, piasek 35 cm, mniej drzew i kęp |
   Scalanie statycznej geometrii: ~700 → ~200 wywołań. FPS na słabych telefonach — niezmierzony (brak urządzeń).
6. **Mechanika:** bez zmian w tym etapie.
