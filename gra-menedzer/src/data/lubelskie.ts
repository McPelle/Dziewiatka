// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo LUBELSKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy (lzpn.pl/regulaminy): Regulamin seniorskich rozgrywek mistrzowskich LZPN 2026/27 (lzpn.pl/regulaminy) — zał. 2/2A (limity, zmiany, licencje trenerskie), § cudzoziemcy, zał. 7 (zasady awansów i spadków 2026/27); Regulamin PP LZPN 2026/27 (uchw. 4/XI/07/2026); nazwy rozgrywek — podsumowania rundy jesiennej na lzpn.pl („Macron 4. Liga”, „Klasa A Lublin, grupa 1”).
// Przydział grup (niższa → wyższa): Klasa B LZPN (10 powiatów) awansuje do klasy A LZPN bez stałego przypisania grup (zał. 7: skład grup ustalany co sezon geograficznie) — przydział wg najbliższego środka grupy klasy A (odległości 19/21/23/3 km)..
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { MALOPOLSKA_REGIONY } from "./malopolska";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga lubelska (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/4_Liga/lubelska/
export const LUBL_IV: KlubDane[] = [
  k("Łada Biłgoraj", "Biłgoraj", "ŁB", "Stadion OSiR", "Targowa 15, Biłgoraj", "70"),
  k("Lublinianka Lublin", "Lublin", "LL", "Stadion KS Lublinianka", "Leszczyńskiego 19, Lublin", "244"),
  k("Lewart Lubartów", "Lubartów", "LL2", "Stadion MOSIR", "Parkowa 6, Lubartów", "9"),
  k("Orlęta Radzyń Podlaski", "Radzyń Podlaski", "ORP", "Stadion Miejski", "Warszawska 77, Radzyń Podlaski", "253"),
  k("Powiślak Końskowola", "Końskowola", "PK", "Stadion KS Powiślak", "Żyrzyńska 21, Końskowola", "60"),
  k("Avia II Świdnik", "Świdnik", "AŚ", "Stadion MKS Avia / boisko boczne", "Sportowa 2, Świdnik", "6862"),
  k("Janowianka Janów Lubelski", "Janów Lubelski", "JJL", "Stadion Miejski", "Sukiennicza 1, Janów Lubelski", "17"),
  k("Świdniczanka Świdnik", "Świdnik", "ŚŚ", "Stadion KS Świdniczanka", "Turystyczna, Świdnik", "149"),
  k("Victoria Łukowa/Chmielek", "Łukowa", "VŁ", "Stadion sportowy", "Łukowa 341", "67"),
  k("Górnik II Łęczna", "Łęczna", "GŁ", "Stadion GKS Górnik - boisko boczne", "Al. Jana Pawła II 13, Łęczna", "5979"),
  k("Tur Milejów", "Milejów", "TM", "Boisko LKS Tur", "Sportowa 1, Milejów-Osada", "140"),
  k("Tomasovia Tomaszów Lubelski", "Tomaszów Lubelski", "TTL", "Stadion Miejski", "Aleja Sportowa 8, Tomaszów Lubelski", "251"),
  k("Granit Bychawa", "Bychawa", "GB", "Stadion Miejski", "Sportowa 8, Bychawa", "52"),
  k("Ruch Ryki", "Ryki", "RR", "Stadion Miejski", "Warszawska 62, Ryki", "20"),
  k("Bug Hanna", "Hanna", "BH", "Stadion Leśny", "Dworska 16, Hanna", "99"),
  k("Orlęta Łuków", "Łuków", "OŁ", "Stadion Miejski", "Warszawska 15, Łuków", "246"),
];

// Klasa okręgowa — lubelska (Biała Podlaska) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_okregowa/Biala_Podlaska/
export const LUBL_OKR_1: KlubDane[] = [
  k("Podlasie II Biała Podlaska", "Biała Podlaska", "PBP", "Zespół Boisk AP TOP54", "Sidorska 8, Biała Podlaska", "8353"),
  k("Victoria Parczew", "Parczew", "VP", "Stadion Miejski", "Al. Jana Pawła II 1, Parczew", "32"),
  k("Grom Kąkolewnica", "Kąkolewnica", "GK", "Stadion Gminny", "Lubelska 16, Kąkolewnica", "22"),
  k("LKS Agrotex Milanów", "Milanów", "LAM", "Stadion LKS Milanów", "Szkolna, Milanów", "92"),
  k("Huragan Międzyrzec Podlaski", "Międzyrzec Podlaski", "HMP", "Stadion Miejski MOSiR", "Pszenna 3, Międzyrzec Podlaski", "82"),
  k("Az-Bud Komarówka Podlaska", "Komarówka Podlaska", "ABKP", "Stadion Gminny", "Lubelska 31a, Komarówka Podlaska", "7390"),
  k("Orzeł Czemierniki", "Czemierniki", "OC", "Stadion LKS Orzeł", "Kocka 45, Czemierniki", "88"),
  k("Lutnia Piszczac", "Piszczac", "LP", "Stadion KS Lutnia", "Cmentarna 20, Piszczac", "21"),
  k("Granica Terespol", "Terespol", "GT", "Stadion Miejski", "Wojska Polskiego 217, Terespol", "31"),
  k("ŁKS Łazy", "Łazy", "ŁŁ", "Boisko ŁKS Łazy", "Łazy 204", "35"),
  k("Red Sielczyk (Biała Podlaska)", "Biała Podlaska", "RS", "Boisko przy Społecznej SP im. H. Sienkiewicza", "Langiewicza 44, Biała Podlaska", "5971"),
  k("KS Drelów", "Drelów", "KD", "Boisko piłkarskie", "Szachy 6", "8892"),
  k("Orlęta II Łuków", "Łuków", "OŁ", "Stadion Miejski", "Warszawska 15, Łuków", "8000"),
  k("Absolwent Domaszewnica", "Domaszewnica", "AD", "Boisko piłkarskie", "Wólka Świątkowa 21", "181"),
  k("Unia Krzywda", "Krzywda", "UK", "Stadion GOSiR", "Osiedlowa 46, Krzywda", "29"),
  k("Sokół Adamów", "Adamów", "SA", "Stadion LKS Sokół", "Targowa 25, Adamów", "28"),
];

// Klasa okręgowa — lubelska (Chełm) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_okregowa/Chelm/
export const LUBL_OKR_2: KlubDane[] = [
  k("Eko Różanka", "Różanka", "ER", "Boisko Eko-Rożanka", "Parkowa 31, Różanka", "6271"),
  k("Granica Dorohusk", "Dorohusk", "GD", "Stadion w Dorohusku", "Szkolna 6, Dorohusk", "48"),
  k("Ogniwo Wierzbica", "Wierzbica", "OW", "Stadion GKS Ogniwo", "Lubelska 8, Wierzbica", "37"),
  k("Frassati Fajsławice", "Fajsławice", "FF", "Boisko sportowe", "Suchodoły 118, Fajsławice", "43"),
  k("Ruch Izbica", "Izbica", "RI", "Stadion KS Ruch", "Sportowa, Izbica", "36"),
  k("Chełmianka II Chełm", "Chełm", "CC", "Boisko sztuczne MOSiR", "Ceramiczna 3, Chełm", "8672"),
  k("Vitrum Wola Uhruska", "Wola Uhruska", "VWU", "Stadion LKS Vitrum", "Sportowa 1, Wola Uhruska", "49"),
  k("Brat Siennica Nadolna", "Siennica Nadolna", "BSN", "Stadion Gminny", "Cukrowni 4, Siennica Nadolna", "41"),
  k("Włodawianka Włodawa", "Włodawa", "WW", "Stadion Miejski", "Józefa Piłsudskiego 28, Włodawa", "7"),
  k("Hetman Żółkiewka", "Żółkiewka-Osada", "HŻ", "Stadion Gminny", "Armii Krajowej, Żółkiewka-Osada", "45"),
  k("Orzeł Srebrzyszcze", "Srebrzyszcze", "OS", "Boisko Gminne", "Sportowa, Srebrzyszcze", "5978"),
  k("Kłos Gmina Chełm", "Chełm", "KGC", "Stadion Sportowy", "Rożdżałów 118, Rożdżałów", "44"),
  k("Unia Rejowiec", "Rejowiec", "UR", "Boisko GKS Unia", "Stanisława Zwierzyńskiego 8c, Rejowiec", "47"),
  k("GKS Łopiennik", "Olszanka", "GŁ", "Boisko GKS Łopiennik", "Olszanka 126a", "8311"),
];

// Klasa okręgowa — lubelska (Lublin) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_okregowa/Lublin/
export const LUBL_OKR_3: KlubDane[] = [
  k("Cisowianka Drzewce", "Drzewce", "CD", "Stadion Mosir", "Kaniowczyków  32, Pulawy", "127"),
  k("Hetman Gołąb", "Gołąb", "HG", "Stadion LKS Hetman", "Sportowa 9, Gołąb", "59"),
  k("Polesie Kock", "Kock", "PK", "Stadion Miejski", "Tadeusza Kościuszki 1, Kock", "58"),
  k("POM/Iskra Piotrowice", "Piotrowice", "PP", "Stadion Gminny", "Piotrowice 94B, Piotrowice", "51"),
  k("Wiara Łęczna", "Łęczna", "WŁ", "Stadion GKS Górnik - boisko boczne", "Al. Jana Pawła II 13, Łęczna", "8652"),
  k("Cisy Nałęczów", "Nałęczów", "CN", "Stadion LKS Cisy", "Ignacego Paderewskiego 9, Nałęczów", "62"),
  k("Opolanin Opole Lubelskie", "Opole Lubelskie", "OOL", "Stadion MKS Opolanin", "Kolejowa 17, Opole Lubelskie", "15"),
  k("Stal Poniatowa", "Poniatowa", "SP", "Stadion OSiR", "11 Listopada 21, Poniatowa", "6"),
  k("Orion Niedrzwica Duża", "Niedrzwica Duża", "OND", "Stadion Gminny", "Parafialna 4, Niedrzwica Kościelna", "14"),
  k("Sygnał Lublin", "Lublin", "SL", "Stadion MKS Sygnał", "Zemborzycka 3, Lublin", "154"),
  k("Trawena Trawniki", "Trawniki", "TT", "Boisko LKS Trawniki", "Trawniki 79A", "145"),
  k("Amator Rososz-Leopoldów", "Rososz", "ARL", "Stadion Amatora", "Rososz 75, Rososz", "121"),
  k("LKS Kamionka", "Kamionka", "LK", "Stadion Miejski", "Lubartowska 44B, Kamionka", "156"),
  k("Piaskovia Piaski", "Piaski", "PP2", "Stadion LKS Piaskovia", "Edwarda Łahody 9, Piaski", "65"),
];

// Klasa okręgowa — lubelska (Zamość) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_okregowa/Zamosc/
export const LUBL_OKR_4: KlubDane[] = [
  k("Graf Chodywańce", "Chodywańce", "GC", "Stadion GLKS Graf", "Chodywańce", "533"),
  k("Tanew Majdan Stary", "Majdan Stary", "TMS", "Stadion Leśny", "Majdan Stary", "71"),
  k("Gryf Gmina Zamość", "Zamość", "GGZ", "Stadion Gminny", "Zawada", "5974"),
  k("BKS Bodaczów", "Bodaczów", "BB", "BKS Bodaczów", "ZOR, Bodaczów", "7775"),
  k("Sokół Zwierzyniec", "Zwierzyniec", "SZ", undefined, undefined, "171"),
  k("Pogoń Łaszczówka", "Łaszczówka", "PŁ", "Boisko KS Pogoń", "Sportowa 1, Łaszczówka", "529"),
  k("Igros Krasnobród", "Krasnobród", "IK", "Stadion Miejski", "Wczasowa, Krasnobród", "79"),
  k("Kryształ Werbkowice", "Werbkowice", "KW", "Stadion GOSiR", "Zamojska 20, Werbkowice", "76"),
  k("Omega Stary Zamość", "Stary Zamość", "OSZ", "Gminny Stadion piłkarski", "Stary Zamość 19A, Stary Zamość", "13"),
  k("Korona Łaszczów", "Łaszczów", "KŁ", "Stadion Miejski", "Sportowa 1, Łaszczów", "75"),
  k("Andoria Mircze", "Mircze", "AM", "Stadion GKS Andoria", "Targowa 17, Mircze", "1492"),
  k("Huragan Hrubieszów", "Hrubieszów", "HH", "Stadion im. Tadeusza Handziuka", "Teptiuków 25", "528"),
  k("Olimpiakos Tarnogród", "Tarnogród", "OT", "LKS Olimpiakos Tarnogród", "Targowa 12, Tarnogród", "173"),
  k("Błękitni Obsza", "Obsza", "BO", "Stadion Gminny", "Obsza 70A, Obsza", "1493"),
  k("Huczwa Tyszowce", "Tyszowce", "HT", "Stadion im. Stanisława Gomoły", "Partyzantów 18, Tyszowce", "8"),
  k("Sparta Łabunie", "Łabunie", "SŁ", "Stadion Sportowy", "Parkowa 9, Łabunie", "77"),
];

// Klasa A — lubelska (Biała Podlaska) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Biala_Podlaska/
export const LUBL_A_1: KlubDane[] = [
  k("Tytan Wisznice", "Wisznice", "TW", "Stadion GLKST Tytan", "Polna 11, Wisznice", "86"),
  k("Dwernicki Stoczek Łukowski", "Stoczek Łukowski", "DSŁ", "Boisko LKS Dwernicki", "Nowoprojektowana 1, Stoczek Łukowski", "34"),
  k("Janowia Janów Podlaski", "Janów Podlaski", "JJP", "Stadion Gminny", "Narutowicza, Janów Podlaski", "27"),
  k("Twierdza Kobylany", "Kobylany", "TK", "Boisko KS Twierdza", "Słoneczna 1/3, Kobylany", "7065"),
  k("Olimpia Okrzeja", "Okrzeja", "OO", "Boisko LZS Olimpia", "Henryka Sienkiewicza 1, Okrzeja", "84"),
  k("Olimpia Jabłoń", "Jabłoń", "OJ", "Stadion sportowy", "Augusta Zamoyskiego 27, Jabłoń", "7675"),
  k("Dąb Dębowa Kłoda", "Dębowa Kłoda", "DDK", "Boisko GLZS Dąb", "Dębowa Kłoda 2, Dębowa Kłoda", "94"),
  k("Lesovia Trzebieszów", "Trzebieszów", "LT", "Boisko Sportowe", "Karwów 84", "9479"),
  k("Orlęta II Radzyń Podlaski", "Radzyń Podlaski", "ORP", "Stadion Miejski - boisko boczne", "Warszawska 77, Radzyń Podlaski", "8372"),
  k("Armaty Stoczek Łukowski", "Stoczek Łukowski", "ASŁ", "Boisko", "Stara Róża 35, Stara Róża", "187"),
  k("Niwa Łomazy", "Łomazy", "NŁ", "Stadion Gminny", "Sportowa 1, Łomazy", "95"),
  k("LZS Dobryń", "Dobryń", "LD", "Boisko LZS Dobryń", "- 142, Dobryń Duży", "25"),
  k("Bizon Jeleniec", "Jeleniec", "BJ", "Boisko ULKS Bizon", "Jeleniec 45, Jeleniec", "24"),
  k("Polesie Serokomla", "Serokomla", "PS", "Boisko GLKS Polesie", "Zagumienna 20, Serokomla", "89"),
  k("Kujawiak Stanin", "Stanin", "KS", "Boisko KS Kujawiak", "Kosuty 4, Stanin", "193"),
];

// Klasa A — lubelska (Chełm) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Chelm/
export const LUBL_A_2: KlubDane[] = [
  k("Sparta Rejowiec Fabryczny", "Rejowiec Fabryczny", "SRF", "Stadion Miejski im. Kazimierza Górskiego", "Lubelska 18, Rejowiec Fabryczny", "19"),
  k("Victoria Żmudź", "Źmudź", "VŻ", "Stadion KS Victoria", "Żmudź-Kolonia, Źmudź", "18"),
  k("Tatran Kraśniczyn", "Kraśniczyn", "TK", "Stadion Gminny", "Kościuszki, Kraśniczyn", "42"),
  k("Start Krasnystaw", "Krasnystaw", "SK", "Stadion Sportowy MOSiR", "Piłsudskiego 48, Krasnystaw", "46"),
  k("Sawena Sawin", "Sawin", "SS", "Stadion sportowy", "Chełmska 5, Sawin", "103"),
  k("Astra Leśniowice", "Leśniowice", "AL", "Boisko KS Astra", "Leśniowice 106c", "104"),
  k("Unia Białopole", "Białopole", "UB", "Stadion Gminny", "Staszica 1, Białopole", "38"),
  k("Znicz Siennica Różana", "Siennica Różana", "ZSR", "Boisko Sportowe", "Siennica Różana 202b", "7311"),
  k("Spółdzielca Siedliszcze", "Siedliszcze", "SS2", "Stadion LKS Spółdzielca", "Sportowa 1, Siedliszcze", "96"),
  k("GKS Pławanice/Kamień", "Pławanice", "GP", "Stadion Sportowy", "Pławanice 33C", "39"),
  k("Start Pawłów", "Pawłów", "SP", "Boisko GKS Start", "Lubelska 23, Pawłów", "6528"),
  k("Ruch II Izbica", "Izbica", "RI", "Stadion KS Ruch", "Sportowa, Izbica", "8910"),
  k("MKS Siedliska", "Suchodoły", "MS", "Boisko", "Suchodoły 106D, Suchodoły", "6527"),
];

// Klasa A — lubelska (Lublin I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Lublin_I/
export const LUBL_A_3: KlubDane[] = [
  k("Tęcza Kraśnik", "Kraśnik", "TK", "Boisko LKS Tęcza", "Oboźna 18, Kraśnik", "118"),
  k("Orzeł Urzędów", "Urzędów", "OU", "Stadion Gminny", "Mikuszewskie 65, Urzędów", "112"),
  k("Sygnał Chodel", "Chodel", "SC", "Boisko MKS Sygnał", "Partyzantów 41, Chodel", "108"),
  k("Perła Borzechów", "Borzechów", "PB", "Stadion GKS Perła", "Borzechów-Kolonia 227", "106"),
  k("GLKS Polichna", "Polichna", "GP", "GLKS \"Kamex\" Polichna", "Polichna 1, Polichna", "115"),
  k("Ruch Popkowice", "Popkowice", "RP", "Stadion LKS Ruch", "Popkowice, Popkowice", "223"),
  k("Wisła Annopol", "Annopol", "WA", "Stadion MGKS Wisła", "Lubelska, Annopol", "53"),
  k("Unia Wilkołaz", "Wilkołaz", "UW", "Stadion KS Unia", "Wilkołaz Pierwszy 5", "54"),
  k("Wodniak Piotrawin-Łaziska", "Piotrawin", "WPŁ", "Boisko GKS Wodniak", "Piotrawin 96A", "200"),
  k("LKS Stróża", "Stróża", "LS", "Stadion LKS Stróża", "Akacjowa 4a, Stróża-Kolonia", "111"),
  k("Perła Rudnik", "Rudnik", "PR", "Boisko LKS Perła", "Rudnik Szlachecki 38", "221"),
  k("Granit II Bychawa", "Bychawa", "GB", "Stadion Miejski", "Sportowa 8, Bychawa", "213"),
  k("GKS Gościeradów", "Gościeradów", "GG", "Stadion Sportowy", "Gościeradów-Folwark 18", "107"),
  k("ULKS Dzierzkowice", "Dzierzkowice", "UD", "Boisko ULKS Dzierzkowice", "Terpentyna 1, Dzierzkowice", "116"),
];

// Klasa A — lubelska (Lublin II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Lublin_II/
export const LUBL_A_4: KlubDane[] = [
  k("KS Góra Puławska", "Góra Puławska", "KGP", "Boisko Sportowe", "Długa 2, Góra Puławska", "125"),
  k("Wisła Puławy", "Puławy", "WP", "Stadion MOSiR", "Hauke-Bosaka 1, Puławy", "287"),
  k("Garbarnia Kurów", "Kurów", "GK", "Stadion im. Karola Wolnego", "Warszawska 16, Kurów", "124"),
  k("Czarni 1947 Dęblin", "Dęblin", "CD", "Stadion Miejski", "15 Pułku Piechoty \"Wilków\" 15, Dęblin", "8367"),
  k("Żyrzyniak Żyrzyn", "Żyrzyn", "ŻŻ", "Stadion w Żyrzynie", "Tysiąclecia 143, Żyrzyn", "129"),
  k("KS Uniszowice", "Uniszowice", "KU", "Stadion OSiR", "11 Listopada 21, Poniatowa", "227"),
  k("BKS Bogucin", "Bogucin", "BB", "BKS Bogucin", "Bogucin 6, Bogucin", "148"),
  k("GSKS Leokadiów", "Leokadiów", "GL", "Stadion MOSiR przy KEN-ie", "Kaniowczyków 9, Puławy", "6280"),
  k("Serokomla Janowiec", "Janowiec", "SJ", "Stadion w Janowcu", "Sandomierska 8, Janowiec", "233"),
  k("Wilki Wilków", "Szczekarków-Kolonia", "WW", "Gminny Stadion Sportowy", "Szczekarków-Kolonia 43", "120"),
  k("Orły Kazimierz", "Kazimierz", "OK", "Stadion KKS Orły Kazimierz", "Kazimierska 122, Bochotnica", "126"),
  k("LKS Poniatowa Wieś", "Poniatowa", "LPW", "Stadion OSiR", "11 Listopada 21, Poniatowa", "199"),
  k("GLKS Michów", "Michów", "GM", "GLKS \"Michów\"", "Podwalna 1, Michów", "136"),
  k("Mazowsze Stężyca", "Stężyca", "MS", "Stadion Sportowy im. Henryka Frąckiewicza", "Podwale 4A, Stężyca", "133"),
];

// Klasa A — lubelska (Lublin III) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Lublin_III/
export const LUBL_A_5: KlubDane[] = [
  k("Tajfun Ostrów Lubelski", "Ostrów Lubelski", "TOL", "Stadion Leśny", "Batalionów Chłopskich, Ostrów Lubelski", "63"),
  k("GLKS Głusk", "Głusk", "GG", "Arena Głusk", "Dominów 81E, Dominów", "152"),
  k("Avenir Jabłonna", "Jabłonna", "AJ", "Stadion GKS Avenir", "Jabłonna-Majątek 22", "161"),
  k("Widok Lublin", "Lublin", "WL", "Arena Lublin - boisko boczne", "Stadionowa 1, Lublin", "6225"),
  k("Sokół Konopnica", "Konopnica", "SK", "Boisko LKS Sokół", "Radawiec Duży 272A", "159"),
  k("Victoria Rybczewice", "Rybczewice", "VR", "Boisko GLKS Victoria", "Rybczewice Drugie 119, Rybczewice", "222"),
  k("Wodnik Uścimów", "Uścimów", "WU", "Boisko LKS Wodnik", "Stary Uścimów 43", "147"),
  k("LKS Wierzchowiska", "Wierzchowiska", "LW", "Boisko LKS Wierzchowiska", "Wierzchowiska Pierwsze 63", "155"),
  k("Piotrcovia Piotrków", "Piotrków", "PP", "Boisko PLKS Piotrcovia", "Piotrków Pierwszy 211", "215"),
  k("Tur II Milejów", "Milejów", "TM", "Boisko LKS Tur", "Sportowa 1, Milejów-Osada", "9484"),
  k("Perła Mełgiew", "Mełgiew", "PM", "Boisko LKS Perła", "Nadłączna, Mełgiew", "6532"),
  k("KS Ciecierzyn", "Ciecierzyn", "KC", "Stadion KS Ciecierzyn", "Lubelska 54, Ciecierzyn", "153"),
  k("Ludwiniak Ludwin", "Ludwin", "LL", "Boisko GLKS Ludwiniak", "Ludwin", "137"),
  k("Błękit Cyców", "Cyców", "BC", "Stadion LKS Błękit", "Pod lasem, Wólka Cycowska", "144"),
];

// Klasa A — lubelska (Zamość) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_A/Zamosc/
export const LUBL_A_6: KlubDane[] = [
  k("Unia Hrubieszów", "Hrubieszów", "UH", "Stadion im. Tadeusza Handziuka", "Teptiuków 25", "73"),
  k("Relax Księżpol", "Księżpol", "RK", "Boisko GKS Relax", "Biłgorajska 11a, Księżpol", "7961"),
  k("Orkan Bełżec", "Bełżec", "OB", "Gminny Stadion Sportowy", "Zamojska 14, Bełżec", "72"),
  k("Olimpia Miączyn", "Miączyn", "OM", "Stadion Sportowy", "Miączyn 51, Miączyn", "80"),
  k("Grom Różaniec", "Różaniec", "GR", "Stadion Sportowy", "Różaniec 27a, Różaniec", "69"),
  k("Tomasovia II Tomaszów Lubelski", "Tomaszów Lubelski", "TTL", "Stadion Miejski", "Aleja Sportowa 8, Tomaszów Lubelski", "7246"),
  k("Metalowiec Goraj", "Goraj", "MG", "Stadion piłkarski", "Dymitra Gorajskiego, Goraj", "169"),
  k("Olender Sól", "Sól", "OS", "Stadion KS Olender", "Sól", "241"),
  k("Włókniarz Frampol", "Frampol", "WF", "Stadion Gminny", "Fabryka, Frampol", "168"),
  k("Potok Sitno", "Sitno", "PS", "Boisko GKS Potok", "Sitno 53A", "174"),
  k("Piast Babice", "Babice", "PB", "Boisko SP Piast", "Babice", "78"),
  k("KS Roztocze Szczebrzeszyn", "Szczebrzeszyn", "KRS", "Stadion Miejski", "Szkolna 4, Szczebrzeszyn", "8955"),
  k("Łada II Biłgoraj", "Biłgoraj", "ŁB", "Stadion OSiR", "Targowa 15, Biłgoraj", "7453"),
  k("Sparta Wożuczyn", "Wożuczyn", "SW", "Boisko GKS Sparta", "Michałów-Kolonia 18, Wożuczyn", "527"),
];

// Klasa B — lubelska (Biała Podlaska I) (6) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Biala_Podlaska_I/
export const LUBL_B_1: KlubDane[] = [
  k("Az-Bud II Komarówka Podlaska", "Komarówka Podlaska", "ABKP", "Stadion Gminny", "Lubelska 31a, Komarówka Podlaska", "8444"),
  k("Perła Sławatycze", "Sławatycze", "PS", "Stadion Gminny", "Polna 1, Sławatycze", "6268"),
  k("Lutnia II Piszczac", "Piszczac", "LP", "Stadion KS Lutnia", "Cmentarna 20, Piszczac", "184"),
  k("Wodnik Siemień", "Siemień", "WS", "Stadion GLKS Wodnik", "Stawowa, Siemień", "5973"),
  k("GLKS Rokitno", "Rokitno", "GR", "Boisko GLKS", "Rokitno 57, Rokitno", "30"),
  k("Dąb II Dębowa Kłoda", "Dębowa Kłoda", "DDK", "Boisko GLZS Dąb", "Dębowa Kłoda 2, Dębowa Kłoda", "94"),
];

// Klasa B — lubelska (Biała Podlaska II) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Biala_Podlaska_II/
export const LUBL_B_2: KlubDane[] = [
  k("Ar-Tig Huta-Dąbrowa", "Huta Dąbrowa", "ATHD", "Boisko KS Hutnik", "Zachodnia 5-11, Huta Dąbrowa", "90"),
  k("Tur Turze Rogi", "Turze Rogi", "TTR", "Boisko LZS Tur", "Turze Rogi 74b", "91"),
  k("Bór Dąbie", "Dąbie", "BD", "Boisko LZS Bór", "Dąbie 83c", "189"),
  k("Orlęta Gołaszyn", "Gołaszyn", "OG", "Boisko LZS Orlęta", "Gołaszyn 29", "192"),
  k("Unia Żabików", "Żabików", "UŻ", "Boisko GLKS Unia", "Żabików 65", "23"),
  k("Bad Boys Zastawie", "Zastawie", "BBZ", "Boisko sportowe", "Zastawie 9, Tuchowicz", "5969"),
  k("Gręzovia Gręzówka", "Gręzówka", "GG", "Boisko LZS Gręzovia", "Pojemność, Gręzówka", "196"),
  k("Start Gózd", "Gózd", "SG", "KS Start Gózd", "Zagoździe 5, Zagoździe", "195"),
  k("Wenus Oszczepalin", "Oszczepalin", "WO", "Boisko ULKS Wenus", "Oszczepalin Drugi 31", "83"),
  k("Bystrzyca Borki", "Borki", "BB", "Boisko UKS Bystrzyca", "Stara Wieś, Borki", "8443"),
  k("Orkan Wojcieszków", "Wojcieszków", "OW", "Gminny Stadion sportowy", "Parkowa 1, Wojcieszków", "26"),
  k("Wóldom Wólka Domaszewska", "Wólka Domaszewska", "WWD", "Boisko KS Wóldom", "Wólka Domaszewska 12", "191"),
];

// Klasa B — lubelska (Chełm) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Chelm/
export const LUBL_B_3: KlubDane[] = [
  k("KS Bezek", "Bezek", "KB", "Boisko LZS Leszkopol", "Bezek", "9518"),
  k("Agros Suchawa", "Suchawa", "AS", "Agros Suchawa", "Suchawa 1, Suchawa", "100"),
  k("Vojsławia Wojsławice", "Wojsławice", "VW", "Boisko GSKS Vojsławia", "Grabowiecka, Wojsławice", "105"),
  k("Hutnik Dubeczno", "Dubeczno", "HD", "Stadion Sportowy", "Sportowa 1, Dubeczno", "101"),
  k("Orzeł II Srebrzyszcze", "Srebrzyszcze", "OS", "Boisko Gminne", "Sportowa 16, Srebrzyszcze", "9517"),
  k("Hutnik Ruda-Huta", "Ruda-Huta", "HRH", "Stadion Sportowy", "Stanisława Wójtowicza, Ruda-Huta", "40"),
  k("Sawena II Sawin", "Sawin", "SS", "Stadion Sportowy", "Stanisława Wójtowicza, Ruda-Huta", "103"),
  k("Frassati II Fajsławice", "Fajsławice", "FF", "Boisko sportowe", "Suchodoły 118, Fajsławice", "8911"),
  k("Bug II Hanna", "Hanna", "BH", "Stadion Leśny", "Dworska 16, Hanna", "8671"),
  k("Vitrum II Wola Uhruska", "Wola Uhruska", "VWU", "Stadion LKS Vitrum", "Sportowa 1, Wola Uhruska", "10063"),
];

// Klasa B — lubelska (Lublin I) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Lublin_I/
export const LUBL_B_4: KlubDane[] = [
  k("Janowianka II Janów Lubelski", "Janów Lubelski", "JJL", "Stadion Miejski", "Sukiennicza 1, Janów Lubelski", "9894"),
  k("GAP Niedrzwica Duża", "Niedrzwica Duża", "GND", "Stadion Gminny", "Parafialna 4, Niedrzwica Kościelna", "9893"),
  k("Iskra Krzemień", "Krzemień", "IK", "Stadion Gminny", "Pojemność, Krzemień Drugi", "56"),
  k("Płomień Trzydnik Duży", "Trzydnik Duży", "PTD", "Boisko GKS Płomień", "Trzydnik Duży 59A", "119"),
  k("Roztocze Batorz", "Batorz", "RB", "Boisko KS Roztocze", "Batorz", "214"),
  k("Sprint Wierzchowiska", "Wierzchowiska", "SW", "Stadion Gminny", "Józefa Piłsudskiego 63, Modliborzyce", "5965"),
  k("Roztoczanie Chrzanów", "Chrzanów", "RC", "Boisko L-UKS Roztoczanie", "Chrzanów", "109"),
  k("Orzeł II Urzędów", "Urzędów", "OU", "Stadion Gminny", "Mikuszewskie 65, Urzędów", "9895"),
  k("GLKS Potok Wielki", "Potok Wielki", "GPW", "Boisko piłkarskie", "Osinki", "117"),
  k("KS Stok Zakrzówek", "Zakrzówek", "KSZ", "Boisko LKS Stok", "Kasztanowa 1, Zakrzówek", "113"),
];

// Klasa B — lubelska (Lublin II) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Lublin_II/
export const LUBL_B_5: KlubDane[] = [
  k("Stal II Poniatowa", "Poniatowa", "SP", "Stadion OSiR", "11 Listopada 21, Poniatowa", "6863"),
  k("Dąbrowiak Dąbrowa Wronowska", "Dąbrowa Wronowska", "DDW", "Boisko LZS Dąbrowiak", "Dąbrowa Wronowska", "5966"),
  k("Wisła Józefów nad Wisłą", "Józefów nad Wisłą", "WJNW", "Stadion KS Wisła", "Opolska 31A, Józefów nad Wisłą", "201"),
  k("Unia Bełżyce", "Bełżyce", "UB", "Stadion CKFiS", "Zamkowa 47, Bełżyce", "5982"),
  k("Bobry Karczmiska", "Karczmiska", "BK", "Boisko GKS Bobry", "Nadrzeczna, Karczmiska Pierwsze", "130"),
  k("Poraj Kraczewice", "Kraczewice", "PK", "Boisko WKS Poraj", "Kraczewice Prywatne 78", "131"),
  k("Legion Tomaszowice", "Dąbrowica", "LT", "Boisko GKS Dąbrowica", "Dąbrowica", "150"),
  k("GLKS Elżbieta", "Elżbieta", "GE", "Boisko GLKS Elżbieta", "Parkowa, Opole Lubelskie", "204"),
  k("Wawel Wąwolnica", "Wąwolnica", "WW", "Stadion KS Wawel", "3 Maja 14, Wąwolnica", "6273"),
  k("Stacja Nałęczów", "Nałęczów", "SN", "Stadion LKS Cisy", "Ignacego Paderewskiego 9, Nałęczów", "7999"),
  k("Pogoń Trzebiesza", "Trzebiesza", "PT", "Boisko LKS Pogoń", "Trzebiesza", "208"),
];

// Klasa B — lubelska (Lublin III) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Lublin_III/
export const LUBL_B_6: KlubDane[] = [
  k("Lewart II Lubartów", "Lubartów", "LL", "Stadion MOSiR / boisko sztuczne", "Parkowa 6, Lubartów", "6484"),
  k("Zawisza Garbów", "Garbów", "ZG", "Stadion Gminny", "Zawiszy Czarnego 2, Garbów", "141"),
  k("Kadet Lisów", "Lisów", "KL", "Boisko piłkarskie w Lisowie", "Lisów 21, Lisów", "234"),
  k("KS Nasutów", "Nasutów", "KN", "Boisko KS Nasutów", "Nasutów 35", "143"),
  k("Laskowia Baranów", "Sobieszyn", "LB", "Gminny Stadion Sportowy", "Sobieszyn 7", "8366"),
  k("Powiślak II Końskowola", "Końskowola", "PK", "Stadion KS Powiślak", "Żyrzyńska 21, Końskowola", "9277"),
  k("Orlęta Nowodwór", "Nowodwór", "ON", "Stadion Gminny", "Nowodwór 105", "6533"),
  k("Perełki Puławy", "Puławy", "PP", "Stadion MOSiR / boisko boczne", "Hauke-Bosaka 1, Puławy", "9896"),
  k("GKS Niedźwiada", "Niedźwiada", "GN", "Boisko GKS Niedźwiada", "Św. Pioruna, Niedźwiada", "134"),
  k("Hetman II Gołąb", "Gołąb", "HG", "Stadion LKS Hetman", "Sportowa 9, Gołąb", "9486"),
];

// Klasa B — lubelska (Lublin IV) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Lublin_IV/
export const LUBL_B_7: KlubDane[] = [
  k("Lublinianka II Lublin", "Lublin", "LL", "Arena Lublin - boisko boczne", "Stadionowa 1, Lublin", "9898"),
  k("Avia III Świdnik", "Świdnik", "AŚ", "Stadion MKS Avia / boisko boczne", "Sportowa 2, Świdnik", "9899"),
  k("TJMMNW Lublin", "Lublin", "TL", "Arena Lublin - boisko boczne", "Stadionowa 1, Lublin", "9480"),
  k("Albatros Świdnik", "Dorohucza", "AŚ2", "Boisko LKS Vir", "Dorohucza 9", "8371"),
  k("Huragan Siostrzytów", "Siostrzytów", "HS", "Boisko LKS Huragan", "Siostrzytów 97", "135"),
  k("LKP Turka", "Turka", "LT", "Boisko piłkarskie", "Pliszczyn 108A", "9508"),
  k("Vir Dorohucza", "Dorohucza", "VD", "Boisko LKS Vir", "Dorohucza 9", "142"),
  k("Krzczonovia Krzczonów", "Krzczonów", "KK", undefined, undefined, "224"),
  k("Oleśnia Oleśniki", "Oleśniki", "OO", "Boisko LKS Oleśnia", "Oleśniki 242", "220"),
  k("Sparta Spiczyn", "Spiczyn", "SS", "Boisko GKS Sparta", "Kijany 19, Spiczyn", "9482"),
  k("LKS II Wierzchowiska", "Wierzchowiska", "LW", "Boisko LKS Wierzchowiska", "Wierzchowiska Pierwsze 63", "9897"),
];

// Klasa B — lubelska (Zamość I) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Zamosc_I/
export const LUBL_B_8: KlubDane[] = [
  k("Aleksandria Aleksandrów", "Aleksandrów", "AA", "Boisko GKS Aleksnadria", "Trzepietniak 1A, Aleksandrów", "81"),
  k("Wola Różaniecka-Luchów", "Wola Różaniecka", "WRL", "Boisko piłkarskie", "Wola Różaniecka", "6672"),
  k("Cosmos Józefów", "Józefów", "CJ", "Stadion LKS Cosmos", "Długi Kąt, Józefów", "170"),
  k("Perła Deszkowice", "Deszkowice", "PD", "Boisko GKS Perła", "Chmielna 78, Deszkowice", "162"),
  k("Orion Dereźnia", "Dereźnia", "OD", "Boisko KS Orion", "Dereźnia Solska", "167"),
  k("Delta Nielisz", "Nielisz", "DN", "Boisko GKS Delta", "Nielisz", "236"),
  k("Szumy Susiec", "Susiec", "SS", "Stadion GOSiR", "Spółdzielcza 5, Susiec", "534"),
  k("Tarpan Korchów", "Korchów", "TK", "Boisko LZS Tarpan", "Korchów Pierwszy", "172"),
  k("Alwa Brody Małe", "Brody Małe", "ABM", "Alwa Brody Małe", "Brody Małe, Brody Małe", "1494"),
  k("Wrzos Szyszków", "Szyszków", "WS", "Boisko LZS Wrzos", "Szyszków 27a", "239"),
];

// Klasa B — lubelska (Zamość II) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Lubelskie/Klasa_B/Zamosc_II/
export const LUBL_B_9: KlubDane[] = [
  k("Ostoja Skierbieszów", "Skierbieszów", "OS", "Stadion GKS Ostoja", "Skierbieszów", "66"),
  k("Orion Jacnia", "Jacnia", "OJ", "Boisko LKS Orion", "Jacnia", "237"),
  k("Granica Lubycza Królewska", "Lubycza Królewska", "GLK", "Stadion CSiR", "Parkowa 4, Lubycza Królewska", "530"),
  k("GKS Tarnawatka", "Tarnawatka", "GT", "Boisko GKS Tarnawatka", "Wieprzów Tarnawacki 10", "177"),
  k("Ruch Machnów Nowy", "Machnów Nowy", "RMN", "Boisko SKS Ruch", "Przemysłowa 1, Machnów Nowy", "532"),
  k("Potok II Sitno", "Cześniki", "PS", "Boisko sportowe", "Cześniki 36", "9309"),
  k("Płomień Spartan Nieledew", "Nieledew", "PSN", "Stadion Sportowy", "Nieledew 267", "74"),
  k("Unia II Hrubieszów", "Hrubieszów", "UH", "Stadion Miejski", "Ciesielczuka 2, Hrubieszów", "73"),
  k("Szyszła Tarnoszyn", "Tarnoszyn", "ST", "Stadion Wiejski w Tarnoszynie", "Tarnoszyn, Tarnoszyn", "525"),
  k("Perła Telatyn", "Telatyn", "PT", "Boisko GKS Perła", "Świętej Anny 4, Telatyn", "175"),
];

const GORA = [...GORA_KRAJOWA, MALOPOLSKA_REGIONY[0].ligi[3], { nazwa: "IV liga lubelska", kluby: LUBL_IV }];
export const LUBL_S1: Sciezka = {
  id: "lubelskie-biala-podlaska-i", nazwa: "Lubelskie — Biała Podlaska I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Biała Podlaska)", kluby: LUBL_OKR_1 },
    { nazwa: "Klasa A — lubelska (Biała Podlaska)", kluby: LUBL_A_1 },
    { nazwa: "Klasa B — lubelska (Biała Podlaska I)", kluby: LUBL_B_1 },
  ],
};
export const LUBL_S2: Sciezka = {
  id: "lubelskie-biala-podlaska-ii", nazwa: "Lubelskie — Biała Podlaska II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Biała Podlaska)", kluby: LUBL_OKR_1 },
    { nazwa: "Klasa A — lubelska (Biała Podlaska)", kluby: LUBL_A_1 },
    { nazwa: "Klasa B — lubelska (Biała Podlaska II)", kluby: LUBL_B_2 },
  ],
};
export const LUBL_S3: Sciezka = {
  id: "lubelskie-chelm", nazwa: "Lubelskie — Chełm",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Chełm)", kluby: LUBL_OKR_2 },
    { nazwa: "Klasa A — lubelska (Chełm)", kluby: LUBL_A_2 },
    { nazwa: "Klasa B — lubelska (Chełm)", kluby: LUBL_B_3 },
  ],
};
export const LUBL_S4: Sciezka = {
  id: "lubelskie-lublin-i", nazwa: "Lubelskie — Lublin I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Lublin)", kluby: LUBL_OKR_3 },
    { nazwa: "Klasa A — lubelska (Lublin I)", kluby: LUBL_A_3 },
    { nazwa: "Klasa B — lubelska (Lublin I)", kluby: LUBL_B_4 },
  ],
};
export const LUBL_S5: Sciezka = {
  id: "lubelskie-lublin-ii", nazwa: "Lubelskie — Lublin II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Lublin)", kluby: LUBL_OKR_3 },
    { nazwa: "Klasa A — lubelska (Lublin I)", kluby: LUBL_A_3 },
    { nazwa: "Klasa B — lubelska (Lublin II)", kluby: LUBL_B_5 },
  ],
};
export const LUBL_S6: Sciezka = {
  id: "lubelskie-lublin-iii", nazwa: "Lubelskie — Lublin III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Lublin)", kluby: LUBL_OKR_3 },
    { nazwa: "Klasa A — lubelska (Lublin II)", kluby: LUBL_A_4 },
    { nazwa: "Klasa B — lubelska (Lublin III)", kluby: LUBL_B_6 },
  ],
};
export const LUBL_S7: Sciezka = {
  id: "lubelskie-lublin-iv", nazwa: "Lubelskie — Lublin IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Lublin)", kluby: LUBL_OKR_3 },
    { nazwa: "Klasa A — lubelska (Lublin III)", kluby: LUBL_A_5 },
    { nazwa: "Klasa B — lubelska (Lublin IV)", kluby: LUBL_B_7 },
  ],
};
export const LUBL_S8: Sciezka = {
  id: "lubelskie-zamosc-i", nazwa: "Lubelskie — Zamość I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Zamość)", kluby: LUBL_OKR_4 },
    { nazwa: "Klasa A — lubelska (Zamość)", kluby: LUBL_A_6 },
    { nazwa: "Klasa B — lubelska (Zamość I)", kluby: LUBL_B_8 },
  ],
};
export const LUBL_S9: Sciezka = {
  id: "lubelskie-zamosc-ii", nazwa: "Lubelskie — Zamość II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — lubelska (Zamość)", kluby: LUBL_OKR_4 },
    { nazwa: "Klasa A — lubelska (Zamość)", kluby: LUBL_A_6 },
    { nazwa: "Klasa B — lubelska (Zamość II)", kluby: LUBL_B_9 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// Klasa okręgowa — lubelska (Biała Podlaska) → IV liga lubelska  [jedyna grupa szczebla]
// Klasa okręgowa — lubelska (Chełm) → IV liga lubelska  [jedyna grupa szczebla]
// Klasa okręgowa — lubelska (Lublin) → IV liga lubelska  [jedyna grupa szczebla]
// Klasa okręgowa — lubelska (Zamość) → IV liga lubelska  [jedyna grupa szczebla]
// Klasa A — lubelska (Biała Podlaska) → Klasa okręgowa — lubelska (Biała Podlaska)  [ta sama nazwa grupy]
// Klasa A — lubelska (Chełm) → Klasa okręgowa — lubelska (Chełm)  [ta sama nazwa grupy]
// Klasa A — lubelska (Lublin I) → Klasa okręgowa — lubelska (Lublin)  [nazwa podokręgu + numer/odległość]
// Klasa A — lubelska (Lublin II) → Klasa okręgowa — lubelska (Lublin)  [nazwa podokręgu + numer/odległość]
// Klasa A — lubelska (Lublin III) → Klasa okręgowa — lubelska (Lublin)  [nazwa podokręgu + numer/odległość]
// Klasa A — lubelska (Zamość) → Klasa okręgowa — lubelska (Zamość)  [ta sama nazwa grupy]
// Klasa B — lubelska (Biała Podlaska I) → Klasa A — lubelska (Biała Podlaska)  [nazwa podokręgu + numer/odległość]
// Klasa B — lubelska (Biała Podlaska II) → Klasa A — lubelska (Biała Podlaska)  [nazwa podokręgu + numer/odległość]
// Klasa B — lubelska (Chełm) → Klasa A — lubelska (Chełm)  [ta sama nazwa grupy]
// Klasa B — lubelska (Lublin I) → Klasa A — lubelska (Lublin I)  [konfiguracja (regulamin ZPN)]
// Klasa B — lubelska (Lublin II) → Klasa A — lubelska (Lublin I)  [konfiguracja (regulamin ZPN)]
// Klasa B — lubelska (Lublin III) → Klasa A — lubelska (Lublin II)  [konfiguracja (regulamin ZPN)]
// Klasa B — lubelska (Lublin IV) → Klasa A — lubelska (Lublin III)  [konfiguracja (regulamin ZPN)]
// Klasa B — lubelska (Zamość I) → Klasa A — lubelska (Zamość)  [nazwa podokręgu + numer/odległość]
// Klasa B — lubelska (Zamość II) → Klasa A — lubelska (Zamość)  [nazwa podokręgu + numer/odległość]
// Awanse/spadki — zał. 7 do Regulaminu LZPN 2026/27: Macron 4. Liga (16) 1. → 3. liga gr. IV, 2. → baraż wicemistrzów 4. lig (półfinał, finał), spadają 13.–16.;
// okręgowe (Lublin, Biała Podlaska, Chełm, Zamość): mistrzowie + turniej 4 wicemistrzów o 1 miejsce; klasy A/B wg Oddziałów; baraże bez dogrywki (karne); IV liga 16 drużyn w 2027/28.
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 2, 1, 1];
export const LUBL_REGIONY: Sciezka[] = [LUBL_S1, LUBL_S2, LUBL_S3, LUBL_S4, LUBL_S5, LUBL_S6, LUBL_S7, LUBL_S8, LUBL_S9].map((sc) => ({ ...sc, wymiana: WYMIANA }));
