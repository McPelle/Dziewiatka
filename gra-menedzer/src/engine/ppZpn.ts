// Puchar Polski na szczeblu wojewódzkich ZPN — sezon 2026/27, wg regulaminów pucharowych związków:
// • PZPN (Regulamin PP 2026/27, uchwała VI/79): etap I to puchary ZPN; obowiązkowo III liga, IV liga i klasa okręgowa, pozostali dobrowolnie.
// • Pomorski ZPN: etap terytorialny od klasy B i drużyn niezrzeszonych; do 1/8: 10 drużyn z Gdańska, 4 ze Słupska, 2 z Malborka;
//   wyższe klasy dołączają w kolejnych rundach; na każdym etapie dogrywka, potem karne.
// • Kujawsko-Pomorski ZPN: rundy I–IV (zgłoszeni, IV liga, okręgowa), do 1/8: 8 Bydgoszcz, 4 Toruń, 4 Włocławek (obrońca od 1/8);
//   przed 1/8 od razu karne, od 1/8 dogrywka.
// • Zachodniopomorski ZPN: obowiązkowo III, IV, okręgowa; A i B dobrowolnie; rundy 1, 2, 3… (losowanie terytorialne), 1/8–finał;
//   do półfinału od razu karne, w finale dogrywka.
// • Małopolski ZPN (regulamin z 20.07.2026): obowiązkowo III, IV, V liga, okręgowa i klasa A (A może prosić o zwolnienie);
//   B, niezrzeszeni dobrowolnie; etap I w podokręgach (po 1 zwycięzcy) → 15 zwycięzców + obrońca od 1/8; karne, dogrywka tylko w finale.
// • Śląski ZPN (uchwała 46/26/Z): obowiązkowo III, IV, V liga i okręgowa; A, B, C i niezrzeszeni dobrowolnie; 12 podokręgów → 12 drużyn,
//   etap wojewódzki 4 kolejki; zawsze od razu karne.
// • Dolnośląski ZPN (v1.1, 29.05.2026): obowiązkowo III, IV, okręgowa; reszta dobrowolnie, niezrzeszeni dopuszczeni; etap strefowy w 4 strefach,
//   III i IV liga (i obrońca) wchodzą od 1/8 etapu strefowego; zwycięzcy stref → półfinały i finał; zawsze od razu karne.
// • Lubuski ZPN (10.02.2026): obowiązkowo III i IV liga, reszta (także okręgowa) dobrowolnie, niezrzeszeni (opłata 100 zł);
//   runda wstępna — klasy A i B w podokręgach; runda pierwsza — III, IV, okręgowa + zwycięzcy; do 1/8: południe 10, północ (Gorzów) 6;
//   rundy wstępna i pierwsza — karne, od 1/8 dogrywka.
// • Opolski ZPN (uchwała 73/NK/2025): obowiązkowo III, IV, okręgowa; etap I terytorialny tylko klasy A i B (6 regionów, po 1 zwycięzcy);
//   etap II: III, IV, okręgowa + zwycięzcy regionów — od 1/32; etap I karne, etap II dogrywka.
// • Podlaski ZPN: obowiązkowo III, IV, okręgowa i klasa A (A może prosić o zwolnienie); niezrzeszeni (wpisowe 350 zł) i drużyny młodzieżowe;
//   jeden cykl bez etapu podokręgów; zawsze dogrywka.
// • Warmińsko-Mazurski ZPN: obowiązkowo III, IV, okręgowa; A, B, niezrzeszeni dobrowolnie (kaucja 500 zł); bez podokręgów:
//   I runda (zgłoszeni, IV liga bez 2 najlepszych, okręgowa), II runda (64: + III liga i 2 najlepsze z IV), 1/16, 1/8…;
//   do 1/16 karne, od 1/8 dogrywka.
// Drużyny rezerw (II zespoły) są w pucharach ZPN dopuszczone (DZPN, Śl. ZPN, LZPN, OZPN, Podlaski, WMZPN, MZPN).
import type { StanGry } from "./types";
import { typLigi } from "./regulyZpn";
import { zpnSciezki } from "./zpn";

import { PP_GEN } from "../data/wojewodztwaGen";
export type KlasaPP = "III" | "IV" | "V" | "OKR" | "A" | "B" | "C" | "NZ";

export interface RegPP {
  obow: KlasaPP[]; dobr: KlasaPP[]; nz: boolean;
  /** Etap I: „podokreg” — w podokręgach/strefach z kwotą awansujących; „woj” — jedna drabinka województwa. */
  etapI: "podokreg" | "woj";
  /** Ile drużyn z danego (pod)okręgu przechodzi do etapu II (dopasowanie po początku nazwy; reszta — `kwotaInne`). */
  kwoty?: Record<string, number>; kwotaInne?: number;
  /** Kolejność wchodzenia klas (warstwy): warstwa i wchodzi w i-tej rundzie etapu I. */
  warstwy: KlasaPP[][];
  /** Klasy, które grają od razu od etapu II (np. OZPN: III, IV, okręgowa od 1/32). */
  wejscieII?: KlasaPP[];
  /** Ostatnia warstwa wchodzi dopiero, gdy pole spadnie do tej liczby (DZPN: III/IV liga od 1/8 etapu strefowego). */
  poznoPrzy?: number;
  /** Ile drużyn liczy etap II w momencie startu (do kwot „woj”). */
  rozmiarII?: number;
  rundyII: string[];
  /** Dogrywka: w etapie I; w etapie II od rundy o tym indeksie (99 = nigdy). */
  dogI: boolean; dogIIod: number;
  nazwaEtapuI: string;
  /** Nazwy rund etapu I wg regulaminu (prefiksy), gdy są nazwane (LZPN: runda wstępna / pierwsza; WMZPN: I/II runda). */
  prefiksy?: [KlasaPP[], string][];
  obronca?: "1/8" | "strefa";
  zmiany?: number;
  zrodlo: string;
}

const R4 = ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"];
export const PP_ZPN: Record<string, RegPP> = {
  ...(PP_GEN as Record<string, RegPP>), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  POM: { obow: ["III", "IV", "OKR"], dobr: ["A", "B"], nz: true, etapI: "podokreg", kwoty: { Gdańsk: 10, Słupsk: 4, Malbork: 2 }, kwotaInne: 2,
    warstwy: [["NZ", "B"], ["A"], ["OKR", "V"], ["IV"], ["III"]], rundyII: R4, dogI: true, dogIIod: 0, nazwaEtapuI: "etap terytorialny", zrodlo: "Regulamin PP Pomorskiego ZPN 2026/27" },
  KP: { obow: ["III", "IV", "OKR"], dobr: ["A", "B"], nz: false, etapI: "podokreg", kwoty: { Bydgoszcz: 8, Toruń: 4, Włocławek: 4 }, kwotaInne: 4,
    warstwy: [["B"], ["A"], ["OKR"], ["IV", "III"]], rundyII: R4, dogI: false, dogIIod: 0, nazwaEtapuI: "rundy podokręgowe", obronca: "1/8", zrodlo: "Regulamin rozgrywek o Puchar Polski K-PZPN 2026/27" },
  ZZPN: { obow: ["III", "IV", "OKR"], dobr: ["A", "B"], nz: false, etapI: "woj", rozmiarII: 16,
    warstwy: [["B"], ["A"], ["OKR"], ["IV", "III"]], rundyII: R4, dogI: false, dogIIod: 3, nazwaEtapuI: "rundy terytorialne", zrodlo: "Regulamin rozgrywek o PP ZZPN 2026/27" },
  MZPN: { obow: ["III", "IV", "V", "OKR", "A"], dobr: ["B"], nz: true, etapI: "podokreg", kwotaInne: 1,
    warstwy: [["NZ", "B"], ["A"], ["OKR"], ["V"], ["IV", "III"]], rundyII: R4, dogI: false, dogIIod: 3, nazwaEtapuI: "etap podokręgowy", obronca: "1/8", zmiany: 7, zrodlo: "Regulamin rozgrywek pucharowych MZPN 2026/27" },
  SLA: { obow: ["III", "IV", "V", "OKR"], dobr: ["A", "B", "C"], nz: true, etapI: "podokreg", kwotaInne: 1,
    warstwy: [["NZ", "C"], ["B"], ["A"], ["OKR"], ["V"], ["IV", "III"]], rundyII: ["I runda etapu wojewódzkiego", "Ćwierćfinał", "Półfinał", "Finał"], dogI: false, dogIIod: 99, nazwaEtapuI: "etap podokręgowy", zmiany: 7, zrodlo: "Regulamin PP Śl. ZPN 2026/27 (uchw. 46/26/Z)" },
  DOL: { obow: ["III", "IV", "OKR"], dobr: ["A", "B", "C"], nz: true, etapI: "podokreg", kwotaInne: 1,
    warstwy: [["NZ", "C", "B", "A", "OKR"], ["IV", "III"]], poznoPrzy: 16, rundyII: ["Półfinał", "Finał"], dogI: false, dogIIod: 99, nazwaEtapuI: "etap strefowy", obronca: "strefa", zmiany: 9, zrodlo: "Regulamin PP DZPN 2026/27 v1.1" },
  LUB: { obow: ["III", "IV"], dobr: ["OKR", "A", "B"], nz: true, etapI: "podokreg", kwoty: { Gorzów: 6, "Zielona Góra": 10 }, kwotaInne: 10,
    warstwy: [["NZ", "B", "A"], ["OKR", "IV", "III"]], prefiksy: [[["NZ", "B", "A"], "Runda wstępna"], [["OKR", "IV", "III"], "Runda pierwsza"]], rundyII: R4, dogI: false, dogIIod: 0, nazwaEtapuI: "etap podokręgowy", zmiany: 6, zrodlo: "Regulamin PP LZPN 2026/27" } /* Audyt 2026: nazwy rund (wstępna/pierwsza) idą z prefiksów — „Runda pierwsza — runda wstępna i pierwsza, Gorzów” dublowało */,
  OPO: { obow: ["III", "IV", "OKR"], dobr: ["A", "B"], nz: false, etapI: "podokreg", kwotaInne: 1, wejscieII: ["III", "IV", "OKR"],
    warstwy: [["B"], ["A"]], rundyII: ["1/32 finału", "1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], dogI: false, dogIIod: 0, nazwaEtapuI: "etap terytorialny", zmiany: 6, zrodlo: "Regulamin PP OZPN (uchw. 73/NK/2025)" },
  POD: { obow: ["III", "IV", "OKR", "A"], dobr: ["B"], nz: true, etapI: "woj", rozmiarII: 16,
    warstwy: [["NZ", "B"], ["A"], ["OKR"], ["IV", "III"]], rundyII: R4, dogI: true, dogIIod: 0, nazwaEtapuI: "rundy wstępne", zmiany: 6, zrodlo: "Regulamin PP Podlaskiego ZPN 2026/27" },
  WM: { obow: ["III", "IV", "OKR"], dobr: ["A", "B"], nz: true, etapI: "woj", rozmiarII: 32,
    warstwy: [["NZ", "B", "A", "OKR", "IV"], ["III"]], prefiksy: [[["NZ", "B", "A", "OKR", "IV"], "I runda"], [["III"], "II runda"]], rundyII: ["1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], dogI: false, dogIIod: 1, nazwaEtapuI: "rundy w grupach terytorialnych", zmiany: 9, zrodlo: "Regulamin WPP WMZPN 2026/27" },
};

export function regPP(s: StanGry): RegPP {
  const kod = zpnSciezki(s.sciezka).kod;
  return PP_ZPN[kod] ?? PP_ZPN.POM;
}

/** Klasa rozgrywkowa klubu w rozumieniu regulaminu pucharu. */
export function klasaPP(s: StanGry, id: string): KlasaPP | null {
  const k = s.kluby[id]; if (!k) return null;
  if (k.pozaLiga) return "NZ";
  if (k.poziom <= 3) return null; // szczebel centralny — tylko STS PP
  if (k.poziom === 4) return "III";
  const t = typLigi(s.ligi[k.poziom - 1]?.nazwa ?? "");
  return (t ?? "B") as KlasaPP;
}

/** Odsetek zgłoszeń z klas, dla których udział jest dobrowolny (decyzja klubów — w grze losowana co sezon, stała w sezonie). */
const ZGLOSZENIA: Partial<Record<KlasaPP, number>> = { OKR: 0.85, A: 0.7, B: 0.55, C: 0.45 };
function hash(t: string): number { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }

/** Czy drużyna gra w tegorocznym PP ZPN (obowiązek albo zgłoszenie). Mój klub — zawsze zgłoszony, chyba że gracz wycofał zgłoszenie. */
export function gra(s: StanGry, id: string): boolean {
  const r = regPP(s); const kl = klasaPP(s, id); if (!kl) return false;
  if (kl === "NZ") return r.nz;
  if (r.obow.includes(kl) || (kl === "V" && r.obow.includes("OKR"))) return true;
  if (!r.dobr.includes(kl)) return false;
  if (id === s.mojKlub) return (s as unknown as { ppWycofany?: number }).ppWycofany !== s.sezon;
  return (hash(`${id}|${s.sezon}`) % 100) / 100 < (ZGLOSZENIA[kl] ?? 0.5);
}
export function dobrowolny(s: StanGry, id: string): boolean {
  const r = regPP(s); const kl = klasaPP(s, id);
  return !!kl && kl !== "NZ" && !r.obow.includes(kl) && r.dobr.includes(kl);
}

/** W której rundzie etapu I klub wchodzi do gry (indeks warstwy); 99 = od etapu II. */
export function warstwaKlubu(s: StanGry, id: string): number {
  const r = regPP(s); const kl = klasaPP(s, id); if (!kl) return 99;
  if (r.wejscieII?.includes(kl)) return 99;
  const i = r.warstwy.findIndex((w) => w.includes(kl) || (kl === "V" && w.includes("OKR") && !r.warstwy.some((x) => x.includes("V"))));
  return i < 0 ? r.warstwy.length - 1 : i;
}

export function kwotaOkregu(r: RegPP, okreg: string): number {
  if (r.etapI === "woj") return r.rozmiarII ?? 16;
  const e = Object.entries(r.kwoty ?? {}).find(([n]) => okreg.startsWith(n) || n.startsWith(okreg));
  return e ? e[1] : r.kwotaInne ?? 1;
}

/** Plan etapu I dla mojego (pod)okręgu: kolejne rundy (nazwa + id drużyn wchodzących w tej rundzie). */
export function planEtapuI(s: StanGry, uczestnicy: string[], kwota: number): { nazwa: string; wchodza: string[] }[] {
  const r = regPP(s);
  const wg: string[][] = r.warstwy.map(() => []);
  for (const id of uczestnicy) { const w = warstwaKlubu(s, id); if (w < 99) wg[Math.min(w, wg.length - 1)].push(id); }
  const plan: { nazwa: string; wchodza: string[] }[] = [];
  let alive = 0; let w = 0; let guard = 0; let carry: string[] = [];
  while (guard++ < 20) {
    let wchodza: string[] = [];
    if (w < wg.length) {
      const ost = w === wg.length - 1;
      if (ost && r.poznoPrzy && alive + wg[w].length > r.poznoPrzy && alive > 1) { /* ostatnia warstwa czeka, aż pole się zmniejszy */ }
      else { wchodza = wg[w]; w++; while (w < wg.length && wg[w].length === 0) w++; }
    }
    const pole = alive + wchodza.length;
    if (pole < 2 && w < wg.length) { alive = pole; if (wchodza.length) carry.push(...wchodza); continue; } // jedna drużyna — bez meczu, czeka na kolejną warstwę
    if (carry.length) { wchodza = [...carry, ...wchodza]; carry = []; }
    if (pole <= kwota && w >= wg.length) { if (wchodza.length) plan.push({ nazwa: "", wchodza }); break; }
    plan.push({ nazwa: "", wchodza });
    alive = Math.ceil(pole / 2);
    if (alive <= kwota && w >= wg.length) break;
  }
  // nazwy: wg regulaminu (prefiksy) albo wg rozmiaru pola (przy kwocie 1: 1/8, ćwierćfinał, półfinał, finał), inaczej porządkowo
  const rz = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  let alive2 = 0; const licznik = new Map<string, number>();
  let ostatniPref: string | undefined;
  const ostatnieWejscie = plan.reduce((m, q, i) => (q.wchodza.length ? i : m), 0);
  plan.forEach((p, i) => {
    const pole = alive2 + p.wchodza.length; alive2 = Math.ceil(pole / 2);
    const nowy = r.prefiksy?.find(([kl]) => p.wchodza.some((id) => kl.includes(klasaPP(s, id) ?? "B")))?.[1];
    if (nowy) ostatniPref = nowy;
    if (ostatniPref) { const n = (licznik.get(ostatniPref) ?? 0) + 1; licznik.set(ostatniPref, n); p.nazwa = n === 1 ? ostatniPref : `${ostatniPref} — ${n}. etap`; return; }
    if (kwota === 1 && pole <= 16 && i >= ostatnieWejscie) p.nazwa = pole <= 2 ? "Finał" : pole <= 4 ? "Półfinał" : pole <= 8 ? "Ćwierćfinał" : "1/8 finału";
    else p.nazwa = `${rz[i] ?? i + 1} runda`;
  });
  return plan;
}

export function dogrywkaPP(s: StanGry, etapII: boolean, rundaII: number): boolean {
  const r = regPP(s);
  return etapII ? rundaII >= r.dogIIod : r.dogI;
}
