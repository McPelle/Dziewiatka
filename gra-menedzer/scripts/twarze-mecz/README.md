# Twarze w meczu — realizm, emocje, LOD (`scripts/twarze-mecz/`)

Twarz zawodnika, trenera i sędziego w meczu 3D to ta sama osoba co na portrecie w grze (jedno źródło: `twarzParametry.ts`
z DNA — karnacja, włosy, zarost, fryzura, wiek, kształt). Moduł `src/ui/three/twarzMeczu/` dokłada „życie” twarzy:

| plik | rola |
|---|---|
| `emocjeMeczu.ts` | czysta logika: emocje meczowe (`gol`, `krzyk`, `radosc`, `kartka`, `zlosc`, `frustracja`, `rozpacz`, `zmeczenie`, `bol`, `skupienie`…), rzut mimiki portretu na 12 morfów modelu + farbę skóry (mrużenie, lwia zmarszczka, kurze łapki, bruzdy), mruganie (tempo osoby; skupienie rzadziej, zmęczenie/złość częściej, przy sakkadzie, podwójne), wzrok (sakkady, śledzenie, mikrosakkady), progi LOD, rumieniec/pot/bladość z wysiłku |
| `twarzZywa.ts` | three.js: uniformy i GLSL (powieki i tęczówka malowanego oka, zmarszczki wiekowe jak na portrecie + mimiczne, piegi, pieprzyki, blizna, rumieniec, bladość, połysk potu), sterownik klatki (LOD z wysokości głowy w pikselach, wzrok za piłką z macierzy kości głowy, lekki skręt głowy w zbliżeniu, zadyszka ustami z `rig.wysilek`/`rig.oddechF`), `ustawCelWzroku(scena, piłka)` |
| `zblizeniaTwarzy.ts` | kadr TV „głowa i klatka piersiowa” (`kadrTwarzy`, kamera ≥ `ODL_MIN_TWARZY` = 3 m, obiektyw 28°) — przebitki w Mecz3D |

**Dlaczego nie bliżej niż 3 m (9.12, arkusz `arkusz_osoby.png`):** zdziesiątkowany model meczowy z odległości 1,8 m wyglądał
wyraźnie gorzej niż portret (oczodoły z łatanymi dziurami, wnętrze ust bez zębów i języka, styk czapki włosów). Po poprawkach
(brwi, oczy, zarost, karnacja, kołnierz, usta, karty włosów) półzbliżenie z 3 m wygląda dobrze, a pełne zbliżenie nadal nie
dorównuje portretowi — `kadrTwarzy` nie ustawi kamery bliżej (tester pilnuje progu).

Poprawki realizmu (9.12): brwi jak na portrecie (łuk z opadającym ogonem, pojedyncze włoski, bez „kreski” na czole), szpara
powiek ≈ 26 × 10 mm z fałdem powieki (wcześniej wąska szczelina z jasnym pasem), zarost w kolorze włosów z DNA w kropkach
(nie czarna plama w cieniu), nasycenie karnacji jak na portrecie i czapka/łysina w jasności twarzy, kołnierz koszulki przy
szyi (bez beżowego pasa, wnętrze koszulki zamiast tła w szparze — `pilkarzModel.materialStroju`), ciemne wnętrze ust i
umiarkowane otwarcie w zbliżeniu (`uZUsta`), karty włosów w gęstości portretu tylko w zbliżeniu (`geometriaWlosow`, LOD 2) +
alpha-to-coverage, miękkie zmarszczki czoła zależne od wieku i uniesienia brwi.

LOD (wysokość głowy na ekranie, histereza ±20%): **0** < 36 px — plan ogólny TV: bez mimiki, bez morfów tożsamości
(zostają objętość włosów, tusza, czaszka), zero pracy procesora; **1** 36–90 px — morfy, mimika wzmocniona ×1,3 (czytelna
z 15–20 m), mruganie, wzrok co 2. klatkę; **2** ≥ 90 px — pełny detal skóry, sakkady, skręt głowy, oddech.
Bez nowych atrybutów wierzchołków (iOS: limit 16 — programy twarzy mają 6) i bez nowych siatek; tylko uniformy.

Podpięcie (haki): `twarzModelu.ustawTwarz` (uniformy, GLSL, klatka w `onBeforeRender` — liczona tylko dla twarzy w kadrze),
`zawodnik3d.stworzPostac` (`zywa.rig`), `Mecz3D.tsx`: `ustawCelWzroku(scena, pilka)`, przebitka `"twarz"` (ukarany po kartce,
wchodzący przy zmianie, leżący przy kontuzji), zbliżenie strzelca w cieszynce (1,5–2,8 s), wykonawcy przed karnym,
emocje `rozpacz` (stracony gol) i `frustracja` (zmarnowana okazja).

```bash
cd gra-menedzer
npx tsx scripts/twarze-mecz/tester.ts [--sezony 2] [--swiaty E,III,B]   # spójność portret↔mecz, czytelność emocji, mruganie, wzrok, LOD
node scripts/twarze-mecz/zrzuty.mjs [--warianty przed,po] [--sceny 04_gol,11_bol] [--tylko emocje,osoby,lod]
python3 scripts/twarze-mecz/arkusz.py                                     # arkusze: emocje przed|po, portret↔model, LOD
bash scripts/studio-grafiki/szybki.sh <kat> && node scripts/twarze-mecz/mecz.mjs --strona <kat>   # prawdziwy mecz na iPhonie
```

`zrzuty.mjs`: iPhone 390×844 @2x, WebGL SwiftShader; „przed” budowany z kopii plików sprzed zmian (`--przed-src`, domyślnie
`<scratch>/twarze_mecz/przed_src`: twarzModelu.ts, zawodnik3d.ts, pilkarzModel.ts, wlosyModelu.ts). Kadr jak w meczu
(`kadrTwarzy`); arkusz wycina okolice głowy z położenia zwróconego przez podgląd. Arkusz osób: portret | przed | po w ujęciu
neutralnym (`osoba_<i>.png`). Wynik: `<scratch>/twarze_mecz/{przed,po}/*.png`, `wyniki.json` (koszt klatki planu
ogólnego/średniego, liczba twarzy na poziomach LOD, atrybuty programów).
