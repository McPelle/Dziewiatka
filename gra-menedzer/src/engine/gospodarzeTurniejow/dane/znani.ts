// Gospodarze ZNANI (wybrani lub ogłoszeni) — stan wiedzy z 30.12.2026. Źródła w polu `zrodlo` (tylko dane, nigdy UI).
// Edycje bez ogłoszonego gospodarza generuje generator.ts (zasady federacji). Historia gospodarzy — do oceny
// „kraj nie organizuje często” i rotacji (kody FIFA; RFN → GER, Jugosławia → SRB).
import type { KluczT, Stadion, Znany } from "../typy";

const S = (n: string, m: string, p: number, k?: string): Stadion => (k ? [n, m, p, k] : [n, m, p]);

// ——— obiekty ogłoszonych turniejów ———
const ST_MS2026: Stadion[] = [S("MetLife Stadium", "East Rutherford", 82500, "USA"), S("AT&T Stadium", "Arlington", 80000, "USA"), S("Estadio Azteca", "Meksyk", 83000, "MEX"), S("Arrowhead Stadium", "Kansas City", 73000, "USA"),
  S("Mercedes-Benz Stadium", "Atlanta", 75000, "USA"), S("NRG Stadium", "Houston", 72000, "USA"), S("SoFi Stadium", "Inglewood", 70000, "USA"), S("Levi's Stadium", "Santa Clara", 71000, "USA"), S("Lincoln Financial Field", "Filadelfia", 69000, "USA"),
  S("Lumen Field", "Seattle", 69000, "USA"), S("Gillette Stadium", "Foxborough", 65000, "USA"), S("Hard Rock Stadium", "Miami Gardens", 65000, "USA"), S("BC Place", "Vancouver", 54000, "CAN"), S("Estadio BBVA", "Monterrey", 53500, "MEX"),
  S("Estadio Akron", "Guadalajara", 48000, "MEX"), S("BMO Field", "Toronto", 45000, "CAN")];
// MŚ 2030: obiekty z dossier (FIFA, 2024) — finał nieustalony (Bernabéu / Camp Nou / Hassan II); mecze stulecia w Montevideo, Buenos Aires, Asunción
const ST_MS2030: Stadion[] = [S("Grand Stade Hassan II", "Benslimane", 115000, "MAR"), S("Camp Nou", "Barcelona", 104600, "ESP"), S("Estadio Santiago Bernabéu", "Madryt", 83186, "ESP"), S("Stadion Księcia Moulaya Abdellaha", "Rabat", 69500, "MAR"),
  S("Estadio Metropolitano", "Madryt", 70460, "ESP"), S("Estadio de La Cartuja", "Sewilla", 70000, "ESP"), S("Stade Ibn Batouta", "Tanger", 75600, "MAR"), S("Estádio da Luz", "Lizbona", 64642, "POR"), S("San Mamés", "Bilbao", 53289, "ESP"),
  S("Estádio do Dragão", "Porto", 50033, "POR"), S("Estádio José Alvalade", "Lizbona", 50095, "POR"), S("Estadio Gran Canaria", "Las Palmas", 44000, "ESP"), S("Grand Stade de Marrakech", "Marrakesz", 45240, "MAR"),
  S("Stade de Fès", "Fez", 45000, "MAR"), S("Stade d'Agadir", "Agadir", 45480, "MAR"), S("Nueva Romareda", "Saragossa", 43000, "ESP"), S("Estadio Anoeta", "San Sebastián", 42000, "ESP"), S("RCDE Stadium", "Cornellà de Llobregat", 40000, "ESP"),
  S("Estadio La Rosaleda", "Malaga", 45000, "ESP"), S("Grand Stade de Casablanca", "Casablanca", 67000, "MAR")];
export const ST_STULECIE: Record<string, Stadion> = { URU: S("Estadio Centenario", "Montevideo", 60235, "URU"), ARG: S("Estadio Monumental", "Buenos Aires", 84567, "ARG"), PAR: S("Estadio Defensores del Chaco", "Asunción", 42354, "PAR") };
// EURO 2028: 9 obiektów (Casement Park w Belfaście wycofany — Irlandia Płn. bez meczów)
const ST_EURO2028: Stadion[] = [S("Stadion Wembley", "Londyn", 90000, "ENG"), S("Principality Stadium", "Cardiff", 73931, "WAL"), S("Tottenham Hotspur Stadium", "Londyn", 62850, "ENG"), S("City of Manchester Stadium", "Manchester", 61000, "ENG"),
  S("Everton Stadium", "Liverpool", 52888, "ENG"), S("St James' Park", "Newcastle", 52350, "ENG"), S("Hampden Park", "Glasgow", 51866, "SCO"), S("Aviva Stadium", "Dublin", 51700, "IRL"), S("Villa Park", "Birmingham", 50000, "ENG")];
const ST_IO2028: Stadion[] = [S("Rose Bowl", "Pasadena", 89702), S("SoFi Stadium", "Inglewood", 70000), S("Levi's Stadium", "Santa Clara", 68500), S("Lumen Field", "Seattle", 68740), S("Snapdragon Stadium", "San Diego", 35000), S("Dignity Health Sports Park", "Carson", 27000)];
const ST_IO2032: Stadion[] = [S("Stadion Brisbane (Victoria Park)", "Brisbane", 63000), S("Stadium Australia", "Sydney", 83500), S("Melbourne Cricket Ground", "Melbourne", 100024), S("Suncorp Stadium", "Brisbane", 52500), S("Robina Stadium", "Gold Coast", 27400), S("North Queensland Stadium", "Townsville", 25000)];

/** Ogłoszeni gospodarze: klucz → rok → dane. */
export const ZNANI: Partial<Record<KluczT, Record<number, Znany>>> = {
  ms: {
    2026: { kraje: ["USA", "CAN", "MEX"], decyzja: "2018-06-13", stadiony: ST_MS2026, zrodlo: "FIFA Congress Moskwa 13.06.2018 (en.wikipedia 2026 FIFA World Cup)" },
    2030: { kraje: ["MAR", "ESP", "POR"], otwarcie: ["URU", "ARG", "PAR"], decyzja: "2024-12-11", stadiony: ST_MS2030, uwaga: "Turniej na stulecie MŚ: trzy mecze otwarcia w Montevideo, Buenos Aires i Asunción.", zrodlo: "FIFA Extraordinary Congress 11.12.2024; inside.fifa.com 'fifa council takes key decisions on fifa world cup editions in 2030 and 2034'" },
    2034: { kraje: ["KSA"], decyzja: "2024-12-11", zrodlo: "FIFA Extraordinary Congress 11.12.2024" },
  },
  msu20: {
    2025: { kraje: ["CHI"], decyzja: "2023-12-15", zrodlo: "inside.fifa.com 'fifa council appoints chile and poland as hosts of fifa youth competitions'" },
    2027: { kraje: ["AZE", "UZB"], decyzja: "2025", zrodlo: "insideworldfootball.com 'FIFA awards 2027 U20 joint hosting to Azerbaijan and Uzbekistan'" },
    2029: { kraje: ["ARM", "GEO"], decyzja: "2026-04-28", zrodlo: "FIFA Council Vancouver 28.04.2026 (armenpress.am, apa.az)" },
  },
  msu17: Object.fromEntries([2025, 2026, 2027, 2028, 2029].map((r) => [r, { kraje: ["QAT"], decyzja: "2024-03-14", uwaga: "Katar gospodarzem pięciu kolejnych corocznych edycji (2025–2029).", zrodlo: "FIFA Council 2024 — MŚ U-17 co roku w Katarze 2025–2029 (en.wikipedia FIFA U-17 World Cup)" }])),
  msk: {
    2027: { kraje: ["BRA"], decyzja: "2024-05-17", zrodlo: "74. Kongres FIFA, Bangkok 17.05.2024" },
    2031: { kraje: ["USA", "MEX", "CRC", "JAM"], decyzja: "2026-11-23", zrodlo: "inside.fifa.com 'extraordinary congress appoints hosts 2031 2035 womens world cup' (23.11.2026)" },
    2035: { kraje: ["ENG", "SCO", "WAL", "NIR"], decyzja: "2026-11-23", zrodlo: "jw." },
  },
  msu20k: { 2026: { kraje: ["POL"], decyzja: "2023-12-15", stadiony: [S("Stadion Śląski", "Chorzów", 54378), S("Stadion Miejski", "Łódź", 18008), S("Stadion Miejski", "Bielsko-Biała", 15076), S("ArcelorMittal Park", "Sosnowiec", 12000)], zrodlo: "inside.fifa.com — U-20 Women's World Cup Poland 2026 (Bielsko-Biała, Katowice, Łódź, Sosnowiec)" } },
  msu17k: Object.fromEntries([2025, 2026, 2027, 2028, 2029].map((r) => [r, { kraje: ["MAR"], decyzja: "2024-03-14", zrodlo: "FIFA Council 2024 — MŚ U-17 kobiet co roku w Maroku 2025–2029" }])),
  kms: { 2025: { kraje: ["USA"], decyzja: "2023-06-23", zrodlo: "inside.fifa.com 'fifa council appoints united states as host of new and expanded fifa club world cup'" } },
  kmsk: { 2028: { kraje: ["USA"], decyzja: "2025-10", uwaga: "Pierwsze Klubowe Mistrzostwa Świata kobiet (5–30.01.2028).", zrodlo: "inside.fifa.com — Women's Club World Cup 2028 (USA)" } },
  // Puchar Arabski FIFA: Katar trzy kolejne edycje (2025, 2029, 2033) — decyzja FIFA i Katarskiej Federacji (2024)
  arab: Object.fromEntries([2025, 2029, 2033].map((r) => [r, { kraje: ["QAT"], decyzja: "2024", uwaga: r === 2025 ? undefined : "Katar gospodarzem trzech kolejnych edycji (2025, 2029, 2033).", zrodlo: "inside.fifa.com — FIFA Arab Cup Qatar 2025, 2029, 2033; en.wikipedia FIFA Arab Cup" }])),
  io: {
    2028: { kraje: ["USA"], miasto: "Los Angeles", decyzja: "2017-09-13", stadiony: ST_IO2028, zrodlo: "Sesja MKOl Lima 13.09.2017" },
    2032: { kraje: ["AUS"], miasto: "Brisbane", decyzja: "2021-07-21", stadiony: ST_IO2032, zrodlo: "Sesja MKOl Tokio 21.07.2021" },
  },
  euro: {
    2028: { kraje: ["ENG", "SCO", "WAL", "IRL"], decyzja: "2023-10-10", stadiony: ST_EURO2028, auto: "max2", uwaga: "Dwa miejsca dla najlepszych gospodarzy, którzy nie awansują z eliminacji.", zrodlo: "UEFA ExCo Nyon 10.10.2023; Casement Park wycofany (UEFA 2024)" },
    2032: { kraje: ["ITA", "TUR"], decyzja: "2023-10-10", auto: "brak", uwaga: "Gospodarze bez gwarancji udziału — grają w eliminacjach.", zrodlo: "UEFA ExCo 10.10.2023; zasada awansu gospodarzy — polecenie użytkownika (en.wikipedia bez przypisu podaje awans z urzędu)" },
  },
  euk: { 2025: { kraje: ["SUI"], decyzja: "2023-04-03", zrodlo: "UEFA" }, 2029: { kraje: ["GER"], decyzja: "2025-12-03", zrodlo: "uefa.com 'germany to host uefa women's euro 2029'" } },
  lnf: { 2025: { kraje: ["GER"], decyzja: "2024-12", zrodlo: "UEFA — zwycięzca ćwierćfinału Włochy–Niemcy gospodarzem" }, 2027: { kraje: [], kandydaci: [["ENG"], ["ESP"], ["FRA"]], decyzja: "2026-12-07", uwaga: "Gospodarzem Anglia, jeśli wygra ćwierćfinał z Norwegią; w przeciwnym razie zwycięzca ćwierćfinału Hiszpania–Francja.", zrodlo: "en.wikipedia 2027 UEFA Nations League Finals (host: Spain or France, ExCo 6.12.2026)" } },
  meu21: {
    2025: { kraje: ["SVK"], decyzja: "2022", zrodlo: "UEFA" },
    2027: { kraje: ["ALB", "SRB"], decyzja: "2024", zrodlo: "uefa.com 'albania and serbia to host 2027 under-21 euro'" },
    2029: { kraje: ["AUT"], decyzja: "2026-12-07", zrodlo: "uefa.com 'Austria to host 2029 U21 EURO final tournament' (Belfast); figc.it" },
  },
  meu19: {
    2026: { kraje: ["WAL"], decyzja: "2024", zrodlo: "UEFA" },
    2027: { kraje: ["CZE"], decyzja: "2025-12-03", uwaga: "Czechy przejęły turniej od Izraela (względy bezpieczeństwa).", zrodlo: "uefa.com 'czechia bulgaria netherlands to host u19 euro'" },
    2028: { kraje: ["BUL"], decyzja: "2025-12-03", zrodlo: "jw." }, 2029: { kraje: ["NED"], decyzja: "2025-12-03", zrodlo: "jw." },
  },
  meu17: {
    2026: { kraje: ["EST"], decyzja: "2024", zrodlo: "UEFA" }, 2027: { kraje: ["LVA"], decyzja: "2024", zrodlo: "UEFA" },
    2028: { kraje: ["LTU"], decyzja: "2025-12-03", zrodlo: "uefa.com 'lithuania and moldova to host u17 euro'" }, 2029: { kraje: ["MDA"], decyzja: "2025-12-03", zrodlo: "jw." },
  },
  meu19k: { 2026: { kraje: ["BIH"], decyzja: "2023-09-26", zrodlo: "uefa.com 'bosnia-herzegovina and hungary to host women s u19 euro'" }, 2027: { kraje: ["HUN"], decyzja: "2023", zrodlo: "jw." }, 2028: { kraje: ["POR"], decyzja: "2025-12-03", zrodlo: "theportugalnews.com 08.12.2025" }, 2029: { kraje: ["ITA"], decyzja: "2025-12-03", zrodlo: "figc.it" } },
  meu17k: { 2026: { kraje: ["NIR"], decyzja: "2023-09-26", zrodlo: "uefa.com 'Northern Ireland and Finland to host Women's U17 EURO in 2026 and 2027'" }, 2027: { kraje: ["FIN"], decyzja: "2023-09-26", zrodlo: "jw." }, 2028: { kraje: ["BEL"], decyzja: "2025-12-03", zrodlo: "uefa.com 'belgium and turkiye to host wu17 euro'" }, 2029: { kraje: ["TUR"], decyzja: "2025-12-03", zrodlo: "jw." } },
  spuefa: {
    2026: { kraje: ["AUT"], miasto: "Salzburg", stadiony: [S("Red Bull Arena", "Salzburg", 30188)], decyzja: "2025", zrodlo: "uefa.com Super Cup — ExCo Tirana" },
    2027: { kraje: ["NED"], miasto: "Amsterdam", stadiony: [S("Johan Cruijff ArenA", "Amsterdam", 55865)], decyzja: "2026-09-15", zrodlo: "uefa.com '2027 and 2028 super cup venues confirmed'" },
    2028: { kraje: ["KAZ"], miasto: "Astana", stadiony: [S("Astana Arena", "Astana", 30000)], decyzja: "2026-09-15", zrodlo: "jw.; euronews 15.09.2026" },
  },
  flm: {
    2027: { kraje: ["ESP"], miasto: "Madryt", stadiony: [S("Estadio Metropolitano", "Madryt", 70460)], decyzja: "2025-09-12", zrodlo: "uefa.com 'estadio metropolitano to host 2027 uefa champions league final'" },
    2028: { kraje: ["GER"], miasto: "Monachium", stadiony: [S("Fußball Arena München", "Monachium", 66000)], decyzja: "2026-09-15", zrodlo: "uefa.com '2028 and 2029 champions league final venues confirmed'" },
    2029: { kraje: ["ESP"], miasto: "Barcelona", stadiony: [S("Camp Nou", "Barcelona", 105000)], decyzja: "2026-09-15", zrodlo: "jw." },
  },
  fle: {
    2027: { kraje: ["GER"], miasto: "Frankfurt nad Menem", stadiony: [S("Waldstadion", "Frankfurt nad Menem", 48000)], decyzja: "2024-05-22", zrodlo: "uefa.com '2027 uefa europa league final frankfurt'" },
    2028: { kraje: ["ROU"], miasto: "Bukareszt", stadiony: [S("Arena Națională", "Bukareszt", 55600)], decyzja: "2026-09-15", zrodlo: "uefa.com '2028 and 2029 europa league final venues confirmed'" },
    2029: { kraje: ["SRB"], miasto: "Belgrad", stadiony: [S("Stadion Rajko Mitić", "Belgrad", 51000)], decyzja: "2026-09-15", zrodlo: "jw." },
  },
  flk: {
    2027: { kraje: ["TUR"], miasto: "Stambuł", stadiony: [S("Stadion Beşiktaşu", "Stambuł", 42590)], decyzja: "2024-05-22", zrodlo: "uefa.com '2027 uefa conference league final istanbul'" },
    2028: { kraje: ["ITA"], miasto: "Turyn", stadiony: [S("Stadion Juventusu", "Turyn", 41500)], decyzja: "2026-09-15", zrodlo: "uefa.com 'turin and budapest to stage 2028 and 2029 uefa conference league finals'" },
    2029: { kraje: ["HUN"], miasto: "Budapeszt", stadiony: [S("Puskás Aréna", "Budapeszt", 67200)], decyzja: "2026-09-15", zrodlo: "jw." },
  },
  copa: {
    2024: { kraje: ["USA"], decyzja: "2023-01-27", zrodlo: "CONMEBOL/CONCACAF" },
    2028: { kraje: ["USA"], decyzja: "2026-11-24", uwaga: "16 drużyn: 10 z CONMEBOL i 6 z CONCACAF; Ekwador, następny w kolejce rotacji, znów czeka.", zrodlo: "concacaf.com 'CONMEBOL and Concacaf extend strategic partnership to jointly organize Copa América 2028 in the United States' (24.11.2026)" },
  },
  sudu20: { 2027: { kraje: ["COL"], decyzja: "2026-11-03", stadiony: [S("Estadio Atanasio Girardot", "Medellín", 40943), S("Polideportivo Sur", "Envigado", 12000)], zrodlo: "elnacional.com, eltiempo.com 03.11.2026 (Medellín, Envigado)" } },
  sudu17: { 2027: { kraje: ["PAR"], decyzja: "2026-12-01", zrodlo: "CONMEBOL — kalendarz 2027 (publimetro.co, derechadiario.com.ar)" } },
  preo: { 2027: { kraje: ["ECU"], decyzja: "2026-12-01", zrodlo: "CONMEBOL — elcomercio.com, primicias.ec, vistazo.com" } },
  pna: {
    2025: { kraje: ["MAR"], decyzja: "2023-09-27", zrodlo: "CAF ExCo 27.09.2023" },
    2027: { kraje: ["KEN", "TAN", "UGA"], decyzja: "2023-09-27", zrodlo: "CAF ExCo 27.09.2023 (Pamoja)" },
    2028: { kraje: [], kandydaci: [["MAR"], ["ETH"], ["RSA", "BOT", "NAM", "ZIM"]], decyzja: "2027-02-15", zrodlo: "en.wikipedia 2028 Africa Cup of Nations (oferty: Etiopia, Maroko, RPA+Botswana, od 19.05.2026 z Namibią i Zimbabwe); CAF ponownie otworzył procedurę 2028/2031/2033 (deklaracje do 17.11.2026)" },
  },
  pnau23: { 2027: { kraje: ["EGY"], decyzja: "2026-08-10", zrodlo: "olympics.com 'Egypt confirmed as hosts for CAF men's U-23 Africa Cup of Nations 2027'" } },
  pnau20: { 2027: { kraje: ["GHA"], decyzja: "2026-04-28", zrodlo: "CAF 28.04.2026 (olympics.com)" } },
  pnau17: { 2027: { kraje: ["MAR"], decyzja: "2026", zrodlo: "le360.ma, hespress.com 'Morocco to host U17 AFCON in 2027'" } },
  pa: { 2023: { kraje: ["QAT"], decyzja: "2022-10-17", zrodlo: "AFC" }, 2027: { kraje: ["KSA"], decyzja: "2023-02-01", zrodlo: "AFC Congress Manama 01.02.2023" } },
  pau23: { 2026: { kraje: ["KSA"], decyzja: "2024", zrodlo: "AFC" }, 2028: { kraje: ["JPN"], decyzja: "2026-07-30", zrodlo: "the-afc.com 'Japan to host AFC U23 Asian Cup 2028'" } },
  pau20: { 2025: { kraje: ["CHN"], decyzja: "2024", zrodlo: "AFC" }, 2027: { kraje: ["CHN"], decyzja: "2025-12-03", zrodlo: "en.wikipedia 2027 AFC U-20 Asian Cup" } },
  pau17: { 2028: { kraje: ["KSA"], decyzja: "2024", zrodlo: "the-afc.com 'Saudi Arabia recommended as host of AFC U17 Asian Cup from 2026 to 2028'" }, 2029: { kraje: ["KSA"], decyzja: "2026-07-30", zrodlo: "AFC ExCo 30.07.2026 (daryo.uz, kun.uz)" }, 2026: { kraje: ["KSA"], decyzja: "2024", zrodlo: "AFC" }, 2027: { kraje: ["UZB"], decyzja: "2026-07-30", zrodlo: "the-afc.com (prawa przeniesione na Uzbekistan)" } },
  gc: { 2027: { kraje: ["USA", "CAN"], decyzja: "2026-12-10", stadiony: [S("AT&T Stadium", "Arlington", 80000, "USA"), S("Reliant Stadium", "Houston", 72000, "USA"), S("Empower Field at Mile High", "Denver", 76125, "USA"), S("M&T Bank Stadium", "Baltimore", 71008, "USA"), S("Levi's Stadium", "Santa Clara", 68500, "USA"), S("Allegiant Stadium", "Las Vegas", 65000, "USA"), S("State Farm Stadium", "Glendale", 63400, "USA"), S("Snapdragon Stadium", "San Diego", 35000, "USA"), S("BMO Field", "Toronto", 45000, "CAN"), S("TQL Stadium", "Cincinnati", 26000, "USA")], uwaga: "18 stadionów w USA i Kanadzie; finał 11.07.2027 w Arlington.", zrodlo: "concacaf.com, ussoccer.com (XII 2026) — lista 18 obiektów" }, 2025: { kraje: ["USA", "CAN"], decyzja: "2024", zrodlo: "CONCACAF" } },
  concu20: { 2026: { kraje: ["MEX"], decyzja: "2025", stadiony: [S("Estadio Universitario BUAP", "Puebla", 19283), S("Estadio Cuauhtémoc", "Puebla", 51726), S("Estadio Banorte", "Meksyk", 83000)], zrodlo: "concacaf.com 'Mexico named host of 2026 Concacaf U-20 Championship'" } },
  ofc: { 2024: { kraje: ["VAN"], decyzja: "2023", zrodlo: "OFC" } },
  ofcu16: { 2027: { kraje: ["SOL"], decyzja: "2026-04-24", zrodlo: "oceaniafootball.com 'Hosts confirmed for 2027 OFC competitions'" } },
};

/** Historia gospodarzy (przed grą) — rotacja i „kraj nie organizuje często”. */
export const HISTORIA: Partial<Record<KluczT, [number, string[]][]>> = {
  ms: [[1930, ["URU"]], [1934, ["ITA"]], [1938, ["FRA"]], [1950, ["BRA"]], [1954, ["SUI"]], [1958, ["SWE"]], [1962, ["CHI"]], [1966, ["ENG"]], [1970, ["MEX"]], [1974, ["GER"]], [1978, ["ARG"]],
    [1982, ["ESP"]], [1986, ["MEX"]], [1990, ["ITA"]], [1994, ["USA"]], [1998, ["FRA"]], [2002, ["KOR", "JPN"]], [2006, ["GER"]], [2010, ["RSA"]], [2014, ["BRA"]], [2018, ["RUS"]], [2022, ["QAT"]]],
  arab: [[1963, ["LBN"]], [1964, ["KUW"]], [1966, ["IRQ"]], [1985, ["KSA"]], [1988, ["JOR"]], [1992, ["SYR"]], [1998, ["QAT"]], [2002, ["KUW"]], [2012, ["KSA"]], [2021, ["QAT"]]],
  euro: [[1960, ["FRA"]], [1964, ["ESP"]], [1968, ["ITA"]], [1972, ["BEL"]], [1976, ["SRB"]], [1980, ["ITA"]], [1984, ["FRA"]], [1988, ["GER"]], [1992, ["SWE"]], [1996, ["ENG"]], [2000, ["BEL", "NED"]],
    [2004, ["POR"]], [2008, ["AUT", "SUI"]], [2012, ["POL", "UKR"]], [2016, ["FRA"]], [2020, ["ENG", "ITA", "ESP", "GER", "NED", "DEN", "SCO", "HUN", "ROU", "AZE", "RUS"]], [2024, ["GER"]]],
  copa: [[1993, ["ECU"]], [1995, ["URU"]], [1997, ["BOL"]], [1999, ["PAR"]], [2001, ["COL"]], [2004, ["PER"]], [2007, ["VEN"]], [2011, ["ARG"]], [2015, ["CHI"]], [2016, ["USA"]], [2019, ["BRA"]], [2021, ["BRA"]]],
  pna: [[2002, ["MLI"]], [2004, ["TUN"]], [2006, ["EGY"]], [2008, ["GHA"]], [2010, ["ANG"]], [2012, ["GAB", "EQG"]], [2013, ["RSA"]], [2015, ["EQG"]], [2017, ["GAB"]], [2019, ["EGY"]], [2021, ["CMR"]], [2023, ["CIV"]]],
  pa: [[1996, ["UAE"]], [2000, ["LBN"]], [2004, ["CHN"]], [2007, ["IDN", "MAS", "THA", "VIE"]], [2011, ["QAT"]], [2015, ["AUS"]], [2019, ["UAE"]]],
  msu20: [[2005, ["NED"]], [2007, ["CAN"]], [2009, ["EGY"]], [2011, ["COL"]], [2013, ["TUR"]], [2015, ["NZL"]], [2017, ["KOR"]], [2019, ["POL"]], [2023, ["ARG"]]],
  msk: [[1991, ["CHN"]], [1995, ["SWE"]], [1999, ["USA"]], [2003, ["USA"]], [2007, ["CHN"]], [2011, ["GER"]], [2015, ["CAN"]], [2019, ["FRA"]], [2023, ["AUS", "NZL"]]],
  io: [[2000, ["AUS"]], [2004, ["GRE"]], [2008, ["CHN"]], [2012, ["ENG"]], [2016, ["BRA"]], [2020, ["JPN"]], [2024, ["FRA"]]],
  meu21: [[2009, ["SWE"]], [2011, ["DEN"]], [2013, ["ISR"]], [2015, ["CZE"]], [2017, ["POL"]], [2019, ["ITA"]], [2021, ["HUN", "SVN"]], [2023, ["ROU", "GEO"]]],
  meu19: [[2017, ["GEO"]], [2018, ["FIN"]], [2019, ["ARM"]], [2022, ["SVK"]], [2023, ["MLT"]], [2024, ["NIR"]], [2025, ["ROU"]]],
  meu17: [[2017, ["CRO"]], [2018, ["ENG"]], [2019, ["IRL"]], [2022, ["ISR"]], [2023, ["HUN"]], [2024, ["CYP"]], [2025, ["ALB"]]],
  spuefa: [[2017, ["MKD"]], [2018, ["EST"]], [2019, ["TUR"]], [2020, ["HUN"]], [2021, ["NIR"]], [2022, ["FIN"]], [2023, ["GRE"]], [2024, ["POL"]], [2025, ["ITA"]]],
  flm: [[2019, ["ESP"]], [2020, ["POR"]], [2021, ["POR"]], [2022, ["FRA"]], [2023, ["TUR"]], [2024, ["ENG"]], [2025, ["GER"]], [2026, ["HUN"]]],
  fle: [[2019, ["AZE"]], [2020, ["GER"]], [2021, ["POL"]], [2022, ["ESP"]], [2023, ["HUN"]], [2024, ["IRL"]], [2025, ["ESP"]], [2026, ["TUR"]]],
  flk: [[2022, ["ALB"]], [2023, ["CZE"]], [2024, ["GRE"]], [2025, ["POL"]], [2026, ["GER"]]],
  sudu20: [[2019, ["CHI"]], [2023, ["COL"]], [2025, ["VEN"]]],
  sudu17: [[2019, ["PER"]], [2023, ["ECU"]], [2025, ["COL"]], [2026, ["PAR"]]],
  pnau20: [[2019, ["NIG"]], [2021, ["MTN"]], [2023, ["EGY"]], [2025, ["EGY"]]],
  pnau17: [[2019, ["TAN"]], [2023, ["ALG"]], [2025, ["MAR"]], [2026, ["MAR"]]],
  pau17: [[2023, ["THA"]], [2025, ["KSA"]]],
  concu20: [[2018, ["USA"]], [2022, ["HON"]], [2024, ["MEX"]]],
  kms: [[2021, ["UAE"]], [2023, ["KSA"]]],
};
