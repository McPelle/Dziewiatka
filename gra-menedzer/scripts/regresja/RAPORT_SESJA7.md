# Raport sesji 7: oprawa transmisji, stadion i roczna aktualizacja świata

> **PUNKT NADRZĘDNY (decyzja gracza 22.12.2026, ponad wszystkim innym w tym obszarze)**
>
> **1. Oprawy 1:1 jak w rzeczywistości.** Dotyczy wszystkich rozgrywek i wszystkich etapów:
> - ligi od PKO BP Ekstraklasy do klasy C;
> - STS Puchar Polski (każda runda), puchary wojewódzkie (ZPN) i podokręgowe, STS Superpuchar i superpuchary ZPN;
> - Liga Mistrzów, Liga Europy i Liga Konferencji: od I rundy eliminacji, przez play-off i fazę ligową, po finał; Superpuchar UEFA;
> - wszystkie rozgrywki reprezentacji: eliminacje, MŚ, EURO, turnieje konfederacji, Liga Narodów, mecze towarzyskie.
>
> **2. Wszystko prawdziwe, nic zmyślonego.** Nazwy, fazy, kluby, herby, kadry, numery, trenerzy, sędziowie, przepisy, to, co i kiedy pokazuje realizacja: każda informacja z oficjalnego źródła. Brak źródła to luka w raporcie, nigdy wymysł.
>
> **3. Jakość 4K.** Źródła grafik do 4096 px, ostry tekst. Słabsze telefony tylko automatycznie obniżają jakość.
>
> **4. Herb na grafice transmisji zawsze bez tła** (`ui/transmisja/HerbTV`, tester sekcja 204).
>
> **Granica.** Nie kopiujemy pakietów graficznych ani logo nadawców i organizatorów: to cudza własność, a WSPOLNE_ZASADY i zlecenie sesji to wykluczają. Gracz dopuścił kopiowanie, więc rozstrzygnięcie należy do głównego wątku. Odwzorowujemy realia: elementy, kolejność, położenie, dane i barwy rozgrywek.


Gałąź `claude/sesja7-oprawa`, baza: `claude/sesja4-baza` (= `sesja6-baza` + plany).

## #74 Oprawa TV wszystkich rozgrywek
**Audyt.** Komplet grafik już był:
- `engine/realizmMeczu/oprawaTV` (profil realizacji) i `ui/realizm/oprawaTV`: składy, rezerwowi, sędziowie, gol, kartka, zmiana, VAR, tablica sędziego technicznego, doliczony czas, stinger, statystyki;
- `ui/realizm/OprawaTV.tsx`: belka wyniku, plansza wyniku;
- `ui/transmisja/kadry`: skórki turniejów kadr.

Działa we wszystkich rozgrywkach, od klasy B po finał LM i MŚ. Nie robiłem drugiej wersji tych rzeczy.

**Luki z PLAN_MECZ3D**, które uzupełniłem:
- napisy sytuacji pod belką (SPALONY, RZUT WOLNY, AUT, RZUT OD BRAMKI, RZUT ROŻNY, PRZERWA, KONIEC MECZU, DOGRYWKA, RZUTY KARNE);
- plansza kontuzji;
- ostrzeżenie po pierwszej żółtej kartce (IFAB, Przepis 12);
- belka strzału;
- plansza zawodnika meczu;
- jeden katalog plansz z wariantem pełna / prosta / brak dla każdych rozgrywek (`engine/realizmMeczu/planszeTV`).

**API dla sesji 4:** `pokazPlansze(typ, dane)` i `schowajPlansze(id)` w `ui/transmisja/plansze/kolejka.ts`. Opis jest w README modułu. Warstwę montuje jedna linia w `MeczNaZywo.tsx`.

**Zrzuty:** `zrzuty_sesja7/plansze_<rozgrywki>.jpg`, 23 rozgrywki: ligi od Ekstraklasy do klasy B, STS PP 1/16 i finał, Superpuchar, PP ZPN, LM (eliminacje, faza ligowa, finał), LE, LK play-off, Superpuchar UEFA, 5 meczów kadr, sparing. Każdy zrzut obejrzałem.

## #75 Stadion
- **KROK 0, „clean stadium” UEFA:** zasady i adresy są w `engine/reklamyStadionu/README.md`.
  - Regulamin LM 2026/27, art. 73.01: obowiązuje od rundy play-off.
  - Ten sam regulamin, art. 74: system LED w każdym meczu, ciągły, min. 246 m × 90 cm.
  - Regulamin LE 2026/27, art. 72.01 i 73.04: LED min. 80 cm.
  - **Poprawka:** gra robiła LM jak LE (czysty stadion dopiero od fazy ligowej). Teraz play-off LM jest „czysty”. W meczach UEFA bandy są zawsze LED.
- **Bandy LED** (`engine/reklamyStadionu/ledTresc.ts`):
  - rotacja z umów sponsorów (systemu sponsorów gry): czas ekspozycji zależy od wartości umowy, 4–12 s;
  - po golu gospodarzy „GOL! NAZWISKO” w barwach klubu;
  - na stadionie „czystym” napis w barwach rozgrywek.
  - Hak w `Mecz3D.tsx` to jedna linia (treść napisu gola). W `stadion3d.ts`: czasy rotacji i mieszczenie się nazwiska.
- **Zrzuty:** `zrzuty_sesja7/led_<id>.jpg`, 12 scen od Ekstraklasy do klasy B, plus LM, PP od 1/4 i kadra. Górna połowa to ujęcie TV, dolna to zbliżenie na bandy po golu. Scena „kadra” używa stadionu klubu (Lecha) z meczem kadry, więc na LED jest nazwisko zawodnika tego klubu: to ograniczenie podglądu, nie gry.

## P119 + #78: roczna aktualizacja świata
- **Moduł** `engine/aktualizacjaSwiata/rocznik` (README obok):
  - paczki zmian, w których każda zmiana ma źródło (organ i adres);
  - raport zmian;
  - wiadomość dla gracza tylko o rzeczywistych zmianach;
  - pominięcia z powodem: klub gracza, świat poszedł inną drogą, brak źródła.
- **Jedna funkcja** działa w nowej grze (`swiat.ts`) i przy wczytaniu zapisu (`zapis.ts`, krok migracji). Każdy z tych plików ma jeden hak.
- **Paczka 1 (stan na 22.12.2026) nie ma żadnych zmian**, bo nie ma oficjalnych źródeł. Szczegóły w lukach.

## Etap 4: audyt realiów oprawy (punkt nadrzędny), stan
Tabela źródeł jest w `engine/realizmMeczu/README.md`, sekcja „KROK 0: źródła realiów oprawy TV”.

**Poprawione:**
- LM, runda play-off: pakiet organizatora UEFA (Regulamin LM 2026/27, art. 71 i 86.16);
- 2. Liga: u nadawcy 5 meczów kolejki zamiast wszystkich (TVP, HDTVPolska 24.07.2026).

**Potwierdzone bez zmian:**
- Ekstraklasa: CANAL+, centralny VAR PZPN;
- 1. Liga: każdy mecz u nadawcy;
- STS PP i STS Superpuchar: TVP;
- LE i LK: eliminacje i play-off u gospodarza, pakiet UEFA od fazy ligowej;
- kadry w Europie (także mecze towarzyskie do 06.2028): produkcja UEFA;
- MŚ 2026: FIFA/HBS.

**Bez źródła (reguły bez zmian, luka):**
- 3. Liga;
- IV liga poza Małopolskim ZPN;
- klasa okręgowa i niżej;
- finały PP na szczeblu ZPN;
- VAR w 1. Lidze i od której rundy STS PP;
- zegar MM:SS na ekranie;
- realizacja PNA;
- „clean stadium” w play-off LE i LK.

**Następny krok audytu:** zrzuty prawdziwych transmisji nie są w repo i nie da się ich legalnie użyć jako źródła grafiki. Układ elementów (co, gdzie, kiedy) trzeba potwierdzać w opisach i regulaminach. Lista pozycji do sprawdzenia jest powyżej.

## Luki: nie zrobione z braku źródła albo do decyzji
- **Listwy LED na balustradach trybun (ribbon):** nie znalazłem źródła, że ma je jakikolwiek polski stadion, więc gra ich nie rysuje. Znalezione źródła opisują inne instalacje:
  - PGE Narodowy: 4 ekrany centralne pod dachem, umowa z OPTARGET (pgenarodowy.pl);
  - Gdańsk: logotypy LED na fasadzie, 8 × 35 m (en.wikipedia.org/wiki/Gdańsk_Stadium);
  - Legia: oświetlenie trybun i podświetlenie obiektu (legia.net/stadion).
1. **Transfery zimowe 2026/27:** okno lig zawodowych otwiera się 1.02.2027, więc nie ma jeszcze oficjalnych potwierdzeń.
2. **Sezon 2027/28:**
   - skład lig (awanse i spadki) rozstrzygnie się w maju i czerwcu 2027;
   - brak nazw lig i sponsorów tytularnych, IFAB Laws 2027/28, regulaminów UEFA 2027/28 i uchwał PZPN 2027/28.
3. **Liga Konferencji UEFA:** regulaminu 2026/27 nie udało się odczytać (documents.uefa.com: 404). W grze jest jak w LE.
4. **Liga Europy, runda play-off:** art. 72.01 mówi o „UEFA Europa League matches” i nie wynika z niego jednoznacznie, czy obejmuje play-off. W grze „czysty” stadion jest od fazy ligowej.
5. **Konflikt z wcześniejszą pracą, do decyzji głównego wątku:**
   - zlecenie sesji 7 mówi „bez prawdziwych logo”;
   - tymczasem belki i stingery używają emblematów z `assets/ligi/` (np. `ligamistrzow.png`, `ekstraklasa.png`) i logo edycji turniejów kadr. To decyzja wcześniejszych łatek;
   - niczego nie podmieniłem. Gdyby trzeba było zamienić je na własne znaki, zrobię to w jednym miejscu (`LogoOprawy`), jeśli tak zdecydujecie.
6. **Telebim:** dziś pokazuje drużyny, wynik i minutę. Animacja gola i powtórki na telebimie nie została zrobiona w tej sesji.
7. **Bandy w 4K (zrobione):** atlas marek przegenerowany w 1024×128 px na tablicę (4096×2560); pas LED to 1024×128 px na planszę w siatce 4×2 (tekstura 4096×256) z przewijaniem w shaderze; bandy drukowane i napis gola też 1024×128. Kanciaste domki otoczenia na zrzutach niższych lig to obszar sceny i otoczenia (sesja 4, otoczenie OSM), nie band; zgłaszam je, bo zasada mówi „zero kanciastych kształtów”.
8. **Liczby strzałów zawodnika** do belki strzału podaje scena 3D (sesja 4). Silnik meczu nie liczy strzałów na zawodnika, a ja ich nie wymyślam.

## Decyzje gracza w trakcie sesji (do WSPOLNE_ZASADY — prośba do głównego wątku)
- **Herb na grafice transmisji zawsze bez tła.** Wdrożone w kodzie: `ui/transmisja/HerbTV`, sekcja 204 testera.
- **Zasada nadrzędna: oprawa każdych rozgrywek zgodna z realiami 1:1** (od Ekstraklasy do klasy C, wszystkie puchary, UEFA z eliminacjami, kadry z towarzyskimi). Odwzorowujemy realia: co, kiedy, gdzie, jakie dane i oznaczenia. Nie kopiujemy grafiki ani logo nadawców (README `ui/transmisja/plansze`).
- **Do sprawdzenia przy tej zasadzie:** badanie realiów realizacji z wcześniejszej łatki (`oprawa_tv/spec.md`) było w scratchpadzie, a nie w repo. Źródła warto przenieść do README `oprawaTV` (KROK 0). Kolejny krok to porównanie każdego profilu ze źródłem dla każdych rozgrywek z osobna.

- **Nic zmyślonego w oprawie (punkt nadrzędny).** Gracz dopuścił też kopiowanie grafiki nadawców. Tego nie zrobiłem: pakiety graficzne i logo nadawców i organizatorów to cudza własność, a WSPOLNE_ZASADY i zlecenie sesji to wykluczają. Do rozstrzygnięcia w głównym wątku. Realia (dane, elementy, kolejność, położenie, barwy rozgrywek) są odwzorowywane.

## Etap 5 (#75): trybuny 4K, krzesełka i dach (23.12)
- **Krzesełka:** osobne modele 3D (kubełek: siedzisko, oparcie odchylone, boczki, stalowa noga) jako `InstancedMesh` w kolorach sektorów (ten sam wzór co dawniej pasy stopni).
  - LOD w kawałkach ~30 m (`THREE.LOD`): do 22 m pełny model (~70 trójkątów), do 50 m dwie płaszczyzny, dalej samo oparcie.
  - Stopnie i podstopnice są teraz betonowe (tekstura betonu z góry w shaderze `matTryb`, atrybut `rodzaj` z `Geo`).
  - Tryb lekki (telefony): bez krzesełek 3D, stopnie w kolorach sektorów jak dotąd.
- **Przejścia promieniste** co 28 miejsc, szerokość 1,2 m, ze stopniem pośrednim w każdym rzędzie, poręcz środkowa na słupkach.
  - Źródło wymiarów: Guide to Safety at Sports Grounds („Green Guide”, SGSA, wyd. 6, 2018): najwyżej 28 miejsc w rzędzie z przejściami po obu stronach, miejsce ≥ 460 mm (zalecane 500), rząd ≥ 700 mm. W grze: miejsce 0,55 m, rząd 0,8 m.
- **Vomitoria** (dolny poziom ≥ 12 rzędów, co drugi blok): otwór ~2 m z ciemnym wnętrzem, płyta na górze, barierki.
- **Loże:** szprosy przeszkleń co 2,5 m; poręcz na balustradzie poziomu górnego.
- **Dach:** kratownice wspornikowe przy każdym słupie (pas górny, dolny i krzyżulce), płatwie co ~4 m. Spód dachu jest jasny (światło odbite od murawy i trybun w shaderze), wcześniej był prawie czarny.
- **Pojemność:** przejścia i vomitoria zabierają miejsca, więc plan rzędów liczy miejsca bez nich (`miejscPlan`).
  - Kontrola `scripts/stadiony-dane/pojemnosc3d.ts`: kluby ≥ 3000 miejsc: 666 z 666 w normie ±10% (przed zmianą też 666). Kluby ≥ 150: 4817 z 4939 (przed zmianą 4800).
- **Koszt** (harness `banery-tv`, Ekstraklasa, renderer.info, trójkąty w klatce): kamera TV 324 tys. przed, 465 tys. po; krzesełka z tego 62 tys. Najbliższe ujęcie z boiska: 335 tys. przed, 379 tys. po.
- **Zrzuty:** `zrzuty_sesja7/trybuny_<id>_<ujęcie>_{przed,po}.jpg` (ujęcia tv, szeroko, trybuna, trybunaBlisko, dach; 1600×734) i `porownanie_trybuny_ekstraklasa_<ujęcie>.jpg` (przed u góry, po u dołu). W 3. i 4. Lidze klub różni się między przebiegami (losowy świat), więc porównania tylko dla Ekstraklasy.
- **Murawa:** źródła 4K przywrócone (darń 2048², gleba 1024²) po decyzji gracza, że rozmiar gry nie ogranicza jakości.
- **Audyt 3D** (`scripts/audyt3d/tester.ts`, pełny i skrót) wykrył dwa przenikania w pasie bezpieczeństwa, oba poprawione:
  - przejście w wierzchołku narożnika (promień frontu 0,8 m): prosta bryła przecinała łuk; przejścia zaczynają się od promienia 6 m, nakładka 10 cm za krawędzią stopnia;
  - flaga na drzewcu kibica z pierwszego rzędu młyna powiewała nad pasem (San Siro, wieczór, śnieg). Wyszło po zmianie trybun, bo przesunęło się losowanie młyna; drzewca są teraz losowane od drugiego rzędu.
- **Ławki rezerwowych** (`ui/three/lawkaRezerwowych3d.ts`, od 5. ligi w górę; niżej zostaje wiata z Blendera): wiata z poliwęglanu na stalowych żebrach (dach wspornikowy, bez słupów od boiska), przeszklone boki, podest, 9 foteli sportowych w barwach klubu dokładnie w miejscach rezerwowych z Mecz3D (materiał „krzeslo”: w meczu Mecz3D chowa je i stawia swoje siedziska). Pas sponsora ławki trafia na tylną ścianę.
  - Stanowisko sędziego technicznego (stolik i krzesło) między ławkami w Ekstraklasie, 1. i 2. Lidze.
  - Źródło: UEFA Stadium Infrastructure Regulations (od 1.06.2025), art. 8.01 i 8.04 (https://documents.uefa.com/r/PxVtjcYr9Ntgwd0wYgq2xw/qUg6tKO~koDuCKMAf~2k4w).
  - **Rozbieżność do decyzji (Mecz3D, sesja 4):** art. 8.01 wymaga co najmniej 20 zadaszonych miejsc na ławkę i ustawienia co najmniej 4 m od linii bocznej. W grze rezerwowi siedzą 2,66 m od linii, 9 miejsc. Wiaty nie przesuwam sam, bo musi się zgadzać z siedziskami z Mecz3D.
- Harness `banery-tv` wczytuje teraz modele z Blendera jak gra (maszty, domy, detale). Stąd wyższe liczby trójkątów na zrzutach niższych lig (otoczenie), np. 3. Liga 628 tys.
- Nie zrobione w tym etapie: maszty (zostają z Blendera), otoczenie bez brył, trawa z głębią, ekran startowy.

### Trybuny, część 2 (stan roboczy, nie zgłoszony do oceny)
- Zacienienie wypalone w kolorach wierzchołków: tył stopnia przy podstopnicy i dół podstopnicy (cień kontaktowy rzędu), głębsze rzędy pod dachem (do ~50% jasności), dolny poziom pod nawisem górnego. Krzesełka dostają ten sam mnożnik.
- Pasy na noskach stopni w przejściach (żółte, kontrastowe — Green Guide). Vomitoria: obramowanie, wnęka ciemniejąca w głąb, oprawa świetlna w stropie, skrzydła bramy; płyta na górze w kolorze betonu (nie jasna plama z kamery TV).
- Okładzina z paneli (shader, rodzaj 3) na ścianach tylnych, balustradach poziomów i domknięciu pod dachem.
- Krzesełka także w trybie lekkim (iPhone ma go domyślnie): jeden poziom, samo oparcie (2 trójkąty na miejsce). Bufory instancji wspólne dla poziomów LOD.
- Pomiar `scripts/studio-meczu/plynnosc.mjs` (profil iPhone: procesor 4× wolniej, SwiftShader, tryb lekki, jakość 0):
  - wersja bazowa 39c770f60: wątek JS 94 ms na klatkę, 651 tys. trójkątów (stadion 299 tys.);
  - po zmianach: wątek JS 96–101 ms, 845 tys. trójkątów (stadion 427 tys.);
  - procesor praktycznie bez zmian, trójkątów ok. +30%.
  - Profil Android (procesor 6× wolniej) nie wczytał meczu w 180 s, ani przed, ani po. fps prawdziwych telefonów (GPU) nie da się zmierzyć w kontenerze.
- **Światła pod dachem:** rząd pojedynczych naświetlaczy co ~3,4 m na każdym zadaszonym boku (wcześniej 9 brył na dwóch bokach). Osobna siatka na bok, więc chowa się z dachem swojej trybuny. Znaczniki głowic co drugi naświetlacz w prawdziwych położeniach.
  - **Błąd naprawiony:** `oswietlenieTV` brało położenie listwy świateł zamkniętej misy jako (0, 0, 0) i odrzucało je filtrem y > 6. Stadiony z dachem (np. Lech) nie miały więc w nocy jupiterów ani poświaty. Teraz jupitery i poświata działają; potwierdzone w prawdziwym meczu (`scripts/banery-tv/mecz7.mjs`).
- **Nowe narzędzie** `scripts/banery-tv/mecz7.mjs`: zrzuty z prawdziwego meczu (Szybki mecz, światło TV, ACES, kibice), godzina i data z ustawień studia, ujęcia jak w harnessie.
  - Uwaga dla sesji 4: o 20:45 w listopadzie obraz meczu nadal wygląda jak zmierzch (jasny spód dachu). Stadion dostaje `noc` z ustawień meczu, a nie z godziny studia, więc jarzenie lamp na masztach i pod dachem zależy od `ust.noc`.
- Porównanie z wzorcem Gra B (N2, N4, N7): wzorzec nadal wyraźnie lepszy. Brakuje nocnej kolorystyki (ACES), głębi i kontrastu, listew LED na balustradach i świateł pod krawędzią dachu. Ujęcia z harnessu `banery-tv` nie mają oświetlenia TV z gry, więc porównanie trzeba robić w prawdziwym potoku Mecz3D. Do tego czasu nie zgłaszam trybun do oceny.

## Murawa w obrazie TV (wzorzec Gra B N1 @0:48, N2 @0:24)
- Pomiar (luminancja Rec.709, nasycenie HSV, kontrast pasów wzdłuż osi pasów; skrypt w notatkach sesji), prawdziwy mecz `scripts/banery-tv/mecz7.mjs`, 20.06 13:00, słońce:
  - wzorzec: L 0,50–0,51, nasycenie 0,68–0,70, pasy 8,7–11,0%;
  - przed zmianą: L 0,247, nasycenie 0,918, pasy 24,6%, średni kolor RGB 7/84/9 (ciemna darń, w ACES znikał czerwony i niebieski);
  - po zmianie: L 0,458, nasycenie 0,762, pasy 10,3%.
- Zmiany w `ui/three/zasoby/murawa.ts`:
  - kolory darni wszystkich szczebli jaśniejsze i cieplejsze;
  - połysk pasów o połowę słabszy, bo w obrazie TV ACES go wzmacnia;
  - ziarno darni w skali ok. 0,5 m (drobna plamistość jak we wzorcu).
- Mecz o 15:30 we wrześniu na Lechu: płyta prawie w całości w cieniu dachu (L 0,14). To sprawa oświetlenia i ekspozycji (sesja 4), nie materiału.

## Testy
- Parytet `scripts/parytet-trybow/tester.ts`, sekcje 200, 201, 202, 203, 210, 211, 215. Wszystkie zielone.
- Pełny przebieg testera parytetu (sekcje 1–77 i 200–215): 1267 sprawdzeń, 0 błędów, EXIT 0. Tester oprawy `scripts/oprawa-tv`: 790 sprawdzeń, 0 błędów. Tester band `scripts/banery-tv`: 1915 sprawdzeń, 0 błędów.
- Etap 5 (trybuny): pełny przebieg parytetu po zmianie: wszystko zielone poza sekcją 57 (audyt 3D, dwa przenikania opisane wyżej). Po poprawkach sekcja 57 zielona, pełny audyt 3D (142 sceny) bez wykryć. Tester band: 1919 sprawdzeń, 0 błędów (liczba zależy od losowego świata: 1899–1919).
- `npx tsc --noEmit -p .` bez błędów. `npx esbuild scripts/parytet-trybow/tester.ts` bez błędów.

Zgodność z WSPOLNE_ZASADY: OK / odstępstwa: brak (hak w `Mecz3D.tsx`, sesja 4, i w `zapis.ts`/`swiat.ts`, sesje 1–2: każdy jedna linia, opisany w commicie; prawdziwe emblematy lig — konflikt zgłoszony w punkcie 5, nie rozstrzygnięty samodzielnie).

## Oprawa meczów juniorów (kariera zawodnika) — luka zamknięta

- Było: mecz juniorów w karierze zawodnika dostawał oprawę seniorskiej ligi klubu (np. belka i VAR Ekstraklasy).
- Jest: `MeczLive.juniorzy` (liga, poziom, puchar) ustawiane w `startMeczuZawodnika`; `oprawaJuniorow()` w `oprawaRozgrywek`:
  - CLJ U-17/U-19 → stream związku, organizator PZPN, belka „CLJ U-xx” (Regulamin CLJ U-17 art. 24 ust. 1 i 7, U-19 art. 24 ust. 7 — prawa medialne przy PZPN);
  - liga makroregionalna → stream klubu; ligi wojewódzkie/okręgowe → nagranie telefonem; kategoria z nazwy (A1 → U-19, B1 → U-17);
  - bez VAR i sędziego technicznego, bez wymogu młodzieżowca; czas gry 2 × 45 (U-17 art. 1 ust. 3).
- Luka: dostępne regulaminy CLJ pochodzą z lat 2017–2019; przy nowszej wersji sprawdzić art. 24.
- Testy: parytet sekcja 216 (4/4), oprawa TV 788/0, tsc czysty.

## Ubiór stadionu wg rozgrywek na nowej ścieżce MeczGrany3D

- Było: MeczGrany3D (sesja 4) budował sam stadion — bez reklam z umów i czystego stadionu UEFA, bez rodzaju tablicy ze szczebla, bez oprawy rozgrywek i planszy LED rozgrywek (wszystko to było tylko w starym Mecz3D).
- Jest: `src/ui/three/ubiorStadionuMeczu.ts` — `przygotujUbiorStadionu(s, m)` → `zaloz(scena, stad)` → `klatka(…)`; te same źródła co Mecz3D (engine/reklamyStadionu, engine/oprawaStadionu, realizmMeczu, engine/pilki). Hak w MeczGrany3D: 3 linie (STADION_API.md), do wpięcia przez sesję 4.
- Sprawdzone na próbnym scaleniu z `claude/sesja4-mecz` (738cc937b), harness `scripts/mecz3d/zrzuty.mjs`, profil iPhone 17 Pro Max: liga — LED „PKO BP EKSTRAKLASA · 1. KOLEJKA”; LM faza ligowa — LED w barwach LM, plan: czysty stadion, flagi UEFA/RESPECT, owijki; finał PP — owijki czół trybun z logo, postument z trofeum. Zrzuty `zrzuty_sesja7/ubior_meczgrany_*.jpg`. Błędy konsoli: 0.
- Luka: koło środkowe pokazuje się tylko przy wyjściu drużyn — MeczGrany3D nie ma jeszcze wyjścia (podaje `wyjscie = 0`).

## Potok aktualizacji świata: transfery w sezonie i sezon 2027/28 (G7.10)

- Było: zmiana z `odSezonu` (np. nazwa ligi od 2027/28) była pomijana, a numer paczki i tak się zapisywał — gdy gra dochodziła do 2027/28, zmiana już nigdy nie wchodziła. Transfer z prawdziwą datą (np. zimowy, potwierdzony w oknie 1–25 II) wchodził w nowej grze od razu, w lecie.
- Jest: zmiany czekające na sezon albo dzień leżą w `aktualizacjaSwiata.oczekujace` i wchodzą przy wczytaniu zapisu, w haku tygodnia i na przełomie sezonu (`zmianySwiataNaDzis`, 2 haki w `sezon.ts`). Raport ma listę `odlozone`. Gracz dostaje wiadomość, gdy zmiana wejdzie.
- Dane: stan 23.12.2026 bez zmian — okno zimowe lig zawodowych otwiera się 1.02.2027 (uchwała PZPN VIII/124), oficjalnych potwierdzeń transferów zimowych jeszcze nie ma; skład i przepisy 2027/28 nieopublikowane (luki paczki 1).
- Testy: parytet 215 — transfer w dniu potwierdzenia (dzień wcześniej jeszcze w starym klubie), nazwa ligi od nowego sezonu, oba tryby kariery.

## Murawa skalibrowana na nowej ścieżce MeczGrany3D (metoda sesji 4)

Pomiar: harness sesji 4 `scripts/mecz3d/zrzuty.mjs` (ujęcie W1, iPhone 17 Pro Max), mediana zielonych pikseli w pasie 30–55% × 20–70%; wzorzec z klatek Gra B.

| | L | nasycenie | RGB | pasy |
|---|---|---|---|---|
| N5 (dzień, wzorzec) | 0,50–0,51 | 0,68–0,70 | 88/149/47 | 6–9% |
| dzień — było (b8b07d340) | 0,733 | 0,380 | 164/200/124 | 4,7% |
| **dzień — jest** | **0,520** | **0,649** | 87/154/54 | **6,9%** |
| N4 (noc, wzorzec) | ≈0,52 | ≈0,65 | 94/156/51 | — |
| noc — było | 0,712 | 0,538 | — | — |
| **noc — jest** | **0,494** | 0,842 | 73/152/24 | 8,5% |

- Zmiana: albedo darni 9 poziomów (poziom 1 `#2d660a`, niebieski prawie zerowy — w dzień dokłada go światło nieba), połysk pasów ×0,78 starych wartości; jupitery `0xfff1e7` ≈ 5800 K (UEFA Stadium Lighting Guide 2023: temperatura barwowa 4200–6200 K; było ciepłe `0xfff3d6`).
- Luka (noc): nasycenie 0,84 wobec ≈0,65. Albedo tego nie rozwiąże bez psucia dnia (próby: niebieski 0x04 / 0x16 / 0x20 → dzień 0,67 / 0,61 / 0,56, noc 0,90 / 0,79 / 0,72) — nocą brak neutralnego światła wypełniającego (hemi ×0,1 w MeczGrany3D); przekazane sesji 4 (właściciel światła).
- Stara ścieżka Mecz3D (zapas po błędzie WebGL) będzie ciemniejsza — kalibracja wyłącznie na nowej ścieżce, zgodnie z poleceniem.
- Zrzuty: `zrzuty_sesja7/murawa_meczgrany_dzien_wzorzec_bylo_jest.jpg`, `…_noc_wzorzec_bylo_jest.jpg`. Audyt 3D (skrót) OK.

## Otoczenie boiska (G7.19, cz. 1): sprzęt realizacji TV przy boisku

- Było: pas za bramkami pusty (w N10/N11 — kamery na statywach, skrzynie, kable).
- Jest: `src/ui/three/sprzetRealizacji3d.ts` (plan + 3 scalone siatki), wpięty w ubiór stadionu (`ubiorStadionuMeczu.ts`), więc działa na MeczGrany3D. Liczba kamer ze szczebla (realizmMeczu: TV 18, region 8, stream 3, kibic 1):
  - TV: dwie strefy za KAŻDĄ bramką (UEFA, Regulamin LM 2025/26, zał. E, E.2.4; strefa od linii 5 m ku chorągiewce — wymiary z E.2.4 regulaminu WEC 2026/27), 3 m za linią (SIR art. 5), kamera przy linii środkowej po stronie kamery głównej ≥ 3 m od pola (E.2.2);
  - region: jedna strefa za każdą bramką; stream: kamera na rusztowaniu przy linii środkowej; kibic: nic na stałe.
- Źródła potwierdzone z indeksu wyszukiwarki documents.uefa.com (strony zwracają 404 przy pobraniu — nie obchodzone).
- Ludzie (operatorzy, fotoreporterzy) — API sesji 5. Zrzuty: `zrzuty_sesja7/sprzet_realizacji_*.jpg`.

## Trybuny: mozaika krzesełek per krzesełko (kanciastość)

- Było: wzór „mozaika” losował kolor blokami 1 sektor × 3 rzędy — na ekranie prostokątne łaty bieli i granatu (kanciastość; `zrzuty_sesja7/mozaika_krzeselek_bylo.jpg`).
- Jest: każde krzesełko losuje kolor osobno z palety obiektu (proporcje bez zmian), jak w prawdziwych mozaikach krzesełek; stopnie bez numeru krzesełka — jak dotąd. `mozaika_krzeselek_jest.jpg`. Audyt 3D (skrót) OK.
- Luka: paleta krzesełek części stadionów oznaczona „(?)” w `src/data/ksztaltyStadionow.ts` (np. Enea Stadion) — niepotwierdzona w źródłach.

## KONTROLA G7.1–G7.18 na prawdziwym potoku (mecz na żywo z MeczGrany3D, próbne scalenie z 738cc937b)

Arkusz: `zrzuty_sesja7/kontrola_G7_wzorzec_vs_gra.jpg` (lewa — klatki Gra B N, prawa — gra w tej samej sytuacji).
- Działa: plansze przedmeczowe, bandy LED rozgrywek, tablica, czysty stadion UEFA (ubiór stadionu), sprzęt TV za bramkami, murawa dzień 0,52/0,65 (N5 0,50/0,69), mozaika krzesełek bez łat, słaby Android: gra w ≤ 15 s od startu, 0 błędów konsoli.
- Wykryte i naprawione: plansza „GOL!” nie była nigdy wywoływana (7b2ce4b0f); plansze w trakcie meczu montowane w starym kontenerze — poza kadrem nowej sceny (top −406 px) — hak przekazany sesji 4, na próbie widoczne GOL!/SPALONY/RZUT ROŻNY.
- Gorzej niż N (nie zgłaszam do akceptacji): noc — nasycenie murawy 0,84 wobec 0,65 (światło, sesja 4); trybuny jaśniejsze i rzadsze niż tłum N (tłum — sesja 5); pas za bramką bez ludzi (sesja 5); zrzuty SwiftShadera schodzą do „jakości minimalnej” (postacie mniej szczegółowe — regulator sesji 4, nie miara telefonu).

## Pasy koszenia na nowej scenie (po kalibracji światła sesji 4, 54d3757b0)

- Było: dzień pasy 7,0% (N1/N5 8,7–11%), noc 9,1%; L dzień 0,51 / nasycenie 0,73, noc 0,48 / 0,65 (N4 0,65 — trafione).
- Jest: połysk pasów ×1,36 (poziom 1: 0,19), nocny mnożnik połysku zdjęty (światło nocne sesji 4 daje kontrast sam): dzień 9,5%, noc 9,4%; L dzień 0,52, noc 0,48. Połysk zależy od kąta kamery (shader połysku murawy).
- Zrzut: `zrzuty_sesja7/pasy_koszenia_N5_N4_vs_gra.jpg` (lewo N5/N4, prawo gra W1 dzień/noc). Audyt 3D OK.

## Trybuny: puste białe krzesełka bez jasnych kropek (uwaga sesji 4)

- Było: białe plastikowe siedziska pustych miejsc górnego pierścienia świeciły w zbliżeniu po golu i powtórce zza bramki.
- Jest: luminancja liniowa krzesełka najwyżej 0,32 (jasna szarość plastiku w cieniu konstrukcji), górny poziom pod dachem ×0,8; ciemne i nasycone kolory bez zmian. `zrzuty_sesja7/krzeselka_biale_bylo_jest.jpg` (góra — było, dół — jest). Audyt 3D OK.

## Baner „GOL!” i plansze zdarzeń jak N8 (zwrot 1. podejścia)

- Było (7b2ce4b0f, zwrot): pas na środku kadru nad grą, ucięty z lewej („L!”), nieproporcjonalny.
- Jest: pas na pełną szerokość przy DOLNEJ krawędzi z bezpiecznymi marginesami (poziomo wcięcie ≥ 44 pt / 3%, pasek domowy), powtarzany i przewijany napis; przy golu karta strzelca (plecy jego koszulki z meczu, nazwisko, minuta) nachodząca na pas i plakietka klubu (herb bez tła, nazwa, wynik) nad pasem; wjazd od prawej 0,3 s → przytrzymanie → wyjazd w lewo 0,3 s. Wymiary z W×H z ograniczeniami — nic poza ekranem. Te same zasady dla SPALONY / RZUT ROŻNY / FAUL / RZUT KARNY.
- Zrzuty na 3 szerokościach (SE2 667×375, XR 896×414, Pro Max 956×440): `zrzuty_sesja7/baner_gol_N8_vs_SE2_XR_ProMax.jpg` (lewy górny — N8), klatki `klatki/poziom_{gol,faul}_ekstraklasa_t*_WxH.jpg`. Oprawa TV 791/0, parytet 200–204 OK.
- 3. podejście (zwrot 4 punktów sesji głównej): belka wyniku podglądu w trakcie meczu (zegar, nie „KONIEC”); karta strzelca ~45% wysokości kadru: POPIERSIE 3D w stroju meczowym wycięte na tle karty (decyzja gracza 23.12; nowy tryb `popiersie` w Twarz / twarz3d — przezroczyste tło z koszulką i ramionami), plecy prawdziwej koszulki z meczu tylko dla niepełnoletnich i do czasu renderu (lub bez WebGL), nazwisko dużymi literami u dołu, minuta u góry; pas ~6% nad dolną krawędzią (pod nim widać grę, ~78–91% wysokości); skośne kliny w jaśniejszym odcieniu barwy rozgrywek; podpis rozgrywek tylko w wolnym miejscu (z wielokropkiem; przy karcie na wąskim ekranie pominięty). Zrzuty: `baner_gol_N8_vs_SE2_XR_ProMax.jpg`, `klatki/poziom_gol_{okregowka,3liga,ekstraklasa}_t0.5_WxH.jpg`.

## Ekran startowy: maszt nie przechodzi przez logo „9” (G7.14)

- Było: kamera orbity tła ekranu startowego (Stadion3DMenu) ustawiała co jakiś czas maszt oświetleniowy w kolumnie logo — słup „przechodził” przez logo.
- Jest: maszt, którego rzut wchodzi w kolumnę logo (|x| < 0,3 NDC przy y > 0,05), płynnie blednie (własne kopie materiałów, przezroczystość 0,3–0,46 NDC, wygładzenie ~0,25 s), poza nią wraca — bez znikania skokiem; tylko w tle ekranu startowego. Sprawdzone próbnym progiem (maszt w kolumnie znika, skrajny zostaje). Orbita 8 klatek co 16 s: `zrzuty_sesja7/menu_orbita_maszty_poza_logo.jpg`.

## G7.9: listwy LED na balustradach polskich stadionów — luka źródłowa (nie zrobione)
Nie znalazłem źródła, które pokazywałoby, czy i gdzie polskie stadiony mają listwy LED na balustradach trybun. Przeszukałem: materiał techniczny Legii Warszawa (PDF, w tekście tylko ogólne „LED boards”), PGE Narodowy i Stadion Śląski (wyszukiwanie: brak opisu ani zdjęć z podpisem). Zgodnie z zasadą „nic zmyślonego” listew nie dodaję. Do zrobienia, gdy będzie źródło (zdjęcie z transmisji z datą albo opis obiektu).

## Tania murawa dla słabego szczebla (`tanaMurawa`, opcja `tania`)
`zasoby/murawa.ts`: osobny program shadera (`murawa-pbr-tania`) o tych samych uniformach co pełny, więc `ustawMurawe()` na oryginale działa też na tani wariant (pogoda, zużycie, poziom). Podmiana w locie: `mesh.material = tanaMurawa(mesh.material)`.
- Tani wariant ma: jedną próbkę darni (bez drugiej skali i mieszania), brak mapy normalnych (darni i gleby), fbm zastąpiony pojedynczym szumem, brak ziarna 0,5 m i plamek, teksturę gleby tylko na łysinach. Wzór pasów koszenia jest ten sam, a połysk ×0,72 wyrównuje kontrast (bez mapy normalnych pasy wychodzą mocniej).
- Koszt map_fragment (statycznie): pełny ma 8 fbm (po 3 szumy) + 8 szumów i 9 próbek tekstury (z mapą normalnych), tani 13 szumów i 3 próbki (jedna tylko na łysinach).
- Wygląd (W1, ta sama klatka, dzień/noc): pełna pasy 9,3% / 9,7%, L 0,52 / 0,48; tania pasy 8,5% / 10,4%, L 0,51 / 0,48, nasycenie 0,73 / 0,63 (pełna 0,72 / 0,65). Zrzut: `zrzuty_sesja7/murawa_tania_vs_pelna_W1.jpg`.
- Wydajność: emulator (SwiftShader, rAF 250 ms) nie odróżnia nawet „murawa wyłączona” od „włączona”, więc zysku w klatkach nie da się tu zmierzyć. Mierzyć na urządzeniu (`?fps=1`).

## Punkt 6 (Poly Haven, CC0): niebo HDRI zamiast pokoju studyjnego w odbiciach — cz. 1
Dotąd mapa otoczenia sceny meczu (odbicia i światło otoczenia PBR strojów, piłki, band) pochodziła z `RoomEnvironment`, czyli pokoju studyjnego z białymi panelami, choć stadion jest pod gołym niebem. Teraz źródłem jest prawdziwe niebo HDRI Poly Haven (CC0): dzień, pochmurno, zmierzch i noc, wybierane przez `nieboDlaMeczu(noc, wieczor, pogoda)` w `zasoby/niebaHdri.ts`. Ładowanie jest leniwe i asynchroniczne (683 KB), mapa PMREM jest pamiętana per renderer, a do czasu jej wczytania zostaje dotychczasowa.
- Niebo jest znormalizowane w generatorze; `SILA_HDRI = 1,4` daje tę samą jasność murawy co dotąd. W1: dzień L 0,52 / nas. 0,72 / pasy 8,9% (było 0,51 / 0,72 / 9,1%), noc 0,46 / 0,66 / 10,0% (było 0,47 / 0,65 / 10,1%).
- A/B na nieruchomym zbliżeniu (`zrzuty_sesja7/odbicia_hdri_vs_room_zblizenie.jpg`): w dzień stroje i skóra są cieniowane światłem nieba z góry (bryła zamiast płaskiej barwy), w nocy bez różnicy. Murawa, trybuny i bandy bez zmian.
- Słaby szczebel: bez zmian. Mapa otoczenia działa tylko przy `reg.jakosc.bloom` (szczeble ≥ średnia).
- Tekstury murawy, betonu i metalu z Poly Haven: przegląd katalogu (877 tekstur) nie daje koszonej murawy boiska, są tylko łąki, ścieżki i błoto. Darń zostaje z naszego generatora 4K. Do sprawdzenia w części 2: beton (trybuny) i metal (konstrukcje).

## Barwa murawy ↔ wzorzec (narzędzie porównania klatek, punkt 13)
Porównałem wycinek samej murawy bez HUD-u (W1 na nowej ścieżce, z niebem HDRI) z kaflem N1:2 (dzień) i N4:9 (noc). Wyszło za zielono: odcień 101° wobec 95°, R−Y −40 wobec −31. Kanał czerwony albedo darni na wszystkich poziomach podniesiony ×1,17 (poziom 1 `#35660a`).
- Dzień: `[wzorzec N1:2] … jasn+2.7= odch+3.0= p95-1.8= nas+1.4= H-0.0= R-Y-1.0= B-Y-3.1= ostr+325.3! schodki+0.2= kontr+1.5!` (było H+6.2, R-Y−9.0!). „Ostrość” i „kontrast lokalny” wypadają gorzej, bo wzorzec to skompresowane wideo (wycinek ma 120 px szerokości), a nasza darń jest ostra (4K). To nie wada barwy.
- Noc: `[wzorzec N4:9] … jasn-29.7! nas+4.7= H+2.0= R-Y+3.5= B-Y+13.7!` (było H+8.2!). Pozostały spadek jasności i nadmiar niebieskiego to ekspozycja i światło nocne (sesja 4), nie albedo.
- Metoda sesji 4: dzień L 0,53 / nas. 0,72 / pasy 9,2%, noc 0,47 / 0,65 / 9,8%.

## Trybuny: „mipmapa” mozaiki krzesełek (pikselowe kafle z daleka, uwaga koordynatora)
Przyczyną nie były tekstury. Każde krzesełko to osobny model w losowym kolorze z palety (mozaika), a z kamery TV ma poniżej kilku pikseli, więc losowe łaty migotały, najbardziej nocą, przy pustych miejscach. Mipmapy i anizotropia działają tylko na teksturach, a tu kolor siedzi w geometrii. Dlatego w shaderze krzesełek (`mipMozaikiKrzesel`, trybuny3d.ts) kolor przechodzi, zależnie od wielkości piksela w metrach (`fwidth`), w średnią z otoczenia: komórki 2 m wraz z sąsiadami, atrybut `aKolSr` na kawałek. Krzesełko ≥20 px ma pełną mozaikę, ≤5 px średnią barwę sektora (próg przesunięty po uwadze koordynatora o górnych rzędach w zbliżeniu).
- Wzory sektorów, pasów i napisów (skala >2 m) zostają. Bufory GPU są wspólne (widoki geometrii), dochodzi tylko 12 B na miejsce. Słaby szczebel: ten sam shader (jedno `smoothstep`).
- Średnia barwa trybun z kamery TV: dzień RGB 97/104/127 → 104/107/124, noc 29/34/52 → 32/36/54. Rozrzut jasności 50,8 → 49,5 (dzień) i 37,2 → 35,3 (noc).
- Zrzut było/jest: `zrzuty_sesja7/trybuny_mipmapa_mozaiki_bylo_jest.jpg`. Pojemność 3D: 666/666 bez zmian.
- `nocWysKrzesel` (stadion3d) łączy teraz poprzedni `onBeforeCompile` w łańcuch, zamiast go zastępować.

## Nocny tłum: rozproszone światło jupiterów na dolnych rzędach (punkt 7, cz. 1)
„Pusta trybuna nocą” na wcześniejszych zrzutach to ustawienie testowe `widzowie=0`. Z kibicami (domyślnie) trybuna jest pełna, a tłum rusza się w shaderze. Pomiar porownanie-klatek ↔ N4:6 pokazał, że nocny tłum jest za ciemny i płaski (jasn −26,6, p95 −83,5), a barwa się zgadza (H +4,2). Dodałem `U_ROZBLASK` (stadion3d, materiał sylwetek): rozproszone światło jupiterów, odbite od murawy i band, rozjaśnia dolne rzędy (3–24 m) tylko nocą (`U_NOC_WYS`). Górna część misy zostaje ciemna jak w N4.
- Kalibracja ↔ N4:6 (pas trybun): rozbłask 0 → jasn −26,6 / p95 −83,5 / kontr −7,7; 0,45 → −21,9 / −77,2; 0,9 → −17,5 / −70,2 / −5,9 „=”. Wartość domyślna 0,8.
- Reszta luki p95 to świecące oprawy jupiterów i wstęgi LED w kadrze N4. Oprawy na dachu mamy (`zrzuty_sesja7/noc_tlum_rozblask_szeroki.jpg`), wstęg LED nie dodaję (G7.9: brak źródła dla polskich obiektów).
- Kibice 3D w bliskich rzędach (sesja 5) bez zmian. Koszt: jedna linia shadera, bez nowych tekstur.

## Punkt 6, cz. 2 (Poly Haven, CC0): beton i blacha trybun
Dotychczasowe tekstury z Blendera były prawie płaskie (beton: odchylenie jasności 0,010). Nie zastąpiłem ich, tylko wzbogaciłem: na bazę (zacieki, rytm fal) nałożyłem detal Poly Haven, czyli rysy i spękania `concrete_floor_worn_001` oraz fale, nity i zabrudzenia `corrugated_iron_02` (Diffuse × AO). Wynik ma 512 px, średnią jasność bazy (ten sam odbiór w shaderze), odchylenie beton 0,036 i blacha 0,060, filtr z zawijaniem (bez szwów), anizotropię 4. Generator `scripts/generatory/konstrukcjePH.py`, licencja w `LICENCJE/MAPA.md`.
- Zapadka (porownanie-klatek przed ↔ po): zbliżenie trybuny `jasn-0.0= odch+0.1= ostr+24.6= schodki+2.0= kontr+0.1= | OK`, kamera TV `SSIM=1.000 | OK`. Pierwsza wersja (bez wygładzenia najdrobniejszych rys) miała `schodki+2.0!`, więc rysy betonu zostały lekko rozmyte.
- Efekt widać tylko z bliska (powtórki, kamery przy linii, zwiedzanie). Z kamery TV obraz jest bez zmian. Koszt: 51 KB, te same 2 próbki tekstury.
- Zrzut: `zrzuty_sesja7/beton_blacha_polyhaven_bylo_jest.jpg`.

## Punkt 14: wypiekane światło nieba trybun (wzorzec Blender Cycles)
Trybuny powstają w grze dla każdego z 666 stadionów, a przekrój trybuny jest stały wzdłuż ścieżki. Dlatego zamiast lightmap (UV2, tekstury, pamięć GPU) gra przy budowie liczy dla przekroju współczynnik widzenia nieba z każdego rzędu (`widocznoscNieba`, trybuny3d.ts): dach (pas przezroczysty liczony w połowie), poziom górny nad dolnym, rzędy z tyłu i horyzont trybuny naprzeciw. Wynik trafia do kolorów wierzchołków (jasność 0,4 + 0,6·V/V₀). Zastępuje ręczną krzywą `zacienienie`, która zostaje do porównań.
- Wzorzec: Blender 4.5.17 Cycles, wypiek AO na przekrojach z gry (`scripts/generatory/lightmapyTrybun`). Błąd jasności rzędu gra ↔ Cycles: średnio 0,010–0,011, najwyżej 0,026–0,068 (Lech, Legia, Górnik, Jagiellonia). Dawna krzywa: średnio 0,097–0,142, najwyżej 0,20–0,21.
- Porównanie z wzorcem (pas trybun w dzień ↔ N2:10/N2:11): jasność +65,3 → +57,9 oraz +55,1 → +47,6. Trybuny w kierunku wzorca, pod dachem ciemniej. Odcienia nie porównuję: w N2 trybuny są czerwone, u nas w barwach klubu. Zapadka przed ↔ po (zbliżenie): `jasn-4.4~ ostr+87.0= schodki+1.2= | OK`.
- Koszt: brak tekstur i dodatkowej pamięci. Budowa 666 stadionów 25,2 s → 26,5 s (ok. 2 ms na stadion). W trakcie gry bez kosztu.
- Zrzut: `zrzuty_sesja7/swiatlo_nieba_trybun_bylo_jest.jpg`. Pojemność 3D: 666/666.

## Punkt 17 (pogoda): opady w nowej scenie MeczGrany3D
Stara scena (Mecz3D) miała pełne studio pogody, a nowa tylko mokrą murawę i wiatr dla siatek. Deszczu i śniegu nie było. Opady ze studia pogody (`pogodaSwiatlo/opady.ts`: smugi deszczu wzdłuż prędkości kropli, pochylone wiatrem, rozbryzgi na murawie, płatki śniegu; całość w shaderach, 1 wywołanie na warstwę) podpiąłem w `ubiorStadionuMeczu.zaloz` przy `pogoda: deszcz | snieg`. API klatki się nie zmienia: kamerę i renderer biorę z rysowania warstwy. Plan jest deterministyczny (data gry, miasto), pora idzie za sceną (nowa opcja `noc` w `zaloz`), gęstość wg profilu telefonu i auto-jakości (rozbryzgi od szczebla 2).
- Jasność: nowa scena ma w dzień ekspozycję ACES 1,6, a plan starej 0,9–1,1. Smugi w dzień przyciemniłem ×(ekspozycja planu / 1,6 · 0,45), więc z kamery TV są tylko lekko widoczne. Nocą pod jupiterami bez zmian (krople prześwietlone od tyłu).
- Ekspozycji, mgły i jupiterów nie ruszam, to ustawia scena (sesja 4). Hak dla sesji 4: `ubP.zaloz(scena, stad, { lekka, pogoda: o.pogoda, noc })`.
- Zrzut: `zrzuty_sesja7/opady_nowa_scena.jpg`. Nie zrobione (dalej w pkt 17): para z ust przy mrozie, szron/śnieg na trybunach (sezon3d) w nowej scenie.

## Punkt 17, cz. 2: pory roku w nowej scenie (zbudujSezon)
Plan pogody (`planMeczu`, deterministyczny z daty gry i miasta) powstaje teraz w `ubiorStadionuMeczu.zaloz` zawsze, nie tylko przy opadach. Z niego biorę porę roku ze studia pogody (`pogodaSwiatlo/sezon3d.zbudujSezon`), jak w starej scenie: liście spadające i leżące przy boisku jesienią, grad, szron i śnieg na powierzchniach trybun i dachów zwróconych ku niebu, kurtki i czapki kibiców według temperatury dnia (`U_UBIOR`). Gęstość idzie za auto-jakością (0,35 / 0,6 / 1). Shadery krzesełek łączą się w łańcuch (mipmapa mozaiki → noc → szron).
- Test (data wymuszona w drzewie próbnym): 5.11 liście, 15.01 ze śniegiem biel na trybunach, kibice w kurtkach. Zrzut: `zrzuty_sesja7/pory_roku_nowa_scena.jpg`.
- Uwaga dla sesji 4: przy `pogoda: "snieg"` murawa w nowej scenie jest cała biała. Stara scena odśnieżała boisko i zostawiała śnieg wokół (`p.murawa.sniegPole / sniegWokol` z planu). Murawy w scenie nie zmieniam.
- Para z ust: wymaga pozycji głów zawodników ze sceny (sesja 4). Do zrobienia jako funkcja z hakiem.
- Para z ust (dopisane): `pogodaSwiatlo/paraZUst.ts`. Obłoczki oddechu pojawiają się przy temperaturze dnia z planu ≤ ~7 °C (siła rośnie do −5 °C i z wilgotnością). Jeden obiekt Points na scenę (1 wywołanie), 60 obłoczków, rozmiar 0,1 → 0,6 m, czas życia 1,3 s, rytm oddechu 2,6 s w miejscu i 1,4 s w sprincie, faza z numeru postaci (powtórka identyczna), dryf z wiatrem planu. Udostępnia `ubior.paraZUst(czas, glowy)` (tylko gdy jest zimno). Scena podaje usta postaci `{ p, kier, wysilek }`. Hak dla sesji 4: głowy z kości modelu (w drzewie próbnym przybliżenie 1,66 m nad stopami). Zrzut: `zrzuty_sesja7/para_z_ust_mroz.jpg`.

## Punkt 18: smugi światła jupiterów (tylko nocą przy mgle i deszczu)
`pogodaSwiatlo/smugiJupiterow.ts`: od każdej głowicy (`stad.reflektory`, wyżej niż 6 m) stożek ku murawie w stronę środka boiska. Shader: grubość ośrodka wzdłuż linii widzenia ~|n·v|^1,8 (środek snopa jaśniejszy niż brzegi), zanik wzdłuż osi (najjaśniej przy lampie), barwa ~5800 K jak SpotLight jupiterów, mieszanie addytywne, bez zapisu głębi. Jedna siatka na wszystkie stożki (1 wywołanie rysowania), najwyżej 20 stożków (lekki 8), na dachach co n-ta głowica.
- Warunek (`silaSmug`): noc i włączone jupitery oraz mgła (gęstość, przy pogodzie „mgla” ≥ 0,6) albo deszcz (natężenie × 0,6). Przy czystym powietrzu smug nie ma, zgodnie z uwagą koordynatora (N4: lekka poświata).
- A/B (`zrzuty_sesja7/smugi_jupiterow_noc.jpg`): czysto bez smug, deszcz z lekką poświatą, mgła ze snopami spod dachu (siła zmniejszona o 20% po pierwszym kadrze).
- Podpięte w `ubiorStadionuMeczu.zaloz` (pora z opcji `noc`). Ekspozycja i bloom (sesja 4) bez zmian.

## G7.15 (cz. 1): stadion w tle menu — shadery trybun i murawa jak w meczu
Przyczyna płaskich dachów i trybun bez detalu: tło menu zamieniało materiały PBR na Lambert własną pętlą i gubiło `onBeforeCompile`. Znikały przez to rzędy krzesełek, beton, blacha, okładzina, zacienienie (światło nieba) i mipmapa mozaiki, a murawa traciła pasy, linie i darń. `uproscMaterialy` (stadion3d, telefony) przenosiła te shadery, a menu nie. Teraz menu przenosi shadery trybun i krzesełek (`shaderDlaLamberta`, `mipKrz`). Murawa PBR zostaje bez zmian (1 wywołanie), a w trybie lekkim dostaje tani wariant (`tanaMurawa`).
- Zapadka (porownanie-klatek przed ↔ po, ekran startowy pionowo): `SSIM=0.976–0.984 | OK`. Na ujęciu startowym o zmierzchu stadion jest mały, więc różnicę najlepiej widać na bliskiej ścianie trybuny (faktura paneli). Zrzut: `zrzuty_sesja7/menu_stadion_shadery_bylo_jest.jpg`.
- Dalej w G7.15: kanciaste dalekie domy (otoczenie) i światło tła menu.

## G7.15 (cz. 2): kanciaste domy w tle menu
Przyczyną był wyścig. Modele domów (Blender, `zasobyBlender`: kostka, dwuspad, kamienica, blok, pawilon, stodoła, wypalone tekstury 512 px) ładują się w tle ok. 1,5 s po starcie gry, a tło menu budowało stadion wcześniej. Wokół zostawały więc zastępcze klocki z płaskim, ciemnym dachem. Teraz tło menu startuje po wczytaniu modeli (`ladujZasobyOtoczenia`, najwyżej 2,5 s). Do tego czasu widać zapamiętany kadr tła (bez mignięcia), a przy błędzie scena startuje od razu jak dotąd. Klub demonstracyjny „Dziewiątka” (ekran startowy bez zapisu) nie ma danych OSM, więc dotyczy go generator zastępczy otoczenia. Kluby z OSM mają własne bryły z elewacjami.
- Było/jest: `zrzuty_sesja7/menu_domy_bylo_jest.jpg` (dachówka, okna kamienic, bloki z oknami).

## Punkt 25: dźwięk przestrzenny w nowej scenie (słuchacz = kamera)
Stan: dźwięk jest proceduralny (`src/ui/dzwiek`, bez plików, deterministyczny). Silnik przestrzenny (`dzwiek/przestrzen`): źródła punktowe przez PannerNode (HRTF przełączany w ustawieniach), gwar w sektorach, doping młyna, pogłos splotem (odpowiedź impulsowa stadionu i pogody), okolica z OSM. Uruchamia go `MeczNaZywo` z pełnym profilem stadionu. Zdarzenia nowej sceny (kopnięcia, strzały, gole, słupek, odcinki) trafiają przez szynę `zdarzenia3d` do `most3d`. Brakowało słuchacza: nowa scena nie wołała `ustawKamereDzwieku`, więc dźwięk liczył się z wirtualnej kamery TV, a nie z faktycznego ujęcia (cięcia, powtórki, zbliżenia).
- Teraz `ubiorStadionuMeczu` bierze kamerę z rysowania murawy i co 3. klatkę ustawia słuchacza (pozycja oraz punkt patrzenia na murawie), bez zmiany API sceny. Bez błędów w drzewie próbnym. Odsłuch wymaga przeglądarki z dźwiękiem, więc tu niesprawdzony.
- Resonance Audio (Apache-2.0): nie dodaję. Na otwartym stadionie obecny HRTF ze splotem już pokrywa kierunek i pogłos, a model pomieszczenia Resonance ma sens w hali (pkt 42 z sesją 3). Dźwięki CC0: niepotrzebne, synteza jest własna i deterministyczna.

## Punkt 30: ślady meczu na murawie
`zasoby/murawa.ts`: dynamiczna mapa śladów (`uSlady`, 768 × 503 R8, ~15 cm na teksel, zasięg jak mapa zużycia) dodawana w shaderze do zużycia, ta sama logika co zużycie z mapy: przerzedzona darń, przy mocniejszym śladzie gleba. Działa w pełnym i tanim wariancie (wspólne uniformy). Na sztucznej murawie ślady są tłumione ×0,25. `malujSladMurawy(mat, x, z, rodzaj)` ma 4 kształty: wślizg (bruzda 2,6 m rozszerzająca się ku końcowi, prążki korków), upadek, odcisk bramkarza, wyrwana darń. Kierunek liczony z położenia, więc powtórka daje to samo.
- Źródło: szyna `zdarzenia3d` w `ubiorStadionuMeczu`: faul → wślizg i upadek, obrona → odcisk bramkarza, mocny strzał i wybicie → darń przy nodze zakrocznej. Ślady zostają do końca meczu.
- Koszt: po zdarzeniu wysyłka ~0,39 MB tekstury (rzadko), w klatce 1 próbka tekstury w shaderze murawy.
- Zrzut było/jest (pole karne, ślady namalowane w drzewie próbnym): `zrzuty_sesja7/slady_na_murawie.jpg`.

## Punkt 45: tłum reaguje na akcję (nowa scena)
Nowa scena wołała `stad.aktualizuj(czas, 0,3)`, czyli stałą emocję, bez „och”, gwizdów i dopingu. `three/reakcjeTrybun3d.ts` słucha szyny `zdarzenia3d` i liczy to, co stara scena liczyła sama: gol (kibice strzelców skaczą, drugi sektor milknie), obrona, słupek i strzał obok („och”, trybuna się podrywa), faul na gospodarzu (gwizdy), napięcie akcji w ostatnich 30 m (wstaje strona atakująca), doping falujący co ~45 s (mocniejszy po golu). Ruch liczy istniejący shader kibiców. `ubiorStadionuMeczu.klatka` podaje wynik do `stad.aktualizuj` po wywołaniu sceny.
- Symulacja (zdarzenia → wartości): spoczynek emD 0,15 / doping 0,37; strzał gospodarzy emD 0,55; gol +0,5 s emD 0,99 / doping 0,94; gol +10 s emD 0,22; obrona: och 0,93; faul na gospodarzu: gwizdy 1,0; po 6 s powrót do spoczynku.
- Hak dla sesji 4: stałe `stad.aktualizuj(…, 0,3)` w scenie może zostać (nadpisuje je ubiór), ale lepiej je usunąć, żeby nie liczyć dwa razy. Koszt: kilka działań na klatkę.

## Punkt 29: źdźbła trawy 3D w zbliżeniach
`three/zdzbla3d.ts`: przy niskiej, bliskiej kamerze (wysokość do ~6 m, odległość do ~19 m: powtórki, kamera przy linii, zbliżenia) na murawie wyrasta 48 tys. instancji źdźbeł (3 trójkąty każde) w kwadracie 10 × 10 m przed obiektywem. Siatka jest przyciągana do kroku, a układ liczony z hasza komórki (bez „pływania”, deterministycznie). Źdźbła maleją do zera między 3,5 a 7 m, więc przejście w teksturę jest płynne. Barwa i wysokość (`uKol`, `uWys`) idą wspólnie z murawą, pochylenie z pasem koszenia, do tego lekki wiatr. Na liniach boiska źdźbła są białe (ta sama funkcja linii co w shaderze murawy). Podpięte w `ubiorStadionuMeczu` (kamera z rysowania murawy).
- Zapadka (wycinek pierwszego planu, przed ↔ po): `jasn-3.4~ nas+1.4= H+0.3= R-Y-0.0= ostr+110.6~ kontr+3.4~ | OK`. Barwa bez zmian, detal z bliska.
- Koszt: 0 wywołań rysowania, gdy kamera jest wysoko lub daleko (kamera TV). W zbliżeniu 1 wywołanie i ~144 tys. trójkątów. Tryb lekki i sztuczna murawa: wyłączone.
- Zrzut: `zrzuty_sesja7/zdzbla_3d_zblizenie.jpg`.

## Punkt 50 (cz. 1): miks w jednym miejscu — suwaki „Głosy” i „Muzyka” w ustawieniach dźwięku meczu
Spis (23.12): głosy to Piper VITS pl_PL darkman i gosia (MIT, nagrania CC0 i CC BY 4.0), 32 MB do pobrania raz, offline, generator głosu z DNA osoby. Komentarz to duet ze szyny `zdarzenia3d`, z trybem napisy / głos / oba / wyłączony. Muzyka to 21 własnych utworów syntezowanych na żywo (0 MB). Brakowało głośności głosów: komentarz, spiker i rozmowy grały zawsze na 1, a muzyka miała suwak w innym ekranie.
- `glosy/stan.ts`: `glosnoscGlosow` / `ustawGlosnoscGlosow` (zapis w localStorage). Ustawienie trafia na wyjście silnika Piper (`glosy/silnik.ts`, płynna zmiana) i na głos systemowy (`three/glos.ts`, `komentarz3d/glosKomentatora.ts`).
- `UstawieniaDzwieku`: suwaki Ogólna, Trybuny, **Głosy**, **Muzyka** i warstwy przestrzenne w jednym ekranie. Napisy komentarza już były (tryb komentarza).

## Punkt 48: skład komentarza według realizacji szczebla
Reguła z realizmMeczu, zatwierdzona przez koordynatora 23.12: Ekstraklasa–II liga, puchary UEFA i kadry to duet TV (sprawozdawca i ekspert); III–IV liga to jeden głos (region / stream); V liga i niżej to jeden amatorski głos ze streamu klubowego. Nigdy bez komentarza. `duet/przydzial.skladKomentarza` → `DuetKomentatorow.sklad`; w `komentator` przy „jeden” i „amator” ekspert milczy, a sprawozdawca nie zadaje mu pytań w ciszy. Tester duetu: 21453/21453 OK (nowa sekcja reguły), tester komentarza: 2707/2707 OK.
- Licencje głosów Piper sprawdzone u źródła 23.12 (karty modeli huggingface.co/rhasspy/piper-voices, pl_PL darkman i gosia medium): dataset OHF-Voice/voice-datasets CC0; bazy: rdh (nl_BE, CC0) i hifi_tts_92 (Cori Samuel, Hi-Fi TTS, CC BY 4.0). Zgodne z glosy-modele/LICENCJE.txt.

## Punkt 49 (cz. 1): muzyka przy wydarzeniach kariery
`muzyka.ts → motywWydarzenia("trofeum" | "awans" | "spadek")`: własne krótkie motywy syntezowane w Web Audio (0 MB, deterministyczne). Trofeum to fanfara C-dur ~6 s (akordy dęte, kotły, talerz), awans / podium krótsza fanfara ~3,5 s, spadek wolny motyw d-moll ~5 s. Na czas motywu playlista przycisza się do 0,2 i wraca. Działa tylko przy włączonej muzyce, głośność według suwaka „Muzyka”.
- Podpięte: ceremonia pucharu (fanfara, gdy wygrał klub gracza) i podsumowanie sezonu (plansza tabeli: mistrzostwo / podium / strefa spadkowa).
- Odsłuch wymaga przeglądarki z dźwiękiem, tutaj niesprawdzony. Typy zielone.
- Muzyka według nastroju (pkt 49 cz. 2): `ustawNastroj(−1…1)` z serii wyników (punkty na mecz z ostatnich 5 meczów sezonu, `PanelDnia`). Przy odtwarzaniu losowym wybór następnego utworu jest ważony energią gatunku (dnb, trance, house, rock w górę przy dobrej serii; lo-fi, chill, ambient przy złej; do tego moll i tempo). Przy nastroju 0 wybór równy, jak dotąd. Ręczny wybór utworu bez zmian.
- Okno miksu (pkt 50 cz. 2): w ustawieniach dźwięku meczu doszedł przełącznik efektów interfejsu. Jedno okno zawiera: ogólną, trybuny, głosy, muzykę, efekty interfejsu, warstwy przestrzenne i tryb komentarza (napisy / głos / oba).

## #75 (cz. 1): bandy LED po golu w nowej scenie według zasad oprawy
Nowa scena (sesja 4) po każdym golu, także gości, dawała na bandach „GOL! NAZWISKO” w barwach strzelców. To łamało zasady z `engine/reklamyStadionu/ledTresc`: LED gospodarza nie świętuje gola gości, czysty stadion UEFA ma paletę rozgrywek, samobój jest bez nazwiska. `ubiorStadionuMeczu` udostępnia `ledGola(m, strona, strzelecId, samoboj)` z tą treścią. Hak dla sesji 4: zamienić własne `stad.ledy?.gol(...)` przy golu na `ubior.ledGola(m, z.sd === 0 ? "dom" : "gosc", z.kto)`.
- Porównanie pasa band nocą ↔ N4:9: `jasn+10.5! odch-1.9= nas+2.5= H-55.5!`. Różnica odcienia to treść: przy wyjściu drużyn świeci plansza ligi, a w N4 widać reklamy marek, których nie kopiujemy. Jasność do sprawdzenia z ekspozycją nocną sesji 4.

## Programy do głosu (priorytet koordynatora 23.12): trzeci polski głos Piper „mc_speech”
Polskie głosy Piper to darkman, gosia i mc_speech. Mc_speech odrzucano dotąd, bo stara wersja była dostrojona z en_US-lessac (Blizzard 2013, tylko do badań). W rewizji 97f2183 (21.12.2026) model wytrenowano od nowa z bazy rdh (CC0, karta modelu), a nagrania MC Speech są w domenie publicznej (README autora). Licencje sprawdzone u źródła. Pobrany z oficjalnego repozytorium (SHA-256 zgodna), skwantyzowany skryptem przygotowania (63 → 14,2 MB). Skrypt przy dopisywaniu głosu nie pobiera ponownie modeli już przygotowanych (HF odpowiedział 429, limitu nie obchodzę). Mapa fonemów identyczna (0 różnic na 166). Średnia wysokość 110 Hz (zmierzona).
- Gra: `ModelGlosu` = darkman | gosia | mc. Mężczyźni ~45% „mc” według DNA (stały głos osoby), tylko gdy „mc” jest pobrany (stare pobrania zostają przy darkmanie). Rozgrzewanie modeli z manifestu, worker przebudowany. Pobranie głosów 32 → 45 MB, ekran licencji uzupełniony.
- A/B: float ↔ int8 bez szumu: korelacja widm 0,917 (długości 4,795 / 4,772 s). Odsłuchu i WER (whisper) tu nie ma. Tester głosów: „Wszystko OK”.

## Zasada gracza 23.12: unikalny głos każdej postaci, muzyka bez powtórek
- Głos z DNA (barwa: f0, formanty, ciało, jasność; tempo, rytm, intonacja, ekspresja; chrypka, oddech, nosowość; akcent regionalny; dwa modele męskie). Każda wypowiedź w grze idzie przez `rozsunGlos` (`three/glos.ts`, `MeczNaZywo`). Tester głosów, nowa sekcja: 1000 osób po rozsunięciu, z modelem mc i bez niego, daje 0 powtórzonych zestawów parametrów i 0 par < 1 JND (bez rozsunięcia 2,6–4,9% osób ma „bliźniaka”). Losowe pary w 5000: 0,0058% < 1 JND. „Wszystko OK.”
- Muzyka: losowanie pomija ostatnie ~40% playlisty, więc utwór nie wraca, zanim zagra większość pozostałych. Docelowe ~50 utworów: według werdyktu pilota FluidSynth (odsłuch u gracza).

## Pkt 42 — akustyka hali (pogłos, echo, spiker w hali)
- `dzwiek/profil.ts`: `WejscieStadionu.hala` (dł./szer./wys., sufit akustyczny), `akustykaHali()` — T60 wzorem Sabine'a 0,161·V/A
  (500 Hz; parkiet 0,10, ściany 0,10 z drzwiami/oknami, sufit blacha 0,10 / akustyczny 0,60, krzesło puste 0,15, widz +0,30 m² Sabine).
  `rt60Przy` w hali liczy pochłanianie widzów fizycznie. Echo trzepoczące 2·szer./343 s (5 powtórzeń; 3 przy suficie akustycznym),
  wczesne odbicia od podłogi, sufitu, ścian; jaśniejsza barwa; bez odgłosów okolicy.
- Liczby (hala 44×24×10 m, 1500 miejsc): pusta 2,97 s, połowa 2,13 s, komplet 1,66 s; z sufitem akustycznym 1,55/1,28/1,10 s;
  mała hala 30×18×7: 1,52/0,97/0,72 s; echo trzepoczące 140 ms (105 ms). Dla porównania stadion z pełnym dachem 3,06 s.
- `dzwiek/relacja.ts`: `startZHali(s, dom, gosc, widzow, { hala, pojemnosc, nazwaHali })` — dla sceny futsalu (sesja 3).
- Spiker: głosy mają własny AudioContext, więc dźwięk meczu oddaje IR obiektu (`glosy/stan.ts` `ustawPoglosObiektu`),
  a `glosy/silnik.ts` składa z niej ConvolverNode dla roli „spiker” (wysyłka 0,12 + 0,14·RT60, maks. 0,55; HP 160 Hz). Na stadionie też.
- Zwiad: tabele pochłaniania (Everest, „Master Handbook of Acoustics”), wzór Sabine'a — bez nowych zależności.

## Unikalność ludzi świata (błąd z testów 2.1.18: 233 imienników przy zapewnijLudziKlubu dla wszystkich klubów)
- Przyczyna u źródła: osoby świata brały imię i nazwisko z wąskiej puli `osobaZKlucza` (~1840 par) bez sprawdzania imienników;
  przy 4026 osobach (165 klubów + miasta) zderzenia są nieuniknione. W lidze gracza (~400 osób) po prostu ich nie było widać.
- Naprawa (`engine/ludzieSwiata/index.ts` `nowaOsoba`): imiennik → nowe imię i nazwisko z szerokiej puli `imieZSzerokiejPuli`
  (`generatorRozmow/osobowosc.ts`: imiona gry + popularne imiona żeńskie z wykazu PESEL, nazwiska z list gry, także regionalne),
  ta sama płeć i klucz osoby (DNA i id bez zmian). Wąska pula zostaje — z niej żyją klucze rozmów starych zapisów.
- Parytet trybów: osoba omija imiona ludzi z zakresów obsadzonych nie później niż jej własny (nie zależy od klubów, które jeden
  przebieg obsadził później po innych awansach). Przy obsadzaniu to pełna unikalność; następca w starym zakresie może rzadko
  trafić imiennika z zakresu nowszego.
- Test `scripts/latka19/dup_ludzi.ts`: wszystkie kluby świata → 4026 osób, 0 powtórzeń imion, 0 powtórzeń DNA (wcześniej 992 grupy).
  Testy: latka167 54/54, latka19 61/61, parytet trybów OK, tsc czysto.

## Każda osoba unikalna — imiona we wszystkich grupach (zawodnicy, juniorzy, sztaby, sędziowie, ludzie świata), 10 sezonów
- Stan wyjściowy: po 1 sezonie 742 grupy imienników (głównie zawodnicy między sobą — pula generatora ~70 nazwisk × 40 imion
  dla młodych jest nasycona), 353 ludzi świata o imieniu zawodnika.
- `engine/strazImion.ts` `zapewnijImiona(s)` — strażnik jak strażnik DNA, w tych samych miejscach (nowaGra „Twarze”, każdy
  dzień w dzien.ts, wczytanie zapisu): ta sama para imię + nazwisko u różnych DNA → nowe imię (wg roku urodzenia i płci,
  generatorSwiata/osoby), od 4. próby też nazwisko z szerokiej puli; obcokrajowiec — imiona i nazwiska rodaków z tego kraju.
  Zostają: prawdziwe osoby z danych (`realny`), postać gracza i trener gracza, ludzie świata; reszta w kolejności stanu (starsi).
  Kopie jednej osoby (to samo DNA) zmieniają się razem. Szybka ścieżka bez imienników: ~8,5 ms/dzień (komputer).
- Ludzie świata (`ludzieSwiata.nowaOsoba`): pula par podzielona na dwie rozłączne połowy (hasz pary) — zakresy startowe
  i późniejsze; startowy omija imiona zakresów startowych (te same w obu trybach), późniejszy — cały rejestr. Następca w starym
  zakresie nie trafi na osobę z nowszego; nikt istniejący nie zmienia imienia (test ciągłości 1.6.7).
- Prawdziwi imiennicy z danych (np. dwóch piłkarzy Michał Nalepa, ur. 1993 i 1995) zostają — tak jest w rzeczywistości.
- Testy: `scripts/latka19/imiennicy10.ts` — 10 sezonów, menedżer 5043 i zawodnik 5058 wpisów osób: 0 imienników, 0 powtórzeń DNA;
  `dup_ludzi.ts` (wszystkie kluby) 0/0, 0 ludzi świata o imieniu zawodnika; latka167 54/54, latka19 61/61, parytet trybów OK, tsc.
- Koszt dnia (dalszy krok): strażnik DNA w tym samym przejściu zbiera skrót „imię+nazwisko 32 b · prawdziwa 1 b · DNA 20 b”,
  po sortowaniu wykrywa możliwych imienników; bez nich `zapewnijImiona(s, { poDna: true })` nie chodzi po stanie drugi raz.
  Pomiar (komputer): sam strażnik DNA 4,5 ms → razem 4,5 ms (dawniej +8,4 ms osobno); celowo podstawiony imiennik wykryty i zmieniony.
  Pierwsza wersja (20-bitowy skrót imienia) miała przypadkowe kolizje przy ~4600 osobach — stąd 32 bity.

## Dźwięk w hali i na plaży — spiker i komentator (dla sesji 3)
- `profil.ts` `plaza` + `relacja.ts` `startZPlazy(s, dom, gosc, widzow, pogoda, { pojemnosc, nazwa, morze })`: plener na piasku —
  RT60 ~0,36 s (z widzami 0,28), słabe echo od rusztowania i zabudowy (~460 ms, 0,08), mało wczesnych odbić, ptaki i gwar
  promenady, bez dachu; wiatr i deszcz z pogody jak na stadionie. Dotąd plaża szła przez `startZMeczu` (okolica stadionu klubu).
- Spiker: w pogłosie obiektu (z pkt 42) — także na plaży (krótki pogłos + echo).
- Komentator: hala i plaża mają `stanowiskoOtwarte` (stolik przy linii, nie kabina) — mikrofon kierunkowy łapie trochę
  akustyki obiektu (wysyłka ~⅓ spikera: hala ok. 0,19, plaża ok. 0,04); na stadionie kabina — bez zmian (sucho).

## Muzyka — 50 własnych utworów (werdykt gracza: styl pilotów FluidSynth + FluidR3_GM, zastępują 21 syntezowanych)
- `scripts/generatory/muzyka/kompozytor.py`: każdy utwór z ziarna — własny motyw (2 takty → sekwencja wg harmonii → odwrócenie
  → kadencja), progresja z tonacji, tempo, metrum (4/4, 3/4 — walc, mazurek, pastorałka) i obsada GM według przeznaczenia;
  forma intro–A–B–A′ z kontrapunktem–outro. Unikalność pilnuje kompozytor: żadne dwa utwory nie mają wspólnego ciągu
  6 interwałów z rytmem w melodii (inaczej nowe ziarno) ani tej samej trójki tonacja + tempo + styl. Trzy piloty
  zaakceptowane przez gracza (menu, przed meczem, ceremonia) wchodzą bez zmian (`pilot_menu.py`, `pilot_mecz_trofeum.py`).
- `buduj.sh`: FluidSynth (FluidR3_GM, MIT) → pomiar EBU R128 i wzmocnienie do −16 LUFS (wynik −16,7…−16,4), limiter −1 dBFS,
  przycięte wybrzmienie, MP3 64 kb/s. Razem 62,6 min, 29 MB w `muzyka-pliki/` (paczka: `muzyka/`, poza sw.js i paczką startową).
- `ui/muzyka.ts`: utwór z pliku przez `<audio>` → ten sam łańcuch (wyciszenie w meczu, suwak głośności); wczytywany tylko ten,
  który gra (na start gry motyw menu). Bez pliku (dev, brak sieci) ten sam utwór gra synteza w jego tonacji i tempie.
  `muzykaKontekstu(przeznaczenie)` — utwór dla chwili gry (hak dla scen: hala, plaża, przed meczem…); `motywWydarzenia`
  (trofeum, awans, spadek) gra utwór wydarzenia, gdy gra playlista. Losowo: święta tylko w grudniu i styczniu; bez powtórek
  (ostatnie 40%), ważenie nastrojem kariery bez zmian. Lista: `ui/muzykaLista.ts` (generowana z lista.json).

| # | Przeznaczenie | Utwór | Styl | Tonacja | BPM | Metrum | Długość |
|---|---|---|---|---|---|---|---|
| 1 | menu | „Dziewiątka” — Orkiestra Dziewiątki | pilot ✓ orkiestra | D-dur | 104 | 4/4 | 57 s |
| 2 | menu | „Neon nad Bałtykiem” — Kapitan Retro | synth | A-moll | 100 | 4/4 | 83 s |
| 3 | menu | „Stadion o świcie” — Biała Linia | indie | E-dur | 126 | 4/4 | 65 s |
| 4 | menu | „Klubowy korytarz” — Funk Okręgówki | funk | D dorycki | 108 | 4/4 | 75 s |
| 5 | przed meczem | „Wyjście z tunelu” — Orkiestra Dziewiątki | pilot ✓ orkiestra | A-moll | 124 | 4/4 | 50 s |
| 6 | przed meczem | „Rozgrzewka” — Młyn | rock | E-moll | 138 | 4/4 | 59 s |
| 7 | przed meczem | „Wieczór meczowy” — Sektorówka | epicki | D-moll | 132 | 4/4 | 62 s |
| 8 | przed meczem | „Odliczanie” — DJ Orlik | elektro | F-moll | 128 | 4/4 | 64 s |
| 9 | przed meczem | „Trybuna Północ” — Trybuna Północ | bebny | G-dur | 112 | 4/4 | 73 s |
| 10 | przerwa | „Szatnia o 22:00” — Lo-Fi Ławka | lofi | D-dur | 82 | 4/4 | 99 s |
| 11 | przerwa | „Herbata w przerwie” — Kwartet Ławki | jazz | F-dur | 96 | 4/4 | 85 s |
| 12 | przerwa | „Kwadrans” — Mgła nad Wodą | ambient | C-dur | 72 | 4/4 | 114 s |
| 13 | wygrana | „Złota bramka” — Funk Okręgówki | funk | D-dur | 112 | 4/4 | 73 s |
| 14 | wygrana | „Trzy punkty” — Biała Linia | poprock | G-dur | 132 | 4/4 | 62 s |
| 15 | wygrana | „Taniec przy chorągiewce” — Sol y Gol | latin | C-dur | 120 | 4/4 | 67 s |
| 16 | wygrana | „Pod jupiterami” — Kapitan Retro | synth | E-dur | 124 | 4/4 | 68 s |
| 17 | porażka | „Pusta trybuna” — Mgła nad Wodą | ambient | A-moll | 70 | 4/4 | 117 s |
| 18 | porażka | „Powrót autokarem” — Trio Kalendarz | dramat | G-moll | 76 | 4/4 | 108 s |
| 19 | porażka | „Kawa z prezesem” — Lo-Fi Ławka | lofi | H-moll | 78 | 4/4 | 104 s |
| 20 | remis | „Punkt na wyjeździe” — Trampki | indie | D miksolidyjski | 110 | 4/4 | 74 s |
| 21 | awans | „Noc awansu” — Baraż | epicki | D-dur | 128 | 4/4 | 64 s |
| 22 | awans | „Wyżej” — Chór Kibiców | hymn | B-dur | 92 | 4/4 | 89 s |
| 23 | spadek | „Ostatnia kolejka” — Trio Kalendarz | dramat | D-moll harm. | 66 | 4/4 | 124 s |
| 24 | spadek | „Po sezonie” — Mgła nad Wodą | ambient | E-moll | 60 | 4/4 | 136 s |
| 25 | puchar | „Finał” — Sektorówka | epicki | G-moll | 140 | 4/4 | 59 s |
| 26 | puchar | „Ceremonia” — Orkiestra Dziewiątki | pilot ✓ orkiestra | Es-dur | 88 | 4/4 | 49 s |
| 27 | puchar | „Puchar na wsi” — Spalony | rock | A-dur | 134 | 4/4 | 61 s |
| 28 | transfery | „Okno transferowe” — Klauzula | elektro | D-moll | 126 | 4/4 | 65 s |
| 29 | transfery | „Negocjacje” — Funk Okręgówki | funk | A miksolidyjski | 104 | 4/4 | 78 s |
| 30 | sezon | „Pierwsza kolejka” — Orkiestra Dziewiątki | orkiestra | C-dur | 120 | 4/4 | 69 s |
| 31 | sezon | „Kronika sezonu” — Chór Kibiców | hymn | F-dur | 84 | 4/4 | 97 s |
| 32 | sezon | „Przedsezonowy obóz” — Dwa Treningi | funk | E-moll | 100 | 4/4 | 82 s |
| 33 | sezon | „Zimowa przerwa” — Kalendarz | pastoralka | G-dur | 90 | 3/4 | 68 s |
| 34 | święta | „Opłatek w szatni” — Kapela Spod Trybuny | pastoralka | F-dur | 96 | 3/4 | 64 s |
| 35 | święta | „Cicha szatnia” — Chór Kibiców | koleda | C-dur | 72 | 3/4 | 85 s |
| 36 | święta | „Śnieg na murawie” — Orkiestra Dziewiątki | walc | D-dur | 150 | 3/4 | 41 s |
| 37 | hala | „Parkiet” — DJ Orlik | elektro | A-moll | 128 | 4/4 | 64 s |
| 38 | hala | „Pięciu na pięciu” — Kapitan Retro | synth | C-dur | 120 | 4/4 | 70 s |
| 39 | hala | „Bandy” — Spalony | rock | E miksolidyjski | 146 | 4/4 | 56 s |
| 40 | plaża | „Piasek” — Sol y Gol | latin | F-dur | 104 | 4/4 | 77 s |
| 41 | plaża | „Promenada” — Bryza | reggae | G-dur | 92 | 4/4 | 88 s |
| 42 | plaża | „Bałtycka plaża” — Sol y Gol | latin | D miksolidyjski | 116 | 4/4 | 70 s |
| 43 | derby | „Derby” — Młyn | rock | E-moll | 150 | 4/4 | 55 s |
| 44 | derby | „Miasto na dwa kolory” — Sektorówka | epicki | A-moll harm. | 136 | 4/4 | 60 s |
| 45 | kadra | „Z orłem na piersi” — Orkiestra Dziewiątki | orkiestra | B-dur | 100 | 4/4 | 82 s |
| 46 | kadra | „Mazurek trybun” — Kapela Spod Trybuny | folk | D-dur | 132 | 3/4 | 47 s |
| 47 | puchary europejskie | „Europejska noc” — Sektorówka | epicki | F-moll | 120 | 4/4 | 68 s |
| 48 | akademia | „Wiosna w akademii” — Trampki | indie | G-dur | 128 | 4/4 | 64 s |
| 49 | gala i nagrody | „Gala Dziewiątki” — Big Band Ławka | bigband | B-dur | 132 | 4/4 | 62 s |
| 50 | historia klubu | „Dawne mecze” — Trio Kalendarz | dramat | D dorycki | 80 | 4/4 | 102 s |

## Hala i plaża sesji 3 — start z obiektu i muzyka przerwy
- `dzwiek/relacja.ts` `startZObiektuFP({ dysc, gospodarz, gosc, poziom, widzow, pojemnosc, hala?, nazwaHali?, pogoda?, morze? })`:
  start dźwięku bez `s.kluby` (drużyny hali i plaży nie są klubami świata); futsal — pogłos z wymiarów hali, plaża — profil
  `plaza` (dotąd sesja 3 składała plażę jak boisko otwarte z pogodą). Hala 49×46×13,5 m, 1389 miejsc, sufit nieakustyczny:
  T60 pusta 5,35 s, przy 800 widzach 4,24 s; plaża 0,36 / 0,31 s.
- `muzyka.ts` `przerwaMeczuFP(dysc, trwa)`: przerwa futsalu / tercji plażowej — z nagłośnienia utwór „hala” / „plaża”, po
  wznowieniu cisza (wyciszenie meczu jak dotąd).

## Pogłos hali — typowy sufit hali sportowej przy braku danych (uwaga koordynatora: 4,2 s to za dużo)
- `akustykaHali`: sufit `true` 0,70 (płyty akustyczne), `false` 0,10 (goła blacha / żelbet), brak danych — 0,55 (MODEL: typowy sufit
  hali sportowej, blacha trapezowa perforowana z wełną); doszło pochłanianie powietrza 4mV (m ≈ 0,0006 1/m, 500 Hz). Echo
  trzepoczące i barwa stopniowane tak samo (miękkość 1 / 0,5 / 0).
- Hala 49×46×13,5 m, 1389 miejsc: brak danych o suficie 2,45 s pusta / 2,18 s przy 800 widzach / 2,02 s komplet (zakres
  typowej hali 1,5–2,5 s); sufit akustyczny 2,09 / 1,90 / 1,78; goły sufit 4,96 / 3,99 / 3,49. Mała hala 30×18×7: 0,96 / 0,70.

## Unikalność osób — jedna droga po scaleniu latka-2118 (2.1.20): zielono
- Narodziny w pozostałych generatorach (`osobyGenerowane/unikalnosc`): personel, wolni trenerzy, sędziowie, akademia, juniorzy,
  komentatorzy, goście zdarzeń życia klubu i trener klubu AI zatrudniony w przełomie są nowi, gdy ich DNA nie było przy poprzednim
  przejściu (`s.unikalneOsoby.znane`) — przy kolizji ustępują; osoby już widziane — nigdy (stary zapis: obecni = znani).
- Przełom „krok w krok”: `zamrozStalych` na początku `nowySezon` — narodziny ludzi świata w przełomie omijają imiona świata
  z chwili, gdy stan jest wspólny dla obu trybów (dalej gałęzie trybu rozchodzą losowania: umowy kolegów, trenerzy AI).
- Ludzie świata: omijają rejestr i cały świat gry (zbierz); życie klubu sprawdza świat tylko w klubie gracza (inne — czysta
  funkcja klucza, przejmowane przez rejestr); zapas wolnego imienia — z nowym kluczem (inna osoba, nie ta sama z innym imieniem).
- Rocznik aktualizacji świata: przywrócona wersja z odkładaniem zmian (2d5c4bac0) + tekst „zmiana spoza tej paczki” (61d86da9a).
- Testy: 10 sezonów menedżer 0/0 (5312 wpisów), zawodnik 0/0 (5680); wszystkie kluby naraz 0/0 (8292); parytet 17: (1) ✓ (2) ✓
  (3) ✓ krok w krok ✓; pełny parytet — jedyne błędy (sekcja 215, rocznik) naprawione, 215 ✓; latka167 54/54; latka19 61/61; tsc.

## #74 w meczu 3D 11 × 11: most oprawy TV (`ui/transmisja/most3d.tsx`)
- Nad `MeczGrany3D` MeczNaZywo montuje już warstwy zdarzeń (WarstwaOprawyTV) i plansz (WarstwaPlanszTV). Most dokłada:
  belkę wyniku w stylu rozgrywek (`BelkaRozgrywek` wg profilOprawyTV: pakiet ligi, UEFA, skórka kadr, stream, telefon) zamiast
  tabelki HUD (`mostOprawyAktywny()` → HUD jej nie rysuje) i grafiki ze zdarzeń szyny 3D: SPALONY, RZUT KARNY (napis pod belką,
  ten sam nie częściej niż co 20 s), belka strzału po celnym strzale (strzały / celne / gole zawodnika w meczu, ten sam zawodnik
  co 60 s). Rożnych i autów TV nie podpisuje — most też nie. Czy realizacja ma daną grafikę — katalog plansz (kompletPlansz).
- Z HUD-em gry (domyślnie) plansze prawego dołu idą w prawy górny róg pod belką (dolne rogi i dół środka zajmują joystick,
  przyciski i minimapa); `hudGry={false}` — tryb samego oglądania.
- Podpięcie (sesja 4, jedna linia + warunek HUD): `<MostOprawy3D s={s} m={m} o={opr} wynik={wynik} powt={powt} />` nad Canvasem,
  `{!mostOprawyAktywny() && <Tabelka … />}`. Scenariusz `klasaC` (podokręg Zabrze) dodany do scripts/oprawa-tv/scenariusze.
- KONTROLA: `zrzuty_sesja7/most3d_oprawa_4rozgrywki.jpg` — prawdziwa scena MeczGrany3D (harness w drzewie próbnym) z oprawą:
  Ekstraklasa (belka ligi, SPALONY, belka strzału), IV liga (stream ZPN: belka LIVE, SPALONY, bez belki strzału), klasa C
  (telefon: REC, bez napisów), LM faza ligowa (belka UEFA z fazą, SPALONY, belka strzału). Tabelka HUD znika; plansze nie
  zachodzą na przyciski. Parytet 200–204 OK, tsc czysto.
- Tablica wyników na stadionie 3D (`three/detaleStadionu.ts`): treść już szła z profilu rozgrywek (barwy, napis rozgrywek i fazy,
  zegar ze stanBelki — ubiorStadionuMeczu); teraz płótno 1024×512 zamiast 256×128 (4K: ostre cyfry z bliska, anizotropia 4)
  i poprawka tablicy ręcznej: napisy GOSPODARZE / GOŚCIE nachodziły na siebie (za szerokie) — teraz mieszczą się w połowach.
  KONTROLA: `zrzuty_sesja7/tablica_reczna_4liga_4k.jpg` (IV liga, wynik 2:1 = belka) i `tablica_led_ekstraklasa_4k.jpg`
  (tablica zawieszona pod dachem trybuny W: pasek „PKO BP EKSTRAKLASA · 2. KOLEJKA”, GÓR 3:1 JAG = belka, 64′ — ostra).
  Belka TV: tylko logo rozgrywek (LogoOprawy/LogoLigi), bez znaczka nadawcy (granica koordynatora 23.12).

## #78 w meczu 11 × 11: test e2e na paczce testowej (nie do gry)
- `scripts/aktualizacja-swiata/e2e.ts` + `paczkaTestowa.ts` (paczka nr 900, źródło test.invalid — tylko test): 13/13 ✓ —
  dzień przed datą transfer odłożony; w dniu daty zawodnik w nowym klubie (kadra, klubId), numer wolny i jedyny, napis na
  koszulce, kadra meczu na żywo nowego klubu (nie ma go w starym); nazwy klubu i ligi czekają na sezon 2027/28; po przełomie
  w stanie, w oprawie (krotka → belka, LED, tablica) i w meczu; bez logo „100” po sezonie stulecia; idempotencja.
- Poprawki znalezione testem:
  - `rocznik`: transfer nadaje wolny numer w nowym klubie, gdy dotychczasowy jest zajęty albo zastrzeżony (wcześniej dubel);
  - `oprawaRozgrywek/tozsamosc`: partner tytularny 2026/27 („PKO BP”, „Betclic”) dopisywany tylko do nazwy generycznej i tylko
    w sezonie 2026/27 — nazwa ligi zmieniona paczką nie jest już nadpisywana; logo jubileuszowe „100” i motyw „sezon stulecia”
    tylko w 2026/27 (dalej emblemat ligi). Oprawa TV 1029/1029, parytet 33, 200–204, 215 OK, tsc.
- KONTROLA: `zrzuty_sesja7/aktualizacja_swiata_przed_po.jpg` — scena MeczGrany3D (harness lokalnie), u góry tablica LED,
  u dołu bandy: przed „PKO BP EKSTRAKLASA · 2. KOLEJKA”, po przełomie „TEST EKSTRAKLASA · 2. KOLEJKA”. Zawodnik po transferze
  w kadrze meczu — sprawdzony testem (w tym przebiegu harnessu nie wyszedł w jedenastce, więc bez ujęcia z podpisem).
- Zmiany, które już zaszły od stanu danych (koordynator 23.12): trenerzy PKO BP Ekstraklasy i Betclic 1. Ligi w grudniu 2026 —
  sprawdzone raz w oficjalnych serwisach (ekstraklasa.org, 1liga.org; wyszukiwanie ograniczone do tych domen, bez obchodzenia
  blokad): brak potwierdzonej zmiany po stanie danych gry; ostatnie zmiany (listopad: Wieczysta — J. Zieliński, Korona —
  R. Kolendowicz; jesień: Miedź — D. Kroczek, Arka — T. Grzegorczyk) są już w `data/trenerzy.ts`. Paczka 1 bez zmian; wpis w lukach.

## Śnieg w IV lidze (zgłoszenie sesji 4): ciemne kropki i linie
- Rozpoznanie na scenie MeczGrany3D z gałęzi sesja4-mecz (worktree lokalnie, IV liga, 16.01.2027, śnieg): płyta jest według planu
  pogody ODŚNIEŻONA (plan.murawa.sniegPole = false → uSnieg murawy 0; śnieg tylko wokół: zaspy, otoczenie), biel płyty to szron.
  Dlatego pas odśnieżony pod liniami sesji 4 (5d0100562, warunek snieg > 0) się nie pokazał — działa, gdy płyta jest pod śniegiem.
- Ciemne kropki: (1) szron zależał od drobnej faktury darni (tA.b) — część punktów zostawała zielona; teraz równiejszy (podstawa
  0,6, faktura 0,15, plamy z dużej skali); (2) z bliska źdźbła 3D (zdzbla3d) były zielone na siwej murawie — teraz szron siwieje
  ku czubkom, pod śniegiem biel (uniformy uSzron/uSnieg murawy).
- Zaspy (`pogodaSwiatlo/index.ts`): obrócone losowo do 4 m mogły wejść na linię boczną/bramkową — teraz odstęp od linii = najdłuższa
  półoś + 0,5 m. KONTROLA: `zrzuty_sesja7/snieg_4liga_przed_po.jpg` (wiersz 1: ujęcie TV przed/po, wiersz 2: przy linii przed/po —
  kropki prawie znikły, wiersz 3: klasa C po).

## #75 w 3D (MeczGrany3D z gałęzi sesja4-mecz, harness lokalnie): czysty stadion UEFA, bandy i LED wg rozgrywek
- KONTROLA `zrzuty_sesja7/stadion_reklamy_6rozgrywek.jpg` (ujęcie TV i zza bramki; na dole zbliżenia trybuny głównej):
  LM faza ligowa i LE 1/8 — czysty stadion: bandy LED w barwach rozgrywek, flagi UEFA / RESPECT przy linii, brak nośników klubu
  i namingu; LK runda play-off (Raków) — naming obiektu i nośniki klubu zostają (zgodnie z regulaminem, niżej); Ekstraklasa —
  LED ligi i naming „Ciskan Arena” (marka fikcyjna); IV liga — bandy drukowane i banery; klasa C — banery z plandeki/brak.
- Luka LK zamknięta: Regulamin LK 2026/27 art. 70.01 (prawa komercyjne eliminacji i play-off — kluby) i art. 72.01 (clean
  stadium w meczach LK) — źródła w `engine/reklamyStadionu/README.md`; logika gry była już zgodna (play-off LK = nośniki klubu).
  Zmian w kodzie 3D nie było potrzeby — tylko opis zasady i źródło.

## #74 w 3D: mecze reprezentacji (eliminacje MŚ, EURO, towarzyski) — belka, plansze, LED, flagi
- Belka i plansze (most3d + skórka turnieju kadr): el. MŚ (Polska–Holandia), EURO 2028 (Polska–Hiszpania), towarzyski (Polska–
  Japonia) — skórka rozgrywek, SPALONY, belka strzału z flagą; LED z napisem rozgrywek i fazy. `zrzuty_sesja7/kadry_3d_oprawa.jpg`.
- Flagi na masztach (`engine/oprawaStadionu`): wg Regulaminu Ligi Narodów UEFA 2026/27 art. 50.01 — na każdym meczu flagi UEFA,
  FIFA, rozgrywek, Respect i flagi państwowe obu drużyn (https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27/Article-50-Match-protocol-Online);
  dotąd brakowało FIFA i flag państw. Flagi państw — prawdziwe (data/reprezentacje-zagraniczne/flagi: SVG z Wikimedia Commons,
  domena publiczna), wczytywane leniwie do atlasu (`oprawaStadionu3d`). Mecz towarzyski: organizuje związek gospodarza — bez flag
  UEFA/RESPECT (wcześniej domyślny organizator „UEFA” je wieszał). Hymnów nie dodano (limit 50 utworów).
- KONTROLA `zrzuty_sesja7/kadry_3d_flagi_przed_po.jpg`: el. MŚ przed (UEFA, RESPECT, rozgrywki) / po (UEFA, FIFA, rozgrywki,
  RESPECT, Polska, Holandia); towarzyski po (bez flag organizatora); EURO po (… Polska, Hiszpania). Oprawa TV 1029/1029, P3 76/76, tsc.
- Uwaga (nie mój obszar): EURO 2028 w scenariuszu gra się na stadionie klubu z Polski, a gospodarzami są Wielka Brytania i Irlandia
  (obiekt meczu kadr wybiera scena).

## #74 hala i plaża w 3D (poziom podstawowy): `MostOprawyFP` w ui/transmisja/most3d.tsx
- Ten sam most co 11 × 11: belka ligi halowej / plażowej (`BelkaHalowaTV` — wynik, okres, czas czystej gry, faule akumulowane,
  time-out wg `profilOprawyFP` sesji 3) w barwach `oprawaRozgrywekFP`, zamiast tabelki HUD (`mostOprawyAktywny()`); napisy pod belką:
  RZUT KARNY (zdarzenie 3D, co najmniej co 20 s) i TIME-OUT · DRUŻYNA (zmiana znacznika w tablicy). Spalonego w futsalu i piłce
  plażowej nie ma — brak napisu. Realizacja bez plansz (planszaSkladu „brak”) — bez napisów.
- KONTROLA `zrzuty_sesja7/most3d_hala_plaza.jpg` (MeczGrany3D, źródło próbne hali sesji 4): futsal — belka z faulami 3/5, karny,
  time-out (znacznik T); plaża — belka tercji bez fauli, karny. Podpięcie w Mecz3DFP — sesja 3 (wiadomość z sygnaturą). tsc czysto.

## Audyt unikalności głosów (23.12)
- `rozsunGlos`: tożsamość po DNA + roli (wcześniej po kluczu — ta sama osoba pod id i pod „Imię Nazwisko” była rozsuwana względem samej siebie i dostawała inny głos); ziarno rozsuwania z DNA; do 12 prób, po 4 kierunek losowy + rytm/intonacja (przy ścianie zakresu formantu stały kierunek wracał na tę samą kolizję).
- `Rozmowa.tsx`: zawodnik mówi z DNA (`r.dna`, wiek) i kluczem „Imię Nazwisko” — ten sam głos co w Wywiad3D/szatni. `Konferencja.tsx`: dziennikarz z DNA.
- `scripts/glosy/unikalnosc10.ts`: 10 sezonów, oba tryby — 5304 / 5667 osób z DNA: 0 identycznych wektorów, 0 rozjazdów jednej osoby pod 2 kluczami, po rozsunGlos 0 par < 1 JND (surowo ~0,01% par < 1 JND, min 0,5 JND). Komentatorzy — obszar sesji 3.
- Zwiad TTS (poprawione 23.12 noc): głosy w grze to wersje przetrenowane — karty modeli: gosia ← baza hifi_tts_92 (Hi-Fi TTS, CC BY 4.0, uznanie autorstwa), darkman i mc_speech ← baza rdh nl_BE (CC0); nagrania CC0 / domena publiczna. Zarzut „Lessac/Blizzard” z dyskusji rhasspy/piper-voices #94 dotyczy STARYCH wersji (opiekun: „Models are being retrained on a CC0 base”); nasze rewizje (9642c3d…, mc 97f2183…) już tego nie mają — przygotuj_modele.py odrzuca bass (lessac) i mls_6892 (ryan, NC). Alternatywy: RHVoice natan-pol CC0, magda-pol i alicja-pol CC BY 4.0, cezary-pol CC BY-NC-ND (odrzucony), silnik RHVoice GPL-2.0; Coqui pl/mai_female vits — licencja w .models.json „bsd-3-clause” (M-AILABS, nagrania PD); XTTS (CPML) i F5-TTS (NC) odrzucone; Kokoro bez polskiego.

## Spiker przez nagłośnienie obiektu (24.12)
- Było: filtr „stadion” ze stałym pogłosem 2,2 s i echem 0,21/0,47 s **plus** splot z IR obiektu (pogłos podwójnie, niezależny od stadionu); megafon wysyłany w pogłos trybun; „skromne” = tylko ciszej.
- Jest: `paSpikera()` (generator.ts) — barwa wg rodzaju (pełne ~120 Hz–9 kHz; tuby na słupach ~400 Hz–4,5 kHz z rezonansem; megafon ~500 Hz–3,2 kHz z przesterem — MODEL typowych przetworników) i opóźnione kopie z dalszych głośników z geometrii obiektu (343 m/s: trybuna naprzeciw 2 × odległość widza, słupy 40…95 m + odległość); pogłos tylko ze splotu z IR obiektu (ten sam most co hala, pkt 42). Megafon: bez echa i bez wysyłki w trybuny. Hala: echo robi IR hali. Plaża / plener: bez trybuny naprzeciw. Bez obiektu (menu, test) — dawny tor.
- Geometria z dźwięku meczu: `PoglosObiektu` + odległość, pojemność, hala (dzwiekMeczu → stan.ts → silnik `zObiektem`). Worker przebudowany.
- `scripts/glosy/spiker_obiekty.ts`: 6 obiektów (Ekstraklasa 31 tys. — echo 300 ms; II liga 5 tys. — 200 ms; IV liga, słupy — 190/350 ms; klasa C megafon; hala; plaża) ✓, pasmo < 250 Hz: pełne 35,7%, tuby 10,9%, megafon 7,3% ✓; próbki: `podglad/spiker/*.mp3` (PODGLĄD — nie do gry). Tester głosów OK, tsc czysty.

## Unikalność dialogów: konferencje, rozmowy 1:1, spiker (24.12)
- Pomiar: `scripts/dialogi/dialogi10.ts` — kariera menedżera botem przez 10 sezonów (konferencje — pytania i odpowiedzi, rozmowa 1:1 z zawodnikiem co tydzień, spiker na meczach domowych, cały rejestr rozmów przez podsłuch `sluchajTekstowRozmow`); miara jak audyt komentarza sesji 3 (zdania ≥ 30 zn.): powtórzenia w sezonie dosłownie, frazy „ozdobne” (bez liczb i nazw własnych — fakty nie są powtórką) i ta sama fraza u ≥ 2 osób; bramka językowa (lowca-bledow/korektor) na wszystkich zdaniach.
- Zmiana silnika: `Generator` (generatorRozmow/gramatyka) dostaje `osoba` (DNA mówiącego) — lekki idiolekt (upodobanie 0,7–1,3 z DNA) i pamięć własnych fraz osoby (kara wg nadwyżki nad najrzadziej użytym wariantem; bez ucięcia licznika i bez ścisłej rotacji, która synchronizowała zagnieżdżone wybory). Losowań tyle samo — parytet trybów bez zmian. Podpięte: dziennikarz (konferencja), rozmówca i trener (silnik rozmów), narracja sceny po DNA trenera (to gracz widzi scenę).
- Spiker: repertuar z DNA (własny zwrot + 2–3 z puli stylu) dla dopingu, brawa i pożegnania, rotacja wg numeru meczu domowego w sezonie; okrzyk przy golu zostaje znakiem spikera; nowe warianty wyjścia drużyn, zmian i frekwencji; podpis „Przy mikrofonie był…” w 4 wersjach (jedna na spikera).
- Dopisane warianty: wstępy stylów dziennikarzy, dopytania, odpowiedzi trenera na dopytania, opisy miejsc (siłownia, gabinet fizjo, boisko treningowe, linia boczna, szatnia), zamknięcia rozmów; poprawka „chwila radości / oddechu” → „chwila oddechu”.
- Wynik (10 sezonów, % zdań będących powtórką w sezonie; przed → po): pytania dziennikarzy 30,9 → 25,0 (ozdobne 40,1 → 26,4); odpowiedzi trenera na konferencji 27,5 → 25,5; narracja rozmów 47,4 → 30,5; trener w rozmowach 12,9 → 12,5; zawodnik w rozmowach 10,2 → 10,0; spiker ozdobne 91,8 → 85,2 (formuły spikera powtarzają się z natury — jak na prawdziwym stadionie). Bramka językowa: 5252 zdania, 2 uwagi (zamierzone „Hobby hobby, ale…”, „Granie granie, ale…”).
- Testy: parytet 17 i 18 OK, latka201 test_rozmowy ✓ (0 identycznych pełnych tekstów, determinizm, zapis), tsc czysty.
- **2.1.24 — wspólne frazy zawodników:** 192 zdania, które różni zawodnicy mówili słowo w słowo, mają warianty osoby `[@a|b|c]` (generatorRozmow/gramatyka: wybór stały z DNA mówiącego — idiolekt; bez losowania i pamięci fraz; bez DNA — dawny tekst). 10 sezonów (`dialogi10.ts`, rozmowa:zawodnik): par osób mówiących identyczne zdanie 1941 → 630, powtórki w sezonie 17,4 → 7,0 zdania (ozdobne 10,8% → 4,7%). Test `scripts/dialogi/test-warianty-zawodnikow.ts` (stary kod = warianty wyłączone): pary 127 → 35, determinizm, 0 składni na ekranie. Do poprawy osobno: „[Kawa z automatu|Woda w prysznicach|Wi-fi w klubie] znowu [nie działa|ledwo zipie|jest zimna]” (wspolne.ts) składa „Wi-fi … jest zimna”.

## Zgodność zapisów 2.1.19 — sekcja parytetu 217 (24.12)
Zapis z 2.1.19 (menedżer i zawodnik) → wczytanie → 10 dni → przełom sezonu: 0 zmian id i imion osób świata, 0 osieroconych slotów,
0 przemianowanych osób chronionych, DNA bez powtórzeń ✓. Zapisy wzorcowe: `scripts/parytet-trybow/dane/zapis2119_*.json.gz`.
**Naprawione 24.12 (2.1.21):** życie klubu gracza — osoba zapisana w s.zycieKlubu.osoby zachowuje imię (o ile indeks świata nie
przypisuje go nikomu innemu); goście zdarzeń omijają zajęte imiona przy narodzinach i trzymają imię z migawki strażnika.
Przypadek z 2.1.19: wolontariusz k2pu:zycie:wolontariusz:2 „Roman Adamczyk” → „Radosław Mazur” (48. dzień sezonu, kariera zawodnika).
Test: `npx tsx scripts/latka19/test-zycie-ciaglosc.ts` — 3 przełomy, oba zapisy 2.1.19 i nowa gra: 0 zmian imion (przed: 0 / 11 / 7).

## Punkt 6, cz. 3 (ambientCG, CC0): blacha trapezowa spodu dachów — materiały pod scenę wzorcową Lech–Cracovia (24.12)
Najpierw przejrzałem, co już mamy: niebo HDRI dzień, pochmurno, zmierzch i noc jako światło otoczenia sceny (cz. 1), beton i blachę Poly Haven (cz. 2), krzesełka (render z Blendera z mipmapą mozaiki), siatki bramek i piłkochwytów (tekstura wg kart producentów, oczko 12 cm) oraz tartan (`biezniaMesh`). Zrobiłem zrzuty MeczGrany3D przed zmianą (harness sesji 4, iPhone Pro Max 956×440, stała kamera narzędzi, 15:00 słońce i 20:30 noc). Najsłabiej wypadał spód dachów: na ujęciach „dach” i „trybuna” była to jednolita szara płyta z płatwiami, bo detal blachy Poly Haven ma odchylenie ~0,06 i rzut z góry.
- Weszło: profil fali z ambientCG `CorrugatedSteel009` (blacha trapezowa: AmbientOcclusion × Color, uśrednione do jednej fali). Zapisany jako PNG 256×4, 16 fal po 16 px, 96 B. Liczba fal to potęga dwójki, więc mipmapy uśredniają pełne fale. Przy 15 falach w narożnikach powstawała mora (słoje). Fale biegną w spadku dachu, prostopadle do płatwi, co 0,3 m (jak T-135/T-160). Położenie wzdłuż trybuny niesie atrybut `rodzaj` dachu (`DACH_FALE` + droga: na prostej t, na łuku promień × kąt, trybuny3d), więc nie trzeba UV ani nowego bufora. Gdy fala ma mniej niż ~3 px (`fwidth`), shader przechodzi w średnią, co usuwa mory z daleka. Średnia jasność bez zmian (dzień 154,5 → 154,0, noc 54,3 → 54,3).
- Słaby szczebel (`lekka`): bez fal, ten sam kod co dotąd (osobny klucz programu). Kamera TV: bez zmian (dach poza kadrem).
- Nie weszło: niebo HDRI (obecne z cz. 1 jest pełne, dzień, zmierzch i noc). Beton i stopnie (cz. 2 już z Poly Haven, z kamery TV bez różnicy). Krzesełka (kolor siedzi w geometrii i mozaice, tekstura tworzywa z ambientCG `Plastic*` nie byłaby widoczna przy 5–20 px na krzesełko). Siatka (ambientCG `Net00x` to siatki ogólne, nasza jest wg kart producentów bramek). Tartan (stadion w Poznaniu nie ma bieżni).
- Koszt: 1 tekstura 256×4 (~1 KB GPU z mipmapami), jedno próbkowanie tylko na spodzie dachu. `--wydajnosc` przed → po (SwiftShader, CPU dzielony z innym agentem, więc rAF nie jest miarodajny): wywołania i trójkąty bez zmian (683 / 2 196 337 Pro Max, 112–114 / 190 tys. słabe). CPU klatki 35,4 → 35,9 ms (Pro Max), 35,0 → 40,1 (SE 2), 44,7 → 35,0 (XR), 45,8 → 45,0 (Mali): w granicach szumu, bez trendu.
- Zrzuty: `zrzuty_sesja7/materialy_dach_dzien_przed_po.jpg`, `materialy_dach_dzien_wycinek_przed_po.jpg`, `materialy_dach_noc_przed_po.jpg`. Licencja: `LICENCJE/MAPA.md`, generator `scripts/generatory/blachaTrapezACG.py`.
