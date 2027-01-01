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

## Próby stałe (przed każdym wydaniem)

Ze wszystkich musi być „✓”. Próby na iPhonie udają też jego bezpieczny obszar (62 punkty po bokach, 21 nad paskiem systemowym). Te z przeglądarką idą na świeżej budowie; naraz najwyżej trzy.

| Polecenie | Co pilnuje |
|---|---|
| `test-latek.mjs`, `typy-latek.mjs`, `wloz-do-gry.mjs --sprawdz` | łatki pasują do źródeł gry, typy bez nowych błędów, w kodzie startowym 0 plików nowego meczu |
| `test-silnika.mjs`, `test-dyscyplin.mjs` (`--wznowienia --seria --sytuacje --izolacja`), `test-rozgrywek.mjs`, `test-obiektow.mjs`, `test-przyciskow.mjs` | zasady, statystyki trzech silników, rozgrywki hali i plaży, obiekty, podpisy i położenie przycisków |
| `test-tablic.mjs --co=11\|futsal\|plaza` | tablice ludzi między meczami: wszystkie naraz trafiają na kartę za wcześnie (najgorszy przypadek, w grze raz na kilka meczów), a potem gra następny mecz; niczego nie brakuje, także gdy mecz zamknie się od razu, i nic bez danych nie przeżywa meczu |
| `test-modelu.mjs --co=11\|futsal\|plaza` (`--odmowa=14000`, `--cpu=4`) | wejście w mecz, gdy model zawodnika jest gotowy późno: mecz czeka, nikt nie powstaje z prostych brył |
| `test-szybkich.mjs` | szybkie wersje liczenia głowy, twarzy i kształtu osób dają to samo co funkcje gry, które w meczu zastępują; `test-latek.mjs` pilnuje, czy gra ich od tamtej pory nie zmieniła |
| `test-wczytania.mjs` | wczytywanie nie zwolniło wobec wersji z 31.12.2026 18:06: czas do pierwszej klatki, łączna praca i liczba kroków powyżej 200 ms (próg +35%; puszczać bez innych programów obok) |
| `test-kamery.mjs` | kamera transmisji bez przeglądarki (minuta): wielkość zawodników na ekranie telefonu, piłka w kadrze, akcja nie pod przyciskami i mini-mapą, wolni partnerzy widoczni |
| `test-proporcji.mjs` | piłka z przepisów w każdej kamerze, wzrost, bramki, linie, kamera transmisji, stopy na podłożu (PR1) |
| `po-gwizdku.mjs --cpu=2`, `ekran-skladow.mjs`, `palec.mjs`, `pelny-mecz.mjs --ekran` | żadne zadanie powyżej 200 ms, ekran składów, sterowanie palcami, cały mecz |
| `test-zblizen.mjs` | kolejne zbliżenia na te same osoby: włosy i siatki wracają takie same, pamięć nie rośnie |
| `pamiec-meczu.mjs --co=11\|futsal\|plaza --profil=iphone17promax\|slaby` | **cały mecz od wyjścia drużyn do końca, dwa razy z rzędu**, z pomiarem co ok. 10 minut gry (11 na 11: noc, śnieg, pełny stadion, 5 zmian, dogrywka): grafika do 620 MB (z płótnem do 650), na „Słabym” przyrost od 5. minuty do 30 MB, drugi mecz nie wyżej niż pierwszy; szczyty zbiera też w środku scen |
| `pamiec-dawnego.mjs --strona=KATALOG` | to samo w dawnym meczu (przełącznik wyłączony), bo wspólne poprawki pamięci działają w obu |
| `test-mapy.mjs`, `test-straty.mjs` | bez przeglądarki: kropki obu drużyn na małej mapie różnią się w każdej parze barw; po stracie gola sąsiedzi nigdy nie robią tego samego, losy są stałe |
| `szczyt-pamieci.mjs --mecze=3`, `najciezszy.mjs`, `wyjscie-z-meczu.mjs` | grafika do 650 MB, kolejne mecze i wyjście w każdej chwili niczego nie zostawiają (ekran 956 × 440, gęstość 3) |
| `szczyt-pamieci.mjs --mecze=6 --ci-sami` | ten sam mecz sześć razy z rzędu: co wtedy rośnie, jest wyciekiem, a nie nowymi ludźmi |
| `test-jakosci.mjs` | jakość z Ustawień gry na iPhonie Pro Max: Słaby, Średni, Wysoki i 4K dają cztery różne rozdzielczości (11, hala, plaża) |
| `mecz-z-menu.mjs --dysc=…`, `trening-z-menu.mjs` | cała gra od menu głównego |
