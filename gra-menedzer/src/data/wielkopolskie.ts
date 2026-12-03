// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo WIELKOPOLSKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy (wielkopolskizpn.pl/regulaminy): Regulamin rozgrywek seniorów IV ligi, klas niższych i młodzieżowych WZPN 2026/27 (uchw. VIII/93/2026, zm. 08/2026) — §2, §9 (cudzoziemcy), §10 (młodzieżowiec), §28 ust. 8 (9 zmian), licencje (III); Zał. nr 1 — zasady awansów i spadków 2026/27 (uchw. 07/2026 z 02.07.2026); Regulamin PP na szczeblu WZPN 2026/27 (etap strefowy i wojewódzki); nazwy rozgrywek — terminarze WZPN (IV Liga „MetaLaser”, Piąta liga i Klasa okręgowa „Red Box”, Klasy A/B „Proton”).
// Przydział grup (niższa → wyższa): nazwa podokręgu i położenie klubów (patrz komentarz na końcu pliku).
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA, III_LIGA_GR2 } from "./pomorskie";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga wielkopolska (18) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/4_Liga/wielkopolska/
export const WLKP_IV: KlubDane[] = [
  k("Górnik Konin", "Konin", "GK", "Stadion MOSiR", "Dmowskiego 4, Konin", "368"),
  k("Pogoń Nowe Skalmierzyce", "Nowe Skalmierzyce", "PNS", "Stadion Miejsko-Gminny", "Mostowa 1a, Nowe Skalmierzyce", "1475"),
  k("Mieszko Gniezno", "Gniezno", "MG", "KS Mieszko Gniezno", "Strumykowa 8, Gniezno", "3567"),
  k("Kłos Budzyń", "Budzyń", "KB", "Stadion BKS Kłos", "Piłsudskiego 40, Budzyń", "3728"),
  k("Piast Kobylnica", "Kobylnica", "PK", "Boisko LZS Piast", "Poznańska 129, Kobylnica", "3613"),
  k("Obra Kościan", "Kościan", "OK", "Stadion Miejski im. dr. Henryka Tomkiewicza", "Wojciecha Maya 26, Kościan", "3584"),
  k("Polonia Golina", "Golina", "PG", "Stadion Miejski", "Kusocińskiego, Golina", "3660"),
  k("Kania Gostyń", "Gostyń", "KG", "Stadion OSiR", "Sportowa 1, Gostyń", "3639"),
  k("Polonia Chodzież", "Chodzież", "PC", "Stadion im. S. Kitkowskiego", "Stanisława Staszica 12, Chodzież", "3631"),
  k("Polonia Leszno", "Leszno", "PL", "Stadion Lekkoatletyczno-Piłkarski", "17 Stycznia 68, Leszno", "360"),
  k("LKS Gołuchów", "Gołuchów", "LG", "Stadion LKS Gołuchów", "Słowackiego 2, Gołuchów", "3592"),
  k("Warta Śrem", "Śrem", "WŚ", "Stadion Miejski", "Poznańska 15, Śrem", "3612"),
  k("Astra Krotoszyn", "Krotoszyn", "AK", "Stadion OSiR", "Sportowa 1, Krotoszyn", "1470"),
  k("Meblorz Swarzędz", "Swarzędz", "MS", "Stadion Miejski", "Świętego Marcina 1, Swarzędz", "3865"),
  k("Huragan Pobiedziska", "Pobiedziska", "HP", "Stadion Miejski", "Kiszkowska 7, Pobiedziska", "3573"),
  k("Nielba Wągrowiec", "Wągrowiec", "NW", "Stadion Miejski im. Stanisława Bąka", "Kościuszki 59, Wągrowiec", "359"),
  k("Ostrovia 1909 Ostrów Wielkopolski", "Ostrów Wielkopolski", "OOW", "Stadion Miejski", "Piłsudskiego 64, Ostrów Wielkopolski", "355"),
  k("Avia Kamionki", "Kamionki", "AK2", "Stadion KS Avia", "Mieczewska 2, Kamionki", "3859"),
];

// V liga — wielkopolska (gr. I) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/5_Liga/wielkopolska_I/
export const WLKP_V_1: KlubDane[] = [
  k("Warta Międzychód", "Międzychód", "WM", "Stadion Miejski", "Sportowa 6, Międzychód", "3565"),
  k("Nasza Dyskobolia Grodzisk Wielkopolski", "Grodzisk Wielkopolski", "NDGW", "Stadion Miejski", "Sportowa 2, Grodzisk Wielkopolski", "7384"),
  k("Wełna Skoki", "Skoki", "WS", "Stadion KS Wełna", "Parkowa 10, Skoki", "3623"),
  k("KP Piła", "Piła", "KP", "Stadion Miejski", "Żeromskiego 90, Piła", "7271"),
  k("Lubuszanin Trzcianka", "Trzcianka", "LT", "Stadion OSiR", "Piotra Skargi 56, Trzcianka", "366"),
  k("Zamek Gołańcz", "Gołańcz", "ZG", "Kompleks Sportowo-Rekreacyjny", "Sportowa 11a, Gołańcz", "3726"),
  k("Sparta Oborniki", "Oborniki", "SO", "Obornickie Centrum Sportu", "Objezierska 2, Oborniki", "3566"),
  k("Tarnovia Tarnowo Podgórne", "Tarnowo Podgórne", "TTP", "Stadion GKS Tarnovia", "23 Października 34, Tarnowo Podgórne", "3570"),
  k("Kłos Gałowo", "Gałowo", "KG", "Boisko LKS Kłos", "Sportowa 3, Gałowo", "3606"),
  k("Sparta Złotów", "Złotów", "SZ", "Stadion Miejski", "Wioślarska 5, Złotów", "3624"),
  k("Obra Zbąszyń", "Zbąszyń", "OZ", "Stadion Miejski", "Senatorska, Zbąszyń", "3603"),
  k("Polonia Jastrowie", "Jastrowie", "PJ", "Stadion Miejski", "Wojska Polskiego 90, Jastrowie", "3625"),
  k("Korona Stróżewo", "Stróżewo", "KS", "Boisko KS Korona", "Stróżewo 39", "3632"),
  k("Sparta Szamotuły", "Szamotuły", "SS", "Centrum Sportu", "Sportowa 6, Szamotuły", "3598"),
  k("GKS Golęczewo", "Golęczewo", "GG", "GKS Golęczewo", "Dworcowa 59, Golęczewo", "3688"),
  k("Noteć Dziembowo", "Dziembowo", "ND", "Stadion LZS Noteć", "Sportowa 5, Dziembowo", "3720"),
];

// V liga — wielkopolska (gr. II) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/5_Liga/wielkopolska_II/
export const WLKP_V_2: KlubDane[] = [
  k("UKS Śrem", "Śrem", "UŚ", "Stadion Miejski", "Poznańska 15, Śrem", "7382"),
  k("Wiara Lecha Poznań", "Poznań", "WLP", "Młodzieżowy Ośrodek Sportu", "Gdańska 1, Poznań", "3699"),
  k("Stella Luboń", "Luboń", "SL", "Stella Luboń", "Szkolna 1, Luboń", "3614"),
  k("Polonia II Środa Wielkopolska", "Środa Wielkopolska", "PŚW", "Stadion CSiR - Stadion Średzki", "Sportowa 12, Środa Wielkopolska", "3704"),
  k("Wilki Wilczyn", "Wilczyn", "WW", "Stadion GKS Wilki", "700-lecia 14, Wilczyn", "3662"),
  k("Pompa Team Jarosławiec", "Jarosławiec", "PTJ", "Stadion Pompa Team", "Jarosławiec", "8966"),
  k("Unia II Swarzędz", "Swarzędz", "US", "Stadion Miejski", "Świętego Marcina 1, Swarzędz", "8765"),
  k("Warta II Poznań", "Poznań", "WP", "Stadion Warty Poznań", "Droga Dębińska 12, Poznań", "8003"),
  k("Kłos Zaniemyśl", "Zaniemyśl", "KZ", "Stadion Gminny", "Poznańska 28, Zaniemyśl", "3609"),
  k("Olimpia Koło", "Koło", "OK", "Stadion MOSiR", "Sportowa 12, Koło", "3587"),
  k("SKP Słupca", "Słupca", "SS", "Stadion Miejski", "Gajowa 4, Słupca", "3591"),
  k("1922 Lechia Kostrzyn", "Kostrzyn", "LK", "Stadion Miejski", "Sportowa 12, Kostrzyn", "3569"),
  k("Tulisia Tuliszków", "Jarosławiec", "TT", "Stadion Pompa Team", "Jarosławiec", "3666"),
  k("SKS 13 Poznań", "Poznań", "SP", "Zespół boisk Golęcin", "Warmińska 1, Poznań", "3710"),
  k("Polanin Strzałkowo", "Strzałkowo", "PS", "Stadion KP Polanin", "Aleja Prymasa Wyszyńskiego 48, Strzałkowo", "3667"),
  k("Polonus Kazimierz Biskupi", "Kazimierz Biskupi", "PKB", "Stadion 700-lecia", "Kościuszki 5, Kazimierz Biskupi", "3658"),
];

// V liga — wielkopolska (gr. III) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/5_Liga/wielkopolska_III/
export const WLKP_V_3: KlubDane[] = [
  k("Jarota Jarocin", "Jarocin", "JJ", "Stadion Miejski", "Sportowa 6, Jarocin", "399"),
  k("Orzeł Kawęczyn", "Kawęczyn", "OK", "Stadion GKS Orzeł", "Tokary Pierwsze 54, Kawęczyn", "3778"),
  k("Korona Piaski", "Piaski", "KP", "Stadion LKS Korona", "Dworcowa 23a, Piaski", "3765"),
  k("Centra Ostrów Wielkopolski", "Ostrów Wielkopolski", "COW", "Stadion KS Stal", "Janusza Kusocińskiego 1, Ostrów Wielkopolski", "3946"),
  k("LKS Jankowy", "Jankowy", "LJ", "Boisko LKS Jankowy", "Jankowy 73", "3804"),
  k("Krobianka Krobia", "Krobia", "KK", "Stadion Sportowy", "Sportowa 3, Krobia", "3644"),
  k("Rawia Rawicz", "Rawicz", "RR", "Stadion OSiR", "Spokojna 1, Rawicz", "3642"),
  k("Polonia 1912 II/Dąb Zaborowo", "Zaborowo", "PIZ", "Kompleks boisk sportowych Zaborowo", "Górowska 49, Leszno", "9369"),
  k("Zawisza Łęka Opatowska", "Łęka Opatowska", "ZŁO", "Boisko LKS Zawisza", "Szkolna 2, Łęka Opatowska", "3800"),
  k("KKS II Kalisz", "Kalisz", "KK2", "Stadion Miejski", "Wał Matejki 2, Kalisz", "7376"),
  k("Sokół Bralin", "Bralin", "SB", "Stadion LKS Sokół", "Namysłowska 9a, Bralin", "1482"),
  k("Polonia Kępno", "Kępno", "PK", "Stadion Miejski", "Sportowa 7, Kępno", "1478"),
  k("Tęcza/Osa Osieczna", "Osieczna", "TO", "Stadion Miejski w Osiecznej", "Gostyńska 25, Osieczna", "3758"),
  k("Orla Jutrosin", "Jutrosin", "OJ", "Stadion Miejski", "Sportowa 13, Jutrosin", "3648"),
  k("Dąbroczanka Pępowo", "Pępowo", "DP", "Stadion LKS Dąbroczanka", "Sportowa 1, Pępowo", "3580"),
  k("Korona Wilkowice", "Wilkowice", "KW", "Stadion piłkarski Korony Wilkowice", "Tylna 5, Wilkowice", "3898"),
];

// Klasa okręgowa — wielkopolska (gr. I) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_I/
export const WLKP_OKR_1: KlubDane[] = [
  k("Sokół Kościerzyn Wielki", "Kościerzyn Wielki", "SKW", "Ludowy Zespół Sportowy \"SOKÓŁ\" Kościerzyn Wielki", "Kościerzyn Wielki 16", "3713"),
  k("Noteć II Czarnków", "Czarnków", "NC", "Stadion MKS Noteć", "Nowa 8, Czarnków", "6984"),
  k("Orzeł Osiek nad Notecią", "Osiek nad Notecią", "OONN", "Stadion Olimpijski", "Sportowa 3A, Osiek nad Notecią", "3715"),
  k("Unia Wapno", "Wapno", "UW", "Gminny Stadion Sportowy", "Sportowa 1, Wapno", "3633"),
  k("Leśnik Margonin", "Margonin", "LM", "Stadion KS Leśnik", "Budzyńska 4, Margonin", "3568"),
  k("Pogoń Łobżenica", "Łobżenica", "PŁ", "Stadion Miejski im. A. Graja", "Raczkowskiego 2, Łobżenica", "3634"),
  k("Noteć Miasteczko Krajeńskie", "Miasteczko Krajeńskie", "NMK", "Boisko LZS Noteć", "Józefa Poniatowskiego 22B, Miasteczko Krajeńskie", "3722"),
  k("Sokół Szamocin", "Szamocin", "SS", "Stadion Miejski", "Parkowa 30, Szamocin", "3635"),
  k("Płomień Połajewo", "Połajewo", "PP", "Stadion Parc Des Princes Połajewo", "Parkowa 1, Połajewo", "3622"),
  k("Unia Ujście", "Ujście", "UU", "Boisko KS Unia", "Portowa, Ujście", "3730"),
  k("Noteć Rosko", "Rosko", "NR", "Boisko piłkarskie", "Podgórna 5, Rosko", "3727"),
  k("Iskra Szydłowo", "Szydłowo", "IS", "Boisko KS LZS Iskra", "Sportowa 1, Szydłowo", "3571"),
  k("KP II Piła", "Piła", "KP", "Boisko Sportowe", "Klonowa 1, Skórka", "9006"),
  k("Iskra Krajenka", "Krajenka", "IK", "Stadion Miejski", "Parkowa 1, Krajenka", "3637"),
  k("GLKS Wysoka", "Wysoka", "GW", "Boisko GLKS Wysoka", "Kościelna 4a, Wysoka", "3627"),
  k("Drawa Krzyż Wielkopolski", "Krzyż Wielkopolski", "DKW", "Boisko MKS Drawa", "Adama Mickiewicza, Krzyż Wielkopolski", "6805"),
];

// Klasa okręgowa — wielkopolska (gr. II) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_II/
export const WLKP_OKR_2: KlubDane[] = [
  k("Antares Zalasewo", "Zalasewo", "AZ", "Stadion Miejski", "Świętego Marcina 1, Swarzędz", "3867"),
  k("Concordia Murowana Goślina", "Murowana Goślina", "CMG", "Stadion Miejski", "Mściszewska 25, Murowana Goślina", "3698"),
  k("Lider Swarzędz", "Swarzędz", "LS", "Stadion Miejski", "Świętego Marcina 1, Swarzędz", "6807"),
  k("Polonia Poznań", "Poznań", "PP", "Stadion POSiR", "Harcerska 6, Poznań", "3619"),
  k("Suchary Suchy Las", "Suchy Las", "SSL", "Boisko UKS Złoci", "Żytnia, Złotkowo", "3621"),
  k("Clescevia Kleszczewo", "Kleszczewo", "CK", "Stadion Gminny", "Poznańska 2, Kleszczewo", "3858"),
  k("Warta Wartosław", "Wartosław", "WW", "Stadion LZS Warta", "Wartosław 91A", "3835"),
  k("Sokół Mieścisko", "Mieścisko", "SM", "Stadion Gminny", "Wągrowiecka 28, Mieścisko", "6830"),
  k("LKS Lipa", "Lipa", "LL", "Stadion LKS Lipa", "Osiedle Lipa Nowa 70, Lipa", "3856"),
  k("Złoci Złotkowo", "Złotkowo", "ZZ", "Boisko UKS Złoci", "Żytnia, Złotkowo", "3851"),
  k("AP Błękitni Owińska", "Owińska", "ABO", "Kompleks sportowy", "Poprzeczna 13A, Owińska", "7103"),
  k("Tarnovia II Tarnowo Podgórne", "Tarnowo Podgórne", "TTP", "Stadion GKS Tarnovia", "23 Października 34, Tarnowo Podgórne", "3691"),
  k("Koziołek Poznań", "Poznań", "KP", "Młodzieżowy Ośrodek Sportu", "Gdańska 1, Poznań", "8083"),
  k("Rzemieślnik Kwilcz", "Kwilcz", "RK", "Stadion GKS Rzemieślnik Kwilcz", "Gumna 15, Kwilcz", "3695"),
  k("Przemysław Poznań", "Poznań", "PP2", "Zespół boisk Golęcin", "Warmińska 1, Poznań", "3707"),
  k("LZS Otorowo", "Otorowo", "LO", "Boisko LZS Otorowo", "Piłkarska 2, Otorowo", "6835"),
];

// Klasa okręgowa — wielkopolska (gr. III) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_III/
export const WLKP_OKR_3: KlubDane[] = [
  k("Luboński KS", "Luboń", "LK", "Stadion Lubońskiego KS", "Rzeczna 2, Luboń", "6478"),
  k("Orkan Chorzemin", "Chorzemin", "OC", "Boisko MLKS Orkan", "Chorzemin 55", "3646"),
  k("Wielkopolska Komorniki", "Komorniki", "WK", "Stadion GOSiR", "Jeziorna 5, Komorniki", "3595"),
  k("Patria Buk", "Buk", "PB", "Stadion Patria Buk", "Sportowa 14, Buk", "3605"),
  k("KSGB Manieczki", "Manieczki", "KM", "Stadion KSGB Manieczki", "Szkolna 12, Manieczki", "3864"),
  k("Helios Czempiń", "Czempiń", "HC", "Stadion Miejski", "Kolejowa 41, Czempiń", "3746"),
  k("Canarinhos Skórzewo", "Skórzewo", "CS", "Boisko sportowe Skórzewo", "Szkolna 33, Skórzewo", "3846"),
  k("Orkan Konarzewo", "Konarzewo", "OK", "Stadion Orkan Konarzewo", "Poznańska 8, Konarzewo", "3596"),
  k("Dąb Kębłowo", "Kębłowo", "DK", "Stadion Dąb Kębłowo", "Rauera, Kębłowo", "3744"),
  k("KS 1920 Mosina", "Mosina", "KM2", "Stadion OSiR", "Konopnickiej 31, Mosina", "3575"),
  k("Lampart Poznań", "Poznań", "LP", "Zespół boisk Golęcin", "Warmińska 1, Poznań", "9677"),
  k("Promień Opalenica", "Opalenica", "PO", "Obiekty HOTEL REMES SPORT", "Parkowa 48, Opalenica", "3676"),
  k("Orzeł Granowo", "Granowo", "OG", "Boisko piłkarskie", "Sportowa 2, Granowo", "3671"),
  k("Spójnia Strykowo", "Strykowo", "SS", "Boisko Sportowe Spójnia Strykowo", "Bukowska 6, Strykowo", "3601"),
  k("NKS Niepruszewo", "Niepruszewo", "NN", "Stadion NKS", "Starowiejska 17, Niepruszewo", "3682"),
  k("Sokół Rakoniewice", "Rakoniewice", "SR", "Stadion KS \"Sokół\" w Rakoniewicach", "Stadion 1, Rakoniewice", "3602"),
];

// Klasa okręgowa — wielkopolska (gr. IV) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_IV/
export const WLKP_OKR_4: KlubDane[] = [
  k("Biały Orzeł Koźmin Wielkopolski", "Koźmin Wielkopolski", "BOKW", "Stadion KS Biały Orzeł", "Floriańska 21, Koźmin Wielkopolski", "1468"),
  k("Ruch Bojanowo", "Bojanowo", "RB", "Stadion Miejski", "Sportowa 3a, Bojanowo", "3757"),
  k("Rydzyniak Rydzyna", "Rydzyna", "RR", "Stadion sportowy", "plac Zamkowy, Rydzyna", "3647"),
  k("LUKS Stare Bojanowo", "Stare Bojanowo", "LSB", "Boisko piłkarskie", "Łąkowa 4, Stare Bojanowo", "3756"),
  k("PKS Racot", "Racot", "PR", "Stadion PKS Racot", "Ogrodowa 3, Racot", "3588"),
  k("LZS Stare Oborzyska", "Stare Oborzyska", "LSO", "Boisko przy Zespole Szkół", "Szkolna 1, Stare Oborzyska", "3653"),
  k("Pogoń Śmigiel", "Śmigiel", "PŚ", "Stadion KS Pogoń", "Marii Konopnickiej, Śmigiel", "3640"),
  k("MTS Pawłowice", "Pawłowice", "MP", "Stadion piłkarski", "Sportowa 1, Pawłowice", "7473"),
  k("Piast Belęcin", "Nowy Belęcin", "PB", "Boisko KS Piast", "Nowy Belęcin 30", "6822"),
  k("LZS Cielcza", "Cielcza", "LC", "Stadion LZS Cielcza", "Sportowa 1, Cielcza", "3938"),
  k("Błękitni Kąkolewo", "Kąkolewo", "BK", "Boisko KS Błękitni", "Sosnowa 1a, Kąkolewo", "3895"),
  k("Helios Bucz", "Bucz", "HB", "Stadion SKS Helios Bucz", "Boszkowska 33, Bucz", "3742"),
  k("Wisła Borek Wielkopolski", "Borek Wielkopolski", "WBW", "Stadion Miejski", "Sportowa 6, Borek Wielkopolski", "3645"),
  k("Brenewia Wijewo", "Wijewo", "BW", "Stadion GKS Brenewia", "Powstańców Wielkopolskich 19, Wijewo", "3751"),
  k("GKS Jaraczewo", "Jaraczewo", "GJ", "Stadion GKS Jaraczewo", "Kolejowa, Jaraczewo", "7648"),
  k("Zawisza Dolsk", "Dolsk", "ZD", "Stadion LKS Zawisza Dolsk", "Kościańska 9, Dolsk", "3708"),
];

// Klasa okręgowa — wielkopolska (gr. V) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_V/
export const WLKP_OKR_5: KlubDane[] = [
  k("Płomień Opatów", "Opatów", "PO", "Boisko piłkarskie Płomień Opatów", "Kępińska 10a, Opatów", "3907"),
  k("Victoria Ostrzeszów", "Ostrzeszów", "VO", "Stadion Miejski im. Janusza Kusocińskiego", "Kąpielowa 5, Ostrzeszów", "3582"),
  k("Stal Pleszew", "Pleszew", "SP", "Stadion Miejski", "Mickiewicza 6, Pleszew", "1469"),
  k("Odolanovia Odolanów", "Odolanów", "OO", "Stadion Miejski", "Franciszka Sójki, Odolanów", "1481"),
  k("Ogniwo Łąkociny", "Łąkociny", "OŁ", "Boisko LKS Ogniwo Łąkociny", "Sportowa 3, Łąkociny", "3940"),
  k("Las Kuczków", "Kuczków", "LK", "Las Kuczków", "Osiedlowa 5, Kuczków", "6980"),
  k("KP Słupia", "Słupia", "KS", "Boisko piłkarskie KP Słupia", "Leśna, Słupia pod Kępnem", "3802"),
  k("LZS Doruchów", "Doruchów", "LD", "Stadion LZS Doruchów", "Sportowa 5, Doruchów", "3799"),
  k("OKS 1926 Ostrów Wielkopolski", "Ostrów Wielkopolski", "OOW", "Boisko trawiaste OKS", "Świeligów 14", "3806"),
  k("Czarni Dobrzyca", "Dobrzyca", "CD", "Boisko sportowe", "Józefa Czarneckiego, Dobrzyca", "1477"),
  k("KS Rogaszyce", "Rogaszyce", "KR", "Boisko piłkarskie", "Rogaszyce 68", "3908"),
  k("Ostrovia 1909 II Ostrów Wielkopolski", "Ostrów Wielkopolski", "OOW2", "Stadion „Za parowozownią”", "Kilińskiego 11, Ostrów Wielkopolski", "6981"),
  k("Piast Czekanów", "Czekanów", "PC", "Boisko LKS Piast", "Strażacka 1, Czekanów", "1483"),
  k("Masovia Kraszewice", "Kraszewice", "MK", "Stadion LZS Masovia Kraszewice", "bn, Kraszewice", "3798"),
  k("Pelikan Grabów", "Grabów", "PG", "Boisko LZS Pelikan", "Przemysłowa 2, Grabów", "3797"),
  k("Huragan Szczury", "Szczury", "HS", "Boisko KS Huragan", "Szczury 38", "3941"),
];

// Klasa okręgowa — wielkopolska (gr. VI) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_okregowa/wielkopolska_VI/
export const WLKP_OKR_6: KlubDane[] = [
  k("CKS Zbiersk", "Zbiersk", "CZ", "Stadion CKS Zbiersk", "Zbiersk-Cukrownia 58A", "3817"),
  k("Tur Turek", "Turek", "TT", "Stadion Tura Turek", "Sportowa 3, Turek", "402"),
  k("KS Opatówek", "Opatówek", "KO", "Klub Sportowy Opatówek", "Ogrodowa 69, Opatówek", "1479"),
  k("Górnik II Konin", "Konin", "GK", "Stadion MOSiR", "Dmowskiego 4, Konin", "368"),
  k("Czarni Ostrowite", "Ostrowite", "CO", "Stadion Piłkarski", "Jeziorna 39, Ostrowite", "3788"),
  k("Teleszyna Przykona", "Przykona", "TP", "Boisko GKS Teleszyna", "Sportowa, Przykona", "3779"),
  k("Orzeł Grzegorzew", "Grzegorzew", "OG", "Stadion Gminny", "Leśna 26, Grzegorzew", "3768"),
  k("Błękitni Psary Polskie", "Psary Polskie", "BPP", "Boisko LKS Błękitni", "Psary Polskie 147", "8767"),
  k("Zjednoczeni Rychwał", "Rychwał", "ZR", "Stadion Miejski", "Sportowa 34, Rychwał", "3785"),
  k("GKS Sompolno", "Sompolno", "GS", "GKS Sompolno", "Kaliska 49, Sompolno", "3656"),
  k("Orły Zagórów", "Zagórów", "OZ", "ZKS Orły Zagórów", "Łąkowa 25, Zagórów", "8100"),
  k("Błękitni Mąkolno", "Mąkolno", "BM", "Boisko Błękitni Mąkolno", "Cmentarna 1, Mąkolno", "3655"),
  k("Zieloni Koźminek", "Koźminek", "ZK", "Stadion GOS Zieloni", "Nakwasińska 16, Koźminek", "1480"),
  k("Strażak Licheń Stary", "Licheń Stary", "SLS", "Boisko MLUKS Strażak", "Konińska 46, Licheń Stary", "3787"),
  k("Korona/Pogoń Stawiszyn", "Stawiszyn", "KS", "Boisko GLZS Korona - Pogoń", "Szosa Konińska 18, Stawiszyn", "3819"),
];

// Klasa A — wielkopolska (gr. I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_I/
export const WLKP_A_1: KlubDane[] = [
  k("Piast Skic", "Skic", "PS", "Boisko LZS Skic", "Skic, Złotów", "7975"),
  k("Włókniarz Okonek", "Okonek", "WO", "Stadion Miejski", "Stockelsdorf 1/53, Okonek", "3626"),
  k("Tarnovia Tarnówka", "Tarnówka", "TT", "Stadion Sportowy w Tarnówce", "Fabryczna, Tarnówka", "3719"),
  k("Naprzód Stara Wiśniewka", "Stara Wiśniewka", "NSW", "Kompleks Sportowo-Kulturalny im. Antoniego Kowalskiego", "Stara Wiśniewka 2a", "8451"),
  k("Błękitni Kuźnica Czarnkowska", "Czarnków", "BKC", "Boisko Błękitni Kuźnica Czarnkowska", "Sportowa, Czarnków", "3872"),
  k("Zryw Sypniewo", "Sypniewo", "ZS", "Boisko GLKS Zryw", "Ogrodowa 9, Sypniewo", "3712"),
  k("Sparta II Złotów", "Złotów", "SZ", "Stadion Miejski", "Wioślarska 5, Złotów", "9163"),
  k("Stella Białośliwie", "Białośliwie", "SB", "Stadion Piłkarski w Białośliwiu im. prof. Lecha Wałęsy", "Pojemność, Białośliwie", "3721"),
  k("Błyskawica Nieżychowo", "Nieżychowo", "BN", "Nieżychowo stadion", "Nieżychowo 75", "3723"),
  k("KS Leżenica", "Leżenica", "KL", "Boisko Leżenica", "Pojemność, Leżenica", "3735"),
  k("Łobzonka Wyrzysk", "Wyrzysk", "ŁW", "Stadion Miejski im. Leszka Paplińskiego", "Parkowa 11, Wyrzysk", "3716"),
  k("Zjednoczeni Kaczory", "Kaczory", "ZK", "Stadion w Kaczorach", "Pilska 4, Kaczory", "3717"),
  k("Iskra Bądecz", "Bądecz", "IB", "Stadion Iskra Bądecz", "Bądecz 19", "3725"),
  k("Iskra Czernice", "Czernice", "IC", "Boisko Iskra Czernice", "Czernice, Zakrzewo", "7476"),
];

// Klasa A — wielkopolska (gr. II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_II/
export const WLKP_A_2: KlubDane[] = [
  k("Sparta II Oborniki", "Oborniki", "SO", "Obornickie Centrum Sportu", "Objezierska 2, Oborniki", "9170"),
  k("Nielba II Wągrowiec", "Wągrowiec", "NW", "Stadion Miejski im. Stanisława Bąka", "Kościuszki 59, Wągrowiec", "6477"),
  k("Fortuna Wieleń", "Wieleń", "FW", "Boisko piłkarskie", "Pilska 3, Wieleń", "3733"),
  k("Kamile Dobrojewo", "Dobrojewo", "KD", "Stadion Nałęcz Ostroróg", "Pniewska 58, Ostroróg", "9511"),
  k("Kłos II Budzyń", "Budzyń", "KB", "Stadion BKS Kłos", "Piłsudskiego 40, Budzyń", "8078"),
  k("Golnica Ryczywół", "Ryczywół", "GR", "Stadion KS Golnica", "Szkolna 2, Ryczywół", "6985"),
  k("Orkan Objezierze", "Objezierze", "OO", "Stadion Orkan Objezierze", "Objezierze 48", "3687"),
  k("Nałęcz Ostroróg", "Ostroróg", "NO", "Stadion Nałęcz Ostroróg", "Pniewska 58, Ostroróg", "3839"),
  k("Iskra Wyszyny", "Wyszyny", "IW", "Boisko Wyszyny", "Czarnkowska 10, Wyszyny", "3739"),
  k("Gryf Zofiowo", "Zofiowo", "GZ", "Boisko Gryfu Zofiowo", "Zofiowo 53", "3736"),
  k("KS Rogoźno", "Rogoźno", "KR", "Stadion Miejski im. Bernarda Nowaka w Rogoźnie", "Wielka Poznańska 128, Rogoźno", "9166"),
  k("Radwan Lubasz", "Wieleń", "RL", "Boisko sportowe", "Czarnkowska 1, Wieleń", "3729"),
  k("Orzeł Pęckowo", "Pęckowo", "OP", "Boisko", "Wybudowanie 1, Pęckowo", "3636"),
  k("Orzeł Słopanowo", "Słopanowo", "OS", "Stadion KS Orzeł Słopanowo", "Słopanowo 36A", "3853"),
];

// Klasa A — wielkopolska (gr. III) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_III/
export const WLKP_A_3: KlubDane[] = [
  k("Las Puszczykowo", "Puszczykowo", "LP", "Stadion MOSiR", "Kościelna, Puszczykowo", "3617"),
  k("Patria II Buk", "Buk", "PB", "Stadion Patria Buk", "Sportowa 14, Buk", "3828"),
  k("Rokita Rokietnica", "Rokietnica", "RR", "Centrum Sportowe Rokietnica", "Szamotulska, Rokietnica", "3692"),
  k("Sokół Pniewy", "Pniewy", "SP", "Stadion Miejski", "Konińska 9, Pniewy", "3579"),
  k("Orły Komorniki", "Komorniki", "OK", "Stadion GOSiR", "Poznańska 2, Szreniawa", "8770"),
  k("Old Boys Sady/Pluton Przeźmierowo", "Przeźmierowo", "OBSP", "Boisko Sady", "Poprzeczna 3, Sady", "8769"),
  k("Lotnik-1997 Poznań", "Poznań", "LP2", "Boisko OSIR", "Gluszyna 232", "3862"),
  k("KS Kąsinowo", "Kąsinowo", "KK", "Boisko KS Kąsinowo", "Kąsinowo", "3848"),
  k("Huragan Podrzewie", "Podrzewie", "HP", "Boisko Sportowe w Podrzewiu", "Sportowa, Podrzewie", "8080"),
  k("Okoń Skrzynki", "Skrzynki", "OS", "Stadion Skrzynki", "Wodna 1, Skrzynki", "9676"),
  k("LKS Baborówko", "Baborówko", "LB", "Boisko sportowe", "Szkolna 10, Baborówko", "6834"),
  k("Poznań FC", "Poznań", "PF", "Vemat Arena", "Wandy Modlibowskiej, Poznań", "3709"),
  k("Czarni Kaźmierz", "Kaźmierz", "CK", "Boisko Czarni Kaźmierz", "Gimnazjalna, Kaźmierz", "3684"),
  k("GKS Dopiewo", "Dopiewo", "GD", "Stadion Gminny", "Polna 1a, Dopiewo", "387"),
];

// Klasa A — wielkopolska (gr. IV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_IV/
export const WLKP_A_4: KlubDane[] = [
  k("GES Poznań", "Poznań", "GP", "Młodzieżowy Ośrodek Sportu", "Gdańska 1, Poznań", "9084"),
  k("Kotwica II Kórnik", "Kórnik", "KK", "Stadion OSiR", "Leśna 6, Kórnik", "8471"),
  k("TPS Winogrady", "Winogrady", "TW", "Stadion TPS Winogrady", "oś. Wichrowe Wzgórze 106, Poznań", "3616"),
  k("Victoria II Września", "Września", "VW", "Stadion Miejski", "Kosynierów 1, Września", "6801"),
  k("Polonia III Środa Wielkopolska", "Środa Wielkopolska", "PŚW", "Stadion CSiR - Stadion Średzki", "Sportowa 12, Środa Wielkopolska", "7480"),
  k("Piast Łubowo", "Łubowo", "PŁ", "Stadion GKS Piast", "Łubowo 92c", "6986"),
  k("Płomień Nekla", "Nekla", "PN", "Stadion miejski Nekla", "Sportowa 2, Nekla", "3663"),
  k("Mieszko II Gniezno", "Gniezno", "MG", "KS Mieszko Gniezno", "Strumykowa 8, Gniezno", "7970"),
  k("Fara Pelikan Żydowo", "Żydowo", "FPŻ", "Boisko Fara Pelikan Żydowo", "Adama Mickiewicza 15, Żydowo", "3861"),
  k("Kosynier Sokołowo", "Sokołowo", "KS", "Boisko KS Kosynier", "Sportowa 2, Sokołowo", "8474"),
  k("Meblorz II Swarzędz", "Swarzędz", "MS", "Stadion Miejski", "Świętego Marcina 1, Swarzędz", "8766"),
  k("WKS Owieczki", "Owieczki", "WO", "Boisko WKS Owieczki", "Owieczki", "7716"),
  k("Zjednoczeni Trzemeszno", "Trzemeszno", "ZT", "Stadion Miejski", "Sportowa 19, Trzemeszno", "3576"),
  k("Pogoń Książ Wielkopolski", "Książ Wielkopolski", "PKW", "Boisko Pogoń Książ Wielkopolski", "Strzelecka 16, Książ Wielkopolski", "3705"),
];

// Klasa A — wielkopolska (gr. V) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_V/
export const WLKP_A_5: KlubDane[] = [
  k("Grom Wolsztyn", "Wolsztyn", "GW", "Stadion MOSiR", "Bohaterów Bielnika 30, Wolsztyn", "3589"),
  k("Wicher Strzyżewo", "Strzyżewo", "WS", "ATE Wicher Strzyżewo", "Strzyżewo 46A", "3673"),
  k("Huragan Michorzewo", "Michorzewo", "HM", "Stadion LZS Huragan Michorzewo", "Szkolna 2, Michorzewo", "3833"),
  k("Znicz Obra", "Obra", "ZO", "Stadion LKS Znicz Obra", "Wolsztyńska 13A, Obra", "3745"),
  k("Gwiazda Siedlec", "Siedlec", "GS", "Stadion LZS Gwiazda Siedlec", "Leśna 20, Siedlec", "3753"),
  k("OSiR Lwówek", "Lwówek", "OL", "Stadion Miejski we Lwówku", "Parkowa 2, Lwówek", "8768"),
  k("SSG Kamieniec", "Kamieniec", "SK", "Stadion Sportowy w Kamieńcu im. J. Kopaczewskiegoo", "Grodziska 9, Kamieniec", "3680"),
  k("Płomień Przyprostynia", "Przyprostynia", "PP", "Boisko KS Płomień", "Prandoty 138, Przyprostynia", "3577"),
  k("Tęcza Tuchorza", "Tuchorza", "TT", "Stadion Tęcza Tuchorza", "Sportowa, Tuchorza", "3889"),
  k("Huragan Łomnica", "Łomnica", "HŁ", "Stadion LZS Huragan Łomnica", "Wrzosowa 4, Łomnica", "3674"),
  k("Ogrol Sielinko", "Sielinko", "OS", "Stadion Ogrol Sielinko", "Klonowa 6, Sielinko", "3823"),
  k("Błyskawica Jaromierz", "Jaromierz", "BJ", "Boisko Jaromierz Błyskawica", "Jaromierz 1", "3888"),
  k("Sokół-Orkan Chobienice", "Chobienice", "SOC", "Stadion w Chobienicach", "Pojemność, Chobienice", "3892"),
  k("Błędno Nądnia", "Nądnia", "BN", "Teren Boiska Sportowego LZS \"Błędno\" Nądnia", "Boiskowa 1, Nądnia", "3826"),
];

// Klasa A — wielkopolska (gr. VI) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_VI/
export const WLKP_A_6: KlubDane[] = [
  k("Kania II Gostyń", "Gostyń", "KG", "Stadion OSiR", "Sportowa 1, Gostyń", "8774"),
  k("Obra II Kościan", "Kościan", "OK", "Stadion Miejski im. dr. Henryka Tomkiewicza", "Wojciecha Maya 26, Kościan", "8422"),
  k("Promień Krzywiń", "Krzywiń", "PK", "Boisko piłkarskie", "Strażacka 2, Krzywiń", "3743"),
  k("Sokół Kaszczor", "Kaszczor", "SK", "Boisko Sportowe", "Sportowa 2, Kaszczor", "3649"),
  k("Korona Czernina", "Czernina", "KC", "Boisko sportowe Czernina", "bn, Czernina", "9587"),
  k("Zjednoczeni Pudliszki", "Pudliszki", "ZP", "Stadion LKS Pudliszki", "Fabryczna 54, Pudliszki", "3652"),
  k("Sokół Chwałkowo", "Chwałkowo", "SC", "Stadion Sokół Chwałkowo", "Chwałkowo 71", "3755"),
  k("KS Spławie", "Spławie", "KS", "Stadion KS Spławie", "Spławie 38", "8108"),
  k("Grom Czacz", "Czacz", "GC", "E'stadio Grom Czacz", "gen. Augusta E. Fieldorfa 1, Czacz", "3747"),
  k("Sarnowianka Sarnowa", "Sarnowa", "SS", "Stadion Leśny", "Gajowa 6, Sarnowa", "3754"),
  k("Rywal Kurza Góra", "Kurza Góra", "RKG", "Boisko Rywal Kurza Góra", "Leśna 29A, Kurza Góra", "3741"),
  k("GKS Krzemieniewo", "Krzemieniewo", "GK", "Stadion Wiejski Garzyn", "Leszczyńska 1, Garzyn", "3761"),
  k("Iskra Długie Stare", "Długie Stare", "IDS", "Boisko Sportowe Długie Stare", "Krótka 8, Długie Stare", "3896"),
  k("Sporting Przemęt", "Przemęt", "SP", "Boisko Sporting Przemęt", "Jagiellońska 8, Przemęt", "8773"),
];

// Klasa A — wielkopolska (gr. VII) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_VII/
export const WLKP_A_7: KlubDane[] = [
  k("Orzeł II Kawęczyn", "Kawęczyn", "OK", "Stadion GKS Orzeł", "Tokary Pierwsze 54, Kawęczyn", "9015"),
  k("Orlik Miłosław", "Miłosław", "OM", "Stadion Miejski", "Bugaj 7, Miłosław", "3786"),
  k("Kasztelania Brudzew", "Brudzew", "KB", "Stadion Piłkarski Klubu Kasztelania Brudzew", "Piaski, Brudzew", "3654"),
  k("Polonia II Golina", "Golina", "PG", "Stadion Miejski", "Kusocińskiego, Golina", "9135"),
  k("Piast Grodziec", "Grodziec", "PG2", "Boisko GKS Piast Grodziec", "Pojemność, Grodziec", "6817"),
  k("Błękitni Helenów", "Helenów", "BH", "Stadion Błękitni Helenów", "Helenów Drugi 28", "8478"),
  k("Górnik Kłodawa", "Kłodawa", "GK", "Stadion Miejski im. Zbigniewa Niewiarowskiego", "Sportowa 2, Kłodawa", "3668"),
  k("Baszta Przedecz", "Przedecz", "BP", "Boisko Baszty Przedecz", "Zamkowa 5, Przedecz", "3770"),
  k("Warta Kramsk", "Kramsk", "WK", "Stadion Miejski w Kramsku", "Konińska, Kramsk", "3661"),
  k("GKS Osiek Wielki", "Osiek Wielki", "GOW", "Boisko GKS Osiek Wielki", "Osiedle Leśne 1, Osiek Wielki", "3772"),
  k("Czarni Brzeźno", "Brzeźno", "CB", "Stadion White Power Brzeźno w Brzeźnie", "Główna 70A, Brzeźno", "3774"),
  k("Nałęcz Babiak", "Babiak", "NB", "Gminny Stadion w Babiaku", "Poznańska 22, Babiak", "3776"),
  k("Grom Malanów", "Malanów", "GM", "Boisko piłkarskie OSiR w Malanowie", "Parkowa 29, Malanów", "3773"),
  k("Warta Pyzdry", "Pyzdry", "WP", "Boisko Warta Pyzdry", "Farna, Pyzdry", "3790"),
];

// Klasa A — wielkopolska (gr. VIII) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_VIII/
export const WLKP_A_8: KlubDane[] = [
  k("Raszkowianka Raszków", "Raszków", "RR", "Ludowy Klub Sportowy Raszkowianka Raszków", "ul. Jarocińska 19, Raszków", "3818"),
  k("Iskra Sieroszewice", "Sieroszewice", "IS", "Stadion Gminny Sieroszewice", "Ogrodowa 6, Sieroszewice", "3812"),
  k("Victoria Skarszew", "Skarszew", "VS", "Stadion KS Victoria", "Skarszew", "3814"),
  k("Calisia Kalisz", "Kalisz", "CK", "Stadion OSRiR", "Wały Jagiellońskie 13, Kalisz", "397"),
  k("Sokół Chwaliszew", "Chwaliszew", "SC", "Boisko Sportowe", "Zdunowska, Chwaliszew", "3933"),
  k("Gladiatorzy Pieruszyce", "Pieruszyce", "GP", "Gladiatorzy", "Pieruszyce 44, Pieruszyce", "6809"),
  k("Prosna Kalisz", "Kalisz", "PK", "Stadion Miejski", "ul. Łódzka 29, Kalisz", "3807"),
  k("Stal II Pleszew", "Pleszew", "SP", "Stadion Miejski", "Mickiewicza 6, Pleszew", "7965"),
  k("Czarni Wierzbno", "Wierzbno", "CW", "Czarni Wierzbno", "Strażacka 1, Wierzbno", "3914"),
  k("Piast Kobylin", "Kobylin", "PK2", "Stadion Miejski", "Strzelecka 10, Kobylin", "367"),
  k("Dąbroczanka II Pępowo", "Pępowo", "DP", "Stadion LKS Dąbroczanka", "Sportowa 1, Pępowo", "7206"),
  k("GKS Żerków", "Żerków", "GŻ", "Stadion Miejski", "Adama Mickiewicza, Żerków", "3810"),
  k("Sokoły Droszew", "Droszew", "SD", "Boisko w Droszewie", "Droszew 9", "3918"),
  k("Błękitni Chruszczyny", "Chruszczyny", "BC", "Boisko piłkarskie", "Chruszczyny 46", "6475"),
];

// Klasa A — wielkopolska (gr. IX) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_A/wielkopolska_IX/
export const WLKP_A_9: KlubDane[] = [
  k("Sokół Świba", "Świba", "SŚ", "Boisko sportowe Świba", "Świba 54", "3795"),
  k("Dąb Dębnica", "Dębnica", "DD", "Boisko Piłkarskie Dąb Dębnica", "Ostrowska 9, Dębnica", "7711"),
  k("LZS Trzcinica", "Trzcinica", "LT", "Stadion Sportowy", "Jana Pawła II 92, Trzcinica", "1476"),
  k("LZS Godziesze", "Godziesze", "LG", "LZS Godziesze", "Cmentarna 5, Godziesze", "3915"),
  k("Tarchalanka Tarchały Wielkie", "Tarchały Wielkie", "TTW", "Boisko sportowe w Tarchałach Wielkich", "Leśna, Tarchały Wielkie", "3816"),
  k("Pogoń Trębaczów", "Trębaczów", "PT", "Boisko Pogoń Trębaczów", "Osiedle Kolonia Trębaczów 126, Trębaczów", "1473"),
  k("LZS Mikorzyn", "Mikorzyn", "LM", "Boisko w Mikorzynie", "Mikorzyn 65", "3903"),
  k("LZS Czajków", "Czajków", "LC", "Stadion Sportowy w Czajkowie", "Czajków 56", "3801"),
  k("Olimpia Brzeziny", "Brzeziny", "OB", "Boisko sportowe w Brzezinach", "Gimnazjalna 1, Brzeziny", "3808"),
  k("Zefka Kobyla Góra", "Kobyla Góra", "ZKG", "Stadion KLKS Zefka", "Powstańców Wielkopolskich 12, Kobyla Góra", "3794"),
  k("Orzeł Mroczeń", "Mroczeń", "OM", "Stadion Miejski", "Agrestowa 146, Mroczeń", "3581"),
  k("Victoria Laski", "Laski", "VL", "Boisko LZS Victoria", "Parkowa 7, Laski", "3803"),
  k("Lilia Mikstat", "Mikstat", "LM2", "Stadion miejski", "Brzozowa 8, Mikstat", "3913"),
  k("Bonikowia Boników", "Boników", "BB", "Boisko piłkarskie KS Bonikowia Boników", "Odolanowska 35, Boników", "8101"),
];

// Klasa B — wielkopolska (gr. I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_I/
export const WLKP_B_1: KlubDane[] = [
  k("Jedność Zakrzewo", "Zakrzewo", "JZ", "Stadion piłkarski Zakrzewo", "Złotowska 12, Zakrzewo", "3718"),
  k("Legion Krępsko", "Krępsko", "LK", "Boisko Legion Krępsko", "Krępsko 69", "3878"),
  k("Piast Głubczyn", "Głubczyn", "PG", "Boisko - Głubczyn", "bn, Głubczyn", "3877"),
  k("Iskra II Krajenka", "Krajenka", "IK", "Stadion Miejski", "Parkowa 1, Krajenka", "3637"),
  k("GTS Lipka", "Lipka", "GL", "Boisko GTS Lipka", "Szkolna, Lipka", "3886"),
  k("KP III Piła", "Piła", "KP", "Boisko Sportowe", "Klonowa 1, Skórka", "7271"),
  k("LZS Górzna", "Górzna", "LG", "Stadion Sportowy LZS Górzna", "Górzna 7", "9505"),
  k("Korona Dębno", "Dębno", "KD", "Boisko Narodowe w Dębnie", "Dębno 1", "3885"),
  k("Krajna Sławianowo", "Sławianowo", "KS", "Boisko Krajna Sławianowo", "Sławianowo 1", "3724"),
  k("Krajan Podróżna", "Podróżna", "KP2", "Boisko piłkarskie KS Krajan Podróżna", "Sportowa bn, Podróżna", "3884"),
  k("Tarnovia II Tarnówka", "Tarnówka", "TT", "Stadion Sportowy w Tarnówce", "Fabryczna, Tarnówka", "9162"),
  k("Huragan Jastrowie", "Jastrowie", "HJ", "Stadion Miejski", "Wojska Polskiego 90, Jastrowie", "9164"),
  k("Orzeł Stawnica", "Stawnica", "OS", "LZS \"ORZEŁ\" Stawnica", "Stawnica 26", "9506"),
  k("Piast Zalesie", "Zalesie", "PZ", "Boisko w Zalesiu", "Zalesie 1a", "9504"),
];

// Klasa B — wielkopolska (gr. II) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_II/
export const WLKP_B_2: KlubDane[] = [
  k("Błyskawica Bronisławki", "Bronisławki", "BB", "Boisko Błyskawica Bronisławki", "Bronisławki -  Ujście 1", "3875"),
  k("Huragan Gościejewo", "Gościejewo", "HG", "Stadion Sportowy w Gościejewie", "Gościejewo 80B", "9633"),
  k("Wenus Jędrzejewo", "Jędrzejewo", "WJ", "LZS Wenus Jędrzejewo", "Jędrzejewo 1", "3732"),
  k("Noteć II Dziembowo", "Dziembowo", "ND", "Boisko Klubu Noteć Dziembowo", "Sportowa 5, Dziembowo", "6826"),
  k("Sokół Damasławek", "Damasławek", "SD", "Stadion Gminny Damasławek", "bn, Damasławek", "3629"),
  k("Huragan Młynkowo", "Młynkowo", "HM", "Boisko Huragan Młynkowo", "Młynkowo 1", "3731"),
  k("Sokół Gębice", "Gębice", "SG", "Boisko Sportowe w Gębicach", "Szkolna 13, Gębice", "3874"),
  k("Orzeł II Osiek nad Notecią", "Osiek nad Notecią", "OONN", "Stadion Olimpijski", "Sportowa 3A, Osiek nad Notecią", "9509"),
  k("ZKS Zelgniewo", "Zelgniewo", "ZZ", "Boisko sportowe", "Wspólna 63, Zelgniewo", "3881"),
  k("Orkan Śmiłowo", "Śmiłowo", "OŚ", "Boisko LZS Orkan", "Osiedle Sportowe 1, Śmiłowo", "3714"),
  k("Leśnik II Margonin", "Margonin", "LM", "Stadion KS Leśnik", "Budzyńska 4, Margonin", "7974"),
  k("Leśni Zawada", "Zawada", "LZ", "Boisko sportowe Leśni Zawada", "Pojemność, Zawada", "3871"),
];

// Klasa B — wielkopolska (gr. III) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_III/
export const WLKP_B_3: KlubDane[] = [
  k("Noteć II Rosko", "Rosko", "NR", "Boisko piłkarskie", "Podgórna 5, Rosko", "7378"),
  k("LKS Piotrowo", "Piotrowo", "LP", "Boisko w Piotrowie", "Piotrowo 64", "7971"),
  k("AS Wronki", "Wronki", "AW", "boisko AS Wronki", "Wróblewo 33a", "9245"),
  k("Warta Sieraków", "Sieraków", "WS", "Stadion Miejski", "Dworcowa 19, Sieraków", "3604"),
  k("Śródmieście Wronki", "Wronki", "ŚW", "Borek Arena", "Prasłowiańska, Wronki", "9009"),
  k("Victoria Miały", "Miały", "VM", "Boisko KS \"VICTORIA\" Miały", "Osiedle Letnie, Miały", "6828"),
  k("Górka Wronki", "Wronki", "GW", "Stadion Piłkarski", "Leśna 15a, Wronki", "9008"),
  k("Płomień Chrzypsko Wielkie", "Chrzypsko Wielkie", "PCW", "Boisko sportowe Chrzypsko Wielkie", "Sportowa 3A, Chrzypsko Wielkie", "7381"),
  k("Orzeł Gulcz", "Gulcz", "OG", "Boisko Orzeł Gulcz", "Czarnkowska 1, Gulcz", "6829"),
  k("Orzeł II Pęckowo", "Pęckowo", "OP", "Boisko", "Wybudowanie 1, Pęckowo", "7379"),
  k("Grom Binino", "Binino", "GB", "Boisko Sportowe Gromu Binino", "Binino 115", "6989"),
  k("Sokół Drawsko", "Drawsko", "SD", "Boisko Akademii Piłkarskiej Drawsko", "Szkolna 13, Drawsko", "3737"),
  k("Tarzani Wrzeszczyna", "Wrzeszczyna", "TW", "Boisko piłkarskie", "Pilska 3, Wieleń", "3869"),
  k("Byki Obrowo", "Obrowo", "BO", "Stadion KS Byki Oborowo", "Pojemność, Obrowo", "3694"),
];

// Klasa B — wielkopolska (gr. IV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_IV/
export const WLKP_B_4: KlubDane[] = [
  k("Odlew Poznań", "Strykowo", "OP", "Boisko Sportowe Spójnia Strykowo", "Bukowska 6, Strykowo", "3849"),
  k("Sam Jastrzębsko Stare", "Jastrzębsko Stare", "SJS", "Stadion SAM Jastrzębsko Stare", "Sportowa, Jastrzębsko Stare", "3830"),
  k("KS Sękowo", "Sękowo", "KS", "Boisko Sportowe KS Sękowo", "Lipowa 23, Sękowo", "3832"),
  k("Obra II Zbąszyń", "Zbąszyń", "OZ", "Stadion Miejski", "Senatorska, Zbąszyń", "3603"),
  k("Dąb Bolewice", "Bolewice", "DB", "Stadion Sportowy w Bolewicach", "Sportowa 1A, Bolewice", "3683"),
  k("KS Gaj Wielki", "Gaj Wielki", "KGW", "Boisko Sportowe Bytyń", "Jeziorna 35, Bytyń", "3689"),
  k("Borusja Boruja Kościelna", "Boruja Kościelna", "BBK", "Boisko Borusja Boruja Kościelna", "Szkolna 21, Boruja Kościelna", "3824"),
  k("Sokół Duszniki", "Duszniki", "SD", "Stadion Sokół Duszniki", "Sportowa 2, Duszniki", "3594"),
  k("Sparta Brody", "Brody", "SB", "Boisko piłkarskie Sparty Brody", "Pojemność, Brody", "3844"),
  k("Orzeł Łowyń", "Łowyń", "OŁ", "Boisko KS Orzeł", "Sportowa, Łowyń", "3837"),
  k("Sokół II Pniewy", "Pniewy", "SP", "Stadion Miejski", "Konińska 9, Pniewy", "3579"),
  k("LZS Wąsowo", "Wąsowo", "LW", "Boisko LZS Wąsowo", "Kościelna, Wąsowo", "3829"),
  k("Korona Bukowiec", "Bukowiec", "KB", "Stadion Korona Bukowiec", "Nowotomyska 12, Bukowiec", "3678"),
  k("Grom Zębowo", "Zębowo", "GZ", "Stadion pilkarski Zębowo", "Parkowa, Zębowo", "3842"),
];

// Klasa B — wielkopolska (gr. V) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_V/
export const WLKP_B_5: KlubDane[] = [
  k("Poznańska 13 II Poznań", "Poznań", "PP", "Zespół boisk Golęcin", "Warmińska 1, Poznań"),
  k("Skorpion Rożnowo", "Rożnowo", "SR", "Stadion Rożnovii Rożnowo", "Dworcowa 42, Różnowo", "9514"),
  k("Talenty Poznań", "Poznań", "TP", "Zespół boisk Golęcin", "Warmińska 1, Poznań", "9168"),
  k("Warta Obrzycko", "Obrzycko", "WO", "MKS Warta Obrzycko", "Szamotulska 8, Obrzycko", "3690"),
  k("Olympique Poznań", "Poznań", "OP", "Zespół boisk Golęcin", "Warmińska 1, Poznań", "9513"),
  k("Poznań FC II", "Poznań", "PF", "Vemat Arena", "Wandy Modlibowskiej, Poznań", "9583"),
  k("Korona Zakrzewo", "Zakrzewo", "KZ", "Boisko piłkarskie Korona Zakrzewo", "Długa 68, Zakrzewo", "8414"),
  k("Rokita II Rokietnica", "Rokietnica", "RR", "Centrum Sportowe Rokietnica", "Szamotulska, Rokietnica", "3692"),
  k("Sparta Kluczewo", "Kluczewo", "SK", "Boisko Sparta Kluczewo", "Kluczewo 6", "9010"),
  k("TPS II Winogrady Poznań", "Poznań", "TWP", "Stadion TPS Winogrady", "oś. Wichrowe Wzgórze 106, Poznań", "7488"),
  k("Grom Gąsawy", "Gąsawy", "GG", "Boisko piłkarskie Gąsawy", "Gąsawska 60, Gąsawy", "9580"),
  k("LKS II Baborówko", "Baborówko", "LB", "Boisko sportowe", "Szkolna 10, Baborówko", "6834"),
];

// Klasa B — wielkopolska (gr. VI) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_VI/
export const WLKP_B_6: KlubDane[] = [
  k("Maratończyk Brzeźno", "Brzeźno", "MB", "Boisko Brzeźno, Maratończyk Brzeźno", "Długa, Brzeźno", "3703"),
  k("LKS Kicin", "Kicin", "LK", "Kompleks sportowy", "Poprzeczna 13A, Owińska", "3706"),
  k("KS Uchorowo", "Uchorowo", "KU", "Boisko Sportowe KS Uchorowo", "Uchorowo 25", "6832"),
  k("Karamba Czerwonak", "Czerwonak", "KC", "Kompleks sportowo-rekreacyjny w Czerwonaku", "Leśna 42, Czerwonak", "9522"),
  k("Huragan II Pobiedziska", "Pobiedziska", "HP", "Stadion Miejski", "Kiszkowska 7, Pobiedziska", "7972"),
  k("Lechita Kłecko", "Kłecko", "LK2", "Stadion Miejski", "Paderewskiego 26, Kłecko", "3620"),
  k("KS Fałkowo", "Fałkowo", "KF", "Boisko FAS KS", "Fałkowo 136a", "7973"),
  k("Jurand Koziegłowy", "Koziegłowy", "JK", "Kompleks sportowy", "Poprzeczna 13A, Owińska", "3857"),
  k("Wełna II Skoki", "Skoki", "WS", "Stadion KS Wełna", "Parkowa 10, Skoki", "8762"),
  k("Wiara Lecha II/AZS UAM Poznań", "Poznań", "WLIU", "Stadion Sportowy UAM", "Zagajnikowa 9, Poznań", "9968"),
  k("GKS Gułtowy", "Gułtowy", "GG", "Boisko Sportowe", "Kasztanowa 17, Gułtowy", "3868"),
  k("KS Łopuchowo", "Łopuchowo", "KŁ", "Boisko KS Łopuchowo", "Łopuchowo", "3615"),
  k("Wełnianka Kiszkowo", "Kiszkowo", "WK", "Stadion Wełnianki Kiszkowo", "Szkolna 25, Kiszkowo", "3863"),
  k("Czarni Czerniejewo", "Czerniejewo", "CC", "Stadion Miejski", "Gen. Józefa Lipskiego 9, Czerniejewo", "3702"),
];

// Klasa B — wielkopolska (gr. VII) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_VII/
export const WLKP_B_7: KlubDane[] = [
  k("Pompa Team II Jarosławiec", "Jarosławiec", "PTJ", "Stadion Pompa Team", "Jarosławiec", "9126"),
  k("Sueños Dorados Kórnik", "Kórnik", "SDK", "Boisko SP Szczodrzykowo", "Ogrodowa 21, Szczodrzykowo", "9971"),
  k("Las II Puszczykowo", "Puszczykowo", "LP", "Stadion MOSiR", "Kościelna, Puszczykowo", "9970"),
  k("Avia II Kamionki", "Kamionki", "AK", "Stadion KS Avia", "Mieczewska 2, Kamionki", "3825"),
  k("AP Grom Plewiska", "Plewiska", "AGP", "Stadion GOSiR", "Szkolna 132, Plewiska", "9219"),
  k("Wielkopolska II Komorniki", "Komorniki", "WK", "Stadion GOSiR", "Poznańska 2, Szreniawa", "9969"),
  k("Tornado Trzebaw", "Trzebaw", "TT", "Boisko Tornado Trzebaw", "Mosińska 1A, Trzebaw", "9127"),
  k("Stella II Luboń", "Luboń", "SL", "Stella Luboń", "Szkolna 1, Luboń", "8087"),
  k("Lipno II Stęszew", "Stęszew", "LS", "Stadion Miejski", "Trzebawska 15, Stęszew", "7485"),
  k("Orły Plewiska", "Plewiska", "OP", "Stadion GOSiR", "Szkolna 132, Plewiska", "3843"),
  k("Future Puszczykowo", "Puszczykowo", "FP", "Stadion MOSiR", "Kościelna, Puszczykowo", "9972"),
  k("LZS Wronczyn", "Wronczyn", "LW", "Boisko LZS Wronczyn", "Główna 58, Wronczyn", "3670"),
];

// Klasa B — wielkopolska (gr. VIII) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_VIII/
export const WLKP_B_8: KlubDane[] = [
  k("Sokół Włoszakowice", "Włoszakowice", "SW", "Stadion TG Sokół", "Karola Kurpińskiego 29, Włoszakowice", "3750"),
  k("Dąb Boguszyn", "Boguszyn", "DB", "Boisko Sportowe Dąb Boguszyn", "Boguszyn 45", "3740"),
  k("Orzeł Rostarzewo", "Rostarzewo", "OR", "Stadion MKS Orzeł Rostarzewo", "Polna 15, Rostarzewo", "3821"),
  k("Rywal-Klon Mochy", "Mochy", "RKM", "Stadion Klonowy w Mochach", "Konwaliowa, Mochy", "3752"),
  k("Piast Jabłonna", "Jabłonna", "PJ", "Boisko Sportowe Piasta Jabłonnej", "Nowotomyska 9, Jabłonna", "3827"),
  k("Leśnik Świętno", "Świętno", "LŚ", "Stadion LKS Znicz Obra", "Wolsztyńska 13A, Obra", "3887"),
  k("Sokół Wroniawy", "Wroniawy", "SW2", "Stadion Sokół Wroniawy", "Źródlana, Wroniawy", "3748"),
  k("Pieczarka Wielichowo", "Wielichowo", "PW", "Boisko Sportowe Wielichowo", "Parkowa 4, Wielichowo", "3681"),
  k("Orzeł Belęcin", "Belęcin", "OB", "Boisko Sportowe Orła Belęcin", "Belęcin 76", "9130"),
  k("Brenewia II Wijewo", "Wijewo", "BW", "Stadion GKS Brenewia", "Powstańców Wielkopolskich 19, Wijewo", "7474"),
  k("Helios II Bucz", "Bucz", "HB", "Stadion SKS Helios Bucz", "Boszkowska 33, Bucz", "9014"),
  k("Czantoria Gościeszyn", "Gościeszyn", "CG", "Boisko Czantoria Gościeszyn", "Gościeszyn 2c", "3890"),
];

// Klasa B — wielkopolska (gr. IX) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_IX/
export const WLKP_B_9: KlubDane[] = [
  k("Piast Poniec", "Poniec", "PP", "Stadion Miejski", "Harcerska 3, Poniec", "7205"),
  k("Korona II Wilkowice", "Wilkowice", "KW", "Stadion piłkarski Korony Wilkowice", "Tylna 5, Wilkowice", "8106"),
  k("Amicus Mórka", "Mórka", "AM", "Boisko sportowe w Dalewie", "Dalewo 41", "8109"),
  k("Kormoran Święciechowa", "Święciechowa", "KŚ", "Boisko Kormoran Święciechowa", "Sportowa 6, Święciechowa", "3762"),
  k("Rydzyniak II Rydzyna", "Rydzyna", "RR", "Stadion sportowy", "plac Zamkowy, Rydzyna", "6821"),
  k("As Czempiń", "Czempiń", "AC", "Boisko piłkarskie Czempiń", "Wspólna 11, 64-02, Czempiń", "9974"),
  k("PKS II Racot", "Racot", "PR", "Stadion PKS Racot", "Ogrodowa 3, Racot", "7172"),
  k("Orzeł Lipno", "Lipno", "OL", "Stadion Orzeł Lipno", "Sportowa bn, Lipno", "9131"),
  k("Kłos Garzyn", "Garzyn", "KG", "Stadion Wiejski Garzyn", "Leszczyńska 1, Garzyn", "9585"),
  k("Promień II Krzywiń", "Krzywiń", "PK", "Boisko piłkarskie", "Strażacka 2, Krzywiń", "8103"),
  k("Olimpia Stary Lubosz", "Stary Lubosz", "OSL", "Boisko sportowe Stary Lubosz", "Kościańska 2, Stary Lubosz", "3651"),
  k("Tęcza/Osa II Osieczna", "Osieczna", "TO", "Stadion Miejski w Osiecznej", "Gostyńska 25, Osieczna", "9973"),
  k("Iskra Wonieść", "Wonieść", "IW", "Boisko Wonieść", "Wonieść 13", "9335"),
];

// Klasa B — wielkopolska (gr. X) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_X/
export const WLKP_B_10: KlubDane[] = [
  k("Sparta Miejska Górka", "Miejska Górka", "SMG", "Stadion miejski KS \"SPARTA\" Miejska Górka", "Sportowa 9, Miejska Górka", "3641"),
  k("Jarota II Jarocin", "Jarocin", "JJ", "Stadion Miejski", "Sportowa 6, Jarocin", "3593"),
  k("Grom Golina", "Golina", "GG", "Stadion Miejski", "Kusocińskiego, Golina", "6476"),
  k("LUKS Szkaradowo", "Szkaradowo", "LS", "Stadion Sportowy Szkaradowo", "Szkaradowo 1", "9338"),
  k("LZS Dębno Polskie", "Dębno Polskie", "LDP", "Boisko w Dębnie Polskim", "Pelikana 4, Dębno Polskie", "9976"),
  k("Lampart Gostyń", "Gostyń", "LG", "Stadion OSiR", "Sportowa 1, Gostyń", "9975"),
  k("CKS Zduny", "Zduny", "CZ", "Boisko piłkarskie", "Pierwszego Maja 3, Zduny", "3809"),
  k("Astra II Krotoszyn", "Krotoszyn", "AK", "Stadion OSiR", "Sportowa 1, Krotoszyn", "1470"),
  k("Awdaniec Pakosław", "Pakosław", "AP", "Awdaniec Pakosław", "Parkowa 15, Pakosław", "3760"),
  k("Wisła II Borek Wielkopolski", "Borek Wielkopolski", "WBW", "Stadion Miejski", "Sportowa 6, Borek Wielkopolski", "7968"),
  k("Grom Czeluścin", "Czeluścin", "GC", "Boisko sportowe KS Grom Czeluścin", "Czeluścin 35", "3767"),
];

// Klasa B — wielkopolska (gr. XI) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_XI/
export const WLKP_B_11: KlubDane[] = [
  k("Sparta Orzechowo", "Orzechowo", "SO", "Stadion KS \"Sparta-Sklejka\" Orzechowo", "Szkolna 18, Orzechowo", "3780"),
  k("Zjednoczeni Września", "Września", "ZW", "Boisko LKS Błękitni", "Psary Polskie 147", "8439"),
  k("Hetman Orchowo", "Orchowo", "HO", "Boisko LGKS Hetman", "Szkolna 6, Orchowo", "3657"),
  k("Pelikan Niechanowo", "Niechanowo", "PN", "Stadion Miejski", "Brzozowa 1, Niechanowo", "3611"),
  k("Błękitni II Psary Polskie", "Psary Polskie", "BPP", "Boisko LKS Błękitni", "Psary Polskie 147", "9588"),
  k("Vitcovia Witkowo", "Witkowo", "VW", "Stadion Miejski", "Sportowa 15, Witkowo", "3608"),
  k("Warta Rumin", "Rumin", "WR", "Stadion Warty Rumin", "Rumin 11A", "3784"),
  k("Orły II Zagórów", "Zagórów", "OZ", "ZKS Orły Zagórów", "Łąkowa 25, Zagórów", "9978"),
  k("GKS Rzgów", "Rzgów", "GR", "Boisko GKS Rzgów", "Targowa, Rzgów", "6802"),
  k("Orion Skulsk", "Skulsk", "OS", "Stadion Mniszki Orion Skulsk", "Jodłowa 2, Mniszki", "9134"),
  k("MKS Ślesin", "Ślesin", "MŚ", "Stadion Miejski", "Napoleona 1, Ślesin", "9977"),
];

// Klasa B — wielkopolska (gr. XII) (11) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_XII/
export const WLKP_B_12: KlubDane[] = [
  k("Sparta Konin", "Konin", "SK", "Stadion MOSiR", "Łężyńska 4, Konin", "3665"),
  k("KS Dąbie", "Dąbie", "KD", "Stadion Miejski", "Asnyka 16, Dąbie n/Nerem", "9980"),
  k("Wicher Dobra", "Dobra", "WD", "Stadion Miejsko-Gminny", "Długa Wieś 35, Dobra", "3669"),
  k("Straszkovia Straszków", "Straszków", "SS", "Stadion Straszkovii Straszków", "Pojemność, Straszków", "7170"),
  k("Tur II Turek", "Turek", "TT", "Stadion Tura Turek", "Sportowa 3, Turek", "9979"),
  k("KS Mostki", "Mostki", "KM", "Stadion KS Mostki", "Mostki 81", "6818"),
  k("Górnik Wierzbinek", "Wierzbinek", "GW", "Boisko sportowe w Wierzbinku", "Wierzbinek", "3775"),
  k("Sparta Barłogi", "Barłogi", "SB", "Boisko sportowe Barłogi", "Piaskowa, Barłogi", "3777"),
  k("GKS Osiek Łuczywno", "Łuczywno", "GOŁ", "Stadion GKS Łuczywno", "Łuczywno 1A", "6820"),
  k("Igliczna Cisew", "Cisew", "IC", "Stadion GKS Orzeł", "Tokary Pierwsze 54, Kawęczyn", "9559"),
  k("Czarni II Brzeźno", "Brzeźno", "CB", "Boisko sportowe w Krzymowie", "bn, Krzymów", "8771"),
];

// Klasa B — wielkopolska (gr. XIII) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_XIII/
export const WLKP_B_13: KlubDane[] = [
  k("Unia Blizanów", "Blizanów", "UB", "Boisko piłkarskie", "Rychnów 16, Blizanów", "9981"),
  k("RKS Radliczyce", "Radliczyce", "RR", "Boisko piłkarskie Nowy Karolew", "Karolew 18, Nowy Karolew", "6812"),
  k("Szczyt Szczytniki", "Szczytniki", "SS", "Ludowy Zespół Sportowy Szczyt Szczytniki", "Szczytniki 100, Szczytniki", "3924"),
  k("Prosna Chocz-Kwileń", "Chocz", "PCK", "Ludowy Zespół Sportowy Prosna Chocz", "Konopnickiej 6, Chocz", "3939"),
  k("Korona Chełmce", "Chełmce", "KC", "Klub Sportowy Opatówek", "Ogrodowa 69, Opatówek", "3930"),
  k("Dragon Dzierzbin", "Dzierzbin", "DD", "Boisko sportowe KS Dragon Dzierzbin", "Dzierzbin-Kolonia 32", "3929"),
  k("Liskowiak Lisków", "Lisków", "LL", "Boisko sportowe TS Liskowiak Lisków", "Dr Kosińskiego 3, Lisków", "3815"),
  k("Błękitni/Sparta Kotlin", "Kotlin", "BK", "Stadion w Magnuszewicach", "Magnuszewice 110", "3813"),
  k("Wicher Mycielin", "Mycielin", "WM", "Boisko LZS Wicher Mycielin", "Słuszków 27", "3926"),
  k("Zieloni II Koźminek", "Koźminek", "ZK", "Stadion GOS Zieloni", "Nakwasińska 16, Koźminek", "9016"),
  k("KS Kamień", "Kamień", "KK", "Boisko KS Kamień", "Pojemność, Kamień", "6810"),
  k("Żaki Taczanów", "Taczanów", "ŻT", "Żaki", "Taczanów 2, Taczanów", "1474"),
];

// Klasa B — wielkopolska (gr. XIV) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Wielkopolskie/Klasa_B/wielkopolska_XIV/
export const WLKP_B_14: KlubDane[] = [
  k("LKS Czarnylas", "Czarnylas", "LC", "Boisko piłkarskie LKS Czarnylas", "Sportowa 13, Czarnylas", "3792"),
  k("Błysk Daniszyn", "Daniszyn", "BD", "Boisko Sportowe w Daniszynie", "Pojemność, Daniszyn", "3942"),
  k("LKS Gorzyce Małe", "Gorzyce Małe", "LGM", "Boisko piłkarskie w Gorzycach Małych", "Gorzyce Małe", "3921"),
  k("LZS Siedlików", "Siedlików", "LS", "Boisko piłkarskie LZS Siedlików", "Siedlików 58", "3805"),
  k("Zryw Kierzno", "Kierzno", "ZK", "Boisko Sportowe ZRYW Kierzno", "Kierzno 8", "3905"),
  k("Zawisza Sośnie", "Sośnie", "ZS", "Stadion Sportowy w Sośniach", "Wielkopolska 33, Sośnie", "3934"),
  k("Gorzyczanka Gorzyce Wielkie", "Gorzyce Wielkie", "GGW", "Ludowy Klub Sportowy Gorzyczanka Gorzyce Wielkie", "Spacerowa 1, Gorzyce Wielkie", "1472"),
  k("Barycz Janków Przygodzki", "Janków Przygodzki", "BJP", "Barycz Janków Przygodzki", "Trzcieliny 3, Przygodzice", "1471"),
  k("OKS 1926 II Ostrów Wielkopolski", "Ostrów Wielkopolski", "OOW", "Boisko trawiaste OKS", "Świeligów 14", "3806"),
  k("Orzeł Wysocko Wielkie", "Wysocko Wielkie", "OWW", "Boisko Sportowe Orzeł Wysocko Wielkie", "Kościelna 52, Wysocko Wielkie", "3922"),
  k("Sulimirczyk Sulmierzyce", "Sulmierzyce", "SS", "Boisko Piłkarskie Sulimirczyk Sulmierzyce", "Błonie, Sulmierzyce", "3935"),
  k("Wielkopolanin Siemianice", "Siemianice", "WS", "Stadion LKS Wielkopolanin", "Poznańska 16A, Siemianice", "3910"),
  k("Błyskawica Szczurawice", "Szczurawice", "BS", "Boisko Sportowe", "Szczurawice 48", "9592"),
  k("Rzemieślnik Mąkoszyce", "Mąkoszyce", "RM", "Boisko sportowe klubu Rzemieślnik Mąkoszyce", "Mąkoszyce 140", "8778"),
];

const GORA = [...GORA_KRAJOWA, { nazwa: "Betclic 3. Liga, gr. II", kluby: III_LIGA_GR2 }, { nazwa: "IV liga wielkopolska", kluby: WLKP_IV }];
export const WLKP_S1: Sciezka = {
  id: "wielkopolskie-pila-klasa-b-gr-i", nazwa: "Wielkopolskie — Piła / klasa B gr. I",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. I)", kluby: WLKP_OKR_1 },
    { nazwa: "Klasa A — wielkopolska (gr. I)", kluby: WLKP_A_1 },
    { nazwa: "Klasa B — wielkopolska (gr. I)", kluby: WLKP_B_1 },
  ],
};
export const WLKP_S2: Sciezka = {
  id: "wielkopolskie-pila-klasa-b-gr-ii", nazwa: "Wielkopolskie — Piła / klasa B gr. II",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. I)", kluby: WLKP_OKR_1 },
    { nazwa: "Klasa A — wielkopolska (gr. I)", kluby: WLKP_A_1 },
    { nazwa: "Klasa B — wielkopolska (gr. II)", kluby: WLKP_B_2 },
  ],
};
export const WLKP_S3: Sciezka = {
  id: "wielkopolskie-pila-klasa-b-gr-iii", nazwa: "Wielkopolskie — Piła / klasa B gr. III",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. II)", kluby: WLKP_OKR_2 },
    { nazwa: "Klasa A — wielkopolska (gr. II)", kluby: WLKP_A_2 },
    { nazwa: "Klasa B — wielkopolska (gr. III)", kluby: WLKP_B_3 },
  ],
};
export const WLKP_S4: Sciezka = {
  id: "wielkopolskie-poznan-klasa-b-gr-iv", nazwa: "Wielkopolskie — Poznań / klasa B gr. IV",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. II)", kluby: WLKP_V_2 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. III)", kluby: WLKP_OKR_3 },
    { nazwa: "Klasa A — wielkopolska (gr. V)", kluby: WLKP_A_5 },
    { nazwa: "Klasa B — wielkopolska (gr. IV)", kluby: WLKP_B_4 },
  ],
};
export const WLKP_S5: Sciezka = {
  id: "wielkopolskie-leszno-klasa-b-gr-ix", nazwa: "Wielkopolskie — Leszno / klasa B gr. IX",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. III)", kluby: WLKP_V_3 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. IV)", kluby: WLKP_OKR_4 },
    { nazwa: "Klasa A — wielkopolska (gr. VI)", kluby: WLKP_A_6 },
    { nazwa: "Klasa B — wielkopolska (gr. IX)", kluby: WLKP_B_9 },
  ],
};
export const WLKP_S6: Sciezka = {
  id: "wielkopolskie-poznan-klasa-b-gr-v", nazwa: "Wielkopolskie — Poznań / klasa B gr. V",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. II)", kluby: WLKP_OKR_2 },
    { nazwa: "Klasa A — wielkopolska (gr. III)", kluby: WLKP_A_3 },
    { nazwa: "Klasa B — wielkopolska (gr. V)", kluby: WLKP_B_5 },
  ],
};
export const WLKP_S7: Sciezka = {
  id: "wielkopolskie-poznan-klasa-b-gr-vi", nazwa: "Wielkopolskie — Poznań / klasa B gr. VI",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. II)", kluby: WLKP_OKR_2 },
    { nazwa: "Klasa A — wielkopolska (gr. IV)", kluby: WLKP_A_4 },
    { nazwa: "Klasa B — wielkopolska (gr. VI)", kluby: WLKP_B_6 },
  ],
};
export const WLKP_S8: Sciezka = {
  id: "wielkopolskie-poznan-klasa-b-gr-vii", nazwa: "Wielkopolskie — Poznań / klasa B gr. VII",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. I)", kluby: WLKP_V_1 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. II)", kluby: WLKP_OKR_2 },
    { nazwa: "Klasa A — wielkopolska (gr. III)", kluby: WLKP_A_3 },
    { nazwa: "Klasa B — wielkopolska (gr. VII)", kluby: WLKP_B_7 },
  ],
};
export const WLKP_S9: Sciezka = {
  id: "wielkopolskie-leszno-klasa-b-gr-viii", nazwa: "Wielkopolskie — Leszno / klasa B gr. VIII",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. II)", kluby: WLKP_V_2 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. III)", kluby: WLKP_OKR_3 },
    { nazwa: "Klasa A — wielkopolska (gr. V)", kluby: WLKP_A_5 },
    { nazwa: "Klasa B — wielkopolska (gr. VIII)", kluby: WLKP_B_8 },
  ],
};
export const WLKP_S10: Sciezka = {
  id: "wielkopolskie-leszno-klasa-b-gr-x", nazwa: "Wielkopolskie — Leszno / klasa B gr. X",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. III)", kluby: WLKP_V_3 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. V)", kluby: WLKP_OKR_5 },
    { nazwa: "Klasa A — wielkopolska (gr. VIII)", kluby: WLKP_A_8 },
    { nazwa: "Klasa B — wielkopolska (gr. X)", kluby: WLKP_B_10 },
  ],
};
export const WLKP_S11: Sciezka = {
  id: "wielkopolskie-konin-klasa-b-gr-xi", nazwa: "Wielkopolskie — Konin / klasa B gr. XI",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. II)", kluby: WLKP_V_2 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. VI)", kluby: WLKP_OKR_6 },
    { nazwa: "Klasa A — wielkopolska (gr. VII)", kluby: WLKP_A_7 },
    { nazwa: "Klasa B — wielkopolska (gr. XI)", kluby: WLKP_B_11 },
  ],
};
export const WLKP_S12: Sciezka = {
  id: "wielkopolskie-konin-klasa-b-gr-xii", nazwa: "Wielkopolskie — Konin / klasa B gr. XII",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. II)", kluby: WLKP_V_2 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. VI)", kluby: WLKP_OKR_6 },
    { nazwa: "Klasa A — wielkopolska (gr. VII)", kluby: WLKP_A_7 },
    { nazwa: "Klasa B — wielkopolska (gr. XII)", kluby: WLKP_B_12 },
  ],
};
export const WLKP_S13: Sciezka = {
  id: "wielkopolskie-kalisz-klasa-b-gr-xiii", nazwa: "Wielkopolskie — Kalisz / klasa B gr. XIII",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. III)", kluby: WLKP_V_3 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. V)", kluby: WLKP_OKR_5 },
    { nazwa: "Klasa A — wielkopolska (gr. VIII)", kluby: WLKP_A_8 },
    { nazwa: "Klasa B — wielkopolska (gr. XIII)", kluby: WLKP_B_13 },
  ],
};
export const WLKP_S14: Sciezka = {
  id: "wielkopolskie-kalisz-klasa-b-gr-xiv", nazwa: "Wielkopolskie — Kalisz / klasa B gr. XIV",
  ligi: [...GORA,
    { nazwa: "V liga — wielkopolska (gr. III)", kluby: WLKP_V_3 },
    { nazwa: "Klasa okręgowa — wielkopolska (gr. V)", kluby: WLKP_OKR_5 },
    { nazwa: "Klasa A — wielkopolska (gr. IX)", kluby: WLKP_A_9 },
    { nazwa: "Klasa B — wielkopolska (gr. XIV)", kluby: WLKP_B_14 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// V liga — wielkopolska (gr. I) → IV liga wielkopolska  [jedyna grupa szczebla]
// V liga — wielkopolska (gr. II) → IV liga wielkopolska  [jedyna grupa szczebla]
// V liga — wielkopolska (gr. III) → IV liga wielkopolska  [jedyna grupa szczebla]
// Klasa okręgowa — wielkopolska (gr. I) → V liga — wielkopolska (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — wielkopolska (gr. II) → V liga — wielkopolska (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — wielkopolska (gr. III) → V liga — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — wielkopolska (gr. IV) → V liga — wielkopolska (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — wielkopolska (gr. V) → V liga — wielkopolska (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa okręgowa — wielkopolska (gr. VI) → V liga — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. I) → Klasa okręgowa — wielkopolska (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. II) → Klasa okręgowa — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. III) → Klasa okręgowa — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. IV) → Klasa okręgowa — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. V) → Klasa okręgowa — wielkopolska (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. VI) → Klasa okręgowa — wielkopolska (gr. IV)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. VII) → Klasa okręgowa — wielkopolska (gr. VI)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. VIII) → Klasa okręgowa — wielkopolska (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa A — wielkopolska (gr. IX) → Klasa okręgowa — wielkopolska (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. I) → Klasa A — wielkopolska (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. II) → Klasa A — wielkopolska (gr. I)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. III) → Klasa A — wielkopolska (gr. II)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. IV) → Klasa A — wielkopolska (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. V) → Klasa A — wielkopolska (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. VI) → Klasa A — wielkopolska (gr. IV)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. VII) → Klasa A — wielkopolska (gr. III)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. VIII) → Klasa A — wielkopolska (gr. V)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. IX) → Klasa A — wielkopolska (gr. VI)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. X) → Klasa A — wielkopolska (gr. VIII)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. XI) → Klasa A — wielkopolska (gr. VII)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. XII) → Klasa A — wielkopolska (gr. VII)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. XIII) → Klasa A — wielkopolska (gr. VIII)  [położenie klubów (najbliższa grupa)]
// Klasa B — wielkopolska (gr. XIV) → Klasa A — wielkopolska (gr. IX)  [położenie klubów (najbliższa grupa)]
// Awanse/spadki — zał. nr 1 do RR WZPN 2026/27 (uchw. 07/2026): IV liga (18) 1. → 3. liga gr. II, 2. → baraże (uchw. PZPN VI/85), spadają 17.–18. (+1 za każdego spadkowicza z 3. ligi);
// Piąta liga (3×16): mistrzowie + baraż wicemistrzów z ostatnim utrzymanym IV ligi; okręgowa (6×16): mistrzowie + 3 z dwumeczów wicemistrzów, spadają 14.–16. + najsłabsze 13.; klasa A (9×14) i B: po 2 awansują; baraże bez dogrywki (karne); licencja: IV liga 3, Piąta liga 2, okręgowa 1 drużyna młodzieżowa.
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 1, 1, 2, 2];
export const WLKP_REGIONY: Sciezka[] = [WLKP_S1, WLKP_S2, WLKP_S3, WLKP_S4, WLKP_S5, WLKP_S6, WLKP_S7, WLKP_S8, WLKP_S9, WLKP_S10, WLKP_S11, WLKP_S12, WLKP_S13, WLKP_S14].map((sc) => ({ ...sc, wymiana: WYMIANA }));
