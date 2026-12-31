// Jak naprawdę wygląda okolica: wielkość miejscowości i zabudowa, z której miasto jest znane. Z tego korzysta otoczenie stadionu i panoramy na oprawach.
// Kamienice ze szczytami nad wodą to tylko Gdańsk (Motława). Miejscowość spoza list dostaje niską zabudowę: domy, kościół, drzewa i pola (Nieciecza to wieś, ok. 700 mieszkańców — polskawliczbach.pl; Lubin: kopalnia miedzi KGHM od 1968 — en.wikipedia.org, Lubin mine).
// MODEL: rysunek budynków jest umowny, nie przedstawia konkretnej ulicy.
// duże miasta (≈ powyżej 250 tys. mieszkańców) i średnie miasta (≈ powyżej 40 tys.) — wystarczy do heurystyki
export const METROPOLIE = new Set(["Warszawa", "Kraków", "Łódź", "Wrocław", "Poznań", "Gdańsk", "Szczecin", "Bydgoszcz", "Lublin", "Białystok", "Katowice", "Gdynia"]);
export const MIASTA_SREDNIE = new Set(["Częstochowa", "Radom", "Toruń", "Rzeszów", "Kielce", "Gliwice", "Zabrze", "Olsztyn", "Bielsko-Biała", "Bytom", "Zielona Góra",
  "Rybnik", "Ruda Śląska", "Opole", "Tychy", "Sosnowiec", "Elbląg", "Płock", "Wałbrzych", "Gorzów Wielkopolski", "Chorzów", "Tarnów", "Koszalin", "Legnica",
  "Grudziądz", "Słupsk", "Kalisz", "Jaworzno", "Nowy Sącz", "Jelenia Góra", "Siedlce", "Mielec", "Stalowa Wola", "Inowrocław", "Lubin", "Głogów", "Piła",
  "Stargard", "Tczew", "Wejherowo", "Starogard Gdański", "Pruszków", "Świnoujście", "Chojnice", "Malbork", "Kwidzyn", "Sopot", "Rumia", "Skierniewice",
  "Świdnik", "Łęczna", "Nowy Targ", "Oświęcim", "Chrzanów", "Bochnia", "Gorlice", "Zakopane", "Brodnica", "Włocławek", "Kołobrzeg", "Police", "Wieliczka",
  "Grodzisk Mazowiecki", "Lębork", "Bytów", "Kartuzy", "Kościerzyna", "Puck", "Pruszcz Gdański", "Myślenice", "Andrychów", "Wadowice", "Limanowa", "Szczecinek",
  // warmińsko-mazurskie, podlaskie i III liga gr. I
  "Ełk", "Suwałki", "Łomża", "Ostróda", "Iława", "Giżycko", "Kętrzyn", "Bartoszyce", "Mrągowo", "Szczytno", "Działdowo", "Augustów", "Zambrów", "Grajewo", "Bielsk Podlaski", "Hajnówka", "Sokółka", "Siemiatycze", "Braniewo", "Pisz", "Olecko", "Lidzbark Warmiński", "Nowe Miasto Lubawskie", "Gołdap", "Mława", "Ciechanów", "Sieradz", "Łowicz", "Tomaszów Mazowiecki", "Mińsk Mazowiecki", "Nowy Dwór Mazowiecki", "Ząbki"]);

export type Krajobraz = "gdansk" | "port" | "stare" | "szyb" | "wlokno" | "kominy" | "gory" | "tatry" | "bloki" | "wies";
const Z: [RegExp, Krajobraz][] = [
  [/^Gdańsk$/, "gdansk"], [/^(Gdynia|Szczecin|Świnoujście|Police)$/, "port"], // porty morskie
  [/^(Kraków|Poznań|Wrocław|Warszawa|Toruń|Zamość|Lublin|Tarnów|Opole|Świdnica|Sandomierz|Przemyśl)$/, "stare"], // rynek i stare miasto
  [/^(Zabrze|Bytom|Katowice|Chorzów|Ruda Śląska|Rybnik|Jastrzębie-Zdrój|Sosnowiec|Gliwice|Knurów|Mysłowice|Jaworzno|Tychy|Wałbrzych|Lubin|Polkowice|Łęczna|Wodzisław Śląski|Żory|Świętochłowice|Siemianowice Śląskie|Piekary Śląskie|Radlin|Libiąż|Brzeszcze)$/, "szyb"], // kopalnie
  [/^(Łódź|Pabianice|Zgierz|Żyrardów|Zduńska Wola|Tomaszów Mazowiecki)$/, "wlokno"], // ceglane fabryki włókiennicze
  [/^(Stalowa Wola|Ostrowiec Świętokrzyski|Starachowice|Głogów|Płock|Puławy|Dąbrowa Górnicza|Częstochowa|Kędzierzyn-Koźle|Włocławek)$/, "kominy"], // huty, rafineria, zakłady azotowe
  [/^(Zakopane|Nowy Targ)$/, "tatry"], [/^(Nowy Sącz|Żywiec|Bielsko-Biała|Limanowa|Jelenia Góra|Gorlice)$/, "gory"],
];
export function krajobrazMiasta(miasto: string): Krajobraz { for (const [r, k] of Z) if (r.test(miasto)) return k; return METROPOLIE.has(miasto) || MIASTA_SREDNIE.has(miasto) ? "bloki" : "wies"; }
