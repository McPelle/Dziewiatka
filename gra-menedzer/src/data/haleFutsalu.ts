// Sesja 7 (24.12.2026): PRAWDZIWE hale domowe klubów Futsal Ekstraklasy 2026/27 — tylko źródła oficjalne (strony klubów, operatorów hal,
// futsalekstraklasa.pl); źródło przy każdym wpisie. Brak = BRAK w źródle (nie zgadujemy). Dla sesji 3 (futsalPlaza/obiekty.ts — dziś model z nazwy).
// Pojemność tylko, gdy źródło ją podaje (miejsca siedzące / widzowie dosłownie w `pojemnoscOpis`).
export interface HalaFutsalu { klub: string; hala: string; miasto: string; adres?: string; pojemnosc?: number; pojemnoscOpis?: string; zrodlo: string; uwaga?: string }
export const HALE_FUTSAL_EKSTRAKLASY_2026: HalaFutsalu[] = [
  { klub: "AZS UŚ Katowice", hala: "Ośrodek Sportowy Szopienice", miasto: "Katowice", adres: "11 Listopada 16, Katowice", zrodlo: "https://futsalazs.pl" },
  { klub: "BSF ABJ Bochnia", hala: "Hala Widowiskowo-Sportowa im. Władysława Stawiarskiego", miasto: "Bochnia", adres: "ks. J. Poniatowskiego 32, Bochnia", pojemnosc: 698, pojemnoscOpis: "ok. 700 widzów (345 + 353 miejsca siedzące)", zrodlo: "https://bsfbochnia.pl/hala" },
  { klub: "Constract Olsztyn", hala: "Mała Arena Hali Urania", miasto: "Olsztyn", adres: "al. Marszałka Józefa Piłsudskiego 44, 10-450 Olsztyn", pojemnosc: 500, pojemnoscOpis: "500 miejsc na trybunach stałych (+500 krzeseł dostawianych)", zrodlo: "https://hala.olsztyn.eu/mala-arena/" },
  { klub: "ENEA Red Dragons Pniewy", hala: "Hala Sportowo-Widowiskowa OSiR Pniewy", miasto: "Pniewy", adres: "Wolności 20, 62-045 Pniewy (adres OSiR)", pojemnosc: 420, pojemnoscOpis: "rozsuwane trybuny na 420 miejsc", zrodlo: "https://osirpniewy.pl/hala-sportowo-widowiskowa/" },
  { klub: "FC Reiter Toruń", hala: "Hala SP 28", miasto: "Toruń", zrodlo: "https://torunfc.pl/games/results", uwaga: "adres hali bez źródła oficjalnego" },
  { klub: "Futsal Wiara Lecha", hala: "Hala UAM (Morasko)", miasto: "Poznań", adres: "Zagajnikowa 9, Poznań", zrodlo: "https://www.wiaralecha.pl/index.php/2026/12/16/puchar-polski-wiara-lecha-podejmie-constract-ostatnie-futsalowe-emocje-w-tym-roku/", uwaga: "mecz 14. kolejki (6.12.2026) w Hali OSiR Mosina, Krasickiego 16" },
  { klub: "Futsal Świecie", hala: "Hala Widowiskowo-Sportowa", miasto: "Świecie", adres: "Sienkiewicza 3, Świecie", zrodlo: "https://futsalswiecie.pl/2026/12/10/mistrz-przyjezdza-do-swiecia-ciezka-koncowka-rundy-dla-panter/" },
  { klub: "GI Malepszy Leszno", hala: "Hala Sportowa „Trapez”", miasto: "Leszno", adres: "Zygmunta Starego 1, Leszno", zrodlo: "https://www.futsal.leszno.pl/regulamin-imprezy-masowej/" },
  { klub: "Jagiellonia Białystok", hala: "Hala Sportowa Zespołu Szkół Mechanicznych", miasto: "Białystok", adres: "Władysława Broniewskiego 14, 15-959 Białystok", zrodlo: "https://jagielloniafutsal.pl/kontakt/" },
  { klub: "Jaxan Śląsk Wrocław", hala: "Hala Sportowa AWF Wrocław", miasto: "Wrocław", zrodlo: "https://www.futsalslaskwroclaw.pl/games", uwaga: "podstrona /hala klubu podaje Halę Wielofunkcyjną UPWr (Chełmońskiego 43) — terminarz 2026/27 podaje AWF; adres bez źródła" },
  { klub: "KKF Motus Kazimierza Wielka", hala: "Kazimierski Ośrodek Sportowy", miasto: "Kazimierza Wielka", adres: "Kościuszki 13, 28-500 Kazimierza Wielka", pojemnosc: 402, pojemnoscOpis: "402 miejsca siedzące", zrodlo: "https://kkfkazimierzawielka.pl/i/hala-sportowa/13" },
  { klub: "Legia Warszawa", hala: "Hala OSiR Włochy", miasto: "Warszawa", adres: "Gładka 18, 02-172 Warszawa", zrodlo: "https://futsalekstraklasa.pl/zespol/legia-warszawa" },
  { klub: "Piast Gliwice", hala: "PreZero Arena Gliwice", miasto: "Gliwice", adres: "Akademicka 50, 44-100 Gliwice", zrodlo: "https://futsalekstraklasa.pl/zespol/piast-gliwice", uwaga: "arena: 17 178 miejsc na trybunach głównych, 1092 w Małej Arenie (prezeroarenagliwice.pl) — której części używa futsal, źródło nie podaje" },
  { klub: "Rekord Bielsko-Biała", hala: "Centrum Sportu Rekord", miasto: "Bielsko-Biała", adres: "Startowa 13, 43-300 Bielsko-Biała", pojemnosc: 500, pojemnoscOpis: "500 miejsc siedzących + miejsca stojące", zrodlo: "https://bts.rekord.com.pl/klub/obiekty-2/hala" },
  { klub: "We-Met Futsal Club Gmina Sierakowice", hala: "Hala sportowa Szkoły Podstawowej nr 2 im. Józefa Piłsudskiego", miasto: "Sierakowice", adres: "Spacerowa 14, 83-340 Sierakowice", zrodlo: "https://wemet-futsal.pl/stadion" },
];
/** Bez hali w źródłach oficjalnych (24.12.2026): */
export const HALE_FUTSALU_LUKI = ["TEXOM EUROBUS PRZEMYŚL — futsalekstraklasa.pl podaje tylko adres klubu (Czarneckiego 7), strona klubu bez danych o hali"];
