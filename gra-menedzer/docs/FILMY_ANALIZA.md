# FILMY_ANALIZA — mierzalna specyfikacja „żywego meczu” na podstawie nagrań wzorcowych

Wersja 1 · 22.12 · dokument tekstowy, samodzielny (bez kadrów z nagrań).
Cel: dać zespołom budującym silnik meczu 3D „Dziewiątki” (three.js/WebGPU) liczby, wobec których da się mierzyć postęp. Nagrania to **wzorzec poziomu jakości i mechaniki**, nie wzorzec wyglądu. Nie kopiujemy modeli, UI, kart, logo, haseł reklamowych ani marek. Wszystkie napisy u nas po polsku i we własnym stylu.

---

## 0. Materiał źródłowy i metoda

### 0.1 Dwie gry w nagraniach
W 36 nagraniach widać **dwie różne mobilne gry piłkarskie**. Dalej nazywam je neutralnie:

- **Gra A** — nagrania z 17.12 (22 pliki, filmy 1–22 w `lista_zaleglosci.md`). Starszy, „arcade’owy” silnik: kamera rozgrywki ustawiona wzdłuż boiska, 3 przyciski, murawa koszona w koła, pogoda (deszcz, słońce, cień dachu), mecz w dzień albo w nocy.
- **Gra B** — nagrania z 20.12 (14 plików, w liście zaległości jeszcze nieopisane). Nowocześniejszy silnik o wyraźnie wyższej jakości: kamera TV z boku boiska, 4 przyciski kontekstowe, mecz w nocy przy jupiterach, pełne sekwencje TV (wyjście, przerwa, koniec, gol, karny, czerwona kartka, róg, zmiana).

**Wniosek dla zespołów:** wzorcem jakości grafiki, ruchu i oprawy TV jest przede wszystkim **Gra B**. Gra A jest wzorcem dla funkcji, których B nie pokazuje: pogoda (deszcz, krople na obiektywie), mecz dzienny z cieniem dachu, powtórka spalonego z linią, kontuzja, seria rzutów karnych, żółta kartka, oprawa przedmeczowa w dzień.

### 0.2 Mapa plików (identyfikator = początek nazwy pliku w uploads)
Gra A (17.12), w kolejności nagrania → numer filmu z listy zaległości:
`dad6c2de`=F1 (wejście, 40 s) · `ca6b58dd`=F2 (62 s) · `4dd99fb0`=F3 (spalony, przerwa) · `7f1e1294`=F4 (gol w deszczu, zmiana) · `14521f83`=F5 (62’→koniec) · `14bdf3e5`=F6 (trening SFG) · `8324b618`=F7 (wejście, noc) · `998a71a4`=F8 (remis) · `663d175d`=F9 (dzień, cień dachu, kontuzja) · `44e60a05`=F10 (przelot nad miastem, gol) · `e83b9628`=F11 · `28f9f786`=F12 · `8f491644`=F13 · `1d7b3f78`=F14 (kontuzja) · `1982b778`=F15 (spalony) · `774c5a77`=F16 · `1a3830e4`=F17 (zmiana, róg) · `be63ebb9`=F18 · `f243cd92`=F19 · `7fd81ea6`=F20 · `925b9b9a`=F21 (żółta kartka, YouTube) · `f34de526`=F22 (seria karnych, YouTube).

Gra B (20.12), nowe, oznaczam N1–N14:
N1 `e9285c33` (gra, gol z dystansu 15 m, powtórka z prędkością) · N2 `12aba5c3` (róg, czerwona kartka) · N3 `4590cddc` (koniec meczu, wygrana) · N4 `9b9d3dd6` (menu → pełna oprawa przedmeczowa w nocy → pierwszy gwizdek) · N5 `073e327a` (pauza, ustawienia, gra, faul) · N6 `33640fdc` (gra, faul, zmiana, przerwa) · N7 `e65c9016` (2. połowa, karny w meczu, gol) · N8 `730a5678` (gol, gol rywala, faul) · N9 `f5c6d619` (menu pauzy: sterowanie, dźwięk) · N10 `590e84cb` (pauza, zbliżenia, zmiana) · N11 `e214e418` (róg, gol rywala, porażka, tabela) · N12 `4cb20dc5` (wyzwanie strzeleckie, ładowanie) · N13 `a808817d` (menu kolekcji — bez znaczenia dla silnika) · N14 `21d2038a` (trening rzutu wolnego).

### 0.3 Format nagrań i jak liczyłem
- Wszystkie pliki: 588×1280 px, 60 kl./s (F4: 120 kl./s), zapis ekranu telefonu obrócony o 90°. Po obróceniu kadr gry ma **1280×588 px (proporcje ≈ 2,18:1)**. Wszystkie „% wysokości kadru” liczę względem 588 px.
- Klatki do analizy: 1 klatka/2 s z każdego pliku (1 330 klatek, arkusze 4×4) plus serie gęste (5–30 kl./s) wokół goli, strzałów i biegu. Klatki leżą lokalnie w `scratchpad/filmy_analiza/` (57 MB) — **nie commitować i nie publikować**.
- Długości w metrach liczyłem z elementów o znanym wymiarze: koło środkowe r = 9,15 m, łuk pola karnego (cięciwa 14,6 m, strzałka 3,65 m), pole karne 40,3 × 16,5 m, wzrost zawodnika ≈ 1,80 m. Kąty kamery szacowałem ze spłaszczenia koła na murawie (stosunek pion/poziom ≈ sin kąta nachylenia) i ze zmiany wielkości zawodników między dołem a górą kadru. **Dokładność: ±20–30%.** To wartości startowe do strojenia, nie dogmat.
- Czasy: znacznik czasu pliku (mm:ss) i czas gry z tabelki.

---

## 1. Kamera TV

### 1.1 Główna kamera rozgrywki — Gra B (wzorzec docelowy)
Pomiar: N1 `e9285c33` 0:12 (środek boiska) i 0:44–0:50 (akcja pod bramką).

| Parametr | Wartość | Jak ustalone |
|---|---|---|
| Ustawienie | z boku boiska, na wysokości linii środkowej; patrzy w poprzek boiska; linia środkowa w kadrze prawie pionowa | geometria linii |
| Kąt nachylenia osi kamery | **≈ 20° (zakres 16–25°)** w dół od poziomu | koło środkowe: 580 px poziomo, 162 px w pionie → 0,28 ≈ sin 16–17°; perspektywa dodaje kilka stopni |
| Ogniskowa / FOV | **długi obiektyw**: poziomy FOV ≈ 14–16°, pionowy ≈ 7–9° przy kadrze 2,18:1 | na wysokości koła widać ≈ 40 m szerokości (31,7 px/m); zawodnik u dołu kadru jest tylko ≈ 1,2–1,3× większy niż u góry |
| Odległość kamery od środka kadru | ≈ 100–160 m (wysokość ≈ 35–55 m) | ze stosunku wielkości zawodników bliski/daleki |
| Widoczny fragment boiska | szerokość ≈ 40 m (≈ 38% długości boiska); w głąb ≈ 55–65 m (prawie cała szerokość boiska, bliska linia boczna zwykle tuż poza kadrem) | z pikseli na metr |
| Wielkość zawodnika | **9–11% wysokości kadru** (53–65 px na 588; daleki ≈ 53 px, bliski ≈ 65 px). Na ekranie 1080p to ≈ 100–120 px | pomiar 5 zawodników |
| Zoom w akcji | **stały**; w otwartej grze brak widocznego zoomu. Po golu kamera powoli dojeżdża (≈ +10% w ≈ 1,5 s) | skala pola karnego w serii 6 kl./s |
| Śledzenie piłki | piłka trzymana w środkowych 40–60% szerokości kadru; płynny obrót (pan), bez szarpnięć przy 6 kl./s; opóźnienie ≈ 0,3–0,6 s (przy szybkim podaniu piłka na chwilę „ucieka” do 65–70% kadru i kamera ją dogania) | seria N1 0:46–0:50 |
| Przy polu karnym | kamera **przestaje gonić piłkę**, kiedy bramka wchodzi w kadr; bramka zostaje w ≈ 70–80% szerokości kadru, a kamera lekko obraca się w stronę bramki (widać trybunę za bramką i bandę) | N1 0:44–0:50, N8 0:28–0:32 |
| Pion | tilt prawie stały; przy akcji pod bliską linią boczną kamera lekko schodzi w dół, przy dalekiej — w górę (zmiana ≈ ±3°) | |

**Do three.js (wartości startowe):** `PerspectiveCamera(fov ≈ 9–12° w pionie dla 16:9)`, pozycja: x = x_piłki·0,85 + wygładzanie, y ≈ 40 m, z ≈ −(34 + 95) m od osi boiska; wygładzanie krytycznie tłumione, τ ≈ 0,35 s dla pana i ≈ 0,6 s dla ograniczeń przy bramce. Ostrzeżenie: krótki FOV daje „telewizyjną” płaską perspektywę. To ona sprawia, że zawodnicy wyglądają jak w TV, a nie jak w grze z kamerą „nad głową”.

### 1.2 Główna kamera rozgrywki — Gra A (dla porównania)
Pomiar: F3 `4dd99fb0` 0:08, F9 `663d175d` 0:30.
- Kamera **wzdłuż boiska, za plecami atakujących** (bramka rywala u góry kadru), wysoko, z lekkim obrotem/skosem. Przy akcji pod bramką kamera obraca się tak, że bramka ląduje u dołu albo z boku kadru (dynamiczna).
- Nachylenie ≈ 24° (łuk pola karnego: 21,9 px/m poziomo i 8,8 px/m w pionie → 0,40). Szerszy kąt: ≈ 58 m szerokości na wysokości pola karnego, poziomy FOV ≈ 35–40°, odległość ≈ 80–90 m.
- Zawodnik: również ≈ 9–11% wysokości kadru (50–66 px), ale **różnica bliski/daleki ≈ 1,3×** — bardziej „growa” perspektywa.
- **Dla nas: przyjmujemy kamerę z boku jak w Grze B jako domyślną.** Kamerę Gry A można dać jako alternatywny widok („za plecami”).

### 1.3 Kamera zza bramki / przy bramce
- Gra A (F4 0:16–0:22, F9): ujęcie z boku słupka, na wysokości 1–1,5 m, siatka na pierwszym planie (ostra, wyraźne oczka), bramkarz w średnim planie, trybuna rozmyta. Ujęcie trwa 2–4 s, w zwolnieniu.
- Gra B (N1 1:06–1:08, N8 0:42–0:48): kamera **za bramką, ≈ 3–4 m nad ziemią, 6–10 m za linią bramkową**, patrzy w pole. Bramka zajmuje ≈ 60–75% szerokości kadru. Siatka gęsta i jasna, z delikatnym nadrukiem przy ziemi. Słupki z „opakowaniem” w barwach rozgrywek.
- Przy rzucie od bramki (Gra A, F2/F12): krótkie ujęcie, bramka u dołu kadru, bandy LED na pierwszym planie.

### 1.4 Zbliżenia (close-up)
| Typ | Kadrowanie | Wysokość kamery | Obiektyw/DoF |
|---|---|---|---|
| Po golu, „kamera z ręki” (B: N1 0:52–0:58; A: F4 1:04–1:06) | od pasa w górę albo plan amerykański (od kolan), 1–3 zawodników, twarz ≈ 12–20% wysokości kadru | 1,4–1,7 m (wzrost operatora); lekkie kołysanie ±1–2° i dryf | średnio-tele, tło (trybuna) rozmyte: krążki rozmycia świateł ≈ 1–2% kadru |
| Bieg strzelca po golu (B: N8 1:12–1:20) | cała sylwetka ≈ 25–35% wysokości kadru, kamera nisko przy murawie | **0,3–0,6 m** (żabia perspektywa) | linia boiska ostra na pierwszym planie |
| Twarz / emocja (B: N3 1:04–1:12, N10 0:32–0:36) | od piersi w górę, twarz ≈ 20–25% wysokości kadru, kamera lekko poniżej oczu (patrzy w górę) | 1,3–1,5 m | tło w miękkim rozmyciu, jupitery jako jasne krążki |
| Szereg drużyn (B: N4 1:44–1:46) | jazda boczna (dolly) wzdłuż twarzy, 3–5 głów w kadrze | 1,6–1,8 m | lekki DoF |
| Makro (B: N4 1:16–1:24) | piłka na postumencie; chorągiewka narożna z bardzo bliska | 0,2–1 m | silny DoF, rozmyte jupitery |

### 1.5 Powtórki — ujęcia, kolejność, czas
**Gra B, gol (N1, gol 68:29):**
1. 0:47,5 strzał → gol. Kamera główna trzyma akcję **≈ 2,4 s**, w tym czasie lekko dojeżdża.
2. Przejście: **przenikanie 0,25–0,3 s** (N8 1:12 — policzone przy 30 kl./s: 8 klatek).
3. Zbliżenia cieszynki 0:51–0:60 (**≈ 8–9 s**, 3–4 ujęcia po 2–3 s). Belka strzelca wjeżdża od dołu w 0,2 s po cięciu.
4. Plansza przejściowa „GOL” (u nas własna): **1,6 s** (animacja napisu 0,4 s + przytrzymanie 0,8 s + wyjazd 0,4 s).
5. Powtórka 1: wysoko z boku, blisko pola karnego, **zwolnienie ≈ 0,5–0,6×**, 3,6 s; nakładki: odległość do bramki (15 m), prędkość piłki (74 km/h), 3 atrybuty strzelca.
6. Powtórka 2: nisko, przy słupku/za bramką, bramkarz rzuca się, ≈ 1,8 s.
7. Cięcie na ustawienie do wznowienia (kamera nad kołem środkowym, wynik dużymi cyframi na murawie) ≈ 2 s, potem gra.
**Razem od gola do wznowienia: ≈ 20–22 s** (N1: 0:48 → 1:08; N8: 1:10 → 1:32). Na każdym etapie można dotknąć ekranu, żeby pominąć.

**Gra A, gol (F4 `7f1e1294`, 61:29):** zbliżenie z belką gola (≈ 4 s) → plansza-kurtyna z logo (≈ 1,5 s) → powtórka: wysoko z boku (2 s) → wysoko zza pleców (2 s) → szeroki stadion (2 s) → nisko przy słupku, bramkarz (≈ 6 s) → kurtyna (1,5 s) → panel zmiany (2 s) → zmiana przy linii (2 s) → wznowienie. **Razem ≈ 28 s.**

**Spalony (Gra A, F3 `4dd99fb0` 0:14–0:28):** napis pod wynikiem (≈ 2 s gry) → powtórka z kamery bocznej na wysokości linii spalonego. **Część boiska za linią ostatniego obrońcy jest odbarwiona (szarość 100%), granica to prosta linia na murawie; zawodnik na spalonym i obrońca zostają w kolorze** (efekt pojawia się po ≈ 4 s powtórki i trwa ≈ 4 s) → powrót do koloru → rzut wolny. Razem ≈ 13 s.

**Przejścia w Grze B:** (a) przenikanie 0,25–0,3 s między kamerą główną a zbliżeniem; (b) pełnoekranowa plansza zdarzenia (faul / róg / gol), która wjeżdża przesuwającym się pasem od prawej do lewej w ≈ 0,3 s, stoi 0,8–1,2 s i znika (N2 0:50, N5 1:18, N6 1:08, N11 0:40). U nas: własny kształt i kolorystyka.

### 1.6 Oprawa przedmeczowa Gra B (N4 `9b9d3dd6` 1:10–2:22, ≈ 72 s, do pominięcia)
1:10 szeroki stadion nocą z wysoka zza linii końcowej + belka z nazwą stadionu (5 s) → 1:16 makro piłki na postumencie, DoF (6 s) → 1:22 chorągiewka narożna z bliska (3 s) → 1:26 wyjście drużyn z boku, ujęcie z narożnika trybuny (4 s) → 1:32 jazda nisko przy idących zawodnikach (3 s) → 1:36 z linii środkowej, nisko (6 s) → 1:42 szereg drużyn, średni plan (2 s) → 1:44 jazda wzdłuż twarzy (4 s) → 1:48 stadion i niebo (2 s) → 1:50 wysoki kran, drużyny podają sobie ręce, „wąż” zawodników (6 s) → 1:58 zza pleców zawodników (4 s) → 2:02 zawodnicy przy bramce na tle trybuny (4 s) → 2:06 zza bramki, nisko (4 s) → 2:12 **zjazd z góry (widok prosto z góry, 90°) na koło środkowe** (6 s) → 2:18 kamera główna, wynik 0:0 na murawie → gra.
Średnia długość ujęcia ≈ 3–4 s, cięcia twarde. Ruch kamery w każdym ujęciu (jazda, kran, panorama) — **żadne ujęcie nie jest statyczne**.

### 1.7 Przerwa i koniec (Gra B)
- **Przerwa (N6 `33640fdc` 2:30–2:58, ≈ 28 s):** gwizdek → kamera z góry (≈ 70–90° w dół), schodzi z ≈ 30 do ≈ 10 m nad zawodnikami, którzy idą do tunelu (≈ 8 s) → 2–3 zbliżenia (ręce na biodrach, rozmowa) po ≈ 3 s → szeroki stadion z belką wyniku i etykietą przerwy (≈ 8 s) → ekran statystyk.
- **Koniec, wygrana (N3 `4590cddc` 0:44–1:22):** gwizdek → zbliżenia: rywale z rękami na głowie, bramkarz siedzi na murawie, ręce w górę (≈ 12 s) → zbliżenia twarzy od dołu na tle jupiterów (≈ 10 s), zawodnik bije brawo kibicom → szeroki stadion z belką wyniku (≈ 4 s) → napis zwycięstwa na scenie 3D → plansza wyniku.
- **Koniec, porażka (N11 `e214e418` 1:04–1:44):** zwycięzcy przybijają piątki i się obejmują, przegrani chodzą ze spuszczonymi głowami; jeden z przegranych podaje rękę rywalowi → szeroki kadr → napis porażki → statystyki z mapą strzałów (xG, strzały, posiadanie, odbiory) → tabela ligi.

---

## 2. Zawodnicy (wygląd)

| Cecha | Gra B (wzorzec) | Gra A |
|---|---|---|
| Proporcje | głowa : wzrost ≈ **1 : 7–7,5** (N4 1:42: wzrost 187 px, głowa 27 px); barki ≈ 2,3–2,5 wysokości głowy (z koszulką); biodra węższe od barków o ≈ 20–25%; nogi ≈ 50% wzrostu | podobne, lekko „krępe”, ramiona grubsze |
| Sylwetki | wyraźnie różne: wysocy/niscy, szczupli/masywni, różne fryzury i kolory skóry; **brak dwóch identycznych zawodników w kadrze** | mniej różnorodności |
| Stroje | koszulka z fakturą nadruku (wzór na całej powierzchni), numer i nazwisko na plecach ostre i czytelne w zbliżeniu (numer ≈ 25–30% wysokości tułowia); **materiał miękki**: fałdy na brzuchu i pod pachami, rękaw odstaje od ramienia, koszulka przy ruchu lekko się przesuwa. Połysk: niski, matowy z delikatnym światłem na ramionach (sheen) | koszulka bardziej „malowana” na ciało, mniej fałd; w deszczu ciemniejsza |
| Spodenki | luźne, szerokie nogawki, cień między nogawką a udem | węższe |
| Getry i buty | getry do kolana, wyraźna krawędź pod kolanem; buty jasne, kontrastowe (biel, kolory neonowe), widoczne w średnim planie jako jasna plamka (pomaga czytać ruch nóg) | podobnie |
| Włosy | modelowane pasma, kręcone/afro z objętością, krótko strzyżone z gradientem; **nie „hełm”** | prostsze, „hełmowe” |
| Twarze w zbliżeniu | czytelne indywidualne rysy, zarost (kilkudniowy) jako tekstura, brwi, różna szerokość nosa i szczęki; oczy z błyskiem; mimika (zmarszczone czoło, otwarte usta przy krzyku) | rysy ok., ale twarz „kamienna”, mało mimiki |
| Skóra | miękkie cieniowanie z efektem podpowierzchniowym (uszy i krawędzie lekko przeświecają w kontrze), połysk na czole i kościach policzkowych, żyły/ścięgna na przedramionach. Bez plastikowego połysku | bardziej płaska, mocniejszy połysk |
| Bramkarz | inny kolor stroju (jaskrawy), rękawice duże i wyraźne | jw. |
| Sędziowie | odrębny strój (jaskrawy), sędzia techniczny z podświetlaną tablicą zmian | jw. |

**Kryterium „niekanciastości” (do testów):** w zbliżeniu (twarz ≥ 20% wysokości kadru) żaden kontur głowy, barku ani łydki nie może mieć widocznego załamania wielokąta. Orientacyjnie: sylwetka głowy ≥ 48 segmentów na obwodzie, ramię/łydka ≥ 16 segmentów; normalne wygładzone. W kadrze głównym (zawodnik ≈ 10% wysokości) liczy się przede wszystkim **czytelna sylwetka**: głowa, tułów, jasne buty i cień kontaktowy.

---

## 3. Ruch (animacja)

Wartości z serii gęstych (30 kl./s) i z obserwacji kadr po kadrze. Gra B jest wzorcem.

| Ruch | Charakterystyka | Wartości |
|---|---|---|
| Trucht / bieg | wyraźny przenoszony ciężar: miednica opada nad nogą podporową, tułów lekko pochylony do przodu (5–10°), ramiona pracują naprzemiennie; stopa ląduje na pięcie/śródstopiu bez „ślizgania” | kadencja truchtu ≈ **3,0–3,5 kroku/s** (N8 1:12, cykl 2 kroków ≈ 9 klatek przy 30 kl./s); bieg ≈ 3,5–4 kroki/s |
| Sprint | pochylenie tułowia 15–20°, wysokie kolano, szerokie ruchy ramion; w kadrze głównym widać to po większej amplitudzie nóg | ≈ 4–4,5 kroku/s (szac.) |
| Zwrot / zmiana kierunku | zawodnik **hamuje krótkimi krokami (2–3)**, schodzi w dół na nogach, potem odpycha się; przy ostrym zwrocie bark prowadzi | 0,3–0,5 s na zwrot 90°, ≈ 0,6–0,8 s na 180° |
| Przyjęcie piłki | piłka zatrzymuje się 0,5–1,5 m przed zawodnikiem, a ciało wychodzi jej naprzeciw; brak „przyklejenia” piłki do stopy | ≈ 0,2–0,3 s kontaktu |
| Strzał | 1–2 kroki nabiegu skrócone, noga podporowa obok piłki, zamach od biodra, po uderzeniu **wykrok/przeniesienie ciała do przodu i lądowanie na nodze strzałowej** | od ostatniego kroku do kontaktu ≈ 0,25–0,35 s; „domach” ≈ 0,4 s |
| Wślizg | zawodnik przechodzi do poziomu w ≈ 0,3 s, sunie 2–3 m, wstaje w ≈ 0,8–1,2 s (wstawanie z podparciem ręki) | całość ≈ 1,5–2 s |
| Upadek po faulu | przewrót / „rolka”, leży 1–3 s, potem siada | |
| Cieszynki | indywidualne (bieg z rozłożonymi ramionami, ślizg na kolanach, salto, „gwiazda” na murawie, uniesione pięści) i grupowe (zbieganie się, przybijanie piątek, obejmowanie, skakanie na strzelca) | ślizg na kolanach ≈ 3–4 m; cała sekwencja 8–9 s |
| Rozczarowanie | ręce na biodrach, ręce na głowie, kucanie, siadanie na murawie, spuszczona głowa przy chodzie | po stracie gola / na koniec |
| Protest u sędziego | 3–5 zawodników otacza sędziego, gestykulacja rękami, bramkarz trzyma piłkę, sędzia odpycha rękę i wskazuje punkt | N7 0:32–0:50, ≈ 18 s |
| Kontuzja (A: F14) | siadanie na murawie, kolega kładzie rękę na ramieniu, fizjoterapeuci wbiegają, opatrywanie nogi, zejście z pomocą | ≈ 20–25 s |
| Zmiana (B: N6 0:50, N10 0:54) | sędzia techniczny unosi tablicę (oburącz, nad głowę), schodzący idzie wolno (≈ 1 m/s), czasem bije brawo kibicom, przybija piątkę ze zmiennikiem/trenerem; wchodzący podbiega | 8–10 s |
| Bezruch | **nikt nie stoi „zamrożony”**: przenoszenie ciężaru z nogi na nogę, poprawianie getrów/koszulki, rozglądanie się co 2–4 s | |

**Blending:** przejścia między animacjami nie mogą mieć skoków. W Grze B przy 30 kl./s nie widać ani jednej klatki „przeskoku” pozy (N8 1:12–1:14). Docelowo 0,15–0,25 s przenikania + **dopasowanie fazy kroku** (stopa podporowa nie zmienia się w trakcie blendu) + IK stóp do murawy (zero ślizgania stóp).

---

## 4. Piłka

| Cecha | Obserwacja | Wartości |
|---|---|---|
| Prędkość strzału | Gra B pokazuje w powtórce licznik prędkości piłki | **74 km/h** z 15 m (N1 1:04, gol); Gra A: **41 km/h** (F11, gol z dystansu, wg wcześniejszego opisu). Rozsądny zakres: 40–80 km/h zwykłe strzały, 90–120 km/h bardzo mocne |
| Lot strzału | płaski strzał po ziemi lub na wysokości 0,3–1 m (N1: płasko w dolny róg); w powtórce 74 km/h na 15 m ≈ 0,73 s realnie (w zwolnieniu ≈ 1,2–1,4 s) | |
| Podanie po ziemi | piłka toczy się równo, lekkie zwalnianie; w kadrze głównym przebywa ≈ 20 m w ≈ 1,2–1,8 s | 12–18 m/s na starcie, opór toczenia ≈ 0,5–1 m/s² |
| Podanie górne / dośrodkowanie | łuk 4–8 m wysokości, cień piłki na murawie wyraźnie odsunięty od piłki (pomaga ocenić wysokość) | |
| Rzut wolny (B: N14) | trajektoria podkręcona nad murem (mur 4–6 zawodników, ≈ 9 m od piłki), zakrzywienie w poziomie 1–3 m na 20 m; wskaźnik celu = żółte kółko w bramce, łuk siły z „idealną strefą” | |
| Odbicie | od murawy: ≈ 50–60% prędkości pionowej; od słupka: wyraźny „klik” i zmiana kierunku | |
| Rotacja | piłka ma czytelny wzór (panele), więc rotacja jest widoczna w zbliżeniach i powtórkach | |
| Siatka | **siatka reaguje na piłkę**: wybrzuszenie 0,3–0,6 m, drganie 0,5–1 s (A: F4 1:22–1:24, piłka w siatce w zwolnieniu) | |

---

## 5. Światło i obraz

| Cecha | Gra B (noc) | Gra A |
|---|---|---|
| Pora | mecz nocny przy jupiterach (cała oprawa), ale **murawa w kadrze głównym jest jasna i równomierna** jak w dzień (luminancja murawy ≈ 0,46–0,53) | dzień (słońce, ostre cienie, cień dachu trybuny przez ≈ 1/3 boiska — F9) albo noc/deszcz (murawa ciemna, luminancja ≈ 0,21–0,25) |
| Kolor murawy | soczysta zieleń o lekko żółtym odcieniu, ok. #4f8a26–#609c3a | chłodniejsza #417124–#568539 |
| Pasy koszenia | proste pasy w poprzek osi kamery, szerokość ≈ 5 m, **różnica jasności między pasami ≈ 6–9%** | koncentryczne koła + promienie (wzór dekoracyjny), różnica ≈ 12–15% |
| Cienie zawodników (kadr główny) | krótkie, miękkie, słabe; zawsze cień kontaktowy pod stopami | dzień: ostre, długie, jednokierunkowe |
| Jupitery | w zbliżeniach rzędy jasnych prostokątnych lamp na dachu z **poświatą (bloom)** promienia ≈ 1–2% kadru; w tle smugi światła/flary | podobnie, słabiej |
| Gradacja barwna | wysoki kontrast, mocno nasycone kolory strojów, czarne bardzo ciemne (niebo nocne prawie czarne), lekko ciepłe światła | mniej kontrastu, bardziej „płaska” |
| DoF w zbliżeniach | tak: tło (trybuna) rozmyte, ostrość na twarzy; w kadrze głównym brak DoF | tak, mocny (trybuna jako kolorowe plamy) |
| Rozmycie ruchu | lekkie w powtórkach i przy szybkim ruchu kamery; brak w kadrze głównym | jw. |
| Anty-aliasing | linie boiska gładkie bez schodków nawet pod skosem 5–10°; siatka bramki bez migotania (moiré) z kamery głównej | widoczne schodki na liniach w nagraniu |
| Pogoda | (brak w nagraniach B) | **deszcz: krople wody na obiektywie w zbliżeniach (10–30 kropli, każda ≈ 0,5–2% kadru, z refrakcją)**, mokra, ciemniejsza murawa (F4) |

Zasada techniczna, która wynika z nagrań: **kadr główny = czytelność (jasna, równa murawa, bez DoF), zbliżenia = kino (DoF, bloom, kontra, głęboka czerń)**. To dwa różne profile postprocessingu przełączane przy cięciu kamery.

---

## 6. Stadion i publiczność

| Cecha | Gra B | Gra A |
|---|---|---|
| Wypełnienie trybun | **pełne, ≈ 90–100%**, w zbliżeniach widać pojedyncze postacie 3D | pełne, ale z bliska „tekstura/billboard” |
| Barwy kibiców | ≈ 70–85% kibiców w barwach gospodarzy (jednolite koszulki), reszta w ubraniach codziennych (szare, niebieskie, beżowe); sektor gości wydzielony | podobnie, mocniej jednolite |
| Ożywienie | w każdym zbliżeniu widać ruch: stojący, machający, z rękami w górze, klaszczący; **po golu ≈ 50–70% wstaje i unosi ręce**; nikt nie jest zsynchronizowany z sąsiadem | prostsze, cykliczne |
| Bandy LED | dwa poziomy: przy linii bocznej (bandy) i pas LED na froncie trybuny (świecący, kolorowy); treść przesuwa się i zmienia co ≈ 5–10 s; po golu bandy pokazują komunikat gola i nazwisko | bandy przełączają się na „gol + nazwisko” |
| Okolice boiska | czerwona/ceglana bieżnia-strefa za liniami, operatorzy kamer z kamerami na statywach (widoczni w kadrze głównym przy bramce), fotoreporterzy, stewardzi w kamizelkach przy bandzie, sztab na ławkach z daszkiem | ławki, maszty oświetleniowe, w dzień widać miasto wokół stadionu |
| Siatki | gęste, jasne, z widoczną głębią (tylna ściana), lekka transparentność | jw., w deszczu mokre |
| Chorągiewki | chorągiewka narożna z flagą, która się porusza (wiatr), drążek w kolorze | jw. |
| Ławki rezerwowych | zadaszone, z rezerwowymi i sztabem, trener przy linii gestykuluje | jw. |
| Murawa z bliska | widoczne pojedyncze źdźbła (macro), linie boiska namalowane (lekko nierówny brzeg), na środku duży nadruk logo rozgrywek (u nas: neutralny lub nasz) | |

---

## 7. Mechanika i zachowanie UI (CO się dzieje — nie jak wygląda)

### 7.1 Tempo meczu
- Gra B: czas gry płynie **≈ 12–15× szybciej** od realnego (N5: 00:40 → 16:53 w 78 s z przerwami; N1: 60:28 → 63:28 w 12 s) → połowa ≈ 3–3,5 min, mecz ≈ 6–7,5 min + przerywniki.
- Gra A: **≈ 15–22×** (F4: 52:25 → 61:25 w 30 s) → mecz ≈ 4–6 min.
- Zegar staje przy przerywnikach (gol, faul, powtórka). Doliczony czas pokazywany jako „+N” obok zegara (B: czerwony znacznik „+1”; A: „+2”/„+3”).

### 7.2 Podpis pod wynikiem / plansze zdarzeń
- Gra A: mały napis pod tabelką wyniku: spalony, rzut wolny, rzut od bramki, aut, rzut rożny, przerwa, koniec meczu. Pojawia się ≈ 0,2 s po zdarzeniu, stoi 1,5–3 s.
- Gra B: pełnoekranowa plansza zdarzenia (faul, róg, gol) 1,0–1,6 s; **gol: przewijany pasek z hasłem gola wbudowany w tabelkę wyniku już w chwili, gdy piłka przekracza linię**, a wynik zmienia się w tabelce animacją ≈ 0,3 s.
- Belka zawodnika (strzelec, kartka, zmiana): portret + nazwisko + klub, wjazd od dołu ≈ 0,2 s, stoi przez całe ujęcie.
- Wskazówki trenera/samouczka w Grze B: mały dymek u góry z portretem trenera (np. „świetny odbiór”, „podania pomagają utrzymać piłkę”), 2–4 s, nie przerywa gry.

### 7.3 Sterowanie
- **Gra A:** wirtualny drążek po lewej (pływający) + **3 przyciski kontekstowe** po prawej: w ataku = mocne uderzenie / niskie podanie / górne podanie; w obronie = wślizg / pressing / zmiana zawodnika. Przycisk pauzy i natychmiastowej powtórki u góry.
- **Gra B:** drążek po lewej (z łukiem kierunku) + **4 przyciski kontekstowe** w romb: atak = strzał / podanie prostopadłe („w przebój”) / podanie / sprint; obrona = wybicie (odbiór) / drugi obrońca (podwojenie) / zmiana zawodnika / sprint+pressing. Ikony przycisków zmieniają się zależnie od sytuacji (np. przy piłce w polu karnym rywala: główka, wybicie). Przy SFG: drążek służy do celowania, osobny „suwak/kula” do podkrętki, przycisk strzału. W ustawieniach: sterowanie standardowe/zaawansowane, wślizg gestem, pływający drążek, pozycja i rozmiar przycisków, mini-mapa wł./wył., wizualne wskazówki (tor podania, tor strzału, wskazówki trenera), obsługa kontrolera, głośność: ogólna / efekty / muzyka / komentatorzy / stadion.
- **U nas:** drążek + 3 przyciski kontekstowe (zgodnie z ustaleniem), z opcjonalnym 4. przyciskiem „sprint” w ustawieniach.

### 7.4 Znacznik zawodnika
- Nad sterowanym: trójkąt-strzałka w kolorze drużyny + nazwisko drobną czcionką (≈ 1,5–2% wysokości kadru), pod stopami pierścień (elipsa) ≈ 1,5–2 m średnicy, z kreską kierunku.
- Gra B: zawodnik z piłką ma dodatkowo pasek wytrzymałości/mocy nad głową podczas ładowania strzału; kolega, do którego pójdzie podanie, ma podświetlony znacznik; podanie prostopadłe pokazuje strzałki „>>>” na murawie; tor strzału to cienka zielono-żółta linia od piłki do bramki.

### 7.5 Mini-mapa
- Na dole na środku, ≈ 12% szerokości × 13% wysokości kadru, półprzezroczyste ciemne tło, kropki: swoi (biali), rywale (czarni), piłka. W Grze A pod mapą etykieta stylu gry (np. „zrównoważona”). Mapa jest „pionowa” w A, „pozioma” w B.

### 7.6 Pauza / przerwa / koniec
- Pauza (B): zakładki Statystyki (xG, strzały celne, posiadanie, odbiory) / Skład (boisko z kartami, ławka podzielona na atak/pomoc/obronę, licznik zmian np. „4/5”, reset, auto-uzupełnianie) / Formacja (lista formacji z podglądem, „zastosuj”) + Wznów; ikony ustawień i wyjścia.
- Przerwa (B): sekwencja TV (pkt 1.7) → ekran pauzy ze statystykami.
- Koniec (B): sekwencja TV → napis wyniku na scenie 3D → wynik z herbami → statystyki + mapa strzałów obu drużyn → nagrody → tabela ligi z pozycją podświetloną (strzałka awans/spadek).
- Koniec (A): sekwencja TV → plansza zawodnika meczu → wywiad → ekran po meczu z ocenami.

### 7.7 Zmiany i kontuzje
- Zmiana: w Grze A ręcznie przez pauzę (przeciąganie karty); w Grze B automatyczne/ręczne. Przy przerwie w grze odtwarzane jest ujęcie zmiany (pkt 3) z belką „schodzi → wchodzi”. W trakcie gry B pokazuje u góry po prawej mini-ramkę porównania 2 zawodników z paskami kondycji (sugestia zmiany), zamykaną krzyżykiem.
- Kontuzja (A, F14): plansza kontuzji (nazwisko, minuta) → fizjo → plansza zmiany → zejście.

### 7.8 Stałe fragmenty gry
- **Rzut wolny (A: F6, B: N14):** kamera nisko za wykonawcą (≈ 1,5 m, 4–5 m za piłką), mur 4–6 zawodników, odległość do bramki w rogu ekranu (u nas w metrach), znacznik celu w bramce, łuk siły z „idealną strefą”, ocena uderzenia słownie (dobry / doskonały).
- **Rzut rożny (B: N2 0:28–0:34, N11 0:40–0:46):** plansza „róg” → kamera wysoko z narożnika (≈ 15 m, patrzy po przekątnej w pole karne) → celownik miejsca dośrodkowania na murawie + łuk siły → zawodnicy przepychają się w polu karnym → po dośrodkowaniu powrót do kamery głównej w ≈ 0,5 s. Przed rogiem krótkie zbliżenie bramkarza (B: N2 0:26).
- **Karny w meczu (B: N7 0:28–1:12):** faul w polu karnym → protesty (≈ 18 s, do pominięcia) → kamera za strzelcem na wysokości bioder, bramka w środku kadru (≈ 55% szerokości) → komunikat „dotknij miejsca w bramce” + podświetlona strefa → rozbieg (≈ 1,5 s) → strzał → kamera szeroka → cieszynka (salto) → plansza gola → wznowienie.
- **Seria karnych (A: F22):** kamera za strzelcem, na zmianę obie drużyny co ≈ 4–6 s, u dołu tabelka serii (kółka trafione/pudło).
- **Kartki:** żółta (A: F21) i **czerwona (B: N2 0:48–1:06)**: gwizdek → zbliżenie sędziego i winowajcy (rozmowa twarzą w twarz) → sędzia unosi kartkę wysoko → belka z kartką → protesty kolegów (ręce rozłożone) → zawodnik schodzi. Razem ≈ 18 s.
- **Spalony:** pkt 1.5 (wizualizacja odbarwienia za linią spalonego).

---

## 8. Lista ujęć testowych W1–W20 (porównanie obok siebie)

Każde ujęcie: nagrywamy nasz silnik w tej samej sytuacji, w kadrze 16:9 (oraz 2,18:1 dla telefonu), i porównujemy z nagraniem **lokalnie** (nagrań nie publikujemy). Ocena 1–5 w każdym kryterium. Cel: ≥ 4.

| # | Plik @ czas | Sytuacja | Co porównać |
|---|---|---|---|
| W1 | N1 `e9285c33` @ 0:12 | gra w środku boiska, kamera główna | wielkość zawodnika (9–11% wysokości), szerokość widocznego pola (≈ 40 m), kąt ≈ 20°, płaska perspektywa, jasność i pasy murawy (różnica 6–9%), znacznik i pierścień |
| W2 | N1 @ 0:44–0:50 | akcja pod polem karnym i gol | śledzenie piłki (opóźnienie 0,3–0,6 s), zatrzymanie kamery z bramką w 70–80% kadru, brak szarpnięć, dojazd kamery po golu |
| W3 | N1 @ 0:48–1:08 | pełna sekwencja gola | rytm: 2,4 s trzymania → przenikanie 0,3 s → 8–9 s cieszynki (3–4 ujęcia) → plansza 1,6 s → 2 powtórki (3,6 s + 1,8 s, zwolnienie 0,5–0,6×) → wznowienie; razem 20–22 s |
| W4 | N1 @ 1:02–1:06 | powtórka z nakładkami | nakładka odległości (m) i prędkości (km/h), zwolnienie, ruch kamery w powtórce |
| W5 | N8 `730a5678` @ 1:10–1:22 | gol z wolnego, przejście w niską kamerę | przenikanie 8 klatek, kamera 0,3–0,6 m nad murawą, bieg z rozłożonymi ramionami (kadencja ≈ 3,3 kroku/s), ślizg na kolanach, IK stóp |
| W6 | N3 `4590cddc` @ 1:02–1:14 | koniec meczu, zbliżenia twarzy w nocy | twarze (rysy, zarost, mimika), skóra (SSS, połysk), bloom jupiterów, DoF tła, ruch kamery z ręki |
| W7 | N4 `9b9d3dd6` @ 1:10–2:22 | oprawa przedmeczowa | lista i kolejność ujęć, długość ujęć 3–4 s, każde w ruchu, makro piłki/chorągiewki z DoF, zjazd z góry na koło środkowe |
| W8 | N4 @ 1:42–1:46 | szereg drużyn | różnorodność sylwetek i fryzur, proporcje 1:7–7,5, fałdy koszulek, numery, brak identycznych modeli |
| W9 | N2 `12aba5c3` @ 0:24–0:36 | rzut rożny | zbliżenie bramkarza, kamera z narożnika, celownik, przepychanki w polu karnym, powrót do kamery głównej |
| W10 | N2 @ 0:48–1:06 | czerwona kartka | zbliżenie sędziego i zawodnika twarzą w twarz, gest kartki, protesty (różne gesty, nikt nie stoi bez ruchu) |
| W11 | N7 `e65c9016` @ 0:28–1:12 | karny w meczu | protesty wokół sędziego, kamera za strzelcem (biodra, bramka 55% kadru), wybór strefy, salto po golu |
| W12 | N6 `33640fdc` @ 0:50–0:58 | zmiana | sędzia techniczny z tablicą, schodzący idzie wolno obok ławki, belka zmiany |
| W13 | N6 @ 2:30–2:58 | przerwa | kamera z góry schodząca nad zawodnikami, zbliżenia, szeroki stadion nocą, przejście do statystyk |
| W14 | N11 `e214e418` @ 1:04–1:44 | koniec — porażka | zachowanie zwycięzców i przegranych, uścisk dłoni, napis wyniku na scenie 3D |
| W15 | F3 `4dd99fb0` @ 0:14–0:28 | spalony + powtórka | odbarwienie boiska za linią spalonego, zawodnik na spalonym w kolorze, ujęcie z linii |
| W16 | F4 `7f1e1294` @ 1:04–1:30 | gol w deszczu | krople na obiektywie, mokra murawa, powtórka zza słupka, siatka wybrzuszona, zmiana po golu |
| W17 | F9 `663d175d` @ 0:30–0:56 | dzień, cień dachu | ostra granica cienia dachu na murawie (≈ 1/3 boiska), ostre cienie zawodników, ekspozycja w cieniu i w słońcu |
| W18 | F14 `1d7b3f78` @ 0:00–0:27 | kontuzja | siadanie, gest kolegi, fizjo, plansze, zejście z pomocą |
| W19 | N14 `21d2038a` @ 0:06–0:56 | rzut wolny (trening) | kamera za wykonawcą, mur, łuk lotu z podkrętką 1–3 m, wskaźnik celu, ocena uderzenia |
| W20 | N3 `4590cddc` @ 0:44–0:56 + F22 `f34de526` | publiczność z bliska / seria karnych | gęstość i różnorodność kibiców, ≥ 50% reaguje po akcji, brak synchronizacji; tabela serii karnych |

---

## 9. Co sprawia, że to wygląda „żywo” — 10 czynników (od najważniejszego)

1. **Kamera TV z długim obiektywem i płynnym, lekko opóźnionym śledzeniem** (pion. FOV ≈ 7–9°, nachylenie ≈ 20°, wygładzanie ≈ 0,35 s). Płaska telewizyjna perspektywa to połowa wrażenia „to jest transmisja”.
2. **Ruch z ciężarem**: kroki z przenoszeniem masy, hamowanie przed zwrotem, wykrok po strzale, zero ślizgania stóp, blend bez skoków.
3. **Montaż jak w TV**: cięcia co 2–4 s w przerywnikach, każde ujęcie w ruchu (z ręki / dolly / kran), stały rytm gol → cieszynka → plansza → 2 powtórki → wznowienie w ≈ 20 s.
4. **Dwa profile obrazu**: czytelny, jasny kadr główny bez DoF oraz „kinowe” zbliżenia z DoF, bloomem jupiterów i głęboką czernią.
5. **Twarze i skóra w zbliżeniach**: indywidualne rysy, zarost, mimika, miękkie cieniowanie z podpowierzchniowym rozpraszaniem (SSS). Zero kanciastych konturów.
6. **Miękkie stroje**: fałdy, luźne spodenki, ostre numery i nazwiska, matowy materiał.
7. **Nikt nie stoi bez ruchu**: zawodnicy na boisku, rezerwowi, sztab, sędziowie i kibice zawsze się trochę ruszają, niezsynchronizowani ze sobą.
8. **Pełne, reagujące trybuny i żywe bandy LED** (komunikat gola, przewijanie treści, reakcja ≥ 50% kibiców po golu).
9. **Murawa i bramka w detalu**: pasy koszenia o subtelnym kontraście, źdźbła w makro, siatka reagująca na piłkę, chorągiewka na wietrze, cień kontaktowy pod stopami.
10. **Informacja w czasie rzeczywistym zszyta z obrazem**: zdarzenie pokazane w tabelce/planszy w < 0,3 s, nakładki w powtórce (prędkość, odległość), belki zawodnika przy cięciu — wszystko po polsku, w naszym stylu.

---

### Uwagi końcowe
- Wartości w tym dokumencie to **pomiary szacunkowe z zapisu ekranu 1280×588** (kompresja wideo, ±20–30%). Przy strojeniu trzymamy się kierunku i proporcji, a dokładne liczby dobieramy na ujęciach W1–W20 obok siebie.
- Nie przenosimy żadnych elementów graficznych, logo, nazw rozgrywek, sponsorów, haseł z band ani układu kart. Wszystkie plansze, belki i napisy są nasze, po polsku.
- Materiał źródłowy i klatki są lokalne (`/root/.claude/uploads/…`, `scratchpad/filmy_analiza/`). Nie commitujemy ich i nie publikujemy.
