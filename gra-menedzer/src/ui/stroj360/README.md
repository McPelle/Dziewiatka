# Strój 360° (`src/ui/stroj360`)

Obracanie całego kompletu palcem (dotyk) albo myszą — wszędzie, gdzie gra pokazuje strój.

- `Stroj360.tsx` — komponent publiczny (bez three.js w paczce startowej):
  - `<Stroj360 komplety=[…] />` — podgląd wprost (profil zawodnika w trybie `kompakt`, zakładka Stroje klubu i reprezentacji, kreator klubu),
  - `<Okno360>` — pełnoekranowe okno, `<Dotknij360>` — dowolna miniatura otwierająca okno,
  - zapas 2D (`Obrot2D`): przód ↔ tył przeciąganiem, gdy nie ma WebGL lub scena 3D jeszcze się wczytuje. 2.1.23: obraz zastępczy od razu, płótno 3D przezroczyste do sprawdzenia pierwszej klatki (odczyt pikseli do bufora GPU i płot `fenceSync` — bez wstrzymania wątku), potem płynne przejście 2D → 3D (0,35 s).
- `StrojSvg` ma właściwość `podglad360` (`true` albo `{ komplety, start, zawodnik, tytul, … }`) — miniatura zostaje statyczna, dotknięcie otwiera okno 360°.
- `Widok360.tsx` + `scena360.ts` — leniwy kawałek 3D (tylko przez `import()`; sprawdzenie: `node scripts/paczka/graf.mjs --sciezka src/ui/stroj360/scena360.ts`).
  - postać z tego samego modelu co mecz (`zawodnik3d.stworzPostac`, twarz/karnacja/budowa z DNA, poza „stoi” ze studia ruchu),
  - projekt kompletu ze Studia strojów 3D (`wzorStroju.malujProjekt` + `malujRekawy` + `wlaczRekawy`): herb, producent, sponsorzy, naszywki ligi/UEFA, nazwisko i numer, numer na spodenkach, opaski, edycje,
  - tryb „sam strój” (niewidzialny manekin: bez ciała, widoczne wnętrze kołnierza i nogawek; 2.1.23: ta sama postać — przełącznik tylko ukrywa ciało i podmienia materiały koszulki, spodenek i getrów na wersję z wnętrzem, skompilowaną w bezczynności po pierwszym otwarciu: `TrybyPostaci`), „zimowy” (termo pod spodem, rękawiczki), bramkarz z długim rękawem i rękawicami,
  - gesty: przeciąganie poziome = obrót 360° z bezwładnością, pionowe = pochylenie (ograniczone) albo przesuw kadru po przybliżeniu, szczypanie/kółko = zbliżenie w stronę palca, dwuklik/dwukrotne stuknięcie = przód, klawiatura (strzałki, +/−, 0); auto-obrót do pierwszego dotknięcia,
  - kadry: przód, herb, rękaw (naszywka), plecy (nazwisko i numer), spodenki, getry i korki,
  - jeden wspólny `WebGLRenderer` (stos właścicieli: okno przejmuje kontekst, podgląd pod spodem zostaje jako obraz ostatniej klatki), pętla stoi, gdy widok jest poza ekranem / karta ukryta / nic się nie rusza, kontekst zwalniany 15 s po zamknięciu ostatniego podglądu.
- Pomiary w przeglądarce: `window.__stroj360.staty` (fps, ms na klatkę, wywołania, trójkąty, geometrie/tekstury; `etapy` — ms etapów ostatniej budowy postaci: model, teksturyStroju, budowaPostaci, warstwy, kompilacja, pierwszaKlatka, w niej klatkaJS — praca wątku — i klatkaGPU — czekanie na GPU; `rozgrzanie` — ms przygotowania drugiego trybu w tle; `msRenderera`), `__stroj360.ustaw(katStopnie, zoom)`, `__stroj360.pokaz("plecy")`.
- Pierwsze otwarcie: malowanie kompletu równolegle z wczytaniem modelu, tekstury postaci wgrywane do GPU w czasie kompilacji shaderów (`initTexture` przy `compileAsync`), mikrostruktura skóry i kołnierz 3D liczone w bezczynności po wczytaniu modelu w tle (`pilkarzModel.rozgrzejPostac`). Harness: `scripts/stroje3d/harness360.tsx?…&zwloka=8000` (otwarcie jak w grze — po wczytaniu w tle).
