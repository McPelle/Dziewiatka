# Generator silnika gry (`scripts/silnik/`)

Narzędzia do powtarzalnego ulepszania meczu 3D: **generator ruchu** (proceduralne, biomechaniczne klipy animacji w formacie
i na rigu gry) oraz **audyt/benchmark silnika** (FPS, wywołania rysowania, pamięć, „kwadratowość”, ślizganie stóp, prototypy
obrazu przed/po). Wszystko własne — bez Mixamo, bez mocapu, bez kont w zewnętrznych usługach.

## Jedno polecenie

```bash
node scripts/silnik/silnik.mjs wszystko [--podglad] [--prototyp]   # ruch + audyt
node scripts/silnik/silnik.mjs ruch [--podglad] [--style neutralny,zmeczony] [--klipy trucht,strzal] [--dna 123456] [--podmien trucht,sprint]
node scripts/silnik/silnik.mjs audyt [--buduj | --prototyp | --html plik.html] [--sekundy 15] [--bez-throttle]
node scripts/silnik/audyt.mjs ...                                   # to samo co „silnik.mjs audyt”
node scripts/silnik/audyt.mjs --prototyp --model $SILNIK_TMP/silnik_wyjscie/pilkarz_gen_m.glb   # mecz z klipami z generatora (kopia gry)
node scripts/silnik/audyt.mjs --prototyp --bez-budowania            # ponowny pomiar bez przebudowy kopii
```

Zmienne środowiska: `BLENDER` (domyślnie `/opt/blender45/.../blender`), `SILNIK_BAZA` (plik `pilkarz3_anim3.blend` — rig MPFB
„game_engine” + siatka + dotychczasowe klipy; z niego eksportowany jest `modelPilkarza.ts`), `SILNIK_TMP` (katalog roboczy).
Wyniki: `$SILNIK_TMP/silnik_wyjscie/`, podglądy `$SILNIK_TMP/silnik_podglad/`, raport `$SILNIK_TMP/silnik_raport/raport.html`.

## 1. Generator ruchu (`ruch/`, Blender bez okna)

| plik | rola |
|---|---|
| `szkielet.py` | FK liczone ręcznie (bez depsgrafu), IK nogi (biodro–kolano–kostka, biegun kolana, oś zawiasu z pozy spoczynkowej), IK ręki, ręka z kątów anatomicznych (zgięcie łokcia wokół osi zawiasu — przedramię nigdy „na zewnątrz”), punkty stopy (pięta, staw palców, czubek) |
| `chod.py` | silnik lokomocji: plan kroków + środek masy (sprężyna–masa w biegu, odwrócone wahadło w chodzie), przetaczanie stopy, wymach Hermite’a, ręce w przeciwfazie, przeciwskręt barków, stabilizacja głowy, ruch wtórny (sprężyny tłumione), ograniczenie zasięgu nogi (miednica opada zamiast odrywać stopę), stopa nigdy pod murawą |
| `akcje.py` | akcje z póz kluczowych: interpolacja monotoniczna Fritscha–Carlsona (postawiona stopa stoi — blokada stopy), stopy na murawie albo względem miednicy (leżenie, lot), ręce FK/IK, lustro L↔P |
| `klipy.py` | katalog klipów (niżej) |
| `style.py` | style = `profilWygladu(dna).ruch` z `src/engine/dna.ts` (krok, kadencja, ręce, biodra, barki, podskok, pochylenieBieg) + wariant zmęczenia; `--dna N` liczy styl konkretnej osoby (port `losDna`) |
| `metryki.py` | kontrola jakości bez renderu: ślizg stóp (cm i m/s w świecie), penetracja murawy, przeprost kolana, skoki obrotów między klatkami, brak zasięgu IK; cechy do dopasowania ruchu |
| `podglad.py` | arkusze Workbench (8 klatek z boku + z przodu, ciało przesuwane o przemieszczenie z planu — stopa w podporze stoi na siatce 25 cm) |
| `generator.py` | całość: pozy → metryki → akcje NLA → `ruch_gen.glb`, `pilkarz_gen.glb` (`--podmien`), `ruch_manifest.json`, `ruch_cechy.json` |
| `../przerzedz.py` | co 2. klucz + usunięcie stałych kanałów (jak przy klipach w grze) |

**Biomechanika (skrót).** Kadencja z prędkości (chód ~112, trucht ~168, sprint ~200 kroków/min) dzielona przez styl `krok`;
długość kroku = v·T/2, więc punkt podparcia przesuwa się do tyłu **dokładnie z prędkością projektową** `v_proj` (trucht 3,2,
sprint 6,5, bieg tyłem 2,6 m/s — te same, których używa `animujModel`: `timeScale = v / v_proj`) → w grze stopa stoi na murawie.
W biegu: lot balistyczny `z = v·t − g·t²/2`, w podporze ugięcie z ciągłą prędkością pionową (największa siła reakcji w połowie podporu).
Lądowanie: pięta (chód), śródstopie (trucht), palce (sprint); przetoczenie przez staw palców (palce płasko, pięta w górę), „pawback”.
Start/hamowanie: plan kroków przy zmiennej prędkości, podpór kończy się po czasie albo po przejechaniu zasięgu nogi; pochylenie
= styl + atan(a/g). Bieg po łuku: pochylenie tg φ = v²/(g·r). Krok dostawny: stopy nigdy się nie krzyżują (x_P − x_D > 0,45·v·T + 17 cm).

**Klipy** (styl neutralny bez przyrostka; warianty `@dynamiczny`, `@oszczedny`, `@zmeczony`, `@dnaN`):
`chod`, `trucht`, `sprint`, `biegTylem`, `przyspieszenie`, `hamowanie`, `krokBocznyL/P`, `sprintLukL/P`, `strzal` (podbicie),
`podanie` (wewnętrzna), `podanieGorne`, `glowka` (wyskok), `wslizg`, `aut`, `bramkarzGotowy`, `paradaNiskaL/P`, `paradaWysokaL/P`,
`radoscSkok`, `radoscPiesc`, `radoscKolana`, `radoscSamolot`. Akcje mają antycypację (zamach/przysiad), fazę główną i powrót do postawy.

**Format** identyczny z grą: ten sam rig i węzły (eksport z tego samego `.blend`), 30 kl./s, kwaterniony + przesunięcie miednicy,
ścieżki NLA = nazwy klipów. `pilkarz_gen_m.glb` można wprost zamienić na `modelPilkarza.ts`
(`python3 <scratch>/bin/glb_do_ts.py pilkarz_gen_m.glb src/ui/three/modelPilkarza.ts`) — **tylko po akceptacji**, generator nie dotyka `src/`.

**Metryki** (`ruch_manifest.json` → `klipy.*.metryki`): `slizg_cm` (suma przesunięć stóp w kontakcie), `penetracja_cm`, `kolano_min_st`
(ujemne = przeprost), `skok_max_st` (°/klatkę), `zasieg_brak_cm`, `problemy` (ŚLIZG/PENETRACJA/PRZEPROST/SKOK/ZASIĘG).

**Cechy do dopasowania ruchu** (`ruch_cechy.json`): na klatkę 18 liczb w układzie postaci three.js — kostki L/P, ich prędkości,
wysokość i prędkość miednicy, kontakty. Runtime: `src/ui/three/dopasowanieRuchu.ts` (`najlepszaKlatka`, `mapaFaz`, `cechyZRigu`,
`wejdzDopasowanie`).

## 2. Audyt silnika (`audyt.mjs`)

Otwiera kompilację testową, wchodzi w mecz 3D (kamera TV, tempo 1×) i mierzy przy normalnym CPU i przy 4× spowolnieniu
(`Emulation.setCPUThrottlingRate`). Scena i renderer są przechwytywane **bez zmian w kodzie gry** (`__THREE_DEVTOOLS__`, który
three.js sam powiadamia o każdej scenie i rendererze). Mierzone: FPS śr./1% low, czasy klatek p50/p95/p99, wywołania rysowania
i trójkąty na klatkę (suma wszystkich `render()` łańcucha efektów), tekstury/geometrie/programy GPU, szacowana pamięć tekstur,
sterta JS, długie zadania; zrzuty kamery TV. Kontrole „kwadratowości”: kule/walce z małą liczbą segmentów, trójkąty postaci,
brak LOD, kandydaci do instancjonowania (ta sama geometria+materiał ≥ 8 razy), duże tekstury bez anizotropii, pixelRatio < DPR,
skoki kości > 30° między próbkami, ślizganie stóp w kontakcie z murawą (m/s), stopa i piłka pod murawą.

`--prototyp` buduje **kopię** gry w katalogu roboczym z jedną linią podpięcia `debugSilnika` (repo nietknięte) i dodatkowo mierzy
wagi mikserów (skoki bez przenikania) oraz warianty obrazu przed/po w tej samej sesji: ACES ↔ AgX ↔ Neutral, cienie kontaktowe
(1 wywołanie na wszystkich), limit cieni z mapy dla dalekich postaci, GTAO.

**Uwaga o liczbach:** w kontenerze Chromium renderuje programowo (SwiftShader) — bezwzględne FPS są 10–50× niższe niż na
telefonie; porównywać warianty i kompilacje między sobą (te same warunki), a wywołania/trójkąty/pamięć są wiarygodne.
Warianty obrazu mierzone są w **zamrożonej klatce** (wszystkie w jednym zadaniu JS — ta sama kamera i postacie, 6 renderów
z synchronizacją GPU), więc różnice w wywołaniach i czasie to wyłącznie koszt wariantu.

## Podpięcie w grze (zrobione)

- **Klipy** wszczepiane do *bieżącego* modelu gry (`modelPilkarza.ts`) skryptem `wszczep.py` — siatka, materiały, twarze i pozostałe
  klipy zostają (inne narzędzia pracują nad modelem równolegle). Odtworzenie:
  ```bash
  node scripts/silnik/silnik.mjs ruch --style neutralny,zmeczony              # → $SILNIK_TMP/silnik_wyjscie/ruch_gen.glb
  python3 scripts/silnik/przerzedz.py ruch_gen.glb ruch_gen_m.glb 2 '*'
  python3 scripts/silnik/wszczep.py src/ui/three/modelPilkarza.ts ruch_gen_m.glb nowy.glb trucht,sprint,biegTylem,stoi,strzal,podanie,glowka,wslizg,aut,chod,przyspieszenie,hamowanie,krokBocznyL,krokBocznyP,sprintLukL,sprintLukP,podanieGorne,bramkarzGotowy,paradaNiskaL,paradaNiskaP,paradaWysokaL,paradaWysokaP,radoscSkok,radoscPiesc,radoscKolana,radoscSamolot,chod@zmeczony,trucht@zmeczony,sprint@zmeczony
  python3 scripts/silnik/przerzedz.py nowy.glb nowy_k.glb 1 -   # kompaktowanie bufora
  ```
  (base64 do `modelPilkarza.ts` z zachowaniem pierwszej linii komentarza).
- **`pilkarzModel.ts`**: `lokomocjaGen()` — stoi/chód/trucht/sprint z wag prędkości, bieg tyłem, krok dostawny (ruch w bok względem
  twarzy), sprint łukiem (prędkość kątowa × v), `@zmeczony` (pole `rig.zmeczenie`), postawa bramkarza (`g.userData.bramkarzCzujny`),
  automatyczny start z miejsca i ostre hamowanie; `fazaKroku()` — faza z przebytej drogi (wspólna dla klipów; koniec ślizgania przy
  niskim FPS); `ograniczKorekty()` — korekty po mikserze ≤ ~400°/s; `lodPostaci()` — daleko bez drobnych części i cieni; wspólny
  `Skeleton` dla części postaci; cieszynki z DNA (`styl.cieszynka`); parada niska/wysoka (`g.userData.paradaWysoka`).
- **`Mecz3D.tsx`**: `podlaczSilnik(...)` (audyt), `ulepszObraz(..., { kontakt: true })` (cienie kontaktowe zamiast krążków),
  `rig.zmeczenie` z kondycji i minuty, `bramkarzCzujny`, `paradaWysoka`; ślady błota 32 segmenty, kopuła dymu 28×16.
- Model cywila (`zasoby/cywil.ts`) ma dawne klipy — dla niego działa dawna logika (`rig.gen = false`).
