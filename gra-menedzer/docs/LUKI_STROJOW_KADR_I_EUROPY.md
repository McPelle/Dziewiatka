# Luki w danych strojów — kadry i kluby europejskie (2.2.0)

W grze każda kadra i każdy klub ma 3 komplety w polu i 3 bramkarskie (podgląd 3D). Gdzie nie ma pewnego źródła, brakujący komplet układa generator (dane oznaczone jako model) — poniżej lista do uzupełnienia, gdy znajdzie się źródło. Lista policzona z danych gry.

## Kadry (211)
- Komplety w polu: 3 z danych u wszystkich 211.
- Uczestnicy MŚ 2026 (48): domowe i wyjazdowe sprawdzone na zdjęciach koszulek, u 10 kadr także trzecie (1.01.2027, jedno źródło; `scripts/reprezentacje-zagraniczne/poprawki_strojow.json`, nakłada `popraw_rekawy.py` — uruchomić po każdym `buduj.py`). Rola domowy / wyjazdowy niepewna (źródło i Wikipedia odwrotnie): Turcja, Tunezja, Nowa Zelandia, Senegal, Uzbekistan. Pozostałe 163 kadry: dane z Wikipedii bez wzoru koszulki — do sprawdzenia. Liczby we wszystkich grupach: `docs/LICZBY_STROJOW.md`.
- Komplety bramkarskie: Polska — z danych; 40 kadr ma 73 kompletów ze źródła (`src/data/reprezentacje-zagraniczne/bramkarskie.ts`): trzy — Argentyna, Belgia, Brazylia, Dania, Francja, Hiszpania, Portugalia, Walia; dwa — 17 kadr; jeden — 15 kadr (Austria, Chile, Chorwacja, Czechy, Egipt, Ghana, Holandia, Nigeria, Nowa Zelandia, Senegal, Szwajcaria, Turcja, Urugwaj, Włochy, Wybrzeże Kości Słoniowej).
- Brakuje 557 z 630 (210 kadr × 3); 170 kadr bez żadnego ze źródła — układa je generator. Zielona koszulka bramkarska z kolekcji Pumy (herb nieczytelny) nieprzypisana; protechkitzone.com nie wpuszcza naszych robotów, worldsoccershop.com, shopuefa.com i mmsports.com odmawiają (403).
- Koszulki ze zdjęć bez spodenek i getr (znaczniki N, A, AW, P): spodenki i getry w barwie koszulki — MODEL.
- Karty kolorów FIFA dla fazy grupowej MŚ 2026 (wszystkie 48 kadr) są w pliku na serwerze, który nie wpuszcza robotów — nie pobierane; do uzupełnienia, gdy znajdzie się inne źródło.

## Kluby europejskie (433)
- Komplety z pola ze źródła: 1125 z 1299; brakuje 174.
- Komplety bramkarskie ze źródła: 270 z 1299; brakuje 1029 (3 komplety ma 43 klubów, 2 — 32, 1 — 77).
- Pełne 3 + 3 ze źródła: GER Bayern Monachium, ENG Manchester City, ENG Manchester United, BEL Club Brugge, ESP Real Betis, NED PSV Eindhoven, NED Feyenoord, ENG West Ham United, ITA AC Milan, NOR Bodø/Glimt, POR SC Braga, ITA Napoli, SCO Rangers, GER SC Freiburg, FRA Olympique Marsylia, SCO Celtic, ESP Athletic Bilbao, SUI FC Bazylea, ISR Maccabi Tel Awiw, ENG Newcastle United, BEL Racing Genk, GER VfB Stuttgart, ENG Nottingham Forest, FRA RC Strasbourg, TUR Istanbul Basaksehir, ESP Celta de Vigo, NED FC Twente Enschede, SUI Servette Genewa, RUS Spartak Moskwa, SCO Hearts FC, SCO Aberdeen, CRO Hajduk Split, GRE Aris Thessaloniki, DEN AGF Aarhus, BUL Lewski Sofia, SUI FC Zurych, SCO Dundee United, ISR Beitar Jerusalem, RUS Lokomotiw Moskwa, NED NEC Nijmegen.
- Sezon kompletu: 2026/27 albo 2026 — 252 klubów; starszy — 51; nieopisany w źródle — 130 (do potwierdzenia).
- Liczone po strojach: z bieżącego sezonu 633 z 1125 strojów z pola; wszystkie trzy bieżące ma 158 klubów, tylko część — 101 (do odświeżenia: POR Sporting Lizbona, NOR Bodø/Glimt, CZE Viktoria Plzen, AUT FC Salzburg, CZE Sparta Praga, SVK Slovan Bratislava, AUT Rapid Wiedeń, SVN NK Celje, NOR Molde, CYP Omonia Nicosia, CYP AEK Larnaca, MDA Szeryf Tyraspol, TUR Istanbul Basaksehir, IRL Shamrock Rovers, GER VfL Wolfsburg, SVN Olimpija Ljubljana, UKR Dynamo Kijów, FRA Toulouse FC, FRA FC Nantes, CYP APOEL Nicosia, POR FC Arouca, POR Paços de Ferreira, FIN HJK Helsinki, NED Vitesse Arnhem, GIB Lincoln Red Imps, BIH Zrinjski Mostar, BIH Borac Banja Luka, BEL Cercle Brugge, NOR SK Brann Bergen, UKR Zorya Luhansk, TUR Samsunspor, SWE IF Elfsborg, ARM FC Noah, FRO KI Klaksvik, CRO Hajduk Split, ARM Pyunik Yerevan, CZE Sigma Olomouc, CZE Baník Ostrava, CZE Bohemians Praha, CZE 1.FC Slovácko, DEN Brøndby IF, NIR Linfield Belfast, WAL The New Saints, DEN FC Nordsjælland, DEN Viborg FF, NOR Fredrikstad FK, NOR Lillestrøm SK, SRB TSC Backa Topola, RUS Zenit Petersburg, AND Inter Club d'Escaldes, CRO NK Osijek, CYP Aris Limassol, CYP AEL Limassol, ARM Ararat-Armenia, SCO St. Mirren, SVK DAC Dunajska Streda, SWE AIK Stockholm, AZE Zira FK, SVK MSK Zilina, SRB Vojvodina Novi Sad, BLR BATE Borysów, UKR Kolos Kovalivka, ROU Farul Constanta, BIH FK Sarajevo, SVN Mura Murska Sobota, RUS FC Sochi, ALB Egnatia Rrogozhinë, BIH Velez Mostar, LVA Valmieras FK, SVK MFK Ruzomberok, BUL Cherno More Varna, BUL Botev Plovdiv, IRL Derry City, NIR Crusaders Belfast, NIR Cliftonville, IRL Dundalk, IRL Sligo Rovers, WAL Bala Town, FIN VPS Vaasa, FIN Inter Turku, KAZ Shakhtyor Karaganda, BIH Zeljeznicar Sarajevo, WAL Haverfordwest County, WAL Penybont, NIR Glentoran, MLT Sliema Wanderers, WAL Caernarfon Town, SMR Folgore, NIR Coleraine, SUI FC Thun, SWE Mjällby AIF, BEL Sint-Truiden, GRE OFI Kreta, CZE Hradec Králové, SUI FC Sion, ISR Hapoel Tel Awiw, SWE GAIS, SWE IFK Göteborg, SRB Železničar Pančevo, UKR ŁNZ Czerkasy, MLT Valletta FC).
- Bez żadnego kompletu: —.
- Bez domowego: UKR Kolos Kovalivka, RUS FC Sochi.
- Bez wyjazdowego: SMR Folgore.
- Bez trzeciego (171):
  - ALB: KF Laçi, Teuta Durrës, AF Elbasani
  - AND: Atlètic Club d'Escaldes, FC Santa Coloma, UE Santa Coloma, Sant Julià
  - ARM: FC Noah, Pyunik Yerevan, Ararat-Armenia, Urartu FC
  - AUT: FC Salzburg, Wolfsberger AC
  - AZE: Zira FK, Araz Nakhchivan, Sumgayit FK, Gabala FK, Kesla FK
  - BEL: Cercle Brugge
  - BIH: Borac Banja Luka, FK Sarajevo, Velez Mostar, Tuzla City, Siroki Brijeg
  - BLR: Dynama Mińsk, Neman Grodno, Torpedo Zhodino, BATE Borysów, Szachcior Soligorsk, Dynamo Brest, FC Gomel, Isloch Minsk Raion
  - CRO: NK Osijek
  - CYP: AEK Larnaca, Anorthosis Famagusta, AEL Limassol
  - CZE: Sparta Praga, Sigma Olomouc, Mladá Boleslav, Bohemians Praha, Hradec Králové
  - DEN: Brøndby IF, Viborg FF
  - EST: Flora Tallinn, Levadia Tallinn, Paide Linnameeskond, Kalju Nomme, Kalev Tallinn, Trans Narva
  - FIN: Honka Espoo, Haka Valkeakoski
  - FRA: Toulouse FC, FC Nantes
  - FRO: KI Klaksvik, HB Tórshavn, Víkingur, B36 Torshavn, NSI Runavik
  - GEO: Dila Gori, Iberia 1999, Dinamo Tbilisi, Torpedo Kutaisi, Gagra Tbilisi
  - GIB: Lincoln Red Imps, St Joseph's FC, FCB Magpies, Europa FC, Mons Calpe
  - HUN: FC Fehérvár, Zalaegerszegi TE, Kisvárda FC
  - IRL: Derry City, Dundalk, Sligo Rovers
  - ISL: Valur Reykjavik, KA Akureyri, Stjarnan FC, KR Reykjavik, Vestri
  - ISR: Maccabi Petah-Tikva
  - KAZ: Astana, FK Aktobe, Ordabasy Shymkent, FK Kyzylzhar, Shakhtyor Karaganda, Jelimaj Semej
  - KOS: FC Prishtina, KF Malisheva, KF Dukagjini
  - LTU: Žalgiris Wilno, FK Panevezys, Suduva Marijampole, FC Hegelmann, Banga Gargzdai, Transinvest Vilnius, FA Siauliai
  - LUX: F91 Dudelange, Differdange 03, Racing Union Luxembourg, Progrès Niederkorn, UNA Strassen, Atert Bissen, US Mondorf-les-Bains
  - LVA: Valmieras FK, BFC Daugavpils
  - MDA: Szeryf Tyraspol, Petrocub Hîncesti, Milsami Orhei, Zimbru Chisinau, Sfântul Gheorghe
  - MKD: Shkendija Tetovo, FC Struga, Sileks Kratovo, Vardar Skopje, Tikves Kavadarci, Akademija Pandev
  - MLT: Hibernians FC, Gzira United, Floriana, Birkirkara, Sliema Wanderers, Balzan FC, Mosta FC, Valletta FC
  - MNE: Buducnost Podgorica, Sutjeska Niksic, Mornar Bar, Arsenal Tivat, Iskra Danilovgrad, FK Podgorica
  - NED: Vitesse Arnhem
  - NIR: Linfield Belfast, Crusaders Belfast, Cliftonville, Glentoran, Dungannon Swifts
  - NOR: Viking Stavanger, Vålerengens IF
  - ROU: Sepsi OSK
  - RUS: Zenit Petersburg
  - SCO: St. Mirren
  - SMR: Tre Penne, Tre Fiori, Folgore, Cosmos
  - SRB: Cukaricki Belgrade, Vojvodina Novi Sad, Radnicki 1923, Železničar Pančevo
  - SVK: Spartak Trnava, DAC Dunajska Streda, MFK Ruzomberok
  - SVN: NK Celje, NK Bravo, Mura Murska Sobota, Aluminij
  - SWE: BK Häcken, Hammarby IF, IFK Göteborg
  - TUR: Samsunspor
  - UKR: Dynamo Kijów, SC Dnipro-1, Zorya Luhansk, FC Oleksandriya, Vorskla Poltava, Kolos Kovalivka
  - WAL: Connah's Quay, Bala Town, Haverfordwest County, Penybont, Caernarfon Town

## Sprawdzone ręcznie (1.01.2027)
Barwy odczytane ze zdjęć źródła; źródła przy klubach w `scripts/kluby-europejskie/dopelnienia.json` i w danych gry. Części, których źródło nie pokazuje (zwykle spodenki i getry), mają w danych dopisek `model`.
- 19 klubów, które nie miały żadnego stroju: wszystkie mają co najmniej jeden komplet ze źródła.
- Nie znaleziono: Olimpija Ljubljana — wyjazdowy i trzeci (strój jest, źródło nie podaje barw); Mura, Dundalk, Osijek, St. Mirren, Karaganda — trzeci; Folgore — wyjazdowy i trzeci; Kolos — domowy i trzeci; Soczi — domowy; Zorya — trzeci; Samsunspor — trzeci (czarny, tylko jedno źródło, do potwierdzenia).
- Sivasspor: barwy i wzór z opisu słownego (pokazano cztery stroje: w pasy, biały, czarny, czerwony); role dobrane — MODEL.
- Bramkarskie Osijeku: sezon 2025/26, nadal w oficjalnym sklepie.
- footballkitarchive.com, sivasspor.org.tr, samsungazetesi.com, gov.kz: nie wpuszczają naszych robotów — nieużywane jako źródło pobierane.
- Trzecie komplety dopisane (9): Real Madryt, Athletic Bilbao (także bramkarski), OGC Nice, Shamrock Rovers, Santa Clara, Gil Vicente, Charleroi, Maribor, Jablonec. Jedno źródło (opis i zdjęcia klubu), drugie do znalezienia: OGC Nice, Gil Vicente, Charleroi, Maribor, Jablonec.
- Druga porcja (35 klubów, zdjęcia klubów w jednym serwisie): odświeżone komplety 2026/27 oraz trzecie: Dundee United, Motherwell (jubileuszowy), Silkeborg, Zurych (130 lat), Gjilani, Paks (ubiegłoroczny, nadal używany), Inter Turku, a także pucharowe Tromsø, Thun i Mjällby wpisane jako trzecie — MODEL (rola). Nazwane trzecim przez klub: tylko Dundee United i Inter Turku.
- Derry, Göteborg, domowy Nantes, Dynamo Kijów, trzeci Motherwell: barwy z opisu słownego, bez zdjęcia.
- Drugie źródło do znalezienia: wszystkie kluby z drugiej porcji oraz Kolos, Olimpija.
- Trzecia porcja (20 klubów, zdjęcia klubów w jednym serwisie): Rapid i Austria Wiedeń, Ludogorec (3 + 1), Pafos, Malmö, Arouca, Paços, Go Ahead Eagles, Antwerp, Elfsborg, Slovan, Baník, Vaduz, Nordsjælland, Lillestrøm, Aris Limassol, CSKA i CSKA 1948 Sofia, Beitar (3 + 3), Botew. Malmö domowy i wyjazdowy z samego opisu. Ludogorec: role ze zdjęcia zespołu — MODEL. Elfsborg, Botew: tylko wyjazdowy, Aris Limassol: tylko domowy.
- Czwarta porcja (10 klubów, zdjęcia klubów w jednym serwisie): z pola Genk (3), Heidenheim (3), Rosenborg (3), Braga (domowy, trzeci), West Ham (wyjazdowy); bramkarskie Manchester City (3), Bayern (3), Stuttgart (2), PSG (1), Chelsea (1). Rosenborg: jasna koszulka domowa bez zdjęcia spodenek — spodenki MODEL.
- Ten sam serwis sprawdzony do końca (strony 249 klubów, przegląd sezonu 2026/27, strony 20 lig, kategoria bramkarskich): dla pozostałych klubów z gry nie ma w nim nowych strojów. Dalej potrzebne są strony klubów i sklepów.
- Przecieki („leaked”) nie są źródłem: West Ham domowy i trzeci czekają na oficjalne zdjęcia.
- Borussia Dortmund: dwa bramkarskie 2026/27 (pomarańczowy, różowy), ten sam serwis co czwarta porcja.
- Piąta porcja (29 klubów, OFICJALNE sklepy klubów albo producenta — źródło z pierwszej ręki): bramkarskie 2026/27 Marsylia, Strasbourg, Feyenoord, Twente, Rangers, AGF, Club Brugge, Newcastle, Nottingham, Betis, Braga, Servette, Napoli, Celtic, Athletic Bilbao, Maccabi Tel Awiw (po 3), Utrecht, AEK, Young Boys, Crystal Palace, Lugano, Villarreal, Roma (po 2), Rennes, Monaco, Sevilla, Shamrock (po 1); z pola Maccabi (3), Larne (3), Linfield (2), Shamrock 2027 (domowy). Tam, gdzie sklep pokazuje spodenki i getry, barwy są prawdziwe.
- Szósta porcja (9 klubów, oficjalne sklepy): bramkarskie Celta, Hearts, NEC (po 3), Barcelona, Lucerna, Gent (po 2), Sporting, FCSB, Dundalk (po 1); Gent także trzy stroje z pola (zastępują 2024/25).
- Oficjalne sklepy, które nie wpuszczają robotów (nieużywane): aikshop.se, fanshop.slavia.cz, boutique.rclens.fr, shop.rcdespanyol.com, shop.rsca.be, laziostylestore.com, gsstore.org, fenerium.com, kartalyuvasi.com.tr, redstore.gr, store.inter.it, store.juventus.com, shop.cerclebrugge.be, loja.scbraga.pt, macron.com, 11teamsports.com, medium.com.

## Kluby europejskie — próby bez wyniku
- Porównanie strojów z pola ze sklepami klubów (1.01.2027): obejrzane ok. 134 koszulki 50 klubów, poprawione 85 u 41 klubów. Przyczyna większości: białe tło obrazka rękawa w Wikipedii brane za biały rękaw — usunięte u wszystkich klubów (304) i kadr (245 strojów z kategoriami wiekowymi). Kluby bez obejrzanego sklepu mogą nadal mieć zbyt jaskrawe barwy i brak wzoru koszulki.
- Nie użyte (1.01.2027): Szachtar Donieck — koszulki bramkarskie w sklepie klubu bez herbu (ogólny model producenta); Dinamo Zagrzeb — fioletowy i błękitny 2025/26 znane tylko ze spodenek albo getr; Olympique Lyon, Aston Villa, Paris Saint-Germain — sklepy odmawiają (403); Bayer Leverkusen — poczekalnia; Rapid Wiedeń, Werder — karta bramkarska bez zdjęcia w kodzie strony.

## Hala i plaża — polskie kluby (1.01.2027)
- Futsal Ekstraklasa (16 klubów, 96 kompletów): 44 ze źródła (24 z pola, 20 bramkarskich; oficjalna strona ligi i zdjęcia meczowe 2026/27 w galeriach klubów), brakuje 52. Komplet z pola 3 z 3: Constract. Tylko jeden z pola: Toruń, Wiara Lecha, Świecie, Leszno, Jagiellonia, Motus, Rekord, Eurobus, We-Met. Bez bramkarskiego ze źródła: Eurobus Przemyśl.
- Ekstraklasa plażowa (10 klubów, 60 kompletów): 9 ze źródła (Termy Poddębice 3 + 2, Zgoda Chodecz 1 + 1, Hemako 1, Currenda 1), brakuje 51. Nie znaleziono (1.01.2027): KP Łódź, Laktoza, Red Devils Dragon, Włókniarz, 13F, Gubernatorzy. Herby: wszystkie 10 klubów.
- I i II liga futsalu, III liga: 0 ze źródła — stroje z barw klubu.
- Brakujące komplety układa dobór z barw klubu (sekcje klubów 11-osobowych: z kompletów klubu). Spodenki i getry w barwie koszulki — MODEL.
- Galerie na stronie ligi futsalu są z lat 2022–2023, dlatego nieużywane. Nie wpuszczają naszych robotów: naszemiasto.pl, lowiczanin.info, eurobusprzemysl.pl, mojwloclawek.pl, laczynaspilka.pl, storage.sbmsvc.com.
