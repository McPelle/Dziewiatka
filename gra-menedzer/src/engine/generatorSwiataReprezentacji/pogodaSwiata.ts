// Pogoda meczów świata reprezentacji poza Polską: prosty model klimatu (generator pogody gry — generatorPogody — opisuje klimat Polski).
// Wejście: szerokość geograficzna stadionu, dzień roku, wysokość n.p.m. (miasta wysoko położone — tabela niżej, wartości z artykułów
// o miastach w en.wikipedii), strefa pustynna (kraj). Wynik deterministyczny (ziarno: klucz meczu).
// Model: średnia roczna na poziomie morza maleje z szerokością (≈ 27°C w tropikach, −0,45°C na stopień powyżej 15°),
// amplituda sezonowa rośnie z szerokością (do 14°C), maksimum w połowie lipca (półkula płn.) / stycznia (płd.), gradient −6,5°C/km,
// opady: tropiki — pora deszczowa przy słońcu w zenicie, klimat śródziemnomorski — deszczowa zima, umiarkowany — przez cały rok.

export interface PogodaSwiata { temp: number; opis: string; opad: "brak" | "deszcz" | "ulewa" | "śnieg"; wiatr: number; wys: number; uwagi: string[] }

/** Wysokość n.p.m. [m] miast wysoko położonych (stadiony reprezentacji); pozostałe — 150 m. */
const WYSOKOSC: Record<string, number> = {
  "la paz": 3640, "el alto": 4090, oruro: 3735, potosi: 4090, sucre: 2810, cochabamba: 2558, quito: 2850, ambato: 2577, cuenca: 2560, latacunga: 2750,
  bogota: 2640, tunja: 2820, pasto: 2527, manizales: 2160, medellin: 1495, cusco: 3399, arequipa: 2335, "mexico city": 2240, "ciudad de mexico": 2240,
  toluca: 2660, puebla: 2135, guadalajara: 1566, "guatemala city": 1500, "ciudad de guatemala": 1500, "san jose": 1170, tegucigalpa: 990,
  "addis ababa": 2355, asmara: 2325, nairobi: 1795, kigali: 1567, kampala: 1190, dodoma: 1120, arusha: 1400, lusaka: 1279, ndola: 1300, harare: 1490,
  bulawayo: 1358, johannesburg: 1753, pretoria: 1339, bloemfontein: 1395, polokwane: 1310, windhoek: 1655, gaborone: 1010, maseru: 1600, mbabane: 1243,
  antananarivo: 1280, lilongwe: 1050, blantyre: 1039, bujumbura: 782, yaounde: 726, "sana'a": 2250, sanaa: 2250, kabul: 1791, tehran: 1190, tabriz: 1351,
  isfahan: 1574, erzurum: 1853, thimphu: 2334, kathmandu: 1400, ulaanbaatar: 1350, bishkek: 800, dushanbe: 800, amman: 900, "ifrane": 1665,
};
/** Kraje o klimacie pustynnym (stadiony w strefie gorącej i suchej). */
const PUSTYNIA = new Set(["KSA", "QAT", "UAE", "KUW", "BHR", "OMA", "EGY", "LBY", "IRQ", "JOR", "MTN"]);

const bezZnakow = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
function hash(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export function wysokoscMiasta(miasto?: string, stadion?: string): number {
  for (const t of [miasto, stadion]) {
    if (!t) continue; const n = bezZnakow(t);
    if (WYSOKOSC[n] != null) return WYSOKOSC[n];
    for (const [k, w] of Object.entries(WYSOKOSC)) if (n.includes(k)) return w;
  }
  return 150;
}

/** Pogoda w dniu meczu (wieczór) dla stadionu poza Polską. */
export function pogodaSwiata(o: { lat: number; data: string; kraj: string; miasto?: string; stadion?: string; klucz: string }): PogodaSwiata {
  const [y, m, d] = o.data.split("-").map(Number);
  const doy = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5) + 1;
  const sz = Math.abs(o.lat); const pn = o.lat >= 0; const pust = PUSTYNIA.has(o.kraj);
  const wys = wysokoscMiasta(o.miasto, o.stadion);
  const t0 = 27 - 0.45 * Math.max(0, sz - 15) + (pust ? 3 : 0);
  const amp = Math.min(14, 0.2 * sz + (pust ? 3 : 0));
  const faza = Math.cos((2 * Math.PI * (doy - (pn ? 200 : 17))) / 365); // 1 — szczyt lata, −1 — środek zimy
  let h = hash(o.klucz); const los = () => { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h % 10000) / 10000; };
  const temp = Math.round(t0 + amp * faza - 6.5 * (wys / 1000) + (los() - 0.5) * 6);
  // prawdopodobieństwo opadu
  let p: number;
  if (pust) p = 0.03;
  else if (sz < 15) p = faza > 0.2 ? 0.55 : 0.15; // pora deszczowa przy słońcu w zenicie (lato danej półkuli)
  else if (sz < 30) p = faza > 0.3 ? 0.35 : 0.1;
  else if (sz < 45 && pn) p = faza > 0.3 ? 0.08 : 0.3; // klimat śródziemnomorski / subtropikalny suchy — deszczowa zima
  else p = 0.35;
  const r = los(); const opad: PogodaSwiata["opad"] = r >= p ? "brak" : temp <= 1 ? "śnieg" : r < p * 0.25 ? "ulewa" : "deszcz";
  const wiatr = Math.round(2 + los() * (sz > 40 ? 10 : 6));
  const zachm = los();
  const opis = opad === "brak" ? (zachm < 0.4 ? "pogodnie" : zachm < 0.75 ? "częściowe zachmurzenie" : "pochmurno") : opad === "śnieg" ? "opady śniegu" : opad === "ulewa" ? "ulewny deszcz" : "deszcz";
  const uwagi: string[] = [];
  if (wys >= 2500) uwagi.push(`duża wysokość (${wys} m n.p.m.) — rzadsze powietrze, goście szybciej się męczą`);
  else if (wys >= 1500) uwagi.push(`wysokość ${wys} m n.p.m.`);
  if (temp >= 32) uwagi.push("upał — przerwy na schłodzenie w obu połowach");
  if (temp <= -5) uwagi.push("silny mróz — podgrzewana murawa");
  if (wiatr >= 10) uwagi.push(`silny wiatr (${wiatr} m/s)`);
  return { temp, opis, opad, wiatr, wys, uwagi };
}
export const opisPogodySwiata = (p: PogodaSwiata) => `${p.opis}, ${p.temp}°C, wiatr ${p.wiatr} m/s${p.uwagi.length ? ` — ${p.uwagi.join("; ")}` : ""}`;
