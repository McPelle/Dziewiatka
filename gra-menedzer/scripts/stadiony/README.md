# Stadiony i ich otoczenie z OpenStreetMap — pipeline

Każdy stadion w meczu 3D stoi w swoim **prawdziwym** otoczeniu: budynki (bloki, domy, kościoły, hale, remizy), drzewa i lasy,
pola, łąki, osiedla, cmentarze, drogi, tory, rzeki i stawy, parkingi z autami, boiska treningowe i orliki obok, ogrodzenia,
wieże ciśnień, latarnie. Dane pochodzą z OpenStreetMap — **© autorzy OpenStreetMap, licencja ODbL** (atrybucja jest
w grze: Więcej → Autorzy zdjęć i źródła).

## Jedna komenda

```bash
cd gra-menedzer
python3 scripts/stadiony/buduj.py --brakujace --max-minut 20    # tylko kluby bez danych (przyrostowo, wznawialnie)
python3 scripts/stadiony/buduj.py --woj "podkarpackie"          # nowe województwo (wszystkie jego brakujące kluby)
python3 scripts/stadiony/buduj.py --wszystkie                   # cała gra (brakujące); --odswiez = pobierz wszystko od nowa
python3 scripts/stadiony/buduj.py --koduj                       # bez sieci: przekoduj pamięć podręczną → zasoby gry
```

Opcje: `--ponow` (spróbuj ponownie klubów, których nie udało się zlokalizować), `--popraw-uklad` (kluby z otoczeniem, ale bez
narysowanego boiska — szukaj boiska lokalizacją v2 i podmień, gdy znalezione), `--kluby "A" "B"` (tylko wskazane kluby),
`--kluby … --od-nowa` (zapomnij dotychczasową lokalizację wskazanych klubów i zlokalizuj od nowa),
`--kontrola` (stadion dalej niż ~25 km od gminy klubu z generatora przynależności = podejrzany: lokalizacja v2, także
wokół środka gminy; poprawia albo usuwa stare błędne trafienia, wynik w `dane/kontrola_gmin.txt` i w raporcie),
plik `dane/STOP` = łagodne zatrzymanie (kończy rozpoczęte kluby i zapisuje), `--watki N` (domyślnie 3),
`--zrodlo mieszane|overpass|api`, `--max-minut M` (po limicie kończy rozpoczęte kluby i zapisuje wynik).
Wymagania: Python 3 (bez dodatkowych pakietów), Node (`npx tsx` — do odczytu listy klubów z danych gry), dostęp do sieci.
Bez kluczy API. User-Agent ogólny, bez danych osobowych.

## Jak dodać nowe województwo

1. Dodaj kluby i ligi województwa do danych gry jak zwykle (`src/data/<województwo>.ts`, ścieżki w `src/data/sciezki.ts`).
2. Uruchom `python3 scripts/stadiony/buduj.py --woj "<województwo>"` (albo po prostu wydaj grę — patrz niżej).
3. Sprawdź `scripts/stadiony/dane/raport.txt` (ile klubów ma prawdziwe otoczenie, których nie znaleziono) i zrzut meczu 3D
   dowolnego klubu z tego województwa.

Czas: ok. 5–12 klubów na minutę (zależnie od obciążenia serwerów OSM); województwo ~300 klubów ≈ 30–60 min.
Przerwanie (Ctrl+C) niczego nie psuje — kolejne uruchomienie zaczyna od miejsca przerwania.

## Automatycznie przy wydaniu

Skrypt wydania gry (`wydaj.sh`) przed budową woła:

```bash
python3 scripts/stadiony/buduj.py --brakujace --max-minut 15 || true
```

Dzięki temu po dodaniu nowych klubów/województw ich stadiony i miasta dobudowują się same przy kolejnych wydaniach
(po 15 minut na wydanie; błąd sieci nie blokuje wydania).

## Co robi (dla każdego klubu)

1. **Lista klubów** z danych gry (`kluby.ts` → nazwa, miasto, województwo, poziom, stadion, adres, współrzędne miejscowości).
2. **Lokalizacja obiektu — v2** (`lokalizacja.py`, boisko-centryczna; stara v1 z `buduj.py` zostaje jako zapas):
   - **rezerwy** („Hutnik II Kraków”, „LKS II Niedźwiedź”) dziedziczą obiekt pierwszej drużyny (typ `rezerwy`), chyba że
     źródło podaje im inny adres i inny stadion; gra sama sięga po otoczenie matki (`otoczenieDane.ts`), a gdy nazwa nie
     daje się tak sprowadzić — kopiujemy dane pod nazwę rezerw;
   - **gmina/powiat** klubu (TERYT z `src/engine/generatorPrzynaleznosci` → `kluby.ts`) — gdy współrzędne z gry są >15 km
     od środka gminy i w ich pobliżu nie ma miejscowości o tej nazwie, szukamy wokół gminy;
   - **miejscowość** najpierw z węzłów `place` w kaflach OSM (bez sieci), potem z Nominatim (cache `.cache/nominatim/`,
     ≤1 zapytanie/s wspólnie dla wszystkich procesów — blokada plikowa; przy odmowie Nominatim zapasowo Photon na tych
     samych danych OSM, potem czekanie; klub NIE trafia wtedy do „nieznalezionych”, tylko do ponowienia): okno wokół współrzędnych
     z gry + całe województwo; podpowiedzi: „(k. X)” z nazwy, miejscowość z adresu stadionu, miasto > wieś > przysiółek
     (współrzędne z gry bywają imiennika — np. Kock, Kamienna Góra); naprawia też „Myślenic)” / „Dunajec” z danych;
   - **boiska z OSM** pobierane kaflami 0,25° (Overpass, `.cache/kafle/` — jedno zapytanie na kafel zamiast na klub):
     leisure=pitch (sport=soccer/brak), stadium, sports_centre, trybuny, węzły miejscowości;
   - wybór: (1) nazwa boiska/obejmującego obiektu/operatora pasuje do klubu lub stadionu (z odmianą: Polonia/Polonii) →
     `nazwa_osm`; (2) najbliższe duże boisko przy adresie stadionu z danych gry (numer domu ≤350 m, ulica ≤450 m; także
     „Wyszyńskiego 8, Zambrów” z długich nazw ulic) → `adres_boisko`; (2b) „Stadion Gminny w Biskupicach” → boisko tamtej wsi
     (`stadion_w_miejscowosci`); (2c) adres w sąsiedniej wsi („Tuszyńska 113, Wiśniowa Góra”, „Cedrowice 36”) →
     `adres_miejscowosc`; (3) w miejscowości z jednym klubem — duże boisko, którego najbliższą miejscowością w OSM jest ta
     właśnie (nie sąsiednia wieś) → `boisko_miejscowosci[_wybor]`; (4) brak narysowanego boiska przy pewnej lokalizacji →
     wolne miejsce ≥55 m od budynków przy adresie/centrum wsi: **otoczenie z OSM + obiekt z profilu** (`profil: true`,
     typy `*_bez_boiska`; osobna lista w raporcie).
   Przyjmujemy tylko jednoznaczne trafienia; reszta trafia do raportu.
3. **Dane OSM** obszaru ±300 m wokół boiska (Overpass — tylko potrzebne obiekty, albo API OSM `/map`; przy 429/509 czeka).
4. **Układ obiektu**: wymiary i kierunek boiska, nawierzchnia, trybuny po bokach (z dachem lub bez), bieżnia, maszty
   → `dane/obiekty.json` → `src/data/stadionyOsm.ts`.
5. **Otoczenie** w metrach względem środka boiska (oś x wzdłuż boiska): do 90 najbliższych/największych budynków (obrysy
   uproszczone, kwantyzacja 0,5 m, typ i wysokość), do 150 drzew, lasy i użytki (2 m), drogi i tory (1 m), parkingi,
   boiska obok (prostokąty), ogrodzenia, wody, POI → zwięzły format binarny (varint, delty) w base64 →
   `src/data/otoczenieOsm.ts`. Gra dekoduje dane **tylko** budowanego stadionu (`src/ui/three/otoczenieDane.ts`).

Pliki:
- `dane/obiekty.json` — lokalizacje i układ obiektów (trwałe, w repo),
- `dane/status.json` — postęp (ok / brak_lokalizacji / blad),
- `dane/raport.txt` — podsumowanie: otoczenie / układ obiektu / brak per województwo i per szczebel, sposób lokalizacji,
  kluby z obiektem z profilu, nieznalezione (zapisy plików gry i danych — atomowe: plik tymczasowy + rename),
- `.cache/` — surowe dane OSM (poza repo; plik TS jest trwałym magazynem, więc pusta pamięć podręczna niczego nie traci).

Rozmiar: ok. 2–3 kB na klub (base64); cała gra ~5–6 MB.

## W grze

- `src/ui/three/otoczenieOsm3d.ts` — budowa miasta z danych (wytłaczane obrysy z elewacjami z atlasu Blendera, dachy,
  instancje drzew, aut, latarni; warstwy terenu bez migotania),
- `src/ui/three/otoczenie3d.ts` — wybór: dane OSM albo otoczenie proceduralne z **DNA stadionu**
  (`haszDna("stadion:" + nazwa)`) i cech regionu (`regiony3d.ts`: familoki i hałdy na Śląsku, drewniane domy na Podlasiu,
  jeziora na Kaszubach i Mazurach, góry na horyzoncie na południu) — każdy stadion inny także bez danych,
- `src/ui/three/detaleStadionu.ts` — piłkochwyty, kontenery szatni, budka spikera, bufet z grillem i ludźmi, flagi,
  zegar, tablica wyników (LED/ręczna/brak), napis z krzesełek, lokalne (wymyślone) firmy na bandach.

Modele i tekstury z Blendera: skrypty w `scripts/stadiony/blender/` (`fasady.py` + `atlas.py` → `zasoby/fasady.ts`,
`detale.py` → `zasoby/detale.ts`).

## Sprawdzenie zrzutem

Zbuduj grę testowo (`npx expo export --platform web` + `node scripts/build-html.mjs …`), rozpocznij mecz klubu z nowego
województwa i zrób zrzut (widok TV, „Z góry”). W widoku z góry widać prawdziwe ulice i budynki wokół stadionu.

## Audyt widoku „Stadion z lotu ptaka” (wszystkie kluby)

```bash
npx tsx scripts/stadiony/audyt_widoku.ts                 # wszystkie kluby wszystkich ścieżek (ok. 4 min)
npx tsx scripts/stadiony/audyt_widoku.ts --woj pomorskie --json /tmp/audyt.json
```

Dla każdego klubu sprawdza dane sceny 3D tymi samymi funkcjami co gra: czy dane OSM się dekodują i otoczenie nie jest
pustą łąką (bez OSM → otoczenie generowane), czy trybuny mają realną liczbę rzędów dla pojemności (prawdziwej, z widełek
ligi i po rozbudowie ×1,6) i mieszczą miejsca, czy stoją na ziemi (min Y = 0), czy murawa ma tekstury, czy pora roku
i śnieg pochodzą z daty gry i generatora pogody. Wypisuje „przed” (stara logika) i „po”, statystykę wg województw
i listę klubów z błędami; kod wyjścia 1, gdy są błędy.

Próbka renderów (emulacja iPhone'a, prawdziwy komponent `Stadion3DWidok`) z heurystyką obrazu (biało-szara pustka,
brak zieleni, czarny obraz, błędy konsoli):

```bash
npx tsx scripts/stadiony/audyt_widoku/lista.ts /tmp/lista.json        # 2 kluby/województwo + ligi centralne
node scripts/stadiony/audyt_widoku/build.mjs /tmp/hb                  # harness (esbuild)
node scripts/stadiony/audyt_widoku/render.mjs /tmp/hb /tmp/zrzuty /tmp/lista.json po
```

Uwaga: kształt z OSM zna tylko narysowane na mapie trybuny — `dopasujDoPojemnosci` (src/ui/three/trybuny3d.ts)
dopasowuje go w grze do aktualnej pojemności (wydłuża trybuny, dokłada brakujące boki, przy dużych — drugi poziom),
więc działa też po rozbudowie stadionu w grze i dla nowych województw bez ponownego pobierania danych.
