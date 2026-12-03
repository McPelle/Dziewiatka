// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo PODKARPACKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy: Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 (v. 10.08.2026, podkarpackizpn.pl), zał. 15 (reforma V ligi od 2027/28).
// Przydział grup (niższa → wyższa): Podokręg Rzeszów — uchwała Zarządu Podokręgu (Rzeszow-seniorzy.pdf, pkt 12–19: B I–II → A I, B III–IV → A II, B V–VII → A III, A III → okręgowa Stalowa Wola); Dębica — aneks podokręgu; pozostałe: nazwa podokręgu + położenie klubów.
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { MALOPOLSKA_REGIONY } from "./malopolska";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga podkarpacka (18) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/4_Liga/podkarpacka/
export const PKR_IV: KlubDane[] = [
  k("Igloopol Dębica", "Dębica", "ID", "Stadion Miejski im. 70-lecia Odzyskania Niepodległości", "Sportowa 26, Dębica", "953"),
  k("Błękitni Ropczyce", "Ropczyce", "BR", "Stadion Miejski", "Mickiewicza 56, Ropczyce", "954"),
  k("Ekoball Stal Sanok", "Sanok", "ESS", "Stadion MOSiR \"Wierchy\"", "Żwirki i Wigury 10, Sanok", "6723"),
  k("KS Wiązownica", "Wiązownica", "KW", "Stadion Ludowy", "Wiązownica 242, Wiązownica", "972"),
  k("Górnik Strachocina", "Strachocina", "GS", "Stadion LKS Górnik", "Strachocina", "994"),
  k("Stal II Rzeszów", "Rzeszów", "SR", "Stadion Miejski „Stal” w Rzeszowie", "Hetmańska 69, Rzeszów", "1010"),
  k("Izolator Boguchwała", "Boguchwała", "IB", "Izo Arena", "Sportowa 21, Boguchwała", "299"),
  k("Sokół Nisko", "Nisko", "SN", "Stadion Miejski", "Kościuszki 20, Nisko", "1019"),
  k("Sokół Sieniawa", "Sieniawa", "SS", "Stadion Miejski „Sokół” w Sieniawie", "dr płk Stanisława Czyrnego 1, Sieniawa", "939"),
  k("KS Legion Pilzno", "Pilzno", "KLP", "Stadion Miejski", "Legionów 30, Pilzno", "940"),
  k("Czarni 1910 Jasło", "Jasło", "CJ", "Stadion Miejski MOSiR", "Śniadeckich 15, Jasło", "298"),
  k("Pogoń-Sokół II Lubaczów", "Lubaczów", "PSL", "Stadion MOSiR", "Wyszyńskiego 125, Lubaczów", "9020"),
  k("Stal Łańcut", "Łańcut", "SŁ", "Stadion Miejski MOSiR w Łańcucie", "Romualda Traugutta 11, Łańcut", "6114"),
  k("Polonia Przemyśl", "Przemyśl", "PP", "Stadion MKS Polonia", "Sanocka 8, Przemyśl", "295"),
  k("Wisłok Wiśniowa", "Wiśniowa", "WW", "Stadion LKS Wisłok", "Wiśniowa 1, Wiśniowa", "956"),
  k("Strug Tyczyn", "Tyczyn", "ST", "Stadion Miejski", "Cicha 5, Tyczyn", "1002"),
  k("KS Radomyślanka", "Radomyśl Wielki", "KR", "Stadion Miejski", "Kościuszki 25, Radomyśl Wielki", "958"),
  k("Pogoń Leżajsk", "Leżajsk", "PL", "Stadion MOSiR", "Sportowa 1, Leżajsk", "948"),
];

// Klasa okręgowa — podkarpacka (Dębica) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_okregowa/Debica/
export const PKR_OKR_1: KlubDane[] = [
  k("Stal II Mielec", "Mielec", "SM", "Stadion MOSiR", "Sportowa 1, Mielec", "1142"),
  k("Lechia Sędziszów Małopolski", "Sędziszów Małopolski", "LSM", "Stadion MLKS Lechia", "Sportowa 32, Sędziszów Małopolski", "959"),
  k("Kolbuszowianka Kolbuszowa", "Kolbuszowa", "KK", "Stadion Miejski", "Wolska 2, Kolbuszowa", "944"),
  k("LKS Głowaczowa", "Głowaczowa", "LG", "Boisko LKS Głowaczowa", "Głowaczowa 74", "1045"),
  k("Victoria Czermin", "Czermin", "VC", "Stadion LKS Victoria", "Czermin 333", "955"),
  k("Chemik Pustków-Osiedle", "Pustków", "CPO", "Stadion piłkarski", "Pustków-Osiedle 36a, Pustków", "961"),
  k("Atut Podborze", "Podborze", "AP", "Boisko KS Atut", "Podborze 124c", "6087"),
  k("Igloopol II Dębica", "Dębica", "ID", "Stadion Miejski im. 70-lecia Odzyskania Niepodległości", "Sportowa 26, Dębica", "8938"),
  k("Dąbrówka Stara Jastrząbka", "Stara Jastrząbka", "DSJ", "Boisko Sportowe w Starej Jarząbce", "Stara Jastrząbka 198", "1237"),
  k("Piast Wadowice Górne", "Wadowice Górne", "PWG", "Boisko KS Atut", "Podborze 124c", "1144"),
  k("Brzostowianka Brzostek", "Brzostek", "BB", "Stadion GOSiR", "Okrągła 26, Brzostek", "965"),
  k("Kamieniarz Golemki", "Golemki", "KG", "Stadion LKS Czarnovia", "Konarskiego 23, Czarna", "1039"),
  k("Inter Gnojnica", "Gnojnica", "IG", "Ludowy Klub Sportowy INTER Gnojnica", "Gnojnica", "1213"),
  k("LKS Pustków", "Pustków", "LP", "Boisko LKS Pustków", "Pustków 385A", "1040"),
  k("Smoczanka Mielec", "Mielec", "SM2", "Stadion KS Smoczanka", "Smoczka 93, Mielec", "6153"),
  k("Florian Ostrowy Tuszowskie", "Ostrowy Tuszowskie", "FOT", "Boisko KS Florian", "Ostrowy Tuszowskie", "6073"),
];

// Klasa okręgowa — podkarpacka (Jarosław) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_okregowa/Jaroslaw/
export const PKR_OKR_2: KlubDane[] = [
  k("Czuwaj Przemyśl", "Przemyśl", "CP", "Stadion KS Czuwaj", "22 Stycznia 6, Przemyśl", "978"),
  k("Orzeł Przeworsk", "Przeworsk", "OP", "Stadion Lekkoatletyczny w Przeworsku", "Budowlanych 2, Przeworsk", "297"),
  k("KS Arłamów", "Arłamów", "KA", "Centrum Sportowe", "Arłamów 1", "9048"),
  k("Gorliczanka Gorliczyna", "Gorliczyna", "GG", "Boisko LKS Gorliczanka", "Gorliczyńska 148, Przeworsk", "1195"),
  k("MKS Kańczuga", "Kańczuga", "MK", "Stadion Miejski", "Parkowa 4, Kańczuga", "971"),
  k("Zdrój Horyniec", "Horyniec", "ZH", "Stadion KS Zdrój", "Lipowa 37, Horyniec Zdrój", "1097"),
  k("Start Lisie Jamy", "Lisie Jamy", "SLJ", "Boisko LKS Start", "Sportowa, Lisie Jamy", "1101"),
  k("Płomień Morawsko", "Morawsko", "PM", "Stadion LKS Płomień", "Morawsko 203b", "1050"),
  k("Wólczanka Wólka Pełkińska", "Wólka Pełkińska", "WWP", "Stadion Gminny", "Wólka Pełkińska 205a, Wólka Pełkińska", "968"),
  k("Wiraż Chłopice", "Chłopice", "WC", "Stadion sportowy LKS Wiraż Chłopice", "Chłopice", "1241"),
  k("Promyk Urzejowice", "Urzejowice", "PU", "Promyk Arena", "Urzejowice 487", "1184"),
  k("Piast Tuczempy", "Tuczempy", "PT", "Stadion KS Piast", "Sportowa 15, Tuczempy", "938"),
  k("Czarni Pawłosiów", "Pawłosiów", "CP2", "Stadion Klubu Sportowego Czarni Pawłosiów", "Pawłosiów", "1058"),
  k("Sanoczanka Święte", "Święte", "SŚ", "Boisko LKS Sanoczanka", "Święte 130", "1051"),
  k("Orzeł Torki", "Torki", "OT", "Boisko LKS Orzeł", "Torki 60a", "1324"),
  k("Start Pruchnik", "Pruchnik", "SP", "Stadion MKS Start", "Sportowa 1, Pruchnik", "970"),
];

// Klasa okręgowa — podkarpacka (Krosno) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_okregowa/Krosno/
export const PKR_OKR_3: KlubDane[] = [
  k("Wiki Sanok", "Sanok", "WS", "Wiki Sport Centrum", "Stróżowska 19, Sanok", "7867"),
  k("Tempo Nienaszów", "Nienaszów", "TN", "Boisko LKS Tempo", "Nienaszów 309", "1086"),
  k("Zgoda Zarszyn", "Posada Zarszyńska", "ZZ", "Boisko LKS Zarszyn", "Sportowa 5, Posada Zarszyńska", "1068"),
  k("Przełęcz Dukla", "Dukla", "PD", "Stadion MOSiR", "Armii Krajowej 1a, Dukla", "945"),
  k("Partyzant Targowiska", "Targowiska", "PT", "Stadion LUKS Partyzant", "Pojemność, Targowiska", "984"),
  k("Ekoball II Sanok", "Sanok", "ES", "Stadion MOSiR \"Wierchy\"", "Żwirki i Wigury 10, Sanok", "9249"),
  k("Nafta Jedlicze", "Jedlicze", "NJ", "Stadion ZKS Nafta", "Marii Konopnickiej 1, Jedlicze", "992"),
  k("Zamczysko Odrzykoń", "Odrzykoń", "ZO", "Stadion GKS Zamczysko", "Sportowa, Odrzykoń", "6017"),
  k("Przełom Besko", "Besko", "PB", "Stadion Sportowy", "Kolejowa 101, Besko", "987"),
  k("Bieszczady Ustrzyki Dolne", "Ustrzyki Dolne", "BUD", "Stadion Miejski", "Kolejowa 16, Ustrzyki Dolne", "9248"),
  k("Ostoja Kołaczyce", "Kołaczyce", "OK", "Stadion MKS Ostoja Kołaczyce", "Bohaterów Monte Cassino 16, Kołaczyce", "1087"),
  k("Zamczysko Mrukowa", "Mrukowa", "ZM", "Stadion Piłkarski", "Samoklęski", "1281"),
  k("Start Rymanów", "Rymanów", "SR", "Stadion sportowy", "dr. Bieleckiego 6, Rymanów", "993"),
  k("Strzelec Frysztak", "Frysztak", "SF", "Gminny Ośrodek Sportu i Rekreacji", "Sportowa 30, Frysztak", "1036"),
  k("Brzozovia Brzozów", "Brzozów", "BB", "Stadion Sportowy", "Legionistów 3, Brzozów", "1071"),
  k("Iwonka Iwonicz", "Iwonicz", "II", "Stadion Sportowy Iwonka Iwonicz", "Zagrodniki 18a, Iwonicz", "986"),
];

// Klasa okręgowa — podkarpacka (Rzeszów) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_okregowa/Rzeszow/
export const PKR_OKR_4: KlubDane[] = [
  k("KS Stobierna", "Stobierna", "KS", "Stadion w Stobiernej", "Stobierna 1, Stobierna", "1006"),
  k("Włókniarz Rakszawa", "Rakszawa", "WR", "Stadion KS Włókniarz", "Rakszawa 347", "1004"),
  k("Orzeł Wólka Niedźwiedzka", "Wólka Niedźwiedzka", "OWN", "Boisko KS Orzeł", "Wólka Niedźwiedzka 373", "1014"),
  k("Rzemieślnik Strażów", "Strażów", "RS", "Stadion piłkarski Strażów", "Strażów 439c", "6102"),
  k("Iskra Zgłobień", "Zgłobień", "IZ", "Stadion LKS Iskra", "Zgłobień 159a", "1208"),
  k("Błękit Żołynia", "Żołynia", "BŻ", "Boisko KS Błękit", "Białobrzeska 158a, Żołynia", "1159"),
  k("KS Zaczernie", "Zaczernie", "KZ", "Stadion KS Zaczernie", "Zaczernie 797", "1017"),
  k("LKS Jasionka", "Jasionka", "LJ", "Stadion LKS-u Jasionka", "Jasionka 309A", "6161"),
  k("Głogovia Głogów Małopolski", "Głogów Małopolski", "GGM", "Stadion LKS Głogovia", "Fabryczna 10, Głogów Małopolski", "1008"),
  k("Jedność Niechobrz", "Niechobrz", "JN", "Stadion GCSiR", "Niechobrz 985", "1001"),
  k("Herkules Trzebuska", "Trzebuska", "HT", "Stadion Herkules Trzebuska", "Trzebuska 196", "6106"),
  k("KS Przybyszówka", "Przybyszówka", "KP", "Stadion KS Przybyszówka", "Ks. Józefa Czyża 51, Rzeszów", "1007"),
  k("Błażowianka Błażowa", "Błażowa", "BB", "Stadion LKS Błażowianka", "Armii Krajowej 11, Błażowa", "1011"),
  k("Zorza Trzeboś", "Trzeboś", "ZT", "Stadion KS Zorza", "Sportowa 1, Trzeboś", "6158"),
  k("Sokół Sokołów Małopolski", "Sokołów Małopolski", "SSM", "Stadion TG Sokół", "Polna 1, Sokołów Małopolski", "1196"),
  k("Strumyk Malawa", "Malawa", "SM", "Stadion LKS Strumyk", "Malawa 644", "946"),
];

// Klasa okręgowa — podkarpacka (Stalowa Wola) (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_okregowa/Stalowa_Wola/
export const PKR_OKR_5: KlubDane[] = [
  k("Sokół Kamień", "Kamień", "SK", "Stadion KS Sokół", "Kamień 26", "1028"),
  k("Stal Nowa Dęba", "Nowa Dęba", "SND", "Stadion SOSiR", "Sportowa 1, Nowa Dęba", "941"),
  k("ŁKS Łowisko", "Łowisko", "ŁŁ", "Stadion ŁKS Łowisko", "Łowisko", "1130"),
  k("Stal II Stalowa Wola", "Stalowa Wola", "SSW", "Podkarpackie Centrum Piłki Nożnej", "Hutnicza 10a, Stalowa Wola", "6144"),
  k("Olimpia Pysznica", "Pysznica", "OP", "Stadion LZS Olimpia", "Kręta 11, Pysznica", "1023"),
  k("Unia Nowa Sarzyna", "Nowa Sarzyna", "UNS", "Stadion MZKS Unia", "Piłsudskiego 2, Nowa Sarzyna", "300"),
  k("Słowianin Grębów", "Grębów", "SG", "Stadion Słowianina Grębów", "Dolańskich 7, Grębów", "1018"),
  k("LZS Ździary", "Zdziary", "LŹ", "Boisko LZS Zdziary", "Zdziary", "1024"),
  k("Podlesianka Kamień", "Podlesie", "PK", "Klub Sportowy \"Podlesianka\" Kamień", "Podlesie 49", "1127"),
  k("Sparta Jeżowe", "Jeżowe", "SJ", "Boisko piłkarskie", "Jeżowe 608 A, Jeżowe", "1027"),
  k("Siarka II Tarnobrzeg", "Tarnobrzeg", "ST", "Kompleks boisk MOSiR", "Zwierzyniecka 32, Tarnobrzeg", "6143"),
  k("KP Tanew Wólka Tanewska", "Wólka Tanewska", "KTWT", "Arena Tanew", "Błonie 33, Wólka Tanewska", "6038"),
  k("Stal Gorzyce", "Gorzyce", "SG2", "Stadion GOSiR", "Piłsudskiego 30, Gorzyce", "1026"),
  k("Łęg Stany", "Stany", "ŁS", "Stadion KS Łęg", "Parkowa 34, Stany", "1117"),
  k("Czarni Lipa", "Lipa", "CL", "Stadion Czarni Lipa", "Szkolna, Lipa", "6147"),
  k("Truck Kotowa Wola", "Kotowa Wola", "TKW", "Stadion Truck Kotowa Wola", "Kotowa Wola 179", "1121"),
];

// Klasa A — podkarpacka (Dębica) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Debica/
export const PKR_A_1: KlubDane[] = [
  k("Team Przecław", "Przecław", "TP", "Stadion LKS Team", "Wenecka 10, Przecław", "1143"),
  k("DAP Dębica", "Dębica", "DD", "DAP Dębica", "Rzeszowska 78, Dębica", "9253"),
  k("Paszczyniak Paszczyna", "Paszczyna", "PP", "LKS Paszczyniak Paszczyna", "Paszczyna 122B, Paszczyna", "1216"),
  k("LKS Nagoszyn", "Nagoszyn", "LN", "Stadion Sportowy", "Nagoszyn 91B", "1225"),
  k("Victoria Ocieka", "Ocieka", "VO", "Stadion KS Victoria", "Ocieka 342a", "1044"),
  k("Progres Kawęczyn", "Kawęczyn Sędziszowski", "PK", "Stadion Progresu Kawęczyn", "39-120 Kawęczyn 171A, Kawęczyn Sędziszowski", "1037"),
  k("Kaskada Ostrów-Kamionka", "Kamionka", "KOK", "Boisko KS Kaskada", "Kamionka 4, Kamionka", "9961"),
  k("KS Legion II Pilzno", "Pilzno", "KLP", "Stadion Miejski", "Legionów 30, Pilzno", "8396"),
  k("LKS Żyraków", "Żyraków", "LŻ", "Boisko LKS Żyraków", "Żyraków 74A", "1047"),
  k("LKS Łopuchowa", "Łopuchowa", "LŁ", "Obiekt Sportowy Łączki Kucharskie", "Łączki Kucharskie 74b, Łączki Kucharskie", "1038"),
  k("Pogórze Wielopole Skrzyńskie", "Wielopole Skrzyńskie", "PWS", "Stadion GOKiW", "Wielopole Skrzyńskie 202", "957"),
  k("Borowiec Straszęcin", "Straszęcin", "BS", "Stadion LKS Borowiec Straszęcin", "Straszęcin 1", "1035"),
  k("Czarnovia Czarna", "Czarna", "CC", "Stadion LKS Czarnovia", "Konarskiego 23, Czarna", "966"),
  k("Korona Góra Ropczycka", "Góra Ropczycka", "KGR", "Stadion Sportowy Korona Góra Ropczycka", "Góra Ropczycka 1L", "1218"),
];

// Klasa A — podkarpacka (Jarosław I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Jaroslaw_I/
export const PKR_A_2: KlubDane[] = [
  k("KS Szówsko", "Szówsko", "KS", "Stadion KS Szówsko", "Sportowa 5, Szówsko", "6024"),
  k("LKS Skołoszów", "Skołoszów", "LS", "Boisko LKS Skołoszów", "Sportowa 2, Skołoszów", "976"),
  k("Piast II Tuczempy", "Tuczempy", "PT", "Stadion KS Piast", "Sportowa 15, Tuczempy", "8617"),
  k("MKS Radymno", "Radymno", "MR", "Stadion MKS Radymno", "Sportowa, Radymno", "969"),
  k("Dąb Dobkowice", "Dobkowice", "DD", "Stadion LKS Dąb Dobkowice", "Dobkowice 208", "1064"),
  k("LKS Manasterz (k. Jarosławia)", "Manasterz", "LM", "Stadion w Manasterzu", "Manasterz 134, Manasterz (k. Jarosławia)", "6022"),
  k("Hetman Laszki", "Laszki", "HL", "Boisko LKS Hetman", "Laszki 39", "982"),
  k("Santos Piwoda", "Piwoda", "SP", undefined, undefined, "1096"),
  k("Pogórze Rokietnica", "Rokietnica", "PR", "Stadion LKS Pogórze Rokietnica", "DK 1783R, Rokietnica", "974"),
  k("Fredro Surochów", "Surochów", "FS", "Stadion Klubu Sportowego Fredro Surochów", "Surochów", "1251"),
  k("Wisznia Nienowice", "Nienowice", "WN", "​Ludowy Klub Sportowy \"Wisznia\"", "Nienowice 122", "1255"),
  k("Korona Tuchla", "TUCHLA", "KT", "Stadion Sportowy TUCHLA", "bn, TUCHLA", "1257"),
  k("Łęg Łowce", "Łowce", "ŁŁ", "Boisko sportowe KS Łęg Łowce", "bn, Łowce", "1053"),
  k("Łęk Ostrów", "Ostrów", "ŁO", "LKS Łęk Ostrów", "Ostrów", "1055"),
];

// Klasa A — podkarpacka (Jarosław II (Przemyśl)) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Jaroslaw_II__Przemysl_/
export const PKR_A_3: KlubDane[] = [
  k("Tęcza Kosienice", "Kosienice", "TK", "Stadion KS Tęcza Kosienice", "Kosienice", "1181"),
  k("GKS Orły", "Orły", "GO", "Stadion GKS Viking Orly", "Sportowa 1, Orły", "1169"),
  k("Fenix Leszno", "Leszno", "FL", "Boisko do piłki nożnej w Lesznie", "Balonowa 26, Leszno", "1170"),
  k("Biało-Czerwoni Kaszyce", "Kaszyce", "BCK", "Boisko TS Biało-Czerwoni", "Kaszyce 188, Kaszyce", "1172"),
  k("Korona Olszany", "Olszany", "KO", "Stadion LKS Korona Olszany", "Green Velo Wschodni Szlak Rowerowy, Olszany", "1176"),
  k("Granica Stubno", "Stubno", "GS", "Stadion Gminny", "Stubno 169", "977"),
  k("LKS Nakło", "Nakło", "LN", "Boisko LKS Nakło", "Nakło", "1320"),
  k("LKS Ujkowice", "Ujkowice", "LU", "Stadion Ujkowice", "Ujkowice 50", "1330"),
  k("Czarni Bolestraszyce", "Bolestraszyce", "CB", "KS Czarni Bolestraszyce", "Bolestraszyce 156b", "1322"),
  k("Grom Wyszatyce", "Wyszatyce", "GW", "Stadion LKS Grom Wyszatyce", "Wyszatyce 196B, Wyszatyce", "1174"),
  k("Bizon Medyka", "Medyka", "BM", "LKS Bizon Medyka", "Medyka 477", "1173"),
  k("Pogórze Dubiecko", "Dubiecko", "PD", "Stadion sportowy", "Dubiecko", "1171"),
  k("Żurawianka Żurawica", "Żurawica", "ŻŻ", "Stadion LKS Żurawianka", "Sportowa 35, Żurawica", "950"),
];

// Klasa A — podkarpacka (Jarosław III (Przeworsk)) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Jaroslaw_III__Przeworsk_/
export const PKR_A_4: KlubDane[] = [
  k("Wisełka Siennów", "Siennów", "WS", "Arena Siennów", "Siennów 100", "1187"),
  k("Cresovia Krzeczowice", "Krzeczowice", "CK", "Ludowy Klub Sportowy Cresovia Krzeczowice", "Krzeczowice", "1188"),
  k("Błyskawica Rozbórz", "Rozbórz", "BR", "Stadion Sportowy Ujezna", "Ujezna 227", "1339"),
  k("San Gorzyce", "Gorzyce", "SG", "Stadion LKS San Gorzyce", "Gorzyce 160", "1183"),
  k("Błyskawica Rożniatów", "Rożniatów-Kolonia", "BR2", "Rożniatów Arena", "Rożniatów-Kolonia 190", "1343"),
  k("Huragan Gniewczyna", "Gniewczyna", "HG", "Stadion LKS Huragan", "Gniewczyna Tryniecka 268", "975"),
  k("Orzeł II Przeworsk", "Przeworsk", "OP", "Stadion Lekkoatletyczny w Przeworsku", "Budowlanych 2, Przeworsk", "9108"),
  k("Nafta Gaz Jodłówka", "Jodłówka", "NGJ", "Boisko LKS Nafta Gaz Jodłówka", "Jodłówka 222", "1334"),
  k("Błękitni Grzęska", "Grzęska", "BG", "Stadion LKS \"Błękitni Grzęska\" BGarena", "Grzęska", "973"),
  k("GKS Majdan Sieniawski", "Majdan Sieniawski", "GMS", "Gminny Klub Sportowy Majdan", "Majdan Sieniawski", "1192"),
  k("Start Mirocin", "Mirocin", "SM", "Boisko LKS Start", "Mirocin 115", "1336"),
  k("GKS Zarzecze", "Zarzecze", "GZ", "Stadion Gminny w Zarzeczu", "Św. Jana Pawła II 9, Zarzecze", "8731"),
  k("Strumyk Hawłowice", "Hawłowice", "SH", "Stadion Strumyk Hawłowice", "Hawłowice", "1341"),
  k("Alabaster Łopuszka Wielka", "Łopuszka Wielka", "AŁW", "Alabaster Arena", "Łopuszka Wielka 19A", "1337"),
];

// Klasa A — podkarpacka (Jarosław IV (Lubaczów)) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Jaroslaw_IV__Lubaczow_/
export const PKR_A_5: KlubDane[] = [
  k("Gwiazda Wielkie Oczy", "Wielkie Oczy", "GWO", "Boisko LKS Gwiazda", "Wielkie Oczy", "1105"),
  k("LKS Miękisz Nowy", "Miękisz Nowy", "LMN", "Boisko Sportowe Miękisz Nowy", "Miękisz Nowy 44", "980"),
  k("Huragan Basznia Dolna", "Basznia Dolna", "HBD", "Boisko LKS Huragan", "Osiedle Sportowe, Basznia Dolna", "1098"),
  k("Ursus Dachnów", "Dachnów", "UD", "Ursus Arena", "Dachnów 268, Dachnów", "1109"),
  k("Zryw Młodów", "Młodów", "ZM", "Stadion LKS Zryw", "Sportowa 3, Młodów", "1103"),
  k("Graniczni Krowica", "Krowica", "GK", "Boisko LKS Graniczni", "Krowica Hołodowska", "1106"),
  k("Czarni Oleszyce", "Oleszyce", "CO", "Stadion Miejski", "Zamkowa 56, Oleszyce", "1099"),
  k("Piast Antoniki", "Antoniki", "PA", "Boisko Sportowe w Antonikach", "Antoniki 77", "1307"),
  k("Zalew Stary Lubliniec", "Stary Lubliniec", "ZSL", "Boisko LKS Zalew", "Osiedle, Stary Lubliniec", "1310"),
  k("Roztocze Narol", "Narol", "RN", "Stadion Sportowy w Narolu", "Sportowa 10, Narol", "1102"),
  k("Rolnik Wólka Krowicka", "Wólka Krowicka", "RWK", "Boisko LKS Rolnik", "Wólka Krowicka", "1317"),
  k("Juwenia Cieszanów", "Cieszanów", "JC", "Stadion MKS Juvenia", "Cieszanów", "1107"),
  k("Victoria Stary Dzików", "Stary Dzików", "VSD", "Stadion KS Victoria", "Stary Dzików", "1306"),
];

// Klasa A — podkarpacka (Krosno I) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Krosno_I/
export const PKR_A_6: KlubDane[] = [
  k("Grabowianka Grabówka", "Grabówka", "GG", "Boisko ULKS Grabowianka", "Grabówka", "991"),
  k("LKS Długie", "Długie", "LD", "Stadion sportowy", "Sanocka 90, Długie", "1072"),
  k("Górnik Grabownica Starzeńska", "Grabownica Starzeńska", "GGS", "Boisko GKS Górnik", "Grabownica Starzeńska 795B", "1275"),
  k("Cosmos Nowotaniec", "Nowotaniec", "CN", "Stadion LKS Cosmos", "Nowotaniec 118", "942"),
  k("LKS Płowce/Stróże Małe", "Małe", "LPM", "Boisko piłkarskie", "Płowce", "1273"),
  k("Lotniarz Bezmiechowa", "Bezmiechowa", "LB", "Stadion LKS Lotniarz Bezmiechowa", "Bezmiechowa 7", "1266"),
  k("LKS Pisarowce", "Pisarowce", "LP", "Stadion LKS Pisarowce", "Pisarowce 233", "985"),
  k("Victoria Pakoszówka", "Pakoszówka", "VP", "Stadion sportowy Pakoszówka", "Pakoszówka 1", "1264"),
  k("Sanovia Lesko", "Lesko", "SL", "Stadion Miejski", "Aleje Jana Pawła II 1a, Lesko", "1067"),
  k("Szarotka Nowosielce", "Nowosielce", "SN", "Stadion LKS Szarotka Nowosielce", "Heleny Gniewosz 104, Nowosielce", "1080"),
  k("LKS Izdebki", "Izdebki", "LI", "Stadion LKS Izdebki", "Izdebki 1a", "1069"),
  k("Szarotka Uherce", "Uherce", "SU", "Stadion LKS Szarotka Uherce", "Uherce Mineralne 126", "998"),
  k("Gimball Tarnawa", "Tarnawa", "GT", "Gminne Centrum Rekreacj", "Tarnawa Dolna 242", "7196"),
  k("Orion Pielnia", "Pielnia", "OP", "Stadion Sportowy KS Orion Pielnia", "Parkowa 6, Pielnia", "1077"),
  k("Remix Niebieszczany", "Niebieszczany", "RN", "Stadion Sportowy w Niebieszczanach", "Niebieszczany 493", "1271"),
];

// Klasa A — podkarpacka (Krosno II) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Krosno_II/
export const PKR_A_7: KlubDane[] = [
  k("Karpaty Krosno", "Krosno", "KK", "Stadion KS Karpaty", "Legionów 1, Krosno", "294"),
  k("Karpaty Klimkówka", "Klimkówka", "KK2", "Stadion GLKS Karpaty", "Osiedlowa 3, Klimkówka", "1078"),
  k("LKS Górki", "Górki", "LG", "Boisko LKS Górki", "Górki 3a", "1305"),
  k("LKS Wzdów", "Wzdów", "LW", "Boisko sportowe Wzdów", "Wzdów 204", "6006"),
  k("LKS Haczów", "Haczów", "LH", "Stadion sportowy Haczów", "Haczów 89", "1070"),
  k("Burza Rogi", "Rogi", "BR", "Stadion LUKS Burza Rogi", "ks. Henryka Domino 1, Rogi", "999"),
  k("Tęcza Zręcin", "Zręcin", "TZ", "Stadion LKS Tęcza Zręcin", "Cmentarna 2, Zręcin", "1095"),
  k("Kotwica Korczyna", "Korczyna", "KK3", "Stadion Kotwica Korczyna", "Sportowa, Korczyna", "996"),
  k("Płomień Zmiennica", "Zmiennica", "PZ", "Stadion LKS Płomień Zmiennica", "Zmiennica", "1066"),
  k("LKS Lubatówka", "Lubatówka", "LL", "Stadion LKS Lubatówka", "Lubatówka 1", "1297"),
  k("LKS Lubatowa", "Lubatowa", "LL2", "Stadion LKS Lubatowa", "Lubatowa 291", "1292"),
  k("Iskra Przysietnica", "Przysietnica", "IP", "Boisko LKS Iskra", "Przysietnica 882b", "997"),
  k("LKS Głowienka", "Głowienka", "LG2", "Boisko LKS Głowienka", "Na Jaworze 1, Głowienka", "990"),
  k("Sokół Domaradz", "Domaradz", "SD", "Stadion MKS \"Sokół\" Domaradz", "Domaradz 345", "1299"),
  k("Beskid Posada Górna", "Posada Górna", "BPG", "Stadion piłkarski LUKS Beskid Posada Górna", "3 Maja 9a, Posada Górna", "6001"),
];

// Klasa A — podkarpacka (Krosno III) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Krosno_III/
export const PKR_A_8: KlubDane[] = [
  k("Sparta Osobnica", "Osobnica", "SO", "Stadion LKS Sparta Osobnica", "Osobnica 1052", "1279"),
  k("LKS Skołyszyn", "Skołyszyn", "LS", "Stadion piłkarski w Skołyszynie", "Skołyszyn", "989"),
  k("Orzeł Lubla", "Lubla", "OL", "Stadion w Lubli", "Lubla 150", "1083"),
  k("Zorza Łęki Dukielskie", "Łęki Dukielskie", "ZŁD", "Boisko LKS Zorza", "Łęki Dukielskie", "1284"),
  k("GKS Zarzecze-Dębowiec", "Dębowiec", "GZD", "Stadion GKS Zarzecze-Dębowiec", "Dębowiec 55", "1092"),
  k("Jasiołka Świerzowa", "Świerzowa", "JŚ", "Boisko LKS Jasiołka", "Sportowa 24, Świerzowa", "5986"),
  k("Sobniów Jasło", "Jasło", "SJ", "Boisko OKS Sobniów", "Floriańska 170, Jasło", "1091"),
  k("Czarni 1910 II Jasło", "Jasło", "CJ", "Stadion Miejski MOSiR", "Śniadeckich 15, Jasło", "1280"),
  k("Czardasz Osiek Jasielski", "Osiek Jasielski", "COJ", "Obiekty sportowe w Osieku Jasielskim", "Osiek Jasielski 217", "7391"),
  k("Guzikówka Krosno", "Krosno", "GK", "Stadion Sportowy Guzikówka Krosno", "Adama Ostaszewskiego 7, Krosno", "1301"),
  k("Polonia Kopytowa", "Kopytowa", "PK", "Stadion Polonia Kopytowa", "Kopytowa", "1090"),
  k("Wisłoka Nowy Żmigród", "Nowy Żmigród", "WNŻ", "Stadion Piłkarski w Nowym Żmigrodzie", "Młynówka 1, Nowy Żmigród", "1082"),
  k("Orzeł Bieździedza", "Bieździedza", "OB", "Stadion LKS ORZEŁ Bieździedza", "Bieździadka", "1081"),
];

// Klasa A — podkarpacka (Rzeszów I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Rzeszow_I/
export const PKR_A_9: KlubDane[] = [
  k("Zimowit Rzeszów", "Rzeszów", "ZR", "Słocina Arena", "Stanisława Gliwy 1, Rzeszów", "1205"),
  k("Novi Nosówka", "Nosówka", "NN", "Stadion \"Novi\" Nosówka", "Nosówka 66a", "6159"),
  k("GKS Niebylec", "Niebylec", "GN", "Stadion GKS Aramix Niebylec", "Niebylec 11", "6724"),
  k("Victoria Budy Głogowskie", "Budy Głogowskie", "VBG", "Arena Victoria", "Budy Głogowskie 527", "1206"),
  k("Czarni Czudec", "Czudec", "CC", "Stadion LKS Czarni Czudec", "Czudec 61", "1207"),
  k("Grunwald Budziwój", "Budziwój", "GB", "Boisko SP Grunwald", "Studzianki, Budziwój", "6125"),
  k("Junak Słocina Rzeszów", "Rzeszów", "JSR", "Słocina Arena", "Stanisława Gliwy 1, Rzeszów", "6160"),
  k("LKS Trzebownisko", "Trzebownisko", "LT", "Stadion LKS Trzebownisko", "Trzebownisko 979", "1015"),
  k("Orzeł Wysoka Głogowska", "Wysoka Głogowska", "OWG", "Stadion Wysoka Głogowska klubu 'Orzeł'", "Stadionowa 2, Wysoka Głogowska", "6133"),
  k("Płomyk Lutoryż", "Lutoryż", "PL", "Stadion LKS Płomyk Lutoryż", "DK19, Lutoryż", "6121"),
  k("Korona Rzeszów", "Rzeszów", "KR", "Stadion KS Korona", "Hrabiego Alfreda Potockiego 9, Rzeszów", "1201"),
  k("Trzcianka Trzciana", "Trzciana", "TT", "Stadion w Trzcianie", "Trzciana 192A", "6132"),
  k("Resovia II", "Rzeszów", "R", "Stadion Resovii", "Wyspiańskiego 22, Rzeszów", "943"),
  k("Diament Pstrągowa", "Pstrągowa", "DP", "LKS Diament Pstrągowa", "Pstrągowa 105", "6162"),
];

// Klasa A — podkarpacka (Rzeszów II (Łańcut)) (15) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Rzeszow_II__Lancut_/
export const PKR_A_10: KlubDane[] = [
  k("Crasnovia Krasne", "Krasne", "CK", "Crasnovia Arena", "Krasne 524a", "951"),
  k("Dynovia Dynów", "Dynów", "DD", "Stadion w Dynovie", "ks. Józefa Ożoga 11, Dynów", "1005"),
  k("Iskra Jawornik Polski", "Jawornik Polski", "IJP", "Stadion sportowy", "Sportowa 67, Jawornik Polski", "1153"),
  k("Astra Medynia Głogowska", "Pogwizdów", "AMG", "Stadion KS Astra", "Pogwizdów 308", "1013"),
  k("Sawa Sonina", "Sonina", "SS", "Stadion LKS Sawa", "Sonina 251b", "1003"),
  k("Stal II Łańcut", "Łańcut", "SŁ", "Stadion Miejski MOSiR w Łańcucie", "Romualda Traugutta 11, Łańcut", "8132"),
  k("KS Dąbrówki", "Dąbrówki", "KD", "Stadion KS Dąbrówki", "Dąbrówki 262a", "1009"),
  k("Stobierna-Krzywe Stobierna", "Stobierna", "SKS", "Stadion w Stobiernej", "Stobierna 1, Stobierna", "6108"),
  k("Jawor Krzemienica", "Krzemienica", "JK", "Stadion LKS Jawor", "Krzemienica 617A", "1152"),
  k("Markovia Markowa", "Markowa", "MM", "Stadion w Markowej", "Markowa 1491, Markowa", "6156"),
  k("Grodziszczanka Grodzisko Dolne", "Grodzisko Dolne", "GGD", "Stadion LKS Grodziszczanka", "Grodzisko Górne 489a", "1012"),
  k("Plantator Nienadówka", "Nienadówka", "PN", "Boisko KS Plantator", "Nienadówka 686", "1163"),
  k("Polonia Hyżne", "Hyżne", "PH", "Boisko LKS Tatyna", "Dylągówka", "6111"),
  k("KS Pawłokoma", "Pawłokoma", "KP", "Stadion Sportowy KS Pawłokoma", "Pawłokoma 24", "9050"),
  k("Grom Handzlówka", "Handzlówka", "GH", "Stadion Klubu Sportowego \"GROM SZiK\" Handzlówka", "Handzlówka 198, Handzlówka", "1154"),
];

// Klasa A — podkarpacka (Rzeszów III (Mielec)) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Rzeszow_III__Mielec_/
export const PKR_A_11: KlubDane[] = [
  k("Czarni Trześń", "Trześń", "CT", "Stadion Sportowy", "Trześń 74, Trześń", "1139"),
  k("Dromader Chrząstów", "Chrząstów", "DC", "Stadion sportowy w Chrząstowie", "Pojemność, Chrząstów", "6152"),
  k("Błękitni Siedlanka", "Siedlanka", "BS", "Stadion LKS Błękitni", "Siedlanka 192a", "6072"),
  k("Kolorado Wola Chorzelowska", "Wola Chorzelowska", "KWC", "EuroBoisko KS Kolorado", "Wola Chorzelowska 56B", "6091"),
  k("Strażak Grochowe", "Grochowe", "SG", "Centrum Treningowe Tuszów", "Tuszów Narodowy 363", "7862"),
  k("Zacisze Trześń", "Trześń", "ZT", "Stadion Sportowy", "Trześń 74, Trześń", "6077"),
  k("LKS Babicha", "Babicha", "LB", "Stadion Babicha", "Babicha 62", "1149"),
  k("KS II Radomyślanka", "Radomyśl Wielki", "KR", "Stadion Miejski", "Kościuszki 25, Radomyśl Wielki", "9052"),
  k("Werynianka Werynia", "Werynia", "WW", "Stadion w Weryni Artbud Werynianka Werynia", "DW75, Werynia", "6075"),
  k("Start Wola Mielecka", "Wola Mielecka", "SWM", "Boisko Sportowe w Woli Mieleckiej", "Wola Mielecka 405", "964"),
  k("Potok Dobrynin", "Dobrynin", "PD", "KS Potok Dobrynin", "Potok Dobrynin 214", "6086"),
  k("Złotniczanka Złotniki", "Złotniki", "ZZ", "Ludowy Klub Sportowy Złotniczanka Złotniki", "Złotniki 265", "6092"),
  k("Tempo Cmolas", "Cmolas", "TC", "Boisko KS Tempo", "Cmolas 630", "1138"),
  k("LKS Dębiaki", "Dębiaki", "LD", "Stadion LKS Dębiaki", "Dębiaki 60", "6097"),
];

// Klasa A — podkarpacka (Stalowa Wola I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Stalowa_Wola_I/
export const PKR_A_12: KlubDane[] = [
  k("OKS Wielowieś Tarnobrzeg", "Wielowieś", "OWT", "Boisko OKS Wielowieś", "Grobla, Wielowieś", "6167"),
  k("LZS Żabno", "Żabno", "LŻ", "Stadion Miejski", "Świętego Jana 1, Żabno", "1118"),
  k("Jeziorak Chwałowice", "Chwałowice", "JC", "Stadion Sportowy Jeziorak Chwałowice", "Chwałowice 180", "1110"),
  k("Płomień Trześń", "Trześń", "PT", "Stadion LZS Płomień Trześń", "Wesoła, Trześń", "6049"),
  k("KP Zarzecze", "Zarzecze", "KZ", "Stadion KP Zarzecze", "Adama Mickiewicza 24, Zarzecze", "1032"),
  k("San Stalowa Wola", "Stalowa Wola", "SSW", "Stadion PKS SAN", "Janusza Kusocińskiego, Stalowa Wola", "6048"),
  k("KS Żupawa", "Żupawa", "KŻ", "Stadion piłkarski KS Żupawa", "Sportowa bn, Żupawa", "6057"),
  k("Bukowa Jastkowice", "Jastkowice", "BJ", "Boisko LZS Bukowa", "Sosnowa 8, Jastkowice", "1020"),
  k("San Kłyżów", "Kłyżów", "SK", "Stadion GZS San", "Strażacka 1a, Kłyżów", "1030"),
  k("Junior Zakrzów", "Zakrzów", "JZ", "Boisko UOKS Junior", "Łąkowa, Tarnobrzeg-Zakrzów", "6061"),
  k("Koniczynka Ocice", "Ocice", "KO", "Stadion Sportowy Koniczynka Ocice", "Ocicka 100, Tarnobrzeg", "6066"),
  k("LZS Tarnowska Wola", "Tarnowska Wola", "LTW", "LZS Tarnowska Wola", "Tarnowska Wola 241", "1119"),
  k("Wisan Skopanie", "Skopanie", "WS", "KS Wisan Skopanie", "Skopanie", "1025"),
  k("LZS Jadachy", "Jadachy", "LJ", "Boisko LZS Jadachy", "Jadachy 380", "1113"),
];

// Klasa A — podkarpacka (Stalowa Wola II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_A/Stalowa_Wola_II/
export const PKR_A_13: KlubDane[] = [
  k("Jodła Przychojec", "Przychojec", "JP", "Boisko LKS Jodła", "Przychojec 170", "6028"),
  k("Pogoń II Leżajsk", "Leżajsk", "PL", "Stadion MOSiR", "Sportowa 1, Leżajsk", "9266"),
  k("Retman Ulanów", "Ulanów", "RU", "Stadion MGKS Retman", "Bieliniecka 1, Ulanów", "1129"),
  k("Czarni Sójkowa", "Sójkowa", "CS", "Boisko Czarni Sójkowa", "DW861, Sójkowa", "6042"),
  k("Sokół Hucisko", "Hucisko", "SH", "Boisko KS Sokół Hucisko", "bn, Hucisko", "6035"),
  k("LKS Brzyska Wola", "Brzyska Wola", "LBW", "Stadion LKS Brzyska Wola", "Brzyska Wola 168", "1137"),
  k("Azalia Wola Zarczycka", "Wola Zarczycka", "AWZ", "Stadion PUKS Azalia", "Wola Zarczycka 129", "1126"),
  k("Milenium Bieliny", "Bieliny", "MB", "Stadion Sportowy Milenium Bieliny", "Świętego Wojciecha bn, Bieliny", "6046"),
  k("Rotunda Krzeszów", "Krzeszów", "RK", "Stadion Sportowy Rotunda Krzeszów", "Mostowa 6, Krzeszów", "1124"),
  k("Victoria Giedlarowa", "Giedlarowa", "VG", "Stadion Sportowy \"Pod Lasem\"", "Giedlarowa 388", "6031"),
  k("GKS Groble", "Groble", "GG", "Stadion GKS Groble", "bn, Groble", "8668"),
  k("KS Podwolina", "Podwolina", "KP", "Klub Sportowy Podwolina", "Dąbrowskiego 45, Podwolina", "1029"),
  k("Grabniak Hucisko", "Hucisko", "GH", "Hucisko Arena", "Hucisko, Hucisko", "6043"),
  k("Górnovia Górno", "Górno", "GG2", "WKS Górnovia Górno", "Sportowa bn, Górno", "1016"),
];

// Klasa B — podkarpacka (Dębica I) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Debica_I/
export const PKR_B_1: KlubDane[] = [
  k("Lechia II Sędziszów Małopolski", "Sędziszów Małopolski", "LSM", "Stadion MLKS Lechia", "Sportowa 32, Sędziszów Małopolski", "7859"),
  k("Plon Klęczany", "Klęczany", "PK", "LKS Plon Klęczany", "Pojemność, Klęczany", "1203"),
  k("KS Bystrzyca", "Olchowa", "KB", "Stadion LKS Olchovia", "Olchowa 92", "7387"),
  k("LKS Brzeźnica", "Brzeźnica", "LB", "Stadion w Brzeźnicy", "Dębicka DW985, Brzeźnica", "1211"),
  k("Strażak Lubzina", "Lubzina", "SL", "Stadion sportowy", "Strażacka 117A, Lubzina", "1046"),
  k("Piast Wolica Piaskowa", "Wolica Piaskowa", "PWP", "Stadion MLKS Lechia", "Sportowa 32, Sędziszów Małopolski", "1217"),
  k("Borkovia Borek Wielki", "Borek Wielki", "BBW", "Stadion Piłkarski w Borku Wielkim", "ul. Borkowska, 39-120 Sędziszów Młp 212, Borek Wielki", "1214"),
  k("Sokół Krzywa (Podkarpackie)", "Krzywa", "SK", "Stadion \"Sokół Krzywa \"", "Krzywa 124d", "1043"),
  k("LZS Mała", "Mała", "LM", "Stadion LZS Mała", "bn, Mała", "1222"),
  k("Olimpia Nockowa", "Nockowa", "ON", "Olimpia Nockowa Stadium", "bn, Nockowa", "1219"),
];

// Klasa B — podkarpacka (Dębica II) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Debica_II/
export const PKR_B_2: KlubDane[] = [
  k("LKS Zasów-Mokre", "Zasów", "LZM", "Boisko LKS Zasów - Mokre", "Zasów 207", "1234"),
  k("TS Jodłowa", "Jodłowa", "TJ", "Stadion Gminny w Jodłowej", "Jodłowa 275", "9046"),
  k("Baszta Zawada", "Zawada", "BZ", "Gminny Stadion Piłkarski \"BASZTA\"", "bn, Zawada", "1223"),
  k("LKS II Pustków", "Pustków", "LP", "Boisko LKS Pustków", "Pustków 385A", "1040"),
  k("LKS Stasiówka", "Stasiówka", "LS", "Stadion LKS Stasiówka", "39-200 Stasiówka 35, Stasiówka", "1215"),
  k("Dąb Żdżary", "Żdżary", "DŻ", "Boisko Ludowy Klub Sportowy Dąb Żdżary", "bn, Żdżary", "1231"),
  k("Kamieniarz II Golemki", "Golemki", "KG", "Stadion LKS Czarnovia", "Konarskiego 23, Czarna", "7389"),
  k("LKS Wiewiórka", "Wiewiórka", "LW", "Boisko LKS Wiewiórka", "Wiewiórka 152a", "1230"),
  k("LKS Łęki Górne", "Łęki Górne", "LŁG", "Dulcza Arena Łęki Górne", "Łęki Górne 196a", "1041"),
  k("Dragon Korzeniów", "Korzeniów", "DK", "Stadion Dragon Korzeniów", "bn, Korzeniów", "1226"),
];

// Klasa B — podkarpacka (Jarosław I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Jaroslaw/
export const PKR_B_3: KlubDane[] = [
  k("Victoria Kidałowice", "Kidałowice", "VK", "Stadion Victoria Kidałowice-Widna Góra", "Kidałowice", "1240"),
  k("KS Węgierka", "Węgierka", "KW", "Stadion Piłkarski", "Węgierska 99A, Węgierka", "1056"),
  k("Syrenka Roźwienica", "Roźwienica", "SR", "Stadion GKS", "Roźwienica 34", "979"),
  k("Wesoła Zadąbrowie", "Zadąbrowie", "WZ", "LKS Wesoła Zadąbrowie", "Zadąbrowie 86A", "1167"),
  k("Strażak Sośnica", "Sośnica", "SS", "Boisko sportowe KS Strażak Sośnica", "Sportowa 2, Sośnica", "1242"),
  k("KS Pro-100 Wietlin", "Wietlin", "KPW", "Boisko KS Wietlin", "Wietlin", "6164"),
  k("Szkło Młyny", "Młyny", "SM", "Stadion sportowy Szkło Młyny", "bn, Młyny", "1259"),
  k("Tęcza Jankowice", "Jankowice", "TJ", "Boisko sportowe LKS Tęcza Jankowice", "bn, Jankowice", "1243"),
  k("LKS Duńkowice", "Duńkowice", "LD", "Stadion Sportowy LKS Duńkowice", "bn, Duńkowice", "1052"),
  k("LKS Munina", "Munina", "LM", "Stadion Munina", "Sportowa 1, Munina", "10016"),
  k("Przedmieście Jarosław", "Jarosław", "PJ", "Boisko sportowe w Jarosławiu", "Burmistrza Jerzego Matusza 14, Jarosław", "1248"),
  k("Łazowianka Łazy (Podkarpackie)", "Łazy", "ŁŁ", "Stadion Miejski", "Wiejska 1, Łazy (k. Zawiercia)", "1258"),
  k("Sanovia Michałówka", "Michałówka", "SM2", "Stadion Sanovia Michałówka", "Michałówka 81a", "1062"),
  k("Olimpia Boratyn", "Boratyn", "OB", "Stadion LKS Dąb Dobkowice", "Dobkowice 208"),
];

// Klasa B — podkarpacka (Krosno I) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Krosno_I/
export const PKR_B_4: KlubDane[] = [
  k("Osława Zagórz", "Zagórz", "OZ", "Stadion MKS \"Osława\" Zagórz", "Zahariasiewicza 13, Zagórz", "6007"),
  k("Juventus Poraż", "Poraż", "JP", "Stadion LKS Juventus Poraż", "Karpacka 47, Poraż", "1265"),
  k("Bieszczady Jankowce", "Jankowce", "BJ", "Stadion sportowy", "Jankowce 105", "6009"),
  k("Pogórze Srogów Górny", "Srogów Górny", "PSG", "Stadion Pogórze Srogów Górny", "bn, Srogów Górny", "1268"),
  k("Zalew Myczkowce", "Myczkowce", "ZM", "Boisko sportowe w Myczkowcach", "Myczkowce 95", "6014"),
  k("Leśnik Baligród", "Baligród", "LB", "Stadion Sportowy Baligród", "Plac Wolności bn, Baligród", "995"),
  k("ULKS Czerteż", "Czerteż", "UC", "Stadion w Czerteżu", "bn, Czerteż", "1276"),
  k("LKS Czaszyn", "Czaszyn", "LC", "Klub Sportowy LKS Czaszyn", "Starowiejska 4, Czaszyn", "1277"),
  k("Gabry Łukowe", "Łukowe", "GŁ", "Boisko sportowe Łukowe", "Łukowe 23", "6012"),
  k("San Mrzygłód", "Mrzygłód", "SM", "Boisko sportowe w Mrzygłodzie", "Mrzygłód 133", "8501"),
  k("Otryt Lutowiska", "Lutowiska", "OL", "Boisko Otryt Lutowiska", "Lutowiska 14", "1274"),
  k("Nelson Polańczyk", "Polańczyk", "NP", "Stadion Sportowy w Polańczyku", "Równa bn, Polańczyk", "1079"),
];

// Klasa B — podkarpacka (Krosno II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Krosno_II/
export const PKR_B_5: KlubDane[] = [
  k("Górnik II Strachocina", "Strachocina", "GS", "Stadion LKS Górnik", "Strachocina", "994"),
  k("Orzeł Bażanówka", "Bażanówka", "OB", "Stadion piłkarski LKS „Orzeł” Bażanówka", "Bażanówka 102", "1073"),
  k("LKS Hłudno", "Hłudno", "LH", "Stadion piłkarski LKS Hłudno", "Hłudno 93", "6002"),
  k("Bukowianka Bukowsko", "Bukowsko", "BB", "Stadion LKS Bukowianka", "Bukowsko", "1076"),
  k("Victoria Niebocko", "Niebocko", "VN", "Stadion LKS Victoria", "Pojemność, Niebocko", "6004"),
  k("LKS Golcowa", "Golcowa", "LG", "Stadion Golcowa", "Golcowa 27a", "1267"),
  k("LKS Wesoła", "Wesoła", "LW", "Stadion piłkarski LKS Wesoła", "Wesoła 49", "5999"),
  k("Orkan Markowce", "Markowce", "OM", "Stadion \"Orkan\" Markowce", "Markowce 29", "6008"),
  k("Zgoda II Zarszyn", "Zarszyn", "ZZ", "Boisko LKS Zarszyn", "Sportowa 5, Posada Zarszyńska", "1068"),
  k("LKS Odrzechowa", "Odrzechowa", "LO", "LKS Odrzechowa", "Szkolna 1, Odrzechowa", "5997"),
  k("Jutrzenka Jaćmierz", "Jaćmierz", "JJ", "Boisko sportowe w Jaćmierzu", "Jaćmierz 2045R", "6741"),
  k("Tytan Konieczkowa", "Konieczkowa", "TK", "Destylator Arena", "Konieczkowa 73", "9256"),
  k("Zryw Dydnia", "Dydnia", "ZD", "Stadion LKS Zryw", "Dydnia 221", "6003"),
  k("Orły Jabłonka", "Jabłonka", "OJ", "Stadion LKS Victoria", "Pojemność, Niebocko", "6010"),
];

// Klasa B — podkarpacka (Krosno III) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Krosno_III/
export const PKR_B_6: KlubDane[] = [
  k("Cisy Jabłonica Polska", "Jabłonica Polska", "CJP", "Stadion piłkarski Cisy Jabłonica Polska", "Jabłonica Polska", "6018"),
  k("Jasiołka Jaśliska", "Jaśliska", "JJ", "Stadion Sportowy w Jaśliskach", "Jaśliska 170a", "1300"),
  k("LKS Głębokie", "Głębokie", "LG", "Stadion sportowy w Głębokich", "bn, Głębokie", "1303"),
  k("Orzeł Pustyny", "Pustyny", "OP", "Stadion LKS ORZEŁ Pustyny", "DK19, Pustyny", "5988"),
  k("Wisłok Krościenko Wyżne", "Krościenko Wyżne", "WKW", "Boisko GOSiR", "Sportowa 17, Krościenko Wyżne", "6163"),
  k("Błękitni Jasienica Rosielna", "Jasienica Rosielna", "BJR", "Stadion Sportowy w Jasienicy Rosielnej", "Jasienica Rosielna 331", "1075"),
  k("Florian Rymanów-Zdrój", "Rymanów-Zdrój", "FRZ", "Stadion Sportowy KS \"Florian\" Rymanów Zdrój - Deszno", "Szkolna 2, Rymanów-Zdrój", "1302"),
  k("JKS Jasionów", "Jasionów", "JJ2", "Boisko JKS Jasionów", "Jasionów 263", "1294"),
  k("Orzeł Milcza", "Milcza", "OM", "Stadion Orzeł Milcza", "Ogrodowa bn, Milcza", "6019"),
  k("Iskra Iskrzynia", "Iskrzynia", "II", "Stadion piłkarski KS \"Iskra\" Iskrzynia", "Podkarpacka 15, Iskrzynia", "5990"),
  k("Dwór Kombornia", "Kombornia", "DK", "Stadion KKS Dwór Kombornia", "Dworska 50, Kombornia", "1085"),
  k("Iskra Wróblik Szlachecki", "Wróblik Szlachecki", "IWS", "Stadion piłkarski Iskra Wróblik Szlachecki", "Kwiatowa 4, Wróblik Szlachecki", "6743"),
  k("LKS Trześniów", "Trześniów", "LT", "Ludowy Klub Sportowy \"Sokół\" Trześniów", "DW887, Trześniów", "5998"),
];

// Klasa B — podkarpacka (Krosno IV) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Krosno_IV/
export const PKR_B_7: KlubDane[] = [
  k("Orzeł Faliszówka", "Faliszówka", "OF", "Stadion Orzeł Faliszówka", "Faliszówka", "1088"),
  k("Rędzinianka Wojaszówka", "Wojaszówka", "RW", "Stadion sportowy Wojaszówka", "Wojaszówka b/n, Wojaszówka", "1283"),
  k("Huragan Jasionka", "Jasionka", "HJ", "Stadion LKS-u Jasionka", "Jasionka 309A", "1295"),
  k("LKS Brzezówka", "Brzezówka", "LB", "Stadion LKS Brzezówka", "bn, Brzezówka", "5985"),
  k("Iwonka II Iwonicz", "Iwonicz", "II", "Stadion Sportowy Iwonka Iwonicz", "Zagrodniki 18a, Iwonicz", "10019"),
  k("Piastovia Miejsce Piastowe", "Miejsce Piastowe", "PMP", "Stadion sportowy Miejsce Piastowe", "Dworska 43, Miejsce Piastowe", "7630"),
  k("Nafta Chorkówka", "Chorkówka", "NC", "Kompleks Boisk Sportowych", "Chorkówka 175", "1304"),
  k("Iwełka Iwla", "Iwla", "II2", "Stadion w Iwli", "Iwla 36A", "5996"),
  k("Victoria Kobylany", "Kobylany", "VK", "Stadion LKS Victoria Kobylany", "Kobylany 178", "1093"),
  k("Nurt Potok", "Potok", "NP", "Stadion Nurt Stadion Nurt Potok", "bn, Potok", "5983"),
  k("Pasja Krosno", "Krosno", "PK", "Stadion Sportowy Guzikówka Krosno", "Adama Ostaszewskiego 7, Krosno"),
  k("Rotar Węglówka", "Węglówka", "RW2", "Boisko sportowe Węglówka", "Węglówka 106", "5992"),
  k("LKS Łęki Strzyżowskie", "Łęki Strzyżowskie", "LŁS", "Stadion LKS Łęki Strzyżowskie", "Łęki Strzyżowskie 328", "1352"),
];

// Klasa B — podkarpacka (Krosno V) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Krosno_V/
export const PKR_B_8: KlubDane[] = [
  k("Gaudium Łężyny", "Łężyny", "GŁ", "Stadion Sportowy Łężyny", "bn, Łężyny", "1084"),
  k("Tajfun Łubno Szlacheckie", "Łubno Szlacheckie", "TŁS", "Stadion Narodowy LKS Tajfun Łubno TAJFUN GUROM", "Łubno Szlacheckie 79", "1347"),
  k("Standart Święcany", "Święcany", "SŚ", "Stadion Standart Święcany,,STANDART ARENA''", "Święcany 19", "1357"),
  k("Liwocz Brzyska", "Brzyska", "LB", "Stadion Sportowy Liwocz Arena", "Brzyska 1", "1285"),
  k("Jasiołka Szebnie", "Szebnie", "JS", "Boisko LKS Jasiółka", "Szebnie 222", "5984"),
  k("Zorza 03 Łubienko", "Łubienko", "ZŁ", "Stadion Piłkarski Zorza 03 Łubienko", "bn, Łubienko", "1290"),
  k("Orły Pstrągówka", "Pstrągówka", "OP", "Strażacki Klub Sportowy \" Orły Pstrągówka \"", "bn, Pstrągówka", "7636"),
  k("GKS II Zarzecze-Dębowiec", "Dębowiec", "GZD", "Stadion GKS Zarzecze-Dębowiec", "Dębowiec 55", "8502"),
  k("LKS Warzyce", "Warzyce", "LW", "Onion Arena LKS Warzyce", "bn, Warzyce", "1350"),
  k("Wisłoka Błażkowa", "Błażkowa", "WB", "Legendarny Stadion Piłkarski w Błażkowej", "bn, Błażkowa", "1351"),
  k("Jasiołka Hankówka-Brzyszczki", "Hankówka", "JHB", "Boisko i szatnia klubu Jasiołka Hankówka - Brzyszczki", "Rzemieślnicza bn, Jasło", "1288"),
  k("Dragon Glinik Nowy", "Nowy", "DGN", "Dragon Nowy Glinik Stadion", "Nowy Glinik 153", "1278"),
];

// Klasa B — podkarpacka (Jarosław II (Przemyśl)) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Przemysl__Jaroslaw_II_/
export const PKR_B_9: KlubDane[] = [
  k("KS II Arłamów", "Arłamów", "KA", "Boisko piłkarskie", "ARŁAMÓW 1", "10021"),
  k("LKS Olszynka", "Olszynka", "LO", "Stadion T.S. Biało-Czerwoni Kaszyce", "Kaszyce k Jaroslawia 188"),
  k("Wiar Huwniki", "Huwniki", "WH", "Stadion piłkarski w Huwnikach", "Huwniki 127", "1321"),
  k("San Hureczko", "Hureczko", "SH", "Boisko do piłki nożnej San Hureczko", "Hureczko 94B", "1168"),
  k("LKS Niziny", "Niziny", "LN", "Stadion Sportowy LKS Niziny", "bn, Niziny", "6142"),
  k("Unia Fredropol", "Fredropol", "UF", "Boisko UKS Unia", "Fredropol", "1177"),
  k("Wiar Sierakośce", "Sierakośce", "WS", "Boisko WKS Wiar Sierakośce", "Sierakośce 60"),
  k("Korona Trójczyce", "Trójczyce", "KT", "Stadion Sportowy w Trójczycach", "Trójczyce", "1328"),
  k("Czuwaj II Przemyśl", "Przemyśl", "CP", "Stadion KS Czuwaj", "22 Stycznia 6, Przemyśl", "978"),
  k("Walawianka Walawa", "Walawa", "WW", "Stadion Sportowy w Walawie", "bn, Walawa", "1326"),
  k("LKS Batycze", "Batycze", "LB", "Stadion LKS Batycze", "bn, Batycze", "1318"),
  k("Artmax Pikulice", "Pikulice", "AP", "Stadion Sportowy Piasta Miłocice", "Kurkowa, Pikulice", "1325"),
  k("Cresovia Kalników", "Kalników", "CK", "Stadion LKS Cresovia Kalników", "Kalników", "1332"),
  k("Rada Orzechowce", "Orzechowce", "RO", "Stadion Rada Orzechowce", "bn, Orzechowce", "1323"),
];

// Klasa B — podkarpacka (Jarosław III (Przeworsk)) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Przeworsk__Jaroslaw_III_/
export const PKR_B_10: KlubDane[] = [
  k("Zorza Jagiełła", "Jagiełła", "ZJ", "Stadion LKS Zorza Jagiełła", "bn, Jagiełła", "1182"),
  k("Wisłoczanka Tryńcza", "Tryńcza", "WT", "Stadion sportowy", "Tryńcza 0, Tryńcza", "1186"),
  k("Piast Nowosielce", "Nowosielce", "PN", undefined, undefined, "1194"),
  k("Błękitni Wierzbna", "Wierzbna", "BW", "Stadion sportowy LKS Błękitni Wierzbna", "bn, Wierzbna", "1244"),
  k("Wisłok Świętoniowa", "Świętoniowa", "WŚ", "Stadion Wisłok Świętoniowa", "bn, Świętoniowa", "1193"),
  k("Żuraw Żurawiczki", "Żurawiczki", "ŻŻ", "Żurawiczki Arena", "Żurawiczki 116", "1190"),
  k("KS Kisielów", "Kisielów", "KK", "Stadion Sportowy KS Kisielów", "bn, Kisielów", "6169"),
  k("Iskra Cieszacin Wielki", "Cieszacin Wielki", "ICW", "Boisko sportowe LKS \"ISKRA\" Cieszacin Wielki", "201 e, Cieszacin Wielki", "1059"),
  k("Gacovia Gać", "Gać", "GG", "Stadion Sportowy KS Sokół Sietesz", "bn, Sietesz", "1333"),
  k("KS Pełnatycze", "Pełnatycze", "KP", "STADION PEŁNATYCZE", "Pełnatycze 18"),
  k("PKS UNUM Babice", "Babice", "PUB", "Stadion w Babicach", "bn, Babice", "1191"),
  k("Huragan Rozbórz Długi", "Rozbórz Długi", "HRD", "Stadion Huragan Rozbórz Długi", "Rozbórz Długi 161", "1249"),
  k("Błękitni Maćkówka", "Maćkówka", "BM", "Stadion LKS Błękitni Maćkówka", "bn, Maćkówka", "1338"),
  k("Wojak Kramarzówka", "Kramarzówka", "WK", "Stadion \"Wojak Kramarzówka\"", "101 b, Kramarzówka", "6730"),
];

// Klasa B — podkarpacka (Jarosław IV (Lubaczów)) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Lubaczow__Jaroslaw_IV_/
export const PKR_B_11: KlubDane[] = [
  k("Błękitni Futory", "Futory", "BF", "Boisko LKS Błękitni", "Futory", "1108"),
  k("Unia Łukawiec", "Łukawiec", "UŁ", "Stadion Wiejski", "Łukawiec 248A", "1309"),
  k("LKS Korzenica", "Korzenica", "LK", "Boisko piłkarskie", "Korzenica", "1254"),
  k("Tanew Wola Wielka", "Wola Wielka", "TWW", "Boisko LKS Tanew", "Wola Wielka 142a", "1315"),
  k("Roztocze Ruda Różaniecka", "Ruda Różaniecka", "RRR", "Boisko LKS Roztocze", "Ruda Różaniecka", "1104"),
  k("Walter Opaka", "Opaka", "WO", "Boisko LKS Rolnik", "Wólka Krowicka", "1311"),
  k("LKS Mołodycz", "Mołodycz", "LM", "Boisko LKS Mołodycz", "Mołodycz 84", "1256"),
  k("Leśnik Płazów", "Płazów", "LP", "Boisko KS Leśnik", "Adama Mickiewicza 1b, Płazów", "1308"),
  k("Błękitni Zalesie", "Zalesie", "BZ", "Boisko Sportowe w Zalesiu", "Kolonia Zalesie 70a, Zalesie", "1312"),
];

// Klasa B — podkarpacka (Rzeszów I) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_I/
export const PKR_B_12: KlubDane[] = [
  k("Rudnianka Rudna Wielka", "Rudna Wielka", "RRW", "KS Rudnianka Rudna Wielka", "Rudna Wielka 316", "6131"),
  k("Mrowlanka Mrowla", "Mrowla", "MM", "Stadion LKS Mrowlanka", "Pojemność, Mrowla", "6139"),
  k("LKS Hermanowa", "Hermanowa", "LH", "Stadion Hermanowa", "Hermanowa 386", "1200"),
  k("Bratek Bratkowice", "Bratkowice", "BB", "Stadion Gminny", "Bratkowice 1, Bratkowice", "1197"),
  k("Rudzik Rudna Mała", "Rudna Mała", "RRM", "Stadion Sportowy Rudna Mała", "bn, Rudna Mała", "6137"),
  k("Strug II Tyczyn", "Tyczyn", "ST", "Stadion Miejski", "Cicha 5, Tyczyn", "1002"),
  k("Start Borek Stary", "Borek Stary", "SBS", "Stadion Start Borek Stary", "Borek Stary 67", "6115"),
  k("KS Świlcza", "Świlcza", "KŚ", "Stadion LKS Świlczanka Świlcza", "DK94 152, Świlcza", "6130"),
  k("KS Biała Rzeszów", "Rzeszów", "KBR", "Stadion Miejski / boisko boczne (sztuczna nawierzchnia)", "Hetmańska 69, Rzeszów", "6129"),
  k("KS II Przybyszówka", "Przybyszówka", "KP", "Stadion KS Przybyszówka", "Ks. Józefa Czyża 51, Rzeszów", "8618"),
  k("Dąb Dąbrowa", "Dąbrowa", "DD", "Stadion w Dąbrowie", "bn, Dąbrowa", "6136"),
  k("Korona II Rzeszów", "Nowa Wieś", "KR", "Ośrodek Sportu i Rekreacji", "Nowa Wieś 387", "7847"),
];

// Klasa B — podkarpacka (Rzeszów II (Strzyżów)) (10) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_II__Strzyzow_/
export const PKR_B_13: KlubDane[] = [
  k("Wisłok Strzyżów", "Strzyżów", "WS", "Miejski Stadion Sportowy \"Wisłok Strzyżów\"", "1-go Maja 6, Strzyżów", "947"),
  k("Grom Mogielnica", "Mogielnica", "GM", "Stadion KS Grom", "Mogielnica 204e", "6126"),
  k("AP Wisłok Strzyżów", "Strzyżów", "AWS", "Miejski Stadion Sportowy \"Wisłok Strzyżów\"", "1-go Maja 6, Strzyżów"),
  k("Granit Wysoka Strzyżowska", "Wysoka Strzyżowska", "GWS", "Stadion KS Granit Wysoka Strzyżowska", "Wysoka Strzyżowska 304", "1202"),
  k("Albatros Szufnarowa", "Szufnarowa", "AS", "Stadion LKS Albatros Szufnarowa", "bn, Szufnarowa", "6127"),
  k("Start Lubenia", "Lubenia", "SL", "Stadion Sportowy Lubenia", "Lubenia 849", "6128"),
  k("Sokół Grodzisko", "Grodzisko", "SG", "PSK \"Sokół\" Grodzisko", "Grodzisko 163 brak, Grodzisko", "1209"),
  k("Grunwald Połomia", "Połomia", "GP", "PKS Grunwald Połomia", "E371 91, Połomia", "6322"),
  k("Korona Dobrzechów", "Dobrzechów", "KD", "Stadion PKS Korona", "Dobrzechów", "6122"),
  k("Huragan Kozłówek", "Kozłówek", "HK", "Stadion Huragan Kozłówek", "Kozłówek 8a", "6123"),
];

// Klasa B — podkarpacka (Rzeszów III (Łańcut)) (7) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_III__Lancut_/
export const PKR_B_14: KlubDane[] = [
  k("Czarni Kraczkowa", "Kraczkowa", "CK", "Stadion Sportowy w Kraczkowej", "Kraczkowa 214a, Kraczkowa", "1164"),
  k("Błażowianka II Błażowa", "Błażowa", "BB", "Boisko piłkarskie", "Nowy Borek 331", "1011"),
  k("Arka Albigowa", "Albigowa", "AA", "Stadion LKS ARKA Albigowa", "Albigowa", "1158"),
  k("HALO Hyżne", "Hyżne", "HH", "Stadion w Hyżnem", "Hyżne 120, Hyżne", "7392"),
  k("Orzeł Harta", "Harta", "OH", "Stadion Orła Harta", "Harta 376, Harta", "6112"),
  k("Pogórze Husów", "Husów", "PH", undefined, undefined, "6119"),
  k("Galicja Chmielnik", "Chmielnik", "GC", "Stadion \"Galicja\" Chmielnik", "bn, Chmielnik", "6124"),
];

// Klasa B — podkarpacka (Rzeszów IV (Łańcut)) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_IV__Lancut_/
export const PKR_B_15: KlubDane[] = [
  k("Orzeł Wysoka", "Wysoka", "OW", "Boisko LKS Orzeł", "Wysoka 49", "6118"),
  k("Wisłok Czarna", "Czarna", "WC", "Stadion Ludowy", "Czarna 281, Czarna", "6157"),
  k("Włókniarz II Rakszawa", "Rakszawa", "WR", "Stadion KS Włókniarz", "Rakszawa 347", "8681"),
  k("GKS Trzebownisko/KS Stobierna II", "Stobierna", "GTS", "Stadion KS Terliczka", "bn, Terliczka"),
  k("Dąb Kosina", "Kosina", "DK", "Stadion Ludowego Klubu Sportowego \"Dąb\" Kosina", "Kosina 181", "6104"),
  k("Start Brzóza Stadnicka", "Brzóza Stadnicka", "SBS", "Stadion Sportowy Klubu Start Brzóza Stadnicka", "Brzóza Stadnicka 425", "1155"),
  k("Brzeg Białobrzegi", "Białobrzegi", "BB", "Stadion LKS \"Brzeg\" Białobrzegi", "bn, Białobrzegi", "6105"),
  k("Leśna Wólka Podleśna", "Wólka Podleśna", "LWP", "Stadion LKS Leśna", "Wólka Podleśna 442s", "1157"),
  k("LKS Wola Dalsza", "Wola Dalsza", "LWD", "Boisko LKS Wola Dalsza", "Wola Dalsza 189", "1162"),
  k("Palkovia Palikówka", "Palikówka", "PP", "Stadion Palkovia Palikówka", "bn, Palikówka", "1156"),
  k("ŁKS Łukawiec", "Łukawiec", "ŁŁ", "Stadion Wiejski", "Łukawiec 248A", "1161"),
  k("Szarotka Rogóżno", "Rogóżno", "SR", "Boisko LKS Szarotka", "Rogóżno 333, Rogóżno", "1160"),
  k("Budovia Budy Łańcuckie", "Budy Łańcuckie", "BBŁ", "Stadion LKS Budovia Budy Łańcuckie", "Budy Łańcuckie 29b", "6107"),
];

// Klasa B — podkarpacka (Rzeszów V (Mielec)) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_V__Mielec_/
export const PKR_B_16: KlubDane[] = [
  k("Sokół Malinie", "Malinie", "SM", "Boisko sportowe w Maliniach", "Malinie 214", "1151"),
  k("Grunwald Padew Narodowa", "Padew Narodowa", "GPN", "Stadion LUKS Grunwald Padew Narodowa", "Sportowa 14, Padew Narodowa", "6095"),
  k("Wiśnia Trzciana", "Trzciana", "WT", "Stadion w Trzcianie", "Trzciana 192A", "6083"),
  k("Rzędzian Rzędzianowice", "Rzędzianowice", "RR", "LKS Rzędzian Rzędzianowice", "141 A, Rzędzianowice", "6096"),
  k("Strażak II Grochowe", "Grochowe", "SG", "Centrum Treningowe Tuszów", "Tuszów Narodowy 363", "9262"),
  k("Victoria II Czermin", "Czermin", "VC", "Stadion LKS Victoria", "Czermin 333", "9460"),
  k("Błysk Górki", "Górki", "BG", "Boisko LKS Górki", "Górki 3a", "6094"),
  k("Jutrzenka Ławnica", "Ławnica", "JŁ", "Stadion LKS Jutrzenka Ławnica", "bn, Ławnica", "1146"),
  k("Pitmark Jaślany", "Jaślany", "PJ", "Boisko Piłkarskie Ludowego Klubu Sportowego Jaślany", "bn, Jaślany", "1148"),
  k("Wisła Gliny Małe", "Gliny Małe", "WGM", "Stadion LKS Wisła Gliny Małe", "bn, Gliny Małe", "6099"),
  k("Grom Krzemienica", "Krzemienica", "GK", "Stadion LKS Jawor", "Krzemienica 617A", "8135"),
  k("Wisłoka Borowa", "Borowa", "WB", undefined, undefined, "6093"),
];

// Klasa B — podkarpacka (Rzeszów VI (Mielec)) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_VI__Mielec_/
export const PKR_B_17: KlubDane[] = [
  k("Sokół Pień", "Pień", "SP", "LKS Sokół Pień", "Pień 41A", "7865"),
  k("Hetman Dąbrówka Wisłocka", "Dąbrówka Wisłocka", "HDW", "Boisko KS Hetman Dąbrówka Wisłocka", "Dąbrówka Wisłocka 152A", "6993"),
  k("Janovia Janowiec", "Janowiec", "JJ", "Boisko LKS Janovia Janowiec", "Janowiec 66", "7866"),
  k("Piast II Wadowice Górne", "Wadowice Górne", "PWG", "Stadion LKS Piast", "Wadowice Górne 124a", "1144"),
  k("Jamnica Dulcza Wielka", "Dulcza Wielka", "JDW", "Boisko Sportowe w Dulczy Wielkiej", "Kalinowskiego 218, Dulcza Wielka", "1229"),
  k("Sprint Żarówka", "Żarówka", "SŻ", "Boisko sportowe Żarówka", "bn, Żarówka", "7393"),
  k("Atut II Podborze", "Podborze", "AP", "Boisko KS Atut", "Podborze 124c", "6087"),
  k("Madras Goleszów", "Goleszów", "MG", "Stadion LKS Goleszów", "Sportowa 2, Goleszów", "8134"),
  k("KS Zgórsko", "Zgórsko", "KZ", "KLUB SPORTOWY ZGÓRSKO", "ZGÓRSKO 68", "7638"),
  k("KS SMP Tuszyma", "Tuszyma", "KST", "Boisko sportowe w Tuszymie", "Tuszyma 482", "8682"),
  k("LKS Wierzchowiny", "Wierzchowiny", "LW", "Stadion LKS Wierzchowiny", "Wierzchowiny 30", "6733"),
  k("Apollo Dulcza Mała", "Dulcza Mała", "ADM", "Boisko LKS Apollo Dulcza Mała", "bn, Dulcza Mała", "7633"),
];

// Klasa B — podkarpacka (Rzeszów VII (Kolbuszowa)) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Rzeszow_VII__Kolbuszowa_/
export const PKR_B_18: KlubDane[] = [
  k("Vigor Trzęsówka", "Trzęsówka", "VT", "Stadion LKS Vigor Trzęsówka", "Trzęsówka 54a", "6070"),
  k("Kolbuszowianka II Kolbuszowa", "Kolbuszowa", "KK", "Stadion Miejski", "Wolska 2, Kolbuszowa", "6078"),
  k("Raniżovia Raniżów", "Raniżów", "RR", "Stadion KS Raniżovia Raniżów", "Sportowa bn, Raniżów", "962"),
  k("Korona Majdan Królewski", "Majdan Królewski", "KMK", "Stadion KS Korona", "Bachnat 3, Majdan Królewski", "1114"),
  k("Ceramika Hadykówka", "Hadykówka", "CH", "Stadion Hadykówka", "bn, Hadykówka", "6060"),
  k("Błękitni Komorów", "Komorów", "BK", "Boisko UKS Błękitni", "Komorów 173", "6062"),
  k("Zryw Dzikowiec", "Dzikowiec", "ZD", "Stadion Klub Sportowy Dzikowiec", "Dworska 11, Dzikowiec", "7394"),
  k("Wilga Widełka", "Widełka", "WW", "Stadion Wilga Widełka", "Widełka 563", "1147"),
  k("LKS Hucina", "Hucina", "LH", "Stadion sportowy LKS Hucina", "Rekreacyjna 81, Hucina", "1140"),
  k("Huragan Przedbórz", "Przedbórz", "HP", "Boisko LKS Huragan", "Przedbórz 145, Kolbuszowa Dolna", "1042"),
  k("Marmury Przyłęk", "Przyłęk", "MP", "LKS Marmury Przyłęk", "Przyłęk 18", "1150"),
  k("LZS Krzątka", "Krzątka", "LK", "Stadion LZS Krzątka", "Krzątka 9, Krzątka", "6059"),
  k("Ostrovia Ostrowy Baranowskie", "Ostrowy Baranowskie", "OOB", "Boisko KS Ostrovia", "Ostrowy Baranowskie 106", "6154"),
];

// Klasa B — podkarpacka (Stalowa Wola I) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Stalowa_Wola_I/
export const PKR_B_19: KlubDane[] = [
  k("Sokół Sokolniki", "Sokolniki", "SS", "Stadion Sokół Sokolniki", "Zastawie 27, Sokolniki", "1111"),
  k("Łęg Kopcie", "Kopcie", "ŁK", "Stadion Łęgu Kopcie", "Kopcie 119, Kopcie", "6064"),
  k("Kolejarz Knapy", "Knapy", "KK", "KS Wisan Skopanie", "Skopanie", "1122"),
  k("Płomień Chmielów", "Chmielów", "PC", "Stadion Płomień Chmielów", "Chmielów 11101R", "6068"),
  k("Strzelec Dąbrowica", "Dąbrowica", "SD", "LZS Strzelec Dąbrowica", "Dąbrowica", "1033"),
  k("Słowianin II Grębów", "Grębów", "SG", "Stadion Słowianina Grębów", "Dolańskich 7, Grębów", "10027"),
  k("GAS Baranów Sandomierski", "Baranów Sandomierski", "GBS", "Stadion Miejski", "Mickiewicza 4, Baranów Sandomierski"),
  k("Wspólnota Serbinów", "Serbinów", "WS", "Stadion Miejski", "Aleja Niepodległości 2, Tarnobrzeg", "6063"),
  k("Transdźwig Stale", "Stale", "TS", "Boisko TS Transdźwig", "Sportowa 2, Stale", "6145"),
  k("Unia Skowierzyn", "Skowierzyn", "US", "Stadion sportowy w Skowierzynie", "Skowierzyn 130", "1112"),
  k("San Wrzawy", "Wrzawy", "SW", "Stadion KS San Wrzawy", "Wrzawy 544, Wrzawy", "1031"),
  k("Iskra Sobów Tarnobrzeg", "Tarnobrzeg", "IST", "OKS Iskra Sobów-Tarnobrzeg", "Młynarska bn, Tarnobrzeg", "6148"),
  k("LZS Cygany", "Cygany", "LC", "Stadion Sportowy", "Cygany 274, Cygany", "6065"),
  k("OKS Mokrzyszów", "Tarnobrzeg", "OM", "OKS Mokrzyszów", "Siewna 1, Tarnobrzeg", "zpn-oks-mokrzyszow"),
];

// Klasa B — podkarpacka (Stalowa Wola II) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Stalowa_Wola_II/
export const PKR_B_20: KlubDane[] = [
  k("Herosi Krzaki-Słomiana", "Krzaki", "HKS", "Stadion LZS Olimpia", "Kręta 11, Pysznica", "8054"),
  k("Orzeł Glinianka", "Glinianka", "OG", "Boisko sportowe w Gliniance", "bn, Glinianka", "6045"),
  k("Olimpia II Pysznica", "Pysznica", "OP", "Stadion LZS Olimpia", "Kręta 11, Pysznica", "1023"),
  k("Sanna Zaklików", "Zaklików", "SZ", "Stadion w Zaklikowie", "Nadbrzeżna 4, Zaklików", "1115"),
  k("Orzeł Rudnik nad Sanem", "Rudnik nad Sanem", "ORNS", "Stadion MOSIR", "Adama Mickiewicza 44, Rudnik nad Sanem", "1022"),
  k("LZS Jarocin", "Jarocin", "LJ", "Boisko LZS Jarocin", "Jarocin 159b", "6036"),
  k("LZS Wola Rzeczycka", "Wola Rzeczycka", "LWR", "Stadion LZS Wola Rzeczycka", "DW 856, Wola Rzeczycka", "6050"),
  k("WKS Kurzyna", "Kurzyna", "WK", "Stadion WKS Kurzyna", "69 b, Kurzyna Mała", "6044"),
  k("LZS Rzeczyca Długa", "Rzeczyca Długa", "LRD", "Boisko sportowe w Rzeczycy Długiej", "Rzeczyca Długa 113", "1125"),
  k("LZS Turbia", "Turbia", "LT", "Stadion Turbia", "Turbia 354, Turbia", "6146"),
  k("Huragan Zdziechowice", "Zdziechowice", "HZ", "Stadion w Zdziechowicach", "Zdziechowice Pierwsze 2A", "6056"),
  k("LZS Przędzel", "Przędzel", "LP", "Stadion sportowy LZS Przędzel", "Zastawie 18, Przędzel", "1133"),
  k("Korona Bojanów", "Bojanów", "KB", "Stadion Sportowy Bojanów", "Parkowa 10, Bojanów"),
  k("Jutrzenka Kopki", "Kopki", "JK", "Boisko sportowe Kopki", "Kąty 24, Kopki", "6037"),
];

// Klasa B — podkarpacka (Stalowa Wola III) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Podkarpackie/Klasa_B/Stalowa_Wola_III/
export const PKR_B_21: KlubDane[] = [
  k("Advit Łętownia", "Łętownia", "AŁ", "Stadion Advit Łętownia", "Łętownia 1", "1132"),
  k("Atlantic Chałupki Dębniańskie", "Chałupki Dębniańskie", "ACD", "LKS Atlantic Chałupki Dębniańskie", "Chałupki Dębniańskie 105", "9053"),
  k("Staromieszczanka Stare Miasto", "Stare Miasto", "SSM", "Stadion LKS Staromieszczanka", "Stare Miasto ?, Stare Miasto", "6150"),
  k("KS Sarzyna", "Sarzyna", "KS", "Stadion KS Sarzyna", "Sarzyna 824", "6149"),
  k("Kłyż Tarnogóra", "Tarnogóra", "KT", "Stadion UKS Kłyż Tarnogóra", "Tarnogóra 212", "6030"),
  k("San Wierzawice", "Wierzawice", "SW", "Boisko LKS San Wierzawice", "Wierzawice 517", "6027"),
  k("Jutrzenka Dębno", "Dębno", "JD", "Stadion Sportowy Dębno", "Dębno 62", "6029"),
  k("Złotsan Kuryłówka", "Kuryłówka", "ZK", "Boisko sportowe Kuryłówka", "Pojemność, Kuryłówka", "1131"),
  k("Azalia Brzóza Królewska", "Brzóza Królewska", "ABK", "Park Wiejski", "Brzóza Królewska 68X8 FX, Brzóza Królewska", "1135"),
  k("Orzeł Biedaczów", "Biedaczów", "OB", "Stadion Wiejski", "Biedaczów ?, Biedaczów", "6033"),
  k("PUKS Francesco Jelna", "Jelna", "PFJ", "Boisko PUKS", "Jelna 142a", "1128"),
  k("Ceramika Harasiuki", "Harasiuki", "CH", "Boisko sportowe Tanew Harasiuki", "Harasiuki 111A", "6725"),
  k("KS Łukowa", "Łukowa", "KŁ", "KS Łukowa", "Łukowa 107", "6032"),
];

const GORA = [...GORA_KRAJOWA, MALOPOLSKA_REGIONY[0].ligi[3], { nazwa: "IV liga podkarpacka", kluby: PKR_IV }];
export const PKR_S1: Sciezka = {
  id: "podkarpackie-debica-i", nazwa: "Podkarpackie — Dębica I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Dębica)", kluby: PKR_OKR_1 },
    { nazwa: "Klasa A — podkarpacka (Dębica)", kluby: PKR_A_1 },
    { nazwa: "Klasa B — podkarpacka (Dębica I)", kluby: PKR_B_1 },
  ],
};
export const PKR_S2: Sciezka = {
  id: "podkarpackie-debica-ii", nazwa: "Podkarpackie — Dębica II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Dębica)", kluby: PKR_OKR_1 },
    { nazwa: "Klasa A — podkarpacka (Dębica)", kluby: PKR_A_1 },
    { nazwa: "Klasa B — podkarpacka (Dębica II)", kluby: PKR_B_2 },
  ],
};
export const PKR_S3: Sciezka = {
  id: "podkarpackie-jaroslaw-i", nazwa: "Podkarpackie — Jarosław I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Jarosław)", kluby: PKR_OKR_2 },
    { nazwa: "Klasa A — podkarpacka (Jarosław I)", kluby: PKR_A_2 },
    { nazwa: "Klasa B — podkarpacka (Jarosław I)", kluby: PKR_B_3 },
  ],
};
export const PKR_S4: Sciezka = {
  id: "podkarpackie-jaroslaw-ii-przemysl", nazwa: "Podkarpackie — Jarosław II (Przemyśl)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Jarosław)", kluby: PKR_OKR_2 },
    { nazwa: "Klasa A — podkarpacka (Jarosław II (Przemyśl))", kluby: PKR_A_3 },
    { nazwa: "Klasa B — podkarpacka (Jarosław II (Przemyśl))", kluby: PKR_B_9 },
  ],
};
export const PKR_S5: Sciezka = {
  id: "podkarpackie-jaroslaw-iii-przeworsk", nazwa: "Podkarpackie — Jarosław III (Przeworsk)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Jarosław)", kluby: PKR_OKR_2 },
    { nazwa: "Klasa A — podkarpacka (Jarosław III (Przeworsk))", kluby: PKR_A_4 },
    { nazwa: "Klasa B — podkarpacka (Jarosław III (Przeworsk))", kluby: PKR_B_10 },
  ],
};
export const PKR_S6: Sciezka = {
  id: "podkarpackie-jaroslaw-iv-lubaczow", nazwa: "Podkarpackie — Jarosław IV (Lubaczów)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Jarosław)", kluby: PKR_OKR_2 },
    { nazwa: "Klasa A — podkarpacka (Jarosław IV (Lubaczów))", kluby: PKR_A_5 },
    { nazwa: "Klasa B — podkarpacka (Jarosław IV (Lubaczów))", kluby: PKR_B_11 },
  ],
};
export const PKR_S7: Sciezka = {
  id: "podkarpackie-krosno-i", nazwa: "Podkarpackie — Krosno I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Krosno)", kluby: PKR_OKR_3 },
    { nazwa: "Klasa A — podkarpacka (Krosno I)", kluby: PKR_A_6 },
    { nazwa: "Klasa B — podkarpacka (Krosno I)", kluby: PKR_B_4 },
  ],
};
export const PKR_S8: Sciezka = {
  id: "podkarpackie-krosno-ii", nazwa: "Podkarpackie — Krosno II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Krosno)", kluby: PKR_OKR_3 },
    { nazwa: "Klasa A — podkarpacka (Krosno II)", kluby: PKR_A_7 },
    { nazwa: "Klasa B — podkarpacka (Krosno II)", kluby: PKR_B_5 },
  ],
};
export const PKR_S9: Sciezka = {
  id: "podkarpackie-krosno-iii", nazwa: "Podkarpackie — Krosno III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Krosno)", kluby: PKR_OKR_3 },
    { nazwa: "Klasa A — podkarpacka (Krosno III)", kluby: PKR_A_8 },
    { nazwa: "Klasa B — podkarpacka (Krosno III)", kluby: PKR_B_6 },
  ],
};
export const PKR_S10: Sciezka = {
  id: "podkarpackie-krosno-iv", nazwa: "Podkarpackie — Krosno IV",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Krosno)", kluby: PKR_OKR_3 },
    { nazwa: "Klasa A — podkarpacka (Krosno II)", kluby: PKR_A_7 },
    { nazwa: "Klasa B — podkarpacka (Krosno IV)", kluby: PKR_B_7 },
  ],
};
export const PKR_S11: Sciezka = {
  id: "podkarpackie-krosno-v", nazwa: "Podkarpackie — Krosno V",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Krosno)", kluby: PKR_OKR_3 },
    { nazwa: "Klasa A — podkarpacka (Krosno III)", kluby: PKR_A_8 },
    { nazwa: "Klasa B — podkarpacka (Krosno V)", kluby: PKR_B_8 },
  ],
};
export const PKR_S12: Sciezka = {
  id: "podkarpackie-rzeszow-i", nazwa: "Podkarpackie — Rzeszów I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Rzeszów)", kluby: PKR_OKR_4 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów I)", kluby: PKR_A_9 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów I)", kluby: PKR_B_12 },
  ],
};
export const PKR_S13: Sciezka = {
  id: "podkarpackie-rzeszow-ii-strzyzow", nazwa: "Podkarpackie — Rzeszów II (Strzyżów)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Rzeszów)", kluby: PKR_OKR_4 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów I)", kluby: PKR_A_9 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów II (Strzyżów))", kluby: PKR_B_13 },
  ],
};
export const PKR_S14: Sciezka = {
  id: "podkarpackie-rzeszow-iii-lancut", nazwa: "Podkarpackie — Rzeszów III (Łańcut)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Rzeszów)", kluby: PKR_OKR_4 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów II (Łańcut))", kluby: PKR_A_10 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów III (Łańcut))", kluby: PKR_B_14 },
  ],
};
export const PKR_S15: Sciezka = {
  id: "podkarpackie-rzeszow-iv-lancut", nazwa: "Podkarpackie — Rzeszów IV (Łańcut)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Rzeszów)", kluby: PKR_OKR_4 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów II (Łańcut))", kluby: PKR_A_10 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów IV (Łańcut))", kluby: PKR_B_15 },
  ],
};
export const PKR_S16: Sciezka = {
  id: "podkarpackie-rzeszow-v-mielec", nazwa: "Podkarpackie — Rzeszów V (Mielec)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów III (Mielec))", kluby: PKR_A_11 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów V (Mielec))", kluby: PKR_B_16 },
  ],
};
export const PKR_S17: Sciezka = {
  id: "podkarpackie-rzeszow-vi-mielec", nazwa: "Podkarpackie — Rzeszów VI (Mielec)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów III (Mielec))", kluby: PKR_A_11 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów VI (Mielec))", kluby: PKR_B_17 },
  ],
};
export const PKR_S18: Sciezka = {
  id: "podkarpackie-rzeszow-vii-kolbuszowa", nazwa: "Podkarpackie — Rzeszów VII (Kolbuszowa)",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Rzeszów III (Mielec))", kluby: PKR_A_11 },
    { nazwa: "Klasa B — podkarpacka (Rzeszów VII (Kolbuszowa))", kluby: PKR_B_18 },
  ],
};
export const PKR_S19: Sciezka = {
  id: "podkarpackie-stalowa-wola-i", nazwa: "Podkarpackie — Stalowa Wola I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Stalowa Wola I)", kluby: PKR_A_12 },
    { nazwa: "Klasa B — podkarpacka (Stalowa Wola I)", kluby: PKR_B_19 },
  ],
};
export const PKR_S20: Sciezka = {
  id: "podkarpackie-stalowa-wola-ii", nazwa: "Podkarpackie — Stalowa Wola II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Stalowa Wola II)", kluby: PKR_A_13 },
    { nazwa: "Klasa B — podkarpacka (Stalowa Wola II)", kluby: PKR_B_20 },
  ],
};
export const PKR_S21: Sciezka = {
  id: "podkarpackie-stalowa-wola-iii", nazwa: "Podkarpackie — Stalowa Wola III",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — podkarpacka (Stalowa Wola)", kluby: PKR_OKR_5 },
    { nazwa: "Klasa A — podkarpacka (Stalowa Wola II)", kluby: PKR_A_13 },
    { nazwa: "Klasa B — podkarpacka (Stalowa Wola III)", kluby: PKR_B_21 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// Klasa okręgowa — podkarpacka (Dębica) → IV liga podkarpacka  [jedyna grupa szczebla]
// Klasa okręgowa — podkarpacka (Jarosław) → IV liga podkarpacka  [jedyna grupa szczebla]
// Klasa okręgowa — podkarpacka (Krosno) → IV liga podkarpacka  [jedyna grupa szczebla]
// Klasa okręgowa — podkarpacka (Rzeszów) → IV liga podkarpacka  [jedyna grupa szczebla]
// Klasa okręgowa — podkarpacka (Stalowa Wola) → IV liga podkarpacka  [jedyna grupa szczebla]
// Klasa A — podkarpacka (Dębica) → Klasa okręgowa — podkarpacka (Dębica)  [konfiguracja (regulamin ZPN)]
// Klasa A — podkarpacka (Jarosław I) → Klasa okręgowa — podkarpacka (Jarosław)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Jarosław II (Przemyśl)) → Klasa okręgowa — podkarpacka (Jarosław)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Jarosław III (Przeworsk)) → Klasa okręgowa — podkarpacka (Jarosław)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Jarosław IV (Lubaczów)) → Klasa okręgowa — podkarpacka (Jarosław)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Krosno I) → Klasa okręgowa — podkarpacka (Krosno)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Krosno II) → Klasa okręgowa — podkarpacka (Krosno)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Krosno III) → Klasa okręgowa — podkarpacka (Krosno)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Rzeszów I) → Klasa okręgowa — podkarpacka (Rzeszów)  [konfiguracja (regulamin ZPN)]
// Klasa A — podkarpacka (Rzeszów II (Łańcut)) → Klasa okręgowa — podkarpacka (Rzeszów)  [konfiguracja (regulamin ZPN)]
// Klasa A — podkarpacka (Rzeszów III (Mielec)) → Klasa okręgowa — podkarpacka (Stalowa Wola)  [konfiguracja (regulamin ZPN)]
// Klasa A — podkarpacka (Stalowa Wola I) → Klasa okręgowa — podkarpacka (Stalowa Wola)  [nazwa podokręgu + numer/odległość]
// Klasa A — podkarpacka (Stalowa Wola II) → Klasa okręgowa — podkarpacka (Stalowa Wola)  [nazwa podokręgu + numer/odległość]
// Klasa B — podkarpacka (Dębica I) → Klasa A — podkarpacka (Dębica)  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Dębica II) → Klasa A — podkarpacka (Dębica)  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Jarosław I) → Klasa A — podkarpacka (Jarosław I)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Krosno I) → Klasa A — podkarpacka (Krosno I)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Krosno II) → Klasa A — podkarpacka (Krosno II)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Krosno III) → Klasa A — podkarpacka (Krosno III)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Krosno IV) → Klasa A — podkarpacka (Krosno II)  [nazwa podokręgu + numer/odległość]
// Klasa B — podkarpacka (Krosno V) → Klasa A — podkarpacka (Krosno III)  [nazwa podokręgu + numer/odległość]
// Klasa B — podkarpacka (Jarosław II (Przemyśl)) → Klasa A — podkarpacka (Jarosław II (Przemyśl))  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Jarosław III (Przeworsk)) → Klasa A — podkarpacka (Jarosław III (Przeworsk))  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Jarosław IV (Lubaczów)) → Klasa A — podkarpacka (Jarosław IV (Lubaczów))  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Rzeszów I) → Klasa A — podkarpacka (Rzeszów I)  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów II (Strzyżów)) → Klasa A — podkarpacka (Rzeszów I)  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów III (Łańcut)) → Klasa A — podkarpacka (Rzeszów II (Łańcut))  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów IV (Łańcut)) → Klasa A — podkarpacka (Rzeszów II (Łańcut))  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów V (Mielec)) → Klasa A — podkarpacka (Rzeszów III (Mielec))  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów VI (Mielec)) → Klasa A — podkarpacka (Rzeszów III (Mielec))  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Rzeszów VII (Kolbuszowa)) → Klasa A — podkarpacka (Rzeszów III (Mielec))  [konfiguracja (regulamin ZPN)]
// Klasa B — podkarpacka (Stalowa Wola I) → Klasa A — podkarpacka (Stalowa Wola I)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Stalowa Wola II) → Klasa A — podkarpacka (Stalowa Wola II)  [ta sama nazwa grupy]
// Klasa B — podkarpacka (Stalowa Wola III) → Klasa A — podkarpacka (Stalowa Wola II)  [nazwa podokręgu + numer/odległość]
// Awanse/spadki — Regulamin Podkarpackiego ZPN 2026/27: IV liga 1. → III liga gr. IV, 2. → baraże (VI/85), spadają 14.–18.;
// okręgówki (5 podokręgów): mistrzowie + zwycięzca turnieju 4 najlepszych wicemistrzów; klasy A/B — uchwały podokręgów. Od 2027/28 V liga (2 grupy) — zał. 15.
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 2, 2, 1];
export const PKR_REGIONY: Sciezka[] = [PKR_S1, PKR_S2, PKR_S3, PKR_S4, PKR_S5, PKR_S6, PKR_S7, PKR_S8, PKR_S9, PKR_S10, PKR_S11, PKR_S12, PKR_S13, PKR_S14, PKR_S15, PKR_S16, PKR_S17, PKR_S18, PKR_S19, PKR_S20, PKR_S21].map((sc) => ({ ...sc, wymiana: WYMIANA }));
