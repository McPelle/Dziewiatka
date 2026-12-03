// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo ŁÓDZKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy: Regulamin Rozgrywek ŁZPN 2026/27 (storage.sbmsvc.com/lodzki-zpn, RR_ŁZPN_2627_180626.pdf) i Aneks nr 1 (uchwała XXVI/9/2026 z 27.07.2026).
// Przydział grup (niższa → wyższa): nazwa podokręgu i położenie klubów (patrz komentarz na końcu pliku).
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { III_LIGA_GR1 } from "./iii-liga-gr1";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga łódzka (18) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/4_Liga/lodzka/
export const LOD_IV: KlubDane[] = [
  k("RKS Radomsko", "Radomsko", "RR", "Stadion Miejski", "Brzeźnicka 26, Radomsko", "4319"),
  k("Orkan Buczek", "Buczek", "OB", "Stadion Gminny", "Spółdzielcza 1, Buczek", "4003"),
  k("Polonia Piotrków Trybunalski", "Piotrków Trybunalski", "PPT", "Stadion KS Polonia", "Ronalda Reagana 12, Piotrków Trybunalski", "3985"),
  k("Zjednoczeni Stryków", "Stryków", "ZS", "Stadion im. Mirosława Koprowskiego", "Brzezińska 24, Stryków", "3949"),
  k("AKS SMS Łódź", "Łódź", "ASŁ", "Stadion SMS im. K. Górskiego", "Milionowa 12, Łódź"),
  k("Włókniarz Pabianice", "Pabianice", "WP", "Stadion MOSiR", "Grota Roweckiego 3, Pabianice", "4125"),
  k("GKS Bełchatów", "Bełchatów", "GB", "GIEKSA Arena", "Sportowa 3, Bełchatów", "8634"),
  k("KS Kutno", "Kutno", "KK", "Stadion Miejski im. Henryka Reymana", "Kościuszki 26, Kutno", "375"),
  k("Ceramika Opoczno", "Opoczno", "CO", "Stadion KS Ceramika", "Sportowa 1, Opoczno", "3997"),
  k("Sokół Aleksandrów Łódzki", "Aleksandrów Łódzki", "SAŁ", "Stadion im. Włodzimierza Smolarka", "11 Listopada 98, Aleksandrów Łódzki", "370"),
  k("Orzeł Parzęczew", "Parzęczew", "OP", "Stadion LKS Orzeł", "Św. Rocha 1, Parzęczew", "3968"),
  k("Zryw Wygoda", "Wygoda", "ZW", "Boisko SKF Zryw", "Wygoda", "4036"),
  k("Boruta Zgierz", "Zgierz", "BZ", "Stadion MOSiR", "Wschodnia 2, Zgierz", "3953"),
  k("Stal Głowno", "Głowno", "SG", "Stadion Miejski", "Kopernika 37, Głowno", "3979"),
  k("ŁKS III Łódź", "Łódź", "ŁŁ", "Piłkarski Ośrodek Treningowy UMŁ", "Minerska 19, Łódź", "7799"),
  k("Ekolog Wojsławice", "Wojsławice", "EW", "Boisko LKS Ekolog", "Wojsławice 105", "8045"),
  k("Concordia Piotrków Trybunalski", "Piotrków Trybunalski", "CPT", "Stadion Miejski", "Franciszka Żwirki 6, Piotrków Trybunalski", "3951"),
  k("LZS Justynów", "Justynów", "LJ", "Boisko LZS Justynów", "Główna 82, Justynów", "3982"),
];

// Klasa okręgowa — łódzka (Łódź) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_okregowa/Lodz__grupa_I_/
export const LOD_OKR_1: KlubDane[] = [
  k("PTC Pabianice", "Pabianice", "PP", "Stadion Pabianickiego Towarzystwa Cyklistów", "Stefanii Sempołowskiej 6, Pabianice", "3975"),
  k("Zawisza Rzgów", "Rzgów", "ZR", "Stadion Miejski im. H. Śmiechowicza", "Tuszyńska 56, Rzgów", "383"),
  k("Termy Ner Poddębice", "Poddębice", "TNP", "Centrum Sportu", "Mickiewicza 46, Byczyna", "3959"),
  k("GKS Ksawerów", "Ksawerów", "GK", "Stadion Gminny", "Mjr. Hubala 55, Wola Zaradzyńska", "4126"),
  k("LKS Różyca", "Różyca", "LR", "Stadion LKS Różyca", "Piotrkowska 13, Różyca", "3976"),
  k("Łódzka Akademia Futbolu", "Łodź", "ŁAF", "Centrum Treningowe ŁAF", "Józefa Odrowąża 1, Łodź", "8752"),
  k("Iskra Dobroń", "Dobroń", "ID", "Stadion Gminny", "Sportowa 19a, Dobroń", "4133"),
  k("Teofilek Łódź", "Łodź", "TŁ", "Centrum Treningowe ŁAF", "Józefa Odrowąża 1, Łodź", "8940"),
  k("KAS Konstantynów Łódzki", "Konstantynów Łódzki", "KKŁ", "Stadion MOSiR", "Plac Wolności 60, Konstantynów Łódzki", "6915"),
  k("Boruta II Zgierz", "Zgierz", "BZ", "Stadion MOSiR", "Wschodnia 2, Zgierz", "4249"),
  k("AKS SMS II Łódź", "Łódź", "ASŁ", "Stadion SMS im. K. Górskiego", "Milionowa 12, Łódź"),
  k("Rosa Rosanów", "Rosanów", "RR", "Stadion Gminny im. Leszka Jezierskiego", "Długa 92, Rosanów", "8388"),
  k("Włókniarz Zgierz", "Zgierz", "WZ", "Stadion ZKS Włokniarz", "Arkadiusza Musierowicza 1/3, Zgierz", "6910"),
  k("Bzura Ozorków", "Ozorków", "BO", "Stadion Miejski", "Łęczycka 2, Ozorków", "4109"),
  k("PSV Łódź", "Łódź", "PŁ", "Stadion ChKS", "Kosynierów Gdyńskich 18, Łódź", "8753"),
];

// Klasa okręgowa — łódzka (Piotrków Trybunalski) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_okregowa/Piotrkow_Trybunalski__grupa_II_/
export const LOD_OKR_2: KlubDane[] = [
  k("Omega Kleszczów", "Kleszczów", "OK", "Kompleks boiskowy", "Stalowa  54, Czyżów", "373"),
  k("Włókniarz Zelów", "Zelów", "WZ", "Stadion im. Krzysztofa Surlita", "Piotrkowska 55/57, Zelów", "382"),
  k("Stal Niewiadów", "Niewiadów", "SN", "Stadion GOSiR", "Osiedle Niewiadów 40, Niewiadów", "4094"),
  k("MGKS Drzewica", "Drzewica", "MD", "Stadion Miejski", "Kolejowa 27, Drzewica", "3988"),
  k("Polonia Gorzędów", "Gorzędów", "PG", "Stadion LKS Polonia", "Mickiewicza 3, Gorzędów", "4088"),
  k("Skalnik Sulejów", "Sulejów", "SS", "Boisko MGKS Skalnik", "Konecka 45, Sulejów", "3992"),
  k("Włókniarz Moszczenica", "Moszczenica", "WM", "Stadion GLKS Włókniarz", "Dworcowa 16, Moszczenica", "3956"),
  k("Świt Kamieńsk", "Kamieńsk", "ŚK", "Stadion im. mjr Antoniego Maszewskiego", "Sportowa 3, Kamieńsk", "3987"),
  k("Szczerbiec Wolbórz", "Wolbórz", "SW", "Stadion TS Szczerbiec", "Sportowa 32, Wolbórz", "3996"),
  k("GKS II Bełchatów", "Bełchatów", "GB", "GIEKSA Arena", "Sportowa 3, Bełchatów", "1467"),
  k("Ceramika II Opoczno", "Opoczno", "CO", "Stadion KS Ceramika", "Sportowa 1, Opoczno", "7695"),
  k("Lechia II Tomaszów Mazowiecki", "Tomaszów Mazowiecki", "LTM", "Stadion im. Braci Gadajów / boisko sztuczne", "Nowowiejska 5/7, Tomaszów Mazowiecki", "6906"),
  k("GUKS Gorzkowice", "Gorzkowice", "GG", "Gminny Stadion Sportowy", "Cmentarna 1, Gorzkowice", "3986"),
  k("LKS Wola Krzysztoporska", "Wola Krzysztoporska", "LWK", "Boisko Sportowe", "Cmentarna, Wola Krzysztoporska", "3995"),
  k("Piast Gmina Lgota Wielka", "Lgota Wielka", "PGLW", "Boisko LZS Piast", "Krzywanice 142a", "9373"),
  k("ESPN Bełchatów", "Bełchatów", "EB", "Powiatowe Centrum Sportu", "Czapliniecka 96, Bełchatów", "4206"),
];

// Klasa okręgowa — łódzka (Sieradz) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_okregowa/Sieradz__grupa_III_/
export const LOD_OKR_3: KlubDane[] = [
  k("WKS 1957 Wieluń", "Wieluń", "WW", "Stadion Miejski", "Wojska Polskiego 38, Wieluń", "7691"),
  k("Jutrzenka Warta", "Warta", "JW", "Stadion MKS Jutrzenka", "Deczyńskiego 3, Warta", "3954"),
  k("Warta II Sieradz", "Sieradz", "WS", "Stadion MOSiR / boisko boczne", "Sportowa 1, Sieradz", "7247"),
  k("UKS Galewice", "Galewice", "UG", "Boisko UKS Galewice", "Parkowa, Galewice", "8385"),
  k("TS Janiszewice", "Janiszewice", "TJ", "Boisko TS Janiszewice", "Janiszewice 17", "4170"),
  k("Warta Działoszyn", "Działoszyn", "WD", "Stadion Miejski", "Sportowa 1, Działoszyn", "3958"),
  k("Warta Osjaków", "Osjaków", "WO", "Stadion GLKS Warta", "Wieluńska 26, Osjaków", "4008"),
  k("Piast Błaszki", "Błaszki", "PB", "Stadion LKS Piast", "Sportowa 1, Błaszki", "4000"),
  k("Prosna Wieruszów", "Wieruszów", "PW", "Stadion WKS Prosna", "Sportowa 4, Wieruszów", "4009"),
  k("Pogoń Zduńska Wola", "Zduńska Wola", "PZW", "Boisko MGUKS Pogoń", "Łaska 90, Zduńska Wola", "3957"),
  k("Zawisza Pajęczno", "Pajęczno", "ZP", "Stadion Miejski", "Rekreacyjna 40, Pajęczno", "3961"),
  k("UMKS Korab Łask", "Łask", "UKŁ", "Stadion Miejski", "Armii Krajowej 5a, Łask", "7692"),
  k("Astoria Szczerców", "Szczerców", "AS", "Stadion LKS Astoria", "Rzeczna 7, Szczerców", "3963"),
  k("Złoczevia Złoczew", "Złoczew", "ZZ", "Boisko KS Złoczewia", "Lututowska 53, Złoczew", "4166"),
  k("LUKS Bałucz", "Bałucz", "LB", "Stadion LUKS Bałucz", "Kolonia Bałucz 32", "4005"),
  k("Olimpia Karsznice", "Karsznice", "OK", "Stadion Miejski", "Stefana Okrzei 1-5, Zduńska Wola", "4048"),
];

// Klasa okręgowa — łódzka (Skierniewice) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_okregowa/Skierniewice__grupa_IV_/
export const LOD_OKR_4: KlubDane[] = [
  k("Unia II Skierniewice", "Skierniewice", "US", "Boisko SP im. Armii Krajowej", "Pojemność, Trzcianna", "7349"),
  k("Start Brzeziny", "Brzeziny", "SB", "Stadion Miejski", "Sportowa 1, Brzeziny", "3966"),
  k("Mazovia Rawa Mazowiecka", "Rawa Mazowiecka", "MRM", "Stadion Miejski", "Zamkowa 3, Rawa Mazowiecka", "3964"),
  k("Pogoń Bełchów", "Bełchów", "PB", "Stadion LKS Pogoń", "Piaskowa 2a, Bełchów", "4022"),
  k("Witonianka Witonia", "Witonia", "WW", "Boisko LUKS Witonianka", "Szkolna 4, Witonia", "4112"),
  k("Orlęta Cielądz", "Cielądz", "OC", "Boisko LKS Orlęta", "Cielądz", "4027"),
  k("UKS SMS Łódź", "Łódź", "USŁ", "Stadion SMS im. K. Górskiego", "Milionowa 12, Łódź", "1465"),
  k("LKS Gałkówek", "Gałkówek", "LG", "Stadion Leśny", "Główna 183, Gałków Duży", "4247"),
  k("SAP Andrespolia Wiśniowa Góra", "Wiśniowa Góra", "SAWG", "Boisko OSiR", "Tuszyńska 113, Wiśniowa Góra", "8944"),
  k("Olimpia Chąśno", "Chąśno", "OC2", "Stadion GKS Olimpia", "Chąśno", "4017"),
  k("KKS Koluszki", "Koluszki", "KK", "Stadion KKS Koluszki", "Żwirki 22, Koluszki", "3972"),
  k("Widok Skierniewice", "Skierniewice", "WS", "Boisko MLKS Widok", "Nowobielańska 102, Skierniewice", "3950"),
  k("Jutrzenka Drzewce", "Drzewce", "JD", "Stadion Gminny", "Wiatraczna 14, Lipce Reymontowskie", "4019"),
  k("Juvenia Wysokienice", "Wysokienice", "JW", "Boisko KS Juvenia", "Wysokienice 32", "4016"),
  k("Laktoza Łyszkowice", "Łyszkowice", "LŁ", "Boisko GLKS Laktoza", "Cmentarna 1, Łyszkowice", "4021"),
  k("Korona Wejsce", "Wejsce", "KW", "Boisko LKS Korona", "Wejsce", "4015"),
];

// Klasa A — łódzka (gr. I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_I/
export const LOD_A_1: KlubDane[] = [
  k("Termy Uniejów", "Uniejów", "TU", "Stadion im. W. Smolarka", "Jakuba Świnki, Uniejów", "3980"),
  k("Róża Kutno", "Kutno", "RK", "Stadion Miejski", "Oziębłowskiego 1, Kutno", "8254"),
  k("Kobra Leźnica Wielka", "Leźnica Wielka", "KLW", "Boisko LKS Kobra", "Leźnica Wielka-Osiedle, Leźnica Wielka", "4131"),
  k("SAP Parzęczew", "Parzęczew", "SP", "Stadion LKS Orzeł", "Św. Rocha 1, Parzęczew", "9238"),
  k("GLKS Sarnów/Dalików", "Dalików", "GS", "Boisko GLKS Sarnów/Dalików", "Łęczycka 3, Dalików", "4106"),
  k("KS II Kutno", "Kutno", "KK", "Stadion Miejski im. Henryka Reymana", "Kościuszki 26, Kutno", "7109"),
  k("Czarni Smardzew", "Smardzew", "CS", "Boisko sportowe", "Krańcowa 19, Łódź", "4242"),
  k("Termy II Poddębice", "Poddębice", "TP", "Centrum Sportu", "Mickiewicza 46, Byczyna", "9913"),
  k("Kotan Ozorków", "Ozorków", "KO", "Stadion Miejski", "Łęczycka 2, Ozorków", "4113"),
  k("Magnat Sierpów", "Sierpów", "MS", "Boisko LKS Magnat", "Sierpów 10a", "4103"),
  k("Ostrowia Ostrowy", "Ostrowy", "OO", "Boisko LKS Ostrovia", "Ostrowy 8", "4104"),
  k("Kanarki Małachowice", "Małachowice", "KM", "Boisko sportowe Kanarki Małachowice", "bn, Małachowice-Kolonia", "4228"),
  k("KP Byszewy", "Byszewy", "KB", "Stadion sportowy Kopanka", "Kopanka 26a", "7409"),
  k("MKS Mianów", "Mianów", "MM", "Boisko MKS Mianów", "Mianów 23", "4254"),
];

// Klasa A — łódzka (gr. II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_II/
export const LOD_A_2: KlubDane[] = [
  k("Jagiellonia Tuszyn", "Tuszyn", "JT", "Stadion Miejski", "Józefa Poniatowskiego 13, Tuszyn", "4128"),
  k("Orzeł Kazimierz", "Kazimierz", "OK", "Boisko KS Orzeł", "Sienkiewicza 25, Kazimierz", "6918"),
  k("Zawisza II Rzgów", "Rzgów", "ZR", "Stadion Miejski im. H. Śmiechowicza", "Tuszyńska 56, Rzgów", "3981"),
  k("Jutrzenka Bychlew", "Bychlew", "JB", "Boisko LKS Jutrzenka", "Bychlew 107e", "4134"),
  k("LKS Kwiatkowice", "Kwiatkowice", "LK", "Stadion Gminny", "Kwiatkowice-Kolonia 8a, Kwiatkowice", "4052"),
  k("Metalowiec Łódź", "Łódź", "MŁ", "Stadion MKS Metalowiec", "Jachowicza 1, Łódź", "6916"),
  k("GLKS Dłutów", "Dłutów", "GD", "Stadion Gminny im. E. Frankowskiego", "Sportowa 4, Dłutów", "3978"),
  k("Kolejarz Łódź", "Łódź", "KŁ", "Stadion ŁKP Kolejarz", "Srebrzyńska 95, Łódź", "6564"),
  k("Włókniarz Konstantynów Łódzki", "Konstantynów Łódzki", "WKŁ", "Stadion MOSiR", "Plac Wolności 60, Konstantynów Łódzki", "3969"),
  k("Victoria Rąbień", "Rąbień", "VR", "Stadion TS Victoria", "Słowiańska 5, Rąbień", "4251"),
  k("Włókniarz II Pabianice", "Pabianice", "WP", "Stadion MOSiR", "Grota Roweckiego 3, Pabianice", "7213"),
  k("Victoria Łódź", "Łódź", "VŁ", "Stadion ChKS", "Kosynierów Gdyńskich 18, Łódź", "4255"),
  k("AKS SMS III Łódź", "Łódź", "ASŁ", "Stadion SMS im. K. Górskiego", "Milionowa 12, Łódź"),
  k("Victoria Szadek", "Szadek", "VS", "Stadion LKS Victoria", "Sieradzka 18, Szadek", "4043"),
];

// Klasa A — łódzka (gr. III) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_III/
export const LOD_A_3: KlubDane[] = [
  k("Football Campus Tomaszów Mazowiecki", "Tomaszów Mazowiecki", "FCTM", "Stadion im. Braci Gadajów", "Nowowiejska 9/27, Tomaszów Mazowiecki", "9571"),
  k("Kasztelan Żarnów", "Żarnów", "KŻ", "Boisko KS Kasztelan", "Pilichowice 77, Żarnów", "4097"),
  k("Inter Sławno", "Sławno", "IS", "Boisko GLKS Inter", "Zielona 2, Sławno", "9043"),
  k("RKS Rzeczyca", "Rzeczyca", "RR", "Boisko RKS Rzeczyca", "ks. Kitowicza 4, Rzeczyca", "4090"),
  k("LKS Białaczów", "Białaczów", "LB", "Boisko LKS Białaczów", "Piotrkowska 22, Białaczów", "4100"),
  k("Olimpia Wola Załężna", "Wola Załężna", "OWZ", "Boisko LKS Olimpia", "Wola Załężna", "4222"),
  k("IKS Inowłódz", "Inowłódz", "II", "Boisko LKS IKS Inowłódz", "Spalska 5, Inowłódz", "4218"),
  k("LKS Radzice", "Radzice", "LR", "Boisko LKS Radzice", "Radzice Duże 168B", "4089"),
  k("Skalnik II Sulejów", "Sulejów", "SS", "Boisko MGKS Skalnik", "Konecka 45, Sulejów", "7459"),
  k("Relax Czerniewice", "Czerniewice", "RC", "Boisko LKS Relax", "Mazowiecka 39, Czerniewice", "4093"),
  k("LKS Lubochnia", "Lubochnia", "LL", "Stadion Gminny", "Łódzka 57a, Lubochnia", "3984"),
  k("KS Paradyż", "Paradyż", "KP", "Stadion KS Paradyż", "Wielka Wola 14", "3952"),
];

// Klasa A — łódzka (gr. IV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_IV/
export const LOD_A_4: KlubDane[] = [
  k("Zapał Krzętów", "Krzętów", "ZK", "Boisko LKS Zapał", "Dolna 78, Krzętów", "4085"),
  k("Pilica Przedbórz", "Przedbórz", "PP", "Stadion MKS Pilica", "Sportowa 1, Przedbórz", "3960"),
  k("Hetman Rusiec", "Rusiec", "HR", "Stadion GOSiR", "Koniecpolskiego 11b, Rusiec", "4081"),
  k("Czarni Rozprza", "Rozprza", "CR", "Stadion GKS Czarni", "Sportowa 7, Rozprza", "4082"),
  k("GKS III Bełchatów", "Bełchatów", "GB", "MCS - boisko treningowe nr 1", "1-go Maja 61, Bełchatów", "7463"),
  k("Victoria Żytno", "Żytno", "VŻ", "Boisko KS Victoria", "Strażacka, Żytno", "4079"),
  k("Grabka Grabica", "Grabica", "GG", "Boisko SP im. Wincentego Witosa", "Szydłów-Kolonia 47", "3998"),
  k("Omega II Kleszczów", "Kleszczów", "OK", "Zespół Boisk Sportowych", "Czyżów", "3983"),
  k("LUKS Gomunice", "Gomunice", "LG", "Stadion GOSiR", "Józefa Piłsudskiego 12, Gomunice", "4078"),
  k("Start Niechcice", "Niechcice", "SN", "Stadion LKS Start", "Sportowa 1a, Niechcice", "4084"),
  k("RKS II Radomsko", "Radomsko", "RR", "Stadion MOSiR", "Kościuszki 3, Radomsko", "6913"),
  k("Lechia Bełchatów", "Bełchatów", "LB", "Powiatowe Centrum Sportu", "Czapliniecka 96, Bełchatów", "8448"),
  k("Sparta Bełchatów", "Bełchatów", "SB", "MCS - boisko treningowe nr 2", "1-go Maja 61, Bełchatów", "9300"),
  k("Orzeł Wola Wiązowa", "Wola Wiązowa", "OWW", "Boisko MKS Orzeł", "Wola Wiązowa 85", "4196"),
];

// Klasa A — łódzka (gr. V) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_V/
export const LOD_A_5: KlubDane[] = [
  k("LKS Zapole", "Zapole", "LZ", "Boisko LKS Zapole", "Zapole 25", "4044"),
  k("UKS Ustków", "Ustków", "UU", "Boisko UKS Ustków", "Ustków 26", "4060"),
  k("Olimpia II Karsznice", "Karsznice", "OK", "Stadion Miejski", "Stefana Okrzei 1-5, Zduńska Wola", "6457"),
  k("Ekolog II Wojsławice", "Wojsławice", "EW", "Boisko LKS Ekolog", "Wojsławice 105", "9576"),
  k("Iskra Stolec", "Stolec", "IS", "Boisko KS Iskra", "Stolec", "4164"),
  k("Prosna Wyszanów", "Wyszanów", "PW", "Boisko LKS Prosna", "Szkolna 7, Wyszanów", "4071"),
  k("LZS Centra Walichnowy", "Walichnowy", "LCW", "Boisko LZS Centra", "Szkolna 30, Walichnowy", "6491"),
  k("LGKS Charłupia Mała", "Charłupia Mała", "LCM", "Boisko LGKS Charłupia Mała", "Szkolna 17, Charłupia Mała", "4002"),
  k("KS Osiek", "Osiek", "KO", "Boisko KS Osiek", "Osiek 120", "4188"),
  k("Widawia Widawa", "Widawa", "WW", "Stadion Gminny", "Ułańska 8, Widawa", "4012"),
  k("UKS II Galewice", "Galewice", "UG", "Boisko UKS Galewice", "Parkowa, Galewice", "9242"),
  k("Ostrovia Ostrówek", "Ostrówek", "OO", "Boisko GOSiR w Ostrówku", "Pojemność, Ostrówek", "4057"),
  k("Sokół Goszczanów", "Sieradz", "SG", "Stadion MOSiR / boisko boczne", "Sportowa 1, Sieradz", "4046"),
  k("GKS Gruszczyce", "Gruszczyce", "GG", "Boisko TS Gruszczyce", "Gruszczyce 45", "4058"),
  k("GKS Sędziejowice", "Sędziejowice", "GS", "Stadion Gminny", "Sędziejowice", "6936"),
];

// Klasa A — łódzka (gr. VI) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_VI/
export const LOD_A_6: KlubDane[] = [
  k("KS Radoszewice", "Radoszewice", "KR", "Boisko szkolne", "Radoszewice 1b", "4203"),
  k("LKS Wierzchlas", "Wierzchlas", "LW", "Stadion Gminny", "Sportowa, Kraszkowice", "4066"),
  k("LZS Staw", "Staw", "LS", "Boisko sportowe Czarnożyły", "Czarnożyły 17A", "4190"),
  k("Słowian Dworszowice", "Dworszowice", "SD", "Boisko LKS Słowianin", "Szkolna 4, Dworszowice Pakoszowe", "4063"),
  k("GKS Czastary", "Czastary", "GC", "Boisko GKS Czastary", "Wolności 40, Czastary", "4064"),
  k("LZS Kiełczygłów", "Kiełczygłów", "LK", "Boisko sportowe", "Pojemność, Obrów", "4199"),
  k("Orion Olewin", "Olewin", "OO", "Boisko Orion Olewin", "98-300, Olewin", "6578"),
  k("Victoria Skomlin", "Skomlin", "VS", "Stadion KS Victoria", "Kusocińskiego 62, Skomlin", "4072"),
  k("Płomień Makowiska", "Makowiska", "PM", "Boisko LKS Płomień", "Szkolna 43, Makowiska", "4202"),
  k("Start Łubnice", "Łubnice", "SŁ", "Boisko Sportowe Start Łubnice", "Leśna 4, Łubnice", "4014"),
  k("GLKS Strzelce Wielkie", "Strzelce Wielkie", "GSW", "Boisko sportowe", "Sportowa, Strzelce Wielkie", "4010"),
  k("LZS Łaszew", "Łaszew", "LŁ", "Boisko LZS Łaszew", "Łaszew Rządowy 96", "4076"),
  k("GLKS Biała", "Biała Druga", "GB", "Stadion GLKS Biała", "Biała Druga 4a", "4069"),
  k("Czarni Rząśnia", "Rząśnia", "CR", "Stadion LKS Czarni", "1 Maja 37a, Rząśnia", "3965"),
];

// Klasa A — łódzka (gr. VII) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_VII/
export const LOD_A_7: KlubDane[] = [
  k("Pelikan II Łowicz", "Łowicz", "PŁ", "Stadion KS Pelikan", "Starzyńskiego 6/8, Łowicz", "4018"),
  k("Naprzód Jamno", "Jamno", "NJ", "Boisko SKF Naprzód", "Jamno 71", "4148"),
  k("Zjednoczeni II Stryków", "Stryków", "ZS", "Stadion im. Mirosława Koprowskiego", "Brzezińska 24, Stryków", "4119"),
  k("GKS Bedlno", "Pniewo", "GB", "Boisko GKS Bedlno", "Pniewo", "4107"),
  k("Dar Placencja", "Placencja", "DP", "Boisko LKS Dar", "Placencja", "4040"),
  k("AMII Nowosolna Łódź", "Łódź", "ANŁ", "Stadion KS Nowosolna", "Grabińska 3b, Łódź", "6909"),
  k("Zryw II Wygoda", "Wygoda", "ZW", "Boisko SKF Zryw", "Wygoda", "8718"),
  k("LKS II Gałkówek", "Gałkówek", "LG", "Stadion Leśny", "Główna 183, Gałków Duży", "6571"),
  k("SAP Andrespolia II Wiśniowa Góra", "Wiśniowa Góra", "SAWG", "Boisko OSiR", "Tuszyńska 113, Wiśniowa Góra", "9657"),
  k("SPMKS Żychlin", "Żychlin", "SŻ", "Stadion Miejski", "Waryńskiego 4, Żychlin", "8121"),
  k("Czarni Bednary", "Bednary", "CB", "Boisko LKS Czarni", "Szkolna, Bednary", "4024"),
  k("Victoria Bielawy", "Bielawy", "VB", "Boisko Gminne", "Parzew, Bielawy", "4154"),
  k("Sokół Popów", "Bielawy", "SP", "Boisko Gminne", "Parzew, Bielawy", "4120"),
  k("Błękitni Dmosin", "Dmosin", "BD", "Boisko LZS Błękitni", "Dmosin Drugi 92, Dmosin", "4121"),
];

// Klasa A — łódzka (gr. VIII) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_A/lodzka_VIII/
export const LOD_A_8: KlubDane[] = [
  k("GLKS Wołucza", "Wołucza", "GW", "Boisko GLKS Wołucza", "Wołucza 14", "4034"),
  k("LZS II Justynów", "Justynów", "LJ", "Boisko LZS Justynów", "Główna 82, Justynów", "9239"),
  k("Manchatan Nowy Kawęczyn", "Nowy Kawęczyn", "MNK", "Boisko SP im. Armii Krajowej", "Pojemność, Trzcianna", "4039"),
  k("Macovia Maków", "Maków", "MM", "Boisko LZS Macovia", "Akacjowa 2, Maków", "4031"),
  k("Białka Biała Rawska", "Biała Rawska", "BBR", "Boisko MGKS Białka", "Polna 40, Biała Rawska", "6585"),
  k("Olympic Słupia", "Słupia", "OS", "Boisko KS Olympic", "Słupia 53", "4020"),
  k("Olimpia Jeżów", "Jeżów", "OJ", "Stadion GLKS Olimpia", "Kaczeńcowa 1, Jeżów", "4023"),
  k("Mazovia II Rawa Mazowiecka", "Rawa Mazowiecka", "MRM", "Stadion Miejski", "Zamkowa 3, Rawa Mazowiecka", "4146"),
  k("Start Pukinin", "Konopnica", "SP", "Boisko KS Sobpol", "Konopnica 46a", "4141"),
  k("Sierakowianka Sierakowice", "Sierakowice", "SS", "Boisko GLKS Sierakowianka", "Sierakowice Lewe", "4035"),
  k("GKS Głuchów", "Głuchów", "GG", "Boisko GKS Głuchów", "Sportowa 1, Głuchów", "4143"),
  k("Sokół Regnów", "Regnów", "SR", "Boisko LKS Sokół", "Regnów 95", "4033"),
  k("Pogoń Godzianów", "Godzianów", "PG", "Stadion Gminny", "Malownicza, Godzianów", "4037"),
  k("Jutrzenka Mokra Prawa", "Mokra Prawa", "JMP", "Boisko LKS Jutrzenka", "Mokra Prawa 56c", "4150"),
];

// Klasa B — łódzka (gr. I) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_I/
export const LOD_B_1: KlubDane[] = [
  k("Stal II Głowno", "Głowno", "SG", "Stadion Miejski", "Kopernika 37, Głowno", "3979"),
  k("Boruta III Zgierz", "Zgierz", "BZ", "Stadion MOSiR", "Wschodnia 2, Zgierz", "3953"),
  k("SAP II Parzęczew", "Parzęczew", "SP", "Stadion LKS Orzeł", "Św. Rocha 1, Parzęczew", "9569"),
  k("KAS II Konstantynów Łódzki", "Konstantynów Łódzki", "KKŁ", "Stadion MOSiR", "Plac Wolności 60, Konstantynów Łódzki", "9235"),
  k("Bzura II Ozorków", "Ozorków", "BO", "Boisko w Lesie Miejskim", "Leśna 1, Ozorków", "9910"),
  k("Włókniarz II Konstantynów Łódzki", "Konstantynów Łódzki", "WKŁ", "Stadion MOSiR", "Plac Wolności 60, Konstantynów Łódzki", "7689"),
  k("Łódzki Klub Sportowy", "Łódź", "ŁKS", "Piłkarski Ośrodek Treningowy UMŁ", "Minerska 19, Łódź", "8445"),
  k("Olimpijczyk Pęczniew", "Pęczniew", "OP", "Boisko LKS Sazan", "Sportowa 5, Pęczniew", "9912"),
  k("Metalowiec II Łódź", "Łódź", "MŁ", "Stadion MKS Metalowiec", "Jachowicza 1, Łódź", "6916"),
  k("KS Ner Łódzki", "Łódź", "KNŁ", "Stadion SMS im. K. Górskiego", "Milionowa 12, Łódź", "4256"),
];

// Klasa B — łódzka (gr. II) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_II/
export const LOD_B_2: KlubDane[] = [
  k("MKS Krośniewianka", "Krośniewice", "MK", "Stadion Miejski", "Kolejowa, Krośniewice", "10061"),
  k("Górnik Łęczyca", "Łęczyca", "GŁ", "Stadion Miejski", "Kaliska 15, Łęczyca", "4115"),
  k("Zryw Śliwniki", "Śliwniki", "ZŚ", "Stadion LKS Zryw", "Śliwniki 15a", "4232"),
  k("Malina Piątek", "Piątek", "MP", "Stadion LKS Malina", "Szkolna 1, Piątek", "4124"),
  k("Start Szczawin", "Szczawin", "SS", "Boisko LKS Start", "Kościelna, Szczawin", "4243"),
  k("Iskra Góra Świętej Małgorzaty", "Góra Świętej Małgorzaty", "IGŚM", "Kompleks Sportowy", "Góra Świętej Małgorzaty 42a", "4235"),
  k("LKS Świnice Warckie", "Świnice Warckie", "LŚW", "Boisko LKS Świnice Warckie", "Spółdzielców 10, Świnice Warckie", "4108"),
  k("Victoria Grabów", "Grabów", "VG", "Stadion LKS Victoria", "Dąbska 4a, Grabów", "4102"),
  k("Grom Powodów", "Powodów", "GP", "Boisko KS Grom", "Powodów Trzeci 6", "4236"),
  k("LKS Dąbrówka", "Dąbrówka", "LD", "Boisko Dąbrówka Sowice", "Ogrodowa 32, Dąbrówka-Sowice", "4123"),
  k("LKS Modlna", "Modlna", "LM", "Boisko sportowe Kanarki Małachowice", "bn, Małachowice-Kolonia", "4237"),
  k("GKS Byszew", "Byszew", "GB", "Boisko GKS Byszew", "Byszew 49", "4110"),
  k("Sokół Skromnica", "Skromnica", "SS2", "Boisko", "Cedrowice 36", "4239"),
];

// Klasa B — łódzka (gr. III) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_III/
export const LOD_B_3: KlubDane[] = [
  k("KKS II Koluszki", "Koluszki", "KK", "Boisko OSiR", "Tuszyńska 113, Wiśniowa Góra", "6567"),
  k("KS II Ner Łódzki", "Łódź", "KNŁ", "Boisko sportowe NER", "Milionowa 12, Łódź", "9042"),
  k("Sokół Lutomiersk", "Lutomiersk", "SL", "Stadion Lekkoatletyczny z Kompleksem Boisk Sportowych", "Mickiewicza 4, Lutomiersk", "7344"),
  k("Błękitni Ciosny", "Ciosny", "BC", "Boisko LKS Start", "Kościelna, Szczawin", "7099"),
  k("Polonia Andrzejów", "Andrzejów", "PA", "Boisko LKS Polonia Andrzejów", "Rokicińska 450, Łódź", "3970"),
  k("Powstaniec Dobra", "Lipka", "PD", "Boisko piłkarskie", "Lipka", "4241"),
  k("Miazga Brójce", "Brójce", "MB", undefined, undefined, "9918"),
  k("Unia Wzniesień Łódzkich Plichtów", "Plichtów", "UWŁP", "Stadion sportowy Kopanka", "Kopanka 26a", "8447"),
  k("AMII Nowosolna II Łódź", "Łódź", "ANŁ", "Stadion KS Nowosolna", "Grabińska 3b, Łódź", "7852"),
];

// Klasa B — łódzka (gr. IV) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_IV/
export const LOD_B_4: KlubDane[] = [
  k("Concordia II Piotrków Trybunalski", "Piotrków Trybunalski", "CPT", "Stadion Miejski", "Franciszka Żwirki 6, Piotrków Trybunalski", "9573"),
  k("Stal II Niewiadów", "Niewiadów", "SN", "Stadion GOSiR", "Osiedle Niewiadów 40, Niewiadów", "9572"),
  k("Polonia Rokiciny", "Rokiciny", "PR", "Boisko LKS Polonia", "Tomaszowska 9, Rokiciny", "4091"),
  k("Luciąża Przygłów", "Przygłów", "LP", "Boisko LKS Luciąża", "Topolowa 45, Przygłów", "4083"),
  k("Pionier Baby", "Baby", "PB", "Boisko LKS Pionier", "Sportowa 42/44, Baby", "4092"),
  k("Zjednoczeni Budziszewice", "Budziszewice", "ZB", "Boisko KS Zjednoczeni", "Józefów Stary, Budziszewice", "4223"),
  k("Inter II Sławno", "Sławno", "IS", "Boisko GLKS Inter", "Zielona 2, Sławno", "9043"),
  k("Błysk Aleksandrów", "Aleksandrów", "BA", "Stadion LKS Błysk Aleksandrów", "Pojemność, Aleksandrów", "4219"),
  k("LKS Czarnocin", "Czarnocin", "LC", "Boisko LKS Czarnocin", "Juliusza Poniatowskiego 5c, Czarnocin", "4220"),
  k("Tęcza Janków", "Janków", "TJ", "Boisko LZS Tęcza", "Janków 6", "4096"),
  k("LKS Mniszków", "Mniszków", "LM", "Stadion Gminny", "Piotrkowska 72, Mniszków", "3989"),
  k("LKS Atom Januszewice", "Januszewice", "LAJ", "Boisko LKS Atom", "Januszewice", "4095"),
  k("Inter Gomulin", "Gomulin", "IG", undefined, undefined, "9939"),
];

// Klasa B — łódzka (gr. V) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_V/
export const LOD_B_5: KlubDane[] = [
  k("LKS Dobryszyce", "Dobryszyce", "LD", "Boisko LKS Dobryszyce", "Szkolna 4, Dobryszyce", "4210"),
  k("LKS Mierzyn", "Mierzyn", "LM", "Stadion Piłkarski", "Mierzyn 134", "3962"),
  k("VIS Gidle", "Gidle", "VG", "Stadion LKS VIS", "Częstochowska 49, Gidle", "4207"),
  k("Motor Bujniczki", "Bujniczki", "MB", "Gminny Stadion Sportowy", "Cmentarna 1, Gorzkowice", "4221"),
  k("Włókniarz II Zelów", "Zelów", "WZ", "Stadion im. Krzysztofa Surlita", "Piotrkowska 55/57, Zelów", "7696"),
  k("Victoria Woźniki", "Woźniki", "VW", "Boisko LZS Victoria", "Woźniki 74, Woźniki", "4216"),
  k("Czartoria Ręczno", "Ręczno", "CR", "Stadion LUKS Czartoria", "Piotrkowska 16, Ręczno", "8140"),
  k("LUKS II Gomunice", "Gomunice", "LG", "Stadion GOSiR", "Józefa Piłsudskiego 12, Gomunice", "9044"),
  k("Polonia II Gorzędów", "Gorzędów", "PG", "Stadion LKS Polonia", "Mickiewicza 3, Gorzędów", "9045"),
  k("Świt II Kamieńsk", "Kamieńsk", "ŚK", "Stadion im. mjr Antoniego Maszewskiego", "Sportowa 3, Kamieńsk", "4211"),
  k("Ruch Chrzanowice", "Chrzanowice", "RC", "Boisko KS Ruch", "Włodzimierza Łuckiego 45, Chrzanowice", "4087"),
  k("KS Grocholice", "Grocholice", "KG", "Boisko KSG Grocholice", "Poręby 6, Bełchatów", "4212"),
  k("Sokół Kaszewice", "Kaszewice", "SK", "Boisko KSG Grocholice", "Poręby 6, Bełchatów", "9937"),
];

// Klasa B — łódzka (gr. VI) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_VI/
export const LOD_B_6: KlubDane[] = [
  k("LKS Kobierzycko", "Kobierzycko", "LK", "Boisko Kobierzycko", "Kobierzycko 50/13", "4004"),
  k("MUKS Wróblew", "Wróblew", "MW", "Boisko szkolne", "Wągłczew 1", "6581"),
  k("GKS Chojne", "Chojne", "GC", "Boisko GKS Chojne", "Chojne", "4045"),
  k("LKS Kalinowa", "Kalinowa", "LK2", "Boisko LKS Kalinowa", "Kalinowa", "4167"),
  k("Inter Woźniki", "Woźniki", "IW", "Boisko KS Inter Woźniki", "Nadwarciańska, Sieradz", "4177"),
  k("LZS Brąszewice", "Brąszewice", "LB", "Boisko LZS Brąszewice", "Starowiejska 1, Brąszewice", "4007"),
  k("LKS Pyszków", "Pyszków", "LP", "Stadion Gminny", "Szkolna 2, Brzeźnio", "4165"),
  k("Hetman Sieradz", "Sieradz", "HS", "Stadion MOSiR / boisko boczne", "Sportowa 1, Sieradz", "8710"),
  k("ULKS Zryw Brzeźnio", "Brzeźnio", "UZB", "Stadion Gminny", "Szkolna 2, Brzeźnio", "6583"),
  k("LKS Kamienna", "Kamienna", "LK3", "Boisko LKS Kamienna", "Kamienna Wieś 1", "4169"),
];

// Klasa B — łódzka (gr. VII) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_VII/
export const LOD_B_7: KlubDane[] = [
  k("KS Rębieskie", "Rębieskie", "KR", "Boisko KS Rębieskie", "Rębieskie", "8713"),
  k("RKS Rychłocice", "Rychłocice", "RR", "Boisko piłkarskie", "Rychłocice", "4059"),
  k("Rokita Rokitnica", "Ostrów", "RR2", "Boisko ZSM-T", "Dworska 2, Ostrów", "4051"),
  k("Pisia Zygry", "Zygry", "PZ", "Boisko GKS Pisia", "Zygry 84", "4252"),
  k("Amatorzy Zapolice", "Zapolice", "AZ", "Stadion Gminny", "Strońsko", "6229"),
  k("Talent Burzenin", "Burzenin", "TB", "Stadion Gminny w Burzeninie", "Spacerowa 9, Burzenin", "9575"),
  k("Orkan II Buczek", "Buczek", "OB", "Stadion Gminny", "Parkowa 1, 98-113 Buczek", "8384"),
  k("UKS Wiewiórczyn", "Wiewiórczyn", "UW", "Stadion Miejski", "Armii Krajowej 5a, Łask", "8046"),
  k("Victoria II Szadek", "Szadek", "VS", "Stadion LKS Victoria", "Sieradzka 18, Szadek", "4178"),
  k("LZS Chrząstawa", "Chrząstawa", "LC", "Stadion Gminny", "Ułańska 8, Widawa", "4179"),
];

// Klasa B — łódzka (gr. VIII) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_VIII/
export const LOD_B_8: KlubDane[] = [
  k("Warta II Osjaków", "Osjaków", "WO", "Stadion GLKS Warta", "Wieluńska 26, Osjaków", "9243"),
  k("Zawisza II Pajęczno", "Pajęczno", "ZP", "Stadion", "Biała 37", "6935"),
  k("GKS Siemkowice", "Siemkowice", "GS", "Boisko GKS Siemkowice", "Parkowa 2, Siemkowice", "4061"),
  k("Zryw Ożegów", "Ożegów", "ZO", "Stadion w Ożegowie", "Leśna 1, Ożegów", "4195"),
  k("Piast Ruda", "Ruda", "PR", "Boisko LKS Masłowice", "Sportowa 8, Masłowice", "4191"),
  k("KS Kraszkowice", "Kraszkowice", "KK", "Stadion Gminny", "Sportowa, Kraszkowice", "4197"),
  k("LZS Pątnów", "Pątnów", "LP", "Stadion LZS Pątnów", "Pątnów 33B", "4181"),
  k("Warta II Działoszyn", "Działoszyn", "WD", "Stadion Miejski", "Sportowa 1, Działoszyn", "6561"),
  k("Orion II Olewin", "Olewin", "OO", "Boisko Orion Olewin", "98-300, Olewin", "9936"),
];

// Klasa B — łódzka (gr. IX) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_IX/
export const LOD_B_9: KlubDane[] = [
  k("Mogre Mokrsko", "Mokrsko", "MM", "Boisko Mokrsko", "Mokrsko 254", "9241"),
  k("Jaga Lututów", "Lututów", "JL", "Boisko LKS Jaga", "Ogrodowa 9, Lututów", "4073"),
  k("KKS Kurów", "Kurów", "KK", "Boisko KKS Kurów", "Wieluńska 11, Kurów", "4065"),
  k("LZS Młynisko", "Młynisko", "LM", "Boisko LZS Młynisko", "Młynisko 1", "4185"),
  k("Zryw Wójcin", "Wójcin", "ZW", "Boisko Sportowe LKS \"Zryw Wójcin\"", "Wieluńska 1, Wójcin", "4184"),
  k("KS Ożarów", "Ożarów", "KO", "Boisko Gminne w Ożarowie", "Ożarów 1", "9240"),
  k("LKS Masłowice", "Masłowice", "LM2", "Boisko LKS Masłowice", "Sportowa 8, Masłowice", "4062"),
  k("Start Świątkowice", "Świątkowice", "SŚ", undefined, undefined, "4182"),
  k("KS Sokolniki", "Sokolniki", "KS", "Boisko KS Sokolniki", "Kaliska 1, Sokolniki", "8947"),
];

// Klasa B — łódzka (gr. X) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_X/
export const LOD_B_10: KlubDane[] = [
  k("Start II Brzeziny", "Brzeziny", "SB", "Stadion Miejski", "Sportowa 1, Brzeziny", "8138"),
  k("Sercovia Koluszki", "Koluszki", "SK", "Boisko KS Zjednoczeni", "Józefów Stary, Budziszewice", "9303"),
  k("Korona Stary Dwór", "Konopnica", "KSD", "Boisko KS Sobpol", "Konopnica 46a", "4142"),
  k("Pogoń Rogów", "Rogów", "PR", "Stadion Leśny", "Sportowa, Rogów", "3977"),
  k("KS 67 Stars Rawa Mazowiecka", "Rawa Mazowiecka", "KSRM", "Boisko GLKS Wołucza", "Wołucza 14", "9934"),
  k("Wola Wola Chojnata", "Chojnata", "WWC", "Boisko MGKS Białka", "Polna 40, Biała Rawska", "4145"),
  k("KS Jordanów", "Jordanów", "KJ", "Boisko sportowe Gałkówek-Kolonia", "Gałkówek-Kolonia 38", "9570"),
  k("Białka II Biała Rawska", "Biała Rawska", "BBR", "Boisko MGKS Białka", "Polna 40, Biała Rawska", "9935"),
  k("Sobpol Konopnica", "Konopnica", "SK2", "Boisko KS Sobpol", "Konopnica 46a", "4038"),
  k("Victoria Chrząszczew", "Chrząszczew", "VC", "Boisko MGKS Białka", "Polna 40, Biała Rawska", "4138"),
];

// Klasa B — łódzka (gr. XI) (8) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_XI/
export const LOD_B_11: KlubDane[] = [
  k("Orzeł Nieborów", "Nieborów", "ON", "Stadion LKS Orzeł", "Heleny Radziwiłłowej, Nieborów", "3955"),
  k("Kalina Domaniewice", "Domaniewice", "KD", "Boisko Gminne", "Główna 13, Domaniewice", "9311"),
  k("Pogoń II Bełchów", "Bełchów", "PB", "Stadion LKS Pogoń", "Piaskowa 2a, Bełchów", "9079"),
  k("Laktoza II Łyszkowice", "Łyszkowice", "LŁ", "Boisko GLKS Laktoza", "Cmentarna 1, Łyszkowice", "9577"),
  k("Widok II Skierniewice", "Skierniewice", "WS", "Boisko MLKS Widok", "Nowobielańska 102, Skierniewice", "10060"),
  k("Victoria Zabostów Duży", "Zabostów Duży", "VZD", "Boisko Victoria Zabostów", "Pojemność, Kompina", "4152"),
  k("Rawka Bolimów", "Bolimów", "RB", "Boisko GKS Rawka", "Bolimów", "4028"),
  k("Naprzód II Jamno", "Jamno", "NJ", "Boisko SKF Naprzód", "Jamno 71", "9578"),
];

// Klasa B — łódzka (gr. XII) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lodzkie/Klasa_B/lodzka_XII/
export const LOD_B_12: KlubDane[] = [
  k("Astra Zduny", "Zduny", "AZ", "Boisko SKS Astra", "Górnki Strugieńskie, Zduny", "4026"),
  k("Olimpia II Chąśno", "Chąśno", "OC", "Stadion GKS Olimpia", "Chąśno", "8717"),
  k("Sokół II Popów", "Popów", "SP", "Boisko LKS Sokół", "Popów Głowieński", "4120"),
  k("Start Złaków Borowy", "Złaków Borowy", "SZB", "Boisko LKS Start", "Nowy Złaków 27", "4151"),
  k("Olimpia Oporów", "Oporów", "OO", "Boisko KS Olimpia", "Oporów 57", "4231"),
  k("Fair Play Kutno", "Kutno", "FPK", "Boisko ze sztuczną murawą przy SP nr 9", "Władysława Jagiełły 6, Kutno", "8386"),
  k("Fenix Boczki", "Boczki Chełmońskie", "FB", "Boisko LKS Fenix", "Boczki Chełmońskie 102", "4156"),
  k("Kopernik Kiernozia", "Kiernozia", "KK", "Boisko LKS Kopernik", "Kiernozia", "4155"),
  k("KS Żychlin", "Żychlin", "KŻ", undefined, undefined, "6566"),
];

const GORA = [...GORA_KRAJOWA, { nazwa: "Betclic 3. Liga, gr. I", kluby: III_LIGA_GR1 }, { nazwa: "IV liga łódzka", kluby: LOD_IV }];
export const LOD_S1: Sciezka = {
  id: "lodzkie-lodz-klasa-b-gr-i", nazwa: "Łódzkie — Łódź / klasa B gr. I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Łódź)", kluby: LOD_OKR_1 },
    { nazwa: "Klasa A — łódzka (gr. II)", kluby: LOD_A_2 },
    { nazwa: "Klasa B — łódzka (gr. I)", kluby: LOD_B_1 },
  ],
};
export const LOD_S2: Sciezka = {
  id: "lodzkie-lodz-klasa-b-gr-ii", nazwa: "Łódzkie — Łódź / klasa B gr. II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Łódź)", kluby: LOD_OKR_1 },
    { nazwa: "Klasa A — łódzka (gr. I)", kluby: LOD_A_1 },
    { nazwa: "Klasa B — łódzka (gr. II)", kluby: LOD_B_2 },
  ],
};
export const LOD_S3: Sciezka = {
  id: "lodzkie-lodz-klasa-b-gr-iii", nazwa: "Łódzkie — Łódź / klasa B gr. III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Łódź)", kluby: LOD_OKR_1 },
    { nazwa: "Klasa A — łódzka (gr. II)", kluby: LOD_A_2 },
    { nazwa: "Klasa B — łódzka (gr. III)", kluby: LOD_B_3 },
  ],
};
export const LOD_S4: Sciezka = {
  id: "lodzkie-piotrkow-trybunalski-klasa-b-gr-iv", nazwa: "Łódzkie — Piotrków Trybunalski / klasa B gr. IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Piotrków Trybunalski)", kluby: LOD_OKR_2 },
    { nazwa: "Klasa A — łódzka (gr. III)", kluby: LOD_A_3 },
    { nazwa: "Klasa B — łódzka (gr. IV)", kluby: LOD_B_4 },
  ],
};
export const LOD_S5: Sciezka = {
  id: "lodzkie-sieradz-klasa-b-gr-ix", nazwa: "Łódzkie — Sieradz / klasa B gr. IX",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Sieradz)", kluby: LOD_OKR_3 },
    { nazwa: "Klasa A — łódzka (gr. VI)", kluby: LOD_A_6 },
    { nazwa: "Klasa B — łódzka (gr. IX)", kluby: LOD_B_9 },
  ],
};
export const LOD_S6: Sciezka = {
  id: "lodzkie-piotrkow-trybunalski-klasa-b-gr-v", nazwa: "Łódzkie — Piotrków Trybunalski / klasa B gr. V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Piotrków Trybunalski)", kluby: LOD_OKR_2 },
    { nazwa: "Klasa A — łódzka (gr. IV)", kluby: LOD_A_4 },
    { nazwa: "Klasa B — łódzka (gr. V)", kluby: LOD_B_5 },
  ],
};
export const LOD_S7: Sciezka = {
  id: "lodzkie-sieradz-klasa-b-gr-vi", nazwa: "Łódzkie — Sieradz / klasa B gr. VI",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Sieradz)", kluby: LOD_OKR_3 },
    { nazwa: "Klasa A — łódzka (gr. V)", kluby: LOD_A_5 },
    { nazwa: "Klasa B — łódzka (gr. VI)", kluby: LOD_B_6 },
  ],
};
export const LOD_S8: Sciezka = {
  id: "lodzkie-sieradz-klasa-b-gr-vii", nazwa: "Łódzkie — Sieradz / klasa B gr. VII",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Sieradz)", kluby: LOD_OKR_3 },
    { nazwa: "Klasa A — łódzka (gr. V)", kluby: LOD_A_5 },
    { nazwa: "Klasa B — łódzka (gr. VII)", kluby: LOD_B_7 },
  ],
};
export const LOD_S9: Sciezka = {
  id: "lodzkie-sieradz-klasa-b-gr-viii", nazwa: "Łódzkie — Sieradz / klasa B gr. VIII",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Sieradz)", kluby: LOD_OKR_3 },
    { nazwa: "Klasa A — łódzka (gr. VI)", kluby: LOD_A_6 },
    { nazwa: "Klasa B — łódzka (gr. VIII)", kluby: LOD_B_8 },
  ],
};
export const LOD_S10: Sciezka = {
  id: "lodzkie-skierniewice-klasa-b-gr-x", nazwa: "Łódzkie — Skierniewice / klasa B gr. X",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Skierniewice)", kluby: LOD_OKR_4 },
    { nazwa: "Klasa A — łódzka (gr. VIII)", kluby: LOD_A_8 },
    { nazwa: "Klasa B — łódzka (gr. X)", kluby: LOD_B_10 },
  ],
};
export const LOD_S11: Sciezka = {
  id: "lodzkie-skierniewice-klasa-b-gr-xi", nazwa: "Łódzkie — Skierniewice / klasa B gr. XI",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Skierniewice)", kluby: LOD_OKR_4 },
    { nazwa: "Klasa A — łódzka (gr. VII)", kluby: LOD_A_7 },
    { nazwa: "Klasa B — łódzka (gr. XI)", kluby: LOD_B_11 },
  ],
};
export const LOD_S12: Sciezka = {
  id: "lodzkie-skierniewice-klasa-b-gr-xii", nazwa: "Łódzkie — Skierniewice / klasa B gr. XII",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — łódzka (Skierniewice)", kluby: LOD_OKR_4 },
    { nazwa: "Klasa A — łódzka (gr. VII)", kluby: LOD_A_7 },
    { nazwa: "Klasa B — łódzka (gr. XII)", kluby: LOD_B_12 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// Klasa okręgowa — łódzka (Łódź) → IV liga łódzka  [jedyna grupa szczebla]
// Klasa okręgowa — łódzka (Piotrków Trybunalski) → IV liga łódzka  [jedyna grupa szczebla]
// Klasa okręgowa — łódzka (Sieradz) → IV liga łódzka  [jedyna grupa szczebla]
// Klasa okręgowa — łódzka (Skierniewice) → IV liga łódzka  [jedyna grupa szczebla]
// Klasa A — łódzka (gr. I) → Klasa okręgowa — łódzka (Łódź)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. II) → Klasa okręgowa — łódzka (Łódź)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. III) → Klasa okręgowa — łódzka (Piotrków Trybunalski)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. IV) → Klasa okręgowa — łódzka (Piotrków Trybunalski)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. V) → Klasa okręgowa — łódzka (Sieradz)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. VI) → Klasa okręgowa — łódzka (Sieradz)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. VII) → Klasa okręgowa — łódzka (Skierniewice)  [położenie klubów (najbliższa grupa)]
// Klasa A — łódzka (gr. VIII) → Klasa okręgowa — łódzka (Skierniewice)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. I) → Klasa A — łódzka (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. II) → Klasa A — łódzka (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. III) → Klasa A — łódzka (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. IV) → Klasa A — łódzka (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. V) → Klasa A — łódzka (gr. IV)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. VI) → Klasa A — łódzka (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. VII) → Klasa A — łódzka (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. VIII) → Klasa A — łódzka (gr. VI)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. IX) → Klasa A — łódzka (gr. VI)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. X) → Klasa A — łódzka (gr. VIII)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. XI) → Klasa A — łódzka (gr. VII)  [położenie klubów (najbliższa grupa)]
// Klasa B — łódzka (gr. XII) → Klasa A — łódzka (gr. VII)  [położenie klubów (najbliższa grupa)]
// Awanse/spadki — Aneks nr 1 do RR ŁZPN 2026/27: IV liga 1. → III liga gr. I, 2. → baraże (VI/85); IV liga spadają 15.–18.;
// okręgówki (4×16): mistrzowie + zwycięzca baraży wicemistrzów; spadają 14.–16.; klasa A (8 grup): mistrzowie; spadają 2 ostatnie; klasa B (12 grup): mistrzowie.
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 1, 1, 2];
export const LOD_REGIONY: Sciezka[] = [LOD_S1, LOD_S2, LOD_S3, LOD_S4, LOD_S5, LOD_S6, LOD_S7, LOD_S8, LOD_S9, LOD_S10, LOD_S11, LOD_S12].map((sc) => ({ ...sc, wymiana: WYMIANA }));
