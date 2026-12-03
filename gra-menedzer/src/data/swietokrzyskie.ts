// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).
// Województwo ŚWIĘTOKRZYSKIE — piramida IV liga → klasa B (sezon 2026/2027). Składy grup: tabele regiowyniki.pl
// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani. Regulaminy: Regulamin PP ŚZPN 2026/27 (szpnkielce.pl, skan — OCR), komunikat WG ŚZPN nr 24/2024-25 (baraże o okręgówkę); Regulamin Rozgrywek IV liga i niższe ŚZPN 2026/27 (szpnkielce.pl, PDF z 07.2026).
// Przydział grup (niższa → wyższa): nazwa podokręgu i położenie klubów (patrz komentarz na końcu pliku).
import { type KlubDane, type Sciezka } from "./kluby";
import { GORA_KRAJOWA } from "./pomorskie";
import { MALOPOLSKA_REGIONY } from "./malopolska";

const k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>
  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });

// IV liga świętokrzyska (18) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/4_Liga/swietokrzyska/
export const SWK_IV: KlubDane[] = [
  k("Arka Pawłów", "Pawłów", "AP", "Boisko GKS Arka", "Pawłów 89", "5217"),
  k("Orlęta Kielce", "Kielce", "OK", "Stadion LKS Orlęta", "Warszawska 338, Kielce", "5213"),
  k("Sparta Kazimierza Wielka", "Kazimierza Wielka", "SKW", "Stadion Miejski", "Głowackiego 42, Kazimierza Wielka", "5207"),
  k("GKS Nowiny", "Nowiny", "GN", "Stadion GOK Perła", "Perłowa 1, Nowiny", "5283"),
  k("Neptun Końskie", "Końskie", "NK", "Stadion Miejski", "Sportowa 13, Końskie", "5281"),
  k("Victoria Skalbmierz", "Skalbmierz", "VS", "Stadion LKS Victoria", "podporucznika Sokoła, Skalbmierz", "5265"),
  k("Spartakus Daleszyce", "Daleszyce", "SD", "Stadion MGK Spartakus", "Chopina 25, Daleszyce", "5205"),
  k("OKS Opatów", "Opatów", "OO", "Stadion OKS", "Partyzantów 44, Opatów", "5256"),
  k("KKP Korona Kielce", "Kielce", "KKK", "Stadion Politechniki Świętokrzyskiej", "al. Tysiąclecia Państwa Polskiego 13, Kielce", "8805"),
  k("GKS Rudki", "Rudki", "GR", "Stadion GKS Rudki", "Staszica 3/7, Rudki", "5282"),
  k("Klimontowianka Klimontów", "Klimontów", "KK", "Stadion LKS Klimontowianka", "Zysmana 9, Klimontów", "5209"),
  k("Alit Ożarów", "Ożarów", "AO", "Stadion Miejski", "Leśna 2, Ożarów", "5206"),
  k("Korona III Kielce", "Kielce", "KK2", "Stadion GOK Perła", "Perłowa 1, Nowiny", "7250"),
  k("Wicher Miedziana Góra", "Miedziana Góra", "WMG", "Stadion GOSiR", "Stadionowa 3, Miedziana Góra", "5270"),
  k("Wierna Małogoszcz", "Małogoszcz", "WM", "Stadion MKS Wierna", "Włoszczowska 1, Małogoszcz", "433"),
  k("Granat Skarżysko-Kamienna", "Skarżysko-Kamienna", "GSK", "Stadion Rejów", "Słoneczna 19, Skarżysko-Kamienna", "428"),
  k("Hetman Włoszczowa", "Włoszczowa", "HW", "Stadion im. Mariana Górskiego", "Wiśniowa 66, Włoszczowa", "5202"),
  k("Orlicz Suchedniów", "Suchedniów", "OS", "Stadion MKS Orlicz", "Sportowa 5, Suchedniów", "5201"),
];

// Klasa okręgowa — świętokrzyska (16) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_okregowa/swietokrzyska/
export const SWK_OKR: KlubDane[] = [
  k("Nida Pińczów", "Pińczów", "NP", "Stadion MOSiR", "Pałęki 26, Pińczów", "5964"),
  k("Partyzant Radoszyce", "Radoszyce", "PR", "Stadion Gminny", "Krakowska 103, Radoszyce", "5203"),
  k("Łysica Bodzentyn", "Bodzentyn", "ŁB", "Stadion LKS Łysica", "Wolności 3, Bodzentyn", "427"),
  k("GKS Górno", "Górno", "GG", "Stadion w Górnie", "Górno 169, Górno", "5271"),
  k("MSS Masłów", "Masłów", "MM", "Stadion MSS Klonówka", "Brzezinki 42, Masłów", "1489"),
  k("Olimpia Pogoń Staszów", "Staszów", "OPS", "Stadion Miejski", "Koszarowa 7, Staszów", "9863"),
  k("Unia Sędziszów", "Sędziszów", "US", "Stadion MKS Unia", "Sportowa 1, Sędziszów", "5204"),
  k("Wisła Sandomierz", "Sandomierz", "WS", "Miejski Stadion Sportowy", "Romana Koseły 3a, Sandomierz", "430"),
  k("Astra Piekoszów", "Piekoszów", "AP", "Stadion GKS Astra", "Częstochowska 110, Piekoszów", "5290"),
  k("Star II Starachowice", "Starachowice", "SS", "Stadion Miejski", "Szkolna 14, Starachowice", "8431"),
  k("Kamienna Brody", "Brody", "KB", "Stadion Kamienna", "Sportowa 1, Brody", "5295"),
  k("Lechia Strawczyn", "Strawczyn", "LS", "Centrum Sportowo-Rekreacyjne OLIMPIC", "Turystyczna 6, Strawczyn", "1488"),
  k("LZS Samborzec", "Samborzec", "LS2", "Boisko LZS Samborzec", "Samborzec 43", "5289"),
  k("Zenit Chmielnik", "Chmielnik", "ZC", "Stadion MLKS Zenit", "Dygasińskiego 1, Chmielnik", "5291"),
  k("Partyzant Wodzisław", "Wodzisław", "PW", "Stadion LKS Partyzant", "Wodna, Wodzisław", "5237"),
  k("Victoria Mniów", "Mniów", "VM", "Kompleks Sportowy", "Sportowa 6, Mniów", "5277"),
];

// Klasa A — świętokrzyska (Kielce I) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_A/Kielce_I/
export const SWK_A_1: KlubDane[] = [
  k("Gród Ćmińsk", "Ćmińsk", "GĆ", "Stadion GKS Gród", "Podgród 57, Ćmińsk", "5292"),
  k("Zryw Łopuszno", "Łopuszno", "ZŁ", "Stadion MKS Zryw", "Włoszczowska 40a, Łopuszno", "8430"),
  k("Nidzianka Bieliny", "Bieliny", "NB", "Stadion KS Nidzianka", "Partyzantów 17, Bieliny", "5294"),
  k("GLKS Fałków", "Fałków", "GF", "Boisko GLKS Fałków", "Zamkowa 18, Fałków", "5253"),
  k("Dziki Skarżysko-Kamienna", "Skarżysko-Kamienna", "DSK", "Stadion KKS Ruch", "Piłsudskiego 57, Skarżysko-Kamienna", "8432"),
  k("Moravia II Morawica", "Morawica", "MM", "Stadion KS Moravia", "Na Stadion 1, Morawica", "8051"),
  k("Skała Tumlin", "Tumlin", "ST", "Stadion LKS Skała", "Tumlin-Osowa, Tumlin", "5208"),
  k("Sokół Rykoszyn", "Rykoszyn", "SR", "Stadion UKS Sokół-Nordalk Górnik", "Skałka 34b, Rykoszyn", "5296"),
  k("Polonia Białogon Kielce", "Białogon", "PBK", "Stadion PKS Polonia", "Siedmiu Źródeł 9, Białogon", "5248"),
  k("KS Smyków", "Smyków", "KS", "Kompleks Sportowy", "Sportowa 6, Mniów", "6297"),
  k("Płomień Wólka Kłucka", "Wólka Kłucka", "PWK", "Boisko LZS Płomień", "Wólka Kłucka", "5252"),
  k("Granat Borki", "Borki", "GB", "Kompleks Sportowy", "Sportowa 6, Mniów", "6670"),
];

// Klasa A — świętokrzyska (Kielce II) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_A/Kielce_II/
export const SWK_A_2: KlubDane[] = [
  k("Płomień Oleszno", "Oleszno", "PO", "Słoneczna Arena", "Słoneczna 34, Oleszno"),
  k("Polanie Pierzchnica", "Pierzchnica", "PP", "Stadion KS Polanie", "Lipowa 6, Pierzchnica", "5262"),
  k("Wisła Nowy Korczyn", "Nowy Korczyn", "WNK", "Stadion KS Wisła", "Rzeznicza 30, Nowy Korczyn", "5266"),
  k("Gród Wiślica", "Wiślica", "GW", "Boisko LKS Gród", "Sportowa 5, Wiślica", "5259"),
  k("Zryw Skroniów", "Skroniów", "ZS", "Boisko LZS Zryw", "Skroniów 75", "5280"),
  k("Nida Sobków", "Sobków", "NS", "Stadion Piłkarski przy SP w Sobkowie", "Źródłowa 4, Sobków", "5276"),
  k("Bucovia Bukowa", "Bukowa", "BB", "Stadion GKS Bucovia", "Sportowa 1, Bukowa", "5240"),
  k("Piaskowianka Piaski", "Piaski", "PP2", "Stadion LKS Piaskowianka", "Piaski 173a", "5273"),
  k("Piast Stopnica", "Stopnica", "PS", "Stadion LKS Piast", "Kazimierza Wielkiego 17, Stopnica", "5285"),
  k("Nidzica Dobiesławice", "Dobiesławice", "ND", "Boisko LKS Nidzica", "Dobiesławice 38", "5269"),
  k("LKS Bolmin", "Bolmin", "LB", "Stadion w Bolminie", "Bolmin 64a", "5244"),
  k("Nida Oksa", "Oksa", "NO", "Stadion KS Nida", "Modrzewiowa 72, Oksa", "5238"),
];

// Klasa A — świętokrzyska (Sandomierz) (13) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_A/Sandomierz/
export const SWK_A_3: KlubDane[] = [
  k("Baszta Rytwiany", "Rytwiany", "BR", "Boisko KS Baszta", "Staszowska 15, Rytwiany", "5260"),
  k("KSZO II Ostrowiec Świętokrzyski", "Ostrowiec Świętokrzyski", "KOŚ", "Miejski Stadion Sportowy KSZO", "Świętokrzyska 11, Ostrowiec Świętokrzyski", "5258"),
  k("UKS Baćkowice", "Baćkowice", "UB", "Boisko w Boćkowicach", "Baćkowice 100B", "5224"),
  k("Czarni II Połaniec", "Połaniec", "CP", "Stadion Miejski OSiR w Połańcu", "Sportowa 1, Połaniec", "10025"),
  k("Stal Kunów", "Kunów", "SK", "Stadion LKS Stal", "Partyzantów, Kunów", "5293"),
  k("GKS Wojciechowice", "Wojciechowice", "GW", "Boisko KS Ester", "Wojciechowice 29", "9640"),
  k("Piast Osiek", "Osiek", "PO", "Stadion Klubu MKS Piast Osiek", "Sportowa 1, Osiek", "5229"),
  k("Zryw Zbigniewice", "Zbigniewice", "ZZ", "Stadion Zryw Zbigniewice", "Zbigniewice 42", "5268"),
  k("Sparta Dwikozy", "Dwikozy", "SD", "Stadion KS Sparta", "ul.Sportowa 5, Dwikozy", "5284"),
  k("KS Tarłów", "Tarłów", "KT", "Stadion KS Tarłów", "Wólka Tarłowska 1", "5215"),
  k("Instal Michałów", "Michałów", "IM", "Stadion OKS Instal Michałów", "Ostrowiecka 102a, Starachowice", "8005"),
  k("Hubal Linów", "Linów", "HL", "Stadion Miejski", "Leśna 2, Ożarów"),
  k("Zorza Tempo Pacanów", "Pacanów", "ZTP", "Stadion GLKS Zorza Tempo", "Pacanów 121", "5263"),
];

// Klasa B — świętokrzyska (Kielce I) (12) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_B/Kielce_I/
export const SWK_B_1: KlubDane[] = [
  k("Orlicz II Suchedniów", "Suchedniów", "OS", "Stadion MKS Orlicz", "Sportowa 5, Suchedniów", "5255"),
  k("Spartakus II Daleszyce", "Daleszyce", "SD", "Stadion MGK Spartakus", "Chopina 25, Daleszyce", "5226"),
  k("Neptun II Końskie", "Końskie", "NK", "Stadion Miejski", "Sportowa 13, Końskie", "5281"),
  k("Lechia II Strawczyn", "Strawczyn", "LS", "Centrum Sportowo-Rekreacyjne OLIMPIC", "Turystyczna 6, Strawczyn", "1488"),
  k("Tęcza Gowarczów", "Gowarczów", "TG", "Stadion KS Tęcza", "Stanisława Żuka 3, Gowarczów", "5278"),
  k("AZS Politechnika Kielce", "Kielce", "APK", "Stadion Politechniki Świętokrzyskiej", "al. Tysiąclecia Państwa Polskiego 13, Kielce", "5272"),
  k("Wodnik Styków", "Styków", "WS", "Boisko Wodnik Styków", "Słoneczna 50, Styków", "7845"),
  k("Top-Spin Promnik", "Promnik", "TSP", "Boisko Top-Spin", "Promnik", "6302"),
  k("Wicher II Miedziana Góra", "Miedziana Góra", "WMG", "Stadion GOSiR", "Stadionowa 3, Miedziana Góra", "9281"),
  k("Radiators Stąporków", "Stąporków", "RS", "Stadion Miejski", "Józefa Piłsudzkiego 110, Stąporków", "6300"),
  k("Samson Samsonów", "Samsonów", "SS", "Stadion KS Samson", "Samsonów 24, Samsonów", "5286"),
  k("ULKS Łączna", "Łączna", "UŁ", "Stadion ULKS Łączna", "Kamionki 63, Łączna", "5250"),
];

// Klasa B — świętokrzyska (Kielce II) (9) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_B/Kielce_II/
export const SWK_B_2: KlubDane[] = [
  k("GKS Imielno", "Imielno", "GI", "Arena Stawy", "Stawy 2b", "6911"),
  k("Dąb Nagłowice", "Nagłowice", "DN", "Stadion LKS Dąb", "Sportowa, Nagłowice", "5236"),
  k("GKS Solec-Zdrój", "Solec-Zdrój", "GSZ", "Stadion sportowy", "Partyzantów, Solec-Zdrój", "7150"),
  k("Strzelec Chroberz", "Chroberz", "SC", "Stadion Strzelca Chroberz", "Parkowa 8, Chroberz", "6251"),
  k("AKS 1947 II Busko Zdrój", "Busko-Zdrój", "ABZ", "Stadion Miejski", "Janusza Kusocińskiego 1, Busko-Zdrój", "9735"),
  k("LZS Czarnocin", "Czarnocin", "LC", "Stadion w Cudzynowicach", "Cudzynowice 176", "6295"),
  k("Start Słupia Jędrzejowska", "Słupia", "SSJ", "Boisko LKS Start", "Słupia 281", "5245"),
  k("Zieleń Żelisławice", "Żelisławice", "ZŻ", "Boisko KS Zieleń", "Żelisławice", "5279"),
  k("Wierna II Małogoszcz", "Małogoszcz", "WM", "Stadion MKS Wierna", "Włoszczowska 1, Małogoszcz", "6301"),
];

// Klasa B — świętokrzyska (Sandomierz) (14) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Swietokrzyskie/Klasa_B/Sandomierz/
export const SWK_B_3: KlubDane[] = [
  k("Dolomit Bogoria", "Bogoria", "DB", "Gminne Centrum Sportu", "Kolejowa 24a, Bogoria", "9284"),
  k("Marol Jacentów", "Jacentów", "MJ", "Boisko Marol Jacentów", "Jacentów 53", "5222"),
  k("ŁKS Łagów", "Łagów", "ŁŁ", "Stadion ŁKS-u", "Zapłotnia 1, Łagów", "5210"),
  k("Agricola Łoniów", "Łoniów", "AŁ", "Boisko w Łoniowie", "Łoniów 56", "5267"),
  k("Klimontowianka II Klimontów", "Klimontów", "KK", "Stadion LKS Klimontowianka", "Zysmana 9, Klimontów", "9618"),
  k("GTS Raków", "Raków", "GR", "Boisko Piłkarskie GTS Raków", "Łagowska 25, Raków", "5233"),
  k("KSZO III Ostrowiec Świętokrzyski", "Ostrowiec Świętokrzyski", "KOŚ", "Piłkarski Ośrodek Treningowy", "Kolejowa 20c, Ostrowiec Świętokrzyski", "10045"),
  k("Sparta Koniemłoty", "Koniemłoty", "SK", "Stadion Miejski", "Koszarowa 7, Staszów"),
  k("Koprzywianka Koprzywnica", "Koprzywnica", "KK2", "Boisko KS Koprzywianka", "Sportowa 35, Koprzywnica", "5257"),
  k("GKS Świniary", "Świniary", "GŚ", "Stadion GKS Świniary", "DW872 57A, Świniary", "5261"),
  k("Cukrownik Włostów", "Włostów", "CW", "Stadion Klubu Sportowego Cukrownik Włostów", "Włostów 47", "6305"),
  k("GKS Iwaniska", "Iwaniska", "GI", "Stadion GKS Iwaniska", "Zaldowska 24, Iwaniska", "6660"),
  k("Polesie Wiązownica", "Wiązownica", "PW", "Boisko WKS Polesie", "Wiązownica-Kolonia 90", "8801"),
  k("GKS Obrazów", "Święcica", "GO", "Boisko GKS Obrazów", "bn, Święcica", "5214"),
];

const GORA = [...GORA_KRAJOWA, MALOPOLSKA_REGIONY[0].ligi[3], { nazwa: "IV liga świętokrzyska", kluby: SWK_IV }];
export const SWK_S1: Sciezka = {
  id: "swietokrzyskie-kielce-i", nazwa: "Świętokrzyskie — Kielce I",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — świętokrzyska", kluby: SWK_OKR },
    { nazwa: "Klasa A — świętokrzyska (Kielce I)", kluby: SWK_A_1 },
    { nazwa: "Klasa B — świętokrzyska (Kielce I)", kluby: SWK_B_1 },
  ],
};
export const SWK_S2: Sciezka = {
  id: "swietokrzyskie-kielce-ii", nazwa: "Świętokrzyskie — Kielce II",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — świętokrzyska", kluby: SWK_OKR },
    { nazwa: "Klasa A — świętokrzyska (Kielce II)", kluby: SWK_A_2 },
    { nazwa: "Klasa B — świętokrzyska (Kielce II)", kluby: SWK_B_2 },
  ],
};
export const SWK_S3: Sciezka = {
  id: "swietokrzyskie-sandomierz", nazwa: "Świętokrzyskie — Sandomierz",
  ligi: [...GORA,
    { nazwa: "Klasa okręgowa — świętokrzyska", kluby: SWK_OKR },
    { nazwa: "Klasa A — świętokrzyska (Sandomierz)", kluby: SWK_A_3 },
    { nazwa: "Klasa B — świętokrzyska (Sandomierz)", kluby: SWK_B_3 },
  ],
};

// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:
// Klasa okręgowa — świętokrzyska → IV liga świętokrzyska  [jedyna grupa szczebla]
// Klasa A — świętokrzyska (Kielce I) → Klasa okręgowa — świętokrzyska  [jedyna grupa szczebla]
// Klasa A — świętokrzyska (Kielce II) → Klasa okręgowa — świętokrzyska  [jedyna grupa szczebla]
// Klasa A — świętokrzyska (Sandomierz) → Klasa okręgowa — świętokrzyska  [jedyna grupa szczebla]
// Klasa B — świętokrzyska (Kielce I) → Klasa A — świętokrzyska (Kielce I)  [ta sama nazwa grupy]
// Klasa B — świętokrzyska (Kielce II) → Klasa A — świętokrzyska (Kielce II)  [ta sama nazwa grupy]
// Klasa B — świętokrzyska (Sandomierz) → Klasa A — świętokrzyska (Sandomierz)  [ta sama nazwa grupy]
// Awanse/spadki 2026/27 wg Regulaminu Rozgrywek ŚZPN § 20: IV liga 1. → III liga gr. 4 (2. — baraż PZPN, uchwała VI/85), spadają 16.–18.; okręgowa 1. → IV liga + baraż miejsc 2.–5. (uchwała 76/VII/2026), spadają 13.–16.;
// klasa A: mistrzowie 3 grup + baraż wicemistrzów; spadki gr. I 12., gr. II 12.–13., gr. III 12.–13.; klasa B: awansują 1.–2. każdej grupy, bez spadków. Źródło: https://szpnkielce.pl/wp-content/uploads/2026/07/Regulamin-Rozgrywek-IV-liga-i-nizsze-sezon-2026-2027.pdf
// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]
const WYMIANA = [3, 3, 2, 2, 2, 2, 1];
export const SWK_REGIONY: Sciezka[] = [SWK_S1, SWK_S2, SWK_S3].map((sc) => ({ ...sc, wymiana: WYMIANA }));
