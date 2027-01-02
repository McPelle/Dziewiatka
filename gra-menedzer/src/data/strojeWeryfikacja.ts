// Weryfikacja prawdziwych strojów 2026/27 — Ekstraklasa, Betclic 1. Liga i Betclic 2. Liga (paczka 2 „Stroje”, 9.12.2026).
// Rejestr mówi, ILE kompletów klub naprawdę ma w sezonie 2026/27 i skąd to wiadomo. Same kolory są w data/stroje.ts (pole)
// i data/strojeBramkarzy.ts (bramkarze); brakujące role uzupełnia generator (ui/strojeDane.ts → kity), a tester
// scripts/stroje-komplet/tester.ts sprawdza, że każdy brak jest tu OZNACZONY (nic nie udaje prawdziwego).
// Tylko dane i komentarze — w UI nie pokazujemy źródeł (zasada gry).
//
// Źródła (dozwolone): oficjalne sklepy klubów (sklep.legia.com, sklep.rakow.com, sklep.slaskwroclaw.pl, sklep.piast-gliwice.eu,
// sklep.gkskatowice.eu, sklep.lechpoznan.pl, sklep.korona-kielce.pl, wisla-plock.pl/fanshop, shop.wislakrakow.com),
// footyheadlines.com (listy kompletów 2026-27 Ekstraklasy, I i II ligi), flashscore.pl (przegląd koszulek Ekstraklasy 2026/27),
// echodnia.eu (Radomiak — 3 stroje bramkarzy), arkowcy.pl (Arka — koszulki 2026/27); bramkarze 12 klubów: zdjęcia kadry 2026/27 na oficjalnych stronach klubów (odczyt 1.01.2027, sama koszulka); bramkarze 11 klubów Ekstraklasy: galerie z meczów 2026/27 na stronach Lecha, Cracovii i Górnika (cały strój); II liga i Resovia: galerie Chojniczanki, Zawiszy, Resovii, Termaliki i Stali Mielec (cały strój; GKS Tychy i Polonia Bytom — sama koszulka, spodenki i getry = MODEL).
// Niedostępne: footballkitarchive.com (Cloudflare + zakaz dla botów AI w robots.txt — nie obchodzimy), sklepy Widzewa, Motoru
// i Górnika Zabrze (403), Wikipedia (429 — wycofanie), Facebook/Instagram (zakaz).

/** Stan kompletu w rejestrze:
 *  - "2026/27" — prawdziwy komplet tego sezonu potwierdzony w źródle;
 *  - "2025/26" — prawdziwy komplet poprzedniego sezonu (nowego nie opublikowano — klub gra w starym lub nie ujawnił nowego);
 *  - "real"    — prawdziwy komplet z danych bez potwierdzonego sezonu;
 *  - "brak"    — klub w 2026/27 takiego kompletu NIE ma (np. tylko 2 komplety z pola) — gra dobiera komplet zapasowy z barw;
 *  - "nieznany" — komplet zapewne istnieje, ale nie jest publicznie opisany — gra generuje (oznaczone). */
export type StanKompletu = "2026/27" | "2025/26" | "real" | "brak" | "nieznany";

export interface WeryfikacjaKlubu {
  /** szczebel 2026/27: 1 Ekstraklasa, 2 Betclic 1. Liga, 3 Betclic 2. Liga */ poziom: 1 | 2 | 3;
  /** domowy, wyjazdowy, trzeci */ pole: [StanKompletu, StanKompletu, StanKompletu];
  /** bramkarski 1–3 */ br: [StanKompletu, StanKompletu, StanKompletu];
  zrodla: string[];
  uwaga?: string;
}

const FH_E = "https://www.footyheadlines.com/Ekstraklasa-kits/";
const FH_1 = "https://www.footyheadlines.com/I%20liga%20polska-kits/";
const FH_2 = "https://www.footyheadlines.com/II%20Liga-kits/";
const FS = "https://www.flashscore.pl/wiadomosci/wszystkie-koszulki-klubow-ekstraklasy-sezon-2026-27/b1Vw1eZO/";
const P3: [StanKompletu, StanKompletu, StanKompletu] = ["2026/27", "2026/27", "2026/27"];
const P2: [StanKompletu, StanKompletu, StanKompletu] = ["2026/27", "2026/27", "brak"];
const BR0: [StanKompletu, StanKompletu, StanKompletu] = ["nieznany", "nieznany", "nieznany"];
const br = (...x: StanKompletu[]): [StanKompletu, StanKompletu, StanKompletu] => [x[0] ?? "nieznany", x[1] ?? "nieznany", x[2] ?? "nieznany"];

export const WERYFIKACJA_STROJOW_2627: Record<string, WeryfikacjaKlubu> = {
  // ——— PKO BP Ekstraklasa ———
  "Cracovia": { poziom: 1, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/cracovia-12-motor-lublin-galeria/6501", "https://cracovia.pl/posts/znicz-pruszkow-11-cracovia-43-galeria/6317", "https://cracovia.pl/players", FH_E, FS], uwaga: "trzeci — koszulka pamięci Jana Pawła II" },
  "GKS Katowice": { poziom: 1, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/gks-katowice-32-cracovia-galeria/6389", FH_E, FS, "https://sklep.gkskatowice.eu/produkt/macron/pilka-nozna-mezczyzn/koszulka-bramkarska-czerwona-sezon-2026-27"], uwaga: "bramkarska czerwona (Macron)" },
  "Górnik Zabrze": { poziom: 1, pole: ["2026/27", "2026/27", "2026/27"], br: br("2026/27", "2026/27"), zrodla: ["https://www.gornikzabrze.pl/aktualnosci/mecz-z-legia-w-obiektywie-foto", "https://www.gornikzabrze.pl/aktualnosci/mecz-w-bialymstoku-w-obiektywie-aparatu-foto", "https://www.gornikzabrze.pl/druzyny/druzyna-i/zawodnicy-i-sztab", FH_E, FS, "https://www.footyheadlines.com/1583536015/gornik-zabrze-26-27-barborka-special-kit-released.html"], uwaga: "trzeci = specjalny „Barbórka” (czarny ze złotem); sklep klubu 403" },
  "Jagiellonia Białystok": { poziom: 1, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/cracovia-31-jagiellonia-bialystok-galeria/6550", "https://www.lechpoznan.pl/galerie,60,lech-poznan-jagiellonia-bialystok-21,4653.html", FH_E, FS], uwaga: "sklep klubu bez koszulek bramkarskich w wyszukiwarce" },
  "Korona Kielce": { poziom: 1, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://www.lechpoznan.pl/galerie,60,lech-poznan-korona-kielce-61,4675.html", FH_E, FS, "https://sklep.korona-kielce.pl/?s=bramkarska&post_type=product"], uwaga: "bramkarskie niebieska i zielona" },
  "Lech Poznań": { poziom: 1, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/cracovia-14-lech-poznan-galeria/6603", "https://www.lechpoznan.pl/galerie,60,wisla-plock-lech-poznan-11,4717.html", "https://www.lechpoznan.pl/galerie,60,lech-poznan-ferencvarosi-tc-21,4713.html", FH_E, FS, "https://sklep.lechpoznan.pl/odziez/meska/bluza-bramkarska-macron-zielona"], uwaga: "bramkarska zielona (Macron)" },
  "Legia Warszawa": { poziom: 1, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://www.lechpoznan.pl/galerie,60,legia-warszawa-lech-poznan-12,4681.html", FH_E, FS, "https://sklep.legia.com/produkt/koszulka-bramkarska-junior-adidas-2026-27-kc5360/", "https://sklep.legia.com/produkt/koszulka-bramkarska-junior-adidas-trefoil-2026-27-jz2851/"], uwaga: "bramkarskie: Lime Burst i szara Trefoil (110-lecie)" },
  "Motor Lublin": { poziom: 1, pole: P2, br: br("2026/27"), zrodla: ["https://www.lechpoznan.pl/galerie,60,motor-lublin-lech-poznan-22,4707.html", FH_E, FS], uwaga: "sklep klubu 403; bramkarski z sezonu 2025/26" },
  "Piast Gliwice": { poziom: 1, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: [FH_E, FS, "https://sklep.piast-gliwice.eu/?s=bramkarska&post_type=product"], uwaga: "bramkarskie 4F: czerwona, miętowa, zielona" },
  "Pogoń Szczecin": { poziom: 1, pole: P3, br: br("2026/27"), zrodla: ["https://www.gornikzabrze.pl/aktualnosci/galeria-zdjec-z-meczu-pogon-gornik-foto", FH_E, FS], uwaga: "jest też czwarty komplet" },
  "Radomiak Radom": { poziom: 1, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: [FH_E, FS, "https://echodnia.eu/radomskie/radomiak-radom-pokazal-stroje-bramkarzy-na-nowy-sezon-pko-bp-ekstraklasy-klub-przygotowal-trzy-rozne-komplety-zobacz-zdjecia/ar/c2p2-29187727"] },
  "Raków Częstochowa": { poziom: 1, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/cracovia-21-rakow-galeria/6266", FH_E, FS, "https://sklep.rakow.com/001542055k-koszulka-adidas-bramkarska-2026-2027-zielona.html", "https://sklep.rakow.com/001544356k-koszulka-adidas-bramkarska-2026-2027-czarna.html"] },
  "Widzew Łódź": { poziom: 1, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://cracovia.pl/posts/cracovia-31-widzew-lodz-galeria/6580", "https://www.lechpoznan.pl/galerie,60,widzew-lodz-lech-poznan-23,4650.html", FH_E, FS], uwaga: "sklep klubu 403" },
  "Wieczysta Kraków": { poziom: 1, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://www.gornikzabrze.pl/aktualnosci/galeria-zdjec-z-meczu-z-wieczysta-foto", "https://www.lechpoznan.pl/galerie,60,wieczysta-krakow-lech-poznan-12,4633.html", FH_E, FS] },
  "Wisła Kraków": { poziom: 1, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://www.lechpoznan.pl/galerie,60,lech-poznan-wisla-krakow-31,4685.html", FH_E, FS, "https://shop.wislakrakow.com/products/kappa-koszulka-bramkarska-26-27-rozowa"], uwaga: "bramkarska różowa (Kappa); jest też czwarty i jubileuszowy na 120-lecie" },
  "Wisła Płock": { poziom: 1, pole: P2, br: br("2026/27", "2026/27"), zrodla: [FH_E, FS, "https://wisla-plock.pl/fanshop/?s=bramkarska"], uwaga: "bramkarskie zielona i żółta" },
  "Zagłębie Lubin": { poziom: 1, pole: P3, br: br("2026/27", "2025/26"), zrodla: ["https://www.lechpoznan.pl/galerie,60,lech-poznan-zaglebie-lubin-22,4691.html", FH_E, FS] },
  "Śląsk Wrocław": { poziom: 1, pole: P2, br: br("2026/27", "2026/27"), zrodla: [FH_E, FS, "https://sklep.slaskwroclaw.pl/?s=bramkarska&post_type=product"], uwaga: "bramkarskie Macron: fioletowa i miętowa" },
  // ——— Betclic 1. Liga ———
  "Arka Gdynia": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: [FH_1, "https://www.arkowcy.pl/artykul/14246/koszulki-meczowe-na-sezon-2026-2027.html"], uwaga: "bramkarskie: czarno-złota, błękitna z bielą, biała z czernią" },
  "Bruk-Bet Termalica Nieciecza": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://termalica.brukbet.com \u2014 galeria z meczu Termalica \u2013 Stal Rzesz\u00f3w, 28.11.2026", "https://termalica.brukbet.com \u2014 galeria z meczu Termalica \u2013 Odra, 21.09.2026", "https://termalica.brukbet.com/index.php/kadra/", FH_1] },
  "Chrobry Głogów": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Chrobry", "https://termalica.brukbet.com \u2014 galeria z meczu Termalica \u2013 Chrobry, 8.11.2026", FH_1] },
  "Lechia Gdańsk": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "real"), zrodla: ["https://lechia.pl \u2014 galeria z meczu Lechia\u2013Warta", "https://lechia.pl \u2014 galeria z meczu Lechia\u2013Pogo\u0144 Siedlce", "https://lechia.pl/zawodnicy/", FH_1] },
  "Miedź Legnica": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Mied\u017a \u2013 Chojniczanka, 19.07.2026 (sparing)", "https://termalica.brukbet.com \u2014 galeria z meczu Mied\u017a \u2013 Termalica, 31.10.2026", FH_1] },
  "Odra Opole": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://termalica.brukbet.com \u2014 galeria z meczu Termalica \u2013 Odra, 21.09.2026", "https://www.gornikzabrze.pl/aktualnosci/galeria-zdjec-z-meczu-z-odra-foto", FH_1] },
  "Podbeskidzie Bielsko-Biała": { poziom: 2, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Podbeskidzie", "https://termalica.brukbet.com \u2014 galeria z meczu Podbeskidzie \u2013 Termalica, jesie\u0144 2026", "https://tspodbeskidzie.pl/druzyny/i-druzyna/kadra", FH_1] },
  "Pogoń Grodzisk Mazowiecki": { poziom: 2, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://mkppogonsiedlce.pl \u2014 galeria z meczu Pogo\u0144\u2013Pogo\u0144 Grodzisk", "https://termalica.brukbet.com \u2014 galeria z meczu Pogo\u0144 Grodzisk \u2013 Termalica, sierpie\u0144 2026", "https://pogongrodzisk.pl/pierwszy-zespol", FH_1] },
  "Pogoń Siedlce": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://mkppogonsiedlce.pl \u2014 galeria z meczu Pogo\u0144\u2013Mied\u017a", "https://mkppogonsiedlce.pl \u2014 galeria z meczu Warta\u2013Pogo\u0144", "https://mkppogonsiedlce.pl \u2014 galeria z meczu GKS Tychy\u2013Pogo\u0144", FH_1] },
  "Polonia Bytom": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Polonia Bytom", "https://termalica.brukbet.com \u2014 galeria z meczu Polonia Bytom \u2013 Termalica, 7.12.2026 (sama koszulka)", FH_1] },
  "Polonia Warszawa": { poziom: 2, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Rak\u00f3w (puchar)", "https://lechia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Lechia", FH_1] },
  "Puszcza Niepołomice": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Polonia Warszawa\u2013Puszcza", "https://termalica.brukbet.com \u2014 galeria z meczu Termalica \u2013 Puszcza, 19.10.2026", "https://www.puszcza-niepolomice.pl/mks-puszcza-niepolomice-druzyna-seniorow/", FH_1] },
  "Ruch Chorzów": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2025/26"), zrodla: ["https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Ruch Chorz\u00f3w, 9.11.2026", "https://termalica.brukbet.com \u2014 galeria z meczu Ruch \u2013 Termalica, 12.12.2026 (getry niewidoczne = MODEL)", FH_1] },
  "Stal Mielec": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Polonia Bytom, 16.08.2026", "https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Odra Opole, 5.09.2026", "https://stalmielec.com \u2014 fotorelacja z meczu Polonia Warszawa \u2013 Stal Mielec, 22.11.2026", FH_1] },
  "Stal Rzeszów": { poziom: 2, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu Stal Rzesz\u00f3w\u2013Polonia Warszawa", "https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Stal Rzesz\u00f3w, 8.08.2026", "https://stalrzeszow.pl/druzyna/pierwsza-druzyna/", FH_1] },
  "Unia Skierniewice": { poziom: 2, pole: P2, br: br("2026/27"), zrodla: ["https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Unia Skierniewice, 14.12.2026", FH_1] },
  "Warta Poznań": { poziom: 2, pole: P2, br: br("2026/27"), zrodla: ["https://stalmielec.com \u2014 fotorelacja z meczu Stal Mielec \u2013 Warta Pozna\u0144, 12.10.2026", "https://wartapoznan.pl/kadra/", FH_1] },
  "ŁKS Łódź": { poziom: 2, pole: P3, br: br("2026/27", "2026/27", "2025/26"), zrodla: ["https://kspolonia.pl \u2014 galeria z meczu \u0141KS\u2013Polonia Warszawa", "https://lechia.pl — galeria z meczu ŁKS–Lechia, 29.11.2026 (trzeci)", "https://mkppogonsiedlce.pl \u2014 galeria z meczu \u0141KS\u2013Pogo\u0144", FH_1], uwaga: "jest też koszulka pucharowa" },
  // ——— Betclic 2. Liga ———
  "Avia Świdnik": { poziom: 3, pole: P2, br: br("2026/27"), zrodla: ["https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 Avia, 3.10.2026", FH_2] },
  "Chojniczanka Chojnice": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl \u2014 galeria z meczu Chojniczanka\u2013Sandecja", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Mied\u017a \u2013 Chojniczanka, 19.07.2026 (sparing)", "https://mkschojniczanka.pl/druzyny/i-druzyna/", FH_2] },
  "GKS Tychy": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl \u2014 galeria z meczu GKS Tychy\u2013Sandecja", "https://mkppogonsiedlce.pl \u2014 galeria z meczu GKS Tychy\u2013Pogo\u0144", "https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 GKS Tychy, 15.08.2026", FH_2] },
  "Górnik Łęczna": { poziom: 3, pole: ["2026/27", "brak", "2026/27"], br: br("2026/27", "2026/27"), zrodla: ["https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 G\u00f3rnik \u0141\u0119czna, 6.11.2026", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu G\u00f3rnik \u0141\u0119czna \u2013 Chojniczanka, 5.10.2026", "https://gornikleczna.pl/players", "https://gornikleczna.pl/players", FH_2], uwaga: "domowy i trzeci — wyjazdowego nie opublikowano" },
  "Hutnik Kraków": { poziom: 3, pole: P3, br: br("2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Hutnik–Sandecja", "https://zawiszabydgoszcz.pl \u2014 zdj\u0119cia z meczu Hutnik \u2013 Zawisza, 13.09.2026", FH_2] },
  "Lechia Zielona Góra": { poziom: 3, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl \u2014 galeria z meczu Sandecja\u2013Lechia ZG", "https://sandecja.pl — galeria z meczu Sandecja–Lechia ZG", "https://zawiszabydgoszcz.pl \u2014 zdj\u0119cia z meczu Zawisza \u2013 Lechia Zielona G\u00f3ra, 17.08.2026", FH_2] },
  "Legia II Warszawa": { poziom: 3, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Legia II–Sandecja", "https://zawiszabydgoszcz.pl \u2014 zdj\u0119cia z meczu Zawisza \u2013 Legia II, 30.08.2026", FH_2, "https://sklep.legia.com/?s=bramkarska&post_type=product"], uwaga: "rezerwy grają w domowym i bramkarskich pierwszej drużyny" },
  "Olimpia Grudziądz": { poziom: 3, pole: P3, br: br("2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Sandecja–Olimpia Grudziądz", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Chojniczanka \u2013 Olimpia Grudzi\u0105dz, 20.09.2026", FH_2], uwaga: "trzeci — specjalny" },
  "Podhale Nowy Targ": { poziom: 3, pole: P2, br: br("2026/27"), zrodla: ["https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Podhale \u2013 Resovia, 22.08.2026", FH_2] },
  "Rekord Bielsko-Biała": { poziom: 3, pole: P2, br: br("2026/27"), zrodla: ["https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Rekord \u2013 Chojniczanka, 9.11.2026", FH_2] },
  "Resovia": { poziom: 3, pole: P2, br: br("2026/27", "2026/27", "2026/27"), zrodla: ["https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 G\u00f3rnik \u0141\u0119czna, 6.11.2026", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Chojniczanka \u2013 Resovia, 6.09.2026", "https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 Arka, 2.09.2026", "https://cwks-resovia.pl/druzyna/", FH_2] },
  "Sandecja Nowy Sącz": { poziom: 3, pole: P3, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Sandecja–Podhale (sparing)", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Sandecja \u2013 Chojniczanka, 3.08.2026", "https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 Sandecja, 28.08.2026", FH_2] },
  "Sokół Kleczew": { poziom: 3, pole: P2, br: br("2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Sokół–Sandecja", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Sok\u00f3\u0142 Kleczew \u2013 Chojniczanka, 31.08.2026", FH_2] },
  "Stal Stalowa Wola": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Stal Stalowa Wola–Sandecja", "https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Stal Stalowa Wola \u2013 Resovia, 20.09.2026", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Chojniczanka \u2013 Stal Stalowa Wola, 23.08.2026", FH_2] },
  "Zawisza Bydgoszcz": { poziom: 3, pole: P2, br: br("2026/27"), zrodla: ["https://sandecja.pl — galeria z meczu Sandecja–Zawisza", "https://zawiszabydgoszcz.pl \u2014 zdj\u0119cia z meczu \u015al\u0105sk II \u2013 Zawisza, 2.11.2026", FH_2] },
  "Znicz Pruszków": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://sandecja.pl \u2014 galeria z meczu Sandecja\u2013Znicz", "https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu Chojniczanka \u2013 Znicz, 10.08.2026", FH_2] },
  "Śląsk II Wrocław": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: [FH_2, "https://sklep.slaskwroclaw.pl/?s=bramkarska&post_type=product"], uwaga: "bramkarskie jak pierwsza drużyna" },
  "Świt Szczecin": { poziom: 3, pole: P2, br: br("2026/27", "2026/27"), zrodla: ["https://mkschojniczanka.pl \u2014 zdj\u0119cia z meczu \u015awit \u2013 Chojniczanka, 13.09.2026", "https://cwks-resovia.pl \u2014 zdj\u0119cia z meczu Resovia \u2013 \u015awit, 25.11.2026", FH_2] },
};

/** Czy komplet (rola z pola 0–2 / bramkarski 0–2) jest prawdziwy według rejestru. */
export const prawdziwyWRejestrze = (s: StanKompletu) => s === "2026/27" || s === "2025/26" || s === "real";
