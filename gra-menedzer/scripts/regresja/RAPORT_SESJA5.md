# Raport sesji 5 — nowa postać 4K (gałąź `claude/sesja5-postac`)

## Etap E1 — nowe ciało, szkielet, proporcje i morfy z DNA (stan: w toku — korki do akceptacji gracza)

**Zrobione**
* Nowe ciało z pełnej siatki MakeHuman/MPFB (CC0): ~19 tys. wierzchołków ciała, palce z paznokciami, uszy, powieki,
  prawdziwe gałki oczne z rogówką (MakeHuman „high-poly eyes”, CC0; tęczówka z własnej tekstury 2048, kolor z DNA).
  Generator w repo: `scripts/postac4k/` (`buduj.sh` — pobranie z kontrolą licencji → tekstury → GLB → osadzenie; odtwarzalny bajt w bajt).
* **Ten sam szkielet 53 kości i te same 52 klipy** (orientacje kości identyczne, stawy przesunięte ≤ 5 mm) — animacje i sesja meczu
  działają bez zmian. Opis szkieletu/API: `src/ui/jakosc4k/PLAN_POSTAC_4K.md` § 10.
* 80 morfów: 44 morfy tożsamości portretu (dotąd model miał 20), wiek/płeć/pochodzenie (bez przesuwania szkieletu), budowa ciała
  z BMI i somatotypu (`c_waga, c_chudy, c_miesnie, c_wiotki, c_brzuch…` — `sylwetka3d.wagiMorfowCiala`), 25 jednostek mimiki FACS.
  Test: 2000 zawodników świata = 2000 różnych wyglądów; ta sama osoba po zapisie/wczytaniu = ten sam wygląd (parytet 160–162).
* Stroje na nowym ciele jako warstwy tkaniny: brzegi cięte dokładnie po linii (bez zębów), obrąbek podwinięty, koszulka opada
  z łopatek i klatki (nie oblepia brzucha i pośladków), kołnierz 3D na dawnej linii dekoltu, **spodenki we współczesnym kroju**
  (prosty brzeg 0,705 m — ok. dłoń nad kolanem, ~2/3 uda), lajkry kończą się z nogawką.
* **Jednolita skóra**: pod getrem leży prawdziwa skóra; opuszczony getr odsłania tę samą skórę co ręce i twarz (hak w shaderze getra
  WebGL + port WebGPU). Pas skóry pod rękawem w tej samej części co przedramię.
* Masywni: tusza jako kształt ciała + odwiedzione ramiona (ręce nie wchodzą w strój).
* Korki: kopyto budowane z projektu (otwarte z tyłu — skarpeta antypoślizgowa wchodzi do buta), dwa rodzaje z DNA:
  **niski** (kołnierz pod kostką, skarpeta widoczna nad butem) i **ze skarpetą** (dzianinowy kołnierz na kostce, ~37% zawodników).

**Uwagi gracza w trakcie (wszystkie wdrożone albo w toku)**
* poszarpane stroje → cięcie po linii + obrąbek; długość spodenek wg UEFA/FIFA/PZPN; lajkry równo z nogawką; jednolita skóra;
  ręce w stroju u masywnych; skarpeta w bucie; korki płaskie, niskie, dwa rodzaje; **wzory z internetu i z filmów gracza 1:1**
  (zasada wpisana do PLAN § 10; poproszono sesję główną o opisy/klatki filmów — nie ma ich w repo).

**Nie zrobione / do akceptacji**
* Korki — druga wersja (po uwagach gracza „trepy”, „dziadostwo”): przyczyna — dach cholewki niższy niż podbicie, skarpeta
  przebijała całe podbicie (wyglądało jak balerina/kapeć), szpiczasty nosek. Teraz: kopyto z projektu prawdziwego korka FG
  (cholewka zakrywa podbicie do języka ~9,5 cm, otwór tylko wokół kostki, zapiętek-miseczka ~6,8 cm, pod kostkami ~5,8 cm,
  nosek migdałowy uniesiony ~1 cm, ścianki zbiegają się ku górze), stała topologia przekroju (otwór maleje płynnie — bez fałd),
  stopa w skarpecie wciśnięta pod projekt (niewidoczna), but sztywny ze stopą (bez wag goleni), **sznurówki 3D** (6 poprzeczek +
  kokardka, kolor pary z generatora korków albo kontrast), **język** nad sznurowaniem, cienka płyta z kołkami (lanki FG, wkręty SG,
  AG, TF — widoczne przy uniesionej stopie). Dobór podeszwy do pogody i nawierzchni był już w grze (generatorKorkow/podeszwa:
  sucho FG, deszcz SG, sztuczna AG — wkręty zakazane, mróz TF, hala IC) — test 163.
  Zdjęć referencyjnych nadal brak: upload.wikimedia.org i API Commons odpowiadają 429 (bez obchodzenia) — kształt wg typowych
  proporcji korka FG. Do dopracowania: wariant „ze skarpetą” — przód kołnierza przy języku ma jeszcze ostrą krawędź; kolor/znak
  cholewki rysuje `korki3d` (agent 4K).
* Skóra 4K (pory, SSS, pot) — E2; tekstura skóry tymczasowo z dawnego modelu (układ UV MakeHuman).
* Włosy na nowej czaszce — brzeg „czapki” przy uchu schodkowy na podglądzie bez shadera (w grze przykrywają go malowane włosy
  i karty) — E3. Postacie cywilne (trenerzy, kibice, ochrona) dalej na dawnym modelu cywila — E6. LOD L0–L3 — E6/E7.

**Ujęcia wzorcowe (W) — poziom z filmów**: W5/W6 (sylwetki, 3 różne osoby) — częściowo; W1–W4, W7–W8 — jeszcze nie (E2+).

**Zrzuty** (`scripts/regresja/zrzuty_sesja5/`, 1600×1600): `e1_{twarz,cialo_przod,cialo_bok,cialo_tyl,dlonie,trzy_osoby}_{przed,po}.jpg`,
`e1_buty_{niskie,kolnierz,bok}_po.jpg` (1. wersja korków), `e1_korki2_{skos,bok,tyl,kolnierz,lanki_FG,wkrety_SG}_po.jpg` (2. wersja: sznurówki, język, kołki), `e1_slaby_vs_4k_po.jpg`, `e1_gra_stroj4k_po.jpg` (prawdziwy widok gry: strój 4K na nowym ciele,
zwykły i masywny zawodnik). Podgląd bez gry: jednolite kolory stroju (tylko kontrola bryły); strój 4K — zrzut z gry.

**Testy**: `npx tsc --noEmit -p .` czysto; `parytet-trybow --tylko 160-162` + 29,50,54,64,76,79,83 zielone; `jakosc4k/tester.ts` — 46/46.
Rozmiar: `modelPilkarza.ts` 5,2 MB (base64; GLB 3,9 MB z kwantyzacją KHR_mesh_quantization).


## Etap E1 — korki v2.1 i wymiary stroju na nowym ciele (23.12)

**Zgodność z WSPOLNE_ZASADY:** odstępstwa: ① K11 getry — decyzja gracza 2.1.11 („do kolana tuż pod rzepką”, 0,53 m) różni się od
pomiaru z filmów (8–14 cm pod rzepką) — zostawiona decyzja gracza, konflikt zgłoszony sesji głównej; ② zdjęcia referencyjne korków —
Wikimedia 429 (bez obchodzenia), kształt wg typowych proporcji FG; ③ mechanizm dopasowania stroju — strażnik 12 póz jeszcze nie zbudowany.

| Decyzja | Status |
|---|---|
| D1 4K | dotyczy — w toku: geometria gęsta; tekstury skóry 4K = E2 |
| D2 postać od zera | dotyczy — zgodne (MakeHuman CC0, nowe ciało, twarz, oczy) |
| D3 wzorzec Gra B | dotyczy — mierzone K1–K15 (poniżej) |
| D4 silnik | nie dotyczy (sesja 4) — szkielet i klipy bez zmian |
| D5 zero kanciastości | dotyczy — poprawione: płyta podeszwy 72 przekroje (było 18), nosek łukiem; do poprawy: przód kołnierza dzianinowego |
| D6 iPhone/WebGPU | dotyczy — haki WebGL+TSL; budżet LOD = E6 |
| D7 darmowe narzędzia | dotyczy — zgodne (MPFB/MakeHuman CC0, numpy, gltf-transform); Blender/basisu — E2 |
| D8 stroje | dotyczy — korki prawdziwe (cholewka, sznurówki, język, kołki), lajkry ≤ spodenki, jedna definicja wymiarów (krojStroju/WYSOKOSC_GETRA) |
| D9 unikalność | dotyczy — zgodne (test 160/161) |
| D10–D11 | nie dotyczy |
| D12 przepisy/źródła | dotyczy — dobór podeszwy wg warunków (test 163); źródła w README |
| D13 jeden organizm | dotyczy — zgodne (test 162, pełny parytet zielony) |
| D14 | nie dotyczy |
| D15/D16 zrzuty przed pokazaniem | dotyczy — zbliżenia korków wysłane sesji głównej do porównania |

**K1–K15 (FILMY_ANALIZA §10.10):** K2 głowa:wzrost ≈ 1:8,1 (oko–korona 0,116 m ×2; cel 7,6–8,0 — lekko za mała głowa, do E3);
K4 kontur — siatka gęsta, bez załamań na sylwetce głowy/barku (kontrola wzrokowa); K11 spodenki — **poprawione**: dół 0,67 m
= 9 cm nad środkiem rzepki (było 12,5 cm), getr „do kolana” 4,8 cm pod rzepką (decyzja gracza, poza progiem K11 — zgłoszone);
K5–K10, K12–K15 — E2/E3 (skóra 4K, oczy z wilgotną krawędzią, zęby, mimika w czasie, oddech) — jeszcze nie spełnione.

**Zmiany:** spodenki dłuższe (KROJ_SPODENEK.brzeg 0,67; obrąbek kończy się dokładnie na brzegu; nogawka ≥ 3 mm od skóry —
zapas 2,5 mm w teście), getr „nad kolano” 0,62–0,64 m (≥ 3 cm pod spodenkami), lamówka rękawa dopasowana do siatki 4K
(BRZEG_REKAWA: −1…5 mm → 0,5…2,8 mm), test spodenek respektuje `kroj2111`; korki: nosek łukiem elipsy, gładka płyta podeszwy.
**Zrzuty:** `e1_korki2_{gora,podeszwa_FG,podeszwa_SG,przod34,zawodnik_stoi}_po.jpg`, `e1_k11_spodenki_getry_po.jpg`.
**Znalezione u innych:** brak nowych.

**Po recenzji sesji głównej (2890c6b4):** marka na korku 4K jako smuga na boku (bez okrągłej plakietki „T”; marki własne z
generatorKorkow zostają), płyta podeszwy ~6,5 mm (było ~1 cm), kołki 12–14 mm stożkowe, nosek uniesiony ~1,4 cm, mniejsze
zagięcie przy języku. „Półprzezroczyste spodenki” i „kredowa skóra” na zrzutach — błąd PODGLĄDU (części skóry bez tekstury);
w grze skóra jednolita (zrzut studia 360°). Podgląd poprawiony, zrzuty odświeżone. Getry „do kolana”: decyzja gracza 2.1.11 zostaje
(odstępstwo od K11 z decyzji gracza). Przepis 4: model meczowy bez biżuterii — test 163.

## Strażnik dopasowania stroju (parytet 164) — 23.12
`scripts/parytet-trybow/straznikStroju.ts`: GLB postaci bez renderera, morfy ciała + skórowanie liniowe jak three.js, 13 póz z klipów
gry (spoczynek, stoi, trucht, sprint×2, strzał, wślizg, radość-skok, radość-pięść, parada wysoka, główka, hamowanie, leży) × 5 typów
ciała (przeciętny, masywny, szczupły, umięśniony, starszy) = 65 pomiarów, z korektą postawy gry (odwiedzenie ramion).
**Wyniki:** skóra pod warstwą przez tkaninę — **0** (było 2 wierzch./3,1 mm u masywnego w paradzie → zakładka wciśnięta 2,5 mm);
szpary przy brzegach (rękaw, dół koszulki, nogawka, getr, skarpeta) — **0**; ręce w stroju (przedramię/dłoń w bryle koszulki
lub spodenek) — bez korekty do 39,5 mm (dłonie w spodenkach w pozie „stoi”), po wprowadzeniu `ODWIEDZENIE_4K = 0,1 rad`:
2082 wierzch. / 65 pomiarów, najgłębiej 29,1 mm (sprint, zamach ręki przy biodrze) — próg regresji ≤ 30 mm, **docelowo 0**:
potrzebna korekta IK dłoni/przedramion względem bioder w Mecz3D (sesja 4) — zgłoszone. LOD: jedyny poziom siatki LOD0 (LOD1–3 = E6).

## Etap E2 — skóra 4K, krok 1: mikrostruktura (23.12)
`src/ui/three/postac4k/skora4k.ts`: deterministyczna (bez plików, offline) kafelkowana mapa normalnych i szorstkości 1024² ×16
na atlasie UV skóry (≈ 16 tys. px na szerokość ciała): pory 0,1–0,4 mm (gęstość ~ kilkaset/cm²), relief naskórka (siatka bruzd),
szum naskórka; szorstkość wyższa w porach i bruzdach. Nałożona na jeden materiał skóry (twarz, szyja, ręce, nogi) w pełnym
profilu; słaby profil — bez map (automatyczne obniżenie). Wzór: proporcje z dermatologii, bez zdjęć/skanów osób.
K5 (pory/mikrostruktura w zbliżeniu, brak „plastiku”) — spełnione na zbliżeniach; K6/K7 (zakres jasności, światło 2:1) — do
sprawdzenia w scenie gry ze światłem sesji 3. Dalej w E2: podpowierzchniowe rozpraszanie (ciepła poświata w cieniu), pot/połysk wg
wysiłku i pogody, maska bez porów na ustach i powiekach, albedo 4K (piegi, naczynka, zmiany wg wieku).
**Zrzuty:** `e2_skora_{twarz,blisko}_{przed,po}.jpg`, `e2_skora_ciemna_po.jpg`, `e2_skora_ramie_po.jpg` (podgląd bez shadera twarzy
gry — oczy/włosy w podglądzie uproszczone). **Znalezione u siebie:** wzór dzianiny koszulki na przodzie rozciągnięty/poszarpany
(UV powłoki koszulki z atlasu ciała) — do poprawy (dopasowanie stroju, sesja 5).

## Etap E2 — blokada 1: oczy (23.12)
**Zgodność z WSPOLNE_ZASADY:** D1 4K — tekstura oka 2048² (tęczówka w układzie biegunowym 2048×384), rzęsy geometrią; D2 iPhone
17 Pro Max 60 kl./s — rzęsy 1800 trójkątów na postać (dwoje oczu), bez nowych tekstur i przejść renderu; D4 bez klocków —
spełnione; D7 darmowe narzędzia (numpy/Pillow, MakeHuman CC0 high-poly eyes); D9 bez skanów/zdjęć osób — wzór tęczówki proceduralny
(anatomia: włókna zrębu, krypty Fuchsa, krezka, obwódka barwnikowa, rąbek); D12 tylko moje pliki + hak w `twarzModelu.ts`
(oczy 4K — mój obszar E3); D16 porównanie przed/po w scenie gry (harness `zrzuty360 twarz4k`), oko z bliska i twarz z 3 stron.

* **Tęczówka**: kolor z portretu (DNA) + odcień, jasność i siła cieplejszego pierścienia przy źrenicy z morfów tożsamości
  (`teczowka4k`, 198 różnych tęczówek u 200 osób); włókna faliste, krypty, krezka zygzakiem, ciemny rąbek. Kodowanie tekstury:
  R = jasność zrębu, B = 1 − promień, A = maska ze źrenicą — brzeg maski ciemny jak rąbek (wcześniej niebieska obwódka po
  kompresji WebP i filtrowaniu), dekodowanie sRGB w shaderze.
* **Rogówka**: MeshPhysical z lakierem (clearcoat 1, IOR 1,376) — ostry blik wilgoci; brzeg rogówki zespawany z otworem gałki.
* **Rzęsy 3D** (`rzesy_i_lzy` w generatorze): brzeg powiek wyznaczony rzutem z przodu (gdzie gałka wychodzi spod skóry);
  górne ~110 na oko (4,2–8 mm, podkręcone ku górze, najdłuższe w części skroniowej), dolne ~40 (1,1–2,1 mm); kolor = włosy ×0,3.
  Każdy włos przypięty barycentrycznie do trójkąta powieki — wagi kości i morfy mrugania idą za powieką (zamykają się z okiem).
* **Film łzowy**: lśniący pasek wzdłuż dolnej powieki (materiał rogówki) — wilgotna krawędź.
* **Cień oczodołu**: górna powieka i rzęsy cieniują gałkę, kąciki ciemniejsze; białko cieplejsze (nie „biały plastik”).
* Model: 6,45 MB w `modelPilkarza.ts` (+0,5 MB — morfy twarzy na wierzchołkach rzęs). glTF Validator: 0 błędów.
* **Do dalszej pracy (uczciwie):** gałka MakeHuman ma ~260 ścian — w ekstremalnym zbliżeniu (zoom 14) widać łagodne pasy
  cieniowania białka; mięsko łzowe (kącik) i grubość powieki — przy albedo 4K (blokada 5).
**Zrzuty:** `e2_oczy_przed_po.jpg`, `e2_oczy_twarz_po.jpg`, `e2_oczy_twarz34_po.jpg`. **Testy:** parytet 166 (nowy), 160 (część
Rzesy), 56, 160–165 zielone; jakosc4k 46/46; tsc czysty.

## Etap E2 — blokada 4: kołnierz i szew z szyją (23.12)
**Zgodność z WSPOLNE_ZASADY:** D4 bez klocków/poszarpań — spełnione na zbliżeniu twarzy (przód, ¾); D12 — mój generator +
minimalny hak w `kolnierzSzyja3d.ts` (2.1.18, dopasowanie stroju do nowego ciała = obszar sesji 5): zakładka ściągacza na koszulkę
≤ 4,5 mm, 4 mm pod brzegiem (było: do najdalszego punktu koszulki 2 cm pod brzegiem — na ciele 4K to bark, stąd biały „karczek”
na barkach i piła w miejscu, gdzie płaski dół ściągacza przecinał koszulkę); D16 — porównanie przed/po w scenie gry.
* Przyczyna: linia dekoltu przepisana z dawnej koszulki (wysokości co 15°); na ciele 4K mięsień czworoboczny jest wyżej, więc po
  bokach brzeg wypadał 9,7 cm od osi szyi. Boki (±60…±105°) podniesione — brzeg ≤ 9,2 cm.
* **Strażnik 164 rozszerzony o szew kołnierz–szyja** (`szewKolnierza`, 13 póz × 5 ciał): promień brzegu dekoltu (≤ 93 mm),
  skok wysokości brzegu między kierunkami co 7,5° (≤ 8 mm — bez piły), rozejście brzeg–szyja w ruchu (≤ 25 mm; dziś maks. 0,6 mm).
* Przy okazji: poprawka `teczowka4k` (ujemny hasz z ujemnych morfów dawał granatową, płaską tęczówkę) + test zakresu w 166.
* Zostało: wąski pas koloru ściągacza malowany shaderem pod pierścieniem po bokach (bez prążka) — do zgrania z agentem 4K
  (kołnierz/dzianina to jego obszar); wzór dzianiny koszulki rozciągnięty na brzuchu (UV z atlasu ciała) — następny krok.
**Zrzut:** `e2_kolnierz_przed_po.jpg`. **Testy:** 164 (nowy pomiar), 56, 57, 76, 83, 160–166 zielone; jakosc4k 46/46; tsc czysty.

## Etap E2 — seria po regułach 23.12 (wzorzec = klatki Gra B N1–N14)
**Zgodność z WSPOLNE_ZASADY:** D1 4K (tekstura oka 2048², kula gałki 18×48), D2 — WebGPU: port TSL oczu (bez niego scena
z postacią cofała się do WebGL), karty włosów i strefy barwne zgodne z WebGPU; D4 bez łat i poszarpań na głowie z 4 stron;
D12 — moje pliki + haki: `zgodnosc.PORTY_ZNANE` (renderer), `kolnierzSzyja3d` (2.1.18), `karty.ts` (pole `t`), opisane w
commitach; D16 — porównanie: klatka N10 01:00 (zbliżenie dwóch zawodników przy zmianie) obok zrzutów twarzy z gry.

Zrobione (commity 0fbef5c5, 755d2b12, c69138af, d1ac0943):
* **Białko oka bez smug** — prawdziwa przyczyna: WebP z alfą zmieniał RGB pikseli o alfie 0 (białko 219 → ~122 w pasach);
  `exact=True`. Gałka MakeHuman zastąpiona kulą proceduralną (ta nie była kulą — promień 0,88–1,07 — i miała pas
  rozciągniętych UV), normalne promieniowe, białko matowe (blik daje rogówka i film łzowy).
* **Port WebGPU oczu** (`portyPostaci.oczy4k`) — iPhone 17 Pro Max pracuje w WebGPU; bez portu materiał oczu blokował WebGPU.
* **Ucho** — małżowina bez farby włosów i bez czapki (linia włosów obchodzi ucho łukiem, maska ucha 4K w GLSL i TSL); karty
  włosów z głowy portretu w strefie ucha odrzucone (wisiały w powietrzu).
* **Linia włosów / czapka** — czapka 4K to skóra głowy (te same UV): ten sam materiał i ta sama farba co skóra, szew czapki
  przeniesiony w skórę bez włosów → boki i kark jak naturalne cieniowanie fryzury (fade), bez wielokątnych łat i schodków.
* **Włosy (karty)** — ciemniejsze nasady / jaśniejsze końce, połysk w kolorze włosa, czapka bez szarego „kasku”.
* **Albedo** — strefy barwne twarzy 4K (nos, policzki, uszy czerwieńsze; cień pod oczami; jaśniejsze czoło), GLSL + TSL.
* **Hak dla sesji 4** w strażniku: `globalThis.__korektaRak` (obrót ramienia wokół barku po mikserze).

**Luki (uczciwie, przed zgłoszeniem E2):**
1. Karty włosów pochodzą z głowy portretu (dopasowanie S/T) — przy długich fryzurach z bliska „makaron”, pasma przez twarz,
   prześwity; potrzebny generator kart na skórze głowy 4K (gęstość, kępki, objętość) — największa różnica wobec N10.
2. Rozpraszanie podpowierzchniowe — próba „sheen” odrzucona (czerwona poświata na włosach malowanych na skórze); potrzebny
   człon w shaderze twarzy (GLSL + TSL) z maską włosów.
3. Wzór dzianiny koszulki rozciągnięty na brzuchu (UV z atlasu ciała) — koszulka wysokopoligonowa agenta 4K ma przyjść
   z własnym UV tkaniny; nie dubluję.
4. Wagi skóry pachy (sesja 4: ramię w klatce koszulki do 7,8 mm w sprincie) — do zrobienia, potem agent 4K przenosi wagi.
5. Drobne: jasna okrągła plama na potylicy u części osób (warstwa „żywa” portretu), pas ściągacza po bokach kołnierza bez
   prążka (agent 4K).

## Etap E2 i E6 — skóra w świetle meczu, kibic 4K, LOD, dzianina (23.12, po serii)
Zrobione (commity 2b2af738, 4d420f24, bf44f37f, 0a952828, 68f43f83):
* **Jasna skóra bez żółci (luka E2)** — pomiar w świetle meczu (`twarze-mecz`) obok N10 01:00: policzek G/B 1,51 (Gra B
  1,18–1,28). Tekstura (1,23) i paleta karnacji (1,21–1,27) były w porządku — przyczyną była wspólna funkcja
  `skoraJednolita` (nasycenie jasnej karnacji ×1,38, jasność ×1,08). Teraz ×1,04 i ×1,03 (GLSL, CPU, WebGPU), rozpraszanie
  podpowierzchniowe w odcieniu krwi i słabsze (0,2), strefy ukrwienia różowe. Po: policzek 1,28, czoło 1,23, dłoń 1,24,
  przedramię 1,33 — jeden odcień na twarzy i rękach. Zrzut `e2_skora_swiatlo_meczu_przed_po.jpg`.
* **G5.11 rozpraszanie podpowierzchniowe** — człon w shaderze skóry (GLSL + TSL) mnożony przez albedo, bez czerwonej
  poświaty na włosach malowanych na skórze.
* **G5.18 kibic z modelu 4K** — `kibic4k.mts`: wypiek z modelu gry warstwami, 879 trójkątów (dawniej 260 z pudełek), 3 pozy
  z klipów (siedzi z dłońmi na udach, stoi, ręce w górze), te same atrybuty i ten sam shader tłumu; test 168, krok w
  `buduj.sh`. Zrzut `g5_18_kibic4k_przed_po.jpg`. Do poprawki: wnętrze ust przy odchylonej głowie (tylko z bliska).
* **G5.12 LOD 0/1/2** — 61 272 / 5 625 / 2 760 trójkątów, po 2 siatki na poziom (test 167).
* **Dzianina koszulki (UV walcowe)** — 1 UV = 1 m wokół osi tułowia, rękawów i nóg — bez rozciągniętego wzoru na brzuchu.
* **Narzędzie pomiaru WebGPU** — scena `menu-stadion` znów działa (dane gry wczytane przed `nowaGra`).

**Luki (uczciwie):** karty długich włosów z głowy portretu (luka 1 wyżej); G5.14 — próba przeniesienia wagi ramienia na obojczyk/spine_03 przy barku odrzucona i cofnięta (skóra przebijała koszulkę do 13,6 mm w teście 164, zysk wzrokowy znikomy); przy uniesionej ręce „rura” rękawa to szeroki brzeg rękawa (szpara brzeg–ramię), nie wagi — do zrobienia zwężenie brzegu w ruchu; skóra w półcieniu
nadal trochę cieplejsza niż w Grze B (G/B 1,32–1,36) — część to światło sceny (biel kołnierza G/B 1,06).

## Etap E2 — domykanie przed zgłoszeniem (23.12, po południu)
Zrobione (commity d1f4aff5, b700677f, 34a4b8e6, 92ec429f, 9dbc6669, 46b285e8, f5ec2c84):
* **Bliskie rzędy z kibiców 4K (dla sesji 4)** — opcja `zbudujStadion({ kibice3d: { budzet, zasieg } })`: kibice 3D także w
  trybie lekkim (dotąd z bliska same sylwetki = „szachownica”); poprawki LOD tłumu (sylwetki zwijane wg odległości w świecie,
  aDna kibica 3D faktycznie ustawiony); głowa kibica jako bryła bez „oczodołów”, włosy z położenia w spoczynku.
* **Wzór koszulki na LOD 1/2 na piksel** (pasy, rękawy, projekt kompletu) — shader + port WebGPU `strojLod`; bez plam i skoku.
* **Koszulka bez bąbli** — łatka agenta stroju 4K (05e4b366) przeniesiona.
* **Długie włosy** — atlas pasm 4K (1152×768, podkład kosmyka, węższy zakres jasności nitek), ×1,5 kart, cieniowanie bryły
  (normalna od środka czaszki), głębia przy czaszce. Próby odrzucone: alphaTest 0,5, kolumna „pasma”, odstęp ×1,6.
* **Linia włosów** — miękkie przejście z pojedynczymi włoskami (GLSL + WebGPU); brzeg czapki na skórze z normalnymi skóry.
* **Arkusz KONTROLI** — `zrzuty_sesja5/e2_kontrola_arkusz.jpg`.

**Werdykt własny (vs N10/N1):** twarz RÓWNO, materiały RÓWNO, ludzie LEPIEJ, włosy krótkie RÓWNO, włosy długie „prawie równo”
(mniej objętości), światło twarzy płytsze (w części światło sceny). Bryły/prześwity/przenikanie = 0.

### E2 (b) + (a) — „kask” na czole i głębia twarzy w świetle meczu
* **Kask (przyczyna):** czapka włosów 4K ma rampę odsunięcia 0,8→16 mm na 35 mm od brzegu; normalne liczone z rampy patrzyły
  ku górze i świeciły jaśniejszym pasem z poszarpaną krawędzią nad czołem i skroniami. Teraz cała czapka ma normalne skóry spod niej
  (`generuj.py`, przebudowa `buduj.sh`) — pas znika (osoby 0, 4, 5 w świetle meczu).
* **Okluzja wnęk** (GLSL `twarzModelu.ts` + port TSL): oczodół pod łukiem brwiowym i kącik przy nosie, skrzydełka nosa,
  fałda nosowo-wargowa, cień pod kością policzkową (mnożnik albedo, dolna granica 0,45).
* **Połysk strefy T** (czoło, grzbiet nosa, kości policzkowe): szorstkość ×(1−0,32·strefa) — tylko postać 4K.
* Zrzut: `zrzuty_sesja5/e2_twarz_kask_okluzja_przed_po.jpg`. Testy: tsc czysto, parytet 20 + 160–169 OK, jakosc4k 46 OK.
* **Werdykt własny:** kask LEPIEJ (zniknął), głębia oczodołów LEPIEJ (umiarkowanie), połysk strefy T — ledwie widoczny w tym świetle.
* **Sylwetka całej postaci (E2, obok Gra B N3 00:48 — kadr tylko lokalnie):** `zrzuty_sesja5/e2_sylwetka_cala.jpg` (stroje 360°,
  dwa komplety). Proporcje (głowa/tułów/nogi, długość spodenek, getry, korki) RÓWNO; poza studyjna (A), w meczu animacja.

### E2 (a) — linia włosów bez szwu (uwaga sesji głównej do 988ae580)
* **Szew przez czoło (przyczyna):** pod czapką 4K jest pełna skóra głowy z tą samą farbą włosów; z czapki widać było tylko
  pierścień brzegu (cienka linia przez czoło) i łaty na skroni, gdzie przebijała przez skórę; ostra, ząbkowana krawędź włosów
  brała się z farby liczonej na czapce odsuniętej o 16 mm (wzór rozjeżdżał się ze skórą). Teraz czapka 4K ukryta
  (`twarzModelu.ts`, geometria zostaje dla korzeni kart — długie włosy bez zmian).
* **Miękki brzeg + cień linii włosów** (GLSL + TSL): gęsta farba na ~3 mm, rzadkie włoski dalej w czoło, skóra tuż pod
  brzegiem ciemniejsza o ≤15%.
* Zrzut: `zrzuty_sesja5/e2_linia_wlosow_v2_przed_po.jpg` (988ae580 → c2d923fb → teraz). Testy: tsc, parytet 20+160–169, jakosc4k 46 OK.
* **Werdykt własny:** szew LEPIEJ (zniknął), brzeg LEPIEJ (przerzedzony, z cieniem). Zostaje drobny jasny ślad na jednej skroni —
  cieniowanie samej skóry (UV ciągłe, nie tekstura) — do zbadania.

### E2 POWRÓT 1 — (1) mora tkanin, (1a) kołnierz idealnie prosty
* **Mora (przyczyna):** dzianina koszulki/spodenek (kafel 256 px, oczko ~2 mm, powt. 32) aliasowała z mapami normalnych, okluzji
  i szorstkości w „mapę poziomicową” na całym stroju (mipmapy zachowują oczka do poziomu, gdzie mają 2–3 px). Teraz splot wygaszany
  z gęstości tekseli na piksel (pochodne UV, próg 1,5–3): z daleka gładki materiał ze średnią szorstkością ORM, z bliska oczka;
  anizotropia 8. GLSL (`zasoby/tkaniny.ts`) i WebGPU (`portyPostaci.tkaninaZOdlegloscia`: normalNode, aoNode, roughnessNode).
* **Kołnierz:** (a) brzegi pierścienia z danych siatek (dekolt, szyja, bark) jako symetryczne łuki — niski szereg Fouriera zamiast
  lokalnego wygładzania; (b) gładkie max/min w profilu (bez narożników); (c) delty morfów ciała wygładzone wzdłuż pierścienia
  (najbliższe wierzchołki dawały „trapez” z przodu u góry i schodki na dole — to była główna przyczyna); (d) koszulka 4K z kołnierzem
  3D bez malowanego dawnego dekoltu (`uKol3D`: elipsa „skóry” z obwódką na karku, ciemny pas pod ściągaczem); (e) cień szwu
  (kolor wierzchołków, 2–3 mm), warga na koszulce 7 mm.
* Przy okazji: farba oczodołu tylko z przodu głowy — wcześniej dwa owale skóry na potylicy we włosach.
* Zrzuty: `e2_mora_przed_po.jpg`, `e2_kolnierz_przed_po.jpg` (przód 4×, tył — 2 komplety), `e2_kolnierz_przod_bok.jpg`.
  Testy: tsc, parytet pełny OK (w tym nowe kontrole w 169), jakosc4k 46.
* **Werdykt własny:** mora LEPIEJ (zniknęła), kołnierz LEPIEJ (0 wcięć z przodu/tyłu/boku; zostają pojedyncze piksele na styku
  z barkiem w 3/4). Port WebGPU: kod dopisany, sprawdzony tylko kompilacją i sceną bez błędów (SwiftShader).

### E2 POWRÓT 1 — (3) linia na czole i ślad na skroni
* **Linia przez czoło (przyczyna):** cięcie siatki po linii włosów (y ≈ 1,83 m) zostawia cienkie trójkąty po obu stronach — normalne
  ważone polem skakały o ~15° na 1,5 mm (pomiar GLB: 18,4°/mm) → grzbiet światła przez całe czoło. Generator: normalne do wnętrza
  głowy w pasie cięcia → średnia dobrych sąsiadów, potem wygładzenie normalnych w pasie (6 przebiegów) → 6,7°/mm.
* **Ślad na skroni:** jasne smugi w teksturze MakeHuman (dawny model) w obszarze czoła/skroni, wyciągane przez światło meczu —
  w UV tych trójkątów (884) jasne detale obcięte do lokalnej średniej, ciemne pory zostają (raz; obraz „skora_e2czolo”).
* Zrzut `e2_czolo_linia_przed_po.jpg` (osoby 0/4/5, światło meczu). Testy: tsc, parytet 20+150–169, jakosc4k 46 OK.
* **Werdykt własny:** linia LEPIEJ (zniknęła), ślad na skroni LEPIEJ (prawie zero, bardzo słaby u jednej osoby).

### E2 POWRÓT 1 — (2) spodenki, rękawy, barki
* **Spodenki („pielucha”, wybrzuszenie w kroku):** wypukłość to bryła ciała MakeHuman pod spodenkami (niewidoczna) — skóra przodu
  krocza spłaszczona do płaszczyzny przodu ud (dołek między udami wypełniony), a przód spodenek wisi prosto z bioder/podbrzusza
  (z ≥ najbardziej wysunięty punkt powyżej − 0,15·dy, jak opadanie koszulki). Bez zmiany pasa i zakładki koszulki (y < 0,95).
  Zrzut `e2_spodenki_krocze_przed_po.jpg`. Werdykt: LEPIEJ (bez wybrzuszenia; zostaje lekki cień w rozwidleniu nóg).
* **Rękawy:** pomiar w generatorze — odstęp rękawa od ramienia: mediana 10,7 mm, p90 14,6 mm (≤ 1,5 cm jak N3). Ciaśniejszy rękaw
  (7–11 mm) łamał strażnika 164 (parada z ręką w górze: skóra barku wychodzi ponad rękaw) — zostaje obecny krój. Werdykt: RÓWNO.
* **Barki:** odstęp 11 mm (mediana); kształt barku to bryła ciała (mięśnie naramienne typu „umięśniony”) — bez zmian w tym kroku.
* Testy: tsc, parytet 20+150–169 (strażnik 164: 0 przebić), jakosc4k 46.

### E2 POWRÓT 1 — (4) długie włosy: masa zamiast pojedynczych linii
* **Rdzeń:** pod kartami długich fryzur 4K nieprzezroczysta warstwa z tej samej geometrii — tekstura z atlasu, alfa pasm rozmyta
  (okno 15 px) i progowana: wnętrze każdej karty pełne, brzegi karty (zewnętrzne ~10–15 %) puste, gdzie miękka alfa kart zewnętrznych;
  kolor ×0,72 (głąb włosów), polygonOffset (karty zewnętrzne na wierzchu). Zwykły materiał PBR (WebGL i WebGPU bez portu), LOD kart
  przełącza też rdzeń, materiał zwalniany razem z kartami.
* Skóra głowy 4K pod kartami: pełna farba włosów w linii włosów (tryb 1,25 dla fryzur z kart).
* Pomiar (podgląd 5 fryzur): prześwity tła w obrysie fryzury 2,83 → 1,63 %, 2,30 → 1,38 %, 0,91 → 0,59 % (−30…40 %).
* Zrzut `e2_wlosy_dlugie_rdzen_przed_po.jpg`. Testy: tsc, parytet 20+150–169, jakosc4k.
* **Werdykt własny:** LEPIEJ niż poprzednio; wobec N10 nadal GORZEJ na brzegu (przerwy między kartami na obrysie, jasna
  przerwa na przedziałku — była już przed zmianą). Następny krok: karty obrysu gęściej + domknięcie przedziałka w generatorze kart.

### E2 POWRÓT 1 — (5) twarz w świetle meczu
* Rzeźba (GLSL + TSL): cień pod kością policzkową mocniej i szerzej (0,24 → 0,34), cień pod linią żuchwy (0,22), szczyt kości
  policzkowej jaśniejszy (+7 %), połysk strefy T ×(1 − 0,45·strefa) (było 0,32). Zrzut `e2_twarz_forma_przed_po.jpg`.
* **Werdykt własny:** LEPIEJ (umiarkowanie — wyraźniejsza bryła policzków i żuchwy); wobec N10 nadal nieco płaściej w tym świetle.

### E2 po przyjęciu POWROTU 1 — uwagi do bc619ae0 i od agenta 4K (punkty po mojej stronie)
* Lamówka rękawa bez zygzaka: wewnętrzna ścianka obrąbka koszulki 6 → 2,2 mm (przecinała skórę ramienia — ciemna poszarpana linia).
* Resztki mory na barkach: trójkąty szczytu barku daleko od osi ramienia nie dostają już UV walca ramienia (rozciągnięta dzianina
  ze schodkowym brzegiem po trójkątach); drobne fałdy tkaniny też wygaszane z odległością.
* Kołnierz przy barku: delty morfów koszulki i szyi mieszane wagą rzędu przekroju (bez fałdy przy przejściu).
* Numer na plecach: płaski numer znika, gdy projekt kompletu ma nadrukowany numer (`wzorStroju`: `dataset.numer`) — bez „ducha 110”.
* Dół koszulki gładszy (fałdy pasa ×0,35).
* Zrzut `e2_lamowka_bark_kolnierz_przed_po.jpg`. Testy: tsc, parytet 20+150–169 (164 OK), jakosc4k.
* **Jasna obwódka na linii włosów (uwaga do db63e4bb):** skóra skalpu z tekstury MakeHuman jaśniejsza od czoła prześwitywała przez
  rzadką farbę — teraz skóra głowy = ciemniejsza skóra + kolor nasad; ciągłe gęstnienie włosów zamiast binarnych włosków, mniejsze
  ząbki linii (4K). Zrzut `e2_linia_wlosow_obwodka_przed_po.jpg`. Werdykt: LEPIEJ (umiarkowanie).
* Przedziałek długich fryzur: jasny pas to czoło odsłonięte między grzywkami (poniżej malowanej linii włosów) — otwarte.
* **Obrys długich fryzur:** kosmyki (szerokie karty kępek) częściej na bokach i z tyłu (35 → do 75 % korzeni) — prześwity tła
  w obrysie 1,63 → 0,75 %, 1,38 → 1,06 % (wobec stanu przed rdzeniem: 2,83 i 2,30 %). Zrzut `e2_wlosy_obrys_przed_po.jpg`.
  Zwiad: three.js `alphaHash` (Wyman 2017, stochastyczna alfa) — stabilniejszy niż alpha-to-coverage przy nakładających się kartach,
  ale bez TAA szumi; zostaje alpha-to-coverage + rdzeń.

### Stroje według dyscypliny (decyzja d1899399) — plaża i futsal
* **Plaża boso:** nowa część „Stopy” postaci 4K (łydka + stopa z palcami i paznokciami ze skóry MakeHuman) — własne kopie trójkątów
  z UV skóry (UV getra/skarpety/buta nadpisywała pętla walców dzianiny: rozciągnięte prążki), pozycje sprzed wciśnięcia zakładki
  2,5 mm (bez stopnia światła pod kolanem i nad kostką), normalne wygładzone w pasie kostki. Opcja `boso` w `stworzModel`: ukryte
  buty, kołnierz buta, sznurówki, getry, skarpety i kołki; na LOD 1/2 te części w kolorze skóry. Stopy dostają materiał skóry
  ciała (`skoraJednolita`, hak) — wcześniej szew tonu przy kostce. Zrzut `e2_plaza_boso.jpg`.
* **Futsal:** podeszwa halowa `IC` (ten kod co w silniku: generatorKorkow / ocenaPodeszwy) — płaska guma do podłoża, bez kołków,
  matowa; getry i ochraniacze zostają. Zrzut `e2_futsal_hala.jpg`.
* Kto gra boso / w IC — z profilu dyscypliny sesji 3 (`stworzModel({ boso: true })`, `korki: "IC"`); bez zmian w meczu.
* **Werdykt własny:** plaża LEPIEJ (stopy z palcami, jednolita skóra; lekka linia światła pod kolanem z boku), futsal RÓWNO z
  przepisami (płaska podeszwa). Piasek na skórze — następny krok (punkt 31: brud/pot).

### Długie włosy — brzeg grzywki i przedziałek (cel RÓWNO z N10)
* Przyczyna schodków nad czołem (zbliżenie): szerokie, płaskie karty „kosmyków” (2,4×) nad czołem — ich boki wchodziły
  w zakrzywione czoło, przecięcie ze skórą dawało prostokątne schodki. Kosmyki tylko na bokach i z tyłu.
* Generator kart dla czaszki 4K (`czaszka4k`): gładki promień czaszki (dylatacja 3×3 + interpolacja jak pod opaską, zamiast
  najbliższej komórki), korzenie bez odrzucania całych trójkątów po masce w środku, strefa twarzy elipsą z rozrzutem.
* Przedziałek zamknięty: korzenie w pasie środka głowy dostają pasmo płasko po skórze do tyłu (rzut na czaszkę co krok, jasność
  warstwy wierzchniej) — bez jasnej kreski skóry od czoła w górę.
* Zrzut `e2_przedzialek_grzywka_przed_po.jpg`. **Werdykt własny:** LEPIEJ (gładki łuk grzywki, przedziałek domknięty); wobec N10
  blisko RÓWNO z przodu, na czubku widać pas pasm zaczesanych do tyłu. Upięte włosy (zaczes) — schodki przy linii włosów otwarte.
* Lamówka rękawa: obrąbek koszulki 2,2 → 3 mm — test A4.3 (cięcie −1…5 mm) znów zielony (−0,9…3,7 mm; przy 2,2 mm było −1,4).
* Zwiad: Unreal HairCardGenerator, Houdini Apprentice (Hair Card), HairDeck (Apache 2.0, AI z portretu) — wymagają silnika,
  Houdini/Blendera albo GPU i nie pasują do generatora w przeglądarce; zostaje własny `karty.ts`.
