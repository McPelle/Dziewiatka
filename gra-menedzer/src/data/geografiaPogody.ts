// Geografia pogodowa miejscowości (wybrzeże, góry, kotliny, doliny, biegun zimna) — czyste dane bez importów silnika.
// Wydzielone z engine/pogoda.ts, bo data/miasta.ts i generatorPogody/klimat.ts potrzebują tych list, a import z engine/pogoda
// tworzył cykle: data/miasta → engine/pogoda → generatorPogody → zywySwiat → data/miasta oraz pogoda ↔ generatorPogody/klimat.
// engine/pogoda.ts re-eksportuje te funkcje — stare importy działają bez zmian.

// Miejscowości nad/przy Bałtyku (Pomorze + Zachodniopomorskie) — większa szansa na wiatr i sztorm.
const NADMORSKIE = [
  "Gdynia", "Gdańsk", "Sopot", "Rumia", "Reda", "Puck", "Władysławowo", "Hel", "Jastarnia", "Kosakowo",
  "Mrzezino", "Karwia", "Dębki", "Jastrzębia Góra", "Ustka", "Łeba", "Rowy", "Słupsk", "Lębork",
  "Wejherowo", "Świnoujście", "Kołobrzeg", "Koszalin", "Darłowo", "Stężyca", "Kartuzy",
  // Zachodniopomorskie — wybrzeże Bałtyku i Zalew Szczeciński (wiatr znad morza)
  "Międzyzdroje", "Dziwnów", "Kamień Pomorski", "Rewal", "Niechorze", "Trzebiatów", "Mrzeżyno",
  "Dźwirzyno", "Ustronie Morskie", "Sianów", "Mielno", "Sarbinowo", "Wolin", "Stepnica", "Police", "Nowe Warpno",
];

/** Czy miejscowość jest nadmorska / w pasie przymorskim (więcej wiatru znad Bałtyku). */
export function nadmorskie(miasto: string): boolean {
  return NADMORSKIE.some((m) => miasto.includes(m));
}

// Miejscowości górskie/podgórskie (Małopolska) — zimą śnieg i mróz.
const GORSKIE = [
  "Zakopane", "Nowy Targ", "Białka Tatrzańska", "Bukowina", "Poronin", "Muszyna", "Krynica", "Szczawnica",
  "Limanowa", "Maniowy", "Mszana Dolna", "Rabka", "Nowy Sącz", "Gorlice", "Andrychów", "Jordanów", "Sucha Beskidzka",
  // Opolskie — Góry Opawskie (przedgórze Sudetów): zimą śnieg
  "Głuchołazy", "Jarnołtówek", "Pokrzywna", "Biała", "Prudnik",
  // Dolnośląskie — Sudety (Karkonosze, Góry Izerskie, Wałbrzyskie, Sowie, Stołowe, Kotlina Kłodzka): zimą śnieg i mróz
  "Karpacz", "Szklarska Poręba", "Kowary", "Mysłakowice", "Podgórzyn", "Piechowice", "Jelenia Góra", "Kamienna Góra", "Lubawka",
  "Mieroszów", "Boguszów-Gorce", "Głuszyca", "Walim", "Jedlina-Zdrój", "Wałbrzych", "Szczawno-Zdrój", "Nowa Ruda", "Radków",
  "Kudowa-Zdrój", "Duszniki-Zdrój", "Polanica-Zdrój", "Lądek-Zdrój", "Lądek Zdrój", "Stronie Śląskie", "Międzylesie", "Bystrzyca Kłodzka",
  "Świeradów-Zdrój", "Mirsk", "Złoty Stok",
  // Śląskie — Beskid Śląski, Żywiecki i Mały: zimą śnieg i mróz
  "Wisła", "Ustroń", "Istebna", "Koniaków", "Jaworzynka", "Brenna", "Szczyrk", "Żywiec", "Węgierska Górka", "Milówka", "Rajcza",
  "Ujsoły", "Jeleśnia", "Koszarawa", "Korbielów", "Sól", "Rycerka", "Lipowa", "Radziechowy", "Łodygowice", "Wilkowice", "Buczkowice", "Bystra", "Jaworze",
];
/** Czy miejscowość jest górska/podgórska (większa szansa śniegu i mrozu zimą). */
export function gorskie(miasto: string): boolean {
  return GORSKIE.some((m) => miasto.includes(m));
}

// Miejscowości w kotlinach / dolinach rzek (Małopolska) — jesienią gęste mgły radiacyjne.
const KOTLINY = [
  "Nowy Sącz", "Nowy Targ", "Jordanów", "Sucha Beskidzka", "Mszana Dolna", "Rabka", "Limanowa", "Maniowy",
  "Zakopane", "Szczawnica", "Muszyna", "Krynica", "Myślenice", "Dobczyce", "Wadowice", "Oświęcim", "Zator",
  "Tarnów", "Dębica", "Gorlice", "Bochnia", "Wieliczka",
];
/** Czy miejscowość leży w kotlinie/dolinie (większa szansa mgły jesienią). */
export function kotlina(miasto: string): boolean {
  return KOTLINY.some((m) => miasto.includes(m));
}

// Doliny rzek (Wisła/Brda/Drwęca/Noteć/Odra) i pojezierza — Kujawsko-Pomorskie + śródlądzie
// Zachodniopomorskiego. Jesienią gęste mgły radiacyjne nad wodą (jak w małopolskich kotlinach).
const DOLINY = [
  // Kujawsko-pomorskie — doliny rzek i pojezierza
  "Toruń", "Bydgoszcz", "Włocławek", "Grudziądz", "Chełmno", "Chełmża", "Świecie", "Nakło", "Brodnica",
  "Wąbrzeźno", "Golub-Dobrzyń", "Rypin", "Lipno", "Inowrocław", "Kruszwica", "Żnin", "Koronowo", "Solec Kujawski",
  // Zachodniopomorskie — śródlądzie (pojezierza, dolina Odry)
  "Szczecin", "Stargard", "Choszczno", "Wałcz", "Szczecinek", "Drawsko", "Barlinek", "Myślibórz", "Pyrzyce",
  "Dębno", "Ińsko", "Złocieniec", "Połczyn", "Świdwin",
  // Warmińsko-mazurskie — Pojezierze Mazurskie, Iławskie i Olsztyńskie (mgły nad jeziorami)
  "Olsztyn", "Giżycko", "Mrągowo", "Pisz", "Mikołajki", "Ruciane", "Węgorzewo", "Ełk", "Iława", "Ostróda", "Szczytno",
  "Biskupiec", "Barczewo", "Morąg", "Olecko", "Orzysz", "Ryn", "Kętrzyn", "Lubawa", "Nowe Miasto Lubawskie",
  // Podlaskie — Pojezierze Augustowskie i Wschodniosuwalskie, doliny Narwi i Biebrzy
  "Augustów", "Sejny", "Łomża", "Wizna", "Goniądz", "Tykocin", "Supraśl",
  // Lubuskie — doliny Odry, Warty, Obry i Bobru, Pojezierze Lubuskie i Łagowskie
  "Gorzów Wielkopolski", "Kostrzyn", "Słubice", "Krosno Odrzańskie", "Nowa Sól", "Bytom Odrzański", "Santok", "Skwierzyna",
  "Międzyrzecz", "Sulęcin", "Łagów", "Lubniewice", "Świebodzin", "Sława", "Żagań", "Gubin", "Cybinka", "Drezdenko",
  // Opolskie — dolina Odry i Nysy Kłodzkiej, Jezioro Nyskie i Turawskie
  "Opole", "Brzeg", "Krapkowice", "Kędzierzyn-Koźle", "Zdzieszowice", "Gogolin", "Nysa", "Otmuchów", "Turawa", "Ozimek", "Lewin Brzeski",
  // Dolnośląskie — dolina Odry, Baryczy i Bobru (Stawy Milickie)
  "Wrocław", "Oława", "Jelcz-Laskowice", "Brzeg Dolny", "Wołów", "Ścinawa", "Lubiąż", "Głogów", "Milicz", "Żmigród", "Bolesławiec", "Chobienia",
  // Śląskie — dolina Wisły, Odry i Pszczyńskie stawy, Jezioro Goczałkowickie i Żywieckie
  "Racibórz", "Chałupki", "Krzyżanowice", "Kuźnia Raciborska", "Pszczyna", "Goczałkowice", "Strumień", "Chybie", "Skoczów", "Czechowice-Dziedzice",
];
// „Polski biegun zimna": Suwalszczyzna, północne Podlasie i wschodnie Mazury — najdłuższa i najmroźniejsza zima na niżu
// (stacja IMGW Suwałki). Późną jesienią i wczesną wiosną częściej śnieg i mróz (jak w górach, nieco łagodniej).
const MROZNE = [
  "Suwałki", "Augustów", "Sejny", "Puńsk", "Raczki", "Filipów", "Szypliszki", "Wiżajny", "Rutka-Tartak", "Jeleniewo", "Bakałarzewo",
  "Gołdap", "Olecko", "Węgorzewo", "Ełk", "Giżycko", "Kowale Oleckie", "Banie Mazurskie", "Dubeninki",
  "Białystok", "Sokółka", "Dąbrowa Białostocka", "Mońki", "Grajewo", "Hajnówka", "Bielsk Podlaski", "Siemiatycze", "Łomża", "Kolno", "Zambrów",
];
/** Czy miejscowość leży w najzimniejszej części kraju (Suwalszczyzna, Podlasie, wschodnie Mazury). */
export function mrozne(miasto: string): boolean {
  return MROZNE.some((m) => miasto.includes(m));
}

/** Czy miejscowość leży w dolinie rzecznej / na pojezierzu (mgły jesienne — KP i śródlądzie ZP). */
export function dolina(miasto: string): boolean {
  return DOLINY.some((m) => miasto.includes(m));
}
