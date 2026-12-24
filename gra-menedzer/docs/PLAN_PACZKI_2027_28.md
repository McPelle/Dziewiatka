# Plan paczek aktualizacji świata na przełom 2026/27 → 2027/28 i przegląd luk danych (sesja 7, 24.12.2026)

Zasada bez zmian (`src/engine/aktualizacjaSwiata/rocznik/README.md`): każda zmiana ma źródło **oficjalne** (komunikat klubu,
PZPN / ZPN, Ekstraklasa S.A., UEFA, IFAB); bez źródła — nic nie zmieniamy, wpis do `luki`. Nowych typów źródeł nie dodajemy.
Paczka wchodzi przy nowej grze i przy wczytaniu zapisu (idempotentnie, `aktualizacjaSwiata.paczka`), zmiana czeka na swój dzień
(`data`) albo sezon (`odSezonu`), klub gracza jest pomijany.

## 1. Harmonogram paczek (zależny od kalendarza publikacji, nie od nas)

| Paczka | Kiedy (najwcześniej) | Zawartość | Źródło oficjalne | Narzędzie |
|---|---|---|---|---|
| 2 | po 25.02.2027 (koniec okna zimowego lig zawodowych, 1–25.02.2027) | transfery zimowe Ekstraklasy, I i II ligi z datą potwierdzenia; zmiany trenerów I–II 2027 | komunikaty klubów, ekstraklasa.org, 1liga.org/2liga (gdy dostępne bez zapory) | `scripts/transfery-roszady` (migawki w oknie → scalenie po zamknięciu) |
| 2a | po 10.04.2027 (koniec okna amatorskiego) | ewentualne zmiany w III lidze i niżej — tylko gdy jest komunikat ZPN / klubu | komunikaty ZPN, klubów | ręcznie, `reczne/2026-27/*.csv` (wzór `_wzor`) |
| 3 | po zgromadzeniu IFAB (AGM, zwykle marzec 2027) | zmiany Laws of the Game 2027/28 (`odSezonu: 2027`) | theifab.com — „Laws of the Game 2027/28” | ręcznie do paczki + `przepisyPzpn` |
| 4 | po ostatnich kolejkach i barażach 2026/27 (maj–czerwiec 2027) | skład lig 2027/28 wszystkich szczebli: awanse, spadki, baraże, nowe kluby (pełne dane), wycofania | PZPN (centralne), 16 ZPN (komunikaty WG / uchwały o składach grup) | `scripts/nowy-sezon` (`tryby/sezon.ts`, `kompletnosc.ts`), herby nowych `py/herby_nowych.py` |
| 5 | czerwiec–lipiec 2027 | nazwy lig i sponsorzy tytularni 2027/28, uchwały PZPN (młodzieżowiec, limity kadr, lista A/B, licencje), regulaminy UEFA (LM/LE/LK 2027/28), terminy okien 2027/28 | Ekstraklasa S.A., PZPN (uchwały Zarządu), UEFA (regulations) | `konfig/sezony/2027-28.json` (pola „doPotwierdzenia”) → paczka `odSezonu: 2027` |
| 6 | po 08.09.2027 (koniec okna letniego lig zawodowych) | transfery letnie 2027 E/I/II, trenerzy na start 2027/28 | jak paczka 2 | `scripts/transfery-roszady` |

Do potwierdzenia w `konfig/sezony/2027-28.json` (dziś szablon z 2026/27, daty +1 rok): id sezonu 90minut, slugi lig TM, okna
PZPN, nazwy sponsorów, liczebność lig i grup III ligi, młodzieżowiec (rocznik, liczba), limity kadr / lista A / lista B, kalendarz.

## 2. Zgodność ze starszymi karierami

* Zapis z dowolną starszą paczką (albo bez `aktualizacjaSwiata`) dostaje zaległe paczki raz, przy wczytaniu (krok migracji
  w `ui/zapis.ts`; błąd migracji nie gubi zapisu — SIL-004).
* Kariera, która już przeszła do 2027/28 zanim paczka 4 powstała: skład lig gry jest już rozegrany przez silnik (awanse z tabel
  gry) — paczka 4 **nie przestawia** lig w trakcie, tylko pomija z powodem „świat gry poszedł inną drogą” (jak dziś transfery).
  Do decyzji: czy kluby nowe w prawdziwym świecie mają wejść do puli klubów od kolejnego sezonu gry (propozycja: tak, przez
  `tryby/kompletnosc.ts` — pełne dane albo wcale).
* Testy na każdą paczkę: parytet sekcja 215 (`--tylko 215`), `scripts/aktualizacja-swiata/e2e.ts` (dziś 13/13 na paczce testowej
  nr 900), `tester-zywy-swiat.ts` (W1–W8), `nowy-sezon/tester.ts` przy paczce 4.

## 3. Przegląd luk danych (stan dokumentów `docs/LUKI_*.txt` i paczki 1)

| Luka | Gdzie opisana | Stan / co może ją zamknąć |
|---|---|---|
| Transfery zimowe 2026/27, trenerzy XII 2026 | paczka 1 `luki` | paczka 2 (po 25.02.2027); trenerzy XII sprawdzeni 23.12 — brak zmian |
| Skład lig 2027/28 | paczka 1 | paczka 4 |
| Nazwy lig / sponsorzy 2027/28, uchwały PZPN 2027/28, regulaminy UEFA 2027/28, IFAB 2027/28 | paczka 1 | paczki 3 i 5 |
| Twarze prawdziwych osób bez legalnego zdjęcia (Ekstraklasa: 370 z 532) | `LUKI_P11.txt`, `LUKI_P8.txt` | tylko wolne licencje z Commons/Wikidanych; limit 429 — bez obchodzenia |
| Wikimedia API 429 (16–17.12) | `LUKI_P4.txt` | ponawiać z przerwami, maks. 1 zapytanie/s |
| Doszkalanie trenerów, podręcznik licencyjny III ligi | `LUKI_119.txt`, `LUKI_P13.txt` | częściowo zamknięte (Konwencja Trenerska PZPN 2025) |
| Superpuchar UEFA od 2027 (termin, stadion) | `LUKI_P3.txt` | regulamin UEFA 2027/28 (paczka 5) |
| Oprawa: listwy LED na balustradach (G7.9) | `RAPORT_SESJA7.md` | wstrzymane (3D przejęte) |
| **Hale sportowe do futsalu (OSM)** — nowa | ten dokument, pkt 4 | patrz niżej |

## 4. Luka: hale sportowe OSM dla futsalu (zlecenie dla sesji 3)

Zakres: `leisure=sports_hall` i `building=sports_hall`, 16 województw; pola nazwa, miasto, województwo, lat, lon, pojemność
(`capacity`, gdy jest); licencja OSM ODbL do `LICENCJE/MAPA.md`. Zasady: jedno zapytanie naraz, przerwy, przy zerwaniu / 429 —
czekamy i ponawiamy później; bez innych serwerów lustrzanych i bez obchodzenia.

Stan 24.12.2026 ok. 00:45 UTC: `https://overpass-api.de/api/status` zrywa połączenie (TLS „connection reset by peer”, dwie
próby w odstępie 20 s i trzecia po 2 min; po HTTP 502; openstreetmap.org odpowiada 200 — awaria lub blokada po stronie serwera Overpass). **Luka — patrz ostatnia próba niżej.**

Próby: 24.12 ok. 00:45 UTC (3×: reset / 502), 24.12 01:39 UTC (reset), 24.12 03:41 UTC (reset). Stałe zerwanie przez 3 h — prawdopodobnie serwer odrzuca nasz adres. Następna próba ok. 09:45 UTC; decyzja 24.12: bez Geofabrik (odpuszczamy — luka na kolejną paczkę danych); jedna próba Overpass o 09:42 UTC, przy niepowodzeniu luka zostaje.
**Ostatnia próba 24.12 09:42 UTC: reset połączenia (curl 35, „Connection reset by peer”). Luka ZAMKNIĘTA dla tej paczki — przechodzi
do kolejnej paczki danych; bez Geofabrik, bez kolejnych ponowień.** Hale futsalu z oficjalnych stron klubów są już w
`src/data/haleFutsalu.ts` (15/16, pkt 13).

## 5. Luki w danych klubów: rok założenia, pojemność, adres (24.12.2026)

Pomiar: `npx tsx scripts/dane-klubow/luki.ts [--lista N]` — świat nowej gry (ścieżka domyślna, 150 polskich klubów, poziomy 1–9).

| | przed | po |
|---|---|---|
| bez roku założenia | 1 | 1 |
| bez prawdziwej pojemności | 14 | 14 |
| bez prawdziwego adresu | 22 | 14 (IV–V liga: 12 → 4) |

Dopisane adresy (`src/data/regionalne-adresy.ts`, źródło przy wpisie — tylko strony klubów i OSiR/MOSiR): Chełmianka Chełm
(MOSiR; uwaga: stadion w przebudowie 2025–2026 — adres może się zmienić), KSZO Ostrowiec Św., Naprzód Jędrzejów, Podlasie Biała
Podlaska, Star Starachowice, Glinik Gorlice (OSiR), Limanovia Limanowa, Unia Tarnów (siedziba klubu).

Zostają luki:
* Hetman Zamość, JKS 1909 Jarosław — strony OSiR/MOSiR podają adres stadionu, ale nie wymieniają klubu (nie łączymy bez źródła);
* BKS Bochnia — strona klubu bez adresu (/kontakt 404); Beskid Andrychów — weryfikacja antybotowa (pominięta, bez obchodzenia);
* poziomy 6–9 (A–C): pojemność 14 klubów wiejskich — kluby i gminy nie publikują pojemności boisk; gra zostaje przy pojemności
  generowanej (model „gminne boisko”); adresy 10 klubów A–C i rok założenia Zawiszy Sulechów — do kolejnej rundy (strony gmin).

## 6. Sędziowie szczebla centralnego i CLJ 2026/27 — luki źródłowe (24.12.2026)

* **Sędziowie centralni:** gra ma 320 prawdziwych sędziów (`src/data/sedziowieKs.ts`: Ekstraklasa, I i II liga — główni, asystenci,
  techniczni, VAR) z „Listy sędziów 2026/2027” KS PZPN i komunikatów obsad (`src/engine/generatorSedziow/zrodla.ts`). Ponowne
  porównanie z listą (`https://pzpn.pl/public/system/files/site_content/1013/7426-Listy_s%C4%99dzi%C3%B3w_20262027.pdf`) **niemożliwe:**
  pzpn.pl (cały serwis, także strona główna) odpowiada naszemu klientowi 403 Forbidden (24.12 ok. 01:50 UTC). Bez obchodzenia —
  luka, ponowienie później; stan gry bez zmian.
* **CLJ U-19 / U-17:** gra nie ma prawdziwego składu grup CLJ — liga juniorów jest budowana z klubów szczebla gracza
  (`src/engine/ligaJuniorow.ts`: poziom ≤ 2 → „Centralna Liga Juniorów”, ≤ 4 → makroregionalna). Skład grup 2026/27 publikuje PZPN
  (pzpn.pl / Łączy Nas Piłka) — pzpn.pl 403, Łączy Nas Piłka wymaga JavaScriptu (niedostępne legalnie dla naszego klienta).
  Luka źródłowa i luka modelu (do decyzji: czy CLJ ma mieć prawdziwy skład z paczki danych).

## 7. Trenerzy Ekstraklasy, I i II ligi — stan 24.12.2026 (zadanie 1)

Źródła tylko oficjalne: strony klubów (2liga.pl i pzpn.pl niedostępne: reset / 503 / 403). Ekstraklasa i I liga sprawdzone 23.12
(ekstraklasa.org, 1liga.org — paczka 1, `luki`). Wynik: **54 kluby, 0 potwierdzonych zmian → paczka bez zmian (stare kariery bez zmian).**

| Szczebel | sprawdzone | zgodne z grą | niepewne | bez źródła |
|---|---|---|---|---|
| Ekstraklasa | 18 | 18 | 0 | 0 |
| I liga | 18 | 18 | 0 | 0 |
| II liga | 18 | 16 | 1 | 1 |

Rozbieżności / niepewne (II liga):
* **Stal Stalowa Wola** — gra: Mariusz Arczewski = strona klubu „Kadra sezon 2026/2027 jesień” (https://stal1938.pl/sezon-2026-2027-jesien/);
  komunikat klubu z 17.07.2026 ogłaszał Jarosława Skrobacza (https://stal1938.pl/aktualnosci/jaroslaw-skrobacz-trenerem-stali/);
  komunikatu o Arczewskim brak. Nowsza strona kadry = gra → bez zmiany, do potwierdzenia przy paczce 2.
* **Avia Świdnik** — strona klubu z weryfikacją antybotową (pominięta) → bez źródła, gra bez zmian.
* Znicz Pruszków, Świt Szczecin — potwierdzone tylko przez opis strony klubu w indeksie wyszukiwarki (strony 403 / brak odpowiedzi
  bezpośrednio) — zgodne z grą, słabsze potwierdzenie.

### 6a. Mechanizm prawdziwego składu CLJ (decyzja: tak, gdy będzie oficjalne źródło)
* Format: pole `clj` w `scripts/aktualizacja-swiata/konfig/sezony/RRRR-RR.json` —
  `{ "potwierdzone": true, "zrodlo": { "tytul", "url": "https://…", "data": "RRRR-MM-DD" }, "U19": [ { "nazwa": "Grupa A", "kluby": [ … ] } ], "U17": [ … ] }`
  (nazwy klubów jak w danych gry). Generator: `npx tsx scripts/aktualizacja-swiata/clj.ts` → `src/data/cljSklad.ts` (bierze tylko
  potwierdzone, ze źródłem https; dziś 0 sezonów → wszędzie model).
* Gra (`ligaJuniorow.ts`, `prawdziwaClj`): na starcie sezonu, gdy jest skład na ten sezon i kategorię, a klub gracza jest w grupie —
  liga juniorów gracza = ta grupa (kluby spoza świata gry pomijane i raportowane, nikt w dwóch ligach); inaczej model. Trwająca liga
  starego zapisu się nie zmienia — podmiana od kolejnego sezonu gry.
* Test: `npx tsx scripts/aktualizacja-swiata/test-clj.ts` — obie kariery, 17/17 (bez danych = model, z danymi = grupa, klub gracza
  poza listą = model, stary zapis bez zmian).

## 8. Paczka 2 (transfery zimowe) — narzędzie gotowe (24.12.2026)
* Po 25.02.2027: oficjalne komunikaty (klubów, Ekstraklasy S.A., PZPN, ZPN) wklejamy wierszami do
  `scripts/aktualizacja-swiata/reczne/2026-27-zima/komunikaty.csv` (wzór z opisem kolumn: `reczne/_wzor/komunikaty.csv`), potem
  `npx tsx scripts/aktualizacja-swiata/komunikaty.ts scripts/aktualizacja-swiata/reczne/2026-27-zima --numer 2 --sezon 2026 --okno zima`
  (na sucho: błędy, ostrzeżenia, wpis paczki) i z `--zastosuj` (dopisanie do `paczki.ts`, kopia `.bak`); dalej parytet 215 i e2e.
* Typy zmian: transfer, wypożyczenie (klub macierzysty, powrót po sezonie), powrót z wypożyczenia, odejście poza świat gry (do wolnych),
  nowy pierwszy trener (prawdziwa osoba, DNA nada strażnik). Walidacja: źródło https, daty, okno zimowe z `konfig/sezony` (E–II: zawodowe,
  niżej: amatorskie), powtórki; ostrzeżenia, gdy klubu / zawodnika nie ma w danych gry (gra pominie z powodem).
* Poprawka silnika przy okazji: dopasowanie zawodnika bez nadmiarowych spacji (zawodnicy z jednym członem nazwy, np. „Josema”).
* Poprzedni trener po zmianie trafia do rynku wolnych trenerów (`uwolnijTrenera`: historia, licencja, DNA) — może objąć inny klub; nowy trener z rynku zabiera swoją historię i DNA.
* Test na danych PRÓBNYCH (`test.invalid`, paczka nr 901, nie do gry): `npx tsx scripts/aktualizacja-swiata/test-komunikaty.ts` — obie
  kariery ✓; e2e #78 OK; parytet 215 OK.

## 9. Kadry reprezentacji Polski (A, U-21, kobiety) — porównanie z ostatnimi powołaniami (24.12.2026)
* Gra: `src/engine/generatorReprezentacji/kadrowiczeRealne.ts` — 144 prawdziwych kadrowiczów (A, U-21, U-20, U-17; stan 17.11.2026,
  lista PZPN „Kadra” A z listopada 2026; znacznik ostatniego zgrupowania). Ostatnie okno FIFA 2026 to listopad; następne powołania
  dopiero na okno marcowe 2027 — **nowszych oficjalnych powołań nie ma**, stan gry = stan ostatniego zgrupowania (bez zmian).
* Porównanie z oficjalną listą **niemożliwe dziś:** pzpn.pl i laczynaspilka.pl (cały serwis) odpowiadają naszemu klientowi 403 —
  bez obchodzenia; komunikaty klubów to tylko pojedyncze nazwiska (niepełna lista) — nie zastępują listy PZPN.
* **Reprezentacja kobiet: luka modelu — do decyzji gracza** (24.12: nie dodajemy teraz) — gra nie ma kadr kobiecych (`KATEGORIE`: A, U-21 … U-15 mężczyzn).
* Paczka na marzec 2027: powołania na okno marcowe (A, U-21) — przez narzędzie paczek, gdy źródło PZPN będzie dostępne.

## 10. Pojemności stadionów Ekstraklasy wg źródeł oficjalnych (24.12.2026; I i II liga — kolejna runda)
Tylko strony klubów i operatorów stadionów (pzpn.pl / laczynaspilka.pl — 403; Wikipedia, stadiumdb, portale — nie). Przed → po:
**zgodne 10 → 12, rozbieżne 2 → 0, niepotwierdzone 6** (gra bez zmian).

| Klub | gra przed | oficjalnie | po | źródło |
|---|---|---|---|---|
| Motor Lublin | 15 247 | 15 243 (MOSiR) | **15 243** | https://mosir.lublin.pl/obiekty/arena-lublin/dla-kibica/ |
| Piast Gliwice | 9 913 | 9 736 (strona stadionu klubu) | **9 736** | https://piast-gliwice.eu/stadion-1/stadion-miejski-im-piotra-wieczorka-w-gliwicach |
| Korona Kielce | 15 550 | 15 550 całkowita (MOSiR); klub: 13 823 + 777 gości na mecze ligowe | 15 550 | mosir.kielce.eu — decyzja 24.12: zostaje pojemność całkowita |

Zgodne: Lech, Górnik (28 236; trybuna zachodnia w budowie), Śląsk, Jagiellonia, Pogoń, Cracovia, Widzew, Zagłębie, Wisła Płock, Radomiak.
Niepotwierdzone (brak dokładnej liczby w źródle oficjalnym albo strona 403/JS): Legia („ok. 31 tys.”), Wisła Kraków i Wieczysta (wspólny
stadion; strona w JS), GKS Katowice („15 tysięcy”), Raków („ponad 5000”; rakow.com 403).

## 11. Pojemności stadionów I i II ligi wg źródeł oficjalnych (24.12.2026)
36 klubów (strony klubów, operatorów, miast; blokady pominięte). Przed → po: **zgodne 10 → 16, rozbieżne 14 → 8 (niepewne źródła), bez
źródła 6 + niepewne 6.** Zmienione (jednoznaczna, aktualna liczba w źródle oficjalnym):

| Klub | przed | po | źródło |
|---|---|---|---|
| Warta Poznań | 1 700 | 2 000 | wartapoznan.pl (po rozbudowie na 2026/27) |
| Stal Rzeszów | 7 000 | 11 547 | stalrzeszow.pl/stadion |
| Miedź Legnica | 6 864 | 6 187 | osir.legnica.eu (łącznie; klub: 6 156 siedzących) |
| Stal Mielec | 6 864 | 6 849 | mosir.mielec.pl |
| Górnik Łęczna | 7 464 | 7 456 | gksgornik.leczna.pl |
| Świt Szczecin | 974 | 909 | wiadomosci.szczecin.eu (trybuna pod II ligę) |

Bez zmian, bo źródło przybliżone / nieaktualne / suma liczona przez nas: Polonia Bytom („ponad 2000”), Termalica (tylko sektory, suma 4 653
z mediami / 4 604 bez — gra 4 595), Ruch Chorzów (MORiS do 2023), Lechia Zielona Góra (trybuna modularna, limit 999 — impreza niemasowa),
Rekord (960 po planowanej trybunie), Resovia (od 20.02.2027 PCLA „około 8 tysięcy” — gra 8 030), Polonia Warszawa i Zawisza (antybot).
Bez źródła: Lechia Gdańsk, Chrobry, Avia, Sandecja (nowy stadion bez liczby), Hutnik, Legia II, Śląsk II.

## 12. Puchary, sędziowie E/I, regulaminy licencyjne 2026/27 — przegląd (24.12.2026)
* **STS Puchar Polski i Superpuchar:** gra zgodna z regulaminem PP 2026/27 (uchwała PZPN VI/79, przeczytany 03.12.2026 — runda wstępna
  2. liga + 15.–18. 1. ligi, I runda, 5 drużyn UEFA od 1/16, finał 2.05.2027 PGE Narodowy) i terminarzem PZPN 2026/27 (wstępna 4–6.08,
  I runda 1–3.09, 1/16 27–29.10, 1/8 1–3.12, 1/4 2–4.03, 1/2 6–8.04; Superpuchar 16.07.2026 Lech – Górnik 3:1 — w grze jako wynik
  rzeczywisty) — `src/engine/generatorPucharow/zrodla.ts`, `terminy.ts`. **Rozbieżności: 0, bez zmian.** Prawdziwe pary rund nie są
  narzucane: nowa gra zaczyna sezon w lipcu i losuje własne pary (świat gry idzie swoją drogą — jak transfery w paczkach).
  Ponowna weryfikacja dokumentów PZPN dziś niemożliwa (pzpn.pl 403).
* **Sędziowie Ekstraklasy i I ligi:** jak pkt 6 — listy kolegium PZPN na pzpn.pl (403); gra ma 320 sędziów z listy 2026/27. Luka.
* **Regulaminy licencyjne:** gra (`licencjaKlubu.ts` LIC_POJEMNOSC, `przepisyPzpn/licencjaCykl.ts` LUKSY_LICENCJI, `murawa/dane.ts`):
  miejsca siedzące E 4500 (1000 zadaszonych) / I 2000 / II 900 / III 500; oświetlenie 1600 lx (awaryjne 800) / 1400 / 800 / 500 —
  z podręczników 2026/27 (łatka 1.17); podgrzewanie: E obowiązkowe 1.11–30.03, I liga obowiązkowe 15.11–31.03, II liga zalecenie (C)
  — **wg podręczników I i II ligi 2025/26** (do aktualizacji na 2026/27). Podręczniki 2026/27 są na pzpn.pl (403) — porównanie i
  aktualizacja murawy I/II ligi: **luka**, przy dostępie wpis przez `konfig/sezony/2026-27.json` (`przepisy`) i paczkę z `odSezonu`.

## 13. Futsal i piłka plażowa — dane (24.12.2026)
* **Futsal Ekstraklasa 2026/27:** kluby (16), terminarz (30 kolejek) — w grze z oficjalnego terminarza futsalekstraklasa.pl (2.1.18,
  `futsalPlaza/kluby2026.ts`) — zgodne, bez zmian. **Hale:** gra ma model z nazwy (`futsalPlaza/obiekty.ts`); nowy plik
  `src/data/haleFutsalu.ts` — prawdziwe hale 15 z 16 klubów (nazwa, adres, pojemność gdy podana; źródło przy wpisie), luka: Przemyśl;
  Toruń i Śląsk bez adresu (Śląsk: rozbieżność na stronie klubu). Do podpięcia przez sesję 3.
* **I liga futsalu 2026/27:** grupy i terminarz tylko na pzpn.pl (403) i w serwisach nieoficjalnych — zostaje model (luka).
* **Ekstraklasa plażowa 2026:** 6 z 10 drużyn (KPZPN, 18.08.2026) — bez zmian; brakujące 4 i daty dwóch turniejów ligowych — brak
  w źródłach oficjalnych (lzpn.pl 403) — luka. Finały MP 6–8.08.2026 Gdańsk, Stadion Letni (KPZPN) — zgodne z grą.
* **Trenerzy I i II ligi (grudzień 2026):** pkt 7 (af100f6fb) — 0 potwierdzonych zmian.

## 14. Puchar Polski na szczeblu ZPN 2025/26 — zdobywcy (awans do STS PP 2026/27), weryfikacja 24.12.2026
Gra (`src/data/archiwum`, źródło 90minut.pl) porównana ze stronami ZPN i klubów: **16 regionów, 0 rozbieżności, bez zmian.**
Potwierdzone oficjalnie (zwycięzca, finalista, wynik): dolnośląskie (dzpn.pl), kujawsko-pomorskie (kpzpn.pl), lubuskie (lubuskizpn.pl),
łódzkie (lzpn.org; karne 4:3), mazowieckie (mzpn.pl), opolskie (mkskluczbork.pl — strona klubu), podkarpackie (podkarpackizpn.pl),
pomorskie (pomorski-zpn.pl), śląskie (slzpn.pl; 6:5 w regulaminowym czasie), świętokrzyskie (szpnkielce.pl), wielkopolskie
(wielkopolskizpn.pl), zachodniopomorskie (zzpn.pl; karne 4:2). Tylko zwycięzca oficjalnie: małopolskie (malopolskizpn.pl 403 — tytuł),
warmińsko-mazurskie (wmzpn.pl — „obrońca trofeum”). Bez źródła oficjalnego: podlaskie (antybot), lubelskie (lzpn.pl — tylko półfinały).
II i III liga (nazwy, miasta, stadiony) — następna runda (II liga: pojemności sprawdzone w pkt 11).

## 15. Kluby UEFA 2026/27 i II/III liga — nazwy, stadiony (24.12.2026, agenci równolegle)
* **UEFA (fazy ligowe LM/LE/LK, 106 klubów spoza Polski, uefa.com):** skład faz zgodny 100%. Poprawione przez
  `scripts/kluby-europejskie/dopelnienia.json` (+ `dopelnij.py` obsługuje trenera): trenerzy Rennes (S. Tambouret), Kajrat (Zh. Arutyunyan),
  Pafos (R. Hake), Inter Escaldes (J. Martínez); stadiony Napoli (Stadio Diego Armando Maradona), Slovan (Národný futbalový štadión),
  Lugano (Lugano Arena), Lincoln (Europa Point Stadium). Bez zmian: obiekty tymczasowe na puchary (Szachtar, Betis, Sabah, Hapoel, Union,
  Egnatia, Lewski, AGF, Mjällby, Pafos, Panathinaikos, Torreense, Ararat) — pole „stadion” trzyma obiekt ligowy; różnice zapisu nazwisk (8).
* **II i III liga (90 klubów, strony klubów):** zmienione 9 nazw stadionów potwierdzonych na stronie TEGO klubu (Znicz, GKS Tychy, Olimpia,
  Pelikan, Błękitni, Barycz, Naprzód, Wisłoka — Park Arena, KSZO); nazwy klubów bez zmian (KSZO 1929, KS Panattoni Goczałkowice — do
  decyzji: nazwa ze sponsorem); stadiony rywali z cudzych terminarzy — nie nanoszone; BRAK: 51 klubów (strony bez nazwy obiektu / 403).

## 16. Klasa okręgowa 2026/27 — liczba grup i drużyn vs ZPN (24.12.2026)
Zgodne (grupy i drużyny): dolnośląskie (4×16), kujawsko-pomorskie (2×16), lubelskie (16/14/14/16), opolskie (2×16), śląskie
(17/16/16/16/16/14), świętokrzyskie (1×16), warmińsko-mazurskie (2×16), zachodniopomorskie (4×16) — regulaminy / komunikaty ZPN.
Zgodna liczba grup, liczba drużyn nieustalona: lubuskie, podkarpackie (5 grup), podlaskie (1), wielkopolskie (gr. VI w grze 15), pomorskie.
BRAK: małopolskie (403), mazowieckie (regulamin bez grup LO). **Do decyzji (bez zmian w danych):**
* łódzkie, grupa Łódź — w grze 15, aneks nr 1 ŁZPN (lipiec 2026) — 16; brakującej drużyny źródło nie wskazuje;
* pomorskie — poziom 6 w grze nazwany „V liga pomorska”, Pomorski ZPN: Klasa okręgowa (3 grupy, uchwała 267/Z/2026) — zmiana nazwy
  wpływa na piramidę i oprawę (pomorski ZPN zniósł V ligę?) — do weryfikacji z sesją piramidy.
Źródła: pkt 16 raportu agenta (adresy dzpn.pl, kpzpn.pl, lzpn.pl, lzpn.org, pilkaopolska.pl, slzpn.pl, szpnkielce.pl, wmzpn.pl, zzpn.pl,
podkarpackizpn.pl, podlaskizpn.org, pomorski-zpn.pl, wielkopolskizpn.pl, lubuskizpn.pl).

### 16a. Decyzje 24.12 (sesja główna) i IV liga 2026/27 vs ZPN
* **Łódź (klasa okręgowa, grupa Łódź):** zostaje 15 drużyn — **luka:** 16. drużyna według aneksu nr 1 ŁZPN nieznana w źródle.
* **Pomorskie:** bez zmiany danych — poziom 6 już JEST klasą okręgową w grze: wyświetlana nazwa oficjalna z `nazwyLigOficjalne.ts`
  („Gdańsk: Klasa okręgowa "R-GOL.com" Grupa 1” …), reguły ZPN (`regulyZpn.ts`: „V liga pomorska” = OKR) i teksty (`nazwaLigiTekst.ts`);
  „V liga pomorska (…)” to tylko wewnętrzny klucz (id ligi i stare zapisy bez zmian); 3 grupy = uchwała 267/Z/2026.
* **Nazwy klubów ze sponsorem:** zasada — nazwa rejestrowa bez marki sponsora. KSZO (gra: „KSZO Ostrowiec Świętokrzyski”, bez sponsora —
  OK), Goczałkowice (gra: „LKS Goczałkowice-Zdrój”, oficjalnie „KS Panattoni Goczałkowice-Zdrój” — gra bez członu sponsora, OK).
* **IV liga 2026/27 (agent, strony ZPN):** zgodne składy: kujawsko-pomorskie (18), mazowieckie (18), opolskie (14), śląskie (18), warmińsko-
  mazurskie (16), wielkopolskie (18), zachodniopomorskie (16); częściowo: łódzkie (8/18 potwierdzonych), podlaskie (11/16), pomorskie (17/18);
  BRAK (403 / antybot): dolnośląskie, lubelskie, lubuskie, małopolskie, podkarpackie, świętokrzyskie. Luki do decyzji: podlaskie —
  „Dąb Dąbrowa Białostocka” na liście PodZPN, brak w grze (nie wiadomo, kogo zastępuje); kujawsko-pomorskie — „Tłuchovia” w grze,
  „Tłuchowia” w obsadach KPZPN (nazwa używana też w herbach/barwach — bez zmiany do potwierdzenia na stronie klubu).

### 16b. Zgodność starych zapisów (2.1.21)
`npx tsx scripts/latka19/zapis2119.ts <zapisy z 2.1.19>` — zapis z 2.1.19 (drzewo origin/claude/zrodla-gry, symuluj 2 sezony) → wczytanie →
10 dni → przełom, obie kariery: 0 zmienionych id / imion osób świata, 0 osieroconych slotów, 0 przemianowanych osób chronionych (widzianych,
realnych, stałych), DNA bez powtórzeń ✓. Imiennicy z dawnych kategorii (602 / 667) ustępują jako „niewidoczni” (polityka 2.1.19, sekcja 86).
**Naprawione 24.12 (2.1.21):** życie klubu gracza — osoba zapisana w s.zycieKlubu.osoby zachowuje imię (o ile indeks świata nie
przypisuje go nikomu innemu); goście zdarzeń omijają zajęte imiona przy narodzinach i trzymają imię z migawki strażnika.
Przypadek z 2.1.19: wolontariusz k2pu:zycie:wolontariusz:2 „Roman Adamczyk” → „Radosław Mazur” (48. dzień sezonu, kariera zawodnika).
Test: `npx tsx scripts/latka19/test-zycie-ciaglosc.ts` — 3 przełomy, oba zapisy 2.1.19 i nowa gra: 0 zmian imion (przed: 0 / 11 / 7).
Stałe w parytecie: sekcja **217** (`--tylko 217`) na zapisach wzorcowych `scripts/parytet-trybow/dane/zapis2119_{menedzer,zawodnik}.json.gz`
(wygenerowane, ok. 1,5 MB każdy; nie trafiają do paczki gry). Imię prezesa klubu gracza zarezerwowane w puli ludzi świata (przypadek S4,
sekcja 86 po scaleniu z urazami: rzecznik policji = prezes klubu gracza po przełomie).

### 16c. Luki IV ligi do 2.1.21 (decyzje sesji głównej 24.12)
* **Kujawsko-pomorskie, „Tłuchovia” → „Tłuchowia” (KPZPN):** LUKA techniczna. Polecenie: zmienić tylko nazwę wyświetlaną, id bez zmian.
  W grze nazwa klubu jest jednocześnie kluczem (herbyNazwy, barwy, stadiony, archiwum, adresy — 15+ plików danych), a warstwa nazwy
  wyświetlanej nie istnieje (`NAZWY_KLUBOW_OFICJALNE` nie jest używane w UI). Zmiana samej nazwy zerwałaby herb, barwy i stadion klubu
  i rozjechała stare zapisy. Do zrobienia: warstwa aliasów wyświetlanych (klucz → nazwa ekranowa), potem jedna linia danych.
  **Zadanie na później (decyzja sesji głównej 24.12, nie teraz):** warstwa aliasów nazw klubów — nazwa wyświetlana ≠ klucz danych
  (klucz zostaje w herbach/barwach/stadionach/archiwum/zapisach; ekran, tabele, komentarz i oprawa TV biorą alias). Pierwsze wpisy:
  Tłuchovia → Tłuchowia (KPZPN).
* **Podlaskie, „Dąb Dąbrowa Białostocka”:** LUKA — klub jest na liście PodZPN, nie ma go w grze, a lista PodZPN jest niepełna (11/16
  potwierdzonych), więc nie wiadomo, który klub zastępuje. Bez zmian w danych. **Zamknięte 24.12 — Dąb to Klasa A gr. 2, patrz niżej.**
* **BRAK źródła (403 / antybot, bez obchodzenia):** dolnośląskie, lubelskie, lubuskie, małopolskie, podkarpackie, świętokrzyskie —
  składy IV ligi 2026/27 niezweryfikowane; dane gry bez zmian.
* **Łódź / Dąb — sprawdzenie 24.12** (agent, tylko strony ZPN; dane gry bez zmian):
  * **Łódź, klasa okręgowa gr. 1 (Łódź):** 16. drużyna USTALONA — **GLKS Andrespolia (Wiśniowa Góra)**. Źródła oficjalne ŁZPN (200):
    komunikat „Klasy okręgowe: Podział na grupy” z 01.07.2026 https://lzpn.org/aktualno%C5%9Bci/klasy-okr%C4%99gowe-podzia%C5%82-na-grupy/
    i skan https://lzpn.org/documents/1922/Klasy_Okr%C4%99gowe_na_sezon_2026-2027_Grupa_1_i_3.pdf — gr. 1: 15 drużyn z gry + „GLKS
    Andrespolia” (to inny klub niż „SAP Andrespolia Wiśniowa Góra” z gr. 4 / Skierniewice, który gra ma). Mimo to **bez dopisania**:
    rundę jesienną gr. 1 rozegrało 15 drużyn (każda po 14 meczów — tabela regiowyniki.pl, źródło danych gry, nieoficjalne), więc
    GLKS Andrespolia najpewniej wycofała się po 01.07 — oficjalnego komunikatu o wycofaniu nie znalazłem (analogiczny jest tylko dla
    gr. 3: „Zawisza Pajęczno za MLKS Konopnica”, 06.07.2026, https://lzpn.org/aktualno%C5%9Bci/zawisza-paj%C4%99czno-za-mlks-konopnica/).
    Dopisanie klubu, który nie gra, rozjechałoby terminarz z rzeczywistością; 15 w grze = stan faktyczny. **Luka (zawężona):** brak
    komunikatu ŁZPN o wycofaniu GLKS Andrespolia. Sprawdzone też (200): aneks nr 1 https://storage.sbmsvc.com/lodzki-zpn/documents/Aneks_nr_1_do_RR_26_27.pdf
    (tylko „po 16 zespołów”, bez listy), aneks nr 3 (Łódź) …/Aneks_nr_3_do_RR_26_27_%C5%81%C3%B3d%C5%BA.pdf (wyłącznie młodzież),
    https://lzpn.org/terminarze-i-tabele/ (tabela ładowana z bazy PZPN: „brak możliwości pobrania danych”), https://lzpn.org/tags/?tags=Komunikat.
    Uwaga: lzpn.pl to Lubelski ZPN, Łódzki ZPN = lzpn.org.
  * **Podlaskie, „Dąb Dąbrowa Białostocka”:** luka ZAMKNIĘTA — fałszywy alarm. Dąb nie jest w IV lidze: komunikat WGiE PodZPN z 08.07.2026
    „A klasa – podział na grupy w sezonie 2026-27” (https://podlaskizpn.org/index.php/2026/07/08/a-klasa-podzial-na-grupy-w-sezonie-2026-27/,
    PDF https://podlaskizpn.org/wp-content/uploads/2026/07/KOMUNIKAT-WGiE-Podzial-grup-w-Klasie-A.pdf) — „LKS Dąb Dąbrowa Białostocka”
    w **Klasie A gr. 2**; gra ma go w `POD_A_2` (src/data/podlaskie.ts). Wcześniejsza „lista PodZPN” to najpewniej komunikat PP z 08.07.2026
    (https://podlaskizpn.org/index.php/2026/07/08/komunikat-wydzialu-gier-i-ewidencji-7/), gdzie Dąb figuruje w sekcji KLASA A.
    Przy okazji Klasa A wg PodZPN 14/14/12: gr. 2 i gr. 3 zgodne z grą; gr. 1 — w grze 13, brak **KS Verta Suwałki** (jest
    w komunikacie z 08.07 i w kalendarzu „14 zespołów”) — **dodany 24.12, patrz podpunkt Verta niżej**. IV liga podlaska: kalendarz PodZPN potwierdza 16 zespołów
    (https://podlaskizpn.org/wp-content/uploads/2026/07/Kalendarz-rozgrywek-seniorskich-runda-jesienna-2026-27.pdf), imiennej obsady
    PodZPN nie publikuje ani w kalendarzu, ani w regulaminie (…/Regulamin-Rozgrywek-26-27-zatwierdzony.pdf) — IV liga w grze (16) bez zmian.
    podlaskizpn.pl nie rozwiązuje się (DNS); oficjalna domena to podlaskizpn.org (200 przez curl; WebFetch trafia na stronę weryfikacji).
* **Verta Suwałki — Klasa A podlaska gr. 1 (24.12, decyzja sesji głównej: nowe gry tak, trwający sezon starych zapisów bez zmian):**
  * Źródło (200, PDF): komunikat WGiE PodZPN z 08.07.2026 „dotyczący podziału grup w podlaskiej Klasie A w sezonie 2026-2027”
    https://podlaskizpn.org/wp-content/uploads/2026/07/KOMUNIKAT-WGiE-Podzial-grup-w-Klasie-A.pdf — Grupa 1, poz. 1: **„KS Verta Suwałki”**,
    grupa liczy 14 drużyn (zgodnie z ramowym kalendarzem PodZPN: „KLASA A GRUPA 1 (14 ZESPOŁÓW)”).
  * Dane: `POD_A_1` w `src/data/podlaskie.ts` — `k("Verta Suwałki", "Suwałki", "VS")` (nazwa bez przedrostka KS, jak „Klonowa Suwałki”
    / „Polonia Raczki”; tak samo zapisana w archiwum gry `archiwum/podlaskie.ts`). Bez stadionu, adresu, herbu, barw, roku założenia,
    pojemności i siły — brak oficjalnego źródła (strony klubu nie znalazłem); działają mechanizmy zastępcze jak dla innych klubów bez danych:
    stadion generowany (`generujStadion`), herb generowany w barwach klubu, barwy z palety po nazwie, siła — losowa klasa (brak w `silaKlubow`),
    przynależność POD/Białystok z reguły województwa.
  * Stare zapisy: kluby i ligi trwającego sezonu pochodzą z zapisu, dane ligi czyta tylko przełom (`uzupelnijLige` i awanse w `sezon.ts`)
    oraz prognoza awansów (liczba kandydatów z danych ograniczona do 3, wynik bez zmian). Próba (skrypt w scratchpadzie): świat bez Verty →
    zapis → dane z Vertą → wczytanie → 30 dni i cały sezon: Verty brak, gr. 1 = 13; po przełomie Verta dociąga się z danych jako zgłoszenie
    do Klasy A (dopuszczalne od nowego sezonu). Nowa gra `podlaskie-a1`: gr. 1 = 14, terminarz 26 kolejek × 7 par, Verta 26 meczów, 30 dni gry OK.
  * Testy: `npx tsc --noEmit -p .` czysty; `scripts/latka19/zapis2119.ts` (oba zapisy wzorcowe) — OK. Pełnego parytetu nie puszczano.
    Nie przebudowano `src/data/przynaleznosc/podlaskie.ts` (generowany z geo.json — brak wejścia; klub dostaje przynależność z reguły).

## 17. Braki danych klubów (24.12.2026)

Licznik `npx tsx scripts/dane-klubow/luki.ts` (150 klubów, poziomy 1–9, świat nowej gry):

| luka | przed | po | ubyło |
|---|---|---|---|
| bez roku założenia | 1 | 1 | 0 |
| bez pojemności | 14 | 14 | 0 |
| bez adresu | 14 | 8 | 6 |

Dopisane adresy (`src/data/regionalne-adresy.ts`, URL przy wpisie; tylko strona klubu / operatora obiektu / gminy):
Hetman Zamość (OSiR Zamość), JKS 1909 Jarosław (MOSiR Jarosław), BKS Bochnia (MOSiR Bochnia — bez numeru, strona go nie podaje),
Garbarnia Kraków (strona klubu), KS Chełmek (MOKSiR Chełmek), Kabel Kraków (ZIS Kraków). Michałowianka Michałowice + II —
NIE wpisane (sesja 7, przegląd): strona gminy podaje siedzibę klubu (ul. Akacjowa), nie adres boiska — zostaje luka.

Pozostałe luki (powód):
* **Adres (8):** Michałowianka Michałowice i Michałowianka II (tylko siedziba klubu na stronie gminy), Beskid Andrychów (aksbeskid.pl — ekran weryfikacji antybot; andrychow.eu — SiteGuarding), MKS Trzebinia (brak strony
  klubu, trzebinia.pl nie podaje adresu stadionu), JKS Zelków (osrzabierzow.pl — antybot; zabierzow.org.pl bez danych),
  Novi Narama (iwanowice.pl — 403), Olimpia Czaple Wielkie (golcza.pl/index.php/sport — rok 1999 zgodny, adresu brak),
  Wierzbowianka Wierzbno (koniusza.pl — brak danych o klubie).
* **Pojemność:** Kabel Kraków (ZIS i kskabel.pl — brak liczby miejsc), Ekler Baranówka, JKS Zelków, Jastrzębiec Książ Wielki
  (ksiazwielki.eu — brak), Juvenia Prandocin (slomniki.pl — brak), Kosynierzy Łuczyce, Partyzant Dojazdów, Zawisza Sulechów,
  Lesisko Kraków, Milenium Radziemice (radziemice.pl — 503), Novi Narama, Olimpia Czaple Wielkie, Sparta Skrzeszowice,
  Trątnowianka Trątnowice — wiejskie boiska, żadna oficjalna strona nie podaje liczby miejsc; malopolskizpn.pl — 403.
* **Rok:** Zawisza Sulechów — brak oficjalnego źródła (wyniki wyszukiwania dotyczą innego klubu, z Sulechowa w lubuskim).
* **Do sprawdzenia (rozbieżności z oficjalnymi stronami, wartości w grze NIE zmienione):** JKS 1909 Jarosław 2074 w grze vs MOSiR
  650 + 724 = 1374; Hetman Zamość 1760 vs OSiR 1749; BKS Bochnia 2000 vs MOSiR „w sumie ok. 400”.
  **Decyzja 24.12 (sesja główna): wygrywa strona operatora obiektu** — w `src/data/pojemnosci.ts`: Jarosław 1374, Zamość 1749,
  Bochnia 400. Pojemność wchodzi do `klub.pojemnosc` przy tworzeniu świata — zmiana w nowych grach; stare zapisy bez zmian
  (jak Motor/Piast/I–II liga, pkt 10–11; zapis2119 nietknięty).

## 18. Braki danych klubów — partia A (małopolskie, podkarpackie, świętokrzyskie, lubelskie)

Licznik: `npx tsx scripts/dane-klubow/luki.ts --wszystkie --woj <klucz>` (wszystkie ścieżki, poziomy 4–9). Źródła wyłącznie
oficjalne (strona klubu, gmina/miasto/OSiR/ZIS, okręgowy/wojewódzki ZPN); przy każdym wpisie komentarz z URL (sesja 7, 24.12).

| Województwo | Kluby | Bez roku przed → po | Bez pojemności przed → po | Bez adresu przed → po |
|---|---|---|---|---|
| małopolskie | 672 | 225 → 214 | 154 → 154 | 51 → 49 |
| podkarpackie | 553 | 186 → 183 | 133 → 133 | 0 → 0 |
| świętokrzyskie | 124 | 19 → 19 | 26 → 26 | 0 → 0 |
| lubelskie | 268 | 69 → 69 | 62 → 62 | 0 → 0 |

Uzupełnione: małopolskie — rok: Prokocim Kraków 1921, Skawinka Skawina 1922, Nadwiślan Kraków 1923, Bieżanowianka Kraków 1925,
Dragoons Kraków 2018, Zwierzyniecki KS Kraków 1921, Wieliczanka Wieliczka 1927, Nadwiślanka Nowe Brzesko 1921, Zaskawianka
Zaskawie 1981 (rezerwy Bieżanowianki i Nadwiślana dziedziczą rok); adres: Dragoons Kraków (ul. Koletek 20 — ZIS), Szreniawa
Nowy Wiśnicz (Podzamcze — archiwum UMiG). Podkarpackie — rok: KS Przybyszówka 1947, DAP Dębica 2010 (oba: Podkarpacki ZPN).
Świętokrzyskie i lubelskie — brak nowych wartości (bez commitu).

Typowe powody luk:
* **Antybot / 403 / 503:** futbolowo.pl (strony wielu klubów), szpnkielce.pl (PDF „Piłkarski Skarb” IV ligi i okręgówki —
  „One moment, please…”), zagnansk.pl, czarna.com.pl, labunie.com.pl (ekran weryfikacji), blekitnitarnow.pl, iskra.tarnow.pl,
  archiwum.zegocina.pl, dzielnica.rzeszow.pl, ksolkusz.pl; malopolskizpn.pl / pzpn.pl / laczynaspilka.pl pominięte.
* **Brak liczby miejsc na stronach oficjalnych:** wiejskie boiska — gminy opisują obiekt (murawa, szatnie), bez pojemności;
  liczby są tylko w prasie (nowiny24, echodnia, kronikatygodnia) albo w 90minut/regiowyniki — niedozwolone.
* **Niejednoznaczny rok:** reaktywacje i ciągłość (Ekoball Stal Sanok 1946/2007/2015, Olimpia Pysznica — gmina: „reaktywowany
  w 2000”, początki „w połowie lat 60.”, Tęcza Gowarczów — gmina: „25-lecie” w 2020 vs 2000 w bazach, Korona Łaszczów —
  rejestracja 1995 vs tradycja międzywojenna, Iskra Tarnów — „sezon 1937/38”, Huragan Hrubieszów — fuzja 2006); rok znany tylko
  z KRS, Facebooka, stron innych klubów (kswisan.pl, gornik.leczna.pl, akademiagornika.pl) — nie wpisano.
* **Siedziba ≠ boisko:** Michałowianka Michałowice (michalowianka.com — tylko adres klubu ul. Akacjowa 100), Zaskawianka
  (ul. Zaskawie 9 — adres kontaktowy).
* **Do decyzji (gra ≠ oficjalne źródło, wartości NIE zmienione):** Skawinka Skawina — w grze adres „ul. Torowa”, strona klubu:
  „Stadion przy ul. Mickiewicza” (biuro: ul. Mickiewicza 52); Tempo Nienaszów — w grze 1955 (wojewodztwaGenDane) vs gmina Nowy
  Żmigród (https://nowyzmigrod.eu/archiwum/index.php/pl/kluby-sportowe/576-ludowy-klub-sportowy-tempo-nienaszow): drużyna
  „powstała w roku 1968”, reaktywacja 1978; pojemność Tempo — gmina (archiwum,
  2005): 200 miejsc siedzących, prasa (nowa trybuna): 240 — nie wpisano (dane nieaktualne).
  **Decyzja 24.12:** Skawinka → „ul. Mickiewicza, 32-050 Skawina” (strona klubu; Torowa była z OSM), Tempo Nienaszów → 1968 (gmina) —
  nowe gry (adres i rok wchodzą do stanu przy tworzeniu klubu; stare zapisy bez zmian).

## 21. Trenerzy i prezesi E/I/II ligi — 24.12 (popołudnie)

Źródła tylko oficjalne (strony i komunikaty klubów, ekstraklasa.org). 1liga.org dziś — 403 (rano działała), pzpn.pl / laczynaspilka.pl
pominięte (403). Strony z 403 / 503 / ekranem weryfikacji — bez obchodzenia; przy nich tylko opis tej samej strony klubu w indeksie
wyszukiwarki (oznaczone „indeks”, słabsze potwierdzenie — jak Znicz/Świt w pkt 7).

### Trenerzy — 0 zmian (stan z pkt 7 bez zmian)
* ekstraklasa.org (strona główna, 24.12): w grudniu tylko nominacje „Asysta/Obrona Grudnia” i InPost (22.12) — żadnego komunikatu
  o trenerze. Przegląd wyszukiwarki (kluby E, I, II ligi, grudzień 2026) — brak zmiany pierwszego trenera po stanie danych gry
  (najpóźniejsze: Rekord — A. Kosznicki 19.11, Wieczysta — J. Zieliński, Korona — R. Kolendowicz, listopad — już w grze).
* Stal Stalowa Wola: komunikat 22.12 „Pożegnanie trenera Sławomira Adamusa” (https://stal1938.pl/aktualnosci/pozegnanie-trenera-slawomira-adamusa/)
  — 38 lat pracy w klubie i Akademii, wychowanie pokoleń zawodników; NIE pierwszy trener → bez zmiany (M. Arczewski zostaje).
* Luki: 1liga.org — 403; radomiak.pl — 503 (stan z pkt 7: J. Carver, bez zmian).
* **Mechanizm na przyszłą zmianę w trakcie sezonu: paczka aktualizacji świata** (`src/engine/aktualizacjaSwiata/rocznik/paczki.ts`,
  zmiana `{ typ: "trener", klub, imie, nazwisko, kraj?, data: "RRRR-MM-DD", zrodlo }` + źródło w `zrodla`), NIE sam
  `src/data/trenerzy.ts`. Powód: paczka wchodzi i w nowej grze (koniec `nowaGraEtapami`), i w starym zapisie (migracja), czeka na
  swoją datę (`oczekujace`), omija klub gracza, a poprzedniego trenera oddaje na rynek wolnych (`uwolnijTrenera`). Wpis tylko
  w `trenerzy.ts` zmieniłby wyłącznie nowe gry (tak szły zmiany do listopada — przed powstaniem paczek 22.12). `trenerzy.ts`
  dopisać dopiero przy paczce na nowy sezon (stan startowy), żeby nowa gra nie dostawała zmiany dwa razy. Dziś nic do wpisania →
  paczka 1 bez zmian, sekcja 215 nieruszana.

### Prezesi — nowy plik `src/data/prezesiKlubow.ts` (NIEPODPIĘTY do silnika)
54 kluby: **48 z prezesem ze źródłem** (35 — strona pobrana i przeczytana, 13 — „indeks”), **6 luk**. Płeć: tylko Bruk-Bet
(„Pani Prezes”); wiek — żadne źródło go nie podaje.

Ekstraklasa:
* Lech Poznań — Piotr Rutkowski i Karol Klimczak, obaj Prezes Zarządu (https://www.lechpoznan.pl/ludzie,16.html)
* Legia Warszawa — Dariusz Mioduski, Prezes Zarządu; bieżące kierowanie: Marcin Herra (legia.com, 21.09.2026)
* Górnik Zabrze — Michał Siara (https://www.gornikzabrze.pl/klub/zarzad)
* Jagiellonia Białystok — Ziemowit Deptuła (jagiellonia.pl, 10.12.2025; powołanie od 1.01.2025)
* Raków Częstochowa — Wojciech Cygan (rakow.com — indeks, 403)
* GKS Katowice — Sławomir Witek (https://www.gkskatowice.eu/ludzie-gieksy)
* Zagłębie Lubin — Jacek Bednarz (https://www.zaglebie.com/Klub)
* Wisła Płock — Maciej Wiącek (komunikat 08.10.2026, wisla-plock.pl)
* Pogoń Szczecin — Alex Haditaghi (pogonszczecin.pl/struktura — indeks, 403)
* Radomiak Radom — Sławomir Stempniewski (radomiak.pl „O klubie” — indeks, 503; strona bez daty — do potwierdzenia)
* Korona Kielce — Leszek Czarny (korona-kielce.pl/zarząd — indeks, 403)
* Motor Lublin — Zbigniew Jakubas, „Właściciel i Prezes” (komunikat 18.11.2026 — indeks, 403)
* Cracovia — Murat Çolak (komunikat 15.07.2026, cracovia.pl)
* Widzew Łódź — Robert Dobrzycki, p.o./Chairman of the Board od 3.06.2026 (widzew.com — indeks, 403)
* Piast Gliwice — Mariusz Siewierski (komunikat 31.07, piast-gliwice.eu)
* Wisła Kraków — Jarosław Królewski (wislakrakow.com — strona skryptowa, indeks)
* **Śląsk Wrocław — Przemysław Nowicki, delegowany przez RN do pełnienia funkcji prezesa od 21.12.2026** (R. Jezierski odszedł;
  slaskwroclaw.pl — indeks, 403) — zmiana z tego tygodnia
* Wieczysta Kraków — Andrzej Turecki, Prezes Zarządu Wieczysta Kraków S.A. (kswieczysta.com)

I liga:
* Lechia Gdańsk — Paolo Urfer (lechia.pl, 24.07.2026) · Arka Gdynia — Wojciech Pertkiewicz (arka.gdynia.pl/wladze-klubu)
* Bruk-Bet Termalica — Danuta Witkowska, Prezes Klubu (brukbet.com) · Chrobry Głogów — Dariusz Kubiak (chrobry-glogow.pl)
* ŁKS Łódź — Marcin Janicki (lkslodz.pl — indeks, 403) · Miedź Legnica — Tomasz Brusiło (miedzlegnica.eu/wladze-50)
* Odra Opole — Tomasz Lisiński (odraopole.pl — indeks, 403) · Podbeskidzie — Krzysztof Sałajczyk (tspodbeskidzie.pl)
* Pogoń Grodzisk Maz. — Jakub Dębiec (pogongrodzisk.pl/kontakt) · Polonia Bytom — Sławomir Kamiński (bs.poloniabytom.com.pl)
* Polonia Warszawa — Gregoire Nitot (kspolonia.pl) · Puszcza Niepołomice — Jarosław Pieprzyca (puszcza-niepolomice.pl)
* Ruch Chorzów — Seweryn Siemianowski (raport III kw. 2026, ksruch.com — indeks, 403) · Stal Rzeszów — Rafał Kalisz (stalrzeszow.pl)
* Stal Mielec — Paweł Mrozik (komunikat 07.11.2026, stalmielec.com) · Pogoń Siedlce — Łukasz Firus (mkppogonsiedlce.pl, 12.01.2026)
* Warta Poznań — Artur Meissner (wartapoznan.pl, 01.07.2026)
* **Luka: Unia Skierniewice** — lista zarządu na stronie ładowana skryptem, nigdzie w oficjalnym źródle

II liga:
* Górnik Łęczna — Grzegorz Szkutnik (od 1.01.2026; gornik.leczna.pl — ekran weryfikacji, tylko indeks)
* Znicz Pruszków — Tomasz Matuszewski · Rekord — Janusz Szymura · Sandecja — Grzegorz Stawiarski (17.03.2026)
* Hutnik Kraków — Artur Trębacz (hutnikkrakow.com, 07.05.2026) · Podhale Nowy Targ — Michał Rubiś (nkp.podhale.pl/zarzad)
* Olimpia Grudziądz — Tomasz Asensky (BIP) · Chojniczanka — Jarosław Klauzo · Stal Stalowa Wola — Marcin Łopatka (stal1938.pl)
* Sokół Kleczew — Grzegorz Dobski · Lechia Zielona Góra — Maciej Murawski (lechia-zg.pl, 21.06.2025 — najnowsze; do potwierdzenia)
* Legia II / Śląsk II — prezes klubu macierzystego (pole `rezerwyKlubu`)
* **Luki:** GKS Tychy (strona podaje tylko 2 wiceprezesów KP GKS Tychy S.A.), Zawisza Bydgoszcz (ekran weryfikacji; w indeksie tylko
  prezes stowarzyszenia, nie spółki), Avia Świdnik (antybot), Świt Szczecin (strona nie podaje zarządu), Resovia (strona podaje
  zarząd stowarzyszenia wielosekcyjnego, nie spółki piłkarskiej)

### Podpięcie prezesów — propozycja dla właściciela obszaru osób (sekcje 17/86); dziś NIE zrobione
1. Jedno miejsce tożsamości: nowa funkcja `prezesRealny(s, klubId)` (np. w `src/engine/osobyGenerowane/`) — `PREZESI_KLUBOW[nazwa]`
   tylko dla `s.kluby[klubId].poziom <= 3` (zasada „prawdziwi tylko E–II liga”) i tylko w sezonie startowym 2026/27 (dalej osoba żyje
   w świecie gry). Rezerwy → wpis klubu z `rezerwyKlubu`.
2. Trzy miejsca, które dziś biorą `osobaZKlucza(\`prezes:${klubId}\`)`, mają najpierw pytać `prezesRealny`:
   `ludzieSwiata/index.ts` → `przejete()` (out.prezes) i `prezesGracza()`; `generatorZyciaKlubu/ludzie.ts` → `osobaZRozmow(…, "prezes")`;
   `generatorRozmow/osobowosc.ts` → `rozmowcaWirtualny` dla roli prezes (fallback `rozmowcaPrezes`). Klucz zostaje `prezes:<klubId>`
   (rozmowy starych zapisów), zmienia się tylko imię/nazwisko.
3. Oznaczenie prawdziwej osoby: `OsobaSwiata` i `OsobaKlubu` dostają `realny?: true` (jak `Zawodnik.realny`, `Klub.trenerReal`).
   W `nowaOsoba()` gałąź z `tz.realny` pomija warianty klucza `~uN` i `wolneImieWSwiecie` (prawdziwego człowieka się nie przemianowuje);
   kolizję rozstrzyga się po stronie generowanej osoby. Prezesi trafiają do `realneOsoby()` / `realneWyzsze()`
   (`osobyGenerowane/realne.ts`), więc `bezImiennika` nie wygeneruje ich imienników od III ligi w dół.
4. Rotacja: osoba z `realny` w `ludzieNowySezonRdzen` — bez emerytury i bez losowego odejścia w sezonie startowym; zmiana prezesa
   tylko przez paczkę świata (nowy typ zmiany „prezes” z datą i źródłem, jak „trener”).
5. Płeć: z pola `plec`, gdy źródło je podaje; inaczej z formy rodzajowej funkcji w źródle (np. „prezeska”, „powołana”), a gdy jej
   nie ma — z imienia wg list imion gry (`IMIONA_K`), z oznaczeniem „płeć ustalona z imienia”. Wiek: źródła nie podają — zostaje
   wiek z generatora (`osobaZKlucza` → `Math.max(wiek, 42)`), z oznaczeniem „wiek szacunkowy”, bez udawania faktu. DNA/twarz: z klucza jak dziś.
6. Stare zapisy: prezes widziany w rozmowach zmieniłby imię — decyzja właściciela: albo tylko nowe gry, albo migracja z wiadomością
   „zmiana na stanowisku prezesa” (wtedy przez paczkę). Parytet: tester 17 i 86 po podpięciu, oba tryby kariery.
## 19. Braki danych klubów — partia B (mazowieckie, łódzkie, wielkopolskie, kujawsko-pomorskie, pomorskie, opolskie; 24.12.2026)

Licznik: `npx tsx scripts/dane-klubow/luki.ts --wszystkie --woj <klucz>` (kluby poziomów 4–9 wszystkich ścieżek województwa).
Nowe wpisy w osobnych blokach „sesja 7, partia B (24.12)” na końcu `ZALOZENIE_KLUBOW` i `POJEMNOSC_KLUBOW`, każdy z URL-em
oficjalnego źródła (strona klubu). `REGIONALNE_DANE` bez zmian — nie znalazłem żadnego adresu boiska w oficjalnym źródle.

| województwo | klubów | bez roku przed → po | bez pojemności przed → po | bez adresu przed → po |
|---|---|---|---|---|
| mazowieckie | 468 | 259 → 255 | 24 → 24 | 1 → 1 |
| łódzkie | 333 | 205 → 198 | 84 → 84 | 2 → 2 |
| wielkopolskie | 481 | 219 → 217 | 8 → 7 | 0 → 0 |
| kujawsko-pomorskie | 216 | 31 → 31 | 43 → 42* | 17 → 17 |
| pomorskie | 290 | 55 → 55 | 66 → 65* | 30 → 30 |
| opolskie | 283 | 79 → 79 | 104 → 104 | 7 → 7 |

\* Kotwica Kórnik (wielkopolskie, 500 miejsc) gra w III lidze wspólnej ze ścieżkami kuj.-pom. i pomorską.
Spadki „bez roku” są większe niż liczba wpisów, bo rezerwy (II/III) dziedziczą rok pierwszej drużyny.

Wpisane (10: 9 lat założenia + 1 pojemność): Ożarowianka 1924, Escola Varsovia 2012, Zryw Sobolew 1946; KKS Koluszki 1925, KAS Konstantynów Łódzki 2014,
PSV Łódź 2018, UMKS Korab Łask 2017, Jutrzenka Bychlew 1946; Stal Pleszew 1927, Kotwica Kórnik 500 miejsc.

**Typowe powody luk:**
* kluby amatorskie (poziomy 6–9) zwykle mają tylko Facebooka (nie wolno go używać jako źródła) albo stronę bez historii;
  domeny w rodzaju „nazwaklubu.pl” często nie istnieją, są zaparkowane, mają strony w budowie albo należą do kogoś innego
  (np. juvenia.pl to klub pływacki z Wrocławia, lzszywocice.pl to tenis stołowy, wlynkowko.pl to deweloper);
* strony ZPN (lzpn.org, wielkopolskizpn.pl) nie mają publicznego katalogu klubów z rokiem założenia ani stadionem
  (WZPN ma tylko bazę herbów); pzpn.pl i laczynaspilka.pl są pominięte (403);
* strony OSiR/MOSiR opisują obiekt, ale nie wymieniają klubu (np. KCSiR Kwidzyn, ul. Sportowa 6, bez wzmianki o Suprze),
  więc nie da się przypisać adresu ani pojemności bez zgadywania; boiska wiejskie nie mają podanej pojemności;
* niejednoznaczna data na stronie klubu, czyli dwie daty bez wskazania jednej (lista do decyzji niżej);
* kilka luk to kluby z innych województw w tej samej lidze (Kluczevia Stargard, Ślęza Wrocław, Warta Gorzów) —
  zostawione partii, która ma te województwa, żeby nie zdublować kluczy.

**Do decyzji (źródło oficjalne podaje dwie daty, nic nie wpisano):**
* LZS Justynów (lzsjustynow.pl/historia): Koło LZS i sekcja piłki 1953, formalny klub LZS Justynów od 1998.
* Stoczniowiec Płock (stoczniowiecplock.pl/historia-klubu/): koło „Stal” faktycznie powołane w 1950, ale tradycyjnie podaje się 1949.
* Mszczonowianka (mszczonowianka.pl/historia.html): „dzieje sięgają czasów przedwojennych”, 1957 to zmiana nazwy — bez roku założenia.
* Kluczevia Stargard (kluczevia.pl/i/historia-klubu/6): „oficjalna data powstania 10 maja 1948” — w grze już jest rok (inne województwo, nie zmieniałem).
* **Decyzja 24.12 — LUKI z obiema datami (dane bez zmian):** LZS Justynów 1953 (koło LZS, sekcja) / 1998 (klub); Stoczniowiec
  Płock 1950 (koło „Stal”) / 1949 (data tradycyjna); Stal Pleszew 1927 (herb, PKS) / 1953 (KS Stal od 21.12.1953).
* **Przegląd S7 (24.12):** Stal Pleszew — NIE wpisane: oficjalna strona podaje dwie daty (1927 w herbie, nawiązanie do PKS;
  KS Stal działa od 21.12.1953) — luka do decyzji, jak LZS Justynów / Stoczniowiec Płock.
## 20. Kadry klubów UEFA 2026/27 (24.12.2026)

Wszystkie **232 kluby zagraniczne** LM/LE/LK 2026/27 (z eliminacjami) sprawdzone z aktualnymi zgłoszeniami UEFA:
partie LM 79 klubów (2753 zgłoszonych), LE 44 (1313), LK 109 (2514) — klub liczony w pierwszym pucharze, w którym gra.
Mechanizm: `scripts/kluby-europejskie/kadry_uefa.py` → `dopelnienia_kadry.json` (na klub: URL listy UEFA z clubId i data
pobrania) → `dopelnij.py` (kadry.ts; źródło z datą w `uzupelnienia.ts` „zrodla”). Idempotentne; przebudowa od zera:
buduj.py → kadry_uefa.py → dopelnij.py.

* **Źródło:** comp.uefa.com/v2/players?competitionId=1/14/2019&seasonYear=2027 — publiczne API, z którego uefa.com buduje
  strony „Squad” klubów w edycji (zwykłe GET, ≈1 zapytanie/s, bez blokad). Strony klubów nie były potrzebne: każdy uczestnik
  ma kadrę (≥ 23 zawodników) i listę UEFA.
* **Stan przed:** kadry były już prawdziwe (Wikipedia „Current squad” + zgłoszenia UEFA z pierwszej budowy) — luk „brak kadry”
  wśród uczestników 0. Błąd: **Inter** miał clubId AC Milan (50058) → w kadrze 31 zawodników Milanu (Maignan, Tomori, Modrić,
  Pulišić…). Poprawione: usunięci, dopisanych 6 zgłoszonych przez Inter (clubId 50138), źródło poprawione.
* **Zmiany:** 22 kluby; 16 dopisanych zgłoszonych (Inter 6, Man United 2, Getafe 2, Union SG, Sparta, Lyon, Kairat, Thun,
  Brann), 18 wierszy uzupełnionych pustymi polami z UEFA (głównie pozycja szczegółowa; data ur., waga, numer), 31 usuniętych
  (tylko Inter). Niczego nie nadpisano. Nowe gry i kolejne wczytania kadry gościa (mechanizm leniwy, jak dotąd); zapisy, w których
  gość już powstał, bez zmian. Nowi prawdziwi nie kolidują z generowanymi (świat menedżera/zawodnika na starcie i po 12 sezonach).
* **Luki:**
  - 39 wierszy „doSprawdzenia” — zawodnik w kadrze klubu A, a w UEFA wyłącznie pod clubId B (np. Echeverri: Man City / Benfica,
    Ethan Mbappé: Lille / PSG, Ismaheel: Qarabağ / Górnik Zabrze, Bushchan: Dynamo / Polissya). NIE usunięte: przy
    wypożyczeniach UEFA podaje klub macierzysty (Bushchan, Azo, Gjini mają w kadrze „on loan from” B), więc rekord nie
    rozstrzyga — do sprawdzenia na stronach klubów (lista w dopelnienia_kadry.json).
  - 610 wierszy uczestników bez daty urodzenia (141 klubów; najwięcej Debreceni VSC 25, Connah's Quay 17, Zimbru, Auda 14) —
    zawodnicy spoza list UEFA (eliminacje: listy niepełne); źródło nie podaje daty → pole puste.
  - ok. 420 zawodników klubów fazy ligowej spoza list UEFA (z Wikipedii, np. Torreense 19) — nie zgłoszeni do UEFA albo
    nieaktualni; bez oficjalnej strony klubu nie rozstrzygamy, zostają.
  - Kluby spoza 2026/27 w danych (196, na kolejne sezony) — poza zakresem; bez kadry: Sant Julià, Tuzla City, Sfântul Gheorghe,
    Domžale, Dnipro-1.
  - Kadry z pierwszej budowy pochodzą częściowo z en.wikipedii (README katalogu) — nie zmieniane tą partią.
