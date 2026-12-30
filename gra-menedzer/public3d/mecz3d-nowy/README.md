# Mecz 3D na nowym silniku

Ekran meczu z gry (`MeczNaZywo`, scena `MeczGrany3D`, oprawa TV, menu) z podmienionym silnikiem: o wyniku decyduje boisko, a nie losowanie minuty.
Trzy osobne silniki: 11 na 11, hala (futsal) i plaża. Grafika, stadiony, stroje, twarze, herby i dane pochodzą z gry; nic nie jest tu kopiowane.

| Folder | Co jest |
|---|---|
| `silnik/gra/` | silnik 11 na 11: fizyka, ciała, decyzje, przepisy, sterowanie palcem; `futsal/` i `plaza/` to osobne silniki z własną fizyką i mechaniką |
| `silnik/` | odtwarzacz dla sceny (`odgrywaczGra.ts`), scenki w przerwach (`przerwy.ts`), ludzie przy boisku |
| `silnik/obraz/` | ciała i kontakt z podłożem, powtórki, ekran składów, karty nad murawą, ekran przerwy i końca, piłka, medycy |
| `podlaczenie/` | zmiany w `src/`, nakładane tylko przy budowaniu (`laty.mjs`), most do silnika minutowego |
| `strona/`, `nowa.html` | strona, na której mecz działa sam |
| `narzedzia/` | budowanie, zdjęcia, filmy, testy, pomiary |

**Budowanie:** `node narzedzia/buduj.mjs` tworzy folder `gra/` (nie trafia do repo). Potem dowolny serwer HTTP i `nowa.html`.
Adres przyjmuje opcje po `#`, np. `#para=Legia Warszawa|Lech Poznań&minuty=3`, `#tylko=hala&dysc=futsal`, `#swiat=POL|POR` (mecz kadr), `#pogoda=deszcz`.

**Testy bez przeglądarki:** `narzedzia/test-silnika.mjs` (mecze, `--scenki`, `--przepisy`), `narzedzia/test-dyscyplin.mjs` (trzy silniki obok siebie, `--fizyka`, `--izolacja`, `--palec`, `--wznowienia`).
**W przeglądarce:** `przebieg.mjs` (cały mecz ze zdjęciami), `palec.mjs` (prawdziwy dotyk), `podloze.mjs` (czy leżący dotyka ziemi), `arkusz.mjs` i `film.mjs`, `pamiec.mjs`, `koszt-poz.mjs`.

Stan kroków 1–44 z `docs/PLAN_MECZ3D.md` i punktów gracza: `PLAN_STAN.md`. Co przenieść do gry: `DO_PODPIECIA.md`.
Pliki `index.html`, `app.js`, `mecz.js`, `scena.js`, `fizyka.js`, `model.json`, `dane.json` to pierwszy prototyp; gra ich już nie używa.
