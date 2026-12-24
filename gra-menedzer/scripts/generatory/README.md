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

| `niebaHdri.py` | `niebaHdriDane.ts` (~683 KB, ładowany leniwie) | niebo HDRI Poly Haven (CC0, `LICENCJE/MAPA.md`): dzień, pochmurno, zmierzch, noc — 256×128 RGBE, znormalizowane; jedyny generator, który POBIERA (oficjalne API, MD5, ≥1,1 s między zapytaniami; `ZRODLA_HDRI=katalog` — z pobranych plików) |

| `konstrukcjePH.py` | `konstrukcjePHDane.ts` (~51 KB) | beton i blacha trybun: baza z Blendera (`konstrukcje.ts`) + detal Poly Haven (CC0, `LICENCJE/MAPA.md`) — rysy i spękania betonu, fale i nity blachy; 512 px, średnia jasność bazy; pobiera z oficjalnego API (MD5), `ZRODLA_PH=katalog` — z pobranych plików |

| `blachaTrapezACG.py` | `blachaTrapezDane.ts` (~1 KB) | profil blachy trapezowej spodu dachów trybun z ambientCG `CorrugatedSteel009` (CC0, `LICENCJE/MAPA.md`): AO × Color uśrednione do jednej fali, 16 fal × 16 px (potęga dwójki — mipmapy bez mory); pobiera z oficjalnego API (rozmiar zgodny z API), `ZRODLA_ACG=katalog` — z pobranego zip |

`wspolne.py` — szum kafelkowalny (synteza widmowa FFT), rozmycie z zawijaniem, mapy normalnych (konwencja OpenGL / three.js),
kodowanie WebP, zapis modułów TS, podglądy.

## Zasady

- Albedo bez „wpieczonego” światła; oświetlenie, połysk i pogoda liczone w shaderach (PBR three.js).
- Tylko oryginalne wzory i fikcyjne marki z gry — żadnych prawdziwych logotypów ani pobranych zasobów.
- Pliki `*Dane.ts` są generowane — nie edytować ręcznie; zmiana = edycja generatora + ponowne uruchomienie.

## Podłączenie w grze

- `pilkarzModel.ts` — `nalozTkanine` na koszulkę/spodenki/getry (pełna grafika, stroje meczowe; nie cywile), opcja `sponsor` w `OpcjeModelu` / `stworzPostac`.
- `Mecz3D.tsx` — sponsor z `zasoby/sponsorKlubu.ts` (klub gracza: sponsor główny z umowy; inni: marka z atlasu, w klasach A–C firma lokalna albo brak),
  `stanStrojow()` co minutę (brud rośnie z minutą, błoto w deszczu — mocniej w niższych ligach, przemoczenie), auto-jakość przełącza murawę na tańszą ścieżkę (`proste`).
- `stadion3d.ts` — murawa PBR (boisko + trawa wokół) wg poziomu i nazwy klubu (tryb lekki: dawna tekstura canvas), bandy z atlasu
  albo rysowane w locie (firmy lokalne — ta sama stylistyka, `rysujTabliceWLocie`), pas LED z projektami marek, flagi na drzewcach i flagi na płocie w młynie.

## Użycie w grze (API)

- `tkaniny.ts`: `nalozTkanine(material, "koszulka" | "spodenki" | "getry", { sponsor?, brud?, bloto?, mokro? })`,
  `ustawStanStroju(material, { brud, bloto, mokro })` (w trakcie meczu, same uniformy), `ustawSponsora(material, nazwa)`.
- `murawa.ts`: `materialMurawy({ poziom, wzor?, pasy?, zuzycie?, mokro?, kaluze?, szron?, snieg?, sztuczna?, linie? })`,
  `wariantKoszenia(nazwaKlubu, poziom)`, `ustawMurawe(material, {...})`, `parametryMurawy(poziom)`.
  Pasy koszenia: proste / kratka / koła / ukos z połyskiem zależnym od kąta patrzenia; linie proceduralne (krzywe i wytarte w niższych ligach).
- `reklamy.ts`: `materialBandy(nazwa, led?)`, `teksturaReklamy(nazwa)`, `rysujReklame(ctx, nazwa, x, y, w, h)`, `zaladujReklamy()`.
- `flagi.ts`: `rekwizytyKibicow({ pozycje, obroty?, kolory, rodzaj: "drzewce" | "plot" })` → `{ obiekt, aktualizuj(dt, doping), dispose }`.
