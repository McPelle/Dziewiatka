# Studio ruchu (`scripts/studio-ruchu/`)

Rozbudowa generatora ruchu z `scripts/silnik/ruch` (tamte moduły są tylko **importowane**, bez zmian) o realistyczniejsze
akcje meczowe. Dwa źródła ruchu:

1. **Wolne nagrania mocap** — CMU Graphics Lab Motion Capture Database (`zrodla.json`). Licencja sprawdzana automatycznie
   przed pobraniem (FAQ: *„The motion capture data may be copied, modified, or redistributed without permission”*), bez konta,
   dozwolone w produktach komercyjnych. Atrybucja (także w nagłówku paczki w grze):
   *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*
   Do repo trafiają tylko przycięte, przeliczone trajektorie (`wzorce/*.json`); surowe ASF/AMC zostają w katalogu roboczym.
2. **Model biomechaniczny** — pozy kluczowe z parametrami z literatury (strzał: Lees & Nolan 1998, Kellis & Katis 2007,
   Nunome 2002; zmiana kierunku: Besier 2001, Dos'Santos 2018; rzut nad ramieniem: Fleisig 1996; gesty sędziów: IFAB),
   interpolacja monotoniczna Fritscha–Carlsona (stopa w podporze stoi), lot balistyczny w wyskokach.

## Polecenia

```bash
node scripts/studio-ruchu/studio.mjs mocap      # pobranie nagrań CMU (z kontrolą licencji) + wzorce/*.json
node scripts/studio-ruchu/studio.mjs generuj [--klipy a,b] [--style neutralny,dynamiczny,oszczedny] [--dna 123,456] [--podglad [--podglad-klipy a,b]]
node scripts/studio-ruchu/studio.mjs raport     # tabela metryk ostatniego generowania
node scripts/studio-ruchu/studio.mjs pakuj      # → public3d/ruch-studio-<hasz>.glb (plik binarny, strona: 3d/) + mały src/ui/three/zasoby/ruchStudioKlipy.ts (metadane)
python3 scripts/studio-ruchu/mocap/cmu.py przeglad 10_02   # tabela nagrania co 0,1 s (wybór okien)
```

Blender (`BLENDER`, rig z `SILNIK_BAZA` jak w `scripts/silnik`) uruchamiany jest **w kolejce buildów** (`flock` na
`scratchpad/build.lock`) — maszyna ma mało RAM. Wyniki: `$STUDIO_TMP/wyjscie/` (`studio_ruch.glb`, `studio_manifest.json`,
`podglad/*.png` — arkusze 8 klatek z boku i z przodu na siatce 25 cm, `blender.log`).

## Pliki

| plik | rola |
|---|---|
| `mocap/asfamc.py` | parser ASF/AMC + kinematyka prosta (numpy) |
| `mocap/cmu.py` | pobieranie z kontrolą licencji, przegląd nagrania |
| `mocap/wzorce.py` | okna nagrań → osie rigu (`D = B·M·Aᵀ`), dryf jako przemieszczenie ciała S(t), kontakty stóp |
| `ruch/retarget.py` | `KlipMocap`: wzorzec → rig gry (środek bioder w skali nogi, delty kręgosłupa/głowy, kierunki segmentów rąk, IK nóg z blokadą stawu palców, korekta „płaskiej stopy”, styl DNA: tempo, ręce, tułów, podskok) |
| `ruch/pozy_pilkarz.py` | strzały, podania, przyjęcia, zwody, prowadzenie, pojedynki, upadek, cieszynki |
| `ruch/pozy_bramkarz.py` | wykop, wyrzuty, piąstkowanie, wyjście do dośrodkowania, przerzut nad poprzeczką, chwyty |
| `ruch/pozy_sedzia.py` | sędzia i asystent (bieg bokiem, gesty IFAB), ławka, trener |
| `ruch/pozy_aaa.py` | #56: wślizg boczny (`wslizgBokL/P`, ze wstaniem przez kolano), wślizg blokujący (`wslizgBlok`), ślizg na kolanach po golu (`radoscSlizgKolana`), bramkarz 1 na 1 — „gwiazda” (`bramkarzGwiazda`) i obrona nogą (`bramkarzNogaL/P`) |
| `rig_z_gry.py` | odtworzenie `SILNIK_BAZA` z modelu piłkarza w grze (import glb w Blenderze; klipy identyczne z oryginałem, ≤ 1e-5) — `studio.mjs` robi to sam, gdy pliku brak |
| `ruch/klipy_studio.py` | katalog (style: neutralny, `@dynamiczny`, `@oszczedny`, `@dnaN`) |
| `ruch/metryki_studio.py` | przeprost łokcia, penetracja ciała, prędkości dłoni/stopy (obok metryk generatora: ślizg, penetracja stopy, przeprost kolana, skoki, zasięg IK) |
| `ruch/studio.py` | wejście Blendera: pozy → metryki → akcje NLA → glb, manifest, arkusze |
| `pakuj.py` | paczka gry: same kości + klipy, co 2. klucz, obroty int16 znormalizowane |

## Gra

* `src/ui/three/ruchStudio.ts` (nowy) — leniwe ładowanie paczki (`import()`, osobny fragment), dokładanie akcji do rigu przy
  pierwszym użyciu, wybór wariantu z DNA osoby i licznika akcji (`klipStudia`).
* `src/ui/three/pilkarzModel.ts` — dwie linie w `animujModel` (patrz raport): wywołanie `klipStudia(...)` i lustro dla
  lewonożnych obejmujące nowe klipy strzałów/podań.
* Mapowanie póz sceny (Mecz3D bez zmian): `strzal` → podbicie (wykonanie z nagrania przypisane osobie na stałe) / wewnętrzna,
  bramkarz → wykop; `podanie` → krótkie; `wybicie` (bramkarz) → wyrzut górny/dolny; `przyjecieKlatka/Udo` → nowe przyjęcia;
  `zwod` → zwód ciałem / przekładanka / zmiana kierunku (technika osoby z DNA); `zwrot` → zmiana kierunku; `lezy` → upadek po
  faulu, po nim wstawanie z brzucha; `rzut` wysoki → czasem przerzut nad poprzeczką; `radosc` → osobista cieszynka z DNA,
  z ławki → zerwanie się z ławki; każda nazwa klipu studia działa też jako poza (`"sedziaKartka"`, `"asystentSpalony"`…).
* Haki opcjonalne dla sceny (`g.userData`): `typStrzalu` (`wolej|przewrotka|wewnetrzna|podbicie`), `dlugiePodanie`,
  `przyjecie = "glowa"`, `parada = "przerzut"`, `uraz` (leżenie z bólem).

## Stan i dokończenie (przekazanie)

* Paczka gry `src/ui/three/zasoby/ruchStudioKlipy.ts` to na razie **zaślepka** (pusty `RUCH_STUDIO_GLB`) — `ladujRuchStudio()`
  zwraca `false`, `klipStudia()` zwraca `undefined`, więc gra używa dotychczasowych klipów (tsc i build przechodzą).
* Generowanie (po poprawkach: FK rąk, auto-krok, podłoga ciała, nowa metryka łokcia) uruchomione w tle przez `nohup`
  (czeka w kolejce `build.lock` i ustępuje, gdy istnieje `scratchpad/wydanie.prio`); log: `$STUDIO_TMP/generuj_nohup.log`,
  wynik: `$STUDIO_TMP/wyjscie/{studio_ruch.glb,studio_manifest.json,blender.log}`.
* Dokończenie:
  ```bash
  grep -c '^KLIP' $STUDIO_TMP/wyjscie/blender.log && ls $STUDIO_TMP/wyjscie/studio_manifest.json  # wynik gotowy?
  node scripts/studio-ruchu/studio.mjs raport        # metryki: szukać ŚLIZG / PRZEPROST_ŁOKCIA / PENETRACJA_CIAŁA / SKOK
  node scripts/studio-ruchu/studio.mjs pakuj         # → public3d/ruch-studio-<hasz>.glb + metadane w src/ui/three/zasoby/ruchStudioKlipy.ts
  npx tsx scripts/studio-ruchu/test_klipy.ts         # NaN, wybór z DNA, stałość wyboru, upadek → wstawanie
  npx tsc --noEmit -p . && bash $S/bin/bramka_strona.sh
  ```
  Gdyby przebieg nie doszedł do końca: `node scripts/studio-ruchu/studio.mjs generuj --dna 4242` (bez `--podglad`; ~1–2 min
  Blendera). Arkusze podglądu renderować pojedynczo: `generuj --klipy X --podglad` (ok. 4–5 min na klip).
* Podpięcie w grze jest już zrobione (`pilkarzModel.ts`: import `klipStudia`, jedna linia po wyborze cieszynki w `animujModel`,
  lustro lewonożnych dla `/^(strzal|podanie)/`) — po `pakuj` nic więcej nie trzeba.

## #56 — wślizgi i bramkarz 1 na 1 (08.12)

* Nowe klipy (model biomechaniczny, ruch oryginalny): `wslizgBokL/P`, `wslizgBlok`, `radoscSlizgKolana`, `bramkarzGwiazda`,
  `bramkarzNogaL/P` — każdy w stylach neutralny / `@dynamiczny` / `@oszczedny`.
* Mapowanie w grze (`ruchStudio.klipStudia`): poza `wslizg` → `radoscSlizgKolana` (gdy `g.userData.slizgRadosc`), `wslizgBlok`
  (gdy `g.userData.wslizgBlok` — przechwyt po strzale), inaczej `wslizgBokL` (lewonożny: `wslizgBokP`); poza `bramkarzNoga` →
  strona z lustra (`kierParady`); `bramkarzGwiazda` jako nazwa klipu.
* `Mecz3D`: wślizg trwa cały klip (ze wstaniem), ślizg na kolanach 1,9 s, bramkarz przy strzale z < 9 m nisko: gwiazda (piłka
  blisko) albo noga (w bok, płasko) zamiast rzutu.
* Plik rigu: brak `scratchpad/mecz3d/k2/pilkarz3_anim3.blend` → `studio.mjs` odtwarza go z gry (`rig_z_gry.py`, w kolejce buildów).

## Paczka klipów jako plik binarny (08.12)

Dane klipów NIE są już w kodzie JS (dawniej 5,7 MB base64 w `ruchStudioKlipy.ts` — długie parsowanie na iPhonie, strażnik padał
z przepełnieniem stosu). `pakuj` zapisuje glTF binarny (obroty int16 znormalizowane, co 2. klucz) do `public3d/ruch-studio-<hasz>.glb`;
`scripts/build-strona.mjs` kopiuje `public3d/` → `strona/3d/`, `scripts/studio-grafiki/szybki.sh` → `<build>/3d/`.
`ruchStudioKlipy.ts` (~4 KB) ma tylko `RUCH_STUDIO_PLIK`, `RUCH_STUDIO_BAJTY`, pętle, chwile kontaktu i grupy.
`ladujRuchStudio()` pobiera plik przy wejściu w mecz 3D (Mecz3D) albo ceremonię, raz, z kopią w Cache API (`dz-ruch-studio`,
stare hasze usuwane) — gra bez internetu ma klipy po pierwszym meczu; bez pliku zostają dawne klipy modelu.
W node (testy): `ladujRuchStudio(bufor)` — `test_klipy.ts` czyta plik z `public3d/` i sprawdza rozmiar i to, że moduł TS jest mały.
