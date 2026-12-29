# Studio strojów 3D — zrzuty okna 360° (`scripts/stroje3d/`)

Narzędzie do oceny wzrokowej i pomiaru okna stroju 360° (`src/ui/stroj360`) w profilu telefonu: cała postać, zbliżenie
kołnierza, getry i korki, płynność obrotu palcem. Buduje mały harness (esbuild, react-native-web) — bez buildu całej gry.

```bash
cd gra-menedzer
# PO (bieżące źródła), iPhone 390×844, DPR 2
flock $S/ciezkie.lock node scripts/stroje3d/zrzuty360.mjs po
# PRZED (kopia źródeł sprzed zmiany: cp -r src assets <katalog>/gra-menedzer/)
flock $S/ciezkie.lock node scripts/stroje3d/zrzuty360.mjs przed --zrodla <katalog>/gra-menedzer
# słaby Android: Pixel 7, CPU 4× wolniej; tylko wybrane scenariusze
flock $S/ciezkie.lock node scripts/stroje3d/zrzuty360.mjs android --urzadzenie pixel7 --cpu 4 --tylko br_zenit,pole_getry_nisko
```

Scenariusze (`SCEN` w `zrzuty360.mjs`): bramkarz z długim rękawem (fiolet + liliowe rękawy — zgłoszenie gracza), każdy krój
kołnierza z pola (okrągły, V, polo z guzikami, okrągły z listwą i guzikiem), „krótki + termo”, getry wysoko / opuszczone,
mróz. Chipy klikane po tekście (`Mróz −8°`, `Krótki + termo`, `Getry opuszczone`…).

Strój w ruchu (2.2.0): scenariusze `ruch_{kol,nad,opu}[_br]`, `ruch_lajkry`, `ruch_mroz` — trzy wysokości getra × klatki klipów gry (stoi,
sprint, strzał, wślizg, klęk) × kadry na kość; rysunek na żądanie, ~20 s na scenariusz: `node scripts/stroje3d/zrzuty360.mjs po --profil sredni
--dpr 1 --tylko ruch_nad [--poza wslizg] [--kadr kolano,tyl]`. Bez `--profil` programowy WebGL daje profil słaby.

Wynik: `$S/stroje3d/<nazwa>/<scenariusz>_{caly,kolnierz,getry}.png` + `staty.json` (fps przy obrocie palcem, ms na klatkę,
wywołania rysowania, trójkąty, geometrie/tekstury, opis ubioru z generatora).

Harness: `harness360.tsx` — `Stroj360 pelny` na stanie `scripts/zdjecie-druzyny/podglad/stan.json`; parametry w adresie:
`br=1`, `baza`, `dod`, `wzor`, `spod`, `getry`, `kol=okragly|V|polo|guzik|stojka`, `zaw=<indeks>`, `tryb=postac|stroj`.

Powiązane: kołnierz — `src/ui/three/kolnierz3d.ts` (wspólny GLSL modelu meczowego i miniatur), ubiór — `generatorUbioru`
(`kolorBielizny`, `nawykRekawa`, `ubiorZawodnika`) i `src/ui/ubior3d.ts` (`ubiorPodgladu`, `opcjeSedziego3d`, getry
z zarysem nagolennika), tester kolorów i rozkładu: `npx tsx scripts/ubior/tester.ts kolory|rozklad`.

## Mecz 3D: zbliżenia barków i getrów + pomiar

```bash
flock $S/ciezkie.lock node scripts/stroje3d/mecz.mjs mecz_po [--profil android --cpu 6] [--data 2027-01-20 --godz 19:00]
```
Szybki build (esbuild) do `$S/stroje3d/<nazwa>/strona`, „Szybki mecz” Lech – Legia (studio-meczu), kamera studia
(`__studio.ujecie`) na bramkarzy i zawodnika najbliżej środka: `mecz_barki_*.png`, `mecz_getry_*.png`, `mecz_tv.png`;
`mecz.json` — klatki/s, wywołania i trójkąty na klatkę (licznik WebGL z `urzadzenia.mjs`). `--data/--godz` — data gry sceny
(zima: termo, rękawiczki, długie lajkry).

## Łatka 1.4: skarpety antypoślizgowe, łydka nad opuszczonym getrem, rękawiczki

```bash
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/zrzuty360.mjs l14_po --dpr 1 --tylko skarpety_z0,skarpety_klB_z0,lydka_mroz_z4"
npx tsx scripts/lowca-bledow/test_lataka14.ts      # rękawiczki ≠ rękaw (wszystkie kluby i komplety), skarpety wg szczebla
```
- `skarpety_z*` (Ekstraklasa — skarpeta w kolorze getra albo pod taśmą), `skarpety_klB_z*` (`&poziom=9`, klasa B — dowolny
  kolor), `lydka_mroz_z*` (mróz −6°, getry opuszczone: skóra łydki z DNA, brzeg ochraniacza mini, rękawiczki ≠ rękaw).
- `--dpr N` — skala urządzenia (domyślnie 2), `&poziom=N` w harnessie — szczebel ligi podglądu.
- Kod: `engine/kompletMeczowy/getry.ts` (`skarpetyZawodnika`, `nawykSkarpet`, `przepisKoloruSkarpet`), `ui/three/skarpety3d.ts`
  (shader skarpety: kropki, ściągacz, taśma; obręb getra ciętego), `engine/generatorUbioru/rekawiczki.ts` (`kolorKontrastowy`,
  `widocznePrzyDloni`) — używaj ich zamiast własnego doboru kolorów rękawiczek/skarpet.

## Ekran „Stroje” na stanie gry: każdy komplet każdego klubu (zgłoszenie 1.4.1: pusty „Wyjazdowy” KSZO na iPhonie)

```bash
npx tsx scripts/stroje3d/stanKlubow.ts                                   # $S/stroj141/stan.json: Świętokrzyskie — Kielce I (Ekstraklasa … klasa B, KSZO)
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/zrzutyStroje.mjs po --kluby p1,p4,p8"            # Chromium, iPhone 390×844
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/zrzutyStroje.mjs po_webkit --przegladarka webkit --kluby p4"
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/zrzutyStroje.mjs po_psuj --psuj --kluby p4"      # symulacja utraty kontekstu WebGL
```
- `harnessStroje.tsx` renderuje prawdziwy ekran `Stroje` (obraz z 3D + chipy, okno 360°) dla klubu `?klub=<id>` (`p1`… — po jednym
  klubie z każdego szczebla, `p4` = KSZO). Runner klika chipy Domowy → Wyjazdowy → Trzeci → Bramkarski 1–3, mierzy udział pikseli
  kryjących obrazu (`pelne`, %), zbiera `pageerror` i `console.error`, otwiera okno 360° na wyjazdowym (`okno360staty.pokrycie`).
- `--psuj`: wywołania rysowania WebGL nic nie rysują (jak po utracie kontekstu na iOS) — przed poprawką puste miejsce, po: rysunek 2D.
- `--zrodla <katalog gra-menedzer>` — build ze starych źródeł (przed/po, `git archive <commit> gra-menedzer/src gra-menedzer/assets`).
- Ochrona w kodzie: `obraz3d/pamiec.ts` (`pokrycie`, `obrazWidoczny`, `usun`), `obrazPostaci.obrazPostaciSprawdzony`, kontrola
  pierwszej klatki w `stroj360/scena360.ts` (`klatkaWidoczna`) — pusty obraz/klatka nigdy nie trafia na ekran ani do IndexedDB.

## Łatka 1.6: jednolita skóra na całym ciele — pomiar i bramka (`skora360.mjs`)

```bash
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/skora360.mjs skora_po"                 # kod 1, gdy odchyłka > 3,5%
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/skora360.mjs przed --zrodla <kopia>/gra-menedzer --bez-bramki"
node scripts/stroje3d/skora360.mjs android --urzadzenie pixel7 --tylko sk0_nisko,sk3_nisko,sk6_nisko
```
Karnacje jasna/średnia/ciemna (`&sk=0|3|6` w harnessie) × getry wysoko/opuszczone. Tryb albedo (równe światło otoczenia):
próbki RGB w punktach ciała (czoło, policzek, szyja, ramię, przedramię, dłoń, udo, kolano, łydka nad getrem, szew kolano/łydka)
odczytane z bufora WebGL w tej samej klatce co rzut wierzchołków (`__stroj360.widok()`, `__stroj360.renderer()`); bramka:
czoło, szyja, ramię, przedramię, dłoń, łydka i szew ≤ `--prog` (max kanał / 255, domyślnie 3,5%). Wynik: `<id>_caly.png`,
`<id>_noga.png` (wycinek nóg w świetle sceny), `<id>_noga_albedo.png`, `skora.json` (próbki, mnożnik, kolor łydki/dekoltu, jasność).
Źródło koloru skóry: `src/ui/three/skoraJednolita.ts` (`ujednolicSkore`, `GLSL_SKORA_JEDNOLITA`, `SZORSTKOSC_SKORY`).

## Łatka 1.6.2: termo, lajkry, golf, getry bez stopy — brzegi warstw i Przepis 4 (`termo360.mjs`, `test_lataka162.ts`)

```bash
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/termo360.mjs termo_po"                     # kod 1: krawędź < 8% albo kolor niezgodny
bash $S/bin/kolejka.sh ciezka "node scripts/stroje3d/termo360.mjs przed --zrodla <kopia>/gra-menedzer --bez-bramki"
npx tsx scripts/lowca-bledow/test_lataka162.ts                                                  # logika: Przepis 4, krój termo, lamówki, getry
```
- Scenariusze (mróz −6°, „Krótki + termo”, „Getry wysoko”): biel na bieli + stójka + golf, granat + okrągły, czerwony z białymi
  rękawami + V + golf, czarny + polo, żółty w pasy + golf (krój termo z DNA zawodnika: `zaw` 0/4/7 golf, 1/2 okrągły).
- Kadry: `_caly`, `_ramie` (brzeg rękawa nad termo), `_udo` (nogawka nad lajkrami), `_szyja`/`_szyja34`/`_szyjaBok` (termo przy
  kołnierzu, golf — trzy kąty), `_kostka` (brzeg getra ciętego nad skarpetą antypoślizgową).
- POMIAR KRAWĘDZI (światło sceny): średni kolor pasa zewnętrznej warstwy przy brzegu vs pasa warstwy spodniej tuż pod nim (rękaw/termo,
  nogawka/lajkry, getr/skarpeta, kołnierz/szyja), piksele bufora WebGL w miejscach wierzchołków (strona zwrócona do kamery);
  kontrast = max kanał / 2,55 [%]; bramka ≥ `--prog` (8%). ZGODNOŚĆ (albedo, Przepis 4): rękaw z dala od brzegu vs termo,
  spodenki vs lajkry ≤ `--zgodnosc` (25% — rozrzut pomiaru przy identycznym materiale przed łatką: 15–25%; ścisła zgodność
  kolorów Przepisu 4 — `test_lataka162.ts`). Wynik `termo.json`.
- `test_lataka162.ts`: wszystkie kluby kilku ścieżek × komplety × mróz/zima/chłód — termo (i golf) = kolor rękawa, lajkry = spodenki,
  taśma = getry, jeden kolor w drużynie, 0 naruszeń `zgodnoscZPrzepisami`; golf częściej w mrozie i u bramkarzy, deterministyczny;
  lamówka brzegu ≥ 12% od koloru termo/lajkr dla KAŻDEGO kompletu; każdy w getrach ciętych; krótkie lajkry wystają 0,8–1,5 cm (1.6.3; wcześniej 4,6–6,9 cm).
- Kod: `src/ui/three/bielizna3d.ts` (brzeg rękawa i nogawki, termo, lajkry, golf — shadery, zero tekstur i atrybutów, Lambert),
  `skarpety3d.ts` (frotte, cień pod getrem, obręb i odstawanie brzegu getra), kolory: `generatorUbioru.kolorBielizny`, krój:
  `generatorUbioru.krojTermo`, skarpety: `kompletMeczowy/getry.ts` (`skarpetyZawodnika` — Przepis 4 na każdym szczeblu).

## Łatka 1.6.6: poza do zdjęcia stroju i naszywki 2026/27

- Poza w oknie 360° i obrazach postaci (`stroj360/poza360.rozluznijRece` → `rig.rece = "luzno"`, nakładana co klatkę
  w `pilkarzModel.klatkaRig`): ramiona ok. 10–15° od tułowia, łokcie lekko ugięte, dłonie obok ud — nie w spodenkach
  (zgłoszenie z iPhone'a). Zrzuty: `zrzuty360.mjs <nazwa> --tylko rece_termo,rece_masywny,rece_dlugi_br`; pomiar dłoni:
  `dlonie360.mjs` (kadr z przodu: zoom 1,8 — dłonie dalej od bioder).
- Naszywki rozgrywek: `--tylko n_ekstra_legia,n_l1,n_l4,n_pp,n_sp,n_lm,n_le,n_lk,n_repr_ln,n_repr_elms` (harness:
  `liga=ekstra|l1..l3|l4|pp|sp|lm|le|lk|repr`); kadr tablicą `[nazwa, kąt, [x,y,z], zoom]` celuje w dowolny punkt modelu.
- Lajkry pod spodenkami (`bielizna3d.CIECIE_LAJKR`, `BRZEG_NOGAWKI`): krótkie i „do połowy uda” kończą się dokładnie
  na skośnym brzegu nogawki (0,774 m od wewnątrz-tyłu, 0,794 m z boku-przodu; `ciecieWPunkcie`), siatka Lajkry ma materiał
  skóry (lajkry maluje shader bielizny nad cięciem); długie (kolano/łydka/spodnie) ciągną się obcisło spod nogawki. Nogawka odstaje od uda o `ODSTEP_NOGAWKI` (6 mm), rękaw koszulki od termo o
  `ODSTEP_REKAWA` (3 mm). Pomiar: `npx tsx scripts/latka166/test_lajkry.ts`; zrzuty:
  `--tylko lajkry_udo,lajkry_krotkie,lajkry_kolano,lajkry_masywny,lajkry_br` (kadry `udo_bok`, `udo_przod`, `rekaw`).
- Jubileusz 100. sezonu Ekstraklasy: w sezonie 2026/27 (`naszywki.SEZON_JUBILEUSZU_EKSTRAKLASY`) na rękawie złote logo
  „100” (`assets/ligi/ekstraklasa100_rekaw_*.png`, z pliku ekstraklasa.org, `scripts/latka166/naszywka_ekstraklasy100.py`),
  od 2027/28 znów standardowa naszywka PKO BP. Harness `liga=ekstra100`, zrzuty `n_ekstra100_legia,n_ekstra100_granat`;
  test: `scripts/latka166/test_naszywka_ekstraklasy.ts`.
