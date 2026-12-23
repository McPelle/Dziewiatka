// Tester parytetu trybów: kariera menedżera i kariera zawodnika to JEDEN silnik (trwała zasada, docs/ZASADA_JEDNEGO_SILNIKA.md).
// Każda łatka dopisuje tu sekcję dla swojej funkcji (osobna funkcja): ten sam świat z tym samym ziarnem w obu trybach → ten sam
// wynik, a kod funkcji nie rozróżnia trybów.
//  1. Ten sam świat z tym samym ziarnem w obu trybach: te same ligi, kluby, zawodnicy (DNA), twarze, starzenie, stroje.
//  2. Wygląd z edytora i historia osób działają tak samo w obu trybach (rejestry wspólne, nie zależą od trybu).
//  3. Statyczna kontrola importów: kariera zawodnika woła wspólne moduły (świat, dzień, sezon, DNA, starzenie, mecz…).
//  4. Heurystyka duplikatów: w karieraZawodnika/ i ui/zawodnik/ nie ma własnych funkcji starzenia, DNA, naszywek, strojów, pogody
//     ani funkcji o identycznym (znormalizowanym) ciele jak funkcja wspólnego modułu.
//  5. Każdy wiersz „działa” z docs/PARYTET_TRYBOW.md: wskazany moduł istnieje i jest osiągalny z kodu kariery zawodnika
//     (graf importów od karieraZawodnika/index.ts i ui/zawodnik/*) — albo wiersz dotyczy tła świata (dalejDzien).
//  6. Kreatory wspólne: kreator zawodnika (wygląd od głowy do stóp) i kreator klubu — ten sam komponent i moduł silnika
//     w obu trybach; identyczne wejście → identyczne DNA i wygląd zawodnika oraz identyczne dane klubu.
//  7. Zakładka „Świat” kariery zawodnika: te same ekrany co hub „Więcej” menedżera (import, nie kopia), na kopii stanu
//     (tylko do odczytu); profil zawodnika używa wspólnej karty, sprzętu i historii kariery; świat nie rusza zawodnika gracza.
//  8. Kreator klubu = lustro kreatora zawodnika: wspólna rama (ui/kreator/Ramka) w obu edytorach, ten sam komponent
//     w obu trybach; identyczne wejście (dane + DNA + wartości) → identyczny projekt i klub w świecie menedżera i zawodnika;
//     strażnik unikalności (nazwa, marka, skrót, herb + barwy); zapis i wczytanie zachowują projekt, stroje i herb.
//
//  9. Kontrakty i transfery (2.0.2): jeden moduł engine/kontrakty — oferty, negocjacje, spory i przepisy w obu trybach.
// 10. Mecz z oczu zawodnika (2.0.3): decyzje, nota na żywo, kamera podążająca i wyróżnienie — te same funkcje w obu trybach;
//     ten sam mecz w trybie „zawodnik” i „menedżer” → identyczne decyzje, noty i wynik.
// 11. Rozgłos (2.0.4): kadra, media, kibice, sponsor — jeden moduł engine/rozglos, te same panele, wynik funkcji nie zależy od trybu.
// 12. Koniec kariery (2.0.5): jedna ocena końca (engine/koniecKariery) w obu trybach — ten sam świat → te same decyzje
//     o weteranach; postać gracza oceniana tą samą funkcją co AI; ceremonia i podsumowanie wspólne; brak kopii reguł
//     w kodzie kariery zawodnika; przejście zawodnik → trener zachowuje osobę (DNA, data urodzenia, twarz).
// 13. Piłka zimowa (łatka 1.11.3): decyzja sędziego o piłce zimowej (pilkaRozgrywek/zima) — ta sama w świecie menedżera
//     i zawodnika dla każdego meczu sezonu; jeden moduł osiągalny z kariery zawodnika; silnik, scena i kolejka go wołają.
// 14. Łatka 1.12: kreatory — rejestracja zawodnika, napis na koszulce, zakładanie klubu, kreator menedżera (oba tryby).
// 15. Parytet A–Z: KAŻDY wiersz sekcji 1–27 ma stan „działa”, „nie dotyczy” (z powodem) albo „czeka na 1.10”
//     („brak”/„częściowo” = błąd); punkt podpięcia z kolumny stanu istnieje i jest osiągalny z kodu KZ; liczby zgodne z podsumowaniem.
// 30. Punkt 43 (ocalone moduły): karuzela trenerska, przepisy kadrowe, zaufanie kibiców i kontra rywala — te same funkcje
//     w obu trybach, osiągalne z dalejDzien, bez DOM, pamięć w resetModulow, ten sam świat → ten sam wynik.
// 31. Paczka P2 (kibice i marki): filtr przyśpiewek i haseł, „Do boju Polsko” (klubowa wędrująca i kadra), globalny rejestr
//     sprzętu (korki, rękawice, buty sędziów) — jeden moduł dla obu trybów, bez DOM, pamięć w resetModulow, ten sam świat
//     → te same oprawy i ten sam przydział sprzętu.
// 73. K1 — duet komentatorów: sprawozdawca + ekspert na każdym meczu (liga i puchar), identyczny w świecie menedżera i zawodnika,
//     stałe DNA między dniami, filtr prawdziwych komentatorów i dziennikarzy, kod bez trybu kariery; K2: profil transmisji
//     każdego meczu i grupa komentatorów ze szczebla z nazwy ligi (struktura województwa), identyczne w obu trybach.
// 16. Parytet A–Z w działaniu: trener AI decyduje w meczu na żywo, mecz na żywo trafia do rejestru zawodnika, sparingi trenera AI,
//     skrzynka zawodnika bez spraw zarządu, osiągnięcia zawodnika, biografia z kreatora, decyzja trenera z młodzieżowcem.

// Sekcje 17–19 grają PRAWDZIWĄ karierą zawodnika 2.0 (kreator → stworzKariereZawodnika, dni przez dalejDzienZawodnika, przełom
// sezonu przez jej przelomSezonu → nowySezon, zapis przez ui/zapis). Dwa rodzaje porównań:
//   • „krok w krok”: z każdego stanu prawdziwej kariery zawodnika robimy widok menedżera tego samego świata (ten sam stan bez
//     s.karieraZawodnika, skład ustala asystent — jak trener AI) i oba tryby robią ten sam krok (dzień / przełom sezonu) z tym
//     samym ziarnem → stan funkcji musi być identyczny;
//  • osobne przebiegi w tym samym klubie startowym (menedżer obejmuje klub z kreatora): drużyna gracza trenuje w obu trybach
//     inaczej (plan menedżera / trener AI + trening 1:1), więc losowania świata się rozchodzą — tam porównujemy to, co od nich
//     nie zależy (np. ludzie świata wspólnych zakresów).
// 17. Ludzie świata (łatka 1.6.7): kibice (gniazdowi, ultrasi, stali), stewardzi i kierownik ochrony, policjanci i rzecznik,
//     dziennikarze, fotoreporter, prezes, działacze, spiker — te same osoby (id, DNA), ten sam wiek (+1 co sezon) i ta sama rotacja
//     w obu trybach przez ≥5 sezonów; determinizm w osobnym procesie; moduł engine/ludzieSwiata nie zna trybu i nie starzeje sam;
//     wygląd przez wspólny generator starzenia.
// 18. Kibice, część 1 (łatka 1.9): relacje kibiców pierwszych drużyn (zgody, układy, kosy) — ten sam profil meczu (kategoria,
//     służby z ludzi świata), te same wpisy w pełnej kolejce z kosą i ze zgodą, ten sam stan s.kibiceRelacje; moduł
//     engine/kibiceRelacje nie zna trybu, wołany ze wspólnych punktów silnika.
// 19. Kibice, część 2 (łatka 1.10): rozróby i kary (rejestr zdarzeń), oprawy (strażnik unikalności), wędrująca oprawa — ten sam
//     stan w obu trybach; moduł engine/trybunyKibicow nie zna trybu (pełny tester: scripts/latka110/tester.ts).
//
// 20. Kalendarz 1:1 menedżer/zawodnik (+ mecz na żywo 3D): kariera zawodnika renderuje TE SAME komponenty kalendarza
//     (PanelDnia, PanelOkresu, KalendarzMiesiac, KartaDnia, PrzejscieDnia, KartaBarazy, PrzyciskUefa/Superpucharu) z perspektywą
//     zawodnika; ten sam świat → te same wpisy kalendarza (zdarzeniaKalendarza); wejście „na żywo” daje parę menedżera.
//
// 21. Smaczki (2.0.6, część A): szkoła, dieta i sen, zdrowie, bliscy, plebiscyty, rekordy, Galeria Sław, badania, życie prywatne,
//     praca, dojazdy, portfel, media i życie lokalne — jeden moduł engine/smaczki, te same panele; ta sama osoba w obu
//     trybach przechodzi identyczną drogę (różni się tylko, kto decyduje).
// 21b. Smaczki B (2.0.6, punkty 16–30) oraz futsal i plaża: łączenie dyscyplin, kadra ZPN, podatki, wyjazdy — te same wyniki
//     w obu światach; jeden hak w silniku dnia (smaczkiDnia, smaczkiBDnia, futsalPlazaDnia); idzie razem z sekcją 21.
// 21c. Menu kariery: kariera zawodnika i menedżera — ten sam dolny pasek (ds/pasekDolny), boczny pasek i hub „Więcej”
//     (ds/siatkaDzialow), menu z ds/menuKariery; każdy podpis mieści się w całości na telefonie 390 px; handle z jednym „@”.
//     (21, 21b i 21c idą razem jako sekcja 21.)
// 22. Łatka 1.13 „Żywy świat + asystent AUTO”: kronika żywego świata (engine/kronikaSwiata) wołana z dalejDzien i nowySezon —
//     ta sama w obu trybach (KZ: dziennik czyta wiadomości kroniki, bez kopii logiki); asystent AUTO A–Z (generatorTaktyki:
//     ustawDruzyneAZ / ustawKadreAZ) — ten sam moduł dla menedżera z AUTO, trenera AI w KZ i kadr (selekcjoner AI i mecz kadry
//     na żywo); ten sam świat → ta sama drużyna AUTO w obu trybach; puchar juniorów i mecz kadry na żywo tą samą drogą co
//     każdy mecz kariery zawodnika (meczNaZywoDnia → przygotujMeczZawodnika → MeczNaZywo → zakonczMeczZawodnika).
// 23. Łatka 1.14 „Poprawki łowcy”: przełom sezonu — kariera menedżera („Dalej”, „Do meczu”, przewijanie, skrót na pulpicie)
//     i kariera zawodnika przechodzą do nowego sezonu TĄ SAMĄ funkcją (engine/przelomSezonu: przelomSezonuWspolny), bez
//     własnych wywołań nowySezon w kodzie trybów; ten sam świat → ten sam przełom (sezon, ligi) w obu trybach; pamięć modułów
//     czyszczona przy nowej grze i wczytaniu zapisu (engine/resetModulow) — wspólna dla obu trybów.
// 24. Łatka 1.15 — sztab, konferencje 3D, napisy na strojach: karta sztabu (każdy pracownik, licencja, wpływ), terminy sztabu
//     w kalendarzu, ludzie sztabu na ławce meczu 3D, trener grupy młodzieżowej, numery na koszulkach wg protokołu, śliniak
//     u niepełnoletnich — te same funkcje i ten sam wynik w obu trybach (krok w krok przez prawdziwą karierę zawodnika);
//     wspólne sceny 3D rozmów (wywiad, rozmowa z trenerem) i auto-jakość. Pełny tester: scripts/latka115/tester.ts.
//     Osobny test trybu kadr (24 kadry): mecz reprezentacji 3D, numery i napisy kadry, brak reklam, wspólne sceny rozmów 3D.
// 25. Łatka 1.16 (grafika): obie kariery na wspólnym systemie wizualnym — każda zakładka kariery zawodnika ma belkę
//     NaglowekZakladki jak zakładki menedżera (dane z jednego selektora ui/zawodnik/belkiZakladek z silnika wspólnego),
//     dolny pasek mieści podpisy na 360 px, okna edytorów i zapisu z NaglowekArkusza.
// 26. Łatka 1.17 — przepisy 2026/27 (PZPN/UEFA/IFAB): ławka i zmiany, Law 5.3, odliczanie 5 s, kartki i kary sztabu,
//     blokady zmiany klubu (okno, 3 kluby, dyskwalifikacja), ekwiwalent, limit Polaków, PJS, licencje — te same funkcje
//     i ten sam wynik w karierze menedżera i zawodnika. Pełny tester: scripts/latka117/tester.ts.
// 27. Łatka 1.19 B (silnik i balans): koszt telebimu (sezon: kosztObiektuKlubu), selekcjoner kadry A ≠ trener klubu
//     (generatorReprezentacji/selekcjoner), CLJ — licencja i walkower (lista2Reszta), pamięć modułów (resetModulow),
//     wyrównanie smaczków dla klubów AI (rownowaga/smaczkiAI), pula mediów wymyślona (mediaFikcyjne) — te same funkcje
//     w karierze menedżera, karierze zawodnika i kadrach; ten sam świat → ten sam wynik.
//
// 32. Paczka P5 (świat): asystent AUTO A–Z (kapitan + wice, SFG z rożnymi L/P i wrzutem, rola każdego z XI), sztaby w czasie
//     (rozwój i odejścia AI), nowe kluby, kadry U-15, sędziowie meczów kadr — te same moduły i ten sam wynik w obu trybach.
//     (31 — zarezerwowana dla innej paczki.) Pełny tester: scripts/paczka-p5/tester.ts.
//
// 33. Paczka P3 (oprawa): Superpuchar UEFA (zwycięzca LM – zwycięzca LE, sierpień) i naszywka „DEBUT” w LM — jeden moduł
//     (engine/superpucharUefa, engine/debiutLM) wołany z dalejDzien i silnika UEFA, ten sam przycisk meczu w kalendarzu obu
//     trybów (PrzyciskSuperpucharuUefa w PanelDnia i PanelOkresu); projekty trofeów ZPN (engine/projektyTrofeow) w dodajTrofeum —
//     ten sam świat → ta sama edycja, ten sam wynik i te same trofea. Pełny tester: scripts/paczka-p3/tester.ts.
//
// 35. Paczka P6 (grafika): jedno DNA wyglądu i głosu trenera (dnaTreneraGracza) dla portretu, konferencji, rozmów i scen 3D,
//     akcesoria 3D (opaski dwukolorowe, kinesio, cięte getry) z jednego generatora (akcesoriaZawodnika → akcesoria3D),
//     emblemat Superpucharu UEFA z polem napisu — te same funkcje i ten sam wynik w karierze menedżera i zawodnika.
//     (34 — zarezerwowana dla innej paczki.) Pełny tester: scripts/paczka-p6/tester.ts.
//
// 39. Paczka P10 (menu, skaner): jeden system ekranów dla obu karier — arkusz ekranu (ds/arkusz) i belka (ds/naglowki) wspólne,
//     scena 3D nagłówka (tlo3d/ScenaNaglowka) ta sama w pasku menedżera i pod belką kariery zawodnika (także na telefonie),
//     długie nazwiska (ds/tekst) jednym kodem; skaner twarzy na kroku „Twarz” kreatora zawodnika (kariera zawodnika) i kreatora
//     menedżera — ten sam SkanerKreatora → PrzyciskSkanera (ui/skaner), ten sam zapis parametrów. Pełny: scripts/paczka-p10/tester.ts.
//     (37–38 — zarezerwowane dla innych paczek.)
// 40. Paczka P11 (pkt 42c): twarze prawdziwych osób, runda 5 — kształt dopasowany do zdjęcia (render = proporcje zdjęcia),
//     przegląd ręczny najważniejszych osób (kolor włosów, fryzura, zarost, łysienie, karnacja, okulary trenerów) w tych samych
//     danych (data/twarzeRealne) i tym samym parametryTwarzy — kariera menedżera i zawodnika, portret, karta, konferencje, mecz 3D.
//     Pełny tester: scripts/paczka-p11/tester.ts.
//
// 49. Paczka P20 („P20Opaski”): opaski na ochraniacze z markami gry (rzep z tyłu łydki) i równa taśma na getrach — jedna logika
//     (kompletMeczowy/getry: markaOpasek, kolorOpaskiGetra, uchybieniaPrzepisu4 — Przepis 4: kolor części getra) i jeden rysunek
//     (ubior3d OPASKA_GLSL ↔ port TSL portyPostaci.getry, wspólna tekstura nadruku na markę) w karierze menedżera, zawodnika i kadrach.
//     (48 — zarezerwowana dla innej paczki.)
// 50. Paczka P21 („P21KreatorSprzet”): kreator zawodnika, zakładka „Sprzęt” — każde pole i każda opcja naprawdę zmienia wynik
//     generatorów (ubiór, nogi, korki, akcesoria, postura); getry 3 rodzaje + migracja starych zapisów; podtrzymanie ochraniaczy
//     zawsze jednym pasem na nogę; „🎒 Losuj sprzęt” zmienia tylko pola „Sprzęt”; szablony wyglądu; ten sam wybór w karierze
//     menedżera, zawodnika i w meczu (jeden rejestr wyglądu, jeden odczyt — wygladOsoby.wyborSprzetu).
// 51. Wydanie 2.1.8 — płynność („218Plynnosc”): bez sekundowych zacięć przy wejściu w ekrany (bramka ekranów: zadania ≤ 1,5 s,
//     iPhone ×2 i Android ×4 CPU): łączenie shaderów po jednym w osobnych zadaniach (stabilnosc/kompilacja), sceny żywe rysują
//     pierwszą klatkę po kompilacji w tle, pasek nagłówka nie rysuje w trakcie pracy GPU portretów/herbów, stałe materiały
//     herbów-odznak, portrety bez kompilacji całej sceny w tle; bramka scen liczy konteksty WebGL żywe naraz.
// 52. Wydanie 2.1.9 — „jeden organizm” („219Obudowa”): kariera zawodnika w obudowie kariery menedżera — ten sam nagłówek kariery
//     (ds/naglowekKariery: herb z rokiem, klub, rozgrywki, kolejka i sezon, kafel z kwotą; u juniora liga juniorów), ten sam dolny
//     i boczny pasek zakładek (odpowiedniki na tych samych miejscach), ta sama lista „Twoje mecze” (mecz/ListaTwoichMeczow), ten sam
//     zapis w „Więcej” (ds/zapisKariery: Szybki zapis / Zapisz jako… / zielony pasek), dzień przesuwany w kalendarzu (PanelDnia),
//     bez osobnego paska dnia; okna gry (ui/okna: OknaGry) zamiast systemowych alert/confirm w całym src/ui i App.tsx.
// 53. Łatka 2.1.9 — błędy z iPhone'a i kontrakty („219Bledy”): jeden pomocnik wyboru pliku (ui/wyborPliku: input podpięty do
//     dokumentu, change + cancel + powrót fokusu, sprzątanie) w skanerze twarzy, zdjęciach i własnym herbie; OVR wszędzie obcinany
//     (ui/format: ovrTxt/ovrInt — jak karta OcenaOVR, bez Math.round(…umiej/ovr…) w src/ui); mecze juniorów w profilu
//     (engine/sezonZawodnika — te same źródła co kalendarz kariery zawodnika); zapisy umowy (kontrakty/zapisy: hala i plaża,
//     premie za awans/utrzymanie/występy/lojalność, spadek, świadczenia, szkoła) tą samą logiką w negocjacjach menedżera
//     i zawodnika, w karcie umowy obu karier i w zgodach na halę i plażę; balans wyników dominatora IV ligi (bez seryjnych 10:0).
// 54. Łatka 2.1.10 część A („2110Wyglad”): kariera juniora — tabela otwiera się na jego lidze juniorów (drużyna wyróżniona),
//     własna tarcza U-17/U-19 lig juniorów (ten sam komponent w tabeli i nagłówku kariery, przed wzorami lig wojewódzkich),
//     zapis „hala i plaża” (i szkoła) także w umowie amatorskiej/szkoleniowej; wspólny kreator wyglądu (obie kariery + kreator
//     menedżera): krój napisu (zasada jednolitego kroju drużyny), podeszwa i cholewka korków, krój rękawic, plaster na nosie,
//     tatuaże (miejsce, wielkość, motyw), fryzura meczowa + „Zmień fryzurę”, porównanie przed/po, poza i tło karty; cechy z DNA
//     (generowani i „Losuj sprzęt”), stare zapisy bez pól — wartości domyślne; luki 2.1.8 jako geometria (WebGL i WebGPU).
// 55. Łatka 2.1.10 — osobowość i pochodzenie („2110Tozsamosc”): jeden moduł engine/tozsamosc w kreatorze kariery zawodnika
//     (krok „Osobowość”) i w „Stwórz zawodnika” menedżera (zakładka „Osobowość”, ten sam ui/zawodnik/EdytorTozsamosci);
//     generowani zawodnicy — z DNA (deterministycznie, stare zapisy bez pola); charakter działa w silniku meczu (kartki),
//     rozmowach (osobowość), szatni (kapitan, relacje, morale) i rozgłosie; cieszynki w relacji po golu; pochodzenie z danych
//     świata (klub młodzieżowy III liga i niżej), sympatia regionu i „powrót do domu”; ścieżka startowa (OVR/potencjał w widełkach
//     modelu, historia kariery); typ agenta w kontraktach (prowizja, żądania); rodzina w „Życiu”; cel kariery z etapami i nagrodami.
// 56. Łatka 2.1.11 — rytuał przedmeczowy i styl gry („2111Rytualy”): ten sam edytor i walidator w obu kreatorach (styl wg
//     pozycji — bramkarz nie jest lisem pola karnego); generowani zawodnicy — z DNA (stare zapisy bez pola); jedna funkcja
//     wpływu stylu w meczu w tle / z raportem i na żywo (lis — gole, rozgrywający — asysty, box-to-box — zmęczenie, drybler —
//     faule rywala); rytuał: opanowanie w obu silnikach, komentarz z tunelu, raport dnia kariery, gest przy wyjściu z tunelu 3D.
// 72. Łatka 2.1.17 — zniknięte flagi i herby („2120ZniknieteHerby”): prawdziwe napisy flag ze źródeł (Arka „HFA”) wracają na płot
//     przez węższy filtr napisRealnyDozwolony (te same flagi w obu trybach); herb klubu i rezerwy (= 1. drużyna) identyczny w każdym
//     widoku i trybie; odznaka 3D bez pustych klatek; strażnicy scripts/inwentarz (spadek = czerwono) i scripts/herby-audyt.
// 77. Łatka 2.1.17 — hala i plaża, wersja streszczona („2121PucharyHaliPlazy”): Puchar Polski w futsalu (puchary ZPN → I runda →
//     1/32 … finał, losowania makroregiony / północ-południe / wolne, gospodarz niższej klasy, dwumecze 1/2 i finału 1 i 3 maja)
//     i w piłce plażowej (model: 4 grupy, ćwierćfinały, finał); osobny los "pucharFP", raport dnia, zakładka, gablota — 1:1.
//
// 90. P113 (2.1.18) — „Mój tydzień” („90MojTydzien”): tygodniowe podsumowanie kariery zawodnika (trening z drużyną i 1:1,
//     minuty, noty, rozwój OVR i umiejętności, forma, status u trenera) z dziennika meczów i generatora treningów klubu —
//     ten sam raport dla meczu symulowanego i granego; stare zapisy bez pól.
// 91. P117 (2.1.18) — zapis gry („91ZapisOdporny”): zapis z potwierdzeniem (klucz roboczy + znacznik długości i sumy),
//     przerwany zapis na telefonie, rotacja 3 autozapisów, odbudowa indeksu slotów, eksport slotu, stare zapisy — 4 kariery.
// 92. P46 (2.1.18) — rozbicie noty („92RozbicieNoty”): składniki noty = wagi silnika (strażnik czyta mecz.ts i meczNaZywo.ts),
//     reszta = to, czego silnik nie zapisuje; mecz symulowany i grany (decyzje z oczu), kariera zawodnika i menedżera.
// 93. P115 (2.1.18) — porównanie zawodników („93Porownanie”): 2–3 zawodników obok siebie, wiedza jak w grze (raport skauta),
//     statystyki na 90 min, kontrakt, wycena; ta sama tabela w karierze menedżera i zawodnika.
// 94. P116 (2.1.18) — wyszukiwarka („94Wyszukiwarka”): zawodnik/klub/sędzia/liga z filtrami (bez ukrytych liczb), zapisane
//     filtry skautingu w zapisie gry; ten sam ekran w obu karierach.
// 95. P118 (2.1.18) — dostępność („95Dostepnosc”): tryb dla daltonistów (symulacja Machado 2009, paleta Okabe–Ito, znaki
//     stref tabeli), czytnik ekranu dla komentarza tekstowego, rozmiar tekstu; ustawienie urządzenia — 4 kariery.
// 96. P120 (2.1.18) — centrum przepisów sezonu („96CentrumPrzepisow”): zmiany IFAB/PZPN/ZPN 2026/27 ze źródłem (w kodzie),
//     miejscem w silniku i treścią zgodną z jego liczbami; ten sam ekran w obu karierach.
// 97. P110 (2.1.18) — relacja z trenerem („97RelacjaTrenera”): przy wyrównanej rywalizacji o skład rozstrzyga zaufanie,
//     obietnice mają pierwszeństwo, ręczny skład menedżera bez korekty; ten sam skład w obu karierach.
// 98. P111 (2.1.18) — droga trenera po karierze („98DrogaTrenera”): drabina UEFA C → Pro, kurs w toku i dyplomy przechodzą do
//     kariery menedżera, wspólne zasady kursów (rok po dyplomie, skrót UEFA B dla byłego zawodnika — uchwała PZPN V/75).
// 99. P112 (2.1.18) — uprawnienia trenera („99UprawnieniaTrenera”): blokada pracy wyżej bez licencji (oferty, po karierze,
//     bez pracy); I liga — 10 dni na zastępstwo (P.21) i sankcja po terminie; tymczasowy trener pierwszego zespołu 30 dni.
// 120. P53 (2.1.20) — obciążenia a urazy („120ObciazeniaUrazy”): skok ACWR → więcej urazów przeciążeniowych w każdym
//      losowaniu urazu (mecz, trening), wskaźnik ryzyka z zaleceniem sztabu; ten sam w obu karierach.
// 121. P60 (2.1.20) — trening przedmeczowy („121Przedmeczowe”): wykonawcy SFG i bramkarz → istniejący plan indywidualny
//      (menedżer) / trening 1:1 (zawodnik); rywal: bramkarz i wykonawcy z rankingu silnika (ze skautem/analitykiem).
// 122. P65 (2.1.20) — testy przygotowań („122TestyPrzygotowan”): historia testów przy zawodniku i porównanie z poprzednim
//      okresem; ten sam blok w obu karierach.
// 123. P57 (2.1.20) — plan nauki („123PlanNauki”): nauka pozycji i słabszej nogi z postępem tydzień po tygodniu (tempo
//      z silnika, tygodnie do końca); ten sam blok w obu karierach.
// 124. P58 (2.1.20) — rozwój a minuty („124RozwojMinuty”): czynnik minut młodych z silnika (bez zmiany wartości), wypożyczenie
//      z grą vs ławka, wskaźnik w obu profilach.
// 125. P59 (2.1.20) — mentoring („125Mentoring”): para z planu treningu, porywczy podopieczny po dorównaniu mentorowi
//      w opanowaniu przejmuje jego charakter (DNA — wygląd — bez zmian); prośba o mentora w karierze zawodnika.
// 126. P62 (2.1.20) — potencjał jako przedział („126Potencjal”): formuła raportu skauta, sztab / skaut / nieznany; w karierze
//      zawodnika opinia trenera i agenta; UI bez dokładnej liczby.
// 127. P64 (2.1.20) — regeneracja („127Regeneracja”): sen z planu diety i snu w ankiecie wellness (obciążenia), dieta i dług
//      snu → kondycja dzień po dniu; ten sam odczyt w obu karierach.
// 128. P66 (2.1.20) — kryzys mentalny („128Kryzys”): nieudany mecz → spadek pewności i formy, seria pogłębia, psycholog
//      albo dobry mecz pomaga; jeden hak po meczu (obie kariery).
// 129. P55 (2.1.20) — mechanizm urazu („129MechanizmUrazu”): rodzaj urazu wg gry głową, odbioru, szybkości i zmęczenia
//      (przy przeciętnej umiejętności bez zmian); mechanizm zapisany przy urazie; ten sam w obu silnikach i karierach.
// 130. P56 (2.1.20) — rehabilitacja („130Rehabilitacja”): operacja / zachowawczo, pełna / szybsza (ryzyko nawrotu ↑), specjalista;
//      decyduje menedżer albo zawodnik-gracz.
// 131. P61 (2.1.20) — antydoping („131Antydoping”): moduł engine/antydoping (API dla hali i plaży), kontrole po meczu i poza
//      zawodami, Lista zabroniona (S6 tylko w zawodach), TUE, kary wg Kodeksu, ochrona danych.
// 132. P63 (2.1.20) — choroby i infekcje („132Choroby”): przeziębienia i grypa sezonowa (źródła CDC, rozkład wg wag
//      frekwencji) obniżają kondycję i formę; ten sam dzień osoby smaczków w obu karierach.
//
//   npx tsx scripts/parytet-trybow/tester.ts [--sciezka krakow-i] [--sezony 5] [--tylko 17 | 1,17 | 9-27]
//   --sezony: liczba sezonów sekcji wielosezonowych (17 — przebiegi i krok w krok, min. 5; 19 — krok w krok: 63 dni, a z --sezony
//   N pełne N sezonów); pozostałe sekcje nie symulują sezonów. --tylko: dowolne sekcje (numery jak w nagłówku).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { starzenieTwarzy, starzenieCiala, ustawHistorieOsoby } from "../../src/engine/generatorStarzenia";
import { profilWygladu } from "../../src/engine/dna";
import { ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { kity } from "../../src/ui/strojeDane";
import { nowyZawodnik, chronieniZawodnicy } from "../../src/engine/swiat";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { nadajWyglad, propozycjeTwarzy } from "../../src/engine/tworzenieZawodnika";
import { stworzWlasnyKlub, type OpcjeKlubu } from "../../src/engine/wlasnyKlub";
import { trybDolaczenia, ZAKLADANIE_DOMYSLNE } from "../../src/engine/zakladanieKlubu";
import { przyjmijNowegoZawodnika } from "../../src/engine/rejestracjaZawodnika";
import { zmienNapisKoszulki, napisZawodnika } from "../../src/engine/napisKoszulki";
import { zastosujMenedzera, PROFIL_DOMYSLNY } from "../../src/engine/kreatorMenedzera";
import { mojZawodnik, zakonczKariereZawodnika, ocenaKoncaZawodnika } from "../../src/engine/karieraZawodnika";
import { ocenaKonca, ceremoniaPozegnania, przejdzDoKarieryMenedzera, ofertyTrenera, mozeObjac, rynekKonca } from "../../src/engine/koniecKariery";
import { pogodaMeczuKlubu } from "../../src/engine/generatorPogody";
import { decyzjaPilkiZimowej } from "../../src/engine/pilkaRozgrywek";
import { rozpocznijMeczNaZywo, krokMinuty, sledzZawodnika, decyzjaAuto } from "../../src/engine/meczNaZywo"; // 10. mecz z oczu zawodnika (2.0.3)
import { ARCHETYPY, gotoweUstawienieKlubu, projektKlubu, propozycjeHerbow, walidujKlub, wartosciBazoweKlubu, etapKlubu, wplywKlubu, type DaneKlubu } from "../../src/engine/tworzenieKlubu";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { przygotujZTekstu, wczytajDaneGry } from "../../src/ui/zapis";
import { krokWKrok, type Krok } from "./krokWKrok";
import { symuluj, haszPrzebiegu, haszWProcesie, type Migawka } from "../latka167/symulacja";
import { rolaOsobySwiata, wszyscyLudzieSwiata } from "../../src/engine/ludzieSwiata";
import type { StanGry, Wynik, Zawodnik } from "../../src/engine/types";
import { dalejDzienZawodnika, decyzjaTrenera, meczNaZywoDnia } from "../../src/engine/karieraZawodnika"; // 16, 20
import { startMeczuZawodnika, zakonczMeczZawodnika } from "../../src/engine/karieraZawodnika/mecz";
import { dograjDoKonca, decydujeGracz, przerwa, mowaTreneraAI, mowaWPrzerwie, paraMojegoMeczu } from "../../src/engine/meczNaZywo";
import { wiadomosciZawodnika } from "../../src/engine/skrzynka";
import { OSIAGNIECIA_ZAWODNIKA } from "../../src/engine/osiagniecia";
import { planujSparingiTreneraAI } from "../../src/engine/okres";
import { meczPucharuGracza } from "../../src/engine/puchar";
import { zdarzeniaKalendarza } from "../../src/ui/kalendarzZdarzenia";
import { kartaDnia } from "../../src/ui/perspektywaKalendarza";
import { ustawDruzyneAZ, kontrolaDruzynyAZ } from "../../src/engine/generatorTaktyki"; // 22. łatka 1.13
import { dalejDzien } from "../../src/engine/dzien"; // 23. łatka 1.14
import { skanujTwarz, modelPunktow, punktyModelu, MORFY_SKANU } from "../../src/engine/skanerTwarzy"; // 28. łatka 1.17.1
import { opcjeSkanu } from "../../src/ui/skaner/adapter";
import { skanerDostepny } from "../../src/ui/skaner/dostepnosc";
import { wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";

const GRA = path.resolve(__dirname, "../..");
const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SCIEZKA = arg("sciezka", "krakow-i");
const SEZONY_ARG = argv.includes("--sezony") ? Math.max(1, +arg("sezony", "5")) : null;
/** --tylko 17 | 1,17 | 9-19 — wybrane sekcje (domyślnie wszystkie). */
const TYLKO = (() => { const t = arg("tylko", ""); if (!t) return null; const out = new Set<number>(); for (const c of t.split(",")) { const [a, b] = c.split("-").map((x) => +x.trim()); for (let i = a; i <= (b || a); i++) out.add(i); } return out; })();
const bledy: string[] = []; const uwagi: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

const pliki = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pliki(path.join(d, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
const KZ = [...pliki(path.join(GRA, "src/engine/karieraZawodnika")), ...pliki(path.join(GRA, "src/ui/zawodnik"))];
const importy = (f: string) => [...fs.readFileSync(f, "utf8").matchAll(/from\s+"([^"]+)"/g)].map((x) => x[1]);
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const imp = (rel: string, mod: RegExp) => importy(path.join(GRA, rel)).some((i) => mod.test(i));
let _m: StanGry | null = null;
/** Świat menedżera z ziarnem 4242 (sekcje 1–2). */
const swiatMenedzera = () => { if (!_m) { ustawZiarno(4242); _m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!); } return _m; };
let _z: StanGry | null = null;
/** Ten sam świat (ziarno 4242) w kreatorze kariery zawodnika (sekcje 1 i 13). */
const swiatZawodnika = () => { if (!_z) { ustawZiarno(4242); _z = swiatDlaKreatora(SCIEZKA); } return _z; };
/** Graf importów od kodu kariery zawodnika (+ dalejDzien i App.tsx) — pliki osiągalne z kariery zawodnika (sekcje 5 i 13). */
let _osiagalne: Set<string> | null = null;
function grafOsiagalnych(): Set<string> {
  if (_osiagalne) return _osiagalne;
  const rozwiaz = (od: string, imp: string): string | null => {
    if (!imp.startsWith(".")) return null;
    const b = path.resolve(path.dirname(od), imp);
    for (const k of [b, b + ".ts", b + ".tsx", path.join(b, "index.ts"), path.join(b, "index.tsx")]) if (fs.existsSync(k) && fs.statSync(k).isFile()) return k;
    return null;
  };
  const osiagalne = new Set<string>(); const kolejka = [...KZ, path.join(GRA, "src/engine/dzien.ts"), path.join(GRA, "App.tsx")].filter((f) => fs.existsSync(f));
  while (kolejka.length) { const f = kolejka.pop()!; if (osiagalne.has(f)) continue; osiagalne.add(f); const t = fs.readFileSync(f, "utf8"); for (const mm of t.matchAll(/(?:from|import\()\s*"([^"]+)"/g)) { const r = rozwiaz(f, mm[1]); if (r && !osiagalne.has(r)) kolejka.push(r); } }
  return (_osiagalne = osiagalne);
}

/** Plik(i) z `ścieżki` wiersza docs/PARYTET_TRYBOW.md (sekcje 5 i 15). */
const wszystkie = [...pliki(path.join(GRA, "src")), ...(fs.existsSync(path.join(GRA, "App.tsx")) ? [path.join(GRA, "App.tsx")] : [])];
const znajdz = (ref: string): string[] => {
  let r = ref.split(":")[0].trim().replace(/\/$/, "");
  if (/^\w+\.\w+$/.test(r) && !/\.(ts|tsx)$/.test(r)) r = r.split(".")[0]; // „modul.funkcja”
  if (!/\.(ts|tsx)$/.test(r) && !/\/$/.test(ref.split(":")[0]) && !r.includes("/") && !/^[a-z][\w]+$/i.test(r)) return [];
  return wszystkie.filter((f) => { const rel = path.relative(path.join(GRA, "src"), f).replace(/\\/g, "/"); return rel === r || rel.endsWith("/" + r) || rel.startsWith(r + "/") || rel.includes("/" + r + "/") || (/\.(ts|tsx)$/.test(r) ? false : rel.endsWith("/" + r + ".ts") || rel.endsWith("/" + r + ".tsx")); });
};

/** 1. Ten sam świat. */
function sekcjaSwiat() {
  console.log("1. Ten sam świat w obu trybach");
  const m = swiatMenedzera(); const z = swiatZawodnika();
  ok(r6(m.ligi.map((l) => [l.nazwa, l.poziom, l.kluby])) === r6(z.ligi.map((l) => [l.nazwa, l.poziom, l.kluby])), `ligi i kluby identyczne (${m.ligi.length} lig)`);
  const ids = Object.keys(m.zawodnicy).sort();
  ok(r6(ids) === r6(Object.keys(z.zawodnicy).sort()), `zawodnicy identyczni (${ids.length})`);
  ok(ids.every((id) => m.zawodnicy[id].dna === z.zawodnicy[id].dna && m.zawodnicy[id].umiej === z.zawodnicy[id].umiej), "DNA i umiejętności zawodników identyczne");
  const probka = ids.filter((_, i) => i % Math.max(1, Math.floor(ids.length / 40)) === 0).slice(0, 40);
  const twarz = (s: typeof m, id: string, wiek: number) => { const x = s.zawodnicy[id]; return parametryTwarzy({ dna: x.dna!, seed: x.imie + x.nazwisko, wiek, kraj: x.kraj, rola: "zawodnik" }); };
  ok(probka.every((id) => r6(twarz(m, id, 24)) === r6(twarz(z, id, 24))), `twarze identyczne (${probka.length} osób)`);
  ok(probka.every((id) => [20, 35, 50, 70].every((w) => r6(starzenieTwarzy(m.zawodnicy[id].dna!, w)) === r6(starzenieTwarzy(z.zawodnicy[id].dna!, w)) && r6(starzenieCiala(m.zawodnicy[id].dna!, w)) === r6(starzenieCiala(z.zawodnicy[id].dna!, w)))), "starzenie twarzy i ciała identyczne (20/35/50/70 l.)");
  const kl = Object.keys(m.kluby).slice(0, 25);
  ok(kl.every((k) => r6(kity(m.kluby[k])) === r6(kity(z.kluby[k]))), `stroje klubów identyczne (${kl.length} klubów)`);
  ok(r6(Object.keys(m.kluby).map((k) => [m.kluby[k].trenerDna ?? null, m.kluby[k].nazwa])) === r6(Object.keys(z.kluby).map((k) => [z.kluby[k].trenerDna ?? null, z.kluby[k].nazwa])), "trenerzy AI (DNA) identyczni");
}

/** 2. Rejestry wspólne (wygląd z edytora, historia). */
function sekcjaRejestry() {
  console.log("2. Wygląd z edytora i historia osób — jeden mechanizm");
  const m = swiatMenedzera(); const ids = Object.keys(m.zawodnicy).sort();
  const dna = m.zawodnicy[ids[0]].dna!;
  const bez = r6(parametryTwarzy({ dna, seed: "x", wiek: 40 }));
  ustawWygladOsoby(dna, { wersja: 1, v: { siwienieOd: 25, lysienie: 1, lysienieOd: 20, m_nos_garb: 0.8, getry: 2 } });
  const zW = r6(parametryTwarzy({ dna, seed: "x", wiek: 40 }));
  ok(bez !== zW && starzenieTwarzy(dna, 40).geny.startSiwienia === 25 && profilWygladu(dna).zwyczaje.getry === 1, "wygląd z edytora zmienia twarz, geny starzenia i zwyczaje tej osoby (wspólne funkcje)");
  ustawWygladOsoby(dna, null);
  ok(r6(parametryTwarzy({ dna, seed: "x", wiek: 40 })) === bez, "usunięcie wyglądu przywraca twarz z DNA");
  ustawHistorieOsoby(dna, { stres: 0.9 });
  ok(starzenieTwarzy(dna, 50, { stres: 0.9 }).siwizna >= starzenieTwarzy(dna, 50).siwizna, "stres (historia) przyspiesza siwienie — ten sam generator");
  ustawHistorieOsoby(dna, { stres: 0 });
}

/** 3. Statyczna kontrola importów. */
function sekcjaImporty() {
  console.log("3. Importy kariery zawodnika");
  const wszystkieImp = new Set(KZ.flatMap(importy).map((i) => i.replace(/^(\.\.\/)+/, "")));
  for (const mod of ["dzien", "sezon", "swiat", "dna", "generatorStarzenia", "mecz", "atrybuty", "umiejetnosci", "statystykiLigowe/odczyt", "ligaJuniorow", "juniorzy", "wygladOsoby", "three/twarzParametry", "zapis", "szatnia", "szatnia/decyzja"])
    ok([...wszystkieImp].some((i) => i === mod || i.endsWith("/" + mod) || i.endsWith(mod) || (mod === "zapis" && i === "ds/zapisKariery")), `kariera zawodnika importuje wspólny moduł „${mod}”${mod === "zapis" ? " (2.1.9: przez wspólny pasek zapisu ds/zapisKariery)" : ""}`);

}

/** 4. Heurystyka duplikatów. */
function sekcjaDuplikaty() {
  console.log("4. Heurystyka zdublowanej logiki");
  const ZAKAZANE = /function\s+(starzenie\w*|geny\w*|siwizna\w*|norwood\w*|haszDna|losDna|noweDna|dnaOsoby|zapewnijDna|profilWygladu|parametryTwarzy|naszywk\w*|kity|strojOsoby\w*|pogoda\w*|ubior\w*|nadajUraz|losujUraz|nowaGra|nowySezon|dalejDzien)\s*\(/g;
  for (const f of KZ) { const t = fs.readFileSync(f, "utf8"); const x = [...t.matchAll(ZAKAZANE)].map((y) => y[1]); ok(!x.length, `${path.relative(GRA, f)}: bez własnych kopii funkcji wspólnych${x.length ? ` (${x.join(", ")})` : ""}`); }
  // identyczne ciała funkcji (po normalizacji) w KZ i w reszcie silnika
  const cialo = (src: string) => { const o: [string, string][] = []; for (const mm of src.matchAll(/function\s+(\w+)\s*\([^)]*\)[^{]*\{/g)) { let d = 0, i = mm.index! + mm[0].length - 1; const st = i; for (; i < src.length; i++) { if (src[i] === "{") d++; else if (src[i] === "}" && --d === 0) break; } const b = src.slice(st, i + 1).replace(/\s+/g, "").replace(/\/\/[^\n]*/g, ""); if (b.length > 120) o.push([mm[1], b]); } return o; };
  const wspolne = new Map<string, string>();
  for (const f of pliki(path.join(GRA, "src/engine")).filter((f) => !f.includes("/karieraZawodnika/"))) for (const [n, b] of cialo(fs.readFileSync(f, "utf8"))) wspolne.set(b, `${path.relative(GRA, f)}:${n}`);
  const kopie = KZ.flatMap((f) => cialo(fs.readFileSync(f, "utf8")).filter(([, b]) => wspolne.has(b)).map(([n, b]) => `${path.relative(GRA, f)}:${n} = ${wspolne.get(b)}`));
  ok(!kopie.length, `brak funkcji o identycznym ciele jak we wspólnym silniku${kopie.length ? `: ${kopie.join("; ")}` : ""}`);
  // starzenie: KZ nie liczy siwizny/zmarszczek sama — tylko przez generatorStarzenia
  const wlasneStarzenie = KZ.filter((f) => /siwizn|zmarszcz|norwood|lysien/i.test(fs.readFileSync(f, "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/"[^"\n]*"|`[^`]*`/g, "")) && !/generatorStarzenia|wygladSchemat|EdytorWygladu/.test(f));
  ok(!wlasneStarzenie.length, `starzenie tylko we wspólnym generatorze${wlasneStarzenie.length ? ` (podejrzane: ${wlasneStarzenie.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);
}

/** 5. Wiersze „działa” z PARYTET_TRYBOW.md. */
function sekcjaParytetDoc() {
  console.log("5. Wiersze „działa” w docs/PARYTET_TRYBOW.md");
  const doc = fs.readFileSync(path.join(GRA, "docs/PARYTET_TRYBOW.md"), "utf8");
  // graf importów od kodu kariery zawodnika (+ dalejDzien — świat liczy się w tle)
  const osiagalne = grafOsiagalnych();
  let wierszy = 0, sprawdzone = 0;
  for (const linia of doc.split("\n")) {
    if (!linia.startsWith("|")) continue;
    const kol = linia.split("|").map((x) => x.trim());
    const stan = kol[3] ?? "";
    if (!/^działa/.test(stan)) continue;
    wierszy++;
    const refs = [...kol[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]).filter((x) => /[a-z]/i.test(x) && !/\s/.test(x.split(":")[0]));
    const pl = refs.flatMap(znajdz);
    if (!pl.length) { uwagi.push(`wiersz bez wskazanego pliku: ${kol[1].slice(0, 70)}`); continue; }
    sprawdzone++;
    ok(pl.some((f) => osiagalne.has(f)), `„${kol[1].replace(/\s*\(.*$/, "").slice(0, 60)}” — moduł osiągalny z kariery zawodnika`);
  }
  console.log(`   wierszy „działa”: ${wierszy}, z plikiem do sprawdzenia: ${sprawdzone}`);
  for (const u of uwagi) console.log(`   ⚠ ${u}`);
}

/** 6. Kreatory zawodnika i klubu — wspólne. */
function sekcjaKreatory() {
  console.log("6. Kreator zawodnika i kreator klubu — jeden komponent, jeden moduł");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /^\.\/KreatorWygladu$/) && imp("src/ui/EdytorZawodnika.tsx", /^\.\/zawodnik\/KreatorWygladu$/), "kreator wyglądu zawodnika: ten sam komponent (ui/zawodnik/KreatorWygladu) w karierze zawodnika i w kreatorze/edytorze menedżera");
  ok(imp("src/engine/karieraZawodnika/kreator.ts", /tworzenieZawodnika$/) && imp("src/ui/EdytorZawodnika.tsx", /tworzenieZawodnika$/), "zapis i walidacja wyglądu: ten sam moduł silnika (engine/tworzenieZawodnika) w obu trybach");
  ok(["src/ui/Sklad.tsx", "src/ui/ProfilZawodnika.tsx"].every((f) => imp(f, /^\.\/EdytorZawodnika$/)), "„Stwórz zawodnika” (skład) i edycja z profilu menedżera otwierają ten sam kreator");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /^\.\.\/KreatorKlubu$/) && imp("src/ui/NowaGra.tsx", /^\.\/KreatorKlubu$/), "kreator klubu: ten sam komponent (ui/KreatorKlubu) w karierze menedżera i w ścieżce „Zacznij w swoim klubie”");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /engine\/wlasnyKlub$/) && imp("src/ui/NowaGra.tsx", /engine\/wlasnyKlub$/), "tworzenie klubu: ten sam moduł silnika (engine/wlasnyKlub: stworzWlasnyKlub) w obu trybach");
  ok(!KZ.some((f) => /function\s+(stworz\w*Klub|nowyZawodnik|nadajWyglad|propozycjeTwarzy|walidujWyglad)\s*\(/.test(czytaj(path.relative(GRA, f)))), "brak kopii funkcji kreatorów w kodzie kariery zawodnika");
  {
    const W = { wersja: 1 as const, v: { m_nos_garb: 0.6, fryzura: 5, kolorWlosow: 3, zarost: 2, tatuaze: 2, waga: 81, siwienieOd: 31 } };
    ustawZiarno(5151); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
    ustawZiarno(5151); const b = swiatDlaKreatora(SCIEZKA);
    const ziarnoT = "Jan|Kowalski|01.03.2007|1";
    const ta = propozycjeTwarzy(a, 6, ziarnoT), tb = propozycjeTwarzy(b, 6, ziarnoT);
    ok(r6(ta) === r6(tb), "propozycje twarzy identyczne w obu trybach (to samo ziarno)");
    const zm = nowyZawodnik(a, 9, "NAP", { wiek: 19 });
    nadajWyglad(a, zm, { dna: ta[0], wyglad: W, noga: "lewa", bramkarz: false });
    const klA = klubyStartowe(b, "amator")[0];
    const wiekOk = `01.03.${b.sezon - 19}`;
    stworzKariereZawodnika(b, { imie: "Jan", nazwisko: "Kowalski", dataUr: wiekOk, pozS: "NAP", noga: "lewa", wzrost: 180, start: "amator", klubId: klA.klubId, dna: tb[0], wyglad: W });
    const zk = b.zawodnicy[b.karieraZawodnika!.zawodnikId];
    ok(zm.dna === zk.dna && r6(zm.wyglad) === r6(zk.wyglad) && zm.waga === zk.waga, `identyczne wejście → identyczne DNA (${zk.dna}) i wygląd w obu trybach`);
    ok(r6(parametryTwarzy({ dna: zm.dna!, seed: "p", wiek: 30 })) === r6(parametryTwarzy({ dna: zk.dna!, seed: "p", wiek: 30 })), "ta sama twarz (parametry 3D) zawodnika z obu kreatorów");
    ustawWygladOsoby(zk.dna, null);
  }
  {
    ustawZiarno(6262); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
    ustawZiarno(6262); const b = swiatDlaKreatora(SCIEZKA);
    const L = a.ligi[a.ligi.length - 1];
    const o: OpcjeKlubu = { nazwa: "KS Parytet", skrot: "PAR", miasto: "Wieliczka", rokZalozenia: 2026, barwy: ["#c8102e", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni",
      zastepujeId: L.kluby[0], dolacz: trybDolaczenia(a, a.ligi.indexOf(L)) === "dopisanie", herbProjekt: { kolo: true, wzor: "pas", mono: "P" }, tozsamosc: { przydomek: "Parytetowcy" }, akademia: 2, murawa: "naturalna", oswietlenie: true,
      strojeBramkarskie: [{ baza: "#c6ff00", dodatek: "#111111", wzor: "jednolity" }, { baza: "#111111", dodatek: "#f1c40f", wzor: "rekaw" }] };
    ustawZiarno(7373); const ia = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(o)));
    ustawZiarno(7373); const ib = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(o)));
    ok(ia === ib && r6(a.kluby[ia]) === r6(b.kluby[ib]), `identyczne wejście → identyczne dane klubu (herb, barwy, stroje bramkarskie, stadion, liga, budżet) — ${a.kluby[ia].nazwa}`);
    ok(r6(a.kluby[ia].zawodnicy.map((id) => [a.zawodnicy[id].dna, a.zawodnicy[id].umiej])) === r6(b.kluby[ib].zawodnicy.map((id) => [b.zawodnicy[id].dna, b.zawodnicy[id].umiej])), `identyczna kadra startowa nowego klubu (${a.kluby[ia].zawodnicy.length} zawodników)`);
    ok(r6(kity(a.kluby[ia])) === r6(kity(b.kluby[ib])), "identyczne komplety strojów nowego klubu");
    ok(klubyStartowe(b, "amator").some((x) => x.klubId === ib), "kariera zawodnika może zacząć w założonym klubie (lista klubów startowych)");
  }
}

/** 7. Zakładka „Świat” i wspólne klocki profilu. */
function sekcjaSwiatZawodnika() {
  console.log("7. Zakładka „Świat” (ekrany menedżera tylko do odczytu) i klocki profilu");
  {
    const SW = "src/ui/zawodnik/SwiatZawodnika.tsx", src = czytaj(SW), wiecej = importy(path.join(GRA, "src/ui/Wiecej.tsx"));
    const ekrany = ["PrzegladLig", "PucharEkran", "Encyklopedia", "AutorzyZdjec", "Akademia", "WidokKlubu", "Stroje", "ZdjecieDruzyny", "AlbumKart", "SerwisKraj", "ZywySwiat", "SprawyZwiazkowe", "WydzialGier", "WydzialDyscypliny", "Reprezentacja", "ZapiszGre", "Odtwarzacz", "dzwiek/UstawieniaDzwieku"];
    // 2.1.9: „Więcej” menedżera dostaje okno ZapiszGre przez wspólny pasek zapisu (ds/zapisKariery)
    const brak = ekrany.filter((e) => !imp(SW, new RegExp(`^\\.\\./${e}$`)) || !wiecej.some((i) => i === `./${e}` || (e === "ZapiszGre" && i === "./ds/zapisKariery" && imp("src/ui/ds/zapisKariery.tsx", /^\.\.\/ZapiszGre$/))));
    ok(!brak.length, `„Świat” importuje te same ekrany co hub „Więcej” menedżera (${ekrany.length})${brak.length ? `; brak: ${brak.join(", ")}` : ""}`);
    ok(/import\("\.\.\/reprezentacje\/EkranReprezentacji"\)/.test(src) && /import\("\.\.\/przepisy\/PrzepisyPzpn"\)/.test(src), "reprezentacje i przepisy: te same leniwe ekrany co w menedżerze");
    const naZywo = [...src.matchAll(/<(\w+)\s+s=\{s\}/g)].map((m) => m[1]).filter((n) => n !== "ZapiszGre");
    ok(!naZywo.length, `ekrany klubu i rozgrywek dostają kopię stanu (tylko odczyt)${naZywo.length ? `; na żywym stanie: ${naZywo.join(", ")}` : ""}`);
    ok(/structuredClone\(s\)/.test(src) && /tylko do odczytu/.test(src), "kopia stanu (structuredClone) i baner „tylko do odczytu”");
    ok(!/function\s+(PrzegladLig|PucharEkran|Encyklopedia|Akademia|Stroje|AlbumKart|SerwisKraj)\s*\(/.test(src), "brak kopii ekranów menedżera w zakładce „Świat”");
    const KZE = "src/ui/zawodnik/KarieraZawodnika.tsx";
    ok(["KartaKolekcjonerska", "SprzetZawodnika", "HistoriaKariery", "WykresyZawodnika"].every((e) => imp(KZE, new RegExp(`^\\.\\./${e}$`))) && imp(KZE, /^\.\/SwiatZawodnika$/), "profil zawodnika: wspólna karta kolekcjonerska, sprzęt, historia kariery i pierścień OVR; zakładka „Świat” podpięta");
    ustawZiarno(8484); const b = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(b, "amator")[0];
    stworzKariereZawodnika(b, { imie: "Piotr", nazwisko: "Chroniony", dataUr: `01.03.${b.sezon - 20}`, pozS: "SO", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(b, 1, "ch")[0] });
    ok(chronieniZawodnicy(b).has(b.karieraZawodnika!.zawodnikId), "zawodnik gracza chroniony przed ruchami kadrowymi świata (sprzedaż, wypożyczenie, rozwiązanie, emigracja — decyduje gracz, 2.0.2)");
  }
}

/** 8. Kreator klubu = lustro kreatora zawodnika. */
function sekcjaKreatorKlubu() {
  console.log("8. Kreator klubu — lustro kreatora zawodnika (rama, dane, strażnik, zapis)");
  {
    ok(imp("src/ui/zawodnik/EdytorWygladu.tsx", /kreator\/Ramka$/) && imp("src/ui/klub/EdytorKlubu.tsx", /kreator\/Ramka$/), "wspólna rama kreatorów (ui/kreator/Ramka) w edytorze wyglądu zawodnika i w edytorze klubu");
    ok(imp("src/ui/zawodnik/KreatorWygladu.tsx", /kreator\/Ramka$/) && imp("src/ui/klub/KreatorHerbu.tsx", /kreator\/Ramka$/), "siatka propozycji: te same klocki dla twarzy i herbów");
    ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /kreator\/Ramka$/) && imp("src/ui/KreatorKlubu.tsx", /kreator\/Ramka$/), "pasek kroków i lista błędów: te same klocki w obu kreatorach");
    ok(imp("src/ui/KreatorKlubu.tsx", /engine\/tworzenieKlubu$/) && imp("src/engine/wlasnyKlub.ts", /tworzenieKlubu$/), "projekt, strażnik i wpływ klubu: jeden moduł silnika (engine/tworzenieKlubu)");
    const Ram = czytaj("src/ui/kreator/Ramka.tsx");
    ok(["Suwak", "Wybor", "SekcjePol", "PanelPodgladu", "PasekGotowych", "useHistoria", "SiatkaPropozycji", "KartaWplywu", "ListaBledow", "PasekKrokow"].every((n) => new RegExp(`export (function|const) ${n}\\b`).test(Ram)), "rama eksportuje suwaki, wybory, sekcje, panel podglądu z osią czasu, gotowe + cofnij, propozycje, kartę wpływu, błędy, kroki");
    ok(!/function\s+(Suwak|Wybor)\s*\(/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx") + czytaj("src/ui/klub/EdytorKlubu.tsx")), "brak lokalnych kopii suwaka i wyboru w edytorach");

    ustawZiarno(9191); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
    ustawZiarno(9191); const b = swiatDlaKreatora(SCIEZKA);
    const L = a.ligi[a.ligi.length - 1], Lb = b.ligi[b.ligi.length - 1];
    const ha = propozycjeHerbow(a, 6, `${L.nazwa}|${a.sezon}`, L.poziom, L.kluby), hb = propozycjeHerbow(b, 6, `${Lb.nazwa}|${b.sezon}`, Lb.poziom, Lb.kluby);
    ok(ha.length === 6 && r6(ha) === r6(hb) && new Set(ha).size === 6, "propozycje herbów (DNA klubu) identyczne w obu trybach i unikalne");
    const zajete = new Set(L.kluby.map((id) => a.kluby[id]).map((k) => `${k.barwyWlasne?.join("") ?? ""}|${k.herbProjekt?.wzor ?? ""}`));
    const proj = ha.map((d) => { const x = projektKlubu({ nazwa: "X", skrot: "", miasto: "Y", rokZalozenia: 2000, zastepujeId: L.kluby[0] }, d, {}, L.poziom); return `${x.barwy.join("")}|${x.herbProjekt?.wzor}`; });
    ok(proj.every((k) => !zajete.has(k)) && new Set(proj).size === proj.length, "propozycje herbów nie powtarzają herbu + barw klubów ligi ani siebie nawzajem");
    const dane: DaneKlubu = { nazwa: "KS Lustro Wieliczka", skrot: "LUS", miasto: "Wieliczka", rokZalozenia: 1946, mono: "L", przydomek: "Lustrzani", motto: "Jeden silnik", grupaKibicow: "Ultras Lustro", stadion: "Stadion Lustrzany",
      zastepujeId: L.kluby[0], dolacz: trybDolaczenia(a, a.ligi.indexOf(L)) === "dopisanie", rywale: L.kluby.slice(0, 30), historia: "Test parytetu." };
    let v = { ...wartosciBazoweKlubu(ha[1], L.poziom, dane.rywale!.length), ...ARCHETYPY[3].v, brTryb: 1, gwiazdy: 2, symbol: 3, domWzor: 4, rywal: 2 };
    v = gotoweUstawienieKlubu("barwy", ha[1], v, 3, L.poziom);
    const oa = projektKlubu(dane, ha[1], v, L.poziom), ob = projektKlubu({ ...dane, zastepujeId: Lb.kluby[0], rywale: Lb.kluby.slice(0, 30) }, hb[1], { ...v }, Lb.poziom);
    ok(r6(oa) === r6(ob), "identyczne wejście → identyczny projekt klubu (OpcjeKlubu: herb, barwy, 3 stroje, GK, stadion, tożsamość, zarząd, DNA)");
    ok(oa.strojePola?.length === 3 && oa.strojeBramkarskie?.length === 3 && oa.herbProjekt?.gwiazdy === 2 && !!oa.herbProjekt?.symbol && oa.tozsamosc?.rywal === dane.rywale![2], "projekt zawiera 3 komplety pola, 3 bramkarskie, godło, gwiazdki i rywala z kreatora");
    ok(walidujKlub(a, oa).length === 0, `strażnik przepuszcza poprawny klub${walidujKlub(a, oa).length ? `: ${walidujKlub(a, oa).join(" | ")}` : ""}`);
    ok(r6(etapKlubu(oa, L.poziom, 30)) === r6(etapKlubu(ob, Lb.poziom, 30)) && r6(wplywKlubu(oa, L.poziom)) === r6(wplywKlubu(ob, Lb.poziom)), "oś czasu (etap +30 l.) i wpływ na grę identyczne w obu trybach");
    ustawZiarno(7474); const ra = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(oa)));
    ustawZiarno(7474); const rb = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(ob)));
    const sortuj = (x: unknown): unknown => (Array.isArray(x) ? x.map(sortuj) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortuj((x as Record<string, unknown>)[k])])) : x);
    const bez = (k: unknown) => r6(sortuj({ ...(k as object), zawodnicy: undefined }));
    if (bez(a.kluby[ra]) !== bez(b.kluby[rb])) { const x = a.kluby[ra] as unknown as Record<string, unknown>, y = b.kluby[rb] as unknown as Record<string, unknown>; console.log("   różnice:", Object.keys(x).filter((k) => r6(x[k]) !== r6(y[k])).map((k) => `${k}: ${r6(x[k]).slice(0, 80)} / ${r6(y[k]).slice(0, 80)}`)); }
    ok(ra === rb && bez(a.kluby[ra]) === bez(b.kluby[rb]), `identyczny klub w świecie menedżera i zawodnika (${a.kluby[ra].nazwa})`);
    const ka = a.kluby[ra];
    ok(r6(ka.projektKlubu) === r6({ dna: ha[1], v }) && r6(ka.strojePola) === r6(oa.strojePola), "klub przechowuje DNA i wartości kreatora (projektKlubu) oraz stroje pola — jak zawodnik DNA i wygląd");
    ok(r6(kity(ka).pole.slice(0, 3).map((x) => [x.baza, x.dodatek, x.wzor])) === r6(oa.strojePola!.map((x) => [x.baza, x.dodatek, x.wzor])), "stroje z kreatora trafiają do meczu (strojeDane.kity)");
    // strażnik unikalności
    const zle = (zm: Partial<OpcjeKlubu>) => walidujKlub(b, { ...ob, ...zm });
    const istn = b.kluby[Lb.kluby[3]];
    ok(zle({ nazwa: istn.nazwa }).some((x) => /już istnieje/.test(x)), `strażnik: nazwa istniejącego klubu (${istn.nazwa}) odrzucona`);
    ok(zle({ nazwa: "KS Legia Wieliczka" }).some((x) => /markę/.test(x)) && zle({ nazwa: "Nike Team" }).some((x) => /markę/.test(x)), "strażnik: prawdziwe kluby i marki (Legia, Nike) odrzucone");
    ok(zle({ skrot: (istn.skrot ?? istn.nazwa.slice(0, 3)).toUpperCase() }).some((x) => /Skrót/.test(x)) || !istn.skrot, "strażnik: skrót zajęty w lidze odrzucony");
    { // inny klub ligi z własnym herbem i barwami (tymczasowo) — nowy klub nie może go przypominać
      const wz = b.kluby[Lb.kluby.find((id) => id !== ob.zastepujeId && id !== rb)!]; const [hp, bw] = [wz.herbProjekt, wz.barwyWlasne];
      wz.herbProjekt = { kolo: !!ob.herbProjekt?.kolo, wzor: ob.herbProjekt?.wzor ?? "pas" }; wz.barwyWlasne = [...ob.barwy] as [string, string];
      ok(zle({}).some((x) => /przypominają/.test(x)), `strażnik: herb i barwy jak ${wz.nazwa} (ta sama liga) odrzucone`);
      wz.herbProjekt = hp; wz.barwyWlasne = bw;
    }
    ok(zle({ barwy: ["#c8102e", "#c00f2a"] }).some((x) => /zlewają/.test(x)), "strażnik: niekontrastowe barwy odrzucone");
    ok(zle({ rokZalozenia: 1700 }).some((x) => /Rok/.test(x)), "strażnik: rok założenia spoza 1880–sezon odrzucony");
    // zapis i wczytanie (ten sam format w obu trybach — ui/zapis)
    const nazwa = ka.nazwa; const t = JSON.stringify(a); delete STROJE_KLUBOW[nazwa];
    const w = przygotujZTekstu(t); const kw = w.kluby[ra];
    ok(r6(kw.projektKlubu) === r6(ka.projektKlubu) && r6(kw.strojePola) === r6(ka.strojePola) && r6(kw.herbProjekt) === r6(ka.herbProjekt) && r6(kw.strojeBramkarskie) === r6(ka.strojeBramkarskie), "zapis → wczytanie: projekt, herb, stroje pola i bramkarskie zachowane (menedżer)");
    ok(r6(kity(kw).pole.slice(0, 3).map((x) => [x.baza, x.dodatek])) === r6(oa.strojePola!.map((x) => [x.baza, x.dodatek])), "po wczytaniu stroje z kreatora wracają do rejestru (mecz, podgląd)");
    const tb = JSON.stringify(b); const wb = przygotujZTekstu(tb);
    if (bez(wb.kluby[rb]) !== bez(kw)) { const x = wb.kluby[rb] as unknown as Record<string, unknown>, y = kw as unknown as Record<string, unknown>; console.log("   różnice:", Object.keys({ ...x, ...y }).filter((k) => r6(x[k]) !== r6(y[k])).map((k) => `${k}: ${r6(x[k])?.slice(0, 80)} / ${r6(y[k])?.slice(0, 80)}`)); }
    ok(bez(wb.kluby[rb]) === bez(kw), "zapis → wczytanie w karierze zawodnika daje ten sam klub co w menedżerze");
  }
}
// ——— 9. kontrakty i transfery (2.0.2) — jeden moduł engine/kontrakty ———
function sekcjaKontrakty() {
  console.log("9. Kontrakty i transfery — wspólny moduł engine/kontrakty");
  {
    ok(imp("src/engine/karieraZawodnika/rynek.ts", /kontrakty$/) && imp("src/ui/zawodnik/KontraktZawodnika.tsx", /engine\/kontrakty$/), "kariera zawodnika: oferty, negocjacje, agent, portfel, spory z engine/kontrakty");
    ok(imp("src/engine/transfery.ts", /kontrakty\/warunki$/) && imp("src/engine/transfery.ts", /kontrakty\/przepisy$/), "negocjacje menedżera: ta sama ocena warunków (kontrakty/warunki) i walidacja umów (kontrakty/przepisy)");
    ok(imp("src/engine/wydzialGier.ts", /kontrakty\/spory$/), "izba sporów w wydziale gier menedżera = kontrakty/spory");
    ok(imp("src/engine/rynekTransferowy/sezonowe.ts", /kontrakty\/przepisy$/), "wyjazd za granicę (rekompensata FIFA + solidarność) = kontrakty/przepisy: rozliczenieSzkoleniowe");
    ok(imp("src/engine/szatnia/prosby.ts", /kontrakty\/rozmowy$/), "prośby o transfer i kontrakt (szatnia) — wspólne dla obu trybów");
    ok(imp("src/engine/dzien.ts", /^\.\/kontrakty$/) && imp("src/engine/sezon.ts", /^\.\/kontrakty$/), "dzień i przełom sezonu świata wołają moduł kontraktów (oba tryby)");
    ok(imp("src/ui/zawodnik/KontraktZawodnika.tsx", /^\.\.\/GieldaPlotek$/) && imp("src/ui/zawodnik/KontraktZawodnika.tsx", /^\.\.\/Prezentacja$/), "giełda plotek i prezentacja po transferze — te same komponenty co u menedżera");
    const kz = KZ.filter((f) => /function\s+(walidujWarunki|ocenaWarunkow|ekwiwalent\w*|rekompensata\w*|wkladSolidarnosciowy|zgodaNaZmiane|kwotaAI|wykonajTransferAI|wypozyczDoKlubu)\s*\(/.test(fs.readFileSync(f, "utf8")));
    ok(!kz.length, `brak kopii reguł transferowych w kodzie kariery zawodnika${kz.length ? ` (${kz.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);
    const kt = pliki(path.join(GRA, "src/engine/kontrakty"));
    ok(!kt.some((f) => /karieraZawodnika/.test(importy(f).join(" "))), "engine/kontrakty nie zależy od trybu gry (bez importów karieraZawodnika)");
  }
}

// ——— 10. mecz z oczu zawodnika (2.0.3) — decyzje, nota i kamera: te same funkcje w obu trybach ———
function sekcjaMeczZawodnika() {
  console.log("10. Mecz z oczu zawodnika — jeden silnik decyzji, noty i kamery (kariera zawodnika i „śledź zawodnika” menedżera)");
  {
    const czyt = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
    ok(imp("src/engine/meczNaZywo.ts", /silnikSymulacja\/decyzje$/), "meczNaZywo rozlicza decyzje regułami silnikSymulacja/decyzje (szanse, karne, nota, minuty)");
    ok(imp("src/engine/karieraZawodnika/mecz.ts", /^\.\.\/meczNaZywo$/) && !/function\s+(krokMinuty|akcjaOczu|szansaDecyzji|notaNaZywo|zapiszGol|dajKartke)\s*\(/.test(czyt("src/engine/karieraZawodnika/mecz.ts")), "kariera zawodnika: mecz z meczNaZywo (bez kopii logiki meczu, decyzji i noty)");
    ok(imp("src/ui/MeczNaZywo.tsx", /engine\/meczNaZywo$/) && /<MeczNaZywo[^>]*zawodnikId=/.test(czyt("src/ui/zawodnik/KarieraZawodnika.tsx")), "ten sam ekran MeczNaZywo w obu trybach (kariera zawodnika: zawodnikId)");
    ok(/Śledź zawodnika/.test(czyt("src/ui/MeczNaZywo.tsx")) && /sledzZawodnika\(m, id, kz \? "zawodnik" : "menedzer"/.test(czyt("src/ui/MeczNaZywo.tsx")), "menedżer: „👁 Śledź zawodnika” — ta sama funkcja sledzZawodnika (tryb tylko jako etykieta)");
    ok(imp("src/ui/mecz/PanelOczu.tsx", /silnikSymulacja\/decyzje$/), "panel oczu (HUD noty, decyzje) czyta szanse i notę z silnika — oba tryby");
    ok(/sledz\?: string \| null/.test(czyt("src/ui/three/Mecz3D.tsx")) && imp("src/ui/three/Mecz3D.tsx", /ruch3d\/sledzenie$/), "Mecz3D: kamera podążająca i wyróżnienie przez ruch3d/sledzenie (silnik ruchu 1.7) — oba tryby");
    ok(imp("src/engine/meczNaZywo.ts", /generatorRozmow\/meczZawodnika$/), "głosy meczu (ławka, koledzy) z generatora rozmów — oba tryby");
    ok(!pliki(path.join(GRA, "src/engine/silnikSymulacja")).some((f) => /decyzje\.ts$/.test(f) && /karieraZawodnika/.test(importy(f).join(" "))), "silnikSymulacja/decyzje nie zależy od trybu gry");
    // ten sam mecz, ten sam zawodnik: tryb „zawodnik” i „menedżer” → te same decyzje, noty i wynik
    const przebieg = (tryb: "zawodnik" | "menedzer") => {
      ustawZiarno(2033); const s = nowaGra("Parytet Oczu", SCIEZKI.find((x) => x.id === "krakow-i")!); const l = s.ligi[2];
      s.mojKlub = l.kluby[l.kluby.length - 1]; ustawZiarno(2034); // mecz dwóch klubów AI (składy z autoSkladu)
      const m = rozpocznijMeczNaZywo(s, l.kluby[0], l.kluby[1]); const id = m.dom.naBoisku.find((x) => s.zawodnicy[x]?.poz === "POM") ?? m.dom.naBoisku[5];
      sledzZawodnika(m, id, tryb, true); let n = 0; while (!m.koniec && n++ < 300) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); }
      return JSON.stringify([m.gd, m.gg, m.oczy?.historia.map((h) => [h.minTxt, h.rodzaj, h.szansa, h.sukces]), m.oceny[id]]);
    };
    const a = przebieg("zawodnik"), b = przebieg("menedzer");
    ok(a === b && a.length > 40, `ten sam mecz w trybie zawodnika i menedżera: identyczne decyzje, nota i wynik (${a.length} zn. odcisku)`);
  }
}

// ——— 11. kadra, media, kibice, sponsor (2.0.4) — jeden moduł engine/rozglos ———
function sekcjaRozglos() {
  console.log("11. Rozgłos zawodnika — kadra, media, kibice i sponsor: jeden moduł engine/rozglos w obu trybach");
  {
    const czyt = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
    ok(imp("src/engine/dzien.ts", /^\.\/rozglos\/dzien$/), "dzień świata (dalejDzien, oba tryby) woła rozglosDnia");
    ok(imp("src/engine/karieraZawodnika/dzien.ts", /rozglos\/stan$/) && !/function\s+(rozglosDnia|kadraDnia|poMeczuMedia|sponsorDnia|ofertyDnia|transferKibice|nowyWywiad)\s*\(/.test(KZ.map((f) => fs.readFileSync(f, "utf8")).join("\n")), "kariera zawodnika tylko odbiera wpisy rozgłosu (bez kopii logiki kadry, mediów i sponsora)");
    ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /rozglos\/PanelRozglosu$/) && imp("src/ui/ProfilZawodnika.tsx", /rozglos\/PanelRozglosu$/), "te same panele Kadra / Media / Sponsor w karierze zawodnika i w profilu zawodnika menedżera");
    ok(!pliki(path.join(GRA, "src/engine/rozglos")).some((f) => /karieraZawodnika/.test(importy(f).join(" "))), "engine/rozglos nie zależy od kodu trybu (bez importów karieraZawodnika)");
    ok(imp("src/engine/generatorReprezentacji/studio.ts", /^\.\/zwolnienia$/) && /decyzjeKlubowPoPowolaniu/.test(czyt("src/engine/generatorReprezentacji/studio.ts")), "zwolnienia klubów poza oknem FIFA: ten sam moduł przy każdym powołaniu (oba tryby)");
    ok(pliki(path.join(GRA, "src/engine/rozglos")).every((f) => !/Math\.random\(/.test(fs.readFileSync(f, "utf8"))), "rozgłos bez Math.random (deterministyczny los z ziarna świata)");
    // ten sam świat, ten sam zawodnik: wynik funkcji modułu nie zależy od trybu
    const R = require("../../src/engine/rozglos") as typeof import("../../src/engine/rozglos");
    const Rs = require("../../src/engine/rozglos/stan") as typeof import("../../src/engine/rozglos/stan");
    const Rsp = require("../../src/engine/rozglos/sponsor") as typeof import("../../src/engine/rozglos/sponsor");
    const Rr = require("../../src/engine/generatorRozmow/rozglos") as typeof import("../../src/engine/generatorRozmow/rozglos");
    ustawZiarno(2041); let zs = swiatDlaKreatora(SCIEZKA); const kl0 = klubyStartowe(zs, "amator")[0];
    zs = stworzKariereZawodnika(zs, { imie: "Paweł", nazwisko: "Rozgłośny", dataUr: "05.05.2005", pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl0.klubId });
    const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete (ms as { karieraZawodnika?: unknown }).karieraZawodnika;
    const hid = (zs as unknown as { karieraZawodnika: { zawodnikId: string } }).karieraZawodnika.zawodnikId;
    const odc = (s: typeof zs) => { const z = s.zawodnicy[hid]; const o = Rs.osobaR(s, z); const of = Rsp.nowaOferta(s, z, o, "parytet"); return r6([Rs.popBazowa(s, z), Rs.obserwujacy(s, z, 50), Rs.poziomMediow(s, z), { ...of, id: "" }, R.skutekTonu("pewnie", "W", 7.5), R.rynkoskop(s, hid), R.zgrupowaniaZawodnika(s, hid).map((x) => [x.id, x.rola]), R.kategorieZawodnika(s, z), Rr.wpisKibica(s, { ...R.faktyOsoby(s, z), wynik: "2:1", rez: "W", rywal: "Rywal", nota: 7.1, gole: 1, ziarno: "parytet" })]); };
    const a = odc(zs), b = odc(ms);
    ok(a === b && a.length > 200, `ten sam świat w trybie zawodnika i menedżera: identyczne popularność, oferta sponsora, wycena, kadry i tekst kibica (${a.length} zn.)`);
    ok(Rs.decydujeGracz(zs, hid) && !Rs.decydujeGracz(ms, hid), "jedyna różnica: kto decyduje (gracz-piłkarz vs AI/agent zawodnika u menedżera)");
  }
}

// ——— 12. koniec kariery — jedna reguła, ta sama osoba ———
function sekcjaKoniecKariery() {
  console.log("12. Koniec kariery: jedna ocena, ceremonia i przejście w trenera");
  {
    const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
    ustawZiarno(5205); const a = cisza(() => nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!));
    ustawZiarno(5205); const b = cisza(() => swiatDlaKreatora(SCIEZKA));
    const wet = Object.values(a.zawodnicy).filter((x) => x.klubId && x.wiek >= 30 && a.kluby[x.klubId]);
    const ocena = (s: typeof a, id: string) => { const x = s.zawodnicy[id]; const k = s.kluby[x.klubId!]; return ocenaKonca(x, k.poziom, s.sezon, { najnizszy: k.poziom >= s.ligi.length, meczeSezonu: 10, rynek: rynekKonca(s, x) }); };
    const rozne = wet.filter((x) => r6(ocena(a, x.id)) !== r6(ocena(b, x.id)));
    ok(wet.length > 200 && !rozne.length, `ocena końca kariery identyczna w obu trybach (${wet.length} weteranów 30+, kończy: ${wet.filter((x) => ocena(a, x.id).konczy).length})`);
    ok(wet.every((x) => r6(ocena(a, x.id)) === r6(ocena(a, x.id))), "ocena deterministyczna (bez Math.random) — dwa wywołania, ten sam wynik");
    // ceremonia — ten sam moduł i ten sam wynik dla tej samej osoby
    const leg = wet.sort((x, y) => y.wiek - x.wiek || (x.id < y.id ? -1 : 1))[0];
    const ca = ceremoniaPozegnania(a, a.zawodnicy[leg.id], a.kluby[leg.klubId!], { teksty: false }), cb = ceremoniaPozegnania(b, b.zawodnicy[leg.id], b.kluby[leg.klubId!], { teksty: false });
    ok(r6(ca) === r6(cb), `ceremonia pożegnania identyczna w obu trybach (${leg.imie} ${leg.nazwisko}, ${leg.wiek} l.)`);
    // statycznie: obie ścieżki wołają engine/koniecKariery; KZ nie ma własnych reguł końca kariery
    const tx = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
    ok(/from "\.\/koniecKariery\//.test(tx("src/engine/sezon.ts")) && /from "\.\.\/koniecKariery"/.test(tx("src/engine/karieraZawodnika/koniec.ts")), "sezon.ts (świat menedżera) i karieraZawodnika/koniec.ts importują wspólny engine/koniecKariery");
    ok(/rynek: rynekKonca\(s, z\)/.test(tx("src/engine/sezon.ts")) && /rynek: rynekKonca\(/.test(tx("src/engine/karieraZawodnika/koniec.ts")) && /rynek: rynekKonca\(/.test(tx("src/engine/karieraZawodnika/dzien.ts")) && /kontrakty\/oferty/.test(tx("src/engine/koniecKariery/rynek.ts")), "„brak ofert” z rynku kontraktów (engine/kontrakty: brakOfert) w obu trybach — ta sama funkcja");
    const reguly = /function\s+(ocenaKonca|progKonca|maksKonca|czynnikiKonca|ceremoniaPozegnania|podsumowanieKariery|progEmerytury|wybierzSciezke)\s*\(/;
    const kopieKonca = [...KZ, ...pliki(path.join(GRA, "src/engine")).filter((f) => !f.includes("/koniecKariery/"))].filter((f) => reguly.test(fs.readFileSync(f, "utf8")));
    ok(!kopieKonca.length, `reguły końca kariery tylko w engine/koniecKariery${kopieKonca.length ? ` (kopie: ${kopieKonca.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);
    // postać gracza = ta sama funkcja; przejście w trenera = ta sama osoba
    const kl = klubyStartowe(b, "amator");
    const s = cisza(() => stworzKariereZawodnika(b, { imie: "Zenon", nazwisko: "Parytetowy", dataUr: `03.03.${b.sezon - 23}`, pozS: "SO", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[kl.length - 1].klubId, numer: 5 }));
    const zg = mojZawodnik(s); zg.wiek = 41; zg.dataUr = `03.03.${s.sezon - 41}`;
    const kg = s.kluby[s.mojKlub];
    ok(r6(ocenaKoncaZawodnika(s)) === r6(ocenaKonca(zg, kg.poziom, s.sezon, { najnizszy: kg.poziom >= s.ligi.length, rynek: rynekKonca(s, zg) })), "postać gracza oceniana tą samą funkcją co zawodnik AI");
    const z0 = JSON.parse(JSON.stringify(zg));
    zakonczKariereZawodnika(s, "wybor");
    ok(!!s.poKarierze?.podsumowanie && !kg.zawodnicy.includes(z0.id), "zakończenie: wspólne podsumowanie, zawodnik schodzi z kadry (świat gra dalej)");
    s.poKarierze!.uprawnienia.push({ kod: "lic-C", nazwa: "Licencja UEFA C", od: s.sezon });
    const cel = ofertyTrenera(s)[0];
    ok(!!cel && !mozeObjac(s, cel.klubId), `z licencją UEFA C są oferty pracy trenera (${cel?.klub}, ${cel?.liga})`);
    const twarzPrzed = r6(parametryTwarzy({ dna: z0.dna, seed: z0.imie + z0.nazwisko, wiek: 45, rola: "trener" }));
    cisza(() => przejdzDoKarieryMenedzera(s, cel.klubId));
    ok(!s.karieraZawodnika && s.mojKlub === cel.klubId && s.trener === `${z0.imie} ${z0.nazwisko}` && s.trenerDna === z0.dna && s.trenerDataUr === z0.dataUr, "przejście: kariera menedżera tą samą osobą (imię, DNA, data urodzenia)");
    ok(r6(parametryTwarzy({ dna: s.trenerDna!, seed: s.trenerSeed ?? s.trener, wiek: 45, rola: "trener" })) === twarzPrzed, "twarz trenera = twarz byłego zawodnika (ten sam generator i DNA)");
  }
}

// ——— 13. piłka zimowa — jedna decyzja sędziego ———
function sekcjaPilkaZimowa() {
  const m = swiatMenedzera(), z = swiatZawodnika(), osiagalne = grafOsiagalnych();
  console.log("13. Piłka zimowa — jedna decyzja w obu trybach");
  {
    let n = 0, zim = 0, zielona = 0; const rozne: string[] = [];
    for (const L of m.ligi.slice(0, 6)) for (const dom of L.kluby.slice(0, 3)) for (let k = 0; k < L.terminarz.length; k++) {
      const pa = pogodaMeczuKlubu(m, dom, k), pb = pogodaMeczuKlubu(z, dom, k);
      const a = decyzjaPilkiZimowej(pa), b = decyzjaPilkiZimowej(pb); n++;
      if (a.zimowa) zim++; if (a.powod === "sniezy-zielona-murawa") zielona++;
      if (r6(a) !== r6(b) || a.zimowa !== (pa.kodBoiska === "zasniezona" && pa.odbywa !== false && !pa.naSztucznej)) rozne.push(`${m.kluby[dom]?.nazwa}@${k}`);
    }
    ok(n > 0 && !rozne.length, `piłka zimowa: ta sama decyzja sędziego w świecie menedżera i zawodnika (${n} meczów, ${zim} piłką zimową, ${zielona} × śnieg na zielonej płycie${rozne.length ? `; różnice: ${rozne.slice(0, 5).join(", ")}` : ""})`);
    ok(osiagalne.has(path.join(GRA, "src/engine/pilkaRozgrywek/zima.ts")), "moduł decyzji o piłce zimowej osiągalny z kariery zawodnika (wspólny silnik)");
    const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
    ok(/decyzjaPilkiZimowej\(/.test(czytaj("src/engine/realizmMeczu/pogodaLive.ts")) && /pilkaZimowaMeczu\(/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /pilkaZimowaMeczu\(/.test(czytaj("src/ui/MeczNaZywo.tsx")) && /czyPilkaZimowa\(/.test(czytaj("src/engine/sezon.ts")),
      "silnik meczu, scena 3D, podgląd piłki i kolejka wołają tę samą decyzję");
    ok(!KZ.some((f) => /function\s+\w*[Zz]imow\w*\s*\(/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika bez własnej reguły piłki zimowej");
  }
}

// ——— 14. łatka 1.12: kreatory — rejestracja, napis, zakładanie klubu, menedżer ———
function sekcjaKreatory112() {
  console.log("14. Łatka 1.12 — rejestracja zawodnika, napis na koszulce, zakładanie klubu, kreator menedżera (oba tryby)");
  {
    ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /KartaRejestracji$/) && imp("src/ui/EdytorZawodnika.tsx", /KartaRejestracji$/), "rejestracja w Extranecie: jeden komponent (kreator kariery zawodnika i „Stwórz zawodnika” menedżera)");
    ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /KartaNapisu$/) && imp("src/ui/ProfilZawodnika.tsx", /KartaNapisu$/) && imp("src/ui/zawodnik/EdytorWygladu.tsx", /KartaNapisu$/), "napis na koszulce: jedna karta (kreator, profil menedżera, „Mój zawodnik”)");
    ok(imp("src/ui/trener/KreatorMenedzera.tsx", /zawodnik\/EdytorWygladu$/) && imp("src/ui/zawodnik/EdytorWygladu.tsx", /kreator\/PodgladNaZywo$/), "kreator menedżera i zawodnika: ten sam edytor wyglądu z podglądem na żywo");
    ok(imp("src/ui/KreatorKlubu.tsx", /engine\/zakladanieKlubu$/) && imp("src/engine/wlasnyKlub.ts", /zakladanieKlubu$/), "zakładanie klubu: jeden moduł silnika (engine/zakladanieKlubu) w kreatorze i zapisie");
    ustawZiarno(9393); const a = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
    ustawZiarno(9393); let b = swiatDlaKreatora(SCIEZKA);
    // zakładanie klubu z procesem PZPN — identycznie w obu trybach
    const iL = a.ligi.length - 1, L = a.ligi[iL];
    const o: OpcjeKlubu = { nazwa: "KS Formalny", skrot: "FOR", miasto: "Zalesie", rokZalozenia: 2026, barwy: ["#1d4ed8", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni",
      zastepujeId: L.kluby[0], dolacz: trybDolaczenia(a, iL) === "dopisanie", herbProjekt: { kolo: false, wzor: "krzyz", mono: "F" }, tozsamosc: {}, akademia: 1, murawa: "naturalna", oswietlenie: false,
      zakladanie: { ...ZAKLADANIE_DOMYSLNE, obiekt: "budowa", kadra: "weterani", sztab: "pelny" } };
    ustawZiarno(9494); const ka = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(o)));
    ustawZiarno(9494); const kb = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(o)));
    ok(ka === kb && r6({ ...a.kluby[ka], zawodnicy: 0 }) === r6({ ...b.kluby[kb], zawodnicy: 0 }) && r6(a.kluby[ka].zawodnicy.map((id) => [a.zawodnicy[id].wiek, a.zawodnicy[id].umiej])) === r6(b.kluby[kb].zawodnicy.map((id) => [b.zawodnicy[id].wiek, b.zawodnicy[id].umiej])),
      `proces zakładania (forma, obiekt, kadra, sztab) daje identyczny klub i kadrę w obu trybach (${a.kluby[ka].nazwa}, kasa ${a.kluby[ka].kasa})`);
    // rejestracja + napis: menedżer tworzy piłkarza vs kreator kariery zawodnika
    const kl = klubyStartowe(b, "amator")[0]; const dna = propozycjeTwarzy(b, 1, "rej-par")[0];
    const rej = { badania: true, zgodaRodzica: true, idol: "Zenon Malinowiak", ulubionyNumer: 7, pierwszyKlub: "boisko Orlik" };
    b = stworzKariereZawodnika(b, { imie: "Kamil", nazwisko: "Parytetowy", dataUr: `05.05.${b.sezon - 17}`, pozS: "PO", noga: "prawa", wzrost: 176, start: "amator", klubId: kl.klubId, dna, rejestracja: rej, napis: { typ: "wlasny", tekst: "K. Parytetowy" } });
    const zb = b.zawodnicy[b.karieraZawodnika!.zawodnikId];
    const zm = nowyZawodnik(a, a.kluby[kl.klubId].poziom, "OBR", { wiek: 17 }); Object.assign(zm, { imie: "Kamil", nazwisko: "Parytetowy", dna, dataUr: zb.dataUr, klubId: kl.klubId });
    przyjmijNowegoZawodnika(a, zm, { rejestracja: rej, napis: { typ: "wlasny", tekst: "K. Parytetowy" } });
    ok(r6(zm.rejestracja) === r6(zb.rejestracja) && r6(zm.napisKoszulki) === r6(zb.napisKoszulki), `rejestracja (Extranet nr ${zb.rejestracja?.nrExtranet}) i napis identyczne w obu trybach`);
    a.zawodnicy[zm.id] = zm; a.mojKlub = kl.klubId; a.kluby[kl.klubId].zawodnicy.push(zm.id);
    ok(zmienNapisKoszulki(b, zb.id, { typ: "pseudonim", tekst: "Kamyk" }, "zawodnik") === null && zmienNapisKoszulki(a, zm.id, { typ: "pseudonim", tekst: "Kamyk" }, "menedzer") === null && napisZawodnika(a, zm, { zawszeNapis: true }) === napisZawodnika(b, zb, { zawszeNapis: true }), "zmiana napisu w karierze: zawodnik sam = menedżer swoim (ten sam wynik)");
    // kreator menedżera: ten sam zapis w obu trybach
    const dT = propozycjeTwarzy(a, 1, "trener-par")[0];
    const dm = { imie: "Jerzy", nazwisko: "Ławka", dataUr: "02.02.1979", wzrost: 181, dna: dT, wyglad: { wersja: 1 as const, v: { zarost: 1 } }, licencja: "C" as const, profil: { ...PROFIL_DOMYSLNY, styl: "wychowawca" as const } };
    zastosujMenedzera(a, JSON.parse(JSON.stringify(dm))); zastosujMenedzera(b, JSON.parse(JSON.stringify(dm)));
    ok(r6([a.trener, a.trenerDna, a.trenerWyglad, a.trenerProfil, a.trenerLicencja]) === r6([b.trener, b.trenerDna, b.trenerWyglad, b.trenerProfil, b.trenerLicencja]), "kreator menedżera: identyczny stan trenera w obu trybach (wygląd, licencja, styl)");
    ustawWygladOsoby(dT, null); ustawWygladOsoby(dna, null);
  }
}

// ——— 17–19: prawdziwa kariera zawodnika (2.0), krok w krok — scripts/parytet-trybow/krokWKrok.ts ———
const kodModulu = (rel: string) => { const dir = path.join(GRA, rel); return fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n"); };
const kodKZ = () => KZ.filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(f, "utf8")).join("\n");

async function sekcjaLudzieSwiata() {
  console.log("\n17. Ludzie świata (łatka 1.6.7) — te same osoby i to samo starzenie w obu trybach (prawdziwa kariera zawodnika)");
  const SEZONY = Math.max(5, SEZONY_ARG ?? 5);
  // a) osobne przebiegi: kariera zawodnika z kreatora i kariera menedżera w tym samym klubie startowym
  const z = await symuluj("zawodnik", { sezony: SEZONY, ziarno: 4242 });
  ok(!z.emulacja && !!z.s.karieraZawodnika?.wersja, `kariera zawodnika z kreatora 2.0 (nie emulacja) — ${z.s.kluby[z.klub]?.nazwa}`);
  const m = await symuluj("menedzer", { sezony: SEZONY, ziarno: 4242, klubKreatora: true });
  ok(m.klub === z.klub, `menedżer w tym samym klubie startowym co zawodnik (${m.s.kluby[m.klub]?.nazwa})`);
  ok(wszyscyLudzieSwiata(z.s).length > 100 && wszyscyLudzieSwiata(m.s).length > 100, `obsadzeni w obu trybach (zawodnik: ${wszyscyLudzieSwiata(z.s).length}, menedżer: ${wszyscyLudzieSwiata(m.s).length})`);
  // ludzie świata to funkcja (zakres, sezon) — wspólne zakresy (klub gracza, jego miasto i rywale z ligi) mają identyczne osoby
  const wgZakresu = (mg: Migawka) => { const o: Record<string, string[]> = {}; for (const [id, x] of Object.entries(mg.ludzie)) (o[x.zakres] ??= []).push(r6([id, x])); for (const k of Object.keys(o)) o[k].sort(); return o; };
  // zakresy obsadzone na starcie (identyczny świat): dalej tylko wiek i rotacja z trwałych kluczy — muszą być identyczne w każdym
  // sezonie. Zakresy obsadzane później zależą od stanu klubu w chwili obsadzenia (szczebel, trener), a ten rozchodzi się z treningiem.
  const Z0 = (p: typeof z) => (p.s as { ludzieSwiata?: { zakresy: Record<string, number> } }).ludzieSwiata?.zakresy ?? {};
  const start = z.migawki[0].sezon, zz = Z0(z), zm0 = Z0(m);
  let wspolnych = 0, roznych = 0, zKlubem = 0; const przyklad: string[] = [];
  z.migawki.forEach((mz, i) => {
    const a = wgZakresu(mz), b = wgZakresu(m.migawki[i]);
    for (const k of Object.keys(a)) if (b[k] && zz[k] === start && zm0[k] === start) { wspolnych++; if (r6(a[k]) !== r6(b[k])) { roznych++; if (przyklad.length < 3) przyklad.push(`${k} (sezon ${mz.sezon})`); } }
    if (a[`k:${z.klub}`] && b[`k:${z.klub}`]) zKlubem++;
  });
  ok(roznych === 0 && zKlubem === z.migawki.length, `${SEZONY} sezonów: zakresy obsadzone na starcie mają te same osoby (id, DNA, wiek, funkcja, rotacja) w obu trybach (${wspolnych} porównań, klub gracza w każdym sezonie)${przyklad.length ? `; różne: ${przyklad.join(", ")}` : ""}`);
  // determinizm: ten sam przebieg kariery zawodnika w osobnym procesie (świeże moduły)
  const hz = haszPrzebiegu(z), hz2 = haszWProcesie("zawodnik", SEZONY, 4242);
  ok(!hz2.emulacja && hz2.hasz === hz, `determinizm: kariera zawodnika w osobnym procesie — identyczny rejestr we wszystkich sezonach (${hz.slice(0, 10)})`);
  // b) krok w krok: ten sam świat, ten sam krok (dzień / przełom sezonu) w obu trybach → identyczny rejestr ludzi świata
  {
    const { swiatKariery } = await import("../latka19/scenariusz");
    const s = swiatKariery(4243, "zawodnik");
    const kroki: Krok[] = []; for (let i = 0; i < SEZONY; i++) kroki.push("dzien", "dzien", "dzien", "dzien", "dzien", "dzien", "przelom", "dzien", "dzien");
    const sezon0 = s.sezon;
    // przełom sezonu: nowySezon ma gałęzie trybu dla klubu gracza (umowy kolegów przedłuża klub jak AI — 2.0.0), więc losowania
    // świata (skład lig, trenerzy klubów AI) mogą się rozejść. Osoby obsadzane w tym przełomie zależą od stanu klubu (szczebel —
    // klucz dziennikarzy, trener — unikalne nazwiska życia klubu), więc przy przełomie porównujemy zakresy obsadzone już przed
    // krokiem (wiek, rotacja, następcy — muszą być identyczne); w zwykłe dni — wszystkie wspólne zakresy (klub gracza zawsze)
    const zakresy = (x: StanGry) => { const L = (x as { ludzieSwiata?: { osoby: Record<string, { zakres: string }> } }).ludzieSwiata; const o: Record<string, string[]> = {}; for (const [id, p] of Object.entries(L?.osoby ?? {})) (o[p.zakres] ??= []).push(r6([id, p])); for (const k of Object.keys(o)) o[k].sort(); return JSON.stringify(o); };
    let porownan = 0;
    const rowneZakresy = (a: string, b: string, przed: string, k: Krok) => {
      const A = JSON.parse(a) as Record<string, string[]>, B = JSON.parse(b) as Record<string, string[]>, P = JSON.parse(przed) as Record<string, string[]>;
      if (!A[`k:${s.mojKlub}`] || !B[`k:${s.mojKlub}`]) return false;
      return Object.keys(A).filter((x) => B[x] && (k !== "przelom" || P[x])).every((x) => (porownan++, r6(A[x]) === r6(B[x])));
    };
    const w = krokWKrok(s, kroki, 9100, zakresy, { rowne: rowneZakresy });
    ok(w.rozne === 0 && s.sezon === sezon0 + SEZONY && w.zmian >= SEZONY, `krok w krok przez ${SEZONY} przełomów sezonu (${w.kroki} kroków, ${w.zmian} ze zmianą rejestru, ${porownan} porównań zakresów): identyczni ludzie świata w obu trybach${w.gdzie.length ? `; różnice: ${w.gdzie.join(", ")}` : ""}`);
  }
  const M = z.migawki; const a = M[0], b = M[M.length - 1];
  const wsp = Object.keys(a.ludzie).filter((id) => b.ludzie[id]);
  ok(wsp.length > 0 && wsp.every((id) => b.ludzie[id].dna === a.ludzie[id].dna && b.ludzie[id].wiek === a.ludzie[id].wiek + (b.sezon - a.sezon)), `kariera zawodnika: te same osoby po ${b.sezon - a.sezon} sezonach mają to samo DNA i wiek +${b.sezon - a.sezon} (${wsp.length})`);
  ok(z.zapisOk, `kariera zawodnika: zapis i wczytanie w połowie przebiegu bez zmian rejestru${z.zapisRozne.length ? ` (${z.zapisRozne.join("; ")})` : ""}`);
  // wygląd: twarz = funkcja (DNA, wiek, płeć, rola) we wspólnym generatorze — starzenie widoczne w parametrach tej samej osoby
  const zm = wsp.filter((id) => { const x = a.ludzie[id], y = b.ludzie[id], rola = rolaOsobySwiata(x); return r6(parametryTwarzy({ seed: `${x.imie} ${x.nazwisko}`, dna: x.dna, wiek: x.wiek, plec: x.plec, rola })) !== r6(parametryTwarzy({ seed: `${y.imie} ${y.nazwisko}`, dna: y.dna, wiek: y.wiek, plec: y.plec, rola })); });
  ok(zm.length === wsp.length, `kariera zawodnika: twarze tych samych osób starzeją się przez wspólny generator (${zm.length}/${wsp.length})`);
  // statycznie: moduł nie zna trybu, nie liczy starzenia, wołany ze wspólnych punktów silnika
  const kod = kodModulu("src/engine/ludzieSwiata");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/ludzieSwiata nie rozróżnia trybów");
  ok(!/siwizn|zmarszcz|norwood|lysien/i.test(kod), "engine/ludzieSwiata bez własnego starzenia (tylko wspólny generator)");
  for (const [f, fn] of [["src/engine/sezon.ts", "ludzieNowySezon"], ["src/engine/dzien.ts", "zapewnijLudziSwiata"], ["src/ui/zapis.ts", "zapewnijLudziSwiata"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
  ok(!/function\s+(ludzieNowySezon|zapewnijLudziSwiata|osobaSwiata)\b/.test(kodKZ()), "karieraZawodnika bez kopii funkcji ludzi świata");
}

async function sekcjaKibiceRelacje() {
  console.log("\n18. Kibice, część 1 (łatka 1.9) — relacje kibiców pierwszych drużyn w obu trybach (prawdziwa kariera zawodnika)");
  const { swiatKariery, paraWSwiecie, kolejkaZRelacja } = await import("../latka19/scenariusz");
  const { profilKibicowMeczu } = await import("../../src/engine/kibiceRelacje");
  const sm = swiatKariery(1910, "menedzer"), sz = swiatKariery(1910, "zawodnik");
  ok(!!sz.karieraZawodnika?.wersja && sz.mojKlub === sm.mojKlub, `kariera zawodnika z kreatora (akademia ${sz.kluby[sz.mojKlub].nazwa}) i menedżer w tym samym klubie`);
  const pm = paraWSwiecie(sm, "kosa"), pz = paraWSwiecie(sz, "kosa");
  ok(!!pm && JSON.stringify(pm) === JSON.stringify(pz), `ta sama para z kosą w świecie obu trybów (${pm ? sm.kluby[pm[0]].nazwa + " – " + sm.kluby[pm[1]].nazwa : "—"})`);
  if (pm && pz) ok(JSON.stringify(profilKibicowMeczu(sm, pm[0], pm[1])) === JSON.stringify(profilKibicowMeczu(sz, pz[0], pz[1])), "ten sam profil meczu kosy (kategoria, służby, ludzie świata) w obu trybach");
  for (const typ of ["kosa", "zgoda"] as const) {
    // pełna kolejka krok w krok: mecz klubu gracza z relacją (zmienioną w grze — ten sam mechanizm co dane)
    const { m, z, rozne, dni, innyLos, stanZgodny } = kolejkaZRelacja(typ);
    ok(m.zagrany && z.zagrany && z.teksty.length > 0 && rozne === 0 && JSON.stringify(m.teksty) === JSON.stringify(z.teksty) && stanZgodny,
      `${typ}: pełna kolejka (${dni} dni) krok w krok — te same wpisy o meczu (${z.teksty.length}) i ten sam stan relacji w obu trybach (kategoria ${z.kat}; dni z innym strumieniem losowań: ${innyLos})`);
  }
  const kod = kodModulu("src/engine/kibiceRelacje");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/kibiceRelacje nie rozróżnia trybów");
  for (const [f, fn] of [["src/engine/sezon.ts", "profilKibicowMeczu"], ["src/engine/bezpieczenstwo.ts", "sluzbyMeczu"], ["src/engine/rejestrTransferow.ts", "reakcjaNaTransfer"], ["src/ui/zapis.ts", "zapewnijKibiceRelacji"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
  ok(!/function\s+(profilKibicowMeczu|relacjaKlubow|reakcjaNaTransfer|planZabezpieczenia)\b/.test(kodKZ()), "karieraZawodnika bez kopii funkcji relacji kibiców");
}

async function sekcjaTrybuny() {
  console.log("\n19. Kibice, część 2 (łatka 1.10) — oprawy, rozróby i kary, służby, wędrująca oprawa w obu trybach (prawdziwa kariera zawodnika)");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(1110, "zawodnik");
  // domyślnie 63 dni; z --sezony N — N pełnych sezonów (dni do końca sezonu, przełom, pierwszy dzień nowego)
  let sezonow = 0, poPrzelomie = false;
  const plan = (x: StanGry, i: number): Krok | null => {
    if (!SEZONY_ARG) return i < 63 ? "dzien" : null; // okres przygotowawczy i pierwsze kolejki (kilka dni meczowych)
    if (poPrzelomie) { poPrzelomie = false; return sezonow < SEZONY_ARG ? "dzien" : null; }
    if (x.koniecSezonu) { sezonow++; poPrzelomie = true; return "przelom"; }
    return "dzien";
  };
  const stan = (x: StanGry) => JSON.stringify({ t: x.trybunyKibicow, w: x.wedrujacaOprawa });
  const w = krokWKrok(s, plan, 11100, stan, { losZgodny: true }); // różnica przy innym strumieniu losowań (gałęzie trybu) — liczona osobno
  const t = s.trybunyKibicow;
  ok(!!s.karieraZawodnika?.wersja && (t?.zdarzenia.length ?? 0) > 0 && (t?.hasze.length ?? 0) > 0, `kariera zawodnika z kreatora: po ${w.kroki} krokach — zdarzenia: ${t?.zdarzenia.length ?? 0}, kary: ${t?.kary.length ?? 0}, projekty opraw: ${t?.hasze.length ?? 0}`);
  ok(w.rozne === 0 && w.zgodneZmiany >= 3, `krok w krok (${w.kroki} kroków, ${w.zmian} ze zmianą, identycznych ${w.zgodneZmiany}; różnica przy innym strumieniu losowań: ${w.innyLos}): ten sam rejestr zdarzeń i kar, te same projekty opraw (strażnik) i ta sama trasa wędrującej oprawy w obu trybach${w.gdzie.length ? `; różnice: ${w.gdzie.join(", ")}` : ""}`);
  const kod = kodModulu("src/engine/trybunyKibicow");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/trybunyKibicow nie rozróżnia trybów");
  for (const [f, fn] of [["src/engine/sezon.ts", "rozrobySwiata"], ["src/engine/sezon.ts", "wedrujacaTydzien"], ["src/engine/oprawy.ts", "pokazWedrujaca"], ["src/engine/europa.ts", "kibiceUefa"], ["src/ui/zapis.ts", "zapewnijTrybuny"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt silnika ${f} woła ${fn} (oba tryby)`);
  // kariera zawodnika woła wspólne punkty (dzień, przełom sezonu, zapis) — nie ma własnych
  const dz = czytaj("src/engine/karieraZawodnika/dzien.ts");
  // łatka 1.14: przełom sezonu obu trybów idzie przez engine/przelomSezonu.ts (przelomSezonuWspolny → nowySezon)
  ok(/\bdalejDzien\(s\)/.test(dz) && /\bprzelomSezonuWspolny\(s, "zawodnik"\)/.test(dz) && /\bnowySezon\(s\)/.test(czytaj("src/engine/przelomSezonu.ts")), "kariera zawodnika: dzień przez dalejDzien, przełom sezonu przez nowySezon (wspólny przełom engine/przelomSezonu; wspólne punkty kibiców, trybun i ludzi świata)");
}

/** 15. Parytet A–Z: każdy wiersz inwentaryzacji. */
function sekcjaParytetAZ() {
  const doc = fs.readFileSync(path.join(GRA, "docs/PARYTET_TRYBOW.md"), "utf8"); const osiagalne = grafOsiagalnych();
console.log("15. Parytet A–Z — każdy wiersz docs/PARYTET_TRYBOW.md (sekcje 1–27)");
  const STANY = /^(działa|nie dotyczy|czeka na 1\.10)\b/; // 2.0.4, 2.0.5 i 1.12 są w bazie — ich wiersze muszą „działać”
  const licz: Record<string, number> = {}; let sekcja = 0, w = 0; const zle: string[] = [], bezPowodu: string[] = [], nieosiagalne: string[] = [];
  for (const linia of doc.split("\n")) {
    const h = /^## (\d+)\. /.exec(linia); if (h) { sekcja = Number(h[1]); continue; }
    if (/^## /.test(linia)) { sekcja = 0; continue; }
    if (!sekcja || !linia.startsWith("| ") || linia.startsWith("| Element")) continue;
    const kol = linia.split("|").map((x) => x.trim()); const el = kol[1].replace(/\s*\(.*$/, "").slice(0, 50), stan = kol[3] ?? "";
    w++;
    const m = STANY.exec(stan); if (!m) { zle.push(`${sekcja}. ${el}: „${stan.slice(0, 30)}”`); continue; }
    const k = m[1]; licz[k] = (licz[k] ?? 0) + 1;
    if (k === "nie dotyczy" && (kol[4] ?? "").length < 10) bezPowodu.push(el);
    if (k === "działa") { // punkt podpięcia z kolumny stanu (jeśli podany) — istnieje i osiągalny z KZ
      const refs = [...stan.matchAll(/`([^`]+)`/g)].map((x) => x[1]).filter((x) => /\//.test(x) && !/\s/.test(x.split(":")[0]));
      const pl = refs.flatMap(znajdz); if (refs.length && (!pl.length || !pl.some((f) => osiagalne.has(f)))) nieosiagalne.push(`${el} (${refs.join(", ")})`);
    }
  }
  ok(w === 207, `207 wierszy w 27 sekcjach — 204 z inwentaryzacji A–Z + 3 łatek kibiców 1.6.7/1.9/1.10 (jest ${w})`);
  ok(!zle.length, `każdy wiersz: działa / nie dotyczy / czeka na 1.10${zle.length ? `; złe: ${zle.slice(0, 6).join("; ")}` : ""}`);
  ok(!bezPowodu.length, `„nie dotyczy” zawsze z powodem${bezPowodu.length ? `: ${bezPowodu.join(", ")}` : ""}`);
  ok(!nieosiagalne.length, `punkty podpięcia „działa” istnieją i są osiągalne z kodu KZ${nieosiagalne.length ? `; nie: ${nieosiagalne.slice(0, 6).join("; ")}` : ""}`);
  const pods = doc.slice(doc.indexOf("## Podsumowanie liczbowe"));
  const zPods = (n: string) => Number(new RegExp(`\\| ${n.replace(/\./g, "\\.")} \\| (\\d+) \\|`).exec(pods)?.[1] ?? -1);
  const klucze = ["działa", "nie dotyczy", "czeka na 1.10"];
  ok((licz["czeka na 1.10"] ?? 0) <= 2, "na łatkę 1.10 czekają najwyżej 2 wiersze (popularność, replika koszulki)");
  ok(klucze.every((k) => zPods(k) === (licz[k] ?? 0)), `podsumowanie liczbowe zgodne z tabelami (${klucze.map((k) => `${k}: ${licz[k] ?? 0}`).join(", ")})`);
}


/** 16. Parytet A–Z w działaniu. */
function sekcjaParytetAZDzialanie() {
  const m = swiatMenedzera();
console.log("16. Parytet A–Z w działaniu (mecz na żywo, sparingi, skrzynka, osiągnięcia, biografia)");
  ok(decydujeGracz(m, m.mojKlub), "menedżer: o swojej drużynie w meczu na żywo decyduje gracz");
  ustawZiarno(77); const s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s.sezon - 22}`, pozS: "SO", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(s, 1, "pz")[0] });
  const kz = s.karieraZawodnika!, zz = s.zawodnicy[kz.zawodnikId];
  ok(!decydujeGracz(s, s.mojKlub), "kariera zawodnika: drużynę w meczu na żywo prowadzi trener AI (decydujeGracz = false)");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /trudnosc\/stan$/) && imp("src/ui/zawodnik/KreatorZawodnika.tsx", /trudnosc\/WyborTrudnosci$/), "kreator zawodnika: ten sam wybór poziomu trudności co nowa gra menedżera (trudnosc/stan: ustawPoziomStart)");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /karieraZawodnika\/mecz$/) && !/meczDniaNaZywo/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "jedna droga do meczu na żywo w KZ (karieraZawodnika/mecz — bez drugiego startu)");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/TreningNaZywo$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/PanelBarazy$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/ds\/uklad$/), "KZ: trening na żywo, baraże i boczny pasek — wspólne komponenty");
  let n = 0, ml = null as ReturnType<typeof startMeczuZawodnika>;
  while (n++ < 200 && !(ml = startMeczuZawodnika(s))) dalejDzienZawodnika(s);
  ok(!!ml, `mecz dnia na żywo w KZ (ten sam start co ekran: karieraZawodnika/mecz) — dzień ${n}`);
  if (ml) {
    dograjDoKonca(s, ml, true); if (przerwa(ml) && !ml.mowa) mowaWPrzerwie(s, ml, mowaTreneraAI(s, ml)); dograjDoKonca(s, ml);
    const przed = kz.mecze.length;
    const r = zakonczMeczZawodnika(s, ml);
    ok(kz.mecze.length > przed && !!r.mecz, `mecz na żywo trafia do rejestru zawodnika (${r.mecz?.rozgrywki ?? "—"} ${r.mecz?.wynik ?? ""}, ${r.mecz?.rola ?? ""})`);
  }
  ok(zz.bio?.j === kz.start.klub, "biografia zakotwiczona w kreatorze (klub startowy)");
  const zarzad = wiadomosciZawodnika(s, zz.id, 200).filter((x) => !x.tekst.includes(zz.nazwisko) && /budżet|sponsor|zarząd(?!\p{L})|wójt|💰|🏗/iu.test(x.tekst));
  ok(!zarzad.length, `skrzynka zawodnika bez spraw zarządu i finansów klubu (${wiadomosciZawodnika(s, zz.id, 200).length} wiad.)`);
  ok(OSIAGNIECIA_ZAWODNIKA.length >= 5 && OSIAGNIECIA_ZAWODNIKA.every((o) => /^z_/.test(o.id)), `osiągnięcia zawodnika — ten sam mechanizm (${OSIAGNIECIA_ZAWODNIKA.length})`);
  // sparingi okresu: trener AI planuje, sparing trafia do rejestru
  let d = 0; while (d++ < 400 && !s.okres) dalejDzienZawodnika(s);
  if (s.okres) {
    planujSparingiTreneraAI(s);
    ok(s.okres.sparingi.some((x) => !x.odwolany), `trener AI planuje sparingi okresu przygotowawczego (${s.okres.sparingi.filter((x) => !x.odwolany).length})`);
    const przed = kz.mecze.filter((x) => /Sparing/i.test(x.rozgrywki)).length;
    for (let i = 0; i < 200 && s.okres; i++) dalejDzienZawodnika(s);
    ok(kz.mecze.filter((x) => /Sparing/i.test(x.rozgrywki)).length > przed, "sparingi trafiają do rejestru zawodnika");
  } else uwagi.push("okres przygotowawczy nie nastąpił w 400 dniach — sparingi niesprawdzone");
  const dt = decyzjaTrenera(s);
  ok(Array.isArray(dt.powody) && dt.powody.length > 0, "decyzja trenera z powodami (wspólna `decyzjaSkladu` + młodzieżowiec)");
}

/** 20. Kalendarz 1:1 menedżer / zawodnik + mecz na żywo. */
function sekcjaKalendarz() {
console.log("20. Kalendarz 1:1 menedżer/zawodnik — te same komponenty, te same wpisy dnia, te same wejścia na mecz na żywo");
  const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/PanelDnia$/) && imp("src/ui/Pulpit.tsx", /^\.\/PanelDnia$/), "PanelDnia: ten sam komponent na pulpicie menedżera i w zakładce „Kalendarz” zawodnika");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/PrzejscieDnia$/) && imp("src/ui/PanelDnia.tsx", /^\.\/PrzejscieDnia$/), "przejście dnia (kartka kalendarza): ten sam komponent w obu trybach");
  ok(imp("src/ui/PanelDnia.tsx", /^\.\/PanelOkresu$/) && imp("src/ui/PanelDnia.tsx", /^\.\/KalendarzMiesiac$/) && imp("src/ui/PanelDnia.tsx", /^\.\/KartaDnia$/) && imp("src/ui/KalendarzMiesiac.tsx", /^\.\/kalendarzZdarzenia$/), "okres przygotowawczy, miesiąc, karta dnia i wpisy dnia — wspólne moduły");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /^\.\.\/PanelBarazy$/) && imp("src/ui/Pulpit.tsx", /^\.\/PanelBarazy$/), "baraże na żywo: ten sam panel w obu trybach");
  ok(!KZ.some((f) => /kalendarzTygodnia\(|function\s+Tydzien\b/.test(fs.readFileSync(f, "utf8")) && f.includes("/ui/")), "kariera zawodnika bez własnego kalendarza tygodnia");
  ok(/zawodnikId=\{zawodnik\?\.zawodnikId\}/.test(czytaj("src/ui/PanelDnia.tsx")) && /zawodnikId=\{zawodnik\?\.zawodnikId\}/.test(czytaj("src/ui/PanelOkresu.tsx")), "mecz na żywo (liga, puchar, sparing, UEFA, Superpuchar) z tych samych przycisków — oczami zawodnika");
  ok(/przygotujMeczZawodnika\(s, meczDnia\)/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /doMeczuZawodnika\(s\)/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "„Do meczu” staje w dniu meczu; „Zagraj mecz” — każdy mecz dnia (także juniorów U-17/U-19) na żywo jedną drogą");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ustawZiarno(8686); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Karol", nazwisko: "Kalendarzowy", dataUr: `03.03.${zs.sezon - 20}`, pozS: "NAP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  // ten sam świat bez kariery zawodnika = widok menedżera tego klubu (kalendarz czyta tylko świat i klub)
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const KOL = { zielony: "z", czerwony: "c", akcent: "a", szary: "s" };
  const dzis = kartaDnia(zs)?.data ?? new Date(zs.sezon, 6, 1);
  const wpisy = (s: typeof ms) => JSON.stringify([...zdarzeniaKalendarza(s, dzis, KOL).entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, w]) => [k, w.map((x) => [x.ikona, x.tekst])]));
  const wa = wpisy(ms), wb = wpisy(zs);
  ok(wa === wb && wa.length > 1000, `ten sam świat i klub → identyczne wpisy kalendarza (mecze, święta, okna, kadry, okres) w obu trybach (${JSON.parse(wa).length} dni)`);
  ok(JSON.stringify(kartaDnia(ms)) === JSON.stringify(kartaDnia(zs)), "ta sama kartka dnia (PrzejscieDnia) w obu trybach");
  let liga = 0, zle = 0;
  for (let i = 0; i < 200 && liga < 3; i++) {
    const md = meczNaZywoDnia(zs);
    if (md?.rodzaj === "liga") { liga++; if (JSON.stringify(md.para) !== JSON.stringify(paraMojegoMeczu(zs))) zle++; }
    if (md?.rodzaj === "puchar" && JSON.stringify(md.para) !== JSON.stringify(meczPucharuGracza(zs)?.para)) zle++;
    cisza(() => dalejDzienZawodnika(zs));
  }
  ok(liga >= 3 && zle === 0, `mecz dnia na żywo w karierze zawodnika = mecz menedżera (para ligi / pucharu; ${liga} dni meczowych)`);
}

// ——— 21. smaczki (2.0.6, część A) — jeden moduł engine/smaczki ———
function sekcjaSmaczki() {
  console.log("21. Smaczki — życie poza boiskiem: jeden moduł engine/smaczki w obu trybach");
  const osiagalne = grafOsiagalnych();
  const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ok(imp("src/engine/dzien.ts", /^\.\/smaczki\/dzien$/), "dzień świata (dalejDzien, oba tryby) woła smaczkiDnia");
  ok(imp("src/engine/karieraZawodnika/dzien.ts", /smaczki\/stan$/) && !/function\s+(smaczkiDnia|dzienSzkoly|dzienDiety|dzienZdrowia|dzienPracy|dzienDojazdu|dzienPieniedzy|policzPlebiscyt|kalendarzLokalny)\s*\(/.test(KZ.map((f) => fs.readFileSync(f, "utf8")).join("\n")), "kariera zawodnika tylko odbiera wpisy smaczków (bez kopii logiki)");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /smaczki\/PanelZycia$/) && imp("src/ui/ProfilZawodnika.tsx", /smaczki\/PanelZycia$/), "ten sam panel „Życie” w karierze zawodnika i w profilu zawodnika menedżera");
  ok(imp("src/ui/Wiecej.tsx", /smaczki\/GaleriaKlubu$/) && imp("src/ui/zawodnik/SwiatZawodnika.tsx", /smaczki\/GaleriaKlubu$/), "ten sam ekran Galerii Sław w hubie „Więcej” i w zakładce „Świat”");
  ok(!pliki(path.join(GRA, "src/engine/smaczki")).some((f) => /karieraZawodnika/.test(importy(f).join(" "))), "engine/smaczki nie zależy od kodu trybu");
  ok(pliki(path.join(GRA, "src/engine/smaczki")).every((f) => !/Math\.random\(/.test(fs.readFileSync(f, "utf8"))), "smaczki bez Math.random (los z ziarna świata)");
  ok(osiagalne.has(path.join(GRA, "src/engine/smaczki/dzien.ts")) || /smaczki/.test(fs.readFileSync(path.join(GRA, "src/engine/dzien.ts"), "utf8")), "moduł smaczków osiągalny w świecie kariery zawodnika (wspólny dzień)");
  const S = require("../../src/engine/smaczki") as typeof import("../../src/engine/smaczki");
  ustawZiarno(2066); let zs = cisza(() => swiatDlaKreatora(SCIEZKA)); const kl0 = klubyStartowe(zs, "amator");
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Tomasz", nazwisko: "Codzienny", dataUr: `02.02.${zs.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 179, start: "amator", klubId: kl0[kl0.length - 1].klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete (ms as { karieraZawodnika?: unknown }).karieraZawodnika;
  const hid = (zs as unknown as { karieraZawodnika: { zawodnikId: string } }).karieraZawodnika.zawodnikId;
  const snap = (s: typeof zs) => { const o = S.stanSmaczkow(s).osoby[hid]; if (!o) return ""; const { nowe, log, decyzje, ...r } = o; void nowe; return r6({ ...r, log: log.map((l) => [l.d, l.kod, l.waga]), decyzje: decyzje.map((d) => ({ ...d, opis: "" })) }); }; // treść zdań: strażnik unikalności
  const krok = (s: typeof zs, d: number) => { s.licznikDni = (s.licznikDni ?? 0) + 1; if (s.okres) { s.okres.dzien++; if (s.okres.dzien > 40) s.okres = undefined; } else { s.dzien = d % 7; if (d % 7 === 6) s.kolejka = Math.min(s.kolejka + 1, 20); } cisza(() => S.smaczkiDnia(s)); };
  let rozne = -1; for (let d = 0; d < 120; d++) { krok(zs, d); krok(ms, d); if (rozne < 0 && snap(zs) !== snap(ms)) rozne = d; }
  ok(rozne < 0 && snap(zs).length > 500, `ten sam zawodnik w trybie zawodnika i menedżera: identyczny stan smaczków przez 120 dni${rozne >= 0 ? ` (różnica od dnia ${rozne})` : ""}`);
  ok(S.decydujeGracz(zs, hid) && !S.decydujeGracz(ms, hid), "jedyna różnica: kto decyduje w sprawach osobistych (gracz-piłkarz vs zawodnik AI)");
}

// ——— 21b. 2.0.6 B (podsekcja 21): smaczki 16–30, futsal i piłka plażowa — jeden silnik ———
function sekcjaSmaczkiB() {
  console.log("21b. Smaczki B (16–30) oraz futsal i plaża — jeden silnik w obu trybach");
  const m = swiatMenedzera(), z = swiatZawodnika(); const osiagalne = grafOsiagalnych();
  const FP = require("../../src/engine/futsalPlaza") as typeof import("../../src/engine/futsalPlaza");
  const KW = require("../../src/engine/smaczkiB/kadryWoj") as typeof import("../../src/engine/smaczkiB/kadryWoj");
  const WY = require("../../src/engine/smaczkiB/wyjazdy") as typeof import("../../src/engine/smaczkiB/wyjazdy");
  const PO = require("../../src/engine/smaczkiB/podatki") as typeof import("../../src/engine/smaczkiB/podatki");
  let n = 0; const rozne: string[] = [];
  for (const id of Object.keys(m.zawodnicy).slice(0, 800)) {
    const a = m.zawodnicy[id], b = z.zawodnicy[id]; if (!a?.klubId || !b) continue; n++;
    const f = (s: typeof m, x: typeof a) => JSON.stringify([FP.klauzula(s, x), FP.sekcjaFutsalu(s, x.klubId), FP.ocenaDyscypliny(x, "futsal"), FP.ocenaDyscypliny(x, "plaza"), KW.kategoriaKadryWoj(s, x), PO.pasek(x, "zlecenie", 3000, { brutto: 0, zus: 0 })]);
    if (f(m, a) !== f(z, b)) rozne.push(id);
  }
  ok(n > 100 && !rozne.length, `łączenie dyscyplin, ocena hali/plaży, kadra ZPN, podatki: te same wyniki w obu światach (${n} zawodników)`);
  const kl = Object.values(m.kluby).filter((k) => k.poziom >= 3).slice(0, 20); let pw = 0, pwr = 0;
  for (const k of kl) for (const r of kl) if (k.id !== r.id) { pw++; if (JSON.stringify(WY.planWyjazdu(m, k.id, r.id)) !== JSON.stringify(WY.planWyjazdu(z, k.id, r.id))) pwr++; }
  ok(pw > 0 && !pwr, `plan wyjazdu klubu — ten sam w obu światach (${pw} par)`);
  ok(osiagalne.has(path.join(GRA, "src/engine/smaczkiB/dzien.ts")) && osiagalne.has(path.join(GRA, "src/engine/futsalPlaza/dzien.ts")), "smaczki B i hala/plaża osiągalne z kariery zawodnika (przez silnik dnia)");
  const dzT = fs.readFileSync(path.join(GRA, "src/engine/dzien.ts"), "utf8");
  ok(/smaczkiBDnia\(s\)/.test(dzT) && /futsalPlazaDnia\(s,/.test(dzT), "jeden hak w silniku dnia dla obu trybów");
  ok(!KZ.some((f) => /function\s+\w*(Futsal|Plaz|Rytual|Podatk|Oboz)\w*\s*\(/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika bez własnych reguł hali/plaży, podatków, obozów i rytuałów");
}

// ——— 21c. 2.0.6: nawigacja kariery zawodnika = nawigacja kariery menedżera ———
function sekcjaMenuKariery() {
  console.log("21c. Menu kariery — ten sam komponent nawigacji w obu trybach, pełne nazwy na telefonie 360–430 px");
  const MK = require("../../src/ui/ds/menuKariery") as typeof import("../../src/ui/ds/menuKariery");
  const PU = require("../../src/ui/ds/pasekDolnyUklad") as typeof import("../../src/ui/ds/pasekDolnyUklad");
  const app = czytaj("App.tsx"), kzT = czytaj("src/ui/zawodnik/KarieraZawodnika.tsx");
  ok(imp("App.tsx", /ds\/pasekDolny$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/pasekDolny$/), "dolny pasek nawigacji (telefon): ten sam komponent ds/pasekDolny w karierze menedżera i zawodnika");
  ok(imp("App.tsx", /ds\/uklad$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/uklad$/) && /<BocznyPasek pozycje=/.test(app) && /<BocznyPasek pozycje=\{pozycjeMenu\}/.test(kzT), "boczny pasek (komputer, tablet poziomo): ten sam BocznyPasek z tymi samymi pozycjami co pasek dolny");
  ok(imp("App.tsx", /ds\/menuKariery$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/menuKariery$/), "menu obu karier z jednego modułu (ds/menuKariery)");
  ok(["src/ui/Wiecej.tsx", "src/ui/zawodnik/KarieraZawodnika.tsx", "src/ui/zawodnik/SwiatZawodnika.tsx"].every((f) => imp(f, /ds\/siatkaDzialow$/)), "hub „Więcej” (menedżer i zawodnik) i „Świat”: ta sama siatka działów (ds/siatkaDzialow)");
  ok(!/function\s+PasekZakladek\s*\(/.test(app) && !/<Zakladki opcje=\{zakladki\}/.test(kzT) && !KZ.some((f) => /accessibilityRole="tablist"/.test(fs.readFileSync(f, "utf8"))), "brak własnych kopii paska nawigacji w App.tsx i w kodzie kariery zawodnika");
  ok(MK.MENU_ZAWODNIKA.length === MK.MENU_MENEDZERA.length && MK.MENU_ZAWODNIKA[MK.MENU_ZAWODNIKA.length - 1][2] === "Więcej" && MK.MENU_MENEDZERA[MK.MENU_MENEDZERA.length - 1][2] === "Więcej", `ten sam układ menu: ${MK.MENU_MENEDZERA.length} pozycji, ostatnia „Więcej” (${MK.MENU_ZAWODNIKA.map((x) => x[2]).join(", ")})`);
  const wszystkie = new Set<string>([...MK.MENU_ZAWODNIKA.map((x) => x[0]), ...MK.DZIALY_ZAWODNIKA.map((d) => d.key)]);
  const brak = ["zawodnik", "szatnia", "zycie", "halaPlaza", "kontrakt", "kadra", "media", "sponsor", "kalendarz", "mecze", "tabela", "dziennik", "swiat"].filter((k) => !wszystkie.has(k));
  ok(!brak.length && MK.DZIALY_ZAWODNIKA.every((d) => MK.GRUPY_DZIALOW.includes(d.grupa)), `każdy dział kariery zawodnika osiągalny z menu albo z huba „Więcej”${brak.length ? ` (brak: ${brak.join(", ")})` : ""}`);
  const menu = { menedżer: MK.MENU_MENEDZERA.map((x) => x[2]), zawodnik: MK.MENU_ZAWODNIKA.map((x) => x[2]), "po karierze": MK.MENU_PO_KARIERZE.map((x) => x[2]) };
  for (const szer of [360, 375, 390, 393, 430]) for (const [n, et] of Object.entries(menu)) { const zle = PU.podpisyZaSzerokie(et, szer); const uk = PU.ukladPaska(et, szer); ok(!zle.length, `${n}, telefon ${szer} px: każdy podpis menu w całości (pole ${uk.miejsce.toFixed(0)} px, czcionka ${uk.czcionka} px)${zle.length ? ` — za szerokie: ${zle.join(", ")}` : ""}`); }
  for (const [n, et] of Object.entries(menu)) ok(!PU.podpisyZaSzerokie(et, 768, true).length, `${n}, tablet pionowo 768 px: podpisy w całości`);
  ok(PU.podpisyZaSzerokie(["Profil", "Szatnia", "Życie", "Hala i plaża", "Kontrakt", "Kadra", "Media", "Sponsor", "Kalendarz", "Mecze", "Tabela", "Dziennik", "Świat"], 390).length > 0, "kontrola: 13 zakładek w jednym rzędzie na 390 px nie mieści się (stary pasek 2.0.5) — miara działa");
  ok(!/numberOfLines/.test(czytaj("src/ui/ds/pasekDolny.tsx")), "dolny pasek bez obcinania podpisów (numberOfLines / „…”)");
  // 1.16: 360 px — przed dopasowaniem „Transfery” (menedżer) i „Kalendarz” (zawodnik) nie mieściły się (kontrola miary)
  ok(PU.podpisyZaSzerokieBezDopasowania(menu.menedżer, 360).includes("Transfery") && PU.podpisyZaSzerokieBezDopasowania(menu.zawodnik, 360).includes("Kalendarz"), "kontrola: bez dopasowania na 360 px „Transfery” i „Kalendarz” są za szerokie (stan 2.0.6) — miara działa");
  ok(/ukladPaska\(/.test(czytaj("src/ui/ds/pasekDolny.tsx")) && /u\.szer/.test(czytaj("src/ui/ds/pasekDolny.tsx")), "dolny pasek liczy czcionkę i odstęp z szerokości okna (ukladPaska) — ten sam wynik w web, Android i iOS");
  // Kibicownik: nazwa konta z jednym „@” (zrzut 2.0.5: „@@patrykropela”)
  const AU = require("../../src/engine/generatorSpolecznosci/autorzy") as typeof import("../../src/engine/generatorSpolecznosci/autorzy");
  const MD = require("../../src/engine/rozglos/media") as typeof import("../../src/engine/rozglos/media");
  ok(AU.handle("Patryk Ropela") === "@patrykropela" && AU.handle("@patrykropela") === "@patrykropela" && AU.handle(AU.handle("Ąę Łódź 9")) === AU.handle("Ąę Łódź 9"), "handle(): zawsze dokładnie jeden „@” (także dla wejścia z „@”)");
  ustawZiarno(2061); let zh = swiatDlaKreatora(SCIEZKA); const klh = klubyStartowe(zh, "amator")[0];
  zh = stworzKariereZawodnika(zh, { imie: "Patryk", nazwisko: "Ropela", dataUr: "05.05.2008", pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: klh.klubId });
  const mh = JSON.parse(JSON.stringify(zh)) as typeof zh; delete (mh as { karieraZawodnika?: unknown }).karieraZawodnika;
  const hidH = (zh as unknown as { karieraZawodnika: { zawodnikId: string } }).karieraZawodnika.zawodnikId;
  const wz = MD.widokMediow(zh, hidH), wm = MD.widokMediow(mh, hidH);
  ok(!!wz && /^@[^@]+$/.test(wz.handle) && wz.handle.startsWith("@patrykropela") && wz.handle === wm?.handle, `nagłówek Kibicownika: ${wz?.handle} (jeden „@”, ten sam w karierze zawodnika i u menedżera)`);
  ok(!/@\$\{handle\(/.test(czytaj("src/engine/rozglos/media.ts")), "media zawodnika nie doklejają drugiego „@” do handle()");
}

// ——— 25. łatka 1.16: grafika — obie kariery na wspólnym systemie wizualnym ———
function sekcjaGrafika116() {
  console.log("25. Grafika 1.16 — te same belki zakładek, ten sam dolny pasek i nagłówki okien w obu karierach");
  const MK = require("../../src/ui/ds/menuKariery") as typeof import("../../src/ui/ds/menuKariery");
  const BZ = require("../../src/ui/zawodnik/belkiZakladek") as typeof import("../../src/ui/zawodnik/belkiZakladek");
  const kzT = czytaj("src/ui/zawodnik/KarieraZawodnika.tsx");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/ekrany$/) && /<NaglowekZakladki\b/.test(kzT) && /belkaZakladkiZawodnika\(s, zak\)/.test(kzT), "kariera zawodnika: belka zakładki = NaglowekZakladki (ten sam komponent co Pulpit, Skład, Tabela, Terminarz, Transfery, Więcej menedżera)");
  ok(["src/ui/Pulpit.tsx", "src/ui/Sklad.tsx", "src/ui/Tabela.tsx", "src/ui/Terminarz.tsx", "src/ui/Transfery.tsx", "src/ui/Wiecej.tsx"].every((f) => /<NaglowekZakladki\b/.test(czytaj(f))), "kariera menedżera: każda zakładka dolnego paska ma NaglowekZakladki");
  ustawZiarno(1161); let zb = swiatDlaKreatora(SCIEZKA); const klb = klubyStartowe(zb, "amator")[0];
  zb = stworzKariereZawodnika(zb, { imie: "Adam", nazwisko: "Belka", dataUr: "03.03.2007", pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: klb.klubId });
  const wszystkie = [...new Set<string>([...MK.MENU_ZAWODNIKA.map((x) => x[0]), ...MK.DZIALY_ZAWODNIKA.map((d) => d.key), ...MK.MENU_PO_KARIERZE.map((x) => x[0])])] as import("../../src/ui/ds/menuKariery").ZakZawodnika[];
  const bezBelki: string[] = [], zleLiczby: string[] = [];
  for (const zak of wszystkie) try { BZ.belkaZakladkiZawodnika(zb, zak); } catch { /* zgłosi pętla niżej */ } // leniwe rejestry (portfel, rozgłos) jak w panelach
  const przed = JSON.stringify(zb);
  for (const zak of wszystkie) {
    let b: ReturnType<typeof BZ.belkaZakladkiZawodnika> = null;
    try { b = BZ.belkaZakladkiZawodnika(zb, zak); } catch (e) { bezBelki.push(`${zak} (wyjątek: ${String(e).slice(0, 80)})`); continue; }
    if (!b) { if (!BZ.ZAKLADKI_Z_WLASNA_BELKA.includes(zak)) bezBelki.push(zak); continue; }
    if (!b.tytul || !b.nadtytul || b.statystyki.length > 4 || b.statystyki.some((x) => x.v === "" || x.v == null || /NaN|undefined/.test(String(x.v)))) zleLiczby.push(`${zak}: ${JSON.stringify(b.statystyki)}`);
  }
  ok(!bezBelki.length, `każda zakładka kariery zawodnika (${wszystkie.length}) ma belkę albo wspólny ekran z belką (Tabela)${bezBelki.length ? ` — brak: ${bezBelki.join(", ")}` : ""}`);
  ok(!zleLiczby.length, `belki: tytuł, nadtytuł i 0–4 poprawne liczby${zleLiczby.length ? ` — ${zleLiczby.join(" | ")}` : ""}`);
  ok(JSON.stringify(zb) === przed, "belki nie zmieniają stanu gry (selektor; jedynie leniwe rejestry tych samych modułów co panele)");
  const bzT = czytaj("src/ui/zawodnik/belkiZakladek.ts");
  ok(!/from "react-native"/.test(bzT) && /engine\/karieraZawodnika\/selektory/.test(bzT) && /engine\/kontrakty/.test(bzT) && /engine\/rozglos/.test(bzT), "liczby belek z silnika wspólnego (selektory kariery, kontrakty, rozgłos) — bez własnych reguł");
  ok(czytaj("src/ui/ds/ekrany.tsx").includes('export { kwotaSkrot } from "./kwota"'), "jeden skrót kwot w paskach liczb (ds/kwota) dla obu karier");
  ok(["src/ui/EdytorZawodnika.tsx", "src/ui/ZapiszGre.tsx", "src/ui/KapitanowieWybor.tsx", "src/ui/EdytorKlubu.tsx", "src/ui/herbWlasny/PanelHerbuWlasnego.tsx", "src/ui/KartaDnia.tsx", "src/ui/wizerunek/EdytorKadru.tsx"].every((f) => (/<NaglowekArkusza\b/.test(czytaj(f)) || /<ArkuszEkranu\b[\s\S]*?\btytul=/.test(czytaj(f))) && !/style=\{st\.tytul\}>/.test(czytaj(f))), "okna edytorów, zapisu, kapitanów i własnego herbu: NaglowekArkusza z ✕ 44 px (wprost albo przez wspólny ArkuszEkranu, P10)");
  const PU = require("../../src/ui/ds/pasekDolnyUklad") as typeof import("../../src/ui/ds/pasekDolnyUklad");
  for (const szer of [320, 340, 360]) for (const [n, et] of [["menedżer", MK.MENU_MENEDZERA.map((x) => x[2])], ["zawodnik", MK.MENU_ZAWODNIKA.map((x) => x[2])]] as const) {
    const uk = PU.ukladPaska([...et], szer); ok(!PU.podpisyZaSzerokie([...et], szer).length && uk.czcionka >= 8.5, `${n} ${szer} px: podpisy w całości (czcionka ${uk.czcionka} px, odstęp pola ${uk.paddingPola} px)`);
  }
}

/** 24. Łatka 1.15: sztab, sceny rozmów 3D, napisy i numery na strojach — jeden silnik. */
async function sekcjaSztab115() {
  console.log("\n24. Sztab, konferencje 3D, napisy na strojach (łatka 1.15) — te same funkcje i wyniki w obu trybach");
  const { kartaSztabu, terminySztabu, osobaSztabuMeczu, trenerGrupyZawodnika } = await import("../../src/engine/generatorSztabu/sztabWGrze");
  const { numeryMeczowe, nadrukiDruzyny, sliniakUZawodnika } = await import("../../src/engine/kompletMeczowy/nadruki");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(1150, "zawodnik");
  const dzis = new Date(s.sezon, 6, 15);
  const sztabStan = (x: StanGry) => { const kid = x.mojKlub; const ai = Object.keys(x.kluby).filter((k) => k !== kid).sort().slice(0, 4);
    return JSON.stringify({ o: (x.personel?.osoby ?? []).map((o) => [o.id, o.rola, o.kw, o.zadowolenie, o.kurs?.dniZostalo ?? null]), k: kartaSztabu(x, kid).map((w) => [w.id, w.tytul, w.licencja, w.wplyw]),
      ai: ai.map((k) => kartaSztabu(x, k).map((w) => [w.id, w.wplyw])), t: terminySztabu(x, dzis).map((w) => [+w.data, w.tekst]),
      l: (["asystent", "kierownik", "fizjo", "lekarz"] as const).map((r) => osobaSztabuMeczu(x, kid, r)?.dna ?? null) }); };
  const w = krokWKrok(s, (_x, i) => (i < 35 ? "dzien" : null), 11500, sztabStan, { losZgodny: true });
  ok(!!s.karieraZawodnika?.wersja && w.rozne === 0 && w.zgodneZmiany >= 1, `krok w krok (${w.kroki} dni, identycznych zmian ${w.zgodneZmiany}): ten sam personel, karta sztabu (licencje, wpływ), terminy sztabu i ludzie na ławce w obu trybach`);
  const kid = s.mojKlub; const m = JSON.parse(JSON.stringify(s)) as StanGry; delete m.karieraZawodnika;
  ok(r6(kartaSztabu(s, kid)) === r6(kartaSztabu(m, kid)) && kartaSztabu(s, kid).length > 0, `karta sztabu klubu zawodnika = karta sztabu u menedżera (${kartaSztabu(s, kid).length} osób)`);
  const juniorzy = Object.values(s.zawodnicy).filter((z) => z.klubId === kid && z.wiek <= 19).slice(0, 5);
  ok(juniorzy.every((z) => r6(trenerGrupyZawodnika(s, z)) === r6(trenerGrupyZawodnika(m, z))), `trener grupy młodzieżowej juniora — ten sam w obu trybach (${juniorzy.length} juniorów)`);
  const kl = s.kluby[kid]; const lista = kl.zawodnicy.slice(0, 18);
  const nad = nadrukiDruzyny(kid, s.sezon, kl.poziom, s.ligi[kl.poziom - 1]?.nazwa);
  ok(r6([...numeryMeczowe(nad, lista.slice(0, 11), lista.slice(11), (x) => s.zawodnicy[x]).entries()]) === r6([...numeryMeczowe(nad, lista.slice(0, 11), lista.slice(11), (x) => m.zawodnicy[x]).entries()]), `numery na koszulkach w meczu (${nad.numery}) — te same w obu trybach`);
  ok(!sliniakUZawodnika("pucharPolski", 17) && sliniakUZawodnika("pucharPolski", 18) && sliniakUZawodnika("liga", 17), "śliniak: STS PP/Superpuchar nie u niepełnoletnich — jedna reguła dla obu trybów");
  const kod = fs.readFileSync(path.join(GRA, "src/engine/generatorSztabu/sztabWGrze.ts"), "utf8").replace(/\/\/.*$/gm, "");
  ok(!/karieraZawodnika|trybGry|Math\.random/.test(kod), "generatorSztabu/sztabWGrze nie rozróżnia trybów i nie losuje poza ziarnem");
  ok(imp("src/ui/zawodnik/SzatniaZawodnika.tsx", /sztab\/KartaSztabu$/) && imp("src/ui/WidokKlubu.tsx", /sztab\/KartaSztabu$/), "karta sztabu: ten sam komponent w karierze zawodnika (Szatnia) i u menedżera (widok klubu)");
  ok(imp("src/ui/zawodnik/SzatniaZawodnika.tsx", /szatnia\/Rozmowa3DScena$/) && imp("src/ui/szatnia/ProsbaDoMenedzera.tsx", /Rozmowa3DScena$/), "rozmowa z trenerem w 3D: ta sama scena w obu trybach");
  ok(imp("src/ui/rozglos/PanelRozglosu.tsx", /Wywiad3D$/) && /Konferencja3DLeniwa/.test(czytaj("src/ui/rozglos/Wywiad3D.tsx")), "wywiad po meczu w 3D (scena konferencji z zawodnikiem) we wspólnym panelu mediów");
  ok(imp("src/ui/three/Mecz3D.tsx", /generatorSztabu\/sztabWGrze$/) && imp("src/ui/three/Mecz3D.tsx", /kompletMeczowy\/nadruki$/), "mecz 3D (jeden dla obu trybów): ludzie sztabu z karty sztabu, numery wg protokołu, śliniak wg wieku");
}

/** 24 (kadry). Łatka 1.15 w trybie kadr: mecz reprezentacji 3D, nadruki i numery kadry, sceny rozmów 3D — ten sam silnik
 *  co w karierze menedżera i zawodnika (bez własnych kopii w kodzie reprezentacji). */
async function sekcjaKadry115() {
  console.log("\n24 (kadry). Tryb kadr — mecz 3D, nadruki i numery reprezentacji, sceny rozmów 3D z jednego silnika");
  const { numeryKadry, sliniakUZawodnika } = await import("../../src/engine/kompletMeczowy/nadruki");
  const { zasadyReklam } = await import("../../src/engine/generatorReklamStroju/zasady");
  const { napisNaKoszulce } = await import("../../src/engine/napisKoszulki");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(1152, "zawodnik"); const m = JSON.parse(JSON.stringify(s)) as StanGry; delete m.karieraZawodnika;
  // ekran reprezentacji i mecz kadry 3D: te same komponenty w obu karierach, mecz przez wspólny Mecz3D
  ok(["src/ui/Wiecej.tsx", "src/ui/zawodnik/SwiatZawodnika.tsx"].every((f) => /import\("\.\.?\/(\.\.\/)?reprezentacje\/EkranReprezentacji"\)/.test(czytaj(f))), /* leniwe import() */ "ekran reprezentacji: ten sam komponent u menedżera (Więcej) i zawodnika (Świat)");
  ok(imp("src/ui/reprezentacje/MeczSwiata3D.tsx", /\.\.\/MeczNaZywo$/) && imp("src/ui/MeczNaZywo.tsx", /three\/Mecz3D|Mecz3D/) || /Mecz3D/.test(czytaj("src/ui/MeczNaZywo.tsx")), "mecz kadry 3D: MeczSwiata3D → MeczNaZywo → Mecz3D (ten sam silnik meczu co w lidze)");
  ok(imp("src/ui/reprezentacje/swiat3d.ts", /kompletMeczowy\/nadruki$/) && /numeryKadry\(/.test(czytaj("src/ui/reprezentacje/swiat3d.ts")), "numery kadry w meczu 3D z kompletMeczowy/nadruki (numeryKadry) — ta sama funkcja co w klubach");
  ok(/zawszeNapis: true/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /naszywkiProjektu[\s\S]{0,600}rodzaj === "reprezentacja"\) w\.numerPrzod = true/.test(czytaj("src/ui/naszywkiObraz.ts")), "stroje kadry w 3D: napis nad numerem zawsze, numer z przodu (naszywkiProjektu) — wspólny malarz strojów");
  const zr = zasadyReklam({ rodzaj: "reprezentacja" } as never);
  ok(!zr.miejsca.length && zr.maxPrzod === 0 && zr.maxTyl === 0, "reprezentacje: zero reklam na strojach (bez sponsora na piersi i śliniaka) — jedna reguła generatora reklam");
  ok(sliniakUZawodnika("reprezentacja", 17) === sliniakUZawodnika("reprezentacja", 25), "śliniak w kadrze nie zależy od wieku (brak reklam) — ta sama funkcja co w klubach");
  // powołani zawodnicy świata: ten sam napis i te same numery kadry w obu trybach
  const pol = Object.values(s.zawodnicy).filter((z) => (z.kraj ?? "Polska") === "Polska" && z.klubId).sort((a, b) => b.umiej - a.umiej).slice(0, 26);
  const lista = (x: StanGry) => pol.map((z) => ({ nr: x.zawodnicy[z.id]?.numer, poz: x.zawodnicy[z.id]?.poz }));
  const nA = numeryKadry(lista(s)), nB = numeryKadry(lista(m));
  ok(pol.length >= 20 && r6(nA) === r6(nB) && new Set(nA).size === nA.length && nA.every((n) => n >= 1 && n <= 99), `numery kadry (${pol.length} powołanych): bez dubli, 1–99, identyczne w obu trybach`);
  const napisy = (x: StanGry) => pol.map((z) => napisNaKoszulce(x.zawodnicy[z.id], { poziom: 1, zawszeNapis: true }));
  ok(napisy(s).every(Boolean) && r6(napisy(s)) === r6(napisy(m)), "napisy na plecach kadrowiczów: zawsze obecne i identyczne w obu trybach (także napis wybrany w kreatorze)");
  // sceny rozmów 3D: kadra korzysta ze wspólnych scen (wywiad i rozmowa) — kod reprezentacji nie ma własnych scen konferencji
  const rep = pliki(path.join(GRA, "src/ui/reprezentacje"));
  ok(!rep.some((f) => /new THREE\.Scene|Konferencja3D|Rozmowa3D/.test(fs.readFileSync(f, "utf8")) && !/swiat3d\.ts$/.test(f)), "kod reprezentacji bez własnych scen konferencji/rozmów 3D (wspólne: Konferencja3D, Rozmowa3D, Wywiad3D)");
  ok(imp("src/ui/rozglos/PanelRozglosu.tsx", /Wywiad3D$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /rozglos\/PanelRozglosu$/) || /PanelRozglosu/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "wywiad 3D powołanego zawodnika — ten sam panel mediów i scena w obu karierach");
  ok(/krokAutoJakosci\(/.test(czytaj("src/ui/three/Konferencja3D.tsx")) && /krokAutoJakosci\(/.test(czytaj("src/ui/three/Rozmowa3D.tsx")), "auto-jakość scen rozmów 3D — jedna implementacja (zywePostacie/autoJakosc) dla klubów i kadr");
}

/** 26. Łatka 1.17: przepisy 2026/27 — jeden silnik dla menedżera i kariery zawodnika. */
async function sekcjaPrzepisy117() {
  console.log("\n26. Przepisy 2026/27 (łatka 1.17) — te same funkcje i wyniki w obu trybach");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const { regulaZmian, rezerwowiPzpn } = await import("../../src/engine/zmiany");
  const { zasadyZmian } = await import("../../src/engine/meczNaZywo");
  const { blokadaZmianyKlubu } = await import("../../src/engine/transfery");
  const { ekwiwalentPZPN, ligaKlubuZawodnika } = await import("../../src/engine/sezon");
  const { brakPolakow, ileSpozaUE, mozeGracWSeniorach } = await import("../../src/engine/mecz");
  const { brakiLicencyjne } = await import("../../src/engine/przepisyPzpn/licencjaCykl");
  const { uprawnionyPJS } = await import("../../src/engine/mlodziezowiec20");
  const { karaZaNapomnieniePzpn, poDrugiejZoltej } = await import("../../src/engine/generatorDyscypliny/przepisy");
  const s = swiatKariery(1170, "zawodnik"); const kid = s.mojKlub; const m = JSON.parse(JSON.stringify(s)) as StanGry; delete m.karieraZawodnika;
  const p = s.kluby[kid].poziom; const ids = s.kluby[kid].zawodnicy;
  ok(!!s.karieraZawodnika && r6([regulaZmian(s, p, true, true), regulaZmian(s, p, false, false), zasadyZmian(s)]) === r6([regulaZmian(m, p, true, true), regulaZmian(m, p, false, false), zasadyZmian(m)]) && zasadyZmian(s).lawka === rezerwowiPzpn(p),
    `zmiany, dogrywka i ławka (${zasadyZmian(s).lawka}) — te same w obu trybach`);
  const inny = Object.keys(s.kluby).filter((k) => k !== kid).sort()[0];
  const blok = (x: StanGry) => ids.map((id) => blokadaZmianyKlubu(x, x.zawodnicy[id], inny, { okno: false, dzien: new Date(x.sezon + 1, 3, 2) }));
  ok(r6(blok(s)) === r6(blok(m)), "blokady zmiany klubu (okno, 3 kluby, dyskwalifikacja) — te same w obu trybach");
  const ekw = (x: StanGry) => ids.map((id) => { const z = x.zawodnicy[id]; return ekwiwalentPZPN(z.wiek, p, x.ligi[p - 1]?.nazwa ?? "", ligaKlubuZawodnika(x, z)); });
  ok(r6(ekw(s)) === r6(ekw(m)), "ekwiwalent za wychowanka (z ligą klubu odstępującego) — ten sam w obu trybach");
  ok(r6([brakPolakow(s, kid), ileSpozaUE(s, ids, p), ids.map((id) => mozeGracWSeniorach(s.zawodnicy[id])), ids.map((id) => uprawnionyPJS(s, s.zawodnicy[id]))])
    === r6([brakPolakow(m, kid), ileSpozaUE(m, ids, p), ids.map((id) => mozeGracWSeniorach(m.zawodnicy[id])), ids.map((id) => uprawnionyPJS(m, m.zawodnicy[id]))]), "limit Polaków / spoza UE, wiek w seniorach, PJS — te same w obu trybach");
  ok(r6(brakiLicencyjne(s)) === r6(brakiLicencyjne(m)), "braki licencyjne (luksy, monitoring, sektor gości, młodzież) — te same w obu trybach");
  ok(poDrugiejZoltej(2, 0).kartki === 4 && karaZaNapomnieniePzpn(2, 3) === 300, "kartki: druga żółta i taryfa R123 — jedna funkcja (bez parametru trybu)");
  const kod = czytaj("src/engine/przepisyGry2026.ts").replace(/\/\/.*$/gm, "");
  ok(!/karieraZawodnika|trybGry|Math\.random/.test(kod), "przepisyGry2026 nie rozróżnia trybów i nie losuje");
  ok(/blokadaZmianyKlubu/.test(czytaj("src/engine/kontrakty/oferty.ts")) && /blokadaZmianyKlubu/.test(czytaj("src/engine/transfery.ts")), "blokada zmiany klubu: ta sama funkcja w ofercie menedżera i w ofercie dla zawodnika");
}

// ——— 21 = 21 + 21b + 21c (łatka 2.0.6) ———
function sekcja21() { sekcjaSmaczki(); sekcjaSmaczkiB(); sekcjaMenuKariery(); }

/** 22. Łatka 1.13: żywy świat + asystent AUTO A–Z. */
function sekcjaZywySwiat() {
  console.log("22. Łatka 1.13 — żywy świat i asystent AUTO A–Z: jeden moduł w obu trybach i w kadrach");
  const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
  ok(imp("src/engine/dzien.ts", /^\.\/kronikaSwiata$/) && /kronikaDnia\(s\)/.test(czytaj("src/engine/dzien.ts")) && imp("src/engine/sezon.ts", /^\.\/kronikaSwiata$/) && /kronikaSezonu\(s\)/.test(czytaj("src/engine/sezon.ts")), "kronika żywego świata: dalejDzien i nowySezon (oba tryby, ten sam świat)");
  ok(imp("src/engine/karieraZawodnika/dzien.ts", /kronikaSwiata$/) && !KZ.some((f) => /function\s+(kronikaDnia|kronikaSezonu|przegladSwiata)\b/.test(fs.readFileSync(f, "utf8"))), "dziennik zawodnika czyta wiadomości kroniki (PREFIKS_KRONIKI) — bez kopii logiki w karieraZawodnika/");
  const osiagalne = grafOsiagalnych();
  ok(osiagalne.has(path.join(GRA, "src/engine/kronikaSwiata/index.ts")) && osiagalne.has(path.join(GRA, "src/engine/generatorTaktyki/druzynaAZ.ts")) && osiagalne.has(path.join(GRA, "src/engine/generatorReprezentacji/naZywo.ts")), "kronikaSwiata, druzynaAZ i mecz kadry na żywo osiągalne z kariery zawodnika");
  const ta = czytaj("src/engine/generatorTaktyki/index.ts");
  ok((ta.match(/ustawDruzyneAZ\(s/g) ?? []).length >= 2 && /hakiAsystenta\.kadra = [^\n]*ustawKadreAZ/.test(ta) && /hakiAsystenta\.zmianyLive = zmianyAsystentaLive/.test(ta), "asystentTaktyki, asystentMeczu i hak kadry idą przez ustawDruzyneAZ / ustawKadreAZ (jedna droga A–Z)");
  ok(/hakiAsystenta\.kadra/.test(czytaj("src/engine/generatorReprezentacji/mecz.ts")) && /hakiAsystenta\.kadra/.test(czytaj("src/engine/generatorReprezentacji/naZywo.ts")) && !/skladKadry\(/.test(czytaj("src/engine/generatorReprezentacji/mecz.ts") + czytaj("src/engine/generatorReprezentacji/naZywo.ts")), "kadry (selekcjoner AI, gracz z AUTO, mecz kadry na żywo) — skład i role z asystenta A–Z, bez własnego doboru");
  const km = czytaj("src/engine/karieraZawodnika/mecz.ts");
  ok(/rodzaj === "kadra"/.test(km) && /meczPucharuJun\(/.test(km) && /przygotujKadreNaZywo\(/.test(km) && /zapiszKadreNaZywo\(/.test(km) && !/rozpocznijMeczNaZywo\(/.test(km.replace(/export function startMeczuZawodnika[\s\S]*?\n}\n/, "")), "puchar juniorów i mecz kadry: ta sama droga meczu dnia (meczNaZywoDnia → przygotujMeczZawodnika → MeczNaZywo → zakonczMeczZawodnika)");
  // ten sam świat → ta sama drużyna AUTO w karierze menedżera i zawodnika (różni się tylko „kto decyduje”)
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ustawZiarno(1313); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Artur", nazwisko: "Automatyczny", dataUr: `03.03.${zs.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const rywal = zs.ligi[zs.kluby[zs.mojKlub].poziom - 1].kluby.find((x) => x !== zs.mojKlub)!;
  const dz = cisza(() => ustawDruzyneAZ(zs, { rywalId: rywal })).druzyna, dm = cisza(() => ustawDruzyneAZ(ms, { rywalId: rywal })).druzyna;
  const bez = (d: typeof dz) => JSON.stringify({ ...d, tryb: undefined });
  ok(dz.tryb === "zawodnik" && dm.tryb === "menedzer" && bez(dz) === bez(dm), `ten sam świat i klub → identyczna drużyna AUTO A–Z (formacja ${dz.formacja}, XI, ławka ${dz.lawka.length}, role, zmiany) w obu trybach`);
  ok(kontrolaDruzynyAZ(zs, dz).length === 0, `drużyna trenera AI w karierze zawodnika przechodzi kontrolę A–Z${kontrolaDruzynyAZ(zs, dz).length ? `: ${kontrolaDruzynyAZ(zs, dz).join("; ")}` : ""}`);
}
// ——— 23. łatka 1.14: jeden przełom sezonu dla obu trybów ———
/** 23. Łatka 1.14: jeden przełom sezonu dla obu trybów; pamięć modułów czyszczona przy nowej grze i wczytaniu. */
function sekcjaPrzelom114() {
  console.log("23. Łatka 1.14 — przełom sezonu: ten sam kod w karierze menedżera i zawodnika");
  const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
  ok(imp("src/engine/dzien.ts", /^\.\/przelomSezonu$/) && imp("src/engine/karieraZawodnika/dzien.ts", /^\.\.\/przelomSezonu$/) && imp("src/engine/karieraZawodnika/koniec.ts", /^\.\.\/przelomSezonu$/), "dzień menedżera, dzień zawodnika i dzień po karierze importują wspólny przełom (engine/przelomSezonu)");
  ok(!KZ.some((f) => /\bnowySezon\(/.test(fs.readFileSync(f, "utf8"))) && !/\bnowySezon\(/.test(czytaj("src/ui/Pulpit.tsx")), "żaden kod trybu (KZ, pulpit menedżera) nie woła nowySezon bezpośrednio");
  ok(/czasNaPrzelom\(s\) && !s\.karieraZawodnika\) \{ przelomSezonuMenedzera\(s\)/.test(czytaj("src/engine/dzien.ts")) && /przelomSezonuMenedzera\(s\); w\.dni\+\+/.test(czytaj("src/engine/dzien.ts")), "kalendarz menedżera („Dalej”, „Do meczu”, przewijanie) sam przechodzi przez przełom — przycisk na pulpicie to tylko skrót");
  ok(imp("src/engine/swiat.ts", /^\.\/resetModulow$/) && imp("src/ui/zapis.ts", /resetModulow$/), "nowa gra i wczytanie zapisu czyszczą pamięć modułów (oba tryby)");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ustawZiarno(1414); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Przełomowy", dataUr: `03.03.${zs.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  zs.koniecSezonu = true; ms.koniecSezonu = true; const sez0 = zs.sezon;
  ustawZiarno(77); const rz = cisza(() => dalejDzienZawodnika(zs));
  ustawZiarno(77); cisza(() => dalejDzien(ms));
  ok(rz.typ === "nowySezon" && zs.sezon === sez0 + 1 && zs.ostatniPrzelom?.tryb === "zawodnik", `kariera zawodnika: „Dalej” po ostatniej kolejce → sezon ${zs.sezon}/${(zs.sezon + 1) % 100} (wspólny przełom, tryb zawodnik)`);
  ok(ms.sezon === sez0 + 1 && ms.ostatniPrzelom?.tryb === "menedzer" && !ms.koniecSezonu && /^Nowy sezon/.test(ms.raportyDni?.[0]?.tytul ?? ""), `kariera menedżera: „Dalej” po ostatniej kolejce → sezon ${ms.sezon}/${(ms.sezon + 1) % 100} bez przycisku (raport dnia „${ms.raportyDni?.[0]?.tytul ?? "—"}”)`);
  // skład lig zależy od losowań przełomu (baraże, nabór) — tryby różnią się krokami gracza przed przełomem (cele zawodnika),
  // więc porównujemy strukturę: te same rozgrywki, te same liczebności, nowe terminarze
  const ligi = (s: typeof zs) => JSON.stringify(s.ligi.map((l) => [l.nazwa, l.kluby.length, l.terminarz.length, (l.wyniki ?? []).filter((k) => k?.length).length]));
  ok(ligi(zs) === ligi(ms), "ten sam świat → ta sama struktura nowego sezonu w obu trybach (rozgrywki, liczba drużyn, nowe terminarze bez wyników)");
}

// ——— 27. łatka 1.19 B: silnik i balans — jeden kod w obu trybach i w kadrach ———
async function sekcjaLatka119() {
  console.log("27. Łatka 1.19 B — telebim, selekcjoner kadry A, CLJ, pamięć modułów, smaczki AI, media: jeden silnik");
  const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { kosztObiektuKlubu } = await import("../../src/engine/sezon");
  const SEL = await import("../../src/engine/generatorReprezentacji/selekcjoner");
  const L2R = await import("../../src/engine/lista2Reszta");
  const SAI = await import("../../src/engine/rownowaga/smaczkiAI");
  const { prawdziweMedium } = await import("../../src/engine/mediaFikcyjne");
  const { ileModulowZPamiecia } = await import("../../src/engine/resetModulow");
  ustawZiarno(2719); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Bartosz", nazwisko: "Balansowy", dataUr: `03.03.${zs.sezon - 20}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const kz = zs.kluby[zs.mojKlub], km = ms.kluby[ms.mojKlub];
  ok(kosztObiektuKlubu(kz, "telebim") === kosztObiektuKlubu(km, "telebim") && kosztObiektuKlubu(kz, "telebim") >= 30_000, `17: koszt telebimu w klubie ${kz.nazwa} ten sam w obu trybach (${kosztObiektuKlubu(kz, "telebim")} zł) i nie spada do kilkuset zł`);
  ok(!SEL.prowadziKlub(zs) && SEL.prowadziKlub(ms) && !SEL.moznaProwadzic(ms, "A").ok && [...SEL.trenerzyKlubow(zs)].join("|") === [...SEL.trenerzyKlubow(ms)].join("|"),
    "19: jedna reguła kadry A — trener klubu (menedżer) bez oferty, zawodnik nie jest trenerem; ten sam świat → ci sami trenerzy klubów (kontrola selekcjonera AI)");
  ok(imp("src/engine/generatorReprezentacji/studio.ts", /^\.\/selekcjoner$/) && /rozdzielKadreAOdKlubu\(s, st\)/.test(czytaj("src/engine/generatorReprezentacji/selekcjoner.ts")), "19: rozdzielenie kadry A od klubu w zmianie sezonu reprezentacji (studio → selekcjoner) — wspólne dla trybów");
  const g = grafOsiagalnych();
  ok(g.has(path.join(GRA, "src/engine/lista2Reszta/index.ts")) && g.has(path.join(GRA, "src/engine/rownowaga/smaczkiAI.ts")) && g.has(path.join(GRA, "src/engine/mediaFikcyjne.ts")), "20/18/39: lista2Reszta (CLJ), rownowaga/smaczkiAI i mediaFikcyjne osiągalne z kariery zawodnika");
  ok(L2R.walkowerCLJ(JSON.parse(JSON.stringify(zs)), "U19") === L2R.walkowerCLJ(JSON.parse(JSON.stringify(ms)), "U19"), "20: walkower CLJ — ta sama funkcja i ten sam wynik w obu trybach");
  const z1 = zs.zawodnicy[kz.zawodnicy[1]], z2 = ms.zawodnicy[km.zawodnicy[1]];
  const { stanSmaczkow } = await import("../../src/engine/smaczki/stan"); stanSmaczkow(zs); stanSmaczkow(ms); // stan smaczków jak po pierwszym dniu (oba tryby)
  SAI.notujSmaczekKadry(zs, z1, 4, 0.1); SAI.notujSmaczekKadry(ms, z2, 4, 0.1);
  ok(JSON.stringify(SAI.bilansSmaczkowKadry(zs)) === JSON.stringify(SAI.bilansSmaczkowKadry(ms)) && SAI.bilansSmaczkowKadry(zs).morale > 0, "18: bilans smaczków kadry klubu gracza liczony tak samo w obu trybach");
  const ai = zs.ligi[kz.poziom - 1].kluby.find((x) => x !== zs.mojKlub)!;
  SAI.smaczkiTygodniaAI(zs, zs.kluby[ai]); SAI.smaczkiTygodniaAI(ms, ms.kluby[ai]);
  ok(JSON.stringify(zs.kluby[ai].zawodnicy.map((id) => [zs.zawodnicy[id].morale, zs.zawodnicy[id].forma])) === JSON.stringify(ms.kluby[ai].zawodnicy.map((id) => [ms.zawodnicy[id].morale, ms.zawodnicy[id].forma])), "18: klub AI dostaje to samo wyrównanie w obu trybach");
  ok(ileModulowZPamiecia() >= 30 && imp("src/engine/swiat.ts", /^\.\/resetModulow$/) && imp("src/ui/zapis.ts", /resetModulow$/), `21: ${ileModulowZPamiecia()} modułów czyści pamięć przy nowej grze i wczytaniu — obie kariery tą samą drogą`);
  ok(!/PRAWDZIWE_MEDIA = \//.test(czytaj("src/engine/generatorSpolecznosci/kanal.ts")) && prawdziweMedium("Przegląd Sportowy") && !KZ.some((f) => /Przegląd Sportowy|Przegląd Piłkarski/.test(fs.readFileSync(f, "utf8"))), "39: jeden strażnik mediów (mediaFikcyjne) — kariera zawodnika nie ma własnej listy redakcji z prawdziwymi tytułami");
}

// ——— 28. łatka 1.17.1: skaner twarzy — jeden moduł we wszystkich 3 kreatorach ———
function sekcjaSkaner() {
  // ten sam edytor wyglądu (z przyciskiem skanera) w kreatorze zawodnika (kariera zawodnika), edytorze/kreatorze zawodnika
  // kariery menedżera i kreatorze menedżera
  ok(imp("src/ui/zawodnik/EdytorWygladu.tsx", /skaner\/PrzyciskSkanera$/) && /<PrzyciskSkanera /.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")), "skaner w EdytorWygladu (wspólny edytor wyglądu)");
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /KreatorWygladu$/) && /<EdytorWygladuKreatora /.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "kariera zawodnika: kreator zawodnika → EdytorWygladuKreatora → EdytorWygladu (skaner)");
  ok(imp("src/ui/EdytorZawodnika.tsx", /KreatorWygladu$/) && /<EdytorWygladuKreatora /.test(czytaj("src/ui/EdytorZawodnika.tsx")), "kariera menedżera: kreator/edytor zawodnika → EdytorWygladuKreatora → EdytorWygladu (skaner)");
  ok(imp("src/ui/trener/KreatorMenedzera.tsx", /zawodnik\/EdytorWygladu$/) && /<EdytorWygladu /.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")), "kreator menedżera → EdytorWygladu (skaner)");
  ok(/<EdytorWygladu /.test(czytaj("src/ui/zawodnik/KreatorWygladu.tsx")), "EdytorWygladuKreatora renderuje ten sam EdytorWygladu");
  // jeden moduł: silnik engine/skanerTwarzy używany tylko przez ui/skaner (i testery)
  const uzycia: string[] = [];
  (function chodz(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) chodz(p); else if (/\.tsx?$/.test(e.name) && importy(p).some((i) => /skanerTwarzy(\/|$)/.test(i))) uzycia.push(path.relative(GRA, p)); } })(path.join(GRA, "src"));
  ok(uzycia.length > 0 && uzycia.every((f) => f.startsWith("src/ui/skaner/") || f.startsWith("src/engine/skanerTwarzy/")), `silnik skanera importują tylko ui/skaner i sam moduł (${uzycia.length} plików)`);
  ok(!/document|window|HTMLCanvas/.test(fs.readdirSync(path.join(GRA, "src/engine/skanerTwarzy")).map((f) => czytaj("src/engine/skanerTwarzy/" + f).replace(/\/\/.*$/gm, "")).join("\n")), "silnik skanera bez DOM (przenośny pod aplikację natywną)");
  ok(!skanerDostepny(), "bez przeglądarki (ścieżka natywna) przycisk skanera ukryty — kreator jak dotąd");
  ok(/skanerDostepny\(\)\) return null/.test(czytaj("src/ui/skaner/PrzyciskSkanera.tsx")), "PrzyciskSkanera nie renderuje się, gdy skaner niedostępny");
  // ta sama droga punkty → parametry dla zawodnika (junior/zawodnik) i menedżera (trener): ten sam wynik kształtu dla tych samych punktów
  const M = modelPunktow();
  if (!M.n) { ok(false, "model punktów skanera pusty (danePunktow.ts)"); return; }
  const prawda: Record<string, number> = {}; MORFY_SKANU.forEach((m, i) => { prawda[m] = ((i * 37) % 11 - 5) / 18; });
  const X = punktyModelu(M, prawda); const p = new Float64Array(478 * 3);
  for (let i = 0; i < M.n; i++) { const id = M.ids[i]; p[id * 3] = 400 + X[i * 3] * 3000; p[id * 3 + 1] = 500 - X[i * 3 + 1] * 3000; p[id * 3 + 2] = -X[i * 3 + 2] * 3000; }
  const wyn = (rola: "zawodnik" | "trener" | "junior", wiek: number) => { const dna = 4242; const baza = wartosciBazowe(dna, 180, wiek); return skanujTwarz({ punkty: p, szer: 800, wys: 1000, pole: 0.3 }, null, { ...opcjeSkanu({ dna, wiek, rola }, baza, baza), bezKolorow: true }); };
  const a = wyn("junior", 17), b = wyn("zawodnik", 24), c = wyn("trener", 45);
  ok(a.ok && b.ok && c.ok, "skan działa dla juniora, zawodnika i menedżera (te same punkty)");
  const roz = (x: typeof a, y: typeof a) => Math.max(...MORFY_SKANU.map((m) => Math.abs((x.dopasowanie?.morfy[m] ?? 0) - (y.dopasowanie?.morfy[m] ?? 0))));
  // średnia różnica suwaków (wiek i rola zmieniają przyrosty starzenia; kalibracja skanera wzmacnia odczyt, więc pojedynczy morf może odbiec bardziej)
  const sred = (x: typeof a, y: typeof a) => MORFY_SKANU.reduce((s, m) => s + Math.abs((x.dopasowanie?.morfy[m] ?? 0) - (y.dopasowanie?.morfy[m] ?? 0)), 0) / MORFY_SKANU.length;
  ok(sred(a, b) < 0.08 && sred(b, c) < 0.12 && roz(a, b) < 0.5 && roz(b, c) < 0.7, `ten sam silnik dopasowania w obu trybach (różnice tylko z wieku/roli: średnio ${sred(a, b).toFixed(3)}, ${sred(b, c).toFixed(3)}; najwięcej ${roz(a, b).toFixed(2)}, ${roz(b, c).toFixed(2)})`);
  ok(Object.keys(b.wyglad.v).every((k) => k.startsWith("m_") || k === "ksztaltGlowy") && Object.values(b.wyglad.v).every((x) => typeof x === "number"), "wynik skanu = same liczby (klucze edytora), bez zdjęcia");
}

/** 29. Łatka 1.19 C — stroje i 3D: decyzje w generatorUbioru, te same w karierze menedżera, karierze zawodnika i kadrach. */
async function sekcjaStroje119c() {
  console.log("29. Łatka 1.19 C — stroje i 3D (rzep, krew, akredytacje, GPS, tunel, pogoda): jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const U = await import("../../src/engine/generatorUbioru");
  const W = await import("../../src/engine/generatorUbioru/wyjscie");
  const { rozpocznijMeczNaZywo, dograjDoKonca } = await import("../../src/engine/meczNaZywo");
  const { poziomMonitoringu } = await import("../../src/engine/generatorTreningu/obciazenia");
  ustawZiarno(2919); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Gerard", nazwisko: "Rzepowy", dataUr: `04.04.${zs.sezon - 21}`, pozS: "BR", noga: "prawa", wzrost: 191, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const kz = zs.kluby[zs.mojKlub], km = ms.kluby[ms.mojKlub];
  // 6/13: ubiór (rzep, czapka, rękawiczki, lajkry, termo) tej samej osoby — ten sam w obu trybach
  const ub = (s: typeof zs, id: string) => { const z = s.zawodnicy[id]; return U.ubiorZawodnika({ id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, numer: z.numer, kraj: z.kraj }, { temp: -5, organizator: "PZPN", poziom: s.kluby[s.mojKlub].poziom }, { koszulka: "#1d4ed8", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#1d4ed8" }, z.poz === "BR" ? "bramkarz" : "pole"); };
  ok(kz.zawodnicy.every((id, i) => JSON.stringify(ub(zs, id)) === JSON.stringify(ub(ms, km.zawodnicy[i]))), `6/13: ubiór kadry ${kz.nazwa} w mrozie (rzep, czapka, rękawiczki, lajkry w kolorze spodenek, termo w kolorze koszulki) — identyczny w obu trybach`);
  // 9: poziom monitoringu (GPS) z tego samego treningu
  ok(poziomMonitoringu(zs) === poziomMonitoringu(ms) && kz.zawodnicy.every((id) => JSON.stringify(U.kamizelkaGps({ id, poziom: poziomMonitoringu(zs), scena: "szatnia" })) === JSON.stringify(U.kamizelkaGps({ id, poziom: poziomMonitoringu(ms), scena: "szatnia" }))), "9: kamizelka GPS w szatni i na treningu — ten sam poziom monitoringu i ta sama decyzja");
  // 7: krwawiąca rana w meczu na żywo — te same mecze w obu trybach dają te same zmiany koszulek
  const ai = zs.ligi[kz.poziom - 1].kluby.filter((x) => x !== zs.mojKlub);
  const krew = (s: typeof zs) => { const out: unknown[] = []; ustawZiarno(29190); for (let i = 0; i + 1 < ai.length && i < 16; i += 2) { const m = cisza(() => rozpocznijMeczNaZywo(s, ai[i], ai[i + 1], { tlo: true })); cisza(() => dograjDoKonca(s, m)); out.push(m.koszulkiZapasowe ?? []); } return JSON.stringify(out); };
  ok(krew(zs) === krew(ms), "7: zapasowe koszulki po krwawiącej ranie — te same mecze tła, te same decyzje w obu trybach (silnik meczu)");
  // 8/10: akredytacje i wyjście z tunelu — czyste funkcje bez trybu
  const roz = { napis: "UEFA", kolor: "#0b1f4b" };
  ok(JSON.stringify(U.akredytacjaOsoby({ id: "trener-x", rola: "trener", nazwisko: "Test" }, roz)) === JSON.stringify(U.akredytacjaOsoby({ id: "trener-x", rola: "trener", nazwisko: "Test" }, roz)) && !U.nosiAkredytacje("zawodnik", { organizator: "UEFA" }), "8: akredytacje — ta sama karta, zawodnik (także gracz w karierze zawodnika) nie nosi smyczy");
  ok(JSON.stringify(W.wyjscieDruzyny({ klubId: kz.id, klucz: "m", hymn: true, kadra: true }, { temp: 8, organizator: "UEFA" }, { koszulka: "#fff", dodatek: "#c00", spodenki: "#c00", getry: "#fff" })) === JSON.stringify(W.wyjscieDruzyny({ klubId: km.id, klucz: "m", hymn: true, kadra: true }, { temp: 8, organizator: "UEFA" }, { koszulka: "#fff", dodatek: "#c00", spodenki: "#c00", getry: "#fff" })), "10: wyjście z tunelu (bluzy hymnowe kadr) — ta sama decyzja");
  const g = grafOsiagalnych();
  ok(["krew", "akredytacje", "gps", "wyjscie"].every((f) => g.has(path.join(GRA, `src/engine/generatorUbioru/${f}.ts`))) && imp("src/ui/three/Szatnia3D.tsx", /generatorUbioru\/gps$/) && imp("src/ui/three/Cwiczenia3D.tsx", /generatorUbioru\/gps$/), "moduły 1.19 C osiągalne z kariery zawodnika; szatnia i trening 3D pytają silnik");
}

// ——— 30. punkt 43: ocalone moduły (karuzela trenerska, przepisy kadrowe, zaufanie kibiców, kontra taktyczna) ———
async function sekcjaOcalone43() {
  console.log("30. Punkt 43 — ocalone moduły: karuzela trenerska, przepisy kadrowe, zaufanie kibiców, kontra rywala — jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { formacjaKlubuAI, nastawienieKlubuAI } = await import("../../src/engine/karuzelaTrenerska/formacja");
  const { kibiceDzien, linijkaZaufania } = await import("../../src/engine/zaufanieKibicow");
  const { przepisyKadroweDnia } = await import("../../src/engine/przepisyKadrowe");
  const { zlMies } = await import("../../src/engine/przepisyKadrowe/pensje");
  const MODULY = ["karuzelaTrenerska", "przepisyKadrowe", "zaufanieKibicow"];
  const g = grafOsiagalnych();
  ok(MODULY.every((m) => g.has(path.join(GRA, `src/engine/${m}/index.ts`)) || g.has(path.join(GRA, `src/engine/${m}/formacja.ts`))) && g.has(path.join(GRA, "src/engine/trudnosc/taktykaRywala.ts")), "karuzelaTrenerska, przepisyKadrowe, zaufanieKibicow i trudnosc/taktykaRywala osiągalne z dalejDzien i kariery zawodnika");
  const dz = czytaj("src/engine/dzien.ts"), sz = czytaj("src/engine/sezon.ts");
  ok(/kibiceDzien\(s\)/.test(dz) && /przepisyKadroweDnia\(s\)/.test(dz) && /formacjaKlubuAI\(/.test(sz) && /nastawienieKlubuAI\(/.test(sz) && /kibiceKolejka\(s, /.test(sz) && /wykonajDegradacje\(s, /.test(sz), "jedno wejście w dzień i sezon (dalejDzien → kibice, przepisy; sezon → formacja AI, kibice po kolejce, degradacja) — wspólne dla trybów");
  ok(imp("src/engine/meczNaZywo.ts", /karuzelaTrenerska\/formacja$/) && imp("src/engine/puchar.ts", /karuzelaTrenerska\/formacja$/), "mecz na żywo i puchar biorą formację i nastawienie AI z tego samego modułu (bez kopii reguł)");
  const engine: string[] = []; for (const m of [...MODULY, "trudnosc"]) for (const f of fs.readdirSync(path.join(GRA, "src/engine", m))) if (/\.ts$/.test(f)) engine.push(czytaj(`src/engine/${m}/${f}`).replace(/\/\/.*$/gm, ""));
  ok(!engine.some((t) => /\bdocument\.|\bwindow\.|HTMLElement|from "react/.test(t)), "silnik ocalonych modułów bez DOM i Reacta (przenośny)");
  ok(!KZ.some((f) => /function\s+(kibiceDzien|przepisyKadroweDnia|formacjaKlubuAI|zwolnienieAI|zlMies)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii tych reguł");
  ok(/przyNowejGrze\(/.test(czytaj("src/engine/karuzelaTrenerska/tozsamosc.ts")) && /przyNowejGrze\(/.test(czytaj("src/engine/zaufanieKibicow/model.ts")), "pamięć modułów (tożsamość trenerów, nazwy klubów kibiców) czyszczona przy nowej grze i wczytaniu");
  ok(/migrujPensjeMiesieczne\(s\)/.test(czytaj("src/ui/zapis.ts")), "stary zapis: migracja pensji miesięcznych w ui/zapis (brakujące pola = domyślne)");
  // ten sam świat w obu trybach → ten sam wynik
  ustawZiarno(4343); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Olek", nazwisko: "Ocalony", dataUr: `03.03.${zs.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const liga = zs.ligi[zs.kluby[zs.mojKlub].poziom - 1].kluby.filter((x) => x !== zs.mojKlub);
  const f = (s: typeof zs) => JSON.stringify(liga.map((k) => [formacjaKlubuAI(s, k), formacjaKlubuAI(s, k, liga[0] === k ? liga[1] : liga[0]), nastawienieKlubuAI(s, k, liga[0] === k ? liga[1] : liga[0])]));
  ok(f(zs) === f(ms), `formacja i nastawienie trenerów AI identyczne w obu trybach (${liga.length} klubów ligi gracza)`);
  ustawZiarno(91); cisza(() => { kibiceDzien(zs); przepisyKadroweDnia(zs); });
  ustawZiarno(91); cisza(() => { kibiceDzien(ms); przepisyKadroweDnia(ms); });
  ok(JSON.stringify([zs.kibiceZaufanie ?? null, zs.przepisyKadrowe ?? null]) === JSON.stringify([ms.kibiceZaufanie ?? null, ms.przepisyKadrowe ?? null]), "dzień zaufania kibiców i przepisów kadrowych: ten sam stan w obu trybach");
  ok(linijkaZaufania(zs) === linijkaZaufania(ms) && zlMies(zs, 1000) === zlMies(ms, 1000), `opis zaufania i pensja miesięczna te same w obu trybach („${zlMies(zs, 1000)}”)`);
}

// ——— 32. paczka P5 (świat): asystent AUTO A–Z (wice, SFG L/P, wrzut, role), sztaby w czasie, nowe kluby, U-15, sędziowie kadr ———
// (sekcja 31 — zarezerwowana dla innej paczki)
async function sekcjaP5Swiat() {
  console.log("32. Paczka P5 — asystent AUTO A–Z, sztaby w czasie, nowe kluby, kadry U-15, sędziowie meczów kadr — jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const g = grafOsiagalnych();
  const MOD = ["generatorTaktyki/druzynaAZ.ts", "generatorSztabu/rozwojSztabu.ts", "generatorSwiataReprezentacji/u15.ts", "generatorSedziow/reprezentacje.ts", "generatorReprezentacji/sedziowie.ts", "generatorNowychKlubow/index.ts"];
  const brak = MOD.filter((m) => !g.has(path.join(GRA, "src/engine", m)));
  ok(!brak.length, `moduły P5 osiągalne z kariery zawodnika i dalejDzien${brak.length ? ` (brak: ${brak.join(", ")})` : ""}`);
  ok(!KZ.some((f) => /function\s+(druzynaZPlanu|ustawKadreAZ|rozwojSztabuKlubow|obsadaMeczuKadry|obsadzDzienKadr|oknoU15|zalozKlubZPuli)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii reguł P5");
  ok(/przyNowejGrze\(/.test(czytaj("src/engine/generatorSwiataReprezentacji/u15.ts")) && /przyNowejGrze\(/.test(czytaj("src/engine/generatorSedziow/obsada.ts")), "pamięć modułów P5 (U-15, obsada z zewnątrz) czyszczona przy nowej grze i wczytaniu");
  const P5 = MOD.map((m) => czytaj(`src/engine/${m}`).replace(/\/\/.*$/gm, ""));
  ok(!P5.some((t) => /\bdocument\.|\bwindow\.|HTMLElement|from "react/.test(t)), "silnik P5 bez DOM i Reacta (przenośny)");
  // ten sam świat w obu trybach → ta sama drużyna A–Z (z wice, SFG, wrzutem i rolami), te same sztaby AI, te same obsady kadr
  ustawZiarno(3232); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Piątkowy", dataUr: `03.03.${zs.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const rywal = zs.ligi[zs.kluby[zs.mojKlub].poziom - 1].kluby.find((x) => x !== zs.mojKlub)!;
  const dz = cisza(() => ustawDruzyneAZ(zs, { rywalId: rywal })).druzyna, dm = cisza(() => ustawDruzyneAZ(ms, { rywalId: rywal })).druzyna;
  ok(JSON.stringify({ ...dz, tryb: 0 }) === JSON.stringify({ ...dm, tryb: 0 }) && dz.role.wice.length === 2 && !!dz.role.wrzut && !!dz.role.rozne[1] && !!dz.role.wolneDosr && dz.xi.every((x) => x.rola && x.zadanie), "AUTO A–Z: kapitan + 2 wice, karne, wolne bezp./pośr., rożne L/P, wrzut i rola każdego z XI — identyczne w obu trybach");
  ok(kontrolaDruzynyAZ(zs, dz).length === 0 && kontrolaDruzynyAZ(ms, dm).length === 0, "kontrola A–Z pusta w obu trybach");
  const { rozwojSztabuKlubow } = await import("../../src/engine/generatorSztabu/rozwojSztabu");
  const az = JSON.parse(JSON.stringify(zs)) as typeof zs, am = JSON.parse(JSON.stringify(ms)) as typeof ms;
  cisza(() => { rozwojSztabuKlubow(az); rozwojSztabuKlubow(am); });
  const sz = (s: typeof zs) => JSON.stringify(Object.values(s.kluby).filter((k) => k.id !== s.mojKlub).map((k) => k.sztab ?? null));
  ok(sz(az) === sz(am), "rozwój i odejścia sztabów AI: ten sam wynik w obu trybach (klub zawodnika gracza prowadzi trener AI — jak AI)");
  const { wczytajSedziowUefa } = await import("../../src/engine/generatorSedziow/uefa");
  const { obsadyDniaR } = await import("../../src/engine/generatorReprezentacji/sedziowie");
  const { stanReprezentacji, reprezentacjeDnia } = await import("../../src/engine/generatorReprezentacji/studio");
  const { osobyZespolu } = await import("../../src/engine/generatorSedziow/reprezentacje");
  await wczytajSedziowUefa();
  cisza(() => { reprezentacjeDnia(zs); reprezentacjeDnia(ms); });
  const stZ = stanReprezentacji(zs), stM = stanReprezentacji(ms);
  const daty = [...new Set(Object.values(stZ.mecze).filter((x) => x.gd == null).map((x) => x.data))].sort().slice(0, 5);
  const sig = (st: typeof stZ) => JSON.stringify(daty.map((d) => [...obsadyDniaR(st, d)].map(([id, o]) => [id, osobyZespolu(o), o.var])));
  ok(daty.length > 0 && sig(stZ) === sig(stM), `sędziowie meczów kadr (zapowiedź i relacja): ta sama obsada dla selekcjonera i kadrowicza (${daty.length} dni meczowych)`);
  ok(/obsadyDniaR\(st, m\.data\)/.test(czytaj("src/engine/generatorReprezentacji/naZywo.ts")) && /ustawObsadeZewnetrzna\(para\[0\], para\[1\]/.test(czytaj("src/engine/generatorReprezentacji/naZywo.ts")) && /m\.sedziowie/.test(czytaj("src/ui/reprezentacje/KartaMeczuR.tsx")), "mecz kadry na żywo (oba tryby) prowadzi ten sam zespół; karta meczu kadry pokazuje zespół w zapowiedzi i relacji");
}

async function sekcjaP2() {
  console.log("31. Paczka P2 — kibice (filtr, Do boju Polsko, nazwy grup), marki i unikalny sprzęt — jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { napisFlagiDozwolony, napisRealnyDozwolony } = await import("../../src/engine/kibiceRelacje");
  const { planOpraw } = await import("../../src/engine/oprawy");
  const { kulturaTrybun } = await import("../../src/engine/flagi");
  const { rejestrujSwiatSprzetu, sprzetZRejestru, statystykaRejestru, przydzial, wyczyscPamiecSprzetu } = await import("../../src/engine/generatorKorkow");
  const g = grafOsiagalnych();
  const PLIKI = ["src/engine/generatorKibicow/tekst.ts", "src/engine/trybunyKibicow/doBojuPolsko.ts", "src/engine/generatorKorkow/rejestrGlobalny.ts", "src/data/producenciStrojow.ts"];
  ok(PLIKI.every((f) => g.has(path.join(GRA, f))), "filtr, „Do boju Polsko”, rejestr globalny sprzętu i pula producentów osiągalne z kodu kariery zawodnika");
  ok(!PLIKI.some((f) => /\bdocument\.|\bwindow\.|HTMLElement|from "react/.test(czytaj(f).replace(/\/\/.*$/gm, ""))), "moduły P2 bez DOM i Reacta (przenośne)");
  ok(/przyNowejGrze\(/.test(czytaj("src/engine/generatorKorkow/rejestrGlobalny.ts")), "rejestr globalny sprzętu czyszczony przy nowej grze (resetModulow)");
  ok(!KZ.some((f) => /function\s+(dozwolony|trescDozwolona|warstwyDoBojuPolsko|wolnyWariant|rejestrujSwiatSprzetu)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii filtra, oprawy ani rejestru");
  // ten sam świat w obu trybach → te same oprawy, flagi i przydział sprzętu
  ustawZiarno(3131); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Paweł", nazwisko: "Paczkowy", dataUr: `04.04.${zs.sezon - 20}`, pozS: "SP", noga: "lewa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const liga = zs.ligi[0].kluby.slice(0, 6);
  const op = (s: typeof zs) => { ustawZiarno(77); return JSON.stringify(liga.slice(0, 5).map((k, i) => cisza(() => planOpraw(s, s.kluby[k], s.kluby[liga[i + 1]], { derby: null, zgoda: null, gosci: 300, silaD: 0.8, silaG: 0.6, widzowie: 9000 })).map((p) => [p.sektor, p.o.haslo, (p.o as { hasz?: string }).hasz]))); };
  const o1 = op(zs), o2 = op(ms);
  ok(o1 === o2, "plan opraw (hasła, hasze projektów) identyczny w obu trybach");
  const fl = (s: typeof zs) => JSON.stringify(liga.map((k) => kulturaTrybun(s, s.kluby[k]).flagi.map((f) => f.tekst)));
  ok(fl(zs) === fl(ms), "flagi kibiców (prawdziwe nazwy grup) identyczne w obu trybach");
  ok(liga.every((k) => kulturaTrybun(zs, zs.kluby[k]).flagi.every((f) => (f.realna || ["klub", "dzielnica", "fanklub", "zgoda"].includes(f.typ) ? napisRealnyDozwolony(f.tekst, f.typ) : napisFlagiDozwolony(f.tekst)))), "napisy flag przechodzą filtr treści (zasada 40; prawdziwe nazwy — filtr 2.1.17)");
  const spr = (s: typeof zs) => { wyczyscPamiecSprzetu(); cisza(() => rejestrujSwiatSprzetu(s as never, new Date(s.sezon, 7, 1))); const p = przydzial("buty"); return { st: statystykaRejestru("buty"), h: JSON.stringify([...p].sort()) }; };
  const a = spr(zs), b = spr(ms);
  ok(a.h === b.h && a.st.spojny && a.st.osob === a.st.sygnatur, `przydział sprzętu (globalny rejestr) identyczny w obu trybach, ${a.st.osob} osób = ${a.st.sygnatur} sygnatur`);
  const z0 = zs.zawodnicy[zs.kluby[liga[0]].zawodnicy[0]];
  ok(sprzetZRejestru({ id: z0.id, dna: z0.dna, wiek: z0.wiek }).sygnatura.length > 0, "sprzęt zawodnika z rejestru dostępny w obu trybach");
}

// ——— 33. paczka P3 (oprawa): Superpuchar UEFA, naszywka DEBUT, projekty trofeów ZPN — jeden silnik ———
async function sekcjaP3Oprawa() {
  console.log("33. Paczka P3 — Superpuchar UEFA, debiut w LM, trofea ZPN — jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const g = grafOsiagalnych();
  const MOD = ["superpucharUefa/index.ts", "superpucharUefa/rola.ts", "debiutLM.ts", "projektyTrofeow/index.ts"];
  const brak = MOD.filter((m) => !g.has(path.join(GRA, "src/engine", m)));
  ok(!brak.length, `moduły P3 osiągalne z kariery zawodnika i dalejDzien${brak.length ? ` (brak: ${brak.join(", ")})` : ""}`);
  ok(!KZ.some((f) => /function\s+(zaplanujSuperpucharUefa|rozliczSuperpucharUefa|superpucharUefaDzien|debiutantLM|zapiszWystepyLM|projektTrofeum|modelTrofeumP3)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii reguł P3");
  ok(/superpucharUefaDzien\(s,/.test(czytaj("src/engine/dzien.ts")) && /zapiszWystepyLM\(/.test(czytaj("src/engine/generatorPucharowEuropejskich/gra.ts")) && /modelTrofeumP3\(/.test(czytaj("src/engine/nagrody.ts")), "Superpuchar UEFA w kroku dnia, występy w LM w silniku UEFA, projekty trofeów w dodajTrofeum — wspólne punkty silnika");
  for (const pan of ["src/ui/PanelDnia.tsx", "src/ui/PanelOkresu.tsx"]) ok(/<PrzyciskSuperpucharuUefa s=\{s\}[^>]*zawodnikId=\{zawodnik\?\.zawodnikId\}[^>]*onMecz=\{zawodnik\?\.zapiszMecz\}/.test(czytaj(pan)), `${path.basename(pan)}: ten sam przycisk Superpucharu UEFA w obu trybach (perspektywa zawodnika)`);
  const P3 = MOD.map((m) => czytaj(`src/engine/${m}`).replace(/\/\/.*$/gm, ""));
  ok(!P3.some((t) => /\bdocument\.|\bwindow\.|HTMLElement|from "react/.test(t)), "silnik P3 bez DOM i Reacta (przenośny)");
  // ten sam świat w obu trybach: klub gracza zwycięzcą LM → ta sama edycja Superpucharu, ten sam wynik, te same trofea
  const { superpucharUefaDzien, superpucharUefa } = await import("../../src/engine/superpucharUefa");
  const { debiutantLM } = await import("../../src/engine/debiutLM");
  const { dodajTrofeum } = await import("../../src/engine/nagrody");
  ustawZiarno(3333); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Paweł", nazwisko: "Trzeciak", dataUr: `04.04.${zs.sezon - 22}`, pozS: "SP", noga: "lewa", wzrost: 182, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const przygotuj = (s: typeof zs) => { (s as { uefa?: unknown }).uefa = { rok: 2026, obroncy: { LM: `pl:${s.mojKlub}`, LE: "ENG-test" }, uczestnicy: { "ENG-test": { nazwa: "Klub testowy", sila: 72 } }, goscie: {} }; };
  przygotuj(zs); przygotuj(ms);
  const dzien = (s: typeof zs, d: string) => { ustawZiarno(3334); cisza(() => superpucharUefaDzien(s, new Date(`${d}T12:00:00`))); };
  dzien(zs, "2026-08-01"); dzien(ms, "2026-08-01");
  const a = superpucharUefa(zs), b = superpucharUefa(ms);
  ok(!!a && JSON.stringify(a) === JSON.stringify(b) && a.data === "2026-08-12" && a.stadion === "Stadion Salzburg", `Superpuchar UEFA 2026: ta sama edycja w obu trybach (${a?.data}, ${a?.stadion})`);
  dzien(zs, "2026-08-12"); dzien(ms, "2026-08-12");
  ok(!superpucharUefa(zs)?.wynik && !superpucharUefa(ms)?.wynik, "w dniu meczu klub gracza czeka na mecz na żywo (oba tryby)");
  dzien(zs, "2026-08-16"); dzien(ms, "2026-08-16");
  const wa = superpucharUefa(zs), wb = superpucharUefa(ms);
  ok(!!wa?.wynik && wa.wynik === wb?.wynik && wa.zwyciezca === wb?.zwyciezca, `po terminie bez meczu na żywo — ten sam wynik w obu trybach (${wa?.wynik})`);
  const tr = (s: typeof zs) => JSON.stringify((s.trofeaKlubow?.[s.mojKlub] ?? []).map((x) => [x.kod, x.model3d]));
  ok(tr(zs) === tr(ms), "te same trofea Superpucharu UEFA w obu trybach");
  const zid = Object.keys(zs.zawodnicy).find((id) => zs.zawodnicy[id].klubId === zs.mojKlub)!;
  ok(debiutantLM(zs, zid, "2026-09-16") === debiutantLM(ms, zid, "2026-09-16"), "debiut w LM: ta sama ocena w obu trybach");
  const ta = dodajTrofeum(zs, zs.mojKlub, { sezon: zs.sezon, kod: "zpn-liga", nazwa: "Mistrzostwo — klasa A", rozgrywki: "Klasa A", model3d: "zpn", forma: "puchar", miejsce: 1, pewnosc: "brak-danych" });
  const tb = dodajTrofeum(ms, ms.mojKlub, { sezon: ms.sezon, kod: "zpn-liga", nazwa: "Mistrzostwo — klasa A", rozgrywki: "Klasa A", model3d: "zpn", forma: "puchar", miejsce: 1, pewnosc: "brak-danych" });
  ok(!!ta?.model3d?.startsWith("proj:") && ta.model3d === tb?.model3d, `trofeum ligi ZPN: ten sam własny projekt w obu trybach (${ta?.model3d})`);
}

// ——— 35. paczka P6 (grafika): DNA trenera, akcesoria 3D, emblemat Superpucharu — jeden kod dla obu trybów ———
async function sekcjaP6Grafika() {
  console.log("35. Paczka P6 — grafika: DNA trenera, akcesoria 3D, emblemat — jeden kod");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { dnaTreneraGracza, wiekTreneraGracza } = await import("../../src/ui/wiekOsoby");
  const { akcesoria3D } = await import("../../src/ui/three/akcesoria3d");
  const { akcesoriaZawodnika } = await import("../../src/engine/generatorKorkow/akcesoria");
  const { svgEmblematuSuperpucharuUefa } = await import("../../src/engine/superpucharUefa/emblemat");
  ustawZiarno(3535); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Paweł", nazwisko: "Trzeciak", dataUr: `04.04.${zs.sezon - 22}`, pozS: "SP", noga: "lewa", wzrost: 182, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  ok(dnaTreneraGracza(zs) === dnaTreneraGracza(ms) && wiekTreneraGracza(zs) === wiekTreneraGracza(ms), `DNA i wiek trenera: ten sam wynik w obu trybach (${dnaTreneraGracza(ms)})`);
  ok(dnaTreneraGracza({ trener: "Jan Nowak" }) === dnaTreneraGracza({ trener: "Jan Nowak" }) && dnaTreneraGracza({ trenerDna: 123 }) === 123, "DNA trenera bez kreatora: trwałe z imienia, zapisane DNA ma pierwszeństwo");
  const UZYCIA = ["src/ui/Pulpit.tsx", "src/ui/ProfilTrenera.tsx", "src/ui/KarieraTrenera.tsx", "src/ui/Konferencja.tsx", "src/ui/Rozmowa.tsx", "src/ui/WidokKlubu.tsx", "src/ui/three/Mecz3D.tsx", "src/ui/three/Szatnia3D.tsx", "src/ui/glosy/stan.ts"];
  const zle = UZYCIA.filter((f) => /dna[=:]\s*\{?s\.trenerDna\b|trenerDna=\{s\.trenerDna\}|ustawDnaTrenera\(s\.trenerDna\)/.test(czytaj(f)) || !/dnaTreneraGracza\(s\)/.test(czytaj(f)));
  ok(!zle.length, `portret, konferencja, rozmowa, sceny 3D i głos biorą DNA trenera z dnaTreneraGracza${zle.length ? ` (inaczej: ${zle.join(", ")})` : ""}`);
  const zid = Object.keys(zs.zawodnicy).find((id) => zs.zawodnicy[id].klubId === zs.mojKlub)!;
  const ak = (s: typeof zs) => { const z = s.zawodnicy[zid]; return JSON.stringify(akcesoria3D(akcesoriaZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: s.kluby[z.klubId!]?.poziom ?? 5, bramkarz: z.poz === "BR" }, { sezon: 0 }))); };
  ok(ak(zs) === ak(ms), "akcesoria 3D zawodnika: ten sam wynik w obu trybach");
  ok(!KZ.some((f) => /function\s+(akcesoria3D|dnaTreneraGracza|ulozWarstwyOprawy)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii P6 (akcesoria 3D, DNA trenera, układ opraw)");
  ok(svgEmblematuSuperpucharuUefa(2026) === svgEmblematuSuperpucharuUefa(2026), "emblemat Superpucharu UEFA: jeden, deterministyczny");
}

// ——— 36. paczka P7 (start, audyt, ekrany telefonu): dane leniwe, role A–Z, filtr treści, „Co dziś ważne” — jeden kod ———
async function sekcjaP7() {
  console.log("36. Paczka P7 — dane leniwe, role A–Z, filtr treści, „Co dziś ważne” — jeden kod dla obu trybów");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { DANE_LENIWE, NOWE_KLUBY } = await import("../../src/engine/daneLeniwe");
  const { odswiezKarieryRealne, karieryWersja } = await import("../../src/engine/swiat");
  const m = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry, z = JSON.parse(JSON.stringify(swiatZawodnika())) as StanGry;
  delete m.karieryWersja; delete z.karieryWersja;
  cisza(() => { odswiezKarieryRealne(m); odswiezKarieryRealne(z); });
  ok(m.karieryWersja === karieryWersja() && m.karieryWersja === z.karieryWersja, `wersja karier realnych (dane leniwe) ta sama przy wczytaniu zapisu menedżera i zawodnika (${m.karieryWersja})`);
  ok(DANE_LENIWE.every((d) => d.wczytane()) && NOWE_KLUBY.dane() === NOWE_KLUBY.dane(), "dane leniwe wczytane raz (wczytajDaneGry) — wspólne dla obu trybów");
  const imp = /from "[./]*(data\/noweKluby|data\/karieryRealne|assets\/kariery-realne\.json)"/;
  const kopieDanych = KZ.filter((f) => imp.test(fs.readFileSync(f, "utf8")));
  ok(!kopieDanych.length, `kariera zawodnika nie importuje danych leniwych bezpośrednio${kopieDanych.length ? ` (${kopieDanych.map((f) => path.relative(GRA, f)).join(", ")})` : ""}`);
  // role A–Z: bramkarz awaryjnie w polu — ten sam przydział w obu trybach (trener AI w KZ i asystent menedżera)
  ustawZiarno(3636); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Roman", nazwisko: "Audytowy", dataUr: `06.06.${zs.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const ileBR = (s: typeof zs) => s.kluby[s.mojKlub].zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length;
  // zostaw w kadrze tylko 11 zdolnych, w tym dwóch bramkarzy — jeden musi zagrać w polu
  for (const s of [zs, ms]) {
    const kad = s.kluby[s.mojKlub].zawodnicy; const br = kad.filter((id) => s.zawodnicy[id].poz === "BR"), pole = kad.filter((id) => s.zawodnicy[id].poz !== "BR");
    if (br.length >= 2) { s.niedostepni ??= {}; for (const id of [...br.slice(2), ...pole.slice(9)]) s.niedostepni[id] = "🤕 Uraz (test parytetu)"; }
  }
  const dz = cisza(() => ustawDruzyneAZ(zs)).druzyna, dm = cisza(() => ustawDruzyneAZ(ms)).druzyna;
  const brPole = (d: typeof dz) => d.xi.filter((x) => x.poz === "BR" && x.slot !== "BR");
  ok(ileBR(zs) < 2 || (kontrolaDruzynyAZ(zs, dz).every((b) => !/rolą bramkarza/.test(b)) && kontrolaDruzynyAZ(ms, dm).every((b) => !/rolą bramkarza/.test(b))), `bramkarz awaryjnie w polu dostaje rolę linii, w której gra — oba tryby (${brPole(dz).map((x) => `${x.slot}: ${x.rola}`).join(", ") || "bez bramkarza w polu"})`);
  ok(JSON.stringify(dz.xi.map((x) => [x.id, x.slot, x.rola])) === JSON.stringify(dm.xi.map((x) => [x.id, x.slot, x.rola])), "role A–Z: ten sam wynik w karierze zawodnika i menedżera");
  // filtr treści i „Co dziś ważne” — jedna funkcja w engine (bez kopii w KZ)
  ok(!KZ.some((f) => /function\s+(powodOdrzucenia|trescDozwolona|kandydaciRol|etykietaLiczby)\b|const (UPIJANIE|RELIGIA|NIEDOZWOLONE)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii filtra treści, przydziału ról ani etykiet paska liczb");
  ok(/grupy\.set\(p,/.test(czytaj("src/engine/generatorZywegoSwiata/dzisiaj.ts")), "„Co dziś ważne” (wspólny generatorZywegoSwiata/dzisiaj): niedostępni pogrupowani wg powodu w obu trybach");
}

// ——— 34. paczka P4 (dane): sędziowie UEFA/FIFA z datą urodzenia i rokiem listy FIFA (Wikidane) — jeden silnik ———
async function sekcjaP4Dane() {
  console.log("34. Paczka P4 — dane osób sędziów (urodzony, fifaOd) w obsadach kadr i pucharów — jeden silnik");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { wczytajSedziowUefa, obsadaUefa, daneOsobyUefa } = await import("../../src/engine/generatorSedziow/uefa");
  const { obsadyDniaR } = await import("../../src/engine/generatorReprezentacji/sedziowie");
  const { stanReprezentacji, reprezentacjeDnia } = await import("../../src/engine/generatorReprezentacji/studio");
  const U = await import("../../src/data/sedziowieUefa"); const F = await import("../../src/data/sedziowieFifa");
  await wczytajSedziowUefa();
  // dane: tylko z Wikidanych (scripts/paczka-p4/dane/sedziowie_wd.json) — każdy wpis ma oba pola (wartość albo null)
  const wd = JSON.parse(fs.readFileSync(path.join(GRA, "scripts/paczka-p4/dane/sedziowie_wd.json"), "utf8")) as Record<string, { q: string | null; urodzony: string | null; fifaOd: number | null }>;
  ok(U.SEDZIOWIE_UEFA.every((x) => x.urodzony !== undefined && x.fifaOd !== undefined), "lista UEFA: każdy sędzia ma pola urodzony i fifaOd (null = brak w Wikidanych)");
  ok(Object.entries(wd).every(([, v]) => (v.urodzony == null && v.fifaOd == null) || !!v.q), "data urodzenia / rok FIFA tylko przy dopasowanym elemencie Wikidanych (bez zgadywania)");
  ok(Object.entries(F.DANE_OSOB_FIFA).every(([k, v]) => (wd[k]?.urodzony ?? null) === v.urodzony && (wd[k]?.fifaOd ?? null) === v.fifaOd), "dane osób FIFA = plik źródłowy Wikidanych");
  const pol = U.SEDZIOWIE_UEFA.find((x) => x.kraj === "POL" && x.urodzony);
  ok(!pol || daneOsobyUefa(pol.imie, pol.nazwisko, "Polska").urodzony === pol.urodzony, "polski sędzia (zapis z polskimi znakami) dostaje dane z listy UEFA");
  const o1 = obsadaUefa({ rozgrywki: "LM", etap: "Faza ligowa", krajDom: "Polska", krajGosc: "Hiszpania", klucz: "p4:test" });
  ok(!!o1 && o1.glowny.urodzony !== undefined && o1.glowny.fifaOd !== undefined, "obsada UEFA: sędzia główny niesie urodzony/fifaOd z danych");
  // ten sam świat w obu trybach → te same obsady kadr razem z danymi osób
  ustawZiarno(3434); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Czwartkowy", dataUr: `04.04.${zs.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  cisza(() => { reprezentacjeDnia(zs); reprezentacjeDnia(ms); });
  const stZ = stanReprezentacji(zs), stM = stanReprezentacji(ms);
  const daty = [...new Set(Object.values(stZ.mecze).filter((x) => x.gd == null).map((x) => x.data))].sort().slice(0, 5);
  const sig = (st: typeof stZ) => JSON.stringify(daty.map((d) => [...obsadyDniaR(st, d)].map(([id, o]) => [id, o.glowny, o.asystenci, o.czwarty])));
  ok(daty.length > 0 && sig(stZ) === sig(stM), `obsady kadr z datami urodzenia: identyczne dla selekcjonera i kadrowicza (${daty.length} dni)`);
  ok(!KZ.some((f) => /DANE_OSOB_(FIFA|UEFA)|daneOsobyUefa/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnej kopii danych osób sędziów");
}

// ——— 38. paczka P9 (3D wszędzie, żywe rozmowy, ocalone moduły): jedna scena rozmów i konferencji, jedna fabryka renderera,
// prawdziwe zespoły sędziowskie UEFA — ten sam kod w karierze menedżera, karierze zawodnika i kadrach ———
async function sekcjaP9() {
  console.log("38. Paczka P9 — 3D wszędzie, żywe konferencje i rozmowy, zespoły UEFA — jeden kod we wszystkich trybach");
  // konferencja (menedżer: Konferencja.tsx; zawodnik: rozglos/Wywiad3D) i rozmowa (menedżer: Rozmowa, prośba; zawodnik: szatnia) — te same sceny
  ok(/from "\.\/three\/Konferencja3D"/.test(czytaj("src/ui/Konferencja.tsx")) && /Konferencja3DLeniwa/.test(czytaj("src/ui/rozglos/Wywiad3D.tsx")), "konferencja: jedna scena (Konferencja3D) dla menedżera i wywiadu zawodnika");
  ok(/Rozmowa3DScena/.test(czytaj("src/ui/zawodnik/SzatniaZawodnika.tsx")) && /Rozmowa3DScena/.test(czytaj("src/ui/szatnia/ProsbaDoMenedzera.tsx")) && /Rozmowa3DLeniwa/.test(czytaj("src/ui/szatnia/Rozmowa3DScena.tsx")), "rozmowa z zawodnikiem/trenerem: jedna scena (Rozmowa3D) w obu karierach");
  const ROZM = ["src/ui/three/Konferencja3D.tsx", "src/ui/three/Rozmowa3D.tsx", "src/ui/three/Prezentacja3D.tsx"];
  const bezModulu = ROZM.filter((f) => !/from "\.\/zywePostacie\/rozmowaZywa"/.test(czytaj(f)) || /naMowe\(/.test(czytaj(f)));
  ok(!bezModulu.length, `konferencja, rozmowa i prezentacja: głos→usta, mimika i życie z jednego modułu (rozmowaZywa)${bezModulu.length ? ` — inaczej: ${bezModulu.join(", ")}` : ""}`);
  const SCENY = ["src/ui/three/Konferencja3D.tsx", "src/ui/three/Rozmowa3D.tsx", "src/ui/three/Szatnia3D.tsx", "src/ui/three/Prezentacja3D.tsx", "src/ui/menu/BiuroTrenera3D.tsx"];
  const wlasne = SCENY.filter((f) => /new THREE\.WebGLRenderer\(/.test(czytaj(f)) || !/uruchomScene\(/.test(czytaj(f)));
  ok(!wlasne.length, `hub, szatnia, konferencje, rozmowy, prezentacja: renderer z jednej fabryki (uruchomScene → WebGPU/WebGL)${wlasne.length ? ` — własny: ${wlasne.join(", ")}` : ""}`);
  ok(!KZ.some((f) => /function\s+(emocjaRozmowy|podepnijMowcow|uruchomScene|zapiszKadrSceny)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii P9 (mimika rozmów, mówcy, scena, prerender)");
  const { emocjaRozmowy } = await import("../../src/ui/three/zywePostacie/rozmowaZywa");
  ok(emocjaRozmowy({ emo: 0.6 }) === "radosc" && emocjaRozmowy({ emo: -0.8 }) === "kartka" && emocjaRozmowy({ emo: -0.8, sluchacz: true }) === "zdziwienie" && emocjaRozmowy({ unik: true, emo: 0.9 }) === "skupienie" && emocjaRozmowy({ mina: "porazka", emo: 1 }) === "porazka", "jedna tabela mimiki rozmów (konferencja = rozmowa = prezentacja)");
  // sędziowie UEFA (puchary menedżera, mecze zawodnika w pucharach, kadry): prawdziwy zespół z obsad UEFA — ten sam wynik dla tego samego meczu
  const u = await import("../../src/engine/generatorSedziow/uefa");
  await u.wczytajSedziowUefa();
  ok(u.zespolyUefaWczytane(), "zespoły sędziowskie UEFA (ocalony moduł) wczytane razem z listami UEFA");
  const o1 = u.obsadaUefa({ rozgrywki: "LM", etap: "Faza ligowa", krajDom: "Polska", krajGosc: "Hiszpania", klucz: "p9:1" })!, o2 = u.obsadaUefa({ rozgrywki: "LM", etap: "Faza ligowa", krajDom: "Polska", krajGosc: "Hiszpania", klucz: "p9:1" })!;
  ok(JSON.stringify(o1.wynik) === JSON.stringify(o2.wynik), "obsada UEFA deterministyczna (ten sam mecz = ten sam zespół w każdym trybie)");
  let osoby = 0, gen = 0, obce = 0;
  for (let i = 0; i < 120; i++) {
    const o = u.obsadaUefa({ rozgrywki: (["LM", "LE", "LK"] as const)[i % 3], etap: ["Faza ligowa", "1/8 finału", "2. runda eliminacji"][i % 3], krajDom: "Polska", krajGosc: "Niemcy", klucz: `p9:${i}` })!;
    for (const x of [o.glowny, ...o.asystenci, o.czwarty, o.varSedzia, o.avarSedzia]) if (x) { osoby++; if (!x.real) gen++; if (x.kraj !== o.kraj) obce++; }
  }
  ok(gen / Math.max(1, osoby) < 0.05 && obce === 0, `zespoły UEFA: prawdziwe osoby z jednej federacji (${osoby - gen}/${osoby} prawdziwych, obcych federacji: ${obce})`);
  // runda 2: reszta scen (ceremonie, gablota, losowanie UEFA, ośrodek, baza, ćwiczenia, mapa, murawa, tło menu) — ta sama fabryka
  // w karierze menedżera i zawodnika (ceremonie i gablota są wspólne); szatnia (przed meczem — menedżer i kapitan, przerwa) żyje tak jak rozmowy
  const R2 = ["src/ui/three/Trofea3D.tsx", "src/ui/three/CeremoniaMistrzostwa3D.tsx", "src/ui/CeremoniaPucharu3D.tsx", "src/ui/three/LosowanieUefa3D.tsx", "src/ui/three/osrodek/Osrodek3D.tsx",
    "src/ui/three/BazaTreningowa3D.tsx", "src/ui/three/Cwiczenia3D.tsx", "src/ui/three/Biuro3D.tsx", "src/ui/three/Stadion3DMenu.tsx", "src/ui/menu/Mapa3D.tsx", "src/ui/murawa/PodgladMurawy3D.tsx"];
  const wlasneR2 = R2.filter((f) => /new THREE\.WebGLRenderer\(/.test(czytaj(f)) || !/startujScene\(/.test(czytaj(f)));
  ok(!wlasneR2.length, `ceremonie, gablota, losowanie, ośrodek, baza, ćwiczenia, mapa, murawa, tło menu: ta sama fabryka (startujScene)${wlasneR2.length ? ` — własny: ${wlasneR2.join(", ")}` : ""}`);
  ok(/from "\.\/zywePostacie\/rozmowaZywa"/.test(czytaj("src/ui/three/Szatnia3D.tsx")) && !/naMowe\(/.test(czytaj("src/ui/three/Szatnia3D.tsx")), "szatnia: głos→usta i mimika z tego samego modułu co konferencje i rozmowy");
  ok(!KZ.some((f) => /function\s+(startujScene|nalozFakture|tkaninaDlaRoli)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii rundy 2 (start sceny, faktury, tkaniny cywilne)");
  const tk = await import("../../src/ui/three/zasoby/tkaninyCywilne");
  ok(tk.tkaninaDlaRoli("prezes", false) === "welna" && tk.tkaninaDlaRoli("trener", true) === "dres", "tkaniny cywilne: jedna reguła dla wszystkich scen (garnitur, dres sztabu)");
}

// ——— 39. paczka P10: jeden system ekranów i skaner twarzy w obu kreatorach ———
async function sekcjaP10() {
  console.log("39. Paczka P10 — jeden system ekranów (arkusz, belka, scena 3D nagłówka) i skaner w obu kreatorach");
  // jeden arkusz / belka / scena — bez kopii w karierze zawodnika
  ok(!KZ.some((f) => /function (ArkuszEkranu|BelkaEkranu|ScenaNaglowka|rozmiarNazwy|SkanerKreatora|PrzyciskSkanera)\b/.test(fs.readFileSync(f, "utf8")) && !f.endsWith("KreatorWygladu.tsx")), "kariera zawodnika nie ma własnych kopii arkusza, belki, sceny nagłówka, długich nazw ani przycisku skanera");
  // 2.1.9: scena 3D w JEDNYM nagłówku kariery (ds/naglowekKariery) — App.tsx i kariera zawodnika go importują
  ok(/import\("\.\.\/tlo3d\/ScenaNaglowka"\)/.test(czytaj("src/ui/ds/naglowekKariery.tsx")) && imp("App.tsx", /ds\/naglowekKariery$/) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/naglowekKariery$/), "scena 3D nagłówka: ten sam moduł i ten sam nagłówek kariery w karierze menedżera (App) i zawodnika");
  ok(/<NaglowekKariery s=\{s\} zakladka=\{SCENA_ZAKLADKI\[zak\]/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "kariera zawodnika: scena 3D zakładki w nagłówku także na telefonie (jak u menedżera)");
  ok(imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/naglowki$/) && imp("src/ui/Wiecej.tsx", /ds\/naglowki$/), "belka ekranu (ds/naglowki) wspólna: „Więcej” menedżera i kariera zawodnika");
  // runda 2: te same okna i ten sam ruch w obu karierach
  ok(imp("src/ui/zawodnik/RaportMeczuZawodnika.tsx", /ds\/arkusz$/) && imp("src/ui/ProfilZawodnika.tsx", /ds\/arkusz$/) && imp("src/ui/Finanse.tsx", /ds\/arkusz$/),
    "okna obu karier na jednym ArkuszEkranu (raport meczu zawodnika, profil zawodnika, okna klubu menedżera)");
  ok(/<PrzejscieZakladki klucz=\{zak\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /<PrzejscieZakladki klucz=\{zakladka\}/.test(czytaj("App.tsx")) && imp("src/ui/zawodnik/KarieraZawodnika.tsx", /ds\/przejscia$/),
    "zmiana zakładki: to samo przejście (ds/przejscia) w karierze menedżera i zawodnika");
  ok(["src/ui/zawodnik/KontraktZawodnika.tsx", "src/ui/zawodnik/SzatniaZawodnika.tsx", "src/ui/Transfery.tsx", "src/ui/TaktykaPanel.tsx"].every((f) => imp(f, /ds\/uklad$/)),
    "tablet: te same dwie kolumny (KolumnyUkladu) w ekranach obu karier (kontrakt, szatnia, transfery, taktyka)");
  // skaner: ten sam komponent na kroku „Twarz” obu kreatorów, ten sam stan kreatora i zapis parametrów
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /KreatorWygladu$/) && /<SkanerKreatora /.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "kreator zawodnika (kariera zawodnika): SkanerKreatora z KreatorWygladu");
  ok(imp("src/ui/trener/KreatorMenedzera.tsx", /zawodnik\/KreatorWygladu$/) && /<SkanerKreatora /.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")), "kreator menedżera: ten sam SkanerKreatora z KreatorWygladu");
  ok(imp("src/ui/zawodnik/KreatorWygladu.tsx", /skaner\/PrzyciskSkanera$/) && imp("src/ui/zawodnik/EdytorWygladu.tsx", /skaner\/PrzyciskSkanera$/), "SkanerKreatora i edytor wyglądu — jeden PrzyciskSkanera (ui/skaner)");
  // ten sam zapis: wynik skanu → suwaki → tylkoZmiany → wyglad postaci; w obu trybach ta sama funkcja dla tego samego DNA
  const { wartosciBazowe, tylkoZmiany } = await import("../../src/ui/zawodnik/wygladSchemat");
  const { scalSkan } = await import("../../src/ui/skaner/adapter");
  const dna = 9191, baza = wartosciBazowe(dna, 180, 18);
  const skan = { m_noseWidth: 0.27, m_jawWidth: -0.18 };
  const wz = tylkoZmiany(scalSkan({ ...baza }, skan), baza), wm = tylkoZmiany(scalSkan({ ...baza }, skan), baza);
  ok(JSON.stringify(wz) === JSON.stringify(wm) && Object.values(wz.v).every((x) => typeof x === "number"), "skan → zapis wyglądu: identyczne parametry (same liczby) w kreatorze zawodnika i menedżera");
  ustawZiarno(3939); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Skan", nazwisko: "Testowy", dataUr: `09.09.${zs.sezon - 19}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId, dna, wyglad: wz } as Parameters<typeof stworzKariereZawodnika>[1]));
  const zaw = mojZawodnik(zs);
  // strażnik unikalności twarzy (wygladDoNadania) może przesunąć wartości o drobną, deterministyczną poprawkę
  const zv = (zaw?.wyglad?.v ?? {}) as Record<string, number>;
  ok(!!zaw && Object.entries(skan).every(([k, x]) => Math.abs((zv[k] ?? 99) - x) < 0.08) && Object.values(zv).every((x) => typeof x === "number"), `kariera zawodnika: parametry ze skanu zapisane w postaci, same liczby (nos ${zv.m_noseWidth?.toFixed(2)}, żuchwa ${zv.m_jawWidth?.toFixed(2)})`);
  // kreator menedżera: ten sam wynik skanu (dla menedżera) zapisany jako wygląd trenera w obu trybach (świat menedżera i zawodnika)
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const dT = propozycjeTwarzy(ms, 1, "p10-skan")[0];
  const bT = wartosciBazowe(dT, 181, 18), wT = tylkoZmiany(scalSkan({ ...bT }, skan), bT);
  const dm = { imie: "Jerzy", nazwisko: "Skanowy", dataUr: "02.02.1979", wzrost: 181, dna: dT, wyglad: wT, licencja: "C" as const, profil: { ...PROFIL_DOMYSLNY } };
  zastosujMenedzera(ms, JSON.parse(JSON.stringify(dm))); zastosujMenedzera(zs, JSON.parse(JSON.stringify(dm)));
  const tv = (ms.trenerWyglad?.v ?? {}) as Record<string, number>;
  ok(JSON.stringify(ms.trenerWyglad) === JSON.stringify(zs.trenerWyglad) && Object.entries(skan).every(([k, x]) => Math.abs((tv[k] ?? 99) - x) < 0.08), "kreator menedżera: parametry ze skanu zapisane jako wygląd trenera — identycznie w obu trybach");
}

// ——— 37. paczka P8 (pkt 42): twarze prawdziwych osób na podobieństwo (parametry z wzoru) — jeden silnik ———
async function sekcjaP8Twarze() {
  console.log("37. Paczka P8 — twarze z wzoru (parametry skanera, bez zdjęć): te same w obu trybach i wszystkich miejscach");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const TR = await import("../../src/data/twarzeRealne");
  const { twarzWzoru, kluczPortretu } = await import("../../src/ui/three/twarzParametry");
  const { osobaRealna } = await import("../../src/engine/generatorSedziow/obsada");
  const { dnaOsoby: dnaO } = await import("../../src/engine/dna");
  const ile = TR.liczbaTwarzyWzoru();
  ok(ile.osoby > 0, `dane: ${ile.osoby} osób i ${ile.sedziowie} sędziów z twarzą z wzoru (data/twarzeRealne)`);
  ustawZiarno(3737); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Wzorowy", dataUr: `04.04.${zs.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const zWzorem = Object.values(ms.zawodnicy).filter((z) => z.realny && twarzWzoru({ seed: z.imie + z.nazwisko, realna: true }));
  ok(zWzorem.length > 0, `świat gry: ${zWzorem.length} realnych zawodników z twarzą z wzoru`);
  const os = (s: typeof zs, id: string) => { const z = s.zawodnicy[id]; return { dna: dnaO("zawodnik", z.id, z.dna), seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: (z.poz === "BR" ? "bramkarz" : "zawodnik") as "bramkarz" | "zawodnik", realna: !!z.realny }; };
  const lista = zWzorem.slice(0, 40).map((z) => z.id);
  ok(lista.every((id) => JSON.stringify(parametryTwarzy(os(zs, id))) === JSON.stringify(parametryTwarzy(os(ms, id)))), `kariera zawodnika i menedżera: te same parametry twarzy (${lista.length} osób z wzorem)`);
  // portret 2D/karta (seed „Imię Nazwisko”) i model 3D w meczu (seed imię+nazwisko bez spacji) — ten sam wzór
  ok(lista.every((id) => { const z = ms.zawodnicy[id]; return twarzWzoru({ seed: `${z.imie} ${z.nazwisko}`, realna: true }) === twarzWzoru({ seed: z.imie + z.nazwisko, realna: true }); }), "portret/karta (Imię Nazwisko) i model 3D meczu (ImięNazwisko): ten sam wzór");
  const z0 = ms.zawodnicy[lista[0]]; const o0 = os(ms, lista[0]);
  const wz = twarzWzoru(o0)!; const p0 = parametryTwarzy(o0);
  ok(Object.entries(wz).filter(([k]) => k.startsWith("m_")).every(([k, v]) => Math.abs((p0.morfy[k.slice(2)] ?? 0) - Math.max(-1, Math.min(1.2, v))) < 0.6), `${z0.imie} ${z0.nazwisko}: kształt twarzy z wzoru trafia do morfów (przed starzeniem/mimiką)`);
  // starzenie dalej działa (wzór = baza)
  const mlody = parametryTwarzy({ ...o0, wiek: 22 }), stary = parametryTwarzy({ ...o0, wiek: 68 });
  ok(stary.siwizna > mlody.siwizna || stary.zmarszczki > mlody.zmarszczki, "starzenie działa na twarzy z wzoru (siwizna/zmarszczki rosną z wiekiem)");
  // generowany imiennik (bez flagi realny) — twarz z DNA
  ok(!twarzWzoru({ seed: z0.imie + z0.nazwisko, realna: false }) && JSON.stringify(parametryTwarzy({ ...o0, realna: false })) !== JSON.stringify(p0), "imiennik bez flagi realny nie dostaje twarzy z wzoru");
  ok(kluczPortretu(o0) !== kluczPortretu({ ...o0, realna: false }), "pamięć portretów: osobny klucz dla twarzy z wzoru");
  // sędziowie PZPN: klucz DNA (obsada KS PZPN) — ten sam w portrecie i meczu 3D
  const sk = TR.kluczeTwarzyWzoru().sedziowie[0];
  if (sk) {
    const dna = Number(sk); ok(!!twarzWzoru({ seed: "", dna }) && TR.idTwarzySedziego(dna) === `wzor:${dna}`, "sędzia PZPN: twarz z wzoru po DNA (portret i mecz 3D znają tylko DNA)");
  }
  const { KS_PZPN } = await import("../../src/data/sedziowieKs");
  const ks = Object.values(KS_PZPN).flatMap((l) => Object.values(l).flat());
  const zTwarza = ks.map((o) => osobaRealna(o)).filter((o) => o.twarzZdjecieId);
  ok(zTwarza.every((o) => o.twarzZdjecieId === TR.idTwarzySedziego(dnaO("sedzia", `${o.imie} ${o.nazwisko}|centralny`))), `obsada KS PZPN: pole twarzZdjecieId = twarz z wzoru (${zTwarza.length} sędziów)`);
  // jedno źródło prawdy: wzór czyta tylko twarzParametry (portret 2D/3D, karta, konferencje, sceny 3D, mecz liczą parametryTwarzy)
  const uz: string[] = [];
  (function chodz(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) chodz(q); else if (/\.tsx?$/.test(e.name) && /twarzWzoru(Osoby|Sedziego)\(/.test(fs.readFileSync(q, "utf8"))) uz.push(path.relative(GRA, q)); } })(path.join(GRA, "src"));
  ok(uz.length === 2 && uz.includes("src/ui/three/twarzParametry.ts") && uz.includes("src/data/twarzeRealne.ts"), `wzór czyta tylko twarzParametry (${uz.join(", ")})`);
  ok(!KZ.some((f) => /twarzeRealne|twarzWzoru/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnej kopii twarzy z wzoru");
}

// ——— 40. paczka P11 (pkt 42c): twarze prawdziwych osób, runda 5 (kształt dopasowany do zdjęcia, przegląd ręczny) — jeden silnik ———
async function sekcjaP11Twarze() {
  console.log("40. Paczka P11 — twarze z wzoru, runda 5 (przegląd ręczny, łysienie, okulary): te same w obu trybach i wszystkich miejscach");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { twarzWzoru } = await import("../../src/ui/three/twarzParametry");
  const { dnaOsoby: dnaO } = await import("../../src/engine/dna");
  ustawZiarno(4040); let zs = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(zs, "amator")[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Piotr", nazwisko: "Przegladowy", dataUr: `04.04.${zs.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId }));
  const ms = JSON.parse(JSON.stringify(zs)) as typeof zs; delete ms.karieraZawodnika;
  const pewni = Object.values(ms.zawodnicy).filter((z) => z.realny && twarzWzoru({ seed: z.imie + z.nazwisko, realna: true })?.pewny === 1);
  ok(pewni.length >= 30, `świat gry: ${pewni.length} realnych zawodników z twarzą sprawdzoną ręcznie (przegląd P11)`);
  const os = (s: typeof zs, id: string) => { const z = s.zawodnicy[id]; return { dna: dnaO("zawodnik", z.id, z.dna), seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: (z.poz === "BR" ? "bramkarz" : "zawodnik") as "bramkarz" | "zawodnik", realna: !!z.realny }; };
  const lista = pewni.map((z) => z.id);
  ok(lista.every((id) => JSON.stringify(parametryTwarzy(os(zs, id))) === JSON.stringify(parametryTwarzy(os(ms, id)))), `kariera zawodnika i menedżera: te same parametry twarzy (${lista.length} osób z przeglądu)`);
  ok(lista.every((id) => { const z = ms.zawodnicy[id]; return twarzWzoru({ seed: `${z.imie} ${z.nazwisko}`, realna: true }) === twarzWzoru({ seed: z.imie + z.nazwisko, realna: true }); }), "portret/karta i model 3D meczu: ten sam wzór z przeglądu");
  // zarost i fryzura z przeglądu: te same w portrecie i w meczu (mecz liczy parametryTwarzy z tym samym seedem)
  ok(lista.every((id) => { const a = parametryTwarzy(os(ms, id)), z = ms.zawodnicy[id]; const b = parametryTwarzy({ ...os(ms, id), seed: `${z.imie} ${z.nazwisko}` }); return a.zarost === b.zarost && a.fryzura === b.fryzura && JSON.stringify(a.wlosy) === JSON.stringify(b.wlosy); }), "zarost, fryzura i kolor włosów z przeglądu: te same w portrecie i w meczu 3D");
  // trenerzy klubów z przeglądem (okulary tylko poza boiskiem; ten sam wynik w obu trybach)
  const tr = Object.values(ms.kluby).filter((k) => k.trenerReal && twarzWzoru({ seed: `${k.trenerImie ?? ""} ${k.trenerNazwisko}`, realna: true })?.pewny === 1);
  ok(tr.length >= 5, `trenerzy klubów z twarzą z przeglądu: ${tr.length}`);
  ok(tr.every((k) => { const o = { seed: `${k.trenerImie ?? ""} ${k.trenerNazwisko}`, realna: true, rola: "trener" as const, wiek: k.trenerWiek ?? 45, dna: 4040 }; const w = twarzWzoru(o)!; const p = parametryTwarzy(o); return w.okulary == null || (w.okulary === 1 ? p.okulary === 0 : p.okulary === w.okulary - 1); }), "okulary trenerów z przeglądu zdjęcia (bez okularów / oprawki) — w portrecie, konferencji i scenach 3D");
  ok(!KZ.some((f) => /twarzeRealne|twarzWzoru|paczka-p11/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnej kopii twarzy z wzoru ani przeglądu");
}

async function sekcjaP12Herby() {
  console.log("\n41. Paczka P12 — herby obcych klubów i federacji: jedna mapa i jedna funkcja (herbDlaNazwy) dla wszystkich trybów");
  await import("../herby-brakujace/png"); // require(*.png) w Node — jak w testerach herbów
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const { HERB_OBCE_NAZWY, HERBY_OBCE } = await import("../../src/data/herbyObce");
  const { HERBY_Z } = await import("../../src/data/reprezentacje-zagraniczne/herby");
  const m = swiatMenedzera(), z = swiatZawodnika();
  const nowe = Object.entries(HERB_OBCE_NAZWY).filter(([, k]) => k.startsWith("obcy-p12-"));
  ok(nowe.length > 0 && nowe.every(([, k]) => !!HERBY_OBCE[k]), `nowe herby P12 w jednej mapie HERBY_OBCE (${nowe.length} nazw)`);
  const sig = (s: StanGry) => JSON.stringify(nowe.map(([n]) => herbDlaNazwy(s, n)));
  ok(sig(m) === sig(z), "menedżer i kariera zawodnika: te same herby dla nowych nazw (herbDlaNazwy)");
  ok(nowe.every(([n, k]) => { const h = herbDlaNazwy(m, n); return h.typ === "plik" && h.klucz === k; }), "każda nowa nazwa trafia w swój herb (typ „plik”)");
  ok(Object.keys(HERBY_Z).length >= 142, `herby federacji: jedna mapa HERBY_Z (${Object.keys(HERBY_Z).length}) dla selekcjonera, kadrowicza i UEFA`);
  const wlasne = [...KZ, ...pliki(path.join(GRA, "src/engine"))].filter((f) => /assets\/herby\/(obce|reprezentacje)\//.test(fs.readFileSync(f, "utf8")));
  ok(wlasne.length === 0, `silnik i kariera zawodnika bez własnych kopii plików herbów${wlasne.length ? ": " + wlasne.map((f) => path.basename(f)).join(", ") : ""}`);
}

// ——— 42. paczka P13 (przepisy): doszkalanie i ważność licencji trenera wg Konwencji Trenerskiej PZPN 2025 — jeden silnik ———
async function sekcjaP13() {
  console.log("42. Paczka P13 — doszkalanie trenerów (15 pkt, formy szkoleń, opłaty, ważność do 31.12) — jeden rdzeń dla menedżera, trenera bez pracy i sztabu");
  const D = await import("../../src/engine/trenerProfil");
  const { licencjaWygasla } = await import("../../src/engine/licencje");
  const m = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry, z = JSON.parse(JSON.stringify(swiatZawodnika())) as StanGry;
  // menedżer (kasa klubu) i trener bez pracy (oszczędności) — ten sam rdzeń zaliczDoszkalanie: te same punkty, ten sam moment przedłużenia
  const przebieg = (s: StanGry, portfel: boolean) => {
    s.trenerLicencja = "B"; s.trenerLicencjaOd = s.sezon - 2; s.trenerDoszkalanie = []; s.wiadomosci = [];
    if (!s.kluby[s.mojKlub]) s.mojKlub = Object.keys(s.kluby).sort()[0];
    const kasa = { v: 1e6 }; s.kluby[s.mojKlub].kasa = 1e6;
    const wyn: string[] = [];
    for (const f of ["kursokonferencja", "konferencja", "warsztaty", "konferencjaOnline", "webinar", "kursokonferencja", "konferencja"] as const) {
      const b = portfel ? D.zaliczDoszkalanie(s, f, { ile: () => kasa.v, zaplac: (x) => { kasa.v -= x; } }) : D.doszkalanie(s, f);
      wyn.push(`${f}:${b ?? "ok"}:${D.godzinyDoszkalania(s)}:${s.trenerLicencjaOd}`); s.kolejka++;
    }
    return wyn.join("|");
  };
  const a = przebieg(m, false), b = przebieg(JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry, true);
  ok(a === b, "doszkalanie: menedżer (kasa klubu) i trener bez pracy (oszczędności) — identyczny przebieg punktów i przedłużenia");
  ok(/kursokonferencja:ok:5:/.test(a) && /webinar:ok:/.test(a) && /kursokonferencja:Kursokonferencja PZPN odbywa się raz w sezonie/.test(a) && m.trenerLicencjaOd === m.sezon,
    `punktacja zał. 4 Konwencji (5/3/2/2/1 pkt), kursokonferencja raz w sezonie, 15 pkt w ostatnim roku → przedłużenie (${a.split("|").map((x) => x.split(":")[2]).join(",")})`);
  // ważność licencji do 31.12 — ta sama funkcja dla świata menedżera i zawodnika (po przejściu zawodnika na trenera)
  for (const s of [m, z]) s.trenerLicencjaOd = s.sezon - 4;
  ok(licencjaWygasla(m) && licencjaWygasla(z), "licencja wygasła (ponad 3 lata) — ta sama funkcja w obu trybach");
  for (const s of [m, z]) s.trenerLicencjaOd = s.sezon;
  ok(!licencjaWygasla(m) && !licencjaWygasla(z) && D.trybPrzedluzenia(m) === "zwyczajny", "świeża licencja ważna, przedłużenie w trybie zwyczajnym");
  // migracja zapisów: dawne konferencje (h = 5, bez formy) liczą się w pełni
  m.trenerLicencjaOd = m.sezon - 2; m.trenerDoszkalanie = [{ sezon: m.sezon - 1, kolejka: 3, h: 5 }, { sezon: m.sezon, kolejka: 1, h: 5 }];
  ok(D.godzinyDoszkalania(m) === 10, "zapisy sprzed P13: dawne konferencje 5 + 5 = 10 pkt (żadna godzina nie przepada)");
  // brak kopii zasad: bezPracy, sztab, kariera zawodnika
  ok(!/KOSZT_DOSZKALANIA/.test(czytaj("src/engine/karuzelaTrenerska/bezPracy.ts")) && /zaliczDoszkalanie\(/.test(czytaj("src/engine/karuzelaTrenerska/bezPracy.ts")), "trener bez pracy korzysta z rdzenia trenerProfil.zaliczDoszkalanie (bez własnego cennika)");
  ok(/FORMY_DOSZKALANIA\[/.test(czytaj("src/engine/generatorSztabu/zycie.ts")) && !/\[4, 4, 5, 6, 8\]/.test(czytaj("src/engine/generatorSztabu/zycie.ts")), "sztab: punkty doszkalania z tej samej tabeli (zał. 4 Konwencji)");
  ok(!KZ.some((f) => /GODZINY_DOSZKALANIA\s*=|FORMY_DOSZKALANIA\s*[:=]/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych zasad doszkalania");
}

// ——— 43. paczka P14 (herby fair use): nowe herby obcych klubów w tym samym rejestrze — jeden silnik dla wszystkich trybów ———
async function sekcjaP14Herby() {
  console.log("\n43. Paczka P14 — kolejne herby obcych klubów: jedna mapa (HERBY_OBCE) i jedna funkcja (herbDlaNazwy) dla każdego trybu");
  await import("../herby-brakujace/png"); // require(*.png) w Node — jak w testerach herbów
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const { HERB_OBCE_NAZWY, HERBY_OBCE } = await import("../../src/data/herbyObce");
  const m = swiatMenedzera(), z = swiatZawodnika();
  const nowe = Object.entries(HERB_OBCE_NAZWY).filter(([, k]) => k.startsWith("obcy-p14-"));
  const pliki14 = new Set(nowe.map(([, k]) => k));
  ok(nowe.length > 0 && nowe.every(([, k]) => !!HERBY_OBCE[k]), `nowe herby P14 w jednej mapie HERBY_OBCE (${pliki14.size} herbów, ${nowe.length} nazw)`);
  ok(Object.keys(HERBY_OBCE).filter((k) => k.startsWith("obcy-p14-")).every((k) => nowe.some(([, kk]) => kk === k)), "każdy herb P14 ma co najmniej jedną nazwę klubu z gry");
  const sig = (s: StanGry) => JSON.stringify(nowe.map(([n]) => herbDlaNazwy(s, n)));
  ok(sig(m) === sig(z), "menedżer i kariera zawodnika: te same herby dla nowych nazw P14 (herbDlaNazwy)");
  ok(nowe.every(([n, k]) => { const h = herbDlaNazwy(m, n); return h.typ === "plik" && h.klucz === k; }), "każda nowa nazwa P14 trafia w swój herb (typ „plik”) w każdym trybie");
  const wlasne = [...KZ, ...pliki(path.join(GRA, "src/engine"))].filter((f) => /obcy-p14-|assets\/herby\/obce\//.test(fs.readFileSync(f, "utf8")));
  ok(wlasne.length === 0, `silnik i kariera zawodnika bez własnych kopii herbów P14${wlasne.length ? ": " + wlasne.map((f) => path.basename(f)).join(", ") : ""}`);
}

// ——— 44. paczka P15 (pkt 42): twarze kadry A i sędziów (ten sam silnik co zawodnicy; polski sędzia UEFA = ta sama osoba co w KS PZPN) ———
async function sekcjaP15Twarze() {
  console.log("44. Paczka P15 — twarze z wzoru: kadra A i sędziowie (KS PZPN, Polacy w pucharach UEFA) — te same w każdym trybie");
  const TR = await import("../../src/data/twarzeRealne");
  const { twarzWzoru } = await import("../../src/ui/three/twarzParametry");
  const { osobaRealna } = await import("../../src/engine/generatorSedziow/obsada");
  const U = await import("../../src/engine/generatorSedziow/uefa");
  const { KS_PZPN } = await import("../../src/data/sedziowieKs");
  const m = swiatMenedzera(), z = swiatZawodnika();
  // kadra A: realni zawodnicy z twarzą z wzoru — identyczne parametry w świecie menedżera i kariery zawodnika
  const kadra = ["Oskar Kubiak", "Michał Skóraś", "Tymoteusz Puchacz", "Filip Rózga", "Arkadiusz Pyrka", "Łukasz Poręba"]; // P15: dociągnięte po limicie Commons z P11
  const zW = kadra.filter((n) => twarzWzoru({ seed: n, realna: true }));
  ok(zW.length >= 4, `kadra A: ${zW.length}/${kadra.length} sprawdzanych kadrowiczów ma twarz z wzoru`);
  // kadrowicze spoza ligi gry (zagranica) — pula reprezentacji (generatorReprezentacji/pula.zasiejKadrowiczow), wspólna dla obu trybów
  const { zasiejKadrowiczow } = await import("../../src/engine/generatorReprezentacji/pula");
  const pula = (s: StanGry) => { const st = { poza: {} } as unknown as Parameters<typeof zasiejKadrowiczow>[1]; zasiejKadrowiczow(JSON.parse(JSON.stringify(s)) as StanGry, st, s.sezon); return st.poza as Record<string, { imie: string; nazwisko: string; dna: number; realny?: boolean }>; };
  const pm = pula(m), pz = pula(z);
  const par = (p: typeof pm, n: string) => { const x = Object.values(p).find((q) => q.realny && `${q.imie} ${q.nazwisko}` === n); return x ? JSON.stringify(parametryTwarzy({ seed: x.imie + x.nazwisko, realna: true, wiek: 26, kraj: "Polska", rola: "zawodnik", dna: x.dna })) : "brak"; };
  const wSwiecie = zW.filter((n) => par(pm, n) !== "brak");
  ok(wSwiecie.length >= 4 && wSwiecie.every((n) => par(pm, n) === par(pz, n) && !!twarzWzoru({ seed: n.replace(" ", ""), realna: true })), `kadra A (pula reprezentacji): menedżer i kariera zawodnika — te same parametry twarzy z wzoru (${wSwiecie.length} kadrowiczów)`);
  // sędziowie: twarz po DNA — obsada krajowa (KS PZPN) i puchary UEFA dają to samo DNA i ten sam wzór
  const ks = [...new Map(Object.values(KS_PZPN).flatMap((l) => Object.values(l).flat()).map((o) => [`${o.imie} ${o.nazwisko}`, o])).values()];
  const zTw = ks.map((o) => osobaRealna(o)).filter((o) => o.twarzZdjecieId);
  ok(zTw.length >= 5, `sędziowie KS PZPN z twarzą z wzoru: ${zTw.length} (${zTw.map((o) => o.nazwisko).join(", ")})`);
  ok(zTw.every((o) => !!twarzWzoru({ seed: "", dna: o.dna })), "sędzia: wzór po DNA (portret, karta, mecz 3D)");
  if (U.sedziowieUefaWczytani()) {
    const pl: { imie: string; nazwisko: string; dna: number; twarzZdjecieId?: string | null }[] = [];
    for (let i = 0; i < 4000 && pl.length < 40; i++) {
      const o = U.obsadaUefa({ rozgrywki: "LM", etap: "faza ligowa", krajDom: "Hiszpania", krajGosc: "Niemcy", klucz: `p15-${i}` });
      if (o) for (const x of [o.glowny, ...o.asystenci, o.czwarty, o.varSedzia, o.avarSedzia]) if (x && x.real && x.kraj === "Polska") pl.push(x);
    }
    ok(pl.length > 0, `puchary UEFA: polscy sędziowie w obsadach (${new Set(pl.map((x) => x.nazwisko)).size} osób)`);
    const zgodne = pl.filter((x) => ks.some((k) => k.imie === x.imie && k.nazwisko === x.nazwisko));
    ok(zgodne.every((x) => { const r = osobaRealna(x); return r.dna === x.dna && (r.twarzZdjecieId ?? null) === (x.twarzZdjecieId ?? null); }), `polski sędzia w pucharach = ta sama osoba co w KS PZPN: to samo DNA i ta sama twarz (${zgodne.length} wystąpień)`);
    ok(zgodne.some((x) => !!x.twarzZdjecieId && !!twarzWzoru({ seed: "", dna: x.dna })), "puchary UEFA: polski sędzia z twarzą z wzoru (np. Marciniak) ma ją także w meczu pucharowym");
  } else ok(false, "listy sędziów UEFA niewczytane");
  // jeden silnik: wzór czyta tylko twarzParametry; kariera zawodnika bez kopii
  ok(!KZ.some((f) => /twarzeRealne|twarzWzoru|idTwarzySedziego/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnej kopii twarzy kadry ani sędziów");
  void TR;
}

async function sekcjaP16Sceny3d() {
  console.log("45. Paczka P16 — sceny 3D rozmów (rozmowa, konferencja, szatnia): porty TSL postaci dla WebGPU, mowa ust na postaciach proceduralnych, mimika i tkaniny w trybie lekkim — ten sam kod 3D dla menedżera i zawodnika");
  const Z = await import("../../src/ui/three/renderer/zgodnosc");
  const porty = czytaj("src/ui/three/renderer/portyPostaci.ts");
  for (const r of ["twarz", "skora", "mankiet", "stroj", "getry", "skarpety", "buty", "tkanina"])
    ok(Z.PORTY_ZNANE.has(r) && porty.includes(`PORTY.set("${r}"`), `port TSL „${r}” zarejestrowany i znany ocenie zgodności`);
  // znacznik portu w module postaci — materiał bez portu (GLSL) dalej cofa scenę do WebGL
  const znaczniki: [string, RegExp][] = [["src/ui/three/pilkarzModel.ts", /oznaczTSL\(m, "stroj"/], ["src/ui/three/pilkarzModel.ts", /oznaczTSL\(m, ?"getry"/],
    ["src/ui/three/twarzModelu.ts", /oznaczTSL\(mat, ?"twarz"/], ["src/ui/three/korki3d.ts", /oznaczTSL\(mat, ?"buty"/], ["src/ui/three/skarpety3d.ts", /oznaczTSL\(m, ?"skarpety"/]];
  for (const [p, re] of znaczniki) ok(re.test(czytaj(p)), `${p.split("/").pop()}: materiał oznaczony portem TSL (${re.source.split('"')[1]})`);
  const ren = czytaj("src/ui/three/renderer/utworzRenderer.ts"), gpu = czytaj("src/ui/three/renderer/webgpuModul.ts");
  ok(/WERSJA_PORTOW\s*=/.test(ren) && /startsWith\(`?\$?\{?WERSJA_PORTOW|WERSJA_PORTOW\}\|/.test(ren), "pamięć scen niezgodnych z WebGPU wersjonowana portami (nowe porty = nowa próba WebGPU)");
  ok(/"frame" in info\.render/.test(gpu), "WebGPU: licznik klatek info.render.frame (szkielet i mimika postaci nie stoją w pozie bazowej)");
  ok(/tylkoWebGL|zapamietajNiezgodna/.test(ren), "WebGL zostaje bezpiecznym zapasem (urządzenia bez WebGPU nie tracą sceny)");
  const zyc = czytaj("src/ui/three/zywePostacie/zycie3d.ts"), zaw = czytaj("src/ui/three/zawodnik3d.ts");
  ok(/mowaW\s*=/.test(zyc) && /mowaW/.test(zaw), "mowa: usta postaci proceduralnej (zapas bez twarzy realnej) poruszają się z wizemów głosu");
  for (const p of ["src/ui/three/Rozmowa3D.tsx", "src/ui/three/Konferencja3D.tsx", "src/ui/three/Szatnia3D.tsx"]) {
    const t = czytaj(p);
    ok(/uproscMaterialy\([^)]*twarze: true/.test(t), `${p.split("/").pop()}: tryb lekki (iPhone) zachowuje uproszczoną mimikę twarzy`);
  }
  ok(/else if \(o\.cywil\)/.test(czytaj("src/ui/three/pilkarzModel.ts")), "tkaniny cywilne także w trybie lekkim (tani normalMap na Lambercie)");
  // jeden kod scen dla obu trybów: ekrany rozmów nie rozróżniają menedżera i zawodnika przy wyborze renderera
  for (const p of ["src/ui/three/Rozmowa3D.tsx", "src/ui/three/Konferencja3D.tsx", "src/ui/three/Szatnia3D.tsx"])
    ok(!/trybGry|perspektywaZawodnika/.test(czytaj(p)), `${p.split("/").pop()}: brak gałęzi per tryb gry w scenie 3D`);
  // pkt 3: Stadion 3D „Mój klub” (menedżer i zawodnik — ta sama karta klubu) na wspólnej fabryce scen
  const st = czytaj("src/ui/three/Stadion3DWidok.tsx");
  ok(/startujScene\(el, \{ nazwa: tlo \? "stadion-tlo" : "stadion", kadr: klKadru/.test(st) && !/new THREE\.WebGLRenderer\(/.test(st) && !/podepnijDiagnostyke\(/.test(st),
    "stadion klubu: renderer z fabryki scen (diagnostyka, prerender kadru), bez własnego WebGLRenderer");
  ok(/tylkoWebGL: zBloomem \|\| lekka/.test(st) && /composer\.render\(dt\); sz\.poKlatce\(\)/.test(st) && /sz\.klatka\(scena, cam\)/.test(st) && /sz\.czyRysowac\(/.test(st),
    "stadion klubu: poświata (EffectComposer) tylko na WebGL; rysowanie przez fabrykę, pauza poza ekranem i bateria");
  ok(/uruchomZwiedzanie\(\{ cam, el,/.test(st) && !/renderer\.domElement\.addEventListener\(/.test(st) && /naNowePlotno = \(n, st\)/.test(st),
    "stadion klubu: nasłuchy zwiedzania na ramce, strata kontekstu przepinana przy podmianie płótna");
  ok(/setProba\(\(p\) => p \+ 1\)/.test(st) && /grafika nie ruszyła w 30 s/.test(st) && /\(\) => setAwaria\("brak WebGL"\)/.test(st),
    "stadion klubu: strażnik startu i ponowienie po utracie kontekstu zachowane, brak WebGL → plan 2D");
}

// ——— 46. paczka P17 (świat): tworzenie świata i start kariery kawałkami — ten sam silnik, świat identyczny ———
async function sekcjaP17Swiat() {
  console.log("\n46. Paczka P17 — tworzenie świata i start kariery etapami (bez długich zadań): ten sam kod co nowaGra/rozpocznijKariere, świat identyczny");
  const { zbudujSwiatAsync, wykonajWKolejce } = await import("../../src/engine/etapyAsync");
  const { nowaGraEtapami } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, rozpocznijKariereEtapami } = await import("../../src/engine/sezon");
  const sc = SCIEZKI.find((x) => x.id === SCIEZKA)!;
  const klubStartu = (s: StanGry) => s.ligi[Math.min(2, s.ligi.length - 1)].kluby[1];
  // każdy wariant: świat → start kariery od razu po nim (pamięć modułów silnika należy do ostatnio zbudowanego świata — jak w grze)
  ustawZiarno(1717); const a = nowaGra("Trener P17", sc); const ja = JSON.stringify(a);
  ustawZiarno(1718); rozpocznijKariere(a, klubStartu(a)); const sa = JSON.stringify(a);
  ustawZiarno(1717); const b = await zbudujSwiatAsync("Trener P17", sc); const jb = JSON.stringify(b);
  ustawZiarno(1718); await wykonajWKolejce(() => rozpocznijKariereEtapami(b, klubStartu(b))); const sb = JSON.stringify(b);
  ok(ja === jb, `świat synchronicznie (nowaGra) i kawałkami (zbudujSwiatAsync) — identyczny bajt w bajt (${ja.length} znaków)`);
  ok(sa === sb, "start kariery synchronicznie i kawałkami (rozpocznijKariereEtapami) — identyczny stan gry");
  // granulacja: wiele krótkich etapów (po klubie, lidze, porcji osób, kołnierzach) zamiast jednego zadania
  ustawZiarno(1719); const g = nowaGraEtapami("T", sc); let n = 0, max = 0, ost = 0;
  for (;;) { const t = performance.now(); const r = g.next(); max = Math.max(max, performance.now() - t); if (r.done) break; n++; ost = r.value.krok / r.value.razem; }
  ok(n > 100 && ost > 0.95 && ost <= 1, `budowa świata w ${n} etapach, postęp dochodzi do ${Math.round(ost * 100)}% (najdłuższy etap ${Math.round(max)} ms)`);
  // jedna ścieżka dla wszystkich trybów startu
  const ng = czytaj("src/ui/NowaGra.tsx"), kz = czytaj("src/ui/zawodnik/KreatorZawodnika.tsx"), sw = czytaj("src/engine/swiat.ts"), sz = czytaj("src/engine/sezon.ts");
  ok(!/\bnowaGra\(/.test(ng) && /zbudujSwiatAsync\(/.test(ng) && !/\brozpocznijKariere\(/.test(ng) && /rozpocznijKariereEtapami\(/.test(ng),
    "kariera menedżera i własny klub (NowaGra): świat i start kariery tylko przez etapy (bez synchronicznego nowaGra/rozpocznijKariere)");
  ok(/swiatDlaKreatoraEtapami\(/.test(kz) && /stworzKariereZawodnikaEtapami\(/.test(kz) && !/swiatDlaKreatora\(|stworzKariereZawodnika\(/.test(kz),
    "kariera zawodnika (KreatorZawodnika): ten sam silnik etapami");
  ok(/return yield\* nowaGraEtapami\(/.test(czytaj("src/engine/karieraZawodnika/kreator.ts")) && /yield\* rozpocznijKariereEtapami\(/.test(czytaj("src/engine/karieraZawodnika/kreator.ts")),
    "świat i start kariery zawodnika = nowaGraEtapami / rozpocznijKariereEtapami (bez kopii)");
  ok(/export function nowaGra\([^)]*\): StanGry \{\s*const g = nowaGraEtapami\(/.test(sw) && /export function rozpocznijKariere\([^)]*\) \{\s*const g = rozpocznijKariereEtapami\(/.test(sz),
    "nowaGra i rozpocznijKariere to opakowania generatorów etapów (jeden kod, nie dwa)");
}

// ——— 47. paczka P18: herb 3D — jedna bryła herbu z tej samej funkcji co herb UI, dla klubów i kadr, w obu trybach ———
async function sekcjaP18Herb3d() {
  console.log("47. Paczka P18 — herb 3D (three/herb3d.ts): obraz z tej samej funkcji co herb UI (kluczHerbu / herbDlaNazwy / herbFederacji), kluby i kadry, menedżer = kariera zawodnika");
  await import("../herby-brakujace/png");
  const { zrodloHerbu3D } = await import("../../src/ui/three/herb3dObraz");
  const { kluczHerbu } = await import("../../src/ui/herbKlucz");
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const { wczytajHerbyFederacji, herbFederacji } = await import("../../src/ui/reprezentacje/herbFederacji");
  const m = swiatMenedzera(), z = swiatZawodnika();
  // kluby świata gry: plik herbu dokładnie tam, gdzie <Herb> (kluczHerbu), w pozostałych — emblemat gry
  const kluby = Object.values(m.kluby);
  const zle = kluby.filter((k) => { const r = zrodloHerbu3D({ klub: k }); const kl = kluczHerbu(k); return k.herbWlasny ? r.typ !== "zasob" : kl ? r.klucz !== `plik:${kl}` : r.typ !== "emblemat"; });
  ok(zle.length === 0, `herb 3D klubu = herb UI (kluczHerbu) dla ${kluby.length} klubów świata${zle.length ? ": " + zle.slice(0, 5).map((k) => k.nazwa).join(", ") : ""}`);
  // klub po nazwie (transfery, puchary, kadry rywali): ten sam wybór co <HerbKlubuNazwa> (herbDlaNazwy)
  const nazwy = ["Lech Poznań", "Jagiellonia Białystok", "Legia Warszawa", "Real Madryt", "FC Barcelona", "Bayern Monachium", "Juventus", "KS Zorza Wólka Mała"];
  const zgodne = nazwy.every((n) => { const h = herbDlaNazwy(m, n), r = zrodloHerbu3D({ nazwa: n, s: m }); return h.typ === "plik" ? r.klucz === `plik:${h.klucz}` || r.typ === "zasob" : h.typ === "klub" ? r.typ === "zasob" || r.typ === "emblemat" : h.typ === "bez" ? r.typ === "brak" : r.typ === "emblemat"; });
  ok(zgodne, "herb 3D po nazwie = <HerbKlubuNazwa> (herbDlaNazwy): pliki, kluby świata, emblematy, brak klubu");
  ok(zrodloHerbu3D({ nazwa: "Real Madryt", kraj: "ESP" }).typ === "zasob" && zrodloHerbu3D({ nazwa: "Lech Poznań" }).typ === "zasob", "Real Madryt i Lech Poznań — oryginalne herby (plik), nie emblemat");
  const sig = (s: StanGry) => JSON.stringify([...nazwy.map((n) => zrodloHerbu3D({ nazwa: n, s }).klucz), ...Object.values(s.kluby).filter((k) => m.kluby[k.id]).slice(0, 80).map((k) => zrodloHerbu3D({ klub: k }).klucz)]);
  ok(sig(m) === sig(z), "kariera menedżera i kariera zawodnika: te same herby 3D (te same klucze źródeł)");
  // reprezentacje: prawdziwy herb federacji (jak <EmblematFederacji>), bez pliku — rysunek gry (SVG)
  await wczytajHerbyFederacji();
  const pol = zrodloHerbu3D({ federacja: "POL" }), brak = zrodloHerbu3D({ federacja: "XXQ", barwy: ["#123456", "#ffffff"] });
  ok(!!herbFederacji("POL") && pol.typ === "zasob" && pol.klucz === "fed:POL" && brak.typ === "svg", "kadry: herb federacji z herbFederacji (Polska — oryginał), federacja bez pliku — emblemat SVG gry");
  // jeden projekt emblematu zastępczego (UI i 3D), jeden silnik bryły, zgodność WebGPU, bez nowego renderera i bez medalionu
  const h3 = czytaj("src/ui/three/herb3d.ts"), ob = czytaj("src/ui/three/herb3dObraz.ts"), gen = czytaj("src/ui/HerbGen.tsx");
  ok(/projektHerbuGen\(/.test(gen) && /projektHerbuGen\(/.test(ob) && !/function hasz|function monogram/.test(gen), "emblemat zastępczy: jeden projekt (herbGenProjekt.ts) dla <HerbGenerowany> i herbu 3D");
  ok(!/onBeforeCompile|ShaderMaterial|new THREE\.WebGLRenderer|WebGPURenderer|getContext\("webgl/.test((h3 + ob).replace(/\/\/.*$/gm, "")), "herb 3D: materiały standardowe (WebGL i WebGPU), bez własnego renderera i kontekstu");
  ok(!/CylinderGeometry|CircleGeometry|RingGeometry|BoxGeometry/.test(h3.replace(/\/\/.*$/gm, "")) && /ExtrudeGeometry/.test(h3), "herb 3D to bryła samego herbu z konturu alfy (ExtrudeGeometry) — bez medalionu/tarczy pod herbem (herb-tlo)");
  const sceny = ["src/ui/three/Prezentacja3D.tsx", "src/ui/three/CeremoniaMistrzostwa3D.tsx", "src/ui/three/LosowanieUefa3D.tsx"];
  ok(sceny.every((f) => { const t = czytaj(f); return /utworzHerb3D\(/.test(t) && /\.zwolnij\(\)/.test(t); }), "sceny prezentacji, ceremonii mistrzostwa i losowania UEFA: herb 3D z jednego modułu (z zwolnieniem)");
  const kopie = [...pliki(path.join(GRA, "src/ui")), ...pliki(path.join(GRA, "src/engine"))].filter((f) => !/herb3d(Obraz)?\.ts$/.test(f) && /ExtrudeGeometry/.test(fs.readFileSync(f, "utf8")) && /herb/i.test(path.basename(f)));
  ok(kopie.length === 0, `brak drugiego silnika bryły herbu${kopie.length ? ": " + kopie.map((f) => path.basename(f)).join(", ") : ""}`);
}

// ——— 48. paczka P19 (portrety): pierwsze portrety 3D po pierwszej klatce, odczyt klatki po płocie GPU — jedna ścieżka dla obu trybów ———
async function sekcjaP19Portrety() {
  console.log("\n48. Paczka P19 — portrety 3D na pulpicie kariery bez długiego zadania: sylwetka do czasu renderu, render i odczyt w osobnych zadaniach, zapis po pokazaniu pulpitu — ta sama ścieżka w karierze menedżera i zawodnika");
  const { poGpu } = await import("../../src/ui/obraz3d/gpu");
  // płot GPU: WebGL2 — czeka, aż płot zostanie zasygnalizowany (wątek oddawany między sprawdzeniami); WebGL1 — jedno oddanie wątku
  let spr = 0; const usun: unknown[] = [];
  const gl2 = { SYNC_GPU_COMMANDS_COMPLETE: 1, ALREADY_SIGNALED: 2, CONDITION_SATISFIED: 3, WAIT_FAILED: 4, TIMEOUT_EXPIRED: 5, isContextLost: () => false, flush: () => {},
    fenceSync: () => ({ p: 1 }), clientWaitSync: () => (++spr >= 3 ? 2 : 5), deleteSync: (x: unknown) => { usun.push(x); } } as unknown as WebGL2RenderingContext;
  await poGpu(gl2); ok(spr >= 3 && usun.length === 1, `poGpu (WebGL2): czeka na płot w kolejnych zadaniach (${spr} sprawdzenia), płot usunięty`);
  const gl1 = { isContextLost: () => false, flush: () => {} } as unknown as WebGLRenderingContext; const t = Date.now(); await poGpu(gl1);
  ok(Date.now() - t < 500, "poGpu (WebGL1, bez płotu): od razu w następnym zadaniu");
  const lost = { ...gl2, isContextLost: () => true } as unknown as WebGL2RenderingContext; await poGpu(lost); ok(true, "poGpu: utracony kontekst nie wiesza kolejki");
  // obrazy 3D (strój, postać, przedmiot): kopia klatki dopiero po płocie GPU
  const pam = czytaj("src/ui/obraz3d/pamiec.ts");
  ok(/export async function kopiaKlatki\([^)]*gl\?/.test(pam) && /if \(gl\) await poGpu\(gl\)/.test(pam), "kopiaKlatki: odczyt po płocie GPU (render i odczyt w osobnych zadaniach)");
  for (const [p, re] of [["src/ui/three/stroj3d.ts", /kopiaKlatki\(s\.renderer\.domElement, s\.renderer\.getContext\(\)\)/], ["src/ui/obraz3d/przedmiot.ts", /kopiaKlatki\(r\.domElement, r\.getContext\(\)\)/], ["src/ui/obraz3d/postac.ts", /await poGpu\(r\.getContext\(\)\)[\s\S]{0,200}kopiaKlatki\(/]] as [string, RegExp][])
    ok(re.test(czytaj(p)), `${p.split("/").pop()}: klatka czytana po płocie GPU`);
  // portrety twarzy: kolejka asynchroniczna (render → płot → odczyt), silnik budowany w bezczynności po pierwszej klatce
  const tw = czytaj("src/ui/three/twarz3d.ts");
  ok(/async function renderujBezBlokady/.test(tw) && /await poGpu\(k\.gl\)/.test(tw) && /await renderujBezBlokady\(/.test(tw), "twarz3d: kolejka portretów — render w jednym zadaniu, odczyt w następnym (po płocie GPU)");
  ok(/await chwilaBezczynnosci\(\d+\)[^\n]*zbuduj\(\)/.test(tw), "twarz3d: silnik portretów budowany w bezczynności (ekran zdążył się narysować)");
  // UI: jeden komponent portretu (Twarz) dla obu trybów; do czasu renderu lekka sylwetka, nie obraz z puli
  const twx = czytaj("src/ui/Twarz.tsx");
  ok(/function SylwetkaPortretu/.test(twx) && /if \(czeka3d\) return <SylwetkaPortretu/.test(twx) && /usePulaGotowa\(obraz3d \|\| czeka3d \? null/.test(twx), "Twarz: sylwetka do czasu portretu 3D (bez pobierania puli), nieudany render → pula jak dawniej");
  const uzycia = [...pliki(path.join(GRA, "src/ui"))].filter((f) => /leniwe\/twarz3d|three\/twarz3d/.test(fs.readFileSync(f, "utf8")) && /portret3d\(/.test(fs.readFileSync(f, "utf8")));
  ok(uzycia.every((f) => /src\/ui\/(Twarz\.tsx|leniwe\/twarz3d\.ts)$/.test(f)), `portret3d wołany tylko przez Twarz (${uzycia.map((f) => path.basename(f)).join(", ")})`);
  ok(/from "\.\.\/Twarz"/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && !KZ.some((f) => /portret3d\(|renderujBezBlokady|poGpu\(/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika: ten sam komponent Twarz, bez własnej ścieżki portretów");
  // zapis nowej kariery po pokazaniu pulpitu (autozapis w wolnej chwili) — menedżer i zawodnik tak samo
  const app = czytaj("App.tsx");
  ok(/<NowaGra[^\n]*onStart=\{\(s\) => \{ setStan\(s\); planujAutozapis\(\(\) => zapisz\(s\)\); wejdzDoGry\(s\)/.test(app) && /<KreatorZawodnika[^\n]*onStart=\{\(s\) => \{ planujAutozapis\(\(\) => zapisz\(s\)\); wejdzDoKZ\(s\)/.test(app),
    "start kariery (menedżer i zawodnik): zapis w osobnym zadaniu po pokazaniu pulpitu");
}

// ——— 49. paczka P20: opaski na ochraniacze (marki gry, rzep) i taśma na getrach — jedna logika i jeden rysunek we wszystkich trybach ———
async function sekcjaP20Opaski() {
  console.log("\n49. Paczka P20 — opaski na ochraniacze z markami gry, rzep z tyłu, taśma na getrach (Przepis 4): ta sama logika w każdym trybie i renderze");
  const G = await import("../../src/engine/kompletMeczowy/getry");
  const { MARKI, PRAWDZIWE_MARKI } = await import("../../src/engine/generatorKorkow/marki");
  const { ubiorZawodnika } = await import("../../src/engine/generatorUbioru");
  // marki: wyłącznie wymyślone marki gry (rejestr generatorKorkow/marki), żadna nie przypomina prawdziwego producenta
  const nazwyGry = new Set(MARKI.map((m) => m.nazwa));
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  ok(G.MARKI_OPASEK.length >= 3 && G.MARKI_OPASEK.every((n) => nazwyGry.has(n)), `marki opasek z rejestru marek gry (${G.MARKI_OPASEK.join(", ")})`);
  ok(!G.MARKI_OPASEK.some((n) => PRAWDZIWE_MARKI.some((p) => norm(n).includes(p) || p.includes(norm(n)))), "żadna marka opasek nie jest prawdziwym producentem (lista PRAWDZIWE_MARKI)");
  // ten sam świat w karierze menedżera i zawodnika → te same opaski, taśma, marka i rzep każdego zawodnika
  const m = swiatMenedzera(), z = swiatZawodnika();
  const ids = Object.keys(m.zawodnicy).filter((id) => z.zawodnicy[id]).sort().slice(0, 400);
  const KOMPLETY = [{ koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" }, { koszulka: "#ffffff", dodatek: "#0b1f4b", spodenki: "#0b1f4b", getry: "#f4f4f4" },
    { koszulka: "#0b1f4b", dodatek: "#ffd400", spodenki: "#0b1f4b", getry: "#0b1f4b", getryDol: "#f4f4f4" }];
  const nogi = (s: StanGry, id: string, k: (typeof KOMPLETY)[number], w = { temp: 12, organizator: "PZPN" as const, poziom: 1 }) => { const x = s.zawodnicy[id]; return ubiorZawodnika({ id, dna: x.dna, wiek: x.wiek, wzrost: x.wzrost }, w, k, x.pozycja === "BR" ? "bramkarz" : "pole").nogi!; };
  const sig = (s: StanGry) => JSON.stringify(ids.map((id) => KOMPLETY.map((k) => { const n = nogi(s, id, k); return [n.markaOpasek, n.opaski, n.tasma]; })));
  ok(sig(m) === sig(z), `menedżer i kariera zawodnika: identyczne opaski, taśma i marka dla ${ids.length} zawodników × ${KOMPLETY.length} komplety`);
  // Przepis 4 (IFAB/PZPN/UEFA): opaska i taśma w kolorze części getra, na której leżą — także getry dwukolorowe; kadry i UEFA tak samo
  const zle: string[] = [];
  for (const id of ids) for (const k of KOMPLETY) for (const w of [{ temp: 12, organizator: "PZPN" as const, poziom: 1 }, { temp: -3, organizator: "UEFA" as const, poziom: 1 }, { temp: 20, organizator: "ZPN" as const, poziom: 8 }]) {
    const u = G.uchybieniaPrzepisu4(nogi(m, id, k, w), k.getry, (k as { getryDol?: string }).getryDol); if (u.length) zle.push(`${id}: ${u[0]}`);
  }
  ok(zle.length === 0, `Przepis 4: opaski i taśma w kolorze części getra (${ids.length * 9} kompletów nóg)${zle.length ? ": " + zle.slice(0, 3).join("; ") : ""}`);
  const wszystkie = ids.flatMap((id) => { const n = nogi(m, id, KOMPLETY[2]); return [n.opaski.kostka, n.opaski.kolano].filter((o): o is NonNullable<typeof o> => !!o); });
  ok(wszystkie.every((o) => o.rodzaj === "opaska" ? !!o.marka && o.rzep === true : !o.marka && !o.rzep), "opaska: nadruk marki i zapięcie na rzep; taśma: gładka, bez nadruku i rzepu");
  ok(wszystkie.filter((o) => o.rodzaj === "opaska").every((o) => o.szerCm === G.SZER_OPASKI_CM) && wszystkie.filter((o) => o.rodzaj === "tasma").every((o) => o.zwoje === 1 && o.szerCm === G.SZER_TASMY_CM),
    "jedna szerokość opaski i jedna szerokość taśmy u wszystkich; taśma jednym pasem");
  ok(ids.every((id) => KOMPLETY.every((k) => nogi(m, id, k).opaski.kolano === null)), "P20c: jeden pas na nogę — tylko na dole (opaska albo taśma), pod kolanem nic");
  ok(ids.every((id) => nogi(m, id, KOMPLETY[0]).markaOpasek === G.markaOpasek(id, m.zawodnicy[id].dna)), "marka opasek stała dla osoby (DNA) — ta sama w każdym meczu, scenie i trybie");
  // jedna logika: kolor opaski wybierany tylko w kolorOpaskiGetra; brak kopii w kodzie trybów
  const getry = czytaj("src/engine/kompletMeczowy/getry.ts");
  ok(/kolor: kolorOpaskiGetra\(czesc, getry, getryDol\)/.test(getry) && (getry.match(/kolorOpaskiGetra\(/g) ?? []).length <= 4, "kolor opaski/taśmy wybierany w jednym miejscu (kolorOpaskiGetra)");
  const kopie = [...KZ, ...pliki(path.join(GRA, "src/ui")), ...pliki(path.join(GRA, "src/engine"))].filter((f) => !/kompletMeczowy[\\/]getry\.ts$/.test(f) && /function (markaOpasek|kolorOpaskiGetra|uchybieniaPrzepisu4)\b|MARKI_OPASEK\s*=/.test(fs.readFileSync(f, "utf8")));
  ok(kopie.length === 0, `brak kopii logiki opasek poza kompletMeczowy/getry.ts${kopie.length ? ": " + kopie.map((f) => path.basename(f)).join(", ") : ""}`);
  // jeden rysunek: WebGL (GLSL, pełna i lekka jakość) i WebGPU (port TSL) czytają te same uniformy i tę samą teksturę nadruku
  const ub = czytaj("src/ui/ubior3d.ts"), porty = czytaj("src/ui/three/renderer/portyPostaci.ts"), zg = czytaj("src/ui/three/renderer/zgodnosc.ts"), tl = czytaj("src/ui/three/teksturaLogo.ts");
  ok(/teksturaNapisuMarki\(n\.markaOpasek/.test(ub) && /uOpLogo/.test(ub) && /uOpM/.test(ub), "ubior3d: nadruk marki z teksturaNapisuMarki(markaOpasek) w shaderze getrów (WebGL pełna i lekka)");
  ok(/userData\.getryU/.test(porty) && /opKolorT\(/.test(porty) && /opLogoT\(/.test(porty) && /G\.uOpLogo\.value/.test(porty), "port TSL getrów (WebGPU): te same uniformy getryU — opaska, nadruk, rzep, taśma");
  ok(!/BEZ_PORTU = \[[^\]]*"getryU"/.test(zg), "getry kompletu meczowego nie cofają sceny do WebGL (port TSL zarejestrowany)");
  ok(/texNapis = new Map/.test(tl) && /c\.width = 512; c\.height = 128/.test(tl), "tekstura nadruku: jedna na markę (pamięć podręczna), 512×128 — bez dużych tekstur");
  // stałe rysunku w GLSL i TSL zgodne (szerokość logo, patka 4 cm, pas rzepu 2 cm)
  const st = (t: string) => [/0\.74/.test(t), /tabL = 0\.04/.test(t) || /tabL = 0\.04/.test(t), /0\.5 \* tabL \+ 0\.02/.test(t)];
  // 2.1.14: rysunek opaski (OPASKA_GLSL) przeniesiony do opaski3d.ts — jedno źródło dla getrów, frotek i bandaży na rękach
  const opG = czytaj("src/ui/three/opaski3d.ts"), ubG = ub + "\n" + opG;
  ok(JSON.stringify(st(ubG)) === JSON.stringify(st(porty)) && st(ubG).every(Boolean) && /OPASKA_GLSL/.test(ub) && /export const OPASKA_GLSL/.test(opG), "GLSL i TSL: te same wymiary nadruku, patki i rzepu (OPASKA_GLSL w opaski3d — getry, frotki, bandaże)");
  // P20b: marka TYLKO na opasce — taśma (także pod kolanem, trzymająca ochraniacz) nigdy nie ma marki, nadruku ani rzepu
  const tasmy = ids.flatMap((id) => KOMPLETY.flatMap((k) => { const n = nogi(m, id, k); return [n.opaski.kostka, n.opaski.kolano].filter((o): o is NonNullable<typeof o> => !!o && o.rodzaj === "tasma"); }));
  ok(tasmy.length > 50 && tasmy.every((o) => o.marka == null && !o.rzep), `taśma zawsze gładka — bez marki i nadruku (${tasmy.length} taśm)`);
  ok(/1\.0 - step\(1\.5, opP\.z\) \* step\(opP\.z, 2\.5\)/.test(opG) && /\.mul\(sub\(1\.0, step\(1\.5, P\.z\)\.mul\(step\(P\.z, 2\.5\)\)\)\)/.test(porty) && /rodzaj === "opaska" && op\.kolano\.marka/.test(ub), "rysunek: nadruk marki tylko na opasce (GLSL pełna/lekka i TSL) — taśma bez logo nawet przy błędnych danych");
  // P20b: opaska/taśma PODTRZYMUJE ochraniacz — wysokość z płytki (pozycjeOpasek), pas leży na brzegu płytki
  const zle2: string[] = [];
  for (const id of ids) for (const k of KOMPLETY) {
    const n = nogi(m, id, k), z = G.zakresOchraniacza(n), poz = G.pozycjeOpasek(n), h = n.nagolenniki.wysokoscCm / 100;
    if (n.opaski.kostka.y !== poz.kostka || (n.opaski.kolano && n.opaski.kolano.y !== poz.kolano)) { zle2.push(`${id}: wysokość opaski nie z płytki`); continue; }
    const dol = n.nagolenniki.rodzaj === "zKostka" && n.getry.wariant !== "zrolowane" ? z.do - h : z.od, ks = n.opaski.kostka, kG = ks.y + ks.szerCm / 100;
    if (!(ks.y === 0.205 || (ks.y > 0.205 && ks.y < dol && Math.abs(kG - dol - G.PODPARCIE_OPASKI) < 0.002))) /* 0,205 — najniżej nad obrębem getra ciętego (bardzo długa płytka) */ zle2.push(`${id}: pas na dole nie podpiera płytki od spodu (${ks.y}–${kG.toFixed(3)}, płytka od ${dol.toFixed(3)})`);
    const ko = n.opaski.kolano; if (ko && n.getry.wariant !== "zrolowane") { const g = ko.y + ko.szerCm / 100; if (!(g <= z.do && g >= z.do - 0.03 && ko.y < z.do)) zle2.push(`${id}: pas pod kolanem nie leży na górnym brzegu płytki (${ko.y}–${g.toFixed(3)}, płytka do ${z.do})`); }
    if (ko && n.getry.wariant === "zrolowane" && !(ko.y + ko.szerCm / 100 <= n.getry.gora - 0.015 && ko.y + ko.szerCm / 100 > z.od)) zle2.push(`${id}: taśma/opaska zrolowanego getra nie pod wałkiem na płytce`);
  }
  ok(zle2.length === 0, `pas na dole leży POD ochraniaczem i podpiera go — pozycja z ochraniacza, nie na sztywno (${ids.length * KOMPLETY.length} kompletów nóg)${zle2.length ? ": " + zle2.slice(0, 3).join("; ") : ""}`);
  // P20b: opaska ODSTAJE — osobna siatka-pierścień: promień zewnętrzny > promień getra, krawędzie idealnie poziome (stałe y)
  {
    const THREE = await import("three"); const O = await import("../../src/ui/three/opaski3d");
    const cyl = new THREE.CylinderGeometry(0.05, 0.04, 0.34, 24, 24, true); cyl.translate(0.18, 0.35, 0); const c2 = new THREE.CylinderGeometry(0.05, 0.04, 0.34, 24, 24, true); c2.translate(-0.18, 0.35, 0);
    const pos = [...cyl.getAttribute("position").array, ...c2.getAttribute("position").array], nor = [...cyl.getAttribute("normal").array, ...c2.getAttribute("normal").array];
    const nV = cyl.getAttribute("position").count, ind = [...(cyl.index!.array as ArrayLike<number>)].concat([...(c2.index!.array as ArrayLike<number>)].map((i) => i + nV));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array(nV * 2 * 4).fill(0), 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(Array.from({ length: nV * 2 * 4 }, (_, i) => (i % 4 ? 0 : 1)), 4)); g.setIndex(ind);
    const gz = O.zageszczonyGetr(g, 3);
    const pasy = [{ y0: 0.41, y1: 0.437, rodzaj: 1 as const, zw: 1, i: 0 as const }, { y0: 0.27, y1: 0.3, rodzaj: 2 as const, zw: 3, i: 1 as const }];
    const pl = { od: 0.26, do: 0.445, g: 0.009 };
    const r = O.geometriaOpasek(gz, pasy, pl)!, P = r.getAttribute("position");
    const promGetra = (y: number) => 0.04 + ((y - 0.18) / 0.34) * 0.01;
    let maxR = 0, maxG = 0, poziome = true, wTasmie = new Set<number>();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x < 0) continue; const rr = Math.hypot(x - 0.18, z);
      if (y > 0.4) { maxR = Math.max(maxR, rr); maxG = Math.max(maxG, promGetra(y) + O.wypukloscPlytki(y, z / rr, pl)); }
      if (!pasy.some((p) => y >= p.y0 - 1e-6 && y <= p.y1 + 1e-6)) poziome = false;
      if (y < 0.35) wTasmie.add(Math.round(y * 1e5)); }
    const krawedzie = [0.41, 0.437, 0.27, 0.3].every((yk) => { let n = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - yk) < 1e-6) n++; return n >= 48; });
    ok(maxR > maxG + O.GRUBOSC_OPASKI * 0.9, `opaska odstaje: promień opaski ${(maxR * 1000).toFixed(1)} mm > promień getra z płytką ${(maxG * 1000).toFixed(1)} mm (+${((maxR - maxG) * 1000).toFixed(1)} mm)`);
    ok(poziome && krawedzie, "krawędzie pasa idealnie poziome: wszystkie wierzchołki w pasie, pełne pierścienie wierzchołków dokładnie na y0 i y1 (bez ząbków)");
    ok(wTasmie.size >= 3 * 4, `taśma: ${3} zwoje schodkami (każdy zwój odstaje o ${(O.PRZYROST_ZWOJU * 1000).toFixed(1)} mm)`);
    ok(O.geometriaOpasek(gz, pasy, pl) === r && O.zageszczonyGetr(g, 3) === gz, "geometria opasek i zagęszczony getr współdzielone (pamięć podręczna — jedna na rozmiar)");
    ok(/new THREE\.SkinnedMesh\(geo/.test(ub) && /r\.bind\(sm\.skeleton, sm\.bindMatrix\)/.test(ub) && /PORTY\.set\("opaska"/.test(porty) && /"opaska"\]/.test(zg), "pierścień opasek skinnowany szkieletem getra (idzie za łydką) — WebGL pełna/lekka i port TSL „opaska” (WebGPU)");
  }
  // ta sama ścieżka dla kariery zawodnika: sceny 3D biorą nogi z generatora ubioru (ubiorZawodnika → warstwyPoUtworzeniu)
  ok(!KZ.some((f) => /opaski\s*:\s*\{|markaOpasek\s*[:=]/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie składa własnych opasek (bierze nogi z generatora ubioru)");
}

// ——— 50. paczka P21: kreator — zakładka „Sprzęt” (każde pole naprawdę zmienia grę i model 3D) — jedna logika we wszystkich trybach ———
async function sekcjaP21KreatorSprzet() {
  console.log("\n50. Paczka P21 — kreator zawodnika, zakładka „Sprzęt”: każde pole i każda opcja zmienia wynik generatorów; ta sama logika w każdym trybie");
  const W = await import("../../src/engine/wygladOsoby");
  const S = await import("../../src/ui/zawodnik/wygladSchemat");
  const G = await import("../../src/engine/kompletMeczowy/getry");
  const { ubiorZawodnika } = await import("../../src/engine/generatorUbioru");
  const { butyZawodnika } = await import("../../src/engine/generatorKorkow/buty");
  const { akcesoriaZawodnika } = await import("../../src/engine/generatorKorkow/akcesoria");
  const { ochraniaczeZawodnika } = await import("../../src/engine/kompletMeczowy/ochraniacze");
  const { MARKI } = await import("../../src/engine/generatorKorkow/marki");
  const m = swiatMenedzera(), z = swiatZawodnika();
  const ids = Object.keys(m.zawodnicy).filter((id) => z.zawodnicy[id] && m.zawodnicy[id].poz !== "BR").sort().slice(0, 60);
  const bramkarze = Object.keys(m.zawodnicy).filter((id) => m.zawodnicy[id].poz === "BR").sort().slice(0, 20);
  const zW = (dna: number, v: Record<string, number> | null) => W.ustawWygladOsoby(dna, v ? { wersja: 1, v: { ...v, [W.KLUCZ_WERSJI_SPRZETU]: W.WERSJA_SPRZETU } } : null);
  const ST = { koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" }, STB = { koszulka: "#2e9d4b", dodatek: "#111111", spodenki: "#111111", getry: "#2e9d4b" };
  const ub = (s: StanGry, id: string, temp = 15, org: "PZPN" | "UEFA" = "PZPN", st = ST) => { const x = s.zawodnicy[id]; return ubiorZawodnika({ id, dna: x.dna, wiek: x.wiek, wzrost: x.wzrost }, { temp, organizator: org, poziom: 3 }, st, x.poz === "BR" ? "bramkarz" : "pole"); };
  const os = (id: string) => { const x = m.zawodnicy[id]; return { id, dna: x.dna, wiek: x.wiek, poziom: 9, bramkarz: x.poz === "BR" }; };
  /** odsetek zawodników, u których opcja daje oczekiwany wynik */
  const ile = (lista: string[], pole: string, opcja: number, f: (id: string) => boolean) => { let n = 0; for (const id of lista) { const d = m.zawodnicy[id].dna!; zW(d, { [pole]: opcja }); try { if (f(id)) n++; } finally { zW(d, null); } } return lista.length ? n / lista.length : 0; };
  const sprawdzone = new Set<string>();
  const pole = (id: string, opis: string, wynik: [string, number][]) => { sprawdzone.add(id); const zle = wynik.filter(([, x]) => x < 1); ok(zle.length === 0, `„${opis}”: ${wynik.map(([o, x]) => `${o} ${Math.round(x * 100)}%`).join(", ")}`); };
  // korki — marka (bez kontraktu, niska liga) i kolorystyka (marka zostaje)
  { const r: [string, number][] = [1, 2, 3, 7].map((i) => [MARKI[i - 1].nazwa, ile(ids, "korki", i, (id) => butyZawodnika(os(id), { sezon: 2025 }).marka.nazwa === MARKI[i - 1].nazwa)]);
    sprawdzone.add("korki"); ok(r.every(([, x]) => x >= 0.8), `„Ulubiona marka korków” (bez kontraktu): ${r.map(([o, x]) => `${o} ${Math.round(x * 100)}%`).join(", ")}`); }
  { const zam = (id: string) => butyZawodnika(os(id), { sezon: 2025 }).kolorystyka.edycja === "zamalowana";
    const kk = (opc: number, f: (k: { baza: string; nazwa: string }, id: string) => boolean, ctx: { barwyKlubu?: [string, string] } = {}) => ile(ids, "korkiKolor", opc, (id) => zam(id) || f(butyZawodnika(os(id), { sezon: 2025, ...ctx }).kolorystyka, id));
    const marka0 = new Map(ids.map((id) => [id, butyZawodnika(os(id), { sezon: 2025 }).marka.nazwa]));
    pole("korkiKolor", "Kolorystyka korków", [["czarna", kk(1, (k) => k.baza === "#111111")], ["biała", kk(2, (k) => k.baza === "#f2f2f2")], ["jaskrawa", kk(3, (k) => /jaskrawe/.test(k.nazwa))],
      ["w barwach klubu", kk(4, (k) => k.baza === "#0b1f4b", { barwyKlubu: ["#0b1f4b", "#ffd400"] })], ["marka bez zmian", ile(ids, "korkiKolor", 2, (id) => butyZawodnika(os(id), { sezon: 2025 }).marka.nazwa === marka0.get(id))]]); }
  // getry — 3 rodzaje (nad kolano — nad rzepką, kilka cm pod spodenkami / do kolana / opuszczone) + migracja starych zapisów
  const nogi = (id: string, temp = 12) => ub(m, id, temp).nogi!;
  pole("getry", "Getry", [["nad kolano", ile(ids, "getry", 1, (id) => nogi(id).getry.wariant === "nadKolano" && nogi(id).getry.gora >= 0.6 && nogi(id).getry.gora <= 0.675)], ["do kolana", ile(ids, "getry", 2, (id) => nogi(id).getry.wariant === "doKolana")],
    ["opuszczone", ile(ids, "getry", 3, (id) => nogi(id).getry.wariant === "zrolowane" && nogi(id).getry.gora < 0.48)], ["mróz −8°C (wybór ważniejszy od pogody)", ile(ids, "getry", 3, (id) => nogi(id, -8).getry.wariant === "zrolowane")]]);
  { const st1 = W.migrujWyglad({ wersja: 1, v: { getry: 2, koszulka: 0, ochraniacze: 1 } }), st2 = W.migrujWyglad({ wersja: 1, v: { getry: 1 } });
    ok(st1.v.getry === 3 && st1.v.koszulka === 1 && st1.v.ochraniacze === 2 && st1.v[W.KLUCZ_WERSJI_SPRZETU] === W.WERSJA_SPRZETU && st2.v.getry === 1 && W.migrujWyglad(st1) === st1,
      "stare zapisy: „opuszczone” (dawny indeks 2) → opuszczone, koszulka i ochraniacze w nowym schemacie, znacznik wersji; migracja jednorazowa"); }
  // rękaw, rękawiczki, koszulka, opaska na ramię
  pole("rekaw", "Rękaw", [["krótki zawsze (2°C)", ile(ids, "rekaw", 1, (id) => { const u = ub(m, id, 2); return u.koszulka.rekaw === "krotki" && !u.termo; })], ["długi (12°C)", ile(ids, "rekaw", 2, (id) => ub(m, id, 12).koszulka.rekaw === "dlugi")],
    ["termo pod krótkim (8°C)", ile(ids, "rekaw", 3, (id) => { const u = ub(m, id, 8); return u.koszulka.rekaw === "krotki" && !!u.termo; })]]);
  pole("rekawiczki", "Rękawiczki", [["nigdy (−5°C)", ile(ids, "rekawiczki", 1, (id) => ub(m, id, -5).rekawiczki === null)], ["od jesieni (12°C)", ile(ids, "rekawiczki", 2, (id) => !!ub(m, id, 12).rekawiczki)]]);
  pole("koszulka", "Koszulka", [["w spodenkach", ile(ids, "koszulka", 1, (id) => ub(m, id).koszulka.wpuszczona)], ["na wierzchu", ile(ids, "koszulka", 2, (id) => !ub(m, id).koszulka.wpuszczona)]]);
  pole("opaskaRamie", "Opaska na ramię", [["czarna", ile(ids, "opaskaRamie", 1, (id) => ub(m, id).opaskaRamie === "czarna")], ["w barwach klubu", ile(ids, "opaskaRamie", 2, (id) => ub(m, id).opaskaRamie === "barwy")],
    ["UEFA: czysty strój", ile(ids, "opaskaRamie", 2, (id) => ub(m, id, 15, "UEFA").opaskaRamie === null)], ["brak", ile(ids, "opaskaRamie", 0, (id) => ub(m, id).opaskaRamie === null)]]);
  // rękawice bramkarskie (tylko bramkarz; kolor z wyboru, gdy przepisy pozwalają — strój zielony, rękawice nie zlewają się)
  pole("rekawiceKolor", "Rękawice bramkarskie", [["czarne", ile(bramkarze, "rekawiceKolor", 2, (id) => ub(m, id, 15, "PZPN", STB).rekawiczki?.kolor === "#111111")], ["białe", ile(bramkarze, "rekawiceKolor", 3, (id) => ub(m, id, 15, "PZPN", STB).rekawiczki?.kolor === "#f2f2f2")],
    ["jaskrawe", ile(bramkarze, "rekawiceKolor", 1, (id) => ["#d7ff1f", "#ff7a00", "#00c8e6", "#ff2d6f"].includes(ub(m, id, 15, "PZPN", STB).rekawiczki?.kolor ?? ""))]]);
  ok(S.POLE.rekawiceKolor?.tylkoBramkarz === true, "„Rękawice bramkarskie” widoczne tylko w kreatorze bramkarza");
  // tejpy (kostki, nadgarstki, palce, łydka, udo) — ubiór + akcesoria (rysunek 3D: sprzet3d / akcesoria3d)
  const ak = (id: string) => akcesoriaZawodnika(os(id), { sezon: 2025 });
  pole("tejpy", "Tejpy", [["kostki", ile(ids, "tejpy", 1, (id) => ub(m, id).tejpy === "kostki" && ub(m, id).tejpyWidoczne)], ["nadgarstki", ile(ids, "tejpy", 2, (id) => ak(id).opaskaNadgarstek?.reka === "obie" && ak(id).opaskaNadgarstek?.rodzaj === "tasma")],
    ["palce", ile(ids, "tejpy", 3, (id) => ak(id).tasmaPalce)], ["łydka", ile(ids, "tejpy", 4, (id) => ak(id).tasmaKinezjo?.miejsce === "lydka")], ["udo", ile(ids, "tejpy", 5, (id) => ak(id).tasmaKinezjo?.miejsce === "udo" && ["#e8c9a8", "#111111", "#1e88e5"].includes(ak(id).tasmaKinezjo!.kolor))],
    ["brak (bez wymyślonych tejpów z kreatora)", ile(ids, "tejpy", 0, (id) => ub(m, id).tejpy === null)]]);
  // ochraniacze i podtrzymanie — zawsze dokładnie JEDEN pas na nogę (na dole, pod płytką), wybór ważniejszy od DNA
  { const h = (id: string) => ochraniaczeZawodnika(os(id)).wysokoscCm;
    const male = new Map<string, number>(); ile(ids, "ochraniacze", 1, (id) => { male.set(id, h(id)); return true; });
    pole("ochraniacze", "Ochraniacze", [["małe < duże", ile(ids, "ochraniacze", 2, (id) => h(id) > male.get(id)!)], ["małe — widać w ubiorze", ile(ids, "ochraniacze", 1, (id) => nogi(id).nagolenniki.wysokoscCm === h(id))]]); }
  { const KOMPLETY = [ST, { ...ST, getryDol: "#f4f4f4" }];
    const jeden = (id: string, rodzaj: "opaska" | "tasma" | null) => [12, -3].every((t) => KOMPLETY.every((k) => { const x = m.zawodnicy[id]; const n = G.nogiZawodnika({ id, dna: x.dna, wiek: x.wiek, wzrost: x.wzrost }, { temp: t, organizator: "PZPN", poziom: 3 }, k.getry, false, (k as { getryDol?: string }).getryDol);
      return n.opaski.kolano === null && !!n.opaski.kostka && (rodzaj == null || n.opaski.kostka.rodzaj === rodzaj) && (n.opaski.kostka.rodzaj === "opaska" ? !!n.opaski.kostka.marka : !n.opaski.kostka.marka) && G.uchybieniaPrzepisu4(n, k.getry, (k as { getryDol?: string }).getryDol).length === 0; }));
    const wszystkie = (opc: number, r: "opaska" | "tasma" | null) => ["getry", "ochraniacze"].every((p2) => [0, 1, 2, 3].every((g) => ile(ids.slice(0, 20), "podtrzymanie", opc, (id) => { const d = m.zawodnicy[id].dna!; zW(d, { podtrzymanie: opc, [p2]: g }); return jeden(id, r); }) === 1));
    pole("podtrzymanie", "Podtrzymanie ochraniaczy", [["z nawyku", ile(ids, "podtrzymanie", 0, (id) => jeden(id, null))], ["opaska na rzep (z marką)", ile(ids, "podtrzymanie", 1, (id) => jeden(id, "opaska"))], ["taśma", ile(ids, "podtrzymanie", 2, (id) => jeden(id, "tasma"))]]);
    ok(wszystkie(1, "opaska") && wszystkie(2, "tasma"), "podtrzymanie: zawsze dokładnie jeden pas na nogę (na dole) — przy każdych getrach i ochraniaczach, kolor wg Przepisu 4, marka tylko na opasce"); }
  // opaska na włosy, opaska na nadgarstek
  pole("opaskaWlosy", "Opaska na włosy", [["frotka", ile(ids, "opaskaWlosy", 1, (id) => ak(id).opaskaWlosy?.rodzaj === "gumka")], ["opaska", ile(ids, "opaskaWlosy", 2, (id) => ak(id).opaskaWlosy?.rodzaj === "opaska")]]);
  // 2.1.13: kolor opaski na włosy z kreatora — akcesoria (karta sprzętu), portret i model 3D z jednego źródła (opaskaWlosowOsoby)
  pole("opaskaWlosyKolor", "Kolor opaski na włosy", W.KOLORY_OPASKI_WLOSOW.map((k, i) => [k.nazwa, ids.reduce((n, id) => { const d = m.zawodnicy[id].dna!; let x = 0;
    for (const rodz of [1, 2]) { zW(d, { opaskaWlosy: rodz, opaskaWlosyKolor: i + 1 }); try { if (ak(id).opaskaWlosy?.kolor === k.kolor) x++; } finally { zW(d, null); } } return n + x / 2; }, 0) / Math.max(1, ids.length)] as [string, number]));
  pole("opaskaReka", "Opaska na nadgarstek", [["brak", ile(ids, "opaskaReka", 1, (id) => ak(id).opaskaNadgarstek === null)], ["lewy (dawne „na jednym”)", ile(ids, "opaskaReka", 2, (id) => ak(id).opaskaNadgarstek?.reka === "lewa")], ["na obu", ile(ids, "opaskaReka", 3, (id) => ak(id).opaskaNadgarstek?.reka === "obie")], ["prawy", ile(ids, "opaskaReka", 4, (id) => ak(id).opaskaNadgarstek?.reka === "prawa")]]);
  // 2.1.14: frotki — kolor z kreatora, marka butów; skarpety antypoślizgowe — zawsze, wybór tylko koloru; bandaż — wariant i strona
  pole("opaskaRekaKolor", "Kolor frotek", W.KOLORY_OPASKI_WLOSOW.map((k, i) => [k.nazwa, ids.reduce((n, id) => { const d = m.zawodnicy[id].dna!; zW(d, { opaskaReka: 3, opaskaRekaKolor: i + 1 }); try { const o = ak(id).opaskaNadgarstek; return n + (o?.kolor === k.kolor && o.rodzaj !== "tasma" && !!o.marka ? 1 : 0); } finally { zW(d, null); } }, 0) / Math.max(1, ids.length)] as [string, number]));
  pole("skarpetyKolor", "Skarpety antypoślizgowe (zawsze)", [["w kolorze getrów", ile(ids, "skarpetyKolor", 1, (id) => { const u = ub(m, id); return u.skarpety.styl === "ciete" && u.skarpety.wlasny.toLowerCase() === ST.getry && !u.skarpety.tasma; })],
    ["białe (pod taśmą)", ile(ids, "skarpetyKolor", 2, (id) => { const u = ub(m, id); return u.skarpety.styl === "ciete" && u.skarpety.wlasny === G.SKARPETA_BIALA && u.skarpety.tasma && u.skarpety.kolor.toLowerCase() === ST.getry; })],
    ["czarne (pod taśmą)", ile(ids, "skarpetyKolor", 3, (id) => { const u = ub(m, id); return u.skarpety.styl === "ciete" && u.skarpety.wlasny === G.SKARPETA_CZARNA && u.skarpety.tasma; })],
    ["z nawyku — też zawsze", ile(ids, "skarpetyKolor", 0, (id) => ub(m, id).skarpety.styl === "ciete" && !!ub(m, id).skarpety.marka)]]);
  pole("bandaz", "Bandaż na rękach", [["brak", ile(ids, "bandaz", 1, (id) => ak(id).bandaz === null && ub(m, id).bandaz === null)],
    ["nadgarstek i dłoń do kostek", ile(ids, "bandaz", 2, (id) => ak(id).bandaz?.wariant === "dlon" && ub(m, id).bandaz?.marka === null && ub(m, id).bandaz?.kolor === ST.koszulka)], ["od połowy przedramienia do kostek", ile(ids, "bandaz", 3, (id) => ak(id).bandaz?.wariant === "przedramie" && ub(m, id).bandaz?.wariant === "przedramie")]]);
  pole("bandazStrona", "Bandaż — która ręka", [["obie", ile(ids, "bandazStrona", 1, (id) => { zW(m.zawodnicy[id].dna!, { bandaz: 2, bandazStrona: 1 }); return ak(id).bandaz?.strona === "obie"; })],
    ["lewa", ile(ids, "bandazStrona", 2, (id) => { zW(m.zawodnicy[id].dna!, { bandaz: 2, bandazStrona: 2 }); return ak(id).bandaz?.strona === "lewa"; })], ["prawa", ile(ids, "bandazStrona", 3, (id) => { zW(m.zawodnicy[id].dna!, { bandaz: 2, bandazStrona: 3 }); return ak(id).bandaz?.strona === "prawa"; })]]);
  // styl: postawa, chód, cieszynka (profil wyglądu — sceny 3D)
  { const d = m.zawodnicy[ids[0]].dna!;
    const post = [0, 1, 2, 3].map((i) => JSON.stringify(W.posturaZWygladu({ wersja: 1, v: { postawa: i } }))), chod = [1, 2, 3, 4].map((i) => JSON.stringify(W.ruchZWygladu({ wersja: 1, v: { chod: i } })));
    sprawdzone.add("postawa"); sprawdzone.add("chod"); ok(new Set(post).size === 4 && new Set(chod).size === 4, "„Postawa” i „Chód”: każda opcja inna postura / ruch postaci");
    pole("cieszynka", "Cieszynka po golu", [0, 1, 2, 3, 4, 5].map((i) => [S.POLE.cieszynka.opcje![i], ile([ids[0]], "cieszynka", i, () => profilWygladu(d, "zawodnik").zwyczaje.cieszynka === i)])); }
  // 2.1.10: krój napisu, podeszwa, cholewka, krój rękawic, plaster — wybór z kreatora czytany przez cechyWygladu (silnik i 3D; szczegóły: sekcja 54)
  { const WD = await import("../../src/engine/wygladDodatki"); const d = m.zawodnicy[ids[0]].dna!;
    for (const k of ["krojNapisu", "podeszwa", "cholewka", "rekawiceKroj", "plasterNos"] as const) {
      const opc = WD.OPCJE_2110[k] as readonly unknown[];
      const dobrze = opc.every((x, i) => { zW(d, { [k]: i }); const c = WD.cechyWygladu(d) as unknown as Record<string, unknown>; return x == null ? true : c[k] === x; });
      zW(d, null); sprawdzone.add(k); ok(dobrze, `„${S.POLE[k].et}”: każda opcja trafia do silnika (cechyWygladu)`);
    } }
  // pokrycie: każde pole zakładki „Sprzęt” ma test
  const wszystkiePola = S.POLA_WYGLADU.filter((p) => p.zak === "sprzet").map((p) => p.id);
  const brak = wszystkiePola.filter((p) => !sprawdzone.has(p));
  ok(brak.length === 0 && wszystkiePola.length >= 16, `każde pole zakładki „Sprzęt” sprawdzone (${wszystkiePola.length} pól)${brak.length ? " — brak: " + brak.join(", ") : ""}`);
  // „🎒 Losuj sprzęt”: zmienia TYLKO pola zakładki „Sprzęt”
  { const d = m.zawodnicy[ids[1]].dna!, baza = S.wartosciBazowe(d, 181), sp = new Set(wszystkiePola); let obce = 0, zmiany = 0;
    for (let z0 = 1; z0 <= 40; z0++) { const v = S.gotoweUstawienie("sprzet", d, baza, z0, 181); for (const k of new Set([...Object.keys(v), ...Object.keys(baza)])) if (v[k] !== baza[k]) { if (sp.has(k)) zmiany++; else obce++; } }
    ok(obce === 0 && zmiany > 40, `„🎒 Losuj sprzęt”: 40 losowań — ${zmiany} zmian pól „Sprzęt”, ${obce} zmian innych pól`); }
  // „Moje szablony wyglądu”: najwyżej 5, wczytanie nakłada zapisane wartości (przez historię kreatora — cofanie działa)
  { const g = globalThis as { window?: { localStorage?: Storage } }, stary = g.window; const mapa = new Map<string, string>();
    g.window = { localStorage: { getItem: (k: string) => mapa.get(k) ?? null, setItem: (k: string, v: string) => void mapa.set(k, v), removeItem: (k: string) => void mapa.delete(k), clear: () => mapa.clear(), key: () => null, length: 0 } as Storage };
    try { const T = await import("../../src/ui/zawodnik/szablonyWygladu");
      for (let i = 0; i < 7; i++) T.zapiszSzablon({ getry: i % 4, tejpy: 1 }, `Szablon ${i + 1}`);
      const l = T.szablonyWygladu(), wcz = T.wczytajSzablon({ getry: 0, nos: 3 }, l[0]);
      ok(l.length === T.MAKS_SZABLONOW && T.MAKS_SZABLONOW === 5 && wcz.nos === 3 && wcz.tejpy === 1 && T.usunSzablon(0).length === 4, "„Moje szablony wyglądu”: najwyżej 5, wczytanie nakłada zapisane pola, usuwanie działa (pamięć urządzenia)"); }
    finally { g.window = stary; } }
  const ed = czytaj("src/ui/zawodnik/EdytorWygladu.tsx");
  ok(/hist\.ustaw\(wczytajSzablon/.test(ed) && /Zapisz jako szablon/.test(ed) && /Losuj sprzęt/.test(ed), "kreator: szablony wczytywane przez historię (Cofnij działa), przyciski „Zapisz jako szablon” i „🎒 Losuj sprzęt”");
  // jedna logika: ten sam wybór w kreatorze kariery zawodnika, menedżera i w meczu (ten sam rejestr wyglądu i te same generatory)
  { const v = { getry: 1, koszulka: 2, tejpy: 1, podtrzymanie: 2, ochraniacze: 1, opaskaRamie: 2, rekaw: 2 };
    for (const id of ids) zW(m.zawodnicy[id].dna!, v);
    const sig = (s: StanGry) => JSON.stringify(ids.map((id) => { const u = ub(s, id, 10); return [u.nogi!.getry, u.nogi!.opaski, u.nogi!.nagolenniki.wysokoscCm, u.koszulka, u.tejpy, u.opaskaRamie]; }));
    const a = sig(m), b = sig(z); for (const id of ids) zW(m.zawodnicy[id].dna!, null);
    ok(a === b && a !== sig(m), `kariera menedżera i zawodnika: ten sam wybór „Sprzęt” → identyczny ubiór meczowy (${ids.length} zawodników), a bez wyboru — inny`); }
  const z3 = czytaj("src/ui/three/zawodnik3d.ts"), mecz = czytaj("src/ui/three/Mecz3D.tsx"), s360 = czytaj("src/ui/stroj360/Stroj360.tsx");
  ok(/nalozSprzetOsoby\(md\.rig/.test(z3) && /opaskaRamie/.test(mecz) && /wyborSprzetu\(o\.zawodnik\?\.dna\)\.opaskaRamie/.test(s360), "3D: sprzęt z kreatora nakładany w stworzPostac (wszystkie sceny), opaska na ramię w meczu i podglądzie 360°");
  const kopie = [...KZ, ...pliki(path.join(GRA, "src/ui")), ...pliki(path.join(GRA, "src/engine"))].filter((f) => !/wygladOsoby\.ts$/.test(f) && /function (wyborSprzetu|migrujWyglad)\b/.test(fs.readFileSync(f, "utf8")));
  ok(kopie.length === 0, `wybór sprzętu czytany w jednym miejscu (wygladOsoby.wyborSprzetu)${kopie.length ? ": " + kopie.map((f) => path.basename(f)).join(", ") : ""}`);
}

// ——— 51. wydanie 2.1.8: płynność — jedna ścieżka kompilacji shaderów i pracy GPU dla wszystkich scen i trybów ———
// ——— 52. wydanie 2.1.9: kariera zawodnika w obudowie kariery menedżera („jeden organizm”) ———
function sekcja219Obudowa() {
  console.log("\n52. Wydanie 2.1.9 — kariera zawodnika w tej samej obudowie co kariera menedżera (nagłówek, pasek, mecze, zapis, okna)");
  const app = czytaj("App.tsx"), kzP = "src/ui/zawodnik/KarieraZawodnika.tsx", kz = czytaj(kzP), wie = czytaj("src/ui/Wiecej.tsx"), ter = czytaj("src/ui/Terminarz.tsx");
  // nagłówek
  ok(imp("App.tsx", /ds\/naglowekKariery$/) && imp(kzP, /ds\/naglowekKariery$/) && /<NaglowekKariery s=\{stan\}/.test(app) && /<NaglowekKariery s=\{s\}/.test(kz),
    "nagłówek kariery: ten sam komponent NaglowekKariery w karierze menedżera i zawodnika");
  ok(!/function\s+NaglowekKlubu\b/.test(app) && !/<BelkaEkranu nadtytul="Kariera zawodnika"/.test(kz) && !/accessibilityLabel="Zapisz grę"/.test(kz),
    "bez starej żółtej belki „Kariera zawodnika” i przycisku „Zapisz” w nagłówku zawodnika; bez kopii nagłówka w App.tsx");
  ok(/rozgrywki=\{rozgrywki\}/.test(kz) && /mojaLigaJun\(s, kz\.druzyna\)/.test(kz) && /etykieta: "Portfel"/.test(kz), "nagłówek zawodnika: rozgrywki juniora (liga U-17 / U-19) i kafel portfela w miejscu budżetu");
  ok(/gora=\{<GoraPaska \/>\} dol=\{<DolPaska/.test(app) && /gora=\{<GoraPaska \/>\} dol=\{<DolPaska/.test(kz), "boczny pasek (komputer): ten sam znak gry u góry i „Menu główne / Nowa kariera” na dole w obu karierach");
  // pasek zakładek
  ok(imp("App.tsx", /ds\/pasekDolny$/) && imp(kzP, /ds\/pasekDolny$/) && /<PasekDolny pozycje=\{pozycjeMenu\}/.test(kz), "dolny pasek zakładek: ten sam PasekDolny");
  const MK = require("../../src/ui/ds/menuKariery") as typeof import("../../src/ui/ds/menuKariery");
  const men = MK.MENU_MENEDZERA.map((x) => x[0]), zaw = MK.MENU_ZAWODNIKA.map((x) => x[3]);
  ok(MK.MENU_MENEDZERA.length === MK.MENU_ZAWODNIKA.length && men.every((id, i) => MK.KLUCZ_IKONY_MENEDZERA[id] === zaw[i]), `odpowiedniki zakładek na tych samych miejscach (${MK.MENU_ZAWODNIKA.map((x) => x[2]).join(", ")})`);
  ok(MK.MENU_ZAWODNIKA[2][0] === "tabela" && MK.MENU_ZAWODNIKA[3][0] === "mecze" && MK.MENU_ZAWODNIKA[5][0] === "wiecej", "Tabela, Mecze i Więcej na tych samych pozycjach co u menedżera");
  // mecze
  ok(imp("src/ui/Terminarz.tsx", /mecz\/ListaTwoichMeczow$/) && imp(kzP, /mecz\/ListaTwoichMeczow$/) && /<ListaTwoichMeczow\b/.test(ter) && /<ListaTwoichMeczow\b/.test(kz),
    "zakładka Mecze: ta sama lista „Twoje mecze” (miesiące, data, temperatura, D/W, herb, rywal, wynik w plakietce) w obu karierach");
  ok(!/Najbliższe mecze/.test(kz) && !/function WierszMeczu\b/.test(kz) && /dodatek: <NotaWiersza/.test(kz), "kariera zawodnika: bez tekstowej listy z kółkami W/R/P — nota zawodnika jako dopisek w tym samym wierszu");
  // zapis i „Więcej”
  ok(imp("src/ui/Wiecej.tsx", /ds\/zapisKariery$/) && imp(kzP, /ds\/zapisKariery$/) && /<PasekZapisu s=\{s\} \/>/.test(wie) && /<PasekZapisu s=\{s\} \/>/.test(kz),
    "zapis: ten sam klocek (Szybki zapis, Zapisz jako…, zielony pasek „Zapisano”) w „Więcej” obu karier");
  ok(/listaZapisowZawodnika/.test(czytaj("src/ui/ZapiszGre.tsx")) && /czyKarieraZawodnika\(s\)/.test(czytaj("src/ui/ZapiszGre.tsx")), "okno „Zapisz jako…” w karierze zawodnika pokazuje jej własne sloty");
  ok(imp("src/ui/Wiecej.tsx", /ds\/siatkaDzialow$/) && imp(kzP, /ds\/siatkaDzialow$/) && /<BelkaEkranu wewnatrz/.test(kz) && /<BelkaEkranu wewnatrz/.test(wie), "„Więcej”: ta sama siatka działów i ta sama belka podstrony działu w obu karierach");
  // dzień
  ok(!/accessibilityLabel="Do następnego meczu"/.test(kz) && imp(kzP, /^\.\.\/PanelDnia$/) && /trening\?: \(\) => void/.test(czytaj("src/ui/perspektywaKalendarza.ts")) && /zawodnik\.trening/.test(czytaj("src/ui/PanelDnia.tsx")),
    "dzień: „Dalej / Do meczu / Na żywo / Trening na żywo” w panelu dnia (PanelDnia) jak na pulpicie menedżera — bez osobnego paska dnia");
  // okna gry zamiast systemowych
  const ui = [...pliki(path.join(GRA, "src/ui")), path.join(GRA, "App.tsx")].filter((f) => /\.tsx?$/.test(f));
  const sys = ui.filter((f) => { const k = fs.readFileSync(f, "utf8").replace(/^\s*\/\/.*$/gm, ""); return /\bwindow\.(alert|confirm|prompt)\s*\(|\bAlert\.alert\s*\(|(^|[^.\w])alert\s*\(/m.test(k); }).map((f) => path.relative(GRA, f));
  const zle = sys; // bez wyjątków — także negocjacje umów, kontrakt trenera, numer na koszulce i nazwa formacji (okno z polem: zapytaj)
  ok(!zle.length, `brak systemowych okienek (alert / confirm / prompt / Alert.alert) w src/ui i App.tsx${zle.length ? `: ${zle.join(", ")}` : ""}`);
  const ok2 = czytaj("src/ui/okna.tsx");
  ok(/export function OknaGry/.test(ok2) && /window\.alert = /.test(ok2) && /<OknaGry \/>/.test(app) && /export const zapytaj/.test(ok2) && !/window\.(alert|confirm)\(/.test(ok2.replace(/window\.alert = /, "")), "okna gry: komunikat i potwierdzenie w stylu gry (OknaGry w App.tsx), window.alert przekierowany do okna gry");
}

async function sekcja218Plynnosc() {
  console.log("\n51. Wydanie 2.1.8 — płynność: shadery łączone po jednym, sceny po kompilacji w tle, pasek bez klatek w trakcie pracy GPU obrazów");
  const kom = czytaj("src/ui/stabilnosc/kompilacja.ts"), zyw = czytaj("src/ui/three/renderer/scenaZywa.ts"), nag = czytaj("src/ui/tlo3d/ScenaNaglowka.tsx");
  const gpu = czytaj("src/ui/obraz3d/gpu.ts"), prz = czytaj("src/ui/obraz3d/przedmiot.ts"), tw = czytaj("src/ui/three/twarz3d.ts"), sc = czytaj("scripts/studio-meczu/sceny.mjs");
  ok(/currentProgram\?\.getUniforms\?\.\(\)/.test(kom) && /setTimeout\(krok, 0\)/.test(kom) && !/setTimeout\(\(\) => gotowe\(!anul\(\)\), 16\)/.test(kom),
    "kompilacja w tle bez KHR_parallel_shader_compile: programy łączone po jednym, każdy w osobnym zadaniu (nie wszystkie w pierwszym renderze)");
  ok(/kompilujWTle\(u\.renderer/.test(zyw) && /gotoweSceny\.has\(scena\)/.test(zyw) && /u\.tryb === "webgl"/.test(zyw),
    "sceny żywe (menu, biuro, stadion, szatnia, konferencje…): pierwsza klatka WebGL dopiero po kompilacji w tle — jedna ścieżka dla wszystkich scen");
  ok(/export const gpuObrazowZajete/.test(gpu) && /export async function poPracyObrazow/.test(gpu) && /poPracyObrazow\(\)\.then/.test(nag) && /gpuObrazowZajete\(\)\) return/.test(nag),
    "pasek nagłówka kariery: nowa scena i kolejne klatki dopiero po pracy GPU portretów/herbów (bez czekania kompozytora za portretem)");
  ok(/matyHerbu/.test(prz) && /zlozHerb\(daneHerbu\)/.test(prz) && /scena\.remove\(herb\)/.test(prz),
    "herby-odznaki 3D: stałe materiały na kontekst (shader kompilowany raz, nie przy każdym herbie)");
  ok(!/function rozgrzej\(/.test(tw) && /await chwilaBezczynnosci\(\d+\)[^\n]*zbuduj\(\)/.test(tw), "portrety 3D: bez kompilacji całej sceny twarzy w tle (shadery tylko potrzebne, przy pierwszym portrecie)");
  ok(/maxZywe/.test(sc) && /zywe/.test(sc), "bramka scen: limit kontekstów WebGL żywych naraz i utworzonych");
  // bez obejść: żadna scena nie woła dawnego compileAsync z pominięciem zabezpieczenia ani renderer.compile całej sceny w pętli klatki
  const obejscia = pliki(path.join(GRA, "src/ui")).filter((f) => /\.tsx?$/.test(f) && /requestAnimationFrame[\s\S]{0,400}\.compile\(scena/.test(fs.readFileSync(f, "utf8")));
  ok(obejscia.length === 0, `kompilacja całej sceny nie w pętli klatek${obejscia.length ? ": " + obejscia.map((f) => path.basename(f)).join(", ") : ""}`);
}

// ——— 54. łatka 2.1.10 (część A): tabela i tarcza juniorów, zapisy amatorów, wspólny kreator wyglądu ———
async function sekcja2110Wyglad() {
  console.log("\n54. Łatka 2.1.10 — tabela juniora, tarcza U-17/U-19, hala i plaża w umowie amatorskiej, kreator wyglądu (krój, korki, rękawice, plaster, tatuaże, fryzura, karta)");
  // I.1 tabela juniora
  ok(/juniorzy=\{kz\.druzyna !== "seniorzy" \? kz\.druzyna : undefined\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /useState\(ligaJun \? 0 : s\.kluby\[s\.mojKlub\]\.poziom\)/.test(czytaj("src/ui/Tabela.tsx")) && /TabelaJuniorow/.test(czytaj("src/ui/Tabela.tsx")),
    "kariera juniora: tabela otwiera się na lidze juniorów zawodnika (mojaLigaJun), senior — na lidze klubu");
  ok(/moj \? akcentA/.test(czytaj("src/ui/TabelaJuniorow.tsx")) && /· Ty/.test(czytaj("src/ui/TabelaJuniorow.tsx")), "tabela juniorów: drużyna zawodnika wyróżniona („Ty”)");
  // I.2 tarcza
  const lg = czytaj("src/ui/LogoLigi.tsx"), tj = czytaj("src/ui/TarczaJuniorow.tsx") + czytaj("src/ui/tarczaJuniorowDane.ts");
  ok(lg.indexOf("czyLigaJuniorow(nazwa)") > 0 && lg.indexOf("czyLigaJuniorow(nazwa)") < lg.indexOf("const dokl = LOGA_LIG_GEN"), "LogoLigi: ligi juniorów → własna tarcza, przed emblematami lig wojewódzkich (bez cudzych logotypów)");
  ok(!/<Image|require\(/.test(tj), "tarcza juniorów rysowana (SVG), bez plików graficznych");
  { const T = await import("../../src/ui/tarczaJuniorowDane");
    const n = ["Centralna Liga Juniorów U-19", "Makroregionalna Liga Juniorów U-17", "Pomorska Liga Juniorów Starszych A1", "Pomorska I Liga Okręgowa Juniorów Młodszych B1"];
    ok(n.map((x) => T.szczebelJun(x)).join() === "centralna,makro,wojewodzka,okregowa" && n.map((x) => T.kategoriaJun(x)).join() === "U-19,U-17,U-19,U-17", "tarcza: kolor wg szczebla (CLJ / makroregion / województwo / okręg), napis U-17 / U-19");
    ok(!T.czyLigaJuniorow("Puchar Pomorskiego ZPN Juniorów U-19") && T.czyLigaJuniorow(n[0]), "puchary juniorów zostają przy pucharze (🏆)"); }
  ok(/LogoLigi nazwa=\{liga\.nazwa\}/.test(czytaj("src/ui/ds/naglowekKariery.tsx")), "nagłówek kariery: ten sam LogoLigi (tarcza juniorów w nagłówku i w tabeli)");
  // I.3 hala i plaża dla amatora / szkoleniowej
  ok(/klauzula\(s, z\)/.test(czytaj("src/ui/umowa/ZapisyUmowy.tsx")) && /umowa szkoleniowa/.test(czytaj("src/ui/umowa/ZapisyUmowy.tsx")), "karta umowy: hala i plaża (i szkoła u juniora) także w umowie amatorskiej/szkoleniowej — wartość z futsalPlaza/zgoda (jak panel „Hala i plaża”)");
  // II wspólny kreator
  const W = await import("../../src/engine/wygladDodatki"), WO = await import("../../src/engine/wygladOsoby"), SCH = await import("../../src/ui/zawodnik/wygladSchemat");
  const pola = ["krojNapisu", "podeszwa", "cholewka", "rekawiceKroj", "plasterNos", "tatuazMiejsce", "tatuazWielkosc", "tatuazMotyw", "fryzuraMecz", "kartaPoza", "kartaTlo"];
  ok(pola.every((id) => SCH.POLE[id]), "schemat wyglądu (jeden dla kariery zawodnika, zawodnika menedżera i kreatora menedżera): wszystkie nowe pola");
  ok(/POLA_WYGLADU/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")) && /EdytorWygladu/.test(czytaj("src/ui/trener/KreatorMenedzera.tsx")) && /EdytorWygladu/.test(czytaj("src/ui/zawodnik/KreatorWygladu.tsx") + czytaj("src/ui/EdytorZawodnika.tsx")), "kreatory korzystają z tego samego edytora wyglądu");
  { const dna = 0x2110abc; const b = SCH.wartosciBazowe(dna, 182, 20); const c = W.cechyZDna(dna);
    ok(pola.every((id) => typeof b[id] === "number") && W.OPCJE_2110.krojNapisu[b.krojNapisu] === c.krojNapisu, "wartości bazowe z DNA (generowani zawodnicy mają cechy z DNA)");
    WO.ustawWygladOsoby(dna, null); const przed = JSON.stringify(W.cechyWygladu(dna));
    WO.ustawWygladOsoby(dna, { wersja: 1, v: { [WO.KLUCZ_WERSJI_SPRZETU]: WO.WERSJA_SPRZETU, krojNapisu: 3, podeszwa: 2, plasterNos: 2, fryzuraMecz: 3, tatuazMiejsce: 4, tatuazMotyw: 4 } });
    const po = W.cechyWygladu(dna); WO.ustawWygladOsoby(dna, null);
    ok(po.krojNapisu === "szeryfowy" && po.podeszwa === "SG" && po.plasterNos === "czarny" && po.fryzuraMecz === "kok" && po.tatuazMiejsce === "szyja" && po.tatuazMotyw === "roza", "wybór z kreatora nadpisuje DNA (jeden odczyt: cechyWygladu)");
    ok(JSON.stringify(W.cechyWygladu(dna)) === przed, "stary zapis bez nowych pól → wartości z DNA (zgodność zapisów)");
    const r = Array.from({ length: 400 }, (_, i) => W.cechyZDna(i * 7919 + 13)); const kroje = new Set(r.map((x) => x.krojNapisu));
    ok(kroje.size === 4 && r.some((x) => x.plasterNos) && r.some((x) => x.tatuazMiejsce) && r.some((x) => x.fryzuraMecz), "różnorodność z DNA: 4 kroje, rzadkie plastry, tatuaże i fryzury meczowe"); }
  ok(W.jednolityKrojDruzyny(1) && W.jednolityKrojDruzyny(6, { uefa: true }) && !W.jednolityKrojDruzyny(5) && W.krojNaKoszulce(1, { poziom: 1, klub: "x" }) === W.krojDruzyny("x"), "zasada kroju: jednolity w UEFA i ligach centralnych, w ligach ZPN — własny");
  ok(W.podeszwaDozwolona("SG", true, "dobre") && !W.podeszwaDozwolona("SG", false, "dobre") && !W.podeszwaDozwolona("SG", true, "zle"), "wkręty tylko na trawie i nie przy złej ocenie (sens nawierzchni/pogody)");
  ok(/preferowana/.test(czytaj("src/engine/generatorKorkow/podeszwa.ts")) && /cechyWygladu\(o\.dna\)\.podeszwa/.test(czytaj("src/engine/generatorKorkow/index.ts")), "generator korków: podeszwa z kreatora, gdy pasuje do warunków");
  ok(/krojNaKoszulce\(/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /krojNaKoszulce\(/.test(czytaj("src/ui/stroj360/Stroj360.tsx")) && /tekstKrojem/.test(czytaj("src/ui/three/wzorStroju.ts")) && /tekstKrojem/.test(czytaj("src/ui/three/pilkarzModel.ts")), "krój napisu: mecz 3D, podgląd 360° i tekstury koszulek (ten sam rysownik)");
  const w3 = czytaj("src/ui/three/sprzet3d.ts");
  ok(["plasterNaNosie(", "fryzuraMeczowa(", "opaskaDopasowana(", "getryNadKolanem(", "tejpPalcow(", "pierscienNadgarstka(", "opaskaNaRamieGeo(", "tatuazNaklejka("].every((f) => w3.includes(f)), "3D: plaster, fryzura meczowa, opaska dopasowana, getry nad kolano, tejpy, opaska na ramię, tatuaże — geometria w nalozSprzetOsoby (WebGL i WebGPU, wszystkie sceny)");
  ok(/kroj/.test(czytaj("src/ui/three/bielizna3d.ts")) && /krojRekawicOsoby/.test(czytaj("src/ui/three/pilkarzModel.ts")), "rękawice: krój (płaski / negatyw / roll finger) z kreatora na modelu");
  ok(/stonowane/.test(czytaj("src/engine/generatorKorkow/buty.ts")), "korki „w barwach klubu” bez barw w rejestrze — stonowane, nie jaskrawe");
  ok(/cw\.tatuazMotyw, cw\.tatuazWielkosc/.test(czytaj("src/ui/three/twarzModelu.ts")), "tatuaże przedramion: motyw i wielkość z kreatora");
  ok(/ZmianaFryzury/.test(czytaj("src/ui/smaczki/PanelZycia.tsx")) && /POLA_FRYZURY/.test(czytaj("src/ui/zawodnik/ZmianaFryzury.tsx")) && /KLUCZ_WERSJI_SPRZETU/.test(czytaj("src/ui/zawodnik/ZmianaFryzury.tsx")), "„Zmień fryzurę” w życiu zawodnika (kariera) — pola kreatora, zapis w danych zawodnika");
  ok(/PRZED ZMIANAMI/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")) && /wyborKarty\(/.test(czytaj("src/ui/KartaKolekcjonerska.tsx")), "kreator: porównanie przed/po; karta zawodnika: poza i tło portretu z kreatora");
}

// ——— 53. łatka 2.1.9: wybór pliku (iOS), OVR obcinany, mecze juniorów, zapisy umów w obu karierach, balans wyników ———
async function sekcja219Bledy() {
  console.log("\n53. Łatka 2.1.9 — wybór pliku (iPhone), OVR, mecze juniorów, zapisy umów (hala i plaża) w obu karierach, balans wyników");
  // A) jeden pomocnik wyboru pliku, podpięty do dokumentu, w trzech miejscach
  const wp = czytaj("src/ui/wyborPliku.ts");
  ok(/document\.body\.appendChild\(i\)/.test(wp) && /addEventListener\("cancel"/.test(wp) && /addEventListener\("focus"/.test(wp) && /i\.remove\(\)/.test(wp) && !/display: "none"/.test(wp),
    "ui/wyborPliku: input dołączony do document.body (ukryty, nie display:none), change + cancel + powrót fokusu, sprzątanie po wyborze");
  const miejsca = ["src/ui/skaner/detektor.ts", "src/ui/zdjecie.ts", "src/ui/herbWlasny/PanelHerbuWlasnego.tsx"];
  ok(miejsca.every((f) => /wybierzPlikWeb\(/.test(czytaj(f)) && !/createElement\("input"\)/.test(czytaj(f))), "skaner twarzy, zdjęcia i własny herb: ten sam pomocnik (bez własnych odłączonych inputów)");
  ok(/capture: aparat \? "user"/.test(czytaj("src/ui/skaner/detektor.ts")), "selfie: capture=\"user\" (przedni aparat)");
  ok(/const wybierz = async \(rodzaj: "przod" \| "bok", aparat: boolean\) => \{\s*const f = await wybierzPlik\(aparat\)/.test(czytaj("src/ui/skaner/SkanerTwarzy.tsx")), "skaner: wybór pliku wołany przed pierwszym await (gest użytkownika — iOS)");
  // B) OVR obcinany w całym UI
  const ovrRound = pliki(path.join(GRA, "src/ui")).filter((f) => /\.tsx?$/.test(f) && /Math\.round\(\s*[\w.?]*\b(umiej|ovr|potencjal)\b[\w.?]*\s*\)/.test(fs.readFileSync(f, "utf8")));
  ok(!ovrRound.length, `OVR/umiejętności/potencjał w UI obcinane (ovrTxt/ovrInt), bez Math.round(…)${ovrRound.length ? ": " + ovrRound.map((f) => path.relative(GRA, f)).join(", ") : ""}`);
  ok(/ovrTxt\(p\.ovr\)/.test(czytaj("src/ui/zawodnik/belkiZakladek.ts")) && /export function ovrInt[\s\S]{0,80}Math\.floor/.test(czytaj("src/ui/format.ts")), "belka kariery zawodnika i karta: ta sama zasada (obcinanie)");
  // C) mecze juniorów w profilu
  ok(/bilansSezonu\(s, z\)/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /juniorzyWSezonie/.test(czytaj("src/engine/sezonZawodnika.ts")), "profil: mecze/gole/asysty sezonu = seniorzy + liga juniorów (engine/sezonZawodnika)");
  {
    const { bilansSezonu } = await import("../../src/engine/sezonZawodnika");
    ustawZiarno(2191); const s = nowaGra("Parytet 219", SCIEZKI.find((x) => x.id === "krakow-i")!);
    const z = Object.values(s.zawodnicy).find((x) => x.klubId && x.wiek >= 20)!; z.mecze = 0; z.gole = 0; z.asysty = 0;
    z.jun = { sezon: s.sezon, kat: "U-17" as never, m: 12, g: 3, a: 2, oc: 80, wyr: 0 };
    const b = bilansSezonu(s, z); z.jun.sezon = s.sezon - 1; const b2 = bilansSezonu(s, z);
    ok(b.mecze === 12 && b.gole === 3 && b2.mecze === 0, "12 meczów w lidze juniorów U-17 → profil pokazuje 12 (stary sezon juniorów się nie liczy)");
  }
  // E) zapisy umów — jedna logika w obu karierach
  {
    const zp = await import("../../src/engine/kontrakty/zapisy");
    const { klauzula } = await import("../../src/engine/futsalPlaza/zgoda");
    const { zastosujKontrakt, warunkiKlubu, ocenaWarunkow } = await import("../../src/engine/kontrakty");
    const tr = await import("../../src/engine/transfery");
    const { rng } = await import("../../src/engine/generatorWydarzen/los");
    ok(/zapisyZawodnika\(z\)\?\.halaPlaza \?\? hpKlubuStart/.test(czytaj("src/engine/futsalPlaza/zgoda.ts")), "hala i plaża: zapis czytany z umowy; umowy sprzed 2.1.9 — dotychczasowa wartość domyślna");
    ok(/ustawZapisy\(/.test(czytaj("src/engine/kontrakty/oferty.ts")) && (czytaj("src/engine/transfery.ts").match(/ustawZapisy\(/g) ?? []).length >= 3, "zapisy zapisywane przy podpisie w obu karierach (kontrakty/oferty: zastosujKontrakt; transfery: przedłużenie, rejestracja, umowa wstępna)");
    ok(/ocenaZapisow\(p, w\)/.test(czytaj("src/engine/kontrakty/warunki.ts")) && /zapisyOczekiwane\(/.test(czytaj("src/engine/transfery.ts")) && /zapisyKlubu\(/.test(czytaj("src/engine/kontrakty/warunki.ts")), "ocena ofert z zapisami: ta sama funkcja (ocenaWarunkow + ocenaZapisow) u menedżera i zawodnika");
    ok(/EdytorZapisow/.test(czytaj("src/ui/NegocjacjePanel.tsx")) && /EdytorZapisow/.test(czytaj("src/ui/zawodnik/KontraktZawodnika.tsx")) && /KartaZapisow/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /KartaZapisow/.test(czytaj("src/ui/zawodnik/KontraktZawodnika.tsx")), "negocjacje i karta umowy: ten sam komponent zapisów (ui/umowa/ZapisyUmowy) w obu karierach");
    ok(/rozliczZapisySezonu\(/.test(czytaj("src/engine/sezon.ts")) && /kosztZapisowKolejki\(/.test(czytaj("src/engine/sezon.ts")), "premie i skutki spadku po sezonie oraz koszt świadczeń co kolejkę — w silniku świata (oba tryby)");
    const swiat = () => { ustawZiarno(2192); const s = nowaGra("Parytet 219", SCIEZKI.find((x) => x.id === "krakow-i")!); const l = s.ligi[3]; const k = s.kluby[l.kluby[2]]; const z = k.zawodnicy.map((id) => s.zawodnicy[id]).find((x) => x.wiek >= 21 && x.wiek <= 28)!; return { s, k, z }; };
    // stary zapis gry: brak z.zapisy → ta sama klauzula co przed 2.1.9 (hasz)
    { const { s, z } = swiat(); z.kontraktTyp = "zawodowy"; delete z.zapisy; ok(klauzula(s, z) === zp.hpKlubuStart(s, z, z.klubId!), "migracja: umowa bez zapisu → klauzula jak dawniej (bez zmiany zachowania)"); }
    // ta sama umowa przez ścieżkę zawodnika (zastosujKontrakt) i menedżera (przedłużenie) → identyczne zapisy i klauzula
    const w = { pensja: 500, lata: 2, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja" as const, halaPlaza: "dozwolone" as const, premiaAwans: 1500, obnizkaPoSpadku: 25, swiadczenia: ["mieszkanie" as const] };
    const a = (() => { const { s, k, z } = swiat(); zastosujKontrakt(s, z, "zawodowy", { ...w }, k); return JSON.stringify([z.zapisy, klauzula(s, z)]); })();
    const b = (() => { const { s, k, z } = swiat(); s.mojKlub = k.id; z.kontraktTyp = "zawodowy"; k.kasa = 1e7; const e = tr.zlozPrzedluzenie(s, z.id); const n = (s.negocjacje ?? []).find((x) => x.zawodnikId === z.id);
      if (e || !n) return `błąd: ${e}`; n.etap = "zawodnik"; n.zadania = { ...w }; n.propozycja = undefined; tr.zaproponujKontrakt(s, n.id, { ...w, pensja: 5000 }); n.odpowiedz = 0; tr.przetworzNegocjacje(s); return JSON.stringify([z.zapisy, klauzula(s, z)]); })();
    ok(a === b && /dozwolone/.test(a), `ta sama umowa w karierze zawodnika i menedżera → te same zapisy i zapis o hali i plaży (${a.slice(0, 90)}…)`);
    // ocena: obniżenie zapisu o hali poniżej oczekiwań i brak oczekiwanego świadczenia obniżają ocenę oferty (oba tryby — jedna funkcja)
    { const oczek = { ...w, swiadczenia: ["mieszkanie" as const], wagaHP: 0.06 }; const gorsza = { ...w, halaPlaza: "zakaz" as const, swiadczenia: undefined };
      ok(ocenaWarunkow(gorsza, oczek) < ocenaWarunkow(w, oczek) - 0.2, "zakaz zamiast oczekiwanej gry i brak mieszkania obniżają ocenę oferty (żądanie / ustępstwo)"); }
    { const { s, k, z } = swiat(); const r1 = warunkiKlubu(s, z, k.id, "zawodowy", rng("p219")); ok(!!r1.start.halaPlaza && !!r1.max.halaPlaza, "oferta klubu (kariera zawodnika) ma zapis o hali i plaży i limit ustępstw"); }
    // po sezonie: spadek → obniżka pensji, awans → premia z kasy klubu
    { const { s, k, z } = swiat(); zastosujKontrakt(s, z, "zawodowy", { ...w }, k); const m = zp.migawkaZapisow(s); const kasa = k.kasa, pensja = z.pensja;
      k.poziom += 1; zp.rozliczZapisySezonu(s, m, () => false); ok(z.pensja < pensja && !!z.zapisy, `spadek: pensja niższa o ${w.obnizkaPoSpadku}% (zapis w umowie)`);
      const m2 = zp.migawkaZapisow(s); k.poziom -= 1; const kasa2 = k.kasa; zp.rozliczZapisySezonu(s, m2, () => false); ok(k.kasa <= kasa2 - 1500 && kasa >= kasa2, "awans: premia z umowy wypłacona z kasy klubu");
      ok(zp.kosztZapisowKolejki(s, k) > 0, "świadczenie (mieszkanie) to koszt klubu co kolejkę"); }
  }
  // D) balans wyników — dominator IV ligi (mecz tła, z raportem i na żywo)
  {
    const { spawnSync } = await import("node:child_process");
    const r = spawnSync("npx", ["tsx", "scripts/latka219/wyniki-dominatora.ts", "--plus", "25", "--ziarna", "2026,7", "--prog"], { cwd: GRA, encoding: "utf8", timeout: 600000 });
    const lin = (r.stdout ?? "").trim().split("\n").filter((x) => x.startsWith("+")); for (const x of lin) console.log("   " + x.slice(0, 160));
    ok(r.status === 0 && lin.length === 3, "dominator IV ligi (+25 OVR): wygrywa zwykle 2–5 bramkami, 8+ rzadko, bez seryjnych dwucyfrowych wyników");
  }
}

async function sekcja2110Tozsamosc() {
  console.log("\n55. Łatka 2.1.10 — osobowość i pochodzenie zawodnika (jeden moduł w obu karierach)");
  const T = await import("../../src/engine/tozsamosc");
  const { osobowoscZawodnika } = await import("../../src/engine/generatorRozmow/osobowosc");
  const { ocenaKapitanska } = await import("../../src/engine/kapitanowie");
  const { wplywAgenta, kandydaciNaAgenta } = await import("../../src/engine/kontrakty/agent");
  const { popBazowa, osobaR } = await import("../../src/engine/rozglos/stan");
  const { transferKibice } = await import("../../src/engine/rozglos/kibice");
  const { zagrajMecz, autoSklad } = await import("../../src/engine/mecz");
  const R = await import("../../src/engine/regiony");
  const cisza = <W>(f: () => W): W => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  // A) jeden edytor, jeden moduł
  ok(imp("src/ui/zawodnik/KreatorZawodnika.tsx", /^\.\/EdytorTozsamosci$/) && imp("src/ui/EdytorZawodnika.tsx", /^\.\/zawodnik\/EdytorTozsamosci$/), "edytor osobowości: ten sam komponent w kreatorze kariery zawodnika i w kreatorze menedżera");
  ok(imp("src/engine/karieraZawodnika/kreator.ts", /tozsamosc\/start$/) && /zapiszTozsamosc\(s, z, tozs/.test(czytaj("src/ui/EdytorZawodnika.tsx")), "zapis tożsamości: ten sam moduł silnika (engine/tozsamosc/start) w obu trybach");
  const HAKI: [string, RegExp][] = [["src/engine/mecz.ts", /mnoznikKartekCharakteru\(z\)/], ["src/engine/meczNaZywo.ts", /mnoznikKartekCharakteru\(p\)/], ["src/engine/generatorRozmow/osobowosc.ts", /OSOBOWOSC_CHARAKTERU/], ["src/engine/kapitanowie/index.ts", /KAPITAN_CHARAKTERU/],
    ["src/engine/szatnia/relacje.ts", /charakterZawodnika\(a\)/], ["src/engine/rozglos/stan.ts", /POP_CHARAKTERU/], ["src/engine/rozglos/sponsor.ts", /bonusSponsor/], ["src/engine/kontrakty/agent.ts", /WPLYW_AGENTA/],
    ["src/engine/generatorRynku/index.ts", /WPLYW_AGENTA\[typAgenta\(x\)\]\.zagranica/], ["src/engine/smaczki/bliscy.ts", /WPLYW_RODZINY/], ["src/engine/rozglos/dzien.ts", /rozliczCelKariery/], ["src/engine/karieraZawodnika/dzien.ts", /tekstCieszynki/]];
  const brak = HAKI.filter(([f, re]) => !re.test(czytaj(f))).map(([f]) => f);
  ok(!brak.length, `tożsamość podpięta w systemach gry (mecz, rozmowy, szatnia, rozgłos, sponsor, agent, rynek, rodzina, cel, relacja)${brak.length ? ": brak w " + brak.join(", ") : ""}`);
  ok(!/Math\.random/.test(pliki(path.join(GRA, "src/engine/tozsamosc")).map((f) => fs.readFileSync(f, "utf8")).join("\n")), "engine/tozsamosc bez Math.random (z DNA, deterministycznie)");
  // B) generowani zawodnicy — z DNA, stabilnie; rozkład charakterów
  ustawZiarno(2110); const s = nowaGra("Parytet 2110", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const wsz = Object.values(s.zawodnicy);
  const z0 = wsz.find((x) => x.klubId && !x.tozsamosc)!;
  const t1 = JSON.stringify(T.tozsamoscPelna(z0)), t2 = JSON.stringify(T.tozsamoscPelna(JSON.parse(JSON.stringify(z0))));
  ok(t1 === t2 && !z0.tozsamosc, "stary zapis / generowany zawodnik: tożsamość z DNA, ta sama po zapisie i wczytaniu, bez pola w zapisie");
  const roz: Record<string, number> = {}; for (const z of wsz) { const c = T.charakterZawodnika(z); roz[c] = (roz[c] ?? 0) + 1; }
  ok(["lider", "cichy", "porywczy", "showman"].every((c) => (roz[c] ?? 0) / wsz.length >= 0.05), `charaktery generowanych zawodników zróżnicowane: ${Object.entries(roz).map(([k, v]) => `${k} ${Math.round(v / wsz.length * 100)}%`).join(", ")}`);
  // C) charakter działa: rozmowy, kapitan, rozgłos, kartki w silniku meczu
  const kl = (z: typeof z0, ch: "lider" | "cichy" | "porywczy" | "showman") => ({ ...JSON.parse(JSON.stringify(z)), cechy: [], tozsamosc: { charakter: ch } });
  const zp = kl(z0, "porywczy"), zc = kl(z0, "cichy"), zl = kl(z0, "lider"), zs = kl(z0, "showman");
  ok(osobowoscZawodnika(s, zp).temperament > osobowoscZawodnika(s, zc).temperament && osobowoscZawodnika(s, zs).gadatliwosc > osobowoscZawodnika(s, zc).gadatliwosc, "osobowość w rozmowach: porywczy gorętszy od cichego, showman gadatliwszy");
  ok(ocenaKapitanska(s, zl, z0.klubId!).wynik - ocenaKapitanska(s, zp, z0.klubId!).wynik === 16, "ocena kapitańska: lider +10, porywczy −6");
  ok(popBazowa(s, zs) > popBazowa(s, zc), "rozgłos: showman ma wyższą popularność bazową niż cichy profesjonalista");
  {
    const l = s.ligi[s.ligi.length - 1]; const [d, g] = l.kluby;
    const zolte = (ch: "porywczy" | "cichy") => {
      ustawZiarno(55); let n = 0;
      for (const id of [...s.kluby[d].zawodnicy, ...s.kluby[g].zawodnicy]) { const z = s.zawodnicy[id]; z.tozsamosc = { charakter: ch }; z.cechy = (z.cechy ?? []).filter((c) => c !== "nerwowy" && c !== "profesjonalista"); }
      for (let i = 0; i < 160; i++) {
        for (const id of [...s.kluby[d].zawodnicy, ...s.kluby[g].zawodnicy]) { const z = s.zawodnicy[id]; z.kartki = 0; z.zawieszenie = 0; z.kontuzja = 0; z.kondycja = 100; delete z.uraz; }
        const w = cisza(() => zagrajMecz(s, { klubId: d, sklad: autoSklad(s, d, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, { klubId: g, sklad: autoSklad(s, g, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true));
        n += (w.zdarzenia ?? []).filter((e) => e.typ === "zolta").length;
      }
      return n;
    };
    const zp2 = zolte("porywczy"), zc2 = zolte("cichy");
    ok(zp2 > zc2 * 1.2, `silnik meczu: porywczy łapie wyraźnie więcej żółtych niż cichy (160 meczów: ${zp2} vs ${zc2})`);
    // mecz na żywo (minuta po minucie, dograny do końca) — ten sam mnożnik charakteru (tozsamosc/rdzen: mnoznikKartekCharakteru)
    const zolteLive = (ch: "porywczy" | "cichy") => {
      ustawZiarno(56); let n = 0; const moj0 = s.mojKlub, tak0 = s.taktyka;
      s.mojKlub = d; s.taktyka = { ...s.taktyka, formacja: "4-4-2", sklad: autoSklad(s, d, "4-4-2"), nastawienie: "zrownowazone" };
      for (const id of [...s.kluby[d].zawodnicy, ...s.kluby[g].zawodnicy]) { const z = s.zawodnicy[id]; z.tozsamosc = { charakter: ch }; }
      for (let i = 0; i < 80; i++) {
        for (const id of [...s.kluby[d].zawodnicy, ...s.kluby[g].zawodnicy]) { const z = s.zawodnicy[id]; z.kartki = 0; z.zawieszenie = 0; z.kontuzja = 0; z.kondycja = 100; delete z.uraz; }
        const m = cisza(() => rozpocznijMeczNaZywo(s, d, g, { tlo: true })); cisza(() => dograjDoKonca(s, m));
        n += m.dom.zolte.length + m.gosc.zolte.length;
      }
      s.mojKlub = moj0; s.taktyka = tak0;
      return n;
    };
    const lp = zolteLive("porywczy"), lc = zolteLive("cichy");
    ok(lp > lc * 1.15 && /mnoznikKartekCharakteru\(p\)/.test(czytaj("src/engine/meczNaZywo.ts")) && /mnoznikKartekCharakteru\(z\)/.test(czytaj("src/engine/mecz.ts")), `mecz na żywo: ta sama funkcja mnożnika kartek; porywczy > cichy w żółtych (80 meczów dograne do końca: ${lp} vs ${lc})`);
  }
  // D) agent: prowizja i twardość żądań
  {
    const z = s.zawodnicy[z0.id]; z.agent = kandydaciNaAgenta(s, z, 3)[1]?.agent ?? "Jan Agentowy"; delete z.mandat;
    z.tozsamosc = { agent: "chciwy" }; const ch = wplywAgenta(s, z); const pc = kandydaciNaAgenta(s, z, 4).filter((k) => k.licencja).map((k) => k.proc);
    z.tozsamosc = { agent: "lojalny" }; const lo = wplywAgenta(s, z); const pl = kandydaciNaAgenta(s, z, 4).filter((k) => k.licencja).map((k) => k.proc);
    ok(ch.pensja > lo.pensja && ch.oferty > lo.oferty && pc.reduce((a, b) => a + b, 0) > pl.reduce((a, b) => a + b, 0), `typ agenta: chciwy żąda więcej (×${ch.pensja.toFixed(2)} vs ×${lo.pensja.toFixed(2)}) i bierze wyższą prowizję (${pc.join("/")}% vs ${pl.join("/")}%)`);
  }
  // E) kariera zawodnika: ścieżka startowa, pochodzenie, historia; to samo zapisane u zawodnika menedżera
  {
    const start = (sciezka: "akademia" | "poznyTalent", km?: string) => {
      ustawZiarno(2111); const b = swiatDlaKreatora(SCIEZKA); const kA = klubyStartowe(b, "amator")[0];
      const { wojKlubu } = R; const woj = wojKlubu(b.kluby[kA.klubId])!; const mlodz = T.klubyMlodziezowe(b, woj);
      const tozs = { charakter: "porywczy" as const, sciezka, cieszynki: ["samolot", "salut"] as ("samolot" | "salut")[], ulubiona: "salut" as const, agent: "zagraniczny" as const, rodzina: "przeprowadzka" as const, cel: "gole100" as const, rytual: "murawa" as const, styl: "lis" as const, woj, klubMlodziezowyId: km === "zly" ? b.ligi[0].kluby[0] : mlodz.find((k) => k.klubId !== kA.klubId)?.klubId };
      const d = { imie: "Tomasz", nazwisko: "Tożsamy", dataUr: `04.04.${b.sezon - 20}`, pozS: "NAP" as const, noga: "prawa" as const, wzrost: 181, start: "amator" as const, klubId: kA.klubId, dna: propozycjeTwarzy(b, 1, "tz")[0], tozsamosc: tozs, miasto: b.kluby[kA.klubId].miasto };
      return { b, d };
    };
    const { walidujKreator } = await import("../../src/engine/karieraZawodnika");
    const zly = start("akademia", "zly"); ok(walidujKreator(zly.b, zly.d).some((x) => /Klub młodzieżowy/.test(x)), "walidacja: klub młodzieżowy tylko z niższych lig (Ekstraklasa odrzucona)");
    const a = start("akademia"), p = start("poznyTalent");
    ok(!walidujKreator(p.b, { ...p.d, start: "akademiaU19", dataUr: `04.04.${p.b.sezon - 18}` }).every((x) => !/Późny talent/.test(x)), "walidacja: późny talent tylko jako amator od 19 lat");
    cisza(() => stworzKariereZawodnika(a.b, a.d)); cisza(() => stworzKariereZawodnika(p.b, p.d));
    const za = mojZawodnik(a.b), zpz = mojZawodnik(p.b);
    const dOvr = zpz.umiej - za.umiej, dPot = zpz.potencjal - za.potencjal;
    ok(dOvr < -0.5 && dOvr > -4 && dPot >= 2 && dPot <= 10, `ścieżka „późny talent”: OVR ${dOvr.toFixed(1)} (widełki −4…−0,5), potencjał +${dPot} względem akademii (model)`);
    ok(za.tozsamosc?.charakter === "porywczy" && za.tozsamosc.ulubiona === "salut" && za.pochodzenie === a.d.miasto && !!za.tozsamosc.klubMlodziezowy && za.kariera.some((k) => k.klub === za.tozsamosc!.klubMlodziezowy && k.do != null), "zapis: charakter, cieszynki, pochodzenie i klub młodzieżowy w danych zawodnika i w historii kariery");
    const zm = nowyZawodnik(a.b, 8, "NAP", { wiek: 20 }); T.zapiszTozsamosc(a.b, zm, a.d.tozsamosc, a.d.miasto);
    ok(JSON.stringify(T.tozsamoscPelna(zm)) === JSON.stringify(T.tozsamoscPelna(za)) && JSON.stringify(T.pochodzenieZawodnika(a.b, zm).woj) === JSON.stringify(T.pochodzenieZawodnika(a.b, za).woj), "zawodnik menedżera z tymi samymi wyborami = ta sama tożsamość (jedna logika)");
    // cieszynki w relacji
    const tw = T.tekstCieszynki(za, { wazny: true, klucz: "x" }); const tn = [0, 1, 2, 3, 4, 5].map((i) => T.cieszynkaGolu(za, { wazny: false, klucz: `k${i}` }).id);
    ok(/Salut do trybun/.test(tw) && tn.every((c) => c === "samolot" || c === "salut") && new Set(tn).size === 2 && T.cieszynkaGolu(za, { wazny: true, klucz: "y" }).id3d === 5, "cieszynki: ulubiona na ważny gol, rotacja wybranych, kod radości 3D gotowy");
    // cel kariery: nagrody za nowe etapy (bez nagród za stare)
    const m0 = za.morale; za.goleKariera = 11; const n1 = T.rozliczCelKariery(a.b, za, () => {});
    ok(n1.length === 1 && za.morale === Math.min(100, m0 + 3) && za.tozsamosc!.bonusSponsor === 2 && T.postepCeluKariery(a.b, za).ukonczone === 1, "cel „100 goli”: etap 10 goli → morale +3, premia sponsorska +2%");
    { // cel „Kariera międzynarodowa”: każdy etap osiągalny (oferta z zagranicy z rynku, mecz klubu w pucharach UEFA)
      const { CELE } = T; const c = CELE.find((x) => x.id === "zagranica")!;
      ok(c.etapy.map((e) => e.id).join(",") === "agent,centr,zainteresowanie,europa" && /case "zagranica:europa"/.test(czytaj("src/engine/tozsamosc/cele.ts")) && /zainteresowanieZagr = true/.test(czytaj("src/engine/kontrakty/oferty.ts")) && /zainteresowanieZagr = true/.test(czytaj("src/engine/generatorRynku/index.ts")), "cel „Kariera międzynarodowa”: etapy osiągalne w obu karierach (oferta z zagranicy z rynku, mecz w pucharach UEFA)");
      const zu = JSON.parse(JSON.stringify(za)); zu.tozsamosc = { cel: "zagranica", celEtapy: [] }; zu.mecze = 3;
      const kid = zu.klubId; const sU = { ...a.b, uefa: { uczestnicy: { "pl:x": { k: "pl:x", idGry: kid } }, mecze: { m1: { d: "pl:x", g: "ger", gd: 1, gg: 0 } } } } as never;
      ok(T.etapOsiagniety(sU, zu, "europa") && !T.etapOsiagniety(a.b, zu, "europa"), "etap „Mecz w europejskich pucharach”: liczony z meczów UEFA klubu zawodnika (generatorPucharowEuropejskich)");
    }
    const zg = s.zawodnicy[z0.id]; zg.goleKariera = 60; delete zg.tozsamosc;
    ok(T.rozliczCelKariery(s, zg, () => {}).length === 0 && T.rozliczCelKariery(s, zg, () => {}).length === 0, "generowany zawodnik / stary zapis: etapy już osiągnięte bez nagród (nagroda tylko za postęp)");
    // powrót do domu
    const km = a.b.kluby[za.tozsamosc!.klubMlodziezowyId!]; const o = osobaR(a.b, za); const pop0 = o.pop; const stary = za.klubId!;
    za.klubId = km.id; transferKibice(a.b, za, o, stary);
    ok(o.log.some((w) => w.ikona === "🏠") && T.sympatiaRegionu(a.b, za, km).pkt === 7 && o.pop > pop0 * 0.8, `transfer do klubu młodzieżowego: „powrót do domu” (sympatia +7, popularność ${pop0}→${o.pop})`);
  }
}

async function sekcja2111Rytualy() {
  console.log("\n56. Łatka 2.1.11 — rytuał przedmeczowy i styl gry (jeden moduł, oba silniki meczu)");
  const T = await import("../../src/engine/tozsamosc");
  const { zagrajMecz, autoSklad } = await import("../../src/engine/mecz");
  const { walidujKreator } = await import("../../src/engine/karieraZawodnika");
  const cisza = <W>(f: () => W): W => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  // A) jeden edytor i jeden moduł w obu kreatorach; te same funkcje w obu silnikach meczu
  const ed = czytaj("src/ui/zawodnik/EdytorTozsamosci.tsx");
  ok(/RYTUALY\.map/.test(ed) && /STYLE\.map/.test(ed) && /stylDozwolony/.test(ed) && /poz=\{KAT_POZ\[pozS\]\}/.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")) && /ziarno=\{`edytor\|\$\{z\.id\}`\} poz=\{poz\}/.test(czytaj("src/ui/EdytorZawodnika.tsx")),
    "edytor rytuału i stylu: ten sam komponent (EdytorTozsamosci) w kreatorze kariery zawodnika i „Stwórz zawodnika” menedżera, styl wg pozycji");
  ok(/walidujTozsamosc\(s, d\.tozsamosc, \{[^}]*poz: KAT_POZ\[d\.pozS\]/.test(czytaj("src/engine/karieraZawodnika/kreator.ts")) && /walidujTozsamosc\(s, tozs, \{[^}]*poz \}/.test(czytaj("src/ui/EdytorZawodnika.tsx")), "walidacja stylu względem pozycji: ten sam walidator (engine/tozsamosc/start) w obu kreatorach");
  const HAKI: [string, RegExp[]][] = [
    ["src/engine/mecz.ts", [/wplywStylu\(z\)\.pole/, /wplywStylu\(z\)\.asysta/, /wplywStylu\(z\)\.sfg/, /mnoznikFauliRywala\(/, /bonusOpanowaniaRytualu\(z\)/]],
    ["src/engine/zmeczenieMeczu.ts", [/wplywStylu\(z\)\.zmeczenie/]], /* 2.1.22: jedno zmęczenie sym = na żywo (sekcja 233) */
    ["src/engine/meczNaZywo.ts", [/wplywStylu\(z\)\.pole/, /wplywStylu\(z\)\.asysta/, /wplywStylu\(p\)\.sfg/, /mnoznikFauliRywala\(/, /bonusOpanowaniaRytualu\(z\)/, /wplywStylu\(st\)\.drybling/, /tekstRytualuTunel\(/]],
    ["src/engine/karieraZawodnika/dzien.ts", [/tekstRytualuDnia\(z\)/, /tekstStyluMeczu\(z/]], ["src/ui/mecz/Relacja.tsx", [/rytualyPrzedMeczem\(/]], ["src/ui/three/Mecz3D.tsx", [/gestRytualu3d\(zR\)/, /wychodziOstatni\(/]],
    ["src/ui/zawodnik/EdytorTozsamosci.tsx", [/etyk="Styl gry"/, /etyk="Rytuał przedmeczowy"/]]];
  const brak = HAKI.filter(([f, re]) => !re.every((r) => r.test(czytaj(f)))).map(([f]) => f);
  ok(!brak.length, `rytuał i styl podpięte: mecz w tle i z raportem (mecz.ts), na żywo (meczNaZywo.ts), raport dnia, relacja, wyjście z tunelu 3D, profil${brak.length ? ": brak w " + brak.join(", ") : ""}`);
  // A2) start kariery: ten sam wybór poziomu trudności (kafle, gwiazdki, opis) i ta sama karta województwa w obu kreatorach
  {
    const ng = czytaj("src/ui/NowaGra.tsx"), kz = czytaj("src/ui/zawodnik/KreatorZawodnika.tsx");
    const imp = (src: string, co: string, skad: string) => new RegExp(`import \\{[^}]*\\b${co}\\b[^}]*\\} from "[./]*${skad}"`).test(src);
    ok(imp(ng, "WyborTrudnosci", "trudnosc/WyborTrudnosci") && imp(kz, "WyborTrudnosci", "trudnosc/WyborTrudnosci") && /<WyborTrudnosci kariera="zawodnik"/.test(kz) && !/ChipyTrudnosci/.test(kz),
      "poziom trudności: ten sam komponent WyborTrudnosci (kafle, gwiazdki, opis, licznik) w nowej karierze menedżera i kariery zawodnika");
    ok(imp(ng, "KartaWojewodztwa", "kreator/Wojewodztwa") && imp(kz, "KartaWojewodztwa", "kreator/Wojewodztwa") && !/crestWoj|const WOJ_LABEL/.test(ng),
      "wybór województwa: ta sama karta z herbem ZPN (kreator/Wojewodztwa) w obu kreatorach, bez kopii w NowaGra");
  }
  // A3) strój meczowy 2.1.11 — jeden pas podtrzymujący POD ochraniaczem, ochraniacz zawsze zakryty, trzy wysokości getrów,
  // współczesna długość spodenek z jednego miejsca (krojStroju) dla każdej sceny, juniorów, seniorów i kadr (ten sam nogiZawodnika)
  {
    const G = await import("../../src/engine/kompletMeczowy/getry");
    const KR = await import("../../src/ui/three/krojStroju");
    const BZ = await import("../../src/ui/three/bielizna3d");
    const zle: string[] = []; let n = 0; const wys: Record<string, number[]> = { zrolowane: [], doKolana: [], nadKolano: [] };
    for (let i = 0; i < 900; i++) for (const wym of [undefined, "zrolowane", "doKolana", "nadKolano"] as const) {
      const br = i % 9 === 0, wiek = [9, 12, 15, 17, 19, 24, 31, 36][i % 8];
      const nz = G.nogiZawodnika({ id: `R${i}`, dna: i * 7919 + 3, wiek, wzrost: 130 + (i % 60) }, { temp: [-8, 3, 12, 25][i % 4], poziom: 1 + (i % 10) }, "#1e5bff", br, i % 3 ? "#ffffff" : undefined, wym); n++;
      const z = G.zakresOchraniacza(nz), poz = G.pozycjeOpasek(nz), ks = nz.opaski.kostka, gK = ks.y + ks.szerCm / 100;
      const zr = nz.getry.wariant === "zrolowane", dol = nz.nagolenniki.rodzaj === "zKostka" && !zr ? z.do - nz.nagolenniki.wysokoscCm / 100 : z.od;
      wys[nz.getry.wariant].push(nz.getry.gora);
      if (nz.opaski.kolano || poz.kolano != null || nz.tasma) zle.push(`R${i}: drugi pas nad/na ochraniaczu`);
      if (gK > dol + G.PODPARCIE_OPASKI + 0.001 || ks.y >= dol) zle.push(`R${i}: pas nie pod ochraniaczem (${ks.y}–${gK.toFixed(3)}, płytka od ${dol.toFixed(3)})`);
      if (nz.nagolenniki.wystajeCm !== 0 || nz.nagolenniki.widoczne || z.krawedz) zle.push(`R${i}: ochraniacz wystaje spod getra (${nz.getry.wariant})`);
      if (zr && z.do > nz.getry.gora - 0.01) zle.push(`R${i}: płytka sięga wałka zrolowanego getra`);
      if (G.uchybieniaPrzepisu4(nz, "#1e5bff", i % 3 ? "#ffffff" : undefined).length) zle.push(`R${i}: Przepis 4 (kolor pasa)`);
    }
    ok(!zle.length, `ochraniacze: dokładnie jeden pas na nogę (opaska albo taśma) i tylko POD płytką, płytka cała pod getrem także przy zrolowanym, kolor pasa wg Przepisu 4 — ${n} kompletów (dzieci, juniorzy, seniorzy, bramkarze, wszystkie warianty)${zle.length ? ": " + zle.slice(0, 3).join("; ") : ""}`);
    const mx = (a: number[]) => Math.max(...a), mn = (a: number[]) => Math.min(...a);
    ok(mx(wys.zrolowane) < 0.48 && mn(wys.doKolana) >= 0.52 && mx(wys.doKolana) <= 0.545 && mn(wys.nadKolano) >= 0.6 && mx(wys.nadKolano) <= BZ.BRZEG_SPODENEK - 0.03,
      `getry: trzy różne wysokości — zrolowane ${mn(wys.zrolowane).toFixed(3)}–${mx(wys.zrolowane).toFixed(3)}, do kolana (tuż pod rzepką) ${mn(wys.doKolana).toFixed(3)}, nad kolano ${mn(wys.nadKolano).toFixed(3)}–${mx(wys.nadKolano).toFixed(3)} m (≥ 3 cm pod spodenkami ${BZ.BRZEG_SPODENEK})`);
    ok(!/nogi\.nagolennik \?\? "#111111"/.test(czytaj("src/ui/StrojSvg.tsx")), "grafika 2D stroju: zrolowany getr bez wystającego ochraniacza i paska");
    // spodenki: współczesny krój, prosty brzeg, jedno źródło geometrii w obu ładowaniach modelu
    ok(KR.ZAKRYCIE_UDA >= 0.6 && KR.ZAKRYCIE_UDA <= 0.72 && BZ.BRZEG_SPODENEK === KR.KROJ_SPODENEK.brzeg && BZ.CIECIE_LAJKR.udo === BZ.BRZEG_SPODENEK,
      `spodenki: zakrywają ${Math.round(KR.ZAKRYCIE_UDA * 100)}% uda (współczesny krój 60–72%), dół ${KR.KROJ_SPODENEK.brzeg} m — ta sama stała w bieliźnie i lajkrach`);
    const glb = (await import("../../src/ui/three/modelPilkarza")).PILKARZ_GLB;
    const b = Buffer.from(glb, "base64"), L = b.readUInt32LE(12), js = JSON.parse(b.subarray(20, 20 + L).toString("utf8")), bin = b.subarray(20 + L + 8);
    const czesc: Record<string, [number, number, number][]> = {};
    for (const pr of js.meshes[0].primitives) { const a = js.accessors[pr.attributes.POSITION], bv = js.bufferViews[a.bufferView], st = bv.byteStride ?? 12, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), nm = js.materials[pr.material].name;
      const l = (czesc[nm] ??= []); for (let i = 0; i < a.count; i++) { const v = { x: bin.readFloatLE(off + i * st), y: bin.readFloatLE(off + i * st + 4), z: bin.readFloatLE(off + i * st + 8) }; if (nm === "Spodenki") KR.krojSpodenekPunkt(v); l.push([v.x, v.y, v.z]); } }
    const sp = czesc.Spodenki, dolY = Math.min(...sp.map((v) => v[1])), hem = sp.filter((v) => v[1] < dolY + 0.012).map((v) => v[1]);
    // ciało pod spodenkami (skóra uda + pas „Lajkry”) w 24 kierunkach wokół osi uda — nigdzie nie przebija nogawki
    let najm = 1;
    for (let y0 = KR.KROJ_SPODENEK.brzeg + 0.005; y0 < 0.9; y0 += 0.01) for (const zn of [1, -1]) {
      const t = (KR.BIODRO.y - y0) / KR.DLUGOSC_UDA, cx = zn * (KR.BIODRO.x + (KR.KOLANO.x - KR.BIODRO.x) * t), cz = KR.BIODRO.z + (KR.KOLANO.z - KR.BIODRO.z) * t;
      const kosz = (P: [number, number, number][], f: (a: number, b: number) => number) => { const R: number[] = Array(24).fill(NaN); for (const v of P) { if (v[0] * zn < 0.02 || Math.abs(v[1] - y0) > 0.006) continue; const k = Math.floor(((Math.atan2(v[2] - cz, v[0] - cx) + Math.PI) / (2 * Math.PI)) * 24) % 24, r = Math.hypot(v[0] - cx, v[2] - cz); R[k] = Number.isNaN(R[k]) ? r : f(R[k], r); } return R; };
      const rs = kosz(sp, Math.min), rb = kosz([...czesc.Skora, ...czesc.Lajkry], Math.max);
      for (let k = 0; k < 24; k++) if (!Number.isNaN(rs[k]) && !Number.isNaN(rb[k])) najm = Math.min(najm, rs[k] - rb[k]);
    }
    ok(Math.abs(dolY - KR.KROJ_SPODENEK.brzeg) < 0.0015 && Math.max(...hem) - Math.min(...hem) < 0.013 && najm >= 0.002,
      `siatka spodenek po kroju: dół ${dolY.toFixed(3)} m, brzeg prosty, udo i lajkry pod nogawką z zapasem ≥ ${(najm * 1000).toFixed(1)} mm (bez przebić)`);
    const pm = czytaj("src/ui/three/pilkarzModel.ts"), s3 = czytaj("src/ui/three/stroj3d.ts");
    const wczytania = [pm, s3].filter((t) => /atob\(PILKARZ_GLB\)/.test(t) && /dopasujKrojStroju\(g\.scene\)/.test(t)).length;
    ok(wczytania === 2 && !/BRZEG_SPODENEK = 0\.774/.test(czytaj("src/ui/three/bielizna3d.ts")) && /\$\{spod\}\.0 > 0\.5\) roughnessFactor = max\(roughnessFactor, 0\.72\)/.test(czytaj("src/ui/three/zasoby/tkaniny.ts")),
      "jeden krój spodenek w obu wczytaniach modelu (mecz 3D, okno 360°, szatnia, kreator, sceny, zdjęcie drużyny — pilkarzModel; miniatury — stroj3d), matowa tkanina; juniorzy i kadry — te same siatki i kości");
    // koszulka wpuszczona: dół koszulki wysoko nad nogawką (nie wystaje spod spodenek), pas spodenek nachodzi na zwężoną koszulkę
    const SP = await import("../../src/ui/three/sprzet3d");
    ok(Math.min(...czesc.Koszulka.map((v) => v[1])) > BZ.BRZEG_SPODENEK + 0.25 && SP.POSZERZENIE_PASA < 0.08 && SP.PAS_SPODENEK === 1.009,
      "koszulka w spodenkach: dół koszulki 30 cm nad brzegiem nogawki, schowany pod pasem (pas +3% na koszulce zwężonej o 8%) — żaden inny kolor spod spodenek");
  }
  // B) generowani zawodnicy / stary zapis — z DNA, deterministycznie, styl pasuje do pozycji
  ustawZiarno(2111); const s = nowaGra("Parytet 2111", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const wsz = Object.values(s.zawodnicy);
  const z0 = wsz.find((x) => x.klubId && !x.tozsamosc && x.poz === "NAP")!;
  const kopia = JSON.parse(JSON.stringify(z0));
  ok(!z0.tozsamosc && T.rytualTozs(z0) === T.rytualTozs(kopia) && T.stylTozs(z0) === T.stylTozs(kopia) && JSON.stringify(T.wplywStylu(z0)) === JSON.stringify(T.wplywStylu(kopia)), "stary zapis / generowany zawodnik: rytuał i styl z DNA, te same po zapisie i wczytaniu, bez pola w zapisie");
  const zle = wsz.filter((z) => !T.stylDozwolony(T.stylTozs(z), z.poz)).length;
  const roz: Record<string, number> = {}; for (const z of wsz) { const st = T.stylTozs(z); roz[st] = (roz[st] ?? 0) + 1; }
  const rozR: Record<string, number> = {}; for (const z of wsz) { const r = T.rytualTozs(z); rozR[r] = (rozR[r] ?? 0) + 1; }
  ok(zle === 0 && (roz.klasyczny ?? 0) / wsz.length > 0.25 && Object.keys(roz).length === 7 && Object.keys(rozR).length === 9, `style z DNA pasują do pozycji (bramkarz nie jest lisem), rozkład: ${Object.entries(roz).map(([k, v]) => `${k} ${Math.round(v / wsz.length * 100)}%`).join(", ")}; rytuałów: ${Object.keys(rozR).length}`);
  // C) walidator: styl względem pozycji (wspólny)
  ok(T.walidujTozsamosc(s, { styl: "lis" }, { wiek: 20, poz: "BR" }).some((b) => /nie pasuje do pozycji/.test(b)) && !T.walidujTozsamosc(s, { styl: "lis" }, { wiek: 20, poz: "NAP" }).length && !T.walidujTozsamosc(s, { styl: "rozgrywajacy", rytual: "kibice" }, { wiek: 20, poz: "BR" }).length && T.walidujTozsamosc(s, { rytual: "x" as never }, { wiek: 20 }).length === 1,
    "walidacja: bramkarz nie może być lisem pola karnego (napastnik może), nieznany rytuał odrzucony");
  {
    ustawZiarno(2112); const b = swiatDlaKreatora(SCIEZKA); const kA = klubyStartowe(b, "amator")[0];
    const d = { imie: "Rafał", nazwisko: "Rytualny", dataUr: `04.04.${b.sezon - 20}`, pozS: "BR" as const, noga: "prawa" as const, wzrost: 188, start: "amator" as const, klubId: kA.klubId, dna: propozycjeTwarzy(b, 1, "ry")[0], tozsamosc: { styl: "lis" as const, rytual: "niebo" as const } };
    ok(walidujKreator(b, d).some((x) => /nie pasuje do pozycji/.test(x)) && !walidujKreator(b, { ...d, pozS: "NAP" }).some((x) => /nie pasuje do pozycji/.test(x)), "kreator kariery zawodnika: ten sam walidator stylu (BR + lis odrzucony, NAP + lis OK)");
  }
  // D) silniki meczu: ten sam zawodnik jako lis vs rozgrywający — gole vs asysty (mecz w tle / z raportem i na żywo)
  const l = s.ligi[s.ligi.length - 1]; const [d, g] = l.kluby;
  const zespol = [...s.kluby[d].zawodnicy, ...s.kluby[g].zawodnicy];
  const reset = () => { for (const id of zespol) { const z = s.zawodnicy[id]; z.kartki = 0; z.zawieszenie = 0; z.kontuzja = 0; z.kondycja = 100; delete z.uraz; } };
  reset(); const xi = autoSklad(s, d, "4-4-2"); const X = s.zawodnicy[xi.find((id) => s.zawodnicy[id].poz === "NAP")!];
  const tlo = (styl: "lis" | "rozgrywajacy" | "boxToBox", n: number) => {
    ustawZiarno(5611); X.tozsamosc = { styl }; let gole = 0, asy = 0, kond = 0;
    for (let i = 0; i < n; i++) {
      reset(); const g0 = X.gole, a0 = X.asysty;
      cisza(() => zagrajMecz(s, { klubId: d, sklad: xi, formacja: "4-4-2", nastawienie: "zrownowazone" }, { klubId: g, sklad: autoSklad(s, g, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true));
      gole += X.gole - g0; asy += X.asysty - a0; kond += 100 - X.kondycja;
    }
    return { gole, asy, kond: kond / n };
  };
  const tL = tlo("lis", 200), tR = tlo("rozgrywajacy", 200), tB = tlo("boxToBox", 200);
  ok(tL.gole > tR.gole && tR.asy > tL.asy && tB.kond > tL.kond, `mecz w tle / z raportem: lis ${tL.gole} goli / ${tL.asy} asyst, rozgrywający ${tR.gole} / ${tR.asy}; zmęczenie box-to-box ${tB.kond.toFixed(1)} > lis ${tL.kond.toFixed(1)} (200 meczów)`);
  const live = (styl: "lis" | "rozgrywajacy", n: number, druzyna?: "drybler" | "klasyczny") => {
    ustawZiarno(5612); let gole = 0, asy = 0, fauleRyw = 0; const moj0 = s.mojKlub, tak0 = s.taktyka;
    s.mojKlub = d; s.taktyka = { ...s.taktyka, formacja: "4-4-2", sklad: xi, nastawienie: "zrownowazone" };
    for (const id of s.kluby[d].zawodnicy) { const z = s.zawodnicy[id]; if (druzyna && z.poz !== "BR") z.tozsamosc = { styl: druzyna }; }
    X.tozsamosc = { styl: druzyna ?? styl };
    for (let i = 0; i < n; i++) {
      reset(); const m = cisza(() => rozpocznijMeczNaZywo(s, d, g, { tlo: true })); cisza(() => dograjDoKonca(s, m));
      gole += m.gole.filter((x) => x.strzelec === X.id).length; asy += m.gole.filter((x) => x.asysta === X.id).length; fauleRyw += m.staty.faule[1];
    }
    for (const id of s.kluby[d].zawodnicy) delete s.zawodnicy[id].tozsamosc;
    s.mojKlub = moj0; s.taktyka = tak0;
    return { gole, asy, fauleRyw };
  };
  const lL = live("lis", 80), lR = live("rozgrywajacy", 80);
  ok(lL.gole > lR.gole && lR.asy > lL.asy, `mecz na żywo (ta sama funkcja wplywStylu): lis ${lL.gole} goli / ${lL.asy} asyst, rozgrywający ${lR.gole} / ${lR.asy} (80 meczów)`);
  const fD = live("lis", 60, "drybler"), fK = live("lis", 60, "klasyczny");
  ok(fD.fauleRyw > fK.fauleRyw, `drybler wymusza faule: rywal fauluje drużynę dryblerów ${fD.fauleRyw}× vs klasyczną ${fK.fauleRyw}× (60 meczów na żywo)`);
  // E) rytuał: opanowanie w obu silnikach, relacja z tunelu, raport dnia
  X.tozsamosc = { rytual: "kibice" }; const bK = T.bonusOpanowaniaRytualu(X); X.tozsamosc = { rytual: "sluchawki" }; const bS = T.bonusOpanowaniaRytualu(X);
  ok(bK === 1 && bS === 2, "rytuał: bonus opanowania +1/+2 (model) — jedna funkcja w meczu w tle i na żywo");
  {
    const moj0 = s.mojKlub, tak0 = s.taktyka; s.mojKlub = d; s.taktyka = { ...s.taktyka, formacja: "4-4-2", sklad: xi, nastawienie: "zrownowazone" };
    X.tozsamosc = { rytual: "kibice" }; reset();
    const m = cisza(() => rozpocznijMeczNaZywo(s, d, g));
    s.mojKlub = moj0; s.taktyka = tak0;
    ok(m.komentarz.some((k) => k.min === "0'" && /przybija piątki z kibicami/.test(k.tekst) && k.tekst.includes(X.nazwisko)), "relacja na żywo: rytuał wybrany w kreatorze w komentarzu z tunelu (0')");
    ok(/Rytuał: Przed rozgrzewką przybiłeś piątki/.test(T.tekstRytualuDnia(X)) && T.rytualyPrzedMeczem([s.zawodnicy[xi[0]], X], "k")[0] === X && T.gestRytualu3d(X) === 3, "raport dnia kariery zawodnika i relacja z raportem: ten sam tekst rytuału; gest 3D przy wyjściu z tunelu");
  }
  // A4) 2.1.11: przegląd strojów WSZYSTKICH drużyn (S01–S08), włosy, lamówka rękawa, ławka i sztab, marka producenta od A do Z,
  //     zmiana umowy i klubu menedżera, jakość 1:1 (scripts/parytet-trybow/blokA4Stroje.ts)
  await (await import("./blokA4Stroje")).blokA4Stroje(ok, czytaj);
  delete X.tozsamosc;
}

// 2.1.11 (58): przegląd pól — skrócony przebieg automatycznego przeglądu działania gry (scripts/przeglad-pol): kariera menedżera
// z sekcją kobiet i kariera zawodnika, ~120 dni dzień po dniu, akcje gracza z kontrolą efektu, zapis i wczytanie, teksty, dane ekranów
async function sekcja2111PrzegladPol() {
  console.log("\n58. Przegląd pól (2.1.11) — skrócony przebieg: obie kariery, akcje gracza, dane ekranów, teksty");
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync("npx", ["tsx", "scripts/przeglad-pol/tester.ts", "--szybko"], { cwd: GRA, encoding: "utf8", timeout: 600000 });
  const lin = (r.stdout ?? "").trim().split("\n").filter((x) => /^[✓✗]|^\s+\[/.test(x)); for (const x of lin.slice(0, 20)) console.log("   " + x.slice(0, 200));
  ok(r.status === 0 && lin.filter((x) => x.startsWith("✓")).length === 2, "przegląd pól (--szybko): menedżer i zawodnik bez wyjątków, dziur w tekstach, NaN na ekranach i akcji bez efektu");
}

// ——— 57. łatka 2.1.11: automatyczny audyt 3D (skrót) — stadiony, murawa/linie IFAB, bramki, postacie, pogoda, światło, wycieki ———
async function sekcja2111Audyt3D() {
  console.log("\n57. Łatka 2.1.11 — audyt 3D (skrót: scripts/audyt3d/tester.ts --szybko): geometria, materiały, przenikanie, z-fighting, IFAB, postacie, pogoda, wycieki — ta sama grafika w obu trybach");
  const { spawnSync } = await import("node:child_process");
  const wyn = spawnSync("npx", ["tsx", "scripts/audyt3d/tester.ts", "--szybko"], { cwd: path.join(__dirname, "../.."), encoding: "utf8", timeout: 300000, maxBuffer: 1 << 24 });
  const out = `${wyn.stdout ?? ""}`, pods = out.split("\n").find((l) => l.startsWith("AUDYT 3D")) ?? "brak podsumowania";
  const wykr = out.split("\n").filter((l) => /^ {2}\[|^ {5}•/.test(l)).slice(0, 8);
  ok(wyn.status === 0, `audyt 3D bez wykryć — ${pods.replace(/^AUDYT 3D( \(skrót\))?: /, "")}${wyn.status === 0 ? "" : ":\n    " + (wykr.join("\n    ") || String(wyn.stderr ?? "").slice(-600))}`);
  // mechanizmy z łatki: jeden plan linii (Przepis 1) dla murawy PBR, tekstury trybu lekkiego i bramki; obiekty z Blendera na ziemi
  ok(/glslLinii\(\)/.test(czytaj("src/ui/three/zasoby/murawa.ts")) && /planLinii\(DL, SZ\)/.test(czytaj("src/ui/three/stadion3d.ts")) && /IFAB\.bramka/.test(czytaj("src/ui/three/stadion3d.ts")),
    "linie boiska i bramka z jednego planu Przepisu 1 (liniiBoiska.ts) — mecz, menu, stadion klubu (oba tryby)");
  ok(/naZiemi\(ch\)/.test(czytaj("src/ui/three/zasobyBlender.ts")), "obiekty i detale z Blendera ustawiane podstawą na ziemi (maszty, wiaty, zegary, latarnie)");
}

// ——— 59. łatka 2.1.11: „jeden organizm” — kariera zawodnika na tych samych ekranach co menedżer (Mecze, Świat, osiągnięcia, trudność) ———
async function sekcja2111JedenOrganizm() {
  console.log("\n59. Łatka 2.1.11 — jeden organizm: Terminarz/TerminarzLigi/KartaMeczu, Osiagniecia, PanelTrudnosci, widżety „Więcej” w karierze zawodnika");
  const KZP = "src/ui/zawodnik/KarieraZawodnika.tsx", SWP = "src/ui/zawodnik/SwiatZawodnika.tsx";
  const kzT = czytaj(KZP), swT = czytaj(SWP), tmT = czytaj("src/ui/Terminarz.tsx");
  // A) te same komponenty (import + render), nie kopie
  const WSP: [string, string, RegExp, RegExp][] = [
    [KZP, "TerminarzLigi", /^\.\.\/mecz\/TerminarzLigi$/, /<TerminarzLigi s=\{kopia\}/], [KZP, "KartaMeczu", /^\.\.\/mecz\/KartaMeczu$/, /<KartaMeczu s=\{kopia\}/],
    [KZP, "ListaTwoichMeczow", /^\.\.\/mecz\/ListaTwoichMeczow$/, /<ListaTwoichMeczow /], [KZP, "Osiagniecia", /^\.\.\/Osiagniecia$/, /<Osiagniecia s=\{s\}.*baza=\{OSIAGNIECIA_ZAWODNIKA\}/],
    [KZP, "PanelTrudnosci", /^\.\.\/trudnosc\/WyborTrudnosci$/, /<PanelTrudnosci s=\{s\} odswiez=\{odswiez\}/],
    [SWP, "MapaWojewodztwa", /^\.\.\/MapaWojewodztwa$/, /<MapaWojewodztwa s=\{o\}/], [SWP, "DniKlubu", /^\.\.\/DniKlubu$/, /<DniKlubu s=\{o\}/],
    [SWP, "PrasaKibice", /^\.\.\/ZywySwiat$/, /<PrasaKibice s=\{o\}/], [SWP, "WydzialDyscypliny", /^\.\.\/WydzialDyscypliny$/, /<WydzialDyscypliny s=\{o\}/],
  ];
  for (const [f, k, re, ren] of WSP) ok(imp(f, re) && ren.test(f === KZP ? kzT : swT), `${k}: kariera zawodnika importuje i renderuje ten sam komponent co menedżer (${path.basename(f)})`);
  ok(/<TerminarzLigi s=\{s\}/.test(tmT) && /<KartaMeczu s=\{s\}/.test(tmT) && /<ListaTwoichMeczow /.test(tmT), "Terminarz menedżera: te same trzy klocki (ListaTwoichMeczow + TerminarzLigi + KartaMeczu)");
  ok(/juniorzy=\{kz\.druzyna !== "seniorzy"/.test(kzT) && /juniorRozgrywki\?\.ligi/.test(czytaj("src/ui/mecz/TerminarzLigi.tsx")), "TerminarzLigi: junior widzi całą kolejkę swojej ligi juniorów (U-17/U-19), senior — ligi seniorów");
  ok(!/OSIAGNIECIA_ZAWODNIKA\.map\(/.test(kzT), "osiągnięcia zawodnika bez własnej listy (tylko wspólny Osiagniecia.tsx)");
  ok(!/poziom wybierasz raz/.test(czytaj("src/ui/trudnosc/WyborTrudnosci.tsx")), "WyborTrudnosci: bez nieaktualnej uwagi „w karierze zawodnika poziom wybierasz raz”");
  // B) silnik: obniżenie poziomu w trakcie kariery zawodnika (ten sam engine/trudnosc/stan co u menedżera)
  const TS = await import("../../src/engine/trudnosc/stan"); const TP = await import("../../src/engine/trudnosc/poziomy"); const H = await import("../../src/engine/trudnosc/haki");
  const cisza = <W>(f: () => W): W => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ustawZiarno(2111); let zs = swiatDlaKreatora(SCIEZKA); TS.ustawPoziomStart(zs, "legendarny");
  const kl0 = klubyStartowe(zs, "amator")[0];
  zs = stworzKariereZawodnika(zs, { imie: "Adam", nazwisko: "Trudnościowy", dataUr: "05.05.2005", pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl0.klubId });
  cisza(() => { for (let i = 0; i < 10; i++) dalejDzienZawodnika(zs); });
  const urazPrzed = H.dniUrazu(zs, 10);
  ok(TP.poziomTrudnosci(zs) === "legendarny" && TS.nizszePoziomy(zs).length === 4, "kariera zawodnika startuje na wybranym poziomie (Legendarny), panel ma 4 niższe poziomy");
  const blad = TS.obnizPoziom(zs, "latwy"); const odrzut = TS.obnizPoziom(zs, "trudny");
  ok(blad === null && TP.poziomTrudnosci(zs) === "latwy" && TS.stanTrudnosci(zs).zmiany.length === 1 && TS.stanTrudnosci(zs).zmiany[0].na === "latwy" && !!odrzut, "obniżenie w trakcie kariery zawodnika: Legendarny → Łatwy, adnotacja w historii, podwyższenie odrzucone");
  ok(H.dniUrazu(zs, 10) < urazPrzed, `silnik czyta nowy poziom od razu (np. długość urazu ${urazPrzed.toFixed(1)} → ${H.dniUrazu(zs, 10).toFixed(1)} dni)`);
  ok(wiadomosciZawodnika(zs, mojZawodnik(zs).id).some((w) => /Poziom trudności obniżony/.test(w.tekst)), "wiadomość o zmianie poziomu trafia do skrzynki zawodnika");
  let wyj = ""; cisza(() => { try { for (let i = 0; i < 20; i++) dalejDzienZawodnika(zs); } catch (e) { wyj = String(e); } });
  const wcz = przygotujZTekstu(JSON.stringify(zs));
  ok(!wyj && !!wcz.karieraZawodnika && TP.poziomTrudnosci(wcz) === "latwy" && TS.stanTrudnosci(wcz).zmiany.length === 1 && TS.stanTrudnosci(wcz).start === "legendarny", `po obniżeniu kariera toczy się dalej, zapis i wczytanie zachowują poziom i historię${wyj ? ": " + wyj.slice(0, 200) : ""}`);
}

async function sekcja2112Bledy() {
  console.log("\n60. Łatka 2.1.12 — błędy ze zrzutów kariery zawodnika (U-17, GKS Katowice) i ekranu Stroje: jedno źródło w obu karierach");
  const cisza = <W>(f: () => W): W => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const W = await import("../../src/engine/karieraZawodnika/wspolne"); const SEL = await import("../../src/engine/karieraZawodnika/selektory");
  const KAL = await import("../../src/engine/kalendarz"); const ZS = await import("../../src/engine/zywySwiat"); const LJ = await import("../../src/engine/ligaJuniorow");
  const TP = await import("../../src/engine/trudnosc/poziomy"); const GT = await import("../../src/engine/kompletMeczowy/getry"); const WO = await import("../../src/engine/wygladOsoby");
  const NK = await import("../../src/engine/generatorNaszywek/kluby"); const TW = await import("../../src/ui/three/twarzParametry"); const WS = await import("../../src/ui/zawodnik/wygladSchemat");
  const KR = await import("../../src/ui/three/krojStroju");
  // świat Śląskie — Katowice, akademia U-17 GKS Katowice z numerem 9 (jak na zrzutach); tryb „grający” = ten sam silnik dnia
  ustawZiarno(2112); let s = swiatDlaKreatora("slaskie-b-katowice");
  const kl = klubyStartowe(s, "akademiaU17").find((k) => /^GKS Katowice$/.test(k.nazwa)) ?? klubyStartowe(s, "akademiaU17")[0];
  s = stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Juniorski", dataUr: "05.05.2011", pozS: "NAP", noga: "prawa", wzrost: 172, start: "akademiaU17", klubId: kl.klubId, numer: 9 });
  const z = mojZawodnik(s);
  // 1. numer na karcie = numer z kreatora (akademia: kz.numerAkademii; z.numer = 0)
  ok(W.numerNaKoszulce(s, z) === 9 && SEL.profilZawodnika(s).numer === 9, `1. numer juniora kariery: karta/profil #${W.numerNaKoszulce(s, z)} (nie „NR 0”)`);
  ok(/numerNaKoszulce\(s, z\)/.test(czytaj("src/ui/KartaKolekcjonerska.tsx")) && /numerNaKoszulce\(s, z\)/.test(czytaj("src/ui/ProfilZawodnika.tsx")), "1. KartaKolekcjonerska i ProfilZawodnika czytają wspólne numerNaKoszulce (obie kariery)");
  // 10. biografia z kreatora od startu — bez obcej akademii
  ok(z.bio?.j === kl.nazwa && z.bio?.a == null, `10. biografia: pierwszy klub ${z.bio?.j}, bez obcej akademii (${z.bio?.a ?? "brak"})`);
  // 3. + 2. pierwsze mecze juniorów: prasa o drużynie U-17, data w terminarzu = data rozegrania
  cisza(() => { for (let i = 0; i < 70 && !s.karieraZawodnika!.mecze.some((m) => /^Liga juniorów/.test(m.rozgrywki)); i++) dalejDzienZawodnika(s); });
  const mj = s.karieraZawodnika!.mecze.find((m) => /^Liga juniorów/.test(m.rozgrywki));
  ok(!!mj, `rozegrany mecz ligi juniorów (${mj?.data} ${mj?.rywal} ${mj?.wynik})`);
  if (mj) {
    const lg = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const d = KAL.dataMeczuKolejki(s, lg.terminarz.length, mj.kolejka - 1, KAL.kalendarzSzczebla(lg.nazwa, lg.poziom));
    const dd = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
    ok(dd === mj.data, `2. terminarz (dataMeczuKolejki ${dd}) = data rozegrania (${mj.data})`);
    const pr = ZS.prasaDruzyny(s), so = ZS.socialDruzyny(s);
    ok(pr.length > 0 && pr.every((a) => a.druzyna === "U17") && pr.some((a) => a.lead.includes(mj.rywal) && a.lead.includes(mj.dom ? mj.wynik : mj.wynik.split(":").reverse().join(":"))) && so.length > 0 && so.every((w) => w.druzyna === "U17"),
      `3. prasa i kibice juniora: tylko drużyna U-17, relacja zgodna z wynikiem (${pr[0]?.tytul})`);
    const sen = { ...s, karieraZawodnika: undefined } as StanGry;
    ok(ZS.prasaDruzyny(sen).every((a) => !a.druzyna), "3. kariera menedżera: prasa seniorów bez relacji juniorów");
  }
  ok(/dataMeczuKolejki\(s, ile, r, kal\)/.test(czytaj("src/ui/mecz/ListaTwoichMeczow.tsx")) && /prasaDruzyny\(s\)/.test(czytaj("src/ui/ZywySwiat.tsx")), "2./3. ListaTwoichMeczow i PrasaKibice (wspólne w 4 trybach) używają dataMeczuKolejki i prasaDruzyny");
  // 4. ligi juniorów — unikalne nazwy
  for (const kat of ["U17", "U19"]) { const n = (s.juniorRozgrywki?.ligi ?? []).filter((l) => l.kat === kat).map((l) => l.nazwa); ok(new Set(n).size === n.length, `4. ${kat}: ${n.length} lig juniorów, nazwy bez powtórzeń`); }
  ok(/findIndex\(\(x\) => x\.terminarz === l\.terminarz\) === i/.test(czytaj("src/ui/mecz/TerminarzLigi.tsx")), "4. TerminarzLigi: lista lig bez duplikatów");
  // 5. organizator
  const ljm = LJ.mojaLigaJun(s, "U17")!;
  ok(LJ.organizatorLigiJun(s, { nazwa: "Centralna Liga Juniorów U-17", poziom: 2 }).includes("PZPN") && /ZPN/.test(LJ.organizatorLigiJun(s, { nazwa: "Śląska Liga Juniorów Młodszych B1", poziom: 5 })) && /organizatorLigiJun\(s, liga\)/.test(czytaj("src/ui/TabelaJuniorow.tsx")),
    `5. podpis tabeli zgodny z organizatorem (${ljm.nazwa}: ${LJ.organizatorLigiJun(s, ljm)})`);
  ok(/backgroundColor: K\.tlo, borderBottomWidth: 1, borderBottomColor: K\.linia, zIndex: 2/.test(czytaj("src/ui/Tabela.tsx")), "5. pasek lig tabeli nieprzezroczysty (bez prześwitu)");
  // 6. mapa: liga zawodnika
  ok(LJ.ligaDruzynyGracza(s)?.kluby.length === ljm.kluby.length && /ligaDruzynyGracza\(s\)/.test(czytaj("src/ui/MapaWojewodztwa.tsx")), `6. „Twoja liga” na mapie = liga juniora (${ljm.kluby.length}), menedżer — liga seniorów`);
  ok(/for \(const m of MIASTA_MAPY\) \{\s*if \(m\.t > 1\) continue;/.test(czytaj("src/ui/MapaWojewodztwa.tsx")), "6. herby ustępują podpisom miast wojewódzkich");
  // 7. kreator: wiek, tatuaż, zarost, kasztan
  ok(/wiekiPodgladu\(p\.wiekStart\)/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")) && /wiek: wiek \?\? 17/.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "7. podgląd wieku startuje od wieku zawodnika");
  const dna = 123456789; const b15 = WS.wartosciBazowe(dna, 175, 15), b25 = WS.wartosciBazowe(dna, 180, 25);
  ok(b15.tatuazWiek === 18 && b25.tatuazWiek === 19 && WS.domyslnyWiekTatuazu(18) === 18, `7. domyślny wiek tatuażu: 15 l. → ${b15.tatuazWiek} (od 18), 25 l. → ${b25.tatuazWiek}`);
  let brody = 0, cien = 0;
  for (let i = 0; i < 40; i++) { const d = (i * 2654435761) >>> 0; const p = TW.parametryTwarzy({ dna: d, seed: `t${d}`, wiek: 15, rola: "junior" }); if (p.zarost >= 2) brody++; if (p.zarostCien > 0.3) cien++; }
  ok(brody === 0 && cien === 0, `7. 15-latki (40 twarzy): bez brody (${brody}) i bez ciemnego cienia zarostu (${cien})`);
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r4, g4, b4] = rgb(TW.KOLORY_WLOSOW_EDYTOR[4]), [r5, g5, b5] = rgb(TW.KOLORY_WLOSOW_EDYTOR[5]);
  ok(TW.KOLORY_WLOSOW_EDYTOR.length === 11 && r4 > g4 && g4 > b4 && r4 + g4 + b4 < (r5 + g5 + b5) * 0.65, `7. „kasztanowe” (${TW.KOLORY_WLOSOW_EDYTOR[4]}) wyraźnie ciemniejsze i rudawe od „ciemnego blondu”`);
  // 8. portret = karta
  ok(/<KartaKolekcjonerska key=\{`\$\{kw\}\|\$\{wiekP\}`\} zawodnik=\{zawodnik3d\} s=\{p\.swiat\}/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")) && /swiat=\{swiat\} numer=/.test(czytaj("src/ui/zawodnik/KreatorZawodnika.tsx")), "8. tryb „Portret” w kreatorze: wspólna karta zawodnika (nazwisko, numer, statystyki)");
  // 9. obóz tylko do odczytu w karierze zawodnika
  const so9 = czytaj("src/ui/SekcjeOkresu.tsx");
  ok(/<SekcjeOkresu s=\{kopia\} odswiez=\{\(\) => \{\}\} odczyt \/>/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /odczyt \? <Text style=\{st\.maly\}>Obóz wybiera klub/.test(so9) && /\{dec && \(Object\.keys\(OBCIAZENIA\)/.test(so9), "9. kariera zawodnika: obóz, obciążenia, sparingi — decyzje klubu tylko do odczytu");
  // 11. getry z wyboru gracza
  const dn = 987654321; WO.ustawWygladOsoby(dn, { v: { getry: 1 } } as never);
  ok(/nad kolano \(Twój wybór\)/.test(GT.opisGetrowISkarpet({ id: "t", dna: dn, wiek: 15, poziom: 5 })) && /opisGetrowISkarpet\(/.test(czytaj("src/ui/SprzetZawodnika.tsx")), `11. Sprzęt: ${GT.opisGetrowISkarpet({ id: "t", dna: dn, wiek: 15, poziom: 5 }).slice(0, 60)}…`);
  WO.ustawWygladOsoby(dn, null);
  // 12. opisy poziomów, odsyłacz do Szatni, toast
  ok(!/klasy B/.test(TP.opisPoziomu("legendarny", "zawodnik").krotko + TP.opisPoziomu("legendarny", "zawodnik").opis) && /klasy B/.test(TP.opisPoziomu("legendarny").krotko), "12. Legendarny: opis zawodnika bez „zarządu z klasy B” (menedżer bez zmian)");
  ok(/opisPoziomu\(wybrany, kariera\)/.test(czytaj("src/ui/trudnosc/WyborTrudnosci.tsx")) && /Więcej → Szatnia/.test(czytaj("src/ui/zawodnik/KontraktZawodnika.tsx")) && /position: "absolute", top: 6, right: 8, maxWidth: 240/.test(czytaj("src/ui/Odtwarzacz.tsx")), "12. kafle/panel poziomu, odsyłacz Kontrakt → Więcej → Szatnia, toast „Teraz gra” w rogu");
  // 13. naszywki juniorów
  const rk = NK.rozgrywkiKlubu(s, s.mojKlub);
  ok(rk.every((r) => r.mecz?.rodzaj === "sparing") && rk[0].etykieta === ljm.nazwa && NK.rozgrywkiKlubu({ ...s, karieraZawodnika: undefined } as StanGry, s.mojKlub).some((r) => r.klucz === "pp"), `13. Stroje juniora: rozgrywki juniorów (${rk.map((r) => r.etykieta).join(", ")}) — bez naszywki ligi seniorów; menedżer bez zmian`);
  // 14. okno strojów kryjące, 15. ekran Stroje bez przesuwania pod nagłówek
  ok(/backgroundColor: TLO_OKNA_PELNEGO/.test(czytaj("src/ui/stroj360/Stroj360.tsx")) && /TLO_OKNA_PELNEGO = "#03060a"/.test(czytaj("src/ui/styl.ts")), "14. okno strojów 360°: w pełni kryjące tło (wspólna stała TLO_OKNA_PELNEGO)");
  ok(/inlineOtwarte === "stroje" && <ScrollView key="stroje" style=\{\{ flex: 1, \.\.\.web\(\{ overflowAnchor: "none" \}\)/.test(czytaj("src/ui/Wiecej.tsx")), "15. ekran Stroje: treść nie przesuwa się pod nagłówek");
  // 16. jeden krój spodenek i jedna wysokość getra w każdym widoku 3D (zawodnicy, bramkarze, sędziowie)
  const v = { x: 0.15, y: KR.brzegNogawkiSiatki(0.15, 0.03), z: 0.03 }; KR.krojSpodenekPunkt(v);
  ok(Math.abs(v.y - KR.KROJ_SPODENEK.brzeg) < 0.01, `16. krój spodenek: brzeg nogawki na ${v.y.toFixed(3)} m (KROJ_SPODENEK ${KR.KROJ_SPODENEK.brzeg})`);
  const lad = [["src/ui/three/pilkarzModel.ts", /dopasujKrojStroju\(g\.scene\)/], ["src/ui/three/stroj3d.ts", /dopasujKrojStroju\(g\.scene\)/]] as const;
  for (const [f, re] of lad) ok(re.test(czytaj(f)), `16. ${path.basename(f)}: model po wczytaniu dostaje krojStroju`);
  for (const f of ["src/ui/stroj360/scena360.ts", "src/ui/obraz3d/postac.ts"]) ok(/ladujModelPilkarza/.test(czytaj(f)) && /warstwyPoUtworzeniu\(post\.rig, ub\)/.test(czytaj(f)), `16. ${f}: ten sam model i warstwy (getry, ochraniacze) co mecz`);
  ok(/if \(ub\.nogi\) \{ synchronizujProgGetrow\(rig, ub\.nogi\.getry\); getryKompletu\(rig, ub\); \}/.test(czytaj("src/ui/ubior3d.ts")) && !/ustawProgGetrow\(post\.rig/.test(czytaj("src/ui/stroj360/scena360.ts")), "16. wysokość getra wg wariantu — jedna funkcja dla okna 360°, obrazu na ekranie Stroje, kreatora, karty i zdjęć");
  ok(/sedziowie3d/.test("sedziowie3d") && /type stworzPostac/.test(czytaj("src/ui/three/sedziowie3d.ts")) && /rola: o\.rola \?\? \(o\.sedzia \? "sedzia"/.test(czytaj("src/ui/three/zawodnik3d.ts")), "16. sędziowie (główny, asystenci, techniczny) z tej samej stworzPostac → ten sam krój i getry");
  // 17. + „jeden tok”: zawodnicy, sztab i sędziowie dociśnięci TĄ SAMĄ listą (komplet wg przepisów, termo/lajkry w kolorach koszulki
  // i spodenek, ochraniacz pod getrem z jednym pasem pod nim, krój getra z WYSOKOSC_GETRA, marka z umowy, kontrast z obiema drużynami
  // i bramkarzami) — w każdych rozgrywkach i pogodzie. Każda grupa liczona OSOBNO; grupa bez kontroli albo z błędem = czerwone.
  {
    const GU = await import("../../src/engine/generatorUbioru"); const GSd = await import("../../src/engine/generatorUbioru/sedzia");
    const SS = await import("../../src/ui/three/strojSedziego3d"); const SGS = await import("../../src/engine/generatorSedziow/stroje");
    const SD = await import("../../src/ui/strojeDane"); const U3 = await import("../../src/ui/ubior3d"); const { roznica } = await import("../../src/engine/generatorUbioru/wspolne");
    type Gr = "zawodnicy" | "sztab" | "sedziowie"; const G: Record<Gr, { n: number; bl: string[] }> = { zawodnicy: { n: 0, bl: [] }, sztab: { n: 0, bl: [] }, sedziowie: { n: 0, bl: [] } };
    const lc = (x?: string | null) => (x ?? "").toLowerCase(), W0 = GT.WYSOKOSC_GETRA;
    const nogiOk = (ub: import("../../src/engine/generatorUbioru").Ubior, st: import("../../src/engine/generatorUbioru").StrojUbioru): string | null => {
      const n = ub.nogi; if (!n) return "brak getrów/ochraniaczy";
      const z = GT.zakresOchraniacza(n), k = n.opaski.kostka, g = n.getry;
      if (n.opaski.kolano || n.tasma) return "drugi pas na getrze";
      // ta sama reguła co przegląd strojów (S04): płytka z kostką — dolna krawędź części goleniowej, pas leży pod nią (podparcie)
      const dol = n.nagolenniki.rodzaj === "zKostka" && g.wariant !== "zrolowane" ? z.do - n.nagolenniki.wysokoscCm / 100 : z.od;
      if (k.y + k.szerCm / 100 > dol + GT.PODPARCIE_OPASKI + 0.001 || k.y >= dol || n.nagolenniki.wystajeCm !== 0 || z.krawedz) return "pas nie pod ochraniaczem / ochraniacz wystaje";
      const okKroj = g.wariant === "doKolana" ? Math.abs(g.gora - W0.doKolana) < 1e-6 : g.wariant === "nadKolano" ? g.gora >= W0.nadKolano - 1e-6 && g.gora <= W0.nadKolano + 0.02 + 1e-6 : g.gora >= W0.zrolowaneOd - 1e-6 && g.gora <= W0.zrolowaneDo + 1e-6;
      if (!okKroj) return `krój getra ${g.wariant} ${g.gora.toFixed(3)} poza WYSOKOSC_GETRA`;
      const p4 = GT.uchybieniaPrzepisu4(n, st.getry, st.getryDol); return p4.length ? `Przepis 4: ${p4[0]}` : null;
    };
    const warstwy = (gr: Gr, kto: string, ub: import("../../src/engine/generatorUbioru").Ubior, st: import("../../src/engine/generatorUbioru").StrojUbioru, marka: string | undefined) => {
      G[gr].n++; const e: string[] = [];
      if (ub.termo && lc(ub.termo.kolor) !== lc(GU.kolorBielizny(st).termo)) e.push(`termo ${ub.termo.kolor} ≠ koszulka`);
      if (ub.lajkry && lc(ub.lajkry.kolor) !== lc(st.spodenki)) e.push(`lajkry ${ub.lajkry.kolor} ≠ spodenki`);
      if (ub.termo && ub.koszulka.rekaw === "dlugi") e.push("termo pod długim rękawem");
      for (const [n, x] of [["termo", ub.termo], ["lajkry", ub.lajkry], ["rękawiczki", ub.rekawiczki?.bramkarskie ? null : ub.rekawiczki]] as const) if (x && x.marka !== marka) e.push(`${n} w marce ${x.marka} ≠ ${marka}`);
      const nz = nogiOk(ub, st); if (nz) e.push(nz);
      for (const t of e) G[gr].bl.push(`${kto}: ${t}`);
    };
    const KTX: [string, import("../../src/engine/generatorSedziow/stroje").KontekstStroju][] = [["Ekstraklasa", SGS.kontekstMeczu("Ekstraklasa", 1, undefined, false, undefined, 2026)], ["klasa B (Śląski ZPN)", SGS.kontekstMeczu("Klasa B", 9, undefined, false, "Śląski", 2026)], ["Puchar Polski", SGS.kontekstMeczu("", 3, "Puchar Polski", false, undefined, 2026)], ["Liga Mistrzów", { typ: "uefa", rozgrywki: "LM" }], ["eliminacje MŚ", { typ: "reprezentacje", organizator: "FIFA" }]];
    const POG: [string, import("../../src/engine/generatorUbioru").WarunkiUbioru][] = [["lato", { temp: 22, organizator: "PZPN" }], ["mróz", { temp: -5, opad: "snieg", organizator: "PZPN" }], ["upał", { temp: 31, organizator: "UEFA" }], ["deszcz", { temp: 7, opad: "deszcz", organizator: "ZPN" }]];
    const kl = Object.values(s.kluby).filter((k) => !k.kategoria).slice(0, 10);
    KTX.forEach(([nk, ktx], ki) => {
      const a = kl[ki % kl.length], b = kl[(ki + 3) % kl.length];
      const w0 = SS.sedziowieMeczu(SD.dobierzStroje(a, b, "dom"), ktx), st = w0.stroje, kS = SS.kitSedziego(w0.komplet), P = w0.komplet.producent;
      const mecz = `${nk}: ${a.nazwa} – ${b.nazwa}`;
      for (const x of [st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br]) if (SD.zlewaSie(kS, x)) G.sedziowie.bl.push(`${mecz}: komplet sędziów ${kS.baza} zlewa się z ${x.baza}`);
      const stD = { ...U3.strojUbioru(st.dom.pole), producent: `Marka-${a.nazwa}` }, stG = { ...U3.strojUbioru(st.gosc.pole), producent: `Marka-${b.nazwa}` };
      const stS = { ...U3.strojUbioru(kS), producent: P };
      for (const [pn, w] of POG) {
        const wm = { ...w, klucz: `${mecz}|${pn}` };
        // zawodnicy (z pola i bramkarz) — obie drużyny
        for (const [stZ, sd] of [[stD, "dom"], [stG, "gosc"]] as const) for (let j = 0; j < 4; j++) {
          const br = j === 3, stB = br ? { ...U3.strojUbioru(st[sd].br), producent: stZ.producent } : stZ;
          warstwy("zawodnicy", `${mecz} · ${pn} · ${sd} ${br ? "bramkarz" : `zawodnik ${j + 1}`}`, GU.ubiorZawodnika({ id: `z60:${ki}:${sd}:${j}`, dna: (ki * 7919 + j * 104729) >>> 0, wiek: 17 + j * 5 }, wm, stB, br ? "bramkarz" : "pole"), stB, stB.producent);
        }
        // sztab obu ławek: marka z umowy klubu, kolor ≠ zawodnicy, bramkarze i sędziowie, czapka/rękawiczki tylko w chłodzie
        for (const [stZ, stR, k0] of [[stD, stG, a], [stG, stD, b]] as const) {
          const lw = GU.lawkaDruzyny({ klubId: k0.id, barwy: [stZ.koszulka, stZ.dodatek], stroj: stZ, rywal: stR, sedziowie: [kS.baza], bramkarze: [st.dom.br.baza, st.gosc.br.baza], warunki: wm, szczebel: ki === 0 ? "ekstraklasa" : "B", uefa: ki === 3 });
          G.sztab.n += lw.sztab.length;
          if (lw.marka !== stZ.producent) G.sztab.bl.push(`${mecz} · ${pn} · ${k0.nazwa}: odzież sztabu w marce ${lw.marka}`);
          const r = Math.min(...[stD.koszulka, stG.koszulka, st.dom.br.baza, st.gosc.br.baza, kS.baza].map((x) => roznica(lw.kolorSztabu.kolor, x)));
          if (r < 120) G.sztab.bl.push(`${mecz} · ${pn} · ${k0.nazwa}: sztab ${lw.kolorSztabu.kolor} za bliski strojom na boisku (${r})`);
          for (const o of lw.sztab) if (w.temp >= 20 && (o.ubior.czapka === "zimowa" || o.ubior.rekawiczki || o.ubior.szalik)) G.sztab.bl.push(`${mecz} · ${pn}: ${o.rola} w odzieży zimowej w ${w.temp}°C`);
        }
        // sędziowie: główny, dwaj asystenci, techniczny — ubiór z jednego generatora (engine/generatorUbioru/sedzia)
        const os = [0, 1, 2, 3].map((j) => ({ id: `s60:${ki}:${j}`, dna: (ki * 31337 + j * 7) >>> 0, wiek: 30 + j * 4 }));
        const ubS = os.map((o) => GSd.ubiorSedziego(o, wm, stS, os[0]));
        ubS.forEach((ub, j) => {
          const kto = `${mecz} · ${pn} · ${["główny", "asystent 1", "asystent 2", "techniczny"][j]}`;
          warstwy("sedziowie", kto, ub, stS, P);
          if (ub.koszulka.rekaw !== ubS[0].koszulka.rekaw) G.sedziowie.bl.push(`${kto}: inna długość rękawa niż główny`);
          if (ub.skarpety.styl !== "klasyczne" || ub.nogi?.getry.wariant === "zrolowane") G.sedziowie.bl.push(`${kto}: getry nie klasyczne / zrolowane`);
          if (ub.lajkry && ub.lajkry.dlugosc === "krotkie") G.sedziowie.bl.push(`${kto}: krótkie lajkry (sędzia — wyłącznie długie)`);
        });
      }
    });
    for (const gr of ["zawodnicy", "sztab", "sedziowie"] as Gr[]) ok(G[gr].n > 0 && G[gr].bl.length === 0, `17. jeden tok — ${gr}: ${G[gr].n} kontroli w ${KTX.length} rozgrywkach × ${POG.length} pogodach, błędów ${G[gr].bl.length}${G[gr].bl.length ? ` (${G[gr].bl.slice(0, 3).join("; ")})` : ""}`);
    // te same warstwy modelu 3D dla każdej grupy: zawodnicy (Mecz3D), sędziowie w meczu (główny, asystenci, techniczny) i na rozgrzewce
    const m3 = czytaj("src/ui/three/Mecz3D.tsx");
    ok(/warstwyPoUtworzeniu\(p\.rig, ub\)/.test(m3) && /warstwySedziego\(p\.rig, os, warunkiUb\(\), kS, glS\)/.test(m3) && /const sedzia = postacSedziego\(glS/.test(m3) && /\[postacSedziego\(\{ id: `as1-/.test(m3) && /const techniczny = postacSedziego\(/.test(m3) && /sedziowie\?\.warstwy\[i\]\?\.\(p\.rig\)/.test(czytaj("src/ui/three/Cwiczenia3D.tsx")),
      "17. 3D: sędzia główny, asystenci, techniczny i rozgrzewka sędziów — warstwy modelu z tej samej ścieżki co zawodnicy (getry, ochraniacz, pas, lajkry)");
    ok(/ubiorSedziego\(o, w, strojSedziego\(kit\), zespol\)/.test(czytaj("src/ui/ubior3d.ts")) && /sedziowieMeczu\(st, kontekstMeczu/.test(czytaj("src/ui/three/strojSedziego3d.ts")), "17. jedno źródło: opcje 3D sędziego z ubiorSedziego, komplet meczu z sedziowieMeczu (Mecz3D, MeczNaZywo, przegląd strojów)");
  }
}

// ——— 61. łatka 2.1.12: każda osoba spoza drużyn w komplecie (służby, policja, ratownicy, media, podający, oficjele, kibice, portrety) ———
async function sekcja2112Osoby() {
  console.log("\n61. Łatka 2.1.12 — osoby na stadionie i w całej grze (skrót: scripts/osoby-stadion/tester.ts --szybko): ubiór z jednego źródła, komplet od stóp do głów, pogoda, napisy ról, LOD, tłum wszystkich klubów");
  const { spawnSync } = await import("node:child_process");
  const wyn = spawnSync("npx", ["tsx", "scripts/osoby-stadion/tester.ts", "--szybko"], { cwd: path.join(__dirname, "../.."), encoding: "utf8", timeout: 600000, maxBuffer: 1 << 24 });
  const out = `${wyn.stdout ?? ""}`, pods = out.split("\n").find((l) => l.startsWith("OSOBY")) ?? "brak podsumowania";
  const wykr = out.split("\n").filter((l) => /^ {2}✗/.test(l)).slice(0, 8);
  ok(wyn.status === 0, `osoby spoza drużyn bez braków — ${pods}${wyn.status === 0 ? "" : ":\n    " + (wykr.join("\n    ") || String(wyn.stderr ?? "").slice(-600))}`);
  ok(/postacOsoby\(/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /postacOsoby\(/.test(czytaj("src/ui/three/Konferencja3D.tsx")) && /postacOsoby\(/.test(czytaj("src/ui/three/LosowanieUefa3D.tsx")) && /postacOsoby\(/.test(czytaj("src/ui/three/stadion3d.ts")) && /postacOsoby\(/.test(czytaj("src/ui/menu/plenerMenu.ts")),
    "mecz, konferencja, losowanie UEFA, budowa stadionu i menu — osoby z jednego modułu (three/osoby3d → ui/ubiorOsob), ten sam w obu trybach");
}

async function sekcja2113Latka() {
  console.log("\n62. Łatka 2.1.13 — opaska na włosy (materiał na głowie, włosy spod opaski), napisy na kamizelkach, portrety ról, dres w szatni, pulpit, skład i dziennik w karierze zawodnika");
  const cisza = <W>(f: () => W): W => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  // ——— A1: opaska na włosy ———
  const KA = await import("../../src/ui/three/wlosy/karty"); const T3 = await import("../../src/ui/three/twarz3d");
  const AK = await import("../../src/engine/generatorKorkow/akcesoria"); const WO = await import("../../src/engine/wygladOsoby"); const TP = await import("../../src/ui/three/twarzParametry");
  const d = T3.daneGlowy(), g = { base: d.base, nBaza: d.nBaza, idx: d.idx, nSk: d.grupy[0][1] }, C = [0, 0.012, -0.072];
  const geom = (x: number, y: number, z: number) => { const q = [x - C[0], y - C[1], z - C[2]], r = Math.hypot(q[0], q[1], q[2]); return { r, el: Math.asin(q[1] / r), az: Math.atan2(q[0], q[2]) }; };
  const O = KA.OPASKA_GLOWY;
  for (const rodzaj of ["opaska", "frotka"] as const) {
    const so = KA.siatkaOpaskiGlowy(g, rodzaj, 1); let pod = 0, skok = 0; const nady: number[] = [];
    for (let i = 0; i < so.nV; i++) { const { r } = geom(so.base[i * 3], so.base[i * 3 + 1], so.base[i * 3 + 2]); const nad = r - so.skora[i]; nady.push(nad); if (nad < O.docisk - 1e-6) pod++; }
    nady.sort((a, b) => a - b); const p90 = nady[Math.floor(nady.length * 0.9)], mx = nady[nady.length - 1], odstaje = p90 > 0.011 || mx > 0.015 ? 1 : 0;
    const W = (so.uv.length / 2) / 7; // rzędy po obwodzie: sąsiednie wierzchołki bez skoków (bez „kolca”)
    for (let i = 0; i < so.nV - 1; i++) if ((i + 1) % W) { const a = geom(so.base[i * 3], so.base[i * 3 + 1], so.base[i * 3 + 2]).r, b = geom(so.base[i * 3 + 3], so.base[i * 3 + 4], so.base[i * 3 + 5]).r; if (Math.abs(a - b) > 0.006) skok++; }
    ok(so.nV > 400 && pod === 0 && odstaje === 0 && skok === 0, `A1 ${rodzaj}: pas materiału opina czaszkę (${so.nV} wierzch.; pod skórą ${pod}; nad skórą p90 ${(p90 * 1000).toFixed(1)} mm, maks. ${(mx * 1000).toFixed(1)} mm; skoki ${skok})`);
  }
  let zle = 0, razem = 0, wPasie = 0;
  for (const styl of ["dlugie", "kucyk", "afro", "zaczes", "dredy", "boki", "fale", "kreconeM"] as const) {
    const w = KA.kartyWlosow(g, styl, { maska: () => 1, ziarno: 0.37, lod: 1, opaska: true }), so = KA.siatkaOpaskiGlowy(g, "opaska", 1);
    let rIn = Infinity; for (let i = 0; i < so.nV; i++) rIn = Math.min(rIn, geom(so.base[i * 3], so.base[i * 3 + 1], so.base[i * 3 + 2]).r - so.skora[i]);
    for (let i = 0; i < w.nV; i++) { const p = geom(w.base[i * 3], w.base[i * 3 + 1], w.base[i * 3 + 2]); razem++;
      if (Math.abs(p.el - KA.srodekOpaski(p.az)) > O.pol * 0.7 || w.base[i * 3 + 1] < -0.12) continue; wPasie++;
      const pk = KA.dociskOpaski(g, [w.base[i * 3], w.base[i * 3 + 1], w.base[i * 3 + 2]]); if (Math.hypot(pk[0] - w.base[i * 3], pk[1] - w.base[i * 3 + 1], pk[2] - w.base[i * 3 + 2]) > 1e-6) zle++; }
    if (!(rIn >= O.docisk - 1e-6)) zle++;
  }
  ok(wPasie > 0 && zle === 0, `A1: żadna karta włosów nie przebija opaski (8 fryzur, ${razem} wierzch., w pasie ${wPasie} — wszystkie pod materiałem)`);
  const bez = KA.kartyWlosow(g, "dlugie", { maska: () => 1, ziarno: 0.37, lod: 1 }), z = KA.kartyWlosow(g, "dlugie", { maska: () => 1, ziarno: 0.37, lod: 1, opaska: true });
  ok(bez.nV === z.nV && bez.nV > 0, `A1: opaska nie zabiera włosów — wychodzą spod niej (te same karty: ${z.nV} wierzch.)`);
  // jedno źródło opaski: kreator (rodzaj + kolor) → portret, model w meczu, karta sprzętu
  let rozne = 0, zOpaska = 0;
  for (let i = 0; i < 1500; i++) { const dna = (i * 2654435761) >>> 0, ow = AK.opaskaWlosowOsoby(dna), p = TP.parametryTwarzy({ dna, seed: "o" + i, rola: "zawodnik" } as never), ak = AK.akcesoriaZawodnika({ id: "o" + i, dna }, { sezon: 0 } as never);
    if (ow) zOpaska++; if ((p.opaska > 0) !== !!ow || !!ak.opaskaWlosy !== !!ow || (ow && ak.opaskaWlosy!.kolor !== ow.kolor)) rozne++; }
  ok(rozne === 0 && zOpaska > 0, `A1: portret, akcesoria i model — ta sama opaska (1500 zawodników, z opaską ${zOpaska}, rozbieżności ${rozne})`);
  const dnaK = 0x2113abcd; WO.ustawWygladOsoby(dnaK, { wersja: 1, v: { opaskaWlosy: 1, opaskaWlosyKolor: 3, [WO.KLUCZ_WERSJI_SPRZETU]: WO.WERSJA_SPRZETU } });
  const owK = AK.opaskaWlosowOsoby(dnaK), pK = TP.parametryTwarzy({ dna: dnaK, seed: "kreator", rola: "zawodnik" } as never);
  ok(owK?.rodzaj === "frotka" && owK.kolor === WO.KOLORY_OPASKI_WLOSOW[2].kolor && pK.opaska === 1 && pK.rodzajOpaski === "frotka" && Math.abs(pK.kolorOpaski[0] - 0xc8 / 255) < 0.01,
    `A1: wybór z kreatora (frotka, ${WO.KOLORY_OPASKI_WLOSOW[2].nazwa}) → portret 3D i model (${owK?.rodzaj} ${owK?.kolor})`);
  WO.ustawWygladOsoby(dnaK, null);
  ok(/opaskaWlosowOsoby\(o\.dna[,)]/.test(czytaj("src/ui/three/sprzet3d.ts")) && /siatkaOpaskiModelu\(/.test(czytaj("src/ui/three/wyglad3d2110.ts")) && /siatkaOpaskiGlowy\(/.test(czytaj("src/ui/three/twarz3d.ts")) && /siatkaOpaskiGlowy\(/.test(czytaj("src/ui/three/wlosy/wlosyModelu.ts"))
    && /opaska: p\.opaska > 0/.test(czytaj("src/ui/three/twarz3d.ts")) && /id: "opaskaWlosyKolor"/.test(czytaj("src/ui/zawodnik/wygladSchemat.ts")),
    "A1: jedna siatka opaski (portret, „Twarz z bliska”, 360°, mecz) i kolor z kreatora — wspólny kreator obu karier");
  // ——— A2–A4 ———
  ok(/napisRoliPrzod/.test(czytaj("src/ui/three/pilkarzModel.ts")) && /napisRoliPrzod/.test(czytaj("scripts/osoby-stadion/tester.ts")), "A2: mniejszy napis z przodu kamizelek (pilkarzModel, test osoby-stadion F)");
  const UO = await import("../../src/ui/ubiorOsob");
  ok(UO.portretOsoby(UO.PORTRET_ROZMOWCY.agent.twarz, "agent1", UO.PORTRET_ROZMOWCY.agent.ubior as never).garnitur === true && UO.portretOsoby(UO.PORTRET_ROZMOWCY.skaut.twarz, "s1", UO.PORTRET_ROZMOWCY.skaut.ubior as never).garnitur !== true
    && /PORTRET_ROZMOWCY\[r\.rola\]/.test(czytaj("src/ui/Rozmowa.tsx")), "A3: portret rozmówcy wg roli (agent w garniturze, skaut nie) — jedna mapa PORTRET_ROZMOWCY");
  const US = await import("../../src/ui/ubiorSztabu3d"); const SK = await import("../../src/engine/generatorReklamStroju/sponsorzyKlubu");
  const sM0 = swiatMenedzera(), kM = sM0.kluby[sM0.mojKlub] ?? Object.values(sM0.kluby)[0];
  const umowa = (nazwa: string) => ({ ...sM0, mojKlub: kM.id, sponsorzy: [...(sM0.sponsorzy ?? []).filter((x) => x.typ !== "producent"), { nazwa, typ: "producent", sezonDo: sM0.sezon + 2, wartosc: 0 } as never] });
  const sA = umowa("Puma"), sB = umowa("Adidas"), um = true;
  const dr1 = US.dresZawodnikaKlubu(sA, kM, "z1"), m1 = SK.producentKlubu(sA, kM), dr2 = US.dresZawodnikaKlubu(sB, kM, "z1"), m2 = SK.producentKlubu(sB, kM);
  ok(!!um && dr1.odziez?.marka === m1 && dr2.odziez?.marka === m2 && m1 !== m2 && /dresZawodnikaKlubu\(/.test(czytaj("src/ui/three/Szatnia3D.tsx")),
    `A4: dres w szatni z kontraktu sprzętowego (${m1} → ${m2} po zmianie umowy) — jak ławka i rozgrzewka`);
  // ——— B6–B8: kariera zawodnika (senior i junior), wspólne komponenty z menedżerem ———
  const DP = await import("../../src/ui/danePulpitu"); const KZW = await import("../../src/engine/karieraZawodnika/wspolne"); const DZ = await import("../../src/engine/dziennik");
  for (const start of ["akademiaU17", "amator"] as const) {
    ustawZiarno(2113); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, start as never)[0];
    s = stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Testowy", dataUr: start === "amator" ? "05.05.2006" : "05.05.2011", pozS: "NAP", noga: "prawa", wzrost: 180, start: start as never, klubId: kl.klubId, numer: 9 });
    cisza(() => { for (let i = 0; i < 60 && !s.karieraZawodnika!.mecze.length; i++) dalejDzienZawodnika(s); for (let i = 0; i < 10; i++) dalejDzienZawodnika(s); });
    const dr = KZW.kzStan(s).druzyna, jun = dr !== "seniorzy" ? dr : undefined;
    const pu = DP.danePulpitu(s, jun as never), zid = mojZawodnik(s).id;
    ok(!!pu?.liga?.nazwa && pu.tabela.length > 0 && !!pu.najblizszy, `B6 ${start}: kafelki pulpitu (forma, najbliższy mecz, liga ${pu.liga?.nazwa}, tabela ${pu.tabela.length} drużyn)`);
    const ps = DP.podgladSkladu(s, "najblizszy", zid, jun as never), po = DP.podgladSkladu(s, "ostatni", zid, jun as never);
    ok(!!ps && ps.gracze.length > 0 && ps.gracze.length <= 11 && !!ps.formacja && (!po || po.gracze.length <= 11), `B7 ${start}: podgląd XI (${ps?.formacja}, ${ps?.gracze.length} graczy, ostatni: ${po?.gracze.length ?? "—"})`);
    const mo = DZ.momentyDziennika(s); const typy = new Set(mo.map((m: { typ: string }) => m.typ));
    ok(typy.has("mecz") && mo.length > 0, `B8 ${start}: dziennik zawodnika z meczami (${mo.length} wpisów; typy: ${[...typy].join(", ")})`);
  }
  const KZ = czytaj("src/ui/zawodnik/KarieraZawodnika.tsx");
  ok(/<KafelkiPulpitu s=\{s\}/.test(KZ) && /<KafelkiPulpitu s=\{s\} \/>/.test(czytaj("src/ui/Pulpit.tsx")) && /<PodgladSkladu /.test(KZ) && /<PanelDziennika s=\{s\}/.test(KZ) && /PanelDziennika|NaglowekDziennika/.test(czytaj("src/ui/Dziennik.tsx"))
    && /key: "sklad"/.test(czytaj("src/ui/ds/menuKariery.ts")),
    "B6–B8: te same komponenty w karierze menedżera i zawodnika (symulacja i gra na żywo — ten sam stan), tylko do odczytu, w nawigacji zawodnika");
}

async function sekcja2115OpaskaKapitana() {
  console.log("\n64. Łatka 2.1.15 — opaska kapitana 3D (bryła z grubością na lewym ramieniu, nie nadruk) we wszystkich scenach, kolor zawsze kontrastowy do rękawu");
  const RK = await import("../../src/engine/generatorNaszywek/rekawy"); const GU = await import("../../src/engine/generatorUbioru"); const ED = await import("../../src/engine/generatorBrandinguLig/edycje");
  const RJ = await import("../../src/engine/generatorKolnierzy/rejestr");
  // ——— kolor: WSZYSTKIE drużyny (seniorzy centralni i ZPN, rezerwy, juniorzy, kluby UEFA), stroje pola i bramkarza, każdy rodzaj opaski ———
  const rozg = [{ rodzaj: "uefa", fazaUefa: "liga", poziom: 0 }, { rodzaj: "uefa", fazaUefa: "eliminacje", poziom: 0 }, { rodzaj: "liga", poziom: 1 }, { rodzaj: "liga", poziom: 5 }, { rodzaj: "pucharPolski", poziom: 3 }];
  const typ = (k: { euro?: boolean; kategoria?: string; nazwa: string; poziom: number }) => k.euro ? "kluby UEFA" : k.kategoria ? `juniorzy ${k.kategoria}` : /\s(II|III|IV)(\s|$)/.test(k.nazwa) ? "rezerwy" : k.poziom <= 4 ? "seniorzy (szczebel centralny)" : "seniorzy (ZPN)";
  const grupy = new Map<string, { n: number; zle: string[] }>();
  for (const k of RJ.klubyKanonicznie()) {
    const kt = kity({ nazwa: k.nazwa } as never, k.kategoria as never), g = grupy.get(typ(k)) ?? { n: 0, zle: [] }; grupy.set(typ(k), g);
    for (const kit of [...kt.pole, ...kt.bramkarz]) for (const r of rozg) {
      const rek = GU.kolorRekawa({ koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.baza, getry: kit.baza, rekaw: (kit as { wyglad?: { rekawy?: { kolor?: string } } }).wyglad?.rekawy?.kolor });
      const op = RK.opaskaNaRekaw(ED.opaskaKapitana(r as never, { barwy: [kit.baza, kit.dodatek] }), rek); g.n++;
      if (op.kontrast < 3 || op.kolor.toLowerCase() === rek.toLowerCase()) g.zle.push(`${k.nazwa} ${kit.baza}/${kit.dodatek} → ${op.kolor} (${op.kontrast.toFixed(2)})`);
    }
  }
  // reprezentacje (wszystkie kraje z danych, każda kategoria wiekowa z kompletami) — opaska reprezentacji i kampanii UEFA
  const RZ = await import("../../src/engine/reprezentacjeZagraniczne"); const gR = { n: 0, zle: [] as string[] }; grupy.set("reprezentacje", gR);
  for (const kraj of await RZ.krajeZ()) { const r = await RZ.reprezentacjaZ(kraj); if (!r) continue;
    for (const kat of Object.keys(r.kategorie)) for (const kit of RZ.kompletyZ(r, kat as never)) for (const rr of [{ rodzaj: "reprezentacja", poziom: 0 }, ...rozg.slice(0, 2)]) {
      const kk = kit as unknown as { baza: string; dodatek: string; wzor?: string }; const rek = GU.kolorRekawa({ koszulka: kk.baza, dodatek: kk.dodatek, wzor: kk.wzor ?? "jednolity", spodenki: kk.baza, getry: kk.baza });
      const op = RK.opaskaNaRekaw(ED.opaskaKapitana(rr as never, { barwy: [kk.baza, kk.dodatek] }), rek); gR.n++;
      if (op.kontrast < 3 || op.kolor.toLowerCase() === rek.toLowerCase()) gR.zle.push(`${kraj} ${kat} ${kk.baza}/${kk.dodatek} → ${op.kolor}`);
    } }
  for (const [g, x] of [...grupy].sort()) ok(x.n > 0 && !x.zle.length, `opaska kapitana ≠ rękaw (kontrast ≥ 3:1) — ${g}: ${x.n} kombinacji (stroje pola i bramkarza × rodzaj opaski)${x.zle.length ? ` — ZŁE: ${x.zle.slice(0, 4).join("; ")}` : ""}`);
  { const op = RK.opaskaNaRekaw({ kolor: "#ffffff", napis: "C" }, "#ffffff"); ok(op.kolor !== "#ffffff" && op.kontrast >= 3, `biały strój i biała opaska z rozgrywek → ${op.kolor} (kontrast ${op.kontrast.toFixed(1)})`); }
  // ——— jedno źródło bryły: wyglad3d2110.opaskaKapitana3D (powłoka na rękawie z osi ramienia, ścianki brzegów, generator kontrastu) ———
  const W = czytaj("src/ui/three/wyglad3d2110.ts");
  ok(/export function opaskaKapitana3D\(/.test(W) && /opaskaNaRekaw\(o0, kolorRekawa\)/.test(W) && /oblozenieReki\(\[sm\], t0, t1, \[1\], GRUBOSC_OPASKI_KAPITANA, 0, os\)/.test(W) && /osRamieniaGornego\(sm\.skeleton\)/.test(W),
    "opaskaKapitana3D: lewe ramię, powłoka dociśnięta do rękawa (oś ramienia — prostopadle), kolor z generatora kontrastu");
  ok(/GRUBOSC_OPASKI_KAPITANA = 0\.00[2-4]/.test(W) && /ścianki brzegów/.test(W), "opaska ma grubość (2–4 mm) i widoczne brzegi (ścianki)");
  // ——— każda scena z postacią: bryła 3D, nadruk opaski wyłączony (malujRekawy opaska3d) ———
  const sceny: [string, boolean][] = [["src/ui/three/Mecz3D.tsx", true], ["src/ui/stroj360/scena360.ts", true], ["src/ui/obraz3d/postac.ts", true], ["src/ui/zdjecie/scena3d.ts", true], ["src/ui/three/CeremoniaMistrzostwa3D.tsx", false], ["src/ui/three/Trofea3D.tsx", false]];
  for (const [f, rek] of sceny) { const t = czytaj(f); ok(/opaskaKapitana3D\(/.test(t) && (!rek || (/malujRekawy\([^)]*opaska3d: true/.test(t) && !/malujRekawy\((?![^)]*opaska3d)[^)]*\)/.test(t))), `${f}: opaska kapitana 3D${rek ? " (bez nadruku na rękawie)" : ""}`); }
  const M = czytaj("src/ui/three/Mecz3D.tsx");
  ok(/const rekawKapitana = [^\n]*\n\s*opaskaKap3d\(sd, id, kap\);/.test(M) && /if \(id === kapitanSd\[sd\]\) opaskaKap3d\(sd, id, true, p\)/.test(M), "mecz: przekazanie opaski (zmiana, czerwona kartka, uraz) — bryła przechodzi z ramienia schodzącego na nowego kapitana");
}
async function sekcja2112KadraKlubuZawodnika() {
  console.log("\n65. Łatka 2.1.12 — kariera zawodnika: kadra klubu zawodnika prowadzona jak w każdym klubie AI (tygodniowe uzupełnianie)");
  const AS = czytaj("src/engine/aktualizacjaSwiata/index.ts"), SZ = czytaj("src/engine/sezon.ts");
  ok(/if \(!s\.karieraZawodnika && \(k\.id === s\.mojKlub/.test(AS), "kadraTygodniaAI: zespoły gracza pomijane tylko w karierze menedżera (w karierze zawodnika klub prowadzi trener AI)");
  ok(/if \(k\.id !== s\.mojKlub \|\| s\.karieraZawodnika\) kadraTygodniaAI\(/.test(SZ), "tydzien(): klub zawodnika dostaje tę samą tygodniową kontrolę kadry co klub AI");
  ok(/kadra klubu zawodnika prowadzona jak w klubie AI/.test(czytaj("scripts/kariera-zawodnika/test_starzenie.ts")), "test 20 sezonów (kariera-zawodnika/test_starzenie) pilnuje min. 16 zawodników w każdym sezonie [łańcuch]");
}

async function sekcja2116HistoriaHaliPlazy() {
  console.log("\n66. Łatka 2.1.14 — hala i plaża (tylko dodatek): historia i trofea — gablota, kariera w liczbach osobno dla futsalu i plaży, sezony");
  const FP = await import("../../src/engine/futsalPlaza");
  const u = (dysc: "futsal" | "plaza", druzyna: string, mecze: number, gole: number, miejsce?: number) => ({ dysc, druzyna, ligaKey: "x", ligaNazwa: "Liga", sezon: 2026, od: 0, mecze, gole, asysty: 2, zolte: 1, czerwone: 0, minuty: 0, oceny: mecze * 7, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 1, miejsce });
  const w: any = { historia: [u("futsal", "A", 10, 5, 1), u("plaza", "B", 6, 3, 4)], turnieje: [{ d: 1, nazwa: "Liga futsalu 2026/27", miejsce: 1, dysc: "futsal" }, { d: 2, nazwa: "Turniej plażowy 2026", miejsce: 3, dysc: "plaza" }, { d: 3, nazwa: "Inny", miejsce: 5, dysc: "plaza" }],
    kadry: [{ d: 1, data: "x", kadra: "Polska futsal", dysc: "futsal", rywal: "R", gole: 2, zagral: true }], futsal: { udzial: u("futsal", "C", 4, 1) }, plaza: { udzial: undefined } };
  const h = FP.historiaFP(w);
  ok(h.futsal.sezony === 2 && h.futsal.mecze === 14 && h.futsal.gole === 6 && h.futsal.druzyny === 2, "futsal w liczbach: zakończone sezony + trwający (2 sezony, 14 meczów, 6 goli, 2 drużyny)");
  ok(h.plaza.sezony === 1 && h.plaza.mecze === 6 && h.plaza.powolania === 0, "plaża liczona osobno (bez mieszania z futsalem)");
  ok(h.futsal.powolania === 1 && h.futsal.goleKadra === 2 && Math.abs(h.futsal.srOcena - 7) < 1e-9, "reprezentacja i średnia ocena z danych meczów");
  ok(h.gablota.length === 2 && h.tytuly === 1 && h.gablota[0].znak === "🥇" && h.gablota[1].znak === "🥉", "gablota: tylko miejsca 1–3 (medale), tytuły = miejsca 1");
  ok(h.sezony.length === 2 && /1\. miejsce/.test(h.sezony[0].wart), "sezony z miejscem końcowym");
  const P = czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx");
  ok(/\["historia", "Historia"\]/.test(P) && /historiaFP\(w\)/.test(P), "zakładka Historia w panelu Hala i plaża (jeden panel — kariera menedżera i zawodnika)");
  ok(/PanelHaliPlazy/.test(czytaj("src/ui/smaczki/PanelZycia.tsx")) && /PanelHaliPlazy/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "ten sam panel w obu trybach kariery (1:1)");
}

async function sekcja2120RezerwyPonadLige() {
  console.log("\n70. Łatka 2.1.17 — rezerwy: zawodnik kadry rezerw „klasy ponad ligę” przechodzi do kadry pierwszego zespołu (zasada klubu jak przy zejściach z góry)");
  const SR = await import("../../src/engine/rezerwyKlubu/silaRezerw");
  const RK = await import("../../src/engine/rezerwyKlubu/przepisy");
  const KL = await import("../../src/engine/kadryLimity/przepisy");
  const wynik = (s: any): string => {
    // ten sam przypadek w obu światach: pierwsza (wg nazwy) drużyna rezerw z porównaniem w lidze i miejscem w kadrze klubu-matki
    const k = (Object.values(s.kluby) as any[]).filter((x) => x.rezerwaDla && s.kluby[x.rezerwaDla] && SR.medianaLigi(s, x.poziom) != null && x.zawodnicy.length >= 14)
      .filter((x) => { const m = s.kluby[x.rezerwaDla]; const p = KL.przepisyKadry(s, m.poziom); return Math.min(p.limit, p.celAI) - m.zawodnicy.length >= 1; })
      .sort((a, b) => a.nazwa.localeCompare(b.nazwa))[0];
    if (!k) return "brak";
    const m = s.kluby[k.rezerwaDla]; const prog = SR.medianaLigi(s, k.poziom)! + RK.POLITYKA_KLUBU.progPonadLige;
    const kopiaK = [...k.zawodnicy], kopiaM = [...m.zawodnicy];
    const z = k.zawodnicy.map((id: string) => s.zawodnicy[id]).filter((x: any) => !x.macierzysty && x.wiek >= 16 && x.umiej <= prog).sort((a: any, b: any) => a.id.localeCompare(b.id))[0];
    const u0 = z.umiej, n0 = z.numer; z.umiej = prog + 5;
    const ponad = k.zawodnicy.filter((id: string) => s.zawodnicy[id].umiej > prog && !s.zawodnicy[id].macierzysty).length;
    const n = SR.awansujPonadLige(s, k);
    const r = `${k.nazwa}|${n}|${ponad}|${z.klubId === m.id}|${k.zawodnicy.some((id: string) => s.zawodnicy[id].umiej > prog && !s.zawodnicy[id].macierzysty)}`;
    // przywrócenie świata (kolejne sekcje)
    for (const id of [...kopiaK, ...kopiaM]) s.zawodnicy[id].klubId = kopiaK.includes(id) ? k.id : m.id;
    k.zawodnicy = kopiaK; m.zawodnicy = kopiaM; z.umiej = u0; z.numer = n0;
    return r;
  };
  const a = wynik(swiatMenedzera()), b = wynik(swiatZawodnika());
  const [, n, ponad, wGorze, zostal] = a.split("|");
  ok(a !== "brak" && Number(n) >= 1 && Number(n) <= Number(ponad) && wGorze === "true", `zawodnik rezerw ponad ligę (OVR > mediana samodzielnych + ${RK.POLITYKA_KLUBU.progPonadLige}) trafia do kadry klubu-matki (${a})`);
  ok(zostal === "false" || Number(n) < Number(ponad), "w kadrze rezerw nie zostaje nikt ponad ligę, chyba że klub-matka nie ma miejsca w kadrze");
  ok(a === b, `ten sam świat i ziarno → ta sama decyzja w świecie menedżera i zawodnika (${b})`);
  const T = czytaj("src/engine/rezerwyKlubu/silaRezerw.ts");
  ok(/awansujPonadLige\(s, k\); n \+= korygujRezerwe/.test(T) && /bezGracza/.test(T), "start świata i przełom sezonu (jedno miejsce: korygujSileRezerw) — zespoły klubu gracza bez zmian, w obu trybach kariery tak samo");
}

async function sekcja2119FauleFutsal() {
  console.log("\n69. Łatka 2.1.17 — hala (tylko dodatek): przepisy futsalu — faule akumulowane (od 6. faulu rzut z 10 m) i 4 sekundy przy wznowieniu wpływają na wynik");
  const FP = await import("../../src/engine/futsalPlaza");
  ok(FP.FAULE_FP.limitBezKary === 5, "przepisy FIFA: 5 fauli drużyny na połowę bez kary, od 6. rzut z drugiego punktu karnego (10 m)");
  const s = swiatMenedzera() as any;
  const mk = (dysc: string, silaB: number): any => ({ key: `fa-${dysc}-${silaB}`, kod: dysc === "futsal" ? "fEkstra" : "pEkstra", dysc, nazwa: "T", poziom: 1, sezon: 2026, druzyny: [{ nazwa: "A", miasto: "M", sila: 50 }, { nazwa: "B", miasto: "M", sila: silaB }], terminy: Array.from({ length: 3000 }, () => "2026-09-01"), terminarz: [], wyniki: [] });
  const L = mk("futsal", 50); let z10 = 0, zDod = 0, nZ = 0, zBez = 0, nB = 0;
  for (let k = 0; k < 3000; k++) { const m = FP.symulujMecz(s, L, k, 0, 1); if (m.z10m) { z10 += m.z10m[0] + m.z10m[1]; zDod += m.ga + m.gb; nZ++; } else { zBez += m.ga + m.gb; nB++; } }
  ok(z10 > 100, `futsal: rzuty z 10 m po faulach akumulowanych występują (${z10} w 3000 meczów)`);
  ok(zDod / nZ > zBez / nB, `futsal: mecze z rzutami z 10 m mają więcej goli (${(zDod / nZ).toFixed(2)} vs ${(zBez / nB).toFixed(2)})`);
  const P = mk("plaza", 50); let plazaZ10 = 0; for (let k = 0; k < 500; k++) if (FP.symulujMecz(s, P, k, 0, 1).z10m) plazaZ10++;
  ok(plazaZ10 === 0, "plaża: faule akumulowane nie dotyczą piłki plażowej (inne przepisy)");
  const Lt = czytaj("src/engine/futsalPlaza/liga.ts");
  ok(/losFP\(s, "faule"/.test(Lt) && /czterySekundy/.test(Lt), "osobny los fauli (podstawowe wyniki bez zmian) + przekroczenie 4 sekund = rzut pośredni dla rywala");
  ok(/symulujMecz\(s, L, k, a, b/.test(czytaj("src/engine/futsalPlaza/dzien.ts")), "jeden silnik dnia dla obu trybów kariery (1:1)");
}

async function sekcja74PrzepisyIfab() {
  console.log("\n74. Przepisy Gry IFAB w logice meczu (P1–P4): rzut sędziowski (8.2), procedura karnego z powtórką (14), rzuty wolne pośrednie (12.2/13), gol z wrzutu nieuznany (15/16) — mecz symulowany = mecz na żywo");
  const P = await import("../../src/engine/przepisyIfab");
  const { zagrajMecz, autoSklad } = await import("../../src/engine/mecz");
  const { rozpocznijMeczNaZywo, dograjDoKonca } = await import("../../src/engine/meczNaZywo");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  // A) tabela skutków Przepisu 14.2
  const sk = P.skutekNaruszenia;
  ok(sk("wbiegniecieAtak", "gol") === "powtorka" && sk("wbiegniecieAtak", "obrona") === "posredni" && sk("wbiegniecieObroncy", "gol") === "uznany" && sk("wbiegniecieObroncy", "pudlo") === "powtorka"
    && sk("bramkarzZLinii", "obrona") === "powtorka" && sk("bramkarzZLinii", "gol") === "uznany" && sk("bramkarzZLinii", "pudlo") === "bezSkutku" && sk("obieDruzyny", "gol") === "powtorka"
    && sk("podwojneDotkniecie", "gol") === "powtorka" && sk("podwojneDotkniecie", "pudlo") === "posredni" && sk("zwod", "gol") === "posredni", "Przepis 14.2: powtórka / gol uznany / rzut wolny pośredni — wg tego, kto naruszył i czy padł gol");
  // B) przebieg karnego: powtórki w określonych sytuacjach, kartki
  const kl = Array.from({ length: 20000 }, (_, i) => P.przebiegKarnego(`t74|${i}`, (["gol", "obrona", "pudlo"] as const)[i % 3], { pGol: 0.76, pObrona: 0.16, var: i % 2 === 0 }));
  const powt = kl.filter((p) => p.kopniecia.length > 1), posr = kl.filter((p) => p.koniec === "posredni");
  ok(powt.length > 0 && powt.every((p) => p.kopniecia.slice(0, -1).every((k) => k.skutek === "powtorka" && !!k.naruszenie)), `powtórka tylko po naruszeniu z tym skutkiem (${powt.length} z 20000 karnych, ${(powt.length / 200).toFixed(1)}%)`);
  ok(powt.some((p) => p.kopniecia[0].naruszenie === "bramkarzZLinii" && p.kopniecia[0].wynik === "obrona") && powt.some((p) => p.kopniecia[0].naruszenie === "wbiegniecieAtak" && p.kopniecia[0].wynik === "gol") && powt.some((p) => p.kopniecia[0].naruszenie === "podwojneDotkniecie"),
    "powtórka: bramkarz obronił po zejściu z linii, gol po wbiegnięciu partnera strzelca, przypadkowe podwójne dotknięcie");
  ok(posr.length > 0 && posr.every((p) => !p.gol) && kl.filter((p) => p.kopniecia.some((k) => k.naruszenie === "zwod")).every((p) => p.kartki.some((c) => c.kto === "strzelec") && !p.gol), `rzut wolny pośredni dla obrońców (${posr.length}) — bez gola; zwód = napomnienie strzelca`);
  ok(kl.every((p) => p.kopniecia.length <= 3) && kl.filter((p) => p.kopniecia.length === 1 && !p.kopniecia[0].naruszenie).length / kl.length > 0.92, `większość karnych bez ukaranych naruszeń (model konserwatywny: ${(100 * kl.filter((p) => p.kopniecia.some((k) => k.naruszenie)).length / kl.length).toFixed(1)}% z naruszeniem), najwyżej 2 powtórki`);
  const war = Array.from({ length: 600 }, (_, i) => P.przebiegKarnegoZWynikiem(`t74w|${i}`, i % 2 === 0, true));
  ok(war.every((p, i) => p.gol === (i % 2 === 0)), "mecz symulowany: przebieg losowany warunkowo — zgodny z wynikiem z planu goli (wynik meczu bez zmian)");
  // C) gol z wrzutu / rzutu od bramki do własnej / wolny pośredni wprost — nieuznany
  const znajdz = (kod: string) => { for (let i = 0; i < 4e6; i++) { const z = P.zdarzeniaMinuty(`t74z|${i}`); if (z?.kod === kod) return z; } return null; };
  const zw = znajdz("wrzutDoBramki"), zo = znajdz("wrzutDoWlasnej"), zb = znajdz("rzutOdBramkiDoWlasnej");
  const tx = (z: any) => P.tekstZdarzenia(z, { dla: "Gości", ryw: "Gospodarzy", zaw: "J. Kowalski", gk: "A. Nowak", gkDla: "Nowaka" });
  ok(!!zw && /NIEUZNANY/.test(tx(zw).komentarz) && /RZUT OD BRAMKI/.test(tx(zw).komentarz) && !!zo && /RZUT ROŻNY/.test(tx(zo).komentarz) && !!zb && P.rozneZdarzenia(zb) && /RZUT ROŻNY/.test(tx(zb).komentarz),
    "Przepisy 15/16: wrzut do bramki rywala → rzut od bramki, do własnej → rzut rożny; rzut od bramki do własnej → rzut rożny");
  const kodN = czytaj("src/engine/meczNaZywo.ts"), fnMin = kodN.slice(kodN.indexOf("function przepisyIfabMinuty"), kodN.indexOf("function rzutPoUrazieLive"));
  ok(fnMin.length > 100 && !/zapiszGol|m\.gd|m\.gg/.test(fnMin), "zdarzenia minut nie zmieniają wyniku (gol z wrzutu i wolny pośredni wprost do bramki nie są uznawane)");
  // D) oba silniki: te same zdarzenia minut tego samego meczu, te same rodzaje i podobne częstości
  const s = swiatMenedzera() as StanGry; const moj0 = s.mojKlub; s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0];
  const l = s.ligi[0]; const kol0 = s.kolejka; const N = 120;
  const reset = () => { for (const id of [...new Set(l.kluby.flatMap((k) => s.kluby[k].zawodnicy))]) { const z = s.zawodnicy[id]; z.kartki = 0; z.zawieszenie = 0; z.kontuzja = 0; z.kondycja = 100; delete (z as any).uraz; } };
  const kat = (o: string) => /^opatrywany|odliczania|ponad 8 s/.test(o) ? "2026" : /^rzut karny/.test(o) ? (/powtórka/.test(o) ? "karny-powtórka" : /pośredni/.test(o) ? "karny-pośredni" : "karny-inne") : /^rzut sędziowski po urazie/.test(o) ? "sędziowski-uraz" : /^rzut sędziowski/.test(o) ? "sędziowski" : /^rzut wolny pośredni/.test(o) ? "pośredni" : "wrzut/od bramki";
  const A: Record<string, number> = {}, B: Record<string, number> = {}; let zgodne = 0, wszystkie = 0;
  const kat26 = (o: string) => /^opatrywany/.test(o) ? "Law 5.3" : /odliczania/.test(o) ? "5 s" : /ponad 8 s/.test(o) ? "8 s" : null;
  const A26: Record<string, number> = {}, B26: Record<string, number> = {}; const powS = new Set<string>(), powL = new Set<string>();
  for (let i = 0; i < N; i++) {
    const d = l.kluby[i % l.kluby.length], g = l.kluby[(i + 1 + Math.floor(i / l.kluby.length)) % l.kluby.length]; if (d === g) continue;
    s.kolejka = 500 + i; reset();
    const w = cisza(() => zagrajMecz(s, { klubId: d, sklad: autoSklad(s, d, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, { klubId: g, sklad: autoSklad(s, g, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true));
    reset(); const m = cisza(() => rozpocznijMeczNaZywo(s, d, g, { tlo: true })); cisza(() => dograjDoKonca(s, m));
    const ws = (w.zdarzenia ?? []).filter((e) => e.typ === "przepis"), wl = m.przepisy ?? [];
    for (const e of ws) A[kat(e.opis)] = (A[kat(e.opis)] ?? 0) + 1; for (const e of wl) B[kat(e.opis)] = (B[kat(e.opis)] ?? 0) + 1;
    const minS = ws.filter((e) => ["sędziowski", "pośredni", "wrzut/od bramki"].includes(kat(e.opis)) && e.min <= 88).map((e) => `${e.min}|${e.klubId}|${kat(e.opis)}`);
    const minL = new Set(wl.map((e) => `${e.min}|${e.klubId}|${kat(e.opis)}`));
    wszystkie += minS.length; zgodne += minS.filter((x) => minL.has(x)).length;
    // P13–P14 (Law 5.3, 5 s, 8 s) i P8 (powody kartek): wpisy obu silników
    for (const e of ws) { const k = kat26(e.opis); if (k) A26[k] = (A26[k] ?? 0) + 1; } for (const e of wl) { const k = kat26(e.opis); if (k) B26[k] = (B26[k] ?? 0) + 1; }
    for (const e of w.zdarzenia ?? []) if ((e.typ === "zolta" || e.typ === "czerwona") && / — /.test(e.opis)) powS.add(e.opis.split(" — ").slice(1).join(" — "));
    for (const k of m.kartki) powL.add(k.opis);
  }
  s.kolejka = kol0; s.mojKlub = moj0;
  const op = (x: Record<string, number>) => Object.entries(x).map(([k, v]) => `${k} ${v}`).join(", ");
  ok(["sędziowski", "sędziowski-uraz", "pośredni"].every((k) => (A[k] ?? 0) > 0 && (B[k] ?? 0) > 0), `zdarzenia w obu ścieżkach (${N} meczów) — symulowany: ${op(A)}; na żywo: ${op(B)}`);
  ok(["sędziowski", "pośredni"].every((k) => (A[k] ?? 0) / Math.max(1, B[k] ?? 0) > 0.75 && (A[k] ?? 0) / Math.max(1, B[k] ?? 0) < 1.33), "częstości rzutu sędziowskiego i rzutów wolnych pośrednich takie same w obu silnikach (±25%)");
  ok(wszystkie > 50 && zgodne / wszystkie > 0.9, `ten sam mecz → te same zdarzenia minut w meczu symulowanym i na żywo (${zgodne}/${wszystkie})`);
  ok(/typ: "przepis"/.test(czytaj("src/engine/mecz.ts")) && /m\.przepisy \?\? \[\]\) zdarzenia\.push/.test(czytaj("src/engine/mecz.ts")) && /karnyLive\(s, m, moj,/.test(kodN) && /karnyLive\(s, m, atak, obr,/.test(kodN),
    "procedura karnego: karny AI i karny wykonywany przez gracza (ZG) w meczu na żywo, mecz symulowany i rozliczenie meczu na żywo — jeden moduł");
  const kodP = czytaj("src/engine/przepisyIfab/index.ts").replace(/\/\/.*$/gm, "");
  ok(!/Math\.random|karieraZawodnika|mojKlub/.test(kodP) && /Przepis 8\.2/.test(czytaj("src/engine/przepisyIfab/README.md")) && /IFAB/.test(czytaj("src/engine/przepisyIfab/README.md")), "moduł nie losuje Math.random i nie zna trybu; README: organ (IFAB) i przepisy");
  ok(/przepis: "ekierka"/.test(czytaj("src/ui/mecz/Relacja.tsx")), "relacja meczu (obie kariery) pokazuje wpisy przepisów");
  // E) P13–P14: Law 5.3, odliczanie 5 s i 8 s bramkarza — po prawdziwych sytuacjach, w obu silnikach, te same częstości
  const S = await import("../../src/engine/przepisyIfab/sytuacje");
  ok(Array.from({ length: 4000 }, (_, i) => S.opiekaPoFaulu(`t74o|${i}`, "zywo", { kartka: i % 2 === 0, bramkarz: false })).every((o, i) => !o || o.schodzi === (i % 2 !== 0))
    && Array.from({ length: 2000 }, (_, i) => S.opiekaPoFaulu(`t74b|${i}`, "sym", { kartka: false, bramkarz: true })).every((o) => !o || !o.schodzi), "Law 5.3: opatrywany schodzi na minutę; wyjątki — bramkarz i faul ukarany kartką");
  ok(Array.from({ length: 3000 }, (_, i) => S.odliczanie5s(`t74c|${i}`, "zywo", "wrzut", { prowadzi: false, min: 30 })).every((x) => !x) && Array.from({ length: 3000 }, (_, i) => S.odliczanie5s(`t74c|${i}`, "zywo", "wrzut", { prowadzi: true, min: 30 })).some((x) => x),
    "5 s: tylko drużyna grająca na czas (prowadzi albo końcówka) — nie losowo w dowolnej minucie");
  const t26 = (x: Record<string, number>) => (x["Law 5.3"] ?? 0) + (x["5 s"] ?? 0) + (x["8 s"] ?? 0);
  ok(["Law 5.3", "5 s"].every((k) => (A26[k] ?? 0) > 0 && (B26[k] ?? 0) > 0) && (A26["8 s"] ?? 0) + (B26["8 s"] ?? 0) > 0, `zdarzenia 2026/27 w obu silnikach (${N} meczów) — symulowany: ${op(A26)}; na żywo: ${op(B26)}`);
  ok(t26(A26) / Math.max(1, t26(B26)) > 0.7 && t26(A26) / Math.max(1, t26(B26)) < 1.43, `częstość zdarzeń 2026/27 ta sama w obu silnikach (±30%: ${t26(A26)} vs ${t26(B26)})`);
  ok(!/law53\|\$\{kl\}/.test(kodN) && !/u01Sprzetu\(`5s\|/.test(kodN) && !/Math\.random\(\) < 0\.0012/.test(kodN) && /opiekaPoFauluLive\(s, m, z, kartkaZaFaul/.test(kodN) && /ost\.zdarzenie === "aut" \|\| ost\.zdarzenie === "strzal"/.test(kodN) && /zdarzenie === "obrona"/.test(kodN),
    "mecz na żywo: Law 5.3 po faulu, 5 s po aucie / strzale obok, 8 s po obronie bramkarza (bez losowania co minutę)");
  // F) P8: pełna lista powodów kartek (Przepis 12) w obu silnikach
  const wymagane = ["dyskusje z sędzią", "gra na czas", "symulowanie", "niezachowanie odległości przy stałym fragmencie", "zagranie ręką przerywające obiecującą akcję", "wejście na boisko bez zgody sędziego"];
  ok(wymagane.every((x) => S.POWODY_ZOLTEJ.some((p) => p.tekst === x)) && S.POWOD_KOSZULKA && ["pozbawienie rywala realnej szansy na bramkę", "brutalny faul", "uderzenie rywala", "obraźliwe słowa lub gesty", "plucie na rywala"].every((x) => S.POWODY_CZERWONEJ.some((p) => p.tekst === x)), "lista powodów: napomnienia (niesportowe zachowanie, dyskusje, opóźnianie, odległość, wejście bez zgody, koszulka) i wykluczenia (DOGSO, poważny faul, gwałtowne zachowanie, obraźliwe słowa, plucie)");
  const wsp = [...powS].filter((x) => powL.has(x));
  ok(powS.size >= 8 && powL.size >= 8 && wsp.length >= 7, `powody kartek w obu silnikach (symulowany ${powS.size}, na żywo ${powL.size}, wspólne ${wsp.length})`);
  ok([1, 2, 3].every((k) => Array.from({ length: 300 }, (_, i) => S.powodCzerwonej(`t74r|${i}`, k as 1 | 2 | 3)).every((p) => p.kara === k && (k === 1 ? /szansy/.test(p.tekst) : k === 3 ? /brutaln|uderzenie/.test(p.tekst) : !/szansy|brutaln|uderzenie/.test(p.tekst)))),
    "powód czerwonej zgodny z wymiarem kary (rozliczenie meczu: szansa → 1 mecz, brutalny / uderzenie → 3+, pozostałe → 2)");
}

async function sekcja2118CzerwonaHaliPlazy() {
  console.log("\n68. Łatka 2.1.16 — hala i plaża (tylko dodatek): czerwona kartka = 2 minuty gry w osłabieniu wpływa na wynik (futsal i plaża)");
  const FP = await import("../../src/engine/futsalPlaza");
  ok(FP.CZERWONA_FP.minuty === 2 && FP.CZERWONA_FP.dlugosc.futsal === 40 && FP.CZERWONA_FP.dlugosc.plaza === 36, "przepisy: 2 minuty osłabienia, futsal 2×20 min, plaża 3×12 min");
  const s = swiatMenedzera() as any;
  for (const dysc of ["futsal", "plaza"] as const) {
    const L: any = { key: `cz-${dysc}`, kod: dysc === "futsal" ? "fEkstra" : "pEkstra", dysc, nazwa: "T", poziom: 1, sezon: 2026, druzyny: Array.from({ length: 2 }, (_, i) => ({ nazwa: `D${i}`, miasto: "M", sila: 50 })), terminy: Array.from({ length: 3000 }, () => "2026-09-01"), terminarz: [], wyniki: [] };
    let zCz = 0, roznCz = 0, bez = 0, roznBez = 0, remisPlaza = 0;
    for (let k = 0; k < 3000; k++) { const m = FP.symulujMecz(s, L, k, 0, 1); const d = m.ga - m.gb;
      if (dysc === "plaza" && d === 0) remisPlaza++;
      if (m.czerw) { const [ca, cb] = m.czerw; if (ca && !cb) { zCz++; roznCz += d; } } else { bez++; roznBez += d; } }
    ok(zCz > 50, `${dysc}: czerwone kartki występują w symulacji (${zCz} meczów z czerwoną dla gospodarzy na 3000)`);
    ok(roznCz / zCz < roznBez / bez, `${dysc}: osłabienie po czerwonej obniża bilans bramek (${(roznCz / zCz).toFixed(2)} vs ${(roznBez / bez).toFixed(2)} bez kartki)`);
    if (dysc === "plaza") ok(remisPlaza === 0, "plaża: nadal brak remisów (dogrywka i karne) także po kartkach");
  }
  const L = czytaj("src/engine/futsalPlaza/liga.ts");
  ok(/losFP\(s, "czerwona"/.test(L) && /Math\.min\(1, ex\)/.test(L), "osobny los kartek (podstawowe wyniki bez zmian) + futsal: stracony gol kończy osłabienie");
  ok(/symulujMecz\(s, L, k, a, b/.test(czytaj("src/engine/futsalPlaza/dzien.ts")), "jeden silnik dnia dla obu trybów kariery (1:1)");
}

async function sekcja2117NagrodyHaliPlazy() {
  console.log("\n67. Łatka 2.1.15 — hala i plaża (tylko dodatek): nagrody indywidualne po sezonie — król strzelców, najlepszy zawodnik rozgrywek, drużyna sezonu");
  const FP = await import("../../src/engine/futsalPlaza");
  const mecze = (n: number, gole: number) => Array.from({ length: n }, () => [{ a: 0, b: 1, ga: gole, gb: 0, data: "x" }]);
  const L: any = { key: "k", kod: "fEkstra", dysc: "futsal", nazwa: "Futsal Ekstraklasa", poziom: 1, sezon: 2026, druzyny: Array.from({ length: 10 }, (_, i) => ({ nazwa: `D${i}`, miasto: "M", sila: 50 })), terminy: [], terminarz: Array.from({ length: 18 }, () => [[0, 1]]), wyniki: mecze(18, 5) };
  const u = (m: number, g: number, sr: number, mvp: number) => ({ dysc: "futsal", druzyna: "D9", ligaKey: "k", ligaNazwa: "Futsal Ekstraklasa", sezon: 2026, od: 0, mecze: m, gole: g, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: m * sr, opuszczone: 0, zwrot: 0, zarobek: 0, mvp }) as any;
  const krol = FP.krolRywaliFP(L, 0.4); // 90 goli / 10 drużyn × 0,4 = 4 (model)
  ok(krol === 4, `najlepszy strzelec reszty ligi (model): gole ligi / drużyny × udział lidera = ${krol}`);
  ok(FP.nagrodySezonuFP(L, u(8, 30, 9, 8), 1, "2026/27", 0.4).length === 0, "mniej niż połowa meczów (8 z 18) — bez nagród");
  const n1 = FP.nagrodySezonuFP(L, u(12, 6, 8.2, 4), 1, "2026/27", 0.4).map((x) => x.nazwa);
  ok(n1.includes("Król strzelców") && n1.includes("Najlepszy zawodnik rozgrywek") && n1.includes("Drużyna sezonu"), `komplet nagród przy wybitnym sezonie: ${n1.join(", ")}`);
  const n2 = FP.nagrodySezonuFP(L, u(12, 2, 7.1, 1), 1, "2026/27", 0.4).map((x) => x.nazwa);
  ok(n2.length === 1 && /^Najlepszy zawodnik drużyny D9$/.test(n2[0]), `dobry sezon bez korony: ${n2.join(", ")}`);
  ok(FP.nagrodySezonuFP(L, u(12, 1, 6.4, 0), 1, "2026/27", 0.4).length === 0, "przeciętny sezon — bez nagród");
  const h = FP.historiaFP({ historia: [], turnieje: [], kadry: [], futsal: { udzial: undefined }, plaza: { udzial: undefined }, nagrody: [{ d: 1, nazwa: "Król strzelców", dysc: "futsal", sezon: "2026/27", liga: "Futsal Ekstraklasa", wart: "6 goli" }] } as any);
  ok(h.nagrody.length === 1 && h.futsal.nagrody === 1 && h.plaza.nagrody === 0, "nagrody w gablocie Historii, liczone osobno dla futsalu i plaży");
  const D = czytaj("src/engine/futsalPlaza/dzien.ts"), P = czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx");
  ok(/nagrodySezonuFP\(L, g\.u/.test(D) && /"nagroda"/.test(D), "nagrody przyznawane w jednym silniku dnia (oba tryby) + wpis w raporcie dnia");
  ok(/Nagrody indywidualne/.test(P) && /PanelHaliPlazy/.test(czytaj("src/ui/smaczki/PanelZycia.tsx")) && /PanelHaliPlazy/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "sekcja Nagrody w tym samym panelu w obu trybach kariery (1:1)");
}

async function sekcjaK1DuetKomentatorow() {
  console.log("\n73. K1–K2 — duet komentatorów (sprawozdawca + ekspert) na KAŻDYM meczu; stałe DNA osób; bez prawdziwych komentatorów; profile transmisji i szczebel wg struktury województwa; 4 kariery 1:1");
  const D = await import("../../src/ui/komentarz3d/duet");
  const { wojKlubu } = await import("../../src/engine/regiony");
  const m = swiatMenedzera() as StanGry, z = swiatZawodnika() as StanGry;
  // ten sam przydział dla każdego klubu u siebie: liga i puchar (mecz symulowany i grany wołają tę samą funkcję, bez trybu)
  // K2: szczebel z nazwy ligi gospodarza (struktura województwa), profil transmisji; puchar centralny i wojewódzki
  const ligaKlubu = (s: StanGry, id: string) => s.ligi.find((l) => l.kluby.includes(id))?.nazwa;
  const duety = (s: StanGry) => Object.values(s.kluby).filter((k) => k.poziom > 0).flatMap((k) => (["STS Puchar Polski — 1/32 finału", "Puchar Polski (ZPN) — Runda wstępna", undefined] as const).map((p) =>
    D.duetMeczu({ dom: k.id, gosc: "rywal", poziom: k.poziom, liga: ligaKlubu(s, k.id), rezerwy: !!k.rezerwaDla, ...D.rodzajZMeczu({ dom: k.id, gosc: "rywal", puchar: p }), woj: wojKlubu(k) })));
  const dm = duety(m), dz = duety(z);
  ok(dm.length > 100 && dm.every((d) => !!d.sprawozdawca && !!d.ekspert && d.sprawozdawca.dna !== d.ekspert.dna), `każdy mecz świata ma 2 komentatorów (${dm.length} przydziałów, liga i puchar)`);
  ok(JSON.stringify(dm) === JSON.stringify(dz), "menedżer i zawodnik (ten sam świat): identyczne duety, osoby, cechy, głosy i profile transmisji");
  const ligowe = dm.filter((d) => d.rozgrywki === "liga");
  ok(ligowe.every((d, i) => { const k = Object.values(m.kluby).filter((x) => x.poziom > 0)[i]; return d.grupa === D.grupaSzczebla(D.szczebelLigi(ligaKlubu(m, k.id), k.poziom)); }), "K2: grupa komentatorów każdego klubu ze szczebla jego ligi (nazwa z danych, nie numer poziomu)");
  ok(m.ligi.every((l) => ["zawodowi", "regionalni", "lokalni"].includes(D.grupaMeczu({ poziom: l.poziom, liga: l.nazwa }))) && m.ligi.some((l) => /okręgow/i.test(l.nazwa) && D.grupaMeczu({ poziom: l.poziom, liga: l.nazwa }) === "regionalni"), "K2: każda liga świata ma grupę; okręgówka regionalnie bez względu na numer poziomu");
  ok(dm.filter((d) => d.rozgrywki === "puchar").every((d) => d.profil.id === "pucharKrajowy" || d.profil.id === "pucharWojewodzki") && dm.every((d) => !!D.PROFILE[d.profil.id]), "K2: każdy mecz ma profil transmisji (liga, STS PP, wojewódzki PP)");
  ok(dm.every((d) => !D.czyPrawdziwaOsobaMediow(d.sprawozdawca.imie, d.sprawozdawca.nazwisko) && !D.czyPrawdziwaOsobaMediow(d.ekspert.imie, d.ekspert.nazwisko)), "żaden komentator nie nosi nazwiska prawdziwego komentatora, dziennikarza ani osoby z danych gry");
  const s2 = { ...m, kolejka: (m.kolejka ?? 0) + 7, sezon: m.sezon + 1 } as StanGry;
  ok(JSON.stringify(duety(s2)) === JSON.stringify(dm), "DNA stałe między dniami i sezonami (klucz duetu bez daty, kolejki i sezonu)");
  const pliki = ["src/ui/komentarz3d/duet/przydzial.ts", "src/ui/komentarz3d/duet/osoby.ts", "src/ui/komentarz3d/duet/prawdziwi.ts", "src/ui/komentarz3d/duet/profile.ts", "src/ui/komentarz3d/duet/szczebel.ts", "src/ui/komentarz3d/komentator.ts", "src/ui/komentarz3d/NapisyKomentarza.tsx"];
  ok(pliki.every((f) => !/karieraZawodnika|mojKlub|Math\.random/.test(czytaj(f))), "kod duetu nie rozróżnia trybu kariery i nie losuje (deterministyczny)");
  const os = grafOsiagalnych();
  ok(["src/ui/komentarz3d/NapisyKomentarza.tsx", "src/ui/komentarz3d/duet/przydzial.ts"].every((f) => os.has(path.join(GRA, f))), "duet osiągalny z kariery zawodnika (ten sam Mecz3D i napisy co u menedżera)");
  ok(/duetMeczu\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")) && /this\.duet = k\.duet \?\? duetMeczu/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "mecz grany: napisy przydzielają duet, komentator bez duetu i tak tworzy 2 osoby (nigdy sam spiker)");
}

async function sekcja2114UmowaButow() {
  console.log("\n63. Łatka 2.1.14 — jedna osobista umowa na buty (skarpety antypoślizgowe, frotki, opaska na włosy w marce butów) i bandaże na rękach (bez marki, kolor termo)");
  const GK = await import("../../src/engine/generatorKorkow"); const AK = await import("../../src/engine/generatorKorkow/akcesoria"); const WO = await import("../../src/engine/wygladOsoby");
  const GU = await import("../../src/engine/generatorUbioru"); const SE = await import("../../src/engine/generatorUbioru/sedzia"); const GT = await import("../../src/engine/kompletMeczowy/getry");
  const RJ = await import("../../src/engine/generatorKolnierzy/rejestr"); const U3 = await import("../../src/ui/ubior3d"); const SK = await import("../../src/engine/generatorReklamStroju/sponsorzyKlubu");
  const RZ = await import("../../src/engine/reprezentacjeZagraniczne"); const TP = await import("../../src/ui/three/twarzParametry");
  const zW = (dna: number, v: Record<string, number> | null) => WO.ustawWygladOsoby(dna, v ? { wersja: 1, v: { ...v, [WO.KLUCZ_WERSJI_SPRZETU]: WO.WERSJA_SPRZETU } } : null);
  type Os = { id: string; dna: number; wiek: number; bramkarz: boolean; poziom: number };
  // ——— próbka ze WSZYSTKICH grup: seniorzy (szczebel centralny i ZPN), rezerwy, juniorzy U-19/U-17/U-15, bramkarze, kluby UEFA,
  //     reprezentacje, kluby fikcyjne (wylosowane przy nowej grze) i własny klub gracza (kadra + akademia) ———
  const m = swiatMenedzera(), moj = m.kluby[m.mojKlub] ?? Object.values(m.kluby).find((k) => (k.zawodnicy ?? []).length > 15)!; // menedżer bez klubu — klub, który obejmie
  const grupy: Record<string, { os: Os; st: import("../../src/engine/generatorUbioru").StrojUbioru }[]> = {};
  const dodaj = (g: string, os: Os, st: import("../../src/engine/generatorUbioru").StrojUbioru) => (grupy[g] ??= []).push({ os, st });
  const stKlubu = (nazwa: string, poziom: number, kat?: string, br = false) => { const kt = kity({ nazwa } as never, kat as never); const k = (br ? kt.bramkarz : kt.pole)[0]; return { ...U3.strojUbioru(k), producent: SK.producentKlubu(null, { id: nazwa, nazwa, poziom } as never) }; };
  const kan = RJ.klubyKanonicznie(); const typ = (k: (typeof kan)[number]) => k.euro ? "kluby UEFA" : k.kategoria ? `juniorzy ${k.kategoria}` : /\s(II|III|IV)(\s|$)/.test(k.nazwa) ? "rezerwy" : k.poziom <= 4 ? "seniorzy (szczebel centralny)" : "seniorzy (ZPN)";
  const wziete: Record<string, number> = {};
  kan.forEach((k, i) => { const g = typ(k); if ((wziete[g] = (wziete[g] ?? 0) + 1) > 6) return; const wiek = k.kategoria === "U15" ? 14 : k.kategoria === "U17" ? 16 : k.kategoria === "U19" ? 18 : 22 + (i % 12);
    for (let j = 0; j < 4; j++) { const br = j === 3; dodaj(br ? "bramkarze" : g, { id: `p63:${i}:${j}`, dna: (i * 7919 + j * 104729 + 63) >>> 0, wiek, bramkarz: br, poziom: k.euro ? 1 : k.poziom }, stKlubu(k.nazwa, k.poziom, k.kategoria, br)); } });
  for (const kraj of (await RZ.krajeZ()).slice(0, 6)) { const r = await RZ.reprezentacjaZ(kraj); const pole = r ? RZ.kompletyZ(r, "A" as never) : []; if (!pole.length) continue;
    const st = { ...U3.strojUbioru({ ...pole[0], wzor: "jednolity" } as never), producent: undefined };
    for (let j = 0; j < 4; j++) dodaj("reprezentacje", { id: `kadra63:${kraj}:${j}`, dna: (kraj.length * 2654435761 + j * 40503) >>> 0, wiek: 21 + j * 3, bramkarz: j === 3, poziom: 0 }, st); }
  for (const zid of (moj.zawodnicy ?? []).slice(0, 18)) { const z = m.zawodnicy[zid]; if (z) dodaj(z.poz === "BR" ? "bramkarze" : "własny klub", { id: z.id, dna: z.dna!, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: moj.poziom }, stKlubu(moj.nazwa, moj.poziom, undefined, z.poz === "BR")); }
  for (const zid of (moj.juniorzy ?? []).slice(0, 10)) { const z = m.zawodnicy[zid]; if (z) dodaj("własny klub (akademia)", { id: z.id, dna: z.dna!, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: moj.poziom }, stKlubu(moj.nazwa, moj.poziom)); }
  const znane = new Set(kan.map((k) => k.nazwa));
  { // klub fikcyjny — założony przez gracza (stworzWlasnyKlub: nazwa, herb, stroje i kadra wygenerowane, spoza rejestru)
    ustawZiarno(6363); const a = nowaGra("Trener Umowy", SCIEZKI.find((x) => x.id === SCIEZKA)!); const L = a.ligi[a.ligi.length - 1];
    const o: OpcjeKlubu = { nazwa: "KS Umowa Butów", skrot: "UMB", miasto: "Wieliczka", rokZalozenia: 2026, barwy: ["#1d428a", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni",
      zastepujeId: L.kluby[0], dolacz: trybDolaczenia(a, a.ligi.indexOf(L)) === "dopisanie", herbProjekt: { kolo: true, wzor: "pas", mono: "U" }, tozsamosc: { przydomek: "Umowni" }, akademia: 2, murawa: "naturalna", oswietlenie: true };
    ustawZiarno(6364); const kid = stworzWlasnyKlub(a, o), kf = a.kluby[kid]; const stF = (br: boolean) => { const kt = kity(kf); return { ...U3.strojUbioru((br ? kt.bramkarz : kt.pole)[0]), producent: SK.producentKlubu(a, kf) }; };
    for (const zid of [...(kf.zawodnicy ?? []), ...(kf.juniorzy ?? [])]) { const z = a.zawodnicy[zid]; if (z) dodaj(z.wiek <= 19 ? "klub fikcyjny gracza (juniorzy)" : "klub fikcyjny gracza", { id: z.id, dna: z.dna!, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: kf.poziom }, stF(z.poz === "BR")); }
  }
  for (const k of Object.values(m.kluby).filter((k) => k.id !== moj.id && !znane.has(k.nazwa)).slice(0, 6)) for (const zid of (k.zawodnicy ?? []).slice(0, 4)) { const z = m.zawodnicy[zid]; if (z) dodaj("kluby fikcyjne", { id: z.id, dna: z.dna!, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k.poziom }, stKlubu(k.nazwa, k.poziom, undefined, z.poz === "BR")); }
  for (const k of Object.values(m.kluby).filter((k) => k.id !== moj.id && znane.has(k.nazwa)).slice(0, 4)) for (const zid of (k.zawodnicy ?? []).slice(0, 4)) { const z = m.zawodnicy[zid]; if (z) dodaj("seniorzy (świat gry)", { id: z.id, dna: z.dna!, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k.poziom }, stKlubu(k.nazwa, k.poziom, undefined, z.poz === "BR")); }
  // ——— A9: marka skarpet / frotek / opaski = marka butów (z umowy osobistej, nie marki klubu); skarpety zawsze; jedno źródło ———
  let razem = 0, innaNizKlub = 0; const zle: string[] = [];
  for (const [g, lista] of Object.entries(grupy)) {
    let zleG = 0;
    for (const [n, { os, st }] of lista.entries()) {
      zW(os.dna, { opaskaReka: [2, 3, 4][n % 3], opaskaRekaKolor: 1 + (n % 5), opaskaWlosy: 1 + (n % 2), skarpetyKolor: n % 4 });
      try {
        for (const temp of [22, 3]) {
          const w = { temp, organizator: os.poziom <= 1 ? "UEFA" : "PZPN", poziom: os.poziom } as never;
          const ub = GU.ubiorZawodnika(os, w, st, os.bramkarz ? "bramkarz" : "pole"); razem++;
          const mb = ub.nogi?.buty.marka, mu = GK.markaUmowyButow(os, os.poziom), ak = AK.akcesoriaZawodnika(os, { sezon: 0 } as never), um = GT.umowaButowOsoby(os);
          const fr = ak.opaskaNadgarstek, ow = ak.opaskaWlosy, op3 = U3.opcjeModeluUbioru(ub);
          const blad = !mb ? "brak butów" : ub.skarpety.marka !== mb ? `skarpety ${ub.skarpety.marka} ≠ buty ${mb}` : mu !== mb ? `umowa ${mu} ≠ buty ${mb}` : um.marka !== mb ? `karta ${um.marka} ≠ buty ${mb}`
            : !fr || fr.rodzaj === "tasma" || fr.marka !== mb ? `frotka ${fr?.marka ?? "—"} ≠ buty ${mb}` : !ow || ow.marka !== mb ? `opaska ${ow?.marka ?? "—"} ≠ buty ${mb}`
            : ub.skarpety.styl !== "ciete" ? "brak skarpet antypoślizgowych" : op3.skarpetyMarka !== mb ? `model 3D: skarpety ${op3.skarpetyMarka}` : "";
          if (blad) { zleG++; if (zle.length < 12) zle.push(`${g} ${os.id}: ${blad}`); }
          if (mb && st.producent && mb !== st.producent) innaNizKlub++;
        }
      } finally { zW(os.dna, null); }
    }
    ok(zleG === 0 && lista.length > 0, `A9 ${g}: ${lista.length} osób × 2 pogody — skarpety antypoślizgowe (zawsze), frotki i opaska na włosy w marce butów z umowy osobistej; karta i model 3D — ta sama marka`);
  }
  ok(zle.length === 0 && Object.keys(grupy).length >= 13, `A9: wszystkie grupy (${Object.keys(grupy).join(", ")}) — ${razem} ubiorów bez rozbieżności${zle.length ? ": " + zle.join("; ") : ""}`);
  ok(innaNizKlub > 0, `A9: marka butów nie musi być marką producenta strojów klubu (${innaNizKlub} ubiorów w innej marce niż klub — tam marka klubu zostaje na koszulce, spodenkach, getrach, termo, lajkrach, dresach)`);
  // zmiana butów = zmiana marki wszystkich elementów umowy (kreator: „Ulubiona marka korków”)
  { const os = grupy["seniorzy (ZPN)"][0].os; let zgodne = 0; const marki = new Set<string>();
    for (const k of [1, 2, 3, 7]) { zW(os.dna, { korki: k, opaskaReka: 3, opaskaWlosy: 2 }); try { const mb = GK.butyKompletu(os, { sezon: 0 } as never, os.poziom).marka, ak = AK.akcesoriaZawodnika(os, { sezon: 0 } as never), ub = GU.ubiorZawodnika(os, { temp: 15, organizator: "PZPN", poziom: os.poziom } as never, grupy["seniorzy (ZPN)"][0].st, "pole");
      marki.add(mb); if (ak.opaskaNadgarstek?.marka === mb && ak.opaskaWlosy?.marka === mb && ub.skarpety.marka === mb && GT.umowaButowOsoby(os).marka === mb) zgodne++; } finally { zW(os.dna, null); } }
    ok(zgodne === 4 && marki.size === 4, `A9: zmiana butów w kreatorze zmienia markę skarpet, frotek, opaski i karty (${[...marki].join(" → ")}; zgodnych ${zgodne}/4)`); }
  // skarpety: w kreatorze tylko kolor (bez „tak/nie”), frotki brak/lewa/prawa/obie + kolor, opaska — kolor
  const S = await import("../../src/ui/zawodnik/wygladSchemat");
  ok(S.POLE.skarpetyKolor?.opcje?.join("|") === "z nawyku|w kolorze getrów|białe|czarne" && !S.POLA_WYGLADU.some((p) => /skarpet/i.test(p.id) && p.opcje?.some((o) => /^(brak|nie|bez)/i.test(o)))
    && S.POLE.opaskaReka?.opcje?.join("|") === "z nawyku|brak|lewy nadgarstek|oba nadgarstki|prawy nadgarstek" && !!S.POLE.opaskaRekaKolor && !!S.POLE.opaskaWlosyKolor
    && ["opaskaReka", "opaskaRekaKolor", "skarpetyKolor", "opaskaWlosy", "opaskaWlosyKolor"].every((k) => S.POLE[k]?.sek === "Umowa na buty"), "A9: kreator — skarpety: tylko kolor (zawsze noszone); frotki: brak/lewa/prawa/obie + kolor; opaska: kolor — sekcja „Umowa na buty”");
  // portret (zna tylko DNA) — logo opaski tej samej marki co model i karta
  { GK.zarejestrujOsobySprzetu(m as never); let n = 0, zg = 0;
    for (const zid of (moj.zawodnicy ?? []).slice(0, 12)) { const z = m.zawodnicy[zid]; if (!z?.dna) continue; zW(z.dna, { opaskaWlosy: 2 }); try { n++; const p = TP.parametryTwarzy({ dna: z.dna, seed: z.id, rola: "zawodnik" } as never) as { markaOpaski?: string | null };
      if (p.markaOpaski && p.markaOpaski === GT.umowaButowOsoby({ id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: moj.poziom }).marka) zg++; } finally { zW(z.dna, null); } }
    ok(n > 0 && zg === n, `A9: portret 3D (opaska na włosy) — logo marki butów jak na karcie i w meczu (${zg}/${n})`); }
  // sędziowie: skarpety w marce własnych butów, bez bandaży i frotek z umowy zawodnika
  { let n = 0, zg = 0; const st = { koszulka: "#111111", dodatek: "#f4f4f4", spodenki: "#111111", getry: "#111111", producent: "Kolegium" } as never;
    for (let j = 0; j < 24; j++) { const o = { id: `sedz63:${j}`, dna: (j * 2654435761 + 7) >>> 0, wiek: 28 + (j % 15) }; const ub = SE.ubiorSedziego(o, { temp: [22, 3][j % 2], organizator: "PZPN", poziom: 1 + (j % 9) } as never, st, o); n++;
      if (ub.nogi && ub.skarpety.marka === ub.nogi.buty.marka && ub.bandaz === null) zg++; }
    ok(zg === n, `A9: sędziowie — skarpety w marce ICH butów (ubiorSedziego), bez bandaży (${zg}/${n})`); }
  // ——— A10: bandaże — bez marki, kolor termo (kolor główny koszulki), warianty i strony, bramkarz pod rękawicą ———
  { let n = 0, zlb = 0; const war = new Set<string>();
    for (const [g, lista] of Object.entries(grupy)) for (const [i, { os, st }] of lista.slice(0, 6).entries()) {
      zW(os.dna, { bandaz: 2 + (i % 2), bandazStrona: 1 + (i % 3), rekaw: 1 });
      try { const ub = GU.ubiorZawodnika(os, { temp: 18, organizator: "PZPN", poziom: os.poziom } as never, st, os.bramkarz ? "bramkarz" : "pole"); n++; const b = ub.bandaz, a = AK.bandazOsoby(os);
        if (!b || b.marka !== null || b.kolor.toLowerCase() !== GU.kolorBielizny(st).termo.toLowerCase() || b.kolor.toLowerCase() !== st.koszulka.toLowerCase() || !a || a.wariant !== b.wariant || a.strona !== b.strona) { zlb++; if (zlb < 4) console.log(`   ${g} ${os.id}: ${JSON.stringify(b)}`); }
        else war.add(`${b.wariant}/${b.strona}`);
      } finally { zW(os.dna, null); } }
    ok(zlb === 0 && war.size >= 3, `A10: bandaż w każdej grupie — bez marki, kolor termo = kolor główny koszulki (${n} ubiorów; warianty/strony: ${[...war].sort().join(", ")})`); }
  { const z1 = AK.zakresBandaza({ wariant: "dlon", strona: "obie" }, { rekawiczki: true }), z2 = AK.zakresBandaza({ wariant: "dlon", strona: "obie" }, { dlugiRekaw: true }), z3 = AK.zakresBandaza({ wariant: "przedramie", strona: "lewa" }, {}), z4 = AK.zakresBandaza({ wariant: "dlon", strona: "lewa" }, { dlugiRekaw: true, rekawiczki: true });
    ok(z1?.reka === "nadgarstek" && !z1.dlon && z2?.reka === null && z2.dlon && z3?.reka === "polowa" && z3.dlon && z4 === null, "A10: bramkarz — rękawica zachodzi na bandaż (widać pas na nadgarstku, dłoń pod rękawicą); długi rękaw zakrywa część na przedramieniu"); }
  { let n = 0, ile = 0; const roz = new Set<string>(); for (let i = 0; i < 4000; i++) { const dna = (i * 2654435761 + 11) >>> 0, a = AK.bandazOsoby({ id: "x" + i, dna }), b = AK.bandazOsoby({ id: "inna-scena-" + i, dna }); n++; if (JSON.stringify(a) !== JSON.stringify(b)) ile++; if (a) roz.add(a.wariant); }
    const zN = [...Array(4000).keys()].filter((i) => AK.bandazOsoby({ id: "x" + i, dna: (i * 2654435761 + 11) >>> 0 })).length;
    ok(ile === 0 && roz.size === 2 && zN > 200 && zN < 800, `A10: nawyk z DNA — deterministyczny, ten sam w każdej scenie (id sceny bez znaczenia; ${n} osób, z bandażem ${zN}, warianty ${[...roz].join("/")})`); }
  ok(S.POLE.bandaz?.opcje?.join("|") === "z nawyku|brak|nadgarstek i dłoń do kostek|od połowy przedramienia do kostek" && S.POLE.bandazStrona?.opcje?.join("|") === "z nawyku|obie ręce|lewa ręka|prawa ręka", "A10: kreator / EdytorWygladu — bandaż (wariant + strona) we wspólnym schemacie obu karier");
  // ——— jedno źródło (kod): mecz, 360°, karta, Profil → Sprzęt, EdytorWygladu, wspólny kreator ———
  const s3 = czytaj("src/ui/three/sprzet3d.ts"), w3 = czytaj("src/ui/three/wyglad3d2110.ts"), ew = czytaj("src/ui/zawodnik/EdytorWygladu.tsx"), sz = czytaj("src/ui/SprzetZawodnika.tsx"), gu = czytaj("src/engine/generatorUbioru/index.ts");
  ok(/bandazOsoby\(/.test(s3) && /zakresBandaza\(/.test(s3) && /bandazNaRekach\(/.test(s3) && /bandazOsoby\(/.test(gu) && /zakresBandaza\(/.test(gu) && /bandazOsoby\(/.test(ew) && /opisBandaza\(/.test(ew) && /opisBandaza\(ak\.bandaz\)/.test(sz)
    && /oblozenieReki\(\[dl, \.\.\.\(pr\?\.isSkinnedMesh && z\.reka \? \[pr\] : \[\]\)\], t0, t1, strony, GRUBOSC_BANDAZA/.test(w3) && /dlon: \[0\.17, 0\.32\]/.test(w3) && /KCIUK_BANDAZA/.test(w3) && /bandazKolor: ub\.bandaz\?\.kolor/.test(czytaj("src/ui/ubior3d.ts")),
    "jedno źródło bandaża: silnik (bandazOsoby/zakresBandaza) → ubiór meczowy, model 3D (mecz, 360°, zdjęcie, szatnia), karta i EdytorWygladu; rysunek taśmy z ochraniaczy (rodzaj 2, bez marki), owinięty i dociśnięty (obłożenie skóry), dłoń do samych kostek");
  ok(/umowaButowOsoby\(/.test(ew) && /umowaButowOsoby\(/.test(sz) && /markaUmowyButow\(/.test(czytaj("src/ui/three/skarpety3d.ts")) && /skarpetyMarka: ub\.skarpety\.marka/.test(czytaj("src/ui/ubior3d.ts"))
    && /pierscienNadgarstka\(rig, .*ak\.marka/.test(s3) && /pasNaRece\(rig, "Przedramie", strony, t0, t1, rodzaj === "tasma" \? 2 : 3/.test(w3) && /ustawLogoOpaskiGlowy\(/.test(czytaj("src/ui/three/wlosy/wlosyModelu.ts")) && /markaOpaski/.test(czytaj("src/ui/three/twarzParametry.ts")),
    "jedno źródło umowy na buty: markaUmowyButow → skarpety (mecz/360°), frotki (pierścień z logo — rysunek opasek z ochraniaczy), opaska na włosy (portret i model), karta, Profil → Sprzęt i EdytorWygladu");
}

async function sekcja71StrojeUltra() {
  console.log("\n71. KROK 1 „stroje A–Z ULTRA” — każda drużyna gry (reprezentacje, Ekstraklasa … klasa C, rezerwy, UEFA): 3 komplety z pola + 3 bramkarskie, bramkarz odmienny od drużyn i sędziów (IFAB prawidło 4), komplety bez źródła oznaczone w danych");
  const { audytStrojow, GRUPY } = await import("../stroje-ultra/audyt");
  const l = console.log, w0 = console.warn; console.warn = () => {};
  const A = await audytStrojow(); console.warn = w0; void l;
  for (const g of GRUPY) { const x = A.wiersze.filter((r) => r.grupa === g); ok(x.length > 0 && x.every((r) => r.pole === 3 && r.br === 3 && !r.brJakPole && !r.bezBr.length), `${g}: ${x.length} drużyn — 3 z pola + 3 bramkarskie, do każdego kompletu z pola bramkarski kontrastujący`); }
  ok(A.wiersze.length > 6500, `audyt obejmuje wszystkie drużyny gry (${A.wiersze.length})`);
  for (const m of A.mecze) ok(m.par > 0 && !m.kolizjeBr.length && !m.kolizjeSedzia.length, `mecze ${m.grupa}: ${m.par} par — bramkarz nie zlewa się z żadną drużyną ani z sędzią${m.kolizjeBr.length + m.kolizjeSedzia.length ? ` — ZŁE: ${[...m.kolizjeBr, ...m.kolizjeSedzia].slice(0, 3).join("; ")}` : ""}`);
  ok(!A.czerwone.length, `brak czerwonych pozycji audytu (${A.czerwone.length})${A.czerwone.length ? `: ${A.czerwone.slice(0, 3).join("; ")}` : ""}`);
  // „bez źródła” w danych: każdy komplet generatora ma znacznik, żaden oryginał go nie ma; w UI źródeł nie pokazujemy
  const SD = await import("../../src/ui/strojeDane");
  let zle = 0, model = 0, oryg = 0;
  for (const k of Object.values(swiatMenedzera().kluby)) for (const x of [...SD.kity(k).pole, ...SD.kity(k).bramkarz]) { if (x.prawdziwy) { oryg++; if (x.bezZrodla) zle++; } else { model++; if (!x.bezZrodla) zle++; } }
  ok(zle === 0 && model > 0 && oryg > 0, `znacznik „bez źródła”: ${model} kompletów naszego modelu oznaczonych, ${oryg} oryginałów bez znacznika (błędnych: ${zle})`);
  ok(!pliki(path.join(GRA, "src/ui")).some((f) => /\.tsx$/.test(f) && /bezZrodla/.test(fs.readFileSync(f, "utf8"))), "znacznik „bez źródła” tylko w danych — żaden ekran go nie wyświetla");
  // 4 kariery 1:1: komplety są funkcją drużyny (nie trybu) — ten sam klub w świecie menedżera i zawodnika ma identyczne 3+3,
  // a mecz grany (na żywo / 3D) i symulowany (powtórka skrótu) dobiera stroje i sędziów tą samą ścieżką
  const m = swiatMenedzera(), z = swiatZawodnika(), wspolne = Object.values(m.kluby).filter((k) => Object.values(z.kluby).some((x) => x.nazwa === k.nazwa));
  const kk = (k: { nazwa: string }) => JSON.stringify(SD.kity(k as never));
  ok(wspolne.length > 50 && wspolne.every((k) => kk(k) === kk(Object.values(z.kluby).find((x) => x.nazwa === k.nazwa)!)), `menedżer i zawodnik: ${wspolne.length} klubów — identyczne komplety 3+3 w obu trybach kariery`);
  const ligaM = m.ligi[0].kluby.slice(0, 4).map((id) => m.kluby[id]);
  const st = (s: typeof m, a: string, b: string) => { const A1 = Object.values(s.kluby).find((x) => x.nazwa === a)!, B1 = Object.values(s.kluby).find((x) => x.nazwa === b)!; return JSON.stringify(SD.dobierzStroje(A1, B1, "dom")); };
  ok(ligaM.every((a, i) => st(m, a.nazwa, ligaM[(i + 1) % 4].nazwa) === st(z, a.nazwa, ligaM[(i + 1) % 4].nazwa)), "dobór strojów meczu (gospodarz, gość, bramkarze, sędzia) — ten sam w obu trybach kariery");
  ok(/zKompletemSedziow\(dobierzStroje\(/.test(czytaj("src/ui/MeczNaZywo.tsx")) && /zKompletemSedziow\(dobierzStroje\(/.test(czytaj("src/ui/three/realizm3d/PowtorkaSkrotu3D.tsx")), "mecz grany (na żywo/3D) i symulowany (powtórka skrótu) — jedna ścieżka: dobierzStroje → zKompletemSedziow");
  const KM = czytaj("src/ui/reprezentacje/strojeKadryMecz.ts");
  ok(/bramkarzMeczuZ\(listaR/.test(KM) && !/kompletyBramkarzy\(m\.kat\)/.test(KM), "mecz kadry: bramkarz rywala w swoich kompletach bramkarskich (nie w zapasowym komplecie Polski), kontrast z obiema drużynami");
}

async function sekcja75TabeleKryteria() {
  console.log("\n75. P93/P94 — tabele: ostatnie kryterium = losowanie organu (PZPN: ostatnie kryterium regulaminów), faza ligowa UEFA — punkty dyscyplinarne (art. 18) przed współczynnikiem");
  const SW = await import("../../src/engine/swiat"); const TL = await import("../../src/engine/tabelaLosowanie");
  const UE = await import("../../src/engine/generatorPucharowEuropejskich/symulacja");
  // wszystkie mecze 0:0 — każda drużyna równa we wszystkich kryteriach; kolejność wyłącznie z losowania organu
  const remisy = (st: ReturnType<typeof swiatMenedzera>) => { const s = JSON.parse(JSON.stringify(st)) as typeof st; const l = s.ligi[0];
    l.wyniki = (l.terminarz ?? []).map((k) => (k ?? []).map(([d, g]) => ({ dom: d, gosc: g, gd: 0, gg: 0 }) as never)); return { s, l }; };
  const M = remisy(swiatMenedzera()), Z = remisy(swiatZawodnika());
  const tM = SW.tabelaLigi(M.s, M.l), tZ = SW.tabelaLigi(Z.s, Z.l), nz = (s: typeof M.s, t: { klubId: string }[]) => t.map((w) => s.kluby[w.klubId].nazwa);
  const oczek = [...M.l.kluby].map((id) => M.s.kluby[id].nazwa).sort((a, b) => TL.losTabeli(M.s.sezon, M.l.nazwa, a) - TL.losTabeli(M.s.sezon, M.l.nazwa, b));
  ok(JSON.stringify(nz(M.s, tM)) === JSON.stringify(oczek), `pełna równość kryteriów — kolejność z losowania organu, nie alfabetyczna (${M.l.nazwa}: ${nz(M.s, tM).slice(0, 3).join(", ")}…)`);
  ok(JSON.stringify(nz(M.s, tM)) !== JSON.stringify([...oczek].sort((a, b) => a.localeCompare(b))), "kolejność losowania różni się od alfabetu");
  ok(JSON.stringify(nz(M.s, tM)) === JSON.stringify(nz(Z.s, tZ)) && JSON.stringify(nz(M.s, tM)) === JSON.stringify(nz(M.s, SW.tabelaLigi(M.s, M.l))), "ta sama tabela w karierze menedżera i zawodnika i przy każdym przeliczeniu (los deterministyczny)");
  ok(TL.losowaniaTabeli(tM).length === tM.length - 1, `rozstrzygnięcia losowaniem zapisane (${TL.losowaniaTabeli(tM).length} par sąsiadów)`);
  const t0 = SW.tabelaLigi(swiatMenedzera(), swiatMenedzera().ligi[0]);
  ok(t0.every((w, i) => !i || swiatMenedzera().kluby[t0[i - 1].klubId].nazwa.localeCompare(swiatMenedzera().kluby[w.klubId].nazwa) <= 0) && !TL.losowaniaTabeli(t0).length, "przed 1. kolejką tabela alfabetyczna, bez losowania");
  // wiadomość po sezonie (raz) — liga gracza
  M.s.mojKlub = M.l.kluby[0]; M.s.koniecSezonu = true;
  const w1 = TL.ogloszenieLosowania(M.s, SW.tabelaLigi), w2 = TL.ogloszenieLosowania(M.s, SW.tabelaLigi);
  ok(!!w1 && /losowanie przeprowadzone przez organ/.test(w1) && w2 === null, "wiadomość o losowaniu po ostatniej kolejce — raz na sezon");
  ok(/ogloszenieLosowania\(s, tabelaLigi\)/.test(czytaj("src/engine/sezon.ts")) && /ogloszenieLosowania\(s, tabelaLigi\)/.test(czytaj("src/engine/dodatkiDnia.ts")), "wiadomość w jednym silniku dnia i sezonu (oba tryby kariery, mecz grany i symulowany)");
  // UEFA: dwie drużyny równe we wszystkim poza kartkami
  const sz: any = { rok: 2026, uczestnicy: { A: { nazwa: "Zeta", wsp: 10 }, B: { nazwa: "Alfa", wsp: 10 } }, mecze: { m1: { id: "m1", r: "LM", e: "LP", n: 0, md: 1, data: "2026-09-16", godz: "21:00", d: "A", g: "B", gd: 0, gg: 0, zolte: [3, 1], czerwone: [0, 0] } },
    rozg: { LM: { wejscia: { LP: ["A", "B"] }, lpMecze: ["m1"], pary: {} } } };
  ok(UE.tabelaLP(sz, "LM")[0].k === "B" && UE.tabelaLP(sz, "LM")[0].dys === 1 && UE.tabelaLP(sz, "LM")[1].dys === 3, "faza ligowa UEFA: mniej punktów dyscyplinarnych (żółta 1, czerwona 3) — wyżej, przed współczynnikiem");
  sz.mecze.m1.zolte = [1, 1]; sz.mecze.m1.czerwone = [1, 0];
  ok(UE.tabelaLP(sz, "LM")[0].k === "B", "czerwona kartka = 3 punkty dyscyplinarne");
  sz.mecze.m1.czerwone = [0, 0]; sz.uczestnicy.A.wsp = 20;
  ok(UE.tabelaLP(sz, "LM")[0].k === "A", "przy równych punktach dyscyplinarnych decyduje współczynnik klubowy");
  sz.uczestnicy.A.wsp = 10;
  ok(UE.tabelaLP(sz, "LM")[0].k === "B", "pełna równość — kolejność alfabetyczna nazw (UEFA), nie klucza danych");
  ok(/m\.e === "LP"\) \{ w\.zolte/.test(czytaj("src/engine/generatorPucharowEuropejskich/symulacja.ts")), "kartki losowane we wszystkich meczach fazy ligowej (nie tylko polskich klubów) — po wyniku, wynik meczu bez zmian");
  // zwykła nazwa szczebla (cele zarządu, kronika, historia klubu) dla KAŻDEJ ligi 16 województw — także śląskich
  // „I/II/III Liga Śląska” (= IV liga, V liga, klasa okręgowa), które dawniej wychodziły jako „I/II/III liga”
  const NL = await import("../../src/engine/nazwaLigiTekst"); const { nazwaLigi } = await import("../../src/data/nazwyLigOficjalne");
  const ocz = (n: string) => /ekstraklasa/i.test(n) ? "Ekstraklasa" : /^Betclic 1/.test(n) ? "I liga" : /^Betclic 2/.test(n) ? "II liga" : /^(Betclic 3|III liga)/.test(n) ? "III liga" : /^IV liga/.test(n) ? "IV liga" : /^V liga pomorska/.test(n) ? "klasa okręgowa" : /^V liga/.test(n) ? "V liga" : /^klasa okręgowa/i.test(n) ? "klasa okręgowa" : /^klasa a/i.test(n) ? "klasa A" : /^klasa b/i.test(n) ? "klasa B" : /^klasa c/i.test(n) ? "klasa C" : "?";
  const ligiW = new Map<string, number>(); for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => ligiW.set(l.nazwa, i + 1));
  // oficjalna nazwa daje ten sam szczebel (pomorska „V liga” z danych = oficjalnie „Klasa okręgowa” — tak też w tekstach potocznych)
  const zleN = [...ligiW].filter(([n, p]) => NL.zwyklaNazwaLigi(n, p) !== ocz(n) || NL.zwyklaNazwaLigi(nazwaLigi(n), p) !== ocz(n));
  ok(ligiW.size > 400 && !zleN.length, `zwykła nazwa szczebla — ${ligiW.size} lig 16 województw (nazwa wewnętrzna i oficjalna)${zleN.length ? ` — ZŁE: ${zleN.slice(0, 4).map(([n]) => `${n} → ${NL.zwyklaNazwaLigi(n)}`).join("; ")}` : ""}`);
  ok(NL.zwyklaNazwaLigi("IV liga śląska") === "IV liga" && NL.zwyklaNazwaLigi("II Liga Śląska, gr. 1") === "V liga" && NL.zwyklaNazwaLigi("III Liga Śląska I (Bytom-Zabrze)") === "klasa okręgowa", "śląskie: I Liga Śląska = IV liga, II Liga Śląska = V liga, III Liga Śląska = klasa okręgowa");
}

async function sekcja2120ZniknieteHerby() {
  console.log("\n72. Łatka 2.1.17 — przywrócone prawdziwe flagi kibiców (HFA…), inwentarz gry, audyt herbów A–Z (rezerwy = herb 1. drużyny, odznaka 3D bez pustych klatek) — 4 kariery 1:1");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { kulturaTrybun } = await import("../../src/engine/flagi");
  const { napisRealnyDozwolony, napisFlagiDozwolony } = await import("../../src/engine/kibiceRelacje");
  const { wczytajFlagiKibicow } = await import("../../src/engine/flagiRealne");
  await import("../herby-brakujace/png"); // require(*.png) w Node — jak w testerach herbów
  const { kluczHerbu, nazwaPierwszejDruzyny } = await import("../../src/ui/herbKlucz");
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  await wczytajFlagiKibicow();
  // filtr: oryginalne nazwy grup wracają, treści zakazane dalej nie
  ok(napisRealnyDozwolony("HFA (Hooligans From Arka)", "ekipa") && napisRealnyDozwolony("Hooligans From Arka", "haslo") && napisRealnyDozwolony("FANKLUB Bolszewo", "fanklub") && napisRealnyDozwolony("FANKLUB Józefów", "fanklub") && napisRealnyDozwolony("Ultras Broń Radom", "grupa"),
    "prawdziwe napisy ze źródeł (HFA, fankluby z miejscowości, nazwa klubu) przechodzą filtr 2.1.17");
  ok(!napisRealnyDozwolony("Jude Gang", "ekipa") && !napisRealnyDozwolony("White Power 88", "grupa") && !napisRealnyDozwolony("kurwa mać", "haslo") && !napisRealnyDozwolony("Bóg i ojczyzna", "haslo") && !napisFlagiDozwolony("HOOLIGANS CREW '99"),
    "obelgi etniczne, szyfry skrajnych ugrupowań, wulgaryzmy, hasła religijne/polityczne — dalej zakazane; napisy WYMYŚLANE przez grę — pełny filtr P2");
  // Arka Gdynia i Arka II Gdynia (IV liga pomorska) — flagi „HFA” na płocie w świecie menedżera i w kreatorze kariery zawodnika
  ustawZiarno(7272); const mp = cisza(() => nowaGra("Trener 72", SCIEZKI.find((x) => x.id === "pomorskie-gdansk")!));
  ustawZiarno(7272); const zp = cisza(() => swiatDlaKreatora("pomorskie-gdansk"));
  const arka = (st: typeof mp, n: string) => Object.values(st.kluby).find((k) => k.nazwa === n)!;
  for (const n of ["Arka Gdynia", "Arka II Gdynia"]) {
    const fm = kulturaTrybun(mp, arka(mp, n)).flagi.map((f) => f.tekst), fz = kulturaTrybun(zp, arka(zp, n)).flagi.map((f) => f.tekst);
    ok(fm.includes("HFA (Hooligans From Arka)") && JSON.stringify(fm) === JSON.stringify(fz), `${n}: flaga „HFA (Hooligans From Arka)” na płocie, identyczne flagi w obu trybach (${fm.length})`);
  }
  // herby: ten sam klucz w obu trybach; rezerwa = herb pierwszej drużyny w każdym widoku (lista, podgląd po nazwie, historia bez świata)
  let roz = 0, rez = 0, rezZle = 0;
  for (const k of Object.values(mp.kluby)) {
    const kz = Object.values(zp.kluby).find((x) => x.nazwa === k.nazwa && x.miasto === k.miasto); if (kz && kluczHerbu(kz) !== kluczHerbu(k)) roz++;
    const p = nazwaPierwszejDruzyny(k.nazwa); if (!p) continue; const kp = kluczHerbu({ nazwa: p } as never); if (!kp) continue; rez++;
    const z1 = herbDlaNazwy(mp, k.nazwa), z2 = herbDlaNazwy(undefined, k.nazwa);
    const kl = (h: typeof z1) => (h.typ === "klub" ? kluczHerbu(h.klub) : h.typ === "plik" ? h.klucz : undefined);
    if (kluczHerbu(k) !== kp || kl(z1) !== kp || kl(z2) !== kp) rezZle++;
  }
  ok(roz === 0, "herb każdego klubu identyczny w świecie menedżera i zawodnika");
  ok(rez > 5 && rezZle === 0, `rezerwy (${rez}) — herb pierwszej drużyny w każdym widoku (Arka II Gdynia → ${kluczHerbu(arka(mp, "Arka II Gdynia"))})`);
  // odznaka 3D herbu: pusta klatka nie trafia do pamięci, pusta z pamięci → render od nowa, błąd obrazu → herb 2D
  ok(/pokrycie\(klatkaObrazu\)/.test(czytaj("src/ui/obraz3d/przedmiot.ts")) && /obrazWidoczny\(z\)/.test(czytaj("src/ui/obraz3d/obrazPrzedmiotu.ts")) && /WERSJA_OBRAZU_PRZEDMIOTU = 2/.test(czytaj("src/ui/obraz3d/obrazPrzedmiotu.ts")) && /onError=\{\(\) => setZly\(obraz\)\}/.test(czytaj("src/ui/obraz3d/Przedmiot3D.tsx")),
    "herb-odznaka 3D: bez pustych klatek (kontekst WebGL zabrany w trakcie renderu) i z zapasem 2D przy błędzie obrazu");
  // 4 kariery: jedna funkcja flag i herbów (mecz symulowany i grany menedżera, mecz symulowany i grany zawodnika)
  ok(!KZ.some((f) => /function\s+(kulturaTrybun|kluczHerbu|herbDlaNazwy|napisRealnyDozwolony)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika bez własnych kopii flag i wyboru herbu");
  ok(/kulturaTrybun\(/.test(czytaj("src/ui/MeczNaZywo.tsx")) && /kulturaTrybun\(/.test(czytaj("src/engine/kibice.ts")), "flagi płotu z kulturaTrybun w meczu granym (MeczNaZywo) i w symulacji dnia (kibice) — wspólne dla obu karier");
  ok(fs.existsSync(path.join(GRA, "scripts/inwentarz/wzorzec.json")) && fs.existsSync(path.join(GRA, "scripts/herby-audyt/tester.ts")), "strażnicy: inwentarz gry (spadek = czerwono) i audyt herbów A–Z istnieją");
}


async function sekcja2121PucharyHaliPlazy() {
  console.log("\n77. Łatka 2.1.17 — hala i plaża (wersja streszczona): Puchar Polski w futsalu (od pucharów ZPN do finału) i w piłce plażowej — losowania, wyniki, drabinka w tle, 4 kariery 1:1");
  const FP = await import("../../src/engine/futsalPlaza"); const SB = await import("../../src/engine/smaczkiB/stan"); const FS = await import("../../src/engine/futsalPlaza/stan");
  const R = FP.rundyFutsalu(2026);
  ok(R.map((r) => r.kod).join(",") === "w1,w2,w3,r1,r32,r16,r8,r4,r2,f", "futsal: etap I (puchar ZPN: 1/4, 1/2, finał) → I runda → 1/32 → 1/16 → 1/8 → 1/4 → 1/2 → finał");
  const f = R.find((r) => r.kod === "f")!, p2 = R.find((r) => r.kod === "r2")!;
  ok(f.daty.join(",") === "2027-05-01,2027-05-03" && p2.daty.length === 2 && R.filter((r) => r.daty.length === 2).length === 2, "regulamin PZPN: 1/2 i finał w dwumeczach, finał 1 i 3 maja; pozostałe rundy — jeden mecz");
  ok(R.find((r) => r.kod === "r1")!.losowanie === "makro" && R.find((r) => r.kod === "r32")!.losowanie === "makro" && R.find((r) => r.kod === "r16")!.losowanie === "pnpd" && R.find((r) => r.kod === "r4")!.losowanie === "wolne", "losowania: makroregiony (I runda, 1/32), północ/południe (1/16, 1/8), bez podziału (od 1/4)");
  ok(Object.keys(FP.MAKROREGIONY).length === 16 && new Set(Object.values(FP.MAKROREGIONY)).size === 4, "16 województw w 4 makroregionach (regulamin)");
  const wyniki: string[] = [];
  for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = JSON.parse(JSON.stringify(sw)) as any;
    const P = FP.postepPucharu(s, "futsal", 2026, "2027-06-30", [])!;
    const n = (k: string) => P.rundy.find((r) => r.kod === k)!;
    ok(P.druzyny.filter((d) => d.poz === 4).length === 128 && n("w3").awans!.length === 16, `${tryb}: puchary 16 ZPN wyłaniają 16 zdobywców`);
    ok(n("r1").pary!.length === 24 && n("r32").pary!.length === 32 && n("r16").pary!.length === 16 && n("r8").pary!.length === 8 && n("r4").pary!.length === 4 && n("r2").pary!.length === 2 && n("f").pary!.length === 1,
      `${tryb}: drabinka 48 → 64 (+24 I liga, +16 Ekstraklasa) → 32 → 16 → 8 → 4 → 2 drużyny`);
    ok(n("r1").pary!.every(([a, b]) => P.druzyny[a].poz >= P.druzyny[b].poz) && n("r32").pary!.every(([a, b]) => P.druzyny[a].poz >= P.druzyny[b].poz), `${tryb}: gospodarzem drużyna niższej klasy`);
    ok(n("r1").pary!.every(([a, b]) => FP.MAKROREGIONY[P.druzyny[a].woj] === FP.MAKROREGIONY[P.druzyny[b].woj]), `${tryb}: I runda w makroregionach`);
    ok(n("f").mecze!.length === 2 && n("f").mecze!.every((m) => m && m.length === 1) && P.zwyciezca !== undefined && P.finalista !== undefined, `${tryb}: finał — 2 mecze, zdobywca ${P.druzyny[P.zwyciezca!].nazwa}`);
    const s2 = JSON.parse(JSON.stringify(sw)) as any; let d = new Date(2026, 8, 1); let Q: any;
    while (d <= new Date(2027, 5, 30)) { Q = FP.postepPucharu(s2, "futsal", 2026, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, []); d.setDate(d.getDate() + 3); }
    ok(JSON.stringify(Q) === JSON.stringify(P), `${tryb}: dzień po dniu (z pominiętymi dniami) = ta sama drabinka i wyniki (deterministyczne)`);
    const B = FP.postepPucharu(s, "plaza", 2027, "2027-09-30", [])!;
    ok(B.druzyny.length === 16 && B.grupy!.length === 4 && B.rundy.find((r) => r.kod === "qf")!.pary!.length === 4 && B.trzeci !== undefined && B.zwyciezca !== undefined, `${tryb}: plaża — 16 drużyn, 4 grupy, ćwierćfinały, finał i mecz o 3. miejsce`);
    ok(B.rundy.flatMap((r) => (r.mecze ?? []).flat()).every((m) => m && (m.ga !== m.gb || !!m.karne)), `${tryb}: plaża bez remisów (dogrywka, karne)`);
    const t = FP.tabelaGrupyPP(B, B.grupy![0]); ok(t.reduce((a, x) => a + x.pkt, 0) >= 12 && t.reduce((a, x) => a + x.pkt, 0) <= 18, `${tryb}: tabela grupy — 3/2/1 pkt (regulamin art. 8): ${t.map((x) => x.pkt).join("-")}`);
    // osoba w drużynie II ligi futsalu: wpisy w raporcie dnia, ścieżka w widoku, gablota przy medalu
    const z: any = Object.values(s.zawodnicy)[0]; const L: any = { key: "pp-test", kod: "fII", dysc: "futsal", nazwa: "II liga futsalu", poziom: 1, sezon: 2028, druzyny: [{ nazwa: "Testowa Hala", miasto: "Opole", sila: 50 }], terminy: [], terminarz: [], wyniki: [] };
    const st = FS.stanFP(s); st.ligi[L.key] = L; const o: any = { udzial: { futsal: { dysc: "futsal", druzyna: "Testowa Hala", ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2028 } }, turnieje: [], historia: [] };
    const P3 = FP.postepPucharu(s, "futsal", 2028, "2029-06-30", [{ z, o }])!;
    const w = FP.widokPucharu(P3, "Testowa Hala")!; const log = SB.osobaB(s, z.id).log.filter((x: any) => x.punkt === 31);
    ok(P3.druzyny.some((x) => x.nazwa === "Testowa Hala") && w.sciezka.length >= 1 && log.length >= w.sciezka.length, `${tryb}: drużyna osoby w pucharze — ${w.sciezka.length} mecz(e), wpisy w raporcie dnia (${log.length})`);
    ok(w.wGrze ? o.turnieje.some((x: any) => /Puchar Polski/.test(x.nazwa)) : log.some((x: any) => /odpada|skończył/.test(x.tekst)), `${tryb}: ${w.wGrze ? "trofeum w gablocie" : "wpis o odpadnięciu"}`);
    wyniki.push(`${P.rundy.map((r) => r.pary!.length).join(",")}|${B.rundy.map((r) => r.pary!.length).join(",")}`);
  }
  ok(wyniki[0] === wyniki[1], "ta sama struktura pucharów w świecie menedżera i zawodnika (1:1)");
  const Pt = czytaj("src/engine/futsalPlaza/puchar.ts"), D = czytaj("src/engine/futsalPlaza/dzien.ts");
  ok(/losFP\(s, "pucharFP"/.test(Pt) && !/symulujMecz/.test(Pt), "osobny los pucharów (losFP \"pucharFP\"); silnik meczów ligowych nietknięty");
  ok(/pucharyDnia\(s, osoby\)/.test(D) && /w\.puchary/.test(czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx")), "jeden silnik dnia (oba tryby) + sekcja pucharu w zakładce Hala i plaża (ten sam panel w obu karierach)");
}


// ——— 90. P113 (2.1.18): „Mój tydzień” — tygodniowe podsumowanie kariery zawodnika (symulowanej i granej) ———
async function sekcja90MojTydzien() {
  console.log("\n90. P113 — „Mój tydzień” kariery zawodnika: trening, minuty, noty, rozwój (jeden raport dla meczu symulowanego i granego)");
  const T = await import("../../src/engine/karieraZawodnika/tydzien");
  const kod = czytaj("src/engine/karieraZawodnika/tydzien.ts");
  ok(!/zOczu|meczNaZywo|MeczLive|Math\.random/.test(kod), "moduł nie rozróżnia meczu symulowanego i granego (bez zOczu/meczNaZywo) i nie losuje");
  ok(/zamknijTydzien\(/.test(czytaj("src/engine/karieraZawodnika/dzien.ts")) && /dopiszDzien\(/.test(czytaj("src/engine/karieraZawodnika/dzien.ts")), "raport zamykany w dalejDzienZawodnika — wspólnej ścieżce dnia (Dalej i mecz na żywo: zakonczMeczZawodnika → dalejDzienZawodnika)");
  ok(/stanTreninguOdczyt/.test(kod) && /raporty/.test(kod), "trening drużyny z raportu tego samego generatora treningów co u menedżera (st.raporty)");
  const przebieg = () => {
    ustawZiarno(9013); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
    s = stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Tygodniowy", dataUr: `01.03.${s.sezon - 21}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId });
    const rap: string[] = [];
    for (let i = 0; i < 70; i++) { const r = dalejDzienZawodnika(s); if (r.tydzien) rap.push(r.wpisy[0]); }
    return { s, rap };
  };
  const A = przebieg(), B = przebieg();
  const kz = A.s.karieraZawodnika!;
  ok((kz.raportyTyg?.length ?? 0) >= 6 && A.rap.length >= 6, `raport co tydzień (${kz.raportyTyg?.length ?? 0} w historii, ${A.rap.length} poniedziałków w 70 dniach)`);
  ok(A.rap.every((x) => /^📋 Mój tydzień/.test(x)), "linijka tygodnia na początku raportu dnia");
  ok(JSON.stringify(kz.raportyTyg) === JSON.stringify(B.s.karieraZawodnika!.raportyTyg), "deterministycznie: to samo ziarno → te same raporty");
  // liczby = dziennik meczów kariery (to samo źródło co statystyki)
  const zgodne = (kz.raportyTyg ?? []).every((r) => { const m = kz.mecze.filter((x) => T.kluczTygodnia(new Date(+x.data.slice(6), +x.data.slice(3, 5) - 1, +x.data.slice(0, 2))) === r.k && x.minuty > 0);
    return m.length === r.liczby.mecze && m.reduce((a, x) => a + x.minuty, 0) === r.liczby.minuty && m.reduce((a, x) => a + x.gole, 0) === r.liczby.gole; });
  ok(zgodne, "mecze, minuty i gole tygodnia = dziennik meczów kariery");
  const zMeczem = (kz.raportyTyg ?? []).find((r) => r.liczby.mecze > 0);
  ok(!!zMeczem && zMeczem.wpisy.some((w) => /Średnia nota|nota/.test(w)) && zMeczem.wpisy.some((w) => /^📈 Rozwój: OVR/.test(w)) && zMeczem.wpisy.some((w) => /^💪 Forma/.test(w)), "raport z meczem ma noty, rozwój OVR i umiejętności, formę/kondycję/morale");
  ok((kz.raportyTyg ?? []).some((r) => r.wpisy.some((w) => /^🏋/.test(w))), "część o treningu drużyny z raportu asystenta klubu");
  // mecz grany (zOczu) i ten sam mecz symulowany → identyczny raport
  const kzK = JSON.parse(JSON.stringify(kz)) as typeof kz, z = A.s.zawodnicy[kz.zawodnikId];
  const lic = { ...kzK.raportyTyg![0] } as unknown as { k: string; od: string };
  const t0 = { k: lic.k, od: lic.od, m0: T.migawkaTygodnia(z), dni: 7, treningi: 3, jedn1na1: 2, odpoczynki: 0, przyrost1na1: 0.1, fokusy: {}, urazy: 0, kontuzja0: 0 };
  const sym = JSON.parse(JSON.stringify(kzK)) as typeof kz, gra = JSON.parse(JSON.stringify(kzK)) as typeof kz;
  for (const m of gra.mecze) if (T.kluczTygodnia(new Date(+m.data.slice(6), +m.data.slice(3, 5) - 1, +m.data.slice(0, 2))) === lic.k) m.zOczu = { decyzje: 5, udane: 3, auto: 0, lista: [] };
  const rs = T.zamknijTydzien(A.s, sym, z, t0, T.migawkaTygodnia(z)), rg = T.zamknijTydzien(A.s, gra, z, t0, T.migawkaTygodnia(z));
  ok(!!rs && JSON.stringify(rs) === JSON.stringify(rg), "kariera grana (mecz z oczu zawodnika) i symulowana — ten sam raport tygodnia");
  // stare zapisy bez pól
  const stary = JSON.parse(JSON.stringify(A.s)) as StanGry; delete stary.karieraZawodnika!.tydz; delete stary.karieraZawodnika!.raportyTyg;
  let okStary = true; try { for (let i = 0; i < 8; i++) dalejDzienZawodnika(stary); } catch { okStary = false; }
  ok(okStary && (stary.karieraZawodnika!.raportyTyg?.length ?? 0) >= 1, "stary zapis bez licznika tygodnia: gra działa, raport od następnego tygodnia");
}

// ——— 91. P117 (2.1.18): sloty, autozapis z rotacją, eksport/import, odporność na przerwany zapis — 4 kariery 1:1 ———
async function sekcja91ZapisOdporny() {
  console.log("\n91. P117 — zapis gry: rotacja autozapisów, przerwany zapis na telefonie, uszkodzony indeks, stare zapisy (4 kariery)");
  const O = await import("../../src/ui/zapisOdporny");
  const Z = czytaj("src/ui/zapis.ts");
  ok((Z.match(/zapiszBezpiecznie\(MAG, kz \? (KLUCZ_KZ : KLUCZ|SLOT_KZ\(meta\.id\) : SLOT\(meta\.id\))/g) ?? []).length === 2, "autozapis i slot — ta sama funkcja zapisu dla kariery menedżera i zawodnika (różny tylko prefiks kluczy)");
  ok(/odczytajBezpiecznie\(MAG, KLUCZ, PIERSCIEN\(false\), \[KLUCZ_KOPII\]\)/.test(Z) && /odczytajBezpiecznie\(MAG, KLUCZ_KZ, PIERSCIEN\(true\), \[KLUCZ_KZ_KOPII\]\)/.test(Z), "odczyt z zapasem: główny → roboczy → pierścień → dawna kopia (oba tryby)");
  ok(/odmowaJednegoZapisu\(s\); if \(odmowaWczytania\) return null; \}\s*\n\s*delete s\.slotId/.test(Z), "autozapis z pierścienia podlega trybowi „jeden zapis” (Legendarny) jak slot");
  // prawdziwe światy: menedżer i zawodnik (mecz symulowany i grany zapisują ten sam StanGry)
  const tM = JSON.stringify(swiatMenedzera());
  ustawZiarno(9117); let zs = swiatDlaKreatora(SCIEZKA); zs = stworzKariereZawodnika(zs, { imie: "Kamil", nazwisko: "Zapisowy", dataUr: `02.02.${zs.sezon - 20}`, pozS: "SO", noga: "prawa", wzrost: 183, start: "amator", klubId: klubyStartowe(zs, "amator")[0].klubId });
  const tZ = JSON.stringify(zs);
  for (const [nazwa, tekst, klucz, pref] of [["menedżer", tM, "menedzer-zapis-1", "menedzer"], ["zawodnik", tZ, "zawodnik-zapis-1", "zawodnik"]] as const) {
    const m = O.magazynWPamieci();
    await O.zapiszBezpiecznie(m, klucz, tekst);
    const o1 = await O.odczytajBezpiecznie(m, klucz, pref);
    ok(o1?.tekst === tekst && o1.zrodlo === "glowny", `${nazwa}: zapis i odczyt z potwierdzeniem (${Math.round(tekst.length / 1024)} KB)`);
    // przerwany zapis głównego klucza (połowa tekstu) — zostaje kompletny klucz roboczy
    const nowy = tekst.replace(/"sezon":(\d+)/, (_x, n) => `"sezon":${n}`) + " ";
    m.przerwijPo = m.zapisow + 1; await O.zapiszBezpiecznie(m, klucz, nowy).catch(() => {});
    const o2 = await O.odczytajBezpiecznie(m, klucz, pref);
    ok(!!o2 && o2.zrodlo === "roboczy" && o2.tekst === nowy, `${nazwa}: ubita aplikacja w trakcie zapisu głównego → kompletny zapis z klucza roboczego (${o2?.zrodlo})`);
    // przerwany zapis roboczego — główny zostaje poprzedni (dobry)
    const m2 = O.magazynWPamieci(); await O.zapiszBezpiecznie(m2, klucz, tekst);
    m2.przerwijPo = m2.zapisow; await O.zapiszBezpiecznie(m2, klucz, nowy).catch(() => {});
    const o3 = await O.odczytajBezpiecznie(m2, klucz, pref);
    ok(o3?.tekst === tekst && o3.zrodlo === "glowny", `${nazwa}: przerwany zapis roboczy — wczytuje się poprzedni dobry zapis`);
    // pierścień: 5 wpisów → 3 miejsca, najstarsze nadpisywane
    const m3 = O.magazynWPamieci();
    for (let i = 0; i < 5; i++) await O.wpiszDoPierscienia(m3, pref, tekst, { kiedy: 1000 + i, nazwa, liga: "L", sezon: 2026 + i });
    const la = await O.listaAutozapisow(m3, pref);
    ok(la.length === O.ROZMIAR_PIERSCIENIA && la.map((x) => x.sezon).join() === "2030,2029,2028" && new Set(la.map((x) => x.nr)).size === 3, `${nazwa}: rotacja — 3 ostatnie autozapisy (${la.map((x) => `#${x.nr}:${x.sezon}`).join(" ")})`);
    // główny ucięty bez roboczego (np. błąd nośnika) → najnowszy z pierścienia
    m3.mapa.set(klucz, tekst.slice(0, 1000));
    const o4 = await O.odczytajBezpiecznie(m3, klucz, pref);
    ok(!!o4 && o4.zrodlo === `auto-${la[0].nr}`, `${nazwa}: uszkodzony główny zapis → najnowszy autozapis z pierścienia (${o4?.zrodlo})`);
    // stary zapis (bez znacznika, zapisany przed 2.1.18) — wczytuje się bez zmian
    const m4 = O.magazynWPamieci(); m4.mapa.set(klucz, tekst);
    const o5 = await O.odczytajBezpiecznie(m4, klucz, pref);
    ok(o5?.tekst === tekst, `${nazwa}: stary zapis bez znacznika wczytuje się jak dotąd`);
    const s5 = przygotujZTekstu(o5!.tekst);
    ok(!!s5.ligi?.length && Object.keys(s5.kluby).length > 100 && (nazwa === "zawodnik") === !!s5.karieraZawodnika, `${nazwa}: migracje (przygotuj) przyjmują odczytany zapis, tryb kariery zachowany`);
  }
  // uszkodzony indeks slotów — odbudowa z kluczy
  const m5 = O.magazynWPamieci();
  await O.zapiszBezpiecznie(m5, "menedzer-slot-111", tM); await O.zapiszBezpiecznie(m5, "menedzer-slot-222", tM); m5.mapa.set("menedzer-sloty", "{zepsuty");
  const ind = await O.odbudujIndeks(m5, "menedzer-slot-", (id, tx) => ({ id, kiedy: Number(id), dl: tx.length }));
  ok(ind.map((x) => x.id).join() === "222,111", "uszkodzony indeks slotów — odbudowa z zapisanych slotów (bez kluczy roboczych i znaczników)");
  ok(O.sumaKontrolna(tM) !== O.sumaKontrolna(tM.slice(0, -1)) && O.sumaKontrolna(tM) === O.sumaKontrolna(tM), "suma kontrolna wykrywa ucięty zapis");
  // eksport/import: ten sam tekst JSON co zapis (bez nowego formatu)
  ok(/export function zapisZTekstu/.test(Z) && /export async function eksportujSlot/.test(Z) && /eksportujSlot\(m\.id, kz\)/.test(czytaj("src/ui/WczytajGre.tsx")) && /listaAutozapisowGry\(kz\)/.test(czytaj("src/ui/WczytajGre.tsx")), "„Wczytaj grę”: eksport każdego slotu do pliku i lista wcześniejszych autozapisów — ten sam ekran w obu trybach");
}

// ——— 92. P46 (2.1.18): rozbicie noty — plusy i minusy z wag silnika (mecz symulowany i na żywo), obie kariery ———
async function sekcja92RozbicieNoty() {
  console.log("\n92. P46 — rozbicie noty meczowej: składniki = wagi silnika (bez zmian w mecz.ts), reszta = to, czego silnik nie zapisuje");
  const R = await import("../../src/engine/rozbicieNoty");
  const MS = czytaj("src/engine/mecz.ts"), MZ = czytaj("src/engine/meczNaZywo.ts");
  // strażnik wag: rozbicie używa liczb, które są w silniku (zmiana silnika = czerwono, trzeba poprawić rozbicie)
  const sym: [RegExp, string][] = [[/let o = 6\.0 \+ \(z\.umiej - 50\) \/ 100 \* 0\.8;/, "baza 6,0 + OVR × 0,8"], [/g \* \(z\.poz === "OBR" \|\| z\.poz === "BR" \? 1\.8 : z\.poz === "POM" \? 1\.4 : 1\.1\)/, "gole 1,8/1,4/1,1"], [/o \+= a \* 0\.8;/, "asysta 0,8"],
    [/if \(stracone === 0\) o \+= z\.poz === "BR" \? 1\.6 : 0\.8;/, "czyste konto 1,6/0,8"], [/Math\.min\(1\.8, stracone \* \(z\.poz === "BR" \? 0\.5 : 0\.35\)\)/, "stracone 0,5/0,35 (maks. 1,8)"], [/wynik === 1 \? 0\.5 : wynik === -1 \? -0\.4/, "wynik +0,5/−0,4"], [/o \+= z\.forma \* 0\.06;/, "forma × 0,06"], [/if \(k === "czerwona"\) o -= 2\.6; else if \(k === "zolta"\) o -= 0\.3;/, "kartki −2,6/−0,3"]];
  const zle = sym.filter(([re]) => !re.test(MS)).map(([, n]) => n);
  ok(!zle.length && R.WAGI_SYM.golObr === 1.8 && R.WAGI_SYM.czerwona === -2.6, `wagi meczu symulowanego = mecz.ts: ocenDruzyne (${sym.length - zle.length}/${sym.length})${zle.length ? " — ROZJAZD: " + zle.join(", ") : ""}`);
  const zyw: [RegExp, string][] = [[/6\.0 \+ \(z\.umiej - 50\) \/ 100 \* 0\.8 \+ z\.forma \* 0\.06/, "start noty"], [/ocena\(m, sid, 1\.1\); ocena\(m, asysta, 0\.7\); \} else ocena\(m, sid, -1\)/, "gol 1,1 / asysta 0,7 / samobój −1"], [/ocena\(m, bramkarz\(s, obr\)\?\.id, -0\.35\)/, "bramkarz −0,35 za gol"], [/if \(s\.zawodnicy\[id\]\?\.poz === "OBR"\) ocena\(m, id, -0\.12\)/, "obrońca −0,12 za gol"],
    [/ocena\(m, id, -0\.3\); dolicz/, "żółta −0,3"], [/ocena\(m, id, -2\.4\); dolicz/, "czerwona −2,4"], [/\(str > stra \? 0\.5 : str < stra \? -0\.4 : 0\) \+ \(\(p\.poz === "BR" \|\| p\.poz === "OBR"\) \? \(stra === 0 \? \(p\.poz === "BR" \? 1\.2 : 0\.7\) : -Math\.min\(1\.5, stra \* \(p\.poz === "BR" \? 0\.35 : 0\.25\)\)\)/, "koniec meczu: wynik i defensywa"],
    [/ocena\(m, id, -0\.15\); pamiec\(m, id, -0\.1\); efekt = "strata"/, "strata −0,15"], [/ocena\(m, id, 0\.2\); pamiec\(m, id, 0\.15\); efekt = "minął rywala"/, "drybling +0,2"], [/ocena\(m, id, r === "odbior" \? 0\.22 : 0\.18\)/, "odbiór +0,22/+0,18"], [/ocena\(m, id, r === "odbior" \? -0\.08 : -0\.03\)/, "nieudany odbiór −0,08/−0,03"], [/ocena\(m, id, -0\.06\); efekt = "dośrodkowanie wybite"/, "dośrodkowanie wybite −0,06"]];
  const zleZ = zyw.filter(([re]) => !re.test(MZ)).map(([, n]) => n);
  ok(!zleZ.length && R.WAGI_DECYZJI["odbiór"] === 0.22 && R.WAGI_ZYWO.czerwona === -2.4, `wagi meczu na żywo = meczNaZywo.ts (${zyw.length - zleZ.length}/${zyw.length})${zleZ.length ? " — ROZJAZD: " + zleZ.join(", ") : ""}`);
  ok(/efekt = "strata i gol rywala"/.test(MZ) && R.WAGI_DECYZJI["strata i gol rywala"] === -0.15, "błąd prowadzący do gola: efekt „strata i gol rywala” z protokołu decyzji (mecz na żywo)");
  ok(!/rozbicieNoty/.test(MS) && !/rozbicieNoty/.test(MZ), "silnik meczu bez zmian (rozbicie tylko czyta)");
  // kariera zawodnika: prawdziwe mecze symulowane — reszta w zakresie losowego rozrzutu silnika (±0,4 × (1,3 − stałość/170))
  ustawZiarno(9046); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Norbert", nazwisko: "Notowy", dataUr: `03.04.${s.sezon - 22}`, pozS: "NAP", noga: "prawa", wzrost: 182, start: "amator", klubId: kl.klubId });
  for (let i = 0; i < 120; i++) dalejDzienZawodnika(s);
  const kz = s.karieraZawodnika!, z = s.zawodnicy[kz.zawodnikId];
  const rb = kz.mecze.map((m) => R.rozbicieMeczuZawodnika(z, m)).filter((x): x is NonNullable<typeof x> => !!x);
  const wZakresie = rb.filter((r) => Math.abs(r.reszta) <= 0.75 || r.nota <= 1 || r.nota >= 10).length;
  ok(rb.length >= 3 && wZakresie / rb.length >= 0.9, `kariera zawodnika (symulowana): ${rb.length} not — reszta w zakresie rozrzutu silnika u ${wZakresie}/${rb.length}`);
  ok(rb.every((r) => Math.abs(r.skladniki.reduce((a, x) => a + x.wartosc, 0) + r.reszta - r.nota) < 0.011), "składniki + reszta = nota (zawsze)");
  // kariera menedżera: ten sam świat — protokół meczu klubu (Wynik.oceny + zdarzenia), wszyscy ocenieni zawodnicy
  const wyn = s.ligi.flatMap((l) => (l.wyniki ?? []).flat()).filter((w): w is NonNullable<typeof w> => !!w && !!w.oceny?.length && !!w.zdarzenia);
  const rm = wyn.flatMap((w) => w.oceny!.map((o) => R.rozbicieZWyniku(s, w, o.id))).filter((x): x is NonNullable<typeof x> => !!x);
  const rmOk = rm.filter((r) => Math.abs(r.reszta) <= 1.6 || r.nota <= 1 || r.nota >= 10).length;
  ok(rm.length >= 20 && rmOk / rm.length >= 0.85 && rm.every((r) => r.braki.some((b) => /asyst/.test(b))), `kariera menedżera (relacja meczu): ${rm.length} not z protokołu — reszta (rozrzut + asysty, których protokół nie zapisuje) w zakresie u ${rmOk}/${rm.length}`);
  // mecz grany (z oczu): decyzje zawodnika rozbite na plusy i minusy; ten sam mecz bez decyzji → ta sama baza
  const d0 = { poz: "POM" as const, umiej: 60, forma: 1, gole: 1, asysty: 0, zolta: false, czerwona: false, strzelone: 2, stracone: 1, nota: 7.4 };
  const gr = R.rozbijNote({ ...d0, model: "naZywo", decyzje: [{ efekt: "odbiór", sukces: true }, { efekt: "odbiór", sukces: true }, { efekt: "strata i gol rywala", sukces: false }, { efekt: "minął rywala", sukces: true }] });
  const sy = R.rozbijNote({ ...d0, model: "symulacja" });
  ok(gr.skladniki.some((x) => /wygrany odbiór \(2×\)/.test(x.etykieta) && x.wartosc === 0.44) && gr.skladniki.some((x) => /błąd prowadzący do gola/.test(x.etykieta) && x.wartosc < 0), "mecz grany: decyzje zawodnika jako plusy (odbiory, pojedynki) i minusy (błąd prowadzący do gola)");
  ok(sy.skladniki.find((x) => x.klucz === "gole")!.wartosc === 1.4 && gr.skladniki.find((x) => x.klucz === "gole")!.wartosc === 1.1, "gol pomocnika: symulacja +1,4, na żywo +1,1 — wagi właściwego silnika");
  ok(/rozbicieMeczuZawodnika/.test(czytaj("src/ui/zawodnik/RaportMeczuZawodnika.tsx")) && /rozbicieZWyniku/.test(czytaj("src/ui/mecz/Relacja.tsx")) && /RozbicieNoty/.test(czytaj("src/ui/zawodnik/RaportMeczuZawodnika.tsx")) && /RozbicieNoty/.test(czytaj("src/ui/mecz/Relacja.tsx")), "jeden komponent rozbicia w raporcie meczu zawodnika i w relacji meczu menedżera");
}

// ——— 93. P115 (2.1.18): porównanie 2–3 zawodników (skauting, transfery, kadra) — wiedza jak w grze, obie kariery ———
async function sekcja93Porownanie() {
  console.log("\n93. P115 — porównanie zawodników: atrybuty, statystyki na 90 min, kontrakt, wycena; wiedza skauta; 1:1 w obu karierach");
  const P = await import("../../src/engine/porownanieZawodnikow");
  const SW = await import("../../src/engine/swiat");
  ok(!/karieraZawodnika\b(?!\?\.zawodnikId)/.test(czytaj("src/engine/porownanieZawodnikow.ts").replace(/\/\/.*$/gm, "")), "moduł nie rozróżnia trybu kariery (poza „to ja” w karierze zawodnika)");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry;
  const kl = M.ligi[0].kluby; M.mojKlub = kl[0];
  const moj = M.kluby[kl[0]].zawodnicy[0], obcy1 = M.kluby[kl[1]].zawodnicy[0], obcy2 = M.kluby[kl[2]].zawodnicy[0];
  // obcy1 z raportem po 2 obserwacjach, obcy2 bez raportu
  const z1 = M.zawodnicy[obcy1];
  (M.raportySkauta ??= {})[obcy1] = { zId: obcy1, sezon: M.sezon, kolejka: 0, obs: 2, ovrMin: Math.floor(z1.umiej) - 3, ovrMax: Math.floor(z1.umiej) + 3, potMin: 60, potMax: 70, ocena: "B", mocne: [], slabe: [], uwagi: [], cena: 1, pensja: 1234 };
  // statystyki: 180 min, 2 gole
  const st = (M.zawodnicy[moj].stL ??= { s: M.sezon, k: kl[0], r: {} } as never) as { r: Record<string, number[]> };
  st.r.L = Array(18).fill(0); st.r.L[0] = 180; st.r.L[1] = 2; st.r.L[3] = 2; st.r.L[4] = 1; st.r.L[8] = 140; st.r.L[9] = 2;
  const { kolumny, wiersze } = P.porownajZawodnikow(M, [moj, obcy1, obcy2, moj]);
  ok(kolumny.length === 3 && kolumny.map((k) => k.wiedza).join() === "pelna,raport,brak", "3 zawodników (duplikat pominięty): własny — dane klubu, obcy z raportem, obcy bez raportu");
  ok(kolumny[2].ovr === null && Object.values(kolumny[2].atrybuty).every((x) => x == null) && kolumny[2].pensja === null, "bez raportu skauta: OVR, atrybuty i pensja ukryte („?”)");
  ok(kolumny[1].ovr?.[0] === Math.floor(z1.umiej) - 3 && kolumny[1].atrybuty.szy != null && kolumny[1].pensja === 1234 && kolumny[1].pensjaSzacunek, "z raportem (≥ 2 obserwacje): OVR jako przedział, profil umiejętności, szacunek pensji z raportu");
  ok(kolumny[0].gole90 === 1 && kolumny[0].asysty90 === 0.5 && kolumny[0].srOcena === 7, "statystyki na 90 minut ze statystyk ligowych (180 min, 2 gole → 1,00/90)");
  ok(kolumny.every((k, i) => k.wartosc === SW.wartosc(M.zawodnicy[[moj, obcy1, obcy2][i]])), "wycena = ten sam szacunek rynkowy co w profilu (swiat.wartosc)");
  const wOvr = wiersze.find((w) => w.klucz === "ovr")!; ok(!wOvr.najlepsi.includes(2), "nieznana wartość nie wygrywa porównania");
  ok(wiersze.find((w) => w.klucz === "k90")!.lepiej === "mniej", "kartki: lepiej mniej");
  // kariera zawodnika: ten sam świat, gracz-piłkarz — on sam i koledzy z drużyny „dane klubu”, obcy wg raportów
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: moj } as never;
  ok(r6(P.porownajZawodnikow(Z, [moj, obcy1, obcy2])) === r6(P.porownajZawodnikow(M, [moj, obcy1, obcy2])), "ten sam świat w karierze menedżera i zawodnika → identyczna tabela");
  P.wyczyscPorownanie(); ok(P.przelaczPorownanie("a") === null && P.przelaczPorownanie("b") === null && P.przelaczPorownanie("c") === null && /najwyżej 3/.test(P.przelaczPorownanie("d") ?? ""), "lista porównania: najwyżej 3 zawodników");
  P.wyczyscPorownanie();
  ok(/PrzyciskPorownania/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /przelaczPorownanie/.test(czytaj("src/ui/SkautPanel.tsx")) && /<ProfilZawodnika/.test(czytaj("src/ui/Transfery.tsx")) && /<ProfilZawodnika/.test(czytaj("src/ui/Sklad.tsx")), "przycisk w profilu (kadra, transfery) i w skautingu — jeden arkusz porównania");
}

// ——— 94. P116 (2.1.18): globalne wyszukiwanie z filtrami i zapisane filtry skautingu — obie kariery ———
async function sekcja94Wyszukiwarka() {
  console.log("\n94. P116 — wyszukiwanie: zawodnik, klub, sędzia, liga; filtry bez ukrytych liczb; zapisane filtry skautingu w zapisie gry");
  const W = await import("../../src/engine/wyszukiwarka");
  const SK = await import("../../src/engine/skauting");
  const M = swiatMenedzera();
  ok(W.normalizuj("  Łódź  ŚLĄSK ") === "lodz slask", "bez polskich znaków i wielkości liter („lodz” = „Łódź”)");
  const k0 = M.kluby[M.ligi[0].kluby[0]];
  const wk = W.szukaj(M, W.normalizuj(k0.nazwa).split(" ")[0], { rodzaje: ["klub"] });
  ok(wk.some((x) => x.id === k0.id) && wk.every((x) => x.rodzaj === "klub"), `klub po nazwie (${k0.nazwa}) — tylko wybrany rodzaj`);
  const z0 = M.zawodnicy[k0.zawodnicy[0]];
  const wz = W.szukaj(M, `${z0.nazwisko} ${z0.imie}`, { rodzaje: ["zawodnik"] });
  ok(wz.some((x) => x.id === z0.id), `zawodnik po „nazwisko imię” (${z0.nazwisko})`);
  const S = M.sedziowie!; const sd = (S.ekstraklasa[0] ?? S.region[0]);
  ok(!!sd && W.szukaj(M, sd.nazwisko, { rodzaje: ["sedzia"] }).some((x) => x.tytul === `${sd.imie} ${sd.nazwisko}`), `sędzia z kadry sędziowskiej świata (${sd?.nazwisko})`);
  ok(W.szukaj(M, "liga", { rodzaje: ["liga"] }).length >= 3, "ligi piramidy po nazwie");
  const mlodzi = W.szukaj(M, "", { rodzaje: ["zawodnik"], pozycja: "BR", wiekDo: 21 }, 5000);
  ok(mlodzi.length > 0 && mlodzi.every((x) => M.zawodnicy[x.id].poz === "BR" && M.zawodnicy[x.id].wiek <= 21), `filtry zawodnika bez tekstu: bramkarze do 21 lat (${mlodzi.length})`);
  const wolni = W.szukaj(M, "", { rodzaje: ["zawodnik"], status: "wolny" }, 5000);
  ok(wolni.every((x) => !M.zawodnicy[x.id].klubId || !M.kluby[M.zawodnicy[x.id].klubId!]), `filtr „bez klubu” (${wolni.length})`);
  ok(W.szukaj(M, "").length === 0, "puste zapytanie bez filtrów nie zwraca całego świata");
  const kod = czytaj("src/engine/wyszukiwarka.ts").replace(/\/\/.*$/gm, "");
  ok(!/umiej|potencjal|ovr/i.test(kod.replace(/OVR i potencjału/g, "")), "filtry nie używają OVR ani potencjału (liczby ukryte przed graczem)");
  // ten sam świat w karierze zawodnika → te same wyniki
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: z0.id } as never;
  ok(r6(W.szukaj(Z, "kow", {})) === r6(W.szukaj(M, "kow", {})), "kariera zawodnika i menedżera: identyczne wyniki");
  // zapisane filtry skautingu — w zapisie gry, stare zapisy bez pola
  const X = JSON.parse(JSON.stringify(M)) as StanGry; delete X.filtrySkauta;
  ok(W.zapisaneFiltry(X).length === 0, "stary zapis bez pola: pusta lista filtrów");
  const f1 = { ...SK.FILTR_DOMYSLNY, pozycja: "LO" as const, wiekDo: 21 };
  ok(W.zapiszFiltr(X, "Lewy obrońca U-21", f1) === null && W.zapiszFiltr(X, "", f1) !== null, "zapis filtra z nazwą (pusta nazwa — odmowa)");
  f1.wiekDo = 30; ok(W.zapisaneFiltry(X)[0].filtr.wiekDo === 21, "zapisany filtr jest kopią (późniejsza zmiana formularza go nie psuje)");
  const po = przygotujZTekstu(JSON.stringify(X)); ok(W.zapisaneFiltry(po)[0]?.nazwa === "Lewy obrońca U-21", "filtr przechodzi przez zapis i wczytanie gry");
  for (let i = 0; i < 12; i++) W.zapiszFiltr(X, `f${i}`, SK.FILTR_DOMYSLNY);
  ok(W.zapisaneFiltry(X).length === W.MAKS_FILTROW, `najwyżej ${W.MAKS_FILTROW} filtrów`);
  W.usunFiltr(X, "f9"); ok(!W.zapisaneFiltry(X).some((x) => x.nazwa === "f9"), "usuwanie filtra");
  ok(/"szukaj" && <Wyszukiwarka s=\{s\}/.test(czytaj("src/ui/Wiecej.tsx")) && /"szukaj" && <Wyszukiwarka s=\{o\}/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")) && /<ZapisaneFiltry/.test(czytaj("src/ui/SkautPanel.tsx")), "ten sam ekran „Szukaj” w „Więcej” menedżera i „Świecie” zawodnika (kopia stanu); zapisane filtry w skautingu");
}

// ——— 95. P118 (2.1.18): dostępność — rozmiar tekstu, tryb dla daltonistów (tabele, boisko 2D), czytnik komentarza ———
async function sekcja95Dostepnosc() {
  console.log("\n95. P118 — dostępność: daltonizm (Machado 2009, Okabe–Ito), znaki stref, czytnik komentarza, rozmiar tekstu — 4 kariery");
  const KO = await import("../../src/ui/dostepnosc/kolory");
  const D = await import("../../src/ui/dostepnosc");
  const WT = await import("../../src/ui/dostepnosc/strefy");
  ok(KO.symuluj("#ff0000", "brak") === "#ff0000" && KO.symuluj("#ffffff", "deuteranopia") === "#ffffff" && KO.symuluj("#000000", "tritanopia") === "#000000", "symulacja: biel i czerń bez zmian, tryb „brak” — bez zmian");
  const czZ = KO.deltaE("#d62728", "#2ca02c"), czZd = KO.deltaEWidziana("#d62728", "#2ca02c", "deuteranopia");
  ok(czZ > 60 && czZd < czZ / 2, `czerwony–zielony: ΔE ${czZ.toFixed(0)} → u deuteranopa ${czZd.toFixed(0)} (zlewają się)`);
  const p = KO.paraDruzyn("#d62728", "#2ca02c", "deuteranopia");
  ok(p[0] === "#d62728" && p[1] !== "#2ca02c" && KO.deltaEWidziana(p[0], p[1], "deuteranopia") >= KO.PROG_ROZROZNIENIA, `para drużyn czerwona/zielona u deuteranopa → ${p[1]} (ΔE widziana ${KO.deltaEWidziana(p[0], p[1], "deuteranopia").toFixed(0)})`);
  ok(JSON.stringify(KO.paraDruzyn("#d62728", "#2ca02c", "brak")) === JSON.stringify(["#d62728", "#2ca02c"]), "tryb wyłączony — barwy drużyn bez zmian");
  for (const tr of ["protanopia", "deuteranopia", "tritanopia"] as const) {
    const [a, b] = KO.paraDruzyn("#ffce47", "#5aa9ff", tr);
    ok(KO.deltaEWidziana(a, b, tr) >= KO.PROG_ROZROZNIENIA, `boisko 2D (żółci/niebiescy) — ${tr}: rozróżnialne (ΔE ${KO.deltaEWidziana(a, b, tr).toFixed(0)})`);
    ok(KO.deltaEWidziana(WT.STREFY_DALTONIZM.awans, WT.STREFY_DALTONIZM.spadek, tr) >= KO.PROG_ROZROZNIENIA, `tabela — ${tr}: awans i spadek rozróżnialne (ΔE ${KO.deltaEWidziana(WT.STREFY_DALTONIZM.awans, WT.STREFY_DALTONIZM.spadek, tr).toFixed(0)})`);
  }
  const przed = WT.KOLOR_STREFY.awans; D.ustawDostepnosc({ daltonizm: "deuteranopia" });
  ok(WT.KOLOR_STREFY.awans === WT.STREFY_DALTONIZM.awans && przed !== WT.KOLOR_STREFY.awans && WT.ZNAK_STREFY.awans === "▲" && WT.ZNAK_STREFY.spadek === "▼", "tryb dla daltonistów: strefy tabeli w palecie Okabe–Ito + znaki ▲ ▼ (nie tylko kolor)");
  D.ustawDostepnosc({ daltonizm: "brak", skalaTekstu: 1.3 }); ok(WT.KOLOR_STREFY.awans === przed && D.dostepnosc().skalaTekstu === 1.3, "przełączenie wraca do barw podstawowych; rozmiar tekstu zapamiętany");
  // G2-C: suwak 85–160% co 5% — wartość spoza zakresu przycięta, nieliczbowa → „Systemowy” (rozmiar z ustawień systemu)
  D.ustawDostepnosc({ skalaTekstu: 7 }); const s7 = D.dostepnosc().skalaTekstu; D.ustawDostepnosc({ skalaTekstu: 1.23 }); const s123 = D.dostepnosc().skalaTekstu;
  D.ustawDostepnosc({ skalaTekstu: NaN }); ok(s7 === 1.6 && s123 === 1.25 && D.dostepnosc().skalaTekstu === "system" && D.skalaTekstu() === 1, `rozmiar spoza zakresu → 160%, 1,23 → krok 125%, nieprawidłowy → systemowy (poza Safari 100%)`); D.ustawDostepnosc({ skalaTekstu: 1 });
  const MZ = czytaj("src/ui/MeczNaZywo.tsx");
  ok(/accessibilityLiveRegion=\{zakl === "relacja" \? "polite"/.test(MZ) && /"aria-live": zakl === "relacja"/.test(MZ) && /przeczytajKomentarz\(/.test(MZ), "komentarz tekstowy: obszar na żywo (aria-live / accessibilityLiveRegion) + odczyt nowych linii czytnikiem");
  ok(/koloryDruzyn\("#ffce47", "#5aa9ff"\)/.test(MZ) && /koloryDruzyn\(M\.akcent, K\.niebieski\)/.test(MZ), "boisko 2D i paski statystyk meczu przez koloryDruzyn");
  ok(!/StanGry/.test(czytaj("src/ui/dostepnosc/index.ts")) && /<PanelDostepnosci \/>/.test(czytaj("src/ui/Wiecej.tsx")) && /<PanelDostepnosci \/>/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "ustawienie urządzenia (nie zapisu) — ten sam panel w „Więcej” menedżera i zawodnika, mecz symulowany i grany");
}

// ——— 96. P120 (2.1.18): centrum przepisów sezonu — zmiany IFAB/PZPN/ZPN i skutki w grze, zgodne z silnikiem ———
async function sekcja96CentrumPrzepisow() {
  console.log("\n96. P120 — centrum przepisów sezonu: każda zmiana ma źródło (tylko w kodzie), miejsce w silniku i ten sam ekran w obu karierach");
  const C = await import("../../src/engine/centrumPrzepisow");
  const PG = await import("../../src/engine/przepisyGry2026");
  const MZ = await import("../../src/engine/mlodziezowiec20");
  const PK = await import("../../src/engine/przepisyPzpn/reformaPkr");
  const brak = C.ZMIANY_SEZONU.flatMap((z) => z.gdzie.filter((g) => !fs.existsSync(path.join(GRA, g.plik)) || !czytaj(g.plik).includes(g.znak)).map((g) => `${z.id}: ${g.plik} (${g.znak})`));
  ok(C.ZMIANY_SEZONU.length >= 8 && !brak.length, `${C.ZMIANY_SEZONU.length} zmian — każda działa w silniku (plik + funkcja)${brak.length ? " — BRAK: " + brak.join("; ") : ""}`);
  ok(C.ZMIANY_SEZONU.every((z) => z.zrodlo.length > 20 && /IFAB|PZPN|ZPN|uchwał|Regulamin|Podręcznik/i.test(z.zrodlo)), "każda zmiana ma organ i źródło (w kodzie)");
  const ui = C.zmianySezonuDlaGracza(swiatMenedzera());
  ok(ui.every((x) => !("zrodlo" in x) && !("gdzie" in x)) && !/zrodlo|uchwał|theifab|pzpn\.pl/i.test(czytaj("src/ui/przepisy/PrzepisyPzpn.tsx").split("\n").filter((l) => !l.trim().startsWith("//") && !l.includes("import ")).join("\n")) && ui.every((x) => !/uchwał|theifab|art\.\s*\d/i.test(x.co + x.wGrze)), "UI bez źródeł i numerów uchwał (zasada gry)");
  // treść zgodna z liczbami silnika
  ok(PG.minutaPozaBoiskiem({ bramkarz: false, faulZKartka: false }) && !PG.minutaPozaBoiskiem({ bramkarz: true, faulZKartka: false }) && !PG.minutaPozaBoiskiem({ bramkarz: false, faulZKartka: true }) && PG.MINUTA_POZA_BOISKIEM === 1, "Law 5.3: minuta poza boiskiem, wyjątki bramkarz i faul z kartką — jak w opisie");
  ok(PG.SEKUNDY_ODLICZANIA === 5 && PG.skutekOdliczania("wrzut").wznowienie === "wrzut" && PG.skutekOdliczania("rzutOdBramki").wznowienie === "rozny", "Law 15.2/16.2: 5 sekund; wrzut → wrzut rywala, rzut od bramki → rożny — jak w opisie");
  ok(PG.varMozePrzejrzec("druga_zolta") && PG.varMozePrzejrzec("pomylka_osoby") && !PG.varMozePrzejrzec("zolta"), "VAR: druga żółta i pomyłka co do osoby — tak; pojedyncza żółta — nie");
  ok(PG.tylkoKapitanObowiazuje("PZPN", "2026-08-01") && !PG.tylkoKapitanObowiazuje("UEFA", "2027-06-30") && PG.tylkoKapitanObowiazuje("UEFA", "2027-07-01"), "„tylko kapitan”: PZPN już, UEFA/FIFA od 1.07.2027 — jak w opisie");
  ok(MZ.rocznikPJS(2026) === 2008 && /rocznik 2008/.test(C.ZMIANY_SEZONU.find((z) => z.id === "pjs")!.co), "Pro Junior System: rocznik 2008 i młodsi = rocznikPJS(2026)");
  ok(PK.SEZON_REFORMY_PKR === 2027 && /2027\/28/.test(C.ZMIANY_SEZONU.find((z) => z.id === "pkr")!.tytul), "Podkarpacie: V liga od 2027/28 = SEZON_REFORMY_PKR");
  ok(!C.ZMIANY_SEZONU.some((z) => /podwójne dotknięcie/i.test(z.tytul)), "zmiany wcześniejszych sezonów (podwójne dotknięcie przy karnym — 2025/26) nie są pokazywane jako nowe");
  // obie kariery: ten sam ekran (PrzepisyPzpn), na kopii stanu w karierze zawodnika; ten sam wynik dla tego samego świata
  const Z = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: "x" } as never;
  ok(r6(C.zmianySezonuDlaGracza(Z)) === r6(ui) && /"przepisy" && <PrzepisyPzpn s=\{s\}/.test(czytaj("src/ui/Wiecej.tsx")) && /"przepisy" && <PrzepisyPzpn s=\{o\}/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")) && /zmianySezonuDlaGracza/.test(czytaj("src/ui/przepisy/PrzepisyPzpn.tsx")), "ten sam ekran „Przepisy i regulaminy” w obu karierach (zawodnik — kopia do odczytu)");
}

// ——— 97. P110 (2.1.18): relacja z trenerem AI zmienia rolę i minuty — obietnice, rozmowy, rywalizacja o pozycję ———
async function sekcja97RelacjaTrenera() {
  console.log("\n97. P110 — relacja z trenerem: przy wyrównanej rywalizacji rozstrzyga zaufanie; obietnice mają pierwszeństwo; 1:1 w obu karierach");
  const R = await import("../../src/engine/szatnia/relacjaTrenera");
  const MZ = await import("../../src/engine/mecz");
  const przygotuj = (kz: boolean) => {
    const s = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; s.mojKlub = s.ligi[0].kluby[0]; s.taktyka.auto = true;
    s.taktyka.sklad = MZ.autoSklad(s, s.mojKlub, s.taktyka.formacja);
    const x = s.zawodnicy[s.taktyka.sklad.find((id) => s.zawodnicy[id].poz === "POM")!];
    const y = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).find((q) => q.poz === "POM" && !s.taktyka.sklad.includes(q.id))!;
    const { id, imie, nazwisko, dna } = y; Object.assign(y, JSON.parse(JSON.stringify(x)), { id, imie, nazwisko, dna, klubId: x.klubId }); y.obietnica = undefined; x.obietnica = undefined;
    y.kontuzja = 0; y.zawieszenie = 0; delete s.niedostepni[y.id];
    s.taktyka.lawka = [y.id, ...(s.taktyka.lawka ?? []).filter((q) => q !== y.id)];
    if (kz) (s as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: y.id } as never;
    return { s, x, y };
  };
  { const { s, x, y } = przygotuj(false); x.relacja = 50; y.relacja = 75;
    const w = R.korektaZaufania(s);
    ok(s.taktyka.sklad.includes(y.id) && !s.taktyka.sklad.includes(x.id) && (s.taktyka.lawka ?? []).includes(x.id) && w.length === 1 && /bardziej ufa/.test(w[0]), "wyrównana rywalizacja + zaufanie wyższe o 25 → trener stawia na bardziej zaufanego (zamiana XI ↔ ławka)"); }
  { const { s, x, y } = przygotuj(false); x.relacja = 60; y.relacja = 70; R.korektaZaufania(s); ok(s.taktyka.sklad.includes(x.id), `różnica zaufania poniżej progu (${R.PROG_ZAUFANIA}) — bez zmian`); }
  { const { s, x, y } = przygotuj(false); x.relacja = 40; y.relacja = 90; y.umiej = x.umiej * 0.8; y.at = undefined as never; R.korektaZaufania(s); ok(s.taktyka.sklad.includes(x.id), "duża różnica w ocenie na mecz — zaufanie nie wygrywa z umiejętnościami"); }
  { const { s, x, y } = przygotuj(false); x.relacja = 40; y.relacja = 90; x.obietnica = { typ: "minuty", doKolejki: s.sezon * 100 + 9, mecze: x.mecze, kontraktDo: x.kontraktDo }; R.korektaZaufania(s); ok(s.taktyka.sklad.includes(x.id), "obietnica minut ma pierwszeństwo — zawodnik z obietnicą zostaje"); }
  { const { s, x, y } = przygotuj(false); x.relacja = 40; y.relacja = 90; s.taktyka.auto = false; R.korektaZaufania(s); ok(s.taktyka.sklad.includes(x.id), "skład ręczny menedżera — trener-gracz decyduje sam (bez korekty)"); }
  // 1:1 — kariera zawodnika (trener AI) i menedżera z asystentem AUTO
  const A = przygotuj(false), B = przygotuj(true); for (const q of [A, B]) { q.x.relacja = 45; q.y.relacja = 80; R.korektaZaufania(q.s); }
  ok(JSON.stringify(A.s.taktyka.sklad) === JSON.stringify(B.s.taktyka.sklad) && JSON.stringify(A.s.taktyka.lawka) === JSON.stringify(B.s.taktyka.lawka), "ten sam świat w karierze menedżera (AUTO) i zawodnika (trener AI) → ten sam skład");
  const rz = R.rywalizacjaOPozycje(B.s, B.x.id, false), rt = R.rywalizacjaOPozycje(B.s, B.y.id);
  ok(rt.ty && !rz.ty && rt.lista.some((q) => q.ja) && rt.lista.length >= 2 && typeof rt.zaufanie === "number", "rywalizacja o pozycję: hierarchia grupy, różnica oceny i zaufanie; 2. osoba tylko dla gracza-piłkarza");
  ok(R.opisZaufania(90) === "bardzo dobra" && R.opisZaufania(10) === "w ruinie", "opis relacji z trenerem");
  // spięcie z istniejącymi mechanizmami (bez kopii): obietnice dotrzymywane przed kolejką, rozliczenie w rozmowy.ts, ultimatum w prosby.ts
  const U = czytaj("src/engine/szatnia/ustalenia.ts");
  ok(U.indexOf("korektaZaufania(s)") > U.indexOf("trener AI dotrzymuje słowa"), "korekta po obiecanych minutach, w jednym miejscu przed kolejką (przygotujKolejke — mecz symulowany i grany mają ten sam skład)");
  ok(/z\.relacja = clamp\(\(z\.relacja \?\? 60\) \+ 6\)/.test(czytaj("src/engine/rozmowy.ts")) && /z\.relacja = clamp\(\(z\.relacja \?\? 60\) - 15\)/.test(czytaj("src/engine/rozmowy.ts")) && /zm\.relacja -= 10/.test(czytaj("src/engine/szatnia/prosby.ts")), "zaufanie rośnie po dotrzymanej obietnicy (+6), spada po złamanej (−15) i po ultimatum (−10) — te same zasady co dotąd");
  ok(/rywalizacjaOPozycje\(s, zid\)/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")) && /<PanelSzatni/.test(czytaj("src/ui/zawodnik/SzatniaZawodnika.tsx")) && /<PanelSzatni/.test(czytaj("src/ui/ProfilZawodnika.tsx")), "panel „Relacja z trenerem i rywalizacja” — wspólny (Szatnia zawodnika, profil zawodnika u menedżera)");
}

// ——— 98. P111 (2.1.18): po karierze → trener (kursy PZPN UEFA C → Pro), płynne przejście do kariery menedżera ———
async function sekcja98DrogaTrenera() {
  console.log("\n98. P111 — po karierze: droga UEFA C → Pro, kurs w toku i dyplomy przechodzą do kariery trenera, te same zasady kursów");
  const D = await import("../../src/engine/koniecKariery/drabina");
  const L = await import("../../src/engine/licencje");
  const PK = await import("../../src/engine/koniecKariery/przejscie");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  ustawZiarno(5211); const b = cisza(() => swiatDlaKreatora(SCIEZKA)); const kl = klubyStartowe(b, "amator");
  const s = cisza(() => stworzKariereZawodnika(b, { imie: "Tadeusz", nazwisko: "Kursowy", dataUr: `03.03.${b.sezon - 22}`, pozS: "SO", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[kl.length - 1].klubId }));
  cisza(() => zakonczKariereZawodnika(s, "wybor"));
  const pk = s.poKarierze!;
  const d0 = D.drabinaLicencji(s);
  ok(d0.map((x) => x.kod).join() === "C,B,A,PRO" && d0[0].stan === "dostepna" && d0.slice(1).every((x) => x.stan === "dalej"), "po karierze bez licencji: drabina C → B → A → Pro, dostępny kurs UEFA C");
  ok(d0.every((x) => x.wymaganaW !== "—" || x.kod === "PRO" || x.kod === "A") && /Ekstraklasa|liga/i.test(d0[3].wymaganaW + d0[2].wymaganaW), "przy każdym stopniu — ligi, w których jest wymagany (wspólna reguła wymaganaLicencja)");
  pk.uprawnienia.push({ kod: "lic-C", nazwa: "Licencja UEFA C", od: s.sezon - 2 });
  // kurs UEFA B w toku po karierze
  pk.sciezka = "trener"; pk.kurs = { kod: "lic-B", nazwa: "Kurs UEFA B", startDzien: (s.licznikDni ?? 0) - 21, dni: 16 * 7, koszt: 0, sezon: s.sezon };
  const d1 = D.drabinaLicencji(s);
  ok(d1[0].stan === "posiadana" && d1[1].stan === "wToku", "UEFA C posiadana, kurs UEFA B w toku — widać na drabinie");
  const w = PK.kursWToku(s);
  ok(!!w && w.cel === "B" && w.pozostalo === 13, `kurs w toku przeliczony na tygodnie kursu trenera (zostało ${w?.pozostalo} z 16)`);
  const cel = ofertyTrenera(s)[0]; cisza(() => przejdzDoKarieryMenedzera(s, cel.klubId));
  ok(s.kursLicencji?.cel === "B" && s.kursLicencji.pozostalo === 13 && !s.poKarierze!.kurs, "przejście do kariery menedżera: kurs UEFA B trwa dalej (bez utraty postępu i drugiej opłaty)");
  ok(s.trenerLicencja === "C" && s.trenerDyplomy?.C === s.sezon - 2 && typeof s.trenerStaz?.doIII === "number", "dyplomy i staż zawodniczy przechodzą do profilu trenera");
  const d2 = D.drabinaLicencji(s); ok(d2[0].stan === "posiadana" && d2[1].stan === "wToku", "ta sama drabina w profilu trenera (kariera menedżera)");
  // zasady kolejnego kursu wspólne: rok po dyplomie; staż zawodniczy ≥ 5 sezonów III ligi+ → UEFA B bez dorobku
  const m = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; m.mojKlub = m.ligi[0].kluby[0]; m.kluby[m.mojKlub].kasa = 1e9; m.kursLicencji = undefined;
  m.trenerLicencja = "B"; m.trenerDyplomy = { B: m.sezon }; m.historia = [];
  ok(/możliwy od sezonu/.test(L.zapiszNaKurs(m) ?? "") && D.drabinaLicencji(m)[2].stan === "pozniej", "kurs UEFA A nie wcześniej niż rok po dyplomie UEFA B (to samo w karierze menedżera i po karierze)");
  m.trenerLicencja = "C"; m.trenerDyplomy = { C: m.sezon - 3 }; m.trenerStaz = { centralny: 0, doIII: 6 };
  ok(L.zapiszNaKurs(m) === null && m.kursLicencji?.cel === "B", "były zawodnik z 6 sezonami na III lidze lub wyżej — kurs UEFA B bez dorobku trenerskiego");
  m.kursLicencji = undefined; m.trenerStaz = { centralny: 0, doIII: 1 };
  ok(/dorobek/.test(L.zapiszNaKurs(m) ?? ""), "bez stażu zawodniczego — dorobek trenerski jak dotąd");
  const stary = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; delete stary.trenerDyplomy; delete stary.trenerStaz;
  ok(L.warunekKursu(stary)?.czekajDo === undefined, "stary zapis bez dat dyplomów — bez blokady odstępu");
  const K = czytaj("src/engine/koniecKariery/staleKursow.ts");
  ok(!/^import/m.test(K) && /from "\.\/koniecKariery\/staleKursow"/.test(czytaj("src/engine/licencje.ts")) && /from "\.\/staleKursow"/.test(czytaj("src/engine/koniecKariery/zasady.ts")), "jedno źródło stałych kursów (odstęp, staż) dla obu karier — bez cyklu importów");
  ok(/<DrabinaLicencji s=\{s\} \/>/.test(czytaj("src/ui/zawodnik/PoKarierze.tsx")) && /<DrabinaLicencji s=\{s\} \/>/.test(czytaj("src/ui/ProfilTrenera.tsx")), "drabina w „Po karierze” i w profilu trenera — jeden komponent");
}

// ——— 99. P112 (2.1.18): kariera trenera z licencją — blokada pracy wyżej bez licencji, wyjątek ograniczony w czasie (P.21) ———
async function sekcja99UprawnieniaTrenera() {
  console.log("\n99. P112 — uprawnienia trenera: bez wymaganej licencji nie obejmiesz klubu; I liga — 10 dni na zastępstwo (P.21), tymczasowy trener 30 dni");
  const U = await import("../../src/engine/uprawnieniaTrenera");
  const L = await import("../../src/engine/licencje");
  const O = await import("../../src/engine/ofertyPracy");
  const T = await import("../../src/engine/karuzelaTrenerska/tymczasowi");
  ok(U.TERMIN_ZASTEPSTWA_DNI === 10 && U.TYMCZASOWY_TRENER_DNI === 30 && U.TYMCZASOWY_PERSONEL_DNI === 60 && U.ASYSTENT_I_LIGA === "A" && /P\.08, P\.09, P\.21/.test(U.ZRODLO_UPRAWNIEN), "stałe z podręcznika licencyjnego I ligi: 10 dni na zastępstwo, trener tymczasowy 30 dni (inne funkcje 60), asystent UEFA A");
  ok(!/^import/m.test(czytaj("src/engine/uprawnieniaTrenera.ts")), "moduł uprawnień bez importów (wspólny dla licencje.ts, karuzeli i przejścia po karierze)");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[1].kluby[0]; const kl = M.kluby[M.mojKlub];
  ok(L.wymaganaLicencja(1, M.ligi[0].nazwa, M.sciezka) === "PRO" && L.wymaganaLicencja(2, M.ligi[1].nazwa, M.sciezka) === "PRO", "Ekstraklasa i I liga — UEFA Pro (P.08)");
  // blokada: oferta z ligi wymagającej wyższej licencji — PZPN nie zatwierdzi umowy (kariera menedżera i po karierze zawodnika)
  M.trenerLicencja = "A"; ok(!O.licencjaPozwala(M, M.kluby[M.ligi[0].kluby[1]]) && O.licencjaPozwala({ ...M, trenerLicencja: "PRO" } as StanGry, M.kluby[M.ligi[0].kluby[1]]), "praca wyżej bez licencji zablokowana (oferty pracy menedżera)");
  ok(/if \(!licencjaPozwala\(s, klub\)\) return/.test(czytaj("src/engine/ofertyPracy.ts")) && /RANGA_LIC\[wym\] > RANGA_LIC\[lic\.kod\]/.test(czytaj("src/engine/koniecKariery/przejscie.ts")) && /if \(roz > 1\) return \{ ok: false \}/.test(czytaj("src/engine/karuzelaTrenerska/bezPracy.ts")), "ta sama blokada w ofertach pracy, przejściu po karierze zawodnika i ofertach dla trenera bez pracy");
  // I liga: termin P.21
  M.trenerLicencjaOd = M.sezon; M.trenerDyplomy = { A: M.sezon - 2 }; M.kursLicencji = undefined; delete M.brakLicencji; M.licznikDni = 100; M.kolejka = 3;
  const k0 = kl.kasa; const w1 = L.tydzienLicencji(M);
  ok(/10 dni/.test(w1 ?? "") && M.brakLicencji?.od === 100 && kl.kasa === k0, `I liga bez UEFA Pro: ostrzeżenie o terminie ${U.TERMIN_ZASTEPSTWA_DNI} dni, bez kary`);
  M.licznikDni = 105; ok(L.tydzienLicencji(M) === null && kl.kasa === k0, "w terminie — bez kolejnych komunikatów i kar");
  M.licznikDni = 110; const w3 = L.tydzienLicencji(M); ok(/kara/.test(w3 ?? "") && kl.kasa < k0, "po 10 dniach — sankcja Komisji ds. Licencji Klubowych za mecz");
  M.kursLicencji = { cel: "PRO", pozostalo: 30 }; const k1 = kl.kasa; L.tydzienLicencji(M); ok(kl.kasa < k1 && M.kursLicencji?.pozostalo === 29, "kurs w toku nie zwalnia z wymogu w I lidze (źródło nie zna wyjątku „w trakcie kursu”), ale kurs biegnie dalej");
  M.personel = { ...(M.personel ?? {}), figurant: true, klubId: M.mojKlub } as never; const k2 = kl.kasa; L.tydzienLicencji(M); ok(kl.kasa === k2 && !M.brakLicencji, "asystent z licencją wpisany jako trener — bez sankcji, termin wyzerowany");
  M.personel = undefined as never; M.trenerLicencja = "PRO"; M.kursLicencji = undefined; L.tydzienLicencji(M); ok(!M.brakLicencji, "z licencją UEFA Pro — termin wyzerowany");
  // tymczasowy trener AI w I lidze: 30 dni ≈ 4 kolejki
  ok(U.kolejkiZDni(U.TYMCZASOWY_TRENER_DNI) === 4 && /kolejkiZDni\(TYMCZASOWY_TRENER_DNI\)/.test(czytaj("src/engine/karuzelaTrenerska/tymczasowi.ts")) && !/najwyżej 60 dni/.test(czytaj("src/engine/karuzelaTrenerska/bezPracy.ts")), "tymczasowy trener pierwszego zespołu najwyżej 30 dni (≈ 4 kolejki) — poprawione z 60");
  ok(typeof T.tydzienTymczasowych === "function", "karuzela tymczasowych — ten sam moduł dla klubów AI i oferty dla trenera gracza");
  // stary zapis: bez pola brakLicencji, zachowanie jak dotąd na innych szczeblach
  const N = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; N.mojKlub = N.ligi[5].kluby[0]; N.trenerLicencja = "C"; N.trenerLicencjaOd = N.sezon; N.kolejka = 1; N.licznikDni = 5; delete N.brakLicencji;
  L.tydzienLicencji(N); ok(!N.brakLicencji, "niższe szczeble — dotychczasowe zasady gry (bez terminu P.21)");
}

// ——— 120. P53 (2.1.20): obciążenia treningowe (ACWR) a urazy — rodzaj urazu i zalecenia sztabu, obie kariery ———
async function sekcja120ObciazeniaUrazy() {
  console.log("\n120. P53 — obciążenia a urazy: skok ACWR → więcej urazów mięśniowych (mecz i trening), wskaźnik ryzyka i zalecenie sztabu");
  const U = await import("../../src/engine/urazy");
  const OB = await import("../../src/engine/generatorTreningu/obciazenia");
  const ST = await import("../../src/engine/generatorTreningu/stan");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[2].kluby[0];
  const z = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[3]];
  const st = ST.stanTreningu(M);
  const rek = (h: number[], d: number) => ({ a: 0, c: 0, d, w: 70, sen: 75, m: 0, h });
  st.obc[z.id] = rek(Array(28).fill(40), 400) as never; // stabilne obciążenie
  const okR = OB.ryzykoUrazuZawodnika(M, z)!;
  ok(okR.strefa.kod === "ok" && U.mnoznikPrzeciazenia(M, z) === 1, `stabilne obciążenie: ACWR ${okR.acwr} w strefie, rodzaj urazu bez zmian`);
  st.obc[z.id] = rek([...Array(21).fill(20), ...Array(7).fill(80)], 800) as never; // skok obciążeń
  const zle = OB.ryzykoUrazuZawodnika(M, z)!;
  ok(zle.strefa.kod === "ryzyko" && zle.acwr > 1.5 && U.mnoznikPrzeciazenia(M, z) > 1 && /lżejsze zajęcia/.test(zle.zalecenie), `skok obciążeń: ACWR ${zle.acwr} — ryzyko, mnożnik ${U.mnoznikPrzeciazenia(M, z).toFixed(2)}, zalecenie sztabu`);
  // rozkład rodzajów urazu: więcej mięśniowych przy przeciążeniu (to samo losowanie w meczu i na treningu)
  const udzial = (n: number) => { let m = 0; for (let i = 0; i < n; i++) if (U.URAZ_PRZECIAZENIOWY.test(U.losujUraz(M, z).typ)) m++; return m / n; };
  ustawZiarno(53); const pPrz = udzial(3000);
  st.obc[z.id] = rek(Array(28).fill(40), 400) as never; ustawZiarno(53); const pOk = udzial(3000);
  ok(pPrz > pOk + 0.05, `udział urazów mięśniowych/ścięgien: ${(pOk * 100).toFixed(0)}% → ${(pPrz * 100).toFixed(0)}% przy przeciążeniu`);
  ok(/ustawWplywObciazen\(ryzykoObciazen\)/.test(czytaj("src/engine/generatorTreningu/obciazenia.ts")) && !/from "\.\/generatorTreningu/.test(czytaj("src/engine/urazy.ts")), "jeden mnożnik (ryzykoObciazen) — rejestracja bez cyklu importów; mecz.ts bez zmian (losujUraz woła każdy silnik)");
  ok(/losujUraz\(s, z, \{ ciezki: ciezka, murawa: domMurawa \}\)/.test(czytaj("src/engine/mecz.ts")) && /losujUraz/.test(czytaj("src/engine/generatorTreningu/rozliczenie.ts")), "to samo losowanie urazu w meczu (symulowanym i na żywo) i na treningu");
  // obie kariery: ten sam świat → ten sam wskaźnik
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: z.id } as never;
  ok(r6(OB.ryzykoUrazuZawodnika(Z, Z.zawodnicy[z.id])) === r6(OB.ryzykoUrazuZawodnika(M, z)) && /ryzykoUrazuZawodnika\(s, z0\)/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")), "ten sam wskaźnik w karierze menedżera i zawodnika (wspólny panel szatni)");
}

// ——— 121. P60 (2.1.20): trening przedmeczowy — wykonawcy SFG, bramkarz, wiedza o rywalu; ten sam plan indywidualny ———
async function sekcja121Przedmeczowe() {
  console.log("\n121. P60 — trening przed meczem: wykonawcy karnych/wolnych/rożnych i bramkarz → plan indywidualny; rywal: bramkarz i wykonawcy");
  const P = await import("../../src/engine/generatorTreningu/przedmeczowe");
  const SF = await import("../../src/engine/szatnia/sfg");
  const ST = await import("../../src/engine/generatorTreningu/stan");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[0].kluby[0];
  const lp = P.propozycjePrzedmeczowe(M);
  ok(lp.filter((x) => ["karne", "wolne", "rozne"].includes(x.cel)).length === 3 && lp.some((x) => x.cel === "ref") && lp.some((x) => x.cel === "jeden"), `propozycje: 3 wykonawców SFG + bramkarz (refleks, sam na sam) — ${lp.length}`);
  ok(lp.find((x) => x.cel === "karne")!.zid === (M.wykonawcy?.karne ?? SF.rankingSfg(M, M.mojKlub, "karne")[0].id), "wykonawca karnych = ustalenie trenera albo ranking SFG silnika");
  ST.stanTreningu(M);
  const e = P.zastosujPrzedmeczowa(M, lp[0]);
  ok(e === null && ST.stanTreninguOdczyt(M)!.indyw[lp[0].zid]?.um === lp[0].cel && P.propozycjePrzedmeczowe(M)[0].wPlanie, "zastosowanie = istniejący plan indywidualny (bez nowej mechaniki rozwoju)");
  const a = P.analizaRywalaSfg(M);
  ok(typeof a === "string" ? /skaut|analityk|meczu/.test(a) : (!!a.klub && !!a.bramkarz), `wiedza o rywalu tylko ze sztabem (skaut/analityk): ${typeof a === "string" ? a : `${a.klub} — bramkarz ${a.bramkarz}, karne ${a.karne}`}`);
  // kariera zawodnika: ten sam świat — propozycje dla postaci gracza (gdy jest wykonawcą) → trening 1:1 z fokusem
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: lp[0].zid } as never;
  ok(r6(P.propozycjePrzedmeczowe(Z).map((x) => [x.zid, x.cel])) === r6(P.propozycjePrzedmeczowe(M).map((x) => [x.zid, x.cel])), "ten sam świat → te same propozycje w obu karierach");
  const UI = czytaj("src/ui/trening/PanelPrzedmeczowy.tsx");
  ok(/rodzaj: "trening1na1", fokus: \{ umiej: p\.cel \}/.test(UI) && /<PanelPrzedmeczowy/.test(czytaj("src/ui/Trening.tsx")) && /<PanelPrzedmeczowy/.test(czytaj("src/ui/zawodnik/SzatniaZawodnika.tsx")), "jeden panel: menedżer — plan indywidualny, zawodnik — trening 1:1 z fokusem (Szatnia)");
  ok(!/Math\.random/.test(czytaj("src/engine/generatorTreningu/przedmeczowe.ts")), "bez losowania");
}

// ——— 122. P65 (2.1.20): testy okresu przygotowawczego z historią i porównaniem do poprzedniego — obie kariery ———
async function sekcja122TestyPrzygotowan() {
  console.log("\n122. P65 — testy przygotowań (Yo-Yo/beep, sprint 30 m, CMJ, tkanka tłuszczowa): historia przy zawodniku i porównanie");
  const H = await import("../../src/engine/generatorOkresuPrzygotowawczego/historiaTestow");
  ustawZiarno(6565); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Bartosz", nazwisko: "Testowy", dataUr: `04.04.${s.sezon - 20}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
  const zid = s.karieraZawodnika!.zawodnikId;
  let dni = 0; while (!(s.zawodnicy[zid].testyHist?.length) && dni++ < 60) dalejDzienZawodnika(s);
  const z = s.zawodnicy[zid]; const k = s.kluby[s.mojKlub];
  ok(!!z.testyHist?.length && k.zawodnicy.filter((id) => s.zawodnicy[id]?.testyHist?.length).length >= 10, `testy na starcie przygotowań: postać gracza i koledzy z historią (${dni} dni)`);
  const p1 = H.porownanieTestow(z);
  ok(p1.wiersze.length === 4 && p1.wiersze.every((w) => w.zmiana === null), "pierwszy test — bez porównania");
  const a = z.testyHist![0];
  z.testyHist!.unshift({ ...a, s: a.s - 1, yoyo: a.yoyo - 200, sprint30: a.sprint30 + 0.1, cmj: a.cmj + 2, tluszcz: a.tluszcz });
  const p2 = H.porownanieTestow(z);
  const w = (k2: string) => p2.wiersze.find((x) => x.klucz === k2)!;
  ok(w("yoyo").zmiana === 200 && w("yoyo").lepiej === true && w("sprint30").lepiej === true && w("cmj").lepiej === false && w("tluszcz").lepiej === null, "porównanie z poprzednim: Yo-Yo +200 m lepiej, sprint szybciej lepiej, skok niżej gorzej, bez zmiany — bez oceny");
  const x: Zawodnik = { ...z, testyHist: [] } as Zawodnik; for (let i = 0; i < 12; i++) H.zapiszTestyZawodnika(x, 2026 + i, "letni", { yoyo: 1000 + i, beep: "9.1", vo2: 45, tluszcz: 10, sprint30: 4.2, cmj: 40, ocena: "dobra", orzeczenie: "zdolny" });
  ok(x.testyHist!.length === H.MAKS_TESTOW && x.testyHist![H.MAKS_TESTOW - 1].yoyo === 1011, `historia ograniczona (${H.MAKS_TESTOW}), najnowszy na końcu; ten sam okres nadpisywany`);
  ok(/zapiszTestyZawodnika\(z, s\.sezon, o\.rodzaj/.test(czytaj("src/engine/generatorOkresuPrzygotowawczego/gra.ts")), "zapis w jednym miejscu — testyStartowe (każdy klub gracza, obie kariery)");
  ok(/<TestyPrzygotowan z=\{z\}/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /<TestyPrzygotowan z=\{z\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "ten sam blok w profilu zawodnika (menedżer) i profilu kariery zawodnika");
}

// ——— 123. P57 (2.1.20): nauka pozycji i słabszej nogi jako plan z postępem tydzień po tygodniu — obie kariery ———
async function sekcja123PlanNauki() {
  console.log("\n123. P57 — nauka pozycji i słabszej nogi: postęp co tydzień, tempo z silnika, tygodnie do końca, ten sam blok w obu karierach");
  const PN = await import("../../src/engine/generatorTreningu/planNauki");
  const TR = await import("../../src/engine/trening");
  ustawZiarno(5757); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Paweł", nazwisko: "Uczący", dataUr: `05.05.${s.sezon - 19}`, pozS: "SP", noga: "prawa", wzrost: 179, start: "amator", klubId: kl.klubId });
  const zid = s.karieraZawodnika!.zawodnikId; const z = s.zawodnicy[zid];
  z.naukaPozycji = { poz: "SO" as never, postep: 0 };
  const p0 = PN.planNauki(s, z);
  ok(!!p0.pozycja && p0.pozycja.tempo === Math.round(TR.tempoNauki(s, z) * 10) / 10 && p0.pozycja.tygodniDoKonca === Math.ceil(100 / p0.pozycja.tempo), `tempo = tempoNauki silnika (${p0.pozycja?.tempo}%/tydz.), tygodnie do końca: ${p0.pozycja?.tygodniDoKonca}`);
  for (let i = 0; i < 40; i++) { if (!s.zawodnicy[zid].naukaPozycji) break; dalejDzienZawodnika(s); }
  const z2 = s.zawodnicy[zid]; const h = z2.postepNauki ?? [];
  ok(h.length >= 3 && h.filter((x) => x.poz != null).length >= 2, `co tydzień zapis postępu (${h.length} tyg.): ${h.map((x) => x.poz ?? "—").join(" → ")}`);
  const pp = h.filter((x) => x.poz != null).map((x) => x.poz!); ok(pp.every((x, i) => !i || x >= pp[i - 1]), "postęp pozycji rośnie tydzień po tygodniu (trening drużyny w karierze zawodnika — ten sam silnik)");
  const p1 = PN.planNauki(s, z2);
  ok(p1.slabaNoga.poziom >= 1 && p1.slabaNoga.poziom <= 5 && p1.slabaNoga.doNastepnego >= 0 && p1.slabaNoga.doNastepnego <= 100 && p1.slabaNoga.hist.length === h.length, "słabsza noga: poziom 1–5 i postęp do kolejnego — z umiejętności silnika, historia tygodni");
  const x: Zawodnik = { ...z2, postepNauki: [] } as Zawodnik; for (let i = 0; i < 20; i++) PN.zapiszTydzienNauki(x, `t${i}`);
  ok(x.postepNauki!.length === PN.MAKS_HIST_NAUKI, `historia ograniczona do ${PN.MAKS_HIST_NAUKI} tygodni`);
  // kariera menedżera: ten sam świat i zawodnik → ten sam plan
  const M = JSON.parse(JSON.stringify(s)) as StanGry; delete (M as { karieraZawodnika?: unknown }).karieraZawodnika;
  ok(r6(PN.planNauki(M, M.zawodnicy[zid]).pozycja) === r6(PN.planNauki(s, z2).pozycja), "ten sam plan nauki pozycji w karierze menedżera i zawodnika");
  ok(/zapiszTydzienNauki\(z, k\)/.test(czytaj("src/engine/generatorTreningu/tydzien.ts")) && /<PlanNauki s=\{s\} z=\{z\}/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /<PlanNauki s=\{s\} z=\{z\} edycja/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "jeden zapis tygodnia (migawka generatora treningów) i ten sam blok w obu profilach");
}

// ——— 124. P58 (2.1.20): rozwój a minuty na właściwym poziomie — wskaźnik = formuła silnika, wypożyczenie vs ławka ———
async function sekcja124RozwojMinuty() {
  console.log("\n124. P58 — rozwój a minuty: wypożyczenie z grą daje więcej niż ławka; wskaźnik pokazuje wartość silnika (obie kariery)");
  const R = await import("../../src/engine/rownowaga/rozwoj");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.kolejka = 10;
  const mlody = Object.values(M.zawodnicy).find((z) => z.klubId && z.wiek <= 20 && M.kluby[z.klubId]?.poziom === 1)!;
  const stary = Object.values(M.zawodnicy).find((z) => z.klubId && z.wiek >= 26)!;
  for (const m of [0, 3, 7, 10]) { mlody.mecze = m; ok(Math.abs(R.mnoznikMinut(M, mlody) - (0.85 + 0.45 * Math.min(1, m / 10))) < 1e-9, `formuła minut bez zmian (${m}/10 meczów → ×${R.mnoznikMinut(M, mlody).toFixed(3)})`); }
  mlody.mecze = 0; const lawka = R.mnoznikRozwojuKlubu(M, mlody);
  const nizej = Object.values(M.kluby).find((k) => k.poziom === 3)!; const wyp = { ...mlody, klubId: nizej.id, mecze: 10 };
  const wypozyczenie = R.mnoznikRozwojuKlubu(M, wyp);
  ok(R.mnoznikMinut(M, wyp) / R.mnoznikMinut(M, mlody) > 1.5, `wypożyczenie do niższej ligi z grą co mecz: czynnik minut ×${R.mnoznikMinut(M, wyp).toFixed(2)} vs ławka w Ekstraklasie ×${R.mnoznikMinut(M, mlody).toFixed(2)} (łącznie ×${wypozyczenie.toFixed(2)} vs ×${lawka.toFixed(2)})`);
  ok(R.mnoznikMinut(M, stary) === 1 && !R.wskaznikRozwojuMinut(M, stary).objety, "od 22 lat minuty nie zmieniają tempa rozwoju (jak dotąd)");
  mlody.mecze = 3; const w = R.wskaznikRozwojuMinut(M, mlody);
  ok(w.teraz === Math.round(R.mnoznikMinut(M, mlody) * 100) / 100 && w.regularnie === 1.3 && w.lawka === 0.85 && w.udzial === 30, `wskaźnik = wartość silnika: teraz ×${w.teraz}, regularnie ×1,30, ławka ×0,85 (${w.udzial}% meczów)`);
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: mlody.id } as never;
  ok(r6(R.wskaznikRozwojuMinut(Z, Z.zawodnicy[mlody.id])) === r6(w), "ten sam wskaźnik w karierze menedżera i zawodnika");
  ok(/mn \*= mnoznikMinut\(s, z\);/.test(czytaj("src/engine/rownowaga/rozwoj.ts")) && /<RozwojMinuty s=\{s\} z=\{z\}/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /<RozwojMinuty s=\{s\} z=\{z\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "jedna formuła w silniku rozwoju (każdy klub) i ten sam blok w obu profilach");
}

// ——— 125. P59 (2.1.20): mentoring — cechy przechodzą na młodego, porywczy dojrzewa (charakter), DNA bez zmian ———
async function sekcja125Mentoring() {
  console.log("\n125. P59 — mentoring: para z silnika treningów, zmiana charakteru po dorównaniu mentorowi w opanowaniu, DNA (wygląd) bez zmian");
  const MT = await import("../../src/engine/generatorTreningu/mentoring");
  const ST = await import("../../src/engine/generatorTreningu/stan");
  const UM = await import("../../src/engine/umiejetnosci");
  const TZ = await import("../../src/engine/tozsamosc/rdzen");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[2].kluby[0]; ST.stanTreningu(M);
  const kad = M.kluby[M.mojKlub].zawodnicy.map((id) => M.zawodnicy[id]);
  const y = kad.find((z) => z.wiek <= 22)!, m = kad.find((z) => z.wiek >= 29)!;
  y.tozsamosc = { ...(y.tozsamosc ?? {}), charakter: "porywczy" }; m.tozsamosc = { ...(m.tozsamosc ?? {}), charakter: "cichy" };
  const { ustawMentora } = await import("../../src/engine/generatorTreningu/indywidualne");
  ok(ustawMentora(M, y.id, m.id) === null && MT.paryMentorskie(M).some((p) => p.mlodyId === y.id && p.cechy.length === 5), "para mentorska z planu treningu (warunki wieku i limity sztabu jak dotąd), cechy młodego vs mentora");
  const dna0 = y.dna;
  UM.rozwinUmiejetnosc(y, "opan", -50); ok(MT.tydzienMentoringu(M).length === 0 && TZ.charakterZawodnika(y) === "porywczy", "młody jeszcze słabszy w opanowaniu — charakter bez zmian");
  for (let i = 0; i < 60 && UM.um(y, "opan") < UM.um(m, "opan"); i++) UM.rozwinUmiejetnosc(y, "opan", 3);
  const w = MT.tydzienMentoringu(M);
  ok(w.length === 1 && TZ.charakterZawodnika(y) === "cichy" && y.dna === dna0, `dorównał mentorowi w opanowaniu → charakter mentora (cichy), DNA bez zmian: „${w[0]?.slice(0, 60)}…”`);
  ok(MT.tydzienMentoringu(M).length === 0, "zmiana raz (już nie porywczy)");
  // kariera zawodnika: postać gracza prosi o mentora / zostaje mentorem — ta sama funkcja ustawMentora
  const Z = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; Z.mojKlub = Z.ligi[2].kluby[0]; ST.stanTreningu(Z);
  const kz = Z.kluby[Z.mojKlub].zawodnicy.map((id) => Z.zawodnicy[id]); const mlodyZ = kz.find((z) => z.wiek <= 21)!, staryZ = kz.find((z) => z.wiek >= 30 && z.id !== mlodyZ.id)!;
  (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: mlodyZ.id } as never;
  ok(MT.poprosOMentora(Z, mlodyZ.id) === null && !!ST.stanTreninguOdczyt(Z)!.mentor[mlodyZ.id], "kariera zawodnika: prośba o mentora → najlepszy kandydat (kandydaciMentora)");
  ok(MT.zostanMentorem(Z, staryZ.id) === null && Object.values(ST.stanTreninguOdczyt(Z)!.mentor).includes(staryZ.id), "zostań mentorem → młody bez opiekuna");
  ok(/tydzienMentoringu\(s\)/.test(czytaj("src/engine/generatorTreningu/tydzien.ts")) && /<BlokMentoringu s=\{s\} zid=\{zid\}/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")), "jedna pętla tygodnia (klub gracza w obu karierach) i ten sam blok w panelu szatni");
}

// ——— 126. P62 (2.1.20): niepewny potencjał — przedział zamiast liczby, pewność rośnie z obserwacjami; zawodnik: trener i agent ———
async function sekcja126Potencjal() {
  console.log("\n126. P62 — potencjał jako przedział (formuła raportu skauta): sztab, skaut, „nieznany”; kariera zawodnika — trener i agent");
  const P = await import("../../src/engine/potencjalWidoczny");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[1].kluby[0];
  const moj = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy.find((id) => M.zawodnicy[id].wiek <= 20) ?? M.kluby[M.mojKlub].zawodnicy[0]];
  const obcy = M.zawodnicy[M.kluby[M.ligi[1].kluby[1]].zawodnicy[0]];
  const pm = P.potencjalWidoczny(M, moj)!;
  ok(pm.zrodlo === "sztab" && pm.od <= pm.do && pm.do - pm.od >= 2, `własny zawodnik: ocena sztabu ${pm.od}–${pm.do} (pewność ${pm.pewnosc}%)`);
  ok(Math.abs(pm.srodek - moj.potencjal) <= (pm.do - pm.od) / 2 + 1, "środek oceny w granicach błędu skauta (sztab może się mylić)");
  ok(r6(P.potencjalWidoczny(M, moj)) === r6(pm), "ocena deterministyczna — nie „skacze” przy odświeżeniu");
  ok(P.potencjalWidoczny(M, obcy) === null && P.tekstPotencjalu(M, obcy) === "?", "obcy bez raportu skauta — potencjał nieznany („?”)");
  (M.raportySkauta ??= {})[obcy.id] = { zId: obcy.id, sezon: M.sezon, kolejka: 0, obs: 3, ovrMin: 50, ovrMax: 54, potMin: 60, potMax: 64, ocena: "B", mocne: [], slabe: [], uwagi: [], cena: 1, pensja: 1 };
  ok(P.tekstPotencjalu(M, obcy) === "60–64" && P.potencjalWidoczny(M, obcy)!.zrodlo === "skaut", "obcy z raportem — przedział z raportu skauta");
  const w1 = P.polowaPrzedzialu(M, moj, 1, 1), w3 = P.polowaPrzedzialu(M, moj, 1, 3), w5 = P.polowaPrzedzialu(M, moj, 5, 3);
  ok(w1 > w3 && w3 >= w5, `pewność rośnie z obserwacjami i poziomem sztabu (połowa przedziału: ${w1} → ${w3} → ${w5})`);
  // kariera zawodnika: postać gracza — opinia trenera i agenta; koledzy — nieznani
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: moj.id, start: { sezon: Z.sezon } } as never;
  const op = P.opinieOPotencjale(Z, Z.zawodnicy[moj.id]);
  ok(op.trener.zrodlo === "trener" && op.agent.zrodlo === "agent" && P.potencjalWidoczny(Z, Z.zawodnicy[moj.id])!.zrodlo === "trener", `kariera zawodnika: trener ${op.trener.od}–${op.trener.do}, agent ${op.agent.od}–${op.agent.do}`);
  const kolega = Z.zawodnicy[Z.kluby[Z.mojKlub].zawodnicy.find((id) => id !== moj.id)!];
  ok(P.potencjalWidoczny(Z, kolega) === null, "kariera zawodnika: potencjał kolegów nieznany");
  const UI = ["src/ui/ProfilZawodnika.tsx", "src/ui/Transfery.tsx", "src/ui/Akademia.tsx", "src/ui/Sklad.tsx", "src/ui/Sztab.tsx", "src/ui/akademia/KartaWychowanka.tsx", "src/ui/akademia/Widoki.tsx", "src/ui/trening/ZakladkiTreningu.tsx", "src/ui/zawodnik/KarieraZawodnika.tsx"];
  const zle = UI.filter((f) => /Math\.floor\(z\.potencjal\)|ovrTxt\(z\.potencjal\)|potencjal=\{z\.potencjal\}/.test(czytaj(f)));
  ok(!zle.length, `UI bez dokładnej liczby potencjału (${UI.length} ekranów)${zle.length ? " — ZOSTAŁO: " + zle.join(", ") : ""}`);
  ok(/opinieOPotencjale\(s, z\)\.trener/.test(czytaj("src/engine/karieraZawodnika/selektory.ts")), "profil kariery zawodnika: prognoza = opinia trenera (nie przedział wokół prawdziwej liczby)");
}

// ——— 127. P64 (2.1.20): dieta, sen i regeneracja — sen z planu zawodnika w ankiecie wellness, wpływ na kondycję między meczami ———
async function sekcja127Regeneracja() {
  console.log("\n127. P64 — regeneracja: sen z planu diety i snu zasila wellness (obciążenia → ryzyko urazu), dieta zmienia kondycję dzień po dniu");
  const D = await import("../../src/engine/smaczki/dieta");
  const ST = await import("../../src/engine/generatorTreningu/stan");
  const SM = await import("../../src/engine/smaczki/stan");
  ustawZiarno(6464); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Robert", nazwisko: "Wyspany", dataUr: `06.06.${s.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId });
  const zid = s.karieraZawodnika!.zawodnikId;
  for (let i = 0; i < 25; i++) dalejDzienZawodnika(s);
  const g = D.regeneracjaZawodnika(s, zid);
  ok(!!g && g.sen > 3 && g.potrzeba >= 7, `postać gracza: plan „${g?.plan}”, sen ${g?.sen} h (potrzeba ${g?.potrzeba} h), kondycja ${g?.kondycjaDzien}/dzień`);
  const ob = ST.stanTreninguOdczyt(s)?.obc[zid];
  ok(!!ob && Math.abs(ob.sen / 10 - g!.sen) <= 0.4, `ankieta wellness pokazuje sen z planu zawodnika (${(ob?.sen ?? 0) / 10} h vs plan ${g?.sen} h)`);
  const o = SM.odczytSmaczkow(s)!.osoby[zid];
  const reg = (plan: string) => { o.dieta.plan = plan as never; return D.regeneracjaZawodnika(s, zid)!.kondycjaDzien; };
  const sw = reg("swobodna"), sp = reg("sportowa");
  ok(sp > sw && Math.abs((sp - sw) - (D.PLANY_DIETY.sportowa.reg - D.PLANY_DIETY.swobodna.reg)) < 0.011, `dieta sportowa vs swobodna: kondycja ${sw} → ${sp} dziennie (różnica = tabela planów)`);
  o.dieta.dlugSnu = 12; ok(D.regeneracjaZawodnika(s, zid)!.kondycjaDzien < sp, "dług snu obniża regenerację (ta sama formuła co dzień diety)");
  const M = JSON.parse(JSON.stringify(s)) as StanGry; delete (M as { karieraZawodnika?: unknown }).karieraZawodnika;
  ok(r6({ ...D.regeneracjaZawodnika(M, zid), decyduje: 0 }) === r6({ ...D.regeneracjaZawodnika(s, zid), decyduje: 0 }) && D.regeneracjaZawodnika(s, zid)!.decyduje, "ten sam odczyt w obu karierach; w karierze zawodnika decyduje gracz");
  ok(/ustawZrodloSnu\(/.test(czytaj("src/engine/smaczki/dieta.ts")) && !/from "\.\.\/smaczki/.test(czytaj("src/engine/generatorTreningu/obciazenia.ts")) && /regeneracjaZawodnika\(s, zid\)/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")), "rejestracja bez cyklu importów; regeneracja w panelu szatni (obie kariery)");
}

// ——— 128. P66 (2.1.20): kryzys mentalny po nieudanym meczu → spadek pewności i formy → psycholog / dobry mecz ———
async function sekcja128Kryzys() {
  console.log("\n128. P66 — kryzys: nota < 5 (próg mediów) → pewność −6, presja +5, forma −0,5; seria pogłębia; psycholog albo dobry mecz pomaga");
  const K = await import("../../src/engine/szatnia/kryzys");
  const N = await import("../../src/engine/szatnia/nastroj");
  const ST = await import("../../src/engine/generatorTreningu/stan");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[2].kluby[0];
  const z = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[2]]; z.forma = 1; delete z.nastroj; delete z.kryzys;
  const p0 = N.nastrojZawodnika(M, z.id).pewnosc;
  z.ocenaMeczu = 4.4; const w1 = K.poMeczuKryzys(M, [z.id]);
  ok(w1.length === 1 && K.wKryzysie(M, z) && z.forma === 0.5 && N.nastrojZawodnika(M, z.id).pewnosc < p0, `nieudany mecz (4,4): kryzys, forma 1 → 0,5, pewność ${p0} → ${N.nastrojZawodnika(M, z.id).pewnosc}`);
  K.poMeczuKryzys(M, [z.id]); ok(z.kryzys!.mecze === 2 && /seria/.test(z.kryzys!.powod), "drugi nieudany mecz z rzędu — kryzys się pogłębia (seria)");
  ok(/psycholog/.test(K.rozmowaZPsychologiem(M, z.id) ?? "") && K.wKryzysie(M, z), "bez psychologa w klubie — brak interwencji");
  ST.stanTreningu(M).psycholog = true; const pk = N.nastrojZawodnika(M, z.id).pewnosc;
  ok(K.rozmowaZPsychologiem(M, z.id) === null && !K.wKryzysie(M, z) && N.nastrojZawodnika(M, z.id).pewnosc > pk, "rozmowa z psychologiem kończy kryzys i podnosi pewność");
  const y = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[4]]; delete y.kryzys; y.ocenaMeczu = 4; K.poMeczuKryzys(M, [y.id]); y.ocenaMeczu = 7.4; const w3 = K.poMeczuKryzys(M, [y.id]);
  ok(!y.kryzys && /odzyskał/.test(w3[0] ?? ""), "dobry mecz (nota ≥ 7) kończy kryzys");
  const q = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[5]]; delete q.kryzys; q.ocenaMeczu = 5.2; ok(!K.poMeczuKryzys(M, [q.id]).length && !q.kryzys, "nota 5,2 („słabszy dzień”) — bez kryzysu");
  ok(/poMeczuKryzys\(s, \[\.\.\.s\.taktyka\.sklad\]\)/.test(czytaj("src/engine/szatnia/ustalenia.ts")) && /<BlokKryzysu s=\{s\} zid=\{zid\}/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")), "jeden hak po meczu klubu gracza (obie kariery, mecz symulowany i na żywo) i ten sam blok w panelu szatni");
  ok(!/Math\.random/.test(czytaj("src/engine/szatnia/kryzys.ts")), "bez losowania");
}

// ——— 129. P55 (2.1.20): rodzaj urazu zależy od mechanizmu (głowa, wślizg, sprint, zmęczenie) — jedno losowanie urazu ———
async function sekcja129MechanizmUrazu() {
  console.log("\n129. P55 — mechanizm urazu: gra głową → wstrząśnienia, odbiór → staw skokowy/kolano, szybkość → mięśnie dwugłowe, zmęczenie → mięśnie");
  const U = await import("../../src/engine/urazy");
  const UM = await import("../../src/engine/umiejetnosci");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[2].kluby[0];
  const baza = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[5]];
  const kopia = (zm: (z: Zawodnik) => void) => { const z = JSON.parse(JSON.stringify(baza)) as Zawodnik; z.id = baza.id + "x"; z.kondycja = 95; zm(z); return z; };
  const udzial = (z: Zawodnik, re: RegExp, n = 4000) => { ustawZiarno(55); let k = 0; for (let i = 0; i < n; i++) if (re.test(U.losujUraz(M, z).typ)) k++; return k / n; };
  // skrajni zawodnicy świata dla umiejętności (silnik rozwija umiejętności tylko w górę — porównujemy prawdziwe osoby)
  const swiat = Object.values(M.zawodnicy).filter((z) => z && z.at && z.poz !== "BR");
  const skr = (k: string) => { const l = [...swiat].sort((x, y) => UM.um(y, k as never) - UM.um(x, k as never)); const c = (z: Zawodnik) => { const q = JSON.parse(JSON.stringify(z)) as Zawodnik; q.id = z.id + "x"; q.kondycja = 95; q.podatnosc = 1; q.cechy = []; q.klubId = baza.klubId; return q; }; return [c(l[0]), c(l[l.length - 1])] as const; };
  const [gH, gL] = skr("glow");
  const a = udzial(gH, /wstrząśnienie/), b = udzial(gL, /wstrząśnienie/); ok(a > b * 1.3, `gra głową ${Math.round(UM.um(gH, "glow"))} vs ${Math.round(UM.um(gL, "glow"))}: wstrząśnienia ${(a * 100).toFixed(1)}% vs ${(b * 100).toFixed(1)}%`);
  const [oH, oL] = skr("odb");
  const c = udzial(oH, /stawu skokowego|więzadła|łąkotki/), d = udzial(oL, /stawu skokowego|więzadła|łąkotki/); ok(c > d * 1.2, `odbiór (wślizgi) ${Math.round(UM.um(oH, "odb"))} vs ${Math.round(UM.um(oL, "odb"))}: staw skokowy/więzadła ${(c * 100).toFixed(0)}% vs ${(d * 100).toFixed(0)}%`);
  const [sH, sL] = skr("szyb");
  const e = udzial(sH, /dwugłowego/), f = udzial(sL, /dwugłowego/); ok(e > f * 1.2, `szybkość (sprinty) ${Math.round(UM.um(sH, "szyb"))} vs ${Math.round(UM.um(sL, "szyb"))}: mięsień dwugłowy ${(e * 100).toFixed(1)}% vs ${(f * 100).toFixed(1)}%`);
  const zm = kopia((z) => { z.kondycja = 45; }), wy = kopia((z) => { z.kondycja = 95; });
  const g = udzial(zm, U.URAZ_PRZECIAZENIOWY), h = udzial(wy, U.URAZ_PRZECIAZENIOWY); ok(g > h, `zmęczenie (kondycja 45 vs 95): urazy mięśni/ścięgien ${(g * 100).toFixed(0)}% vs ${(h * 100).toFixed(0)}%`);
  const sr = kopia(() => {});
  ok(Math.abs(udzial(sr, /./) - 1) < 1e-9, "każde losowanie daje uraz (zmienia się rodzaj, nie częstość — tę liczy mecz.ts / trening)");
  const ur = U.losujUraz(M, gH); U.nadajUraz(M, gH, ur.typ, ur.dni); ok(!!gH.uraz?.mech && U.opisPowrotu(M, gH).includes(`(${gH.uraz!.mech})`), `mechanizm zapisany przy urazie i widoczny w opisie: „${U.opisPowrotu(M, gH).slice(0, 60)}…”`);
  ok(/losujUraz\(s, z, \{ ciezki: ciezka, murawa: domMurawa \}\)/.test(czytaj("src/engine/mecz.ts")) && /losujUraz\(s, s\.zawodnicy\[id\], \{ ciezki: ciezka, murawa: s\.kluby\[m\.dom\.klubId\]\?\.murawa \}\)/.test(czytaj("src/engine/meczNaZywo.ts")), "to samo losowanie w meczu symulowanym i na żywo (od 2.1.21 także murawa gospodarza na żywo — sekcja 135), obie kariery");
}

// ——— 130. P56 (2.1.20): rehabilitacja z decyzjami — operacja/zachowawczo, szybszy powrót z ryzykiem nawrotu, specjalista ———
async function sekcja130Rehabilitacja() {
  console.log("\n130. P56 — rehabilitacja: szybszy powrót do etapu pełnego treningu (ryzyko nawrotu ↑), specjalista (koszt wyjazdu), decyduje menedżer / zawodnik");
  const R = await import("../../src/engine/rehabilitacja");
  const U = await import("../../src/engine/urazy");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[2].kluby[0]; M.kluby[M.mojKlub].kasa = 1e7;
  const z = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[1]];
  U.nadajUraz(M, z, "naderwanie mięśnia dwugłowego uda", 30, false);
  const o = R.opcjeRehabilitacji(M, z)!; const do0 = z.uraz!.do;
  ok(!o.ciezki && o.decyduje && o.skrotDni === do0 - z.uraz!.pelny!, `opcje: pełna / szybsza (−${o.skrotDni} dni do etapu pełnego treningu)`);
  ok(/rehabilitacją/.test(R.wybierzRehabilitacje(M, z.id, "operacja") ?? ""), "lekki uraz — bez operacji (pełna albo szybsza rehabilitacja)");
  ok(R.wybierzRehabilitacje(M, z.id, "szybka") === null && z.uraz!.do === do0 - o.skrotDni && z.skrotRehab === o.skrotDni, "szybszy powrót: powrót w dniu pełnego treningu, zapamiętane skrócenie");
  ok(/zapadła/.test(R.wybierzRehabilitacje(M, z.id, "pelna") ?? ""), "decyzja raz na uraz");
  z.powrotPoUrazie = U.dzisiaj(M); const zR = { ...z, skrotRehab: 0 } as Zawodnik;
  ok(U.ryzykoNawrotu(M, z) > U.ryzykoNawrotu(M, zR), `ryzyko nawrotu po skróconej rehabilitacji: ×${U.ryzykoNawrotu(M, z).toFixed(2)} vs ×${U.ryzykoNawrotu(M, zR).toFixed(2)} (to samo okno 21 dni)`);
  const y = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[2]]; U.nadajUraz(M, y, "zerwanie więzadła krzyżowego przedniego", 200, true);
  const kasa0 = M.kluby[M.mojKlub].kasa, d0 = y.uraz!.do;
  ok(R.opcjeRehabilitacji(M, y)!.ciezki && R.wybierzRehabilitacje(M, y.id, "operacja") === null && y.uraz!.do === d0, "ciężki uraz: operacja — pełny czas przerwy (jak dotąd)");
  ok(R.konsultacjaSpecjalisty(M, y.id) === null && y.uraz!.do < d0 && M.kluby[M.mojKlub].kasa === kasa0 - R.kosztSpecjalisty(M) && /specjalisty/.test(M.wiadomosci[0].tekst), `specjalista: krótsza przerwa (${d0 - y.uraz!.do} dni), koszt wyjazdu ${R.kosztSpecjalisty(M)} zł`);
  ok(/już była/.test(R.konsultacjaSpecjalisty(M, y.id) ?? ""), "specjalista raz na uraz");
  const obcy = M.zawodnicy[M.kluby[M.ligi[2].kluby[1]].zawodnicy[0]]; U.nadajUraz(M, obcy, "stłuczenie", 5, false);
  ok(!R.opcjeRehabilitacji(M, obcy)!.decyduje && /klub zawodnika/.test(R.wybierzRehabilitacje(M, obcy.id, "szybka") ?? ""), "zawodnik innego klubu — decyduje jego klub (AI: pełna rehabilitacja)");
  const Z = JSON.parse(JSON.stringify(M)) as StanGry; (Z as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: y.id } as never;
  ok(R.opcjeRehabilitacji(Z, Z.zawodnicy[y.id])!.decyduje && !R.opcjeRehabilitacji(Z, Z.zawodnicy[z.id])!.decyduje, "kariera zawodnika: decyduje gracz o sobie (z lekarzem), nie o kolegach");
  ok(/<BlokRehabilitacji s=\{s\} zid=\{zid\}/.test(czytaj("src/ui/szatnia/PanelSzatni.tsx")), "ten sam blok w panelu szatni (obie kariery)");
}

// ——— 131. P61 (2.1.20): antydoping — jeden moduł (kontrole po meczu i poza zawodami, Lista, TUE, kary Kodeksu, ochrona danych) ———
async function sekcja131Antydoping() {
  console.log("\n131. P61 — antydoping: API engine/antydoping, lek na przeziębienie (S6) tylko w zawodach, TUE, kary wg Kodeksu, wynik widzi zawodnik i klub");
  const A = await import("../../src/engine/antydoping");
  const Z0 = await import("../../src/engine/smaczki/zasady");
  ok(A.sankcja("umyslne").min === 4 * 365 && A.sankcja("nieumyslne").min === 2 * 365 && A.sankcja("skazonyProdukt").min === 0 && A.sankcja("okreslona").max === 2 * 365, "kary wg Kodeksu: 4 lata / 2 lata / od nagany do 2 lat (substancja określona, skażony produkt)");
  ok(A.wynikProby({ kategorie: ["S6"], tue: [], rodzaj: "poMeczu" }).pozytywny && !A.wynikProby({ kategorie: ["S6"], tue: [], rodzaj: "pozaZawodami" }).pozytywny, "lek na przeziębienie (stymulant S6): pozytywny po meczu, poza zawodami — nie (zabroniony tylko w zawodach)");
  ok(!A.wynikProby({ kategorie: ["S6"], tue: ["S6"], rodzaj: "poMeczu" }).pozytywny, "wyłączenie terapeutyczne (TUE) — wynik nie jest naruszeniem");
  ok(A.wynikProby({ kategorie: ["S1"], tue: [], rodzaj: "pozaZawodami" }).pozytywny, "środek anaboliczny (skażona odżywka) — zabroniony zawsze");
  ok(A.szansaKontroli(1, "poMeczu", { reprezentant: true }) === Z0.SZANSA_KONTROLI[1] * 2 && A.szansaKontroli(5, "pozaZawodami") === 0 && A.szansaKontroli(5, "pozaZawodami", { reprezentant: true }) === Z0.SZANSA_KONTROLI[5], "częstość: po meczu wg szczebla (×2 reprezentant), poza zawodami — tylko grupa objęta kontrolami");
  const B = czytaj("src/engine/smaczki/badania.ts");
  ok(/from "\.\.\/antydoping"/.test(B) && /szansaKontroli\(poziomOsoby\(s, z\), rodzaj/.test(B) && /wynikProby\(/.test(B) && /sankcja\(/.test(B) && /"pozaZawodami"/.test(B), "dzień zawodnika (smaczki/badania — obie kariery) korzysta z modułu: kontrole po meczu i poza zawodami, próbka, kara");
  const M = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; M.mojKlub = M.ligi[0].kluby[0];
  const moj = M.zawodnicy[M.kluby[M.mojKlub].zawodnicy[0]], obcy = M.zawodnicy[M.kluby[M.ligi[0].kluby[1]].zawodnicy[0]];
  ok(A.widocznyWynik(M, moj, false) && !A.widocznyWynik(M, obcy, false) && A.widocznyWynik(M, obcy, true), "ochrona danych (menedżer): wynik własnego zawodnika — tak, cudzego — dopiero prawomocna kara");
  const K = JSON.parse(JSON.stringify(M)) as StanGry; (K as { karieraZawodnika?: unknown }).karieraZawodnika = { zawodnikId: moj.id } as never;
  const kolega = K.zawodnicy[K.kluby[K.mojKlub].zawodnicy[1]];
  ok(A.widocznyWynik(K, K.zawodnicy[moj.id], false) && !A.widocznyWynik(K, kolega, false), "ochrona danych (kariera zawodnika): swój wynik — tak, kolegi — nie");
  ok(/widocznyWynik\(s, z, false\)/.test(czytaj("src/engine/smaczki/index.ts")) && !/^import/m.test(czytaj("src/engine/antydoping/index.ts").replace(/^import (type )?\{[^}]*\} from "\.\.\/(types|smaczki\/zasady)";$/gm, "")), "widok „Zdrowie” z ochroną danych; moduł zależy tylko od typów i stałych (łatwy do podłączenia w hali i plaży)");
}

// ——— 132. P63 (2.1.20): choroby i infekcje sezonowe → kondycja i forma (obie kariery, dzień osoby smaczków) ———
async function sekcja132Choroby() {
  console.log("\n132. P63 — choroby: przeziębienia (średnio 2,5/rok, głównie jesień–zima) i grypa (7%/sezon) → kondycja i forma");
  const C = await import("../../src/engine/smaczki/choroby");
  const R = await import("../../src/engine/smaczki/rejestr");
  const rok = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce((a, m) => a + C.szansaPrzezieTydz(m) * 52 / 12, 0);
  ok(Math.abs(rok - C.CHOROBY.przezieRocznie) < 1e-9, `przeziębienia w roku: średnio ${rok.toFixed(2)} (źródło: 2–3 u dorosłych)`);
  ok(Math.abs(C.szansaPrzezieTydz(1) / C.szansaPrzezieTydz(7) - 3) < 1e-9, "sezon infekcji ×1,2 vs reszta roku ×0,4 — te same wagi co frekwencja na treningach");
  const grypa = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce((a, m) => a + C.szansaGrypyTydz(m) * 52 / 12, 0);
  ok(Math.abs(grypa - 0.07) < 1e-9 && C.szansaGrypyTydz(6) === 0, `grypa: ${(grypa * 100).toFixed(0)}% na sezon, tylko w sezonie infekcji`);
  ok(R.modulySmaczkow().some((m) => m.kod === "choroby") && /import "\.\/choroby"/.test(czytaj("src/engine/smaczki/moduly.ts")), "moduł zarejestrowany w dniu osoby smaczków (kariera zawodnika i kadra klubu gracza)");
  // prawdziwa kariera zawodnika przez jesień–zimę: infekcje pojawiają się w dzienniku i obniżają kondycję
  ustawZiarno(6363); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Michał", nazwisko: "Kichający", dataUr: `07.07.${s.sezon - 24}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
  const SM = await import("../../src/engine/smaczki/stan");
  let chor = 0; for (let i = 0; i < 200; i++) { dalejDzienZawodnika(s); const o = SM.odczytSmaczkow(s)!.osoby[s.karieraZawodnika!.zawodnikId]; const ch = o?.ext?.choroba as { d: number } | undefined; if (ch && ch.d === SM.dzienS(s)) chor++; }
  const o = SM.odczytSmaczkow(s)!.osoby[s.karieraZawodnika!.zawodnikId];
  ok(chor >= 0 && (o?.log ?? []).filter((w: { kod?: string; tekst?: string }) => /Przeziębienie|Grypa/.test(w.tekst ?? "")).length === chor, `200 dni kariery zawodnika: infekcje ${chor}× (każda z wpisem w dzienniku życia)`);
  ok(/CHOROBY\.przeziKondycja/.test(czytaj("src/engine/smaczki/choroby.ts")) && C.CHOROBY.przeziKondycja === -6 && C.CHOROBY.grypaKondycja === -12, "skutki = istniejące opcje decyzji „Choroba i lek” (kondycja −6 / −12, forma −0,2)");
}

async function sekcja133Przelozenia() {
  console.log("\n133. P95 — przełożenia meczów: aura, powołania do kadry (wniosek klubu, decyzja organu), puchary UEFA; jeden rejestr, obie kariery");
  const P = await import("../../src/engine/przelozeniaMeczow");
  const s = swiatMenedzera();
  ok(P.przelozeniaSezonu(s).wpisy.length === 0, "nowa gra: brak przełożeń");
  P.zapiszPrzelozenie(s, { powod: "kadra", organ: "organ prowadzący rozgrywki (PZPN)", opis: "powołani do reprezentacji: X (Polska)", zgoda: false });
  P.zapiszPrzelozenie(s, { powod: "aura", organ: "sędzia i organ prowadzący rozgrywki", opis: "aura", zgoda: true });
  (s as unknown as { uefa?: { przelozenia?: Record<string, number> } }).uefa = { ...((s as unknown as { uefa?: object }).uefa ?? {}), przelozenia: { [`${s.sezon}:7`]: 5, [`${s.sezon - 1}:3`]: 6 } };
  const w = P.przelozeniaSezonu(s);
  ok(w.wpisy.length === 3 && w.wpisy.some((x) => x.powod === "uefa" && x.kolejka === 7 && /piątek/.test(x.opis)), "rejestr + przesunięcia UEFA z kalendarza (tylko bieżący sezon)");
  ok(w.wpisy.some((x) => x.powod === "kadra" && !x.zgoda), "odmowa organu też zapisana (zgoda nie jest obowiązkowa)");
  for (let i = 0; i < 40; i++) P.zapiszPrzelozenie(s, { powod: "aura", organ: "o", opis: "o", zgoda: true });
  ok((s.przelozenia ?? []).length === P.MAKS_PRZELOZEN, "rejestr ograniczony do 30 wpisów");
  const sez = czytaj("src/engine/sezon.ts"), pow = czytaj("src/engine/generatorSwiataReprezentacji/powolania.ts");
  ok((sez.match(/zapiszPrzelozenie\(s, \{ powod: "aura"/g) ?? []).length === 2, "hak w obu gałęziach przełożenia z powodu aury (sezon.ts)");
  ok(/zapiszPrzelozenie\(s, \{ powod: "kadra"[^]*?zgoda \}\)/.test(pow), "hak we wniosku klubu o przełożenie (art. 18 regulaminów 1–3 ligi)");
  ok(/PanelPrzelozen/.test(czytaj("src/ui/Terminarz.tsx")) && /PanelPrzelozen/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "ten sam panel: terminarz menedżera i mecze kariery zawodnika");
  ok(/zawodnik nie może go złożyć sam/.test(czytaj("src/ui/mecz/PanelPrzelozen.tsx")), "kariera zawodnika: wniosek składa klub, nie zawodnik");
}

async function sekcja134TurniejHalowy() {
  console.log("\n134. P103 — przerwa zimowa: obozy zagraniczne (Turcja, Cypr) z kosztami; niższe ligi — lokalny turniej halowy i sparingi z sąsiadami");
  const O = await import("../../src/engine/generatorOkresuPrzygotowawczego/osrodki");
  const OB = await import("../../src/engine/generatorOkresuPrzygotowawczego/oboz");
  const T = await import("../../src/engine/generatorOkresuPrzygotowawczego/turniejHalowy");
  const zim = O.MIEJSCA.filter((m) => m.pory.includes("zima") && O.zagraniczne(m));
  ok(["Turcja", "Cypr"].every((kr) => zim.some((m) => m.kraj === kr && m.przelot)) && zim.every((m) => OB.kosztObozu(m, 10, 26, 1) > 0), `obozy zimowe za granicą z kosztem (osobodzień, przelot): ${[...new Set(zim.map((m) => m.kraj))].join(", ")}`);
  const s = swiatMenedzera();
  const niski = Object.values(s.kluby).find((k) => k.poziom >= 6 && !k.pozaLiga && !k.pozaPiramida && (k.zawodnicy?.length ?? 0) >= 12)!;
  const wysoki = Object.values(s.kluby).find((k) => k.poziom === 3)!;
  const kadra = (k: typeof niski) => k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const start = new Date(s.sezon, 11, 1);
  ok(T.planTurniejuHalowego(s, wysoki, "zima", start, 60, kadra(wysoki)) === null && T.planTurniejuHalowego(s, niski, "lato", start, 60, kadra(niski)) === null, "turniej halowy tylko zimą i tylko od poziomu 5 w dół");
  const p = T.planTurniejuHalowego(s, niski, "zima", start, 60, kadra(niski));
  ok(!!p && new Date(p.data).getMonth() === 0 && new Date(p.data).getDay() === 6 && p.rywale.length >= 2, `plan: sobota w styczniu (${p?.data}), rywale z okolicy: ${p?.rywale.map((x) => x.nazwa).join(", ")}`);
  const w = T.rozegrajTurniejHalowy(s, niski, p!); const w2 = T.rozegrajTurniejHalowy(s, niski, p!);
  const n = w.tabela!.length;
  ok(w.mecze!.length === (n * (n - 1)) / 2 && w.tabela!.reduce((a, x) => a + x.bz, 0) === w.tabela!.reduce((a, x) => a + x.bs, 0) && JSON.stringify(w) === JSON.stringify(w2), `każdy z każdym (${w.mecze!.length} meczów), tabela spójna, deterministycznie; klub: ${w.miejsceKlubu}. miejsce`);
  ok(p!.sklad.length <= T.TURNIEJ_HALOWY.sklad && p!.sklad.every((id) => !(s.zawodnicy[id].kontuzja > 0)), "skład bez kontuzjowanych");
  const g = czytaj("src/engine/generatorOkresuPrzygotowawczego/gra.ts");
  ok(/planTurniejuHalowego\(/.test(g) && /rozegrajTurniejHalowy\(/.test(g) && /karieraZawodnika \? \(h\.sklad\.includes/.test(g), "jeden silnik okresu: ten sam turniej w obu karierach (zawodnik widzi, czy jest w składzie)");
  const ui = czytaj("src/ui/SekcjeOkresu.tsx");
  ok(/Turniej halowy/.test(ui) && /dec && !hal\.mecze/.test(ui), "panel okresu: decyzja o zgłoszeniu tylko w karierze menedżera (zawodnik — odczyt)");
}

async function sekcja135WarunkiUrazow() {
  console.log("\n135. 2.1.21 (1) — aura i stan boiska → ryzyko urazu: ta sama formuła w meczu symulowanym i na żywo; murawa gospodarza w obu");
  const U = await import("../../src/engine/urazy");
  ok(U.mnoznikUrazuWarunkow() === 1 && U.mnoznikUrazuWarunkow(1, 1) === 1, "normalna aura i boisko: mnożnik 1 (kalibracja meczu bez zmian)");
  for (const [pg, bo] of [[0.9, 1], [0.8, 1.3], [1, 1.5], [0.7, 0.9]] as [number, number][]) {
    const oczek = (pg < 1 ? 1 + (1 - pg) * 2.2 : 1) * (1 + (bo - 1) * 0.6);
    ok(Math.abs(U.mnoznikUrazuWarunkow(pg, bo) - oczek) < 1e-12, `pogoda ${pg}, boisko ${bo}: ×${oczek.toFixed(3)} — jak kontuzjaMn w zagrajMecz`);
  }
  const mecz = czytaj("src/engine/mecz.ts"), live = czytaj("src/engine/meczNaZywo.ts"), pl = czytaj("src/engine/realizmMeczu/pogodaLive.ts");
  ok(/mnoznikUrazuWarunkow\(pogoda, boisko\)/.test(czytaj("src/engine/urazyMeczu.ts")) && /mnoznikUrazowMeczu\(s, dom\.klubId, gosc\.klubId, pog, opcje\?\.boisko \?\? 1\)/.test(mecz), "formuła aury i boiska w jednym miejscu (urazy.ts → urazyMeczu.ts), mecz.ts z niej korzysta");
  ok(/mnoznikUrazowMeczu\(s, m\.dom\.klubId, m\.gosc\.klubId, m\.realizm\?\.pogoda\?\.gole \?\? 1, m\.realizm\?\.pogoda\?\.kontuzje \?\? 1\)/.test(live), "mecz na żywo: ta sama aura i boisko w szansie urazu (od 2.1.22 przez urazyMeczu.ts — sekcja 139)");
  ok(/kontuzje: p\.kontuzje \?\? 1/.test(pl), "pogoda meczu na żywo niesie stan boiska (Pogoda.kontuzje) — ta sama wartość co boisko w kolejce");
  ok(/losujUraz\(s, s\.zawodnicy\[id\], \{ ciezki: ciezka, murawa: s\.kluby\[m\.dom\.klubId\]\?\.murawa \}\)/.test(live), "typ urazu na żywo zależy od murawy gospodarza (sztuczna) — jak w zagrajMecz");
  ok(/uMix\(wyk, \[\["karne"/.test(live) && /uMix\(gk, \[\["ref", 0\.5\], \["jeden", 0\.5\]\]\)/.test(live), "trening przedmeczowy karnych/bramkarzy (P60) działa w meczu przez umiejętności karne / refleks / sam na sam");
}

async function sekcja136NoweKluby() {
  console.log("\n136. 2.1.21 (2) #87 — nowe fikcyjne kluby co sezon w najniższej klasie 16 województw: pula, zgłoszenie, przegląd w obu karierach");
  const NK = await import("../../src/engine/noweKlubySwiata");
  const SZ = await import("../../src/engine/sezon");
  const D = await import("../../src/data/noweKluby");
  ok(Object.keys(D.PULA_MIEJSCOWOSCI).length === 16 && Object.values(D.PULA_MIEJSCOWOSCI).every((p) => p.length > 0), "pula prawdziwych miejscowości: wszystkie 16 województw");
  for (const [nazwa, s] of [["menedżer", swiatMenedzera()], ["zawodnik", (() => { ustawZiarno(8787); const w = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(w, "amator")[0]; return stworzKariereZawodnika(w, { imie: "Jan", nazwisko: "Zgłoszony", dataUr: `01.03.${w.sezon - 22}`, pozS: "SP", noga: "prawa", wzrost: 178, start: "amator", klubId: kl.klubId }); })()]] as [string, StanGry][]) {
    ok(NK.noweKlubySwiata(s).length === 0, `${nazwa}: start gry — brak klubów założonych w grze (kluby z danych nie są „nowe”)`);
    const ost = s.ligi.length - 1;
    const id = SZ.zalozNowyKlub(s, ost, 0);
    const k = id ? s.kluby[id] : undefined;
    ok(!!k && k.prawdziwy === false && k.zalozony === s.sezon + 1 && (k.poziom ?? 0) === ost + 1, `${nazwa}: zgłoszenie do najniższej klasy (${k?.nazwa ?? "—"}, ${s.ligi[ost].nazwa})`);
    ok(!!k?.herbWlasny || !!k?.herbProjekt, `${nazwa}: herb z generatora (unikalny klub)`);
    const lista = NK.noweKlubySwiata(s);
    ok(lista.length === 1 && lista[0].id === id && !!lista[0].woj && lista[0].miasto === k!.miasto, `${nazwa}: przegląd „Nowe kluby” pokazuje klub (${lista[0]?.miasto}, woj. ${lista[0]?.woj})`);
  }
  ok(/noweKlubySwiata\(s\)/.test(czytaj("src/ui/PrzegladLig.tsx")) && /PrzegladLig/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")), "ten sam przegląd lig (z nowymi klubami) w karierze menedżera i zawodnika");
}

async function sekcja137SztabLicencje() {
  console.log("\n137. 2.1.21 (3) #83 — sztab szkoleniowy: licencje wg Konwencji Trenerskiej UEFA i PZPN, wymogi szczebli, kluby AI, obie kariery");
  const RO = await import("../../src/engine/generatorSztabu/role");
  const L = await import("../../src/engine/licencje");
  const EF = await import("../../src/engine/generatorSztabu/efekty");
  ok(RO.ROLE.length >= 22, `role personelu: ${RO.ROLE.length}`);
  ok(JSON.stringify(RO.DEF.asystent.kw) === JSON.stringify(["bez uprawnień", "Grassroots C (PZPN)", "UEFA C", "UEFA B", "UEFA A", "UEFA Pro"]), "drabina trenerska: Grassroots C (PZPN) → UEFA C → B → A → Pro");
  ok(RO.DEF.bramkarzy.kw.includes("UEFA Goalkeeper B") && RO.DEF.bramkarzy.kw.includes("UEFA Goalkeeper A"), "licencje specjalistyczne bramkarzy: UEFA Goalkeeper B/A");
  ok(RO.DEF.koordynatorAkademii.kw.includes("UEFA Elite Youth A"), "licencja młodzieżowa: UEFA Elite Youth A (koordynator akademii)");
  ok(L.wymaganaLicencja(1, "PKO BP Ekstraklasa") === "PRO" && L.wymaganaLicencja(2, "Betclic 1. Liga") === "PRO", "Ekstraklasa i 1. Liga: UEFA Pro (uchwały PZPN)");
  const s = swiatMenedzera();
  const R: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
  const zle: string[] = []; let n = 0;
  for (const l of s.ligi) for (const id of l.kluby) { const k = s.kluby[id]; if (!k || id === s.mojKlub || !k.trenerLicencja) continue; n++;
    if (R[k.trenerLicencja] < R[L.wymaganaLicencja(l.poziom, l.nazwa, s.sciezka)]) zle.push(`${k.nazwa} (${k.trenerLicencja})`); }
  ok(n > 50 && zle.length <= 1, `kluby AI: ${n} pierwszych trenerów, poniżej wymogu ${zle.length}${zle.length ? ` — z danych klubu: ${zle.join(", ")} (zgłoszone)` : ""}`);
  const ai = s.ligi[0].kluby.find((id) => id !== s.mojKlub)!;
  const p = EF.personelKlubu(s, ai);
  ok(p.length > 0 && p.some((c) => c.rola === "asystent"), `sztab klubu AI (${s.kluby[ai].nazwa}): ${p.length} os. — ten sam katalog ról`);
  ok(/<Sztab s=\{o\}/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")), "kariera zawodnika: ten sam ekran sztabu (odczyt)");
}

async function sekcja138JedenOrganizmUI() {
  console.log("\n138. 2.1.21 (4) — „jeden organizm” w UI: ekrany kariery (trening, rozwój, zdrowie, kalendarz, świat) w karierze menedżera i zawodnika");
  const ui = pliki(path.join(GRA, "src/ui")).filter((f) => /\.tsx$/.test(f));
  const tekst = new Map(ui.map((f) => [f, fs.readFileSync(f, "utf8")]));
  const zaw = (f: string) => /src\/ui\/(zawodnik|karieraZawodnika)\//.test(f.replace(/\\/g, "/"));
  const gdzie = (c: string) => ui.filter((f) => !f.endsWith(`/${c}.tsx`) && new RegExp(`<${c}\\b`).test(tekst.get(f)!));
  // komponent → [czy w menedżerze, czy w zawodniku]; bloki szatni są w PanelSzatni (wspólny dla obu)
  const WSPOLNE = ["PanelSzatni", "PanelPrzedmeczowy", "TestyPrzygotowan", "PlanNauki", "RozwojMinuty", "PanelPrzelozen", "SekcjeOkresu", "PrzegladLig", "Sztab", "PierscienOVR"];
  const braki: string[] = [];
  for (const c of WSPOLNE) { const g = gdzie(c); if (!g.some((f) => !zaw(f)) || !g.some(zaw)) braki.push(`${c} (M: ${g.filter((f) => !zaw(f)).length}, Z: ${g.filter(zaw).length})`); }
  ok(!braki.length, `${WSPOLNE.length} wspólnych ekranów w obu karierach${braki.length ? ` — brak: ${braki.join(", ")}` : ""}`);
  const ps = czytaj("src/ui/szatnia/PanelSzatni.tsx");
  ok(["BlokMentoringu", "BlokKryzysu", "BlokRehabilitacji"].every((b) => new RegExp(`<${b}\\b`).test(ps)), "mentoring, kryzys i rehabilitacja — w PanelSzatni (wspólny)");
  const klucze = (f: string) => new Set([...czytaj(f).matchAll(/\{ key: "([a-zA-Z]+)"/g)].map((m) => m[1]));
  const m = klucze("src/ui/Wiecej.tsx"), z = klucze("src/ui/zawodnik/SwiatZawodnika.tsx");
  const tylkoM = [...m].filter((k) => !z.has(k)).sort();
  // tylko u menedżera: decyzje klubu (finanse, sponsorzy, sklep), trening drużyny, kariera trenera, gra wieloosobowa;
  // zawodnik ma własne odpowiedniki w zakładkach kariery (portfel, trening, dziennik)
  const ROLE_M = ["dziennik", "finanse", "kariera", "sklep", "sponsorzy", "trening", "wieluGraczy"];
  ok(tylkoM.every((k) => ROLE_M.includes(k)), `hub „Więcej” vs „Świat” zawodnika: tylko u menedżera ${tylkoM.join(", ") || "—"} (role klubu / własne zakładki zawodnika)`);
  ok(/export function kopiaDoOdczytu/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")), "ekrany menedżera w karierze zawodnika — na kopii stanu (te same dane świata, bez decyzji klubu)");
}

async function sekcja139ParytetUrazow() {
  console.log("\n139. 2.1.22 (1) — jedna ścieżka urazów: mecz symulowany i na żywo, te same pary, ta sama aura — liczba urazów na mecz w szumie na każdym szczeblu");
  const MZ = await import("../../src/engine/meczNaZywo");
  const ME = await import("../../src/engine/mecz");
  const UM = await import("../../src/engine/urazyMeczu");
  const mecz = czytaj("src/engine/mecz.ts"), live = czytaj("src/engine/meczNaZywo.ts");
  ok(/szansaUrazuDruzyny\(s, d\.klubId, kontuzjaMn\)/.test(mecz) && /mnoznikUrazowMeczu\(s, dom\.klubId, gosc\.klubId, pog, opcje\?\.boisko \?\? 1\)/.test(mecz) && /wagaPoszkodowanego\(s, p, dom\.klubId\)/.test(mecz) && /szansaCiezkiegoUrazu\(z\)/.test(mecz), "symulacja: szansa, mnożnik meczu, wybór poszkodowanego i ciężkość z urazyMeczu.ts");
  ok(/minutaRegulaminowa\(m\.polowa, m\.min\) && szansa\(szansaUrazuNaMinute\(szansaUrazuDruzyny\(s, z\.klubId, mnoznikUrazowMeczu\(/.test(live) && /wagaPoszkodowanego\(s, p, m\.dom\.klubId\)/.test(live) && !/naZywoNaMinute/.test(live), "na żywo: ta sama szansa na mecz rozłożona na 90 minut regulaminowych, ten sam wybór i ciężkość");
  ok(/ZDERZENIE_GLOW\.naMinute/.test(czytaj("src/engine/lista2Reszta/naZywo.ts")) && UM.urazyGlowyNaDruzyne() > 0, `wstrząśnienia ze zderzeń głowami (${UM.urazyGlowyNaDruzyne().toFixed(4)} / drużynę / mecz) z tej samej puli — bez podwójnego liczenia`);
  ustawZiarno(13939); const s = nowaGra("Parytet urazów", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const N = 120; const wyn: string[] = []; let sumS = 0, sumL = 0, zle = 0;
  const czysc = (ids: string[]) => { for (const id of ids) { const z = s.zawodnicy[id]; if (!z) continue; z.uraz = undefined; z.kontuzja = 0; z.urazy = 0; z.kondycja = 95; z.zawieszenie = 0; z.kartki = 0; z.powrotPoUrazie = undefined; } s.niedostepni = {}; };
  for (const l of s.ligi) {
    const [a, b] = l.kluby.filter((id) => id !== s.mojKlub); if (!a || !b) continue;
    const kadry = [...s.kluby[a].zawodnicy, ...s.kluby[b].zawodnicy];
    const pm = s.mojKlub; s.mojKlub = a; const zas = MZ.zasadyZmian(s); s.mojKlub = pm;
    let us = 0, ul = 0;
    for (let i = 0; i < N; i++) {
      czysc(kadry);
      const dA = { klubId: a, sklad: ME.autoSklad(s, a, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" as const }, dB = { klubId: b, sklad: ME.autoSklad(s, b, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" as const };
      const m = MZ.rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: dA, gosc: dB, zasady: zas }); MZ.dograjDoKonca(s, m); ul += m.urazy.length;
      const pw = m.realizm?.pogoda; czysc(kadry);
      ME.zagrajMecz(s, dA, dB, false, { pogoda: pw?.gole ?? 1, boisko: pw?.kontuzje ?? 1 }); // jak sezon.ts: ta sama aura i stan boiska
      us += kadry.filter((id) => s.zawodnicy[id]?.uraz).length;
    }
    const tol = 3 * Math.sqrt((us + ul) / 2) / N * Math.SQRT2; const d = (us - ul) / N;
    if (Math.abs(d) > tol) zle++; sumS += us; sumL += ul;
    wyn.push(`L${l.poziom} ${(us / N).toFixed(2)}/${(ul / N).toFixed(2)}`);
  }
  ok(zle === 0, `urazy na mecz symulacja/na żywo (${N} par): ${wyn.join(", ")} — każdy szczebel w granicy 3σ`);
  const n = wyn.length * N; ok(Math.abs(sumS - sumL) / n <= 3 * Math.sqrt((sumS + sumL) / 2) / n * Math.SQRT2, `łącznie: ${(sumS / n).toFixed(3)} vs ${(sumL / n).toFixed(3)} urazu na mecz (różnica w szumie)`);
}

async function sekcja230LicencjeAI() {
  console.log("\n230. 2.1.22 (2) — licencje pierwszych trenerów klubów AI: ta sama reguła co dla gracza (P.21: 30 dni w Ekstraklasie i 1. Lidze; zgoda warunkowa niżej), co kolejkę, obie kariery");
  const T = await import("../../src/engine/karuzelaTrenerska/tymczasowi");
  const L = await import("../../src/engine/licencje");
  const R: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
  ok(/kontrolaLicencjiAI\(s\); \/\/ 2\.1\.22/.test(czytaj("src/engine/karuzelaTrenerska/tymczasowi.ts")) && /trenerzyWTrakcie\(s\);/.test(czytaj("src/engine/sezon.ts")), "hak: tydzienTymczasowych → kontrolaLicencjiAI, wołane w zagrajKolejke (wspólne dla obu karier)");
  const swiaty: [string, StanGry][] = [["menedżer", (() => { ustawZiarno(23023); return nowaGra("Licencje", SCIEZKI.find((x) => x.id === SCIEZKA)!); })()],
    ["zawodnik", (() => { ustawZiarno(23023); const w = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(w, "amator")[0]; return stworzKariereZawodnika(w, { imie: "Adam", nazwisko: "Licencyjny", dataUr: `02.02.${w.sezon - 21}`, pozS: "SP", noga: "lewa", wzrost: 181, start: "amator", klubId: kl.klubId }); })()]];
  for (const [nazwa, s] of swiaty) {
    const ponizej = () => s.ligi.flatMap((l) => l.kluby.filter((c) => c !== s.mojKlub && s.kluby[c]?.trenerLicencja && R[s.kluby[c].trenerLicencja!] < R[L.wymaganaLicencja(l.poziom, l.nazwa, s.sciezka)]));
    const start = ponizej(); const k0 = s.kolejka;
    const zmiany: { k: number; t: string }[] = [];
    for (let k = k0; k < k0 + 34; k++) { s.kolejka = k; for (const t of T.kontrolaLicencjiAI(s)) zmiany.push({ k: k - k0, t }); }
    const ile = new Map<string, number>(); for (const z of zmiany) { const n = z.t.split(":")[0]; ile.set(n, (ile.get(n) ?? 0) + 1); }
    ok(start.length === 0 || zmiany.length > 0, `${nazwa}: na starcie poniżej wymogu ${start.length} (${start.map((c) => s.kluby[c].nazwa).join(", ") || "—"}) — dane startowe bez zmian, regułę stosuje gra`);
    ok(ponizej().length === 0, `${nazwa}: po rundzie i sezonie — wszyscy pierwsi trenerzy AI spełniają wymóg`);
    ok([...ile.values()].every((x) => x === 1), `${nazwa}: każdy klub wymienia trenera najwyżej raz (rynek trenerów daje wymaganą licencję)`);
    const odra = zmiany.find((z) => /Betclic 1\. Liga/.test(z.t));
    ok(!odra || odra.k === 4, `${nazwa}: 1. Liga — zmiana po 30 dniach (≈ 4 kolejki, P.21)${odra ? `: „${odra.t.slice(2, 110)}…”` : ""}`);
  }
}

async function sekcja231PoprawkiE2E() {
  console.log("\n231. 2.1.22 (3) — poprawki z testu E2E w przeglądarce (4 kariery): noty w sparingu, opieka po faulu z nazwiskiem, rozegrane kolejki");
  const SR = await import("../../src/engine/sparingRelacja");
  ustawZiarno(23123); const s = nowaGra("Sparing", SCIEZKI.find((x) => x.id === SCIEZKA)!); s.mojKlub = s.ligi[0].kluby[0]; const k = s.kluby[s.mojKlub];
  const graja = k.zawodnicy.slice(0, 16); for (const id of graja) s.zawodnicy[id].forma = 0; // start sezonu: forma 0
  const ryw = s.ligi[0].kluby.find((id) => id !== s.mojKlub)!;
  SR.zapiszRelacjeSparingu(s, ryw, true, 2, 1, [graja[10], graja[10]], "Sparing", graja);
  const oc = s.relacjaPuchar!.w.oceny!; const rozne = new Set(oc.map((o) => o.ocena)).size;
  ok(oc.length === graja.length && rozne >= 5, `sparing: ${oc.length} not, ${rozne} różnych (dotąd przy formie 0 — jedna nota dla całej drużyny)`);
  const strz = oc.find((o) => o.id === graja[10])!.ocena, sr = oc.filter((o) => o.id !== graja[10]).reduce((a, o) => a + o.ocena, 0) / (oc.length - 1);
  ok(strz > sr, `strzelec dwóch goli wyżej niż średnia drużyny (${strz} vs ${sr.toFixed(2)})`);
  ok(/WAGI_SYM/.test(czytaj("src/engine/sparingRelacja.ts")) && !/6\.2 \+ \(z\.forma/.test(czytaj("src/engine/sparingRelacja.ts")), "nota w sparingu z wag meczu symulowanego (rozbicieNoty: WAGI_SYM = mecz.ts, parytet 92)");
  ok(/z\.typ === "przepis" \? \(zaw && \/\^opatrywany\/\.test\(z\.opis\) \? `\$\{nazw\} — \$\{z\.opis\}`/.test(czytaj("src/ui/mecz/Relacja.tsx")), "przebieg meczu: „opatrywany na boisku…” z nazwiskiem zawodnika");
  ok(/Rozegrane kolejki: \{d\.liga\.kolejka\} z \{d\.liga\.kolejek\}/.test(czytaj("src/ui/KafelkiPulpitu.tsx")), "kafelek Liga: „Rozegrane kolejki: X z Y” (nagłówek pokazuje następną kolejkę)");
  ok(/Math\.round\(p\.waga\)/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /Math\.round\(z\.waga\)/.test(czytaj("src/ui/PodgladKlubuEuro.tsx")), "waga w kg zaokrąglona (było „78.59 kg” z kropką)");
}

async function sekcja232Muzyka() {
  console.log("\n232. 2.1.22 — muzyka w menu: jeden globalny menedżer (start przy geście, wznawianie po tle, wyciszenia z licznikiem), bez start/stop w ekranach");
  const ui = pliki(path.join(GRA, "src/ui")).filter((f) => /\.tsx?$/.test(f) && !f.endsWith(`${path.sep}muzyka.ts`));
  const zStartem = ui.filter((f) => /\bstartMuzyki\(|\bstopMuzyki\(/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(GRA, f));
  ok(!zStartem.length, `żaden ekran nie startuje/zatrzymuje muzyki${zStartem.length ? ` — ${zStartem.join(", ")}` : ""}`);
  const app = czytaj("App.tsx"), mz = czytaj("src/ui/muzyka.ts");
  ok(/zainstalujMuzyke\(\)/.test(app) && !/startMuzyki/.test(app), "App.tsx: zainstalujMuzyke() — jeden menedżer w korzeniu aplikacji");
  ok(["pointerdown", "touchend", "click", "keydown"].every((e) => mz.includes(`"${e}"`)) && /visibilitychange/.test(mz) && /c\.resume\(\)/.test(mz), "gest w dowolnym miejscu i powrót karty z tła wznawiają kontekst audio (iOS: suspended/interrupted)");
  ok(/const WYPRZEDZENIE = 1\.2;/.test(mz) && /while \(nastepnyCzas < c\.currentTime - 0\.02\)/.test(mz), "planowanie 1,2 s naprzód + pomijanie zaległych kroków po przestoju (ciężki ekran nie urywa muzyki)");
  const M = await import("../../src/ui/muzyka");
  M.wycisz(true); M.wycisz(true); M.wycisz(false); const w1 = M.stanMuzyki().wyciszenia; M.wycisz(false); M.wycisz(false);
  ok(w1 === 1 && M.stanMuzyki().wyciszenia === 0, "wyciszenie z licznikiem: mecz + trening na żywo nie odciszają muzyki za wcześnie, licznik nie schodzi poniżej 0");
}

async function sekcja233ParytetZmeczenia() {
  console.log("\n233. 2.1.22 — jedno zmęczenie meczowe: symulacja i na żywo (90 min regulaminowych, murawa, sztab, przerwa wliczona) — 9 szczebli w 3σ");
  const MZ = await import("../../src/engine/meczNaZywo");
  const ME = await import("../../src/engine/mecz");
  const ZM = await import("../../src/engine/zmeczenieMeczu");
  const mecz = czytaj("src/engine/mecz.ts"), live = czytaj("src/engine/meczNaZywo.ts");
  ok(/los\(12, 22\) \* mnoznikZmeczenia\(s, z, d\.klubId, domMurawa, intens\)/.test(mecz) && /minutaRegulaminowa\(m\.polowa, m\.min\)\) for \(const id of z\.naBoisku\) \{ const p = s\.zawodnicy\[id\]; if \(p\) p\.kondycja = Math\.max\(25, p\.kondycja - spadekNaMinute\(los\(12, 22\), mnoznikZmeczenia\(/.test(live), "oba silniki: mnożnik z zmeczenieMeczu.ts; na żywo tylko minuty regulaminowe");
  ok(Math.abs(ZM.spadekNaMinute(17, 1) * 90 - ZM.REGENERACJA_PRZERWY - 17) < 1e-9, "suma 90 minut minus regeneracja w przerwie = spadek z meczu symulowanego");
  ok(!/naZywoNaMinute/.test(czytaj("src/engine/kalibracja.ts")), "nieużywana stała KALIBRACJA.urazy.naZywoNaMinute usunięta");
  ustawZiarno(23323); const s = nowaGra("Parytet zmęczenia", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const wyn: string[] = []; let zle = 0;
  for (const l of s.ligi) {
    const [a, b] = l.kluby.filter((id) => id !== s.mojKlub); if (!a || !b) continue;
    const ids = [...s.kluby[a].zawodnicy, ...s.kluby[b].zawodnicy];
    const czysc = () => { for (const id of ids) { const z = s.zawodnicy[id]; z.kondycja = 95; z.uraz = undefined; z.kontuzja = 0; z.zawieszenie = 0; z.kartki = 0; } s.niedostepni = {}; };
    const pm = s.mojKlub; s.mojKlub = a; const zas = MZ.zasadyZmian(s); s.mojKlub = pm;
    const roz: number[] = [];
    for (let i = 0; i < 25; i++) {
      czysc(); const dA = { klubId: a, sklad: ME.autoSklad(s, a, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" as const }, dB = { klubId: b, sklad: ME.autoSklad(s, b, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" as const };
      const xi = [...dA.sklad, ...dB.sklad];
      const m = MZ.rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: dA, gosc: dB, zasady: zas }); const chl = (m.chlodzenie ?? []).length; MZ.dograjDoKonca(s, m);
      const pelni = xi.filter((id) => m.dom.naBoisku.includes(id) || m.gosc.naBoisku.includes(id)); if (chl || !pelni.length) continue; // pełne 90 min, bez schłodzenia w upale (tylko na żywo)
      const kL = pelni.reduce((x, id) => x + s.zawodnicy[id].kondycja, 0) / pelni.length;
      czysc(); ME.zagrajMecz(s, dA, dB, false, {}); roz.push(pelni.reduce((x, id) => x + s.zawodnicy[id].kondycja, 0) / pelni.length - kL);
    }
    const sr = roz.reduce((x, y) => x + y, 0) / roz.length, sd = Math.sqrt(roz.reduce((x, y) => x + (y - sr) ** 2, 0) / Math.max(1, roz.length - 1));
    if (!roz.length || Math.abs(sr) > 3 * sd / Math.sqrt(roz.length) + 0.3) zle++;
    wyn.push(`L${l.poziom} ${sr >= 0 ? "+" : ""}${sr.toFixed(2)}`);
  }
  ok(zle === 0, `kondycja po meczu (symulacja − na żywo, grający 90 min): ${wyn.join(", ")} — każdy szczebel w 3σ`);
}

async function sekcja234KadryProtokolu() {
  console.log("\n234. 2.1.22 (3) — audyt danych: kadra AI wypełnia protokół szczebla (11 + rezerwowi z przepisu PZPN/ZPN), jedna reguła zmian szczebla");
  const ZM = await import("../../src/engine/zmiany");
  const MZ = await import("../../src/engine/meczNaZywo");
  ustawZiarno(23423); let s = swiatDlaKreatora(SCIEZKA); const kl = klubyStartowe(s, "amator")[0];
  s = stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Protokołowy", dataUr: `01.01.${s.sezon - 20}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
  const zz = MZ.zasadyZmian(s), zs = ZM.zmianySzczebla(s, s.kluby[s.mojKlub].poziom);
  ok(zz.lawka === zs.lawka && zz.limit === zs.limit && zz.powrotne === zs.powrotne, `zasady meczu na żywo = zmianySzczebla (ławka ${zs.lawka}, zmiany ${zs.limit === 99 ? "bez limitu" : zs.limit})`);
  ok(ZM.kadraProtokolu(s, 1) === 23 && ZM.kadraProtokolu(s, 4) === 20, "Ekstraklasa: 11 + 12 rezerwowych; 2.–3. Liga: 11 + 9 (PZPN)");
  const pierwsze = (l: { kluby: string[]; poziom: number }) => l.kluby.filter((id) => !s.kluby[id].rezerwaDla && id !== s.mojKlub);
  const ponizej = () => s.ligi.flatMap((l) => pierwsze(l).filter((id) => s.kluby[id].zawodnicy.length < ZM.kadraProtokolu(s, l.poziom)));
  const start = ponizej().length; for (let d = 0; d < 60; d++) dalejDzienZawodnika(s);
  const po = ponizej(); const glebokie = po.filter((id) => s.kluby[id].zawodnicy.length < ZM.kadraProtokolu(s, s.kluby[id].poziom) - 1);
  const wszystkie = s.ligi.reduce((a, l) => a + pierwsze(l).length, 0);
  ok(po.length <= Math.ceil(wszystkie * 0.05) && !glebokie.length, `pierwsze zespoły AI poniżej pełnego protokołu: start ${start} → po 60 dniach ${po.length}/${wszystkie} (≤ 5%, najwyżej o 1 — między cotygodniowymi kontrolami)`);
  const eks = s.ligi[0].kluby.filter((id) => id !== s.mojKlub);
  const mt = MZ.rozpocznijMeczNaZywo(s, eks[0], eks[1], { tlo: true });
  ok(mt.zasady.lawka === 12 && mt.zasady.limit === 5 && s.kluby[s.mojKlub].poziom > 1, `mecz tła Ekstraklasy (gracz w ${s.ligi[s.kluby[s.mojKlub].poziom - 1].nazwa}): przepisy Ekstraklasy — ławka ${mt.zasady.lawka}, zmiany ${mt.zasady.limit} (dotąd szczebel gracza)`);
  const sz = czytaj("src/engine/sezon.ts");
  ok(/const min = Math\.max\(MIN_KADRA_AI, kadraProtokolu\(s, k\.poziom\)\)/.test(sz) && /k\.zawodnicy\.length > Math\.max\(16, kadraProtokolu\(s, k\.poziom\)\)\); \/\/ 2\.1\.22: sprzedający/.test(sz) && /kadraProtokolu\(s, k\.poziom\)\) \|\| bramkarze/.test(czytaj("src/engine/aktualizacjaSwiata/index.ts")), "uzupełnianie, minimum kadry i sprzedaż AI — ten sam próg protokołu");
}

async function sekcja235MagazynPauza() {
  console.log("\n235. 2.1.22 (partia 6) — magazyn (trwałość, wyczyszczenie pamięci, pobieranie z postępem, instalacja na iPhonie) i menu pauzy meczu");
  const mg = czytaj("src/ui/magazyn/magazyn.ts"), app = czytaj("App.tsx");
  ok(/navigator\.storage|n\?\.storage\?\.persist\?\.\(\)/.test(mg) && /estimate/.test(mg) && /strazMagazynu\(\)/.test(app) && /poprosOTrwalosc\(\)/.test(app), "App.tsx: kontrola magazynu przy starcie i prośba o trwałość przy pierwszym geście");
  ok(/__dz-znacznik-magazynu/.test(mg) && /postMessage\("DOCIAGNIJ"\)/.test(mg), "wyczyszczenie pamięci wykrywane znacznikiem w pamięci plików → ciche ponowne pobranie (DOCIAGNIJ)");
  ok(/<PodpowiedzInstalacji \/>/.test(czytaj("src/ui/MenuGlowne.tsx")), "menu: podpowiedź instalacji na iPhonie (tylko Safari poza ekranem początkowym)");
  ok(/export async function pobierzZasoby/.test(mg) && /export function PasekPobierania/.test(czytaj("src/ui/magazyn/PasekPobierania.tsx")), "API pobierania zasobów meczu/stadionu z postępem (dla scen 3D)");
  const mp = czytaj("src/ui/mecz/MenuPauzy.tsx"), mz = czytaj("src/ui/MeczNaZywo.tsx");
  ok(/zmienTaktyke\(s, m, \{ formacja: wybrana \}\)/.test(mp) && /disabled=\{!decyduje\}/.test(mp), "formacja zmienia się tylko po „Zastosuj” menedżera (ten sam mechanizm co zakładka Taktyka)");
  ok(/<MenuPauzy s=\{s\} m=\{m\} decyduje=\{!trenerAI\}/.test(mz) && /accessibilityLabel="Menu pauzy"/.test(mz), "mecz na żywo: przycisk ☰ otwiera menu pauzy, „Wznów” gra dalej");
  ok(!/Komentatorzy|Mini mapa|Tor podania/.test(mp), "menu bez atrap: tylko działające ustawienia (HUD i sterowanie — z meczem granym)");
  ok(/siatkaFormacji\(s, moj\.formacja\)/.test(mp) && /przydzielSloty\(s, moj\.naBoisku, moj\.formacja\)/.test(mp) && /<BoiskoGrafika/.test(mp) && /<KartaBoisko/.test(mp), "skład w pauzie: wspólne boisko i karty, rozstawienie wg slotów formacji (jak „Ustaw skład”)");
  // poprawki po 1. odrzuceniu (tło, portrety, układ)
  const tw = czytaj("src/ui/Twarz.tsx");
  ok(/backdropFilter: "blur\(/.test(mp) && /WebkitBackdropFilter/.test(mp) && /rgba\(5,9,18,0\.62\)/.test(mp) && !/backgroundColor: "#070b14"/.test(mp), "tło pauzy: zatrzymany mecz prześwituje przyciemniony i rozmyty (jedna warstwa CSS), bez pełnego panelu");
  const rz = czytaj("src/ui/magazyn/Rozgrzewka.tsx");
  ok(/<WstepnePortrety s=\{s\} ids=/.test(mz) && /export \{ WstepnePortrety \} from "\.\.\/magazyn\/Rozgrzewka"/.test(mp) && /export function WstepnePortrety/.test(rz) && /<TwarzZawodnika key=\{id\}/.test(rz), "portrety składu i ławki pieczone od otwarcia meczu (ukryte TwarzZawodnika — ten sam klucz pamięci co karty)");
  ok(/portretyGotowe = dnaXI\.every\(portretGotowy\)/.test(mp) && /Wczytuję portrety…/.test(mp) && /export const portretGotowy/.test(tw) && /zglosPortretGotowy\(dna\)/.test(tw), "skład w pauzie pokazuje karty dopiero z gotowymi portretami — nigdy sylwetek");
  ok(/PAUZA · \{m\.min\}'/.test(mp) && /<Herb klub=\{kd\}/.test(mp) && /<Herb klub=\{kg\}/.test(mp) && /<ScrollView style=\{\{ flex: 1 \}\}/.test(mp) && !/justifyContent: "center" \}\}>\n\s*<Pasek/.test(mp), "nagłówek PAUZA + drużyny, herby i wynik na każdej zakładce; treść przyklejona do góry, przewijana na niskim ekranie");
  ok(/rotate: "90deg"/.test(mp) && /poziomo \? Math\.min\(height - 175/.test(mp), "poziom: boisko składu obrócone i dopasowane do wysokości (karty bez nakładania)");
}

async function sekcja236Planer() {
  console.log("\n236. 2.1.22 (partia 7) — wspólny planer prac w bezczynności (priorytety, jedna ciężka praca na slot, słaby profil)");
  const P = await import("../../src/ui/magazyn/planer");
  // sztuczne środowisko: sloty bezczynności odpalamy ręcznie, zegar przesuwają same prace
  let zegar = 0, ukryta = false, slaby = false; const sloty: ((d: { timeRemaining(): number; didTimeout: boolean }) => void)[] = []; const odl: (() => void)[] = [];
  const srod = (z: object = {}) => { zegar = 0; sloty.length = 0; odl.length = 0; P.ustawSrodowiskoPlanera({ idle: (f) => { sloty.push(f); return 1; }, czas: () => zegar, ukryta: () => ukryta, slaby: () => slaby, odlozenie: (f) => { odl.push(f); }, klatka: (f) => f(), ...z }); };
  const slot = (ms = 50) => { const f = sloty.shift(); if (!f) return false; const t0 = zegar; f({ timeRemaining: () => Math.max(0, ms - (zegar - t0)), didTimeout: false }); return true; };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  srod(); const log: string[] = [];
  for (const n of ["a", "b", "c"]) P.zaplanuj(() => { log.push(n); zegar += 40; });
  slot(); ok(log.join() === "a", `jedna ciężka praca na slot (${log.join()})`); slot(); slot(); ok(log.join() === "a,b,c", "kolejne ciężkie w kolejnych slotach, w kolejności dodania");
  srod(); log.length = 0;
  for (let i = 0; i < 10; i++) P.zaplanuj(() => { log.push(`l${i}`); zegar += 3; }, { ciezka: false });
  slot(12); ok(log.length >= 3 && log.length <= 4, `lekkie prace dobierane, dopóki w slocie zostają ≥ 2 ms (${log.length} w 12 ms)`);
  while (slot(12)) { /* reszta */ } ok(log.length === 10, "wszystkie lekkie wykonane w kolejnych slotach");
  srod(); log.length = 0;
  P.zaplanuj(() => { log.push("zalegla"); }, { priorytet: P.ZALEGLE }); P.zaplanuj(() => { log.push("zwykla"); }); P.zaplanuj(() => { log.push("pilna"); }, { priorytet: P.PILNE });
  slot(); slot(); slot(); ok(log.join() === "pilna,zwykla,zalegla", `kolejka priorytetów PILNE → ZWYKLE → ZALEGLE (${log.join()})`);
  srod(); let n1 = 0; const a1 = P.zaplanuj(() => ++n1, { klucz: "k" }), a2 = P.zaplanuj(() => ++n1, { klucz: "k", priorytet: P.PILNE });
  slot(); await tick(); ok(n1 === 1 && a1.wynik === a2.wynik && (await a2.wynik) === 1, "ten sam klucz — jedna praca, ta sama obietnica");
  srod(); log.length = 0; let rozw!: () => void;
  P.zaplanuj(() => new Promise<void>((r) => { log.push("async1"); rozw = r; })); P.zaplanuj(() => { log.push("druga"); });
  slot(); slot(); ok(log.join() === "async1" && P.stanPlanera().ciezkaTrwa, "asynchroniczna ciężka praca blokuje następną ciężką do swojego końca");
  rozw(); await tick(); await tick(); slot(); ok(log.join() === "async1,druga", "po końcu asynchronicznej rusza następna");
  srod(); log.length = 0; P.zaplanuj(() => new Promise<void>(() => { log.push("wisi"); })); P.zaplanuj(() => { log.push("po"); });
  slot(); odl.splice(0).forEach((f) => f()); slot(); ok(log.join() === "wisi,po" && P.stanPlanera().przeterminowane === 1, "bezpiecznik: zawieszona ciężka praca po czasie przestaje blokować planer");
  slaby = true; srod(); log.length = 0; let widac = false;
  P.zaplanuj(() => { log.push("poza ekranem"); }, { naEkranie: () => widac }); P.zaplanuj(() => { log.push("na ekranie"); }, { naEkranie: () => true });
  slot(); slot(); ok(log.join() === "na ekranie" && P.stanPlanera().tryb === "slaby", "słaby profil: pieczone tylko to, co na ekranie");
  widac = true; odl.splice(0).forEach((f) => f()); slot(); ok(log.join() === "na ekranie,poza ekranem", "słaby profil: praca rusza, gdy wynik pojawi się na ekranie");
  srod(); log.length = 0; P.zaplanuj(() => { log.push("zalegla"); }, { priorytet: P.ZALEGLE }); P.zaplanuj(() => { log.push("zwykla"); });
  slot(); ok(log.join() === "zwykla", "słaby profil: zaległe czekają, dopóki jest coś pilniejszego"); slaby = false;
  ukryta = true; srod(); log.length = 0; P.zaplanuj(() => { log.push("x"); }); ok(sloty.length === 0, "karta w tle: planer nic nie planuje"); ukryta = false;
  srod({ idle: null }); log.length = 0; P.zaplanuj(() => { log.push("safari"); }); odl.splice(0).forEach((f) => f()); ok(log.join() === "safari", "Safari bez requestIdleCallback: klatka + przerwa i własny termin slotu");
  srod(); const anul = P.zaplanuj(() => { log.push("nie"); }); anul.anuluj(); slot(); ok(!log.includes("nie") && (await anul.wynik) === undefined, "anulowana praca się nie wykonuje");
  const kol = czytaj("src/ui/obraz3d/kolejka.ts"), rd = czytaj("src/ui/magazyn/README.md");
  ok(/zaplanuj\(praca, \{ priorytet: o\.pilne \? PILNE : ZWYKLE, ciezka: true/.test(kol), "kolejki renderów (stroje, przedmioty, postacie) idą przez wspólny planer — jeden ciężki render na slot w całej grze");
  ok(/planer\.ts/.test(rd) && /zaplanuj/.test(rd) && /naEkranie/.test(rd), "API planera opisane w README modułu");
  P.ustawSrodowiskoPlanera({});
}

async function sekcja237Rozgrzewka() {
  console.log("\n237. 2.1.22 (partia 7) — ekran wczytywania przed karierą i meczem (silnik portretów, scena 3D, maks. 1 s), scena stoi pod menu pauzy");
  const rz = czytaj("src/ui/magazyn/Rozgrzewka.tsx"), app = czytaj("App.tsx"), mz = czytaj("src/ui/MeczNaZywo.tsx");
  const R = await import("../../src/ui/magazyn/rozgrzewkaDane");
  ok(R.LIMIT_MS === 1000 && /import \{ LIMIT_MS \} from "\.\/rozgrzewkaDane"/.test(rz) && /setTimeout\(\(\) => zakoncz\(true\), limitMs\)/.test(rz), "twardy limit 1 s — potem gra rusza, reszta kończy się w tle (planer)");
  ok(/zaladujTwarz3d\(\)/.test(rz) && /portretGotowy/.test(rz) && /<WstepnePortrety s=\{s\} ids=\{ids\}/.test(rz) && /<PasekPobierania postep=\{postep\}/.test(rz), "rozgrzewka: kawałek silnika portretów + pierwsze portrety (pierwsza kompilacja shaderów), postęp na wspólnym pasku");
  ok(/const wejdzDoGry = [^\n]*poRozgrzewce\(s, null,/.test(app) && /const wejdzDoKZ = [^\n]*poRozgrzewce\(s, s\.karieraZawodnika\?\.zawodnikId/.test(app) && /<EkranRozgrzewki s=\{rozgrzewka\.s\}/.test(app), "obie kariery (menedżer i zawodnik) wchodzą przez ten sam ekran wczytywania — raz na sesję");
  ok(/<EkranRozgrzewki s=\{s\}[^\n]*zadania=\{bez3D \? \[\] : \[\(\) => Mecz3D\.wczytaj\(\), pierwszaKlatkaSceny\]\}/.test(mz) && /Mecz3D\.wczytaj\(\)\.catch/.test(mz), "mecz: kawałek sceny 3D pobierany już w przedmeczu, ekran zasłania start do pierwszej klatki sceny");
  ok(/aktywny=\{!\(przerwa\(m\) && grafika3D\(\)\) && !menuPauzy/.test(mz), "menu pauzy zatrzymuje rysowanie sceny 3D (ostatnia klatka pod rozmyciem) — bez kosztu co klatkę");
  // wybór portretów startu: zawodnik kariery pierwszy, bez powtórzeń, z kadry jego klubu
  const s0 = swiatMenedzera(), kl = s0.kluby[s0.mojKlub] ?? Object.values(s0.kluby).find((k) => k.zawodnicy.length >= 5)!;
  const s = { ...s0, mojKlub: kl.id } as StanGry;
  const ids = R.portretyStartu(s, null, 5);
  ok(ids.length === Math.min(5, kl.zawodnicy.length) && ids.every((id) => kl.zawodnicy.includes(id)) && new Set(ids).size === ids.length, `menedżer: ${ids.length} pierwszych z kadry swojego klubu, bez powtórzeń`);
  const zid = kl.zawodnicy[3]; const ids2 = R.portretyStartu(s, zid, 5);
  ok(ids2[0] === zid && new Set(ids2).size === ids2.length, "zawodnik: najpierw on sam, potem koledzy z klubu");
}

async function sekcja238ZapisSceny() {
  console.log("\n238. 2.1.22 (partia 8) — zapis meczu na żywo krok po kroku (migawka sceny 3D w środku minuty, zapis przy schowaniu karty)");
  const Z = await import("../../src/ui/magazyn/zapisMeczuKrok");
  const ram = new Map<string, string>(); Z.ustawPamiecSceny({ getItem: (k) => ram.get(k) ?? null, setItem: (k, v) => { ram.set(k, v); }, removeItem: (k) => { ram.delete(k); } });
  // makieta sceny: stan z własnym losowaniem (jak rdzeń sesji 4: Los RNG + ciała), krok co klatkę
  class Scena { t = 0; x = 0; los = 12345; krok() { this.los = (Math.imul(this.los, 1664525) + 1013904223) >>> 0; this.x += (this.los / 2 ** 32) - 0.5; this.t++; }
    migawka() { return { t: this.t, x: this.x, los: this.los }; } przywroc(m: unknown) { Object.assign(this, m as object); } }
  const s = { sezon: 2026, kolejka: 7, mojKlub: "K1" }, m = { dom: { klubId: "K1" }, gosc: { klubId: "K2" } }, kl = Z.kluczSceny(s, m);
  const a = new Scena(); const odpA = Z.zarejestrujScene(kl, { migawka: () => a.migawka(), przywroc: (x) => a.przywroc(x) });
  for (let i = 0; i < 437; i++) a.krok();
  ok(Z.zapiszScene(kl, 23), "zapis migawki sceny razem z zapisem silnika (minuta 23, środek minuty)");
  for (let i = 0; i < 300; i++) a.krok(); const wzor = a.migawka(); odpA();
  // nowa sesja: wznowienie → scena podpina się później i dostaje migawkę
  ok(Z.przygotujWznowienie(kl, 23), "wznowienie: ten sam mecz i ta sama minuta co zapis silnika");
  const b = new Scena(); const odpB = Z.zarejestrujScene(kl, { migawka: () => b.migawka(), przywroc: (x) => b.przywroc(x) });
  for (let i = 0; i < 300; i++) b.krok();
  ok(JSON.stringify(b.migawka()) === JSON.stringify(wzor) && Z.stanZapisuSceny().przywrocono === 1, "po odtworzeniu scena gra dalej krok w krok bez różnic (te same liczby i losowanie)");
  ok(!Z.przygotujWznowienie(kl, 24) && !Z.przygotujWznowienie(Z.kluczSceny({ ...s, kolejka: 8 }, m), 23), "inna minuta albo inny mecz — migawka nie jest odtwarzana (bez mieszania stanów)");
  ok(!Z.zapiszScene("brak|sceny", 5), "widok 2D (bez podpiętej sceny) — brak zapisu sceny, zostaje zapis silnika");
  odpB(); const zla = Z.przygotujWznowienie(kl, 23); Z.zarejestrujScene(kl, { migawka: () => ({}), przywroc: () => { throw new Error("x"); } });
  ok(zla && Z.stanZapisuSceny().bledyPrzywrocenia === 1, "nieudane odtworzenie nie psuje meczu (scena gra od początku minuty, jak dotąd)");
  Z.usunZapisSceny(); ok(!ram.size, "koniec meczu usuwa migawkę sceny");
  const mz = czytaj("src/ui/MeczNaZywo.tsx");
  ok(/zapiszScene\(kluczSceny\(s, m0\), m0\.min\)/.test(mz) && /przygotujWznowienie\(kluczSceny\(s, z\.m\), z\.m\.min\)/.test(mz) && /usunZapisSceny\(\); \};/.test(mz), "MeczNaZywo: zapis, wznowienie i usunięcie migawki obok zapisu silnika (obie kariery, jeden ekran)");
  ok(/przySchowaniuKarty\(\(\) => \{ if \(!m\.koniec\)/.test(mz) && /setMenuPauzy\(true\); zapiszMecz\(s, para, m\)/.test(mz), "zapis bez odroczenia przy schowaniu karty (pagehide / hidden) i przy otwarciu menu pauzy");
  Z.ustawPamiecSceny(null);
}

async function sekcja239StatystykiMeczu() {
  console.log("\n239. 2.1.22 (partia 9) — P44 pełne statystyki meczu obu drużyn (sim = na żywo, obie kariery), P49 wskaźniki na 90 minut");
  const SM = await import("../../src/engine/statystykiMeczu"), MZ = await import("../../src/engine/meczNaZywo"), ME = await import("../../src/engine/mecz");
  const OD = await import("../../src/engine/statystykiLigowe/odczyt"), TY = await import("../../src/engine/statystykiLigowe/typy");
  ustawZiarno(23939); const s = nowaGra("Parytet statystyk", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const l = s.ligi[0]; const [a, b] = l.kluby.filter((id) => id !== s.mojKlub);
  const dr = (k: string) => ({ klubId: k, sklad: ME.autoSklad(s, k, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" as const });
  const ws = ME.zagrajMecz(s, dr(a), dr(b), true), ss = SM.statystykiWyniku(ws);
  const m = MZ.rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: dr(a), gosc: dr(b) }); MZ.dograjDoKonca(s, m);
  const wl = ME.meczZeScenariusza(s, m), sl = SM.statystykiWyniku(wl), sw = SM.statystykiNaZywo(m);
  const klucze = (x: object | null) => x ? Object.keys(x).filter((k) => (x as Record<string, unknown>)[k] != null).sort().join() : "";
  ok(!!ss && !!sl && klucze(ss) === klucze(sl), `symulacja i mecz na żywo dają te same pola statystyk (${klucze(ss)})`);
  const wiersze = (x: ReturnType<typeof SM.wierszeStatystyk>) => x.map((r) => r.klucz).filter((k) => k !== "slupki").join();
  ok(wiersze(SM.wierszeStatystyk(ss!)) === wiersze(SM.wierszeStatystyk(sl!)) && SM.wierszeStatystyk(sl!).length >= 11, `te same wiersze w obu trybach (${SM.wierszeStatystyk(sl!).length}: posiadanie, xG, strzały, celne, niecelne, obrony, rożne, spalone, faule, kartki)`);
  ok(JSON.stringify(sw) === JSON.stringify(sl), "statystyki w trakcie meczu (menu pauzy) = statystyki relacji po meczu — te same liczby i zaokrąglenia");
  const zz = (wl.zdarzenia ?? []).filter((e) => e.typ === "zolta").length, cz = (wl.zdarzenia ?? []).filter((e) => e.typ === "czerwona").length;
  ok(sl!.zolte[0] + sl!.zolte[1] === zz && sl!.czerwone[0] + sl!.czerwone[1] === cz && sl!.pos[0] + sl!.pos[1] === 100, "kartki z protokołu zdarzeń, posiadanie sumuje się do 100%");
  const mp = czytaj("src/ui/mecz/MenuPauzy.tsx"), rel = czytaj("src/ui/mecz/Relacja.tsx"), rmz = czytaj("src/ui/zawodnik/RaportMeczuZawodnika.tsx"), dz = czytaj("src/engine/karieraZawodnika/dzien.ts");
  ok(/wierszeStatystyk\(statystykiNaZywo\(m\)\)/.test(mp) && !/st_\.posD \/ \(st_\.posD \+ st_\.posN\)/.test(mp), "menu pauzy: wspólne statystyki (naprawione posiadanie: posN to suma, nie posiadanie rywala)");
  ok(/<StatystykiMeczu st=\{sm\} \/>/.test(rel) && /<StatystykiMeczu st=\{m\.staty\} \/>/.test(rmz) && /staty: statystykiNaZywo\(m\)/.test(dz) && /\.\.\.\(sm \? \{ staty: sm \} : \{\}\)/.test(dz), "obie kariery: relacja menedżera i raport meczu zawodnika (także gdy protokołu nie ma już w terminarzu)");
  // P49
  const L = Array(TY.DL_LZ).fill(0); L[TY.LZ.min] = 450; L[TY.LZ.gole] = 3; L[TY.LZ.asysty] = 2; L[TY.LZ.zolte] = 2; L[TY.LZ.zoltoCzerwone] = 1; L[TY.LZ.czysteKonta] = 1;
  const w = OD.wskazniki(L);
  ok(w.goleNa90 === 0.6 && w.asystyNa90 === 0.4 && w.kanadyjkaNa90 === 1 && w.kartkiNa90 === 0.6 && w.czysteKontaNa90 === 0.2, "na 90 minut: gole, asysty, G+A, kartki (wszystkie rodzaje), czyste konta");
  const L2 = Array(TY.DL_LZ).fill(0); L2[TY.LZ.min] = 89; L2[TY.LZ.gole] = 1;
  ok(OD.wskazniki(L2).goleNa90 === null && OD.MIN_MINUT_NA_90 === 90, "poniżej 90 minut — bez wskaźnika (próg wspólny)");
  const por = czytaj("src/engine/porownanieZawodnikow.ts"), sk = czytaj("src/ui/SkautPanel.tsx"), prof = czytaj("src/ui/statystykiLigowe/StatystykiZawodnika.tsx");
  ok(/kartki90: n90\(kartkiRazem\(st\)\)/.test(por) && /from "\.\/statystykiLigowe\/odczyt"; \/\/ P49/.test(por), "porównanie zawodników: ten sam próg i te same kartki co profil (wcześniej bez czerwonych po 2. żółtej)");
  ok(/wskazniki\(l\)/.test(sk) && /accessibilityLabel="Na 90 minut"/.test(prof), "skauting i profil (też w karierze zawodnika — ta sama karta) pokazują wskaźniki na 90 minut");
}

async function sekcja240Protokol() {
  console.log("\n240. 2.1.22 (partia 9) — P47 protokół meczu jak w Extranecie (składy obu drużyn z numerami, minuty, bramki, kartki, zmiany)");
  const PR = await import("../../src/engine/protokolMeczu"), SZ = await import("../../src/engine/sezon");
  ustawZiarno(24040); const s = nowaGra("Protokół", SCIEZKI.find((x) => x.id === SCIEZKA)!); if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[0].kluby[0];
  const ws: Wynik[] = [];
  for (let k = 0; k < 4; k++) { SZ.zagrajKolejke(s); const l = SZ.mojaLiga(s); const w = l.wyniki[l.wyniki.length - 1]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (w) ws.push(w); }
  ok(ws.length >= 3 && ws.every((w) => w.sklady && w.sklady.dom.xi.length === 11 && w.sklady.gosc.xi.length === 11 && w.widzowie != null), `mecz gracza zapisuje składy obu drużyn (11 + 11) i widzów (${ws.length} mecze)`);
  let zgodne = 0, minOk = 0, kartOk = 0;
  for (const w of ws) {
    const p = PR.protokolMeczu(s, w)!; const [d, g] = p.druzyny; const wszyscy = [...d.xi, ...d.rezerwowi, ...g.xi, ...g.rezerwowi];
    const goleD = [...d.xi, ...d.rezerwowi].reduce((a, r) => a + r.gole.length, 0) + [...g.xi, ...g.rezerwowi].reduce((a, r) => a + r.samoboje.length, 0) + (w.zdarzenia ?? []).filter((e) => e.typ === "samoboj" && !e.zawodnikId && e.klubId === w.dom).length;
    const goleG = [...g.xi, ...g.rezerwowi].reduce((a, r) => a + r.gole.length, 0) + [...d.xi, ...d.rezerwowi].reduce((a, r) => a + r.samoboje.length, 0) + (w.zdarzenia ?? []).filter((e) => e.typ === "samoboj" && !e.zawodnikId && e.klubId === w.gosc).length;
    if (goleD + goleG === w.gd + w.gg) zgodne++;
    if (wszyscy.every((r) => r.od == null || (r.od >= 0 && r.do != null && r.do >= r.od && r.do <= 130)) && [d, g].every((x) => x.zmiany.every((z) => x.rezerwowi.find((r) => r.id === z.wchodzi)?.od === z.min))) minOk++;
    const kz = (w.zdarzenia ?? []).filter((e) => e.typ === "zolta").length; if (wszyscy.reduce((a, r) => a + r.zolte.length, 0) === kz) kartOk++;
  }
  ok(zgodne === ws.length, `bramki w protokole = wynik meczu (${zgodne}/${ws.length}, z golami samobójczymi)`);
  ok(minOk === ws.length, "minuty gry: XI od 0', rezerwowi od minuty zmiany, zejście przy zmianie / czerwonej");
  ok(kartOk === ws.length, "żółte kartki w protokole = kartki w zapisie zdarzeń");
  const rel = czytaj("src/ui/mecz/Relacja.tsx"), sz = czytaj("src/engine/sezon.ts");
  ok(/<ProtokolMeczu s=\{s\} w=\{w\}/.test(rel) && /w\.sklady = live \?/.test(sz), "relacja (obie kariery — raport zawodnika używa tej samej relacji) pokazuje zwijany protokół; składy z meczu na żywo i z symulacji");
}

async function sekcja241Przerwa() {
  console.log("\n241. 2.1.22 (partia 9) — P48 ekran przerwy: analiza 1. połowy i zalecenie asystenta (dane silnika, obie kariery)");
  const AP = await import("../../src/engine/analizaPrzerwy"), MZ = await import("../../src/engine/meczNaZywo"), SM = await import("../../src/engine/statystykiMeczu");
  ustawZiarno(24141); const s = nowaGra("Przerwa", SCIEZKI.find((x) => x.id === SCIEZKA)!); if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[0].kluby[0]; if (!s.taktyka.sklad.length) { const ME = await import("../../src/engine/mecz"); s.taktyka.sklad = ME.autoSklad(s, s.mojKlub, s.taktyka.formacja ?? "4-4-2"); } // świat testu bez ustawionego składu
  const para = MZ.paraMojegoMeczu(s)!; const m = MZ.rozpocznijMeczNaZywo(s, para[0], para[1]); MZ.dograjDoKonca(s, m, true);
  ok(MZ.przerwa(m), `mecz zatrzymany na przerwie (${m.gd}:${m.gg})`);
  const a = AP.analizaPrzerwy(s, m);
  ok(JSON.stringify(a.staty) === JSON.stringify(SM.statystykiNaZywo(m)) && a.mowa === MZ.mowaTreneraAI(s, m) && JSON.stringify(a.zalecenia) === JSON.stringify(MZ.podpowiedzi(s, m)), "analiza = statystyki 1. połowy, podpowiedzi asystenta i mowa trenera AI z silnika (bez nowych reguł)");
  const z = m.moja === "gosc" ? m.gosc : m.dom;
  ok(a.najlepsi.length > 0 && a.najlepsi.every((x) => z.naBoisku.includes(x.id)) && (a.najslabsi.length === 0 || a.najlepsi[0].nota >= a.najslabsi[0].nota), "najlepsi i najsłabsi z not 1. połowy — tylko moi zawodnicy na boisku");
  const mz = czytaj("src/ui/MeczNaZywo.tsx");
  ok(/\{przerwa\(m\) \? <AnalizaPrzerwy s=\{s\} m=\{m\} decyduje=\{!trenerAI && !kz\} bezStatystyk=\{!!opr\?\.elementy\.planszaWyniku\} \/>/.test(mz), "przerwa w obu karierach (zawodnik — bez wyboru mowy, decyduje trener)");
}

async function sekcja242PowtorkaModele() {
  console.log("\n242. 2.1.22 (partia 9) — P50 powtórka meczu z zapisu toru piłki, P52 różnice modelu szybkiego (przeniesione z agent-herby-2117)");
  const PW = await import("../../src/engine/powtorkaMeczu"), MZ = await import("../../src/engine/meczNaZywo"), MM = await import("../../src/engine/modeleMeczu");
  ustawZiarno(24242); const s = nowaGra("Powtórka", SCIEZKI.find((x) => x.id === SCIEZKA)!); if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[0].kluby[0];
  if (!s.taktyka.sklad.length) { const ME = await import("../../src/engine/mecz"); s.taktyka.sklad = ME.autoSklad(s, s.mojKlub, s.taktyka.formacja ?? "4-4-2"); }
  const para = MZ.paraMojegoMeczu(s)!; const m = MZ.rozpocznijMeczNaZywo(s, para[0], para[1]); MZ.dograjDoKonca(s, m);
  ok((m.powt?.minuty.length ?? 0) >= 90, `mecz oglądany zapisuje tor piłki każdej minuty (${m.powt?.minuty.length ?? 0} minut)`);
  PW.zapiszPowtorke(s, m); const p = PW.powtorkaDlaWyniku(s, { dom: m.dom.klubId, gosc: m.gosc.klubId, gd: m.gd, gg: m.gg });
  const sy = p ? PW.sytuacja(p, p.minuty.length - 1) : null;
  ok(!!p && !!sy && sy.wynik === `${m.gd}:${m.gg}` && sy.punkty.length > 0 && sy.punkty.every((q) => q.x >= -5 && q.x <= 105 && q.y >= -5 && q.y <= 105), "powtórka po meczu: ostatnia minuta ma wynik końcowy i tor piłki w granicach boiska");
  const gole = p ? PW.wazneMinuty(p).length : 0;
  ok(gole >= Math.min(1, m.gd + m.gg), `oś czasu wyróżnia minuty z akcjami (${gole})`);
  const t = MZ.rozpocznijMeczNaZywo(s, para[0], para[1], { tlo: true }); MZ.dograjDoKonca(s, t);
  ok(!t.powt, "mecze tła nie zapisują powtórki (pamięć i czas na słabych telefonach)");
  ok(MM.POMIAR_MODELI.szczeble.length >= 4 && MM.POMIAR_MODELI.meczeNaSzczebel >= 300, `pomiar modeli zapisany skryptem (${MM.POMIAR_MODELI.szczeble.length} szczeble × ${MM.POMIAR_MODELI.meczeNaSzczebel} meczów)`);
  const r = MM.roznicaModeli(2); ok(!!r && r.roznice.every((d) => d.szybki !== d.naZywo), `różnice istotne statystycznie (2. szczebel: ${r?.roznice.map((d) => d.miara).join(", ") || "brak"})`);
  const mz = czytaj("src/engine/meczNaZywo.ts"), ui = czytaj("src/ui/MeczNaZywo.tsx"), rel = czytaj("src/ui/mecz/Relacja.tsx"), os = czytaj("src/ui/Osiagniecia.tsx");
  ok(/if \(m\.tlo\) return gol;[^\n]*\n\s*try \{ zapiszMinutePowtorki\(m, m\.sekwencja\); \}/.test(mz) && /zapiszPowtorke\(s, m\)/.test(ui) && /<PowtorkaMeczu s=\{s\} w=\{w\}/.test(rel) && /ostrzezenieModelu\(/.test(os), "hak minuty (poza tłem), zapis po meczu (obie kariery), widok w relacji, ostrzeżenie w ustawieniu meczów tła");
}

async function sekcja243TerminyBilety() {
  console.log("\n243. 2.1.22 (finanse 1) — P87 termin meczu z nadawcą TV (Regulamin 1.–3. Ligi art. 16 ust. 3), P86 popyt na bilety i prognoza");
  const TV = await import("../../src/engine/terminyTV"), KAL = await import("../../src/engine/kalendarz"), GZ = await import("../../src/engine/generatorZywegoSwiata/godziny");
  const DB = await import("../../src/engine/derby"), PB = await import("../../src/engine/prognozaBiletow"), SW = await import("../../src/engine/swiat");
  ustawZiarno(24343); const s = nowaGra("Terminy", SCIEZKI.find((x) => x.id === SCIEZKA)!); s.mojKlub = s.ligi[0].kluby[0];
  const ile = (p: number, kol: number) => (s.ligi[p - 1]?.terminarz[kol] ?? []).filter(([d]) => TV.terminNadawcy(s, d, kol)).length;
  ok(ile(1, 3) === s.ligi[0].terminarz[3].length && ile(2, 3) === Math.min(4, s.ligi[1].terminarz[3].length) && ile(3, 3) === Math.min(2, s.ligi[2].terminarz[3].length) && ile(5, 3) === 0,
    `nadawca wybiera mecze kolejki: Ekstraklasa wszystkie, 1. Liga ${ile(2, 3)}, 2. Liga ${ile(3, 3)}, IV liga i niżej — gospodarz (art. 15 ust. 2)`);
  const t1 = TV.terminNadawcy(s, s.ligi[1].terminarz[5][0][0], 5), t2 = TV.terminNadawcy(s, s.ligi[1].terminarz[5][0][0], 5);
  ok(JSON.stringify(t1) === JSON.stringify(t2), "termin deterministyczny (zapis i wczytanie dają ten sam dzień i godzinę)");
  let zgodne = 0, n = 0;
  for (let kol = 0; kol < 10; kol++) { s.kolejka = kol; const para = s.ligi[0].terminarz[kol].find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (!para) continue; n++;
    const tv = TV.terminNadawcy(s, para[0], kol)!; const d = KAL.dataMeczuKolejki(s, s.ligi[0].terminarz.length, kol);
    const g = GZ.godzinaMeczuRealna(s, para[0], kol, d); if (KAL.dzienMeczuTygodnia(s, kol) === tv.dzien && g.godz === tv.godz) zgodne++; }
  s.kolejka = 0;
  ok(n > 0 && zgodne === n, `kalendarz gracza i godzina meczu = termin nadawcy (${zgodne}/${n} kolejek; piątek dozwolony — art. 16 ust. 3 a)`);
  ok(TV.mnoznikTerminuNaFrekwencje({ dzien: 4, godz: "20:30" }, 11) < TV.mnoznikTerminuNaFrekwencje({ dzien: 5, godz: "15:00" }, 11) && TV.mnoznikTerminuNaFrekwencje(null, 1) === 1, "MODEL: piątek wieczorem i późny mecz zimą — mniej widzów; bez terminu nadawcy — bez zmian");
  const sz = czytaj("src/engine/sezon.ts");
  ok(!/derbyNazwa \? szansa\(0\.6\) : szansa\(0\.22\)/.test(sz) && /tvT && Number\(tvT\.godz\.slice\(0, 2\)\) >= 18/.test(sz), "wieczorna transmisja z terminu nadawcy (wcześniej losowa — niezgodna z godziną meczu)");
  // P86
  const k = s.kluby[s.mojKlub], g = s.ligi[0].kluby.find((id) => id !== s.mojKlub && !DB.jestDerby(s, s.mojKlub, id))!;
  const derby = s.ligi[0].kluby.find((id) => id !== s.mojKlub && DB.jestDerby(s, s.mojKlub, id));
  if (derby) ok(DB.elastycznoscMeczu(s, s.mojKlub, derby) <= 0.5 * DB.elastycznoscMeczu(s, s.mojKlub, g) + 1e-9, "derby: kibice mniej wrażliwi na cenę (MODEL ×0,5)"); else ok(true, "(brak derby w lidze testu — pominięte)");
  const f = [0.7, 1, 1.3, 1.6].map((c) => DB.frekwencjaOczekiwana(s, s.mojKlub, g, 0, c));
  ok(f.every((x, i) => i === 0 || x <= f[i - 1]) && DB.frekwencjaOczekiwana(s, s.mojKlub, g, 0, 1) === f[1], `prognoza bez losowania i malejąca z ceną (${f.join(" / ")})`);
  s.karnety = 0.15; const pb = PB.prognozaBiletow(s)!; const karn = Math.round(0.15 * k.pojemnosc), baza = SW.BILET[k.poziom - 1];
  ok(!!pb && pb.wiersze.length === 4 && pb.wiersze.every((w, i) => w.wplyw === Math.round(Math.max(0, w.widzowie - karn) * baza * PB.POZIOMY_CEN[i][1])), "prognoza wpływu = (widzowie − karnety) × cena — jak rozliczenie meczu");
  const ui = czytaj("src/ui/WidokKlubu.tsx");
  ok(/prognozaBiletow\(s\)/.test(ui) && /POZIOMY_CEN\.map\(\(\[et, v\]\)/.test(ui), "ekran biletów: prognoza na najbliższy mecz u siebie, te same poziomy cen co przyciski");
}

async function sekcja244PrawaFinansowanie() {
  console.log("\n244. 2.1.22 (finanse 2) — P84 prawa medialne wg Ekstraklasy SA (budżet 2026/27), P88 kredyt, pożyczka właściciela, faktoring a licencja");
  const PM = await import("../../src/engine/prawaMedialne"), FB = await import("../../src/engine/generatorFinansow/budzet"), FN = await import("../../src/engine/finansowanie"), LC = await import("../../src/engine/przepisyPzpn/licencjaCykl");
  ustawZiarno(24444); const s = nowaGra("Prawa", SCIEZKI.find((x) => x.id === SCIEZKA)!); s.mojKlub = s.ligi[0].kluby[0];
  const p = PM.podzialEsa(s), n = s.ligi[0].kluby.length; const suma = [...p.values()].reduce((a, c) => a + c.razem, 0);
  ok(Math.abs(suma - PM.PULA_ESA * 0.975) < n * 2 && [...p.values()].every((c) => Math.abs(c.rowna - PM.PULA_ESA * 0.5 / n) <= 1), `podział ESA: 50% po równo (${Math.round(PM.PULA_ESA * 0.5 / n).toLocaleString("pl-PL")} zł/klub), razem 97,5% puli 290 mln (2,5% — Młodzieżowiec 2.0 osobno)`);
  const kol = [...s.ligi[0].kluby].reverse(); s.rankingEsa = [1, 2, 3, 4, 5].map((i) => ({ sezon: s.sezon - i, kolejnosc: kol }));
  const p2 = PM.podzialEsa(s); const h = (id: string) => p2.get(id)!.historia;
  ok(h(kol[0]) > h(kol[n - 1]) && p2.get(kol[0])!.zArchiwum === 5, "ranking historyczny z archiwum 5 sezonów (stały mistrz > stały ostatni)");
  ok([...p2.keys()].every((id) => Math.abs(FB.prawaTV(s, s.kluby[id]) - p2.get(id)!.razem) <= 1), "budżet klubów i rozliczenie kolejki — to samo źródło (engine/prawaMedialne)");
  s.rankingEsa = undefined; PM.zapiszRankingEsa(s); ok(s.rankingEsa?.length === 1 && s.rankingEsa[0].kolejnosc.length === n, "koniec sezonu zapisuje kolejność końcową Ekstraklasy");
  // P88
  const k = s.kluby[s.mojKlub]; k.kasa = 1_000_000; const o = FN.oferty(s);
  ok(o.kredytMax > 0, `limit kredytu (MODEL 25% planowanych przychodów): ${o.kredytMax.toLocaleString("pl-PL")} zł`);
  const kw0 = FN.kapitalWlasnyNetto(s); const ile = Math.round(o.kredytMax / 2 / 10_000) * 10_000; FN.wezKredyt(s, ile);
  ok(k.kasa === 1_000_000 + ile && FN.kapitalWlasnyNetto(s) < kw0, "kredyt: gotówka rośnie, kapitał własny netto spada (odsetki — zobowiązanie)");
  const raty = FN.finansowanie(s).kredyty[0].ratPozostalo, kasaPrzed = k.kasa; FN.rozliczFinansowanieKolejki(s, 0);
  ok(k.kasa === kasaPrzed - FN.finansowanie(s).kredyty[0].rata && FN.finansowanie(s).kredyty[0].ratPozostalo === raty - 1, "rata kredytu co kolejkę");
  k.kasa = 50_000; ok(!!FN.brakKapitalu(s) && LC.brakiLicencyjne(s).fin.some((x) => /kapitał własny netto/.test(x)), "ujemny kapitał własny netto → brak licencyjny (pkt 12.3)");
  FN.finansowanie(s).kredyty = []; k.kasa = 200_000; const wl = FB.wlascicielKlubu(k);
  if (FN.oferty(s).pozyczkaMozliwa) { FN.wezPozyczkeWlasciciela(s, 500_000); ok(FN.kapitalWlasnyNetto(s) === k.kasa && !FN.brakKapitalu(s), "pożyczka właściciela podporządkowana i bez odsetek liczy się do kapitału (pkt 12.3.4)");
    ok(!!FN.splacPozyczke(s, 0), "spłata pożyczki podporządkowanej przed 12 miesiącami — odmowa"); }
  else ok(true, `(właściciel klubu testu: ${wl} — pożyczka właścicielska niedostępna)`);
  s.mojKlub = s.ligi[0].kluby[1]; const k2 = s.kluby[s.mojKlub]; k2.kasa = 0; s.kolejka = 2; const fm = FN.oferty(s).faktoringMax;
  ok(fm > 0 && !FN.wezFaktoring(s) && Math.abs(k2.kasa - fm * (1 - FN.PROWIZJA_FAKTORINGU)) <= 1, "faktoring: zaliczka na poczet wpływów TV minus prowizja");
  FN.rozliczFinansowanieKolejki(s, 1_000_000); ok(FN.finansowanie(s).faktoring!.doSplaty === fm - 1_000_000, "faktor zabiera wpływ TV kolejki do odzyskania zaliczki");
  const sz = czytaj("src/engine/sezon.ts"), ui = czytaj("src/ui/Finanse.tsx");
  ok(/rozliczFinansowanieKolejki\(s, /.test(sz) && /zapiszRankingEsa\(s\)/.test(sz) && /<PrawaMedialne s=\{s\}/.test(ui) && /<FinansowanieKlubu s=\{s\}/.test(ui), "rozliczenie co kolejkę, archiwum na koniec sezonu, sekcje w Finansach");
}

async function sekcja245DotacjeUlga() {
  console.log("\n245. 2.1.22 (finanse 3) — P91 dotacja celowa gminy (ustawa o sporcie art. 27–28, finanse publiczne art. 252), P81 ulga sponsoringowa (CIT art. 18ee)");
  const DU = await import("../../src/engine/dotacjeIUlgi"), FB = await import("../../src/engine/generatorFinansow/budzet"), GO = await import("../../src/engine/generatorSponsorow/oferty");
  ustawZiarno(24545); const s = nowaGra("Dotacje", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const wszystkie = Object.values(s.kluby).filter((k) => !k.pozaPiramida && !k.pozaLiga);
  const stow = wszystkie.find((k) => FB.wlascicielKlubu(k) === "stowarzyszenie")!, inw = wszystkie.find((k) => FB.wlascicielKlubu(k) === "inwestor")!;
  ok(DU.niedzialaDlaZysku(stow) && !DU.niedzialaDlaZysku(inw) && /zysk/.test(DU.powodBrakuStatusu(inw)), "art. 28 ust. 1: stowarzyszenie — klub niedziałający dla zysku; spółka z inwestorem — nie");
  ok(Math.abs(DU.korzyscUlgiSponsoringowej(stow, true) - 0.045) < 1e-9 && Math.abs(DU.korzyscUlgiSponsoringowej(stow, false) - 0.095) < 1e-9 && DU.korzyscUlgiSponsoringowej(inw, false) === 0, "ulga 18ee: 50% kosztu × CIT (9% mała firma, 19% duża) — tylko przy klubie z art. 28 ust. 1");
  s.mojKlub = stow.id; const o1 = GO.generujOferte(s, "glowny", "t1", { zrodlo: "lokalny" });
  s.mojKlub = inw.id; const o2 = GO.generujOferte(s, "glowny", "t1", { zrodlo: "lokalny" });
  ok(/art\. 18ee CIT/.test(o1.opis) && !/18ee/.test(o2.opis), "oferta sponsora przy stowarzyszeniu ma argument ulgi (wyższa granica negocjacji), przy spółce — nie");
  const og = GO.generujOferte(s, "glowny", "t2", { zrodlo: "gmina" });
  ok(/umowa promocyjna/.test(og.opis), "gmina wobec spółki z inwestorem: umowa promocyjna, nie dotacja celowa");
  // rozliczenie
  s.mojKlub = stow.id; const kk = { sumy: { dotacje: [100_000, 0], akademia: [0, 30_000], obiekt: [0, 20_000], sztab: [0, 10_000] } as Record<string, [number, number]> };
  (s as unknown as { ksiega: unknown }).ksiega = { w: 1, sezon: s.sezon, kluby: { [stow.id]: { ...kk, zaks: 0, ost: stow.kasa, start: stow.kasa } }, kolejki: [], kasa: [], historia: [] };
  const st = DU.stanDotacji(s)!; ok(st.otrzymano === 100_000 && st.kwalifikowane === 60_000 && st.nadwyzka === 40_000, "wydatki na cele z art. 28 ust. 2 (szkolenie, obiekty, kadra) liczone z księgi");
  const k0 = stow.kasa; const w = DU.rozliczDotacjeSezonu(s);
  ok(stow.kasa === k0 - 40_000 - Math.round(40_000 * DU.ODSETKI_ZALEGLOSCI * 0.5) && /art\. 252/.test(w[0]), "niewydana część: zwrot z odsetkami w 15 dni (art. 252 ustawy o finansach publicznych)");
  s.mojKlub = inw.id; ok(DU.rozliczDotacjeSezonu(s).length === 0, "klub bez statusu — bez rozliczenia dotacji celowej");
  const sz = czytaj("src/engine/sezon.ts"), ui = czytaj("src/ui/Finanse.tsx");
  ok(/rozliczDotacjeSezonu\(s\)/.test(sz) && /<DotacjaGminy s=\{s\}/.test(ui), "rozliczenie na przełomie sezonu, sekcja w Finansach");
}

async function sekcja246Stabilnosc() {
  console.log("\n246. 2.1.22 (stabilność) — powrót do menu startowego przy przeglądaniu klubu i zawodników: „wstecz” pyta, po restarcie to samo okno, czarna skrzynka z błędami");
  const pam = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
  const g = globalThis as unknown as { window?: unknown }; const stary = g.window;
  g.window = { sessionStorage: pam(), localStorage: pam() };
  const OP = await import("../../src/ui/stabilnosc/oknoPrzywrocenia");
  const zamknij = OP.oknoOtwarte("klub", "k12"); const z2 = OP.oknoOtwarte("zawodnik", "z7");
  let w = OP.oknoDoPrzywrocenia(); ok(w?.typ === "zawodnik" && w.id === "z7" && OP.oknoDoPrzywrocenia() === null, "po restarcie: ostatnio otwarte okno (profil na podglądzie klubu), przywracane raz");
  z2(); w = OP.oknoDoPrzywrocenia(); ok(w?.typ === "klub" && w.id === "k12", "zamknięcie profilu — wraca podgląd klubu pod spodem");
  zamknij(); ok(OP.oknoDoPrzywrocenia() === null, "zamknięte okno nie wraca");
  OP.oknoOtwarte("klub", "k3"); ok(OP.oknoDoPrzywrocenia(Date.now() + 11 * 60 * 1000) === null, "stary wpis (ponad 10 min) — bez przywracania");
  g.window = stary;
  const app = czytaj("App.tsx"), cs = czytaj("src/ui/stabilnosc/czarnaSkrzynka.ts"), gb = czytaj("src/ui/stabilnosc/GranicaBledu.tsx"), wk = czytaj("src/ui/WidokKlubu.tsx"), pz = czytaj("src/ui/ProfilZawodnika.tsx");
  ok(/if \(zakladka !== "pulpit"\) naZakladke\("pulpit"\); else \{ zapiszWstecz\(\); potwierdz\("Wyjść do menu głównego\?/.test(app) && !/else doMenu\(\); return true;/.test(app) && /potwierdz\("Wyjść do menu głównego\? Kariera jest zapisana\.", \(\) => zKZdoMenu\(\)/.test(app),
    "„wstecz” na Pulpicie (gest Safari, przycisk Androida) pyta o wyjście — obie kariery (wcześniej od razu menu startowe)");
  ok(/oknoOtwarte\("klub", klubId\)/.test(wk) && /oknoOtwarte\("zawodnik", zawodnikId\)/.test(pz) && /oknoDoPrzywrocenia\(\)/.test(app) && /zapomnijOkna\(\)/.test(app), "podgląd klubu i profil zawodnika zgłaszają się; App przywraca je po wznowieniu kariery");
  ok(/addEventListener\("error"/.test(cs) && /unhandledrejection/.test(cs) && /webglcontextlost/.test(cs) && /zapiszBlad\(`ekran:/.test(gb), "czarna skrzynka: ostatni błąd JS, odrzucone obietnice, utracone konteksty WebGL, błędy ekranów (tylko na urządzeniu)");
}

async function sekcja247RezerwyKibice() {
  console.log("\n247. 2.1.22 — rezerwy II/III mają kibiców pierwszej drużyny 1:1: zgody, układy, kosy, młyn, grupy, flagi i herb (regresja łatki 1.9 przywrócona) — obie kariery, sim = live");
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  const { relacjeKlubuOpis } = await import("../../src/engine/generatorKibicow/relacje");
  const { kulturaTrybun } = await import("../../src/engine/flagi");
  const { relacjeKlubuWSwiecie, relacjaKlubow, profilKibicowMeczu } = await import("../../src/engine/kibiceRelacje");
  const { jestDerby, jestPrzyjazn } = await import("../../src/engine/derby");
  const { wsparcieKibicow, zgodaKibicow } = await import("../../src/engine/kibice");
  const { druzynaKibicow } = await import("../../src/engine/kibiceRelacje/druzyna");
  await import("../herby-brakujace/png");
  const { kluczHerbu } = await import("../../src/ui/herbKlucz");
  const ID = ["domyslna", "krakow-i", "podlaskie-a1", "warminsko-mazurskie-b1", "swietokrzyskie-kielce-i", "wielkopolskie-poznan-klasa-b-gr-vi"];
  let rez = 0, wyj: string[] = [], herbWyj: string[] = [], parWyj: string[] = [], wlasneWyj: string[] = [], zRelacja = 0, lks: string | undefined;
  for (const id of ID) {
    const sc = SCIEZKI.find((x) => x.id === id); if (!sc) { wyj.push(`brak ścieżki ${id}`); continue; }
    ustawZiarno(4242); const s = cisza(() => nowaGra("Trener Parytetu", sc));
    const kl = Object.values(s.kluby).filter(Boolean);
    for (const r of kl) {
      const p0 = r.rezerwaDla ? s.kluby[r.rezerwaDla] : kl.find((x) => !x.rezerwaDla && x.nazwa === r.nazwa.replace(/\s+(II|III)(?=\s|$)/, "") && x.id !== r.id);
      if (!p0 || (!r.rezerwaDla && !/\s(II|III)(\s|$)/.test(r.nazwa))) continue;
      rez++;
      const a = relacjeKlubuOpis(s, r), b = relacjeKlubuOpis(s, p0), ka = kulturaTrybun(s, r), kb = kulturaTrybun(s, p0), wa = relacjeKlubuWSwiecie(s, r), wb = relacjeKlubuWSwiecie(s, p0);
      const tozs = (k: typeof ka) => JSON.stringify([k.mlyn, k.grupy, k.flagi, k.realne ?? false]);
      if (JSON.stringify(a) !== JSON.stringify(b) || tozs(ka) !== tozs(kb) || JSON.stringify([wa.zgody.map((x) => x.id), wa.kosy.map((x) => x.id)]) !== JSON.stringify([wb.zgody.map((x) => x.id), wb.kosy.map((x) => x.id)])) wyj.push(`${id}: ${r.nazwa}`);
      if (kluczHerbu(r) !== kluczHerbu(p0)) herbWyj.push(`${r.nazwa} (${kluczHerbu(r)} ≠ ${kluczHerbu(p0)})`);
      if (relacjaKlubow(s, r.id, p0.id) || jestDerby(s, r.id, p0.id) || jestPrzyjazn(s, r.id, p0.id) || zgodaKibicow(s, r, p0) || profilKibicowMeczu(s, r.id, p0.id).kategoria !== 2) wlasneWyj.push(r.nazwa);
      // mecz rezerw z każdym rywalem = mecz pierwszej drużyny z tym rywalem (kategoria, nazwa derbów/przyjaźni, wsparcie zgód)
      for (const o of kl) {
        if (o.id === r.id || o.id === p0.id || druzynaKibicow(s, o).id === p0.id) continue;
        const rr = relacjaKlubow(s, r.id, o.id), rp = relacjaKlubow(s, p0.id, o.id); if (rr) zRelacja++;
        if (rr?.typ !== rp?.typ || jestDerby(s, r.id, o.id) !== jestDerby(s, p0.id, o.id) && !(o.miasto === r.miasto || o.miasto === p0.miasto) || jestPrzyjazn(s, r.id, o.id) !== jestPrzyjazn(s, p0.id, o.id)
          || profilKibicowMeczu(s, r.id, o.id).kategoria !== profilKibicowMeczu(s, p0.id, o.id).kategoria) { parWyj.push(`${r.nazwa}–${o.nazwa}`); }
      }
      if (/^ŁKS II Łódź$/.test(r.nazwa) && !lks) lks = `${r.nazwa}: zgody ${a.zgody.length}, kosy ${a.kosy.length}, ${ka.mlyn} — jak ${p0.nazwa}`;
      void wsparcieKibicow;
    }
  }
  ok(rez >= 40 && !wyj.length, `wszystkie drużyny II/III (${rez} w ${ID.length} światach) — relacje, młyn, grupy, flagi i lista relacji w świecie = pierwsza drużyna (wyjątki: ${wyj.length}${wyj.length ? " — " + wyj.slice(0, 5).join(", ") : ""})`);
  ok(!herbWyj.length, `herb II/III = herb pierwszej drużyny (wyjątki: ${herbWyj.length}${herbWyj.length ? " — " + herbWyj.slice(0, 5).join(", ") : ""})`);
  ok(zRelacja > 0 && !parWyj.length, `mecz rezerw z rywalem = mecz pierwszej drużyny z nim: relacja, derby, przyjaźń, kategoria (${zRelacja} par z relacją; wyjątki: ${parWyj.length}${parWyj.length ? " — " + parWyj.slice(0, 5).join(", ") : ""})`);
  ok(!wlasneWyj.length, `rezerwy z własną pierwszą drużyną — bez relacji, nie derby, zwykły mecz (wyjątki: ${wlasneWyj.length})`);
  ok(!!lks, `ŁKS II Łódź (podlaskie-a1) — ${lks ?? "brak w świecie"}`);
  // jeden organizm: sim (sezon.ts) i na żywo (MeczNaZywo.tsx) wołają te same funkcje; żadna z nich nie wyklucza rezerw osobno
  const sz = czytaj("src/engine/sezon.ts"), mz = czytaj("src/ui/MeczNaZywo.tsx");
  const moduly = ["src/engine/kibiceRelacje/siec.ts", "src/engine/trybunyKibicow/zgody.ts", "src/engine/generatorKibicow/relacje.ts", "src/engine/derby.ts", "src/engine/kibice.ts", "src/engine/flagi.ts"].map(czytaj).join("\n");
  ok(/profilKibicowMeczu|meczRelacji/.test(sz) && /jestDerby\(s, para\[0\], para\[1\]\)/.test(mz) && /zgodaKibicow\(s, kd0, kg0\)/.test(mz) && /kulturaTrybun\(s, kd0\)/.test(mz) && /wsparcieKibicow\(s, kd0/.test(mz)
    && !/rezerwaDla \|\| (kg|kb)\.rezerwaDla/.test(moduly) && !/łatka 1\.9: rezerwy nie mają relacji/.test(moduly),
    "sim = live: oba tory czytają te same funkcje kibiców; blokady rezerw z łatki 1.9 usunięte (jedno miejsce: kibiceRelacje/druzyna.ts)");
  ok(/WidokKlubu/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")) && /relacjeKlubuOpis\(s, klub\)/.test(czytaj("src/ui/WidokKlubu.tsx")) && /kulturaTrybun\(s, klub\)/.test(czytaj("src/ui/WidokKlubu.tsx")),
    "profil klubu (sekcja „Kibice”) — ten sam widok w karierze menedżera i zawodnika");
}

async function sekcja248HistoriaHerby() {
  console.log("\n248. 2.1.22 — historia kariery: przy klubie tylko herb (bez koszulki), brak herbu → neutralny zastępnik, „cz.k.” spójnie, wykres rozwoju z jednym pomiarem — jeden wiersz w obu karierach");
  await import("../herby-brakujace/png");
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const h = czytaj("src/ui/HistoriaKariery.tsx"), hk = czytaj("src/ui/HerbKlubuNazwa.tsx"), pz = czytaj("src/ui/ProfilZawodnika.tsx");
  const min = h.slice(h.indexOf("function Miniatura("), h.indexOf("function Sezony("));
  ok(/<HerbKlubuNazwa s=\{s\} nazwa=\{klub\}/.test(min) && !/StrojSvg|kity\(|tylkoKoszulka/.test(h), "historia kariery: przy klubie tylko herb (HerbKlubuNazwa) — bez koszulki, bez StrojSvg w module");
  ok(/HistoriaKariery/.test(pz) && /from "\.\.\/HistoriaKariery"/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "jeden wiersz historii: profil każdego zawodnika (podgląd klubu, skauting, transfery) i kariera zawodnika");
  ok(/br \? ` · \$\{ck \?\? "–"\} cz\.k\.`/.test(h) && /br \? ` · \$\{x\.ck \?\? "–"\} cz\.k\.`/.test(h) && /br \? " · – cz\.k\." : ""/.test(h) && !/!br[^;\n]{0,40}cz\.k\./.test(h), "„cz.k.”: bramkarz zawsze (– gdy brak danych), zawodnik z pola nigdy");
  ok(/if \(h\.typ === "nieznany"\) return <ZastepnikHerbu/.test(hk) && /export function ZastepnikHerbu/.test(hk), "klub bez herbu i barw → neutralna tarcza z inicjałem (nie zmyślony emblemat)");
  ustawZiarno(4242); const s = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  let wpisy = 0, nz = 0, bezRozw = 0, zaw = 0;
  for (const z of Object.values(s.zawodnicy)) { zaw++; if ((z.rozwoj?.length ?? 0) === 0) bezRozw++; for (const w of z.kariera ?? []) { wpisy++; if (herbDlaNazwy(s, w.klub).typ === "nieznany") nz++; } }
  ok(wpisy > 1000 && nz < wpisy * 0.02, `herby w historii: ${wpisy} wpisów, z zastępnikiem ${nz} (kluby bez danych o herbie i barwach)`);
  ok(/dane\.length < 2 \? <View accessibilityLabel=\{`Umiejętności teraz/.test(pz) && bezRozw > 0, `„Rozwój umiejętności” z jednym pomiarem (start = teraz) — punkt, nie słupek na całą szerokość (na starcie gry: ${bezRozw} z ${zaw} zawodników)`);
}

async function sekcja250PrzebiegSezonu() {
  console.log("\n250. 2.1.22 — punkt 194: przebieg sezonu (miejsce w tabeli po każdej kolejce) w historii kariery — oba tryby, sim = live, zapis");
  const SW = await import("../../src/engine/swiat");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const { zapisZTekstu } = await import("../../src/ui/zapis");
  // kariera menedżera: po każdej kolejce miejsce = miejsce klubu w tabeli (ta sama funkcja co ekran tabeli)
  const s = swiatKariery(2501, "menedzer");
  const zgodne: boolean[] = []; let k0 = s.kolejka;
  for (let d = 0; d < 120 && zgodne.length < 6; d++) {
    dalejDzien(s);
    if (s.kolejka !== k0) { k0 = s.kolejka; const l = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const m = SW.tabelaLigi(s, l).findIndex((w) => w.klubId === s.mojKlub) + 1; const p = s.pozycjeSezonu; zgodne.push(!!p && p.miejsca[p.miejsca.length - 1] === m && p.miejsca.length === s.kolejka && p.druzyn === l.kluby.length); }
  }
  ok(zgodne.length >= 4 && zgodne.every(Boolean), `menedżer: po każdej z ${zgodne.length} kolejek miejsce w przebiegu = miejsce w tabeli (${s.pozycjeSezonu?.miejsca.join(", ")})`);
  const PS = await import("../../src/engine/pozycjeSezonu"); const ligaM = s.ligi[s.kluby[s.mojKlub].poziom - 1].nazwa;
  const doH = PS.przebiegDoHistorii(s, ligaM);
  ok(doH?.pozycje.length === s.pozycjeSezonu?.miejsca.length && doH?.druzyn === s.pozycjeSezonu?.druzyn && !PS.przebiegDoHistorii(s, "inna liga"), "wpis historii sezonu dostaje przebieg tylko tej ligi i tego klubu (kopia, nie odwołanie)");
  const kopia = zapisZTekstu(JSON.stringify(s));
  ok(JSON.stringify(kopia.pozycjeSezonu) === JSON.stringify(s.pozycjeSezonu), "zapis i wczytanie: przebieg sezonu bez zmian");
  // kariera zawodnika i widok menedżera tego samego świata krok w krok: ten sam przebieg (klub zawodnika = s.mojKlub)
  const z = swiatKariery(2502, "zawodnik");
  const w = krokWKrok(z, (_x, i) => (i < 75 ? "dzien" : null), 25020, (x) => JSON.stringify(x.pozycjeSezonu ?? null), { losZgodny: true });
  ok(w.rozne === 0 && (z.pozycjeSezonu?.miejsca.length ?? 0) >= 2, `kariera zawodnika = menedżer krok w krok: ten sam przebieg (${w.kroki} dni, ${z.pozycjeSezonu?.miejsca.length ?? 0} kolejek, różnic 0, inny los ${w.innyLos})`);
  // jeden zapis w silniku (wspólna kolejka) i wpis do historii sezonu; jeden klocek wykresu w obu karierach
  const sz = czytaj("src/engine/sezon.ts");
  ok(/s\.kolejka\+\+;\n\s*zapiszPozycjeKolejki\(s\);/.test(sz) && /\.\.\.przebiegDoHistorii\(s, stara\)/.test(sz), "silnik: zapis po s.kolejka++ we wspólnej kolejce (sim = live) i przebieg we wpisie historii sezonu");
  ok(/<PrzebiegSezonu pozycje=\{s\.pozycjeSezonu\.miejsca\}/.test(czytaj("src/ui/KarieraTrenera.tsx")) && /<PrzebiegSezonu pozycje=\{h\.pozycje\}/.test(czytaj("src/ui/KarieraTrenera.tsx")) && /<PrzebiegSezonu pozycje=\{s\.pozycjeSezonu\.miejsca\}/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")),
    "wykres: ten sam klocek (ui/historia/PrzebiegSezonu) w karierze trenera (bieżący sezon + każdy sezon historii) i w karierze zawodnika");
}

async function sekcja251PodatekNieruchomosci() {
  console.log("\n251. 2.1.22 — punkt 108: podatek od nieruchomości za własny obiekt klubu (ustawa o podatkach i opłatach lokalnych, M.P. 2025 poz. 726)");
  const PN = await import("../../src/engine/podatekNieruchomosci");
  const { zastosujZakladanie } = await import("../../src/engine/zakladanieKlubu");
  const { dataGry } = await import("../../src/engine/extranet");
  const { sumySezonu } = await import("../../src/engine/ksiegaFinansow");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(2511, "menedzer"); const k = s.kluby[s.mojKlub];
  ok(PN.PODATEK_NIERUCHOMOSCI.budowle === 0.02 && PN.PODATEK_NIERUCHOMOSCI.dzienRaty === 15 && PN.PODATEK_NIERUCHOMOSCI.dzienRatyStyczen === 31 && !PN.podatekKlubu(k).naliczany,
    "stawka od budowli 2% (art. 5 ust. 1 pkt 3), raty do 15. (za styczeń do 31.) — art. 6 ust. 9; klub bez własnego obiektu (prawdziwe kluby) — bez podatku");
  zastosujZakladanie(s, k.id, { forma: "spzoo", obiekt: "budowa", kadra: "otwarty", sztab: "sam" });
  const z = k.zakladanie!; const rok = dataGry(s).getFullYear();
  ok((z.wartoscObiektu ?? 0) > 60000 && z.rokObiektu === rok, `zakładanie z budową boiska zapisuje wartość budowli (${z.wartoscObiektu} zł) i rok oddania (${z.rokObiektu})`);
  const p = PN.podatekKlubu(k);
  ok(p.naliczany && p.roczny === Math.round((z.wartoscObiektu ?? 0) * 0.02) && p.rata === Math.round(p.roczny / 12) && p.odRoku === rok + 1, `podatek roczny ${p.roczny} zł, rata ${p.rata} zł, obowiązek od stycznia ${p.odRoku} (art. 6 ust. 2)`);
  ok(!PN.rozliczPodatekNieruchomosci(s).length && z.podatekDo == null, "w roku oddania obiektu — bez rat");
  z.rokObiektu = rok - 1; // obiekt oddany rok wcześniej: zaległe raty od stycznia bieżącego roku
  const d = dataGry(s), mies = d.getMonth(), dz = d.getDate();
  const oczek = mies + 1 - (dz >= (mies === 0 ? 31 : 15) ? 0 : 1);
  const ks = () => sumySezonu(s, k.id)?.sumy.obiekt?.[1] ?? null; // księga (gdy prowadzona dla klubu)
  const przed = ks(), kasa0 = k.kasa;
  const w = PN.rozliczPodatekNieruchomosci(s);
  const po = ks(), placono = kasa0 - k.kasa;
  ok((oczek <= 0 ? !w.length : w.length === 1 && placono === p.rata * oczek && (przed == null || po! - przed === placono)) && !PN.rozliczPodatekNieruchomosci(s).length,
    `raty za miesiące po terminie (${d.toISOString().slice(0, 10)}: ${Math.max(0, oczek)} × ${p.rata} zł = ${placono} zł z kasy${przed == null ? "" : ", w księdze „obiekt”"}), drugie wywołanie tego dnia — nic`);
  // klub AI z własnym obiektem — te same zasady (1:1): raty z jego kasy, bez wpisu w skrzynce gracza
  const ai = s.ligi[k.poziom - 1].kluby.map((id) => s.kluby[id]).find((x) => x && x.id !== k.id)!;
  zastosujZakladanie(s, ai.id, { forma: "spzoo", obiekt: "budowa", kadra: "otwarty", sztab: "sam" }); ai.zakladanie!.rokObiektu = rok - 1;
  const kasaAi = ai.kasa, wAi = PN.rozliczPodatekNieruchomosci(s), pAi = PN.podatekKlubu(ai);
  ok(oczek <= 0 || (kasaAi - ai.kasa === pAi.rata * oczek && !wAi.length), `klub AI z własnym obiektem (${ai.nazwa}) płaci na tych samych zasadach: ${kasaAi - ai.kasa} zł (${Math.max(0, oczek)} × ${pAi.rata} zł), bez wpisu w skrzynce gracza`);
  zastosujZakladanie(s, k.id, { forma: "uks", obiekt: "budowa", kadra: "otwarty", sztab: "sam" });
  ok(!PN.podatekKlubu(k).naliczany && /dzieci i młodzieży/.test(PN.podatekKlubu(k).powod), "UKS z własnym obiektem — zwolnienie z art. 7 ust. 1 pkt 5 (obiekt stowarzyszenia na sport dzieci i młodzieży)");
  zastosujZakladanie(s, k.id, { forma: "stowarzyszenie", obiekt: "gminny", kadra: "otwarty", sztab: "sam" });
  ok(!PN.podatekKlubu(k).naliczany, "obiekt gminny w użyczeniu — podatek płaci właściciel (gmina), nie klub");
  ok(/rozliczPodatekNieruchomosci\(s\)/.test(czytaj("src/engine/sezon.ts")) && /<PodatekNieruchomosci s=\{s\}/.test(czytaj("src/ui/Finanse.tsx")), "rozliczenie co kolejkę we wspólnej kolejce silnika; sekcja w Finansach (tylko klub z własnym obiektem)");
}

async function sekcja252ZapisyStarychWersji() {
  console.log("\n252. 2.1.22 — G2-B: zapisy starych wersji (2.1.10 → teraz) wczytują się i grają dalej, ucięty zapis → kopia + komunikat");
  const zlib = await import("node:zlib"); const os = await import("node:os"); const { execFileSync } = await import("node:child_process");
  const Z = await import("../../src/ui/zapis"); const O = await import("../../src/ui/zapisOdporny");
  const { dalejDzienZawodnika, mojZawodnik } = await import("../../src/engine/karieraZawodnika");
  const KAT = process.env.DZ_STARE_ZAPISY || path.join(os.tmpdir(), "dz-stare-zapisy");
  const WYM = { "2.1.10": "d85013a00", "2.1.17": "857f8b934" } as Record<string, string>; // najstarsza i ostatnia wydana (pełna lista: scripts/zapis-migracje/generuj.mjs)
  const brak = Object.entries(WYM).filter(([w]) => !fs.existsSync(path.join(KAT, `${w}-menedzer.json.gz`)) || !fs.existsSync(path.join(KAT, `${w}-zawodnik.json.gz`)));
  if (brak.length) try { execFileSync("node", [path.join(GRA, "scripts/zapis-migracje/generuj.mjs"), KAT, ...brak.map(([w, c]) => `${w}=${c}`)], { stdio: "ignore", timeout: 1500000 }); } catch { /* sprawdzenie niżej */ }
  const pliki = fs.existsSync(KAT) ? fs.readdirSync(KAT).filter((f) => /^2\.\d+\.\d+-(menedzer|zawodnik)\.json\.gz$/.test(f)).sort() : [];
  ok(Object.keys(WYM).every((w) => pliki.includes(`${w}-menedzer.json.gz`) && pliki.includes(`${w}-zawodnik.json.gz`)), `zapisy wygenerowane kodem wydań (git worktree): ${pliki.length} plików (${[...new Set(pliki.map((f) => f.split("-")[0]))].join(", ")})`);
  const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  for (const f of pliki) {
    const [wersja, tr] = f.replace(".json.gz", "").split("-"); const kz = tr === "zawodnik";
    const tekst = zlib.gunzipSync(fs.readFileSync(path.join(KAT, f))).toString("utf8"); const surowy = JSON.parse(tekst) as StanGry;
    let s: StanGry | null = null, blad = "";
    try { s = cisza(() => Z.zapisZTekstu(tekst)); } catch (e) { blad = (e as Error).message; }
    const okWcz = !!s && s.sezon === surowy.sezon && Object.keys(s.kluby).length === Object.keys(surowy.kluby).length && !!s.kluby[s.mojKlub] && (!kz || (!!s.karieraZawodnika && !!mojZawodnik(s)));
    let dni = 0; if (s && okWcz) try { for (; dni < 10; dni++) cisza(() => (kz ? dalejDzienZawodnika(s!) : dalejDzien(s!))); } catch (e) { blad = `dzień ${dni}: ${(e as Error).message.slice(0, 100)}`; }
    let obieg = false; if (s && !blad) { try { const t2 = JSON.stringify(s); obieg = JSON.stringify(cisza(() => Z.zapisZTekstu(t2))) === JSON.stringify(cisza(() => Z.zapisZTekstu(JSON.stringify(cisza(() => Z.zapisZTekstu(t2)))))); } catch (e) { blad = `obieg: ${(e as Error).message.slice(0, 100)}`; } }
    ok(okWcz && dni === 10 && obieg && !blad, `zapis ${wersja} (${kz ? "kariera zawodnika" : "menedżer"}, ${Math.round(tekst.length / 1024)} KB): wczytany, 10 dni gry, zapis → wczytanie stabilne${blad ? ` — ${blad}` : ""}`);
  }
  // ucięty zapis: główny przerwany w połowie (bez znacznika), brak roboczego → kopia zapasowa + wpis w skrzynce
  const ost = pliki.find((f) => f.endsWith("-menedzer.json.gz")); if (!ost) return;
  const dobry = zlib.gunzipSync(fs.readFileSync(path.join(KAT, ost))).toString("utf8");
  const m = O.magazynWPamieci(); const KL = "menedzer-zapis-1", KOP = "menedzer-zapis-1-kopia";
  await O.zapiszBezpiecznie(m, KL, dobry); await m.wstaw(KOP, dobry); await m.wstaw(KL, dobry.slice(0, Math.floor(dobry.length / 2)));
  const o = await O.odczytajBezpiecznie(m, KL, "menedzer", [KOP]);
  const s = o ? cisza(() => Z.poOdzysku(Z.zapisZTekstu(o.tekst), o.zrodlo)) : null;
  const wpis = s?.wiadomosci?.find((w) => /Główny zapis był uszkodzony/.test(typeof w === "string" ? w : (w as { tekst?: string }).tekst ?? ""));
  ok(!!o && o.zrodlo === KOP && !!wpis, `ucięty główny zapis (połowa JSON) → wczytana kopia zapasowa (${o?.zrodlo}) i wpis w skrzynce gracza`);
  ok(Z.opisOdzysku("glowny") === null && /przerwany/.test(Z.opisOdzysku("roboczy") ?? "") && /autozapis nr 2/.test(Z.opisOdzysku("auto-2") ?? ""), "komunikat wg źródła: główny — brak, roboczy — „przerwany, nic nie przepadło”, autozapis — numer");
  ok(/poOdzysku\(przygotuj\(JSON\.parse\(o\.tekst\) as StanGry\), o\.zrodlo\)/.test(czytaj("src/ui/zapis.ts")) && (czytaj("src/ui/zapis.ts").match(/poOdzysku\(/g) ?? []).length >= 4, "wczytanie autozapisu i slotu (menedżer i zawodnik) — ten sam komunikat odzysku");
}

async function sekcja253DostepnoscG2C() {
  console.log("\n253. 2.1.22 — G2-C: tryb dla daltonistów (barwy drużyn na minimapie, w statystykach i barwy klubów ligi) i rozmiar tekstu z systemu + suwak");
  const KO = await import("../../src/ui/dostepnosc/kolory");
  const { barwyKlubu } = await import("../../src/data/barwy");
  const TRYBY = ["deuteranopia", "protanopia", "tritanopia"] as const;
  const minimapa = TRYBY.map((tr) => KO.deltaEWidziana(...KO.paraDruzyn("#ffce47", "#5aa9ff", tr), tr));
  ok(minimapa.every((d) => d >= KO.PROG_ROZROZNIENIA), `minimapa meczu na żywo (żółty/niebieski): ΔE widziane ${minimapa.map((d) => d.toFixed(0)).join(" / ")} (deuter./prot./tryt.) ≥ ${KO.PROG_ROZROZNIENIA}`);
  // barwy klubów: każda para drużyn ligi (gospodarz–gość) po korekcie paraDruzyn rozróżnialna w każdym trybie
  const s = swiatMenedzera(); let par = 0, korekt = 0; const zle: string[] = [];
  for (const l of s.ligi.slice(0, 4)) for (const a of l.kluby) for (const b of l.kluby) { if (a >= b) continue; par++;
    const ka = barwyKlubu(s.kluby[a].nazwa)[0], kb = barwyKlubu(s.kluby[b].nazwa)[0];
    for (const tr of TRYBY) { const [x, y] = KO.paraDruzyn(ka, kb, tr); if (y !== kb) korekt++; if (KO.deltaEWidziana(x, y, tr) < KO.PROG_ROZROZNIENIA) zle.push(`${s.kluby[a].nazwa}–${s.kluby[b].nazwa} (${tr})`); } }
  ok(par > 300 && !zle.length, `barwy klubów: ${par} par drużyn (4 szczeble) × 3 tryby — wszystkie rozróżnialne po korekcie (poprawionych ${korekt}; zostało złych ${zle.length}${zle.length ? ": " + zle.slice(0, 3).join(", ") : ""})`);
  // koszulki meczu (dobór strojów z kolizją wg uchwały PZPN) na mapie 2D meczu na żywo: para gospodarz–gość po korekcie
  const { dobierzStroje } = await import("../../src/ui/strojeDane");
  let mecze = 0; const zleK: string[] = [];
  for (const l of s.ligi.slice(0, 2)) for (const a of l.kluby) for (const b of l.kluby) { if (a === b) continue; mecze++;
    const st = dobierzStroje(s.kluby[a], s.kluby[b], "dom");
    for (const tr of TRYBY) { const [x, y] = KO.paraDruzyn(st.dom.pole.baza, st.gosc.pole.baza, tr); if (KO.deltaEWidziana(x, y, tr) < KO.PROG_ROZROZNIENIA) zleK.push(`${s.kluby[a].nazwa}–${s.kluby[b].nazwa} (${tr})`); } }
  ok(mecze > 500 && !zleK.length && /const st = dobierzStroje\(kd, kg/.test(czytaj("src/ui/MeczNaZywo.tsx")) && /koloryDruzyn\(st\.dom\.pole\.baza, st\.gosc\.pole\.baza\)/.test(czytaj("src/ui/MeczNaZywo.tsx")),
    `mapa 2D meczu na żywo w barwach koszulek meczu: ${mecze} meczów (2 szczeble) × 3 tryby — rozróżnialne po korekcie (złych ${zleK.length}${zleK.length ? ": " + zleK.slice(0, 3).join(", ") : ""})`);
  const D = await import("../../src/ui/dostepnosc");
  ok(D.skalaSystemowa() === 1 && D.SKALA_MIN === 0.85 && D.SKALA_MAX === 1.6 && D.SKALA_KROK === 0.05, "rozmiar systemowy (poza Safari z Dynamic Type — 100%), suwak 85–160% co 5%");
  const pd = czytaj("src/ui/dostepnosc/PanelDostepnosci.tsx"), di = czytaj("src/ui/dostepnosc/index.ts");
  ok(/accessibilityRole="adjustable"/.test(pd) && /name: "increment"/.test(pd) && /Systemowy \(/.test(pd) && /CSS\.supports\?\.\("font", "-apple-system-body"\)/.test(di) && /skalaTekstu: "system"/.test(di),
    "panel: opcja „Systemowy” (Dynamic Type przez -apple-system-body), suwak z rolą „adjustable” (czytnik: zwiększ/zmniejsz), domyślnie systemowy");
}

async function sekcja254PrzebiegUrazu() {
  console.log("\n254. 2.1.22 — G2-D: przebieg urazu (etapy, dni do powrotu) i okno ryzyka nawrotu w szatni — obie kariery, dane z silnika");
  const U = await import("../../src/engine/urazy");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(2541, "menedzer"); const k = s.kluby[s.mojKlub]; const z = s.zawodnicy[k.zawodnicy[5]];
  const dz = U.dzisiaj(s);
  U.nadajUraz(s, z, "Naderwanie mięśnia dwugłowego uda", 28);
  const u = z.uraz!;
  ok(!!u && u.od === dz && u.do === dz + 28 && u.od <= (u.indyw ?? u.do) && (u.indyw ?? u.do) <= (u.pelny ?? u.do) && (u.pelny ?? u.do) <= u.do, `uraz ${u?.typ}: etapy rosnąco — leczenie od ${u?.od}, indywidualny od ${u?.indyw}, pełny trening od ${u?.pelny}, gotowy ${u?.do}`);
  // okno nawrotu: ta sama funkcja co w silniku, dzień po dniu
  const zw = s.zawodnicy[k.zawodnicy[6]]; zw.powrotPoUrazie = dz - 3; zw.skrotRehab = 5;
  const zgodne = Array.from({ length: 23 }, (_, d) => { zw.powrotPoUrazie = dz - d; return Math.abs(U.ryzykoNawrotu(s, zw) - U.ryzykoNawrotuWDniu(s, zw, d)) < 1e-12; }).every(Boolean);
  const krzywa = Array.from({ length: 22 }, (_, d) => U.ryzykoNawrotuWDniu(s, zw, d));
  ok(zgodne && krzywa.every((v, i) => i === 0 || v <= krzywa[i - 1]) && krzywa[21] === 1 && U.ryzykoNawrotuWDniu(s, zw, 22) === 1 && krzywa[0] > 1, `ryzyko nawrotu na wykresie = funkcja silnika (dni 0–22), maleje od ×${krzywa[0].toFixed(2)} do ×1 w 21 dni`);
  zw.powrotPoUrazie = undefined; zw.skrotRehab = undefined;
  const ps = czytaj("src/ui/szatnia/PanelSzatni.tsx"), pu = czytaj("src/ui/szatnia/PrzebiegUrazu.tsx");
  ok(/<PrzebiegUrazu s=\{s\} zid=\{zid\}/.test(ps) && /<PanelSzatni s=\{s\} zid=\{z\.id\}/.test(czytaj("src/ui/ProfilZawodnika.tsx")) && /<PanelSzatni s=\{s\} zid=\{z\.id\}/.test(czytaj("src/ui/zawodnik/SzatniaZawodnika.tsx")),
    "przebieg urazu w szatni — ten sam klocek w profilu zawodnika (menedżer) i zakładce „Szatnia” (kariera zawodnika)");
  ok(/ryzykoNawrotuWDniu\(s, z, d\)/.test(pu) && /OKNO_NAWROTU/.test(pu) && !/Math\.random/.test(pu), "wykres bez własnych liczb: etapy z Uraz (od, indyw, pelny, do), ryzyko z ryzykoNawrotuWDniu, okno z OKNO_NAWROTU");
  z.uraz = undefined; z.kontuzja = 0;
}

async function sekcja261KolnierzeZZapisu() {
  console.log("\n261. 2.1.22 — czas wczytania: kołnierze z zapisu (szybka ścieżka) dają te same stroje co pełne rozstrzygnięcie");
  const ZK = await import("../../src/ui/zapisKolnierze"), KS = await import("../../src/ui/kolnierzeSwiata"), SD = await import("../../src/ui/strojeDane");
  const { swiatKariery } = await import("../latka19/scenariusz"); const zlib = await import("node:zlib"); const os = await import("node:os"); const { execFileSync } = await import("node:child_process");
  const KAT = process.env.DZ_STARE_ZAPISY || path.join(os.tmpdir(), "dz-stare-zapisy");
  if (!fs.existsSync(path.join(KAT, "2.1.18-menedzer.json.gz"))) try { execFileSync("node", [path.join(GRA, "scripts/zapis-migracje/generuj.mjs"), KAT, "2.1.18=188738b48"], { stdio: "ignore", timeout: 1500000 }); } catch { /* raport niżej */ }
  const P10 = process.env.DZ_ZAPIS_SEZON10 || path.join(os.tmpdir(), "dz-sezony", "menedzer-sezon10.json.gz");
  if (!fs.existsSync(P10)) try { fs.mkdirSync(path.dirname(P10), { recursive: true }); execFileSync("npx", ["tsx", path.join(GRA, "scripts/zapis-migracje/rozmiar.ts"), "10", "menedzer"], { cwd: GRA, env: { ...process.env, DZ_ZRZUT: path.dirname(P10) }, stdio: "ignore", timeout: 7000000 }); } catch { /* raport niżej */ }
  const czytajGz = (p: string) => (fs.existsSync(p) ? (JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString("utf8")) as StanGry) : null);
  const zapisy: [string, StanGry | null][] = [["świeży (nowa kariera)", swiatKariery(261, "menedzer")], ["2.1.18 (stary kod)", czytajGz(path.join(KAT, "2.1.18-menedzer.json.gz"))], ["po 10 sezonach", czytajGz(P10)]];
  const stroje = (kluby: StanGry["kluby"]) => JSON.stringify(Object.values(kluby).filter((k) => k?.nazwa).map((k) => [k.nazwa, SD.kity(k)]));
  for (const [opis, s] of zapisy) {
    if (!s) { ok(false, `${opis}: brak zapisu do porównania`); continue; }
    // 1. wczytanie po aktualizacji: pełna ścieżka zapisuje kolnierzSol wszystkim klubom → zapis → 2. wczytanie: szybka ścieżka
    const pierwsze = structuredClone(s.kluby); const s1 = ZK.kolnierzePrzyWczytaniu(pierwsze); const pelna = stroje(pierwsze);
    const zapisane = JSON.parse(JSON.stringify(pierwsze)) as StanGry["kluby"]; // jak zapis do IndexedDB
    const s2 = ZK.kolnierzePrzyWczytaniu(zapisane); const szybka = stroje(zapisane);
    const wzor = structuredClone(s.kluby); KS.rozstrzygnijKolnierzeSwiata(wzor as never);
    ok(s2 === "zapis" && pelna === szybka && szybka === stroje(wzor),
      `${opis}: ${Object.keys(s.kluby).length} klubów — 1. wczytanie ${s1}, 2. wczytanie ${s2}: kity() wszystkich klubów identyczne z pełnym rozstrzygnięciem`);
  }
  const s0 = swiatKariery(261, "menedzer"); KS.rozstrzygnijKolnierzeSwiata(s0.kluby as never); const wzor = stroje(s0.kluby);
  const stary = structuredClone(s0.kluby); for (const k of Object.values(stary)) if (k) delete k.kolnierzSol;
  ok(ZK.kolnierzePrzyWczytaniu(stary) === "pelna" && stroje(stary) === wzor, "stary zapis bez kolnierzSol → pełne rozstrzygnięcie (te same stroje)");
  ok(/krok\("kołnierze świata", \(\) => \{ kolnierzePrzyWczytaniu\(s\.kluby\); \}\)/.test(czytaj("src/ui/zapis.ts")), "ui/zapis.ts przygotuj: kołnierze przez szybką ścieżkę");
}

async function sekcja260ZapisGzip() {
  console.log("\n260. 2.1.22 — G2-F: zapis gry w IndexedDB kompresowany gzipem (CompressionStream), format z wersją, stare zapisy bez zmian");
  const G = await import("../../src/ui/zapisGzip"), { swiatKariery } = await import("../latka19/scenariusz");
  const tekst = JSON.stringify(swiatKariery(260, "menedzer"));
  const t0 = Date.now(), w = await G.spakuj(tekst), t1 = Date.now(), back = await G.rozpakuj(w), t2 = Date.now();
  const gz = G.jestGzip(w) ? w.b.byteLength : 0;
  ok(G.jestGzip(w) && back === tekst && gz > 0 && gz < tekst.length / 4,
    `nowy zapis kariery: ${(tekst.length / 1048576).toFixed(2)} MB → gzip ${(gz / 1048576).toFixed(2)} MB (×${(tekst.length / Math.max(1, gz)).toFixed(1)}), kompresja ${t1 - t0} ms, odczyt ${t2 - t1} ms; odczyt = ten sam tekst`);
  ok((await G.spakuj("{\"maly\":1}")) === "{\"maly\":1}" && (await G.rozpakuj(tekst)) === tekst, "małe wartości (indeks, meta) zostają napisem; stary zapis (napis) czytany bez zmian");
  const uciety = G.jestGzip(w) ? { ...w, b: w.b.slice(0, Math.floor(w.b.byteLength / 2)) } : w;
  ok((await G.rozpakuj(uciety)) === null && (await G.rozpakuj({ f: "gz9", b: new ArrayBuffer(4), n: 1 })) === null, "ucięty gzip albo nieznana wersja formatu → null (odczyt odporny bierze roboczy/autozapis/kopię)");
  const CS = (globalThis as { CompressionStream?: unknown }).CompressionStream; delete (globalThis as { CompressionStream?: unknown }).CompressionStream;
  let bez: unknown; try { bez = await G.spakuj(tekst); } finally { (globalThis as { CompressionStream?: unknown }).CompressionStream = CS; }
  ok(bez === tekst, "przeglądarka bez CompressionStream: zapis zwykłym napisem (jak dotąd)");
  const zg = czytaj("src/ui/zapisGzip.ts");
  ok(/new Worker\(URL\.createObjectURL/.test(zg) && /self\.postMessage\(\{ id, b \}, \[b\]\)/.test(zg) && /\?\? \(await gzipWWatku\(tekst\)\)/.test(zg),
    "kompresja w Web Workerze (A/B e2e4/gzipAB.js, 4,3 MB, CPU ×4: najdłuższa klatka 342 → 23 ms, zapis 452 → 166 ms); bez workera — w wątku");
  ok(/\(odesłanie 13 MB tekstu do głównego wątku/.test(zg) && /if \(!s\.migracjaMarek\) \{ migrujNazwyMarek\(s\); s\.migracjaMarek = 1; \}/.test(czytaj("src/ui/zapis.ts")),
    "czas wczytania: rozpakowanie gzip w wątku (worker wolniejszy — odesłanie tekstu); migracja nazw marek (przejście całego stanu, 0,3–0,6 s na SE2) raz na zapis");
  const z = czytaj("src/ui/zapis.ts");
  ok(/return rozpakuj\(v\);/.test(z) && /const w = await spakuj\(v\);/.test(z) && /st\.put\(w, k\)/.test(z), "magazyn IndexedDB (ui/zapis.ts pobierz/wstaw): wszystkie zapisy (główny, roboczy, autozapisy, sloty, kopia) przez gzip — odczyt odporny bez zmian");
}

async function sekcja259KwestieBezPowtorek() {
  console.log("\n259. 2.1.22 — pkt 47 cz. 2: ta sama osoba nie powtarza tej samej kwestii w sezonie (pamięć zapisu, bez losowania)");
  const KO = await import("../../src/engine/generatorRozmow/kwestiaOsoby"), { swiatKariery } = await import("../latka19/scenariusz");
  const s = swiatKariery(259, "menedzer"), pula = Array.from({ length: 10 }, (_, i) => `Kwestia testowa numer ${i + 1} dla sprawdzianu.`);
  const a = Array.from({ length: 10 }, () => KO.kwestiaOsoby(s, "trenerAkademii|U19", pula)), b = KO.kwestiaOsoby(s, "trenerAkademii|U17", pula);
  const s2 = swiatKariery(259, "menedzer"), a2 = Array.from({ length: 10 }, () => KO.kwestiaOsoby(s2, "trenerAkademii|U19", pula));
  ok(new Set(a).size === 10 && pula.includes(b) && JSON.stringify(a) === JSON.stringify(a2),
    "kwestiaOsoby: 10 wypowiedzi tej samej osoby — 10 różnych kwestii; inna osoba może powiedzieć to samo; ten sam zapis → ta sama kolejność (sim = live)");
  const lj = czytaj("src/engine/ligaJuniorow.ts"), dz = czytaj("src/engine/generatorZyciaKlubu/decyzje.ts"), tz = czytaj("src/engine/karuzelaTrenerska/tozsamosc.ts"), sc = czytaj("src/engine/generatorRozmow/sceny.ts");
  const warianty = (klucz: string) => (sc.match(new RegExp(`${klucz}: \\["\\[([^\\]]*)\\]`))?.[1] ?? "").split("|").length;
  ok(/kwestiaOsoby\(s, `trenerAkademii\|\$\{kat\}`/.test(lj) && /kwestiaOsoby\(x\.s, `ojciecSponsor\|/.test(dz) && /kwestiaOsoby\(s, `trenerKryzys\|\$\{t\.trener\}`/.test(tz),
    "podpięte: trener akademii (junior miesiąca), ojciec-sponsor, trener rywala po serii porażek — kwestie per osoba");
  ok(/tekst: reakcja\(`z_reak_\$\{d\.ocena\}`\)/.test(sc) && /tekst: reakcja\(`z_reak_budzet_/.test(sc) && /\{ zapisz: o\.zapisz, max: 9 \}/.test(sc) && ["z_reak_zadowolony", "z_reak_neutralny"].every((k) => warianty(k) >= 8) && warianty("z_reak_niezadowolony") >= 6,
    `reakcje trenera na kwartalnym spotkaniu z zarządem przez strażnika osoby (unikalnie «zarzad|trener», bez zużycia w podglądzie): ${warianty("z_reak_zadowolony")}/${warianty("z_reak_neutralny")}/${warianty("z_reak_niezadowolony")} wariantów (było 3/3/3 — powtórka w sezonie)`);
}

async function sekcja258OdmianaMorfeusz() {
  console.log("\n258. 2.1.22 — pkt 47: odmiana imion, nazwisk, klubów i miejscowości w dialogach sprawdzona słownikiem Morfeusz 2 (SGJP)");
  const O = await import("../../src/engine/generatorRozmow/odmiana");
  // wzorce potwierdzone Morfeuszem 2 (scripts/jezyk/sprawdzOdmiane.py); przed poprawką gra mówiła: Cezary'ego, Marceliego,
  // Wróbela, Oleka, Binieka, Chowanca, Niedźwiedźa, Spójnii, Kanii, w Bochnii, w Chełmiu, w Chełmeku, w Bobreku
  const W: [string, string, string][] = [
    [O.imieP("Cezary", "D") ?? "", "Cezarego", "Cezary D"], [O.imieP("Cezary", "C") ?? "", "Cezaremu", "Cezary C"], [O.imieP("Marceli", "D") ?? "", "Marcelego", "Marceli D"],
    [O.imieP("Antoni", "D") ?? "", "Antoniego", "Antoni D"], [O.imieP("Jeremy", "D") ?? "", "Jeremy'ego", "Jeremy D (obce)"],
    [O.nazwiskoP("Wróbel", "D") ?? "", "Wróbla", "Wróbel D"], [O.nazwiskoP("Olek", "N") ?? "", "Olkiem", "Olek N"], [O.nazwiskoP("Biniek", "D") ?? "", "Bińka", "Biniek D"],
    [O.nazwiskoP("Chowaniec", "C") ?? "", "Chowańcowi", "Chowaniec C"], [O.nazwiskoP("Niedźwiedź", "D") ?? "", "Niedźwiedzia", "Niedźwiedź D"],
    [O.nazwiskoP("Kania", "D") ?? "", "Kani", "Kania D"], [O.nazwiskoP("Wieczorek", "D") ?? "", "Wieczorka", "Wieczorek D"], [O.nazwiskoP("Krawiec", "C") ?? "", "Krawcowi", "Krawiec C"],
    [O.klubP("Spójnia Landek", "Landek", "D") ?? "", "Spójni", "Spójnia D"], [O.klubP("Legia Warszawa", "Warszawa", "N") ?? "", "Legią", "Legia N"],
    [O.miastoMs("Bochnia") ?? "", "Bochni", "w Bochni"], [O.miastoMs("Chełmek") ?? "", "Chełmku", "w Chełmku"], [O.miastoMs("Bobrek") ?? "", "Bobrku", "w Bobrku"],
    [O.miastoMs("Bytom") ?? "", "Bytomiu", "w Bytomiu"], [String(O.miastoMs("Chełm")), "null", "Chełm — niepewne (nie „Chełmiu”)"],
  ];
  const zle = W.filter(([a, b]) => a !== b);
  ok(zle.length === 0, `${W.length} wzorców odmiany zgodnych ze słownikiem${zle.length ? " · źle: " + zle.map(([a, b, c]) => `${c}: ${a} ≠ ${b}`).join(", ") : ""}`);
  const kr = czytaj("src/engine/kronikaSwiata/index.ts"), pl = czytaj("src/engine/statystykiLigowe/plan.ts");
  ok(O.osobaZNapisuP("Piotr Plewnia", "B") === "Piotra Plewnię" && O.osobaP("Maksymilian", "Soja", "D") === "Maksymiliana Soi" && O.zZe("Śląska") === "ze" && O.zZe("Stali") === "ze" && O.zZe("Sokoła") === "z" && O.zZe("Wisły") === "z" && O.zZe("Wrocławia") === "ze" && O.nazwiskoP("Suleja", "C") === "Sulei"
    && /\$\{zZe\(od\)\} \$\{od\} do \$\{dd\}/.test(kr) && /zastępuje \$\{osobaZNapisuP\(t\.stary, "B"\)\}/.test(kr) && /Warto zacząć od \$\{mlodzi\.map\(\(z\) => `\$\{osobaP\(/.test(pl),
    "po przyimkach właściwy przypadek (LanguageTool PREP_CASUS 63 → 11 w 120 dniach gry): „ze Śląska Wrocław do Lecha Poznań”, „zastępuje Piotra Plewnię”, „od Maksymiliana Soi”");
  ok(O.klubP("Hetman Zamość", "Zamość", "D", false) === "Hetmana Zamość" && O.klubP("Przebój Wolbrom", "Wolbrom", "D", false) === "Przeboju Wolbrom" && O.klubP("Bruk-Bet Termalica Nieciecza", "Nieciecza", "D", false) === "Bruk-Betu Termaliki Nieciecza"
    && /spierają się o \$\{o\}/.test(czytaj("src/engine/generatorSztabu/zycieRozbudowa.ts")) && /klubP: klubP\(k\.nazwa, k\.miasto, "Ms", false\)/.test(czytaj("src/engine/smaczki/rekordy.ts")),
    "bramka LanguageTool znalazła i poprawiono: „z Hetman Zamość”, „do Przebój Wolbrom”, „do Bruk-Bet Termaliki”, „w Hutnik Kraków”, „co do kto zamawia” (13 rdzeni klubów z Morfeusza 2)");
  const pr = JSON.parse(czytaj("scripts/jezyk/progi.json")) as { suma: number; reguly: Record<string, number>; ostre: Record<string, string[]> };
  ok(fs.existsSync(path.join(GRA, "scripts/jezyk/bramka.sh")) && pr.suma <= 63 && pr.reguly.PREP_CASUS <= 5 && pr.ostre.PREP_CASUS.length <= 3 && Array.isArray(pr.ostre.Z_ZE),
    `bramka polszczyzny (scripts/jezyk/bramka.sh, LanguageTool lokalnie): suma ≤ ${pr.suma}, reguły ostre — każde trafienie spoza listy (${pr.ostre.PREP_CASUS.join(", ")}) oblewa`);
  ok(fs.existsSync(path.join(GRA, "scripts/jezyk/sprawdzOdmiane.py")) && /morfeusz\.sgjp\.pl\/doc\/license/.test(czytaj("scripts/jezyk/sprawdzOdmiane.py")),
    "pełny sprawdzian (6193 formy świata gry) — scripts/jezyk: zrzutOdmiany.ts + sprawdzOdmiane.py (Morfeusz 2, BSD-2, poza grą)");
}

async function sekcja257GlosyAZ() {
  console.log("\n257. 2.1.22 — pkt 46 GŁOSY A–Z (część 1): spis mówiących miejsc z kodu, barwa z roli rozmówcy, rozmowa tekstowa z głosem");
  const R = await import("../../src/ui/glosy/rolaRozmowcy"), SP = await import("../glosy/spisGlosow");
  const role = R.ROLA_GLOSU_ROZMOWCY, rozne = new Set(Object.values(role));
  ok(role.prezes === "prezes" && role.lekarz === "sztab" && role.sedzia === "sedzia" && role.kibic === "kibic" && role.dziennikarz === "dziennikarz" && role.rywalTrener === "trener" && rozne.size >= 6,
    `każdy rozmówca ma barwę ze swojej roli (${Object.keys(role).length} ról rozmówcy → ${rozne.size} głosów; prezes/sztab/sędzia nie mówią głosem zawodnika)`);
  const rz = czytaj("src/ui/Rozmowa.tsx");
  ok(/mow\(k\.tekst, ROLA_GLOSU_ROZMOWCY\[r\.rola\]/.test(rz) && /dna: r\.dna, wiek: r\.wiek/.test(rz) && !/else mow\(k\.tekst, "zawodnik"/.test(rz), "rozmowa 1:1: głos rozmówcy z roli, DNA i wieku (ten sam człowiek — ten sam głos)");
  const rw = czytaj("src/ui/szatnia/RozmowaWidok.tsx"), pr = czytaj("src/ui/szatnia/ProsbaDoMenedzera.tsx");
  ok(/Odsłuchaj/.test(rw) && /if \(l\.kto === "narracja"\) continue/.test(rw) && /ROLA_GLOSU_LINII\[l\.kto\]/.test(rw) && (pr.match(/glosy=\{glosy\}/g) ?? []).length === 2,
    "rozmowa tekstowa (bez 3D): „🔊 Odsłuchaj” czyta kwestie po kolei głosami osób, narracji nie czyta; prośba zawodnika — głos z DNA jak w 3D");
  const sp = SP.spisSystemow(), nieme = [...new Set(sp.flatMap((w) => w.nieme))].sort(), znane = Object.keys(SP.DO_ZROBIENIA).sort();
  ok(sp.length === 24 && JSON.stringify(nieme) === JSON.stringify(znane), `spis A–Z: ${sp.length} systemów rozmów; nieme ekrany tylko znane z listy do zrobienia (${nieme.join(", ") || "—"}) — nowe nieme miejsce zatrzyma test`);
  const mw = SP.wywolaniaMow(), uz = new Set([...mw.map((x) => x.rola.replace(/"/g, "")), ...Object.values(role)]);
  ok(["prezes", "sztab", "kibic", "sedzia", "dziennikarz", "trener", "zawodnik", "spiker", "komentator"].every((r) => uz.has(r)), `role głosu w użyciu: ${[...uz].filter((r) => /^[a-z]+$/.test(r)).sort().join(", ")} (${mw.length} wywołań mow())`);
}

async function sekcja256PrzegladEkranow() {
  console.log("\n256. 2.1.22 — uwagi 1–8 z przeglądu ekranów (G2-A): próg 10 px, kontrast AA, zawijanie zamiast ucinania na SE2");
  const NW = await import("../../src/ui/naszywkiWektorowe"), MU = await import("../../src/ui/kontrastTekstu"), BR = await import("../../src/data/barwy");
  const tok = czytaj("src/ui/ds/tokeny.ts"), skala = [...tok.matchAll(/: t\((\d+(?:\.\d+)?), "/g)].map((m) => Number(m[1]));
  ok(/export const TEKST_MIN = 10;/.test(tok) && skala.length >= 10 && skala.every((x) => x >= 10), "tokeny ds: TEKST_MIN = 10 px, cała skala typografii nie schodzi niżej");
  const zle: string[] = [];
  for (const f of pliki(path.join(GRA, "src/ui")).filter((x) => x.endsWith(".tsx")))
    fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { for (const m of l.matchAll(/fontSize: ?([0-9](?:\.[0-9]+)?)(?![.\d])(?! \/\* ds: drobny druk)/g)) zle.push(`${path.relative(GRA, f)}:${i + 1} (${m[1]} px)`); });
  ok(zle.length === 0, `tekst < 10 px tylko jako oznaczony wyjątek „ds: drobny druk” (grafika TV, mapa, karta, boisko) — bez oznaczenia: ${zle.length}${zle.length ? " · " + zle.slice(0, 3).join(", ") : ""}`);
  const nk = czytaj("src/ui/ds/naglowekKariery.tsx");
  ok(/Math\.max\(TEKST_MIN, fs\(8\.5\)\)/.test(nk) && !/fontSize: fs\((8|9)(\.\d)?\)/.test(nk), "nagłówek kariery: „EST.” i podpisy skalowane na SE2 nie schodzą poniżej progu");
  ok(/ust === o\.v \? "#0b1a10"/.test(czytaj("src/ui/three/renderer/UstawieniaRenderera.tsx")), "Ustawienia grafiki: wybrany chip („Automatycznie”) — ciemny napis zamiast białego (1,92:1 → ≥ 4,5:1)");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const sw = swiatKariery(256, "menedzer"); let bez = 0, ile = 0;
  for (const id of Object.keys(sw.kluby)) { const [k1, k2] = BR.barwyKlubu(sw.kluby[id].nazwa); ile++; if (NW.kontrastKolorow(MU.naTle(k2, k1), k1) < 4.5 || NW.kontrastKolorow(MU.naTle("#ffffff", k1), k1) < 4.5) bez++; }
  ok(bez === 0, `Muzeum: napisy na barwach klubu ≥ 4,5:1 dla ${ile} klubów (Jagiellonia: żółty 3,30 → biały ${NW.kontrastKolorow(MU.naTle("#f6c700", "#d21f27"), "#d21f27").toFixed(2)})`);
  const tr = czytaj("src/ui/Transfery.tsx"), pk = czytaj("src/ui/sztab/PersonelKlubu.tsx"), rh = czytaj("src/ui/szatnia/BlokRehabilitacji.tsx"), kk = czytaj("src/ui/KartaKolekcjonerska.tsx");
  ok(/numberOfLines=\{2\}>\{imieINazwisko\(z\)\}/.test(tr) && /numberOfLines=\{2\}>\{z\.wiek\} l\.\{z\.wzrost/.test(tr), "lista transferów: nazwisko i dane (wiek · wzrost/waga · klub) zawijają się do 2 linii zamiast wielokropka");
  ok((pk.match(/numberOfLines=\{2\}/g) ?? []).length >= 4, "Sztab: nazwy ról, tytuły i kwalifikacje personelu w 2 liniach");
  ok(/maxWidth: "100%"/.test(rh) && /flexShrink: 1/.test(rh), "szatnia: „szybszy powrót (−N dni, większe ryzyko nawrotu)” zawija się w przycisku (SE2)");
  ok(/numberOfLines=\{2\} style=\{\[TYP\.h3, \{ color: tekst, fontSize: 17/.test(czytaj("src/ui/ds/ekranyGry.tsx")) && /numberOfLines=\{2\}>\{kluczowy \? "★ " : ""\}\{et\}/.test(czytaj("src/ui/ProfilZawodnika.tsx")),
    "SE2: tytuł karty ekranu i nazwa umiejętności w profilu („Naturalna sprawność”) — 2 linie zamiast wielokropka");
  const TX = await import("../../src/ui/ds/tekst");
  ok(TX.stylTytuluBelki("PKO BP Ekstraklasa", 160).linie === 2 && TX.stylTytuluBelki("PKO BP Ekstraklasa", 260).linie === 1 && TX.stylTytuluBelki("Tabela", 160).linie === 1,
    "belka zakładki: krótki tytuł, który się nie mieści („PKO BP Ekstraklasa” na SE2 obok logo i przycisku), dostaje 2. linię; szeroki ekran i krótkie tytuły bez zmian");
  ok(/\(W - 14 \* f - 0\.3 \* z\.nazwisko\.length\) \/ 1\.1/.test(kk), "karta kolekcjonerska: rozmiar nazwiska liczy wersaliki 900 i rozstrzelenie (Konstantopoulos mieści się)");
}

async function sekcja255DotykWykresow() {
  console.log("\n255. 2.1.22 — G2-E: wykresy interaktywne (podpowiedź po dotknięciu) — przebieg sezonu i ryzyko nawrotu, bez nowych zależności");
  const DW = await import("../../src/ui/historia/dotykWykresu");
  ok(DW.punktZX(4, 4, 300, 10) === 0 && DW.punktZX(304, 4, 300, 10) === 9 && DW.punktZX(154, 4, 300, 10) === 5 && DW.punktZX(-50, 4, 300, 10) === 0 && DW.punktZX(999, 4, 300, 10) === 9 && DW.punktZX(100, 4, 300, 1) === 0 && DW.punktZX(100, 4, 0, 5) === 0,
    "wybór punktu z położenia palca: krańce, środek, poza wykresem, jeden punkt, wykres bez szerokości");
  const ps = czytaj("src/ui/historia/PrzebiegSezonu.tsx"), pu = czytaj("src/ui/szatnia/PrzebiegUrazu.tsx");
  { // podpowiedź nie zasłania wybranego punktu (koło r≤6) i mieści się w wykresie — wysokości 96 (sezon) i 64 (ryzyko), SE2 i Pro
    let zle = 0, prob = 0;
    for (const [H, w] of [[96, 132], [64, 150]] as const) for (const szer of [280, 335, 400]) for (let y = 0; y <= H; y += 4) for (let x = 0; x <= szer; x += 7) {
      prob++; const { top, left } = DW.polozeniePodpowiedzi(x, y, szer, H, w);
      const nachodzi = x + 6 > left && x - 6 < left + w && y + 6 > top && y - 6 < top + 26;
      if (nachodzi || top < 0 || top + 26 > H || left < 0 || left + w > szer) zle++;
    }
    ok(zle === 0, `podpowiedź nigdy nie zasłania punktu i nie wychodzi poza wykres (${prob} położeń, złych ${zle})`);
    ok(/polozeniePodpowiedzi\(x\(dot\.idx\)/.test(ps) && /polozeniePodpowiedzi\(px\(dot\.idx\)/.test(pu), "oba wykresy liczą położenie podpowiedzi tą samą funkcją");
  }
  ok(/useDotykWykresu\(maly \? 0 : n, 4/.test(ps) && /\{\.\.\.\(maly \? \{\} : dot\.uchwyt\)\}/.test(ps) && /Kolejka \$\{dot\.idx \+ 1\}: \$\{pozycje\[dot\.idx\]\}\. miejsce/.test(ps),
    "przebieg sezonu: dotknięcie/przeciągnięcie → „Kolejka N: X. miejsce” z linią pomocniczą (mały wykres w historii — bez dotyku)");
  ok(/useDotykWykresu\(OKNO_NAWROTU \+ 1, 4/.test(pu) && /Dzień \$\{dot\.idx\}: ryzyko ×/.test(pu), "ryzyko nawrotu: dotknięcie → „Dzień N: ryzyko ×…”");
  const pkg = JSON.parse(czytaj("package.json")) as { dependencies?: Record<string, string> };
  ok(!!pkg.dependencies?.["react-native-svg"] && !/from "(react-native-gifted-charts|victory-native|react-native-chart-kit|react-native-responsive-linechart|react-native-wagmi-charts)"/.test(ps + pu + czytaj("src/ui/historia/dotykWykresu.ts")), "bez nowych zależności — własny klocek na react-native-svg i responderach React Native");
}

async function main() {
  const chce = (n: number) => !TYLKO || TYLKO.has(n);
  const sekcje: [number, () => void | Promise<void>][] = [[1, sekcjaSwiat], [2, sekcjaRejestry], [3, sekcjaImporty], [4, sekcjaDuplikaty], [5, sekcjaParytetDoc], [6, sekcjaKreatory], [7, sekcjaSwiatZawodnika], [8, sekcjaKreatorKlubu], [9, sekcjaKontrakty], [10, sekcjaMeczZawodnika], [11, sekcjaRozglos], [12, sekcjaKoniecKariery], [13, sekcjaPilkaZimowa], [14, sekcjaKreatory112],
    [15, sekcjaParytetAZ],
    // 17–19 (determinizm w osobnym procesie, krok w krok) przed 16: sekcja 16 gra prawdziwą karierę w tym samym procesie,
    // a część pamięci sesji silnika nie wraca do zera przy nowym świecie (patrz łatka 1.17)
    [17, sekcjaLudzieSwiata], [18, sekcjaKibiceRelacje], [19, sekcjaTrybuny], [16, sekcjaParytetAZDzialanie], [20, sekcjaKalendarz],
    [21, sekcja21], [22, sekcjaZywySwiat], [23, sekcjaPrzelom114], [24, sekcjaSztab115], [24, sekcjaKadry115], [25, sekcjaGrafika116],
    [26, sekcjaPrzepisy117], [27, sekcjaLatka119], [28, sekcjaSkaner], [29, sekcjaStroje119c], [30, sekcjaOcalone43], [31, sekcjaP2], [32, sekcjaP5Swiat], [33, sekcjaP3Oprawa], [34, sekcjaP4Dane], [35, sekcjaP6Grafika], [36, sekcjaP7], [37, sekcjaP8Twarze], [38, sekcjaP9], [39, sekcjaP10], [40, sekcjaP11Twarze], [41, sekcjaP12Herby], [42, sekcjaP13], [43, sekcjaP14Herby], [44, sekcjaP15Twarze], [45, sekcjaP16Sceny3d], [46, sekcjaP17Swiat], [47, sekcjaP18Herb3d], [48, sekcjaP19Portrety], [49, sekcjaP20Opaski], [50, sekcjaP21KreatorSprzet], [51, sekcja218Plynnosc], [52, sekcja219Obudowa], [53, sekcja219Bledy], [54, sekcja2110Wyglad], [55, sekcja2110Tozsamosc], [56, sekcja2111Rytualy], [57, sekcja2111Audyt3D], [58, sekcja2111PrzegladPol], [59, sekcja2111JedenOrganizm], [60, sekcja2112Bledy], [61, sekcja2112Osoby], [62, sekcja2113Latka], [63, sekcja2114UmowaButow], [64, sekcja2115OpaskaKapitana], [65, sekcja2112KadraKlubuZawodnika], [66, sekcja2116HistoriaHaliPlazy], [67, sekcja2117NagrodyHaliPlazy], [68, sekcja2118CzerwonaHaliPlazy], [69, sekcja2119FauleFutsal], [70, sekcja2120RezerwyPonadLige], [71, sekcja71StrojeUltra], [72, sekcja2120ZniknieteHerby], [73, sekcjaK1DuetKomentatorow], [74, sekcja74PrzepisyIfab], [75, sekcja75TabeleKryteria], [77, sekcja2121PucharyHaliPlazy], [90, sekcja90MojTydzien], [91, sekcja91ZapisOdporny], [92, sekcja92RozbicieNoty], [93, sekcja93Porownanie], [94, sekcja94Wyszukiwarka], [95, sekcja95Dostepnosc], [96, sekcja96CentrumPrzepisow], [97, sekcja97RelacjaTrenera], [98, sekcja98DrogaTrenera], [99, sekcja99UprawnieniaTrenera], [120, sekcja120ObciazeniaUrazy], [121, sekcja121Przedmeczowe], [122, sekcja122TestyPrzygotowan], [123, sekcja123PlanNauki], [124, sekcja124RozwojMinuty], [125, sekcja125Mentoring], [126, sekcja126Potencjal], [127, sekcja127Regeneracja], [128, sekcja128Kryzys], [129, sekcja129MechanizmUrazu], [130, sekcja130Rehabilitacja], [131, sekcja131Antydoping], [132, sekcja132Choroby], [133, sekcja133Przelozenia], [134, sekcja134TurniejHalowy], [135, sekcja135WarunkiUrazow], [136, sekcja136NoweKluby], [137, sekcja137SztabLicencje], [138, sekcja138JedenOrganizmUI], [139, sekcja139ParytetUrazow], [230, sekcja230LicencjeAI], [231, sekcja231PoprawkiE2E], [232, sekcja232Muzyka], [233, sekcja233ParytetZmeczenia], [234, sekcja234KadryProtokolu], [235, sekcja235MagazynPauza], [236, sekcja236Planer], [237, sekcja237Rozgrzewka], [238, sekcja238ZapisSceny], [239, sekcja239StatystykiMeczu], [240, sekcja240Protokol], [241, sekcja241Przerwa], [242, sekcja242PowtorkaModele], [243, sekcja243TerminyBilety], [244, sekcja244PrawaFinansowanie], [245, sekcja245DotacjeUlga], [246, sekcja246Stabilnosc], [247, sekcja247RezerwyKibice], [248, sekcja248HistoriaHerby], [250, sekcja250PrzebiegSezonu], [251, sekcja251PodatekNieruchomosci], [252, sekcja252ZapisyStarychWersji], [253, sekcja253DostepnoscG2C], [254, sekcja254PrzebiegUrazu], [255, sekcja255DotykWykresow], [256, sekcja256PrzegladEkranow], [257, sekcja257GlosyAZ], [258, sekcja258OdmianaMorfeusz], [259, sekcja259KwestieBezPowtorek], [260, sekcja260ZapisGzip], [261, sekcja261KolnierzeZZapisu]];
  // dane gry ładowane leniwie (silnik UEFA i kadry europejskie, rynek klubów UEFA, flagi kibiców) — jak aplikacja przed nową grą
  // (ui/zapis.ts: wczytajDaneGry). Bez tego sekcje bez symuluj() (18, 19 …) grały bez danych, a po sekcji 17 (symuluj je wczytuje)
  // — z danymi: wynik sekcji zależał od tego, co wcześniej działo się w procesie (--tylko 18 ≠ --tylko 17,18).
  await wczytajDaneGry();
  for (const [n, f] of sekcje) if (chce(n)) await f();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — parytet trybów: jeden silnik");
  process.exit(0);
}
void main();
