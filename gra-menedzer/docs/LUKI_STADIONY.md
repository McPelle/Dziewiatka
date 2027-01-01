# Luki stadionów (2.4.0)

Czego nie ma w danych z mapy (OpenStreetMap, ODbL, © autorzy OpenStreetMap) i trzeba wziąć z oficjalnej strony, wolnego zdjęcia albo dwóch zgodnych źródeł.
Bez źródła obiekt pasuje do szczebla i jest MODELEM. Licznik: `npx tsx scripts/stadiony/stanBryl.ts --lista`. Obrysy: `scripts/stadiony/obrysy.py`.

## Ekstraklasa, I i II liga — do porównania ze zdjęciem lub opisem

Kolumna „obrys”: wielokąty trybun z mapy. „Brak”: czego nie ma w danych gry. „Porównany” — zbudowany według zdjęć i opisów wypisanych przy klubie w `src/data/brylyStadionow.ts`.

| liga | klub | stadion | obrys z mapy | brak |
|---|---|---|---|---|
| 1 | Cracovia | Stadion Cracovii | tak | wnętrze porównane; MODEL: elewacja |
| 1 | GKS Katowice | Arena Katowice | tak | porównany; układ hali obok uproszczony |
| 1 | Górnik Zabrze | Stadion im. Ernesta Pohla | tak | opis i wnętrze; MODEL: rytm i barwa okładziny, stan czwartej trybuny niejasny w źródłach |
| 1 | Jagiellonia Białystok | Stadion Miejski w Białymstoku | tak | wnętrze porównane; MODEL: elewacja, brak obrysu misy |
| 1 | Korona Kielce | Arena Kielce | tak | porównany; krzesełka szare według starszych zdjęć (zmiana na głównej od 2024) |
| 1 | Lech Poznań | Stadion Poznań | tak | porównany ze zdjęciem z lotu (2011): muszla nad trzema trybunami, starsza trybuna za bramką z własnym dachem; MODEL: krzywizna przekroju, wielkość poduszek, zaokrąglone końce i liczba pięter starszej trybuny |
| 1 | Legia Warszawa | Stadion Wojska Polskiego w Warszawie | tak | porównany; MODEL: wysokość starej fasady i układ okien |
| 1 | Motor Lublin | Motor Lublin Arena | tak | porównany |
| 1 | Piast Gliwice | Stadion Miejski w Gliwicach | tak | wnętrze porównane; MODEL: elewacja, brak obrysu misy |
| 1 | Pogoń Szczecin | Stadion Miejski w Szczecinie | tak | opis i obrys; MODEL: ściany, dach |
| 1 | Radomiak Radom | Stadion im. Braci Czachorów | tak | obrys i liczba kondygnacji z mapy; MODEL: ściany, dach, krzesełka |
| 1 | Raków Częstochowa | Miejski Stadion Piłkarski Raków w Częstochowie | tak | układ trybun i miejsca z opisu; MODEL: krzesełka, ściany, dach (barwy klubu) |
| 1 | Śląsk Wrocław | Stadion Miejski we Wrocławiu | tak | porównany |
| 1 | Widzew Łódź | Stadion Widzewa Łódź | tak | porównany |
| 1 | Wieczysta Kraków | Stadion Miejski w Krakowie | tak | gra na stadionie Wisły (jak wyżej) |
| 1 | Wisła Kraków | Stadion Miejski w Krakowie | tak | wnętrze porównane; MODEL: elewacja po przebudowie z 2023 r. |
| 1 | Wisła Płock | Stadion im. Kazimierza Górskiego w Płocku | tak | porównany |
| 1 | Zagłębie Lubin | Stadion w Lubinie | tak | wnętrze porównane; MODEL: elewacja |
| 2 | Arka Gdynia | Stadion Miejski w Gdyni | nie: bez obrysu trybun | dach, maszty i krzesełka porównane; MODEL: wymiary budynku, ściany |
| 2 | Bruk-Bet Termalica Nieciecza | Stadion Sportowy Bruk-Bet Termalica | tak | trybuny, dach i krzesełka porównane; pominięte ściany za bramkami i wejście w narożniku |
| 2 | Chrobry Głogów | Stadion Miejski w Głogowie | tak | kolory krzesełek, elewacja, kolor dachu |
| 2 | Lechia Gdańsk | Polsat Plus Arena Gdańsk | nie: bez obrysu trybun | porównany (wymiary z opisu budowy); plac i schody dookoła uproszczone |
| 2 | ŁKS Łódź | Stadion Miejski w Łodzi | tak | porównany; galeria i schody pod dachem uproszczone |
| 2 | Miedź Legnica | Stadion Miejski w Legnicy | nie: bez obrysu trybun | układ, dachy i maszty porównane; MODEL: krzesełka, ściany |
| 2 | Odra Opole | Stadion Opolski | tak | porównany; panele na dachu pominięte |
| 2 | Podbeskidzie Bielsko-Biała | Stadion Miejski w Bielsku-Białej | tak | wnętrze porównane; MODEL: elewacja, barwy za bramkami |
| 2 | Pogoń Grodzisk Mazowiecki | Stadion Znicza Pruszków | tak | elewacja, kolor dachu |
| 2 | Pogoń Siedlce | Stadion ROSRRiT w Siedlcach | nie: bez obrysu trybun | kolory krzesełek, elewacja, kolor dachu |
| 2 | Polonia Bytom | Stadion Polonii Bytom | tak | porównany; pominięty budynek klubowy za bramką |
| 2 | Polonia Warszawa | Stadion Polonii Warszawa | tak | elewacja, kolor dachu |
| 2 | Puszcza Niepołomice | Stadion Miejski w Niepołomicach | tak | porównany; pominięta kabina na dachu |
| 2 | Ruch Chorzów | Stadion Ruchu Chorzów | tak | gra na Stadionie Śląskim (src/data/obiektyDomowe.ts); misa typowa, wnętrze i dach porównane; MODEL: 12 000 miejsc w meczach ligowych, ściany zewnętrzne |
| 2 | Stal Mielec | Stadion Miejski im. Grzegorza Lato w Mielcu | tak | porównany (bieżnia, dachy, krzesełka) |
| 2 | Stal Rzeszów | Stadion Miejski w Rzeszowie | nie: niezgodne wymiary | porównany (tor, trybuny, dach); obrys z mapy niezgodny |
| 2 | Unia Skierniewice | Stadion Miejski w Skierniewicach | tak | kolory krzesełek, elewacja, kolor dachu |
| 2 | Warta Poznań | Stadion przy Drodze Dębińskiej | nie: niezgodne wymiary | elewacja, kolor dachu |
| 3 | Avia Świdnik | Stadion Miejski im. Czesława Krygiera w Świdniku | tak | kolory krzesełek, elewacja, kolor dachu |
| 3 | Chojniczanka Chojnice | Stadion Miejski Chojniczanka 1930 | tak | elewacja, kolor dachu |
| 3 | GKS Tychy | Stadion Miejski Tychy | tak | wnętrze porównane; MODEL: elewacja |
| 3 | Górnik Łęczna | Stadion Górnika Łęczna | tak | porównany; hala za bramką z otoczenia mapy |
| 3 | Hutnik Kraków | Stadion Miejski Hutnik Kraków | tak | główna trybuna porównana; MODEL: druga strona, bieżnia |
| 3 | Lechia Zielona Góra | Stadion MOSiR w Zielonej Górze | tak | układ i barwy porównane; pominięty wał |
| 3 | Legia II Warszawa | Legia Training Center w Urszulin (powiat grodziski) | nie: niepewne boisko | elewacja, kolor dachu |
| 3 | Olimpia Grudziądz | Stadion Miejski w Grudziądzu | tak | kolory krzesełek, elewacja, kolor dachu |
| 3 | Podhale Nowy Targ | Stadion Miejski im. Józefa Piłsudskiego | tak | elewacja, kolor dachu |
| 3 | Rekord Bielsko-Biała | Centrum Sportu Rekord w Bielsku-Białej | nie: bez obrysu trybun | kolory krzesełek, elewacja, kolor dachu |
| 3 | Resovia | Stadion Resovii | nie: bez obrysu trybun | gra na Stadionie Miejskim ze Stalą; Resovia II: miejsce meczów niepotwierdzone |
| 3 | Sandecja Nowy Sącz | Stadion Miejski w Nowym Sączu | tak | porównany |
| 3 | Sokół Kleczew | Stadion Miejski w Kleczewie | nie: niezgodne wymiary | trybuna i bieżnia porównane; MODEL: barwy krzesełek |
| 3 | Stal Stalowa Wola | Podkarpackie Centrum Piłki Nożnej | tak | elewacja, kolor dachu |
| 3 | Śląsk II Wrocław | Stadion Miejski we Wrocławiu | tak | elewacja, kolor dachu |
| 3 | Świt Szczecin | MOSRiR w Szczecinie, obiekt Skolwin ul. Stołczyńska 100 | nie: bez kierunku | elewacja, kolor dachu |
| 3 | Zawisza Bydgoszcz | Stadion im. Zdzisława Krzyszkowiaka | tak | trybuny i bieżnia porównane; budynek z falistym dachem naprzeciw głównej pominięty |
| 3 | Znicz Pruszków | Stadion Piłkarski MZOS „Znicz” | tak | elewacja, kolor dachu |

## III liga — bez obrysu trybun

AKS 1947 Busko Zdrój, Barycz Sułów, Błękitni Stargard, Carina Gubin, Chełmianka Chełm, Elana Toruń, Gedania Gdańsk, JKS 1909 Jarosław, KKS 1925 Kalisz, KS CK Troszyn, KTS Weszło, Karkonosze Jelenia Góra, Kluczevia Stargard, Kotwica Kórnik, LKS Goczałkowice-Zdrój, Lechia Tomaszów Mazowiecki, Lipno Stęszew, Mazovia Mińsk Mazowiecki, Miedź II Legnica, Moravia Morawica, Mławianka Mława, Naprzód Jędrzejów, Olimpia Zambrów, Podlasie Biała Podlaska, Pogoń-Sokół Lubaczów, Polonia Środa Wielkopolska, ROW 1964 Rybnik, Siarka Tarnobrzeg, Sparta Katowice, Stal Brzeg, Wda Świecie, Wikęd Luzino, Ślęza Wrocław, Świt Nowy Dwór Mazowiecki.

## Niżej (IV liga – klasa C)

Mapa nie ma narysowanych trybun przy większości boisk; pełna lista z powodem: `scripts/stadiony/dane/obrysy_braki.txt`. Z obiektów, które są dziś MODELEM, obrys z mapy dostają 22.

## Kadry, Europa, hale, plaża

- Stadiony kadr: 540 różnych obiektów w spisie, 25 ma opisany typ, reszta MODEL.
- Kluby europejskie: 58 opisanych, 375 MODEL.
- Hale Futsal Ekstraklasy: 15 z 16 ma źródło nazwy hali (Dane: `src/data/haleFutsalu.ts`), bryły to MODEL.
- Areny Ekstraklasy plażowej: 10, wszystkie MODEL.
- Hale i areny kadr oraz obiekty turniejów hali i plaży: gra nie ma ich spisu — najpierw trzeba go założyć.
- Verta Suwałki: boisko niepotwierdzone — otoczenie przybliżone w mieście klubu (MODEL).
- Nie pobierać automatem: stadiumdb.com, stadiony.net, krakow.pl, gol24.pl, wartowiedziec.pl, gazetawroclawska.pl, krknews.pl, rakow.com, ksruch.com, miedziowefakty.pl, api.openverse.org (odmowa albo zakaz w robots). Przed pierwszym pobraniem z nowej strony sprawdzić robots, także wpisy dla robotów AI.
