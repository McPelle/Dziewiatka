# Teren mapy 3D

`buduj_teren.py` przygotowuje dane rzeźby terenu i zdjęcia satelitarnego dla `src/ui/menu/Mapa3D.tsx`
(w układzie mapy gry: rzut Lamberta, km, rama `RAMA` z `src/ui/zasoby/mapaPolski.ts`).

```
python3 -I scripts/mapa3d/buduj_teren.py /katalog/roboczy/poza/repo src/ui/menu/teren
rm -rf /katalog/roboczy/poza/repo   # surowe kafelki (~15 MB) nie są potrzebne po zbudowaniu
```

Wynik (`src/ui/menu/teren/`, ok. 2,2 MB łącznie, każdy plik to osobny leniwy kawałek JS, poza paczką startową):

| plik | zawartość | rozmiar |
|---|---|---|
| `wysokosci.ts` | siatka 1,25 km, webp bezstratny, v=0 woda, h = ((v−1)/254)²·2600 m | ~270 kB |
| `sat_polska.ts` | zdjęcie całej ramy, 1 km/px | ~172 kB |
| `sat_<woj>.ts` | ramka województwa + 30 km, 0,3 km/px | 65–203 kB |
| `index.ts` | leniwe `import()` powyższych | — |

Źródła (atrybucja tylko na ekranie licencji, `src/ui/AutorzyZdjec.tsx`):
- Terrain Tiles na AWS Open Data (terrarium z8; SRTM — domena publiczna, EU-DEM — Copernicus);
- Sentinel-2 cloudless 2016, s2maps.eu, © EOX IT Services GmbH, CC BY 4.0 (zmodyfikowane dane Copernicus Sentinel 2016).

Pobieranie: User-Agent `dziewiatka-mapa3d/1.0`, pamięć podręczna w katalogu roboczym, przerwa 0,25 s między zapytaniami.

Rysowanie po stronie gry: `src/ui/menu/teren3d.ts` (siatka terenu, tekstura satelitarna z nakładkami: śnieg,
jeziora, rzeki wg rangi, autostrady, granice województw i podokręgów; zabudowa, etykiety miast i szczytów, fale).
