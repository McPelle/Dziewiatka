# scripts/grafika — narzędzia grafiki interfejsu

Wolne licencje, bez kont. Wyniki trafiają do `src/` tylko jako gotowe, małe zasoby (np. data-URI WebP).

## tarcza/ — żywa tarcza logo w menu

- `rama.svg`: źródło ramy tarczy. Zawiera cień zewnętrzny, winietę wnętrza, złoty obrys i cyfrę „9” z cieniem. Wnętrze jest przezroczyste, bo murawę rysuje canvas (`src/ui/menu/TarczaZywa.tsx`).
- Jak wygenerować `src/ui/menu/tarczaRama.ts` (Inkscape i cwebp, oba na licencji GPL lub BSD, używane tylko jako narzędzia):

```bash
inkscape scripts/grafika/tarcza/rama.svg --export-type=png -w 387 -h 459 -o /tmp/rama.png
cwebp -q 82 -alpha_q 70 /tmp/rama.png -o /tmp/rama.webp     # ok. 17 kB
echo "export const RAMA_TARCZY = \"data:image/webp;base64,$(base64 -w0 /tmp/rama.webp)\";" > src/ui/menu/tarczaRama.ts
echo "export const RAMA_TARCZY_WH: [number, number] = [387, 459];" >> src/ui/menu/tarczaRama.ts
```

- Wycinek ramy musi pokrywać się z obrysem w `TarczaZywa.tsx`: ścieżka `M512 70 L870 160 Q880 520 512 950 Q144 520 154 160 Z`, kadr (102,32)–(922,1015).
- Plik `tarczaRama.ts` ładuje się leniwie (`import()`), więc nie powiększa paczki startowej.

## Kinowe ujęcia menu (kod w src/ui/menu)

- `rezyser.ts` (czysta logika) układa ujęcia z kilku rzeczy:
  - pora dnia;
  - dzień w grze: mecz, odprawa, po meczu, przerwa zimowa, okno transferowe;
  - pogoda w grze;
  - szczebel klubu: klasa A/B/C to boisko wiejskie, Ekstraklasa to pełny stadion.
- `plenerMenu.ts` dokłada do stadionu z `three/stadion3d` rekwizyty ujęć: greenkeepera z kosiarką, kibiców, jupitery, wiatę, kontener i drzewa. Ustawia też kamery ujęć.
- `BiuroTrenera3D.tsx` to reżyser:
  - jeden renderer WebGL dla gabinetu i pleneru;
  - przenikanie warstwą CSS, które nie kosztuje klatek;
  - plener wczytywany w wolnej chwili przeglądarki;
  - limit 30 kl./s, pauza poza ekranem i w tle;
  - w trybie lekkim dłuższe ujęcia, krótsza pętla i lżejszy stadion.
- Studio i zrzuty mogą wymusić ujęcie i godzinę przez `localStorage`:
  - `dz_ujecie=<id>`, na przykład `greenkeeper`, `jupitery`, `wiata`, `kibice`;
  - `dz_test_godz=<0–23>`.
  - Element sceny ma atrybuty `data-ujecie`, `data-ujecia` i `data-plener` (gotowość stadionu).
