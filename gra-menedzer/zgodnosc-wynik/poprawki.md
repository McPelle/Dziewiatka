# Lista poprawek (raport zgodności)

- [wprowadzona] warmińsko-mazurskie — Mecze symulowane liczyły 7 zmian w okręgówce i klasie A (regulamin 2025/26), a mecz na żywo (zpn.ts) — 9. Ujednolicono do 9 (IV liga 7, B powrotne). (src/engine/zmiany.ts (TAB.WM); źródło: Regulaminy rozgrywek WMZPN 2026/27 (lipiec 2026), skrócone przepisy gry pkt 13)
- [wprowadzona] kujawsko-pomorskie — K-PZPN wymaga w IV lidze licencji UEFA A (gra: UEFA B). Dodano wymagania licencyjne według ZPN (tylko potwierdzone: K-PZPN, WMZPN); pozostałe — dotychczasowe wartości ogólne. (src/engine/licencje.ts; źródło: Załącznik nr 5 K-PZPN 2026/27, pkt 12)
- [wprowadzona] kujawsko-pomorskie — Podokręg Bydgoszcz: z klasy B awansują tylko mistrzowie grup (gra dawała wicemistrzom dwumecz barażowy, przewidziany wyłącznie w Podokręgu Toruń). (src/engine/regulyZpn.ts (KP:A>B); źródło: Załącznik nr 7 K-PZPN 2026/27, pkt 5)
- [wprowadzona] dolnośląskie — Obowiązkowe minimum spadków z IV ligi to 3 (nie 5): przy awansie wicemistrza do III ligi i braku spadkowiczów z III ligi utrzymują się 14. i 15. Wcześniej gra przy „pustym” roku dopychała dodatkowe awanse z okręgówek zamiast utrzymywać 14./15. drużynę. (src/engine/regulyZpn.ts (DOL:IV>OKR); źródło: Regulamin rozgrywek DZPN 2026/27 v1.3, § 29 ust. 1 lit. d)
- [wprowadzona] warmińsko-mazurskie — Baraż z drużyną ligi wyższej („pierwszySpadkowy”): gdy spadkowicz obronił się w barażu, silnik zdejmował go ze spadających, ale nie liczył zajętego miejsca barażowego — IV liga i okręgówka W-M rosły o 1 drużynę na sezon (16→17→18→19 w symulacji). Miejsce barażowe liczone teraz jak przybysz; liczebność stała (16). (src/engine/sezon.ts (nowySezonWlasciwy — ileSpada); źródło: Regulaminy rozgrywek WMZPN 2026/27, zał. 7 pkt 2–3 i 6–7 (IV liga i grupy okręgówki po 16 drużyn))
- [wprowadzona] małopolskie — Mecz symulowany i asystent liczyły IV ligę 5 i klasę B jako zmiany powrotne (MZPN 2025/26); regulamin 2026/27: 7 na wszystkich szczeblach, powrotne w klasie B tylko aneksem podokręgu. Ujednolicono z meczem na żywo (zpn.ts: 7). (src/engine/zmiany.ts (TAB.MZPN); źródło: Regulamin rozgrywek IV ligi i niższych klas MZPN 2026/2027 (zatw. 27.07.2026; bezpośredni PDF, link ze strony Podokręgu Limanowa), § 14 ust. 8 i 10 — https://malopolskizpn.pl/wp-content/uploads/2026/07/Regulamin_4-liga_2026-27_280726.pdf)
- [wprowadzona] opolskie — zmiany.ts miał „przyjęte” 5/7/7/7, zpn.ts 6/6/7/P. Tekst regulaminu OZPN 2026/27 przeczytany 03.12.2026 (§ 22 ust. 1–3): 4 liga i okręgowa 6, klasa A 7, klasa B zmiany powrotne — zmiany.ts ujednolicony z zpn.ts. (src/engine/zmiany.ts (TAB.OPO) ↔ src/engine/zpn.ts (OPO.zmiany); źródło: Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027), § 22 — https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714)
- [wprowadzona] śląskie — Śl. ZPN: młodzieżowcem w IV lidze może być wyłącznie obywatel polski — dodano mlodziezowiecPolak (wcześniej liczono też cudzoziemców). Rocznik 2005 dla jednego z dwóch młodzieżowców — niemodelowany. (src/engine/zpn.ts (SLA.mlodziezowiecPolak); źródło: Regulamin rozgrywek IV ligi Śl. ZPN 2026/27, uchw. 42/26/Z (skan, OCR))
- [wprowadzona] śląskie / mazowieckie / wielkopolskie — V liga ma własny wymóg młodzieżowca (pole mlodziezowcy.V) zamiast liczyć się jak okręgówka. Mazowiecki ZPN V=1 i Wielkopolski ZPN (Piąta liga) V=1 — z konfiguracji generatora ze źródłami (RR MZPN Warszawa 2026/27 § 8; RR WZPN 2026/27 § 10). Brak pola = dotychczasowe zachowanie. (src/engine/zpn.ts (mlodziezowcy.V, jestVLiga), src/engine/swiat.ts (wymogMlodziezowca); źródło: RR Mazowieckiego ZPN 2026/27 § 8; RR WZPN 2026/27 (uchw. VIII/93/2026) § 10)
- [do zrobienia] śląskie — Śl. ZPN V liga: V = 0 TYMCZASOWO, BEZ ŹRÓDŁA (dotychczasowa wartość). Komentarz w zpn.ts mówi o 1 młodzieżowcu (uchw. 43/26/Z), ale regulamin V ligi to skan, którego nie udało się odczytać OCR (przeciążona maszyna) — do zmiany po weryfikacji. (src/engine/zpn.ts (SLA.mlodziezowcy.V = 0); źródło: https://slzpn.pl/wp-content/uploads/2026/07/Regulamin-rozgrywek-V-ligi-w-sezonie-2026_27.pdf (skan, nieodczytany))
- [wprowadzona] wszystkie — Przyczyna utraty drużyny w ligach o stałej liczebności (okręgówka Kraków I, V liga Gdańsk I, okręgówka Podlaskie): bilans spadków był obcinany do zera, więc gdy z ligi awansowało wyżej więcej drużyn, niż przybyło z dołu, a regulamin wymuszał minimum spadków, dodatkowych awansów z ligi niżej było o 1 za mało; końcowe uzupełnianie tolerowało brak 1 drużyny (próg „typowa − 1” także dla IV/V ligi i okręgówek). Teraz dodatkowi awansujący liczeni z bilansu bez obcięcia, a ligi o stałej liczebności uzupełniane do pełnego składu (klasy A/B/C — bez zmian, ±1). (src/engine/sezon.ts (nowySezonWlasciwy: bilansSurowy, uzupełnianie lig); źródło: K-PZPN zał. 7 2026/27 pkt 2–5; WMZPN zał. 7 pkt 8; LZPN 2026/27 § 21 („spada tyle, aby liga liczyła N”; miejsce uzupełnia kolejna drużyna ligi niżej))
- [wprowadzona] wszystkie — Liczebność KAŻDEJ grupy stała wg regulaminu 2026/27 (rozmiar z danych): klasy A/B/C nie „pływają” już losowo o ±1–2 drużyny co sezon, a decyzje epoki o powiększaniu grup (10 → 12 → 14) są wyłączone; luki uzupełnia kolejna drużyna ligi niżej / nowe zgłoszenia, nadmiar w najniższej klasie przechodzi do innej grupy podokręgu. (src/engine/sezon.ts, src/engine/generatorEpoki/ligi.ts (generatorAwansowSpadkow/liczebnosc.ts — LICZEBNOSC_STALA); źródło: PZPN XII/183 § 1–3; regulaminy ZPN 2026/27 („spada tyle drużyn, aby liga liczyła N”; liczbę grup i drużyn ustala wydział gier na sezon))
- [wprowadzona] lubelskie / warmińsko-mazurskie — Gdy rywal z ligi wyższej w barażu („przedostatni”/„pierwszySpadkowy”/miejsca) wycofał się albo awansował, silnik dopisywał go do spadkowiczów zamiast realnej drużyny — okręgówka Biała Podlaska rosła 16 → 17. Teraz jego miejsce w barażu zajmuje najniżej sklasyfikowana drużyna nad strefą spadku. (src/engine/sezon.ts (baraż z drużyną ligi wyższej — wymuszony spadek); źródło: LZPN zał. 7 2026/27 (Biała Podlaska: 3. drużyna klasy A vs 15. okręgówki); XII/183 § 1 ust. 2)
- [wprowadzona] wszystkie — Rezerwy w jednej klasie z pierwszym zespołem w najniższej klasie ścieżki (np. Borowiak II Czersk, Poznań FC II, Czarni II Lubanowo): rezerwy schodzą klasę niżej (poza symulację), uzupełnianie lig nie wprowadza rezerw do klasy pierwszego zespołu; klub wycofany z rozgrywek nie wraca przez uzupełnianie przed terminem reaktywacji. (src/engine/sezon.ts (uzupelnijLige, awanseZRodzenstwa, najniższa klasa); źródło: PZPN IX/140 § 2 ust. 7–8, § 19)
- [wprowadzona] wszystkie — Licencja na 3. Ligę jest warunkiem awansu z IV ligi (klub gracza: stadion min. 500 miejsc albo stadion zastępczy) — wcześniej sprawdzano tylko awans do Ekstraklasy, 1. i 2. Ligi. (src/engine/licencjaKlubu.ts (proceduraLicencyjna), src/engine/sezon.ts (R101); źródło: System licencyjny PZPN 2026/27 (uchwała 1/5 z 30.01.2026), pkt 3.6 — proces nadzwyczajny dla klubów IV ligi awansujących do III ligi)
- [wprowadzona] wszystkie — Kaskada spadków zależnych w jednej grupie ścieżki (np. Klasa A Warszawa II: spadek z 6.–9. miejsca przy 14 drużynach — testy gry): spadkowicze z ligi wyżej ponad regulaminowe minimum + 2 trafiają do grup równoległych tej klasy (podział na grupy przez ZPN), zamiast spychać drużyny z górnej połowy tabeli. (src/engine/sezon.ts (nowySezonWlasciwy — bilans spadków, LICZEBNOSC_STALA); źródło: regulaminy ZPN 2026/27 — spadki zależne i podział na grupy wg kryterium terytorialnego (np. MZPN, LZPN § 21))
- [wprowadzona] opolskie — 13. drużyny obu grup klasy okręgowej grają dwumecz o utrzymanie (dogrywka i karne) tylko, gdy łączna liczba spadkowiczów z okręgówek jest nieparzysta (spadli z IV ligi + 8 awansujących z klasy A − 4 awansujących do IV ligi); przegrany spada — wcześniej opisany w tekście, nierozgrywany. (src/engine/regulyZpn.ts (OPO:OKR>A, barazUtrzymania), src/engine/sezon.ts (nowySezonWlasciwy, strefyTabeli), generatorAwansowSpadkow; źródło: Regulamin Rozgrywek OZPN 2026/2027 (uchwała Zarządu OZPN 14/2026 z 25.06.2026; załącznik do artykułu pilkaopolska.pl/regulamin-rozgrywek-ozpn-na-sezon-2026-2027), § 21 ust. 5–8 i § 58 ust. 3 (tekst przeczytany 03.12.2026) — https://pilkaopolska.pl/wp-content/plugins/download-attachments/includes/download.php?id=44714; komunikat WG OZPN z 21.05.2025 (losowanie par 13. drużyn))
- [bez źródła] śląskie — Młodzieżowiec: IV 2, V 0, OKR 0, A 0, B 0 (tylko obywatel polski) (V liga — tymczasowo)

## Różnice dla województw z generatora (scripts/wojewodztwa)

### swietokrzyskie
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Licencje trenerskie: bez źródła — IV B, OKR B, A C, B C
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)
- Brak w konfiguracji: Strona szpnkielce.pl wyświetla wyzwanie anty-botowe — użyto tylko bezpośrednich plików PDF i publicznego API wpisów WordPress.
- Brak w konfiguracji: Regulamin PP ŚZPN 2026/27 opublikowany jako skan (PDF bez warstwy tekstowej) — odczytany OCR (tesseract), sprawdzone ręcznie: uczestnicy, dogrywka, zmiany, nagrody.

### lodzkie
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Licencje trenerskie: bez źródła — IV B, OKR B, A C, B C
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)
- Brak w konfiguracji: Szczegóły rund PP ŁZPN (§7: „zostaną przedstawione w późniejszym terminie”) — nieopublikowane; struktura z terminarzy regiowyniki.pl.

### lubelskie
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)
- Brak w konfiguracji: Wysokość nagród finansowych za finały PP LZPN/Oddziałów — ustala Zarząd LZPN (kwot nie opublikowano w regulaminie).
- Brak w konfiguracji: Strona new.lzpn.pl niedostępna — użyto lzpn.pl (regulaminy 2026/27).

### mazowieckie
- Puchar ZPN: bez źródła — obowiązkowo: III, IV, V
- Awanse/spadki: brak — granice z regulaminem: OKR>A, A>B; bez reguły (zasady domyślne „wymiana”): IV>OKR
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Licencje trenerskie: bez źródła — IV B, OKR B, A C, B C
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)

### podkarpackie
- Młodzieżowiec: bez źródła — IV 1, OKR 1, A 0, B 0
- Spoza UE: bez źródła — IV 3, OKR 2, A 2, B 2
- Baraże (dogrywka): bez źródła — remis w barażu: dogrywka i karne
- Awanse/spadki: bez źródła — granice z regulaminem: IV>OKR, OKR>A, A>B
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Licencje trenerskie: bez źródła — IV B, OKR B, A C, B C
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)
- Brak w konfiguracji: Zasady awansów klas A/B: pobrano uchwałę Podokręgu Rzeszów (2026/27) i zasady Krosno/Dębica 2025/26; Jarosław i Stalowa Wola — brak opublikowanych PDF (przydział grup wg nazwy podokręgu i położenia klubów).
- Brak w konfiguracji: Nagrody za mistrzostwa lig — brak potwierdzonych źródeł (tylko nagrody PP wg regulaminu).

### wielkopolskie
- Awanse/spadki: brak — granice z regulaminem: OKR>A, A>B; bez reguły (zasady domyślne „wymiana”): IV>OKR
- Łańcuch lig (bilans): brak — brak struktury rozgrywek (uruchom struktura.py)
- Okna transferowe: bez źródła — amatorzy (III liga i niżej): lato 1 VII–30 IX, zima 1 II–pocz. IV; zawodowe: 1 VII–8 IX, 1 II–koniec II (nie zweryfikowano z tekstem uchwały PZPN (VIII/124 z późn. zm.) — dokument nieodnaleziony w publicznych źródłach osiągalnych z sieci raportu)
- Brak w konfiguracji: Nagrody finansowe w PP WZPN i za mistrzostwa lig — regulaminy ich nie określają (brak źródła).
- Brak w konfiguracji: Kwota awansów ze stref do etapu wojewódzkiego — z losowania 2026/27 (po 1 zwycięzcy strefy); regulamin nie podaje liczby.
