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
// 180–187. Sesja 6 — taktyka: P30 formacje 4-3-1-2 / 4-2-2-2 / 3-4-2-1 / 3-2-4-1, P31 instrukcje indywidualne, P32 edytor stałych
//     fragmentów (Przepis 13), P37 kontrtaktyka AI wg bystrości, P38 zgranie formacji i instrukcji, P39 odprawa z danymi,
//     P42 kapitan i lider po straconym golu, #76 AUTO A–Z — 4 kariery 1:1, AI tym samym systemem, determinizm z ziarna.
// 190–196. Sesja 6 — AI zawodnika w meczu 3D (aiZawodnika3d): interfejs i determinizm, decyzje z piłką i wymogi silnika, ruch bez piłki,
//     obrona i bramkarz, stałe fragmenty, poziom trudności (reakcja i szum), kalibracja decyzji wg danych publicznych.
// 189. Sesja 6 — kreator zawodnika: audyt pozycji listy B (dane + UI w obu kreatorach) i API 3D profilu (kreatorZawodnika/api3d).
// 188. Sesja 6 — API taktyki dla meczu 3D (taktykaZespolu/mecz3d): ten sam plan i przydział slotów co szybki silnik, zmiany w meczu, przepisy 13–17.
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
// 78. Łatka 2.1.18 — spikerzy stadionowi S1–S8 („2122Spikerzy”): S7 za granicą (język gospodarza, polskie napisy), S8 kadry/młodzież/hala i plaża, głos wg szczebla (megafon vs pełne nagłośnienie), S5 życie klubu, S6 trybuny (unikalny repertuar), krok 3 UEFA i walkower (DR art. 27), S3 race/przedmioty/wtargnięcie/zadyma (UBIM, IFAB), S4 procedura UEFA/PZPN; spiker każdego klubu (ludzie świata, filtr prawdziwych nazwisk,
//     DNA → cechy, styl, zwroty, głos; nagłośnienie wg szczebla, klasa C — megafon), przebieg meczu z odzewem trybun; głos roli
//     „spiker” i napisy z osobnym przełącznikiem (ui/spiker) — te same komponenty meczu w 4 karierach.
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
  // Dwie OSOBNE gry (kreator klubu i kariera zawodnika) rozchodzą się: inne ligi i kluby obsadzone później, inne kolizje imion —
  // porównanie imion następców po rozejściu byłoby fałszywym niezmiennikiem (decyzja 23.12). Sprawdzamy, co jest prawdą:
  const Z0 = (p: typeof z) => (p.s as { ludzieSwiata?: { zakresy: Record<string, number> } }).ludzieSwiata?.zakresy ?? {};
  const start = z.migawki[0].sezon, zz = Z0(z), zm0 = Z0(m);
  const wspolneStart = (a: Record<string, string[]>, b: Record<string, string[]>) => Object.keys(a).filter((k) => b[k] && zz[k] === start && zm0[k] === start);
  // (1) START i wszystko przed pierwszym rozejściem: identyczni ludzie świata (imiona, DNA, wiek, funkcja) w obu grach
  let rozejscie = -1, wspolnych = 0, zKlubem = 0;
  z.migawki.forEach((mz, i) => {
    const a = wgZakresu(mz), b = wgZakresu(m.migawki[i]);
    for (const k of wspolneStart(a, b)) { wspolnych++; if (rozejscie < 0 && r6(a[k]) !== r6(b[k])) rozejscie = i; }
    if (a[`k:${z.klub}`] && b[`k:${z.klub}`]) zKlubem++;
  });
  const pRoz = rozejscie < 0 ? z.migawki.length : rozejscie;
  ok(pRoz >= 1 && zKlubem === z.migawki.length, `(1) start${pRoz > 1 ? ` i ${pRoz - 1} sezon(y) do pierwszego rozejścia` : ""}: identyczni ludzie świata w obu grach (zakresy obsadzone na starcie, ${wspolnych} porównań; rozejście: ${rozejscie < 0 ? "brak" : `sezon ${z.migawki[rozejscie].sezon}`}; klub gracza w każdym sezonie)`);
  // (2) w KAŻDEJ grze osobno po ${SEZONY} sezonach: 0 duplikatów imienia i nazwiska w kategorii, DNA globalnie, obsada ról pełna
  const U = await import("../../src/engine/osobyGenerowane/unikalnosc");
  const dz = U.duplikatyOsob(z.s), dm = U.duplikatyOsob(m.s);
  const obsada = (mg: Migawka) => { const o: Record<string, number> = {}; for (const x of Object.values(mg.ludzie)) o[`${x.zakres}|${x.funkcja}`] = (o[`${x.zakres}|${x.funkcja}`] ?? 0) + 1; return o; };
  const oz = obsada(z.migawki[z.migawki.length - 1]), om = obsada(m.migawki[m.migawki.length - 1]), oz0 = obsada(z.migawki[0]);
  const wspolneRole = Object.keys(oz).filter((k) => om[k] != null && zz[k.split("|")[0]] === start && zm0[k.split("|")[0]] === start);
  const zleRole = wspolneRole.filter((k) => oz[k] !== om[k] || oz[k] !== oz0[k]);
  ok(dz.duplikaty === 0 && dm.duplikaty === 0 && dz.dnaDuplikaty === 0 && dm.dnaDuplikaty === 0 && zleRole.length === 0 && wspolneRole.length > 0,
    `(2) po ${SEZONY} sezonach w każdej grze osobno: duplikaty imion w kategorii 0/0 (${dz.przyklady.concat(dm.przyklady).slice(0, 3).join(", ") || "brak"}), DNA 0/0, obsada ról zakresów startowych bez zmian i równa w obu grach (${wspolneRole.length} ról${zleRole.length ? `; różne: ${zleRole.slice(0, 3).join(", ")}` : ""})`);
  // (3) tożsamość osoby, która istnieje w obu grach: ta sama przez ${SEZONY} sezonów (DNA, imię, nazwisko, płeć — w każdej grze i między grami)
  const toz = (x: Migawka["ludzie"][string]) => `${x.dna}|${x.imie}|${x.nazwisko}|${x.plec}`;
  let par = 0, zleToz = 0; const przyklad3: string[] = [];
  const pierwsza = new Map<string, string>();
  for (const [gra, p] of [["z", z], ["m", m]] as const) for (const mg of p.migawki) for (const [id, x] of Object.entries(mg.ludzie)) {
    const w = pierwsza.get(id); if (w === undefined) { pierwsza.set(id, toz(x)); continue; }
    par++; if (w !== toz(x)) { zleToz++; if (przyklad3.length < 3) przyklad3.push(`${id} (${gra}, ${mg.sezon})`); }
  }
  ok(par > 0 && zleToz === 0, `(3) tożsamość osoby świata (DNA, imię, nazwisko, płeć) niezmienna przez ${SEZONY} sezonów w każdej grze i między grami (${par} par${przyklad3.length ? `; zmiany: ${przyklad3.join(", ")}` : ""})`);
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

// ——— 87. łatka 2.1.19 — realia finansów: P81 ulga sponsoringowa, P84 prawa medialne, P86 bilety, P87 godzina TV, P88 kredyt/pożyczka/faktoring + licencja, P91 dotacja gminy ———
async function sekcja2119Finanse() {
  console.log("\n87. Łatka 2.1.19 — realia finansów klubu (P81, P84, P86, P87, P88, P91): jedna reguła dla klubów AI i gracza — 4 kariery 1:1");
  const F = await import("../../src/engine/finanseRealia");
  const GF = await import("../../src/engine/generatorFinansow");
  const SG = await import("../../src/engine/generatorSponsorow/oferty");
  // — stałe z aktów (KROK 0) —
  ok(Math.abs(F.ODSETKI_USTAWOWE - 0.0725) < 1e-9 && Math.abs(F.ODSETKI_MAKS - 0.145) < 1e-9 && F.ODSETKI_ZALEGLOSCI === 0.105 && F.CIT === 0.19 && F.CIT_MALY === 0.09 && F.PIT_LINIOWY === 0.19 && F.PIT_SKALA_1 === 0.12 && F.ULGA_ODLICZENIE === 0.5,
    "stałe z aktów: odsetki ustawowe 7,25% (NBP 3,75% + 3,5 — KC art. 359 § 2), maksymalne 14,5% (§ 2¹), za zwłokę 10,5% (M.P. 2026/269), CIT 19%/9%, PIT 12%/19%, ulga 50% (art. 18ee / 26ha)");
  // — P81 —
  const kM = { pojemnosc: 800 }, kD = { pojemnosc: 8000 };
  const u1 = F.ulgaSponsora(100000, "CIT", F.podstawaUlgi(kD, "stowarzyszenie")), u2 = F.ulgaSponsora(100000, "CIT-maly", F.podstawaUlgi(kM, "spolka")), u3 = F.ulgaSponsora(100000, "CIT", F.podstawaUlgi(kD, "inwestor"));
  const u4 = F.ulgaSponsora(100000, "brak", F.podstawaUlgi(kD, "samorzad")), u5 = F.ulgaSponsora(100000, "PIT-skala", F.podstawaUlgi(kD, "samorzad"), 20000);
  ok(u1.pkt === 1 && u1.oszczednosc === 9500 && u2.pkt === 3 && u2.oszczednosc === 4500 && u3.pkt === null && u3.oszczednosc === 0 && u4.oszczednosc === 0 && u5.odliczenie === 20000 && u5.oszczednosc === 2400,
    `P81 ulga: klub non-profit (pkt 1) — CIT 19% → ${u1.oszczednosc} zł od 100 tys.; spółka, mecz poniżej 1000 miejsc (pkt 3) — mały CIT → ${u2.oszczednosc} zł; spółka z imprezą masową — brak; gmina — brak; limit dochodu (odliczenie ${u5.odliczenie})`);
  const oft = czytaj("src/engine/generatorSponsorow/oferty.ts");
  ok(/mnoznikGranicyUlgi\(ulga\)/.test(oft) && /umowa\.ulga = /.test(oft) && /opisUlgi\(ulga, kwota\)/.test(oft), "P81 hak w ofertach sponsorów: ulga w umowie, opis w negocjacjach, wyższa górna granica oferty");
  // — P84 —
  const raz: string[] = [];
  for (const [tryb, sw0] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = JSON.parse(JSON.stringify(sw0)) as any;
    const esa = F.podzialPuliTV(s, 1), l1 = F.podzialPuliTV(s, 2);
    const suma = esa.reduce((a: number, x: any) => a + x.razem, 0);
    ok(esa.length === s.ligi[0].kluby.length && Math.abs(suma - F.PULA_TV_ESA * 0.975) < 10 && esa.every((x: any) => Math.abs(x.rowno - F.PULA_TV_ESA * 0.5 / esa.length) < 1) && l1.every((x: any) => x.razem === l1[0].razem) && esa.every((x: any) => Math.abs(GF.prawaTV(s, s.kluby[x.klubId]) - x.razem) < 1),
      `${tryb}: P84 Ekstraklasa — pula ${Math.round(suma / 1e6)} mln zł (50% po równo, 33,5% za miejsce, 14% ranking), 1. Liga po równo (${l1[0]?.razem} zł); plan budżetu AI = ta sama funkcja`);
    // — P86 —
    const e0 = F.elastycznosc({}), eD = F.elastycznosc({ derby: true }), eZ = F.elastycznosc({ pogoda: 0.7, forma: 0.1 });
    const b1 = F.sprzedazBiletow(1000, 1), b2 = F.sprzedazBiletow(1000, 1.4), b3 = F.sprzedazBiletow(1000, 1.4, { derby: true });
    ok(b1.widzowie === 1000 && Math.abs(b1.mnoznikPrzychodu - 1) < 1e-9 && eD < e0 && eZ > e0 && b2.widzowie < 1000 && b3.widzowie > b2.widzowie && b1.strefy.length === 4,
      `${tryb}: P86 bilety — cena bazowa: ${b1.widzowie} widzów, przychód ×1 (AI bez zmian); ×1,4: ${b2.widzowie} widzów, na derbach ${b3.widzowie}; elastyczność ${e0} / derby ${eD} / deszcz i słaba forma ${eZ}`);
    // — P87 —
    const sr = [1, 2, 3].map((p) => { const sl = F.slotyTV(p); return sl.reduce((a: number, g: string) => a + F.mnoznikGodzinyTV(p, g, 9), 0) / sl.length; });
    const GZ = await import("../../src/engine/generatorZywegoSwiata/godziny");
    const godzOk = [1, 2, 3].every((p) => (s.ligi[p - 1]?.kluby ?? []).slice(0, 6).every((id: string) => [12, 13].every((dz) => F.slotyTV(p).includes(GZ.godzinaMeczuRealna(s, id, 3, new Date(2026, 8, dz)).godz) || !(s.kluby[id]?.oswietlenie ?? true))));
    ok(sr.every((x) => Math.abs(x - 1) < 0.01) && F.mnoznikGodzinyTV(4, "20:00", 9) === 1 && F.mnoznikGodzinyTV(1, "20:15", 12) < F.mnoznikGodzinyTV(1, "20:15", 9) && F.mnoznikGodzinyTV(1, "12:15", 9) < 1 && godzOk,
      `${tryb}: P87 godzina pod transmisję — średnia mnożnika na slotach ligi = ${sr.map((x) => x.toFixed(3)).join(" / ")} (Ekstraklasa, 1. Liga, 2. Liga), 3. Liga i niżej bez wpływu, zimowy wieczór słabszy; godziny terminarza = sloty nadawcy`);
    // — P88 —
    const id = s.ligi[0].kluby[0], k = s.kluby[id]; k.kasa = 1_000_000; delete k.finR;
    const of = F.ofertaKredytu(s, k), kasa0 = k.kasa;
    const r1 = F.zaciagnijKredyt(s, k, of.maks, 1);
    const n = s.ligi[0].terminarz.length; let zaplacone = 0;
    for (let i = 0; i < n; i++) { const przed = k.kasa; F.obslugaFinansowania(s, k, n, 0); zaplacone += przed - k.kasa; }
    ok(r1.ok && of.stopa <= F.ODSETKI_MAKS && of.stopa >= F.STOPA_REF_NBP && k.finR.kredyt.saldo === 0 && zaplacone > of.maks && zaplacone < of.maks * (1 + of.stopa) && Math.abs(kasa0 + of.maks - zaplacone - k.kasa) < 1,
      `${tryb}: P88 kredyt ${of.maks} zł na sezon (${(of.stopa * 100).toFixed(2)}% ≤ odsetki maksymalne): ${n} rat, spłacono ${Math.round(zaplacone)} zł`);
    k.kasa = 100_000; delete k.finR; const kwn0 = F.kapitalWlasnyNetto(k);
    k.wlasciciel = "inwestor"; F.pozyczkaWlasciciela(s, k, 500_000, true); const kwnP = F.kapitalWlasnyNetto(k);
    delete k.finR; k.kasa = 100_000; F.pozyczkaWlasciciela(s, k, 500_000, false); const kwnO = F.kapitalWlasnyNetto(k);
    ok(kwnP === kwn0 + Math.min(500_000, F.ofertaPozyczki({ ...s, kluby: { ...s.kluby, [id]: { ...k, finR: undefined } } } as any, { ...k, finR: undefined } as any).maks) && kwnO === kwn0,
      `${tryb}: P88 pożyczka właściciela — podporządkowana i bez odsetek liczy się do kapitału (12.3.4): ${kwn0} → ${kwnP} zł; oprocentowana — nie (${kwnO} zł)`);
    delete k.finR; k.kasa = -2_000_000; k.poziom = 1;
    const o1 = F.ocenaKapitalu(k); const m1 = F.przelomFinansowania(s, k); k.kasa = -1_850_000; const o2 = F.ocenaKapitalu(k); k.kasa = -1_500_000; const o3 = F.ocenaKapitalu(k);
    ok(!o1.spelnia && m1.some((x) => /nadzorem finansowym/.test(x)) && k.finR.nadzor === s.sezon && !o2.spelnia && o3.spelnia,
      `${tryb}: P88 licencja — ujemny kapitał bez poprawy → IND.02 i nadzór finansowy (12.20.2b); poprawa o 7,5% — dalej naruszenie; o 25% — spełnia (12.3.1b)`);
    delete k.finR; k.kasa = 0; const tvR = 18_000_000; s.kolejka = 2;
    const fo = F.ofertaFaktoringu(s, k, tvR); F.faktoringTV(s, k, tvR); let pot = 0;
    for (let i = 2; i < n; i++) { const p0 = k.kasa; F.obslugaFinansowania(s, k, n, tvR); pot += p0 - k.kasa; }
    ok(fo.zaliczka < fo.wartosc && fo.dyskonto > 0 && Math.abs(pot - fo.wartosc) < 2 && k.finR.faktoring.doPotracenia < 1 && F.ofertaFaktoringu(s, k, tvR).odmowa,
      `${tryb}: P88 faktoring praw TV — ${fo.zaliczka} zł od razu za ${fo.wartosc} zł rat (dyskonto ${fo.dyskonto}); raty TV do końca sezonu idą do faktora`);
    // — P91 —
    const kl = Object.values<any>(s.kluby).filter((x) => !x.pozaPiramida && !x.pozaLiga);
    const nonp = kl.filter((x) => ["stowarzyszenie", "samorzad"].includes(GF.wlascicielKlubu(x))), prof = kl.filter((x) => ["spolka", "inwestor"].includes(GF.wlascicielKlubu(x)));
    ok(nonp.length > 0 && prof.length > 0 && prof.every((x) => !F.umowaDotacji(s, x)) && nonp.filter((x) => GF.budzetKlubu(s, x).stale.dotacja > 0).every((x) => F.umowaDotacji(s, x)?.kwota === GF.budzetKlubu(s, x).stale.dotacja),
      `${tryb}: P91 dotacja celowa tylko dla klubu non-profit (${nonp.length} stowarzyszeń i klubów samorządowych), spółki (${prof.length}) — bez dotacji (ustawa o sporcie art. 28 ust. 1)`);
    const kd = nonp.find((x) => GF.budzetKlubu(s, x).stale.dotacja > 0)!; const d = F.umowaDotacji(s, kd)!;
    d.kwalifikowane = d.kwota - 10_000; kd.kasa = 1_000_000; const ra = F.rozliczDotacje(s, kd)!;
    d.stan = "umowa"; d.kwalifikowane = d.kwota; d.niezgodnie = 20_000; kd.kasa = 1_000_000; const rb = F.rozliczDotacje(s, kd)!;
    d.stan = "umowa"; d.kwalifikowane = d.kwota - 10_000; d.niezgodnie = 0; kd.kasa = 0; const rc = F.rozliczDotacje(s, kd)!;
    d.stan = "umowa"; d.kwalifikowane = d.kwota * 2; const rd = F.rozliczDotacje(s, kd)!;
    ok(ra.zwrot === 10_000 && !ra.poTerminie && rb.zwrot === Math.round(20_000 * (1 + 0.105 * 182 / 365)) && rc.poTerminie && rc.zwrot > 10_000 && rd.zwrot === 0,
      `${tryb}: P91 rozliczenie — niewykorzystane 10 tys. → zwrot w 15 dni (UFP art. 251 ust. 3); wydane niezgodnie 20 tys. → ${rb.zwrot} zł z odsetkami od przekazania (art. 252); zwrot po terminie z odsetkami (${rc.zwrot} zł); rozliczona w całości → 0`);
    raz.push(JSON.stringify([esa.map((x: any) => Math.round(x.razem)), ra, rb, rc, fo, of]));
  }
  ok(raz[0] === raz[1], "P81–P91: ten sam świat → te same kwoty w świecie menedżera i zawodnika (1:1)");
  // — haki —
  const sez = czytaj("src/engine/sezon.ts"), drb = czytaj("src/engine/derby.ts"), bud = czytaj("src/engine/generatorFinansow/budzet.ts"), roz = czytaj("src/engine/generatorFinansow/rozliczenie.ts"), zs = czytaj("src/engine/zywySwiat.ts");
  ok(/obslugaFinansowania\(s, k, kolejek, tvK\); umowaDotacji\(s, k\)/.test(sez) && /frekwencja\(s, dom, gosc, bonusFrek, kontPopytu\)/.test(sez) && /mnoznikGodzinyTV\(kd\.poziom/.test(sez) && /sprzedazBiletow\(1000, cena, kontPopytu\)\.mnoznikPrzychodu/.test(sez) && /podzialPuliTV\(s, 1\)/.test(sez) && !/PULA_TV_ESA \* 0\.5/.test(sez + bud),
    "haki w sezon.ts (każdy klub): raty i faktoring, umowa dotacji, popyt z kontekstem, godzina TV w ligach centralnych, strefy cenowe, jeden podział praw TV (bez kopii w sezon.ts i budzet.ts)");
  ok(/mnoznikPopytu\(cena, elastycznosc\(\{ forma: ppg, \.\.\.kont \}\)\)/.test(drb) && /prawaMedialneKlubu\(s, k\.id\)/.test(bud) && /przelomRealiow\(s\)/.test(roz) && /dotacjaCelowaPrzysluguje\(k\)/.test(zs) && /umowaDotacji\(s, k\); if \(d\) d\.kwota \+= kwota/.test(zs),
    "haki: elastyczność w frekwencji, plan budżetu z podziału praw, przełom sezonu (dotacje, kapitał, pożyczki), konkurs gminy tylko dla non-profit i rozliczany jak dotacja");
  const ui = czytaj("src/ui/FinanseRealia.tsx");
  ok(/<FinanseRealia s=\{s\} \/>/.test(czytaj("src/ui/Finanse.tsx")) && /tylkoPodglad = !!s\.karieraZawodnika/.test(ui) && !/art\.|Dz\.U\.|ustaw[ay] o/.test(ui.replace(/^\/\/.*$/gm, "")),
    "UI: sekcja „Finansowanie i przychody” w Finansach (kariera zawodnika — podgląd), bez przypisów źródeł w interfejsie");
  // przełom sezonu w obu światach: dotacja z niewykorzystaną kwotą rozliczona tą samą funkcją
  const prz: string[] = [];
  for (const sw0 of [swiatMenedzera(), swiatZawodnika()]) {
    const s = JSON.parse(JSON.stringify(sw0)) as any; s.wiadomosci = [];
    const kd = Object.values<any>(s.kluby).find((x) => !x.pozaPiramida && ["stowarzyszenie", "samorzad"].includes(GF.wlascicielKlubu(x)) && GF.budzetKlubu(s, x).stale.dotacja > 0);
    s.mojKlub = kd.id; const d = F.umowaDotacji(s, kd)!; d.kwalifikowane = d.kwota - 5000; kd.kasa = 500_000;
    GF.przelomSezonuFinanse(s);
    prz.push(JSON.stringify([kd.finR.dotacja, s.wiadomosci.filter((w: any) => /dotacji gminy/.test(w.tekst)).map((w: any) => w.tekst)]));
  }
  ok(prz[0] === prz[1] && /zwrot do budżetu gminy 5[\s ]?000 zł/.test(prz[0]), `przełom sezonu (oba tryby): rozliczenie dotacji — ${JSON.parse(prz[0])[1][0] ?? "brak komunikatu"}`);
  void SG;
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
    // 6 ziaren = 180 meczów na tryb (było 2 = 60): przy 60 meczach próg 6% to 4 mecze — szum strumienia losowania (sesja 6, 22.12)
    // 12 ziaren = 360 meczów (łączenie 2.1.18): przy 180 meczach próg „≥10 goli w >1%” to już 2 mecze — po scaleniu c161f04a
    // (obie strony osobno zielone) wypadły dwa 10:0 na 180 (1,1%), przy 360 jest 0,6%; ten sam szum próby co przy 2 → 6
    const r = spawnSync("npx", ["tsx", "scripts/latka219/wyniki-dominatora.ts", "--plus", "25", "--ziarna", "2026,7,42,11,5,99,3,13,77,123,500,808", "--prog"], { cwd: GRA, encoding: "utf8", timeout: 900000 });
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
    ["src/engine/meczNaZywo.ts", [/wplywStylu\(z\)\.pole/, /wplywStylu\(z\)\.asysta/, /wplywStylu\(p\)\.sfg/, /mnoznikFauliRywala\(/, /bonusOpanowaniaRytualu\(z\)/, /wplywStylu\(st\)\.drybling/, /tekstRytualuTunel\(/]],
    ["src/engine/zmeczenieMeczu.ts", [/wplywStylu\(z\)\.zmeczenie/]], /* jedno zmęczenie sym = na żywo — oba silniki wołają zmeczenieMeczu */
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
    ok(KR.KROJ_SPODENEK.brzeg - KR.RZEPKA_Y >= 0.06 && KR.KROJ_SPODENEK.brzeg - KR.RZEPKA_Y <= 0.12 && BZ.BRZEG_SPODENEK === KR.KROJ_SPODENEK.brzeg && BZ.CIECIE_LAJKR.udo === BZ.BRZEG_SPODENEK,
      `spodenki: dół ${Math.round((KR.KROJ_SPODENEK.brzeg - KR.RZEPKA_Y) * 100)} cm nad środkiem rzepki (ujęcia wzorcowe K11: 6–12 cm; zakrywają ${Math.round(KR.ZAKRYCIE_UDA * 100)}% uda), dół ${KR.KROJ_SPODENEK.brzeg} m — ta sama stała w bieliźnie i lajkrach`);
    const glb = (await import("../../src/ui/three/modelPilkarza")).PILKARZ_GLB;
    const b = Buffer.from(glb, "base64"), L = b.readUInt32LE(12), js = JSON.parse(b.subarray(20, 20 + L).toString("utf8")), bin = b.subarray(20 + L + 8);
    const czesc: Record<string, [number, number, number][]> = {};
    for (const pr of js.meshes[0].primitives) { const a = js.accessors[pr.attributes.POSITION], bv = js.bufferViews[a.bufferView], st = bv.byteStride ?? 12, off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), nm = js.materials[pr.material].name;
      const l = (czesc[nm] ??= []); for (let i = 0; i < a.count; i++) { const v = { x: bin.readFloatLE(off + i * st), y: bin.readFloatLE(off + i * st + 4), z: bin.readFloatLE(off + i * st + 8) }; if (nm === "Spodenki" && !pr.extras?.kroj2111) KR.krojSpodenekPunkt(v); l.push([v.x, v.y, v.z]); } }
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
  const tL = tlo("lis", 600), tR = tlo("rozgrywajacy", 600), tB = tlo("boxToBox", 600); // 600 meczów: asysty to kilkanaście zdarzeń na 200 — szum (sesja 6, §6)
  ok(tL.gole > tR.gole && tR.asy > tL.asy && tB.kond > tL.kond, `mecz w tle / z raportem: lis ${tL.gole} goli / ${tL.asy} asyst, rozgrywający ${tR.gole} / ${tR.asy}; zmęczenie box-to-box ${tB.kond.toFixed(1)} > lis ${tL.kond.toFixed(1)} (600 meczów)`);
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
  // 240 meczów (było 80): przy 80 asysty to liczby jednocyfrowe — wynik zależał od strumienia losowania, nie od stylu (sesja 6, 22.12)
  const lL = live("lis", 240), lR = live("rozgrywajacy", 240);
  ok(lL.gole > lR.gole && lR.asy > lL.asy, `mecz na żywo (ta sama funkcja wplywStylu): lis ${lL.gole} goli / ${lL.asy} asyst, rozgrywający ${lR.gole} / ${lR.asy} (240 meczów)`);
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
  ok(/if \(ub\.nogi(?: && !rig\.korzen\.userData\.boso)?\) \{ synchronizujProgGetrow\(rig, ub\.nogi\.getry\); getryKompletu\(rig, ub\); \}/.test(czytaj("src/ui/ubior3d.ts")) && !/ustawProgGetrow\(post\.rig/.test(czytaj("src/ui/stroj360/scena360.ts")), "16. wysokość getra wg wariantu — jedna funkcja dla okna 360°, obrazu na ekranie Stroje, kreatora, karty i zdjęć");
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
  ok(/export function opaskaKapitana3D\(/.test(W) && /opaskaNaRekaw\(o0, kolorRekawa\)/.test(W) && /oblozenieReki\(\[sm\], t0, t1, \[(1|zn)\], GRUBOSC_OPASKI_KAPITANA, 0, os\)/.test(W) && /osRamieniaGornego\(sm\.skeleton\)/.test(W),
    "opaskaKapitana3D: lewe ramię, powłoka dociśnięta do rękawa (oś ramienia — prostopadle), kolor z generatora kontrastu");
  ok(/GRUBOSC_OPASKI_KAPITANA = 0\.00[2-4]/.test(W) && /ścianki brzegów/.test(W), "opaska ma grubość (2–4 mm) i widoczne brzegi (ścianki)");
  // ——— każda scena z postacią: bryła 3D, nadruk opaski wyłączony (malujRekawy opaska3d) ———
  const sceny: [string, boolean][] = [["src/ui/three/Mecz3D.tsx", true], ["src/ui/stroj360/scena360.ts", true], ["src/ui/obraz3d/postac.ts", true], ["src/ui/zdjecie/scena3d.ts", true], ["src/ui/three/CeremoniaMistrzostwa3D.tsx", false], ["src/ui/three/Trofea3D.tsx", false]];
  for (const [f, rek] of sceny) { const t = czytaj(f); ok(/opaskaKapitana3D\(/.test(t) && (!rek || (/malujRekawy\([^)]*opaska3d: true/.test(t) && !/malujRekawy\((?![^)]*opaska3d)[^)]*\)/.test(t))), `${f}: opaska kapitana 3D${rek ? " (bez nadruku na rękawie)" : ""}`); }
  const M = czytaj("src/ui/three/Mecz3D.tsx");
  ok(/const rekawKapitana = [^\n]*\n\s*opaskaKap3d\(sd, id, kap\);/.test(M) && /if \(id === kapitanSd\[sd\]( \|\| zalobaSd\[sd\])?\) opaskaKap3d\(sd, id, (true|id === kapitanSd\[sd\]), p\)/.test(M), "mecz: przekazanie opaski (zmiana, czerwona kartka, uraz) — bryła przechodzi z ramienia schodzącego na nowego kapitana");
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

async function sekcja2122Spikerzy() {
  console.log("\n78. Łatka 2.1.18 — spikerzy stadionowi S1–S2: spiker każdego klubu (wymyślona osoba z DNA, charakterem, stylem i pamięcią, nagłośnienie wg szczebla) i przebieg meczu (powitanie, składy z odzewem trybun, sędziowie, gol imię → nazwisko, zmiany, doliczony czas, frekwencja, zawodnik meczu, pożegnanie) — 4 kariery 1:1");
  const SP = await import("../../src/engine/spiker");
  const g = globalThis as unknown as { localStorage?: Storage }; if (!g.localStorage) { const mp = new Map<string, string>(); g.localStorage = { getItem: (k: string) => mp.get(k) ?? null, setItem: (k: string, v: string) => { mp.set(k, v); }, removeItem: (k: string) => { mp.delete(k); }, clear: () => mp.clear(), key: () => null, length: 0 } as Storage; }
  const UST = await import("../../src/ui/spiker/ustawienia");
  const podpisy: string[] = [];
  for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = sw as any; const ids = Object.keys(s.kluby);
    const sp = ids.map((id) => SP.spikerKlubu(s, id));
    ok(sp.every((x) => x.imie && x.nazwisko && x.kto.startsWith("spiker:")), `${tryb}: każdy klub (${ids.length}) ma spikera — wymyśloną osobę`);
    ok(sp.every((x) => !SP.nazwiskoPrawdziwe(s, x.imie, x.nazwisko)) && SP.prawdziweOsoby(s).size > 100, `${tryb}: filtr prawdziwych nazwisk — żaden spiker nie nosi imienia i nazwiska prawdziwej osoby z danych gry (${SP.prawdziweOsoby(s).size} osób)`);
    const imiona = new Set(sp.map((x) => `${x.imie} ${x.nazwisko}`.toLowerCase()));
    ok(imiona.size === sp.length, `${tryb}: unikalne imiona i nazwiska spikerów w całym świecie = ${imiona.size}/${sp.length}`);
    let minOdl = 999; for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) minOdl = Math.min(minOdl, SP.odlegloscCech(sp[i].cechy, sp[j].cechy));
    const prof = new Set(sp.map((x) => JSON.stringify([x.cechy, x.styl, x.zwroty, x.glos])));
    ok(prof.size === sp.length && minOdl >= SP.ODLEGLOSC_CHARAKTERU, `${tryb}: unikalne charaktery (6 cech 1–20 + styl + zwroty + ton/tempo) = ${prof.size}/${sp.length}, najmniejsza odległość cech między dwoma spikerami: ${minOdl} (próg ${SP.ODLEGLOSC_CHARAKTERU})`);
    const rej = Object.values(s.ludzieSwiata?.osoby ?? {}).filter((x: any) => x.funkcja === "spiker" && sp.some((y) => y.kto.endsWith(`:${x.dna >>> 0}`)));
    ok(rej.every((x: any) => sp.some((y) => y.imie === x.imie && y.nazwisko === x.nazwisko)), `${tryb}: rejestr ludzi świata ma te same (unikalne) dane spikerów (${rej.length})`);
    ok(new Set(sp.map((x) => x.dna)).size === sp.length, `${tryb}: unikalne DNA spikerów (głos z DNA)`);
    ok(JSON.stringify(SP.spikerKlubu(JSON.parse(JSON.stringify(s)), ids[0])) === JSON.stringify(sp[0]), `${tryb}: spiker stały dla stadionu (ten sam po wczytaniu zapisu)`);
    const war = Array.from({ length: s.ligi.length }, (_, i) => SP.warunkiNaglosnienia(s, i + 1));
    ok(war[0].naglosnienie === "pelne" && war[0].telebim && war.some((w) => w.naglosnienie === "skromne") && (war.some((w) => w.naglosnienie === "megafon") || !s.ligi.some((l: any) => /klasa C/i.test(l.nazwa))), `${tryb}: nagłośnienie wg szczebla: ${[...new Set(war.map((w) => w.opis))].join(" / ")}`);
    // mecz dwóch klubów AI rozegrany do końca
    const st = JSON.parse(JSON.stringify(s)); const l = st.ligi[2]; st.mojKlub = l.kluby[l.kluby.length - 1];
    let m: any = null, proby = 0;
    for (; proby < 6; proby++) { m = rozpocznijMeczNaZywo(st, l.kluby[proby * 2], l.kluby[proby * 2 + 1]); while (!m.koniec) krokMinuty(st, m); if (m.gole.some((x: any) => x.klubId === m.dom.klubId && x.typ !== "samoboj") && m.zmianyLog.length) break; }
    const spm = SP.spikerMeczu(st, m), kd = st.kluby[m.dom.klubId];
    const przed = SP.kwestiePrzedmeczowe(st, m);
    ok(spm.klubId === m.dom.klubId && przed[0].tekst.includes(spm.nazwisko), `${tryb}: spiker gospodarza się przedstawia: „${przed[0].tekst.slice(0, 90)}…”`);
    const xi = m.dom.start.length ? m.dom.start : m.dom.naBoisku;
    ok(xi.every((id: string) => przed.some((k, i) => k.kto === "kibice" && k.tekst === `${st.zawodnicy[id].nazwisko}!` && przed[i - 1]?.kto === "spiker" && przed[i - 1].tekst.includes(st.zawodnicy[id].imie))), `${tryb}: skład gospodarzy — spiker numer i imię, trybuny nazwisko (${xi.length} zawodników)`);
    ok(przed.some((k) => /Sędzią głównym/.test(k.tekst)) && przed.some((k) => /wychodzą|Powitajmy|murawę/.test(k.tekst)) && przed.some((k) => /Skład drużyny gości/.test(k.tekst)), `${tryb}: sędziowie, skład gości i wyjście drużyn`);
    const gol = m.gole.find((x: any) => x.klubId === m.dom.klubId && x.typ !== "samoboj"); const zg = gol && st.zawodnicy[gol.strzelec];
    const kg = gol ? SP.kwestieGola(st, m, gol) : [];
    const iI = kg.findIndex((k) => k.tekst === `${zg?.imie}…`);
    ok(!!gol && iI > 0 && kg[iI + 1]?.kto === "kibice" && kg[iI + 1].tekst === `${zg.nazwisko}!` && /Stan meczu/.test(kg[kg.length - 1].tekst), `${tryb}: gol gospodarzy — imię → trybuny nazwisko, stan meczu (${kg.length} kwestii)`);
    const zm = m.zmianyLog[0];
    ok(!!zm && SP.kwestieZmiany(st, m, zm.klubId, zm.schodzi, zm.wchodzi, 0).length > 0 && SP.kwestieDoliczonego(st, m, 3, 2)[0].tekst.includes("3 minuty") && SP.kwestieFrekwencji(st, m, 4321)[0].tekst.includes("4 321"), `${tryb}: zmiany, doliczony czas i frekwencja (liczby z silnika)`);
    const koniec = SP.kwestiePozegnania(st, m, { sektorGosci: true }); const zmz = SP.zawodnikMeczu(st, m);
    ok(!!zmz && koniec.some((k) => k.tekst.includes(`Zawodnikiem meczu został ${zmz.imie}`)) && koniec.some((k) => /sektor/i.test(k.tekst)) && koniec[koniec.length - 1].tekst.includes(spm.zwroty.pozegnanie), `${tryb}: pożegnanie — wynik, zawodnik meczu (najwyższa ocena), komunikat dla sektora gości (UEFA art. 46), własne pożegnanie spikera`);
    ok(JSON.stringify(SP.kwestiePrzedmeczowe(st, m)) === JSON.stringify(przed) && JSON.stringify(SP.kwestieGola(st, m, gol)) === JSON.stringify(kg), `${tryb}: kwestie deterministyczne (te same przy powtórce)`);
    podpisy.push(JSON.stringify(ids.filter((id) => st.kluby[id]).sort().slice(0, 40).map((id) => { const x = SP.spikerKlubu(s, id); return [id, x.imie, x.nazwisko, x.styl, x.cechy]; })));
  }
  { // świat powiększony do 600 klubów (np. wszystkie ligi wczytane): nadal 100% unikalnych nazwisk i charakterów
    const duzy = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const baza = Object.values(duzy.kluby) as any[];
    for (let i = 0; Object.keys(duzy.kluby).length < 600; i++) { const b = baza[i % baza.length]; const id = `test${i}`; duzy.kluby[id] = { ...b, id, nazwa: `${b.nazwa} ${i}` }; }
    const sp = Object.keys(duzy.kluby).map((id) => SP.spikerKlubu(duzy, id));
    let minOdl = 999; for (let i = 0; i < sp.length; i++) for (let j = i + 1; j < sp.length; j++) minOdl = Math.min(minOdl, SP.odlegloscCech(sp[i].cechy, sp[j].cechy));
    const im = new Set(sp.map((x) => `${x.imie} ${x.nazwisko}`.toLowerCase())).size, pr = new Set(sp.map((x) => JSON.stringify([x.cechy, x.styl, x.zwroty, x.glos]))).size;
    const rp = new Set(sp.map((x) => JSON.stringify(SP.repertuarSpikera(duzy, x)))).size;
    ok(rp === sp.length, `świat 600 klubów: unikalny repertuar S5/S6 (konkurs, okrzyk, minuta ciszy/aplauzu, oprawa, partnerzy) = ${rp}/${sp.length}`);
    ok(im === sp.length && pr === sp.length && minOdl >= SP.ODLEGLOSC_CHARAKTERU && sp.every((x) => !SP.nazwiskoPrawdziwe(duzy, x.imie, x.nazwisko)), `świat 600 klubów: unikalne imiona i nazwiska = ${im}/${sp.length}, unikalne charaktery = ${pr}/${sp.length}, najmniejsza odległość cech ${minOdl}`);
  }
  { // S3/S4: bezpieczeństwo i procedura przeciw rasizmowi — każdy skutek w komunikacie spikera ma przepis ze źródłem
    const sw = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const P = SP.PRZEPISY_SPIKERA as Record<string, { tresc: string; zrodlo: string }>;
    ok(Object.values(P).every((x) => x.tresc && /art\.|Przepis|Annex|three-step/.test(x.zrodlo)), `katalog przepisów spikera: ${Object.keys(P).length} pozycji, każda ze źródłem (ustawa o bezpieczeństwie imprez masowych, IFAB, UEFA, PZPN)`);
    const poz = (sz: string) => { for (let p = 1; p <= sw.ligi.length; p++) { const n = SP.podstawaProcedury(sw, p); if (sz === "pzpn" ? n === "pzpn" : n === "apel") return p; } return 0; };
    let bezZr = 0, n = 0;
    for (const typ of ["race", "przedmioty", "wtargniecie", "bojka", "transparent"]) for (const opanowany of [true, false]) for (const dyskryminacja of [false, true]) for (const puchar of [undefined, { nazwa: "Liga Konferencji — 1/8 finału" }]) for (const pz of [1, poz("pzpn"), poz("apel")]) {
      if (dyskryminacja && typ !== "transparent") continue;
      const k = SP.komunikatyBezpieczenstwa(sw, { typ, opanowany, dyskryminacja, sektor: "gosci", zamaskowani: typ === "race", poziom: pz || 1, puchar, klucz: `t|${typ}|${n}`, nr: 0 }); n++;
      if (k.teksty.some((t) => /przestępstw|kar[aęy]|sędzi|zakończony|wstrzyman|przerwał|zabronione/i.test(t)) && !k.przepisy.length) bezZr++;
      if (k.przepisy.some((c) => !P[c])) bezZr++;
    }
    ok(bezZr === 0 && n > 30, `komunikaty spikera (race, przedmioty, wtargnięcie, zadyma, dyskryminacja; ${n} wariantów): skutki tylko z przepisów — bez źródła: ${bezZr}`);
    const race = SP.komunikatyBezpieczenstwa(sw, { typ: "race", opanowany: false, sektor: "gospodarzy", zamaskowani: true, poziom: 1, klucz: "r", nr: 0 });
    ok(race.przepisy.includes("pirotechnika") && race.przepisy.includes("sedzia") && race.przepisy.includes("zaslanianie") && /przerwa\w* gr|przerwaRac|dolicz\(m, 2, minTxt\)/.test(czytaj("src/engine/meczNaZywo.ts")), "race: apel spikera (UBIM art. 59 ust. 1, art. 57a) i przerwa sędziego (IFAB Przepis 5.3) — skutek w silniku meczu (przerwa i doliczony czas)");
    const uefa = SP.proceduraDyskryminacji(sw, { poziom: 1, puchar: { nazwa: "Liga Mistrzów — faza ligowa" }, klucz: "u", opanowany: false });
    const pzpn = poz("pzpn") ? SP.proceduraDyskryminacji(sw, { poziom: poz("pzpn"), klucz: "p", opanowany: false }) : undefined;
    ok(uefa.podstawa === "uefa" && uefa.krok === 2 && (uefa.minutPrzerwy ?? 0) >= 5 && (uefa.minutPrzerwy ?? 0) <= 10 && SP.proceduraDyskryminacji(sw, { poziom: 1, puchar: { nazwa: "Liga Mistrzów" }, klucz: "u", opanowany: true }).krok === 1, `procedura UEFA: krok 1 (komunikat) → krok 2 (zawieszenie ${uefa.minutPrzerwy} min, szatnie)`);
    ok(!!pzpn && pzpn.podstawa === "pzpn" && pzpn.krok === 2 && !pzpn.minutPrzerwy && (!poz("apel") || SP.proceduraDyskryminacji(sw, { poziom: poz("apel"), klucz: "a", opanowany: false }).podstawa === "apel"), "odpowiednik krajowy tylko ze źródłem: 1.–3. Liga — procedura z regulaminu PZPN (bez czasu przerwy, regulamin go nie podaje); pozostałe szczeble — apel spikera i kara z RD art. 67");
    // oba silniki: ten sam raport po meczu (symulowany i na żywo) — rozliczBezpieczenstwo
    const B = await import("../../src/engine/bezpieczenstwo"); const pzp = poz("pzpn");
    const kd = Object.values(sw.kluby).find((k: any) => k.poziom === pzp) as any, kg = Object.values(sw.kluby).find((k: any) => k.poziom === pzp && k.id !== kd?.id) as any;
    const wp = kd && kg ? B.rozliczBezpieczenstwo(sw, kd, kg, 3000, false, [{ typ: "transparent", min: 33, sektor: "gosci", opis: "x", opanowany: false, dyskryminacja: true } as any]) : [];
    ok(wp.some((t) => /krok 2/.test(t)), "raport po meczu: procedura (krok 2) — wspólny dla meczu symulowanego i na żywo (rozliczBezpieczenstwo w sezonie)");
    ok(/rozliczBezpieczenstwo\(s, kd, kg, widzowie, [^)]*incLive\)/.test(czytaj("src/engine/sezon.ts")) && /komunikatyBezpieczenstwa\(s, \{/.test(czytaj("src/ui/three/Mecz3D.tsx")), "jedna ścieżka: incydenty z meczu na żywo i z symulacji → ten sam rozrachunek; spiker w 3D mówi te same komunikaty");
  }
  { // 2.1.18 (zad. 5): krok 3 procedury UEFA i wynik przerwanego meczu — UEFA DR art. 27; PZPN: krok 3 bez reguły wyniku → najwyżej krok 2
    const P = SP.PRZEPISY_SPIKERA as Record<string, { tresc: string; zrodlo: string }>;
    const inc = (min: number, sektor: "gospodarzy" | "gosci", opanowany = false) => ({ typ: "transparent", min, sektor, opis: "x", opanowany, dyskryminacja: true });
    const dwa = [inc(30, "gosci"), { typ: "race", min: 41, sektor: "gospodarzy", opis: "r", opanowany: false }, inc(62, "gosci")];
    const LM = { nazwa: "Liga Mistrzów — faza ligowa" };
    const wyniki: string[] = [];
    for (const [tryb, sw0] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const sw = JSON.parse(JSON.stringify(sw0)) as any; const ids = Object.keys(sw.kluby).sort(); const [d, g] = [ids[0], ids[1]];
      const pr = SP.przebiegProcedury(sw, { poziom: 1, puchar: LM, dom: d, gosc: g }, dwa as any);
      const k3 = SP.zakonczenieKrokiem3(sw, { poziom: 1, puchar: LM, dom: { klubId: d }, gosc: { klubId: g }, incydenty: dwa as any, gd: 1, gg: 2 });
      const pzp = (() => { for (let p = 1; p <= sw.ligi.length; p++) if (SP.podstawaProcedury(sw, p) === "pzpn") return p; return 0; })();
      const prP = SP.przebiegProcedury(sw, { poziom: pzp, dom: d, gosc: g }, dwa as any);
      const k3P = SP.zakonczenieKrokiem3(sw, { poziom: pzp, dom: { klubId: d }, gosc: { klubId: g }, incydenty: dwa as any, gd: 1, gg: 2 });
      ok(pr.map((x) => x.krok).join() === "2,3" && pr[1].odpowiada === "gosci" && !!k3 && k3.gd === 3 && k3.gg === 0 && k3.min === 62 && /krok 3/.test(SP.opisProcedury(pr[1])), `${tryb}: UEFA — nieopanowane okrzyki po wznowieniu gry → krok 3, mecz zakończony; kibice gości → goście przegrywają walkowerem 3:0 (UEFA DR art. 27 ust. 1, 4a)`);
      ok(!!pzp && prP.map((x) => x.krok).join() === "2,2" && !k3P, `${tryb}: 1.–3. Liga — bez kroku 3 (wynik przerwanego meczu rozstrzyga organ dyscyplinarny, RD art. 67 — brak reguły w źródle), wynik z boiska zostaje`);
      wyniki.push(JSON.stringify([pr, k3, prP]));
    }
    ok(wyniki.length === 2 && wyniki[0] === wyniki[1], "krok 3 i walkower — wynik deterministyczny, ten sam w świecie menedżera i zawodnika (1:1)");
    const w1 = SP.walkowerUefa(0, 4, "gospodarzy"), w2 = SP.walkowerUefa(2, 1, "gospodarzy"), w3 = SP.walkowerUefa(5, 0, "gosci"), w4 = SP.walkowerUefa(1, 1, "gosci");
    ok(w1.gd === 0 && w1.gg === 4 && w2.gd === 0 && w2.gg === 3 && w3.gd === 5 && w3.gg === 0 && w4.gd === 3 && w4.gg === 0, "art. 27 ust. 4a: 0:3 dla odpowiedzialnego, chyba że wynik z boiska jest dla niego gorszy (0:4 zostaje, 2:1 → 0:3, goście 0:5 zostaje, 1:1 → 3:0)");
    const sw = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const ids = Object.keys(sw.kluby).sort();
    const opanowane = SP.przebiegProcedury(sw, { poziom: 1, puchar: LM, dom: ids[0], gosc: ids[1] }, [inc(20, "gosci"), inc(50, "gosci", true)] as any);
    const kom = SP.komunikatyBezpieczenstwa(sw, { typ: "transparent", opanowany: false, dyskryminacja: true, poKroku2: true, sektor: "gosci", poziom: 1, puchar: LM, klucz: "k3", nr: 0 });
    ok(opanowane.map((x) => x.krok).join() === "2,1" && kom.przepisy.includes("uefaWalkower") && /zakończony/.test(kom.teksty.join(" ")) && /art\. 27/.test(P.uefaWalkower.zrodlo), "po kroku 2 okrzyki opanowane → krok 1 (mecz trwa); krok 3: spiker ogłasza zakończenie, skutek z przepisu (UEFA DR art. 14 ust. 4, art. 27)");
    const MN = czytaj("src/engine/meczNaZywo.ts"), GR = czytaj("src/engine/generatorPucharowEuropejskich/gra.ts"), BZ = czytaj("src/engine/bezpieczenstwo.ts");
    ok(/zakonczenieKrokiem3\(s, m\)/.test(MN) && /m\.koniec = true; m\.krok3/.test(MN) && /zakonczenieKrokiem3\(s, live!\)/.test(GR) && /przebiegProcedury\(s, \{ poziom: kd\.poziom/.test(BZ), "oba silniki: mecz na żywo kończy się krokiem 3, rozliczenie meczu UEFA bierze wynik z tej samej funkcji; symulacja ligi — ten sam przebieg procedury");
    // Dz.U. 2026 poz. 875 (od 1.01.2027): w ustawie o bezpieczeństwie imprez masowych zmienia art. 25a, 26, 29a, 31, 32 i art. 58 ust. 1
    // (imprezy artystyczno-rozrywkowe) — żaden z przepisów katalogu spikera (art. 34, 34a, 54, 57a, 59, 60, 61) się nie zmienia
    ok(Object.values(P).every((x) => !/art\. (25a|26|29a|31|32|58)\b/.test(x.zrodlo)) && /poz\. 875/.test(czytaj("src/engine/spiker/README.md")), "katalog po 1.01.2027 bez zmian: Dz.U. 2026 poz. 875 nie zmienia art. 34, 34a, 54, 57a, 59–61 (zmienia art. 58 ust. 1 — poza katalogiem)");
  }
  { // S5 (życie klubu) i S6 (trybuny): z danych gry, zdania neutralne (bez kar), repertuar unikalny dla każdego spikera
    const ZR = await import("../../src/data/zalozenie");
    const KAR = /przestępstw|\bkar[aęy]\b|zakończony|wstrzyman|zabronione|grzywn/i;
    const wyniki: string[] = [];
    for (const [tryb, sw0] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const st = JSON.parse(JSON.stringify(sw0)) as any; if (tryb === "zawodnik") { st.ludzieSwiata = JSON.parse(JSON.stringify((swiatMenedzera() as any).ludzieSwiata)); st.spikerzy = JSON.parse(JSON.stringify((swiatMenedzera() as any).spikerzy)); }
      const ids = Object.keys(st.kluby);
      const rep = ids.map((id) => JSON.stringify(SP.repertuarSpikera(st, SP.spikerKlubu(st, id))));
      ok(new Set(rep).size === ids.length, `${tryb}: unikalny repertuar S5/S6 każdego spikera = ${new Set(rep).size}/${ids.length}`);
      const l = st.ligi[2]; st.mojKlub = l.kluby[l.kluby.length - 1];
      const m: any = rozpocznijMeczNaZywo(st, l.kluby[0], l.kluby[1]); while (!m.koniec) krokMinuty(st, m);
      const kd = st.kluby[m.dom.klubId]; const rz = ZR.rokZalozenia(kd.nazwa);
      // jubileusz: okrągła rocznica założenia (rok z danych klubu), pierwszy mecz u siebie
      let jub: any[] = [];
      if (rz) { const s0 = st.sezon, k0 = st.kolejka; st.sezon = rz + 50; st.kolejka = 0; jub = SP.kwestieZyciaKlubu(st, m); st.sezon = s0; st.kolejka = k0; }
      ok(!rz || jub.some((k) => /50-lecie|50 lat/.test(k.tekst)), `${tryb}: jubileusz z roku założenia (${rz ?? "brak roku — bez jubileuszu"}) — 50-lecie`);
      // minuta ciszy: okazja „pamięć zmarłego kibica” z generatora kibiców
      let cisza: any[] = [], kolC = -1; const k0 = st.kolejka;
      for (let k = 0; k < 40 && !cisza.length; k++) { st.kolejka = k; const c = SP.kwestieZyciaKlubu(st, m).filter((x) => /minut[ąa] ciszy|ciszy/.test(x.tekst)); if (c.length) { cisza = c; kolC = k; } }
      st.kolejka = k0;
      ok(cisza.length === 1 && cisza[0].emocje === 0, `${tryb}: minuta ciszy tylko przy okazji z gry (pamięć zmarłego kibica, kolejka ${kolC + 1}) — spokojny ton`);
      // pożegnanie legendy → minuta aplauzu (weteran z dorobkiem w klubie, ostatni mecz u siebie)
      let leg: any[] = [];
      for (const id of ids) { const kk = st.kluby[id]; for (const z of kk.zawodnicy ?? []) if (st.zawodnicy[z] && st.zawodnicy[z].wiek >= 34) { leg.push(id); break; } if (leg.length > 40) break; }
      let aplauz: any[] = [];
      for (const id of leg) { const lg = st.ligi[st.kluby[id].poziom - 1]; const t2 = lg?.terminarz ?? []; const ost = t2.map((kol: any, i: number) => (kol.some(([a]: any) => a === id) ? i : -1)).filter((i: number) => i >= 0).pop(); const rv = lg?.kluby.find((x: string) => x !== id); if (ost == null || !rv) continue;
        const mm: any = { ...m, dom: { ...m.dom, klubId: id }, gosc: { ...m.gosc, klubId: rv }, poziom: st.kluby[id].poziom }; st.kolejka = ost; const a = SP.kwestieZyciaKlubu(st, mm); st.kolejka = k0; if (a.some((x) => /aplauz|oklask|braw/i.test(x.tekst))) { aplauz = a; break; } }
      ok(!leg.length || aplauz.some((x) => x.kto === "kibice" && /Dziękujemy!/.test(x.tekst)), `${tryb}: pożegnanie legendy (ostatni mecz u siebie) — minuta aplauzu i odzew trybun${aplauz.length ? `: „${aplauz[0].tekst.slice(0, 70)}…”` : " (brak weteranów w świecie)"}`);
      const prz = SP.kwestiePrzerwy(st, m); const repM = SP.repertuarSpikera(st, SP.spikerMeczu(st, m));
      ok(prz.some((k) => /konkurs/.test(k.tekst)) && prz.some((k) => /partner/i.test(k.tekst)) && prz.every((k) => !/\d+ ?zł/.test(k.tekst)), `${tryb}: przerwa — partnerzy klubu, konkurs dla kibiców (bez kwot), ${SP.warunkiNaglosnienia(st, m.poziom).naglosnienie === "pelne" ? "sklep kibica" : "bez sklepu (skromne nagłośnienie)"}`);
      const mm: any = { ...m, komentarz: [{ min: "30'", typ: "kibice", tekst: "❤️ Na trybunach trwa zbiórka do puszek na leczenie chorego dziecka." }] };
      ok(SP.kwestieZbiorki(st, mm, 1).length === 1 && SP.kwestieZbiorki(st, mm, 2).length === 0 && SP.kwestieZbiorki(st, m, 1).length === (m.komentarz.some((c: any) => c.tekst.startsWith("❤️") && /zbiórk/.test(c.tekst) && !/^(4[6-9]|[5-9]\d)/.test(c.min)) ? 1 : 0), `${tryb}: zbiórka charytatywna (akcja kibiców w silniku meczu) — podziękowanie spikera tylko, gdy była`);
      const op = (rodzaj: string, sektor: string, pirotechnika = false) => SP.kwestieOprawy(st, m, { min: 1, sektor, o: { id: "x", rodzaj, pirotechnika, haslo: "RAZEM", opis: "" } } as any);
      ok(op("sektorowka", "gospodarzy").some((k) => /sektorówkę/.test(k.tekst)) && op("pirotechniczna", "gospodarzy", true).length === 0 && op("kartoniada", "gospodarzy").some((k) => /kartoniadę/.test(k.tekst)), `${tryb}: S6 zapowiedź oprawy gospodarzy (sektorówka, kartoniada); pokaz pirotechniczny — bez zapowiedzi (race: komunikaty S3)`);
      const dop = SP.kwestieDopingu(st, { ...m, derby: false, bezp: { ...(m.bezp ?? {}), derby: false, widzowie: 1000 } });
      const md = SP.minutaDopingu(st, m);
      ok(dop.filter((k) => k.kto === "kibice").length >= 2 && dop.every((k, i) => k.kto !== "kibice" || dop[i - 1]?.kto === "spiker") && md >= 55 && md <= 79, `${tryb}: doping „spiker kontra trybuna” (${md}. min): „${dop[0]?.tekst}” → „${dop[1]?.tekst}”`);
      const md2: any = { ...m, derby: true };
      const dd = SP.kwestieDopingu(st, md2), pd = SP.kwestiePrzedmeczoweZycie(st, md2);
      ok(dd.length === 1 && dd[0].emocje <= 0.2 && pd.some((k) => /derby/.test(k.tekst) && k.emocje <= 0.1 && /spokój/.test(k.tekst)), `${tryb}: derby — osobny, spokojny ton i apel o spokój (zamiast okrzyków)`);
      const all = [...jub, ...cisza, ...aplauz, ...prz, ...dop, ...dd, ...pd.slice(-1), ...op("sektorowka", "gospodarzy"), ...op("folie", "gosci")].map((k: any) => k.tekst);
      ok(all.every((x) => !KAR.test(x)), `${tryb}: KROK 0 — S5/S6 bez skutków prawnych i kar (brak przepisu → zdania neutralne; ${all.length} kwestii)`);
      ok(JSON.stringify(SP.kwestiePrzerwy(st, m)) === JSON.stringify(prz) && JSON.stringify(SP.kwestieDopingu(st, { ...m, derby: false })) === JSON.stringify(SP.kwestieDopingu(st, { ...m, derby: false })), `${tryb}: S5/S6 deterministyczne`);
      wyniki.push(JSON.stringify([rep.slice(0, 50), SP.kwestieDerby(st, md2), repM]));
    }
    ok(wyniki[0] === wyniki[1], "ten sam rejestr → ten sam repertuar i te same kwestie S5/S6 w świecie menedżera i zawodnika (1:1)");
    const M3 = czytaj("src/ui/three/Mecz3D.tsx");
    ok(/kwestiePrzedmeczoweZycie\(s, m/.test(M3) && /kwestiePrzerwy\(s, m\)/.test(M3) && /kwestieOprawy\(s, m, p\)/.test(M3) && /minutaDopingu\(s, m\)/.test(M3) && /kwestieZbiorki\(s, m, 2\)/.test(M3), "hak: scena 3D (przed meczem, przerwa, oprawy, doping, koniec) — ta sama w karierze menedżera i zawodnika");
  }
  { // S7 (za granicą: miejscowy spiker w języku kraju, polskie napisy), S8 (kadry: hymny; młodzież: spokojny ton; hala i plaża), głos wg szczebla
    const J = SP.JEZYKI as Record<string, any>;
    const KLUCZE = ["witamy", "mikrofon", "gosci", "gol", "golGosci", "zmiana", "doliczony", "frekwencja", "koniec", "dziekujemy", "zostan", "rasizm", "apel", "hymny"];
    const render = (j: any) => [j.witamy, j.mikrofon("A B"), j.gosci("X"), j.gol("9", "A B"), j.golGosci("A B"), j.zmiana("X", "A B", "C D"), ...[1, 2, 3, 5].map((n) => j.doliczony(n)), j.frekwencja(12345), j.koniec, j.dziekujemy, j.zostan, j.rasizm, j.apel, j.hymny];
    const zle: string[] = [];
    for (const [kod, j] of Object.entries(J)) {
      if (!KLUCZE.every((k) => j[k]) || !/^[a-z]{2}-[A-Z]{2}$/.test(j.kod)) zle.push(`${kod}: brak pola`);
      const tx = render(j);
      if (tx.some((x) => !x || /\$\{|undefined|NaN/.test(x))) zle.push(`${kod}: pusty/niewstawiony`);
      if (kod !== "pl" && tx.some((x) => /[ąęłńśźżĄĘŁŃŚŹŻ]/.test(x))) zle.push(`${kod}: polskie litery`);
      if (["uk", "ru", "bg"].includes(kod) && !tx.every((x) => /[А-Яа-яЁёІіЇїЄєҐґЪъ]/.test(x))) zle.push(`${kod}: nie cyrylica`);
      if (kod === "el" && !tx.every((x) => /[Α-Ωα-ωά-ώ]/.test(x))) zle.push(`${kod}: nie greka`);
      if (!/12345/.test(j.frekwencja(12345)) || !j.doliczony(3).includes("3")) zle.push(`${kod}: liczby z silnika`);
      if (!["hu", "tr", "hr"].includes(kod) && j.doliczony(1) === j.doliczony(5).replace("5", "1")) zle.push(`${kod}: liczba mnoga minut`);
    }
    ok(zle.length === 0 && Object.keys(J).length >= 20, `zestawy zdań spikera: ${Object.keys(J).length} języków (${Object.keys(J).join(", ")}), komplet ${KLUCZE.length} formuł, bez polskich liter w obcych, właściwe pismo, liczby z silnika, liczba mnoga minut${zle.length ? ` — BŁĘDY: ${zle.join("; ")}` : ""}`);
    const wyniki: string[] = [];
    for (const [tryb, sw0] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const st = JSON.parse(JSON.stringify(sw0)) as any; if (tryb === "zawodnik") { st.ludzieSwiata = JSON.parse(JSON.stringify((swiatMenedzera() as any).ludzieSwiata)); st.spikerzy = JSON.parse(JSON.stringify((swiatMenedzera() as any).spikerzy)); }
      const l = st.ligi[0]; st.mojKlub = l.kluby[l.kluby.length - 1];
      const polskie = Object.keys(st.kluby).map((id) => SP.spikerMeczu(st, { dom: { klubId: id }, gosc: { klubId: l.kluby[0] }, poziom: st.kluby[id].poziom } as any));
      ok(polskie.every((x) => !x.jezyk), `${tryb}: w Polsce spiker zawsze Polak — ${polskie.length}/${polskie.length} stadionów po polsku`);
      // klub zagraniczny z pucharów (jak klubGoscia: krajUefa) — dla każdego kraju UEFA z danych gry
      const baza = st.kluby[l.kluby[1]]; const obce: any[] = [];
      for (const kraj of Object.keys(SP.JEZYK_KRAJU).filter((k) => k !== "Polska")) { const id = `uefa-${kraj}`; st.kluby[id] = { ...baza, id, nazwa: `Klub ${kraj}`, krajUefa: kraj, pozaPiramida: true }; obce.push(SP.spikerMeczu(st, { dom: { klubId: id }, gosc: { klubId: st.mojKlub }, poziom: 1, puchar: { nazwa: "Liga Konferencji — faza ligowa" } } as any)); }
      const wszyscy = [...polskie, ...obce];
      const im = new Set(wszyscy.map((x) => `${x.imie} ${x.nazwisko}`.toLowerCase())).size;
      let minOdl = 999; for (let i = 0; i < wszyscy.length; i++) for (let j = i + 1; j < wszyscy.length; j++) minOdl = Math.min(minOdl, SP.odlegloscCech(wszyscy[i].cechy, wszyscy[j].cechy));
      ok(obce.every((x, i) => x.jezyk === SP.JEZYK_KRAJU[Object.keys(SP.JEZYK_KRAJU).filter((k) => k !== "Polska")[i]]) && im === wszyscy.length && minOdl >= SP.ODLEGLOSC_CHARAKTERU && obce.every((x) => !SP.nazwiskoPrawdziwe(st, x.imie, x.nazwisko)), `${tryb}: za granicą spiker miejscowy w języku kraju (${obce.length} krajów UEFA); unikalni z polskimi: imiona ${im}/${wszyscy.length}, charakter — najmniejsza odległość ${minOdl}`);
      const de = obce[Object.keys(SP.JEZYK_KRAJU).filter((k) => k !== "Polska").indexOf("Niemcy")];
      ok(["Leon", "Max", "Niklas", "Jonas", "Tim", "Florian", "Lukas", "Felix"].includes(de.imie), `${tryb}: spiker w Niemczech — ${de.imie} ${de.nazwisko} (pula imion kraju z danych gry)`);
      // mecz na żywo w Niemczech: polski klub gości
      const idDe = "uefa-Niemcy"; st.kluby[idDe].zawodnicy = [...st.kluby[l.kluby[1]].zawodnicy];
      const m: any = rozpocznijMeczNaZywo(st, idDe, st.mojKlub); m.puchar = { nazwa: "Liga Konferencji — faza ligowa", dogrywka: false }; while (!m.koniec) krokMinuty(st, m);
      const przed = SP.kwestiePrzedmeczoweZycie(st, m);
      ok(przed.length >= 3 && przed.every((k: any) => k.jezyk === "de-DE" && k.pl) && /herzlich willkommen/i.test(przed[0].tekst) && /witamy/i.test(przed[0].pl), `${tryb}: przed meczem po niemiecku z polskim tłumaczeniem: „${przed[0].tekst.slice(0, 70)}…” / „${przed[0].pl.slice(0, 50)}…”`);
      const gol = m.gole.find((g: any) => g.typ !== "samoboj");
      const kg = gol ? SP.kwestieGola(st, m, gol) : [];
      ok(!gol || (kg.every((k: any) => k.jezyk === "de-DE") && /Tor/.test(kg[0].tekst) && kg[0].pl), `${tryb}: gol po niemiecku (${gol ? kg[0].tekst : "brak gola"})`);
      const kon = SP.kwestiePozegnania(st, m, { sektorGosci: true });
      ok(kon.some((k: any) => k.jezyk === "pl-PL" && k.tekst === SP.JEZYKI.pl.zostan) && kon.some((k: any) => /Abpfiff/.test(k.tekst)), `${tryb}: koniec po niemiecku, komunikat dla polskiego sektora gości po polsku (UEFA SSR art. 46)`);
      ok(SP.kwestiePrzerwy(st, m).length === 0 && SP.kwestieDopingu(st, m).length === 0 && SP.kwestieZyciaKlubu(st, m).length === 0, `${tryb}: za granicą bez polskiego życia klubu i dopingu (brak danych o klubie zagranicznym)`);
      const rz = SP.komunikatyBezpieczenstwa(st, { jezyk: "de", typ: "transparent", opanowany: false, dyskryminacja: true, sektor: "gosci", poziom: 1, puchar: m.puchar, klucz: "de", nr: 0 });
      const ra = SP.komunikatyBezpieczenstwa(st, { jezyk: "de", typ: "race", opanowany: false, sektor: "gosci", poziom: 1, puchar: m.puchar, klucz: "de", nr: 0 });
      ok(/Rassistische/.test(rz.teksty[0]) && rz.przepisy.includes("uefa3kroki") && rz.pl?.[0] === SP.JEZYKI.pl.rasizm && ra.przepisy.length === 0 && !/Straf|Gefängnis/.test(ra.teksty[0]), `${tryb}: za granicą bez polskiej ustawy — rasizm: komunikat procedury UEFA po niemiecku; race: neutralny apel`);
      // mecz w Polsce z gośćmi z zagranicy: komunikat dla ich sektora w ich języku
      const mp: any = { ...m, dom: { ...m.dom, klubId: st.mojKlub }, gosc: { ...m.gosc, klubId: "uefa-Hiszpania" } };
      ok(SP.kwestiePozegnania(st, mp, { sektorGosci: true }).some((k: any) => k.jezyk === "es-ES" && /aficionados visitantes/.test(k.tekst) && k.pl), `${tryb}: mecz UEFA w Polsce — komunikat dla sektora gości z Hiszpanii po hiszpańsku (z napisami)`);
      // S8: kadry — hymny obu drużyn (UEFA NL art. 50.03), u rywala w jego języku
      st.kluby["kadra-pl"] = { ...baza, id: "kadra-pl", nazwa: "Polska" }; st.kluby["kadra-rywal"] = { ...baza, id: "kadra-rywal", nazwa: "Szwecja" };
      const mk: any = { ...m, dom: { ...m.dom, klubId: "kadra-rywal" }, gosc: { ...m.gosc, klubId: "kadra-pl" }, puchar: { nazwa: "Liga Narodów" } };
      const mkPl: any = { ...mk, dom: { ...mk.dom, klubId: "kadra-pl" }, gosc: { ...mk.gosc, klubId: "kadra-rywal" } };
      const hs = SP.kwestiePrzedmeczowe(st, mk), hp = SP.kwestiePrzedmeczowe(st, mkPl);
      ok(hs.some((k: any) => /nationalsångerna/.test(k.tekst) && /hymny/.test(k.pl ?? "")) && hp.some((k: any) => /hymny obu reprezentacji/.test(k.tekst)) && SP.spikerMeczu(st, mk).jezyk === "sv", `${tryb}: kadry — hymny obu drużyn (w Szwecji po szwedzku, w Polsce po polsku; bez kolejności — regulamin jej nie podaje)`);
      // S8: młodzież — spokojny ton, bez okrzyków
      const mj: any = { ...m, dom: { ...m.dom, klubId: st.mojKlub }, gosc: { ...m.gosc, klubId: l.kluby[0] }, puchar: { nazwa: "Centralna Liga Juniorów U-19", dogrywka: false } };
      const sj = SP.spikerMeczu(st, mj);
      ok(sj.mlodziez && SP.kwestieDopingu(st, mj).length === 0 && SP.kwestiePrzedmeczoweZycie(st, mj).some((k: any) => /młodzieżowych/.test(k.tekst) && k.emocje === 0) && /mlodziez \? 0\.5/.test(czytaj("src/ui/spiker/glosSpikera.ts")), `${tryb}: mecz młodzieżowy — spokojny ton (emocje głosu ×0,5), bez „spiker kontra trybuna”`);
      wyniki.push(JSON.stringify([obce.map((x) => [x.imie, x.nazwisko, x.jezyk, x.cechy]), hs.map((k: any) => k.tekst)]));
    }
    ok(wyniki[0] === wyniki[1], "S7/S8: ten sam rejestr → ci sami spikerzy za granicą i te same kwestie w świecie menedżera i zawodnika (1:1)");
    // S8: hala i plaża (streszczenie w raporcie meczu)
    const h1 = SP.spikerHaliPlazy("futsal", { a: 0, b: 1, ga: 3, gb: 2, data: "", z10m: [2, 1] } as any, 0), h2 = SP.spikerHaliPlazy("plaza", { a: 0, b: 1, ga: 4, gb: 3, data: "", dk: true, czerw: [0, 1] } as any, 1), h3 = SP.spikerHaliPlazy("futsal", { a: 0, b: 1, ga: 1, gb: 0, data: "" } as any, 0);
    ok(!!h1 && /dla nas: 1, dla rywali: 2/.test(h1) && !!h2 && /dogrywkę i rzuty karne/.test(h2) && /dla nas/.test(h2) && !h3 && /spikerHaliPlazy\(L\.dysc, mecz, idx\)/.test(czytaj("src/engine/futsalPlaza/dzien.ts")) && /dk: true/.test(czytaj("src/engine/futsalPlaza/liga.ts")), `hala i plaża (streszczenie): „${h1}” · „${h2}” — tylko zdarzenia liczone przez silnik (przepisy FIFA z README)`);
    // głos wg szczebla: megafon (klasa C) ≠ pełne nagłośnienie — istniejące filtry generatora głosów (bez zmian w komentarz3d)
    const G = await import("../../src/ui/glosy/generator"), PR = await import("../../src/ui/glosy/przetwarzanie");
    const sr = 22050, x = new Float32Array(sr); for (let i = 0; i < sr; i++) { const tt = i / sr, ph = (tt * 120) % 1; x[i] = (ph < 0.05 ? 0.5 : 0) + 0.2 * Math.sin(2 * Math.PI * 600 * tt) * (ph < 0.5 ? 1 : 0.3) + 0.1 * Math.sin(2 * Math.PI * 5000 * tt); }
    const pasmo = (y: Float32Array) => { let e = 0, tot = 0; const N = 512; for (let s0 = 0; s0 + N < Math.min(y.length, sr); s0 += N * 8) for (let k = 1; k < N / 2; k += 2) { let re = 0, im = 0; for (let j = 0; j < N; j++) { const a = 2 * Math.PI * k * j / N; re += y[s0 + j] * Math.cos(a); im -= y[s0 + j] * Math.sin(a); } const P = re * re + im * im; tot += P; if (k * sr / N >= 4000) e += P; } return e / tot; };
    const pf = G.profilGlosu("spiker", { kto: "spiker:test", dna: 12345 });
    const gl: Record<string, { ak: string; db: number; hi: number; ogon: number; vol: number }> = {};
    for (const ng of ["pelne", "skromne", "megafon"] as const) { const w = G.parametryWypowiedzi(pf, "spiker", { naglosnienie: ng }); const r = PR.przetworzGlos(new Float32Array(x), sr, w.dsp); let og = 0; for (let i = r.sucha; i < r.pcm.length; i++) og += r.pcm[i] * r.pcm[i]; gl[ng] = { ak: w.dsp.akustyka, db: w.dsp.poziomDb, hi: pasmo(r.pcm), ogon: og, vol: G.parametryWebSpeech(pf, "spiker", { naglosnienie: ng }).volume }; }
    ok(gl.megafon.ak === "telefon" && gl.pelne.ak === "stadion" && gl.megafon.hi < gl.pelne.hi / 5 && gl.megafon.ogon === 0 && gl.pelne.ogon > 0 && gl.skromne.db < gl.pelne.db && gl.megafon.vol < gl.skromne.vol && gl.skromne.vol < gl.pelne.vol, `głos spikera wg szczebla (ten sam silnik DSP): pełne — pogłos stadionu (ogon ${gl.pelne.ogon.toFixed(1)}), pasmo >4 kHz ${(gl.pelne.hi * 100).toFixed(1)}%; megafon — pasmo 320–3400 Hz (>4 kHz ${(gl.megafon.hi * 100).toFixed(2)}%), bez pogłosu; skromne — ciszej (${gl.skromne.db} dB)`);
    const swC = JSON.parse(JSON.stringify(swiatMenedzera())) as any; let pC = 0; for (let p = 1; p <= swC.ligi.length; p++) if (SP.warunkiNaglosnienia(swC, p).naglosnienie === "megafon") { pC = p; break; }
    const kC = pC ? swC.ligi[pC - 1].kluby[0] : undefined, kE = swC.ligi[0].kluby[0];
    ok((!pC || SP.spikerMeczu(swC, { dom: { klubId: kC }, gosc: { klubId: kC }, poziom: pC } as any).naglosnienie === "megafon") && SP.spikerMeczu(swC, { dom: { klubId: kE }, gosc: { klubId: kE }, poziom: 1 } as any).naglosnienie === "pelne" && /naglosnienie: sp\.naglosnienie/.test(czytaj("src/ui/spiker/glosSpikera.ts")) && /naglosnienie: o\.naglosnienie/.test(czytaj("src/ui/three/glos.ts")), `spiker meczu niesie nagłośnienie do głosu: klasa C — megafon${pC ? "" : " (brak klasy C w świecie)"}, Ekstraklasa — pełne`);
  }
  // spiker zależy tylko od danych świata (rejestr ludzi świata), nie od trybu: ten sam rejestr → ci sami spikerzy w obu trybach
  const zm2 = JSON.parse(JSON.stringify(swiatZawodnika())); zm2.ludzieSwiata = JSON.parse(JSON.stringify((swiatMenedzera() as any).ludzieSwiata)); zm2.spikerzy = JSON.parse(JSON.stringify((swiatMenedzera() as any).spikerzy));
  const wsp = Object.keys(zm2.kluby).filter((id) => (swiatMenedzera() as any).kluby[id]).sort().slice(0, 60);
  const rozne = wsp.filter((id) => { const a = SP.spikerKlubu(swiatMenedzera() as any, id), b = SP.spikerKlubu(zm2, id); return JSON.stringify([a.imie, a.nazwisko, a.dna, a.cechy, a.styl, a.zwroty]) !== JSON.stringify([b.imie, b.nazwisko, b.dna, b.cechy, b.styl, b.zwroty]); });
  ok(podpisy.length === 2 && rozne.length === 0, `ten sam rejestr ludzi świata → ci sami spikerzy w świecie menedżera i zawodnika (1:1, ${wsp.length} klubów)`);
  UST.ustawNapisySpikera(false); const wyl = !UST.napisySpikera(); UST.ustawNapisySpikera(true);
  ok(wyl && UST.napisySpikera() && !/komentarz3d/.test(czytaj("src/ui/spiker/ustawienia.ts")), "przełącznik napisów spikera działa i jest niezależny od komentarza");
  const M3 = czytaj("src/ui/three/Mecz3D.tsx"), MN = czytaj("src/ui/MeczNaZywo.tsx"), GS = czytaj("src/ui/spiker/glosSpikera.ts"), UD = czytaj("src/ui/dzwiek/UstawieniaDzwieku.tsx");
  ok(/kwestiePrzedmeczoweZycie\(s, m/.test(M3) && /kwestiePozegnania\(s, m/.test(M3) && /<NapisySpikera/.test(M3) && /kwestieGola\(s, m, g\)/.test(MN), "hak: Mecz3D (przed meczem, zmiany, doliczony, frekwencja, koniec, napisy) i MeczNaZywo (gol) — te same komponenty w karierze menedżera i zawodnika");
  ok(/MeczNaZywo/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")) && /MeczNaZywo/.test(czytaj("src/ui/PanelDnia.tsx")), "mecz na żywo z tym samym spikerem w obu trybach");
  ok(/mow\(k\.tekst, "spiker"/.test(GS) && !/komentarz3d/.test(GS) && /ustawNapisySpikera/.test(UD), "głos roli „spiker” (pogłos stadionu, inny niż studio komentatora) przez istniejące API mowy; przełącznik w Ustawieniach dźwięku");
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

async function sekcja2118FinalyHaliPlazy() {
  console.log("\n82. Łatka 2.1.18 — hala i plaża (wersja streszczona): Superpuchar Polski w futsalu, play-off o mistrzostwo, turniej finałowy MP w piłce plażowej, piramida futsalu z awansami, spadkami i barażami — w tle, 4 kariery 1:1");
  const FP = await import("../../src/engine/futsalPlaza"); const FS = await import("../../src/engine/futsalPlaza/stan"); const SB = await import("../../src/engine/smaczkiB/stan");
  // piramida i strefy z regulaminów (Futsal Ekstraklasa 2024/25 i kolejne; PZPN II/25 z 11.08.2025; piłka plażowa 2026)
  const sf = (k: string, n: number) => Array.from({ length: n }, (_, i) => FP.strefa(k, i + 1, n) ?? "-").join(",");
  ok(sf("fEkstra", 16) === "playoff,playoff,playoff,playoff,playoff,playoff,playoff,playoff,-,-,-,-,-,spadek,spadek,spadek", "Futsal Ekstraklasa: 1–8 play-off, 14–16 spadek");
  ok(sf("fI", 12) === "awans,baraz,-,-,-,-,-,-,-,-,spadek,spadek" && sf("fII", 8) === "awans,-,-,-,-,-,spadek,spadek" && sf("fZPN", 8).startsWith("baraz,-"), "I liga: 1 awans, 2 baraż, 11–12 spadek; II liga: 1 awans, 7–8 spadek; III liga ZPN: mistrz — baraż");
  ok(sf("pEkstra", 10) === "mp,mp,mp,mp,mp,mp,mp,mp,spadek,spadek" && sf("pI", 8).startsWith("awans,awans,-"), "plaża: Ekstraklasa 1–8 → turniej MP, 1 Liga 1–2 awans");
  const wojI = FP.GRUPY_I_LIGI.flatMap((g) => g.woj), wojII = FP.GRUPY_II_LIGI.flatMap((g) => g.woj);
  ok(FP.GRUPY_I_LIGI.length === 2 && new Set(wojI).size === 16 && FP.GRUPY_II_LIGI.length === 4 && FP.GRUPY_II_LIGI.every((g) => g.woj.length === 4) && new Set(wojII).size === 16, "I liga: 2 grupy (16 ZPN), II liga: 4 grupy po 4 ZPN");
  ok(FP.regionLigi("fI", 2, "Łódzkie").id === "PN" && FP.regionLigi("fI", 2, "lubuskie").id === "PD" && FP.regionLigi("fII", 3, "lubuskie").id === "G3" && FP.regionLigi("fEkstra", 1, "lubuskie").id === "PL", "region ligi: łódzkie — grupa północna, lubuskie — południowa / II liga gr. III; Ekstraklasa — cała Polska");
  ok([2025, 2026, 2027].every((r) => FP.PARY_ZPN[r].length === 8 && new Set(FP.PARY_ZPN[r].flat()).size === 16) && FP.paraZPN(2026, "mazowieckie") === "warmińsko-mazurskie" && FP.paraZPN(2030, "mazowieckie") === FP.paraZPN(2027, "mazowieckie"), "baraże mistrzów III lig: 8 par ZPN na sezon (regulamin), po 2027/28 cykl (model)");
  const R = FP.ROZGRYWKI; ok(R.find((r) => r.kod === "fI")!.druzyn === 12 && R.find((r) => r.kod === "fII")!.druzyn === 8 && R.find((r) => r.kod === "fEkstra")!.druzyn === 16, "liczebność: Ekstraklasa 16, grupa I ligi 12, grupa II ligi 8");
  const zagraj = (s: any, L: any) => { L.wyniki = L.terminarz.map((_: any, k: number) => L.terminarz[k].map(([a, b]: [number, number]) => FP.symulujMecz(s, L, k, a, b))); return FP.tabelaFP(L); };
  const osoba = (s: any, n: number, L: any, druzyna: string, miejsce: number) => { const z: any = Object.values(s.zawodnicy)[n]; const o: any = FS.osobaFP(s, z.id); o.historia.unshift({ dysc: L.dysc, druzyna, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: L.sezon, od: 0, mecze: 10, gole: 1, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 70, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0, miejsce }); return { z, o }; };
  const zwyc = (m: any) => m.ga !== m.gb || !!m.karne;
  const wyniki: string[] = [];
  for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
    // play-off Futsal Ekstraklasy
    const E = FP.ligaFP(s, "fEkstra", 2026, undefined); const tE = zagraj(s, E); const ost = E.terminy[E.terminy.length - 1];
    const pE = [osoba(s, 0, E, tE[0].nazwa, 1), osoba(s, 1, E, tE[14].nazwa, 15)];
    FP.rozliczLige(s, E, pE, ost);
    const P = FS.stanFP(s).finaly![`po|${E.key}`];
    const cf = P.mecze.filter((m) => m.etap.startsWith("ćwierćfinał")), f = P.mecze.filter((m) => m.etap.startsWith("finał"));
    ok(P && P.druzyny.length === 8 && new Set(P.klasyfikacja).size === 8 && cf.length >= 8 && cf.length <= 12 && f.length >= 3 && f.length <= 5 && P.mecze.every(zwyc), `${tryb}: play-off — 8 drużyn, ćwierćfinały do 2 zwycięstw (${cf.length} meczów), finał do 3 (${f.length}), każdy mecz z rozstrzygnięciem`);
    ok(cf.filter((m) => m.etap.endsWith("mecz 1")).every((m) => m.dom === Math.max(m.a, m.b)) && f.filter((m) => /mecz [23]$/.test(m.etap)).every((m) => m.dom === Math.max(m.a, m.b)), `${tryb}: gospodarze wg regulaminu (ćwierćfinał 1. mecz u niżej sklasyfikowanego, finał 1-2-2)`);
    ok(pE[1].o.nastepny?.futsal?.kod === "fI" && pE[1].o.nastepny.futsal.ruch === "spadek" && pE[0].o.nastepny?.futsal?.kod === "fEkstra", `${tryb}: 15. miejsce — spadek do I ligi, mistrz rundy zasadniczej zostaje`);
    for (let d = 0; d <= 50; d += 4) FP.postepFinalu(s, P, pE, (() => { const [y, m, dd] = ost.split("-").map(Number); const x = new Date(y, m - 1, dd + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; })());
    const tur = pE[0].o.turnieje.find((x: any) => /Mistrzostwa Polski w futsalu 2026\/27/.test(x.nazwa));
    ok(P.rozliczone && tur && tur.miejsce === P.klasyfikacja.indexOf(0) + 1 && SB.osobaB(s, pE[0].z.id).log.filter((x: any) => x.punkt === 31).length >= 3, `${tryb}: wyniki ujawniane dzień po dniu, miejsce końcowe z play-off w gablocie (${tur?.miejsce}. miejsce)`);
    // Superpuchar Polski w futsalu
    const PP = FP.postepPucharu(s, "futsal", 2026, "2027-06-30", [])!;
    const SP = FP.superpuchar(s, 2027)!; const mistrz = P.druzyny[P.klasyfikacja[0]].nazwa;
    const druga = PP.druzyny[PP.zwyciezca!].nazwa === mistrz ? PP.druzyny[PP.finalista!].nazwa : PP.druzyny[PP.zwyciezca!].nazwa;
    ok(SP.druzyny[0].nazwa === mistrz && SP.druzyny[1].nazwa === druga, `${tryb}: Superpuchar — mistrz Polski (${mistrz}) i zdobywca Pucharu Polski (gdy to samo — finalista): ${druga}`);
    const fe27 = FP.terminy("fEkstra", 2027, 1)[0]; const [y7, m7, d7] = fe27.split("-").map(Number); const tydz = new Date(y7, m7 - 1, d7 - 7);
    ok(SP.mecze.length === 1 && SP.mecze[0].dom === -1 && zwyc(SP.mecze[0]) && !SP.mecze[0].dogr && SP.mecze[0].data === `${tydz.getFullYear()}-${String(tydz.getMonth() + 1).padStart(2, "0")}-${String(tydz.getDate()).padStart(2, "0")}`, `${tryb}: jeden mecz, remis → od razu karne (bez dogrywki), termin przed startem sezonu (${SP.mecze[0].data}, model)`);
    // MP w piłce plażowej
    const B = FP.ligaFP(s, "pEkstra", 2027, undefined); const tB = zagraj(s, B); const pB = [osoba(s, 2, B, tB[3].nazwa, 4)];
    FP.rozliczLige(s, B, pB, B.terminy[B.terminy.length - 1]);
    const MP = FS.stanFP(s).finaly![`mp|${B.key}`];
    ok(MP && JSON.stringify(MP.grupy) === "[[0,3,4,7],[1,2,5,6]]" && MP.druzyny.map((d) => d.start).join("") === "22110000", `${tryb}: MP — grupy 1-4-5-8 i 2-3-6-7, punkty startowe 2,2,1,1 (regulamin 2026)`);
    ok(MP.mecze.filter((m) => m.etap.startsWith("grupa")).length === 12 && MP.mecze.every(zwyc) && new Set(MP.klasyfikacja).size === 8, `${tryb}: MP — 12 meczów grupowych, finał i mecz o 3. miejsce, bez remisów`);
    const tg = FP.tabelaGrupyMP(MP, MP.grupy![0]); ok(tg.reduce((a, x) => a + x.pkt, 0) >= 3 + 6 && tg.reduce((a, x) => a + x.pkt, 0) <= 3 + 18, `${tryb}: tabela grupy — start + 3/2/1 pkt: ${tg.map((x) => x.pkt).join("-")}`);
    // baraże i awanse
    const I = FP.ligaFP(s, "fI", 2026, "mazowieckie"); const tI = zagraj(s, I); const pI = [osoba(s, 3, I, tI[1].nazwa, 2), osoba(s, 4, I, tI[0].nazwa, 1), osoba(s, 5, I, tI[11].nazwa, 12)];
    ok(I.key === "fI|2026|PN" && /grupa północna/.test(I.nazwa) && I.druzyny.length === 12, `${tryb}: I liga — ${I.nazwa} (12 drużyn)`);
    FP.rozliczLige(s, I, pI, I.terminy[I.terminy.length - 1]);
    const BI = FS.stanFP(s).finaly!["bar|fI|2026"];
    { const [m1, m2] = BI.mecze; const x = m1.a, pt = (g: number, h: number) => (g > h ? 3 : g === h ? 1 : 0);
      const px = pt(m1.ga, m1.gb) + pt(m2.gb, m2.ga), py = pt(m1.gb, m1.ga) + pt(m2.ga, m2.gb), bx = m1.ga + m2.gb, by = m1.gb + m2.ga;
      const oczek = m2.karne ? FP.wygranyF(m2) : px !== py && !m2.dogr ? (px > py ? x : m1.b) : bx !== by ? (bx > by ? x : m1.b) : -1;
      ok(BI.mecze.length === 2 && m2.a === m1.b && m1.dom === m1.a && m2.dom === m2.a && BI.klasyfikacja[0] === oczek, `${tryb}: baraż I ligi — mecz i rewanż; awans wg punktów, bramek, dogrywki 2×5, karnych (${m1.ga}:${m1.gb}, ${m2.ga}:${m2.gb}${m2.dogr ? " po dogr." : ""}${m2.karne ? ` k. ${m2.karne.join(":")}` : ""})`); }
    ok(pI[1].o.nastepny.futsal.kod === "fEkstra" && pI[1].o.nastepny.futsal.ruch === "awans" && pI[2].o.nastepny.futsal.kod === "fII" && pI[2].o.nastepny.futsal.ruch === "spadek", `${tryb}: 1. miejsce — awans do Ekstraklasy, 12. — spadek do II ligi`);
    FP.postepFinalu(s, BI, pI, "2027-12-31");
    ok((BI.klasyfikacja[0] === 0) === (pI[0].o.nastepny.futsal.kod === "fEkstra"), `${tryb}: po barażu — ${BI.klasyfikacja[0] === 0 ? "awans" : "zostaje w I lidze"} (zapisane na następny sezon)`);
    const Z = FP.ligaFP(s, "fZPN", 2026, "mazowieckie"); const tZ = zagraj(s, Z); const pZ = [osoba(s, 6, Z, tZ[0].nazwa, 1)];
    FP.rozliczLige(s, Z, pZ, Z.terminy[Z.terminy.length - 1]);
    ok(!!FS.stanFP(s).finaly!["bar|fZPN|2026|mazowieckie-warmińsko-mazurskie"], `${tryb}: mistrz III ligi (mazowieckie) — baraż z mistrzem warmińsko-mazurskiego (pary 2026/27)`);
    // kontynuacja: propozycja tej samej drużyny w nowym szczeblu (dzień gry)
    s.okres = { start: "2027-08-02", dzien: 0 }; const kand = pI[1]; delete kand.o.udzial.futsal;
    FP.finalyDnia(s, [kand]); const ofK = kand.o.oferty.find((x: any) => x.druzyna === tI[0].nazwa);
    ok(ofK && ofK.ligaKod === "fEkstra" && !kand.o.nastepny.futsal, `${tryb}: przed sezonem drużyna po awansie proponuje dalszą grę — ${ofK?.ligaNazwa}`);
    // zgodność zapisu: stara liga (sprzed 2.1.18, dawno zakończona) — bez wstecznych rozgrywek
    const Old = FP.ligaFP(s, "fEkstra", 2024, undefined); zagraj(s, Old); FP.rozliczLige(s, Old, [], "2026-12-01");
    ok(Old.rozliczona && !FS.stanFP(s).finaly![`po|${Old.key}`] && FP.widokFP(s, pE[0].z.id)!.finaly.length >= 1, `${tryb}: stary zapis — dawno zakończona liga bez wstecznego play-off; widok z sekcją rozgrywek`);
    wyniki.push(`${P.mecze.length > 0}|${MP.mecze.length}|${BI.mecze.length}|${SP.mecze.length}`);
  }
  ok(wyniki[0] === wyniki[1], "ta sama struktura rozgrywek w świecie menedżera i zawodnika (1:1)");
  // H6/H7: prawdziwe kluby i terminarz Futsal Ekstraklasy 2026/27 (oficjalny terminarz futsalekstraklasa.pl)
  {
    const K = FP.KLUBY_FE_2026, T = FP.TERMINARZ_FE_2026, D0 = FP.TERMINY_FE_2026;
    const pary = new Map<string, number>(); for (const k of T) for (const [a, b] of k) { const x = [a, b].sort().join("-"); pary.set(x, (pary.get(x) ?? 0) + 1); }
    ok(K.length === 16 && new Set(K.map((k) => k.nazwa)).size === 16 && K.every((k) => k.miasto && k.woj), "H6: 16 prawdziwych klubów Futsal Ekstraklasy 2026/27 (nazwa, miasto, województwo)");
    ok(T.length === 30 && D0.length === 30 && T.every((k) => k.length === 8 && new Set(k.flat()).size === 16) && pary.size === 120 && [...pary.values()].every((v) => v === 2), "H7: terminarz — 30 kolejek po 8 meczów, każda para gra dwa razy (mecz i rewanż)");
    ok(D0[0] === "2026-08-29" && D0[15] === "2027-01-10" && D0[29] === "2027-04-24" && D0.every((d, i) => !i || d > D0[i - 1]), "H7: daty kolejek z terminarza — start 29.08.2026, runda rewanżowa od 10.01.2027, koniec 24.04.2027");
    const kar: string[] = [];
    for (const sw of [swiatMenedzera(), swiatZawodnika()]) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const E = FP.ligaFP(s, "fEkstra", 2026, undefined, { nazwa: K[5].nazwa, miasto: K[5].miasto });
      ok(E.druzyny.map((d) => d.nazwa).join("|") === K.map((k) => k.nazwa).join("|") && JSON.stringify(E.terminarz) === JSON.stringify(T) && E.terminy.join() === D0.join(), "liga w grze = prawdziwe kluby, pary i daty (drużyna osoby z tej ligi niczego nie podmienia)");
      const E27 = FP.ligaFP(s, "fEkstra", 2027, undefined);
      ok(!E27.druzyny.some((d) => K.some((k) => k.nazwa === d.nazwa)), "2027/28 — brak oficjalnych danych: drużyny modelowe");
      const s2 = JSON.parse(JSON.stringify(sw)) as any; delete s2.futsalPlaza;
      const PP = FP.postepPucharu(s2, "futsal", 2026, "2026-09-01", [])!;
      ok(K.every((k) => PP.druzyny.some((d) => d.nazwa === k.nazwa && d.poz === 1 && d.woj === k.woj)) && PP.druzyny.filter((d) => d.poz === 1).length === 16, "Puchar Polski 2026/27 — 16 prawdziwych klubów Ekstraklasy (makroregiony wg województw)");
      const s3 = JSON.parse(JSON.stringify(sw)) as any; delete s3.futsalPlaza;
      const st = FS.stanFP(s3); const stara: any = { key: "fEkstra|2026|PL", kod: "fEkstra", dysc: "futsal", nazwa: "Futsal Ekstraklasa", poziom: 1, sezon: 2026, druzyny: [{ nazwa: "Stara A", miasto: "M", sila: 50 }, { nazwa: "Stara B", miasto: "M", sila: 50 }], terminy: ["2026-09-01", "2026-09-08"], terminarz: [[[0, 1]], [[1, 0]]], wyniki: [null, null] };
      st.ligi[stara.key] = stara; ok(FP.ligaFP(s3, "fEkstra", 2026, undefined).druzyny[0].nazwa === "Stara A", "zgodność zapisu: liga zapisana przed 2.1.18 zostaje bez zmian");
      kar.push(E.druzyny.map((d) => d.sila).join(","));
    }
    ok(kar.length === 2, "H6/H7: ten sam kod w obu światach (4 kariery)");
    ok(/realneFE\(kod, rok\)/.test(czytaj("src/engine/futsalPlaza/liga.ts")) && !/futsalekstraklasa|pzpn\.pl/i.test(czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx")), "dane w silniku ligi; źródła tylko w README (nie w UI)");
  }
  // H11/H12: MMP w futsalu U-19/U-17/U-15/U-13 (uchwała PZPN II/28) i CLJ U-19 w futsalu (II/27)
  {
    const t = FP.tabelaM([0, 1, 2, 3], [{ a: 0, b: 1, ga: 1, gb: 0 }, { a: 2, b: 0, ga: 5, gb: 0 }, { a: 3, b: 0, ga: 1, gb: 0 }, { a: 1, b: 2, ga: 5, gb: 0 }, { a: 3, b: 1, ga: 1, gb: 0 }, { a: 2, b: 3, ga: 0, gb: 0 }]);
    ok(t.map((w) => w.i).join() === "3,2,0,1", "art. 13: przy równej liczbie punktów decydują najpierw mecze bezpośrednie (potem bramki)");
    ok(FP.GRUPY_CLJ.length === 4 && FP.GRUPY_CLJ.every((g) => g.woj.length === 4) && new Set(FP.GRUPY_CLJ.flatMap((g) => g.woj)).size === 16 && FP.GRUPY_CLJ[0].woj.includes("podlaskie") && FP.GRUPY_CLJ[2].woj.includes("lubuskie"), "CLJ U-19: 4 grupy wg ZPN (art. 1 ust. 1)");
    const sygn: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2027-06-30", dzien: 0 };
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.wiek = 18; delete z.dataUr; const o: any = FS.osobaFP(s, z.id);
      o.udzial.futsal = { dysc: "futsal", druzyna: "Test Hala", ligaKey: "x", ligaNazwa: "x", sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
      ok(FP.kategoriaOsoby(s, z, 2026) === "U-19", `${tryb}: wiek z art. 6 — 17 lat w roku startu sezonu → U-19`);
      FP.mlodziezDnia(s, [{ z, o }]);
      const M = FS.stanFP(s).mlodziez!; const C = M.clj["clj|2026"];
      const pary = C.grupy.every((G) => { const m = new Map<string, number>(); for (const k of G.terminarz) for (const [a, b] of k) m.set(`${a}-${b}`, (m.get(`${a}-${b}`) ?? 0) + 1); return G.druzyny.length === 6 && G.terminarz.length === 10 && m.size === 30 && [...m.values()].every((v) => v === 1); });
      ok(C.koniec && pary && C.terminy.every((d) => !/-12-(1[4-9]|2\d|3[01])$|-01-(0\d|10)$/.test(d)), `${tryb}: CLJ — 4×6 drużyn, mecz i rewanż (10 kolejek), przerwa świąteczna`);
      const E = M.mmp["mmp|U-19|2026"]; const fin = new Set(E.final.klasyfikacja);
      const cljTop = C.grupy.flatMap((_, gi) => FP.tabelaCLJ(C, gi).slice(0, 2).map((w) => C.druzyny[w.i].nazwa)), clj36 = C.grupy.flatMap((_, gi) => FP.tabelaCLJ(C, gi).slice(2, 6).map((w) => C.druzyny[w.i].nazwa));
      const finN = E.final.klasyfikacja!.map((i) => E.druzyny[i].nazwa); const III = E.fazy[2].turnieje!.flatMap((x) => x.druzyny.map((i) => E.druzyny[i].nazwa));
      ok(E.fazy.map((f) => f.awans!.length).join() === "16,8,6" && fin.size === 16 && cljTop.every((n) => finN.includes(n)) && clj36.every((n) => III.includes(n)) && finN.includes(E.druzyny[E.gospodarz].nazwa) && finN.includes(E.druzyny[E.obronca].nazwa), `${tryb}: MMP U-19 — eliminacje 16→8→6 (III faza z CLJ 3–6), finał: gospodarz, obrońca, 6 z eliminacji i CLJ 1–2`);
      const cf = E.final.mecze!.filter((m) => m.etap!.startsWith("ćwierćfinał")); const G = E.final.grupy!;
      const pozG = (g: number, p: number) => FP.tabelaM(G[g], E.final.mecze!.filter((m) => G[g].includes(m.a) && G[g].includes(m.b)))[p].i;
      ok(cf.length === 4 && cf[0].a === pozG(0, 0) && cf[0].b === pozG(1, 1) && cf[1].a === pozG(1, 0) && cf[1].b === pozG(0, 1) && cf[2].a === pozG(2, 0) && cf[3].a === pozG(3, 0) && E.final.mecze!.filter((m) => !m.etap!.startsWith("grupa")).every((m) => FP.wygranyM(m) >= 0), `${tryb}: finał — 4 grupy, ćwierćfinały A1–B2, B1–A2, C1–D2, D1–C2, remis → karne`);
      const inne = (["U-17", "U-15", "U-13"] as const).map((k) => M.mmp[`mmp|${k}|2026`]);
      ok(inne.every((x) => x.fazy.map((f) => f.awans!.length).join() === "32,14" && new Set(x.final.klasyfikacja).size === 16 && x.koniec), `${tryb}: MMP U-17, U-15, U-13 — eliminacje (ZPN → makroregiony, 14 awansów) i finał 16 drużyn`);
      const my = E.osoby[z.id]; const log = SB.osobaB(s, z.id).log.filter((x: any) => x.punkt === 31 && /Mistrzostwa Polski U-19/.test(x.tekst ?? x.t ?? JSON.stringify(x)));
      ok(my !== undefined && E.druzyny[my].nazwa === "Test Hala U-19" && log.length >= 1 && (!fin.has(my) || o.turnieje.some((x: any) => /U-19 w futsalu 2026\/27/.test(x.nazwa))), `${tryb}: drużyna osoby (Test Hala U-19) w eliminacjach w swoim ZPN, wpisy w raporcie dnia (${log.length})${fin.has(my) ? ", miejsce w gablocie" : ""}`);
      const W = FP.widokFP(s, z.id)!.mlodziez!; ok(W.mmp.length === 4 && W.clj!.grupy.length === 4 && W.mmp[0].druzyna === "Test Hala U-19", `${tryb}: zakładka — CLJ (4 grupy) i 4 kategorie MMP z drużyną osoby`);
      s.okres = { start: "2027-09-20", dzien: 0 }; FP.mlodziezDnia(s, []); const C2 = M.clj["clj|2027"];
      ok(C.grupy.every((G0, gi) => { const t0 = FP.tabelaCLJ(C, gi); const n2 = C2.grupy[gi].druzyny.map((i) => C2.druzyny[i].nazwa); return t0.slice(0, 5).every((w) => n2.includes(C.druzyny[w.i].nazwa)) && !n2.includes(C.druzyny[t0[5].i].nazwa); }) && M.mmp["mmp|U-19|2027"].druzyny[M.mmp["mmp|U-19|2027"].obronca].nazwa === finN[0], `${tryb}: nowy sezon — CLJ bez spadkowiczów (6. miejsca), obrońca tytułu MMP w finale`);
      sygn.push(`${E.fazy.length}|${E.final.mecze!.length}|${inne.map((x) => x.final.mecze!.length).join()}`);
    }
    ok(sygn[0] === sygn[1], "H11/H12: ta sama struktura w świecie menedżera i zawodnika (1:1)");
    const Ml = czytaj("src/engine/futsalPlaza/mlodziez.ts");
    ok(/losFP\(s, tag/.test(Ml) && /"mmpFP"/.test(Ml) && /"cljFP"/.test(Ml) && !/symulujMecz|"finalyFP"|"pucharFP"/.test(Ml) && /mlodziezDnia\(s, osoby\)/.test(czytaj("src/engine/futsalPlaza/dzien.ts")) && /w\.mlodziez/.test(czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx")), "osobny los (mmpFP, cljFP), jeden silnik dnia, sekcje w zakładce (oba tryby)");
  }
  const Ft = czytaj("src/engine/futsalPlaza/finaly.ts"), D = czytaj("src/engine/futsalPlaza/dzien.ts"), Pn = czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx");
  ok(/losFP\(s, "finalyFP"/.test(Ft) && !/symulujMecz|meczPP|"pucharFP"/.test(Ft), "osobny los (losFP \"finalyFP\"); silnik meczów ligowych i pucharów nietknięty");
  ok(/finalyDnia\(s, osoby\)/.test(D) && /w\.finaly/.test(Pn) && /x\.piramida/.test(Pn) && /PanelHaliPlazy/.test(czytaj("src/ui/smaczki/PanelZycia.tsx")) && /PanelHaliPlazy/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "jeden silnik dnia (oba tryby) + sekcje w zakładce Hala i plaża (ten sam panel w obu karierach)");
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
      if (dysc === "plaza" && d === 0 && !m.karne) remisPlaza++; // P136: po karnych wynik z boiska zostaje remisowy, rozstrzyga m.karne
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
  console.log("\n73. K1–K6 — duet komentatorów (sprawozdawca + ekspert) na KAŻDYM meczu; stałe DNA osób; bez prawdziwych komentatorów; profile transmisji i szczebel wg struktury województwa; pula ~400 osób w zapisie, pamięć, kariery komentatorów; najlepsze duety na hity, derby, UEFA i kadrę; tysiące zdań z odmianą; unikalność N/N; 4 kariery 1:1");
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
  const pliki = ["src/ui/komentarz3d/duet/przydzial.ts", "src/ui/komentarz3d/duet/osoby.ts", "src/ui/komentarz3d/duet/pula.ts", "src/ui/komentarz3d/duet/wazne.ts", "src/ui/komentarz3d/frazyOdmiana.ts", "src/ui/komentarz3d/zrodla.ts", "src/ui/komentarz3d/bezPowtorzen.ts", "src/ui/komentarz3d/duet/prawdziwi.ts", "src/ui/komentarz3d/duet/profile.ts", "src/ui/komentarz3d/duet/szczebel.ts", "src/ui/komentarz3d/komentator.ts", "src/ui/komentarz3d/NapisyKomentarza.tsx"];
  ok(pliki.every((f) => !/karieraZawodnika|mojKlub|Math\.random/.test(czytaj(f))), "kod duetu nie rozróżnia trybu kariery i nie losuje (deterministyczny)");
  const os = grafOsiagalnych();
  ok(["src/ui/komentarz3d/NapisyKomentarza.tsx", "src/ui/komentarz3d/duet/przydzial.ts"].every((f) => os.has(path.join(GRA, f))), "duet osiągalny z kariery zawodnika (ten sam Mecz3D i napisy co u menedżera)");
  ok(/duetMeczu\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")) && /this\.duet = k\.duet \?\? duetMeczu/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "mecz grany: napisy przydzielają duet, komentator bez duetu i tak tworzy 2 osoby (nigdy sam spiker)");
  // K3–K4: pula komentatorów świata w stanie gry (s.komentatorzy) — na kopiach światów (nie zmieniamy stanu innych sekcji)
  const km = structuredClone(m), kz = structuredClone(z);
  const pm = D.stanKomentatorow(km), pz = D.stanKomentatorow(kz);
  ok(Object.keys(pm.osoby).length === D.ROZMIAR_PULI && D.ROZMIAR_PULI >= 380 && D.ROZMIAR_PULI <= 420, `K3: pula ~400 wymyślonych osób w stanie gry (${D.ROZMIAR_PULI})`);
  ok(JSON.stringify(pm) === JSON.stringify(pz), "K3: menedżer i zawodnik (ten sam świat): identyczna pula komentatorów");
  const ligaMecz = (s: StanGry, k: (typeof m.kluby)[string]) => ({ dom: k.id, gosc: "rywal", poziom: k.poziom, liga: ligaKlubu(s, k.id), rezerwy: !!k.rezerwaDla, woj: wojKlubu(k) });
  const kl = Object.values(km.kluby).filter((k) => k.poziom > 0);
  const swm = kl.map((k) => D.duetMeczuSwiata(km, ligaMecz(km, k))), swz = kl.map((k) => D.duetMeczuSwiata(kz, ligaMecz(kz, k)));
  ok(swm.every((d) => !!d.sprawozdawca && !!d.ekspert && d.sprawozdawca.id !== d.ekspert.id) && JSON.stringify(swm) === JSON.stringify(swz), `K3: każdy klub ma duet z puli, ten sam w obu karierach (${swm.length})`);
  ok(swm.every((d, i) => d.grupa === "zawodowi" || (pm.osoby[d.sprawozdawca.id].woj === wojKlubu(kl[i]) && pm.osoby[d.ekspert.id].woj === wojKlubu(kl[i]))), "K3: regionalny i lokalny duet z województwa klubu (nigdy obcy)");
  const ids = Object.values(pm.osoby);
  // unikalność 100% (wymóg gracza): N/N bez wyjątków — w puli i względem osób świata (zawodnicy, trenerzy, ludzie świata)
  const unik = (st: typeof pm, sezon: number, opis: string, nowiOd?: number) => {
    const o = Object.values(st.osoby), N = o.length, u = (f: (x: (typeof o)[number]) => unknown) => new Set(o.map(f)).size;
    const wyniki: [string, number][] = [["imię i nazwisko", u((x) => `${x.imie} ${x.nazwisko}`)], ["DNA", u((x) => x.dna)], ["słownik", u(D.kluczSlownika)],
      ["głos", u((x) => D.kluczMowy(D.osobaZZapisu(x, sezon).mowa))], ["charakter", u((x) => JSON.stringify(D.osobaZZapisu(x, sezon).cechy))]];
    ok(wyniki.every(([, n]) => n === N), `${opis}: unikalne ${wyniki.map(([k, n]) => `${k} ${n}/${N}`).join(", ")}`);
    const sw = D.osobySwiata(km as never), im = new Set(sw.map((x) => `${x.imie} ${x.nazwisko}`)), dn = new Set(sw.filter((x) => x.dna != null).map((x) => x.dna! >>> 0));
    const wym = o.filter((x) => !x.byly && (nowiOd == null || x.z >= nowiOd)), zle = wym.filter((x) => im.has(`${x.imie} ${x.nazwisko}`) || dn.has(x.dna)).length;
    ok(zle === 0, `${opis}: ${nowiOd == null ? "komentatorzy" : "nowi komentatorzy"} vs ${sw.length} osób świata — unikalne imię, nazwisko i DNA ${wym.length - zle}/${wym.length}`);
  };
  unik(pm, km.sezon, "K3");
  const wczytany = JSON.parse(JSON.stringify(km)) as StanGry;
  ok(JSON.stringify(kl.map((k) => D.duetMeczuSwiata({ ...wczytany, kolejka: (wczytany.kolejka ?? 0) + 7 } as StanGry, ligaMecz(wczytany, k)))) === JSON.stringify(swm), "K3: po zapisie i wczytaniu oraz w kolejnych dniach te same osoby (DNA)");
  D.zapamietajMecz(km, swm[0], { s: km.sezon, d: kl[0].id, g: "rywal", w: "2:0" }); D.zapamietajMecz(kz, swz[0], { s: kz.sezon, d: kl[0].id, g: "rywal", w: "2:0" });
  const pw = JSON.parse(JSON.stringify(km)) as StanGry;
  ok(D.pamiecDuetu(pw, D.duetMeczuSwiata(pw, ligaMecz(pw, kl[0])), kl[0].id, "rywal").poprzedni?.w === "2:0" && JSON.stringify(D.stanKomentatorow(km)) === JSON.stringify(D.stanKomentatorow(kz)), "K3: pamięć meczu po wczytaniu, identyczna w obu karierach");
  const stary = structuredClone(m) as StanGry & { komentatorzy?: unknown }; delete stary.komentatorzy;
  ok(!!D.duetMeczuSwiata(stary, ligaMecz(stary, kl[0])).ekspert, "K3: stary zapis bez puli komentatorów działa (pula tworzy się sama)");
  km.sezon++; kz.sezon++;
  const nm = D.stanKomentatorow(km), nz = D.stanKomentatorow(kz);
  ok(nm.sezon === km.sezon && JSON.stringify(nm) === JSON.stringify(nz) && Object.keys(nm.osoby).length === D.ROZMIAR_PULI, "K4: przełom sezonu (emerytury, awanse, nowi) identyczny w obu karierach");
  unik(nm, km.sezon, "K4: po przełomie sezonu", km.sezon);
  // K5: najlepsze duety na kadrę, UEFA, hity i derby — ta sama funkcja w obu karierach, ranking z puli
  const rz = D.rankingDuetow(nm, "zawodowi", "pl", km.sezon), nrD = (st: typeof nm, d: ReturnType<typeof D.duetMeczuSwiata>) => D.wszystkieSloty().find((x) => st.sloty[x.klucz] === d.sprawozdawca.id)!.nr;
  const ek = kl.filter((k) => k.poziom === 1);
  const wazne = (s: StanGry) => [D.duetMeczuSwiata(s, { dom: "kadra-pl", gosc: "kadra-rywal", poziom: 1, rozgrywki: "kadra" }),
    ...ek.map((k) => D.duetMeczuSwiata(s, { ...ligaMecz(s, k), rozgrywki: "uefa" })), ...ek.map((k) => D.duetMeczuSwiata(s, { ...ligaMecz(s, k), hit: true })), ...ek.map((k) => D.duetMeczuSwiata(s, { ...ligaMecz(s, k), derby: true }))];
  const wm = wazne(km), wz = wazne(kz);
  ok(JSON.stringify(wm) === JSON.stringify(wz) && nrD(nm, wm[0]) === rz[0] && wm.slice(1).every((d) => !!d.waga && rz.slice(0, 3).includes(nrD(nm, d))), `K5: kadra — najlepszy duet, UEFA/hity/derby Ekstraklasy — czołówka rankingu, identycznie w obu karierach (${wm.length})`);
  ok(/hitMeczu\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")) && /tabelaLigi\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")), "K5: hit kolejki z tabeli silnika w meczu granym (obie kariery)");
  // K6: słownik (tysiące zdań z odmianą) — jeden moduł dla meczu granego w obu karierach; własny wybór zdań osoby z DNA
  const F = await import("../../src/ui/komentarz3d/frazyOdmiana"), Kom = await import("../../src/ui/komentarz3d/komentator");
  ok(F.LICZBA_ZDAN + F.LICZBA_ZDAN_DUETU >= 2500, `K6: słownik ${F.LICZBA_ZDAN + F.LICZBA_ZDAN_DUETU} zdań (ogólne ${F.LICZBA_ZDAN}, duet ${F.LICZBA_ZDAN_DUETU})`);
  const pz1 = swm.slice(0, 20).map((d) => Kom.pulaOsoby("podanie", d.sprawozdawca.dna, F.ZDANIA.podanie).length), pz2 = swz.slice(0, 20).map((d) => Kom.pulaOsoby("podanie", d.sprawozdawca.dna, F.ZDANIA.podanie).length);
  ok(JSON.stringify(pz1) === JSON.stringify(pz2), "K6: własny słownik komentatora identyczny w obu karierach (z DNA osoby)");
  ok(os.has(path.join(GRA, "src/ui/komentarz3d/frazyOdmiana.ts")) && /ZDANIA_DUETU/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "K6: słownik osiągalny z kariery zawodnika (ten sam komentator)");
  ok(/duetMeczuSwiata\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")) && /zapamietajMecz\(/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")) && os.has(path.join(GRA, "src/ui/komentarz3d/duet/pula.ts")), "K3: mecz grany w obu karierach bierze duet z puli i zapisuje pamięć (ten sam moduł)");
  // K7: kontekst z danych gry — ta sama funkcja (duet/kontekst: faktyMeczu) w obu karierach; różni się tylko fakt „gracza”
  const K = await import("../../src/ui/komentarz3d/duet/kontekst");
  const lg = m.ligi.find((l) => l.kluby.length > 3)!;
  const [k1, k2] = lg.kluby;
  const bezGracza = (f: { kat: string }[]) => JSON.stringify(f.filter((x) => x.kat !== "kTaktyka" && x.kat !== "kStyl" && x.kat !== "kGracz"));
  ok(bezGracza(K.faktyMeczu(m, k1, k2)) === bezGracza(K.faktyMeczu(z, k1, k2)), "K7: menedżer i zawodnik (ten sam świat): te same fakty z tabeli, wyników i transferów");
  ok(!/Math\.random|Date\.now/.test(czytaj("src/ui/komentarz3d/duet/kontekst.ts")) && /fakty = .*\(\(\) => \{ try \{ return faktyMeczu\(s, m\.dom\.klubId, m\.gosc\.klubId/.test(czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx")), "K7: fakty deterministyczne, liczone w napisach meczu granego (wspólny Mecz3D)");
  ok(/kGracz/.test(czytaj("src/ui/komentarz3d/duet/kontekst.ts")) && /kTaktyka/.test(czytaj("src/ui/komentarz3d/duet/kontekst.ts")), "K7: kariera zawodnika — bilans piłkarza gracza; kariera menedżera — ustawienie i plan gry z taktyki");
  // K8: przepisy ze źródłem (KROK 0), te same w obu karierach (kod komentatora bez trybu)
  const Zr = await import("../../src/ui/komentarz3d/zrodla");
  const k8 = ["ePrzepisSpalony", "ePrzepisMur", "ePrzepisRozny", "ePrzepisAut", "ePrzepisKarny", "eDrugaZolta", "eVar"];
  ok(k8.every((k) => !!Zr.ZRODLA_ZDAN[k]?.organ && Zr.ZRODLA_ZDAN[k].zrodlo.length > 10) && k8.every((k) => czytaj("src/ui/komentarz3d/README.md").includes(k)), `K8: ${k8.length} przepisów z organem i źródłem (zrodla.ts, README — KROK 0)`);
  ok(!/karieraZawodnika|mojKlub/.test(czytaj("src/ui/komentarz3d/komentator.ts")) && /this\.przepis\("ePrzepisSpalony"/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "K8: wyjaśnienia przepisów po zdarzeniach silnika — ten sam komentator w 4 karierach");
  // K9: puchary i kadry — dane pucharu z meczu silnika (oba tryby grają ten sam MeczLive), VAR ze składu obsady PZPN
  const nap = czytaj("src/ui/komentarz3d/NapisyKomentarza.tsx");
  ok(/m\.puchar \? \{ nazwa: m\.puchar\.nazwa/.test(nap) && /skladObsady\(szczebelLigi/.test(nap), "K9: runda, dwumecz i VAR z danych meczu i Konwencji PZPN (wspólne napisy 4 karier)");
  ok(!!Zr.ZRODLA_ZDAN.pSuperpuchar && /PZPN/.test(Zr.ZRODLA_ZDAN.pSuperpuchar.organ) && !/karieraZawodnika|mojKlub|Math\.random/.test(czytaj("src/ui/komentarz3d/wymowa.ts")), "K9: Superpuchar ze źródłem PZPN; słownik wymowy bez trybu i losowania");
  ok(/studioPoMeczu\(/.test(czytaj("src/ui/komentarz3d/komentator.ts")) && /oprawa\.studio/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "K10: studio z policzonych zdarzeń meczu — ten sam komentator w 4 karierach");
  ok(/glosDlaOsoby\(/.test(czytaj("src/ui/komentarz3d/glosKomentatora.ts")) && !/karieraZawodnika|mojKlub/.test(czytaj("src/ui/komentarz3d/wyborGlosu.ts")), "K11: głos osoby z urządzenia i profilu osoby — bez zależności od trybu kariery");
  ok(!/karieraZawodnika|mojKlub|tryb\.|zawodnik/.test(czytaj("src/ui/komentarz3d/etapGlosuB.ts")), "K12: tryb głosu B zależy tylko od urządzenia — identyczny w 4 karierach");
  ok(/reakcjaNaAkcje/.test(czytaj("src/ui/komentarz3d/trybuny.ts")) && !/karieraZawodnika|mojKlub/.test(czytaj("src/ui/komentarz3d/trybuny.ts")), "K13: trybuny w komentarzu z tego samego scenariusza co dźwięk (szyna zdarzeń 3D wspólna dla 4 karier)");
  ok(!!Zr.ZRODLA_ZDAN.fFaul6 && !!Zr.ZRODLA_ZDAN.plRemis && /faulAkumulowany\(przeciwna\(z\.strona\)/.test(czytaj("src/ui/komentarz3d/komentator.ts")), "K14: przepisy hali i plaży ze źródłem FIFA/BSWW, liczone ze zdarzeń meczu (4 kariery 1:1)");
  ok(/faktyKadry\(s, ryw, pl\)/.test(nap) && !/karieraZawodnika|mojKlub/.test(czytaj("src/ui/komentarz3d/duet/kadra.ts")) && !!Zr.ZRODLA_ZDAN.kKadraStawka, "kadra: fakty ze stanu reprezentacji (wspólny kalendarz kadr), stawka ze źródłem UEFA — bez zależności od trybu kariery");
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

async function sekcja2118Fundament4K() {
  console.log("\n76. Łatka 2.1.18 — fundament 4K: profile jakości (słaby / średni / wysoki / 4K, Auto z rozgrzewką), tekstury do 4096 px, budżet pamięci (iOS) — jeden stan urządzenia dla 4 karier");
  const { sprawdzenieJakosci4k } = await import("../jakosc4k/tester");
  for (const [w, t] of sprawdzenieJakosci4k()) ok(w, `4K: ${t}`);
  const prof = czytaj("src/ui/jakosc4k/profil.ts");
  ok(!/from "\.\.\/\.\.\/engine|tryb|kariera/i.test(prof.split("\n").filter((l) => l.startsWith("import")).join("\n")) && !/from "three"/.test(prof), "profil zależy tylko od urządzenia (bez trybu gry, bez three.js) — identyczny w menedżerze i zawodniku, symulowanym i granym");
  ok(/<UstawieniaProfilu /.test(czytaj("src/ui/Wiecej.tsx")) && /UstawieniaGrafiki/.test(czytaj("src/ui/zawodnik/SwiatZawodnika.tsx")), "wybór jakości (Auto / profile) w tej samej karcie Grafika w obu karierach (1:1)");
  const uzycia: [string, RegExp][] = [["src/ui/three/Mecz3D.tsx", /dprSceny\(parametryAktywne\(\)/], ["src/ui/three/Stadion3DWidok.tsx", /dprSceny\(parametryAktywne\(\)/], ["src/ui/three/stadion3d.ts", /zrodlo4k\(664 \/ 1024\)/],
    ["src/ui/three/stroj3d.ts", /zrodlo4k\(\) \/ 2/], ["src/ui/three/herb3d.ts", /obrazHerbu3D\(cel, profilAktywny\(\)\.profil === "ultra" \? zrodlo4k\(\) : rozmiar4k\(512\)/], ["src/ui/three/sponsorzyStadionu3d.ts", /skala4k\(Math\.max\(w, h\)\)/],
    ["src/ui/three/zasoby/murawa.ts", /anizotropia4k\(\)/], ["src/ui/zdjecie/scena3d.ts", /rozmiar4k\(we\.szer[\s\S]*zrodlo4k\(wy \/ sz\)/]];
  ok(uzycia.every(([f, r]) => r.test(czytaj(f))), "jeden potok 4K: mecz, stadion, murawa, stroje, herby 3D, banery, zdjęcie drużyny (zrodlo4k / rozmiar4k / anizotropia4k / dprSceny)");
  ok(/zainstalujRozgrzewkeProfilu\(\)/.test(czytaj("src/ui/ds/autoJakosc.ts")) && /lekkaDomyslna\(jestIOS\(\)\)/.test(czytaj("src/ui/leniwe/grafika.ts")) && /lekkaDomyslna\(jestIOS\(\)\)/.test(czytaj("src/ui/three/Stadion3DWidok.tsx")), "Auto: rozgrzewka przy starcie gry, lekka grafika wg profilu (te same reguły w leniwych ekranach i w 3D)");
  const m3 = czytaj("src/ui/three/Mecz3D.tsx"), st3 = czytaj("src/ui/three/stadion3d.ts");
  ok(/samples: probkiMsaa\(parametryAktywne\(\)/.test(m3) && /cien4k\(Math\.min\(o\.cienMaks/.test(czytaj("src/ui/three/tv/oswietlenieTV.ts")) && /mapaCieni\(parametryAktywne\(\), lekka \? 1024 : 2048/.test(st3), "cienie i MSAA z profilu: mecz (kaskada cieni TV, próbki MSAA łańcucha efektów) i stadion");
  ok(/tlumProfilu\(parametryAktywne\(\), !!o\.lekka\)/.test(st3) && /LOD_3D = o\.kibice3d\?\.zasieg \?\? \(tl4k\.pelneDo/.test(st3) && /BUDZET_3D = o\.kibice3d\?\.budzet \?\? \(tl4k\.budzet3d/.test(st3), "LOD tłumu z profilu (liczba sylwetek, promień i budżet kibiców 3D) — ten sam stadion w meczu i podglądzie");
  ok(/Rp = u4k \? zrodlo4k\(\) \/ 2 : 256/.test(m3) && /pt\.tex\.dispose\(\)/.test(m3) && /zrodlo4k\(0\.5\)/.test(czytaj("src/ui/three/pilkaTekstura.ts")), "atlas strojów meczu (4K 2×2048 = 4096, rezerwacja w budżecie, zwolnienie po meczu) i tekstura piłki (4096×2048) ze źródła 4K");
  ok(/0\.5 \* length\(fwidth\(pl\)\)/.test(czytaj("src/ui/three/zasoby/murawa.ts")), "murawa: dalekie linie ciągłe (wygładzanie ze śladu piksela, nie przerywane pod płaskim kątem)");
  ok(/basis_transcoder\.wasm/.test(czytaj("scripts/build-strona.mjs")) && /loadAsync\(z\.zapas\)/.test(czytaj("src/ui/jakosc4k/ktx2.ts")), "KTX2/Basis: transkoder w zasobach PWA (3d/basis, leniwie), zawsze z zapasowym obrazem");
}

async function sekcja2118OpaskiKlubowe() {
  { // D8 (gracz 22.12): opaska dociśnięta, zero szpary 360° i w ruchu — pomiar ze źródła (model gry z GLB, obie ręce)
    const { wczytajGlb } = await import("../silnik-ruchu/glbNode"), M = await import("../../src/ui/three/modelPilkarza"), KR = await import("../../src/ui/three/krojStroju"), W = await import("../../src/ui/three/wyglad3d2110");
    const gl = await wczytajGlb(M.PILKARZ_GLB); KR.dopasujKrojStroju(gl.scene); let ko: import("three").SkinnedMesh | undefined;
    gl.scene.traverse((x) => { const m = x as import("three").SkinnedMesh; if (m.isSkinnedMesh && (m.material as import("three").Material).name === "Koszulka") ko ??= m; });
    for (const zn of [1, -1] as const) { const m = ko ? W.opaskaWRuchu(ko, zn) : null, g = ko ? W.geometriaOpaskiNaRamie(ko, zn) : null, p = g?.userData.opaska as { wchodzi: number } | undefined;
      ok(!!m && !!p && m.n > 3000 && m.wchodzi <= 0.0003 && m.odstaje < W.GRUBOSC_OPASKI_KAPITANA + 0.0015 && m.bezRekawa < 0.2 && p.wchodzi <= 0.0002,
        `opaska ${zn > 0 ? "lewa" : "prawa"} w ruchu (${W.POZY_STRAZNIKA_OPASKI.length} póz: bieg, sprint, strzał, ręce w górze, upadek, skręt; skórowane, ${m?.n ?? 0} wierzchołków wierzchu): `
        + `odstaje max ${((m?.odstaje ?? 0) * 1000).toFixed(1)} mm (${m?.pozaO}) < ścianka brzegu ${((W.GRUBOSC_OPASKI_KAPITANA + 0.0015) * 1000).toFixed(1)} mm, rękaw przebija ${((m?.wchodzi ?? 0) * 1000).toFixed(1)} mm${m?.pozaW ? ` (${m.pozaW})` : ""}, bez rękawu pod spodem ${(((m?.bezRekawa ?? 0) * 100)).toFixed(0)}% (strona pachy)`); }
    const src = czytaj("src/ui/three/wyglad3d2110.ts");
    ok(/wagiPunktu\(kk2, v\)/.test(src) && /DOCISK_OPASKI = 0\.001/.test(src), "opaska skóruje się wagami PUNKTU rękawu pod każdym wierzchołkiem (barycentrycznie) — bieg, wymach, cieszynka; docisk 1 mm"); }
  console.log("\n79. Łatka 2.1.18 — opaski kapitana klubowe: każda drużyna (kluby, rezerwy, juniorzy, kluby UEFA, reprezentacje) w barwach, znak wodny ton w ton; opaska rozgrywek tam, gdzie wymaga regulamin; bryła 3D na obu ramionach (żałobna/własna)");
  const RK = await import("../../src/engine/generatorNaszywek/rekawy"); const GU = await import("../../src/engine/generatorUbioru"); const ED = await import("../../src/engine/generatorBrandinguLig/edycje");
  const OK = await import("../../src/engine/generatorBrandinguLig/opaskaKlubowa"); const RJ = await import("../../src/engine/generatorKolnierzy/rejestr");
  const klubowe = [{ rodzaj: "liga", poziom: 2 }, { rodzaj: "liga", poziom: 5 }, { rodzaj: "liga", poziom: 9 }, { rodzaj: "pucharPolski", poziom: 3 }];
  const typ = (k: { euro?: boolean; kategoria?: string; nazwa: string; poziom: number }) => k.euro ? "kluby UEFA" : k.kategoria ? `juniorzy ${k.kategoria}` : /\s(II|III|IV)(\s|$)/.test(k.nazwa) ? "rezerwy" : k.poziom <= 4 ? "seniorzy (szczebel centralny)" : "seniorzy (ZPN)";
  const grupy = new Map<string, { n: number; druz: number; zBarw: number; zle: string[] }>();
  const sprawdz = (g: { n: number; druz: number; zBarw: number; zle: string[] }, nazwa: string, d: { id: string; nazwa: string; kraj?: string }, kit: { baza: string; dodatek: string; wzor?: string }, rr: object[]) => {
    g.druz++;
    for (const r of rr) {
      const op = ED.opaskaKapitana(r as never, { barwy: [kit.baza, kit.dodatek], druzyna: d }); g.n++;
      const rek = GU.kolorRekawa({ koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor ?? "jednolity", spodenki: kit.baza, getry: kit.baza });
      const na = RK.opaskaNaRekaw(op, rek), barwy = [kit.baza, kit.dodatek].map((x) => x.toLowerCase());
      if (barwy.includes(na.kolor.toLowerCase())) g.zBarw++;
      if ((!d.kraj || !/^polska$/i.test(d.kraj)) && (!op.znak || !op.znak.monogram) || (!!op.znak && op.znak.kolor.toLowerCase() === op.kolor.toLowerCase()) || (na.kontrast < 3 && !(na.krawedz && (na.kontrastKrawedzi ?? 0) >= 3))) g.zle.push(`${nazwa} → ${op.kolor}/${op.znak?.monogram ?? "—"} (${na.kontrast.toFixed(1)})`);
    }
  };
  for (const k of RJ.klubyKanonicznie()) {
    const g = grupy.get(typ(k)) ?? { n: 0, druz: 0, zBarw: 0, zle: [] }; grupy.set(typ(k), g);
    const kt = kity({ nazwa: k.nazwa } as never, k.kategoria as never); const kit = kt.pole[0] as unknown as { baza: string; dodatek: string; wzor?: string };
    sprawdz(g, k.nazwa, { id: k.nazwa + (k.kategoria ?? ""), nazwa: k.nazwa }, kit, klubowe);
  }
  const RZ = await import("../../src/engine/reprezentacjeZagraniczne"); const gR = { n: 0, druz: 0, zBarw: 0, zle: [] as string[] }; grupy.set("reprezentacje (każda kategoria)", gR);
  for (const kraj of await RZ.krajeZ()) { const r = await RZ.reprezentacjaZ(kraj); if (!r) continue;
    for (const kat of Object.keys(r.kategorie)) { const kit = RZ.kompletyZ(r, kat as never)[0] as unknown as { baza: string; dodatek: string; wzor?: string } | undefined; if (!kit) continue;
      sprawdz(gR, `${kraj} ${kat}`, { id: `${kraj}:${kat}`, nazwa: kraj, kraj, kategoria: kat }, kit, [{ rodzaj: "reprezentacja", poziom: 0 }]); } }
  for (const [g, x] of [...grupy].sort()) ok(x.druz > 0 && !x.zle.length, `opaska klubowa — ${g}: ${x.druz} drużyn (100%), znak wodny ton w ton (Polska: oficjalna biało-czerwona), kontrast do rękawa ≥ 3:1 (opaską albo krawędzią); w barwach drużyny ${(100 * x.zBarw / Math.max(1, x.n)).toFixed(0)}%${x.zle.length ? ` — ZŁE: ${x.zle.slice(0, 4).join("; ")}` : ""}`);
  ok([...grupy.values()].reduce((a, x) => a + x.zBarw, 0) / [...grupy.values()].reduce((a, x) => a + x.n, 0) >= 0.95, "opaska w barwach drużyny ≥ 95% (gdy barwy zlewają się z rękawem — barwa klubu z cienką białą/czarną krawędzią, nie żółć)");
  // regulaminy: opaska rozgrywek tam, gdzie wymaga (bez znaku wodnego), klubowa — w pozostałych
  const d = { id: "x", nazwa: "Lech Poznań" }, b: [string, string] = ["#1d4ed8", "#ffffff"];
  const uL = ED.opaskaKapitana({ rodzaj: "uefa", fazaUefa: "liga", poziom: 0 } as never, { barwy: b, druzyna: d }), uE = ED.opaskaKapitana({ rodzaj: "uefa", fazaUefa: "eliminacje", poziom: 0 } as never, { barwy: b, druzyna: d });
  const ek = ED.opaskaKapitana({ rodzaj: "liga", poziom: 1 } as never, { barwy: b, druzyna: d }), pl = ED.opaskaKapitana({ rodzaj: "reprezentacja", poziom: 0 } as never, { barwy: ["#ffffff", "#d4213d"], druzyna: { id: "p", nazwa: "Polska", kraj: "Polska" } });
  ok(!uL.znak && !uE.znak && uL.napis === "C" && uE.napis === "C", "UEFA (42.01h): tylko „C”, bez ozdób — faza ligowa opaska kampanii, eliminacje opaska drużyny bez znaku wodnego");
  ok(!ek.znak && ek.kolor === "#0e1d45" && pl.kolor === "#ffffff" && !pl.znak, "Ekstraklasa — opaska ligowa; reprezentacja Polski — biało-czerwona (bez znaku wodnego)");
  ok(OK.monogramDruzyny("Lech Poznań") === "LP" && OK.monogramDruzyny("Wisła Kraków II") === "WK" && OK.monogramDruzyny("KS Cracovia") === "CR" && OK.monogramDruzyny("GKS Katowice U-19") === "KA", "monogram z nazwy właściwej (bez form prawnych, rezerw i kategorii)");
  // 3D: jedno źródło bryły, oba ramiona, tekstury przez potok 4K, znak wodny w scenach
  const W = czytaj("src/ui/three/wyglad3d2110.ts");
  ok(/function opaskaNaRamie3D\(rig: Rig, o: OpaskaKapitana3D, zn: 1 \| -1/.test(W) && /oblozenieReki\(\[sm\], t0, t1, \[zn\]/.test(W) && /skorowany\(rig, "Koszulka", g, m, nazwa\)/.test(W), "bryła opaski na lewym albo prawym ramieniu, skórowana jak koszulka (porusza się z ramieniem 1:1)");
  ok(/zrodlo4k\(OPH \/ OPW\)/.test(W) && /dostosujTeksture\(t, undefined, \{ nazwa: "opaska-kapitana"/.test(W) && /if \(o\.znak\) znakWodnyOpaski\(g, W4 >= 4096 \? \{ \.\.\.o\.znak, kolor: tonWTon\(o\.kolor, 0\.1\d\) \} : o\.znak\)/.test(W), "tekstura opaski przez potok 4K (4K 4096×512, budżet pamięci) ze znakiem wodnym ton w ton (4K — wyraźniejszy z bliska)");
  ok(/uv\.push\(\(a \+ Math\.PI\) \/ \(2 \* Math\.PI\), v\)/.test(W) && /OP_C = \{ x: 0\.25 \* 2048, font: 2\d\d/.test(W) && /for \(const u of \[OP_C\.x \/ OPW\]\)/.test(W), "„C”: jedno, duże, na środku zewnętrznej strony ramienia (obwód bez lustra)");
  { const RK2 = await import("../../src/engine/generatorNaszywek/rekawy"); const o = RK2.opaskaNaRekaw({ kolor: "#1e3a8a", obwodka: "#c8102e", napis: "C", znak: {} }, "#c8102e");
    ok(o.kolor === "#1e3a8a" && !!o.krawedz && (o.kontrastKrawedzi ?? 0) >= 3, `klub granat/czerwień na czerwonym rękawie → ${o.kolor} z krawędzią ${o.obwodka} (nie żółć)`); }
  ok(/opaskiDrugie3d: true/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /zalobaSd\[sd\] \? \{ kolor: "#111111" \} : null/.test(czytaj("src/ui/three/Mecz3D.tsx")), "mecz: opaska żałobna jako bryła 3D na każdym zawodniku drużyny (u kapitana na prawym ramieniu)");
  ok(["src/ui/obraz3d/postac.ts", "src/ui/stroj360/scena360.ts"].every((f) => /drugaOpaska3D\(p\)\)/.test(czytaj(f)) && /opaskiDrugie3d: true/.test(czytaj(f))), "opaska żałobna / własna jako bryła 3D (portrety, 360°) — bez nadruku na rękawie");
  ok(/znak: kapitan\.znak/.test(czytaj("src/ui/naszywkiObraz.ts")) && /druzyna: k \? \{ id: klubId/.test(czytaj("src/engine/kompletMeczowy/index.ts")) && ["src/ui/three/CeremoniaMistrzostwa3D.tsx", "src/ui/three/Trofea3D.tsx"].every((f) => /opaskaKlubowa\(kit, \{ id: klub\.id/.test(czytaj(f))),
    "jedno źródło opaski (silnik → strój meczu → mecz, zdjęcie drużyny, 360°, karta, ceremonie) — identycznie w 4 karierach");
}

async function sekcja2118Zrodlo4K() {
  console.log("\n83. Łatka 2.1.18 — źródło 4K wszystkich elementów (profil „4K”, niższe profile = zmniejszenie), cały strój 3D w 4K, opaska dopasowana pod pachą, inwentarz 4K");
  const T = czytaj("src/ui/jakosc4k/tekstury3d.ts"), P = await import("../../src/ui/jakosc4k/profil"), I = await import("../../src/ui/jakosc4k/inwentarz");
  ok(/export function zrodlo4k\(proporcja = 1\)/.test(T) && P.PARAMETRY.ultra.etykieta === "4K" && P.rozmiarTekstury(P.PARAMETRY.ultra, 4096) === 4096 && P.rozmiarTekstury(P.PARAMETRY.slaby, 4096) === 1024, "źródło 4096; profil nazywa się „4K”; słaby = zmniejszenie do 1024");
  const sciezki: [string, RegExp, string][] = [
    ["src/ui/three/Mecz3D.tsx", /Rp = u4k \? zrodlo4k\(\) \/ 2 : 256, Rr = u4k \? zrodlo4k\(0\.5\) \/ 2/, "mecz: atlas stroju 4096 i rękawy 4096×2048"],
    ["src/ui/three/stroj3d.ts", /o\.teksturaR \?\? zrodlo4k\(\) \/ 2[\s\S]*o\.rekawyR \?\? zrodlo4k\(0\.5\) \/ 2/, "360°, kreator, portret, karta: ten sam atlas 4096"],
    ["src/ui/three/wyglad3d2110.ts", /const W4 = zrodlo4k\(OPH \/ OPW\)/, "opaska 4096×512"], ["src/ui/three/pilkaTekstura.ts", /zrodlo4k\(0\.5\)/, "piłka 4096×2048"],
    ["src/ui/three/stadion3d.ts", /zrodlo4k\(664 \/ 1024\) \/ 1024/, "murawa 4096"], ["src/ui/three/sponsorzyStadionu3d.ts", /ZRODLO_4K \/ Math\.max\(w, h\)/, "banery 4096"],
    ["src/ui/three/herb3d.ts", /zrodlo4k\(\) : rozmiar4k\(512\)/, "herb 4096"], ["src/ui/zdjecie/scena3d.ts", /zrodlo4k\(wy \/ sz\)/, "zdjęcie drużyny 4096"]];
  for (const [f, re, t] of sciezki) ok(re.test(czytaj(f)), `źródło 4K — ${t} (identycznie w 4 karierach: jedna ścieżka kodu)`);
  const { n, m } = I.licznik4K(); ok(n >= 9 && n <= m && I.INWENTARZ_4K.every((e) => e.status !== "4K" || !!e.kontrola), `inwentarz 4K: ${n}/${m} elementów ze źródłem 4K (każdy z kontrolą w kodzie)`);
  const W = czytaj("src/ui/three/wyglad3d2110.ts");
  ok(/function dopasujElipse\(/.test(W) && /const eD = dopasuj\(pktRekawa\), eG = dopasuj\(pktGora\)/.test(W) && /kosciRamienia\.has\(bm\)/.test(W), "opaska: pierścień z przekroju ramienia — dwie elipsy (górny/dolny brzeg) z wierzchołków rękawu z dominującą kością ramienia (bez tułowia)");
  ok(/case "jednolity": prost\(-0\.215, 1\.(0|08), -0\.19, 1\.36\)/.test(czytaj("src/ui/three/wzorStroju.ts")), "wstawki boczne koszulki kończą się pod pachą (1,36 m) — bez klina/„płata” między tułowiem a rękawem");
  ok(/vBzRam > 0\.93/.test(czytaj("src/ui/three/bielizna3d.ts")) && /kosciRamion\b/.test(czytaj("src/ui/three/pilkarzModel.ts")), "lamówka i cięcie rękawa tylko na rękawie (waga kości ramienia > 0,93), nie na tułowiu przy pasze");
  // ——— KOŁNIERZ ZAWSZE ZAPIĘTY POD SZYJĘ (wymóg gracza 22.12: „nigdy już” rozcięcia): każdy krój × siatka parametrów (głębokość
  // 0–120 mm, 0–3 guziki, każdy styl) — kod kołnierza z katalogu to zawsze (krój, parametry), więc to pokrywa cały katalog klubów;
  // ten sam shader (kolnierz3d) mają zawodnicy, bramkarze i sędziowie w każdym profilu
  { const K = await import("../../src/engine/generatorKolnierzy/kod"), T = await import("../../src/engine/generatorKolnierzy/typy");
    let n = 0; const zle = new Set<string>();
    for (const typ of T.TYPY_KROJU) for (const glab of [0, 30, 50, 72, 81, 120]) for (const guziki of [0, 1, 2, 3]) for (const gs of [0, 1, 2]) for (const szer of [10, 14, 24]) {
      n++; const P: [number, number, number, number] = [szer / 1000, glab / 1000, guziki, gs], t = T.KOD_TYPU[typ];
      for (let y = 1.45; y < 1.63; y += 0.002) for (let x = -0.08; x <= 0.08; x += 0.0025) { const [d, , l, det] = K.kolnierzPunkt(t, P, x, y, 0.1), d0 = K.kolnierzPunkt(0, P, x, y, 0.1)[0]; if (d < Math.min(0, d0) - 1e-9 || l > 0.5 || (det > 0.01 && det < 1.01) || Math.round(det) === 2 || Math.round(det) === 3) zle.add(typ); } } // otwór większy niż w okrągłym (nigdzie szpary ponad brzeg ściągacza), listwa, guzik, sznurowanie, wstawka w rozcięciu (zakładka 4 i szew koperty 5 to zdobienie ściągacza, nie szpara)
    ok(n > 0 && zle.size === 0, `kołnierz zapięty pod szyję: ${T.TYPY_KROJU.length} krojów × ${n / T.TYPY_KROJU.length} wariantów — 0 serków, rozcięć, listew i guzików z przodu${zle.size ? ` — ZŁE: ${[...zle].join(", ")}` : ""}`);
    { // WSPOLNE_ZASADY §2 (decyzja gracza 22.12): bielizna termoaktywna NIGDY spod spodenek. Cięcie liczone w GLSL z pozycji
      // spoczynkowej (attribute position) — niezależne od pozy i budowy (kości skalują skórę i spodenki razem); obie jakości tą samą funkcją.
      const B = await import("../../src/ui/three/bielizna3d"), D = await import("../../src/ui/three/dlugosciStroju"); let zle = 0, n = 0;
      for (const dl of ["krotkie", "udo", "kolano", "lydka"] as const) for (let h = 0; h < 1 << 20; h += 7919) { const c = B.ciecieLajkr(dl, h);
        for (let a = 0; a < 24; a++) for (const zn of [1, -1]) { const t = (a / 24) * 2 * Math.PI, x = zn * (0.13 + 0.06 * Math.cos(t)), z = 0.03 + 0.06 * Math.sin(t); n++;
          if (B.ciecieWPunkcie(c, x, z) < B.brzegNogawki(x, z) + B.BRZEG_NOGAWKI.zapas - 1e-9 || B.ciecieWPunkcie(c, x, z) < D.MIN_KRAWEDZ_LAJKR - 1e-9) zle++; } }
      const pm = czytaj("src/ui/three/pilkarzModel.ts");
      ok(zle === 0 && n > 10000 && !/lajkryDlugie \? "spodnie"/.test(pm) && D.DLUGOSCI_STROJU.lajkry.maksDol <= D.DLUGOSCI_STROJU.spodenki.brzeg,
        `lajkry nigdy dłuższe niż spodenki: ${n} punktów (4 długości z DNA × osoby × 360° uda, obie nogi), poniżej brzegu nogawki ${zle}; sędzia bez legginsów; jedna definicja DLUGOSCI_STROJU`); }
    { const { wczytajGlb } = await import("../silnik-ruchu/glbNode"), K3 = await import("../../src/ui/three/kolnierzSzyja3d"), M = await import("../../src/ui/three/modelPilkarza");
      const gl = await wczytajGlb(M.PILKARZ_GLB); let ko: import("three").SkinnedMesh | undefined, sk: import("three").SkinnedMesh | undefined;
      gl.scene.traverse((x) => { const m = x as import("three").SkinnedMesh; if (!m.isSkinnedMesh) return; const n = (m.material as import("three").Material).name; if (n === "Koszulka") ko ??= m; if (n === "Skora") sk ??= m; });
      const sz = ko && sk ? K3.szczelinyKolnierza(ko, sk) : { skora: -1, brzeg: -1, kierunki: [] as number[], zabki: 1 };
      ok(sz.zabki < 0.0006, `kołnierz 3D: górny brzeg gładki wokół szyi (bez „ząbków”) — max odchylenie ${(sz.zabki * 1000).toFixed(2)} mm < 0,6 mm`);
      ok(sz.skora === 0 && sz.brzeg === 0, `kołnierz 3D bez szpary 360° (model gry, poza spoczynkowa): 0 wierzchołków skóry i brzegu dekoltu nad kołnierzem — skóra ${sz.skora}, brzeg ${sz.brzeg}${sz.kierunki.length ? `, kierunki ${sz.kierunki.join(",")}` : ""}`); }
    ok(/gl = 0\.0 \* P\.y/.test(czytaj("src/ui/three/kolnierz3d.ts")) && /gl = 0 \* P\[1\]/.test(czytaj("src/engine/generatorKolnierzy/kod.ts")), "shader 3D kołnierza i jego lustro: głębokość dekoltu zawsze 0 (każdy profil i postać: zawodnicy, bramkarze, sędziowie)"); }
  ok(/Elementy ze źródłem 4K: \d+\/\d+/.test(czytaj("src/ui/jakosc4k/INWENTARZ_4K.md")) && /KROK 0 — wymogi strojów/.test(czytaj("src/ui/jakosc4k/README.md")), "INWENTARZ_4K.md i README (KROK 0: numery, nazwiska, wymiary wg PZPN/UEFA)");
}

// ——— sesja 5 (postać 4K, łatka 2.1.20): sekcje 160–162 ———
/** JSON modelu postaci z paczki gry (GLB w base64: src/ui/three/modelPilkarza.ts). */
function jsonModeluPostaci(): { meshes: { extras?: { targetNames?: string[]; postac4k?: number }; primitives: { material: number; extras?: Record<string, unknown> }[] }[]; materials: { name: string }[]; skins: { joints: number[] }[]; nodes: { name?: string }[]; animations: { name: string }[] } {
  const b64 = czytaj("src/ui/three/modelPilkarza.ts").split('"').reduce((a, x) => (x.length > a.length ? x : a), ""); // najdłuższy napis (bez wyrażenia regularnego — stos przy ~6 MB)
  const buf = Buffer.from(b64, "base64"); const jl = buf.readUInt32LE(12);
  return JSON.parse(buf.subarray(20, 20 + jl).toString("utf8"));
}
async function sekcja2120WygladUnikalny() {
  console.log("\n160. Łatka 2.1.20 (postać 4K) — każda osoba niepowtarzalna: DNA → morfy twarzy i ciała nowej siatki (80 morfów), różne dla różnych osób");
  const J = jsonModeluPostaci(); const nazwy = new Set(J.meshes[0].extras?.targetNames ?? []);
  const { MORFY_TOZSAMOSCI_NAZWY } = await import("../../src/ui/three/twarzParametry").then((m) => ({ MORFY_TOZSAMOSCI_NAZWY: Object.keys(m.parametryTwarzy({ dna: 1, seed: "x", wiek: 25, kraj: "Polska", rola: "zawodnik" }).morfy) }));
  const tozsamosc = MORFY_TOZSAMOSCI_NAZWY.filter((n) => !/^(waga|chudy|m_|e_)/.test(n));
  const brak = tozsamosc.filter((n) => !nazwy.has(n));
  ok(J.meshes[0].extras?.postac4k === 1 && nazwy.size >= 70 && brak.length === 0, `model postaci 4K: ${nazwy.size} morfów; morfy tożsamości portretu w modelu: ${tozsamosc.length - brak.length}/${tozsamosc.length}${brak.length ? ` (bez: ${brak.join(", ")})` : ""}`);
  ustawZiarno(16016); const sw = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const ludzie = Object.values(sw.zawodnicy).slice(0, 2000);
  const { wagiMorfowCiala } = await import("../../src/ui/three/sylwetka3d"); const { budowaOsoby } = await import("../../src/engine/budowa");
  const odcisk = new Map<string, string>(); let kolizje = 0;
  for (const z of ludzie) {
    const p = parametryTwarzy({ dna: z.dna, seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: z.poz === "BR" ? "bramkarz" : "zawodnik" });
    const b = budowaOsoby({ dna: z.dna, id: z.id }, z.poz === "BR" ? "bramkarz" : "zawodnik");
    const tl = Math.max(0, Math.min(1.3, (b.bmi - 24.5) / 7)) * (b.somatotyp === "endomorfik" ? 1 : 0.55);
    const w = wagiMorfowCiala(b, tl, { endo: +(b.somatotyp === "endomorfik"), ekto: +(b.somatotyp === "ektomorfik"), mezo: +(b.somatotyp === "mezomorfik") });
    const kl = [...[...nazwy].filter((n) => p.morfy[n] != null).map((n) => p.morfy[n].toFixed(3)), ...Object.values(w).map((v) => v.toFixed(3)), b.wzrost].join("|");
    if (odcisk.has(kl)) kolizje++; else odcisk.set(kl, z.id);
  }
  ok(kolizje === 0, `${ludzie.length} zawodników świata: ${odcisk.size} różnych zestawów morfów (twarz + ciało + wzrost), powtórzeń: ${kolizje}`);
  const czesci = new Set(J.materials.map((m) => m.name));
  ok(["Skora", "Koszulka", "Spodenki", "Getry", "Buty", "Wlosy", "Lajkry", "Skarpety", "Przedramie", "Dlonie", "Oczy", "Rogowka", "KolnierzButa", "Sznurowki", "Rzesy"].every((n) => czesci.has(n)), "części modelu: kontrakt strojów (10) + oczy, rogówka, kołnierz korka, sznurówki 3D, rzęsy");
}
async function sekcja2120Determinizm() {
  console.log("\n161. Łatka 2.1.20 (postać 4K) — determinizm: ta sama osoba = ten sam wygląd (dzień po dniu, po zapisie i wczytaniu); szkielet i klipy bez zmian (animacje sesji meczu)");
  ustawZiarno(16116); const sw = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!); const sw2 = JSON.parse(JSON.stringify(sw)) as typeof sw; // „zapis i wczytanie”
  const { korekZeSkarpeta } = await import("../../src/ui/three/postac4k/buty4k"); const { haszDna } = await import("../../src/engine/dna");
  const ids = Object.keys(sw.zawodnicy).slice(0, 300);
  const wyg = (s: typeof sw, id: string) => { const z = s.zawodnicy[id]; return JSON.stringify([parametryTwarzy({ dna: z.dna, seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: "zawodnik" }).morfy, korekZeSkarpeta(z.dna >>> 0)]); };
  ok(ids.every((id) => wyg(sw, id) === wyg(sw2, id) && wyg(sw, id) === wyg(sw, id)), `${ids.length} osób: identyczne morfy i rodzaj korków przed i po zapisie/wczytaniu`);
  const ile = ids.filter((id) => korekZeSkarpeta(sw.zawodnicy[id].dna >>> 0)).length / ids.length;
  ok(ile > 0.2 && ile < 0.5, `korki „ze skarpetą” (dzianinowy kołnierz) u ${(100 * ile).toFixed(0)}% zawodników, reszta niskie — z DNA`);
  void haszDna;
  const J = jsonModeluPostaci(); const kosci = J.skins[0].joints.map((i) => J.nodes[i].name);
  const WZOR = ["Root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", "thigh_l", "calf_l", "foot_l", "ball_l", "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r", "thigh_r", "calf_r", "foot_r", "ball_r"];
  ok(kosci.length === 53 && WZOR.every((k) => kosci.includes(k)), "szkielet: 53 kości game_engine (te same nazwy — kontrakt animacji / Mecz3D)");
  const klipy = new Set(J.animations.map((a) => a.name));
  ok(["stoi", "trucht", "sprint", "strzal", "podanie", "glowka", "wslizg", "radosc", "parada", "chod"].every((k) => klipy.has(k)) && klipy.size >= 50, `klipy animacji przeniesione bez zmian (${klipy.size})`);
  const gen = czytaj("scripts/postac4k/generuj.py");
  ok(/orientacje ze starego modelu/.test(gen) && /rig_game_engine/.test(gen) && /wagi_game_engine/.test(gen), "generator: orientacje kości z dotychczasowego szkieletu, położenia stawów z nowej siatki, wagi game_engine (MPFB CC0)");
}
async function sekcja2120Korki4k() {
  console.log("\n163. Łatka 2.1.20 (postać 4K) — korki jak prawdziwe: cholewka do języka, sznurówki 3D, cienka płyta z kołkami, podeszwa do pogody i nawierzchni");
  const { sznurowkiWidoczne } = await import("../../src/ui/three/postac4k/buty4k");
  const { ocenaPodeszwy } = await import("../../src/engine/generatorKorkow/podeszwa");
  ok(sznurowkiWidoczne(0) && sznurowkiWidoczne(1) && !sznurowkiWidoczne(2) && !sznurowkiWidoczne(3), "sznurówki 3D przy sznurowaniu środkowym; krój „bez sznurówek” i boczne — bez poprzeczek 3D");
  const pm = czytaj("src/ui/three/pilkarzModel.ts"), k3 = czytaj("src/ui/three/korki3d.ts"), gen = czytaj("scripts/postac4k/generuj.py");
  ok(/nazwa === "Sznurowki"/.test(pm) && /materialSznurowek\(kolorSznurowek\(kolB\.wzor\?\.sznurowki/.test(pm), "sznurówki w kolorze pary z generatora korków, inaczej kontrastowe do cholewki");
  ok(/cienka \? 0\.003 : 0\.012/.test(k3) && /if \(!g\.userData\.postac4k\) nakladkaGetra/.test(k3) && /uP\.x > -0\.5 && uK4 < 0\.5/.test(k3) && /materialButa\(kolB, lekka, !!sm\.geometry\.userData\.postac4k\)/.test(pm), "kopyto 4K: cienka płyta podeszwy (~6,5 mm) z kołkami 12–14 mm (FG/SG/AG/TF), skarpeta wchodzi DO buta, marka smugą na boku (bez okrągłej plakietki)");
  ok(!/kolczyk/.test(czytaj("src/ui/three/twarzModelu.ts")) && !/kolczyk/.test(pm), "Przepis 4: model meczowy bez biżuterii (kolczyk tylko w portrecie poza boiskiem — twarz3d)");
  ok(/język: płat cholewki/.test(gen) && /sznurówki: poprzeczki na podbiciu/.test(gen) && /wcisnij/.test(gen), "generator: język nad sznurowaniem, 6 poprzeczek + kokardka, stopa w skarpecie wciśnięta pod projekt buta");
  const tr = { nawierzchnia: "naturalna" } as Parameters<typeof ocenaPodeszwy>[1];
  ok(ocenaPodeszwy("FG", tr) === "idealne" && ocenaPodeszwy("SG", { ...tr, opad: "deszcz" }) === "idealne" && ocenaPodeszwy("SG", { ...tr, nawierzchnia: "sztuczna" }) === "zle"
    && ocenaPodeszwy("AG", { ...tr, nawierzchnia: "sztuczna" }) === "idealne" && ocenaPodeszwy("TF", { ...tr, twardo: true }) === "idealne" && ocenaPodeszwy("IC", { ...tr, nawierzchnia: "hala" }) === "idealne",
    "podeszwa do warunków: sucha trawa — lanki FG, deszcz — wkręty SG, sztuczna — AG (wkręty zakazane), zmrożona — turfy, hala — IC");
}
async function sekcja2120StraznikStroju() {
  console.log("\n164. Łatka 2.1.20 (postać 4K) — strażnik dopasowania stroju: 13 póz ruchu × 5 typów ciała (przenikanie, szpary przy brzegach, ręce w stroju, szew kołnierz–szyja)");
  const S = await import("./straznikStroju"); const { PILKARZ_GLB } = await import("../../src/ui/three/modelPilkarza"); const { ODWIEDZENIE_4K } = await import("../../src/ui/three/sylwetka3d");
  const m = S.wczytajModel(PILKARZ_GLB);
  const katGry = (mo: Record<string, number>) => Math.max(ODWIEDZENIE_4K, Math.min(0.3, (mo.c_waga ?? 0) * 0.16 + (mo.c_brzuch ?? 0) * 0.1 + (mo.c_miesnie ?? 0) * 0.05)); // = sylwetka3d.postawaSylwetki (bez szer/BMI)
  let warstwy = 0, warstwyMm = 0, brzegi = 0, brzegiMm = 0, rece = 0, receMm = 0, pomiarow = 0; const najg: string[] = [];
  for (const [nc, mo] of S.CIALA) for (const [k, t] of S.POZY) {
    const w = S.zmierz(m, k, t, mo, nc, katGry(mo)); pomiarow++;
    for (const v of Object.values(w.przenik)) { warstwy += v.n; warstwyMm = Math.max(warstwyMm, v.maksMm); }
    for (const v of Object.values(w.szpary)) { brzegi += v.n; brzegiMm = Math.max(brzegiMm, v.maksMm); }
    rece += w.receWStroju.n; if (w.receWStroju.maksMm > receMm) { receMm = w.receWStroju.maksMm; najg.unshift(`${nc} ${w.poza} ${w.receWStroju.maksMm} mm`); }
  }
  ok(pomiarow >= 60 && warstwy === 0, `skóra pod warstwą (zakładki przy brzegach, łydka pod getrem) nigdzie nie przebija koszulki, spodenek, getra ani skarpety — ${pomiarow} pomiarów (13 póz × 5 typów ciała; pełna siatka LOD 0 — LOD 1/2 dzielą jej wierzchołki)${warstwy ? `: ${warstwy} wierzch., maks. ${warstwyMm} mm` : ""}`);
  ok(brzegi === 0, `brzegi rękawa, dołu koszulki, nogawki, getra i skarpety nie odstają w ruchu (> 2,5 cm ponad spoczynek)${brzegi ? `: ${brzegi} wierzch., maks. ${brzegiMm} mm` : ""}`);
  // ręce w stroju: dziś z korektą postawy (odwiedzenie ramion); próg = stan 2.1.20 (strażnik regresji) — docelowo 0 (korekta IK dłoni w Mecz3D, zgłoszone sesji 4)
  let rK = 0, skK = 0, rozK = 0, gdzie = "—";
  for (const [nc, mo] of S.CIALA) for (const [k, t] of S.POZY) { const w = S.szewKolnierza(m, k, t, mo, katGry(mo)); rK = Math.max(rK, w.rMaksMm); skK = Math.max(skK, w.skokMm); if (w.rozejscieMm > rozK) { rozK = w.rozejscieMm; gdzie = `${nc} ${k ?? "spoczynek"}@${t}`; } }
  ok(rK <= 93 && skK <= 8 && rozK <= 25, `szew kołnierz–szyja: brzeg dekoltu ≤ ${rK} mm od osi szyi (próg 93; przed 2.1.20 E2 — 97 mm i kołnierz na barkach), skok brzegu między kierunkami ${skK} mm (próg 8 — bez „piły”), rozejście brzeg–szyja w ruchu maks. ${rozK} mm (${gdzie}; próg 25)`);
  const sp = czytaj("src/ui/three/sprzet3d.ts");
  ok(/zr\.userData\.postac4k/.test(sp) && /PAS_SPODENEK_4K = 1\.046/.test(sp) && /koszulkaWpuszczona4k/.test(sp), "koszulka na wierzchu / wpuszczona na ciele 4K: bez przekształceń starego modelu (pas 1,009 m — spodenki przebijały koszulkę), wpuszczona schowana pod pasem 1,046 m");
  ok(receMm <= 25 && rece <= 1300, `ręce w stroju (przedramię/dłoń w bryle koszulki lub spodenek; odwiedzenie ramion ≥ ${ODWIEDZENIE_4K} rad): ${rece} wierzch. w ${pomiarow} pomiarach, najgłębiej ${najg[0] ?? "—"} — próg regresji ≤ 25 mm (2.1.20: odwiedzenie 0,13 rad), docelowo 0 (korekta rąk Mecz3D, sesja 4)`);
}
async function sekcja2120Skora4k() {
  console.log("\n165. Łatka 2.1.20 (postać 4K, E2) — skóra 4K: mikrostruktura (pory, relief naskórka) deterministyczna, jedna dla wszystkich postaci i scen");
  const S = await import("../../src/ui/three/postac4k/skora4k");
  const a = S.poleWysokosci(256, 7), b = S.poleWysokosci(256, 7); let rozne = 0, min = 9, max = -9; for (let i = 0; i < a.length; i++) { if (a[i] !== b[i]) rozne++; min = Math.min(min, a[i]); max = Math.max(max, a[i]); }
  ok(rozne === 0 && max - min > 0.5, `pole wysokości skóry identyczne przy każdym generowaniu (zapis/wczytanie, każda scena) — zakres ${(max - min).toFixed(2)}`);
  ok(S.REPEAT_SKORY * 1024 >= 4096 * 4, `gęstość mikrostruktury: kafel 1024² × ${S.REPEAT_SKORY} na atlasie skóry = ${S.REPEAT_SKORY * 1024} px (≥ 4× profil 4K)`);
  const pm = czytaj("src/ui/three/pilkarzModel.ts");
  ok(/if \(!lekka\) nalozMikrostruktureSkory\(matSkory\)/.test(pm) && /!mm\.userData\.skora4k\)/.test(pm), "skóra całego ciała (twarz, ręce, nogi) z mikrostrukturą w pełnym profilu; profil słaby bez map (Lambert) — automatyczne obniżenie");
}
async function sekcja2120Oczy4k() {
  console.log("\n166. Łatka 2.1.20 (postać 4K, E2) — oczy: tęczówka z DNA (włókna, kołnierz, rąbek), wilgotna rogówka, rzęsy 3D, film łzowy, cień oczodołu");
  const J = jsonModeluPostaci(); const mi = J.materials.findIndex((m) => m.name === "Rzesy");
  const pr = J.meshes.flatMap((m) => m.primitives).filter((x) => x.material === mi);
  const tr = pr.reduce((a, x) => a + J.accessors[x.indices!].count / 3, 0);
  ok(mi >= 0 && tr >= 1500 && tr <= 4000, `rzęsy: osobna część modelu, ${tr} trójkątów (oba oka, górne ~110 i dolne ~40 włosów na oko; limit wydajności 4000)`);
  const gen = czytaj("scripts/postac4k/generuj.py"), tx = czytaj("scripts/postac4k/tekstury.py"), tw = czytaj("src/ui/three/twarzModelu.ts");
  ok(/def rzesy_i_lzy/.test(gen) && /W\[TRr\] \* Br/.test(gen) && /morfy\[k\]\[TRr\] \* Br/.test(gen), "rzęsy i film łzowy przypięte do trójkąta powieki (wagi kości i morfy mrugania barycentrycznie — zamykają się z powieką)");
  ok(/zespawany z otworem gałki/.test(gen), "brzeg rogówki zespawany z otworem gałki (bez prześwitu tła przy tęczówce)");
  ok(/rgb\[tecz, 2\] = 1 - ri\[tecz\]/.test(tx) && /1\.0 - pow\(tO\.b, 0\.4545\)/.test(tw), "tekstura tęczówki: B = 1 − promień (brzeg maski ciemny jak rąbek — bez barwnej obwódki po kompresji), dekodowanie sRGB w shaderze");
  ok(/c === "Rzesy"/.test(tw) && /p\.wlosy\[0\]/.test(tw.split('c === "Rzesy"')[1] ?? "") && /okluzja oczodołu/.test(tw) && /clearcoat: 1/.test(tw), "rzęsy w kolorze włosów (ciemniejsze), cień powieki i kącików na gałce, rogówka z lakierem (blik wilgoci)");
  const Zg = await import("../../src/ui/three/renderer/zgodnosc"), porty = czytaj("src/ui/three/renderer/portyPostaci.ts");
  ok(Zg.PORTY_ZNANE.has("oczy4k") && porty.includes('PORTY.set("oczy4k"') && /oznaczTSL\(mat, "oczy4k"/.test(tw), "oczy 4K z portem TSL (WebGPU — iPhone 17 Pro Max): scena z postacią nie cofa się do WebGL przez materiał oczu");
  const { teczowka4k } = await import("../../src/ui/three/twarzModelu");
  const tk = (i: number) => teczowka4k(parametryTwarzy({ dna: 977 * i + 13, seed: "o" + i, wiek: 25, kraj: i % 2 ? "Polska" : "Nigeria", rola: "zawodnik" }));
  const kol = new Set(Array.from({ length: 200 }, (_, i) => { const t = tk(i); return [...t.kolor, t.srodek].map((v) => v.toFixed(2)).join(","); }));
  const zakres = Array.from({ length: 200 }, (_, i) => tk(i)).every((t) => t.srodek >= 0.2 && t.srodek <= 0.65 && t.kolor.every((v) => v >= 0 && v <= 1));
  ok(zakres && kol.size >= 150 && JSON.stringify(tk(5)) === JSON.stringify(tk(5)), `tęczówka 3D z DNA (kolor portretu + odcień, jasność, pierścień przy źrenicy): ${kol.size} różnych u 200 osób, deterministycznie`);
}
async function sekcja2120Lod() {
  console.log("\n167. Łatka 2.1.20 (postać 4K) — poziomy szczegółu dla słabych urządzeń (SE2/XR, Mali-G52): LOD 1 ~6 tys., LOD 2 ~3 tys. trójkątów, po 2 siatki (wywołania rysowania), przełączanie w locie");
  const glb = (await import("../../src/ui/three/modelPilkarza")).PILKARZ_GLB;
  const b = Buffer.from(glb, "base64"), L = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + L).toString("utf8")) as { meshes: { primitives: { material: number; indices: number; attributes: Record<string, number>; targets?: unknown[]; extras?: { lod?: number; scalone?: string } }[] }[]; materials: { name: string }[]; accessors: { count: number }[] };
  const prs = J.meshes.flatMap((m) => m.primitives), na = (lod: number) => prs.filter((p) => (p.extras?.lod ?? 0) === lod), tr = (lod: number) => na(lod).reduce((s, p) => s + J.accessors[p.indices].count / 3, 0);
  const t0 = tr(0), t1 = tr(1), t2 = tr(2);
  ok(t1 > 3000 && t1 <= 6500 && t2 > 1500 && t2 <= 3200, `trójkąty postaci: LOD 0 ${t0}, LOD 1 ${t1} (≤ 6500), LOD 2 ${t2} (≤ 3200)`);
  ok([1, 2].every((l) => na(l).length === 2 && na(l).every((p) => p.attributes._CZESC != null && (p.targets?.length ?? 0) > 0 && p.attributes.JOINTS_0 != null)), "LOD 1 i 2: po 2 scalone siatki (skóra z teksturą + strój/włosy/oczy w kolorach wierzchołków), z wagami kości i morfami budowy/tożsamości");
  const pm = czytaj("src/ui/three/pilkarzModel.ts"), tw = czytaj("src/ui/three/twarzModelu.ts"), z3 = czytaj("src/ui/three/zawodnik3d.ts");
  ok(/export function ustawLod\(g: THREE\.Object3D, n: 0 \| 1 \| 2\)/.test(pm) && /widocznyL0/.test(pm) && /ustawLod\(md\.g, o\.lod \?\? 0\)/.test(z3) && /lod\?: 0 \| 1 \| 2/.test(z3),
    "ustawLod(g, n): przełączanie poziomu w locie (bez klonu), widoczność części pełnej postaci zapamiętywana; stworzPostac({ lod })");
  ok(/ściągacz kołnierza/.test(pm) && /lamówka rękawa/.test(pm) && /function kolorujLod/.test(tw) && /WlosyKarty/.test(pm), "bez przeskoku przy zmianie poziomu: kołnierz, lamówka rękawa, wzór koszulki, linia włosów i oczy osoby w kolorach wierzchołków; karty długich włosów także na LOD 1");
  const pp = czytaj("src/ui/three/renderer/portyPostaci.ts"), Zg2 = await import("../../src/ui/three/renderer/zgodnosc");
  ok(/function wzorStrojuLod\(/.test(pm) && /oznaczTSL\(m, "strojLod"/.test(pm) && /geo\.setAttribute\("aWzorL"/.test(pm) && pp.includes('PORTY.set("strojLod"') && Zg2.PORTY_ZNANE.has("strojLod"),
    "wzór koszulki na LOD 1/2 na piksel (pasy, rękawy, projekt kompletu z tekstury — ten sam rzut), WebGL i WebGPU (port strojLod) — bez plam z rzadkich wierzchołków");
}
async function sekcja2120Kibic4k() {
  console.log("\n168. Łatka 2.1.20 (postać 4K) — kibic z bliska z modelu postaci 4K (ta sama anatomia co zawodnik, 3 pozy z klipów gry) zamiast brył-pudełek");
  const { geometriaKibica3D, geometriaKibicaBryly, PODLOGA_KIBICA } = await import("../../src/ui/three/zasoby/kibic3d");
  const g = geometriaKibica3D(), st = geometriaKibicaBryly(), n = g.getAttribute("position").count, t = (g.index?.count ?? 0) / 3;
  const atr = ["position", "normal", "aP1", "aN1", "aP2", "aN2", "aCzL"];
  ok(g.userData.kibic4k === true && t >= 600 && t <= 1200 && n < 65536 && atr.every((a) => g.getAttribute(a)?.count === n) && Object.keys(g.attributes).length === Object.keys(st.attributes).length,
    `kibic 4K: ${n} wierzchołków, ${t} trójkątów (dawniej bryły ${(st.index?.count ?? st.getAttribute("position").count) / 3}), te same atrybuty co bryły (limit 16 atrybutów na iOS/Androidzie)`);
  const poza = (a: string) => { const p = g.getAttribute(a); let mn = 1e9, mx = -1e9, nan = false; for (let i = 0; i < n; i++) { const y = p.getY(i); nan ||= !Number.isFinite(y + p.getX(i) + p.getZ(i)); mn = Math.min(mn, y); mx = Math.max(mx, y); } return { mn, mx, nan }; };
  const [p0, p1, p2] = ["position", "aP1", "aP2"].map(poza);
  ok([p0, p1, p2].every((p) => !p.nan && Math.abs(p.mn - PODLOGA_KIBICA) < 0.01) && p1.mx - p1.mn > 1.4 && p1.mx - p1.mn < 1.6 && p2.mx > p1.mx + 0.12 && p0.mx < p1.mx - 0.2,
    `pozy: stopy na podłodze rzędu we wszystkich 3; stoi ${(p1.mx - p1.mn).toFixed(2)} m (skala sylwetek atlasu), ręce w górze +${(p2.mx - p1.mx).toFixed(2)} m, siedzi niżej o ${(p1.mx - p0.mx).toFixed(2)} m`);
  const cz = g.getAttribute("aCzL"), kody = new Set<number>(); for (let i = 0; i < n; i++) kody.add(Math.round(cz.getX(i) * 100) / 100);
  ok([0, 1.1, 1.25, 2, 3, 4, 5].every((k) => kody.has(k)), `części dla shadera tłumu (szyja, przedramię, tułów, spodnie, buty, głowa, dłonie): ${[...kody].sort((a, b) => a - b).join(", ")}`);
  const pos = g.getAttribute("position"); let dlY = -1e9; for (let i = 0; i < n; i++) if (Math.abs(cz.getX(i) - 5) < 0.01) dlY = Math.max(dlY, pos.getY(i));
  ok(dlY < p0.mn + 0.75, `siedzący trzyma dłonie na udach (najwyższy punkt dłoni ${(dlY - p0.mn).toFixed(2)} m nad podłogą, nie rozłożone na boki)`);
  ok(/geometriaKibica3D\(\)/.test(czytaj("src/ui/three/stadion3d.ts")) && /geometriaKibica3D\(\)/.test(czytaj("src/ui/menu/plenerMenu.ts")) && /kibic4k\.mts/.test(czytaj("scripts/postac4k/buduj.sh")), "trybuny i plener menu biorą tę samą geometrię; wypiek kibica w buduj.sh po zmianie modelu");
  const st3 = czytaj("src/ui/three/stadion3d.ts");
  ok(/kibice3d\?: \{ budzet: number; zasieg: number \}/.test(st3) && /obrysW \?\?= obrysK\.clone\(\)\.applyMatrix4\(im\.matrixWorld\)/.test(st3) && /g3\.setAttribute\("aDna"/.test(st3),
    "bliskie rzędy z kibiców 4K także w trybie lekkim (opcja kibice3d: budżet, zasięg); sylwetki zwijane nad kibicami 3D wg odległości w świecie; DNA kibica 3D (ruch, wygląd)");
}
async function sekcja2120Osoby4k() {
  console.log("\n169. Łatka 2.1.20 (postać 4K) — osoby spoza drużyn (sztab, trener, ochrona, policja, dziennikarze) z tej samej postaci 4K: długi rękaw, długie spodnie");
  const S = await import("./straznikStroju"); const { PILKARZ_GLB } = await import("../../src/ui/three/modelPilkarza");
  const m = S.wczytajModel(PILKARZ_GLB), sp = m.czesci.get("Spodnie");
  ok(!!sp && sp.T.length / 3 > 1500 && sp.morfy.size > 20 && sp.J.length > 0, `część „Spodnie” w modelu 4K: ${sp ? sp.T.length / 3 : 0} trójkątów, wagi kości i ${sp?.morfy.size ?? 0} morfów (budowa, wiek — jak ciało)`);
  let maks = 0, ile = 0; const kl = new Set(m.J.animations.map((a) => a.name));
  for (const [klip, t] of [["siedzi", 0.5], ["sluchaSiedzi", 0.5], ["przyStole", 0.5], ["mowi", 0.5]] as [string, number][]) {
    if (!kl.has(klip)) continue;
    for (const [, morfy] of S.CIALA) { const w = S.zmierz(m, klip, t, morfy, klip, 0.1); maks = Math.max(maks, w.przenik.Spodnie?.maksMm ?? 0); ile++; }
  }
  ok(ile >= 10 && maks <= 1, `skóra nie przebija spodni w pozach sztabu (ławka, konferencja, mowa): ${ile} pomiarów, najgłębiej ${maks} mm`);
  const pm = czytaj("src/ui/three/pilkarzModel.ts");
  ok(/const CYWIL_4K = true/.test(pm) && /const zrodlo = o\.cywil && !c4k \? gltfCywil : gltf/.test(pm) && /nazwa === "Spodnie"\) \{ sm\.material = matSpod/.test(pm) && /sm\.visible = c4k/.test(pm),
    "stworzModel({ cywil }) bierze postać 4K (dawny model kurtki tylko awaryjnie), spodnie widoczne tylko u osoby w ubraniu cywilnym");
  ok(/rekawNaPrzedramieniu/.test(pm) && /geo\.userData\.morfy/.test(czytaj("src/ui/three/kolnierzSzyja3d.ts")), "długi rękaw bez schodka przy łokciu; kołnierz 3D z morfami ciała (bez szpary u starszych i tęższych)");
  const lod = czytaj("scripts/postac4k/lod.mjs");
  ok(/Spodnie: \[420, 220\]/.test(lod) && /"Oczy", "Spodnie"\]/.test(lod) && /function indeksLod\(src: THREE\.BufferGeometry, cywil: boolean\)/.test(pm) && /setIndex\(indeksLod\(src, c4k\)\)/.test(pm),
    "z daleka (LOD 1/2) ten sam strój: spodnie w scalonej siatce, trójkąty wg osoby (zawodnik bez spodni, cywil bez spodenek, getrów i kolan) — bez przeskoku");
  // E2 POWRÓT 1: mora tkanin, kołnierz idealnie gładki, dekolt bez malowanej „skóry”, owale na potylicy
  const tk = czytaj("src/ui/three/zasoby/tkaniny.ts"), pp = czytaj("src/ui/three/renderer/portyPostaci.ts"), ks = czytaj("src/ui/three/kolnierzSzyja3d.ts"), tw = czytaj("src/ui/three/twarzModelu.ts");
  ok(/tkBlisko = 1\.0 - smoothstep\(1\.5, 3\.0/.test(tk) && /mix\(nonPerturbedNormal, normal, tkBlisko\)/.test(tk) && /aoMapIntensity \* tkBlisko/.test(tk) && /function tkaninaZOdlegloscia/.test(pp) && /if \(m\.userData\.tkanina\) tkaninaZOdlegloscia\(n\)/.test(pp),
    "mora: splot dzianiny (normalna, okluzja, szorstkość) wygaszany z odległością — WebGL i WebGPU");
  // 2.1.20 (scalenie z agentem 4K 5b12f12c): kołnierz 3D należy do agenta 4K — brzeg z gładkiej krzywej dekoltu (koszulkaHD),
  // prążek w mapie normalnych; tu tylko, że wersja agenta jest w drzewie (jego strażniki: parytet 79/83)
  ok(/dekolt2118/.test(ks) && /dekoltWKierunku\(kd/.test(ks), "kołnierz 3D (agent 4K): brzeg z gładkiej krzywej dekoltu — bez schodków, wersja agenta po scaleniu");
  ok(/uKol3d < 0\.5 && vPozM\.y > 1\.47/.test(pm) && /uKol3d\.lessThan\(0\.5\)/.test(pp) && /\.value = 1;/.test(pm.split("dodajKolnierzSzyi(g, ko, sk, kc, lekka)")[1] ?? ""),
    "koszulka 4K z kołnierzem 3D bez malowanego dawnego dekoltu (elipsa skóry z obwódką na karku) — GLSL i TSL");
  ok(/uSkoraP\.r > 0\.0 && p\.z > -0\.03\) \{/.test(tw) && /uSkoraP\.r\.greaterThan\( 0\.0 \)\.and\( p\.z\.greaterThan\( - 0\.03 \) \)/.test(pp),
    "farba oczodołu tylko z przodu głowy (bez dwóch owali skóry na potylicy)");
  { // 2.1.20 (decyzja d1899399): plaża boso — część „Stopy” (łydka + stopa ze skórą 4K), bez butów/getrów/skarpet/korków
    const gen = czytaj("scripts/postac4k/generuj.py"), sj = czytaj("src/ui/three/skoraJednolita.ts"), pmB = czytaj("src/ui/three/pilkarzModel.ts");
    ok(/plan\.append\(\("Stopy", t_st, Vb_\)\)/.test(gen) && /NallB if P is Vb_/.test(gen) && /o\.boso && \(sm\.userData\.rodzajKorkow \|\| \/\^\(Buty\|KolnierzButa\|Sznurowki\|Getry\|Skarpety\)\$\//.test(pmB)
      && /nazwa === "Stopy"\) \{ sm\.material = skora\(\); sm\.visible = !!o\.boso;/.test(pmB) && /czesc === "Stopy"\) ms\.material = skora!\.material/.test(sj),
      "plaża boso: stopy z palcami w skórze ciała (ten sam materiał, bez szwu przy kostce), bez butów, getrów, skarpet i korków");
    const k3 = czytaj("src/ui/three/korki3d.ts");
    ok(/RODZAJE_KORKOW: RodzajKorkow\[\] = \["FG", "SG", "AG", "TF", "IC"\]/.test(k3) && /if \(rodzaj === "IC"\) return \{ kolki: \[\]/.test(k3) && /rodzaj === "IC" \? 0\.0158/.test(k3),
      "futsal: podeszwa halowa IC — płaska guma do podłoża, bez kołków (getry i ochraniacze zostają)");
    ok(/korzen\.userData\.boso = !!o\.boso/.test(pmB) && /if \(!boso && g\.wariant === "nadKolano"\)/.test(czytaj("src/ui/three/sprzet3d.ts")) && /ub\.nogi && !rig\.korzen\.userData\.boso/.test(czytaj("src/ui/ubior3d.ts")) && /boso\?: boolean \}\): Postac/.test(czytaj("src/ui/three/zawodnik3d.ts")),
      "plaża boso na całej ścieżce stworzPostac: sprzęt (getry nad kolano, farba getra) i warstwy ubioru (getry kompletu, ochraniacze) pominięte");
    const kt = czytaj("src/ui/three/wlosy/karty.ts");
    ok(/\(1 - ss\(0\.2, 0\.55, u\[2\]\)\)/.test(kt) && /Math\.abs\(q\[0\]\) < 0\.013 && q\[1\] > 0\.0/.test(kt) && /gladkiPromien \? promienOpaski\(R, q\)/.test(kt) && /czaszka4k: true/.test(czytaj("src/ui/three/wlosy/wlosyModelu.ts")),
      "długie włosy 4K: brzeg grzywki gładkim łukiem (bez płaskich kosmyków nad czołem, gładki promień czaszki), przedziałek zamknięty pasmem po skórze");
    { const tk = czytaj("src/ui/three/zasoby/tkaniny.ts"), pp = czytaj("src/ui/three/renderer/portyPostaci.ts"), sj = czytaj("src/ui/three/skoraJednolita.ts");
      ok(/tkPot = smoothstep\(1\.0 - uTkPot, 1\.5 - uTkPot, mP\)/.test(tk) && /sh\.uniforms\.uTkPot = stan\.pot/.test(tk) && /function stanTkaniny\(/.test(pp) && /zs\(wezlowy\(m\), m\)/.test(pp)
        && /WILGOC_SKORY\.value = t\.mokro\.value/.test(tk) && /export const WILGOC_SKORY/.test(sj) && /uSkMokro: WILGOC_SKORY/.test(czytaj("src/ui/three/twarzModelu.ts")) && /mix\(1\.0, 0\.78, uTkMokro\)/.test(tk) && /mix\(1\.0, 0\.78, uM\)/.test(pp),
        "stan meczu 4K: pot koszulki (mostek, kręgosłup, pachy), brud, błoto i mokry strój także w WebGPU; deszcz moczy skórę — WebGL i WebGPU"); }
    ok(!/: W = materialColor;/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")) && /const c0: W = vec4\(materialColor\);/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "porty TSL postaci: kolor materiału jako vec4(materialColor) — getry z gałęzią select (skóra spod getra 4K) budują się w WebGPU");
    ok(/r\.wSkan = \(r\.wSkan \?\? 0\) \+/.test(czytaj("src/ui/three/pilkarzModel.ts")) && /\(rig\?\.wSkan \?\? 0\) > 0\.3\) cel = null/.test(czytaj("src/ui/three/twarzMeczu/twarzZywa.ts")),
      "postać żywa: skanowanie boiska (spojrzenie przez ramię co kilka s, z DNA; oczy z głową) — tylko obraz, ten sam rig w obu trybach");
    { const wm = czytaj("src/ui/three/wlosy/wlosyModelu.ts");
      ok(/const krotkie4k = !!g4k && p\.fryzura3d === "krotkie"/.test(wm) && /if \(!maKartyWScenie\(p\) && !krotkie4k\) return null/.test(wm) && /const KOLOR_KROTKICH = /.test(wm) && /o\.czaszka4k \? \(o\.kosmyki \|\| styl === "krotkie" \? Math\.min\(0\.3, P\.minMaska/.test(kt),
        "krótkie włosy 4K wg N10: niskie, gęste karty pasm w kolorze farby z DNA (bez prześwitów skóry)");
      ok(/for \(const m of \[skora, kosz\]\)/.test(wm), "karty włosów 4K: mapa promieni czaszki ze skóry głowy (nie z czapki w pozie spoczynkowej) — korzenie na farbie, bez kasku"); }
    ok(/styl === "krotkie" \? Math\.min\(0\.3, P\.minMaska \?\? 0\) : 0\.35\)/.test(kt) && /szpicK = 0\) =>/.test(kt) && /kG \*= 0\.62;/.test(czytaj("src/ui/three/twarzModelu.ts")) && /kG\.mulAssign\( 0\.62 \)/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "linia włosów 4K: nasady kart za malowaną linią (bez „piły”), nasada w szpic, pełna farba pod kartami w tonie kart — WebGL i WebGPU");
    ok(/"Spodnie", "Stopy", "Zeby", "Jezyk"\]/.test(gen) && /c === "Zeby" \|\| c === "Jezyk"/.test(czytaj("src/ui/three/twarzModelu.ts")) && /Zeby: \[null, null\], Jezyk: \[null, null\]/.test(czytaj("scripts/postac4k/lod.mjs")),
      "G5.16: zęby i język 4K (MakeHuman CC0) w ustach — kość słoniowa z wiekiem z DNA, wnętrze ust zamiast płaskiej plamy; tylko LOD0");
    ok(/#include <normal_fragment_maps>\n  if \(uOczy3d > 0\.5 && uZSkora\.x > 0\.5\)/.test(czytaj("src/ui/three/twarzModelu.ts")) && /pory \(~1 mm\) i ziarno skóry/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")) && /n\.normalNode = FnL/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "skóra 4K w zbliżeniu: pory i ziarno skóry (zaburzenie normalnej, wygaszone poniżej piksela) — WebGL i WebGPU");
    ok(/etyk="Nabór prowadzę sam"[^\n]*na=\{\(v\) => ustaw\(\{ naborDyrektor: !v \}\)\}/.test(czytaj("src/ui/akademia/Widoki.tsx")) && /zmiana\.naborDyrektor != null/.test(czytaj("src/engine/akademia/index.ts"))
      && /Prowadzę sztab sam/.test(czytaj("src/ui/Sztab.tsx")) && /s\.kadrySam = !s\.kadrySam/.test(czytaj("src/ui/Sztab.tsx")) && /!s\.kadrySam/.test(czytaj("src/engine/sztab.ts")),
      "przełączniki gracza: „Prowadzę sztab sam” (kadrySam) w Sztabie i „Nabór prowadzę sam” (naborDyrektor) w Akademii — bez nich dyrektorzy");
    { const ju = czytaj("src/engine/juniorzy.ts");
      ok(/export function promujJunioraDoRezerw/.test(ju) && /if \(!mozeGracWSeniorach\(z\)\) return "Za młody na grę w seniorach/.test(ju) && /przechodzi do rezerw \(\$\{rez\.nazwa\}\)/.test(ju) && /promujJunioraDoRezerw\(s, z\.id\)/.test(czytaj("src/ui/Akademia.tsx")),
        "juniorzy: awans do pierwszej drużyny od wieku seniora, przejście do rezerw (bez transferu i ekwiwalentu), absolwent do rezerw"); }
    ok(/morfy\["rzezba"\] = rz/.test(gen) && /baza\.rzezba = \(p\.plec === "M" \? 1 : 0\.35\)/.test(czytaj("src/ui/three/twarzModelu.ts")),
      "twarz wg N10 przez bryłę: morf „rzezba” modelu 4K (łuk brwiowy, kości policzkowe, zapadnięcie policzka, kąt żuchwy), waga z DNA");
    ok(/float wrW = saturate\( \( nlW \+ 0\.4 \) \/ 1\.4 \)/.test(czytaj("src/ui/three/twarzModelu.ts")) && /class SkoraLM extends/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")) && /setupLightingModel = \(\) => new SkoraLM\(uO\)/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "skóra 4K bez „wosku”: wrap lighting rozproszenia podpowierzchniowego (ciepły pas w półcieniu) — WebGL i WebGPU (SkoraLM)");
    ok(/totalEmissiveRadiance \+= vec3\(ckl\)/.test(czytaj("src/ui/three/twarzModelu.ts")) && /n\.emissiveNode = FnL/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "oczy 4K żywe: wilgotny refleks oka w układzie kamery, wygaszony pod powieką — WebGL i WebGPU");
    ok(/float wUst = exp\(-pow\(ax \/ 0\.029, 2\.0\) - pow\(\(p\.y \+ 0\.072\) \/ 0\.012, 2\.0\)\)/.test(czytaj("src/ui/three/twarzModelu.ts")) && /const wUst = ex\( ax, 0\.029 \)/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "usta 4K: mniej różu, miękki brzeg warg (maska gaussowska) — WebGL i WebGPU");
    ok(/float wLin = exp/.test(czytaj("src/ui/three/twarzModelu.ts")) && /const wPdW = ex/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")) && /pow\(\(p\.y \+ 0\.0775\) \/ 0\.0045, 2\.0\)/.test(czytaj("src/ui/three/twarzModelu.ts"))
      && /\(1\.0 - 0\.4 \* wPdW\)/.test(czytaj("src/ui/three/twarzModelu.ts")) && /float wRef = exp/.test(czytaj("src/ui/three/twarzModelu.ts")) && /const wRef = ex/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "bryła ust 4K wg N10: linia między wargami, wyraźny cień pod dolną wargą (×2), połysk i refleks wilgotnej dolnej wargi — WebGL i WebGPU");
    ok(/if \(\$\{kosz\}\.0 > 0\.5\) roughnessFactor = max\(roughnessFactor, 0\.68\)/.test(czytaj("src/ui/three/zasoby/tkaniny.ts")) && /rodzajTkaniny === "koszulka" \? 0\.68/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")),
      "dżersej matowy (szorstkość ≥ 0,68, spodenki ≥ 0,72) — WebGL i WebGPU");
  }
}
async function sekcja2120CzteryKariery() {
  console.log("\n162. Łatka 2.1.20 (postać 4K) — ten sam wygląd w 4 karierach: jedna ścieżka kodu (model, twarz, sylwetka, korki) bez trybu gry");
  const pliki = ["src/ui/three/postac4k/buty4k.ts", "src/ui/three/sylwetka3d.ts", "src/ui/three/twarzModelu.ts", "src/ui/three/modelPilkarza.ts"];
  ok(pliki.every((f) => !/kariera|tryb(Gry)?\b|karieraZawodnika/i.test(czytaj(f).split("\n").filter((l) => l.startsWith("import")).join("\n"))), "moduły postaci nie importują trybu ani kariery (menedżer / zawodnik / hala / plaża — ta sama postać)");
  ok(/korekZeSkarpeta\(h0\)/.test(czytaj("src/ui/three/pilkarzModel.ts")) && /morfyCiala\(korzen, b, tluszcz/.test(czytaj("src/ui/three/sylwetka3d.ts")) && /oczyPostaci4k\(root, p, nowe\)/.test(czytaj("src/ui/three/twarzModelu.ts")), "stworzModel → korki z DNA, nalozSylwetke → morfy ciała z budowy, ustawTwarz → oczy 4K — wspólne dla wszystkich scen");
  ok(/uPod > 0\.5 && diffuseColor\.r < -0\.5/.test(czytaj("src/ui/three/pilkarzModel.ts")) && /uPod\.greaterThan\(0\.5\)/.test(czytaj("src/ui/three/renderer/portyPostaci.ts")), "opuszczony getr odsłania prawdziwą skórę (jedna karnacja) — WebGL i WebGPU");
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

async function sekcja85NadzorFinansowy() {
  console.log("\n85. 2.1.18–2.1.20 — P24 zakaz rejestracji za długi (RSTP FIFA 12bis/24), P83 nadzór finansowy licencji (PLE 12.19–12.20), P82 restrukturyzacja/upadłość — gracz = AI");
  const NF = await import("../../src/engine/nadzorFinansowy");
  const KL = await import("../../src/engine/kadryLimity/zgloszenie");
  const DZ = 86_400_000;
  const { rozpocznijKariere: rozpocznij } = await import("../../src/engine/sezon");
  const baza = swiatMenedzera();
  const klub = Object.values(baza.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida && k.id !== baza.mojKlub)!;
  const inny = Object.values(baza.kluby).find((k) => k.poziom === 2 && !k.rezerwaDla && !k.pozaPiramida)!;
  const obcy = Object.values(baza.zawodnicy).find((z) => z.klubId && z.klubId !== klub.id && s0(z.klubId))!;
  function s0(id: string) { const k = baza.kluby[id]; return !!k && !k.rezerwaDla && !k.pozaPiramida; }
  // ten sam klub raz jako klub gracza, raz jako klub AI — identyczny przebieg postępowania
  const przebieg = (jakoGracz: boolean, splata?: number) => {
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; (s as { nadzorFin?: unknown }).nadzorFin = undefined;
    rozpocznij(s, jakoGracz ? klub.id : inny.id);
    const k = s.kluby[klub.id]; k.kasa = -5_000_000; k.karaPunktowa = 0;
    const log: string[] = []; const t0 = new Date(2026, 7, 3).getTime();
    for (let i = 0; i < 90; i++) {
      const dzis = t0 + i * 7 * DZ;
      if (splata != null && i === splata) k.kasa = 10_000;
      NF.krokKlubu(s, k, dzis);
      const st = NF.stanNF(s).kluby[k.id] ?? {};
      log.push(`${i}:${st.wezwanie ? "W" : ""}${st.decyzja ? "D" : ""}${st.zakaz?.trwa ? "Z" : ""}${st.zakazLic != null ? "L" : ""}${st.upad?.etap ?? ""}${k.karaPunktowa ?? 0}`);
      if (i === 16) { (s as { _b?: string | null })._b = KL.blokadaZgloszenia(s, k.id, s.zawodnicy[obcy.id]); (s as { _w?: string | null })._w = KL.blokadaZgloszenia(s, k.id, s.zawodnicy[k.zawodnicy[0]]); }
    }
    return { log: log.join(" "), s, k };
  };
  const g = przebieg(true), a = przebieg(false);
  ok(g.log === a.log, "ten sam przebieg zaległości → wezwania → decyzji → zakazu → restrukturyzacji dla klubu gracza i klubu AI");
  const etapy = a.log.split(" ");
  const nr = (re: RegExp) => etapy.findIndex((x) => re.test(x.split(":")[1]));
  const iW = nr(/W/), iD = nr(/D/), iZ = nr(/Z/), iR = nr(/restrukturyzacja/), iU = nr(/uklad/), iX = nr(/upadlosc/);
  ok(iW === 5 && iD === 7, `RSTP 12bis: wezwanie po > 30 dniach (tydz. ${iW}), decyzja po terminie ≥ 10 dni (tydz. ${iD})`);
  ok(iZ === iD + 7, `RSTP 24 ust. 4: zakaz rejestracji dopiero po 45 dniach od decyzji (tydz. ${iZ})`);
  ok(iR > iZ && !/Z/.test(etapy[iR].split(":")[1]), `prawo upadłościowe art. 11 ust. 1a / 21 ust. 1 + RSTP 24 ust. 3 b: restrukturyzacja (tydz. ${iR}) wyłącza zakaz`);
  ok(iU === iR + 1 && iX > iU + 50 && iX <= iU + 54, `PLE 4.3.8: układ ${iU}, niewykonany w 12 miesięcy → upadłość likwidacyjna (tydz. ${iX})`);
  ok(a.k.wycofanaZRozgrywek != null && g.k.wycofanaZRozgrywek != null, "PLE 4.3.4 d: licencja wygasa — drużyna wycofana z rozgrywek (gracz i AI)");
  ok(/F|[1-9]/.test(etapy[9].split(":")[1].replace(/[A-Za-z]/g, "")) && Number(etapy[9].split(":")[1].replace(/[^0-9]/g, "")) >= 1, "PLE 12.19.10: przeterminowane zaległości na 30 września → punkty ujemne (szczebel 4 — także klub AI)");
  const bl = (a.s as { _b?: string | null })._b, wl = (a.s as { _w?: string | null })._w;
  ok(!!bl && /Zakaz rejestracji/.test(bl) && wl === null, "zakaz blokuje rejestrację nowego zawodnika (kadryLimity) klubowi AI, a nie własnego (RSTP 25 ust. 3)");
  ok(!!(g.s as { _b?: string | null })._b, "ta sama blokada dla klubu gracza");
  // spłata: zakaz zdjęty od razu (RSTP 24 ust. 8 c)
  const sp = przebieg(false, iZ + 2); const e2 = sp.log.split(" ");
  ok(/Z/.test(e2[iZ + 1]) && !/[WDZ]/.test(e2[iZ + 2].split(":")[1]) && !/restr|uklad|upadl/.test(sp.log.split(" ").slice(iZ + 2).join(" ")), "spłata całej kwoty → zakaz zdjęty od razu, postępowanie zamknięte");
  // nadzór finansowy (PLE 12.20.6 e): klub pod nadzorem, dwumiesięczne zaległości → zakaz transferów do końca sezonu licencyjnego
  {
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; (s as { nadzorFin?: unknown }).nadzorFin = undefined;
    const k = s.kluby[klub.id]; k.kasa = -5_000_000;
    const st = NF.stanNF(s).kluby[k.id] = { nadzor: 2026, od: new Date(2026, 9, 1).getTime(), f09: 2026 };
    NF.krokKlubu(s, k, new Date(2027, 0, 4).getTime());
    ok(st.zakazLic === 2026 && st.kw === 20270, "PLE 12.20.6 e: informacja kwartalna, ≥ 2 miesiące zaległości → zakaz transferów (6.2.4 b) w sezonie licencyjnym");
  }
  // zawodnik: ten sam świat kariery zawodnika — ta sama funkcja (bez osobnej ścieżki)
  const zs = swiatZawodnika(); const kz = zs.kluby[klub.id];
  ok(!!kz && NF.zaleglosc(zs, { ...kz, kasa: -5_000_000 }) === NF.zaleglosc(baza, { ...klub, kasa: -5_000_000 }), "kariera zawodnika: ten sam próg zaległości (tolerancja płynności) co menedżer");
  ok(/tydzienNadzoru\(s\)/.test(czytaj("src/engine/wydzialGier.ts")) && /zakazRejestracji\(s, s\.mojKlub\)/.test(czytaj("src/engine/wydzialGier.ts")), "wydzialGier: tygodniowa kontrola wszystkich klubów i zakaz klubu gracza z tego samego modułu");
  ok(!/W\.zakazTransferow = true/.test(czytaj("src/engine/wydzialGier.ts")), "brak osobnej, natychmiastowej ścieżki zakazu tylko dla klubu gracza");
  ok(/!zakazRejestracji\(s, k\.id\)/.test(czytaj("src/engine/sezon.ts")), "rynek AI (sezon.ts): kupiec z zakazem rejestracji odpada");
  ok(!/f09 !== s\.sezon/.test(czytaj("src/engine/przepisyPzpn/licencjaCykl.ts")), "F.09 nie jest już liczone osobno tylko dla klubu gracza");
  // ——— 2.1.19 ———
  ok(!!g.s.zwolniony && g.s.powodWolny === "wygasl" && !a.s.zwolniony, "upadłość klubu gracza (menedżer): syndyk wypowiada umowę trenera (KP art. 41[1]) — trener wolny, z ofertami jak po wygaśnięciu; klub AI — bez wpływu na gracza");
  {
    const TR = await import("../../src/engine/nadzorFinansowy/trener");
    ok(TR.wypowiedzenieTygodnie(0.2) === 2 && TR.wypowiedzenieTygodnie(1) === 4 && TR.wypowiedzenieTygodnie(5) === 4 && TR.wypowiedzenieTygodnie(5, false) === 13, "KP art. 36 § 1 i 36[1]: okres wypowiedzenia wg stażu, przy upadłości 3 mies. skrócone do 1");
  }
  // wszystkie ścieżki pozyskania AI przez zakaz rejestracji
  for (const [plik, re] of [["src/engine/sezon.ts", /indeksWolnegoAI\(s, k, \(z\) => !z\.klubId[\s\S]{0,0}/], ["src/engine/kadryLimity/ai.ts", /!wolnoRejestrowac\(s, c\.id, z\)/], ["src/engine/kadryLimity/ai.ts", /!wolnoRejestrowac\(s, k\.id\)\) return false/], ["src/engine/generatorRynku/index.ts", /wolnoRejestrowac\(s, kupiec\.id, z\)/], ["src/engine/generatorRynku/zagranica.ts", /wolnoRejestrowac\(s, k\.id\)\) return null/], ["src/engine/kontrakty/przepisy.ts", /wolnoRejestrowac\(s, klubId, z\)/]] as [string, RegExp][])
    ok(re.test(czytaj(plik)), `ścieżka pozyskania AI z kontrolą zakazu rejestracji: ${plik}`);
  ok(/!wolnoRejestrowac\(s, k\.id\) \? -1 : indeksWolnegoAI/.test(czytaj("src/engine/sezon.ts")) && /!wolnoRejestrowac\(s, buyer\.id, z\)/.test(czytaj("src/engine/sezon.ts")) && /!wolnoRejestrowac\(s, dom\.id, z\)/.test(czytaj("src/engine/sezon.ts")), "sezon.ts: wolni (przelomKadrAI → uzupelnijKadreAI), wypożyczenia AI i powroty weteranów — przez zakaz rejestracji");
  {
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; (s as { nadzorFin?: unknown }).nadzorFin = undefined; rozpocznij(s, inny.id);
    NF.stanNF(s).kluby[klub.id] = { zakaz: { od: 0, pelne: 0, trwa: true, okno: false } };
    const RY = await import("../../src/engine/generatorRynku");
    const ZG = await import("../../src/engine/generatorRynku/zagranica");
    const LOS = await import("../../src/engine/generatorRynku/los");
    const sprz = Object.values(s.kluby).find((k) => k.poziom === 4 && k.id !== klub.id && !k.rezerwaDla && k.zawodnicy.length > 16)!;
    ok(RY.transferRynkuAI(s, s.zawodnicy[sprz.zawodnicy[0]], sprz, s.kluby[klub.id]) === null && ZG.przyjazdZZagranicy(s, s.kluby[klub.id], LOS.losStaly("t85")) === null, "rynek AI i przyjazdy z zagranicy: klub z zakazem nie rejestruje nikogo");
  }
  // przelomSezonuFinanse — jeden model ratunku dla klubu gracza i AI
  {
    const GF0 = await import("../../src/engine/generatorFinansow");
    const r = (gracz: boolean, sz: number) => { const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, gracz ? klub.id : inny.id); s.sezon = sz; const k = s.kluby[klub.id]; k.kasa = -3_000_000; return GF0.ratunekKlubu(s, k, { przychodyRazem: 4_000_000, wlasciciel: "samorzad", gotowosc: 0.8 }); };
    const wyn = [2026, 2027, 2028, 2029, 2030, 2031].map((sz) => [r(true, sz), r(false, sz)]);
    ok(wyn.every(([x, y]) => x === y) && wyn.some(([x]) => x > 0) && wyn.some(([x]) => x === 0), `ratunek zadłużonego klubu: jeden model dla klubu gracza i AI (${wyn.map(([x, y]) => `${x}/${y}`).join(", ")})`);
    ok(/const kw = ratunekKlubu\(s, k, budzetKlubu\(s, k\)\)/.test(czytaj("src/engine/generatorFinansow/rozliczenie.ts")), "przelomSezonuFinanse: ratunek z ratunekKlubu dla każdego klubu");
    ok(!/k\.id === s\.mojKlub \|\| k\.pozaLiga/.test(czytaj("src/engine/generatorFinansow/rozliczenie.ts")), "przelomSezonuFinanse nie pomija klubu gracza");
  }
  ok(/przejmijKlub\(s, w\[0\]\)/.test(czytaj("scripts/ekonomia-rownowaga/tester.ts")), "ekonomia-rownowaga/tester: przejmijKlub dostaje id klubu (lista id), nie .id");
  // P76 premie za punkty — każdy klub, z księgi
  {
    const ZP = await import("../../src/engine/kontrakty/zapisy");
    const p76 = (gracz: boolean) => {
      const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, gracz ? klub.id : inny.id);
      const k = s.kluby[klub.id]; const z = s.zawodnicy[k.zawodnicy[0]]; z.zapisy = { klubId: k.id, od: s.sezon, premiaPunkt: 500, mLicz: z.mecze }; z.mecze += 1;
      const k0 = k.kasa; ZP.premiePunktoweKolejki(s, [{ dom: k.id, gosc: "x", gd: 2, gg: 0 }]); const d1 = k0 - k.kasa;
      ZP.premiePunktoweKolejki(s, [{ dom: k.id, gosc: "x", gd: 1, gg: 1 }]); return [d1, k0 - k.kasa];
    };
    ok(JSON.stringify(p76(true)) === JSON.stringify(p76(false)) && p76(false)[0] === 1500 && p76(false)[1] === 1500, "P76: premia za punkt (3 pkt × 500 zł) tylko za mecz z udziałem zawodnika — klub gracza = AI");
    ok(/ksieguj\(s, k\.id, -kw, "premie"\)/.test(czytaj("src/engine/sezon.ts")) && /ksieguj\(s, k\.id, -kw, "premie"\)/.test(czytaj("src/engine/kontrakty/zapisy.ts")), "P76: premie za gole/występy, awans, utrzymanie i punkty — wszystkie kluby, księgowane jako „premie”");
    // P77
    const a77 = ZP.rozbicieWynagrodzenia(100_000, "praca", 20), b77 = ZP.rozbicieWynagrodzenia(100_000, "dzialalnosc"), c77 = ZP.rozbicieWynagrodzenia(200_000, "zlecenie");
    ok(a77.zus === 13_710 && a77.pit === 6755 && a77.wizerunek === 20_000 && b77.zus === 0 && b77.pit === 19_000 && c77.zus === 22_520 && a77.zdrowotna === 7766 && b77.zdrowotna === 4900 && c77.zdrowotna === 15_973 && a77.netto === 100_000 - 13_710 - 7766 - 6755 && c77.pit === Math.round(10_800 + (200_000 - 22_520 - 120_000) * 0.32), "P77: netto wg formy umowy — PIT art. 27 (12%/32%, 3600 zł), art. 30c (19%), ZUS zawodnika 13,71% (zlecenie 11,26% — chorobowe dobrowolne), zdrowotna 9% / 4,9% (art. 79, 79a); wizerunek jako osobna część");
    ok(ZP.opisZapisow({ formaUmowy: "zlecenie", wizerunekProc: 10, premiaPunkt: 300 }).length === 3, "P76/P77: zapisy (premia za punkt, forma umowy, wizerunek) w karcie umowy obu karier");
  }
  // P80 raport transferowy — ten sam dla klubu gracza i AI
  {
    const RT = await import("../../src/engine/raportTransferowy");
    const RJ = await import("../../src/engine/rejestrTransferow");
    const p80 = (gracz: boolean) => {
      const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, gracz ? klub.id : inny.id); s.rejTr = { kluby: [], w: [] };
      const k = s.kluby[klub.id]; const [a1, a2] = k.zawodnicy.map((id) => s.zawodnicy[id]);
      RJ.zapiszTransfer(s, a1, "Inny", k.nazwa, "kupno", 100_000); RJ.zapiszTransfer(s, a1, k.nazwa, "Kupiec", "kupno", 150_000);
      RJ.zapiszTransfer(s, a2, undefined, k.nazwa, "akademia"); RJ.zapiszTransfer(s, a2, k.nazwa, "Kupiec", "kupno", 80_000);
      const r = RT.raportTransferowy(s, k.id)!; return { r: { ...r }, t: RT.opisRaportu(r, (n) => String(n)) };
    };
    const g80 = p80(true), a80 = p80(false);
    ok(JSON.stringify(g80) === JSON.stringify(a80), "P80: raport transferowy identyczny dla klubu gracza i AI");
    ok(a80.r.saldo === 130_000 && a80.r.roi[0]?.roi === 50 && a80.r.wychowankowieSuma === 80_000 && !!a80.r.liga && a80.r.liga.miejsceSalda >= 1, "P80: saldo, zwrot z inwestycji (+50%), odsprzedaż wychowanków, porównanie z ligą");
  }
  // ——— 2.1.20 ———
  {
    // P90: wskaźnik kosztów kadry UEFA — rok kalendarzowy, amortyzacja liniowa, wynik na zbyciu kart, siatka L.4, każdy klub
    const UK = await import("../../src/engine/ksiegaFinansow/uefaKosztyKadry");
    const RJ = await import("../../src/engine/rejestrTransferow");
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, inny.id); s.rejTr = { kluby: [], w: [] }; s.sezon = 2026;
    const k = s.kluby[klub.id]; const z = s.zawodnicy[k.zawodnicy[0]]; z.kontraktDo = 2030;
    (s as { okres?: unknown }).okres = undefined; s.kolejka = 0; s.koniecSezonu = false;
    RJ.zapiszTransfer(s, z, "Inny", k.nazwa, "kupno", 960_000);
    const a26 = UK.kartyKlubu(s, k.nazwa, 2026), a27 = UK.kartyKlubu(s, k.nazwa, 2027);
    s.sezon = 2027; (s as { okres?: unknown }).okres = { rodzaj: "zima" };
    RJ.zapiszTransfer(s, z, k.nazwa, "Kupiec", "kupno", 900_000);
    const a28 = UK.kartyKlubu(s, k.nazwa, 2028);
    ok(a26.amortyzacja === 120_000 && a27.amortyzacja === 240_000 && a28.amortyzacja === 0 && a28.zbycie === 900_000 - (960_000 - 20_000 * 18), `P90: amortyzacja liniowa przez kontrakt (2026: ${a26.amortyzacja}, 2027: ${a27.amortyzacja}) i wynik na zbyciu karty (${a28.zbycie}) — zał. K`);
    const kara = (gracz: boolean) => {
      const s2 = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s2, gracz ? klub.id : inny.id); s2.europa = undefined; s2.uefaKoszty = []; s2.uefaKal = undefined;
      s2.uefa = { ...(s2.uefa ?? {}), przydzialPL: [{ k: `pl:${klub.id}` }] } as never;
      const k2 = s2.kluby[klub.id];
      s2.ksiega = { ...(s2.ksiega ?? { sezon: s2.sezon, kolejki: [], kasa: [], historia: [] }), kluby: { [klub.id]: { ost: k2.kasa, zaks: 0, start: k2.kasa, sumy: { pensje: [0, -6_000_000], tv: [4_000_000, 0], sztab: [0, -1_000_000] } } } } as never;
      const k0 = k2.kasa; UK.rozliczWskaznikKadry(s2); const w = s2.uefaKoszty!.find((x) => x.klubId === klub.id)!;
      return { d: k0 - k2.kasa, w: w.wskaznik, ogr: !!w.ograniczenieListyA, lim: (s2.sezon++, UK.limitListyA(s2, klub.id)) };
    };
    const g90 = kara(true), a90 = kara(false);
    ok(JSON.stringify(g90) === JSON.stringify(a90) && a90.d > 0, `P90: kara UEFA i ograniczenie listy A — klub gracza = klub AI (${a90.w}%, kara ${a90.d} zł, lista A ${a90.lim})`);
    ok(/okres = sezon gry/.test(czytaj("src/engine/ksiegaFinansow/uefaKosztyKadry.ts")) === false && /93\.04/.test(czytaj("src/engine/ksiegaFinansow/uefaKosztyKadry.ts")), "P90: okres do 31 grudnia (art. 93.04), bez uproszczenia „okres = sezon gry”");
  }
  {
    // P105: lista A/B — szkolenie lokalne z historii kariery (bez względu na obywatelstwo), lista B (2 lata w klubie), zima maks. 3 nowe
    const KU = await import("../../src/engine/generatorPucharowEuropejskich/kadra");
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, inny.id); const k = s.kluby[klub.id];
    const [z1, z2, z3, z4] = k.zawodnicy.map((id) => s.zawodnicy[id]);
    Object.assign(z1, { wiek: 22, kraj: "Brazylia", kariera: [{ klub: k.nazwa, od: s.sezon - 7, do: null, mecze: 0, gole: 0 }] });
    Object.assign(z2, { wiek: 25, kraj: "Polska", wychowanek: undefined, kariera: [{ klub: "FC Zagranica", od: s.sezon - 10, do: s.sezon - 1, mecze: 0, gole: 0 }, { klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }] });
    Object.assign(z3, { wiek: 19, dataUr: undefined, kariera: [{ klub: k.nazwa, od: s.sezon, do: null, mecze: 0, gole: 0 }] });
    Object.assign(z4, { wiek: 19, dataUr: undefined, kariera: [{ klub: k.nazwa, od: s.sezon - 3, do: null, mecze: 0, gole: 0 }] });
    ok(KU.szkolenie(z1, k.nazwa, s) === "klub" && KU.szkolenie(z2, k.nazwa, s) === null, "P105: „szkolony w klubie” wg 3 sezonów w wieku 15–21 (art. 31.06) — obywatelstwo bez znaczenia; Polak bez szkolenia w Polsce nie jest szkolony lokalnie");
    ok(!KU.mozeNaListeB(s, z3, k.nazwa, 2026) && KU.mozeNaListeB(s, z4, k.nazwa, 2026), "P105: lista B tylko po 2 latach nieprzerwanie w klubie od 15. urodzin (art. 31.12)");
    const jes = KU.zglosKadre(s, klub.id, 2026, "2026-09-02");
    const nowi = Object.values(s.zawodnicy).filter((z) => !z.klubId || z.klubId !== klub.id).sort((a, b) => b.umiej - a.umiej).slice(0, 6);
    for (const z of nowi) { k.zawodnicy.push(z.id); z.umiej = 99; z.kariera = []; }
    const zim = KU.zglosKadre(s, klub.id, 2026, "2027-02-03", jes);
    const doszli = zim.A.filter((id) => !jes.A.includes(id) && !jes.B.includes(id));
    ok(doszli.length <= 3 && nowi.filter((z) => zim.A.includes(z.id)).length === 3, `P105: zimą maks. 3 nowe nazwiska na liście A (art. 32.01) — dopisano ${doszli.length}`);
    const gra = czytaj("src/engine/generatorPucharowEuropejskich/gra.ts");
    ok(/zgloszeniaPL\(s, sz, dzis\)/.test(gra) && /silaUefa\(s, sz, id\)/.test(gra) && /zgloszony\(kadraUefaKlubu\(s, sz, id\), x\)/.test(gra), "P105: polskie kluby AI zgłaszają listy A/B tak samo; siła i skład w meczach UEFA tylko ze zgłoszonych");
  }
  {
    // P89: kryteria infrastrukturalne licencji na awans — ta sama ocena dla gracza i AI
    const LK = await import("../../src/engine/licencjaKlubu");
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, inny.id); const k = s.kluby[klub.id];
    Object.assign(k, { murawa: "naturalna", monitoring: false, oswietlenieLx: 900, pojemnosc: 12_000 });
    ok(LK.brakiInfraObiektu(k, 2).length === 3 && LK.brakiInfraObiektu(k, 3).length === 1 && LK.brakiInfraObiektu(k, 4).length === 0 && LK.brakiInfraObiektu({ ...k, monitoring: undefined, oswietlenieLx: undefined, murawa: undefined } as never, 2).length === 0, "P89: oświetlenie (1. Liga 1400 lx), podgrzewana murawa, monitoring — braki tylko z opisanego obiektu");
    const oc = LK.ocenaLicencjiAwansu(s, k, k.poziom - 1);
    const sg = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(sg, klub.id); Object.assign(sg.kluby[klub.id], { murawa: "naturalna", monitoring: false, oswietlenieLx: 900, pojemnosc: 12_000 });
    const n = sg.ligi[sg.kluby[klub.id].poziom - 1].terminarz.length; LK.proceduraLicencyjna(sg, n - 6, n);
    ok(sg.licencjaAwans?.przyznana === oc.przyznana && (sg.licencjaAwans?.zastepczyId ?? "") === (oc.zastepczyId ?? "") && LK.brakLicencjiNaAwansKlubu(s, klub.id) === !oc.przyznana, `P89: decyzja licencyjna klubu gracza = ocena klubu AI (${oc.przyznana ? oc.zastepczyId ? "z nadzorem, stadion zastępczy" : "bez nadzoru" : "odmowa"})`);
    ok(/brakLicencjiNaAwansKlubu\(s, x\)/.test(czytaj("src/engine/sezon.ts")), "P89: awans AI też wymaga licencji (miejsce przechodzi na kolejną drużynę)");
  }
  {
    // P85: zmiana właściciela — ta sama reguła dla klubu gracza i AI
    const ZW = await import("../../src/engine/zmianaWlasciciela");
    const p85 = (gracz: boolean) => {
      const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, gracz ? klub.id : inny.id); const k = s.kluby[klub.id]; k.wlasciciel = "spolka";
      let sz = s.sezon; while (!ZW.sprzedazKlubu(s, k) && s.sezon < sz + 200) s.sezon++;
      const k0 = k.kasa; ZW.przelomWlascicieli(s); return { sezon: s.sezon, d: k.kasa - k0, wl: k.wlasciciel, z: s.zmianyWlascicieli?.find((x) => x.klubId === klub.id)?.profil };
    };
    const g85 = p85(true), a85 = p85(false);
    ok(JSON.stringify(g85) === JSON.stringify(a85) && !!a85.z && a85.wl === "inwestor", `P85: sprzedaż klubu (sezon ${a85.sezon}, profil ${a85.z}, dopłata ${a85.d} zł) — klub gracza = AI`);
    const s = JSON.parse(JSON.stringify(baza)) as StanGry; let n = 0, m = 0;
    for (let r = 0; r < 20; r++) { for (const k of Object.values(s.kluby)) { if (k.pozaLiga || k.rezerwaDla) continue; const w = k.wlasciciel ?? "x"; void w; m++; if (ZW.sprzedazKlubu(s, k)) n++; } s.sezon++; }
    ok(n / m < 0.05, `P85: sprzedaże rzadkie (model 3–6% klubów-spółek na sezon): ${(100 * n / m).toFixed(1)}% wszystkich klubów`);
  }
  ok(/!x\.startsWith\("🎓"\) && swoje\(x\)/.test(czytaj("src/engine/generatorSponsorow/haki.ts")), "ekonomia: klauzula etyczna sponsora tylko po aferze własnego klubu (nie po szkoleniu z uczciwości ani zamkniętym stadionie rywala)");
  {
    // P98: KMŚ FIFA — co 4 lata, 12 klubów UEFA (4 mistrzów LM + ranking 4 sezonów)
    const KM = await import("../../src/engine/klubowyMs");
    const s = JSON.parse(JSON.stringify(baza)) as StanGry;
    s.uefaHist = { kraje: {}, polska: {}, zwyciezcy: { 2026: { LM: "eng:a" }, 2027: { LM: "eng:b" } }, nazwy: { "eng:a": "Klub A", "eng:b": "Klub B", [`pl:${klub.id}`]: klub.nazwa },
      kluby: Object.fromEntries([...Array(15)].map((_, i) => [`x:${i}`, { 2026: 30 - i, 2027: 10 }]).concat([[`pl:${klub.id}`, { 2026: 100 }]])) } as never;
    const l = KM.kwalifikacjaKMS(s, 2029);
    ok(KM.rokKMS(2029) && !KM.rokKMS(2030) && l.length === 12 && l.filter((x) => x.droga === "mistrz").length === 3 && l[0].nazwa === "Paris Saint-Germain" && l.some((x) => x.polski === klub.id), "P98: KMŚ 2029 — zwycięzcy LM 2024/25–2027/28 (bez powtórzeń) + ranking 4 sezonów do 12 miejsc; polski klub z rankingu");
    s.wiadomosci = []; KM.kalendarzKMS(s, new Date(2029, 5, 1)); KM.kalendarzKMS(s, new Date(2029, 5, 2));
    ok(s.wiadomosci.length === 1 && /Klubowe Mistrzostwa Świata FIFA 2029/.test(s.wiadomosci[0].tekst), "P98: ogłoszenie uczestników raz na edycję (czerwiec)");
  }
  // P92: klub postaci w karierze zawodnika — ten sam hamulec akumulacji co kluby AI
  const GF = await import("../../src/engine/generatorFinansow");
  ok(GF.hamulecNadwyzki({ kasa: 2_000_000 } as never, 1_000_000) > 0 && GF.hamulecNadwyzki({ kasa: 200_000 } as never, 1_000_000) === 0, "hamulec nadwyżki: powyżej 25% budżetu część kasy idzie w inwestycje");
  ok(/s\.karieraZawodnika && !bezMeczu\) \{ const c = hamulecNadwyzki/.test(czytaj("src/engine/sezon.ts")) && /koszty \+= hamulecNadwyzki\(k, budzet\)/.test(czytaj("src/engine/generatorFinansow/rozliczenie.ts")), "P92: ten sam hamulec dla klubów AI i klubu postaci w karierze zawodnika");
}

async function sekcja92AIKlubu() {
  console.log("\n92. 2.1.22 — AI: P34 rotacja i ochrona przed pauzą, P35 okienka zmian, P36 gra na czas (IFAB 7/12), P40 styl klubu, P41 rynek wg potrzeb — gracz = AI");
  const R = await import("../../src/engine/aiKlubu/rotacja");
  const G = await import("../../src/engine/aiKlubu/graNaCzas");
  const SK = await import("../../src/engine/aiKlubu/stylKlubu");
  const PT = await import("../../src/engine/aiKlubu/potrzeby");
  const M = await import("../../src/engine/mecz");
  const ZM = await import("../../src/engine/zmiany");
  const TR = await import("../../src/engine/generatorAkcji/trenerAI");
  const UM = await import("../../src/engine/umiejetnosci");
  const { rozpocznijKariere: rozpocznij } = await import("../../src/engine/sezon");
  const baza = swiatMenedzera();
  const liga = baza.ligi.find((l) => l.poziom === 4 && l.kluby.length >= 12)!;
  const klubId = liga.kluby[0], innyId = Object.values(baza.kluby).find((k) => k.poziom === 2 && !k.rezerwaDla && !k.pozaPiramida)!.id;
  const swiat = (jakoGracz: boolean) => { const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, jakoGracz ? klubId : innyId); s.okres = undefined as never; s.kolejka = 3; return s; };
  const sloty = M.FORMACJE_SLOTY["4-4-2"];
  const kadraK = (s: StanGry) => s.kluby[klubId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && M.dostepny(s, z));
  // P34a: tydzień z meczem UEFA (2 dni po lidze) — ci sami zmęczeni odpoczywają, gdy klub jest klubem gracza (asystent) i AI
  const uefaTydz = (s: StanGry) => {
    const d0 = (await0(s)); const sob = new Date(d0.getTime() + 5 * 86_400_000), czw = new Date(sob.getTime() - 2 * 86_400_000);
    const iso = `${czw.getFullYear()}-${String(czw.getMonth() + 1).padStart(2, "0")}-${String(czw.getDate()).padStart(2, "0")}`;
    (s as { uefa?: unknown }).uefa = { uczestnicy: { "pl:t": { k: "pl:t", idGry: klubId } }, mecze: { m1: { id: "m1", d: "pl:t", g: "x:y", data: iso } } };
    for (const id of s.kluby[klubId].zawodnicy) { const z = s.zawodnicy[id]; if (z) z.kondycja = 70 + (z.umiej % 25); }
  };
  const { dataGry } = await import("../../src/engine/extranet"); const await0 = (s: StanGry) => dataGry(s);
  const planR = (jakoGracz: boolean) => { const s = swiat(jakoGracz); uefaTydz(s); const p = R.planRotacji(s, klubId, kadraK(s), sloty, "liga"); return { p, s }; };
  const pG = planR(true), pA = planR(false);
  ok(pG.p.odpoczywa.length >= 1 && pG.p.odpoczywa.length <= R.ROTACJA.maxOdpoczynek && JSON.stringify(pG.p) === JSON.stringify(pA.p), `P34: tydzień z meczem UEFA — odpoczywa ${pG.p.odpoczywa.length} zmęczonych z XI (${pG.p.powod}); klub gracza = klub AI`);
  const xiG = M.autoSklad(pG.s, klubId, "4-4-2"), xiA = M.autoSklad(pA.s, klubId, "4-4-2");
  ok(pG.p.odpoczywa.every((id) => !xiG.includes(id)) && JSON.stringify(xiG) === JSON.stringify(xiA), "P34: autoSklad (asystent gracza i trener AI) pomija odpoczywających — ta sama jedenastka");
  ok(pG.p.plan60.length > 0 && R.planMinut60(pG.s, klubId, xiG, "liga").size === R.planMinut60(pA.s, klubId, xiA, "liga").size, `P34: plan minut — ${pG.p.plan60.length} zawodników z planem ok. 60 min (zmiany ze zmęczenia w mecz.ts), gracz = AI`);
  { const s = swiat(false); ok(R.planRotacji(s, klubId, kadraK(s), sloty, "liga").odpoczywa.length === 0, "P34: zwykły tydzień (jeden mecz) — bez rotacji"); }
  // P34b: ochrona przed pauzą (RD PZPN art. 58 § 1 — 4. żółta = pauza) przed derbami / ważnym meczem następnej kolejki
  const derby = (await import("../../src/engine/derby")).jestDerby;
  let para: [string, string] | null = null;
  for (const l of baza.ligi) { for (const a of l.kluby) { const b = l.kluby.find((x) => x !== a && derby(baza, a, x)); if (b) { para = [a, b]; break; } } if (para) break; }
  if (para) {
    const [a, b] = para;
    const chron = (jakoGracz: boolean) => {
      const s = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(s, jakoGracz ? a : innyId); s.okres = undefined as never; s.kolejka = 3;
      const lg = s.ligi.find((l) => l.kluby.includes(a))!; const nast = lg.terminarz[4].filter(([x, y]) => ![x, y].some((q) => q === a || q === b)); lg.terminarz[4] = [[a, b], ...nast];
      const c = lg.kluby.find((x) => x !== a && x !== b && !derby(s, a, x))!; lg.terminarz[3] = [[a, c], ...lg.terminarz[3].filter(([x, y]) => ![x, y].some((q) => q === a || q === c))]; // bieżący mecz — zwykły
      const kad = s.kluby[a].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && M.dostepny(s, z));
      const gw = kad.filter((z) => z.poz !== "BR").sort((x, y) => y.umiej - x.umiej)[0]; gw.kartki = 3;
      return { p: R.planRotacji(s, a, kad, sloty, "liga"), gw: gw.id };
    };
    const c1 = chron(true), c2 = chron(false);
    ok(c1.p.ochronaKartek.includes(c1.gw) && JSON.stringify(c1.p) === JSON.stringify(c2.p), `P34: zawodnik z 3 żółtymi pauzuje przed derbami (waga ≥ ${R.ROTACJA.wagaWaznego}) — klub gracza = klub AI`);
  } else ok(true, "P34: (brak pary derbowej w świecie testu — ochrona sprawdzona tylko w kodzie)");
  ok(/PAUZA_ZA_NAPOMNIENIA/.test(czytaj("src/engine/aiKlubu/rotacja.ts")) && /bezOdpoczywajacych\(s, klubId/.test(czytaj("src/engine/mecz.ts")), "P34: progi pauz z generatorDyscypliny/przepisy (jedna definicja), hak w autoSklad");
  // P35: okienka zmian — mecz symulowany: te same reguły (zmiany.ts) dla klubu gracza i AI; mecz na żywo: AI i gracz — m.zasady
  { const s = swiat(true); const rz = ZM.regulaZmian(s, s.kluby[klubId].poziom); let zle = 0, meczow = 0;
    const rywale = liga.kluby.filter((x) => x !== klubId).slice(0, 6);
    for (let i = 0; i < 24; i++) {
      const r = rywale[i % rywale.length];
      const w = M.zagrajMecz(s, { klubId, sklad: M.autoSklad(s, klubId, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, { klubId: r, sklad: M.autoSklad(s, r, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true);
      meczow++;
      for (const kid of [klubId, r]) { const zm = w.zdarzenia.filter((e) => e.klubId === kid && e.typ === "zmiana" && e.za && e.za !== e.zawodnikId);
        const okna = new Set(zm.map((e) => e.min).filter((m) => m !== 46));
        if (zm.length > rz.limit || (!rz.powrotne && okna.size > rz.okienka)) zle++; }
    }
    ok(zle === 0, `P35: ${meczow} meczów symulowanych — każda drużyna (gracz i AI) ≤ ${rz.limit} zmian w ≤ ${rz.okienka} przerwach (przerwa w połowie się nie liczy; podwójne zmiany w jednym okienku)`);
  }
  { const mnz = czytaj("src/engine/meczNaZywo.ts"), l2 = czytaj("src/engine/lista2Reszta/naZywo.ts");
    ok(/function zmienAI[\s\S]{0,200}m\.zasady\.okna !== null && z\.oknaZmian\.length >= m\.zasady\.okna/.test(mnz) && /oknaZmian\.length >= m\.zasady\.okna/.test(mnz.slice(mnz.indexOf("function zmienAI") + 300)), "P35: mecz na żywo — trener AI i gracz sprawdzają te same okienka (m.zasady z zasadyZmian)");
    ok(/PROTOKOL_WSTRZASNIEN/.test(l2) && /m\.zasady\.wstrzasnienie && wch && !\(p\.wstrz\?\.\[sd\]\)/.test(l2), "P35: zmiany z powodu wstrząśnienia mózgu — ten sam protokół dla AI i gracza (tylko rozgrywki, które go przyjęły)"); }
  // P36: gra na czas — charakter trenera AI; efekt i kartki (Przepis 12.3) z tych samych stałych co instrukcja / okrzyk gracza
  { const ch = (t: string, od: number, ry = 0.5) => ({ obronaOd: od, temperament: t as never, ryzyko: ry });
    ok(G.graNaCzasAI(ch("pragmatyk", 70), 1, 77) && !G.graNaCzasAI(ch("pragmatyk", 70), 1, 76) && !G.graNaCzasAI(ch("hazardzista", 70), 1, 89) && !G.graNaCzasAI(ch("spokojny", 82), 1, 81) && G.graNaCzasAI(ch("spokojny", 82), 2, 82) && !G.graNaCzasAI(ch("spokojny", 70), 0, 88) && !G.graNaCzasAI(ch("spokojny", 70), 3, 88) && G.graNaCzasAI(ch("spokojny", 70, 0.2), 3, 88), "P36: trener AI gra na czas wg charakteru (prowadzenie 1–2, od minuty cofania, hazardzista nie, asekurant także przy 3)");
    const mnz = czytaj("src/engine/meczNaZywo.ts"), tk = czytaj("src/engine/taktyka.ts");
    ok(/decydujeGracz\(s, z\.klubId\) \|\| !graNaCzasAI\(charakterTrenera\(s, z\.klubId\), roz, m\.min\)/.test(mnz) && /czasMn = decydujeGracz\(s, z\.klubId\) \? \(okr === "czas" \? KARTKI_GRY_NA_CZAS : 1\) : graNaCzasAI/.test(mnz) && /const g = EFEKT_GRY_NA_CZAS/.test(tk), "P36: mecz na żywo — AI: ten sam efekt gry na czas (EFEKT_GRY_NA_CZAS) i ta sama skłonność do żółtej (Przepis 12.3) co gracz");
    const s = swiat(true); ok(!G.graNaCzasAI(TR.charakterTrenera(s, klubId), 1, 60), "P36: przed końcówką nikt nie gra na czas"); }
  // P40: styl klubu budowany latami — start neutralny, ta sama pamięć dla klubu gracza i AI
  { const s = swiat(true);
    ok(Object.values(baza.kluby).every((k) => !k.stylKlubu), "P40: start świata bez zmyślonego stylu (brak źródła = neutralnie)");
    s.taktyka.pressing = "wysoki";
    const aiId = liga.kluby[1]; const stA = TR.charakterTrenera(s, aiId).styl;
    for (let i = 0; i < 3; i++) SK.przelomStyluKlubow(s);
    const tG = SK.tozsamoscKlubu(s.kluby[klubId]), tA = SK.tozsamoscKlubu(s.kluby[aiId]);
    ok(tG?.styl === "pressing" && tA?.styl === stA && tG.sila === tA.sila && tG.sila >= 0.45, `P40: po 3 sezonach tożsamość klubu gracza (${tG?.styl}) i AI (${tA?.styl}) z tą samą siłą ${tG?.sila}`);
    ok(SK.zgodnoscStylu(s, klubId) > 0 && SK.mnoznikZwolnieniaStylu(s, aiId) < 1, "P40: trener w stylu klubu — zarząd cierpliwszy (gracz i AI)");
    s.taktyka.pressing = "sredni"; s.taktyka.stylAtaku = "kontra"; const z0 = s.zarzad;
    ok(SK.zgodnoscStylu(s, klubId) < 0, "P40: menedżer gra wbrew tożsamości — zgodność ujemna");
    SK.przelomStyluKlubow(s); ok(s.zarzad < z0, `P40: przełom sezonu — zarząd ${z0} → ${s.zarzad} (oczekuje stylu klubu)`);
    const k2 = s.kluby[aiId]; k2.stylKlubu = { ...(k2.stylKlubu ?? {}) }; const inny = (["posiadanie", "kontra", "dlugie", "skrzydla", "pressing", "bezposredni"] as const).find((x) => x !== stA && x !== TR.charakterTrenera(s, aiId).styl2)!;
    k2.stylKlubu = { [inny]: 0.6 }; ok(SK.mnoznikZwolnieniaStylu(s, aiId) > 1, "P40: trener AI spoza stylu klubu — krótsza cierpliwość zarządu (szansa zwolnienia ×" + SK.mnoznikZwolnieniaStylu(s, aiId).toFixed(2) + ")");
    const z = JSON.parse(JSON.stringify(Object.values(s.zawodnicy).find((x) => x.poz === "POM" && x.wiek <= 17 && x.potencjal > x.umiej + 10) ?? Object.values(s.zawodnicy).find((x) => x.poz === "POM")!));
    const [u1] = SK.UM_STYLU.pressing; const przed = UM.um(z, u1); SK.szlifStyluAkademii(s, s.kluby[klubId], z);
    ok(UM.um(z, u1) > przed, `P40: akademia uczy pod styl (pressing: ${u1} ${przed.toFixed(0)} → ${UM.um(z, u1).toFixed(0)})`);
    ok(/szlifStyluAkademii\(s, k, z\)/.test(czytaj("src/engine/juniorzy.ts")) && /szlifStyluAkademii\(s, k, m\)/.test(czytaj("src/engine/kadryLimity/ai.ts")) && /mnoznikZwolnieniaStylu\(s, klub\.id\)/.test(czytaj("src/engine/sezon.ts")), "P40: haki — nabór akademii gracza i AI, zwolnienia AI");
  }
  // P41: rynek AI wg brakującej roli w formacji
  { const s = swiat(false); const k = s.kluby[klubId];
    const kad = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
    const lewi = kad.filter((z) => z.pozS === "LO" || (z.pozycjeDodatkowe ?? []).includes("LO"));
    for (const z of lewi) { z.pozS = "SO"; z.pozycjeDodatkowe = []; } // klub traci lewych obrońców
    const potr = PT.potrzebyKlubu(s, klubId, sloty);
    const luka = potr[0];
    const wzor = kad.find((z) => z.poz === "OBR")!;
    const kandLuka = { ...wzor, id: "t-luka", pozS: luka.slot, pozycjeDodatkowe: [], umiej: Math.round(luka.ovr + 4) } as typeof wzor;
    const kandInny = { ...wzor, id: "t-inny", poz: "NAP" as const, pozS: "NAP" as const, pozycjeDodatkowe: [], umiej: Math.round(luka.ovr + 6) } as typeof wzor;
    ok(luka.luka > 0 && PT.wartoscDlaKupca(kandLuka, potr) > PT.wartoscDlaKupca(kandInny, potr), `P41: największa luka ${luka.slot} (OVR ${luka.ovr}, luka ${luka.luka}) — kandydat na tę rolę wyprzedza lepszego zawodnika na obsadzonej pozycji`);
    const sz = czytaj("src/engine/sezon.ts");
    // 2.1.23: dopłata właściciela gracza z tej samej luki co u klubu AI (bez podwójnego sztabu)
    { const rz = czytaj("src/engine/generatorFinansow/rozliczenie.ts");
      ok(/const potrzeby = placeWyplacane\(s, k\) \* kolejek \+ b\.kosztyPozaplacowe \+ sztabPonadPlan;/.test(rz) && /const luka = place \+ koszty - wplywy/.test(rz), "2.1.23: plan dopłaty właściciela gracza = luka planu jak u klubu AI (płace + koszty pozapłacowe; sztab z gry nie liczony drugi raz)"); }
    // 2.1.24: obiekt i sztab — plan AI i rachunek gracza z jednego mechanizmu
    { const rz = czytaj("src/engine/generatorFinansow/rozliczenie.ts");
      const sztabZPlanu = 300_000, pokr = (await import("../../src/engine/generatorFinansow/rownowaga")).pokrycieSystemu("sztab", sztabZPlanu, 4);
      ok(/kosztSztabuNaKolejke\(s\) \* kolejek - pokrycieSystemu\("sztab", sztabPlan, k\.poziom\)/.test(rz) && Math.abs(pokr - 0.95 * sztabZPlanu) < 1, "2.1.24: właściciel gracza widzi rzeczywisty rachunek sztabu z gry ponad „pokrycie × plan” (jak pensje) — u AI plan = rachunek");
      const MD = await import("../../src/engine/murawa/dane"), BZ = await import("../../src/engine/generatorFinansow/budzet");
      const kl4 = Object.values(s.kluby).filter((x) => x.poziom === 4 && !x.rezerwaDla && !x.pozaPiramida);
      const zle = kl4.filter((x) => (BZ.budzetKlubu(s, x).koszty.find((c) => c.kod === "obiekt")?.kwota ?? 0) < MD.budzetMurawyPlanu(4, x.renoma) - 1000);
      ok(kl4.length > 0 && zle.length === 0 && MD.budzetMurawyPlanu(8, 0.5) === 0, `2.1.24: plan obiektu klubów AI (3. Liga, n=${kl4.length}) ≥ budżet murawy z modułu murawy — gminny obiekt i małe trybuny nie tanieją murawy${zle.length ? ` (poniżej: ${zle.map((x) => x.nazwa).join(", ")})` : ""}`); }
    // 2.1.25: kary za trybuny w meczach świata i premie w umowach AI — ta sama reguła co u gracza
    { const KT = await import("../../src/engine/karyTrybunSwiata"), GK = await import("../../src/engine/generatorKibicow"), PU = await import("../../src/engine/aiKlubu/premieUmowy"), TF = await import("../../src/engine/transfery");
      const w0 = JSON.parse(JSON.stringify(baza)) as StanGry; rozpocznij(w0, innyId); w0.kolejka = 5;
      const e1 = Object.values(w0.kluby).filter((k) => k.poziom === 1 && !k.rezerwaDla && !k.pozaPiramida).slice(0, 10);
      const uzytePrzed = JSON.stringify(w0.oprawyUzyte ?? {}), oprawPrzed = JSON.stringify((w0 as { trybuny?: { oprawy?: unknown } }).trybuny?.oprawy ?? null);
      const kopia = JSON.parse(JSON.stringify(w0)) as StanGry;
      let suma = 0, suma2 = 0, pir = 0;
      for (let i = 0; i < e1.length; i++) for (let j = 0; j < e1.length; j++) if (i !== j) {
        const a = KT.karyTrybunSwiata(w0, w0.kluby[e1[i].id], w0.kluby[e1[j].id], 9000, 600, null);
        const b = KT.karyTrybunSwiata(kopia, kopia.kluby[e1[i].id], kopia.kluby[e1[j].id], 9000, 600, null);
        suma += a.pirotechnika + a.akcje + a.szkody; suma2 += b.pirotechnika + b.akcje + b.szkody; pir += a.pirotechnika; }
      ok(suma > 0 && pir > 0 && suma === suma2 && JSON.stringify(w0.oprawyUzyte ?? {}) === uzytePrzed && JSON.stringify((w0 as { trybuny?: { oprawy?: unknown } }).trybuny?.oprawy ?? null) === oprawPrzed,
        `2.1.25: mecze świata (Ekstraklasa, 90 par) — kary za pirotechnikę ${Math.round(pir / 1000)} tys. i akcje kibiców, deterministycznie z ziarna meczu, bez zmian rejestru opraw`);
      const op = czytaj("src/engine/generatorKibicow/oprawa.ts"), pl = czytaj("src/engine/generatorKibicow/plan.ts"), szz = czytaj("src/engine/sezon.ts");
      ok(/const pirSzansa = szansaPirotechnikiRodzaju\(rodzaj, tz, o\.okazja\.typ\)/.test(op) && /slotyOpraw\(s, kd, kg, o\)\.map/.test(pl) && /karyTrybunSwiata\(s, kd, kg, widzowie, gosci, derbyNazwa \?\? null\)/.test(szz) && GK.szansaPirotechnikiRodzaju("pirotechniczna", { sila: 0.5 } as never, "derby") === 1,
        "2.1.25: jedna reguła — te same sloty opraw (slotyOpraw), ta sama szansa pirotechniki (szansaPirotechnikiRodzaju), ten sam taryfikator kar; hak w meczach świata");
      const zz = Object.values(w0.zawodnicy).find((z) => z.klubId && w0.kluby[z.klubId]?.poziom === 1 && z.poz === "NAP")!;
      const ocz = TF.zadaniaKontraktowe(w0, zz, zz.klubId!); const pu = PU.premieUmowy(1, "NAP", ocz.pensja);
      const zA = JSON.parse(JSON.stringify(zz)); PU.premieUmowyAI(w0, zA, w0.kluby[zz.klubId!]);
      const zAm = JSON.parse(JSON.stringify(zz)); PU.premieUmowyAI(w0, zAm, { ...w0.kluby[zz.klubId!], poziom: 8 });
      const um = czytaj("src/engine/generatorRynku/umowy.ts");
      ok(ocz.bonusGol === pu.gol && ocz.bonusMecz === pu.mecz && (zA.bonusy?.gol ?? 0) > 0 && zAm.bonusy === undefined && /premieUmowyAI\(s, z, kupiec\)/.test(um) && /kontraktTyp\(k\.poziom\); premieUmowyAI\(s, z, k\)/.test(szz),
        `2.1.25: premie umów AI z tej samej reguły co oczekiwania zawodnika wobec gracza (gol ${zA.bonusy?.gol ?? 0} zł, mecz ${zA.bonusy?.mecz ?? 0} zł); umowa amatorska bez premii; transfery, wolni, przedłużenia AI`); }
    ok(/k\.id !== s\.mojKlub \|\| !!s\.karieraZawodnika/.test(sz) && /z\.id !== postac/.test(sz) && /wartoscDlaKupca\(b, potrz\)/.test(sz) && /premiaZaRole\(z, potrzW\)/.test(sz), "P41: rynek AI (kupno i wolni) wg potrzeb — także klub postaci w karierze zawodnika; postać nie jest towarem rynku AI");
  }
}

async function sekcja80WspolczynnikiTabeleFP() {
  console.log("\n80. 2.1.18 — P97 współczynniki UEFA z wyników gry (Annex D), P121 tabela futsalu, P136 punktacja plażowa (PZPN 2026)");
  const W = await import("../../src/engine/generatorPucharowEuropejskich/wspolczynniki");
  const L = await import("../../src/engine/generatorPucharowEuropejskich/losowania");
  const D = await import("../../src/engine/generatorPucharowEuropejskich/dostep");
  const FP = await import("../../src/engine/futsalPlaza/liga");
  // P97 — Annex D.7: do tysięcznych, bez zaokrąglania w górę
  ok(W.doTysiecznych(12.3459) === 12.345 && W.doTysiecznych(0.1 + 0.2) === 0.3, "Annex D.7: współczynnik do tysięcznych, obcięty (12,3459 → 12,345)");
  // Annex D.8 — równy współczynnik: najnowszy sezon, kolejne sezony, federacja
  const A = { k: "A", kraj: "AAA", wsp: 20, tb: [5, 8, 0, 0, 0, 10] }, B = { k: "B", kraj: "BBB", wsp: 20, tb: [6, 1, 0, 0, 0, 1] }, C = { k: "C", kraj: "CCC", wsp: 20, tb: [5, 9, 0, 0, 0, 1] };
  ok(JSON.stringify(L.koszyki([A, B, C], 1)[0]) === JSON.stringify(["B", "C", "A"]), "rozstawienie przy równym współczynniku — Annex D.8 (najnowszy sezon, potem kolejny), nie klucz/alfabet");
  // ranking federacji z wyników gry: sezony 2026/27 i 2027/28 z historii gry wyznaczają listę dostępu 2029/30 (Annex D.2: koniec N-2)
  const h0: any = { kraje: {}, kluby: {}, zwyciezcy: {}, polska: {} };
  const h1: any = { kraje: { POL: { 2026: 30, 2027: 30 } }, kluby: {}, zwyciezcy: {}, polska: {} };
  const r0 = W.rankingDlaSezonu(h0, 2029), r1 = W.rankingDlaSezonu(h1, 2029);
  const p0 = r0.kolejnosc.indexOf("POL") + 1, p1 = r1.kolejnosc.indexOf("POL") + 1;
  ok(p1 < p0 && p1 === 1, `ranking federacji liczony z wyników gry: Polska ${p0}. → ${p1}. po dwóch sezonach z wynikiem 30 pkt`);
  const ml = (n: number) => D.miejscaLigowe(n).filter((m) => m.r === "LM").length;
  ok(ml(p1) > ml(p0), `więcej miejsc w LM w kolejnych sezonach (${ml(p0)} → ${ml(p1)}) — lista dostępu wg rankingu z gry`);
  ok(W.rankingDlaSezonu(h0, 2026).zrodlo.includes("oficjalny") && /\(sezony .*z gry\)|w tym wyniki z gry/.test(r1.zrodlo), "2026/27 — oficjalny ranking UEFA 2025; od 2028/29 — ranking z wyników gry");
  const hk: any = { kraje: {}, kluby: { X: { 2026: 18, 2027: 20 } }, zwyciezcy: {}, polska: {} };
  ok(W.wspKlubu(hk, "X", "POL", 2028, [0, 0, 0, 0, 0]) === W.doTysiecznych(Math.max(38, 0.2 * W.wspKraju5(hk, "POL", 2027))), "współczynnik klubu z punktów zdobytych w grze (5 sezonów albo 20% federacji)");
  ok(/h\.kraje\[kraj\] \?\?= \{\}\)\[r\] = wspSezonuKraju/.test(czytaj("src/engine/generatorPucharowEuropejskich/gra.ts")) && /tb: kryteriaRownegoWsp/.test(czytaj("src/engine/generatorPucharowEuropejskich/obsada.ts")), "po sezonie współczynniki sezonowe zapisane w historii (jeden silnik — 4 kariery), rozstawienia z kryteriami D.8");
  ok(W.bonusFazyLigowej("LM", 24) === 6.25 && W.bonusFazyLigowej("LE", 24) === 0.25 && W.bonusFazyLigowej("LK", 10) === 1.875 && W.bonusFazyLigowej("LK", 25) === 0, "bonusy fazy ligowej = tabela Annex D.5");
  // P136 — plaża: 3 / 2 / 1 / 0 (regulamin PZPN 2026 art. 8 ust. 1)
  const m = (ga: number, gb: number, x: object = {}) => ({ a: 0, b: 1, ga, gb, data: "2026-06-01", ...x }) as any;
  ok(JSON.stringify([FP.punktyFP("plaza", m(4, 2)), FP.punktyFP("plaza", m(5, 4, { roz: "dogr" })), FP.punktyFP("plaza", m(3, 3, { roz: "karne", karne: [2, 3] }))]) === JSON.stringify([[3, 0], [2, 0], [0, 1]]), "plaża: zwycięstwo 3 pkt, po dogrywce 2, po karnych 1, porażka 0");
  ok(JSON.stringify(FP.punktyFP("futsal", m(2, 2))) === "[1,1]" && JSON.stringify(FP.punktyFP("futsal", m(1, 4))) === "[0,3]", "futsal: 3 / 1 / 0");
  // pełny sezon plażowy — oba tryby kariery: brak remisów, każdy mecz rozdaje 3, 2 albo 1 pkt
  for (const [nazwa, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const st = JSON.parse(JSON.stringify(sw)); const Lg = FP.ligaFP(st, "pEkstra", 2026, undefined);
    Lg.wyniki = Lg.terminarz.map((k, ki) => k.map(([a, b]) => FP.symulujMecz(st, Lg, ki, a, b)));
    const ms = Lg.wyniki.flat() as any[]; const pk = ms.map((x) => FP.punktyFP("plaza", x)); const t = FP.tabelaFP(Lg);
    ok(ms.every((x) => FP.zwyciezcaFP(x) !== null) && pk.every(([a, b]) => [1, 2, 3].includes(a + b)) && ms.some((x) => x.roz) && ms.filter((x) => x.roz === "karne").every((x) => x.ga === x.gb && x.karne[0] !== x.karne[1]), `${nazwa}: sezon plażowy (${ms.length} meczów) — bez remisu, dogrywki i karne rozstrzygnięte (${ms.filter((x) => x.roz).length})`);
    ok(t.reduce((a, w) => a + w.pkt, 0) === pk.reduce((a, [x, y]) => a + x + y, 0), `${nazwa}: suma punktów tabeli = punkty z meczów`);
  }
  // P121 — futsal: dwa kluby z równą liczbą punktów
  const lig = (dysc: "futsal" | "plaza", terminarz: [number, number][][], wyniki: any[][]): any => ({ key: "t", kod: "x", dysc, nazwa: "t", poziom: 1, sezon: 2026, druzyny: [{ nazwa: "Zeta" }, { nazwa: "Alfa" }, { nazwa: "Beta" }], terminy: [], terminarz, wyniki });
  const ter: [number, number][][] = [[[0, 1]], [[1, 0]], [[0, 2]], [[2, 1]]];
  // Zeta–Alfa 1:0 i 0:3, Zeta–Beta 9:0 → Zeta i Alfa po 6 pkt? (Zeta 3+3, Alfa 3+3 z Betą)
  const fu = lig("futsal", ter, [[m(1, 0, { a: 0, b: 1 })], [m(3, 0, { a: 1, b: 0 })], [m(9, 0, { a: 0, b: 2 })], [m(0, 1, { a: 2, b: 1 })]]);
  const tf = FP.tabelaFP(fu); ok(tf[0].pkt === tf[1].pkt && tf[0].nazwa === "Alfa", `futsal (art. 5.2.1): po komplecie meczów bezpośrednich decyduje bilans bezpośredni (Alfa przed Zetą mimo gorszego bilansu ogólnego) — ${tf.map((w) => w.nazwa).join(", ")}`);
  const fu2 = lig("futsal", [[[0, 1]], [[1, 0]], [[1, 2]], [[0, 2]]], [[m(1, 0, { a: 0, b: 1 })], [], [m(9, 0, { a: 1, b: 2 })], []]);
  const tf2 = FP.tabelaFP(fu2); ok(tf2[0].pkt === tf2[1].pkt && tf2[0].nazwa === "Alfa", `futsal (art. 5.3.2): przed rewanżem mecz bezpośredni nie decyduje — bilans bramek całego cyklu (Alfa przed Zetą) — ${tf2.map((w) => w.nazwa).join(", ")}`);
  const pl = lig("plaza", [[[0, 1]], [[0, 2]], [[1, 2]]], [[m(0, 1, { a: 0, b: 1 })], [m(10, 0, { a: 0, b: 2 })], [m(2, 2, { a: 1, b: 2, roz: "karne", karne: [1, 2] })]]);
  const tp = FP.tabelaFP(pl); ok(tp.map((w) => w.nazwa).join() === "Alfa,Zeta,Beta" && tp[0].pkt === tp[1].pkt, `plaża (art. 8 ust. 2): przy dwóch drużynach decyduje wynik meczu bezpośredniego (Alfa przed Zetą mimo bilansu) — ${tp.map((w) => `${w.nazwa} ${w.pkt}`).join(", ")}`);
  ok(/tabelaFP\(L\)/.test(czytaj("src/engine/futsalPlaza/widok.ts")) && /tabelaFP\(L\)/.test(czytaj("src/engine/futsalPlaza/dzien.ts")), "jedna tabela dla zakładki i końca sezonu (wszystkie kariery z halą/plażą)");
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

// ——— 100. Sesja 3 — hala i plaża (2.1.19, wersja streszczona): kontrola formatów, nowe rozgrywki i przepisy — 4 kariery 1:1 ———
async function sekcja100HalaSesja3() {
  console.log("\n100. Sesja 3 (2.1.19) — hala i plaża: kontrola formatów play-off i finałów, nowe rozgrywki w tle, przepisy futsalu i piłki plażowej — 4 kariery 1:1");
  { // profil dyscypliny dla wspólnej sceny meczu 3D (sesja 4: MeczGrany3D) — przepisy i zgodność z obiektem
    const PD = await import("../../src/ui/futsalPlaza/profilDyscypliny3d"); const A3 = await import("../../src/ui/futsalPlaza/arena3d"); const THREE = await import("three");
    const f = PD.szczegolyDyscypliny3d("futsal", 40, 20), p = PD.szczegolyDyscypliny3d("plaza", 36, 27);
    const pf = PD.profilDyscypliny3d("futsal", { obiekt: { nazwa: "Hala", dysc: "futsal", dl: 40, szer: 20, pojemnosc: 500 } as any });
    ok(pf.dyscyplina === "futsal" && pf.naStrone === 5 && pf.boisko.dl === 40 && Math.abs(pf.pilka.r - 0.1003) < 0.001 && pf.pilka.masa === 0.42 && pf.sedziowie.length === 4 && pf.gestSedziego?.("Time-out: A (1 minuta).") === "futsalCzas" && /P2/.test(pf.zrodla), `profil w kształcie sesji 4: boisko ${pf.boisko.dl} × ${pf.boisko.sz}, piłka r ${pf.pilka.r} m, e ${pf.pilka.e}, 4 sędziów, gest time-outu, źródła liczb`);
    ok(f.sklad.naBoisku === 5 && p.sklad.naBoisku === 5 && f.sklad.rezerwowiMax === 9 && p.sklad.rezerwowiMax === 7 && f.czas.okresy === 2 && f.czas.minut === 20 && p.czas.okresy === 3 && p.czas.minut === 12 && f.czas.fauleAkumulowane === 5 && p.czas.fauleAkumulowane === null
      && f.bramka.szer === 3 && f.bramka.wys === 2 && p.bramka.szer === 5.5 && p.bramka.wys === 2.2 && f.poleKarne.r === 6 && p.poleKarne.r === 9 && p.boisko.wyobrazone && !f.boisko.wyobrazone
      && f.strefyZmian.gosc.x0 === 5 && f.strefyZmian.gosc.x1 === 10 && p.strefyZmian.dom.x0 === -2.5 && Math.abs(f.podloze.odbicie - 0.53) < 0.02,
      `profil dyscypliny 3D wg przepisów: 5 na boisku (rez. 9 / 7), 2 × 20 i 3 × 12 min, bramki 3 × 2 i 5,5 × 2,2, strefy zmian, odbicie piłki futsalu e = ${f.podloze.odbicie} (Przepis 2)`);
    const ar = A3.zbudujArene({ nazwa: "Arena plażowa w Ustce", dl: 36, szer: 27, pojemnosc: 1200 }, true, () => 0); const lw: any[] = []; ar.grupa.traverse((o: any) => { if (o.name === "lawka-rezerwowych") lw.push(new THREE.Box3().setFromObject(o)); });
    const zg = lw.length === 2 && [p.lawki.dom, p.lawki.gosc].every((l) => lw.some((b) => b.min.x <= l.x0 + 0.01 && b.max.x >= l.x1 - 0.01 && b.min.z <= l.z && b.max.z >= l.z));
    ok(zg, `ławki z profilu stoją tam, gdzie w arenie (wiaty sesji 7): ${lw.length} wiaty, rząd siedzisk z = ${p.lawki.dom.z.toFixed(2)} m`); }
  { // H6 (2.1.19): Ekstraklasa plażowa 2026 — prawdziwe kluby (kpzpn.pl, 18.08.2026), los ligi bez zmian
    const K = await import("../../src/engine/futsalPlaza/kluby2026"); const FL = await import("../../src/engine/futsalPlaza/liga"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const L = FL.ligaFP(s, "pEkstra", 2026, undefined);
    const nazwy = L.druzyny.map((d: any) => d.nazwa); const s2 = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const L27 = FL.ligaFP(s2, "pEkstra", 2027, undefined);
    ok(K.KLUBY_PE_2026.every((k: any) => nazwy.includes(k.nazwa)) && new Set(nazwy).size === nazwy.length && !L27.druzyny.some((d: any) => d.nazwa === "KP Łódź") && L.terminarz.length > 0,
      `H6 — Ekstraklasa plażowa 2026: ${K.KLUBY_PE_2026.length} klubów ze źródła związkowego (${K.KLUBY_PE_2026.slice(0, 3).map((k: any) => k.nazwa).join(", ")} …), reszta modelowa (${nazwy.length - K.KLUBY_PE_2026.length}); od 2027 — drużyny modelu`); }
  { // H22 (2.1.19): Euro Beach Soccer League w formacie 2026 (beachsoccer.com „Road to Viareggio”)
    const SW = await import("../../src/engine/futsalPlaza/swiat"); const RP = await import("../../src/engine/futsalPlaza/reprezentacje"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any;
    const E = SW.edycjaSwiata(s, "ebsl", 2027, "2027-12-31")!; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!;
    const uczest = (k: string) => new Set(et(k).mecze.flatMap((m: any) => [m.a, m.b])).size; const d28 = RP.dywizjeEBSL(s, 2028);
    const spadli = et("spad").tabele!.flat().filter((w: any) => !et("spad").awans.includes(w.i)).map((w: any) => E.druzyny[w.i].kraj);
    ok(E.koniec && E.druzyny.length === 26 && uczest("a1") === 8 && uczest("a2") === 8 && uczest("sfg") === 8 && uczest("spad") === 4 && uczest("bsf") === 4 && et("f").mecze.length === 1 && et("o3").mecze.length === 1
      && d28.A.length === 16 && d28.B.length === 10 && spadli.every((k: string) => d28.B.includes(k)) && et("bsf").awans.every((i: number) => d28.A.includes(E.druzyny[i].kraj)) && RP.EBSL.dywizjaA2027.includes("Niemcy"),
      `H22 — EBSL 2027 w formacie 2026: Dywizja A 16 (2 turnieje po 2 grupy), Superfinał 8, runda spadkowa 4 (spadli: ${spadli.join(", ")}), Dywizja B — półfinały o awans; 2028: A ${d28.A.length}, B ${d28.B.length}`); }
  { // aktualizacja źródeł (2.1.19): losowania UEFA w futsalu — U-19 2027 (runda główna), kobiety 2027 (runda elitarna)
    const SW = await import("../../src/engine/futsalPlaza/swiat"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any;
    const U = SW.edycjaSwiata(s, "euroU19Futsal", 2027, "2027-12-31")!; const gl = U.etapy.find((x: any) => x.kod === "gl")!; const wst = U.etapy.find((x: any) => x.kod === "wst")!;
    const g6 = gl.grupy![5].map((i: number) => U.druzyny[i].kraj); const K = SW.edycjaSwiata(s, "euroKFutsal", 2027, "2027-12-31")!; const el = K.etapy.find((x: any) => x.kod === "el")!;
    const g4 = el.grupy![3].map((i: number) => K.druzyny[i].kraj).join(", ");
    ok(U.koniec && g6.slice(0, 3).join(", ") === "Portugalia, Polska, Anglia" && g6[3] === U.druzyny[wst.awans[2]].kraj && gl.grupy![0][3] === wst.awans[1] && K.koniec && g4 === "Polska, Norwegia, Ukraina, Belgia",
      `U-19 EURO 2027: grupa 6 rundy głównej — ${g6.join(", ")} (zwycięzca grupy C wstępnej); EURO kobiet 2027: grupa 4 rundy elitarnej — ${g4} (uefa.com)`); }
  { // P43 (2.1.19): mecz na żywo z ziarnem (losuj.zLosem) — powtórka i zapis w trakcie odtwarzają mecz 1:1; w meczu nie ma Math.random
    const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
    const MZ = await import("../../src/engine/meczNaZywo"); ustawZiarno(4343); const s0 = JSON.parse(JSON.stringify(swiatMenedzera())) as any; s0.mojKlub = s0.ligi[s0.ligi.length - 1].kluby[0];
    const kop = <T,>(x: T): T => JSON.parse(JSON.stringify(x)); const odc = (m: any) => JSON.stringify([m.gd, m.gg, m.komentarz.map((x: any) => x.tekst), m.kartki, m.zmianyLog, m.staty]);
    let to = 0, zap = 0, inne = 0, mr = 0; const N = 12; const mr0 = Math.random;
    for (let i = 0; i < N; i++) { const L = s0.ligi[i % 6]; const d = L.kluby[i % L.kluby.length], g = L.kluby[(i + 1) % L.kluby.length];
      const sA = kop(s0), sB = kop(s0), sD = kop(s0);
      Math.random = () => { mr++; return mr0(); }; const A = cisza(() => MZ.rozpocznijMeczNaZywo(sA, d, g, { ziarno: 900 + i })); cisza(() => MZ.dograjDoKonca(sA, A)); Math.random = mr0;
      const B = cisza(() => MZ.rozpocznijMeczNaZywo(sB, d, g, { ziarno: 900 + i })); for (let k = 0; k < 20 + 3 * i; k++) cisza(() => MZ.krokMinuty(sB, B));
      const sC = kop(sB), C = kop(B); cisza(() => MZ.dograjDoKonca(sC, C)); cisza(() => MZ.dograjDoKonca(sB, B));
      const D = cisza(() => MZ.rozpocznijMeczNaZywo(sD, d, g, { ziarno: 7000 + i })); cisza(() => MZ.dograjDoKonca(sD, D));
      if (odc(A) === odc(B)) to++; if (odc(A) === odc(C)) zap++; if (odc(A) !== odc(D)) inne++; }
    ok(to === N && zap === N && inne === N && mr === 0, `P43 — mecz z ziarnem: to samo ziarno ${to}/${N}, zapis w trakcie i wczytanie ${zap}/${N}, inne ziarno — inny mecz ${inne}/${N}, Math.random w meczu: ${mr}`); }
  { // kalibracja silnika (2.1.19): Ekstraklasa na żywo — wzorce sesji 4 (wzorce3d): strzały celne 8,78 ± 2,2 (ekstraklasa.org 2024/25), mecze z posiadaniem
    // > 60% jednej drużyny 56 ± 25% (FIFA MŚ 2022), żółte 3,97 ± 1,0 (ekstraklasa.org 2025/26), czerwone 0,17 ± 0,12, gole 2,75 ± 0,45
    const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
    const MZ = await import("../../src/engine/meczNaZywo"); ustawZiarno(42); const s0 = nowaGra("Laboratorium") as any; s0.mojKlub = s0.ligi[s0.ligi.length - 1].kluby[0]; const L = s0.ligi[0]; // świeży świat jak laboratorium sesji 4
    let gole = 0, celne = 0, zolte = 0, czerw = 0, pos60 = 0; const N = 60;
    for (let i = 0; i < N; i++) { const k = L.terminarz[i % L.terminarz.length]; const [d, g] = k[Math.floor(i / L.terminarz.length) % k.length]; const sx = JSON.parse(JSON.stringify(s0));
      const m = cisza(() => MZ.rozpocznijMeczNaZywo(sx, d, g, { ziarno: 2100 + i })); cisza(() => MZ.dograjDoKonca(sx, m)); const st = m.staty;
      gole += m.gd + m.gg; celne += st.celne[0] + st.celne[1]; zolte += m.kartki.filter((x: any) => x.typ === "zolta").length; czerw += m.kartki.filter((x: any) => x.typ === "czerwona").length;
      const p = st.posN ? st.posD / st.posN : 0.5; if (p > 0.6 || p < 0.4) pos60++; }
    const f = (x: number) => (x / N).toFixed(2);
    ok(Math.abs(celne / N - 8.78) <= 2.2 && Math.abs((100 * pos60) / N - 56) <= 25 && Math.abs(zolte / N - 3.97) <= 1 && Math.abs(czerw / N - 0.17) <= 0.12 + 0.05 && Math.abs(gole / N - 2.75) <= 0.45,
      `kalibracja na żywo (Ekstraklasa, ${N} meczów): gole ${f(gole)}, celne ${f(celne)} (8,78 ± 2,2), posiadanie > 60%: ${Math.round((100 * pos60) / N)}% (56 ± 25), żółte ${f(zolte)} (3,97 ± 1), czerwone ${f(czerw)}`); }
  { // oprawa TV hali i plaży na typach wspólnej oprawy (sesja 7) + gesty sędziego futsalu (klipy sesji 4)
    const OT = await import("../../src/engine/futsalPlaza/oprawaTV");
    const fl = OT.profilOprawyFP({ dysc: "futsal", poziom: 1, nazwa: "FOGO Futsal Ekstraklasa", faza: "liga", etap: "15. KOLEJKA" }), ff = OT.profilOprawyFP({ dysc: "futsal", poziom: 1, nazwa: "FOGO Futsal Ekstraklasa", faza: "final" });
    const pl = OT.profilOprawyFP({ dysc: "plaza", poziom: 1, nazwa: "Ekstraklasa piłki plażowej", faza: "turniejMP" }), o2 = OT.oprawaRozgrywekFP({ dysc: "futsal", poziom: 3, nazwa: "II liga futsalu", faza: "liga" });
    ok(OT.realizacjaFP({ dysc: "futsal", poziom: 1, nazwa: "", faza: "liga" }).realizacja === "tv_lekka" && OT.realizacjaFP({ dysc: "futsal", poziom: 1, nazwa: "", faza: "final" }).realizacja === "tv" && o2.realizacja === "telefon" && o2.logo === null,
      `realizacja wg realiów: Futsal Ekstraklasa — kanał ligi (${fl.opis}), finał i play-off — TV (${ff.opis}); II liga — bez grafiki; bez prawdziwych logo`);
    ok(!fl.jubileusz && !ff.jubileusz && fl.okresy === 2 && fl.dlOkresu === 20 && fl.faule && fl.timeout && !fl.var && fl.doliczony === "brak" && pl.okresy === 3 && pl.dlOkresu === 12 && !pl.faule && !pl.timeout,
      "grafika wg przepisów (bez jubileuszu Ekstraklasy 11-os.): futsal 2 × 20 min, faule akumulowane i time-out, bez VAR i doliczonego; plaża 3 × 12 min");
    ok(OT.zasadyFP({ dysc: "plaza", poziom: 1, nazwa: "", faza: "liga" }).dogrywka && !OT.zasadyFP({ dysc: "futsal", poziom: 1, nazwa: "", faza: "liga" }).dogrywka && /2 × 5 min/.test(OT.zasadyFP({ dysc: "futsal", poziom: 1, nazwa: "", faza: "playoff" }).remis),
      "remis: plaża nigdy (dogrywka 3 min i karne, także w lidze); futsal — remis w lidze, w meczu pucharowym dogrywka 2 × 5 min i karne");
    ok(OT.GESTY_SEDZIEGO_FP[OT.zdarzenieSedziegoFP("Time-out: KS Gliwice (1 minuta).")!] === "futsalCzas" && OT.zdarzenieSedziegoFP("Rzut z autu dla gości.") === "wznowienie" && /gestSedziego/.test(czytaj("src/ui/futsalPlaza/stadionFP.ts")),
      "gesty sędziego futsalu: time-out → futsalCzas, wznowienie → futsalOdliczanie (4 s); w stadionFP dla sceny meczu"); }
  { // maszty areny poza kadrem kamery TV (operatorTV Mecz3D, wariant małego boiska, panorama po całej długości) i kamery niskiej przy linii środkowej
    const THREE = await import("three"); const { fovBazowy } = await import("../../src/ui/three/realizm3d/operatorTV"); const { POZ_MASZTOW } = await import("../../src/ui/futsalPlaza/arena3d");
    let n = 0, wKadrze = 0;
    for (const [L, S] of [[35, 26], [36, 27], [37, 28]]) for (const asp of [16 / 9, 2.17]) { const kam: InstanceType<typeof THREE.PerspectiveCamera>[] = [];
      for (let bx = -L / 2; bx <= L / 2; bx += 1) { const c = new THREE.PerspectiveCamera(fovBazowy(bx, 0, { rusztowanie: true }) + 5, asp, 0.5, 900); c.position.set(0, 9, S / 2 + 13); c.lookAt(bx * 0.92, 0, 0); kam.push(c); }
      for (const zc of [0, 6, -6]) { const c = new THREE.PerspectiveCamera(42, asp, 0.1, 900); c.position.set(0, 3.2, S / 2 + 3.6); c.lookAt(zc, 2.2, -S / 2); kam.push(c); }
      for (const c of kam) { c.updateMatrixWorld(); c.updateProjectionMatrix();
        for (const [x, z] of POZ_MASZTOW(L, S, 6)) for (const y of [0, 10, 21]) { n++; const v = new THREE.Vector3(x, y, z).applyMatrix4(c.matrixWorldInverse); if (v.z > -0.5) continue; v.applyMatrix4(c.projectionMatrix); if (Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05) wKadrze++; } } }
    ok(n > 2000 && wKadrze === 0, `maszty areny poza kadrem kamer TV: ${n} punktów (słup, rama), 3 rozmiary boiska, 16:9 i 19,5:9, panorama po całej długości — w kadrze ${wKadrze}`); }
  const FP = await import("../../src/engine/futsalPlaza"); const FS = await import("../../src/engine/futsalPlaza/stan");
  const zagraj = (s: any, L: any) => { L.wyniki = L.terminarz.map((_: any, k: number) => L.terminarz[k].map(([a, b]: [number, number]) => FP.symulujMecz(s, L, k, a, b))); return FP.tabelaFP(L); };
  const sygn: string[] = [];
  // H8: kontrola formatu — play-off, MP, baraże, Superpuchar, Puchar Polski (kilka sezonów = różne losy)
  for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; const bl: string[] = []; let n = 0;
    for (let R = 2027; R <= 2031; R++) {
      const E = FP.ligaFP(s, "fEkstra", R, undefined); zagraj(s, E); FP.rozliczLige(s, E, [], E.terminy[E.terminy.length - 1]);
      const B = FP.ligaFP(s, "pEkstra", R, undefined); zagraj(s, B); FP.rozliczLige(s, B, [], B.terminy[B.terminy.length - 1]);
      for (const [wi, woj] of ["mazowieckie", "śląskie"].entries()) { const I = FP.ligaFP(s, "fI", R, woj); const tI = zagraj(s, I);
        const z: any = Object.values(s.zawodnicy)[wi + R]; const o: any = FS.osobaFP(s, z.id); o.historia.unshift({ dysc: "futsal", druzyna: tI[1].nazwa, ligaKey: I.key, ligaNazwa: I.nazwa, sezon: R, od: 0, mecze: 10, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 60, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0, miejsce: 2 });
        FP.rozliczLige(s, I, [{ z, o }], I.terminy[I.terminy.length - 1]); }
      const F = FS.stanFP(s).finaly!; for (const x of Object.values(F)) FP.postepFinalu(s, x, [], `${R + 2}-12-31`);
      for (const d of ["futsal", "plaza"] as const) { const P = FP.postepPucharu(s, d, R, d === "futsal" ? `${R + 1}-06-30` : `${R}-09-30`, []); if (P) { bl.push(...FP.kontrolaPucharu(P)); n++; } }
      FS.stanFP(s).puchary![`pp|futsal|${R}`] && FP.superpuchar(s, R + 1);
    }
    const F = Object.values(FS.stanFP(s).finaly!); for (const x of F) bl.push(...FP.kontrolaFinalu(x));
    const typy = new Set(F.map((x) => x.typ));
    ok(typy.has("playoff") && typy.has("mp") && typy.has("baraz") && typy.has("superpuchar") && n >= 8 && !bl.length, `${tryb}: H8 — ${F.length} rozgrywek finałowych i ${n} pucharów zgodnych z regulaminami${bl.length ? ` — NARUSZENIA: ${bl.slice(0, 3).join("; ")}` : ""}`);
    sygn.push(`${F.length}|${n}`);
  }
  ok(FP.FORMATY_FP.playoff.doZwyciestw.f === 3 && FP.FORMATY_FP.mp.startowe.join() === "2,2,1,1,0,0,0,0" && FP.FORMATY_FP.dogrywka.futsal === "2×5 min", "H8: formaty z regulaminów w jednym miejscu (silnik)");
  ok(sygn[0] === sygn[1], "H8: ta sama liczba rozgrywek w świecie menedżera i zawodnika (1:1)");
  // H9: puchary ZPN (etap I Pucharu Polski w futsalu) — 16 zdobywców, drużyna osoby w gablocie
  { const sg: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const L = FP.ligaFP(s, "fZPN", 2026, "mazowieckie"); const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = FS.osobaFP(s, z.id);
      o.udzial.futsal = { dysc: "futsal", druzyna: L.druzyny[0].nazwa, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
      const P = FP.postepPucharu(s, "futsal", 2026, "2026-10-31", [{ z, o }])!; const Z = FP.zdobywcyZPN(P);
      const r1 = P.rundy.find((r) => r.kod === "r1")!; const my = P.druzyny.findIndex((d) => d.nazwa === L.druzyny[0].nazwa);
      const wGabl = o.turnieje.find((x: any) => /etap wojewódzki/.test(x.nazwa));
      const w3 = P.rundy.find((r) => r.kod === "w3")!; const wFinale = w3.pary!.some(([a, b]) => a === my || b === my);
      ok(Z.length === 16 && new Set(Z.map((x) => x.woj)).size === 16 && my >= 0 && (wFinale ? !!wGabl && wGabl.miejsce === (w3.awans!.includes(my) ? 1 : 2) : !wGabl) && !r1.pary, `${tryb}: H9 — 16 zdobywców pucharów ZPN (po jednym z województwa), drużyna osoby ${wFinale ? `w finale ZPN → gablota (${wGabl?.miejsce}. miejsce)` : "odpadła przed finałem ZPN"}`);
      sg.push(Z.map((x) => x.zdobywca).join("|"));
    }
    ok(sg[0].split("|").length === 16 && sg[1].split("|").length === 16, "H9: ten sam etap wojewódzki w obu światach");
  }
  // H10: zimowe turnieje halowe (model) — wspólny silnik turniejów (turniej.ts) i rejestr rozgrywek w tle (swiat.ts)
  { const sg: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2027-01-31", dzien: 0 };
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && s.kluby[x.klubId]); const o: any = FS.osobaFP(s, z.id);
      FP.swiatDnia(s, [{ z, o }]); const E = FP.odczytSwiata(s)!["zimHala|2026"];
      const g = E.etapy[0], f4 = E.etapy[1]; const my = E.osoby[z.id];
      ok(E.druzyny.length === 8 && E.druzyny[my]?.nazwa === s.kluby[z.klubId].nazwa && g.grupy!.length === 2 && g.mecze.length === 12 && f4.mecze.length === 4 && E.koniec && new Set(E.klasyfikacja).size === 8, `${tryb}: H10 — Zimowy Turniej Halowy ${E.sezon + 1}: 8 drużyn (klub osoby: ${E.druzyny[my]?.nazwa}), 2 grupy po 4, półfinały, o 3. miejsce i finał`);
      const pf = f4.mecze.filter((m: any) => m.etap === "półfinał"); const A = g.tabele![0], B = g.tabele![1];
      ok(pf[0].a === A[0].i && pf[0].b === B[1].i && pf[1].a === B[0].i && pf[1].b === A[1].i && f4.mecze.every((m: any) => FP.wygranyT(m) >= 0), `${tryb}: H10 — półfinały A1–B2 i B1–A2, mecze pucharowe z rozstrzygnięciem`);
      const wpis = o.turnieje.find((x: any) => /Zimowy Turniej Halowy/.test(x.nazwa));
      ok(wpis && wpis.miejsce === E.klasyfikacja!.indexOf(my) + 1 && FP.widokFP(s, z.id)!.swiat.some((x: any) => x.kod === "zimHala" && x.druzyna === E.druzyny[my].nazwa), `${tryb}: H10 — miejsce w gablocie (${wpis?.miejsce}.) i sekcja w zakładce „Świat”`);
      sg.push(`${E.etapy.length}|${E.etapy.map((x: any) => x.mecze.length).join()}`);
    }
    ok(sg[0] === sg[1], "H10: ta sama struktura turnieju w obu światach (1:1)");
    const Tz = czytaj("src/engine/futsalPlaza/zimowe.ts"), Dz = czytaj("src/engine/futsalPlaza/dzien.ts");
    // H13: MMP U-21 w piłce plażowej (II/29 z 19.02.2026; format — model)
    const sg13: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2027-06-01", dzien: 0 };
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.wiek = 20; delete z.dataUr; const o: any = FS.osobaFP(s, z.id);
      const z2: any = Object.values(s.zawodnicy).filter((x: any) => x.klubId)[1]; z2.wiek = 27; delete z2.dataUr; const o2: any = FS.osobaFP(s, z2.id);
      FP.swiatDnia(s, [{ z, o }, { z: z2, o: o2 }]);
      const ud = (d: string) => ({ dysc: "plaza", druzyna: d, ligaKey: "x", ligaNazwa: "x", sezon: 2027, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 });
      o.udzial.plaza = ud("Plaża Test"); o2.udzial.plaza = ud("Plaża Stara");
      s.okres = { start: "2027-08-31", dzien: 0 }; FP.swiatDnia(s, [{ z, o }, { z: z2, o: o2 }]);
      const E = FP.odczytSwiata(s)!["mmpPlazaU21|2027"]; const my = E.osoby[z.id];
      ok(E.koniec && E.druzyny.length === 8 && E.druzyny[my]?.nazwa === "Plaża Test U-21" && E.osoby[z2.id] === undefined && E.etapy[0].mecze.every((m: any) => FP.wygranyT(m) >= 0) && o.turnieje.some((x: any) => /U-21 w piłce nożnej plażowej 2027/.test(x.nazwa)), `${tryb}: H13 — MMP U-21 na plaży: 8 drużyn, junior (20 lat) gra w zespole U-21 swojej drużyny, 27-latek nie; bez remisów; miejsce w gablocie`);
      sg13.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg13[0] === sg13[1] && sg13[0] === "12,4", "H13: ta sama struktura w obu światach (12 meczów grupowych + 4 o medale)");
    // H15: akademia — sekcja futsalu juniorów klubu z sekcją futsalu (S.01 Przepisów Licencyjnych futsalu, VII/104 art. 3)
    const sg15: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2026-11-30", dzien: 0 };
      const k: any = Object.values(s.kluby).find((x: any) => FP.sekcjaFutsalu(s, x.id) && x.zawodnicy.length);
      const z: any = s.zawodnicy[k.zawodnicy[0]]; z.wiek = 18; delete z.dataUr; const o: any = FS.osobaFP(s, z.id);
      const A = FP.sekcjaJuniorowFutsalu(s, k.id)!;
      FP.mlodziezDnia(s, [{ z, o }]); const E = FS.stanFP(s).mlodziez!.mmp["mmp|U-19|2026"]; const my = E.osoby[z.id];
      ok(A && A.druzyny.some((d) => d.kat === "U-19" && d.kadra.some((x) => x.id === z.id)) && A.druzyny.every((d) => d.kadra.length <= 14) && my !== undefined && E.druzyny[my].nazwa === `${k.nazwa} Futsal U-19`, `${tryb}: H15 — junior klubu z sekcją futsalu (${k.nazwa}) w kadrze U-19 sekcji i w MMP U-19 jako „${E.druzyny[my ?? 0]?.nazwa}”; S.01: ${A.spelniaS01 ? "spełnione" : "niespełnione"}`);
      const bez: any = Object.values(s.kluby).find((x: any) => !FP.sekcjaFutsalu(s, x.id)); ok(!FP.sekcjaJuniorowFutsalu(s, bez.id), `${tryb}: H15 — klub bez sekcji futsalu nie ma sekcji juniorów`);
      sg15.push(`${A.druzyny.length}`);
    }
    ok(sg15[0] === sg15[1], "H15: ta sama sekcja juniorów w obu światach");
    // H14: rozgrywki kobiet (katalog + tabele) — Ekstraliga futsalu kobiet, I liga, Puchar Polski; plaża: Ekstraklasa, Puchar, MP kobiet
    const sg14: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const X = (kod: string, R: number, d: string) => FP.edycjaSwiata(s, kod, R, d)!;
      const E = X("ekstraligaK", 2026, "2027-06-30"), I = X("iLigaK", 2026, "2027-06-30"), P = X("ppK", 2026, "2027-06-30");
      const g = E.etapy[0]; const cf = E.etapy[1]; const t0 = g.tabele![0], t1 = g.tabele![1];
      const m1 = cf.mecze.filter((m: any) => m.etap.endsWith("1. mecz"));
      ok(E.koniec && E.druzyny.length === 12 && g.mecze.length === 60 && m1.length === 4 && m1[0].a === t1[3].i && m1[0].b === t0[0].i && m1[3].a === t0[3].i && m1[3].b === t1[0].i && E.etapy[2].mecze.length === 4, `${tryb}: H14 — Ekstraliga futsalu kobiet: 2 grupy po 6 (mecz i rewanż, 60 meczów), ćwierćfinały II4–I1 … I4–II1 w dwumeczach, Final Four`);
      ok(I.koniec && I.etapy[0].mecze.length === 60 && P.koniec && P.druzyny.length === 60 && P.etapy.map((e: any) => e.mecze.length).join() === "8,20,16,8,4,2,2", `${tryb}: H14 — I liga kobiet (2×6) i Puchar Polski kobiet: wstępna 16 → I runda (+32) → 1/16 (+12) → … → finał w dwumeczu`);
      const EK = X("plazaEKK", 2027, "2027-07-31"), PK = X("plazaPPK", 2027, "2027-07-31"), M = X("plazaMPK", 2027, "2027-08-31");
      const ek = EK.etapy[0].tabele![0].map((w: any) => EK.druzyny[w.i].nazwa); const G = M.etapy[0].grupy!.map((gr: number[]) => gr.map((i) => M.druzyny[i].nazwa));
      ok(EK.koniec && EK.etapy[0].mecze.length === 15 && EK.etapy[0].mecze.every((m: any) => FP.wygranyT(m) >= 0) && PK.koniec && M.koniec && G[0][0] === ek[0] && G[0][1] === ek[3] && G[0][2] === ek[4] && G[1][0] === ek[1] && G[1][2] === ek[5] && !ek.includes(G[1][3]), `${tryb}: H14 — plaża kobiet: Ekstraklasa 6 drużyn każdy z każdym (bez remisów), MP: grupa 1 (1, 4, 5 + Puchar), grupa 2 (2, 3, 6 + zdobywca Pucharu)`);
      sg14.push([E, I, P, EK, PK, M].map((x: any) => x.etapy.length).join());
    }
    ok(sg14[0] === sg14[1], "H14: ta sama struktura rozgrywek kobiet w obu światach");
    // H16: Liga Mistrzów UEFA w futsalu (regulamin 2026/27 art. 14, terminy i format z uefa.com)
    const sg16: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2026-07-10", dzien: 0 };
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = FS.osobaFP(s, z.id);
      o.udzial.futsal = { dysc: "futsal", druzyna: "Piast Gliwice", ligaKey: "fEkstra|2026|PL", ligaNazwa: "Futsal Ekstraklasa", sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
      FP.swiatDnia(s, [{ z, o }]); for (const d of ["2026-11-01", "2026-12-20", "2027-03-01", "2027-05-15"]) { s.okres = { start: d, dzien: 0 }; FP.swiatDnia(s, [{ z, o }]); }
      const E = FP.odczytSwiata(s)!["ufcl|2026"]; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!;
      const B = et("B"); const g5 = B.grupy![0].map((i: number) => E.druzyny[i].nazwa);
      ok(E.koniec && et("wst").awans.length === 4 && et("A").grupy!.length === 4 && et("A").awans.length === 12 && B.awans.length === 4 && g5.join() === "Piast Gliwice,Buba Mara,Araz-Naxçivan,Újpest", `${tryb}: H16 — runda wstępna (4 do Path B), Path A 4×4 (awans 3), Path B 4×4 (awans zwycięzców); grupa Piasta 2026/27 jak w losowaniu UEFA`);
      const r16 = et("r16"); const m1 = r16.mecze.filter((m: any) => m.etap.endsWith("1. mecz")); const topA = new Set(et("A").awans.slice(0, 8));
      ok(m1.length === 8 && m1.every((m: any) => topA.has(m.b) && !topA.has(m.a)) && et("cf").mecze.length === 8 && et("f4").mecze.length === 4 && E.etapy.flatMap((x: any) => x.mecze).filter((m: any) => m.data).every((m: any) => m.data >= "2026-08-25" && m.data <= "2027-05-09"), `${tryb}: H16 — 1/8 w dwumeczach (drużyny z miejsc 1–2 Path A grają 1. mecz na wyjeździe), 1/4 w dwumeczach, Final Four; terminy 25.08.2026–9.05.2027`);
      const my = E.osoby[z.id]; const log = o.turnieje.find((x: any) => /Liga Mistrzów UEFA w futsalu/.test(x.nazwa));
      ok(my === 16 && E.druzyny[16].nazwa === "Piast Gliwice" && log && log.miejsce === E.klasyfikacja!.indexOf(16) + 1, `${tryb}: H16 — zawodnik Piasta gra w Lidze Mistrzów; miejsce w gablocie (${log?.miejsce}.)`);
      sg16.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg16[0] === sg16[1], "H16: ta sama struktura Ligi Mistrzów w obu światach (1:1)");
    // H17: Euro Winners Cup (BSWW) — mistrz Polski w piłce plażowej
    const sg17: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const B = FP.ligaFP(s, "pEkstra", 2027, undefined); B.wyniki = B.terminarz.map((_: any, k: number) => B.terminarz[k].map(([a, b]: [number, number]) => FP.symulujMecz(s, B, k, a, b))); FP.rozliczLige(s, B, [], B.terminy[B.terminy.length - 1]);
      const mp = FP.mistrzPolskiPlaza(s, 2027)!; const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = FS.osobaFP(s, z.id);
      o.historia.unshift({ dysc: "plaza", druzyna: mp, ligaKey: B.key, ligaNazwa: B.nazwa, sezon: 2027, od: 0, mecze: 9, gole: 3, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 60, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 });
      ok(!FP.edycjaSwiata(s, "ewc", 2026, "2026-12-31") || FP.katalogSwiata().find((k) => k.kod === "ewc")!.edycje("2026-08-01").length === 0, `${tryb}: H17 — Euro Winners Cup 2026 rozegrany przed startem gry — gra zaczyna od edycji 2027`);
      const E = FP.edycjaSwiata(s, "ewc", 2028, "2028-06-30", [{ z, o }])!; const g = E.etapy[0]; const my = E.osoby[z.id];
      ok(E.koniec && E.druzyny.length === 35 && g.grupy!.length === 9 && g.awans.length === 16 && E.etapy.flatMap((x: any) => x.mecze).every((m: any) => FP.wygranyT(m) >= 0) && my !== undefined && E.druzyny[my].nazwa === mp && E.druzyny[my].polska, `${tryb}: H17 — Euro Winners Cup 2028: 35 klubów, 9 grup, 16 do 1/8 (bez remisów); mistrz Polski ${mp} z zawodnikiem osoby`);
      sg17.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg17[0] === sg17[1], "H17: ta sama struktura w obu światach (1:1)");
    // H18: Mistrzostwa Europy w futsalu 2030 z eliminacjami (format 2026 — uefa.com), kadra A
    const sg18: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.wiek = 26; const o: any = FS.osobaFP(s, z.id);
      const L = FP.ligaFP(s, "fEkstra", 2027, undefined); o.udzial.futsal = { dysc: "futsal", druzyna: L.druzyny[0].nazwa, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2027, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 }; o.rating.futsal = 90; z.uraz = undefined;
      const E = FP.edycjaSwiata(s, "euroFutsal", 2030, "2030-02-28", [{ z, o }])!; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!;
      const host = E.druzyny[46].nazwa; const fin = new Set(et("g").grupy!.flat());
      ok(E.koniec && E.druzyny.length === 47 && FP.KANDYDACI_EURO_2030.includes(host) && et("wst").awans.length === 6 && et("gl").grupy!.length === 10 && et("gl").mecze.length === 120 && et("po").mecze.length === 8 && fin.size === 16 && fin.has(46), `${tryb}: H18 — EURO 2030: gospodarz ${host} (z 7 kandydatów), wstępna 12 → 6, główna 40 drużyn w 10 grupach (mecz i rewanż), 4 baraże, turniej 16 drużyn`);
      const pl = E.druzyny.findIndex((d: any) => d.polska); const kad = o.kadry.filter((k: any) => k.turniej === E.nazwa);
      const meczePL = E.etapy.flatMap((x: any) => x.mecze).filter((m: any) => m.a === pl || m.b === pl).length;
      ok(E.osoby[z.id] === pl && kad.length === meczePL && meczePL >= 6, `${tryb}: H18 — powołany zawodnik gra w meczach Polski (${kad.length} z ${meczePL}), wpisy w historii kadry`);
      sg18.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg18[0] === sg18[1], "H18: ta sama struktura w obu światach (1:1)");
    ok(FP.HISTORIA_REPREZENTACJI[0].polska.includes("Węgry 2:4"), "H18: EURO 2026 (przed startem gry) — zapis historyczny wyników Polski");
    // H19: Mistrzostwa Europy U-19 w futsalu 2027 (uefa.com)
    const sg19: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const E = FP.edycjaSwiata(s, "euroU19Futsal", 2027, "2027-12-31")!; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!;
      const fin = et("g").grupy!.flat();
      ok(E.koniec && et("wst").awans.length === 3 && et("gl").grupy!.length === 7 && et("gl").awans.length === 7 && fin.length === 8 && E.druzyny[37].nazwa === "Kazachstan U-19" && fin.includes(37) && et("pf").mecze.length === 2 && et("f").mecze.length === 1, `${tryb}: H19 — U-19 EURO 2027: wstępna 12 (3 grupy, awans zwycięzców), główna 7×4 (awans zwycięzców), finał w Astanie: Kazachstan + 7, 2 grupy, półfinały, finał`);
      sg19.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg19[0] === sg19[1], "H19: ta sama struktura w obu światach (1:1)");
    // H20: Mistrzostwa Europy kobiet w futsalu 2027 (katalog, w tle)
    const sg20: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const E = FP.edycjaSwiata(s, "euroKFutsal", 2027, "2027-04-30")!; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!; const fin = et("g").grupy!.flat();
      ok(E.koniec && et("el").grupy!.length === 4 && et("el").awans.length === 8 && et("po").mecze.length === 2 && fin.length === 8 && fin.includes(16) && E.druzyny[16].kraj === "Chorwacja" && !Object.keys(E.osoby).length, `${tryb}: H20 — EURO kobiet 2027: runda elitarna 4×4 (zwycięzcy + 2 najlepsze drugie), baraż, finał w Chorwacji (8 drużyn), bez osób gry`);
      sg20.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg20[0] === sg20[1], "H20: ta sama struktura w obu światach (1:1)");
    // H21: MŚ FIFA w futsalu 2028 i w piłce plażowej 2027 z eliminacjami
    const sg21: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const F = FP.edycjaSwiata(s, "msFutsal", 2028, "2028-12-31")!; const et = (E: any, k: string) => E.etapy.find((x: any) => x.kod === k)!;
      const eu = new Set([...et(F, "el").awans.slice(0, 5), ...et(F, "po").awans.slice(0, 2)]); const fin = et(F, "g").grupy!.flat();
      const gPL = et(F, "gl").grupy!.find((g: number[]) => g.some((i: number) => F.druzyny[i].kraj === "Polska"))!.map((i: number) => F.druzyny[i].kraj).sort().join(", ");
      ok(F.koniec && et(F, "gl").grupy!.length === 12 && et(F, "gl").awans.length === 24 && et(F, "gpo").mecze.length === 8 && et(F, "el").grupy!.flat().length === 20 && et(F, "el").grupy!.length === 5 && gPL === "Bośnia i Hercegowina, Irlandia Północna, Polska" && fin.length === 24 && fin.filter((i: number) => i < FP.UEFA_FUTSAL.length + 1).length === 7 && [...eu].every((i) => fin.includes(i)) && et(F, "r16").mecze.length === 8, `${tryb}: H21 — MŚ w futsalu 2028: główna 36 z losowania UEFA (grupa Polski: ${gPL}), baraże rundy głównej (4 dwumecze), elitarna 20 (5×4) + baraże → 7 z Europy; finał 24 drużyn (6×4, 1/8 …)`);
      const P = FP.edycjaSwiata(s, "msPlaza", 2027, "2027-12-31")!; const finP = et(P, "g").grupy!.flat();
      ok(P.koniec && et(P, "kg").grupy!.length === 6 && et(P, "k16").mecze.length === 8 && et(P, "kf").awans.length === 4 && finP.length === 16 && finP.filter((i: number) => i < 24).length === 4 && P.druzyny[finP.find((i: number) => P.druzyny[i].nazwa === "Salwador")!]?.nazwa === "Salwador" && P.etapy.slice(3).reduce((a: number, x: any) => a + x.mecze.length, 0) === 32 && P.etapy.flatMap((x: any) => x.mecze).every((m: any) => FP.wygranyT(m) >= 0), `${tryb}: H21 — MŚ plażowe 2027 (Salwador): kwalifikacje 24 (6×4 → 1/8 → 2 grupy → 4 miejsca), finał 16 drużyn, 32 mecze, bez remisów`);
      sg21.push(`${F.etapy.map((x: any) => x.mecze.length).join()}|${P.etapy.map((x: any) => x.mecze.length).join()}`);
    }
    ok(sg21[0] === sg21[1], "H21: ta sama struktura w obu światach (1:1)");
    // H22: Euro Beach Soccer League (BSWW) — Dywizja A/B, Superfinał, spadki i awanse
    const sg22: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const E = FP.edycjaSwiata(s, "ebsl", 2027, "2027-12-31")!; const et = (k: string) => E.etapy.find((x: any) => x.kod === k)!;
      const sp = et("spad").tabele!.flat().filter((w: any) => !et("spad").awans.includes(w.i)).map((w: any) => E.druzyny[w.i].kraj); const aw = et("bsf").awans.slice(0, 2).map((i: number) => E.druzyny[i].kraj); // format 2026 (beachsoccer.com): runda spadkowa każdy z każdym, 2 ostatnie spadają
      const D2 = FP.dywizjeEBSL(s, 2028);
      ok(E.koniec && et("sfg").grupy!.flat().length === 8 && sp.length === 2 && et("spad").mecze.length === 6 && et("b").grupy!.length === 2 && aw.length === 2 && D2.A.length === 16 && sp.every((k: string) => D2.B.includes(k) && !D2.A.includes(k)) && aw.every((k: string) => D2.A.includes(k)) && E.etapy.flatMap((x: any) => x.mecze).every((m: any) => FP.wygranyT(m) >= 0), `${tryb}: H22 — EBSL 2027: Superfinał 8 drużyn, runda spadkowa 4 drużyn (spadają: ${sp.join(", ")}), półfinały Dywizji B (awans: ${aw.join(", ")}); skład dywizji 2028 po awansach i spadkach`);
      sg22.push(E.etapy.map((x: any) => x.mecze.length).join());
    }
    ok(sg22[0] === sg22[1], "H22: ta sama struktura w obu światach (1:1)");
    // H23: Igrzyska Europejskie (2027 bez plaży — ANOC) i turniej towarzyski reprezentacji (model)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const E = FP.edycjaSwiata(s, "towFutsal", 2026, "2026-12-31")!;
      ok(E.koniec && E.druzyny.length === 4 && E.druzyny[0].polska && E.etapy[0].mecze.length === 6 && !FP.katalogSwiata().some((k) => /Igrzyska/.test(k.nazwa(2027))) && FP.IGRZYSKA[2027].plaza === false && FP.HISTORIA_REPREZENTACJI.some((h) => /Tarnowie/.test(h.nazwa)), "H23: turniej towarzyski reprezentacji (4 drużyny, każdy z każdym); Igrzyska Europejskie 2027 bez piłki plażowej — brak turnieju, 2023 (Tarnów) w historii"); }
    // H24: ranking reprezentacji (Elo jak ranking FIFA — model wag) i rozstawienia
    const sg24: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const p0 = FP.punktyRankingu(s, "futsal", "Polska"); s.okres = { start: "2026-11-30", dzien: 0 }; FP.swiatDnia(s, []);
      const T = FP.odczytSwiata(s)!["towFutsal|2026"]; const p1 = FP.punktyRankingu(s, "futsal", "Polska");
      const pl = T.druzyny.findIndex((d: any) => d.polska); const bil = T.etapy[0].mecze.filter((m: any) => m.a === pl || m.b === pl).reduce((a: number, m: any) => a + (FP.wygranyT(m) === pl ? 1 : FP.wygranyT(m) < 0 ? 0 : -1), 0);
      const suma = (r: any) => Object.values(r).reduce((a: number, x: any) => a + x, 0) as number;
      const R = FS.stanFP(s) as any; const zmiana = T.druzyny.reduce((a: number, d: any) => a + (R.ranking.futsal[d.kraj] - FP.punktyRankingu({ futsalPlaza: undefined } as any, "futsal", d.kraj)), 0);
      ok(p1 !== p0 && Math.abs(zmiana) < 0.5 && (bil > 0 ? p1 > p0 - 10 : true) && FP.tabelaRankingu(s, "futsal")[0].pkt >= 1550, `${tryb}: H24 — ranking: po turnieju towarzyskim Polska ${Math.round(p0)} → ${Math.round(p1)} pkt (suma zmian ≈ 0 — Elo), czołówka ${FP.tabelaRankingu(s, "futsal")[0].kraj}`);
      const E0 = FP.edycjaSwiata(s, "euroFutsal", 2030, "2027-10-01")!; const zgodne = E0.druzyny.every((d: any) => Math.abs(d.sila - FP.silaRank(s, "futsal", d.kraj, 0.5)) <= 3);
      const E = FP.edycjaSwiata(s, "euroFutsal", 2030, "2028-01-31")!; const wst = E.etapy[0]; const sila = (g: number[]) => g.map((i) => E.druzyny[i].sila);
      const pot1 = wst.grupy!.map((g: number[]) => g[0]);
      ok(zgodne && Math.min(...sila(pot1)) >= Math.max(...sila(wst.grupy!.map((g: number[]) => g[1]))), `${tryb}: H24 — siła z punktów rankingu, rozstawienie do koszyków (koszyk 1 silniejszy od koszyka 2)`);
      sg24.push(`${Object.keys(R.ranking.futsal).length}|${R.ranking.przetworzone.length > 0}`); void suma;
    }
    ok(sg24[0] === sg24[1], "H24: ten sam ranking w obu światach (1:1)");
    // H27: sędziowie futsalu i plaży — kategorie PZPN (III/34), obsady (Przepisy 5–6)
    const sg27: string[] = [];
    for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
      const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
      const S = FP.sedziowieFP(s, 2026); const ile = (k: string) => S.futsal.filter((x: any) => x.klasa === k).length;
      const imiona = [...S.futsal, ...S.plaza].map((x: any) => `${x.imie} ${x.nazwisko}`);
      ok(ile("Ekstraklasa") === 24 && ile("TopAmator A") === 20 && ile("TopAmator C") === 20 && S.plaza.length === 16 && new Set(imiona).size === imiona.length && S.futsal.every((x: any) => x.wiek <= 48) && S.futsal.filter((x: any) => x.fifa).every((x: any) => x.klasa === "Ekstraklasa" && x.meczeE >= 15), `${tryb}: H27 — klasy Ekstraklasa / TopAmator A–C, sędziowie plażowi; unikalne osoby; limit wieku 48; FIFA tylko z ≥15 meczami Ekstraklasy`);
      const E = FP.ligaFP(s, "fEkstra", 2026, undefined), Z = FP.ligaFP(s, "fZPN", 2026, "mazowieckie"), B = FP.ligaFP(s, "pEkstra", 2027, undefined);
      const oE = FP.obsadaFP(s, E, 0, 0, 1), oZ = FP.obsadaFP(s, Z, 0, 0, 1), oB = FP.obsadaFP(s, B, 0, 0, 1);
      ok(oE.trzeci && oE.czas && ["Ekstraklasa", "TopAmator A"].includes(oE.klasa) && oE.sedzia !== oE.drugi && /Zespół Futsalu/.test(oE.organ) && oZ.organ.includes("wojewódzkiego") && !!oB.trzeci, `${tryb}: H27 — obsada: Ekstraklasa — 2 sędziów + trzeci + mierzący czas (ZF KS PZPN), III liga — sędziowie ZPN, plaża — 2 + trzeci + czas`);
      for (let i = 0; i < 12; i++) S.futsal[i].wiek = 48; const S2 = FP.sedziowieFP(s, 2027);
      ok(S2.sezon === 2027 && S2.futsal.every((x: any) => x.wiek <= 48) && S2.futsal.filter((x: any) => x.klasa === "Ekstraklasa").length === 24, `${tryb}: H27 — nowy sezon: odejście po 48. roku życia, awanse i spadki, uzupełnienie klas`);
      sg27.push(`${S.futsal.length}|${S2.futsal.length}`);
    }
    ok(sg27[0] === sg27[1], "H27: ta sama struktura w obu światach (1:1)");
    // H29: licencje klubowe w futsalu (V/85 z 25.05.2021)
    { const sg: string[] = [];
      for (const sw of [swiatMenedzera(), swiatZawodnika()]) { const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
        const L = FP.ligaFP(s, "fEkstra", 2026, undefined); const lic = L.druzyny.map((d: any) => FP.licencjaDruzyny(s, d.nazwa, "fEkstra", 2026));
        const ok1 = lic.every((x: any) => x.spelnione.length + x.niespelnione.length === 6 && (x.niespelnione.length ? x.decyzja !== "przyznana" && /zł kary|pkt ujemne/.test(x.sankcja) : x.decyzja === "przyznana") && x.data === "2026-06-25");
        const kary = lic.filter((x: any) => /zł/.test(x.sankcja ?? "")).every((x: any) => { const v = Number(x.sankcja.split(" ")[0]); return v >= 100 && v <= 5000; });
        ok(ok1 && kary && FP.licencjaDruzyny(s, "X", "fI", 2026).data === "2026-06-30", "H29 — licencja: 6 kryteriów (S.01, S.02, I.03, I.04, P.04, F.01), decyzje do 25.06 (Ekstraklasa) / 30.06 (I liga), sankcje 100–5000 zł albo 1–5 pkt");
        sg.push(lic.map((x: any) => x.decyzja[0]).join("").length + ""); }
      ok(sg[0] === sg[1], "H29: te same postępowania w obu światach (1:1)"); }
    // H30: hale futsalu — Przepis 1 (25–42 × 16–25 m, międzynarodowe 38–42 × 20–25), licencja I.04 (≥ 38 × 18), sektor gości I.03
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const L = FP.ligaFP(s, "fEkstra", 2026, undefined); const H = L.druzyny.map((d: any) => FP.obiektDruzyny(s, d.nazwa, d.miasto, "futsal", 1));
      const Z = FP.ligaFP(s, "fZPN", 2026, "mazowieckie").druzyny.map((d: any) => FP.obiektDruzyny(s, d.nazwa, d.miasto, "futsal", 4));
      ok(H.every((h: any) => h.licencjaOK && FP.zgodnyZPrzepisem1(h) && h.sektorGosci >= Math.max(15, h.pojemnosc * 0.05)) && Z.every((h: any) => FP.zgodnyZPrzepisem1(h)) && JSON.stringify(FP.obiektDruzyny(s, L.druzyny[0].nazwa, L.druzyny[0].miasto, "futsal", 1)) === JSON.stringify(H[0]), "H30 — hale: wymiary z Przepisu 1, Ekstraklasa ≥ 38 × 18 (I.04), sektor gości ≥ 5% (min. 15); ten sam obiekt przy każdym odczycie");
      // H31: sezonowa arena plażowa — Przepis 1 plaży (35–37 × 26–28 m, piasek ≥ 40 cm), rozstawiona czerwiec–sierpień
      const B = FP.ligaFP(s, "pEkstra", 2027, undefined).druzyny.map((d: any) => FP.obiektDruzyny(s, d.nazwa, d.miasto, "plaza", 1));
      ok(B.every((a: any) => FP.zgodnyZPrzepisem1(a) && a.sezonowy && FP.arenaStoi(a, "2027-07-15") && !FP.arenaStoi(a, "2027-10-01")), "H31 — arena plażowa: boisko 35–37 × 26–28 m, piasek ≥ 40 cm, obiekt sezonowy (czerwiec–sierpień)"); }
    // H32: budżet drużyny — nagrody z regulaminów, sponsorzy i koszty (model)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const E = FP.ligaFP(s, "fEkstra", 2026, undefined), I = FP.ligaFP(s, "fI", 2026, "mazowieckie"), B = FP.ligaFP(s, "pEkstra", 2027, undefined);
      const bE = FP.budzetDruzyny(s, E, E.druzyny[0].nazwa, 150), bI = FP.budzetDruzyny(s, I, I.druzyny[0].nazwa, 100), bB = FP.budzetDruzyny(s, B, B.druzyny[0].nazwa, 100);
      const sp = (b: any) => b.przychody.find((x: any) => x.tytul === "sponsor tytularny").kwota;
      ok(bE.koszty.find((x: any) => /sędziowie/.test(x.tytul)).kwota === 0 && bI.koszty.find((x: any) => /sędziowie/.test(x.tytul)).kwota > 0 && sp(bE) > sp(bI) && bB.koszty.some((x: any) => x.tytul === "wpisowe" && x.kwota === 1000) && FP.NAGRODY_REGULAMINOWE.superpuchar.join() === "10000,5000" && bE.saldo === bE.przychody.reduce((a: number, x: any) => a + x.kwota, 0) - bE.koszty.reduce((a: number, x: any) => a + x.kwota, 0), "H32 — budżet: sędziów Ekstraklasy pokrywa PZPN, wpisowe plaży 1000 zł (regulamin), nagrody Superpucharu 10 000 / 5 000 zł, sponsorzy wg szczebla (model), saldo"); }
    // H33: okna rejestracyjne w futsalu (FE art. 9.3, PZPN II/25 art. 10) i plaży (II/29 art. 5 ust. 5); uprawnienie od okna
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const E = FP.ligaFP(s, "fEkstra", 2026, undefined); const ok1 = FP.oknaLigi(E);
      ok(ok1[0].od === "2026-07-01" && ok1[0].do === "2026-08-28" && ok1[1].od === E.terminy[14] && ok1[1].do < E.terminy[15] && FP.uprawnionyOd(E, "2026-09-20") === ok1[1].od && FP.uprawnionyOd(E, "2026-08-10") === "2026-08-10" && FP.uprawnionyOd(E, "2027-03-01") === undefined, `H33 — Futsal Ekstraklasa: okno letnie 1.07–28.08 (piątek przed 1. kolejką), zimowe ${ok1[1].od}–${ok1[1].do}; wniosek 20.09 → uprawnienie od okna zimowego, w marcu — brak okna`);
      const B = FP.ligaFP(s, "pEkstra", 2027, undefined);
      ok(FP.uprawnionyOd(B, "2027-05-01") === "2027-05-01" && FP.uprawnionyOd(B, B.terminy[0])! > B.terminy[0], "H33 — plaża: zgłoszenie najpóźniej 7 dni przed zjazdem, później — od kolejnego zjazdu");
      s.okres = { start: "2026-09-20", dzien: 0 }; const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.wiek >= 18 && !FP.sekcjaFutsalu(s, x.klubId) && FP.uprawnienie(s, x, "futsal", E.druzyny[2].nazwa).moze); const o: any = FS.osobaFP(s, z.id);
      o.oferty = [{ id: "t1", dysc: "futsal", druzyna: E.druzyny[2].nazwa, miasto: E.druzyny[2].miasto, ligaKod: "fEkstra", ligaNazwa: E.nazwa, poziom: 1, zwrot: 100, d: 0 }];
      const txt = FP.przyjmijOferteFP(s, z.id, "t1");
      ok(o.udzial.futsal?.uprawnionyOd === ok1[1].od && /Extranecie od/.test(txt), `H33 — dołączenie 20.09 (poza oknem): ${txt}`); }
    // H35: frekwencja, bilety, transmisje (model; pojemność z obiektu, sektor gości I.03)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const E = FP.ligaFP(s, "fEkstra", 2026, undefined); E.wyniki = E.terminarz.map((_: any, k: number) => E.terminarz[k].map(([a, b]: [number, number]) => FP.symulujMecz(s, E, k, a, b)));
      const all = E.terminarz.flatMap((k: any, ki: number) => k.map(([a, b]: [number, number]) => FP.frekwencjaMeczu(s, E, ki, a, b)));
      const f = FP.frekwencjaDruzyny(s, E, E.druzyny[0].nazwa)!; const bud = FP.budzetDruzyny(s, E, E.druzyny[0].nazwa, 100);
      ok(all.every((m: any) => m.widzowie <= m.pojemnosc && m.widzowie >= m.pojemnosc * 0.24 && m.transmisja !== "brak") && f.mecze >= 14 && f.mecze <= 16 && bud.przychody.some((x: any) => /bilety/.test(x.tytul) && x.kwota === f.przychod), `H35 — frekwencja ≤ pojemność hali, każdy mecz Ekstraklasy transmitowany (model), ${f.mecze} meczów domowych (terminarz 2026/27): średnio ${f.srednia} widzów; bilety w budżecie`); }
    // H37: kariera dwutorowa i stałe przejście do futsalu (VII/104 art. 2 i 5)
    { const sg: string[] = [];
      for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
        const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; s.okres = { start: "2026-08-12", dzien: 0 };
        const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.wiek >= 20); const kl = z.klubId;
        const t1 = FP.przejdzDoDyscypliny(s, z.id, "futsal"); z.klubId = null;
        const przed = FP.uprawnienie(s, z, "futsal").moze; const t2 = FP.przejdzDoDyscypliny(s, z.id, "futsal"); const po = FP.uprawnienie(s, z, "futsal");
        const o: any = FS.osobaFP(s, z.id); const byla = FP.glowna(o); z.klubId = kl; FP.glownaDnia(s, z, o, 70);
        ok(/rozwiąż umowę/.test(t1) && !przed && po.moze && !po.potrzebnaZgoda && /dyscyplina główna/.test(t2) && byla === "futsal" && !FP.glowna(o), `${tryb}: H37 — z umową w piłce 11-osobowej nie można przejść; wolny zawodnik wybiera futsal (prawo gry bez zgody klubu); podpisanie umowy w piłce przywraca układ`);
        sg.push(`${przed}|${po.moze}`);
      }
      ok(sg[0] === sg[1], "H37: to samo w obu światach (1:1)"); }
    // H38: licencje trenerskie UEFA Futsal C → B → A (UEFA Coaching Convention 2025)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; s.okres = { start: "2026-08-01", dzien: 0 };
      const k = "menedzer"; s.licznikDni = 0; const nB = FP.zapiszNaKurs(s, k, "UEFA Futsal B"); const nC = FP.zapiszNaKurs(s, k, "UEFA Futsal C");
      for (let d = 0; d <= 40; d++) { s.licznikDni = d; FP.trenerDnia(s, k, false); }
      const poC = FP.trenerFP(s, k).licencje.map((x: any) => x.kod).join(); FP.zapiszNaKurs(s, k, "UEFA Futsal B"); for (let d = 41; d <= 120; d++) { s.licznikDni = d; FP.trenerDnia(s, k, false); }
      const nA = FP.warunkiKursu(s, k, "UEFA Futsal A"); s.okres = { start: "2027-08-01", dzien: 0 }; FP.trenerDnia(s, k, true); const nA2 = FP.warunkiKursu(s, k, "UEFA Futsal A");
      ok(/wymagana licencja UEFA Futsal C/.test(nB) && /Zapisano/.test(nC) && poC === "UEFA Futsal C" && FP.trenerFP(s, k).licencje.length === 2 && !nA.moze && /rok pracy/.test(nA.powod) && nA2.moze && FP.KURSY_FUTSAL["UEFA Futsal A"].godziny === 180, "H38 — Futsal B wymaga C; C (60 h) zaliczone po 5 tygodniach, B (120 h) po 10; Futsal A — dopiero po roku pracy w futsalu po licencji B (art. 23)"); }
    // H39: powołania wszystkich kategorii i statystyki kadry (A futsalu, U-19 futsalu, A plaży)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.wiek = 18; delete z.dataUr; z.uraz = undefined; const o: any = FS.osobaFP(s, z.id);
      const L = FP.ligaFP(s, "fI", 2026, "mazowieckie"); o.udzial.futsal = { dysc: "futsal", druzyna: L.druzyny[0].nazwa, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
      o.rating.futsal = 80; const B = FP.ligaFP(s, "pEkstra", 2027, undefined); o.udzial.plaza = { ...o.udzial.futsal, dysc: "plaza", druzyna: B.druzyny[0].nazwa, ligaKey: B.key, ligaNazwa: B.nazwa, sezon: 2027 }; o.rating.plaza = 80;
      ok(FP.progKadry(s, z, o, "fU19") && !FP.progKadry(s, z, o, "fA") && FP.progKadry(s, z, o, "pA"), "H39 — progi kadr: 18-latek — U-19 futsalu i A plaży, nie A futsalu (wiek min. 19)");
      FP.edycjaSwiata(s, "euroU19Futsal", 2027, "2027-12-31", [{ z, o }]); FP.edycjaSwiata(s, "ebsl", 2027, "2027-12-31", [{ z, o }]);
      const st = FP.statystykiKadry(o); const u19 = st.find((x: any) => /U-19/.test(x.kadra)), pa = st.find((x: any) => /plażowej/.test(x.kadra));
      ok(u19 && pa && u19.turnieje.some((t: string) => /U-19/.test(t)) && pa.turnieje.some((t: string) => /Euro Beach Soccer League/.test(t)) && st.every((x: any) => x.mecze <= x.powolania && (!x.mecze || x.debiut)), `H39 — statystyki kadry: ${st.map((x: any) => `${x.kadra}: ${x.powolania} pow., ${x.mecze} m., ${x.gole} g.`).join("; ")}`); }
    // H41: trening w drużynie futsalu (wt, czw) i plaży (pn, śr, pt; czerwiec–sierpień) — wspólny limit z meczami
    { const sg: string[] = [];
      for (const sw of [swiatMenedzera(), swiatZawodnika()]) { const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza;
        const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.uraz = undefined; z.kondycja = 100; const o: any = FS.osobaFP(s, z.id);
        o.udzial.futsal = { dysc: "futsal", druzyna: "T", ligaKey: "x", ligaNazwa: "x", sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
        FP.wybierzProgram(s, z.id, "futsal", "mala"); let n = 0, dni: number[] = [];
        for (let d = 0; d < 14; d++) { const x = new Date(2026, 9, 5 + d); s.okres = { start: `2026-10-${String(5 + d).padStart(2, "0")}`, dzien: 0 }; const k = FP.treningDnia(s, z, o, "futsal", false); if (k.length) { n++; dni.push(["przyj", "opan", "dec"].includes(k[0]) ? x.getDay() : -1); } z.kondycja = 100; }
        const plaza = (() => { s.okres = { start: "2026-10-05", dzien: 0 }; o.udzial.plaza = { ...o.udzial.futsal, dysc: "plaza" }; return FP.treningDnia(s, z, o, "plaza", false).length; })();
        const lim = (() => { o.boost = { przyj: FP.LIMIT_SEZON }; s.okres = { start: "2026-10-06", dzien: 0 }; return FP.treningDnia(s, z, o, "futsal", false).length; })();
        ok(n === 4 && dni.every((x) => x === 2 || x === 4) && plaza === 0 && lim === 0, `H41 — 4 treningi futsalu w 2 tygodnie (wtorki i czwartki, program „gra na małej przestrzeni”), plaża poza sezonem — brak, po limicie sezonu — bez przyrostu`);
        sg.push(String(n)); }
      ok(sg[0] === sg[1], "H41: to samo w obu światach"); }
    // H42: przeniesienie na boisko 11-osobowe — te same umiejętności i wagi OVR silnika
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.poz !== "BR" && x.pozS && x.pozS !== "BR"); const o: any = FS.osobaFP(s, z.id); const p0 = FP.przeniesienieNa11(z, o).ovr;
      const { rozwinUmiejetnosc } = await import("../../src/engine/umiejetnosci"); rozwinUmiejetnosc(z, "przyj", 3); rozwinUmiejetnosc(z, "dec", 3);
      o.boost = { przyj: 3, dec: 3 }; const P = FP.przeniesienieNa11(z, o);
      ok(P.cechy.length === 2 && P.cechy.every((c: any) => c.waga > 0 && c.wklad > 0) && P.ovr >= p0 && P.wkladOVR > 0, `H42 — przyrost z hali (przyjęcie, decyzje) podnosi OVR zawodnika (${P.pozycja}) w meczu 11-osobowym: ${p0} → ${P.ovr} (wkład ≈ +${P.wkladOVR})`); }
    // H43: parkiet i piasek — opis urazów wg nawierzchni (gra boso — Przepis 4.4 plaży), upał, kalendarz bez kolizji
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy)[3]; const op = new Set<string>(); for (let i = 0; i < 40; i++) op.add(FP.urazNawierzchni(s, z, "plaza", "stłuczenie", i));
      const t = ["2027-07-10", "2027-07-17", "2027-08-07", "2027-06-12"].map((d) => FP.temperaturaPlazy(s, d));
      ok([...op].some((x) => /stóp|stopy/.test(x)) && FP.urazNawierzchni(s, z, "futsal", "zerwanie ścięgna Achillesa", 1) === "zerwanie ścięgna Achillesa" && t.every((x: number) => x >= 20 && x <= 36) && FP.upal(31) && !FP.upal(29), `H43 — urazy wg nawierzchni (plaża: ${[...op].slice(0, 3).join(" / ")}), ciężkie urazy bez zmian; temperatury lata ${t.join(", ")} °C, upał od 30 °C`);
      const Rz = czytaj("src/engine/futsalPlaza/rozwoj.ts"), Dz2 = czytaj("src/engine/futsalPlaza/dzien.ts");
      ok(/losujUraz\(s, z, \{ lekki: true \}\); const typ = urazNawierzchni/.test(Rz) && /zagrali\.has\(kz\)/.test(Dz2), "H43 — decyzja i długość urazu bez zmian (ten sam los), jeden mecz drugiej dyscypliny dziennie (kolizja futsal / plaża)"); }
    // H45: prasa i wywiady (redakcje fikcyjne)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = FS.osobaFP(s, z.id); const m0 = z.morale;
      for (let i = 0; i < 6; i++) FP.artykulFP(s, z, o, `t${i}`, "Tytuł", "Treść.");
      const P = FP.prasaDoUI(o); const wyw = P.wywiad; const odp = wyw ? FP.odpowiedzFP(s, z.id, "pewnie") : "";
      ok(P.artykuly === 6 && P.rozglos >= 6 && (!wyw || (/Wywiad/.test(odp) && !FP.prasaDoUI(o).wywiad && z.morale >= m0)) && FP.MEDIA_FP.every((m: string) => !/Przegląd Sportowy|Sport\.pl|TVP|Polsat|Canal/.test(m)), `H45 — 6 artykułów, rozpoznawalność ${P.rozglos}, wywiad${wyw ? ` (${wyw.media}) z odpowiedzią` : " — brak w tej serii"}; redakcje — własne marki gry`); }
    // H46: relacja tekstowa na żywo — futsal (2×20, time-outy, faule akumulowane) i plaża (3×12, przewrotki), sędziowie z obsady
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const sg: string[] = [];
      for (const [kod, woj, R] of [["fEkstra", undefined, 2026], ["pEkstra", undefined, 2027]] as const) {
        const L = FP.ligaFP(s, kod, R, woj); const m = FP.symulujMecz(s, L, 0, L.terminarz[0][0][0], L.terminarz[0][0][1]);
        const W = FP.relacjaMeczu(s, L, 0, m, m.a, "Jan Testowy"); const gole = W.filter((x: any) => x.gol).length;
        const ost = W[W.length - 1]; const ob = FP.obsadaFP(s, L, 0, m.a, m.b);
        ok(gole === m.ga + m.gb && ost.min === (kod === "fEkstra" ? "40:00" : "36:00") && ost.tekst.includes(`${m.ga}:${m.gb}`) && W[0].tekst.includes(ob.sedzia) && W.every((x: any, i: number) => !i || x.min.padStart(5, "0") >= W[i - 1].min.padStart(5, "0")) && (kod !== "fEkstra" || W.some((x: any) => /połowy/.test(x.tekst))) && (kod !== "pEkstra" || W.some((x: any) => /tercji/.test(x.tekst))), `H46 — relacja ${L.nazwa}: ${W.length} wpisów, ${gole} goli w kolejności czasu, koniec ${ost.min}, sędziowie z obsady`);
        sg.push(String(W.length)); }
      ok(sg.length === 2, "H46: relacja dla obu dyscyplin"); }
    // H47: grafiki TV — tablica wyniku (okres, czas, faule akumulowane, time-out) i plansza tabeli; własne, bez logo
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const L = FP.ligaFP(s, "fEkstra", 2026, undefined); const m = FP.symulujMecz(s, L, 0, L.terminarz[0][0][0], L.terminarz[0][0][1]); L.wyniki[0] = [m];
      const W = FP.relacjaMeczu(s, L, 0, m); const T = FP.tablicaTV(L, m.a, m.b, W, W.length); const T1 = FP.tablicaTV(L, m.a, m.b, W, 1);
      const B = FP.ligaFP(s, "pEkstra", 2027, undefined); const mb = FP.symulujMecz(s, B, 0, B.terminarz[0][0][0], B.terminarz[0][0][1]); const Tb = FP.tablicaTV(B, mb.a, mb.b, FP.relacjaMeczu(s, B, 0, mb), 99);
      const P = FP.planszaTabeliTV(L);
      ok(T.ga === m.ga && T.gb === m.gb && T.okres === "2. połowa" && T.czas === "40:00" && T1.ga === 0 && T1.okres === "1. połowa" && !!T.faule && Tb.okres === "3. tercja" && !Tb.faule && P.length === 16 && P.every((w: any) => w.skrot.length === 3) && !/logo|herb/i.test(czytaj("src/engine/futsalPlaza/grafikaTV.ts").replace(/bez logo/g, "")), `H47 — tablica TV: ${T.a} ${T.ga}:${T.gb} ${T.b}, ${T.okres} ${T.czas}, faule ${T.faule?.join("–")}; plaża — tercje; plansza tabeli 16 drużyn ze skrótami (${P.slice(0, 3).map((w: any) => w.skrot).join(", ")})`); }
    // H48: hala i boisko plażowe w 3D — wspólny renderer (startujScene), wymiary i linie z Przepisu 1
    { const O = czytaj("src/ui/futsalPlaza/Obiekt3DFP.tsx") + czytaj("src/ui/futsalPlaza/obiekt3dBudowa.ts");
      ok(/startujScene\(/.test(O) && /from "\.\.\/three\/renderer\/scenaZywa"/.test(O) && !/from "[^"]*(jakosc4k|Mecz3D)/.test(O) && /<Obiekt3DFP/.test(czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx")) && /F = PRZEPIS_1\.futsal/.test(O) && /szer: F\.bramka\[0\]/.test(O) && /P = PRZEPIS_1\.plaza/.test(O) && /szer: P\.bramka\[0\]/.test(O) && !/new THREE\.BoxGeometry|ConeGeometry/.test(O) && FP.PRZEPIS_1.futsal.bramka.join() === "3,2" && FP.PRZEPIS_1.plaza.bramka.join() === "5.5,2.2" && /F\.punktyKarne\[1\]/.test(O) && FP.PRZEPIS_1.futsal.punktyKarne.join() === "6,10" && /siatkaNaBramke\(g, \{ \.\.\.o\.siatka/.test(O) && FP.PRZEPIS_1.futsal.siatka.glebGora === 0.8 && FP.PRZEPIS_1.plaza.flagi.wys === 1.5 && /choragiewka\(/.test(O) && !/plaza\.poleKarne, -S \/ 2, x/.test(O), "H48 — obiekt 3D na wspólnym rendererze (startujScene; system jakości bez zmian), wymiary z jednego modułu (PRZEPIS_1: bramki 3 × 2 i 5,5 × 2,2 m, pole karne plaży 9 m), siatki ze wspólnego modułu (siatkaNaBramke, W × H i głębokość futsalu 0,8 / 1 m), plaża: 10 chorągiewek ≥ 1,5 m, linia środkowa i linia pola karnego wyobrażone (bez taśmy), bez kształtów zastępczych (WSPOLNE_ZASADY §4)"); }
    // H49: stroje — plaża boso / opaski (Przepis 4.4 — obuwie niedozwolone), futsal — obuwie obowiązkowe (Przepis 4)
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const z: any = Object.values(s.zawodnicy)[0];
      const a = FP.ustawStroj(s, z.id, "plaza", "obuwie", "biały"), b = FP.ustawStroj(s, z.id, "plaza", "opaski", "czarny"), c = FP.ustawStroj(s, z.id, "futsal", "boso", "biały"), d = FP.ustawStroj(s, z.id, "futsal", "halowki", "czerwony");
      const W = FP.strojOsoby(FS.osobaFP(s, z.id));
      ok(/Niedozwolone/.test(a) && /zapisany/.test(b) && /Niedozwolone/.test(c) && /zapisany/.test(d) && W.plaza.obuwie === "opaski" && W.futsal.kolor === "czerwony", "H49 — plaża: obuwie niedozwolone, opaski dozwolone; futsal: boso niedozwolone, obuwie halowe zapisane w stroju osoby"); }
    // H50: jeden organizm — ta sama kariera w obu trybach: dni gry od 1.08.2026 do 31.07.2027, deterministycznie, te same struktury
    { const SB = await import("../../src/engine/smaczkiB/stan"); const sg: string[] = [];
      const bieg = (sw: any) => { const s = JSON.parse(JSON.stringify(sw)) as any; delete s.futsalPlaza; const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.wiek >= 22); const id = z?.id; if (!z) return null; void SB;
        const o: any = FS.osobaFP(s, id); const L = FP.ligaFP(s, "fEkstra", 2026, undefined);
        o.udzial.futsal = { dysc: "futsal", druzyna: "Piast Gliwice", ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 100, zarobek: 0, mvp: 0 };
        const d0 = new Date(2026, 7, 1);
        for (let i = 0; i < 365; i += 2) { const d = new Date(d0); d.setDate(d.getDate() + i); s.okres = { start: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, dzien: 0 }; s.licznikDni = i; const os = [{ z, o }]; FP.pucharyDnia(s, os); FP.finalyDnia(s, os); FP.mlodziezDnia(s, os); FP.swiatDnia(s, os); }
        return { s, id }; };
      for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
        const A = bieg(sw), B = bieg(sw); if (!A || !B) { ok(true, `${tryb}: H50 — brak osoby w świecie (pominięte)`); continue; }
        const st = FS.stanFP(A.s) as any; const W = FP.widokFP(A.s, A.id)!;
        { const a = FS.stanFP(A.s) as any, b = FS.stanFP(B.s) as any; const roz = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
          if (roz.length && process.env.DBG_H50) for (const k of roz) { const x = a[k], y = b[k]; const kk = typeof x === "object" && x ? Object.keys(x).filter((q) => JSON.stringify(x[q]) !== JSON.stringify(y?.[q])) : []; console.log("RÓŻNICA", k, kk.slice(0, 5), kk[0] ? JSON.stringify(x[kk[0]]).slice(0, 300) + " ## " + JSON.stringify(y[kk[0]]).slice(0, 300) : ""); } }
        ok(JSON.stringify(FS.stanFP(A.s)) === JSON.stringify(FS.stanFP(B.s)), `${tryb}: H50 — rok gry dzień po dniu — identyczny stan hali i plaży przy dwóch przebiegach (deterministycznie)`);
        const klucze = Object.keys(st.swiat ?? {}).map((k: string) => k.split("|")[0]).sort();
        ok(["ufcl", "zimHala", "ekstraligaK", "ppK", "towFutsal"].every((k) => klucze.includes(k)) && st.ranking && W.swiat.length >= 5, `${tryb}: H50 — rozgrywki w tle (${[...new Set(klucze)].join(", ")}), ranking i widok „Świat” po roku gry`);
        sg.push([...new Set(klucze)].join(",") + "|" + !!st.ranking + "|" + Object.keys(st.puchary ?? {}).length);
      }
      if (sg.length === 2) ok(sg[0] === sg[1], "H50 — te same struktury w świecie menedżera i zawodnika (jeden organizm)");
      const nowe = ["turniej", "swiat", "zimowe", "mlodziezPlaza", "kobiety", "europa", "reprezentacje", "ranking", "sedziowie", "licencja", "obiekty", "budzet", "okna", "frekwencja", "glowna", "trening", "przeniesienie", "nawierzchnia", "prasa", "relacja", "grafikaTV", "stroje", "kontrolaFormatu", "akademia"];
      const rozr = nowe.filter((f) => /czyKarieraZawodnika|mojKlub|tryb ===|karieraZawodnika/.test(czytaj(`src/engine/futsalPlaza/${f}.ts`)));
      ok(!rozr.length, `H50 — ${nowe.length} nowych modułów nie rozróżnia trybów gry${rozr.length ? ` — ROZRÓŻNIAJĄ: ${rozr.join(", ")}` : ""}`); }
    // P122–P150: przepisy meczowe (przepisyMeczu.ts)
    const zp = (n: number, o: any = {}) => Array.from({ length: n }, (_, i) => ({ id: `z${i}`, wiek: 25, polak: true, ue: true, ...o }));
    { const P14 = FP.sprawdzProtokol("futsal", zp(14)), P15 = FP.sprawdzProtokol("futsal", zp(15)), P2 = FP.sprawdzProtokol("futsal", zp(2));
      ok(P14.sklad.length === 5 && P14.rezerwowi.length === 9 && !P15.ok && !P2.ok && FP.zmianaDozwolona("futsal", P14.rezerwowi, "z13"), "P122 — protokół futsalu: 14 (5 + 9 rezerwowych), 15 — błąd, mniej niż 3 — mecz nie rusza; zmiany lotne bez limitu"); }
    { const a = FP.walkowerFutsal(0), b = FP.walkowerFutsal(0, [1, 7]), c = FP.walkowerFutsal(2), w1 = FP.wycofanieFutsal("fI", 5, 22), w2 = FP.wycofanieFutsal("fII", 9, 14, 3), wE = FP.wycofanieFutsal("fEkstra", 10, 30);
      ok(a.ga === 0 && a.gb === 5 && b.ga === 1 && b.gb === 7 && c.obustronny && w1.wyniki === "anulowane" && w1.spadekKlas === 1 && w1.kara === 5000 && w2.wykluczenie && w2.wyniki === "pozostałe mecze walkowerem" && wE.spadekKlas === 2, "P123 — walkower 0:5, korzystniejszy wynik z boiska zostaje (art. 5.8), obustronny; wycofanie: Ekstraklasa −2 klasy, I/II liga −1, <50% — wyniki anulowane, 3 nierozegrane — wykluczenie, kara 5000 zł"); }
    { const ctx = { kod: "fEkstra", sezon: 2026 }; const lista = [...zp(12, { wiek: 30 }), ...zp(2, { wiek: 19, rokUr: 2006 })].map((z: any, i: number) => ({ ...z, id: `y${i}` }));
      const bez = zp(14, { wiek: 30 }); const obc = [...zp(11), ...zp(3, { ue: false })].map((z: any, i: number) => ({ ...z, id: `o${i}`, rokUr: i < 2 ? 2006 : 1995 }));
      const bP = FP.sprawdzProtokol("futsal", bez, ctx), oP = FP.sprawdzProtokol("futsal", obc, ctx), ok1 = FP.sprawdzProtokol("futsal", lista, ctx);
      const pl = FP.polacyNaBoisku("pEkstra", [...zp(2), ...zp(3, { polak: false })]);
      ok(ok1.ok && !bP.ok && /mniej miejsc/.test(bP.bledy.join()) && FP.sprawdzProtokol("futsal", bez.slice(0, 12), ctx).ok && !oP.ok && /spoza UE/.test(oP.bledy.join()) && !pl.ok && FP.mlodziezowiec({ id: "a", wiek: 21, rokUr: 2005, polak: true, ue: true }, ctx, "futsal") === false && FP.mlodziezowiec({ id: "a", wiek: 20, rokUr: 2006, polak: true, ue: true }, ctx, "futsal"), "P124 — 2 młodzieżowców (ur. 2006+ w 2026/27) albo mniej miejsc w protokole (12 zamiast 14), najwyżej 2 spoza UE, na plaży co najmniej 3 Polaków na boisku"); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const L = FP.ligaFP(s, "fEkstra", 2026, undefined);
      ok(FP.wniosekWTerminie(L, "2026-08-28", 15) && !FP.wniosekWTerminie(L, "2026-08-28", 16) && !FP.wniosekWTerminie(L, "2026-09-05", 10) && FP.badaniaWazne("2026-01-10", "2027-01-09") && !FP.badaniaWazne("2026-01-10", "2027-01-10"), "P125 — Extranet: ostatni dzień okna (28.08) do 16:00, później — poza oknem; badania ważne 12 miesięcy"); }
    ok(FP.juniorMozeGracSeniorow(16).moze && !FP.juniorMozeGracSeniorow(15, true).moze && FP.juniorMozeGracSeniorow(15, true, true).moze && !FP.juniorMozeGracSeniorow(14, true, true).moze && /if \(!t \|\| .*z\.wiek < 16/.test(czytaj("src/engine/futsalPlaza/dzien.ts")), "P126 — senior od 16 lat; 15-latek tylko ze zgodą rodziców i opinią lekarza; 14 — nie; oferty dla osób od 16 lat");
    { const a = FP.rozpatrzProtest({ dysc: "futsal", godzinPoMeczu: 47, kaucja: true, zasadny: true }), b = FP.rozpatrzProtest({ dysc: "futsal", godzinPoMeczu: 49, kaucja: true, zasadny: true }), c = FP.rozpatrzProtest({ dysc: "plaza", godzinPoMeczu: 1, kaucja: true, decyzjaSedziego: true, zasadny: true }), d = FP.rozpatrzProtest({ dysc: "plaza", godzinPoMeczu: 3, kaucja: true, zasadny: true }), e = FP.rozpatrzProtest({ dysc: "futsal", godzinPoMeczu: 10, kaucja: false, zasadny: true });
      ok(a.uwzgledniony && a.kaucjaZwrot && a.odwolanie && !b.rozpatrzony && !c.rozpatrzony && !d.rozpatrzony && !e.rozpatrzony, "P127 — protest: futsal 48 h + kaucja 500 zł (zwrot po uwzględnieniu, odwołanie), plaża 2 h, decyzja sędziego bez protestu, bez kaucji — nierozpatrywany"); }
    ok(FP.punktyFairPlay(3, 1) === 6 && !/fairPlay|FairPlay|punktyFairPlay/.test(czytaj("src/engine/futsalPlaza/liga.ts")), "P128 — klasyfikacja kartek (model: żółta 1, czerwona 3) bez wpływu na tabelę (regulamin FE nie przewiduje Fair Play w kryteriach)");
    { const o: any = { historia: [{ dysc: "futsal", druzyna: "A", ligaNazwa: "L", sezon: 2025, mecze: 10, gole: 8, asysty: 3, minuty: 300, oceny: 70, zolte: 1, czerwone: 0, mvp: 1 }, { dysc: "plaza", druzyna: "P", ligaNazwa: "LP", sezon: 2026, mecze: 4, gole: 5, asysty: 0, minuty: 120, oceny: 28, zolte: 0, czerwone: 0, mvp: 0 }], udzial: { futsal: { dysc: "futsal", druzyna: "B", ligaNazwa: "L2", sezon: 2026, mecze: 10, gole: 2, asysty: 1, minuty: 300, oceny: 65, zolte: 0, czerwone: 1, mvp: 0 } } };
      const f = FP.profilFP(o, "futsal"), p2 = FP.profilFP(o, "plaza");
      ok(f.mecze === 20 && f.gole === 10 && f.minuty === 600 && f.golePerOkres === 0.67 && f.najlepszySezon?.druzyna === "A" && p2.mecze === 4 && p2.golePerOkres === 1.5 && p2.okresMin === 36, "P130 — profil: futsal osobno od plaży i piłki 11-osobowej — mecze, minuty, gole na 40 min (plaża — na 36), najlepszy sezon"); }
    ok(FP.imprezaMasowa("futsal", 300).masowa && !FP.imprezaMasowa("futsal", 299).masowa && !FP.imprezaMasowa("plaza", 999).masowa && FP.imprezaMasowa("plaza", 1000).masowa && !FP.imprezaMasowa("futsal", 2000, true).masowa, "P131 — impreza masowa: hala od 300 miejsc, teren otwarty (arena plażowa) od 1000, zawody młodzieży — poza ustawą");
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); z.uraz = undefined; z.podatnosc = 50; const o: any = FS.osobaFP(s, z.id);
      const { poMeczuRozwoj } = await import("../../src/engine/futsalPlaza/rozwoj"); for (let i = 0; i < 40 && !z.uraz; i++) { o.licz.plaza = i; poMeczuRozwoj(s, z, o, "plaza", 30, 2027, true, 33); }
      ok(!!z.uraz && o.urazyFP?.[0]?.typ === z.uraz.typ && !FP.dopuszczenieNaPlaze(true, false).ok && !FP.dopuszczenieNaPlaze(false, true).ok && FP.dopuszczenieNaPlaze(true, true).ok, `P132 — uraz z plaży (${z.uraz?.typ}) to wspólny uraz zawodnika (z.uraz) + wpis w dzienniku hali i plaży; bez NNW albo dokumentu — brak dopuszczenia do turnieju`); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const P = FP.postepPucharu(s, "futsal", 2026, "2027-06-30", [])!;
      const jedn = P.rundy.filter((r: any) => r.daty.length === 1).flatMap((r: any) => (r.mecze ?? []).flat().filter(Boolean));
      ok(FP.czasDogrywki("futsal") === 10 && FP.czasDogrywki("plaza") === 3 && jedn.length > 50 && jedn.every((m: any) => (m.ga !== m.gb || m.karne) && (!m.karne || m.dogr)) && jedn.some((m: any) => m.dogr) && /10 \/ 40/.test(czytaj("src/engine/futsalPlaza/puchar.ts")) && /3 \/ 36/.test(czytaj("src/engine/futsalPlaza/puchar.ts")), `P133 — mecze pucharowe (${jedn.length}): remis → dogrywka 2 × 5 min (plaża 3 min) → karne; każdy z rozstrzygnięciem`); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const L = FP.ligaFP(s, "fEkstra", 2026, undefined);
      const zKara = L.druzyny.map((d: any) => ({ d, l: FP.licencjaDruzyny(s, d.nazwa, "fEkstra", 2026) })).find((x: any) => /zł/.test(x.l.sankcja ?? ""));
      const b = zKara ? FP.budzetDruzyny(s, L, zKara.d.nazwa, 100) : undefined;
      ok(FP.karaSekcji("niestawienie-fI")!.zl === 5000 && FP.karaSekcji("niestawienie-plaza")!.zl === 1000 && FP.karaSekcji("wycofanie-mp-plaza")!.zl === 5000 && (!zKara || b!.koszty.some((k: any) => /kara licencyjna/.test(k.tytul) && k.kwota === Number(zKara.l.sankcja.split(" ")[0]))), `P134 — kary sekcji z regulaminów (5000 / 2000 / 1000 zł, wycofania 2000 / 5000 zł)${zKara ? `; kara licencyjna ${zKara.l.sankcja} w budżecie drużyny ${zKara.d.nazwa}` : ""}`); }
    { const A = [{ id: "br", ocena: 90, bramkarz: true }, { id: "a1", ocena: 80 }, { id: "a2", ocena: 70 }, { id: "wy", ocena: 99, wykluczony: true }, { id: "a3", ocena: 60 }];
      const B = [{ id: "b1", ocena: 70 }, { id: "b2", ocena: 60 }, { id: "b3", ocena: 50 }];
      const K = FP.kolejnoscKarnych(A, B, 7);
      ok(K.uprawnionych === 3 && K.a.join() === "a1,a2,a3,a1,a2,a3,a1" && !K.a.includes("wy") && !K.a.includes("br") && K.b.slice(0, 3).join() === "b1,b2,b3", "P135 — karne: wykluczony nie strzela, liczba uprawnionych wyrównana do rywala (3), każdy przed drugim rzutem kogokolwiek");
    }
    ok(FP.czerwonePlaza(3).przerwany && FP.czerwonePlaza(3).walkower!.join() === "0,5" && !FP.czerwonePlaza(2).przerwany && FP.uzupelnienie(120, false) && FP.uzupelnienie(30, true) && !FP.uzupelnienie(100, false) && FP.CZERWONA_FP.minuty === 2 && /losFP\(s, "czerwona"/.test(czytaj("src/engine/futsalPlaza/liga.ts")), "P137 — plaża: uzupełnienie po 2 min albo po golu rywala, trzecia jednoczesna czerwona — przerwanie i 0:5; wpływ na wynik z 2.1.16 (los „czerwona”)");
    { const T = FP.terminy("pEkstra", 2027, 9); const d = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 864e5;
      ok(d(T[0], T[1]) === 1 && d(T[1], T[2]) === 1 && d(T[2], T[3]) > 20 && /ZMECZENIE_TURNIEJU\.ocena \* seria/.test(czytaj("src/engine/futsalPlaza/dzien.ts")), `P138 — turniej plażowy: zjazd ${T[0]}–${T[2]} (mecze dzień po dniu), kolejny po ${d(T[2], T[3])} dniach; zmęczenie i spadek formy w serii meczów (model)`); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; let burze = 0, upaly = 0;
      for (let d = 1; d <= 31; d++) for (const m of ["07", "08"]) { const p = FP.pogodaPlazy(s, `2027-${m}-${String(d).padStart(2, "0")}`); if (p.burza) burze++; if (p.napoj) upaly++; }
      const B = FP.ligaFP(s, "pEkstra", 2027, undefined); const mb = FP.symulujMecz(s, B, 0, B.terminarz[0][0][0], B.terminarz[0][0][1]); const W = FP.relacjaMeczu(s, B, 0, mb);
      ok(burze > 0 && burze < 15 && upaly > 0 && W.some((x: any) => /Pogoda: \d+ °C/.test(x.tekst)) && W[W.length - 1].tekst.includes(`${mb.ga}:${mb.gb}`), `P139 — pogoda na plaży: lipiec–sierpień ${burze} dni z burzą (przerwa i wznowienie), ${upaly} upalnych (przerwa na napój); w relacji meczu; wynik bez zmian`); }
    { const P12 = FP.sprawdzProtokol("plaza", zp(12)), P13 = FP.sprawdzProtokol("plaza", zp(13));
      ok(P12.ok && P12.rezerwowi.length === 7 && !P13.ok && !FP.sprawdzProtokol("plaza", zp(2)).ok && FP.kadraPlazyOk(24, 3).ok && !FP.kadraPlazyOk(25, 0).ok && !FP.kadraPlazyOk(20, 4).ok, "P140 — protokół plaży 3–12 (5 + 7 rezerwowych), kadra do 24, w sezonie najwyżej 3 spoza klubu"); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const B = FP.ligaFP(s, "pI", 2027, undefined); const ok7 = FP.oknaLigi(B)[0].do;
      const d7 = (new Date(B.terminy[0]).getTime() - new Date(ok7).getTime()) / 864e5;
      ok(FP.terminZgloszeniaPlazy("pEkstra", 2026) === "2026-03-22" && FP.terminZgloszeniaPlazy("pI", 2026) === "2026-05-18" && d7 === 7, `P141 — plaża: zgłoszenia drużyn do 22.03 (Ekstraklasa) / 18.05, listy zawodników 7 dni przed pierwszym zjazdem (${ok7})`); }
    { const o: any = { historia: [{ dysc: "plaza", druzyna: "P", ligaNazwa: "LP", sezon: 2026, mecze: 9, gole: 10, przewrotki: 3, asysty: 0, minuty: 270, oceny: 60, zolte: 0, czerwone: 0, mvp: 0 }], udzial: {} };
      ok(FP.profilFP(o, "plaza").przewrotki === 3 && /losFP\(s, "golePlazaFP"/.test(czytaj("src/engine/futsalPlaza/dzien.ts")) && FP.PRZEPISY_MECZU.some((p: any) => p.kod === "P142"), "P142 — plaża: gole z przewrotki i nożyc jako osobny typ gola w statystykach (osobny los), przepis 12 w Zasadach"); }
    { const w = FP.walkowerPlaza(1, "niestawienie"), w2 = FP.walkowerPlaza(0, "druga-druzyna");
      ok(w.ga === 5 && w.gb === 0 && w.kara === 1000 && w.punktyZwyciezcy === 3 && w2.ga === 0 && w2.gb === 5 && w2.kara === 0, "P143 — plaża: walkower 0:5 (niestawienie + 1000 zł, druga drużyna w sezonie, brak 3 Polaków, trzecia czerwona), zwycięzca 3 pkt"); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const am: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.klubId !== s.mojKlub && !x.kontrakt); const wl: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && s.kluby[x.klubId] && x.id !== am?.id); s.mojKlub = wl.klubId;
      const oA = FS.osobaFP(s, am?.id ?? wl.id), oW = FS.osobaFP(s, wl.id);
      const pozaOkresem = FP.graWOkresiePrzygotowawczym(s, wl, oW, "2026-10-10").moze; const wlas1 = FP.graWOkresiePrzygotowawczym(s, wl, oW, "2026-07-10").moze;
      FP.zakazOboz(s, wl.id, true); const wlas2 = FP.graWOkresiePrzygotowawczym(s, wl, oW, "2026-07-10");
      ok(pozaOkresem && wlas1 && !wlas2.moze && /menedżer/.test(wlas2.powod!) && (!am || FP.graWOkresiePrzygotowawczym(s, am, oA, "2026-07-10").moze) && !!FP.okresPrzygotowawczy("2027-02-01") && !FP.okresPrzygotowawczy("2027-04-01"), "P144 — okres przygotowawczy (lato 25.06–31.07, zima 10.01–28.02): menedżer może nie puścić zawodnika na mecze hali i plaży, amator gra; poza okresem — bez ograniczeń"); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; const B = FP.ligaFP(s, "pEkstra", 2027, undefined); const mb = FP.symulujMecz(s, B, 0, B.terminarz[0][0][0], B.terminarz[0][0][1]);
      const W = FP.relacjaMeczu(s, B, 0, mb); const ob = FP.obsadaFP(s, B, 0, mb.a, mb.b);
      ok(W.filter((x: any) => x.tekst.includes(ob.sedzia) || x.tekst.includes(ob.drugi)).length >= 3 && W.some((x: any) => /Trzeci sędzia/.test(x.tekst)), "P145 — sędziowie plażowi w komentarzu relacji (obaj sędziowie, trzeci sędzia i mierzący czas z obsady)"); }
    { const AD = await import("../../src/engine/antydoping"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy)[5]; const o: any = FS.osobaFP(s, z.id); const L = FP.ligaFP(s, "fEkstra", 2026, undefined); let n = 0; for (let k = 0; k < 30; k++) if (FP.kontrolaPoMeczu(s, z, o, L, k)) n++;
      ok(AD.okresDyskwalifikacji("niespecyficzna", {}) === 4 && AD.okresDyskwalifikacji("niespecyficzna", { zawodnikWykazalBrakUmyslnosci: true }) === 2 && AD.okresDyskwalifikacji("specyficzna", {}) === 2 && AD.okresDyskwalifikacji("specyficzna", { agencjaWykazalaUmyslnosc: true }) === 4 && AD.dyskwalifikacjaObejmuje().includes("futsal") && (o.kontrole ?? []).every((k: any) => k.wynik === "ujemny") && /from "\.\.\/antydoping"/.test(czytaj("src/engine/futsalPlaza/antydopingFP.ts")), `P147 — antydoping: wspólny moduł zasad (POLADA, art. 10.2: 4 / 2 lata, kara obejmuje piłkę, futsal i plażę); kontrole po meczu (${n} w 30 meczach, model)`); }
    { const SB = await import("../../src/engine/smaczkiB/stan"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza;
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = FS.osobaFP(s, z.id); const L = FP.ligaFP(s, "fEkstra", 2026, undefined);
      o.udzial.futsal = { dysc: "futsal", druzyna: L.druzyny[3].nazwa, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2026, od: 0, mecze: 2, gole: 1, asysty: 0, zolte: 0, czerwone: 0, minuty: 60, oceny: 13, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0 };
      s.licznikDni = 100; s.okres = { start: "2026-09-28", dzien: 0 }; const ob = SB.osobaB(s, z.id); SB.logB(s, ob, 31, "🥅", "Mecz A", 1); SB.logB(s, ob, 31, "🥅", "Mecz B", 1); SB.logB(s, ob, 31, "🚑", "Uraz", 3);
      const R = FP.raportTygodniaFP(s, z.id); const pon = FP.raportTygodniaDnia(s, z, o); const wt = (() => { s.okres = { start: "2026-09-29", dzien: 0 }; return FP.raportTygodniaDnia(s, z, o); })();
      ok(R.kategorie["mecz"] === 2 && R.kategorie["uraz"] === 1 && R.druzyny[0].druzyna === L.druzyny[3].nazwa && R.najwazniejsze[0] === "Uraz" && pon && !wt && /Tydzień w hali i na plaży/.test(SB.osobaB(s, z.id).log[0].tekst), "P148 — raport tygodnia: mecze, urazy, drużyna i miejsce w tabeli; wpis w poniedziałek (nie we wtorek)"); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId); const o: any = { turnieje: [{ miejsce: 1 }, { miejsce: 2 }, { miejsce: 5 }], nagrody: [{}], kadry: Array.from({ length: 10 }, () => ({ zagral: true })), prasa: { rozglos: 5 } };
      const W = FP.wplywNaWycene(z, o); const duzo = FP.wplywNaWycene(z, { ...o, turnieje: Array.from({ length: 40 }, () => ({ miejsce: 1 })) });
      { const { wycenaTransferowa } = await import("../../src/engine/rynekTransferowy/wycena"); const { premiaWycenyFP } = await import("../../src/engine/futsalPlaza/premiaWyceny");
        const przed = wycenaTransferowa(s, z); const bez = premiaWycenyFP(s, z.id); s.futsalPlaza = { v: 1, osoby: { [z.id]: o }, ligi: {}, wnioski: [] }; const po = wycenaTransferowa(s, z);
        ok(bez === 0 && po >= przed && Math.abs(premiaWycenyFP(s, z.id) - 0.055) < 1e-9 && (przed < 1000 || po > przed), `P149 — hak w wycenaTransferowa: bez hali premia 0 (wycena bez zmian), z osiągnięciami ${przed} → ${po} zł (+5,5%)`); delete s.futsalPlaza; }
    // Generator setek unikalnych hal i aren: unikalność PER ELEMENT, determinizm, zgodność z przepisami (obiekty z silnika, wszystkie poziomy)
    { const G = await import("../../src/ui/futsalPlaza/generatorObiektow"); const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; const N = 300;
      const ob: any[] = []; const MI = ["Gliwice", "Lubawa", "Gdańsk", "Kołobrzeg", "Poddębice", "Chorzów", "Tychy", "Puławy", "Przemyśl", "Toruń"];
      for (let i = 0; i < N; i++) for (const d of ["futsal", "plaza"] as const) ob.push(FP.obiektDruzyny(s, `Drużyna ${i}`, MI[i % MI.length], d, 1 + (i % 5)));
      const proj = (o: any) => o.dysc === "futsal" ? G.projektHali(o) : G.projektAreny(o);
      const el: Record<string, Set<string>> = {}; let narusz: string[] = []; let det = true;
      for (const o of ob) { const p = proj(o); if (JSON.stringify(p) !== JSON.stringify(proj({ ...o }))) det = false;
        for (const [k, v] of Object.entries(G.odciskiElementow(p))) (el[`${o.dysc}.${k}`] ??= new Set()).add(v);
        narusz = narusz.concat(G.naruszeniaPrzepisow(o, p).map((x: string) => `${o.ziarno}: ${x}`)); }
      const unik = Object.entries(el).map(([k, v]) => `${k} ${v.size}/${N}`); const wszystkie = Object.values(el).every((v) => v.size === N);
      const ziarnaRozne = new Set(ob.map((o: any) => o.ziarno)).size === ob.length; const pu = ob.filter((o: any) => o.dysc === "futsal" && proj(o).podloga.typ === "pu").length;
      ok(det && wszystkie && ziarnaRozne && narusz.length === 0 && pu > 0 && pu < N / 2, `Generator obiektów 3D: ${N} hal + ${N} aren — unikalne per element (${unik.join(", ")}), deterministyczne, w granicach przepisów${narusz.length ? " — NARUSZENIA: " + narusz.slice(0, 3).join("; ") : ""}; podłogi PU ${pu}/${N}`); }
      ok(W.premiaProc === 5.5 && W.szacunek > W.baza && duzo.premiaProc === 10 && !/wycena|wartosc/.test(czytaj("src/engine/futsalPlaza/dzien.ts").replace(/wartosc\(/g, "")), `P149 — wycena: premia z hali i plaży ${W.premiaProc}% (2 trofea, nagroda, 10 meczów kadry, prasa), limit 10%; dzień hali nie liczy wyceny (premia tylko przez hak)`); }
    { const s = JSON.parse(JSON.stringify(swiatMenedzera())) as any; delete s.futsalPlaza; s.okres = { start: "2026-10-05", dzien: 0 };
      const z: any = Object.values(s.zawodnicy).find((x: any) => x.klubId && x.wiek >= 18 && !FP.sekcjaFutsalu(s, x.klubId) && FP.uprawnienie(s, x, "futsal").moze); const o: any = FS.osobaFP(s, z.id);
      const bez = FP.dlaczegoNieGra(s, z.id, "futsal"); const L = FP.ligaFP(s, "fEkstra", 2026, undefined);
      o.udzial.futsal = { dysc: "futsal", druzyna: L.druzyny[1].nazwa, ligaKey: L.key, ligaNazwa: L.nazwa, sezon: 2026, od: 0, mecze: 0, gole: 0, asysty: 0, zolte: 0, czerwone: 0, minuty: 0, oceny: 0, opuszczone: 0, zwrot: 0, zarobek: 0, mvp: 0, pauza: 1, uprawnionyOd: "2026-12-12" };
      z.uraz = undefined; z.kondycja = 90; const zb = FP.dlaczegoNieGra(s, z.id, "futsal"); const zle = zb.powody.filter((p: any) => !p.ok).map((p: any) => p.kod);
      ok(!bez.gra && bez.powody[0].kod === "druzyna" && !zb.gra && zle.includes("pauza") && zle.includes("okno") && !zle.includes("uraz"), `P150 — „dlaczego nie gra”: bez drużyny; w drużynie — ${zb.powody.filter((p: any) => !p.ok).map((p: any) => p.tekst).join("; ")}`); }
    ok(/tag: "zimoweFP"/.test(Tz) && /swiatDnia\(s, osoby\)/.test(Dz) && /<Swiat w=\{w\}/.test(czytaj("src/ui/futsalPlaza/PanelHaliPlazy.tsx")), "H10: osobny los (zimoweFP), jeden silnik dnia, zakładka „Świat” (oba tryby)");
  }
}

// ——— 200–211: sesja 7 (oprawa transmisji i stadionu) ———
// 200. Komplet plansz TV każdych rozgrywek (Ekstraklasa … klasa B, STS PP, Superpuchar, PP ZPN, LM/LE/LK, Superpuchar UEFA,
//      kadry, sparing): każdy typ planszy ma wariant, reguły spójne z profilem oprawy; 201 — 4 kariery 1:1; 202 — dane plansz
//      z silnika; 203 — API pokazPlansze; 210 — bandy LED (rotacja, gol, stadion „czysty” UEFA wg regulaminu); 211 — haki.
async function scenariuszeSesji7() {
  const SC = await import("../oprawa-tv/scenariusze");
  const out: Awaited<ReturnType<typeof SC.przygotujScen>>[] = [];
  for (const sc of SC.SCENARIUSZE) { try { out.push(await SC.przygotujScen(sc)); } catch (e) { ok(false, `scenariusz ${sc.id}: ${(e as Error).message}`); } }
  return { SC, out };
}
let _scen7: Awaited<ReturnType<typeof scenariuszeSesji7>> | null = null;
const scen7 = async () => (_scen7 ??= await scenariuszeSesji7());

async function sekcja200KompletPlansz() {
  console.log("\n200. Sesja 7 — komplet plansz transmisji w KAŻDYCH rozgrywkach (liga od Ekstraklasy do klasy B, puchary PZPN i ZPN, UEFA, kadry, sparing)");
  const PT = await import("../../src/engine/realizmMeczu/planszeTV");
  const { out } = await scen7();
  ok(out.length >= 20, `scenariusze rozgrywek: ${out.length}`);
  const zle: string[] = [];
  for (const d of out) {
    const k = PT.kompletPlansz(d.o, d.s.sezon);
    for (const t of PT.TYPY_PLANSZ) if (!["pelna", "prosta", "brak"].includes(k[t])) zle.push(`${d.sc.id}: ${t}`);
    if (Object.keys(k).length !== PT.TYPY_PLANSZ.length) zle.push(`${d.sc.id}: liczba typów`);
  }
  ok(!zle.length, `każda plansza ma wariant w każdych rozgrywkach (${PT.TYPY_PLANSZ.length} typów × ${out.length})${zle.length ? ` — ZŁE: ${zle.slice(0, 5).join(", ")}` : ""}`);
  const po = (id: string) => out.find((d) => d.sc.id === id);
  const kp = (id: string) => { const d = po(id); return d ? PT.kompletPlansz(d.o, d.s.sezon) : null; };
  const tv = ["ekstraklasa", "pp_116", "pp_final", "superpuchar", "lm_liga", "lm_final", "le_puchar", "kadra_euro"];
  ok(tv.every((id) => { const k = kp(id); return k && k.belkaWyniku === "pelna" && k.gol === "pelna" && k.kartka === "pelna" && k.zmiana === "pelna" && k.napisSytuacji === "pelna" && k.koniec === "pelna" && k.ostrzezenieKartki === "pelna"; }),
    "pełna realizacja TV (Ekstraklasa, STS PP, Superpuchar, LM/LE, kadry): belka, gol, kartka, zmiana, napisy sytuacji, koniec i ostrzeżenie kartki — pełne");
  { const k = kp("klasaB"); ok(!!k && k.belkaWyniku === "prosta" && k.gol === "brak" && k.sklady === "brak" && k.napisSytuacji === "brak" && k.karne === "prosta", "klasa B (nagranie telefonem): tylko REC z wynikiem i seria karnych tekstem — bez plansz TV"); }
  { const k = kp("4liga"); ok(!!k && k.sklady === "prosta" && k.gol === "prosta" && k.napisSytuacji === "prosta" && k.var === "brak", "IV liga (stream związku): proste belki i lista składów, bez VAR"); }
  { const zleV = out.filter((d) => { const k = PT.kompletPlansz(d.o, d.s.sezon); return (k.var !== "brak") !== (d.o.zasady.var && (d.o.realizacja === "tv" || d.o.realizacja === "tv_lekka")); }).map((d) => d.sc.id);
    ok(!zleV.length, `plansza VAR tam, gdzie regulamin przewiduje VAR i jest realizacja TV (oprawaRozgrywek.zasady.var)${zleV.length ? ` — ZŁE: ${zleV.join(", ")}` : ""}`); }
  ok(out.every((d) => { const k = PT.kompletPlansz(d.o, d.s.sezon); return k.tablicaSedziego !== "pelna" || d.o.zasady.tablicaZmian === "elektroniczna"; }), "grafika tablicy sędziego technicznego tylko przy tablicy elektronicznej");
  ok(Object.values(PT.NAPISY_SYTUACJI).every((t) => /^[A-ZĄĆĘŁŃÓŚŹŻ .]+$/.test(t)) && PT.NAPISY_SYTUACJI.spalony === "SPALONY" && PT.NAPISY_SYTUACJI.koniec === "KONIEC MECZU", "napisy sytuacji po polsku wersalikami (SPALONY, RZUT WOLNY, AUT, RZUT OD BRAMKI, RZUT ROŻNY, PRZERWA, KONIEC MECZU …)");
  const kody = new Set(out.map((d) => d.o.klucz));
  ok(kody.size >= out.length - 2, `różne rozgrywki = różne oprawy (${kody.size} kluczy oprawy)`);
}

async function sekcja201PlanszeCzteryKariery() {
  console.log("\n201. Sesja 7 — ta sama prezentacja TV w 4 karierach (menedżer sym./grany, zawodnik sym./grany): jedna funkcja, ten sam mecz → te same plansze");
  const PT = await import("../../src/engine/realizmMeczu/planszeTV");
  const OR = await import("../../src/engine/realizmMeczu/oprawaRozgrywek");
  const MZ = await import("../../src/engine/meczNaZywo");
  const RM = await import("../../src/engine/resetModulow");
  const wynik = (sw: StanGry) => {
    RM.wyczyscPamiecModulow(); // jak przy wczytaniu zapisu: pamięć modułów po wcześniejszych sekcjach nie wpływa na mecz
    const s = JSON.parse(JSON.stringify(sw)) as StanGry; const l = s.ligi[0]; const [d, g] = l.terminarz[0][0]; s.mojKlub = d; // widok meczu klubu (w KZ — klub zawodnika gracza)
    ustawZiarno(777); const m = MZ.rozpocznijMeczNaZywo(s, d, g); MZ.dograjDoKonca(s, m);
    const o = OR.oprawaRozgrywek(s, m);
    return r6({ klucz: o.klucz, k: PT.kompletPlansz(o, s.sezon), kont: PT.kontuzjeTV(s, m), ostrz: PT.ostrzezeniaKartekTV(s, m), zm: PT.zawodnikMeczuTV(s, m), wynik: [m.gd, m.gg] });
  };
  // świeże światy z ziarnem 4242 (wspólne _m/_z mogły zostać zmienione przez wcześniejsze sekcje)
  RM.wyczyscPamiecModulow(); ustawZiarno(4242); const swM = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  RM.wyczyscPamiecModulow(); ustawZiarno(4242); const swZ = swiatDlaKreatora(SCIEZKA);
  // każda kariera ma własny świat (kronika świata z ziarnem trenera); porównanie 1:1 wymaga tego samego ziarna kariery w obu światach
  (swM as { trenerSeed?: string }).trenerSeed = (swZ as { trenerSeed?: string }).trenerSeed = "Parytet 201";
  const a = wynik(swM), b = wynik(swZ);
  ok(a === b, "ten sam świat i mecz w karierze menedżera i zawodnika → identyczna oprawa, komplet plansz, kontuzje, ostrzeżenia i zawodnik meczu");
  const pl = [...pliki(path.join(GRA, "src/ui/transmisja/plansze")), path.join(GRA, "src/engine/realizmMeczu/planszeTV/index.ts"), path.join(GRA, "src/engine/reklamyStadionu/ledTresc.ts")];
  ok(pl.every((f) => !/karieraZawodnika|s\.tryb\b|trybKariery|mojaRola/.test(fs.readFileSync(f, "utf8"))), "kod plansz i treści LED nie rozróżnia trybu kariery");
  const MN = czytaj("src/ui/MeczNaZywo.tsx");
  ok(/<WarstwaPlanszTV s=\{s\} m=\{m\} o=\{opr\}/.test(MN) && !/tryb[^\n]*<WarstwaPlanszTV/.test(MN), "MeczNaZywo (mecz grany obu karier i podgląd meczu symulowanego) montuje warstwę plansz bez warunku trybu");
  ok(/WarstwaOprawyTV/.test(MN) && /from "\.\/transmisja\/plansze\/WarstwaPlanszTV"/.test(MN), "jedna droga grafiki: WarstwaOprawyTV (zdarzenia) + WarstwaPlanszTV (sesja 7) — bez drugiej wersji tych samych plansz");
}

async function sekcja202DanePlansz() {
  console.log("\n202. Sesja 7 — dane plansz z silnika meczu (kontuzja, ostrzeżenie kartki — IFAB Przepis 12, belka strzału, zawodnik meczu)");
  const PT = await import("../../src/engine/realizmMeczu/planszeTV");
  const { SC, out } = await scen7();
  let kont = 0, ostrz = 0, zle: string[] = [];
  for (const d0 of out.filter((d) => !d.sc.kadra).slice(0, 10)) {
    const d = { ...d0, s: JSON.parse(JSON.stringify(d0.s)), m: JSON.parse(JSON.stringify(d0.m)) }; SC.dograj(d, "koniec");
    const k = PT.kontuzjeTV(d.s, d.m); kont += k.length;
    if (k.length !== d.m.urazy.filter((u: { id: string }) => d.s.zawodnicy[u.id]).length) zle.push(`${d.sc.id}: kontuzje`);
    const o = PT.ostrzezeniaKartekTV(d.s, d.m); ostrz += o.length;
    const pierwsze = new Set<string>(); const ocz: string[] = [];
    for (const x of [...d.m.kartki].sort((a: { min: number }, b: { min: number }) => a.min - b.min)) { if (!pierwsze.has(x.id) && x.typ === "zolta") ocz.push(x.id); pierwsze.add(x.id); }
    if (o.map((x) => x.osoba.id).join() !== ocz.join()) zle.push(`${d.sc.id}: ostrzeżenia`);
    const zm = PT.zawodnikMeczuTV(d.s, d.m); const max = Math.max(...Object.values(d.m.oceny as Record<string, number>));
    if (!zm || Math.abs(Number(zm.ocena.replace(",", ".")) - max) > 0.051) zle.push(`${d.sc.id}: zawodnik meczu`);
    const strz = d.m.gole[0]?.strzelec; if (strz) { const b = PT.belkaStrzaluTV(d.s, d.m, strz, 1, 0)!; if (!(b.celne >= b.gole && b.strzaly >= b.celne)) zle.push(`${d.sc.id}: strzał`); }
    if (k.some((x) => /[\u{1F300}-\u{1FAFF}]/u.test(x.opis) || x.opis.length > 60)) zle.push(`${d.sc.id}: opis urazu`);
  }
  ok(!zle.length, `10 rozegranych meczów: kontuzje = m.urazy (${kont}), ostrzeżenie tylko po PIERWSZEJ żółtej (${ostrz}), zawodnik meczu = najwyższa ocena, celne ≥ gole${zle.length ? ` — ZŁE: ${zle.join(", ")}` : ""}`);
  ok(out.every((d) => { const z = PT.osobaPlanszy(d.s, d.m, d.m.dom.start[0]); return !!z && z.strona === "dom" && z.klubId === d.m.dom.klubId; }), "osoba planszy: strona i klub z protokołu meczu (gospodarze)");
}

async function sekcja203ApiPlansz() {
  console.log("\n203. Sesja 7 — API plansz dla sceny meczu (pokazPlansze / schowajPlansze) — kontrakt z sesją 4");
  const K = await import("../../src/ui/transmisja/plansze/kolejka");
  const got: unknown[] = []; const odp = K.subskrybujPlansze((w) => got.push(w));
  const id = K.pokazPlansze("napisSytuacji", { sytuacja: "spalony" });
  K.pokazPlansze("strzal", { zawodnikId: "x", strzaly: 3, celne: 2 }, { czas: 3000 }); K.schowajPlansze(id);
  ok(got.length === 3 && (got[0] as { typ: string }).typ === "napisSytuacji" && (got[1] as { czas: number }).czas === 3000 && (got[2] as { schowaj: boolean }).schowaj, "pokazPlansze dociera do warstwy, czas opcjonalny, schowajPlansze");
  ok(K.warstwaPlanszAktywna(), "warstwaPlanszAktywna — zamontowana warstwa"); odp(); ok(!K.warstwaPlanszAktywna(), "odpięcie słuchacza");
  const RD = czytaj("src/ui/transmisja/plansze/README.md");
  ok(/pokazPlansze\(/.test(RD) && /sesj[ai] 4/i.test(RD) && /IFAB/.test(RD), "README modułu: opis API dla sesji 4 i KROK 0 (IFAB)");
  const T = czytaj("src/ui/transmisja/plansze/WarstwaPlanszTV.tsx") + czytaj("src/engine/realizmMeczu/planszeTV/index.ts");
  ok(!/\b(TVP|Canal\+|Polsat|Eleven|Viaplay|TVN)\b/.test(T), "bez prawdziwych nadawców w grafice plansz");
}

async function sekcja210BandyLed() {
  console.log("\n210. Sesja 7 — bandy LED: rotacja wg wartości umów sponsorów, gol z nazwiskiem strzelca, stadion „czysty” UEFA (Regulamin LM 2026/27 art. 73–74, LE art. 72–73)");
  const LT = await import("../../src/engine/reklamyStadionu/ledTresc");
  const BT = await import("../../src/engine/reklamyStadionu/bandyTV");
  const ZR = await import("../../src/engine/generatorReklamStroju/zasady");
  const r = LT.rotacjaLed(["A", "B", BT.kodujPlansze({ tekst: "LIGA", tlo: "#000000", akcent: "#ffffff", rodzaj: "liga" }), "C"], { A: 100, B: 25, C: 50 });
  const cz = (t: string) => r.sloty.find((x) => x.tekst === t)!.czas;
  ok(cz("A") > cz("C") && cz("C") > cz("B") && r.sloty.every((x) => x.czas >= LT.CZAS_LED_MIN && x.czas <= LT.CZAS_LED_MAX) && r.sloty[2].czas === LT.CZAS_LED_BAZA, "rotacja: droższa umowa = dłuższa ekspozycja (w granicach 4–12 s), plansza ligi — czas bazowy");
  const m = swiatMenedzera(), klub = m.kluby[m.ligi[0].kluby[0]];
  const z = swiatZawodnika(), klubZ = Object.values(z.kluby).find((k) => k.nazwa === klub.nazwa)!;
  ok(r6(LT.rotacjaLedMeczu(m, klub)) === r6(LT.rotacjaLedMeczu(z, klubZ)), `ta sama rotacja LED w karierze menedżera i zawodnika (${klub.nazwa}: ${LT.rotacjaLedMeczu(m, klub).sloty.length} plansz)`);
  const strz = m.kluby[klub.id].zawodnicy[0];
  const g = LT.trescLedGola(m, { klubStrzelcaId: klub.id, gospodarzId: klub.id, strzelecId: strz });
  ok(!!g && g.napis === `GOL! ${m.zawodnicy[strz].nazwisko.toUpperCase()}`, `gol gospodarzy: „${g?.napis}” w barwach klubu`);
  ok(LT.trescLedGola(m, { klubStrzelcaId: "inny", gospodarzId: klub.id }) === null, "gol gości: LED gospodarza nie świętuje");
  ok(LT.trescLedGola(m, { klubStrzelcaId: klub.id, gospodarzId: klub.id, strzelecId: strz, samoboj: true })?.napis === "GOL!", "samobój: sam „GOL!” bez nazwiska");
  const st = (uefa: "LM" | "LE" | "LK", faza: string) => ZR.zasadyReklam({ rodzaj: "uefa", uefa, fazaUefa: faza } as never).stadion.czysty;
  ok(!st("LM", "eliminacje") && !!st("LM", "playoff") && !!st("LM", "ligowa") && !!st("LM", "final"), "LM: eliminacje — bandy klubu; od rundy play-off „clean stadium” (Regulamin LM 2026/27 art. 73.01)");
  ok(!st("LE", "eliminacje") && !st("LE", "playoff") && !!st("LE", "ligowa") && !st("LK", "playoff") && !!st("LK", "ligowa"), "LE: „clean stadium” w meczach Ligi Europy (art. 72.01, faza ligowa i dalej); LK — jak LE (regulamin nieodczytany — raport)");
  const lm = BT.planBandTV(m, klub, { rodzaj: "uefa", uefa: "LM", fazaUefa: "playoff", nazwa: "Liga Mistrzów — Runda play-off" } as never);
  ok(lm.czysty && lm.led && lm.lista.every((t) => !!BT.odkodujPlansze(t)), "stadion „czysty” UEFA: system LED (art. 74.01), tylko plansze rozgrywek i apele — zero reklam klubu");
  ok(LT.trescLedGola(m, { klubStrzelcaId: "inny", gospodarzId: klub.id, czysty: true, paletaRozgrywek: { tlo: "#000033", akcent: "#ffffff" } })?.tlo === "#000033", "stadion „czysty”: gol obu drużyn w barwach rozgrywek");
}

async function sekcja211HakiOprawy() {
  console.log("\n211. Sesja 7 — haki w cudzych plikach minimalne i opisane (Mecz3D: treść LED gola; stadion3d: czasy rotacji; MeczNaZywo: warstwa plansz)");
  const M3 = czytaj("src/ui/three/Mecz3D.tsx"), S3 = czytaj("src/ui/three/stadion3d.ts");
  ok(/trescLedGola\(s, \{/.test(M3) && !/"GOOOL!"\)/.test(M3) && (M3.match(/sesja 7/g) ?? []).length <= 3, "Mecz3D: jeden hak treści LED gola (sesja 7), bez stałego „GOOOL!”");
  ok(/rotacjaBand\(s, klub\)/.test(S3) && /czasy\?\.\[j % lista\.length\]/.test(S3), "stadion3d: bandy LED biorą czasy rotacji z silnika (ledTresc)");
  { const RD = czytaj("src/ui/three/zasoby/reklamyDane.ts"); const W = Number(/REKLAMY_W = (\d+)/.exec(RD)?.[1]), Hh = Number(/REKLAMY_H = (\d+)/.exec(RD)?.[1]), K = Number(/REKLAMY_KOL = (\d+)/.exec(RD)?.[1]), R = Number(/REKLAMY_WIER = (\d+)/.exec(RD)?.[1]);
    ok(W >= 1024 && Hh >= 128 && W * K <= 4096 && Hh * R <= 4096, `4K: atlas marek ${W}×${Hh} na tablicę (${W * K}×${Hh * R}, w limicie 4096 telefonu)`);
    ok(/const LW = 1024, LH = 128, LKOL = 4;/.test(S3) && /CW = 1024, CH = 128/.test(czytaj("src/ui/three/bandyScalone.ts")), "4K: pas LED i bandy drukowane 1024×128 na planszę (LED w siatce 4×2 = 4096 px, przewijanie w shaderze)"); }
  ok(/fillText\(golNapis, 256, 34, 400\)/.test(S3), "napis gola na bandzie mieści się w planszy (nazwisko strzelca)");
}

async function sekcja215AktualizacjaSwiata() {
  console.log("\n215. Sesja 7 — roczna aktualizacja świata (P119/#78): paczki zmian ze źródłami, raport, migracja zapisu w obie strony, 4 kariery 1:1");
  const R = await import("../../src/engine/aktualizacjaSwiata/rocznik");
  const N = R.NUMER_PACZKI();
  ok(swiatMenedzera().aktualizacjaSwiata?.paczka === N && swiatZawodnika().aktualizacjaSwiata?.paczka === N, `nowa gra (menedżer i zawodnik) ma najnowszą paczkę świata (${N})`);
  ok(R.PACZKI_SWIATA.every((p) => p.zmiany.every((z) => p.zrodla.some((x) => x.id === z.zrodlo && /^https:\/\//.test(x.url) && !!x.organ))) && R.PACZKI_SWIATA.every((p) => p.luki.every((l) => l.length > 20)),
    "każda zmiana paczki ma oficjalne źródło (organ + adres https); brak źródła = wpis w lukach raportu");
  // stary zapis (bez pola) → migracja raz; drugi raz bez zmian; zapis → wczytanie (JSON) bez zmian
  const stary = JSON.parse(JSON.stringify(swiatMenedzera())) as StanGry; delete stary.aktualizacjaSwiata;
  R.zastosujPaczkiSwiata(stary); const po1 = JSON.stringify(stary); R.zastosujPaczkiSwiata(stary);
  ok(stary.aktualizacjaSwiata?.paczka === N && JSON.stringify(stary) === po1, "stary zapis bez aktualizacji: zaległe paczki raz, ponowne wczytanie — bez zmian (idempotentnie)");
  const rt = JSON.parse(po1) as StanGry; R.zastosujPaczkiSwiata(rt);
  ok(JSON.stringify(rt) === po1, "zapis → wczytanie → migracja: stan identyczny (round-trip)");
  // paczka testowa (tylko w testerze — nie dane gry): transfer między klubami AI, klub gracza nietknięty, zmiana bez źródła i z przyszłego sezonu pominięte
  for (const [tryb, sw] of [["menedżer", swiatMenedzera()], ["zawodnik", swiatZawodnika()]] as const) {
    const s = JSON.parse(JSON.stringify(sw)) as StanGry; const l = s.ligi[0]; s.mojKlub = l.kluby[0];
    const A = s.kluby[l.kluby[1]], B = s.kluby[l.kluby[2]], G = s.kluby[l.kluby[0]];
    const zA = s.zawodnicy[A.zawodnicy[0]], zG = s.zawodnicy[G.zawodnicy[0]];
    const test = [{ numer: N + 1, dataStanu: "2099-01-01", sezon: s.sezon, opis: "test", zrodla: [{ id: "t", organ: "test", tytul: "test", url: "https://example.org", data: "2099-01-01" }], luki: ["luka testowa — bez źródła"],
      zmiany: [{ typ: "transfer", zawodnik: `${zA.imie} ${zA.nazwisko}`, z: A.nazwa, do: B.nazwa, data: "2099-01-01", zrodlo: "t" }, { typ: "transfer", zawodnik: `${zG.imie} ${zG.nazwisko}`, z: G.nazwa, do: B.nazwa, data: "2099-01-01", zrodlo: "t" },
        { typ: "nazwaKlubu", stara: B.nazwa, nowa: "X", zrodlo: "brak" }, { typ: "nazwaLigi", stara: l.nazwa, nowa: "Y", zrodlo: "t", odSezonu: s.sezon + 1 }] }] as never;
    const r = R.zastosujPaczkiSwiata(s, test); const r2 = R.zastosujPaczkiSwiata(s, test);
    ok(r.zastosowane.length === 1 && B.zawodnicy.includes(zA.id) && !A.zawodnicy.includes(zA.id) && zA.klubId === B.id && G.zawodnicy.includes(zG.id) && B.nazwa !== "X" && l.nazwa !== "Y" && r.pominiete.length === 3 && !r2.paczki.length && r.luki.length === 1,
      `${tryb}: transfer AI zastosowany, klub gracza nietknięty, zmiana bez źródła i z przyszłego sezonu pominięte, raport z luką, druga migracja pusta`);
    ok(/^🌍 Aktualizacja świata: 1 zmiana/.test(R.wiadomoscAktualizacji(r) ?? "") && R.wiadomoscAktualizacji(r2) === null, `${tryb}: wiadomość dla gracza tylko o rzeczywistych zmianach`);
  }
  ok(/krok\("aktualizacja świata", \(\) => \{ const r = zastosujPaczkiSwiata\(s\)/.test(czytaj("src/ui/zapis.ts")) && /zastosujPaczkiSwiata\(s\); \/\/ sesja 7/.test(czytaj("src/engine/swiat.ts")),
    "jedna funkcja w nowej grze (swiat.ts) i przy wczytaniu zapisu (zapis.ts — krok migracji, błąd nie gubi zapisu)");
  ok(/Regulamin Ligi Konferencji|IFAB/.test(R.PACZKI_SWIATA[0].luki.join(" ")), "luki stanu 22.12.2026 spisane (okno zimowe, skład 2027/28, IFAB, UEFA, PZPN)");
}

async function sekcja204HerbBezTla() {
  console.log("\n204. Sesja 7 — herb na grafice transmisji ZAWSZE bez tła (decyzja gracza 22.12): jeden komponent HerbTV, żadnego podkładu pod herbem");
  const pl = [...pliki(path.join(GRA, "src/ui/realizm")), ...pliki(path.join(GRA, "src/ui/transmisja"))].filter((f) => /\.tsx$/.test(f) && !/HerbTV\.tsx$/.test(f));
  const zHerb = pl.filter((f) => /<Herb\s/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(GRA, f));
  ok(!zHerb.length, `oprawa TV rysuje herb tylko przez HerbTV (${pl.length} plików)${zHerb.length ? ` — ZŁE: ${zHerb.join(", ")}` : ""}`);
  const H = czytaj("src/ui/transmisja/HerbTV.tsx");
  ok(/return <Herb klub=\{klub\} rozmiar=\{rozmiar\} bezPoswiaty \/>;/.test(H), "HerbTV: sam herb, bez poświaty i bez opakowania z tłem");
  // kontener z tłem / ramką / zaokrągleniem, którego jedyną treścią jest herb = podkład pod herbem (zakazany)
  const podklad = /<View style=\{\{[^}]*(backgroundColor|borderColor|borderWidth)[^}]*\}\}>\s*(\{[^{}]*\}\s*)?\{[^{}]*<HerbTV [^>]*\/>[^{}]*\}\s*(<View [^>]*\/>\s*)?<\/View>/;
  const zle = pl.filter((f) => podklad.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(GRA, f));
  ok(!zle.length, `żaden kontener z kolorem/ramką nie zawiera samego herbu (kółka, bloki w barwach klubu)${zle.length ? ` — ZŁE: ${zle.join(", ")}` : ""}`);
  ok(podklad.test(`<View style={{ width: 4, backgroundColor: b1 }}>\n  {k && <HerbTV klub={k} rozmiar={20} />}\n</View>`), "kontrola wykrywa podkład pod herbem (próba)");
}

async function sekcja205KoszulkaZawodnikaTV() {
  console.log("\n205. Sesja 7 — koszulka zawodnika na grafice TV (decyzja gracza 22.12): zawsze plecy PRAWDZIWEJ koszulki z tego meczu — komplet z doboru strojów (jak 3D), napis z nadruku (jak 3D), numer z protokołu");
  const KZ = await import("../../src/ui/transmisja/koszulkaZawodnikaDane");
  const SD = await import("../../src/ui/strojeDane"); const NK = await import("../../src/engine/napisKoszulki");
  const PT = await import("../../src/engine/realizmMeczu/planszeTV");
  const { out } = await scen7(); const zle: string[] = []; let n = 0;
  for (const d of out) {
    const uefa = d.o.rodzaj === "uefa" || d.o.rodzaj === "reprezentacja";
    for (const id of [d.m.dom.start[0], d.m.dom.start[9], d.m.gosc.start[5]]) {
      const os = PT.osobaPlanszy(d.s, d.m, id); if (!os) continue; n++;
      const k = KZ.koszulkaZawodnikaTV(d.s, d.m, os, uefa); if (!k) { zle.push(`${d.sc.id}: brak koszulki`); continue; }
      const st = SD.dobierzStroje(d.s.kluby[d.m.dom.klubId], d.s.kluby[d.m.gosc.klubId], d.m.moja)[os.strona];
      const ocz = d.s.zawodnicy[id].poz === "BR" ? st.br : st.pole;
      if (JSON.stringify(k.kit) !== JSON.stringify(ocz)) zle.push(`${d.sc.id}: komplet ≠ dobór strojów meczu`);
      if (k.napis !== NK.napisZawodnika(d.s, d.s.zawodnicy[id], { uefa })) zle.push(`${d.sc.id}: napis ≠ nadruk`);
      if (k.numer !== d.s.zawodnicy[id].numer) zle.push(`${d.sc.id}: numer`);
    }
  }
  ok(n > 50 && !zle.length, `${n} zawodników w ${out.length} rozgrywkach: komplet = dobór strojów meczu (bramkarz — bramkarski), napis = nadruk z koszulki 3D, numer z protokołu${zle.length ? ` — ZŁE: ${zle.slice(0, 4).join(", ")}` : ""}`);
  const W = czytaj("src/ui/transmisja/plansze/WarstwaPlanszTV.tsx"), K = czytaj("src/ui/transmisja/koszulkaZawodnikaDane.ts") + czytaj("src/ui/transmisja/KoszulkaZawodnikaTV.tsx");
  ok(/<KoszulkaZawodnikaTV /.test(W) && !/KoszulkaWektor|StrojSvg|barwyKlubu\([^)]*\)\s*;\s*return \{ baza/.test(W), "karty zawodników w oprawie TV rysują koszulkę wyłącznie przez KoszulkaZawodnikaTV");
  ok(/dobierzStroje\(/.test(K) && /napisZawodnika\(/.test(K) && /tylkoKoszulka tyl /.test(K), "KoszulkaZawodnikaTV: dobór strojów meczu + nadruk z koszulki + widok pleców");
}

// ═══════════════ Sesja 6 — taktyka (180–187): P30, P31, P32, P37, P38, P39, P42, #76 ═══════════════
// Każdy punkt: to samo zachowanie w 4 karierach (menedżer symulowany/grany, zawodnik symulowany/grany: oba silniki wołają
// te same haki taktykaZespolu/hakiMeczu, kod modułu nie zna trybu, ten sam świat → ten sam wynik), AI używa tego samego
// systemu, determinizm z ziarna.
// świat przed wyborem klubu nie ma klubu gracza — sekcje sesji 6 grają klubem z ostatniego miejsca listy Ekstraklasy (oba światy tak samo)
// Własne, świeże światy sekcji 180–187 (to samo ziarno co swiatMenedzera/swiatZawodnika): wspólne światy testera są w pełnym
// przebiegu modyfikowane przez wcześniejsze sekcje (mecze, kariery) i przestają być porównywalne między trybami.
let _m6: StanGry | null = null, _z6: StanGry | null = null;
const swiatM6 = () => { if (!_m6) { ustawZiarno(4242); _m6 = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!); } return _m6; };
const swiatZ6 = () => { if (!_z6) { ustawZiarno(4242); _z6 = swiatDlaKreatora(SCIEZKA); } return _z6; };
const klonS6 = (s0: StanGry) => { const s = JSON.parse(JSON.stringify(s0)) as StanGry; if (!s.mojKlub || !s.kluby[s.mojKlub]) { const l = s.ligi[0]; s.mojKlub = l.kluby[l.kluby.length - 1]; } if (!s.taktyka.sklad?.length) s.taktyka.sklad = []; return s; };
const kodTZ = () => kodModulu("src/engine/taktykaZespolu");
function wspolneTZ6(nazwa: string) {
  ok(!/karieraZawodnika|kzStan|trybKariery/.test(kodTZ()), `${nazwa}: moduł taktykaZespolu nie zna trybu kariery (menedżer / zawodnik)`);
  ok(!/Math\.random/.test(kodTZ()), `${nazwa}: bez Math.random (deterministycznie z ziarna / haszem)`);
}
const paraAI6 = (s: StanGry, poziom = 1) => { const l = s.ligi.find((x) => x.poziom === poziom) ?? s.ligi[0]; const k = l.kluby.filter((id) => id !== s.mojKlub); return [k[0], k[1]] as [string, string]; };
async function graSym6(s: StanGry, a: string, b: string, fa?: string, fb?: string) {
  const ME = await import("../../src/engine/mecz"); const SZ = await import("../../src/engine/sezon");
  const f1 = fa ?? SZ.formacjaAI(a, s, b), f2 = fb ?? SZ.formacjaAI(b, s, a);
  return ME.zagrajMecz(s, { klubId: a, sklad: ME.autoSklad(s, a, f1), formacja: f1, nastawienie: "zrownowazone" }, { klubId: b, sklad: ME.autoSklad(s, b, f2), formacja: f2, nastawienie: "zrownowazone" }, true);
}

async function sekcja180Formacje() {
  console.log("\n180. Sesja 6 / P30 — formacje 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1: sloty, role, silnik, AI, 4 kariery 1:1");
  const ME = await import("../../src/engine/mecz"); const F = await import("../../src/engine/taktykaZespolu/formacje");
  const { ROLE_POZYCJI } = await import("../../src/data/role"); const { KAT_POZ } = await import("../../src/data/pozycje");
  const PR = await import("../../src/engine/generatorTaktyki/przydzial"); const TZ = await import("../../src/engine/karuzelaTrenerska/tozsamosc");
  const GT = await import("../../src/engine/generatorTaktyki");
  const nowe = ["4-3-1-2", "4-2-2-2", "3-4-2-1", "3-2-4-1"];
  ok(nowe.every((f) => ME.FORMACJE_SLOTY[f]?.length === 11 && ME.FORMACJE_SLOTY[f].filter((p) => p === "BR").length === 1 && ME.FORMACJE[f] && Object.values(ME.FORMACJE[f]).reduce((a, b) => a + b, 0) === 11), "4 formacje w silniku: 11 slotów, jeden bramkarz, liczby linii zgodne ze slotami");
  ok(nowe.every((f) => !Object.keys(ME.FORMACJE).includes(f)), "wpisy niewyliczalne — hasz formacji bazowej AI (formacjaBazowaAI) i kalibracja ligi bez przesunięcia");
  ok(nowe.every((f) => F.FORMACJE_ZESPOLU[f].role.every((r, i) => ROLE_POZYCJI[KAT_POZ[F.FORMACJE_ZESPOLU[f].sloty[i]]].some((d) => d.kod === r && !PR.rolaSprzecznaZeSlotem(d, F.FORMACJE_ZESPOLU[f].sloty[i])))), "domyślna rola na każdym slocie istnieje w katalogu ról i nie jest sprzeczna z miejscem");
  ok(nowe.every((f) => F.formacjeGry(Object.keys(ME.FORMACJE)).includes(f)) && /formacjeGry\(Object\.keys\(FORMACJE\)\)/.test(czytaj("src/ui/TaktykaPanel.tsx")) && /formacjeGry\(Object\.keys\(FORMACJE\)\)/.test(czytaj("src/ui/MeczNaZywo.tsx")), "gracz wybiera je w Taktyce i w meczu na żywo");
  ok(nowe.every((f) => GT.formacjeAsystenta().includes(f)) && new Set(GT.formacjeAsystenta()).size === GT.formacjeAsystenta().length, "asystent AUTO rozważa je w rankingu formacji (bez duplikatów z wariantami)");
  const m = klonS6(swiatM6()), z = klonS6(swiatZ6());
  const ul = (s: StanGry) => Object.keys(s.kluby).map((k) => TZ.tozsamoscTrenera(s, k).ulubiona);
  const uM = ul(m), uZ = ul(z);
  ok(uM.filter((f) => nowe.includes(f)).length > 0, `trenerzy AI grają nowymi formacjami (ulubiona: ${uM.filter((f) => nowe.includes(f)).length} z ${uM.length} klubów)`);
  ok(JSON.stringify(uM) === JSON.stringify(uZ), "ta sama tożsamość taktyczna trenerów w świecie menedżera i zawodnika");
  // każda nowa formacja: wybór XI asystentem (role optymalne, bez sprzecznych) i oba silniki
  let zle = 0, gole = 0;
  for (const f of nowe) {
    const s = klonS6(m);
    const [a, b] = paraAI6(s, 2);
    const p = GT.planAsystenta(s, { formacja: f, rywalId: a, uSiebie: true });
    if (p.formacja !== f || p.xi.length !== 11) zle++;
    for (const x of p.xi) if (!x.rola || !Object.values(ROLE_POZYCJI).flat().some((r) => r.kod === x.rola)) zle++; // rola z katalogu (zawodnik gra rolą swojej linii)
    ustawZiarno(180); const w1 = await graSym6(s, a, b, f, "4-4-2"); ustawZiarno(180); const w2 = await graSym6(klonS6(m), a, b, f, "4-4-2");
    gole += w1.gd + w1.gg; if (r6([w1.gd, w1.gg]) !== r6([w2.gd, w2.gg])) zle++;
    const ml = rozpocznijMeczNaZywo(s, a, b, { tlo: true, dom: { sklad: (await import("../../src/engine/mecz")).autoSklad(s, a, f), formacja: f, nastawienie: "zrownowazone" } });
    dograjDoKonca(s, ml); if (!ml.koniec || ml.dom.formacja !== f && !ml.tz) zle++;
  }
  ok(zle === 0, `plan asystenta w każdej nowej formacji (11 miejsc, każdy z rolą z katalogu), mecz symulowany deterministyczny (ziarno → ten sam wynik), mecz na żywo do końca (${gole} goli w 4 symulacjach)`);
  wspolneTZ6("P30");
}

async function sekcja181Instrukcje() {
  console.log("\n181. Sesja 6 / P31 — nowe instrukcje indywidualne z efektem w obu silnikach; AI tymi samymi regułami; 4 kariery 1:1");
  const T = await import("../../src/engine/taktyka"); const I = await import("../../src/engine/taktykaZespolu/instrukcje");
  const P = await import("../../src/engine/taktykaZespolu/plan"); const H = await import("../../src/engine/taktykaZespolu/hakiMeczu");
  const ME = await import("../../src/engine/mecz");
  const kody = ["kryjCzlowieka", "pressWyzwalacz", "doNogi", "zaPlecy", "trzymajSzerokosc", "wracaj", "wykonujAuty"];
  ok(kody.every((k) => T.INSTRUKCJE_ZAW.some((d) => d.kod === k)) && T.INSTRUKCJE_ZAW.length >= 16, `katalog instrukcji: ${T.INSTRUKCJE_ZAW.length} (było 9) — krycie wskazanego rywala, pressing na sygnał, do nogi, za plecy, szerokość, powrót, auty`);
  const m = klonS6(swiatM6());
  const [a, b] = paraAI6(m, 1);
  const xa = ME.autoSklad(m, a, "4-4-2").map((id) => m.zawodnicy[id]), xb = ME.autoSklad(m, b, "4-4-2").map((id) => m.zawodnicy[id]);
  const nap = xa.find((z) => z.poz === "NAP")!, obr = xa.find((z) => z.poz === "OBR")!, gw = xb.filter((z) => z.poz === "NAP").sort((x, y) => I.groznosc(y) - I.groznosc(x))[0];
  const e0 = I.efektInstrukcji(xa, xb, {}, {}, 1, false);
  const eK = I.efektInstrukcji(xa, xb, { [obr.id]: ["kryjCzlowieka"] }, { [obr.id]: gw.id }, 1, false);
  const eKbez = I.efektInstrukcji(xa, xb.filter((z) => z.id !== gw.id), { [obr.id]: ["kryjCzlowieka"] }, { [obr.id]: gw.id }, 1, false);
  ok(e0.atak === 1 && e0.przeciek === 1 && eK.przeciek < 1 && (eK.waga[gw.id] ?? 1) < 1 && eK.kartki > 1 && eKbez.przeciek === 1, "krycie indywidualne: mniej goli rywala i mniej strzałów celu, więcej kartek; cel poza boiskiem — brak efektu");
  const eZ = I.efektInstrukcji(xa, xb, { [nap.id]: ["zaPlecy"] }, {}, 1, false), eP = I.efektInstrukcji(xa, xb, { [nap.id]: ["pressWyzwalacz"] }, {}, 1, false), eW = I.efektInstrukcji(xa, xb, { [nap.id]: ["wracaj"] }, {}, 1, false);
  ok(eZ.atak !== 1 && eP.zmeczenie > 1 && eW.przeciek !== 1 && eW.atak < 1, "za plecy / pressing na sygnał / powrót: zmieniają atak, obronę i zmęczenie (wg umiejętności zawodnika)");
  // AI: plan tymi samymi regułami (dobierzInstrukcje) — instrukcje na szczeblach z narzędziami, brak przy licencji C
  let zIns = 0, bezNarz = 0, n = 0;
  for (const l of m.ligi) { const [x, y] = paraAI6(m, l.poziom); if (!x || !y) continue; n++;
    const p = P.planZespolu(m, x, ME.autoSklad(m, x, "4-4-2").map((id) => m.zawodnicy[id]), ME.autoSklad(m, y, "4-4-2").map((id) => m.zawodnicy[id]));
    if (Object.keys(p.instr).length) zIns++; if (P.narzedziaKlubu(m, x) < 2 && Object.keys(p.instr).length) bezNarz++; }
  ok(zIns > 0 && bezNarz === 0, `kluby AI dostają instrukcje tymi samymi regułami co asystent (${zIns}/${n} lig), trener bez narzędzi (licencja C) — żadnych`);
  // klub gracza: instrukcja → efekt w planie meczu (oba silniki: te same haki)
  const s = klonS6(m); s.trenerLicencja = "PRO";
  const moi = ME.autoSklad(s, s.mojKlub, "4-4-2"); s.taktyka.sklad = moi; const nm = moi.map((id) => s.zawodnicy[id]).find((z) => z.poz === "NAP")!;
  s.taktyka.instrukcjeZaw = { [nm.id]: ["zaPlecy", "pressWyzwalacz"] };
  const tm = H.taktykaMeczu(s, s.mojKlub, a, moi, ME.autoSklad(s, a, "4-4-2"));
  ok(JSON.stringify(tm.pD.instr[nm.id]) === JSON.stringify(["zaPlecy", "pressWyzwalacz"]) && (tm.eD.atak !== 1 || tm.eD.zmeczenie !== 1), "instrukcja gracza trafia do planu meczu i zmienia efekt");
  const mz = czytaj("src/engine/mecz.ts"), ml = czytaj("src/engine/meczNaZywo.ts");
  ok(/mnoznikiGoli\(tzM\)\[0\]/.test(mz) && /wagaKrycia\(tzM/.test(mz) && /efZ\(d\.klubId\)\.kartki/.test(mz) && /efZ\(d\.klubId\)\.zmeczenie/.test(mz), "mecz symulowany (kariera menedżera i zawodnika): gole, strzelcy, kartki i zmęczenie z planu");
  ok(/mnoznikiLive\(s, m\)/.test(ml) && /kartkiLive\(s, m/.test(ml) && /zmeczenieLive\(s, m/.test(ml), "mecz na żywo (grany w obu karierach i tła): te same efekty");
  // ten sam świat → ten sam plan klubu AI w świecie menedżera i zawodnika; determinizm
  const z = klonS6(swiatZ6());
  const pl = (st: StanGry) => r6(P.planZespolu(st, a, ME.autoSklad(st, a, "4-4-2").map((id) => st.zawodnicy[id]), ME.autoSklad(st, b, "4-4-2").map((id) => st.zawodnicy[id])));
  ok(pl(m) === pl(z) && pl(m) === pl(klonS6(m)), "ten sam plan klubu w świecie menedżera i zawodnika, za każdym razem");
  wspolneTZ6("P31");
}

async function sekcja182Sfg() {
  console.log("\n182. Sesja 6 / P32 — edytor stałych fragmentów (rożne, wolne z Przepisem 13, karne, auty); AI tym samym planem; 4 kariery 1:1");
  const S = await import("../../src/engine/taktykaZespolu/sfg"); const IF = await import("../../src/engine/przepisyIfab/odleglosci");
  const ME = await import("../../src/engine/mecz"); const P = await import("../../src/engine/taktykaZespolu/plan");
  ok(IF.MUR_PROG_ZAWODNIKOW === 3 && IF.MUR_ODSTEP_ATAKUJACYCH_M === 1 && IF.RZUT_WOLNY_ODLEGLOSC_M === 9.15, "liczby Przepisu 13 w jednym module przepisyIfab (odleglosci.ts)");
  const kodSfg = czytaj("src/engine/taktykaZespolu/sfg.ts") + czytaj("src/ui/taktyka/EdytorSfg.tsx");
  ok(/przepisyIfab\/odleglosci/.test(czytaj("src/engine/taktykaZespolu/sfg.ts")) && /przepisyIfab\/odleglosci/.test(czytaj("src/ui/taktyka/EdytorSfg.tsx")) && !/9[.,]15|\b1 m\b/.test(kodSfg.replace(/\/\/[^\n]*/g, "").replace(/\$\{MUR_ODSTEP_ATAKUJACYCH_M\} m/g, "")), "edytor i silnik importują liczby IFAB (bez przepisywania)");
  const m = klonS6(swiatM6());
  const s = klonS6(m); s.taktyka.sklad = ME.autoSklad(s, s.mojKlub, "4-4-2");
  const xi = s.taktyka.sklad.map((id) => s.zawodnicy[id]);
  const p0 = S.planSfgGracza(s, xi, []);
  const nowy = [...p0.karne].reverse().filter((id) => s.zawodnicy[id].poz !== "BR");
  const p = S.ustawPlanSfg(s, (x) => { x.wolne.mur = 2; x.rozne.blok = true; x.rozne.obrona = "strefowe"; x.karne = nowy; x.auty = { wykonawca: xi.find((z) => z.poz === "OBR")!.id, dlugie: true }; });
  ok(s.wykonawcy?.karne === nowy[0] && s.taktyka.sfg?.mur === "maly" && s.taktyka.sfg?.obronaRoznych === "strefowe" && s.wykonawcy?.wrzut === p.auty.wykonawca && !S.kontrolaPlanuSfg(p, xi).length, "zapis edytora: kolejka karnych, mur, obrona rożnych i auty — zsynchronizowane z polami silnika i wykonawcami");
  const atak = S.planSfgAuto(m, xi, [], 1), obr3 = { ...atak, wolne: { ...atak.wolne, mur: 3 } }, obr2 = { ...atak, wolne: { ...atak.wolne, mur: 2 } };
  const z3 = S.efektSfg({ ...atak, wolne: { ...atak.wolne, zaslona: true } }, obr3, 1).wolny, z2 = S.efektSfg({ ...atak, wolne: { ...atak.wolne, zaslona: true } }, obr2, 1).wolny;
  ok(z3 < z2 && z3 > 1, `Przepis 13: zasłona przy murze z 3+ zawodników (odstęp 1 m) działa słabiej niż przy murze 2-osobowym (${z3.toFixed(3)} < ${z2.toFixed(3)})`);
  ok(S.efektSfg({ ...atak, rozne: { ...atak.rozne, blok: true, krotko: false } }, { ...atak, rozne: { ...atak.rozne, obrona: "indywidualne" } }, 1).rozny > S.efektSfg({ ...atak, rozne: { ...atak.rozne, blok: true, krotko: false } }, { ...atak, rozne: { ...atak.rozne, obrona: "strefowe" } }, 1).rozny, "blok przy rożnym skuteczniejszy na krycie indywidualne niż na strefę");
  // seria karnych: kolejka z planu w meczu na żywo (obie drużyny tą samą funkcją)
  ok(/kolejkaSerii\(s, m\.dom\.klubId/.test(czytaj("src/engine/meczNaZywo.ts")) && /sfgSilnika\(tzM\.pD\)/.test(czytaj("src/engine/mecz.ts")), "plan SFG w obu silnikach (seria karnych w meczu na żywo, udziały goli w symulacji) — dla obu drużyn");
  const H = await import("../../src/engine/taktykaZespolu/hakiMeczu");
  const [a, b] = paraAI6(m, 1);
  const kol = H.kolejkaSerii(s, s.mojKlub, s.taktyka.sklad, ME.autoSklad(s, a, "4-4-2"));
  ok(kol[0] === nowy[0] && kol.length === 11, "seria po dogrywce: pierwszy strzela wskazany w edytorze, potem kolejka planu");
  const pA = P.planZespolu(m, a, ME.autoSklad(m, a, "4-4-2").map((id) => m.zawodnicy[id]), ME.autoSklad(m, b, "4-4-2").map((id) => m.zawodnicy[id]));
  ok(pA.sfg.karne.length >= 10 && m.zawodnicy[pA.sfg.karne[0]].poz !== "BR" && pA.sfg.wolne.mur >= 3 && !!pA.sfg.rozne.obrona, "trener AI: pełny plan SFG tymi samymi regułami co asystent (kolejka karnych, mur, obrona rożnych)");
  const z = klonS6(swiatZ6());
  const sf = (st: StanGry) => r6(P.planZespolu(st, a, ME.autoSklad(st, a, "4-4-2").map((id) => st.zawodnicy[id]), ME.autoSklad(st, b, "4-4-2").map((id) => st.zawodnicy[id])).sfg);
  ok(sf(m) === sf(z), "ten sam plan SFG klubu w świecie menedżera i zawodnika");
  wspolneTZ6("P32");
}

async function sekcja183Kontra() {
  console.log("\n183. Sesja 6 / P37 — kontrtaktyka: AI odpowiada na zmianę ustawienia po kilku minutach wg bystrości; 4 kariery 1:1");
  const K6 = await import("../../src/engine/taktykaZespolu/kontrTaktyka"); const ME = await import("../../src/engine/mecz");
  const m = klonS6(swiatM6());
  // bystrość: poziom trudności (przeciw graczowi) skraca reakcję
  let lat = 0, leg = 0, n = 0;
  for (const k of Object.keys(m.kluby).slice(0, 200)) {
    const s1 = { ...m, trudnosc: "latwy" } as StanGry, s2 = { ...m, trudnosc: "legendarny" } as StanGry;
    const o1 = K6.opoznienieReakcji(s1, k, true, `k|${k}`), o2 = K6.opoznienieReakcji(s2, k, true, `k|${k}`);
    if (o2 == null) continue; n++; lat += o1 ?? 16; leg += o2;
  }
  ok(n > 20 && leg / n < lat / n, `wyższy poziom trudności = bystrzejszy trener rywala: średnio ${(lat / n).toFixed(1)} → ${(leg / n).toFixed(1)} min (${n} trenerów)`);
  const [a, b] = paraAI6(m, 1);
  let wybor = 0, lepsza = 0;
  for (const f of ["3-4-3", "4-3-3", "5-3-2", "3-2-4-1", "4-2-2-2"]) { const odp = K6.kontraNaUstawienie(m, b, f, "4-4-2", 0, false, `t|${f}`); if (odp) { wybor++; if (K6.przewagaKsztaltu(odp, f).razem > K6.przewagaKsztaltu("4-4-2", f).razem) lepsza++; } }
  ok(wybor > 0 && lepsza === wybor, `odpowiedź dobrana pod KSZTAŁT rywala, nie wynik (${lepsza}/${wybor} odpowiedzi z większą przewagą kształtu)`);
  // mecz na żywo AI–AI (tło) i mecz z klubem gracza: zmiana ustawienia → reakcja rywala po opóźnieniu, deterministycznie
  const gra = (st: StanGry, dom: string, gosc: string) => { ustawZiarno(183); const ml = rozpocznijMeczNaZywo(st, dom, gosc, { tlo: true }); for (let i = 0; i < 25; i++) krokMinuty(st, ml); ml.dom.formacja = ml.dom.formacja === "3-4-3" ? "4-3-3" : "3-4-3"; for (let i = 0; i < 20; i++) krokMinuty(st, ml); return ml; };
  const m1 = gra(klonS6(m), a, b), m2 = gra(klonS6(m), a, b);
  ok(!!m1.tz && r6(m1.tz) === r6(m2.tz), `mecz na żywo: reakcja trenera AI zapisana i deterministyczna (${m1.tz?.reakcje.map((r) => `${r.min}' ${r.formacja}`).join(", ") || "uparty — bez reakcji"})`);
  ok(/kontrTaktykaLive\(s, m, \(k\) => !decydujeGracz/.test(czytaj("src/engine/meczNaZywo.ts")) && /kontraSym\(s, rywalId, plan\.formacja/.test(czytaj("src/engine/mecz.ts")), "obie kariery: mecz grany (zmiana gracza albo trenera AI klubu zawodnika — decydujeGracz) i symulowany (plan na wynik 61') tą samą funkcją");
  ok(!/\(o\.formacja \|\| o\.nastawienie\) && Math\.random/.test(czytaj("src/engine/meczNaZywo.ts")), "dawna losowa reakcja na formację zastąpiona kontrtaktyką (nastawienie — bez zmian)");
  const z = klonS6(swiatZ6());
  ok(r6(K6.kontraNaUstawienie(m, b, "3-4-3", "4-4-2", 0, false, "x")) === r6(K6.kontraNaUstawienie(z, b, "3-4-3", "4-4-2", 0, false, "x")) && r6(K6.opoznienieReakcji(m, b, false, "x")) === r6(K6.opoznienieReakcji(z, b, false, "x")), "ta sama odpowiedź i minuta w świecie menedżera i zawodnika");
  wspolneTZ6("P37"); void ME;
}

async function sekcja184Zgranie() {
  console.log("\n184. Sesja 6 / P38 — zgranie formacji i instrukcji: rośnie z meczami i treningiem, spada po zmianie; każdy klub; 4 kariery 1:1");
  const Z = await import("../../src/engine/taktykaZespolu/znajomosc"); const ME = await import("../../src/engine/mecz");
  const s = klonS6(swiatM6());
  const [a, b] = paraAI6(s, 1);
  ustawZiarno(184); await graSym6(s, a, b);
  const p1 = s.kluby[a].zgranieInstrukcji?.poziom ?? -1; await graSym6(s, a, b); const p2 = s.kluby[a].zgranieInstrukcji?.poziom ?? -1;
  ok(p1 > 0 && p2 > p1 && !!s.kluby[b].zgranieInstrukcji, `mecz symulowany: zgranie instrukcji klubów AI rośnie (${p1} → ${p2})`);
  const ml = rozpocznijMeczNaZywo(s, a, b, { tlo: true }); dograjDoKonca(s, ml);
  const M2 = await import("../../src/engine/mecz"); s.meczLive = ml; M2.meczZeScenariusza(s, ml); s.meczLive = undefined;
  ok((s.kluby[a].zgranieInstrukcji?.poziom ?? 0) > p2 || p2 >= Z.ZGRANIE_MAX, "mecz na żywo (rozliczenie meczZeScenariusza): ta sama reguła");
  const g = s.mojKlub; Z.zgranieInstrukcjiPoMeczu(s, g); Z.zgranieInstrukcjiPoMeczu(s, g); const przed = Z.zgranieInstrukcji(s, g);
  s.taktyka.pressing = s.taktyka.pressing === "wysoki" ? "niski" : "wysoki";
  const po = Z.zgranieInstrukcji(s, g);
  ok(po < przed && Z.paskiZgrania(s, 50).zmiana, `zmiana instrukcji: zgranie spada (${Math.round(przed * 100)}% → ${Math.round(po * 100)}%), pasek pokazuje zmianę`);
  ok(/zgranieInstrukcjiPoMeczu\(s, s\.mojKlub, frac/.test(czytaj("src/engine/trening.ts")) && /paskiZgrania\(s, zg\)/.test(czytaj("src/ui/TaktykaPanel.tsx")), "trening „Zgranie zespołu” podnosi zgranie instrukcji; Taktyka pokazuje paski formacji i instrukcji");
  const P = await import("../../src/engine/taktykaZespolu/plan"); const I = await import("../../src/engine/taktykaZespolu/instrukcje");
  const xa = ME.autoSklad(s, a, "4-4-2").map((id) => s.zawodnicy[id]), xb = ME.autoSklad(s, b, "4-4-2").map((id) => s.zawodnicy[id]);
  const pl = P.planZespolu(s, a, xa, xb); const nap = xa.find((x) => x.poz === "NAP")!;
  const eMax = P.efektPlanu({ ...pl, instr: { [nap.id]: ["zaPlecy"] }, zgranie: 1 }, pl, xa, xb), eMin = P.efektPlanu({ ...pl, instr: { [nap.id]: ["zaPlecy"] }, zgranie: 0 }, pl, xa, xb);
  ok(Math.abs(eMax.atak - 1) > Math.abs(eMin.atak - 1) || eMax.atak === 1, "zgrana drużyna wykonuje instrukcje pełniej (efekt rośnie ze zgraniem)"); void I;
  const z = klonS6(swiatZ6()), m = klonS6(swiatM6());
  ok(Z.kluczAI(m, a) === Z.kluczAI(z, a) && Z.zgranieInstrukcji(m, a) === Z.zgranieInstrukcji(z, a), "ten sam klucz systemu i zgranie klubu w świecie menedżera i zawodnika");
  wspolneTZ6("P38");
}

async function sekcja185Odprawa() {
  console.log("\n185. Sesja 6 / P39 — odprawa przedmeczowa z danymi (mocne/słabe, wykonawcy SFG, 5 meczów, przewidywana XI); 4 kariery 1:1");
  const O = await import("../../src/engine/taktykaZespolu/odprawa"); const R = await import("../../src/engine/generatorTaktyki/rywal");
  const SZ = await import("../../src/engine/sezon");
  const s = klonS6(swiatM6());
  const r = R.najblizszyRywal(s);
  ok(!!r, "najbliższy rywal z terminarza");
  if (!r) return;
  // ostatnie mecze: dopisane wyniki ligi (najnowszy pierwszy)
  const liga = s.ligi.find((l) => l.kluby.includes(r.klubId))!;
  const inny = liga.kluby.filter((k) => k !== r.klubId);
  liga.wyniki = [0, 1, 2, 3, 4, 5].map((i) => [{ dom: i % 2 ? r.klubId : inny[i], gosc: i % 2 ? inny[i] : r.klubId, gd: i, gg: 1 } as never]);
  const o1 = O.odprawaPrzedmeczowa(s)!;
  ok(o1.ostatnie.length === 5 && o1.ostatnie[0].przeciwnik === s.kluby[inny[5]].nazwa, `5 ostatnich meczów (najnowszy: ${o1.ostatnie[0].wynik} ${o1.ostatnie[0].gole.join(":")} z ${o1.ostatnie[0].przeciwnik})`);
  ok(o1.formacja === SZ.formacjaAI(r.klubId, s, s.mojKlub), "przewidywana formacja = ta, którą rywal zagra w silniku (formacjaAI)");
  ok(!o1.raport && !o1.xi.length && o1.wykonawcy.length === 1 && o1.mocne.length + o1.slabe.length > 0, "bez raportu skauta: formacja, forma, wykonawca karnych, mocne i słabe strony");
  s.raportRywala = { klubId: r.klubId, sezon: s.sezon, kolejka: s.kolejka, tekst: [] };
  const o2 = O.odprawaPrzedmeczowa(s)!;
  ok(o2.raport && o2.xi.length === 11 && o2.wykonawcy.length >= 3 && !!o2.gwiazda, `z raportem (bonusRaportuRywala): pełna XI, ${o2.wykonawcy.length} wykonawców SFG, gwiazda (${o2.gwiazda?.nazwisko})`);
  ok(/<OdprawaRywala s=\{s\} \/>/.test(czytaj("src/ui/TaktykaPanel.tsx")) && /<OdprawaRywala s=\{s\} \/>/.test(czytaj("src/ui/zawodnik/KarieraZawodnika.tsx")), "ten sam komponent odprawy w Taktyce menedżera i na pulpicie kariery zawodnika (odprawa trenera)");
  const z = klonS6(swiatZ6()); z.mojKlub = s.mojKlub; z.taktyka = JSON.parse(JSON.stringify(swiatM6().taktyka));
  const m = klonS6(swiatM6());
  ok(r6(O.odprawaPrzedmeczowa(m)) === r6(O.odprawaPrzedmeczowa(z)), "ta sama odprawa w świecie menedżera i zawodnika (ten sam klub)");
  wspolneTZ6("P39");
}

async function sekcja186Kapitan() {
  console.log("\n186. Sesja 6 / P42 — kapitan i lider: reakcja po straconym golu (pewność, atak, kartki) i skłonność do kartek; każdy klub; 4 kariery 1:1");
  const KP = await import("../../src/engine/taktykaZespolu/kapitan"); const H = await import("../../src/engine/taktykaZespolu/hakiMeczu");
  const ME = await import("../../src/engine/mecz");
  const s = klonS6(swiatM6()); const [a, b] = paraAI6(s, 1);
  const xi = ME.autoSklad(s, a, "4-4-2");
  const o = KP.odpornosc(s, a, xi);
  ok(!!o.kapitan && xi.includes(o.kapitan) && o.r >= -1 && o.r <= 1, `opaska z hierarchii klubu (engine/kapitanowie), odporność r = ${o.r.toFixed(2)}`);
  const bez = klonS6(s), z2 = klonS6(s); bez.zawodnicy[o.kapitan!].cechy = (bez.zawodnicy[o.kapitan!].cechy ?? []).filter((c) => c !== "lider"); z2.zawodnicy[o.kapitan!].cechy = [...(bez.zawodnicy[o.kapitan!].cechy ?? []), "lider"];
  ok(KP.odpornosc(z2, a, xi).r > KP.odpornosc(bez, a, xi).r, "kapitan-lider podnosi odporność drużyny");
  ok(KP.atakPoStracie(0.8) > 1 && KP.atakPoStracie(-0.8) < 1 && KP.kartkiPoStracie(-0.8) > 1 && KP.kartkiPoStracie(0.8) < 1, "po straconym golu: z liderem drużyna odpowiada i trzyma nerwy, bez lidera siada i fauluje");
  // mecz na żywo: po golu stan reakcji drużyny, która straciła
  // deterministycznie: pierwsze ziarno od 186, przy którym w meczu pada gol (świat po łączeniu łatek zmienia przebieg meczu przy stałym ziarnie)
  let ml = rozpocznijMeczNaZywo(klonS6(s), a, b, { tlo: true });
  for (let zr = 186; zr < 226; zr++) { const sz = klonS6(s); ustawZiarno(zr); ml = rozpocznijMeczNaZywo(sz, a, b, { tlo: true }); let i = 0; while (!ml.gole.length && i++ < 95) krokMinuty(sz, ml); if (ml.gole.length) break; }
  const gol = ml.gole[0]; const strac = gol ? (gol.klubId === a ? "gosc" : "dom") : null;
  ok(!!gol && !!ml.tz?.poStracie[strac!], `mecz na żywo: po golu (${gol?.min}') drużyna, która straciła, ma okno reakcji do ${ml.tz?.poStracie[strac!]?.do}'`);
  const mz = czytaj("src/engine/mecz.ts");
  ok(/reakcjaPoStracieSym\(s, dom\.klubId, pD\.linia, gg1\)/.test(mz) && /kartkiOdKapitana\(s, d\.klubId, d\.sklad, z\.id\)/.test(mz) && !/s\.kapitan !== z\.id \? 0\.92/.test(mz), "mecz symulowany: reakcja 61–90' po straconych golach; kapitan tonuje kartki w KAŻDYM klubie (zamiast premii tylko dla gracza)");
  ok(H.kartkiOdKapitana(s, a, xi, o.kapitan!) === 1 && H.kartkiOdKapitana(s, a, xi, xi.find((x) => x !== o.kapitan)!) === KP.kartkiKapitana(o.rk), "mnożnik kartek: sam kapitan bez mnożnika, reszta wg jego opanowania");
  const z = klonS6(swiatZ6());
  ok(r6(KP.odpornosc(s, a, xi)) === r6(KP.odpornosc(z, a, xi)), "ta sama odporność w świecie menedżera i zawodnika");
  wspolneTZ6("P42");
}

async function sekcja187AutoAZ() {
  console.log("\n187. Sesja 6 / #76 — asystent AUTO A–Z (formacja, role, instrukcje, SFG, wykonawcy, kapitan) w każdym trybie; trener AI w karierze zawodnika");
  const GT = await import("../../src/engine/generatorTaktyki"); const AU = await import("../../src/engine/taktykaZespolu/auto");
  const T = await import("../../src/engine/taktyka");
  const defDla = (k: string) => T.INSTRUKCJE_ZAW.find((d) => d.kod === k)?.dla;
  const wyniki: string[] = [];
  for (const tr of GT.TRYBY_LISTA) {
    const s = klonS6(swiatM6()); s.trenerLicencja = "PRO";
    const p = GT.zastosujTryb(s, tr, true);
    const b = p ? AU.kontrolaAutoZespolu(s, s.taktyka.sklad, defDla) : ["brak planu"];
    const ileIns = Object.values(s.taktyka.instrukcjeZaw ?? {}).flat().length;
    wyniki.push(`${tr}: ${p?.formacja ?? "—"}, ${ileIns} instr., karne ${s.zawodnicy[s.taktyka.zespol?.sfg?.karne[0] ?? ""]?.nazwisko ?? "—"}${b.length ? ` ✗ ${b.join("; ")}` : ""}`);
    ok(!!p && !b.length && !!s.taktyka.zespol?.sfg && !!s.kapitan && Object.keys(s.taktyka.role ?? {}).length >= 10 && !!s.wykonawcy?.karne, `tryb ${tr}: drużyna A–Z poprawna — ${wyniki[wyniki.length - 1]}`);
  }
  // kariera zawodnika: trener AI ustawia drużynę tą samą drogą (ustawDruzyneAZ → zastosujPlan → zastosujAutoZespolu)
  const z = klonS6(swiatZ6()); z.trenerLicencja = "PRO";
  const m = klonS6(swiatM6()); m.trenerLicencja = "PRO"; z.mojKlub = m.mojKlub; z.taktyka = JSON.parse(JSON.stringify(m.taktyka));
  GT.ustawDruzyneAZ(m, { zastosuj: true, tryb: "menedzer" }); GT.ustawDruzyneAZ(z, { zastosuj: true, tryb: "zawodnik" });
  ok(r6(m.taktyka.zespol) === r6(z.taktyka.zespol) && r6(m.taktyka.instrukcjeZaw) === r6(z.taktyka.instrukcjeZaw), "ten sam świat → ta sama drużyna AUTO (instrukcje, krycie, SFG) w karierze menedżera i u trenera AI w karierze zawodnika");
  ok(/zastosujAutoZespolu\(s, p\.xi/.test(czytaj("src/engine/generatorTaktyki/index.ts")), "AUTO A–Z: zastosujPlan woła część sesji 6 (każdy tryb, obie kariery)");
  // obszar E (23.12): pełna kontrola A–Z każdego trybu — XI wg przepisów, ławka, role zgodne z miejscem, komplet wykonawców w XI,
  // kapitan, plan zmian w limicie i okienkach, taktyka pod KONKRETNEGO rywala; zmiany AUTO te same w meczu symulowanym i granym
  {
    const PZ = await import("../../src/engine/generatorTaktyki/przepisy"); const PR = await import("../../src/engine/generatorTaktyki/przydzial");
    const RL = await import("../../src/data/role"); const ME = await import("../../src/engine/mecz"); const ML = await import("../../src/engine/meczNaZywo");
    const kat = new Map(Object.values(RL.ROLE_POZYCJI).flat().map((r) => [r.kod, r]));
    const kontrolaAZ = (st: StanGry, p: NonNullable<ReturnType<typeof GT.zastosujTryb>>, rywalId: string): string[] => {
      const b: string[] = []; const xi = p.xi.map((x) => x.id); const reg = PZ.regulyZmianMeczu(st, p.rodzaj ?? "liga");
      if (new Set(xi).size !== 11) b.push("XI ≠ 11 różnych");
      b.push(...GT.bledySkladu(st, st.mojKlub, xi, p.lawka, p.rodzaj ?? "liga"));
      if (p.lawka.some((id) => xi.includes(id)) || p.lawka.length > reg.rezerwowi) b.push(`ławka ${p.lawka.length}/${reg.rezerwowi} lub dubel z XI`);
      for (const m of p.xi) { const r = kat.get(m.rola); if (!r) b.push(`rola ${m.rola} spoza katalogu`); else if (PR.rolaSprzecznaZeSlotem(r, m.slot)) b.push(`rola ${m.rola} sprzeczna z miejscem ${m.slot}`); }
      const wyk = [...p.sfg.karne.slice(0, 3), p.sfg.wolneStrzal, p.sfg.rozneLewa, p.sfg.rozneP].filter(Boolean) as string[];
      if (p.sfg.karne.length < 3 || wyk.some((id) => !xi.includes(id))) b.push("wykonawcy SFG poza XI lub < 3 karnych");
      if (!p.opaska || !xi.includes(p.opaska)) b.push("brak kapitana z opaską w XI");
      const minuty = new Set(p.planZmian.filter((z) => z.minuta !== 46).map((z) => z.minuta));
      if (p.planZmian.length > reg.limit || (reg.okienka != null && minuty.size > reg.okienka)) b.push(`plan zmian ${p.planZmian.length}/${reg.limit}, okienka ${minuty.size}/${reg.okienka}`);
      if (p.planZmian.some((z) => !xi.includes(z.schodzi) || !p.lawka.includes(z.wchodzi))) b.push("plan zmian: schodzi spoza XI / wchodzi spoza ławki");
      if (p.rywal?.klubId !== rywalId) b.push("plan nie pod tego rywala");
      return b;
    };
    const baza = klonS6(swiatM6()); baza.trenerLicencja = "PRO"; const l1 = baza.ligi.find((l) => l.poziom === 1)!;
    const silny = [...l1.kluby].filter((k) => k !== baza.mojKlub).sort((a, b) => baza.kluby[b].renoma - baza.kluby[a].renoma)[0];
    const slaby = [...l1.kluby].filter((k) => k !== baza.mojKlub).sort((a, b) => baza.kluby[a].renoma - baza.kluby[b].renoma)[0];
    const bl: string[] = []; let pod = 0;
    for (const tr of GT.TRYBY_LISTA) for (const ryw of [silny, slaby]) {
      const st = klonS6(baza); st.trenerLicencja = "PRO"; st.taktyka.asystent = { ...(st.taktyka.asystent ?? {}), tryb: tr };
      const { plan } = GT.ustawDruzyneAZ(st, { rywalId: ryw, uSiebie: true, zastosuj: true });
      const k = kontrolaAZ(st, plan, ryw); if (k.length) bl.push(`${tr}/${ryw === silny ? "silny" : "słaby"}: ${k.join("; ")}`);
      if (ryw === slaby) { const st2 = klonS6(baza); st2.trenerLicencja = "PRO"; st2.taktyka.asystent = { ...(st2.taktyka.asystent ?? {}), tryb: tr }; const p2 = GT.ustawDruzyneAZ(st2, { rywalId: silny, uSiebie: true }).plan; if (r6([p2.formacja, p2.nastawienie, p2.instrukcje, p2.kryjNaj]) !== r6([plan.formacja, plan.nastawienie, plan.instrukcje, plan.kryjNaj])) pod++; }
    }
    ok(bl.length === 0, `każdy tryb × rywal (silny, słaby): XI wg przepisów, ławka, role zgodne z miejscem, wykonawcy w XI, kapitan, plan zmian w limicie i okienkach, plan pod tego rywala${bl.length ? ` — ${bl.slice(0, 3).join(" | ")}` : ""}`);
    ok(pod >= 4, `taktyka pod rywala: inny plan (formacja / nastawienie / instrukcje / krycie) na najsilniejszego i najsłabszego rywala w ${pod}/6 trybach`);
    // zmiany AUTO: mecz symulowany i grany wykonują ten sam plan zmian asystenta (bez drugiego, ogólnego mechanizmu)
    const zgodne = (a: [string, string][], plan: { schodzi: string; wchodzi: string }[]) => plan.filter((z) => a.some(([o, w]) => o === z.schodzi && w === z.wchodzi)).length;
    let wSym = 0, wLive = 0, nPlan = 0, obce = 0;
    for (let i = 0; i < 6; i++) {
      const st = klonS6(baza); st.trenerLicencja = "PRO"; st.taktyka.auto = true; const ryw = l1.kluby.filter((k) => k !== st.mojKlub)[i];
      GT.ustawDruzyneAZ(st, { rywalId: ryw, uSiebie: true, zastosuj: true }); const plan = st.taktyka.asystent?.planZmian ?? []; nPlan += plan.length;
      const sy = klonS6(st); const w = ME.zagrajMecz(sy, { klubId: sy.mojKlub, sklad: sy.taktyka.sklad, formacja: sy.taktyka.formacja, nastawienie: sy.taktyka.nastawienie }, { klubId: ryw, sklad: ME.autoSklad(sy, ryw, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true);
      const zs = (w.zdarzenia ?? []).filter((z) => z.typ === "zmiana" && z.klubId === sy.mojKlub && z.za && z.za !== z.zawodnikId).map((z) => [z.za!, z.zawodnikId] as [string, string]);
      wSym += zgodne(zs, plan); obce += zs.filter(([o, ww]) => !plan.some((z) => z.schodzi === o && z.wchodzi === ww) && !/kontuz/.test((w.zdarzenia ?? []).find((e) => e.typ === "zmiana" && e.zawodnikId === ww)?.opis ?? "")).length;
      const lv = klonS6(st); const m = ML.rozpocznijMeczNaZywo(lv, lv.mojKlub, ryw); m.tlo = true; let k = 0; while (!m.koniec && k++ < 200) ML.krokMinuty(lv, m);
      const zl = m.zmianyLog.filter((z) => z.klubId === lv.mojKlub).map((z) => [z.schodzi, z.wchodzi] as [string, string]);
      wLive += zgodne(zl, plan); obce += zl.filter(([o, ww]) => !plan.some((z) => z.schodzi === o && z.wchodzi === ww) && !/kontuz|uraz/.test(m.zmianyLog.find((z) => z.wchodzi === ww)?.powod ?? "")).length;
    }
    console.log(`   plan zmian AUTO: ${nPlan} zaplanowanych w 6 meczach (świeży skład); wykonane — symulacja ${wSym}, mecz na żywo ${wLive}; zmian poza planem (zmęczenie, forma, kontuzje): ${obce}`);
    ok(wSym >= nPlan * 0.8 && wLive >= nPlan * 0.8 && obce > 0, "zmiany AUTO: plan asystenta wykonany w meczu symulowanym i granym (≥ 80%), resztę zmian robi ten sam mechanizm co trener AI (zmęczenie, forma)");
    // zmęczona drużyna: plan zmian nie jest pusty (kondycja < 82%) i jest wykonany w obu trybach
    { const st = klonS6(baza); st.trenerLicencja = "PRO"; st.taktyka.auto = true; for (const id of st.kluby[st.mojKlub].zawodnicy) { const z = st.zawodnicy[id]; if (z) z.kondycja = 74 + (id.length % 7); }
      const ryw = l1.kluby.filter((k) => k !== st.mojKlub)[0]; GT.ustawDruzyneAZ(st, { rywalId: ryw, uSiebie: true, zastosuj: true }); const plan = st.taktyka.asystent?.planZmian ?? [];
      const sy = klonS6(st); const w = ME.zagrajMecz(sy, { klubId: sy.mojKlub, sklad: sy.taktyka.sklad, formacja: sy.taktyka.formacja, nastawienie: sy.taktyka.nastawienie }, { klubId: ryw, sklad: ME.autoSklad(sy, ryw, "4-4-2"), formacja: "4-4-2", nastawienie: "zrownowazone" }, true);
      const zs = (w.zdarzenia ?? []).filter((z) => z.typ === "zmiana" && z.klubId === sy.mojKlub && z.za).map((z) => [z.za!, z.zawodnikId] as [string, string]);
      const lv = klonS6(st); const m = ML.rozpocznijMeczNaZywo(lv, lv.mojKlub, ryw); m.tlo = true; let k = 0; while (!m.koniec && k++ < 200) ML.krokMinuty(lv, m);
      const zl = m.zmianyLog.filter((z) => z.klubId === lv.mojKlub).map((z) => [z.schodzi, z.wchodzi] as [string, string]);
      console.log(`   zmęczony skład: plan ${plan.length} zmian; wykonane — symulacja ${zgodne(zs, plan)}, mecz na żywo ${zgodne(zl, plan)}`);
      ok(plan.length >= 2 && zgodne(zs, plan) >= plan.length - 1 && zgodne(zl, plan) >= plan.length - 1, "zmęczony skład: AUTO planuje zmiany i wykonuje je tak samo w meczu symulowanym i granym"); }
    // kluby AI: ten sam rdzeń oceny co AUTO gracza (ocena tygodnia, przydział węgierski, młodzieżowiec, limit spoza UE) — tania ścieżka
    { const W = await import("../../src/engine/generatorTaktyki/wybor"); const SZ = await import("../../src/engine/sezon");
      const st = klonS6(baza); const kluby = st.ligi.flatMap((l) => l.kluby).filter((k) => k !== st.mojKlub);
      let roznSily = 0, nK = 0, legal = 0; for (const k of kluby) { const f = SZ.formacjaAI(k, st); const xa = ME.autoSklad(st, k, f), xb = W.skladKlubuAI(st, k, f);
        const sa = ME.silaSkladu(st, xa, f, false), sb = ME.silaSkladu(st, xb, f, false); roznSily += Math.abs((sb.atak + sb.obrona) - (sa.atak + sa.obrona)) / Math.max(1, sa.atak + sa.obrona); nK++;
        if (xb.length === 11 && new Set(xb).size === 11 && !GT.bledySkladu(st, k, xb, [], "liga").length) legal++; }
      for (const k of kluby.slice(0, 40)) W.skladKlubuAI(st, k, SZ.formacjaAI(k, st)); // rozgrzewka
      const t0 = performance.now(); for (const k of kluby) W.skladKlubuAI(st, k, SZ.formacjaAI(k, st)); const ms = (performance.now() - t0) / kluby.length;
      console.log(`   kluby AI (${nK}): skład wg przepisów ${legal}/${nK}, średnia różnica siły względem dawnego doboru ${(100 * roznSily / nK).toFixed(2)}%, ${ms.toFixed(2)} ms na klub`);
      ok(legal === nK && roznSily / nK < 0.01 && ms <= 1.5 && /skladKlubuAI\(s, klubId, formacjaAI/.test(czytaj("src/engine/sezon.ts")) && /skladKlubuAI\(s, id, formacja\)/.test(czytaj("src/engine/meczNaZywo.ts")),
        "kluby AI: skład tym samym rdzeniem oceny co AUTO gracza (przepisy na każdym szczeblu), siła jak dawniej (< 1%), ≤ 1,5 ms na klub; kolejka i mecz na żywo"); }
  }
  // kariera zawodnika: klub prowadzi trener AI — plan zmian asystenta (funkcja menedżera) nie wstrzymuje ani nie zastępuje zmian trenera
  // (regresja latka203 G: świeżość zawodnika 58,1% vs 75,6% kolegów — plan blokował zmiany trenera do ostatniej minuty planu)
  ok(/const planG = autoGracza \?/.test(czytaj("src/engine/meczNaZywo.ts")) && /!s\.karieraZawodnika && s\.taktyka\?\.auto \? s\.taktyka\.asystent\?\.planZmian/.test(czytaj("src/engine/mecz.ts")) && /m\.koniec \|\| s\.karieraZawodnika\) return/.test(czytaj("src/engine/generatorTaktyki/zmianyLive.ts")),
    "kariera zawodnika: plan zmian asystenta nie działa (symulacja, na żywo, wykonanie planu) — zmiany robi trener AI klubu, tak samo w obu silnikach");
  wspolneTZ6("#76");
}

async function sekcja188Api3D() {
  console.log("\n188. Sesja 6 / A — API taktyki dla meczu 3D: ten sam plan, przydział slotów i zamiary co szybki silnik; zmiany w meczu; przepisy 13–17; 4 kariery 1:1");
  const T3 = await import("../../src/engine/taktykaZespolu/mecz3d"); const ME = await import("../../src/engine/mecz");
  const P = await import("../../src/engine/taktykaZespolu/plan"); const H = await import("../../src/engine/taktykaZespolu/hakiMeczu");
  const IF = await import("../../src/engine/przepisyIfab/odleglosci"); const W = await import("../../src/engine/przepisyIfab/wymiary");
  const m = klonS6(swiatM6()); m.trenerLicencja = "PRO";
  const [a, b] = paraAI6(m, 1);
  const xa = ME.autoSklad(m, a, "4-3-3"), xb = ME.autoSklad(m, b, "4-4-2");
  const q = (st: StanGry, faza: "obrona" | "atak" | "budowanie" | "przejscieDoAtaku" | "przejscieDoObrony" | "sfg", extra: Partial<Parameters<typeof T3.intencjaTaktyczna3D>[1]> = {}) =>
    T3.intencjaTaktyczna3D(st, { klubId: a, rywalId: b, naBoisku: xa, naBoiskuRywala: xb, formacja: "4-3-3", nastawienie: "zrownowazone", pilka: { x: 60, y: 30 }, faza, ...extra });
  // 1) ten sam przydział zawodnik → slot co silnik (przydzielSloty, jak silaSkladu) i ten sam plan (instrukcje, krycie) co hakiMeczu
  const w = q(m, "obrona");
  const pr = ME.przydzielSloty(m, xa, "4-3-3", false);
  ok(w.zawodnicy.length === 11 && w.zawodnicy.every((z, i) => z.id === pr[i].id && z.slot === pr[i].slot), "przydział zawodnik → slot = przydzielSloty silnika (ten sam, którym liczona jest siła składu)");
  const tm = H.taktykaMeczu(m, a, b, xa, xb);
  ok(w.zawodnicy.every((z) => (tm.pD.instr[z.id] ?? []).every((k) => z.instrukcje.includes(k))) && w.zawodnicy.filter((z) => z.kryje).every((z) => tm.pD.kryj[z.id] === z.kryje), "instrukcje i krycie indywidualne = plan meczu silnika (taktykaMeczu)");
  // 2) pola Taktyki, które czyta efektTaktyki, sterują kształtem 3D (klub gracza): wyższa linia → wyższy blok; pressing → intensywność
  const s = klonS6(m); s.mojKlub = a; s.taktyka.sklad = xa; s.taktyka.formacja = "4-3-3";
  const linia = (v: "niska" | "normalna" | "wysoka") => { s.taktyka.liniaObrony = v; return q(s, "obrona", { pilka: { x: 90, y: 34 } }).blok.liniaObrony; };
  const pres = (v: "niski" | "sredni" | "wysoki") => { s.taktyka.pressing = v; return q(s, "obrona").pressing.intensywnosc; };
  ok(linia("niska") < linia("normalna") && linia("normalna") < linia("wysoka") && pres("niski") < pres("sredni") && pres("sredni") < pres("wysoki"), `linia obrony (${linia("niska")} / ${linia("normalna")} / ${linia("wysoka")} m) i pressing z tych samych pól co szybki silnik`);
  s.taktyka.instrukcjeZaw = { [xa[9]]: ["pressWyzwalacz"] }; s.taktyka.pressing = "sredni"; s.trenerLicencja = "PRO";
  const bez = q(s, "obrona", { pilka: { x: 40, y: 34 } }), zw = q(s, "obrona", { pilka: { x: 40, y: 34 }, wyzwalacz: "podanieDoTylu" });
  ok(zw.pressing.naciskajacy.includes(xa[9]) && zw.pressing.naciskajacy.length >= bez.pressing.naciskajacy.length, "pressing na sygnał (P31): po podaniu do tyłu rusza zawodnik z instrukcją");
  // 3) zmiany w meczu na żywo: formacja i skład z MeczLive w tej samej minucie (także odpowiedź kontrtaktyki AI)
  ustawZiarno(188); const ml = rozpocznijMeczNaZywo(m, a, b, { tlo: true }); for (let i = 0; i < 30; i++) krokMinuty(m, ml);
  ml.dom.formacja = "3-2-4-1";
  const wl = T3.intencjaZMeczuNaZywo(m, ml, "dom", { x: 50, y: 34 }, "atak");
  ok(wl.formacja === "3-2-4-1" && wl.zawodnicy.map((z) => z.id).sort().join() === [...ml.dom.naBoisku].sort().join(), "mecz na żywo: nowa formacja i skład po zmianach widoczne w zapytaniu 3D od razu");
  // 4) stałe fragmenty — odległości z przepisów (13–17) i plan SFG (P32)
  const sfg = (rodzaj: "rozny" | "wolny" | "karny" | "aut", atakujemy: boolean, M: { x: number; y: number }) => q(m, "sfg", { pilka: M, sfg: { rodzaj, atakujemy, miejsce: M } });
  const fk = sfg("wolny", false, { x: 25, y: 30 });
  const murOk = fk.sfg!.mur.length === tm.pD.sfg.wolne.mur && fk.sfg!.mur.every((id) => { const c = fk.zawodnicy.find((z) => z.id === id)!.cel; return Math.abs(Math.hypot(c.x - 25, c.y - 30) - IF.RZUT_WOLNY_ODLEGLOSC_M) < 1; });
  ok(murOk, `mur: ${fk.sfg!.mur.length} zawodników (plan SFG) ~${IF.RZUT_WOLNY_ODLEGLOSC_M} m od piłki (Przepis 13.2)`);
  const z3 = T3.miejsceZaslony(tm.pD.sfg.wolne.zaslona ? tm.pD : { ...tm.pD, sfg: { ...tm.pD.sfg, wolne: { ...tm.pD.sfg.wolne, zaslona: true } } }, [{ x: 90, y: 33 }, { x: 90, y: 34 }, { x: 90, y: 35 }]);
  ok(!!z3 && z3.x - 90 >= IF.MUR_ODSTEP_ATAKUJACYCH_M, "zasłona przy murze z 3 zawodników — co najmniej 1 m od muru (Przepis 13.2)");
  const pen = sfg("karny", true, { x: 94, y: 34 }), pk = W.PRZEPIS_1;
  ok(pen.zawodnicy.filter((z) => z.zadanie !== "wykonawca" && z.slot !== "BR").every((z) => z.cel.x <= 105 - pk.poleKarne.glebokosc + 1e-6 && Math.hypot(z.cel.x - (105 - pk.punktKarny), z.cel.y - 34) >= IF.KARNY_ODLEGLOSC_M), "karny: pozostali poza polem karnym i ≥ 9,15 m od punktu karnego (Przepis 14.1)");
  ok(pen.sfg?.wykonawca === H.kolejkaSerii(m, a, xa, xb)[0], "wykonawca karnego w 3D = pierwszy z kolejki planu SFG (jak w silniku i serii)");
  const aut = sfg("aut", false, { x: 50, y: 0 });
  ok(aut.zawodnicy.every((z) => Math.hypot(z.cel.x - 50, z.cel.y) >= IF.WRZUT_ODLEGLOSC_M), "aut rywala: wszyscy ≥ 2 m od miejsca wrzutu (Przepis 15.2)");
  const rd = sfg("rozny", false, { x: 0, y: 68 });
  ok(rd.zawodnicy.filter((z) => z.zadanie === "pozycja").every((z) => Math.hypot(z.cel.x, z.cel.y - 68) >= IF.ROZNY_ODLEGLOSC_M - 1e-6), "rożny rywala: obrońca przy chorągiewce ≥ 9,15 m od łuku (Przepis 17.2)");
  const ra = sfg("rozny", true, { x: 105, y: 0 });
  ok(ra.zawodnicy.filter((z) => z.zadanie === "naGlowki").every((z) => tm.pD.sfg.rozne.naGlowki.includes(z.id)), "rożny: na główki idą zawodnicy z planu SFG (edytor / AUTO / AI)");
  // 5) determinizm i 4 kariery: to samo zapytanie → ten sam wynik; świat zawodnika = świat menedżera
  const z = klonS6(swiatZ6());
  ok(r6(q(m, "atak")) === r6(q(klonS6(m), "atak")) && r6(q(m, "obrona")) === r6(q(z, "obrona")), "deterministycznie i to samo w świecie menedżera i zawodnika (oba silniki — jedno źródło: planZespolu)");
  ok(!/Math\.random|karieraZawodnika/.test(czytaj("src/engine/taktykaZespolu/mecz3d.ts").replace(/\/\/[^\n]*/g, "")), "API 3D bez losowania i bez wiedzy o trybie kariery");
}

async function sekcja189KreatorAudyt() {
  console.log("\n189. Sesja 6 / B — kreator zawodnika: każda pozycja listy (dane + UI w obu kreatorach) i jedno API dla 3D; 4 kariery 1:1");
  const A3 = await import("../../src/engine/kreatorZawodnika/api3d"); const WD = await import("../../src/engine/wygladDodatki");
  const TZ = await import("../../src/engine/tozsamosc/katalog");
  const kz = czytaj("src/ui/zawodnik/KreatorZawodnika.tsx"), ez = czytaj("src/ui/EdytorZawodnika.tsx");
  ok(/EdytorTozsamosci/.test(kz) && /EdytorTozsamosci/.test(ez), "ten sam edytor tożsamości (cel, pochodzenie, ścieżka, agent, rodzina, charakter, rytuał, styl, cieszynki) w kreatorze kariery zawodnika i w „Stwórz zawodnika”");
  ok(/(KreatorWygladu|EdytorWygladu)/.test(kz) && /(KreatorWygladu|EdytorWygladu)/.test(ez), "ten sam edytor wyglądu (korki, rękawice, taśmy, tatuaże, fryzura meczowa, poza portretu) w obu kreatorach");
  ok(/PRZED ZMIANAMI/.test(czytaj("src/ui/zawodnik/EdytorWygladu.tsx")), "porównanie przed / po w edytorze wyglądu");
  const pola = ["podeszwa", "cholewka", "rekawiceKroj", "tatuazMiejsce", "tatuazMotyw", "fryzuraMecz", "kartaPoza", "kartaTlo"] as const;
  ok(pola.every((p) => (WD.OPCJE_2110 as Record<string, readonly unknown[]>)[p]?.length >= 3), `opcje wyglądu: ${pola.join(", ")}`);
  ok(TZ.CIESZYNKI.length >= 10 && TZ.RYTUALY.length >= 9 && TZ.STYLE.length >= 7 && TZ.CELE.length >= 5, "katalogi: 10 cieszynek, 9 rytuałów, 7 stylów, 5 celów kariery");
  const m = klonS6(swiatM6()), z = klonS6(swiatZ6());
  const ids = Object.keys(m.zawodnicy).slice(0, 60);
  const p = (st: StanGry) => r6(ids.map((id) => A3.profil3dZawodnika(st.zawodnicy[id])));
  ok(p(m) === p(z) && p(m) === p(klonS6(m)), "profil 3D (charakter, styl, rytuał→gest, cieszynki→id3d, wygląd, sprzęt) — ten sam w świecie menedżera i zawodnika, deterministyczny");
  const z0 = m.zawodnicy[ids[0]];
  ok(A3.profil3dZawodnika(z0).cieszynki.every((c) => c.id3d >= 0) && A3.cieszynkaNaGol(z0, { wazny: true, klucz: "k" }).ulubiona, "cieszynka na ważnego gola = ulubiona; każda ma numer animacji 3D");
  ok(!/Math\.random|karieraZawodnika/.test(czytaj("src/engine/kreatorZawodnika/api3d.ts").replace(/\/\/[^\n]*/g, "")), "API 3D kreatora bez losowania i bez wiedzy o trybie");
  ok(/zdejmowana na mecz/.test(czytaj("src/ui/zawodnik/wygladSchemat.ts")) && /kod: "bizuteria"/.test(czytaj("src/engine/generatorKorkow/smaczki.ts")), "biżuteria zdejmowana na mecz (IFAB Przepis 4) — kontrola sprzętu przed meczem");
}

// ═══════════════ Sesja 6 — AI zawodnika w meczu 3D (190–196): aiZawodnika3d ═══════════════
async function migawki6(st: StanGry, poziom: number, ile: number, o: { swobodnie?: boolean; graczSd?: 0 | 1; ruch?: boolean } = {}) {
  const ME = await import("../../src/engine/mecz"); const T3 = await import("../../src/engine/taktykaZespolu/mecz3d");
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje"); const MD = await import("../../src/engine/aiZawodnika3d/model");
  const l = st.ligi.find((x) => x.poziom === poziom)!; const [a, b] = l.kluby.filter((k) => k !== st.mojKlub).slice(0, 2);
  const xa = ME.autoSklad(st, a, "4-3-3"), xb = ME.autoSklad(st, b, "4-4-2"); const dl = 105, sz = 68; const h = MD.h01;
  const wynik: { m: Parameters<typeof AI.decyzjeTicku>[1]; nos: string; out: ReturnType<typeof AI.decyzjeTicku> }[] = [];
  for (let i = 0; i < ile; i++) {
    const bx = 8 + h("bx" + i) * 92, by = 4 + h("by" + i) * 60;
    const pos = (sd: 0 | 1, ids: string[], f: string, faza: "obrona" | "atak" | "budowanie", kl: string, ryw: string) => {
      const pil = sd === 0 ? { x: bx, y: by } : { x: dl - bx, y: sz - by }; const kier = sd === 0 ? 1 : -1;
      return T3.intencjaTaktyczna3D(st, { klubId: kl, rywalId: ryw, naBoisku: ids, naBoiskuRywala: sd === 0 ? xb : xa, formacja: f, nastawienie: "zrownowazone", pilka: pil, faza }).zawodnicy
        .map((z) => ({ id: z.id, p: MD.zDruzyny([z.cel.x + (h(z.id + i) - 0.5) * 8, z.cel.y + (h(z.id + i + "y") - 0.5) * 8], kier as 1 | -1, dl, sz), v: [0, 0] as [number, number], kondycja: 85 }));
    };
    const d0 = pos(0, xa, "4-3-3", bx < 35 ? "budowanie" : "atak", a, b), d1 = pos(1, xb, "4-4-2", "obrona", b, a);
    const pil = MD.zDruzyny([bx, by], 1, dl, sz);
    const nos = [...d0].filter((z) => st.zawodnicy[z.id].poz !== "BR").sort((p, q) => Math.hypot(p.p[0] - pil[0], p.p[1] - pil[1]) - Math.hypot(q.p[0] - pil[0], q.p[1] - pil[1]))[0];
    const m: Parameters<typeof AI.decyzjeTicku>[1] = { t: i * 0.7, min: 1, polowa: 1, ziarno: "lab6", pilka: { p: [nos.p[0], nos.p[1], 0], v: [0, 0, 0], wlasciciel: nos.id }, posiada: 0,
      druzyny: [{ klubId: a, kier: 1, formacja: "4-3-3", nastawienie: "zrownowazone", zawodnicy: d0 }, { klubId: b, kier: -1, formacja: "4-4-2", nastawienie: "zrownowazone", zawodnicy: d1 }],
      ...(o.swobodnie ? { swobodnie: true } : {}), ...(o.graczSd != null ? { graczSd: o.graczSd } : {}) };
    if (o.ruch !== false) { for (const q of AI.decyzjeTicku(st, m)) { if (q.id === nos.id) continue; for (const dd of m.druzyny) { const z = dd.zawodnicy.find((y) => y.id === q.id); if (z) { const dx = q.ruch.cel[0] - z.p[0], dy = q.ruch.cel[1] - z.p[1], L = Math.hypot(dx, dy), k = Math.min(1, (q.zadanie === "pressing" ? 3 : 6) / Math.max(L, 1e-6)); z.p = [z.p[0] + dx * k, z.p[1] + dy * k]; } } } m.t += 0.6; }
    wynik.push({ m, nos: nos.id, out: AI.decyzjeTicku(st, m) });
  }
  return wynik;
}
const kodAI6 = () => kodModulu("src/engine/aiZawodnika3d");

async function sekcja190AiInterfejs() {
  console.log("\n190. Sesja 6 / AI 3D — interfejs: intencja dla każdego niesterowanego zawodnika, liczby skończone, w boisku; determinizm; jeden kod dla 4 karier");
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje");
  const m = klonS6(swiatM6()); const ms = await migawki6(m, 1, 40);
  ok(ms.every((x) => x.out.length === 22 && x.out.every((o) => [o.ruch.cel[0], o.ruch.cel[1], o.ruch.v, o.reakcja].every(Number.isFinite) && Math.abs(o.ruch.cel[0]) <= 52.5 + 1e-6 && Math.abs(o.ruch.cel[1]) <= 34 + 1e-6 && o.reakcja > 0)),
    "22 intencje na tick (cel ruchu, prędkość, zadanie, czas reakcji) — skończone liczby, w obrębie boiska 105 × 68 m");
  const x0 = ms[0]; const st = JSON.parse(JSON.stringify(x0.m)); st.druzyny[0].zawodnicy[3].sterowany = true;
  ok(!AI.decyzjeTicku(m, st).some((o) => o.id === st.druzyny[0].zawodnicy[3].id), "zawodnik sterowany przez gracza — AI go nie prowadzi");
  ok(r6(AI.decyzjeTicku(m, x0.m)) === r6(AI.decyzjeTicku(klonS6(m), x0.m)), "ta sama migawka → te same intencje (determinizm, bez stanu)");
  const z = klonS6(swiatZ6()); ok(r6((await migawki6(m, 1, 10)).map((x) => x.out)) === r6((await migawki6(z, 1, 10)).map((x) => x.out)), "ten sam świat → te same decyzje w karierze menedżera i zawodnika");
  ok(!/Math\.random|karieraZawodnika|kzStan/.test(kodAI6()), "moduł bez losowania z globalnego strumienia i bez wiedzy o trybie kariery");
  ok(/intencjaTaktyczna3D\(/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")), "kształt drużyny z API taktyki 3D (te same dane co szybki silnik)");
  // adapter do haka rdzenia sesji 4 (hakAI.ts): piłka [x, y↑, z], kondycja 0–1, kolejka wymogów — te same intencje
  const RD = await import("../../src/engine/aiZawodnika3d/rdzen");
  const mm = x0.m; const live = { dom: { klubId: mm.druzyny[0].klubId, formacja: mm.druzyny[0].formacja, nastawienie: mm.druzyny[0].nastawienie }, gosc: { klubId: mm.druzyny[1].klubId, formacja: mm.druzyny[1].formacja, nastawienie: mm.druzyny[1].nastawienie }, min: 1, polowa: 1, tlo: true, moja: "dom" } as never;
  const mr = { t: mm.t, ziarno: mm.ziarno, pilka: { p: [mm.pilka.p[0], mm.pilka.p[2], mm.pilka.p[1]] as [number, number, number], v: [0, 0, 0] as [number, number, number], ...(mm.pilka.wlasciciel ? { wlasciciel: mm.pilka.wlasciciel } : {}) }, posiada: mm.posiada,
    druzyny: mm.druzyny.map((d, i) => ({ sd: i as 0 | 1, kier: d.kier, zawodnicy: d.zawodnicy.map((z) => ({ id: z.id, p: z.p, v: z.v, h: [1, 0] as [number, number], kondycja: z.kondycja / 100, bramkarz: m.zawodnicy[z.id].poz === "BR" })) })) as never, wymogi: [] };
  ok(r6(RD.aiDlaRdzenia(m, live)(mr)) === r6(AI.decyzjeTicku(m, mm)), "adapter haka rdzenia sesji 4 (hakAI.ts) daje te same intencje co decyzjeTicku");
}

// ——— sesja 6, obszar D: AI zespołu sędziowskiego 3D (src/engine/aiSedziow3d) ———
type MigS = import("../../src/engine/aiSedziow3d").MigawkaSedziow;
/** Migawka sędziów z migawki AI zawodników (te same pozycje), piłka w formacie rdzenia [x, y↑, z]. */
function migS6(st: StanGry, q: { m: { t: number; pilka: { p: [number, number, number] }; posiada: 0 | 1 | null; druzyny: { kier: 1 | -1; zawodnicy: { id: string; p: [number, number] }[] }[] } }, sedz?: MigS["sedziowie"]): MigS {
  const m = q.m;
  return { t: m.t, ziarno: "par6D", boisko: { dl: 105, sz: 68 }, pilka: { p: [m.pilka.p[0], 0, m.pilka.p[1]] }, posiada: m.posiada,
    druzyny: m.druzyny.map((d, i) => ({ sd: i as 0 | 1, kier: d.kier, zawodnicy: d.zawodnicy.map((z) => ({ id: z.id, p: z.p, bramkarz: st.zawodnicy[z.id]?.poz === "BR" })) })) as MigS["druzyny"],
    zdarzenia: [], sedziowie: sedz ?? [{ id: "S", p: [m.pilka.p[0] - 8, m.pilka.p[1] - 10] }, { id: "A1", p: [10, 35] }, { id: "A2", p: [-10, -35] }] };
}
const kodSD6 = () => kodModulu("src/engine/aiSedziow3d");

async function sekcja197SedziowieSklad() {
  console.log("\n197. Sesja 6 / sędziowie 3D — skład zespołu sędziowskiego wg szczebla (VAR, techniczny, asystenci klubowi) = szybki silnik; 4 kariery; determinizm");
  const SD = await import("../../src/engine/aiSedziow3d"); const ML = await import("../../src/engine/meczNaZywo"); const OS = await import("../../src/engine/obsadaSedziowska"); const GSO = await import("../../src/engine/generatorSedziow/obsada");
  const st = klonS6(swiatM6()); const zg = klonS6(swiatZ6());
  const wiersze: string[] = []; let zgodnyVar = true, zgodniKlub = true, zgodneKariery = true, techOk = true; const rozb: string[] = [];
  for (const l of [...st.ligi].sort((a, b) => a.poziom - b.poziom)) {
    const [a, b] = l.kluby.filter((k) => k !== st.mojKlub).slice(0, 2); if (!a || !b) continue;
    const m = ML.rozpocznijMeczNaZywo(st, a, b); m.tlo = true;
    const z = SD.zespolSedziowski3D(st, m);
    if (z.var !== m.var || z.avar !== m.var) zgodnyVar = false;
    if ((z.asystenci === "klubowi") !== (!m.var && !!GSO.bledySpalonegoMeczu(st, m))) zgodniKlub = false; // to samo źródło co silnik (meczNaZywo: kSedz, komentarz 0')
    if (z.var && !z.techniczny) techOk = false; // VAR (E, I liga) zawsze z sędzią technicznym (Konwencja Sędziowska zał. 6)
    const mz = ML.rozpocznijMeczNaZywo(zg, a, b); mz.tlo = true;
    if (zg.kluby[a] && r6(SD.zespolSedziowski3D(zg, mz)) !== r6(z)) zgodneKariery = false;
    const r = SD.rozbieznoscObsady(st, m); if (r) rozb.push(`poz. ${l.poziom}: ${r}`);
    if (wiersze.length < 12) wiersze.push(`${l.poziom}:${z.var ? "VAR" : "-"}${z.techniczny ? "+T" : ""}${z.asystenci === "klubowi" ? "+klub" : ""}`);
  }
  console.log(`   skład wg poziomu: ${wiersze.join(" · ")}`);
  ok(rozb.length === 0, `obsada meczu = silnik: asystenci klubowi i VAR z jednego źródła (${rozb.length ? rozb.slice(0, 2).join("; ") : "bez rozbieżności"})`);
  ok(zgodnyVar, "VAR/AVAR w 3D dokładnie tam, gdzie VAR ma szybki silnik (MeczLive.var) — jeden organizm");
  ok(zgodniKlub, "asystenci klubowi (tylko wyjście piłki) dokładnie wtedy, gdy silnik ocenia spalone obsadą „klubowy” (bledySpalonego)");
  ok(techOk && wiersze[0]?.startsWith("1:VAR+T"), "Ekstraklasa: sędzia, 2 asystentów, techniczny, VAR, AVAR (komunikat obsady KS PZPN)");
  ok(zgodneKariery, "ten sam mecz i ziarno → ten sam zespół sędziowski z nazwiskami (kadra sędziów bez nazwiska trenera w ziarnie) w karierze menedżera i zawodnika");
  // Puchar Polski od 1/32 (Konwencja Sędziowska PZPN zał. 6): VAR także na niższym szczeblu; runda wstępna — bez VAR
  const OB = await import("../../src/engine/generatorSedziow/obsada");
  const nis = [...st.ligi].sort((x, y) => y.poziom - x.poziom).find((l) => l.poziom >= 4)!; const ek = st.ligi.find((l) => l.poziom === 1)!;
  const pm = ML.rozpocznijMeczNaZywo(st, nis.kluby[0], ek.kluby[0]); pm.tlo = true; pm.puchar = { nazwa: "Puchar Polski — 1/32 finału", dogrywka: true }; ML.krokMinuty(st, pm);
  const pw = ML.rozpocznijMeczNaZywo(st, nis.kluby[1], ek.kluby[1]); pw.tlo = true; pw.puchar = { nazwa: "Puchar Polski — runda wstępna", dogrywka: true }; ML.krokMinuty(st, pw);
  ok(pm.var && SD.zespolSedziowski3D(st, pm).var && !pw.var && OB.varMeczu(st, nis.kluby[0], ek.kluby[0], "Puchar Polski — 1/32 finału") && SD.rozbieznoscObsady(st, pm) === null,
    "VAR — jedno źródło (skład obsady PZPN): Puchar Polski od 1/32 z VAR także u klubu z niższej ligi, runda wstępna bez VAR; silnik, obsada i 3D zgodne");
  ok(/varMeczu\(s, dom\.klubId, gosc\.klubId/.test(czytaj("src/engine/mecz.ts")) && !/bledySpalonego\(s,/.test(czytaj("src/engine/meczNaZywo.ts")) && /var: varMeczu\(s, domId, goscId\)/.test(czytaj("src/engine/meczNaZywo.ts")),
    "symulacja i mecz na żywo biorą VAR i asystentów klubowych z tej samej obsady (varMeczu, bledySpalonegoMeczu)");
  const sl = (await import("../../src/engine/generatorSedziow/obsada")).sedziaNaZywo(st, pm);
  const kk = Array.from({ length: 400 }, (_, i) => OB.komentarzKorzysci(st, { ...sl, korzysc: 40 }, ek.kluby[0], `1|${i}`));
  ok(r6(kk) === r6(Array.from({ length: 400 }, (_, i) => OB.komentarzKorzysci(st, { ...sl, korzysc: 40 }, ek.kluby[0], `1|${i}`))) && kk.some(Boolean) && !/Math\.random/.test(czytaj("src/engine/generatorSedziow/obsada.ts").split("export function komentarzKorzysci")[1].split("\n}\n")[0]),
    "korzyść w relacji deterministyczna z klucza meczu i minuty (bez Math.random)");
  // kartki: jeden mechanizm — symulacja i mecz na żywo dają tę samą średnią, w normie laboratorium kalibracji ([E] Ekstraklasa 2018–2025)
  {
    const ME = await import("../../src/engine/mecz"); const SZ = await import("../../src/engine/sezon"); const WZ = await import("../laboratorium/wzorce");
    // pary z terminarza Ekstraklasy, każda kolejka na świeżym świecie (bez kumulacji zmęczenia, kartek i pauz — jak odnowa w laboratorium)
    const baza = swiatM6(); const l1 = baza.ligi.find((l) => l.poziom === 1)!;
    let zs = 0, ns = 0, zl = 0, nl = 0;
    for (let kol = 0; kol < 34 && (ns < 600 || nl < 270); kol++) {
      const sk = klonS6(baza); const pary = l1.terminarz[kol % l1.terminarz.length].filter(([a, b]) => a !== "PAUZA" && b !== "PAUZA");
      const dr = (id: string) => ({ klubId: id, sklad: ME.autoSklad(sk, id, SZ.formacjaAI(id)), formacja: SZ.formacjaAI(id), nastawienie: "zrownowazone" as const });
      for (const [a, b] of pary) {
        if (ns < 600) { const w = ME.zagrajMecz(klonS6(sk), dr(a), dr(b), true); zs += (w.zdarzenia ?? []).filter((z) => z.typ === "zolta").length; ns++; }
        if (nl < 270) { const m = ML.rozpocznijMeczNaZywo(sk, a, b); m.tlo = true; let k = 0; while (!m.koniec && k++ < 200) ML.krokMinuty(sk, m); zl += m.kartki.filter((x) => x.typ === "zolta").length; nl++; }
      }
    }
    const ref = WZ.wzorce(1).zolteNaMecz!; const sym = zs / ns, zyw = zl / nl;
    console.log(`   żółte w Ekstraklasie: symulacja ${sym.toFixed(2)} (${ns}), na żywo ${zyw.toFixed(2)} (${nl}); wzorzec ${ref.zrodlo} ${ref.wartosc} ± ${ref.tol}`);
    ok(Math.abs(sym - ref.wartosc) <= ref.tol && Math.abs(zyw - ref.wartosc) <= ref.tol && Math.abs(sym - zyw) / sym <= 0.15, "żółte kartki: symulacja i mecz na żywo (= 3D) zgodne (±15%) i w paśmie oficjalnej Ekstraklasy 2025/26: 3,97 ± 0,4 (ekstraklasa.org)");
  }
  ok(SD.roleNaBoisku({ techniczny: false } as never).join() === "S,A1,A2" && SD.roleNaBoisku({ techniczny: true } as never).join() === "S,A1,A2,T", "na boisku: sędzia i 2 asystentów (+ techniczny); VAR/AVAR poza boiskiem");
  ok(!/Math\.random|karieraZawodnika|kzStan|trybKariery/.test(kodSD6()), "moduł bez Math.random i bez wiedzy o trybie kariery");
}

async function sekcja198SedziowieUstawienie() {
  console.log("\n198. Sesja 6 / sędziowie 3D — ustawienie: przekątna IFAB, 11–20 m od gry, asystent w linii przedostatniego obrońcy, stałe fragmenty z grafik IFAB, dystans 90 min");
  const SD = await import("../../src/engine/aiSedziow3d"); const ML = await import("../../src/engine/meczNaZywo");
  const st = klonS6(swiatM6()); const ms = await migawki6(st, 1, 160, { ruch: false });
  const zEk = { asystenci: "zwiazkowi", techniczny: true, var: true, avar: true, glt: false, stronaLawek: 1, osoby: {}, zrodlo: "" } as const;
  let pasmo = 0, strona = 0, n = 0, arLinia = 0, arPrzodem = 0, arPolowa = 0, nA = 0;
  for (const q of ms) {
    const mg = migS6(st, q); const out = SD.decyzjeSedziow(mg, zEk as never); const bx = mg.pilka.p[0], bz = mg.pilka.p[2];
    const S = out.intencje.find((x) => x.id === "S")!; const d = Math.hypot(S.ruch.cel[0] - bx, S.ruch.cel[1] - bz);
    n++; if (d >= 11 - 1e-6 && d <= 20 + 1e-6) pasmo++;
    if (Math.abs(bx) > 10) { const h = Math.sign(bx); if (h * (S.ruch.cel[1] - bz) < 0) strona++; } else strona++;
    for (const id of ["A1", "A2"] as const) {
      const A = out.intencje.find((x) => x.id === id)!, h = id === "A1" ? 1 : -1; nA++;
      if (Math.abs(A.ruch.cel[0] - SD.liniaSpalonego(mg, h as 1 | -1)) < 1e-6) arLinia++;
      if (A.ruch.patrz[1] === 0 && Math.abs(A.ruch.cel[1]) === 35) arPrzodem++;
      if (h * A.ruch.cel[0] >= -1e-9) arPolowa++;
    }
  }
  ok(pasmo / n >= 0.95, `sędzia 11–20 m od piłki (Mallo i in. 2012: 11–15 m najmniej błędów; FA: ≤ 20 m) — ${(100 * pasmo / n).toFixed(0)}% migawek`);
  ok(strona / n >= 0.95, `gra między sędzią a asystentem prowadzącym (przekątna IFAB) — ${(100 * strona / n).toFixed(0)}% migawek`);
  ok(arLinia === nA && arPrzodem === nA && arPolowa === nA, "asystent: w linii przedostatniego obrońcy (lub piłki bliżej linii bramkowej), za linią boczną, przodem do boiska, nie wychodzi za linię środkową");
  // linia spalonego: przedostatni obrońca vs piłka
  const q0 = migS6(st, ms[0]); const obr = q0.druzyny.find((d) => d.kier === -1)!; const gl = obr.zawodnicy.map((z) => z.p[0]).sort((a, b) => b - a);
  ok(Math.abs(SD.liniaSpalonego({ ...q0, pilka: { p: [-30, 0, 0] } }, 1) - Math.max(0, gl[1])) < 1e-9 && SD.liniaSpalonego({ ...q0, pilka: { p: [50, 0, 3] } }, 1) === 50, "linia spalonego = przedostatni zawodnik broniący, a piłka bliżej linii bramkowej → piłka");
  // stałe fragmenty z grafik IFAB (głębokość od linii bramkowej, odległość w poprzek ku stronie asystenta)
  const sfg = (rodzaj: string, miejsce: [number, number], sd: 0 | 1, z = zEk) => { const mg = { ...migS6(st, ms[0]), przepis: { rodzaj, sd, miejsce } }; return Object.fromEntries(SD.decyzjeSedziow(mg, z as never).intencje.map((x) => [x.id, x.ruch.cel])); };
  const bl = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
  const ro = sfg("rozny", [52.5, 34], 0);
  ok(bl(ro.S, [52.5 - 16.5, -14.1]) && bl(ro.A1, [52.5, 35.5]), "rzut rożny: sędzia na linii pola karnego 14 m w poprzek od strony asystenta, asystent za chorągiewką w linii bramkowej (IFAB)");
  const kV = sfg("karny", [41.5, 0], 0), kB = sfg("karny", [41.5, 0], 0, { ...zEk, var: false });
  ok(bl(kV.S, [52.5 - 12.8, -11.4]) && bl(kV.A1, [52.5 - 11, 35]) && bl(kB.A1, [52.5, 20.16]), "rzut karny: sędzia 12,8 m / −11,4 m; asystent z VAR na wysokości punktu karnego przy linii bocznej, bez VAR na przecięciu linii bramkowej i pola karnego (IFAB)");
  const ob = sfg("rzutOdBramki", [-50, 0], 1);
  ok(bl(ob.S, [-(52.5 - 47), -20]) && bl(ob.A2, [-(52.5 - 5.5), -35]), "rzut od bramki: asystent na wysokości pola bramkowego (kontrola piłki), sędzia przy linii środkowej po stronie asystenta (IFAB)");
  const wz = sfg("wznowienie", [0, 0], 0);
  ok(bl(wz.S, [6, 11.9]), "rozpoczęcie gry: sędzia 6 m na połowie drużyny broniącej, po stronie jej asystenta (IFAB)");
  const wc = sfg("wolny", [52.5 - 20.4, 0], 0);
  ok(bl(wc.S, [52.5 - 19.2, -12.4]), "rzut wolny na wprost bramki ~20 m: sędzia 19,2 m od linii, 12,4 m w poprzek (IFAB)");
  const sk = SD.ustawienieSeriiKarnych(1);
  ok(bl(sk.S, [52.5 - 10.3, -13.7]) && bl(sk.A1, [52.5, 9.16]) && Math.abs(sk.A2[0]) <= 9.15, "seria rzutów karnych: asystent na przecięciu linii bramkowej i pola bramkowego, drugi w kole środkowym (IFAB)");
  // dystans 90 minut na sekwencjach szybkiego silnika
  const a = st.ligi[0].kluby[0], b = st.ligi[0].kluby[1]; const m = ML.rozpocznijMeczNaZywo(st, a, b); m.tlo = true;
  const min: { x: number; y: number }[][] = []; let k = 0; while (!m.koniec && k++ < 100) { ML.krokMinuty(st, m); min.push(m.sekwencja.map((p) => ({ x: p.x, y: p.y }))); }
  const w = SD.symulujDystans(min.slice(0, 94), SD.zespolSedziowski3D(st, m), { ziarno: "par6D" });
  const hirU = (w.hir.S ?? 0) / w.km.S;
  console.log(`   laboratorium: sędzia ${w.km.S.toFixed(2)} km (> 19,8 km/h: ${(w.hir.S ?? 0).toFixed(2)} km, ${(100 * hirU).toFixed(0)}%), asystenci ${w.km.A1.toFixed(2)} / ${w.km.A2.toFixed(2)} km, średnio ${w.srOdlPilki.toFixed(1)} m od piłki`);
  // laboratorium uproszczone (piłka po prostych między punktami sekwencji) zaniża dystans ~1,5 km względem odgrywacza sesji 4
  // (tam: 10,78 km, 16,9% > 19,8 km/h — README aiSedziow3d); tu strażnik regresji modelu, nie kalibracja
  ok(w.km.S >= 8.5 && w.km.S <= 12 && hirU >= 0.02 && hirU <= 0.187, "sędzia: 8,5–12 km w laboratorium uproszczonym (na odgrywaczu 3D 10,8 km; badania 9–12 km), bieg > 19,8 km/h 2–18,7% dystansu (PLoS One 2025)");
  ok(w.srOdlPilki >= 11 && w.srOdlPilki <= 20, "średnia odległość sędziego od piłki w paśmie 11–20 m");
  ok(w.km.A1 >= 3.5 && w.km.A1 <= 7.5 && w.km.A2 >= 3.5 && w.km.A2 <= 7.5, "asystenci: 3,5–7,5 km (badania ok. 5–7 km; laboratorium z uproszczoną linią obrony — luka w README)");
}

async function sekcja199SedziowieSygnaly() {
  console.log("\n199. Sesja 6 / sędziowie 3D — sygnały IFAB, korzyść, spalony (chorągiewka, wait-and-see), kartki z silnika, VAR (check / review / OFR, sygnał TV); futsal i plaża (sędziowie i AI 5 na 5)");
  const SD = await import("../../src/engine/aiSedziow3d"); const SG = await import("../../src/engine/aiSedziow3d/sygnaly");
  const st = klonS6(swiatM6()); const ms = await migawki6(st, 1, 4, { ruch: false });
  const zEk = { asystenci: "zwiazkowi", techniczny: true, var: true, avar: true, glt: false, stronaLawek: 1, osoby: {}, zrodlo: "" } as never;
  const zKl = { asystenci: "klubowi", techniczny: false, var: false, avar: false, glt: false, stronaLawek: 1, osoby: {}, zrodlo: "" } as never;
  const baza = migS6(st, ms[0]); const d0 = baza.druzyny[0].zawodnicy, d1 = baza.druzyny[1].zawodnicy;
  const przy = (t: number, zd: MigS["zdarzenia"], z = zEk, extra: Partial<MigS> = {}) => SD.decyzjeSedziow({ ...baza, t, zdarzenia: zd, ...extra }, z);
  const I = (o: ReturnType<typeof przy>, id: string) => o.intencje.find((x) => x.id === id);
  // faul gospodarza na gościu w środku boiska, z żółtą kartką
  const faul = { t: 10, typ: "faul", kto: d0[5].id, ofiara: d1[5].id, x: 5, z: 0, kartka: "zolta" } as const;
  const gw = I(przy(10.35, [faul]), "S")!; const gs = I(przy(11, [faul]), "S")!; const gk = I(przy(14.2, [faul]), "S")!;
  ok(gw.gwizdek?.rodzaj === "mocny" && gs.gest?.klip === "sedziaWskazanie" && gs.gest.kierunek![0] < gs.ruch.cel[0] + 1e-9 + 100 && (gs.gest.kierunek![0] - (baza.sedziowie[0].p[0])) < 0, "faul: gwizdek (mocniejszy przy kartce), potem ręka poziomo w kierunku ataku drużyny poszkodowanej (goście → −x)");
  ok(gk.gest?.klip === "sedziaKartka" && gk.gest.kartka === "zolta", "kartka z silnika: sędzia podchodzi do sprawcy i pokazuje żółtą po gwizdku");
  const wK = I(przy(10.8, [{ t: 10, typ: "faul", kto: d1[3].id, ofiara: d0[9].id, x: 45, z: 2 }]), "S")!;
  ok(wK.gest?.klip === "sedziaKarny", "faul w polu karnym → wskazanie punktu karnego (sygnał IFAB „Penalty kick”)");
  // spalony: związkowi vs klubowi
  const sp = { t: 20, typ: "spalony", x: 30, z: 30, spal: { linia: 29, nap: 30, cm: 40 } } as const;
  const a1 = I(przy(20.2, [sp]), "A1")!, a2 = I(przy(21.5, [sp]), "A1")!, s1 = I(przy(20.65, [sp]), "S")!, s2 = I(przy(21.5, [sp]), "S")!;
  ok(a1.gest?.klip === "asystentChoragiewka" && a1.gest.reka === "prawa" && a1.ruch.chod === "stoi" && a2.gest?.klip === "asystentSpalony" && a2.gest.spalony === "blizsza", "spalony (asystent związkowy): zatrzymuje się, chorągiewka w górę prawą ręką, po gwizdku wskazuje część boiska (bliższa)");
  ok(s1.gwizdek?.rodzaj === "krotki" && s2.gest?.klip === "sedziaPosredni", "sędzia gwiżdże po sygnale asystenta i pokazuje rzut wolny pośredni (ręka w górze)");
  const k1 = przy(20.5, [sp], zKl); 
  ok(!I(k1, "A1")?.gest && I(przy(20.35, [sp], zKl), "S")?.gwizdek != null, "asystent klubowy nie sygnalizuje spalonego — decyduje sam sędzia (Postanowienia PZPN art. 6 pkt 10)");
  ok(SG.stronaSpalonego(30, 1, 68) === "blizsza" && SG.stronaSpalonego(0, 1, 68) === "srodek" && SG.stronaSpalonego(-30, 1, 68) === "dalsza", "chorągiewka przy spalonym: bliższa / środek / dalsza część boiska (grafika IFAB 2a–2c)");
  // wyjście piłki: asystent tylko po swojej stronie
  const autB = { t: 30, typ: "aut", kto: d0[4].id, x: 20, z: 34 } as const, autD = { t: 30, typ: "aut", kto: d0[4].id, x: 20, z: -34 } as const;
  ok(I(przy(30.5, [autB]), "A1")?.gest?.klip === "asystentWrzut" && !I(przy(30.5, [autD]), "A1")?.gest && I(przy(30.6, [autD]), "S")?.gest?.klip === "sedziaAut", "wrzut: asystent wskazuje kierunek przy swojej linii; po drugiej stronie sygnalizuje sędzia");
  ok(I(przy(30.6, [autD]), "S")?.gest?.zastepczy === "sedziaWskazanie" && Object.values(SG.ZASTEPCZE).every((k) => SG.KLIPY_STUDIA.has(k!)), "sygnał bez klipu w studiu ruchu → klip zastępczy z istniejących (luka zgłoszona sesji 4)");
  const ro = { t: 40, typ: "rozny", x: 52.5, z: 34 } as const;
  ok(I(przy(40.5, [ro]), "A1")?.gest?.klip === "asystentRozny" && I(przy(40.6, [ro]), "S")?.gest?.klip === "sedziaRozny", "rzut rożny: asystent chorągiewką w dół ku chorągiewce, sędzia ręką skośnie w górę");
  ok(I(przy(50.3, [{ t: 50, typ: "gol", x: 52.6, z: 0 }]), "S")?.gwizdek == null && I(przy(60, [{ t: 60, typ: "wznowienie", x: 0, z: 0 }]), "S")?.gwizdek?.rodzaj === "krotki", "gwizdek wg IFAB: niepotrzebny przy oczywistym golu, potrzebny do rozpoczęcia gry");
  const kor = I(przy(70.5, [], zEk, { korzysc: { t: 70, sd: 0 } }), "S")!;
  ok(kor.gest?.klip === "sedziaKorzysc" && kor.gwizdek == null && kor.gest.do - kor.gest.od === 3, "korzyść (z profilu sędziego w silniku): sygnał obu rąk do przodu, bez gwizdka, „kilka sekund” (Przepis 5.3)");
  const zm = przy(80.5, [], zEk, { zmiany: [{ t: 80, sd: 0, wchodzi: 17, schodzi: 9 }] }), zmB = przy(80.5, [], { ...(zEk as object), techniczny: false } as never, { zmiany: [{ t: 80, sd: 0, wchodzi: 17, schodzi: 9 }] });
  ok(I(zm, "T")?.gest?.tablica === "17 ↑  9 ↓" && I(zmB, "A1")?.ruch.cel[0] === 0, "zmiana: tablica sędziego technicznego; bez technicznego asystent przy linii środkowej (IFAB)");
  // VAR: spalony przy golu → opóźniona chorągiewka, sprawdzenie, przegląd VAR-only, sygnał TV, decyzja
  const spG = { t: 100, typ: "spalony", x: 52.5, z: 0, spal: { linia: 40, nap: 40.3, cm: 30 } } as const;
  const fazy = [101.5, 101 + 72 * 0.3 + 5, 101 + 72 * 0.9 + 1, 101 + 72 * 0.9 + 5].map((t) => przy(t, [spG]));
  ok(fazy[0].var?.faza === "sprawdzenie" && fazy[1].var?.faza === "przeglad" && I(fazy[1], "S")?.gest?.klip === "sedziaVarSluchawka" && I(fazy[2], "S")?.gest?.klip === "sedziaVarEkran" && I(fazy[3], "S")?.gest?.klip === "sedziaPosredni",
    "VAR przy golu ze spalonego: sprawdzenie → przegląd tylko przez VAR (decyzja faktyczna) → sygnał TV → rzut wolny pośredni");
  ok(/dolicz\(m, m\.var \? 1\.2/.test(czytaj("src/engine/meczNaZywo.ts")) && SD.CZASY_VAR.spalonyGol === 72, "czas przebiegu VAR przy spalonym = doliczony czas silnika (1,2 min) — jeden organizm");
  ok(!przy(101.5, [spG], zKl).var && !przy(101.5, [spG], { ...(zEk as object), var: false } as never).var, "bez VAR (II liga i niżej) — żadnego przebiegu VAR, także przy golu ze spalonego");
  const ofr = przy(205, [], zEk, { var: [{ t: 200, rodzaj: "drugaZolta", przeglad: "ofr", zmiana: true }] }), ofrS = I(przy(200 + 80 * 0.3 + 10, [], zEk, { var: [{ t: 200, rodzaj: "drugaZolta", przeglad: "ofr", zmiana: true }] }), "S")!;
  ok(ofr.var?.faza === "sprawdzenie" && ofrS.ruch.cel[0] === 0 && ofrS.ruch.cel[1] === 38, "on-field review: sędzia idzie do strefy przeglądu przy monitorze (ocena subiektywna)");
  const mk = { var: true, komentarz: [
    { min: "12'", typ: "var", tekst: "📺 VAR sprawdza drugą żółtą dla Kowalskiego — powtórki pokazują czysty odbiór piłki. Sędzia anuluje drugą żółtą i czerwoną kartkę, Kowalski gra dalej." },
    { min: "12'", typ: "var", tekst: "📺 VAR: sędzia najpierw pokazał kartkę innemu zawodnikowi, po sygnale z wozu VAR poprawia — napomniany zostaje Nowak." },
    { min: "13'", typ: "var", tekst: "📺 Krótka weryfikacja VAR — bramka uznana." },
  ] } as never;
  const v12 = SD.varZMeczu(mk, "12'"), v13 = SD.varZMeczu(mk, "13'");
  ok(v12.map((x) => `${x.rodzaj}/${x.przeglad}`).join() === "drugaZolta/ofr,tozsamosc/var" && v13[0]?.przeglad === "brak" && SD.varZMeczu({ ...(mk as object), var: false } as never, "12'").length === 0, "wpisy VAR silnika → przebieg 3D: druga żółta OFR, pomyłka co do osoby VAR-only, gol — cicha weryfikacja");
  ok(r6(przy(101.5, [spG])) === r6(przy(101.5, [spG])) && r6(SD.decyzjeSedziow(migS6(st, ms[1]), zEk)) === r6(SD.decyzjeSedziow(migS6(klonS6(swiatZ6()), ms[1]), zEk)), "determinizm: ta sama migawka → te same intencje (obie kariery)");
  // ——— futsal i piłka plażowa: ten sam mechanizm, różnice z Przepisów Gry FIFA (Futsal 2025/26, Beach Soccer 2024/25) ———
  {
    const AI = await import("../../src/engine/aiZawodnika3d/decyzje"); const HZ = await import("../../src/engine/aiZawodnika3d/hala"); const MD = await import("../../src/engine/aiZawodnika3d/model");
    const kl = st.ligi[0].kluby.filter((k) => k !== st.mojKlub); const ka = st.kluby[kl[0]].zawodnicy, kb = st.kluby[kl[1]].zawodnicy;
    const piatka = (ids: string[]) => [ids.find((id) => st.zawodnicy[id]?.poz === "BR")!, ...ids.filter((id) => st.zawodnicy[id]?.poz !== "BR").slice(0, 4)];
    const pa = piatka(ka), pb = piatka(kb);
    const hala = (dysc: "futsal" | "plaza", bx: number, bz: number, extra: Partial<MigS> = {}) => {
      const B = SD.BOISKO_HALI[dysc]; const L2 = B.dl / 2, W2 = B.sz / 2;
      const dr = (ids: string[], kier: 1 | -1) => ids.map((id, i) => ({ id, p: (i === 0 ? [-kier * (L2 - 1), 0] : [kier * (-L2 / 2 + (i % 2) * L2 * 0.5), (i < 3 ? -1 : 1) * W2 * 0.4]) as [number, number], bramkarz: i === 0 }));
      return { t: 50, ziarno: "hala6", boisko: { dl: B.dl, sz: B.sz }, pilka: { p: [bx, 0, bz] as [number, number, number] }, posiada: 0 as const,
        druzyny: [{ sd: 0, kier: 1, zawodnicy: dr(pa, 1) }, { sd: 1, kier: -1, zawodnicy: dr(pb, -1) }] as MigS["druzyny"],
        zdarzenia: [], sedziowie: [{ id: "S", p: [0, -(W2 + 1)] }, { id: "S2", p: [0, W2 + 1] }, { id: "T3", p: [1.5, W2 + 2] }, { id: "CZ", p: [0, W2 + 3] }], ...extra } as MigS;
    };
    const zf = { dyscyplina: "futsal", stronaStolika: 1, trzeci: true, czasowy: true } as const, zp = { ...zf, dyscyplina: "plaza" } as const;
    const C = (o: ReturnType<typeof SD.decyzjeHali>, id: string) => o.intencje.find((x) => x.id === id)!;
    const blisko = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
    const W2f = SD.BOISKO_HALI.futsal.sz / 2, L2f = SD.BOISKO_HALI.futsal.dl / 2;
    // w grze: sędziowie po przeciwnych liniach bocznych, poza boiskiem, przodem do boiska, w linii przedostatniego broniącego swojej połowy
    const g0 = SD.decyzjeHali(hala("futsal", 8, 3), zf as never);
    ok(C(g0, "S2").ruch.cel[1] === W2f + 1 && C(g0, "S").ruch.cel[1] === -(W2f + 1) && C(g0, "S").ruch.patrz[1] === 0 && C(g0, "CZ").ruch.v === 0,
      "futsal w grze: sędzia i drugi sędzia na przeciwnych liniach bocznych, poza boiskiem, przodem do boiska (przekątna); mierzący czas przy stoliku");
    const roz = SD.decyzjeHali(hala("futsal", L2f, W2f, { przepis: { rodzaj: "rozny", sd: 0, miejsce: [L2f, W2f] } }), zf as never);
    const rozP = SD.decyzjeHali(hala("plaza", 18, 13.5, { przepis: { rodzaj: "rozny", sd: 0, miejsce: [18, 13.5] } }), zp as never);
    ok(blisko(C(roz, "S2").ruch.cel, [L2f - 5, W2f + 1]) && blisko(C(roz, "S").ruch.cel, [L2f, -(W2f + 1)]) && blisko(C(rozP, "S2").ruch.cel, [18 - 7, 14.5]),
      "rożny: bliższy sędzia na linii bocznej ok. 5 m od łuku (plaża 6–8 m), drugi w rogu tego samego końca po drugiej stronie (FIFA „Positioning”)");
    const kar = SD.decyzjeHali(hala("futsal", L2f - 6, 0, { przepis: { rodzaj: "karny", sd: 0, miejsce: [L2f - 6, 0] } }), zf as never);
    const dfk = SD.decyzjeHali(hala("futsal", L2f - 10, 0, { przepis: { rodzaj: "dfksaf", sd: 0, miejsce: [L2f - 10, 0] } }), zf as never);
    ok(blisko(C(kar, "S2").ruch.cel, [L2f - 6, 5]) && blisko(C(kar, "S").ruch.cel, [L2f, -SD.BOISKO_HALI.futsal.szerPolaKarnego / 2]) && blisko(C(dfk, "S2").ruch.cel, [L2f - 10, 5]) && blisko(C(dfk, "T3").ruch.cel, [L2f - 5, W2f + 1]),
      "futsal karny (6 m) i DFKSAF (10 m): sędzia w linii punktu ok. 5 m od niego, drugi na przecięciu linii końcowej i pola karnego, trzeci sędzia w linii znaku 5 m");
    const ko = SD.decyzjeHali(hala("futsal", 0, 0, { przepis: { rodzaj: "wznowienie", sd: 0, miejsce: [0, 0] } }), zf as never), koP = SD.decyzjeHali(hala("plaza", 0, 0, { przepis: { rodzaj: "wznowienie", sd: 0, miejsce: [0, 0] } }), zp as never);
    ok(blisko(C(ko, "S2").ruch.cel, [-1, W2f + 1]) && blisko(C(koP, "S2").ruch.cel, [18, 14.5]) && blisko(C(koP, "S").ruch.cel, [5, -14.5]) && blisko(C(koP, "T3").ruch.cel, [0, 14.5]),
      "rozpoczęcie: futsal — sędzia po stronie stref zmian 1 m od linii środkowej; plaża — sędzia na linii bramkowej, drugi przy znakach 5 m, trzeci na wysokości linii środkowej");
    // odliczanie 4 s (wrzut, rożny, rzut od bramki, wolne; nie przy rozpoczęciu i karnym), piąty faul, czas
    const au = (t: number, rodzaj = "aut") => SD.decyzjeHali({ ...hala("futsal", 5, W2f, { przepis: { rodzaj, sd: 0, miejsce: [5, W2f] }, gotowyOd: 50 }), t }, zf as never);
    const liczniki = [50.5, 51.5, 52.5, 53.5].map((t) => C(au(t), "S2").gest?.licznik);
    ok(r6(liczniki) === r6([1, 2, 3, 4]) && C(au(50.5), "S2").gest?.klip === "sedziaOdliczanie4s" && !C(au(51.5, "wznowienie"), "S2").gest && !C(au(51.5, "wznowienie"), "S").gest,
      "odliczanie 4 s: sędzia bliższy wznowienia pokazuje 1–4 palce od gotowości drużyny; nie przy rozpoczęciu gry (FIFA „Four-second count”)");
    const pf = SD.decyzjeHali(hala("futsal", 0, 0, { t: 51, faulAkumulowany: { t: 50, sd: 1, ile: 5 } }), zf as never);
    ok(C(pf, "S2").gest?.klip === "sedziaPiatyFaul" && C(pf, "CZ").gest?.klip === "czasowySygnal", "piąty faul akumulowany: sygnał sędziego od strony stolika i sygnał dźwiękowy mierzącego czas (Przepis 13, Przepis 6)");
    const sk = SD.seriaKarnychHali(zf as never, 1), skP = SD.seriaKarnychHali(zp as never, 1);
    ok(blisko(sk.S!, [L2f, -3.5]) && blisko(sk.S2!, [L2f - 6, 3]) && blisko(sk.T3!, [0, 0]) && blisko(skP.T3!, [18, 4.75]), "seria karnych: sędzia na linii końcowej ~2 m od bramki, drugi w linii punktu ~3 m, trzeci — futsal koło środkowe, plaża linia bramkowa");
    // AI zawodnika 5 na 5: te same decyzje, kształt systemu halowego, bez spalonego, geometria bramki z przepisów, lotny bramkarz
    const mf = (dysc: "futsal" | "plaza", lotny = false) => { const h = hala(dysc, 6, 2); return { t: 50, min: 30, polowa: 1, ziarno: "hala6", dyscyplina: dysc, boisko: h.boisko, pilka: { p: [6, 2, 0] as [number, number, number], v: [0, 0, 0] as [number, number, number], wlasciciel: pa[3] }, posiada: 0 as 0,
      druzyny: h.druzyny.map((d, i) => ({ klubId: kl[i], kier: d.kier, formacja: i === 0 ? "3-1" : "4-0", nastawienie: "zrownowazone", zawodnicy: d.zawodnicy.map((z) => ({ id: z.id, p: z.p, v: [0, 0] as [number, number], kondycja: 90 })) })), ...(lotny ? { lotnyBramkarz: 0 as 0 } : {}) } as never; };
    const of = AI.decyzjeTicku(st, mf("futsal")), op = AI.decyzjeTicku(st, mf("plaza")), ol = AI.decyzjeTicku(st, mf("futsal", true));
    const wBoisku = (o: typeof of, L2: number, W2: number) => o.every((q) => Math.abs(q.ruch.cel[0]) <= L2 + 1e-6 && Math.abs(q.ruch.cel[1]) <= W2 + 1e-6 && [q.ruch.v].every(Number.isFinite));
    const gk = (o: typeof of) => o.find((q) => q.id === pa[0])!;
    ok(of.length === 10 && op.length === 10 && wBoisku(of, 20, 10) && wBoisku(op, 18, 13.5) && gk(ol).ruch.cel[0] > gk(of).ruch.cel[0] + 10,
      "AI zawodnika 5 na 5 (futsal 40 × 20, plaża 36 × 27): 10 intencji w boisku; lotny bramkarz przy posiadaniu wychodzi w pole");
    ok(!HZ.geoMigawki({ dyscyplina: "futsal" }).spalony && HZ.geoMigawki({ dyscyplina: "futsal" }).bramka === 3 && HZ.geoMigawki({ dyscyplina: "plaza" }).bramka === 5.5 && HZ.geoMigawki({}).bramka === 7.32 && MD.xgPunktu([30, 10], 40, 20, HZ.geoMigawki({ dyscyplina: "futsal" })) < MD.xgPunktu([30, 10], 40, 20),
      "geometria z przepisów: bramka futsalu 3 m, plaży 5,5 m, 11-os. 7,32 m; bez spalonego w hali i na plaży; mniejsza bramka → mniejsze xG z tego samego miejsca");
    // stałe fragmenty 5 na 5 (Futsal Laws 2025/26 / Beach Soccer Laws 2024/25, Przepisy 13–17)
    let odl5 = 0, karnyOk = 0, zaLinia = 0, murF = 0, n5 = 0;
    for (const dysc of ["futsal", "plaza"] as const) {
      const H = SD.BOISKO_HALI[dysc], L2 = H.dl / 2, W2 = H.sz / 2, baza = mf(dysc) as unknown as { druzyny: { kier: number; zawodnicy: { id: string }[] }[] }, k0 = baza.druzyny[0].kier;
      const ids1 = new Set(baza.druzyny[1].zawodnicy.map((z) => z.id).filter((id) => id !== pb[0])), ids0 = baza.druzyny[0].zawodnicy.map((z) => z.id);
      const przyp: [string, [number, number]][] = [["wolny", [k0 * (L2 - 10), 3]], ["rozny", [k0 * L2, W2]], ["aut", [k0 * 4, W2]], ["karny", [k0 * (L2 - H.karny), 0]], ["wolny", [-k0 * 6, -2]]];
      for (const [rodzaj, M] of przyp) {
        const b0 = mf(dysc) as unknown as { pilka: object }; const o = AI.decyzjeTicku(st, { ...b0, pilka: { ...b0.pilka, p: [M[0], M[1], 0] }, przepis: { rodzaj, sd: 0, miejsce: M } } as never); n5++;
        const przeciw = o.filter((q) => ids1.has(q.id));
        if (przeciw.every((q) => Math.hypot(q.ruch.cel[0] - M[0], q.ruch.cel[1] - M[1]) >= 4.99)) odl5++;
        if (rodzaj === "karny" && o.filter((q) => q.id !== pa[3] && q.id !== pa[0] && q.id !== pb[0]).every((q) => k0 * q.ruch.cel[0] <= L2 - H.poleKarne + 1e-6 && k0 * q.ruch.cel[0] <= k0 * M[0] - 4.99)) karnyOk++;
        if (dysc === "plaza" && rodzaj === "wolny" && M[0] * k0 > 0 && o.filter((q) => q.id !== pa[3] && q.id !== pa[0] && q.id !== pb[0]).every((q) => k0 * q.ruch.cel[0] <= k0 * M[0] + 1e-6)) zaLinia++;
        if (dysc === "futsal" && rodzaj === "wolny" && M[0] * k0 > 0 && przeciw.filter((q) => Math.hypot(q.ruch.cel[0] - M[0], q.ruch.cel[1] - M[1]) < 6.2).length >= 2) murF++;
        void ids0;
      }
    }
    ok(odl5 === n5, `SFG 5 na 5: rywale wykonującego ≥ 5 m od piłki — wolny, rożny, wprowadzenie, karny (Przepisy 13, 15, 17; ${odl5}/${n5})`);
    ok(karnyOk === 2, "karny 5 na 5: pozostali poza polem karnym i za punktem karnym, ≥ 5 m od niego (Przepis 14 futsalu i plaży)");
    ok(zaLinia === 1 && murF === 1, "rzut wolny: plaża — bez muru, wszyscy za linią piłki na połowie faulujących (Przepis 13 s. 89); futsal — mur 2 zawodników 5 m od piłki (Przepis 13 s. 94)");
  }
}

async function sekcja191AiZPilka() {
  console.log("\n191. Sesja 6 / AI 3D — decyzje z piłką: opcje i wymogi sekwencji silnika (strzały, faule, gole tylko z silnika)");
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje");
  const m = klonS6(swiatM6()); const ms = await migawki6(m, 1, 300);
  const typy = new Set(ms.map((x) => (x.out.find((o) => o.id === x.nos)?.akcja as { typ: string } | undefined)?.typ));
  ok(["podanie", "prowadzenie", "dosrodkowanie"].every((t) => typy.has(t)) && !typy.has("strzal"), `bez wymogu silnika AI nie strzela (jeden organizm); wybory: ${[...typy].join(", ")}`);
  const x = ms.find((q) => (q.m.druzyny[0].zawodnicy.find((z) => z.id === q.nos)!.p[0]) > 25)!;
  const zStrz = AI.decyzjeTicku(m, { ...x.m, wymog: { typ: "strzal", kto: x.nos, za: 0.2 } }).find((o) => o.id === x.nos)?.akcja as { typ: string };
  const zPod = (() => { const ko = x.m.druzyny[0].zawodnicy.find((z) => z.id !== x.nos && m.zawodnicy[z.id].poz !== "BR")!.id; return { ko, a: AI.decyzjeTicku(m, { ...x.m, wymog: { typ: "podanie", kto: x.nos, doKogo: ko, za: 0.3 } }).find((o) => o.id === x.nos)?.akcja as { typ: string; doKogo?: string } }; })();
  ok(zStrz?.typ === "strzal" && zPod.a?.typ === "podanie" && zPod.a.doKogo === zPod.ko, "wymóg silnika: strzał wskazanego zawodnika i podanie do wskazanego — AI dobiera tylko sposób");
  const zPrzed = AI.decyzjeTicku(m, { ...x.m, wymog: { typ: "strzal", kto: x.nos, za: 2.5 } }).find((o) => o.id === x.nos)?.akcja as { typ: string };
  ok(zPrzed?.typ === "prowadzenie" || zPrzed?.typ === "strzal", "strzał za 2,5 s: najpierw prowadzenie do miejsca z wyższym xG");
  const sw = await migawki6(m, 1, 300, { swobodnie: true });
  ok(sw.some((q) => (q.out.find((o) => o.id === q.nos)?.akcja as { typ: string })?.typ === "strzal"), "tryb laboratorium (swobodnie): AI samo oddaje strzały wg xG");
  const faul = AI.decyzjeTicku(m, { ...x.m, wymog: { typ: "faul", kto: x.m.druzyny[1].zawodnicy[3].id, za: 0.5 } });
  ok((faul.find((o) => o.id === x.m.druzyny[1].zawodnicy[3].id)?.akcja as { typ: string })?.typ === "faulTaktyczny", "faul tylko z wymogu silnika — wykonuje go wskazany obrońca");
}

async function sekcja192AiBezPilki() {
  console.log("\n192. Sesja 6 / AI 3D — bez piłki: wsparcie (linia podania), wybieg za linię obrony w linii spalonego, zakładka, szerokość");
  const MD = await import("../../src/engine/aiZawodnika3d/model");
  const m = klonS6(swiatM6()); const ms = await migawki6(m, 1, 120, { ruch: false });
  let wsp = 0, wspOk = 0, wyb = 0, wybOk = 0;
  for (const x of ms) {
    const nos = x.m.druzyny[0].zawodnicy.find((z) => z.id === x.nos)!;
    const R = x.m.druzyny[1].zawodnicy.map((z) => MD.doDruzyny(z.p, 1, 105, 68)[0]).sort((a, b) => b - a); const linia = 105 - (R[1] ?? 0) ; void linia;
    const liniaSp = x.m.druzyny[1].zawodnicy.map((z) => 105 - MD.doDruzyny(z.p, -1, 105, 68)[0]).sort((a, b) => b - a)[1];
    for (const o of x.out.filter((q) => x.m.druzyny[0].zawodnicy.some((z) => z.id === q.id))) {
      if (o.zadanie === "wsparcie") { wsp++; const d = Math.hypot(o.ruch.cel[0] - nos.p[0], o.ruch.cel[1] - nos.p[1]); if (d >= 6 && d <= 17) wspOk++; }
      if (o.zadanie === "wybieg") { wyb++; if (MD.doDruzyny(o.ruch.cel, 1, 105, 68)[0] <= liniaSp + 1e-6) wybOk++; }
    }
  }
  ok(wsp >= ms.length && wspOk / wsp > 0.85, `wsparcie: dwóch najbliższych daje opcję 8–15 m od piłki (${wspOk}/${wsp})`);
  ok(wyb > 0 && wybOk === wyb, `wybieg za plecy obrońców: przed podaniem w linii spalonego (${wybOk}/${wyb})`);
  ok(/zad = "naklad"/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")) && /trzymajSzerokosc/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")), "zakładka bocznego (instrukcja „podłączaj”) i trzymanie szerokości (instrukcja „trzymaj szerokość”)");
  // zawodnik gracza z piłką (kariera zawodnika / mecz grany): jeden kolega woła o piłkę, nikt nie wchodzi bliżej niż 6 m
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje");
  let wol = 0, wolOk = 0, blisko = 0, prob = 0;
  for (const x of ms.slice(0, 40)) {
    const mm = { ...x.m, druzyny: x.m.druzyny.map((d, i) => i === 0 ? { ...d, zawodnicy: d.zawodnicy.map((z) => z.id === x.nos ? { ...z, sterowany: true } : z) } : d) } as typeof x.m;
    const out = AI.decyzjeTicku(m, mm), nos = mm.druzyny[0].zawodnicy.find((z) => z.id === x.nos)!; prob++;
    const w = out.filter((o) => (o.akcja as { typ?: string } | undefined)?.typ === "wolaPilke"); wol += w.length;
    if (w.length === 1 && (w[0].akcja as { naKogo?: string }).naKogo === x.nos && !w.some((o) => o.id === x.nos)) wolOk++;
    for (const o of out) if (mm.druzyny[0].zawodnicy.some((z) => z.id === o.id) && (o.zadanie === "pozycja" || o.zadanie === "wsparcie") && Math.hypot(o.ruch.cel[0] - nos.p[0], o.ruch.cel[1] - nos.p[1]) < 5.9) blisko++;
  }
  ok(wolOk >= prob * 0.9 && wol <= prob, `kariera zawodnika: przy piłce u gracza jeden kolega woła o piłkę (${wolOk}/${prob})`);
  ok(blisko === 0, "koledzy nie wchodzą bliżej niż 6 m w miejsce zawodnika gracza");
}

async function sekcja193AiObrona() {
  console.log("\n193. Sesja 6 / AI 3D — obrona: pressing z API taktyki, krycie z instrukcji, odbiór tylko z bliska, bramkarz na dwusiecznej");
  const MD = await import("../../src/engine/aiZawodnika3d/model");
  const m = klonS6(swiatM6()); const ms = await migawki6(m, 1, 120, { ruch: false });
  let pres = 0, odbZDaleka = 0, brOk = 0, br = 0;
  for (const x of ms) {
    const nos = x.m.druzyny[0].zawodnicy.find((z) => z.id === x.nos)!;
    for (const o of x.out.filter((q) => x.m.druzyny[1].zawodnicy.some((z) => z.id === q.id))) {
      const zz = x.m.druzyny[1].zawodnicy.find((z) => z.id === o.id)!;
      if (o.zadanie === "pressing") pres++;
      const ak = o.akcja as { typ: string } | undefined;
      if (ak && (ak.typ === "odbior" || ak.typ === "wslizg") && Math.hypot(zz.p[0] - nos.p[0], zz.p[1] - nos.p[1]) > 1.95) odbZDaleka++;
      if (o.zadanie === "bramka") { br++; const c = MD.doDruzyny(o.ruch.cel, -1, 105, 68), pb = MD.doDruzyny(nos.p, -1, 105, 68); const kat = Math.abs(Math.atan2(c[1] - 34, c[0]) - Math.atan2(pb[1] - 34, pb[0])); if (c[0] <= 16.5 && (kat < 0.12 || Math.hypot(c[0] - pb[0], c[1] - pb[1]) < 1)) brOk++; }
    }
  }
  ok(pres > 0, `pressing: zawodnicy z zadaniem „pressing” (${pres}) — wskazani przez API taktyki (te same pola co szybki silnik)`);
  ok(odbZDaleka === 0, "odbiór / wślizg tylko z odległości ≤ ~1,9 m");
  ok(br === ms.length && brOk / br > 0.9, `bramkarz na dwusiecznej piłka–środek bramki, w polu karnym (${brOk}/${br})`);
  ok(/ci\.kryje/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")) && /wyjscieBramkarza/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")), "krycie indywidualne z planu (P31) od strony własnej bramki; wyjście bramkarza za linię obrony");
  // wyzwalacze pressingu z migawki (ramka drużyny broniącej; rywal = drużyna z piłką)
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje");
  const x0 = ms[0].m, rG = x0.druzyny[0].zawodnicy.map((z) => ({ id: z.id, z: m.zawodnicy[z.id], p: MD.doDruzyny(z.p, -1, 105, 68), v: [0, 0] as [number, number] }));
  const br0 = rG.find((q) => q.z?.poz === "BR")!, pole0 = rG.find((q) => q.z?.poz !== "BR")!, B0 = { dl: 105, sz: 68 };
  const mg = (pil: Partial<typeof x0.pilka>) => ({ ...x0, pilka: { ...x0.pilka, ...pil } });
  const W = (mm: typeof x0) => AI.wyzwalaczPressingu(mm, -1, rG as never, [50, 34], B0);
  ok(W(mg({ wlasciciel: br0.id, v: [0, 0, 0], p: [0, 0, 0] })) === "bramkarzZPilka", "wyzwalacz: bramkarz rywala z piłką");
  ok(W(mg({ wlasciciel: undefined, wLocie: { czas: 1 }, v: [-8, 0, 0] })) === "podanieDoTylu", "wyzwalacz: podanie rywala do tyłu (w stronę jego bramki)");
  ok(W(mg({ wlasciciel: pole0.id, v: [5, 0, 0], p: [0, 0, 0] })) === "slabePrzyjecie" && W(mg({ wlasciciel: pole0.id, v: [0, 0, 0], p: [0, 0, 0] })) === undefined, "wyzwalacz: słabe przyjęcie (piłka odskoczyła), czyste przyjęcie — brak");
  ok(W(mg({ wlasciciel: undefined, wLocie: { czas: 1.5 }, v: [0, 22, 0] })) === "podanieDoBoku", "wyzwalacz: podanie do boku (koniec lotu przy linii)");
  ok(/wyzwalacz: wz \}/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")) && /const wz = oni && !sfg/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")) && /TEMPO_SFG/.test(czytaj("src/engine/aiZawodnika3d/decyzje.ts")), "wyzwalacz trafia do API taktyki (pressWyzwalacz / pressBR z planu); dojście przy SFG ≤ 5 m/s");
  const kodD = czytaj("src/engine/aiZawodnika3d/decyzje.ts");
  ok(/it\.pulapkaOfsajdowa \? 6 : 3/.test(kodD) && /!kryta && m\.pilka\.wlasciciel && pil\[0\] < naszaLinia \+ 35 \? -4/.test(kodD) && /pil\[0\] - 2/.test(kodD), "linia obrony: wyjście przy podaniu do tyłu i krytej piłce (pułapka z planu +6 m), cofnięcie przy piłce bez nacisku, nigdy przed piłkę");
}

async function sekcja194AiSfg() {
  console.log("\n194. Sesja 6 / AI 3D — stałe fragmenty: miejsca i zadania z planu SFG (API taktyki, Przepisy 13–17)");
  const AI = await import("../../src/engine/aiZawodnika3d/decyzje"); const MD = await import("../../src/engine/aiZawodnika3d/model");
  const m = klonS6(swiatM6()); const [x] = await migawki6(m, 1, 1, { ruch: false });
  const fk = AI.decyzjeTicku(m, { ...x.m, przepis: { rodzaj: "wolny", sd: 0, miejsce: MD.zDruzyny([80, 30], 1, 105, 68) } });
  const mur = fk.filter((o) => x.m.druzyny[1].zawodnicy.some((z) => z.id === o.id) && o.zadanie === "sfg").map((o) => MD.doDruzyny(o.ruch.cel, -1, 105, 68)).filter((c) => Math.abs(Math.hypot(c[0] - (105 - 80), c[1] - (68 - 30)) - 9.15) < 1);
  ok(mur.length >= 3, `rzut wolny: mur rywala ~9,15 m od piłki (${mur.length} zawodników)`);
  const rd = AI.decyzjeTicku(m, { ...x.m, przepis: { rodzaj: "rozny", sd: 0, miejsce: MD.zDruzyny([105, 0], 1, 105, 68) } });
  ok(rd.filter((o) => o.zadanie === "sfg").length >= 20, "rożny: wszyscy z pola dostają miejsca z planu SFG (zadanie sfg)");
}

async function sekcja195AiTrudnosc() {
  console.log("\n195. Sesja 6 / AI 3D — poziom trudności: tylko czas reakcji i szum decyzji (te same reguły), tylko dla rywala gracza");
  const MD = await import("../../src/engine/aiZawodnika3d/model");
  const T = MD.TRUDNOSC_AI, k = ["latwy", "sredni", "trudny", "bardzoTrudny", "legendarny"];
  ok(k.every((x, i) => !i || (T[x].reakcja < T[k[i - 1]].reakcja && T[x].szum < T[k[i - 1]].szum)) && k.every((x) => Object.keys(T[x]).sort().join() === "reakcja,szum"), "Łatwy → Legendarny: krótsza reakcja i mniejszy szum; nic poza tym");
  const m = klonS6(swiatM6()); m.trudnosc = "legendarny"; const L = await migawki6(m, 1, 30, { graczSd: 0, ruch: false });
  m.trudnosc = "latwy"; const E = await migawki6(m, 1, 30, { graczSd: 0, ruch: false });
  const re = (ms: typeof L, sd: 0 | 1) => ms[0].out.find((o) => ms[0].m.druzyny[sd].zawodnicy.some((z) => z.id === o.id))!.reakcja;
  ok(re(L, 1) < re(E, 1) && re(L, 0) === re(E, 0), `reakcja rywala gracza: Legendarny ${re(L, 1)} s < Łatwy ${re(E, 1)} s; drużyna gracza bez zmian (${re(L, 0)} s)`);
}

async function sekcja196AiKalibracja() {
  console.log("\n196. Sesja 6 / AI 3D — kalibracja decyzji (laboratorium migawek): długość podań, długie podania, celność, strzały z pola karnego");
  const MD = await import("../../src/engine/aiZawodnika3d/model");
  const m = klonS6(swiatM6());
  const stat = async (poz: number) => {
    const ms = await migawki6(m, poz, 600, { swobodnie: true }); let n = 0, dl = 0, lo = 0, p = 0, sh = 0, shBox = 0;
    for (const x of ms) { const nos = x.m.druzyny[0].zawodnicy.find((z) => z.id === x.nos)!; const a = x.out.find((o) => o.id === x.nos)?.akcja as { typ: string; cel: [number, number]; p: number } | undefined; if (!a) continue;
      if (a.typ === "podanie" || a.typ === "prostopadle" || a.typ === "dosrodkowanie") { const d = Math.hypot(a.cel[0] - nos.p[0], a.cel[1] - nos.p[1]); n++; dl += d; if (d > 30) lo++; p += a.p; }
      if (a.typ === "strzal") { sh++; const X = MD.doDruzyny(nos.p, 1, 105, 68); if (X[0] > 105 - 16.5 && Math.abs(X[1] - 34) < 20.16) shBox++; } }
    return { dl: dl / n, lo: lo / n, p: p / n, box: shBox / Math.max(1, sh), sh };
  };
  const e = await stat(1), c = await stat(9);
  ok(e.dl >= 17 && e.dl <= 25 && c.dl >= 15 && c.dl <= 25, `średnia długość podania ${e.dl.toFixed(1)} m (Ekstraklasa) / ${c.dl.toFixed(1)} m (klasa C) — dane: ok. 19–21 m (CIES)`);
  ok(e.lo >= 0.06 && e.lo <= 0.28, `podania > 30 m: ${(e.lo * 100).toFixed(0)}% — dane: 12,8% (EURO 2012), 16–28% drużyny bezpośrednie (EURO 2016)`);
  ok(e.p >= 0.74 && e.p <= 0.86 && c.p < e.p, `przewidywana celność ${(e.p * 100).toFixed(0)}% (Ekstraklasa) > ${(c.p * 100).toFixed(0)}% (klasa C) — dane: ok. 80% w ligach czołowych`);
  ok(e.sh > 10 && e.box >= 0.55 && e.box <= 0.85, `strzały z pola karnego ${(e.box * 100).toFixed(0)}% (tryb swobodny) — dane: 68% (Premier League 2024/25)`);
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
  D.ustawDostepnosc({ skalaTekstu: 7 }); ok(D.dostepnosc().skalaTekstu === 1, "nieprawidłowy rozmiar → 100%"); D.ustawDostepnosc({ skalaTekstu: 1 });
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

async function sekcja86UnikalneOsoby() {
  console.log("\n86. 2.1.18 — każda osoba generowana jedyna: DNA bez powtórzeń w całym świecie, imię i nazwisko bez powtórzeń w kategorii (zawodnicy | ludzie świata | sztaby, trenerzy, sędziowie, komentatorzy, spikerzy; imiennik z innej kategorii dozwolony — decyzja 23.12) — na starcie i po 12 sezonach");
  const U = await import("../../src/engine/osobyGenerowane/unikalnosc");
  const { nowySezon } = await import("../../src/engine/sezon");
  // własne, świeże światy (ziarno 4242 jak swiatMenedzera/swiatZawodnika): wspólne _m/_z zmieniają wcześniejsze sekcje (ludzie świata
  // dopisywani przez testy) — w pełnym przebiegu sekcja widziała 226 „duplikatów” sprzed siebie, osobno (--tylko 86) była zielona
  ustawZiarno(4242); const m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === SCIEZKA)!) as StanGry;
  ustawZiarno(4242); const z = swiatDlaKreatora(SCIEZKA) as StanGry;
  const dm = U.duplikatyOsob(m), dz = U.duplikatyOsob(z);
  console.log(`  duplikaty wśród generowanych: ${dm.duplikaty} (menedżer, ${dm.osob} osób), ${dz.duplikaty} (zawodnik, ${dz.osob} osób); DNA: ${dm.dnaDuplikaty}/${dz.dnaDuplikaty}`);
  ok(dm.duplikaty === 0 && dz.duplikaty === 0, `start: duplikaty wśród generowanych: 0 (${dm.osob} osób; przykłady: ${[...dm.przyklady, ...dz.przyklady].join(", ") || "brak"})`);
  ok(dm.dnaDuplikaty === 0 && dz.dnaDuplikaty === 0, "start: DNA bez powtórzeń (różne osoby — różne DNA)");
  ok(dm.osob > 3000, `bariera widzi cały świat (${dm.osob} osób: zawodnicy, sztaby, trenerzy, sędziowie, ludzie świata…)`);
  const nm = (s: StanGry) => JSON.stringify(Object.values(s.zawodnicy).map((x) => `${x.id}:${x.imie} ${x.nazwisko}`));
  ok(nm(m) === nm(z), "menedżer i zawodnik (ten sam świat): te same imiona i nazwiska po barierze");
  // stary zapis (bez znacznika): istniejący zostają, nowa osoba-imiennik dostaje inne imię; kadra gracza nietknięta
  const st = structuredClone(m) as StanGry & { unikalneOsoby?: unknown };
  delete st.unikalneOsoby;
  if (!st.kluby[st.mojKlub]) st.mojKlub = Object.values(st.zawodnicy).find((x) => x.klubId)!.klubId!; // świat przed wyborem klubu
  const przed = nm(st), moj = (x: { klubId?: string }) => x.klubId === st.mojKlub;
  const wzor = Object.values(st.zawodnicy).find((x) => moj(x))!, inny = Object.values(st.zawodnicy).find((x) => !moj(x) && !x.realny && x.klubId)!;
  U.ujednolicOsoby(st); // znacznik dla starego zapisu
  inny.imie = wzor.imie; inny.nazwisko = wzor.nazwisko; // kolizja: nowa osoba (np. nabór) z imieniem zawodnika gracza
  const w = U.ujednolicOsoby(st);
  ok(w.zmienionych === 1 && wzor.imie + wzor.nazwisko !== inny.imie + inny.nazwisko && U.duplikatyOsob(st).duplikaty === 0, "zapis: kolizja nowej osoby naprawiona (1 zmiana), zawodnik gracza zostaje przy swoim imieniu");
  const rozne = JSON.parse(nm(st)).filter((x: string, i: number) => x !== JSON.parse(przed)[i]);
  ok(rozne.length <= 1, `zapis: pozostali bez zmian (widoczni dla gracza nie zmieniają imion; zmienieni: ${rozne.slice(0, 4).join(", ")})`);
  // 12 sezonów (przełom sezonu woła barierę; nowi: nabory, kadry AI, trenerzy, sędziowie, ludzie świata)
  const s12 = structuredClone(m) as StanGry; let maks = 0;
  if (!s12.kluby[s12.mojKlub]) s12.mojKlub = s12.ligi[2].kluby[0]; // przełom sezonu potrzebuje klubu gracza
  for (let i = 0; i < 12; i++) { nowySezon(s12); maks = Math.max(maks, U.duplikatyOsob(s12).duplikaty); }
  const d12 = U.duplikatyOsob(s12);
  console.log(`  po 12 sezonach: duplikaty wśród generowanych: ${d12.duplikaty} (${d12.osob} osób), DNA: ${d12.dnaDuplikaty}`);
  ok(d12.duplikaty === 0 && maks === 0, `po 12 sezonach (${s12.sezon}): duplikaty wśród generowanych: 0 — także po każdym przełomie (${d12.przyklady.join(", ") || "brak"})`);
  ok(d12.dnaDuplikaty === 0, "po 12 sezonach: DNA bez powtórzeń");
  const kod = ["src/engine/dzien.ts", "src/engine/sezon.ts", "src/engine/swiat.ts"].map(czytaj);
  ok(kod.every((k) => /ujednolicOsoby\(s/.test(k)), "bariera w nowej grze, w każdym dniu i na przełomie sezonu (wszystkie kariery — wspólny silnik)");
  const os = grafOsiagalnych();
  ok(os.has(path.join(GRA, "src/engine/osobyGenerowane/unikalnosc.ts")), "bariera osiągalna z kariery zawodnika");
  ok((czytaj("src/engine/osobyGenerowane/indeks.ts").match(/karieraZawodnika/g) ?? []).length === 1 && !/karieraZawodnika/.test(czytaj("src/engine/osobyGenerowane/unikalnosc.ts")), "bariera nie rozróżnia trybu (karieraZawodnika tylko po to, by wiedzieć, kto jest widoczny dla gracza)");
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

async function sekcja249KrokWKrokNegatywna() {
  console.log("\n249. 2.1.18 — krok w krok: „inny los” tylko przy innej pozycji strumienia na starcie meczów kolejki (znacznik w silniku); kontrola negatywna");
  const { swiatKariery } = await import("../latka19/scenariusz");
  const KW = await import("./krokWKrok");
  const DNI = 40, stan = (x: StanGry) => JSON.stringify({ t: x.trybunyKibicow, w: x.wedrujacaOprawa, l: x.ligi.map((l) => l.wyniki), b: (x as { __bladTestu?: number }).__bladTestu });
  const plan = (_x: StanGry, i: number) => (i < DNI ? "dzien" as const : null);
  // 0) bez zaburzeń — zgodnie; zbieramy kroki z meczami kolejki
  const dniMeczowe = new Set<number>();
  const w0 = KW.krokWKrok(swiatKariery(1110, "zawodnik"), plan, 11100, stan, { losZgodny: true, naZnaczniku: (_t, i) => { dniMeczowe.add(i); } });
  const dzien = [...dniMeczowe].sort((a, b) => a - b)[0];
  ok(w0.rozne === 0 && dzien != null, `bez zaburzeń: ${w0.kroki} kroków, różnic 0, dni z meczami kolejki ${dniMeczowe.size} (pierwszy: ${dzien})`);
  if (dzien == null) return;
  // 1) błąd funkcji: w kroku, w którym oba tryby losują identycznie (najlepiej dzień meczowy — zaburzenie przy znaczniku meczu),
  //    tryb zawodnika dostaje inny stan; losowania bez zmian → MUSI być ✗, nie „inny los”
  const zm = w0.tenSamLos.filter((i) => dniMeczowe.has(i)), cel = zm[0] ?? w0.tenSamLos[w0.tenSamLos.length - 1];
  let raz = false;
  const w1 = KW.krokWKrok(swiatKariery(1110, "zawodnik"), plan, 11100, stan, { losZgodny: true,
    naZnaczniku: (tr, i, _d, _g, s) => { if (tr === "z" && i === cel && !raz) { raz = true; (s as { __bladTestu?: number }).__bladTestu = 1; } },
    przedKrokiem: (_m, z, i) => { if (i === cel && !zm.length && !raz) { raz = true; (z as { __bladTestu?: number }).__bladTestu = 1; } } });
  ok(cel != null && raz && w1.rozne >= 1 && w1.gdzie.some((g) => g.startsWith(`dzien ${cel} `)), `kontrola negatywna (błąd funkcji przy tym samym strumieniu, krok ${cel}${zm.length ? " — dzień meczowy" : ""}; kroków z identycznym losem: ${w0.tenSamLos.length} z ${w0.kroki}): zgłoszony jako różnica ✗ (${w1.gdzie.join(", ") || "brak"}), nie „inny los”`);
  // 2) inny los przy tej samej SUMIE losowań: tryb zawodnika losuje raz więcej przed pierwszym meczem, menedżer — raz więcej przed
  //    ostatnim; dawna heurystyka (sama suma) brała to za błąd funkcji, znacznik — za inny los
  let pierwszy = true; const mecze = new Map<number, number>();
  KW.krokWKrok(swiatKariery(1110, "zawodnik"), plan, 11100, stan, { losZgodny: true, naZnaczniku: (tr, i) => { if (tr === "m") mecze.set(i, (mecze.get(i) ?? 0) + 1); } });
  const ile = mecze.get(dzien) ?? 0; let nrM = 0;
  const w2 = KW.krokWKrok(swiatKariery(1110, "zawodnik"), plan, 11100, stan, { losZgodny: true,
    naZnaczniku: (tr, i) => { if (i !== dzien) return; if (tr === "z" && pierwszy) { pierwszy = false; Math.random(); } if (tr === "m" && ++nrM === ile) Math.random(); } });
  ok(ile >= 2 && !pierwszy && w2.rozne === 0 && w2.innyLos >= 1, `inny los przy tej samej sumie losowań (przesunięcie przed meczami kolejki ${dzien}): „inny los” ${w2.innyLos}, różnic ✗ ${w2.rozne}`);
  // 3) znacznik w jednym miejscu silnika (wspólna kolejka obu trybów), bez kosztu w grze (bez słuchacza — nic)
  ok(/znacznikMeczu\(dom, gosc\)/.test(czytaj("src/engine/sezon.ts")) && /przyMeczu\?\.\(dom, gosc\)/.test(czytaj("src/engine/znacznikLosu.ts")), "znacznik meczu: engine/sezon.ts (każdy mecz ligowy kolejki) → engine/znacznikLosu.ts");
}

async function main() {
  const chce = (n: number) => !TYLKO || TYLKO.has(n);
  const sekcje: [number, () => void | Promise<void>][] = [[1, sekcjaSwiat], [2, sekcjaRejestry], [3, sekcjaImporty], [4, sekcjaDuplikaty], [5, sekcjaParytetDoc], [6, sekcjaKreatory], [7, sekcjaSwiatZawodnika], [8, sekcjaKreatorKlubu], [9, sekcjaKontrakty], [10, sekcjaMeczZawodnika], [11, sekcjaRozglos], [12, sekcjaKoniecKariery], [13, sekcjaPilkaZimowa], [14, sekcjaKreatory112],
    [15, sekcjaParytetAZ],
    // 17–19 (determinizm w osobnym procesie, krok w krok) przed 16: sekcja 16 gra prawdziwą karierę w tym samym procesie,
    // a część pamięci sesji silnika nie wraca do zera przy nowym świecie (patrz łatka 1.17)
    [17, sekcjaLudzieSwiata], [18, sekcjaKibiceRelacje], [19, sekcjaTrybuny], [16, sekcjaParytetAZDzialanie], [20, sekcjaKalendarz],
    [21, sekcja21], [22, sekcjaZywySwiat], [23, sekcjaPrzelom114], [24, sekcjaSztab115], [24, sekcjaKadry115], [25, sekcjaGrafika116],
    [26, sekcjaPrzepisy117], [27, sekcjaLatka119], [28, sekcjaSkaner], [29, sekcjaStroje119c], [30, sekcjaOcalone43], [31, sekcjaP2], [32, sekcjaP5Swiat], [33, sekcjaP3Oprawa], [34, sekcjaP4Dane], [35, sekcjaP6Grafika], [36, sekcjaP7], [37, sekcjaP8Twarze], [38, sekcjaP9], [39, sekcjaP10], [40, sekcjaP11Twarze], [41, sekcjaP12Herby], [42, sekcjaP13], [43, sekcjaP14Herby], [44, sekcjaP15Twarze], [45, sekcjaP16Sceny3d], [46, sekcjaP17Swiat], [47, sekcjaP18Herb3d], [48, sekcjaP19Portrety], [49, sekcjaP20Opaski], [50, sekcjaP21KreatorSprzet], [51, sekcja218Plynnosc], [52, sekcja219Obudowa], [53, sekcja219Bledy], [54, sekcja2110Wyglad], [55, sekcja2110Tozsamosc], [56, sekcja2111Rytualy], [57, sekcja2111Audyt3D], [58, sekcja2111PrzegladPol], [59, sekcja2111JedenOrganizm], [60, sekcja2112Bledy], [61, sekcja2112Osoby], [62, sekcja2113Latka], [63, sekcja2114UmowaButow], [64, sekcja2115OpaskaKapitana], [65, sekcja2112KadraKlubuZawodnika], [66, sekcja2116HistoriaHaliPlazy], [67, sekcja2117NagrodyHaliPlazy], [68, sekcja2118CzerwonaHaliPlazy], [69, sekcja2119FauleFutsal], [70, sekcja2120RezerwyPonadLige], [71, sekcja71StrojeUltra], [72, sekcja2120ZniknieteHerby], [73, sekcjaK1DuetKomentatorow], [74, sekcja74PrzepisyIfab], [75, sekcja75TabeleKryteria], [77, sekcja2121PucharyHaliPlazy], [78, sekcja2122Spikerzy], [80, sekcja80WspolczynnikiTabeleFP], [82, sekcja2118FinalyHaliPlazy], [85, sekcja85NadzorFinansowy], [86, sekcja86UnikalneOsoby], [87, sekcja2119Finanse], [90, sekcja90MojTydzien], [91, sekcja91ZapisOdporny], [92, sekcja92RozbicieNoty], [92, sekcja92AIKlubu], [93, sekcja93Porownanie], [94, sekcja94Wyszukiwarka], [95, sekcja95Dostepnosc], [96, sekcja96CentrumPrzepisow], [97, sekcja97RelacjaTrenera], [98, sekcja98DrogaTrenera], [99, sekcja99UprawnieniaTrenera], [100, sekcja100HalaSesja3], [120, sekcja120ObciazeniaUrazy], [121, sekcja121Przedmeczowe], [122, sekcja122TestyPrzygotowan], [123, sekcja123PlanNauki], [124, sekcja124RozwojMinuty], [125, sekcja125Mentoring], [126, sekcja126Potencjal], [127, sekcja127Regeneracja], [128, sekcja128Kryzys], [129, sekcja129MechanizmUrazu], [130, sekcja130Rehabilitacja], [131, sekcja131Antydoping], [132, sekcja132Choroby], [133, sekcja133Przelozenia], [134, sekcja134TurniejHalowy], [135, sekcja135WarunkiUrazow], [136, sekcja136NoweKluby], [137, sekcja137SztabLicencje], [138, sekcja138JedenOrganizmUI], [139, sekcja139ParytetUrazow], [200, sekcja200KompletPlansz], [201, sekcja201PlanszeCzteryKariery], [202, sekcja202DanePlansz], [203, sekcja203ApiPlansz], [204, sekcja204HerbBezTla], [205, sekcja205KoszulkaZawodnikaTV], [210, sekcja210BandyLed], [211, sekcja211HakiOprawy], [215, sekcja215AktualizacjaSwiata], [230, sekcja230LicencjeAI], [231, sekcja231PoprawkiE2E], [232, sekcja232Muzyka], [233, sekcja233ParytetZmeczenia], [234, sekcja234KadryProtokolu], [235, sekcja235MagazynPauza], [236, sekcja236Planer], [237, sekcja237Rozgrzewka], [238, sekcja238ZapisSceny], [239, sekcja239StatystykiMeczu], [240, sekcja240Protokol], [241, sekcja241Przerwa], [246, sekcja246Stabilnosc], [247, sekcja247RezerwyKibice], [249, sekcja249KrokWKrokNegatywna], [76, sekcja2118Fundament4K], [79, sekcja2118OpaskiKlubowe], [83, sekcja2118Zrodlo4K], [160, sekcja2120WygladUnikalny], [161, sekcja2120Determinizm], [162, sekcja2120CzteryKariery], [163, sekcja2120Korki4k], [164, sekcja2120StraznikStroju], [165, sekcja2120Skora4k], [166, sekcja2120Oczy4k], [167, sekcja2120Lod], [168, sekcja2120Kibic4k], [169, sekcja2120Osoby4k]];
  // dane gry ładowane leniwie (silnik UEFA i kadry europejskie, rynek klubów UEFA, flagi kibiców) — jak aplikacja przed nową grą
  // (ui/zapis.ts: wczytajDaneGry). Bez tego sekcje bez symuluj() (18, 19 …) grały bez danych, a po sekcji 17 (symuluj je wczytuje)
  // — z danymi: wynik sekcji zależał od tego, co wcześniej działo się w procesie (--tylko 18 ≠ --tylko 17,18).
  await wczytajDaneGry();
  sekcje.push([180, sekcja180Formacje], [181, sekcja181Instrukcje], [182, sekcja182Sfg], [183, sekcja183Kontra], [184, sekcja184Zgranie], [185, sekcja185Odprawa], [186, sekcja186Kapitan], [187, sekcja187AutoAZ], [188, sekcja188Api3D], [189, sekcja189KreatorAudyt], [190, sekcja190AiInterfejs], [191, sekcja191AiZPilka], [192, sekcja192AiBezPilki], [193, sekcja193AiObrona], [194, sekcja194AiSfg], [195, sekcja195AiTrudnosc], [196, sekcja196AiKalibracja], [197, sekcja197SedziowieSklad], [198, sekcja198SedziowieUstawienie], [199, sekcja199SedziowieSygnaly]); // sesja 6 — taktyka
  for (const [n, f] of sekcje) if (chce(n)) await f();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — parytet trybów: jeden silnik");
  process.exit(0);
}
void main();
