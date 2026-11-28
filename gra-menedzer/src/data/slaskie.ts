// Województwo ŚLĄSKIE — piramida IV liga → klasa B/C (2026/27), 12 podokręgów Śl. ZPN; V liga w 2 grupach, klasa C w Zabrzu i Raciborzu.
// Awanse/spadki: regulaminy Śl. ZPN 2026/27 (IV liga 1. → III liga gr. III, 2. → baraże PZPN; V liga zwycięzcy grup + baraż wiceliderów).
// Zawodnicy i trenerzy generowani. Źródła składów: regiowyniki.pl (tabele 27.11.2026), regulaminy ZPN 2026/27.
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { III_LIGA_GR3 } from "./iii-liga-gr3";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string): KlubDane => ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}) });

// IV liga śląska – „I Liga Śląska – InterHall” (18) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/4_Liga/slaska/
export const SLA_IV: KlubDane[] = [
  k("Unia Turza Śląska", "Turza Śląska", "UTŚ", "Stadion KS Unia", "Bogumińska 17, Turza Śląska"),
  k("Ruch II Chorzów", "Chorzów", "RC", "Stadion Miejski", "Cicha 6, Chorzów"),
  k("Podbeskidzie II Bielsko-Biała", "Bielsko-Biała", "PBB", "BBOSiR Wapienica - trawa sztuczna", "Jaworzańska 120, Bielsko-Biała"),
  k("Ruch Radzionków", "Radzionków", "RR", "Stadion Szkoły Mistrzostwa Sportowego", "Knosały 113, Radzionków"),
  k("GKS II Katowice", "Katowice", "GK", "Stadion Miejski", "Bukowa 1, Katowice"),
  k("Przemsza Siewierz", "Siewierz", "PS", "Stadion Miejski", "Sportowa 1, Siewierz"),
  k("MRKS Czechowice-Dziedzice", "Czechowice-Dziedzice", "MCD", "Stadion MOSiR", "Legionów 145, Czechowice-Dziedzice"),
  k("Polonia Łaziska Górne", "Łaziska Górne", "PŁG", "Stadion Miejski", "Sportowa 3, Łaziska Górne"),
  k("KS Decor Bełk", "Bełk", "KDB", "Stadion LKS Bełk", "Główna 28, Bełk"),
  k("Szombierki Bytom", "Bytom", "SB", "Stadion GKS Szombierki", "Frycza-Modrzewskiego 3, Bytom"),
  k("Spójnia Landek", "Landek", "SL", "Stadion KS Spójnia", "Landek 79a, Rudzica"),
  k("Drama Zbrosławice", "Zbrosławice", "DZ", "Boisko LKS Drama", "Reptowska, Ptakowice"),
  k("Podlesianka Katowice", "Katowice", "PK", "Ośrodek Sportowy Kolejarz", "Alfreda 1, Katowice"),
  k("Kuźnia Ustroń", "Ustroń", "KU", "Stadion KS Kuźnia", "Sportowa 5, Ustroń"),
  k("Piast II Gliwice", "Gliwice", "PG", "Centrum Szkoleniowe GKS Piast", "Robotnicza 44, Gliwice"),
  k("Gwarek Tarnowskie Góry", "Tarnowskie Góry", "GTG", "Stadion TS Gwarek", "Wojska Polskiego 2, Tarnowskie Góry"),
  k("Rozwój Katowice", "Katowice", "RK", "Ośrodek sportowy Asnyka - MOSiR", "Asnyka 27, Katowice"),
  k("Victoria Częstochowa", "Częstochowa", "VC", "Stadion KOS Victoria", "Krakowska 80, Częstochowa"),
];

// V liga – „II Liga Śląska”, grupa I (północna) (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/5_Liga/grupa_I__polnocna_/
export const SLA_V_POLNOC: KlubDane[] = [
  k("Gwarek Ornontowice", "Ornontowice", "GO", "Stadion GKS Gwarek", "Zwycięstwa 7b, Ornontowice"),
  k("Zagłębie II Sosnowiec", "Sosnowiec", "ZS", "Stadion Ludowy", "Kresowa 1, Sosnowiec"),
  k("Pilica Koniecpol", "Koniecpol", "PK2", "Stadion Miejski", "Chrząstowska 55, Koniecpol"),
  k("CKS Czeladź", "Czeladź", "CC", "Stadion CKS Czeladź", "Sportowa 7, Czeladź"),
  k("Górnik Piaski", "Czeladź", "GP", "Stadion KS Górnik Piaski", "Mickiewicza, Czeladź"),
  k("Orzeł Miedary", "Miedary", "OM", "Boisko LKS Orzeł", "Dworcowa 1a, Miedary"),
  k("Sarmacja Będzin", "Będzin", "SB2", "Stadion Miejski", "Sportowa 4, Będzin"),
  k("Unia Rędziny", "Rędziny", "UR", "Stadion LKS Pogoń", "Szkolna 3, Kamyk"),
  k("Liswarta Krzepice", "Krzepice", "LK", "Boisko MGLKS Liswarta", "Sportowa 1, Krzepice"),
  k("Odra Miasteczko Śląskie", "Miasteczko Śląskie", "OMŚ", "Stadion HKS Odra", "Dworcowa, Miasteczko Śląskie"),
  k("Śląsk Świętochłowice", "Świętochłowice", "ŚŚ", "Stadion OSiR Skałka", "Bytomska 40, Świętochłowice"),
  k("Unia Dąbrowa Górnicza", "Dąbrowa Górnicza", "UDG", "Stadion Sportowy Strzemieszyce", "Sportowa 1, Dąbrowa Górnicza"),
  k("AKS Mikołów", "Mikołów", "AM", "Stadion Miejski AKS", "Zawilców 8, Mikołów"),
  k("Jedność 32 Przyszowice", "Przyszowice", "J3P", "Stadion LKS Jedność", "Karola Miarki 1, Przyszowice"),
  k("Start Sierakowice", "Sierakowice", "SS", "Boisko KS Start", "Wiejska 54, Sierakowice"),
  k("Zieloni Żarki", "Żarki", "ZŻ", "Stadion LKS Zieloni", "Steinkellera 3, Żarki"),
];

// V liga – „II Liga Śląska”, grupa II (południowa) (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/5_Liga/grupa_II__poludniowa_/
export const SLA_V_POLUDNIE: KlubDane[] = [
  k("Rekord II Bielsko-Biała", "Bielsko-Biała", "RBB", "Centrum Sportu REKORD", "Startowa 13, Bielsko-Biała"),
  k("LKS Czaniec", "Czaniec", "LC", "Stadion LKS Czaniec", "Zagłębocze 9, Czaniec"),
  k("LKS II Goczałkowice-Zdrój", "Goczałkowice-Zdrój", "LGZ", "Panattoni Arena", "Józefa Krzyżanowskiego 1a, Goczałkowice-Zdrój"),
  k("Start Mszana", "Mszana", "SM", "Boisko w Mszanie", "Sportowa 4, Mszana"),
  k("LKS Tworków", "Tworków", "LT", "Boisko LKS Tworków", "Główna 70a, Tworków"),
  k("Forteca Świerklany", "Świerklany", "FŚ", "Stadion Gminny", "Zamkowa 6a, Świerklany"),
  k("Stal-Śrubiarnia Żywiec", "Żywiec", "SŚŻ", "Boisko TS Stal Śrubiarnia", "Matejki 5, Żywiec"),
  k("Tempo Puńców", "Puńców", "TP", "Stadion LKS Tempo", "Sportowa 7, Puńców"),
  k("Beskid Skoczów", "Skoczów", "BS", "Skoczów Stadion Miejski", "Sportowa 6, Skoczów"),
  k("Błyskawica Drogomyśl", "Drogomyśl", "BD", "Stadion LKS Błyskawica", "Modrzewiowa 1, Drogomyśl"),
  k("GLKS Wilkowice", "Wilkowice", "GW", "Stadion GOSiR", "Samotna 12, Wilkowice"),
  k("BKS Stal Bielsko-Biała", "Bielsko-Biała", "BSBB", "Stadion BBOSiR", "Młyńska 52b, Bielsko-Biała"),
  k("MKS Lędziny", "Lędziny", "ML", "Stadion MKS Lędziny", "Stadionowa 1, Lędziny"),
  k("Pasjonat Dankowice", "Dankowice", "PD", "Stadion LKS Pasjonat", "Sportowa 1, Dankowice"),
  k("Góral Istebna", "Istebna", "GI", "Boisko piłkarskie", "Istebna 1064"),
  k("Pniówek Pawłowice Śląskie", "Pawłowice Śląskie", "PPŚ", "Stadion GKS Pniówek 74", "Sportowa 7, Pawłowice Śląskie"),
];

// Klasa okręgowa grupa I – III Liga Śląska „Bytom-Zabrze” (17) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_I__Bytom-Zabrze_/
export const SLA_OKR_BYTOMZABRZE: KlubDane[] = [
  k("Concordia Knurów", "Knurów", "CK", "Stadion Miejski", "Dworcowa 28, Knurów"),
  k("Polonia II Bytom", "Bytom", "PB", "Boisko AP Polonia / sztuczna nawierzchnia", "Piłkarska 8, Bytom"),
  k("MOSiR Sparta Zabrze", "Zabrze", "MSZ", "MOSiR Sparta Zabrze", "Mickiewicza 66a, Zabrze"),
  k("Victoria Pilchowice", "Pilchowice", "VP", "Stadion LKS Victoria w Pilchowicach", "Szkolna 3, Pilchowice"),
  k("Orzeł Biały Piekary Śląskie", "Piekary Śląskie", "OBPŚ", "Boisko KS Orzeł Biały", "Zofii Nałkowskiej 20, Piekary Śląskie"),
  k("Tarnowiczanka Stare Tarnowice", "Tarnowskie Góry", "TST", "Stadion TS Tarnowiczanka", "Śniadeckiego 1, Tarnowskie Góry"),
  k("Burza Borowa Wieś", "Mikołów", "BBW", "Boisko KS Burza Borowa Wieś", "Piaskowa 56, Mikołów"),
  k("Olimpia Boruszowice", "Tarnowskie Góry", "OB", "Boisko LKS Olimpia", "Obrońców Pokoju 2, Boruszowice"),
  k("Górnik Bobrowniki Śląskie", "Tarnowskie Góry", "GBŚ", "Stadion KS Górnik Bobrowniki Śląskie", "Piotra Skargi 15, Tarnowskie Góry"),
  k("Ruch II Radzionków", "Radzionków", "RR2", "Stadion Szkoły Mistrzostwa Sportowego", "Knosały 113, Radzionków"),
  k("Unia Strzybnica", "Tarnowskie Góry", "US", "Boisko UKS Unia", "Armii Krajowej 24, Tarnowskie Góry"),
  k("ŁTS Łabędy", "Gliwice", "ŁŁ", "Stadion ŁTS Łabędy", "Fiołkowa 26, Gliwice"),
  k("Silesia Miechowice", "Bytom", "SM2", "Stadion KS Silesia Miechowice", "Dzierżonia 21, Bytom"),
  k("Sośnica Gliwice", "Gliwice", "SG", "Stadion ŁTS Łabędy", "Fiołkowa 26, Gliwice"),
  k("Carbo Gliwice", "Gliwice", "CG", "Stadion MZUK", "Lekarska 5, Gliwice"),
  k("Tempo Paniówki", "Paniówki", "TP2", "Boisko LKS Tempo", "Dworska 31, Paniówki"),
  k("Walka Zabrze", "Zabrze", "WZ", "Górniczy Klub Sportowy Walka Zabrze", "Jaskółcza 40, Zabrze"),
];

// Klasa okręgowa grupa II – III Liga Śląska „Częstochowa-Lubliniec” (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_II__Czestochowa-Lubliniec_/
export const SLA_OKR_CZESTOCHOWALUBLINIEC: KlubDane[] = [
  k("Warta Kamieńskie Młyny", "Kamieńskie Młyny", "WKM", "Boisko LKS Warta", "Szkolna 14, Kamieńskie Młyny"),
  k("Amator Golce", "Golce", "AG", "Boisko LKS Amator", "Golce 72"),
  k("Znicz Kłobuck", "Kłobuck", "ZK", "Stadion MOSiR", "Sportowa 14, Kłobuck"),
  k("MKS Myszków", "Myszków", "MM", "Stadion MOSiR", "Kazimierza Pułaskiego 13b, Myszków"),
  k("Stradom Częstochowa", "Częstochowa", "SC", "Stadion K.S. \"Stradom\" Częstochowa", "Sabinowska 11/23, Częstochowa"),
  k("Warta Poraj", "Poraj", "WP", "Stadion klubu \"Warta Poraj\"", "Sportowa 1, Poraj"),
  k("Jedność Boronów", "Boronów", "JB", "Boisko LKS Jedność", "Koszęcińska 12, Boronów"),
  k("Lotnik Kościelec", "Kościelec", "LK2", "Boisko LKS Lotnik", "Wolności 98, Kościelec"),
  k("Sparta Lubliniec", "Lubliniec", "SL2", "Stadion Miejski", "74 Górnośląskiego Pułku Piechoty, Lubliniec"),
  k("Płomień Lgota Mała", "Lgota Mała", "PLM", "Stadion Płomień", "Główna 20, Lgota Mała"),
  k("Unia Kalety", "Kalety", "UK", "Stadion KS Unia", "Fabryczna 35, Kalety"),
  k("KS Panki", "Panki", "KP", "Boisko KS Panki", "Częstochowska 13b, Panki"),
  k("LKS Kamienica Polska", "Kamienica Polska", "LKP", "Stadion Sportowy", "Magazynowa, Kamienica Polska"),
  k("Promień Glinica", "Glinica", "PG2", "Stadion LKS Promień Glinica", "Brzezinkowska 8, Glinica"),
  k("Lot Konopiska", "Konopiska", "LK3", "Boisko GLKS Lot", "Lipowa 8, Konopiska"),
  k("Liswarta II Krzepice", "Krzepice", "LK4", "Boisko MGLKS Liswarta", "Sportowa 1, Krzepice"),
];

// Klasa okręgowa grupa III – III Liga Śląska „Racibórz-Rybnik” (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_III__Raciborz-Rybnik_/
export const SLA_OKR_RACIBORZRYBNIK: KlubDane[] = [
  k("Sparta Żory", "Żory", "SŻ", "Stadion MOSiR", "Wolności 36a, Żory"),
  k("Unia Racibórz", "Racibórz", "UR2", "Stadion OSiR", "Zamkowa 4, Racibórz"),
  k("Unia II Turza Śląska", "Turza Śląska", "UTŚ2", "Stadion KS Unia", "Bogumińska 17, Turza Śląska"),
  k("Czarni Gorzyce", "Gorzyce", "CG2", "Stadion KS Czarni", "Bogumińska 1, Gorzyce"),
  k("Przyszłość Rogów", "Rogów", "PR", "Stadion Sportowy KS Przyszłość Rogów", "Sportowa 1, Rogów"),
  k("Górnik Radlin", "Radlin", "GR", "Stadion MOSiR", "Mariacka 186, Radlin"),
  k("Ruch Stanowice", "Stanowice", "RS", "Stadion LKS \"RUCH\" Stanowice", "1 Maja 3, Stanowice"),
  k("TKKF Sokół Chwałęcice", "Chwałęcice", "TSC", "TKKF Sokół Chwałęcice", "Karlowa, Chwałęcice"),
  k("Silesia Lubomia", "Lubomia", "SL3", "Stadion LKS Silesia Lubomia", "Jana Nepomucena 20, Lubomia"),
  k("LKS Krzyżanowice (k. Raciborza)", "Krzyżanowice", "LKR", "Boisko LKS Krzyżanowice", "Dworcowa 12a, Krzyżanowice"),
  k("Naprzód Czyżowice", "Czyżowice", "NC", "Stadion LKS Naprzód", "Rogowska 4a, Czyżowice"),
  k("LKS 1908 Nędza", "Nędza", "L1N", "Boisko LKS Nędza", "Sportowa 10, Nędza"),
  k("Kolejarz Chałupki", "Chałupki", "KC", "Boisko piłkarskie - KS Kolejarz Chałupki", "Chałupki"),
  k("KS 1905 Krzanowice", "Krzanowice", "K1K", "Boisko KS Krzanowice", "Cegielniana 3, Krzanowice"),
  k("Naprzód Borucin", "Borucin", "NB", "Boisko piłkarskie \"KS Naprzód Borucin\"", "Cegielniana 16, Borucin"),
  k("Dąb Gaszowice", "Gaszowice", "DG", "Stadion Gminny", "Sportowa, Piece"),
];

// Klasa okręgowa grupa IV – III Liga Śląska „Katowice-Sosnowiec” (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_IV__Katowice-Sosnowiec_/
export const SLA_OKR_KATOWICESOSNOWIEC: KlubDane[] = [
  k("Górnik Wojkowice", "Wojkowice", "GW2", "Stadion Miejski", "Kusocińskiego 1, Wojkowice"),
  k("Ostoja Żelisławice", "Żelisławice", "OŻ", "Stadion Klubu \"Ostoja Żelisławice\"", "Ostoi 1, Żelisławice"),
  k("Niwy Brudzowice", "Brudzowice", "NB2", "Stadion KS Niwy Brudzowice", "Cisowa 1, Brudzowice"),
  k("Siemianowiczanka Siemianowice Śląskie", "Siemianowice Śląskie", "SSŚ", "Stadion MOSiR Pszczelnik - boisko sztuczne", "Park Pszczelnik 3a, Siemianowice Śląskie"),
  k("Warta Zawiercie", "Zawiercie", "WZ2", "Stadion 1000-lecia Państwa Polskiego", "Moniuszki 10, Zawiercie"),
  k("GKS III Katowice", "Katowice", "GK2", "Ośrodek Sportowy Kolejarz", "Alfreda 1, Katowice"),
  k("Przemsza Okradzionów", "Dąbrowa Górnicza", "PO", "Boisko UKS Przemsza Okradzionów", "Białej Przemszy 21, Dąbrowa Górnicza"),
  k("Unia Kosztowy", "Mysłowice", "UK2", "Stadion LKS Unia", "Ignacego Paderewskiego 4, Mysłowice"),
  k("Unia Ząbkowice", "Dąbrowa Górnicza", "UZ", "Stadion Sportowy Ząbkowice", "Aleja Zwycięstwa 29, Ząbkowice"),
  k("Stadion Śląski Chorzów", "Chorzów", "SŚC", "Arena Chorzów", "Harcerska 2, Chorzów"),
  k("Pogoń Imielin", "Imielin", "PI", "Stadion Miejski", "Józefa Hallera 37a, Imielin"),
  k("Wawel Wirek", "Ruda Śląska", "WW", "Stadion GKS Wawel", "Katowicka 1, Wirek"),
  k("Górnik Sosnowiec", "Sosnowiec", "GS", "Stadion KS Górnik", "Braci Mieroszewskich 81, Sosnowiec"),
  k("Cyklon Rogoźnik", "Rogoźnik", "CR", "Stadion KS Cyklon", "1 Maja 30, Rogoźnik"),
  k("Jastrząb Bielszowice", "Ruda Śląska", "JB2", "Boisko piłkarskie", "Sportowców 22, Ruda Śląska"),
  k("Urania Ruda Śląska", "Ruda Śląska", "URŚ", "Centrum rekreacyjno-sportowe", "ks. Ludwika Tunkla 12, Ruda Śląska"),
];

// Klasa okręgowa grupa V – III Liga Śląska „Bielsko-Biała-Tychy” (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_V__Bielsko-Biala-Tychy_/
export const SLA_OKR_BIELSKOBIALATYCHY: KlubDane[] = [
  k("Iskra Pszczyna", "Pszczyna", "IP", "Stadion Miejski w Pszczynie im. Jana Larysza", "ks. bp. Bogedaina 22, Pszczyna"),
  k("Fortuna Wyry", "Wyry", "FW", "Obiekt sportowo-rekreacyjny im.braci Góralczyków", "Józefa Markiela 46, Wyry"),
  k("Iskra Rybarzowice", "Rybarzowice", "IR", "Boisko KS Iskra", "Topolowa 53, Rybarzowice"),
  k("LKS Wisła Wielka", "Wisła Wielka", "LWW", "Boisko LKS Wisła Wielka", "Mleczna 12, Wisła Wielka"),
  k("KS Bestwinka", "Bestwinka", "KB", "Boisko KS Bestwinka", "Świętego Floriana 94, Bestwinka"),
  k("Ogrodnik Tychy", "Tychy", "OT", "Stadion LKS \"Ogrodnik\" Tychy", "Jedności 131, Tychy"),
  k("Rotuz Bronów", "Bronów", "RB", "Boisko UKS Rotuz", "Alojzego Czyża, Bronów"),
  k("ZET Tychy", "Tychy", "ZT", "Kompleks Sportowy Paprocany", "Sikorskiego 110, Tychy"),
  k("GTS Bojszowy", "Bojszowy", "GB", "Boisko GTS Bojszowy", "Gościnna 6, Bojszowy"),
  k("Podbeskidzie III Bielsko-Biała", "Bielsko-Biała", "PBB2", "BBOSiR Wapienica - trawa sztuczna", "Jaworzańska 120, Bielsko-Biała"),
  k("JUWe Tychy-Jaroszowice", "Tychy", "JTJ", "Boisko OKS JUWe", "Sportowa 6, Tychy"),
  k("Wilamowiczanka Wilamowice", "Wilamowice", "WW2", "Boisko LKS Wilamowiczanka", "Paderewskiego 17A, Wilamowice"),
  k("Czarni Jaworze", "Jaworze", "CJ", "Boisko GKS Czarni", "Koralowa 19, Jaworze"),
  k("LKS Bestwina", "Bestwina", "LB", "Stadion LKS Bestwina", "Podzamcze 18, Bestwina"),
  k("Piast Gol Bieruń", "Bieruń", "PGB", "Boisko KS Piast", "Warszawska 270, Bieruń"),
  k("LKS Łąka (k. Pszczyny)", "Łąka", "LŁP", "Boisko LKS Łąka", "Turystyczna 21, Łąka"),
];

// Klasa okręgowa grupa VI – III Liga Śląska „Skoczów-Żywiec” (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_okregowa/slaska_VI__Skoczow-Zywiec_/
export const SLA_OKR_SKOCZOWZYWIEC: KlubDane[] = [
  k("Sokół Słotwina", "Słotwina", "SS2", "Boisko piłkarskie", "Jana Pawła II 120, Lipowa"),
  k("Podhalanka Milówka", "Milówka", "PM", "Stadion GKS Podhalanka Milówka", "Targowa 16, Milówka"),
  k("Bory Pietrzykowice", "Pietrzykowice", "BP", "Boisko do piłki nożnej", "Bory 2, Pietrzykowice"),
  k("GKS Radziechowy-Wieprz", "Radziechowy-Wieprz", "GRW", "Stadion GKS Radziechowy-Wieprz", "Radziechowy 940"),
  k("Victoria Hażlach", "Hażlach", "VH", "Boisko piłkarskie LKS Victoria Hażlach", "Główna 37, Hażlach"),
  k("Maksymilian Cisiec", "Cisiec", "MC", "Boisko UKS Maksymilian CISIEC", "Sportowa 10, Cisiec"),
  k("LKS Pogórze", "Pogórze", "LP", "Stadion LKS Pogórze", "Krosowa 89, Pogórze"),
  k("WSS Wisła", "Wisła", "WW3", "K.S Wisła ,,Jonidło''", "Wyzwolenia 67, Wisła"),
  k("Wisła Strumień", "Strumień", "WS", "Stadion UMiG", "Mikołaja Brodeckiego 26, Strumień"),
  k("LKS Leśna", "Leśna", "LL", "Stadion LKS Leśna", "Sportowa 12, Leśna"),
  k("Orzeł Łękawica", "Łękawica", "OŁ", "Stadion LKS Orzeł", "Sportowa 5, Łękawica"),
  k("LKS Smrek Ślemień", "Ślemień", "LSŚ", "Stadion LKS Smrek Ślemień", "Sportowa 4, Ślemień"),
  k("Cukrownik Chybie", "Chybie", "CC2", "Stadion piłkarski Chybie", "Sportowa 18, Chybie"),
  k("Strażak Dębowiec", "Dębowiec", "SD", "Boisko sportowe Dębowiec", "Szkolna 3, Dębowiec"),
];

// Klasa A – IV Liga Śląska, Podokręg Bytom (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Bytom/
export const SLA_A_BYTOM: KlubDane[] = [
  k("Czarni Sucha Góra", "Bytom", "CSG", "Klub Sportowy STS Czarni Sucha Góra - stadion", "Niepodległości 17, Bytom"),
  k("Andaluzja Brzozowice-Kamień", "Piekary Śląskie", "ABK", "Boisko GKS Andaluzja", "Marii Curie-Skłodowskiej 49, Piekary Śląskie"),
  k("Rozbark Bytom", "Bytom", "RB2", "Stadion GKS Rozbark", "Juliana Tuwima 43, Bytom"),
  k("Przyszłość Nowe Chechło", "Nowe Chechło", "PNC", "Boisko Nowe Chechło", "Leśna 5D, Nowe Chechło"),
  k("Czarni Kozłowa Góra", "Kozłowa Góra", "CKG", "Boisko DKS Czarni", "Pokoju 1, Kozłowa Góra"),
  k("Piast Ożarowice", "Ożarowice", "PO2", "Stadion LKS Piast", "Sportowa 1, Ożarowice"),
  k("Nitron Krupski Młyn", "Krupski Młyn", "NKM", "Stadion KS Nitron", "Główna 4a, Krupski Młyn"),
  k("Sokół Zbrosławice", "Zbrosławice", "SZ", "Boisko UKS Sokół", "Wolności 67, Zbrosławice"),
  k("Gwarek II Tarnowskie Góry", "Tarnowskie Góry", "GTG2", "Stadion TS Gwarek", "Wojska Polskiego 2, Tarnowskie Góry"),
  k("Sokół Orzech", "Orzech", "SO", "Boisko LKS Sokół", "Sobolaków 5, Orzech"),
  k("Orzeł II Miedary", "Miedary", "OM2", "Boisko LKS Orzeł", "Dworcowa 1a, Miedary"),
  k("Orzeł Nakło Śląskie", "Nakło Śląskie", "ONŚ", "Stadion LKS Orzeł Nakło Śląskie", "Sportowców 1, Nakło Śląskie"),
  k("Tempo Stolarzowice", "Bytom", "TS", "Stadion LKS Tempo", "Witolda Gombrowicza 9b, Stolarzowice"),
  k("Górnik II Bobrowniki Śląskie", "Tarnowskie Góry", "GBŚ2", "Stadion KS Górnik Bobrowniki Śląskie", "Piotra Skargi 15, Tarnowskie Góry"),
];

// Klasa A – IV Liga Śląska, Podokręg Zabrze (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Zabrze/
export const SLA_A_ZABRZE: KlubDane[] = [
  k("Naprzód Żernica", "Żernica", "NŻ", "Boisko LKS Naprzód", "Górnicza 35, Żernica"),
  k("Wilki Wilcza", "Wilcza", "WW4", "Stadion LKS Wilki Wilcza", "Grzonki 13a, Wilcza"),
  k("Tęcza Wielowieś", "Wielowieś", "TW", "Stadion LKS Tęcza", "Główna 2a, Wielowieś"),
  k("KS 94 Rachowice", "Rachowice", "K9R", "Boisko w Rachowicach", "Wiejska 111, Rachowice"),
  k("Sokół Łany Wielkie", "Łany Wielkie", "SŁW", "Stadion Klubu Sportowego Sokół Łany Wielkie", "Łabędzka 39, Łany Wielkie"),
  k("Gwarek Zabrze", "Zabrze", "GZ", "Stadion SKS Gwarek", "Bytomska 100, Zabrze"),
  k("Gwarek II Ornontowice", "Ornontowice", "GO2", "Stadion GKS Gwarek", "Zwycięstwa 7b, Ornontowice"),
  k("Jedność 32 II Przyszowice", "Przyszowice", "J3P2", "Stadion LKS Jedność", "Karola Miarki 1, Przyszowice"),
  k("AP Team Gliwice", "Gliwice", "ATG", "Stadion KS Koksownik", "Macieja Rataja 27, Zabrze"),
  k("Ruch Kozłów", "Kozłów", "RK2", "Stadion Kozłów", "Młyńska, Kozłów"),
  k("MKS Zaborze", "Zabrze", "MZ", "MKS Zaborze Zabrze", "Jerzego Wyciska 5a, Zabrze"),
  k("Młodość Rudno", "Rudno", "MR", "Boisko LKS Młodość", "Gliwicka 20, Rudno"),
  k("Ślązak Bycina", "Bycina", "ŚB", "Boisko w Bycinie", "Bycina"),
  k("Sośnica II Gliwice", "Gliwice", "SG2", "Stadion KS Sośnica Gliwice", "Dzionkarzy 54, Gliwice"),
  k("Burza II Borowa Wieś", "Mikołów", "BBW2", "Boisko KS Burza Borowa Wieś", "Piaskowa 56, Mikołów"),
  k("Orzeł Stanica", "Stanica", "OS", "Stadion LKS Orzeł", "Sportowa 1, Stanica"),
];

// Klasa A – IV Liga Śląska, Podokręg Częstochowa, grupa I (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Czestochowa_I/
export const SLA_A_CZESTOCHOWA1: KlubDane[] = [
  k("Pogoń Kamyk", "Kamyk", "PK3", "Stadion LKS Pogoń", "Szkolna 3, Kamyk"),
  k("Liswarta Popów", "Popów", "LP2", "Stadion Liswarta Popów", "Szkolna 8, Popów"),
  k("Płomień Czarny Las", "Czarny Las", "PCL", "Boisko LKS Płomień Czarny Las", "Szkolna, Czarny Las"),
  k("Grom Cykarzew", "Cykarzew", "GC", "Boisko LKS Grom Cykarzew", "Rumiankowa 107/109, Cykarzew Północny"),
  k("Metal Rzeki Wielkie", "Rzeki Wielkie", "MRW", "K.S. Metal Rzeki Wielkie", "Główna 21, Rzeki Wielkie"),
  k("Ajaks Częstochowa", "Częstochowa", "AC", "Stadion Ajaks Częstochowa", "Starzyńskiego 10, Częstochowa"),
  k("Alkas Aleksandria", "Aleksandria", "AA", "Boisko sportowe w Aleksandrii", "Gościnna, Aleksandria Pierwsza"),
  k("Olimpia Truskolasy", "Truskolasy", "OT2", "Boisko KS Olimpia", "Sportowa 2, Truskolasy"),
  k("Naprzód Ostrowy", "Ostrowy nad Okszą", "NO", "Stadion LKS Naprzód Ostrowy", "Sportowa 33, Ostrowy nad Okszą"),
  k("Kmicic Kruszyna", "Kruszyna", "KK", "Boisko sportowe ULKS \"Kmicic\" Kruszyna", "Jana Sobieskiego, Kruszyna"),
  k("Junior Szarlejka", "Szarlejka", "JS", "Boisko \"Junior Szarlejka\"", "Szkolna 1, Kalej"),
  k("Oksza Łobodno", "Łobodno", "OŁ2", "Boisko LKS Oksza", "Parkowa, Łobodno"),
  k("Błękitni Libidza", "Libidza", "BL", "Boisko LKS Błękitni Libidza", "Pokrzyńskiego 3, Libidza"),
  k("Sokół Wręczyca Wielka", "Wręczyca Wielka", "SWW", "Boisko LKS Sokół", "Sportowa 2, Wręczyca Wielka"),
];

// Klasa A – IV Liga Śląska, Podokręg Częstochowa, grupa II (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Czestochowa_II/
export const SLA_A_CZESTOCHOWA2: KlubDane[] = [
  k("Jura Niegowa", "Niegowa", "JN", "Stadion LKS Jura Niegowa", "22 Lipca, Niegowa"),
  k("Czarni Starcza", "Starcza", "CS", "Boisko GKS Czarni", "Sportowa 7, Starcza"),
  k("Sparta Szczekociny", "Szczekociny", "SS3", "Stadion Miejski", "Spacerowa 7, Szczekociny"),
  k("Warta Mstów", "Mstów", "WM", "Boisko LKS Warta", "Sportowa, Mstów"),
  k("Piast Przyrów", "Przyrów", "PP", "Boisko K.S. Piast Przyrów", "Cmentarna, Przyrów"),
  k("Biała Gwiazda Krasice", "Krasice", "BGK", "Stadion Białej Gwiazdy Krasice", "Strażacka 7, Krasice"),
  k("Zieloni II Żarki", "Żarki", "ZŻ2", "Stadion LKS Zieloni", "Steinkellera 3, Żarki"),
  k("Start Soborzyce", "Soborzyce", "SS4", "Boisko sportowe w Soborzycach", "Strażacka 6, Soborzyce"),
  k("Grom Poczesna", "Poczesna", "GP2", "Boisko do piłki nożnej Poczesna", "Szkolna, Poczesna"),
  k("Olimpia Huta Stara", "Huta Stara", "OHS", "Boisko w Hucie Starej", "Północna, Huta Stara"),
  k("Dąbrowianka Dąbrowa Zielona", "Dąbrowa Zielona", "DDZ", "Boisko sportowe w Dąbrowie Zielonej", "Plac Kościuszki 14, Dąbrowa Zielona"),
  k("Sokół Olsztyn", "Olsztyn", "SO2", "Boisko KS Sokół Olsztyn", "Zielona 66, Olsztyn"),
  k("Pilica II Koniecpol", "Koniecpol", "PK4", "Stadion Miejski", "Chrząstowska 55, Koniecpol"),
  k("Skalniak Kroczyce", "Kroczyce", "SK", "Stadion LKS Kroczyce", "Partyzantów 17, Kroczyce"),
];

// Klasa A – IV Liga Śląska, Podokręg Lubliniec (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Lubliniec/
export const SLA_A_LUBLINIEC: KlubDane[] = [
  k("Mechanik Kochcice", "Kochcice", "MK", "Stadion LKS Mechanik", "Parkowa 45, Kochcice"),
  k("Orzeł Babienica/Psary", "Psary", "OBP", "Boisko LKS Orzeł", "Szkolna 32, Psary"),
  k("Liswarta Lisów", "Lisów", "LL2", "LKS Liswarta Lisów im. Denisa Derżko", "Sportowa 15, Lisów"),
  k("Śląsk Koszęcin", "Koszęcin", "ŚK", "Boisko LKS Śląsk Koszęcin", "Leśna, Koszęcin"),
  k("Błękitni Herby", "Herby", "BH", "Boisko piłkarskie Herby", "Katowicka 3, Herby"),
  k("Płomień Przystajń", "Przystajń", "PP2", "Stadion Płomień Przystajń", "Bór 19, Przystajń"),
  k("Orzeł Pawonków", "Pawonków", "OP", "Orzeł Arena", "Aleksandra Zawadzkiego 66, Pawonków"),
  k("Sparta Tworóg", "Tworóg", "ST", "Boisko LKS Sparta Tworóg", "Tworóg"),
  k("Victoria Strzebiń", "Strzebiń", "VS", "Boisko w Strzebiniu", "Mickiewicza, Strzebiń"),
  k("Tajfun Harbułtowice", "Harbułtowice", "TH", "Tajfun Arena", "Harbułtowice 5"),
  k("LKS Sieraków Śląski", "Sieraków Śląski", "LSŚ2", "Boisko LKS Sieraków Śląski", "Aleja Parkowa 2, Sieraków Śląski"),
  k("MLKS Woźniki", "Woźniki", "MW", "Stadion MLKS Woźniki", "Florianek 4, Woźniki"),
  k("Unia Lisowice", "Lisowice", "UL", "Boisko KS Unia Lisowice", "Mickiewicza 20, Lisowice"),
  k("Rybak Ciasna", "Ciasna", "RC2", "Stadion ,,Rybak\" Ciasna", "Szkolna 1, Ciasna"),
];

// Klasa A – IV Liga Śląska, Podokręg Racibórz (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Raciborz/
export const SLA_A_RACIBORZ: KlubDane[] = [
  k("KS Pietraszyn", "Pietraszyn", "KP2", "Boisko KS Pietraszyn", "Trulleya 14, Pietraszyn"),
  k("Buk Rudy Wielkie", "Rudy", "BRW", "Boisko LKS Buk Rudy", "Brzozowa, Rudy"),
  k("Naprzód Syrynia", "Syrynia", "NS", "Stadion Naprzód 32 Syrynia", "Bukowska 82, Syrynia"),
  k("LKS Gamów", "Gamów", "LG", "Boisko LKS Gamów", "Długa 2, Gamów"),
  k("LKS Raszczyce", "Raszczyce", "LR", "Boisko LKS Raszczyce", "Szkolna 2b, Raszczyce"),
  k("LKS Grzegorzowice", "Grzegorzowice", "LG2", "Boisko LKS Grzegorzowice", "Grzegorzowice"),
  k("Studzienna Racibórz", "Racibórz", "SR", "Boisko LKS Studzienna", "Urbana 5a, Racibórz"),
  k("LKS Owsiszcze", "Owsiszcze", "LO", "Boisko sportowe LKS Owsiszcze", "Sportowa 2, Owsiszcze"),
  k("LKS Lyski", "Lyski", "LL3", "Boisko sportowe LKS Lyski", "Sportowa 4, Lyski"),
  k("LKS II Tworków", "Tworków", "LT2", "Boisko LKS Tworków", "Główna 70a, Tworków"),
  k("Start Pietrowice Wielkie", "Pietrowice Wielkie", "SPW", "Boisko LKS Start", "Krawiecka, Pietrowice Wielkie"),
  k("Czarni Nowa Wieś", "Nowa Wieś", "CNW", "Boisko LKS Czarni", "Sportowa, Nowa Wieś"),
  k("Zameczek Czernica", "Czernica", "ZC", "Boisko LKS Zameczek", "Biskupa 2a, Czernica"),
  k("Rozwój Bełsznica", "Bełsznica", "RB3", "Boisko LKS \"Rozwój\" Bełsznica", "Wałowa, Bełsznica"),
  k("Wypoczynek Buków", "Buków", "WB", "Stadion Sportowy LKS Wypoczynek Buków", "Krzyżanowicka 1a, Buków"),
  k("Naprzód 37 Krzyżkowice", "Pszów", "N3K", "Boisko LKS Naprzód 37 Krzyżkowice", "Oskara Kolberga 27, Pszów"),
];

// Klasa A – IV Liga Śląska, Podokręg Rybnik, grupa I (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Rybnik_I/
export const SLA_A_RYBNIK1: KlubDane[] = [
  k("MKS Czerwionka", "Czerwionka-Leszczyny", "MC2", "Stadion Miejskiego Ośrodka Sportu i Rekreacji w Czerwionce-Leszczynach", "Wolności 2a, Czerwionka-Leszczyny"),
  k("Naprzód Rydułtowy", "Rydułtowy", "NR", "Stadion Miejski", "gen. Józefa Bema 126c, Rydułtowy"),
  k("Górnik Boguszowice", "Rybnik", "GB2", "Stadion Górnika Boguszowice", "Stanisława Małachowskiego 128, Rybnik"),
  k("Płomień Czuchów", "Czerwionka-Leszczyny", "PC", "Boisko Płomień Czuchów", "Kopalniana 36, Czerwionka-Leszczyny"),
  k("KS Szczerbice", "Szczerbice", "KS", "Boisko piłkarskie KS Szczerbice", "Szkolna 6, Szczerbice"),
  k("KP Kamień", "Rybnik", "KK2", "Miejski Ośrodek Sportu i Rekreacji", "Hotelowa 12, Rybnik"),
  k("Jedność Jejkowice", "Jejkowice", "JJ", "Stadion LKS Jedność", "Poprzeczna 3a, Jejkowice"),
  k("TKKF Jedność Grabownia", "Rybnik", "TJG", "TKKF Jedność Grabownia Golejów", "Skowronków, Rybnik"),
  k("Rymer Rybnik", "Rybnik", "RR3", "Stadion KS Rymer", "Górnośląska 46, Rybnik"),
  k("Płomień Ochojec", "Rybnik", "PO3", "Boisko MOSIR Rybnik", "Cystersów 34, Rybnik"),
  k("Dąb II Gaszowice", "Gaszowice", "DG2", "Stadion Gminny", "Sportowa, Piece"),
  k("MKS 32 Radziejów", "Rybnik", "M3R", "Boisko MKS 32 Radziejów", "Szyb Marcin, Rybnik"),
];

// Klasa A – IV Liga Śląska, Podokręg Rybnik, grupa II (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Rybnik_II/
export const SLA_A_RYBNIK2: KlubDane[] = [
  k("Polonia Marklowice", "Marklowice", "PM2", "Stadion OSIR Marklowice", "Astrów 4a, Marklowice"),
  k("KS 27 Gołkowice", "Gołkowice", "K2G", "Stadion KS 27 Gołkowice", "Wyzwolenia 22, Gołkowice"),
  k("Polonia Łaziska Rybnickie", "Łaziska", "PŁR", "Stadion LKS Polonia Łaziska", "Skotnicka 25, Łaziska"),
  k("Olza Godów", "Godów", "OG", "Stadion LKS Olza Godów", "1 Maja 49, Godów"),
  k("LKS Baranowice", "Żory", "LB2", "Boisko KS Baranowice-Żory", "Lipowa 9, Żory"),
  k("Płomień Połomia", "Połomia", "PP3", "Boisko KS Płomień", "Centralna 83a, Połomia"),
  k("Gwiazda Skrzyszów", "Skrzyszów", "GS2", "Boisko LKS Gwiazda", "1 Maja 179a, Skrzyszów"),
  k("Orzeł Jankowice", "Jankowice", "OJ", "Boisko LKS Orzeł Jankowice", "Sportowa 2/2, Jankowice Rybnickie"),
  k("Iskra Rowień", "Rowień", "IR2", "Boisko SKF Rowień", "Rybnicka 249, Rowień"),
  k("Granica Ruptawa", "Jastrzębie-Zdrój", "GR2", "Boisko LKS Granica Ruptawa", "Libowiec 6c, Jastrzębie-Zdrój"),
  k("Borowik Szczejkowice", "Szczejkowice", "BS2", "LKS \"Borowik\" Szczejkowice", "Gliwicka 44, Szczejkowice"),
  k("Wicher Wilchwy", "Wodzisław Śląski", "WW5", "Stadion Wichru Wilchwy", "Jastrzębska 194, Wodzisław Śląski"),
];

// Klasa A – IV Liga Śląska, Podokręg Katowice (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Katowice/
export const SLA_A_KATOWICE: KlubDane[] = [
  k("MK Górnik Katowice", "Katowice", "MGK", "Boisko Piłkarskie - MOSiR Katowice", "Tadeusza Boya Żeleńskiego 96C, Katowice"),
  k("Grunwald Ruda Śląska", "Ruda Śląska", "GRŚ", "Stadion przy ul. Kłodnickiej", "Kłodnicka 54, Ruda Śląska"),
  k("Sparta II Katowice", "Katowice", "SK2", "Boisko Piłkarskie Rapid", "Stęślickiego 6, Katowice"),
  k("Slavia Ruda Śląska", "Ruda Śląska", "SRŚ", "Stadion KS Slavia", "Ernesta Pohla 1, Ruda Śląska"),
  k("Naprzód Lipiny", "Świętochłowice", "NL", "Stadion ŚKS Naprzód Lipiny", "Łagiewnicka 80, Świętochłowice"),
  k("Józefka Chorzów", "Chorzów", "JC", "Stadion MORiS Chorzów", "Pokoju 9, Chorzów"),
  k("Jastrząb II Bielszowice", "Ruda Śląska", "JB3", "Boisko piłkarskie", "Sportowców 22, Ruda Śląska"),
  k("Górnik Wesoła", "Mysłowice", "GW3", "Stadion KS Górnik Wesoła", "Sportowa 2, Wesoła"),
  k("Hetman 22 Katowice", "Katowice", "H2K", "Ośrodek Sportowy Hetman - MOSiR Katowice", "ks. Wiktora Siwka 6, Katowice"),
  k("Kamionka Mikołów", "Mikołów", "KM", "Boisko KS Kamionka Mikołów", "Dolina Jamny"),
  k("Strażak Mikołów", "Mikołów", "SM3", "Boisko LKS Strażak", "Gliwicka 156, Mikołów"),
  k("UKS Szopienice", "Katowice", "US2", "Ośrodek Sportowy Szopienice", "11 listopada 16, Katowice"),
];

// Klasa A – IV Liga Śląska, Podokręg Sosnowiec (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Sosnowiec/
export const SLA_A_SOSNOWIEC: KlubDane[] = [
  k("Niwka Sosnowiec", "Sosnowiec", "NS2", "Kompleks Sportowy MOSiR Sosnowiec (Stadion AKS Niwka)", "Orląt Lwowskich 70, Sosnowiec"),
  k("Akademia 2012 Jaworzno", "Jaworzno", "A2J", "Stadion Miejski", "Krakowska 8, Jaworzno"),
  k("Łazowianka Łazy", "Łazy", "ŁŁ2", "Stadion Miejski", "Wiejska 1, Łazy"),
  k("Iskra Psary", "Psary", "IP2", "Stadion Sportowy Iskra Psary", "Malinowicka 2a, Psary"),
  k("RKS Grodziec", "Będzin", "RG", "Stadion Miejski", "Kijowska 2, Będzin"),
  k("SKS Łagisza", "Będzin", "SŁ", "Boisko piłkarskie", "Parkowa 5A, Będzin"),
  k("Zagłębie Dąbrowa Górnicza", "Dąbrowa Górnicza", "ZDG", "Stadion CSiR", "Konopnickiej 29, Dąbrowa Górnicza"),
  k("CKS II Czeladź", "Czeladź", "CC3", "Stadion CKS Czeladź", "Sportowa 7, Czeladź"),
  k("KP Sarnów", "Sarnów", "KS2", "Boisko KP Sarnów", "Sarnów"),
  k("Jedność Strzyżowice", "Strzyżowice", "JS2", "Boisko do piłki nożnej Strzyżowice", "Podwale 26, Strzyżowice"),
  k("Źródło Kromołów", "Zawiercie", "ŹK", "Boisko LKS Źródło Kromołów", "Browar 7, Zawiercie"),
  k("UKS Sławków", "Sławków", "US3", "Stadion UKS Sławków", "Młyńska 14a, Sławków"),
  k("Górnik II Wojkowice", "Wojkowice", "GW4", "Stadion Miejski", "Kusocińskiego 1, Wojkowice"),
  k("Zew Sosnowiec", "Sosnowiec", "ZS2", "Boisko Klubu Sportowego ZEW Sosnowiec", "Konstantego Ildefonsa Gałczyńskiego 9, Sosnowiec"),
];

// Klasa A – IV Liga Śląska, Podokręg Bielsko-Biała (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Bielsko-Biala/
export const SLA_A_BIELSKOBIALA: KlubDane[] = [
  k("Rekord III Bielsko-Biała", "Bielsko-Biała", "RBB2", "Centrum Sportu REKORD", "Startowa 13, Bielsko-Biała"),
  k("Żar Międzybrodzie Bialskie", "Międzybrodzie Bialskie", "ŻMB", "Boisko LKS Żar Międzybrodzie Bialskie", "Sportowa 19, Międzybrodzie Bialskie"),
  k("Soła Kobiernice", "Kobiernice", "SK3", "Boisko KS Soła", "Sportowa 4, Kobiernice"),
  k("Sokół Zabrzeg", "Zabrzeg", "SZ2", "Stadion LKS Sokół", "Stadionowa 30, Zabrzeg"),
  k("KS Bystra (k. Bielska-Białej)", "Bystra", "KBBB", "Stadion GOSiR", "Samotna 12, Wilkowice"),
  k("Zapora Wapienica", "Bielsko-Biała", "ZW", "Boisko LKS Zapora", "Jaworzańska 116, Bielsko-Biała"),
  k("GLKS II Wilkowice", "Wilkowice", "GW5", "Stadion GOSiR", "Samotna 12, Wilkowice"),
  k("Zapora Porąbka", "Porąbka", "ZP", "Ludowy Klub Sportowy ZAPORA Porąbka", "Stadionowa 5, Porąbka"),
  k("Pionier Pisarzowice", "Pisarzowice", "PP4", "Boisko LKS Pionier Pisarzowice", "Sportowa 1, Pisarzowice"),
  k("LKS Ligota", "Ligota", "LL4", "Boisko LKS Ligota", "Wapienicka, Ligota"),
  k("Drzewiarz Jasienica", "Jasienica", "DJ", "Stadion LKS Drzewiarz", "Orzechowa 139, Jasienica"),
  k("Orzeł Kozy", "Kozy", "OK", "Stadion LKS \"Orzeł\" w Kozach", "Przecznia 3, Kozy"),
  k("LKS II Czaniec", "Czaniec", "LC2", "Stadion LKS Czaniec", "Zagłębocze 9, Czaniec"),
  k("Zamek Grodziec Śląski", "Grodziec Śląski", "ZGŚ", "Boisko Zamek Grodziec Śląski", "Grodziec 9"),
];

// Klasa A – IV Liga Śląska, Podokręg Tychy (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Tychy/
export const SLA_A_TYCHY: KlubDane[] = [
  k("Unia Bieruń Stary", "Bieruń", "UBS", "Stadion KS Unia Bieruń Stary", "os. Chemików 40, Bieruń"),
  k("Polonia Międzyrzecze", "Międzyrzecze", "PM3", "Boisko KS Polonia", "Gromadzka 56, Międzyrzecze"),
  k("APN SMS Tychy", "Tychy", "AST", "Zespół Boisk Piłkarskich im. Alfreda Potrawy", "Generała Andersa 22, Tychy"),
  k("Stal Chełm Śląski", "Chełm Śląski", "SCŚ", "Stadion TS Stal", "Techników 4b, Chełm Śląski"),
  k("Siódemka Tychy", "Tychy", "ST2", "Stadion Miejski - boisko boczne", "Edukacji 7, Tychy"),
  k("Znicz Jankowice", "Jankowice", "ZJ", "Boisko LKS Znicz", "Żubrów 36A, Jankowice"),
  k("LKS Gardawice", "Orzesze", "LG3", "Boisko LKS Gardawice", "Katowicka 112, Orzesze"),
  k("Krupiński Suszec", "Suszec", "KS3", "Stadion w Suszcu", "Piaskowa 33, Suszec"),
  k("Sokół Wola", "Wola", "SW", "Stadion LKS Sokół Wola", "Pszczyńska 7, Wola"),
  k("LKS Frydek", "Frydek", "LF", "Boisko LKS Frydek", "Sportowa 2, Frydek"),
  k("LKS Rudołtowice-Ćwiklice", "Rudołtowice-Ćwiklice", "LRĆ", "Stadion LKS Rudołtowice-Ćwiklice", "Wolności, Rudołtowice"),
  k("Czułowianka Tychy", "Tychy", "CT", "Boisko UKS Czułowianka", "Katowicka 241, Tychy"),
  k("Niepokorni Orzesze", "Orzesze", "NO2", "Stadion Miejski", "Bukowina, Orzesze"),
  k("LKS Studzienice", "Studzienice", "LS", "Boisko LKS Studzienice", "Bażantów 40, Studzienice"),
];

// Klasa A – IV Liga Śląska, Podokręg Skoczów (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Skoczow/
export const SLA_A_SKOCZOW: KlubDane[] = [
  k("LKS Kończyce Małe", "Kończyce Małe", "LKM", "Boisko piłkarskie Kończyce Małe", "Jagiellońska 33, Kończyce Małe"),
  k("LKS 99 Pruchna", "Pruchna", "L9P", "Boisko w Pruchnej", "Główna 60, Pruchna"),
  k("Błękitni Pierściec", "Pierściec", "BP2", "Boisko LKS Błękitni", "Księdza Henryka Sobeckiego 8, Pierściec"),
  k("Beskid Brenna", "Brenna", "BB", "Boisko LKS Beskid Brenna", "Wyzwolenia 44, Brenna"),
  k("CKS Piast Cieszyn", "Cieszyn", "CPC", "Stadion Miejski", "Jana Łyska 21, Cieszyn"),
  k("Błyskawica Kończyce Wielkie", "Kończyce Wielkie", "BKW", "Klub Sportowy LKS Błyskawica", "Kościelna 11, Kończyce Wielkie"),
  k("Iskra Iskrzyczyn", "Iskrzyczyn", "II", "Boisko LKS Iskra", "Mirów 1, Iskrzyczyn"),
  k("Spójnia Zebrzydowice", "Zebrzydowice", "SZ3", "Stadion KKS Spójni Zebrzydowice", "Wojska Polskiego 1a, Zebrzydowice"),
  k("LKS Goleszów", "Goleszów", "LG4", "Stadion LKS Goleszów", "Sportowa 2, Goleszów"),
  k("KS Nierodzim", "Ustroń", "KN", "Boisko KS \"NIERODZIM\"", "Józefa Kreta 2, Ustroń"),
  k("Olza Pogwizdów", "Pogwizdów", "OP2", "Boisko Piłkarskie Olza", "Katowicka 34a, Pogwizdów"),
  k("Strażak Pielgrzymowice", "Pielgrzymowice", "SP", "Boisko w Pielgrzymowicach", "Pielgrzymowice"),
  k("Zryw Bąków", "Bąków", "ZB", "Boisko LKS Zryw Bąków", "Żniwna 10, Bąków"),
  k("LKS II Pogórze", "Pogórze", "LP3", "Stadion LKS Pogórze", "Krosowa 89, Pogórze"),
];

// Klasa A – IV Liga Śląska, Podokręg Żywiec (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_A/Zywiec/
export const SLA_A_ZYWIEC: KlubDane[] = [
  k("Koszarawa Żywiec", "Żywiec", "KŻ", "Stadion TS Koszarawa", "Aleja Wolności 4, Żywiec"),
  k("Góral 1956 Żywiec", "Żywiec", "G1Ż", "Stadion T.S. Czarni-Góral", "Kazimierza Tetmajera 50, Żywiec"),
  k("Magura Bystra", "Bystra", "MB", "Boisko LKS Magura", "Bystra 282"),
  k("Świt Cięcina", "Cięcina", "ŚC", "Boisko LKS Świt", "Jana Pawła II, Cięcina"),
  k("Stal-Śrubiarnia II Żywiec", "Żywiec", "SŚŻ2", "Boisko TS Stal Śrubiarnia", "Matejki 5, Żywiec"),
  k("LKS Sopotnia", "Sopotnia Mała", "LS2", "Boisko LKS Sopotnia 1994", "Sopotnia Mała"),
  k("Skałka Żabnica", "Żabnica", "SŻ2", "Boisko sportowe w Żabnicy", "Śmiecha 334, Żabnica"),
  k("Skrzyczne Lipowa", "Lipowa", "SL4", "Boisko Skrzyczne Lipowa", "Dworska, Lipowa"),
  k("Soła Rajcza", "Rajcza", "SR2", "Stadion w Rajczy", "Polna 9a, Rajcza"),
  k("Beskid Gilowice", "Gilowice", "BG", "Boisko piłkarskie Gilowice", "Tartaczna 6, Gilowice"),
  k("GKS II Radziechowy-Wieprz", "Radziechowy-Wieprz", "GRW2", "Stadion GKS Radziechowy-Wieprz", "Radziechowy 940"),
  k("Magórka Czernichów", "Czernichów", "MC3", "Boisko LKS Magórka", "Spacerowa 7, Czernichów"),
  k("Grapa Trzebinia", "Trzebinia", "GT", "Boisko piłkarskie w Świnnej", "Malownicza 37, Świnna"),
];

// Klasa B – V Liga Śląska, Podokręg Bytom (15) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Bytom/
export const SLA_B_BYTOM: KlubDane[] = [
  k("LKS Żyglin", "Miasteczko Śląskie", "LŻ", "Boisko LKS Żyglin", "Studzienna 12, Miasteczko Śląskie"),
  k("Orzeł Bobrowniki", "Bobrowniki", "OB2", "Stadion K.S. Orzeł Bobrowniki", "Polna 37, Bobrowniki"),
  k("Tęcza Zendek", "Zendek", "TZ", "Boisko LKS Tęcza", "Jasionek 7a, Zendek"),
  k("Rozbark II Bytom", "Bytom", "RB4", "Stadion GKS Rozbark", "Juliana Tuwima 43, Bytom"),
  k("Rodło Górniki", "Górniki", "RG2", "Boisko LZS Rodło", "Sportowa 6, Górniki"),
  k("Unia Świerklaniec", "Świerklaniec", "UŚ", "Boisko sportowe w Świerklańcu", "Oświęcimska 7, Świerklaniec"),
  k("Orzeł Biały II Piekary Śląskie", "Piekary Śląskie", "OBPŚ2", "Boisko KS Orzeł Biały", "Zofii Nałkowskiej 20, Piekary Śląskie"),
  k("Nadzieja Bytom", "Bytom", "NB3", "Nadzieja Bytom stadion", "Worpie 18"),
  k("Czarni II Kozłowa Góra", "Kozłowa Góra", "CKG2", "Boisko DKS Czarni", "Pokoju 1, Kozłowa Góra"),
  k("Naprzód Wieszowa", "Wieszowa", "NW", "Boisko piłkarskie LKS Naprzód Wieszowa", "Powstańców 21, Wieszowa"),
  k("Unia II Strzybnica", "Tarnowskie Góry", "US4", "Boisko UKS Unia", "Armii Krajowej 24, Tarnowskie Góry"),
  k("Iskra Połomia", "Połomia", "IP3", "Boisko sportowe Iskra Połomia", "Słoneczna 1, Połomia"),
  k("Silesia II Miechowice", "Bytom", "SM4", "Stadion KS Silesia Miechowice", "Dzierżonia 21, Bytom"),
  k("Zgoda Repty Śląskie", "Repty Śląskie", "ZRŚ", "Boisko LKS Zgoda", "Stanisława Staszica 162, Repty Śląskie"),
  k("Orzeł Koty", "Koty", "OK2", "Stadion Sportowy LKS Orzeł Koty", "Leśna 9, Koty"),
];

// Klasa B – V Liga Śląska, Podokręg Zabrze (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Zabrze/
export const SLA_B_ZABRZE: KlubDane[] = [
  k("LKS Bujaków", "Bujaków", "LB3", "Boisko LKS 45 Bujaków", "Szkolna 3a, Bujaków"),
  k("Czarni Pyskowice", "Pyskowice", "CP", "Stadion MOKiS", "Sikorskiego 79, Pyskowice"),
  k("Drama Kamieniec", "Kamieniec", "DK", "KS Drama Kamieniec", "Gliwicka 3, Kamieniec"),
  k("Orzeł Paczyna", "Paczyna", "OP3", "LKS Orzeł Paczyna", "Wiejska, Paczyna"),
  k("KS Zabrze-Grzybowice", "Zabrze", "KZG", "Grzybowicki Klub Sportowy Zabrze", "Spółdzielcza 12a, Zabrze"),
  k("MKS Zabrze-Kończyce", "Zabrze", "MZK", "Boisko MOSiR", "Dorotki 1, Zabrze"),
  k("Naprzód Świbie", "Świbie", "NŚ", "LKS Naprzód Świbie", "Sportowa, Świbie"),
  k("Naprzód Łubie", "Łubie", "NŁ", "LKS Naprzód Łubie", "Łubie"),
  k("Gwiazda Chudów", "Chudów", "GC2", "Boisko LKS Gwiazda", "Zabrska 18, Chudów"),
  k("Amator Rudziniec", "Rudziniec", "AR", "LKS Amator Rudziniec", "Opolska 8, Rudziniec"),
  k("Quo Vadis Makoszowy", "Zabrze", "QVM", "Stadion Quo Vadis Makoszowy", "Daleka 2, Zabrze"),
  k("Tempo II Paniówki", "Paniówki", "TP3", "Boisko LKS Tempo", "Dworska 31, Paniówki"),
  k("Zamkowiec Toszek", "Toszek", "ZT2", "KS Zamkowiec Toszek", "Karola Miarki 12, Toszek"),
  k("Pogoń Ziemięcice", "Ziemięcice", "PZ", "LKS Pogoń Ziemięcice", "Mikulczycka, Ziemięcice"),
  k("Olimpia Pławniowice", "Pławniowice", "OP4", "Stadion LKS Olimpia Pławniowice", "Gliwicka 41, Pławniowice"),
  k("Leśnik Łącza", "Łącza", "LŁ", "Boisko LKS Leśnik Łącza", "Szkolna, Łącza"),
];

// Klasa B – V Liga Śląska, Podokręg Częstochowa, grupa I (8) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Czestochowa_I/
export const SLA_B_CZESTOCHOWA1: KlubDane[] = [
  k("Stradom II Częstochowa", "Częstochowa", "SC2", "Stadion K.S. \"Stradom\" Częstochowa", "Sabinowska 11/23, Częstochowa"),
  k("Grom Miedźno", "Miedźno", "GM", "Klub Sportowy GROM w Miedźnie", "Szkolna 7, Miedźno"),
  k("Huragan Jezioro", "Jezioro", "HJ", "Boisko piłkarskie - Huragan Jezioro", "Węglowice Jezioro 136"),
  k("Unia II Rędziny", "Rędziny", "UR3", "Stadion GKS Unia Rędziny", "Częstochowska 1b, Rudniki"),
  k("Sparta Nowa Wieś", "Nowa Wieś", "SNW", "Boisko LKS Sparta Nowa Wieś", "Lipowa 52, Nowa Wieś"),
  k("Lotnik II Kościelec", "Kościelec", "LK5", "Boisko LKS Lotnik", "Wolności 98, Kościelec"),
  k("Maraton Waleńczów", "Waleńczów", "MW2", "Boisko sportowe Maratonu Waleńczów", "Szkolna 19, Waleńczów"),
  k("Piast Lubojna", "Lubojna", "PL", "Ludowy Klub Sportowy \"Piast\" w Lubojnie", "Strażacka 32, Lubojna"),
];

// Klasa B – V Liga Śląska, Podokręg Częstochowa, grupa II (10) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Czestochowa_II/
export const SLA_B_CZESTOCHOWA2: KlubDane[] = [
  k("Warta Pławno", "Pławno", "WP2", "Boisko Ludowego Klubu Sportowego Warta Pławno", "Kościelna, Pławno"),
  k("Polonia-Unia Widzów", "Widzów", "PUW", "Stadion ULKS \"Polonia-Unia\" Widzów", "Sportowa, Widzów"),
  k("KS Kotowice", "Kotowice", "KK3", "Boisko KS Kotowice", "Strażacka 1, Kotowice"),
  k("Iskra Mokrzesz", "Mokrzesz", "IM", "Stadion KS Iskra Mokrzesz", "Kościelna 22, Mokrzesz"),
  k("Orkan Rzerzęczyce", "Rzerzęczyce", "OR", "Boisko LKS Orkan Rzerzęczyce", "Skrzydlowska / Sportowa 96, Rzerzęczyce"),
  k("GKS Koziegłowy", "Koziegłowy", "GK3", "Gminny Ośrodek Sportu i Rekreacji", "Lipowa 8, Gniazdów"),
  k("Orły Kusięta", "Kusięta", "OK3", "Boisko sportowe w Kusiętach", "Kusięta 208"),
  k("Orkan 1936 Rzerzęczyce", "Rzerzęczyce", "O1R", "Boisko LKS Orkan Rzerzęczyce", "Skrzydlowska / Sportowa 96, Rzerzęczyce"),
  k("Sparta II Szczekociny", "Szczekociny", "SS5", "Stadion Miejski", "Spacerowa 7, Szczekociny"),
  k("KS Złoty Potok", "Złoty Potok", "KZP", "Stadion GLKS Złoty Potok", "Osiedle Aleja Klonów 3, Złoty Potok"),
];

// Klasa B – V Liga Śląska, Podokręg Lubliniec (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Lubliniec/
export const SLA_B_LUBLINIEC: KlubDane[] = [
  k("Sparta II Lubliniec", "Lubliniec", "SL5", "Stadion Miejski", "74 Górnośląskiego Pułku Piechoty, Lubliniec"),
  k("Płomień Łagiewniki Wielkie", "Łagiewniki Wielkie", "PŁW", "Boisko w Łagiewnikach Wielkich", "Nowa, Łagiewniki Wielkie"),
  k("Unia II Kalety", "Kalety", "UK3", "Stadion KS Unia", "Fabryczna 35, Kalety"),
  k("Zieloni Zborowskie", "Zborowskie", "ZZ", "Stadion Klubu Sportowego Zieloni", "Dolna 2, Zborowskie"),
  k("Rozwój Olszyna", "Olszyna", "RO", "Boisko LKS \"Rozwój\" Olszyna", "Jałowcowa 34A, Olszyna"),
  k("Ruch Kochanowice", "Kochanowice", "RK3", "Boisko piłkarskie LKS Ruch Kochanowice", "Słoneczna 11, Kochanowice"),
  k("Promień II Glinica", "Glinica", "PG3", "Stadion LKS Promień Glinica", "Brzezinkowska 8, Glinica"),
  k("Unia Lubecko", "Lubecko", "UL2", "Boisko piłkarskie LKS Ruch Kochanowice", "Słoneczna 11, Kochanowice"),
  k("Sparta II Tworóg", "Tworóg", "ST3", "Boisko LKS Sparta Tworóg", "Tworóg"),
  k("LKS Żwirex Hadra", "Hadra", "LŻH", "Boisko wielofunkcyjne", "Szkolna, Hadra"),
  k("LKS Wierzbie", "Wierzbie", "LW", "Estadio Wierzba", "Św. Anny, Wierzbie"),
  k("Pokój Sadów", "Sadów", "PS2", "Boisko sportowe Sadów", "Tylna 4G, Sadów"),
  k("Dragon Rusinowice", "Rusinowice", "DR", "Dragon Arena", "Piaskowa 16A, Rusinowice"),
];

// Klasa B – V Liga Śląska, Podokręg Racibórz (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Raciborz/
export const SLA_B_RACIBORZ: KlubDane[] = [
  k("LKS 07 Markowice", "Markowice", "L0M", "Boisko LKS 07 Markowice", "Bolesława Chrobrego, Markowice"),
  k("LKS Pawłów", "Pawłów", "LP4", "Stadion KS Rafako", "Łąkowa 33, Racibórz"),
  k("LKS Zwonowice", "Zwonowice", "LZ", "Boisko LKS Zwonowice", "Gaszowicka 13, Zwonowice"),
  k("Zgoda Zawada Książęca", "Zawada Książęca", "ZZK", "LKS \"ZGODA\" Zawada Książęca", "Olimpijska 1, Zawada Książęca"),
  k("Górnik Pszów", "Pszów", "GP3", "Stadion Sportowy KS Górnik Pszów", "Romualda Traugutta 54, Pszów"),
  k("LKS Ruda Kozielska", "Ruda Kozielska", "LRK", "Stadion LKS Ruda Kozielska", "Sportowa 9, Ruda Kozielska"),
  k("Ocice Racibórz", "Racibórz", "OR2", "Stadion Sportowy Racibórz", "Juliana Tuwima 1, Racibórz"),
  k("Unia II Racibórz", "Racibórz", "UR4", "Stadion Unii Racibórz", "Srebrna 12, Racibórz"),
  k("Przyszłość II Rogów", "Rogów", "PR2", "Stadion Sportowy KS Przyszłość Rogów", "Sportowa 1, Rogów"),
  k("LKS Wojnowice", "Wojnowice", "LW2", "Stadion Sportowy", "Kolejowa 25, Wojnowice"),
  k("KS Stal Kuźnia Raciborska", "Kuźnia Raciborska", "KSKR", "Stadion w Kuźni Raciborskiej", "Kozielska 30, Kuźnia Raciborska"),
  k("Naprzód Zawada", "Wodzisław Śląski", "NZ", "Arena Zawada", "Młodzieżowa 273f, Wodzisław Śląski"),
  k("KS Kornowac", "Kornowac", "KK4", "KS Kornowac/UKS Błyskawica Kornowac", "Rekreacyjna DW935, Kornowac"),
  k("LKS Zabełków", "Zabełków", "LZ2", "Boisko LKS Zabełków", "Raciborska 95, Chałupki"),
  k("Płomień Kobyla", "Kobyla", "PK5", "Boisko sportowe LKS Płomień Kobyla", "Spacerowa 1, Kobyla"),
  k("LKS Cyprzanów", "Cyprzanów", "LC3", "Stadion LKS Cyprzanów", "Młyńska 26, Cyprzanów"),
];

// Klasa B – V Liga Śląska, Podokręg Rybnik, grupa I (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Rybnik_I/
export const SLA_B_RYBNIK1: KlubDane[] = [
  k("Sygnały Gotartowice", "Rybnik", "SG3", "Stadion KS Sygnały Gotartowice", "Sygnały 62, Rybnik"),
  k("TKKF Zuch Orzepowice", "Rybnik", "TZO", "TKKF Zuch Orzepowice (boisko Zuch Orzepowice)", "Łączna 55, Rybnik"),
  k("Inter II Krostoszowice", "Krostoszowice", "IK", "Boisko Sportowe Interu Krostoszowice", "Szybowa 20, Krostoszowice"),
  k("Rymer II Rybnik", "Rybnik", "RR4", "Stadion KS Rymer", "Górnośląska 46, Rybnik"),
  k("Pierwszy Chwałowice", "Rybnik", "PC2", "Boisko GKS Pierwszy", "1 Maja 104, Rybnik"),
  k("Górnik II Radlin", "Radlin", "GR3", "Stadion MOSiR", "Mariacka 186, Radlin"),
  k("Naprzód II Rydułtowy", "Rydułtowy", "NR2", "Stadion Miejski", "gen. Józefa Bema 126c, Rydułtowy"),
  k("KS Wielopole", "Rybnik", "KW", "Boisko piłkarskie ,,OSP Wielopole\"", "Podleśna 21B, Rybnik"),
  k("Polonia Niewiadom", "Rybnik", "PN", "Boisko Sportowe", "Sportowa 88, Rybnik"),
  k("Dąb Dębieńsko", "Czerwionka-Leszczyny", "DD", "Boisko LKS Dąb Dębieńsko", "Adama Asnyka 44, Czerwionka-Leszczyny"),
  k("KS 1947 Wielopole", "Rybnik", "K1W", "Boisko piłkarskie ,,OSP Wielopole\"", "Podleśna 21B, Rybnik"),
  k("Płomień II Ochojec", "Rybnik", "PO4", "Boisko MOSIR Rybnik", "Cystersów 34, Rybnik"),
  k("Unia Książenice", "Książenice", "UK4", "Boisko LKS Unia", "Słoneczna, Książenice"),
  k("LKS Górki Śląskie", "Górki Śląskie", "LGŚ", "Stadion Sportowy LKS Górki Śląskie", "Ofiar Oświęcimskich 2, Górki Śląskie"),
];

// Klasa B – V Liga Śląska, Podokręg Rybnik, grupa II (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Rybnik_II/
export const SLA_B_RYBNIK2: KlubDane[] = [
  k("GKS 62 Jastrzębie", "Jastrzębie-Zdrój", "G6J", "Stadion Miejski MOSiR", "Harcerska 14b, Jastrzębie-Zdrój"),
  k("Rapid Wodzisław Śląski", "Wodzisław Śląski", "RWŚ", "Powiatowy Młodzieżowy Ośrodek Sportu w Wodzisławiu Śląskim", "Pszowska 92A, Wodzisław Śląski"),
  k("WTS Odra Wodzisław Śląski", "Wodzisław Śląski", "WOWŚ", "Stadion Miejski", "Bogumińska 8, Wodzisław Śląski"),
  k("LKS Skrbeńsko", "Skrbeńsko", "LS3", "Boisko LKS Skrbeńsko", "Zielona 25, Skrbeńsko"),
  k("Żar Szeroka", "Jastrzębie-Zdrój", "ŻS", "Stadion Sportowy Żaru Szeroka", "Henryka Sławika 11, Jastrzębie-Zdrój"),
  k("LKS II Baranowice", "Żory", "LB4", "Boisko sportowe w Żorach", "osiedle Władysława Pawlikowskiego 40, Żory"),
  k("Polaris Żory", "Żory", "PŻ", "Boisko sportowe w Żorach", "osiedle Władysława Pawlikowskiego 40, Żory"),
  k("KS 25 Kokoszyce", "Kokoszyce", "K2K", "Boisko KS 25 Kokoszyce", "Parkowa 16, Kokoszyce"),
  k("KS 27 II Gołkowice", "Gołkowice", "K2G2", "Stadion KS 27 Gołkowice", "Wyzwolenia 22, Gołkowice"),
  k("Start II Mszana", "Mszana", "SM5", "Boisko w Mszanie", "Sportowa 4, Mszana"),
  k("KS Kleszczów", "Żory", "KK5", "Boisko PB Kleszczów", "Wodna, Żory"),
  k("Inter Krostoszowice", "Krostoszowice", "IK2", "Boisko Sportowe Interu Krostoszowice", "Szybowa 20, Krostoszowice"),
  k("Zryw Jastrzębie Bzie", "Jastrzębie-Zdrój", "ZJB", "Stadion LKS Zryw Bzie", "Spółdzielcza 1A, Jastrzębie-Zdrój"),
];

// Klasa B – V Liga Śląska, Podokręg Katowice (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Katowice/
export const SLA_B_KATOWICE: KlubDane[] = [
  k("Ruch III Chorzów", "Chorzów", "RC3", "Kompleks Boisk „Kresy”", "Wolności 139, Chorzów"),
  k("Siemianowiczanka II Siemianowice Śląskie", "Siemianowice Śląskie", "SSŚ2", "Stadion MOSiR Pszczelnik - boisko sztuczne", "Park Pszczelnik 3a, Siemianowice Śląskie"),
  k("Lechia Mysłowice", "Mysłowice", "LM", "Stadion KS 06 Lechia", "Powstańców 23, Mysłowice"),
  k("Naprzód II Lipiny", "Świętochłowice", "NL2", "Stadion ŚKS Naprzód Lipiny", "Łagiewnicka 80, Świętochłowice"),
  k("UKS Ruch Chorzów", "Chorzów", "URC", "Kompleks Boisk „Kresy”", "Wolności 139, Chorzów"),
  k("Pogoń II Imielin", "Imielin", "PI2", "Stadion Miejski", "Józefa Hallera 37a, Imielin"),
  k("1.FC Katowice", "Katowice", "1K", "Ośrodek Sportowy Szopienice", "11 listopada 16, Katowice"),
  k("APN Siemianowice Śląskie", "Siemianowice Śląskie", "ASŚ", "Stadion MOSiR Pszczelnik - boisko sztuczne", "Park Pszczelnik 3a, Siemianowice Śląskie"),
  k("Śląsk II Świętochłowice", "Świętochłowice", "ŚŚ2", "Stadion OSiR Skałka", "Bytomska 40, Świętochłowice"),
  k("Demon Świętochłowice", "Świętochłowice", "DŚ", "Stadion OSiR Skałka", "Bytomska 40, Świętochłowice"),
  k("Górnik 09 Mysłowice", "Mysłowice", "G0M", "Stadion KS Górnik", "Gwarków 13, Mysłowice"),
  k("Podlesianka II Katowice", "Katowice", "PK6", "Ośrodek Sportowy Kolejarz", "Alfreda 1, Katowice"),
];

// Klasa B – V Liga Śląska, Podokręg Sosnowiec (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Sosnowiec/
export const SLA_B_SOSNOWIEC: KlubDane[] = [
  k("Pionier Ujejsce", "Dąbrowa Górnicza", "PU", "Stadion UKS Pionier", "Mieszka I 2E, Dąbrowa Górnicza"),
  k("Górnik II Piaski", "Czeladź", "GP4", "Stadion KS Górnik Piaski", "Mickiewicza, Czeladź"),
  k("Zagłębie II Dąbrowa Górnicza", "Dąbrowa Górnicza", "ZDG2", "Stadion CSiR", "Konopnickiej 29, Dąbrowa Górnicza"),
  k("Zagłębiak Tucznawa", "Dąbrowa Górnicza", "ZT3", "Stadion UKS Zagłębiak", "Łazowska 3A, Dąbrowa Górnicza"),
  k("JavaFit Sosnowiec", "Sosnowiec", "JS3", "Kompleks Sportowy MOSiR Sosnowiec (Stadion AKS Niwka)", "Orląt Lwowskich 70, Sosnowiec"),
  k("Orzeł Dąbie", "Dąbie", "OD", "Boisko Orzeł Dąbie", "Brzękowice Dolne 1"),
  k("Akademia 2012 II Jaworzno", "Jaworzno", "A2J2", "Stadion Miejski", "Krakowska 8, Jaworzno"),
  k("APN Czeladź", "Czeladź", "AC2", "Stadion CKS Czeladź", "Sportowa 7, Czeladź"),
  k("Płomień Niegowonice", "Niegowonice", "PN2", "Stadion Miejski", "Wiejska 1, Łazy"),
  k("Promień Strzemieszyce Małe", "Dąbrowa Górnicza", "PSM", "Stadion CSiR", "Konopnickiej 29, Dąbrowa Górnicza"),
  k("KS Preczów", "Preczów", "KP3", "Boisko sportowe Preczów", "Marianki, Preczów"),
  k("KS Wysoka (k. Łaz)", "Wysoka", "KWŁ", "Stadion KS Wysoka", "Parkowa, Wysoka"),
];

// Klasa B – V Liga Śląska, Podokręg Bielsko-Biała (11) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Bielsko-Biala/
export const SLA_B_BIELSKOBIALA: KlubDane[] = [
  k("Groń Bujaków", "Bujaków", "GB3", "Boisko LKS Groń Bujaków", "Bielska 1A, Bujaków"),
  k("KS II Bestwinka", "Bestwinka", "KB2", "Boisko KS Bestwinka", "Świętego Floriana 94, Bestwinka"),
  k("LKS Łodygowice", "Łodygowice", "LŁ2", "Boisko do piłki nożnej LKS Słowian Łodygowice", "Piastowska 19, Łodygowice"),
  k("Wilamowiczanka II Wilamowice", "Wilamowice", "WW6", "Boisko LKS Wilamowiczanka", "Paderewskiego 17A, Wilamowice"),
  k("KS II Bystra (k. Bielska-Białej)", "Bystra", "KBBB2", "Stadion GOSiR", "Samotna 12, Wilkowice"),
  k("Beskid Godziszka", "Godziszka", "BG2", "Boisko Sportowe w Godziszce", "Sportowa, Godziszka"),
  k("Przełom Kaniów", "Kaniów", "PK7", "Boisko LKS \"Przełom\" Kaniów", "Batalionów Chłopskich 23, Kaniów"),
  k("Sokół Buczkowice", "Buczkowice", "SB3", "Stadion GLKS Sokół Buczkowice", "Wyzwolenia 256, Buczkowice"),
  k("Czarni II Jaworze", "Jaworze", "CJ2", "Boisko GKS Czarni", "Koralowa 19, Jaworze"),
  k("Sokół II Zabrzeg", "Zabrzeg", "SZ4", "Stadion LKS Sokół", "Stadionowa 30, Zabrzeg"),
  k("LKS II Ligota", "Ligota", "LL5", "Boisko LKS Ligota", "Wapienicka, Ligota"),
];

// Klasa B – V Liga Śląska, Podokręg Tychy (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Tychy/
export const SLA_B_TYCHY: KlubDane[] = [
  k("Czarni Piasek", "Piasek", "CP2", "Boisko KS Czarni", "Słowackiego 22, Piasek"),
  k("Polonia II Łaziska Górne", "Łaziska Górne", "PŁG2", "Stadion Miejski", "Sportowa 3, Łaziska Górne"),
  k("KS Brzeźce", "Brzeźce", "KB3", "Boisko KS Brzeźce", "Ofiar Faszyzmu, Brzeźce"),
  k("Nadwiślan Góra", "Góra", "NG", "Stadion im. Józefa Waliczka", "Rybacka 4, Góra"),
  k("Siódemka II Tychy", "Tychy", "ST4", "Stadion Miejski - boisko boczne", "Edukacji 7, Tychy"),
  k("LKS Wisła Mała", "Wisła Mała", "LWM", "Boisko LKS Wisła Mała", "Sokola 10, Wisła Mała"),
  k("LKS Mizerów", "Mizerów", "LM2", "Boisko LKS Mizerów", "Wyzwolenia, Mizerów"),
  k("Czapla Kryry", "Kryry", "CK2", "Boisko Sportowe", "Nierad 86, Kryry"),
  k("MKS II Lędziny", "Lędziny", "ML2", "Stadion MKS Lędziny", "Stadionowa 1, Lędziny"),
  k("Leśnik Kobiór", "Kobiór", "LK6", "Boisko LKS Leśnik", "Centralna 117, Kobiór"),
  k("LKS Woszczyce", "Woszczyce", "LW3", "Boisko GOS SUSZEC", "Klubowa 7, Suszec"),
  k("LKS Studzionka", "Studzionka", "LS4", "Stadion LKS Studzionka", "Karola Miarki 6, Studzionka"),
  k("ZET II Tychy", "Tychy", "ZT4", "Kompleks Sportowy Paprocany", "Sikorskiego 110, Tychy"),
  k("Iskra II Pszczyna", "Pszczyna", "IP4", "Stadion Miejski w Pszczynie im. Jana Larysza", "ks. bp. Bogedaina 22, Pszczyna"),
  k("LKS II Wisła Wielka", "Wisła Wielka", "LWW2", "Boisko LKS Wisła Wielka", "Mleczna 12, Wisła Wielka"),
  k("LKS Miedźna", "Miedźna", "LM3", "Boisko Sportowe", "Wiejska 100, Miedźna"),
];

// Klasa B – V Liga Śląska, Podokręg Skoczów (10) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Skoczow/
export const SLA_B_SKOCZOW: KlubDane[] = [
  k("LKS Rudnik (k. Cieszyna)", "Rudnik", "LRC", "Boisko LKS Rudnik", "Centralna 44, Rudnik"),
  k("LKS Ochaby 96", "Ochaby", "LO9", "Stadion LKS Ochaby 96", "Strażacka 4, Ochaby Małe"),
  k("UKS Warszowice", "Warszowice", "UW", "Boisko UKS Warszowice", "Cieszyńska 2, Warszowice"),
  k("Wisła II Strumień", "Strumień", "WS2", "Stadion UMiG", "Mikołaja Brodeckiego 26, Strumień"),
  k("Orzeł Zabłocie", "Zabłocie", "OZ", "Boisko Orła Zabłocie", "Rolna, Zabłocie"),
  k("Góral II Istebna", "Istebna", "GI2", "Boisko piłkarskie", "Istebna 1064"),
  k("Morcinek Kaczyce", "Kaczyce", "MK2", "Stadion GKS KACZYCE", "Harcerska, Kaczyce"),
  k("Olza II Pogwizdów", "Pogwizdów", "OP5", "Boisko Piłkarskie Olza", "Katowicka 34a, Pogwizdów"),
  k("Strażak II Pielgrzymowice", "Pielgrzymowice", "SP2", "Boisko MKS Promyk", "M. Konopnickiej 3, Golasowice"),
  k("Promyk Golasowice", "Golasowice", "PG4", "Boisko MKS Promyk", "M. Konopnickiej 3, Golasowice"),
];

// Klasa B – V Liga Śląska, Podokręg Żywiec (9) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_B/Zywiec/
export const SLA_B_ZYWIEC: KlubDane[] = [
  k("Jeleśnianka Jeleśnia", "Jeleśnia", "JJ2", "Boisko lks Jeleśnia", "Babiogórska 13, Jeleśnia"),
  k("Soła Żywiec", "Żywiec", "SŻ3", "Boisko TS Soła", "Sadowa 30, Żywiec"),
  k("LKS Pewel Ślemieńska", "Pewel Ślemieńska", "LPŚ", "Stadion LKS Pewel Ślemieńska", "Sportowa 1, Pewel Ślemieńska"),
  k("Halny Przyborów", "Przyborów", "HP", "LKS Halny Przyborów", "Przyborów 431"),
  k("Orzeł II Łękawica", "Łękawica", "OŁ3", "Stadion LKS Orzeł", "Sportowa 5, Łękawica"),
  k("LKS Korbielów", "Korbielów", "LK7", "Boisko LKS Korbielów", "Leśna 66, Korbielów"),
  k("LKS II Sopotnia", "Sopotnia Wielka", "LS5", "Boisko piłkarskie", "Sopotnia Wielka 298"),
  k("LKS Jezioro Żywieckie Zarzecze", "Zarzecze", "LJŻZ", "Stadion LKS Zarzecze", "Sportowa 12, Zarzecze"),
  k("GAPN Świnna", "Świnna", "GŚ", "Boisko piłkarskie w Świnnej", "Malownicza 37, Świnna"),
];

// Klasa C, Podokręg Zabrze (15) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_C/Zabrze/
export const SLA_C_ZABRZE: KlubDane[] = [
  k("Nowy Sikornik Gliwice", "Gliwice", "NSG", "Stadion Sportowy KP Gliwice", "Sikornik 34, Gliwice"),
  k("Start Kleszczów", "Kleszczów", "SK4", "Stadion LKS Start Kleszczów", "Brzozowa 23, Kleszczów"),
  k("APN Knurów", "Knurów", "AK", "Akademia Piłki Nożnej w Knurowie APN Knurów", "al. Lipowa 12a, Knurów"),
  k("Przyszłość Ciochowice", "Ciochowice", "PC3", "Boisko LKS Przyszłość", "Szkolna 19, Ciochowice"),
  k("Naprzód II Żernica", "Żernica", "NŻ2", "Boisko LKS Naprzód", "Górnicza 35, Żernica"),
  k("LKS 35 Gierałtowice", "Gierałtowice", "L3G", "Ludowy Klub Sportowy 35 Gierałtowice", "Stachury 1, Gierałtowice"),
  k("Trampkarz 22 Biskupice", "Zabrze", "T2B", "Boisko piłkarskie Trampkarz 22 Biskupice", "Zamkowa 2, Zabrze"),
  k("Kłodnica Gliwice", "Gliwice", "KG", "Stadion Miejski w Gliwicach im. Piotra Wieczorka", "Stefana Okrzei 20, Gliwice"),
  k("ŁTS II Łabędy", "Gliwice", "ŁŁ3", "Stadion ŁTS Łabędy", "Fiołkowa 26, Gliwice"),
  k("Walka II Zabrze", "Zabrze", "WZ3", "Górniczy Klub Sportowy Walka Zabrze", "Jaskółcza 40, Zabrze"),
  k("Korona Bargłówka", "Bargłówka", "KB4", "Boisko KS Korona", "Kopanińska, Bargłówka"),
  k("Zryw Radonia", "Radonia", "ZR", "Boisko w Radonii", "Szkolna 14, Radonia"),
  k("Piast Pawłów", "Zabrze", "PP5", "Stadion KS Piast", "Rogoźnicka 52, Zabrze"),
  k("LKS II Bujaków", "Bujaków", "LB5", "Boisko LKS 45 Bujaków", "Szkolna 3a, Bujaków"),
  k("Harpagan Gliwice", "Gliwice", "HG", "Boisko piłkarskie", "Smolnicka 17, Sośnicowice"),
];

// Klasa C, Podokręg Racibórz, grupa I (8) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_C/Raciborz_I/
export const SLA_C_RACIBORZ1: KlubDane[] = [
  k("Rozwój II Bełsznica", "Bełsznica", "RB5", "Boisko LKS \"Rozwój\" Bełsznica", "Wałowa, Bełsznica"),
  k("Ruch Bolesław", "Bolesław", "RB6", "LKS Ruch Bolesław", "Tworkowska 40, Bolesław"),
  k("Naprzód II Borucin", "Borucin", "NB4", "Boisko piłkarskie \"KS Naprzód Borucin\"", "Cegielniana 16, Borucin"),
  k("Olszynka Olza", "Olza", "OO", "Boisko klubu LKS Olszynka Olza", "Polna 10, Olza"),
  k("Start II Pietrowice Wielkie", "Pietrowice Wielkie", "SPW2", "Boisko LKS Start", "Krawiecka, Pietrowice Wielkie"),
  k("LKS Brzezie", "Brzezie", "LB6", "Stadion Sportowy LKS Brzezie", "Brzeska, Brzezie"),
  k("KS 1905 II Krzanowice", "Krzanowice", "K1K2", "Boisko KS Krzanowice", "Cegielniana 3, Krzanowice"),
  k("LKS Bojanów", "Bojanów", "LB7", "LKS BOJANÓW", "Polna 3, Bojanów"),
];

// Klasa C, Podokręg Racibórz, grupa II (8) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Slaskie/Klasa_C/Raciborz_II/
export const SLA_C_RACIBORZ2: KlubDane[] = [
  k("Zameczek II Czernica", "Czernica", "ZC2", "Boisko LKS Zameczek", "Biskupa 2a, Czernica"),
  k("Czarni II Nowa Wieś", "Nowa Wieś", "CNW2", "Boisko LKS Czarni", "Sportowa, Nowa Wieś"),
  k("LKS Dzimierz", "Dzimierz", "LD", "Stadion Sportowy LKS Dzimierz", "Sportowa, Dzimierz"),
  k("Naprzód 37 II Krzyżkowice", "Pszów", "N3K2", "Stadion Naprzód 37 II Krzyżkowice", "Oskara Kolberga 27, Pszów"),
  k("LKS Pstrążna", "Pstrążna", "LP5", "Boisko LKS Pstrążna", "Gustawa Morcinka 29, Pstrążna"),
  k("Strzelec Rzuchów", "Rzuchów", "SR3", "LKS Strzelec Rzuchów", "Sportowa DW935, Rzuchów"),
  k("LKS Adamowice", "Adamowice", "LA", "Stadion Sportowy Adamowice", "Powstańców, Adamowice"),
  k("LKS II Gamów", "Gamów", "LG5", "Boisko LKS Gamów", "Długa 2, Gamów"),
];

const GORA = [...GORA_KRAJOWA, { nazwa: "Betclic 3. Liga, gr. III", kluby: III_LIGA_GR3 }, { nazwa: "IV liga śląska", kluby: SLA_IV }];
export const SLASC_B_BYTOM: Sciezka = {
  id: "slaskie-b-bytom", nazwa: "Śląskie — Bytom",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Bytom-Zabrze)", kluby: SLA_OKR_BYTOMZABRZE },
    { nazwa: "Klasa A — śląska (Bytom)", kluby: SLA_A_BYTOM },
    { nazwa: "Klasa B — śląska (Bytom)", kluby: SLA_B_BYTOM },
  ],
};
export const SLASC_B_CZESTOCHOWA1: Sciezka = {
  id: "slaskie-b-czestochowa1", nazwa: "Śląskie — Częstochowa I",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Częstochowa-Lubliniec)", kluby: SLA_OKR_CZESTOCHOWALUBLINIEC },
    { nazwa: "Klasa A — śląska (Częstochowa 1)", kluby: SLA_A_CZESTOCHOWA1 },
    { nazwa: "Klasa B — śląska (Częstochowa 1)", kluby: SLA_B_CZESTOCHOWA1 },
  ],
};
export const SLASC_B_CZESTOCHOWA2: Sciezka = {
  id: "slaskie-b-czestochowa2", nazwa: "Śląskie — Częstochowa II",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Częstochowa-Lubliniec)", kluby: SLA_OKR_CZESTOCHOWALUBLINIEC },
    { nazwa: "Klasa A — śląska (Częstochowa 2)", kluby: SLA_A_CZESTOCHOWA2 },
    { nazwa: "Klasa B — śląska (Częstochowa 2)", kluby: SLA_B_CZESTOCHOWA2 },
  ],
};
export const SLASC_B_LUBLINIEC: Sciezka = {
  id: "slaskie-b-lubliniec", nazwa: "Śląskie — Lubliniec",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Częstochowa-Lubliniec)", kluby: SLA_OKR_CZESTOCHOWALUBLINIEC },
    { nazwa: "Klasa A — śląska (Lubliniec)", kluby: SLA_A_LUBLINIEC },
    { nazwa: "Klasa B — śląska (Lubliniec)", kluby: SLA_B_LUBLINIEC },
  ],
};
export const SLASC_B_RYBNIK1: Sciezka = {
  id: "slaskie-b-rybnik1", nazwa: "Śląskie — Rybnik I",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Racibórz-Rybnik)", kluby: SLA_OKR_RACIBORZRYBNIK },
    { nazwa: "Klasa A — śląska (Rybnik 1)", kluby: SLA_A_RYBNIK1 },
    { nazwa: "Klasa B — śląska (Rybnik 1)", kluby: SLA_B_RYBNIK1 },
  ],
};
export const SLASC_B_RYBNIK2: Sciezka = {
  id: "slaskie-b-rybnik2", nazwa: "Śląskie — Rybnik II",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Racibórz-Rybnik)", kluby: SLA_OKR_RACIBORZRYBNIK },
    { nazwa: "Klasa A — śląska (Rybnik 2)", kluby: SLA_A_RYBNIK2 },
    { nazwa: "Klasa B — śląska (Rybnik 2)", kluby: SLA_B_RYBNIK2 },
  ],
};
export const SLASC_B_KATOWICE: Sciezka = {
  id: "slaskie-b-katowice", nazwa: "Śląskie — Katowice",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Katowice-Sosnowiec)", kluby: SLA_OKR_KATOWICESOSNOWIEC },
    { nazwa: "Klasa A — śląska (Katowice)", kluby: SLA_A_KATOWICE },
    { nazwa: "Klasa B — śląska (Katowice)", kluby: SLA_B_KATOWICE },
  ],
};
export const SLASC_B_SOSNOWIEC: Sciezka = {
  id: "slaskie-b-sosnowiec", nazwa: "Śląskie — Sosnowiec",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Katowice-Sosnowiec)", kluby: SLA_OKR_KATOWICESOSNOWIEC },
    { nazwa: "Klasa A — śląska (Sosnowiec)", kluby: SLA_A_SOSNOWIEC },
    { nazwa: "Klasa B — śląska (Sosnowiec)", kluby: SLA_B_SOSNOWIEC },
  ],
};
export const SLASC_B_BIELSKOBIALA: Sciezka = {
  id: "slaskie-b-bielskobiala", nazwa: "Śląskie — Bielsko-Biała",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Bielsko-Biała-Tychy)", kluby: SLA_OKR_BIELSKOBIALATYCHY },
    { nazwa: "Klasa A — śląska (Bielsko-Biała)", kluby: SLA_A_BIELSKOBIALA },
    { nazwa: "Klasa B — śląska (Bielsko-Biała)", kluby: SLA_B_BIELSKOBIALA },
  ],
};
export const SLASC_B_TYCHY: Sciezka = {
  id: "slaskie-b-tychy", nazwa: "Śląskie — Tychy",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Bielsko-Biała-Tychy)", kluby: SLA_OKR_BIELSKOBIALATYCHY },
    { nazwa: "Klasa A — śląska (Tychy)", kluby: SLA_A_TYCHY },
    { nazwa: "Klasa B — śląska (Tychy)", kluby: SLA_B_TYCHY },
  ],
};
export const SLASC_B_SKOCZOW: Sciezka = {
  id: "slaskie-b-skoczow", nazwa: "Śląskie — Skoczów",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Skoczów-Żywiec)", kluby: SLA_OKR_SKOCZOWZYWIEC },
    { nazwa: "Klasa A — śląska (Skoczów)", kluby: SLA_A_SKOCZOW },
    { nazwa: "Klasa B — śląska (Skoczów)", kluby: SLA_B_SKOCZOW },
  ],
};
export const SLASC_B_ZYWIEC: Sciezka = {
  id: "slaskie-b-zywiec", nazwa: "Śląskie — Żywiec",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Skoczów-Żywiec)", kluby: SLA_OKR_SKOCZOWZYWIEC },
    { nazwa: "Klasa A — śląska (Żywiec)", kluby: SLA_A_ZYWIEC },
    { nazwa: "Klasa B — śląska (Żywiec)", kluby: SLA_B_ZYWIEC },
  ],
};
export const SLASC_C_ZABRZE: Sciezka = {
  id: "slaskie-c-zabrze", nazwa: "Śląskie — Zabrze",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (północ)", kluby: SLA_V_POLNOC },
    { nazwa: "Klasa okręgowa — śląska (Bytom-Zabrze)", kluby: SLA_OKR_BYTOMZABRZE },
    { nazwa: "Klasa A — śląska (Zabrze)", kluby: SLA_A_ZABRZE },
    { nazwa: "Klasa B — śląska (Zabrze)", kluby: SLA_B_ZABRZE },
    { nazwa: "Klasa C — śląska (Zabrze)", kluby: SLA_C_ZABRZE },
  ],
};
export const SLASC_C_RACIBORZ1: Sciezka = {
  id: "slaskie-c-raciborz1", nazwa: "Śląskie — Racibórz I",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Racibórz-Rybnik)", kluby: SLA_OKR_RACIBORZRYBNIK },
    { nazwa: "Klasa A — śląska (Racibórz)", kluby: SLA_A_RACIBORZ },
    { nazwa: "Klasa B — śląska (Racibórz)", kluby: SLA_B_RACIBORZ },
    { nazwa: "Klasa C — śląska (Racibórz 1)", kluby: SLA_C_RACIBORZ1 },
  ],
};
export const SLASC_C_RACIBORZ2: Sciezka = {
  id: "slaskie-c-raciborz2", nazwa: "Śląskie — Racibórz II",
  ligi: [...GORA,
    { nazwa: "V liga — śląska (południe)", kluby: SLA_V_POLUDNIE },
    { nazwa: "Klasa okręgowa — śląska (Racibórz-Rybnik)", kluby: SLA_OKR_RACIBORZRYBNIK },
    { nazwa: "Klasa A — śląska (Racibórz)", kluby: SLA_A_RACIBORZ },
    { nazwa: "Klasa B — śląska (Racibórz)", kluby: SLA_B_RACIBORZ },
    { nazwa: "Klasa C — śląska (Racibórz 2)", kluby: SLA_C_RACIBORZ2 },
  ],
};

// Przypisanie grup (wg położenia klubów 2026/27):
// Klasa B — śląska (Bytom) → Klasa A — śląska (Bytom) → Klasa okręgowa — śląska (Bytom-Zabrze) → V liga — śląska (północ)
// Klasa B — śląska (Częstochowa 1) → Klasa A — śląska (Częstochowa 1) → Klasa okręgowa — śląska (Częstochowa-Lubliniec) → V liga — śląska (północ)
// Klasa B — śląska (Częstochowa 2) → Klasa A — śląska (Częstochowa 2) → Klasa okręgowa — śląska (Częstochowa-Lubliniec) → V liga — śląska (północ)
// Klasa B — śląska (Lubliniec) → Klasa A — śląska (Lubliniec) → Klasa okręgowa — śląska (Częstochowa-Lubliniec) → V liga — śląska (północ)
// Klasa B — śląska (Rybnik 1) → Klasa A — śląska (Rybnik 1) → Klasa okręgowa — śląska (Racibórz-Rybnik) → V liga — śląska (południe)
// Klasa B — śląska (Rybnik 2) → Klasa A — śląska (Rybnik 2) → Klasa okręgowa — śląska (Racibórz-Rybnik) → V liga — śląska (południe)
// Klasa B — śląska (Katowice) → Klasa A — śląska (Katowice) → Klasa okręgowa — śląska (Katowice-Sosnowiec) → V liga — śląska (północ)
// Klasa B — śląska (Sosnowiec) → Klasa A — śląska (Sosnowiec) → Klasa okręgowa — śląska (Katowice-Sosnowiec) → V liga — śląska (północ)
// Klasa B — śląska (Bielsko-Biała) → Klasa A — śląska (Bielsko-Biała) → Klasa okręgowa — śląska (Bielsko-Biała-Tychy) → V liga — śląska (południe)
// Klasa B — śląska (Tychy) → Klasa A — śląska (Tychy) → Klasa okręgowa — śląska (Bielsko-Biała-Tychy) → V liga — śląska (południe)
// Klasa B — śląska (Skoczów) → Klasa A — śląska (Skoczów) → Klasa okręgowa — śląska (Skoczów-Żywiec) → V liga — śląska (południe)
// Klasa B — śląska (Żywiec) → Klasa A — śląska (Żywiec) → Klasa okręgowa — śląska (Skoczów-Żywiec) → V liga — śląska (południe)
// Klasa C — śląska (Zabrze) → Klasa B — śląska (Zabrze) → Klasa A — śląska (Zabrze) → Klasa okręgowa — śląska (Bytom-Zabrze) → V liga — śląska (północ)
// Klasa C — śląska (Racibórz 1) → Klasa B — śląska (Racibórz) → Klasa A — śląska (Racibórz) → Klasa okręgowa — śląska (Racibórz-Rybnik) → V liga — śląska (południe)
// Klasa C — śląska (Racibórz 2) → Klasa B — śląska (Racibórz) → Klasa A — śląska (Racibórz) → Klasa okręgowa — śląska (Racibórz-Rybnik) → V liga — śląska (południe)
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 1, 1, 2, 2, 1];
export const SLA_REGIONY: Sciezka[] = [SLASC_B_BYTOM, SLASC_B_CZESTOCHOWA1, SLASC_B_CZESTOCHOWA2, SLASC_B_LUBLINIEC, SLASC_B_RYBNIK1, SLASC_B_RYBNIK2, SLASC_B_KATOWICE, SLASC_B_SOSNOWIEC, SLASC_B_BIELSKOBIALA, SLASC_B_TYCHY, SLASC_B_SKOCZOW, SLASC_B_ZYWIEC, SLASC_C_ZABRZE, SLASC_C_RACIBORZ1, SLASC_C_RACIBORZ2].map((sc) => ({ ...sc, wymiana: WYMIANA }));
