# Herby w wysokiej rozdzielczości (2.1.25)

Cel: każdy herb w najlepszej dostępnej rozdzielczości oryginału. Bez sztucznego powiększania: herb, którego źródło ma
mniej pikseli, zostaje w rozdzielczości źródła i trafia na listę luk.

## Kolejność

```bash
nice -n 19 python3 scripts/herby-hires/spis.py                # spis obecnych plików: rozdzielczość treści, tryb, alfa → .dane/spis.json, dane/niska_rozdzielczosc.tsv
nice -n 19 python3 -I scripts/herby-hires/pobierz.py           # oryginały z Wikipedii/Commons (te same pliki co herby obce) → .dane/surowe/
nice -n 19 python3 -I scripts/herby-hires/przetworz.py         # warianty 64/128/256/512/1024 (każdy tylko ≤ źródło) → assets/herby/hd/, src/data/herbyHd.ts
```

- **Sieć.** `pobierz.py` korzysta z `scripts/herby-obce/siec.py`:
  - uczciwy User-Agent;
  - odstępy ≥1,2 s między zapytaniami API i ≥1,5 s między plikami;
  - pamięć podręczna;
  - `HERBY_429=stop`: pierwsza odmowa 429 kończy przebieg.

  Nic nie obchodzimy. Przebieg wznawia się od miejsca przerwania.
- **Wybór pliku.**
  - SVG → miniatura PNG 1280 px renderowana przez Wikimedia, zmniejszona do 1024.
  - Raster > 1280 px → miniatura 1280.
  - Mniejszy raster → oryginał.
- **Obróbka.** Tło jest usuwane tak jak dotąd (`scripts/herby-obce/wytnij.py`). Pliki to PNG RGBA bez kwantyzacji palety.
- **Gra.**
  - `ui/herbHd.ts` wczytuje mapę leniwie: dynamiczny `import`, więc startowa paczka nie rośnie.
  - `<Herb>` bierze najmniejszy wariant nie mniejszy niż rozmiar × gęstość ekranu, dzięki czemu listy na iPhonie i słabych Androidach pobierają małe pliki.
  - `three/herb3dObraz.ts` bierze największy wariant (do 1024).
  - Brak wariantu oznacza dotychczasowy plik herbu.
- **Luki.** `dane/niska_rozdzielczosc.tsv` zawiera obecne pliki z treścią < 256 px, a `dane/hd_ponizej_1024.tsv` herby HD, których źródło ma < 1024 px.
