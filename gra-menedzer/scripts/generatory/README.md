# Generatory grafiki (PBR) — `scripts/generatory/`

Proceduralne, deterministyczne (stałe ziarno → te same bajty) generatory map i atlasów dla sceny 3D meczu.
Wyniki trafiają do `src/ui/three/zasoby/*Dane.ts` jako WebP w base64 (jak inne zasoby gry — działa offline i w PWA).
Programy ładujące i shadery są w osobnych plikach `src/ui/three/zasoby/{tkaniny,murawa,reklamy,flagi}.ts`.

## Uruchomienie (z katalogu `gra-menedzer`)

```bash
python3 scripts/generatory/generuj.py                    # wszystkie
python3 scripts/generatory/generuj.py --tylko murawa     # jeden
python3 scripts/generatory/generuj.py --tylko tkaniny,flagi
PODGLAD=/tmp/podglad python3 scripts/generatory/generuj.py   # inny katalog podglądów PNG
```

Wymagania: Python 3.10+, `numpy`, `Pillow` (z WebP). Czcionki: Inter (OFL) i DejaVu (systemowe). Bez kont i pobierania.
Budżet: łącznie ≤ 3 MB (obecnie ok. 1,05 MB) — `generuj.py` wypisuje rozmiary i ostrzega o przekroczeniu.

## Generatory

| Generator | Plik danych | Zawartość |
|---|---|---|
| `tkaniny.py` | `tkaninyDane.ts` (~231 KB) | kafelkowalne 256 px: dzianina koszulki z mikroperforacją (oczka „V”), splot skośny spodenek, ściągacz getrów — mapy normalnych + ORM (R okluzja, G szorstkość, B spękania nadruku); fałdy 128 px; maska zabrudzeń (R smugi trawy, G błoto, B kurz) |
| `murawa.py` | `murawaDane.ts` (~353 KB) | darń na poziomie źdźbeł 512 px (R jasność albedo, G zeschnięcie, B wysokość) + normalne; gleba 256 px (albedo + normalne); mapa zużycia boiska z otoczeniem 256×168 (R gra: pola bramkowe/karne/środek, G ścieżki liniowych i ławek, B zastoiska wody, A plamistość) |
| `reklamy.py` | `reklamyDane.ts` (~345 KB) | atlas 4×20 tablic 512×64 dla wszystkich `SPONSORZY_NAZWY` z `src/engine/sezon.ts` (nazwy czytane automatycznie): paleta, układ, oryginalny znak branży, krój, hasło |
| `flagi.py` | `flagiDane.ts` (~147 KB) | maski do barwienia barwami klubu: flagi na drzewcach (4 wzory × 4 klatki łopotania) i flagi na płot (8 wzorów) |

`wspolne.py` — szum kafelkowalny (synteza widmowa FFT), rozmycie z zawijaniem, mapy normalnych (konwencja OpenGL / three.js),
kodowanie WebP, zapis modułów TS, podglądy.

## Zasady

- Albedo bez „wpieczonego” światła; oświetlenie, połysk i pogoda liczone w shaderach (PBR three.js).
- Tylko oryginalne wzory i fikcyjne marki z gry — żadnych prawdziwych logotypów ani pobranych zasobów.
- Pliki `*Dane.ts` są generowane — nie edytować ręcznie; zmiana = edycja generatora + ponowne uruchomienie.

## Użycie w grze (API)

- `tkaniny.ts`: `nalozTkanine(material, "koszulka" | "spodenki" | "getry", { sponsor?, brud?, bloto?, mokro? })`,
  `ustawStanStroju(material, { brud, bloto, mokro })` (w trakcie meczu, same uniformy), `ustawSponsora(material, nazwa)`.
- `murawa.ts`: `materialMurawy({ poziom, wzor?, pasy?, zuzycie?, mokro?, kaluze?, szron?, snieg?, sztuczna?, linie? })`,
  `wariantKoszenia(nazwaKlubu, poziom)`, `ustawMurawe(material, {...})`, `parametryMurawy(poziom)`.
  Pasy koszenia: proste / kratka / koła / ukos z połyskiem zależnym od kąta patrzenia; linie proceduralne (krzywe i wytarte w niższych ligach).
- `reklamy.ts`: `materialBandy(nazwa, led?)`, `teksturaReklamy(nazwa)`, `rysujReklame(ctx, nazwa, x, y, w, h)`, `zaladujReklamy()`.
- `flagi.ts`: `rekwizytyKibicow({ pozycje, obroty?, kolory, rodzaj: "drzewce" | "plot" })` → `{ obiekt, aktualizuj(dt, doping), dispose }`.
