# Studio obrazu meczu (`scripts/studio-meczu/`)

Pętla podnoszenia wyglądu i „życia” meczu 3D do poziomu transmisji TV: **render → pomiar FPS → ocena wzrokowa (zrzuty
i sekwencje klatek przed/po) → poprawka**. Testy idą na **buildzie strony** (folder PWA jak na gh-pages), nie na jednym pliku html.

```bash
cd gra-menedzer
npx tsx scripts/studio-meczu/slonce.ts                     # astronomia meczu: słońce, pora, temperatura (tester CLI)
node scripts/studio-meczu/studio.mjs --buduj               # build strony + wszystkie scenariusze, przed i po (ok. 30–50 min)
node scripts/studio-meczu/studio.mjs --strona <katalog>    # gotowy build (np. z bramki strony)
node scripts/studio-meczu/studio.mjs --scenariusze ekstraklasa_noc --warianty po --bez-throttle --sekundy 4
```

```bash
bash scripts/studio-grafiki/szybki.sh                                   # szybki build (kilka sekund) — strona dla dwóch narzędzi niżej
node scripts/studio-meczu/plynnosc.mjs [--profile iphone,android,desktop] [--sekundy 20]   # TESTER PŁYNNOŚCI — wynik w liczbach
node scripts/studio-meczu/ujecia.mjs --profil iphone [--kariera] [--tylko tv,powtorka,cieszynki,murawa]   # STUDIO UJĘĆ — zrzuty
```

* **`plynnosc.mjs`** — mecz w obrazie TV z auto-jakością jak u gracza, CPU spowolniony jak w telefonie (iPhone 4×, Android 6×),
  profile z `urzadzenia.mjs` (UA, ekran, dotyk). Liczby: p50/p95/p99 czasu klatki, 1% low, % zacięć (> 1,5× budżetu), klatki
  > 100 ms, czas wątku JS na klatkę (logika + wysłanie rysowania), poziom auto-jakości, wywołania i trójkąty. Ocena: wątek ≤ 70%
  budżetu klatki, zacięcia ≤ 5%. Historia przebiegów: `plynnosc_historia.jsonl` (porównanie przed/po poprawką).
* **`ujecia.mjs`** — zrzuty realizacji: kamera TV, zza bramki, powtórka z kilku kamer (generator `realizm3d/ujeciaTV`),
  pokaz cieszynek z generatora `realizm3d/cieszynki` (`__studio.cieszynka(typ, wariant)`), koło środkowe z góry: wzór koszenia
  i logo z haka murawy. `--kariera`: nowa kariera, mecz DOMOWY na żywo — prawdziwy stan murawy (`s.murawa.koszenie`).
* **`ruch.mjs`** — TESTER PŁYNNOŚCI RUCHU: próbkuje `__studio.ruch()` (pozycje postaci i kamery w czasie sceny) w każdej klatce;
  liczy skoki (> 1,2 m na klatkę), szarpnięcia (przyspieszenie > 18 m/s²), prędkości ponad ludzkie (> 10,5 m/s) i szarpnięcia
  kamery poza cięciami. Wynik w % klatek na postać + historia `ruch_historia.jsonl`.
* `ujecia.mjs --dt 0.2` (domyślnie) — większy krok czasu sceny w programowym renderze, żeby powtórka i cieszynki ruszały
  w kolejnych zrzutach; `ujecia.json` ma stan powtórki przy każdym zrzucie (`__studio.stanPowtorki()`: ujęcie, kamera, postęp).
* `__studio.rozbicie()` rozbija grupy > 25% trójkątów do 3 poziomów (np. stadion › trybuna) z opisem (instancje, materiał,
  trójkąty, cień) — `plynnosc.mjs` drukuje 30 najdroższych pozycji.
* **`urzadzenia.mjs`** — wspólne: profile urządzeń, licznik rysowania WebGL (wywołania/trójkąty z każdego płótna), statystyki
  klatek, serwer strony, wejście w „Szybki mecz”, zrzut płótna. Używa go też `scripts/studio-grafiki/sceny3d.mjs`.

Generatory meczu (czyste moduły, tester: `npx tsx scripts/dodatkowy-realizm/tester.ts ujecia|lod|cieszynki|zaslony`):
`src/ui/three/realizm3d/ujeciaTV.ts` (zestawy kamer powtórki wg gola), `profilLod.ts` (LOD i limit klatek wg urządzenia
i auto-jakości), `cieszynki.ts` (plan radości z DNA strzelca i sytuacji meczu, w tym „piłka z siatki na środek”),
`zaslonySponsorow.ts` (zasłonięte logo w UEFA na wyjeździe w kraju z zakazem branży).

Wyniki: `<scratch>/studio_meczu/` (`STUDIO_TMP` zmienia katalog roboczy) — `raport.html` (zrzuty przed/po obok siebie,
sekwencje klatek kamery TV i powtórki, tabela FPS), `wyniki.json`, katalogi `<scenariusz>/<wariant>/*.png`.

## Scenariusze

| id | mecz | warunki | data gry, godz. |
|---|---|---|---|
| `ekstraklasa_dzien` | Lech – Legia | słońce | 29.08.2026 15:00 |
| `ekstraklasa_noc` | Górnik – Raków | jupitery | 24.10.2026 20:30 |
| `klasaB_deszcz` | dwa kluby klasy B (śląskie) | deszcz | 26.09.2026 16:00 |
| `zima_snieg` | Jagiellonia – Pogoń | śnieg, jupitery | 20.02.2027 17:30 |

Sterowanie (tylko test, gra bez tych kluczy działa normalnie):
* `localStorage.dz_zrzuty_warunki` — pora i pogoda (istniejący mechanizm `MeczNaZywo.warunki`);
* `localStorage.dz_studio` — `{"tv":true|false,"data":"RRRR-MM-DD","godz":"HH:MM","jakosc":0–3}`: obraz TV albo „przed”,
  data GRY dla sceny (pora roku, słońce, temperatura — nigdy zegar urządzenia), wymuszony poziom jakości;
* `window.__studio` (tylko przy `dz_studio`): `perf()`, `czasyKlatek()`, `reset()`, `jakosc(j)`, `powtorka()` (powtórka
  ostatnich sekund z nagrania, bez wpływu na mecz), `ujecie(poz, cel, s)`.

## Co jest w obrazie TV (`src/ui/three/tv/`)

| moduł | rola |
|---|---|
| `slonce.ts` | położenie słońca (NOAA: deklinacja, równanie czasu, CET/CEST), pora (dzień / złota godzina / zmierzch / noc), orientacja boiska z DNA obiektu (oś ~N–S ±25°, trybuna główna z kamerą od zachodu), temperatura meczu z daty gry, godziny i pogody, barwa słońca |
| `oswietlenieTV.ts` | słońce (kierunek, barwa, siła, miękkość i siła cienia wg zachmurzenia), niebo i mgła horyzontu z wysokości słońca, jupitery w miejscu prawdziwych masztów (≤4 światła — grupy ćwiartek, moc wg szczebla), poświata naświetlaczy (bloom, 1 wywołanie), wiązki światła w wilgotnym powietrzu (1 wywołanie), tania mgła warstwowa (3 płaty z szumem w shaderze), „kaskada” cieni wokół kadru z przyciąganiem do teksla |
| `obiektywTV.ts` | przebieg po OutputPass: grading wg pory/pogody, winieta, aberracja, ziarno, rozmycie ruchu kamery, krople/płatki na szkle (przecierane przy cięciu), plansza „wipe” i znaczek „POWTÓRKA · KAMERA n” |
| `paraZUst.ts` | para z ust w rytmie oddechu (temperatura z daty gry; 1 wywołanie, ruch liczony na GPU) |
| `studio.ts` | ustawienia i uchwyt studia |

W `Mecz3D.tsx`: powtórka gola z trzech ujęć (zza bramki, niska kamera „szynowa” przy linii, obrotowa z bliska) z cięciami
i głębią ostrości, przebitki po golu (ławka strzelców, trybuna), reakcje na zmarnowaną okazję (ręce na głowie — zawodnicy
i trener), cienie od jupiterów z prawdziwych masztów, ubiór z temperatury meczu. W `pilkarzModel.ts`: oddech zależny od wysiłku
(średnia prędkości z ~10 s — zadyszka po sprincie), przenoszenie ciężaru w staniu (kontrapost przy IK stóp), falowanie koszulki
w shaderze (luźniej dół i rękawy, mocniej w biegu). W `stadion3d.ts`: `swiatla()` zwraca uchwyty świateł.

Reżyseria (poprawki po recenzji AAA): wybrana kamera działa też w czasie prezentacji drużyn (kadr reżysera tylko w trybie
„auto”, podniesiony ponad ławki i sztab); „Kamera zawodnika” w obrazie TV — trzecioosobowa ~6 m za i ~3 m nad zawodnikiem
najbliżej piłki, bez zawodników na boisku kadr na piłkę (wcześniej zostawał stary widok z góry); kamera TV ciaśniej (~40 m kadru).
Dźwięk przestrzenny: co 3. klatkę (i po cięciu) `ustawKamereDzwieku(pozycja, cel)` z `src/ui/dzwiek/zgodnosc`.

Mecz zawsze w 3D (`MeczNaZywo.tsx`): bez przełącznika na 2D; podgląd 2D tylko awaryjnie (brak WebGL / awaria kontekstu lub
kawałka 3D) z komunikatem i przyciskiem „Spróbuj ponownie 3D”. Słabszy telefon = niższy poziom auto-jakości, nie 2D.

## #56 — mecz jak w nowoczesnej grze (08.12, wieczór)

* **Operator kamery TV** — `src/ui/three/realizm3d/operatorTV.ts` (czysty moduł): wyprzedzenie piłki (~0,5 s lotu, maks. 9 m),
  miękka strefa martwa (drobny ruch piłki nie kołysze kadrem), tłumienie krytyczne panoramy i zoomu (bez szarpnięć na starcie
  i końcu ruchu), odjazd zoomem przy długim podaniu, cięcie przy przestawieniu piłki do nowej akcji. Test:
  `npx tsx scripts/dodatkowy-realizm/tester.ts operator` (dawny lerp vs operator: maks. przyspieszenie kadru 94 → 54 m/s²,
  średni zryw 33 → 27 m/s³ przy 60 kl./s).
* **Tłum z kamery TV** — `stadion3d.ts › materialKibica`: sylwetka mniejsza niż ~12 px → zamiast migoczącego alphaTest gęsty
  „dywan” ludzi (barwy instancji, ciemniejszy dół, głowy ze skórą/włosami z DNA, szczelina rzędów); bliżej bez zmian (atlas, 3D).
* **Murawa** — `zasoby/murawa.ts`: wyraźniejsze pasy koszenia w wyższych ligach (połysk 0,13 → 0,18 w Ekstraklasie), mniej plam
  makro na równej darni (plamistość wg parametrów szczebla — niższe ligi bez zmian).
* **Ruch** — nowe klipy studia ruchu (`scripts/studio-ruchu/ruch/pozy_aaa.py`): wślizg boczny i blokujący (ze wstaniem), ślizg na
  kolanach po golu, bramkarz 1 na 1 (gwiazda, obrona nogą); wślizg w meczu nie jest już ucinany w połowie klipu.

## Auto-jakość (cel 60 FPS na iPhonie)

Telefon startuje od poziomu 2 (komputer 3); co 2 s średni FPS. Telefon: < 50 → poziom niżej (blokada wejścia wyżej na 12 s),
wyżej przy ≥ 57 kl./s i czasie wątku < 8 ms; limit równych 30 kl./s dopiero na poziomie 0. Komputer: < 31 niżej, > 50 wyżej.
Telefon na poziomie ≤ 1: ciężkie siatki stadionu (trybuny, otoczenie) nie rzucają cienia — cień rzucają postacie i bramki.

| poziom | co działa |
|---|---|
| 3 | wszystko + głębia ostrości (powtórki, przebitki), rozmycie ruchu kamery, mapa cieni 2048 co klatkę |
| 2 | bloom nocą, wiązki, krople, mapa cieni 2048, cienie od jupiterów |
| 1 | mapa cieni 1024 co 2. klatkę, obiektyw TV bez rozmycia i kropel, bez wiązek, mgła warstwowa, uproszczona murawa, rzadszy mikser dalekich postaci, bez IK stóp, rozdzielczość ×0,8 |
| 0 | bez łańcucha efektów (render wprost), rozdzielczość ×0,66 (min. DPR 1) |

LOD: sylwetki dalekich postaci (zawodnicy > 95 m, służby > 45–52 m), mikser co 2.–3. klatkę daleko od kamery (`OSZCZ_ODL`).

## Uwagi

* SwiftShader (kontener) renderuje programowo — FPS bezwzględne są wielokrotnie niższe niż na telefonie; porównywać warianty
  i poziomy między sobą, a „logika”/„rysowanie” (czas wątku JS na klatkę) przy CPU 4× traktować jako budżet procesora iPhone'a.
* Wariant „przed” to ta sama kompilacja z `dz_studio.tv=false` (dawne światło, bez obiektywu, ruchu wtórnego i nowej reżyserii).
* Stroje w meczu = ekran Stroje: `wzorStroju.malujProjekt` (wspólna tekstura drużyny, osobno bramkarz, 512 px) rzutowana w
  shaderze koszulki (`pilkarzModel.materialStroju`, panele `RZUT`); sponsorzy z `sponsorzyStroju(s, klub)`; bandy bez gotowej
  tekstury marki — logo z `logoSponsora/uriLogo`. Hak na naszywkę rękawa: `OpcjeModelu.sponsorzy` (miejsce `rekaw`).
* Mała murawa (pojemność < 1500): kamera TV na rusztowaniu tuż za linią (drzewa i płoty nie zasłaniają kadru).

## Sceny tła 3D — bramka (`sceny.mjs`)

`node scripts/studio-meczu/sceny.mjs <nazwa> --url http://localhost:PORT/ [--ujecia "biurko@11,jupitery@17"]` — patrz
`scripts/studio-grafiki/README.md` („Bramka jakości”). Uruchamiane razem z audytem ekranów przez `scripts/studio-grafiki/bramka.sh`.

## Twarze prawdziwych osób w modelach meczowych (bez buildu)

`node scripts/twarze-podobienstwo/zrzuty.mjs --mecz --kluby "Cracovia" [--ile 10]` — esbuild + Playwright, modele meczowe
(`stworzPostac` jak `wyglad3D`) z cechami z `src/data/cechyRealnych.ts` (wygląd na podobieństwo z publicznych danych tekstowych,
bez zdjęć) — zrzut „przed” (tylko DNA) i „po”. Spójność portret ↔ boisko: `npx tsx scripts/twarze-podobienstwo/spojnosc.ts`.

## Przepisy wokół meczu — tester `scripts/przepisy-r9` (audyt 9.12)
`npx tsx scripts/przepisy-r9/tester.ts [--bez-sezonu]` (przez kolejkę ciężkich poleceń): minuty Młodzieżowca 2.0 z przebiegu meczu
(zmiany, czerwone, doliczony czas i dogrywka), mnożniki PP / UEFA / kadr, delegat meczowy PZPN i jego koszty, obserwator sędziów
wg szczebla, agenci z licencją FIFA, transfery małoletnich (art. 19) — przypadki graniczne + sezon bota. Opis: `scripts/przepisy-r9/README.md`.

## Łowca błędów — `scripts/lowca-bledow` (9.12)
Kariery automatyczne na wielu szczeblach (klasa C … Ekstraklasa, puchary UEFA, selekcjoner kadry) z inwariantami testy-gry, korektorem tekstów (NaN/undefined, liczebniki, przypadki), realiami PZPN/UEFA i zapisem/odczytem co sezon (`kariery.ts`), oraz klikacz przeglądarki na profilach iphone/android-slaby (martwe przyciski, wolne ekrany, przewijanie, zapis po przeładowaniu — `klikacz.mjs`). Szczegóły: `scripts/lowca-bledow/README.md`. Ciężkie — tylko przez `kolejka.sh ciezka`.
