// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo MAZOWIECKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy: Regulamin Rozgrywek Mazowieckiego ZPN 2026/27 (po aneksie z 12.08.2026, mzpn.pl) i „Zasady awansów i spadków w rozgrywkach seniorów po zakończeniu sezonu 2026/27” (mzpn.pl, 10.2026).
// Przydział grup (niższa → wyższa): MZPN nie publikuje stałego przydziału grup (awanse wg tabel każdego sezonu): grupy warszawskie przydzielone po położeniu klubów z wyrównaniem liczby grup (LO Warszawa I ← A Warszawa I–II, LO Warszawa II ← A Warszawa III–IV; LO Warszawa II → V liga gr. II); pozostałe — nazwa delegatury.
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { III_LIGA_GR1 } from "./iii-liga-gr1";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga mazowiecka (18) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/4_Liga/mazowiecka/
export const MAZ_IV: KlubDane[] = [
  k("MKS Piaseczno", "Piaseczno", "MP", "Stadion Miejski", "1 Maja 16, Piaseczno", "4276"),
  k("Polonia II Warszawa", "Warszawa", "PW", "Stadion im. gen. Kazimierza Sosnkowskiego - boisko boczne", "Konwiktorska 6, Warszawa", "7285"),
  k("Podlasie Sokołów Podlaski", "Sokołów Podlaski", "PSP", "Stadion Miejski", "Lipowa 54, Sokołów Podlaski", "586"),
  k("Legionovia Legionowo", "Legionowo", "LL", "Stadion Miejski", "Parkowa 27a, Legionowo", "369"),
  k("Ursus Warszawa", "Warszawa", "UW", "Stadion RKS Ursus", "Kazimierza Sosnkowskiego 3, Warszawa", "371"),
  k("Makowianka Maków Mazowiecki", "Maków Mazowiecki", "MMM", "Stadion Miejski", "Sportowa 11, Maków Mazowiecki", "544"),
  k("Hutnik Warszawa", "Warszawa", "HW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "425"),
  k("Mszczonowianka Mszczonów", "Mszczonów", "MM", "Stadion Miejski", "Brzoskwiniowa 6, Mszczonów", "518"),
  k("Talent Warszawa", "Warszawa", "TW", "Stadion Talent-u Warszawa", "Blokowa 3, Warszawa", "7590"),
  k("Broń Radom", "Radom", "BR", "Stadion Miejski im. Marszałka Józefa Piłsudskiego", "Narutowicza 9, Radom", "376"),
  k("Oskar Przysucha", "Przysucha", "OP", "Stadion Miejski", "Radomska 29, Przysucha", "568"),
  k("Błonianka Błonie", "Błonie", "BB", "Stadion Miejski", "Legionów 3a, Błonie", "385"),
  k("ENEA KS Energia Kozienice", "Kozienice", "EKEK", "Stadion KCKRiS im. Marka Łuczyńskiego", "Sportowa 1, Kozienice", "514"),
  k("Mazur Karczew", "Karczew", "MK", "Stadion im. Mariana Olszewskiego", "Trzaskowskich 1, Karczew", "380"),
  k("Victoria Sulejówek", "Sulejówek", "VS", "Stadion MOS", "Krasińskiego 6, Sulejówek", "520"),
  k("Nadnarwianka Pułtusk", "Pułtusk", "NP", "Stadion Miejski", "Sportowa 2a, Pułtusk", "493"),
  k("KS Łomianki", "Łomianki", "KŁ", "Stadion KS Łomianki", "Fabryczna 48, Łomianki", "490"),
  k("MKS Przasnysz", "Przasnysz", "MP2", "Stadion Miejski", "Makowska 23, Przasnysz", "494"),
];

// V liga — mazowiecka (gr. I) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/5_Liga/mazowiecka_I/
export const MAZ_V_1: KlubDane[] = [
  k("Ożarowianka Ożarów Mazowiecki", "Ożarów Mazowiecki", "OOM", "Stadion KS Ożarowianka", "Poznańska 123, Ożarów Mazowiecki", "616"),
  k("Narew Ostrołęka", "Ostrołęka", "NO", "Stadion MOSiR", "Witosa 1, Ostrołęka", "498"),
  k("Drukarz Warszawa", "Warszawa", "DW", "Stadion KS Drukarz", "Aleja Zieleniecka 2, Warszawa", "600"),
  k("Naprzód Zielonki", "Zielonki-Parcele", "NZ", "Stadion GOSiR Stare Babice", "Zachodnia 2, Zielonki-Parcele", "630"),
  k("Huragan Wołomin", "Wołomin", "HW", "Stadion OSiR", "Korsaka 4, Wołomin", "492"),
  k("PAF Płońsk", "Płońsk", "PP", "Stadion MCSiR", "Mikołaja Kopernika 3, Płońsk", "4307"),
  k("Białe Orły Warszawa", "Warszawa", "BOW", "Mareckie Centrum Edukacyjno - Rekreacyjne", "Wspólna 40, Marki", "6211"),
  k("Bug Wyszków", "Wyszków", "BW", "Stadion WOSiR", "Tadeusza Kościuszki 54, Wyszków", "496"),
  k("Znicz II Pruszków", "Pruszków", "ZP", "Stadion MZOS Znicz", "Bohaterów Warszawy 4, Pruszków", "513"),
  k("Marcovia Marki", "Marki", "MM", "Stadion AP Markovia", "Wspólna 12, Marki", "605"),
  k("Escola Varsovia", "Warszawa", "EV", "Boisko Polfa Tarchomin", "Fleminga 2, Warszawa", "6866"),
  k("Gladiator Słoszewo", "Słoszewo", "GS", "Boisko sportowe", "Słoszewo-Kolonia 14", "744"),
  k("Błękitni Gąbin", "Gąbin", "BG", "Stadion Leśny", "Dobrzykowska 33, Gąbin", "502"),
  k("Sokół Serock", "Serock", "SS", "Boisko piłkarskie", "Szkolna 46, Jadwisin", "609"),
  k("Wicher Kobyłka", "Kobyłka", "WK", "Stadion Miejski", "Napoleona 2a, Kobyłka", "602"),
  k("Kasztelan Sierpc", "Sierpc", "KS", "Stadion Miejski", "Świętokrzyska 26, Sierpc", "506"),
];

// V liga — mazowiecka (gr. II) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/5_Liga/mazowiecka_II/
export const MAZ_V_2: KlubDane[] = [
  k("Józefovia Józefów", "Józefów", "JJ", "Stadion Miejski", "Dolna 19, Józefów", "516"),
  k("Wilga Garwolin", "Garwolin", "WG", "Stadion Miejski", "Sportowa 34, Garwolin", "512"),
  k("Pilica Białobrzegi", "Białobrzegi", "PB", "Stadion Miejski", "11 listopada 57, Białobrzegi", "522"),
  k("Żyrardowianka Żyrardów", "Żyrardów", "ŻŻ", "Stadion Miejski", "Piastowska 4, Żyrardów", "521"),
  k("Ursus II Warszawa", "Warszawa", "UW", "Stadion RKS Ursus", "Kazimierza Sosnkowskiego 3, Warszawa", "626"),
  k("Drogowiec Jedlińsk", "Jedlińsk", "DJ", "Stadion OSiR", "Warszawska 1, Jedlińsk", "710"),
  k("Radomiak II Radom", "Radom", "RR", "Centrum Szkoleniowe Radomiak", "Folwarczna 109, Radom", "729"),
  k("Jodła Jedlnia-Letnisko", "Jedlnia-Letnisko", "JJL", "Boisko GKS Jodła", "Jedlnia-Kolonka", "573"),
  k("Powiślanka Lipsko", "Lipsko", "PL", "Stadion Miejski", "Solecka 100, Lipsko", "572"),
  k("Tygrys Huta Mińska", "Huta Mińska", "THM", "Stadion Gminny", "Szkolna 2, Huta Mińska", "588"),
  k("Champion Warszawa", "Głosków", "CW", "Boisko LKS Victoria", "Lecha Abramowicza, Głosków", "8071"),
  k("Proch Pionki", "Pionki", "PP", "Stadion Miejski", "Sportowa 1, Pionki", "571"),
  k("LKS Chlebnia", "Chlebnia", "LC", "Kompleks boisk w Chlebni", "Chlebnia 59", "623"),
  k("Perła Złotokłos", "Złotokłos", "PZ", "Stadion Ludowy", "Romualda Traugutta 10, Złotokłos", "617"),
  k("Pogoń II Siedlce", "Siedlce", "PS", "boczne boisko Stadionu ROSRRiT nr 3", "Jana Pawła II 6, Siedlce", "509"),
  k("Wektra Zbuczyn", "Zbuczyn", "WZ", "Stadion Gminny", "Terespolska 110, Zbuczyn", "688"),
];

// Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Ciechanow-Ostroleka/
export const MAZ_OKR_1: KlubDane[] = [
  k("Wkra Żuromin", "Żuromin", "WŻ", "Stadion Miejski", "Żeromskiego 5, Żuromin", "501"),
  k("Kurpik Kadzidło", "Kadzidło", "KK", "Stadion Gminny", "Sportowa 14, Kadzidło", "754"),
  k("Opia Opinogóra", "Opinogóra", "OO", "Stadion GKS Opia", "Cypriana Kamila Norwida 1, Opinogóra", "761"),
  k("Kryształ Glinojeck", "Glinojeck", "KG", "Stadion Miejsko-Gminny", "Parkowa 22, Glinojeck", "545"),
  k("Mławianka II Mława", "Mława", "MM", "Stadion Miejski - boisko boczne", "Mikołaja Kopernika 38, Mława", "6233"),
  k("Ostrovia Ostrów Mazowiecka", "Ostrów Mazowiecka", "OOM", "Stadion Miejski", "Kazimierza Warchalskiego 3, Ostrów Mazowiecka", "500"),
  k("Rzekunianka Rzekuń", "Rzekuń", "RR", "Stadion LUKS Rzekunianka", "Miła, Rzekuń", "751"),
  k("MKS Ciechanów", "Ciechanów", "MC", "Stadion MOSiR", "3 maja 7, Ciechanów", "539"),
  k("Korona Szydłowo", "Szydłowo", "KS", "Stadion Piłkarski", "Szkolna 2a, Szydłowo", "541"),
  k("Narew II Ostrołęka", "Ostrołęka", "NO", "Stadion w Wojciechowicach", "Partyzantów 3, Ostrołęka", "8006"),
  k("GKS Strzegowo", "Strzegowo", "GS", "Stadion GKS", "Sportowa 11, Strzegowo", "550"),
  k("Mazowsze Jednorożec", "Jednorożec", "MJ", "Stadion Gminny", "Piastowska, Jednorożec", "535"),
  k("ULKS Ołdaki", "Ołdaki", "UO", "Boisko przy Zespole Szkół", "Ołdaki 8a", "7201"),
  k("Żbik Nasielsk", "Nasielsk", "ŻN", "Stadion Miejski", "Sportowa 28, Nasielsk", "543"),
  k("Orzeł Sypniewo", "Sypniewo", "OS", "Stadion sportowy", "Broniewskiego 6, Sypniewo", "537"),
  k("Konopianka Konopki", "Konopki", "KK2", "Stadion Sportowy", "Morawy 3a, Konopki", "755"),
];

// Klasa okręgowa — mazowiecka (Płock) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Plock/
export const MAZ_OKR_2: KlubDane[] = [
  k("Amator Maszewo", "Maszewo", "AM", "Stadion LZS Amator", "Szkolna 14, Maszewo Duże", "553"),
  k("Mazur Gostynin", "Gostynin", "MG", "Stadion Miejski", "Sportowa 1, Gostynin", "504"),
  k("Delta Słupno", "Słupno", "DS", "Stadion Victoria", "Wykowo 72, Wykowo", "785"),
  k("Polonia Radzanowo", "Radzanowo", "PR", "Stadion GLKS Polonia", "Szkolna 3, Radzanowo", "6874"),
  k("Sparta Mochowo", "Mochowo", "SM", "Boisko Gminne", "Sportowa 8, Mochowo-Parcele", "737"),
  k("Stoczniowiec Płock", "Płock", "SP", "Stadion Stoczniowiec", "Kolejowa 3, Płock", "563"),
  k("Lwówianka Lwówek", "Lwówek", "LL", "Stadion LUKS Lwówianka", "Lwówek 66", "738"),
  k("Unia Iłów", "Iłów", "UI", "Stadion Gminny", "Płocka 14, Iłów", "564"),
  k("Szopen Sanniki", "Sanniki", "SS", "Stadion KS Szopen", "Wólczyńska 177, Sanniki", "6597"),
  k("Skrwa Łukomie", "Łukomie", "SŁ", "Boisko LKS Skrwa", "Łukomie", "558"),
  k("Zryw Bielsk", "Bielsk", "ZB", "Stadion LKS Zryw", "Sportowa 1, Bielsk", "556"),
  k("Wicher Cieszewo", "Cieszewo", "WC", "Stadion LKS Wicher", "Borowo 19, Cieszewo", "731"),
  k("Stegny Wyszogród", "Wyszogród", "SW", "Stadion Miejsko-Gminny", "Klasztorna 9, Wyszogród", "734"),
  k("Start Proboszczewice", "Nowe Proboszczewice", "SP2", "Centrum Sportowe Wierzbica", "Chabrowa 15, Nowe Proboszczewice", "730"),
];

// Klasa okręgowa — mazowiecka (Radom) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Radom/
export const MAZ_OKR_3: KlubDane[] = [
  k("LKS Promna", "Promna", "LP", "Stadion im. Jerzego Łukasiaka", "Falęcice, Falęcice", "698"),
  k("Szydłowianka Szydłowiec", "Szydłowiec", "SS", "Stadion Miejski", "Targowa 8, Szydłowiec", "517"),
  k("Mazowsze Grójec", "Grójec", "MG", "Stadion GOS Mazowsze", "Laskowa 17, Grójec", "515"),
  k("Energia II Kozienice", "Kozienice", "EK", "Boisko przy PSP 2", "Głowaczowska 33, Kozienice", "724"),
  k("KS Warka", "Warka", "KW", "Stadion Miejski", "Nowy Zjazd 8, Warka", "570"),
  k("Polonia Iłża", "Iłża", "PI", "Stadion Miejski", "Podzamcze 47, Iłża", "507"),
  k("Sokół Przytyk", "Przytyk", "SP", "Stadion Gminny", "Warszawska 23, Przytyk", "569"),
  k("KS Stromiec", "Stromiec", "KS", "Boisko Gminne", "Radomska 8, Stromiec", "6613"),
  k("Centrum Radom", "Radom", "CR", "Boisko RSS Centrum", "Ciborowoska 18, Radom", "728"),
  k("Iłżanka Kazanów", "Kazanów", "IK", "Boisko GKS Iłżanka", "Kościelna 32, Kazanów", "581"),
  k("Gracja Tczów", "Tczów", "GT", "Gminny Stadion Sportowy", "Tczów 124", "582"),
  k("Orzeł Wierzbica", "Wierzbica", "OW", "Stadion GKS Orzeł", "Kościuszki 37, Wierzbica", "381"),
  k("Młodzik 18 Radom", "Radom", "MR", "Stadion UKS Młodzik", "Ofiar Firleja 14, Radom", "6210"),
  k("Oronka Orońsko", "Orońsko", "OO", "Stadion GKS Oronka", "Brandta 43, Orońsko", "579"),
  k("Zodiak Sucha", "Sucha", "ZS", "Stadion Leśny", "Szlachecka 88A, Sucha", "700"),
  k("Królewscy Jedlnia", "Jedlnia", "KJ", "Stadion im. Tomasza Wróbla", "Poświętne 21A, Jedlnia", "4300"),
];

// Klasa okręgowa — mazowiecka (Siedlce) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Siedlce/
export const MAZ_OKR_4: KlubDane[] = [
  k("Mazovia II Mińsk Mazowiecki", "Mińsk Mazowiecki", "MMM", "Stadion MOSiR", "Budowlana 2a, Mińsk Mazowiecki", "692"),
  k("Watra Mrozy", "Mrozy", "WM", "Stadion Miejski", "Tartaczna 4, Mrozy", "685"),
  k("Zryw Sobolew", "Sobolew", "ZS", "Stadion Gminny", "Onufrego Błachnio, Sobolew", "595"),
  k("Naprzód Skórzec", "Skórzec", "NS", "Stadion Gminny", "Siedlecka 1, Skórzec", "584"),
  k("Fenix Siennica", "Siennica", "FS", "Stadion Gminny", "Latowicka 16, Siennica", "684"),
  k("Orzeł Unin", "Unin", "OU", "Stadion Gminny", "Unin 93", "598"),
  k("ULKS Gołąbek", "Gołąbek", "UG", "Boisko Gminne", "Siedlecka, Gołąbek", "693"),
  k("MKS Małkinia", "Małkinia", "MM", "Stadion MKS Małkinia", "Kolejowa 2, Małkinia Górna", "4316"),
  k("Victoria Kałuszyn", "Kałuszyn", "VK", "Stadion Miejski", "1 Maja 52, Kałuszyn", "592"),
  k("Wilga Miastków Kościelny", "Miastków Kościelny", "WMK", "Stadion Gminny", "Garwolińska, Miastków Kościelny", "589"),
  k("Sęp Żelechów", "Żelechów", "SŻ", "Stadion Miejski", "Chłopickiego, Żelechów", "594"),
  k("Podlasie II Sokołów Podlaski", "Sokołów Podlaski", "PSP", "Stadion Miejski", "Lipowa 54, Sokołów Podlaski", "7780"),
  k("Jastrząb Żeliszew", "Żeliszew", "JŻ", "Boisko ULKS Jastrząb", "Żeliszew Podkościelny", "802"),
  k("ŁDK Łosice", "Łosice", "ŁŁ", "Stadion Miejski", "Szkolna 5a, Łosice", "7566"),
  k("Płomień Dębe Wielkie", "Ruda", "PDW", "Stadion Gminny", "Szkolna 7, Ruda", "691"),
  k("Czarni Węgrów", "Węgrów", "CW", "Stadion Miejski", "Powstańców 1, Węgrów", "499"),
];

// Klasa okręgowa — mazowiecka (Warszawa I) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Warszawa_I/
export const MAZ_OKR_5: KlubDane[] = [
  k("Mazur Radzymin", "Radzymin", "MR", "Stadion RKS Mazur", "Wołomińska 3, Radzymin", "606"),
  k("Advit Wiązowna", "Wiązowna", "AW", "Stadion KS Advit", "Sportowa 15, Wiązowna", "665"),
  k("EsKadra Warszawa", "Warszawa", "EW", "Stadion Strefa Sportu", "Strażacka 121, Warszawa", "8024"),
  k("Orły Zielonka", "Zielonka", "OZ", "Stadion Miejski", "Dziennikarska, Zielonka", "7303"),
  k("Delta Warszawa", "Warszawa", "DW", "Dozbud Arena - boisko boczne", "Słowackiego 21, Ząbki", "6178"),
  k("Talent II Warszawa", "Warszawa", "TW", "Stadion OSIR Targówek", "Łabiszyńska 20, Warszawa", "9650"),
  k("Legionovia II Legionowo", "Legionowo", "LL", "Stadion Miejski", "Parkowa 27a, Legionowo", "614"),
  k("Victoria II Sulejówek", "Sulejówek", "VS", "Stadion MOS / boisko boczne", "Krasińskiego 6, Sulejówek", "661"),
  k("Ząbkovia II Ząbki", "Ząbki", "ZZ", "Dozbud Arena - boisko boczne", "Słowackiego 21, Ząbki", "603"),
  k("Świt II Nowy Dwór Mazowiecki", "Nowy Dwór Mazowiecki", "ŚNDM", "Stadion Miejski", "Sportowa 66, Nowy Dwór Mazowiecki", "675"),
  k("Ślimak Halinów", "Halinów", "ŚH", "Boisko Gminne", "Michałów 72, Halinów", "1500"),
  k("KS Wesoła", "Wesoła", "KW", "Stadion KS Wesoła", "pl. Wojska Polskiego 28, Warszawa", "615"),
  k("Grom Warszawa", "Warszawa", "GW", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "607"),
  k("Madziar Nieporęt", "Nieporęt", "MN", "Boisko Gminne", "Kościelna 22, Kąty Węgierskie", "7783"),
  k("Agape Białołęka", "Białołęka", "AB", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "4270"),
  k("Hutnik II Warszawa", "Warszawa", "HW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "6245"),
];

// Klasa okręgowa — mazowiecka (Warszawa II) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Liga_okregowa/Warszawa_II/
export const MAZ_OKR_6: KlubDane[] = [
  k("Polonia III Warszawa", "Warszawa", "PW", "Stadion im. gen. Kazimierza Sosnkowskiego - boisko boczne", "Konwiktorska 6, Warszawa", "8075"),
  k("Okęcie Warszawa", "Warszawa", "OW", "Stadion RKS Okęcie", "Radarowa 1, Warszawa", "508"),
  k("Piast Piastów", "Piastów", "PP", "Stadion MOSiR", "Aleja Tysiąclecia 1, Piastów", "386"),
  k("Laura Chylice", "Chylice", "LC", "Stadion KS Laura", "Dworska 9, Chylice", "628"),
  k("KS Teresin", "Teresin", "KT", "Stadion GOSiR", "Al. XX-lecia 32, Teresin", "624"),
  k("Partyzant Leszno", "Leszno", "PL", "Zespół Sportowo-Rekreacyjny", "Szkolna 10, Leszno", "551"),
  k("Promyk Nowa Sucha", "Nowa Sucha", "PNS", "Boisko KS Promyk", "Nowa Sucha 22c", "632"),
  k("Jedność Żabieniec", "Żabieniec", "JŻ", "Kompleks sportowo-rekreacyjny", "Rybacka 19, Żabieniec", "647"),
  k("Orzeł Kampinos", "Kampinos", "OK", "Boisko Gminne", "Kampinos 30A", "825"),
  k("GKS Podolszyn", "Podolszyn", "GP", "Stadion im. Kazimierza Jedynaka", "Sportowa 30, Raszyn", "7561"),
  k("SEMP Ursynów", "Obory", "SU", "Boisko Sportowe", "Literatów 52, Obory", "4275"),
  k("Pogoń II Grodzisk Mazowiecki", "Grodzisk Mazowiecki", "PGM", "Stadion Miejski", "Mokronoskich 4, Grodzisk Mazowiecki", "636"),
  k("Korona Góra Kalwaria", "Góra Kalwaria", "KGK", "Stadion Miejski", "Wojska Polskiego 44, Góra Kalwaria", "658"),
  k("Orzeł Baniocha", "Baniocha", "OB", "Stadion w Baniosze", "Szkolna 1, Baniocha", "656"),
  k("Unia Warszawa", "Warszawa", "UW", "Stadion OSiR Bemowo", "Obrońców Tobruku 11, Warszawa", "6171"),
  k("City Wilanów", "Wilanów", "CW", "Stadion OSiR Bemowo", "Obrońców Tobruku 11, Warszawa", "7560"),
];

// Klasa A — mazowiecka (Ciechanów-Ostrołęka) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Ciechanow-Ostroleka/
export const MAZ_A_1: KlubDane[] = [
  k("Sona Nowe Miasto", "Nowe Miasto", "SNM", "Boisko Gminne", "Zawodzie 2, Nowe Miasto", "547"),
  k("Makowianka II Maków Mazowiecki", "Maków Mazowiecki", "MMM", "Stadion Miejski", "Sportowa 11, Maków Mazowiecki", "9103"),
  k("Wkra Bieżuń", "Bieżuń", "WB", "Stadion MKS Wkra", "Andrzeja Zamoyskiego 21, Bieżuń", "540"),
  k("Orz Goworowo", "Goworowo", "OG", "Stadion Gminny", "Księdza Mariana Jaroszka, Goworowo", "770"),
  k("Wkra Cieksyn", "Cieksyn", "WC", "Stadion KS Wkra", "marsz. Józefa Piłsudskiego 43, Cieksyn", "7779"),
  k("Wkra Sochocin", "Sochocin", "WS", "Stadion Gminny", "Szkolna 21, Sochocin", "743"),
  k("MKS II Przasnysz", "Przasnysz", "MP", "Stadion Miejski", "Makowska 23, Przasnysz", "8896"),
  k("ALDO Bartnik Myszyniec", "Myszyniec", "ABM", "Stadion Miejski", "Dzieci Polskich 1, Myszyniec", "765"),
  k("GUKS Krasnosielc", "Krasnosielc", "GK", "Gminny Stadion Sportowy \"Błonie\"", "Nadrzeczna 2, Krasnosielc", "766"),
  k("Żbik II Nasielsk", "Nasielsk", "ŻN", "Stadion Miejski", "Sportowa 28, Nasielsk", "6869"),
  k("Wkra Radzanów", "Radzanów", "WR", "Stadion GKS Wkra", "Raciążska 53a, Radzanów", "6485"),
  k("Wymakracz Długosiodło", "Długosiodło", "WD", "Stadion Leśny", "Sportowa, Długosiodło", "6873"),
  k("Iskra Krasne", "Krasne", "IK", "Stadion Gminny", "Ludwika Krasińskiego 37, Krasne", "546"),
  k("PAF II Płońsk", "Płońsk", "PP", "Stadion MCSiR", "Mikołaja Kopernika 3, Płońsk", "8299"),
];

// Klasa A — mazowiecka (Płock) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Plock/
export const MAZ_A_2: KlubDane[] = [
  k("Orkan Sochaczew", "Sochaczew", "OS", "Stadion KP Orkan", "Warszawska 80, Sochaczew", "6262"),
  k("Świt Staroźreby", "Staroźreby", "ŚS", "Stadion LKS Świt", "Wiatraczna 14, Staroźreby", "559"),
  k("Skra Drobin", "Drobin", "SD", "Stadion MOSiR", "Spółdzielcza 12, Drobin", "554"),
  k("Błękitni Raciąż", "Raciąż", "BR", "Stadion Miejski im. Jerzego Arceusza", "Sportowa 10, Raciąż", "497"),
  k("Wisła Główina-Sobowo", "Główina", "WGS", "Boisko LKS Wisła", "Główina 15", "4310"),
  k("Stoczniowiec II Płock", "Płock", "SP", "Stadion Stoczniowiec", "Kolejowa 3, Płock", "8897"),
  k("Zorza Szczawin Kościelny", "Szczawin Kościelny", "ZSK", "Stadion UKS Zorza", "Sportowa 2, Szczawin Kościelny", "735"),
  k("Błyskawica Lucień", "Lucień", "BL", "Boisko Gminne im. Stefana Zbiega", "Lucień", "783"),
  k("GKS Góra", "Góra", "GG", "Boisko piłkarskie", "Szkolna 6, Nowa Góra", "4302"),
  k("Huragan Bodzanów", "Mała Wieś", "HB", "Stadion Gminny im. Rafała Kozickiego", "Piekarnicza 2, Mała Wieś", "562"),
  k("Pogoń Słupia", "Słupia", "PS", "Stadion UKS Pogoń", "Słupia 24", "567"),
  k("Unia Czermno", "Czermno", "UC", "Boisko LKS Unia", "Czermno 52", "560"),
];

// Klasa A — mazowiecka (Radom I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Radom_I/
export const MAZ_A_3: KlubDane[] = [
  k("Iskra Gózd", "Gózd", "IG", "Boisko Szkolne", "Kuczki-Kolonia 49, Gózd", "722"),
  k("Zawisza Sienno", "Sienno", "ZS", "Ośrodek Sportowo-Rekreacyjny", "Szkolna 4, Sienno", "574"),
  k("Skaryszewianka Skaryszew", "Skaryszew", "SS", "Stadion Miejski", "Kossaka, Skaryszew", "583"),
  k("Akcja Jastrzębia", "Jastrzębia", "AJ", "Stadion GKS Akcja", "Jastrzębia 109", "716"),
  k("LZS Magnuszew", "Magnuszew", "LM", "Stadion LZS Magnuszew", "Saperów 24, Magnuszew", "4308"),
  k("Postęp Łaziska", "Łaziska", "PŁ", "Boisko LKS Postęp", "Łaziska 31", "4301"),
  k("Legion Głowaczów", "Głowaczów", "LG", "Stadion Gminny", "Kozienicka 7A, Głowaczów", "577"),
  k("Gracja II Tczów", "Tczów", "GT", "Gminny Stadion Sportowy", "Tczów 124", "8013"),
  k("Zwolenianka Zwoleń", "Zwoleń", "ZZ", "Stadion Miejski", "Parkowa 1, Zwoleń", "576"),
  k("Proch II Pionki", "Pionki", "PP", "Stadion Miejski", "Sportowa 1, Pionki", "6250"),
  k("KS Chomentów", "Chomentów", "KC", "Boisko KS Chomentów", "Główna 56, Chomentów-Puszcz", "720"),
  k("KS Jastrząb", "Jastrząb", "KJ", "Boisko Szkolne", "Kościuszki 51B, Jastrząb", "718"),
  k("KS Maków", "Maków", "KM", "Stadion Sportowy Park Arena", "Starowiejska 22, Maków", "714"),
  k("KP Stanisławice", "Stanisławice", "KS", "Boisko KP Stanisławice", "Stanisławice 1", "4309"),
];

// Klasa A — mazowiecka (Radom II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Radom_II/
export const MAZ_A_4: KlubDane[] = [
  k("Pilica Nowe Miasto nad Pilicą", "Nowe Miasto nad Pilicą", "PNMN", "Stadion im. Jerzego Głuszkiewicza", "Ogrodowa 16, Nowe Miasto nad Pilicą", "575"),
  k("Orzeł Gielniów", "Gielniów", "OG", "Stadion Gminny", "Partyzantów 20, Gielniów", "703"),
  k("MKS Wyśmierzyce", "Wyśmierzyce", "MW", "Stadion Miejski", "Stefana Batorego 35, Wyśmierzyce", "4297"),
  k("Powała Taczów", "Taczów", "PT", "Boisko GASS Powała", "Taczów 51", "705"),
  k("LKS II Promna", "Promna", "LP", "Stadion im. Jerzego Łukasiaka", "Falęcice, Falęcice", "8352"),
  k("Jaguar Wolanów", "Wolanów", "JW", "Boisko GKS Jaguar", "Kolejowa 29, Wolanów", "706"),
  k("Blask Odrzywół", "Odrzywół", "BO", "Boisko Gminne", "Warszawska 64, Odrzywół", "6612"),
  k("KS Potworów", "Potworów", "KP", "Stadion Gminny", "Lipowa 3, Potworów", "702"),
  k("KS Błotnica Stara", "Stara Błotnica", "KBS", "Boisko KS Błotnica", "Stara Błotnica", "709"),
  k("Ruszcovia Borkowice", "Borkowice", "RB", "Boisko GKS Ruszcovia", "Główna 9, Borkowice", "578"),
  k("GKS Belsk Duży", "Belsk Duży", "GBD", "Stadion Gminny", "Szkolna 10, Belsk Duży", "797"),
  k("Sadownik Błędów", "Błędów", "SB", "Boisko GKS Sadownik", "Grójecka 26a, Błędów", "701"),
  k("KS Wysokin", "Wysokin", "KW", "Boisko Gminne", "Warszawska 64, Odrzywół", "7575"),
  k("Zorza Kowala", "Kowala", "ZK", "Stadion Gminny GKS Zorza", "Kowala 94, Kowala-Stępocina", "726"),
];

// Klasa A — mazowiecka (Siedlce) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Siedlce/
export const MAZ_A_5: KlubDane[] = [
  k("Zorza Sterdyń", "Sterdyń", "ZS", "Stadion Gminny", "Wojska Polskiego 6, Sterdyń", "597"),
  k("GKS Andrzejewo", "Andrzejewo", "GA", "Stadion GKS Andrzejewo", "Warszawska, Andrzejewo", "6594"),
  k("GKS Dobre", "Dobre", "GD", "Stadion Gminny", "Szkolna 3, Dobre", "696"),
  k("Tygrys II Huta Mińska", "Huta Mińska", "THM", "Stadion Gminny", "Szkolna 2, Huta Mińska", "7998"),
  k("Kosovia Kosów Lacki", "Kosów Lacki", "KKL", "Stadion Miejski", "Kościelna 20, Kosów Lacki", "804"),
  k("Jabłonianka Jabłonna Lacka", "Jabłonna Lacka", "JJL", "Stadion Gminny", "Stadionowa 2, Jabłonna Lacka", "587"),
  k("Hutnik Huta Czechy", "Czechy", "HHC", "Stadion Gminny", "Osadnicza 12a, Trąbki", "593"),
  k("Amazonka Wiśniew", "Wiśniew", "AW", "Stadion Gminny", "Kościuszki 100, Wiśniew", "7770"),
  k("Tajfun Jartypory", "Jartypory", "TJ", "Boisko UKS Tajfun", "Jartypory", "686"),
  k("Olimpia Latowicz", "Latowicz", "OL", "Boisko Gminne", "Rozstanki 46, Latowicz", "805"),
  k("Jutrzenka Cegłów", "Cegłów", "JC", "Boisko Gminne", "Poprzeczna 27, Cegłów", "697"),
  k("Iskra Zaręby Kościelne", "Zaręby Kościelne", "IZK", "Stadion Gminny", "Farna 20, Zaręby Kościelne", "6595"),
  k("Błękitni Stoczek", "Stoczek", "BS", "Boisko Gminne", "Kosowska 5, Stoczek", "694"),
  k("Grodzisk Krzymosze", "Krzymosze", "GK", "Stadion Gminny", "Krzymosze 40e", "801"),
];

// Klasa A — mazowiecka (Warszawa I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Warszawa_I/
export const MAZ_A_6: KlubDane[] = [
  k("Tornado Dobczyn", "Dobczyn", "TD", "Boisko KS Orły", "Kwiatowa 2, Klembów", "9179"),
  k("Sokół II Serock", "Serock", "SS", "Boisko piłkarskie", "Szkolna 46, Jadwisin", "4272"),
  k("ŁKS Łochów", "Łochów", "ŁŁ", "Stadion Miejski", "Aleja Łochowska 20a, Łochów", "591"),
  k("Płudy Warszawa", "Warszawa", "PW", "Mareckie Centrum Edukacyjno - Rekreacyjne", "Wspólna 40, Marki", "7777"),
  k("Mazur II Radzymin", "Radzymin", "MR", "Stadion RKS Mazur", "Wołomińska 3, Radzymin", "817"),
  k("Bóbr Tłuszcz", "Tłuszcz", "BT", "Stadion Miejski", "Polna 1, Tłuszcz", "604"),
  k("Inter Warszawa", "Warszawa", "IW", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "4271"),
  k("AP FFK Warszawa", "Warszawa", "AFW", "Boisko BOS", "Strumykowa 21, Warszawa", "8901"),
  k("Lider Zakroczym", "Zakroczym", "LZ", "Stadion Miejski", "Ojca Honorata Koźmińskiego 63, Zakroczym", "9175"),
  k("KS II Łomianki", "Łomianki", "KŁ", "Stadion Miejski", "Wiślana 69, Łomianki", "676"),
  k("Dąb Wieliszew", "Wieliszew", "DW", "Stadion KS Dąb", "Modlińska 65, Wieliszew", "671"),
  k("Orły II Zielonka", "Zielonka", "OZ", "Stadion Miejski", "Dziennikarska, Zielonka", "8749"),
  k("Nadbużanka Słopsk", "Słopsk", "NS", "Stadion WOSiR / boisko boczne", "Tadeusza Kościuszki 54, Wyszków", "8643"),
  k("Ryś Laski", "Laski", "RL", "Stadion LKS Ryś", "Jana Wieczorka 50, Laski", "629"),
];

// Klasa A — mazowiecka (Warszawa II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Warszawa_II/
export const MAZ_A_7: KlubDane[] = [
  k("OKS Start Otwock", "Otwock", "OSO", "Stadion im. Tadeusza Ślusarskiego", "Sportowa 1, Otwock", "378"),
  k("Józefovia II Józefów", "Józefów", "JJ", "Stadion Miejski", "Dolna 19, Józefów", "663"),
  k("Wisła Dziecinów", "Dziecinów", "WD", "Stadion w Dziecinowie", "- 115a, Dziecinów", "662"),
  k("Mazur II Karczew", "Karczew", "MK", "Stadion im. Mariana Olszewskiego", "Trzaskowskich 1, Karczew", "6261"),
  k("Drukarz II Warszawa", "Warszawa", "DW", "Stadion KS Drukarz", "Aleja Zieleniecka 2, Warszawa", "6188"),
  k("Promnik Gończyce", "Gończyce", "PG", "Boisko Gminne", "Gończyce 106", "7565"),
  k("Vulcan Wólka Mlądzka", "Wólka Mlądzka", "VWM", "Stadion KS Vulcan", "Wspaniała, Wólka Mlądzka", "657"),
  k("EsKadra II Warszawa", "Warszawa", "EW", "Stadion Strefa Sportu", "Strażacka 121, Warszawa", "9447"),
  k("Amur Wilga", "Wilga", "AW", "Stadion UKS Amur", "Szpaka 8, Wilga", "850"),
  k("PKS Radość Warszawa", "Warszawa", "PRW", "Stadion PKS Radość", "Wielowiejska 10, Warszawa", "601"),
  k("Wilga II Garwolin", "Garwolin", "WG", "Stadion Miejski", "Sportowa 34, Garwolin", "847"),
  k("GKP Targówek", "Targówek", "GT", "Stadion GKP Targówek", "Kołowa 18, Warszawa", "9419"),
  k("Orzeł Parysów", "Parysów", "OP", "Boisko ULKS Orzeł", "Sportowa 5, Parysów", "849"),
  k("KS Glinianka", "Glinianka", "KG", "KS Arena", "Młodzieżowa 1, Lipowo", "852"),
];

// Klasa A — mazowiecka (Warszawa III) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Warszawa_III/
export const MAZ_A_8: KlubDane[] = [
  k("MKS II Piaseczno", "Piaseczno", "MP", "Stadion Miejski", "1 Maja 16, Piaseczno", "6174"),
  k("Ursus III Warszawa", "Warszawa", "UW", "Stadion RKS Ursus", "Kazimierza Sosnkowskiego 3, Warszawa", "8903"),
  k("Przyszłość Włochy", "Włochy", "PW", "Stadion KS Przyszłość", "Rybnicka 25, Warszawa", "618"),
  k("Hubertus Zalesie Górne", "Zalesie Górne", "HZG", "Stadion w Wólce Kozodawskiej", "Źródlana 7a, Wólka Kozodawska", "8651"),
  k("Perła II Złotokłos", "Złotokłos", "PZ", "Stadion Ludowy", "Romualda Traugutta 10, Złotokłos", "652"),
  k("Sparta Jazgarzew", "Jazgarzew", "SJ", "Stadion w Wólce Kozodawskiej", "Źródlana 7a, Wólka Kozodawska", "519"),
  k("Olimpia Warszawa", "Warszawa", "OW", "Stadion WRKS Olimpia", "Górczewska 50, Warszawa", "608"),
  k("Sarmata Warszawa", "Warszawa", "SW", "Stadion OSiR Bemowo", "Obrońców Tobruku 11, Warszawa", "644"),
  k("Progres Warszawa", "Warszawa", "PW2", "Boisko AP Progres", "Rosochata, Warszawa", "8120"),
  k("KS Raszyn", "Raszyn", "KR", "Stadion im. Kazimierza Jedynaka", "Sportowa 30, Raszyn", "621"),
  k("Victoria Głosków", "Głosków", "VG", "Boisko LKS Victoria", "Lecha Abramowicza, Głosków", "8026"),
  k("Farmacja Tarchomin", "Tarchomin", "FT", "Hutnik - Boisko C", "Marymoncka 42, Warszawa", "6242"),
  k("Orzeł II Baniocha", "Baniocha", "OB", "Stadion w Baniosze", "Szkolna 1, Baniocha", "8019"),
  k("Świt Warszawa", "Warszawa", "ŚW", "Stadion GKS Świt", "Oświatowa 12, Warszawa", "625"),
];

// Klasa A — mazowiecka (Warszawa IV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_A/Warszawa_IV/
export const MAZ_A_9: KlubDane[] = [
  k("Żyrardowianka II Żyrardów", "Żyrardów", "ŻŻ", "Stadion Miejski", "Piastowska 4, Żyrardów", "6172"),
  k("AMT Nowa Wieś", "Granica", "ANW", "Stadion GOS", "Główna 96, Granica", "9410"),
  k("Wrzos Międzyborów", "Międzyborów", "WM", "Stadion LKS Wrzos", "Staszica 5, Międzyborów", "823"),
  k("GLKS Nadarzyn", "Nadarzyn", "GN", "Stadion GOS", "Żółwińska 20, Nadarzyn", "619"),
  k("Naprzód II Zielonki", "Zielonki-Parcele", "NZ", "Stadion GOSiR Stare Babice", "Zachodnia 2, Zielonki-Parcele", "7856"),
  k("Naprzód Brwinów", "Brwinów", "NB", "Stadion Miejski im. Janusza Kusocińskiego", "Turystyczna 4, Brwinów", "634"),
  k("LKS II Chlebnia", "Chlebnia", "LC", "Kompleks boisk w Chlebni", "Chlebnia 59", "824"),
  k("FC Komorów", "Komorów", "FK", "Stadion GOS", "Główna 96, Granica", "7803"),
  k("GTS Grodzisk Mazowiecki", "Grodzisk Mazowiecki", "GGM", "Stadion Miejski", "Mokronoskich 4, Grodzisk Mazowiecki", "8700"),
  k("Zaborowianka Zaborów", "Zaborów", "ZZ", "Stadion Miejski", "ul Jana Kujawskiego 5, Zaborów", "821"),
  k("Błękitni Korytów", "Korytów", "BK", "Stadion Miejski", "Szkolna 1, Korytów", "4259"),
  k("Milan Milanówek", "Milanówek", "MM", "Stadion Miejski", "Turczynek 8, Milanówek", "622"),
  k("LKS Osuchów", "Osuchów", "LO", "Boisko Szkolne", "Szkolna 1, Osuchów", "822"),
  k("UKS Ołtarzew", "Ołtarzew", "UO", "Stadion Miejski", "Mazowiecka 12/13, Ołtarzew", "633"),
];

// Klasa B — mazowiecka (Ciechanów) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Ciechanow/
export const MAZ_B_1: KlubDane[] = [
  k("Orlęta Baboszewo", "Baboszewo", "OB", "Stadion im. Bronisława Malinowskiego", "Sportowa 1, Baboszewo", "764"),
  k("Boruta Kuczbork", "Kuczbork", "BK", "Stadion Gminny", "Młyńska 30, Kuczbork-Osada", "548"),
  k("Olimp Ciechanów", "Ciechanów", "OC", "Stadion MOSiR", "3 maja 7, Ciechanów", "7571"),
  k("Wieczfnianka Wieczfnia Kościelna", "Wieczfnia Kościelna", "WWK", "Boisko GLKS Wieczfnianka", "Wieczfnia Kościelna 56c", "536"),
  k("Gryf Kownaty Żędowe", "Kownaty Żędowe", "GKŻ", "Boisko Gminne", "Ciechanowska 44, Kownaty Żędowe", "757"),
  k("Korona Karolinowo", "Karolinowo", "KK", "Boisko LKS Korona", "Pojemność, Karolinowo", "763"),
  k("GKS Świercze", "Świercze", "GŚ", "Stadion Gminny", "Parkowa 5a, Świercze", "8894"),
  k("Mazur Ojrzeń", "Ojrzeń", "MO", "Boisko sportowe", "Sportowa, Ojrzeń", "9097"),
  k("Tamka Dzierzgowo", "Dzierzgowo", "TD", "Boisko GKS Tamka", "Jagiellońska 21, Dzierzgowo", "760"),
  k("GKS Gumino", "Nowe Gumino", "GG", "Boisko Gminne", "Nowe Gumino 51", "6850"),
  k("Żak Szreńsk", "Szreńsk", "ŻS", "Stadion UKS Żak", "Podzamcze, Szreńsk", "759"),
  k("Jutrzenka Unieck", "Unieck", "JU", "Boisko sportowe", "Unieck 27", "753"),
];

// Klasa B — mazowiecka (Ostrołęka) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Ostroleka/
export const MAZ_B_2: KlubDane[] = [
  k("FC 2012 Różan", "Różan", "FR", "Stadion Miejski", "Szkolna 3, Różan", "4306"),
  k("Świt Baranowo", "Baranowo", "ŚB", "Stadion Gminny", "Niepodległości 27, Baranowo", "749"),
  k("GKS Łyse", "Łyse", "GŁ", "Stadion KS Tęcza", "Topolowa, Łyse", "8300"),
  k("KS Wąsewo", "Wąsewo", "KW", "Boisko wielofunkcyjne", "Szkolna 1, Wąsewo", "748"),
  k("FDP Ostrów Mazowiecka", "Ostrów Mazowiecka", "FOM", "Boisko Rubinek / sztuczna nawierzchnia", "Romana Rubinkowskiego 8, Ostrów Mazowiecka"),
  k("Nadnarwianka II Pułtusk", "Pułtusk", "NP", "Stadion Miejski", "Sportowa 2a, Pułtusk", "6247"),
  k("Pełta Karniewo", "Karniewo", "PK", "Gminny Stadion Sportowy", "Ciechanowska 5, Karniewo", "756"),
  k("Orzyc Chorzele", "Chorzele", "OC", "Stadion Miejski im. Jana Konarskiego", "Zygmunta Padlewskiego 1, Chorzele", "746"),
  k("Kurpik II Kadzidło", "Kadzidło", "KK", "Stadion Gminny w Kadzidle", "Sportowa 14, 07-420 Kadzidło", "6872"),
  k("GKS Pokrzywnica", "Pokrzywnica", "GP", "Stadion Gminny", "Jana Pawła II 1, Pokrzywnica", "745"),
  k("Krzyniak Krzynowłoga Mała", "Krzynowłoga Mała", "KKM", "Gminne Boisko Sportowe", "Osiedlowa 3, Krzynowłoga Mała", "769"),
];

// Klasa B — mazowiecka (Płock) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Plock/
export const MAZ_B_3: KlubDane[] = [
  k("Orkan II Sochaczew", "Sochaczew", "OS", "Stadion KP Orkan", "Warszawska 80, Sochaczew", "9836"),
  k("Wisła Nowy Duninów", "Nowy Duninów", "WND", "Stadion LKS Wisła", "Wrocławska 3, Nowy Duninów", "552"),
  k("Gotard Rybno", "Rybno", "GR", "Stadion Gminny", "Wyszogrodzka 10, Rybno", "9107"),
  k("Orzeł Goleszyn", "Goleszyn", "OG", "Stadion LKS Orzeł", "Niepodległości 4, Goleszyn", "555"),
  k("Zjednoczeni Bulkowo", "Bulkowo", "ZB", "Stadion Gminny", "Szkolna 2a, Bulkowo", "6875"),
  k("Mazur II Gostynin", "Gostynin", "MG", "Stadion Miejski", "Sportowa 1, Gostynin", "9230"),
  k("Sparta Miszewo", "Miszewo", "SM", "Boisko KS Sparta", "Szkolna 2, Nowe Miszewo", "8301"),
  k("Sparta II Mochowo", "Mochowo", "SM2", "Boisko Gminne", "Sportowa 8, Mochowo-Parcele", "9387"),
  k("Szopen II Sanniki", "Sanniki", "SS", "Stadion KS Szopen", "Wólczyńska 177, Sanniki", "9105"),
  k("Spójnia Mała Wieś", "Mała Wieś", "SMW", "Stadion Gminny im. Rafała Kozickiego", "Piekarnicza 2, Mała Wieś", "732"),
  k("Delta II Słupno", "Słupno", "DS", "Stadion Victoria", "Wykowo 72, Wykowo", "9231"),
  k("ULKS Ciółkowo", "Ciółkowo", "UC", "Boisko piłkarskie", "Ciółkowo 1", "557"),
  k("Unia Czermno", "Czermno", "UC2", "Boisko LKS Unia", "Czermno 52", "560"),
];

// Klasa B — mazowiecka (Radom I) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Radom_I/
export const MAZ_B_4: KlubDane[] = [
  k("WKS Zajezierze", "Zajezierze", "WZ", "Boisko WKS Zajezierze", "28 Pułku Artylerii Lekkiej 20B, Zajezierze", "778"),
  k("Jodła II Jedlnia-Letnisko", "Jedlnia-Letnisko", "JJL", "Boisko GKS Jodła", "Jedlnia-Kolonka", "9174"),
  k("Gryfia Mirów", "Mirów", "GM", "Boisko GLUKS Gryfia", "Mirów 87, Bieszków Dolny", "773"),
  k("Wisła Solec", "Solec", "WS", "Stadion Gminny", "Zygmunta Łoteckiego 33, Solec nad Wisłą", "777"),
  k("Gryf Policzna", "Policzna", "GP", "Stadion UG przy ZPO", "Żeromskiego 44, Policzna", "721"),
  k("Video Ciepielów", "Ciepielów", "VC", "Boisko sportowe", "Stary Ciepielów", "6879"),
  k("Krępianka Rzeczniów", "Rzeczniów", "KR", "Boisko KS Krępianka", "Rzeczniów 1B", "774"),
  k("Polonia II Iłża", "Iłża", "PI", "Stadion Miejski", "Podzamcze 47, Iłża", "9171"),
  k("Legion Suskowola", "Suskowola", "LS", "Stadion Gminny", "Suskowola 26A", "6877"),
  k("Plon Garbatka-Letnisko", "Garbatka-Letnisko", "PGL", "Stadion Gminny", "Kolejowa 22, Garbatka-Letnisko", "580"),
  k("Orzeł II Wierzbica", "Wierzbica", "OW", "Stadion GKS Orzeł", "Kościuszki 37, Wierzbica", "9357"),
  k("Megawat Świerże Górne", "Świerże Górne", "MŚG", "Boiska LKS Megawat", "Świerże Górne", "725"),
  k("Wisła Chotcza", "Chotcza", "WC", "Boisko GKS Wisła", "Chotcza-Józefów 68", "779"),
  k("Talent Przyłęk", "Przyłęk", "TP", "Boisko Sportowe Babin", "Babin 38"),
  k("Hubal Chlewiska", "Chlewiska", "HC", "Gminny Stadion Sportowy", "Pojemność, Pawłów", "715"),
];

// Klasa B — mazowiecka (Radom II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Radom_II/
export const MAZ_B_5: KlubDane[] = [
  k("MKKS Błędów", "Błędów", "MB"),
  k("Akcja II Jastrzębia", "Jastrzębia", "AJ", "Stadion GKS Akcja", "Jastrzębia 109", "8665"),
  k("Mogielanka Mogielnica", "Mogielnica", "MM", "Stadion KS Mogielanka", "Przylesie 2, Mogielnica", "699"),
  k("Strażak Wielogóra", "Wielogóra", "SW", "Stadion LKS Strażak", "Kwiatowa 1, Wielogóra", "791"),
  k("Iskra Zbrosza Duża", "Zbrosza Duża", "IZD", "Boisko UKS Iskra", "Zbrosza Duża 30", "792"),
  k("Legion II Głowaczów", "Głowaczów", "LG", "Stadion Gminny", "Kozienicka 7A, Głowaczów", "6616"),
  k("Chojniak Wieniawa", "Wieniawa", "CW", "Stadion KS Chojniak", "Chojniak, Wieniawa", "793"),
  k("Pilica II Białobrzegi", "Białobrzegi", "PB", "Stadion Miejski", "11 listopada 57, Białobrzegi", "9829"),
  k("Młode Wilki Radzanów", "Radzanów", "MWR", "Boisko Gminne", "Smardzew 7b, Radzanów", "9384"),
  k("KS Lesznowola", "Lesznowola", "KL", "Stadion GOS Mazowsze", "Laskowa 17, Grójec", "798"),
  k("Zorza Klwów", "Klwów", "ZK", "Boisko sportowe", "Sportowa 2, Klwów", "4298"),
  k("KS Jedlanka", "Jedlanka", "KJ", "Boisko KS Jedlanka", "Jedlanka 52", "8781"),
  k("Kraska Jasieniec", "Jasieniec", "KJ2", "Stadion GKS Kraska", "Czerska 7, Jasieniec", "708"),
  k("GPSZ Głuchów", "Głuchów", "GG", "Boisko Piłkarskie", "Głuchów", "795"),
];

// Klasa B — mazowiecka (Siedlce I) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Siedlce_I/
export const MAZ_B_6: KlubDane[] = [
  k("Wektra II Zbuczyn", "Zbuczyn", "WZ", "Stadion Gminny", "Terespolska 110, Zbuczyn", "9093"),
  k("ŁDK II Łosice", "Łosice", "ŁŁ", "Stadion Miejski", "Szkolna 5a, Łosice", "8641"),
  k("Niwa Tęczki", "Tęczki", "NT", "Boisko Gminne", "Tęczki 64", "6880"),
  k("Kolektyw Oleśnica", "Oleśnica", "KO", "Boisko Gminne", "Oleśnica 40", "807"),
  k("Armia Żelków", "Żelków", "AŻ", "Boisko Gminne", "Kościelna 13, Chodów", "8620"),
  k("Tęcza Korczew", "Korczew", "TK", "Boisko Gminne", "Szkolna, Korczew", "6232"),
  k("ULKS II Gołąbek", "Gołąbek", "UG", "Stadion Gminny", "Siedlecka 1, Skórzec", "9909"),
  k("MKL SEMP Siedlce", "Siedlce", "MSS", "boczne boisko Stadionu ROSRRiT nr 2", "Jana Pawła II 6, Siedlce", "8887"),
  k("Jastrząb II Żeliszew", "Żeliszew", "JŻ", "Boisko ULKS Jastrząb", "Żeliszew Podkościelny", "9835"),
  k("Korona Kornica", "Kornica", "KK", "Szkolny Kompleks Sportowy", "Stara Kornica 172", "9091"),
];

// Klasa B — mazowiecka (Siedlce II) (8) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Siedlce_II/
export const MAZ_B_7: KlubDane[] = [
  k("Rywal Ruchna", "Ruchna", "RR", "Boisko Gminne", "Siedlecka 5, Ruchna", "810"),
  k("Tęcza Stanisławów", "Stanisławów", "TS", "Stadion Gminny", "Armii Krajowej, Stanisławów", "695"),
  k("Wicher Sadowne", "Sadowne", "WS", "Boisko Gminne", "Kościuszki 74, Sadowne", "690"),
  k("Santoryn Nowinki", "Nowinki", "SN", "Boisko GKS Korona", "11 listopada 15, Jadów", "8631"),
  k("MKS II Małkinia", "Małkinia", "MM", "Stadion MKS Małkinia", "Kolejowa 2, Małkinia Górna", "9397"),
  k("LKS Ostrówek", "Ostrówek", "LO", "Stadion Gminny", "Zwycięstwa 72, Ostrówek", "596"),
  k("Płomień II Dębe Wielkie", "Ruda", "PDW", "Stadion Gminny", "Szkolna 7, Ruda", "7305"),
  k("LUKS Rzakta", "Rzakta", "LR", "Rzakta Arena", "Mazowiecka 83, Rzakta", "854"),
];

// Klasa B — mazowiecka (Warszawa I) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_I/
export const MAZ_B_8: KlubDane[] = [
  k("Czosnów United", "Nowy Dwór Mazowiecki", "CU", "Stadion Miejski", "Sportowa 66, Nowy Dwór Mazowiecki", "9841"),
  k("Mewa Krubin", "Krubin", "MK", "Stadion AKS Mewa", "Jeziorna 40, Krubin", "674"),
  k("Agape II Białołęka", "Białołęka", "AB", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "9323"),
  k("Impet Łajski", "Łajski", "IŁ", "Boisko AKS Impet", "Sikorskiego 6, Łajski", "8015"),
  k("Victoria Warszawa", "Warszawa", "VW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "7792"),
  k("Lotnisko Modlin", "Modlin", "LM", "Arena Modlin", "Mieszka I 8, Nowy Dwór Mazowiecki", "8016"),
  k("Wisła Jabłonna", "Jabłonna", "WJ", "Stadion Miejski", "Modlińska 102, Jabłonna", "680"),
  k("Rządza Załubice", "Załubice", "RZ", "Boisko KP Rządza", "Mazowiecka 1, Załubice", "677"),
  k("Wkra Pomiechówek", "Pomiechówek", "WP", "Stadion Gminny", "Rekreacyjna 2, Pomiechówek", "613"),
  k("Dąb II Wieliszew", "Wieliszew", "DW", "Stadion KS Dąb", "Modlińska 65, Wieliszew", "6499"),
  k("Rotavia Nieporęt", "Nieporęt", "RN", "Boisko Gminne", "Kościelna 22, Kąty Węgierskie", "6867"),
  k("Pensylwania Łajski", "Łajski", "PŁ", "Boisko AKS Impet", "Sikorskiego 6, Łajski", "9412"),
];

// Klasa B — mazowiecka (Warszawa II) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_II/
export const MAZ_B_9: KlubDane[] = [
  k("Orły Klembów", "Klembów", "OK", "Boisko KS Orły", "Kwiatowa 2, Klembów", "9177"),
  k("Huragan II Wołomin", "Wołomin", "HW", "Stadion OSiR", "Korsaka 4, Wołomin", "681"),
  k("Marcovia II Marki", "Marki", "MM", "Mareckie Centrum Edukacyjno - Rekreacyjne", "Wspólna 40, Marki", "6237"),
  k("Korona Jadów", "Jadów", "KJ", "Boisko GKS Korona", "11 listopada 15, Jadów", "682"),
  k("Wicher II Kobyłka", "Kobyłka", "WK", "Stadion Miejski", "Napoleona 2a, Kobyłka", "816"),
  k("SEMP II Ursynów", "Ursynów", "SU", "Stadion KS Konstancin", "Literatów 78, Konstancin-Jeziorna", "9180"),
  k("Mazur III Radzymin", "Radzymin", "MR", "Stadion RKS Mazur", "Wołomińska 3, Radzymin", "9325"),
  k("WKS Rząśnik", "Rząśnik", "WR", "Stadion Gminny", "Wyszkowska 50b, Rząśnik", "673"),
  k("Tornado II Dobczyn", "Dobczyn", "TD", "Boisko KS Orły", "Kwiatowa 2, Klembów", "9413"),
  k("ŁKS II Łochów", "Łochów", "ŁŁ", "Stadion Miejski", "Aleja Łochowska 20a, Łochów", "7304"),
  k("Nadbużanka II Słopsk", "Słopsk", "NS", "Stadion WOSiR", "Tadeusza Kościuszki 54, Wyszków", "9861"),
  k("Inter II Warszawa", "Warszawa", "IW", "Stadion Miejski", "Napoleona 2a, Kobyłka", "9414"),
];

// Klasa B — mazowiecka (Warszawa III) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_III/
export const MAZ_B_10: KlubDane[] = [
  k("Zły Warszawa", "Warszawa", "ZW", "Stadion DOSiR", "Kawęczyńska 44, Warszawa", "9409"),
  k("Pahonia Warszawa", "Warszawa", "PW", "Stadion DOSiR", "Kawęczyńska 44, Warszawa", "9178"),
  k("SEMP III Ursynów", "Ursynów", "SU", "Stadion KS Konstancin", "Literatów 78, Konstancin-Jeziorna", "9842"),
  k("Bianconeri Warszawa", "Warszawa", "BW", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "7302"),
  k("Amigos Warszawa", "Warszawa", "AW", "Stadion MOS / boisko boczne", "Krasińskiego 6, Sulejówek", "648"),
  k("PKS II Radość Warszawa", "Warszawa", "PRW", "Stadion PKS Radość", "Wielowiejska 10, Warszawa", "6868"),
  k("KKS Żoliborz Warszawa", "Warszawa", "KŻW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "8038"),
  k("KP Marymont Warszawa", "Warszawa", "KMW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "7857"),
  k("Unia II Warszawa", "Warszawa", "UW", "Stadion OSiR Bemowo", "Obrońców Tobruku 11, Warszawa", "8647"),
  k("Real Varsovia Warszawa", "Warszawa", "RVW", "Stadion WOSiR", "Marymoncka 42, Warszawa", "9417"),
  k("KS Warszawiak", "Warszawa", "KW", "Stadion Aktywnej Warszawy \"Hutnik\", Boisko A", "Marymoncka 42, Warszawa", "8649"),
  k("Jedność Warszawa", "Warszawa", "JW", "Hutnik - Boisko C", "Marymoncka 42, Warszawa", "6846"),
  k("Sparta Marki", "Marki", "SM", "Mareckie Centrum Edukacyjno - Rekreacyjne", "Wspólna 40, Marki", "7778"),
  k("Mewa II Krubin", "Krubin", "MK", "Stadion AKS Mewa", "Jeziorna 40, Krubin", "9860"),
];

// Klasa B — mazowiecka (Warszawa IV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_IV/
export const MAZ_B_11: KlubDane[] = [
  k("Impuls Warszawa", "Warszawa", "IW", "Stadion DOSiR", "Kawęczyńska 44, Warszawa", "8739"),
  k("Błyskawica Warszawa", "Warszawa", "BW", "Dozbud Arena - boisko boczne", "Słowackiego 21, Ząbki", "815"),
  k("Polonez Warszawa", "Warszawa", "PW", "Stadion OSIR Targówek", "Łabiszyńska 20, Warszawa", "8899"),
  k("Kamionek Warszawa", "Warszawa", "KW", "Stadion Strefa Sportu", "Strażacka 121, Warszawa", "819"),
  k("Witolin Warszawa", "Warszawa", "WW", "\"Wembley\" boczne boisko Drukarza, Inter Warszawa", "Aleja Jerzego Waszyngtona 52, Warszawa", "9415"),
  k("AP Deyna Warszawa", "Warszawa", "ADW", "Dozbud Arena - boisko boczne", "Słowackiego 21, Ząbki", "9416"),
  k("ASzWoj Rembertów", "Rembertów", "AR", "Stadion AON", "Gen. Karola Ziemskiego \"Wachnowskiego\", Warszawa", "610"),
  k("KS II Wesoła", "Wesoła", "KW2", "Stadion KS Wesoła", "pl. Wojska Polskiego 28, Warszawa", "8074"),
  k("Piorun Warszawa", "Warszawa", "PW2", "Stadion DOSiR", "Kawęczyńska 44, Warszawa", "7593"),
  k("Torpedo Mokotów", "Mokotów", "TM", "Stadion MOS / boisko boczne", "Krasińskiego 6, Sulejówek", "9843"),
  k("Grochovia Warszawa", "Warszawa", "GW", "\"Wembley\" boczne boisko Drukarza, Inter Warszawa", "Aleja Jerzego Waszyngtona 52, Warszawa", "9418"),
  k("Victoria Zerzeń", "Zerzeń", "VZ", "Borków Arena", "Borków 18, Warszawa - Wawer", "846"),
  k("Legia Soccer Schools Warszawa", "Warszawa", "LSSW", "Stadion Miejski Legii Warszawa im. Marszałka Józefa Piłsudskiego", "Łazienkowska 3, Warszawa", "9862"),
  k("GKP II Targówek", "Targówek", "GT", "Stadion GKP Targówek", "Kołowa 18, Warszawa", "672"),
];

// Klasa B — mazowiecka (Warszawa V) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_V/
export const MAZ_B_12: KlubDane[] = [
  k("Promnik Łaskarzew", "Łaskarzew", "PŁ", "Stadion Miejski", "Kusocińskiego 10, Łaskarzew", "660"),
  k("Advit II Wiązowna", "Wiązowna", "AW", "Stadion KS Advit", "Sportowa 15, Wiązowna", "9448"),
  k("Korona II Góra Kalwaria", "Góra Kalwaria", "KGK", "Stadion Miejski", "Wojska Polskiego 44, Góra Kalwaria", "8347"),
  k("Sokół Kołbiel", "Kołbiel", "SK", "Stadion Gminny", "Nauczycielska 7, Kołbiel", "7559"),
  k("Bór Regut", "Regut", "BR", "Boisko RKS Bór", "Turystyczna 11, Regut", "659"),
  k("Nadstal Krzaki Czaplinkowskie", "Krzaki Czaplinkowskie", "NKC", "Boisko KS Nadstal", "Główna 81, Krzaki Czaplinkowskie", "4265"),
  k("Wisła Maciejowice", "Maciejowice", "WM", "Stadion GOSiR", "Łaskarzewska 2, Maciejowice", "670"),
  k("Iskra Pilawa", "Pilawa", "IP", "Stadion KS Puznówka 1996", "Puznówka 7, Puznówka", "9845"),
  k("Orzeł II Unin", "Unin", "OU", "Stadion Gminny", "Unin 93", "9844"),
  k("KS Sobienie Jeziory", "Sobienie Jeziory", "KSJ", "Stadion Gminny", "Garwolińska 22b, Sobienie Jeziory", "851"),
  k("OKS Start II Otwock", "Otwock", "OSO", "Stadion im. Tadeusza Ślusarskiego", "Sportowa 1, Otwock", "666"),
  k("KS Puznówka 1996", "Puznówka", "KP", "Stadion KS Puznówka 1996", "Puznówka 7, Puznówka", "668"),
];

// Klasa B — mazowiecka (Warszawa VI) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_VI/
export const MAZ_B_13: KlubDane[] = [
  k("Champion II Warszawa", "Głosków", "CW", "Boisko LKS Victoria", "Lecha Abramowicza, Głosków", "9181"),
  k("UKS Tarczyn", "Tarczyn", "UT", "Stadion UKS Tarczyn", "Szarych Szeregów 8, Tarczyn", "6240"),
  k("RKS Mirków 1923 Konstancin", "Konstancin", "RMK", "Stadion KS Konstancin", "Literatów 78, Konstancin-Jeziorna", "8022"),
  k("Jedność II Żabieniec", "Żabieniec", "JŻ", "Stadion Miejski", "1 Maja 16, Piaseczno", "835"),
  k("MKS III Piaseczno", "Piaseczno", "MP", "Stadion Miejski", "1 Maja 16, Piaseczno", "8750"),
  k("Urzecze Gassy", "Gassy", "UG", "Stadion LKS Urzecze", "Gassy 13e", "8020"),
  k("Walka Kosów", "Kosów", "WK", "Boisko UKS Walka", "Karasia 40, Kosów", "653"),
  k("Sparta II Jazgarzew", "Jazgarzew", "SJ", "Stadion w Wólce Kozodawskiej", "Źródlana 7a, Wólka Kozodawska", "651"),
  k("GKS Chynów", "Chynów", "GC", "Boisko GKS Chynów", "Zakładowa, Drwalew", "712"),
  k("Jeziorka Prażmów", "Prażmów", "JP", "Szkoła", "Franciszka Ryxa 72, Prażmów", "4262"),
  k("Grom Prace Małe", "Prace Małe", "GPM", "Stadion LKS Grom", "Piaseczyńska 34, Prace Małe", "845"),
  k("Victoria II Głosków", "Głosków", "VG", "Boisko LKS Victoria", "Lecha Abramowicza, Głosków", "9846"),
];

// Klasa B — mazowiecka (Warszawa VII) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_VII/
export const MAZ_B_14: KlubDane[] = [
  k("Ożarowianka II Ożarów Mazowiecki", "Ożarów Mazowiecki", "OOM", "Stadion KS Ożarowianka", "Poznańska 123, Ożarów Mazowiecki", "836"),
  k("Ursus IV Warszawa", "Warszawa", "UW", "Stadion RKS Ursus", "Kazimierza Sosnkowskiego 3, Warszawa", "9848"),
  k("Błonianka II Błonie", "Błonie", "BB", "Stadion Miejski w Błoniu", "Legionów 3a, 05-870 Błonie", "828"),
  k("Przyszłość II Włochy", "Włochy", "PW", "Stadion KS Przyszłość", "Rybnicka 25, Warszawa", "8644"),
  k("Polonia IV Warszawa", "Warszawa", "PW2", "Stadion im. gen. Kazimierza Sosnkowskiego - boisko boczne", "Konwiktorska 6, Warszawa", "9847"),
  k("Piast II Piastów", "Piastów", "PP", "Stadion MOSiR", "Aleja Tysiąclecia 1, Piastów", "838"),
  k("Okęcie II Warszawa", "Warszawa", "OW", "Stadion RKS Okęcie", "Radarowa 1, Warszawa", "655"),
  k("FC Płochocin", "Płochocin", "FP", "Stadion FC Płochocin", "Lipowa 3, Płochocin", "654"),
  k("UKS Borzęcin", "Borzęcin", "UB", "Stadion UKS Borzęcin", "Warszawska 697, Borzęcin Duży", "637"),
  k("Passovia Pass", "Pass", "PP2", "Stadion KS Passovia", "Pass 8", "641"),
  k("AMT II Nowa Wieś", "Granica", "ANW", "Stadion GOS", "Główna 96, Granica", "9182"),
  k("Skra 1921 Warszawa", "Warszawa", "SW", "Boisko AWF Warszawa", "Marymoncka 34, Warszawa", "8348"),
];

// Klasa B — mazowiecka (Warszawa VIII) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Mazowieckie/Klasa_B/Warszawa_VIII/
export const MAZ_B_15: KlubDane[] = [
  k("Bzura Chodaków", "Chodaków", "BC", "Stadion Miejski", "Chopina 101, Sochaczew", "505"),
  k("Guzovia Guzów", "Guzów", "GG", "Stadion KS Guzovia", "Michała Ogińskiego 1, Guzów", "638"),
  k("Partyzant II Leszno", "Leszno", "PL", "Zespół Sportowo-Rekreacyjny", "Szkolna 10, Leszno", "8908"),
  k("Pogoń III Grodzisk Mazowiecki", "Grodzisk Mazowiecki", "PGM", "Stadion Miejski", "Mokronoskich 4, Grodzisk Mazowiecki", "8037"),
  k("Mszczonowianka II Mszczonów", "Mszczonów", "MM", "Stadion Miejski", "Brzoskwiniowa 6, Mszczonów", "640"),
  k("Tur Jaktorów", "Jaktorów", "TJ", "Boisko przy Zespole Szkolno-Przedszkolnym", "Warszawska 88, Jaktorów", "683"),
  k("Promyk II Nowa Sucha", "Nowa Sucha", "PNS", "Boisko KS Promyk", "Nowa Sucha 22c", "827"),
  k("Milan II Milanówek", "Milanówek", "MM2", "Stadion Miejski", "Turczynek 8, Milanówek", "841"),
  k("Piast Feliksów", "Feliksów", "PF", "Stadion KS Piast", "Feliksów 20", "635"),
  k("Relax Radziwiłłów", "Radziwiłłów", "RR", "Boisko GLKS Relax", "Bartniki, Radziwiłów", "639"),
  k("Orion Cegłów", "Cegłów", "OC", "Boisko GKS Orion", "Cegłów 23", "642"),
  k("Orzeł II Kampinos", "Kampinos", "OK", "Boisko Gminne", "Kampinos 30A", "7200"),
];

const GORA = [...GORA_KRAJOWA, { nazwa: "Betclic 3. Liga, gr. I", kluby: III_LIGA_GR1 }, { nazwa: "IV liga mazowiecka", kluby: MAZ_IV }];
export const MAZ_S1: Sciezka = {
  id: "mazowieckie-ciechanow", nazwa: "Mazowieckie — Ciechanów",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka)", kluby: MAZ_OKR_1 },
    { nazwa: "Klasa A — mazowiecka (Ciechanów-Ostrołęka)", kluby: MAZ_A_1 },
    { nazwa: "Klasa B — mazowiecka (Ciechanów)", kluby: MAZ_B_1 },
  ],
};
export const MAZ_S2: Sciezka = {
  id: "mazowieckie-ostroleka", nazwa: "Mazowieckie — Ostrołęka",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka)", kluby: MAZ_OKR_1 },
    { nazwa: "Klasa A — mazowiecka (Ciechanów-Ostrołęka)", kluby: MAZ_A_1 },
    { nazwa: "Klasa B — mazowiecka (Ostrołęka)", kluby: MAZ_B_2 },
  ],
};
export const MAZ_S3: Sciezka = {
  id: "mazowieckie-plock", nazwa: "Mazowieckie — Płock",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Płock)", kluby: MAZ_OKR_2 },
    { nazwa: "Klasa A — mazowiecka (Płock)", kluby: MAZ_A_2 },
    { nazwa: "Klasa B — mazowiecka (Płock)", kluby: MAZ_B_3 },
  ],
};
export const MAZ_S4: Sciezka = {
  id: "mazowieckie-radom-i", nazwa: "Mazowieckie — Radom I",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Radom)", kluby: MAZ_OKR_3 },
    { nazwa: "Klasa A — mazowiecka (Radom I)", kluby: MAZ_A_3 },
    { nazwa: "Klasa B — mazowiecka (Radom I)", kluby: MAZ_B_4 },
  ],
};
export const MAZ_S5: Sciezka = {
  id: "mazowieckie-radom-ii", nazwa: "Mazowieckie — Radom II",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Radom)", kluby: MAZ_OKR_3 },
    { nazwa: "Klasa A — mazowiecka (Radom II)", kluby: MAZ_A_4 },
    { nazwa: "Klasa B — mazowiecka (Radom II)", kluby: MAZ_B_5 },
  ],
};
export const MAZ_S6: Sciezka = {
  id: "mazowieckie-siedlce-i", nazwa: "Mazowieckie — Siedlce I",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Siedlce)", kluby: MAZ_OKR_4 },
    { nazwa: "Klasa A — mazowiecka (Siedlce)", kluby: MAZ_A_5 },
    { nazwa: "Klasa B — mazowiecka (Siedlce I)", kluby: MAZ_B_6 },
  ],
};
export const MAZ_S7: Sciezka = {
  id: "mazowieckie-siedlce-ii", nazwa: "Mazowieckie — Siedlce II",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Siedlce)", kluby: MAZ_OKR_4 },
    { nazwa: "Klasa A — mazowiecka (Siedlce)", kluby: MAZ_A_5 },
    { nazwa: "Klasa B — mazowiecka (Siedlce II)", kluby: MAZ_B_7 },
  ],
};
export const MAZ_S8: Sciezka = {
  id: "mazowieckie-warszawa-i", nazwa: "Mazowieckie — Warszawa I",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa I)", kluby: MAZ_OKR_5 },
    { nazwa: "Klasa A — mazowiecka (Warszawa I)", kluby: MAZ_A_6 },
    { nazwa: "Klasa B — mazowiecka (Warszawa I)", kluby: MAZ_B_8 },
  ],
};
export const MAZ_S9: Sciezka = {
  id: "mazowieckie-warszawa-ii", nazwa: "Mazowieckie — Warszawa II",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa I)", kluby: MAZ_OKR_5 },
    { nazwa: "Klasa A — mazowiecka (Warszawa II)", kluby: MAZ_A_7 },
    { nazwa: "Klasa B — mazowiecka (Warszawa II)", kluby: MAZ_B_9 },
  ],
};
export const MAZ_S10: Sciezka = {
  id: "mazowieckie-warszawa-iii", nazwa: "Mazowieckie — Warszawa III",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa II)", kluby: MAZ_OKR_6 },
    { nazwa: "Klasa A — mazowiecka (Warszawa III)", kluby: MAZ_A_8 },
    { nazwa: "Klasa B — mazowiecka (Warszawa III)", kluby: MAZ_B_10 },
  ],
};
export const MAZ_S11: Sciezka = {
  id: "mazowieckie-warszawa-iv", nazwa: "Mazowieckie — Warszawa IV",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa I)", kluby: MAZ_OKR_5 },
    { nazwa: "Klasa A — mazowiecka (Warszawa II)", kluby: MAZ_A_7 },
    { nazwa: "Klasa B — mazowiecka (Warszawa IV)", kluby: MAZ_B_11 },
  ],
};
export const MAZ_S12: Sciezka = {
  id: "mazowieckie-warszawa-v", nazwa: "Mazowieckie — Warszawa V",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. I)", kluby: MAZ_V_1 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa I)", kluby: MAZ_OKR_5 },
    { nazwa: "Klasa A — mazowiecka (Warszawa II)", kluby: MAZ_A_7 },
    { nazwa: "Klasa B — mazowiecka (Warszawa V)", kluby: MAZ_B_12 },
  ],
};
export const MAZ_S13: Sciezka = {
  id: "mazowieckie-warszawa-vi", nazwa: "Mazowieckie — Warszawa VI",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa II)", kluby: MAZ_OKR_6 },
    { nazwa: "Klasa A — mazowiecka (Warszawa III)", kluby: MAZ_A_8 },
    { nazwa: "Klasa B — mazowiecka (Warszawa VI)", kluby: MAZ_B_13 },
  ],
};
export const MAZ_S14: Sciezka = {
  id: "mazowieckie-warszawa-vii", nazwa: "Mazowieckie — Warszawa VII",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa II)", kluby: MAZ_OKR_6 },
    { nazwa: "Klasa A — mazowiecka (Warszawa IV)", kluby: MAZ_A_9 },
    { nazwa: "Klasa B — mazowiecka (Warszawa VII)", kluby: MAZ_B_14 },
  ],
};
export const MAZ_S15: Sciezka = {
  id: "mazowieckie-warszawa-viii", nazwa: "Mazowieckie — Warszawa VIII",
  ligi: [...GORA,
    { nazwa: "V liga — mazowiecka (gr. II)", kluby: MAZ_V_2 },
    { nazwa: "Klasa okręgowa — mazowiecka (Warszawa II)", kluby: MAZ_OKR_6 },
    { nazwa: "Klasa A — mazowiecka (Warszawa IV)", kluby: MAZ_A_9 },
    { nazwa: "Klasa B — mazowiecka (Warszawa VIII)", kluby: MAZ_B_15 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// V liga — mazowiecka (gr. I) → IV liga mazowiecka  [jedyna grupa szczebla]
// V liga — mazowiecka (gr. II) → IV liga mazowiecka  [jedyna grupa szczebla]
// Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka) → V liga — mazowiecka (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — mazowiecka (Płock) → V liga — mazowiecka (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — mazowiecka (Radom) → V liga — mazowiecka (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — mazowiecka (Siedlce) → V liga — mazowiecka (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — mazowiecka (Warszawa I) → V liga — mazowiecka (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — mazowiecka (Warszawa II) → V liga — mazowiecka (gr. II)  [konfiguracja (regulamin ZPN)]
// Klasa A — mazowiecka (Ciechanów-Ostrołęka) → Klasa okręgowa — mazowiecka (Ciechanów-Ostrołęka)  [ta sama nazwa grupy]
// Klasa A — mazowiecka (Płock) → Klasa okręgowa — mazowiecka (Płock)  [ta sama nazwa grupy]
// Klasa A — mazowiecka (Radom I) → Klasa okręgowa — mazowiecka (Radom)  [nazwa podokręgu + numer/odległość]
// Klasa A — mazowiecka (Radom II) → Klasa okręgowa — mazowiecka (Radom)  [nazwa podokręgu + numer/odległość]
// Klasa A — mazowiecka (Siedlce) → Klasa okręgowa — mazowiecka (Siedlce)  [ta sama nazwa grupy]
// Klasa A — mazowiecka (Warszawa I) → Klasa okręgowa — mazowiecka (Warszawa I)  [ta sama nazwa grupy]
// Klasa A — mazowiecka (Warszawa II) → Klasa okręgowa — mazowiecka (Warszawa I)  [konfiguracja (regulamin ZPN)]
// Klasa A — mazowiecka (Warszawa III) → Klasa okręgowa — mazowiecka (Warszawa II)  [konfiguracja (regulamin ZPN)]
// Klasa A — mazowiecka (Warszawa IV) → Klasa okręgowa — mazowiecka (Warszawa II)  [konfiguracja (regulamin ZPN)]
// Klasa B — mazowiecka (Ciechanów) → Klasa A — mazowiecka (Ciechanów-Ostrołęka)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Ostrołęka) → Klasa A — mazowiecka (Ciechanów-Ostrołęka)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Płock) → Klasa A — mazowiecka (Płock)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Radom I) → Klasa A — mazowiecka (Radom I)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Radom II) → Klasa A — mazowiecka (Radom II)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Siedlce I) → Klasa A — mazowiecka (Siedlce)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Siedlce II) → Klasa A — mazowiecka (Siedlce)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Warszawa I) → Klasa A — mazowiecka (Warszawa I)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Warszawa II) → Klasa A — mazowiecka (Warszawa II)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Warszawa III) → Klasa A — mazowiecka (Warszawa III)  [ta sama nazwa grupy]
// Klasa B — mazowiecka (Warszawa IV) → Klasa A — mazowiecka (Warszawa II)  [konfiguracja (regulamin ZPN)]
// Klasa B — mazowiecka (Warszawa V) → Klasa A — mazowiecka (Warszawa II)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Warszawa VI) → Klasa A — mazowiecka (Warszawa III)  [nazwa podokręgu + numer/odległość]
// Klasa B — mazowiecka (Warszawa VII) → Klasa A — mazowiecka (Warszawa IV)  [konfiguracja (regulamin ZPN)]
// Klasa B — mazowiecka (Warszawa VIII) → Klasa A — mazowiecka (Warszawa IV)  [nazwa podokręgu + numer/odległość]
// Awanse/spadki — MZPN „Zasady awansów i spadków … po zakończeniu sezonu 2026/27”: IV liga 1. → III liga gr. I, 2. → baraże (VI/85);
// V liga (2×16): 1.–2. awansują; LO (6 grup): mistrzowie + 3 zwycięzców baraży; klasa A i B: po 2 awansują (B Warszawa: mistrz + baraże); ostatni zawsze spada.
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 2, 2, 2, 2];
export const MAZ_REGIONY: Sciezka[] = [MAZ_S1, MAZ_S2, MAZ_S3, MAZ_S4, MAZ_S5, MAZ_S6, MAZ_S7, MAZ_S8, MAZ_S9, MAZ_S10, MAZ_S11, MAZ_S12, MAZ_S13, MAZ_S14, MAZ_S15].map((sc) => ({ ...sc, wymiana: WYMIANA }));
