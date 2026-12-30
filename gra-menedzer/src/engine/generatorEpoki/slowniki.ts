// Słowniki generatora epoki — KLOCKI (rdzenie nazw, formy prawne klubów, sylaby wymyślonych firm, palety barw).
// Nazwy powstają z kompozycji (forma × rdzeń × miejscowość × region × epoka), więc nie ma skończonej listy klubów.
// Wszystkie firmy/sponsorzy są WYMYŚLONE (strażnik: PRAWDZIWE_MARKI).

/** Rdzenie ogólnopolskie (z odmianą w engine/odmiana.ts). */
export const RDZENIE_OGOLNE = [
  "Orzeł", "Sokół", "Iskra", "Grom", "Huragan", "Zryw", "Start", "Victoria", "Sparta", "Olimpia", "Polonia", "Pogoń", "Unia",
  "Tęcza", "Błękitni", "Zieloni", "Czarni", "Orlęta", "Burza", "Piorun", "Wicher", "Strzelec", "Gwiazda", "Jutrzenka", "Zorza",
  "Promień", "Płomień", "Dąb", "Granit", "Naprzód", "Piast", "Lotnik", "Rozwój", "Strażak", "Żbik", "Orkan", "Zenit", "Rekord",
];

/** Rdzenie regionalne (rzeki, krainy, góry, tradycje zawodowe) — dla każdego województwa; nowe województwa: ogólne + słowa z nazw lig. */
export const RDZENIE_REGIONU: Record<string, string[]> = {
  "małopolskie": ["Beskid", "Gorce", "Halny", "Watra", "Raba", "Dunajec", "Skawa", "Szreniawa", "Krakus", "Jordan"],
  "śląskie": ["Górnik", "Hutnik", "Kolejarz", "Naprzód", "Sztygar", "Przemsza", "Beskid", "Iskra", "Płomień", "Rozwój"],
  "opolskie": ["Odra", "Stobrawa", "Małapanew", "Polonia", "Unia", "Start", "Ruch", "Kolejarz"],
  "dolnośląskie": ["Odra", "Bóbr", "Kwisa", "Ślęza", "Barycz", "Sudety", "Karkonosze", "Nysa", "Górnik", "Polonia"],
  "lubuskie": ["Odra", "Warta", "Obra", "Bóbr", "Dąb", "Lubuszanin", "Kolejarz", "Pogoń"],
  "zachodniopomorskie": ["Pogoń", "Gryf", "Bałtyk", "Rega", "Ina", "Sztorm", "Kotwica", "Pomorzanin", "Flota"],
  "pomorskie": ["Gryf", "Kaszuby", "Jantar", "Bałtyk", "Sztorm", "Wierzyca", "Radunia", "Kotwica", "Orkan"],
  "kujawsko-pomorskie": ["Kujawiak", "Wisła", "Drwęca", "Brda", "Goplania", "Notecianka", "Unia"],
  "warmińsko-mazurskie": ["Mazur", "Warmia", "Łyna", "Pisa", "Mamry", "Kormoran"],
  "podlaskie": ["Puszcza", "Narew", "Biebrza", "Żubr", "Tur", "Supraśl"],
  "świętokrzyskie": ["Łysica", "Nida", "Kamienna", "Czarna", "Świt", "Granat"],
  "wielkopolskie": ["Warta", "Prosna", "Obra", "Lech", "Polonia", "Sokół"],
  "mazowieckie": ["Narew", "Bug", "Pilica", "Mazowsze", "Kurpie", "Legion"],
  "łódzkie": ["Pilica", "Warta", "Bzura", "Włókniarz", "Ner"],
  "lubelskie": ["Bug", "Wieprz", "Tanew", "Lublinianka", "Roztocze", "Motor"],
  "podkarpackie": ["Wisłok", "San", "Bieszczady", "Karpaty", "Wisłoka", "Stal"],
};

/** Rdzenie dzielnicowe/akademijne (nowoczesne, miejskie). */
export const RDZENIE_AKADEMII = ["Talent", "Champions", "Junior", "Football Academy", "Młode Orły", "Szkółka", "Progres", "Gol", "Akademia"];

/** Formy prawne / statusowe (realia PL). `m` — tylko miasto, `w` — tylko wieś, `*` — wszędzie. */
export const FORMY: { f: string; gdzie: "m" | "w" | "*"; waga: number }[] = [
  { f: "LKS", gdzie: "w", waga: 6 }, { f: "LZS", gdzie: "w", waga: 3 }, { f: "GLKS", gdzie: "w", waga: 2 }, { f: "GKS", gdzie: "*", waga: 2 },
  { f: "KS", gdzie: "*", waga: 4 }, { f: "MKS", gdzie: "m", waga: 3 }, { f: "UKS", gdzie: "*", waga: 5 }, { f: "", gdzie: "*", waga: 7 },
  { f: "AP", gdzie: "m", waga: 3 }, { f: "FC", gdzie: "m", waga: 1 }, { f: "TS", gdzie: "*", waga: 1 }, { f: "SKS", gdzie: "m", waga: 1 },
];

/** Szkoły (UKS-y przy szkołach podstawowych — „Jedynka”, „Dwójka”). */
export const UKS_SZKOLNE = ["Jedynka", "Dwójka", "Trójka", "Czwórka", "Piątka", "Szóstka"];

/** Przydomki wynikające z rdzenia (tak mówią kibice). */
export const PRZYDOMEK_RDZENIA: Record<string, string> = {
  Orzeł: "Orły", Sokół: "Sokoły", Orlęta: "Orlęta", Żbik: "Żbiki", Żubr: "Żubry", Tur: "Tury", Lotnik: "Lotnicy", Strażak: "Strażacy",
  Górnik: "Górnicy", Hutnik: "Hutnicy", Kolejarz: "Kolejarze", Gryf: "Gryfy", Kormoran: "Kormorany", Kujawiak: "Kujawiacy", Mazur: "Mazurzy",
  Czarni: "Czarni", Zieloni: "Zieloni", Błękitni: "Błękitni", Beskid: "Górale", Gorce: "Górale", Halny: "Górale", Bałtyk: "Rybacy", Kotwica: "Marynarze", Flota: "Marynarze",
  Sztygar: "Sztygarzy", Piorun: "Pioruny", Burza: "Burzowi", Strzelec: "Strzelcy",
};

/** Barwy z rdzenia (spójność: Zieloni są zieloni, Bałtyk niebieski, Gryf czerwono-biały itd.). */
export const BARWY_RDZENIA: Record<string, [string, string][]> = {
  Zieloni: [["#0a7d3b", "#ffffff"]], Czarni: [["#1a1a1a", "#ffffff"], ["#1a1a1a", "#f6c700"]], Błękitni: [["#3aa0dc", "#ffffff"]],
  Orzeł: [["#ffffff", "#c8102e"], ["#c8102e", "#ffffff"]], Orlęta: [["#ffffff", "#c8102e"]], Bałtyk: [["#1a6aa8", "#ffffff"], ["#1a6aa8", "#f6c700"]],
  Jantar: [["#f2a900", "#1a1a1a"], ["#f2a900", "#1a3a6e"]], Gryf: [["#c8102e", "#ffffff"], ["#c8102e", "#1a1a1a"]], Kaszuby: [["#1a1a1a", "#f6c700"]],
  Górnik: [["#1a1a1a", "#f6c700"], ["#0a7d3b", "#1a1a1a"]], Hutnik: [["#1560bd", "#ffffff"], ["#6b7280", "#c8102e"]], Kolejarz: [["#13184a", "#ffffff"], ["#6b7280", "#c8102e"]],
  Puszcza: [["#2e6b34", "#ffffff"], ["#2e6b34", "#f6c700"]], Żubr: [["#5b3a1e", "#ffffff"]], Dąb: [["#2e6b34", "#ffffff"]], Granit: [["#6b7280", "#ffffff"]],
  Płomień: [["#e8711a", "#1a1a1a"], ["#c8102e", "#f6c700"]], Iskra: [["#c8102e", "#f6c700"], ["#e8711a", "#ffffff"]], Tęcza: [["#6a1b9a", "#f6c700"], ["#1560bd", "#f6c700"]],
  Pogoń: [["#13184a", "#c8102e"], ["#1560bd", "#c8102e"]], Unia: [["#1560bd", "#ffffff"], ["#c8102e", "#1560bd"]], Polonia: [["#1a1a1a", "#ffffff"], ["#ffffff", "#c8102e"]],
  Sztorm: [["#13184a", "#3aa0dc"]], Kotwica: [["#13184a", "#ffffff"]], Flota: [["#13184a", "#ffffff"]], Odra: [["#1560bd", "#ffffff"]], Warta: [["#0a7d3b", "#ffffff"]],
  Wisła: [["#1560bd", "#ffffff"], ["#c8102e", "#ffffff"]], Beskid: [["#0a7d3b", "#ffffff"]], Halny: [["#3aa0dc", "#ffffff"]], Gorce: [["#2e6b34", "#ffffff"]],
  Strażak: [["#c8102e", "#1a1a1a"]], Lotnik: [["#3aa0dc", "#13184a"]], Mazur: [["#1560bd", "#f6c700"]], Kormoran: [["#1a1a1a", "#3aa0dc"]], Kujawiak: [["#c8102e", "#ffffff"]],
};

/** Typowe pary barw polskich klubów (biało-czerwoni, zielono-biali, żółto-niebiescy…). */
export const PALETA_KLUBOW: [string, string][] = [
  ["#c8102e", "#ffffff"], ["#ffffff", "#c8102e"], ["#0a7d3b", "#ffffff"], ["#1560bd", "#ffffff"], ["#f6c700", "#1560bd"], ["#1a1a1a", "#ffffff"],
  ["#13184a", "#c8102e"], ["#c8102e", "#1a1a1a"], ["#f6c700", "#0a7d3b"], ["#3aa0dc", "#ffffff"], ["#6a1b9a", "#ffffff"], ["#e8711a", "#1a1a1a"],
  ["#0a7d3b", "#f6c700"], ["#1560bd", "#f6c700"], ["#8b1a1a", "#f6c700"], ["#ffffff", "#0a7d3b"], ["#ffffff", "#1560bd"], ["#2e6b34", "#c8102e"],
  ["#13184a", "#ffffff"], ["#c8102e", "#1560bd"], ["#6b7280", "#c8102e"], ["#00838f", "#ffffff"], ["#ad1457", "#ffffff"], ["#5b3a1e", "#f6c700"],
];

// ——— Wymyślone firmy (sponsorzy tytularni klubów i lig) — kompozycja sylab, nie lista prawdziwych marek ———
export const FIRMA_RDZEN = ["Bud", "Pol", "Agro", "Term", "Stal", "Drew", "Met", "Rol", "Trans", "Elektr", "Kom", "Hydr", "Kor", "Mar", "Bart", "Wik", "Lech", "Tom", "Dar", "Stan", "Gór", "Les", "Szkło", "Plast", "Mleko", "Piek", "Ogród", "Kamień", "Wod", "Grom"];
export const FIRMA_KONC = ["-Pol", "ex", "mex", "bud", "-Mar", "rol", "tech", "max", "-Trans", "ster", "kom", "-Med", "Sped", "-Instal", "-Dach", "pak", "plast", "-Serwis", "met", "-Hurt"];
export const FIRMA_BRANZA_LIGI = ["Bank Spółdzielczy", "Energetyka", "Ubezpieczenia", "Wodociągi", "Grupa", "Okna", "Hurtownia", "Instalacje", "Przewozy", "Rolnictwo"];
/** Krajowi sponsorzy tytularni lig centralnych (wymyśleni). */
export const SPONSOR_KRAJ_A = ["Wis", "Nadwiś", "Karpa", "Sudet", "Bałt", "Mazo", "Warmi", "Kujaw", "Polan", "Lechi", "Piast", "Orl", "Odr", "Tatr"];
export const SPONSOR_KRAJ_SUF = ["ex", "an", "ol", "ar", "on", "ia", "ix", "et"];
export const SPONSOR_KRAJ_B = ["Bank", "Energia", "Bet", "Telekom", "Paliwa", "Ubezpieczenia", "Kolej", "Mobile", "Invest"];

/** Prawdziwe marki — nie wolno ich wygenerować (strażnik wymyślonych nazw). */
export const PRAWDZIWE_MARKI = /\b(orlen|lotos|energa|enea|tauron|pge|kghm|pkn|pko|pekao|santander|mbank|ing|millennium|alior|bnp|allegro|biedronka|lidl|żabka|zabka|kaufland|auchan|carrefour|budimex|comarch|asseco|plus|orange|play|polsat|tvp|canal|fortuna|sts|betclic|superbet|totolotek|lotto|lv bet|etoto|forbet|ekstraklasa sa|decathlon|keeza|texom|unisport|hummel|jako|nike|adidas|puma|macron|erima|joma|interhall|superscore|r-gol|eurokan|eurotech|instal max|magic sport|football world|majer|tarmex|polbud|elektrim|agromex|metalaser|redbox|proton)\b/i;
