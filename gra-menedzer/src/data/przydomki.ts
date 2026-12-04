import { PRZYDOMKI_GEN, uzupelnij } from "./wojewodztwaGenDane";
// Realne, powszechnie znane przydomki klubów (koloryt). Tylko potwierdzone — reszta bez przydomka.
export const PRZYDOMKI: Record<string, string> = {
  "Wisła Kraków": "Biała Gwiazda",
  "Cracovia": "Pasy",
  "Wieczysta Kraków": "Wieczni",
  "Hutnik Kraków": "Hutnicy",
  "Garbarnia Kraków": "Brązowi",
  "Sandecja Nowy Sącz": "Biało-czarni",
  "Lech Poznań": "Kolejorz",
  "Legia Warszawa": "Wojskowi",
  "Lechia Gdańsk": "Biało-zieloni",
  "Arka Gdynia": "Żółto-niebiescy",
  "Bałtyk Gdynia": "Portowcy znad Zatoki",
  "Górnik Zabrze": "Górnicy",
  "Ruch Chorzów": "Niebiescy",
  "Raków Częstochowa": "Medaliki",
  "Pogoń Szczecin": "Portowcy",
  "Śląsk Wrocław": "Wojskowi z Wrocławia",
  "Widzew Łódź": "RTS",
  "Zawisza Bydgoszcz": "Niebiescy z Bydgoszczy",
  "Gryf Wejherowo": "Gryfy",
  // Przydomki ZP/KP (pl.wikipedia)
  "Kotwica Kołobrzeg": "Kotwa",
  "Dąb Dębno": "Biało-Zieloni",
  "Gwardia Koszalin": "Trójkolorowi",
  "Sparta Brodnica": "Żółto-czarni (Gialloneri)",
  "Lech Rypin": "Leszek",
  "Cuiavia Inowrocław": "Biało-Zieloni",
  "Pomorzanin Toruń": "Pomorek",
  "Polonia Bydgoszcz": "Biało-Czerwoni",
  "Elana Toruń": "Żółto-Niebiescy",
  "Świt Szczecin": "Duma Dzielnicy",
  "Błękitni Stargard": "Kolejarze",
  "Bałtyk Koszalin": "Biało-niebiescy",

  // Przydomki klubów mał/pom z Wikipedii (infoboxy, weryfikacja przez wyszukiwarkę)
  "Chełmianka Chełm": "Chełmska Husaria",
  "Flota Świnoujście": "Wyspiarze",
  "Hetman Zamość": "Hetman Wielki Koronny",
  "KKS 1925 Kalisz": "Cebulorz",
  "KSZO Ostrowiec Świętokrzyski": "Pomarańczowo-czarni",
  "Okocimski KS Brzesko": "Piwosze",
  "Siarka Tarnobrzeg": "Siarkowcy",
  "Star Starachowice": "Zielono-czarni",
  "Tarnovia Tarnów": "Tovia",
  "Unia Tarnów": "Jaskółki",
  "Victoria 1918 Jaworzno": "Vica",
  "Wisłoka Dębica": "Biało-Zieloni",

  // Przydomki ZP/KP z Wikipedii (zweryfikowane)
  "Olimpia Grudziądz": "Gieksa",
  "Włocłavia Włocławek": "Szlachta Kujaw",
  // Podlaskie i III liga gr. I — przydomki potwierdzone w źródłach
  "Wigry Suwałki": "Biało-Niebiescy, Wigierki",
  "Warta Sieradz": "Biało-zieloni",
  "Pelikan Łowicz": "Pasiaki",
  "Ząbkovia Ząbki": "Dolcan",
  "Olimpia Elbląg": "Żółto-biało-niebiescy, Związkowi, Olimpijczycy",
  "Lechia Tomaszów Mazowiecki": "Lechiści",
  "ŁKS Łomża": "eŁKaeSiacy",
  "MOSP Białystok": "MOSP",
  // Warmińsko-mazurskie i podlaskie (pl.wikipedia)
  "Jagiellonia Białystok": "Jaga",
  "Stomil Olsztyn": "Duma Warmii",
  "Concordia Elbląg": "Słoniki",
  "Sokół Ostróda": "Sokoły",
  "Mamry Giżycko": "GieKSa",
  "MKS Mazur Ełk": "Mazurek",
  "Jeziorak Iława": "Jeziorowcy",
  "Granica Kętrzyn": "KKS",
  "Warmia Olsztyn": "Duma Zatorza",
  "Drwęca Nowe Miasto Lubawskie": "Biało-niebiescy",
  // Warmińsko-mazurskie — przydomki potwierdzone w źródłach
  "Wel Lidzbark": "„Welowcy”",
  // Warmińsko-mazurskie (runda 2) — przydomki potwierdzone w źródłach
  "Constract Lubawa": "Konstruktorzy",
  // Pomorskie (runda 2) — przydomki potwierdzone w źródłach
  "Pogoń Lębork": "Sprinterzy",
  "Gryf Słupsk": "Rycerze Księstwa Słupskiego",
  "KP Starogard Gdański": "Duma Kociewia",
  "Stoczniowiec Gdańsk": "Stoczniowcy",
  "Pomezania Malbork": "Pomka",
  "Kaszubia Kościerzyna": "Duma Kaszub",
  "Rodło Kwidzyn": "Rodełko",
  "Bytovia Bytów": "Czarne Wilki",
  // Podlaskie (runda 2) — przydomki potwierdzone w źródłach
  "Warmia Grajewo": "Wilki",
  "Biebrza Goniądz": "Niedźwiedzie",
  // Zachodniopomorskie (runda 2) — przydomki potwierdzone w źródłach
  "Okręt Szczecin": "Okrętowcy",
  "Stal Szczecin": "Stalowcy",
  "Hutnik Szczecin": "Duma Stołczyna",
  "Energetyk Gryfino": "Energia",
  // Kujawsko-Pomorskie (runda 2) — przydomki potwierdzone w źródłach
  "Legia Chełmża": "Trójkolorowi",
  "Goplania Inowrocław": "Kolejorz",
  "Czarni Wierzchosławice": "Wierzchołki",
  "Stal Grudziądz": "Staleczka",
  "Unia Janikowo": "Duma Kujaw",
  // Małopolska (runda 2) — przydomki potwierdzone w źródłach
  // „BKS Bochnia” — usunięte „Ekipa z Solnego Grodu” (hasło kibiców, nie przydomek klubu; audyt 4.12.2026)
  "Kabel Kraków": "Kablarze",
  "Przebój Wolbrom": "Trójkolorowi",
  "Clepardia Kraków": "Cleosia",
  // podlaskie (runda 4) (runda 2) — przydomki potwierdzone w źródłach
  "Tur Bielsk Podlaski": "Tury",
  "Cresovia Siemiatycze": "Cresa",
  "Sparta Augustów": "Spartanie",
  // kujawsko-pomorskie (runda 4) (runda 2) — przydomki potwierdzone w źródłach
  "Wisła Dobrzyń nad Wisłą": "Wiślacy",
  "Pogoń Mogilno": "Pogoniści",
  "Unia Wąbrzeźno": "Unici",
  "Start Pruszcz": "Startowcy",
  "Kujawiak Kowal": "Kujawiacy",
  "Chełminianka Chełmno": "Duma Ziemi Chełmińskiej",
  "Wisła Nowe": "Nadwiślańskie Lwy",
  "Unia Gniewkowo": "Unici",
  "Pałuczanka Żnin": "Pałuczanie",
  "Gopło Kruszwica": "Goplanie",
  "Zdrój Ciechocinek": "Zdrojanie",
  // Zachodniopomorskie (runda 4) (runda 2) — przydomki potwierdzone w źródłach
  "Darłovia Darłowo": "Darłoviacy",
  "Vineta Wolin": "Wikingowie",
  // Warmińsko-mazurskie (runda 4) (runda 2) — przydomki potwierdzone w źródłach
  "Mazur Pisz": "Duma Mazur",
  "Błękitni Orneta": "Duma Miasta Smoka",
  "DKS Dobre Miasto": "Synowie Warmii",
  "Motor Lubawa": "Motorowcy",
  "Polonia Iłowo": "Poloniści",
  "Rominta Gołdap": "Kresowiacy",
  "Zatoka Braniewo": "Duma Warmii",
  // Pomorskie (runda 4) (runda 2) — przydomki potwierdzone w źródłach
  "Piast Człuchów": "Duma Człuchowa",
  // Pomorskie (runda 2) — przydomki potwierdzone w źródłach
  "Styna Godziszewo": "Kociewscy Rossoneri",
  "Stolem Gniewino": "Stolemy",
  "Radunia Stężyca": "Duma Kaszub",
  // Małopolska (runda 2) — przydomki potwierdzone w źródłach
  "Beskid Andrychów": "Beskidowcy",
  "MKS Fablok Chrzanów": "Chrzanowska Lokomotywa",
  "Glinik Gorlice": "Duma Miasta Światła",
  "Kolejarz Stróże": "Diabły",
  "Unia Oświęcim": "Uniści",
  "Wisła Szczucin": "Duma Powiśla",
  "Wanda Kraków": "Wandeczka",
  // Lubuskie i opolskie (kibice.fandom.com, pl.wikipedia)
  "Stilon Gorzów Wielkopolski": "Stilonowcy",
  "Carina Gubin": "Obuwnicy",
  "Celuloza Kostrzyn": "Papierowi",
  "Czarni Żagań": "Czarne Diabły",
  "Dozamet Nowa Sól": "Dozametowcy",
  "Lechia Zielona Góra": "Duma Zielonej Góry",
  "Lubuszanin Drezdenko": "Lubuszanka",
  "Orzeł Międzyrzecz": "Orłowcy",
  "Pogoń Skwierzyna": "Lwy",
  "Pogoń Świebodzin": "Meblarze",
  "Polmo Kożuchów": "Polmowcy",
  "Polonia Słubice": "Duma Pogranicza",
  "Promień Żary": "Duma Łużyc",
  "Stal Jasień": "Stalowcy",
  "Ilanka Rzepin": "Kolejarze",
  "Odra Opole": "Oderka",
  "Chemik Kędzierzyn-Koźle": "Chemicy",
  "MKS Kluczbork": "Kluczborscy",
  "Ruch Zdzieszowice": "Zdzichy",
  "Stal Brzeg": "Stalowcy",
  "Start Namysłów": "Startowcy",
  "Unia Krapkowice": "Władcy Krapkowic",
  "Włókniarz Kietrz": "Trójkolorowi",
  // Lubuskie — Zielona Góra (runda 2) — przydomki potwierdzone w źródłach
  "Tęcza Krosno Odrzańskie": "Tęczowi",
  "ZAP Syrena Zbąszynek": "Kolejarze",
  "MKS Nowe Miasteczko": "Meblarz",
  "Lech Sulechów": "Sulechowscy Rycerze",
  "Fadom Nowogród Bobrzański": "Betonowcy",
  "Klon Babimost": "Lotnicy",
  "Polonia Nowe Kramsko": "Lotnicy",
  // Lubuskie — Gorzów / III liga gr. III (runda 2) — przydomki potwierdzone w źródłach
  "Celuloza Kostrzyn nad Odrą": "Papierowi",
  "Zagłębie Sosnowiec": "Zagłębiacy",
  "Górnik Polkowice": "KSG (Klub Sportowy Górnik)",
  "ROW 1964 Rybnik": "Grubiorze",
  "Barycz Sułów": "Kabanosy",
  "Karkonosze Jelenia Góra": "Karki",
  // Opolskie — południe (runda 2) — przydomki potwierdzone w źródłach
  "Pogoń Prudnik": "Pogoniści",
  // Lubuskie (runda 2) (runda 2) — przydomki potwierdzone w źródłach
  "Zjednoczeni Przytoczna": "GieKaeS",
  "Korona Kożuchów": "Polmowcy",
  // Opolskie (runda 2) (runda 2) — przydomki potwierdzone w źródłach
  "GKS Głuchołazy": "biało-niebiescy",
  // Lubuskie (runda 7) (runda 2) — przydomki potwierdzone w źródłach
  "Zorza Ochla": "Zorzałka",
  // Lubuskie (runda 7) (runda 2) — przydomki potwierdzone w źródłach
  "Leśnik Słone": "Leśnicy",
  // Opolskie (runda 8) (runda 2) — przydomki potwierdzone w źródłach
  "Agra Zawada (k. Opola)": "Bociany",
  // Audyt 4.12.2026: z przydomków usunięte nazwy grup kibicowskich i ich hasła (np. „Fanatycy …”, „… Charaktery”, „Wojownicy
  // Południa” — prawdziwe nazwy grup tylko na flagach), dawny sponsor (Podbeskidzie), określenie obraźliwe (Wołów) i nazwy
  // regionów/miast zamiast klubu (Świdnica, Siewierz, Tarnowskie Góry). Pierwszy przydomek z listy trafia do komentarza i haseł.
  "BKS Stal Bielsko-Biała": "Bialska Stal",
  "Beskid Skoczów": "Beskidowcy",
  "Bielawianka Bielawa": "Biało-Niebiescy",
  "CKS Czeladź": "CeKSa, Rodowici Zagłębiacy, Czeladzianie",
  "Chojnowianka Chojnów": "Niebiesko-Biali",
  "Chrobry Głogów": "Chagiery, ChG, Chrobrasy",
  "Concordia Knurów": "Concordia, Biało-Zielono-Czarni, Duma Powiatu",
  "GKS Katowice": "GieKSa, GieKSiarze",
  "Szombierki Bytom": "Zieloni, Szombry, Szombierkorze",
  "GKS Tychy": "Tyscy, Tyszanie",
  "Grunwald Ruda Śląska": "Zieloni, Duma Rudy Śląskiej",
  "Gwarek Tarnowskie Góry": "Srebrna drużyna",
  "Góral 1956 Żywiec": "Górale, ZKS (Zbójnicki Klub Sportowy)",
  "Górnik 09 Mysłowice": "Kocina, Duma Mysłowic",
  "Górnik Piaski": "Duma Dzielnicy, Zielono-Czarni, KSG (KS Górnik)",
  "Górnik Pszów": "Zielono-Czarni",
  "Górnik Wałbrzych": "Biało-Niebiescy",
  "MKS Myszków": "Niebiescy, Niebiesko-Biali",
  "Kryształ Stronie Śląskie": "Biało-Niebiescy, Ludzie z Kryształu",
  "Lechia Dzierżoniów": "Trójkolorowi",
  "Miedź Legnica": "Miedzianka",
  "Naprzód Rydułtowy": "Żółto-Czarni",
  "Nysa Kłodzko": "Duma Ziemi Kłodzkiej, Nysanie",
  "Nysa Zgorzelec": "Biało-Niebiescy, Nysunia, Duma Zgorzelca",
  "WTS Odra Wodzisław Śląski": "Odrzańscy, Niebiesko-Czerwoni",
  "Odra Ścinawa": "Oderka",
  "Olimpia Kowary": "Zielono-Biali",
  "MKP Wołów": "Woły",
  "CKS Piast Cieszyn": "Stelaki, Trójkolorowi, Duma Śląska Cieszyńskiego",
  "Piast Gliwice": "Piastunki, Koguty, Niebiesko-Czerwoni",
  "Piast Nowa Ruda": "Piastowcy, Zielono-Biało-Czerwoni",
  "Piast Żmigród": "biało-czerwono-zieloni",
  "Podbeskidzie Bielsko-Biała": "Górale, Bielszczanie",
  "ZKS Polar Wrocław": "Polarowcy, Duma Psiego Pola, Duma Zakrzowa",
  "Polonia Bystrzyca Kłodzka": "Duma Miasta",
  "Polonia Bytom": "Niebiesko-Czerwoni, Poloniści",
  "Polonia-Stal Świdnica": "Chlory",
  "Przemsza Siewierz": "Siewierzanie",
  "Rokita 1946 Brzeg Dolny": "Biało-Niebieskie Diabły, Fenole",
  "Ruch Radzionków": "Cidry, Ciderland",
  "Slavia Ruda Śląska": "KSS (Klub Sportowy Slavia), Slavioki, Rudziole",
  "Stal Chocianów": "Stalowcy",
  "Trojan Lądek Zdrój": "Czerwono-Zieloni",
  "Unia Racibórz": "Duma Raciborza, Niebiesko-Biali",
  "Urania Ruda Śląska": "Mietlorze, Duma Kochłowic, Duma Rudy Śląskiej",
  "MRKS Czechowice-Dziedzice": "Walca",
  "Warta Zawiercie": "Biało-Zieloni, Warciarze",
  "Zagłębie Dąbrowa Górnicza": "Duma Dąbrowy Górniczej, Zagłębiacy",
  "Zagłębie Lubin": "Miedziowi, Zagłębiacy, Miedziano-Biało-Zieloni",
  "Zagłębie Wałbrzych": "Thorez, Thoreziacy, Zielono-Czarni",
  "Zamek Kamieniec Ząbkowicki": "Zamkovia",
  "ŁTS Łabędy": "Łabędzioki, Łabędzie, Duma Dzielnicy",
  // Dolnośląskie A (runda 2) — przydomki potwierdzone w źródłach
  "Jaworzanka 1946 Jawor": "Kuźnia",
  "Pogoń Oleśnica": "Pogoniarze",
  // Śląskie A (runda 2) — przydomki potwierdzone w źródłach
  "Sarmacja Będzin": "Sarmaci Zagłębia",
  "Śląsk Świętochłowice": "Skałka",
  "AKS Mikołów": "Aksa",
  "Naprzód Lipiny": "Orły",
  "Niwka Sosnowiec": "Niweczka",
  "1.FC Katowice": "eFCyj",
  // Runda 10 (slaB_dane) (runda 2) — przydomki potwierdzone w źródłach
  "Górnik Radlin": "Emma",
  "GKS 62 Jastrzębie": "Jastrzębie",
  // Audyt 4.12.2026 (województwa z generatora): wpis ręczny ma pierwszeństwo przed PRZYDOMKI_GEN
  "Podlasie II Biała Podlaska": "Akademicy", // bez „Wschodnie Charaktery” (hasło kibiców)
};

export function przydomek(nazwa: string): string | undefined {
  return PRZYDOMKI[nazwa];
}
/** Jeden przydomek do zdania (komentarz, przyśpiewka, oprawa): pierwszy z listy „Biało-Niebiescy, Władcy Sudetów”,
 *  bez dopisku w nawiasie („ZKS (Zbójnicki Klub Sportowy)” → „ZKS”). Pełna lista — `przydomek()` (karta klubu). */
export function przydomekGlowny(p: string | undefined): string | undefined {
  const x = p?.split(",")[0].replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return x || undefined;
}
uzupelnij(PRZYDOMKI, PRZYDOMKI_GEN); // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
// Audyt 4.12.2026 — przydomki z generatora odrzucone: hasło/nazwa ekipy kibiców („Armia ze Staszowa”), dawna nazwa
// sponsorska („Dolcan”), sama nazwa klubu („Tur Turek”, „Górnik”, „Włókniarz”). Po uzupelnij(), więc przebudowa
// generatora (scripts/wojewodztwa) ich nie przywróci. Cudzysłowy z infoboksów („„Jaga””) zdejmowane.
for (const n of ["Olimpia Pogoń Staszów", "Ząbkovia II Ząbki", "Tur Turek", "Tur II Turek", "Górnik Kłodawa", "Włókniarz Zelów", "Włókniarz II Zelów"]) delete PRZYDOMKI[n];
for (const n in PRZYDOMKI) PRZYDOMKI[n] = PRZYDOMKI[n].replace(/[„”"]/g, "").trim();
