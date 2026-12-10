# Studio graficzne — grafika gry poza meczem

Narzędzia do pracy w pętli **render → ocena wzrokowa (zrzuty) → poprawka → render** dla wszystkiego, co gracz widzi poza
meczem 3D: menu i ekrany kariery, portrety 3D, stroje, ikony. Mecz 3D (`Mecz3D.tsx`, `stadion3d.ts`) to osobne studio obrazu meczu.

Katalog roboczy (zrzuty, buildy): `scratchpad/studio_grafiki/` (albo `$STUDIO_TMP`).

## Pętle (od najszybszej)

| polecenie | co robi | czas |
|---|---|---|
| `node scripts/studio-grafiki/portrety.mjs <nazwa> [--duze] [--ile 24] [--kobiety]` | esbuild samego silnika twarzy (`src/ui/three/twarz3d.ts`) → siatka portretów różnych osób (wiek, kraj, rola, nastrój) → `portrety_<nazwa>.png` | ~30 s |
| `node scripts/studio-grafiki/portrety.mjs --realni "Cracovia,Legia Warszawa" [--mecz]` | twarze PRAWDZIWYCH osób generowane na podobieństwo (bez zdjęć, `src/data/cechyRealnych.ts`): portrety kadry przed/po, `--mecz` — modele meczowe 3D (głowy w szeregu) → `<klub>_przed/po.png`, `mecz_<klub>_…png` | ~1–2 min |
| `node scripts/stroje3d/zrzuty360.mjs <nazwa> [--zrodla <kopia>] [--urzadzenie iphone\|pixel7] [--cpu 4] [--tylko …]` | okno stroju 360° (harness bez buildu gry): cała postać, zbliżenie kołnierza, getry; scenariusze kołnierzy, termo, getrów, mrozu; fps obrotu palcem → `$S/stroje3d/<nazwa>/` (README w `scripts/stroje3d/`) | ~1–2 min / scenariusz |
| `node scripts/studio-grafiki/katalog.mjs <nazwa> [--dpr 2] [--s ladowanie\|komplet] [--timeout ms]` | (`--s komplet`: naszywki bez tła, śliniak Betclic 3D liga/puchar, getry 2D) katalog systemu wizualnego bez stanu gry: wszystkie ikony, kafelki, zakładki, sekcje, pusty stan, ekran ładowania, stroje (każdy wzór, przód/tył z numerem i nazwiskiem, bramkarz) → `katalog_<nazwa>.png` | ~15 s |
| `npx tsx scripts/naszywki-reprezentacji/tester_edycje.ts --arkusz <katalog>` | (#1162 E) przyszłe edycje turniejów: logo edycji, naszywka na rękaw na 4 tłach, maskotki, hasło (generator `naszywkiReprezentacji/tozsamosc.ts` + `maskotka.ts`) → `arkusz_edycje_E15.html` (zrzut Playwright DPR 1) | ~10 s |
| `node scripts/studio-grafiki/katalog.mjs <nazwa> --s zblizenia --zblizenia --urzadzenie iphone\|pixel7 --dpr 3 --czekaj 40000` + `python3 scripts/studio-grafiki/generatory/zblizenia_strojow.py <przed> <po> <arkusz.png>` | zbliżenia oznaczeń stroju (pierś, plecy, rękaw, spodenki; 2D miniatura i 3D z teksturą meczu) — każdy kadr `[data-zbl]` osobno → `zblizenia_<nazwa>/`, arkusz przed/po w natywnej rozdzielczości | ~40 s / urządzenie |
| `bash scripts/studio-grafiki/szybki.sh` + `node scripts/studio-grafiki/studio.mjs <nazwa> [--dpr 2] [--tylko menu,kariera] [--klub "Lech Poznań"]` | cała gra zbudowana esbuildem (react-native → react-native-web, kilka sekund, mało RAM) → przejście: menu, nowa kariera, wybór klubu, Klub, Skład, profil zawodnika, Tabela, Terminarz, Transfery, Więcej, Stroje → `<nazwa>/NN_ekran.png` + `arkusz.png` (miniatury do oceny jednym spojrzeniem) | ~2–3 min |
| `node scripts/studio-grafiki/sceny3d.mjs <nazwa> [--profile iphone,android,desktop]` (po `szybki.sh`) | sceny 3D poza meczem: **Rozmowa** (profil → Porozmawiaj), **Biuro trenera** (menu po zapisie kariery), **Konferencja** (wstrzyknięta przez hak `__dz`) na profilach urządzeń + wywołania rysowania i trójkąty na klatkę → `<nazwa>/<profil>_sceny3d_*.png`, `sceny3d.json`. To samo w `studio.mjs … --tylko kariera,sceny3d [--profil android]` | ~4 min / profil |
| `bash scripts/studio-grafiki/buduj.sh` + `studio.mjs <nazwa> --katalog <strona>` | build wydania (expo export + `scripts/build-strona.mjs`) i te same zrzuty na nim | ~5–10 min, dużo RAM |

Szybki build to tylko podgląd (bez service workera i podziału paczki); rozstrzyga build wydania i bramka
`scratchpad/bin/bramka_strona.sh`.

## System wizualny (co jest gdzie)

* `src/ui/styl.ts` — paleta `K`, gradienty `G`, style `st` (karty, przyciski, chipy, arkusze), `animWejscie` (wejście kart:
  opacity + uniesienie 8 px, CSS przez react-native-web), cyfry o stałej szerokości w całym UI (`tabular-nums`).
* `src/ui/motyw.ts` — barwy klubu w karierze (zmienne CSS: akcent, przyciski, poświata, znak wodny herbu).
* `src/ui/komponenty.tsx` — klocki: `Sekcja`, `SiatkaKafli`, `PustyStan`, `WierszKarta`, `Zakladki`, `OcenaOVR`…
* `src/ui/Ikona.tsx` — **spójne ikony wektorowe** (własne ścieżki 24×24, kreska + półprzezroczyste płaszczyzny, kolor motywu)
  zamiast emoji: `Ikona`, `IkonaLubEmoji` (emoji → ikona z mapy `EMOJI`, inaczej emoji), `KafelIkony` (ikona w pudełku 3D),
  `TekstZIkona` (wiodące emoji napisu → ikona). Nowe emoji w UI: dopisać do `EMOJI` (i ewentualnie ścieżkę do `IKONY`).
* `src/ui/EkranLadowania.tsx` — ekran ładowania (poświata, „oddech” logo, pasek z blaskiem).
* `src/ui/StrojSvg.tsx` — stroje 2D: bryła (walec), splot tkaniny, szew, prążki getr, numery z obwódką w drugiej barwie,
  nadruki na wzorzystych strojach z konturem.
* `src/ui/three/twarz3d.ts` — portrety 3D (shader skóry, oczy, brwi, włosy, tło studyjne); po zmianie wyglądu podbić
  `WERSJA` w `twarzParametry.ts` (klucz pamięci podręcznej portretów w IndexedDB).

## Bramka jakości (audyt ekranów + sceny 3D) — jedno polecenie

```bash
bash scripts/studio-grafiki/bramka.sh <nazwa> [--porownaj <katalog poprzedniego audytu>] [--katalog <build wydania>]
```

* Bez `--katalog` robi szybki build (`szybki.sh`), serwuje go lokalnie i uruchamia oba studia. Raport zbiorczy:
  `<studio>/<nazwa>/index.html`. Kod wyjścia 1 = bramka nie przeszła.
* `audyt.mjs` — **studio grafiki** na profilach iPhone 390×844 i Pixel 7 412×915: menu, nowa kariera, wybór klubu, start,
  wszystkie zakładki, „Dalej”. Na każdym ekranie:
  * zrzut i różnica pikseli względem poprzedniego przebiegu (`--porownaj`, obraz różnic, % pikseli);
  * ucięte teksty, kontrast poniżej WCAG AA (4.5:1 / 3:1 duży tekst; tło z jednolitych przodków), cele dotyku < 44 px
    (z wyjątkiem 32+ px z wolnym obszarem);
  * płynność: dotknięcie→klatka (Event Timing), długie zadania, CLS, klatki przewijania (CPU ×2 przez CDP);
  * menu: lista przycisków po przewinięciu do końca nigdy nie wjeżdża na logo;
  * budżet paczki startowej (`--budzet-kb`, domyślnie 9000 kB).
* `../studio-meczu/sceny.mjs` — **studio silnika 3D** dla scen tła: kinowe ujęcia menu (lista `--ujecia id@godzina`) — klatki
  (mediana, p95), CPU ×4, wywołania rysowania i trójkąty na klatkę, liczba kontekstów WebGL, pamięć JS, test utraty kontekstu.
  Progi: `--maks-rysowan`, `--maks-trojkatow`, `--maks-pamiec-mb`.
* Wymuszanie ujęć i pory: `localStorage.dz_ujecie`, `localStorage.dz_test_godz` (szczegóły: `scripts/grafika/README.md`).

## System wizualny 2 (src/ui/ds)

* `ds/tokeny.ts` — odstępy `ODST`, promienie `PROM`, cel dotyku `DOTYK` (44), kolory `KOL`, typografia `TYP`, cienie `CIEN`,
  gradienty `GRAD`, czasy i krzywe ruchu `RUCH`.
* `ds/ruch.ts` — animacje CSS tylko transform/opacity (`anim("kartka" | "gwizdek" | "siatka" | "zrywanie" | …)`), limit klatek
  30/60 (`limitKlatek`, `petlaKlatek` z pauzą w tle), szanowanie „ogranicz ruch” i trybu lekkiego.
* `ds/klimat.ts` — pora dnia + dzień meczowy + zima → warstwa tła `--dz-klimat` (podpięta w `styl.ts` → `st.ekran`, liczona w App
  tylko przy zmianie dnia lub godziny).
* `ds/komponenty.tsx` — `NaglowekEkranu`, `Karta`, `Przycisk`, `Odznaka`, `KafelStat`, `Tabela`, `ListaLeniwa`, `WykresSlupki`,
  `WykresLinia`, `PasekPostepu`, `Szkielet`, `Okno`, `KartkaKalendarza`, `Gwizdek`, `SiatkaBramki` + reeksport starych klocków.
* **Przełączenie ekranów innych autorów** (Trening, Akademia, Sztab, Życie klubu, Sponsorzy, Sklep, Murawa, Stroje, GrafikaTV):
  zamienić import `./komponenty` na `./ds` (te same nazwy działają), nagłówek ekranu na `<NaglowekEkranu tytul=… podtytul=… />`,
  surowe `View` z `st.karta` na `<Karta>`, przyciski na `<Przycisk rodzaj="glowny|drugi">`, długie listy na `<ListaLeniwa>`;
  kolory i odstępy z `KOL`/`ODST` zamiast liczb. Tło ekranu (`st.ekran`) dostaje klimat automatycznie.

## Studio rozmów 3D (`rozmowy3d.mjs`, podgląd `podglad/rozmowy3d.tsx`)

Konferencja prasowa i rozmowa z zawodnikiem bez kariery: macierz szczebel (1, 3, 5, 7, 9) × chwila (plan ogólny, pytanie,
odpowiedź, reakcja sali, unik). Wypowiedzi przez prawdziwy `mow()` — usta postaci sterowane tym samym sygnałem co w grze.
`--bez-budowy --bud <katalog>` — gotowy podgląd (np. zbudowany ze starych źródeł → zrzuty „przed”). Szczegóły: `scripts/zywe-postacie/README.md`.

## Przejścia i nagłówki (#69)

* `src/ui/ds/przejscia.tsx` — **system przejść**: `przejdz(akcja, motyw)` zmienia ekran za kurtyną (ukośny panel w barwach
  klubu lub granat-złoto gry, paski na krawędzi natarcia, herb/tarcza z podpisem na środku; nowy ekran montuje się pod
  zasłoną). `<KurtynaPrzejsc />` jest zamontowana raz w `App.tsx` nad wszystkim. `PrzejscieZakladki` — belka w barwach klubu
  przy zmianie zakładki kariery, kierunek wg kolejności zakładek. Tylko transform/opacity przez Web Animations API (kompozytor,
  ruch nie zacina się, gdy JS montuje ciężki ekran); „ogranicz ruch” → krótkie przenikanie / brak animacji zakładek.
  Nowe przejście ekranu: `przejdz(() => setEkran(x), { ...MOTYW_GRY, podpis: "…", kierunek: -1 })`.
* `src/ui/ds/naglowki.tsx` — **wspólny renderer nagłówków** `BelkaEkranu` (ekrany poza karierą: Nowa kariera, Wczytaj grę,
  Szybki mecz, Wyzwania): szalik barw, złota linia, tarcza gry/herb, nadtytuł-marka, tytuł `TYP.h2`, ikona wektorowa,
  „Wstecz” 44 px, `env(safe-area-inset-top)`. Nowy ekran pełnej strony → `BelkaEkranu` zamiast własnego paska.
  `BelkaEkranu wewnatrz barwy={paletaKlubu(…)}` — ekrany „Więcej” w karierze (herb, barwy klubu). `NaglowekArkusza` — nagłówek
  okien wysuwanych (uchwyt, ikona w kafelku, nadtytuł-klub, tytuł, ✕ 44 px): Finanse, Sztab, Akademia, Trening, Dziennik.
  Kurtyna: `motyw.obraz` (adres herbu) jest wczytywany i dekodowany przed startem (maks. 350 ms) — herb widać od pierwszej klatki.
* `src/ui/ds/ekrany.tsx` (etap 3) — klocki zakładek kariery: `NaglowekZakladki`, `KafelSkrotu`, `TytulSekcji`, `ZnakWyniku`,
  `LegendaStref`, `PasekArkusza`, `kwotaSkrot`.
* `src/ui/ds/ekranyGry.tsx` (etap 4) — klocki pozostałych ekranów: `PasekLiczb` (tablica 2–4 liczb; w arkuszach pod
  `NaglowekArkusza`: Finanse, Sztab, Trening, Akademia; Taktyka, Sponsorzy), `KartaWyboru` (wiersz wyboru: liga, województwo,
  grupa, klub, zapis — znak, tytuł, podtytuł, pigułka akcji, kaskada), `PrzyciskMenu` (kafle menu startowego, złoty/granat),
  `TablicaMeczu` (zestawienie meczu jak grafika TV: herby, VS albo wynik — przedmecz, raport meczu, Szybki mecz), `KrokiKreatora`
  (Liga → Grupa → Klub), `ChipIkony` (chip 44 px z ikoną wektorową i licznikiem: Reprezentacje, Sponsorzy, tryby gry),
  `Przelacznik` (wł./wył., cel 44 px). Nowy ekran poza zakładkami → te klocki zamiast własnych kart, chipów i nagłówków.

Generatory:

| polecenie | co robi |
|---|---|
| `node scripts/studio-grafiki/generatory/przejscia.mjs <wy> [--katalog <build>] [--profil iphone\|android\|oba] [--tlo-2d] [--cpu 4] [--ogranicz-ruch] [--wolniej 3]` | nagrywa prawdziwe klatki (CDP screencast) przejść: menu→Wczytaj, menu→Nowa kariera, wybór klubu→kariera, zakładka, kariera→Menu, Kontynuuj → taśmy `<profil>_<scena>_tasma.png` z czasem klatek + płynność rAF (`przejscia.json`, `index.html`) |
| `node scripts/studio-grafiki/generatory/ekranyKariery.mjs <wy> [--katalog <build>] [--profil …] [--wiecej "Finanse,Sztab"]` | start kariery bez samouczka → sześć zakładek i wybrane ekrany „Więcej” (stałe nazwy do porównań przed/po); `--etap3` — zakładki + profil + Dziennik + Mój klub, każdy też przewinięty (`*_dol.png`); `--etap4 [--zapis <zapis.json>]` — menu (puste i z karierą), kreator (start, województwo, grupy III ligi, kluby), Szybki mecz, przedmecz, Wyzwania, Wczytaj, raport meczu z ocenami, Taktyka, Więcej, Trening, Akademia, Sztab, Finanse, Sponsorzy, Reprezentacje |
| `node scripts/studio-grafiki/generatory/ekranyEtap5.mjs <wy> [--katalog <build>] [--profil iphone\|android\|oba\|wszystkie] [--zapis <zapis.json>] [--tylko "frag1,frag2"]` | etap 5 (#69): wstrzyknięty zapis kariery → ładowanie, wiadomości, konferencja, negocjacje transferu/kontraktu, rozmowa, każdy kafel „Więcej” (góra + `_dol`), puchary kraju/europejskie, podgląd ligi i klubu, strony Mój klub, widżety otoczenia, pusty stan i ekran błędu; na każdym ekranie pomiar (kontrast < AA, ucięty tekst, cele < 44 px, emoji w przyciskach, tekst poza ekranem, przewijanie w bok) → `pomiar.json` + `pomiar.txt` |
| `node scripts/studio-grafiki/generatory/ekranyMenu.mjs <wy> [--katalog <build>]` | zrzuty ekranów wychodzących z menu (iPhone + Pixel 7, DPR 2) po zakończeniu kurtyny — para przed/po przez `porownanie.mjs` |
| `python3 scripts/studio-grafiki/generatory/logoGry/komponuj.py arkusz\|wepnij …` (+ `geometria.py`, `render.py` w Blenderze) | **logo gry / herb „Dziewiątki” w 3D**: geometria 2D (wektor Inkscape) → render Cycles (złoto, emalia, chrom, piłka, murawa) → ikony iOS/Android/PWA, favicon, logo w menu (`HerbZywy`) jednym poleceniem `wepnij N`; arkusz wersji 1024/180/64/32 + ekran iPhone’a. README: `generatory/logoGry/README.md` |

Uwaga: wszystkie narzędzia studia biorą wolny port od systemu (`--bind 127.0.0.1`) — losowy port 8xxx trafiał w serwery
innych agentów i zrzuty pokazywały cudzy build.

## Interfejs: chowany pasek, zamknięcie okien, przejścia podstron (paczka 6, 9.12)
* `src/ui/ds/chowanyPasek.tsx` — `ObszarZChowanymPaskiem` (App.tsx, zakładki kariery na telefonie i tablecie pionowo): przewijanie w dół chowa dolny pasek, w górę / do góry listy — pokazuje (jak iOS/Android). Tylko transform na kompozytorze, rezerwa miejsca zmienia się raz i pod paskiem; schowany pasek wyjeżdża też poza strefę „home” (`env(safe-area-inset-bottom)`); histereza 28/18 px, blokada 320 ms, krótka lista — pasek zostaje, odbicie gumki iOS ignorowane; „ogranicz ruch” — bez animacji. `useChowanyPasek()`, `pokazPasekDolny()`, zdarzenie `dz-pokaz-pasek` (używają go `ekranyEtap5.mjs`, `ekranyKariery.mjs` i tester przewijania przed kliknięciem zakładki). Mecz 3D jest oknem nad wszystkim — pasek go nie zasłania.
* `src/ui/ds/zamknij.tsx` — `PrzyciskZamknij`: wektorowy ✕ (ikona `zamknij`, nie znak czcionki — na części Androidów brak glifu), jasne kółko z obrysem, 44 px. Używają go `PasekArkusza`, `BelkaEkranu`, ds `Okno`, Przewiń kalendarz, karta klubu na mapie województwa. `PasekArkusza numer={…}` — numer na koszulce w pasku profilu zawodnika (#1039). `st.zaslona`: odstęp od wycięcia u góry i z boków (safe-area).
* `WejscieStrony` (`ds/przejscia.tsx`) — belka w barwach klubu i wjazd treści przy otwarciu podstrony „Więcej” (Sponsorzy, Stroje, Puchar, Reprezentacje…) i przy powrocie do kafli (#1013).
* Tester: `scripts/przewijanie/tester.mjs --tylko pasek`; silnik 307–309: `scripts/interfejs/tester.ts` (README tamże).

## Generatory stadionu (karta klubu → „Stadion z lotu ptaka”, projekt trybuny, otoczenie)

| polecenie | co sprawdza |
|---|---|
| `node scripts/studio-grafiki/generatory/macierzStadionow.mjs <wy> [--ile 50] [--ziarno 1] [--lista plik.json] [--ujecia ptak,glowna,bramka] [--bez-poza]` | **macierz ujęć**: losowe N klubów ze wszystkich szczebli (lista: `generatory/stadiony/lista.ts`) × ujęcia zwiedzania w prawdziwym `Stadion3DWidok` (iPhone). Błąd: zapas zamiast 3D (`window.__dzAwaria3D`), brak canvasu / SVG w kadrze, brak trybun w scenie (`window.__dzStadionInfo`), czarny/biały kadr, mało zieleni w dzień. Pierwszy klub startuje 3000 px pod ekranem i jest przewijany po 35 s (dawny błąd strażnika startu). Wynik: `macierz.html`, `macierz.json` (na bieżąco), `arkusz.png` |
| `node scripts/studio-grafiki/generatory/trojkatyStadionu.mjs <wy> [--mecz] [--lekka] [--kluby "Nazwa:poziom:poj,…"]` | **budżet trójkątów stadionu**: trójkąty w scenie wg części (nazwy siatek `trybuna:<bok>`, `kibice`, `kibice3d`, …) i faktycznie narysowane w klatce (`renderer.info`, po LOD) + wywołania rysowania. `--mecz` = scena meczu z widzami (90% pojemności, harness `#mecz=1`) i kamera TV jak w Mecz3D (ujęcia tv, bramka, gora). `--hash "pora=2026-12-05&godz=14:00&goscie=#1a4b9c_#ffffff"` — pora roku ze studia pogody (kurtki, czapki, szron) i sektor gości; ujęcia kibiców: `trybuna` (teleobiektyw ~28 m), `blisko` (pierwsze rzędy, kibice 3D), `mlyn`, `goscie` (ubiór kibiców: `scripts/kibice-kolory/README.md`). Cel telefonu: ≤ ~380 tys. trójkątów w klatce. Wynik: `trojkaty.json` + zrzuty Duże areny i dachy: `--kluby "Real Madryt:1:83186:Estadio Santiago Bernabéu"` (4. pole = obiekt), ujęcia `ukos,orbita,lotptaka` (murawa pod dachem z lotu ptaka / orbita podglądu), `--hash "deszcz=1&pas=1"` (dach rozsuwany zasunięty, obrys pasa), `--profil android`, **`--przed HEAD`** — ta sama scena ze stanu gita (pliki stadionu) → zrzuty „przed” do `porownanie.mjs` |
| `node scripts/studio-grafiki/generatory/stadionWGrze.mjs <wy> [--klub …] [--katalog <szybki>]` | ta sama sekcja w całej grze (szybki build): karta klubu → stadion po 35 s czytania karty; kod 1, gdy zamiast 3D jest rysunek zapasowy |
| `node scripts/studio-grafiki/generatory/projektTrybuny.mjs <wy> [--klub …] [--katalog <szybki>]` | okno „Projekt trybuny”: duch bryły w 3D, plan z góry, przeciągnięcie na boisko (czerwony + blokada przetargu), „Do boku” i obrót |
| `npx tsx scripts/studio-grafiki/generatory/stadiony/kolizjeOtoczenia.ts [--json]` | plan otoczenia OSM wszystkich klubów: nic stojącego (budynki, płoty, żywopłoty, auta, utwardzenia, parkingi, „boiska obok” z bramkami) na murawie |
| `npx tsx scripts/studio-grafiki/generatory/stadiony/kolizjeBoiska.ts [--json f] [--klub X] [--proba K] [--obie-pojemnosci] [--pelna] [--deszcz] [--bez-uefa\|--tylko-uefa] [--duze]` | **kolizje całej sceny stadionu z boiskiem** (wszystkie kluby polskie i UEFA): żadna bryła > 0,3 m na murawie ani w pasie bezpieczeństwa 6 m / 7,5 m (FIFA/UEFA, PZPN); w pasie tylko wyposażenie oznaczone `oznaczWyposazenie()` (stadion3d.ts), nad murawą tylko bramki, chorągiewki i zasunięty dach rozsuwany. Atrapa DOM/canvas/Image do budowy scen w Node: `stadiony/atrapaDom.ts`. `KOL_DBG=1` — trójkąty |
| `npx tsx scripts/studio-grafiki/generatory/stadiony/pojemnosc3d.ts [--json f] [-v]` | ile krzesełek naprawdę stoi w 3D względem pojemności (2–99 tys., Narodowy, Lech, Legia…); duże areny z `src/data/ksztaltyDuzychStadionow.ts` (±5%, pierścienie, narożniki, dach) i WSZYSTKIE kluby gry > 36 tys. (Polska + UEFA, ±15%, ten sam wybór kształtu co scena: `ksztaltRealny` w `ui/three/ksztaltTrybun.ts`) |
| `npx tsx scripts/studio-grafiki/generatory/stadiony/testerUkladu.ts` | `engine/ukladTrybun.ts` (położenie nowej trybuny, kolizje, pas bezpieczeństwa FIFA/UEFA, widoczność ≤ 190 m) i plan reklam sponsorów na stadionie |

Własny katalog szybkiego buildu (inni agenci przebudowują wspólny `szybki/`): `bash scripts/studio-grafiki/szybki.sh <katalog>` + `--katalog <katalog>`.

## Responsywność: telefon / tablet / komputer (macierz zrzutów i płynności)

* `profile.mjs` — wspólne profile urządzeń: `iphone-se`, `iphone`, `iphone-max`, `android` (Pixel 7), `galaxy-s` (S24),
  `android-slaby` (Galaxy A14, CPU ×4), `ipad`, `ipad-poziom`, `laptop` (1280×800), `desktop` (MacBook 1440×900), `fullhd`
  (1920×1080, mysz). `audyt.mjs --profile …` (domyślnie iphone,android; grupy `telefony|tablety|komputery|wszystkie`).
* `node scripts/studio-grafiki/responsywnosc.mjs <nazwa> --katalog <szybki build> [--profile wszystkie] [--ekrany …] [--porownaj <przed>]`
  — macierz kluczowych ekranów (menu, pulpit, kadra, taktyka, terminarz, tabela, transfery, stadion 3D, mecz) na każdym profilu
  + płynność (przewijanie kółkiem/dotykiem, długie zadania, kl./s scen 3D, rozdzielczość płótna). Zapis kariery wstrzykiwany do
  IndexedDB (jeden stan dla wszystkich profili). Arkusze `arkusz_<profil>.png` (przed | po). System układu: `scripts/responsywnosc/README.md`.

## Restart w trakcie konferencji: pamięć, WebGL i pasek nowej wersji (9.12)
- `node scripts/konferencja-restart/pamiec.mjs [--cykle 6] [--lekka 1|0] [--profil iphone|android]`: kolejne konferencje i rozmowy 3D bez kariery, na podglądzie z `studio-grafiki/podglad` i urządzeniach ze `studio-meczu/urzadzenia.mjs`. Po każdej scenie mierzy stertę, RSS karty i GPU, żywe obiekty WebGL (tekstury, bufory, programy, FBO), konteksty, workery, AudioContext i `blob:`. Symuluje też utratę kontekstu WebGL jak na iOS: scena musi się odbudować.
- `node scripts/konferencja-restart/pasek.mjs [--strona DIR] [--stara]`: prawdziwy service worker wydaje łatkę w trakcie konferencji. Sprawdza pasek „Nowa wersja gry jest gotowa”, czarną skrzynkę przyczyny restartu i awarię karty (`Page.crash`) z wznowieniem.
- Opis: `scripts/konferencja-restart/README.md`.

## Rezerwy klubów: ekran Skład → Rezerwy i sekcja rezerw (9.12)

- `npx tsx scripts/rezerwy/zapis.ts <e.json> --tryb E` i `… <rez.json> --tryb REZ` + `node scripts/rezerwy/zrzuty.mjs <wyjście> --katalog <build_szybki> --zapis-e e.json --zapis-rez rez.json [--profil iphone,android]` — ekran „Rezerwy” (plan zejść na mecz, kandydaci ze statusem przepisów, kadry i przesunięcia, liga rezerw, zasady) oraz panel sekcji rezerw i Więcej → Sponsorzy / Sklep kibica dla trenera rezerw, strona po stronie (DPR 2) + `pomiar.json`. Tester przepisów i siły rezerw: `scripts/rezerwy/README.md`.

## Oprawa TV meczu — wszystkie rozgrywki (#74, `scripts/oprawa-tv/`, `scripts/oprawa-kadr/`)
Grafiki transmisji: belka wyniku (zegar MM:SS, klapka wyniku, doliczony, karne), plansze składu (pół/pełny ekran, lista),
rezerwowi, sędziowie, belki gola (po powtórce) / kartki / zmiany z tablicą sędziego technicznego, VAR (sprawdzanie → decyzja),
stinger powtórki, plansze przerwy i końca ze statystykami — w barwach rozgrywek (krajowe od klasy B, STS PP, Superpuchar,
PP ZPN, LM/LE/LK z eliminacjami, kadry i turnieje świata). Silnik: `src/engine/realizmMeczu/oprawaTV/`, UI: `src/ui/realizm/oprawaTV/`,
skórki turniejów reprezentacji: `src/ui/transmisja/kadry/` (gałąź `czyKadry(o)` we wspólnych komponentach).
- `npx tsx scripts/oprawa-tv/tester.ts [--szybko]` — komplet grafik każdych rozgrywek (XI, numery, kapitan, (M), sędziowie, statystyki).
- `npx tsx scripts/oprawa-kadr/tester.ts [id…] [--szczegoly]` — 29 scenariuszy kadr, wszystkie 27 rodzin skórek (mecz drogą „Obejrzyj”).
- `node scripts/oprawa-tv/buduj_podglad.mjs KAT` / `node scripts/oprawa-kadr/buduj.mjs KAT` + `node scripts/oprawa-tv/zrzuty.mjs --url file://KAT/podglad.html --wyjscie ZRZUTY [--scen id,id] [--orient pion,poziomo]` + `python3 -I scripts/oprawa-tv/arkusz.py ZRZUTY` — arkusze 390×844 i 844×390 (DPR 2), przez `kolejka.sh ciezka`.
Szczegóły: `scripts/oprawa-tv/README.md`, `scripts/oprawa-kadr/README.md`.
