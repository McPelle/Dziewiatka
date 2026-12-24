# Wypiekane światło nieba trybun: wzorzec Blender Cycles ↔ `widocznoscNieba` (trybuny3d.ts)

Trybuny są generowane w grze dla każdego klubu (666 stadionów), więc lightmap nie da się wypiec raz z góry. Trybuna ma stały
przekrój wyciągnięty wzdłuż ścieżki, dlatego jej oświetlenie nieba zależy tylko od przekroju. Gra liczy je przy budowie
(współczynnik widzenia nieba 2D: dach, poziom górny, rzędy z tyłu, horyzont trybuny naprzeciw) i zapisuje w kolorach wierzchołków.
Nie ma tekstur ani dodatkowej pamięci GPU. Blender Cycles jest wzorcem dokładności.

```bash
npx tsx scripts/generatory/lightmapyTrybun/przekroje.ts /tmp/przekroje.json "Lech Poznań" "Legia Warszawa" "Górnik Zabrze" "Jagiellonia Białystok"
/opt/blender45/blender-4.5.17-linux-x64/blender -b -P scripts/generatory/lightmapyTrybun/wypiek.py -- /tmp/przekroje.json /tmp/wypiek.json
```

`wypiek.py` buduje trybunę z przekroju (200 m, ściana-horyzont ~10° od strony boiska) i wypieka okluzję nieba (Cycles AO,
512 próbek, 400 m) na czujnikach nad rzędami. Wartości normalizuje do pierwszego rzędu bez dachu, tak jak gra.
Wynik z 23.12 jest w `wzorzec_cycles.json`. Blender 4.5.17 LTS (GPL) pochodzi z download.blender.org, suma SHA-256 zgodna.
