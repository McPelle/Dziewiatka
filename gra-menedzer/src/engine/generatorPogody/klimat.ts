// Klimat Polski dla generatora pogody: sieć stacji z normami miesięcznymi (średnia temperatura dobowa i suma opadów,
// orientacyjnie wg norm IMGW-PIB 1991–2020), wiatr średni, plus cechy położenia (wysokość n.p.m., odległość od Bałtyku,
// góry, kotliny, doliny, „biegun zimna"). Klimat dowolnego miejsca = interpolacja stacji (IDW) zredukowana do poziomu
// morza i przeliczona na wysokość miejscowości (−0,6°C/100 m). Dzięki temu działa dla wszystkich 16 województw i każdej
// miejscowości z danych gry — także nowych (wystarczą współrzędne albo samo województwo).
import { wspolrzedneMiasta } from "../../data/miasta";
import { dolina, gorskie, kotlina, mrozne, nadmorskie } from "../../data/geografiaPogody"; // nie z ../pogoda — cykl pogoda ↔ generatorPogody
import { hashTekstu } from "./szum";

export interface Stacja { nazwa: string; lat: number; lon: number; h: number; T: number[]; P: number[]; wiatr: number }

// Normy miesięczne (I–XII): T = średnia temperatura dobowa [°C], P = suma opadów [mm]; wiatr = średnia prędkość [m/s].
// Wartości zaokrąglone, orientacyjne (normy klimatyczne 1991–2020 publikowane przez IMGW-PIB i klimat.imgw.pl).
export const STACJE: Stacja[] = [
  // wybrzeże i Pomorze
  { nazwa: "Gdańsk", lat: 54.38, lon: 18.6, h: 10, wiatr: 3.8, T: [-0.3, 0.3, 2.9, 7.6, 12.3, 15.9, 18.4, 18.1, 13.9, 9.0, 4.5, 1.0], P: [37, 29, 33, 30, 50, 64, 77, 70, 58, 49, 45, 41] },
  { nazwa: "Łeba", lat: 54.75, lon: 17.53, h: 2, wiatr: 4.8, T: [0.2, 0.3, 2.5, 6.6, 11.1, 14.9, 17.6, 17.6, 13.9, 9.3, 5.0, 1.6], P: [48, 35, 39, 32, 49, 63, 79, 77, 67, 63, 62, 56] },
  { nazwa: "Kołobrzeg", lat: 54.18, lon: 15.58, h: 3, wiatr: 4.8, T: [0.9, 1.1, 3.3, 7.4, 11.8, 15.4, 17.9, 17.9, 14.2, 9.7, 5.4, 2.1], P: [45, 34, 38, 32, 50, 58, 70, 66, 57, 53, 52, 50] },
  { nazwa: "Szczecin", lat: 53.43, lon: 14.55, h: 20, wiatr: 3.6, T: [0.6, 1.3, 4.3, 9.2, 13.9, 17.2, 19.4, 18.9, 14.6, 9.4, 4.9, 1.7], P: [42, 33, 40, 33, 50, 58, 71, 57, 47, 39, 40, 44] },
  { nazwa: "Chojnice", lat: 53.7, lon: 17.56, h: 165, wiatr: 3.6, T: [-1.3, -0.8, 2.3, 7.4, 12.4, 15.8, 18.0, 17.6, 13.1, 8.1, 3.5, 0.0], P: [45, 35, 40, 33, 55, 65, 85, 70, 60, 52, 50, 48] },
  { nazwa: "Elbląg", lat: 54.17, lon: 19.4, h: 40, wiatr: 3.8, T: [-1.0, -0.3, 2.8, 7.9, 12.8, 16.3, 18.6, 18.1, 13.6, 8.5, 3.9, 0.3], P: [40, 32, 35, 33, 55, 70, 85, 75, 63, 55, 50, 45] },
  // północny wschód — „biegun zimna"
  { nazwa: "Olsztyn", lat: 53.77, lon: 20.48, h: 120, wiatr: 3.4, T: [-2.2, -1.4, 1.9, 7.4, 12.7, 16.1, 18.3, 17.7, 12.9, 7.7, 3.1, -0.9], P: [38, 32, 35, 35, 58, 70, 85, 70, 58, 50, 45, 43] },
  { nazwa: "Suwałki", lat: 54.1, lon: 22.95, h: 175, wiatr: 3.8, T: [-3.9, -3.1, 0.7, 7.0, 12.5, 15.8, 17.9, 17.2, 12.2, 6.7, 2.0, -2.3], P: [35, 30, 32, 36, 60, 72, 85, 70, 55, 50, 45, 40] },
  { nazwa: "Białystok", lat: 53.1, lon: 23.17, h: 150, wiatr: 3.3, T: [-3.0, -2.1, 1.6, 7.8, 13.2, 16.5, 18.5, 17.8, 12.7, 7.3, 2.6, -1.6], P: [35, 30, 33, 36, 60, 68, 85, 65, 55, 45, 42, 40] },
  // pas nizin
  { nazwa: "Bydgoszcz", lat: 53.1, lon: 18.0, h: 70, wiatr: 3.3, T: [-0.6, 0.3, 3.6, 8.9, 13.8, 17.2, 19.3, 18.7, 14.0, 8.8, 4.0, 0.5], P: [30, 25, 30, 28, 50, 55, 75, 58, 42, 35, 35, 34] },
  { nazwa: "Poznań", lat: 52.42, lon: 16.83, h: 85, wiatr: 3.5, T: [-0.2, 0.8, 4.2, 9.6, 14.4, 17.7, 19.8, 19.3, 14.5, 9.2, 4.4, 0.9], P: [33, 29, 33, 30, 52, 58, 77, 60, 43, 36, 34, 36] },
  { nazwa: "Gorzów Wielkopolski", lat: 52.73, lon: 15.25, h: 40, wiatr: 3.1, T: [0.1, 1.0, 4.3, 9.6, 14.4, 17.7, 19.8, 19.3, 14.6, 9.3, 4.6, 1.2], P: [40, 32, 37, 32, 52, 58, 72, 56, 45, 38, 38, 42] },
  { nazwa: "Zielona Góra", lat: 51.93, lon: 15.5, h: 190, wiatr: 3.2, T: [0.0, 1.0, 4.4, 9.6, 14.3, 17.6, 19.6, 19.2, 14.5, 9.3, 4.6, 1.0], P: [40, 33, 38, 32, 55, 62, 80, 62, 45, 38, 38, 42] },
  { nazwa: "Kalisz", lat: 51.75, lon: 18.08, h: 140, wiatr: 3.3, T: [-0.6, 0.5, 4.0, 9.4, 14.2, 17.6, 19.6, 19.1, 14.2, 8.9, 4.1, 0.4], P: [32, 28, 32, 32, 50, 58, 70, 58, 42, 36, 34, 34] },
  { nazwa: "Warszawa", lat: 52.16, lon: 20.96, h: 106, wiatr: 3.4, T: [-1.0, 0.0, 3.6, 9.3, 14.3, 17.8, 19.7, 19.0, 14.0, 8.7, 3.9, 0.0], P: [35, 31, 34, 33, 58, 65, 80, 62, 50, 40, 38, 37] },
  { nazwa: "Siedlce", lat: 52.18, lon: 22.25, h: 146, wiatr: 3.2, T: [-2.4, -1.4, 2.3, 8.3, 13.5, 16.9, 18.9, 18.2, 13.1, 7.9, 3.1, -1.1], P: [32, 30, 33, 35, 55, 65, 75, 62, 50, 40, 37, 36] },
  { nazwa: "Łódź", lat: 51.72, lon: 19.4, h: 190, wiatr: 3.7, T: [-1.2, -0.1, 3.5, 9.0, 14.0, 17.4, 19.4, 18.8, 13.8, 8.6, 3.8, -0.1], P: [34, 30, 34, 35, 58, 64, 80, 62, 48, 39, 36, 36] },
  // południowy zachód — najcieplej
  { nazwa: "Wrocław", lat: 51.1, lon: 16.88, h: 120, wiatr: 3.2, T: [0.1, 1.2, 4.8, 10.0, 14.6, 18.0, 20.0, 19.6, 14.9, 9.6, 4.9, 1.0], P: [30, 27, 34, 32, 60, 66, 86, 65, 47, 36, 35, 33] },
  { nazwa: "Opole", lat: 50.63, lon: 17.97, h: 165, wiatr: 3.3, T: [0.2, 1.3, 4.9, 10.0, 14.6, 18.0, 19.9, 19.5, 14.8, 9.6, 4.9, 1.1], P: [33, 29, 36, 37, 65, 73, 91, 70, 50, 40, 37, 36] },
  // Sudety
  { nazwa: "Jelenia Góra", lat: 50.9, lon: 15.79, h: 342, wiatr: 2.4, T: [-2.0, -1.0, 2.6, 7.8, 12.5, 15.9, 17.8, 17.4, 12.8, 8.0, 3.4, -0.9], P: [45, 38, 48, 47, 75, 85, 105, 88, 62, 48, 48, 52] },
  { nazwa: "Kłodzko", lat: 50.43, lon: 16.6, h: 356, wiatr: 2.6, T: [-1.6, -0.6, 3.0, 8.3, 13.0, 16.4, 18.3, 17.8, 13.2, 8.3, 3.5, -0.5], P: [33, 30, 40, 45, 75, 85, 100, 82, 57, 40, 38, 38] },
  // Śląsk, Jura, Małopolska
  { nazwa: "Katowice", lat: 50.24, lon: 19.03, h: 284, wiatr: 3.0, T: [-1.0, 0.1, 3.6, 8.9, 13.7, 17.1, 19.0, 18.6, 13.8, 8.7, 4.0, 0.0], P: [44, 38, 45, 46, 77, 85, 100, 76, 62, 48, 45, 45] },
  { nazwa: "Częstochowa", lat: 50.81, lon: 19.1, h: 293, wiatr: 3.4, T: [-1.4, -0.4, 3.3, 8.7, 13.6, 17.0, 18.9, 18.4, 13.4, 8.4, 3.6, -0.5], P: [40, 35, 40, 42, 70, 78, 92, 72, 58, 45, 42, 42] },
  { nazwa: "Bielsko-Biała", lat: 49.81, lon: 19.0, h: 398, wiatr: 3.0, T: [-1.6, -0.6, 3.0, 8.3, 13.0, 16.4, 18.3, 17.9, 13.2, 8.6, 3.9, -0.6], P: [55, 50, 60, 65, 110, 120, 135, 100, 85, 65, 58, 58] },
  { nazwa: "Kraków", lat: 50.08, lon: 19.8, h: 237, wiatr: 2.4, T: [-1.2, 0.1, 3.8, 9.3, 14.1, 17.6, 19.4, 18.9, 14.0, 8.9, 4.1, -0.1], P: [36, 33, 38, 45, 78, 85, 98, 79, 60, 46, 40, 39] },
  { nazwa: "Nowy Sącz", lat: 49.63, lon: 20.69, h: 292, wiatr: 2.2, T: [-2.1, -0.9, 3.1, 8.7, 13.6, 16.9, 18.7, 18.1, 13.4, 8.4, 3.6, -1.0], P: [40, 40, 45, 58, 95, 105, 120, 90, 65, 50, 45, 45] },
  { nazwa: "Zakopane", lat: 49.29, lon: 19.96, h: 855, wiatr: 2.0, T: [-4.2, -3.4, -0.2, 4.9, 9.9, 13.3, 15.2, 14.8, 10.4, 6.2, 1.6, -2.9], P: [55, 55, 65, 85, 125, 150, 165, 120, 90, 70, 60, 60] },
  // południowy wschód
  { nazwa: "Rzeszów", lat: 50.11, lon: 22.04, h: 200, wiatr: 3.0, T: [-1.6, -0.4, 3.6, 9.2, 14.3, 17.8, 19.6, 19.0, 14.0, 8.7, 3.9, -0.4], P: [30, 30, 33, 46, 74, 85, 92, 70, 58, 45, 35, 34] },
  { nazwa: "Lesko", lat: 49.47, lon: 22.33, h: 420, wiatr: 2.5, T: [-3.1, -2.0, 1.9, 7.7, 12.7, 16.0, 17.8, 17.2, 12.6, 7.7, 2.9, -1.9], P: [42, 42, 45, 60, 90, 105, 115, 85, 70, 55, 48, 46] },
  { nazwa: "Kielce", lat: 50.81, lon: 20.69, h: 260, wiatr: 3.0, T: [-2.3, -1.1, 2.6, 8.2, 13.3, 16.8, 18.6, 18.0, 13.0, 7.8, 3.0, -1.1], P: [36, 33, 37, 42, 70, 76, 92, 70, 55, 45, 40, 40] },
  { nazwa: "Lublin", lat: 51.22, lon: 22.39, h: 238, wiatr: 3.3, T: [-2.4, -1.4, 2.4, 8.4, 13.6, 17.0, 18.9, 18.3, 13.2, 7.9, 3.0, -1.2], P: [31, 30, 33, 38, 63, 68, 82, 64, 55, 42, 36, 35] },
  { nazwa: "Zamość", lat: 50.7, lon: 23.2, h: 212, wiatr: 3.2, T: [-2.6, -1.6, 2.3, 8.3, 13.6, 17.0, 18.9, 18.2, 13.1, 7.8, 3.0, -1.4], P: [32, 32, 35, 42, 65, 72, 85, 68, 55, 42, 36, 36] },
];

// Środki województw (gdy miejscowość nie ma współrzędnych w danych gry). Nowe województwo bez wpisu → środek kraju.
export const SRODKI_WOJ: Record<string, [number, number]> = {
  "dolnośląskie": [51.0, 16.4], "kujawsko-pomorskie": [53.0, 18.5], "lubelskie": [51.2, 22.9], "lubuskie": [52.2, 15.3],
  "łódzkie": [51.6, 19.4], "małopolskie": [49.9, 20.2], "mazowieckie": [52.3, 21.0], "opolskie": [50.6, 17.9],
  "podkarpackie": [49.9, 22.2], "podlaskie": [53.3, 22.9], "pomorskie": [54.2, 18.0], "śląskie": [50.3, 19.0],
  "świętokrzyskie": [50.8, 20.8], "warmińsko-mazurskie": [53.8, 20.8], "wielkopolskie": [52.3, 17.2], "zachodniopomorskie": [53.6, 15.6],
};

// Wysokości n.p.m. (m) wybranych miejscowości — orientacyjnie (Wikipedia/PRNG). Pozostałe: szacunek z położenia.
const WYSOKOSCI: Record<string, number> = {
  "Zakopane": 850, "Kościelisko": 950, "Poronin": 750, "Bukowina Tatrzańska": 900, "Białka Tatrzańska": 680, "Nowy Targ": 590,
  "Szaflary": 640, "Czarny Dunajec": 680, "Jabłonka": 600, "Rabka-Zdrój": 500, "Rabka": 500, "Mszana Dolna": 410, "Limanowa": 400,
  "Krynica-Zdrój": 580, "Krynica": 580, "Muszyna": 450, "Piwniczna-Zdrój": 370, "Szczawnica": 480, "Krościenko nad Dunajcem": 420,
  "Maniowy": 540, "Nowy Sącz": 290, "Stary Sącz": 300, "Grybów": 340, "Gorlice": 330, "Jordanów": 430, "Maków Podhalański": 380,
  "Sucha Beskidzka": 350, "Myślenice": 290, "Andrychów": 330, "Wadowice": 270, "Kraków": 220, "Tarnów": 210, "Bochnia": 220,
  "Karpacz": 650, "Szklarska Poręba": 700, "Kowary": 480, "Jelenia Góra": 350, "Kamienna Góra": 440, "Lubawka": 500, "Mieroszów": 560,
  "Boguszów-Gorce": 550, "Głuszyca": 480, "Wałbrzych": 450, "Szczawno-Zdrój": 410, "Nowa Ruda": 400, "Kłodzko": 300, "Polanica-Zdrój": 380,
  "Duszniki-Zdrój": 550, "Kudowa-Zdrój": 400, "Bystrzyca Kłodzka": 370, "Lądek-Zdrój": 450, "Stronie Śląskie": 470, "Międzylesie": 460,
  "Świeradów-Zdrój": 600, "Złoty Stok": 330, "Głuchołazy": 290, "Prudnik": 270, "Świdnica": 240, "Bielawa": 330, "Dzierżoniów": 260,
  "Wisła": 430, "Ustroń": 400, "Istebna": 600, "Koniaków": 700, "Brenna": 420, "Szczyrk": 520, "Żywiec": 350, "Węgierska Górka": 400,
  "Milówka": 420, "Rajcza": 470, "Ujsoły": 550, "Korbielów": 650, "Bielsko-Biała": 320, "Cieszyn": 300, "Skoczów": 280,
  "Katowice": 270, "Gliwice": 220, "Zabrze": 240, "Bytom": 280, "Chorzów": 280, "Sosnowiec": 260, "Tychy": 250, "Rybnik": 240,
  "Jastrzębie-Zdrój": 260, "Częstochowa": 260, "Zawiercie": 330, "Olkusz": 330, "Wolbrom": 370,
  "Ustrzyki Dolne": 500, "Lesko": 380, "Sanok": 300, "Krosno": 300, "Jasło": 250, "Brzozów": 300, "Rymanów": 320, "Iwonicz-Zdrój": 400,
  "Dukla": 330, "Komańcza": 500, "Cisna": 600, "Przemyśl": 220, "Rzeszów": 210, "Dębica": 200, "Mielec": 180, "Stalowa Wola": 160,
  "Kielce": 260, "Ostrowiec Świętokrzyski": 220, "Starachowice": 240, "Skarżysko-Kamienna": 250, "Lublin": 200, "Zamość": 220,
  "Biłgoraj": 200, "Tomaszów Lubelski": 270, "Chełm": 200, "Kraśnik": 230, "Łódź": 210, "Warszawa": 100, "Radom": 170, "Płock": 100,
  "Białystok": 140, "Suwałki": 175, "Gołdap": 160, "Olsztyn": 120, "Elbląg": 20, "Gdańsk": 10, "Gdynia": 20, "Kartuzy": 210,
  "Kościerzyna": 170, "Szczecin": 20, "Koszalin": 40, "Bydgoszcz": 50, "Toruń": 60, "Poznań": 80, "Kalisz": 110, "Zielona Góra": 140,
  "Gorzów Wielkopolski": 40, "Wrocław": 120, "Opole": 165, "Legnica": 120, "Lubin": 130, "Głogów": 80, "Bolesławiec": 190,
};

// Wybrzeże Bałtyku (od Świnoujścia po Mierzeję Wiślaną) — do liczenia odległości od morza.
const BRZEG: [number, number][] = [
  [53.92, 14.25], [53.98, 14.45], [54.02, 14.68], [54.07, 14.9], [54.1, 15.2], [54.18, 15.57], [54.22, 15.8], [54.27, 16.0], [54.35, 16.2],
  [54.44, 16.4], [54.52, 16.6], [54.59, 16.86], [54.66, 17.1], [54.71, 17.3], [54.76, 17.55], [54.8, 17.8], [54.83, 18.1], [54.8, 18.42],
  [54.72, 18.6], [54.6, 18.8], [54.52, 18.55], [54.45, 18.58], [54.4, 18.67], [54.36, 19.0], [54.37, 19.3], [54.4, 19.6],
];

// Bieszczady, Beskid Niski i Pogórze (Podkarpacie) — uzupełnienie listy gór z pogoda.ts (tam: Małopolska, Śląsk, Sudety).
const GORY_PODKARPACIE = ["Ustrzyki Dolne", "Ustrzyki Górne", "Lesko", "Cisna", "Wetlina", "Komańcza", "Baligród", "Solina", "Polańczyk", "Rymanów", "Iwonicz", "Dukla", "Wysowa", "Uście Gorlickie"];
// Halny (fen): Podhale, Tatry, Pieniny i Bieszczady — ciepły, porywisty wiatr od października do kwietnia.
// Kotlina Krakowska i dolina Wisły pod Krakowem — mgły i inwersje (do uzupełnienia list z pogoda.ts).
const KOTLINY_DOD = ["Kraków", "Skawina", "Niepołomice", "Wieliczka", "Zabierzów", "Liszki", "Czernichów", "Sandomierz", "Jasło", "Sanok", "Krosno", "Przemyśl", "Kłodzko", "Jelenia Góra"];
const HALNY = ["Zakopane", "Kościelisko", "Poronin", "Bukowina", "Białka", "Nowy Targ", "Szaflary", "Czarny Dunajec", "Rabka", "Jabłonka", "Szczawnica", "Krościenko", "Maniowy", "Ustrzyki", "Cisna", "Wetlina", "Lesko"];

export interface Lokalizacja {
  miasto: string; woj?: string; lat: number; lon: number; h: number;
  /** odległość od Bałtyku [km] */ morze: number;
  gory: boolean; kotlina: boolean; dolina: boolean; mrozne: boolean; halny: boolean;
  /** normy miesięczne dla tego miejsca (już na jego wysokości) */ T: number[]; P: number[];
  /** średnia liczba dni z opadem ≥1 mm w miesiącu */ dniOpadu: number[];
  /** średnia prędkość wiatru [m/s] */ wiatr: number;
  /** średnia liczba dni z mgłą w roku (dowolna pora dnia) */ mglaRok: number;
  /** amplituda dobowa (mnożnik): morze łagodzi, wschód i kotliny zaostrzają */ amplituda: number;
  /** stały identyfikator miejsca (do ziaren) */ id: number;
}

const rad = Math.PI / 180;
function km(a: [number, number], b: [number, number]): number {
  const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(s));
}

/** Odległość od Bałtyku [km] (najbliższy punkt linii brzegowej; daleko w głębi lądu — duża liczba). */
export function odlegloscOdMorza(lat: number, lon: number): number {
  if (lat < 52.6) return 300; // południe — i tak daleko
  let min = 1e9;
  for (let i = 0; i < BRZEG.length; i++) {
    const p = BRZEG[i], q = BRZEG[Math.min(BRZEG.length - 1, i + 1)];
    for (let k = 0; k < 4; k++) { const f = k / 4; min = Math.min(min, km([lat, lon], [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f])); }
  }
  return min;
}

/** Szacunek wysokości n.p.m. z położenia (gdy miejscowości nie ma w tabeli). Zgrubna mapa hipsometryczna Polski. */
export function wysokoscSzac(miasto: string, lat: number, lon: number, gorska: boolean): number {
  const z = WYSOKOSCI[miasto] ?? Object.entries(WYSOKOSCI).find(([m]) => miasto.startsWith(m + " ") || miasto.startsWith(m + "-"))?.[1];
  if (z != null) return z;
  let h = 110;
  if (lat < 49.8 && lon > 18.7 && lon < 23.2) h = 300 + (49.8 - lat) * 1000; // Karpaty i Pogórze
  else if (lon < 17.6 && lat > 50.15 && lat < 51.05 - (lon - 15) * 0.22) h = 300 + Math.min(300, (51.05 - (lon - 15) * 0.22 - lat) * 600); // Sudety i Przedgórze
  else if (lat >= 49.8 && lat < 50.95 && lon > 18.3 && lon < 20.1) h = 280; // Wyżyna Śląska i Jura
  else if (lat >= 50.55 && lat < 51.25 && lon >= 20.1 && lon < 21.5) h = 260; // Góry i Wyżyna Świętokrzyska
  else if (lat >= 50.3 && lat < 51.45 && lon >= 21.7) h = 220; // Wyżyna Lubelska, Roztocze
  else if (lat < 50.7 && lon >= 20.1) h = 190; // Kotlina Sandomierska
  else if (lat > 53.3 && lat < 54.4 && lon > 17.0 && lon < 22.5) h = 140; // pojezierza
  const morze = odlegloscOdMorza(lat, lon); if (morze < 8) h = Math.min(h, 15); else if (morze < 25) h = Math.min(h, 60);
  if (gorska) h = Math.max(h, 420);
  return Math.round(h);
}

const SPADEK = 0.6; // °C na 100 m (średni gradient pionowy)
// Typowa wydajność dnia z opadem ≥1 mm (mm/dzień) dla nizin — zimą drobne opady, latem ulewy (konwekcja).
const MM_NA_DZIEN = [3.6, 3.5, 3.9, 4.4, 6.2, 7.0, 7.8, 7.0, 5.8, 4.6, 4.0, 3.7];

const _cache = new Map<string, Lokalizacja>();

/** Profil klimatyczny miejscowości (cache). `woj` rozróżnia wsie o tej samej nazwie. */
export function lokalizacja(miasto: string, woj?: string): Lokalizacja {
  const klucz = `${woj ?? ""}|${miasto}`;
  const c = _cache.get(klucz); if (c) return c;
  const wsp = wspolrzedneMiasta(miasto, woj) ?? (woj ? SRODKI_WOJ[woj] : undefined) ?? [52.0, 19.4];
  const [lat, lon] = wsp;
  const gor = gorskie(miasto) || GORY_PODKARPACIE.some((m) => miasto.includes(m));
  const h = wysokoscSzac(miasto, lat, lon, gor);
  const morze = nadmorskie(miasto) ? Math.min(12, odlegloscOdMorza(lat, lon)) : odlegloscOdMorza(lat, lon);
  // IDW po 5 najbliższych stacjach (moc 2); temperatury zredukowane do poziomu morza
  const odl = STACJE.map((s) => ({ s, d: Math.max(3, km([lat, lon], [s.lat, s.lon])) })).sort((a, b) => a.d - b.d).slice(0, 5);
  const wag = odl.map((o) => 1 / (o.d * o.d)), sw = wag.reduce((a, b) => a + b, 0);
  const T = Array.from({ length: 12 }, (_, m) => odl.reduce((a, o, i) => a + (o.s.T[m] + o.s.h * SPADEK / 100) * wag[i], 0) / sw - h * SPADEK / 100);
  const hStacji = odl.reduce((a, o, i) => a + o.s.h * wag[i], 0) / sw;
  // opady rosną z wysokością (orografia) ok. 6–7%/100 m względem średniej wysokości stacji
  const mnP = Math.max(0.8, Math.min(1.6, 1 + (h - hStacji) * 0.00065));
  const P = Array.from({ length: 12 }, (_, m) => odl.reduce((a, o, i) => a + o.s.P[m] * wag[i], 0) / sw * mnP);
  const roczny = P.reduce((a, b) => a + b, 0);
  const intens = Math.pow(Math.max(0.7, roczny / 600), 0.6);
  const dniOpadu = P.map((p, m) => Math.min(22, p / (MM_NA_DZIEN[m] * intens)));
  let wiatr = odl.reduce((a, o, i) => a + o.s.wiatr * wag[i], 0) / sw;
  if (morze < 10) wiatr = Math.max(wiatr, 4.6); else if (morze < 30) wiatr = Math.max(wiatr, 4.0);
  const kot = kotlina(miasto) || KOTLINY_DOD.some((m) => miasto === m || miasto.startsWith(m + " ")), dol = dolina(miasto), mro = mrozne(miasto);
  if (kot) wiatr *= 0.8;
  // mgła: niziny ok. 35 dni/rok; kotliny i doliny rzek więcej (radiacyjne), wybrzeże (adwekcyjne, wiosną), wysoko — chmury na szczytach
  const mglaRok = 35 * (kot ? 1.6 : dol ? 1.3 : 1) * (morze < 15 ? 1.3 : 1) * (h > 700 ? 1.15 : 1) * (mro ? 1.1 : 1);
  const amplituda = (morze < 10 ? 0.72 : morze < 40 ? 0.85 : 1) * (lon > 21.5 ? 1.08 : 1) * (kot ? 1.05 : 1);
  const halny = HALNY.some((m) => miasto.includes(m));
  const lok: Lokalizacja = { miasto, woj, lat, lon, h, morze, gory: gor || h >= 450, kotlina: kot, dolina: dol, mrozne: mro, halny, T, P, dniOpadu, wiatr, mglaRok, amplituda, id: hashTekstu(klucz) };
  _cache.set(klucz, lok);
  return lok;
}
