// Pora roku, słońce i święta w kalendarzu gry — czyste funkcje z DATY GRY i położenia miasta klubu.
// Słońce: algorytm NOAA (równanie czasu + deklinacja), czas polski CET/CEST (zmiana w ostatnią niedzielę marca
// i października). Święta: stałe i ruchome (Wielkanoc wg algorytmu Meeusa/Jonesa/Butchera, Boże Ciało = +60 dni).
// Używane przez: godziny meczów (oświetlenie), „Co dziś ważne”, kalendarz miesiąca, prasę.
import { wspolrzedneMiasta } from "../../data/miasta";
import { hasz, hhmm, wez, losZ } from "./los";

const RAD = Math.PI / 180;
const DOMYSLNE: [number, number] = [52.0, 19.4]; // środek Polski, gdy miasto nieznane

/** Ostatnia niedziela miesiąca (0 = styczeń). */
function ostatniaNiedziela(rok: number, mies: number): number {
  const d = new Date(rok, mies + 1, 0);
  return d.getDate() - d.getDay();
}
/** Czy w Polsce obowiązuje czas letni (CEST) w danym dniu. */
export function czasLetni(d: Date): boolean {
  const m = d.getMonth(), r = d.getFullYear();
  if (m < 2 || m > 9) return false;
  if (m > 2 && m < 9) return true;
  const n = ostatniaNiedziela(r, m);
  return m === 2 ? d.getDate() >= n : d.getDate() < n;
}
const dzienRoku = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);

/** Wschód, zachód i koniec zmierzchu cywilnego (minuty od północy czasu polskiego). */
export function slonce(d: Date, lat = DOMYSLNE[0], lon = DOMYSLNE[1]): { wschod: number; zachod: number; zmrok: number; dlugosc: number } {
  const N = dzienRoku(d);
  const g = (2 * Math.PI / 365) * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const kat = (zen: number) => { const c = Math.cos(zen * RAD) / (Math.cos(lat * RAD) * Math.cos(dec)) - Math.tan(lat * RAD) * Math.tan(dec); return Math.acos(Math.max(-1, Math.min(1, c))) / RAD; };
  const off = czasLetni(d) ? 120 : 60;
  const ha = kat(90.833), hc = kat(96);
  const wschod = 720 - 4 * (lon + ha) - eq + off;
  const zachod = 720 - 4 * (lon - ha) - eq + off;
  const zmrok = 720 - 4 * (lon - hc) - eq + off;
  return { wschod: Math.round(wschod), zachod: Math.round(zachod), zmrok: Math.round(zmrok), dlugosc: Math.round(zachod - wschod) };
}
/** Słońce w mieście klubu. */
export function slonceMiasta(d: Date, miasto?: string, woj?: string) {
  const w = (miasto && wspolrzedneMiasta(miasto, woj)) || DOMYSLNE;
  return slonce(d, w[0], w[1]);
}

// ——— Święta (wpływ na terminarz i życie klubu) ———
/** Niedziela Wielkanocna (kalendarz gregoriański). */
export function wielkanoc(rok: number): Date {
  const a = rok % 19, b = Math.floor(rok / 100), c = rok % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mies = Math.floor((h + l - 7 * m + 114) / 31), dz = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(rok, mies - 1, dz);
}
export interface Swieto { data: Date; nazwa: string; wolne: boolean; uwaga: string }
const plus = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** Święta i dni szczególne roku kalendarzowego (dni wolne wg ustawy + zwyczaje ważne dla piłki). */
export function swietaRoku(rok: number): Swieto[] {
  const w = wielkanoc(rok);
  const s = (m: number, d: number, nazwa: string, wolne: boolean, uwaga: string): Swieto => ({ data: new Date(rok, m - 1, d), nazwa, wolne, uwaga });
  return [
    s(1, 1, "Nowy Rok", true, "przerwa zimowa"), s(1, 6, "Trzech Króli", true, "pierwsze treningi po przerwie świątecznej"),
    { data: plus(w, -1), nazwa: "Wielka Sobota", wolne: false, uwaga: "w niższych klasach zwykle bez meczów" },
    { data: w, nazwa: "Wielkanoc", wolne: true, uwaga: "kolejka zwykle przesunięta" }, { data: plus(w, 1), nazwa: "Poniedziałek Wielkanocny", wolne: true, uwaga: "w niektórych ligach gra się w lany poniedziałek" },
    s(5, 1, "Święto Pracy", true, "majówka — kolejki w środku tygodnia"), s(5, 3, "Święto Konstytucji 3 Maja", true, "majówka — często kolejka w ten dzień"),
    { data: plus(w, 49), nazwa: "Zielone Świątki", wolne: true, uwaga: "niedziela świąteczna" },
    { data: plus(w, 60), nazwa: "Boże Ciało", wolne: true, uwaga: "czwartek świąteczny — długi weekend, kłopot ze składem w amatorach" },
    s(8, 15, "Wniebowzięcie NMP", true, "dożynki i odpusty — mecze o innych godzinach"),
    s(11, 1, "Wszystkich Świętych", true, "bez meczów w niższych klasach"), s(11, 11, "Narodowe Święto Niepodległości", true, "biało-czerwone oprawy, okolicznościowe stroje"),
    s(12, 24, "Wigilia", true, "opłatek klubowy kilka dni wcześniej"), s(12, 25, "Boże Narodzenie", true, "przerwa świąteczna"), s(12, 26, "Drugi dzień świąt", true, "przerwa świąteczna"),
  ];
}
const kluczDnia = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
/** Święto w danym dniu (lub undefined). */
export function swietoDnia(d: Date): Swieto | undefined {
  const k = kluczDnia(d);
  return swietaRoku(d.getFullYear()).find((x) => kluczDnia(x.data) === k);
}

// ——— Pora roku ———
export type KodPory = "zima" | "przedwiosnie" | "wiosna" | "lato" | "jesien" | "poznaJesien";
export interface PoraRoku { kod: KodPory; nazwa: string; ikona: string; opis: string; wschod: string; zachod: string; zmrok: string; dlugoscDnia: string; swieto?: Swieto }

const NAZWY: Record<KodPory, [string, string]> = {
  zima: ["zima", "❄️"], przedwiosnie: ["przedwiośnie", "🌱"], wiosna: ["wiosna", "🌷"], lato: ["lato", "☀️"], jesien: ["jesień", "🍂"], poznaJesien: ["późna jesień", "🌫️"],
};
export function kodPory(d: Date): KodPory {
  const m = d.getMonth() + 1;
  return m === 12 || m <= 2 ? "zima" : m === 3 ? "przedwiosnie" : m <= 5 ? "wiosna" : m <= 8 ? "lato" : m <= 10 ? "jesien" : "poznaJesien";
}
/** Realia polskiej piłki miesiąca (warianty; wybór deterministyczny z daty). */
const REALIA: string[][] = [
  ["przerwa zimowa w ligach — sparingi na sztucznych boiskach i hale", "mróz i śnieg: trawiaste boiska zamknięte, trening na orliku", "obozy przygotowawcze i pierwsze sparingi po świętach"],
  ["zimowe sparingi na sztucznej murawie, wyniki nikogo nie martwią", "okres przygotowawczy na pełnych obrotach — siła i wytrzymałość", "ferie zimowe: część juniorów na wyjazdach"],
  ["start rundy wiosennej — rozmiękłe boiska, w niższych klasach mecze bywają przekładane", "przedwiośnie: grząska murawa, wiatr i chłód na trybunach", "zmiana czasu na letni w ostatnią niedzielę miesiąca"],
  ["boiska schną, pierwsze koszenie murawy", "kwietniowa pogoda: słońce, grad i deszcz w jednym meczu", "w klubach wiejskich wiosenne prace w polu"],
  ["sezon komunii i wesel — trudniej o pełną kadrę", "matury: juniorzy z głową w egzaminach", "majówka: kolejki w środku tygodnia, długie weekendy"],
  ["finisz rozgrywek, baraże i fety awansów", "upał: przerwy na nawodnienie i mecze późnym popołudniem", "koniec roku szkolnego, ostatnie kolejki sezonu"],
  ["okres przygotowawczy i sparingi, urlopy zawodników", "żniwa w drugiej połowie miesiąca — w wioskach nie wszyscy dojadą na trening", "obozy letnie, testowani zawodnicy w szatni"],
  ["start rundy jesiennej", "żniwa i dożynki — w klubach wiejskich luki w składach", "letnie wieczory: mecze pod koniec dnia"],
  ["krótszy dzień, początek szkoły i studiów", "wykopki i jesienne prace w polu", "babie lato — najlepsze boiska w roku"],
  ["złota jesień: poranne mgły i liście na murawie", "zmiana czasu na zimowy w ostatnią niedzielę — mecze wcześniej", "pierwsze przymrozki, kurtki na ławkach rezerwowych"],
  ["szaruga, błoto i ciężkie boiska", "1 i 11 listopada — terminy świąteczne w kalendarzu", "koniec rundy jesiennej w niższych klasach"],
  ["przerwa zimowa, podsumowania rundy", "opłatek klubowy i spotkania z kibicami przed świętami", "pierwszy śnieg — boiska zamknięte do wiosny"],
];
/** Pora roku dla daty i miasta: nazwa, ikona, opis realiów, wschód/zachód/zmrok, święto dnia. */
export function poraRoku(d: Date, miasto?: string, woj?: string): PoraRoku {
  const kod = kodPory(d); const [nazwa, ikona] = NAZWY[kod];
  const sl = slonceMiasta(d, miasto, woj);
  const r = losZ(hasz(`pora:${kluczDnia(d)}:${miasto ?? ""}`));
  const sw = swietoDnia(d);
  const g = Math.floor(sl.dlugosc / 60), m = sl.dlugosc % 60;
  const zmrokTxt = sl.zachod < 17 * 60 ? `zmrok już o ${hhmm(sl.zachod)}` : sl.zachod > 20 * 60 ? `jasno do ${hhmm(sl.zachod)}` : `zachód słońca o ${hhmm(sl.zachod)}`;
  const opis = `${wez(r, REALIA[d.getMonth()])}; ${zmrokTxt}.`;
  return { kod, nazwa, ikona, opis: opis[0].toUpperCase() + opis.slice(1), wschod: hhmm(sl.wschod), zachod: hhmm(sl.zachod), zmrok: hhmm(sl.zmrok), dlugoscDnia: `${g} h ${m} min`, swieto: sw };
}
