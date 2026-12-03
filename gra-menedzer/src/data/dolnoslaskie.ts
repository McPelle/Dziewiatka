// Województwo DOLNOŚLĄSKIE — piramida IV liga → klasa B (2026/27), 4 podokręgi: Wrocław, Legnica, Wałbrzych, Jelenia Góra.
// Awanse/spadki: Regulamin Rozgrywek DZPN 2026/27 v1.3 §29 (IV: 1. → III liga gr. III, 2. → baraże PZPN VI/85).
// Zawodnicy i trenerzy generowani. Źródła składów: regiowyniki.pl (tabele 27.11.2026), regulaminy ZPN 2026/27.
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { III_LIGA_GR3 } from "./iii-liga-gr3";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string): KlubDane => ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}) });

// Koleje Dolnośląskie IV Liga (4. Liga dolnośląska) (18) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/4_Liga/dolnoslaska/
export const DOL_IV: KlubDane[] = [
  k("Lechia Dzierżoniów", "Dzierżoniów", "LD", "Stadion im. Jerzego Michałowicza", "Wrocławska 47, Dzierżoniów"),
  k("Piast Żmigród", "Żmigród", "PŻ", "Stadion OSiR w Żmigrodzie", "Sportowa 13, Żmigród"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-%C5%BCmigrodzie/stadion-10206.html
  k("Chrobry II Głogów", "Głogów", "CG", "Stadion Miejski Chrobry Głogów - boisko boczne", "Wita Stwosza 3, Głogów"),
  k("Górnik Złotoryja", "Złotoryja", "GZ", "Stadion ZKS Górnik Złotoryja", "Sportowa 7, Złotoryja"), // stadion: OSM https://www.openstreetmap.org/way/193530863
  k("GKS Raciborowice", "Raciborowice Górne", "GR", "Stadion GKS Cement", "Raciborowice Górne 196d"),
  k("Orzeł Ząbkowice Śląskie", "Ząbkowice Śląskie", "OZŚ", "Stadion OSiR w Ząbkowicach Śląskich", "Kusocińskiego 17, Ząbkowice Śląskie"), // stadion: https://pl.wikipedia.org/wiki/Orzeł_Ząbkowice_Śląskie
  k("GKS Mirków/Długołęka", "Mirków", "GMD", "Boisko GKS Mirków", "Kiełczowska, Mirków"),
  k("AKS Strzegom", "Strzegom", "AS", "Stadion OSiR w Strzegomiu", "Mickiewicza 2, Strzegom"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-strzegomiu/stadion-19372.html
  k("Błyskawica Gać", "Gać", "BG", "Boisko LKS Błyskawica", "Gać 8a"),
  k("Polonia Środa Śląska", "Środa Śląska", "PŚŚ", "Stadion Miejski", "Konstytucji 3-go Maja 4, Środa Śląska"),
  k("WKS Wierzbice", "Wierzbice", "WW", "Boisko WKS Wierzbice", "Tarnopolska 21, Wierzbice"),
  k("Moto Jelcz Oława", "Oława", "MJO", "Stadion Oławskiego Centrum Kultury Fizycznej", "Sportowa 1, Oława"), // stadion: https://pl.wikipedia.org/wiki/Moto_Jelcz_Oława
  k("Polonia Bielany Wrocławskie", "Bielany Wrocławskie", "PBW", "Obiekt Sportowo-rekreacyjny", "Przystankowa 4, Bielany Wrocławskie"),
  k("Piast Nowa Ruda", "Nowa Ruda", "PNR", "Stadion CTS", "Kłodzka 16, Nowa Ruda - Słupiec"),
  k("Odra Ścinawa", "Ścinawa", "OŚ", "Stadion MKS Odra Ścinawa", "Sportowa 16, Ścinawa"), // stadion: OSM https://www.openstreetmap.org/way/1216794597
  k("Iskra Księginice", "Księginice", "IK", "Stadion LKS Iskra", "Księginice 46A"),
  k("Prochowiczanka Prochowice", "Prochowice", "PP", "Stadion Miejski", "II Armii Wojska Polskiego 21, Prochowice"),
  k("Polonia-Stal Świdnica", "Świdnica", "PSŚ", "Stadion OSiR w Świdnicy", "Śląska 35, Świdnica"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-%C5%9Bwidnicy/stadion-4697.html
];

// JAKO Klasa Okręgowa – Wrocław (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_okregowa/Wroclaw/
export const DOL_OKR_WROCLAW: KlubDane[] = [
  k("Barycz II Sułów", "Sułów", "BS", "Stadion LKS Barycz", "Polna 2, Sułów"),
  k("Orzeł Pawłowice", "Wrocław", "OP", "MCS Pawłowice", "Pawłowicka 25, Wrocław"),
  k("Rokita 1946 Brzeg Dolny", "Brzeg Dolny", "R1BD", "Stadion Miejski w Brzegu Dolnym", "Kolejowa 1, Brzeg Dolny"), // stadion: OSM https://www.openstreetmap.org/way/243606536
  k("KS Żórawina", "Żórawina", "KŻ", "Stadion KS Żórawina", "Wrocławska 1a, Żórawina"),
  k("Piast II Żmigród", "Żmigród", "PŻ2", "Stadion OSiR w Żmigrodzie", "Sportowa 13, Żmigród"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-%C5%BCmigrodzie/stadion-10206.html
  k("ZKS Polar Wrocław", "Wrocław", "ZPW", "Stadion Zakrzów", "Niepodległości 6, Wrocław"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-mcs-zakrz%25F3w/stadion-33069.html
  k("Parasol Wrocław", "Wrocław", "PW", "Stadion MKS Parasol", "Lotnicza 72, Wrocław"),
  k("Zenit Międzybórz", "Międzybórz", "ZM", "Boisko KS Zenit", "Wrocławska 45, Międzybórz"),
  k("Strzelinianka Strzelin", "Strzelin", "SS", "Stadion Miejski", "Stefana Okrzei 14, Strzelin"),
  k("Orzeł Marszowice", "Marszowice", "OM", "Boisko LKS Orzeł", "Marszowice"),
  k("Błysk Kuźniczysko", "Kuźniczysko", "BK", "Boisko LKS Błysk", "Kuźniczysko"),
  k("Piast Żerniki-Wrocław", "Wrocław", "PŻW", "Stadion OLKS Piast", "Osiniecka 9, Wrocław"),
  k("Polonia Trzebnica", "Trzebnica", "PT", "Stadion Miejski „Fair Play Arena”", "Sportowa 1, Trzebnica"), // stadion: OSM https://www.openstreetmap.org/way/1321687896
  k("MKP Wołów", "Wołów", "MW", "Stadion Miejski im. Ryszarda Janeckiego", "Trzebnicka 6, Wołów"),
  k("KS Łozina", "Łozina", "KŁ", "Stadion KS Łozina", "Oleśnicka 26, Łozina"),
  k("Zorza Wilkszyn", "Wilkszyn", "ZW", "Boisko sportowe", "Sportowa 1, Wilkszyn"),
];

// JAKO Klasa Okręgowa – Legnica (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_okregowa/Legnica/
export const DOL_OKR_LEGNICA: KlubDane[] = [
  k("Jaworzanka 1946 Jawor", "Jawor", "J1J", "Stadion Miejski w Jaworze", "Parkowa 8, Jawor"), // stadion: https://pl.wikipedia.org/wiki/Jaworzanka_Jawor
  k("Sparta Grębocice", "Grębocice", "SG", "Stadion KS Sparta", "Szkolna 5, Grębocice"),
  k("Iskra Kochlice", "Kochlice", "IK2", "Stadion KS Iskra", "Sportowa 19, Kochlice"),
  k("Górnik II Polkowice", "Polkowice", "GP", "Stadion KS-u Polkowice", "Kopalniana 4, Polkowice"),
  k("Sparta Rudna", "Rudna", "SR", "Stadion Gminny w Rudnej", "Polkowicka 23, Rudna"), // stadion: OSM https://www.openstreetmap.org/way/611203332
  k("Sokół Jerzmanowa", "Jerzmanowa", "SJ", "Stadion GKS Sokół", "Lipowa 6, Jerzmanowa"),
  k("Gwardia Białołęka", "Białołęka", "GB", "Boisko KS Gwardia", "Białołęka 27"),
  k("Chojnowianka Chojnów", "Chojnów", "CC", "Stadion Miejski w Chojnowie", "Małachowskiego 1, Chojnów"), // stadion: https://pl.wikipedia.org/wiki/Chojnowianka_Chojnów
  k("Unia Szklary Górne", "Szklary Górne", "USG", "Boisko KS Unia", "Szklary Górne 56d"),
  k("Wilkowianka Wilków", "Wilków", "WW2", "Stadion Wilkowianki Wilków", "Leśna, Wilków-Osiedle"),
  k("Zryw Kłębanowice", "Kłębanowice", "ZK", "Boisko KS Zryw", "Kłębanowice"),
  k("GKS Męcinka", "Męcinka", "GM", "Boisko sportowe", "Męcinka"),
  k("LZS Komorniki (k. Polkowic)", "Komorniki", "LKP", "Boisko piłkarskie LZS Komorniki", "Komorniki"),
  k("Pogoń Góra", "Góra", "PG", "Stadion Ośrodka Kultury Fizycznej w Górze", "Sportowa 1, Góra"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-o%2526%2523347rodka-kultury-fizycznej-w-g%25F3rze/stadion-58442.html
  k("Stal Chocianów", "Chocianów", "SC", "Stadion Miejski w Chocianowie", "Ratuszowa 18, Chocianów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-chocianowie/stadion-19371.html
  k("Konfeks Legnica", "Legnica", "KL", "Stadion KS Konfeks", "Władysława Grabskiego 24, Legnica"),
];

// JAKO Klasa Okręgowa – Wałbrzych (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_okregowa/Walbrzych/
export const DOL_OKR_WALBRZYCH: KlubDane[] = [
  k("Bielawianka Bielawa", "Bielawa", "BB", "Stadion KP Bielawianka", "Sportowa 10, Bielawa"),
  k("Górnik Wałbrzych", "Wałbrzych", "GW", "Stadion 1000-lecia", "Ratuszowa 6, Wałbrzych"),
  k("Górnik Nowe Miasto Wałbrzych", "Wałbrzych", "GNMW", "Stadion 1000-lecia", "Ratuszowa 6, Wałbrzych"),
  k("Zamek Kamieniec Ząbkowicki", "Kamieniec Ząbkowicki", "ZKZ", "Stadion GLKS Zamek", "Złotostocka 7, Kamieniec Ząbkowicki"),
  k("Zdrój Jedlina Zdrój", "Jedlina-Zdrój", "ZJZ", "Stadion przy Kompleksie Sportowo-Rekreacyjnym", "Kłodzka, Jedlina-Zdrój"),
  k("Zjednoczeni Żarów", "Żarów", "ZŻ", "Miejski Stadion Sportowy w Żarowie", "Zamkowa 2, Żarów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-sportowy-w-%C5%BCarowie/stadion-24285.html
  k("LKS Bystrzyca Górna", "Bystrzyca Górna", "LBG", "Boisko LKS Bystrzyca", "Bystrzyca Górna 51B"),
  k("Skałki Stolec", "Stolec", "SS2", "Boisko LZS Skałki", "Stolec 74"),
  k("Sparta Ziębice", "Ziębice", "SZ", "Stadion Miejski w Ziębicach", "Sportowa 4, Ziębice"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-zi%2526%2523281bicach/stadion-59692.html
  k("MKS Szczawno Zdrój", "Szczawno-Zdrój", "MSZ", "Boisko MOSiR", "Topolowa 5, Szczawno-Zdrój"),
  k("Nysa Kłodzko", "Kłodzko", "NK", "Stadion Ośrodka Sportu i Rekreacji w Kłodzku", "Kusocińskiego 2, Kłodzko"), // stadion: https://pl.wikipedia.org/wiki/Nysa_Kłodzko
  k("Zieloni Mokrzeszów", "Mokrzeszów", "ZM2", "Stadion Wiejski", "Mokrzeszów 37"),
  k("Lechia II Dzierżoniów", "Dzierżoniów", "LD2", "Stadion im. Jerzego Michałowicza", "Wrocławska 47, Dzierżoniów"),
  k("Szczyt Boguszów-Gorce", "Boguszów-Gorce", "SBG", "Stadion OSiR Szczyt", "Kusocińskiego 1, Boguszów-Gorce"),
  k("Włókniarz Głuszyca", "Głuszyca", "WG", "Boisko MKS Włókniarz", "Dolna 2, Głuszyca"),
  k("Delta Słupice", "Słupice", "DS", "Boisko KS Delta", "Słupice"),
];

// JAKO Klasa Okręgowa – Jelenia Góra (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_okregowa/Jelenia_Gora/
export const DOL_OKR_JELENIAGORA: KlubDane[] = [
  k("Twardy Świętoszów", "Świętoszów", "TŚ", "Boisko PKS Twardy", "Saperska 1, Świętoszów"),
  k("Apis Jędrzychowice", "Jędrzychowice", "AJ", "Stadion KS Apis", "Jędrzychowice 103"),
  k("Victoria Jelenia Góra", "Jelenia Góra", "VJG", "Stadion MOS", "Lubańska 25, Jelenia Góra"),
  k("KS Łomnica", "Łomnica", "KŁ2", "Stadion sportowy", "Kolejowa 20, Łomnica"),
  k("BKS Bolesławiec", "Bolesławiec", "BB2", "Stadion Miejski", "Spółdzielcza 2, Bolesławiec"),
  k("Olimpia Kamienna Góra", "Kamienna Góra", "OKG", "Stadion KKS Olimpia", "Piotra Ściegiennego 12 27, Kamienna Góra"),
  k("Orzeł Wojcieszów", "Wojcieszów", "OW", "Stadion Orzeł Wojcieszów", "Nadrzeczna 2, Wojcieszów"),
  k("Łużyce Lubań", "Lubań", "ŁL", "Stadion Miejski w Lubaniu", "Ludowa 2, Lubań"), // stadion: https://pl.wikipedia.org/wiki/Łużyce_Lubań
  k("Włókniarz Mirsk", "Mirsk", "WM", "Stadion Miejski", "Adama Mickiewicza 27, Mirsk"),
  k("Włókniarz Leśna", "Leśna", "WL", "Stadion MGKS Włókniarz", "Sienkiewicza 60A, Leśna"),
  k("Chrobry Nowogrodziec", "Nowogrodziec", "CN", "Stadion Miejski", "Juliusza Słowackiego 1b, Nowogrodziec"),
  k("Nysa Zgorzelec", "Zgorzelec", "NZ", "Stadion Miejski im. Józefa Wiatrowskiego", "Maratońska 1, Zgorzelec"), // stadion: https://pl.wikipedia.org/wiki/Nysa_Zgorzelec
  k("LZS Kościelnik", "Kościelnik", "LK", "Boisko LZS Kościelnik", "Kościelnik 40, Lubań"),
  k("Olimpia Kowary", "Kowary", "OK", "Stadion Miejski", "Karkonoska 14, Kowary"),
  k("Górnik Węgliniec", "Węgliniec", "GW2", "Stadion Miejski", "Tadeusza Kościuszki 1, Węgliniec"),
  k("Stella Lubomierz", "Lubomierz", "SL", "Stadion Miejski w Lubomierzu", "Sportowa 10, Lubomierz"),
];

// Decathlon Klasa A – Wrocław, grupa I (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Wroclaw_I/
export const DOL_A_WROCLAW1: KlubDane[] = [
  k("Polonia II Środa Śląska", "Środa Śląska", "PŚŚ2", "Stadion Miejski", "Konstytucji 3-go Maja 4, Środa Śląska"),
  k("Błyskawica Lenartowice", "Lenartowice", "BL", "ULKS Błyskawica Lenartowice", "Lenartowice 29"),
  k("Polonia II Bielany Wrocławskie", "Bielany Wrocławskie", "PBW2", "Obiekt Sportowo-rekreacyjny", "Przystankowa 4, Bielany Wrocławskie"),
  k("Odra Lubiąż", "Lubiąż", "OL", "Stadion Odry Lubiąż", "Wojska Polskiego 3, Lubiąż"),
  k("Zorza Pęgów", "Pęgów", "ZP", "Stadion LKS Zorza Pęgów", "Główna 101, Pęgów"),
  k("Tomtex Widawa Wrocław", "Wrocław", "TWW", "Stadion Osiedlowy", "Kominiarska 68, Wrocław"),
  k("UKS Gminy Miękinia", "Miękinia", "UGM", "Boisko KS Pogoń", "Szkolna 2, Miękinia"),
  k("KP Kąty Wrocławskie", "Kąty Wrocławskie", "KKW", "Stadion Kąty Wrocławskie", "Zwycięstwa, Kąty Wrocławskie"),
  k("Mechanik Brzezina", "Brzezina", "MB", "Stadion EKF Mechanik", "Parkowa 7, Brzezina"),
  k("Sokół Smolec", "Smolec", "SS3", "Boisko piłkarskie", "Kościelna 8, Smolec"),
  k("Piast Lutynia", "Lutynia", "PL", "Boisko LKS Piast", "Szkolna, Lutynia"),
  k("Polonia Wrocław", "Wrocław", "PW2", "Stadion Oławka", "Na Niskich Łąkach 8, Wrocław"),
  k("AKS Krzydlina Mała", "Krzydlina Mała", "AKM", "Boisko sportowe w Krzydlinie Małej", "Krzydlina Mała"),
  k("Zieloni Rakoszyce", "Rakoszyce", "ZR", "Stadion Zieloni Rakoszyce", "Sportowa 9, Rakoszyce"),
  k("LKS Ciechów", "Ciechów", "LC", "Boisko LKS Ciechów", "Średzka 1, Ciechów"),
  k("Muchobór Wrocław", "Wrocław", "MW2", "Boisko sportowe Centrum Sportu Trawowa", "Zagony 67, Wrocław"),
];

// Decathlon Klasa A – Wrocław, grupa II (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Wroclaw_II/
export const DOL_A_WROCLAW2: KlubDane[] = [
  k("LKS Krzyżanowice", "Krzyżanowice", "LK2", "Boisko piłkarskie LKS Krzyżanowice", "Dworcowa 12a, Krzyżanowice"),
  k("Ślęza II Wrocław", "Wrocław", "ŚW", "Centrum Piłkarskie Ślęza", "Kłokczycka 5, Wrocław"),
  k("Wratislavia Wrocław", "Wrocław", "WW3", "Stadion MKP Wratislavia", "Gitarowa 1, Wrocław"),
  k("Bór Oborniki Śląskie", "Oborniki Śląskie", "BOŚ", "Stadion Miejski KP Bór Oborniki", "Wolności 16, Oborniki Śląskie"), // stadion: OSM https://www.openstreetmap.org/way/1041445610
  k("Barycz Milicz", "Milicz", "BM", "Stadion Miejski w Miliczu", "Powstańców Wielkopolskich 5, Milicz"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-miliczu/stadion-82898.html
  k("Dolpasz Skokowa", "Skokowa", "DS2", "Boisko LKS Dolpasz", "Prusicka 8, Skokowa"),
  k("Polonia II Trzebnica", "Trzebnica", "PT2", "Stadion Miejski „Fair Play Arena”", "Sportowa 1, Trzebnica"), // stadion: OSM https://www.openstreetmap.org/way/1321687896
  k("Sparta Wszemirów", "Wszemirów", "SW", "Stadion ULKS Sparta", "Wszemirów 101"),
  k("Vamos Wrocław", "Wrocław", "VW", "Stadion Oławka", "Na Niskich Łąkach 8, Wrocław"),
  k("Wiwa Goszcz", "Goszcz", "WG2", "Boisko KS Wiwa", "Twardogórska 16, Goszcz"),
  k("Orzeł Prusice", "Prusice", "OP2", "Boisko MKS Orzeł", "Powstańców Śląskich 18, Prusice"),
  k("Pogoń Cieszków", "Cieszków", "PC", "Stadion Pogoń Cieszków", "aleja Sportowa 2, Cieszków"),
  k("Piast III Żmigród", "Żmigród", "PŻ3", "Stadion OSiR w Żmigrodzie", "Sportowa 13, Żmigród"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-%C5%BCmigrodzie/stadion-10206.html
  k("Plon Gądkowice", "Gądkowice", "PG2", "Boisko UKS Plon", "Gądkowice"),
  k("Lotnik Twardogóra", "Twardogóra", "LT", "Boisko piłkarskie", "Sportowa 1, Twardogóra"),
  k("Sparta Wrocław", "Wrocław", "SW2", "Stadion Sztabowa", "Sztabowa 101, Wrocław"),
];

// Decathlon Klasa A – Wrocław, grupa III (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Wroclaw_III/
export const DOL_A_WROCLAW3: KlubDane[] = [
  k("Pogoń Oleśnica", "Oleśnica", "PO", "Stadion Miejski im. Mirosława Mularczyka", "Brzozowa 5, Oleśnica"), // stadion: https://pl.wikipedia.org/wiki/Pogoń_Oleśnica
  k("Czarni Jelcz-Laskowice", "Jelcz-Laskowice", "CJL", "Stadion MKS Czarni", "Bolesława Świętochowskiego 2a, Jelcz-Laskowice"),
  k("Perła Węgrów", "Węgrów", "PW3", "Boisko piłkarskie", "Kukurydziana, Węgrów"),
  k("Czarni Chrząstawa", "Chrząstawa Mała", "CC2", "Boisko piłkarskie", "Wrocławska, Chrząstawa Mała"),
  k("Dąb Dobroszyce", "Dobroszyce", "DD", "Stadion Dąb Dobroszyce", "Kolejowa, Dobroszyce"),
  k("Sokół Marcinkowice", "Marcinkowice", "SM", "Boisko KS Sokół", "Sportowa 20, Marcinkowice"),
  k("AP Oleśnica", "Oleśnica", "AO", "Stadion Miejski im. Mirosława Mularczyka", "Brzozowa 5, Oleśnica"), // stadion: https://pl.wikipedia.org/wiki/Pogoń_Oleśnica (ten sam obiekt, Brzozowa 5)
  k("KS Boguszyce Osiedle", "Boguszyce", "KBO", "Boisko do piłki nożnej", "Boguszyce 141"),
  k("LZS Zbytowa", "Zbytowa", "LZ", "Boisko Sportowe w Zbytowej", "Zbytowa 13"),
  k("Skra Wojnowice", "Wojnowice", "SW3", "Wojnowice Arena", "Główna 15a, Wojnowice"),
  k("Polonia Miłoszyce", "Miłoszyce", "PM", "Boisko piłkarskie", "Wrocławska 30, Miłoszyce"),
  k("Widawa Kiełczów", "Kiełczów", "WK", "Boisko UKS Academy", "Leśna 3a, Kiełczów"),
  k("KS Gręboszyce", "Gręboszyce", "KG", "Boisko piłkarskie", "Gręboszyce 23"),
  k("Długołęka 2000", "Długołęka", "D2", "Boisko piłkarskie", "Południowa 27, Długołęka"),
  k("WKS Wilczyce", "Wilczyce", "WW4", "Boisko WKS Wilczyce", "Wrocławska, Wilczyce"),
  k("LZS Solniki Małe", "Solniki Małe", "LSM", "Boisko w Solnikach", "Solniki Małe 8a"),
];

// Decathlon Klasa A – Wrocław, grupa IV (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Wroclaw_IV/
export const DOL_A_WROCLAW4: KlubDane[] = [
  k("Galakticos Solna", "Solna", "GS", "Boisko LKS Galaktikos", "Parkowa, Solna"),
  k("GKS Kobierzyce", "Kobierzyce", "GK", "Stadion Sportowy", "Sportowa 28, Kobierzyce"),
  k("Energetyk Siechnice", "Siechnice", "ES", "Boiska Sportowe OSIR", "Sportowa, Siechnice"),
  k("Esthetic Ludów Śląski", "Ludów Śląski", "ELŚ", "Boisko piłkarskie", "Ludów Śląski 85"),
  k("KP Kobierzyce", "Kobierzyce", "KK", "Stadion Sportowy", "Sportowa 28, Kobierzyce"),
  k("Ślęża Sobótka", "Sobótka", "ŚS", "Stadion OSiR w Sobótce", "al. św. Anny 12, Sobótka"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-sob%C3%B3tce/stadion-67151.html
  k("LZS Stary Śleszów", "Stary Śleszów", "LSŚ", "Boisko sportowe Stary Śleszów", "Ślężna 5B, Stary Śleszów"),
  k("Zorza Zabardowice", "Zabardowice", "ZZ", "Boisko Zorzy Zabardowice", "Bażantowa, Zabardowice"),
  k("Moto Jelcz II Oława", "Oława", "MJO2", "Stadion Oławskiego Centrum Kultury Fizycznej", "Sportowa 1, Oława"), // stadion: https://pl.wikipedia.org/wiki/Moto_Jelcz_Oława
  k("Brochów Wrocław", "Wrocław", "BW", "Boisko KS Brochów", "Wiaduktowa 5, Wrocław"),
  k("MKS Siechnice", "Siechnice", "MS", "Stadion OSiR", "Księżnej Anny z Przemyślidów 6, Siechnice"),
  k("Polonia Jaszowice", "Jaszowice", "PJ", "Boisko LKS Polonia", "Sportowa 1, Jaszowice"),
  k("Czarni Sobocisko", "Sobocisko", "CS", "Stadion LKS Czarni Sobocisko", "Sobocisko"),
  k("Rapid Domaniów", "Domaniów", "RD", "Stadion Rapid Domaniów", "Sportowa 1, Domaniów"),
  k("KS Magnice", "Magnice", "KM", "Boisko piłkarskie w Magnicach", "Magnice"),
  k("GAP Ślęza Borów", "Borów", "GŚB", "Boisko sportowe KS Lider Borów", "Wrocławska 43, Borów"),
];

// Decathlon Klasa A – Legnica, grupa I (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Legnica_I/
export const DOL_A_LEGNICA1: KlubDane[] = [
  k("Piast Rzeczyca", "Rzeczyca", "PR", "Stadion Sports Field", "Kwielice 89"),
  k("Zamet Przemków", "Przemków", "ZP2", "Stadion MGKS Zamet", "Strzelecka 2, Przemków"),
  k("Zryw Kotla", "Kotla", "ZK2", "Teren rekreacyjno-sportowy", "Sportowa 4, Kotla"),
  k("Sparta Przedmoście", "Przedmoście", "SP", "Boisko Przedmoście", "Przedmoście"),
  k("GLKS Gaworzyce", "Gaworzyce", "GG", "Boisko Sportowe w Gaworzycach", "Szkolna 1, Gaworzyce"),
  k("Odra Chobienia", "Chobienia", "OC", "Stadion Wiejski", "Nadodrzańska 11a, Chobienia"),
  k("LZS Ostaszów", "Ostaszów", "LO", "Boisko LZS Ostaszów", "Ostaszów 33"),
  k("Dragon Jaczów", "Jaczów", "DJ", "Boisko WKS Dragon", "Obwodowa 2, Jaczów"),
  k("Kłos Moskorzyn", "Moskorzyn", "KM2", "Boisko KP LZS Kłos", "Moskorzyn"),
  k("Płomień Radwanice", "Radwanice", "PR2", "Boisko KS Płomień", "Ogrodowa, Radwanice"),
  k("Orzeł Czerna", "Czerna", "OC2", "Boisko Orzeł Czerna", "Czerna 34"),
  k("Zawisza Serby", "Serby", "ZS", "Boisko sportowe w Serbach", "Wałowa 13, Serby"),
  k("Orla Wąsosz", "Wąsosz", "OW2", "Stadion im. Józefa Stefaniaka w Wąsoszu", "Janusza Korczaka 10, Wąsosz"),
  k("Sokół II Jerzmanowa", "Jerzmanowa", "SJ2", "Stadion GKS Sokół", "Lipowa 6, Jerzmanowa"),
  k("Łagoszowia Łagoszów", "Łagoszów Mały", "ŁŁ", "Boisko Sportowe Łagoszów Mały", "Łagoszów Mały 44B"),
  k("Viktoria Borek", "Borek", "VB", "Stadion Piłkarski KP Victoria Borek", "Borek 52 B"),
];

// Decathlon Klasa A – Legnica, grupa II (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Legnica_II/
export const DOL_A_LEGNICA2: KlubDane[] = [
  k("Błękitni Koskowice", "Koskowice", "BK2", "Boisko LKS Błękitni", "Legnicka 85, Koskowice"),
  k("Orkan Szczedrzykowice", "Szczedrzykowice", "OS", "Boisko LKS Orkan", "Szczedrzykowice"),
  k("Górnik Lubin", "Lubin", "GL", "Stadion ZZPD Górnik", "Aleja Komisji Edukacji Narodowej 6, Lubin"),
  k("Rycerz Legnickie Pole", "Legnickie Pole", "RLP", "Boisko KS Legnickie Pole", "Zygmunta Krasińskiego 29, Legnickie Pole"),
  k("Iskra II Kochlice", "Kochlice", "IK3", "Stadion KS Iskra", "Sportowa 19, Kochlice"),
  k("Czarni Rokitki", "Rokitki", "CR", "Boisko LZS Czarni", "Szkolna, Rokitki"),
  k("KS Kłopotów-Osiek", "Kłopotów", "KKO", "Boisko Piłkarskie", "Kłopotów 26"),
  k("Chojnowianka II Chojnów", "Chojnów", "CC3", "Stadion Miejski w Chojnowie", "Małachowskiego 1, Chojnów"), // stadion: https://pl.wikipedia.org/wiki/Chojnowianka_Chojnów
  k("Platan Siedlce", "Siedlce", "PS", "Stadion sportowy Platan Siedlce", "Parkowa 6, Siedlce"),
  k("Dąb Stowarzyszenie Siedliska", "Siedliska", "DSS", "Boisko LZS Dąb-Stowarzyszenie", "Siedliska"),
  k("Odra Malczyce", "Malczyce", "OM2", "Stadion LKS Odra Malczyce", "Polna 36, Malczyce"),
  k("Arka Trzebnice", "Trzebnice", "AT", "Boisko sportowe", "Trzebnice 91"),
  k("Czarni Dziewin", "Dziewin", "CD", "Boisko LZS Czarni", "Dziewin"),
  k("Unia Miłoradzice", "Miłoradzice", "UM", "Stadion piłkarski Unia Miłoradzice", "Miłoradzice 74C"),
  k("Ikar Miłogostowice", "Miłogostowice", "IM", "Boisko Piłkarskie", "Miłogostowice"),
  k("Fortuna Obora", "Obora", "FO", "Boisko w Oborze", "Bursztynowa, Obora"),
];

// Decathlon Klasa A – Legnica, grupa III (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Legnica_III/
export const DOL_A_LEGNICA3: KlubDane[] = [
  k("Mewa Kunice", "Kunice", "MK", "Stadion LZS Mewa", "Słoneczna 2, Kunice"),
  k("Zakaczawie Legnica", "Legnica", "ZL", "Kompleks boisk piłkarskich", "Sportowców 1, Legnica"),
  k("Rodło Granowice", "Granowice", "RG", "Boisko Sportowe Rodło Granowice", "Granowice 21A"),
  k("Orzeł Zagrodno", "Zagrodno", "OZ", "Boisko KS Orzeł", "Zagrodno 52b"),
  k("Legsad Kościelec", "Kościelec", "LK3", "Boisko GLKS Legsad", "Janowice Duże"),
  k("Jaworzanka 1946 II Jawor", "Jawor", "J1J2", "Stadion Miejski w Jaworze", "Parkowa 8, Jawor"), // stadion: https://pl.wikipedia.org/wiki/Jaworzanka_Jawor
  k("Bazalt Piotrowice", "Piotrowice", "BP", "Boisko Męcinka", "Chełmiec 27"),
  k("Cicha Woda Tyniec Legnicki", "Tyniec Legnicki", "CWTL", "Boisko Sportowe Tyniec Legnicki", "Tyniec Legnicki"),
  k("Park Targoszyn", "Targoszyn", "PT3", "Stadion piłkarski klubu Park Targoszyn", "Targoszyn 104"),
  k("Górnik II Złotoryja", "Złotoryja", "GZ2", "Stadion ZKS Górnik Złotoryja", "Sportowa 7, Złotoryja"), // stadion: OSM https://www.openstreetmap.org/way/193530863
  k("LZS Lipa", "Lipa", "LL", "Boisko LZS Lipa", "Lipa Jaworska 69"),
  k("Rataj Paszowice", "Paszowice", "RP", "Boisko Sportowe w Paszowicach", "Paszowice 137"),
  k("Wilki Różana", "Różana", "WR", "Boisko Sportowe Wilki Arena", "Różana 56"),
  k("Kaczawa Bieniowice", "Bieniowice", "KB", "Stadion KS Kaczawa", "Bieniowice 15A"),
  k("Huragan Proboszczów", "Proboszczów", "HP", "Stadion Huragan Proboszczów", "Proboszczów"),
  k("Zryw Stary Łom", "Stary Łom", "ZSŁ", "Stadion sportowy w Starym Łomie", "Stary Łom 43"),
];

// Decathlon Klasa A – Wałbrzych, grupa I (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Walbrzych_I/
export const DOL_A_WALBRZYCH1: KlubDane[] = [
  k("Grom Witków", "Witków", "GW3", "Boisko LKS Grom", "Witków 42"),
  k("Unia Jaroszów", "Jaroszów", "UJ", "Stadion Unia Jaroszów", "Jaroszów 130"),
  k("Górnik II Wałbrzych", "Wałbrzych", "GW4", "Stadion 1000-lecia", "Ratuszowa 6, Wałbrzych"),
  k("KS Walim", "Walim", "KW", "Boisko KS Walim", "Cmentarna, Walim"),
  k("Skalnik Czarny Bór", "Czarny Bór", "SCB", "Stadion Melafir Czarny Bór", "Czarny Bór"),
  k("KS Stanowice", "Stanowice", "KS", "Boisko KS Herbapol", "Strzegomska, Stanowice"),
  k("Gwarek Wałbrzych", "Wałbrzych", "GW5", "Stadion KP Gwarek", "Jagiellońska 24, Wałbrzych"),
  k("Błękitni Słotwina", "Słotwina", "BS2", "Boisko w Słotwinie", "Słotwina 63K"),
  k("Czarni Wałbrzych", "Wałbrzych", "CW", "Stadion Stare Zagłębie", "Jarosława Dąbrowskiego 21a, Wałbrzych"),
  k("Silesia Żarów", "Żarów", "SŻ", "Miejski Stadion Sportowy w Żarowie", "Zamkowa 2, Żarów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-sportowy-w-%C5%BCarowie/stadion-24285.html
  k("Victoria Świebodzice", "Świebodzice", "VŚ", "Stadion Miejski im. Ludwika Paluszaka", "Sportowa 15, Świebodzice"),
  k("Nysa Kłaczyna", "Kłaczyna", "NK2", "Nysa Kłaczyna - boisko piłkarskie", "Kłaczyna"),
  k("AKS II Strzegom", "Strzegom", "AS2", "Stadion OSiR w Strzegomiu", "Mickiewicza 2, Strzegom"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-strzegomiu/stadion-19372.html
  k("Iskra Witków Śląski", "Witków Śląski", "IWŚ", "Stadion LZS Iskra", "Witków Śląski 13"),
  k("Sudety Dziećmorowice", "Dziećmorowice", "SD", "Boisko LZS Sudety", "Sienkiewicza 38a, Dziećmorowice"),
  k("Podgórze Wałbrzych", "Wałbrzych", "PW4", "Boisko KP Podgórze", "Nowy Dom 151, Wałbrzych"),
];

// Decathlon Klasa A – Wałbrzych, grupa II (15) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Walbrzych_II/
export const DOL_A_WALBRZYCH2: KlubDane[] = [
  k("Piławianka Piława Górna", "Piława Górna", "PPG", "Stadion Miejski", "Piastowska 15, Piława Górna"),
  k("Zieloni Łagiewniki", "Łagiewniki", "ZŁ", "Boisko LKS Zieloni", "Sportowa, Łagiewniki"),
  k("Płomień Makowice", "Makowice", "PM2", "Boisko LKS Płomień", "Makowice 12"),
  k("Kłos Lutomia", "Lutomia Górna", "KL2", "Boisko LKS Kłos", "Lutomia Górna 5"),
  k("Ślęża Ciepłowody", "Ciepłowody", "ŚC", "Boisko LKS Ślęża", "Sportowa 7, Ciepłowody"),
  k("Zamek II Kamieniec Ząbkowicki", "Kamieniec Ząbkowicki", "ZKZ2", "Stadion GLKS Zamek", "Złotostocka 7, Kamieniec Ząbkowicki"),
  k("Pogoń Pieszyce", "Pieszyce", "PP2", "Stadion Miejski w Pieszycach", "Władysława Hermana 4, Pieszyce"), // stadion: https://pl.wikipedia.org/wiki/Pogoń_Pieszyce
  k("LKS Dobrocin", "Dobrocin", "LD3", "Boisko LKS Dobrocin", "Kościuszki 14a, Dobrocin"),
  k("Cukrownik Pszenno", "Pszenno", "CP", "Boisko LKS Cukrownik", "Kolejowa 1, Pszenno"),
  k("STEP Tąpadła-Wiry", "Wiry", "STW", "Boisko w Wiry", "Wiry 10C"), // stadion: europlan-online.de https://www.europlan-online.de/boisko-w-wiry/stadion-68022.html
  k("Zjednoczeni II Żarów", "Żarów", "ZŻ2", "Miejski Stadion Sportowy w Żarowie", "Zamkowa 2, Żarów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-sportowy-w-%C5%BCarowie/stadion-24285.html
  k("LZS Break Farm Roztocznik", "Roztocznik", "LBFR", "Boisko LZS Roztocznik", "Roztocznik 48b"),
  k("Sudety Kątki", "Kątki", "SK", "Boisko LKS Sudety", "Kątki 6B"),
  k("Piast Jaźwina", "Jaźwina", "PJ2", "Boisko Piłkarskie w Jaźwinie", "Jaźwina 75"),
  k("Orzeł Piława Dolna", "Piława Dolna", "OPD", "Boisko Piłkarskie Orzeł Piława Dolna", "Spacerowa 22B, Piława Dolna"),
];

// Decathlon Klasa A – Wałbrzych, grupa III (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Walbrzych_III/
export const DOL_A_WALBRZYCH3: KlubDane[] = [
  k("Kryształ Stronie Śląskie", "Stronie Śląskie", "KSŚ", "Stadion Kryształu", "Sportowa 3, Stronie Śląskie"), // stadion: https://pl.wikipedia.org/wiki/Kryształ_Stronie_Śląskie
  k("Burza Dzikowiec", "Dzikowiec", "BD", "LZS Arena", "Dzikowiec 143"),
  k("Polonia Bystrzyca Kłodzka", "Bystrzyca Kłodzka", "PBK", "Stadion Miejski", "Mickiewicza 14, Bystrzyca Kłodzka"),
  k("Zjednoczeni Ścinawka Średnia", "Ścinawka Średnia", "ZŚŚ", "Zespół Sportowo-Rekreacyjny", "Mickiewicza 1, Ścinawka Średnia"),
  k("Śnieżnik Domaszków", "Domaszków", "ŚD", "Stadion LZS Śnieżnik", "Międzyleska 37, Domaszków"),
  k("Unia Bardo", "Bardo", "UB", "Stadion KS Unia", "Kolejowa 12, Bardo"),
  k("Orlęta Krosnowice", "Krosnowice", "OK2", "Stadion GLKS Orlęta", "Fabryczna 10, Krosnowice"),
  k("Włókniarz Kudowa Zdrój", "Kudowa-Zdrój", "WKZ", "Stadion Miejski", "Nad Potokiem 14a, Kudowa-Zdrój"),
  k("Perła Płonica", "Płonica", "PP3", "Boisko KS Perła", "Płonica"),
  k("Trojan Lądek Zdrój", "Lądek-Zdrój", "TLZ", "Stadion KS Trojan", "Kłodzka 45, Lądek-Zdrój"),
  k("Polonia Ząbkowice Śląskie", "Ząbkowice Śląskie", "PZŚ", "Stadion OSiR", "Kusocińskiego 17, Ząbkowice Śląskie"),
  k("ATS Wojbórz", "Wojbórz", "AW", "Boisko ATS Wojbórz", "Wojbórz"),
  k("Zamek Trzebieszowice", "Trzebieszowice", "ZT", "Stadion LKS Zamek", "Trzebieszowice 150"),
  k("Sparta Stary Waliszów", "Stary Waliszów", "SSW", "Stadion LZS Sparta", "Stary Waliszów 91"),
  k("KS Polanica-Zdrój", "Polanica-Zdrój", "KPZ", "Stadion Miejski", "Sportowa 7, Polanica-Zdrój"),
  k("Pogoń Duszniki-Zdrój", "Duszniki-Zdrój", "PDZ", "Stadion im. K. Górskiego", "Wojska Polskiego 41, Duszniki-Zdrój"),
];

// Decathlon Klasa A – Jelenia Góra, grupa I (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Jelenia_Gora_I/
export const DOL_A_JELENIAGORA1: KlubDane[] = [
  k("Halniak Miłków", "Miłków", "HM", "Stadion w Miłkowie", "Miłków"),
  k("KS II Łomnica", "Łomnica", "KŁ3", "Stadion sportowy", "Kolejowa 20, Łomnica"),
  k("Pogoń Świerzawa", "Świerzawa", "PŚ", "Stadion KS Pogoń", "Kusocińskiego, Świerzawa"),
  k("Lotnik Jeżów Sudecki", "Jeżów Sudecki", "LJS", "Boisko Gminne", "Sportowa 13, Jeżów Sudecki"),
  k("Orzeł Lubawka", "Lubawka", "OL2", "Stadion MKS Orzeł", "Przyjaciół Żołnierza 6a, Lubawka"),
  k("Lechia Piechowice", "Piechowice", "LP", "Stadion Piechowickiego Klubu Sportowego Lechia Piechowice", "Jeleniogórska 3, Piechowice"), // stadion: OSM https://www.openstreetmap.org/way/615630617
  k("Włókniarz Chełmsko Śląskie", "Chełmsko Śląskie", "WCŚ", "Boisko w Błażejowie", "Błażejów 162"),
  k("KS Maciejowa", "Maciejowa", "KM3", "Boisko KS Maciejowa", "Kaczawska, Maciejowa"),
  k("Orzeł Mysłakowice", "Mysłakowice", "OM3", "Stadion KS Orzeł", "Śląska 7/9, Mysłakowice"),
  k("Bóbr Marciszów", "Marciszów", "BM2", "Boisko LKS Bóbr", "Szkolna 6, Marciszów"),
  k("Pagaz Krzeszów", "Krzeszów", "PK", "Pagaz Arena", "Sportowa, Krzeszów"),
  k("Czarni Przedwojów", "Przedwojów", "CP2", "Stadion Przedwojów", "Przedwojów 43A"),
  k("KS Wojcieszyce/Szklarska Poręba", "Wojcieszyce", "KWSP", "Stadion KS Wojcieszyce", "Uzdrowiskowa 7, Wojcieszyce"),
];

// Decathlon Klasa A – Jelenia Góra, grupa II (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Jelenia_Gora_II/
export const DOL_A_JELENIAGORA2: KlubDane[] = [
  k("Granica Bogatynia", "Bogatynia", "GB2", "Stadion MKS Granica", "Sportowa 8a, Bogatynia"),
  k("Olsza Olszyna Lubańska", "Olszyna", "OOL", "Boisko OKS Olsza", "Wolności, Olszyna"),
  k("Gryf Gryfów Śląski", "Gryfów Śląski", "GGŚ", "Stadion Miejski im. Noela Wolnego", "Jeleniogórska 7A, Gryfów Śląski"),
  k("Czarni Lwówek Śląski", "Lwówek Śląski", "CLŚ", "Stadion LKS Czarni", "Tadeusza Kościuszki 3, Lwówek Śląski"),
  k("Fatma Pobiedna", "Pobiedna", "FP", "Boisko LZS Fatma Pobiedna", "Strzelecka 15A, Pobiedna"),
  k("Cosmos Radzimów", "Radzimów", "CR2", "Boisko KS Cosmos", "Radzimów"),
  k("Łużyce II Lubań", "Lubań", "ŁL2", "Stadion Miejski w Lubaniu", "Ludowa 2, Lubań"), // stadion: https://pl.wikipedia.org/wiki/Łużyce_Lubań
  k("Błękitni Studniska Dolne", "Studniska Dolne", "BSD", "Boisko im. Młodego Piłkarza w Studniskach Dolnych", "Studniska Dolne 170"),
  k("LZS Korona Radostów", "Radostów Średni", "LKR", "Boisko LZS Radostów Średni", "Radostów Średni"),
  k("Piast Zawidów", "Zawidów", "PZ", "Stadion Miejski w Zawidowie", "Wilcza 14, Zawidów"),
  k("Nysa II Zgorzelec", "Zgorzelec", "NZ2", "Stadion Miejski im. Józefa Wiatrowskiego", "Maratońska 1, Zgorzelec"), // stadion: https://pl.wikipedia.org/wiki/Nysa_Zgorzelec
  k("Iskra Łagów (k. Zgorzelca)", "Łagów", "IŁZ", "Stadion KS Iskra", "Sportowa 1, Łagów"),
  k("GLKS Jeżów Sudecki-Czernica", "Czernica", "GJSC", "Boisko piłkarskie w Czernicy", "Czernica 88A"),
  k("Zryw Ubocze", "Ubocze", "ZU", "Boisko Zrywu Ubocze", "Ubocze"),
];

// Decathlon Klasa A – Jelenia Góra, grupa III (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_A/Jelenia_Gora_III/
export const DOL_A_JELENIAGORA3: KlubDane[] = [
  k("GKS Warta Bolesławiecka", "Warta Bolesławiecka", "GWB", "Stadion Wiejski", "Warta Bolesławiecka 29b"),
  k("Sparta Zebrzydowa", "Zebrzydowa", "SZ2", "LKS Sparta Zebrzydowa", "Zebrzydowa 154C"),
  k("Hutnik Pieńsk", "Pieńsk", "HP2", "Stadion Miejski", "Szkolna 14, Pieńsk"),
  k("GKS Iwiny", "Iwiny", "GI", "Boisko piłkarskie - II osiedle Iwiny", "Iwiny"),
  k("Kolonia Bolesławiec", "Bolesławiec", "KB2", "Boisko Kolonia Bolesławiec", "Topolowa 24, Bolesławiec"),
  k("KS Stare Jaroszowice", "Stare Jaroszowice", "KSJ", "Boisko KS Stare Jaroszowice", "Stare Jaroszowice"),
  k("Victoria Ruszów", "Ruszów", "VR", "Stadion KS Victoria", "Leśna 5a, Ruszów"),
  k("WKS Żarki Średnie", "Żarki Średnie", "WŻŚ", "Boisko WKS Żarki Średnie", "Żarki Średnie 66"),
  k("GKS Tomaszów Bolesławiecki", "Tomaszów Bolesławiecki", "GTB", "Stadion GKS Tomaszów Bolesławiecki", "Tomaszów Bolesławiecki 100 A"),
  k("LKS Ocice", "Ocice", "LO2", "Boisko LZS Ocice", "Ocice 55"),
  k("Piast Wykroty", "Wykroty", "PW5", "Boisko KS Piast", "Wykroty"),
  k("Łazek Pisarzowice", "Pisarzowice", "ŁP", "Stadion LZS \"Łazek\"", "Pisarzowice 131"),
  k("LKS Mierzwin", "Mierzwin", "LM", "LKS Mierzwin", "Mierzwin 26C"),
];

// Keeza Klasa B – Wrocław, grupa I (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_I/
export const DOL_B_WROCLAW1: KlubDane[] = [
  k("Bresna Brzeźno", "Brzeźno", "BB3", "Boisko KS Bresna", "Brzeźno"),
  k("KS Brzeg Dolny", "Brzeg Dolny", "KBD", "Stadion Miejski w Brzegu Dolnym", "Kolejowa 1, Brzeg Dolny"), // stadion: OSM https://www.openstreetmap.org/way/243606536
  k("Kometa Krzelów", "Krzelów", "KK2", "Stadion Kometa Krzelów", "Krzelów"),
  k("KS Piotrkowice", "Piotrkowice", "KP", "Boisko KS Piotrkowice", "Piotrkowice 16C"),
  k("Pogoń Wińsko", "Wińsko", "PW6", "Boisko sportowe Pogoń Wińsko", "Wińsko"),
  k("Sokół Wielka Lipa", "Wielka Lipa", "SWL", "Stadion LKS Sokół", "Wielka Lipa"),
  k("Kusy Pogalewo Wielkie", "Pogalewo Wielkie", "KPW", "Boisko WKS Kusy", "Pogalewo Wielkie 12h"),
  k("Sparta Miłcz", "Miłcz", "SM2", "Boisko KS Sparta", "Miłcz"),
  k("Zryw Głębowice", "Głębowice", "ZG", "Stadion Zrywu Głębowice im. Kaki", "Głębowice 10"),
  k("Olimpia Godzięcin", "Godzięcin", "OG", "Boisko sportowe w Godzięcinie", "Godzięcin"),
  k("Dąb Kuraszków", "Kuraszków", "DK", "Boisko piłkarskie w Kuraszkowie", "Dębowa, Kuraszków"),
  k("Odra Uraz", "Uraz", "OU", "Boisko Piłkarskie LZS Uraz", "Brzeska 1, Uraz"),
  k("Start Bychowo", "Bychowo", "SB", "Boisko START Bychowo", "Bychowo 88"),
];

// Keeza Klasa B – Wrocław, grupa II (16) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_II/
export const DOL_B_WROCLAW2: KlubDane[] = [
  k("Barycz III Sułów", "Sułów", "BS3", "Stadion LKS Barycz", "Polna 2, Sułów"),
  k("KS Łazy Wielkie", "Łazy Wielkie", "KŁW", "Boisko Klubu Sportowego Łazy", "Łazy Wielkie 31A"),
  k("Sparta Górka", "Górka", "SG2", "Stadion Miejski w Miliczu", "Powstańców Wielkopolskich 5, Milicz"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-miliczu/stadion-82898.html
  k("KS Postolin", "Postolin", "KP2", "Boisko sportowe \"El Catedral\"", "Postolin"),
  k("Orla Korzeńsko", "Korzeńsko", "OK3", "Stadion ULKS Orla Korzeńsko", "Kolejowa 14, Korzeńsko"),
  k("Płomień Brzyków", "Brzyków", "PB", "Stadion Sportowy Promień Brzyków", "Brzyków"),
  k("Sokół Kaszowo", "Kaszowo", "SK2", "Boisko Kaszowo", "Kaszowo"),
  k("Sokół Ujeździec Wielki", "Ujeździec Wielki", "SUW", "Boisko w Ujeźdźcu Wielkim", "Ujeździec Wielki"),
  k("Masłovia Masłów", "Masłów", "MM", "Boisko Masłowia Masłów", "Masłów"),
  k("Pirania Radziądz", "Radziądz", "PR3", "Stadion Piranii Radziądz", "Szkolna 18, Radziądz"),
  k("KS Krościna Wielka", "Krościna Wielka", "KKW2", "Boisko KS Krościna Wielka", "Krościna Wielka 50"),
  k("Sokół Ujeździec Mały", "Ujeździec Mały", "SUM", "Boisko Sokół Ujeździec Mały", "Ujeździec Mały"),
  k("Błękitni Pawłów Trzebnicki", "Pawłów Trzebnicki", "BPT", "Boisko w Pawłowie Trzebnickim", "Pawłów Trzebnicki"),
  k("Feniks Krośnice", "Krośnice", "FK", "Boisko w Krośnicach", "Sportowa 1, Krośnice"),
  k("Orzeł II Prusice", "Prusice", "OP3", "Boisko MKS Orzeł", "Powstańców Śląskich 18, Prusice"),
  k("Orzeł Biedaszków Wielki", "Biedaszków Wielki", "OBW", "Boisko Sportowe Brzezie", "Brzezie"),
];

// Keeza Klasa B – Wrocław, grupa III (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_III/
export const DOL_B_WROCLAW3: KlubDane[] = [
  k("Dąb Pruszowice", "Pruszowice", "DP", "Dąb Arena - Boisko Dąb Pruszowice", "Lawendowa, Pruszowice"),
  k("Olimpia Bukowinka", "Bukowinka", "OB", "Stadion Olimpia Bukowinka", "Bukowinka 8"),
  k("Pogoń Syców", "Syców", "PS2", "Boisko SKS Pogoń", "Kościelna 20, Syców"),
  k("Iskra Pasikurowice", "Pasikurowice", "IP", "Boisko sportowe w Pasikurowicach", "Lipowa 12, Pasikurowice"),
  k("Grom Szczodrów", "Szczodrów", "GS2", "Boisko Szczodrów", "Drogoszowice 17, Szczodrów"),
  k("Widawa Stradomia", "Stradomia Wierzchnia", "WS", "Stadion - boisko sportowe Widawa Stradomia", "Sportowa, Stradomia Wierzchnia"),
  k("KS Świerzna", "Świerzna", "KŚ", "Boisko Na Świerznej", "Świerzna 15n"),
  k("Piast Dobrzeń", "Dobrzeń", "PD", "Boisko piłkarskie LZS Piast Dobrzeń", "Dobrzeń"),
  k("Burza Godzieszowa", "Godzieszowa", "BG2", "Boisko piłkarskie - Burza Godzieszowa", "Godzieszowa 23"),
  k("Sokół Sokołowice", "Sokołowice", "SS4", "Boisko Piłkarskie SOKÓŁ Sokołowice", "Sokołowice 40"),
  k("Polonia Grabowno Wielkie", "Grabowno Wielkie", "PGW", "Boisko sportowe Grabowno Wielkie", "Grabowno Wielkie 139"),
  k("Orzeł II Pawłowice", "Wrocław", "OP4", "MCS Pawłowice", "Pawłowicka 25, Wrocław"),
  k("AP II Oleśnica", "Oleśnica", "AO2", "Stadion Miejski im. Mirosława Mularczyka", "Brzozowa 5, Oleśnica"), // stadion: https://pl.wikipedia.org/wiki/Pogoń_Oleśnica (ten sam obiekt, Brzozowa 5)
];

// Keeza Klasa B – Wrocław, grupa IV (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_IV/
export const DOL_B_WROCLAW4: KlubDane[] = [
  k("GKS II Mirków/Długołęka", "Mirków", "GMD2", "Boisko GKS Mirków", "Kiełczowska, Mirków"),
  k("Borowianka Borowa", "Borowa", "BB4", "Boisko UKS Academy", "Leśna 3a, Kiełczów"),
  k("KS Dziadowa Kłoda", "Dziadowa Kłoda", "KDK", "Boisko Sportowe GKS Dziadowa Kłoda", "Sycowska 22, Dziadowa Kłoda"),
  k("Piast Nadolice", "Nadolice Wielkie", "PN", "Boisko Sportowe w Nadolicach Wielkich", "Rzeczna, Nadolice Wielkie"),
  k("KS Minkowice Oławskie", "Minkowice Oławskie", "KMO", "Stadion Huraganu Minkowice Oławskie", "Kolejowa, Minkowice Oławskie"),
  k("Zalesie Wójcice", "Wójcice", "ZW2", "Boisko Klubu Sportowego Zalesie Wójcice", "Wójcice"),
  k("Widawa Bierutów", "Bierutów", "WB", "Boisko miejskie", "Namysłowska 11, Bierutów"),
  k("WKS Ligota Wielka", "Ligota Wielka", "WLW", "WKS Ligota Wielka", "Ligota Wielka 14b"),
  k("GKS Kątna", "Kątna", "GK2", "Boisko do piłki nożnej w Kątnej", "Kątna 30"),
  k("KS Dobroszów", "Dobroszów", "KD", "Boisko piłkarskie", "Rzemieślnicza 6A, Januszkowice"),
  k("Burza Dębina", "Dębina", "BD2", "Stadion Burzy Dębina", "Główna 27, Dębina"),
  k("Wilk Długołęka", "Długołęka", "WD", "Boisko UKS Academy", "Leśna 3a, Kiełczów"),
  k("Błękitni Krzeczyn", "Krzeczyn", "BK3", "Obiekt Sportowy Gminy Oleśnica", "Krzeczyn 61"),
  k("Piast Miłocice", "Miłocice", "PM3", "Boisko Sportowe Piasta Miłocice", "Główna 1, Miłocice"),
];

// Keeza Klasa B – Wrocław, grupa V (11) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_V/
export const DOL_B_WROCLAW5: KlubDane[] = [
  k("Burza Bystrzyca", "Bystrzyca", "BB5", "Boisko LKS Burza", "Lipowa 18, Bystrzyca"),
  k("Orzeł Święta Katarzyna", "Święta Katarzyna", "OŚK", "Boisko Święta Katarzyna", "Żernicka, Święta Katarzyna"),
  k("Lotos Gaj Oławski", "Gaj Oławski", "LGO", "Boisko Sportowe w Gaju Oławskim", "Gaj Oławski 34"),
  k("Jankowianka Wierzbno", "Wierzbno", "JW", "Boisko sportowe Wierzbno", "Wierzbno"),
  k("Zorza Niemil", "Niemil", "ZN", "Boisko Sportowe w Niemilu", "Niemil"),
  k("Sokół II Marcinkowice", "Marcinkowice", "SM3", "Boisko KS Sokół", "Sportowa 20, Marcinkowice"),
  k("Szaluna Zębice", "Zębice", "SZ3", "Boisko Szaluna Zębice", "Zębice 23a"),
  k("Błękitni Siedlce", "Siedlce", "BS4", "LKS Siedlce Siedlce", "Siedlce 6A"),
  k("Odra Kotowice", "Kotowice", "OK4", "Boisko Odra Kotowice", "Kolejowa 4, Kotowice"),
  k("Polonia Godzikowice", "Godzikowice", "PG3", "BOISKO PIŁKARSKIE KLUBU POLONIA GODZIKOWICE", "Sportowa, Godzikowice"),
  k("Burza Chwalibożyce", "Chwalibożyce", "BC", "Boisko Sportowe we Chwalibożycach", "Chwalibożyce 2"),
];

// Keeza Klasa B – Wrocław, grupa VI (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_VI/
export const DOL_B_WROCLAW6: KlubDane[] = [
  k("Strzelinianka II Strzelin", "Strzelin", "SS5", "Stadion Miejski", "Stefana Okrzei 14, Strzelin"),
  k("LKS Brożec", "Brożec", "LB", "Boisko LKS Brożec", "Brożec"),
  k("Kwarcyt Jegłowa", "Jegłowa", "KJ", "Stadion KS Kwarcyt Jegłowa", "Sportowa, Jegłowa"),
  k("Starter/Orzeł Biały Kościół", "Biały Kościół", "SOBK", "Boisko Sportowe w Białym Kościele", "Szkolna 2, Biały Kościół"),
  k("Ognisko Przeworno", "Przeworno", "OP5", "LUDOWY KLUB SPORTOWY \"OGNISKO\" PRZEWORNO", "Kolejowa 4C, Przeworno"),
  k("Zryw Chociwel", "Chociwel", "ZC", "Boisko sportowe KS Zryw Chociwel", "Chociwel"),
  k("KS Kurów", "Kurów", "KK3", "Boisko Kurów", "Kurów"),
  k("Świteź Wiązów", "Wiązów", "ŚW2", "Stadion sportowy", "Ignacego Daszyńskiego 50, Wiązów"),
  k("Gromnik Kuropatnik", "Kuropatnik", "GK3", "Ludowy Klub Sportowy Gromnik Kuropatnik", "Strzelińska 20, Kuropatnik"),
  k("KP Borek Strzeliński", "Borek Strzeliński", "KBS", "Stadion Borek Strzeliński", "Szklarniana, Borek Strzeliński"),
  k("Feniks Pławna", "Pławna", "FP2", "Boisko w Pławnej", "Pławna"),
  k("Iskra Janówek", "Janówek", "IJ", "Boisko Sportowe w Janówku", "Janówek"),
];

// Keeza Klasa B – Wrocław, grupa VII (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_VII/
export const DOL_B_WROCLAW7: KlubDane[] = [
  k("WKS II Wierzbice", "Wierzbice", "WW5", "Boisko WKS Wierzbice", "Tarnopolska 21, Wierzbice"),
  k("Orzeł Sadowice", "Sadowice", "OS2", "Boisko GKS Sadowice", "Nowe Osiedle 8, Sadowice"),
  k("KS Pustków Wilczkowski", "Pustków Wilczkowski", "KPW2", "Boisko piłkarskie", "Wrocławska 20, Pustków Wilczkowski"),
  k("LKS Sadków", "Sadków", "LS", "Stadion piłkarski LKS Sadków", "Boiskowa, Sadków"),
  k("Polonia Jaksonów", "Jaksonów", "PJ3", "Boisko Sportowe Jaksonów", "Wrocławska 1, Jaksonów"),
  k("Tarant Krzyżowice", "Krzyżowice", "TK", "Boisko KP Tarant Krzyżowice", "Główna 18, Krzyżowice"),
  k("KP II Kobierzyce", "Kobierzyce", "KK4", "Stadion Sportowy", "Sportowa 28, Kobierzyce"),
  k("Czarni Kondratowice", "Kondratowice", "CK", "Gminny Klub Sportowy Czarni Kondratowice", "Długa 22, Kondratowice"),
  k("Wicher Domasław", "Domasław", "WD2", "Boisko piłkarskie", "Sportowa 1, Kobierzyce"),
  k("GLKS Mietków", "Mietków", "GM2", "Stadion sportowy Mietków", "Bystrzycka, Mietków"),
  k("Sparta Pustków Żurawski", "Pustków Żurawski", "SPŻ", "Boisko w Pustkowie Żurawskim", "Kolejowa 48, Pustków Żurawski"),
  k("KP II Kąty Wrocławskie", "Kąty Wrocławskie", "KKW3", "Stadion Kąty Wrocławskie", "Zwycięstwa, Kąty Wrocławskie"),
  k("KS Piotrowice", "Piotrowice", "KP3", "Boisko Piłkarskie KS Piotrowice", "Piotrowice-Osiedle 42"),
  k("Zachód Sobótka", "Sobótka", "ZS2", "Boisko KS Zachód", "Polna 9, Sobótka"),
];

// Keeza Klasa B – Wrocław, grupa VIII (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_VIII/
export const DOL_B_WROCLAW8: KlubDane[] = [
  k("Piast II Żerniki", "Wrocław", "PŻ4", "Stadion OLKS Piast", "Osiniecka 9, Wrocław"),
  k("Parasol II Wrocław", "Wrocław", "PW7", "Stadion MKS Parasol", "Lotnicza 72, Wrocław"),
  k("Spartan Marszowice", "Marszowice", "SM4", "Boisko KS Spartan Marszowice", "Jerzego Łanowskiego, Marszowice"),
  k("Vamos II Wrocław", "Wrocław", "VW2", "MCS Pawłowice", "Pawłowicka 25, Wrocław"),
  k("Maślice Wrocław", "Wrocław", "MW3", "Stadion MOSiR", "Kosmonautów 316, Wrocław"),
  k("Błękitni Jerzmanowo", "Wrocław", "BJ", "Boisko KS Błękitni Jerzmanowo", "Gałowska 12, Wrocław"),
  k("Orzeł Bukówek", "Bukówek", "OB2", "Boisko piłkarskie Bukówek", "Bukówek"),
  k("Zjednoczeni Łowęcice", "Łowęcice", "ZŁ2", "Boisko LZS Zjednoczeni", "Łowęcice 25"),
  k("Sporting Wrocław", "Wrocław", "SW4", "Boisko sportowe Centrum Sportu Trawowa", "Zagony 67, Wrocław"),
  k("Rules Piersno", "Piersno", "RP2", "Boisko Rules Piersno", "Piersno 47"),
  k("Gmina II Miękinia", "Miękinia", "GM3", "Boisko KS Pogoń", "Szkolna 2, Miękinia"),
  k("PFA Wrocław", "Wrocław", "PW8", "Boisko AWF", "Ignacego Jana Paderewskiego 35, Wrocław"),
  k("Athletic Wrocław", "Wrocław", "AW2", "Boisko Piłkarskie „Ołtaszyn”", "Bartłomieja Strachowskiego 53, Wrocław"),
  k("Wulkan Ogrodnica", "Ogrodnica", "WO", "Boisko sportowe w Ogrodnicy", "Ogrodnica 21A"),
];

// Keeza Klasa B – Wrocław, grupa IX (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Wroclaw_IX/
export const DOL_B_WROCLAW9: KlubDane[] = [
  k("MKS Sołtysowice", "Wrocław", "MS2", "Stadion Zakrzów", "Niepodległości 6, Wrocław"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-mcs-zakrz%25F3w/stadion-33069.html
  k("Grom Kryniczno - Ligota Piękna", "Ligota Piękna", "GKLP", "Płomień Wisznia Mała", "Szkolna 51, Wisznia Mała"),
  k("Różanka Wrocław", "Wrocław", "RW", "Stadion Zakrzów", "Niepodległości 6, Wrocław"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-mcs-zakrz%25F3w/stadion-33069.html
  k("Błyskawica Szewce", "Szewce", "BS5", "LZS Błyskawica Szewce", "Sportowa 1, Szewce"),
  k("Wratislavia II Wrocław", "Wrocław", "WW6", "Stadion MKP Wratislavia", "Gitarowa 1, Wrocław"),
  k("Silesia Szymanów", "Szymanów", "SS6", "Boisko KS Silesia Szymanów", "Lotnicza, Szymanów"),
  k("Płomień Wisznia Mała", "Wisznia Mała", "PWM", "Płomień Wisznia Mała", "Szkolna 51, Wisznia Mała"),
  k("KP Śliwice", "Śliwice", "KŚ2", "Boisko piłkarskie w Śliwicach", "Śliwice 15A"),
  k("Augustyn Wrocław", "Wrocław", "AW3", "Stadion Oławka", "Na Niskich Łąkach 8, Wrocław"),
  k("Tomtex Widawa II Wrocław", "Wrocław", "TWW2", "Stadion Osiedlowy", "Kominiarska 68, Wrocław"),
  k("Karłowice Wrocław", "Wrocław", "KW2", "Stadion Sportowy Sołtysowice", "Sołtysowicka 68, Wrocław"),
  k("Sparta II Wrocław", "Wrocław", "SW5", "Stadion Sztabowa", "Sztabowa 101, Wrocław"),
  k("Tartak Wrocław", "Wrocław", "TW", "Boisko KS Brochów", "Wiaduktowa 5, Wrocław"),
  k("Unia Wrocław", "Wrocław", "UW", "MCS Pawłowice", "Pawłowicka 25, Wrocław"),
];

// Keeza Klasa B – Legnica, grupa I (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Legnica_I/
export const DOL_B_LEGNICA1: KlubDane[] = [
  k("Sparta II Grębocice", "Grębocice", "SG3", "Stadion KS Sparta", "Szkolna 5, Grębocice"),
  k("Odra Grodziec Mały", "Grodziec Mały", "OGM", "Boisko LZS Odra", "Grodziec Mały 88"),
  k("Perła Potoczek", "Potoczek", "PP4", "Boisko Sportowe Potoczek", "Gaiki"),
  k("Orzeł Szlichtyngowa", "Szlichtyngowa", "OS3"),
  k("Pogoń II Góra", "Góra", "PG4", "Stadion Ośrodka Kultury Fizycznej w Górze", "Sportowa 1, Góra"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-o%2526%2523347rodka-kultury-fizycznej-w-g%25F3rze/stadion-58442.html
  k("LZS Koźlice", "Koźlice", "LK4", "Stadion LZS Koźlice", "Koźlice"),
  k("Piast II Rzeczyca", "Rzeczyca", "PR4", "Boisko Sportowe Piast Rzeczyca", "Rzeczyca 1"),
  k("Victoria Siciny", "Siciny", "VS", "Boisko Victoria Siciny", "Siciny (DW305)"),
  k("KS Kłobuczyn", "Kłobuczyn", "KK5", "Boisko KS Kłobuczyn", "Kłobuczyn"),
  k("Zryw II Kotla", "Kotla", "ZK3", "Teren rekreacyjno-sportowy", "Sportowa 4, Kotla"),
  k("Mieszko Ruszowice", "Ruszowice", "MR", "Stadion Wiejski", "Tęczowa 21, Ruszowice"),
  k("Iskra Nielubia", "Nielubia", "IN", "Stadion Iskry Nielubia", "Nielubia"),
];

// Keeza Klasa B – Legnica, grupa II (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Legnica_II/
export const DOL_B_LEGNICA2: KlubDane[] = [
  k("Iskra II Księginice", "Księginice", "IK4", "Boisko LKS Iskra Księginice", "Księginice 46a"),
  k("LZS II Komorniki (k. Polkowic)", "Komorniki", "LKP2", "Boisko piłkarskie LZS Komorniki", "Komorniki"),
  k("Zadzior Buczyna", "Buczyna", "ZB", "Boisko Buczyna", "Buczyna 27B"),
  k("Kryształ Chocianowiec", "Chocianowiec", "KC", "Boisko sportowe w Chocianowcu", "Chocianowiec"),
  k("Skarpa Orsk", "Orsk", "SO", "Stadion Wiejski w Orsku", "Orsk"),
  k("Sparta II Rudna", "Rudna", "SR2", "Stadion Gminny w Rudnej", "Polkowicka 23, Rudna"), // stadion: OSM https://www.openstreetmap.org/way/611203332
  k("Stal II Chocianów", "Chocianów", "SC2", "Stadion Miejski w Chocianowie", "Ratuszowa 18, Chocianów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-chocianowie/stadion-19371.html
  k("Relaks Szklary Dolne", "Szklary Dolne", "RSD", "Boisko Piłkarskie - RELAKS ARENA", "Szklary Dolne 48"),
  k("Victoria Parchów", "Parchów", "VP", "Boisko Victoria Parchów", "Parchów 44c"),
  k("Victoria Niemstów", "Niemstów", "VN", "Boisko Piłkarskie W Niemstowie", "Orzechowa, Niemstów"),
  k("LZS Nowa Wieś Lubińska", "Nowa Wieś Lubińska", "LNWL", "Boisko sportowe Nowa Wieś Lubińska", "Nowa Wieś Lubińska"),
  k("Kupryt Sucha Górna", "Sucha Górna", "KSG", "Boisko do piłki nożnej w Suchej Górnej", "Sucha Górna"),
  k("Kalina Sobin", "Sobin", "KS2", "Boisko sportowe KS kalina Sobin", "Sportowa, Sobin"),
];

// Keeza Klasa B – Legnica, grupa III (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Legnica_III/
export const DOL_B_LEGNICA3: KlubDane[] = [
  k("Miedź III Legnica", "Legnica", "ML", "Kompleks boisk piłkarskich", "Sportowców 1, Legnica"),
  k("Kolejarz Miłkowice", "Miłkowice", "KM4", "Boisko sportowe", "II Armii Wojska Polskiego 79, Miłkowice"),
  k("Victoria Orzeszków", "Orzeszków", "VO", "Stadion KP Victoria", "Orzeszków 112"),
  k("Unia Rosochata", "Rosochata", "UR", "Stadion Unii Rosochata", "Rosochata 50"),
  k("Konfeks II Legnica", "Legnica", "KL3", "Stadion KS Konfeks", "Władysława Grabskiego 24, Legnica"),
  k("Dąb Stowarzyszenie II Siedliska", "Siedliska", "DSS2", "Boisko LZS Dąb-Stowarzyszenie", "Siedliska"),
  k("KS Mierzowice", "Mierzowice", "KM5", "Boisko KS Mierzowice", "Mierzowice"),
  k("Korona Kawice", "Kawice", "KK6", "Boisko Korony Kawice", "Kawice 86a"),
  k("Huzar Raszówka", "Raszówka", "HR", "Boisko Huzar", "Sportowa 14, Raszówka"),
  k("Albatros Jaśkowice", "Jaśkowice Legnickie", "AJ2", "Boisko KS Albatros", "Jaśkowice Legnickie"),
  k("Rycerz II Legnickie Pole", "Legnickie Pole", "RLP2", "Boisko KS Legnickie Pole", "Zygmunta Krasińskiego 29, Legnickie Pole"),
  k("Błękitni II Kościelec", "Kościelec", "BK4", "Stadion w Krotoszycach", "Wincentego Witosa 40, Krotoszyce"),
  k("Kaczawa II Bieniowice", "Bieniowice", "KB3", "Stadion KS Kaczawa", "Bieniowice 15A"),
];

// Keeza Klasa B – Legnica, grupa IV (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Legnica_IV/
export const DOL_B_LEGNICA4: KlubDane[] = [
  k("Platan Sichów", "Sichów", "PS3", "Boisko wiejskie Sichów", "Sichów 6"),
  k("Lechia Rokitnica", "Rokitnica", "LR", "Boisko sportowe im. Jana Kotylaka (LZS Lechia Rokitnica)", "Rokitnica (DW382)"),
  k("Piast Jawor", "Jawor", "PJ4", "JTS JAWOR", "Dmowskiego, Jawor"),
  k("LZS Budziszów Wielki", "Budziszów Wielki", "LBW", "LZS FC Budziszów Wielki", "Budziszów Wielki 11B"),
  k("Wulkan Nowy Kościół", "Nowy Kościół", "WNK", "Wulkan Arena", "Jeleniogórska 4, Nowy Kościół"),
  k("LZS II Lipa", "Lipa", "LL2", "Boisko LZS Lipa", "Lipa Jaworska 69"),
  k("Rodło II Granowice", "Granowice", "RG2", "Boisko Sportowe Rodło Granowice", "Granowice 21A"),
  k("Orzeł Pichorowice", "Pichorowice", "OP6", "Pichorowice Stadium", "Pichorowice 74"),
  k("Rataj II Paszowice", "Paszowice", "RP3", "Boisko Sportowe w Paszowicach", "Paszowice 137"),
  k("Zryw Chełm", "Chełm", "ZC2", "Boisko Zryw Chełm", "Strzegomska, Chełm"),
  k("Tatra Krzeniów", "Krzeniów", "TK2", "Stadion KS Pogoń", "Kusocińskiego, Świerzawa"),
  k("KS Damianowo", "Damianowo", "KD2", "Boisko piłkarskie Damianowo", "Damianowo"),
];

// Keeza Klasa B – Legnica, grupa V (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Legnica_V/
export const DOL_B_LEGNICA5: KlubDane[] = [
  k("Fenix Pielgrzymka", "Pielgrzymka", "FP3", "Stadion im. Dominika Wędziny", "Pielgrzymka 109D"),
  k("Sokół Krzywa", "Krzywa", "SK3", "Stadion \"Sokół Krzywa \"", "Krzywa 124d"),
  k("Czarni II Rokitki", "Rokitki", "CR3", "Boisko LZS Czarni", "Szkolna, Rokitki"),
  k("Olimpia Olszanica", "Olszanica", "OO", "Boisko sportowe w Olszanicy", "Olszanica 26"),
  k("Wilkowianka II Wilków", "Wilków", "WW7", "Stadion Wilkowianki Wilków", "Leśna, Wilków-Osiedle"),
  k("Orzeł II Zagrodno", "Zagrodno", "OZ2", "Boisko KS Orzeł", "Zagrodno 52b"),
  k("Polonia Ernestynów", "Ernestynów", "PE", "Boisko sportowe Ernestynów", "Ernestynów"),
  k("Płomień Michów", "Michów", "PM4", "Boisko LZS Płomień", "Michów"),
  k("Radziechowianka Radziechów", "Radziechów", "RR", "Boisko w Radziechowie", "Radziechów"),
  k("Orzeł Wojcieszyn", "Wojcieszyn", "OW3", "Stadion im. Michała „Bajzela” Bigosa", "Wojcieszyn 71"),
  k("Mewa Goliszów", "Goliszów", "MG", "Boisko LZS Mewa Goliszów", "Goliszów"),
  k("Iskra Niedźwiedzice", "Niedźwiedzice", "IN2", "Boisko piłkarskie Niedźwiedzice", "Niedźwiedzice"),
  k("Orlik Okmiany", "Okmiany", "OO2", "Boisko KS Orlik Okmiany", "Okmiany"),
];

// Keeza Klasa B – Wałbrzych, grupa I (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Walbrzych_I/
export const DOL_B_WALBRZYCH1: KlubDane[] = [
  k("Unia Bogaczowice", "Bogaczowice", "UB2", "Boisko sportowe w Strudze", "Główna 51A, Struga"),
  k("LKS II Bystrzyca Górna", "Bystrzyca Górna", "LBG2", "Boisko LKS Bystrzyca", "Bystrzyca Górna 51B"),
  k("Orzeł Goczałków", "Goczałków", "OG2", "Klub Sportowy Orzeł Goczałków", "Kolejowa 10, Goczałków"),
  k("Granit Rogoźnica", "Rogoźnica", "GR2", "Boisko RKS Granit", "Parkowa 12, Rogoźnica"),
  k("Granit Roztoka", "Roztoka", "GR3", "Stadion LKS Granit", "Sportowa 2, Roztoka"),
  k("KP MCK Mieroszów", "Mieroszów", "KMM", "Stadion w Mieroszowie", "Sportowa 4/1, Mieroszów"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-w-mieroszowie/stadion-82595.html
  k("Huragan Olszany", "Olszany", "HO", "Boisko w Olszanach „Huragan”", "Olszany"),
  k("Zagłębie Wałbrzych", "Wałbrzych", "ZW3", "Stadion Stare Zagłębie", "Jarosława Dąbrowskiego 21a, Wałbrzych"),
  k("Szczyt II Boguszów-Gorce", "Boguszów-Gorce", "SBG2", "Stadion OSiR Szczyt", "Kusocińskiego 1, Boguszów-Gorce"),
  k("Sokół Kostrza", "Kostrza", "SK4", "Stadion OSiR w Strzegomiu", "Mickiewicza 2, Strzegom"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-strzegomiu/stadion-19372.html
  k("Nysa II Kłaczyna", "Kłaczyna", "NK3", "Nysa Kłaczyna - boisko piłkarskie", "Kłaczyna"),
  k("Błękitni Komorów (k. Świdnicy)", "Komorów", "BKŚ", "Boisko w Słotwinie", "Słotwina 63K"),
];

// Keeza Klasa B – Wałbrzych, grupa II (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Walbrzych_II/
export const DOL_B_WALBRZYCH2: KlubDane[] = [
  k("Karolina Jaworzyna Śląska", "Jaworzyna Śląska", "KJŚ", "Stadion Miejski w Jaworzynie Śląskiej", "Sportowa 1, Jaworzyna Śląska"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-miejski-w-jaworzynie-%C5%9Bl%C4%85skiej/stadion-19365.html
  k("Wierzbianka Wierzbna", "Wierzbna", "WW8", "Boisko LKS Wierzbianka", "Świdnicka, Wierzbna"),
  k("Polonia-Stal II Świdnica", "Świdnica", "PSŚ2", "Stadion OSiR w Świdnicy", "Śląska 35, Świdnica"), // stadion: europlan-online.de https://www.europlan-online.de/stadion-osir-w-%C5%9Bwidnicy/stadion-4697.html
  k("Błyskawica Kalno", "Kalno", "BK5", "Boisko LKS Błyskawica", "Bursztynowa, Kalno"),
  k("Wenus Nowice", "Nowice", "WN", "Boisko LKS Venus", "Nowice 44"),
  k("LKS Piotrowice Świdnickie", "Piotrowice Świdnickie", "LPŚ", "Boisko Piotrowice Świdnickie", "Piotrowice Świdnickie 3B"),
  k("PUO Wiśniowa", "Wiśniowa", "PW9", "Boisko sportowe w Wiśniowej", "Wiśniowa 325"),
  k("Gryf Burkatów", "Burkatów", "GB3", "Boisko Burkatów Arena", "Burkatów 56C"),
  k("Zryw Gola Świdnicka", "Gola Świdnicka", "ZGŚ", "Boisko LKS Gola Świdnicka", "Gola Świdnicka"),
  k("Tęcza Bolesławice", "Bolesławice", "TB", "Bunzelwitz Stadium", "Bolesławice 1"),
  k("Grom Panków", "Panków", "GP2", "Boisko LKS Grom", "Panków"),
  k("Orzeł Witoszów", "Witoszów Dolny", "OW4", "Boisko Wiejskie w Witoszowie Dolnym", "Witoszów Dolny 36"),
  k("Zagłębie II Wałbrzych", "Wałbrzych", "ZW4", "Gminny stadion", "Jarosława Dąbrowskiego 34, Wałbrzych"),
  k("Sparta Przełom Pastuchów", "Pastuchów", "SPP", "Boisko Piotrowice Świdnickie", "Piotrowice Świdnickie 3B"),
];

// Keeza Klasa B – Wałbrzych, grupa III (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Walbrzych_III/
export const DOL_B_WALBRZYCH3: KlubDane[] = [
  k("Sparta Oleszna", "Oleszna", "SO2", "Boisko piłkarskie", "Sportowa 1, Oleszna"),
  k("Bielawianka II Bielawa", "Bielawa", "BB6", "Stadion KP Bielawianka", "Sportowa 10, Bielawa"),
  k("Błękitni Owiesno", "Owiesno", "BO", "Boisko LKS Błękitni", "Owiesno"),
  k("Victoria Tuszyn", "Tuszyn", "VT", "Boisko LKS Victoria", "Tuszyn"),
  k("Boxmet Piskorzów", "Piskorzów", "BP2", "Boisko LKS Boxmet", "Piskorzów"),
  k("Płomień Sokolniki", "Sokolniki", "PS4", "Boisko - Radzików", "Radzików 52 (DK8)"),
  k("Czarni Sieniawka", "Sieniawka", "CS2", "Boisko LKS Czarni", "Sieniawka"),
  k("Piławianka II Piława Górna", "Piława Górna", "PPG2", "Stadion Miejski", "Piastowska 15, Piława Górna"),
  k("Tarnovia Tarnów (k. Ząbkowic Śląskich)", "Tarnów", "TTZ", "Boisko LZS Tarnovia", "Tarnów 21a"), // wieś Tarnów, gm. Ząbkowice Śląskie — nie Tarnovia Tarnów (Małopolska)
  k("Wieża Rudnica", "Rudnica", "WR2", "Boisko KS Wieża", "Rudnica"),
  k("LKS Gilów", "Gilów", "LG", "Arena Gilów", "Gilów 43"),
  k("Przedborowianka Przedborowa", "Przedborowa", "PP5", "Boisko KS Przedborowianka", "Przedborowa 130"),
];

// Keeza Klasa B – Wałbrzych, grupa IV (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Walbrzych_IV/
export const DOL_B_WALBRZYCH4: KlubDane[] = [
  k("Cis Brzeźnica", "Brzeźnica", "CB", "Stadion KS Cis", "Brzeźnica 23"),
  k("LKS Bierkowice", "Bierkowice", "LB2", "Stadion OSiR", "Kusocińskiego 2, Kłodzko"),
  k("Piast II Nowa Ruda", "Nowa Ruda", "PNR2", "Stadion CTS", "Kłodzka 16, Nowa Ruda - Słupiec"),
  k("KS Ludwikowice", "Ludwikowice", "KL4", "Stadion Sportowy", "Olimpijska 24, Jugów"),
  k("Błękitni Niedźwiedź", "Niedźwiedź", "BN", "Boisko LZS Błękitni", "Niedźwiedź"),
  k("Nysa II Kłodzko", "Kłodzko", "NK4", "Stadion Ośrodka Sportu i Rekreacji w Kłodzku", "Kusocińskiego 2, Kłodzko"), // stadion: https://pl.wikipedia.org/wiki/Nysa_Kłodzko
  k("Inter Ożary", "Ożary", "IO", "Boisko KS Inter", "Ożary 34b"),
  k("Znicz Lubnów", "Lubnów", "ZL2", "Stadion Wiejski", "Lubnów 124"),
  k("Czarni Braszowice", "Braszowice", "CB2", "Czarni Braszowice", "Braszowice 6"),
  k("Orlęta II Krosnowice", "Krosnowice", "OK5", "Stadion GLKS Orlęta", "Fabryczna 10, Krosnowice"),
  k("Spartakus Byczeń", "Byczeń", "SB2", "Boisko KS Spartakus", "Byczeń"),
  k("Sokół Starczów", "Starczów", "SS7", "Stadion sportowy TWIERDZA STARCZÓW", "Starczów 47"),
  k("Piasek Potworów", "Potworów", "PP6", "Stadion LZS Piasek", "Potworów 18"),
];

// Keeza Klasa B – Wałbrzych, grupa V (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Walbrzych_V/
export const DOL_B_WALBRZYCH5: KlubDane[] = [
  k("Odrodzenie Szalejów Dolny", "Szalejów Dolny", "OSD", "Stadion Miejski", "Szalejów Dolny 2"),
  k("Łomniczanka Stara Łomnica", "Stara Łomnica", "ŁSŁ", "Boisko LKS Łomniczanka", "Stara Łomnica 77"),
  k("Hutnik Szczytna", "Szczytna", "HS", "Stadion Miejski", "Sienkiewicza 1c, Szczytna"),
  k("Czermna Kudowa Zdrój", "Kudowa-Zdrój", "CKZ", "Stadion LUKS Czermna", "Kościuszki 90, Kudowa-Zdrój (Czermna)"),
  k("Kryształ II Stronie Śląskie", "Stronie Śląskie", "KSŚ2", "Stadion Kryształu", "Sportowa 3, Stronie Śląskie"), // stadion: https://pl.wikipedia.org/wiki/Kryształ_Stronie_Śląskie
  k("Zamek Gorzanów", "Gorzanów", "ZG2", "Boisko LKS Zamek", "Kłodzka 8, Gorzanów"),
  k("Lechia Ołdrzychowice", "Ołdrzychowice Kłodzkie", "LO3", "Stadion KS Ołdrzychowice", "Sportowa 10, Ołdrzychowice Kłodzkie"),
  k("Iskra Jaszkowa Dolna", "Jaszkowa Dolna", "IJD", "Stadion LKS Iskra", "Jaszkowa Dolna"),
  k("Granica Tłumaczów", "Tłumaczów", "GT", "Boisko LZS Granica", "Tłumaczów"),
  k("Sudety Międzylesie", "Międzylesie", "SM5", "Stadion Miejski im. A. Skowrona", "Sportowa, Międzylesie"),
  k("LKS Wambierzyce", "Wambierzyce", "LW", "Boisko LKS Wambierzyce", "Wambierzyce"),
  k("Sparta II Stary Waliszów", "Stary Waliszów", "SSW2", "Stadion LZS Sparta", "Stary Waliszów 91"),
  k("Polonia II Bystrzyca Kłodzka", "Bystrzyca Kłodzka", "PBK2", "Stadion Miejski", "Mickiewicza 14, Bystrzyca Kłodzka"),
  k("Zrzeszeni Niwa", "Niwa", "ZN2", "Stadion WKS Zrzeszeni", "Niwa 24a"),
];

// Keeza Klasa B – Jelenia Góra, grupa I (12) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Jelenia_Gora_I/
export const DOL_B_JELENIAGORA1: KlubDane[] = [
  k("Rudawy Janowice Wielkie", "Janowice Wielkie", "RJW", "Stadion Gminny w Janowicach Wielkich", "Sportowa 4, Janowice Wielkie"),
  k("Olimpia II Kowary", "Kowary", "OK6", "Stadion Miejski", "Karkonoska 14, Kowary"),
  k("Kwarc Pisarzowice", "Pisarzowice", "KP4", "Boisko Wiejskie Pisarzowice", "Pisarzowice 166"),
  k("Bóbr Opawa", "Opawa", "BO2", "Boisko Piłkarskie Bóbr Opawa", "Opawa"),
  k("Lesk Sędzisław", "Sędzisław", "LS2", "Stadion LKS Lesk", "Sędzisław"),
  k("Piast Bolków", "Bolków", "PB2", "Boisko piłkarskie - klub Piast Bolków,", "Wysokogórska 10, Bolków,"),
  k("Orły Lipienica", "Lipienica", "OL3", "Stadion Sportowy w Lipienicy", "Lipienica"),
  k("Victoria Czadrów", "Czadrów", "VC", "Stadion sportowy Victorii Czadrów", "Czadrów 78"),
  k("Amfibolit Leszczyniec", "Leszczyniec", "AL", "Boisko Sportowe LZS", "Leszczyniec"),
  k("Potok Karpniki", "Karpniki", "PK2", "Boisko sportowe", "Sportowa 11, Karpniki"),
  k("Sezal2 Janiszów", "Janiszów", "SJ3", "Stadion w Janiszowie", "Janiszów 15"),
  k("Uran Okrzeszyn", "Okrzeszyn", "UO", "Stadion LKS Uran Okrzeszyn", "Okrzeszyn 45"),
];

// Keeza Klasa B – Jelenia Góra, grupa II (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Jelenia_Gora_II/
export const DOL_B_JELENIAGORA2: KlubDane[] = [
  k("Karkonosze II Jelenia Góra", "Jelenia Góra", "KJG", "Stadion MOS", "Lubańska 25, Jelenia Góra"),
  k("FC Karpacz", "Karpacz", "FK2", "Stadion im. Ireny Szewińskiej w Karpaczu", "Polskich Olimpijczyków 1, Karpacz"),
  k("KS II Maciejowa", "Maciejowa", "KM6", "Boisko KS Maciejowa", "Kaczawska, Maciejowa"),
  k("GKS Podgórzyn", "Podgórzyn", "GP3", "Boisko w Podgórzynie", "Topolowa 1, Podgórzyn"),
  k("TS Wojanów", "Wojanów", "TW2", "Boisko w Wojanowie", "Wojanów"),
  k("Pub Gol Jelenia Góra", "Jelenia Góra", "PGJG", "Stadion Miejski", "Złotnicza 12, Jelenia Góra"),
  k("Juvenia Rybnica", "Rybnica", "JR", "Stadion Sportowy", "Rybnica 256D"),
  k("Orzeł II Wojcieszów", "Wojcieszów", "OW5", "Stadion Orzeł Wojcieszów", "Nadrzeczna 2, Wojcieszów"),
  k("Lechia II Piechowice", "Piechowice", "LP2", "Stadion miejski w Piechowicach", "Jeleniogórska 2D, Piechowice"),
  k("Lotnik II Jeżów Sudecki", "Jeżów Sudecki", "LJS2", "Boisko gminne w Jeżowie Sudeckim", "Sportowa 13A, Jeżów Sudecki"),
  k("Pogoń Wleń", "Wleń", "PW10", "Boisko sportowe KS Pogoń Wleń", "Jana Kazimierza 13, Wleń"),
  k("Huragan II Proboszczów", "Proboszczów", "HP3", "Stadion Huragan Proboszczów", "Proboszczów"),
  k("WKS Pilchowice", "Pilchowice", "WP", "Boisko Sportowe w Pilchowicach", "Pilchowice"),
];

// Keeza Klasa B – Jelenia Góra, grupa III (11) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Jelenia_Gora_III/
export const DOL_B_JELENIAGORA3: KlubDane[] = [
  k("LZS Niwnice", "Niwnice", "LN", "Boisko Niwnice", "Pałacowa, Niwnice"),
  k("Kwisa Świeradów-Zdrój", "Świeradów-Zdrój", "KŚZ", "Stadion Miejski w Świeradowie Zdroju", "Sienkiewicza 2, Świeradów-Zdrój"),
  k("KS Kotliska", "Kotliska", "KK7", "Boisko KS Kotliska", "Kotliska 26a"),
  k("Chmielanka Chmieleń", "Chmieleń", "CC4", "KS Chmielanka Chmieleń", "Chmieleń"),
  k("Skalnik Rębiszów", "Rębiszów", "SR3", "Boisko KS Skalnik Rębiszów", "Rębiszów"),
  k("Orzeł Gościszów", "Gościszów", "OG3", "Stadion w Parku Wiejskim", "Gościszów"),
  k("Włókniarz II Mirsk", "Mirsk", "WM2", "Stadion Miejski", "Adama Mickiewicza 27, Mirsk"),
  k("Zbylut Zbylutów", "Zbylutów", "ZZ2", "Boisko Zbylutów", "Zbylutów 135"),
  k("Olsza II Olszyna Lubańska", "Olszyna", "OOL2", "Boisko OKS Olsza", "Wolności, Olszyna"),
  k("Czarni II Lwówek Śląski", "Lwówek Śląski", "CLŚ2", "Boisko Treningowe LKS Czarni Lwówek Śląski", "Graniczna 28, Lwówek Śląski"),
  k("Start Młyńsko", "Młyńsko", "SM6", "Stadion Miejski im. Noela Wolnego", "Jeleniogórska 7A, Gryfów Śląski"),
];

// Keeza Klasa B – Jelenia Góra, grupa IV (14) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Jelenia_Gora_IV/
export const DOL_B_JELENIAGORA4: KlubDane[] = [
  k("Bóbr Dąbrowa Bolesławiecka", "Dąbrowa Bolesławiecka", "BDB", "Boisko Sportowe w Dąbrowie Bolesławieckiej", "Dąbrowa Bolesławiecka"),
  k("Leśnik Osiecznica", "Osiecznica", "LO4", "Stadion GKS Leśnik", "Wrzosowa 1, Osiecznica"),
  k("Jawa Otok", "Otok", "JO", "Boisko klubu Bad Element Otok", "Otok"),
  k("Znicz Kruszyn", "Kruszyn", "ZK4", "Stadion Znicz Kruszyn", "Główna 14A, Kruszyn"),
  k("LZS Brzeźnik", "Brzeźnik", "LB3", "Boisko sportowe w Brzeźniku", "Brzeźnik 67"),
  k("Rybak Parowa", "Parowa", "RP4", "Boisko KS Rybak Parowa", "Parowa"),
  k("GKS Gromadka", "Gromadka", "GG2", "Stadion sportowy GKS Gromadka", "11 Listopada 34, Gromadka"),
  k("LZS Nowa", "Nowa", "LN2", "Boisko LZS Nowa", "Nowa 19"),
  k("Majdan Bolesławice", "Bolesławice", "MB2", "Bunzelwitz Stadium", "Bolesławice 1"),
  k("LKS Kraśnik Dolny", "Kraśnik Dolny", "LKD", "Boisko LKS Kraśnik Dolny", "Kraśnik Dolny 24"),
  k("KS Milików", "Milików", "KM7", "Boisko KS Milików", "Milików 407"),
  k("Podgrodzie Raciborowice", "Raciborowice Górne", "PR5", "Stadion GKS Cement", "Raciborowice Górne 196d"),
  k("KS Czerna", "Czerna", "KC2", "Boisko Orzeł Czerna", "Czerna 34"),
  k("LZS Łaziska", "Łaziska", "LŁ", "Boisko Łaziska", "Łaziska"),
];

// Keeza Klasa B – Jelenia Góra, grupa V (13) — https://regiowyniki.pl/wyniki/Pilka_Nozna/2026/2027/20261127/mecze/Dolnoslaskie/Klasa_B/Jelenia_Gora_V/
export const DOL_B_JELENIAGORA5: KlubDane[] = [
  k("Piast Czerwona Woda", "Czerwona Woda", "PCW", "Stadion KS Piast Czerwona Woda", "Leśna 1A, Czerwona Woda"),
  k("Granica Miłoszów", "Miłoszów", "GM4", "Boisko sportowe Granica Miłoszów", "Miłoszów"),
  k("Pogoń Markocice", "Markocice", "PM5", "Stadion Orzeł Wojcieszów", "Nadrzeczna 2, Wojcieszów"),
  k("Orzeł Platerówka", "Platerówka", "OP7", "Stadion LZS Platerówka", "Platerówka"),
  k("Legend Squad Radogoszcz", "Radogoszcz", "LSR", "Boisko piłkarskie Legend Squad Radogoszcz", "Radogoszcz 67B"),
  k("Lech Ręczyn", "Ręczyn", "LR2", "Boisko sportowe w Ręczynie", "Ręczyn"),
  k("Jaśnica Opolno Zdrój", "Opolno-Zdrój", "JOZ", "Boisko Sportowe", "Kasztanowa 27A, Opolno Zdrój"),
  k("LZS Zjednoczeni Porajów-Kopaczów", "Porajów", "LZPK", "Piasecki Arena Porajów", "Osiedle Piastowskie, Porajów"),
  k("Bazalt Sulików", "Sulików", "BS6", "Stadion Sulików", "Sportowa 1, Sulików"),
  k("Zryw Bratków", "Bratków", "ZB2", "Boisko Sportowe Krzewina", "Krzewina"),
  k("LZS Zaręba", "Zaręba", "LZ2", "Boisko gminne LZS Zaręba", "Siekierczyn 279"),
  k("KS Szyszkowa", "Szyszkowa", "KS3", "Boisko KS Szyszkowa", "Szyszkowa 72, Leśna"),
  k("Przyszłość Dłużyna", "Dłużyna Dolna", "PD2", "WKS \"Przyszłość\" Dłużyna", "Dłużyna Dolna 78"),
];

const GORA = [...GORA_KRAJOWA, { nazwa: "Betclic 3. Liga, gr. III", kluby: III_LIGA_GR3 }, { nazwa: "IV liga dolnośląska", kluby: DOL_IV }];
export const DOLSC_B_WROCLAW1: Sciezka = {
  id: "dolnoslaskie-b-wroclaw1", nazwa: "Dolnośląskie — Wrocław I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 1)", kluby: DOL_A_WROCLAW1 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 1)", kluby: DOL_B_WROCLAW1 },
  ],
};
export const DOLSC_B_WROCLAW2: Sciezka = {
  id: "dolnoslaskie-b-wroclaw2", nazwa: "Dolnośląskie — Wrocław II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 2)", kluby: DOL_A_WROCLAW2 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 2)", kluby: DOL_B_WROCLAW2 },
  ],
};
export const DOLSC_B_WROCLAW3: Sciezka = {
  id: "dolnoslaskie-b-wroclaw3", nazwa: "Dolnośląskie — Wrocław III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 2)", kluby: DOL_A_WROCLAW2 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 3)", kluby: DOL_B_WROCLAW3 },
  ],
};
export const DOLSC_B_WROCLAW4: Sciezka = {
  id: "dolnoslaskie-b-wroclaw4", nazwa: "Dolnośląskie — Wrocław IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 3)", kluby: DOL_A_WROCLAW3 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 4)", kluby: DOL_B_WROCLAW4 },
  ],
};
export const DOLSC_B_WROCLAW5: Sciezka = {
  id: "dolnoslaskie-b-wroclaw5", nazwa: "Dolnośląskie — Wrocław V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 3)", kluby: DOL_A_WROCLAW3 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 5)", kluby: DOL_B_WROCLAW5 },
  ],
};
export const DOLSC_B_WROCLAW6: Sciezka = {
  id: "dolnoslaskie-b-wroclaw6", nazwa: "Dolnośląskie — Wrocław VI",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 4)", kluby: DOL_A_WROCLAW4 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 6)", kluby: DOL_B_WROCLAW6 },
  ],
};
export const DOLSC_B_WROCLAW7: Sciezka = {
  id: "dolnoslaskie-b-wroclaw7", nazwa: "Dolnośląskie — Wrocław VII",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 4)", kluby: DOL_A_WROCLAW4 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 7)", kluby: DOL_B_WROCLAW7 },
  ],
};
export const DOLSC_B_WROCLAW8: Sciezka = {
  id: "dolnoslaskie-b-wroclaw8", nazwa: "Dolnośląskie — Wrocław VIII",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 1)", kluby: DOL_A_WROCLAW1 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 8)", kluby: DOL_B_WROCLAW8 },
  ],
};
export const DOLSC_B_WROCLAW9: Sciezka = {
  id: "dolnoslaskie-b-wroclaw9", nazwa: "Dolnośląskie — Wrocław IX",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wrocław)", kluby: DOL_OKR_WROCLAW },
    { nazwa: "Klasa A — dolnośląska (Wrocław 4)", kluby: DOL_A_WROCLAW4 },
    { nazwa: "Klasa B — dolnośląska (Wrocław 9)", kluby: DOL_B_WROCLAW9 },
  ],
};
export const DOLSC_B_LEGNICA1: Sciezka = {
  id: "dolnoslaskie-b-legnica1", nazwa: "Dolnośląskie — Legnica I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Legnica)", kluby: DOL_OKR_LEGNICA },
    { nazwa: "Klasa A — dolnośląska (Legnica 2)", kluby: DOL_A_LEGNICA2 },
    { nazwa: "Klasa B — dolnośląska (Legnica 1)", kluby: DOL_B_LEGNICA1 },
  ],
};
export const DOLSC_B_LEGNICA2: Sciezka = {
  id: "dolnoslaskie-b-legnica2", nazwa: "Dolnośląskie — Legnica II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Legnica)", kluby: DOL_OKR_LEGNICA },
    { nazwa: "Klasa A — dolnośląska (Legnica 3)", kluby: DOL_A_LEGNICA3 },
    { nazwa: "Klasa B — dolnośląska (Legnica 2)", kluby: DOL_B_LEGNICA2 },
  ],
};
export const DOLSC_B_LEGNICA3: Sciezka = {
  id: "dolnoslaskie-b-legnica3", nazwa: "Dolnośląskie — Legnica III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Legnica)", kluby: DOL_OKR_LEGNICA },
    { nazwa: "Klasa A — dolnośląska (Legnica 1)", kluby: DOL_A_LEGNICA1 },
    { nazwa: "Klasa B — dolnośląska (Legnica 3)", kluby: DOL_B_LEGNICA3 },
  ],
};
export const DOLSC_B_LEGNICA4: Sciezka = {
  id: "dolnoslaskie-b-legnica4", nazwa: "Dolnośląskie — Legnica IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Legnica)", kluby: DOL_OKR_LEGNICA },
    { nazwa: "Klasa A — dolnośląska (Legnica 2)", kluby: DOL_A_LEGNICA2 },
    { nazwa: "Klasa B — dolnośląska (Legnica 4)", kluby: DOL_B_LEGNICA4 },
  ],
};
export const DOLSC_B_LEGNICA5: Sciezka = {
  id: "dolnoslaskie-b-legnica5", nazwa: "Dolnośląskie — Legnica V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Legnica)", kluby: DOL_OKR_LEGNICA },
    { nazwa: "Klasa A — dolnośląska (Legnica 3)", kluby: DOL_A_LEGNICA3 },
    { nazwa: "Klasa B — dolnośląska (Legnica 5)", kluby: DOL_B_LEGNICA5 },
  ],
};
export const DOLSC_B_WALBRZYCH1: Sciezka = {
  id: "dolnoslaskie-b-walbrzych1", nazwa: "Dolnośląskie — Wałbrzych I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wałbrzych)", kluby: DOL_OKR_WALBRZYCH },
    { nazwa: "Klasa A — dolnośląska (Wałbrzych 1)", kluby: DOL_A_WALBRZYCH1 },
    { nazwa: "Klasa B — dolnośląska (Wałbrzych 1)", kluby: DOL_B_WALBRZYCH1 },
  ],
};
export const DOLSC_B_WALBRZYCH2: Sciezka = {
  id: "dolnoslaskie-b-walbrzych2", nazwa: "Dolnośląskie — Wałbrzych II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wałbrzych)", kluby: DOL_OKR_WALBRZYCH },
    { nazwa: "Klasa A — dolnośląska (Wałbrzych 1)", kluby: DOL_A_WALBRZYCH1 },
    { nazwa: "Klasa B — dolnośląska (Wałbrzych 2)", kluby: DOL_B_WALBRZYCH2 },
  ],
};
export const DOLSC_B_WALBRZYCH3: Sciezka = {
  id: "dolnoslaskie-b-walbrzych3", nazwa: "Dolnośląskie — Wałbrzych III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wałbrzych)", kluby: DOL_OKR_WALBRZYCH },
    { nazwa: "Klasa A — dolnośląska (Wałbrzych 2)", kluby: DOL_A_WALBRZYCH2 },
    { nazwa: "Klasa B — dolnośląska (Wałbrzych 3)", kluby: DOL_B_WALBRZYCH3 },
  ],
};
export const DOLSC_B_WALBRZYCH4: Sciezka = {
  id: "dolnoslaskie-b-walbrzych4", nazwa: "Dolnośląskie — Wałbrzych IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wałbrzych)", kluby: DOL_OKR_WALBRZYCH },
    { nazwa: "Klasa A — dolnośląska (Wałbrzych 2)", kluby: DOL_A_WALBRZYCH2 },
    { nazwa: "Klasa B — dolnośląska (Wałbrzych 4)", kluby: DOL_B_WALBRZYCH4 },
  ],
};
export const DOLSC_B_WALBRZYCH5: Sciezka = {
  id: "dolnoslaskie-b-walbrzych5", nazwa: "Dolnośląskie — Wałbrzych V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Wałbrzych)", kluby: DOL_OKR_WALBRZYCH },
    { nazwa: "Klasa A — dolnośląska (Wałbrzych 3)", kluby: DOL_A_WALBRZYCH3 },
    { nazwa: "Klasa B — dolnośląska (Wałbrzych 5)", kluby: DOL_B_WALBRZYCH5 },
  ],
};
export const DOLSC_B_JELENIAGORA1: Sciezka = {
  id: "dolnoslaskie-b-jeleniagora1", nazwa: "Dolnośląskie — Jelenia Góra I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Jelenia Góra)", kluby: DOL_OKR_JELENIAGORA },
    { nazwa: "Klasa A — dolnośląska (Jelenia Góra 1)", kluby: DOL_A_JELENIAGORA1 },
    { nazwa: "Klasa B — dolnośląska (Jelenia Góra 1)", kluby: DOL_B_JELENIAGORA1 },
  ],
};
export const DOLSC_B_JELENIAGORA2: Sciezka = {
  id: "dolnoslaskie-b-jeleniagora2", nazwa: "Dolnośląskie — Jelenia Góra II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Jelenia Góra)", kluby: DOL_OKR_JELENIAGORA },
    { nazwa: "Klasa A — dolnośląska (Jelenia Góra 1)", kluby: DOL_A_JELENIAGORA1 },
    { nazwa: "Klasa B — dolnośląska (Jelenia Góra 2)", kluby: DOL_B_JELENIAGORA2 },
  ],
};
export const DOLSC_B_JELENIAGORA3: Sciezka = {
  id: "dolnoslaskie-b-jeleniagora3", nazwa: "Dolnośląskie — Jelenia Góra III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Jelenia Góra)", kluby: DOL_OKR_JELENIAGORA },
    { nazwa: "Klasa A — dolnośląska (Jelenia Góra 2)", kluby: DOL_A_JELENIAGORA2 },
    { nazwa: "Klasa B — dolnośląska (Jelenia Góra 3)", kluby: DOL_B_JELENIAGORA3 },
  ],
};
export const DOLSC_B_JELENIAGORA4: Sciezka = {
  id: "dolnoslaskie-b-jeleniagora4", nazwa: "Dolnośląskie — Jelenia Góra IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Jelenia Góra)", kluby: DOL_OKR_JELENIAGORA },
    { nazwa: "Klasa A — dolnośląska (Jelenia Góra 3)", kluby: DOL_A_JELENIAGORA3 },
    { nazwa: "Klasa B — dolnośląska (Jelenia Góra 4)", kluby: DOL_B_JELENIAGORA4 },
  ],
};
export const DOLSC_B_JELENIAGORA5: Sciezka = {
  id: "dolnoslaskie-b-jeleniagora5", nazwa: "Dolnośląskie — Jelenia Góra V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — dolnośląska (Jelenia Góra)", kluby: DOL_OKR_JELENIAGORA },
    { nazwa: "Klasa A — dolnośląska (Jelenia Góra 2)", kluby: DOL_A_JELENIAGORA2 },
    { nazwa: "Klasa B — dolnośląska (Jelenia Góra 5)", kluby: DOL_B_JELENIAGORA5 },
  ],
};

// Przypisanie grup (wg położenia klubów 2026/27):
// Klasa B — dolnośląska (Wrocław 1) → Klasa A — dolnośląska (Wrocław 1) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 2) → Klasa A — dolnośląska (Wrocław 2) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 3) → Klasa A — dolnośląska (Wrocław 2) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 4) → Klasa A — dolnośląska (Wrocław 3) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 5) → Klasa A — dolnośląska (Wrocław 3) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 6) → Klasa A — dolnośląska (Wrocław 4) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 7) → Klasa A — dolnośląska (Wrocław 4) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 8) → Klasa A — dolnośląska (Wrocław 1) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Wrocław 9) → Klasa A — dolnośląska (Wrocław 4) → Klasa okręgowa — dolnośląska (Wrocław)
// Klasa B — dolnośląska (Legnica 1) → Klasa A — dolnośląska (Legnica 2) → Klasa okręgowa — dolnośląska (Legnica)
// Klasa B — dolnośląska (Legnica 2) → Klasa A — dolnośląska (Legnica 3) → Klasa okręgowa — dolnośląska (Legnica)
// Klasa B — dolnośląska (Legnica 3) → Klasa A — dolnośląska (Legnica 1) → Klasa okręgowa — dolnośląska (Legnica)
// Klasa B — dolnośląska (Legnica 4) → Klasa A — dolnośląska (Legnica 2) → Klasa okręgowa — dolnośląska (Legnica)
// Klasa B — dolnośląska (Legnica 5) → Klasa A — dolnośląska (Legnica 3) → Klasa okręgowa — dolnośląska (Legnica)
// Klasa B — dolnośląska (Wałbrzych 1) → Klasa A — dolnośląska (Wałbrzych 1) → Klasa okręgowa — dolnośląska (Wałbrzych)
// Klasa B — dolnośląska (Wałbrzych 2) → Klasa A — dolnośląska (Wałbrzych 1) → Klasa okręgowa — dolnośląska (Wałbrzych)
// Klasa B — dolnośląska (Wałbrzych 3) → Klasa A — dolnośląska (Wałbrzych 2) → Klasa okręgowa — dolnośląska (Wałbrzych)
// Klasa B — dolnośląska (Wałbrzych 4) → Klasa A — dolnośląska (Wałbrzych 2) → Klasa okręgowa — dolnośląska (Wałbrzych)
// Klasa B — dolnośląska (Wałbrzych 5) → Klasa A — dolnośląska (Wałbrzych 3) → Klasa okręgowa — dolnośląska (Wałbrzych)
// Klasa B — dolnośląska (Jelenia Góra 1) → Klasa A — dolnośląska (Jelenia Góra 1) → Klasa okręgowa — dolnośląska (Jelenia Góra)
// Klasa B — dolnośląska (Jelenia Góra 2) → Klasa A — dolnośląska (Jelenia Góra 1) → Klasa okręgowa — dolnośląska (Jelenia Góra)
// Klasa B — dolnośląska (Jelenia Góra 3) → Klasa A — dolnośląska (Jelenia Góra 2) → Klasa okręgowa — dolnośląska (Jelenia Góra)
// Klasa B — dolnośląska (Jelenia Góra 4) → Klasa A — dolnośląska (Jelenia Góra 3) → Klasa okręgowa — dolnośląska (Jelenia Góra)
// Klasa B — dolnośląska (Jelenia Góra 5) → Klasa A — dolnośląska (Jelenia Góra 2) → Klasa okręgowa — dolnośląska (Jelenia Góra)
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 1, 1, 2];
export const DOL_REGIONY: Sciezka[] = [DOLSC_B_WROCLAW1, DOLSC_B_WROCLAW2, DOLSC_B_WROCLAW3, DOLSC_B_WROCLAW4, DOLSC_B_WROCLAW5, DOLSC_B_WROCLAW6, DOLSC_B_WROCLAW7, DOLSC_B_WROCLAW8, DOLSC_B_WROCLAW9, DOLSC_B_LEGNICA1, DOLSC_B_LEGNICA2, DOLSC_B_LEGNICA3, DOLSC_B_LEGNICA4, DOLSC_B_LEGNICA5, DOLSC_B_WALBRZYCH1, DOLSC_B_WALBRZYCH2, DOLSC_B_WALBRZYCH3, DOLSC_B_WALBRZYCH4, DOLSC_B_WALBRZYCH5, DOLSC_B_JELENIAGORA1, DOLSC_B_JELENIAGORA2, DOLSC_B_JELENIAGORA3, DOLSC_B_JELENIAGORA4, DOLSC_B_JELENIAGORA5].map((sc) => ({ ...sc, wymiana: WYMIANA }));
