# Wygląd osób — spójność portretu i postaci 3D

Jedno źródło prawdy wyglądu: `src/ui/three/twarzParametry.ts` → `parametryTwarzy(osoba)` (z DNA osoby, `src/engine/dna.ts`:
fryzura, zarost, geny łysienia + wiek, kraj → karnacja, kolor włosów, siwienie).

Z tych samych parametrów korzystają:
- portret 3D (`src/ui/three/twarz3d.ts`) i portret w interfejsie (`src/ui/Twarz.tsx`),
- portret zastępczy z puli Blendera (zanim powstanie portret 3D / bez WebGL) — wybierany wg cech DNA (`src/ui/portretPuli.ts`,
  cechy obrazów puli w `src/ui/zasoby/portretyCechy.ts`, odczytane z obrazów skryptem `scratchpad/wyglad_zgodnosc/klasy.py`),
- twarz modeli 3D w scenach (`src/ui/three/twarzModelu.ts`: karnacja jako mnożnik tekstury skóry, włosy malowane wg tej samej linii
  włosów co portret, łysina, zakola, siwienie, brwi w kolorze włosów, zarost) i `wyglad3D()` w `zawodnik3d.ts` (mecz, szatnia, rozmowa…),
- sceny bez stanu gry (konferencja: trener) — uzupełniają dane osoby z rejestru portretów (`zapamietajOsobe` / `uzupelnijOsobe`).

## Tester

    npx tsx scripts/wyglad/tester.ts [liczba_osób]

Wypisuje przykładowe osoby (fryzura, kolor włosów, łysienie, zarost, karnacja) i portret z puli dobrany do nich oraz odsetek zgodności
(kolor włosów, broda, karnacja) portretu zastępczego z DNA.
