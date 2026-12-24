# Raport sesji 3 — hala i plaża (futsal, piłka plażowa)

Każdy punkt: zrobione / źródło / co jest modelem / ryzyka / commit.


## Status D1–D15 (WSPOLNE_ZASADY §8) — audyt 22.12
| D | Dotyczy | Status |
|---|---|---|
| D1 4K | tak (widok 3D hali/areny) | do poprawy: parkiet i piasek bez tekstur 4K — potrzebne źródła 4K (nie wymyślam własnych; do ustalenia z właścicielem 4K) |
| D2 postać | nie (bez postaci w scenach hali/plaży) | nie dotyczy |
| D3 wzorzec, nasz wygląd | tak (3D, tablica TV) | zgodne (własna grafika, bez logo); FILMY_ANALIZA — do zastosowania przy tablicy TV, gdy sesja 7 poda belkę wspólną |
| D4 silnik | częściowo (wspólny renderer) | zgodne (startujScene, bez własnego silnika) |
| D5 zero kształtów zastępczych | tak | poprawione (usunięte trybuny z prostopadłościanów, stożki, siatka-box; siatki ze wspólnego modułu) |
| D6 iPhone 17 Pro Max, WebGPU | tak | zgodne (fabryka WebGPU/WebGL, oszczędzanie baterii) |
| D7 narzędzia, bez cudzych zasobów | tak | zgodne (bez zewnętrznych modeli, zdjęć, Mixamo) |
| D8 stroje | częściowo (wybór obuwia) | zgodne: bez własnych modeli strojów — 3D strojów tylko agent 4K; obuwie wg przepisów |
| D9 unikalni ludzie, juniorzy bez twarzy | tak (sędziowie, juniorzy MMP) | zgodne (unikalni sędziowie, juniorzy tylko tekst) |
| D10 mecz poziomo | nie (hala/plaża — streszczenie, relacja w panelu) | nie dotyczy |
| D11 powtórki 3D | nie | nie dotyczy |
| D12 przepisy, nic nie zmyślamy | tak | zgodne (organ + źródło w README, modele opisane) |
| D13 4 kariery 1:1 | tak | zgodne (sekcja 100: rok gry w obu trybach, deterministycznie) |
| D14 punkty listy | tak | zgodne: 60/60 punktów sesji 3 |
| D15 zrzuty przed pokazaniem | tak (3D) | poprawione: zrzuty hali i areny sprawdzone, błąd pól karnych naprawiony |

### Znalezione u innych
- `ui/three/trybuny3d.ts` — `ustawWymiaryBoiska` przycina boisko do 90–120 × 45–90 m: trybun hali futsalu (25–42 m) i areny plażowej (35–37 m) nie da się zbudować tym modułem. Propozycja: opcjonalny tryb „hala/arena” w module trybun (właściciel modułu stadionu).

## H8 — kontrola formatu play-off i finałów
- **Zrobione:** walidator formatu `kontrolaFormatu.ts` (play-off, Superpuchar, baraże, MP plażowe, Puchar Polski), FORMATY_FP, sekcja parytetu 100 — 20 rozgrywek finałowych i 10 pucharów bez naruszeń w obu światach.
- **Źródło:** regulamin Futsal Ekstraklasy 2024/25 i kolejne art. 4.2; PZPN II/24, II/25, II/29 z 11.08.2025; PZPN II/29 z 19.02.2026; FIFA Futsal LotG 2025/26 Law 10; FIFA Beach Soccer LotG 2024/25 Law 10.
- **Model gry:** brak nowych elementów modelu (sprawdzenie istniejących).
- **Ryzyka:** regulamin FE na 2026/27 mógł się zmienić — gra stosuje tekst jednolity z 28.08.2024; liczba karnych (Law 10.3: 5 na drużynę) — wynik karnych to model (3–5 trafień).
- **Commit:** commit z kodem punktu w tytule

## H9 — puchary ZPN w futsalu
- **Zrobione:** zdobywcyZPN(), nazwaPucharuZPN(), wpis do gabloty/raportu po finale ZPN, lista w zakładce (puchar futsalu), test w sekcji 100.
- **Źródło:** PZPN II/29 z 11.08.2025 — etap I w ZPN, 16 zdobywców.
- **Model gry:** format pucharów ZPN (8 drużyn, 3 rundy, terminy) — bez zmian, model z 2.1.17.
- **Ryzyka:** regulaminy 16 ZPN nieznane — format wojewódzki może się różnić (więcej rund, turnieje); brak zmian losu.
- **Commit:** commit z kodem punktu w tytule

## H10 — zimowe turnieje halowe w tle
- **Zrobione:** wspólny silnik turniejów (turniej.ts), rejestr rozgrywek w tle (swiat.ts, rejestrSwiata.ts), turniej zimowy (zimowe.ts), wpisy w raporcie dnia, gablota, zakładka „Świat” (PanelHaliPlazy), test w sekcji 100.
- **Źródło:** brak ogólnopolskiego regulaminu — punkty i dogrywka z Przepisów Gry FIFA (futsal 2025/26, plaża 2024/25).
- **Model gry:** cały format turnieju zimowego (termin, 8 drużyn, grupy, półfinały), dobór drużyn i ich siła.
- **Ryzyka:** turniej zawsze jeden na sezon (kluby osób + kluby z ligi pierwszej osoby); kluby różnych osób z różnych lig grają w jednym turnieju (uproszczenie).
- **Commit:** commit z kodem punktu w tytule

## H13 — MMP U-21 w piłce plażowej
- **Zrobione:** mlodziezPlaza.ts (rejestr), wstawianie drużyny osoby zgłoszonej po utworzeniu edycji, test w sekcji 100.
- **Źródło:** PZPN II/29 z 19.02.2026 (art. 5, 6, 8, 12).
- **Model gry:** formuła turnieju (8 drużyn, grupy, półfinały), termin, granica wieku z nazwy kategorii, drużyny fikcyjne.
- **Ryzyka:** realna formuła MMP U-21 może być inna (np. eliminacje); brak oficjalnej listy drużyn.
- **Commit:** commit z kodem punktu w tytule

## H15 — akademia: sekcja futsalu juniorów
- **Zrobione:** akademia.ts (sekcjaJuniorowFutsalu, druzynaAkademii), wstawianie juniora sekcji do MMP (mlodziez.ts, minimalna zmiana wstawOsoby), sekcja w zakładce Futsal, test w sekcji 100.
- **Źródło:** PZPN V/85 z 25.05.2021 (S.01), VII/104 z 30.07.2024 art. 3, II/28 z 11.08.2025 art. 3 i 6.
- **Model gry:** lista klubów z sekcją futsalu, dobór kadry 14 wg oceny halowej.
- **Ryzyka:** Przepisy Licencyjne 2021 mogą być zastąpione nowszymi; junior bez sekcji w klubie nie gra MMP (jak wcześniej).
- **Commit:** commit z kodem punktu w tytule

## H14 — rozgrywki kobiet: futsal i plaża (katalog + tabele)
- **Zrobione:** kobiety.ts (6 rozgrywek w rejestrze), silnik: grupy stałe, pary z tabel (II4–I1…), losowanie i gospodarz słabszy; test w sekcji 100.
- **Źródło:** Regulamin Ekstraligi Futsalu Kobiet 2021/22 i następne (art. 1, 12, 23); PZPN VIII/130 z 30.08.2017; PZPN II/30 z 11.08.2025; PZPN II/29 z 19.02.2026 (art. 1, 2).
- **Model gry:** drużyny i siła, terminy, grupy ZPN Ekstraligi, Puchar plażowy kobiet (8 drużyn), finał MP kobiet po grupach.
- **Ryzyka:** regulamin Ekstraligi z 2021 i I ligi z 2017 mogą być nieaktualne (PP 2025 wymienia 32 drużyny I ligi); brak oficjalnych list drużyn.
- **Commit:** commit z kodem punktu w tytule

## H16 — Liga Mistrzów UEFA w futsalu
- **Zrobione:** europa.ts (UFCL w rejestrze), mistrzPolskiFutsal(), silnik: jedna znana grupa (grupaStala); test w sekcji 100.
- **Źródło:** Regulamin UFCL 2026/27 art. 14; uefa.com (format i terminy 2026/27, nowy format od 2025/26, grupy rundy głównej).
- **Model gry:** liczba drużyn (44), przydział do ścieżek, siła federacji, etykiety klubów zagranicznych, terminy od 2027/28, losowanie 1/4.
- **Ryzyka:** rzeczywisty przebieg 2026/27 (Piast w 1/8 z Semey — tylko w wynikach wyszukiwania) nie jest odtwarzany — wynik symulowany; zwycięzca 2025/26 nieznany (etykieta „obrońca tytułu”).
- **Commit:** commit z kodem punktu w tytule

## H17 — Euro Winners Cup (plaża)
- **Zrobione:** EWC w europa.ts, mistrzPolskiPlaza(); test w sekcji 100.
- **Źródło:** beachsoccer.com (EWC 2026: daty, miejsce, grupy A–I); en.wikipedia (wtórne: 35 klubów, format).
- **Model gry:** liczba klubów na kraj, awans 7 drugich, termin od 2027, siła, etykiety klubów.
- **Ryzyka:** BSWW nie publikuje formalnych zasad kwalifikacji; format zmienia się co rok.
- **Commit:** commit z kodem punktu w tytule

## H18 — Mistrzostwa Europy w futsalu z eliminacjami, kadra A
- **Zrobione:** reprezentacje.ts (EURO futsalu), progKadry() w kadry.ts, powołania na bieżąco w swiat.ts, wycinek awansu w turniej.ts, historia EURO 2026 w zakładce; test w sekcji 100.
- **Źródło:** uefa.com: format EURO 2026, wyniki EURO 2026, kandydaci EURO 2030.
- **Model gry:** format eliminacji 2030, terminy, wybór gospodarza losem, skład 16 przy jednym gospodarzu, siła reprezentacji.
- **Ryzyka:** UEFA ogłosi format i gospodarza 2030 — wtedy trzeba podmienić model; cała runda główna ujawniana naraz.
- **Commit:** commit z kodem punktu w tytule

## H19 — Mistrzostwa Europy U-19 w futsalu
- **Zrobione:** U-19 EURO w reprezentacje.ts (rejestr), test w sekcji 100.
- **Źródło:** uefa.com „2027 U19 Futsal EURO: Match dates”.
- **Model gry:** cykl od 2029, gospodarz od 2029, przydział do rund, brak meczu o 3. miejsce, siła.
- **Ryzyka:** granica wieku U-19 (rocznik) — z progu kadry gry, nie z regulaminu UEFA (niezweryfikowany rocznik).
- **Commit:** commit z kodem punktu w tytule

## H20 — Mistrzostwa Europy kobiet w futsalu (katalog)
- **Zrobione:** EURO kobiet w reprezentacje.ts (rejestr, bez osób), test w sekcji 100.
- **Źródło:** uefa.com „UEFA Women's Futsal EURO 2027 dates and format”.
- **Model gry:** skład rundy elitarnej, baraż, format finałów, kolejne edycje.
- **Ryzyka:** udział Polski w rundzie elitarnej 2026 niezweryfikowany — w grze może być inny niż w rzeczywistości.
- **Commit:** commit z kodem punktu w tytule

## H21 — Mistrzostwa Świata FIFA w futsalu i w piłce plażowej z eliminacjami
- **Zrobione:** MŚ futsalu 2028 i MŚ plażowe 2027 (+ kolejne) w reprezentacje.ts, historia MŚ w zakładce Kadry; test w sekcji 100.
- **Źródło:** uefa.com (format eliminacji MŚ 2028), inside.fifa.com (MŚ 2024, MŚ plażowe 2025, gospodarz 2027, MŚ kobiet 2025), beachsoccer.com (kwalifikacje 2025).
- **Model gry:** przejścia między rundami, baraże, terminy, uczestnicy spoza Europy, termin MŚ plażowych 2027, format kwalifikacji plażowych 2027.
- **Ryzyka:** gospodarz MŚ 2028 i terminy MŚ plażowych 2027 nieznane; kwalifikacje plażowe do MŚ 2027 mogły już się odbyć — wynik w grze symulowany.
- **Commit:** commit z kodem punktu w tytule

## H22 — Euro Beach Soccer League
- **Zrobione:** EBSL w reprezentacje.ts (dywizjeEBSL — awanse/spadki), silnik: etap „reszta” (runda spadkowa); test w sekcji 100.
- **Źródło:** beachsoccer.com (Superfinał, spadki i awanse 2025; Dywizja B 2026); en.wikipedia (wtórne — sezon 2026).
- **Model gry:** liczba drużyn Dywizji A (12), faza zasadnicza, awans do Superfinału, Dywizja B 10, terminy, siła.
- **Ryzyka:** sprzeczne źródła co do liczby drużyn Dywizji A w 2026 (8 vs 12 w 2025); regulamin BSWW niepublikowany.
- **Commit:** commit z kodem punktu w tytule

## H23 — Igrzyska Europejskie i turnieje towarzyskie reprezentacji
- **Zrobione:** towFutsal (rejestr), IGRZYSKA i historia 2023; test w sekcji 100.
- **Źródło:** ANOC 13.03.2026 (program Stambuł 2027); beachsoccer.com / european-games.org (Tarnów 2023).
- **Model gry:** turniej towarzyski (termin, rywale, format).
- **Ryzyka:** jeśli piłka plażowa zostanie dopisana do programu 2027 — trzeba dodać turniej.
- **Commit:** commit z kodem punktu w tytule

## H24 — ranking reprezentacji i rozstawienia
- **Zrobione:** ranking.ts (Elo, siła z punktów), hook w swiat.ts po etapach reprezentacji seniorów, sekcja rankingu w zakładce Kadry; test w sekcji 100.
- **Źródło:** inside.fifa.com (FIFA Futsal World Ranking — Elo, 2024); uefa.com (rozstawienia wg współczynnika); beachsoccer.com/rankings.
- **Model gry:** punkty startowe, wagi meczów, przeliczenie na siłę.
- **Ryzyka:** punkty nie odpowiadają realnym rankingom FIFA/BSWW (brak wpisanych wartości); współczynnik UEFA liczony inaczej niż Elo.
- **Commit:** commit z kodem punktu w tytule

## H27 — sędziowie futsalu i plaży
- **Zrobione:** sedziowie.ts (pula, obsady, awanse/spadki), licznik meczów w rozegrajLigi (dzien.ts, osobny los), obsada następnego meczu i liczebność klas w zakładce; test w sekcji 100.
- **Źródło:** Konwencja Sędziowska PZPN (VII/93), PZPN III/34 z 9.02.2022, Regulamin FE art. 25.1, FIFA Futsal LotG 2025/26 i Beach Soccer LotG 2024/25 Przepisy 5–6.
- **Model gry:** liczebność klas, oceny, zasady awansu/spadku (po 2), skład obsady w niższych ligach, sędziowie ZPN bez nazwisk.
- **Ryzyka:** rzeczywista lista sędziów PZPN nie jest wpisana (generowani); kryteria awansów III/34 uproszczone do oceny.
- **Commit:** commit z kodem punktu w tytule

## H29 — licencje klubowe w futsalu
- **Zrobione:** licencja.ts (kryteria, terminy, decyzje, sankcje), sekcja w zakładce Futsal; test w sekcji 100.
- **Źródło:** PZPN V/85 z 25.05.2021; Regulamin FE art. 2 i 23.
- **Model gry:** spełnienie kryteriów losowo, sankcje, odwołanie.
- **Ryzyka:** przepisy 2021 mogą być zastąpione; kara punktowa nie odejmowana w tabeli (świadomie — bez zmiany tabel istniejących lig).
- **Commit:** commit z kodem punktu w tytule

## H30 — hale: wymiary, pojemność, wynajem
- **Zrobione:** obiekty.ts (hale i areny), zgodnyZPrzepisem1, obiekt w zakładce; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepis 1; PZPN V/85 (I.03, I.04); Regulamin FE art. 23.
- **Model gry:** pojemności, dokładne wymiary w przedziałach, koszty wynajmu.
- **Ryzyka:** koszty i pojemności nie pochodzą ze źródeł (model) — wyraźnie opisane w README.
- **Commit:** commit z kodem punktu w tytule

## H31 — sezonowa arena plażowa
- **Zrobione:** arena plażowa w obiekty.ts (wymiary, piasek, sezon, koszt), wiersz w zakładce Plaża; test w sekcji 100 (kod w commicie H30, ten commit — dokumentacja i kontrola H31).
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepis 1; PZPN II/29 z 19.02.2026.
- **Model gry:** pojemność, koszt, daty rozstawienia.
- **Ryzyka:** 40 cm piasku to wymóg zawodów międzynarodowych — w grze stosowany do wszystkich aren (uproszczenie).
- **Commit:** commit z kodem punktu w tytule

## H32 — sponsorzy, premie, budżet sekcji
- **Zrobione:** budzet.ts, sekcja Budżet drużyny w zakładce; test w sekcji 100.
- **Źródło:** PZPN II/24 art. 4, II/28 art. 9, II/25 art. 9, II/29 z 19.02.2026 art. 5, 12, 15; Regulamin FE art. 3.7 i 25.1.
- **Model gry:** sponsorzy, dotacja, premie, podróże, sędziowie niższych lig, koszty obiektów.
- **Ryzyka:** budżet tylko informacyjny — nie zasila finansów klubu (finanse poza obszarem sesji).
- **Commit:** commit z kodem punktu w tytule

## H33 — okna rejestracyjne i transfery w futsalu (Extranet)
- **Zrobione:** okna.ts (oknaLigi, uprawnionyOd), dzien.ts: dolacz i rozegrajLigi (uprawnienie od okna), widok i zakładka; testy: sekcja 100, sekcje 66–69/77/82 i latka206b zielone.
- **Źródło:** Regulamin FE art. 9.3, 9.6; PZPN II/25 art. 10; PZPN VII/104 art. 4; PZPN II/29 z 19.02.2026 art. 5–6.
- **Model gry:** okno zimowe FE, III liga ZPN, runda jesienna = połowa terminarza.
- **Ryzyka:** zmiana zachowania (regulaminowa): oferty z 20 września do lig już grających dają grę dopiero od okna zimowego — mniej meczów w jesieni dla takich osób.
- **Commit:** commit z kodem punktu w tytule

## H35 — frekwencja, bilety, transmisje (model)
- **Zrobione:** frekwencja.ts (mecz i bilans drużyny), bilety w budzet.ts, wiersz w zakładce; test w sekcji 100.
- **Źródło:** tylko I.03 (sektor gości) — PZPN V/85; reszta model.
- **Model gry:** wypełnienie hali, ceny biletów, transmisje — całość.
- **Ryzyka:** liczby nie odpowiadają realnej frekwencji Futsal Ekstraklasy (świadomie bez wymyślonych danych „realnych”).
- **Commit:** commit z kodem punktu w tytule

## H37 — kariera dwutorowa i stałe przejście do futsalu
- **Zrobione:** glowna.ts (przejście, powrót, AI), zgoda.ts (uprawnienie w dyscyplinie głównej), dzien.ts (oferty bez klubu 11-osobowego), przycisk i sekcja Kariera dwutorowa; testy: sekcja 100, 66–69/77/82, latka206b zielone.
- **Źródło:** PZPN VII/104 z 30.07.2024 art. 2 i 5.
- **Model gry:** wynagrodzenie (×3), decyzja AI, warunek „wolny zawodnik”.
- **Ryzyka:** rozwiązanie umowy w piłce 11-osobowej odbywa się w module kontraktów (poza obszarem sesji) — tu tylko warunek.
- **Commit:** commit z kodem punktu w tytule

## H38 — licencje trenerskie UEFA Futsal C/B/A
- **Zrobione:** trener.ts (warunki, kursy, postęp), dzien.ts (postęp kursu), sekcja w zakładce Zasady; test w sekcji 100.
- **Źródło:** UEFA Coaching Convention 2025 (art. 23, godziny); uefa.com (Futsal B 120 h); PZPN V/85 P.04.
- **Model gry:** tempo kursu, opłaty, liczenie roku pracy, brak wymogu UEFA C piłkarskiej.
- **Ryzyka:** podpisanie Konwencji 2025 przez PZPN i jej wdrożenie — niezweryfikowane; licencja nie zmienia jeszcze uprawnień trenera w lidze (P.04 bez poziomu).
- **Commit:** commit z kodem punktu w tytule

## H39 — powołania wszystkich kategorii i statystyki reprezentacyjne
- **Zrobione:** statystykiKadry() w kadry.ts, sekcja w zakładce Kadry, powołania do turniejów (swiat.ts — H18); test w sekcji 100.
- **Źródło:** kategorie kadr — KADRY_FP (2.0.6, pzpn.pl); dane z historii gry.
- **Model gry:** progi powołań, udział w meczu, gole.
- **Ryzyka:** brak kadry U-21 / U-17 futsalu w grze (nie zweryfikowane w źródłach); kadry kobiet bez osób.
- **Commit:** commit z kodem punktu w tytule

## H41 — trening futsalowy i plażowy
- **Zrobione:** trening.ts (programy, dni, przyrost, zmęczenie), wołany z dnia gry, sekcja Trening w zakładce; testy: sekcja 100, 66–69/77/82, latka206b.
- **Źródło:** literatura jak w README 2.0.6 (Travassos 2018, Lejeune 1998) — brak regulacji.
- **Model gry:** dni, przyrost, zmęczenie, programy.
- **Ryzyka:** dodatkowy przyrost umiejętności (w granicach istniejącego limitu sezonu) — balans do obserwacji.
- **Commit:** commit z kodem punktu w tytule

## H42 — przeniesienie umiejętności na boisko 11-osobowe
- **Zrobione:** przeniesienie.ts (wkład w OVR z wag silnika), sekcja w Historii; test w sekcji 100.
- **Źródło:** wspólny model umiejętności gry (umiejetnosci.ts) + literatura z README 2.0.6.
- **Model gry:** wielkość przyrostu (z 2.0.6), brak — wkład liczony wagami silnika.
- **Ryzyka:** wkład w OVR po zaokrągleniu bywa niewidoczny (ułamki punktu).
- **Commit:** commit z kodem punktu w tytule

## H43 — parkiet i piasek: urazy, upał, kalendarz bez kolizji
- **Zrobione:** nawierzchnia.ts, rozwoj.ts (opis urazu, upał w zmęczeniu), dzien.ts (temperatura, kolizja w jednym dniu); testy: sekcja 100, 66–69/77/82, latka206b.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepisy 4.4 i 7.5; FIFA Futsal LotG 2025/26 Przepis 1; literatura z README 2.0.6.
- **Model gry:** temperatury, próg upału, mnożnik zmęczenia, lista opisów urazów.
- **Ryzyka:** opis urazu zmieniony po losowaniu typu — długość z typu ogólnego (świadomie: los urazów bez zmian).
- **Commit:** commit z kodem punktu w tytule

## H45 — prasa i wywiady
- **Zrobione:** prasa.ts (artykuły, wywiady, odpowiedzi), wpięcie w koniec ligi (dzien.ts) i rozgrywki w tle (swiat.ts), sekcja Prasa w Historii; test w sekcji 100.
- **Źródło:** brak — model.
- **Model gry:** całość (zdarzenia, odpowiedzi, skutki).
- **Ryzyka:** brak połączenia z ogólnym modułem rozgłosu 11-osobowego (poza obszarem sesji).
- **Commit:** commit z kodem punktu w tytule

## H46 — relacja tekstowa na żywo (futsal i plaża)
- **Zrobione:** relacja.ts, ostatni mecz osoby (UdzialFP.ostatni), komponent Relacja w zakładce; testy: sekcja 100, latka206b.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepisy 3.8, 7.1, 7.3, 13.4–13.5; FIFA Beach Soccer LotG 2024/25 Przepisy 3.8, 7.1, 12.
- **Model gry:** czasy zdarzeń, opisy, autor gola.
- **Ryzyka:** relacja nie jest symulacją na żywo (wynik znany wcześniej) — tryb streszczony zgodnie z zakresem sesji.
- **Commit:** commit z kodem punktu w tytule

## H47 — grafiki TV i plansze rozgrywek
- **Zrobione:** grafikaTV.ts (tablica, plansza, skróty), komponenty TablicaTV i PlanszaTabeli; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 (7.1, 7.3, 13.4–13.5); FIFA Beach Soccer LotG 2024/25 (7.1).
- **Model gry:** wygląd, skróty, licznik fauli uproszczony.
- **Ryzyka:** to grafika 2D w panelu — grafiki 3D/4K oprawy TV meczu 11-osobowego nie są ruszane.
- **Commit:** commit z kodem punktu w tytule

## H48 — hala i boisko plażowe w 3D (wspólny renderer)
- **Zrobione:** Obiekt3DFP.tsx (scena, linie, bramki, trybuny), przycisk w zakładce; kontrola statyczna w sekcji 100; tsc czysty.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepis 1; FIFA Beach Soccer LotG 2024/25 Przepis 1.
- **Model gry:** trybuny, kolory, otoczenie, kamera.
- **Ryzyka:** nie sprawdzone wizualnie w przeglądarce w tej sesji (brak bramki zrzutów dla tego widoku) — warto dodać do bramki zrzutów; bez zawodników na boisku (wersja streszczona).
- **Commit:** commit z kodem punktu w tytule

## H49 — stroje do futsalu i na plażę
- **Zrobione:** stroje.ts (warianty, walidacja Przepisu 4), sekcja Strój w zakładce; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepis 4.4; FIFA Futsal LotG 2025/26 Przepis 4.
- **Model gry:** warianty i kolory, korki/podeszwa — zasady hal.
- **Ryzyka:** wybór nie zmienia jeszcze modelu 3D postaci (kreator 3D strojów — poza zakresem streszczonym); zapisany w osobie, gotowy do podpięcia.
- **Commit:** commit z kodem punktu w tytule

## H50 — jeden organizm: te same dane w obu trybach, test parytetu, regresja
- **Zrobione:** test wielodniowy i statyczny w sekcji 100; poprawka czystości widoku trener.ts; regresja (66–69, 77, 82, 100, latka206b, tsc).
- **Źródło:** zasada jednego silnika (docs/ZASADA_JEDNEGO_SILNIKA.md).
- **Model gry:** —
- **Ryzyka:** test nie przechodzi przez pełny dzień gry dalejDzien (świeży świat bez osób rozgłosu) — moduły dnia wołane bezpośrednio z listą osób.
- **Commit:** commit z kodem punktu w tytule

## P122 — protokół meczu futsalu
- **Zrobione:** przepisyMeczu.ts (PROTOKOL, sprawdzProtokol, zmianaDozwolona), sekcja Przepisy meczu w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepisy 3.1, 3.2, 3.4; Regulamin FE art. 26.5, 32.4.
- **Model gry:** —
- **Ryzyka:** składy drużyn rywali nie są modelowane zawodnik po zawodniku — protokół sprawdzany dla list w silniku (osoby, testy).
- **Commit:** commit z kodem punktu w tytule

## P123 — walkower i wycofanie w futsalu
- **Zrobione:** walkowerFutsal, wycofanieFutsal, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Regulamin FE art. 5.6–5.8, 8; PZPN II/25 art. 9, 19.
- **Model gry:** zapis walkowera obustronnego (0:0).
- **Ryzyka:** drużyny w grze nie wycofują się same (brak symulacji kryzysów finansowych sekcji) — reguły gotowe do użycia.
- **Commit:** commit z kodem punktu w tytule

## P124 — limity obcokrajowców i młodzieżowców
- **Zrobione:** LIMITY_PROTOKOLU, mlodziezowiec, brakMlodziezowcow, warunek spoza UE, polacyNaBoisku; test w sekcji 100.
- **Źródło:** Regulamin FE art. 9.11, 32.6, 32.7; PZPN II/25 art. 10; Regulamin Ekstraligi Futsalu Kobiet; PZPN II/29 art. 6.
- **Model gry:** —
- **Ryzyka:** limit młodzieżowców II ligi — w źródle tylko dla I ligi (II liga: 0).
- **Commit:** commit z kodem punktu w tytule

## P125 — uprawnienie w Extranecie (futsal)
- **Zrobione:** EXTRANET, wniosekWTerminie, badaniaWazne, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Regulamin FE art. 9.3, 9.6, 9.13.1; PZPN II/25 art. 10, 16.
- **Model gry:** —
- **Ryzyka:** gra nie śledzi godziny złożenia wniosku przez gracza (dzień gry bez godzin) — dołączenie w ostatnim dniu okna traktowane jak przed 16:00.
- **Commit:** commit z kodem punktu w tytule

## P126 — wiek juniora w seniorskim futsalu
- **Zrobione:** WIEK_SENIORA, juniorMozeGracSeniorow, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Regulamin FE art. 9.14–9.15; Regulamin Ekstraligi Futsalu Kobiet art. 12 ust. 9.
- **Model gry:** plaża — jak futsal (brak przepisu).
- **Ryzyka:** wyjątek 15-latka nie jest dostępny w ofertach gry (oferty od 16 lat) — reguła gotowa.
- **Commit:** commit z kodem punktu w tytule

## P127 — protesty i odwołania
- **Zrobione:** PROTESTY, rozpatrzProtest, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Regulamin FE art. 16; PZPN II/25 art. 20; PZPN II/29 z 19.02.2026 art. 16.
- **Model gry:** przedłużenie terminu w święto (+12 h).
- **Ryzyka:** w grze drużyny nie składają protestów same (brak zdarzeń spornych w symulacji streszczonej).
- **Commit:** commit z kodem punktu w tytule

## P128 — Fair Play i ranking kartek
- **Zrobione:** FAIR_PLAY, punktyFairPlay, wiersz Kartki w zakładce, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Regulamin FE art. 5.2 i 18 (brak klasyfikacji w kryteriach).
- **Model gry:** punktacja kartek — w całości model.
- **Ryzyka:** brak źródła na Puchar Fair Play — tylko informacja.
- **Commit:** commit z kodem punktu w tytule

## P130 — statystyki futsalowe w profilu
- **Zrobione:** profil.ts, wiersze w Historii; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepis 7.1; FIFA Beach Soccer LotG 2024/25 Przepis 7.1 (czas gry do wskaźników).
- **Model gry:** —
- **Ryzyka:** historia sezonów ograniczona do 20 ostatnich (jak w 2.0.6).
- **Commit:** commit z kodem punktu w tytule

## Przegląd zgodności z WSPOLNE_ZASADY (H8–P130)
- **Zrobione:** przegląd punktów H8–P130 pod WSPOLNE_ZASADY; poprawka Obiekt3DFP.tsx (import PRZEPIS_1, usunięte kształty zastępcze), PRZEPIS_1 uzupełniony o koło środkowe, pole karne i punkty karne.
- **Źródło:** docs/WSPOLNE_ZASADY.md (gałąź claude/wspolne-zasady) §1–§5.
- **Model gry:** —
- **Ryzyka:** widok 3D jest uboższy (bez trybun i siatek) do czasu udostępnienia modeli przez właścicieli; siatka bramek futsalu/plaży — do zgłoszenia w sesji głównej.
- **Zgodność z WSPOLNE_ZASADY:** OK po poprawce; wcześniej odstępstwa w H48 (kształty zastępcze, wymiary przepisane ręcznie) — naprawione w tym commicie. Pozostałe punkty H8–P130: OK (bez strojów 3D, bez ciał/twarzy, bez zmian w meczu 3D i silniku meczu 11-osobowego).
- **Commit:** commit z kodem punktu w tytule

## P131 — bezpieczeństwo meczu w hali (impreza masowa)
- **Zrobione:** IMPREZA_MASOWA, imprezaMasowa, wiersz w zakładce, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** Ustawa o bezpieczeństwie imprez masowych, art. 3 pkt 1 i 3 (t.j. Dz.U. 2023 poz. 616).
- **Model gry:** pojemność obiektu (H30).
- **Ryzyka:** nie sprawdzono nowszego tekstu jednolitego po 2023.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P132 — ubezpieczenie NNW i urazy halowe we wspólnej historii zdrowia
- **Zrobione:** dziennik urazyFP (rozwoj.ts), UBEZPIECZENIE, dopuszczenieNaPlaze, sekcja Zdrowie w Historii; test w sekcji 100.
- **Źródło:** PZPN II/29 z 19.02.2026 art. 6 ust. 6, art. 14 ust. 3; Regulamin FE art. 22.4.
- **Model gry:** NNW zapewniane przez drużynę.
- **Ryzyka:** licznik urazów kariery (z.urazy) prowadzi moduł zdrowia (sesja 2) — tu nie zmieniany.
- **Zgodność z WSPOLNE_ZASADY:** OK (zdrowie — tylko odczyt wspólnego urazu, bez zmian w module sesji 2)
- **Commit:** commit z kodem punktu w tytule

## P133 — dogrywka 2×5 min i karne w meczach pucharowych
- **Zrobione:** ROZSTRZYGNIECIE, czasDogrywki, tekst w Przepisach meczu, kontrola meczów pucharowych; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 Przepisy 7.3, 10.2, 10.3, 13; PZPN II/29 z 11.08.2025; II/24 art. 6; FIFA Beach Soccer LotG 2024/25 Przepisy 10.2–10.3.
- **Model gry:** wynik karnych (3–5 trafień) — model z 2.1.17.
- **Ryzyka:** przeniesienie fauli akumulowanych do dogrywki nie wpływa na wynik streszczony (tylko w opisie).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P134 — kary finansowe i dyscyplinarne sekcji
- **Zrobione:** KARY_SEKCJI, karaSekcji, kara licencyjna w budzet.ts; test w sekcji 100.
- **Źródło:** PZPN II/25 art. 9; PZPN II/29 z 19.02.2026 art. 10, 12; PZPN V/85; Regulamin FE art. 8, 16.
- **Model gry:** —
- **Ryzyka:** kary nakładane automatycznie tylko licencyjne (inne zdarzenia — niestawienie, wycofanie — nie są symulowane).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P135 — kolejność wykonawców rzutów karnych
- **Zrobione:** kolejnoscKarnych, tekst w Przepisach meczu; test w sekcji 100.
- **Źródło:** FIFA Futsal LotG 2025/26 i FIFA Beach Soccer LotG 2024/25, Przepis 10.3.
- **Model gry:** kolejność wg oceny, bramkarz na końcu.
- **Ryzyka:** wynik karnych w meczach streszczonych nadal z modelu (3–5 trafień) — kolejność gotowa dla meczu na żywo.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P137 — czerwona kartka na plaży
- **Zrobione:** czerwonePlaza, uzupelnienie, przepis w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepis 3.8; PZPN II/29 z 19.02.2026 art. 10 ust. 5–6.
- **Model gry:** szansa czerwonej i tempo goli w przewadze — model z 2.1.16.
- **Ryzyka:** trzy jednoczesne czerwone nie występują w modelu streszczonym (najwyżej jedna czerwona drużyny w meczu) — reguła gotowa.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P138 — format turnieju plażowego i zmęczenie między meczami
- **Zrobione:** seria meczów plażowych w graOsoby (dzien.ts), ZMECZENIE_TURNIEJU; testy: sekcja 100, 66–69/77/82, latka206b.
- **Źródło:** format zjazdów i turniejów — regulamin 2026 (II/29) + model 2.0.6.
- **Model gry:** wielkość kary oceny i kondycji.
- **Ryzyka:** ocena osoby w zjeździe niższa niż wcześniej — wpływ na nagrody indywidualne (progi ocen) do obserwacji.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P139 — pogoda na plaży
- **Zrobione:** pogodaPlazy (nawierzchnia.ts), wpisy pogody w relacji, przepis w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepisy 5 i 7.5.
- **Model gry:** wiatr, szansa burzy, długość przerwy, próg upału.
- **Ryzyka:** burza nie prowadzi do przełożenia meczu (zawsze wznowienie) — upraszczenie.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P140 — protokół meczu plażowego
- **Zrobione:** KADRA_PLAZY, kadraPlazyOk, protokół plaży w sprawdzProtokol, przepis w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepis 3; PZPN II/29 z 19.02.2026 art. 6.
- **Model gry:** —
- **Ryzyka:** składy drużyn rywali nie są modelowane imiennie.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P141 — zgłoszenia na plaży i letnie okno
- **Zrobione:** ZGLOSZENIA_PLAZY, terminZgloszeniaPlazy, przepis w Zasadach, kontrola z oknami (H33); test w sekcji 100.
- **Źródło:** PZPN II/29 z 19.02.2026 art. 5 ust. 3–5, art. 6 ust. 4.
- **Model gry:** terminy kolejnych sezonów.
- **Ryzyka:** system składania list (Extranet) — niezweryfikowany.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P142 — statystyki plażowe: przewrotki jako typ gola
- **Zrobione:** typ gola w dzien.ts (osobny los), pole przewrotki, profil i wiersz w Historii, przepis w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepis 12.
- **Model gry:** udział 20%.
- **Ryzyka:** brak danych o rzeczywistym udziale przewrotek w golach.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P143 — walkower i niestawienie się na plaży
- **Zrobione:** walkowerPlaza, przepis w Zasadach; test w sekcji 100.
- **Źródło:** PZPN II/29 z 19.02.2026 art. 6, 7, 8, 10, 12.
- **Model gry:** zapis walkowera jako zwycięstwo w czasie regulaminowym.
- **Ryzyka:** niestawienie drużyn nie jest symulowane — reguła gotowa.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P144 — kolizja z okresem przygotowawczym 11-osobowym
- **Zrobione:** oboz.ts, sprawdzenie w rozegrajLigi (dzien.ts), przyciski gracza i menedżera w zakładce; testy: sekcja 100, 66–69/77/82, latka206b.
- **Źródło:** PZPN VII/104 z 30.07.2024 art. 5; zapisy umów (2.1.9).
- **Model gry:** terminy okresów, decyzje AI, wybór gracza.
- **Ryzyka:** zmiana zachowania: zawodnicy z kontraktem częściej opuszczają lipcowe mecze plażowe i zimowe futsalu — balans do obserwacji.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P145 — sędziowie plażowi w komentarzu
- **Zrobione:** wpisy sędziów w relacji plażowej, przepis w Zasadach; test w sekcji 100.
- **Źródło:** FIFA Beach Soccer LotG 2024/25 Przepisy 5–6.
- **Model gry:** treść wpisów.
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P147 — doping w futsalu i na plaży (wspólny moduł z piłką 11-osobową)
- **Zrobione:** engine/antydoping (wspólne zasady), antydopingFP.ts (kontrole), hook w graOsoby, przepis w Zasadach; testy: sekcja 100, latka206b.
- **Źródło:** ustawa o zwalczaniu dopingu w sporcie (2017); Przepisy Antydopingowe POLADA 2021 art. 10.2.
- **Model gry:** szansa kontroli, brak wpadek.
- **Ryzyka:** moduł zasad nowy i wspólny — zgłoszony sesji głównej (piłka 11-osobowa powinna go importować, nie robić własnego).
- **Zgodność z WSPOLNE_ZASADY:** OK — nowy wspólny moduł zamiast wersji tylko dla hali (zgłoszone do sesji głównej)
- **Commit:** commit z kodem punktu w tytule

## P148 — tygodniowy raport sekcji Hala i plaża
- **Zrobione:** raportTygodnia.ts, wpis poniedziałkowy (dzien.ts), sekcja w zakładce; testy: sekcja 100, latka206b.
- **Źródło:** dane gry (raport dnia).
- **Model gry:** kategorie wpisów.
- **Ryzyka:** dziennik osoby AI jest krótki (12 wpisów) — raport osób AI może być niepełny (gracz: 60 wpisów).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P149 — wpływ hali i plaży na wycenę i profil
- **Zrobione:** wycena.ts (premia, szacunek), sekcja w Historii; test w sekcji 100.
- **Źródło:** wartość bazowa — silnik gry (swiat.ts wartosc).
- **Model gry:** premie procentowe i limit.
- **Ryzyka:** premia nie wpływa na prawdziwe oferty transferowe, dopóki właściciel modułu transferów jej nie podepnie.
- **Zgodność z WSPOLNE_ZASADY:** OK — bez zmian w module transferów/finansów (tylko odczyt wartosc)
- **Commit:** commit z kodem punktu w tytule

## P150 — asystent przepisów „dlaczego nie gra” (hala i plaża)
- **Zrobione:** dlaczego.ts, sekcja w zakładkach Futsal/Plaża; regresja: sekcje 66–69, 77, 82, 100 (136 kontroli w sekcji 100), latka206b, tsc — zielone.
- **Źródło:** zbiorczo: PZPN VII/104, Regulamin FE art. 9, PZPN II/25 art. 10, PZPN II/29 art. 6 — jak w punktach H33, P124–P126, P132, P144.
- **Model gry:** próg kondycji 35 (z 2.0.6).
- **Ryzyka:** kolizja z meczem 11-osobowym pokazywana ogólnie (wynik dnia meczu zależy od kalendarza ligi 11-osobowej).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Podsumowanie sesji 3
- **Zrobione: 60 z 60 punktów** z polecenia — H8, H9, H10, H13–H24, H27, H29–H33, H35, H37–H39, H41–H43, H45–H50 oraz P122–P128, P130–P135, P137–P145, P147–P150; każdy punkt to osobny commit na `claude/sesja3-hala`.
- Punkty H26, H28, H34, H36, H40, H44 nie były w poleceniu tej sesji (nie ruszane); H1–H7, H11, H12, H25 i P121, P129, P136, P146 — zrobione wcześniej.
- Regresja: `npx tsc --noEmit -p .` czysty; parytet trybów — sekcje 66–69, 77, 82 i nowa 100 (136 kontroli) zielone; `scripts/latka206b` zielony.
- Nowe pola zapisu — wszystkie opcjonalne (stare zapisy bez zmian): `swiat`, `ranking`, `sedziowie`, `trenerzy`, w osobie: `glowna`, `program`, `prasa`, `stroj`, `oboz`, `urazyFP`, `kontrole`, w udziale: `uprawnionyOd`, `ostatni`, `seria`, `przewrotki`.
- Zmiany zachowania z powodu regulaminowego (opisane w commitach): okna rejestracyjne (H33), kolizja futsal/plaża tego samego dnia (H43), okres przygotowawczy klubu (P144), zmęczenie w zjeździe plażowym (P138).
- Do decyzji sesji głównej / właścicieli: siatki bramek futsalu i plaży oraz trybuny 3D (moduły właścicieli), podpięcie premii wyceny (P149) w module transferów, import wspólnego modułu `engine/antydoping` przez piłkę 11-osobową (P147).
- **Zgodność z WSPOLNE_ZASADY:** OK (odstępstwa w H48 naprawione w commicie „zgodność z WSPOLNE_ZASADY”).

## Poprawka H48 — siatki bramek ze wspólnego modułu, pola karne futsalu (zrzuty kontrolne)
- **Zrobione:** siatki przez siatkaNaBramke (PRZEPIS_1), wydzielona budowa sceny, poprawione łuki pola karnego, zrzuty kontrolne (Playwright, hala i arena); test w sekcji 100.
- **Źródło:** FIFA Futsal LotG Przepis 1 (bramka 3 × 2 m, głębokość 0,8 / 1 m); FIFA Beach Soccer LotG 2024/25 Przepis 1 (5,5 × 2,2 m).
- **Model gry:** głębokość siatki plażowej (domyślna modułu), kolory siatki.
- **Ryzyka:** trybuny hali i areny — czekają na tryb hali w trybuny3d (właściciel); nawierzchnia (parkiet, piasek) bez tekstur 4K — do zrobienia przez źródła 4K (D1).
- **Zgodność z WSPOLNE_ZASADY:** D5 OK (bez kształtów zastępczych); D1 — do poprawy (tekstury 4K parkietu i piasku); D15 — zrzuty sprawdzone.
- **Commit:** commit z kodem punktu w tytule

## P149 — hak premii hali i plaży w wycenie transferowej
- **Zrobione:** premiaWyceny.ts (czysty odczyt, bez importów silnika — bez cyklu swiat.ts ↔ wycena), hak `>>> HAK sesji 3` w wycenaTransferowa (mnożnik 1 + premia); test w sekcji 100 (bez hali ×1, z osiągnięciami +5,5%); latka206b i parytet zielone.
- **Źródło:** MODEL GRY (README P149) — przepisy nie określają wycen.
- **Model gry:** wysokość premii (1% trofeum, 1% nagroda, 0,2% mecz kadry, 0,1% rozgłos, limit 10%).
- **Ryzyka:** plik poza obszarem (transfery) — zmiana 4 linii, wydzielona komentarzami; do akceptacji właściciela przy scaleniu.
- **Zgodność z WSPOLNE_ZASADY:** OK (D12 — model opisany w README)
- **Commit:** commit z kodem punktu w tytule

## Nawierzchnie 4K, oznaczenia wg Przepisu 1 i bramki wg producentów (hala i plaża)
- **Zrobione:** nawierzchnie 4K (parkiet — kafel powtarzalny ~550 px/m; piasek — 4096 px + normalne + geometria nierówności), oznaczenia futsalu i plaży wg Przepisu 1, bramki wg producentów, zrzuty kontrolne (hala z góry, przy bramce, narożnik; plaża przy bramce, z góry, narożnik). Poprawka w siatkaBramki (dach siatki) — osobny commit c746fc8d.
- **Źródło:** FIFA Futsal LotG 2025/26 i Beach Soccer LotG 2024/25 (Przepis 1); Junckers, Mondo, UEFA.com; producenci bramek i siatek (Kübler, Artec, Huck, Stadia, Sodex, FORZA, Marty Sport, Pesmenpol, Decathlon).
- **Model gry:** długości klepek, odcienie i połysk; barwa piasku; nierówności piasku; wymiar płótna chorągiewek; długość znaczników plaży (0,5 m).
- **Ryzyka:** trybuny, ściany i dach hali oraz trybuny areny — następny etap (prośba użytkownika; zgłoszone sesji głównej); malowana nawierzchnia turniejowa — później.
- **Zgodność z WSPOLNE_ZASADY:** D1 — tekstury do 4096 px; D5 — bez kształtów zastępczych; D12 — każdy wymiar ze źródła albo opisany jako model; D15/D16 — zrzuty sprawdzone (porównanie z W1–W20 dotyczy meczu 11-os.; tu kontrola z opisem przepisów i producentów).
- **Commit:** commit z kodem punktu w tytule

## Budynek hali i arena plażowa 3D, parkiet z odbiciami, piasek zryty grą (etap 2 — czeka na przegląd D16)
- **Zrobione:** hala3d.ts, arena3d.ts, terenPiasku.ts, odbicieParkietu.ts, tekstury4kFP.ts; parkiet/linie/bramka wg uwag sesji głównej; zrzuty etapu 2 (07bc15b9) wysłane do przeglądu przed tym commitem; parytet 66–69, 77, 82, 100 i tsc zielone. Osobno: APK (472f56c8).
- **Źródło:** PZPN IX/159; Sport Plus TT-BETA-P; FIFA Stadium Guidelines 5.2; UEFA U-19 Futsal EURO art. 29/31; Puławy, Ursynów, Gryfino; NUSSLI, FIFA (Paradise Arena, Luque); Beach Soccer LotG 2024/25 i Competition Guide; IHF, FIBA, FIVB.
- **Model gry:** barierki, kratownice, okładziny, kolory, liczba opraw, rozkład trybun, teren piasku, siatki za bramkami.
- **Ryzyka:** etap czeka na akceptację zrzutów — nie wypuszczać w wydaniu przed decyzją sesji głównej; wydajność gęstej siatki piasku (~300 tys. wierzchołków) na słabych telefonach — lekka grafika ma rzadszą siatkę; węzły/zwis siatki bramki — moduł sesji 4.
- **Zgodność z WSPOLNE_ZASADY:** D1 — tekstury do 4096 px; D5 — bez kształtów zastępczych; D12 — źródła albo MODEL w README; D15/D16 — zrzuty przed pushem kodu (07bc15b9).
- **Commit:** commit z kodem punktu w tytule

## Generator setek unikalnych hal i aren (każdy element), wnętrze hali i otoczenie areny (etap 3 — próbka do przeglądu D16)
- **Zrobione:** generatorObiektow.ts (projektHali, projektAreny, odciskiElementow, naruszeniaPrzepisow); hala3d: dach 3 typy, okna, świetliki, wentylacja, 3 typy opraw, kostka wideo, wejścia, flagi, reklamy, cokół z listwą (zamiast czarnego pasa); arena3d: niebo (słońce, chmury), 4 tła, maszty, pagody VIP, flagi, krawędź piaskownicy, membrana nad trybuną, cięższe słupy siatek; taśma prosta (napięta, po grzbietach piasku); podłoga PU i zużycie lakieru; strażnik w sekcji 100 (300+300, per element, przepisy). Zrzuty próbki (12 hal, 8 aren) wysłane przed pushem kodu.
- **Źródło:** Futsal LotG 2025/26 i Beach Soccer LotG 2024/25 (Przepis 1); PZPN IX/159; UEFA U-19 Futsal EURO art. 29/31; Junckers, MFMA; Kübler, Stadia, FORZA, Marty, Artec, Huck; Hussey, Sport Plus; NUSSLI; BSWW (ziarno); FIFA Beach Soccer Competition Guide.
- **Model gry:** barwy, kształty dachów i tła, liczby i rozmiary elementów dekoracyjnych (opisane w README).
- **Ryzyka:** wydajność gęstych scen (piasek ~300 tys. wierzchołków, drzewa instancjonowane) na słabych telefonach — lekka grafika upraszcza; prawdziwe obiekty klubów 1:1 — brak publicznych danych o wyglądzie (tylko pojemności, README — luki).
- **Zgodność z WSPOLNE_ZASADY:** D1 — tekstury do 4096 px; D5 — bez kształtów zastępczych (namioty pagody, membrana, drzewa nieregularne); D12 — przepisy jako granice, reszta MODEL w README; D15/D16 — próbka 20 obiektów przed pushem.
- **Commit:** commit z kodem punktu w tytule

## Poprawki po przeglądzie etapu 3: wnętrze hali w ujęciu TV, otoczenie areny na poziomie hal (etap 4 — przegląd D16)
- **Zrobione:** arenaOtoczenie.ts (morze, molo, drzewa, maszt, namiot, MGLA); arena3d: nowe otoczenie, bandy z markami, siatka mesh na tyłach trybun, mgła; hala3d: flagi na ścianach, słupy i rygle, blacha trapezowa, kostka tylko ≥ 11 m; Obiekt3DFP: mgła, dalsza płaszczyzna kamery, hala bez dodatkowych świateł. Zrzuty etapu 4 przed kodem; parytet zielony.
- **Źródło:** Referencje kształtu: molo Gdańsk-Brzeźno, Paradise Arena, Nazaré (zdjęcia publiczne tylko jako wzór); Beach Soccer LotG 2024/25 (reklamy ≥ 1 m); FIFA Competition Guide (siatki, tablica).
- **Model gry:** kształty i wymiary otoczenia, barwy, gęstości, nazwy marek.
- **Ryzyka:** koszt sceny areny (shader morza, drzewa instancjonowane) — lekka grafika: rzadsza siatka morza, mniej drzew; areny czekają na akceptację sesji głównej.
- **Zgodność z WSPOLNE_ZASADY:** D5 — usunięte pudełkowe miasto, drzewa z listowiem zamiast kul, namioty z ramą; D15/D16 — zrzuty etapu 4 przed kodem.
- **Commit:** commit z kodem punktu w tytule

## Hale i areny wobec wzorca Gra B: kibice (wspólny tłum 3D), bandy LED, jaśniejsze światło (etap 5 — przegląd D16)
- **Zrobione:** tlumFP.ts (wspólny tłum 3D na krzesełkach hali i areny), bandy LED (hala poziom ≤ 2, arena), światło i ekspozycja, ograniczenie odbicia, usunięta podwójna posadzka; zrzuty etapu 5 (b2bb77c7) przed kodem; parytet zielony.
- **Źródło:** Wzorzec Gra B N1–N14 (tylko jako wzorzec poziomu); Futsal / Beach Soccer LotG Przepis 1 (reklamy ≥ 1 m).
- **Model gry:** zapełnienie trybun, barwy kibiców (ziarno), natężenia świateł, ekspozycja.
- **Ryzyka:** szczegółowość postaci kibiców zależy od wspólnego modułu sesji 5 (bryły z prostopadłościanów); koszt tłumu na słabych telefonach — limit 700 w lekkiej grafice, LOD/impostory z atlasu do podpięcia po scaleniu.
- **Zgodność z WSPOLNE_ZASADY:** D15/D16 — porównanie z wzorcem Gra B przed wysłaniem; D5 — bryły kibiców to wspólny moduł (zgłoszone).
- **Commit:** commit z kodem punktu w tytule

## Hale i areny wobec wzorca Gra B — cienie, grunt i trawa, światło na boisko, banery, wstęga LED, znaki WYJŚCIE (etap 6 — przegląd D16)
- **Zrobione:** arena3d (grunt, kępy trawy, maszty, tył trybun, jezioro), obiekt3dBudowa (zacienienie zagłębień piasku, cienie, mapa światła podłogi), Obiekt3DFP (cienie słońca), hala3d (banery, wstęga LED, znaki WYJŚCIE, światło), arenaOtoczenie (listowie), generatorObiektow (ciemniejsze ściany górne). Zrzuty etapu 6 (ded31105) z parami klatek Gra B w README; parytet zielony.
- **Źródło:** Wzorzec Gra B N1, N4, N7 (porównanie obok siebie, tylko wzorzec); PN-EN ISO 7010 (znak E001 — rysunek modelowy).
- **Model gry:** natężenia i rozkład światła, mapa światła, kępy trawy, rozmiary banerów, wstęga LED.
- **Ryzyka:** cienie i gęsty piasek — koszt na słabych telefonach (lekka grafika: bez cieni); szczegółowość kibiców — moduł sesji 5.
- **Zgodność z WSPOLNE_ZASADY:** D15/D16 — porównanie z Gra B obok siebie przed wysłaniem (pary w README).
- **Commit:** commit z kodem punktu w tytule

## Hala i arena we wspólnym potoku meczu: łańcuch obrazu (bloom TV, OutputPass), adapter stadionFP (kształt Stadion3D), tablica wyników, poprawki barw nieba
- **Zrobione:** stadionFP.ts, tablicaFP.ts, łańcuch obrazu w Obiekt3DFP, kamera TV w hali, naprawione upraszczanie materiałów (lekka), niebo (tonemapping + sRGB), rozkład tłumu w lekkiej, gęstsze morze w lekkiej; parytet zielony.
- **Źródło:** Mecz3D (parametry bloom obrazu TV), Futsal i Beach Soccer LotG Przepis 7 (czas gry).
- **Model gry:** —
- **Ryzyka:** podpięcie stadionFP w Mecz3D należy do sesji 4 (zgłoszone); siatkaTkanina / podepnijTkaniny i lawkaRezerwowych3d nie są jeszcze w tej gałęzi — podepnę po scaleniu.
- **Zgodność z WSPOLNE_ZASADY:** jeden potok obrazu dla trzech dyscyplin (zasada sesji głównej).
- **Commit:** commit z kodem punktu w tytule

## Frekwencja H35 → zapełnienie trybun 3D, obchód 360° hali i areny
- **Zrobione:** widok.ts: obiekt.zapelnienie = średnia frekwencja / pojemność (futsal); hala3d/arena3d: tłum z zapełnienia; obchód 360° (etap7/obchod360_*.jpg); KONTROLA etapu 7.
- **Źródło:** silnik H35 (frekwencja).
- **Model gry:** plaża — zapełnienie z ziarna (brak frekwencji plaży w silniku).
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** KONTROLA PRZED WYSŁANIEM — etap7/KONTROLA.md.
- **Commit:** commit z kodem punktu w tytule

## Hala i arena na modułach stadionu sesji 7 (trybuny, bandy LED, maszty, ławki) i kamera TV z Mecz3D
- **Zrobione:** Scalenie claude/sesja7-oprawa. Podmiana własnych trybun, band, masztów i ławek na moduły sesji 7. Miejsca kibiców z modułu (miejscaZModulu). Rotacja LED w podglądzie i w stadionFP. Kamera operatorTV. Bandy areny odsunięte na 2 m (Przepis 1). Opcjonalna strefa ławek w zbudujBandy (osobny commit „Poprawka w obszarze”). KONTROLA etap 8.
- **Źródło:** FIFA Futsal LotG i FIFA Beach Soccer LotG, Przepis 1 (reklamy ≥ 1 m od linii i siatek); UEFA SIR 2025 art. 8.01/8.04; Green Guide (SGSA, wyd. 6) przez moduł sesji 7.
- **Model gry:** 10 miejsc na ławce plażowej, 2,6 m od linii; maszt 20 m, 3 × 4 naświetlacze; odległość band 1,6 m (hala) i 2 m (plaża).
- **Ryzyka:** Ludzie (kibic3d, sesja 5) i drzewa areny są nadal gorsze od Gry B. Pomiar słabych urządzeń to profil zastępczy, a nie prawdziwy telefon. Hala na CPU×6 ma 6,7 ms wobec 5,1 ms wcześniej (w granicach rozrzutu ±3 ms).
- **Zgodność z WSPOLNE_ZASADY:** Moduły wspólne zamiast własnych (zasada sesji głównej). Własne zostały tylko: generator, układy z przepisów, nawierzchnie i bryła hali.
- **Commit:** commit z kodem punktu w tytule

## Drzewa wokół areny: wspólne impostory otoczenia stadionu (sesja 7)
- **Zrobione:** Podmiana drzew areny na zbudujDrzewa (sesja 7), usunięte własne kartaListowia/modelDrzewa; lekka arena 50 wywołań (było 61).
- **Źródło:** moduł otoczenia sesji 7 (atlas drzew z Blendera).
- **Model gry:** gatunki i rozstawienie drzew wokół areny, sezon lipiec.
- **Ryzyka:** kępy trawy w strefie przejścia piasek → trawa są nadal własne (następne w kolejce).
- **Zgodność z WSPOLNE_ZASADY:** moduł wspólny zamiast własnego.
- **Commit:** commit z kodem punktu w tytule

## Grunt wokół areny: faktura gruntu otoczenia stadionu zamiast własnych kępek trawy 3D
- **Zrobione:** kepyTrawy usunięte, teksturaGruntu na gruncie areny; lekka arena 49 wywołań.
- **Źródło:** moduł otoczenia sesji 7.
- **Model gry:** skala faktury (4 m), kolory przejścia piasek → trawa.
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** moduł wspólny zamiast własnego.
- **Commit:** commit z kodem punktu w tytule

## Arena: maszty poza kadrem kamer TV, naświetlacze na ramie trybuny, niebo Mecz3D (pogodaSwiatlo)
- **Zrobione:** POZ_MASZTOW za kamerą, naświetlacze na ramie trybuny N, planAreny + zbudujNiebo w podglądzie i skrypcie zrzutów, słońce morza z planu, test przeglądu kadrów w parytecie 100.
- **Źródło:** Mecz3D: pogodaSwiatlo (plan, niebo) i operatorTV; moduł masztu sesji 7.
- **Model gry:** położenia masztów, rozstaw naświetlaczy na ramie, termin podglądu (lipiec 17:00).
- **Ryzyka:** w meczu niebo i słońce poda Mecz3D z terminarza; obiekt z terminem jesiennym lub wieczornym będzie wyglądał inaczej niż podgląd.
- **Zgodność z WSPOLNE_ZASADY:** wspólne moduły Mecz3D i sesji 7.
- **Commit:** commit z kodem punktu w tytule

## Oprawa TV hali i plaży na typach wspólnej oprawy (sesja 7) i gesty sędziego futsalu (klipy sesji 4)
- **Zrobione:** oprawaTV.ts (oprawaRozgrywekFP, profilOprawyFP, realizacjaFP, zasadyFP, gesty sędziego), stadionFP.gestSedziego, eksport w index.ts, 4 kontrole w parytecie 100.
- **Źródło:** futsalekstraklasa.pl (komunikat ws. transmisji 2025/26), sport.tvp.pl (umowa TVP Sport do końca 2025/26), Przepisy Gry w Futsal FIFA 2025/26 (3, 6, 7, 13), Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 (3, 7, 10).
- **Model gry:** barwy oprawy, styl belki, realizacja I ligi futsalu, pucharu, Superpucharu i piłki plażowej, kierunek zegara na belce.
- **Ryzyka:** Rysowanie licznika fauli, time-outu i okresu na belce należy do sesji 7 (pola są w profilu). Wywołanie gestu w scenie meczu należy do sesji 4. Realizacja piłki plażowej jest niezweryfikowana.
- **Zgodność z WSPOLNE_ZASADY:** wspólne typy oprawy zamiast własnej grafiki; osobny los nie jest używany (brak losowania); nowe pola są opcjonalne dla zapisu (zapis się nie zmienia).
- **Commit:** commit z kodem punktu w tytule

## Arena: morze do horyzontu wspólnego nieba, trybuna po stronie kamery TV bez dachu
- **Zrobione:** morze z barwami wspólnego nieba i płaską wodą do 900 m; trybuna S bez dachu; przegląd 14 aren z kamery TV.
- **Źródło:** Mecz3D: pogodaSwiatlo (koloryNieba), zasięg kamery meczu 900 m.
- **Model gry:** odległości przejścia w horyzont (160–860 m), brak dachu nad trybuną kamery.
- **Ryzyka:** przy niskiej kamerze zmiana morza jest subtelna; jeśli recenzja oczekuje fal aż po horyzont, potrzebny będzie LOD fal.
- **Zgodność z WSPOLNE_ZASADY:** wspólne niebo Mecz3D.
- **Commit:** commit z kodem punktu w tytule

## Belka TV hali i plaży z oprawy sesji 7 w relacji meczu (okres, faule akumulowane, time-out wg profilu)
- **Zrobione:** scalenie claude/sesja7-oprawa (BelkaHalowaTV), podmiana własnej tablicy w relacji, poziom ligi w widoku.
- **Źródło:** oprawa sesji 7; przepisy jak w etapie 9.
- **Model gry:** —
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** wspólny komponent oprawy; ten sam panel w obu karierach.
- **Commit:** commit z kodem punktu w tytule

## Profil dyscypliny dla wspólnej sceny meczu 3D (futsal w hali, piłka plażowa na arenie)
- **Zrobione:** profilDyscypliny3d.ts, 2 kontrole w parytecie 100 (przepisy, ławki zgodne z areną), drzewa i bandy LED bez DOM pomijane, commit.sh łapie też wyjątki sekcji.
- **Źródło:** Przepisy Gry w Futsal FIFA 2025/26 (1, 2, 3, 6, 7, 13), Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 (1, 2, 3, 6, 7), PROTOKOL i ROZSTRZYGNIECIE z przepisyMeczu.
- **Model gry:** podłoże plaży, toczenie na parkiecie, ustawienia kamer, położenia ławek.
- **Ryzyka:** Interfejs trzeba uzgodnić z sesją 4 (wysłany). Ciśnienie i obwód piłki plażowej pochodzą z przepisów plaży 2024/25; warto je potwierdzić przy następnej edycji przepisów.
- **Zgodność z WSPOLNE_ZASADY:** jeden potok meczu 3D (zasada sesji głównej).
- **Commit:** commit z kodem punktu w tytule

## H6 (uzupełnienie): Ekstraklasa piłki plażowej 2026 — prawdziwe kluby ze źródła związkowego
- **Zrobione:** KLUBY_PE_2026 (6 klubów), wpięcie w ligaFP bez zmiany losu, test w parytecie 100; audyt H1–H11: punkty były zrobione w 2.1.17–2.1.19, uzupełnione tylko H6 (I liga futsalu 2026/27 — tylko źródła nieoficjalne; MMP/CLJ 2026/27 — teksty uchwał nieopublikowane).
- **Źródło:** kpzpn.pl, 18.08.2026 („Historyczny sukces Zgody Chodecz Beach Soccer Team!”); regulamin piłki plażowej II/29 z 19.02.2026, art. 2 ust. 3; sprawozdanie z posiedzenia Zarządu PZPN nr VIII/2026.
- **Model gry:** pozostałe 4 drużyny Ekstraklasy plażowej 2026, siła, wyniki.
- **Ryzyka:** źródło to artykuł ZPN, a nie komunikat z listą ligi; pełnej klasyfikacji brak.
- **Zgodność z WSPOLNE_ZASADY:** nowych pól w zapisie brak; stare zapisy bez zmian (liga tworzona leniwie).
- **Commit:** commit z kodem punktu w tytule

## H22 i H21 (aktualizacja): Euro Beach Soccer League w formacie 2026, termin MŚ plażowych 2027
- **Zrobione:** nowy format EBSL od 2027 (stare zapisy kończą edycję w starym formacie), poprawiony wpis historii 2026 (Polska poza Superfinałem), termin MŚ plażowych 2027; testy H22 (nowy i przepisany) i H21 zielone w obu karierach.
- **Źródło:** beachsoccer.com (20.03.2026 i 6.08.2026), inside.fifa.com (16.12.2026).
- **Model gry:** składy dywizji poza Superfinałem 2026, uproszczenia formatu (bez wariantu gospodarza, 4. miejsca jako najsłabsze), termin listopad 2027.
- **Ryzyka:** wynik Superfinału 2026 ze źródła wtórnego; skład Dywizji B nieoficjalny.
- **Zgodność z WSPOLNE_ZASADY:** los reprFP bez nowych tagów; nowe pola zapisu brak.
- **Commit:** commit z kodem punktu w tytule

## Przegląd aktualności źródeł H1–H50 (losowania UEFA: MŚ futsalu 2028, U-19 EURO 2027, EURO kobiet 2027)
- **Zrobione:** przegląd wszystkich punktów H pod kątem nowych faktów z oficjalnych źródeł; zmiany: H21 (runda główna eliminacji 2028, baraże, terminy UEFA), H19 (grupy rundy głównej 2027), H20 (grupy rundy elitarnej 2027); wcześniej w tej serii: H6 (724f4326a), H21/H22 (5d007f960); turniej.ts — miejsce w stałej grupie dla zwycięzcy wcześniejszej rundy; testy w parytecie 100.
- **Źródło:** uefa.com: 2028 Futsal World Cup qualifying main round groups (9.12.2026), Under-19 Futsal EURO main round groups (26.11.2026), Women's Futsal EURO 2027 elite round guide (11.10.2026); inside.fifa.com: kalendarz futsalu 2025–2028.
- **Model gry:** skład rundy wstępnej U-19, rozkład meczów w oknach, wyniki (symulacja jak po starcie gry).
- **Ryzyka:** edycje już zapisane zachowują dawne losowanie i format (sprawdzane po liście drużyn).
- **Zgodność z WSPOLNE_ZASADY:** los reprFP bez nowych tagów; nowe pola zapisu brak; stare zapisy bez zmian.
- **Commit:** commit z kodem punktu w tytule

## P43: mecz na żywo z ziarnem — powtarzalny krok po kroku (zapis w trakcie, powtórka, scena 3D)
- **Zrobione:** losuj.ts: rnd() i zLosem() (mulberry32, stan w meczu, zagnieżdżenia w tym samym strumieniu); meczNaZywo: pole opcjonalne m.los, ziarno losowane raz przy starcie albo z OpcjeStartu.ziarno; start, minuta i 11 poleceń gracza w strumieniu meczu; Math.random → rnd w modułach wołanych z minuty (sędziowie, spalony, model wyniku, lista 2, zadyma, przyśpiewki, flagi, języki); test P43 w parytecie 100 (12 meczów: to samo ziarno, zapis w trakcie, inne ziarno, 0 wywołań Math.random w meczu).
- **Źródło:** wymóg zapisu krok po kroku (sesje 2 i 4).
- **Model gry:** —
- **Ryzyka:** Sekcja 201 (sesja 7) jest czerwona: obsada sędziowska zależy od imienia trenera, bo ziarno kroniki świata (generatorSwiata/stan.ts) bierze s.trenerSeed ?? s.trener. Światy menedżera i zawodnika z różnym imieniem trenera mają więc innych sędziów. Tak było już przed zmianą (sprawdzone na HEAD: Przybył i Jenda), a test przechodził przypadkiem. Zgłoszone sesji głównej.
- **Zgodność z WSPOLNE_ZASADY:** poza meczem Math.random bez zmian (także podmiana w testach); stare zapisy meczów bez pola los grają jak dotąd; szybka symulacja (zagrajMecz) bez zmian.
- **Commit:** commit z kodem punktu w tytule

## Kalibracja silnika meczu: strzały celne, posiadanie, żółte i czerwone kartki (Ekstraklasa, mecz na żywo i symulowany)
- **Zrobione:** strzały celne: baza strzału obronionego 0,3 → 0,225 (gole bez zmian); posiadanie: skłonność drużyn z przewagi w meczu, nastawienia, wyniku i stylu meczu (pole opcjonalne posStyl) zamiast podań jednej akcji; żółte w Ekstraklasie: na żywo 1,42 → 1,17, w symulacji 1,35 → 1,145; ostrożność po żółtej 0,25 → 0,15 (mniej drugich żółtych); test kalibracji w parytecie 100.
- **Źródło:** wzorce sesji 4 (scripts/mecz3d/wzorce3d.ts): ekstraklasa.org 2024/25 (strzały celne 8,78 ± 2,2), ekstraklasa.org 2025/26 (żółte 3,97), FIFA MŚ 2022 (posiadanie > 60%: 56 ± 25%).
- **Model gry:** współczynniki posiadania (waga przewagi 0,75, rozrzut stylu 0,24, wynik 0,025 na gol, nastawienie ±0,045–0,09).
- **Ryzyka:** posiadanie to tylko statystyka (nie wpływa na akcje); 3D sesji 4 porównuje pos3D z posSilnik — może wymagać ponownego dostrojenia po ich stronie.
- **Zgodność z WSPOLNE_ZASADY:** sim = live: te same normy kartek w obu silnikach; los meczu z ziarna (P43).
- **Commit:** commit z kodem punktu w tytule

## Znajomość formacji (zgłoszenie sesji 2: chemiaMod + kluczZnajomosci)
- **Zrobione:** chemiaMod → eksportowane chemiaSkladu(s, klubId, …) ze znajomością formacji danego klubu (wcześniej zawsze klub gracza); mecz na żywo stosuje to samo zgranie co symulowany (tylko klub gracza, AI neutralnie); meczZeScenariusza zapisuje znajomość pod kluczZnajomosci (wcześniej surowa nazwa formacji — własne ustawienia nie rosły); generatorTaktyki/modelMeczu używa tego samego wzoru
- **Źródło:** zgłoszenie sesji 2 (P45/P47, błędy a i b)
- **Model gry:** MODEL: wzór zgrania bez zmian (0,93–1,015, < 8 meczów = minus)
- **Ryzyka:** mecz na żywo klubu gracza z nową formacją/świeżymi transferami lekko słabszy (jak symulowany) — pełny tester z kalibracją zielony
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Przepis 8.1 — losowanie stron w raporcie obu silników (zgłoszenie sesji 2)
- **Zrobione:** losowanie stron (już było na żywo, engine/kapitanowie) dodane do meczu symulowanego; wspólny odczyt warunków (warunkiLosowania) i wspólny wpis raportu (wpisLosowania) w obu silnikach; parytet 100 (12 meczów: wpis, sym = live, 2. połowa) i 74 (kategoria wpisu)
- **Źródło:** IFAB Laws of the Game 2025/26, Law 8.1
- **Model gry:** MODEL: częstość wyboru bramki zamiast rozpoczęcia (bez zmian)
- **Ryzyka:** mecz tła na żywo (tlo) nadal bez ceremonii — rozpoczęcie z rnd jak dotąd (strumień RNG bez zmian)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## ocenyLog — ślad zmian ocen w meczu na żywo (zgłoszenie sesji 2)
- **Zrobione:** ocena(m, id, d, powod) — wszystkie 34 wywołania z powodem; wpis tylko gdy ocena faktycznie się zmieniła; parytet 100: suma śladu = ocena końcowa − startowa u 360/360
- **Źródło:** zgłoszenie sesji 2
- **Model gry:** powody to opis istniejących zmian — wielkości zmian bez zmian
- **Ryzyka:** zapis meczu w trakcie rośnie o ~70 wpisów
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Statystyki zawodników w meczu (zgłoszenie sesji 2; wzorzec agent-herby-2117 cf8cf29f6)
- **Zrobione:** engine/statystykiMeczu (typy, zbieranie, index): liczniki z toru piłki na końcu każdej minuty (hak krokMinuty, bez losowania); strzały z polem kto/celny zapisanym przez silnik (losowanie w tej samej kolejności); LZ rozszerzone o 9 liczników (stare zapisy dopełniane zerami); MeczZawodnika.staty w meczu kariery zawodnika; poprawka ocenyLog: zapis każdej faktycznej zmiany (wcześniej zmiany < 0,005 ginęły w zaokrągleniu)
- **Źródło:** zgłoszenie sesji 2; definicje liczników wg wzorca agent-herby-2117 (P44)
- **Model gry:** MODEL: tor piłki silnika to skrót akcji — ok. 270 podań na mecz przy celności 89% (Ekstraklasa realnie ok. 800 przy ok. 80%); liczby nie są skalowane
- **Ryzyka:** liczby podań niższe niż w realnych statystykach — w UI pokazywać jako podania w akcjach; mecz symulowany (model szybki) nadal bez liczników — punkt G3.23 (mecz gracza modelem na żywo)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.23 — mecz symulowany drużyny gracza modelem na żywo w tle (zgłoszenie sesji 2 P45/P47)
- **Zrobione:** sezon.ts: mecz gracza bez transmisji → silnikSymulacja.meczGraczaModelemNaZywo (tryb tła + m.asystent: zmiany jak trener AI, taktyka z planów gracza); mecz.ts: skladnikiSily, czynnikiModelu, treningMeczu, wykonawcySFG, anBoostKlubu, seriaKlubu — mecz symulowany bit w bit bez zmian (hash 300 meczów z ziarnem), mecz na żywo korzysta z tych samych funkcji; kalibracja.asystentNaZywo; statystykiMeczu: strzały liczone zawsze (także po ostatniej minucie)
- **Źródło:** zgłoszenie sesji 2 (P45/P47); pomiar własny 3 × ~940 meczów (szczeble 1, 4, 7)
- **Model gry:** MODEL: kalibracja.asystentNaZywo {swoje 0,845, rywal 1,06} — bez niej mecz gracza w tle strzelał +0,19…+0,33 gola i tracił −0,02…−0,15; po niej różnica ≤ 0,07 gola, W/R/P ≤ 3 pp
- **Ryzyka:** oglądany mecz na żywo gracza nadal korzystniejszy od symulowanego o ok. +0,25 gola (taktyka gracza działa w akcjach i w mnożnikach) — decyzja sesji głównej; sekcja 56: próba testu stylu zwiększona do 200 meczów (różnica 80 meczów na poziomie szumu)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24a — port P19 + P20 (protokół VAR, VAR wg rozgrywek) z agent-ifab-2117 b8ae4599b
- **Zrobione:** cherry-pick -n b8ae4599b: var.ts, mecz.ts, meczNaZywo.ts, puchar.ts, generatorPucharowEuropejskich/gra.ts, README, sekcja 74 H; pominięte: ziarno P43 ifab (StanLosowania/zZiarnem, rng, część G testu), wersja.json, MAPA ifab
- **Źródło:** IFAB Laws of the Game — VAR protocol, Przepis 7.3 (opis w przepisyIfab/README.md, autor: sesja agent-ifab-2117)
- **Model gry:** częstości VAR — MODEL (README)
- **Ryzyka:** VAR z hasza zamiast losowań (szansa 0,35 w meczu symulowanym, 0,25 przy golu na żywo) — strumień losowania meczów przesunięty (rozkłady bez zmian, sekcje 74 i 100 zielone)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24b — port P108 (przepisy, VAR i powody kartek w relacjach i raportach) z agent-ifab-2117 cfdf4f776
- **Zrobione:** cherry-pick -n cfdf4f776: przepisyIfab/raport.ts, dzien.ts, karieraZawodnika/dzien.ts, Relacja.tsx, README, test 74; pominięte wersja.json i MAPA ifab
- **Źródło:** IFAB Laws of the Game (autor: sesja agent-ifab-2117)
- **Model gry:** —
- **Ryzyka:** Relacja.tsx (UI meczu) zmieniona przez port — 3 linie
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24c — port Przepisu 7.3 (doliczony czas z przerw) i wspólnego planu zmian AI z agent-ifab-2117 b445ca120
- **Zrobione:** cherry-pick -n b445ca120: przepisyIfab/doliczony.ts, silnikSymulacja/planZmian.ts, mecz.ts, meczNaZywo.ts (konflikty z moim P43, ocenyLog i asystentem rozwiązane), var.ts; sekcja 74 D na 240 meczach
- **Źródło:** IFAB Laws of the Game, Przepis 7.3 (autor portowanego kodu: sesja agent-ifab-2117)
- **Model gry:** minuty za zdarzenie — MODEL (IFAB nie podaje wartości)
- **Ryzyka:** plan zmian AI: mniej zmian w meczu tła (ok. 7,6 zamiast 10,8 na mecz Ekstraklasy, jak w meczu symulowanym); Mecz3D (monitor VAR) — osobny commit w obszarze sesji 4
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24d — port przepisów P5–P18 i sędziów P21–P22 z agent-ifab-2117 (b8efb4e9f + testy 68e3b8554)
- **Zrobione:** cherry-pick -n b8efb4e9f i 68e3b8554 (tylko część L testu 74; J i K — pominięte punkty P114/P52, P29, P33, P109): przebieg.ts, sztab.ts, index.ts, sytuacje.ts, raport.ts, doliczony.ts, mecz.ts, meczNaZywo.ts, puchar.ts (seria karnych: zLosem + ziarnoZ zamiast zZiarnem), obsada.ts, naZywo.ts, lawkaLive.ts, rozstrzygniecie.ts, types.ts, Relacja.tsx; test P16: mecz symulowany z tym samym ziarnem globalnym
- **Źródło:** IFAB Laws of the Game 2025/26 (Przepisy 1, 3, 5, 7, 10, 11, 12) — opis i źródła w przepisyIfab/README.md (autor portowanego kodu: sesja agent-ifab-2117)
- **Model gry:** częstości zdarzeń na mecz — MODEL (README, NA_MECZ)
- **Ryzyka:** kody minut dopisane na końcu NA_MECZ (wcześniejsze zdarzenia bez zmian); Relacja.tsx (UI) — kilka linii z portu
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24e — port P17 (druga żółta → czerwona w meczu symulowanym) i P15 (wstrząśnienie = uraz) z agent-ifab-2117 4b7ae724e
- **Zrobione:** cherry-pick -n 4b7ae724e: mecz.ts (kartkaProcedury, P15 nadajUraz), doliczony.ts, przebieg.ts, README, test 74 M; pominięta korekta II ligi (modelWyniku NA_ZYWO.korekta[2] — kalibracja szczebli na moim silniku: G3.26); test P15 liczy doliczony tylko z wpisu urazu
- **Źródło:** IFAB Laws of the Game, Przepis 12.3; protokół urazów głowy (autor portowanego kodu: sesja agent-ifab-2117)
- **Model gry:** 7–15 dni urazu — MODEL (ten sam zakres co na żywo)
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.22b — podania zawodników wg normy Ekstraklasy (rozegranie z posiadania)
- **Zrobione:** statystykiMeczu.zbieranie: rozegranie(m, s) — co minutę ROZEGRANIE.naMinute (5,65) podań obu drużyn w proporcji do posiadania tej minuty, podający wg pozycji i podań krótkich, celność 0,765 + (podK − 73)/250 (0,45–0,95); hasz z ziarna meczu; parytet 100 z normą 814 ± 160 i 80,3 ± 5%
- **Źródło:** wzorce sesji 4 (scripts/mecz3d/wzorce3d.ts, EK: podania 814 ± 160, celność 80,3 ± 5%)
- **Model gry:** MODEL: liczba podań w budowaniu na minutę i wzór celności (średnie podK Ekstraklasy 73, II liga ok. 59, IV liga ok. 50, klasa A ok. 25 — niżej mniej celnie)
- **Ryzyka:** liczba podań w niższych ligach taka sama jak w Ekstraklasie (brak źródła dla niższych lig) — różni się tylko celność
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## (B) — przewaga gracza: przyczyna w meczu symulowanym (zgranie liczone z bieżącym meczem)
- **Zrobione:** przyczyna różnicy gracz vs AI: zagrajMecz zwiększał znajomoscFormacji klubu gracza w przygotuj() przed sila() — przy pustej mapie znajomość spadała z domyślnych 12 do 1 → chemia 0,971 (−2,8% ataku i obrony tylko drużyny gracza; na żywo znajomość rośnie dopiero w meczZeScenariusza); poprawka: znajomoscPo po sd/sg; pomiar 2 × 2274 meczów Ekstraklasy (te same pary): symulowany gracz − AI 0,01:0,00, tło na żywo −0,03:−0,06; laboratorium sezonu: symulowany 2,73 / na żywo 2,76 gola; asystentNaZywo {1; 1}; parytet 100: kryterium względne (gracz − ta sama drużyna AI w każdym silniku)
- **Źródło:** pomiar własny; normy laboratorium (Ekstraklasa 2018–2025)
- **Model gry:** —
- **Ryzyka:** mecz oglądany przy auto-dograniu bez zmian gracza: −0,17 straconych (drużyna bez zmian gra całym składem do końca) — to skutek braku decyzji, nie podwójnej taktyki; hipotezy wykluczone pomiarem: efektTaktyki gracza, czynnikiModelu, blok/pressing/styl wg charakteru AI, reakcje trenera AI, przeciwGraczowi
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Herby i nazwy klubów ze sponsorem (decyzja gracza 23.12) — Futsal Ekstraklasa
- **Zrobione:** audyt nazw 16/16 zgodny z tabelą ligi; 16 herbów z futsalekstraklasa.pl (pliki pełnej rozdzielczości z katalogu uploads, przycięte, ≤ 512 px, 1,5 MB); HerbFP w tabeli ligi i planszy TV PanelHaliPlazy; parytet 100: komplet herbów i nazw
- **Źródło:** futsalekstraklasa.pl (strona główna — pasek klubów i tabela, 23.12.2026)
- **Model gry:** —
- **Ryzyka:** belka TV (BelkaHalowaTV, sesja 7) i historia kariery bez herbu — do podpięcia przez właściciela belki; plaża i I liga — luki
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.25 — P129: czerwona kartka w futsalu (FIFA Futsal Law 3)
- **Zrobione:** przepisyMeczu.poGoluWOslabieniu + P129 w Zasadach; liga.ts symulujMecz: wspólne osłabienie (wspolne minuty) zmniejsza przewagę; kolejność losowań bez zmian (mecze z jedną czerwoną identyczne); sekcje 66–69, 77, 82 zielone
- **Źródło:** FIFA Futsal Laws of the Game, Law 3 (thefa.com, „Players and substitutes sent off”)
- **Model gry:** MODEL: minuty kartek przy dwóch czerwonych (los czerwonaMin)
- **Ryzyka:** plaża (P137) bez zmian
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.27 — połowa i minuta doliczona przy zdarzeniu (45+1 ≠ 46; zgłoszenie sesji 2)
- **Zrobione:** engine/czasZdarzen: czasMinuty, polowaZdarzenia, tekstMinutyZdarzenia, wynikDoPrzerwy; mecz na żywo zapisuje pol/dol przy golach, kartkach, urazach, zmianach (także rezerwowi i wstrząśnienie); meczZeScenariusza przenosi je do protokołu; mecz symulowany — połowa z minuty (90+N → dol); parytet 100: wynik do przerwy = przebieg 50/50; sekcja 74 zielona
- **Źródło:** zgłoszenie sesji 2
- **Model gry:** —
- **Ryzyka:** UI (Relacja) może użyć tekstMinutyZdarzenia — obecnie pokazuje min (I połowa doliczona jako 45')
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.26 — kalibracja szczebli: gole I ligi wg danych ligi
- **Zrobione:** lab sezonu (symuluj.ts) szczeble 2, 3, 4 na bieżącym silniku: 1. Liga 2,87 / 2,97 → po zmianie 2,71 / 2,68; 2. Liga 2,92 / 2,85 (norma ~2,9, bez zmian); szczeble bez źródła (III liga gole 3,36, czerwone 0,29; żółte niższych lig — norma [SZ]/[EK]+MODEL) nie ruszane
- **Źródło:** 1. Liga — 1liga.org 2,71 gola/mecz; 2. Liga — PZPN (jesień 2,97) — za opisem ifab 2.1.24 (99e5e4971)
- **Model gry:** modelWyniku.SZCZEBLE[1].baza i NA_ZYWO.korekta[1] (wartości dopasowane pomiarem)
- **Ryzyka:** pomiar sesji 2 (szczebel 2 urazy, szczebel 4 czerwone) bez źródłowej normy — zostawione do decyzji
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.28 — delegat meczowy w protokole meczu (zgłoszenie sesji 2)
- **Zrobione:** istniejący moduł przepisyPzpn/delegat (obsada, koszty, raport po meczu, zapowiedź) podpięty do protokołu: delegatDoProtokolu w zagrajMecz i meczZeScenariusza (kopia obsady, bez losowania meczu), linia w relacji na żywo; parytet 100: sym = na żywo 16/16
- **Źródło:** Regulamin rozgrywek 1. Ligi, 2. Ligi i 3. Ligi PZPN 2025/26 (pzpn.pl): art. 3 ust. 4 (obsady Delegatów Meczowych PZPN — Departament Organizacji Imprez, Bezpieczeństwa i Infrastruktury), ust. 5 (koszty — PZPN), art. 8 (dokończenie meczu przerwanego przez pogodę); Ekstraklasa i ZPN — jak w module (Ekstraklasa 2020/21, ZPN — MODEL)
- **Model gry:** MODEL: ZPN — delegat tylko na meczu podwyższonego ryzyka (kosa kibiców); profile i pula delegatów
- **Ryzyka:** regulamin Ekstraklasy 2026/27 nieodczytany (wariant ostrożny: delegat na każdym meczu)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## minutaFP — minuta meczu hali i plaży dla sceny 3D (prośba sesji 4)
- **Zrobione:** futsalPlaza/minutaFP.ts; relacja rozdzielona na planRelacjiFP (te same losowania — tekst bez zmian) i tekst; liga zapisuje faule drużyn w połowach (MeczFP.fa, pole opcjonalne, te same losowania); relacja: linia o 5. faulu z MeczFP.fa; sekcja 68: gole = wynik 40/40, minuty = relacja 40/40, faule akumulowane = wynik, rzuty z 10 m od 6. faulu, deterministycznie (futsal i plaża); sekcje 66–69, 77, 82, 100 zielone
- **Źródło:** Przepisy Gry w Futsal FIFA 2025/26 (7.1, 13.4–13.5), Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 (7.1)
- **Model gry:** STRZALY_FP, czasy fauli, kształt sekwencji, faule na plaży
- **Ryzyka:** składy: drużyny hali nie mają kadr — bez parametru sklady stałe identyfikatory fp:<liga>:<drużyna>:<0–4> (0 = bramkarz)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Frekwencja z ziarna meczu (zgłoszenie sesji 2) — parytet trybów
- **Zrobione:** derby.frekwencja: rozrzut los(0,9–1,12) z ziarna meczu (zLosem + ziarnoZ), jedno losowanie ze strumienia zużyte jak dotąd (reszta gry bez przesunięcia); średnia rozrzutu 1,0102 na 5000 meczach (jak jednostajny 0,9–1,12); parytet 100: ten sam mecz przy innym stanie losowania 120/120; kary za trybuny — bez zmian tutaj (sesja 2, 7e6025c57 — kwota z ziarna zdarzenia)
- **Źródło:** zgłoszenie sesji 2
- **Model gry:** —
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24f — port testu J z agent-ifab-2117 (adb85c065): doliczony i P114 w obu silnikach; czerwone kartki meczu symulowanego jak na żywo
- **Zrobione:** test J z adb85c065 (doliczony, P114) w sekcji 74; kalibracja ifab z tego commita pominięta (mierzona na moim silniku); kartki.czerwonaBezposrednia 0,0045 → 0,0027, drugaZolta 0,03 → 0,016: symulowany EK 0,153 (było 0,245) / na żywo 0,14, IV liga 0,20 (było 0,335) / 0,14 (400 meczów); P52 (trzy ścieżki) — informacyjnie: IV liga żółte 3,53 / 4,97, wygrane gospodarzy 0,63 / 0,42 / 0,53 — punkt otwarty (brak źródłowej normy niższych lig)
- **Źródło:** norma czerwonych Ekstraklasy [EK] (ekstraklasa.org 2025/26) i parytet z meczem na żywo
- **Model gry:** MODEL: wartości czerwonaBezposrednia i drugaZolta dopasowane pomiarem
- **Ryzyka:** P52 niższych lig — do decyzji (normy bez źródła)
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24g — port P109 z agent-ifab-2117 (92c75a1ef): decyzje zawodnika wobec sędziego
- **Zrobione:** cherry-pick -n 92c75a1ef: silnikSymulacja/decyzje.ts, meczNaZywo.ts (ocena z powodem — ocenyLog), ui/MeczNaZywo.tsx (ziarnoZ zamiast ziarnoZTekstu ifab), ui/mecz/PanelOczu.tsx
- **Źródło:** IFAB Laws of the Game, Przepis 12 (autor portowanego kodu: sesja agent-ifab-2117)
- **Model gry:** częstości decyzji AI — MODEL
- **Ryzyka:** UI meczu (MeczNaZywo.tsx, PanelOczu.tsx) — kilka linii z portu
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24h — port P29 z agent-ifab-2117 (69eaa53d2): fazy gry
- **Zrobione:** cherry-pick -n 69eaa53d2: taktyka.ts (efektTaktyki), types.ts (pola opcjonalne), ui/TaktykaPanel.tsx
- **Źródło:** autor portowanego kodu: sesja agent-ifab-2117 (opis w przepisyIfab/README)
- **Model gry:** wielkości efektów — MODEL
- **Ryzyka:** UI taktyki — kilka linii z portu
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## G3.24i — port P33 z agent-ifab-2117 (83bc17848): plan trenera AI na rywala
- **Zrobione:** cherry-pick -n 83bc17848: karuzelaTrenerska/planMeczu.ts (nowy), formacja.ts, sezon.ts
- **Źródło:** autor portowanego kodu: sesja agent-ifab-2117
- **Model gry:** MODEL: korekta nastawienia (ifab: A/B 3300 meczów — gole 2,878 / 2,880)
- **Ryzyka:** zmiana nastawienia AI we wszystkich meczach — rozkład goli wg pomiaru ifab bez zmian
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## P52 (2.1.19, KONTROLA 111): parytet żółtych kartek i zwycięstw gospodarzy — mecz symulowany = mecz na żywo na wszystkich szczeblach
- **Zrobione:** Laboratorium, szczeble 1–9, 1000 meczów symulowanych i 500 na żywo. Ekstraklasa była zgodna: 4,04 / 4,07. Odbiegał mecz na żywo: I liga 4,74 / 5,11, IV liga 4,03 / 4,70, klasa A 3,75 / 3,96, klasa B 3,64 / 3,95. kartkiNaZywo.zolteSzczebla [1] 1,4→1,3, [4] 1,25→1,07, [6] 1,08→1,02, [7] 1,08→1,0. Po zmianie (dodatkowe 800 meczów na żywo, ziarno 43): I liga 4,68 / 4,65, IV liga 3,97 / 3,93, klasa A 3,76 / 3,90, klasa B 3,68 / 3,78, wszystko w ±4%. Zwycięstwa gospodarzy w laboratorium różnią się o ≤0,045 na wszystkich szczeblach (np. IV liga 0,487 / 0,508). Wcześniejsze 0,63/0,42/0,53 to szum testu J (60 meczów, σ ≈ 0,065). P52 w sekcji 74 jest teraz zwykłym sprawdzeniem (tolerancja ≈ 2σ).
- **Źródło:** Ekstraklasa 2025/26 — kartki (ekstraklasa.org) jako wzorzec dla szczebla 1; niższe szczeble bez normy zewnętrznej.
- **Model gry:** kształt żółtych per szczebel (MODEL, wspólny dla obu silników przez parytet).
- **Ryzyka:** Brak źródłowej normy żółtych dla niższych lig; jeśli się pojawi, oba silniki trzeba przesunąć razem.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Autogra meczu gracza: zmiany robi asystent jak trener AI (kod sesji 6); samobój nie jest strzałem zawodnika (KONTROLA 112)
- **Zrobione:** dograjDoKonca (kod od sesji 6, wklejony w moim silniku): na czas autogry m.asystent = strona gracza, potem przywracane. Pomiar: 3 × 946 meczów EK, gracz − ten sam klub jako AI, ze wspólnym ziarnem pogody: −0,031:−0,035 (σ ≈ 0,032; cel ≤ 0,07). Wcześniejsze −0,14 to artefakt pomiaru: generatorPogody.ziarnoPogody bierze s.mojKlub, gdy s.ziarnoPogody brak, więc przebieg „gracz” i przebieg „AI” miały inną pogodę (mnożnik w 1. minucie ×0,991 / ×1,017; reszta czynników λ identyczna). Wyłączenie gałęzi gracza (styl, pressing, blok, stanGry, efekt taktyki, czynniki, plany, ławka) nie zmieniało wyniku. Samobój: zbierzMinute przypisywał strzał bez strzelca nosnikowi z toru — 5 niezgodności na 150 meczów, po poprawce 0.
- **Źródło:** —
- **Model gry:** zachowanie asystenta w autogrze = trener AI (MODEL, jak mecz w tle).
- **Ryzyka:** W grze ziarno pogody jest stałe po pierwszym wywołaniu, więc artefakt dotyczy tylko pomiarów z przestawianym s.mojKlub.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Herb klubu na belce TV hali i plaży (BelkaHalowaTV sesji 7 + HerbFP, KONTROLA 114)
- **Zrobione:** Cherry-pick 3a99503a4 (sesja 7, parametr herb w BelkaHalowaTV). tablicaTV podaje pełne nazwy (nazwaA/nazwaB, pola opcjonalne), PanelHaliPlazy przekazuje herb = HerbFP po pełnej nazwie.
- **Źródło:** herby: futsalekstraklasa.pl (KONTROLA 100).
- **Model gry:** zastępczy znak w barwach, gdy herbu brak (plaża, I liga futsalu).
- **Ryzyka:** Commit sesji 7 jest u mnie jako cherry-pick; przy scaleniu z sesja7-oprawa ta sama zmiana nie powinna dać konfliktu.
- **Zgodność z WSPOLNE_ZASADY:** OK (wyjątek herbu z decyzji gracza 23.12 tylko dla herbu).
- **Commit:** commit z kodem punktu w tytule

## Sekcja 56 D: styl gry w meczu symulowanym mierzony na 3 ziarnach (KONTROLA 115)
- **Zrobione:** Bisekcja: test padał od cc1619bf9 (kalibracja czerwonych kartek P52). Zmiana przesunęła tylko strumień losowań, a jedno ziarno dawało ok. 100 goli (wcześniej 107/70, 90/74, po zmianie 80/84). Na 3 × 200 meczach: lis 263 gole / 30 asyst, rozgrywający 222 / 51.
- **Źródło:** —
- **Model gry:** wagi stylu (tozsamosc/rdzen.WPLYW_STYLU) bez zmian.
- **Ryzyka:** Sekcja 56 trwa ok. 1 minutę dłużej.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Mecz gracza w tle z ziarna samego meczu — ten sam wynik w karierze menedżera i zawodnika (parytet 18, KONTROLA 116)
- **Zrobione:** Parytet 18 (kosa) padał po scaleniu 2.1.17: w dniu meczu tryby zużyły różną liczbę losowań, więc mecz gracza w tle (ziarno m.los z bieżącego strumienia) skończył się w karierze menedżera porażką, a w karierze zawodnika wygraną. zagrajMeczTla z asystentem bierze teraz ziarno z ziarnoZ(meczGracza|trenerSeed/slotId|sezon|kolejka|dom|gość). Jedno losowanie strumienia jest zużywane jak dotąd, więc reszta dnia się nie przesuwa. Po zmianie sekcja 18 ✓, latka19 61/61, latka110 68/68. Sekcja 74 (gole wg szczebla) dostała 240 meczów na grupę (przy 60: szum 0,72–0,78 w klasach A–C, przy 240: 0,18).
- **Źródło:** —
- **Model gry:** —
- **Ryzyka:** Mecze AI w tle nadal losują ziarno ze strumienia (różnice między trybami w dniach z innym strumieniem są dopuszczone przez krokWKrok.losZgodny).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Audyt strojów wg dyscypliny (Przepis 4 FIFA, PZPN, UEFA) i profil postaci dla sceny 3D (2.1.20, KONTROLA 117)
- **Zrobione:** Audyt Przepisu 4 (FIFA futsal i plaża), regulaminów PZPN (Futsal Ekstraklasa art. 32, piłka plażowa 2026) i UEFA Futsal CL (art. 37). Wynik w profilDyscypliny3d (szczegoly.stroj, modelPostaci) i w tabeli w README. Kontrola w sekcji 100.
- **Źródło:** jak w tabeli README (Przepis 4, cytaty).
- **Model gry:** podeszwa halowa IC (FIFA wymaga tylko obuwia); czapka bramkarza na plaży jako opcja.
- **Ryzyka:** Regulamin Strojów Meczowych Futsal Ekstraklasy nie jest opublikowany. Przekazanie opcji do postaci robi scena sesji 4 (zgłoszone).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Akustyka prawdziwej hali dla dźwięku meczu futsalu (startZHali sesji 7, KONTROLA 118)
- **Zrobione:** hala3d.userData.akustyka i StadionFP.akustyka w kształcie opcji startZHali; kontrola w sekcji 100 (hala 40 × 20: wnętrze 49 × 46,1 × 13,5 m, 1389 miejsc).
- **Źródło:** akustyka: sesja 7 (Sabine, Everest).
- **Model gry:** brak sufitu akustycznego (zgodnie z modelem budynku).
- **Ryzyka:** Wywołanie startZHali przy montażu MeczGrany3D (sesja 4) — kod obu sesji nie jest jeszcze na mojej gałęzi.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Mecz hali i plaży w nowej scenie 3D (MeczGrany3D sesji 4) w prawdziwym obiekcie gospodarza (2.1.20, KONTROLA 119)
- **Zrobione:** scenaMeczuFP, Mecz3DFP (przycisk w PanelHaliPlazy), ostatniMeczFP, podpis tablicy StadionFP zgodny ze Stadion3D, harness i skrypt zrzutów. Zrzuty: futsal — hala z trybunami, bandami LED i bramkami, wynik zgodny; plaża — arena z trybunami i morzem, kadr powtórki gola.
- **Źródło:** przepisy jak w profilu dyscypliny (Przepisy 1–7, 4 — stroje).
- **Model gry:** numery 1–5 w składzie zastępczym; ustawienie 1-2-1 (sesja 4).
- **Ryzyka:** Obraz hali jest prześwietlony (ekspozycja sceny 11 × 11 w hali — do uzgodnienia z sesją 4). Na plaży kadr powtórki jest nisko i daleko. Opcje stroju (modelPostaci: boso / IC) musi odczytać scena sesji 4 przy stworzModel.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Dźwięk meczu 3D w hali i na plaży: trybuny, pogłos prawdziwej hali, komentator i spiker z relacji (2.1.20, KONTROLA 120)
- **Zrobione:** dzwiekFP.ts (start dźwięku, wypowiedzi z relacji), podpięcie w Mecz3DFP, kontrola w sekcji 100.
- **Źródło:** akustyka hali: sesja 7 (Sabine); relacja: engine/futsalPlaza/relacja.
- **Model gry:** zapełnienie trybun 60%, pogoda plaży słońce, opóźnienia wypowiedzi.
- **Ryzyka:** Głosy neuronowe (glosy/) przygotowują kwestie w tle tylko dla 11 × 11. W hali pierwsza kwestia może zabrzmieć z opóźnieniem syntezy. Muzyka plażowa czeka na sesję 7.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Gole Ekstraklasy: mecz na żywo = symulowany (NA_ZYWO.korekta EK 0,86 → 0,785, KONTROLA 121)
- **Zrobione:** Laboratorium EK po scaleniach: sim 2,82 / live 3,09 (przed scaleniem 2,83 / 3,14). korekta[0] 0,86 → 0,785 (proporcja 2,82 / 3,09). Po zmianie, 2 × 500 meczów na żywo (ziarna 42, 43): 2,75 i 2,76; symulacja 2,84 / 2,57 (średnio ok. 2,76 z wcześniejszymi 801 meczami: 2,82). Norma 2,75 ± 0,2 [E]. Żółte bez zmian (4,06 / 4,11 na żywo).
- **Źródło:** Ekstraklasa 2018–2025 [E] (README laboratorium).
- **Model gry:** korekta modelu minutowego (MODEL, mierzona symulatorem).
- **Ryzyka:** Mecz gracza w tle (model na żywo) też strzela mniej — tak samo jak mecz symulowany.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Tabela strojów futsalu i plaży: przepis → stan w grze → ✓/✗ (zbliżenia, 2.1.19, KONTROLA 122)
- **Zrobione:** Zbliżenia stroju w hali i na plaży (przód, plecy, stopy) na gałęzi sesji 3 i z kodem sesji 5 scalonym tylko do podglądu; tabela w README.
- **Źródło:** FIFA Futsal 2025/26 Law 2, 4, 6; FIFA Beach Soccer 2024/25 Law 2, 4, 6; Futsal Ekstraklasa art. 32; PZPN piłka plażowa 2026; UEFA Futsal CL 2026/27 art. 37.
- **Model gry:** sędzia na plaży boso (praktyka BSWW, brak tekstu przepisu).
- **Ryzyka:** Opaska kapitana i sędziowie nie występują w scenie hali — sesja 4 / 5.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kontrakty strojowe i sponsorzy hali i plaży ze wspólnego kodu piłki 11-osobowej (2.1.20, KONTROLA 123)
- **Zrobione:** umowy.ts (bez kopii — tylko wywołania wspólnych funkcji), widok i linia w panelu, kontrola w sekcji 100 (te same umowy co umowyKlubu, ta sama marka butów co 11 × 11).
- **Źródło:** —
- **Model gry:** szczebel finansowy = liga + 3.
- **Ryzyka:** Przychody z tych umów nie zasilają jeszcze budzet.ts (następny krok wyrównania). Sponsor i producent nie są jeszcze nadrukowane na strojach w scenie 3D hali — scena sesji 4 bierze barwy drużyn.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Nadruki na strojach hali i plaży w scenie 3D: sponsorzy, producent, herb — wspólny malarz 11 × 11 (2.1.19, KONTROLA 124)
- **Zrobione:** reklamyStrojuFP, HalaSceny.projekt, malowanie kompletu w MeczGrany3D (poprawka w obszarze sesji 4, 626fb1c92), herb w Mecz3DFP i w harnessie; podgląd zbliżeń.
- **Źródło:** herby: futsalekstraklasa.pl (KONTROLA 100); zasady reklam: generatorReklamStroju (PZPN, liga).
- **Model gry:** zasady reklam ligi na szczeblu finansowym drużyny.
- **Ryzyka:** Brak nazwisk (skład zastępczy bez osób) i naszywki rozgrywek hali i plaży.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Naszywka rozgrywek i herb sekcji na strojach hali i plaży (wspólny kod 11 × 11, 2.1.20, KONTROLA 125)
- **Zrobione:** naszywkiFP, przekazanie naszywek do sceny (Mecz3DFP, harness, MeczGrany3D), herb sekcji klubu na plaży; test w sekcji 100, podgląd.
- **Źródło:** zasada naszywek 11 × 11 (generatorNaszywek: liga bez emblematu → znak związku).
- **Model gry:** —
- **Ryzyka:** Futsal Ekstraklasa ma własne logo (Futsal Ekstraklasa sp. z o.o.); bez licencjonowanego pliku w zasobach zostaje znak PZPN.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kadry hali i plaży z prawdziwych osób świata: nazwiska na plecach, twarze z DNA (2.1.20, KONTROLA 126)
- **Zrobione:** skladyFP.ts, podpięcie w scenaMeczuFP, test w sekcji 100 (unikalność, pełnoletni, bramkarz, numery, 7 ms), podgląd zbliżeń z nazwiskami.
- **Źródło:** Futsal Ekstraklasa art. 32.2 (stałe numery).
- **Model gry:** dobór z klubów miasta i województwa; kadra 12.
- **Ryzyka:** Kadry służą scenie i nadrukom. Wyniki ligi hali dalej liczy siła drużyny (liga.ts), nie te osoby — wyrównanie przy kolejnym kroku (zarząd / transfery).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Budżet drużyn hali i plaży z umów sponsorskich i producenta (wspólny kod 11 × 11, 2.1.20, KONTROLA 127)
- **Zrobione:** budzet.ts — sponsorzy i producent z umów; test H32 dopasowany (suma sponsorów wg szczebla).
- **Źródło:** —
- **Model gry:** kwoty z widełek 11 × 11 na szczeblu finansowym hali (liga + 3).
- **Ryzyka:** Brak negocjacji umów sponsorskich dla drużyn hali (klub gracza w 11 × 11 negocjuje; drużyna hali — umowy jak klub AI).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Komentarz meczu 11 × 11 bez powtórzeń tej samej frazy (audyt komentarza, 2.1.20, KONTROLA 128)
- **Zrobione:** Pomiar 12 + 12 meczów: EK 5,4 → 0,1 powtórzenia na mecz (zostaje chroniona linia gola tego samego strzelca), klasa C 9,4 → 0,3. Los.wez z pamięcią fraz (jedno losowanie jak dotąd, tylko zdania ≥ 30 znaków), wybierzFraze dla kibiców, zapora bezPowtorzen (akcja/kibice/info/taktyka; gole, kartki, VAR, urazy, przerwy i doliczony — zawsze), warianty słupka, tablicy zmian i VAR po golu (sedziowieLive, kolejno wg numeru), m.frazy w zapisie (P43: zapis w trakcie 12/12). Test w sekcji 100. Pokrycie zdarzeń: spalony, VAR, rożne, zmiany, kartki, karne, doliczony 12/12; kontuzje 3/12.
- **Źródło:** —
- **Model gry:** warianty fraz (teksty gry).
- **Ryzyka:** Sekcja 18 (zgoda) pada od scalenia sesji 7 (strażnik imion c34ae7652/85a02fba1/b2b5c32dc) — zgłoszone sesji 7.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Głos i styl komentatorów z DNA, odmiana klubów ze skrótem, bramka LanguageTool komentarza (audyt komentarza, 2.1.20, KONTROLA 129)
- **Zrobione:** 900 komentatorów świata: 900 różnych DNA i profili głosu, styl (cechy + powiedzonka) różny u 900/900. Widok 2D: zamiast ogólnego głosu „komentator” — sprawozdawca duetu (wspólne duetZMeczu dla napisów 3D i 2D). LanguageTool 6.6 lokalnie na 1831 liniach komentarza (24 mecze: EK, IV liga, klasa C): uwagi 96 → 83; prawdziwe błędy usunięte (dopełniacz po skrócie klubu, „Jr..”, mała litera po „!”). Zostają fałszywe alarmy LT: sam skrót po „dla” (MKS/LKS/TS — LT nie zna nieodmiennych skrótów), „Kontra Widzewa Łódź”, „chorągiewki rożne”, „3:2 Piast”. Testy w sekcji 73.
- **Źródło:** Poradnia językowa PWN — nazwa po skrótowcu odmienia się („zawodnik MKS Pogoni Siedlce”); LanguageTool (LGPL) lokalnie.
- **Model gry:** profil głosu z DNA (generator głosów gry).
- **Ryzyka:** Odmiana dotyczy wszystkich tekstów z dopKlubu/narzKlubu (nie tylko komentarza) — rdzeń nieznany słownikowi zostaje bez zmian. Sekcja 18 (zgoda) — znany błąd z obszaru sesji 7.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Oprawa TV meczu 3D hali i plaży (MostOprawyFP sesji 7) jako nakładka 2D (2.1.20, KONTROLA 130)
- **Zrobione:** MostOprawyFP (59bfdea31 sesji 7, przeniesione 1:1) podpięty w Mecz3DFP nad MeczGrany3D; tablica z relacji meczu do minuty sceny; herbBelki przeniesione do HerbFP (wspólne z panelem); HUD sceny nie rysuje drugiej tabelki dla hali/plaży (osobny commit w obszarze sesji 4). PODGLĄD: scripts/regresja/zrzuty_sesja3/oprawa/. Test w sekcji 100 (wynik końcowy tablicy = wynik ligi).
- **Źródło:** Przepisy gry w futsal (time-out, faule akumulowane) — w oprawaTV sesji 7.
- **Model gry:** —
- **Ryzyka:** Nagłośnienie spikera (`naglosnienie`) czeka na wydanie 2.1.19 — mow() w mojej gałęzi jeszcze go nie ma; pełne scalenie sesji 7 dopiero po zrodla-gry 2.1.19.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Strój bramkarza hali i plaży wg Przepisu 4 (2.1.20, KONTROLA 131)
- **Zrobione:** StrojDyscypliny.bramkarz: rekawice, ochraniaczeKolan („dozwolone”), kolorOchraniaczy; dlugieSpodnie potwierdzone; README tabela strojów; test w sekcji 100. Same dane, bez zmian w 3D.
- **Źródło:** FIFA Futsal Laws of the Game 2025/26, Przepis 4 pkt 3–4, s. 38–39; FIFA Beach Soccer Laws of the Game 2024/25, Przepis 4 pkt 3–4, s. 38–39 (cytaty w komentarzu profilDyscypliny3d.ts).
- **Model gry:** —
- **Ryzyka:** Przepisy pozwalają, nie nakazują — czy bramkarz rzeczywiście ubiera rękawice/spodnie, wybiera model postaci (sesja 5).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Przejścia między drużynami hali i plaży oraz agent przy ofercie — poziom podstawowy wspólnym kodem 11 × 11 (2.1.20, KONTROLA 132)
- **Zrobione:** OfertaFP.agent/prowizja/przejscie (pola opcjonalne); agentOferty (bez losowań); ofertyDnia — oferty przejścia dla dyscypliny głównej, AI przechodzi wyżej albo za lepszy zwrot; przyjmijOferteFP → przejdz (zakonczUdzial + dolacz, tylko w otwartym oknie); panel: agent, wynagrodzenie, przejście. Test w sekcji 100 w obu trybach.
- **Źródło:** FE art. 9.3; PZPN II/25 art. 10 ust. 5–7; II/29 art. 5 ust. 5; VII/104 art. 4; regulamin agentów PZPN (agenciFifa).
- **Model gry:** decyzja AI o przejściu; zwrot kosztów jako podstawa wynagrodzenia agenta; liczba meczów sezonu = liczba terminów ligi.
- **Ryzyka:** Losowania ofert bez zmian (losFP z ziarna osoby i dnia); nowe oferty przejścia pojawiają się tylko u osób z dyscypliną główną.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Zarząd sekcji hali i plaży: cel sezonu i jego ocena — zasada zarządu 11 × 11 (2.1.20, KONTROLA 133)
- **Zrobione:** zarzad.ts (czyste funkcje), widok + linia w panelu; test w sekcji 100.
- **Źródło:** strefy tabeli z regulaminów (piramida.ts); zasada celu — swiat.celSezonu 11 × 11.
- **Model gry:** ranga = siła drużyny (bez renomy); czołówka = 3 najsilniejsze; cel czołówki w lidze z play-off — czołowa czwórka.
- **Ryzyka:** Brak konsekwencji niespełnienia (zwolnienie, budżet) — poziom podstawowy.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Komplety hali i plaży jako dane i ekonomia: liczba kompletów, kolizja barw, zgłoszenie kolorów, umowa sprzętowa (2.1.20, KONTROLA 134)
- **Zrobione:** komplety.ts, stałe KOMPLETY_SPRZETU i UDZIAL_SPRZETU_DOMYSLNY wyjęte do generatorSponsorow/szczebel (osobny commit 999c5b437, wartości bez zmian), widok + panel; test w sekcji 100.
- **Źródło:** Regulamin Futsal Ekstraklasy 2024/25 i kolejne (tekst jednolity 28.08.2024), art. 32.5, 32.1, 10.8; FIFA Futsal Laws 2025/26 i Beach Soccer Laws 2024/25, Przepis 4 pkt 3.
- **Model gry:** niższe ligi futsalu jak FE; plaża — goście zmieniają; 2 komplety bramkarskie.
- **Ryzyka:** zmieniajacyStrojFP — dane do doboru kompletów w scenie (wygląd po stronie ChatGPT).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Licencja hali w panelu (Przepisy Licencyjne futsalu V/85 I.04) (2.1.20, KONTROLA 135)
- **Zrobione:** wiersz w panelu z istniejącego licencjaOK; po awansie obiekt liczony dla nowego szczebla (hala licencjonowana). Rozbudowa obiektu — pytanie do koordynatora (hale wynajmowane, nie budowane).
- **Źródło:** PZPN V/85 z 25.05.2021, I.04; FIFA Futsal Laws 2025/26, Przepis 1.
- **Model gry:** —
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Audyt rozgrywek hali i plaży — 3 sezony (2.1.20, KONTROLA 136)
- **Zrobione:** Audyt 3 sezonów: FE 16 drużyn, 30 kolejek, play-off 1–8 (ćwierćfinał i półfinał do 2 zwycięstw, finał do 3, o 3. miejsce do 2; pary i gospodarze wg art. 4.2.1), spadek 14–16 = 2 zwycięzców grup I ligi + zwycięzca barażu (art. 7.2); I liga 2 × 12 (awans 1, baraż 2, spadek 11–12); II liga 4 × 8 (awans 1, spadek 7–8); III liga ZPN — baraż mistrzów par ZPN; plaża Ekstraklasa 10 (każdy z każdym, MP 1–8, spadek 9–10) ↔ 1 Liga awans 1–2; Puchar Polski futsalu (etap ZPN → I runda … finał), plażowy (grupy → ćwierćfinał … finał). FE 2026/27: para Przemyśl–Katowice dwa razy w Przemyślu — jak w opublikowanym terminarzu (README). Test w sekcji 100.
- **Źródło:** Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 4, 7; uchwały PZPN II/25 (I/II liga), II/29 (plaża 2026).
- **Model gry:** spadek z Ekstraklasy plażowej 9–10 (regulamin nie podaje liczby); regulaminy I/II ligi i plaży na 2026/27 — jak ostatnie opublikowane.
- **Ryzyka:** Skład lig poza drużynami osób generowany co sezon (wersja streszczona) — awanse i spadki śledzone dla drużyn osób.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kalendarz hali i plaży: kolizje z meczem 11 × 11 u wszystkich łączących, okna kadr futsalu FIFA (2.1.20, KONTROLA 137)
- **Zrobione:** meczLigowyKlubuWDniu (osobny commit w obszarze kalendarza, reguła bez zmian), warunek kolizji w dzien.ts dla klubów AI, OKNA_FIFA_FUTSAL + oknaFifaFutsal + naZgrupowaniu, PowolanieFP.od/do (opcjonalne). Test w sekcji 100; sekcje 66–69, 82 ✓; 18 — znany błąd sesji 7.
- **Źródło:** FIFA Futsal International Match Calendar 2025–2028 (digitalhub.fifa.com, 28.08.2025); uchwała PZPN VII/104.
- **Model gry:** okna po 2028; terminy U-19 i plaży.
- **Ryzyka:** Wyniki lig hali u osób z klubów AI mogą się zmienić (osoba opuszcza mecz w dniu meczu 11 × 11) — losowania bez zmian (losFP z ziarna).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kadry hali i plaży wspólnym kodem powołań 11 × 11: prawo gry dla Polski, zgrupowanie 11 × 11 blokuje mecz hali (2.1.20, KONTROLA 138)
- **Zrobione:** progKadry + kwalifikujeSieDoPolski; kadryFPDnia woła progKadry (te same warunki, bez dubla); naKadrze w filtrze meczu hali. Test w sekcji 100; 66–69 ✓.
- **Źródło:** wspólne API powołań (generatorReprezentacji/powolaniaApi: zał. 1 RSTP FIFA — obowiązek zwolnienia).
- **Model gry:** —
- **Ryzyka:** Wcześniej kadry hali mogły powołać obcokrajowca — teraz nie.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kalibracja silnika futsalu z oficjalnymi sprawozdaniami Futsal Ekstraklasy 2025/26 (2.1.20, KONTROLA 139)
- **Zrobione:** Norma z 240 sprawozdań FE 2025/26; poprawki tylko poza normą (remisy, czerwone); test w sekcji 100 (960 meczów w normie). Zgodność zapisów 2.1.18 (188738b48): III liga po 120 dniach i IV liga na koniec sezonu — wczytanie, 365 dni gry, 0 błędów i ostrzeżeń (scripts/zgodnosc-zapisow); widok hali i plaży (agent, cel zarządu, komplety, obiekt, kadry) na tych zapisach przed i po roku gry — 0 wyjątków, bez undefined/NaN.
- **Źródło:** futsalekstraklasa.pl — terminarz i sprawozdania sezonu 2025/26.
- **Model gry:** sposób uzyskania remisów (osobny los); plaża bez kalibracji.
- **Ryzyka:** Wyniki lig futsalu się zmieniają (remisy, czerwone) — losowania bez zmian.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Mecz z modelu na żywo: zdarzenie zmiany z zawodnikiem schodzącym (protokół meczu) (2.1.20, KONTROLA 140)
- **Zrobione:** meczZeScenariusza: `za: x.schodzi` w zdarzeniu zmiany (wcześniej brak — protokół P47 gubił zmienników: na wariancie B 2.1.19 sekcja 240 „bramki w protokole = wynik” 2/4). Diagnoza wariantu B dla sesji 6: 18/74/139 — zapasowe ziarnoPogody (S6), 249 — ziarno meczu gracza w tle (85415e6e1) przy logice asystenta zależnej od trybu.
- **Źródło:** —
- **Model gry:** —
- **Ryzyka:** Brak — dodatkowe pole zdarzenia (opcjonalne w typie).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Żółte kartki w lidze futsalu wg normy FE 2025/26 (2.1.20, KONTROLA 141)
- **Zrobione:** MeczFP.zolte (opcjonalne), ZOLTE_FUTSAL 1,63, los „zolteFE”; w kalibracji: 1,62 na mecz (960 meczów). Plaża — brak norm (luka).
- **Źródło:** futsalekstraklasa.pl — sprawozdania sezonu 2025/26 (391 żółtych w 240 meczach).
- **Model gry:** rozkład między drużynami (słabsza częściej).
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Trening hali i plaży wspólną jednostką rozwoju 11 × 11 (rozwinCel, fokusDotyczy) (2.1.20, KONTROLA 142)
- **Zrobione:** treningDnia: fokusDotyczy (filtr celów, jedno losowanie jak dotąd) i rozwinCel zamiast rozwinUmiejetnosc; boost liczony z faktycznej zmiany. Akademia futsalu już bierze juniorów z akademii klubu 11 × 11. Licencje UEFA Futsal — propozycja sesji 5 (rozszerzyć typ Licencja w licencje.ts) do uzgodnienia z właścicielem pliku. Test w sekcji 100; 66–69 ✓.
- **Źródło:** audyt sesji 5 (docs/AUDYT_SZKOLENIA_2120.md).
- **Model gry:** —
- **Ryzyka:** Bramkarze w hali rozwijają inne cechy niż wcześniej.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Finanse sekcji hali i plaży: plan budżetu jak kluby 11 × 11, wynagrodzenia, ochrona, kary regulaminowe (2.1.20, KONTROLA 143)
- **Zrobione:** budzetDruzyny: fundusz zawodników z planu budżetu, ochrona, premie amatorów, pokrycie gminy/składek u amatorów, kara art. 14.2; szczebelFinansowyFP plaża +5. Test w sekcji 100 (3 sezony, 6 lig).
- **Źródło:** Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 14.2; uchwały II/24, II/25, II/29 (kwoty w H32).
- **Model gry:** plan budżetu, szczebel finansowy, bilety.
- **Ryzyka:** Kwoty sponsorów plaży w panelu spadają (szczebel +5).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Statystyki hali i plaży w historii kariery zawodnika (2.1.20, KONTROLA 144)
- **Zrobione:** HistoriaKariery: blok „Futsal i piłka plażowa” pod etapami klubowymi (te same wiersze, sumy, flaga), odczyt stanu bez zapisu; ten sam komponent w ProfilZawodnika i KarieraZawodnika — układ menu bez zmian. Test w sekcji 100 (statyczny).
- **Źródło:** —
- **Model gry:** —
- **Ryzyka:** Nie sprawdzone zrzutem ekranu (tylko tsc i test statyczny).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Juniorzy futsalu: akademie klubów z sekcją futsalu w MMP U-19 i U-17 (2.1.20, KONTROLA 145)
- **Zrobione:** edycjaMMP: najpierw drużyny akademii w ZPN (losowanie drużyny z modelu zużyte jak dotąd), osoba-junior nie wypiera akademii innego klubu; U-15 i U-13 — tylko klub z zapisanymi juniorami. Test w sekcji 100 (11 / 11 drużyn akademii, bez duplikatów).
- **Źródło:** uchwały PZPN II/28 (MMP) i V/85 S.01 (akademia futsalu).
- **Model gry:** siła drużyny akademii z ligi juniorów 11 × 11; minimalny skład 8.
- **Ryzyka:** Nowe edycje MMP (sezony od teraz) — zapisane edycje bez zmian.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Rynek hali i plaży: jedna liga preferowana na zawodnika, ciągłość kadr, bez duplikatów i pustych kadr (2.1.20, KONTROLA 146)
- **Zrobione:** 3 sezony (2026–2028): duplikaty między ligami futsalu 93 → 0, puste kadry 0, emeryci i zawodnicy bez klubu 0, ciągłość kadr rok do roku 67% / 38% (emerytury, awanse i spadki klubów 11 × 11 — naturalna rotacja); bramkarz w każdej drużynie. Test w sekcji 100 (64 drużyny, 768 zawodników).
- **Źródło:** uchwała PZPN VII/104 art. 4 (jeden klub drugiej dyscypliny w sezonie).
- **Model gry:** dobór lig preferowanych (szczebel, województwo, hasz); uzupełnienie z puli ZPN.
- **Ryzyka:** Kadry drużyn FP w istniejących zapisach zmienią się od razu (liczone z puli, nie zapisane).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Asystent AUTO meczu hali i plaży: skład, zmiany hokejowe, lotny bramkarz — ta sama funkcja dla gracza i AI (2.1.20, KONTROLA 147)
- **Zrobione:** asystentFP.ts (czyste funkcje), skladMeczowyFP przez piatkaAuto, minutaFP: lotny i naBoisku (gdy ławki), scenaMeczuFP podaje ławki. Test w sekcji 100; 66–69 ✓.
- **Źródło:** FIFA Futsal Laws 2025/26 i Beach Soccer Laws 2024/25, Przepis 3 (zmiany bez limitu); skuteczność 5 na 4 — aiZawodnika3d/hala.ts.
- **Model gry:** cykl rotacji 7 min (4 + 3), próg lotnego bramkarza.
- **Ryzyka:** Scena 3D (ChatGPT/sesja 4) musi odczytać naBoisku i lotny z minuty, żeby je pokazać.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Zgodność zapisów 2.1.18 z pracami FP 2.1.20 + kadry turniejów spoza piramidy (2.1.20, KONTROLA 148)
- **Zrobione:** scripts/zgodnosc-zapisow (--ref 188738b48 — źródła 2.1.18): III liga po 120 dniach i IV liga na koniec sezonu, wczytanie + 365 dni: 0 błędów, 0 ostrzeżeń. Kontrola FP na tych zapisach przed i po roku: widok, kadry lig, budżet, minuta z asystentem — 0 wyjątków, bez undefined/NaN, duplikaty 0; puste kadry 12–29 → 0 (poprawka: turnieje spoza piramidy i ZPN bez województwa).
- **Źródło:** —
- **Model gry:** —
- **Ryzyka:** Uwaga koordynatora sprzed: IV liga — „meczów ligowych +0” po przejściu sezonu (narzędzie, obszar 11 × 11 — przekazane sesji 4).
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Prawdziwe hale Futsal Ekstraklasy 2026/27 w obiektach drużyn (2.1.20, KONTROLA 149)
- **Zrobione:** obiektDruzyny: 15/16 klubów FE z prawdziwą halą (nazwa, adres, pojemność ze źródła; Bochnia 698, Olsztyn 500, Pniewy 420, Kazimierza Wielka 402, Bielsko-Biała 500); TEXOM Przemyśl — luka; Piast — pojemność z modelu (źródło nie mówi, która część areny). Losowania obiektu bez zmian. Plik danych 1:1 z 21e351616 (6be5fac05).
- **Źródło:** data/haleFutsalu.ts (sesja 7) — strony klubów, operatorów hal, futsalekstraklasa.pl.
- **Model gry:** wymiary boiska, wynajem, pojemność bez źródła.
- **Ryzyka:** Pojemność hal z źródłem zmienia frekwencję i bilety tych drużyn.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Plaża: format turniejowy Ekstraklasy wg regulaminu II/29 — tester na 3 sezony (2.1.20, KONTROLA 150)
- **Zrobione:** Tester sekcji 100 na 3 sezony plaży (2027–2029). Po scaleniu 2.1.19 (eb728f55d) format i punktacja zgodne z regulaminem; tekstu II/29 nie dało się pobrać ponownie (pzpn.pl: 403) — cytaty z README (wcześniej ze źródła).
- **Źródło:** uchwała PZPN II/29 z 19.02.2026 art. 2 ust. 3, art. 8.
- **Model gry:** terminy zjazdów (co 4 tygodnie od czerwca).
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kalendarz zawodnika w kilku sekcjach naraz: 0 kolizji przez 2 sezony; pełny parytet po scaleniu 2.1.19 (2.1.20, KONTROLA 151)
- **Zrobione:** Po scaleniu claude/zrodla-gry (2.1.19, eb728f55d): pełny parytet OK (wszystkie sekcje, także 18), latka19 61/61, latka167 54/54. Kalendarz sekcji: 730 dni, 9 meczów FP + 31 meczów 11 × 11, 0 dni z dwoma meczami (skrypt scripts/futsalPlaza3d/kalendarzSekcji.ts, kod wyjścia 1 przy kolizji).
- **Źródło:** uchwała PZPN VII/104 (łączenie dyscyplin).
- **Model gry:** —
- **Ryzyka:** Wielu meczów FP zawodnik łączący nie gra (pierwszeństwo 11 × 11 w weekendy) — zgodnie z zasadą, ale mało meczów hali przy klubie z wyższej ligi.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Kariera zawodnika w hali i na plaży przez 3 sezony — kontrola ścieżki gracza (2.1.20, KONTROLA 152)
- **Zrobione:** Skrypt kontrolny (kod wyjścia 1 przy wyjątku / undefined / braku ofert). Przebieg: 4 oferty, 2 prośby o zgodę, 1 odmowa klubu, letni turniej: 4 mecze, 2 gole, wpis w historii; 0 wyjątków, widok bez undefined/NaN. Ustalenie: zgoda w Extranecie wygasa 1 lipca (nowy sezon) w trakcie letniego turnieju — AI prosi sama, gracz przyciskiem „Poproś klub o zgodę” (bez prośby opuszcza mecze — zgodnie z zasadą, gracz decyduje).
- **Źródło:** uchwała PZPN VII/104 (zgoda klubu macierzystego, sezon od 1 lipca).
- **Model gry:** —
- **Ryzyka:** Gracz, który nie poprosi o nową zgodę, opuszcza letnie mecze — panel pokazuje status „wygasła”.
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Puchar Polski w futsalu 2026/27: format i terminy wg regulaminu — tester (2.1.20, KONTROLA 153)
- **Zrobione:** Tester sekcji 100: pełna edycja 2026/27 (do zdobywcy). Regulamin PP w Futsalu Mężczyzn „na sezon 2025/2026 i następne” (II/29 z 11.08.2025) — obejmuje 2026/27; cytaty w README (pzpn.pl odpowiada 403). Terminy rund etapu II poza finałem — MODEL.
- **Źródło:** uchwała Zarządu PZPN II/29 z 11.08.2025 (cytaty w README).
- **Model gry:** daty rund 1/32–1/2, puchar ZPN 8 drużyn.
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule

## Transfer 11 × 11 ↔ hala i plaża wg VII/104 — tester (2.1.20, KONTROLA 154)
- **Zrobione:** Test sekcji 100 (bez zmian silnika — reguły działały): przejście zawodnika z kontraktem do klubu z sekcją futsalu i z powrotem przez granicę sezonu.
- **Źródło:** uchwała Zarządu PZPN VII/104 z 30.07.2024, art. 3–4.
- **Model gry:** —
- **Ryzyka:** —
- **Zgodność z WSPOLNE_ZASADY:** OK
- **Commit:** commit z kodem punktu w tytule
