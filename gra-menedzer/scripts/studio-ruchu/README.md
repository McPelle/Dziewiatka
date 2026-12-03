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
node scripts/studio-ruchu/studio.mjs pakuj      # → src/ui/three/zasoby/ruchStudioKlipy.ts (leniwie ładowana paczka gry)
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
