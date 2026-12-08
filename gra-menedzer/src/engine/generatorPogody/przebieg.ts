// Pogoda dzień po dniu: ciągła w czasie (fronty, serie, fale upałów i mrozów) i w przestrzeni (sąsiednie miasta podobnie),
// zgodna z klimatem miejsca (normy miesięczne). Stan „pamiętający" (pokrywa śnieżna, wilgotność gleby, przemarznięcie gruntu)
// liczony jest sekwencyjnie z kilkudziesięciu poprzednich dni — dlatego po tygodniu deszczu boisko jest grząskie, a po
// odwilży w marcu wierzch murawy rozmarza w błoto.
import type { Lokalizacja } from "./klimat";
import { fi, gauss, probit, proces, procesRegionalny, u01 } from "./szum";

export type RodzajOpadu = "brak" | "mzawka" | "deszcz" | "przelotny" | "ulewa" | "burza" | "deszczSnieg" | "snieg" | "sniezyca" | "marznacy";

export interface DzienPogody {
  nr: number; // numer dnia (dni od 1970-01-01, UTC)
  mies: number; // 0–11
  tSr: number; tMax: number; tMin: number; // °C
  opad: number; // mm (ekwiwalent wodny)
  rodzaj: RodzajOpadu;
  swiezySnieg: number; // cm spadłe tego dnia
  pokrywa: number; // cm śniegu na gruncie (rano dnia następnego)
  zachm: number; // zachmurzenie 0..1
  wiatr: number; // średnia prędkość km/h
  porywy: number; // km/h
  halny: boolean;
  mgla: 0 | 1 | 2; // 0 brak, 1 mgła (rano), 2 gęsta / utrzymująca się
  mglaCalyDzien: boolean; // inwersja — mgła nie podnosi się w ciągu dnia
  gleba: number; // wilgotność wierzchniej warstwy gleby 0..1
  mrozGleby: number; // wskaźnik przemarznięcia gruntu (°C·dni, ≤0)
  opad3: number; // suma opadów z 3 dni (z dzisiejszym)
  w: number; // indeks „mokrości" synoptycznej (N(0,1)) — dla prognozy
  prog: number; // próg opadu w tym dniu
}

const DNI_MIES = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// odchylenie standardowe średniej dobowej temperatury od normy (°C) — zimą wahania największe (napływ mas arktycznych / atlantyckich)
const SD_T = [4.6, 4.3, 3.4, 2.9, 2.8, 2.8, 2.8, 2.8, 2.5, 2.7, 3.0, 4.0];
// zimą dzień z opadem jest cieplejszy (napływ znad Atlantyku), latem chłodniejszy (chmury, deszcz)
const T_OD_W = [0.9, 0.8, 0.2, -0.5, -0.9, -1.1, -1.1, -1.0, -0.6, 0.0, 0.6, 0.9];
// amplituda dobowa (różnica Tmax−Tmin) przy przeciętnym zachmurzeniu
const AMPL = [5.2, 6.3, 8.3, 10.6, 11.5, 11.2, 11.2, 11.2, 10.2, 8.2, 5.4, 4.7];
// parowanie terenowe (mm/dzień) — latem boisko szybko schnie, zimą prawie wcale
const ET = [0.2, 0.3, 0.8, 1.8, 2.8, 3.4, 3.6, 3.0, 1.9, 0.9, 0.4, 0.2];
const WIATR_SEZON = [1.15, 1.13, 1.12, 1.02, 0.92, 0.86, 0.84, 0.84, 0.9, 1.0, 1.1, 1.15];
// rozkład dni z mgłą w roku (udział miesiąca) — najwięcej od października do lutego
const MGLA_MIES = [0.13, 0.1, 0.08, 0.05, 0.035, 0.03, 0.03, 0.045, 0.08, 0.13, 0.155, 0.135];
// wybrzeże: mgły adwekcyjne wiosną (ciepłe powietrze nad zimnym Bałtykiem)
const MGLA_MORZE = [1, 1.1, 1.5, 1.9, 1.9, 1.4, 1, 1, 1, 1, 1, 1];

/** Data → numer dnia (UTC, bez stref czasowych). */
export const nrDaty = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
export const dataNr = (n: number) => { const d = new Date(n * 86400000); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };

// Interpolacja liniowa między połowami miesięcy spłaszcza ekstrema (styczeń wychodzi za ciepły, lipiec za chłodny).
// Korygujemy tablicę tak, by średnia z dni każdego miesiąca równała się normie (2 iteracje odwrotnego filtru 1-6-1).
const _kor = new WeakMap<number[], number[]>();
function skorygowana(tab: number[]): number[] {
  let k = _kor.get(tab); if (k) return k;
  k = [...tab];
  for (let it = 0; it < 3; it++) { const kk: number[] = k; const sr: number[] = kk.map((v, i) => (kk[(i + 11) % 12] + 6 * v + kk[(i + 1) % 12]) / 8); k = kk.map((v, i) => v + (tab[i] - sr[i])); }
  _kor.set(tab, k); return k;
}
/** Norma dla dnia (interpolacja liniowa między połowami miesięcy, ze skorygowanych wartości). */
function norma(tab0: number[], nr: number): number {
  const tab = skorygowana(tab0);
  const d = new Date(nr * 86400000), m = d.getUTCMonth(), dz = d.getUTCDate();
  const pol = DNI_MIES[m] / 2;
  const [m2, f] = dz >= pol ? [(m + 1) % 12, (dz - pol) / DNI_MIES[m]] : [(m + 11) % 12, (pol - dz) / DNI_MIES[m]];
  return tab[m] * (1 - f) + tab[m2] * f;
}

/** Surowe wartości synoptyczne dnia (bez stanu): anomalia temperatury, mokrość, sztormowość, halny. */
function synoptyka(lok: Lokalizacja, z: number, nr: number) {
  const { lat, lon } = lok;
  const mies = new Date(nr * 86400000).getUTCMonth();
  // temperatura: krajowa masa powietrza (5 dni), regionalna (4 dni), długie serie — fale upałów i mrozów (18 dni), szum dzienny
  const tA = (0.62 * proces(z, 1, nr, 5) + 0.42 * procesRegionalny(z, 2, nr, 4, lat, lon) + 0.5 * proces(z, 3, nr, 18) + 0.28 * gauss(z, 4, nr, lok.id)) / 0.95;
  // mokrość: przejście frontów (3 dni) + regionalne układy (2,5 dnia) + lokalny przypadek (konwekcja, mikroskala)
  const w = (0.55 * proces(z, 5, nr, 3) + 0.7 * procesRegionalny(z, 6, nr, 2.3, lat, lon) + 0.35 * gauss(z, 7, nr, lok.id)) / 0.957;
  const burzliwosc = proces(z, 8, nr, 2.2);
  const halny = lok.halny && (mies >= 9 || mies <= 3) && proces(z, 9, nr, 1.6) > 2.05;
  return { tA, w, burzliwosc, halny, mies };
}

interface Stan { pokrywa: number; gleba: number; mrozGleby: number; opady: number[] }

function krok(lok: Lokalizacja, z: number, nr: number, st: Stan): DzienPogody {
  const sy = synoptyka(lok, z, nr), m = sy.mies;
  const sdT = SD_T[m] * (lok.morze < 15 && (m <= 2 || m >= 10) ? 0.82 : 1) * (lok.lon > 21.5 && (m <= 2 || m === 11) ? 1.1 : 1);
  // dni z opadem: prawdopodobieństwo z norm; halny = sucho po polskiej stronie (fen)
  const pW = Math.min(0.75, 0.9 * norma(lok.dniOpadu, nr) / DNI_MIES[m]);
  const prog = probit(1 - pW);
  const w = sy.halny ? Math.min(sy.w, prog - 0.4) : sy.w;
  let tSr = norma(lok.T, nr) + sy.tA * sdT + w * T_OD_W[m] + (sy.halny ? 5 : 0);
  const zachm = Math.max(0, Math.min(1, fi(w * 1.15 + 0.35 + (m >= 10 || m <= 1 ? 0.35 : 0)) - (sy.halny ? 0.3 : 0)));
  // opad
  let opad = 0;
  if (w > prog) {
    const nadwyzka = w - prog, sr = Math.exp(-prog * prog / 2) / Math.sqrt(2 * Math.PI) / Math.max(0.02, 1 - fi(prog)) - prog;
    const sredniaDzien = 0.88 * norma(lok.P, nr) / Math.max(1, 0.9 * norma(lok.dniOpadu, nr));
    opad = Math.max(1, sredniaDzien * (0.45 * -Math.log(Math.max(1e-6, u01(z, 11, nr, lok.id))) + 0.55 * nadwyzka / Math.max(0.2, sr)));
  } else if (w > prog - 0.45 && zachm > 0.6) opad = Math.round(u01(z, 12, nr, lok.id) * 8) / 10; // mżawka / śladowy opad < 1 mm
  const ampl = AMPL[m] * lok.amplituda * (1.35 - 0.6 * zachm);
  let tMax = tSr + ampl * 0.55, tMin = tSr - ampl * 0.45;
  // rodzaj opadu
  let rodzaj: RodzajOpadu = "brak", swiezySnieg = 0;
  const burza = opad >= 2 && m >= 4 && m <= 8 && tMax >= 22 && u01(z, 13, nr, lok.id) < 0.55;
  if (opad > 0) {
    if (tSr <= 0.3) { const gest = tSr < -3 ? 1.4 : 1.1; swiezySnieg = opad * gest; rodzaj = opad >= 8 ? "sniezyca" : "snieg"; }
    else if (tSr <= 2.2) { swiezySnieg = opad * 0.5; rodzaj = tMin < -1 && tMax < 2.5 && st.mrozGleby < -3 && u01(z, 14, nr, lok.id) < 0.25 ? "marznacy" : "deszczSnieg"; }
    else if (burza) { rodzaj = "burza"; opad *= 1.25; }
    else if (opad >= 18) rodzaj = "ulewa";
    else if (opad < 1) rodzaj = "mzawka";
    else rodzaj = m >= 4 && m <= 8 && opad < 6 && u01(z, 15, nr, lok.id) < 0.5 ? "przelotny" : "deszcz";
    if (rodzaj === "burza" && opad >= 25) rodzaj = "burza";
  }
  // wiatr: tło klimatyczne × sezon × sztormowość (fronty) × szum; burze i halny dają porywy
  const sztorm = sy.burzliwosc + Math.max(0, w - prog) * 0.4;
  let wiatr = lok.wiatr * 3.6 * WIATR_SEZON[m] * Math.exp(0.33 * sztorm + 0.12 * gauss(z, 16, nr, lok.id) - 0.07);
  let porywy = wiatr * (1.6 + 0.25 * u01(z, 17, nr, lok.id)) + (lok.morze < 15 ? 6 : 0);
  if (burza) porywy = Math.max(porywy, 45 + u01(z, 18, nr, lok.id) * 45);
  if (sy.halny) { porywy = 75 + u01(z, 19, nr, lok.id) * 60; wiatr = Math.max(wiatr, porywy * 0.45); }
  if (sy.burzliwosc > 2.1 && (m >= 9 || m <= 2)) porywy *= 1.25; // orkan znad Atlantyku
  // mgła — przy słabym wietrze i bez opadów; doliny i kotliny jesienią, wybrzeże wiosną
  const pMgly = lok.mglaRok * MGLA_MIES[m] / DNI_MIES[m] * (lok.morze < 15 ? MGLA_MORZE[m] / 1.3 : 1);
  const cisza = wiatr < lok.wiatr * 3.6 * WIATR_SEZON[m] * 0.95;
  const uM = u01(z, 20, nr, lok.id);
  let mgla: 0 | 1 | 2 = 0, mglaCalyDzien = false;
  if (opad < 2 && uM < pMgly * (cisza ? 2.3 : 0.4)) {
    mgla = uM < pMgly * (cisza ? 0.9 : 0.12) ? 2 : 1;
    mglaCalyDzien = (m >= 10 || m <= 1) && cisza && w < 0.3 && u01(z, 21, nr, lok.id) < (lok.kotlina || lok.dolina ? 0.4 : 0.25);
    if (mglaCalyDzien) { tMax = tSr + (tMax - tSr) * 0.35; } // inwersja: szaro i zimno cały dzień
  }
  // pokrywa śnieżna: osiadanie, topnienie (stopniodni, deszcz na śnieg), świeży opad
  let pok = st.pokrywa * 0.975 + swiezySnieg;
  const topn = Math.max(0, tMax) * 0.36 + Math.max(0, tSr) * 0.34 + (rodzaj === "deszcz" || rodzaj === "ulewa" || rodzaj === "deszczSnieg" ? opad * 0.15 : 0) + (m >= 2 && m <= 4 ? (1 - zachm) * 0.6 : 0) + (lok.morze < 25 && tMax > 0 ? 0.6 : 0); // nad morzem mokry śnieg szybko znika
  const stopione = Math.min(pok, topn);
  pok = Math.max(0, pok - topn);
  // gleba: deszcz + woda z roztopów − parowanie − naturalne przesiąkanie (pojemność ok. 40 mm wierzchniej warstwy)
  const deszczWoda = swiezySnieg > 0 ? opad * (1 - Math.min(1, swiezySnieg / Math.max(0.1, opad * 1.1))) : opad;
  let g = st.gleba * 0.955 + (deszczWoda + stopione * 0.25 - ET[m] * (1 - 0.5 * zachm) * (pok > 1 ? 0.2 : 1)) / 40;
  g = Math.max(0, Math.min(1, g));
  // przemarznięcie gruntu (indeks °C·dni): śnieg izoluje, odwilż i deszcz rozmrażają
  let mr = st.mrozGleby;
  if (tSr < 0) mr = mr * 0.95 + tSr * (st.pokrywa > 8 ? 0.2 : 0.6); // darń i śnieg izolują — grunt marznie wolniej niż powietrze
  else mr = Math.min(0, mr + tSr * 0.8 + opad * 0.15);
  st.pokrywa = pok; st.gleba = g; st.mrozGleby = mr;
  st.opady.push(opad); if (st.opady.length > 3) st.opady.shift();
  const opad3 = st.opady.reduce((a, b) => a + b, 0);
  return {
    nr, mies: m, tSr: r1(tSr), tMax: r1(tMax), tMin: r1(tMin), opad: r1(opad), rodzaj, swiezySnieg: r1(swiezySnieg), pokrywa: r1(pok),
    zachm: r2(zachm), wiatr: Math.round(wiatr), porywy: Math.round(porywy), halny: sy.halny, mgla, mglaCalyDzien, gleba: r2(g), mrozGleby: r1(mr),
    opad3: r1(opad3), w: r2(w), prog: r2(prog),
  };
}
const r1 = (x: number) => Math.round(x * 10) / 10, r2 = (x: number) => Math.round(x * 100) / 100;

// Rok „hydrologiczny" od 1 sierpnia: w sierpniu nie ma śniegu ani zmarzliny, więc stan startowy jest naturalny.
// Każdy rok liczony jest od tej samej kotwicy (z 40-dniowym rozbiegiem) i trzymany w pamięci — dzięki temu pogoda danego
// dnia jest identyczna niezależnie od tego, o jakie okno dni pytamy (determinizm), a zapytania są tanie.
const ROZBIEG = 40;
const startRoku = (nr: number) => { const d = new Date(nr * 86400000); const r = d.getUTCMonth() >= 7 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return Math.round(Date.UTC(r, 7, 1) / 86400000); };
// Rok liczony przyrostowo — tylko do dnia, o który pytano (mecz w sierpniu nie liczy pogody do lipca); dalsze dni
// dopisywane z zapamiętanym stanem (śnieg, gleba, mróz), więc wynik jest identyczny jak przy liczeniu całego roku.
type RokPogody = { r: DzienPogody[]; st: Stan; n: number; kon: number };
const _lata = new Map<string, RokPogody>();
function rok(lok: Lokalizacja, z: number, start: number, doNr: number): RokPogody {
  const k = `${lok.id}|${z}|${start}`;
  let y = _lata.get(k);
  if (y) { _lata.delete(k); _lata.set(k, y); }
  else {
    const kon = Math.round(Date.UTC(new Date(start * 86400000).getUTCFullYear() + 1, 7, 1) / 86400000) - 1;
    y = { r: [], st: { pokrywa: 0, gleba: 0.35, mrozGleby: 0, opady: [] }, n: start - ROZBIEG, kon };
    if (_lata.size >= 400) _lata.delete(_lata.keys().next().value as string);
    _lata.set(k, y);
  }
  const cel = Math.min(doNr, y.kon);
  for (; y.n <= cel; y.n++) { const d = krok(lok, z, y.n, y.st); if (y.n >= start) y.r.push(d); }
  return y;
}

/** Przebieg pogody od dnia `od` do `do` włącznie (z poprawnym stanem: śnieg, gleba, mróz w gruncie). */
export function przebieg(lok: Lokalizacja, ziarno: number, od: number, doNr: number): DzienPogody[] {
  const out: DzienPogody[] = [];
  let n = od;
  while (n <= doNr) {
    const s0 = startRoku(n), y = rok(lok, ziarno, s0, doNr);
    const koniec = Math.min(doNr, y.kon);
    for (; n <= koniec; n++) out.push(y.r[n - s0]);
  }
  return out;
}

/** Pogoda jednego dnia (z historią). Wynik deterministyczny dla (miejsca, ziarna, dnia). */
export function pogodaDnia(lok: Lokalizacja, ziarno: number, nr: number): DzienPogody {
  return przebieg(lok, ziarno, nr, nr)[0];
}
/** Okno dni (np. tydzień prognozy). */
export const okno = przebieg;
/** Norma klimatyczna dnia w danym miejscu: średnia, maksimum i minimum dobowe [°C] (bez pogody konkretnego roku). */
export function normaDnia(lok: Lokalizacja, nr: number): { tSr: number; tMax: number; tMin: number } {
  const tSr = norma(lok.T, nr), m = new Date(nr * 86400000).getUTCMonth(), a = AMPL[m] * lok.amplituda;
  return { tSr: r1(tSr), tMax: r1(tSr + a * 0.55), tMin: r1(tSr - a * 0.45) };
}
/** Temperatura o danej godzinie (przebieg dobowy: minimum o świcie, maksimum ok. 15:00). */
export function tempOGodzinie(d: DzienPogody, godz: number): number {
  const f = godz <= 5 ? 0 : godz <= 15 ? Math.sin(((godz - 5) / 10) * Math.PI / 2) : Math.max(0.15, 1 - (godz - 15) / 12);
  return Math.round(d.tMin + (d.tMax - d.tMin) * f);
}
