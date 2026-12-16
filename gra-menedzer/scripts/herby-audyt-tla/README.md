# Herby i emblematy BEZ TŁA — audyt, naprawa, strażnik

Decyzja gracza: **wszystkie** herby klubów oraz emblematy lig, ZPN, pucharów i federacji pokazujemy tak, jak oryginały
wycięte z tła — bez kafelka, plakietki, obrysu czy pudełka z cieniem za nimi (kontrast z ciemnym UI daje wyłącznie
poświata po kształcie: `drop-shadow`/halo z `scripts/loga-lig/kontrast.py`). Herb generowany (`HerbGen.tsx` — tarcza
w barwach klubu) ma własny kształt i nie jest „tłem”.

```bash
cd gra-menedzer
python3 scripts/herby-audyt-tla/audyt.py --wyjscie KATALOG [--wszystkie-arkusze]   # raport + arkusze na #0f1a2e
python3 scripts/herby-audyt-tla/audyt.py --sprawdz                                 # kod 1 = plik z tłem używany w grze
python3 scripts/herby-audyt-tla/historia.py [--od "3 days ago"] [--wyjscie K] [--przywroc]   # regresje względem git
python3 scripts/herby-audyt-tla/popraw_krawedzie.py PLIK.png … [--sucho]          # resztki ramki źródła przy krawędzi
npx tsx scripts/herby-audyt-tla/regula.ts                                          # reguła strażnika (samotest + kod + pliki)
node scripts/herby-audyt-tla/zrzuty.mjs --strona ../strona --wyjscie K [--woj Mazowieckie]   # zrzuty z gotowego buildu
```

## Co sprawdza `audyt.py` (każdy PNG w `assets/herby/**` i `assets/ligi`)

| kategoria | znaczenie | twarda? |
|---|---|---|
| `BRAK_ALFY` | < 0,5% pikseli przezroczystych — obraz z tłem (prostokąt) | tak |
| `PROSTOKAT` | ≥ 3 kryjące narożniki, ≥ 85% kryjącej ramki w jednym kolorze — herb wklejony na kwadrat | tak |
| `SZACHOWNICA` | w obwódce dwie przeplatane szarości — „fałszywa przezroczystość” z wyszukiwarki | tak |
| `LINIA` | cienka linia wzdłuż krawędzi obrazu (resztka ramki tabeli/zrzutu) — do obejrzenia | nie |
| `OBWODKA` | jasna granica 1–2 px przy przezroczystości (halo) — dużo herbów ma białą obwódkę z natury, do obejrzenia | nie |
| `KWADRAT` | kryjące narożniki i ramka, ale obwódka niejednolita (herb kwadratowy z natury albo zdjęcie) | nie |
| `NIEUZYWANY:*` | wada w pliku, którego gra nie pokazuje (brak `require` w `src/`), np. flaga zamiast znaku federacji | nie |

Wyjątki (herby i logo kwadratowe z natury, np. logo Betclic 1./2. Ligi, prostokątne znaki klubów ocenione wzrokowo
w `scripts/oryginaly/dane/tla_przepisy.json`) — `wyjatki.json`: ścieżka → uzasadnienie. Wpis dla nieistniejącego pliku
to błąd strażnika.

## Naprawa

- Białe tło / biała karta: `scripts/wojewodztwa/herby.py: wytnij` (zalewanie bieli od krawędzi, kadr, 256 px). Gdy obraz
  ma już przezroczysty margines, a za herbem jest biała karta — najpierw złożyć na biel (tak robi `logotypy.py` dla
  wpisów `"bialeTlo": True`, np. emblematy Keeza MZPN: klasa okręgowa, A, B).
- Tło niebiałe i niejednolite: `scripts/oryginaly/wytnij_tlo.py` (`grabcut`, `ksztalt`, `kolor`, `wielokat`, `wykoncz`)
  + przepisy po ocenie wzrokowej `scripts/oryginaly/tla.py` / `dane/tla_przepisy.json`.
- Logo wektorowe z prostokątem tła (SVG z uefa.com): usunąć `<rect>` tła, wyrenderować Inkscape i zmniejszyć z
  premultiplikacją alfy (ostre krawędzie, bez rozmycia).
- Resztki ramki przy krawędzi: `popraw_krawedzie.py` (tylko odcinki poziome/pionowe w pasie 4 px, pod którymi jest pusto,
  i drobne kropki przy brzegu — sam herb nietknięty; zawsze obejrzyj wynik: płaski wierzch proporca/tarczy też jest „linią”).
- Flagi państw nie są znakami federacji: `scripts/reprezentacje-zagraniczne/buduj.py` pomija w `herby.ts` pliki
  `Flag_of_*` — wtedy emblemat rysuje gra (`src/ui/reprezentacje/emblematSvg.ts`).
- Białe pola WEWNĄTRZ herbu wycięte razem z tłem (pole tarczy, obwódka, tło napisu — „czarny” herb na ciemnym UI):
  `scripts/herby-dziury/napraw.py` (przezroczyste tylko tło połączone z krawędzią; dziury wracają jako biel, logo konturowe
  i prawdziwe otwory → przegląd/`wyjatki.json`), strażnik `npx tsx scripts/herby-dziury/tester.ts`. `herby.wytnij`,
  `wytnij_tlo.wykoncz` i `herby-obce/wytnij.py` wołają to samo (`herby.bez_dziur`).
- Każdy wynik obejrzeć na arkuszu (`audyt.py --pliki …` + `arkusz()`), na ciemnym tle UI.

## Strażnik (`scripts/straznik/sprawdz.ts`, kategoria `herb-tlo`)

`regula.ts`:
1. **kod** — `<Herb>`, `<HerbKlubuNazwa>`, `<LogoLigi>`, `<EmblematFederacji>` będący jedynym dzieckiem `<View>`/`<Pressable>`
   z `backgroundColor` (nieprzezroczystym), `borderWidth`, `boxShadow` albo `backgroundImage` → BŁĄD (src/ui/** i App.tsx);
   `LogoLigi.tsx` nie może rysować tła plakietki z generatora kontrastu (`k.tlo`/`k.obrys`). Świadomy wyjątek: komentarz
   `herb-tlo: ok` w linii rodzica lub herbu (np. naszywka na stroju — fizyczna łatka ma podkład).
2. **pliki** — każdy PNG z `assets/herby/**` i `assets/ligi` używany w grze (require w `src/`): dekoder PNG w TS
   (8 bit, RGBA/RGB/szarość/paleta z tRNS), `BRAK_ALFY` i `PROSTOKAT` jak w `audyt.py`; pamięć podręczna wyników
   (rozmiar + mtime) w katalogu tymczasowym — pełny przebieg ~10 s, kolejne < 1 s.
3. **samotest** — 6 przypadków (biały kwadrat, herb na białym, herb wycięty, granatowy kafelek, kafelek w JSX, logo bez tła);
   mniej niż 6 → BŁĄD „skaner zepsuty”.

## Zrzuty

`zrzuty.mjs` korzysta z gotowego buildu strony (folder PWA, np. `../strona`) — bez własnego `expo export`. Aby obejrzeć
nowe pliki herbów bez budowania: skopiować build dowiązaniami (`cp -al`), usunąć w kopii pliki `assets/…/<nazwa>.<hash>.(png|webp)`
i zapisać w ich miejsce nowe wersje (najpierw `unlink`, żeby nie nadpisać oryginału przez dowiązanie).
