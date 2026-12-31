// Kształty DUŻYCH stadionów (≥ ok. 36 tys. miejsc): kluby z pucharów europejskich, areny finałów, stadiony reprezentacji.
// Typ obiektu opisany danymi (bez zdjęć i cudzych modeli): ile pierścieni (poziomów) ma każda trybuna, czy narożniki są
// zabudowane (zamknięta misa) czy otwarte, dach (pełny / nad trybunami wzdłuż boiska / tylko główna / brak), bieżnia,
// kolory krzesełek i elewacji. Udziały w pojemności liczone z długości boku × liczby pierścieni (albo podane wprost).
// Geometrię i liczbę rzędów buduje trybuny3d.ts z PRAWDZIWEJ pojemności klubu (tester: scripts/studio-grafiki/generatory/
// stadiony/pojemnosc3d.ts — miejsca w 3D ±5% i zgodność typu). Wiedza ogólna o obiektach (stan 2026), uproszczona.
// Układ boków jak w 3D: S = trybuna główna (kamera TV), N = naprzeciw, W i E = za bramkami.
import type { BokTrybuny, KsztaltStadionu, TrybunaKsztalt } from "./ksztaltyStadionow";

type Pz = 0 | 1 | 2 | 3;
type Dach = "pelny" | "boki" | "glowna" | "brak";
interface OpisDuzego {
  /** nazwy: stadion (i warianty), kluby-gospodarze (nazwy z gry) */
  n: string[];
  /** pierścienie S, N, W, E (0 = brak trybuny) */
  p: [Pz, Pz, Pz, Pz];
  /** zamknięte narożniki (misa) */
  rog: boolean;
  dach: Dach;
  /** krzesełka (powtórzenie = większy udział), górne pierścienie */
  k: string[]; kg?: string[]; wz?: KsztaltStadionu["wzor"];
  el?: string; dk?: string; luk?: boolean; biez?: boolean; /** barwa bieżni */ bk?: string;
  /** dach rozsuwany nad murawą; część dachu przezroczysta od strony boiska (0..1, domyślnie 0,3 przy pełnym dachu) */
  roz?: boolean; pp?: number;
  /** udziały S, N, W, E (gdy trybuny bardzo nierówne, np. Südtribüne) */
  u?: [number, number, number, number];
  o: string;
}
const B: BokTrybuny[] = ["S", "N", "W", "E"];
const BIAL = "#f2f2f2", CZER = "#c8102e", NIEB = "#1d3f94", ZIEL = "#1f7a3a", ZOLT = "#f2c230", CZAR = "#222222", SZAR = "#8c9096", GRAN = "#16306e";

const OPISY: OpisDuzego[] = [
  // ——— Polska ———
  // stadiumguide.com (zdjęcie wnętrza): niebieska bieżnia, niebieskie krzesełka, jasny przezroczysty dach nad całą widownią
  { n: ["Stadion Śląski", "Stadion Śląski w Chorzowie"], p: [2, 2, 2, 2], rog: true, dach: "pelny", pp: 0.85, biez: true, bk: "#3f7fc0", k: [NIEB, "#2456a8", NIEB, "#2f66bc"], wz: "mozaika", el: "#d8d8d4", dk: "#e3e8ea", o: "Stadion Śląski w Chorzowie: owalna misa dookoła niebieskiej bieżni, dwa pierścienie trybun z niebieskimi krzesełkami, jasny przejrzysty dach nad całą widownią." },
  { n: ["Stadion Narodowy", "Stadion Narodowy w Warszawie", "PGE Narodowy"], p: [2, 2, 2, 2], rog: true, dach: "pelny", roz: true, pp: 0.5, k: [CZER, CZER, BIAL, CZER, BIAL], kg: [BIAL, CZER, CZER], wz: "mozaika", el: "#c9c2b8", dk: "#e8e8ea", o: "Stadion Narodowy w Warszawie: dwupoziomowa zamknięta misa z rozsuwanym dachem nad całą widownią." },
  // ——— Hiszpania ———
  { n: ["Estadio Santiago Bernabéu", "Santiago Bernabéu", "Real Madryt"], p: [3, 3, 3, 3], rog: true, dach: "pelny", roz: true, k: [BIAL, BIAL, "#d9d9de"], wz: "mozaika", el: "#c0c4c8", dk: "#d8dadc", o: "Santiago Bernabéu: zamknięta misa z trzema pierścieniami trybun i zamykanym dachem, stalowa elewacja z lamel." },
  { n: ["Camp Nou", "Spotify Camp Nou", "FC Barcelona"], p: [3, 3, 3, 3], rog: true, dach: "brak", k: [NIEB, "#a50044", NIEB, "#a50044", ZOLT], wz: "mozaika", el: "#b8b4aa", o: "Camp Nou: owalna misa z trzema pierścieniami trybun i zamkniętymi narożnikami, odkryta w czasie przebudowy." },
  { n: ["Estadio Metropolitano", "Riyadh Air Metropolitano", "Atletico Madryt"], p: [3, 2, 2, 2], rog: true, dach: "pelny", luk: true, k: [CZER, CZER, BIAL, NIEB], wz: "mozaika", el: "#d0d0d0", dk: "#e8e8ea", o: "Metropolitano: zamknięta misa, trzypoziomowa trybuna główna, falisty dach z membrany nad całą widownią." },
  { n: ["Estadio Benito Villamarín", "Real Betis"], p: [3, 3, 2, 2], rog: true, dach: "boki", k: [ZIEL, ZIEL, BIAL], wz: "mozaika", el: "#d6d3c9", o: "Benito Villamarín: zamknięta misa, trzy pierścienie wzdłuż boiska, dwa za bramkami, zadaszone trybuny boczne." },
  { n: ["San Mamés", "Athletic Bilbao"], p: [3, 3, 2, 2], rog: true, dach: "pelny", k: [CZER, CZER, BIAL], wz: "mozaika", el: "#efefea", dk: "#e2e2e2", o: "San Mamés: zamknięta misa, trzy pierścienie wzdłuż boiska, biała elewacja z płyt, pełny dach." },
  { n: ["Estadio Ramón Sánchez Pizjuán", "Sevilla"], p: [2, 2, 2, 2], rog: true, dach: "glowna", k: [CZER, BIAL, CZER], wz: "mozaika", el: "#d9d4c8", o: "Sánchez-Pizjuán: zamknięta dwupierścieniowa misa, zadaszona tylko trybuna główna." },
  { n: ["Estadio Anoeta", "Reale Arena", "Real Sociedad"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [NIEB, NIEB, BIAL], wz: "mozaika", o: "Anoeta po przebudowie: bez bieżni, zamknięta misa z dwoma pierścieniami, pełny dach." },
  { n: ["Estadio de La Cartuja"], p: [2, 2, 2, 2], rog: true, dach: "boki", biez: true, k: [SZAR, NIEB, SZAR], wz: "mozaika", o: "La Cartuja: owalna misa z bieżnią, dwa pierścienie, zadaszone trybuny wzdłuż boiska." },
  // ——— Niemcy ———
  { n: ["Signal Iduna Park", "Westfalenstadion", "Borussia Dortmund"], p: [2, 2, 1, 2], u: [0.3, 0.27, 0.22, 0.21], rog: true, dach: "pelny", k: [ZOLT, ZOLT, CZAR], wz: "mozaika", el: "#2f2f2f", dk: "#e6e6e6", o: "Signal Iduna Park: cztery prostokątne trybuny z zabudowanymi narożnikami, dwa pierścienie, za bramką jednopoziomowa Südtribüne, żółte pylony dachu." },
  { n: ["Allianz Arena", "Fußball Arena München", "Bayern Monachium"], p: [3, 3, 3, 3], rog: true, dach: "pelny", pp: 0.6, k: [SZAR, SZAR, "#6f7378"], wz: "mozaika", el: "#f4f4f4", dk: "#f0f0f0", o: "Allianz Arena: zamknięta misa z trzema pierścieniami trybun, podświetlana elewacja z poduszek ETFE, pełny dach." },
  { n: ["Deutsche Bank Park", "Waldstadion", "Eintracht Frankfurt"], p: [2, 2, 2, 2], rog: true, dach: "pelny", roz: true, pp: 0.5, k: [CZER, CZAR, BIAL], wz: "mozaika", el: "#9a9ea2", o: "Waldstadion: zamknięta dwupierścieniowa misa, dach z rozsuwaną membraną nad boiskiem." },
  { n: ["MHPArena", "Mercedes-Benz Arena", "VfB Stuttgart"], p: [2, 2, 2, 2], rog: true, dach: "pelny", pp: 0.5, k: [CZER, BIAL, CZER], wz: "mozaika", el: "#c8c8c8", o: "MHPArena: zamknięta dwupierścieniowa misa, dach z membrany na linach nad całą widownią." },
  { n: ["RheinEnergieStadion", "1.FC Köln"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, BIAL, CZER], wz: "mozaika", el: "#bfc3c7", o: "RheinEnergieStadion: cztery dwupoziomowe trybuny, narożniki z wieżami oświetlenia zabudowane, pełny dach." },
  { n: ["Red Bull Arena", "RB Lipsk"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, BIAL, SZAR], wz: "mozaika", o: "Red Bull Arena: zamknięta misa w wale dawnego stadionu, dwa pierścienie, pełny dach." },
  // ——— Włochy ———
  { n: ["Stadion Giuseppego Meazzy", "San Siro", "Stadio Giuseppe Meazza", "Inter Mediolan", "AC Milan"], p: [3, 3, 3, 3], rog: true, dach: "pelny", k: [CZER, NIEB, ZIEL, ZOLT], wz: "sektory", el: "#9a9a96", dk: CZER, o: "San Siro: owalna misa z trzema pierścieniami, spiralne wieże wejść, dach na czerwonych kratownicach." },
  { n: ["Stadio Olimpico", "AS Roma", "Lazio"], p: [2, 2, 2, 2], rog: true, dach: "pelny", pp: 0.5, biez: true, k: [NIEB, "#2b5aa8", BIAL], wz: "mozaika", el: "#d6d2c6", o: "Stadio Olimpico w Rzymie: owalna misa z bieżnią lekkoatletyczną, dwa pierścienie, dach na linach nad całą widownią." },
  { n: ["Stadio San Paolo", "Stadio Diego Armando Maradona", "Napoli"], p: [2, 2, 2, 2], rog: true, dach: "pelny", biez: true, k: [NIEB, "#2b8ad6", BIAL], wz: "mozaika", el: "#bdbab2", o: "Stadio Maradona: owalna misa z bieżnią, dwa pierścienie, dach na stalowej kratownicy." },
  { n: ["Juventus Stadium", "Allianz Stadium", "Stadion Juventusu", "Juventus"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [BIAL, CZAR, BIAL], wz: "mozaika", el: "#c9cbcd", o: "Allianz Stadium w Turynie: prostokątna zamknięta misa, dwa pierścienie, pełny dach na pylonach." },
  { n: ["Stadio Artemio Franchi", "Fiorentina"], p: [1, 1, 1, 1], rog: true, dach: "glowna", biez: true, k: ["#5b2a86", BIAL], wz: "sektory", el: "#c2bcae", o: "Artemio Franchi: misa w kształcie litery D wokół bieżni, jeden pierścień, zadaszona trybuna główna." },
  { n: ["Stadio Renato Dall'Ara", "Bologna"], p: [2, 2, 1, 1], rog: true, dach: "glowna", biez: true, k: [CZER, NIEB], wz: "sektory", el: "#b5543a", o: "Dall'Ara: ceglana misa wokół bieżni, wieża maratońska, zadaszona trybuna główna." },
  // ——— Anglia, Szkocja ———
  { n: ["Old Trafford", "Manchester United"], p: [2, 3, 2, 2], rog: true, dach: "pelny", k: [CZER], wz: "jednolity", el: "#8a8f94", o: "Old Trafford: cztery trybuny z zabudowanymi narożnikami, północna trzypoziomowa, czerwone krzesełka." },
  { n: ["Tottenham Hotspur Stadium", "Tottenham Hotspur"], p: [3, 2, 1, 2], u: [0.3, 0.26, 0.24, 0.2], rog: true, dach: "pelny", k: [GRAN, GRAN, BIAL], wz: "mozaika", el: "#b9c0c8", o: "Stadion Tottenhamu: zamknięta misa, główna trzypoziomowa, za bramką jednopoziomowa trybuna południowa na 17 tys., pełny dach." },
  { n: ["Stadion Olimpijski w Londynie", "London Stadium", "West Ham United"], p: [2, 2, 2, 2], rog: true, dach: "pelny", pp: 0.5, k: ["#7a263a", "#1bb1e7", "#7a263a"], wz: "mozaika", el: "#d8d8d8", o: "London Stadium: owalna misa po stadionie olimpijskim, wysuwane trybuny nad bieżnią, dach na linach." },
  { n: ["Anfield", "Liverpool"], p: [3, 2, 1, 2], u: [0.32, 0.22, 0.24, 0.22], rog: false, dach: "pelny", k: [CZER], wz: "jednolity", el: "#9a9ea2", o: "Anfield: cztery osobne trybuny — Main Stand trzypoziomowa, The Kop jednopoziomowa za bramką." },
  { n: ["City of Manchester Stadium", "Etihad Stadium", "Manchester City"], p: [3, 3, 3, 2], rog: true, dach: "pelny", k: ["#6cabdd", "#6cabdd", BIAL], wz: "mozaika", el: "#c8ccd0", o: "Etihad Stadium: zamknięta misa, trzy pierścienie (po rozbudowie także trybuna za bramką), dach na linach i masztach." },
  { n: ["Emirates Stadium", "Arsenal"], p: [3, 3, 3, 3], rog: true, dach: "pelny", k: [CZER, CZER, BIAL], wz: "mozaika", el: "#c9ccd0", o: "Emirates Stadium: owalna zamknięta misa, dwa pierścienie z poziomem lóż pomiędzy, pełny dach." },
  { n: ["Celtic Park", "Celtic"], p: [1, 2, 2, 2], rog: true, dach: "pelny", k: [ZIEL, ZIEL, BIAL], wz: "mozaika", el: "#bfc3c6", o: "Celtic Park: zamknięta misa, dwupoziomowe trybuny północna i za bramkami, jednopoziomowa główna." },
  { n: ["St James' Park", "Newcastle United"], p: [1, 2, 1, 2], u: [0.22, 0.34, 0.14, 0.3], rog: true, dach: "pelny", k: [CZAR, BIAL, CZAR], wz: "sektory", el: "#c0c4c8", o: "St James' Park: asymetryczny obiekt — dwupoziomowe Milburn i Leazes, niższe Gallowgate i East Stand." },
  { n: ["Villa Park", "Aston Villa"], p: [3, 2, 2, 2], rog: false, dach: "pelny", k: ["#670e36", "#95bfe5", "#670e36"], wz: "sektory", el: "#7a3a2a", o: "Villa Park: cztery osobne trybuny, Holte End za bramką, trzypoziomowa Trinity Road." },
  { n: ["Stadium of Light", "Sunderland"], p: [2, 2, 1, 1], rog: true, dach: "pelny", k: [CZER, BIAL, CZER], wz: "sektory", el: "#c0c4c8", o: "Stadium of Light: misa w kształcie podkowy domknięta narożnikami, dwupoziomowe trybuny wzdłuż boiska." },
  { n: ["Stamford Bridge", "Chelsea"], p: [2, 3, 2, 2], rog: true, dach: "pelny", k: [NIEB], wz: "jednolity", el: "#9ea3a8", o: "Stamford Bridge: cztery trybuny z zabudowanymi narożnikami, wschodnia trzypoziomowa, niebieskie krzesełka." },
  { n: ["Ibrox Stadium", "Ibrox", "Rangers"], p: [3, 2, 1, 1], rog: true, dach: "pelny", k: [NIEB, NIEB, CZER, BIAL], wz: "sektory", el: "#8a3a2a", o: "Ibrox: ceglana fasada trybuny głównej, trzy poziomy wzdłuż boiska, zabudowane narożniki." },
  { n: ["Stadion Wembley", "Wembley Stadium", "Wembley"], p: [3, 3, 3, 3], rog: true, dach: "pelny", k: [CZER, CZER, "#c8102e"], wz: "jednolity", el: "#d2d4d6", dk: "#e8e8ea", o: "Wembley: zamknięta misa z trzema pierścieniami, rozsuwany dach i łuk nad stadionem." },
  { n: ["Hampden Park"], p: [2, 1, 1, 1], rog: true, dach: "pelny", k: [NIEB, NIEB, BIAL], wz: "mozaika", el: "#a8aaa8", o: "Hampden Park: owalna misa, dwupoziomowa trybuna główna, pozostałe jednopoziomowe." },
  // ——— Portugalia, Francja, Holandia ———
  { n: ["Estádio da Luz", "Estadio da Luz", "Benfica"], p: [3, 3, 3, 3], rog: true, dach: "pelny", k: [CZER, CZER, BIAL, CZER], wz: "mozaika", el: "#d0d0cc", o: "Estádio da Luz: zamknięta misa z trzema pierścieniami, przeszklony dach na łukach." },
  { n: ["Estádio José Alvalade", "Sporting Lizbona"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [ZIEL, ZOLT, BIAL, NIEB], wz: "mozaika", el: "#3a8a4a", o: "José Alvalade: zamknięta misa, dwa pierścienie, wielobarwna mozaika krzesełek." },
  { n: ["Estádio do Dragão", "FC Porto"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [NIEB, NIEB, BIAL], wz: "mozaika", el: "#c8ccd0", o: "Estádio do Dragão: zamknięta misa, dwa pierścienie, przeszklony dach." },
  { n: ["Stade Vélodrome", "Olympique Marsylia"], p: [2, 2, 1, 1], rog: true, dach: "pelny", luk: true, k: ["#2faee0", BIAL, "#2faee0"], wz: "mozaika", el: "#ececec", dk: "#f2f2f2", o: "Vélodrome: zamknięta misa, falisty biały dach, dwa pierścienie wzdłuż boiska." },
  { n: ["Parc OL", "Groupama Stadium", "Olympique Lyon"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, NIEB, BIAL], wz: "mozaika", el: "#9aa0a6", o: "Parc OL: zamknięta dwupierścieniowa misa, pełny dach." },
  { n: ["Grand Stade Lille Métropole", "Stade Pierre-Mauroy", "Lille OSC"], p: [3, 3, 2, 2], rog: true, dach: "pelny", k: [CZER, CZER, BIAL], wz: "mozaika", el: "#d2d2d2", o: "Stade Pierre-Mauroy: zamknięta misa z zamykanym dachem, trzy pierścienie wzdłuż boiska." },
  { n: ["Parc des Princes", "Paris Saint-Germain"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [NIEB, CZER, NIEB], wz: "sektory", el: "#b9b5ac", o: "Parc des Princes: owalna zamknięta misa, dwa pierścienie, betonowe żebra dachu." },
  { n: ["Johan Cruijff Arena", "Johan Cruijff ArenA", "Ajax Amsterdam"], p: [2, 2, 2, 2], rog: true, dach: "pelny", roz: true, k: [CZER, CZER, BIAL], wz: "mozaika", el: "#bfc3c7", o: "Johan Cruijff ArenA: zamknięta misa, dwa pierścienie, rozsuwany dach." },
  { n: ["Feĳenoord Stadion", "Feijenoord Stadion", "De Kuip", "Feyenoord"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, BIAL, CZER], wz: "mozaika", el: "#6b6f74", o: "De Kuip: owalna misa z dwoma pierścieniami zawieszonymi na stalowej konstrukcji, pełny dach." },
  // ——— Europa Środkowa i Wschodnia, Bałkany, Turcja ———
  { n: ["Stadion Olimpijski w Kijowie", "Dynamo Kijów"], p: [2, 2, 2, 2], rog: true, dach: "pelny", biez: true, k: [ZOLT, NIEB, ZOLT], wz: "mozaika", el: "#d8d4c8", o: "Stadion Olimpijski w Kijowie: owalna misa z bieżnią, dwa pierścienie, dach z membrany nad widownią." },
  { n: ["Stadion Apostolos Nikolaidis", "Stadion Olimpijski", "Panathinaikos Ateny"], p: [2, 2, 2, 2], rog: true, dach: "boki", biez: true, k: [NIEB, BIAL, NIEB], wz: "mozaika", el: "#d4d4d0", o: "Stadion Olimpijski w Atenach: owalna misa z bieżnią, dwa pierścienie, łukowe zadaszenia nad trybunami bocznymi." },
  { n: ["Arena Națională", "Arena Narodowa", "Arena Nationala", "FCSB"], p: [2, 2, 2, 2], rog: true, dach: "pelny", roz: true, k: [CZER, ZOLT, NIEB], wz: "mozaika", el: "#c9ccd0", o: "Arena Națională: zamknięta dwupierścieniowa misa z rozsuwanym dachem." },
  { n: ["Stadion Borysa Paiczadze w Tbilisi", "Dinamo Tbilisi"], p: [2, 2, 2, 2], rog: true, dach: "glowna", k: [NIEB, BIAL, CZER], wz: "mozaika", el: "#bdb8ac", o: "Stadion Paiczadze: owalna misa z dwoma pierścieniami, zadaszona trybuna główna." },
  { n: ["Stadion Crvena zvezda", "Stadion Rajko Mitić", "Crvena zvezda"], p: [1, 1, 1, 1], rog: true, dach: "glowna", biez: true, k: [CZER, BIAL], wz: "sektory", el: "#b0aca2", o: "Marakana w Belgradzie: owalna jednopierścieniowa misa wokół bieżni, zadaszona trybuna główna." },
  { n: ["Puskás Aréna"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, BIAL, ZIEL], wz: "mozaika", el: "#d8d8d8", o: "Puskás Aréna: zamknięta misa z dwoma pierścieniami, pełny dach." },
  { n: ["Ernst-Happel-Stadion"], p: [2, 2, 2, 2], rog: true, dach: "pelny", biez: true, k: [CZER, BIAL], wz: "sektory", el: "#c2c2be", o: "Ernst-Happel-Stadion: owalna misa z bieżnią, dwa pierścienie, dach na kratownicy." },
  { n: ["Friends Arena", "Strawberry Arena", "AIK Stockholm"], p: [3, 3, 2, 2], rog: true, dach: "pelny", roz: true, k: [CZAR, ZOLT, CZAR], wz: "mozaika", el: "#d0d4d8", o: "Strawberry Arena: zamknięta misa z zamykanym dachem, trzy pierścienie wzdłuż boiska." },
  { n: ["Rams Park", "Galatasaray"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, ZOLT, CZER], wz: "sektory", el: "#b8bcc0", o: "Rams Park: zamknięta dwupierścieniowa misa, pełny dach." },
  { n: ["Fenerbahçe Şükrü Saracoğlu", "Fenerbahce"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [ZOLT, GRAN, ZOLT], wz: "sektory", el: "#b0b4b8", o: "Şükrü Saracoğlu: prostokątna zamknięta misa, dwa pierścienie, pełny dach." },
  { n: ["Vodafone Arena", "Tüpraş Stadyumu", "Stadion Beşiktaşu", "Besiktas"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZAR, BIAL, CZAR], wz: "mozaika", el: "#a8acb0", o: "Tüpraş Stadyumu: zamknięta misa nad Bosforem, dwa pierścienie, pełny dach." },
  { n: ["Konya Büyükşehir Stadyumu", "Konyaspor"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [ZIEL, BIAL], wz: "sektory", el: "#cfd3d6", o: "Stadion w Konyi: zamknięta misa, dwa pierścienie, dach z membrany." },
  { n: ["Medical Park Stadyumu", "Papara Park", "Trabzonspor"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: ["#7a1f3d", "#5aa0d8"], wz: "sektory", el: "#c8ccd0", o: "Stadion w Trabzonie: zamknięta dwupierścieniowa misa, pełny dach." },
  { n: ["St. Jakob-Park", "FC Bazylea"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, NIEB], wz: "sektory", el: "#9aa0a6", o: "St. Jakob-Park: zamknięta misa, dwa pierścienie wzdłuż boiska, pełny dach." },
  { n: ["Stade Félix-Bollaert", "RC Lens"], p: [2, 2, 2, 2], rog: false, dach: "pelny", k: [CZER, ZOLT], wz: "sektory", el: "#a0a4a8", o: "Bollaert-Delelis: cztery osobne dwupoziomowe trybuny z otwartymi narożnikami." },
  { n: ["Parken", "FC Kopenhaga"], p: [2, 2, 2, 2], rog: true, dach: "pelny", roz: true, k: [BIAL, NIEB, BIAL], wz: "sektory", el: "#b8bcc0", o: "Parken: zamknięta misa, dwa pierścienie, rozsuwany dach." },
  { n: ["Allianz Riviera", "OGC Nice"], p: [2, 2, 2, 2], rog: true, dach: "pelny", k: [CZER, CZAR], wz: "mozaika", el: "#d8d4c8", o: "Allianz Riviera: zamknięta misa w drewnianej kratownicy, dwa pierścienie." },
];

const _mapa = new Map<string, KsztaltStadionu>();
const klucz = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function zbuduj(o: OpisDuzego): KsztaltStadionu {
  const trybuny: Partial<Record<BokTrybuny, TrybunaKsztalt>> = {};
  o.p.forEach((p, i) => {
    if (!p) return;
    const st = B[i], wzdluz = st === "S" || st === "N";
    const dach = o.dach === "pelny" || (o.dach === "boki" && wzdluz) || (o.dach === "glowna" && st === "S");
    // udział ≈ pojemność boku: długość (przy bieżni łuk za bramką ~2,4 × prosta) × liczba pierścieni
    trybuny[st] = { u: o.u?.[i] ?? (o.biez ? (wzdluz ? 1 : 2.4) : wzdluz ? 1.5 : 1) * (p === 3 ? 2.3 : p === 2 ? 1.6 : 1), p, dach };
  });
  return { trybuny, narozniki: o.rog, krzeselka: o.k, krzeselkaGorne: o.kg, wzor: o.wz ?? "mozaika", elewacja: o.el, dachKolor: o.dk, dachTyp: o.luk ? "luk" : undefined,
    bieznia: o.biez ? "lekkoatletyczna" : undefined, biezniaKolor: o.bk, otoczenie: "metropolia", opis: o.o, reczny: true, typ: true,
    dachPrzezr: o.dach === "brak" ? undefined : o.pp ?? 0.3, dachRozsuwany: o.roz };
}
for (const o of OPISY) { const ks = zbuduj(o); for (const n of o.n) _mapa.set(klucz(n), ks); }

/** Kształt dużego stadionu po nazwie stadionu albo klubu-gospodarza (tylko obiekty ≥ 30 tys. miejsc — nazwy ogólne typu
 *  „Stadion Miejski” nie są kluczami). */
export function ksztaltDuzegoStadionu(...nazwy: (string | undefined)[]): KsztaltStadionu | undefined {
  for (const n of nazwy) { if (!n) continue; const k = _mapa.get(klucz(n)); if (k) return k; }
  return undefined;
}
/** Lista opisanych obiektów (tester pojemności 3D). */
export const DUZE_STADIONY: { nazwa: string; ksztalt: KsztaltStadionu }[] = OPISY.map((o) => ({ nazwa: o.n[0], ksztalt: _mapa.get(klucz(o.n[0]))! }));

/** Typowy duży stadion bez opracowanego kształtu (≥ 36 tys.: areny turniejów, kluby spoza listy): zamknięta misa pod pełnym
 *  dachem; dwa pierścienie do 48 tys., trzy wzdłuż boiska do 72 tys., powyżej — trzy na wszystkich bokach. */
export function ksztaltDuzyTypowy(poj: number, kol1: string, kol2: string, nazwa = "duży stadion"): KsztaltStadionu {
  const p: [Pz, Pz, Pz, Pz] = poj < 48000 ? [2, 2, 2, 2] : poj < 72000 ? [3, 3, 2, 2] : [3, 3, 3, 3];
  return zbuduj({ n: [nazwa], p, rog: true, dach: "pelny", k: [kol1, kol1, kol2], wz: "mozaika", o: `${nazwa}: zamknięta misa pod pełnym dachem, ${p[0]} pierścienie wzdłuż boiska.` });
}
