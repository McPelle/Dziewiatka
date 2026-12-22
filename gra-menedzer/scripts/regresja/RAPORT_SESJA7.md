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

## Testy
- Parytet `scripts/parytet-trybow/tester.ts`, sekcje 200, 201, 202, 203, 210, 211, 215. Wszystkie zielone.
- Pełny przebieg testera parytetu (sekcje 1–77 i 200–215): 1267 sprawdzeń, 0 błędów, EXIT 0. Tester oprawy `scripts/oprawa-tv`: 790 sprawdzeń, 0 błędów. Tester band `scripts/banery-tv`: 1915 sprawdzeń, 0 błędów.
- `npx tsc --noEmit -p .` bez błędów. `npx esbuild scripts/parytet-trybow/tester.ts` bez błędów.

Zgodność z WSPOLNE_ZASADY: OK / odstępstwa: brak (hak w `Mecz3D.tsx`, sesja 4, i w `zapis.ts`/`swiat.ts`, sesje 1–2: każdy jedna linia, opisany w commicie; prawdziwe emblematy lig — konflikt zgłoszony w punkcie 5, nie rozstrzygnięty samodzielnie).
